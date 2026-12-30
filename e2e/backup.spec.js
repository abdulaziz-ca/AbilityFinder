"use strict";
const { test, expect } = require("@playwright/test");
const fs = require("node:fs/promises");
const { gotoReady } = require("./app-ready");
const phrase = "north apple été river";
const file = buffer => ({ name: "local.json", mimeType: "application/json", buffer });
const snapshot = page => page.evaluate(async () => ({ live: persistentState(), db: await AbilityFinderDB.loadState(), revision: AbilityFinderDB._knownRevision }));
async function seed(page) {
  await gotoReady(page);
  await page.evaluate(async () => {
    progress = { dtc: "submitted" };
    progressDates = { dtc: "2025-12-10" };
    answers = { ...BLANK(), forWho: "family", ageBand: "19to59", income: "low", disabilities: ["physical"] };
    askConsent = true;
    a11y.spacing = true;
    document.documentElement.dataset.theme = "light";
    setState("applications");
  });
  await page.locator('[data-info-nav="backup"]').click();
}
async function download(page, protectedFile = true) {
  if (protectedFile) {
    await page.fill("#newPass", phrase);
    await page.fill("#repeatPass", phrase.normalize("NFD"));
  } else await page.uncheck("#protect");
  const got = page.waitForEvent("download");
  await page.click("#saveFile");
  const d = await got;
  expect(d.suggestedFilename()).toMatch(/^af-backup-\d{4}-\d\d-\d\d\.json$/);
  await expect(page.locator("#saveStatus")).toContainText(d.suggestedFilename());
  await expect(page.locator("#newPass")).toHaveValue("");
  await expect(page.locator("#repeatPass")).toHaveValue("");
  return fs.readFile(await d.path());
}

test('null multi-selects are reported and restored as empty lists', async ({ page }) => {
  await seed(page);
  const backup = JSON.parse(await download(page, false));
  const fields = ['disabilities','situation','functionalNeeds','circumstances','receives'];
  for (const key of fields) backup.data.answers[key] = null;
  await page.setInputFiles('#backupFile', file(Buffer.from(JSON.stringify(backup))));
  await expect(page.locator('#counts li').last()).toHaveText('answers');
  await page.click('#replaceFile');
  await expect(page.locator('.backup-confirm')).toBeVisible();
  for (const key of fields) expect(await page.evaluate(k => answers[k], key)).toEqual([]);
});

test('failed replacement rolls back and leaves the file picker usable', async ({ page }) => {
  await seed(page);
  const backup = JSON.parse(await download(page, false));
  backup.data.answers.income = 'high';
  await page.setInputFiles('#backupFile', file(Buffer.from(JSON.stringify(backup))));
  await page.evaluate(() => {
    const apply = applyRestored;
    applyRestored = data => { apply(data); if (data.answers.income === 'high') throw Error('apply failed'); };
  });
  await page.click('#replaceFile');
  await expect(page.locator('#openError')).toContainText('could not restore');
  await expect(page.locator('#openError')).toBeFocused();
  expect(await page.evaluate(() => answers.income)).toBe('low');
  await page.locator('#backupFile').focus();
  await expect(page.locator('#backupFile')).toBeFocused();
});

test("protected download moves to a clean browser; consent stays behind; no uploads", async ({ page, browser, baseURL }) => {
  const requests = [];
  const record = r => requests.push({ url: r.url(), method: r.method(), body: r.postData(), headers: r.headers() });
  page.context().on("request", record);
  await seed(page);
  await expect(page.locator("#protect")).toBeChecked();
  const buffer = await download(page);
  const context = await browser.newContext({ baseURL });
  try {
    context.on("request", record);
    const other = await context.newPage();
    await gotoReady(other);
    await other.locator('.site-footer [data-info-nav="backup"]').click();
    await expect(other.locator("#saveFile")).toHaveCount(0);
    await expect(other.locator("#openPass")).toBeHidden();
    await other.setInputFiles("#backupFile", file(buffer));
    await other.fill("#openPass", phrase);
    await other.click("#unlock");
    await expect(other.locator("#previewTitle")).toBeFocused();
    await expect(other.locator("#counts")).toContainText("Programs tracked: 1");
    await expect(other.locator("#counts")).not.toHaveText(/Programs skipped|will not be kept/);
    await expect(other.locator("#counts")).toContainText("Answers: yes");
    await expect(other.locator("#openPass")).toHaveValue("");
    await other.click("#replaceFile");
    await expect(other.locator(".backup-confirm")).toBeFocused();
    await expect(other.locator("#routeLive")).toContainText("delete the file");
    for (let i = 0; i < 2; i++) {
      if (i) await other.reload();
      await expect(other.locator('[data-track="dtc"]')).toHaveValue("submitted");
      await expect(other.locator("[data-track-date]")).toHaveValue("2025-12-10");
      const { live, db } = await snapshot(other);
      for (const state of [live, db]) {
        expect(state.answers).toMatchObject({ forWho: "family", income: "low", disabilities: ["physical"], ageGroup: "adult" });
        expect(state.ui).toMatchObject({ askConsent: false, theme: "light", a11y: { spacing: true } });
      }
    }
    expect(requests.length).toBeGreaterThan(0);
    for (const r of requests) {
      expect(r.method).toBe("GET");
      expect(r.body).toBeNull();
      expect(new URL(r.url).origin).toBe(baseURL);
      expect(new URL(r.url).search).toMatch(/^(\?v=\d+)?$/);
      const sent = JSON.stringify(r);
      for (const needle of [phrase, "af-backup", "physical", "19to59", JSON.parse(buffer).data.slice(0, 32)]) expect(sent).not.toContain(needle);
    }
  } finally { await context.close(); }
});

