import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq } from "drizzle-orm";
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
    env,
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
    "glow",
    "name",
    "placements",
    "siteKey",
    "slotIds",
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
