import { useLanguage } from "@/features/i18n/language";
import { Button, buttonVariants } from "@/components/ui/button";
import type { FormEvent, ReactNode } from "react";
import type { Command } from "./contract";
export interface FormProps {
  busy: boolean;
  blocked: boolean;
  run: (command: Command) => Promise<void>;
  check: ReactNode;
  submit: (event: FormEvent<HTMLFormElement>) => void;
}
export const field =
  "mt-1.5 min-h-12 w-full rounded-2xl border border-foreground/30 bg-background/90 px-4 text-base font-normal outline-offset-2 focus:outline-primary";
export const warning =
  "If you lose both this device session and your private code, only a verified recovery email can get your tree back.";
export const small = "text-sm text-muted-foreground leading-relaxed";
export const link =
  "inline-flex min-h-11 items-center justify-center text-sm font-semibold underline underline-offset-4";
export const primary = buttonVariants({ size: "hero", className: "w-full" });
export function RecoveryCode({
  treeId,
  run,
  busy,
}: Pick<FormProps, "run" | "busy"> & { treeId: string }) {
  const { tr } = useLanguage();
  return (
    <details className="text-left">
      <summary className="min-h-11 cursor-pointer rounded-lg py-3 text-sm font-semibold underline underline-offset-4 focus-visible:outline-primary">
        {tr("Private recovery code")}
      </summary>
      <p className={small}>
        {tr(
          "No email needed. Replacing your code immediately disables the old one. Copy the new code on the next screen and keep it private.",
        )}
      </p>
      <Button
        type="button"
        variant="outline"
        disabled={busy}
        className="mt-3 min-h-11 w-full"
        onClick={() => run({ action: "replaceCode", treeId })}
      >
        {tr("Replace private code")}
      </Button>
    </details>
  );
}
export function Address({ optional = false }: { optional?: boolean }) {
  const { tr } = useLanguage();

  return (
    <label className="block font-semibold">
      {tr("Recovery email")}{" "}
      {optional && (
        <span className="text-sm font-normal text-muted-foreground">
          {tr("(optional)")}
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
