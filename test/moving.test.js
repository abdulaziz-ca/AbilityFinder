"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const moving = require("../public/moving.js");
const { MOVING_IDS } = require("../public/topicIndex.js");
const { renderSections, topicById } = require("../public/topics.js");
const { t } = require("../public/i18n.js");

const ctx = vm.createContext({ window: {} });
vm.runInContext(`${fs.readFileSync("public/data.js", "utf8")}\nglobalThis.records = BENEFITS;`, ctx);
const known = new Set(ctx.records.map(b => b.id));
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL", "YT", "NT", "NU"];
const placeName = p => p.code === "NT" ? "the Northwest Territories" : p.name;
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const BANNED = /you qualify|transfers? automatically|automatically transfer|\bundefined\b|\bnull\b|\(more\)|nm1\.txt|ar\.txt/i;

const visible = html => html.replace(/<details class="topic-more">[\s\S]*?<\/details>/g, "");
const plan = (from, to) => visible(moving.planHtml(from, to));

test("NL and Alberta income support exceptions appear beside the general rules", () => {
  const html = plan("NL", "AB");
  assert.match(html, /end of the pay period.*confirmed job.*30 more days.*repay/);
  assert.match(html, /another province already paid.*leaving abuse or moving for a job/);
});

test("PEI caps its own coverage without imposing a wait on Ontario", () => {
  const html = plan("PE", "ON");
  assert.match(html, /PEI covers you until your new coverage starts, at most until the first day of the third month/);
  assert.match(html, /Register in your new province within 30 days.*No waiting period/);
  assert.doesNotMatch(html, /coverage starts, on the first day/);
});

test("health and disability exceptions remain visible without sources", () => {
  assert.match(plan("PE", "ON"), /153 of your first 183 days/);
  assert.match(plan("AB", "BC"), /Nursing and rehabilitation at home.*wait can be waived/);
  assert.match(plan("AB", "NS"), /ask for a waiver.*before you move.*interim coverage/);
});

test("federal rows show QPP, withdrawals, provincial payment dates and medical limit", () => {
  const html = plan("ON", "PE");
  assert.match(html, /live in Quebec and have worked there.*QPP/);
  assert.match(html, /Withdrawals may affect benefits in Quebec, New Brunswick and Prince Edward Island/);
  assert.match(html, /Ontario:.*after the month you leave.*PEI essentials.*first day of the quarter/);
  assert.match(html, /Newfoundland and Labrador Disability Benefit:.*first day of the month.*Alberta child.*month after/);
  assert.match(html, /\$2,000.*severe and prolonged mobility impairment/);
});

test("Quebec counts consecutive and total absences in the same calendar month", () => {
  assert.match(plan("QC", "ON"), /plus de 7 jours consécutifs au cours du même mois civil.*plus de 15 jours au total dans ce mois.*Sauf exceptions/);
});

test("closed province navigation needs no second disclosure for either direction", () => {
  const html = moving.sectionHtml({ province: "AB" });
  assert.equal(html.match(/<details class="k-more moving-card">/g).length, 2);
  assert.match(visible(html), /repay the moving costs.*within 12 months.*six months in a year.*leaving abuse/);
});

test("CRA address timing and distance measurement stay with their instructions", () => {
  const html = plan("NB", "NS");
  assert.match(html, /Groceries and essentials benefit.*Tell the CRA your new address right away/);
  assert.match(html, /40 km closer to work or school by the shortest public route/);
});

test("moving phone links preserve both spaced and hyphenated numbers", () => {
  assert.match(plan("ON", "QC"), /href="tel:18777678773">1 877 767-8773<\/a>/);
  assert.match(plan("ON", "PE"), /href="tel:18775690546">1-877-569-0546<\/a>/);
});

test("all 13 provinces and territories have both sides, in the site’s order", () => {
  assert.deepEqual(moving.provinces.map(p => p.code), CODES);
  for (const p of moving.provinces) {
    for (const rows of [p.leave, p.arrive]) {
      assert.ok(rows.length, p.code);
      for (const r of rows) {
        assert.ok(r.label && r.lines.length + r.more.length, `${p.code} ${r.label}`);
        assert.ok([...r.lines, ...r.more].every(Boolean), `${p.code} ${r.label}`);
      }
    }
  }
});

test("every row and every section names official https sources", () => {
  const rows = [...moving.federal, ...moving.provinces.flatMap(p => [...p.leave, ...p.arrive])];
  for (const r of rows) {
    assert.ok(r.src.length, r.label);
    for (const id of r.src) assert.ok(moving.pages[id], `${r.label}: ${id}`);
  }
  for (const s of moving.topic.sections) {
    assert.ok(s.sources.length, s.id);
    for (const source of s.sources) assert.equal(new URL(source.url).protocol, "https:", source.url);
  }
  // No page is listed that no row or section uses.
  const used = new Set([...rows.flatMap(r => r.src), ...moving.topic.sections.flatMap(s => s.sources.map(x => Object.keys(moving.pages).find(id => moving.pages[id] === x)))]);
  assert.deepEqual(Object.keys(moving.pages).filter(id => !used.has(id)), []);
});

