"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { topic, provinces } = require("../public/practitioners.js");
const { renderSections } = require("../public/topics.js");

const ROOT = path.join(__dirname, "..");
const ctx = vm.createContext({ window: {}, document: {}, console });
vm.runInContext(fs.readFileSync(path.join(ROOT, "public/data.js"), "utf8") + "\nglobalThis.ids = BENEFITS.map(b => b.id);", ctx);
const known = new Set(ctx.ids);
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const section = id => topic.sections.find(s => s.id === id);
const html = (only, opts) => renderSections(only ? { sections: [section(only)] } : topic, opts).replace(/ href="[^"]*"/g, "");
const words = (...args) => html(...args).replace(/<[^>]+>/g, " ").replace(/&quot;/g, "\"").replace(/\s+/g, " ");

test("the topic has the expected shape", () => {
  assert.equal(topic.id, "find-practitioner");
  assert.equal(topic.place, "Canada-wide");
  assert.equal(topic.updated, "2026-12");
  assert.equal(topic.kickerKey, "topic.kickerGuide");
  assert.equal(topic.sections[0].lead, true);
  assert.equal(new Set(topic.sections.map(s => s.id)).size, topic.sections.length);
  assert.ok(topic.sections.filter(s => !s.region).length <= 9);
  for (const id of topic.related) assert.ok(known.has(id), id);
  for (const s of topic.sections) {
    if (s.kind === "table") for (const r of s.rows) assert.equal(r.cells.length, s.columns.length, r.label);
    // A longer list would hide some of its lines behind an expander.
    if (s.items) assert.ok(s.items.length <= 7, s.id);
    for (const link of s.links || []) if (link.guide) assert.ok(known.has(link.guide), link.guide);
  }
});

test("every section cites https sources, and no link is a map search", () => {
  for (const s of topic.sections) {
    assert.ok(s.sources.length, `${s.id} has no source`);
    for (const x of [...s.sources.map(y => ({ text: y.label, url: y.url })), ...(s.links || [])]) {
      if (!x.url) continue;
      assert.match(x.url, /^(?:https:\/\/|tel:\d+$)/, x.url);
      assert.doesNotMatch(x.url, /google|bing|\/maps/i);
      assert.ok(x.text);
    }
  }
});

test("all ten provinces are covered, and Quebec is in French", () => {
  assert.deepEqual(provinces.map(p => p.region), CODES);
  for (const p of provinces) assert.ok(p.regionName.en && p.regionName.fr, p.region);
  assert.deepEqual(provinces.filter(p => p.lang).map(p => p.region), ["QC"]);
  const qc = JSON.stringify(section("qc").rows);
  assert.doesNotMatch(qc, / [?!]|\b(?:the|your|with)\b/);
  for (const code of CODES) assert.match(renderSections(topic, { province: code }), new RegExp(`id="topic-${code.toLowerCase()}"`));
});

test("copy keeps the house rules", () => {
  const all = words();
  assert.doesNotMatch(JSON.stringify(topic), /—/);
  assert.doesNotMatch(all, /you (?:will )?qualify|you are eligible|you(?:'|’)ll|you will get|guaranteed|hurry|act now|\bundefined\b|\bnull\b/i);
  assert.match(all, /not official wording/);
  assert.match(all, /The program decides who it accepts/);
});

test("who can sign matches the official lists", () => {
  const rows = Object.fromEntries(section("who").rows.map(r => [r.label, r.cells[0]]));
  const dtc = rows["Disability Tax Credit (T2201)"];
  for (const part of [/Doctor or nurse practitioner: any impairment/, /Optometrist: vision/, /Audiologist: hearing/, /Occupational therapist: walking, feeding, dressing/, /Physiotherapist: walking\./, /Psychologist: mental functions/, /Speech-language pathologist: speaking/]) assert.match(dtc, part);
  assert.match(rows["Alberta: AISH and ADAP medical report"], /^Doctor or nurse practitioner\.$/);
  assert.match(rows["Ontario: ODSP, both parts"], /optometrist.*registered nurse/);
  assert.doesNotMatch(rows["Ontario: ODSP, both parts"], /social worker|chiropractor/);
  assert.match(rows["B.C.: disability designation, medical report"], /^Doctor or nurse practitioner\.$/);
  assert.match(rows["Saskatchewan: SAID medical report (1092)"], /does not list which ones/);
  assert.match(words("qc"), /psychologue, travailleur social ou thérapeute conjugal et familial/);
  assert.match(words("qc"), /inscrit à l’ordre de sa province et détient un numéro de permis d’exercice/);
  assert.match(rows["Manitoba: Employment and Income Assistance, disability report"], /If neither can fill it in, the regional Medical Officer of Health may do it\. For a mental health disability, a psychologist may fill it in or provide an existing report instead/);
  assert.match(rows["Ontario: accessible parking permit"], /nurse practitioner in the extended class.*member of the College of Chiropodists/);
});

test("fees carry their date and their limits", () => {
  const cost = words("cost");
  assert.match(cost, /up to \$175 \(December 2026\)\. You pay anything above that/);
  assert.match(cost, /\$103\.55 for both parts \(December 2026\)/);
  assert.match(cost, /up to \$45 .*December 2026/);
  assert.match(cost, /up to \$50 .*December 2026/);
  assert.match(cost, /financial hardship/);
  assert.match(cost, /does not pay for extra assessments, existing reports or therapy/);
  assert.match(cost, /\$82\.85 for the Health Status Report or \$20\.70 for the Activities of Daily Living form/);
  assert.match(cost, /reasonably reflect professional and administrative costs and your ability to pay/);
});

test("DTC fee advice explains the conditional Canada Disability Benefit supplement", () => {
  const cost = words("cost");
  assert.match(cost, /Some people who get the Canada Disability Benefit, or were paid it before September 2026/);
  assert.match(cost, /receive a one-time \$150 automatically\. It is for the tax credit certificate that made them eligible/);
  assert.match(cost, /not paid up front, or just for having the credit/);
  assert.ok(section("cost").sources.some(s => s.url === "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/amount.html#supplemental-payment"));
});

test("lists and limits that must not drift", () => {
  assert.match(words("nb"), /no longer sign up with NB Health Link/);
  assert.match(words("mb"), /1-866-690-8260/);
  assert.match(words("nl"), /1-833-913-4679/);
  assert.match(words("ns"), /within 4 months/);
  assert.match(words("on"), /register again by phone/);
  // Pages we could not read are named as such.
  for (const id of ["sk", "pe"]) assert.match(words(id), /could not read/);
  assert.match(words("qc"), /pas pu lire/);
  assert.match(words("registers"), /does not say who is taking new patients/);
  assert.match(words("ns"), /within 4 months of registering/);
  assert.match(words("no-one"), /within 30 business days of the request\. Sometimes they must act sooner\. They cannot make advance payment a condition of providing the report/);
  assert.match(words("no-one"), /90 days to return the package/);
  assert.match(words("short"), /Do not wait for the medical report/);
});

test("the territories are not a dead end, and a registered nurse is not offered for the tax credit", () => {
  const text = JSON.stringify(topic.sections.find((s) => s.id === "territories"));
  assert.match(text, /Yukon, Northwest Territories and Nunavut.*local health centre.*doctor or nurse practitioner.*registered nurse is not on the CRA’s list/);
});
