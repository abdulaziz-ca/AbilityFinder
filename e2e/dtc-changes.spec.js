"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const open = async (page) => {
  await gotoReady(page);
  await page.evaluate(() => navigateTopic("dtc-changes"));
  await expect(page.locator(".topic-page h1")).toHaveText("Proposed changes to the disability tax credit");
};
const openAll = (page) => page.locator(".topic-page details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
const sizes = async (page) => {
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const small = await page.locator(".topic-page a, .topic-page button, .topic-page summary").evaluateAll((els) => els
    .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
    .map((el) => el.textContent.trim()));
  expect(small).toEqual([]);
};

test("says it is not law and shows the map and the 44 conditions", async ({ page }) => {
  await open(page);
  await expect(page.locator(".topic-page .detail-lede")).toContainText("Not law yet.");
  await expect(page.locator(".topic-status")).toContainText("royal assent");
  await openAll(page);
  await expect(page.getByRole("list").filter({ has: page.locator(".topic-map-card") }).locator(".topic-map-card h3"))
    .toHaveText(["Canada Disability Benefit", "Registered Disability Savings Plan", "Child Disability Benefit", "Canada Workers Benefit disability supplement"]);
  await openAll(page);
  await expect(page.locator("#topic-conditions details.topic-more:not(.topic-sources) li")).toHaveCount(44);
});

test("a map card opens its guide", async ({ page }) => {
  await open(page);
  await page.locator("#topic-opens summary").first().click();
  await page.locator('.topic-map [data-topic-guide="cwb-disability"]').click();
  await expect(page.locator("h1.detail-title")).toContainText("Canada Workers Benefit");
});

test("fits 320px in the app and as a guide, with all expanders open", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page);
  await sizes(page);
  await openAll(page);
  await sizes(page);
  await page.addStyleTag({ content: "html { font-size: 200% !important; }" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await page.goto("/guides/dtc-changes.html");
  await openAll(page);
  await sizes(page);
});

test("prints the map and the long wording", async ({ page }) => {
  await open(page);
  await page.emulateMedia({ media: "print" });
  await openAll(page);
  await expect(page.locator(".topic-map-card")).toHaveCount(4);
  await expect(page.locator(".topic-map-card").last()).toBeVisible();
  await expect(page.getByText("Down syndrome/trisomy 21")).toBeVisible();
  await expect(page.locator(".topic-print")).toBeHidden();
});

test("the static page and the four guides link together", async ({ page }) => {
  await page.goto("/guides/dtc-changes.html");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://abilityfinder.ca/guides/dtc-changes");
  await expect(page.locator(".topic-section")).toHaveCount(8);
  for (const id of ["dtc", "cdb-adult", "rdsp", "child-disability-benefit"]) {
    const guide = await (await page.request.get(`/guides/${id}.html`)).text();
    expect(guide).toContain('href="/guides/dtc-changes"');
  }
  const both = await (await page.request.get("/guides/cdb-adult.html")).text();
  expect(both).toContain('href="/guides/tax-time"');
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/guides/dtc-changes<");
});

test("a guide shows both topic links in the app", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("detail", { detailId: "cdb-adult" }));
  await page.locator(".detail .k-more.g-related > summary").click();
  for (const id of ["tax-time", "dtc-changes"]) await expect(page.locator(`.topic-cta [data-open-topic="${id}"]`)).toBeVisible();
  await page.locator('[data-open-topic="dtc-changes"]').click();
  await expect(page.locator(".topic-page h1")).toHaveText("Proposed changes to the disability tax credit");
});
