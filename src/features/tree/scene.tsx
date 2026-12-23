import { Fireworks } from "../reveal/fireworks";
import { useLanguage } from "@/features/i18n/language";
import {
  companions,
  themeFor,
  capiz,
  appearanceFor,
  environments,
  type Environment,
  lightStyles,
  bases,
  toppers,
} from "./themes";
import type { ViewerProps } from "./viewer";
import { CaptureFrame } from "./capture";
import { Canvas } from "@react-three/fiber";
import {
  Minus,
  Pause,
  PawPrint,
  Play,
  Plus,
  RotateCcw,
  RotateCw,
  Scan,
} from "lucide-react";
import { useCallback, useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { CameraControls, resetView, type Orbit } from "./camera";
import { view } from "./config";
import { Lighting } from "./lighting";
import { Decorations, ProjectSlots } from "./ornaments/decorations";
import { editor, initialEditor, type Action } from "./ornaments/editor";
import { RevealButtons } from "./ornaments/reveal-buttons";
import { Picker, Instructions, SlotButtons } from "./ornaments/picker";
import { petKinds } from "./pet-motion";
import { Pet } from "./pet";
import { TreeModel } from "./tree-model";
import type { ReactNode } from "react";

const camera = {
  position: view.position,
  fov: view.fov,
  near: view.near,
  far: view.far,
};

function supported() {
  try {
    const context = document.createElement("canvas").getContext("webgl2");
    context?.getExtension("WEBGL_lose_context")?.loseContext();
    return Boolean(context);
  } catch {
    return false;
  }
}

export default function Scene({
  available: designs,
  themeId,
  appearance,
  glow = "gold",
  editing,
  capture,
  fallback,
  saved,
  persist,
  previewOnly,
  publicTree,
  reveal,
  giftCount = 0,
  giftFinishes,
  receivedGiftIds,
}: ViewerProps & { fallback: ReactNode }) {
  const { tr } = useLanguage();

  const [available, setAvailable] = useState(supported);
  const [inspect, setInspect] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const [petPaused, setPetPaused] = useState(reduced);
  const portrait = useRef<(() => () => void) | null>(null);
  const petLabels = useRef<HTMLDivElement>(null);
  const playPet = useRef<(() => void) | null>(null);
  const orbit = useRef<Orbit>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pause = useCallback(() => setSpinning(false), []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReduced(media.matches);
      setPetPaused(media.matches);
      if (media.matches) pause();
    };
    const element = canvas.current;
    const fail = () => setAvailable(false);
    element?.addEventListener("webglcontextlost", fail);
    element?.addEventListener("webglcontextcreationerror", fail);
    media.addEventListener("change", change);
    document.addEventListener("visibilitychange", pause);
    return () => {
      element?.removeEventListener("webglcontextlost", fail);
      element?.removeEventListener("webglcontextcreationerror", fail);
      media.removeEventListener("change", change);
      document.removeEventListener("visibilitychange", pause);
    };
  }, [pause]);

  const layer = useRef<HTMLDivElement>(null);
  const [state, setState] = useState(() =>
    saved ? { ...initialEditor, placements: saved } : initialEditor,
  );
  const saving = useRef(false);
  function dispatch(action: Action) {
    if (saving.current) return;
    const next = editor(state, action);
    if (!persist || next.placements === state.placements) {
      setState(next);
      return;
    }
    saving.current = true;
    setState({ ...state, message: "Saving…", selection: undefined });
    persist(state.placements, next.placements)
      .then((placements) => {
        setState({ ...next, placements, previous: undefined });
      })
      .catch(() =>
        setState({
          ...state,
          selection: undefined,
          message: "Change not confirmed. Reopen the tree to refresh.",
        }),
      )
      .finally(() => {
        saving.current = false;
      });
  }
  function act(action: Action) {
    pause();
    dispatch(action);
  }

  useEffect(() => {
    if (!state.selection) return;
    const cancel = (event: KeyboardEvent) => {
      if (
        event.key === "Escape" &&
        !event.defaultPrevented &&
        !document.querySelector('[role="dialog"]')
      )
        setState((current) => editor(current, { type: "cancel" }));
    };
    document.addEventListener("keydown", cancel);
    return () => document.removeEventListener("keydown", cancel);
  }, [state.selection]);

  if (!available) return fallback;

  const theme = themeFor(themeId);
  const shell = theme === capiz;
  const { base, topper, environment } = appearanceFor(themeId, appearance);
  const setting: Environment = environments[environment];
  const pet = appearance?.companion ?? "none";
  const hasPet = pet !== "none";
  const custom =
    hasPet || glow !== "gold" || appearance?.base || appearance?.topper;
  const actions = [
    [
      "Rotate left",
      RotateCcw,
      (c: Orbit) => c.setAzimuthalAngle(c.getAzimuthalAngle() - Math.PI / 6),
    ],
    [
      "Rotate right",
      RotateCw,
      (c: Orbit) => c.setAzimuthalAngle(c.getAzimuthalAngle() + Math.PI / 6),
    ],
    ["Zoom out", Minus, (c: Orbit) => c.dollyOut(0.85)],
    ["Zoom in", Plus, (c: Orbit) => c.dollyIn(0.85)],
    ["Reset view", Scan, resetView],
  ] as const;

  return (
    <>
      {!previewOnly && (
        <Picker
          available={designs}
          managed={!!persist}
          state={state}
          act={act}
          getAngle={() => orbit.current?.getAzimuthalAngle() ?? 0}
        />
      )}
      <section
        aria-label={tr("Interactive tree")}
        className={`row-start-2 min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1 ${editing ? "[@media(min-height:520px)]:sticky top-0 z-10 self-start bg-background lg:pb-2 lg:top-4 lg:bg-transparent" : ""}`}
      >
        <div
          style={{
            backgroundImage: [
              setting.art && `url(${setting.art})`,
              editing &&
                `radial-gradient(ellipse,${setting.color ?? theme.glow[glow]},transparent 72%)`,
            ]
              .filter(Boolean)
              .join(","),
          }}
          className={`relative rounded-3xl bg-[length:100%_100%] bg-no-repeat mx-auto w-[94%] min-w-0 max-w-3xl cursor-grab active:cursor-grabbing lg:h-[clamp(25rem,calc(100svh-14rem),48rem)] ${publicTree || reveal ? "h-[clamp(17rem,40svh,26rem)]" : editing ? "h-[clamp(9rem,29svh,21rem)]" : previewOnly ? "h-56" : "h-[clamp(16rem,calc(100svh-30rem),34rem)]"}`}
        >
          {!setting.art && (
            <div
              aria-hidden
              className="pointer-events-none absolute inset-0 text-gold"
            >
              <span className="absolute top-[16%] left-[16%] text-xl">✦</span>
              <span className="absolute top-[31%] right-[12%] text-2xl">✧</span>
              <span className="absolute top-[9%] right-[27%] text-sm">✦</span>
              <span className="absolute top-[41%] left-[10%] text-sm">✧</span>
            </div>
          )}
          <Fireworks />
          <Canvas
            ref={canvas}
            frameloop="demand"
            camera={camera}
            dpr={[1, view.maxDpr]}
            role="img"
            aria-label={
              custom
                ? [
                    theme.name,
                    tr(toppers[topper]),
                    tr(lightStyles[glow].label),
                    tr(bases[base]),
                    ...petKinds(pet).map((kind) =>
                      [companions[kind], appearance?.petNames?.[kind]]
                        .filter(Boolean)
                        .join(" "),
                    ),
                  ].join(", ")
                : shell
                  ? tr(
                      "A sea-green pine with pearl lights and an eight-point capiz star",
                    )
                  : tr(
                      "A 3D pine tree with golden lights, red planter and a Filipino parol",
                    )
            }
          >
            <Lighting rim={setting.rim ?? theme.lightColor} shell={shell} />
            <TreeModel
              base={base}
              topper={topper}
              lights={glow}
              inspect={inspect}
              shell={shell}
            />
            {pet !== "none" && (
              <Pet
                key={pet}
                kind={pet}
                labels={petLabels}
                gifts={giftCount > 0}
                reduced={petPaused}
                portrait={portrait}
                play={playPet}
              />
            )}
            <Decorations
              wraps={theme.wraps}
              giftCount={giftCount}
              giftFinishes={giftFinishes}
              placements={previewOnly && saved ? saved : state.placements}
            />
            {capture && !inspect && (
              <CaptureFrame portrait={portrait} capture={capture} />
            )}
            <ProjectSlots layer={layer} />
            <CameraControls
              hasPet={hasPet}
              hasGifts={giftCount > 0}
              orbit={orbit}
              spinning={spinning}
              reduced={reduced}
              pause={pause}
            />
          </Canvas>
          {hasPet && (
            <div
              ref={petLabels}
              aria-hidden="true"
              className="pointer-events-none absolute inset-0 overflow-hidden"
            >
              {petKinds(pet).map((kind) => (
                <span
                  key={kind}
                  hidden
                  className="absolute top-0 left-0 max-w-28 truncate rounded-full border border-gold/60 bg-background/95 px-2 text-[11px] leading-4 font-semibold text-foreground shadow-sm"
                >
                  {appearance?.petNames?.[kind]?.trim() || companions[kind]}
                </span>
              ))}
            </div>
          )}
          {hasPet && (
            <div className="absolute top-1 right-1 flex rounded-full bg-background/95 shadow-sm">
              <Button
                size="icon-lg"
                className="size-11 rounded-full"
                variant="ghost"
                hidden={petPaused}
                aria-label={tr("Play with pet")}
                title={tr("Play with pet")}
                onClick={() => playPet.current?.()}
              >
                <PawPrint aria-hidden />
              </Button>
              <Button
                size="icon-lg"
                className="size-11 rounded-full"
                variant="ghost"
                aria-label={tr(
                  petPaused ? "Resume pet movement" : "Pause pet movement",
                )}
                title={tr(
                  petPaused ? "Resume pet movement" : "Pause pet movement",
                )}
                onClick={() => setPetPaused((value) => !value)}
              >
                {petPaused ? <Play aria-hidden /> : <Pause aria-hidden />}
              </Button>
            </div>
          )}
          {reveal && (
            <RevealButtons layer={layer} reveal={reveal} pause={pause} />
          )}
          {!previewOnly && (
            <SlotButtons layer={layer} state={state} act={act} />
          )}
        </div>
        <p className="mb-2 px-3 text-center text-xs font-medium text-foreground/80">
          {tr("Drag to rotate · Pinch or scroll to zoom")}
        </p>
        <div
          role="group"
          aria-label={tr("Tree controls")}
          className="mx-auto flex w-fit flex-wrap justify-center rounded-full border bg-background p-1 shadow-md"
        >
          {actions.map(([label, Icon, act]) => (
            <Button
              key={label}
              aria-label={tr(label)}
              title={tr(label)}
              size="icon-lg"
              variant="ghost"
              className="size-11 rounded-full sm:size-12"
              onClick={() => {
                pause();
                if (orbit.current) act(orbit.current);
              }}
            >
              <Icon aria-hidden className="size-5" />
            </Button>
          ))}
          <Button
            aria-label={spinning ? tr("Pause rotation") : tr("Spin tree")}
            size="icon-lg"
            title={spinning ? tr("Pause rotation") : tr("Spin tree")}
            className="size-11 rounded-full sm:size-12"
            onClick={() => setSpinning((value) => !value)}
          >
            {spinning ? <Pause aria-hidden /> : <Play aria-hidden />}
          </Button>
        </div>
        {!editing && setting.description && (
          <details className="mx-auto max-w-sm px-4 text-center text-sm">
            <summary className="cursor-pointer py-3 font-semibold text-primary underline underline-offset-4">
              {setting.label}
            </summary>
            <p>{tr(setting.description)}</p>
          </details>
        )}
        {!previewOnly && (
          <Instructions
            state={state}
            act={act}
            receivedGiftIds={receivedGiftIds}
          />
        )}
        {process.env.NODE_ENV === "development" && !previewOnly && (
          <label className="mx-auto flex min-h-11 w-fit items-center gap-2 text-sm">
            <input
              type="checkbox"
              checked={inspect}
              onChange={(event) => setInspect(event.target.checked)}
            />
            {tr("Show attachment slots")}
          </label>
        )}
      </section>
    </>
  );
}
