import { drizzle } from "drizzle-orm/neon-http";
import { adminUrl } from "./admin";
import { seedCatalog } from "./catalog";

if (
  process.env.ORNAMI_DB_TARGET !== "development" ||
  process.env.NODE_ENV === "production"
) {
  throw new Error(
    "Verify the direct development URL and set ORNAMI_DB_TARGET=development",
  );
}
const url = adminUrl();
try {
  await seedCatalog(drizzle(url));
} catch {
  throw new Error(
    "Development seed failed. Check database connectivity and migrations.",
  );
}
