const { test, expect } = require("@playwright/test");
const { waitForAppReady } = require("./app-ready");

async function open(page, lang = "en") {
  await page.goto(`/?lang=${lang}`);
  await waitForAppReady(page);
  await page.evaluate(() => navigateDtcPrep("detail"));
  await expect(page.locator("#dtcPrepSheet h1")).toBeVisible();
}

test("the appointment sheet keeps ticks and notes in the tab, and clears them", async ({ page }) => {
  const sent = [];
  page.on("request", r => { if (r.method() !== "GET") sent.push(r.url()); });
  await open(page);
  await expect(page.locator("#dtcPrepCount")).toHaveText("0 of 4 ready");
  await expect(page.locator("[data-dtc-clear]")).toBeHidden();
  await page.getByLabel("Have your Social Insurance Number (SIN) available.").check();
  await page.getByLabel("Since when has daily life been affected?").fill("Since 2021 <b>");
  await expect(page.locator("#dtcPrepCount")).toHaveText("1 of 4 ready");
  await page.locator("[data-dtc-prep-back]").click();
  await expect(page.locator("#dtcPrepSheet")).toHaveCount(0);
  await page.evaluate(() => navigateDtcPrep("detail"));
  await expect(page.getByLabel("Since when has daily life been affected?")).toHaveValue("Since 2021 <b>");
  await expect(page.getByLabel("Have your Social Insurance Number (SIN) available.")).toBeChecked();
  expect(sent).toEqual([]);
  page.once("dialog", d => d.accept());
  await page.locator("[data-dtc-clear]").click();
  await expect(page.getByLabel("Since when has daily life been affected?")).toHaveValue("");
  await expect(page.locator("#dtcPrepCount")).toHaveText("0 of 4 ready");
  await expect(page.locator("#dtcPrepStatus")).toHaveText("Sheet cleared.");
  expect(await page.evaluate(() => sessionStorage.getItem("af-dtc-sheet"))).toBeNull();
});

test("the printed sheet carries the notes in dark text, with lines for empty ones", async ({ page }) => {
  await open(page);
  await page.getByLabel("Which activities take much longer or need help?").fill("Getting dressed\nCooking");
  await page.emulateMedia({ media: "print" });
  const copies = page.locator(".dtc-note-print");
  await expect(copies.nth(1)).toBeVisible();
  await expect(copies.nth(1)).toHaveText("Getting dressed\nCooking");
  expect((await copies.nth(0).boundingBox()).height).toBeGreaterThan(30);
  await expect(page.locator("#dtcPrepSheet textarea").first()).toBeHidden();
  await expect(page.locator("[data-dtc-prep-print]")).toBeHidden();
  expect(await copies.nth(1).evaluate(el => getComputedStyle(el).color)).toBe("rgb(0, 0, 0)");
});

for (const lang of ["en", "fr"]) test(`the appointment sheet fits a narrow screen (${lang})`, async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await open(page, lang);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.locator("#dtcPrepSheet")).not.toContainText("dtcPrep.");
});
