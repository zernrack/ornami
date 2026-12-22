import { expect, test } from "vitest";
import { tiers } from "./config";
import { createSlots } from "./slots";

test("the v1 slot IDs and transforms survive a JSON round trip", () => {
  const slots = createSlots();
  expect(new Set(slots.map((slot) => slot.id)).size).toBe(42);
  expect(slots).toHaveLength(42);
  expect(JSON.parse(JSON.stringify(slots))).toEqual(createSlots());
  expect(slots[0]).toEqual({
    id: "pasko-v1-0-0",
    position: [0, 1.19, 1.86],
    rotation: [0, 0, 0],
  });
});

test("slots face outward around every tier and cover all sides", () => {
  for (const { y, radius } of tiers) {
    const row = createSlots().filter(
      (slot) => Math.abs(slot.position[1] - y) < 0.1,
    );
    expect(row.length).toBeGreaterThanOrEqual(2);
    const center = [0, 0];
    for (const {
      position: [x, , z],
      rotation: [, yaw],
    } of row) {
      expect(Math.hypot(x, z)).toBeCloseTo(radius + 0.04);
      expect(x * Math.sin(yaw) + z * Math.cos(yaw)).toBeCloseTo(radius + 0.04);
      center[0] += x;
      center[1] += z;
    }
    expect(Math.hypot(...center)).toBeCloseTo(0);
  }
});
