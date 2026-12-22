import { useState } from "react";
import { Button } from "@/components/ui/button";
import { displayCode } from "../guest/contract";
import { ornament } from "../tree/ornaments/catalog";
import { slots } from "../tree/ornaments/anchors";
import { field, link, small, type FormProps } from "./forms";
import type { ManagedTree } from "./contract";

export const removal =
  "Remove this ornament and permanently delete its sealed greeting?";
export function Invites({
  tree,
  run,
  busy,
}: { tree: ManagedTree } & Pick<FormProps, "run" | "busy">) {
  const [status, setStatus] = useState("");
  const received = tree.received ?? [];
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
          <h2 className="font-heading text-3xl">Received ornaments</h2>
          <button
            className={link}
            disabled={busy}
            onClick={() => run({ action: "open", treeId })}
          >
            Refresh
          </button>
        </div>
        <p>
          {received.length} received ·{" "}
          {(tree.capacity ?? slots.length) - tree.placements.length} spots left
        </p>
        <p className={small}>Newest first. Greetings stay sealed.</p>
        <ul className="divide-y">
          {received.map(({ id, sender, at }) => {
            const placement = tree.placements.find((p) => p.id === id);
            return (
              placement && (
                <li
                  key={id}
                  className="flex items-center justify-between gap-3 py-3"
                >
                  <span className="[overflow-wrap:anywhere]">
                    <strong>{ornament(placement.ornamentId).name}</strong> ·{" "}
                    {sender || "Anonymous"}
                    <br />
                    <time className={small} dateTime={at}>
                      {new Date(at).toLocaleString()}
                    </time>
                  </span>
                  <button
                    className={link + " text-primary"}
                    disabled={busy}
                    onClick={() => {
                      if (confirm(removal))
                        void run({ action: "remove", treeId, placementId: id });
                    }}
                  >
                    Remove
                  </button>
                </li>
              )
            );
          })}
        </ul>
      </div>
    </section>
  );
}
