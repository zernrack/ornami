import { test, expect, type Page } from "@playwright/test";
import { readFile } from "node:fs/promises";
test.use({
  baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  channel: process.env.PLAYWRIGHT_CHANNEL,
  reducedMotion: "reduce",
  hasTouch: true,
  launchOptions:
    process.env.PLAYWRIGHT_CHANNEL === "chrome"
      ? { args: ["--enable-unsafe-swiftshader"] }
      : {},
});
const code = "ABCDEFGH2345";
async function setup(
  page: Page,
  celebrate = false,
  webgl = true,
  custom = false,
  environment = "lanterns",
) {
  const name = "Pasko sa Bahay";
  const tree = {
    id: "00000000-0000-4000-8000-000000000001",
    name,
    inviteCode: code,
    themeId: celebrate ? "capiz-v1" : "pasko-v1",
    glow: custom ? "multicolor" : "gold",
    appearance: custom
      ? {
          topper: "classic",
          base: "brass",
          companion: environment === "lanterns" ? "aspin" : "puspin",
          environment,
        }
      : undefined,
    capacity: 50,
    serverNow: Date.UTC(celebrate ? 2035 : 2033, 0),
    revealAt: "2034-12-24T16:00:00Z",
    placements: Array.from({ length: 12 }, (_, i) => ({
      id: String(i),
      slotId: [
        "0-0",
        "0-11",
        "0-1",
        "1-9",
        "1-0",
        "1-8",
        "2-6",
        "2-5",
        "2-7",
        "3-3",
        "3-4",
        "4-2",
      ].map((slot) => "pasko-v1-" + slot)[i],
      finish: custom ? { color: "ube", trim: "mint" } : undefined,
      ornamentId: ["bauble", "parol", "bell"][i % 3],
    })),
    received: Array.from({ length: 24 }, (_, i) => ({
      id: String(i),
      finish:
        custom && i >= 12
          ? {
              color: i % 2 ? "ube" : "lagoon",
              trim: "pearl",
              pattern: i % 2 ? "diamonds" : "stripes",
            }
          : undefined,
      kind: i < 12 ? "hanging" : "gift",
      sender: "PRIVATE_SENDER",
      at: "2032-01-01",
      revealAt: "2034-12-24T16:00:00Z",
      openedAt: null,
    })),
    email: "PRIVATE_EMAIL",
    token: "PRIVATE_TOKEN",
  };
  await page.route("**/api/owner", (r) => {
    const { command } = r.request().postDataJSON();
    expect(["home", "open"]).toContain(command.action);
    return r.fulfill({
      json:
        command.action === "home"
          ? { trees: [{ name, id: tree.id }] }
          : { tree },
    });
  });
  await page.addInitScript(() => {
    const draw = CanvasRenderingContext2D.prototype.fillText;
    CanvasRenderingContext2D.prototype.fillText = function (...args) {
      if (
        this.canvas.width === 1080 &&
        args[3] &&
        (args[1] - args[3] / 2 < 36 || args[1] + args[3] / 2 > 1044)
      )
        document.body.dataset.overflow = "true";
      if (this.canvas.width === 1080)
        document.body.dataset.labels =
          (document.body.dataset.labels ?? "") + " " + args[0];
      draw.apply(this, args);
    };
  });
  await page.goto("/trees");
  await page.getByRole("button", { name }).click();
  if (webgl) await expect(page.getByLabel("Rotate left")).toBeVisible();
  return tree;
}
for (const backdrop of ["lanterns", "simbang-gabi"]) {
  test(`story and square are real PNGs with scene pixels and only public labels · ${backdrop}`, async ({
    page,
  }, info) => checkCards(page, info, backdrop));
}
async function checkCards(
  page: Page,
  info: import("@playwright/test").TestInfo,
  backdrop: string,
) {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, false, true, true, backdrop);
  await expect(
    page.getByRole("img", { name: /Classic star, Multicolor, Brass pot/ }),
  ).toBeVisible();
  await page.evaluate(() =>
    Object.defineProperty(navigator, "share", { value: undefined }),
  );
  const invites = page.locator("#invites");
  await expect(invites.getByText("Share link")).toHaveCount(0);
  const trigger = backdrop === "simbang-gabi"
    ? invites.getByRole("button", { name: "Share tree" })
    : page.getByRole("button", { name: "Share tree" }).first();
  await trigger.tap();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Share image")).toHaveCount(0);
  for (const [format, height] of [
    ["story", 1920],
    ["square", 1080],
  ] as const) {
    if (format === "square") {
      await page.setViewportSize({ width: 1280, height: 900 });
      await dialog.getByText(/Square ·/).click();
    }
    const preview = dialog.getByRole("img");
    await expect(preview).toBeVisible();
    expect(
      await preview.evaluate((el: HTMLImageElement, environment) => {
        const c = document.createElement("canvas");
        c.width = 1080;
        c.height = el.naturalHeight;
        const ctx = c.getContext("2d")!;
        ctx.drawImage(el, 0, 0);
        // Sample each sky, away from the captured tree and lettering.
        const sky = ctx.getImageData(
          165,
          c.height === 1920 ? 500 : 264,
          1,
          1,
        ).data;
        if (
          environment === "simbang-gabi"
            ? sky[0] > 55 || sky[2] < 60 || sky[2] <= sky[0]
            : sky[0] < 80 || sky[0] > 160 || sky[1] > 115 || sky[2] > 130
        )
          return 0;
        const pixels = ctx.getImageData(420, c.height / 2 - 120, 240, 240).data;
        return new Set(pixels).size;
      }, backdrop),
    ).toBeGreaterThan(100);
    const pending = page.waitForEvent("download");
    await dialog.getByText("Download " + format).click();
    const file = await pending;
    const data = await readFile(await file.path());
    expect(data.toString("ascii", 1, 4)).toBe("PNG");
    expect([data.readUInt32BE(16), data.readUInt32BE(20)]).toEqual([
      1080,
      height,
    ]);
    expect(data.includes("PRIVATE")).toBe(false);
    const labels = await page.locator("body").getAttribute("data-labels");
    expect(labels).not.toContain("24 greetings");
    const host = new URL(process.env.NEXT_PUBLIC_APP_URL || page.url()).host;
    expect(labels).toContain(`Join  ·  ${host}/t/${code}`);
    expect(labels).toContain("Leave a wish");
    expect(labels).not.toContain("PRIVATE");
    await file.saveAs(info.outputPath(format + ".png"));
    await page.screenshot({ path: info.outputPath(format + "-dialog.png") });
  }
  await page.keyboard.press("Escape");
  await expect(trigger).toBeFocused();
  await page.getByLabel("Rotate left").click();
  await page.getByLabel("Zoom in").click();
  await trigger.click();
  await dialog.getByText(/Story ·/).click();
  const rotated = page.waitForEvent("download");
  await dialog.getByText("Download story").click();
  expect(await readFile(await (await rotated).path())).not.toEqual(
    await readFile(info.outputPath("story.png")),
  );
}
test("celebration, native sharing, cancellation and manual copy", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await setup(page, true);
  await expect(
    page.getByRole("img", { name: /eight-point capiz/ }),
  ).toBeVisible();
  await page.evaluate(() => {
    Object.defineProperties(navigator, {
      canShare: { value: () => true },
      share: {
        value: async (data: ShareData) => {
          document.body.dataset.shared = data.files?.[0]?.name ?? data.url;
          throw new DOMException("cancel", "AbortError");
        },
      },
      clipboard: { value: undefined },
    });
  });
  await page.getByText("Share tree").first().tap();
  const d = page.getByRole("dialog");
  const download = page.waitForEvent("download");
  await d.getByText("Download story").tap();
  await (await download).saveAs(test.info().outputPath("celebration.png"));
  await d.getByText("Share image").tap();
  await expect(page.locator("body")).toHaveAttribute(
    "data-shared",
    "ornami-story.png",
  );
  await expect(page.locator("body")).toHaveAttribute(
    "data-labels",
    /Maligayang Pasko/,
  );
  await d.getByText("Share link").tap();
  await expect(page.locator("body")).toHaveAttribute(
    "data-shared",
    new URL("/t/" + code, process.env.NEXT_PUBLIC_APP_URL || page.url()).href,
  );
  await expect(d.getByText(/Couldn’t share/)).toHaveCount(0);
  await d.getByText("Copy link").tap();
  await expect(d.getByText(/copy it manually/)).toBeVisible();
  expect(await d.evaluate((e) => e.scrollWidth <= e.clientWidth)).toBe(true);
});
test("image failure can retry and a disabled invite cannot export", async ({
  page,
}) => {
  const tree = await setup(page);
  await page.evaluate(() => {
    const original = HTMLCanvasElement.prototype.toBlob;
    HTMLCanvasElement.prototype.toBlob = function () {
      HTMLCanvasElement.prototype.toBlob = original;
      throw new DOMException("tainted", "SecurityError");
    };
  });
  await page.getByText("Share tree").first().click();
  const d = page.getByRole("dialog");
  await expect(d.getByRole("alert")).toContainText("Couldn’t make");
  await d.getByText("Try again").click();
  await expect(d.getByText("Download story")).toBeVisible();
  tree.inviteCode = "";
  await d.getByText(/Square ·/).click();
  await expect(d.getByText(/invite changed/)).toBeVisible();
  await expect(d.getByRole("img")).toHaveCount(0);
  await expect(d.getByText("Copy link")).toHaveCount(0);
});

