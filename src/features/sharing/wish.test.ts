import { expect, it } from "vitest";
import { wishCredit, wishImage } from "./wish";
import { contribution } from "../guest/contract";

it("requires explicit boolean guest consent", () => {
  for (const value of ["false", "true", 1, null]) {
    expect(contribution.shape.allowSharing.safeParse(value).success).toBe(
      false,
    );
  }
  expect(contribution.shape.allowSharing.parse(undefined)).toBeUndefined();
});

it("rejects private and unopened cards before loading any artwork", async () => {
  for (const [allowSharing, openedAt] of [
    [false, "2030-12-25"],
    [true, null],
  ] as const) {
    await expect(
      wishImage(
        {
          card: { message: "Test", sender: null, allowSharing, openedAt },
          locale: "en",
          format: "Story",
          night: true,
          sender: false,
        },
        new AbortController().signal,
      ),
    ).rejects.toThrow(/^$/);
  }
});

it("uses a localized credit unless a real sender name is explicitly selected", () => {
  expect(wishCredit("en", false, "Maya")).toBe("Someone special ❤️");
  expect(wishCredit("fil", false, null)).toBe("Isang espesyal na tao ❤️");
  expect(wishCredit("en", true, null)).toBe("Someone special ❤️");
  expect(wishCredit("fil", true, "Maya")).toBe("Maya");
});
