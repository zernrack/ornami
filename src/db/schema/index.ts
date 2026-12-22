import { sql } from "drizzle-orm";
import {
  boolean,
  check,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  unique,
  uuid,
} from "drizzle-orm/pg-core";
import type {
  OrnamentDefinition,
  OrnamentId,
} from "../../features/tree/ornaments/catalog";
import type { TreeConfig } from "../../features/tree/persistence/validation";

const timestamps = () => ({
  createdAt: timestamp("created_at", { withTimezone: true })
    .notNull()
    .defaultNow(),
  updatedAt: timestamp("updated_at", { withTimezone: true })
    .notNull()
    .defaultNow()
    .$onUpdate(() => sql`now()`),
});

export const themes = pgTable("tree_themes", {
  id: text().primaryKey(),
  name: text().notNull(),
  description: text().notNull(),
  visual: jsonb().$type<{ profile: string; lightColor: string }>().notNull(),
  available: boolean().notNull().default(true),
});

export const ornaments = pgTable("ornament_catalog", {
  id: text().$type<OrnamentId>().primaryKey(),
  name: text().notNull(),
  category: text().$type<OrnamentDefinition["category"]>().notNull(),
  model: text().$type<OrnamentId>().notNull(),
  visual: jsonb()
    .$type<Omit<OrnamentDefinition, "id" | "name" | "category">>()
    .notNull(),
  available: boolean().notNull().default(true),
});

export const trees = pgTable(
  "trees",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    themeId: text("theme_id")
      .notNull()
      .references(() => themes.id),
    config: jsonb().$type<TreeConfig>().notNull(),
    season: integer().notNull(),
    ...timestamps(),
  },
  (t) => [
    index("trees_theme_idx").on(t.themeId),
    check("season_year", sql`${t.season} between 1 and 9999`),
    check("tree_name", sql`length(btrim(${t.name})) between 1 and 100`),
  ],
);

export const placements = pgTable(
  "tree_ornaments",
  {
    id: uuid().primaryKey().defaultRandom(),
    treeId: uuid("tree_id")
      .notNull()
      .references(() => trees.id),
    ornamentId: text("ornament_id")
      .$type<OrnamentId>()
      .notNull()
      .references(() => ornaments.id),
    slotId: text("slot_id").notNull(),
    ...timestamps(),
  },
  (t) => [
    unique("tree_slot_unique").on(t.treeId, t.slotId),
    index("placement_ornament_idx").on(t.ornamentId),
  ],
);
