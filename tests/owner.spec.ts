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
    if (
      command.action === "open" &&
      actions.filter((a) => a === "open").length <= 2
    )
      return route.fulfill({ status: 503, json: {} });
    if (command.action === "paint") {
      expect(command).toEqual({ action: "paint", treeId, placementId: "owner-1", color: "pink" });
      return route.fulfill({ json: {} });
    }
    if (command.action === "add")
      return route.fulfill({
        json: {
          placement: {
            id: "owner-1",
            ornamentId: command.ornamentId,
            slotId: command.slotId,
          },
        },
      });
    const data =
      command.action === "home"
        ? { themes, trees: [] }
        : command.action === "create"
          ? { treeId, code: "synthetic-only", sent: false }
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
  await page.goto("/");
  await page.getByRole("link", { name: "Create Your Tree" }).click();
  await page.getByRole("button", { name: "Continue to details" }).click();
  await expect(page.getByLabel("Recovery email (optional)")).toBeEditable();
  await page.getByLabel("Tree name").fill("Pasko");
  await page.getByRole("button", { name: "Create my tree" }).click();
  await expect(page.getByText("synthetic-only")).toBeVisible();
  expect(page.url()).not.toContain("synthetic");
  expect(
    await page.evaluate(() => JSON.stringify([localStorage, sessionStorage])),
  ).not.toContain("synthetic");
  await expect(page.getByText(/couldn’t confirm email delivery/)).toBeVisible();
  const saved = page.getByRole("button", { name: "I’ve saved my code" });
  await saved.click();
  await expect(page.getByText(/Your tree is saved/)).toBeVisible();
  await expect(page.getByText("synthetic-only")).toBeVisible();
  await saved.click();
  expect(actions.filter((a) => a === "create")).toHaveLength(1);
  await expect(page.getByText("synthetic-only")).toHaveCount(0);
  await expect(
    page.getByRole("region", { name: "Invite friends" }),
  ).toBeFocused();
  expect(actions).not.toContain("invite");
  await expect(page.getByText("0 / 50 placed")).toBeVisible();
  await expect(page.getByLabel("Ornament picker")).toBeVisible();
  await page
    .getByRole("button", { name: /Mini parol/ })
    .first()
    .click();
  await expect(page.getByText("1 / 50 placed")).toBeVisible();
  expect(actions).toContain("add");
  await page.getByRole("button", { name: /Edit Mini parol/ }).press("Enter");
  const pink = page.getByRole("button", { name: "pink", exact: true });
  await pink.click();
  await expect(pink).toHaveAttribute("aria-pressed", "true");
  expect(actions).toContain("paint");
  await page.getByRole("region", { name: "Interactive tree" }).screenshot({
    path: test.info().outputPath("pink-parol.png"),
  });
  await page
    .getByLabel("Ornament picker")
    .screenshot({ path: test.info().outputPath("picker.png") });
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
  await expect(
    page.getByText(/signs out its previous owner session/),
  ).toBeVisible();
  expect(redeemed).toBe(false);
  await confirm.click();
  await expect(page.getByText("replacement")).toBeVisible();
});

test("code recovery warns before submission and link requests keep access", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  await page.route("**/api/owner", (route) =>
    route.fulfill({ json: { themes } }),
  );
  await page.goto("/trees?restore");
  await expect(
    page.getByText(/signs out its previous owner session/),
  ).toBeVisible();
  await expect(page.getByText(/old code will stop working/)).toBeVisible();
  await page
    .getByRole("button", { name: "Use a verified email instead" })
    .click();
  await expect(
    page.getByText(/Requesting a link won’t sign you out/),
  ).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});

test("an unauthorized Turnstile hostname explains why recovery is blocked", async ({
  page,
}) => {
  await page.route("**/api/owner", (route) =>
    route.fulfill({ json: { themes, siteKey: "test-site" } }),
  );
  await page.route(
    "https://challenges.cloudflare.com/turnstile/v0/api.js*",
    (route) =>
      route.fulfill({
        contentType: "application/javascript",
        body: `window.turnstile = {
      render(node, options) { options["error-callback"]("110200"); return "widget"; },
      remove() {}
    };`,
      }),
  );
  await page.goto("/trees?restore");
  await expect(
    page.getByRole("alert").filter({ hasText: "approved site" }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: "Restore my tree" }),
  ).toBeDisabled();
});

