import { limits } from "../tree/ornaments/gifts";
import { readMigrationFiles } from "drizzle-orm/migrator";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { and, eq } from "drizzle-orm";
import { it, expect, beforeAll, afterAll, afterEach, vi } from "vitest";
import { seedCatalog } from "../../../scripts/catalog";
import { trees, greetings, placements } from "@/db/schema";
import { slots } from "../tree/ornaments/anchors";
import { manage } from "../owner/service";
import { sessions, secret } from "../owner/security";
import { guestResponse } from "./http";
import { contribute, visit } from "./service";
import { displayCode, invite } from "./contract";
vi.mock("server-only", () => ({}));
const client = new PGlite("memory://");
const db = drizzle(client);
const origin = "https://app.example";
const settings = {
  TURNSTILE_SECRET_KEY: "mock",
  NEXT_PUBLIC_TURNSTILE_SITE_KEY: "site",
};
const send = async () => false;
const slotId = slots[0].id;
const other = slots[1].id;
beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seedCatalog(db);
}, 30000);
afterAll(async () => {
  await client.close();
});
afterEach(() => vi.unstubAllGlobals());

async function setup() {
  const created = await manage(
    db,
    { action: "create", themeId: "pasko-v1", name: "Pasko", glow: "pine" },
    new Map(),
    send,
  );
  const treeId = created.body.treeId!;
  const auth = await sessions(created.cookie!);
  const rotate = async (enabled = true) =>
    (await manage(db, { action: "invite", treeId, enabled }, auth, send)).body
      .inviteCode!;
  const code = await rotate();
  const input = {
    action: "contribute",
    code,
    slotId,
    ornamentId: "parol",
    submissionId: crypto.randomUUID(),
    message: "synthetic sealed contents",
    challenge: "mock",
  } as const;
  return { treeId, auth, rotate, code, input };
}
async function post(
  body: object,
  cookie = "",
  env: Partial<typeof settings> = settings,
) {
  const res = await guestResponse(
    new Request(origin + "/api/guest", {
      method: "POST",
      headers: {
        origin,
        host: "app.example",
        "content-type": "application/json",
        "x-ornami": "1",
        cookie,
      },
      body: JSON.stringify(body),
    }),
    { ...env, NEXT_PUBLIC_APP_URL: origin },
    () => db,
  );
  expect(res.headers.get("cache-control")).toContain("private, no-store");
  return {
    status: res.status,
    body: await res.json(),
    cookie: res.headers.get("set-cookie")?.split(";")[0],
  };
}
it("normalizes invite codes, rotates and disables access under owner authorization", async () => {
  const { treeId, code, rotate, input } = await setup();
  expect(invite.parse(displayCode(code).toLowerCase())).toBe(code);
  expect((await post({ action: "visit", code: treeId })).status).toBe(400);
  await expect(
    manage(db, { action: "invite", treeId, enabled: false }, new Map(), send),
  ).rejects.toMatchObject({ status: 401 });
  const next = await rotate();
  expect(next).not.toBe(code);
  expect((await post({ action: "visit", code })).status).toBe(404);
  expect(await contribute(db, input, secret())).toBe(404);
  expect(await visit(db, next, secret())).toBeTruthy();
  await rotate(false);
  expect(await visit(db, next, secret())).toBeNull();
});
it("fails closed for missing keys, visitor, invalid proofs, wrong host and rate limits", async () => {
  const { code, input } = await setup();
  const { cookie } = await post({ action: "visit", code });
  expect((await post(input, cookie, {})).status).toBe(503);
  expect((await post(input)).status).toBe(403);
  expect((await post({ ...input, challenge: undefined }, cookie)).status).toBe(
    403,
  );
  const verify = vi.fn(async () =>
    Response.json({ success: true, hostname: "wrong.example" }),
  );
  vi.stubGlobal("fetch", verify);
  expect((await post(input, cookie)).status).toBe(403);
  verify.mockImplementation(async () =>
    Response.json({ success: false, hostname: "app.example" }),
  );
  for (let i = 0; i < 9; i++)
    expect((await post(input, cookie)).status).toBe(403);
  expect((await post(input, cookie)).status).toBe(429);
  expect(verify).toHaveBeenCalledTimes(10);
  expect((await visit(db, code, secret()))?.placements).toHaveLength(0);
});
it("isolates sealed text, permits owner-only moderation and cascades deletion", async () => {
  const { code, input, auth, treeId } = await setup();
  const read = { action: "visit", code };
  const { cookie } = await post(read);
  vi.stubGlobal("fetch", async () =>
    Response.json({ success: true, hostname: "app.example" }),
  );
  for (const patch of [
    { finish: {} },
    { finish: { color: "url(unsafe)" } },
    { finish: { trim: "<svg>" } },
    { finish: { pattern: "diamonds" } },
    { finish: { pattern: "script" } },
    { finish: { message: "private" } },
    { finish: { placementId: crypto.randomUUID() } },
    { message: " " },
    { message: "x".repeat(501) },
    { sender: "a".repeat(61) },
    { ornamentId: "missing" },
    { slotId: "invalid" },
    { ornamentId: "gift" },
    { action: "remove" },
    { action: "move" },
  ])
    expect((await post({ ...input, ...patch }, cookie)).status).toBe(400);
  const sender = "<img onerror=alert(1)>";
  expect(await post({ ...input, sender }, cookie)).toMatchObject({
    status: 201,
    body: {},
  });
  const data = (await post(read, cookie)).body;
  expect(data.contributed).toBe(true);
  expect(data.placements).toEqual([{ ornamentId: "parol", slotId }]);
  expect(Object.keys(data).sort()).toEqual([
    "available",
    "contributed",
    "giftCount",
    "glow",
    "limitReached",
    "name",
    "ownGift",
    "placements",
    "revealAt",
    "siteKey",
    "slotIds",
    "themeId",
  ]);
  expect(JSON.stringify(data)).not.toContain(sender);
  const tree = (await manage(db, { action: "open", treeId }, auth, send)).body
    .tree!;
  expect(JSON.stringify([tree, data])).not.toContain(input.message);
  expect(tree.received[0].sender).toBe(sender);
  const placementId = tree.received[0].id;
  const stored = () =>
    db
      .select({ date: greetings.revealAt })
      .from(greetings)
      .where(eq(greetings.placementId, placementId));
  expect((await stored())[0].date.toISOString()).toMatch(
    /-12-24T16:00:00.000Z$/,
  );
  const remove = { action: "remove", treeId, placementId } as const;
  const stranger = await setup();
  await expect(manage(db, remove, stranger.auth, send)).rejects.toMatchObject({
    status: 401,
  });
  await expect(
    manage(db, { ...remove, treeId: stranger.treeId }, stranger.auth, send),
  ).rejects.toMatchObject({ status: 409 });
  await manage(db, remove, auth, send);
  expect(await stored()).toHaveLength(0);
});
it("enforces configured capacity, concurrent slot uniqueness, browser and retry keys", async () => {
  const { treeId, code, input } = await setup();
  await db
    .update(trees)
    .set({ config: { profile: "pasko-v1", slotIds: [slotId, other] } })
    .where(eq(trees.id, treeId));
  const visitors = [secret(), secret()];
  const attempts = visitors.map(() => ({
    ...input,
    submissionId: crypto.randomUUID(),
  }));
  const results = await Promise.all(
    attempts.map((a, i) => contribute(db, a, visitors[i])),
  );
  expect([...results].sort()).toEqual([201, 409]);
  const i = results.indexOf(201);
  expect(
    await contribute(db, { ...attempts[i], slotId: other }, secret()),
  ).toBe(409);
  expect(await contribute(db, { ...input, slotId: other }, visitors[i])).toBe(
    409,
  );
  expect(
    await contribute(db, { ...input, slotId: slots[2].id }, secret()),
  ).toBe(400);
  expect(
    await contribute(
      db,
      { ...input, slotId: other, message: "x".repeat(500) },
      secret(),
    ),
  ).toBe(201);
  expect(
    await contribute(
      db,
      { ...input, submissionId: crypto.randomUUID() },
      secret(),
    ),
  ).toBe(409);
  const full = await visit(db, code, secret());
  expect(full?.placements).toHaveLength(2);
  expect(full?.contributed).toBe(false);
});
it("rolls back placement when the greeting constraint rejects the write", async () => {
  const { treeId, input } = await setup();
  await expect(
    contribute(db, { ...input, message: "" }, secret()),
  ).rejects.toThrow();
  expect(
    await db.select().from(placements).where(eq(placements.treeId, treeId)),
  ).toEqual([]);
});

