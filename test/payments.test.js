"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const payments = require("../public/payments.js");
const appeals = require("../public/appeals.js");
const { PAYMENT_KEYS } = require("../public/topicIndex.js");
const { renderSections, topicById } = require("../public/topics.js");

const ctx = vm.createContext({ window: {} });
vm.runInContext(`${fs.readFileSync("public/data.js", "utf8")}\nglobalThis.records = BENEFITS;`, ctx);
const ids = new Set(ctx.records.map(b => b.id));
const blocks = r => Object.entries({ late: r.late, paid: r.paid, wrong: r.wrong,
  overpaid: { source: r.overpaid.source, text: [...r.overpaid.how, ...r.overpaid.smaller] },
  report: r.report, bank: r.bank, emergency: r.emergency }).filter(([, b]) => b)
  .map(([name, b]) => ({ name, source: b.source, text: [b.wait || "", ...(b.how || []), ...(b.ready || []), ...(b.text || [])].join(" ") }));
const PHONE = /\b1[- ]\d{3}[- ]\d{3}-\d{4}\b|\b\d{3}[- ]\d{3}-\d{4}\b/g;

// Each was read on the saved official page named by the entry's source.
const NUMBERS = new Set([
  "1-800-206-7218", "1-800-529-3742", // EI, read on canada.ca 2027-01-01
  "867-667-5674", "867-667-8772", // Yukon social assistance and Pioneer Utility Grant
  "1-855-975-6580", "1-800-567-1514", "1-800-953-8516", "1-800-661-0845", // Nunavut Income Assistance regions
  "867-767-9355", "1-855-698-2642", // NWT Income Security Programs and Housing NWT
  "1-800-277-9914", "1-800-255-4786", "1-613-957-1954", "1-866-864-5823", "1-833-486-3007", "1-833-467-2700", "1-833-486-2919",
  "1-800-387-1193", "1-800-665-0354", "1-888-863-8662", "1-877-644-9992", "711", "1-866-644-5135", "1-866-232-0214",
  "1-866-866-0800", "1-888-567-7243", "1-866-995-0099", "1-866-221-5200", "306-798-0660", "1-800-633-5326",
  "204-948-2888", "1-855-944-8111", "204-945-0183", "1-866-559-6778", "204-948-6773", "1-877-830-1044",
  "1-888-999-1142", "1-800-387-5559", "514 873-4000", "1 877 767-8773", "418 643-7131", "1 800 463-5644",
  "418 643-3381", "514 864-3873", "1 800 667-9625", "418 643-5185", "514 873-2433", "1 800 463-5185",
  "1-833-733-7835", "1-877-424-1177", "1-888-292-7444", "1-877-569-0546", "1-877-729-7888", "1-877-520-8800",
]);

