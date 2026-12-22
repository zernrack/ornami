import { radial, tiers, type Triple } from "./config";

export interface OrnamentSlot {
  id: string;
  position: Triple;
  /** Euler radians, local +Z facing out from the tree. */
  rotation: Triple;
}

export function createSlots(): OrnamentSlot[] {
  return tiers.flatMap(({ y, radius }, level) => {
    const count = 12 - level * 2;
    return Array.from({ length: count }, (_, index) => {
      const angle = (2 * Math.PI * index) / count + level * 0.83;
      return {
        id: `pasko-v1-${level}-${index}`,
        position: radial(angle, radius + 0.04, y + 0.05 * Math.sin(3 * angle)),
        rotation: [0, angle, 0] as Triple,
      };
    });
  });
}
