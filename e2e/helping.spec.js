"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const noOverflow = async page => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
const pick = async (page, province, task) => {
  await page.getByLabel("Their province").selectOption(province);
  await page.getByLabel("What do you need to do?").selectOption(task);
};

test("menu opens the guide; a pick shows one answer and saves nothing", async ({ page }) => {
  await gotoReady(page);
  expect(await page.evaluate(() => typeof AbilityFinderHelping)).toBe("undefined");
  await page.evaluate(() => { answers.province = "BC"; });
  await page.locator("#headerMenuToggle").click();
  await page.locator('[data-nav="helping"]').click();
  await expect(page.locator(".topic-page h1")).toHaveText("Applying for someone else");
  await expect(page.getByLabel("Their province")).toHaveValue("BC");
  const result = page.locator("[data-helping-result]");
  await expect(result).toBeEmpty();
  const before = await page.evaluate(() => [JSON.stringify(answers), location.href, localStorage.length, JSON.stringify(history.state)]);
  await pick(page, "AB", "sign");
  await expect(result.locator("h3")).toHaveText(["In Alberta", "Canada-wide programs"]);
  await expect(result).toContainText("A guardian, co-decision-maker, trustee or attorney can sign.");
  await expect(result.locator("details[open]")).toHaveCount(0);
  expect(await page.evaluate(() => [JSON.stringify(answers), location.href, localStorage.length, JSON.stringify(history.state)])).toEqual(before);
});

test("an AISH guide links to the page", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("detail", { detailId: "aish" }));
  await page.locator(".detail .k-more.g-related > summary").click();
  await page.getByRole("link", { name: "Applying for someone else? See who can sign." }).click();
  await expect(page.locator(".topic-page h1")).toHaveText("Applying for someone else");
  await page.goto("/guides/aish.html");
  await expect(page.locator(".helping-link a")).toHaveAttribute("href", "/guides/helping");
});

for (const theme of ["light", "dark"]) {
  test(`static page: working tool and 320px reflow (${theme})`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height: 720 });
    await page.goto("/guides/helping.html");
    await page.evaluate(value => { document.documentElement.dataset.theme = value; }, theme);
    await expect(page.locator(".moving-card")).toHaveCount(15);
    await expect(page.locator(".moving-card[open]")).toHaveCount(0);
    await pick(page, "QC", "money");
    const result = page.locator("[data-helping-result]");
    await expect(result).toContainText("Quebec’s rules are in French.");
    await expect(result.getByRole("button", { name: "Print" })).toBeVisible();
    for (const select of await page.locator("[data-helping-tool] select").all()) {
      expect((await select.boundingBox()).height).toBeGreaterThanOrEqual(44);
    }
    await noOverflow(page);
    await page.locator(".topic-page details").evaluateAll(all => all.forEach(d => { d.open = true; }));
    await noOverflow(page);
  });
}

test("static page prefills the saved province and leaves it as it was", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => AbilityFinderDB.saveState({ answers: { province: "SK" } }));
  const before = await page.evaluate(() => AbilityFinderDB.loadState({}));
  await page.goto("/guides/helping.html");
  await expect(page.getByLabel("Their province")).toHaveValue("SK");
  await pick(page, "NS", "talk");
  expect(await page.evaluate(() => AbilityFinderDB.loadState({}))).toEqual(before);
});

test("static page without scripts shows the guide and no dead selects", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/guides/helping.html");
  await expect(page.locator("[data-helping-tool]")).toBeHidden();
  await expect(page.locator(".moving-card")).toHaveCount(15);
  await context.close();
});
