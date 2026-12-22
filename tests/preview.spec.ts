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
    const session =
      browser.browserType().name() === "chromium"
        ? await page.context().newCDPSession(page)
        : null;
    let active: number[] = [];
    const touch = (
      type: "touchStart" | "touchMove" | "touchEnd",
      xs: number[],
    ) => {
      if (session)
        return session.send("Input.dispatchTouchEvent", {
          type,
          touchPoints: xs.map((x, id) => ({ x, y: 400, id })),
        });
      // WebKit has no CDP. Exercise the same controls with synthetic touch pointers.
      const points = type === "touchEnd" ? active : xs;
      active = xs;
      return canvas.evaluate(
        (element, { type, points }) => {
          const event = {
            touchStart: "pointerdown",
            touchMove: "pointermove",
            touchEnd: "pointerup",
          }[type];
          points.forEach((clientX, i) =>
            element.dispatchEvent(
              new PointerEvent(event, {
                bubbles: true,
                pointerType: "touch",
                pointerId: points.length - i,
                clientX,
                clientY: 400,
                buttons: type === "touchEnd" ? 0 : 1,
              }),
            ),
          );
        },
        { type, points },
      );
    };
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

test("one-click and keyboard decorations, move, undo, confirmed reset and refresh", async ({
  page,
}) => {
  const errors = await observe(page);
  await page.goto("/preview");
  await rendered(page);
  const button = (name: string | RegExp) =>
    page.getByRole("button", { name, exact: true });
  const count = (n: number) =>
    expect(page.getByText(`${n} / 50 placed`, { exact: true })).toBeVisible();
  const frame = () => page.locator("canvas").screenshot();
  const blank = await frame();
  await button("Classic bauble").press("Enter");
  await expect(button("Classic bauble")).toHaveAttribute(
    "aria-current",
    "true",
  );
  await count(1);
  await expect(button(/Move to spot/)).toHaveCount(0);
  await expect.poll(async () => (await frame()).equals(blank)).toBe(false);
  const bauble = button(/Edit Classic bauble/);
  const initial = await bauble.getAttribute("aria-label");
  await button("Golden bell").click();
  await count(2);
  const occupied = (await button(/Edit Golden bell/).getAttribute(
    "aria-label",
  ))!
    .split(" ")
    .pop();
  await bauble.press("Enter");
  await button("Move").press("Enter");
  await expect(button("Move to spot " + occupied)).toHaveCount(0);
  await expect(button(/Move to spot 4[3-9]|Move to spot 50/)).toHaveCount(0);
  await button(/Move to spot/)
    .first()
    .press("Space");
  await expect(bauble).not.toHaveAttribute("aria-label", initial!);
  await button("Undo").click();
  await expect(bauble).toHaveAttribute("aria-label", initial!);
  await button(/Edit Golden bell/).click();
  await button("Remove").click();
  await count(1);
  await button("Undo").click();
  await count(2);
  await button("Reset all").click();
  await button("Cancel").click();
  await count(2);
  await button("Reset all").click();
  await button("Remove all").click();
  await count(0);
  await expect.poll(async () => (await frame()).equals(blank)).toBe(true);
  await button("Undo").click();
  await count(2);
  await page.reload();
  await rendered(page);
  await count(0);
  expect(errors).toEqual([]);
});

test.describe("mobile decorations", () => {
  test.use({
    viewport: { width: 390, height: 844 },
    isMobile: true,
    hasTouch: true,
  });
  test("all nine designs add instantly, gifts move only between floor spots", async ({
    page,
  }) => {
    const errors = await observe(page);
    await page.goto("/preview");
    await rendered(page);
    const button = (name: string | RegExp) =>
      page.getByRole("button", { name, exact: true });
    const canvas = page.locator("canvas");
    const before = await canvas.screenshot();
    await button("Classic bauble").tap();
    await button("Undo").tap();
    await expect
      .poll(async () => (await canvas.screenshot()).equals(before))
      .toBe(true);
    for (const name of [
      "Classic bauble",
      "Golden bell",
      "Christmas gift",
      "Mini parol",
      "Aginaldo",
      "Christmas cookie",
      "Bibingka",
      "Puto bumbong",
      "Capiz star",
    ]) {
      await button(name).tap();
      await expect(
        button(new RegExp("Edit " + name + " at spot")),
      ).toBeVisible();
      await expect(button(/Move to spot/)).toHaveCount(0);
    }
    await expect(page.getByText("9 / 50 placed")).toBeVisible();
    const gift = button(/Edit Christmas gift/);
    await gift.tap();
    await button("Move").tap();
    await button("Rotate right").tap();
    const options = button(/Move to spot/);
    await expect(options.first()).toBeVisible();
    const names = await options.evaluateAll((nodes) =>
      nodes.map((node) => node.getAttribute("aria-label")),
    );
    expect(
      names.every((name) => /^Move to spot (4[3-9]|50)$/.test(name!)),
    ).toBe(true);
    await options.first().tap();
    await gift.tap();
    await button("Remove").tap();
    await expect(page.getByText("8 / 50 placed")).toBeVisible();
    await page.setViewportSize({ width: 320, height: 640 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBe(320);
    expect(errors).toEqual([]);
  });
});

test("undo releases ornament attribute buffers", async ({ page }) => {
  await page.addInitScript(() => {
    const gl = WebGL2RenderingContext.prototype;
    const create = gl.createBuffer,
      drop = gl.deleteBuffer;
    const live = new Set<WebGLBuffer>();
    gl.createBuffer = function () {
      const b = create.call(this);
      if (b) live.add(b);
      return b;
    };
    gl.deleteBuffer = function (b) {
      if (b) live.delete(b);
      drop.call(this, b);
    };
    Object.assign(window, { countBuffers: () => live.size });
  });
  await observe(page);
  await page.goto("/preview");
  await rendered(page);
  const buffers = () =>
    page.evaluate(() =>
      (window as typeof window & { countBuffers: () => number }).countBuffers(),
    );
  const cycle = async () => {
    const before = await buffers();
    await page
      .getByRole("button", { name: "Classic bauble", exact: true })
      .click();
    await expect.poll(buffers).toBeGreaterThan(before);
    await page.getByRole("button", { name: "Undo", exact: true }).click();
    await expect.poll(buffers).toBeLessThanOrEqual(before);
  };
  await cycle();
  await cycle();
});
