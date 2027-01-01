"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const help = require("../public/helpToday.js");

const ROOT = path.join(__dirname, "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const HELP_ORGS = JSON.parse(vm.runInNewContext(`${read("public", "data.js")}\n;JSON.stringify(HELP_ORGS)`));
const en = help.page("en", {}), fr = help.page("fr", {});
const hrefs = (html) => [...html.matchAll(/href="([^"]+)"/g)].map((m) => m[1].replace(/&amp;/g, "&"));
const headings = (html) => [...html.matchAll(/<h([2-4])\b/g)].map((m) => m[1]);
const digits = (x) => String(x).replace(/\D/g, "");

test("both pages have their paths, names and the same structure", () => {
  assert.deepEqual(help.PATHS, { en: "/help-today", fr: "/fr/aide-maintenant" });
  for (const p of [en, fr]) for (const key of ["kicker", "title", "lede", "blocksHtml"]) assert.ok(p[key], key);
  assert.equal([...en.blocksHtml.matchAll(/class="legal-block"/g)].length, 7);
  assert.deepEqual(headings(fr.blocksHtml), headings(en.blocksHtml));
  for (const tag of ["<li>", "<p>", "<details"]) assert.equal(fr.blocksHtml.split(tag).length, en.blocksHtml.split(tag).length, tag);
  assert.deepEqual(help.page("en", { inApp: true }), en);
});

test("English and French have the same phone, text and official links in the same order", () => {
  const toEnglish = new Map(Object.values(help.SOURCES).map((s) => [s.fr.url, s.en.url]));
  assert.deepEqual(hrefs(fr.blocksHtml).map((h) => toEnglish.get(h) || h), hrefs(en.blocksHtml));
});

test("links are https, tel or sms, every source is used, and a French link to an English page says so", () => {
  for (const p of [en, fr]) for (const h of hrefs(p.blocksHtml)) {
    if (h === "#food") assert.match(p.blocksHtml, /<section\b[^>]*\bid="food"[^>]*\btabindex="-1"/);
    else assert.match(h, /^(https:\/\/\S+|(tel|sms):\d{3,11})$/);
  }
  const used = new Set(hrefs(en.blocksHtml));
  for (const [id, s] of Object.entries(help.SOURCES)) {
    assert.ok(used.has(s.en.url), id);
    assert.equal(s.fr.url === s.en.url, s.fr.label.endsWith("(en anglais)"), id);
  }
});

test("the food jump comes first and lands on the named food section", () => {
  for (const [p, label] of [[en, "Food or a place to sleep tonight"], [fr, "De la nourriture ou un endroit où dormir ce soir"]]) {
    assert.ok(p.blocksHtml.startsWith(`<p><a class="guide-link" href="#food">${label}</a></p>`));
    assert.equal([...p.blocksHtml.matchAll(/\bid="food"/g)].length, 1);
    assert.match(p.blocksHtml, /<section class="legal-block" id="food" tabindex="-1" aria-labelledby="food-title"><h2 id="food-title">[^<]+<\/h2>[^]*?href="tel:211"[^]*?<\/section>/);
  }
});

test("the Nunavut warning and number come before the 911 link", () => {
  for (const [p, warning, label] of [
    [en, "Nunavut has no 9-1-1", "Call 911 (not in Nunavut)"],
    [fr, "Le Nunavut n’a pas de 9-1-1", "Appeler le 911 (sauf au Nunavut)"],
  ]) {
    const danger = p.blocksHtml.split('<div class="legal-block">')[1];
    const start = danger.indexOf(warning);
    const local = danger.indexOf('href="tel:18679791111"');
    const national = danger.indexOf(`href="tel:911">${label}</a>`);
    assert.ok(start >= 0 && start < local && local < national);
  }
});

test("the number a phone link dials is the number it shows", () => {
  for (const p of [en, fr]) for (const [, href, label] of p.blocksHtml.matchAll(/href="(?:tel|sms):(\d+)"[^>]*>([^<]+)</g)) {
    assert.ok(digits(label).includes(href), `${href}: ${label}`);
    assert.match(label, /[A-Za-z]{3}/, label);
  }
});

test("every province and territory has help, abuse and health lines", () => {
  assert.deepEqual(help.PROVINCES.map((p) => p.id).sort(), ["AB", "BC", "MB", "NB", "NL", "NS", "NT", "NU", "ON", "PE", "QC", "SK", "YT"]);
  for (const p of help.PROVINCES) {
    assert.ok(p.name.en && p.name.fr);
    for (const key of ["help", "abuse", "health"]) {
      assert.ok(p[key].length, `${p.id} ${key}`);
      for (const x of p[key]) {
        assert.ok(x.links.length || x.facts.length, `${p.id} ${x.title[0]}`);
        for (const pair of [x.title, ...x.facts]) assert.ok(pair.length === 2 && pair.every(Boolean), `${p.id} ${x.title[0]}`);
      }
    }
  }
});

test("2-1-1 numbers match the helper directory", () => {
  const ids = { AB: "ab-211", BC: "bc-211", ON: "211-ontario", SK: "211-saskatchewan", MB: "211-manitoba", NB: "nb-211", NS: "ns-211", PE: "pe-211", NL: "nl-211", QC: "qc-211" };
  for (const [province, id] of Object.entries(ids)) {
    const org = HELP_ORGS.find((o) => o.id === id), p = help.PROVINCES.find((x) => x.id === province);
    assert.ok(org, id);
    const numbers = new Set(p.help.flatMap((x) => x.links).filter((l) => l.href).map((l) => digits(l.href)));
    const c = org.channels;
    for (const n of [c.tollFree || []].flat(2).filter((x) => /^1-\d{3}/.test(x)).concat(c.text || [], c.tty || [])) assert.ok(numbers.has(digits(n)), `${org.id}: ${n}`);
  }
});

test("key numbers do not drift", () => {
  const links = hrefs(en.blocksHtml);
  for (const h of [
    "tel:911", "tel:18679791111", "tel:988", "sms:988", "tel:18006686868", "sms:686868", "tel:18552423310", "tel:18339001010",
    "tel:211", "tel:18447647669", "tel:18004635060", "tel:18666445135", "tel:18668660800", "tel:18662215200", "tel:18665596778",
    "tel:18889991142", "tel:18777678773", "tel:18004429799", "tel:18774241177", "tel:18332204722", "tel:18337242444", "tel:18669737252",
  ]) assert.ok(links.includes(h), h);
  assert.match(en.blocksHtml, /Nunavut has no 9-1-1/);
  assert.match(fr.blocksHtml, /Le Nunavut n’a pas de 9-1-1/);
  assert.match(en.blocksHtml, /Text CONNECT to 686868/);
  assert.match(fr.blocksHtml, /Texter PARLER au 686868/);
});

test("a TTY number is never offered as a text, and 911 advice names Nunavut's own number", () => {
  const texts = new Set(hrefs(en.blocksHtml).filter((h) => h.startsWith("sms:")));
  for (const n of ["18554057446", "18883401001"]) assert.ok(!texts.has(`sms:${n}`), n);
  assert.ok(!HELP_ORGS.some((o) => digits(o.channels?.text || "") === "18554057446"));
  for (const p of [en, fr]) for (const line of p.blocksHtml.match(/<(?:li|p)>[^<]*(?:call 911|appelez le 911)[^<]*/g)) assert.match(line, /(?:local ambulance number|numéro local de l’ambulance)[^<]*1-867-979-1111/);
});

test("a Deaf person who never signed up for Text with 9-1-1 still has a way to reach help", () => {
  assert.match(en.blocksHtml, /Not signed up\? Call 9-1-1 with the Canada VRS app[^<]*ask someone near you/);
  assert.match(fr.blocksHtml, /Pas inscrit\? Appelez le 9-1-1 avec l’application SRV Canada[^<]*près de vous/);
});

test("wording rules", () => {
  for (const p of [en, fr]) {
    const all = [p.kicker, p.title, p.lede, p.blocksHtml].join(" ");
    assert.doesNotMatch(all, /—|undefined|NaN|\bon(click|load)=|<script/);
    assert.doesNotMatch(all, /you qualify|you are eligible|you will get|vous êtes admissible|vous recevrez/i);
  }
  assert.doesNotMatch(fr.blocksHtml.replace(/href="[^"]*"/g, ""), / [?!]/);
});
