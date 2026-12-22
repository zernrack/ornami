import { readFileSync } from "node:fs";
import { neon } from "@neondatabase/serverless";
import { adminUrl, productionUrl } from "./admin";

async function report() {
  const [target, ...extra] = process.argv.slice(2);
  if (extra.length || (target && target !== "--production")) {
    throw Error("Unexpected analytics argument");
  }
  const production = target === "--production";
  const sql = neon(production ? productionUrl() : adminUrl());
  const query = readFileSync(
    new URL("./analytics.sql", import.meta.url),
    "utf8",
  );
  const [rows] = await sql.transaction([sql.query(query)], { readOnly: true });
  console.log(
    production ? "Production · Manila time" : "Development · Manila time",
  );
  console.table(rows);
}

report().catch(() => {
  console.error(
    "Analytics unavailable. Check the target, direct database connection and read permissions.",
  );
  process.exitCode = 1;
});
