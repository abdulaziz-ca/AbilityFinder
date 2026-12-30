"use strict";
// Calmer topic pages: one closed card per entry, the main answer open.
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const PAGES = ["documents", "tax-time", "aish-or-adap", "working-on-assistance", "dtc-changes"];
const open = async (page, id) => {
  await gotoReady(page);
  await page.evaluate((id) => navigateTopic(id), id);
  await expect(page.locator(".topic-page h1")).toBeVisible();
};
const openCards = (page) => page.locator(".t2-card > details[open]");

test("cards start closed, and a link, an anchor and print open them", async ({ page }) => {
  await open(page, "documents");
  await expect(page.locator(".t2-card")).toHaveCount(11);
  await expect(openCards(page)).toHaveCount(0);
  await page.evaluate(() => showTopicSection("topic-medical-form"));
  await expect(openCards(page)).toHaveCount(1);
  await expect(page.locator("#topic-h-medical-form")).toBeFocused();
  await expect(page.locator("#topic-medical-form .k-pairs dt").first()).toHaveText("Disability Tax Credit (DTC)");
  await page.goto("/guides/documents.html#topic-sin");
  await expect(openCards(page)).toHaveCount(1);
  await expect(page.locator("#topic-sin .guide-list").first()).toBeVisible();
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(openCards(page)).toHaveCount(11);
});

test("a card opens from the keyboard", async ({ page }) => {
  await page.goto("/guides/tax-time.html");
  await page.locator("#topic-dates > details > summary").press("Enter");
  await expect(page.locator("#topic-dates .eligibility-list")).toBeVisible();
});

test("open sections come first, then the closed rows in one list", async ({ page }) => {
  for (const id of ["aish-or-adap", "tax-time"]) {
    await page.goto(`/guides/${id}.html`);
    const cards = await page.locator(".topic-section[id]").evaluateAll((all) => all.map((s) => s.classList.contains("t2-card")));
    expect(cards.slice(cards.indexOf(true), cards.lastIndexOf(true) + 1)).not.toContain(false);
    expect(cards[0]).toBe(false);
    expect(cards.at(-1)).toBe(true);
  }
});

test("the short answer and the next step stay open", async ({ page }) => {
  await page.goto("/guides/aish-or-adap.html");
  await expect(page.locator("#topic-short-answer .detail-about").first()).toBeVisible();
  await page.goto("/guides/dtc-changes.html");
  await expect(page.locator("#topic-short .topic-status")).toBeVisible();
  await expect(page.locator("#topic-now ol.guide-list")).toBeVisible();
});

test("targets are at least 44px at 390px and nothing overflows at 320px", async ({ page }) => {
  await gotoReady(page);
  for (const id of PAGES) {
    for (const path of [null, `/guides/${id}.html`]) {
      await page.setViewportSize({ width: 390, height: 800 });
      if (path) await page.goto(path);
      else { await open(page, id); }
      await page.locator(".topic-page details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
      const small = await page.locator(".topic-page a, .topic-page button, .topic-page summary").evaluateAll((els) => els
        .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
        .map((el) => el.textContent.trim()));
      expect(small, `${id} ${path || "app"}`).toEqual([]);
      await page.setViewportSize({ width: 320, height: 800 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${id} ${path || "app"}`).toBeLessThanOrEqual(320);
    }
    await gotoReady(page);
  }
});