it("fills every slot, then stores independent sealed gifts and enforces the final greeting under contention", async () => {
  const { treeId, code, auth, input } = await setup();
  const gift = () =>
    ({
      action: "contribute",
      kind: "gift",
      code,
      submissionId: crypto.randomUUID(),
      ornamentId: "parol",
      message: input.message,
      challenge: "mock",
    }) as const;
  const browser = secret();
  const first = {
    ...gift(),
    finish: { color: "ube", trim: "mint", pattern: "diamonds" } as const,
  };
  expect(await contribute(db, first, browser)).toBe(409);
  // These existing owner decorations use visual capacity only.
  await db.insert(placements).values(
    slots.slice(1).map((s) => ({
      treeId,
      slotId: s.id,
      ornamentId:
        s.surface === "ground" ? ("gift" as const) : ("bell" as const),
    })),
  );
  const finish = { color: "lagoon", trim: "gold" } as const;
  const contenders = await Promise.all(
    [
      { ...input, finish },
      { ...input, finish, submissionId: crypto.randomUUID() },
    ].map((entry) => contribute(db, entry, secret())),
  );
  expect(contenders.sort()).toEqual([201, 409]);
  const read = { action: "visit", code };
  const { cookie } = await post(read);
  vi.stubGlobal("fetch", async () =>
    Response.json({ success: true, hostname: "app.example" }),
  );
  expect((await post({ ...first, slotId }, cookie)).status).toBe(400);
  expect((await post({ ...first, challenge: undefined }, cookie)).status).toBe(
    403,
  );
  expect((await post(first, cookie)).status).toBe(201);
  expect((await post(gift(), cookie)).status).toBe(409);
  expect(await contribute(db, first, browser)).toBe(409);
  expect(
    (await post({ ...first, finish: { color: "ruby" } }, cookie)).status,
  ).toBe(409);
  const view = (await post(read, cookie)).body;
  expect(view.ownGift).toBe(true);
  expect(view.giftFinishes).toEqual([first.finish]);
  expect(view.placements).toContainEqual({
    slotId,
    ornamentId: "parol",
    finish,
  });
  const saved = (await manage(db, { action: "open", treeId }, auth, send)).body
    .tree!;
  expect(saved.received.find((r) => r.kind === "gift")?.finish).toEqual(
    first.finish,
  );
  expect(saved.placements.find((p) => p.slotId === slotId)?.finish).toEqual(
    finish,
  );
  expect(JSON.stringify([view, saved])).not.toContain(input.message);
  // Exercise the actual write path up to the configured ceiling.
  for (let n = 2; n < limits.greetings - 1; n++)
    expect(await contribute(db, gift(), secret())).toBe(201);
  const results = await Promise.all(
    [secret(), secret()].map((id) => contribute(db, gift(), id)),
  );
  expect(results.sort()).toEqual([201, 409]);
  const full = await visit(db, code, browser);
  expect(full).toMatchObject({
    giftCount: limits.greetings - 1,
    limitReached: true,
  });
  expect(full?.placements).toHaveLength(slots.length);
  const owned = (await manage(db, { action: "open", treeId }, auth, send)).body
    .tree!;
  expect(owned.received).toHaveLength(limits.greetings);
  expect(JSON.stringify([full, owned])).not.toContain(input.message);
  const boxes = await db
    .select({
      slot: placements.slotId,
      model: placements.ornamentId,
      id: greetings.placementId,
    })
    .from(placements)
    .innerJoin(greetings, eq(greetings.placementId, placements.id))
    .where(and(eq(placements.treeId, treeId), eq(placements.kind, "gift")));
  expect(boxes).toHaveLength(limits.greetings - 1);
  expect(boxes.every((b) => b.slot === null && b.model === "parol")).toBe(true);
  const remove = {
    action: "remove",
    treeId,
    placementId: boxes[0].id,
  } as const;
  await expect(manage(db, remove, new Map(), send)).rejects.toMatchObject({
    status: 401,
  });
  await expect(
    manage(db, { ...remove, action: "move", slotId }, auth, send),
  ).rejects.toMatchObject({ status: 400 });
  expect((await visit(db, code, browser))?.limitReached).toBe(true);
  expect(await contribute(db, gift(), secret())).toBe(409);
  await manage(db, remove, auth, send);
  expect(
    await db
      .select({ id: greetings.placementId })
      .from(greetings)
      .where(eq(greetings.placementId, remove.placementId)),
  ).toHaveLength(0);
  expect((await visit(db, code, browser))?.limitReached).toBe(false);
}, 30000);

