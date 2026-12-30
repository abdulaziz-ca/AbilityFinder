"use strict";
const { test, expect } = require("@playwright/test");
const AxeSource = require("node:fs");
const { gotoReady } = require("./app-ready");

const noOverflow = async page => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);
const pick = async (page, from, to) => {
  await page.getByLabel("I’m leaving").selectOption(from);
  await page.getByLabel("I’m moving to").selectOption(to);
};

test("menu opens the guide; a pick shows one plan and saves nothing", async ({ page }) => {
  await gotoReady(page);
  expect(await page.evaluate(() => typeof AbilityFinderMoving)).toBe("undefined");
  await page.evaluate(() => { answers.province = "AB"; });
  await page.locator("#headerMenuToggle").click();
  await page.locator('[data-nav="moving"]').click();
  await expect(page.locator(".topic-page h1")).toHaveText("Moving to another province");
  await expect(page.getByLabel("I’m leaving")).toHaveValue("AB");
  const before = await page.evaluate(() => [JSON.stringify(answers), location.href, localStorage.length, JSON.stringify(history.state)]);
  const plan = page.locator("[data-moving-plan]");
  await pick(page, "AB", "AB");
  await expect(plan).toHaveText("Pick two different provinces.");
  await pick(page, "AB", "ON");
  await expect(plan.locator("h3")).toHaveText(["Before you leave Alberta", "When you get to Ontario", "What carries on"]);
  await expect(plan).toContainText("No waiting period.");
  await expect(plan.locator("details[open]")).toHaveCount(0);
  await pick(page, "BC", "NL");
  await expect(plan.locator("h3").first()).toHaveText("Before you leave British Columbia");
  expect(await page.evaluate(() => [JSON.stringify(answers), location.href, localStorage.length, JSON.stringify(history.state)])).toEqual(before);
});

test("an AISH guide links to the moving page", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("detail", { detailId: "aish" }));
  await page.locator(".detail .k-more.g-related > summary").click();
  await page.getByRole("link", { name: "Moving to another province? See what to do." }).click();
  await expect(page.locator(".topic-page h1")).toHaveText("Moving to another province");
  await page.goto("/guides/aish.html");
  await expect(page.locator(".moving-link a")).toHaveAttribute("href", "/guides/moving");
});

test("static page: full guide, working tool, 320px reflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await page.goto("/guides/moving.html");
  await expect(page.locator(".moving-card")).toHaveCount(20);
  await expect(page.locator(".moving-card[open]")).toHaveCount(0);
  await pick(page, "PE", "QC");
  const plan = page.locator("[data-moving-plan]");
  await expect(plan).toContainText("Quebec’s rules are in French.");
  await expect(plan.getByRole("button", { name: "Print" })).toBeVisible();
  for (const select of await page.locator("[data-moving-tool] select").all()) {
    expect((await select.boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await noOverflow(page);
  await page.locator(".topic-page details").evaluateAll(all => all.forEach(d => { d.open = true; }));
  await noOverflow(page);
});

test("static page prefills the saved province and leaves it as it was", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => AbilityFinderDB.saveState({ answers: { province: "SK" } }));
  const before = await page.evaluate(() => AbilityFinderDB.loadState({}));
  await page.goto("/guides/moving.html");
  await expect(page.getByLabel("I’m leaving")).toHaveValue("SK");
  await pick(page, "MB", "NS");
  expect(await page.evaluate(() => AbilityFinderDB.loadState({}))).toEqual(before);
});

test("static page without scripts shows the guide and no dead selects", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/guides/moving.html");
  await expect(page.locator("[data-moving-tool]")).toBeHidden();
  await expect(page.locator(".moving-card")).toHaveCount(20);
  await context.close();
});
