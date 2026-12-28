"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { TOPICS, TICK_IDS, topicById, inSeason, renderSections } = require("../public/topics.js");
const AFState = require("../public/stateManager.js");

const ROOT = path.join(__dirname, "..");
const ctx = vm.createContext({ window: {}, document: {}, console });
vm.runInContext(fs.readFileSync(path.join(ROOT, "public/data.js"), "utf8") + "\nglobalThis.ids = BENEFITS.map(b => b.id);", ctx);
const known = new Set(ctx.ids);
const KINDS = new Set(["text", "table", "steps", "checklist", "list", "links"]);
// Each topic names the official hosts it may cite.
const OFFICIAL = {
  "aish-or-adap": /^(?:www\.|manuals\.|open\.)?alberta\.ca$/,
  "tax-time": /^(?:(?:www|budget)\.)?(?:canada|quebec|revenuquebec)\.ca$/,
};

test("topics have a complete, unambiguous shape", () => {
  assert.equal(new Set(TOPICS.map(t => t.id)).size, TOPICS.length);
  for (const topic of TOPICS) {
    assert.match(topic.id, /^[a-z0-9-]+$/);
    assert.ok(topic.title && topic.lead && topic.place && /^\d{4}-\d{2}$/.test(topic.updated));
    for (const id of [...topic.related, ...topic.guideLinks]) assert.ok(known.has(id), `unknown benefit ${id}`);
    assert.equal(new Set(topic.sections.map(s => s.id)).size, topic.sections.length);
    for (const s of topic.sections) {
      assert.ok(s.heading && KINDS.has(s.kind), s.id);
      assert.ok(s.sources.length, `${s.id} has no source`);
      for (const source of s.sources) {
        const url = new URL(source.url);
        assert.equal(url.protocol, "https:");
        assert.match(url.hostname, OFFICIAL[topic.id], source.url);
        assert.ok(source.label);
      }
      if (s.kind === "table") for (const row of s.rows) assert.equal(row.cells.length, s.columns.length, row.label);
    }
  }
  assert.equal(topicById("aish-or-adap").sections.at(-1).items.length <= 5, true);
  assert.equal(topicById("nope"), null);
});

test("topic copy never promises an outcome or coaches an answer", () => {
  // Copy only: an official address can contain words the copy may not.
  const html = TOPICS.map(t => `${t.title} ${t.lead} ${renderSections(t)}`).join(" ").replace(/ href="[^"]*"/g, "");
  assert.doesNotMatch(html, /you (?:will )?qualify|you(?:'|’)ll (?:get|qualify)|you will (?:get|be approved)|guaranteed|do not (?:say|mention|tell)|(?:avoid|don(?:'|’)t) (?:saying|telling)|act now|hurry/i);
  assert.match(html, /Answer every question truthfully/);
});

test("renderSections escapes its input", () => {
  const html = renderSections({ sections: [{ id: "x", heading: "<b>", kind: "text", body: ["a \"<img>"], sources: [{ label: "<i>", url: "https://www.alberta.ca/?a=1&b=2" }] }] });
  assert.doesNotMatch(html, /<b>|<img>|<i>/);
});

test("only a known topic id is restored or saved", () => {
  const validSelections = { topicIds: ["aish-or-adap"] };
  const restore = (topicId) => AFState.restorePersistedState({ view: "topic", topicId }, { validSelections });
  assert.equal(restore("aish-or-adap").view, "topic");
  assert.equal(restore("aish-or-adap").topicId, "aish-or-adap");
  for (const bad of ["other", null, 7, "__proto__"]) {
    assert.equal(restore(bad).view, "landing");
    assert.equal(restore(bad).topicId, null);
  }
  assert.equal(AFState.buildPersistedState({ view: "topic", topicId: "aish-or-adap", validSelections }).topicId, "aish-or-adap");
  assert.equal(AFState.buildPersistedState({ view: "topic", topicId: "x", validSelections }).topicId, null);
});

// Every line of copy in a topic, as one string each.
const copy = (topic) => [topic.lead, ...topic.sections.flatMap((s) => [s.heading, ...(s.body || []),
  ...(s.items || []).map((i) => typeof i === "string" ? i : i.text),
  ...(s.rows || []).flatMap((r) => [r.label, ...r.cells]),
  ...(s.more ? [s.more.summary, ...s.more.lines] : []), ...(s.links || []).map((l) => l.text)])];
const tax = topicById("tax-time");

test("every dollar amount in the tax topic sits next to a year", () => {
  const money = copy(tax).filter((line) => line.includes("$"));
  assert.ok(money.length > 3);
  for (const line of money) assert.match(line, /20\d\d/, line);
});

test("every proposed measure is labelled, and unpublished items are not guessed", () => {
  const lines = copy(tax);
  const proposed = lines.filter((line) => /propos(?!ed top-up$)|2027 supplement|new rules for/i.test(line));
  assert.ok(proposed.length >= 2);
  for (const line of proposed) assert.ok(line === "A proposed top-up" || line.startsWith("Proposed. Not law yet."), line);
  assert.doesNotMatch(lines.join(" "), /\$7,250|June 15, 2027|\$339|\$679|AISH|ADAP|ODSP|maximum fee|fee cap/);
});

test("tax topic links only to known guides and has unique tick ids", () => {
  for (const s of tax.sections) for (const link of s.links || []) if (link.guide) assert.ok(known.has(link.guide), link.guide);
  assert.equal(new Set(TICK_IDS).size, TICK_IDS.length);
  assert.ok(TICK_IDS.length >= 8);
  assert.doesNotMatch(renderSections(tax), /<input|checkbox/);
  assert.match(renderSections(tax, { ticks: ["t4a"] }), /data-topic-tick="t4a" checked/);
});

test("the tax season runs January 1 to April 30, 2027", () => {
  assert.equal(inSeason(tax, "2026-12-31"), false);
  assert.equal(inSeason(tax, "2027-01-01"), true);
  assert.equal(inSeason(tax, "2027-04-30"), true);
  assert.equal(inSeason(tax, "2027-05-01"), false);
  assert.equal(inSeason(topicById("aish-or-adap"), "2027-02-01"), false);
});

test("only known checklist ids are saved or restored", () => {
  const validSelections = { topicTickIds: TICK_IDS };
  const dirty = ["t4a", "t4a", "nope", "__proto__", 4, null, "t5007"];
  assert.deepEqual(AFState.buildPersistedState({ topicTicks: dirty, validSelections }).topicTicks, ["t4a", "t5007"]);
  assert.deepEqual(AFState.restorePersistedState({ topicTicks: dirty }, { validSelections }).topicTicks, ["t4a", "t5007"]);
  assert.deepEqual(AFState.sanitizeLegacyState({ topicTicks: dirty }, validSelections).topicTicks, ["t4a", "t5007"]);
  for (const bad of ["t4a", { t4a: true }, 1, null]) {
    assert.deepEqual(AFState.restorePersistedState({ topicTicks: bad }, { validSelections }).topicTicks, []);
  }
  assert.deepEqual(AFState.restorePersistedState({ topicTicks: ["t4a"] }, {}).topicTicks, []);
  assert.equal("topicTicks" in AFState.buildPersistedState({ validSelections }), false);
});
