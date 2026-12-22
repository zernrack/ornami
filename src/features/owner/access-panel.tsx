import { useLanguage } from "@/features/i18n/language";
import Image from "next/image";
import { ArrowRight, ChevronRight, Copy, KeyRound, Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import {
  Address,
  RecoveryCode,
  field,
  primary,
  small,
  link,
  warning,
  type FormProps,
} from "./forms";
import type { Reply } from "./contract";
import type { Mode } from "./owner-page";

const recoveryNotice =
  "Restoring this tree signs out its previous owner session, even on another device. You’ll get a new private code. Your old code will stop working.";

export function AccessPanel({
  mode,
  home,
  handoff,
  expired,
  token,
  go,
  setMessage,
  run,
  busy,
  blocked,
  submit,
  check,
}: FormProps & {
  mode: Mode;
  home: Reply;
  handoff?: Reply;
  expired: boolean;
  token: string;
  go: (next: Mode) => void;
  setMessage: (value: string) => void;
}) {
  const { tr } = useLanguage();

  return (
    <>
      {" "}
      {mode === "list" && (
        <>
          {home.expired && (
            <p>
              {tr(
                "One or more sessions expired. Use a private code or a verified email to return.",
              )}
            </p>
          )}
          {!home.trees?.length && (
            <p>
              {tr(
                "No trees are open on this device. Create one or restore a tree you already own.",
              )}
            </p>
          )}
          {home.trees?.map((item) => (
            <div
              key={item.id}
              className="rounded-2xl border bg-background px-4 shadow-sm"
            >
              <button
                disabled={busy}
                className="flex w-full min-h-16 items-center gap-3 text-left font-semibold hover:underline"
                onClick={() => run({ action: "open", treeId: item.id })}
              >
                <Image src="/parol.svg" alt="" width={25} height={30} />
                <span className="min-w-0 flex-1 break-words">{item.name}</span>
                <ChevronRight aria-hidden />
              </button>
              <RecoveryCode treeId={item.id} run={run} busy={busy} />
            </div>
          ))}
          <a className={primary} href="/trees?new">
            {tr("Create a tree")} <ArrowRight aria-hidden />
          </a>
          <button className={link} onClick={() => go("code")}>
            {tr("Restore access")}
          </button>
        </>
      )}
      {mode === "handoff" && handoff && (
        <>
          <p>
            {tr("This is your")} <strong>{tr("private recovery code")}</strong>
            {tr(
              ". It’s shown once. Save it in a password manager. Share only your public invite code with friends.",
            )}
          </p>
          <div className="grid gap-2 rounded-2xl border bg-background p-4 shadow-sm">
            <code className="break-all text-lg select-all">{handoff.code}</code>
            <Button
              variant="outline"
              className="min-h-11"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(handoff.code!);
                  setMessage("Code copied.");
                } catch {
                  setMessage("Select and copy the code above.");
                }
              }}
            >
              <Copy aria-hidden />
              {tr("Copy private code")}
            </Button>
          </div>
          {handoff.sent !== undefined && (
            <p>
              {handoff.sent
                ? tr("Check your email to verify it within 15 minutes.")
                : tr(
                    "We couldn’t confirm email delivery. Retry in Tree settings after opening your tree.",
                  )}
            </p>
          )}
          <p className={small}>{tr(warning)}</p>
          <Button
            size="hero"
            disabled={busy}
            onClick={() => run({ action: "open", treeId: handoff.treeId! })}
          >
            {tr("I’ve saved my code")} <ArrowRight aria-hidden />
          </Button>
        </>
      )}
      {(mode === "code" || mode === "request") && (
        <>
          {expired && <p>{tr("Your session has ended.")}</p>}
          <form method="post" className="grid gap-4" onSubmit={submit}>
            {mode === "request" ? (
              <Address />
            ) : (
              <label className="font-semibold">
                {tr("Private recovery code")}
                <input
                  required
                  type="password"
                  name="code"
                  maxLength={60}
                  autoComplete="off"
                  spellCheck={false}
                  className={field}
                />
              </label>
            )}
            <p className={small}>
              {mode === "request"
                ? tr(
                    "Use your verified email. Requesting a link won’t sign you out. Confirming recovery will.",
                  )
                : tr(recoveryNotice)}
            </p>
            {check}
            <Button disabled={blocked} type="submit" size="hero">
              {mode === "code" ? (
                <>
                  <KeyRound aria-hidden />
                  {tr("Restore my tree")}
                </>
              ) : (
                <>
                  <Mail aria-hidden />
                  {tr("Email me a link")}
                </>
              )}
            </Button>
          </form>
          <button
            className={link}
            onClick={() => go(mode === "code" ? "request" : "code")}
          >
            {mode === "code"
              ? tr("Use a verified email instead")
              : tr("Use my private code")}
          </button>
          <p className={small}>{tr(warning)}</p>
        </>
      )}
      {(mode === "verify" || mode === "recover") && (
        <>
          <p>
            {mode === "verify"
              ? tr("Confirm you requested recovery email setup for your tree.")
              : tr(recoveryNotice)}{" "}
            {tr("If you didn’t request this, close the page.")}
          </p>
          {check}
          <Button
            disabled={blocked}
            size="hero"
            onClick={() => run({ action: mode, token })}
          >
            {mode === "verify" ? tr("Confirm my email") : tr("Restore my tree")}
          </Button>
        </>
      )}
      {(mode === "verified" || mode === "deleted") && (
        <>
          <p>
            {mode === "verified"
              ? tr("This email can now help you restore your tree.")
              : tr("Your tree and its decorations have been removed.")}
          </p>
          <a href="/trees" className={primary}>
            {tr("My trees")}
          </a>
        </>
      )}
    </>
  );
}
