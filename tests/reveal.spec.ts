import { test, expect, type Page } from "@playwright/test";
test.use({
  timezoneId: "Pacific/Kiritimati",
  baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  channel: process.env.PLAYWRIGHT_CHANNEL,
  reducedMotion: "reduce",
  hasTouch: true,
  launchOptions: { args: ["--enable-unsafe-swiftshader"] },
});
const instant = Date.UTC(2033, 11, 24, 16);
const revealAt = new Date(instant).toISOString();
const name = "Pasko ng Pamilya";
const id = "00000000-0000-4000-8000-000000000001";
async function setup(page: Page, delta = 0, compilation: boolean | "full" = false) {
  const received = Array.from({ length: compilation === "full" ? 22 : 16 }, (_, i) => ({
    id: String(i),
    finish: {
      color: compilation && i === 15 ? "ruby" : "ube",
      trim: compilation && i === 15 ? "gold" : "mint",
      ...(i ? { pattern: "diamonds" } : {}),
    },
    sender: i === 2 ? "Maya" : i ? "Tita " + i : null,
    kind: i ? "gift" : "hanging",
    revealAt,
    at: revealAt,
    shareable: compilation === "full" || (compilation && (i === 2 || i === 15)),
    openedAt:
      compilation && (compilation === "full" || i === 1 || i === 2 || i === 15) ? revealAt : (null as string | null),
  }));
  const state = {
    delta,
    fail: 0,
    opens: 0,
    reads: [] as string[],
    acks: [] as string[],
  };
  await page.route("**/api/owner", (r) => {
    const { command } = r.request().postDataJSON();
    if (command.action === "home")
      return r.fulfill({ json: { trees: [{ id, name }] } });
    if (command.action === "open") {
      state.opens++;
      return r.fulfill({
        json: {
          tree: {
            id,
            name,
            glow: "gold",
            appearance: {
              companion: "both",
              petNames: { aspin: "Bantay", puspin: "Muning" },
            },
            capacity: 50,
            serverNow: instant + state.delta,
            revealAt,
            received,
            placements: [
              { id: "0", slotId: "pasko-v1-0-0", ornamentId: "parol" },
            ],
          },
        },
      });
    }
    if (command.action === "exportGifts") {
      if (command.privateCopy) {
        expect(command.ids).toEqual(["1"]);
        return r.fulfill({
          json: { wishes: [{ allowSharing: false, openedAt: revealAt, message: "Private fixture 1" }] },
        });
      }
      if (compilation === "full") {
        expect(command.ids).toEqual(received.slice(1, 21).map((g) => g.id));
        return r.fulfill({
          json: {
            wishes: received.slice(1, 21).map((g) => ({
              allowSharing: true, openedAt: revealAt, message: "Maligayang Pasko " + g.id,
            })),
          },
        });
      }
      expect(command.ids).toEqual(["2", "15"]);
      return r.fulfill({
        json: {
          wishes: [
            {
              allowSharing: true,
              openedAt: revealAt,
              message: "Thank you for saving a seat for me at Noche Buena.",
            },
            { allowSharing: true, openedAt: revealAt, message: "Salamat sa lahat!" },
          ],
        },
      });
    }
    const row = received[Number(command.placementId)];
    if (command.action === "readGreeting") {
      state.reads.push(row.id);
      if (state.fail) return r.fulfill({ status: state.fail, json: {} });
      return r.fulfill({
        json: {
          card: {
            sender: row.sender,
            openedAt: row.openedAt,
            allowSharing: row.id === "2",
            message:
              row.id === "2"
                ? "Thank you for saving me a seat at every Noche Buena. Wherever we are next year, you’ll always feel like home."
                : "<b>Private fixture " + row.id + "</b>",
          },
        },
      });
    }
    expect(command.action).toBe("acknowledgeGreeting");
    state.acks.push(row.id);
    row.openedAt = revealAt;
    return r.fulfill({ json: { openedAt: revealAt } });
  });
  await page.goto("/trees");
  await page.getByRole("button", { name }).click();
  await expect(
    page.getByRole("region", { name: "Greeting collection" }),
  ).toBeVisible();
  return state;
}
test("fast device clock cannot reveal, countdown rechecks the server and resume refreshes", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.clock.setFixedTime(new Date("2099-12-26T00:00:00Z"));
  const state = await setup(page, -900);
  const row = page.getByRole("button", { name: /Anonymous Mini parol/ });
  await expect(row).toBeDisabled();
  await expect(page.getByText(/Manila time/)).toContainText("2033");
  await expect.poll(() => state.opens).toBeGreaterThan(1);
  expect(state.reads).toEqual([]);
  await expect(row).toBeDisabled();
  state.delta = 0;
  await expect(row).toBeEnabled();
  const before = state.opens;
  await page.evaluate(() =>
    document.dispatchEvent(new Event("visibilitychange")),
  );
  await expect.poll(() => state.opens).toBeGreaterThan(before);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("open a 3D ornament, a visible present and a grouped gift individually on mobile", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const errors: string[] = [];
  page.on("pageerror", (e) => errors.push(e.name));
  const state = await setup(page);
  await page
    .getByRole("button", { name: "Open Mini parol", exact: true })
    .tap();
  const card = page.getByRole("dialog");
  await expect(card).toContainText("From Anonymous");
  await expect(card).toContainText("<b>Private fixture 0</b>");
  await expect(page.getByText("Share a Christmas wish")).toHaveCount(0);
  await expect(card.locator("b")).toHaveCount(0);
  await expect.poll(() => state.acks).toEqual(["0"]);
  await page.keyboard.press("Escape");
  await expect(card).toHaveCount(0);
  await page.getByRole("button", { name: "Open Gift 1", exact: true }).tap();
  await expect(card).toContainText("Private fixture 15");
  await expect.poll(() => state.acks.length).toBe(2);
  await page.getByRole("button", { name: "Back to my tree" }).tap();
  await page.getByRole("button", { name: "Gifts (15)" }).click();
  await expect(page.getByText("3 more gifts in this collection")).toBeVisible();
  await page
    .getByRole("button", { name: /Tita 1 Gift 15 Available/ })
    .press("Enter");
  await expect(card).toContainText("Private fixture 1");
  await expect(card.locator('[fill="#9951ba"]').first()).toBeVisible();
  await expect.poll(() => state.acks.length).toBe(3);
  await page.keyboard.press("Escape");
  await expect(page.getByText(/13 unopened/)).toBeVisible();
  await page.getByRole("button", { name: /Tita 1 Gift 15 Opened/ }).click();
  await expect(card).toContainText("Private fixture 1");
  await page.keyboard.press("Escape");
  expect(state.reads).toEqual(["0", "15", "1", "1"]);
  expect(state.acks).toEqual(["0", "15", "1"]);
  expect(
    await page.evaluate(() =>
      JSON.stringify([localStorage, sessionStorage, document.body.innerText]),
    ),
  ).not.toContain("Private fixture");
  expect(errors).toEqual([]);
});
test("unavailable greetings, retry and expired sessions never mark failures opened", async ({
  page,
}) => {
  const state = await setup(page);
  state.fail = 404;
  await page.getByRole("button", { name: /Anonymous Mini parol/ }).click();
  await expect(page.getByRole("alert")).toContainText("no longer available");
  state.fail = 503;
  await page.getByText("Try again", { exact: true }).click();
  await expect(page.getByRole("alert")).toContainText("connection");
  state.fail = 401;
  await page.getByText("Try again", { exact: true }).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(/no longer valid/)).toBeVisible();
  expect(state.acks).toEqual([]);
});
test("the collection works without WebGL and closing a backgrounded card clears the private text", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.addInitScript(() =>
    Object.defineProperty(HTMLCanvasElement.prototype, "getContext", {
      value: () => null,
    }),
  );
  const state = await setup(page);
  await expect(page.getByText(/3D is unavailable/)).toBeVisible();
  await page.getByRole("button", { name: /Tita 1 Gift 15 Available/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Private fixture 1");
  await expect.poll(() => state.acks.length).toBe(1);
  await page.evaluate(() => {
    Object.defineProperty(document, "hidden", {
      value: true,
      configurable: true,
    });
    document.dispatchEvent(new Event("visibilitychange"));
  });
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.getByText(/Private fixture/)).toHaveCount(0);
});

