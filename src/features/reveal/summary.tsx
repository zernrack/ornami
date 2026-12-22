import { RevealTime, useLanguage } from "@/features/i18n/language";
import { useEffect, useEffectEvent, useState } from "react";
import { LockKeyhole, MailOpen } from "lucide-react";
import type { ManagedTree } from "../owner/contract";
import { small } from "../owner/forms";
import { countdown } from "./status";

// Count down elapsed monotonic time. At zero, only a new server response
// can change eligibility, including after sleep or a browser clock change.
export function RevealSummary({
  tree,
  refresh,
  failed,
}: {
  tree: ManagedTree;
  refresh: () => boolean;
  failed: boolean;
}) {
  const { tr, locale, count: quantity } = useLanguage();

  const { received, serverNow } = tree;
  const gifts = received.filter((r) => r.kind === "gift").length;
  const target = Date.parse(tree.revealAt);
  const next = Math.min(
    ...[target, ...received.map((r) => Date.parse(r.revealAt))].filter(
      (t) => t > serverNow,
    ),
  );
  const [remaining, setRemaining] = useState(next - serverNow);
  const recheck = useEffectEvent(refresh);
  useEffect(() => {
    const start = performance.now();
    let pending = false;
    function update() {
      if (document.hidden) return;
      const left = next - serverNow - (performance.now() - start);
      if (Number.isFinite(left)) setRemaining(left);
      if ((pending || left <= 0) && !recheck()) pending = true;
      else if (pending || left <= 0) {
        pending = false;
        clearInterval(timer);
      }
    }
    function resume() {
      if (document.hidden) return;
      pending = true;
      update();
    }
    const timer = setInterval(() => {
      if (pending || Number.isFinite(next)) update();
    }, 1000);
    document.addEventListener("visibilitychange", resume);
    return () => {
      clearInterval(timer);
      document.removeEventListener("visibilitychange", resume);
    };
  }, [serverNow, next]);
  const unopened = received.filter((r) => !r.openedAt).length;
  return (
    <section className="mt-3 grid gap-1" aria-label={tr("Christmas greetings")}>
      {Number.isFinite(next) ? (
        <>
          <p className="inline-flex items-center justify-center gap-2 text-lg font-semibold text-primary tabular-nums lg:justify-start">
            <LockKeyhole size={17} aria-hidden />
            {remaining > 0 ? (
              countdown(remaining, locale)
            ) : failed ? (
              <button onClick={refresh} className="min-h-11 underline">
                {tr("Check again")}
              </button>
            ) : (
              tr("Checking availability…")
            )}
          </p>
          <p className={small}>
            {target > serverNow ? tr("Opens") : tr("Next opening")}{" "}
            <RevealTime at={next} />
          </p>
        </>
      ) : (
        <p className="inline-flex items-center justify-center gap-2 font-heading text-2xl italic text-primary lg:justify-start">
          <MailOpen size={21} aria-hidden />
          Maligayang Pasko!
        </p>
      )}
      <p className="text-sm font-semibold">
        {quantity(received.length - gifts, "ornament")} ·{" "}
        {quantity(gifts, "gift")} · {unopened} {tr("unopened")}
      </p>
    </section>
  );
}
