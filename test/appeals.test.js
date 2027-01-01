"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (...parts) => fs.readFileSync(path.join(ROOT, ...parts), "utf8");
const { routes, byId, topic, stepsHtml, guideBody } = require("../public/appeals.js");
const { APPEAL_KEYS } = require("../public/topicIndex.js");
const { TOPICS, renderSections } = require("../public/topics.js");
const { t } = require("../public/i18n.js");

const ctx = vm.createContext({ window: {} });
vm.runInContext(`${read("public/data.js")}\nglobalThis.records = BENEFITS; globalThis.meta = BENEFIT_META; globalThis.extra = BENEFIT_EXTRA;`, ctx);
const records = new Map(ctx.records.map(b => [b.id, b]));
const published = routes.filter(r => r.published);
const steps = r => [r.first, r.next].filter(Boolean);

test("every route has a unique key, a known region and dated official sources", () => {
  assert.equal(new Set(routes.map(r => r.key)).size, routes.length);
  for (const r of routes) {
    assert.match(r.region, /^(FED|AB|BC|SK|MB|ON|QC|NB|NS|PE|NL|YT|NT|NU)$/, r.key);
    assert.ok(r.name && r.sources.length, r.key);
    for (const s of r.sources) {
      assert.match(s.url, /^https:\/\//, `${r.key} ${s.id}`);
      assert.ok(s.label, `${r.key} ${s.id}`);
      assert.equal(s.verified, /^(launch|yt|nt|nu)-/.test(s.id) ? "2027-01" : "2026-12");
    }
    assert.equal(r.published, !!r.first, r.key);
    if (!r.published) assert.equal(r.next, null, r.key);
  }
});

test("every covered id exists, belongs to one route and matches the route's province", () => {
  const all = routes.flatMap(r => r.ids);
  assert.equal(new Set(all).size, all.length);
  const names = { AB: "Alberta", BC: "British Columbia", SK: "Saskatchewan", MB: "Manitoba", ON: "Ontario", QC: "Quebec", NB: "New Brunswick", NS: "Nova Scotia", PE: "Prince Edward Island", NL: "Newfoundland and Labrador", YT: "Yukon", NT: "Northwest Territories", NU: "Nunavut", FED: "Federal" };
  const alberta = new Set(["aish", "adap", "aadl", "pdd", "fscd", "adult-health-benefit", "child-health-benefit"]);
  const ontario = new Set(["odsp", "ssah", "on-adp", "ontario-autism-program", "acsd"]);
  for (const r of routes) for (const id of r.ids) {
    assert.ok(records.has(id), `${r.key}: ${id}`);
    const level = records.get(id).level;
    const expected = names[r.region];
    assert.ok(level === expected || r.region === "AB" && alberta.has(id) || r.region === "ON" && ontario.has(id), `${id} is ${level}, route is ${expected}`);
  }
});

test("the small id index used at start-up matches the route data", () => {
  assert.deepEqual(APPEAL_KEYS, Object.fromEntries(Object.entries(byId).map(([id, r]) => [id, r.key])));
});

test("every step has what, how, a source in its route and a deadline that says what it counts from", () => {
  for (const r of published) for (const s of steps(r)) {
    assert.ok(s.what && s.how && s.deadline, r.key);
    assert.ok(r.sources.some(x => x.id === s.source), `${r.key}: ${s.source}`);
    if (/^Not published/.test(s.deadline)) continue;
    assert.match(s.deadline, /\bfrom\b|\bafter\b|of notice|before it ends|à partir|à compter/i, `${r.key}: ${s.deadline}`);
  }
});

// A sentence about challenging a decision that also carries a time limit.
const CHALLENGE = /\bappeal|reconsider|objection|internal review|\brévision\b|contester/i;
const LIMIT = /\d+[\s-]*(?:business |calendar |clear )?(?:days?|months?|jours|mois)\b/i;
const strings = value => typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

test("covered guide records carry no deadline of their own, so appeals.js is the one source", () => {
  for (const id of Object.keys(byId)) {
    const text = strings([records.get(id), ctx.meta[id], ctx.extra[id]]).flatMap(s => s.split(/(?<=[.!?])\s+/));
    assert.deepEqual(text.filter(s => CHALLENGE.test(s) && LIMIT.test(s)), [], id);
    assert.equal(ctx.extra[id]?.appeal, undefined, id);
  }
});

test("the AISH or ADAP page gives no time limit that the Alberta entry does not", () => {
  const section = TOPICS.find(x => x.id === "aish-or-adap").sections.find(s => s.id === "disagree");
  const limits = text => new Set(text.match(new RegExp(LIMIT.source, "gi")));
  const route = limits(JSON.stringify(byId.aish));
  const page = limits(JSON.stringify(section));
  assert.ok(page.size);
  for (const limit of page) assert.ok(route.has(limit), limit);
});

test("the static appeals page and covered guides show the same text as the app", () => {
  const page = read("public/guides/appeals.html");
  for (const r of routes) assert.ok(page.includes(`id="topic-${r.key}"`), r.key);
  for (const r of published) assert.ok(page.includes(stepsHtml(r)), r.key);
  for (const [id, r] of Object.entries(byId)) {
    const file = path.join(ROOT, "public/guides", `${id}.html`);
    if (!fs.existsSync(file)) continue;
    // On a French page each link into the app also carries lang=fr (test/behave-links.test.js).
    const html = fs.readFileSync(file, "utf8").replaceAll("&amp;lang=fr", "");
    assert.ok(html.includes(guideBody(id, records.get(id).lang === "fr" ? "fr" : "en", t)), `${id} (${r.key})`);
  }
});

test("unpublished routes use the fixed sentence and borrow no other program's steps", () => {
  for (const r of routes.filter(x => !x.published)) {
    const html = stepsHtml(r);
    assert.doesNotMatch(html, /appeal-steps|<strong>/, r.key);
    assert.match(html, r.region === "QC" ? /Les pages consultées ne donnent pas les étapes d’appel/ : /No appeal steps published on the pages we read\. Ask how to challenge the decision, and by when, using the contact on your letter\./);
  }
});

test("the page opens with our guidance, the checklist and the words, then federal programs for everyone", () => {
  const html = renderSections({ ...topic }, { province: "NS" });
  const order = ["topic-start", "topic-request", "topic-words", "topic-fed", "topic-ns", "topic-ab"].map(id => html.indexOf(`id="${id}"`));
  assert.ok(order.every((at, i) => at >= 0 && (!i || at > order[i - 1])), order.join());
  assert.doesNotMatch(html.slice(order[3], order[4]), /topic-region-body/);
});

// Corrected 2026-12-29 after a second review against the saved official pages.
test("steps keep the conditions that change what someone should do", () => {
  const html = key => stepsHtml(routes.find(r => r.key === key));
  for (const key of ["cpp", "cdb", "oas"]) {
    assert.match(html(key), /tribunal must receive it within 90 days/, key);
    assert.match(html(key), /Saturday, it must arrive by then.*Sunday or holiday, it must arrive by the next business day/, key);
  }
  assert.match(byId.aish.first.what, /new evidence first.*then appeal/i);
  assert.match(JSON.stringify(topic.advice.items), /AISH, ADAP and Alberta Income Support.*before you appeal/);
  assert.match(byId.aadl.first.what, /20 business days/);
  assert.match(routes.find(r => r.key === "aadl-quantity").first.deadline, /20 business days from the program manager/);
  assert.match(byId["nl-income-support"].late, /from when you were told/);
  assert.match(byId["on-ontario-works"].help.join(" "), /after 5 p\.m\./);
  assert.match(byId["qc-solidarite-sociale"].payments, /10 jours ouvrables, elle est rétablie/);
});

test("the closed row shows the deadline, the cutoff and the limits", () => {
  const A = require("../public/appeals.js");
  const hint = key => A.deadlineHint(A.routes.find(r => r.key === key));
  for (const r of A.routes.filter(x => x.published)) assert.ok(A.deadlineHint(r), r.key);
  assert.match(hint("odsp"), /30 days.*after 5 p\.m\..*1 year after review/);
  for (const r of A.routes.filter(x => x.published)) assert.ok(A.deadlineHint(r).length <= 240, r.key);
  assert.match(hint("said"), /right away.*15 days.*30 days/);
  assert.match(hint("nl-income"), /does not accept late/);
  const html = A.cardsHtml({ lang: "en", cards: [A.routes.find(r => r.key === "odsp")] }, x => x);
  const summary = html.slice(html.indexOf("<summary>"), html.indexOf("</summary>"));
  assert.match(summary, /k-more-h.*after 5 p\.m\./);
  // Exceptions sit in the open card, not in a second closed row.
  assert.ok(html.indexOf("What you cannot appeal") < html.indexOf('<details class="topic-more"'));
});

test("guide rows carry the deadline hint, in the app and on the static pages", () => {
  assert.match(read("public/app.js"), /row\("denied"[^\n]+hint: [^\n]+deadlineHint\(/);
  assert.match(read("public/app.js"), /row\("renew"[^\n]+BENEFIT_RENEWALS\[b\.id\]\.hint/);
  const gen = read("scripts/gen-guide-pages.js");
  assert.match(gen, /hint: appeals\.deadlineHint\(/);
  assert.match(gen, /hint: benefitRenewals\[b\.id\]\.hint/);
  assert.match(read("public/data.js"), /"odsp": \{ hint: "Medical review: you have 90 days/);
});
