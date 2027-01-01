"use strict";
const { test, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const { gotoReady } = require("./app-ready");
const open = (page, id) => gotoReady(page, `/?view=letter&for=${id}`);
const preview = "#letter-preview";

test("guide, denied application and topic card open the builder with working history", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("detail", { detailId: "dtc" }));
  await page.locator(".side-track [data-track]").selectOption("denied");
  await page.locator('[data-letter="dtc"]').click();
  await expect(page.locator(preview)).toContainText("Notice of objection");
  await page.goBack();
  await page.locator("[data-open-applications]").click();
  await page.locator('[data-app="dtc"] [data-letter]').click();
  await page.locator("#letter-steps").click();
  // The program card starts closed.
  await page.locator("#topic-cdb > details").evaluate(card => { card.open = true; });
  await page.locator("#topic-cdb [data-letter]").click();
  await expect(page.locator("#letterRoot")).toContainText("The program needs its own form");
  await expect(page.locator(preview)).toContainText("Attached to: CDB0006");
  await expect(page.locator(preview)).not.toContainText("Sincerely");
  await page.goto("/guides/nl-disability-benefit.html");
  await page.locator("details.g-denied > summary").click();
  await page.locator("[data-letter]").click();
  await expect(page.locator(preview)).toContainText("Please tell me in writing");
  await expect(page.locator("#letterRoot")).toContainText("This letter may not stop a time limit");
});

test("typed text is inert and tab-only; copy, print, download, reload and clear", async ({ page }) => {
  // Only Chromium can grant clipboard access, so record what the page copies.
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", {
    configurable: true, value: { writeText: async text => { window.copiedLetter = text; } },
  }));
  await page.setViewportSize({ width: 320, height: 740 });
  const requests = [];
  page.on("request", r => requests.push(r.url(), r.postData()));
  await open(page, "odsp");
  await expect(page).toHaveURL(/\/$/);
  const name = page.getByLabel("Your name", { exact: true });
  await expect(name).toHaveAttribute("placeholder", "e.g. Sam Lee");
  await expect(name).toHaveValue("");
  await expect(page.locator("#letter-files")).toHaveAttribute("placeholder", "e.g. A note from my doctor\nA list of visits");
  expect(await page.locator("#letter-decision").getAttribute("placeholder")).toBeNull();
  await expect(page.locator('#letter-missing [data-missing="name"]')).toBeVisible();
  expect(await page.evaluate(() => sessionStorage.getItem("af-letter-draft"))).toBeNull();
  await name.fill("Éloïse");
  const input = page.locator("#letter-reasons");
  const text = "privateMarker <img src=x> & é";
  await input.pressSequentially(text);
  await expect(input).toBeFocused();
  await expect(page.locator(preview)).toContainText(text);
  await expect(page.locator(`${preview} img`)).toHaveCount(0);
  await page.locator("#letter-program").selectOption("acsd");
  // What went wrong belongs to one program; only the name and contact details follow.
  await expect(input).toHaveValue("");
  await input.fill(text);
  await expect(page.locator("#letter-name")).toHaveValue("Éloïse");
  await page.evaluate(() => setState("letter", { detailId: "dtc" }));
  await expect(input).toHaveValue("");
  await expect(page.locator("#letter-name")).toHaveValue("Éloïse");
  await page.goBack();
  await page.reload();
  await expect(input).toHaveValue(text);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  const output = await page.locator(preview).textContent();
  expect(output).not.toContain("e.g.");
  expect(await page.locator("#letter-missing").textContent()).not.toContain("e.g.");
  expect(await page.evaluate(() => sessionStorage.getItem("af-letter-draft"))).not.toContain("e.g.");
  await page.locator("#letter-copy").click();
  await expect(page.locator("#letter-status")).toContainText("copied");
  expect(await page.evaluate(() => window.copiedLetter)).toBe(output);
  const pending = page.waitForEvent("download");
  await page.locator("#letter-download").click();
  const file = await pending;
  expect(file.suggestedFilename()).toBe("letter-acsd.txt");
  expect(await fs.readFile(await file.path(), "utf8")).toBe("﻿" + output);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator(preview)).toBeVisible();
  expect((await page.locator("body").innerText()).trim()).toBe(output);
  await page.emulateMedia({ media: "screen" });
  const records = await page.evaluate(async () => {
    const state = persistentState();
    await ensureRouteFile("backup.js");
    const file = await AbilityFinderBackup.seal(AbilityFinderBackup.build(state), new Date().toISOString());
    return JSON.stringify([state, file, history.state, await AbilityFinderDB.loadState({})]);
  });
  expect(records).not.toMatch(/privateMarker|Éloïse/);
  await page.locator("#letter-clear").click();
  await page.locator("#letter-yes").click();
  await expect(page.locator("h1")).toBeFocused();
  await expect(input).toHaveValue("");
  expect(await page.evaluate(() => sessionStorage.getItem("af-letter-draft"))).toBeNull();
  expect(requests.join(" ")).not.toContain("privateMarker");
});

test("blocked storage, retry, conditional fields and missing-field focus", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "sessionStorage", {
    get() { throw new Error("blocked"); },
  }));
  await page.route("**/letter.js*", route => route.abort(), { times: 2 }); // the first failure is tried again by itself
  await open(page, "fscd");
  await page.locator("#reRetry").click();
  await page.locator('[data-missing="name"]').click();
  await expect(page.locator("#letter-name")).toBeFocused();
  await page.locator("#letter-name").fill("Alex");
  await page.locator('[data-field="self"][value="no"]').check();
  await page.locator("#letter-person").fill("Lou");
  await page.locator('[data-field="late"][value="yes"]').check();
  await expect(page.locator("#letter-delay")).toHaveCount(0);
  await expect(page.locator(preview)).toContainText("I am writing for Lou");
  await page.evaluate(() => setState("letter", { detailId: "aish" }));
  await expect(page.locator("#letter-name")).toHaveValue("Alex");
  await page.locator('[data-field="late"][value="unsure"]').check();
  await page.locator("#letter-delay").fill("My explanation");
  await expect(page.locator(preview)).toContainText("My explanation");
});

test("Québec defaults to French, choice wins and invalid ids fall back", async ({ page }) => {
  await open(page, "qc-rente-invalidite");
  await expect(page.locator(preview)).toHaveAttribute("lang", "fr");
  await expect(page.locator(preview)).toContainText("Je demande une révision");
  await expect(page.locator("#letter-name")).toHaveAttribute("placeholder", "e.g. Sam Lee");
  await page.locator('[data-field="lang"][value="en"]').check();
  await page.locator("#langBtn").click();
  await expect(page.locator("h1")).toContainText("Rédigez votre lettre");
  await expect(page.locator(preview)).toHaveAttribute("lang", "en");
  await expect(page.locator("#letter-name")).toHaveAttribute("placeholder", "p. ex. Camille Roy");
  await open(page, "constructor");
  await expect(page.locator("#topic-dtc")).toBeVisible();
});