test("switching to Filipino cannot open a sealed greeting or change the server deadline", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 800 });
  const state = await setup(page, -86400000);
  await page.getByLabel("Language / Wika").selectOption("fil");
  await expect(
    page.getByRole("button", { name: /Walang pangalan Munting parol/ }),
  ).toBeDisabled();
  await expect(page.locator("time").first()).toHaveAttribute(
    "datetime",
    revealAt,
  );
  expect(state.reads).toEqual([]);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("Christmas fireworks default on, respect motion and celebrate a successful gift read", async ({page}) => {
  await page.setViewportSize({ width:390,height:844 });
  await page.emulateMedia({reducedMotion:"no-preference"});
  const state = await setup(page);
  const toggle = page.getByRole("button",{name:"Fireworks"});
  await expect(toggle).toHaveAttribute("aria-pressed","true");
  const sky = page.locator('[data-fireworks="opening"]');
  await expect(sky).toBeVisible();
  await expect(page.getByText("Maligayang Pasko!", {exact:true})).toHaveCount(1);
  await page.waitForTimeout(850);
  await page.screenshot({path:test.info().outputPath("christmas.png")});
  expect(state.reads).toEqual([]);
  await page.getByRole("button", { name: "Open Gift 1", exact: true }).tap();
  await expect(page.getByRole("dialog").locator('[data-fireworks="gift"]')).toBeVisible();
  await page.keyboard.press("Escape");
  await toggle.click();
  await expect(sky).toHaveCount(0);
  await page.reload();
  await page.getByRole("button",{name}).click();
  await expect(toggle).toHaveAttribute("aria-pressed","false");
  await toggle.click();
  await expect(sky).toBeVisible();
  await page.emulateMedia({reducedMotion:"reduce"});
  await expect(sky).toHaveCount(0);
});

