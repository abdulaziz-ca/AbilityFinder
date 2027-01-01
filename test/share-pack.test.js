"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const pack = require("../public/sharePack.js");
const sitePages = require("../public/sitePages.js");
const qr = require("../scripts/make-qr.js");
const read = (name) => fs.readFileSync(path.join(__dirname, "..", name), "utf8");
const html = (lang, options) => { const p = pack.page(lang, options); return [p.kicker, p.title, p.lede, ...p.blocks.flat()].join("\n"); };
const sheet = (lang) => /<section class="share-pack share-sheet"[\s\S]*?<\/section>/.exec(html(lang))[0];
const words = (s) => s.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");

test("the QR file is current and encodes only the home address", () => {
  assert.equal(qr.ADDRESS, "https://abilityfinder.ca/");
  assert.equal(pack.ADDRESS, qr.ADDRESS);
  const svg = read("public/qr-home.svg");
  assert.equal(svg, qr.svg(), "stale: run node scripts/make-qr.js");
  assert.match(svg, /role="img" aria-labelledby="qr-title"/);
  assert.match(svg, /<title id="qr-title">[^<]+<\/title>/);
  // 25 modules plus a quiet zone of 4 on each side.
  assert.match(svg, /viewBox="0 0 33 33"/);
  for (const [, x, y, w] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) assert.ok(+x >= 4 && +y >= 4 && +y < 29 && +x + +w <= 29);
  assert.equal(qr.matrix(qr.ADDRESS).length, 25);
});

test("both pages have the same parts", () => {
  assert.deepEqual(pack.PATHS, { en: "/share", fr: "/fr/partager" });
  const [en, fr] = ["en", "fr"].map((lang) => pack.page(lang));
  assert.equal(en.blocks.length, fr.blocks.length);
  const shape = (p) => p.blocks.map(([, body]) => [...body.matchAll(/<(a|button|textarea|li|img|p|h3|h4)\b/g)].map((m) => m[1]).sort());
  assert.deepEqual(shape(fr), shape(en));
  for (const lang of ["en", "fr"]) {
    const all = html(lang);
    assert.equal([...all.matchAll(/data-share-print/g)].length, 1);
    assert.equal([...all.matchAll(/class="share-pack share-sheet"/g)].length, 1);
    const ids = [...all.matchAll(/\bid="([^"]+)"/g)].map((m) => m[1]);
    assert.equal(new Set(ids).size, ids.length);
    for (const [, id] of all.matchAll(/(?:data-share-copy|for|aria-describedby|aria-labelledby)="([^"]+)"/g)) assert.ok(ids.includes(id), id);
    assert.equal([...all.matchAll(/data-share-copy=/g)].length, 3);
    assert.doesNotMatch(all, /\son\w+=|<script|<h1|undefined|NaN/);
  }
});

