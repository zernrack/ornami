import { buttonVariants } from "@/components/ui/button";
import type { FormEvent, ReactNode } from "react";
import type { Command } from "./contract";
export interface FormProps {
  busy: boolean;
  blocked: boolean;
  run: (command: Command) => Promise<void>;
  check: ReactNode;
  submit: (event: FormEvent<HTMLFormElement>) => void;
}
export const backgrounds = {
  gold: "bg-[radial-gradient(ellipse_at_66%_42%,#ffe6ae,transparent_53%)]",
  rose: "bg-[radial-gradient(ellipse_at_66%_42%,#ffc9bd,transparent_53%)]",
  pine: "bg-[radial-gradient(ellipse_at_66%_42%,#bfdfc5,transparent_53%)]",
};
export const field =
  "mt-1.5 min-h-12 w-full rounded-2xl border border-foreground/30 bg-background/90 px-4 text-base font-normal outline-offset-2 focus:outline-primary";
export const warning =
  "If you lose both this device session and your private code, only a verified recovery email can get your tree back.";
export const small = "text-sm text-muted-foreground leading-relaxed";
export const link =
  "inline-flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4";
export const primary = buttonVariants({ size: "hero", className: "w-full" });
export function Address({ optional = false }: { optional?: boolean }) {
  return (
    <label className="block font-semibold">
      Recovery email{" "}
      {optional && (
        <span className="text-sm font-normal text-muted-foreground">
          (optional)
        </span>
      )}
      <input
        className={field}
        name="email"
        type="email"
        required={!optional}
        spellCheck={false}
        autoComplete="email"
        maxLength={254}
        placeholder="you@example.com"
      />
    </label>
  );
}
