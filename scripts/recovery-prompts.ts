import type { z } from "zod";
import { reviewSchema } from "./assisted-recovery";

type Ask = (prompt: string) => Promise<string>;

export async function promptReview(
  ask: Ask,
  report: (message: string) => void,
) {
  const fields = reviewSchema.shape;
  async function read<T>(
    prompt: string,
    schema: z.ZodType<T>,
    error: string,
    normalize: (value: string) => string = (value) => value,
  ) {
    while (true) {
      const value = (await ask(prompt)).trim();
      if (value.toLowerCase() === "cancel") return null;
      const result = schema.safeParse(normalize(value));
      if (result.success) return result.data;
      report(error);
    }
  }

  const caseId = await read(
    "Reviewed case number (e.g. 123 or CASE-123): ",
    fields.caseId,
    "Enter 1–16 digits, optionally prefixed with CASE-.",
    (value) => (/^\d+$/.test(value) ? "CASE-" + value : value.toUpperCase()),
  );
  if (!caseId) return null;

  report(
    "prior-owner-record — a trusted record links this person to this tree before the loss.",
  );
  report(
    "witnessed-creation — you personally saw this person create this exact tree.",
  );
  const evidence = await read(
    "Evidence category: ",
    fields.evidence,
    "Enter prior-owner-record or witnessed-creation. If neither applies, type cancel.",
  );
  if (!evidence) return null;
  const treeId = await read(
    "Reviewed tree UUID: ",
    fields.treeId,
    "Enter the full tree UUID from find, not the public invite code.",
  );
  if (!treeId) return null;

  const invalidEmail = "Enter a valid email address of at most 254 characters.";
  while (true) {
    const email = await read(
      "Approved recipient email: ",
      fields.email,
      invalidEmail,
    );
    if (!email) return null;
    const repeat = await read(
      "Re-enter recipient email: ",
      fields.email,
      invalidEmail,
    );
    if (!repeat) return null;
    if (email !== repeat) {
      report("Addresses did not match. Enter both addresses again.");
      continue;
    }
    const confirmation = "APPROVE " + caseId + " " + treeId;
    const answer = await ask(
      "Confirm ownership review and send verification. Type " +
        confirmation +
        " to proceed: ",
    );
    if (answer !== confirmation) return null;
    return { caseId, evidence, treeId, email };
  }
}