test("missing artwork and URL-only sharing keep a public fallback", async ({
  page,
}) => {
  await setup(page);
  await page.evaluate(() => {
    Object.defineProperties(navigator, {
      canShare: { value: (d: ShareData) => !!d.url },
      share: {
        value: async () => {
          throw Error();
        },
      },
    });
    const decode = HTMLImageElement.prototype.decode;
    HTMLImageElement.prototype.decode = async function () {
      HTMLImageElement.prototype.decode = decode;
      throw Error();
    };
  });
  await page.getByText("Share tree").first().click();
  const d = page.getByRole("dialog");
  await expect(d.getByRole("alert")).toContainText("Couldn’t make");
  await d.getByText("Share link").click();
  await expect(d.getByText(/Copy the link instead/)).toBeVisible();
  await d.getByText("Try again").click();
  await expect(d.getByText("Download story")).toBeVisible();
  await expect(d.getByText("Share image")).toHaveCount(0);
});

test("without WebGL owners can still copy the link", async ({ page }) => {
  await page.addInitScript(() => {
    const get = HTMLCanvasElement.prototype.getContext;
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: function (kind: string, ...rest: unknown[]) {
        return kind === "webgl2"
          ? null
          : Reflect.apply(get, this, [kind, ...rest]);
      },
    });
  });
  await setup(page, false, false);
  await expect(page.getByText(/3D is unavailable/)).toBeVisible();
  await page.getByText("Share tree").first().click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText("Copy link")).toBeVisible();
  await expect(dialog.getByRole("alert")).toContainText("Couldn’t make", {
    timeout: 8000,
  });
  await expect(dialog.getByRole("img")).toHaveCount(0);
});

