import { test, expect } from "@playwright/test";
import sitePages from "../../public/sitePages.js";
import helpToday from "../../public/helpToday.js";
import sharePack from "../../public/sharePack.js";

// The public addresses have no .html, which only the real Worker serves.
const PATHS = { ...sitePages.PATHS, "help-today": helpToday.PATHS, share: sharePack.PATHS };
for (const [id, paths] of Object.entries(PATHS)) {
  test(`${id}: both public addresses work and the language link goes between them`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    page.on("console", (m) => { if (/Content Security Policy/i.test(m.text())) errors.push(m.text()); });
    expect((await page.goto(paths.en)).status()).toBe(200);
    await expect(page.locator("html")).toHaveAttribute("lang", "en");
    await page.locator(".site-lang a").click();
    await expect(page).toHaveURL(new RegExp(`${paths.fr}$`));
    await expect(page.locator("html")).toHaveAttribute("lang", "fr-CA");
    await page.locator(".site-lang a").click();
    await expect(page).toHaveURL(new RegExp(`${paths.en}$`));
    expect(errors).toEqual([]);
  });
}
