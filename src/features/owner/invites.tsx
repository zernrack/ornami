import { Artwork } from "../tree/ornaments/artwork";
import { useLanguage } from "@/features/i18n/language";
import { InviteActions } from "../sharing/actions";
import { Button } from "@/components/ui/button";
import { greetingState } from "../reveal/status";

import { ornament } from "../tree/ornaments/catalog";
import { giftLayout, limits } from "../tree/ornaments/gifts";
import { slots } from "../tree/ornaments/anchors";
import { link, small, type FormProps } from "./forms";
import type { ManagedTree } from "./contract";

export const removal =
  "Remove this ornament and permanently delete its greeting?";
export function Invites({
  tree,
  run,
  busy,
}: { tree: ManagedTree } & Pick<FormProps, "run" | "busy">) {
  const { tr, tag, count: quantity } = useLanguage();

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
        tr(
          "The current code and link will stop working immediately. Continue?",
        ),
      )
    )
      return;

    void run({ action: "invite", treeId, enabled });
  }
  return (
    <section
      id="invites"
      tabIndex={-1}
      aria-labelledby="invite-title"
      className="mx-auto grid w-full max-w-5xl min-w-0 gap-7 border-t px-5 py-8 lg:col-span-2 lg:grid-cols-2"
    >
      <div className="grid min-w-0 content-start gap-3">
        <h2 id="invite-title" className="font-heading text-3xl">
          {tr("Invite friends")}
        </h2>
        <p className={small}>
          {tr(
            "Anyone with the link or code can see your tree and leave an ornament. Keep your recovery code private.",
          )}
        </p>
        <button
          className={link + " min-h-11"}
          disabled={busy}
          onClick={() => run({ action: "pause", treeId, paused: !tree.paused })}
        >
          {tr(tree.paused ? "Resume contributions" : "Pause contributions")}
        </button>
        {code ? (
          <>
            <InviteActions key={code} code={code} />
            <div className="flex flex-wrap gap-x-5">
              <button
                className={link}
                disabled={busy}
                onClick={() => change(true)}
              >
                {tr("Regenerate link")}
              </button>
              <button
                className={link}
                disabled={busy}
                onClick={() => change(false)}
              >
                {tr("Disable invites")}
              </button>
            </div>
          </>
        ) : (
          <Button size="hero" disabled={busy} onClick={() => change(true)}>
            {tr("Create invite link")}
          </Button>
        )}
      </div>
      <div className="min-w-0">
        <div className="flex items-center justify-between">
          <h2 className="font-heading text-3xl">{tr("Received greetings")}</h2>
          <button
            className={link}
            disabled={busy}
            onClick={() => run({ action: "open", treeId })}
          >
            {tr("Refresh")}
          </button>
        </div>
        <p>
          {received.length} {tr("received")} · {quantity(free, "spot")}{" "}
          {tr("left")}
        </p>
        <p>
          {quantity(tree.placements.length, "ornament")} ·{" "}
          {quantity(gifts, "overflow gift")} · {received.length}/
          {limits.greetings} {tr("greetings")}
        </p>
        {hidden > 0 && (
          <p className="my-2 text-sm font-semibold">
            +{hidden} {tr("more")} {hidden === 1 ? tr("gift") : tr("gifts")}{" "}
            {tr("in your collection")}
          </p>
        )}
        <p className={small}>
          {tr(
            "Newest first. Removing a gift or ornament also deletes its greeting.",
          )}
        </p>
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
                  {row.finish && (
                    <Artwork
                      item={ornament(placement?.ornamentId ?? "gift")}
                      finish={row.finish}
                    />
                  )}
                  <span className="[overflow-wrap:anywhere]">
                    <strong>
                      {placement
                        ? tr(ornament(placement.ornamentId).name)
                        : tr("Wrapped gift")}
                    </strong>{" "}
                    · {sender || tr("Anonymous")}
                    <br />
                    <time className={small} dateTime={at}>
                      {new Date(at).toLocaleString(tag)}
                    </time>
                  </span>
                  <div className="grid justify-items-end gap-1">
                    <span className={small}>
                      {tr(greetingState(row, tree.serverNow))}
                    </span>
                    <button
                      className={link + " min-h-11 text-primary"}
                      disabled={busy}
                      onClick={() => {
                        if (
                          confirm(
                            tr(
                              kind === "gift"
                                ? "Permanently remove this gift and greeting?"
                                : removal,
                            ),
                          )
                        )
                          void run({
                            action: "remove",
                            treeId,
                            placementId: id,
                          });
                      }}
                    >
                      {tr("Remove")}
                    </button>
                  </div>
                </li>
              )
            );
          })}
        </ul>
      </div>
    </section>
  );
}
