import "server-only";
import { sql } from "drizzle-orm";
import { limits } from "@/db/schema";
import type { Database } from "@/db/types";
import { settings } from "../owner/runtime";

const hour = 3600;
// Intervals in seconds except for UTC provider quotas.
export const policy = {
  create: [5, hour],
  request: [10, hour],
  recipient: [3, hour],
  tree: [3, hour],
  credential: [5, 900],
  candidate: [5, 900],
  sensitive: [15, 900],
  ordinary: [240, 900],
  verifyTree: [5, 900],
  cooldown: [1, 120],
  delivery: [5, 86400],
  verifyDay: [60, "day"],
  verifyMonth: [2000, "month"],
  day: [80, "day"],
  month: [2500, "month"],
  visit: [30, 60],
  verifyRecipient: [4, 86400],
  submit: [30, 900],
  browser: [10, 900],
  contribution: [5, hour],
  treeTraffic: [100, 900],
  report: [3, hour],
  reportSource: [12, hour],
  duplicate: [1, 86400],
} as const;
type Scope = keyof typeof policy;
type Event =
  | "limit"
  | "challenge_failed"
  | "email_attempt"
  | "email_failed"
  | "invalid_credential"
  | "reported"
  | "recovery_failed"
  | "budget";
export function record(event: Event, scope?: Scope, hits?: number) {
  console.info(JSON.stringify({ event, scope, hits }));
}
export function source(headers: Pick<Headers, "get">) {
  const ip = headers.get("cf-connecting-ip");
  if (!ip && settings.ORNAMI_DATABASE_MODE)
    throw Error("Missing trusted source");
  return ip || "local";
}
async function keyFor(scope: Scope, parts: string[]) {
  const mode = settings.ORNAMI_DATABASE_MODE || "development";
  if (!parts.length) return mode + ":" + scope;
  const secret =
    settings.ABUSE_HMAC_KEY ||
    (mode === "development" ? "local-development-only-key-for-tests" : "");
  if (secret.length < 32) throw Error("Missing counter key");
  const encode = new TextEncoder();
  const key = await crypto.subtle.importKey(
    "raw",
    encode.encode(secret),
    { name: "HMAC", hash: "SHA-256" },
    false,
    ["sign"],
  );
  const signature = await crypto.subtle.sign(
    "HMAC",
    key,
    encode.encode(JSON.stringify([mode, scope, ...parts])),
  );
  return btoa(String.fromCharCode(...new Uint8Array(signature)));
}

export async function cleanup(db: Database) {
  await db.execute(
    sql`delete from owner_rate_limits where until<=now() and key in (select key from owner_rate_limits where until<=now() order by until limit 128)`,
  );
}
export async function allow(db: Database, scope: Scope, ...parts: string[]) {
  const [max, window] = policy[scope];
  const until =
    typeof window === "number"
      ? sql`now()+${window} * interval '1 second'`
      : window === "day"
        ? sql`(date_trunc('day',now() at time zone 'UTC')+interval '1 day') at time zone 'UTC'`
        : sql`(date_trunc('month',now() at time zone 'UTC')+interval '1 month') at time zone 'UTC'`;
  const reset = sql`${limits.until}<=now()`;
  const [row] = await db
    .insert(limits)
    .values({ key: await keyFor(scope, parts), hits: 1, until })
    .onConflictDoUpdate({
      target: limits.key,
      set: {
        hits: sql`case when ${reset} then 1 else ${limits.hits}+1 end`,
        until: sql`case when ${reset} then ${until} else ${limits.until} end`,
      },
      setWhere: sql`${reset} or ${limits.hits}<${max}`,
    })
    .returning({ hits: limits.hits });
  if (!row) record("limit", scope);
  else if (!parts.length) record("budget", scope, row.hits);
  if (crypto.getRandomValues(new Uint8Array(1))[0] < 4) await cleanup(db);
  return !!row;
}
