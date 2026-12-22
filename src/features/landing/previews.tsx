"use client";
import { useLanguage } from "@/features/i18n/language";
import { useRouter } from "next/navigation";

import { invite } from "../guest/contract";
import { field } from "../owner/forms";
import { CircleHelp, Mail, TreePine } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";

const actions = [
  {
    label: "Join a Tree",
    icon: Mail,
    description:
      "Use a friend’s invite code to visit their tree. Pick an ornament and tuck a greeting inside. Only the tree owner can open it from Christmas Day.",
    variant: "outline",
  },
] as const;

export function TreeActions() {
  const { tr } = useLanguage();

  const router = useRouter();
  return (
    <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
      <a
        href="/trees?new"
        className={buttonVariants({ size: "hero", className: "shadow-md" })}
      >
        <TreePine aria-hidden />
        {tr("Create Your Tree")}
      </a>
      {actions.map(({ label, icon: Icon, description, variant }) => (
        <Dialog key={label}>
          <DialogTrigger
            render={
              <Button
                size="hero"
                variant={variant}
                className={
                  variant === "outline"
                    ? "border-foreground/60"
                    : "shadow-md hover:bg-[#91201e]"
                }
              />
            }
          >
            <Icon aria-hidden />
            {tr(label)}
          </DialogTrigger>
          <DialogContent className="max-h-[90dvh] gap-3 overflow-y-auto rounded-3xl p-6 sm:p-8">
            <Icon className="text-primary" aria-hidden />
            <DialogTitle className="font-heading text-3xl">
              {tr(label)}
            </DialogTitle>
            <DialogDescription className="text-base leading-relaxed">
              {tr(description)}
            </DialogDescription>
            <form
              className="grid gap-4"
              onSubmit={(event) => {
                event.preventDefault();
                const input = event.currentTarget.querySelector("input")!;
                const parsed = invite.safeParse(input.value);
                if (parsed.success) router.push("/t/" + parsed.data);
                else {
                  input.setCustomValidity(
                    tr("Enter the 12 letters and numbers from your invite."),
                  );
                  input.reportValidity();
                }
              }}
            >
              <label>
                {tr("Invite code")}
                <input
                  required
                  maxLength={24}
                  className={field}
                  placeholder="ABCD-EFGH-2345"
                  spellCheck={false}
                  autoComplete="off"
                  onChange={(event) => event.target.setCustomValidity("")}
                />
              </label>
              <Button type="submit" size="hero">
                {tr("Visit tree")}
              </Button>
            </form>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}

export function Help() {
  const { tr } = useLanguage();

  return (
    <Dialog>
      <DialogTrigger
        render={
          <Button
            variant="outline"
            size="icon-lg"
            className="size-11 rounded-full"
            aria-label={tr("Frequently asked questions")}
          />
        }
      >
        <CircleHelp className="size-5" aria-hidden />
      </DialogTrigger>
      <DialogContent className="max-h-[90dvh] overflow-y-auto rounded-3xl p-6 sm:p-8">
        <DialogTitle className="font-heading text-3xl">
          {tr("About Ornami")}
        </DialogTitle>
        <DialogDescription>
          {tr("Create a tree and invite friends to decorate it.")}
        </DialogDescription>
        <dl className="grid gap-2 leading-relaxed [&_dt]:font-bold">
          <dt>{tr("Do I need an account?")}</dt>
          <dd>
            {tr(
              "No. Save your private recovery code after creating your tree.",
            )}
          </dd>
          <dt>{tr("What can I share?")}</dt>
          <dd>
            {tr(
              "Keep your recovery code private. Share only the public invite link or code.",
            )}
          </dd>
          <dt>{tr("Can guests read other greetings?")}</dt>
          <dd>
            {tr(
              "No. Guests see the ornaments. Only the tree owner can read greetings, starting at midnight on December 25 in Manila.",
            )}
          </dd>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
