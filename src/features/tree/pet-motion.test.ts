import { expect, it } from "vitest";
import { duration, trail } from "./pet-motion";
import { giftPose, limits } from "./ornaments/gifts";

it("crosses behind the skirt and keeps clear of the entire gift ring", () => {
  const gifts = Array.from({ length: limits.visibleGifts }, (_, i) => giftPose(i));
  for (const side of [-1, 1]) {
    for (let i = 0; i <= 100; i++) {
      const { x, z } = trail(side, 3.29, i / 100);
      expect(z).toBeLessThanOrEqual(0);
      for (const { position: [gx, , gz] } of gifts)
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
