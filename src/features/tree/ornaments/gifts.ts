import { radial } from "../config";
import type { Placement } from "./editor";

// Guest greetings and rendered boxes have independent budgets. Legacy ground
// ornaments keep their assigned spots and consume one visible box each.
export const limits = { greetings: 200, visibleGifts: 12 } as const;

export function giftLayout(
  count: number,
  placements: readonly Pick<Placement, "ornamentId">[],
) {
  const fixed = placements.filter((p) => p.ornamentId === "gift").length;
  const visible = Math.min(count, Math.max(0, limits.visibleGifts - fixed));
  return { hidden: count - visible, visible };
}

// Fill the front arc first, then alternate sides. The outer ring clears the
// legacy ground anchors even if an owner later refills an empty spot.
export function giftPose(index: number) {
  const side = index % 2 === 0 ? 1 : -1;
  const yaw = (side * Math.ceil(index / 2) * 2 * Math.PI) / limits.visibleGifts;
  const width = [0.55, 0.61, 0.51][index % 3];
  const height = [0.54, 0.42, 0.63][index % 3];
  return {
    position: radial(yaw, 2.2, 0.43 * height),
    rotation: yaw + side * 0.13,
    width,
    height,
  };
}
