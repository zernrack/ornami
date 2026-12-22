import { execFileSync } from "node:child_process";

type Environment = Record<string, string | undefined>;
type Context = { isPreview: boolean; mode?: string };

export function checkout() {
  try {
    return execFileSync("git", ["branch", "--show-current"], {
      encoding: "utf8",
      stdio: ["ignore", "pipe", "ignore"],
    }).trim();
  } catch {
    return undefined;
  }
}

function required(env: Environment, key: string) {
  const value = env[key];
  if (!value?.trim()) throw Error("Missing build setting " + key);
  if (value.trim() !== value) throw Error("Invalid build setting " + key);
  return value;
}
function namespace(env: Environment, key: string) {
  const id = required(env, key);
  if (!/^[0-9a-f]{32}$/i.test(id))
    throw Error("Invalid KV namespace ID for " + key);
  return id.toLowerCase();
}

export function workerTarget(
  env: Environment,
  ctx: Context,
  gitBranch?: string,
) {
  const branch = env.WORKERS_CI_BRANCH;
  const forcedPreview =
    ctx.isPreview ||
    ctx.mode === "preview" ||
    env.ORNAMI_PREVIEW === "1" ||
    env.CLOUDFLARE_PREVIEW_BUILD === "true";
  const manual = env.ORNAMI_RELEASE === "production" && !env.WORKERS_CI;
  const deployed = Boolean(branch || forcedPreview || manual || env.WORKERS_CI);
  // Vite also defaults ordinary builds to production mode. It never grants release authority.
  const production =
    !forcedPreview &&
    (!ctx.mode || ctx.mode === "production") &&
    (branch ? branch === "main" : manual);
  if (
    production &&
    ((gitBranch && gitBranch !== "main") || (!branch && gitBranch !== "main"))
  ) {
    throw Error(
      "Production requires a main checkout or a detached main Workers Build",
    );
  }
  if (!deployed)
    return {
      production: false,
      origin: env.NEXT_PUBLIC_APP_URL ?? "",
      siteKey: env.NEXT_PUBLIC_TURNSTILE_SITE_KEY,
      branchId: env.PREVIEW_NEON_BRANCH_ID ?? "",
      kv: undefined,
    };
  const origin = required(env, "NEXT_PUBLIC_APP_URL");
  const url = URL.canParse(origin) ? new URL(origin) : null;
  if (
    !url ||
    // Preserve the exact binding text for Cloudflare drift comparison.
    (url.origin !== origin && url.origin + "/" !== origin) ||
    url.protocol !== "https:" ||
    ["localhost", "127.0.0.1", "[::1]"].includes(url.hostname)
  )
    throw Error(
      "NEXT_PUBLIC_APP_URL must be a deployed HTTPS origin with no path, credentials, query or fragment",
    );
  const siteKey = required(env, "NEXT_PUBLIC_TURNSTILE_SITE_KEY");
  if (!/^[\w-]+$/.test(siteKey) || /^[123]x0+(AA|BB|FF)$/.test(siteKey))
    throw Error("Invalid NEXT_PUBLIC_TURNSTILE_SITE_KEY for deployment");
  if (
    !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(
      required(env, "NEXT_PUBLIC_SUPPORT_EMAIL"),
    )
  )
    throw Error("Invalid NEXT_PUBLIC_SUPPORT_EMAIL");
  const live = namespace(env, "VINEXT_KV_PRODUCTION_ID");
  const kv = production ? live : namespace(env, "VINEXT_KV_PREVIEW_ID");
  if (!production && live === kv)
    throw Error("Preview KV must differ from production KV");
  const branchId = production ? "" : required(env, "PREVIEW_NEON_BRANCH_ID");
  if (!production && !/^br-[a-z0-9-]+$/.test(branchId))
    throw Error("Invalid PREVIEW_NEON_BRANCH_ID");
  return { production, origin, siteKey, kv, branchId };
}

// Workers Builds invokes the dashboard command without positional arguments.
// Reuse the binding decision so a Preview can only use the native Preview CLI.
export function deploymentArgs(
  args: string[],
  env: Environment,
  gitBranch?: string,
) {
  const [action] = args;
  const automatic =
    args.length === 0 &&
    env.WORKERS_CI === "1" &&
    env.WORKERS_CI_BRANCH?.trim();
  if (
    !automatic &&
    (args.length !== 1 || (action !== "release" && action !== "preview"))
  ) {
    throw Error("Use preview:vinext or explicitly authorize a manual release.");
  }

  const target = workerTarget(
    env,
    { isPreview: action === "preview" },
    gitBranch,
  );
  if (action === "release" && !target.production)
    throw Error("Release refused outside production. Use preview:vinext.");
  return target.production ? ["deploy"] : ["previews", "deploy"];
}
