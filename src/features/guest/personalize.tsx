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

function Swatches<T extends string>({
  label,
  colors,
  selected,
  choose,
}: {
  label: string;
  colors: Record<T, string>;
  selected?: T;
  choose: (value: T | undefined) => void;
}) {
  const { tr } = useLanguage();
  return (
    <fieldset className="min-w-0">
      <legend className="text-sm font-semibold">
        {tr(label)}
        {selected && (
          <span className="ml-2 font-normal text-muted-foreground capitalize">
            {tr(selected)}
          </span>
        )}
      </legend>
      <div className="flex flex-wrap">
        {(["", ...Object.keys(colors)] as (T | "")[]).map((key) => (
          <button
            type="button"
            key={key}
            title={tr(key || "Original")}
            aria-label={tr(key || "Original")}
            aria-pressed={(selected ?? "") === key}
            onClick={() => choose(key || undefined)}
            className="grid min-h-11 min-w-11 place-items-center rounded-full text-xs font-semibold focus-visible:outline-primary [&[aria-pressed=true]>span]:ring-2 [&[aria-pressed=true]>span]:ring-foreground [&[aria-pressed=true]>span]:ring-offset-2"
          >
            {key ? (
              <span
                className="size-7 rounded-full border border-foreground/20"
                style={{ backgroundColor: colors[key] }}
              />
            ) : (
              <span className="rounded-full border px-2 py-1">
                {tr("Original")}
              </span>
            )}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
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
