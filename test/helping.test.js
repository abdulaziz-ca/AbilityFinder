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
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const TASKS = ["help", "talk", "sign", "money", "adult"];
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();
const BANNED = /you qualify|\bundefined\b|\bnull\b|\(more\)/i;

test("all ten provinces, in the site’s order, with complete rows", () => {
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

test("every province and task gives one complete answer", () => {
  for (const p of helping.provinces) {
    for (const task of TASKS) {
      const html = helping.resultHtml(p.code, task, "en");
      assert.ok(html.indexOf(`>In ${p.name}</h3>`) > -1 && html.indexOf(">Canada-wide programs</h3>") > html.indexOf(`>In ${p.name}</h3>`), `${p.code} ${task}`);
      assert.equal(html.includes("We found no published rule. Ask the program."), !p.rows.some(r => r.task === task), `${p.code} ${task}`);
      assert.doesNotMatch(html, /<li><\/li>|<p><\/p>|<ul[^>]*><\/ul>/);
      assert.doesNotMatch(text(html), BANNED, `${p.code} ${task}`);
      assert.doesNotMatch(html, /<details[^>]* open/);
    }
  }
  for (const [code, task] of [["", "sign"], ["AB", ""], ["__proto__", "sign"], ["YT", "sign"], ["AB", "legal"]]) assert.equal(helping.resultHtml(code, task), "");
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
    for (const source of [html, page]) assert.ok(source.includes(`<summary><h3 class="k-more-t">${p.name}</h3></summary>`), p.name);
  }
  const order = ["data-helping-tool", "topic-start", "topic-federal", "topic-provinces", "topic-unclear"].map(x => page.indexOf(x));
  assert.ok(order.every((at, i) => at > (order[i - 1] ?? -1)), order.join());
  assert.match(fs.readFileSync("public/guide-prefs.js", "utf8"), /own\.replace\("guide-prefs\.js", "helping\.js"\)/);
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
