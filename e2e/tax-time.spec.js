"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const open = async (page) => {
  await gotoReady(page);
  await page.evaluate(() => navigateTopic("tax-time"));
  await expect(page.locator(".topic-page h1")).toHaveText("Tax-time checklist");
};
const box = (page, id) => page.locator(`[data-topic-tick="${id}"]`);
const savedTicks = (page) => page.evaluate(async () => (await AbilityFinderDB.loadState({})).topicTicks || []);

test("ticks stay after a reload and Start over clears them", async ({ page }) => {
  await open(page);
  await box(page, "t4a").check();
  await box(page, "t5007").check();
  await expect.poll(() => savedTicks(page)).toEqual(["t4a", "t5007"]);
  await page.reload();
  await expect(box(page, "t4a")).toBeChecked();
  await expect(box(page, "t5007")).toBeChecked();
  await expect(box(page, "t4e")).not.toBeChecked();
  page.on("dialog", (dialog) => dialog.accept());
  await page.locator("#brandHome, .brand").first().click();
  await expect.poll(() => savedTicks(page)).toEqual([]);
  await page.evaluate(() => navigateTopic("tax-time"));
  await expect(box(page, "t4a")).not.toBeChecked();
});

test("works and prints with nothing ticked", async ({ page }) => {
  await open(page);
  // A real print fires beforeprint, which opens the closed rows; emulating print media does not.
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".topic-ticks li")).toHaveCount(9);
  await expect(box(page, "t4a")).toBeVisible();
  await expect(page.getByRole("table").getByRole("columnheader")).toHaveText(["Item", "Line (2025 return)", "Who it applies to", "2026 amount"]);
  await expect(page.locator(".topic-print")).toBeHidden();
  await expect(page.locator(".topic-page progress, .topic-page [role=progressbar]")).toHaveCount(0);
});

test("a provincial credit opens its guide", async ({ page }) => {
  await open(page);
  await page.locator("#topic-provincial summary").first().click();
  await page.locator('[data-topic-guide="bc-sales-tax-credit"]').click();
  await expect(page.locator("h1.detail-title")).toContainText("Sales Tax Credit");
});

test("fits 320px with full-size targets", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  const check = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const small = await page.locator(".topic-page a, .topic-page button, .topic-page summary, .topic-ticks label").evaluateAll((els) => els
      .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
      .map((el) => el.textContent.trim()));
    expect(small).toEqual([]);
  };
  await check();
  await page.locator(".topic-page details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
  await check();
  await page.goto("/guides/tax-time.html");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
});

for (const [day, shown] of [["2027-02-10", true], ["2027-05-01", false], ["2026-12-28", false]]) {
  test(`My applications ${shown ? "offers" : "does not offer"} the checklist on ${day}`, async ({ page }) => {
    await page.clock.setFixedTime(new Date(`${day}T12:00:00`));
    await gotoReady(page);
    await page.evaluate(() => setState("applications"));
    await expect(page.locator("#appsRoot h1")).toBeVisible();
    const link = page.locator('[data-apps-topic="tax-time"]');
    await expect(link).toHaveCount(shown ? 1 : 0);
    if (!shown) return;
    await link.click();
    await expect(page.locator(".topic-page h1")).toHaveText("Tax-time checklist");
    await page.locator("[data-topic-back]").first().click();
    await expect(page.locator("#appsRoot h1")).toBeVisible();
  });
}

test("the static page has plain boxes, and the guides link to it", async ({ page }) => {
  await page.goto("/guides/tax-time.html");
  await expect(page.locator("h1")).toHaveText("Tax-time checklist");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://abilityfinder.ca/guides/tax-time");
  await expect(page.locator(".topic-section")).toHaveCount(12);
  await expect(page.locator(".topic-page input")).toHaveCount(0);
  await expect(page.locator("#topic-gather ul.doc-list li")).toHaveCount(9);
  for (const id of ["dtc", "medical-expense-tax-credit", "canada-caregiver-credit", "cdb-adult"]) {
    const guide = await (await page.request.get(`/guides/${id}.html`)).text();
    expect(guide).toContain('href="/guides/tax-time"');
  }
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/guides/tax-time<");
});