test("switching to Capiz previews the saved decorations and persists through reopening", async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 840 });
  const tree = {
    id: treeId,
    name: "Pasko",
    glow: "gold",
    themeId: "pasko-v1",
    received: [],
    placements: [{ id: "1", slotId: "pasko-v1-0-0", ornamentId: "bibingka" }],
  };
  await page.route("**/api/owner", (r) => {
    const { command } = r.request().postDataJSON();
    if (command.action === "edit") tree.themeId = command.themeId;
    return r.fulfill({
      json:
        command.action === "home"
          ? {
              themes: [...themes, { id: "capiz-v1", name: "Capiz Christmas" }],
              trees: [{ name: tree.name, id: treeId }],
            }
          : { tree },
    });
  });
  await page.goto("/trees");
  await page.getByRole("button", { name: "Pasko" }).click();
  await page.getByText("Tree settings").click();
  await page.getByRole("combobox", { name: "Theme" }).selectOption("capiz-v1");
  await expect(
    page.getByRole("img", { name: /eight-point capiz/ }),
  ).toBeVisible();
  await page.getByText("Save changes").click();
  await expect(page.getByText("Tree settings saved.")).toBeVisible();
  await page.getByText("Back to decorating").click();
  await expect(
    page.getByRole("img", { name: /eight-point capiz/ }),
  ).toBeVisible();
  await expect(
    page.getByRole("button", { name: /Edit Bibingka/ }),
  ).toBeVisible();
});

test("creation distinguishes unavailable themes, service failure and failed persistence", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 720 });
  let state = "empty";
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    if (command.action === "create")
      return route.fulfill({ status: 503, json: {} });
    if (state === "offline") return route.fulfill({ status: 503, json: {} });
    return route.fulfill({
      json: { trees: [], themes: state === "empty" ? [] : themes },
    });
  });
  await page.goto("/trees?new");
  await expect(page.getByText(/No themes are available/)).toBeVisible();
  await expect(
    page.getByRole("link", { name: "Contact support" }),
  ).toHaveAttribute("href", "/privacy#support");
  await expect(page.getByLabel("Tree name")).toHaveCount(0);
  state = "offline";
  await page.getByRole("button", { name: "Try again" }).press("Enter");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "couldn’t load the tree themes",
  );
  state = "ready";
  await page.getByRole("button", { name: "Try again" }).click();
  await page.getByRole("button", { name: "Continue to details" }).click();
  await page.getByLabel("Tree name").fill("Pasko");
  await page.getByRole("button", { name: "Create my tree" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText(
    "couldn’t reach",
  );
  await expect(page.getByLabel("Tree name")).toHaveValue("Pasko");
  await expect(page.getByText("I’ve saved my code")).toHaveCount(0);
});