test("every entry is complete and points at real records and official pages", () => {
  assert.equal(new Set(payments.routes.map(r => r.key)).size, payments.routes.length);
  const covered = payments.routes.flatMap(r => r.ids);
  assert.equal(new Set(covered).size, covered.length);
  for (const id of covered) assert.ok(ids.has(id), id);
  for (const r of payments.routes) {
    assert.ok(r.name && r.region && r.late.how.length && r.paid.text.length, r.key);
    for (const s of r.sources) {
      assert.match(s.url, /^https:\/\//, s.id);
      assert.ok(s.label, s.id);
      assert.equal(s.verified, s.id.startsWith("launch-") ? "2027-01" : "2026-12", s.id);
    }
    const known = new Set(r.sources.map(s => s.id));
    // Every block, so every wait, dollar amount and percentage, names a listed source.
    for (const b of blocks(r)) {
      assert.ok(b.source, `${r.key} ${b.name}`);
      for (const id of b.source.split(" ")) assert.ok(known.has(id), `${r.key} ${b.name}: ${id}`);
    }
    if (r.overpaid.disagree.appeal) assert.ok(appeals.routes.some(a => a.key === r.overpaid.disagree.appeal), r.key);
  }
});

test("every phone number is on the checked list and has a source", () => {
  for (const r of payments.routes) {
    for (const p of r.phones) {
      assert.ok(NUMBERS.has(p.number), p.number);
      assert.ok(r.sources.some(s => s.id === p.source), `${r.key} ${p.number}`);
    }
    for (const b of blocks(r)) for (const number of b.text.match(PHONE) || []) assert.ok(NUMBERS.has(number), `${r.key} ${number}`);
  }
});

test("the boot index matches the entries", () => {
  assert.deepEqual(PAYMENT_KEYS, Object.fromEntries(Object.entries(payments.byId).map(([id, r]) => [id, r.key])));
});

test("appeal deadlines come only from the appeals page", () => {
  const source = fs.readFileSync("public/payments.js", "utf8");
  for (const a of appeals.routes) if (a.first) assert.ok(!source.includes(a.first.deadline), a.key);
  const limit = /(?:appeal|reconsider|objection|review|révision|contester)[^.]*\b\d+\s*(?:business |calendar )?(?:days?|months?|jours|mois)\b/i;
  for (const r of payments.routes) for (const b of blocks(r)) assert.doesNotMatch(b.text, limit, r.key);
  const html = renderSections(topicById("payments"));
  for (const r of payments.routes) {
    const key = r.overpaid.disagree.appeal;
    if (!key) continue;
    const first = appeals.routes.find(a => a.key === key).first;
    assert.ok(html.includes(appeals.esc(first.deadline)), key);
  }
});

test("nothing says money is not owed or will come back", () => {
  const all = payments.routes.flatMap(blocks).map(b => b.text).join(" ");
  assert.doesNotMatch(all, /you do not owe|you don’t owe|you will (?:get|be paid) (?:it )?back|will be refunded/i);
});

test("the topic page and static guides show the same entries", () => {
  const html = renderSections(topicById("payments"));
  const page = fs.readFileSync("public/guides/payments.html", "utf8");
  for (const s of payments.topic.sections) {
    const cards = payments.cardsHtml(s, (label, url) => `<a href="${url}" rel="noopener">${label}</a>`);
    for (const r of s.cards) {
      assert.ok(cards.includes(`id="topic-${r.key}"`) && html.includes(`id="topic-${r.key}"`), r.key);
      assert.ok(page.includes(`id="topic-${r.key}"`), r.key);
      for (const p of r.phones) assert.ok(page.includes(`>${p.number}</a>`), p.number);
    }
  }
  assert.match(page, /1-888-495-8501/);
  const { t } = require("../public/i18n.js");
  assert.equal(payments.guideHtml("no-such-record", "en", t), "");
  for (const id of ["aish", "nl-income-support", "cpp-disability"]) {
    assert.ok(fs.readFileSync(`public/guides/${id}.html`, "utf8").includes(payments.guideBody(id, "en", t)), id);
  }
});

test("territorial payment sections follow Newfoundland and Labrador in regional order", () => {
  const expected = [
    ["NL", "Newfoundland and Labrador"], ["YT", "Yukon"],
    ["NT", "Northwest Territories"], ["NU", "Nunavut"],
  ];
  const territoryAndNl = s => expected.some(([code]) => code === s.region);
  const names = sections => sections.filter(territoryAndNl).map(s => [s.region, s.heading]);
  assert.deepEqual(names(appeals.topic.sections), expected);
  assert.deepEqual(names(payments.topic.sections), expected);
  const covered = {
    YT: ["yt-social-assistance", "yt-seniors-income-supplement", "yt-pioneer-utility-grant"],
    NT: ["nt-income-assistance", "nt-income-assistance-disability", "nt-senior-supplementary-benefit",
      "nt-senior-home-heating", "nt-child-benefit", "nt-housing-benefit"],
    NU: ["nu-income-assistance", "nu-senior-supplementary-benefit", "nu-child-benefit"],
  };
  for (const [code, ids] of Object.entries(covered)) {
    const section = payments.topic.sections.find(s => s.region === code);
    assert.deepEqual(section.cards.flatMap(r => r.ids), ids);
    assert.ok(section.sources.some(s => s.verified === "2027-01"));
  }
});

test("territorial cards carry payment conditions, deadlines and appeals", () => {
  const card = id => {
    return payments.cardsHtml({ cards: [payments.byId[id]] }, (label, url) => `<a href="${url}">${label}</a>`);
  };
  assert.equal(payments.byId["nt-income-assistance"], payments.byId["nt-income-assistance-disability"]);
  assert.match(card("nt-income-assistance"), /<strong>2 business days<\/strong> of approval/);
  assert.match(card("nt-income-assistance"), /first day of the next month/);
  assert.match(card("nt-income-assistance-disability"), /within 60 days of the change/);
  assert.match(card("nt-income-assistance"), /\$50 a month in total/);
  assert.match(card("nt-senior-home-heating"), /March 15/);
  assert.match(card("nu-income-assistance"), /emergency help/);
  assert.match(card("nu-income-assistance"), /data-topic-section="nu-ia"/);
  assert.match(card("nu-income-assistance"), /Use the earlier date to be safe/);
  assert.match(card("yt-social-assistance"), /After the <strong>15th<\/strong>/);
  assert.match(card("yt-pioneer-utility-grant"), /30 business days/);
  for (const id of ["nt-child-benefit", "nu-child-benefit"]) {
    assert.match(card(id), /<strong>5 business days<\/strong>/);
    assert.match(card(id), /Canada child benefit in one monthly payment/);
    assert.match(card(id), /tel:18003871193/);
  }
});

// Corrected 2026-12-29 after a second review against the saved official pages.
test("payment entries keep the conditions that change what someone should do", () => {
  const { t } = require("../public/i18n.js");
  const text = id => blocks(payments.byId[id]).map(b => b.text).join(" ");
  assert.match(text("aish"), /another 30 days to ask, starting when you are told the panel’s decision/);
  assert.match(text("bc-income-assistance"), /report every month, even if nothing changed/);
  assert.match(text("cpp-childrens-benefit"), /start of every school year/);
  assert.match(text("odsp"), /5% of your “budgetary requirements”/);
  assert.match(text("child-disability-benefit"), /less than \$240, it comes as one payment in July/);
  assert.match(text("nl-income-support"), /dated the day before/);
  assert.match(renderSections(topicById("payments")), /reconsider the debt.*Time limit listed to ask the ministry: 20 business days/);
  // A number published only for applications or intake never stands alone.
  assert.match(payments.guideHtml("odsp", "en", t), /Call your local ODSP office/);
  assert.match(payments.guideHtml("ns-disability-support-program", "en", t), /Call your Care Coordinator/);
});
