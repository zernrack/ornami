import { spawnSync } from "node:child_process";
import { checkout, deploymentArgs } from "./worker-target";

// Accept no CLI passthrough. Rebuild on every upload so a previous target's
// output cannot be reused accidentally.
const args = deploymentArgs(process.argv.slice(2), process.env, checkout());
const result = spawnSync("vinext-cloudflare", args, { stdio: "inherit" });
if (result.error) throw result.error;
process.exitCode = result.status ?? 1;
