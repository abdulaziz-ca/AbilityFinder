"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const helping = require("../public/helping.js");
const { HELPING_IDS, MOVING_IDS } = require("../public/topicIndex.js");
const { renderSections, topicById } = require("../public/topics.js");
const { t } = require("../public/i18n.js");

const ctx = vm.createContext({ window: {} });
vm.runInContext(`${fs.readFileSync("public/data.js", "utf8")}\nglobalThis.records = BENEFITS;`, ctx);
const known = new Set(ctx.records.map(b => b.id));
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL", "YT", "NT", "NU"];
const TASKS = ["help", "talk", "sign", "money", "adult"];
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const BANNED = /you qualify|\bundefined\b|\bnull\b|\(more\)/i;

// Read an answer or an opened navigation card without expanding its sources.
const visible = html => html.replace(/<details class="topic-more">[\s\S]*?<\/details>/g, "");
const answer = (code, task) => visible(helping.resultHtml(code, task));

test("the RDSP guide shows the family rule and deadline before Show more", () => {
  const { lead, items } = ctx.records.find(b => b.id === "rdsp").detail.aboutList;
  assert.ok(lead.length <= 240);
  assert.match(lead, /Grants.*December 31 of the year the beneficiary turns 49.*Bonds.*that year/);
  const first = items.slice(0, 5);
  assert.match(first.join(" "), /December 31, 2026.*family member.*open an adult’s plan/);
  assert.ok(first.every(item => item.length <= 120));
  assert.match(first.join(" "), /parent, blood or adopted sibling, spouse or common-law partner/);
});

test("both RDSP answers show the CRA capacity, relationship and successor limits", () => {
  const items = ctx.records.find(b => b.id === "rdsp").detail.aboutList.items;
  for (const body of [items.slice(0, 5).join(" "), answer("AB", "sign")]) {
    assert.match(body, /no one is legally authorized/);
    assert.match(body, /reasonable inquiry, the issuer must doubt.*contract/);
    assert.match(body, /blood or adopted sibling, spouse or common-law partner/);
    assert.match(body, /living apart because their relationship broke down/);
    assert.match(body, /existing RDSP.*unless.*qualifying family member.*successor holder/);
  }
});

test("federal consent and signing limits are in the answer, not the sources", () => {
  const talk = answer("AB", "talk");
  assert.match(talk, /AUT-01.*not online.*within six months of signing/);
  assert.match(talk, /ISP-1603.*within one year of signing.*cancelled in writing/);
  const sign = answer("AB", "sign");
  assert.match(sign, /INS3280.*doctor fills in Part 3.*Two witnesses.*with an X/);
  assert.match(sign, /December 31, 2026.*Bill C-43.*not law/);
  assert.match(answer("AB", "money"), /relative cannot certify.*not paid.*yearly records/);
});

test("Veterans consent does not let a helper apply", () => {
  assert.match(answer("ON", "talk"), /VAC 520.*does not let you apply for benefits/);
});

test("Quebec consent and termination rules and PEI fee ban are visible", () => {
  assert.match(answer("QC", "sign"), /CRQ-002 prend fin si un rapport médical/);
  assert.match(answer("QC", "money"), /SR-0014.*pas payé.*par écrit.*ne peut pas consentir.*l’atteste/);
  assert.match(answer("PE", "money"), /agent cannot charge a fee/);
});

test("provincial answers show notice, retention, age and trustee exceptions", () => {
  assert.match(answer("AB", "money"), /30 days’ written notice/);
  assert.match(answer("BC", "talk"), /12 months.*cannot change direct deposit/);
  assert.match(answer("BC", "adult"), /children’s ministry services.*six months before 19/);
  assert.match(answer("SK", "money"), /receipts for five years.*closing statement.*within 30 days/);
  assert.match(answer("ON", "money"), /not used if a guardian or power of attorney for property already acts/);
  assert.match(answer("NB", "money"), /Report changes within 15 days/);
});

test("one navigation card reveals the rules, including guide-only legal rows", () => {
  const link = label => label;
  const provinces = helping.sectionHtml({ id: "provinces" }, link);
  assert.match(provinces, /<details class="k-more moving-card"><summary>/);
  assert.match(visible(provinces), /Mesure d’assistance.*Elle dure trois ans/);
  assert.match(visible(helping.sectionHtml({ id: "federal" }, link)), /AUT-01.*within six months/);
});

test("all 13 provinces and territories, in the site’s order, with complete rows", () => {
  assert.deepEqual(helping.provinces.map(p => p.code), CODES);
  assert.deepEqual(helping.tasks.map(([id]) => id), TASKS);
  for (const r of [...helping.federal, ...helping.provinces.flatMap(p => p.rows)]) {
    assert.ok([...TASKS, "legal"].includes(r.task), r.label);
    assert.ok(r.label && r.lines.length && [...r.lines, ...r.more].every(Boolean), r.label);
    assert.ok(r.src.length, r.label);
    for (const id of r.src) assert.equal(new URL(helping.pages[id].url).protocol, "https:", `${r.label}: ${id}`);
  }
  for (const task of TASKS) assert.ok(helping.federal.some(r => r.task === task), task);
});

