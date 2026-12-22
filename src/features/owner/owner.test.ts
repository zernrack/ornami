import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, sql } from "drizzle-orm";
import { it, expect, beforeAll, afterAll, vi } from "vitest";
import { seedCatalog } from "../../../scripts/catalog";
import { owners, trees } from "@/db/schema";
import { handle } from "./http";
import { secret, digest } from "./security";
import { slots } from "../tree/ornaments/anchors";
import type { Command } from "./contract";
import type { Settings } from "./runtime";
vi.mock("server-only", () => ({}));
const client = new PGlite("memory://");
const db = drizzle(client);
const origin = "https://localhost";
const email = "test@example.org";
const send = vi
  .fn<(to: string, kind: string, token: string) => Promise<boolean>>()
  .mockResolvedValue(true);
const create = {
  action: "create",
  name: "Pasko",
  themeId: "pasko-v1",
  glow: "gold",
} as const;
const pending: (() => Promise<void>)[] = [];
beforeAll(async () => {
  await migrate(db, { migrationsFolder: "./drizzle" });
  await seedCatalog(db);
}, 30000);
afterAll(async () => {
  await client.close();
});
async function run(
  command: Command,
  cookie = "",
  headers: Record<string, string> = {},
  env: Settings = {},
) {
  const response = await handle(
    new Request(origin + "/api/owner", {
      method: "POST",
      headers: {
        host: "localhost",
        origin,
        "content-type": "application/json",
        "x-ornami": "1",
        cookie,
        "cf-connecting-ip": crypto.randomUUID(),
        ...headers,
      },
      body: JSON.stringify({ command }),
    }),
    { connect: () => db, env, send, later: (fn) => pending.push(fn) },
  );
  expect(response.headers.get("cache-control")).toContain("private, no-store");
  const raw = response.headers.get("set-cookie") ?? "";
  return {
    status: response.status,
    raw,
    cookie: raw.split(";")[0],
    body: await response.json(),
  };
}
it("creates atomically with a private code, secure cookie and no ornaments", async () => {
  const a = await run(create);
  expect(a.status).toBe(200);
  expect(a.raw).toMatch(
    /^__Host-ornami-.*HttpOnly; Secure; SameSite=Lax; Max-Age=2592000/,
  );
  const [stored] = await db
    .select()
    .from(owners)
    .where(eq(owners.treeId, a.body.treeId));
  expect(stored.codeHash).toBe(await digest("code", a.body.code));
  expect(stored.sessionHash).toBe(
    await digest("session", a.cookie.split("=")[1]),
  );
  expect(
    (await run({ action: "open", treeId: a.body.treeId }, a.cookie)).body.tree
      .placements,
  ).toEqual([]);
  const before = await db.select().from(trees);
  expect((await run({ ...create, themeId: "bad" })).status).toBe(400);
  expect(await db.select().from(trees)).toEqual(before);
});
it("scopes edits, decorations, deletion, multiple sessions and guest reads", async () => {
  const a = await run(create),
    b = await run(create);
  const treeId = a.body.treeId;
  const both = a.cookie + "; " + b.cookie;
  expect((await run({ action: "home" }, both)).body.trees).toHaveLength(2);
  expect((await run({ action: "home" })).body.trees).toEqual([]);
  const edit = {
    action: "edit",
    treeId,
    name: "My tree",
    glow: "pine",
  } as const;
  const remove = { action: "delete", treeId, confirmation: "DELETE" } as const;
  const add = {
    action: "add",
    treeId,
    slotId: slots[0].id,
    ornamentId: "bell",
  } as const;
  for (const cmd of [edit, remove, add, { action: "open", treeId } as const]) {
    for (const invalid of [
      "",
      b.cookie,
      a.cookie.split("=")[0] + "=" + secret(),
    ])
      expect((await run(cmd, invalid)).status).toBe(401);
  }
  expect((await run(edit, both)).status).toBe(200);
  const placement = (await run(add, both)).body.placement;
  expect(placement.id).toBeTruthy();
  expect((await run(add, both)).status).toBe(409);
  expect(
    (
      await run(
        { action: "remove", treeId: b.body.treeId, placementId: placement.id },
        both,
      )
    ).status,
  ).toBe(409);
  const saved = (await run({ action: "open", treeId }, both)).body.tree;
  expect(saved).toMatchObject({
    name: "My tree",
    glow: "pine",
    placements: [placement],
  });
  expect(
    (
      await run(
        {
          action: "move",
          treeId,
          placementId: placement.id,
          slotId: slots[1].id,
        },
        both,
      )
    ).status,
  ).toBe(200);
  expect((await run(remove, both)).status).toBe(200);
  expect((await run({ action: "open", treeId }, both)).status).toBe(401);
  expect((await run({ action: "home" }, both)).body.trees).toHaveLength(1);
});
it("rotates codes and sessions, rejects revoked and expired access", async () => {
  const a = await run(create);
  const treeId = a.body.treeId;
  const other = await run(create);
  const oldDevice = a.cookie + "; " + other.cookie;
  const cmd = { action: "code", token: a.body.code } as const;
  expect((await run({ action: "code", token: secret() })).status).toBe(401);
  const next = await run(cmd);
  expect(next.status).toBe(200);
  expect(next.body.code).not.toBe(a.body.code);
  expect((await run(cmd)).status).toBe(401);
  const open = { action: "open", treeId } as const;
  expect((await run(open, oldDevice)).status).toBe(401);
  expect((await run(open, next.cookie)).status).toBe(200);
  expect((await run({ action: "home" }, oldDevice)).body.trees).toEqual([
    { id: other.body.treeId, name: create.name },
  ]);
  const edit = {
    action: "edit",
    treeId,
    name: "Restored",
    glow: "rose",
  } as const;
  expect((await run(edit, oldDevice)).status).toBe(401);
  expect((await run(edit, next.cookie)).status).toBe(200);
  expect((await run({ action: "logout", treeId }, next.cookie)).status).toBe(
    200,
  );
  expect((await run(open, next.cookie)).status).toBe(401);
  const again = await run({ ...cmd, token: next.body.code });
  await db
    .update(owners)
    .set({ expires: new Date(0) })
    .where(eq(owners.treeId, treeId));
  expect((await run(open, again.cookie)).status).toBe(401);
});
it("verifies email deliberately, returns generic replies and consumes a recovery link exactly once", async () => {
  send.mockClear();
  const a = await run({ ...create, email });
  const treeId = a.body.treeId;
  const request = { action: "request", email } as const;
  const unknown = await run({ ...request, email: "other@example.org" });
  expect(await run(request)).toEqual(unknown);
  for (const task of pending.splice(0)) await task();
  expect(send).toHaveBeenCalledTimes(1);
  const token = send.mock.calls[0][2];
  expect((await run({ action: "recover", token })).status).toBe(401);
  expect((await run({ action: "verify", token })).status).toBe(200);
  expect((await run({ action: "verify", token })).status).toBe(401);
  await expireCooldown();
  expect(await run(request)).toEqual(unknown);
  await pending.shift()!();
  const recover = { action: "recover", token: send.mock.calls[1][2] } as const;
  await db
    .update(owners)
    .set({ recoverUntil: sql`now()-interval '1 minute'` })
    .where(eq(owners.treeId, treeId));
  expect((await run(recover)).status).toBe(401);
  await expireCooldown();
  await run(request);
  await pending.shift()!();
  const latest = { ...recover, token: send.mock.calls[2][2] };
  const open = { action: "open", treeId } as const;
  expect((await run(open, a.cookie)).status).toBe(200);
  const results = await Promise.all([run(latest), run(latest)]);
  expect(results.map((r) => r.status).sort()).toEqual([200, 401]);
  const restored = results.find((r) => r.status === 200)!;
  expect((await run(open, restored.cookie)).status).toBe(200);
  expect(
    (await run({ action: "delete", treeId, confirmation: "DELETE" }, a.cookie))
      .status,
  ).toBe(401);
  expect(
    (
      await run(
        { action: "edit", treeId, name: "Restored", glow: "pine" },
        restored.cookie,
      )
    ).status,
  ).toBe(200);
  expect((await run({ action: "open", treeId }, a.cookie)).status).toBe(401);
  expect((await run({ action: "code", token: a.body.code })).status).toBe(401);
});
it("rejects cross-site and unchallenged writes and shares source limits", async () => {
  for (const headers of [
    { origin: "https://other.example" },
    { "x-ornami": "" },
    { "sec-fetch-site": "cross-site" },
  ] as Record<string, string>[])
    expect((await run(create, "", headers)).status).toBe(403);
  expect(
    (
      await run(
        create,
        "",
        {},
        {
          NEXT_PUBLIC_TURNSTILE_SITE_KEY: "key",
          TURNSTILE_SECRET_KEY: "secret",
        },
      )
    ).status,
  ).toBe(403);
  const same = { "cf-connecting-ip": "192.0.2.12" };
  for (let i = 0; i < 5; i++)
    expect((await run({ ...create, themeId: "bad" }, "", same)).status).toBe(
      400,
    );
  expect((await run(create, "", same)).status).toBe(429);
});

