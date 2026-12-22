import { expect, test } from "vitest";
import { catalog, type OrnamentId } from "./catalog";
import { editor, initialEditor, type Editor, type Action } from "./editor";
import { slotMap, slots } from "./anchors";
import { buildModel } from "./models";

const add = (ornamentId: OrnamentId, azimuth = 0): Action => ({
  type: "add",
  ornamentId,
  azimuth,
});
const attach = (slotId: string): Action => ({ type: "attach", slotId });
const placed = editor(initialEditor, add("bauble"));
const edit = editor(placed, { type: "select", id: placed.placements[0].id });
const moving = editor(edit, { type: "move" });

test("the catalog supplies distinct finite colored models", () => {
  expect(new Set(catalog.map((o) => o.id)).size).toBeGreaterThanOrEqual(9);
  for (const item of catalog) {
    const model = buildModel(item);
    expect(item.size).toBeGreaterThan(0);
    expect(model.position.count).toBeGreaterThan(0);
    expect(model.position.count % 3).toBe(0);
    expect(model.color.count).toBe(model.position.count);
    expect(model.position.array.every(Number.isFinite)).toBe(true);
    expect(model.color.array.every(Number.isFinite)).toBe(true);
    if (item.id === "gift") {
      const floor = slots.find((s) => s.surface === "ground")!;
      const ys = Array.from(model.position.array).filter((_, i) => i % 3 === 1);
      expect(floor.position[1] + Math.min(...ys) * item.size).toBeCloseTo(0);
    }
  }
});

test("one action adds each item facing the camera on its designated surface", () => {
  for (const item of catalog)
    for (const angle of [0, 1, Math.PI, -2]) {
      const state = editor(initialEditor, add(item.id, angle));
      expect(state.placements).toHaveLength(1);
      const target = slotMap.get(state.placements[0].slotId)!;
      expect(target.surface).toBe(item.id === "gift" ? "ground" : "branch");
      expect(Math.cos(target.rotation[1] - angle)).toBeGreaterThan(0.34);
    }
});

test("invalid, occupied and incompatible destinations leave the layout unchanged", () => {
  const gift = editor(placed, add("gift"));
  const ground = gift.placements[1].slotId;
  const branch = placed.placements[0].slotId;
  expect(editor(placed, attach(slots[0].id))).toBe(placed);
  expect(editor(moving, attach("missing"))).toBe(moving);
  expect(editor(moving, attach(branch))).toBe(moving);
  expect(editor(moving, attach(ground))).toBe(moving);
  expect(editor(placed, { type: "select", id: "missing" })).toBe(placed);
  const two = editor(placed, add("bell"));
  const moveToOccupied = editor(
    editor(two, { type: "select", id: two.placements[0].id }),
    { type: "move" },
  );
  expect(editor(moveToOccupied, attach(two.placements[1].slotId))).toBe(
    moveToOccupied,
  );
  const giftMove = editor(
    editor(gift, { type: "select", id: gift.placements[1].id }),
    { type: "move" },
  );
  expect(editor(giftMove, attach(slots[0].id))).toBe(giftMove);
});

test("moving keeps identity, cancellation is inert and undo restores the exact layout once", () => {
  const destination = slots.find(
    (s) => s.surface === "branch" && s.id !== placed.placements[0].slotId,
  )!;
  const moved = editor(moving, attach(destination.id));
  expect(moved.placements).toEqual([
    { ...placed.placements[0], slotId: destination.id },
  ]);
  expect(editor(moving, { type: "cancel" }).placements).toEqual(
    placed.placements,
  );
  for (const next of [
    moved,
    editor(edit, { type: "remove" }),
    editor(placed, { type: "reset" }),
  ]) {
    expect(next.placements).not.toEqual(placed.placements);
    const restored = editor(next, { type: "undo" });
    expect(restored.placements).toEqual(placed.placements);
    expect(editor(restored, { type: "undo" })).toBe(restored);
  }
  expect(editor(placed, { type: "undo" }).placements).toEqual([]);
});

test("every anchor can be occupied once and a full surface cannot overflow into the other", () => {
  let full: Editor = initialEditor;
  for (let i = 0; i < 8; i++) full = editor(full, add("gift"));
  expect(editor(full, add("gift"))).toBe(full);
  for (let i = 0; i < 42; i++) full = editor(full, add("cookie"));
  expect(full.placements).toHaveLength(50);
  expect(new Set(full.placements.map((p) => p.id)).size).toBe(slots.length);
  expect(new Set(full.placements.map((p) => p.slotId)).size).toBe(slots.length);
  expect(JSON.parse(JSON.stringify(full.placements))).toEqual(full.placements);
  expect(editor(full, add("parol"))).toBe(full);
  expect(
    editor(editor(full, { type: "reset" }), { type: "undo" }).placements,
  ).toEqual(full.placements);
});

test("each keepsake accepts a new palette without changing size or attachment geometry", () => {
  for (const item of catalog) {
    const original = buildModel(item);
    const styled = buildModel(item, undefined, { color: "ube", trim: "mint" });
    expect(styled.position.array).toEqual(original.position.array);
    expect(styled.color.array).not.toEqual(original.color.array);
  }
  const box = catalog.find((i) => i.id === "gift")!;
  const styles = [undefined, "diamonds", "stripes"] as const;
  const shapes = styles.map(
    (pattern) => buildModel(box, undefined, { pattern }).position.array,
  );
  expect(shapes[1]).not.toEqual(shapes[2]);
  expect(shapes[1].length).toBeGreaterThan(shapes[0].length);
});
