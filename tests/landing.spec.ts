import { expect, test } from "@playwright/test";

test.use({ channel: process.env.PLAYWRIGHT_CHANNEL });

for (const width of [320, 390, 1024, 1440]) {
  test(`landing navigation and previews at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(width);
    const logo = await page.getByText("Ornami", { exact: true }).boundingBox();
    const nav = await page.getByRole("navigation").boundingBox();
    expect(logo!.x + logo!.width).toBeLessThan(nav!.x);

    await expect(
      page.getByRole("link", { name: "Create Your Tree" }),
    ).toHaveAttribute("href", "/trees?new");
    for (const name of ["Join a Tree", "Frequently asked questions"]) {
      const button = page.getByRole("button", { name });
      await button.click();
      await expect(page.getByRole("dialog")).toBeVisible();
      await page.keyboard.press("Escape");
      await expect(button).toBeFocused();
    }

    await page.getByRole("link", { name: "How it works" }).click();
    await expect(page.locator("#how-it-works")).toBeInViewport();
  });
}

test("tree honors pause and reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
  const tree = page.getByRole("img", { name: /parol/ });
  const toggle = page.getByRole("checkbox", { name: "Pause tree animation" });
  const states = () =>
    tree.evaluate((svg) => [
      ...new Set(
        svg
          .getAnimations({ subtree: true })
          .map((animation) => animation.playState),
      ),
    ]);
  await expect.poll(states).toEqual(["running"]);
  await toggle.focus();
  await page.keyboard.press("Space");
  await expect.poll(states).toEqual(["paused"]);
  await page.keyboard.press("Space");
  await expect.poll(states).toEqual(["running"]);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(toggle).toBeHidden();
  await expect.poll(states).toEqual([]);
});

for (const [width, height] of [
  [320, 568],
  [390, 844],
  [430, 932],
  [1440, 900],
]) {
  test(`whole illustrated tree and actions fit at ${width}×${height} in both languages`, async ({
    page,
  }) => {
    await page.setViewportSize({ width, height });
    await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
    for (const locale of ["en", "fil"]) {
      const fil = locale === "fil";
      if (fil)
        await page
          .getByRole("combobox", { name: "Language / Wika" })
          .selectOption(locale);
      await expect(page.locator("html")).toHaveAttribute("lang", locale);
      await expect(
        page.getByText(
          fil
            ? /Buksan ang bawat isa sa Pasko/
            : /Open each one on Christmas Day/,
        ),
      ).toBeVisible();
      await expect(page.locator("#how-it-works li")).toHaveCount(4);
      await expect(
        page.getByText(fil ? /Naalala mo pa ba/ : /Remember the parol/),
      ).toBeVisible();
      for (const item of [
        page.getByRole("img", { name: /parol/i }),
        page.getByRole("link", {
          name: fil ? "Gumawa ng puno" : "Create Your Tree",
          exact: true,
        }),
        page.getByRole("button", {
          name: fil ? "Bumisita sa puno" : "Join a Tree",
        }),
      ]) {
        await expect(item).toBeInViewport({ ratio: 0.999 });
        expect((await item.boundingBox())!.height).toBeGreaterThanOrEqual(44);
      }
      await expect(page.locator("canvas")).toHaveCount(0);
    }
  });
}

test("200% text reflows and keyboard users can skip to the welcome", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
  await page.addStyleTag({ content: "html {font-size:200%!important}" });
  await page.getByRole("link", { name: "Skip to content" }).press("Enter");
  await expect(page.getByRole("main")).toBeFocused();
  for (const locale of ["en", "fil"]) {
    await page.getByRole("combobox").selectOption(locale);
    await expect(page.locator("html")).toHaveAttribute("lang", locale);
    expect(
      await page.evaluate(() => document.documentElement.scrollWidth),
    ).toBe(320);
  }
});
