import { Swatches } from "../tree/ornaments/swatches";
import { useLanguage } from "../i18n/language";
import { Artwork } from "../tree/ornaments/artwork";
import type { Ornament } from "../tree/ornaments/catalog";
import {
  paints,
  trims,
  patterns,
  type Finish,
  type Palette,
} from "../tree/ornaments/finish";
import { ChevronDown } from "lucide-react";

export function Personalize({
  item,
  wrap,
  value,
  change,
}: {
  item: Ornament;
  wrap?: Palette;
  value: Finish;
  change: (next: Finish) => void;
}) {
  const { tr } = useLanguage();
  const gift = item.id === "gift";
  return (
    <details className="group rounded-2xl border border-foreground/20 bg-background/90 p-3">
      <summary className="flex min-h-11 cursor-pointer list-none items-center gap-3 rounded-lg font-semibold focus-visible:outline-primary">
        <Artwork item={item} wrap={wrap} finish={value} />
        <span className="flex-1">
          {tr(gift ? "Personalize wrapping" : "Personalize ornament")}{" "}
          <small className="block font-normal text-muted-foreground">
            {tr("Optional")}
          </small>
        </span>
        <ChevronDown aria-hidden className="group-open:rotate-180" />
      </summary>
      <div className="mt-2 grid gap-2 border-t pt-3">
        <Swatches
          label={gift ? "Wrapping color" : "Ornament color"}
          colors={paints}
          selected={value.color}
          choose={(color) => change({ ...value, color })}
        />
        <Swatches
          label={gift ? "Ribbon color" : "Accent color"}
          colors={trims}
          selected={value.trim}
          choose={(trim) => change({ ...value, trim })}
        />
        {gift && (
          <fieldset className="min-w-0">
            <legend className="mb-1 text-sm font-semibold">
              {tr("Pattern")}
            </legend>
            <div className="grid grid-cols-3 gap-1">
              {[undefined, ...patterns].map((pattern) => (
                <button
                  key={pattern ?? "plain"}
                  type="button"
                  aria-pressed={value.pattern === pattern}
                  className="min-h-11 capitalize rounded-xl border text-xs font-semibold [overflow-wrap:anywhere] aria-pressed:bg-foreground aria-pressed:text-background"
                  onClick={() => change({ ...value, pattern })}
                >
                  {tr(pattern ?? "Plain")}
                </button>
              ))}
            </div>
          </fieldset>
        )}
      </div>
    </details>
  );
}
