import { useLanguage } from "@/features/i18n/language";
import { useState } from "react";
import { LockKeyhole, Mail, MailOpen, Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Viewer, type RevealTarget } from "../tree/viewer";
import { Artwork } from "../tree/ornaments/artwork";
import { ornament } from "../tree/ornaments/catalog";
import { giftLayout } from "../tree/ornaments/gifts";
import type { ManagedTree } from "../owner/contract";
import type { RequestError } from "../owner/client";
import { themeFor } from "../tree/themes";
import { GiftCompilation } from "../sharing/gift-compilation";
import { GreetingCard } from "./card";
import { greetingState, type Received } from "./status";

interface Props {
  capture: import("../tree/capture").Capture;
  tree: ManagedTree;
  expired: (e: RequestError) => void;
  opened: (id: string, at: string, shareable: boolean) => void;
}
export function Collection({ capture, tree, opened, expired }: Props) {
  const { tr } = useLanguage();

  const [selected, select] = useState<string>();
  const [filter, setFilter] = useState<"All" | "Unopened" | "Gifts">("All");
  const rows = tree.received;
  const current = rows.find((r) => r.id === selected);
  const gifts = rows.filter((r) => r.kind === "gift");
  const { visible, hidden } = giftLayout(gifts.length, tree.placements);
  const placements = new Map(tree.placements.map((p) => [p.id, p]));
  const wraps = themeFor(tree.themeId).wraps;
  const numbers = new Map(gifts.map((r, i) => [r.id, gifts.length - i]));
  const targets: RevealTarget[] = [];
  function title(row: Received) {
    const model = placements.get(row.id);
    return row.kind === "gift"
      ? tr("Gift") + " " + numbers.get(row.id)
      : model
        ? tr(ornament(model.ornamentId).name)
        : tr("Ornament");
  }
  // Oldest gifts map to the first boxes, independent of new arrivals.
  rows.forEach((r) => {
    const state = greetingState(r, tree.serverNow);
    if (state === "Sealed") return;
    const base = { id: r.id, opened: state === "Opened", label: title(r) };
    if (r.kind === "gift") {
      const index = numbers.get(r.id)! - 1;
      if (index < visible) targets.push({ ...base, gift: index });
    } else {
      const placement = placements.get(r.id);
      if (placement) targets.push({ ...base, slotId: placement.slotId });
    }
  });
  const shown = rows.filter(
    (row) =>
      filter === "All" ||
      (filter === "Gifts" ? row.kind === "gift" : !row.openedAt),
  );
  return (
    <>
      <Viewer
        themeId={tree.themeId}
        glow={tree.glow}
        appearance={tree.appearance}
        capture={capture}
        previewOnly
        saved={tree.placements}
        giftCount={gifts.length}
        giftFinishes={gifts
          .slice()
          .reverse()
          .map((r) => r.finish)}
        reveal={{ targets, select }}
      />
      <section
        aria-label={tr("Greeting collection")}
        className="mx-auto grid w-full min-w-0 max-w-md gap-3 px-4 lg:col-start-1 lg:row-start-2 lg:self-start"
      >
        <div
          className="flex gap-2"
          role="group"
          aria-label={tr("Filter greetings")}
        >
          {(["All", "Unopened", "Gifts"] as const).map((name) => (
            <Button
              key={name}
              variant={filter === name ? "default" : "outline"}
              className="h-auto min-h-11 min-w-0 flex-1 rounded-full px-2 whitespace-normal"
              aria-pressed={filter === name}
              onClick={() => setFilter(name)}
            >
              {tr(name)}
              {name === "Gifts" ? " (" + gifts.length + ")" : ""}
            </Button>
          ))}
        </div>
        <GiftCompilation
          key={tree.id}
          treeId={tree.id}
          gifts={gifts.flatMap((row, i) =>
            row.shareable && greetingState(row, tree.serverNow) === "Opened"
              ? [
                  {
                    ...row,
                    number: gifts.length - i,
                    wrap: wraps[(gifts.length - i - 1) % wraps.length],
                  },
                ]
              : [],
          )}
        />
        {hidden > 0 && (
          <p className="flex items-center justify-center gap-1 rounded-xl bg-background/80 px-2 py-2 text-sm font-medium">
            <Gift className="mr-1 inline" size={16} aria-hidden />
            {hidden} {tr("more")} {hidden === 1 ? tr("gift") : tr("gifts")}{" "}
            {tr("in this collection")}
          </p>
        )}
        <ul
          className="grid max-h-[min(44svh,26rem)] gap-2 overflow-y-auto p-1"
          aria-label={tr("Received greetings")}
        >
          {shown.map((r) => {
            const state = greetingState(r, tree.serverNow);
            const Icon =
              state === "Sealed"
                ? LockKeyhole
                : state === "Opened"
                  ? MailOpen
                  : Mail;
            const design = ornament(placements.get(r.id)?.ornamentId ?? "gift");
            return (
              <li key={r.id}>
                <button
                  type="button"
                  disabled={state === "Sealed"}
                  onClick={() => select(r.id)}
                  data-state={state}
                  className="flex min-h-16 w-full items-center gap-2 rounded-2xl border bg-background/90 px-3 py-2 text-left shadow-sm enabled:hover:border-gold focus-visible:outline-primary disabled:shadow-none data-[state=Available]:border-gold/60 data-[state=Opened]:bg-background/50 data-[state=Opened]:shadow-none [&>svg]:size-10"
                >
                  <Artwork item={design} finish={r.finish} />
                  <span className="min-w-0 flex-1 text-sm">
                    <strong className="block [overflow-wrap:anywhere]">
                      {r.sender || tr("Anonymous")}
                    </strong>
                    {title(r)}
                  </span>
                  <span
                    className={
                      "inline-flex items-center gap-1 text-xs font-semibold " +
                      (state === "Available"
                        ? "text-primary font-bold"
                        : "text-muted-foreground")
                    }
                  >
                    <Icon aria-hidden size={16} />
                    {tr(state)}
                  </span>
                </button>
              </li>
            );
          })}
        </ul>
        {!shown.length && (
          <p role="status">
            {filter === "Unopened"
              ? tr("You’ve opened every greeting.")
              : tr("No gifts yet.")}
          </p>
        )}
      </section>
      {current && (
        <GreetingCard
          capture={capture}
          treeName={tree.name}
          petNames={Object.values(tree.appearance?.petNames ?? {}).join(" & ")}
          design={ornament(placements.get(current.id)?.ornamentId ?? "gift")}
          key={current.id}
          themeId={tree.themeId}
          treeId={tree.id}
          row={current}
          close={() => select(undefined)}
          expired={expired}
          opened={(at, shareable) => opened(current.id, at, shareable)}
        />
      )}
    </>
  );
}
