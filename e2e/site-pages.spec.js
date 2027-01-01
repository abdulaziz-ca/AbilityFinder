const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");
const pages = require("../public/sitePages.js");
const PATHS = { ...pages.PATHS, "help-today": require("../public/helpToday.js").PATHS, share: require("../public/sharePack.js").PATHS };

for (const [id, paths] of Object.entries(PATHS)) for (const lang of ["en", "fr"]) {
  test(`${paths[lang]} opens on its own, fits a phone and offers the other language`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${paths[lang]}.html`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", lang === "fr" ? "fr-CA" : "en");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await expect(page.locator(".site-lang a")).toHaveAttribute("href", paths[lang === "en" ? "fr" : "en"]);
    await expect(page.locator(".site-footer .guide-link")).toHaveCount(4);
    expect((await page.locator(".site-lang a").boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(errors).toEqual([]);
  });
}

test("the contact page's form link opens the feedback form", async ({ page }) => {
  await page.goto("/contact.html");
  await expect(page.locator(`a[href="mailto:${pages.EMAIL}"]`)).toBeVisible();
  await page.locator('a[href="/?view=feedback&lang=en"]').click();
  await page.waitForFunction(() => typeof view !== "undefined" && history.state !== null);
  await expect(page.locator("#feedback h2")).toBeFocused();
  await expect(page.locator("#feedback h2")).toBeInViewport();
  expect(new URL(page.url()).search).toBe("");
});

test("links on a French page open the app in French, even after English was used", async ({ page }) => {
  await gotoReady(page);
  for (const [from, target, seen] of [["/fr/contact.html", "feedback", "#feedback h2"], ["/fr/contact.html", "help", "#app h1"], ["/fr/confidentialite.html", "backup", "#app h1"]]) {
    await page.goto(from);
    await page.locator(`a[href="/?view=${target}&lang=fr"]`).first().click();
    await page.waitForFunction(() => typeof view !== "undefined" && history.state !== null);
    await expect(page.locator("html")).toHaveAttribute("lang", "fr");
    await expect(page.locator(seen)).toBeVisible();
    expect(await page.evaluate(() => view)).toBe(target === "feedback" ? "landing" : target);
    expect(new URL(page.url()).searchParams.has("lang")).toBe(false);
    await page.locator("#langBtn").click();
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
  }
});

test("a language link keeps the rest of the address, and clears what was used", async ({ page }) => {
  await gotoReady(page, "/?view=help&in=BC&lang=fr");
  expect(await page.evaluate(() => [LANG, view, helpProvince, location.search])).toEqual(["fr", "help", "BC", "?view=help&in=BC"]);
  await gotoReady(page, "/?view=letter&for=dtc&lang=en");
  expect(await page.evaluate(() => [LANG, view, detailId, location.search])).toEqual(["en", "letter", "dtc", ""]);
});

test("Back on About returns to the page before it", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("browse"));
  await page.evaluate(() => setState("about"));
  await Promise.all([page.waitForEvent("load"), page.evaluate(() => { setTimeout(() => location.reload(), 0); })]); // Firefox drops history on page.reload()
  await page.waitForFunction(() => history.state !== null && view === "about");
  await page.locator("#a-back").click();
  await expect.poll(() => page.evaluate(() => view)).toBe("browse");
  await gotoReady(page, "/?view=about");
  await page.locator("#a-back").click();
  await expect.poll(() => page.evaluate(() => view)).toBe("landing");
});

test("in the app, About and Privacy follow the language and name their permanent page", async ({ page }) => {
  await gotoReady(page);
  const about = page.locator(".site-footer .js-about");
  await expect(about).toHaveAttribute("href", "/about");
  await about.click();
  await expect(page.locator("#app h1")).toHaveText("Clear help, checked against official sources");
  await expect(page.locator("#app .cred-reviewed a")).toHaveAttribute("href", "/about");
  await page.locator("#langBtn").click();
  await expect(page.locator("#app h1")).toHaveText("De l’aide claire, vérifiée auprès des sources officielles");
  await expect(page.locator("#app .cred-reviewed a")).toHaveAttribute("href", "/fr/a-propos");
  await page.locator("#app .js-feedback").click();
  await expect(page.locator("#feedback h2")).toBeFocused();
});

test("Help today is one tap from the home page, and follows the language", async ({ page }) => {
  await gotoReady(page);
  await expect(page.locator(".hero-today a")).toHaveAttribute("href", "/help-today");
  await page.locator("#langBtn").click();
  await expect(page.locator(".hero-today a")).toHaveAttribute("href", "/fr/aide-maintenant");
  await page.locator("#headerMenuToggle").click();
  await page.locator('[aria-controls="menuGroup-help"]').click();
  await expect(page.locator('#headerMenuPanel [data-nav="help-today"]')).toHaveAttribute("href", "/fr/aide-maintenant");
});

test("the share pack copies its words, and says so when it cannot", async ({ page }) => {
  await page.addInitScript(() => {
    window.__copied = [];
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async (text) => { if (window.__refuse) throw new Error("no"); window.__copied.push(text); } } });
    window.print = () => { window.__printed = true; };
  });
  await page.goto("/share.html");
  const button = page.locator('[data-share-copy="share-text-en"]'), status = page.locator("#share-text-en-status");
  await button.click();
  await expect(status).toHaveText("Copied.");
  expect(await page.evaluate(() => window.__copied[0] === document.getElementById("share-text-en").value)).toBe(true);
  await page.evaluate(() => { window.__refuse = true; });
  await button.click();
  await expect(status).toHaveText(/Copying did not work/);
  await expect(page.locator("#share-text-en")).toBeFocused();
  for (const el of await page.locator(".share-copy .btn:visible, .share-actions .btn:visible").all()) expect((await el.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".share-sheet").first()).toBeVisible();
  await expect(page.locator("h1")).toBeHidden();
  await expect(page.locator(".site-footer")).toBeHidden();
  await page.emulateMedia({ media: "screen" });
  await page.locator("[data-share-print]").click();
  expect(await page.evaluate(() => window.__printed)).toBe(true);
});

test("starting over forgets the last program search", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { browseDis = "autism"; setState("browse"); });
  await page.locator("#browseInput").fill("autism");
  page.on("dialog", (d) => d.accept());
  await page.locator("#brandHome").click();
  await expect(page.locator(".hero-title")).toBeVisible();
  expect(await page.evaluate(() => [browseQuery, browseDis, browseTheme])).toEqual(["", "all", "all"]);
  // The saved copy is gone too: a reload does not bring it back.
  await page.waitForTimeout(600);
  await page.reload();
  await page.waitForFunction(() => history.state !== null);
  expect(await page.evaluate(() => [browseQuery, browseDis, browseTheme])).toEqual(["", "all", "all"]);
});
