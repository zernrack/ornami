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
test("join on mobile, wrap a gift, recover from a race and confirm once", async ({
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
  let failedRefresh = false;
  await page.route("**/api/guest", (route) => {
    const body = route.request().postDataJSON();
    expect(body.code).toBe(code);
    if (body.action === "visit" && ids.length === 2 && !failedRefresh) {
      failedRefresh = true;
      return route.fulfill({ status: 503, json: {} });
    }
    if (body.action === "visit")
      return route.fulfill({
        json: {
          ...tree,
          placements,
          giftCount: Number(ids.length === 2),
          ownGift: true,
          contributed: ids.length === 2,
        },
      });
    expect(body.ornamentId).toBe("parol");
    expect(body.challenge).toBe("mock");
    expect(body.kind).toBe("gift");
    expect(body).not.toHaveProperty("slotId");
    expect(body.allowSharing).toBe(true);
    ids.push(body.submissionId);

    return route.fulfill({ status: ids.length === 1 ? 409 : 201, json: {} });
  });
  await page.goto("/");
  await page.getByRole("button", { name: "Join a Tree" }).click();
  await page.getByLabel("Invite code").fill("abcd-efgh-2345");
  await page.getByRole("button", { name: "Visit tree" }).press("Enter");
  await expect(page).toHaveURL("/t/" + code);
  await page.getByRole("button", { name: "Leave a Gift" }).tap();
  await page.getByRole("button", { name: "Mini parol" }).tap();
  await page.getByLabel("Christmas greeting").fill("synthetic draft");
  const consent = page.getByRole("checkbox", { name: /Allow the owner/ });
  await expect(consent).not.toBeChecked();
  await consent.check();
  await page.getByRole("button", { name: "Review gift" }).tap();
  await expect(page.getByText("GIF without display name · individual card allowed")).toBeVisible();
  await expect(page.getByLabel("Available spot")).toHaveCount(0);
  const submit = page.getByRole("button", { name: "Confirm and seal" });
  await submit.tap();
  await expect(page.getByText(/tree changed/)).toBeVisible();
  await expect(page.getByLabel("Christmas greeting")).toHaveValue(
    "synthetic draft",
  );
  await page.getByRole("button", { name: "Review gift" }).click();
  await submit.click();
  await expect(page.getByText(/Salamat/)).toBeVisible();
  expect(ids).toHaveLength(2);
  expect(ids[0]).toBe(ids[1]);
  await expect.poll(() => failedRefresh).toBe(true);
  await expect(page.getByText(/couldn’t confirm/)).toHaveCount(0);
  await page.reload();
  await expect(page.getByText(/0 ornaments · 1 gift/)).toBeVisible();
  await expect(page.getByText(/Salamat/)).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Edit Mini parol|Remove|Tree settings/ }),
  ).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    360,
  );
  await expect(page.getByLabel("Public invite link")).toHaveValue(
    new URL("/t/" + code, page.url()).href,
  );
  await page.getByRole("link", { name: "Create Your Own Tree" }).tap();
  await expect(page).toHaveURL("/trees?new");
  expect(errors).toEqual([]);
});
test("invalid invites, full branches and the greeting ceiling show distinct states", async ({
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
  await expect(page.getByText(/Leave a gift under/)).toBeVisible();
  await expect(page.getByText("Decorate Tree")).toHaveCount(0);
  await page.getByRole("button", { name: "Leave a Gift" }).click();
  await expect(page.getByText("Review gift")).toBeDisabled();
  await page.route("**/api/guest", (route) =>
    route.fulfill({
      json: { ...tree, placements: [], giftCount: 200, limitReached: true },
    }),
  );
  await page.reload();
  await expect(page.getByText(/all the greetings/)).toBeVisible();
  await expect(page.getByText("Leave a Gift")).toHaveCount(0);
  await expect(page.getByText(/188 more gifts/)).toBeVisible();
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
test("a small phone can review a gift without WebGL", async ({ page }) => {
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
  await page.getByRole("button", { name: "Leave a Gift" }).tap();
  await page.getByRole("button", { name: "Christmas gift" }).tap();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByLabel("Christmas greeting").fill("Merry Christmas");
  await page.getByRole("button", { name: "Review gift" }).tap();
  await expect(page.getByLabel("Available spot")).toHaveCount(0);
  await expect(
    page.getByRole("button", { name: "Confirm and seal" }),
  ).toBeDisabled();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("a mobile guest keeps their selected keepsake, name and greeting when the last spot fills", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 790 });
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js*",
    (r) =>
      r.fulfill({
        contentType: "application/javascript",
        body: 'window.turnstile={render(node,options){options.callback("mock");return "widget"},remove(){}}',
      }),
  );
  const submitted: Record<string, unknown>[] = [];
  await page.route("**/api/guest", (r) => {
    const body = r.request().postDataJSON();
    if (body.action === "visit")
      return r.fulfill({
        json: {
          ...tree,
          slotIds: [slotIds[0]],
          placements: submitted.length
            ? [{ slotId: slotIds[0], ornamentId: "bell" }]
            : [],
          giftCount: submitted.length === 2 ? 1 : 0,
          contributed: submitted.length === 2,
          ownGift: submitted.length === 2,
        },
      });
    submitted.push(body);
    return r.fulfill({ status: submitted.length === 1 ? 409 : 201, json: {} });
  });
  await page.goto("/t/" + code);
  await page.getByRole("button", { name: "Leave a Gift" }).tap();
  await page.getByRole("button", { name: "Mini parol" }).tap();
  await page.getByLabel("Your name").fill("Lola");
  await page.getByLabel("Christmas greeting").fill("Pasko fixture");
  await page
    .locator("summary")
    .filter({ hasText: "Personalize wrapping" })
    .tap();
  for (const label of ["Wrapping color", "Ribbon color"]) {
    const pink = page.getByRole("group", { name: label }).getByRole("button", { name: "pink" });
    await pink.tap();
    await expect(pink).toHaveAttribute("aria-pressed", "true");
  }
  await expect(page.locator('summary svg:has([fill="#f65b9c"]):has([stroke="#ffb6d5"])')).toBeVisible();
  await page.locator("details[open]").filter({ hasText: "Personalize wrapping" }).screenshot({
    path: test.info().outputPath("pink.png"),
  });
  await page.getByRole("button", { name: "ube", exact: true }).tap();
  await page.getByRole("button", { name: "mint", exact: true }).tap();
  await expect(page.locator('summary svg:has([fill="#9951ba"])')).toBeVisible();
  await page.locator("#card").evaluate((e) => e.scrollIntoView());
  await page.screenshot({ path: test.info().outputPath("ornament.png") });
  await page.getByRole("button", { name: "Review gift" }).tap();
  await page.getByText("Confirm and seal gift").tap();
  await expect(page.getByText(/tree changed/)).toBeVisible();
  await expect(page.getByLabel("Your name")).toHaveValue("Lola");
  await expect(page.getByLabel("Christmas greeting")).toHaveValue(
    "Pasko fixture",
  );
  await expect(
    page.getByRole("button", { name: "Mini parol" }),
  ).toHaveAttribute("aria-pressed", "true");
  expect(submitted[0].finish).toEqual({ color: "ube", trim: "mint" });
  await page.getByText("Personalize wrapping").tap();
  await expect(
    page.getByRole("button", { name: "ube", exact: true }),
  ).toHaveAttribute("aria-pressed", "true");
  await page.getByRole("button", { name: /^diamonds$/i }).tap();
  await expect(page.getByLabel("Christmas greeting")).toHaveValue(
    "Pasko fixture",
  );
  await page.locator("details[open]").scrollIntoViewIfNeeded();
  await page.screenshot({ path: test.info().outputPath("wrapping.png") });
  await page.getByText("Review gift").tap();
  await expect(page.getByLabel("Available spot")).toHaveCount(0);
  await page.getByText("Confirm and seal gift").tap();
  await expect(page.getByText(/gift is under the tree/)).toBeVisible();
  expect(submitted).toHaveLength(2);
  expect(submitted[1]).toMatchObject({
    kind: "gift",
    finish: { color: "ube", trim: "mint", pattern: "diamonds" },
    sender: "Lola",
    message: "Pasko fixture",
    ornamentId: "parol",
    submissionId: submitted[0].submissionId,
    challenge: "mock",
  });
  expect(submitted[1]).not.toHaveProperty("slotId");
  await page.reload();
  await expect(page.getByText(/1 ornament · 1 gift/)).toBeVisible();
  await expect(page.locator("canvas")).toBeVisible();
  await expect(page.getByText("Pasko fixture")).toHaveCount(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
test("existing trees show default and matching gifts with pet controls", async ({
  page,
}, info) => {
  const id = "00000000-0000-4000-8000-000000000001";
  await page.setViewportSize({ width: 390, height: 844 });
  let removed = false;
  await page.route("**/api/owner", (r) => {
    const { command } = r.request().postDataJSON();
    if (command.action === "home")
      return r.fulfill({ json: { trees: [{ id, name: tree.name }] } });
    if (command.action === "open")
      return r.fulfill({
        json: {
          tree: {
            ...tree,
            id,
            appearance: { companion: "aspin", petNames: { aspin: "Kidlat" } },
            capacity: 2,
            placements: [
              { id: "original", slotId: slotIds[0], ornamentId: "bell" },
            ],
            received: ["Lola", "Lolo", "Tita", "Tito"].map((sender, i) => ({
              id: i ? "box-" + i : "box",
              kind: "gift",
              sender,
              at: "2026-12-22T00:00:00Z",
              ...(i > 1 ? { finish: { color: "ube", trim: "mint" } } : {}),
            })),
          },
        },
      });
    removed =
      command.action === "remove" &&
      command.placementId === "box" &&
      command.treeId === id;
    return r.fulfill({ json: {} });
  });
  await page.goto("/trees");
  await page.getByRole("button", { name: tree.name }).click();
  const gifts = page.locator("#invites li").filter({ hasText: "Wrapped gift" });
  await expect(gifts).toHaveCount(4);
  for (const gift of await gifts.all()) {
    await expect(gift.locator("svg")).toBeVisible();
    await expect(gift.getByText("Sealed")).toBeVisible();
  }
  await expect(gifts.locator('rect[fill="#9951ba"][width="42"]')).toHaveCount(2);
  await page.locator("#invites ul").screenshot({ path: info.outputPath("gift-list.png") });
  await expect(page.getByText("Kidlat", { exact: true })).toBeVisible();
  await page.getByRole("button", { name: "Resume pet movement" }).click();
  await page.getByRole("button", { name: "Pause pet movement" }).click();
  await page.getByText("Tree settings").click();
  await page.getByRole("button", { name: "Pet", exact: true }).click();
  await expect(page.getByRole("button", { name: "Both", exact: true })).toBeVisible();
  await page.getByText("Back to decorating").click();
  await expect(page.getByText(/Received gifts can’t be removed/)).toBeVisible();
  await expect(
    page.getByRole("listitem").getByRole("button", { name: "Remove" }),
  ).toHaveCount(0);
  expect(removed).toBe(false);
});

test("language persists across visits without changing invite, names, draft or reveal instant", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 800 });
  await page.route("**/api/guest", (r) =>
    r.fulfill({
      json: {
        ...tree,
        name: "Open",
        placements: [],
        giftCount: 0,
        revealAt: "2033-12-24T16:00:00Z",
      },
    }),
  );
  await page.goto("/");
  const language = page.getByLabel("Language / Wika");
  await language.selectOption("fil");
  await expect(page.locator("html")).toHaveAttribute("lang", "fil");
  await page.getByText("Mga tradisyong Pamasko").click();
  await expect(page.getByText(/hugis-bituing/)).toBeVisible();
  await page.reload();
  await page.getByRole("button", { name: "Bumisita sa puno" }).click();
  await page.getByLabel("Code ng imbitasyon").fill(code);
  await page.getByRole("button", { name: "Bisitahin ang puno" }).click();
  await expect(page).toHaveURL("/t/" + code);
  await expect(
    page.getByRole("heading", { name: "Open", exact: true }),
  ).toBeVisible();
  await expect(page.getByText(/Oras sa Maynila/)).toContainText("Oras mo");
  await page.getByText("Mag-iwan ng regalo", { exact: true }).tap();
  await page.getByLabel("Pagbati sa Pasko").fill("Christmas gift");
  await language.selectOption("en");
  await expect(page.getByLabel("Christmas greeting")).toHaveValue(
    "Christmas gift",
  );
  await expect(page.locator("time")).toHaveAttribute(
    "datetime",
    "2033-12-24T16:00:00.000Z",
  );
  await expect(page).toHaveURL("/t/" + code);
  expect(
    await page.evaluate(
      () => document.documentElement.scrollWidth <= innerWidth,
    ),
  ).toBe(true);
});

test("own invite is view only even when the tree has room for gifts", async ({
  page,
}) => {
  for (const full of [false, true]) {
    await page.route("**/api/guest", (route) =>
      route.fulfill({
        json: {
          ...tree,
          viewOnly: true,
          placements: full
            ? slotIds.map((slotId) => ({ slotId, ornamentId: "parol" }))
            : [],
        },
      }),
    );
    await page.goto("/t/" + code);
    await expect(page.getByText(/Only guests can leave gifts/)).toBeVisible();
    await expect(
      page.getByRole("button", { name: /Decorate Tree|Leave a Gift/ }),
    ).toHaveCount(0);
  }
});

test("public fireworks use server time, repeat, and end at Manila midnight",async ({page})=>{
  const start = Date.UTC(2026,11,24,16);
  let serverNow = start-60000;
  await page.route("**/api/guest",route=>route.fulfill({json:{
    ...tree, placements:[], giftCount:0, serverNow, revealAt:new Date(start).toISOString()
  }}));
  await page.emulateMedia({reducedMotion:"no-preference"});
  await page.clock.install({time:new Date("2040-06-01")});
  await page.goto("/t/"+code);
  await expect(page.getByRole("heading",{name:tree.name})).toBeVisible();
  const toggle = page.getByRole("button",{name:"Fireworks"});
  await expect(toggle).toHaveCount(0);
  await page.clock.fastForward(61000);
  await expect(toggle).toHaveAttribute("aria-pressed","true");
  await expect(page.locator('[data-fireworks="opening"]')).toBeVisible();
  await page.clock.fastForward(61000);
  await expect(page.locator('[data-fireworks="repeat"]')).toBeVisible();
  serverNow = start+86400000-10000;
  await page.reload();
  await expect(toggle).toBeVisible();
  await page.clock.fastForward(11000);
  await expect(toggle).toHaveCount(0);
  await expect(page.locator("[data-fireworks]")).toHaveCount(0);
});
