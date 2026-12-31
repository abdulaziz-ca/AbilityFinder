const { test, expect } = require("@playwright/test");
const { gotoReadyAllPrograms } = require("./app-ready");

async function openBrowse(page) {
  await gotoReadyAllPrograms(page);
  await page.locator(".js-browse").first().click();
  await expect(page.locator("#browseResults .browse-card").first()).toBeVisible();
}
// The first 48 cards appear at once and the rest follow; wait for the whole list.
const filled = (page) => expect(page.locator("#browseResults [data-filling]")).toHaveCount(0);
const total = async (page) => { await filled(page); return page.locator("#browseResults .browse-card").count(); };
// Name + whether each rendered card carries the "aimed at this" marker, in order.
const cards = async (page) => {
  await filled(page);
  return page.locator("#browseResults .browse-card").evaluateAll((els) =>
    els.map((el) => ({ name: el.querySelector("h3").textContent.trim(), match: el.classList.contains("dis-match") })));
};

test("browse cards keep an unboxed full-width value and align their guide buttons", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 850 });
  await openBrowse(page);
  const cards = page.locator('#browseResults .browse-card');
  const coverage = cards.filter({ has: page.locator('[data-id="adult-health-benefit"]') });
  const money = cards.filter({ has: page.locator('[data-id="cdb-adult"]') });
  await expect(coverage.locator('.value-label')).toHaveText('What you get');
  await expect(coverage.locator('.amount-sub')).toHaveText('Alberta publishes no annual dollar value');
  await expect(money.locator('.amount-money')).toContainText('$2,450.40');
  await expect(money.locator('.amount-tag')).toHaveText('Maximum. You may get less.');
  await expect(money.locator('.amount-sub')).toHaveText('Per year ($204.20/mo)');
  const firstPair = await cards.evaluateAll(els => els.slice(0, 2).map(card => {
    const box = el => el.getBoundingClientRect();
    const value = card.querySelector('.benefit-value');
    const button = box(card.querySelector('.apply'));
    return { x: box(card).x, bottom: button.bottom, under: button.top >= box(value).bottom, width: box(value).width, rowWidth: card.clientWidth - parseFloat(getComputedStyle(card).paddingLeft) - parseFloat(getComputedStyle(card).paddingRight), border: getComputedStyle(value).borderTopWidth, background: getComputedStyle(value).backgroundColor };
  }));
  expect(firstPair[0].x).toBeLessThan(firstPair[1].x);
  expect(firstPair[0].bottom).toBeCloseTo(firstPair[1].bottom, 0);
  for (const { under, width, rowWidth, border, background } of firstPair) {
    expect(under).toBe(true);
    expect(width).toBeCloseTo(rowWidth, 0);
    expect(border).toBe('1px');
    expect(background).toBe('rgba(0, 0, 0, 0)');
  }
  await page.setViewportSize({ width: 320, height: 800 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  expect((await coverage.locator('.apply').boundingBox()).height).toBeGreaterThanOrEqual(44);
});

test.describe("Browse by disability and need", () => {
  test("vision puts vision programs first and the note counts them", async ({ page }) => {
    await openBrowse(page);
    const all = await total(page);
    await page.locator('[data-bdis="vision"]').click();
    const list = await cards(page);
    expect(list.length).toBe(all);
    expect(list[0].match).toBe(true);
    const note = page.locator(".browse-disnote").first();
    const n = Number((await note.textContent()).match(/(\d+) program/)[1]);
    expect(n).toBeGreaterThan(0);
    expect(list.filter((c) => c.match).length).toBeGreaterThanOrEqual(n);
    // matches are contiguous at the top
    expect(list.findIndex((c) => !c.match)).toBeGreaterThanOrEqual(n);
  });

  test("Getting around puts paratransit first without hiding anything", async ({ page }) => {
    await openBrowse(page);
    const all = await total(page);
    await page.locator('[data-bneed="transitBarrier"]').click();
    const list = await cards(page);
    expect(list.length).toBe(all);
    expect(list[0].match).toBe(true);
    expect(list[0].name).toMatch(/transit|handi|dart|bus|paratransit|mobility|ride|taxi|travel/i);
    await expect(page.locator(".browse-neednote")).toContainText("aimed specifically at this need");
    await page.locator('[data-bneed="all"]').click();
    await expect(page.locator(".browse-neednote")).toHaveCount(0);
    expect(await total(page)).toBe(all);
  });

  test("with both rows chosen, programs matching both come before either", async ({ page }) => {
    await openBrowse(page);
    await page.locator('[data-bdis="physical"]').click();
    await page.locator('[data-bneed="equipment"]').click();
    const ranks = await page.evaluate(() => browseFiltered().map((b) =>
      (isDisSpecific(b, "physical") ? 1 : 0) + (isNeedSpecific(b, "equipment") ? 1 : 0)));
    expect(ranks.length).toBeGreaterThan(0);
    expect(ranks).toEqual([...ranks].sort((a, b) => b - a));
    expect(ranks[0]).toBe(2);
    expect(ranks).toContain(1);
  });

  test("need chips work from the keyboard", async ({ page }) => {
    await openBrowse(page);
    const chip = page.locator('[data-bneed="homeAccess"]');
    await chip.focus();
    await expect(chip).toBeFocused();
    await page.keyboard.press("Enter");
    await expect(page.locator('[data-bneed="homeAccess"]')).toHaveClass(/on/);
    const any = page.locator('[data-bneed="all"]');
    await any.focus();
    await page.keyboard.press("Space");
    await expect(page.locator('[data-bneed="all"]')).toHaveClass(/on/);
    await expect(page.locator(".browse-neednote")).toHaveCount(0);
  });
});
