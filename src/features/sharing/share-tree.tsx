import { useLanguage } from "@/features/i18n/language";
import { useState, useEffect } from "react";
import { Share2, Download } from "lucide-react";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { Button, buttonVariants } from "@/components/ui/button";
import type { ManagedTree } from "../owner/contract";
import { call, RequestError } from "../owner/client";
import type { Capture } from "../tree/capture";
import { InviteActions, supported, share } from "./actions";
import { type Format, formats, makeCard } from "./card";

type Props = { tree: ManagedTree; capture: Capture };
function composition(tree: ManagedTree) {
  return JSON.stringify([
    tree.inviteCode,
    tree.themeId,
    tree.name,
    tree.glow,
    tree.appearance?.topper,
    tree.appearance?.base,
    tree.appearance?.environment,
    tree.appearance?.companion,
    tree.received.length,
    tree.received.filter((r) => r.kind === "gift").map((r) => r.finish),
    tree.placements
      .map(
        (p) => p.slotId + ":" + p.ornamentId + ":" + JSON.stringify(p.finish),
      )
      .sort(),
  ]);
}

export function ShareTree({ tree, capture, busy }: Props & { busy: boolean }) {
  const { tr, locale } = useLanguage();

  const [open, setOpen] = useState(false);
  const [format, setFormat] = useState<Format>("Story");
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger
        render={<Button disabled={busy} className="min-h-11 rounded-full" />}
      >
        <Share2 aria-hidden />
        {tr("Share tree")}
      </DialogTrigger>
      <DialogContent className="max-h-[94dvh] overflow-y-auto rounded-3xl p-5 text-center motion-reduce:animate-none motion-reduce:duration-0 sm:max-w-md">
        <div>
          <DialogTitle className="font-heading text-3xl font-normal">
            {tr("Share your tree")}
          </DialogTitle>
          <DialogDescription className="mt-1">
            {tr("Only your public tree and greeting count appear.")}
          </DialogDescription>
        </div>
        <div className="grid grid-cols-2 rounded-full bg-muted p-1">
          {(Object.keys(formats) as Format[]).map((f) => (
            <Button
              key={f}
              className="min-h-11 rounded-full"
              aria-pressed={format === f}
              variant={format === f ? "default" : "ghost"}
              onClick={() => setFormat(f)}
            >
              {tr(f)} · {f === "Story" ? "9:16" : "1:1"}
            </Button>
          ))}
        </div>
        {open && (
          <Preview
            key={locale + format}
            tree={tree}
            capture={capture}
            format={format}
          />
        )}
      </DialogContent>
    </Dialog>
  );
}

function Preview({ tree, capture, format }: Props & { format: Format }) {
  const { tr, locale } = useLanguage();

  const [image, setImage] = useState<{ file: File; url: string }>();
  const [error, setError] = useState("");
  const [blocked, setBlocked] = useState(false);
  const [status, setStatus] = useState("");
  const [attempt, retry] = useState(0);
  useEffect(() => {
    let active = true;
    let url = "";
    const timer = setTimeout(() => {
      active = false;
      setError("This is taking too long. Try again or copy the invite.");
    }, 15000);
    async function prepare() {
      try {
        const { tree: fresh } = await call({ action: "open", treeId: tree.id });
        if (!active) return;
        if (!fresh?.inviteCode || composition(fresh) !== composition(tree)) {
          setBlocked(true);
          setError("This tree or invite changed. Reopen the tree to refresh.");
          return;
        }
        // The controls can mount before R3F commits the first frame on mobile.
        const deadline = performance.now() + 3500;
        while (active && !capture.current && performance.now() < deadline) {
          await new Promise((resolve) => setTimeout(resolve, 50));
        }
        if (!active) return;
        if (!capture.current) throw Error();
        const file = await makeCard(
          format,
          {
            name: fresh.name,
            code: fresh.inviteCode,
            glow: fresh.glow,
            appearance: fresh.appearance,
            themeId: fresh.themeId,
            locale,
            count: fresh.received.length,
            celebrating: fresh.serverNow >= Date.parse(fresh.revealAt),
          },
          () => {
            if (!active || !capture.current) throw Error();
            return capture.current();
          },
        );
        if (!active) return;
        url = URL.createObjectURL(file);
        setImage({ file, url });
      } catch (e) {
        if (!active) return;
        if (e instanceof RequestError) {
          setBlocked(true);
          setError(e.message);
        } else
          setError(
            "Couldn’t make the image. Check that the 3D tree has loaded or share the link.",
          );
      } finally {
        clearTimeout(timer);
      }
    }
    void prepare();
    return () => {
      active = false;
      clearTimeout(timer);
      if (url) URL.revokeObjectURL(url);
    };
  }, [attempt, capture, format, tree, locale]);
  return (
    <>
      {error ? (
        <div role="alert">
          {tr(error)}{" "}
          <Button
            className="min-h-11"
            variant="link"
            onClick={() => {
              setError("");
              setBlocked(false);
              retry(attempt + 1);
            }}
          >
            {tr("Try again")}
          </Button>
        </div>
      ) : image ? (
        <>
          {/* A local blob is already encoded at the exact download resolution. */}
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img
            src={image.url}
            alt={
              locale === "fil"
                ? tr(format) + " · " + tree.name
                : format + " preview of " + tree.name
            }
            className="mx-auto max-h-[35dvh] max-w-full rounded-xl shadow-md"
          />
          <div className="flex flex-wrap justify-center gap-2">
            <a
              className={buttonVariants({ className: "min-h-11 rounded-full" })}
              href={image.url}
              download={image.file.name}
            >
              <Download aria-hidden />
              {tr("Download")} {tr(format.toLowerCase())}
            </a>
            {supported({ files: [image.file] }) && (
              <Button
                variant="outline"
                className="min-h-11 rounded-full"
                onClick={() => share({ files: [image.file] }, setStatus)}
              >
                {tr("Share image")}
              </Button>
            )}
          </div>
          {status && <p role="status">{tr(status)}</p>}
        </>
      ) : (
        <p role="status" className="py-8">
          {tr("Preparing your")} {tr(format.toLowerCase())}…
        </p>
      )}
      {!blocked && tree.inviteCode && (
        <>
          <InviteActions code={tree.inviteCode} />
          <p className="text-sm text-muted-foreground">
            {tr(
              "For Stories, add the PNG in your app and paste the invite into a link sticker.",
            )}
          </p>
        </>
      )}
    </>
  );
}
