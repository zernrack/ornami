"use client";
import { Text, useLanguage } from "@/features/i18n/language";

import type { Appearance, Glow } from "./themes";
import type { Placement } from "./ornaments/editor";
import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { Fireworks } from "../reveal/fireworks";
import { ChristmasTree } from "@/features/landing/christmas-tree";

const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <p role="status" className="m-auto">
      <Text copy="Lighting the tree…" />
    </p>
  ),
});

export function StaticTree() {
  const { tr } = useLanguage();

  return (
    <div className="m-auto flex lg:col-start-2 lg:row-span-2 lg:row-start-1 w-full max-w-md flex-col items-center gap-2 text-center">
      <div className="relative w-full">
        <Fireworks />
        <ChristmasTree />
      </div>
      <p role="status" className="text-sm">
        {tr("3D is unavailable. Showing the illustrated tree.")}
      </p>
      <button
        type="button"
        className="min-h-11 underline"
        onClick={() => window.location.reload()}
      >
        {tr("Try again")}
      </button>
    </div>
  );
}

class SceneBoundary extends Component<{ children: ReactNode }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  render() {
    return this.state.failed ? <StaticTree /> : this.props.children;
  }
}

export type RevealTarget = { id: string; opened: boolean; label: string } & (
  { slotId: string } | { gift: number }
);
export interface ViewerProps {
  themeId?: string;
  glow?: Glow;
  appearance?: Appearance;
  editing?: boolean;
  available?: readonly Placement["ornamentId"][];
  capture?: import("./capture").Capture;
  reveal?: { targets: RevealTarget[]; select: (id: string) => void };
  previewOnly?: boolean;
  giftCount?: number;
  giftFinishes?: readonly (Placement["finish"] | null)[];
  receivedGiftIds?: readonly string[];
  publicTree?: boolean;
  saved?: readonly Placement[];
  persist?: (
    previous: readonly Placement[],
    next: readonly Placement[],
  ) => Promise<readonly Placement[]>;
}
export function Viewer(props: ViewerProps) {
  return (
    <SceneBoundary>
      <Scene {...props} fallback={<StaticTree />} />
    </SceneBoundary>
  );
}
