"use client";
import Link from "next/link";
import { useParams } from "next/navigation";
import Image from "next/image";
import { useState, useEffect, useRef, useMemo, memo } from "react";
import { Mail } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Viewer } from "../tree/viewer";
import { catalog, type OrnamentId } from "../tree/ornaments/catalog";
import { Artwork } from "../tree/ornaments/artwork";
import { slots } from "../tree/ornaments/anchors";
import { backgrounds, field, small, link } from "../owner/forms";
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
      return "Check your name, greeting and spot, then try again.";
    default:
      return "We couldn’t confirm the tree’s status. Please refresh to check it.";
  }
}
export function GuestPage() {
  const { code } = useParams<{ code: string }>();
  return <Visit key={code} code={code} />;
}
function Visit({ code }: { code: string }) {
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
    <div className={"min-h-svh " + backgrounds[tree?.glow ?? "gold"]}>
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-10 sm:py-5">
        <Link
          href="/"
          className="flex items-center gap-2 font-heading text-3xl font-bold tracking-tight"
        >
          <Image src="/parol.svg" width={32} height={38} alt="" />
          Ornami
        </Link>
        <Link href="/" className={link}>
          Back home
        </Link>
      </header>
      {tree ? (
        <Decorate code={code} initial={tree} />
      ) : (
        <main
          role="status"
          className="mx-auto mt-24 max-w-md px-6 text-center text-lg"
        >
          {error || "Lighting the tree…"}
        </main>
      )}
    </div>
  );
}

