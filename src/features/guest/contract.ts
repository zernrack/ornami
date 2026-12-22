import { category, description } from "../abuse/contract";
import { z } from "zod";
import { finish, ornamentId } from "../tree/persistence/validation";
import type { Appearance, Glow } from "../tree/themes";
import type { Placement } from "../tree/ornaments/editor";

export const alphabet = "ABCDEFGHJKLMNPQRSTUVWXYZ23456789";
export const invite = z
  .string()
  .trim()
  .max(24)
  .transform((s) => s.toUpperCase().replace(/[ -]/g, ""))
  .pipe(z.string().regex(/^[A-HJ-NP-Z2-9]{12}$/));
export function displayCode(code: string) {
  return code.match(/.{4}/g)?.join("-") ?? "";
}

export const message = z
  .string()
  .trim()
  .min(1)
  .max(500)
  .refine((s) => !/\p{Cc}/u.test(s.replace(/[\r\n\t]/g, "")));
const fields = {
  action: z.literal("contribute"),
  code: invite,
  submissionId: z.uuid(),
  ornamentId,
  finish: finish.optional(),

  sender: z
    .string()
    .trim()
    .max(60)
    .regex(/^[^\p{Cc}]*$/u)
    .optional(),
  message,
  challenge: z.string().min(1).max(2048).optional(),
};
export const contribution = z.union([
  z.strictObject({
    ...fields,
    kind: z.literal("hanging").optional(),
    slotId: z.string().min(1).max(64),
  }),
  z.strictObject({ ...fields, kind: z.literal("gift") }),
]);
export const guestRequest = z.union([
  z.strictObject({ action: z.literal("visit"), code: invite }),
  z.strictObject({
    action: z.literal("report"),
    code: invite,
    category,
    description,
    challenge: z.string().min(1).max(2048),
  }),
  contribution,
]);
export type Contribution = z.infer<typeof contribution>;
export interface PublicTree {
  paused?: boolean;
  revealAt: string;
  themeId: string;
  name: string;
  glow: Glow;
  appearance?: Appearance;
  slotIds: string[];
  available: Placement["ornamentId"][];
  placements: Pick<Placement, "slotId" | "ornamentId" | "finish">[];
  giftFinishes?: (Placement["finish"] | null)[];
  giftCount: number;
  limitReached: boolean;
  ownGift: boolean;
  contributed: boolean;
  siteKey?: string;
}
