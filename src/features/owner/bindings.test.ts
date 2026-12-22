import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.each(["", "test-site"])(
  "keeps credentials out of Worker config values with site key %j",
  async (siteKey) => {
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", siteKey);
    const { default: config } = await import("../../../cloudflare.config");
    const bindings = config.worker.env;
    expect(bindings).not.toHaveProperty("DATABASE_URL");
    for (const name of [
      "DATABASE_URL_POOLED",
      "RESEND_API_KEY",
      "RESEND_FROM_EMAIL",
    ]) {
      expect(bindings).toHaveProperty(name, { type: "secret" });
    }
    if (siteKey) {
      expect(bindings.TURNSTILE_SECRET_KEY).toEqual({ type: "secret" });
      expect(bindings.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toEqual({
        type: "text",
        value: siteKey,
      });
    } else {
      expect(bindings).not.toHaveProperty("TURNSTILE_SECRET_KEY");
      expect(bindings).not.toHaveProperty("NEXT_PUBLIC_TURNSTILE_SITE_KEY");
    }
  },
);
