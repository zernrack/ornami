"use client";
import { ChristmasDay, FireworksControls } from "../reveal/fireworks";
import { RevealTime, useLanguage } from "@/features/i18n/language";
import { InviteActions } from "../sharing/actions";
import Link from "next/link";
import { useParams } from "next/navigation";
import Image from "next/image";
import { useState, useEffect, useRef, useMemo, memo } from "react";
import { giftLayout, limits } from "../tree/ornaments/gifts";
import { Gift } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Viewer } from "../tree/viewer";
import { Personalize } from "./personalize";
import type { Finish } from "../tree/ornaments/finish";
import { ornament, catalog, type OrnamentId } from "../tree/ornaments/catalog";
import { Artwork } from "../tree/ornaments/artwork";
import { backdrop, themeFor } from "../tree/themes";
import { field, small, link } from "../owner/forms";
import { Challenge } from "../owner/challenge";
import { invite, type PublicTree, type Contribution } from "./contract";

async function request(body: Contribution | { action: "visit"; code: string }) {
  const response = await fetch("/api/guest", {
    method: "POST",
    headers: { "content-type": "application/json", "x-ornami": "1" },
    cache: "no-store",
    redirect: "error",
    body: JSON.stringify(body),
  });
  if (!response.ok) throw response.status;
  return response;
}
async function visit(code: string): Promise<PublicTree> {
  if (!invite.safeParse(code).success) throw 404;
  return (await request({ action: "visit", code })).json();
}
function notice(status: unknown) {
  switch (status) {
    case 404:
      return "This invite is unavailable. Ask your friend for a new link.";
    case 403:
      return "Check that cookies are enabled and complete the security check again.";
    case 429:
      return "Too many attempts. Please try again in 15 minutes.";
    case 400:
      return "Check your name and greeting, then try again.";
    default:
      return "We couldn’t confirm the tree’s status. Please refresh to check it.";
  }
}
export function GuestPage() {
  const { code } = useParams<{ code: string }>();
  return <Visit key={code} code={code} />;
}
function Visit({ code }: { code: string }) {
  const { tr } = useLanguage();

  const [tree, setTree] = useState<PublicTree>();
  const [error, setError] = useState("");
  useEffect(() => {
    let active = true;
    visit(code)
      .then((data) => {
        if (active) setTree(data);
      })
      .catch((e) => {
        if (active) setError(notice(e));
      });
    return () => {
      active = false;
    };
  }, [code]);
  return (
    <div
      className="min-h-svh"
      style={backdrop(tree?.themeId, tree?.glow ?? "gold", tree?.appearance)}
    >
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-10 sm:py-5">
        <Link
          href="/"
          className="flex items-center gap-2 font-heading text-3xl font-bold tracking-tight"
        >
          <Image src="/parol.svg" width={32} height={38} alt="" />
          Ornami
        </Link>
        <Link href="/" className={link}>
          {tr("Back home")}
        </Link>
      </header>
      {tree ? (
        <Decorate code={code} initial={tree} />
      ) : (
        <main
          role="status"
          className="mx-auto mt-24 max-w-md px-6 text-center text-lg"
        >
          {error ? tr(error) : tr("Lighting the tree…")}
        </main>
      )}
    </div>
  );
}

