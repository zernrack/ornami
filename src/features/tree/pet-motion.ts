import type { Companion } from "./themes";

export type Kind = Exclude<Companion, "none">;
export type Activity = "look" | "walk" | "play" | "sleep";

export function duration(kind: Kind, activity: Activity) {
  if (activity === "walk") return kind === "aspin" ? 7 : 10;
  if (activity === "sleep") return 5;
  return 2;
}

const clamp = (x: number) => Math.min(1, Math.max(0, x));
function ease(x: number) {
  const t = clamp(x);
  return t * t * (3 - 2 * t);
}

// Travel behind the tree in camera space. End each crossing facing the gifts.
export function trail(side: number, radius: number, progress: number) {
  const t = clamp((progress - 0.1) / 0.8);
  const angle = Math.PI * t;
  const turn = ease(progress * 10) * ease((1 - progress) * 10);
  const facing = -0.52 * (1 - 2 * t);
  return {
    x: side * radius * Math.cos(angle),
    z: -radius * Math.sin(angle),
    yaw: side * (facing + turn * (angle - Math.PI - facing)),
    stride: Math.min(1, t * 24, (1 - t) * 24),
    distance: radius * angle,
  };
}