const noSpots: string[] = [];
const GuestViewer = memo(function GuestViewer({
  tree,
  available,
  selected,
  choose,
}: {
  tree: PublicTree;
  available: string[];
  selected: string;
  choose: (id: string) => void;
}) {
  const saved = useMemo(
    () => tree.placements.map((p) => ({ ...p, id: p.slotId })),
    [tree],
  );
  return (
    <Viewer
      previewOnly
      saved={saved}
      guestSlots={{ available, selected, choose }}
    />
  );
});
function Decorate({ initial, code }: { initial: PublicTree; code: string }) {
  const [tree, setTree] = useState(initial);
  const [step, setStep] = useState<"visit" | "write" | "place">("visit");
  const [model, setModel] = useState<OrnamentId>();
  const [sender, setSender] = useState("");
  const [message, setMessage] = useState("");
  const [spot, setSpot] = useState("");
  const [proof, setProof] = useState("");
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const submission = useRef("");
  const lock = useRef(false);
  const free = useMemo(
    () =>
      slots.filter(
        (s) =>
          tree.slotIds.includes(s.id) &&
          !tree.placements.some((p) => p.slotId === s.id),
      ),
    [tree],
  );
  const choices = catalog.filter(
    (item) =>
      tree.available.includes(item.id) &&
      free.some((s) => s.surface === item.surface),
  );
  const item = choices.find((i) => i.id === model) ?? choices[0];
  const surface = item?.surface;
  const available =
    step === "place" && !busy
      ? free.filter((s) => s.surface === surface).map((s) => s.id)
      : noSpots;
  function change(next: typeof step) {
    setProof("");
    setSpot("");
    setError("");
    setStep(next);
    requestAnimationFrame(() =>
      document.getElementById(next === "place" ? "tree" : "card")?.focus(),
    );
  }
  async function send() {
    if (lock.current || !proof || !available.includes(spot)) return;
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
          ornamentId: item.id,
          slotId: spot,
          sender,
          message,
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
          placements: [
            ...tree.placements,
            { slotId: spot, ornamentId: item.id },
          ],
        });
      }
      const fresh = await visit(code);
      setTree(fresh);
      if (conflict && !fresh.contributed) {
        change("write");
        setError(
          "The tree changed. We refreshed the available ornaments and spots. Please choose again.",
        );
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
    <main className="mx-auto grid max-w-7xl grid-cols-1 items-center gap-y-4 pb-12 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-[44%_56%] lg:px-10">
      <div
        id="tree"
        tabIndex={-1}
        className="mx-auto w-full max-w-md px-5 text-center outline-none lg:self-end lg:text-left"
      >
        <p className="text-xs font-bold uppercase tracking-[.18em] text-primary">
          ✦　Christmas tree　✦
        </p>
        <h1 className="mt-2 font-heading text-4xl leading-tight tracking-tight [overflow-wrap:anywhere] lg:text-6xl">
          {tree.name}
        </h1>
        <p className="mt-2">
          {count} ornament{count === 1 ? "" : "s"} · {free.length} open spot
          {free.length === 1 ? "" : "s"}
        </p>
        {step === "place" && (
          <p role="status" className="mt-2 font-semibold text-primary">
            {spot
              ? "Spot selected. Confirm below."
              : "Tap a + on the tree or choose a spot below."}
          </p>
        )}
      </div>
      <GuestViewer
        tree={tree}
        selected={spot}
        choose={setSpot}
        available={available}
      />
      <section
        id="card"
        tabIndex={-1}
        aria-label="Guest ornament"
        className="mx-auto grid w-full min-w-0 max-w-md gap-4 px-5 outline-none lg:self-start"
      >
        {tree.contributed ? (
          <p role="status" className="text-lg font-semibold">
            Salamat! Your ornament is on the tree. Your greeting is sealed.
            {!free.length && " This tree is full."}
          </p>
        ) : !free.length ? (
          <p role="status">This tree is full. Enjoy the decorations!</p>
        ) : !tree.siteKey || !choices.length ? (
          <p>Decorating is temporarily unavailable.</p>
        ) : step === "visit" ? (
          <>
            <p className="text-center text-lg lg:text-left">
              Leave a little Christmas cheer. Pick an ornament and tuck a sealed
              greeting inside.
            </p>
            <Button size="hero" onClick={() => change("write")}>
              <Mail aria-hidden />
              Decorate Tree
            </Button>
          </>
        ) : step === "write" ? (
          <form
            className="grid min-w-0 gap-3"
            onSubmit={(e) => {
              e.preventDefault();
              change("place");
            }}
          >
            <fieldset className="min-w-0">
              <legend className="mb-2 font-heading text-2xl">
                Choose an ornament
              </legend>
              <div className="grid grid-cols-3 gap-2">
                {choices.map((i) => (
                  <button
                    type="button"
                    key={i.id}
                    aria-pressed={item.id === i.id}
                    className="grid place-items-center rounded-2xl border bg-background/75 px-1 py-2 text-xs font-semibold aria-pressed:border-primary aria-pressed:ring-1 aria-pressed:ring-primary"
                    onClick={() => setModel(i.id)}
                  >
                    <Artwork item={i} />
                    {i.name}
                  </button>
                ))}
              </div>
            </fieldset>
            <label>
              Your name (optional)
              <input
                className={field}
                autoComplete="off"
                placeholder="Anonymous"
                maxLength={60}
                value={sender}
                onChange={(e) => setSender(e.target.value)}
              />
            </label>
            <label>
              Christmas greeting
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
              {message.length}/500 · Greetings stay sealed. Only the owner can
              see your name.
            </p>
            <Button type="submit" size="hero" disabled={!message.trim()}>
              Choose a spot
            </Button>
          </form>
        ) : (
          <>
            <div className="flex items-center gap-3">
              <Artwork item={item} />
              <h2 className="font-heading text-2xl">{item.name}</h2>
              <button
                className={link + " ml-auto"}
                disabled={busy}
                onClick={() => change("write")}
              >
                Edit greeting
              </button>
            </div>
            <label>
              Available spot
              <select
                className={field}
                disabled={busy}
                value={spot}
                onChange={(e) => setSpot(e.target.value)}
              >
                <option value="">Choose a spot</option>
                {slots.map(
                  (s, i) =>
                    available.includes(s.id) && (
                      <option key={s.id} value={s.id}>
                        Spot {i + 1}
                      </option>
                    ),
                )}
              </select>
            </label>
            <p className={small}>
              Your ornament will be public. Once sealed, your greeting can’t be
              edited.
            </p>
            <Challenge key={round} siteKey={tree.siteKey} onToken={setProof} />
            <Button
              size="hero"
              disabled={busy || !spot || !proof}
              onClick={send}
            >
              {busy ? "Sealing…" : "Confirm and seal"}
            </Button>
          </>
        )}
        {error && (
          <p role="alert" className="font-semibold text-primary">
            {error}
          </p>
        )}
      </section>
    </main>
  );
}
