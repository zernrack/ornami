import { Fireworks } from "./fireworks";
import { useLanguage } from "@/features/i18n/language";
import { useEffect, useEffectEvent, useRef, useState } from "react";
import Image from "next/image";
import { capiz } from "../tree/themes";
import { Artwork } from "../tree/ornaments/artwork";
import { ornament } from "../tree/ornaments/catalog";
import {
  Dialog,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
} from "@/components/ui/dialog";
import { Button } from "@/components/ui/button";
import { call, RequestError } from "../owner/client";
import type { GreetingCardData } from "../owner/contract";
import type { Received } from "./status";
import { WishEditor } from "../sharing/wish-editor";
import type { Capture } from "../tree/capture";

interface Props {
  capture: Capture;
  treeName: string;
  petNames: string;
  design: ReturnType<typeof ornament>;
  themeId: string;
  treeId: string;
  row: Received;
  close: () => void;
  expired: (e: RequestError) => void;
  opened: (at: string, shareable: boolean) => void;
}

export function GreetingCard({
  capture,
  treeName,
  petNames,
  design,
  themeId,
  treeId,
  row,
  close,
  expired,
  opened,
}: Props) {
  const { tr } = useLanguage();

  const [card, setCard] = useState<GreetingCardData>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const onClose = useEffectEvent(close);
  const onExpired = useEffectEvent(expired);
  // Keep the receipt tied to the selected ID even if the owner closes the card while saving.
  const onOpened = useRef(opened);
  const closed = useRef(false);
  useEffect(() => {
    let active = true;
    const current = () => active && !closed.current && !document.hidden;
    const target = { treeId, placementId: row.id };
    function hide() {
      if (document.hidden) {
        closed.current = true;
        onClose();
      }
    }
    document.addEventListener("visibilitychange", hide);
    async function read() {
      try {
        const { card } = await call({ ...target, action: "readGreeting" });
        if (!current()) return;
        if (!card) throw Error();
        setCard(card);
        const at =
          card.openedAt ??
          (await call({ ...target, action: "acknowledgeGreeting" })).openedAt;
        if (!at) throw Error();
        if (current()) setCard({ ...card, openedAt: at });
        onOpened.current(at, card.allowSharing === true);
      } catch (e) {
        if (!current()) return;
        if (e instanceof RequestError && e.status === 401) {
          onExpired(e);
          return;
        }
        setError(
          e instanceof RequestError && e.status === 404
            ? "This greeting is sealed or no longer available. Refresh the tree to check."
            : e instanceof RequestError && e.status === 429
              ? e.message
              : "We couldn’t confirm this opening. Check your connection and try again.",
        );
      }
    }
    void read();
    return () => {
      active = false;
      document.removeEventListener("visibilitychange", hide);
    };
  }, [treeId, row.id, attempt]);
  return (
    <Dialog
      open
      onOpenChange={(value) => {
        if (!value) {
          closed.current = true;
          close();
        }
      }}
    >
      <DialogContent className="max-h-[88svh] overflow-y-auto overscroll-contain rounded-3xl border-4 border-double border-gold bg-background px-6 py-7 text-center sm:max-w-md motion-reduce:animate-none">
        <div
          aria-hidden
          className="relative flex items-center justify-center gap-4 text-gold motion-safe:animate-in motion-safe:zoom-in-75 motion-safe:duration-500 [&>svg]:size-14"
        >
          {card && row.kind === "gift" && <Fireworks gift />}✦
          {row.kind === "gift" || row.finish ? (
            <Artwork item={design} finish={row.finish} />
          ) : themeId === capiz.id ? (
            <Artwork item={ornament("capiz-star")} />
          ) : (
            <Image src="/parol.svg" width={50} height={60} alt="" />
          )}
          ✦
        </div>
        <DialogTitle className="font-heading text-3xl italic leading-tight text-primary">
          Maligayang Pasko!
        </DialogTitle>
        <DialogDescription className="text-base font-semibold text-foreground [overflow-wrap:anywhere]">
          {tr("From")} {(card ? card.sender : row.sender) || tr("Anonymous")}
        </DialogDescription>
        {card ? (
          <p
            dir="auto"
            className="border-y border-gold/50 py-5 text-start font-heading text-lg sm:text-xl leading-relaxed whitespace-pre-wrap [overflow-wrap:anywhere] motion-safe:animate-in motion-safe:fade-in motion-safe:slide-in-from-bottom-2"
          >
            {card.message}
          </p>
        ) : (
          !error && <p role="status">{tr("Opening your greeting…")}</p>
        )}
        {error && (
          <>
            <p role="alert">{tr(error)}</p>
            <Button
              className="min-h-11"
              variant="outline"
              onClick={() => {
                setError("");
                setAttempt((n) => n + 1);
              }}
            >
              {tr("Try again")}
            </Button>
          </>
        )}
        {card?.allowSharing === true && card.openedAt && !error && (
          <WishEditor
            card={card}
            capture={capture}
            treeName={treeName}
            petNames={petNames}
          />
        )}
        <DialogClose render={<Button size="hero" />}>
          {tr("Back to my tree")}
        </DialogClose>
      </DialogContent>
    </Dialog>
  );
}
