import { paints, trims, patterns } from "../ornaments/finish";
import { nameLimit } from "../pet-names";
import { petKinds } from "../pet-motion";
import { z } from "zod";
import { slots, slotMap } from "../ornaments/anchors";
import { catalog, ornament, type OrnamentId } from "../ornaments/catalog";
import {
  bases,
  companions,
  environments,
  lightStyles,
  toppers,
} from "../themes";
function option<T extends object>(choices: T) {
  return z.enum(Object.keys(choices) as (keyof T & string)[]);
}
export const finish = z
  .strictObject({
    color: option(paints).optional(),
    trim: option(trims).optional(),
    pattern: z.enum(patterns).optional(),
  })
  .refine((value) => Object.keys(value).length > 0);
export function readFinish(value: unknown) {
  return finish.safeParse(value).data;
}
export const glow = option(lightStyles);
const petName = z
  .string()
  .trim()
  .min(1)
  .max(nameLimit)
  .regex(/^[\p{L}\p{N}][\p{L}\p{M}\p{N} ’'-]*$/u);
export const appearance = z
  .strictObject({
    petNames: z
      .strictObject({ aspin: petName.optional(), puspin: petName.optional() })
      .optional(),
    companion: option(companions).optional(),
    topper: option(toppers).optional(),
    base: option(bases).optional(),
    environment: option(environments).optional(),
  })
  .refine((value) =>
    petKinds("both").every(
      (kind) =>
        !value.petNames?.[kind] ||
        petKinds(value.companion ?? "none").includes(kind),
    ),
  );
export const profile = "pasko-v1";
const slotId = z.string().refine((id) => slotMap.has(id));
export const configuration = z.strictObject({
  profile: z.literal(profile),
  glow: glow.optional(),
  appearance: appearance.optional(),
  slotIds: z
    .array(slotId)
    .min(1)
    .max(slots.length)
    .refine((ids) => new Set(ids).size === ids.length),
});
export type TreeConfig = z.infer<typeof configuration>;
export const treeInput = z.strictObject({
  name: z.string().trim().min(1).max(100),
  season: z.number().int().min(1).max(9999),
  themeId: z.string().min(1),
  config: configuration.default((): TreeConfig => ({
    profile,
    slotIds: slots.map((s) => s.id),
  })),
});
export const ornamentId = z.enum(catalog.map((item) => item.id));
export function fits(config: TreeConfig, id: OrnamentId, slot: string) {
  return (
    config.slotIds.includes(slot) &&
    slotMap.get(slot)?.surface === ornament(id).surface
  );
}

export type Failure =
  | "invalid_tree"
  | "invalid_theme"
  | "invalid_ornament"
  | "invalid_slot"
  | "not_found"
  | "slot_taken";
export function fail(error: Failure) {
  return { ok: false, error } as const;
}
export function success<T>(value: T) {
  return { ok: true, value } as const;
}