it("rejects expired verification links, replacement replay and unauthorized email changes", async () => {
  send.mockClear();
  const a = await run(create);
  const treeId = a.body.treeId;
  const enroll = {
    action: "email",
    treeId,
    email: "second@example.org",
  } as const;
  expect((await run(enroll)).status).toBe(401);
  expect(send).not.toHaveBeenCalled();
  await run(enroll, a.cookie);
  const first = send.mock.calls[0][2];
  await db
    .update(owners)
    .set({ verifyUntil: new Date(0) })
    .where(eq(owners.treeId, treeId));
  expect((await run({ action: "verify", token: first })).status).toBe(401);
  await expireCooldown();
  await run(enroll, a.cookie);
  const second = send.mock.calls[1][2];
  expect((await run({ action: "verify", token: first })).status).toBe(401);
  expect((await run({ action: "verify", token: second })).status).toBe(200);
  expect((await run({ action: "verify", token: second })).status).toBe(401);
  expect((await run({ action: "recover", token: secret() })).status).toBe(401);
});

it("validates configured Turnstile responses against the request hostname", async () => {
  const env = {
    NEXT_PUBLIC_TURNSTILE_SITE_KEY: "key",
    TURNSTILE_SECRET_KEY: "test-secret",
  };
  const mock = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ success: true, hostname: "other.example" }),
    )
    .mockResolvedValueOnce(
      Response.json({ success: true, hostname: "localhost" }),
    );
  vi.stubGlobal("fetch", mock);
  try {
    for (const status of [403, 200]) {
      const res = await handle(
        new Request(origin + "/api/owner", {
          method: "POST",
          headers: {
            host: "localhost",
            origin,
            "content-type": "application/json",
            "x-ornami": "1",
          },
          body: JSON.stringify({ command: create, challenge: "demo" }),
        }),
        { env, connect: () => db, send, later: () => {} },
      );
      expect(res.status).toBe(status);
    }
  } finally {
    vi.unstubAllGlobals();
  }
});

