"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const noOverflow = async page => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

test("menu loads appeals on demand, puts the province first, and reflows open details", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await gotoReady(page);
  expect(await page.evaluate(() => typeof AbilityFinderAppeals)).toBe("undefined");
  await page.evaluate(() => { answers.province = "NS"; });
  await page.locator("#headerMenuToggle").click();
  await page.locator('[data-nav="appeals"]').click();
  await expect(page.locator(".topic-page h1")).toHaveText("If a program says no");
  await expect(page.locator("#topic-dtc")).toBeVisible();
  await expect(page.locator(".topic-region").first()).toHaveId("topic-ns");
  await expect(page.locator(".topic-region-body[open]")).toHaveCount(1);
  const card = page.locator("#topic-ns-review");
  await expect(card).toBeVisible();
  // The card opens first, then its help and forms.
  await expect(card.locator(":scope > details")).not.toHaveAttribute("open");
  await card.locator(":scope > details > summary").press("Enter");
  await expect(card.locator(".topic-more")).not.toHaveAttribute("open");
  await card.locator(".topic-more > summary").press("Enter");
  await expect(card.locator(".topic-more a").first()).toBeVisible();
  await noOverflow(page);
  await page.locator(".topic-page details").evaluateAll(ds => ds.forEach(d => { d.open = true; }));
  await noOverflow(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await noOverflow(page);
});

for (const [id, key, text] of [
  ["bc-income-assistance", "assistance", "20 business days after you receive the reconsideration decision"],
  ["nl-disability-benefit", "nl-benefit", "No appeal steps published on the pages we read."],
]) {
  test(`${id} guide and static guide link to the same open province`, async ({ page }) => {
    await gotoReady(page);
    await page.evaluate(detailId => setState("detail", { detailId }), id);
    const block = page.locator(".appeal-body");
    const openDenied = () => page.locator("details.g-denied > summary").click();
    await openDenied();
    await expect(block).toContainText(text);
    const copy = await block.innerText();
    await block.locator("[data-open-topic]").click();
    await expect(page.locator(`#topic-${key}`)).toBeVisible();
    await expect(page.locator(`#topic-${key} h3, #topic-${key}[tabindex]`)).toBeFocused();
    await page.goto(`/guides/${id}.html`);
    await openDenied();
    await expect(block).toHaveText(copy, { useInnerText: true });
    await expect(block.locator("[data-letter]")).toHaveAttribute("href", `/?view=letter&for=${id}`);
    await expect(block.locator("[data-open-topic]")).toHaveAttribute("href", `/guides/appeals#topic-${key}`);
    await page.goto(`/guides/appeals.html#topic-${key}`);
    await expect(page.locator(`#topic-${key}`)).toBeVisible();
  });
}

for (const lang of ["en", "fr"]) {
  test(`denied applications use route or general advice (${lang})`, async ({ page }) => {
    await gotoReady(page);
    await page.evaluate(lang => {
      LANG = lang;
      progress = { dtc: "denied", rdsp: "denied" };
      setState("applications");
    }, lang);
    const dtc = page.locator('[data-app="dtc"]');
    await expect(dtc).toContainText(lang === "en" ? "Go by the date on your letter" : "Fiez-vous à la date sur votre lettre");
    await expect(dtc.locator(".apps-quote")).toContainText("90 days from the date on the notice");
    const other = page.locator('[data-app="rdsp"]');
    await expect(other).toContainText(lang === "en" ? "Read the letter" : "Lisez la lettre");
    await expect(other.locator("[data-apps-topic]")).toHaveAttribute("href", "/guides/appeals");
    await dtc.locator("[data-apps-topic]").click();
    await expect(page.locator("#topic-dtc h3")).toBeFocused();
  });
}

// The first "denied" downloads the appeal steps. The redraw used to drop keyboard focus
// and read out the general step instead of the program's own.
test("the first denied keeps focus and announces the program's own step", async ({ page }) => {
  await page.route("**/appeals.js*", async route => { await new Promise(done => setTimeout(done, 400)); await route.continue(); });
  await gotoReady(page);
  await page.evaluate(() => { progress = { dtc: "submitted" }; setState("applications"); });
  expect(await page.evaluate(() => typeof AbilityFinderAppeals)).toBe("undefined");
  const select = page.locator('#appsRoot [data-track="dtc"]');
  await select.focus();
  await select.selectOption("denied");
  await expect(page.locator("#appsRoot .apps-quote").first()).toContainText("90 days");
  await expect(page.locator('#appsRoot [data-track="dtc"]')).toBeFocused();
  const spoken = await page.locator("#routeLive").textContent();
  const words = await page.evaluate(() => { const s = document.createElement("span"); s.innerHTML = appsStepText(applicationCases()[0]); return [s.textContent, applicationCases()[0].step.key]; });
  expect(words[1]).toBe("deniedAppeal");
  expect(spoken).toContain(words[0]);
});
