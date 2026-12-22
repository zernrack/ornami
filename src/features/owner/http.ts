import "server-only";
import { z } from "zod";
import type { Database } from "@/db/types";
import type { Settings } from "./runtime";
import { challenged, requests } from "./contract";
import { manage, Denied } from "./service";
import { allow, sessions } from "./security";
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
    const ip = request.headers.get("cf-connecting-ip") || "local";
    const sensitive = challenged.includes(command.action);
    if (
      !(await allow(
        db,
        ip + ":" + command.action,
        command.action === "create" ? 5 : sensitive ? 15 : 240,
      ))
    )
      return reply({}, 429);
    if (sensitive && !(await challenge(env, proof, origin)))
      return reply({}, 403);
    if (command.action === "request") {
      // Do the destination lookup and delivery only after the generic response.
      later(async () => {
        try {
          if (await allow(db, "request:" + command.email, 3))
            await requestLinks(db, command.email, send);
        } catch {
          /* Never log provider responses, credentials or database parameters. */
        }
      });
      return reply({}, 202);
    }
    if (command.action === "create" && command.email) {
      if (!(await allow(db, "verify:" + command.email, 5)))
        return reply({}, 429);
    }
    if (
      (command.action === "code" ||
        command.action === "verify" ||
        command.action === "recover") &&
      !(await allow(db, command.action + ":" + command.token, 5))
    )
      return reply({}, 429);
    const outcome = await manage(
      db,
      command,
      await sessions(request.headers.get("cookie") ?? ""),
      send,
    );
    if (command.action === "home")
      outcome.body.siteKey = env.NEXT_PUBLIC_TURNSTILE_SITE_KEY;
    const response = reply(outcome.body);
    if (outcome.cookie) response.headers.set("Set-Cookie", outcome.cookie);
    return response;
  } catch (e) {
    if (!(e instanceof Denied || e instanceof SyntaxError)) {
      const cause = e instanceof Error ? e.cause : undefined;
      console.warn(
        "ornami.owner.failure",
        cause &&
          typeof cause === "object" &&
          "code" in cause &&
          cause.code === "42703"
          ? "missing_column"
          : "unavailable",
      );
    }
    return reply(
      {},
      e instanceof Denied ? e.status : e instanceof SyntaxError ? 400 : 503,
    );
  }
}
