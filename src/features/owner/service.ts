import "server-only";
import { paintable } from "../tree/ornaments/catalog";
import { namedAppearance } from "../tree/pet-names";
import { and, eq, inArray, isNull, sql, type SQL } from "drizzle-orm";
import { greetingOperation } from "../reveal/service";
import { removablePlacement } from "../tree/persistence/commands";
import { newCode } from "../guest/service";
import { owners, trees, placements, ornaments, greetings } from "@/db/schema";
import type { Database } from "@/db/types";
import {
  availableOrnaments,
  availableThemes,
  restoreTree,
} from "../tree/persistence/queries";
import { treeThemes } from "../tree/themes";
import {
  treeInput,
  fits,
  profile,
  readFinish,
} from "../tree/persistence/validation";
import { allow, cookie, digest, secret, lifetime } from "./security";
import { clearLinks, enroll, verify, type Deliver } from "./mail";
import type { Command, Reply } from "./contract";

async function returning(db: Database, query: SQL) {
  return (await db.execute(query)) as { rows: Record<string, string>[] };
}
export class Denied extends Error {
  constructor(public status = 401) {
    super("Owner request declined");
  }
}
type Outcome = { body: Reply; cookie?: string };
const active = and(isNull(owners.revoked), sql`${owners.expires}>now()`);
function access(treeId: string, hash: string) {
  return and(eq(owners.treeId, treeId), eq(owners.sessionHash, hash), active)!;
}
async function establish(
  db: Database,
  input: Extract<Command, { action: "create" | "code" | "recover" }>,
  send: Deliver,
): Promise<Outcome> {
  const code = secret(),
    session = secret();
  const codeHash = await digest("code", code),
    sessionHash = await digest("session", session);
  const expires = sql`now()+${lifetime} * interval '1 second'`;
  let treeId: string;
  let sent: boolean | undefined;
  if (input.action === "create") {
    const season = Number(
      new Intl.DateTimeFormat("en", {
        year: "numeric",
        timeZone: "Asia/Manila",
      }).format(new Date()),
    );
    const { config } = treeInput.parse({
      name: input.name,
      themeId: input.themeId,
      season,
    });
    if (!treeThemes.some((t) => t.id === input.themeId)) throw new Denied(400);
    config.glow = input.glow;
    if (input.appearance) config.appearance = input.appearance;
    // Check the placement projection without reading any rows. An out-of-date
    // schema must fail before issuing a code for a tree that cannot be opened.
    await db.select().from(placements).limit(0);
    // Both records are created by a single PostgreSQL statement.
    const result = await returning(
      db,
      sql`
 with created as (
 insert into trees (name,theme_id,season,config)
 select ${input.name},id,${season},${JSON.stringify(config)}::jsonb from tree_themes
 where id=${input.themeId} and available and visual->>'profile'=${config.profile}
 returning id)
 insert into tree_owners(tree_id,code_hash,session_hash,expires)
 select id,${codeHash},${sessionHash},${expires} from created returning tree_id`,
    );
    if (!result.rows.length) throw new Denied(400);
    treeId = String(result.rows[0].tree_id);
    if (input.email)
      sent =
        (await enroll(db, access(treeId, sessionHash), input.email, send).catch(
          () => false,
        )) ?? false;
  } else {
    const hash = await digest(input.action, input.token);
    const condition =
      input.action === "code"
        ? eq(owners.codeHash, hash)
        : and(
            eq(owners.recoveryHash, hash),
            sql`${owners.recoverUntil}>now() and ${owners.verifiedAt} is not null`,
          );
    const [row] = await db
      .update(owners)
      .set({ ...clearLinks, codeHash, sessionHash, expires, revoked: null })
      .where(condition)
      .returning({ id: owners.treeId });
    if (!row) throw new Denied();
    treeId = row.id;
  }
  return { body: { treeId, code, sent }, cookie: cookie(treeId, session) };
}

