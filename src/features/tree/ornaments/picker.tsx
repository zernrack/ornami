import { useLanguage } from "@/features/i18n/language";
import type { ViewerProps } from "../viewer";
import { Check, Plus, Trash2, Undo2, X } from "lucide-react";
import { useRef, type Dispatch, type RefObject } from "react";
import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogTitle,
  DialogDescription,
  DialogClose,
  DialogFooter,
} from "@/components/ui/dialog";
import { Artwork } from "./artwork";
import { Swatches } from "./swatches";
import { paints } from "./finish";
import { catalog, ornament, paintable } from "./catalog";
import { capacity, slots } from "./anchors";
import { selectedPlacement, type Action, type Editor } from "./editor";

interface Props {
  state: Editor;
  act: Dispatch<Action>;
}

function isFull(state: Editor, surface: "branch" | "ground") {
  return (
    state.placements.filter((p) => ornament(p.ornamentId).surface === surface)
      .length >= capacity[surface]
  );
}

export function Picker({
  state,
  act,
  getAngle,
  managed,
  available,
}: Props & {
  managed?: boolean;
  available?: ViewerProps["available"];
  getAngle: () => number;
}) {
  const { tr } = useLanguage();

  const current = selectedPlacement(state)?.ornamentId ?? state.lastAdded;
  return (
    <section
      aria-label={tr("Ornament picker")}
      className="mx-auto w-full max-w-md px-3 lg:col-start-1 lg:row-start-2 lg:self-start"
    >
      <div
        role="group"
        aria-label={tr("Ornaments")}
        className="grid grid-cols-3 gap-2 lg:gap-3"
      >
        {catalog.map((item) => {
          if (available && !available.includes(item.id)) return null;
          const active = current === item.id;
          const full = isFull(state, item.surface);
          return (
            <button
              type="button"
              key={item.id}
              aria-current={active}
              disabled={full}
              onClick={() =>
                act({ type: "add", ornamentId: item.id, azimuth: getAngle() })
              }
              className="relative flex flex-col items-center justify-center gap-1 min-w-0 rounded-2xl border bg-background/90 px-1 py-1.5 text-xs focus-visible:outline-primary font-semibold text-balance shadow-sm hover:border-gold aria-[current=true]:border-primary aria-[current=true]:bg-muted aria-[current=true]:ring-1 aria-[current=true]:ring-primary lg:min-h-28 lg:text-sm disabled:opacity-60"
            >
              <Artwork item={item} />
              <span>{tr(item.name)}</span>
              {full && (
                <span aria-hidden className="text-xs">
                  {tr("Full")}
                </span>
              )}
              {active && (
                <Check
                  aria-hidden
                  className="absolute top-1 right-1 size-5 rounded-full bg-primary p-0.5 text-primary-foreground"
                />
              )}
            </button>
          );
        })}
      </div>
      <div className="mt-2 flex items-center justify-between gap-1 lg:mt-4">
        <span aria-live="polite" className="text-sm tabular-nums">
          {state.placements.length} / {slots.length} {tr("placed")}
        </span>
        {!managed && (
          <>
            <Button
              variant="ghost"
              className="ml-auto min-h-11"
              disabled={!state.previous}
              onClick={() => act({ type: "undo" })}
            >
              <Undo2 aria-hidden />
              {tr("Undo")}
            </Button>
            <Dialog>
              <DialogTrigger
                render={
                  <Button
                    variant="ghost"
                    className="min-h-11"
                    disabled={!state.placements.length}
                  />
                }
              >
                {tr("Reset all")}
              </DialogTrigger>
              <DialogContent>
                <DialogTitle>{tr("Remove all decorations?")}</DialogTitle>
                <DialogDescription>
                  {tr(
                    "This clears every ornament on your preview tree. You can undo this once.",
                  )}
                </DialogDescription>
                <DialogFooter>
                  <DialogClose
                    render={<Button variant="outline" className="min-h-11" />}
                  >
                    {tr("Cancel")}
                  </DialogClose>
                  <DialogClose
                    render={<Button className="min-h-11" />}
                    onClick={() => act({ type: "reset" })}
                  >
                    {tr("Remove all")}
                  </DialogClose>
                </DialogFooter>
              </DialogContent>
            </Dialog>
          </>
        )}
      </div>
      <p className="text-center text-sm text-muted-foreground lg:mt-3 lg:text-left">
        {managed
          ? tr("Owner decorations save automatically.")
          : tr("Refreshing clears your decorations.")}
      </p>
    </section>
  );
}