test("compact style preview, reset, translated details and draft survive navigation", async ({
  page,
}, info) => {
  await page.setViewportSize({ width: 390, height: 844 });
  let saved;
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    if (command.action === "create") saved = command;
    return route.fulfill({
      json:
        command.action === "home"
          ? { themes: [...themes, { id: "capiz-v1", name: "Capiz Christmas" }] }
          : { treeId, code: "synthetic-only" },
    });
  });
  await page.goto("/trees?new");
  const button = (name: string) =>
    page.getByRole("button", { name, exact: true });
  await expect(page.getByLabel("Tree name")).toBeHidden();
  await button("Capiz star").click();
  await button("Reset style").click();
  await expect(button("Filipino parol")).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  await button("Pet").press("Enter");
  await expect(button("No pet")).toHaveAttribute("aria-pressed", "true");
  await button("Aspin").click();
  await expect(page.getByRole("img", { name: /Aspin/ })).toBeVisible();
  await button("Reset style").click();
  await expect(button("No pet")).toHaveAttribute("aria-pressed", "true");
  await button("Puspin").click();
  const cat = page.getByLabel("Cat name", {exact:true});
  const initial = await cat.inputValue();
  expect(initial).toBeTruthy();
  await button("Shuffle cat name").click();
  await expect(cat).not.toHaveValue(initial);
  await cat.fill("Piña");
  await button("Topper").click();
  await button("Classic star").click();
  await button("Lights").click();
  await button("Multicolor").click();
  await button("Base").click();
  await button("Brass pot").click();
  await button("Backdrop").click();
  await button("Parol lane").click();
  await expect(
    page.getByRole("img", { name: /Classic star, Multicolor, Brass pot/ }),
  ).toBeInViewport();
  await page.screenshot({ path: info.outputPath("lanterns.png") });
  await button("Simbang Gabi").press("Enter");
  await expect(page.getByText(/Parols light the way/)).toBeVisible();
  await expect(
    page.getByLabel("Interactive tree").locator("div").first(),
  ).toHaveCSS("background-image", /simbang-gabi/);
  await expect(button("Continue to details")).toBeInViewport({ ratio: 1 });
  await button("Rotate left").click();
  await button("Zoom in").click();
  await button("Reset view").click();
  await button("Continue to details").click();
  await page.getByLabel("Tree name").fill("Tala");
  await button("Edit appearance").click();
  await page.getByRole("combobox", { name: /Wika/ }).selectOption("fil");
  await page.setViewportSize({ width: 320, height: 640 });
  await button("Alaga").click();
  await expect(button("Puspin")).toHaveAttribute("aria-pressed", "true");
  await expect(button("Wala")).toBeVisible();
  await button("Tanawin").click();
  await expect(button("Simbang Gabi")).toHaveAttribute("aria-pressed", "true");
  await expect(page.getByText(/Sa liwanag ng mga parol/)).toBeVisible();
  await button("Mga ilaw").click();
  await expect(button("Makulay")).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator("canvas")).toBeInViewport();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await button("Tumuloy sa mga detalye").click();
  await page.getByRole("combobox", { name: /Wika/ }).selectOption("en");
  await expect(page.getByLabel("Tree name")).toHaveValue("Tala");
  await button("Create my tree").click();
  await expect(page.getByText("synthetic-only")).toBeVisible();
  expect(saved).toEqual({
    action: "create",
    name: "Tala",
    themeId: "pasko-v1",
    glow: "multicolor",
    appearance: {
      topper: "classic",
      companion: "puspin",
      petNames: { puspin: "Piña" },
      environment: "simbang-gabi",
      base: "brass",
    },
  });
});

test("pets release their buffers and settle without a background render loop", async ({
  page,
}) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await page.route("**/api/owner", (route) =>
    route.fulfill({ json: { themes } }),
  );
  await page.addInitScript(() => {
    const proto = WebGL2RenderingContext.prototype;
    const create = proto.createBuffer,
      remove = proto.deleteBuffer,
      clear = proto.clear;
    let buffers = 0,
      frames = 0;
    proto.createBuffer = function () {
      const result = create.call(this);
      if (result) document.documentElement.dataset.buffers = String(++buffers);
      return result;
    };
    proto.deleteBuffer = function (buffer) {
      if (buffer) document.documentElement.dataset.buffers = String(--buffers);
      remove.call(this, buffer);
    };
    proto.clear = function (mask) {
      document.documentElement.dataset.frames = String(++frames);
      clear.call(this, mask);
    };
  });
  await page.goto("/trees?new");
  const click = (name: string) =>
    page.getByRole("button", { name, exact: true }).click();
  const count = (key: string) =>
    page.evaluate((k) => Number(document.documentElement.dataset[k]), key);
  await click("Pet");
  await expect.poll(() => count("frames")).toBeGreaterThan(0);
  const baseline = await count("buffers");
  for (const pet of ["Aspin", "Puspin", "Both"]) {
    await click(pet);
    const scene = page.getByRole("region", { name: "Interactive tree" });
    for (const species of pet === "Both" ? ["Aspin", "Puspin"] : [pet]) {
      const input = page.getByLabel(species === "Aspin" ? "Dog name" : "Cat name", {exact:true});
      const name = await input.inputValue();
      expect(name).not.toBe(species);
      await expect(scene.getByText(name, { exact: true })).toBeVisible();
    }
    if (pet === "Both") {
      await page.getByLabel("Dog name", {exact:true}).fill("Bantay");
      await page.getByLabel("Cat name", {exact:true}).fill("Muning");
      await expect(scene.getByText("Bantay")).toBeVisible();
      await expect(scene.getByText("Muning")).toBeVisible();
      await page.screenshot({path:test.info().outputPath("pet-names.png"), fullPage:true});
    }
    await expect.poll(() => count("buffers")).toBeGreaterThan(baseline);
    await click("No pet");
    await expect.poll(() => count("buffers")).toBe(baseline);
  }
  await page.emulateMedia({ reducedMotion: "no-preference" });
  const start = await count("frames");
  await click("Puspin");
  await expect.poll(() => count("frames")).toBeGreaterThan(start + 4);
  await click("Pause pet movement");
  await page.waitForTimeout(250);
  const paused = await count("frames");
  await page.waitForTimeout(300);
  expect(await count("frames")).toBe(paused);
  await click("Resume pet movement");
  await click("Play with pet");
  await expect.poll(() => count("frames")).toBeGreaterThan(paused + 4);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(page.getByRole("button", { name: "Play with pet" })).toBeHidden();
  await page.waitForTimeout(250);
  const settled = await count("frames");
  await page.waitForTimeout(300);
  expect(await count("frames")).toBe(settled);
});

