import type { ManagedTree } from "../owner/contract";
export type Received = ManagedTree["received"][number];

export function greetingState(row: Received, serverNow: number) {
  if (!(serverNow >= Date.parse(row.revealAt))) return "Sealed";
  return row.openedAt ? "Opened" : "Available";
}

export function countdown(ms: number) {
  const seconds = Math.max(0, Math.ceil(ms / 1000));
  const days = Math.floor(seconds / 86400);
  const clock = [
    Math.floor(seconds / 3600) % 24,
    Math.floor(seconds / 60) % 60,
    seconds % 60,
  ]
    .map((n) => String(n).padStart(2, "0"))
    .join(":");
  return (days ? days + (days === 1 ? " day " : " days ") : "") + clock;
}
export const manila = new Intl.DateTimeFormat("en-PH", {
  day: "numeric",
  month: "long",
  year: "numeric",
  hour: "numeric",
  minute: "2-digit",
  timeZone: "Asia/Manila",
  hour12: true,
});
