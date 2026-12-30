"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const INDEX = require("../public/topicIndex.js");
const { TOPICS, TICK_IDS, topicById, renderSections } = require("../public/topics.js");

const ROOT = path.join(__dirname, "..");
const ctx = vm.createContext({ window: {}, document: {}, console });
vm.runInContext(fs.readFileSync(path.join(ROOT, "public/data.js"), "utf8") + "\nglobalThis.all = BENEFITS;", ctx);
const benefits = new Map(ctx.all.map(b => [b.id, b]));
const page = topicById("documents");
const SECTIONS = ["tax-notice", "address", "photo-id", "sin", "birth-certificate", "status-papers",
  "health-card", "medical-form", "bank-details", "dtc-proof", "helper-consent"];
const PROVINCES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];

test("the boot index and the topic pages cannot drift", () => {
  assert.deepEqual(INDEX.IDS, TOPICS.map(t => t.id));
  assert.deepEqual(INDEX.TICK_IDS, TICK_IDS);
  for (const topic of TOPICS) assert.deepEqual(topic.guideLinks, INDEX.META[topic.id].guideLinks);
});

test("every mapped record exists and has a documents list, and every type is real", () => {
  assert.deepEqual(Object.keys(INDEX.DOC_IDS).sort(), Object.keys(INDEX.DOC_TYPES).sort());
  for (const [type, list] of Object.entries(INDEX.DOC_IDS)) {
    const ids = list.split(" ");
    assert.equal(new Set(ids).size, ids.length, type);
    for (const id of ids) assert.ok(benefits.get(id)?.detail?.documents?.length, `${type}: ${id}`);
  }
});

test("the mapping is the report's section (b)", () => {
  const report = fs.readFileSync(path.join(ROOT, "research/2026-12-documents/DOCUMENTS.md"), "utf8");
  const section = report.slice(report.indexOf("## (b)"), report.indexOf("## Blocked"));
  const lists = [...section.matchAll(/^- Records: (.*)$/gm)].map(m => m[1].split(",").map(s => s.trim()).join(" "));
  const consent = lists.pop(); // no section answers consent to check income
  assert.equal(consent.split(" ").length, 17);
  assert.deepEqual(Object.values(INDEX.DOC_IDS).sort(), lists.sort());
});

test("a record that names a notice of assessment, singular or plural, links to it", () => {
  const noa = new Set(INDEX.DOC_IDS.noa.split(" "));
  const missed = ctx.all.filter(b => (b.detail.documents || []).some(d => /notices? of assessment/i.test(d)) && !noa.has(b.id));
  assert.deepEqual(Array.from(missed, b => b.id), []);
});

test("every type has a section with an official source read for the report", () => {
  assert.deepEqual(page.sections.map(s => s.id), SECTIONS);
  for (const info of Object.values(INDEX.DOC_TYPES)) assert.ok(SECTIONS.includes(info.section), info.section);
  const report = fs.readFileSync(path.join(ROOT, "research/2026-12-documents/DOCUMENTS.md"), "utf8");
  const read = new Set([...report.slice(report.indexOf("## Sources")).matchAll(/https:\S+/g)].map(m => m[0].split("?redirect")[0]));
  for (const s of page.sections) {
    assert.ok(s.sources.length && s.what && s.get.length && s.without.length, s.id);
    for (const source of s.sources) assert.ok(read.has(source.url), `${s.id} ${source.url}`);
  }
});

test("province blocks cover all ten and put the known province first", () => {
  const withProvinces = page.sections.filter(s => s.provinces);
  assert.deepEqual(withProvinces.map(s => s.id), ["photo-id", "birth-certificate", "health-card", "medical-form"]);
  for (const s of withProvinces) assert.deepEqual(s.provinces.map(p => p.region), PROVINCES, s.id);
  const html = renderSections(page, { province: "BC" });
  assert.equal((html.match(/topic-prov-own" open><summary>British Columbia/g) || []).length, 4);
  assert.equal((html.match(/<summary>Other provinces/g) || []).length, 4);
  assert.doesNotMatch(renderSections(page), /topic-prov-own/);
});

test("the page leaves out what the report says not to publish, and promises nothing", () => {
  const text = renderSections(page).replace(/ href="[^"]*"/g, "");
  assert.doesNotMatch(text, /Voluntary ID|833-354-2300|without a job|without a deposit|will be accepted|will accept|CareCard/i);
  assert.match(text, /We could not read the official page about a photo card/);
  assert.match(text, /Confirm the fee/);
  assert.doesNotMatch(text, /line (150|236|260)\b/i);
});

test("guide help lists each section once, in UI language, and only links", () => {
  const html = INDEX.docHelpHtml("ssah", { lang: "fr" });
  assert.match(html, /<summary><h3 class="k-more-t">Aide pour obtenir ces documents<\/h3><\/summary>/);
  const hrefs = [...html.matchAll(/href="([^"]+)"/g)].map(m => m[1]);
  assert.ok(hrefs.length >= 5);
  assert.equal(new Set(hrefs).size, hrefs.length);
  assert.doesNotMatch(html, /<p[ >]|\$/);
  assert.equal(INDEX.docHelpHtml("not-a-record"), "");
  assert.deepEqual(INDEX.docTypesFor("waterloo-homemaking-support"), []);
  assert.match(INDEX.docHelpHtml("odsp"), /#topic-tax-notice"(?:(?!<\/a>)[\s\S])*>Notice of assessment \(one option\)</);
});
