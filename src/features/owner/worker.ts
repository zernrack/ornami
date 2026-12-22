import "server-only";
// @ts-expect-error Cloudflare supplies this native module only in workerd.
import { env } from "cloudflare:workers";
import type { Settings } from "./runtime";
export const settings: Settings = env;