test("Filipino cards keep the original name and public code in both formats", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await setup(page, true);
  await page.getByLabel("Language / Wika").selectOption("fil");
  await page.locator("#invites").getByRole("button", { name: "Ibahagi", exact: true }).click();
  const dialog = page.getByRole("dialog");
  for (const height of [1920, 1080]) {
    if (height === 1080) {
      await page.evaluate(() => {
        document.body.dataset.labels = "";
      });
      await dialog.getByText(/Parisukat ·/).click();
    }
    await expect
      .poll(() =>
        dialog
          .getByRole("img")
          .evaluateAll((els) => (els[0] as HTMLImageElement)?.naturalHeight),
      )
      .toBe(height);
    const text = await page.locator("body").getAttribute("data-labels");
    expect(text).toContain("Pasko sa Bahay");
    expect(text).not.toContain("24 pagbati");
    expect(text).toContain("Dalawin ang puno ko");
    const host = new URL(process.env.NEXT_PUBLIC_APP_URL || page.url()).host;
    expect(text).toContain(`Sumali  ·  ${host}/t/${code}`);
    expect(text).not.toContain("PRIVATE_");
    expect(await page.locator("body").getAttribute("data-overflow")).toBeNull();
    expect(
      await dialog.evaluate((el) => el.scrollWidth <= el.clientWidth),
    ).toBe(true);
  }
});
