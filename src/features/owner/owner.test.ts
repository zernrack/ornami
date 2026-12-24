import { resend } from "./mail";
import { PGlite } from "@electric-sql/pglite";
import { drizzle } from "drizzle-orm/pglite";
import { migrate } from "drizzle-orm/pglite/migrator";
import { eq, sql } from "drizzle-orm";
import { it, expect, beforeAll, afterAll, vi } from "vitest";
import { seedCatalog } from "../../../scripts/catalog";
import { owners, trees, placements } from "@/db/schema";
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
  const added = await run(add, both);
  expect(added.status).toBe(200);
  const placement = added.body.placement;
  expect(placement).toMatchObject({ ornamentId: "bell", slotId: add.slotId });
  const paint = {
    action: "paint",
    treeId,
    placementId: placement.id,
    color: "pink",
  } as const;
  expect((await run(paint, b.cookie)).status).toBe(401);
  expect((await run({ ...paint, treeId: b.body.treeId }, both)).status).toBe(
    409,
  );
  expect(
    (await run({ ...paint, color: "#abc" } as unknown as Command, both)).status,
  ).toBe(400);
  expect((await run(paint, both)).status).toBe(200);
  expect(
    (await run({ action: "open", treeId }, both)).body.tree.placements,
  ).toMatchObject([{ ...placement, finish: { color: "pink" } }]);
  expect((await run({ ...paint, color: null }, both)).status).toBe(200);
  expect(
    (await run({ action: "open", treeId }, both)).body.tree.placements[0]
      .finish,
  ).toBeUndefined();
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
  expect(await run(request)).toEqual(unknown);
  await pending.shift()!();
  const recover = { action: "recover", token: send.mock.calls[1][2] } as const;
  await db
    .update(owners)
    .set({ recoverUntil: sql`now()-interval '1 minute'` })
    .where(eq(owners.treeId, treeId));
  expect((await run(recover)).status).toBe(401);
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
    await db
      .insert(placements)
      .values({ treeId, ornamentId, slotId: slots[i].id });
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
    companion: "aspin",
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
    { appearance: { companion: "not-a-pet" } },
    { appearance: { companion: "aspin", petNames: { puspin: "Ming" } } },
    { appearance: { companion: "aspin", petNames: { aspin: "<script>" } } },
    { appearance: { companion: "aspin", petNames: { aspin: "a".repeat(15) } } },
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
  const pair = {
    ...appearance,
    companion: "both",
    petNames: { aspin: "Bantay", puspin: "Piña" },
  } as const;
  expect((await run({ ...edit, appearance: pair }, cookie)).status).toBe(200);
  expect((await open()).appearance).toEqual(pair);
  expect((await run({ ...edit, appearance: {} }, cookie)).status).toBe(200);
  expect((await open()).appearance).toEqual({});
});