it("changes the theme without changing anchors or enabling unauthorized edits", async () => {
  const {
    cookie,
    body: { treeId },
  } = await run(create);
  const open = async () =>
    (await run({ action: "open", treeId }, cookie)).body.tree;
  const edit = {
    action: "edit",
    treeId,
    themeId: "capiz-v1",
    name: "Capiz",
    glow: "rose",
  } as const;
  for (const [i, ornamentId] of (
    ["bell", "capiz-star", "bibingka", "puto-bumbong"] as const
  ).entries()) {
    expect(
      (
        await run(
          { action: "add", treeId, ornamentId, slotId: slots[i].id },
          cookie,
        )
      ).status,
    ).toBe(200);
  }
  const original = await open();
  expect(original.themeId).toBe("pasko-v1");
  expect((await run(edit)).status).toBe(401);
  expect((await run({ ...edit, themeId: "missing" }, cookie)).status).toBe(400);
  await db.execute(
    sql`update tree_themes set available=false where id='capiz-v1'`,
  );
  expect((await run(edit, cookie)).status).toBe(400);
  await db.execute(
    sql`update tree_themes set available=true where id='capiz-v1'`,
  );
  expect((await open()).themeId).toBe("pasko-v1");
  expect((await run(edit, cookie)).status).toBe(200);
  expect(await open()).toMatchObject({
    themeId: "capiz-v1",
    glow: "rose",
    placements: original.placements,
    capacity: original.capacity,
  });
  expect((await run({ ...edit, themeId: undefined }, cookie)).status).toBe(200);
  expect((await open()).themeId).toBe("capiz-v1");
});

