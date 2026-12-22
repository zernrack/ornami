import "server-only";
import { z } from "zod";
import type { Database } from "@/db/types";
import type { Settings } from "./runtime";
import { challenged, requests } from "./contract";
import { manage, Denied } from "./service";
import { allow, source, record } from "../abuse/limits";
import { sessions } from "./security";
import { requestLinks, type Deliver } from "./mail";

import { reply, challenge, readRequest } from "@/lib/server/request";
const envelope = z.strictObject({
  command: requests,
  challenge: z.string().max(2048).optional(),
});
type Context = {
  env: Settings;
  connect: () => Database | Promise<Database>;
  send: Deliver;
  later: (fn: () => Promise<void>) => void;
};

export async function handle(
  request: Request,
  { env, connect, send, later }: Context,
) {
  try {
    const incoming = await readRequest(request, env);
    if (incoming instanceof Response) return incoming;
    const { origin, body } = incoming;
    const parsed = envelope.safeParse(body);
    if (!parsed.success) return reply({}, 400);
    const { command, challenge: proof } = parsed.data;
    const db = await connect();
    const ip = source(request.headers);
    const sensitive = challenged.includes(command.action);
    if (
      !(await allow(
        db,
        command.action === "create"
          ? "create"
          : command.action === "request"
            ? "request"
            : command.action === "code"
              ? "credential"
              : sensitive
                ? "sensitive"
                : "ordinary",
        ip,
        command.action,
      ))
    )
      return reply({}, 429);
    if (sensitive && !(await challenge(env, proof, origin)))
      return reply({}, 403);
    if (command.action === "request") {
      // Do the destination lookup and delivery only after the generic response.
      later(async () => {
        try {
          if (await allow(db, "recipient", command.email))
            await requestLinks(db, command.email, send);
        } catch {
          record("recovery_failed");
        }
      });
      return reply({}, 202);
    }
    if (
      (command.action === "code" ||
        command.action === "verify" ||
        command.action === "recover") &&
      !(await allow(db, "candidate", command.action, command.token))
    )
      return reply({}, 429);
    const outcome = await manage(
      db,
      command,
      await sessions(request.headers.get("cookie") ?? ""),
      send,
    ).catch((error) => {
      if (error instanceof Denied && error.status === 401 && "token" in command)
        record("invalid_credential");
      throw error;
    });
    if (command.action === "home")
      outcome.body.siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const response = reply(outcome.body);
    if (outcome.cookie) response.headers.set("Set-Cookie", outcome.cookie);
    return response;
  } catch (e) {
    return reply(
      {},
      e instanceof Denied ? e.status : e instanceof SyntaxError ? 400 : 503,
    );
  }
}
