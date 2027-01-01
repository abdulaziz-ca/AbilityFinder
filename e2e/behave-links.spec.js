"use strict";
// What a person sees for test/behave-links.test.js: another person, two tabs, a missing
// download, leaving an edit, midnight, and pages that open in the right language.
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");
const ADULT = `{ ...BLANK(), forWho: "self", ageBand: "19to59", ageGroup: "adult", disabilities: ["physical"], functionalNeeds: ["none"],
  province: "AB", city: "Calgary", citizenPR: true, disabilityVerified: "yes", canWalkFar: true, dtc: "yes", receives: ["none"], situation: ["none"], income: "low" }`;
const wizard = (page) => page.evaluate(`answers = ${ADULT}; progress = { aish: "submitted" }; ensurePacks(["AB"]).then(() => setState("wizard", { stepIndex: 0 }))`);

test("changing who the check is for asks first; Cancel keeps the answers", async ({ page }) => {
  await gotoReady(page);
  await wizard(page);
  const child = page.locator(`.wizard-choice[data-value='"child"'] + .opt`);
  page.once("dialog", (dialog) => dialog.dismiss());
  await child.click();
  await expect(page.locator(`.wizard-choice[data-value='"self"']`)).toBeChecked();
  expect(await page.evaluate(() => [answers.forWho, answers.dtc, stepIndex])).toEqual(["self", "yes", 0]);
  page.once("dialog", (dialog) => dialog.accept());
  await child.click();
  await expect.poll(() => page.evaluate(() => [answers.forWho, answers.dtc, answers.disabilities, answers.province, answers.city, progress.aish]))
    .toEqual(["child", null, [], "AB", "Calgary", "submitted"]);
});

test("an old program's missing pack never blocks the results, and Retry brings it back", async ({ page }) => {
  let offline = true;
  await page.route(/data-pack-NS/, (route) => offline ? route.abort() : route.continue());
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; progress = { "ns-seniors-care-grant": "waiting" }; ensurePacks(["AB"]).then(() => setState("results"))`);
  await expect(page.locator(".results-head")).toBeVisible();
  const note = page.locator("[data-missing-packs]");
  await expect(note).toContainText("Nova Scotia");
  await note.getByRole("button").click();
  await expect(page.locator("body")).toContainText("We still could not load them"); // this try is over
  await expect(note.getByRole("button")).toBeFocused();
  offline = false;
  await note.getByRole("button").click();
  await expect(note).toHaveCount(0);
  await expect(page.locator(".results-head")).toBeVisible();
});

for (const leave of ["back", "reload"]) {
  test(`an unfinished edit is not saved after ${leave}`, async ({ page }) => {
    await gotoReady(page);
    await page.evaluate(`answers = ${ADULT}; ensurePacks(["AB"]).then(() => setState("results"))`);
    await page.locator("#changeAnswers").click();
    await page.evaluate(() => document.querySelectorAll("#yourAnswers [data-edit]")[visibleSteps().findIndex((s) => s.key === "disabilities")].click());
    await page.evaluate(() => applyWizardSelection(STEPS.find((s) => s.key === "disabilities"), "learning"));
    if (leave === "back") await page.goBack();
    else {
      // Playwright's own reload opens a new history entry in Firefox; a person's does not.
      await Promise.all([page.waitForEvent("load"), page.evaluate(() => { location.reload(); })]);
      await expect(page.locator("#back")).toHaveText("Cancel");
      await page.locator("#back").click();
    }
    await expect(page.locator("#yourAnswers")).toBeVisible();
    expect(await page.evaluate(() => answers.disabilities)).toEqual(["physical"]);
    await page.reload();
    await expect(page.locator("#yourAnswers")).toBeAttached();
    expect(await page.evaluate(() => answers.disabilities)).toEqual(["physical"]);
  });
}

test("My applications follows the calendar without touching a field in use", async ({ browser, baseURL }) => {
  // A fixed time zone: the browser's own zone rules can differ from this computer's.
  const context = await browser.newContext({ baseURL, timezoneId: "UTC" });
  const page = await context.newPage();
  await page.clock.install({ time: new Date("2026-12-30T23:58:00Z") });
  await gotoReady(page);
  await page.evaluate(async () => { await ensurePacks(["AB"]); answers.province = "AB"; progress = { aish: "submitted" }; setState("applications"); });
  const date = page.locator("[data-track-date]").first();
  await date.focus();
  await page.clock.fastForward("05:00");
  await expect(date).toBeFocused();
  await expect(date).toHaveAttribute("max", "2026-12-31");
  await date.blur();
  await page.clock.fastForward("01:00");
  expect(await page.evaluate(() => appsShownDay)).toBe("2026-12-31");
  await context.close();
});

test("French pages open the app in French, and the partner card goes straight to the questions", async ({ page }) => {
  await page.goto("/guides/qc-hlm.html");
  await page.locator(".g-secondary:visible").first().click();
  await expect(page.locator("html")).toHaveAttribute("lang", /^fr/);
  await expect(page.locator(".step-q")).toBeVisible();
  await page.goto("/embed.html");
  await expect(page.getByRole("link", { name: "Find programs that may fit" })).toBeVisible();
  await expect(page.getByRole("button")).toHaveCount(0);
});

test("a reader without scripts gets a heading and the guides", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/");
  await expect(page.locator("#app h1")).toBeVisible();
  await expect(page.locator("#app").getByRole("link", { name: "Read the program guides" })).toHaveAttribute("href", "/guides/");
  await expect(page.locator(".boot-loading")).toBeHidden();
  await context.close();
});

test("server errors speak the page language", async ({ page }) => {
  await gotoReady(page);
  await page.locator("#langBtn").click();
  await page.route("**/api/ask", (route) => route.fulfill({ status: 503, json: { error: "Busy.", code: "busy" } }));
  await page.evaluate(() => { askConsent = true; return askSend("Un programme?"); });
  await expect(page.locator("#askLog .ask-msg.err")).toContainText("L’assistant est occupé");
});
