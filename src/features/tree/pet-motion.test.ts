import { expect, it } from "vitest";
import { duration, trail, walkProgress } from "./pet-motion";
import { giftPose, limits } from "./ornaments/gifts";

it("walks through the front and back of a full circle outside the gifts", () => {
  const gifts = Array.from({ length: limits.visibleGifts }, (_, i) =>
    giftPose(i),
  );
  for (const side of [-1, 1]) {
    const middle = trail(side, 3.29, 0.5);
    expect(middle.z).toBeCloseTo(side * 3.29);
    expect(Math.sin(middle.yaw)).toBeCloseTo(-side);
    for (let i = 0; i <= 100; i++) {
      const { x, z, yaw } = trail(side, 3.29, i / 100);
      expect(z * side).toBeGreaterThanOrEqual(0);
      expect(Math.hypot(x, z)).toBeCloseTo(3.29);
      if (i >= 10 && i <= 90)
        expect(z * Math.sin(yaw) - x * Math.cos(yaw)).toBeCloseTo(-3.29);
      for (const {
        position: [gx, , gz],
      } of gifts)
        expect(Math.hypot(x - gx, z - gz)).toBeGreaterThan(1);
    }
    const end = trail(side, 2.61, 1);
    const start = trail(-side, 2.61, 0);
    expect(end.x).toBe(start.x);
    expect(end.yaw).toBeCloseTo(start.yaw);
    expect(end.stride).toBe(0);
  }
  expect(duration("aspin", "walk")).toBeLessThan(duration("puspin", "walk"));
});

it("keeps the faster Aspin and the Puspin separated on both halves", () => {
  expect(walkProgress("aspin", 0.5)).toBeGreaterThan(
    walkProgress("puspin", 0.5),
  );
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      const dog = trail(side, 2.61, walkProgress("aspin", i / 100));
      const cat = trail(-side, 2.61, walkProgress("puspin", i / 100));
      expect(Math.hypot(dog.x - cat.x, dog.z - cat.z)).toBeGreaterThan(4);
    }
  }
});
