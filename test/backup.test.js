"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { build, seal, open, summary, MAX_BYTES } = require("../public/backup");
const { buildPersistedState, restorePersistedState } = require("../public/stateManager");
const made = "2026-12-28";
const pass = "glace vélo miroir abricot";
const id = "calgary-fair-entry";
const validSelections = { benefitIds: [id, "dtc"], progressStages: ["waiting"], disabilities: ["physical"], topicTickIds: ["t4a"] };
const saved = buildPersistedState({ validSelections, progress: { [id]: "waiting" }, progressDates: { [id]: "2025-11-22" },
  topicTicks: ["t4a"], answers: { income: "low", citizenPR: false, postal: "private" }, askConsent: true,
  browseQuery: "private", view: "wizard", lang: "fr", theme: "light", a11y: { spacing: true } });
const payload = build(saved);

test("portable allowlist and unprotected round trip", async () => {
  assert.deepEqual(Object.keys(payload).sort(), ["answers", "confirmedFacts", "progress", "progressDates", "progressLog", "renewals", "schemaVersion", "topicTicks", "ui"]);
  assert.deepEqual(Object.keys(payload.ui).sort(), ["a11y", "lang", "programChanges", "theme"]);
  const text = await seal(payload, made);
  assert.doesNotMatch(text, /private|askConsent|postal/);
  assert.deepEqual(await open(text), { made, data: payload });
});

test("protected files use fresh salt and IV, authenticate header and ciphertext", async () => {
  const text = await seal(payload, made, pass);
  const first = JSON.parse(text), second = JSON.parse(await seal(payload, made, pass));
  assert.ok(!text.includes(id) && !text.includes(pass));
  assert.equal(first.kdf.iterations, 600000);
  assert.notEqual(first.kdf.salt, second.kdf.salt);
  assert.notEqual(first.cipher.iv, second.cipher.iv);
  assert.notEqual(first.data, second.data);
  assert.deepEqual(await open(text, pass), { made, data: payload });
  await assert.rejects(open(text), { code: "needsPassphrase" });
  await assert.rejects(open(text, "not the right words"), { code: "wrongPassphrase" });
  const flipped = Buffer.from(first.data, "base64");
  flipped[0] ^= 1;
  for (const edit of [{ data: flipped.toString("base64") }, { made: "2026-12-27" }]) {
    await assert.rejects(open(JSON.stringify({ ...first, ...edit }), pass), { code: "wrongPassphrase" });
  }
  for (const edit of [{ kdf: { ...first.kdf, iterations: 999999999 } }, { kdf: { ...first.kdf, salt: "YWJj" } },
    { cipher: { ...first.cipher, iv: first.kdf.salt } }, { data: "!" + first.data.slice(1) }, { extra: true },
    { encrypted: 1 }, { made: "2026-02-30" }, { cipher: { ...first.cipher, extra: 1 } }]) {
    await assert.rejects(open(JSON.stringify({ ...first, ...edit })), { code: "damaged" });
  }
});

test("rejects large, foreign, future and unsafe files", async () => {
  for (const text of ["not JSON", "null", "[]", "{}", '{"format":"unknown"}']) await assert.rejects(open(text), { code: "notBackup" });
  await assert.rejects(open("é".repeat(MAX_BYTES)), { code: "tooBig" });
  const text = await seal(payload, made);
  await assert.rejects(open(JSON.stringify({ ...JSON.parse(text), version: 2 })), { code: "newer" });
  for (const fragment of ['"__proto__":{}', '"constructor":{}', '"nested":' + '['.repeat(10000) + ']'.repeat(10000)]) {
    await assert.rejects(open(text.replace('"answers":{', `"answers":{${fragment},`)), { code: "damaged" });
  }
});

test("catalogue validation drops unknown answers, stages, programs and future dates; no consent import", async () => {
  const dirty = structuredClone(payload);
  dirty.progress.old = "waiting";
  dirty.progress.dtc = "invented";
  dirty.progressDates[id] = "2999-12-25";
  dirty.answers.disabilities = ["physical", "bogus"];
  dirty.answers.bogus = "bad";
  dirty.ui.askConsent = true;
  const { data } = await open(await seal(dirty, made));
  const restored = restorePersistedState(data, { validSelections });
  assert.deepEqual(restored.progress, saved.progress);
  assert.deepEqual(restored.progressDates, {});
  assert.deepEqual(restored.answers, { ...saved.answers, disabilities: ["physical"] });
  assert.equal(restored.askConsent, false);
  assert.deepEqual(summary(build(buildPersistedState({ ...restored, validSelections })), data, validSelections.benefitIds),
    { programs: 1, answers: true, dates: 0, dropped: 1, losses: ["progress", "progressDates", "answers"] });
});

test("passphrases work across composed and decomposed French keyboards", async () => {
  assert.deepEqual(await open(await seal(payload, made, pass.normalize("NFD")), pass.normalize("NFC")), { made, data: payload });
});

test("preview compares all portable fields with the write projection", () => {
  const dirty = structuredClone(payload);
  dirty.progress.dtc = "obsolete";
  dirty.progressDates.dtc = made;
  dirty.progressLog[id] = [{ stage: "obsolete", date: made }];
  dirty.renewals[id] = { year: 2030 };
  dirty.topicTicks.push("retired");
  dirty.answers.income = "invalid";
  dirty.confirmedFacts.old = true;
  dirty.ui.theme = "obsolete";
  const project = data => build(buildPersistedState({ ...restorePersistedState(data, { validSelections }), validSelections }));
  assert.deepEqual(summary(project(payload), payload).losses, []);
  assert.deepEqual(summary(project(dirty), dirty).losses,
    ["progress", "progressDates", "progressLog", "renewals", "topicTicks", "answers", "confirmedFacts", "ui"]);
});

test("submission and history dates survive a one-day time zone difference but no more", () => {
  for (const delta of [1, 2]) {
    const d = new Date();
    d.setDate(d.getDate() + delta);
    const date = [d.getFullYear(), String(d.getMonth() + 1).padStart(2, "0"), String(d.getDate()).padStart(2, "0")].join("-");
    const state = buildPersistedState({ validSelections, progress: payload.progress, progressDates: { [id]: date },
      progressLog: { [id]: [{ stage: "waiting", date }] } });
    assert.equal(state.progressDates[id], delta === 1 ? date : undefined);
    assert.equal(state.progressLog[id]?.[0].date, delta === 1 ? date : undefined);
  }
});
