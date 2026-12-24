import "server-only";
import { and, eq, isNull, or, sql } from "drizzle-orm";
import { z } from "zod";
import { owners, trees } from "../src/db/schema";
import type { Database } from "../src/db/types";
import { enroll, type Deliver } from "../src/features/owner/mail";
import { digest } from "../src/features/owner/security";

export const targetSchema = z.strictObject({
  branch: z.string().regex(/^br-[a-z0-9-]+$/),
  database: z.string().min(1).max(63),
});
type Target = z.infer<typeof targetSchema>;
function targetGuard({ branch, database }: Target) {
  return sql`current_setting('neon.branch_id') = ${branch} and current_database() = ${database}`;
}

export async function locate(db: Database, target: Target, name: string) {
  return db
    .select({ id: trees.id, season: trees.season, createdAt: trees.createdAt })
    .from(trees)
    .where(and(targetGuard(target), eq(trees.name, name)))
    .limit(11);
}

export const reviewSchema = targetSchema.extend({
  treeId: z.uuid(),
  caseId: z.string().regex(/^CASE-[0-9]{1,16}$/),
  evidence: z.enum(["prior-owner-record", "witnessed-creation"]),
  email: z.email().max(254).toLowerCase(),
});
type Review = z.infer<typeof reviewSchema>;
type Outcome =
  "requested" | "ineligible" | "accepted" | "delivery-failed" | "unconfirmed";
export type Audit = (event: {
  caseId: string;
  treeId: string;
  evidence: Review["evidence"];
  outcome: Outcome;
}) => void;

// CLI only. The operator verifies ownership out of band before requesting
// enrollment. The recipient must still verify and then recover normally.
export async function assist(
  db: Database,
  input: Review,
  send: Deliver,
  audit: Audit,
) {
  const review = reviewSchema.parse(input);
  const { treeId, email, caseId, evidence } = review;
  const record = (outcome: Outcome) =>
    audit({ caseId, treeId, evidence, outcome });
  const target = and(
    targetGuard(review),
    eq(owners.treeId, treeId),
    isNull(owners.email),
    isNull(owners.verifiedAt),
    isNull(owners.recoveryHash),
  );
  const eligible = and(
    target,
    or(isNull(owners.pending), eq(owners.pending, email)),
    or(isNull(owners.verificationHash), sql`${owners.verifyUntil} <= now()`),
  )!;
  record("requested");
  try {
    let sentHash: string | undefined;
    const result = await enroll(
      db,
      eligible,
      email,
      async (to, kind, token) => {
        sentHash = await digest("verify", token);
        return send(to, kind, token);
      },
    );
    if (result === false) {
      if (!sentHash) throw Error();
      // Never clear an enrollment that replaced this one while sending.
      const [cleared] = await db
        .update(owners)
        .set({ pending: null, verificationHash: null, verifyUntil: null })
        .where(and(target, eq(owners.verificationHash, sentHash)))
        .returning({ id: owners.treeId });
      if (!cleared) throw Error();
    }
    const outcome =
      result === null ? "ineligible" : result ? "accepted" : "delivery-failed";
    record(outcome);
    return outcome;
  } catch {
    record("unconfirmed");
    throw Error("Unconfirmed recovery assistance");
  }
}
