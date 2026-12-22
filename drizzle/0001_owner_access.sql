CREATE TABLE "owner_rate_limits" (
	"key" text PRIMARY KEY NOT NULL,
	"hits" integer NOT NULL,
	"until" timestamp with time zone NOT NULL
);
--> statement-breakpoint
CREATE TABLE "tree_owners" (
	"tree_id" uuid PRIMARY KEY NOT NULL,
	"code_hash" text NOT NULL,
	"session_hash" text NOT NULL,
	"expires" timestamp with time zone NOT NULL,
	"revoked" timestamp with time zone,
	"email" text,
	"verified_at" timestamp with time zone,
	"pending" text,
	"verification_hash" text,
	"verify_until" timestamp with time zone,
	"recovery_hash" text,
	"recover_until" timestamp with time zone,
	CONSTRAINT "tree_owners_code_hash_unique" UNIQUE("code_hash"),
	CONSTRAINT "tree_owners_session_hash_unique" UNIQUE("session_hash"),
	CONSTRAINT "tree_owners_verification_hash_unique" UNIQUE("verification_hash"),
	CONSTRAINT "tree_owners_recovery_hash_unique" UNIQUE("recovery_hash")
);
--> statement-breakpoint
ALTER TABLE "tree_owners" ADD CONSTRAINT "tree_owners_tree_id_trees_id_fk" FOREIGN KEY ("tree_id") REFERENCES "public"."trees"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
CREATE INDEX "limit_expiry_idx" ON "owner_rate_limits" USING btree ("until");--> statement-breakpoint
CREATE INDEX "verified_email_idx" ON "tree_owners" USING btree ("email");