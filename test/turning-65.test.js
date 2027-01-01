"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { topic } = require("../public/turning65.js");
const { renderSections } = require("../public/topics.js");

const ROOT = path.join(__dirname, "..");
const ctx = vm.createContext({ window: {} });
vm.runInContext(`${fs.readFileSync(path.join(ROOT, "public/data.js"), "utf8")}\nglobalThis.ids = BENEFITS.map(b => b.id);`, ctx);
const known = new Set(ctx.ids);
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const byId = Object.fromEntries(topic.sections.map(s => [s.id, s]));
const copy = s => JSON.stringify({ ...s, sources: undefined });
const all = topic.sections.map(copy).join(" ") + topic.title + topic.lead;

test("the topic has the agreed shape and every section has https sources", () => {
  assert.equal(topic.id, "turning-65");
  assert.equal(topic.place, "Canada-wide");
  assert.equal(topic.updated, "2026-12");
  assert.equal(topic.kickerKey, "topic.kickerGuide");
  assert.equal(topic.sections[0].lead, true);
  assert.equal(new Set(topic.sections.map(s => s.id)).size, topic.sections.length);
  for (const s of topic.sections) {
    assert.ok(s.heading && s.sources.length, s.id);
    for (const x of s.sources) {
      assert.ok(x.label, s.id);
      assert.equal(new URL(x.url).protocol, "https:", x.url);
    }
    for (const row of s.rows || []) assert.ok(row.label && row.lines.length && row.lines.every(Boolean), s.id);
  }
});

