import { expect, it } from "vitest";
import { labels, preference, revealTime, translate } from "./locale";
import { publicMetadata } from "../sharing/public";
import { countdown, greetingState, type Received } from "../reveal/status";
it("uses a saved choice before browser hints and preserves unknown English copy", () => {
  expect(preference()).toBe("en");
  expect(preference(undefined, "tl-PH")).toBe("fil");
  expect(preference("en", "fil-PH")).toBe("en");
  expect(preference("fr", "fr")).toBe("en");
  expect(translate("fil", "Missing label")).toBe("Missing label");
  expect(translate("fil", "constructor")).toBe("constructor");
  expect(labels("fil").count(2, "greeting")).toBe("2 pagbati");
});
it("formats one instant in two zones without changing release eligibility", () => {
  const row = { revealAt: "2033-12-24T16:00:00Z", openedAt: null } as Received;
  const at = Date.parse(row.revealAt);
  for (const tag of ["en-PH", "fil-PH"]) {
    expect(revealTime(at, tag, "Asia/Manila")).toContain("25");
    expect(revealTime(at, tag, "America/New_York")).toContain("24");
    expect(greetingState(row, at - 1)).toBe("Sealed");
    expect(greetingState(row, at)).toBe("Available");
  }
  expect(countdown(86400000, "fil")).toBe("1 araw 00:00:00");
});
it("localizes public metadata while preserving names, invite URLs and disabled states", async () => {
  const args = [
    "ABCDEFGH2345",
    async () => "Open",
    "https://example.com",
  ] as const;
  const english = await publicMetadata(...args);
  const fil = await publicMetadata(...args, "fil");
  expect(fil.title).toBe("Open | Ornami");
  expect(fil.description).toContain("Bisitahin");
  expect(fil.alternates).toEqual(english.alternates);
  expect(
    (await publicMetadata(args[0], async () => undefined, args[2], "fil"))
      .openGraph,
  ).toBeUndefined();
});
