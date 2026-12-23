import { useState } from "react";
import {
  PawPrint,
  LampCeiling,
  Mountain,
  RotateCcw,
  Sparkles,
  Cylinder,
  Check,
} from "lucide-react";
import { useLanguage } from "../i18n/language";
import {
  appearanceFor,
  companions,
  bases,
  environments,
  type Environment,
  lightStyles,
  themeFor,
  toppers,
  type Appearance,
  type Glow,
} from "../tree/themes";
import type { Summary } from "./contract";
import { petKinds, type Kind } from "../tree/pet-motion";
import { choosePets, nameLimit, shuffleName } from "../tree/pet-names";
import { field, link } from "./forms";

export interface AppearanceProps {
  themeId: string;
  setThemeId: (id: string) => void;
  glow: Glow;
  setGlow: (value: Glow) => void;
  appearance: Appearance;
  setAppearance: (value: Appearance) => void;
}
const categories = [
  ["Topper", LampCeiling],
  ["Lights", Sparkles],
  ["Backdrop", Mountain],
  ["Base", Cylinder],
  ["Pet", PawPrint],
] as const;
const settings: Record<keyof typeof environments, Environment> = environments;
const environmentLabels = Object.fromEntries(
  Object.entries(settings).map(([key, value]) => [key, value.label]),
) as Record<keyof typeof environments, string>;
const potColors = { woven: "#b72523", lagoon: "#166476", brass: "#e09835" };

function Options<T extends string>({
  choices,
  selected,
  choose,
  label,
  colors,
}: {
  choices: Record<T, string>;
  selected: T;
  choose: (key: T) => void;
  label: string;
  colors?: (key: T) => readonly string[];
}) {
  const { tr } = useLanguage();
  return (
    <div
      role="group"
      aria-label={tr(label)}
      className={`grid grid-flow-col auto-cols-fr gap-2 ${label === "Pet" ? "" : "max-[365px]:grid-flow-row max-[365px]:grid-cols-2"}`}
    >
      {(Object.keys(choices) as T[]).map((key) => (
        <button
          type="button"
          aria-pressed={key === selected}
          key={key}
          onClick={() => choose(key)}
          className="flex min-h-12 min-w-0 flex-1 flex-col items-center justify-center gap-1 rounded-2xl border border-foreground/20 bg-background px-1 py-1 text-sm leading-tight font-semibold text-balance [overflow-wrap:anywhere] hover:border-primary aria-pressed:border-primary aria-pressed:text-primary aria-pressed:ring-1 aria-pressed:ring-primary"
        >
          {colors && (
            <span className="flex h-4 items-center justify-center" aria-hidden>
              {selected === key && <Check className="mr-1 size-4" />}
              {colors(key).map((color) => (
                <span
                  key={color}
                  style={{ backgroundColor: color }}
                  className="-mx-px size-3 rounded-full border border-foreground/25"
                />
              ))}
            </span>
          )}
          <span>
            {!colors && selected === key && (
              <Check className="mr-0.5 inline size-4" aria-hidden />
            )}
            {tr(choices[key])}
          </span>
        </button>
      ))}
    </div>
  );
}

