import { expect, test } from "@playwright/test";
test.use({
  baseURL: process.env.PLAYWRIGHT_BASE_URL ?? "http://localhost:3000",
  channel: process.env.PLAYWRIGHT_CHANNEL,
  viewport: { width: 320, height: 640 },
});
test("the public notice is keyboard accessible and has a reporting channel", async ({
  page,
}) => {
  await page.goto("/");
  await page.getByRole("link", { name: /Privacy, terms/ }).press("Enter");
  await expect(
    page.getByRole("heading", { name: "Privacy and terms" }),
  ).toBeVisible();
  await expect(page.locator('a[href^="mailto:"]')).toBeVisible();
  await expect(page.getByText(/Only dates and counts/)).toBeVisible();
  await expect(page.getByText(/Only guests may leave gifts/)).toBeVisible();
  await expect(page.getByText(/January 4, 2027 .*Philippine time/)).toBeVisible();
  await page.getByLabel("Language / Wika").selectOption("fil");
  await expect(page.getByText(/Petsa at bilang lang/)).toBeVisible();
  await expect(page.getByText(/Mga bisita lang/)).toBeVisible();
  await expect(page.getByText(/Enero 4, 2027 .*oras sa Pilipinas/)).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(
    320,
  );
});
