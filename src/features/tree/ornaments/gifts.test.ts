import { expect, it } from "vitest";
import { giftLayout, giftPose, limits } from "./gifts";
import { slots } from "./anchors";

it("bounds visible boxes including original floor decorations", () => {
  expect(giftLayout(0, [])).toEqual({ visible: 0, hidden: 0 });
  expect(giftLayout(200, [])).toEqual({ visible: 12, hidden: 188 });
  const ground = slots
    .filter((s) => s.surface === "ground")
    .map(() => ({ ornamentId: "gift" as const }));
  expect(giftLayout(15, ground)).toEqual({ visible: 4, hidden: 11 });
});
it("keeps deterministic footprints clear of the trunk, other boxes and legacy anchors", () => {
  const poses = Array.from({ length: limits.visibleGifts }, (_, i) =>
    giftPose(i),
  );
  poses.forEach(({ position: [x, , z], width }, i) => {
    expect(giftPose(i)).toEqual(poses[i]);
    expect(Math.hypot(x, z)).toBeGreaterThan(1.8);
    const radius = width * 0.58;
    for (const {
      position: [a, , b],
      width: w,
    } of poses.slice(0, i))
      expect(Math.hypot(x - a, z - b)).toBeGreaterThan(radius + w * 0.58);
    for (const {
      position: [a, , b],
    } of slots.filter((s) => s.surface === "ground"))
      expect(Math.hypot(x - a, z - b)).toBeGreaterThan(radius + 0.42);
  });
});
