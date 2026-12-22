import "server-only";
import { eq } from "drizzle-orm";
import { runtimeDatabase } from "@/db/runtime";
import { trees } from "@/db/schema";
import { settings } from "../owner/runtime";

export async function publicName(code: string) {
  const db = await runtimeDatabase(settings);
  const [row] = await db
    .select({ name: trees.name })
    .from(trees)
    .where(eq(trees.inviteCode, code))
    .limit(1);
  return row?.name;
}
