import { strict as assert } from "node:assert";
import { neon } from "@neondatabase/serverless";
import { and, eq, sql } from "drizzle-orm";
import { database } from "@/db/client";
import { placements, trees } from "@/db/schema";
import { slots } from "@/features/tree/ornaments/anchors";
import { catalog } from "@/features/tree/ornaments/catalog";
import {
  createTree,
  moveOrnament,
  placeOrnament,
  removeOrnament,
} from "@/features/tree/persistence/commands";
import {
  availableOrnaments,
  availableThemes,
  getTree,
  restoreTree,
} from "@/features/tree/persistence/queries";
import { profile } from "@/features/tree/persistence/validation";
import { adminUrl } from "./admin";

function unwrap<T>(
  result: { ok: true; value: T } | { ok: false; error: string },
): T {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

async function smoke() {
  const expected = process.env.ORNAMI_NEON_BRANCH_ID;
  assert(
    process.env.ORNAMI_DB_TARGET === "development" &&
      process.env.NODE_ENV !== "production" &&
      expected?.startsWith("br-"),
  );
  const db = database();
  const [direct] = await neon(
    adminUrl(),
  )`select current_setting('neon.branch_id') as branch, current_database() as db`;
  const {
    rows: [pooled],
  } = await db.execute(
    sql`select current_setting('neon.branch_id') as branch, current_database() as db`,
  );
  assert.equal(direct.branch, expected);
  assert.equal(pooled.branch, expected);
  assert.equal(direct.db, pooled.db);
  const designs = await availableOrnaments(db);
  assert(
    catalog.every((item) =>
      designs.some((d) => d.id === item.id && d.model === item.id),
    ),
  );
  assert((await availableThemes(db)).some((t) => t.id === profile));
  console.info(
    "Verified direct and pooled branch identity, database and seed data.",
  );

  const name = `ornami-smoke-${crypto.randomUUID()}`;
  const tree = unwrap(
    await createTree(db, {
      name,
      season: new Date().getUTCFullYear(),
      themeId: profile,
    }),
  );
  const treeId = tree.id;
  try {
    assert.deepEqual(unwrap(await getTree(db, treeId)), tree);
    const [first, second, third] = slots.filter((s) => s.surface === "branch");
    const item = { treeId, ornamentId: "parol", slotId: first.id } as const;
    const placed = unwrap(await placeOrnament(db, item));
    const conflict = { ok: false, error: "slot_taken" };
    assert.deepEqual(await placeOrnament(db, item), conflict);

    // Wait for both HTTP requests before inspecting results or starting cleanup.
    const results = await Promise.allSettled(
      (["bell", "cookie"] as const).map((ornamentId) =>
        placeOrnament(database(), { treeId, ornamentId, slotId: second.id }),
      ),
    );
    const outcomes = results.map((r) => {
      assert(r.status === "fulfilled");
      return r.value;
    });
    const winner = outcomes.find((r) => r.ok);
    assert(winner);
    assert.deepEqual(
      outcomes.filter((r) => !r.ok),
      [conflict],
    );
    const restored = unwrap(await restoreTree(database(), treeId));
    assert.deepEqual(restored.config, tree.config);
    assert.equal(restored.placements.length, 2);
    for (const record of [placed, winner.value])
      assert.deepEqual(
        restored.placements.find((p) => p.id === record.id),
        record,
      );
    console.info(
      "Verified create, read, restore, duplicate rejection and one concurrent winner.",
    );

    const target = { treeId, placementId: placed.id };
    assert.deepEqual(
      await moveOrnament(db, { ...target, slotId: second.id }),
      conflict,
    );
    assert.deepEqual(unwrap(await restoreTree(db, treeId)), restored);
    const moved = unwrap(
      await moveOrnament(db, { ...target, slotId: third.id }),
    );
    assert.equal(moved.slotId, third.id);
    unwrap(await removeOrnament(db, target));
    assert.deepEqual(unwrap(await restoreTree(db, treeId)).placements, [
      winner.value,
    ]);
    console.info("Verified failed move integrity, move and removal.");
  } finally {
    const owned = and(eq(trees.id, treeId), eq(trees.name, name));
    await db.batch([
      db
        .delete(placements)
        .where(
          and(
            eq(placements.treeId, treeId),
            sql`exists (${db.select({ id: trees.id }).from(trees).where(owned)})`,
          ),
        ),
      db.delete(trees).where(owned),
    ]);
    assert.deepEqual(await getTree(db, treeId), {
      ok: false,
      error: "not_found",
    });
    console.info("Verified temporary tree and placements removed.");
  }
}

smoke().catch(() => {
  console.error(
    "Neon smoke failed. Check the explicit development target, migrations, seed and cleanup status.",
  );
  process.exitCode = 1;
});
