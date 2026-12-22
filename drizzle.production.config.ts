import { defineConfig } from "drizzle-kit";
import { productionUrl } from "./scripts/admin";

export default defineConfig({
  dialect: "postgresql",
  schema: "./src/db/schema/index.ts",
  out: "./drizzle",
  dbCredentials: { url: productionUrl() },
});
