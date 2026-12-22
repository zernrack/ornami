import { sql } from "drizzle-orm";
import { themes, ornaments } from "../src/db/schema";
import type { Database } from "../src/db/types";
import { catalog } from "../src/features/tree/ornaments/catalog";
import { profile } from "../src/features/tree/persistence/validation";

// Refresh design metadata without re-enabling retired entries.
export async function seedCatalog(db: Database) {
  const theme = {
    id: profile,
    name: "Paskong Pinoy",
    description: "A layered pine with warm lights and a parol topper.",
    visual: { profile, lightColor: "#ffda92" },
  };
  await db
    .insert(themes)
    .values(theme)
    .onConflictDoUpdate({
      target: themes.id,
      set: {
        name: theme.name,
        description: theme.description,
        visual: theme.visual,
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
