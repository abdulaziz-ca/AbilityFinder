"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const noOverflow = async page => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);
// Links that are a next step, not words inside a sentence.
const small = (page, scope) => page.locator(`${scope} a.k-act, ${scope} a.k-btn, ${scope} summary, ${scope} .topic-links a`).evaluateAll(els => els
  .filter(el => el.getClientRects().length && el.getBoundingClientRect().height < 43.5).map(el => el.textContent.trim()));

for (const name of ["appeals", "payments", "moving", "helping"]) {
  test(`${name}: entries start closed, open to large targets, and fit 320px`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 800 });
    await page.goto(`/guides/${name}.html`);
    const cards = page.locator(".topic-page details.k-more");
    expect(await cards.count()).toBeGreaterThan(4);
    await expect(page.locator(".topic-page details.k-more[open]")).toHaveCount(0);
    await cards.first().locator(":scope > summary").press("Enter");
    await expect(cards.first()).toHaveAttribute("open", "");
    await page.locator(".topic-page details").evaluateAll(all => all.forEach(d => { d.open = true; }));
    await noOverflow(page);
    expect(await small(page, ".topic-page .detail-main .k-more")).toEqual([]);
  });
}

test("a denied card shows two steps, each with its deadline on its own line", async ({ page }) => {
  await page.goto("/guides/appeals.html");
  const card = page.locator("#topic-cpp");
  await card.locator(":scope > details > summary").click();
  await expect(card.locator(".k-step")).toHaveCount(2);
  await expect(card.locator(".k-due strong")).toHaveText([/^90 days after you receive/, /within 90 days/]);
  await expect(card.locator(".k-step-n")).toHaveText(["Step 1", "Step 2: if you still disagree"]);
});

test("free help leads each organization with one button and folds after three", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/guides/aish.html");
  await page.locator(".free-help").evaluate(d => { d.open = true; });
  const rows = page.locator(".free-help .fh-row");
  for (const row of await rows.all()) await expect(row.locator("a.k-btn.main")).toHaveCount(1);
  const rest = page.locator(".free-help .fh-rest");
  await expect(rest.locator(":scope > summary")).toHaveText("Show 1 more");
  await expect(rest.locator(".fh-row")).toBeHidden();
  await rest.locator(":scope > summary").click();
  await expect(rest.locator(".fh-row")).toBeVisible();
  // A phone number stays on one line.
  for (const number of await page.locator(".free-help .fh-n").all()) expect(await number.evaluate(n => n.getClientRects().length)).toBeLessThanOrEqual(1);
  await noOverflow(page);
});

test("letter, tribunal and My applications use full-size next steps at 320px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  for (const view of ["letter", "tribunal"]) {
    await gotoReady(page, `/?view=${view}&for=cpp-disability`);
    await expect(page.locator(`#${view}Root .k-due strong`)).toContainText("90 days");
    await page.locator(`#${view}Root details`).evaluateAll(all => all.forEach(d => { d.open = true; }));
    expect(await small(page, `#${view}Root`)).toEqual([]);
    await noOverflow(page);
  }
  await page.evaluate(async () => { await ensurePacks(["AB"]); answers.province = "AB"; progress = { aish: "denied" }; setState("applications"); });
  const card = page.locator('[data-app="aish"]');
  await expect(card.locator(".apps-quote .k-due strong")).toContainText("30 days");
  await expect(card.locator(".k-act.main")).toHaveCount(1);
  expect(await small(page, "#appsRoot")).toEqual([]);
  await noOverflow(page);
});

// The page scripts that open a linked card (showTopicSection, guide-prefs) live outside
// appeals.js: this fails if they stop opening it.
test("a link to a program opens its card, in the app and static", async ({ page }) => {
  await page.goto("/guides/appeals.html#topic-cpp");
  await expect(page.locator("#topic-cpp > details")).toHaveAttribute("open", "");
  await gotoReady(page, "/?view=letter&for=cpp-disability");
  await page.locator("#letter-steps").click();
  await expect(page.locator("#topic-cpp > details")).toHaveAttribute("open", "");
  await expect(page.locator("#topic-cpp h3")).toBeFocused();
});
