import "server-only";
import { sql } from "drizzle-orm";
import type { Settings } from "@/features/owner/runtime";
import { database } from "./client";

// Preview builds must never fall back to the production Worker connection.
export async function runtimeDatabase(env: Settings) {
  const mode = env.ORNAMI_DATABASE_MODE;
  const preview =
    env.PREVIEW_NEON_BRANCH_ID !== undefined ||
    env.PREVIEW_DATABASE_URL_POOLED !== undefined;
  if (mode !== undefined && mode !== (preview ? "preview" : "production"))
    throw Error("Database mode mismatch");
  if (!preview) return database(env);
  if (
    env.DATABASE_URL_POOLED !== undefined ||
    !env.PREVIEW_NEON_BRANCH_ID?.startsWith("br-") ||
    !env.PREVIEW_DATABASE_URL_POOLED
  )
    throw new Error("Preview database unavailable");
  const db = database({ DATABASE_URL_POOLED: env.PREVIEW_DATABASE_URL_POOLED });
  const result = await db.execute(
    sql`select current_setting('neon.branch_id') as id`,
  );
  if (result.rows[0]?.id !== env.PREVIEW_NEON_BRANCH_ID)
    throw new Error("Preview database mismatch");
  return db;
}
