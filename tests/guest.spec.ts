import { test, expect } from "@playwright/test";
test.use({
  baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  channel: process.env.PLAYWRIGHT_CHANNEL,
  reducedMotion: "reduce",
  hasTouch: true,
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
const code = "ABCDEFGH2345";
const slotIds = ["pasko-v1-0-0", "pasko-v1-0-1"];
const tree = {
  name: "Pasko sa Bahay",
  glow: "gold",
  available: ["parol", "bauble"],
  slotIds,
  siteKey: "mock",
};
test("join on mobile, choose a branch, recover from a race and confirm once", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js*",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: 'window.turnstile={render(node,options){options.callback("mock");return "test"},remove(){}}',
      }),
  );
  const placements: { slotId: string; ornamentId: string }[] = [];
  const ids: string[] = [];
  await page.route("**/api/guest", (route) => {
    const body = route.request().postDataJSON();
    expect(body.code).toBe(code);
    if (body.action === "visit")
      return route.fulfill({
        json: { ...tree, placements, contributed: ids.length === 2 },
      });
    expect(body.ornamentId).toBe("parol");
    expect(body.challenge).toBe("mock");
    expect(body.slotId).toBe(slotIds[ids.length]);
    ids.push(body.submissionId);
    placements.push({ slotId: body.slotId, ornamentId: body.ornamentId });
    return route.fulfill({ status: ids.length === 1 ? 409 : 201, json: {} });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Join a Tree" }).click();
  await page.getByLabel("Invite code").fill("abcd-efgh-2345");
  await page.getByRole("button", { name: "Visit tree" }).press("Enter");
  await expect(page).toHaveURL("/t/" + code);
  await page.getByText("Decorate Tree").tap();
  await page.getByRole("button", { name: "Mini parol" }).tap();
  await page.getByLabel("Christmas greeting").fill("synthetic draft");
  await page.getByRole("button", { name: "Choose a spot" }).tap();
  await page.getByRole("button", { name: "Choose spot 1", exact: true }).tap();
  const submit = page.getByRole("button", { name: "Confirm and seal" });
  await submit.tap();
  await expect(page.getByText(/tree changed/)).toBeVisible();
  await expect(page.getByLabel("Christmas greeting")).toHaveValue(
    "synthetic draft",
  );
  await page.getByRole("button", { name: "Choose a spot" }).click();
  await expect(
    page.locator('button[aria-label="Choose spot 1"]'),
  ).toBeDisabled();
  await expect(page.getByLabel("Available spot").locator("option")).toHaveCount(
    2,
  );
  await page.getByLabel("Available spot").selectOption(slotIds[1]);
  await submit.click();
  await expect(page.getByText(/Salamat/)).toBeVisible();
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
  await page.reload();
  await expect(page.getByText(/2 ornaments/)).toBeVisible();
  await expect(page.getByText(/Salamat/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Edit Mini parol|Remove|Tree settings/ }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  expect(errors).toEqual([]);
});
test("unavailable invite and full tree have no contribution controls", async ({
  page,
}) => {
  await page.route("**/api/guest", (route) =>
    route.fulfill({ status: 404, json: {} }),
  );
  await page.goto("/t/" + code);
  await expect(page.getByText(/invite is unavailable/)).toBeVisible();
  await page.route("**/api/guest", (route) =>
    route.fulfill({
      json: {
        ...tree,
        placements: slotIds.map((slotId) => ({ slotId, ornamentId: "parol" })),
      },
    }),
  );
  await page.reload();
  await expect(page.getByText(/tree is full/)).toBeVisible();
  await expect(page.getByText("Decorate Tree")).toHaveCount(0);
});
test("owner can share, rotate, disable and moderate without executing sender markup", async ({
  page,
}) => {
  const summary = {
    id: "00000000-0000-4000-8000-000000000001",
    name: tree.name,
  };
  let calls = 0;
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    if (command.action === "home")
      return route.fulfill({ json: { trees: [summary] } });
    if (command.action === "open")
      return route.fulfill({
        json: {
          tree: {
            ...summary,
            capacity: 50,
            glow: "gold",
            placements: [{ id: "1", slotId: slotIds[0], ornamentId: "parol" }],
            received: [
              { id: "1", at: "2026-12-01T00:00:00Z", sender: "<b>Tita</b>" },
            ],
          },
        },
      });
    if (command.action === "invite")
      return route.fulfill({
        json: {
          inviteCode: command.enabled
            ? calls++
              ? "ABCD4329EFGH"
              : code
            : null,
        },
      });
    expect(command.action).toBe("remove");
    return route.fulfill({ json: {} });
  });
  await page.goto("/trees");
  await page.getByRole("button", { name: tree.name }).click();
  await page.getByText("Create invite link").click();
  await expect(page.getByLabel("Public invite link")).toHaveValue(
    new RegExp("/t/" + code + "$"),
  );
  await page.evaluate(() => {
    let value = "";
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (text: string) => {
          value = text;
        },
        readText: async () => value,
      },
    });
  });
  await page.getByText("Copy code").click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe("ABCD-EFGH-2345");
  await page.getByText("Copy link").click();
  await expect
    .poll(() => page.evaluate(() => navigator.clipboard.readText()))
    .toBe(new URL("/t/" + code, page.url()).href);
  page.on("dialog", (dialog) => dialog.accept());
  await page.getByText("Regenerate link").click();
  await expect(page.getByLabel("Public invite code")).toHaveValue(
    "ABCD-4329-EFGH",
  );
  await page.getByText("Disable invites").click();
  await expect(page.getByText("Create invite link")).toBeVisible();
  await expect(page.getByText(/<b>Tita/)).toBeVisible();
  await page.getByRole("button", { name: "Remove", exact: true }).click();
  await expect(page.getByText("0 received · 50 spots left")).toBeVisible();
});
test("a small phone can select a spot without WebGL", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 730 });
  await page.addInitScript(() => {
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    });
  });
  await page.route("https://challenges.cloudflare.com/**", (route) =>
    route.abort(),
  );
  await page.route("**/api/guest", (route) =>
    route.fulfill({
      json: {
        ...tree,
        placements: [],
        name: "A".repeat(70),
        available: ["bauble", "bell", "parol", "gift", "envelope", "cookie"],
        slotIds: [...slotIds, "ground-v1-0"],
      },
    }),
  );
  await page.goto("/t/" + code);
  await expect(page.getByText(/3D is unavailable/)).toBeVisible();
  await page.getByText("Decorate Tree").tap();
  await page.getByRole("button", { name: "Christmas gift" }).tap();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByLabel("Christmas greeting").fill("Merry Christmas");
  await page.getByRole("button", { name: "Choose a spot" }).tap();
  await page.getByLabel("Available spot").selectOption("ground-v1-0");
  await expect(
    page.getByRole("button", { name: "Confirm and seal" }),
  ).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
