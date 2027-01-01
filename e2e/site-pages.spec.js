const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");
const pages = require("../public/sitePages.js");

for (const [id, paths] of Object.entries(pages.PATHS)) for (const lang of ["en", "fr"]) {
  test(`${paths[lang]} opens on its own, fits a phone and offers the other language`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    await page.setViewportSize({ width: 320, height: 640 });
    await page.goto(`${paths[lang]}.html`);
    await expect(page.locator("h1")).toHaveCount(1);
    await expect(page.locator("html")).toHaveAttribute("lang", lang === "fr" ? "fr-CA" : "en");
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await expect(page.locator(".site-lang a")).toHaveAttribute("href", paths[lang === "en" ? "fr" : "en"]);
    await expect(page.locator(".site-footer .guide-link")).toHaveCount(3);
    expect((await page.locator(".site-lang a").boundingBox()).height).toBeGreaterThanOrEqual(44);
    expect(errors).toEqual([]);
  });
}

test("the contact page's form link opens the feedback form", async ({ page }) => {
  await page.goto("/contact.html");
  await expect(page.locator(`a[href="mailto:${pages.EMAIL}"]`)).toBeVisible();
  await page.locator('a[href="/?view=feedback"]').click();
  await page.waitForFunction(() => typeof view !== "undefined" && history.state !== null);
  await expect(page.locator("#feedback h2")).toBeFocused();
  await expect(page.locator("#feedback h2")).toBeInViewport();
  expect(new URL(page.url()).search).toBe("");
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
