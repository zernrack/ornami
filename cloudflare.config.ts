import { bindings, defineConfig, defineWorker } from "cf/config";

const branch = process.env.WORKERS_CI_BRANCH;
// Unknown build contexts default to preview. A branch can never opt itself into main.
const preview =
  process.env.ORNAMI_PREVIEW === "1" ||
  (branch ? branch !== "main" : process.env.ORNAMI_RELEASE !== "production");

export default defineConfig({
  worker: defineWorker({
    name: "ornami",
    entrypoint: "vinext/server/fetch-handler",
    compatibilityDate: "2026-12-22",
    assets: {
      htmlHandling: "none",
      notFoundHandling: "none",
      runWorkerFirst: ["/*", "!/_next/static/*", "!/*/_next/static/*"],
    },
    env: {
      ORNAMI_DATABASE_MODE: bindings.text(preview ? "preview" : "production"),
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv(),
      ...(preview
        ? {
            PREVIEW_NEON_BRANCH_ID: bindings.text(
              process.env.PREVIEW_NEON_BRANCH_ID ?? "",
            ),
            PREVIEW_DATABASE_URL_POOLED: bindings.secret(),
          }
        : { DATABASE_URL_POOLED: bindings.secret() }),
      RESEND_API_KEY: bindings.secret(),
      RESEND_FROM_EMAIL: bindings.secret(),
      NEXT_PUBLIC_APP_URL: bindings.text(process.env.NEXT_PUBLIC_APP_URL ?? ""),
      ...(process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY
        ? {
            NEXT_PUBLIC_TURNSTILE_SITE_KEY: bindings.text(
              process.env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
            ),
            TURNSTILE_SECRET_KEY: bindings.secret(),
          }
        : {}),
    },
  }),
});
