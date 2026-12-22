import { defineConfig } from "drizzle-kit";
import { adminUrl } from "./scripts/admin";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  ...(process.argv.includes("generate")
    ? {}
    : { dbCredentials: { url: adminUrl() } }),
});
