"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { APPEAL_KEYS } = require("../public/topicIndex.js");
const { byId } = require("../public/appeals.js");
const L = require("../public/letter.js");
const build = (id, fields = {}, lang = "en") => L.build(id, "Test (ABC) — alias", fields, lang, "2026-12-29");

test("every indexed program has a template and no sensitive number input", () => {
  for (const [id, key] of Object.entries(APPEAL_KEYS)) {
    const route = byId[id];
    assert.equal(route.key, key);
    assert.ok(["letter", "attach", "ask"].includes(route.kind));
    if (!route.published) assert.equal(route.kind, "ask");
    for (const field of L.fieldsFor(route)) assert.doesNotMatch(field, /sin|health|card|hand|nas|insurance/i);
    for (const lang of ["en", "fr"]) {
      const cfg = L.options(route, lang);
      const { text } = build(id, {}, lang);
      assert.doesNotMatch(text, /undefined|alias|\(ABC\)/);
      if (cfg.hand) assert.ok(text.includes(cfg.hand) && /: ________________/.test(text));
      if (route.kind === "attach") assert.ok(cfg.form && text.includes(cfg.form));
      else if (route.kind === "ask") assert.match(text, /(?:To:|Destinataire :) Test\n/);
      else assert.ok(cfg.to && text.includes(cfg.to));
    }
  }
  assert.doesNotMatch(fs.readFileSync(require.resolve("../public/letter.js"), "utf8"), /\d+\s*(?:business |calendar |working )?(?:days?|jours?)\b/i);
});

test("letter placeholders, optional fields, French dates, enclosures and literal writing", () => {
  const blank = build("dtc");
  assert.deepEqual(blank.missing, ["name", "address", "phone", "decision", "event", "reasons"]);
  assert.match(blank.text, /\[your name\][\s\S]*I object to the notice of determination dated \[date on the letter\]/);
  assert.match(blank.text, /• A copy of the decision letter/);
  const reasons = "  $& <b>é</b>\nnext & last  ";
  const fields = { name: "Alex", email: "x@example.com", decision: "2026-12-02", event: "stopped", dob: "2000-01-02", reasons, late: "yes", delay: "One reason" };
  const result = build("odsp", fields);
  assert.deepEqual(result.missing, []);
  assert.ok(result.text.includes(reasons));
  assert.match(result.text, /I am past the time limit\./);
  const fr = build("qc-rente-invalidite", fields, "fr").text;
  assert.match(fr, /Je demande une révision de la décision du 2 décembre 2026/);
  assert.match(fr, /Salutations distinguées/);
});

test("reasons pages omit letter shell and respect noLate; inquiries ask rather than file", () => {
  for (const lang of ["fr", "en"]) {
    for (const id of ["fscd", "ontario-autism-program"]) {
      const page = build(id, { late: "unsure", delay: "EXCUSE" }, lang).text;
      assert.match(page, lang === "fr" ? /^Motifs.*appel|^Motifs.*révision/ : /^Reasons for/);
      assert.doesNotMatch(page, /EXCUSE|Sincerely|Salutations|Destinataire|To:/);
    }
    const ask = build("bc-clbc", {}, lang).text;
    assert.match(ask, lang === "fr" ? /par écrit.*délai.*où envoyer/ : /in writing.*the time limit.*where to send it/);
    assert.doesNotMatch(ask, /change it|modifier/);
  }
});

test("tab drafts are bounded, validated and scoped by route, with a sticky language override", () => {
  const draft = L.readDraft({ v: 1, fields: { name: "Alex", phone: 555, stranger: "no", "dtc.reasons": "a".repeat(6000), "odsp.number": "abc" } });
  assert.equal(draft.fields["dtc.reasons"].length, 5000);
  assert.equal(draft.fields.stranger, undefined);
  assert.equal(draft.fields.phone, undefined);
  assert.equal(L.values(byId.odsp, draft).name, "Alex");
  assert.equal(L.values(byId.odsp, draft).reasons, "");
  assert.equal(L.values(byId.dtc, draft).number, "");
  assert.equal(L.language(byId.dtc, "fr", draft), "fr");
  assert.equal(L.language(byId.odsp, "fr", draft), "en");
  assert.equal(L.language(byId["qc-rente-invalidite"], "en", draft), "fr");
  assert.equal(L.language(byId.dtc, "fr", { ...draft, lang: "en" }), "en");
});

// Read by a person on 2026-12-29: the first draft said "asking for Notice of appeal of the decision".
test("every letter opens with a real sentence and asks for what the program needs", () => {
  const base = { name: "Alex", address: "12 Example Street", decision: "2026-12-10", reasons: "They used my old address.", event: "refused" };
  const body = (id, extra = {}, lang = "en") => L.build(id, "Program", { ...base, ...extra }, lang, "2026-12-29");
  for (const [id, sentence] of [["aish", "I am appealing the decision dated"], ["mb-eia", "I am appealing the decision dated"],
    ["odsp", "I am asking for an internal review of the decision dated"], ["cpp-disability", "I am asking for reconsideration of the decision dated"],
    ["ssah", "I am asking for a first level review of the decision dated"], ["dtc", "I object to the notice of determination dated"]])
    assert.ok(body(id).text.includes(sentence), id);
  for (const id of Object.keys(byId).filter(key => byId[key].kind))
    for (const lang of ["en", "fr"]) {
      const { text, missing } = body(id, {}, lang);
      assert.doesNotMatch(text, /asking for (?:Notice|appeal|review)\b|undefined|null|false/, id);
      assert.equal(new Set(missing).size, missing.length, id);
    }
  // Published lists of what a letter must hold: AISH (dates and the decision), ODSP and Nova Scotia (date of birth).
  assert.deepEqual(body("aish").missing, ["received"]);
  assert.deepEqual(body("odsp").missing, ["dob"]);
  assert.deepEqual(body("ns-income-assistance").missing, ["dob"]);
  assert.deepEqual(body("on-adp", { event: "" }).missing, ["event"]);
  assert.deepEqual(body("dtc", { self: "no" }).missing.sort(), ["person", "phone"]);
  assert.match(body("odsp", { self: "no", person: "Sam", dob: "2000-01-02" }).text, /Date of birth of Sam: January 2, 2000/);
  assert.match(body("bc-clbc", { received: "2026-12-14" }).text, /I got it on December 14, 2026\.[\s\S]*Please tell me in writing/);
});

test("the letter link sits inside the guide's denied section", () => {
  const { t } = require("../public/i18n.js");
  const html = require("../public/appeals.js").guideHtml("odsp", "en", t);
  assert.match(html, /^<section[^>]*appeal-guide[\s\S]*data-letter="odsp"[\s\S]*<\/section>$/);
});
