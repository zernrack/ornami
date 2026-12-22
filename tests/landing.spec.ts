import { expect, test } from "@playwright/test";

test.use({ channel: process.env.PLAYWRIGHT_CHANNEL });

for (const width of [320, 390, 1024, 1440]) {
  test(`landing navigation and previews at ${width}px`, async ({ page }) => {
    await page.setViewportSize({ width, height: 900 });
    await page.goto(process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
    const logo = await page.getByText("Ornami", { exact: true }).boundingBox();
    const nav = await page.getByRole("navigation").boundingBox();
    expect(logo!.x + logo!.width).toBeLessThan(nav!.x);

    await expect(page.getByRole("link",{name:"Create Your Tree"})).toHaveAttribute("href","/trees?new");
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
  const states = () => tree.evaluate((svg) =>
    [...new Set(svg.getAnimations({ subtree: true }).map((animation) => animation.playState))]
  );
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
