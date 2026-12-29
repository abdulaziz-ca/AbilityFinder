"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const at = (page, iso = "2026-12-28T12:00:00") => page.clock.setFixedTime(new Date(iso));
const openMenuItem = async (page) => {
  await page.locator("#headerMenuToggle").click();
  await page.locator('[data-nav="applications"]').click();
};
// Wait for the write itself: saving is asynchronous and a reload can overtake it.
const savedLog = (page, id) => expect.poll(() => page.evaluate(async (x) =>
  ((await AbilityFinderDB.loadState({})).progressLog?.[x] || []).map((e) => e.stage), id));
async function trackFromCatalog(page, query, id, stage) {
  await page.locator("#headerMenuToggle").click();
  await page.locator('[data-nav="browse"]').click();
  await page.locator("#browseInput").fill(query);
  await page.locator(`#browseResults .js-detail[data-id="${id}"]`).click();
  await page.locator(".side-track [data-track]").selectOption(stage);
  await expect(page.locator(".side-track [data-track]")).toBeFocused();
}

test("an empty page explains itself and offers both ways in", async ({ page }) => {
  await gotoReady(page);
  await openMenuItem(page);
  await expect(page.locator("h1")).toHaveText("My applications");
  await expect(page.locator("h1")).toBeFocused();
  await expect(page).toHaveTitle("My applications · AbilityFinder");
  await expect(page.locator(".apps-empty")).toContainText("not tracking any programs yet");
  await expect(page.locator(".apps-empty .js-start")).toBeVisible();
  await page.locator(".apps-empty .js-browse").click();
  await expect(page.locator("#browseInput")).toBeVisible();
});

test("track from the catalogue, see the next step, change stage, reload and keep it", async ({ page }) => {
  await at(page);
  await gotoReady(page);
  await trackFromCatalog(page, "disability tax credit", "dtc", "saved");
  await page.locator("[data-open-applications]").click();
  await expect(page.locator(".apps-next-step")).toHaveText("Read the guide and see what documents you need.");
  await expect(page.locator(".apps-next-name")).toHaveText(/Disability Tax Credit/);

  const select = page.locator('.apps [data-track="dtc"]');
  await select.selectOption("gathering");
  await expect(select).toBeFocused();
  await expect(page.locator('[data-app="dtc"] .apps-step-text')).toHaveText("Collect your documents.");
  await expect(page.locator("#routeLive")).toContainText("Next step: Collect your documents.");

  await savedLog(page, "dtc").toEqual(["saved", "gathering"]);
  await page.reload();
  await expect(page.locator(".apps-next-step")).toHaveText("Collect your documents.");
  await page.locator('[data-app="dtc"] summary').click();
  await expect(page.locator('[data-app="dtc"] .apps-history li')).toHaveText([
    /Saved for later\s+December 28, 2026/, /Getting documents \/ doctor\s+December 28, 2026/]);

  // The checklist link lands on the guide's document list, and Back returns here.
  await page.locator('[data-app="dtc"] [data-apps-guide]').click();
  await expect(page.locator(".detail .doc-list")).toBeVisible();
  await page.locator("#d-back").click();
  await expect(page.locator("h1")).toHaveText("My applications");
});

test("a sent application waits for the published time, then asks for one call; a missing date is asked for", async ({ page }) => {
  await at(page);
  await gotoReady(page);
  await page.evaluate(async () => {
    await ensurePacks(["AB"]);
    progress = { "calgary-fair-entry": "submitted", dtc: "waiting", "ab-income-support": "denied", aish: "approved" };
    progressDates = { "calgary-fair-entry": "2026-12-20" };
    setState("applications");
  });
  const card = (id) => page.locator(`[data-app="${id}"]`);
  // Two weeks from December 20 ends January 3; the first check-in day is the next one.
  await expect(card("calgary-fair-entry").locator(".apps-step-text")).toHaveText("Nothing to do yet. Usual wait: 1–2 weeks. Check in on January 4, 2027.");
  await expect(card("dtc").locator(".apps-step-text")).toHaveText("Add the day you sent it.");
  await expect(card("aish").locator(".apps-step-text")).toHaveText("Keep your approval letter.");
  // Older saves have a stage but no history: the date is never guessed.
  await card("aish").locator("summary").click();
  await expect(card("aish").locator(".apps-history li")).toContainText(["Date not recorded"]);
  await expect(page.locator(".apps-section h2")).toHaveText(["Needs you", "Waiting to hear back", "Decided"]);

  const date = card("calgary-fair-entry").locator("[data-track-date]");
  await date.fill("2026-12-01");
  await expect(date).toBeFocused();
  await expect(card("calgary-fair-entry").locator(".apps-step-text")).toHaveText("Call to check they have your application.");
  await expect(card("calgary-fair-entry").locator('a[href^="tel:"]')).toHaveCount(1);
  await expect(page.locator(".apps-next-step")).toHaveText("Call to check they have your application.");
});

