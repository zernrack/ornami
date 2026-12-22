import "server-only";
import type { Settings } from "@/features/owner/runtime";
const headers = {
  "Cache-Control": "private, no-store, max-age=0",
  "CDN-Cache-Control": "no-store",
  "Referrer-Policy": "no-referrer",
  Vary: "Cookie, Origin",
  "X-Content-Type-Options": "nosniff",
};
export const reply = (body: object, status = 200) =>
  Response.json(body, { status, headers });
const local = (origin: string) =>
  /^https?:\/\/(localhost|127\.0\.0\.1)(:\d+)?$/.test(origin);
const dummyKey = /^[123]x0+(AA|BB|FF)$/;
import { record } from "@/features/abuse/limits";
export async function challenge(...args: Parameters<typeof verifyChallenge>) {
  const ok = await verifyChallenge(...args).catch(() => false);
  if (!ok) record("challenge_failed");
  return ok;
}
async function verifyChallenge(
  env: Settings,
  token: string | undefined,
  origin: string,
) {
  if (!env.TURNSTILE_SECRET_KEY && !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY)
    return local(origin);
  if (
    !env.TURNSTILE_SECRET_KEY ||
    !env.NEXT_PUBLIC_TURNSTILE_SITE_KEY ||
    !token ||
    (!local(origin) &&
      (dummyKey.test(env.NEXT_PUBLIC_TURNSTILE_SITE_KEY) ||
        dummyKey.test(env.TURNSTILE_SECRET_KEY)))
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

export async function readRequest(request: Request, env: Settings) {
  const origin = request.headers.get("origin");
  const url = new URL(request.url);
  if (
    request.method !== "POST" ||
    !origin ||
    !URL.canParse(origin) ||
    new URL(origin).host !== request.headers.get("host") ||
    (env.NEXT_PUBLIC_APP_URL
      ? env.NEXT_PUBLIC_APP_URL.replace(/\/$/, "") !== origin
      : !local(origin) || origin !== url.origin) ||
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
  return { origin, body: JSON.parse(body) as unknown };
}
