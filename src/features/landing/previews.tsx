"use client";
import { useSyncExternalStore } from "react";
import { cn } from "cn";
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

// A cold Worker response can paint the dialog buttons before their handlers attach.
const subscribe = () => () => {};
function useDialogReady() {
  return useSyncExternalStore(
    subscribe,
    () => true,
    () => false,
  );
}

const actionStyle =
  "min-w-0 max-w-full flex-auto gap-1.5 px-2 text-sm whitespace-normal sm:px-5 sm:text-base lg:flex-none max-[370px]:[&_svg]:hidden";

export function TreeActions() {
  const { tr } = useLanguage();
  const ready = useDialogReady();

  const router = useRouter();
  return (
    <div className="flex flex-wrap justify-center gap-2 lg:justify-start lg:gap-3">
      <a
        href="/trees?new"
        className={cn(
          buttonVariants({ size: "hero" }),
          actionStyle,
          "shadow-md",
        )}
      >
        <TreePine aria-hidden />
        {tr("Create Your Tree")}
      </a>
      <Dialog>
        <DialogTrigger
          disabled={!ready}
          render={
            <Button
              size="hero"
              variant="outline"
              className={cn(actionStyle, "border-foreground/60")}
            />
          }
        >
          <Mail aria-hidden />
          {tr("Join a Tree")}
        </DialogTrigger>
        <DialogContent className="max-h-[90dvh] gap-3 overflow-y-auto overscroll-contain rounded-3xl p-6 sm:p-8">
          <Mail className="text-primary" aria-hidden />
          <DialogTitle className="font-heading text-3xl">
            {tr("Join a Tree")}
          </DialogTitle>
          <DialogDescription className="text-base leading-relaxed">
            {tr(
              "Use a friend’s invite code to visit their tree. Pick an ornament and tuck a greeting inside. Only the tree owner can open it from Christmas Day.",
            )}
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
                name="invite"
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
    </div>
  );
}

export function Help() {
  const { tr } = useLanguage();
  const ready = useDialogReady();

  return (
    <Dialog>
      <DialogTrigger
        disabled={!ready}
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
      <DialogContent className="max-h-[90dvh] overflow-y-auto overscroll-contain rounded-3xl p-6 sm:p-8">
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