const GuestViewer = memo(function GuestViewer({ tree }: { tree: PublicTree }) {
  const saved = useMemo(
    () => tree.placements.map((p) => ({ ...p, id: p.slotId })),
    [tree],
  );
  return (
    <Viewer
      themeId={tree.themeId}
      glow={tree.glow}
      appearance={tree.appearance}
      giftCount={tree.giftCount ?? 0}
      giftFinishes={tree.giftFinishes}
      previewOnly
      saved={saved}
      publicTree
    />
  );
});
function Decorate({ initial, code }: { initial: PublicTree; code: string }) {
  const { tr, count: quantity } = useLanguage();

  const [tree, setTree] = useState(initial);
  const [step, setStep] = useState<"visit" | "write" | "place">("visit");
  const [model, setModel] = useState<OrnamentId>();
  const [draft, setDraft] = useState<Finish>({});
  const [sender, setSender] = useState("");
  const [allowSharing, setAllowSharing] = useState(false);
  const [message, setMessage] = useState("");
  const [proof, setProof] = useState("");
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submission = useRef("");
  const lock = useRef(false);
  const gifts = tree.giftCount ?? 0;
  const { hidden } = giftLayout(gifts, tree.placements);
  const choices = catalog.filter((item) => tree.available.includes(item.id));
  const item = choices.find((i) => i.id === (model ?? "gift")) ?? choices[0];
  const design = ornament("gift");
  const finish = Object.values(draft).some(Boolean) ? draft : undefined;
  const wraps = themeFor(tree.themeId).wraps;
  const defaultWrap = !finish ? wraps[gifts % wraps.length] : undefined;
  function change(next: typeof step) {
    setProof("");
    setError("");
    setStep(next);
    requestAnimationFrame(() => document.getElementById("card")?.focus());
  }
  async function send() {
    if (lock.current || !proof) return;
    lock.current = true;
    setBusy(true);
    setError("");
    try {
      submission.current ||= crypto.randomUUID();
      let conflict = false;
      try {
        await request({
          action: "contribute",
          code,
          submissionId: submission.current,
          finish,
          ornamentId: item.id,
          kind: "gift",
          sender,
          message,
          allowSharing,
          challenge: proof,
        });
      } catch (e) {
        if (e !== 409) throw e;
        conflict = true;
      }
      if (!conflict) {
        setMessage("");
        setSender("");
        setTree({
          ...tree,
          contributed: true,
          ownGift: true,
          giftCount: gifts + 1,
          giftFinishes:
            gifts < limits.visibleGifts
              ? [
                  ...Array.from(
                    { length: gifts },
                    (_, i) => tree.giftFinishes?.[i],
                  ),
                  finish,
                ]
              : tree.giftFinishes,
        });
        // A successful write is final even when the follow-up read fails.
        change("visit");
        const refreshed = await visit(code).catch(() => null);
        if (refreshed) setTree(refreshed);
        return;
      }
      const fresh = await visit(code);
      setTree(fresh);
      if (!fresh.contributed) {
        setModel(item.id);
        change("write");
        if (!fresh.limitReached)
          setError("The tree changed. Please review your gift and try again.");
      } else {
        setMessage("");
        setSender("");
        change("visit");
      }
    } catch (e) {
      setError(notice(e));
    } finally {
      setProof("");
      setRound((n) => n + 1);
      setBusy(false);
      lock.current = false;
    }
  }
  const count = tree.placements.length;
  return (
    <ChristmasDay tree={tree}>
    <main className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-y-4 pb-12 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-[44%_56%] lg:px-10">
      <div
        id="tree"
        tabIndex={-1}
        className="mx-auto w-full max-w-md px-5 text-center outline-none lg:self-end lg:text-left"
      >
        <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">
          {tr("✦ Christmas tree ✦")}
        </p>
        <h1 className="mt-2 font-heading text-4xl leading-tight tracking-tight [overflow-wrap:anywhere] lg:text-6xl">
          {tree.name}
        </h1>
        <div className="flex flex-wrap items-center justify-center gap-x-3 lg:justify-start">
          <FireworksControls welcome />
        </div>
        <p className="mt-2">
          {quantity(count, "ornament")} · {quantity(gifts, "gift")}
        </p>
        {tree.revealAt && (
          <p className="mt-2 text-sm">
            {tr("Opens")} <RevealTime at={Date.parse(tree.revealAt)} />
          </p>
        )}
        {hidden > 0 && (
          <p className="mt-2 inline-flex items-center gap-2 text-sm font-semibold">
            <Gift aria-hidden size={16} />+{hidden} {tr("more")}{" "}
            {hidden === 1 ? tr("gift") : tr("gifts")} {tr("beyond the 3D view")}
          </p>
        )}
      </div>
      <GuestViewer tree={tree} />
      <section
        id="card"
        tabIndex={-1}
        aria-label={tr("Guest gift")}
        className="mx-auto grid w-full min-w-0 max-w-md gap-4 px-5 outline-none lg:self-start"
      >
        {tree.viewOnly ? (
          <>
            <p role="status">
              {tr(
                "Only guests can leave gifts. Decorate your tree in My trees.",
              )}
            </p>
            <InviteActions guest code={code} />
          </>
        ) : tree.contributed ? (
          <>
            <p role="status" className="text-lg font-semibold">
              Salamat!{" "}
              {tree.ownGift
                ? tr("Your gift is under the tree.")
                : tr("Your ornament is on the tree.")}{" "}
              {tr("Only the owner can open your greeting.")}
            </p>
            <InviteActions guest code={code} />
            <Link
              className="flex min-h-12 items-center justify-center rounded-full bg-primary font-semibold text-primary-foreground"
              href="/trees?new"
            >
              {tr("Create Your Own Tree")}
            </Link>
          </>
        ) : tree.limitReached ? (
          <>
            <p role="status">
              {tr(
                "This tree has received all the greetings it can hold this season. Thank you for visiting!",
              )}
            </p>
            {message && (
              <label>
                {tr("Keep a copy of your unsent greeting")}
                <textarea className={field} readOnly value={message} />
              </label>
            )}
          </>
        ) : !tree.siteKey || !choices.length ? (
          <p>{tr("Gifts are temporarily unavailable.")}</p>
        ) : step === "visit" ? (
          <>
            <p className="text-center text-lg lg:text-left">
              {tr(
                "Leave a gift under the tree with a sealed Christmas greeting.",
              )}
            </p>
            <Button size="hero" onClick={() => change("write")}>
              <Gift aria-hidden />
              {tr("Leave a Gift")}
            </Button>
          </>
        ) : step === "write" ? (
          <form
            className="grid min-w-0 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              setModel(item.id);
              change("place");
            }}
          >
            <fieldset className="min-w-0">
              <legend className="mb-2 font-heading text-2xl">
                {tr("Choose a keepsake for your gift")}
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {choices.map((i) => (
                  <button
                    type="button"
                    key={i.id}
                    aria-pressed={item.id === i.id}
                    className="grid min-w-0 place-items-center rounded-2xl border bg-background/90 px-1 py-2 text-xs font-semibold text-balance shadow-sm focus-visible:outline-primary aria-pressed:bg-muted aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
                    onClick={() => setModel(i.id)}
                  >
                    <Artwork item={i} />
                    {tr(i.name)}
                  </button>
                ))}
              </div>
            </fieldset>
            <Personalize
              wrap={defaultWrap}
              item={design}
              value={draft}
              change={setDraft}
            />
            <label>
              {tr("Your name (optional)")}
              <input
                className={field}
                autoComplete="off"
                placeholder={tr("Anonymous")}
                maxLength={60}
                value={sender}
                onChange={(e) => setSender(e.target.value)}
              />
            </label>
            <label>
              {tr("Christmas greeting")}
              <textarea
                className={field + " py-2"}
                rows={3}
                required
                maxLength={500}
                autoComplete="off"
                value={message}
                onChange={(e) => setMessage(e.target.value)}
              />
            </label>
            <p className={small}>
              {message.length}
              {tr(
                "/500 · The owner sees your name now and can read your greeting from Christmas Day.",
              )}
            </p>
            <p className={small}>
              {tr("After opening your gift, the owner can share your message in a GIF without your display name. Leave personal details out of the message.")}
            </p>
            <label className="flex min-h-11 items-start gap-3 rounded-xl border border-gold/40 p-3 text-left text-sm">
              <input
                type="checkbox"
                name="allowSharing"
                className="mt-0.5 size-5 shrink-0 accent-primary"
                checked={allowSharing}
                onChange={(e) => setAllowSharing(e.target.checked)}
              />
              <span>
                {tr(
                  "Allow the owner to also share a greeting card with my display name.",
                )}{" "}
                <strong>{tr("Optional")}</strong>
              </span>
            </label>
            <Button type="submit" size="hero" disabled={!message.trim()}>
              {tr("Review gift")}
            </Button>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Artwork item={design} wrap={defaultWrap} finish={finish} />
              <h2 className="font-heading text-2xl">{tr(item.name)}</h2>
              <button
                className={link + " ml-auto"}
                disabled={busy}
                onClick={() => change("write")}
              >
                {tr("Edit greeting")}
              </button>
            </div>
            <p>{tr("We’ll wrap your keepsake and place it under the tree.")}</p>
            <p className={small}>
              {tr("Your")} {tr("gift")}{" "}
              {tr(
                "will be public. Once sealed, your greeting can’t be edited.",
              )}
            </p>
            <p className="font-medium">
              {tr(
                allowSharing
                  ? "GIF without display name · individual card allowed"
                  : "GIF without display name · individual card off",
              )}
            </p>
            <Challenge key={round} siteKey={tree.siteKey} onToken={setProof} />
            <Button size="hero" disabled={busy || !proof} onClick={send}>
              {busy ? tr("Sealing…") : tr("Confirm and seal gift")}
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="font-semibold text-primary">
            {tr(error)}
          </p>
        )}
      </section>
    </main>
    </ChristmasDay>
  );
}
