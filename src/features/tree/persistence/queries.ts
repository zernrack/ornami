import "server-only";
import { asc, eq } from "drizzle-orm";
import { z } from "zod";
import { ornaments, placements, themes, trees } from "@/db/schema";
import type { Database } from "@/db/types";
import { configuration, fail, fits, ornamentId, success } from "./validation";

export function availableThemes(db: Database) {
  return db
    .select()
    .from(themes)
    .where(eq(themes.available, true))
    .orderBy(asc(themes.id));
}
export function availableOrnaments(db: Database) {
  return db
    .select()
    .from(ornaments)
    .where(eq(ornaments.available, true))
    .orderBy(asc(ornaments.id));
}

export async function getTree(db: Database, id: string) {
  if (!z.uuid().safeParse(id).success) return fail("invalid_tree");
  const [tree] = await db.select().from(trees).where(eq(trees.id, id));
  if (!tree) return fail("not_found");
  if (!configuration.safeParse(tree.config).success)
    return fail("invalid_tree");
  return success(tree);
}

// A single statement gives a consistent snapshot even while another request moves a decoration.
// Retiring a design from the picker must not erase it from existing trees.
export async function restoreTree(db: Database, id: string) {
  if (!z.uuid().safeParse(id).success) return fail("invalid_tree");
  const rows = await db
    .select({ tree: trees, theme: themes, placement: placements })
    .from(trees)
    .innerJoin(themes, eq(themes.id, trees.themeId))
    .leftJoin(placements, eq(placements.treeId, trees.id))
    .where(eq(trees.id, id))
    .orderBy(asc(placements.createdAt), asc(placements.id));
  if (!rows.length) return fail("not_found");
  const { tree, theme } = rows[0];
  if (
    !configuration.safeParse(tree.config).success ||
    tree.config.profile !== theme.visual.profile
  )
    return fail("invalid_tree");
  const saved = rows.flatMap((row) => (row.placement ? [row.placement] : []));
  for (const item of saved) {
    if (!ornamentId.safeParse(item.ornamentId).success)
      return fail("invalid_ornament");
    if (item.kind === "gift") continue;
    if (!item.slotId || !fits(tree.config, item.ornamentId, item.slotId))
      return fail("invalid_slot");
  }
  return success({ ...tree, theme, placements: saved });
}
