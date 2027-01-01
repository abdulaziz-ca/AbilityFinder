/* Local file format. Only the persisted-state allowlist may feed build(), and
   callers must pass open().data through restorePersistedState before use. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./dbManager.js").display);
  else root.AbilityFinderBackup = factory(root.AbilityFinderDisplay);
})(typeof globalThis !== "undefined" ? globalThis : this, function (display) {
  "use strict";
  const MAX_BYTES = 1024 * 1024;
  const iterations = 600000;
  const bytes = text => new TextEncoder().encode(text);
  const plain = value => value !== null && typeof value === "object" && !Array.isArray(value);
  const exact = (obj, keys) => plain(obj) && Object.keys(obj).length === keys.length &&
    keys.every(key => Object.prototype.hasOwnProperty.call(obj, key));
  function fail(code = "damaged") { throw Object.assign(new Error(code), { code }); }

  function build(saved) {
    const { schemaVersion, answers, confirmedFacts, progress, progressDates, progressLog, renewals, topicTicks = [] } = saved;
    const { a11y, lang, theme, programChanges } = saved.ui;
    return { schemaVersion, answers, confirmedFacts, progress, progressDates, progressLog, renewals, topicTicks,
      ui: { a11y, lang, theme, programChanges } };
  }

  function checkTree(value, depth = 0) {
    if (!value || typeof value !== "object") return;
    if (depth > 16) fail();
    for (const key of Object.keys(value)) {
      if (key === "__proto__" || key === "constructor" || key === "prototype") fail();
      checkTree(value[key], depth + 1);
    }
  }
  function parse(text, code) {
    let obj;
    try { obj = JSON.parse(text); } catch { fail(code); }
    if (!plain(obj)) fail(code);
    checkTree(obj);
    return obj;
  }
  function encode(buffer) {
    let str = "";
    for (const byte of new Uint8Array(buffer)) str += String.fromCharCode(byte);
    return btoa(str);
  }
  function decode(text, length) {
    if (typeof text !== "string" || text.length % 4 || /[^A-Za-z0-9+/=]/.test(text)) fail();
    let str;
    try { str = atob(text); } catch { fail(); }
    if (btoa(str) !== text || (length ? str.length !== length : str.length <= 16)) fail();
    return Uint8Array.from(str, c => c.charCodeAt(0));
  }
  // Reconstruct in a fixed order, independent of JSON whitespace/key order.
  function header(made, salt, iv) {
    return { format: "af-backup", version: 1, made, encrypted: !!salt,
      ...(salt ? { kdf: { name: "PBKDF2", hash: "SHA-256", iterations, salt }, cipher: { name: "AES-GCM", iv } } : {}) };
  }
  async function parameters(meta, passphrase) {
    if (!globalThis.crypto?.subtle) fail("unavailable");
    const base = await crypto.subtle.importKey("raw", bytes(passphrase.normalize("NFC")), "PBKDF2", false, ["deriveKey"]);
    const key = await crypto.subtle.deriveKey({ ...meta.kdf, salt: decode(meta.kdf.salt, 16) }, base,
      { name: "AES-GCM", length: 256 }, false, ["encrypt", "decrypt"]);
    return [{ name: "AES-GCM", iv: decode(meta.cipher.iv, 12), additionalData: bytes(JSON.stringify(meta)) }, key];
  }
  async function seal(payload, made, passphrase = null) {
    let meta = header(made);
    let data = payload;
    if (passphrase !== null) {
      if (!passphrase) fail("needsPassphrase");
      if (!globalThis.crypto?.subtle) fail("unavailable");
      const random = n => encode(crypto.getRandomValues(new Uint8Array(n)));
      meta = header(made, random(16), random(12));
      data = encode(await crypto.subtle.encrypt(...await parameters(meta, passphrase), bytes(JSON.stringify(payload))));
    }
    const text = JSON.stringify({ ...meta, data });
    if (bytes(text).length > MAX_BYTES) fail("tooBig");
    return text;
  }
  async function open(text, passphrase) {
    if (typeof text !== "string") fail("notBackup");
    if (text.length > MAX_BYTES || bytes(text).length > MAX_BYTES) fail("tooBig");
    const file = parse(text, "notBackup");
    if (file.format !== "af-backup" || !Number.isInteger(file.version)) fail("notBackup");
    if (file.version > 1) fail("newer");
    const { encrypted, made, kdf, cipher } = file;
    if (file.version !== 1 || typeof encrypted !== "boolean" || typeof made !== "string" ||
        !/^\d{4}-\d{2}-\d{2}$/.test(made) || !Number.isFinite(Date.parse(made)) || new Date(made).toISOString().slice(0, 10) !== made ||
        !exact(file, ["format", "version", "made", "encrypted", "data", ...(encrypted ? ["kdf", "cipher"] : [])])) fail();
    let data = file.data;
    if (encrypted) {
      if (!exact(kdf, ["name", "hash", "iterations", "salt"]) || kdf.name !== "PBKDF2" || kdf.hash !== "SHA-256" ||
          kdf.iterations !== iterations || !exact(cipher, ["name", "iv"]) || cipher.name !== "AES-GCM") fail();
      decode(kdf.salt, 16);
      decode(cipher.iv, 12);
      const ciphertext = decode(data);
      if (!globalThis.crypto?.subtle) fail("unavailable");
      if (!passphrase) fail("needsPassphrase");
      const params = await parameters(header(made, kdf.salt, cipher.iv), passphrase);
      let clear;
      try { clear = await crypto.subtle.decrypt(...params, ciphertext); } catch { fail("wrongPassphrase"); }
      try { data = parse(new TextDecoder("utf-8", { fatal: true }).decode(clear)); } catch { fail(); }
    }
    if (!plain(data) || data.schemaVersion !== 2 || !Array.isArray(data.topicTicks) ||
        ![data.answers, data.confirmedFacts, data.progress, data.progressDates, data.progressLog, data.renewals, data.ui, data.ui.a11y].every(plain)) fail();
    // Project again on input: even a handwritten file cannot grant consent.
    return { made, data: build(data) };
  }
  /* One answer list as the questionnaire would have made it: each choice once, and "none" or
     "not sure" only when nothing else is chosen. Of two such choices alone, the last
     listed ("not sure") stays, since it rules nothing out. exclusive: { key: [values] } */
  function tidyAnswers(answers, exclusive) {
    const tidy = { ...answers };
    let changed = false;
    for (const [key, alone] of Object.entries(exclusive)) {
      if (!Array.isArray(answers[key])) continue;
      let list = [...new Set(answers[key])];
      const real = list.filter(value => !alone.includes(value));
      if (real.length) list = real;
      else if (list.length > 1) list = [[...alone].reverse().find(value => list.includes(value))];
      if (list.length !== answers[key].length) changed = true;
      tidy[key] = list;
    }
    return { answers: tidy, changed };
  }
  // Defaults added by the current app are harmless. Every value in the file
  // must survive, including ordered log entries and individual answer choices.
  function kept(before, after) {
    if (Array.isArray(before)) return Array.isArray(after) && before.length === after.length &&
      before.every((value, i) => kept(value, after[i]));
    if (plain(before)) return plain(after) && Object.keys(before).every(key => kept(before[key], after[key]));
    return before === after;
  }
  function summary(restored, original, knownIds) {
    const known = new Set(knownIds || Object.keys(restored.progress));
    // A blank derived age group can be filled from the band without losing an answer.
    const answers = { ...original.answers };
    if (answers.ageGroup === null) delete answers.ageGroup;
    // Compare migrated settings, but keep unknown values so real losses still show.
    const ui = { ...original.ui, a11y: display.migrateA11y(original.ui.a11y) };
    const before = { ...original, answers, ui };
    const fields = ["progress", "progressDates", "progressLog", "renewals", "topicTicks", "answers", "confirmedFacts", "ui"];
    return {
      programs: Object.keys(restored.progress).length,
      answers: Object.values(restored.answers).some(v => Array.isArray(v) ? v.length : v != null) || Object.keys(restored.confirmedFacts).length > 0,
      dates: Object.keys(restored.progressDates).length + Object.values(restored.renewals).filter(v => v.date || v.year).length,
      dropped: Object.keys(original.progress).filter(id => !known.has(id)).length,
      losses: fields.filter(key => !kept(before[key], restored[key])),
    };
  }
  return Object.freeze({ MAX_BYTES, build, seal, open, summary, tidyAnswers });
});
