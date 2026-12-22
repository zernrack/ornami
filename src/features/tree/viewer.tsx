"use client";

import dynamic from "next/dynamic";
import { Component, type ReactNode } from "react";
import { ChristmasTree } from "@/features/landing/christmas-tree";

const Scene = dynamic(() => import("./scene"), {
  ssr: false,
  loading: () => (
    <p role="status" className="m-auto">
      Lighting the tree…
    </p>
  ),
});

export function StaticTree() {
  return (
    <div className="m-auto flex lg:col-start-2 lg:row-span-2 lg:row-start-1 w-full max-w-md flex-col items-center gap-2 text-center">
      <ChristmasTree />
      <p role="status" className="text-sm">
        3D is unavailable. Showing the illustrated tree.
      </p>
      <button
        type="button"
        className="min-h-11 underline"
        onClick={() => window.location.reload()}
      >
        Try again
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

export function Viewer() {
  return (
    <SceneBoundary>
      <Scene fallback={<StaticTree />} />
    </SceneBoundary>
  );
}
