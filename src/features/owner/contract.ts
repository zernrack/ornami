import { paints } from "../tree/ornaments/finish";
import { z } from "zod";
import type { Appearance } from "../tree/themes";
import { ornamentId, appearance, glow } from "../tree/persistence/validation";
import type { Placement } from "../tree/ornaments/editor";

const email = z
  .email()
  .max(254)
  .transform((s) => s.toLowerCase());
const name = z
  .string()
  .trim()
  .min(1)
  .max(70)
  .regex(/^[^\p{Cc}]+$/u);
const treeId = z.uuid();
const token = z.string().regex(/^[\w-]{43}$/);
const slotId = z.string().max(64);

export const giftGifLimit = 12;
export const requests = z.discriminatedUnion("action", [
  z.strictObject({ action: z.literal("home") }),
  z.strictObject({
    action: z.literal("create"),
    name,
    themeId: z.string().max(80),
    glow,
    appearance: appearance.optional(),
    email: email.optional(),
  }),
  z.strictObject({ action: z.literal("code"), token }),
  z.strictObject({ action: z.literal("request"), email }),
  z.strictObject({ action: z.literal("verify"), token }),
  z.strictObject({ action: z.literal("recover"), token }),
  z.strictObject({ action: z.literal("email"), treeId, email }),
  z.strictObject({ action: z.literal("replaceCode"), treeId }),
  z.strictObject({ action: z.literal("open"), treeId }),
  z.strictObject({
    action: z.literal("exportGifts"),
    treeId,
    ids: z
      .array(z.uuid())
      .min(1)
      .max(giftGifLimit)
      .refine((ids) => new Set(ids).size === ids.length),
  }),
  z.strictObject({
    action: z.literal("readGreeting"),
    treeId,
    placementId: z.uuid(),
  }),
  z.strictObject({
    action: z.literal("acknowledgeGreeting"),
    treeId,
    placementId: z.uuid(),
  }),
  z.strictObject({ action: z.literal("invite"), treeId, enabled: z.boolean() }),
  z.strictObject({
    action: z.literal("edit"),
    treeId,
    name,
    glow,
    appearance: appearance.optional(),
    themeId: z.string().min(1).max(80).optional(),
  }),
  z.strictObject({
    action: z.literal("delete"),
    treeId,
    confirmation: z.literal("DELETE"),
  }),
  z.strictObject({ action: z.literal("logout"), treeId }),
  z.strictObject({ action: z.literal("add"), treeId, ornamentId, slotId }),
  z.strictObject({
    action: z.literal("paint"),
    treeId,
    placementId: z.uuid(),
    color: z.enum(Object.keys(paints) as (keyof typeof paints)[]).nullable(),
  }),
  z.strictObject({
    action: z.literal("move"),
    treeId,
    placementId: z.uuid(),
    slotId,
  }),
  z.strictObject({
    action: z.literal("remove"),
    treeId,
    placementId: z.uuid(),
  }),
]);
export type Command = z.input<typeof requests>;
export type Glow = z.infer<typeof glow>;
export interface Summary {
  id: string;
  name: string;
}
export interface ManagedTree extends Summary {
  themeId: string;
  glow: Glow;
  appearance?: Appearance;
  placements: Placement[];
  inviteCode: string | null;
  capacity: number;
  serverNow: number;
  revealAt: string;
  received: {
    shareable?: boolean;
    finish?: Placement["finish"];
    kind: "gift" | "hanging";
    id: string;
    sender: string | null;
    at: string;
    revealAt: string;
    openedAt: string | null;
  }[];
  verified: boolean;
  pending: boolean;
}
export interface GreetingCardData {
  allowSharing: boolean;
  sender: string | null;
  message: string;
  openedAt: string | null;
}
export interface Reply {
  wishes?: (
    | { allowSharing: true; openedAt: string; message: string }
    | { allowSharing: false; openedAt: string }
  )[];
  card?: GreetingCardData;
  openedAt?: string;
  themes?: Summary[];
  available?: Placement["ornamentId"][];
  trees?: Summary[];
  tree?: ManagedTree;
  treeId?: string;
  code?: string;
  inviteCode?: string | null;
  sent?: boolean;
  placement?: Placement;
  siteKey?: string;
  expired?: boolean;
}
export const challenged = [
  "create",
  "code",
  "request",
  "email",
  "recover",
  "verify",
];
