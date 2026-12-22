import "server-only";
import { NeonHttpDatabase } from "drizzle-orm/neon-http";
import { limits } from "../tree/ornaments/gifts";
import { desc, eq, inArray, sql } from "drizzle-orm";
import { owners, placements, trees } from "@/db/schema";
import type { Database } from "@/db/types";
import { availableOrnaments } from "../tree/persistence/queries";
import {
  configuration,
  readFinish,
  fits,
  ornamentId,
} from "../tree/persistence/validation";
import { digest } from "../owner/security";
import { alphabet, type PublicTree, type Contribution } from "./contract";

export function newCode() {
  return Array.from(
    crypto.getRandomValues(new Uint8Array(12)),
    (x) => alphabet[x % 32],
  ).join("");
}
const guestKey = (tree: string, visitor: string) =>
  digest("guest", tree + ":" + visitor);

// Only a live owner session for this invite disqualifies a visitor.
function ownsTree(sessions: ReadonlyMap<string, string>) {
  if (!sessions.size) return sql<boolean>`false`;
  return sql<boolean>`exists (select 1 from ${owners}
    where ${owners.treeId} = ${trees.id}
      and ${inArray(owners.sessionHash, [...sessions.values()])}
      and ${owners.revoked} is null and ${owners.expires} > now())`;
}

export async function visit(
  db: Database,
  code: string,
  visitor: string,
  sessions: ReadonlyMap<string, string> = new Map(),
): Promise<PublicTree | null> {
  const rows = await db
    .select({
      id: trees.id,
      viewOnly: ownsTree(sessions),
      name: trees.name,
      revealAt: trees.revealAt,
      themeId: trees.themeId,
      config: trees.config,
      model: placements.ornamentId,
      slot: placements.slotId,
      guest: placements.guestKey,
      kind: placements.kind,
      finish: placements.finish,
    })
    .from(trees)
    .leftJoin(placements, eq(placements.treeId, trees.id))
    .where(eq(trees.inviteCode, code))
    .orderBy(placements.createdAt, desc(placements.id));
  if (!rows.length) return null;
  const { id, name, config } = rows[0];
  if (!configuration.safeParse(config).success) return null;
  const key = await guestKey(id, visitor);
  const designs = await availableOrnaments(db);
  const gifts = rows.filter((r) => r.kind === "gift");
  const giftFinishes = gifts
    .slice(0, limits.visibleGifts)
    .map((r) => readFinish(r.finish) ?? null);
  // No record IDs, sender details, guest hashes or owner data in this allowlist.
  return {
    name,
    ...(rows[0].viewOnly ? { viewOnly: true } : {}),
    themeId: rows[0].themeId,
    revealAt: rows[0].revealAt.toISOString(),
    glow: config.glow ?? "gold",
    ...(config.appearance ? { appearance: config.appearance } : {}),
    slotIds: config.slotIds,
    available: designs
      .filter((d) => d.id === d.model && ornamentId.safeParse(d.id).success)
      .map((d) => d.id),
    placements: rows.flatMap((r) =>
      r.model && r.slot
        ? [
            {
              ornamentId: r.model,
              slotId: r.slot,
              finish: readFinish(r.finish),
            },
          ]
        : [],
    ),
    giftCount: gifts.length,
    ...(giftFinishes.some(Boolean) ? { giftFinishes } : {}),
    limitReached:
      rows.filter((r) => r.guest !== null).length >= limits.greetings,
    ownGift: rows.some((r) => r.guest === key && r.kind === "gift"),
    contributed: rows.some((r) => r.guest === key),
  };
}

export async function contribute(
  db: Database,
  input: Contribution,
  visitor: string,
  sessions: ReadonlyMap<string, string> = new Map(),
) {
  const { code, ornamentId: model, submissionId, message, sender } = input;
  if (input.finish && !readFinish(input.finish)) return 400;
  if (input.finish?.pattern && input.kind !== "gift" && model !== "gift")
    return 400;
  const slotId = input.kind === "gift" ? null : input.slotId;
  const [tree] = await db
    .select({
      id: trees.id,
      config: trees.config,
      viewOnly: ownsTree(sessions),
    })
    .from(trees)
    .where(eq(trees.inviteCode, code));
  if (!tree) return 404;
  if (tree.viewOnly) return 403;
  if (
    !configuration.safeParse(tree.config).success ||
    (slotId !== null && !fits(tree.config, model, slotId))
  )
    return 400;
  const key = await guestKey(tree.id, visitor);
  const submission = await digest("submission", tree.id + ":" + submissionId);
  // Lock in a separate statement. Under READ COMMITTED the subsequent count
  // sees the preceding writer's commit, even if we waited for its tree lock.
  const lock = sql`select id from trees where id=${tree.id} for update`;
  const eligible =
    slotId === null
      ? sql`not exists (
    select 1 from jsonb_array_elements_text(config->'slotIds') as enabled(slot)
    where not exists (select 1 from tree_ornaments p where p.tree_id=trees.id and p.slot_id=enabled.slot)
  )`
      : sql`config->'slotIds' @> jsonb_build_array(${slotId}::text)`;
  const write = sql`
 with target as (
   select id, reveal_at from trees where id=${tree.id} and invite_code=${code}
     and ${eligible}
     and (select count(*) from tree_ornaments p where p.tree_id=trees.id and p.guest_key is not null)<${limits.greetings}
 ), added as (
   insert into tree_ornaments(tree_id,ornament_id,kind,slot_id,guest_key,submission_key,finish)
   select target.id, design.id, ${input.kind ?? "hanging"}, ${slotId}, ${key}, ${submission}, ${input.finish ? JSON.stringify(input.finish) : null}::jsonb
   from target join ornament_catalog design on design.id=${model}
   where design.available and design.model=design.id
   on conflict do nothing returning id
 )
 insert into sealed_greetings(placement_id,sender,message,reveal_at)
 select added.id,${sender || null},${message},target.reveal_at
 from added cross join target returning placement_id`;
  // Neon HTTP batches execute as one transaction. Local PostgreSQL tests use
  // the interactive transaction API to run the same statements in order.
  const result =
    db instanceof NeonHttpDatabase
      ? (await db.batch([db.execute(lock), db.execute(write)]))[1]
      : await db.transaction(async (tx) => {
          await tx.execute(lock);
          return tx.execute(write);
        });
  return (result as { rows: unknown[] }).rows.length ? 201 : 409;
}
