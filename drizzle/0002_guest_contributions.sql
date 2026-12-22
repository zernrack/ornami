CREATE TABLE "sealed_greetings" (
	"placement_id" uuid PRIMARY KEY NOT NULL,
	"sender" text,
	"message" text NOT NULL,
	"reveal_at" timestamp with time zone NOT NULL,
	"contributed_at" timestamp with time zone DEFAULT now() NOT NULL,
	CONSTRAINT "greeting_length" CHECK (length(btrim("sealed_greetings"."message")) between 1 and 500),
	CONSTRAINT "sender_length" CHECK (length("sealed_greetings"."sender") between 1 and 60)
);
--> statement-breakpoint
ALTER TABLE "tree_ornaments" ADD COLUMN "guest_key" text;--> statement-breakpoint
ALTER TABLE "tree_ornaments" ADD COLUMN "submission_key" text;--> statement-breakpoint
ALTER TABLE "trees" ADD COLUMN "invite_code" text;--> statement-breakpoint
ALTER TABLE "sealed_greetings" ADD CONSTRAINT "sealed_greetings_placement_id_tree_ornaments_id_fk" FOREIGN KEY ("placement_id") REFERENCES "public"."tree_ornaments"("id") ON DELETE cascade ON UPDATE no action;--> statement-breakpoint
ALTER TABLE "tree_ornaments" ADD CONSTRAINT "tree_ornaments_guest_key_unique" UNIQUE("guest_key");--> statement-breakpoint
ALTER TABLE "tree_ornaments" ADD CONSTRAINT "tree_ornaments_submission_key_unique" UNIQUE("submission_key");--> statement-breakpoint
ALTER TABLE "trees" ADD CONSTRAINT "trees_invite_code_unique" UNIQUE("invite_code");