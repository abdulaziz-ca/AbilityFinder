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
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const BANNED = /you qualify|transfers? automatically|automatically transfer|\bundefined\b|\bnull\b|\(more\)|nm1\.txt|ar\.txt/i;

test("all ten provinces have both sides, in the site’s order", () => {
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

test("all 90 moves give one complete plan", () => {
  let count = 0;
  for (const a of moving.provinces) {
    for (const b of moving.provinces) {
      if (a === b) continue;
      count += 1;
      const html = moving.planHtml(a.code, b.code, "en");
      for (const heading of [`Before you leave ${a.name}`, `When you get to ${b.name}`, "What carries on"]) assert.ok(html.includes(`>${heading}</h3>`), heading);
      assert.doesNotMatch(html, /<li><\/li>|<p><\/p>|<ul[^>]*><\/ul>/);
      assert.doesNotMatch(text(html), BANNED, `${a.code} ${b.code}`);
      assert.doesNotMatch(html, /<details[^>]* open/);
    }
  }
  assert.equal(count, 90);
  assert.match(moving.planHtml("AB", "AB"), /Pick two different provinces\./);
  for (const [from, to] of [["", "ON"], ["AB", ""], ["__proto__", "ON"], ["YT", "ON"]]) assert.equal(moving.planHtml(from, to), "");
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
    for (const source of [html, page]) {
      assert.ok(source.includes(`<h3 class="k-more-t">Leaving ${p.name}</h3>`) && source.includes(`<h3 class="k-more-t">Moving to ${p.name}</h3>`), p.name);
    }
  }
  const order = ["data-moving-tool", "topic-start", "topic-federal", "topic-ab", "topic-nl", "topic-unclear"].map(x => page.indexOf(x));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), order.join());
  assert.match(fs.readFileSync("public/guide-prefs.js", "utf8"), /own\.replace\("guide-prefs\.js", "moving\.js"\)/);
  assert.doesNotMatch(text(html), BANNED);
});

test("guide links: listed records exist and only they link", () => {
  assert.equal(new Set(MOVING_IDS).size, 16);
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