test("an opted-in gift previews a local PNG with optional names and tree", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page);
  await page.getByRole("button", { name: "Gifts (15)" }).click();
  await page.getByRole("button", { name: /Maya Gift 14 Available/ }).click();
  await page.getByRole("button", { name: "Share a Christmas wish" }).click();
  const img = page.getByAltText("Christmas wish preview");
  const verify = async (h: number) => {
    await expect(img).toBeVisible();
    await expect
      .poll(() =>
        img.evaluate((i: HTMLImageElement) => [
          i.naturalWidth,
          i.naturalHeight,
        ]),
      )
      .toEqual([1080, h]);
    const [download] = await Promise.all([
      page.waitForEvent("download"),
      page.getByRole("link", { name: "Download PNG" }).click(),
    ]);
    await download.saveAs(info.outputPath("wish-" + h + ".png"));
  };
  await expect(page.getByLabel("Sender name")).not.toBeChecked();
  await expect(
    page.getByRole("checkbox", { name: "Tree name" }),
  ).not.toBeChecked();
  await page.getByLabel("Show tree & pet names").check();
  await verify(1920);
  await page.screenshot({ path: info.outputPath("wish-mobile.png") });
  await page.getByLabel("Show tree & pet names").uncheck();
  await page.getByLabel("Lantern night").uncheck();
  await page.getByLabel("Sender name").check();
  await page.getByRole("button", { name: /Square/ }).click();
  await verify(1080);
  await page.keyboard.press("Escape");
  await expect(img).toHaveCount(0);
});

test("pick grouped and visible gifts for a local GIF without opening anything", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  const state = await setup(page, 0, true);
  await page.getByRole("button", { name: "Make a gift GIF" }).click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.getByText(/Tita 3/)).toHaveCount(0);
  await expect(dialog.getByText("Includes greeting")).toHaveCount(2);
  await expect(dialog.getByText(/Tita 1\b/)).toHaveCount(0);
  await dialog.getByRole("button", { name: /Maya/ }).click();
  await dialog.getByRole("button", { name: /Tita 15/ }).click();
  await dialog.getByRole("button", { name: /Preview GIF/ }).click();
  const link = dialog.getByRole("link", { name: "Download GIF" });
  await expect(link).toBeVisible({ timeout: 15000 });
  await expect(dialog.locator("img")).toHaveCount(0);
  await dialog.getByText("Play preview").click();
  const image = dialog.getByAltText("Gift GIF preview");
  await expect(image).toBeVisible();
  await expect
    .poll(() =>
      image.evaluate((i: HTMLImageElement) => [
        i.naturalWidth,
        i.naturalHeight,
      ]),
    )
    .toEqual([540, 960]);
  await page.screenshot({ path: info.outputPath("gif-editor.png") });
  const frames = await image.evaluate(async (img: HTMLImageElement) => {
    if (!("ImageDecoder" in window)) return null;
    const data = await (await fetch(img.src)).arrayBuffer();
    const decoder = new ImageDecoder({ data, type: "image/gif" });
    try {
      await decoder.tracks.ready;
      const track = decoder.tracks.selectedTrack!;
      const durations = [];
      for (let i = 0; i < track.frameCount; i++) {
        const { image } = await decoder.decode({ frameIndex: i });
        durations.push(image.duration);
        image.close();
      }
      return durations;
    } finally {
      decoder.close();
    }
  });
  if (frames)
    expect(frames).toEqual([850000, 350000, 5000000, 850000, 350000, 5000000]);
  const [download] = await Promise.all([
    page.waitForEvent("download"),
    link.click(),
  ]);
  await download.saveAs(info.outputPath("gifts.gif"));
  await dialog.getByText("Stop preview").click();
  await dialog.getByText("Review messages").click();
  await expect(dialog).toContainText("Noche Buena");
  await expect(dialog).toContainText("Salamat sa lahat!");
  await expect(dialog).not.toContainText("Someone made my Christmas");
  await expect(dialog).not.toContainText("Tita 15");
  await page.keyboard.press("Escape");
  await expect(dialog).toHaveCount(0);
  expect(state.acks).toEqual([]);
  expect(state.reads).toEqual([]);
});