export function Instructions({
  state,
  act,
  receivedIds,
}: Props & Pick<ViewerProps, "receivedIds">) {
  const { tr } = useLanguage();

  const selected = selectedPlacement(state);
  const full = state.placements.length === slots.length;
  return (
    <div className="flex min-h-12 flex-wrap items-center justify-center gap-1 px-1 text-center text-sm font-semibold">
      {selected && state.selection?.kind === "edit" ? (
        <>
          <span role="status">{tr(ornament(selected.ornamentId).name)}</span>
          <Button
            className="min-h-11"
            disabled={isFull(state, ornament(selected.ornamentId).surface)}
            onClick={() => act({ type: "move" })}
          >
            {tr("Move")}
          </Button>
          {!(
            selected.ornamentId === "gift" && receivedIds?.includes(selected.id)
          ) && (
            <Button
              className="min-h-11"
              variant="ghost"
              onClick={() => act({ type: "remove" })}
            >
              <Trash2 aria-hidden />
              {tr("Remove")}
            </Button>
          )}
        </>
      ) : (
        <span role="status">
          {full
            ? tr("Tree full. Select a decoration to edit.")
            : typeof state.message === "string"
              ? tr(state.message)
              : tr("{name} added.").replace("{name}", tr(state.message.added)) +
                " " +
                tr(state.message.hint)}
        </span>
      )}
      {state.selection && (
        <Button
          size="icon-lg"
          variant="ghost"
          aria-label={tr("Cancel selection")}
          className="size-11"
          onClick={() => act({ type: "cancel" })}
        >
          <X aria-hidden />
        </Button>
      )}
      {selected &&
        state.selection?.kind === "edit" &&
        paintable.includes(selected.ornamentId) &&
        !receivedIds?.includes(selected.id) && (
          <div className="flex w-full justify-center">
            <Swatches
              label="Ornament color"
              colors={paints}
              selected={selected.finish?.color}
              choose={(color) => act({ type: "paint", color })}
            />
          </div>
        )}
    </div>
  );
}

export function SlotButtons({
  state,
  act,
  layer,
}: Props & {
  layer: RefObject<HTMLDivElement | null>;
}) {
  const { tr } = useLanguage();
  const occupied = new Map(state.placements.map((p) => [p.slotId, p]));
  const moving =
    state.selection?.kind === "move" ? selectedPlacement(state) : undefined;
  const start = useRef<{ x: number; y: number } | null>(null);
  return (
    <div
      ref={layer}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {slots.map(({ id, surface }, index) => {
        const placed = occupied.get(id);
        const selected = placed && state.selection?.id === placed.id;
        const active = moving
          ? !placed && surface === ornament(moving.ornamentId).surface
          : !!placed;
        const label = placed
          ? `${tr("Edit")} ${tr(ornament(placed.ornamentId).name)} ${tr("at spot")} ${index + 1}`
          : `${tr("Move to spot")} ${index + 1}`;
        return (
          <button
            key={id}
            type="button"
            disabled={!active}
            aria-label={label}
            aria-pressed={!!selected}
            className="pointer-events-auto invisible absolute top-0 left-0 grid size-8 touch-manipulation place-items-center rounded-full hover:ring-2 hover:ring-white focus-visible:ring-2 focus-visible:ring-white aria-pressed:ring-2 aria-pressed:ring-white disabled:pointer-events-none lg:size-10"
            onPointerDown={(event) => {
              start.current = event.isPrimary
                ? { x: event.clientX, y: event.clientY }
                : null;
            }}
            onPointerMove={(event) => {
              if (
                start.current &&
                Math.hypot(
                  event.clientX - start.current.x,
                  event.clientY - start.current.y,
                ) > 6
              )
                start.current = null;
            }}
            onPointerCancel={() => {
              start.current = null;
            }}
            onClick={(event) => {
              if (event.detail && !start.current) return;
              start.current = null;
              act(
                placed
                  ? { type: "select", id: placed.id }
                  : { type: "attach", slotId: id },
              );
            }}
          >
            {active && !placed && (
              <Plus
                aria-hidden
                className="size-5 rounded-full border border-gold bg-background text-foreground shadow-sm lg:size-6"
              />
            )}
          </button>
        );
      })}
    </div>
  );
}
