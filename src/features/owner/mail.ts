import "server-only";
import { and, eq, isNotNull, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/types";
import { owners } from "@/db/schema";
import { allow, record } from "../abuse/limits";
import { digest, secret } from "./security";
import type { Settings } from "./runtime";

export type Deliver = (
  to: string,
  kind: "verify" | "recover",
  token: string,
  more?: string[],
) => Promise<boolean>;
export function resend(env: Settings, origin: string): Deliver {
  return async (to, kind, token, more = []) => {
    if (
      !env.RESEND_API_KEY ||
      !env.RESEND_FROM_EMAIL ||
      !env.NEXT_PUBLIC_APP_URL ||
      new URL(env.NEXT_PUBLIC_APP_URL).origin !== origin
    )
      return false;
    const subject =
      kind === "verify"
        ? "Verify your Ornami recovery email"
        : "Restore your Ornami tree";
    const response = await fetch("https://api.resend.com/emails", {
      method: "POST",
      redirect: "error",
      signal: AbortSignal.timeout(8000),
      headers: {
        "Idempotency-Key": await digest("delivery-" + kind, token),
        Authorization: "Bearer " + env.RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: env.RESEND_FROM_EMAIL,
        to: [to],
        subject,
        text: `${subject}\n\nOpen the private link for each tree you want to access within 15 minutes.\n${[token, ...more].map((t) => origin + "/trees#" + kind + "=" + t).join("\n\n")}\n\nIf you did not request this, ignore this email. Never forward this link.`,
      }),
    });
    return response.ok;
  };
}

// Reserve before minting links. An ambiguous provider failure still spends quota.
async function reserve(db: Database, email: string, verification: boolean) {
  if (
    !(await allow(db, "cooldown", email)) ||
    (verification && !(await allow(db, "verifyRecipient", email))) ||
    !(await allow(db, "delivery", email))
  )
    return false;
  if (
    verification &&
    (!(await allow(db, "verifyDay")) || !(await allow(db, "verifyMonth")))
  )
    return false;
  return (await allow(db, "day")) && (await allow(db, "month"));
}
async function dispatch(
  send: Deliver,
  email: string,
  kind: "recover" | "verify",
  tokens: string[],
) {
  record("email_attempt");
  const [first, ...rest] = tokens;
  try {
    if (await send(email, kind, first, rest)) return true;
  } catch {
    /* Provider errors can include request data. */
  }
  record("email_failed");
  return false;
}
const expiry = sql`now()+interval '15 minutes'`;
export async function enroll(
  db: Database,
  guard: SQL,
  email: string,
  send: Deliver,
) {
  if (!(await reserve(db, email, true))) return false;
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
  return dispatch(send, email, "verify", [token]);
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
  // Do not rotate a still-live link on an unauthenticated request.
  const eligible = and(
    verified,
    sql`(${owners.recoverUntil} is null or ${owners.recoverUntil}<=now())`,
  );
  const rows = await db
    .select({ id: owners.treeId, session: owners.sessionHash })
    .from(owners)
    .where(eligible)
    .orderBy(sql`${owners.recoverUntil} asc nulls first`, owners.treeId)
    .limit(10);
  if (!rows.length || !(await reserve(db, email, false))) return;
  const tokens: string[] = [];
  for (const row of rows) {
    if (!(await allow(db, "tree", row.id))) continue;
    const token = secret();
    const [saved] = await db
      .update(owners)
      .set({
        recoveryHash: await digest("recover", token),
        recoverUntil: expiry,
      })
      .where(
        and(
          eligible,
          eq(owners.treeId, row.id),
          eq(owners.sessionHash, row.session),
        ),
      )
      .returning({ id: owners.treeId });
    if (saved) tokens.push(token);
  }
  if (tokens.length) await dispatch(send, email, "recover", tokens);
}