test("passphrase validation, plain warning, wrong passphrase and cancel do not change state", async ({ page }) => {
  await seed(page);
  // Six accented letters typed decomposed are twelve code points, still too short.
  await page.fill("#newPass", "éééééé".normalize("NFD"));
  await page.click("#saveFile");
  await expect(page.locator("#saveError")).toContainText("10 characters");
  await page.fill("#newPass", "short");
  await page.click("#saveFile");
  await expect(page.locator("#newPass")).toBeFocused();
  await expect(page.locator("#saveError")).toContainText("10 characters");
  await page.fill("#newPass", phrase);
  await page.click("#saveFile");
  await expect(page.locator("#repeatPass")).toBeFocused();
  await expect(page.locator("#saveError")).toContainText("do not match");
  const protectedFile = await download(page);
  const plain = await download(page, false);
  await expect(page.locator("#plainWarning")).toHaveText("Anyone who opens this file can read your answers.");
  expect(JSON.parse(plain).encrypted).toBe(false);
  await page.evaluate(async () => { progress = { rdsp: "saved" }; await saveState(); });
  const before = await snapshot(page);
  await page.setInputFiles("#backupFile", file(protectedFile));
  await page.fill("#openPass", "not the right words");
  await page.click("#unlock");
  await expect(page.locator("#openError")).toHaveText("The passphrase is wrong, or the file was changed.");
  await expect(page.locator("#openPass")).toBeFocused();
  expect(await snapshot(page)).toEqual(before);
  await page.setInputFiles("#backupFile", file(plain));
  await expect(page.locator("#preview")).toContainText("replace what is saved");
  await expect(page.locator("#saveFirst")).toBeVisible();
  await page.click("#cancelFile");
  await expect(page.locator("#preview")).toBeHidden();
  expect(await snapshot(page)).toEqual(before);
});

test("hostile file fields are not rendered, missing programs are counted and a failed write is clear", async ({ page }) => {
  await seed(page);
  const json = JSON.parse(await download(page, false));
  const html = '<img id="injected" src="/bad">';
  json.data.answers.income = html;
  json.data.progress = { [html]: "waiting" };
  json.data.ui.askConsent = true;
  await page.setInputFiles("#backupFile", file(Buffer.from(JSON.stringify(json))));
  await expect(page.locator("#counts")).toContainText("no longer list them: 1");
  await expect(page.locator("body")).not.toContainText("injected");
  await page.evaluate(() => { AbilityFinderDB.saveState = async () => false; });
  await page.click("#replaceFile");
  await expect(page.locator(".backup-confirm")).toContainText("not saved in this browser");
  await expect(page.locator("#injected")).toHaveCount(0);
  expect(await page.evaluate(() => [view, answers.income, askConsent])).toEqual(["landing", null, false]);
});

test("a plain backup restores French and reading settings from Privacy, without granting consent", async ({ page }) => {
  await gotoReady(page, "/?view=privacy");
  await page.locator('.legal [data-info-nav="backup"]').click();
  const text = await page.evaluate(async () => {
    const saved = persistentState();
    saved.ui.lang = "fr";
    saved.ui.a11y.contrast = true;
    saved.ui.a11y.fontScale = 1.25;
    saved.answers.ageBand = "6to11";
    saved.progress = { "calgary-fair-entry": "waiting" };
    return AbilityFinderBackup.seal(AbilityFinderBackup.build(saved, isoToday()), isoToday());
  });
  await page.setInputFiles("#backupFile", file(Buffer.from(text)));
  await page.click("#replaceFile");
  await expect(page.locator(".backup-confirm")).toContainText("Fichier ouvert");
  await expect(page.locator("html")).toHaveAttribute("lang", "fr");
  await expect(page.locator("html")).toHaveCSS("font-size", "20px");
  await expect(page.locator("body")).toHaveClass(/a11y-contrast/);
  await expect(page.locator('[data-track="calgary-fair-entry"]')).toHaveValue("waiting");
  expect(await page.evaluate(() => [answers.ageGroup, askConsent])).toEqual(["child", false]);
  await page.reload();
  await expect(page.locator("h1")).toHaveText("Mes demandes");
  await expect(page.locator("body")).toHaveClass(/a11y-contrast/);
});

