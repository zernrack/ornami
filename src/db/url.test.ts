import { expect, it, vi } from "vitest";
import { database } from "./client";
import { postgresUrl } from "./url";

vi.mock("server-only", () => ({}));

it("validates only the requested database context and redacts invalid input", () => {
  expect(() => database({})).toThrow("Missing DATABASE_URL_POOLED");
  expect(() => postgresUrl("DATABASE_URL")).toThrow("Missing DATABASE_URL");
  expect(() =>
    postgresUrl("DATABASE_URL", "https://example.invalid/private"),
  ).toThrow(/^Invalid PostgreSQL URL for DATABASE_URL$/);
  const direct = "postgresql://test@ep-local.example.neon.tech/test";
  const pooled = direct.replace("ep-local", "ep-local-pooler");
  expect(() => database({ DATABASE_URL_POOLED: direct })).toThrow(
    "Wrong Neon endpoint",
  );
  expect(() => postgresUrl("DATABASE_URL", pooled)).toThrow(
    "Wrong Neon endpoint",
  );
  expect(postgresUrl("DATABASE_URL", direct)).toBe(direct);
});

it("initializes Neon lazily and routes runtime SQL over HTTP through the pooled host", async () => {
  const fetcher = vi
    .fn()
    .mockResolvedValue(Response.json({ fields: [], rows: [], rowCount: 0 }));
  vi.stubGlobal("fetch", fetcher);
  try {
    const db = database({
      DATABASE_URL_POOLED:
        "postgresql://test@ep-local-pooler.example.neon.tech/test",
    });
    expect(fetcher).not.toHaveBeenCalled();
    await db.execute("select 1");
    expect(String(fetcher.mock.calls[0][0])).toMatch(/^https:/);
    expect(JSON.stringify(fetcher.mock.calls[0][1].headers)).toContain(
      "ep-local-pooler",
    );
  } finally {
    vi.unstubAllGlobals();
  }
});

it("requires the dedicated direct production URL and rejects mixed preview bindings", async () => {
  const { productionUrl } = await import("../../scripts/admin");
  const { runtimeDatabase } = await import("./runtime");
  const direct = "postgresql://test@ep-sample.example.neon.tech/test";
  const pooled = direct.replace("ep-sample", "ep-sample-pooler");
  try {
    vi.stubEnv("ORNAMI_DB_TARGET", "production");
    vi.stubEnv("DATABASE_URL", direct);
    vi.stubEnv("DATABASE_URL_PRODUCTION", undefined);
    expect(() => productionUrl()).toThrow("Missing DATABASE_URL_PRODUCTION");
    vi.stubEnv("DATABASE_URL_PRODUCTION", pooled);
    expect(() => productionUrl()).toThrow("Wrong Neon endpoint");
    vi.stubEnv("DATABASE_URL_PRODUCTION", direct);
    expect(productionUrl()).toBe(direct);
    await expect(
      runtimeDatabase({
        ORNAMI_DATABASE_MODE: "preview",
        DATABASE_URL_POOLED: pooled,
      }),
    ).rejects.toThrow("Database mode mismatch");
    for (const PREVIEW_NEON_BRANCH_ID of ["", "br-demo", undefined])
      await expect(
        runtimeDatabase({
          DATABASE_URL_POOLED: pooled,
          PREVIEW_DATABASE_URL_POOLED: pooled,
          PREVIEW_NEON_BRANCH_ID,
        }),
      ).rejects.toThrow("Preview database unavailable");
  } finally {
    vi.unstubAllEnvs();
  }
});
