"use strict";
// v293: faults found in the review of v290 to v292.
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");
const ADULT = `{ ...BLANK(), forWho: "self", ageBand: "19to59", ageGroup: "adult", disabilities: ["physical"], functionalNeeds: ["none"], circumstances: ["none"],
  province: "AB", city: "Calgary", citizenPR: true, disabilityVerified: "yes", canWalkFar: true, dtc: "yes", receives: ["none"], situation: ["none"], income: "low" }`;
const results = (page) => page.evaluate(`answers = ${ADULT}; ensurePacks(["AB"]).then(() => setState("results"))`);
const editStep = async (page, key) => {
  await page.locator("#changeAnswers").click();
  await page.evaluate((k) => document.querySelectorAll("#yourAnswers [data-edit]")[visibleSteps().findIndex((s) => s.key === k)].click(), key);
};

test("Start over says so when another tab stopped it, and the answers are still there after a reload", async ({ page, context }) => {
  await gotoReady(page);
  await results(page);
  await expect(page.locator(".results-head")).toBeVisible();
  await page.evaluate(() => saveState());
  const other = await context.newPage();
  await gotoReady(other);
  await other.evaluate(() => saveState());
  page.on("dialog", (dialog) => dialog.accept());
  await page.locator("#brandHome").click();
  await expect(page.locator("#storageNote")).toContainText("Older saved answers may still be on this device");
  await page.locator("#storageNote button").click();
  await expect(page.locator("#storageNote")).toHaveCount(0);
  await expect.poll(() => page.evaluate(() => typeof answers !== "undefined" && answers.province)).toBe("AB");
  await page.waitForFunction(() => history.state !== null);
  await page.locator("#brandHome").click();
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState(null))?.answers?.province ?? null)).toBe(null);
  await expect(page.locator("#storageNote")).toHaveCount(0);
});

test("a tap while editing only chooses; Done saves it and Cancel does not", async ({ page }) => {
  await gotoReady(page);
  await results(page);
  await editStep(page, "income");
  await expect(page.locator("#wizard-tap-next")).toHaveCount(0);
  const middle = page.locator(`.wizard-choice[data-value='"moderate"'] + .opt`);
  await middle.click();
  await page.waitForTimeout(500);
  await expect(page.locator("#next")).toHaveText(/Done/);
  await page.locator("#back").click();
  await expect(page.locator(".results-head")).toBeVisible();
  expect(await page.evaluate(() => answers.income)).toBe("low");
  await editStep(page, "income");
  await middle.click();
  await page.locator("#next").click();
  await expect(page.locator(".results-head")).toBeVisible();
  expect(await page.evaluate(() => answers.income)).toBe("moderate");
});

test("a question left on screen while the next page loads can no longer change answers", async ({ page }) => {
  let release;
  const held = new Promise((done) => { release = done; });
  await page.route("**/backup.js*", async (route) => { await held; await route.continue(); });
  await gotoReady(page);
  await results(page);
  await editStep(page, "disabilities");
  await page.evaluate(() => setState("backup"));
  await page.locator(`.wizard-choice[data-value='"learning"'] + .opt`).click();
  expect(await page.evaluate(() => answers.disabilities)).toEqual(["physical"]);
  release();
  await expect(page.locator("#backupRoot")).toBeVisible();
});

test("results show without the charitable funds, and Try again brings those in", async ({ page }) => {
  await page.route("**/grants-data.js*", (route) => route.abort());
  await gotoReady(page);
  await results(page);
  await expect(page.locator(".results-head")).toBeVisible();
  const note = page.locator("[data-missing-grants]");
  await expect(note).toContainText("could not load the charitable funds");
  await expect(page.locator(".matched-grants")).not.toContainText("No charitable fund");
  await page.unroute("**/grants-data.js*");
  await note.getByRole("button").click();
  await expect(note).toHaveCount(0);
  await expect(page.locator(".matched-grants")).toContainText("not confirmed eligibility");
});

test("a file from another release is refused, and Try again opens the new release", async ({ page }) => {
  const swapped = (route) => route.fulfill({ contentType: "text/javascript", body: "globalThis.MIXED = true; AF_LOADED_PACKS.add('AB');" });
  await page.route("**/data-pack-AB.js*", swapped);
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; setState("results")`);
  await expect(page.locator("#reRetry")).toBeVisible();
  expect(await page.evaluate(() => [typeof MIXED, AF_LOADED_PACKS.has("AB")])).toEqual(["undefined", false]);
  await page.unroute("**/data-pack-AB.js*");
  await page.evaluate(() => { document.getElementById("assetVersions").textContent = '{"data-pack-AB.js":"0000000000"}'; window.openedBefore = true; });
  await page.evaluate(() => saveState());
  await page.locator("#reRetry").click();
  await expect(page.locator(".results-head")).toBeVisible();
  expect(await page.evaluate(() => window.openedBefore)).toBe(undefined);
  expect(await page.evaluate(() => answers.city)).toBe("Calgary");
});

test("a wrong copy in the cache is replaced without bothering anyone", async ({ page }) => {
  let asked = 0;
  await page.route("**/data-pack-AB.js*", (route) => ++asked === 1 ? route.fulfill({ contentType: "text/javascript", body: "/* old */" }) : route.continue());
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; setState("results")`);
  await expect(page.locator(".results-head")).toBeVisible();
  await expect(page.locator("#reRetry")).toHaveCount(0);
  expect(asked).toBeGreaterThan(1);
});

test("the phone summary is redrawn before it is copied on a later day", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; progress = { aish: "submitted" }; ensurePacks(["AB"]).then(() => setState("summary"))`);
  await expect(page.locator("#phonePrint")).toBeVisible();
  await page.evaluate(() => { window.print = () => { window.printed = document.querySelector(".phone-sheet").textContent.includes("STALE"); }; appsShownDay = "2020-01-01"; document.querySelector(".phone-sheet h1").append("STALE"); });
  await page.locator("#phonePrint").click();
  expect(await page.evaluate(() => window.printed)).toBe(false);
  await expect(page.locator("#phonePrint")).toBeFocused();
});

test("French: the family answer, its note and the practitioner link", async ({ page }) => {
  await gotoReady(page, "/?lang=fr&view=wizard");
  await expect(page.locator(`.wizard-choice[data-value='"family"'] + .opt`)).toContainText("Un autre membre de la famille");
  await expect(page.locator(`.wizard-choice[data-value='"family"'] + .opt .sub`)).toContainText("une personne dont vous prenez soin");
  await gotoReady(page, "/?view=topic&for=find-practitioner&lang=fr");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.locator("html")).toHaveAttribute("data-view", "topic");
  expect(await page.evaluate(() => topicId)).toBe("find-practitioner");
});

test("the question box conversation can be reached with the keyboard", async ({ page }) => {
  await gotoReady(page);
  await expect(page.locator("#askLog")).toHaveAttribute("tabindex", "0");
});
