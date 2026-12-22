import { expect, test } from "@playwright/test";
test.use({
  baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  channel: process.env.PLAYWRIGHT_CHANNEL,
  reducedMotion: "reduce",
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
const treeId = "00000000-0000-4000-8000-000000000001";
const themes = [{ id: "pasko-v1", name: "Paskong Pinoy" }];

test("phone creation, private handoff, settings and deliberate deletion", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 820 });
  const actions: string[] = [];
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    actions.push(command.action);
    expect(route.request().headers()["x-ornami"]).toBe("1");
    const data =
      command.action === "home"
        ? { themes, trees: [] }
        : command.action === "create"
          ? { treeId, code: "synthetic-only" }
          : command.action === "open"
            ? {
                tree: {
                  id: treeId,
                  name: "Pasko",
                  placements: [],
                  glow: "gold",
                },
              }
            : {};
    return route.fulfill({ json: data });
  });
  await page.goto("/trees?new");
  await page.getByLabel("Tree name").fill("Pasko");
  await page.getByRole("button", { name: "Create my tree" }).click();
  await expect(page.getByText("synthetic-only")).toBeVisible();
  expect(page.url()).not.toContain("synthetic");
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain("synthetic");
  await page.getByText("I’ve saved my code").click();
  await expect(page.getByText("synthetic-only")).toHaveCount(0);
  await expect(page.getByText("0 / 50 placed")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByText("Tree settings").click();
  await page.getByRole("button", { name: "Delete tree", exact: true }).click();
  await page.getByText("Cancel", { exact: true }).click();
  expect(actions).not.toContain("delete");
  await page.getByRole("button", { name: "Delete tree", exact: true }).click();
  await page.getByText("Permanently delete tree").click();
  await expect(
    page.getByRole("heading", { name: "Tree deleted" }),
  ).toBeVisible();
});

test("recovery fragment is scrubbed and requires explicit confirmation", async ({
  page,
}) => {
  let redeemed = false;
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    if (command.action === "recover") redeemed = true;
    return route.fulfill({
      json: redeemed ? { treeId, code: "replacement" } : { themes },
    });
  });
  await page.goto("/trees#recover=" + "r".repeat(43));
  const confirm = page.getByRole("button", { name: "Restore my tree" });
  await expect(confirm).toBeVisible();
  expect(new URL(page.url()).hash).toBe("");
  expect(redeemed).toBe(false);
  await confirm.click();
  await expect(page.getByText("replacement")).toBeVisible();
});