test("show only the next step is kept; Not started removes a program and its history; start over clears", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { progress = { dtc: "saved", rdsp: "saved" }; progressLog = { dtc: [{ stage: "saved", date: "2026-03-04" }] }; setState("applications"); });
  const toggle = page.locator(".apps-only");
  await toggle.click();
  await expect(toggle).toBeFocused();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".apps-card")).toHaveCount(0);
  await expect(page.locator(".apps-next")).toBeVisible();
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState({})).ui?.appsOnlyNext)).toBe(true);
  await page.reload();
  await expect(toggle).toHaveAttribute("aria-pressed", "true");
  await toggle.click();
  await expect(page.locator(".apps-card")).toHaveCount(2);

  await page.locator('.apps [data-track="dtc"]').selectOption("");
  await expect(page.locator('[data-app="dtc"]')).toHaveCount(0);
  await expect(page.locator("h1")).toBeFocused();
  expect(await page.evaluate(() => Object.keys(progressLog))).toEqual([]);

  page.once("dialog", (d) => d.accept());
  await page.locator("#brandHome").click();
  await openMenuItem(page);
  await expect(page.locator(".apps-empty")).toBeVisible();
});

test("results link to the page, and French chrome keeps record text marked as English", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    answers = { ...BLANK(), province: "AB", city: "Calgary", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true,
      disabilities: ["physical"], functionalNeeds: ["none"], income: "low" };
    await ensurePacks(["AB"]); setState("results");
  });
  await page.locator(".benefit [data-track]").first().selectOption("saved");
  await page.locator("#tsApps").click();
  await expect(page.locator("h1")).toHaveText("My applications");
  await page.locator("#langBtn").click();
  await expect(page.locator("h1")).toHaveText("Mes demandes");
  await expect(page.locator(".apps-next h2")).toHaveText("Faites seulement ceci ensuite");
  await expect(page.locator(".apps-card h3").first()).toHaveAttribute("lang", "en");
  await expect(page.locator(".apps-card [data-track] option").first()).toHaveText("Pas commencée");
});

test("fits 320px with 44px targets, and follow-ups download", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoReady(page);
  await page.evaluate(() => { progress = { dtc: "waiting", rdsp: "denied" }; progressDates = { dtc: "2026-01-05" }; setState("applications"); });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const small = await page.evaluate(() => [...document.querySelectorAll(".apps button, .apps select, .apps input, .apps summary, .apps a.apps-link")]
    .map((el) => (el.closest(".track") && el.tagName === "SELECT" ? el.closest(".track") : el))
    .filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.outerHTML.slice(0, 90)));
  expect(small).toEqual([]);
  const download = page.waitForEvent("download");
  await page.locator("#appsRemind").click();
  expect((await download).suggestedFilename()).toBe("abilityfinder-reminders.ics");
  await expect(page.locator("#routeLive")).toHaveText(/File downloaded. Open the .ics file to add \d+ reminder/);
  await page.evaluate(() => toggleLang());
  await page.locator("#appsRemind").click();
  await expect(page.locator("#routeLive")).toHaveText(/Fichier téléchargé. Ouvrez le fichier .ics pour ajouter \d+ rappel/);
});

test("a form-help link lands on its section after a province's records download", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    await ensurePacks(["AB"]);
    setStage("cpp-disability", "gathering");
    answers.province = null;
    await saveState();
  });
  await page.route("**/data-pack-AB.js*", async (route) => {
    await new Promise((done) => setTimeout(done, 500));
    await route.continue();
  });
  await gotoReady(page, "/?view=applications");
  await page.locator('.apps-card [data-apps-free="forms"]').click();
  await expect(page.locator('.detail .free-help [data-fh="forms"] h3')).toBeFocused();
});

test("a date past the storage limit shows a message", async ({ page }) => {
  await page.clock.setFixedTime(new Date("2026-12-28T12:00:00"));
  await gotoReady(page);
  await page.evaluate(async () => { await ensurePacks(["AB"]); setStage("parking-placard", "approved"); setState("applications"); });
  const card = page.locator('[data-app="parking-placard"]');
  const date = card.locator("[data-renew-date]");
  await expect(date).toHaveAttribute("max", "2056-12-28");
  await date.fill("2056-12-31");
  await expect(card.locator(".renew-status")).toHaveText("Enter a value between 2000-01-01 and 2056-12-28.");
  await expect(date).toHaveAttribute("aria-invalid", "true");
});

test("French phone sheet keeps Unicode spacing, short codes and non-numeric contacts", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    await ensurePacks(["QC", "SK"]);
    LANG = "fr";
    progress = { "qc-solidarite-sociale": "saved", "sk-said": "saved", "local-supports": "saved" };
    setState("summary");
  });
  const sheet = page.locator(".phone-sheet");
  await expect(sheet.locator('[href="tel:5148734000"]')).toHaveText("514 873-4000");
  await expect(sheet.locator('[href="tel:211"]')).toHaveText("2-1-1");
  await expect(sheet).toContainText("1-888-567-SAID (7243)");
  await expect(sheet).not.toContainText("Notre guide ne donne pas");
});

test("Nova Scotia eight-week wait and downloaded event share the first check-in day", async ({ page }) => {
  await at(page, "2027-02-27T12:00:00");
  await gotoReady(page);
  const result = await page.evaluate(async () => {
    await ensurePacks(["NS"]);
    progress = { "ns-child-care-subsidy": "submitted" };
    progressDates = { "ns-child-care-subsidy": "2027-01-01" };
    return { step: applicationCases()[0].step, calendar: buildReminderIcs().ics };
  });
  expect(result.step).toMatchObject({ due: "2027-02-27", urgency: "check" });
  expect(result.calendar).toContain("DTSTART;VALUE=DATE:20270227");
});
