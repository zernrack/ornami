import { expect, test, vi } from "vitest";
import { inviteUrl, publicMetadata } from "./public";
const origin = "https://ornami.example";
const code = "ABCDEFGH2345";
test("public URL accepts only canonical invites and trusted origins", () => {
  expect(inviteUrl("abcd-efgh-2345", origin)).toBe(origin + "/t/" + code);
  expect(inviteUrl(code + "#secret", origin)).toBeUndefined();
  for (const bad of [
    "",
    origin + "/trees?token=x",
    origin + "#private",
    "https://owner@ornami.example",
    "http://ornami.example",
    "//bad",
  ])
    expect(inviteUrl(code, bad)).toBeUndefined();
});
test("previews only use public name and code with a static image", async () => {
  const tree = {
    name: "Pasko",
    email: "secret",
    token: "secret",
    greeting: "secret",
  };
  const result = await publicMetadata(code, async () => tree.name, origin);
  expect(result.openGraph).toMatchObject({
    title: "Pasko | Ornami",
    url: origin + "/t/" + code,
    images: [{ width: 1200, height: 630, url: origin + "/ornami-preview.png" }],
  });
  expect(result.alternates?.canonical).toBe(origin + "/t/" + code);
  expect(JSON.stringify(result)).not.toContain("secret");
});
test("invalid, disabled, deleted and failing invites have neutral metadata", async () => {
  const lookup = vi.fn(async () => undefined);
  await publicMetadata("bad", lookup, origin);
  expect(lookup).not.toHaveBeenCalled();
  const disabled = await publicMetadata(code, lookup, origin);
  expect(disabled.openGraph).toBeUndefined();
  expect(JSON.stringify(disabled)).not.toContain(code);
  expect(
    await publicMetadata(
      code,
      async () => {
        throw Error("secret");
      },
      origin,
    ),
  ).toEqual(disabled);
});
