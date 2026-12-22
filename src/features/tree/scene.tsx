import { Canvas } from "@react-three/fiber";
import {
  Minus,
  Pause,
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

export default function Scene({ fallback }: { fallback: ReactNode }) {
  const [available, setAvailable] = useState(supported);
  const [inspect, setInspect] = useState(false);
  const [spinning, setSpinning] = useState(false);
  const [reduced, setReduced] = useState(
    () => matchMedia("(prefers-reduced-motion: reduce)").matches,
  );
  const orbit = useRef<Orbit>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const pause = useCallback(() => setSpinning(false), []);

  useEffect(() => {
    const media = matchMedia("(prefers-reduced-motion: reduce)");
    const change = () => {
      setReduced(media.matches);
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

  if (!available) return fallback;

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
      <div className="relative mx-auto h-[clamp(19rem,calc(100svh-19rem),46rem)] w-[94%] min-w-0 max-w-3xl cursor-grab active:cursor-grabbing lg:h-[clamp(25rem,calc(100svh-15rem),48rem)]">
        <Canvas
          ref={canvas}
          frameloop="demand"
          camera={camera}
          dpr={[1, view.maxDpr]}
          role="img"
          aria-label="A 3D pine tree with golden lights, red planter and a Filipino parol"
        >
          <Lighting />
          <TreeModel inspect={inspect} />
          <CameraControls
            orbit={orbit}
            spinning={spinning}
            reduced={reduced}
            pause={pause}
          />
        </Canvas>
      </div>
      <p className="my-3 text-center text-sm text-muted-foreground">
        Drag to rotate · Pinch or scroll to zoom
      </p>
      <div
        role="group"
        aria-label="Tree controls"
        className="mx-auto flex w-fit flex-wrap justify-center rounded-full border bg-background p-1 shadow-md"
      >
        {actions.map(([label, Icon, act]) => (
          <Button
            key={label}
            aria-label={label}
            title={label}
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
          aria-label={spinning ? "Pause rotation" : "Spin tree"}
          size="icon-lg"
          title={spinning ? "Pause rotation" : "Spin tree"}
          className="size-11 rounded-full sm:size-12"
          onClick={() => setSpinning((value) => !value)}
        >
          {spinning ? <Pause aria-hidden /> : <Play aria-hidden />}
        </Button>
      </div>
      {process.env.NODE_ENV === "development" && (
        <label className="mx-auto mt-3 flex gap-2">
          <input
            type="checkbox"
            checked={inspect}
            onChange={(event) => setInspect(event.target.checked)}
          />
          Show attachment slots
        </label>
      )}
    </>
  );
}
