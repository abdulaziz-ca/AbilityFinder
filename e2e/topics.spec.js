"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const openAishGuide = (page) => page.evaluate(async () => {
  await ensurePacks(["AB"]);
  detailFrom = "results";
  setState("detail", { detailId: "aish" });
});
const openAishLinks = async (page) => {
  await openAishGuide(page);
  await page.locator(".detail .g-related > summary").click(); // topic links sit in "Related help"
};
const link = (page) => page.getByRole("link", { name: "AISH or ADAP? See the differences" });

test("opens from the AISH guide, keeps the page on reload, and goes back", async ({ page }) => {
  await gotoReady(page);
  await openAishLinks(page);
  await link(page).click();
  await expect(page.locator(".topic-page h1")).toHaveText("AISH or ADAP?");
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState({})).topicId)).toBe("aish-or-adap");
  await page.reload();
  await expect(page.locator(".topic-page h1")).toHaveText("AISH or ADAP?");
  await page.locator("[data-topic-back]").first().click();
  await expect(page.locator("h1.detail-title")).toContainText("AISH");
  await expect(page.locator(".detail .g-related a", { hasText: "AISH or ADAP? See the differences" })).toHaveCount(1);
});

test("the comparison is a real table with row and column headers", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => navigateTopic("aish-or-adap"));
  const table = page.getByRole("table");
  await expect(table.getByRole("columnheader")).toHaveText(["Question", "AISH", "ADAP"]);
  await expect(table.getByRole("rowheader")).toHaveCount(9);
  await expect(table.getByRole("rowheader", { name: "Appeal a medical refusal" })).toHaveCount(1);
});

for (const width of [320, 390]) {
  test(`fits ${width}px with full-size targets`, async ({ page }) => {
    await page.setViewportSize({ width, height: 800 });
    await gotoReady(page);
    await page.evaluate(() => navigateTopic("aish-or-adap"));
    const check = async () => {
      expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
      const small = await page.locator(".topic-page a, .topic-page button, .topic-page summary").evaluateAll((els) => els
        .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
        .map((el) => el.textContent.trim()));
      expect(small).toEqual([]);
    };
    await check();
    await page.locator(".topic-page details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
    await check();
    await page.goto("/guides/aish-or-adap.html");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  });
}

test("the static page has the same content, sources and links", async ({ page }) => {
  await page.goto("/guides/aish-or-adap.html");
  await expect(page.locator("h1")).toHaveText("AISH or ADAP?");
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://abilityfinder.ca/guides/aish-or-adap");
  await expect(page.getByRole("table").getByRole("rowheader")).toHaveCount(9);
  await expect(page.locator(".topic-section")).toHaveCount(10);
  await expect(page.locator('.topic-section a[href="/guides/adap"]').last()).toBeVisible();
  for (const id of ["aish", "adap"]) {
    const guide = await (await page.request.get(`/guides/${id}.html`)).text();
    expect(guide).toContain('href="/guides/aish-or-adap"');
  }
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/guides/aish-or-adap<");
  expect(await (await page.request.get("/guides/")).text()).toContain('href="/guides/aish-or-adap"');
});

test("French chrome marks the English content", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { LANG = "fr"; applyA11y(); navigateTopic("aish-or-adap"); });
  await expect(page.locator(".topic-page .eyebrow")).toHaveText("Comparaison");
  await expect(page.locator(".topic-page h1")).toHaveAttribute("lang", "en");
  await expect(page.locator(".topic-sources summary").first()).toHaveText("Sources officielles");
  await expect(page.getByRole("table")).toBeVisible();
  expect(await page.locator(".topic-section > div[lang=en], .t2-card .k-more-b > div[lang=en]").count()).toBe(9);
});

test("Back returns to a topic restored by a reload", async ({ page }) => {
  await gotoReady(page);
  await openAishLinks(page);
  await link(page).click();
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState({})).topicId)).toBe("aish-or-adap");
  await page.reload();
  await expect(page.locator(".topic-page h1")).toHaveText("AISH or ADAP?");
  await page.evaluate(() => setState("detail", { detailId: "aish" }));
  await expect(page.locator("h1.detail-title")).toContainText("AISH");
  await page.goBack();
  await expect(page.locator(".topic-page h1")).toHaveText("AISH or ADAP?");
});
