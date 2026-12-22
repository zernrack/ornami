import { z } from "zod";
export const categories = [
  "Spam",
  "Harassment",
  "Inappropriate content",
  "Impersonation",
  "Privacy concerns",
  "Other concerns",
] as const;
export const category = z.enum(categories);
export const description = z
  .string()
  .trim()
  .max(500)
  .regex(/^[^\p{Cc}]*$/u)
  .optional();
