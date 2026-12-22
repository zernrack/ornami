import { expect, it, vi } from "vitest";
import { challenge, readRequest } from "./request";
vi.mock("server-only", () => ({}));
it("requires a trusted origin and non-test Turnstile keys outside localhost", async () => {
  const origin = "https://ornami.example";
  const request = new Request(origin + "/api/owner", {
    method: "POST",
    headers: {
      origin,
      host: "ornami.example",
      "content-type": "application/json",
      "x-ornami": "1",
    },
    body: "{}",
  });
  expect(await readRequest(request, {})).toMatchObject({ status: 403 });
  expect(await challenge({}, undefined, origin)).toBe(false);
  expect(await challenge({}, undefined, "http://localhost:3000")).toBe(true);
  const fetcher = vi.fn();
  vi.stubGlobal("fetch", fetcher);
  try {
    for (const [site, secret] of [
      ["1x00000000000000000000AA", "fixture"],
      ["fixture", "1x0000000000000000000000000000000AA"],
    ]) {
      expect(
        await challenge(
          {
            NEXT_PUBLIC_TURNSTILE_SITE_KEY: site,
            TURNSTILE_SECRET_KEY: secret,
          },
          "fixture",
          origin,
        ),
      ).toBe(false);
    }
    expect(fetcher).not.toHaveBeenCalled();
  } finally {
    vi.unstubAllGlobals();
  }
});
