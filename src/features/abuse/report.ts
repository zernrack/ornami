import "server-only";
import { sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/types";
import { allow, record } from "./limits";
type Target =
  | { treeId: string; code: string; description?: string }
  | { treeId: string; placementId: string; authorized: SQL };

export async function report(
  db: Database,
  reporter: string,
  category: string,
  target: Target,
) {
  const id = "placementId" in target ? target.placementId : null;
  if (!(await allow(db, "report", reporter))) return 429;
  const guard =
    "code" in target
      ? sql`invite_code=${target.code}`
      : sql`${target.authorized} and trees.reveal_at<=now() and exists(
 select 1 from tree_ornaments p join sealed_greetings g on g.placement_id=p.id
 where p.tree_id=trees.id and p.id=${id} and g.opened_at is not null and g.reveal_at<=now())`;
  if ("authorized" in target) {
    const eligible = (await db.execute(
      sql`select 1 from trees where id=${target.treeId} and ${guard}`,
    )) as { rows: unknown[] };
    if (!eligible.rows.length) return 404;
  }
  if (!(await allow(db, "duplicate", reporter, id ?? target.treeId)))
    return 202;
  const result =
    (await db.execute(sql`insert into abuse_reports(tree_id,placement_id,category,description)
 select id,${id}::uuid,${category},${"description" in target ? target.description || null : null}
 from trees where id=${target.treeId} and ${guard} returning id`)) as {
      rows: unknown[];
    };
  if (!result.rows.length) return 404;
  record("reported");
  return 202;
}
