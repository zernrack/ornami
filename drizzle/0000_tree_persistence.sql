CREATE TABLE "ornament_catalog" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"category" text NOT NULL,
	"model" text NOT NULL,
	"visual" jsonb NOT NULL,
	"available" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tree_ornaments" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"tree_id" uuid NOT NULL,
	"ornament_id" text NOT NULL,
	"slot_id" text NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "tree_slot_unique" UNIQUE("tree_id","slot_id")
);
--> statement-breakpoint
CREATE TABLE "tree_themes" (
	"id" text PRIMARY KEY NOT NULL,
	"name" text NOT NULL,
	"description" text NOT NULL,
	"visual" jsonb NOT NULL,
	"available" boolean DEFAULT true NOT NULL
);
--> statement-breakpoint
CREATE TABLE "trees" (
	"id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
	"name" text NOT NULL,
	"theme_id" text NOT NULL,
	"config" jsonb NOT NULL,
	"season" integer NOT NULL,
	"created_at" timestamp with time zone DEFAULT now() NOT NULL,
	"updated_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "season_year" CHECK ("trees"."season" between 1 and 9999),
	CONSTRAINT "tree_name" CHECK (length(btrim("trees"."name")) between 1 and 100)
);
--> statement-breakpoint
ALTER TABLE "tree_ornaments" ADD CONSTRAINT "tree_ornaments_tree_id_trees_id_fk" FOREIGN KEY ("tree_id") REFERENCES "public"."trees"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_ornaments" ADD CONSTRAINT "tree_ornaments_ornament_id_ornament_catalog_id_fk" FOREIGN KEY ("ornament_id") REFERENCES "public"."ornament_catalog"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "trees" ADD CONSTRAINT "trees_theme_id_tree_themes_id_fk" FOREIGN KEY ("theme_id") REFERENCES "public"."tree_themes"("id") ON DELETE no action ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "placement_ornament_idx" ON "tree_ornaments" USING btree ("ornament_id");--> statement-breakpoint
CREATE INDEX "trees_theme_idx" ON "trees" USING btree ("theme_id");