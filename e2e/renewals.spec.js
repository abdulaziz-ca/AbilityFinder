"use strict";
const { test, expect } = require("@playwright/test");
const fs = require("node:fs");
const { gotoReady } = require("./app-ready");

const at = (page, iso = "2026-12-28T12:00:00") => page.clock.setFixedTime(new Date(iso));
const stored = (page, id) => expect.poll(() => page.evaluate(async (x) =>
  (await AbilityFinderDB.loadState({})).renewals?.[x] || null, id));
const open = (page, progress, packs = ["AB"]) => page.evaluate(async ({ progress: p, packs: list }) => {
  await ensurePacks(list);
  for (const id of Object.keys(p)) setStage(id, p[id]);
  setState("applications");
}, { progress, packs });
const card = (page, id) => page.locator(`[data-app="${id}"]`);
const calendar = async (page) => {
  const download = page.waitForEvent("download");
  await page.locator("#appsRemind").click();
  return fs.readFileSync(await (await download).path(), "utf8").replace(/\r\n /g, "");
};

test("approve a parking permit, enter its expiry, keep it, change the reminder, then see it pass", async ({ page }) => {
  await at(page);
  await gotoReady(page);
  await open(page, { "parking-placard": "saved" });
  const parking = card(page, "parking-placard");
  await expect(parking.locator(".apps-renewal")).toHaveCount(0);
  await parking.locator("[data-track]").selectOption("approved");
  const date = parking.locator("[data-renew-date]");
  await expect(date).toHaveValue("");
  await date.fill("2027-09-30");
  await expect(date).toBeFocused();
  await expect(parking.locator(".renew-status")).toHaveText("Your date: September 30, 2027. Your reminder date: June 30, 2027.");
  await expect(page.locator("#routeLive")).toContainText("Your reminder date: June 30, 2027.");
  await expect(page.locator("#appsUpcoming li")).toContainText("September 30, 2027");
  await stored(page, "parking-placard").toEqual({ date: "2027-09-30", remind: 3 });

  await page.reload();
  await expect(date).toHaveValue("2027-09-30");
  await expect(parking.locator(".renew-hint")).toContainText("We cannot send you reminders");
  await parking.locator("[data-renew-remind]").selectOption("6");
  await expect(parking.locator(".renew-status")).toContainText("Your reminder date: March 30, 2027.");
  await stored(page, "parking-placard").toEqual({ date: "2027-09-30", remind: 6 });

  await date.fill("2027-01-31");
  await expect(page.locator(".apps-next-step")).toHaveText("Coming up: January 31, 2027. See the renewal steps.");
  await date.fill("2026-12-01");
  await expect(page.locator(".apps-next-step")).toHaveText("The date you entered has passed. Contact the program.");
  await expect(parking.locator(".renew-status")).toHaveText("The date you entered has passed. Contact the program.");
  await expect(page.locator("#appsUpcoming li")).toContainText("Passed");

  await parking.locator("[data-track]").selectOption("");
  await stored(page, "parking-placard").toBeNull();
});

test("the tax credit takes a year or no end date; AISH shows text and no field", async ({ page }) => {
  await at(page);
  await gotoReady(page);
  await open(page, { dtc: "approved", aish: "approved" });
  const dtc = card(page, "dtc");
  await dtc.locator("[data-renew-year]").fill("2029");
  await dtc.locator("[data-renew-year]").press("Tab");
  await expect(dtc.locator(".renew-status")).toHaveText("Your year: 2029. Your reminder date: September 30, 2029.");
  await expect(page.locator("#appsUpcoming li b")).toHaveText("2029");
  await stored(page, "dtc").toEqual({ year: 2029, remind: 3 });

  await dtc.locator("[data-renew-noend]").check();
  await expect(dtc.locator("[data-renew-year]")).toBeDisabled();
  await expect(dtc.locator(".renew-status")).toContainText("no end date");
  await expect(page.locator("#appsUpcoming li")).toHaveCount(0);
  await stored(page, "dtc").toEqual({ noEnd: true, remind: 3 });
  await page.reload();
  await expect(dtc.locator("[data-renew-noend]")).toBeChecked();

  const aish = card(page, "aish").locator(".apps-renewal");
  await expect(aish).toContainText("No fixed review date is published. Ask your worker.");
  await expect(aish.locator("input, select")).toHaveCount(0);
});

test("French Quebec permit: French chrome and French record text", async ({ page }) => {
  await at(page);
  await gotoReady(page);
  await open(page, { "qc-vignette-stationnement": "approved" }, ["QC"]);
  await page.locator("#langBtn").click();
  const box = card(page, "qc-vignette-stationnement").locator(".apps-renewal");
  await expect(box.locator("h4")).toContainText("Renouvellement");
  await expect(box.locator(".renew-field span[lang=fr]")).toContainText("Date d’expiration de votre vignette");
  await box.locator("[data-renew-date]").fill("2029-05-15");
  await expect(box.locator(".renew-status")).toContainText("15 mai 2029");
  await expect(page.locator("#apps-renewals")).toHaveText("Renouvellements à venir");
});

test("the calendar file has the reminder date, the date itself and the yearly date", async ({ page }) => {
  await at(page);
  await gotoReady(page);
  await open(page, { "parking-placard": "approved", "cdb-adult": "approved", aish: "approved" });
  await card(page, "parking-placard").locator("[data-renew-date]").fill("2027-09-30");
  const ics = await calendar(page);
  for (const part of ["UID:renewal-remind-parking-placard@abilityfinder.ca", "DTSTART;VALUE=DATE:20270630",
    "UID:renewal-date-parking-placard@abilityfinder.ca", "DTSTART;VALUE=DATE:20270930",
    "You entered this date: September 30\\, 2027.", "DTSTART;VALUE=DATE:20270130", "DTSTART;VALUE=DATE:20270430",
    "This is a yearly date: April 30\\, 2027."]) expect(ics).toContain(part);
  expect(ics).not.toContain("renewal-date-aish");
  for (const line of ics.split("\r\n")) expect(Buffer.byteLength(line)).toBeLessThanOrEqual(75 * 20);

  // A reminder date already past moves to tomorrow while the date itself is still ahead.
  await card(page, "parking-placard").locator("[data-renew-date]").fill("2027-01-31");
  expect(await calendar(page)).toContain("DTSTART;VALUE=DATE:20261229");
});

test("guides show the renewal block and its source, and the card fits 320px with 44px targets", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await at(page);
  await gotoReady(page);
  await open(page, { dtc: "approved", "parking-placard": "approved", rdsp: "approved" });
  expect(await page.evaluate(() => document.documentElement.scrollWidth - window.innerWidth)).toBeLessThanOrEqual(0);
  const small = await page.evaluate(() => [...document.querySelectorAll(".apps-renewal input:not([type=checkbox]), .apps-renewal select, .apps-renewal .renew-check, .apps-renewal a")]
    .filter((el) => el.getBoundingClientRect().height < 43.5).map((el) => el.outerHTML.slice(0, 90)));
  expect(small).toEqual([]);
  await card(page, "dtc").locator("[data-apps-guide]").click();
  const block = page.locator(".detail .renew-guide");
  await expect(page.locator(".detail .g-renew .k-more-t")).toHaveText("Renewing or keeping it");
  await page.locator(".detail .g-renew > summary").click();
  await expect(block).toContainText("Checked December 2026");
  await expect(block.locator("a")).toHaveAttribute("href", /cra-decision-dtc/);
  await page.goto("/guides/parking-placard.html");
  await expect(page.locator(".renew-guide")).toContainText("self-declaration");
});
