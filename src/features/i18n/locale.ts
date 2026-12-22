import { filipino } from "./messages";
export type Locale = "en" | "fil";
export function preference(saved?: string, browser = ""): Locale {
  if (saved === "en" || saved === "fil") return saved;
  return /^(fil|tl)(-|$)/i.test(browser) ? "fil" : "en";
}
export function translate(locale: Locale, copy: string) {
  return locale === "fil" && Object.hasOwn(filipino, copy)
    ? filipino[copy]
    : copy;
}
export function labels(locale: Locale) {
  const tr = (copy: string) => translate(locale, copy);
  const tag = locale === "fil" ? "fil-PH" : "en-PH";
  const numbers = new Intl.NumberFormat(tag);
  const count = (n: number, unit: string) =>
    numbers.format(n) +
    " " +
    tr(unit) +
    (locale === "en" && n !== 1 ? "s" : "");
  return { locale, tag, tr, count };
}
export function revealTime(at: number, tag: string, timeZone?: string) {
  return new Intl.DateTimeFormat(tag, {
    year: "numeric",
    month: "long",
    day: "numeric",
    hour: "numeric",
    minute: "2-digit",
    hour12: true,
    timeZone,
    timeZoneName: timeZone ? undefined : "short",
  }).format(at);
}
