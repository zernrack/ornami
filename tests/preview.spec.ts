import { expect, test, type Page } from "@playwright/test";

const base = process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000";
test.use({
  baseURL: base,
  channel: process.env.PLAYWRIGHT_CHANNEL,
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
  reducedMotion: "reduce",
});

async function observe(page: Page) {
  const errors: string[] = [];
  page.on("pageerror", (error) => errors.push(error.message));
  page.on("console", (msg) => {
    if (msg.type() === "error") errors.push(msg.text());
  });
  await page.addInitScript(() => {
    // Count submitted frames without shipping instrumentation or retaining pixels.
    let clears = 0;
    const proto = WebGL2RenderingContext.prototype;
    const clear = proto.clear;
    proto.clear = function (mask) {
      document.documentElement.dataset.clears = String(++clears);
      clear.call(this, mask);
    };
  });
  return errors;
}

async function rendered(page: Page) {
  await expect
    .poll(() =>
      page.evaluate(() => Number(document.documentElement.dataset.clears || 0)),
    )
    .toBeGreaterThan(0);
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByRole("button", { name: "Spin tree" })).toBeVisible();
}

test("landing stays 2D, preview rotates, zooms, resets and rests", async ({
  page,
}) => {
  const errors = await observe(page);
  await page.goto("/");
  await expect(page.locator("canvas")).toHaveCount(0);
  await page.getByRole("link", { name: "Preview in 3D" }).click();
  await expect(page).toHaveURL(/\/preview$/);
  await rendered(page);
  const canvas = page.locator("canvas");
  const frame = () => canvas.screenshot();
  const initial = await frame();
  const box = (await canvas.boundingBox())!;
  await page.mouse.move(box.x + box.width / 2, box.y + box.height / 2);
  await page.mouse.down();
  await page.mouse.move(box.x + box.width * 0.7, box.y + box.height / 2, {
    steps: 6,
  });
  await page.mouse.up();
  await expect.poll(async () => (await frame()).equals(initial)).toBe(false);
  const reset = page.getByRole("button", { name: "Reset view" });
  await reset.click();
  await expect.poll(async () => (await frame()).equals(initial)).toBe(true);
  await page.getByRole("button", { name: "Zoom in" }).press("Enter");
  await expect.poll(async () => (await frame()).equals(initial)).toBe(false);
  await reset.click();
  await page.getByRole("button", { name: "Spin tree" }).click();
  await expect.poll(async () => (await frame()).equals(initial)).toBe(false);
  await page.getByRole("button", { name: "Pause rotation" }).click();
  const count = () => page.locator("html").getAttribute("data-clears");
  await page.waitForTimeout(250);
  const paused = await count();
  await page.waitForTimeout(400);
  expect(await count()).toBe(paused);
  await page.getByRole("link", { name: "Back home" }).click();
  await expect(page).toHaveURL("/");
  expect(errors).toEqual([]);
});

test("touch drag and pinch change the view without scrolling", async ({
  browser,
}) => {
  const page = await browser.newPage({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
    deviceScaleFactor: 3,
    reducedMotion: "reduce",
  });
  try {
    const errors = await observe(page);
    await page.goto(new URL("/preview", base).href);
    await rendered(page);
    const canvas = page.locator("canvas");
    expect(
      await canvas.evaluate(
        (c) => (c as HTMLCanvasElement).width / c.clientWidth,
      ),
    ).toBeLessThanOrEqual(1.51);
    const frame = () => canvas.screenshot({ scale: "css" });
    const session = await page.context().newCDPSession(page);
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      xs: number[],
    ) =>
      session.send("Input.dispatchTouchEvent", {
        type,
        touchPoints: xs.map((x, id) => ({ x, y: 400, id })),
      });
    const start = await frame();
    await touch("touchStart", [100]);
    await touch("touchMove", [150]);
    await touch("touchMove", [235]);
    await touch("touchEnd", []);
    await expect.poll(async () => (await frame()).equals(start)).toBe(false);
    const rotated = await frame();
    await touch("touchStart", [155, 235]);
    await touch("touchMove", [140, 250]);
    await touch("touchMove", [110, 280]);
    await touch("touchEnd", []);
    await expect.poll(async () => (await frame()).equals(rotated)).toBe(false);
    expect(await page.evaluate(() => window.scrollY)).toBe(0);
    await page.setViewportSize({ width: 320, height: 640 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(320);
    expect(errors).toEqual([]);
  } finally {
    await page.close();
  }
});

test("missing WebGL shows the illustration and a route home", async ({
  page,
}) => {
  await page.addInitScript(() => {
    HTMLCanvasElement.prototype.getContext = () => null;
  });
  await page.goto("/preview");
  await expect(page.getByText(/3D is unavailable/)).toBeVisible();
  await expect(page.getByRole("button", { name: "Try again" })).toBeVisible();
  await expect(page.locator("canvas")).toHaveCount(0);
  await expect(page.getByRole("link", { name: "Back home" })).toHaveAttribute(
    "href",
    "/",
  );
});

test("changing motion preference stops spin and context loss restores the fallback", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const errors = await observe(page);
  await page.goto("/preview");
  await rendered(page);
  await page.getByRole("button", { name: "Spin tree" }).click();
  await expect(
    page.getByRole("button", { name: "Pause rotation" }),
  ).toBeVisible();
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Spin tree" })).toBeVisible();
  await page.locator("canvas").evaluate((canvas) => {
    const gl = (canvas as HTMLCanvasElement).getContext("webgl2");
    gl!.getExtension("WEBGL_lose_context")!.loseContext();
  });
  await expect(page.getByText(/3D is unavailable/)).toBeVisible();
  expect(errors).toEqual([]);
});
