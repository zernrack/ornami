import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, sql } from "drizzle-orm";
import { afterAll, beforeAll, expect, it, vi } from "vitest";
import { greetings, owners, trees } from "@/db/schema";
import { seedCatalog } from "../../../scripts/catalog";
import { handle } from "../owner/http";
import { manage } from "../owner/service";
import { secret, sessions } from "../owner/security";
import { contribute, visit } from "../guest/service";
import { slots } from "../tree/ornaments/anchors";
import { countdown, greetingState } from "./status";

vi.mock("server-only", () => ({}));
const client = new PGlite("memory://");
const db = drizzle(client);
const send = async () => false;
const origin = "https://localhost";
beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seedCatalog(db);
}, 30000);
afterAll(async () => {
  await client.close();
});
async function request(
  command: object,
  cookie = "",
  headers: Record<string, string> = {},
) {
  const response = await handle(
    new Request(origin + "/api/owner", {
      method: "POST",
      headers: {
        "cf-connecting-ip": crypto.randomUUID(),
        host: "localhost",
        origin,
        cookie,
        "content-type": "application/json",
        "x-ornami": "1",
        ...headers,
      },
      body: JSON.stringify({ command }),
    }),
    {
      env: { NEXT_PUBLIC_APP_URL: origin },
      connect: () => db,
      send,
      later: () => {},
    },
  );
  expect(response.headers.get("cache-control")).toContain("private, no-store");
  expect(response.headers.get("cdn-cache-control")).toBe("no-store");
  return {
    status: response.status,
    body: await response.json(),
    cookie: response.headers.get("set-cookie")?.split(";")[0],
  };
}
async function setup(season = 2001) {
  const owner = await request({
    action: "create",
    themeId: "pasko-v1",
    name: "Pasko",
    glow: "gold",
  });
  const treeId: string = owner.body.treeId,
    cookie = owner.cookie!;
  const auth = await sessions(cookie);
  const slotId = slots[0].id;
  await db
    .update(trees)
    .set({ season, config: { profile: "pasko-v1", slotIds: [slotId] } })
    .where(eq(trees.id, treeId));
  const code = (
    await request({ action: "invite", treeId, enabled: true }, cookie)
  ).body.inviteCode;
  const payload = {
    action: "contribute",
    code,
    submissionId: crypto.randomUUID(),
    ornamentId: "bell",
    message: "Private branch fixture",
    kind: "gift",
  } as const;
  expect(await contribute(db, payload, secret())).toBe(201);
  // Preserve coverage of pre-existing hanging greetings.
  await db.execute(
    sql`update tree_ornaments set kind='hanging', slot_id=${slotId} where tree_id=${treeId}`,
  );
  const open = { action: "open", treeId } as const;
  const tree = (await manage(db, open, auth, send)).body.tree!;
  const placementId = tree.received[0].id;
  const read = { action: "readGreeting", treeId, placementId } as const;
  const ack = { ...read, action: "acknowledgeGreeting" } as const;
  return {
    treeId,
    tree,
    open,
    cookie,
    auth,
    read,
    ack,
    code,
    payload,
    restore: owner.body.code,
  };
}
it("uses the Philippine season and rejects forged dates even with an earlier greeting", async () => {
  const { tree, read, ack, auth, open, cookie } = await setup(2098);
  expect(tree.revealAt).toBe("2098-12-24T16:00:00.000Z");
  expect(tree.received[0].revealAt).toBe(tree.revealAt);
  expect(countdown(86400001)).toBe("1 day 00:00:01");
  await db
    .update(greetings)
    .set({ revealAt: new Date(0) })
    .where(eq(greetings.placementId, read.placementId));
  const locked = (await manage(db, open, auth, send)).body.tree!;
  expect(greetingState(locked.received[0], locked.serverNow)).toBe("Sealed");
  for (const command of [ack, read]) {
    expect(await request(command, cookie)).toMatchObject({
      status: 404,
      body: {},
    });
    expect(
      (await request({ ...command, serverNow: Date.UTC(2101, 0) }, cookie))
        .status,
    ).toBe(400);
  }
});
it.each([
  [-1, 404],
  [0, 200],
  [1, 200],
])(
  "checks database time %i ms relative to the designated instant",
  async (offset, status) => {
    const { read, ack, auth } = await setup();
    // PostgreSQL now() is constant for this transaction, including equality.
    await db.transaction(async (tx) => {
      await tx
        .update(greetings)
        .set({ revealAt: sql`now()-${offset} * interval '1 millisecond'` })
        .where(eq(greetings.placementId, read.placementId));
      for (const command of [read, ack]) {
        const result = manage(tx, command, auth, send);
        if (status === 404)
          await expect(result).rejects.toMatchObject({ status });
        else
          await expect(result).resolves.toHaveProperty(
            command.action === "readGreeting"
              ? "body.card.message"
              : "body.openedAt",
          );
      }
      const [row] = await tx
        .select({ at: greetings.openedAt })
        .from(greetings)
        .where(eq(greetings.placementId, read.placementId));
      expect(!!row.at).toBe(status === 200);
    });
  },
);
it("checks membership, origin, invalid, revoked and expired sessions on reads and receipts", async () => {
  const a = await setup(),
    b = await setup();
  for (const command of [a.read, a.ack]) {
    for (const cookie of [
      "",
      b.cookie,
      a.cookie.split("=")[0] + "=" + secret(),
    ])
      expect(await request(command, cookie)).toMatchObject({
        status: 401,
        body: {},
      });
    expect(
      (await request({ ...command, treeId: b.treeId }, b.cookie)).status,
    ).toBe(404);
    expect(
      (await request(command, a.cookie, { origin: "https://wrong.example" }))
        .status,
    ).toBe(403);
  }
  await db
    .update(owners)
    .set({ expires: new Date(0) })
    .where(eq(owners.treeId, a.treeId));
  await request({ action: "logout", treeId: b.treeId }, b.cookie);
  for (const t of [a, b])
    for (const cmd of [t.read, t.ack])
      expect((await request(cmd, t.cookie)).status).toBe(401);
});
it("reads one greeting, keeps unacknowledged reads available, persists first receipt through recovery and keeps public data private", async () => {
  const { read, ack, treeId, open, cookie, restore, payload, code } =
    await setup();
  for (let i = 0; i < 15; i++)
    expect(
      await contribute(
        db,
        {
          kind: "gift",
          action: "contribute",
          ornamentId: "parol",
          code,
          submissionId: crypto.randomUUID(),
          sender: "Tita",
          message: "Private gift " + i,
          allowSharing: true,
        },
        secret(),
      ),
    ).toBe(201);
  const first = await request(read, cookie);
  expect(first.body.card).toEqual({
    message: payload.message,
    allowSharing: false,
    sender: null,
    openedAt: null,
  });
  expect(JSON.stringify(first.body)).not.toContain("Private gift");
  const metadata = (await request(open, cookie)).body.tree;
  expect(
    metadata.received.every((r: { openedAt: string | null }) => !r.openedAt),
  ).toBe(true);
  const receipts = await Promise.all([
    request(ack, cookie),
    request(ack, cookie),
  ]);
  const stamp = receipts[0].body.openedAt;
  expect(stamp).toBeTruthy();
  expect(receipts[1].body.openedAt).toBe(stamp);
  const replacement = (await request({ action: "code", token: restore }))
    .cookie!;
  expect((await request(read, cookie)).status).toBe(401);
  expect((await request(read, replacement)).body.card.openedAt).toBe(stamp);
  const gift = metadata.received.find(
    (r: { kind: string }) => r.kind === "gift",
  );
  const card = await request({ ...read, placementId: gift.id }, replacement);
  expect(card.body.card.allowSharing).toBe(true);
  expect(card.body.card.sender).toBe("Tita");
  expect(card.body.card.message).toMatch(/^Private gift/);
  expect(
    (await request({ ...ack, placementId: gift.id }, replacement)).status,
  ).toBe(200);
  const refreshed = (await request({ action: "open", treeId }, replacement))
    .body.tree;
  expect(
    refreshed.received.filter((r: { openedAt: string | null }) => r.openedAt),
  ).toHaveLength(2);
  const publicTree = await visit(db, code, secret());
  expect(JSON.stringify([refreshed, publicTree])).not.toContain("Private ");
  expect(publicTree?.revealAt).toBe(refreshed.revealAt);
  expect(JSON.stringify(publicTree)).not.toMatch(
    /allowSharing|openedAt|Tita|received|sender|message/,
  );
  expect(JSON.stringify(publicTree?.placements)).not.toContain("revealAt");
});
it("keeps missing contributions private and never records an opening after a failed receipt", async () => {
  const { cookie, read, ack, treeId, open } = await setup();
  const missing = crypto.randomUUID();
  for (const command of [read, ack])
    expect(
      await request({ ...command, placementId: missing }, cookie),
    ).toMatchObject({ status: 404, body: {} });
  expect((await request(read, cookie)).status).toBe(200);
  expect(
    (await request(ack, cookie, { origin: "https://invalid.example" })).status,
  ).toBe(403);
  expect(
    (await request(open, cookie)).body.tree.received[0].openedAt,
  ).toBeNull();
  await request(
    { action: "remove", treeId, placementId: read.placementId },
    cookie,
  );
  expect(await request(ack, cookie)).toMatchObject({ status: 404, body: {} });
});

