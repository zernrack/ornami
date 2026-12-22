import { drizzle } from "drizzle-orm/neon-http";
import { sql } from "drizzle-orm";
import { productionUrl } from "./admin";
import { catalogInsert, themeRows, ornamentRows } from "./catalog";
import { themes, ornaments } from "../src/db/schema";

const [action, branch, database, ...extra] = process.argv.slice(2);
if (
  !["check", "apply"].includes(action) ||
  !/^br-[a-z0-9-]+$/.test(branch) ||
  !database ||
  extra.length
) {
  throw Error(
    "Expected check or apply followed by the verified Neon branch ID and database name.",
  );
}
const db = drizzle(productionUrl());
try {
  const target = await db.execute(
    sql`select 1 where current_setting('neon.branch_id') = ${branch} and current_database() = ${database}`,
  );
  if (!target.rows.length) {
    console.error(
      "Target mismatch. Check the direct URL against the approved branch and database.",
    );
    process.exitCode = 1;
  } else {
    if (action === "apply") {
      const result = await db.execute(catalogInsert(branch, database));
      if (!result.rows.length) throw Error();
      console.log("Inserted", result.rows[0]);
    }
    const existingThemes = await db.select().from(themes);
    const existingOrnaments = await db.select().from(ornaments);
    for (const { id, visual } of themeRows) {
      const row = existingThemes.find((t) => t.id === id);
      console.log(
        id,
        !row
          ? "missing"
          : !row.available
            ? "disabled"
            : row.visual?.profile !== visual.profile
              ? "profile mismatch"
              : "available",
      );
    }
    for (const { id } of ornamentRows) {
      const row = existingOrnaments.find((o) => o.id === id);
      console.log(
        id,
        !row
          ? "missing"
          : !row.available
            ? "disabled"
            : row.model !== id
              ? "model mismatch"
              : "available",
      );
    }
  }
} catch {
  console.error(
    "Catalog operation failed. Verify connectivity, permissions and schema. Run check before retrying.",
  );
  process.exitCode = 1;
}
