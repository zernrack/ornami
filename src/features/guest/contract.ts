import { z } from "zod";
import { ornamentId } from "../tree/persistence/validation";
import type { Glow } from "../owner/contract";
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
export const contribution = z.strictObject({
  action: z.literal("contribute"),
  code: invite,
  submissionId: z.uuid(),
  ornamentId,
  slotId: z.string().min(1).max(64),
  sender: z
    .string()
    .trim()
    .max(60)
    .regex(/^[^\p{Cc}]*$/u)
    .optional(),
  message,
  challenge: z.string().min(1).max(2048).optional(),
});
export const guestRequest = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("visit"), code: invite }),
  contribution,
]);
export type Contribution = z.infer<typeof contribution>;
export interface PublicTree {
  name: string;
  glow: Glow;
  slotIds: string[];
  available: Placement["ornamentId"][];
  placements: Pick<Placement, "slotId" | "ornamentId">[];
  contributed: boolean;
  siteKey?: string;
}