test("guide ids are real and the lines stay plain", () => {
  const guides = topic.sections.flatMap(s => s.links || []).filter(l => l.guide).map(l => l.guide);
  for (const id of [...guides, ...topic.related]) assert.ok(known.has(id), id);
  assert.doesNotMatch(all, /—/);
  assert.doesNotMatch(all, /you (?:will )?qualify|you are eligible|you will (?:get|be approved)|you(?:'|’)ll get|act now|hurry/i);
  assert.doesNotMatch(all, /\bundefined\b|\bnull\b|\bNaN\b/);
});

test("all ten provinces answer the same four questions", () => {
  const regions = topic.sections.filter(s => s.region);
  assert.deepEqual(regions.map(s => s.region), CODES);
  for (const s of regions) {
    assert.equal(s.rows.length, 4, s.region);
    assert.ok(s.rows.every(r => r.label), s.region);
  }
  assert.equal(byId.qc.lang, "fr");
  assert.doesNotMatch(copy(byId.qc), /\s[?!]|Ask your worker/);
  assert.match(copy(byId.qc), /La page ne le dit pas\. Demandez à votre agent/);
});

test("federal facts do not drift", () => {
  assert.match(copy(byId.stops), /retirement pension automatically.*less than the disability benefit/);
  assert.match(copy(byId.stops), /18 to 64.*up to the month you turn 65/);
  assert.match(copy(byId.when), /64th birthday.*one month after your 64th.*6 months or more.*month after you turn 65/);
  assert.match(copy(byId.starts), /0\.6%, up to 36% at age 70\. You cannot get GIS while you delay/);
  assert.match(byId.starts.status, /January to March 2027.*\$765\.55.*\$1,143\.46.*\$23,208/);
  assert.match(copy(byId.savings), /begin by the end of the year you turn 60/);
  assert.match(copy(byId.savings), /turn 59.*turn 49/);
  assert.match(copy(byId.savings), /2025 tax year.*\$105,709/);
});

test("the limits people could be hurt by are on the page, not behind an expander", () => {
  const line = (id, re) => assert.match(copy({ ...byId[id], more: undefined }), re, id);
  line("ab", /delay OAS after 65, you cannot get AISH or ADAP/);
  line("nl", /cannot delay it and stay on Income Support/);
  line("mb", /some people with disabilities may not, so do not wait/);
  line("sk", /June 2018.*changed on September 1, 2026, so ask/);
  line("ns", /apply 3 months before you turn 65.*coverage ends at 65/);
  line("nb", /60 days before you turn 65\. You must send in the form/);
  line("pe", /under 65 when you apply/);
  line("on", /first day of the month after you turn 65/);
  line("bc", /From age 64, you must apply/);
});

test("federal exceptions are visible beside the rules", () => {
  const html = renderSections(topic);
  assert.match(html, /18 to 64\. At 65 or older, you can still apply for back payments for eligible months up to the month you turn 65/);
  assert.match(copy(byId.stops), /apply up to 6 months before you turn 18, but it is not processed until you turn 18/);
  assert.match(copy(byId.starts), /usually need at least 10 years here since age 18\. A pension agreement with another country may help/);
  assert.match(html, /usually cannot get GIS while sponsored\. Exceptions apply if your sponsor has died, is in prison for more than 6 months, has been convicted of an offence against you or declares personal bankruptcy/);
  assert.match(copy(byId.starts), /The same exceptions apply to the Allowance and the Allowance for the Survivor/);
  assert.match(copy(byId.starts), /partner cannot apply for the Allowance while you delay\. Neither GIS nor the Allowance grows/);
  assert.match(copy(byId.savings), /specified disability savings plan, payments must start by the end of the calendar year after it last became one/);
  assert.match(copy(byId.savings), /retired, opted out of your pension plan’s dental coverage before December 11, 2023 and cannot opt back in/);
  assert.match(copy(byId.savings), /Other government dental benefits do not count as private coverage/);
});

test("provincial exceptions and application deadlines are visible in their rows", () => {
  const line = (id, index) => byId[id].rows[index].lines.join(" ");
  const deadline = /The listed deadline is December 31, 2026\./;
  const next = /After that date, ask when the next applications open/;
  for (const id of ["nb", "ns"]) {
    assert.match(line(id, 3), deadline);
    assert.match(line(id, 3), next);
    assert.doesNotMatch(line(id, 3), /deadline was/i);
  }
  assert.match(line("nb", 3), /both spouses get GIS and live together, only one benefit is paid/);
  assert.match(line("ns", 3), /Only one person per household can apply/);
  assert.match(line("ns", 3), /Apply online by 4 pm that day or have your mailed application postmarked by that date/);
  assert.match(line("pe", 1), /enrolled automatically at 65 if you live in PEI and have a valid PEI Health Card/);
  assert.match(line("on", 2), /cannot have other dental benefits, including ODSP dental coverage\. The Canadian Dental Care Plan is the exception/);
  assert.ok(byId.on.sources.some(source => source.url === "https://www.ontario.ca/page/dental-care-seniors"));
  assert.match(line("on", 1), /if you live in Ontario, you join automatically on the first day of the month after you turn 65.*Fill prescriptions in Ontario and bring your Ontario health card/);
  assert.match(line("mb", 0), /automatically suspended the month after you first meet the rules for OAS and GIS.*short-term help until they start/);
  assert.match(line("mb", 3), /cannot get it unless they receive only EIA health benefits/);
  assert.match(line("ab", 0), /The Allowance and the Allowance for the Survivor are not OAS pensions and do not by themselves block AISH or ADAP/);
  assert.match(line("ab", 0), /also applies if a partner you live with delays OAS after 65/);
  assert.match(line("ns", 1), /current Nova Scotia Health Card and no other drug coverage.*premium may be reduced or waived/);
});

test("the cancel advice is marked as ours and keeps the duty to report", () => {
  assert.match(byId.ask.body[0], /Our guidance/);
  assert.match(byId.ask.own, /^Our suggestion: ask before you cancel/);
  assert.match(byId.ask.own, /Still report every change you must report/);
});

test("renderSections draws it, with a known province first and open", () => {
  for (const province of [undefined, ...CODES]) {
    const html = renderSections(topic, { province });
    assert.doesNotMatch(html, /undefined|\[object/);
    for (const s of topic.sections) assert.ok(html.includes(`id="topic-${s.id}"`), s.id);
  }
  const html = renderSections(topic, { province: "NB" });
  assert.ok(html.indexOf('id="topic-nb"') < html.indexOf('id="topic-ab"'));
});

test("Alberta drug coverage is described as added automatically once age is proven", () => {
  const text = JSON.stringify(topic.sections);
  assert.match(text, /30% of each prescription, usually up to \$35\. Alberta usually adds it the month after you turn 65, if it has proof of your age/);
  assert.match(text, /Does my partner or child have health coverage through my program/);
});