test("empty My applications, French and 320px reflow", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoReady(page, "/?view=applications");
  await page.locator('.apps-empty [data-info-nav="backup"]').click();
  await expect(page.locator("#backupFile")).toBeVisible();
  await page.click("#langBtn");
  await expect(page.locator("#openTitle")).toHaveText("Ouvrir un fichier");
  await expect(page.locator("#newPass")).toBeVisible();
  for (const size of [16, 32]) {
    await page.evaluate(s => { document.documentElement.style.fontSize = s + "px"; }, size);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("a later edit from another tab wins and the person is told to keep the file", async ({ page, context }) => {
  await seed(page);
  const buffer = await download(page, false);
  await page.setInputFiles("#backupFile", file(buffer));
  await expect(page.locator("#previewTitle")).toBeFocused();
  const second = await context.newPage();
  await gotoReady(second);
  expect(await second.evaluate(async () => { progress = { rdsp: "approved" }; return saveState(); })).toBe(true);
  let notice;
  page.once("dialog", async dialog => { notice = dialog.message(); await dialog.accept(); });
  await Promise.all([page.waitForEvent("load"), page.click("#replaceFile")]);
  await expect(page.locator("#backupFile")).toBeVisible();
  expect(notice).toContain("Keep your file");
  const { live, db } = await snapshot(page);
  expect(live.progress).toEqual({ rdsp: "approved" });
  expect(db.progress).toEqual(live.progress);
});

// Appeal steps download only when a program is denied. That late redraw used to wipe
// out the message saying the file was restored, or that it could not be saved.
for (const fails of [false, true]) test(`a restored denied program keeps the ${fails ? "not saved" : "restored"} message`, async ({ page }) => {
  await page.route("**/appeals.js*", async route => { await new Promise(done => setTimeout(done, 400)); await route.continue(); });
  await seed(page);
  const backup = JSON.parse(await download(page, false));
  backup.data.progress = { dtc: "denied" };
  await page.setInputFiles("#backupFile", file(Buffer.from(JSON.stringify(backup))));
  if (fails) await page.evaluate(() => { saveState = async () => false; });
  await page.click("#replaceFile");
  const message = page.locator(".backup-confirm");
  await expect(message).toBeVisible();
  const text = await message.textContent();
  await page.waitForTimeout(700);
  await expect(page.locator("#appsRoot .apps-quote").first()).toContainText("90 days");
  await expect(message).toHaveText(text);
  await expect(message).toBeFocused();
});

test("missing crypto requires a deliberate opt-out; size checked before reading", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(crypto, "subtle", { value: undefined }));
  await seed(page);
  await expect(page.locator("#saveFile")).toBeDisabled();
  await expect(page.locator("#backupRoot")).toContainText("not available");
  await page.uncheck("#protect");
  await expect(page.locator("#saveFile")).toBeEnabled();
  await page.setInputFiles("#backupFile", file(Buffer.alloc(1048577)));
  await expect(page.locator("#openError")).toContainText("too large");
});

test("partial restore lists losses before replacement and advises keeping the original", async ({ page }) => {
  await seed(page);
  const json = JSON.parse(await download(page, false));
  json.data.progress.rdsp = "old";
  json.data.progressDates.dtc = "2999-01-01";
  json.data.progressLog.dtc = [{ stage: "submitted", date: "2999-01-01" }];
  json.data.renewals.dtc = { year: 2999 };
  json.data.topicTicks.push("obsolete");
  json.data.answers.income = "obsolete";
  await page.setInputFiles("#backupFile", file(Buffer.from(JSON.stringify(json))));
  await expect(page.locator("#counts")).toContainText(/Keep this file.*application stages.*submission dates.*application history.*renewals.*guide checkmarks.*answers/);
  await page.click("#replaceFile");
  await expect(page.locator(".backup-confirm")).toHaveText("Only part of your data was saved. Keep the original file.");
  expect((await snapshot(page)).db.progressDates).toEqual({});
});

test("replacement aborts a reply and forgets the log, history, draft and live message", async ({ page }) => {
  await seed(page);
  await page.setInputFiles("#backupFile", file(await download(page, false)));
  await page.evaluate(() => {
    window.fetch = async (_, options) => {
      window.replySignal = options.signal;
      return new Promise(resolve => { window.finishReply = () => resolve(new Response('event: delta\ndata: {"text":"old"}\n\n')); });
    };
    window.reply = askSend("old question");
    document.querySelector("#askInput").value = "old draft";
  });
  await page.click("#replaceFile");
  await expect(page.locator(".backup-confirm")).toBeVisible();
  expect(await page.evaluate(async () => {
    window.finishReply();
    await window.reply;
    return [window.replySignal.aborted, askHistory, askBusy, askConsent];
  })).toEqual([true, [], false, false]);
  await expect(page.locator("#askInput")).toHaveValue("");
  await expect(page.locator("#askLive")).toBeEmpty();
  await expect(page.locator("#askLog .ask-msg")).toHaveCount(0);
});
