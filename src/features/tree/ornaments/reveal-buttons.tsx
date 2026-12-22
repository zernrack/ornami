import { useLanguage } from "@/features/i18n/language";
import { useRef, type RefObject } from "react";
import type { ViewerProps } from "../viewer";

export function RevealButtons({
  layer,
  reveal,
  pause,
}: {
  layer: RefObject<HTMLDivElement | null>;
  reveal: NonNullable<ViewerProps["reveal"]>;
  pause: () => void;
}) {
  const { tr } = useLanguage();

  const start = useRef<[number, number] | null>(null);
  return (
    <div
      ref={layer}
      className="pointer-events-none absolute inset-0 overflow-hidden"
    >
      {reveal.targets.map((t) => (
        <button
          key={t.id}
          type="button"
          data-slot={"slotId" in t ? t.slotId : undefined}
          data-gift={"gift" in t ? t.gift : undefined}
          aria-label={
            (t.opened ? tr("Read again") : tr("Open")) + " " + t.label
          }
          className="pointer-events-auto invisible absolute top-0 left-0 grid size-8 touch-manipulation place-items-center rounded-full focus-visible:ring-2 focus-visible:ring-white lg:size-11"
          onPointerDown={(e) => {
            start.current = e.isPrimary ? [e.clientX, e.clientY] : null;
          }}
          onPointerMove={(e) => {
            if (
              start.current &&
              Math.hypot(
                e.clientX - start.current[0],
                e.clientY - start.current[1],
              ) > 6
            )
              start.current = null;
          }}
          onPointerCancel={() => {
            start.current = null;
          }}
          onClick={(e) => {
            if (e.detail && !start.current) return;
            start.current = null;
            pause();
            reveal.select(t.id);
          }}
        >
          <span
            aria-hidden
            className={
              "absolute top-0 right-0 grid size-4 place-items-center rounded-full text-xs " +
              (t.opened
                ? "bg-foreground text-background"
                : "bg-amber-100 text-primary shadow-[0_0_9px_3px_#ffda76]")
            }
          >
            {t.opened ? "✓" : "✦"}
          </span>
        </button>
      ))}
    </div>
  );
}
