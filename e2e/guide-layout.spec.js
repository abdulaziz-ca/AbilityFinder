// The calmer guide layout: facts said once, closed rows that open when something
// points at them, one focus ring, a sensible phone order, and no side scrolling.
"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const openGuide = (page, id, pack, province) => page.evaluate(async ([id, pack, province]) => {
  await ensurePacks([pack]);
  answers.province = province;
  detailFrom = "browse";
  setState("detail", { detailId: id });
}, [id, pack, province]);
const row = (page, key) => page.locator(`.detail .k-more.g-${key}`);
const noOverflow = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);

test("the facts strip matches the record and the amount is said once", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  const record = await page.evaluate(() => { const b = BENEFITS.find((x) => x.id === "aish"); return { amount: b.amount, time: b.detail.time || BENEFIT_META[b.id].wait, effort: BENEFIT_META[b.id].effort }; });
  const facts = page.locator(".detail .g-facts > div");
  await expect(facts).toHaveCount(3);
  await expect(facts.nth(0).locator(".detail-amount")).toHaveText(record.amount);
  await expect(facts.nth(1)).toContainText(record.time);
  await expect(facts.nth(2)).toContainText(record.effort);
  await expect(page.locator(".detail .detail-amount")).toHaveCount(1);
  expect((await page.locator(".detail .detail-main").textContent()).split(record.amount)).toHaveLength(2);
});

test("rows start closed, open from the keyboard and stay open after a progress change", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  expect(await page.locator(".detail .k-more[open]").count()).toBe(0);
  const tips = row(page, "tips");
  await tips.locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await expect(tips).toHaveAttribute("open", "");
  await page.locator(".side-track [data-track]").selectOption("denied");
  await expect(page.locator(".side-track [data-track]")).toBeFocused();
  await expect(row(page, "tips")).toHaveAttribute("open", "");
  // Marked as denied: that row opens by itself, the others stay closed.
  await expect(row(page, "denied")).toHaveAttribute("open", "");
  await expect(row(page, "pay")).not.toHaveAttribute("open", "");
});

test("printing opens every row and closes the ones it opened", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  for (const url of [null, "/guides/aish.html"]) {
    if (url) await page.goto(url);
    const rows = page.locator("details.k-more.g-row, details.g-show");
    const total = await rows.count();
    expect(total).toBeGreaterThan(3);
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await expect(page.locator("details.k-more.g-row[open], details.g-show[open]")).toHaveCount(total);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator("details.k-more.g-row[open], details.g-show[open]")).toHaveCount(0);
  }
});

test("a link into a closed row opens it, in the app and on a static guide", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  await page.evaluate(() => focusGuideSection("forms"));
  await expect(row(page, "help")).toHaveAttribute("open", "");
  await expect(page.locator('.detail .free-help [data-fh="forms"] h3')).toBeFocused();
  await page.goto("/guides/aish.html");
  await page.evaluate(() => { document.querySelector(".g-tips .k-more-b").id = "probe"; location.hash = "#probe"; });
  await expect(page.locator(".g-tips")).toHaveAttribute("open", "");
  await expect(page.locator("#probe")).toBeFocused();
});

test("the progress control shows one focus ring", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  const rings = async (scope) => {
    await page.locator(`${scope} [data-track]`).first().focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    return page.locator(`${scope} .track`).first().evaluate((box) => [box, box.querySelector("select")].filter((el) => {
      const s = getComputedStyle(el);
      return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
    }).length);
  };
  expect(await rings(".side-track")).toBe(1);
  await page.evaluate(() => { setStage("aish", "saved"); setState("applications"); });
  expect(await rings(".apps-control")).toBe(1);
});

test("on a phone the apply button comes before the first section", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  for (const url of [null, "/guides/aish.html"]) {
    if (url) await page.goto(url);
    const button = page.locator(".g-phone .g-primary");
    await expect(button).toBeVisible();
    await expect(page.locator(".side-card .g-primary")).toBeHidden();
    const y = async (locator) => (await locator.boundingBox()).y;
    expect(await y(button)).toBeGreaterThan(await y(page.locator(".g-facts")));
    expect(await y(button)).toBeLessThan(await y(page.locator(".detail-main > section.guide-block").first()));
    expect(await y(page.locator(".side-card"))).toBeGreaterThan(await y(page.locator(".g-more")));
  }
});

test("no side scrolling at 320px, app and static, with every row open", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 320, height: 800 });
  await gotoReady(page);
  const guides = [["dtc", "AB", "AB"], ["odsp", "ON", "ON"], ["aish", "AB", "AB"], ["qc-aide-sociale", "QC", "QC"], ["csg-dse", "AB", "AB"]];
  const openAll = () => page.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
  for (const [id, pack, province] of guides) {
    await openGuide(page, id, pack, province);
    await openAll();
    await noOverflow(page);
  }
  for (const [id] of guides) {
    await page.goto(`/guides/${id}.html`);
    await openAll();
    await noOverflow(page);
  }
});
