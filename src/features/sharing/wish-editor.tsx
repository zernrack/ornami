import { useEffect, useState } from "react";
import { Download, Share2 } from "lucide-react";
import { Button, buttonVariants } from "@/components/ui/button";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogDescription,
  DialogTrigger,
} from "@/components/ui/dialog";
import { useLanguage } from "../i18n/language";
import type { GreetingCardData } from "../owner/contract";
import type { Capture } from "../tree/capture";
import type { Format } from "./card";
import { supported, share } from "./actions";
import { wishImage, type Wish } from "./wish";

export function WishEditor({
  card,
  capture,
  treeName,
  petNames,
}: {
  card: GreetingCardData;
  capture: Capture;
  treeName: string;
  petNames: string;
}) {
  const { tr, locale } = useLanguage();
  const [format, setFormat] = useState<Format>("Story");
  const [night, setNight] = useState(true);
  const [tree, setTree] = useState(false);
  const [sender, setSender] = useState(false);
  const [title, setTitle] = useState(false);
  const [open, setOpen] = useState(false);
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button className="min-h-11 rounded-full" variant="outline" />}
      >
        <Share2 aria-hidden />
        {tr("Share a Christmas wish")}
      </DialogTrigger>
      <DialogContent className="max-h-[94dvh] overflow-y-auto overscroll-contain rounded-3xl bg-background p-4 text-center sm:max-w-md">
        <div>
          <DialogTitle className="mx-6 font-heading text-2xl">
            {tr("Share a Christmas wish")}
          </DialogTitle>
          <DialogDescription className="mt-1">
            {tr("Check the message for personal details before sharing.")}
          </DialogDescription>
        </div>
        {open && (
          <>
            <Preview
              key={JSON.stringify([locale, format, night, tree, sender, title])}
              card={card}
              locale={locale}
              format={format}
              night={night}
              sender={sender}
              treeName={title ? treeName : undefined}
              petNames={tree ? petNames : undefined}
              capture={
                tree
                  ? () => {
                      if (!capture.current) throw Error();
                      return capture.current();
                    }
                  : undefined
              }
            />
            <div className="grid grid-cols-2 gap-1 rounded-2xl bg-muted p-1">
              {(["Story", "Square"] as const).map((f) => (
                <Button
                  key={f}
                  className="min-h-11 rounded-xl"
                  variant={format === f ? "default" : "ghost"}
                  aria-pressed={format === f}
                  onClick={() => setFormat(f)}
                >
                  {tr(f)} · {f === "Story" ? "9:16" : "1:1"}
                </Button>
              ))}
            </div>
            <div className="grid grid-cols-2 gap-x-2 text-start text-sm">
              {(
                [
                  ["Lantern night", night, setNight],
                  [
                    petNames ? "Show tree & pet names" : "Show tree",
                    tree,
                    setTree,
                  ],
                  ["Tree name", title, setTitle],
                  ...(card.sender
                    ? [["Sender name", sender, setSender] as const]
                    : []),
                ] as const
              ).map(([label, value, update]) => (
                <label key={label} className="flex min-h-11 items-center gap-2">
                  <input
                    type="checkbox"
                    className="size-5 shrink-0 accent-primary"
                    checked={value}
                    onChange={(e) => update(e.target.checked)}
                  />
                  {tr(label)}
                </label>
              ))}
            </div>
          </>
        )}
      </DialogContent>
    </Dialog>
  );
}

function Preview(props: Wish) {
  const { tr } = useLanguage();
  const [image, setImage] = useState<{ url: string; file: File }>();
  const [status, setStatus] = useState("");
  const [attempt, retry] = useState(0);
  // The editor remounts this preview for each selection, including language.
  const [selection] = useState(props);
  useEffect(() => {
    const controller = new AbortController();
    let url = "";
    const timer = setTimeout(() => {
      controller.abort();
      setStatus("Couldn’t make this card. Try Story or turn off Show tree.");
    }, 12000);
    wishImage(selection, controller.signal)
      .then((file) => {
        if (!controller.signal.aborted) {
          url = URL.createObjectURL(file);
          setImage({ url, file });
        }
      })
      .catch(() => {
        if (!controller.signal.aborted)
          setStatus(
            "Couldn’t make this card. Try Story or turn off Show tree.",
          );
      })
      .finally(() => clearTimeout(timer));
    return () => {
      clearTimeout(timer);
      controller.abort();
      if (url) URL.revokeObjectURL(url);
    };
  }, [selection, attempt]);
  if (!image)
    return (
      <div role="status">
        {status ? (
          <>
            {tr(status)}
            <Button
              variant="link"
              onClick={() => {
                setStatus("");
                retry((n) => n + 1);
              }}
            >
              {tr("Try again")}
            </Button>
          </>
        ) : (
          tr("Preparing your wish…")
        )}
      </div>
    );
  const data = { files: [image.file] };
  return (
    <>
      {/* eslint-disable-next-line @next/next/no-img-element */}
      <img
        src={image.url}
        alt={tr("Christmas wish preview")}
        className="mx-auto max-h-[40dvh] max-w-full rounded-xl shadow-md"
      />
      <div className="flex flex-wrap justify-center gap-2">
        <a
          className={buttonVariants({ className: "min-h-11 rounded-full" })}
          download={image.file.name}
          href={image.url}
        >
          <Download aria-hidden />
          {tr("Download")} PNG
        </a>
        {supported(data) && (
          <Button
            className="min-h-11 rounded-full"
            variant="outline"
            onClick={() => share(data, setStatus)}
          >
            {tr("Share image")}
          </Button>
        )}
      </div>
      {status && <p role="status">{tr(status)}</p>}
    </>
  );
}
