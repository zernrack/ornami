"use client";
import {
  createContext,
  useContext,
  useEffect,
  useMemo,
  useState,
  type ReactNode,
} from "react";
import { SoundToggle } from "../sound/sound-toggle";
import { Languages } from "lucide-react";
import { labels, preference, revealTime, type Locale } from "./locale";
const Context = createContext(labels("en"));
export function useLanguage() {
  return useContext(Context);
}
export function Text({ copy }: { copy: string }) {
  return useLanguage().tr(copy);
}
const guide = [
  ["Parol", "A star lantern that lights Filipino homes at Christmas."],
  ["Aginaldo", "A Christmas gift, often money tucked into a small envelope."],
  ["Capiz", "Translucent shells that give lanterns a pearly glow."],
  [
    "Bibingka",
    "Rice cake baked in banana leaves, often enjoyed after Simbang Gabi.",
  ],
  ["Puto bumbong", "Purple rice steamed in bamboo and topped with coconut."],
  ["Simbang Gabi", "A series of nine Masses leading up to Christmas."],
];
function initial() {
  const saved = document.cookie.match(
    /(?:^|; )ornami-lang=(en|fil)(?:;|$)/,
  )?.[1];
  return preference(saved, navigator.languages?.[0] ?? navigator.language);
}
export function Language({ children }: { children: ReactNode }) {
  const [locale, set] = useState<Locale>("en");
  const value = useMemo(() => labels(locale), [locale]);
  useEffect(() => {
    const sync = () => set(initial());
    sync();
    window.addEventListener("pageshow", sync);
    return () => window.removeEventListener("pageshow", sync);
  }, []);
  useEffect(() => {
    document.documentElement.lang = locale;
  }, [locale]);
  return (
    <Context.Provider value={value}>
      <div className="mx-auto flex max-w-7xl flex-wrap items-start justify-between gap-x-1 px-4 [overflow-wrap:anywhere] text-sm sm:px-10">
        <details className="min-w-0 flex-[1_1_7rem]">
          <summary className="cursor-pointer py-3 font-medium text-primary underline-offset-4 hover:underline">
            {value.tr("Filipino Christmas traditions")}
          </summary>
          <dl className="grid gap-3 pb-5 sm:grid-cols-2 lg:grid-cols-3">
            {guide.map(([name, desc]) => (
              <div key={name}>
                <dt className="font-heading text-xl">{name}</dt>
                <dd>{value.tr(desc)}</dd>
              </div>
            ))}
          </dl>
        </details>
        <SoundToggle label={value.tr("Sound effects")} />
        <label className="flex items-center gap-1">
          <Languages size={16} aria-hidden />
          <select
            className="min-h-11 text-base font-semibold"
            aria-label="Language / Wika"
            value={locale}
            onChange={(e) => {
              const next = preference(e.target.value);
              document.cookie =
                "ornami-lang=" +
                next +
                "; Path=/; Max-Age=31536000; SameSite=Lax" +
                (location.protocol === "https:" ? "; Secure" : "");
              set(next);
            }}
          >
            <option value="en" lang="en">
              English
            </option>
            <option value="fil" lang="fil">
              Filipino
            </option>
          </select>
        </label>
      </div>
      {children}
    </Context.Provider>
  );
}
export function RevealTime({ at }: { at: number }) {
  const { tag, tr } = useLanguage();
  if (!Number.isFinite(at)) return null;
  return (
    <time dateTime={new Date(at).toISOString()}>
      {revealTime(at, tag, "Asia/Manila")} · {tr("Manila time")}
      <br />
      {tr("Your time")} · {revealTime(at, tag)}
    </time>
  );
}