it("creates independent owner grants concurrently and never accepts an invite as a session", async () => {
  const created = await Promise.all(
    Array.from({ length: 6 }, () => run(create)),
  );
  expect(new Set(created.map((o) => o.body.treeId)).size).toBe(6);
  expect(new Set(created.map((o) => o.body.code)).size).toBe(6);
  for (const { body, cookie, status } of created) {
    expect(status).toBe(200);
    expect(body.code).toMatch(/^[\w-]{43}$/);
    const { treeId } = body;
    const issued = await run(
      { action: "invite", enabled: true, treeId },
      cookie,
    );
    expect(issued.body.inviteCode).toMatch(/^[A-HJ-NP-Z2-9]{12}$/);
    expect(
      (
        await run(
          { action: "open", treeId },
          cookie.split("=")[0] + "=" + issued.body.inviteCode,
        )
      ).status,
    ).toBe(401);
    expect(
      (await run({ action: "code", token: issued.body.inviteCode })).status,
    ).toBe(400);
  }
});

it("validates all appearance fields, persists custom styles and accepts older edits", async () => {
  const appearance = {
    topper: "classic",
    base: "brass",
    environment: "simbang-gabi",
  } as const;
  const custom = { ...create, glow: "multicolor", appearance } as const;
  const {
    cookie,
    body: { treeId },
  } = await run(custom);
  const open = async () =>
    (await run({ action: "open", treeId }, cookie)).body.tree;
  expect(await open()).toMatchObject({ glow: "multicolor", appearance });
  const edit = {
    action: "edit",
    name: "Changed",
    treeId,
    glow: "pine",
  } as const;
  for (const patch of [
    { glow: "bad" },
    { appearance: { base: "spoof" } },
    { appearance: { topper: "bad" } },
    { appearance: { environment: "url" } },
    { appearance: { slotIds: [] } },
    { appearance: { height: 10 } },
    { themeId: "not-a-theme" },
  ]) {
    expect((await run({ ...custom, ...patch } as Command)).status).toBe(400);
    expect((await run({ ...edit, ...patch } as Command, cookie)).status).toBe(
      400,
    );
  }
  expect((await run(edit, cookie)).status).toBe(200);
  expect(await open()).toMatchObject({ appearance, glow: "pine" });
  expect((await run({ ...edit, appearance: {} }, cookie)).status).toBe(200);
  expect((await open()).appearance).toEqual({});
});

async function expireCooldown() {
  await db.execute(
    sql`update owner_rate_limits set until=now() where until<=now()+interval '2 minutes'`,
  );
}

it("groups verified trees, keeps active links and limits delivery across concurrent requests", async () => {
  const recipient = "shared@example.org";
  const ids = await Promise.all([run(create), run(create)]);
  for (const { body } of ids)
    await db
      .update(owners)
      .set({ email: recipient, verifiedAt: new Date() })
      .where(eq(owners.treeId, body.treeId));
  send.mockClear();
  const req = { action: "request", email: recipient } as const;
  const responses = await Promise.all(
    Array.from({ length: 5 }, () => run(req)),
  );
  expect(responses.every((r) => r.status === 202)).toBe(true);
  await Promise.all(pending.splice(0).map((task) => task()));
  expect(send).toHaveBeenCalledTimes(1);
  expect(send).toHaveBeenCalledWith(recipient, "recover", expect.any(String), [
    expect.any(String),
  ]);
  for (const a of ids)
    expect(
      (await run({ action: "open", treeId: a.body.treeId }, a.cookie)).status,
    ).toBe(200);
});

it("bounds changing recovery guesses on a shared network", async () => {
  const headers = { "cf-connecting-ip": "192.0.2.90" };
  const results = await Promise.all(
    Array.from({ length: 7 }, () =>
      run({ action: "code", token: secret() }, "", headers),
    ),
  );
  expect(results.filter((r) => r.status === 401)).toHaveLength(5);
  expect(results.filter((r) => r.status === 429)).toHaveLength(2);
});

it("bounds failed sends and keeps recovery generic under provider outages", async () => {
  const recipient = "outage@example.org";
  const a = await run(create);
  await db
    .update(owners)
    .set({ email: recipient, verifiedAt: new Date() })
    .where(eq(owners.treeId, a.body.treeId));
  send.mockClear();
  send.mockRejectedValueOnce(new Error("synthetic provider timeout"));
  const req = { action: "request", email: recipient } as const;
  const first = await run(req);
  await pending.shift()!();
  await expireCooldown();
  expect(await run(req)).toEqual(first);
  await pending.shift()!();
  expect(send).toHaveBeenCalledTimes(1);
  expect(
    (await run({ action: "open", treeId: a.body.treeId }, a.cookie)).status,
  ).toBe(200);
});
