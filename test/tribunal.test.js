"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const A = require("../public/appeals.js");
const L = require("../public/letter.js");
const T = require("../public/tribunal.js");
const { t } = require("../public/i18n.js");

const ids = Object.keys(A.byId).filter(id => T.docsFor(id).length);
const build = (id, doc, fields = {}, lang = "en") => T.build(id, doc, "Test program (ABC)", fields, lang, "2026-12-30");
const filled = (id, doc) => Object.fromEntries(T.fieldsFor(id, doc).map(k => [k,
  ["decision", "received", "hearing", "helpFrom"].includes(k) ? "2026-12-02" : k === "self" ? "yes" : k === "agree" ? "none" : `value ${k}`]));

test("the link list in appeals.js matches the routes that have papers", () => {
  assert.deepEqual([...A.tribunalKeys].sort(), Object.keys(T.configs).sort());
  for (const key of ["oas", "aadl", "ssah", "devices", "on-home", "autism-review", "clbc", "at-home"]) assert.equal(T.configs[key], undefined, key);
  assert.match(A.guideHtml("odsp", "en", t), /data-tribunal="odsp"/);
  assert.doesNotMatch(A.guideHtml("ssah", "en", t), /data-tribunal/);
});

test("every offered paper builds in English and French, blank or filled", () => {
  for (const id of ids) for (const doc of T.docsFor(id)) for (const lang of ["en", "fr"]) for (const fields of [{}, filled(id, doc), { self: "no" }]) {
    const { text, missing } = build(id, doc, fields, lang);
    const where = `${id} ${doc} ${lang}`;
    assert.doesNotMatch(text, /undefined|null|false|\[object|NaN|Invalid Date|\(ABC\)/, where);
    assert.doesNotMatch(text, /[:] ?\n\n|[:] ?$/, `${where}: empty heading`);
    assert.equal(new Set(missing).size, missing.length, where);
    for (const key of missing) assert.ok(T.fieldsFor(id, doc).includes(key), `${where}: ${key}`);
    for (const key of T.fieldsFor(id, doc)) assert.doesNotMatch(key, /^sin$|health|card|insurance|^nas$/i);
  }
});

test("a paper a route does not offer is left out with a reason", () => {
  for (const id of ids) {
    const { refused } = T.notes(id, T.docsFor(id)[0]);
    for (const doc of T.DOCS) {
      if (T.docsFor(id).includes(doc)) assert.ok(!refused.some(r => r.doc === doc), `${id} ${doc}`);
      else assert.ok(refused.find(r => r.doc === doc)?.why, `${id} ${doc} has no reason`);
    }
  }
  assert.deepEqual(T.docsFor("dtc"), ["reasons", "notes"]);
  assert.ok(!T.docsFor("aish").includes("evidence"));
  assert.match(T.notes("aish", "move").refused.find(r => r.doc === "evidence").why, /cannot look at new information/);
});

test("letters carry no time limits or day counts", () => {
  for (const id of ids) for (const doc of T.docsFor(id)) for (const lang of ["en", "fr"])
    assert.doesNotMatch(build(id, doc, {}, lang).text, /\d+\s*(?:business |calendar |working )?(?:days?|months?|years?|jours?|mois|ans?)\b/i, `${id} ${doc}`);
});

test("route rules that change what someone should do", () => {
  assert.match(build("dtc", "reasons").text, /I choose the informal procedure\./);
  assert.match(build("dtc", "reasons", {}, "fr").text, /Je choisis la procédure informelle\./);
  for (const lang of ["en", "fr"]) assert.doesNotMatch(build("odsp", "reasons", {}, lang).text, /informal|informelle/);
  assert.match(T.notes("mb-eia", "evidence").first, /204-945-3003.*or the appeal is dismissed/);
  assert.match(T.notes("sk-said", "access").lines.join(" "), /does not publish how to ask/);
  assert.match(T.notes("adap", "move").lines.join(" "), /Medical Appeal Panel/);
  assert.doesNotMatch(T.notes("aish", "move").lines.join(" "), /Medical Appeal Panel/);
  assert.match(T.notes("cdb-adult", "evidence").lines[0], /3 months/);
  assert.doesNotMatch(T.notes("cpp-childrens-benefit", "evidence").lines.join(" "), /8 months/);
  for (const id of ["odsp", "qc-aide-sociale"]) assert.match(build(id, "evidence").text, /I have sent a copy to: _+/);
  assert.doesNotMatch(build("cpp-disability", "evidence").text, /sent a copy/);
  assert.match(build("cpp-disability", "reasons").text, /Social Insurance Number \(write by hand\): _+/);
  // The disability hint is for the disability benefit only.
  assert.match(fs.readFileSync(require.resolve("../public/app.js"), "utf8"), /k === "r1" && id === "cpp-disability" && doc === "reasons" \? label\("cppHint"\)/);
});

test("old drafts still load, tribunal fields survive the letter page and carry over", () => {
  const old = L.readDraft({ v: 1, fields: { name: "Alex", "cpp.reasons": "Old reason", "cpp.decision": "2026-09-01", "ssab.decision": "2026-12-01" }, lang: "fr" });
  assert.equal(old.fields.name, "Alex");
  const two = T.values("cpp-disability", "reasons", old);
  assert.equal(two.r1, "Old reason");
  // The first letter's decision is not the one the tribunal looks at.
  assert.equal(two.decision, "");
  assert.equal(T.values("mb-eia", "notes", old).decision, "2026-12-01");
  const saved = L.readDraft({ v: 1, fields: { "tribunal.cpp.r1": "", "tribunal.cpp.doc": "late", "tribunal.cpp.sin": "123", "tribunal.zzz.r1": "x", "cpp.reasons": "Old reason" } });
  assert.equal(saved.fields["tribunal.cpp.doc"], "late");
  assert.equal(saved.fields["tribunal.cpp.sin"], undefined);
  assert.equal(saved.fields["tribunal.zzz.r1"], undefined);
  assert.equal(T.values("cpp-disability", "reasons", saved).r1, "");
  for (const id of ids) for (const doc of T.docsFor(id)) for (const field of T.fieldsFor(id, doc))
    assert.ok(L.personal.includes(field) || L.tribunalFields.includes(field), `${id} ${doc} ${field} would be dropped`);
});

test("sources are https pages with a label", () => {
  for (const id of ids) {
    const sources = T.sources(id);
    assert.ok(sources.length, id);
    for (const s of sources) { assert.match(s.url, /^https:\/\//, `${id} ${s.url}`); assert.ok(s.label, id); }
  }
});
