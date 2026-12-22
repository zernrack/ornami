import type { Finish } from "@/features/tree/ornaments/finish";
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

// No tree, owner or sender association. Retain issued public codes after deletion.
export const issuedInvites = pgTable("issued_invites", {
  code: text().primaryKey(),
});

export const trees = pgTable(
  "trees",
  {
    id: uuid().primaryKey().defaultRandom(),
    name: text().notNull(),
    paused: boolean("paused").notNull().default(false),
    inviteCode: text("invite_code").unique(),
    themeId: text("theme_id")
      .notNull()
      .references(() => themes.id),
    config: jsonb().$type<TreeConfig>().notNull(),
    season: integer().notNull(),
    revealAt: timestamp("reveal_at", { withTimezone: true })
      .notNull()
      .generatedAlwaysAs(
        sql`make_timestamp(season,12,25,0,0,0) at time zone 'Asia/Manila'`,
      ),
    ...timestamps(),
  },
  (t) => [
    check("invite_canonical", sql`${t.inviteCode} ~ '^[A-HJ-NP-Z2-9]{12}$'`),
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
    kind: text("kind", { enum: ["hanging", "gift"] })
      .notNull()
      .default("hanging"),
    slotId: text("slot_id"),
    finish: jsonb().$type<Finish>(),
    // These digests are scoped to the tree. Owner decorations leave both null.
    guestKey: text("guest_key").unique(),
    submissionKey: text("submission_key").unique(),
    ...timestamps(),
  },
  (t) => [
    check(
      "placement_kind",
      sql`(${t.kind} = 'hanging' and ${t.slotId} is not null and length(btrim(${t.slotId}))>0) or (${t.kind} = 'gift' and ${t.slotId} is null and ${t.guestKey} is not null and ${t.submissionKey} is not null)`,
    ),
    unique("tree_slot_unique").on(t.treeId, t.slotId),
    index("placement_ornament_idx").on(t.ornamentId),
  ],
);

// One active session per tree. Recovery replaces both bearer credentials in one update.
export const owners = pgTable(
  "tree_owners",
  {
    treeId: uuid("tree_id")
      .primaryKey()
      .references(() => trees.id, { onDelete: "cascade" }),
    codeHash: text("code_hash").notNull().unique(),
    sessionHash: text("session_hash").notNull().unique(),
    expires: timestamp("expires", { withTimezone: true }).notNull(),
    revoked: timestamp("revoked", { withTimezone: true }),
    email: text("email"),
    verifiedAt: timestamp("verified_at", { withTimezone: true }),
    pending: text("pending"),
    verificationHash: text("verification_hash").unique(),
    verifyUntil: timestamp("verify_until", { withTimezone: true }),
    recoveryHash: text("recovery_hash").unique(),
    recoverUntil: timestamp("recover_until", { withTimezone: true }),
  },
  (t) => [index("verified_email_idx").on(t.email)],
);

export const limits = pgTable(
  "owner_rate_limits",
  {
    key: text("key").primaryKey(),
    hits: integer("hits").notNull(),
    until: timestamp("until", { withTimezone: true }).notNull(),
  },
  (t) => [index("limit_expiry_idx").on(t.until)],
);

// Greeting text is selected only by the authorized single-message read.
export const greetings = pgTable(
  "sealed_greetings",
  {
    placementId: uuid("placement_id")
      .primaryKey()
      .references(() => placements.id, { onDelete: "cascade" }),
    sender: text("sender"),
    message: text("message").notNull(),
    revealAt: timestamp("reveal_at", { withTimezone: true }).notNull(),
    openedAt: timestamp("opened_at", { withTimezone: true }),
    contributedAt: timestamp("contributed_at", { withTimezone: true })
      .notNull()
      .defaultNow(),
  },
  (t) => [
    check(
      "greeting_length",
      sql`length(btrim(${t.message})) between 1 and 500`,
    ),
    check("sender_length", sql`length(${t.sender}) between 1 and 60`),
  ],
);

export const reports = pgTable(
  "abuse_reports",
  {
    id: uuid("id").primaryKey().defaultRandom(),
    treeId: uuid("tree_id")
      .notNull()
      .references(() => trees.id, { onDelete: "cascade" }),
    placementId: uuid("placement_id"),
    category: text("category").notNull(),
    description: text("description"),
    status: text("status").notNull().default("pending"),
    ...timestamps(),
  },
  (t) => [
    index("report_queue").on(t.status, t.createdAt),
    index("report_tree").on(t.treeId),
    check(
      "report_status",
      sql`${t.status} in ('pending','reviewed','resolved','dismissed')`,
    ),
    check("report_length", sql`length(${t.description})<=500`),
  ],
);

export const reportHistory = pgTable("report_history", {
  id: uuid("id").primaryKey().defaultRandom(),
  reportId: uuid("report_id")
    .notNull()
    .references(() => reports.id, { onDelete: "cascade" }),
  actor: text("actor")
    .notNull()
    .default(sql`current_user`),
  previous: text("previous").notNull(),
  decision: text("decision").notNull(),
  at: timestamp("at", { withTimezone: true }).notNull().defaultNow(),
});
