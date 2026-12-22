import { bindings, defineConfig, defineWorker } from "cf/config";

import { checkout, workerTarget } from "./scripts/worker-target.ts";

export default defineConfig((context) => {
  const target = workerTarget(process.env, context, checkout());
  const preview = !target.production;
  return {
    worker: defineWorker({
      // Only native Preview uploads may share the production Worker name.
      name:
        target.production || context.isPreview ? "ornami" : "ornami-preview",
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
        VINEXT_KV_CACHE: bindings.kv(target.kv ? { id: target.kv } : undefined),
        ...(preview
          ? {
              PREVIEW_NEON_BRANCH_ID: bindings.text(target.branchId),
              PREVIEW_DATABASE_URL_POOLED: bindings.secret(),
            }
          : { DATABASE_URL_POOLED: bindings.secret() }),
        ABUSE_HMAC_KEY: bindings.secret(),
        RESEND_API_KEY: bindings.secret(),
        RESEND_FROM_EMAIL: bindings.secret(),
        NEXT_PUBLIC_APP_URL: bindings.text(target.origin),
        ...(target.siteKey
          ? {
              NEXT_PUBLIC_TURNSTILE_SITE_KEY: bindings.text(target.siteKey),
              TURNSTILE_SECRET_KEY: bindings.secret(),
            }
          : {}),
      },
    }),
  };
});
