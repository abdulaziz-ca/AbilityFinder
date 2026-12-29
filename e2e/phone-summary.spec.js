"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

test("action first, status, phone, next step and plain text without profile details", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    await ensurePacks(["AB"]);
    answers = { ...BLANK(), income: "moderate", disabilities: ["physical"], city: "Edmonton" };
    progress = { dtc: "gathering", "calgary-fair-entry": "submitted" };
    progressDates = { "calgary-fair-entry": "2025-02-04" };
    Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async text => { window.copied = text; } } });
    setState("applications");
  });
  await page.getByRole("button", { name: "Phone summary" }).click();
  await expect(page).toHaveTitle("Phone summary · AbilityFinder");
  const first = page.locator("article").first();
  for (const line of ["Calgary Fair Entry", "Application submitted", "February 4, 2025", "Call to check"]) await expect(first).toContainText(line);
  await expect(first.locator('a[href="tel:311"]')).toHaveText("311");
  await expect(page.locator("article").last()).toContainText("Collect your documents.");
  await expect(page.locator(".phone-sheet")).not.toContainText(/physical|moderate|Edmonton|you qualify/i);
  await page.click("#phoneCopy");
  const text = await page.evaluate(() => window.copied);
  expect(text).toMatch(/Calgary Fair Entry.*\nApplication submitted\nSubmitted on February 4, 2025\nCity of Calgary 311\nNext step: Call/);
  expect(text).toContain("Disability Tax Credit");
  expect(text).not.toMatch(/physical|moderate|Edmonton|<|Copy as text/);
  await page.evaluate(() => { delete navigator.clipboard; Object.defineProperty(navigator, "clipboard", { value: null }); });
  await page.click("#phoneCopy");
  await expect(page.locator("#copyStatus")).toContainText("could not copy");
  await page.setViewportSize({ width: 320, height: 720 });
  await page.click("#langBtn");
  await expect(page.locator("h1")).toHaveText("Résumé pour un appel");
  for (const size of [16, 32]) {
    await page.evaluate(s => { document.documentElement.style.fontSize = s + "px"; }, size);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("print uses black on white in both themes and keeps programs together", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { progress = { dtc: "saved" }; setState("summary"); });
  await expect(page.locator("article p").first()).toHaveCSS("font-size", "20px");
  await page.emulateMedia({ media: "print" });
  for (const theme of ["light", "dark"]) {
    await page.evaluate(t => { document.documentElement.dataset.theme = t; }, theme);
    await expect(page.locator("article")).toHaveCSS("break-inside", "avoid");
    await expect(page.locator("article")).toHaveCSS("color", "rgb(0, 0, 0)");
    await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
    await expect(page.locator("#phonePrint")).toBeHidden();
  }
});

test("empty summary points back to applications", async ({ page }) => {
  await gotoReady(page, "/?view=summary");
  await expect(page.locator(".phone-sheet")).toContainText("not tracking any programs yet");
  await page.locator('[data-info-nav="applications"]').click();
  await expect(page.locator("h1")).toHaveText("My applications");
});

test("a program with no phone links to its official page and spells the address in print", async ({ page }) => {
  await gotoReady(page);
  const url = await page.evaluate(async () => {
    await ensurePacks(COVERED_PROVINCES);
    const b = BENEFITS.find((x) => !x.detail?.phone && (x.applyUrl || x.source));
    progress = { [b.id]: "saved" };
    setState("summary");
    return appsOfficial(b);
  });
  const link = page.getByRole("link", { name: /^See the official page: / });
  await expect(link).toHaveAttribute("href", url);
  await expect(page.locator(".summary-url")).toBeHidden();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(".summary-url")).toContainText(url);
});
