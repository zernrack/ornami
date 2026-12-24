import "server-only";
import { and, eq, sql, type SQL } from "drizzle-orm";
import type { Database } from "@/db/types";
import { greetings } from "@/db/schema";
import type { Command } from "../owner/contract";

// The authenticated tree and both reveal instants must match in the same
// statement that reads text or acknowledges receipt. Never trust a client clock.
export async function greetingOperation(
  db: Database,
  command: Extract<Command, { action: "readGreeting" | "acknowledgeGreeting" }>,
  authorized: SQL,
) {
  const eligible = and(
    authorized,
    eq(greetings.placementId, command.placementId),
    sql`${greetings.revealAt} <= now()`,
    sql`exists (select 1 from tree_ornaments p join trees t on t.id=p.tree_id
     where p.id=${greetings.placementId} and t.id=${command.treeId} and t.reveal_at <= now())`,
  );
  if (command.action === "readGreeting") {
    const [card] = await db
      .select({
        sender: greetings.sender,
        message: greetings.message,
        allowSharing: greetings.allowSharing,
        openedAt: greetings.openedAt,
      })
      .from(greetings)
      .where(eligible);
    return card
      ? {
          card: {
            sender: card.sender,
            message: card.message,
            allowSharing: card.allowSharing,
            openedAt: card.openedAt?.toISOString() ?? null,
          },
        }
      : null;
  }
  // A lost read response must not mark the greeting opened. Recheck permissions
  // on acknowledgement, and preserve the first timestamp even across races.
  const [row] = await db
    .update(greetings)
    .set({ openedAt: sql`coalesce(${greetings.openedAt},now())` })
    .where(eligible)
    .returning({ openedAt: greetings.openedAt });
  return row?.openedAt ? { openedAt: row.openedAt.toISOString() } : null;
}