it("upgrades an existing task 6 ornament in place and rejects mismatched placement kinds", async () => {
  const legacy = new PGlite("memory://");
  try {
    const migrations = readMigrationFiles({ migrationsFolder: "./drizzle" });
    for (const migration of migrations.slice(0, 3))
      await legacy.exec(migration.sql.join(";"));
    const store = drizzle(legacy);
    await seedCatalog(store);
    const id = crypto.randomUUID(),
      treeId = crypto.randomUUID();
    await legacy.query(
      "insert into trees(id,name,theme_id,config,season) values ($1,'Test','pasko-v1',$2,2026)",
      [treeId, JSON.stringify({ profile: "pasko-v1", slotIds: [slotId] })],
    );
    await legacy.query(
      "insert into tree_ornaments(id,tree_id,ornament_id,slot_id,guest_key,submission_key) values ($1,$2,'parol',$3,'guest','submission')",
      [id, treeId, slotId],
    );
    await legacy.query(
      "insert into sealed_greetings(placement_id,message,reveal_at) values ($1,'fixture',now())",
      [id],
    );
    for (const migration of migrations.slice(3))
      await legacy.exec(migration.sql.join(";"));
    expect(await store.select().from(placements)).toMatchObject([
      {
        id,
        treeId,
        kind: "hanging",
        slotId,
        ornamentId: "parol",
        finish: null,
      },
    ]);
    expect(
      await store.select({ id: greetings.placementId }).from(greetings),
    ).toEqual([{ id }]);
    await expect(
      store
        .insert(placements)
        .values({ treeId, ornamentId: "bell", kind: "hanging", slotId: null }),
    ).rejects.toThrow();
    await expect(
      store.insert(placements).values({
        treeId,
        ornamentId: "bell",
        kind: "gift",
        slotId: other,
        guestKey: "b",
        submissionKey: "c",
      }),
    ).rejects.toThrow();
  } finally {
    await legacy.close();
  }
}, 30000);
it("moderates received Christmas gift decorations while owner-added presents remain editable", async () => {
  const { treeId, auth, input } = await setup();
  const floor = slots.filter((s) => s.surface === "ground");
  expect(
    await contribute(
      db,
      { ...input, ornamentId: "gift", slotId: floor[0].id },
      secret(),
    ),
  ).toBe(201);
  const guest = (await manage(db, { action: "open", treeId }, auth, send)).body
    .tree!.received[0];
  await expect(
    manage(db, { action: "remove", treeId, placementId: guest.id }, auth, send),
  ).resolves.toMatchObject({ body: {} });
  const own = (
    await manage(
      db,
      { action: "add", treeId, ornamentId: "gift", slotId: floor[1].id },
      auth,
      send,
    )
  ).body.placement!;
  await manage(
    db,
    { action: "remove", treeId, placementId: own.id },
    auth,
    send,
  );
  expect(
    (await manage(db, { action: "open", treeId }, auth, send)).body.tree
      ?.placements,
  ).toEqual([]);
});

