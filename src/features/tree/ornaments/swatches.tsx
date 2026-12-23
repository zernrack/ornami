import { useLanguage } from "@/features/i18n/language";

export function Swatches<T extends string>({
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
