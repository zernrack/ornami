import { config } from "dotenv";
import { postgresUrl } from "../src/db/url";

export function adminUrl() {
  config({ path: ".env.local", quiet: true });
  if (process.env.ORNAMI_DB_TARGET === "production")
    throw Error("Use the dedicated production config");
  return postgresUrl("DATABASE_URL", process.env.DATABASE_URL);
}

// No development fallback or implicit .env.local loading in the production path.
export function productionUrl() {
  if (process.env.ORNAMI_DB_TARGET !== "production")
    throw Error("Set ORNAMI_DB_TARGET=production only after release approval");
  return postgresUrl(
    "DATABASE_URL_PRODUCTION",
    process.env.DATABASE_URL_PRODUCTION,
  );
}