it("enforces midnight in Manila for Christmas 2026 using the database clock", async () => {
  const { tree, treeId, read, ack, auth } = await setup(2026);
  const midnight = "2026-12-24T16:00:00.000Z";
  expect(tree.revealAt).toBe(midnight);
  await db.transaction(async (tx) => {
    await tx
      .update(owners)
      .set({ expires: new Date("2027-01-01T00:00:00Z") })
      .where(eq(owners.treeId, treeId));
    // Shadow now() only in this isolated database transaction.
    await tx.execute(sql`create schema fixture_clock`);
    await tx.execute(
      sql`create function fixture_clock.now() returns timestamptz language sql stable as $$ select current_setting('fixture.instant')::timestamptz $$`,
    );
    await tx.execute(
      sql`set local search_path=fixture_clock,pg_catalog,public`,
    );
    const clock = (iso: string) =>
      tx.execute(sql`select set_config('fixture.instant',${iso},true)`);
    await clock("2026-12-24T15:59:59Z");
    for (const command of [read, ack])
      await expect(manage(tx, command, auth, send)).rejects.toMatchObject({
        status: 404,
      });
    await clock(midnight);
    expect((await manage(tx, read, auth, send)).body.card?.openedAt).toBeNull();
    expect((await manage(tx, ack, auth, send)).body.openedAt).toBe(midnight);
    await clock("2026-12-26T12:00:00Z");
    await expect(manage(tx, read, new Map(), send)).rejects.toMatchObject({
      status: 401,
    });
    expect((await manage(tx, read, auth, send)).body.card?.openedAt).toBe(
      midnight,
    );
  });
});

