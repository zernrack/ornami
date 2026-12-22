CREATE TABLE "issued_invites" (
	"code" text PRIMARY KEY NOT NULL
);
--> statement-breakpoint
ALTER TABLE "trees" ADD CONSTRAINT "invite_canonical" CHECK ("trees"."invite_code" ~ '^[A-HJ-NP-Z2-9]{12}$');
--> statement-breakpoint
-- The preceding ALTER holds the trees lock until the migration commits.
INSERT INTO public.issued_invites(code)
SELECT invite_code FROM public.trees WHERE invite_code IS NOT NULL;
--> statement-breakpoint
-- Reserve in the same transaction, including on reissue to the same tree.
-- Duplicate keys surface as 23505, handled by the bounded owner retry loop.
CREATE FUNCTION public.ornami_reserve_invite() RETURNS trigger
LANGUAGE plpgsql SET search_path = pg_catalog AS $$
BEGIN
  INSERT INTO public.issued_invites(code) VALUES (NEW.invite_code);
  RETURN NEW;
END;
$$;
--> statement-breakpoint
CREATE TRIGGER reserve_tree_invite
BEFORE INSERT OR UPDATE OF invite_code ON public.trees
FOR EACH ROW WHEN (NEW.invite_code IS NOT NULL)
EXECUTE FUNCTION public.ornami_reserve_invite();
