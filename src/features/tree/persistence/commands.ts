import "server-only";
import { and, eq, isNull, ne, or } from "drizzle-orm";
import { z } from "zod";
import { ornaments, placements, themes, trees } from "@/db/schema";
import type { Database } from "@/db/types";
import type { Placement } from "../ornaments/editor";
import { getTree } from "./queries";
import { fail, fits, ornamentId, success, treeInput } from "./validation";

// Internal operations only. Tree IDs scope the query and confer no authority.
export async function createTree(
  db: Database,
  input: z.input<typeof treeInput>,
) {
  const parsed = treeInput.safeParse(input);
  if (!parsed.success) return fail("invalid_tree");
  const data = parsed.data;
  const [theme] = await db
    .select()
    .from(themes)
    .where(eq(themes.id, data.themeId));
  if (!theme?.available || theme.visual.profile !== data.config.profile)
    return fail("invalid_theme");
  const [tree] = await db.insert(trees).values(data).returning();
  return success(tree);
}

type NewPlacement = Pick<Placement, "ornamentId" | "slotId"> & {
  treeId: string;
};
export async function placeOrnament(db: Database, input: NewPlacement) {
  const { treeId, slotId } = input;
  const id = ornamentId.safeParse(input.ornamentId);
  if (!id.success) return fail("invalid_ornament");
  const tree = await getTree(db, treeId);
  if (!tree.ok) return tree;
  if (!fits(tree.value.config, id.data, slotId)) return fail("invalid_slot");
  const [design] = await db
    .select()
    .from(ornaments)
    .where(eq(ornaments.id, id.data));
  if (!design?.available || design.model !== id.data)
    return fail("invalid_ornament");

  const [placed] = await db
    .insert(placements)
    .values({ treeId, ornamentId: id.data, slotId })
    .onConflictDoNothing({ target: [placements.treeId, placements.slotId] })
    .returning();
  return placed ? success(placed) : fail("slot_taken");
}

type Target = { treeId: string; placementId: string };
function target({ treeId, placementId }: Target) {
  return and(eq(placements.treeId, treeId), eq(placements.id, placementId));
}

export async function moveOrnament(
  db: Database,
  input: Target & Pick<Placement, "slotId">,
) {
  const tree = await getTree(db, input.treeId);
  if (!tree.ok) return tree;
  if (!z.uuid().safeParse(input.placementId).success) return fail("not_found");
  const [current] = await db.select().from(placements).where(target(input));
  if (!current) return fail("not_found");
  if (current.kind === "gift") return fail("invalid_slot");
  if (!ornamentId.safeParse(current.ornamentId).success)
    return fail("invalid_ornament");
  if (!fits(tree.value.config, current.ornamentId, input.slotId))
    return fail("invalid_slot");
  try {
    // A single UPDATE leaves the original slot intact on conflict.
    const [moved] = await db
      .update(placements)
      .set({ slotId: input.slotId })
      .where(target(input))
      .returning();
    return moved ? success(moved) : fail("not_found");
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23505"
    )
      return fail("slot_taken");
    throw error;
  }
}

// Protect both overflow gifts and guest-sent Christmas gift decorations.
export const removablePlacement = and(
  eq(placements.kind, "hanging"),
  or(isNull(placements.guestKey), ne(placements.ornamentId, "gift")),
)!;

export async function removeOrnament(db: Database, input: Target) {
  if (
    !z.uuid().safeParse(input.treeId).success ||
    !z.uuid().safeParse(input.placementId).success
  )
    return fail("not_found");
  const [removed] = await db
    .delete(placements)
    .where(and(target(input), removablePlacement))
    .returning();
  return removed ? success(removed) : fail("not_found");
}