test("wording promises nothing and names no amounts", () => {
  for (const lang of ["en", "fr"]) {
    const all = html(lang, { stats: { programs: 12, communities: 3 } });
    assert.doesNotMatch(all, /—|\$|you (?:qualify|are eligible|will get)|vous êtes admissible|vous recevrez|utm_|\?ref=/i);
    assert.doesNotMatch(all, / [?!]/);
  }
  assert.match(html("en"), /Don't say AbilityFinder approved someone/);
  assert.match(html("en"), /without their consent/);
  assert.match(html("fr"), /sans son consentement/);
});

test("counts appear only when the caller gives both", () => {
  assert.match(html("en", { stats: { programs: 1234, communities: 56 } }), /lists 1,234 programs, including local programs in 56 cities and regions/);
  assert.match(html("fr", { stats: { programs: 123, communities: 56 } }), /compte 123 programmes, dont des programmes locaux dans 56 villes et régions/);
  for (const options of [undefined, {}, { stats: { programs: 5 } }, { stats: { programs: 0, communities: 2 } }, { stats: { programs: "<b>", communities: 2 } }]) {
    assert.doesNotMatch(html("en", options), /catalogue lists/);
    assert.doesNotMatch(html("fr", options), /catalogue compte/);
  }
});

test("the sheet holds everything a person without a phone camera needs", () => {
  for (const [lang, facts] of [["en", "Free. No account. No government affiliation."], ["fr", "Gratuit. Sans compte. Aucun lien avec un gouvernement."]]) {
    const s = sheet(lang), text = words(s);
    assert.ok(text.includes(facts));
    assert.equal([...s.matchAll(/<li>/g)].length, 3);
    assert.match(s, lang === "fr" ? /<img src="\/qr-home-fr\.svg" alt="[^"]+"/ : /<img src="\/qr-home\.svg" alt="[^"]+"/);
    assert.match(s, lang === "fr" ? /class="share-address">abilityfinder\.ca\/\?lang=fr</ : /class="share-address">abilityfinder\.ca</);
    assert.match(text, /2-1-1/);
    assert.ok(text.includes(pack.EMAIL));
    assert.doesNotMatch(s, /<a |<button/);
  }
});

test("the share template marks the print path without a relational selector", () => {
  const vm = require("node:vm");
  const source = read("scripts/gen-guide-pages.js");
  const sitePage = vm.runInNewContext(source.slice(source.indexOf("function sitePage("), source.indexOf("const skippedIds =")) + "\nsitePage", {
    GUIDE_LABELS: { en: { html: "en" }, fr: { html: "fr-CA" } },
    allBenefits: [], ctx: { guideReviewMonth: "2026-12" },
    PERMANENT: { page: (id, lang) => pack.page(lang), PATHS: { share: pack.PATHS }, NAMES: { share: pack.NAMES } },
    SITE: pack.ADDRESS,
    head: () => "", header: () => "", footer: () => "", t: () => "", appLinksInFrench: (html) => html,
  });
  const print = read("public/share.css").split("@media print")[1];
  assert.doesNotMatch(print, /:has\(/);
  assert.match(print, /\.share-page \.legal > :not\(\.share-print-block\)/);
  assert.match(print, /\.share-print-block > :not\(\.share-sheet\)/);
  for (const lang of ["en", "fr"]) {
    const html = sitePage({ id: "share", lang, path: pack.PATHS[lang] });
    assert.match(html, /<html lang="[^\"]+" class="share-page">/);
    assert.equal([...html.matchAll(/class="legal-block share-print-block"/g)].length, 1);
    assert.match(html, /class="legal-block share-print-block">(?:(?!class="legal-block)[\s\S])*<section class="share-pack share-sheet"/);
  }
});

test("print rules keep the sizes that photocopy well", () => {
  const print = read("public/share.css").split("@media print")[1];
  assert.match(print, /\.share-sheet \{[^}]*font-size: 14pt/);
  const mm = Number(/\.share-scan img \{ width: (\d+)mm/.exec(print)[1]);
  for (const [modules, box] of [[25, 33], [29, 37]]) assert.ok(mm * modules / box >= 30, "the code without its quiet zone is at least 3 cm");
});

test("facts shared with the rest of the site have not drifted", () => {
  const app = read("public/app.js"), { t } = require("../public/i18n.js");
  assert.equal(pack.EMAIL, sitePages.EMAIL);
  const decode = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"');
  const snippet = /id="embedSnippet"[^>]*>([^<]+)</.exec(app)[1];
  assert.equal(pack.EMBED.en, decode(snippet));
  for (const lang of ["en", "fr"]) {
    assert.ok(html(lang).includes(`href="${sitePages.PATHS.privacy[lang]}"`));
    assert.ok(html(lang).includes(`<b>${t("restart", lang)}</b>`));
  }
  // Start over and the site name both clear the same things; the program-list search is not among them.
  const start = app.indexOf("async function startOver()");
  const reset = app.slice(start, app.indexOf("\n}\n", start));
  for (const opener of ["const r = document.getElementById(\"restart\")", "const brand = document.getElementById(\"brandHome\")"]) {
    const at = app.indexOf(opener);
    assert.ok(at > 0 && /startOver\b/.test(app.slice(at, app.indexOf("setState(", at) + 200)), opener);
  }
  for (const handler of [reset]) {
    for (const part of ["answers = BLANK()", "progress = {}", "renewals = {}", "topicTicks = []", "clearLetterDraft()"]) assert.ok(handler.includes(part), part);
    assert.ok(handler.includes("clearProgramSearch()"), "Start over also clears the program search and filters");
  }
});
