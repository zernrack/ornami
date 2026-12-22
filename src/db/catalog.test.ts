import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, it, vi } from "vitest";
import { themes, ornaments } from "./schema";
import { catalogInsert, themeRows, ornamentRows } from "../../scripts/catalog";
import { manage } from "../features/owner/service";
import { visit } from "../features/guest/service";
vi.mock("server-only", () => ({}));

it("pins the target, fills gaps once and preserves retired designs and owner data", async () => {
  const client = new PGlite("memory://");
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "./drizzle" });
    await client.exec("set neon.branch_id = 'br-isolated'");
    const [{ name }] = (
      await client.query<{ name: string }>("select current_database() as name")
    ).rows;
    const home = async () =>
      (await manage(db, { action: "home" }, new Map(), async () => false)).body;
    expect(await home()).toMatchObject({ themes: [] });
    await db.execute(catalogInsert("br-other", name));
    await db.execute(catalogInsert("br-isolated", "another"));
    expect(await db.select().from(themes)).toHaveLength(0);
    expect(await db.select().from(ornaments)).toHaveLength(0);
    const apply = () => db.execute(catalogInsert("br-isolated", name));
    await client.exec(
      "alter table ornament_catalog add constraint simulate_failure check (false)",
    );
    await expect(apply()).rejects.toThrow();
    expect(await db.select().from(themes)).toHaveLength(0);
    await client.exec(
      "alter table ornament_catalog drop constraint simulate_failure",
    );
    await apply();
    expect((await home()).themes?.map((t) => t.id)).toEqual(
      themeRows.map((t) => t.id),
    );
    expect((await home()).available?.sort()).toEqual(
      ornamentRows.map((o) => o.id).sort(),
    );
    const { body, cookie } = await manage(
      db,
      {
        action: "create",
        name: "Isolated",
        themeId: themeRows[0].id,
        glow: "gold",
      },
      new Map(),
      async () => false,
    );
    const { sessions } = await import("../features/owner/security");
    const owner = await sessions(cookie!);
    const treeId = body.treeId!;
    const invite = await manage(
      db,
      { action: "invite", treeId, enabled: true },
      owner,
      async () => false,
    );
    await apply();
    expect(
      (await manage(db, { action: "open", treeId }, owner, async () => false))
        .body.tree?.name,
    ).toBe("Isolated");
    const designs = async () =>
      (await visit(db, invite.body.inviteCode!, "visitor"))?.available;
    expect((await designs())?.sort()).toEqual(
      ornamentRows.map((o) => o.id).sort(),
    );
    await db.update(themes).set({ available: false, name: "Retired" });
    await db.update(ornaments).set({ available: false, name: "Legacy" });
    await apply();
    expect(await home()).toMatchObject({ themes: [] });
    expect(await designs()).toEqual([]);
    expect(
      (await db.select().from(themes)).every((t) => t.name === "Retired"),
    ).toBe(true);
    expect(
      (await db.select().from(ornaments)).every((o) => o.name === "Legacy"),
    ).toBe(true);
  } finally {
    await client.close();
  }
}, 30000);
