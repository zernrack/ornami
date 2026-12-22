import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { it, expect, vi } from "vitest";
import { limits } from "@/db/schema";
import { allow, cleanup } from "./limits";
import { resend, enroll } from "../owner/mail";
import { sql } from "drizzle-orm";
vi.mock("server-only", () => ({}));
it("coordinates independent clients, expiry, cleanup and recovery reserves", async () => {
  const client = new PGlite("memory://");
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "./drizzle" });
    const shared = "synthetic@example.org";
    const checks = await Promise.all(
      Array.from({ length: 10 }, () =>
        allow(drizzle(client), "delivery", shared),
      ),
    );
    expect(checks.filter(Boolean)).toHaveLength(5);
    expect(JSON.stringify(await db.select().from(limits))).not.toContain(
      shared,
    );
    await db.update(limits).set({ until: new Date(0) });
    expect(await allow(db, "delivery", shared)).toBe(true);
    await db.update(limits).set({ until: new Date(0) });
    await cleanup(db);
    expect(await db.select().from(limits)).toHaveLength(0);
    for (const scope of ["verifyDay", "day", "month"] as const) {
      await db.insert(limits).values({
        key: "development:" + scope,
        hits: scope === "verifyDay" ? 60 : scope === "day" ? 80 : 2500,
        until: new Date(Date.now() + 500000),
      });
      expect(await allow(db, scope)).toBe(false);
      const send = vi.fn();
      expect(await enroll(db, sql`false`, shared, send)).toBe(false);
      expect(send).not.toHaveBeenCalled();
      if (scope === "verifyDay") expect(await allow(db, "month")).toBe(true);
      await db.delete(limits);
    }
  } finally {
    await client.close();
  }
}, 30000);
it("uses stable provider idempotency keys and never retries a throttled send", async () => {
  const fetcher = vi.fn<(url: string, init: RequestInit) => Promise<Response>>(
    async () => new Response(null, { status: 429 }),
  );
  vi.stubGlobal("fetch", fetcher);
  try {
    const origin = "https://test.example";
    const send = resend(
      {
        NEXT_PUBLIC_APP_URL: origin,
        RESEND_API_KEY: "mock",
        RESEND_FROM_EMAIL: "test@example.org",
      },
      origin,
    );
    for (let i = 0; i < 2; i++)
      expect(await send("test@example.org", "verify", "synthetic")).toBe(false);
    expect(fetcher).toHaveBeenCalledTimes(2);
    const keys = fetcher.mock.calls.map(([, options]) =>
      new Headers(options.headers).get("Idempotency-Key"),
    );
    expect(keys[0]).toMatch(/^[a-f0-9]{64}$/);
    expect(keys[0]).toBe(keys[1]);
  } finally {
    vi.unstubAllGlobals();
  }
});
