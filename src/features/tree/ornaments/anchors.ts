import { radial } from "../config";
import { createSlots, type OrnamentSlot } from "../slots";
import { ornament, type OrnamentDefinition } from "./catalog";

type Surface = OrnamentDefinition["surface"];
export interface Anchor extends OrnamentSlot {
  surface: Surface;
}

const branches: Anchor[] = createSlots().map((slot) => ({
  ...slot,
  surface: "branch",
}));
// The gift box extends 0.43 model units below its origin. Keep it on the floor.
const ground: Anchor[] = Array.from({ length: 8 }, (_, i) => {
  const yaw = ((i + 0.5) * Math.PI) / 4;
  return {
    id: `ground-v1-${i}`,
    surface: "ground",
    position: radial(yaw, 1.35, ornament("gift").size * 0.43),
    rotation: [0, yaw, 0],
  };
});
export const slots = [...branches, ...ground];
export const slotMap = new Map(slots.map((slot) => [slot.id, slot]));
export const capacity = { branch: branches.length, ground: ground.length };

export function facesViewer(slot: Anchor, azimuth: number) {
  return Math.cos(slot.rotation[1] - azimuth) > 0.34;
}

// Alternate height and side, preferring free spots facing the current camera.
// Once the front fills up, continue around the back without moving the camera.
const accents = [
  [-0.35, 2.93],
  [0.52, 1.79],
  [0.23, 3.5],
  [-0.55, 1.19],
  [0.1, 2.37],
  [-0.56, 1.79],
  [0.56, 2.93],
  [0, 1.19],
];
export function nextAnchor(
  surface: Surface,
  occupied: ReadonlySet<string>,
  azimuth: number,
) {
  const row = surface === "ground" ? ground : branches;
  const free = row.filter((slot) => !occupied.has(slot.id));
  const index = row.length - free.length;
  const [offset, y] =
    surface === "ground"
      ? [index % 2 ? 1.15 : -1.15, 0]
      : accents[index % accents.length];
  const score = (slot: Anchor) => {
    const angle = slot.rotation[1] - azimuth;
    return (
      (facesViewer(slot, azimuth) ? 0 : 10) +
      Math.abs(y - slot.position[1]) +
      2 * (1 - Math.cos(angle - offset))
    );
  };
  return free.reduce<Anchor | undefined>(
    (best, slot) => (!best || score(slot) < score(best) ? slot : best),
    undefined,
  );
}
