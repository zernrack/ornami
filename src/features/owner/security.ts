import "server-only";

export function secret() {
  return btoa(
    String.fromCharCode(...crypto.getRandomValues(new Uint8Array(32))),
  )
    .replaceAll("+", "-")
    .replaceAll("/", "_")
    .slice(0, 43);
}
export async function digest(kind: string, value: string) {
  const hash = await crypto.subtle.digest(
    "SHA-256",
    new TextEncoder().encode(kind + ":" + value),
  );
  return Array.from(new Uint8Array(hash), (b) =>
    b.toString(16).padStart(2, "0"),
  ).join("");
}
export const prefix = "__Host-ornami-";
export const lifetime = 30 * 86400;
export function cookie(id: string, value: string) {
  return `${prefix}${id}=${value}; Path=/; HttpOnly; Secure; SameSite=Lax; Max-Age=${value ? lifetime : 0}`;
}
export async function sessions(header: string) {
  const pairs = header
    .split(/;\s*/)
    .filter((c) => c.startsWith(prefix))
    .slice(0, 64);
  const result = new Map<string, string>();
  for (const pair of pairs) {
    const [id, token] = pair.slice(prefix.length).split("=");
    if (/^[a-f0-9-]{36}$/.test(id) && /^[\w-]{43}$/.test(token))
      result.set(id, await digest("session", token));
  }
  return result;
}
