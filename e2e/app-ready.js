"use strict";
// Readiness helper for the AbilityFinder SPA (ticket #200).
//
// public/app.js does all of its wiring inside a DOMContentLoaded handler that
// `await`s loadState() first. The `load` event — page.goto()'s default wait —
// does NOT wait for that pending promise, so a test can act on the page before
// the app's listeners exist (measured 42% unwired on webkit). A click dispatched
// into that window is silently lost.
//
// The init handler calls history.replaceState({...}) as its last step, AFTER
// wireAccessibility(). So a non-null history.state is a tamper-free proof that
// wiring is complete. test/app-init-order.test.js guards that ordering, so this
// signal can never silently stop meaning "wired".
async function waitForAppReady(page) {
  await page.waitForFunction(() => history.state !== null);
}

// Navigate, then wait until the SPA is fully wired. Use this instead of
// page.goto() in any test that interacts with app-wired UI right after navigating.
async function gotoReady(page, path = "/") {
  await page.goto(path);
  await waitForAppReady(page);
}

// Tests that inspect the whole catalogue in the page (BENEFITS, the oracle,
// cross-province counts) need every province pack, not only the federal set
// the app loads at boot. Real visitors load packs through the app's own render
// gate. The files other pages load when opened come too, so a probe can call them directly.
// This only makes catalogue-wide probes see the full catalogue.
async function loadAllPrograms(page) {
  await page.evaluate(() => typeof ensurePacks !== "function" ? null : Promise.all([ensurePacks(COVERED_PROVINCES),
    ...["orgs-data.js", "grants-data.js", "resultsGroups.js", "backup.js"].map(ensureRouteFile)]));
}
async function waitForAppReadyAllPrograms(page) {
  await waitForAppReady(page);
  await loadAllPrograms(page);
}
async function gotoReadyAllPrograms(page, path = "/") {
  await gotoReady(page, path);
  await loadAllPrograms(page);
}

// Opens the header menu, then the section a link sits in, and follows the link.
async function menuGo(page, nav) {
  await page.locator("#headerMenuToggle").click();
  const link = page.locator(`#headerMenuPanel [data-nav="${nav}"]`);
  const groupId = await link.evaluate((el) => el.closest(".menu-group")?.id);
  if (groupId) await page.locator(`#headerMenuPanel .menu-group-btn[aria-controls="${groupId}"]`).click();
  await link.click();
}
// The program list shows 48 at a time. Tests that read all of it ask for all of it.
async function showAllPrograms(page) {
  const all = page.locator('[data-bmore="all"]');
  await page.locator("#browseResults :is(.browse-card, .browse-empty)").first().waitFor(); // the list loads its own file first
  if (await all.count()) await all.click();
  await all.waitFor({ state: "detached" });
}
module.exports = { showAllPrograms, menuGo, waitForAppReady, gotoReady, loadAllPrograms, waitForAppReadyAllPrograms, gotoReadyAllPrograms };
