const { test, expect } = require("@playwright/test");
const { gotoReady, menuGo } = require("./app-ready");

// "What we don't cover yet" (task #206): the city lists come from the matcher,
// so a city with a local program must never appear and one without must.
test("the coverage page lists only communities with no local program", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("coverage"));
  const cities = page.locator(".legal-block").nth(1);
  await expect(cities).toContainText("Communities with no local program");
  for (const none of ["Camrose", "Thompson",
    // A van that serves all of PEI is not Summerside's own program.
    "Summerside"]) await expect(cities).toContainText(none);
  const text = await cities.innerText();
  const listed = new Set(text.split(/[:,.\n]/).map((s) => s.trim()).filter(Boolean));
  for (const covered of ["Calgary", "Vancouver", "Toronto", "Nanaimo", "Kingston", "Timmins", "Wetaskiwin",
    // Only accessible transit or property tax help: these need the third person the page checks.
    "Prince Albert", "Fredericton", "Bathurst", "Torbay", "Amherst", "London", "Charlottetown", "Chilliwack", "Whitehorse", "Yellowknife", "Iqaluit", "Rimouski"]) {
    expect(listed.has(covered), covered).toBe(false);
  }
});

test("the main menu opens the coverage page", async ({ page }) => {
  await gotoReady(page);
  await menuGo(page, "coverage");
  await expect(page.locator("h1.legal-title")).toHaveText("What we don’t cover yet");
});