test("private gifts stay readable but cannot produce placeholder GIFs", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 360, height: 800 });
  const state = await setup(page);
  const make = page.getByRole("button", { name: "Make a gift GIF" });
  await expect(make).toHaveCount(0);
  await page.getByRole("button", { name: /Tita 1 Gift 15 Available/ }).click();
  await expect(page.getByRole("dialog")).toContainText("Private fixture 1");
  await expect.poll(() => state.acks).toEqual(["1"]);
  await page.keyboard.press("Escape");
  await make.click();
  const dialog = page.getByRole("dialog");
  await expect(dialog).toContainText("No opened gifts are approved");
  const preview = dialog.getByRole("button", { name: /Preview GIF/ });
  await expect(preview).toBeDisabled();
  const toggle = dialog.getByRole("checkbox", { name: /Private GIF/ });
  await toggle.check();
  await dialog.getByRole("button", { name: /Tita 1/ }).click();
  await toggle.uncheck();
  await expect(preview).toBeDisabled();
  await toggle.check();
  await dialog.getByRole("button", { name: /Tita 1/ }).click();
  await dialog.screenshot({ path: info.outputPath("private-picker.png") });
  await preview.click();
  await dialog.getByText("Review messages").click();
  await expect(dialog).toContainText("Private fixture 1");
  await expect(dialog).toContainText("Private · Do not share");
  await expect(dialog).not.toContainText("Tita 1");
  const download = page.waitForEvent("download");
  await dialog.getByRole("link", { name: "Download GIF" }).click();
  await (await download).saveAs(info.outputPath("private.gif"));
  expect(state.reads).toEqual(["1"]);
});

test("a mobile GIF accepts 20 opened gifts and disables the 21st", async ({ page }, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await setup(page, 0, "full");
  await page.getByRole("button", { name: "Make a gift GIF" }).click();
  const dialog = page.getByRole("dialog");
  const gifts = dialog.locator("button[aria-pressed]");
  await expect(gifts).toHaveCount(21);
  for (let i = 0; i < 20; i++) await gifts.nth(i).click();
  await expect(gifts.last()).toBeDisabled();
  await expect(gifts.first()).toBeEnabled();
  await dialog.getByRole("button", { name: /Preview GIF · 20\/20/ }).click();
  const link = dialog.getByRole("link", { name: "Download GIF" });
  await expect(link).toBeVisible({ timeout: 20000 });
  const download = page.waitForEvent("download");
  await link.click();
  await (await download).saveAs(info.outputPath("twenty.gif"));
});

test("the default GIF exports the approved message without a thank-you slide", async ({ page }) => {
  await setup(page, 0, true);
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    if (command.action !== "exportGifts") return route.fallback();
    expect(command.ids).toEqual(["2"]);
    return route.fulfill({
      json: { wishes: [{ allowSharing: true, openedAt: revealAt, message: "Salamat, kaibigan!" }] },
    });
  });
  await page.getByRole("button", { name: "Make a gift GIF" }).click();
  const dialog = page.getByRole("dialog");
  await dialog.getByRole("button", { name: /Maya/ }).click();
  await dialog.getByRole("button", { name: /Preview GIF/ }).click();
  await dialog.getByText("Review messages").click();
  await expect(dialog).toContainText("Salamat, kaibigan!");
  await expect(dialog).not.toContainText("Someone made my Christmas");
});
