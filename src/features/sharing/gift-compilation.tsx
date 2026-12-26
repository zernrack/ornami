import { useEffect, useState } from "react";
import { Film } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import { useLanguage } from "../i18n/language";
import { giftGifLimit } from "../owner/contract";
import { call } from "../owner/client";
import type { Received } from "../reveal/status";
import { Artwork } from "../tree/ornaments/artwork";
import { ornament } from "../tree/ornaments/catalog";

import type { Palette } from "../tree/ornaments/finish";

type Gift = Received & { number: number; wrap: Palette };
type Props = { treeId: string; gifts: Gift[] };
export function GiftCompilation({ treeId, gifts }: Props) {
  const { tr, locale } = useLanguage();
  const [open, setOpen] = useState(false);
  useEffect(() => {
    function hide() {
      if (document.hidden) setOpen(false);
    }
    document.addEventListener("visibilitychange", hide);
    return () => document.removeEventListener("visibilitychange", hide);
  }, []);
  if (!gifts.length) return null;
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className="min-h-11 rounded-full" variant="outline" />}
      >
        <Film aria-hidden />
        {tr("Make a gift GIF")}
      </DialogTrigger>
      <DialogContent className="max-h-[92dvh] overflow-y-auto rounded-3xl bg-background text-center sm:max-w-md">
        <DialogTitle className="font-heading text-2xl">
          {tr("Make a gift GIF")}
        </DialogTitle>
        <DialogDescription>
          {tr("Choose up to")} {giftGifLimit}{" "}
          {tr(
            "opened gifts in playback order. Shareable GIFs include approved messages only. Sender names stay hidden.",
          )}
        </DialogDescription>
        {open && <Picker key={locale} treeId={treeId} gifts={gifts} />}
      </DialogContent>
    </Dialog>
  );
}
function Picker({ treeId, gifts }: Props) {
  const { tr } = useLanguage();
  const [selection, set] = useState<Gift[]>([]);
  const [privateCopy, setPrivateCopy] = useState(false);
  const eligible = privateCopy ? gifts : gifts.filter((gift) => gift.shareable);
  const [preview, show] = useState(false);
  if (preview)
    return (
      <>
        <Result treeId={treeId} gifts={selection} privateCopy={privateCopy} />
        <Button
          variant="outline"
          className="min-h-11"
          onClick={() => show(false)}
        >
          {tr("Change selection")}
        </Button>
      </>
    );
  return (
    <>
      {gifts.some((gift) => !gift.shareable) && (
        <label className="flex min-h-11 items-center gap-3 text-start font-semibold">
          <input
            type="checkbox"
            className="size-5 shrink-0 accent-primary"
            checked={privateCopy}
            onChange={(event) => {
              set([]);
              setPrivateCopy(event.target.checked);
            }}
          />
          {tr("Private GIF · include all opened gifts")}
        </label>
      )}
      {privateCopy && (
        <p className="text-start text-sm font-medium">
          {tr("For your eyes only. This download contains private messages. Keep it on a trusted device and do not share it.")}
        </p>
      )}
      {!eligible.length && (
        <p role="status" className="text-sm">
          {tr("No opened gifts are approved for sharing. Choose Private GIF to save your messages for yourself.")}
        </p>
      )}
      <div className="grid max-h-[39dvh] gap-1 overflow-y-auto p-1">
        {eligible.map((g) => {
          const index = selection.findIndex((r) => r.id === g.id);
          return (
            <button
              key={g.id}
              type="button"
              className="flex min-h-12 items-center gap-3 rounded-xl border p-2 text-start aria-pressed:border-primary aria-pressed:bg-muted disabled:opacity-50"
              aria-pressed={index >= 0}
              disabled={index < 0 && selection.length >= giftGifLimit}
              onClick={() =>
                set(
                  index >= 0
                    ? selection.filter((r) => r.id !== g.id)
                    : [...selection, g],
                )
              }
            >
              <Artwork
                item={ornament("gift")}
                finish={g.finish}
                wrap={g.wrap}
              />
              <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">
                {tr("Gift")} {g.number} · {g.sender || tr("Anonymous")}
                <span className="block text-sm text-muted-foreground">
                  {tr(g.shareable ? "Includes greeting" : "Private message")}
                </span>
              </span>
              {index >= 0 && (
                <span className="rounded-full bg-primary px-3 py-1 text-primary-foreground">
                  {index + 1}
                </span>
              )}
            </button>
          );
        })}
      </div>
      <Button
        className="min-h-11 rounded-full"
        disabled={!selection.length}
        onClick={() => show(true)}
      >
        {tr("Preview GIF")} · {selection.length}/{giftGifLimit}
      </Button>
    </>
  );
}
function Result({ treeId, gifts, privateCopy }: Props & { privateCopy: boolean }) {
  const { tr, locale } = useLanguage();
  const [messages, setMessages] = useState<string[]>([]);
  const [url, setUrl] = useState("");
  const [failed, fail] = useState(false);
  const [playing, play] = useState(false);
  const [done, setDone] = useState(0);
  useEffect(() => {
    const abort = new AbortController();
    let objectUrl = "";
    async function generate() {
      const [{ giftGif }, { wishes }] = await Promise.all([
        import("./gift-gif"),
        call({
          action: "exportGifts", treeId, ids: gifts.map((g) => g.id),
          privateCopy: privateCopy || undefined,
        }),
      ]);
      // A stale selection must never silently replace an expected message.
      if (
        !wishes ||
        wishes.length !== gifts.length ||
        (!privateCopy && wishes.some((wish) => wish.allowSharing !== true))
      ) throw Error();
      const file = await giftGif(
        wishes,
        gifts.map(({ finish, wrap }) => ({ finish, wrap })),
        locale,
        abort.signal,
        setDone,
        privateCopy,
      );
      if (abort.signal.aborted) return;
      objectUrl = URL.createObjectURL(file);
      setMessages(wishes.map((w) => w.message));
      setUrl(objectUrl);
      play(!window.matchMedia("(prefers-reduced-motion: reduce)").matches);
    }
    void generate().catch(() => {
      if (!abort.signal.aborted) fail(true);
    });
    return () => {
      abort.abort();
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [treeId, gifts, locale, privateCopy]);
  if (failed)
    return (
      <p role="alert">
        {tr("Couldn’t make the GIF. Refresh your tree and try again.")}
      </p>
    );
  if (!url)
    return (
      <p role="status">
        {tr("Preparing GIF…")} {done}/{gifts.length}
      </p>
    );
  return (
    <>
      {playing && (
        // eslint-disable-next-line @next/next/no-img-element
        <img
          src={url}
          alt={tr("Gift GIF preview")}
          className="mx-auto max-h-[34dvh] rounded-xl"
        />
      )}
      <Button
        className="min-h-11"
        variant="outline"
        onClick={() => play(!playing)}
      >
        {tr(playing ? "Stop preview" : "Play preview")}
      </Button>
      <details className="text-start">
        <summary className="min-h-11 cursor-pointer py-2 font-semibold">
          {tr("Review messages")}
        </summary>
        <ol className="list-decimal space-y-3 ps-6">
          {messages.map((text, i) => (
            <li
              dir="auto"
              key={gifts[i].id}
              className="whitespace-pre-wrap [overflow-wrap:anywhere]"
            >
              {text}
            </li>
          ))}
        </ol>
      </details>
      <p className="text-sm">
        {tr(privateCopy ? "Private · Do not share" : "Check each message for personal details before sharing.")}
      </p>
      <a
        className={buttonVariants({ className: "min-h-11 rounded-full" })}
        href={url}
        download={privateCopy ? "ornami-private.gif" : "ornami-gifts.gif"}
      >
        {tr("Download")} GIF
      </a>
    </>
  );
}
