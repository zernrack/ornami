import { appendFileSync, mkdirSync } from "node:fs";
import { homedir, userInfo } from "node:os";
import { join } from "node:path";
import { createInterface } from "node:readline/promises";
import { drizzle } from "drizzle-orm/neon-http";
import { resend } from "../src/features/owner/mail";
import { adminUrl, productionUrl } from "./admin";
import {
  assist,
  locate,
  reviewSchema,
  targetSchema,
  type Audit,
} from "./assisted-recovery";

const audit: Audit = (event) => {
  const dir = join(homedir(), ".ornami");
  mkdirSync(dir, { recursive: true, mode: 0o700 });
  appendFileSync(
    join(dir, "recovery.jsonl"),
    JSON.stringify({
      at: new Date().toISOString(),
      operator: userInfo().username,
      ...event,
    }) + "\n",
    { mode: 0o600, flush: true },
  );
};

async function main() {
  const [action, branch, database, ...extra] = process.argv.slice(2);
  if (
    !["find", "send"].includes(action) ||
    extra.length ||
    !process.stdin.isTTY ||
    !process.stdout.isTTY
  ) {
    console.error(
      "Use an interactive terminal: bun run admin:recovery <find|send> <branch-id> <database>",
    );
    process.exitCode = 1;
    return;
  }
  const target = targetSchema.parse({ branch, database });
  const production = process.env.ORNAMI_DB_TARGET === "production";
  if (action === "send" && !production) {
    console.error("Sending requires an explicitly approved production target.");
    process.exitCode = 1;
    return;
  }
  const db = drizzle(production ? productionUrl() : adminUrl());
  const terminal = createInterface({
    input: process.stdin,
    output: process.stdout,
  });
  try {
    console.log(production ? "Production" : "Development", branch, database);
    if (action === "find") {
      const name = (await terminal.question("Exact tree name: ")).trim();
      if (!name || name.length > 70) throw Error();
      const rows = await locate(db, target, name);
      if (!rows.length || rows.length > 10) {
        console.log("Check target and name. No match or too many results.");
        return;
      }
      console.table(rows);
      console.log(
        "These are lookup results only. Never accept public information as ownership evidence.",
      );
      return;
    }
    const origin = "https://ornami.xyz";
    if (
      process.env.NEXT_PUBLIC_APP_URL?.replace(/\/$/, "") !== origin ||
      !process.env.RESEND_FROM_EMAIL?.trim() ||
      !process.env.RESEND_API_KEY?.trim()
    ) {
      console.error("Check production app origin and Resend configuration.");
      process.exitCode = 1;
      return;
    }
    console.log(
      "Stop unless an independent, pre-existing record or firsthand knowledge of creation ties this claimant to this exact tree. A name, link or screenshot is insufficient.",
    );
    const review = reviewSchema.parse({
      ...target,
      caseId: await terminal.question("Reviewed support case (CASE-number): "),
      evidence: await terminal.question(
        "Evidence (prior-owner-record or witnessed-creation): ",
      ),
      treeId: await terminal.question("Reviewed tree UUID: "),
      email: (await terminal.question("Approved recipient email: ")).trim(),
    });
    if (
      (await terminal.question("Re-enter recipient email: "))
        .trim()
        .toLowerCase() !== review.email
    )
      throw Error();
    const confirmation = "APPROVE " + review.caseId + " " + review.treeId;
    if (
      (await terminal.question(
        "Confirm ownership review and send verification. Type " +
          confirmation +
          " to proceed: ",
      )) !== confirmation
    )
      throw Error();
    const deliver = resend(
      {
        ORNAMI_DATABASE_MODE: "production",
        NEXT_PUBLIC_APP_URL: origin,
        RESEND_FROM_EMAIL: process.env.RESEND_FROM_EMAIL,
        RESEND_API_KEY: process.env.RESEND_API_KEY,
      },
      origin,
    );
    const result = await assist(db, review, deliver, audit);
    if (result !== "accepted") process.exitCode = 1;
    console.log(
      result === "accepted"
        ? "Verification accepted for delivery. After verifying, request normal email recovery on /trees."
        : result,
    );
  } finally {
    terminal.close();
  }
}
main().catch(() => {
  console.error(
    "Stopped. Check configuration, review details and audit log before retrying.",
  );
  process.exitCode = 1;
});