it("isolates provider failures without logging private verification details", async () => {
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  const transport = vi
    .fn()
    .mockResolvedValueOnce(new Response(email, { status: 403 }))
    .mockRejectedValueOnce(new Error(email))
    .mockResolvedValueOnce(new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", transport);
  try {
    const env = {
      NEXT_PUBLIC_APP_URL: origin,
      RESEND_API_KEY: "key",
      RESEND_FROM_EMAIL: "Ornami <hello@example.org>",
    };
    const deliver = resend(env, origin);
    const token = secret();
    expect(
      await resend(env, "https://other.example")(email, "verify", token),
    ).toBe(false);
    expect(transport).not.toHaveBeenCalled();
    for (const expected of [false, false, true])
      expect(await deliver(email, "verify", token)).toBe(expected);
    expect(warn.mock.calls).toEqual([
      ["ornami.mail.configuration"],
      ["ornami.mail.delivery", 403],
      ["ornami.mail.delivery", "transport"],
    ]);
  } finally {
    warn.mockRestore();
    vi.unstubAllGlobals();
  }
});

it("uses the trusted production origin for both mail links and refuses local or mismatched origins", async () => {
  const transport = vi.fn(async () => new Response(null, { status: 200 }));
  vi.stubGlobal("fetch", transport);
  const warn = vi.spyOn(console, "warn").mockImplementation(() => {});
  try {
    const live = "https://ornami.xyz";
    const env = {
      ORNAMI_DATABASE_MODE: "production",
      NEXT_PUBLIC_APP_URL: live + "/",
      RESEND_API_KEY: "fixture",
      RESEND_FROM_EMAIL: "hello@example.org",
    };
    for (const kind of ["verify", "recover"] as const) {
      const token = secret();
      expect(await resend(env, live)(email, kind, token)).toBe(true);
      expect(transport).toHaveBeenLastCalledWith(
        "https://api.resend.com/emails",
        expect.objectContaining({
          body: expect.stringContaining(live + "/trees#" + kind + "=" + token),
        }),
      );
    }
    for (const url of [
      "http://localhost:3000",
      "https://localhost",
      "http://127.0.0.1",
      "https://[::1]",
      "http://ornami.xyz",
      "https://ornami.xyz/path",
    ]) {
      expect(
        await resend({ ...env, NEXT_PUBLIC_APP_URL: url }, new URL(url).origin)(
          email,
          "verify",
          secret(),
        ),
      ).toBe(false);
    }
    expect(
      await resend(env, "https://other.example")(email, "recover", secret()),
    ).toBe(false);
    expect(transport).toHaveBeenCalledTimes(2);
  } finally {
    warn.mockRestore();
    vi.unstubAllGlobals();
  }
});

it("replaces only the active owner's private code without needing email or signing out", async () => {
  const a = await run(create);
  const b = await run(create);
  const treeId = a.body.treeId;
  const replace = { action: "replaceCode", treeId } as const;
  const invite = await run(
    { action: "invite", treeId, enabled: true },
    a.cookie,
  );
  for (const cookie of ["", b.cookie]) {
    expect((await run(replace, cookie)).status).toBe(401);
  }
  expect(
    (await run(replace, a.cookie, { origin: "https://wrong.example" })).status,
  ).toBe(403);
  const replacement = await run(replace, a.cookie);
  expect(replacement.status).toBe(200);
  expect(replacement.raw).toBe("");
  const code = replacement.body.code;
  expect(code).toMatch(/^[\w-]{43}$/);
  expect(code).not.toBe(a.body.code);
  const [stored] = await db
    .select()
    .from(owners)
    .where(eq(owners.treeId, treeId));
  expect(stored.codeHash).toBe(await digest("code", code));
  expect(JSON.stringify(stored)).not.toContain(code);
  const opened = await run({ action: "open", treeId }, a.cookie);
  expect(opened.body.tree.inviteCode).toBe(invite.body.inviteCode);
  expect(
    JSON.stringify([
      opened.body,
      (await run({ action: "home" }, a.cookie)).body,
    ]),
  ).not.toContain(code);
  expect((await run({ action: "code", token: a.body.code })).status).toBe(401);
  expect((await run({ action: "code", token: code })).status).toBe(200);
  expect((await run(replace, a.cookie)).status).toBe(401);
  expect((await run({ action: "code", token: code })).status).toBe(401);
  expect((await run({ action: "code", token: b.body.code })).status).toBe(200);
});

it("assists one reviewed tree without granting access before verification and normal recovery", async () => {
  const { assist, locate } = await import("../../../scripts/assisted-recovery");
  await client.exec("set neon.branch_id = 'br-isolated'");
  const [{ database }] = (
    await client.query<{ database: string }>(
      "select current_database() as database",
    )
  ).rows;
  const a = await run({ ...create, name: "Synthetic review" });
  const treeId = a.body.treeId;
  const review = {
    branch: "br-isolated",
    database,
    treeId,
    caseId: "CASE-123",
    evidence: "prior-owner-record",
    email: "assisted@example.org",
  } as const;
  expect(await locate(db, review, "Synthetic review")).toMatchObject([
    { id: treeId },
  ]);
  const audit = vi.fn();
  const delivery = vi.fn().mockResolvedValue(true);
  await expect(
    assist(db, { ...review, caseId: "" }, delivery, audit),
  ).rejects.toThrow();
  await expect(
    assist(db, review, delivery, () => {
      throw Error();
    }),
  ).rejects.toThrow();
  for (const patch of [
    { branch: "br-other" },
    { database: "other" },
    { treeId: crypto.randomUUID() },
  ]) {
    expect(await assist(db, { ...review, ...patch }, delivery, audit)).toBe(
      "ineligible",
    );
  }
  expect(delivery).not.toHaveBeenCalled();
  const outcomes = await Promise.all([
    assist(db, review, delivery, audit),
    assist(db, review, delivery, audit),
  ]);
  expect(outcomes.sort()).toEqual(["accepted", "ineligible"]);
  expect(delivery).toHaveBeenCalledTimes(1);
  const [to, kind, token] = delivery.mock.calls[0];
  expect([to, kind]).toEqual([review.email, "verify"]);
  for (const sensitive of [token, to])
    expect(JSON.stringify(audit.mock.calls)).not.toContain(sensitive);
  expect(audit).toHaveBeenCalledWith(
    expect.objectContaining({ caseId: review.caseId, outcome: "accepted" }),
  );
  const open = { action: "open", treeId } as const;
  expect((await run(open, a.cookie)).status).toBe(200);
  const request = { action: "request", email: review.email } as const;
  send.mockClear();
  await run(request);
  for (const task of pending.splice(0)) await task();
  expect(send).not.toHaveBeenCalled();
  expect((await run({ action: "recover", token })).status).toBe(401);
  expect((await run({ action: "verify", token })).status).toBe(200);
  expect((await run({ action: "verify", token })).status).toBe(401);
  expect((await run(open, a.cookie)).status).toBe(200);
  expect(
    await assist(
      db,
      { ...review, email: "another@example.org" },
      delivery,
      audit,
    ),
  ).toBe("ineligible");
  await run(request);
  await pending.shift()!();
  expect(send).toHaveBeenCalledTimes(1);
  const recover = { action: "recover", token: send.mock.calls[0][2] } as const;
  const restored = await run(recover);
  expect((await run(open, restored.cookie)).status).toBe(200);
  expect((await run(open, a.cookie)).status).toBe(401);
  expect((await run(recover)).status).toBe(401);
});

it("preserves pending owner enrollment and invalidates a failed assisted email", async () => {
  const { assist } = await import("../../../scripts/assisted-recovery");
  await client.exec("set neon.branch_id = 'br-isolated'");
  const [{ database }] = (
    await client.query<{ database: string }>(
      "select current_database() as database",
    )
  ).rows;
  const a = await run(create);
  const treeId = a.body.treeId;
  const review = {
    branch: "br-isolated",
    database,
    treeId,
    caseId: "CASE-456",
    evidence: "witnessed-creation",
    email: "failed@example.org",
  } as const;
  const failed = vi.fn().mockRejectedValue(Error("provider"));
  expect(await assist(db, review, failed, vi.fn())).toBe("delivery-failed");
  expect(
    (await run({ action: "verify", token: failed.mock.calls[0][2] })).status,
  ).toBe(401);
  expect((await run({ action: "email", treeId, email }, a.cookie)).status).toBe(
    200,
  );
  expect(await assist(db, review, failed, vi.fn())).toBe("ineligible");
  expect(failed).toHaveBeenCalledTimes(1);
});
