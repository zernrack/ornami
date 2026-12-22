import { PGlite } from "@electric-sql/pglite";
import { eq } from "drizzle-orm";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { seedCatalog } from "../../../../scripts/catalog";
import { ornaments, placements, themes } from "@/db/schema";
import { slots } from "../ornaments/anchors";
import { catalog } from "../ornaments/catalog";
import {
  createTree,
  moveOrnament,
  placeOrnament,
  removeOrnament,
} from "./commands";
import {
  availableOrnaments,
  availableThemes,
  getTree,
  restoreTree,
} from "./queries";
import { profile } from "./validation";

vi.mock("server-only", () => ({}));

// A fresh, process-local PostgreSQL instance with no URL or network fallback.
const client = new PGlite("memory://");
const db = drizzle(client);
const input = { name: " Pasko ", themeId: profile, season: 2030 };
const [first, second, third] = slots.map((slot) => slot.id);
const floor = slots.find((slot) => slot.surface === "ground")!.id;

beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seedCatalog(db);
  await seedCatalog(db);
}, 30000);
afterAll(async () => {
  await client.close();
});

function unwrap<T>(
  result: { ok: true; value: T } | { ok: false; error: string },
) {
  if (!result.ok) throw new Error(result.error);
  return result.value;
}

it("seeds stable catalog IDs idempotently and restores an empty tree", async () => {
  expect((await availableThemes(db)).map((t) => t.id)).toEqual([
    "capiz-v1",
    "pasko-v1",
  ]);
  expect((await availableOrnaments(db)).map((o) => o.model)).toEqual(
    catalog.map((o) => o.id).sort(),
  );
  const tree = unwrap(await createTree(db, input));
  expect(tree.name).toBe("Pasko");
  expect(tree.config.slotIds).toEqual(slots.map((s) => s.id));
  expect(unwrap(await getTree(db, tree.id))).toEqual(tree);
  expect(unwrap(await restoreTree(db, tree.id))).toMatchObject({
    ...tree,
    placements: [],
  });
});

it("rejects unsupported trees and limits placements to valid configured surfaces", async () => {
  expect(await createTree(db, { ...input, season: 0 })).toMatchObject({
    error: "invalid_tree",
  });
  expect(await createTree(db, { ...input, themeId: "missing" })).toMatchObject({
    error: "invalid_theme",
  });
  expect(
    await createTree(db, {
      ...input,
      config: { profile, slotIds: [first, first] },
    }),
  ).toMatchObject({ error: "invalid_tree" });
  const tree = unwrap(
    await createTree(db, {
      ...input,
      config: { profile, slotIds: [first, floor] },
    }),
  );
  const item = { treeId: tree.id, slotId: first, ornamentId: "bell" } as const;
  expect(
    // @ts-expect-error unknown model received at runtime
    await placeOrnament(db, { ...item, ornamentId: "unknown" }),
  ).toMatchObject({ error: "invalid_ornament" });
  for (const slotId of [floor, "missing", second]) {
    expect(await placeOrnament(db, { ...item, slotId })).toMatchObject({
      error: "invalid_slot",
    });
  }
  expect(
    await placeOrnament(db, { ...item, ornamentId: "gift" }),
  ).toMatchObject({ error: "invalid_slot" });
  expect(unwrap(await restoreTree(db, tree.id)).placements).toEqual([]);
});

it("resolves competing placements once and enforces uniqueness independently of the service", async () => {
  const tree = unwrap(await createTree(db, input));
  const item = { treeId: tree.id, slotId: first, ornamentId: "parol" } as const;
  const results = await Promise.all([
    placeOrnament(db, item),
    placeOrnament(db, item),
  ]);
  expect(results.filter((r) => r.ok)).toHaveLength(1);
  expect(results).toContainEqual({ ok: false, error: "slot_taken" });
  expect(await placeOrnament(db, item)).toMatchObject({ error: "slot_taken" });
  await expect(db.insert(placements).values(item)).rejects.toMatchObject({
    cause: { code: "23505" },
  });
  expect(unwrap(await restoreTree(db, tree.id)).placements).toHaveLength(1);
});

it("preserves placements on failed moves and scopes edits to one tree", async () => {
  const { id: treeId } = unwrap(await createTree(db, input));
  const other = unwrap(await createTree(db, input));
  const bell = unwrap(
    await placeOrnament(db, { treeId, slotId: first, ornamentId: "bell" }),
  );
  const gift = unwrap(
    await placeOrnament(db, { treeId, slotId: floor, ornamentId: "gift" }),
  );
  unwrap(
    await placeOrnament(db, { treeId, slotId: second, ornamentId: "cookie" }),
  );
  const target = { treeId, placementId: bell.id };
  expect(await moveOrnament(db, { ...target, slotId: second })).toMatchObject({
    error: "slot_taken",
  });
  expect(await moveOrnament(db, { ...target, slotId: floor })).toMatchObject({
    error: "invalid_slot",
  });
  expect(
    await removeOrnament(db, { ...target, treeId: other.id }),
  ).toMatchObject({ error: "not_found" });
  expect(
    await moveOrnament(db, { ...target, treeId: other.id, slotId: third }),
  ).toMatchObject({ error: "not_found" });
  expect(unwrap(await restoreTree(db, treeId)).placements).toContainEqual(bell);
  const moved = unwrap(await moveOrnament(db, { ...target, slotId: third }));
  expect(moved.updatedAt.getTime()).toBeGreaterThanOrEqual(
    bell.updatedAt.getTime(),
  );
  expect(unwrap(await restoreTree(db, treeId)).placements).toContainEqual(
    moved,
  );
  unwrap(await removeOrnament(db, target));
  const saved = unwrap(await restoreTree(db, treeId));
  expect(saved.placements).toHaveLength(2);
  expect(saved.placements).toContainEqual(gift);
  expect(saved.placements).not.toContainEqual(moved);
});

it("keeps retired designs on saved trees while excluding them from new selections", async () => {
  const { id: treeId } = unwrap(await createTree(db, input));
  const item = { treeId, slotId: first, ornamentId: "bauble" } as const;
  const saved = unwrap(await placeOrnament(db, item));
  await db
    .update(ornaments)
    .set({ available: false })
    .where(eq(ornaments.id, item.ornamentId));
  await db
    .update(themes)
    .set({ available: false })
    .where(eq(themes.id, profile));
  try {
    await seedCatalog(db);
    expect((await availableThemes(db)).map((t) => t.id)).toEqual(["capiz-v1"]);
    expect(await availableOrnaments(db)).toHaveLength(catalog.length - 1);
    expect(await createTree(db, input)).toMatchObject({
      error: "invalid_theme",
    });
    expect(await placeOrnament(db, { ...item, slotId: second })).toMatchObject({
      error: "invalid_ornament",
    });
    expect(unwrap(await restoreTree(db, treeId)).placements).toEqual([saved]);
  } finally {
    await db
      .update(ornaments)
      .set({ available: true })
      .where(eq(ornaments.id, item.ornamentId));
    await db
      .update(themes)
      .set({ available: true })
      .where(eq(themes.id, profile));
  }
});