export function AppearanceEditor({
  themes,
  themeId,
  setThemeId,
  glow,
  setGlow,
  appearance,
  setAppearance,
  current,
}: AppearanceProps & { themes: Summary[]; current?: string }) {
  const { tr } = useLanguage();
  const [section, setSection] = useState<string>("Topper");
  function rename(kind: Kind, name: string) {
    setAppearance({
      ...appearance,
      petNames: { ...appearance.petNames, [kind]: name },
    });
  }
  const pets = petKinds(appearance.companion ?? "none");
  const { base, topper, environment } = appearanceFor(themeId, appearance);
  const setting = settings[environment];
  function reset() {
    setThemeId(themes[0]?.id ?? current ?? themeId);
    setGlow("gold");
    setAppearance({});
  }
  return (
    <div className="grid min-w-0 gap-2 lg:gap-3">
      <div className="flex flex-wrap items-center justify-between gap-x-2">
        <label className="flex min-w-0 flex-1 items-center gap-2 text-sm font-semibold">
          <span className="max-[370px]:sr-only">{tr("Theme")}</span>
          <select
            value={themeId}
            onChange={(e) => setThemeId(e.target.value)}
            className="min-h-11 min-w-0 flex-1 rounded-xl border border-foreground/25 bg-background px-2 text-base"
          >
            {current && !themes.some((t) => t.id === current) && (
              <option value={current}>
                {themeFor(current).name} {tr("(current)")}
              </option>
            )}
            {themes.map((t) => (
              <option key={t.id} value={t.id}>
                {t.name}
              </option>
            ))}
          </select>
        </label>
        <button type="button" className={link + " gap-1 px-1"} onClick={reset}>
          <RotateCcw size={15} aria-hidden />
          {tr("Reset style")}
        </button>
      </div>
      <div
        role="group"
        aria-label={tr("Appearance")}
        className="grid grid-cols-5 rounded-2xl border border-foreground/15 bg-background p-1"
      >
        {categories.map(([key, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setSection(key)}
            aria-pressed={section === key}
            className="flex min-h-14 flex-col items-center justify-center gap-1 rounded-xl px-1 text-xs font-semibold [overflow-wrap:anywhere] hover:bg-muted aria-pressed:bg-foreground aria-pressed:text-background"
          >
            <Icon aria-hidden size={19} />
            {tr(key)}
          </button>
        ))}
      </div>
      {section === "Topper" && (
        <Options
          choices={toppers}
          selected={topper}
          choose={(value) => setAppearance({ ...appearance, topper: value })}
          label={section}
        />
      )}
      {section === "Lights" && (
        <Options
          choices={{
            gold: lightStyles.gold.label,
            multicolor: lightStyles.multicolor.label,
            rose: lightStyles.rose.label,
            pine: lightStyles.pine.label,
          }}
          selected={glow}
          choose={setGlow}
          label={section}
          colors={(key) => lightStyles[key].colors}
        />
      )}
      {section === "Backdrop" && (
        <>
          <Options
            choices={environmentLabels}
            selected={environment}
            choose={(value) =>
              setAppearance({ ...appearance, environment: value })
            }
            label={section}
            colors={(key) =>
              settings[key].swatches ?? [
                settings[key].color ?? themeFor(themeId).glow[glow],
              ]
            }
          />
          {setting.description && (
            <p
              role="status"
              className="text-sm leading-tight text-muted-foreground"
            >
              {tr(setting.description)}
            </p>
          )}
        </>
      )}
      {section === "Pet" && (
        <>
          <Options
            choices={companions}
            selected={appearance.companion ?? "none"}
            choose={(companion) =>
              setAppearance(choosePets(appearance, companion))
            }
            label={section}
          />
          {pets.map((kind) => {
            const value = appearance.petNames?.[kind] ?? "";
            const dog = kind === "aspin";
            return (
              <div key={kind} className="flex items-end gap-2">
                <label className="min-w-0 flex-1 text-sm font-semibold">
                  {tr(dog ? "Dog name" : "Cat name")}
                  <input
                    autoComplete="off"
                    className={field}
                    maxLength={nameLimit}
                    value={value}
                    onChange={(event) =>
                      rename(
                        kind,
                        event.target.value
                          .replace(/[^\p{L}\p{M}\p{N} ’'-]/gu, "")
                          .replace(/^[^\p{L}\p{N}]+/u, ""),
                      )
                    }
                    onBlur={() => {
                      if (value !== value.trim() || !value)
                        rename(kind, value.trim() || shuffleName(kind));
                    }}
                  />
                </label>
                <button
                  type="button"
                  className={link}
                  aria-label={tr(dog ? "Shuffle dog name" : "Shuffle cat name")}
                  onClick={() => rename(kind, shuffleName(kind, value))}
                >
                  {tr("Shuffle")}
                </button>
              </div>
            );
          })}
          <p className="text-sm leading-tight text-muted-foreground">
            {pets.length
              ? tr("Visitors can see your pets’ names.")
              : tr(
                  "Aspin and Puspin are affectionate names for local Filipino dogs and cats.",
                )}
          </p>
        </>
      )}
      {section === "Base" && (
        <Options
          choices={bases}
          selected={base}
          choose={(value) => setAppearance({ ...appearance, base: value })}
          label={section}
          colors={(key) => [potColors[key]]}
        />
      )}
    </div>
  );
}
