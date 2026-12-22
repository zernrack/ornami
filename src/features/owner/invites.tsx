import { useState } from "react";
import { Button } from "@/components/ui/button";
import { greetingState } from "../reveal/status";
import { displayCode } from "../guest/contract";
import { ornament } from "../tree/ornaments/catalog";
import { giftLayout, limits } from "../tree/ornaments/gifts";
import { slots } from "../tree/ornaments/anchors";
import { field, link, small, type FormProps } from "./forms";
import type { ManagedTree } from "./contract";

export const removal =
  "Remove this ornament and permanently delete its greeting?";
export function Invites({
  tree,
  run,
  busy,
}: { tree: ManagedTree } & Pick<FormProps, "run" | "busy">) {
  const [status, setStatus] = useState("");
  const received = tree.received ?? [];
  const free = (tree.capacity ?? slots.length) - tree.placements.length;
  const gifts = received.filter((r) => r.kind === "gift").length;
  const { hidden } = giftLayout(gifts, tree.placements);
  const treeId = tree.id;
  const code = tree.inviteCode;
  function change(enabled: boolean) {
    if (
      code &&
      !confirm(
        "The current code and link will stop working immediately. Continue?",
      )
    )
      return;
    setStatus("");
    void run({ action: "invite", treeId, enabled });
  }
  async function copy(label: string, value: string) {
    try {
      await navigator.clipboard.writeText(value);
      setStatus(label + " copied.");
    } catch {
      setStatus("Select the public " + label + " above and copy it manually.");
    }
  }
  return (
    <section
      id="invites"
      className="mx-auto grid w-full max-w-5xl min-w-0 gap-7 border-t px-5 py-8 lg:col-span-2 lg:grid-cols-2"
    >
      <div className="grid min-w-0 content-start gap-3">
        <h2 className="font-heading text-3xl">Invite friends</h2>
        <p className={small}>
          Anyone with the link or code can see your tree and leave an ornament.
          Keep your recovery code private.
        </p>
        {code ? (
          <>
            {(
              [
                ["link", location.origin + "/t/" + code],
                ["code", displayCode(code)],
              ] as const
            ).map(([label, value]) => (
              <div key={label} className="flex items-center gap-2">
                <input
                  aria-label={"Public invite " + label}
                  className={field + " min-w-0"}
                  value={value}
                  readOnly
                  onFocus={(e) => e.target.select()}
                />
                <Button
                  className="min-h-11"
                  variant="outline"
                  onClick={() => copy(label, value)}
                >
                  Copy {label}
                </Button>
              </div>
            ))}
            <div className="flex gap-5">
              <button
                className={link}
                disabled={busy}
                onClick={() => change(true)}
              >
                Regenerate link
              </button>
              <button
                className={link}
                disabled={busy}
                onClick={() => change(false)}
              >
                Disable invites
              </button>
            </div>
          </>
        ) : (
          <Button size="hero" disabled={busy} onClick={() => change(true)}>
            Create invite link
          </Button>
        )}
        <p role="status">{status}</p>
      </div>
      <div className="min-w-0">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-3xl">Received greetings</h2>
          <button
            className={link}
            disabled={busy}
            onClick={() => run({ action: "open", treeId })}
          >
            Refresh
          </button>
        </div>
        <p>
          {received.length} received · {free} spot{free === 1 ? "" : "s"} left
        </p>
        <p>
          {tree.placements.length} ornament
          {tree.placements.length === 1 ? "" : "s"} · {gifts} overflow gift
          {gifts === 1 ? "" : "s"} · {received.length}/{limits.greetings}{" "}
          greetings
        </p>
        {hidden > 0 && <p>+{hidden} gifts beyond the 3D view</p>}
        <p className={small}>Newest first. Received gifts can’t be removed.</p>
        <ul className="max-h-[34rem] divide-y overflow-y-auto">
          {received.map((row) => {
            const { id, sender, at, kind } = row;
            const placement = tree.placements.find((p) => p.id === id);
            return (
              (kind === "gift" || placement) && (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <span className="[overflow-wrap:anywhere]">
                    <strong>
                      {placement
                        ? ornament(placement.ornamentId).name
                        : "Wrapped gift"}
                    </strong>{" "}
                    · {sender || "Anonymous"}
                    <br />
                    <time className={small} dateTime={at}>
                      {new Date(at).toLocaleString()}
                    </time>
                  </span>
                  {kind === "gift" || placement?.ornamentId === "gift" ? (
                    <span className={small}>
                      {greetingState(row, tree.serverNow)}
                    </span>
                  ) : (
                    <button
                      className={link + " text-primary"}
                      disabled={busy}
                      onClick={() => {
                        if (confirm(removal))
                          void run({
                            action: "remove",
                            treeId,
                            placementId: id,
                          });
                      }}
                    >
                      Remove
                    </button>
                  )}
                </li>
              )
            );
          })}
        </ul>
      </div>
    </section>
  );
}
