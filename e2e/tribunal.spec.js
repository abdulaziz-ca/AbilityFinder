"use strict";
const { test, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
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

test("each paper has empty fields with examples that stay out of exports and the draft", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async text => { window.copiedPaper = text; } },
  }));
  for (const [id, docs] of [
    ["odsp", ["reasons", "evidence", "late", "move", "rep", "notes"]],
    ["cpp-disability", ["access"]],
    ["dtc", ["reasons"]],
  ]) {
    await open(page, id);
    for (const doc of docs) {
      await page.locator("#trib-doc").selectOption(doc);
      const fields = await page.locator('#tribunalRoot :is(input:not([type="radio"]):not([type="checkbox"]), textarea)').evaluateAll(els =>
        els.map(el => ({ id: el.id, type: el.type, placeholder: el.getAttribute("placeholder"), value: el.value })));
      expect(fields.length).toBeGreaterThan(0);
      for (const field of fields) {
        expect(field.value, field.id).toBe("");
        if (field.type === "date") expect(field.placeholder, field.id).toBeNull();
        else expect(field.placeholder, field.id).toMatch(/^e\.g\. /);
      }
    }
  }
  await open(page, "odsp");
  await page.locator("#trib-doc").selectOption("reasons");
  const reasons = await page.locator('[id^="trib-r"][data-field^="r"]:is(textarea)').evaluateAll(els => els.map(el => el.placeholder));
  expect(new Set(reasons).size).toBe(5);
  await expect(page.locator("#trib-sending")).toHaveAttribute("placeholder", "e.g. A note from my doctor\nA list of visits");
  await expect(page.locator('#trib-missing [data-missing="name"]')).toBeVisible();
  await page.locator('[name="trib-lang"][value="fr"]').check();
  await expect(page.locator(preview)).toHaveAttribute("lang", "fr");
  await expect(page.locator("#trib-name")).toHaveAttribute("placeholder", "e.g. Sam Lee");
  await page.locator("#langBtn").click();
  await expect(page.locator("#trib-name")).toHaveAttribute("placeholder", "p. ex. Camille Roy");
  await page.locator("#trib-name").fill("Test Person");
  const output = await page.locator(preview).textContent();
  expect(output).toContain("Test Person");
  expect(output).not.toMatch(/e\.g\.|p\. ex\./);
  expect(await page.locator("#trib-missing").textContent()).not.toMatch(/e\.g\.|p\. ex\./);
  expect(await page.evaluate(() => sessionStorage.getItem("af-letter-draft"))).not.toMatch(/e\.g\.|p\. ex\./);
  await page.locator("#trib-copy").click();
  await expect.poll(() => page.evaluate(() => window.copiedPaper)).toBe(output);
  const pending = page.waitForEvent("download");
  await page.locator("#trib-download").click();
  expect(await fs.readFile(await (await pending).path(), "utf8")).toBe("\ufeff" + output);
  await page.emulateMedia({ media: "print" });
  expect((await page.locator("body").innerText()).trim()).toBe(output.trim());
});
