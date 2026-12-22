import { readFileSync } from "node:fs";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { expect, it } from "vitest";
import { seedCatalog } from "../../scripts/catalog";
import { greetings, placements, trees } from "./schema";

it("reports only daily and retained counts, excluding legacy decorations and private data", async () => {
  const client = new PGlite("memory://");
  try {
    const db = drizzle(client);
    await migrate(db, { migrationsFolder: "./drizzle" });
    await seedCatalog(db);
    const query = readFileSync("scripts/analytics.sql", "utf8");
    const report = async () => (await client.query(query)).rows;
    const empty = await report();
    expect(empty).toHaveLength(31);
    expect(empty[0]).toMatchObject({ greetings: 0, trees_created: 0 });
    const [{ midnight }] = (
      await client.query<{ midnight: Date }>(
        "select date_trunc('day', now() at time zone 'Asia/Manila') at time zone 'Asia/Manila' as midnight",
      )
    ).rows;
    const yesterday = new Date(midnight.getTime() - 1);
    const [{ id: treeId }] = await db
      .insert(trees)
      .values({
        name: "Private fixture",
        themeId: "pasko-v1",
        season: 2000,
        config: { profile: "pasko-v1", slotIds: ["pasko-v1-0-0"] },
        createdAt: yesterday,
      })
      .returning({ id: trees.id });
    const entries = await db
      .insert(placements)
      .values([
        { treeId, ornamentId: "bell", slotId: "pasko-v1-0-0" },
        { treeId, ornamentId: "gift", slotId: "ground-v1-0" },
        {
          treeId,
          ornamentId: "parol",
          kind: "gift",
          guestKey: "private guest",
          submissionKey: "private submission",
        },
        { treeId, ornamentId: "bell", slotId: "pasko-v1-0-1" },
      ])
      .returning({ id: placements.id });
    await db
      .insert(greetings)
      .values(
        entries
          .slice(0, 3)
          .map(({ id }, i) => ({
            placementId: id,
            sender: "Private sender",
            message: "Private greeting",
            contributedAt: yesterday,
            revealAt: midnight,
            openedAt: i === 0 ? midnight : null,
          })),
      );
    await client.exec("begin read only");
    const rows = await report();
    await client.exec("rollback");
    expect(rows[0]).toEqual({
      manila_day: "All retained",
      trees_created: 1,
      receiving_trees: 1,
      greetings: 3,
      ornaments: 1,
      floor_gifts: 1,
      overflow_gifts: 1,
      first_opens: 1,
    });
    expect(rows[1]).toMatchObject({ greetings: 0, first_opens: 1 });
    expect(rows[2]).toMatchObject({ greetings: 3, first_opens: 0 });
    expect(JSON.stringify(rows)).not.toMatch(
      /private|[a-f0-9]{8}-[a-f0-9]{4}/i,
    );
  } finally {
    await client.close();
  }
}, 30000);