it("exports opened gifts in order without names or private text", async () => {
  const a = await setup(),
    b = await setup();
  for (const [i, allowSharing] of [true, true, false].entries()) {
    await contribute(
      db,
      {
        ...a.payload,
        submissionId: crypto.randomUUID(),
        sender: "Hidden",
        message: "wish " + i,
        allowSharing,
      },
      secret(),
    );
  }
  const rows = (await request(a.open, a.cookie)).body.tree.received;
  const ids: string[] = rows
    .filter((r: { kind: string }) => r.kind === "gift")
    .map((r: { id: string }) => r.id);
  const command = {
    action: "exportGifts",
    treeId: a.treeId,
    ids: ids.slice(1),
  };
  expect((await request(command)).status).toBe(401);
  expect((await request(command, b.cookie)).status).toBe(401);
  expect((await request(command, a.cookie)).status).toBe(404);
  const personal = { ...command, privateCopy: true, ids };
  expect((await request(personal)).status).toBe(401);
  expect((await request(personal, b.cookie)).status).toBe(401);
  expect((await request(personal, a.cookie)).status).toBe(404);
  for (const placementId of ids)
    expect((await request({ ...a.ack, placementId }, a.cookie)).status).toBe(
      200,
    );
  const batch = Array.from({ length: 20 }, () => crypto.randomUUID());
  // A valid batch reaches the membership check, but an oversized one fails validation.
  expect((await request({ ...command, ids: batch }, a.cookie)).status).toBe(404);
  expect(
    (await request({ ...command, ids: [...batch, ids[0]] }, a.cookie)).status,
  ).toBe(400);
  const copy = await request(personal, a.cookie);
  expect(copy.status).toBe(200);
  expect(copy.body.wishes[0]).toMatchObject({ message: "wish 2", allowSharing: false });
  expect(JSON.stringify(copy.body)).not.toMatch(/Hidden|sender/);
  expect((await request({ ...personal, ids: [...batch, ids[0]] }, a.cookie)).status).toBe(400);
  expect((await request({ ...personal, treeId: b.treeId }, b.cookie)).status).toBe(404);
  const mixed = await request({ ...command, ids }, a.cookie);
  expect(mixed.status).toBe(404);
  expect(JSON.stringify(mixed.body)).not.toMatch(/Hidden|sender|wish [012]/);
  expect(
    (await request({ ...command, ids: [a.read.placementId] }, a.cookie)).status,
  ).toBe(404);
  expect(
    (await request({ ...command, ids: [ids[1], ids[1]] }, a.cookie)).status,
  ).toBe(400);
  expect(
    (await request({ ...command, treeId: b.treeId }, b.cookie)).status,
  ).toBe(404);
  const result = await request(command, a.cookie);
  expect(result.status).toBe(200);
  expect(result.body.wishes.map((w: { message: string }) => w.message)).toEqual(
    ["wish 1", "wish 0"],
  );
  expect(JSON.stringify(result.body)).not.toMatch(/Hidden|sender|wish 2/);
  await db
    .update(greetings)
    .set({ revealAt: new Date("2098-12-25") })
    .where(eq(greetings.placementId, ids[1]));
  expect((await request(command, a.cookie)).status).toBe(404);
  expect((await request(personal, a.cookie)).status).toBe(404);
});