test("every section names official https sources and no page is unused", () => {
  for (const s of helping.topic.sections) {
    assert.ok(s.sources.length, s.id);
    for (const source of s.sources) assert.equal(new URL(source.url).protocol, "https:", source.url);
  }
  const used = new Set([...helping.federal, ...helping.provinces.flatMap(p => p.rows)].flatMap(r => r.src));
  assert.deepEqual(Object.keys(helping.pages).filter(id => !used.has(id)), []);
});

test("every province or territory and task gives one complete answer", () => {
  for (const p of helping.provinces) {
    for (const task of TASKS) {
      const html = helping.resultHtml(p.code, task, "en");
      const heading = `>In ${p.code === "NT" ? "the Northwest Territories" : p.name}</h3>`;
      assert.ok(html.indexOf(heading) > -1 && html.indexOf(">Canada-wide programs</h3>") > html.indexOf(heading), `${p.code} ${task}`);
      assert.equal(html.includes("We found no published rule. Ask the program."), !p.rows.some(r => r.task === task), `${p.code} ${task}`);
      assert.doesNotMatch(html, /<li><\/li>|<p><\/p>|<ul[^>]*><\/ul>/);
      assert.doesNotMatch(text(html), BANNED, `${p.code} ${task}`);
      assert.doesNotMatch(html, /<details[^>]* open/);
    }
  }
  for (const [code, task] of [["", "sign"], ["AB", ""], ["__proto__", "sign"], ["ZZ", "sign"], ["AB", "legal"]]) assert.equal(helping.resultHtml(code, task), "");
});

test("NWT deadlines, signing limits and legal contacts are visible", () => {
  assert.match(visible(helping.resultHtml("NT", "talk")), /up to one year from signing unless they cancel it sooner/);
  assert.match(visible(helping.resultHtml("NT", "sign")), /apply only if extraordinary circumstances stop the head of the family from applying/);
  assert.match(visible(helping.resultHtml("NT", "money")), /at least every 12 months/);
  const cards = visible(helping.sectionHtml({ id: "provinces" }, (label, url) => `<a href="${url}">${label}</a>`));
  assert.match(cards, /href="tel:8677679155">867-767-9155<\/a>, extension 49460/);
  assert.match(cards, /href="tel:8677679252">867-767-9252<\/a>/);
});

test("Quebec rows are French, with a note in the English site only", () => {
  const html = helping.resultHtml("QC", "sign", "en");
  assert.match(html, /<dl class="k-pairs moving-rows" lang="fr">/);
  assert.match(html, /Quebec’s rules are in French\./);
  assert.doesNotMatch(helping.resultHtml("QC", "sign", "fr"), /rules are in French/);
  assert.doesNotMatch(helping.resultHtml("AB", "sign", "en"), /lang="fr"|rules are in French/);
});

test("the topic page and the static page carry the same guide", () => {
  const html = renderSections(topicById("helping"));
  const page = fs.readFileSync("public/guides/helping.html", "utf8");
  for (const p of helping.provinces) {
    for (const source of [html, page]) {
      assert.ok(source.includes(`<summary><h3 class="k-more-t">${p.name}</h3></summary>`), p.name);
    }
  }
  assert.deepEqual([...helping.topic.tool().matchAll(/<option value="([A-Z]{2})">/g)].map(m => m[1]), CODES);
  assert.match(helping.topic.tool(), /Their province or territory/);
  assert.match(helping.topic.tool(), /Choose a province or territory/);
  assert.match(html, /By province or territory/);
  const order = ["data-helping-tool", "topic-start", "topic-federal", "topic-provinces", "topic-unclear"].map(x => page.indexOf(x));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), order.join());
  assert.match(fs.readFileSync("public/guide-prefs.js", "utf8"), /guideToolSrc\("helping\.js"\)/);
  assert.match(fs.readFileSync("public/sitemap.xml", "utf8"), /\/guides\/helping</);
  assert.doesNotMatch(text(html), BANNED);
});

test("guide links: listed records exist and only they link", () => {
  assert.equal(new Set(HELPING_IDS).size, HELPING_IDS.length);
  for (const id of MOVING_IDS) assert.ok(HELPING_IDS.includes(id), id);
  for (const id of HELPING_IDS) {
    assert.ok(known.has(id), id);
    const link = helping.guideHtml(id, "en", t);
    assert.ok(link.includes('href="/guides/helping"'), id);
    // The guide shows the same link as a full-width row.
    const page = fs.readFileSync(`public/guides/${id}.html`, "utf8");
    assert.ok(page.includes('href="/guides/helping"') && page.includes(t("helping.link", id.startsWith("qc-") ? "fr" : "en")), id);
  }
  assert.match(helping.guideHtml("qc-rente-invalidite", "en", t), /lang="fr".*Vous aidez quelqu’un\?/);
  assert.equal(helping.guideHtml("aadl", "en", t), "");
  assert.doesNotMatch(fs.readFileSync("public/guides/aadl.html", "utf8"), /guides\/helping/);
});

test("the tool never writes answers, storage or the address", () => {
  const source = fs.readFileSync("public/helping.js", "utf8");
  assert.doesNotMatch(source, /saveState|localStorage|sessionStorage|indexedDB|pushState|replaceState|\blocation\b|answers\.\w+\s*=[^=]/);
});
