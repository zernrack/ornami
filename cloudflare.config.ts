import { bindings, defineConfig, defineWorker } from "cf/config";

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
      ASSETS: bindings.assets(),
      IMAGES: bindings.images(),
      VINEXT_KV_CACHE: bindings.kv(),
      DATABASE_URL_POOLED: bindings.secret(),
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
