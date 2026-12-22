import "server-only";
import { sql } from "drizzle-orm";
import type { Settings } from "@/features/owner/runtime";
import { database } from "./client";

// Preview builds must never fall back to the production Worker connection.
export async function runtimeDatabase(env: Settings) {
  if (env.PREVIEW_NEON_BRANCH_ID === undefined) return database(env);
  if (
    !env.PREVIEW_NEON_BRANCH_ID.startsWith("br-") ||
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