it("retries active and retired collisions, including after deletion, and stops after three attempts", async () => {
  const a = await setup(),
    b = await setup();
  const codes = await import("./service");
  const fresh = codes.newCode();
  const generate = vi.spyOn(codes, "newCode");
  try {
    generate.mockReturnValueOnce(a.code).mockReturnValueOnce(fresh);
    expect(await b.rotate()).toBe(fresh);
    expect(generate).toHaveBeenCalledTimes(2);
    await a.rotate(false);
    generate.mockClear().mockReturnValue(a.code);
    await expect(b.rotate()).rejects.toMatchObject({ status: 409 });
    expect(generate).toHaveBeenCalledTimes(3);
    expect(await visit(db, a.code, secret())).toBeNull();
    expect(await visit(db, fresh, secret())).toBeTruthy();
    await manage(
      db,
      { action: "delete", treeId: a.treeId, confirmation: "DELETE" },
      a.auth,
      send,
    );
    await expect(b.rotate()).rejects.toMatchObject({ status: 409 });
    await expect(
      db
        .update(trees)
        .set({ inviteCode: a.code.toLowerCase() + "-" })
        .where(eq(trees.id, b.treeId)),
    ).rejects.toThrow();
    expect(await visit(db, a.code, secret())).toBeNull();
  } finally {
    generate.mockRestore();
  }
});

