"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { topic } = require("../public/afterDtc.js");
const { renderSections, topicById } = require("../public/topics.js");

const file = name => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const ctx = vm.createContext({ window: {} });
vm.runInContext(`${file("public/data.js")}\nglobalThis.ids = BENEFITS.map(b => b.id);`, ctx);
const known = new Set(ctx.ids);
const section = id => topic.sections.find(s => s.id === id);
const words = value => JSON.stringify(value);
const row = (id, label) => words(section(id).rows.find(r => r.label.startsWith(label)));
const allLinks = topic.sections.flatMap(s => [...(s.links || []), ...(s.more?.links || [])]);

test("the page has the shape the topic renderer expects", () => {
  assert.equal(topic.id, "after-dtc");
  assert.equal(topic.place, "Canada-wide");
  assert.equal(topic.updated, "2026-12");
  assert.equal(topic.kickerKey, "topic.kickerGuide");
  assert.ok(topic.sections.length >= 5 && topic.sections.length <= 9);
  assert.equal(topic.sections[0].lead, true);
  assert.equal(new Set(topic.sections.map(s => s.id)).size, topic.sections.length);
  for (const s of topic.sections) {
    assert.ok(s.heading && s.kind, s.id);
    assert.ok(!s.tick, `${s.id} must not save ticks`);
    if (s.kind === "table") for (const r of s.rows) assert.equal(r.cells.length, s.columns.length, r.label);
  }
});

test("every section has official https sources", () => {
  for (const s of topic.sections) {
    assert.ok(s.sources.length, s.id);
    for (const x of s.sources) { assert.ok(x.label); assert.match(x.url, /^https:\/\//); }
  }
  for (const x of allLinks.filter(l => l.url)) assert.match(x.url, /^(https:\/\/|tel:\d+$)/);
});

test("guide and topic links exist", () => {
  for (const id of [...topic.related, ...allLinks.filter(l => l.guide).map(l => l.guide)]) assert.ok(known.has(id), id);
  for (const l of allLinks.filter(x => x.topic)) assert.ok(topicById(l.topic), l.topic);
});

test("wording rules", () => {
  const text = words(topic);
  assert.doesNotMatch(text, /—/);
  assert.doesNotMatch(text, /you qualify|you are eligible|you will get|hurry|act now|don’t miss/i);
});

test("the page renders on both the app and static paths", () => {
  for (const opts of [{}, { province: "QC", lang: "fr", contentAttrs: ' lang="en"' }]) {
    const html = renderSections(topic, opts);
    assert.doesNotMatch(html, /undefined|\[object Object\]/);
    for (const s of topic.sections) assert.ok(html.includes(`id="topic-${s.id}"`), s.id);
  }
  assert.match(renderSections(topic), /id="topic-h-quebec" lang="fr"/);
});

test("no visible list hides lines behind a second Show more", () => {
  for (const s of topic.sections.filter(x => x.kind === "list")) assert.ok(s.items.length <= 7, s.id);
});

test("approval is not a payment, and only some past returns are automatic", () => {
  assert.match(words(section("short")), /does not send you money by itself/);
  const past = words(section("past-years"));
  assert.match(past, /up to 10 past years/);
  assert.match(past, /only if the box/);
  assert.match(past, /Not automatic: a supporting family member/);
  assert.match(past, /no refund if you ask more than 10 calendar years after the end of the tax year/);
  assert.match(past, /December 31, 2026 is the last day to ask for a 2016 refund/);
  assert.match(past, /From January 1, 2027, the oldest tax year within the limit is 2017/);
  assert.match(past, /before 2021/);
  assert.match(past, /2 weeks online and 19 weeks by mail.*31 weeks/);
});

test("transfer lines and benefit routes", () => {
  assert.match(row("transfer", "You"), /31600/);
  assert.match(row("transfer", "Spouse"), /32600.*90 days/);
  assert.match(row("transfer", "Parent"), /31800/);
  assert.match(row("opens", "Canada Disability"), /18 to 64.*Yes.*24 months before Service Canada gets your application, never before June 2025/);
  const cdb = section("opens").rows.find(r => r.label === "Canada Disability Benefit");
  assert.match(cdb.cells[0], /18 to 64\. At 65 or older, you can still apply for back payments for eligible months up to the month you turned 65/);
  assert.match(cdb.cells[1], /apply up to 6 months before you turn 18, but it is not processed until you turn 18/);
  assert.match(row("opens", "Registered"), /turn 59.*turn 49/);
  assert.match(row("opens", "Child"), /No, if you already get/);
  assert.match(section("opens").after, /current benefit year and the two before it.*write to your tax centre/);
});

test("DTC renewal and transfers keep the exceptions", () => {
  assert.match(section("notice").items.join(" "), /apply again by then, or earlier if the CRA asks/);
  assert.match(section("transfer").after, /line 32600 or another non-refundable tax credit.*A claim for medical expenses alone does not block the transfer/);
});

test("assistance rows keep their limits", () => {
  assert.match(row("money", "Alberta"), /12 months.*may count/);
  assert.match(row("money", "B.C."), /Hardship assistance is different/);
  assert.match(row("money", "Ontario Works"), /counted as an asset.*ODSP, so ask/);
  assert.match(row("money", "Prince"), /\$5,000/);
  assert.match(row("money", "Everywhere"), /Manitoba, New Brunswick or Quebec.*Ask your worker/);
});

test("fee ruling and objection deadline are visible", () => {
  const items = section("help").items.join(" ");
  assert.match(items, /no federal limit in force/);
  assert.match(items, /December 7, 2026, the B\.C\. Supreme Court/);
  assert.match(items, /90 days from the date on the notice/);
  assert.ok(section("help").links.some(l => l.topic === "appeals"));
});

test("a parent hears about the child supplement, and SAID and N.L. refunds are described", () => {
  assert.match(JSON.stringify(section("transfer")), /under 18 at the end of the year\? There is an extra supplement.*31800/);
  const text = JSON.stringify(topic.sections);
  assert.match(text, /Saskatchewan: SAID.*exempt or partly exempt income.*\$2,000/);
  assert.match(text, /tax years from 2010 on\. Savings that come from it are not counted as an asset/);
});
