"use client";
import { ChristmasDay, FireworksControls } from "../reveal/fireworks";
import { useLanguage } from "@/features/i18n/language";
import { ShareTree } from "../sharing/share-tree";
import { Collection } from "../reveal/collection";
import { RevealSummary } from "../reveal/summary";
import { Invites, removal } from "./invites";
import Link from "next/link";
import Image from "next/image";
import { useEffect, useRef, useState, type FormEvent } from "react";
import { Settings2, TreePine } from "lucide-react";
import { Button } from "@/components/ui/button";
import { AccessPanel } from "./access-panel";
import { TreeForm } from "./tree-form";
import { pasko, backdrop, type Appearance } from "../tree/themes";
import { link } from "./forms";
import { Viewer } from "../tree/viewer";
import { ChristmasTree } from "../landing/christmas-tree";
import { call, decorate, RequestError } from "./client";
import { Challenge } from "./challenge";
import {
  challenged,
  type Command,
  type Glow,
  type ManagedTree,
  type Reply,
} from "./contract";

const titles = {
  create: "Make it",
  list: "My",
  code: "Welcome",
  request: "Email",
  verify: "Verify",
  recover: "Restore",
  handoff: "Keep it",
  manage: "",
  settings: "Tree",
  deleted: "Tree",
  verified: "Email",
};
const headings = {
  create: ["Gawin itong", "iyo."],
  list: ["Mga puno", "ko"],
  code: ["Maligayang", "pagbabalik."],
  request: ["Pagbawi sa", "email"],
  verify: ["Kumpirmahin ang", "email"],
  recover: ["Bawiin ang", "access"],
  handoff: ["Itagong", "mabuti."],
  manage: ["", ""],
  settings: ["Mga setting ng", "puno"],
  deleted: ["Nabura na ang", "puno"],
  verified: ["Beripikado ang", "email"],
};
const emphasis = {
  create: "yours.",
  list: "trees",
  code: "back.",
  request: "recovery",
  verify: "email",
  recover: "access",
  handoff: "safe.",
  manage: "",
  settings: "settings",
  deleted: "deleted",
  verified: "verified",
};
export type Mode = keyof typeof titles;