it("backfills active codes during the upgrade and permanently reserves them", async () => {
  const legacy = new PGlite("memory://");
  try {
    const migrations = readMigrationFiles({ migrationsFolder: "./drizzle" });
    for (const migration of migrations.slice(0, 5))
      await legacy.exec(migration.sql.join(";"));
    await seedCatalog(drizzle(legacy));
    await legacy.exec(
      "insert into trees(name,theme_id,config,season,invite_code) values ('Sample','pasko-v1','{}',2030,'ABCDEFGH2345')",
    );
    await legacy.exec(migrations[5].sql.join(";"));
    expect((await legacy.query("select invite_code from trees")).rows).toEqual([
      { invite_code: "ABCDEFGH2345" },
    ]);
    await legacy.exec("update trees set invite_code=null");
    await expect(
      legacy.exec("update trees set invite_code='ABCDEFGH2345'"),
    ).rejects.toMatchObject({ code: "23505" });
    await expect(
      legacy.exec("update trees set invite_code='abcdefgh2345'"),
    ).rejects.toMatchObject({ code: "23514" });
  } finally {
    await legacy.close();
  }
});

it("restyles a legacy tree without changing sealed gifts, hanging contributions or its slot subset", async () => {
  const { code, treeId, auth, input } = await setup();
  await db
    .update(trees)
    .set({ config: { profile: "pasko-v1", slotIds: [slotId] } })
    .where(eq(trees.id, treeId));
  expect(await contribute(db, input, secret())).toBe(201);
  expect(
    await contribute(
      db,
      {
        action: "contribute",
        kind: "gift",
        code,
        submissionId: crypto.randomUUID(),
        ornamentId: "bell",
        message: "a second secret",
      },
      secret(),
    ),
  ).toBe(201);
  const open = async () =>
    (await manage(db, { action: "open", treeId }, auth, send)).body.tree!;
  const original = await open();
  expect(original.received).toHaveLength(2);
  const appearance = {
    environment: "simbang-gabi",
    topper: "parol",
    base: "lagoon",
  } as const;
  await manage(
    db,
    {
      action: "edit",
      name: "Baguio",
      treeId,
      themeId: "capiz-v1",
      glow: "rose",
      appearance,
    },
    auth,
    send,
  );
  const owner = await open();
  const guest = await visit(db, code, secret());
  expect(owner).toMatchObject({
    received: original.received,
    placements: original.placements,
    appearance,
  });
  expect(guest).toMatchObject({
    slotIds: [slotId],
    appearance,
    glow: "rose",
    themeId: "capiz-v1",
    giftCount: 1,
    placements: [{ slotId, ornamentId: "parol" }],
  });
  expect(JSON.stringify([owner, guest])).not.toMatch(
    /a second secret|synthetic sealed contents/,
  );
});