export async function manage(
  db: Database,
  input: Exclude<Command, { action: "request" }>,
  sessions: Map<string, string>,
  send: Deliver,
): Promise<Outcome> {
  switch (input.action) {
    case "create":
    case "code":
    case "recover":
      return establish(db, input, send);
    case "verify":
      if (!(await verify(db, input.token))) throw new Denied();
      return { body: {} };
    case "home": {
      const [available, models] = await Promise.all([
        availableThemes(db),
        availableOrnaments(db),
      ]);
      const themes = treeThemes
        .filter((t) =>
          available.some((a) => a.id === t.id && a.visual?.profile === profile),
        )
        .map(({ id, name }) => ({ id, name }));
      const list = sessions.size
        ? await db
            .select({
              id: trees.id,
              name: trees.name,
              hash: owners.sessionHash,
            })
            .from(trees)
            .innerJoin(owners, eq(owners.treeId, trees.id))
            .where(
              and(active, inArray(owners.sessionHash, [...sessions.values()])),
            )
        : [];
      const records = list
        .filter((r) => sessions.get(r.id) === r.hash)
        .map(({ id, name }) => ({ id, name }));
      return {
        body: {
          themes,
          available: models.filter((o) => o.id === o.model).map((o) => o.id),
          trees: records,
          expired: sessions.size > records.length,
        },
      };
    }
  }
  const { treeId } = input;
  const hash = sessions.get(treeId);
  if (!hash) throw new Denied();
  const guard = access(treeId, hash);
  const [owner] = await db
    .select({
      verified: owners.verifiedAt,
      pending: owners.verifyUntil,
      serverNow: sql`floor(extract(epoch from now())*1000)`.mapWith(Number),
    })
    .from(owners)
    .where(guard);
  if (!owner) throw new Denied();
  // Recheck and lock the authorization row inside each mutation.
  const authorized = sql`exists(select 1 from tree_owners where ${guard} for update)`;
  const ownTree = and(eq(trees.id, treeId), authorized);
  switch (input.action) {
    case "replaceCode": {
      const code = secret();
      const [updated] = await db
        .update(owners)
        .set({ codeHash: await digest("code", code) })
        .where(guard)
        .returning({ id: owners.treeId });
      if (!updated) throw new Denied();
      return { body: { treeId, code } };
    }
    case "exportGifts": {
      // Check the complete selection in one statement, without acknowledging reads.
      const rows = await db
        .select({
          id: placements.id,
          // Private text never leaves Postgres on the compilation path.
          message: sql<
            string | null
          >`case when ${greetings.allowSharing} then ${greetings.message} end`,
          openedAt: greetings.openedAt,
        })
        .from(placements)
        .innerJoin(greetings, eq(greetings.placementId, placements.id))
        .innerJoin(trees, eq(placements.treeId, trees.id))
        .where(
          and(
            ownTree,
            eq(placements.kind, "gift"),
            inArray(placements.id, input.ids),
            sql`${greetings.openedAt} is not null and ${greetings.revealAt} <= now() and ${trees.revealAt} <= now()`,
          ),
        );
      if (rows.length !== input.ids.length) throw new Denied(404);
      const byId = new Map(rows.map((r) => [r.id, r]));
      return {
        body: {
          wishes: input.ids.map((id) => {
            const row = byId.get(id);
            if (!row?.openedAt) throw new Denied(404);
            if (row.message === null)
              return {
                allowSharing: false as const,
                openedAt: row.openedAt.toISOString(),
              };
            return {
              message: row.message,
              openedAt: row.openedAt.toISOString(),
              allowSharing: true as const,
            };
          }),
        },
      };
    }
    case "readGreeting":
    case "acknowledgeGreeting": {
      const result = await greetingOperation(db, input, authorized);
      // Same response for a sealed, removed or unrelated contribution.
      if (!result) throw new Denied(404);
      return { body: result };
    }
    case "invite": {
      for (let attempt = 0; attempt < 3; attempt++) {
        try {
          const [row] = await db
            .update(trees)
            .set({ inviteCode: input.enabled ? newCode() : null })
            .where(ownTree)
            .returning({ inviteCode: trees.inviteCode });
          if (!row) throw new Denied();
          return { body: row };
        } catch (error) {
          const cause = error instanceof Error ? (error.cause ?? error) : error;
          if (
            !cause ||
            typeof cause !== "object" ||
            !("code" in cause) ||
            cause.code !== "23505"
          )
            throw error;
        }
      }
      throw new Denied(409);
    }
    case "logout": {
      const rows = await db
        .update(owners)
        .set({ revoked: sql`now()` })
        .where(guard)
        .returning({ id: owners.treeId });
      if (!rows.length) throw new Denied();
      return { body: {}, cookie: cookie(treeId, "") };
    }
    case "email": {
      if (
        !(await allow(db, "email:" + treeId, 5)) ||
        !(await allow(db, "verify:" + input.email, 5))
      )
        throw new Denied(429);
      const sent = await enroll(db, guard, input.email, send);
      if (sent === null) throw new Denied();
      return { body: { sent } };
    }
    case "edit": {
      const themeId = input.themeId;
      if (themeId && !treeThemes.some((t) => t.id === themeId))
        throw new Denied(400);
      const compatible = themeId
        ? sql`exists(select 1 from tree_themes t where t.id=${themeId} and t.available and t.visual->>'profile'=trees.config->>'profile')`
        : undefined;
      const rows = await db
        .update(trees)
        .set({
          name: input.name,
          themeId,
          config: sql`config || ${JSON.stringify({ glow: input.glow, appearance: input.appearance })}::jsonb`,
        })
        .where(and(ownTree, compatible))
        .returning({ id: trees.id });
      if (!rows.length) throw new Denied(themeId ? 400 : 401);
      return { body: {} };
    }
    case "delete": {
      const result = await returning(
        db,
        sql`with permitted as (select tree_id from tree_owners where ${guard} for update),
 cleared as (delete from tree_ornaments where tree_id in (select tree_id from permitted))
 delete from trees where id in (select tree_id from permitted) returning id`,
      );
      if (!result.rows.length) throw new Denied();
      return { body: {}, cookie: cookie(treeId, "") };
    }
  }
  const result = await restoreTree(db, treeId);
  if (!result.ok) throw new Denied(409);
  const tree = result.value;
  if (input.action === "open") {
    const received = await db
      .select({
        id: placements.id,
        kind: placements.kind,
        finish: placements.finish,
        sender: greetings.sender,
        at: greetings.contributedAt,
        revealAt: greetings.revealAt,
        openedAt: greetings.openedAt,
        shareable: sql<boolean>`${greetings.allowSharing} and ${greetings.openedAt} is not null`,
      })
      .from(placements)
      .innerJoin(greetings, eq(greetings.placementId, placements.id))
      .where(eq(placements.treeId, treeId))
      .orderBy(sql`${placements.createdAt} desc`, placements.id);
    return {
      body: {
        tree: {
          id: tree.id,
          name: tree.name,
          themeId: tree.themeId,
          glow: tree.config.glow ?? "gold",
          appearance:
            tree.config.appearance &&
            namedAppearance(tree.config.appearance, tree.id),
          inviteCode: tree.inviteCode,
          capacity: tree.config.slotIds.length,
          serverNow: owner.serverNow,
          revealAt: tree.revealAt.toISOString(),
          received: received.map((row) => ({
            ...row,
            finish: readFinish(row.finish),
            at: row.at.toISOString(),
            revealAt: new Date(
              Math.max(tree.revealAt.getTime(), row.revealAt.getTime()),
            ).toISOString(),
            openedAt: row.openedAt?.toISOString() ?? null,
          })),
          verified: !!owner.verified,
          pending: !!owner.pending && owner.pending > new Date(),
          placements: tree.placements.flatMap(
            ({ id, slotId, ornamentId, finish }) =>
              slotId
                ? [
                    {
                      id,
                      slotId,
                      ornamentId,
                      finish: readFinish(finish),
                    },
                  ]
                : [],
          ),
        },
      },
    };
  }
  const scope = (id: string) =>
    and(eq(placements.treeId, treeId), eq(placements.id, id), authorized);
  if (input.action === "paint") {
    const [row] = await db
      .update(placements)
      .set({ finish: input.color ? { color: input.color } : null })
      .where(
        and(
          scope(input.placementId),
          eq(placements.kind, "hanging"),
          inArray(placements.ornamentId, paintable),
          isNull(placements.guestKey),
          isNull(placements.submissionKey),
          sql`not exists (select 1 from sealed_greetings where placement_id = ${placements.id})`,
        ),
      )
      .returning({ id: placements.id });
    if (!row) throw new Denied(409);
    return { body: {} };
  }
  if (input.action === "remove") {
    const target = tree.placements.find((p) => p.id === input.placementId);
    if (
      target?.kind === "gift" ||
      (target?.guestKey && target.ornamentId === "gift")
    )
      throw new Denied(403);
    const rows = await db
      .delete(placements)
      .where(and(scope(input.placementId), removablePlacement))
      .returning({ id: placements.id });
    if (!rows.length) throw new Denied(409);
    return { body: {} };
  }
  const model =
    input.action === "add"
      ? input.ornamentId
      : tree.placements.find(
          (p) => p.kind === "hanging" && p.id === input.placementId,
        )?.ornamentId;
  if (!model || !fits(tree.config, model, input.slotId)) throw new Denied(400);
  const fields = {
    id: placements.id,
    slotId: placements.slotId,
    ornamentId: placements.ornamentId,
  };
  try {
    if (input.action === "add") {
      const rows = await returning(
        db,
        sql`insert into tree_ornaments(tree_id,ornament_id,slot_id)
 select ${treeId}::uuid,id,${input.slotId} from ${ornaments} where id=${model} and available and model=id and ${authorized}
 on conflict(tree_id,slot_id) do nothing returning id`,
      );
      if (!rows.rows.length) throw new Denied(409);
      return {
        body: {
          placement: {
            id: String(rows.rows[0].id),
            ornamentId: model,
            slotId: input.slotId,
          },
        },
      };
    }
    const [placement] = await db
      .update(placements)
      .set({ slotId: input.slotId })
      .where(scope(input.placementId))
      .returning(fields);
    if (!placement?.slotId) throw new Denied(409);
    return { body: { placement: { ...placement, slotId: placement.slotId } } };
  } catch (error) {
    const cause = error instanceof Error ? (error.cause ?? error) : error;
    if (
      cause &&
      typeof cause === "object" &&
      "code" in cause &&
      cause.code === "23505"
    )
      throw new Denied(409);
    throw error;
  }
}
