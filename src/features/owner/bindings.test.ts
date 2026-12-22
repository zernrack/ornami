import { afterEach, expect, it, vi } from "vitest";

afterEach(() => {
  vi.unstubAllEnvs();
  vi.resetModules();
});

it.each(["", "test-site"])(
  "keeps credentials out of Worker config values with site key %j",
  async (siteKey) => {
    vi.stubEnv("WORKERS_CI_BRANCH", "main");
    vi.stubEnv("ORNAMI_PREVIEW", undefined);
    vi.stubEnv("NEXT_PUBLIC_TURNSTILE_SITE_KEY", siteKey);
    const { default: config } = await import("../../../cloudflare.config");
    const bindings = config.worker.env;
    expect(bindings).not.toHaveProperty("DATABASE_URL");
    expect(bindings).not.toHaveProperty("DATABASE_URL_PRODUCTION");
    expect(bindings.ORNAMI_DATABASE_MODE).toMatchObject({
      value: "production",
    });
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

it("excludes the production database binding on preview branches", async () => {
  vi.stubEnv("WORKERS_CI_BRANCH", "feat/example");
  vi.stubEnv("PREVIEW_NEON_BRANCH_ID", "br-example");
  const { default: config } = await import("../../../cloudflare.config");
  expect(config.worker.env).not.toHaveProperty("DATABASE_URL_POOLED");
  expect(config.worker.env).toHaveProperty("PREVIEW_DATABASE_URL_POOLED", {
    type: "secret",
  });
  expect(config.worker.env).toHaveProperty("PREVIEW_NEON_BRANCH_ID", {
    type: "text",
    value: "br-example",
  });
});

it("defaults unclassified builds to isolated bindings", async () => {
  vi.stubEnv("WORKERS_CI_BRANCH", undefined);
  vi.stubEnv("ORNAMI_RELEASE", undefined);
  vi.stubEnv("ORNAMI_PREVIEW", undefined);
  const { default: config } = await import("../../../cloudflare.config");
  expect(config.worker.env).not.toHaveProperty("DATABASE_URL_POOLED");
  expect(config.worker.env).not.toHaveProperty("DATABASE_URL_PRODUCTION");
  expect(config.worker.env).toHaveProperty("PREVIEW_NEON_BRANCH_ID");
});