it("limits private reports and independently pauses contributions without disabling visits", async () => {
  const { treeId, code, input, auth } = await setup();
  const { cookie } = await post({ action: "visit", code });
  const report = {
    action: "report",
    category: "Privacy concerns",
    code,
    description: "Synthetic issue",
    challenge: "mock",
  };
  expect((await post({ ...report, category: "unknown" }, cookie)).status).toBe(
    400,
  );
  expect(
    (await post({ ...report, description: "a".repeat(501) }, cookie)).status,
  ).toBe(400);
  expect((await post(report)).status).toBe(403);
  vi.stubGlobal("fetch", async () => Response.json({ success: false }));
  expect((await post(report, cookie)).status).toBe(403);
  vi.stubGlobal("fetch", async () =>
    Response.json({ success: true, hostname: "app.example" }),
  );
  const results = await Promise.all([
    post(report, cookie),
    post(report, cookie),
  ]);
  expect(results.map((r) => r.status)).toEqual([202, 202]);
  expect(results[0].body).toEqual({});
  expect(
    (
      await client.query("select * from abuse_reports where tree_id=$1", [
        treeId,
      ])
    ).rows,
  ).toHaveLength(1);
  expect(JSON.stringify(await visit(db, code, secret()))).not.toContain(
    report.description,
  );
  const pause = { action: "pause", treeId, paused: true } as const;
  await expect(manage(db, pause, new Map(), send)).rejects.toMatchObject({
    status: 401,
  });
  await manage(db, pause, auth, send);
  expect((await visit(db, code, secret()))?.paused).toBe(true);
  expect(await contribute(db, input, secret())).toBe(409);
  await manage(db, { ...pause, paused: false }, auth, send);
  expect(await contribute(db, input, secret())).toBe(201);
  const placementId = (await manage(db, { action: "open", treeId }, auth, send))
    .body.tree!.received[0].id;
  const flag = {
    action: "reportGreeting",
    treeId,
    placementId,
    category: "Harassment",
  } as const;
  await expect(manage(db, flag, new Map(), send)).rejects.toMatchObject({
    status: 401,
  });
  await client.query(
    "update trees set season=extract(year from now())::int+1 where id=$1",
    [treeId],
  );
  await expect(manage(db, flag, auth, send)).rejects.toMatchObject({
    status: 404,
  });
  await client.query(
    "update trees set season=extract(year from now())::int-1 where id=$1",
    [treeId],
  );
  await client.query(
    "update sealed_greetings set reveal_at=now() where placement_id=$1",
    [placementId],
  );
  await expect(manage(db, flag, auth, send)).rejects.toMatchObject({
    status: 404,
  });
  await manage(
    db,
    { action: "acknowledgeGreeting", treeId, placementId },
    auth,
    send,
  );
  await manage(db, flag, auth, send);
  const rows = (
    await client.query("select * from abuse_reports where placement_id=$1", [
      placementId,
    ])
  ).rows;
  expect(rows).toMatchObject([{ status: "pending", description: null }]);
  expect(JSON.stringify(rows)).not.toContain(input.message);
  await client.query(
    "update abuse_reports set status='reviewed' where placement_id=$1",
    [placementId],
  );
  expect(
    (
      await client.query(
        "select previous,decision from report_history join abuse_reports on report_history.report_id=abuse_reports.id where placement_id=$1",
        [placementId],
      )
    ).rows,
  ).toEqual([{ previous: "pending", decision: "reviewed" }]);
  expect((await post({ ...report, status: "resolved" }, cookie)).status).toBe(
    400,
  );
});

it("shares contribution limits across browser cookies and invite rotations for one tree", async () => {
  const { input, rotate } = await setup();
  vi.stubGlobal("fetch", async () =>
    Response.json({ success: true, hostname: "app.example" }),
  );
  for (let i = 0; i < 5; i++) {
    const cookie = "__Host-ornami-guest=" + secret();
    expect((await post(input, cookie)).status).toBe(i === 0 ? 201 : 409);
  }
  expect(
    (
      await post(
        { ...input, code: await rotate() },
        "__Host-ornami-guest=" + secret(),
      )
    ).status,
  ).toBe(429);
});
