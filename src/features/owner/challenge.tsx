import { useEffect, useRef } from "react";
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
  if (!siteKey) return null;
  return (
    <>
      <div ref={ref} />
      <Script
        src="https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit"
        onReady={() => {
          if (ref.current && !widget.current)
            widget.current = api()?.render(ref.current, {
              sitekey: siteKey,
              size: "flexible",
              callback: onToken,
              "expired-callback": () => onToken(""),
              "error-callback": () => onToken(""),
            });
        }}
      />
    </>
  );
}
