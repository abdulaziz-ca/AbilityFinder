"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");
const open = (page, id) => gotoReady(page, `/?view=tribunal&for=${id}`);
const preview = "#trib-preview";

test("opens from the letter page and an appeals card, and the reasons carry over", async ({ page }) => {
  await gotoReady(page, "/?view=letter&for=cpp-disability");
  await page.locator("#letter-name").fill("Alex");
  await page.locator("#letter-reasons").fill("They missed my fatigue.");
  await page.locator('#letterRoot [data-tribunal="cpp-disability"]').click();
  await expect(page.locator("h1")).toContainText("Tribunal papers");
  await expect(page.locator("#trib-r1")).toHaveValue("They missed my fatigue.");
  await expect(page.locator(preview)).toContainText("1. They missed my fatigue.");
  await page.goBack();
  await expect(page.locator("#letterRoot")).toBeVisible();
  await page.goForward();
  await expect(page.locator("#tribunalRoot")).toBeVisible();
  await page.locator("#trib-steps").click();
  // The program card starts closed.
  await page.locator("#topic-cdb > details").evaluate(card => { card.open = true; });
  await page.locator('#topic-cdb [data-tribunal]').click();
  await expect(page.locator("#trib-name")).toHaveValue("Alex");
  await open(page, "constructor");
  await expect(page.locator("#topic-dtc")).toBeVisible();
});

test("switching papers keeps shared fields; reload restores; Clear wipes; nothing is saved elsewhere", async ({ page }) => {
  const requests = [];
  page.on("request", r => requests.push(r.url(), r.postData()));
  await page.setViewportSize({ width: 320, height: 740 });
  await open(page, "odsp");
  await page.locator("#trib-name").fill("Éloïse");
  await page.locator("#trib-r1").fill("privateMarker");
  await page.locator("#trib-add").click();
  await expect(page.locator("#trib-r2")).toBeFocused();
  await page.locator("#trib-doc").selectOption("evidence");
  await expect(page.locator("#trib-doc")).toBeFocused();
  await expect(page.locator("#trib-name")).toHaveValue("Éloïse");
  await page.locator("#trib-docs").fill("Doctor letter");
  await expect(page.locator(preview)).toContainText("1. Doctor letter");
  await page.reload();
  await expect(page.locator("#trib-doc")).toHaveValue("evidence");
  await expect(page.locator("#trib-docs")).toHaveValue("Doctor letter");
  await page.locator("#trib-doc").selectOption("notes");
  await expect(page.locator(preview)).toContainText("Do not send");
  await expect(page.locator(preview)).toContainText("privateMarker");
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  for (const theme of ["light", "dark"]) {
    await page.evaluate(value => document.documentElement.setAttribute("data-theme", value), theme);
    for (const id of ["#trib-doc", "#trib-program"]) expect((await page.locator(id).boundingBox()).height, `${theme} ${id}`).toBeGreaterThanOrEqual(44);
    await expect(page.locator(preview)).toBeVisible();
  }
  const output = await page.locator(preview).textContent();
  await page.emulateMedia({ media: "print" });
  expect((await page.locator("body").innerText()).trim()).toBe(output.trim());
  await page.emulateMedia({ media: "screen" });
  expect(await page.evaluate(() => JSON.stringify([localStorage, location.href, history.state, persistentState()]))).not.toMatch(/privateMarker|Éloïse/);
  await page.locator("#trib-clear").click();
  await page.locator("#trib-yes").click();
  await expect(page.locator("h1")).toBeFocused();
  await expect(page.locator("#trib-name")).toHaveValue("");
  expect(await page.evaluate(() => sessionStorage.getItem("af-letter-draft"))).toBeNull();
  expect(requests.join(" ")).not.toContain("privateMarker");
});

test("private notes stay out of papers, and an edit undoes the sent tick", async ({ page }) => {
  await open(page, "odsp");
  await page.locator("#trib-doc").selectOption("notes");
  await page.locator("#trib-badDay").fill("privateMarker");
  await page.locator("#trib-r1").fill("privateMarker");
  await expect(page.locator(preview)).toContainText("privateMarker");
  for (const doc of ["reasons", "evidence", "move"]) {
    await page.locator("#trib-doc").selectOption(doc);
    await expect(page.locator(preview)).not.toContainText("privateMarker");
  }
  await page.locator("#trib-doc").selectOption("evidence");
  await page.locator("#trib-docs").fill("Doctor letter");
  await page.locator("#trib-copyTo").fill("The DAU");
  await page.locator("#trib-copySent").check();
  await expect(page.locator("#trib-reminder")).toBeHidden();
  await page.locator("#trib-docs").fill("Doctor letter and a new report");
  await expect(page.locator("#trib-copySent")).not.toBeChecked();
  await expect(page.locator("#trib-reminder")).toBeVisible();
});

test("access ticks, missing-field focus and French for Québec", async ({ page }) => {
  await open(page, "cpp-disability");
  await page.locator("#trib-doc").selectOption("access");
  await page.locator('[data-missing="interpreter"]').click();
  await expect(page.locator("#trib-interpreter")).toBeFocused();
  await expect(page.locator("#trib-interpreterLang")).toBeHidden();
  await page.locator("#trib-interpreter").check();
  await page.locator("#trib-interpreterLang").fill("Arabic");
  await expect(page.locator(preview)).toContainText("An interpreter: Arabic");
  expect((await page.locator("#trib-interpreter").boundingBox()).width).toBeLessThanOrEqual(24);
  await open(page, "qc-rente-invalidite");
  await expect(page.locator(preview)).toHaveAttribute("lang", "fr");
  await expect(page.locator(preview)).toContainText("Je conteste cette décision");
});
