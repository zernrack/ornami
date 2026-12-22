import { useLanguage } from "@/features/i18n/language";
import { useRef, useState, type ReactNode } from "react";
import { ArrowRight, LockKeyhole, ArrowLeft } from "lucide-react";
import { AppearanceEditor, type AppearanceProps } from "./appearance-editor";
import { Button } from "@/components/ui/button";
import type { Reply, ManagedTree } from "./contract";
import {
  RecoveryCode,
  Address,
  field,
  small,
  link,
  warning,
  type FormProps,
} from "./forms";

export function TreeForm({
  mode,
  tree,
  home,
  details,
  setDetails,
  feedback,
  run,
  busy,
  check,
  blocked,
  submit,
  ...style
}: FormProps &
  AppearanceProps & {
    mode: "create" | "settings";
    tree?: ManagedTree;
    home: Reply;
    details: boolean;
    setDetails: (next: boolean) => void;
    feedback: ReactNode;
  }) {
  const { tr } = useLanguage();

  const panel = useRef<HTMLDivElement>(null);
  function changeStep(next: boolean) {
    setDetails(next);
    requestAnimationFrame(() =>
      panel.current
        ?.querySelector<HTMLElement>(next ? 'input[name="name"]' : "select")
        ?.focus(),
    );
  }
  const [deleting, setDeleting] = useState(false);
  return (
    <div
      ref={panel}
      className="mx-auto grid w-full min-w-0 max-w-md gap-4 px-4 lg:col-start-1 lg:row-start-2 lg:self-start"
    >
      {!details && (
        <fieldset disabled={busy} className="min-w-0">
          <AppearanceEditor
            themes={home.themes ?? []}
            current={tree?.themeId}
            {...style}
          />
        </fieldset>
      )}
      {mode === "create" && !details && (
        <Button size="hero" onClick={() => changeStep(true)}>
          {tr("Continue to details")}
          <ArrowRight aria-hidden />
        </Button>
      )}
      <form
        method="post"
        className={mode === "create" && !details ? "hidden" : "grid gap-4"}
        onSubmit={submit}
      >
        {mode === "create" && (
          <button
            type="button"
            className={link + " justify-self-start gap-2"}
            disabled={busy}
            onClick={() => changeStep(false)}
          >
            <ArrowLeft size={16} aria-hidden />
            {tr("Edit appearance")}
          </button>
        )}
        <label className="font-semibold">
          {tr("Tree name")}
          <input
            required
            maxLength={70}
            name="name"
            autoComplete="off"
            defaultValue={tree?.name}
            className={field}
            placeholder={tr("Our family Christmas…")}
          />
        </label>
        {mode === "create" && (
          <>
            <Address optional />
            {details && check}
          </>
        )}
        <Button
          type="submit"
          size="hero"
          disabled={mode === "create" ? blocked || !home.themes?.length : busy}
        >
          {mode === "create" ? tr("Create my tree") : tr("Save changes")}{" "}
          <ArrowRight aria-hidden />
        </Button>
      </form>
      {mode === "create" && (
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <LockKeyhole size={15} aria-hidden />
          {tr("No account needed. Your tree starts empty.")}
        </p>
      )}
      {feedback}
      {mode === "settings" && tree && (
        <>
          <Button
            variant="outline"
            className="min-h-11"
            disabled={busy}
            onClick={() => run({ action: "open", treeId: tree.id })}
          >
            {tr("Back to decorating")}
          </Button>
          <RecoveryCode treeId={tree.id} run={run} busy={busy} />
          <form
            method="post"
            className="grid gap-3 border-t pt-4"
            onSubmit={(event) => {
              event.preventDefault();
              void run({
                action: "email",
                treeId: tree.id,
                email: String(
                  new FormData(event.currentTarget).get("email"),
                ).trim(),
              });
            }}
          >
            <p>
              {tree.verified
                ? tr("Recovery email verified.")
                : tr("No verified email.")}{" "}
              {tree.pending && tr("Verification pending.")}
            </p>
            <Address />
            {check}
            <Button
              type="submit"
              variant="outline"
              className="min-h-11"
              disabled={blocked}
            >
              {tr("Send verification link")}
            </Button>
          </form>
          <p className={small}>{tr(warning)}</p>
          <button
            disabled={busy}
            className={link}
            onClick={() => run({ action: "logout", treeId: tree.id })}
          >
            {tr("Sign out of this tree")}
          </button>
          {deleting ? (
            <div className="grid gap-2 rounded-2xl border border-primary p-4">
              <p>
                {tr(
                  "Delete this tree, all its decorations, gifts and sealed greetings permanently? This can’t be undone.",
                )}
              </p>
              <Button
                className="min-h-11"
                disabled={busy}
                onClick={() =>
                  run({
                    action: "delete",
                    treeId: tree.id,
                    confirmation: "DELETE",
                  })
                }
              >
                {tr("Permanently delete tree")}
              </Button>
              <button className={link} onClick={() => setDeleting(false)}>
                {tr("Cancel")}
              </button>
            </div>
          ) : (
            <button
              className="min-h-11 font-semibold text-primary"
              onClick={() => setDeleting(true)}
            >
              {tr("Delete tree")}
            </button>
          )}
        </>
      )}
    </div>
  );
}
