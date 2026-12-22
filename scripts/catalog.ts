import { treeThemes } from "../src/features/tree/themes";
import { sql } from "drizzle-orm";
import { themes, ornaments } from "../src/db/schema";
import type { Database } from "../src/db/types";
import { catalog } from "../src/features/tree/ornaments/catalog";
import { profile } from "../src/features/tree/persistence/validation";

export const themeRows = treeThemes.map(
  ({ id, name, description, lightColor }) => ({
    id,
    name,
    description,
    visual: { profile, lightColor },
  }),
);

export const ornamentRows = catalog.map(
  ({ id, name, category, ...visual }) => ({
    id,
    name,
    category,
    model: id,
    visual,
  }),
);

// Refresh design metadata without re-enabling retired entries.
export async function seedCatalog(db: Database) {
  await db
    .insert(themes)
    .values(themeRows)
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
    .values(ornamentRows)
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

// One statement keeps both inserts atomic, even over stateless Neon HTTP.
// Recheck the operator's independent target pin inside the write itself.
export function catalogInsert(branch: string, database: string) {
  return sql`
    with target as (
      select 1 where current_setting('neon.branch_id') = ${branch}
      and current_database() = ${database}
    ), added_themes as (
      insert into tree_themes (id, name, description, visual)
      select id, name, description, visual
      from jsonb_to_recordset(${JSON.stringify(themeRows)}::jsonb)
        as t(id text, name text, description text, visual jsonb)
      where exists (select from target)
      on conflict (id) do nothing returning id
    ), added_ornaments as (
      insert into ornament_catalog (id, name, category, model, visual)
      select id, name, category, model, visual
      from jsonb_to_recordset(${JSON.stringify(ornamentRows)}::jsonb)
        as o(id text, name text, category text, model text, visual jsonb)
      where exists (select from target)
      on conflict (id) do nothing returning id
    )
    select (select count(*) from added_themes) as themes,
           (select count(*) from added_ornaments) as ornaments
    from target
  `;
}