test("all 156 moves give one complete plan", () => {
  let count = 0;
  for (const a of moving.provinces) {
    for (const b of moving.provinces) {
      if (a === b) continue;
      count += 1;
      const html = moving.planHtml(a.code, b.code, "en");
      for (const heading of [`Before you leave ${placeName(a)}`, `When you get to ${placeName(b)}`, "What carries on"]) assert.ok(html.includes(`>${heading}</h3>`), heading);
      assert.doesNotMatch(html, /<li><\/li>|<p><\/p>|<ul[^>]*><\/ul>/);
      assert.doesNotMatch(text(html), BANNED, `${a.code} ${b.code}`);
      assert.doesNotMatch(html, /<details[^>]* open/);
    }
  }
  assert.equal(count, 156);
  for (const code of CODES) assert.match(moving.planHtml(code, code), /Pick two different provinces or territories\./);
  for (const [from, to] of [["", "ON"], ["AB", ""], ["__proto__", "ON"], ["ZZ", "ON"]]) assert.equal(moving.planHtml(from, to), "");
});

test("territory plans show key deadlines and exceptions without opening sources", () => {
  const coming = plan("YT", "NT");
  assert.match(coming, /covers insured care during the new plan’s wait, up to three months/);
  assert.match(coming, /Apply with all documents by the end of the month/);
  assert.match(coming, /Transfer your licence within 30 days of moving/);
  assert.match(coming, /An assessment must find that home care best meets your needs/);
  const leaving = plan("NT", "NU");
  assert.match(leaving, /Report a change of residence or a move for medical care within 60 days/);
  assert.match(leaving, /approved exceptional reasons/);
  assert.match(leaving, /Day-one coverage includes newborns with an insured parent/);
  assert.match(plan("NU", "YT"), /Apply as soon as you arrive.*first day of the third month after the month you arrive.*within 120 days.*30 days if you have an air-brake/);
  assert.match(plan("YT", "NU"), /stops if you leave Yukon.*medical travel.*up to 6 months.*be at least 18/);
  assert.match(plan("NU", "YT"), /There is no wait for Canadian Armed Forces members and their families/);
});

test("Quebec rows are French, with a note in the English site only", () => {
  const plan = moving.planHtml("QC", "BC", "en");
  assert.match(plan, /<dl class="k-pairs moving-rows" lang="fr">/);
  assert.match(plan, /Quebec’s rules are in French\./);
  assert.doesNotMatch(moving.planHtml("QC", "BC", "fr"), /rules are in French/);
  assert.doesNotMatch(moving.planHtml("AB", "ON", "en"), /lang="fr"|rules are in French/);
});

test("the topic page and the static page carry the same guide", () => {
  const html = renderSections(topicById("moving"));
  const page = fs.readFileSync("public/guides/moving.html", "utf8");
  for (const p of moving.provinces) {
    const name = placeName(p);
    for (const source of [html, page]) {
      assert.ok(source.includes(`<h3 class="k-more-t">Leaving ${name}</h3>`) && source.includes(`<h3 class="k-more-t">Moving to ${name}</h3>`), p.name);
    }
  }
  assert.deepEqual([...moving.topic.tool().matchAll(/<option value="([A-Z]{2})">/g)].map(m => m[1]), [...CODES, ...CODES]);
  assert.match(moving.topic.tool(), /Choose a province or territory/);
  assert.equal(moving.topic.title, "Moving to another province");
  const order = ["data-moving-tool", "topic-start", "topic-federal", "topic-ab", "topic-nl", "topic-unclear"].map(x => page.indexOf(x));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), order.join());
  assert.match(fs.readFileSync("public/guide-prefs.js", "utf8"), /guideToolSrc\("moving\.js"\)/);
  assert.doesNotMatch(text(html), BANNED);
});

test("guide links: listed records exist and only they link", () => {
  assert.equal(new Set(MOVING_IDS).size, 20);
  for (const id of MOVING_IDS) {
    assert.ok(known.has(id), id);
    const link = moving.guideHtml(id, "en", t);
    assert.ok(link.includes('href="/guides/moving"'), id);
    // The guide shows the same link as a full-width row.
    const page = fs.readFileSync(`public/guides/${id}.html`, "utf8");
    assert.ok(page.includes('href="/guides/moving"') && page.includes(t("moving.link", id.startsWith("qc-") ? "fr" : "en")), id);
  }
  assert.match(moving.guideHtml("qc-aide-sociale", "en", t), /lang="fr".*Vous déménagez/);
  assert.equal(moving.guideHtml("dtc", "en", t), "");
  assert.doesNotMatch(fs.readFileSync("public/guides/dtc.html", "utf8"), /guides\/moving/);
});

test("the tool never writes answers, storage or the address", () => {
  const source = fs.readFileSync("public/moving.js", "utf8");
  assert.doesNotMatch(source, /saveState|localStorage|sessionStorage|indexedDB|pushState|replaceState|\blocation\b|answers\.\w+\s*=[^=]/);
});
