import { afterEach, expect, it, vi } from "vitest";
import config from "../../../cloudflare.config";
import {
  workerTarget,
  checkout,
  deploymentArgs,
} from "../../../scripts/worker-target";

vi.mock("../../../scripts/worker-target", async (importOriginal) => ({
  ...(await importOriginal<typeof import("../../../scripts/worker-target")>()),
  checkout: vi.fn(() => "main"),
}));
const production = {
  WORKERS_CI_BRANCH: "main",
  NEXT_PUBLIC_APP_URL: "https://tree.example",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "public-key",
  NEXT_PUBLIC_SUPPORT_EMAIL: "help@example.com",
  VINEXT_KV_PRODUCTION_ID: "a".repeat(32),
};
const preview = {
  ...production,
  WORKERS_CI_BRANCH: "feat/test",
  VINEXT_KV_PREVIEW_ID: "b".repeat(32),
  PREVIEW_NEON_BRANCH_ID: "br-demo",
  NEXT_PUBLIC_APP_URL: "https://test.example",
};
const build = { mode: "production", isPreview: false };
function generate(env: Record<string, string>, isPreview = false) {
  for (const key of [
    "ORNAMI_RELEASE",
    "ORNAMI_PREVIEW",
    "CLOUDFLARE_PREVIEW_BUILD",
    "WORKERS_CI",
    "WORKERS_CI_BRANCH",
  ])
    vi.stubEnv(key, undefined);
  for (const [key, value] of Object.entries(env)) vi.stubEnv(key, value);
  return config({ ...build, isPreview }).worker;
}
afterEach(() => {
  vi.unstubAllEnvs();
  vi.restoreAllMocks();
});
it.each([production, preview])(
  "renders explicit KV, public text and secret declarations for $WORKERS_CI_BRANCH",
  (env) => {
    const live = env.WORKERS_CI_BRANCH === "main";
    const worker = generate({
      ...env,
      RESEND_API_KEY: "private-marker",
      DATABASE_URL: "private-marker",
      DATABASE_URL_PRODUCTION: "private-marker",
    });
    const bindings = worker.env;
    expect(JSON.stringify(worker)).not.toContain("private-marker");
    expect(bindings).not.toHaveProperty("DATABASE_URL");
    expect(bindings).not.toHaveProperty("DATABASE_URL_PRODUCTION");
    expect(bindings).not.toHaveProperty("NEXT_PUBLIC_SUPPORT_EMAIL");
    expect(bindings.ORNAMI_DATABASE_MODE.value).toBe(
      live ? "production" : "preview",
    );
    expect(bindings.VINEXT_KV_CACHE).toMatchObject({
      type: "kv",
      id: live
        ? production.VINEXT_KV_PRODUCTION_ID
        : preview.VINEXT_KV_PREVIEW_ID,
    });
    expect(bindings.NEXT_PUBLIC_APP_URL.value).toBe(env.NEXT_PUBLIC_APP_URL);
    expect(bindings.NEXT_PUBLIC_TURNSTILE_SITE_KEY).toMatchObject({
      value: env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
    });
    for (const key of [
      "RESEND_API_KEY",
      "RESEND_FROM_EMAIL",
      "TURNSTILE_SECRET_KEY",
      live ? "DATABASE_URL_POOLED" : "PREVIEW_DATABASE_URL_POOLED",
    ])
      expect(bindings).toHaveProperty(key, { type: "secret" });
    expect(bindings).not.toHaveProperty(
      live ? "PREVIEW_DATABASE_URL_POOLED" : "DATABASE_URL_POOLED",
    );
    if (!live)
      expect(bindings).toHaveProperty(
        "PREVIEW_NEON_BRANCH_ID.value",
        "br-demo",
      );
  },
);
it("keeps native Previews on the named Worker and prevents production uploads for ordinary preview builds", () => {
  const main = {
    ...preview,
    WORKERS_CI_BRANCH: "main",
    ORNAMI_RELEASE: "production",
  };
  const native = generate(main, true);
  expect(native.name).toBe("ornami");
  expect(native.env.ORNAMI_DATABASE_MODE.value).toBe("preview");
  expect(generate({ ...main, ORNAMI_PREVIEW: "1" }).name).toBe(
    "ornami-preview",
  );
  expect(generate({ ...preview, ORNAMI_RELEASE: "production" }).name).toBe(
    "ornami-preview",
  );
  expect(
    workerTarget(main, { ...build, mode: "preview" }, "main").production,
  ).toBe(false);
});
it("requires main for a manual production build and rejects conflicting checkout information", () => {
  const manual = {
    ...production,
    WORKERS_CI_BRANCH: "",
    ORNAMI_RELEASE: "production",
  };
  expect(workerTarget(manual, build, "main").production).toBe(true);
  expect(() => workerTarget(manual, build, "")).toThrow(/main/);
  vi.mocked(checkout).mockReturnValueOnce("feat/test");
  expect(() => generate(production)).toThrow(/main/);
});
it("keeps unclassified local Vite builds off all remote KV and production bindings", () => {
  const local = generate({});
  expect(local.env.VINEXT_KV_CACHE.id).toBeUndefined();
  expect(local.env).not.toHaveProperty("DATABASE_URL_POOLED");
  expect(local.env.ORNAMI_DATABASE_MODE.value).toBe("preview");
});
it.each([
  "NEXT_PUBLIC_APP_URL",
  "NEXT_PUBLIC_TURNSTILE_SITE_KEY",
  "NEXT_PUBLIC_SUPPORT_EMAIL",
  "VINEXT_KV_PRODUCTION_ID",
])("fails closed without %s", (key) => {
  expect(() => workerTarget({ ...production, [key]: " " }, build)).toThrow(key);
});
it.each([
  "PREVIEW_NEON_BRANCH_ID",
  "VINEXT_KV_PREVIEW_ID",
  "VINEXT_KV_PRODUCTION_ID",
])("requires preview isolation input %s", (key) => {
  expect(() => workerTarget({ ...preview, [key]: undefined }, build)).toThrow(
    key,
  );
});
it.each([
  "http://tree.example",
  "https://user@tree.example",
  "https://tree.example/path",
  "bogus",
  "https://localhost",
])("rejects unsafe deployed origin %s", (origin) => {
  expect(() =>
    workerTarget({ ...production, NEXT_PUBLIC_APP_URL: origin }, build),
  ).toThrow("NEXT_PUBLIC_APP_URL");
});
it("rejects invalid IDs, shared namespaces, dummy widget keys and malformed support addresses", () => {
  for (const bad of [
    { VINEXT_KV_PREVIEW_ID: "bad" },
    { VINEXT_KV_PREVIEW_ID: "A".repeat(32) },
    { PREVIEW_NEON_BRANCH_ID: "bad" },
    { NEXT_PUBLIC_TURNSTILE_SITE_KEY: "1x00000000000000000000AA" },
    { NEXT_PUBLIC_SUPPORT_EMAIL: "bad" },
  ]) {
    expect(() => workerTarget({ ...preview, ...bad }, build)).toThrow();
  }
});

