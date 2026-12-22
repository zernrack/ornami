import "server-only";
import { neon } from "@neondatabase/serverless";
import { drizzle } from "drizzle-orm/neon-http";
import { postgresUrl } from "./url";

// Workers can pass their request-scoped bindings directly.
export function database(
  env: { DATABASE_URL_POOLED?: string } = {
    DATABASE_URL_POOLED: process.env.DATABASE_URL_POOLED,
  },
) {
  return drizzle(
    neon(postgresUrl("DATABASE_URL_POOLED", env.DATABASE_URL_POOLED)),
  );
}
