import "server-only";
import { readRequest, reply, challenge } from "@/lib/server/request";
import type { Database } from "@/db/types";
import type { Settings } from "../owner/runtime";
import { allow, secret, sessions } from "../owner/security";
import { guestRequest } from "./contract";
import { contribute, visit } from "./service";

export async function guestResponse(
  request: Request,
  env: Settings,
  connect: () => Database | Promise<Database>,
) {
  try {
    const incoming = await readRequest(request, env);
    if (incoming instanceof Response) return incoming;
    const parsed = guestRequest.safeParse(incoming.body);
    if (!parsed.success) return reply({}, 400);
    const input = parsed.data;
    const db = await connect();
    const ip = request.headers.get("cf-connecting-ip") || "local";
    const cookies = request.headers.get("cookie") ?? "";
    const guest = cookies.match(
      /(?:^|;\s*)__Host-ornami-guest=([\w-]{43})(?:;|$)/,
    )?.[1];
    if (input.action === "visit") {
      if (!(await allow(db, "visit:" + ip, 180))) return reply({}, 429);
      const browser = guest ?? secret();
      const tree = await visit(
        db,
        input.code,
        browser,
        await sessions(cookies),
      );
      if (!tree) return reply({}, 404);
      const response = reply({
        ...tree,
        siteKey: env.TURNSTILE_SECRET_KEY
          ? env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
          : undefined,
      });
      if (!guest)
        response.headers.set(
          "Set-Cookie",
          `__Host-ornami-guest=${browser}; Path=/; Secure; HttpOnly; SameSite=Lax; Max-Age=2592000`,
        );
      return response;
    }
    if (!env.TURNSTILE_SECRET_KEY || !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
      return reply({}, 503);
    if (!guest || !input.challenge) return reply({}, 403);
    if (
      !(await allow(db, "send:" + ip, 30)) ||
      !(await allow(db, "send-guest:" + guest, 10))
    )
      return reply({}, 429);
    if (!(await challenge(env, input.challenge, incoming.origin)))
      return reply({}, 403);
    if (!(await allow(db, "send-tree:" + input.code, 100)))
      return reply({}, 429);
    return reply(
      {},
      await contribute(db, input, guest, await sessions(cookies)),
    );
  } catch (e) {
    return reply({}, e instanceof SyntaxError ? 400 : 503);
  }
}