export function OwnerPage() {
  const { tr, locale } = useLanguage();

  const fragment = useRef<string | null>(null);
  const [reading, setReading] = useState(false);
  const [revision, bump] = useState(0);
  const [mode, setMode] = useState<Mode>("list");
  const capture = useRef<(() => ImageData) | null>(null);
  const [officialLink, setOfficialLink] = useState("");
  const [attempt, retry] = useState(0);
  const [home, setHome] = useState<Reply>();
  const [tree, setTree] = useState<ManagedTree>();
  const [themeId, setThemeId] = useState(pasko.id);
  const [appearance, setAppearance] = useState<Appearance>({});
  const [details, setDetails] = useState(false);
  const [glow, setGlow] = useState<Glow>("gold");
  const inviteAfterCreation = useRef(false);
  const [handoff, setHandoff] = useState<Reply>();
  const [token, setToken] = useState("");
  const [proof, setProof] = useState("");
  const [round, setRound] = useState(0);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  const [expired, setExpired] = useState(false);

  useEffect(() => {
    let active = true;
    const query = new URLSearchParams(location.search);
    const creating = query.has("new");
    fragment.current ??= location.hash.slice(1);
    const params = new URLSearchParams(fragment.current);
    if (location.hash) history.replaceState(null, "", location.pathname);
    const incoming = params.get("verify") || params.get("recover");
    const reset = (e: PageTransitionEvent) => {
      if (e.persisted) location.reload();
    };
    window.addEventListener("pageshow", reset);
    call({ action: "home" })
      .then((data) => {
        if (!active) return;
        if (creating && !incoming && !Array.isArray(data.themes))
          throw new RequestError(503);
        setHome(data);
        setThemeId(data.themes?.[0]?.id ?? pasko.id);
        if (incoming) {
          fragment.current = null;
          setToken(incoming);
          setMode(params.has("verify") ? "verify" : "recover");
        } else if (creating) setMode("create");
        else if (query.has("restore")) setMode("code");
      })
      .catch((err) => {
        if (!active) return;
        if (err instanceof RequestError && err.status === 403) {
          const origin = process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "");
          if (origin?.startsWith("https://") && origin !== location.origin) {
            // Never forward fragments, recovery credentials or tracking parameters.
            setOfficialLink(origin + (creating && !incoming ? "/trees?new" : "/trees"));
            setError("This address can’t load trees. Open Ornami on its official site.");
          } else {
            setError("Open this page in your regular browser and try again.");
          }
          return;
        }
        if (err instanceof RequestError && err.status === 429) {
          setError(err.message);
          return;
        }
        setError(
          creating && !incoming
            ? "We couldn’t load the tree themes. Please try again shortly."
            : "We couldn’t load your trees. Please try again shortly.",
        );
      });
    return () => {
      active = false;
      window.removeEventListener("pageshow", reset);
    };
  }, [attempt]);

  useEffect(() => {
    if (mode === "manage" && inviteAfterCreation.current) {
      inviteAfterCreation.current = false;
      document.getElementById("invites")?.focus();
    }
  }, [mode]);

  function go(next: Mode) {
    setMode(next);
    setProof("");
    setError("");
    setMessage("");

    window.scrollTo(0, 0);
  }
  function report(e: unknown) {
    if (
      e instanceof RequestError &&
      e.status === 401 &&
      (tree || mode === "list")
    ) {
      setExpired(true);
      setTree(undefined);
      go("code");
    }
    setError(
      e instanceof RequestError
        ? e.message
        : "Connection lost. Check My trees before trying again.",
    );
  }
  async function run(command: Command) {
    if (busy) return;
    setBusy(true);
    setMessage("");
    setError("");
    try {
      const data = await call(command, proof || undefined);
      if (
        (command.action === "create" || command.action === "replaceCode") &&
        (!data.treeId || !data.code)
      )
        throw new RequestError(503);
      if (data.code && data.treeId) {
        setToken("");
        inviteAfterCreation.current = command.action === "create";
        setHandoff(data);
        setExpired(false);
        go("handoff");
        return;
      }
      switch (command.action) {
        case "invite":
          setTree((t) => t && { ...t, inviteCode: data.inviteCode ?? null });
          break;
        case "remove":
          setTree(
            (t) =>
              t && {
                ...t,
                placements: t.placements.filter(
                  (p) => p.id !== command.placementId,
                ),
                received: t.received.filter(
                  (p) => p.id !== command.placementId,
                ),
              },
          );
          bump((n) => n + 1);
          break;
        case "open":
          if (!data.tree) throw new RequestError(503);
          bump((n) => n + 1);
          if (data.tree) {
            setTree(data.tree);
            setAppearance(data.tree.appearance ?? {});
            setGlow(data.tree.glow);
            setThemeId(data.tree.themeId ?? pasko.id);
            setHandoff(undefined);
            if (mode !== "manage") {
              setReading(!!(data.tree.revealAt && data.tree.received?.length));
              go("manage");
            }
          }
          break;
        case "request":
          setMessage(
            "If that email is verified, a private link will arrive shortly. Check your inbox and spam folder.",
          );
          break;
        case "verify":
          setToken("");
          go("verified");
          break;
        case "delete":
          setTree(undefined);
          go("deleted");
          break;
        case "logout":
          location.replace("/trees");
          break;
        case "email":
          if (tree && data.sent) setTree({ ...tree, pending: true });
          setMessage(
            data.sent
              ? "Check your inbox to confirm the address within 15 minutes."
              : "Email could not be sent. Your current recovery options are unchanged.",
          );
          break;
        case "edit":
          if (tree) {
            setTree({
              ...tree,
              name: command.name.trim(),
              glow: command.glow,
              themeId: command.themeId ?? tree.themeId,
              appearance: command.appearance,
            });
            setMessage("Tree settings saved.");
          }
          break;
      }
    } catch (e) {
      if (
        mode === "handoff" &&
        command.action === "open" &&
        (!(e instanceof RequestError) || e.status >= 500)
      ) {
        setError(
          "Your tree is saved. Keep your private code and tap “I’ve saved my code” again to reopen it.",
        );
      } else if (
        command.action === "replaceCode" &&
        (!(e instanceof RequestError) || e.status >= 500)
      ) {
        setError(
          "We couldn’t confirm the new code. Stay signed in and generate another one before leaving.",
        );
      } else report(e);
    } finally {
      setBusy(false);
      if (challenged.includes(command.action)) {
        setRound((n) => n + 1);
        setProof("");
      }
    }
  }
  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const values = new FormData(event.currentTarget);
    const name = String(values.get("name") ?? "").trim(),
      email = String(values.get("email") ?? "").trim();
    if ((mode === "create" || mode === "settings") && !name) {
      setError("Please enter a tree name.");
      return;
    }
    if (mode === "create" && details)
      void run({
        action: "create",
        name,
        themeId,
        appearance,
        glow,
        email: email || undefined,
      });
    if (mode === "settings" && tree)
      void run({
        action: "edit",
        treeId: tree.id,
        name,
        glow,
        appearance,
        themeId: themeId === tree.themeId ? undefined : themeId,
      });
    if (mode === "code")
      void run({ action: "code", token: String(values.get("code")).trim() });
    if (mode === "request") void run({ action: "request", email });
  }
  const check = (
    <Challenge key={mode + round} siteKey={home?.siteKey} onToken={setProof} />
  );
  const blocked = busy || !!(home?.siteKey && !proof);
  const form = { busy, blocked, check, run, submit };
  const display = mode === "create" || mode === "manage" || mode === "settings";
  const showCollection =
    mode === "manage" && tree && reading && tree.received?.length > 0;
  const feedback = (
    <>
      {busy && <p role="status">{tr("One moment…")}</p>}
      {error && (
        <p role="alert" className="font-semibold text-primary">
          {tr(error)}
        </p>
      )}
      {message && (
        <p className="font-semibold" role="status">
          {tr(message)}
        </p>
      )}
    </>
  );
  return (
    <div
      className="min-h-svh"
      style={
        mode === "settings" || (mode === "create" && !details)
          ? undefined
          : backdrop(themeId, glow, appearance)
      }
    >
      <header className="mx-auto flex max-w-7xl items-center justify-between px-5 py-3 sm:px-10 sm:py-5">
        <Link
          href="/"
          className="flex items-center gap-2 font-heading text-3xl font-bold tracking-tight"
        >
          <Image src="/parol.svg" width={32} height={38} alt="" />
          Ornami
        </Link>
        <a
          href={mode === "list" ? "/" : "/trees"}
          className="inline-flex min-h-11 items-center gap-2 text-sm font-semibold hover:underline"
        >
          <TreePine size={18} aria-hidden />
          {mode === "list" ? tr("Back home") : tr("My trees")}
        </a>
      </header>
      {!home || (mode === "create" && !home.themes?.length) ? (
        <main className="mx-auto mt-20 max-w-sm px-5 text-center">
          {error || home ? (
            <div className="grid gap-4">
              {error ? (
                feedback
              ) : (
                <p role="status">
                  {tr(
                    "No themes are available for new trees right now. Please check again later.",
                  )}
                </p>
              )}
              {officialLink && (
                <a className={link} href={officialLink} referrerPolicy="no-referrer">
                  {officialLink}
                </a>
              )}
              <Button
                size="hero"
                onClick={() => {
                  setOfficialLink("");
                  setError("");
                  setHome(undefined);
                  retry((n) => n + 1);
                }}
              >
                {tr("Try again")}
              </Button>
              <a href="/privacy#support" className={link}>
                {tr("Contact support")}
              </a>
            </div>
          ) : (
            <p role="status">{tr("Lighting your tree…")}</p>
          )}
        </main>
      ) : (
        <ChristmasDay tree={mode === "manage" ? tree : undefined}>
        <main
          className={`mx-auto grid max-w-7xl grid-cols-1 items-center gap-y-4 pb-8 lg:min-h-[calc(100svh-8rem)] lg:grid-cols-[44%_56%] lg:px-10 ${mode === "manage" ? "lg:grid-rows-[1fr_2fr]" : ""}`}
        >
          <div
            className={`mx-auto w-full max-w-md px-5 text-center lg:text-left ${display ? "lg:self-end" : ""}`}
          >
            <p className="text-xs font-bold tracking-[.2em] text-primary uppercase">
              <span className="text-gold" aria-hidden>
                ✦　
              </span>
              {mode === "create"
                ? tr(details ? "Tree details" : "A tree of your own")
                : mode === "manage"
                  ? tr("Your Christmas tree")
                  : tr("Private owner access")}
            </p>
            <h1
              className={`mt-2 font-heading leading-[1.04] tracking-[-.05em] [overflow-wrap:anywhere] ${mode === "manage" ? "text-3xl lg:text-5xl" : "text-4xl lg:text-6xl"}`}
            >
              {mode === "manage" ? (
                tree?.name
              ) : (
                <>
                  {locale === "fil" ? headings[mode][0] : titles[mode]}{" "}
                  <em className="text-primary">
                    {locale === "fil" ? headings[mode][1] : emphasis[mode]}
                  </em>
                </>
              )}
            </h1>
            {mode === "manage" && tree && (
              <>
                {tree.revealAt && (
                  <RevealSummary
                    key={tree.serverNow + ":" + revision}
                    tree={tree}
                    failed={!!error}
                    refresh={() => {
                      if (busy) return false;
                      void run({ action: "open", treeId: tree.id });
                      return true;
                    }}
                  />
                )}
                <div className="mt-3 flex flex-wrap items-center justify-center gap-x-3 gap-y-1 lg:justify-start">
                  <FireworksControls />
                  {tree.revealAt && tree.received.length > 0 && (
                    <button
                      className={link}
                      disabled={busy}
                      onClick={() => setReading(!reading)}
                    >
                      {reading ? tr("Edit tree") : tr("Read greetings")}
                    </button>
                  )}
                  {tree.inviteCode && (
                    <ShareTree
                      key={tree.id + tree.inviteCode}
                      tree={tree}
                      capture={capture}
                      busy={busy}
                    />
                  )}
                  <a className={link} href="#invites">
                    {tr("Invite friends")}
                  </a>
                  <Button
                    className="min-h-11 rounded-full"
                    variant="outline"
                    disabled={busy}
                    onClick={() => go("settings")}
                  >
                    <Settings2 aria-hidden />
                    {tr("Tree settings")}
                  </Button>
                </div>
              </>
            )}
            {!display && (
              <div className="mt-6 grid gap-4 text-left">
                <AccessPanel
                  mode={mode}
                  home={home}
                  handoff={handoff}
                  expired={expired}
                  token={token}
                  go={go}
                  setMessage={setMessage}
                  {...form}
                />
                {feedback}
              </div>
            )}
            {mode === "manage" && feedback}
          </div>
          {showCollection && tree ? (
            <Collection
              capture={capture}
              tree={tree}
              expired={report}
              opened={(id, at) =>
                setTree((t) =>
                  t && t.id === tree.id
                    ? {
                        ...t,
                        received: t.received.map((row) =>
                          row.id === id ? { ...row, openedAt: at } : row,
                        ),
                      }
                    : t,
                )
              }
            />
          ) : display ? (
            <Viewer
              themeId={themeId}
              glow={glow}
              appearance={appearance}
              editing={(mode === "create" && !details) || mode === "settings"}
              available={mode === "manage" ? home.available : undefined}
              capture={mode === "manage" ? capture : undefined}
              key={mode + tree?.id + revision}
              receivedGiftIds={tree?.placements
                .filter(
                  (p) =>
                    p.ornamentId === "gift" &&
                    tree.received?.some((r) => r.id === p.id),
                )
                .map((p) => p.id)}
              giftFinishes={tree?.received
                ?.filter((r) => r.kind === "gift")
                .reverse()
                .map((r) => r.finish)}
              giftCount={
                mode !== "create"
                  ? tree?.received?.filter((p) => p.kind === "gift").length
                  : 0
              }
              previewOnly={mode !== "manage"}
              saved={mode !== "create" ? tree?.placements : undefined}
              persist={
                mode === "manage" && tree
                  ? async (before, next) => {
                      if (busy) throw new Error();
                      try {
                        const removed = tree.received?.some(
                          (r) =>
                            r.kind !== "gift" &&
                            !next.some((p) => p.id === r.id),
                        );
                        if (removed && !confirm(tr(removal))) return before;
                        setBusy(true);
                        const saved = await decorate(tree.id, before, next);
                        setTree(
                          (t) =>
                            t && {
                              ...t,
                              placements: [...saved],
                              received: (t.received ?? []).filter(
                                (r) =>
                                  r.kind === "gift" ||
                                  saved.some((p) => p.id === r.id),
                              ),
                            },
                        );
                        return saved;
                      } catch (e) {
                        report(e);
                        throw e;
                      } finally {
                        setBusy(false);
                      }
                    }
                  : undefined
              }
            />
          ) : (
            <div className="hidden lg:block">
              <ChristmasTree />
            </div>
          )}
          {mode === "manage" && tree && (
            <Invites tree={tree} capture={capture} run={run} busy={busy} />
          )}
          {(mode === "create" || mode === "settings") && (
            <TreeForm
              mode={mode}
              tree={tree}
              home={home}
              glow={glow}
              setGlow={setGlow}
              appearance={appearance}
              setAppearance={setAppearance}
              details={mode === "create" && details}
              setDetails={(next) => {
                setProof("");
                setError("");
                setDetails(next);
              }}
              themeId={themeId}
              setThemeId={setThemeId}
              feedback={feedback}
              {...form}
            />
          )}
        </main>
        </ChristmasDay>
      )}
    </div>
  );
}
