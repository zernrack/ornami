"use client";

import { CircleHelp, Mail, TreePine } from "lucide-react";
import { Button,buttonVariants } from "@/components/ui/button";
import {
  Dialog, DialogContent, DialogDescription, DialogTitle, DialogTrigger,
} from "@/components/ui/dialog";

const actions = [
  {
    label: "Join a Tree",
    icon: Mail,
    description: "Use a friend’s invite code to visit their tree. Pick an ornament and tuck a greeting inside. Only the tree owner can open it, starting on Christmas Day.",
    variant: "outline",
  },
] as const;

export function TreeActions() {
  return (
    <div className="flex flex-col justify-center gap-3 sm:flex-row lg:justify-start">
      <a href="/trees?new" className={buttonVariants({size:"hero",className:"shadow-md"})}><TreePine aria-hidden />Create Your Tree</a>
      {actions.map(({ label, icon: Icon, description, variant }) => (
        <Dialog key={label}>
          <DialogTrigger render={<Button size="hero" variant={variant}
            className={variant === "outline" ? "border-foreground/60" : "shadow-md hover:bg-[#91201e]"} />}>
            <Icon aria-hidden />{label}
          </DialogTrigger>
          <DialogContent className="gap-3 p-8">
            <Icon className="text-primary" aria-hidden />
            <DialogTitle className="font-heading text-3xl">{label}</DialogTitle>
            <DialogDescription className="text-base leading-relaxed">{description}</DialogDescription>
            <p className="font-semibold text-primary">Coming soon. This preview doesn’t save anything.</p>
          </DialogContent>
        </Dialog>
      ))}
    </div>
  );
}

export function Help() {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" size="icon-lg" className="size-11 rounded-full" aria-label="Frequently asked questions" />}>
        <CircleHelp className="size-5" aria-hidden />
      </DialogTrigger>
      <DialogContent className="p-8">
        <DialogTitle className="font-heading text-3xl">About Ornami</DialogTitle>
        <DialogDescription>Create a tree now. Invitations and greetings are coming later.</DialogDescription>
        <dl className="grid gap-2 leading-relaxed [&_dt]:font-bold">
          <dt>Do I need an account?</dt>
          <dd>No. Save your private recovery code after creating your tree.</dd>
          <dt>What can I share?</dt>
          <dd>Keep your recovery code private. Sharing is not available yet.</dd>
          <dt>Can guests read other greetings?</dt>
          <dd>No. Guests see the ornaments. Only the owner can read the messages from December 25 onward.</dd>
        </dl>
      </DialogContent>
    </Dialog>
  );
}
