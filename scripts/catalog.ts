import { treeThemes } from "../src/features/tree/themes";
import { sql } from "drizzle-orm";
import { themes, ornaments } from "../src/db/schema";
import type { Database } from "../src/db/types";
import { catalog } from "../src/features/tree/ornaments/catalog";
import { profile } from "../src/features/tree/persistence/validation";

// Refresh design metadata without re-enabling retired entries.
export async function seedCatalog(db: Database) {
  await db
    .insert(themes)
    .values(
      treeThemes.map(({ id, name, description, lightColor }) => ({
        id,
        name,
        description,
        visual: { profile, lightColor },
      })),
    )
    .onConflictDoUpdate({
      target: themes.id,
      set: {
        name: sql`excluded.name`,
        description: sql`excluded.description`,
        visual: sql`excluded.visual`,
      },
    });
  await db
    .insert(ornaments)
    .values(
      catalog.map(({ id, name, category, ...visual }) => ({
        id,
        name,
        category,
        model: id,
        visual,
      })),
    )
    .onConflictDoUpdate({
      target: ornaments.id,
      set: {
        name: sql`excluded.name`,
        category: sql`excluded.category`,
        model: sql`excluded.model`,
        visual: sql`excluded.visual`,
      },
    });
}
