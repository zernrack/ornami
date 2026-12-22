import "server-only";
import { headers } from "next/headers";
import { allow, source } from "../abuse/limits";
import { eq } from "drizzle-orm";
import { runtimeDatabase } from "@/db/runtime";
import { trees } from "@/db/schema";
import { settings } from "../owner/runtime";

export async function publicName(code: string) {
  const db = await runtimeDatabase(settings);
  if (!(await allow(db, "visit", source(await headers())))) return undefined;
  const [row] = await db
    .select({ name: trees.name })
    .from(trees)
    .where(eq(trees.inviteCode, code))
    .limit(1);
  return row?.name;
}
