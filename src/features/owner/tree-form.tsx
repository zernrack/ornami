import { useState, type ReactNode } from "react";
import { ArrowRight, LockKeyhole, Check } from "lucide-react";
import { themeFor, backdrop } from "../tree/themes";
import { Button } from "@/components/ui/button";
import type { Reply, ManagedTree, Glow } from "./contract";
import { Address, field, small, link, warning, type FormProps } from "./forms";

export function TreeForm({
  mode,
  tree,
  home,
  glow,
  setGlow,
  themeId,
  setThemeId,
  feedback,
  run,
  busy,
  check,
  blocked,
  submit,
}: FormProps & {
  mode: "create" | "settings";
  tree?: ManagedTree;
  home: Reply;
  glow: Glow;
  themeId: string;
  setThemeId: (id: string) => void;
  setGlow: (value: Glow) => void;
  feedback: ReactNode;
}) {
  const [deleting, setDeleting] = useState(false);
  return (
    <div className="mx-auto grid w-full max-w-md gap-4 px-5 lg:col-start-1 lg:row-start-2 lg:self-start">
      <form method="post" className="grid gap-4" onSubmit={submit}>
        <label className="font-semibold">
          Tree name
          <input
            required
            maxLength={70}
            name="name"
            autoComplete="off"
            defaultValue={tree?.name}
            className={field}
            placeholder="Our family Christmas…"
          />
        </label>
        <div>
          <label className="font-semibold">
            Theme
            <select
              className={field}
              name="themeId"
              required
              value={themeId}
              onChange={(e) => setThemeId(e.target.value)}
              aria-describedby="theme-note"
            >
              {mode === "settings" &&
                tree?.themeId &&
                !home.themes?.some((t) => t.id === tree.themeId) && (
                  <option value={tree.themeId}>
                    {themeFor(tree.themeId).name} (current)
                  </option>
                )}
              {!home.themes?.length && (
                <option value="">No themes available</option>
              )}
              {home.themes?.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          </label>
          <p className={small + " mt-1"} id="theme-note">
            {themeFor(themeId).description}
          </p>
        </div>
        <fieldset>
          <legend className="mb-1.5 font-semibold">Tree glow</legend>
          <div className="flex gap-2">
            {(["gold", "rose", "pine"] as const).map((g) => (
              <button
                type="button"
                style={backdrop(themeId, g)}
                className="flex min-h-11 flex-1 items-center justify-center gap-1 rounded-full border font-medium capitalize aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
                key={g}
                aria-label={g[0].toUpperCase() + g.slice(1)}
                aria-pressed={glow === g}
                onClick={() => setGlow(g)}
              >
                {glow === g && <Check size={15} aria-hidden />}
                {g}
              </button>
            ))}
          </div>
        </fieldset>
        {mode === "create" && (
          <>
            <Address optional />
            {check}
          </>
        )}
        <Button
          type="submit"
          size="hero"
          disabled={mode === "create" ? blocked || !home.themes?.length : busy}
        >
          {mode === "create" ? "Create my tree" : "Save changes"}{" "}
          <ArrowRight aria-hidden />
        </Button>
      </form>
      {mode === "create" && (
        <p className="flex items-center justify-center gap-2 text-sm text-muted-foreground">
          <LockKeyhole size={15} aria-hidden />
          No account needed. Your tree starts empty.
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
            Back to decorating
          </Button>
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
                ? "Recovery email verified."
                : "No verified email."}{" "}
              {tree.pending && "Verification pending."}
            </p>
            <Address />
            {check}
            <Button
              type="submit"
              variant="outline"
              className="min-h-11"
              disabled={blocked}
            >
              Send verification link
            </Button>
          </form>
          <p className={small}>{warning}</p>
          <button
            disabled={busy}
            className={link}
            onClick={() => run({ action: "logout", treeId: tree.id })}
          >
            Sign out of this tree
          </button>
          {deleting ? (
            <div className="grid gap-2 rounded-2xl border border-primary p-4">
              <p>
                Delete this tree, all its decorations, gifts and sealed
                greetings permanently? This can’t be undone.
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
                Permanently delete tree
              </Button>
              <button className={link} onClick={() => setDeleting(false)}>
                Cancel
              </button>
            </div>
          ) : (
            <button
              className="min-h-11 font-semibold text-primary"
              onClick={() => setDeleting(true)}
            >
              Delete tree
            </button>
          )}
        </>
      )}
    </div>
  );
}
