import { config } from "dotenv";
import { postgresUrl } from "../src/db/url";

export function adminUrl() {
  config({ path: ".env.local", quiet: true });
  return postgresUrl("DATABASE_URL", process.env.DATABASE_URL);
}
