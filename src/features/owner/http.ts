import "server-only";
import { z } from "zod";
import type { Database } from "@/db/types";
import type { Settings } from "./runtime";
import { challenged, requests, type Reply } from "./contract";
import { manage, Denied } from "./service";
import { allow, sessions } from "./security";
import { requestLinks, type Deliver } from "./mail";

const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  Vary: "Cookie, Origin",
  "X-Content-Type-Options": "nosniff",
};
const reply = (body: Reply, status = 200) =>
  Response.json(body, { status, headers });
const envelope = z.strictObject({
  command: requests,
  challenge: z.string().max(2048).optional(),
});
type Context = {
  env: Settings;
  connect: () => Database;
  send: Deliver;
  later: (fn: () => Promise<void>) => void;
};

async function challenge(
  env: Settings,
  token: string | undefined,
  origin: string,
) {
  if (!env.TURNSTILE_SECRET_KEY && !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
    return true;
  if (
    !env.TURNSTILE_SECRET_KEY ||
    !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
    !token
  )
    return false;
  const response = await fetch(
    "https://challenges.cloudflare.com/turnstile/v0/siteverify",
    {
      method: "POST",
      body: new URLSearchParams({
        secret: env.TURNSTILE_SECRET_KEY,
        response: token,
      }),
      signal: AbortSignal.timeout(6000),
      redirect: "error",
    },
  );
  const result = await response.json();
  return (
    response.ok &&
    result.success === true &&
    result.hostname === new URL(origin).hostname
  );
}

export async function handle(
  request: Request,
  { env, connect, send, later }: Context,
) {
  try {
    const origin = request.headers.get("origin");
    const url = new URL(request.url);
    if (
      request.method !== "POST" ||
      !origin ||
      !URL.canParse(origin) ||
      new URL(origin).host !== request.headers.get("host") ||
      (env.NEXT_PUBLIC_APP_URL
        ? new URL(env.NEXT_PUBLIC_APP_URL).origin !== origin
        : origin !== url.origin) ||
      (!origin.startsWith("https://") &&
        !/^http:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin)) ||
      (request.headers.get("sec-fetch-site") ?? "same-origin") !==
        "same-origin" ||
      request.headers.get("x-ornami") !== "1" ||
      request.headers.get("content-type") !== "application/json"
    )
      return reply({}, 403);
    if (Number(request.headers.get("content-length")) > 8192)
      return reply({}, 413);
    const reader = request.body?.getReader();
    if (!reader) return reply({}, 400);
    const decoder = new TextDecoder();
    let size = 0,
      body = "";
    while (true) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > 8192) {
        await reader.cancel();
        return reply({}, 413);
      }
      body += decoder.decode(value, { stream: true });
    }
    body += decoder.decode();
    const parsed = envelope.safeParse(JSON.parse(body));
    if (!parsed.success) return reply({}, 400);
    const { command, challenge: proof } = parsed.data;
    const db = connect();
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
    return reply(
      {},
      e instanceof Denied ? e.status : e instanceof SyntaxError ? 400 : 503,
    );
  }
}