it("permits local dev without remote resources and keeps unidentified CI isolated", () => {
  expect(
    workerTarget({}, { mode: "development", isPreview: false }, "main").kv,
  ).toBeUndefined();
  expect(
    workerTarget(
      {
        ...preview,
        WORKERS_CI_BRANCH: undefined,
        WORKERS_CI: "1",
        ORNAMI_RELEASE: "production",
      },
      build,
      "main",
    ).production,
  ).toBe(false);
  expect(
    workerTarget(
      {
        ...preview,
        WORKERS_CI_BRANCH: "main",
        CLOUDFLARE_PREVIEW_BUILD: "true",
      },
      build,
      "main",
    ).production,
  ).toBe(false);
});

it("accepts the dashboard command without an action on a validated main build", () => {
  const env = { ...production, WORKERS_CI: "1" };
  expect(deploymentArgs([], env, "")).toEqual(["deploy"]);
  expect(() => deploymentArgs([], env, "feat/other")).toThrow(/main/);
  expect(() =>
    deploymentArgs([], { ...env, NEXT_PUBLIC_APP_URL: "" }, ""),
  ).toThrow("NEXT_PUBLIC_APP_URL");
});

it("routes non-main and forced preview CI builds through the native Preview command", () => {
  const env = { ...preview, WORKERS_CI: "1", ORNAMI_RELEASE: "production" };
  expect(deploymentArgs([], env, "feat/test")).toEqual(["previews", "deploy"]);
  expect(() => deploymentArgs(["release"], env, "feat/test")).toThrow(
    /Release refused/,
  );
  const main = { ...env, WORKERS_CI_BRANCH: "main" };
  for (const flag of [
    { ORNAMI_PREVIEW: "1" },
    { CLOUDFLARE_PREVIEW_BUILD: "true" },
  ])
    expect(deploymentArgs([], { ...main, ...flag }, "main")).toEqual([
      "previews",
      "deploy",
    ]);
  expect(deploymentArgs(["preview"], main, "main")).toEqual([
    "previews",
    "deploy",
  ]);
});

it("keeps manual release explicit and rejects incomplete CI context and extra flags", () => {
  const manual = {
    ...production,
    WORKERS_CI_BRANCH: undefined,
    ORNAMI_RELEASE: "production",
  };
  expect(deploymentArgs(["release"], manual, "main")).toEqual(["deploy"]);
  for (const env of [manual, production, { ...manual, WORKERS_CI: "1" }])
    expect(() => deploymentArgs([], env, "main")).toThrow(/manual release/);
  for (const args of [
    ["release", "--skip-build"],
    ["--force"],
    ["preview", "release"],
  ])
    expect(() =>
      deploymentArgs(args, { ...production, WORKERS_CI: "1" }, "main"),
    ).toThrow();
});

it.each([production, preview])(
  "accepts one root slash and preserves the exact binding on $WORKERS_CI_BRANCH",
  (env) => {
    const origin = env.NEXT_PUBLIC_APP_URL + "/";
    const settings = { ...env, NEXT_PUBLIC_APP_URL: origin };
    expect(generate(settings).env.NEXT_PUBLIC_APP_URL.value).toBe(origin);
    for (const suffix of ["/", "?query=1", "#fragment", "path", "../"]) {
      expect(() =>
        workerTarget(
          { ...settings, NEXT_PUBLIC_APP_URL: origin + suffix },
          build,
        ),
      ).toThrow("NEXT_PUBLIC_APP_URL");
    }
  },
);
