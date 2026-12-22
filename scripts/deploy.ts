import { spawnSync } from "node:child_process";
import { checkout, workerTarget } from "./worker-target";

// Accept no CLI passthrough. Rebuild on every upload so a previous target's
// output cannot be reused accidentally.
const [action, ...extra] = process.argv.slice(2);
if (extra.length || (action !== "release" && action !== "preview")) {
  throw Error(
    "Choose preview:vinext or explicitly authorize deploy:vinext release",
  );
}
const preview = action === "preview";
const target = workerTarget(process.env, { isPreview: preview }, checkout());
if (!preview && !target.production)
  throw Error("Release refused outside production. Use preview:vinext.");
const result = spawnSync(
  "vinext-cloudflare",
  preview ? ["previews", "deploy"] : ["deploy"],
  { stdio: "inherit" },
);
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
