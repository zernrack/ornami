// Tree-local units, Y up, front along +Z. Keep this profile stable for saved slot IDs.
export const tiers = [
  { y: 1.19, radius: 1.82, height: 1.62, tips: 17 },
  { y: 1.79, radius: 1.59, height: 1.57, tips: 15 },
  { y: 2.37, radius: 1.34, height: 1.45, tips: 14 },
  { y: 2.93, radius: 1.1, height: 1.3, tips: 12 },
  { y: 3.5, radius: 0.84, height: 1.19, tips: 10 },
  { y: 4.01, radius: 0.59, height: 1.09, tips: 9 },
] as const;

export const view = {
  target: [0, 2.78, 0] as [number, number, number],
  position: [0, 3.85, 10.3] as [number, number, number],
  fov: 39.5,
  near: 0.1,
  far: 40,
  minDistance: 5.8,
  maxDistance: 13,
  maxDpr: 1.5,
};

export type Triple = [number, number, number];

export function radial(angle: number, radius: number, y: number): Triple {
  return [Math.sin(angle) * radius, y, Math.cos(angle) * radius];
}
