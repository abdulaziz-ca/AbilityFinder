"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const HELP = "Help getting these papers";
const openGuide = (page, id, pack, lang = "en") => page.evaluate(async ([id, pack, lang]) => {
  await ensurePacks([pack]);
  if (lang !== "en") { LANG = lang; applyA11y(); }
  detailFrom = "results";
  setState("detail", { detailId: id });
}, [id, pack, lang]);
const openPage = (page, province) => page.evaluate((province) => { answers.province = province; navigateTopic("documents"); }, province);
const help = (page) => page.locator(".detail .doc-help");
const smallTargets = (page, scope) => page.locator(`${scope} a, ${scope} button, ${scope} summary`).evaluateAll((els) => els
  .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
  .map((el) => el.textContent.trim()));
const noOverflow = async (page, width) => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);

test("the page text downloads only when a topic is opened", async ({ page }) => {
  await gotoReady(page);
  const loaded = () => page.evaluate(() => typeof AbilityFinderTopics !== "undefined");
  expect(await loaded()).toBe(false);
  await openPage(page, null);
  await expect(page.locator(".topic-page h1")).toHaveText("Papers programs ask for");
  await expect(page.locator(".topic-section")).toHaveCount(11);
  expect(await loaded()).toBe(true);
  await page.reload();
  await expect(page.locator(".topic-page h1")).toHaveText("Papers programs ask for");
});

test("a failed download of the page text says so and can be retried", async ({ page }) => {
  await gotoReady(page);
  await page.route("**/topics.js*", (route) => route.abort());
  await openPage(page, null);
  await expect(page.locator(".render-error")).toBeVisible();
  await page.unroute("**/topics.js*");
  await page.locator("#reRetry").click();
  await expect(page.locator(".topic-page h1")).toHaveText("Papers programs ask for");
});

test("a guide with several kinds of paper links each one, and a link lands on its section", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "sk-said", "SK");
  await expect(help(page).locator("summary")).toHaveText(HELP);
  await expect(help(page).locator("a").first()).toBeHidden();
  await help(page).locator("summary").click();
  await expect(help(page).locator("a")).toHaveText(["Social Insurance Number (SIN)", "Health card", "Bank details"]);
  await help(page).getByRole("link", { name: "Health card" }).click();
  await expect(page.locator("#topic-h-health-card")).toBeFocused();
  await expect(page.locator("#topic-h-health-card")).toBeInViewport();
  await page.locator("[data-topic-back]").first().click();
  await expect(page.locator("h1.detail-title")).toContainText("SAID");
});

test("a guide with no mapped paper shows nothing extra", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "grt-cnib-pass", "ON");
  await expect(page.locator("h1.detail-title")).toBeVisible();
  await expect(help(page)).toHaveCount(0);
});

test("a known province is open first, the others are one tap away", async ({ page }) => {
  await gotoReady(page);
  await openPage(page, "BC");
  const photo = page.locator("#topic-photo-id");
  await photo.locator("summary").first().click();
  await expect(photo.locator(".topic-prov-own > summary")).toHaveText("British Columbia");
  await expect(photo.getByText("$35 new.", { exact: false })).toBeVisible();
  await expect(page.locator(".topic-prov-own[open]")).toHaveCount(4);
  await photo.getByText("Other provinces").click();
  await expect(photo.locator(".topic-facts dt")).toHaveCount(9);
});

test("My applications offers help while gathering, and opens the guide expander", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    await ensurePacks(["SK"]);
    setStage("sk-said", "gathering");
    setState("applications");
  });
  const link = page.locator(".apps-next [data-apps-help]");
  await expect(link).toContainText(HELP);
  await link.click();
  await expect(help(page)).toHaveAttribute("open", "");
  await expect(help(page).locator("summary")).toBeFocused();
  await page.evaluate(() => { setStage("sk-said", "submitted"); setState("applications"); });
  await expect(page.locator("#appsRoot")).toBeVisible();
  await expect(page.locator("[data-apps-help]")).toHaveCount(0);
});

test("French guide help is in French", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "sk-said", "SK", "fr");
  await help(page).locator("summary").click();
  await expect(help(page).locator("summary")).toHaveText("Aide pour obtenir ces documents");
  await expect(help(page).locator("a").first()).toHaveText("Numéro d’assurance sociale (NAS)");
  await help(page).locator("a").first().click();
  await expect(page.locator(".topic-page h1")).toHaveAttribute("lang", "en");
  await expect(page.locator(".topic-page .eyebrow")).toHaveText("Guide");
});

test("static guide and page: links, fragment, print", async ({ page }) => {
  await page.goto("/guides/sk-said.html");
  await help(page).locator("summary").click();
  await expect(help(page).getByRole("link", { name: "Health card" })).toHaveAttribute("href", "/guides/documents#topic-health-card");
  // The test server has no extensionless URLs; production does.
  await page.goto("/guides/documents.html#topic-sin");
  await expect(page.locator("#topic-h-sin")).toBeInViewport();
  await expect(page.locator(".topic-section")).toHaveCount(11);
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://abilityfinder.ca/guides/documents");
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("#topic-photo-id .topic-facts dt").first()).toBeVisible();
  await expect(page.locator("#topic-sin .topic-sources a").first()).toBeVisible();
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/guides/documents<");
  expect(await (await page.request.get("/guides/")).text()).toContain('href="/guides/documents"');
});

test("fits 320px with full-size targets, in the app and static", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await gotoReady(page);
  await openGuide(page, "sk-said", "SK");
  await help(page).locator("summary").click();
  await noOverflow(page, 320);
  expect(await smallTargets(page, ".detail .doc-help")).toEqual([]);
  await openPage(page, "MB");
  await expect(page.locator(".topic-page h1")).toBeVisible();
  await page.locator(".topic-page details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
  await noOverflow(page, 320);
  expect(await smallTargets(page, ".topic-page")).toEqual([]);
  await page.goto("/guides/documents.html");
  await page.locator("details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
  await noOverflow(page, 320);
  expect(await smallTargets(page, "main .topic-section")).toEqual([]);
});
