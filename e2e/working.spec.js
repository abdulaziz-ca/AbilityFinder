"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const LINK = "Working while on assistance? See the rules";
const open = (page, province) => page.evaluate((province) => { answers.province = province; navigateTopic("working-on-assistance"); }, province);
const openGuide = (page, id, pack, lang = "en") => page.evaluate(async ([id, pack, lang]) => {
  await ensurePacks([pack]);
  if (lang !== "en") { LANG = lang; applyA11y(); }
  detailFrom = "results";
  setState("detail", { detailId: id });
}, [id, pack, lang]).then(() => page.locator(".detail .g-related > summary").click()); // topic links sit in "Related help"
const regions = (page) => page.locator(".topic-region");
const openBodies = (page) => page.locator(".topic-region-body[open]");

test("a known province is first and open, the rest are collapsed, and all can be shown", async ({ page }) => {
  await gotoReady(page);
  await open(page, "MB");
  await expect(page.locator(".topic-page h1")).toHaveText("Working while on disability assistance");
  await expect(regions(page)).toHaveCount(10);
  await expect(regions(page).first()).toHaveId("topic-mb");
  await expect(openBodies(page)).toHaveCount(1);
  await expect(page.locator("#topic-mb .topic-facts")).toBeVisible();
  await expect(page.locator("#topic-ab .topic-facts")).toBeHidden();
  await expect(page.getByRole("heading", { level: 2, name: "Alberta: AISH and ADAP" })).toBeVisible();
  await page.getByRole("button", { name: "Show all provinces" }).click();
  await expect(openBodies(page)).toHaveCount(10);
});

test("with no province, a jump list opens the chosen section and focuses its heading", async ({ page }) => {
  await gotoReady(page);
  await open(page, null);
  await expect(openBodies(page)).toHaveCount(0);
  await page.locator(".topic-jump").getByRole("link", { name: "Ontario" }).click();
  await expect(page.locator("#topic-on .topic-facts")).toBeVisible();
  await expect(page.locator("#topic-h-on")).toBeFocused();
  await expect(page.locator(".topic-page h1")).toBeVisible();
});

test("a guide link lands on its own section, and Back returns to the guide", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "sk-said", "SK");
  await page.getByRole("link", { name: LINK }).click();
  await expect(page.locator("#topic-sk .topic-region-body")).toHaveAttribute("open", "");
  await expect(page.locator("#topic-h-sk")).toBeFocused();
  await expect(page.locator("#topic-h-sk")).toBeInViewport();
  await page.locator("[data-topic-back]").first().click();
  await expect(page.locator("h1.detail-title")).toContainText("SAID");
});

test("the Alberta section links to the comparison page", async ({ page }) => {
  await gotoReady(page);
  await open(page, "AB");
  await page.locator('#topic-ab [data-topic-open="aish-or-adap"]').click();
  await expect(page.locator(".topic-page h1")).toHaveText("AISH or ADAP?");
});

test("the static page has every section, and a fragment link opens it", async ({ page }) => {
  await page.goto("/guides/sk-said.html");
  await expect(page.locator(".g-related a", { hasText: LINK })).toHaveAttribute("href", "/guides/working-on-assistance#topic-sk");
  // The test server has no extensionless URLs; production does.
  await page.goto("/guides/working-on-assistance.html#topic-sk");
  await expect(page.locator("#topic-sk .topic-facts")).toBeVisible();
  await expect(page.locator("#topic-bc .topic-facts")).toBeHidden();
  await expect(regions(page)).toHaveCount(10);
  await expect(page.locator(".topic-facts > div")).toHaveCount(50);
  await expect(page.locator(".topic-jump a")).toHaveCount(10);
  await page.locator(".topic-jump").getByRole("link", { name: "Nova Scotia" }).click();
  await expect(page.locator("#topic-ns .topic-facts")).toBeVisible();
  await expect(page.locator("link[rel=canonical]")).toHaveAttribute("href", "https://abilityfinder.ca/guides/working-on-assistance");
  expect(await (await page.request.get("/sitemap.xml")).text()).toContain("/guides/working-on-assistance<");
  const qc = await (await page.request.get("/guides/qc-solidarite-sociale.html")).text();
  expect(qc).toMatch(/href="\/guides\/working-on-assistance#topic-qc">(?:(?!<\/a>)[\s\S])*Travailler en recevant une aide : voir les règles/);
});

test("print shows every section of the static page and the app", async ({ page }) => {
  const allShown = async () => {
    // What a browser fires before printing; emulating print media does not.
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    for (const id of ["ab", "bc", "sk", "mb", "on", "qc", "nb", "ns", "pe", "nl"]) {
      await expect(page.locator(`#topic-${id} .topic-facts`)).toBeVisible();
    }
  };
  await page.goto("/guides/working-on-assistance.html");
  await page.emulateMedia({ media: "print" });
  await allShown();
  await page.emulateMedia({ media: "screen" });
  await gotoReady(page);
  await open(page, "BC");
  await page.emulateMedia({ media: "print" });
  await allShown();
});

test("fits 320px with full-size targets", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await gotoReady(page);
  const check = async () => {
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    const small = await page.locator(".topic-page a, .topic-page button, .topic-page summary").evaluateAll((els) => els
      .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
      .map((el) => el.textContent.trim()));
    expect(small).toEqual([]);
  };
  const everything = async () => {
    await check();
    await page.locator(".topic-page details").evaluateAll((all) => all.forEach((d) => { d.open = true; }));
    await check();
  };
  for (const province of [null, "NL"]) {
    await open(page, province);
    await everything();
    await page.evaluate(() => setState("landing"));
  }
  await page.goto("/guides/working-on-assistance.html");
  await everything();
});

test("French UI translates the chrome and marks each language", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "qc-solidarite-sociale", "QC", "fr");
  await page.getByRole("link", { name: "Travailler en recevant une aide : voir les règles" }).click();
  await expect(page.locator(".topic-page h1")).toHaveAttribute("lang", "en");
  await expect(page.locator("#topic-h-qc")).toHaveAttribute("lang", "fr");
  await expect(page.locator("#topic-qc > .detail-about")).toHaveAttribute("lang", "en");
  await expect(page.locator("#topic-qc .topic-region-body > summary")).toHaveText("Détails : Québec");
  await open(page, "NB");
  await expect(page.getByRole("button", { name: "Afficher toutes les provinces" })).toBeVisible();
  await expect(page.locator("#topic-nb .topic-region-body > summary")).toHaveText("Détails : Nouveau-Brunswick");
});
