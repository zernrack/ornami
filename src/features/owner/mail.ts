import "server-only";
import { and, eq, isNotNull, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/types";
import { owners } from "@/db/schema";
import { digest, secret } from "./security";
import type { Settings } from "./runtime";

export type Deliver = (
  to: string,
  kind: "verify" | "recover",
  token: string,
) => Promise<boolean>;
function mailOrigin(env: Settings, requestOrigin: string) {
  const configured = env.NEXT_PUBLIC_APP_URL;
  if (!configured || !URL.canParse(configured)) return;
  const url = new URL(configured);
  if (
    url.origin !== requestOrigin ||
    configured.replace(/\/$/, "") !== url.origin
  )
    return;
  const local = ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname);
  if (local) {
    if (env.ORNAMI_DATABASE_MODE === "production") return;
    if (url.protocol !== "http:" && url.protocol !== "https:") return;
  } else if (url.protocol !== "https:") return;
  return url.origin;
}

export function resend(env: Settings, requestOrigin: string): Deliver {
  return async (to, kind, token) => {
    const key = env.RESEND_API_KEY?.trim();
    const from = env.RESEND_FROM_EMAIL?.trim();
    const origin = mailOrigin(env, requestOrigin);
    if (!key || !from || !origin) {
      console.warn("ornami.mail.configuration");
      return false;
    }
    const subject =
      kind === "verify"
        ? "Verify your Ornami recovery email"
        : "Restore your Ornami tree";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        Authorization: "Bearer " + key,
        "User-Agent": "Ornami/1.0",
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from,
        to: [to],
        subject,
        text: `${subject}\n\nOpen this private link and confirm within 15 minutes.\n${origin}/trees#${kind}=${token}\n\nIf you did not request this, ignore this email. Never forward this link.`,
      }),
    }).catch(() => null);
    // Provider bodies and exceptions can contain recipient or link data.
    if (!response?.ok) {
      console.warn("ornami.mail.delivery", response?.status ?? "transport");
      return false;
    }
    return true;
  };
}

const expiry = sql`now()+interval '15 minutes'`;
export async function enroll(
  db: Database,
  guard: SQL,
  email: string,
  send: Deliver,
) {
  const token = secret();
  const [updated] = await db
    .update(owners)
    .set({
      pending: email,
      verificationHash: await digest("verify", token),
      verifyUntil: expiry,
    })
    .where(guard)
    .returning({ id: owners.treeId });
  if (!updated) return null;
  return send(email, "verify", token).catch(() => false);
}
export const clearLinks = {
  pending: null,
  verificationHash: null,
  verifyUntil: null,
  recoveryHash: null,
  recoverUntil: null,
};

export async function verify(db: Database, token: string) {
  const [updated] = await db
    .update(owners)
    .set({
      ...clearLinks,
      email: sql`${owners.pending}`,
      verifiedAt: sql`now()`,
    })
    .where(
      and(
        eq(owners.verificationHash, await digest("verify", token)),
        isNotNull(owners.pending),
        sql`${owners.verifyUntil}>now()`,
      ),
    )
    .returning({ id: owners.treeId });
  return !!updated;
}

export async function requestLinks(db: Database, email: string, send: Deliver) {
  const verified = and(eq(owners.email, email), isNotNull(owners.verifiedAt));
  const rows = await db
    .select({ id: owners.treeId, session: owners.sessionHash })
    .from(owners)
    .where(verified);
  await Promise.allSettled(
    rows.map(async (row) => {
      const token = secret();
      const [saved] = await db
        .update(owners)
        .set({
          recoveryHash: await digest("recover", token),
          recoverUntil: expiry,
        })
        .where(
          and(
            verified,
            eq(owners.treeId, row.id),
            eq(owners.sessionHash, row.session),
          ),
        )
        .returning({ id: owners.treeId });
      if (saved) await send(email, "recover", token);
    }),
  );
}
