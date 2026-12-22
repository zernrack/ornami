export function postgresUrl(
  key: "DATABASE_URL_PRODUCTION" | "DATABASE_URL" | "DATABASE_URL_POOLED",
  value?: string,
) {
  if (!value?.trim()) throw new Error(`Missing ${key}`);
  const url = URL.canParse(value) ? new URL(value) : null;
  if (
    !url ||
    !["postgres:", "postgresql:"].includes(url.protocol) ||
    !url.hostname ||
    !url.username ||
    url.pathname.length < 2
  ) {
    throw new Error(`Invalid PostgreSQL URL for ${key}`);
  }
  if (
    url.hostname.endsWith(".neon.tech") &&
    url.hostname.split(".")[0].endsWith("-pooler") !==
      (key === "DATABASE_URL_POOLED")
  ) {
    throw new Error(`Wrong Neon endpoint for ${key}`);
  }
  return value;
}