test("private code replacement is deliberate, copyable and scoped to the chosen tree", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 740 });
  const code = "synthetic".padEnd(43, "x");
  let replacements = 0;
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "clipboard", {
      value: {
        writeText: async (value: string) => {
          if (!value.startsWith("synthetic")) throw Error();
        },
      },
    });
  });
  await page.route("**/api/owner", (route) => {
    const { command } = route.request().postDataJSON();
    const tree = {
      id: treeId,
      name: "Pasko",
      themeId: "pasko-v1",
      glow: "gold",
      placements: [],
      received: [],
    };
    if (command.action === "home")
      return route.fulfill({
        json: { trees: [tree, { ...tree, id: "other", name: "Tala" }], themes },
      });
    expect(command.treeId).toBe(treeId);
    if (command.action === "replaceCode") {
      replacements++;
      return route.fulfill({ json: { treeId, code } });
    }
    expect(command.action).toBe("open");
    return route.fulfill({ json: { tree } });
  });
  await page.goto("/trees");
  const privateCode = page
    .getByText("Private recovery code", { exact: true })
    .first();
  await privateCode.press("Enter");
  await expect(
    page.locator("main details[open]").getByText(/No email needed/),
  ).toBeVisible();
  expect(replacements).toBe(0);
  await page.getByRole("button", { name: "Replace private code" }).click();
  await expect(page.locator("code")).toHaveText(code);
  await page.getByRole("button", { name: "Copy private code" }).click();
  await expect(page.getByText("Code copied.")).toBeVisible();
  expect(page.url()).not.toContain(code);
  expect(
    await page.evaluate(() => JSON.stringify([sessionStorage, localStorage])),
  ).not.toContain(code);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
  await page.getByRole("button", { name: "I’ve saved my code" }).click();
  await page.getByRole("button", { name: "Tree settings" }).click();
  await expect(page.getByText(code)).toHaveCount(0);
  await page.getByLabel("Language / Wika").selectOption("fil");
  await page.getByText("Pribadong code sa pagbawi", { exact: true }).click();
  await expect(
    page.getByRole("button", { name: "Palitan ang pribadong code" }),
  ).toBeVisible();
  expect(replacements).toBe(1);
});

test("creation survives a temporary outage and extra link parameters", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/owner", (route) => {
    if (++attempts === 1) return route.fulfill({ status: 503, json: {} });
    return route.fulfill({ json: { trees: [], themes } });
  });
  await page.goto("/trees?new&fbclid=example");
  await expect(page.getByRole("button", { name: "Continue to details" })).toBeVisible();
  expect(attempts).toBe(2);
});

test("owner loading respects security and rate-limit errors", async ({ page }) => {
  let attempts = 0;
  await page.route("**/api/owner", (route) =>
    route.fulfill({ status: ++attempts === 1 ? 403 : 429, json: {} }),
  );
  await page.goto("/trees?new");
  await expect(page.getByRole("main").getByRole("alert")).toContainText(/regular browser|official site/);
  await page.getByRole("button", { name: "Try again" }).click();
  await expect(page.getByRole("main").getByRole("alert")).toContainText("15 minutes");
  expect(attempts).toBe(2);
});
