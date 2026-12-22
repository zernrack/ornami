import { useEffect, useRef, useState } from "react";
import { useLanguage } from "../i18n/language";
import Script from "next/script";
type Widget = {
  render: (node: HTMLElement, options: Record<string, unknown>) => string;
  remove: (id: string) => void;
};
export function Challenge({
  siteKey,
  onToken,
}: {
  siteKey?: string;
  onToken: (value: string) => void;
}) {
  const { tr } = useLanguage();
  const [error, setError] = useState("");
  const ref = useRef<HTMLDivElement>(null);
  const widget = useRef<string>(undefined);
  const api = () => (window as Window & { turnstile?: Widget }).turnstile;
  useEffect(
    () => () => {
      if (widget.current) api()?.remove(widget.current);
      widget.current = undefined;
    },
    [],
  );
  function failed(code?: string) {
    onToken("");
    setError(
      code === "110200"
        ? "Security checks aren’t enabled for this address. Open Ornami on its approved site to continue."
        : "The security check couldn’t load. Check your connection and reload the page.",
    );
  }
  if (!siteKey) return null;
  return (
    <>
      <div ref={ref} />
      {error && (
        <p role="alert" className="text-sm font-semibold text-primary">
          {tr(error)}
        </p>
      )}
      <Script
        onError={() => failed()}
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => {
          if (ref.current && !widget.current)
            widget.current = api()?.render(ref.current, {
              sitekey: siteKey,
              size: "flexible",
              callback: (value: string) => {
                setError("");
                onToken(value);
              },
              "expired-callback": () => onToken(""),
              "error-callback": failed,
            });
        }}
      />
    </>
  );
}
