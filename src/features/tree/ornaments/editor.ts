import type { Finish } from "./finish";
import { facesViewer, nextAnchor, slotMap } from "./anchors";
import { paintable, ornament, type OrnamentId } from "./catalog";

export interface Placement {
  finish?: Finish;
  id: string;
  ornamentId: OrnamentId;
  slotId: string;
}

export interface Editor {
  placements: readonly Placement[];
  previous?: readonly Placement[];
  selection?: { kind: "edit" | "move"; id: string };
  lastAdded?: OrnamentId;
  nextId: number;
  message: string | { added: string; hint: string };
}

export const initialEditor: Editor = {
  placements: [],
  nextId: 1,
  message: "Tap an ornament to add it.",
};

export type Action =
  | { type: "add"; ornamentId: OrnamentId; azimuth: number }
  | { type: "paint"; color: Finish["color"] }
  | { type: "select"; id: string }
  | { type: "attach"; slotId: string }
  | { type: "move" | "remove" | "cancel" | "undo" | "reset" };

export function selectedPlacement({ selection, placements }: Editor) {
  return placements.find((p) => p.id === selection?.id);
}

export function editor(state: Editor, action: Action): Editor {
  const { placements, selection, previous, nextId } = state;
  const selected = selectedPlacement(state);
  const change = (
    items: readonly Placement[],
    message: Editor["message"],
  ): Editor => ({
    placements: items,
    previous: placements,
    nextId,
    message,
  });
  const occupied = new Set(placements.map((p) => p.slotId));
  switch (action.type) {
    case "add": {
      const item = ornament(action.ornamentId);
      if (!item || !Number.isFinite(action.azimuth)) return state;
      const slot = nextAnchor(item.surface, occupied, action.azimuth);
      if (!slot) return state;
      const added = {
        id: `local-${nextId}`,
        ornamentId: item.id,
        slotId: slot.id,
      };
      const hint = !facesViewer(slot, action.azimuth)
        ? "Rotate to see it."
        : "Tap it to edit.";
      return {
        ...change([...placements, added], { added: item.name, hint }),
        lastAdded: item.id,
        nextId: nextId + 1,
      };
    }
    case "select":
      if (!placements.some((p) => p.id === action.id)) return state;
      return {
        ...state,
        lastAdded: undefined,
        selection: { kind: "edit", id: action.id },
        message: "",
      };
    case "paint": {
      if (
        !selected ||
        selection?.kind !== "edit" ||
        !paintable.includes(selected.ornamentId) ||
        selected.finish?.color === action.color
      )
        return state;
      return {
        ...state,
        previous: placements,
        placements: placements.map((p) =>
          p.id === selected.id
            ? {
                ...p,
                finish: action.color ? { color: action.color } : undefined,
              }
            : p,
        ),
      };
    }
    case "move": {
      if (
        !selected ||
        !nextAnchor(ornament(selected.ornamentId).surface, occupied, 0)
      )
        return state;
      return {
        ...state,
        selection: { kind: "move", id: selected.id },
        message: "Choose a new spot or rotate for more.",
      };
    }
    case "attach": {
      const target = slotMap.get(action.slotId);
      if (
        !selected ||
        selection?.kind !== "move" ||
        !target ||
        occupied.has(action.slotId) ||
        target.surface !== ornament(selected.ornamentId).surface
      )
        return state;
      return change(
        placements.map((p) =>
          p.id === selected.id ? { ...p, slotId: action.slotId } : p,
        ),
        "Decoration moved.",
      );
    }
    case "remove":
      return selected
        ? change(
            placements.filter((p) => p.id !== selected.id),
            "Decoration removed.",
          )
        : state;
    case "cancel":
      return {
        ...state,
        selection: undefined,
        message: "Tap a decoration to edit it.",
      };
    case "undo":
      return previous
        ? { placements: previous, nextId, message: "Last change undone." }
        : state;
    case "reset":
      return placements.length ? change([], "Tree cleared.") : state;
  }
}
