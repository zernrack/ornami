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

// Right to left across the front, then left to right behind the tree.
// Turn in place at each rest stop, then face the tangent while walking.
export function trail(side: number, radius: number, progress: number) {
  const t = clamp((progress - 0.1) / 0.8);
  const angle = Math.PI * t;
  const turn = ease(progress * 10) * ease((1 - progress) * 10);
  const facing = -side * 0.52 * (1 - 2 * t);
  const tangent = (side < 0 ? Math.PI : 0) - angle;
  return {
    x: side * radius * Math.cos(angle),
    z: side * radius * Math.sin(angle),
    yaw: facing + turn * (tangent - facing),
    stride: Math.min(1, t * 24, (1 - t) * 24),
    distance: radius * angle,
  };
}
