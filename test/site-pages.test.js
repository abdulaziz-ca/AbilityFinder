"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const ROOT = path.join(__dirname, "..");
const pages = require("../public/sitePages.js");
const { t } = require("../public/i18n.js");
const { sitePage, SITE_PAGES, PERMANENT } = require("../scripts/gen-guide-pages.js");
const read = (name) => fs.readFileSync(path.join(ROOT, name), "utf8");
const { assetHash, assetRefs } = require("../scripts/lib/assets");

test("every permanent page is current in both languages", () => {
  assert.equal(SITE_PAGES.length, 10);
  const sitemap = read("public/sitemap.xml");
  for (const entry of SITE_PAGES) {
    const html = read(`public${entry.path}.html`);
    assert.equal(html, sitePage(entry).replace(/[ \t]+$/gm, ""), `${entry.path} is stale: run npm run gen:guides`);
    assert.match(html, entry.lang === "fr" ? /<html lang="fr-CA"(?: class="share-page")?>/ : /<html lang="en"(?: class="share-page")?>/);
    assert.ok(html.includes(`<link rel="canonical" href="https://abilityfinder.ca${entry.path}" />`));
    for (const lang of ["en", "fr"]) assert.ok(html.includes(`hreflang="${lang}" href="https://abilityfinder.ca${PERMANENT.PATHS[entry.id][lang]}"`), entry.path);
    const refs = assetRefs(html);
    assert.ok(refs.length >= 5, entry.path);
    for (const [name, version] of refs) assert.equal(version, assetHash(name), `${entry.path}: ${name}`);
    assert.equal([...html.matchAll(/<h1\b/g)].length, 1);
    assert.equal([...html.matchAll(/<script defer src="\/analytics\.js"><\/script>/g)].length, 1);
    assert.doesNotMatch(html, /undefined|\{n\}|NaN/);
    assert.equal(sitemap.split(`<loc>https://abilityfinder.ca${entry.path}</loc>`).length, 2, `${entry.path} is in the sitemap once`);
  }
});

test("English and French pages cover the same sections and the same links", () => {
  for (const id of Object.keys(pages.PATHS)) for (const inApp of [true, false]) {
    const [en, fr] = ["en", "fr"].map((lang) => pages.page(id, lang, { t: (key) => t(key, lang), inApp, review: { checked: 1, rest: 2, month: "x" } }));
    assert.equal(fr.blocks.length, en.blocks.length, id);
    const shape = (p) => p.blocks.map(([, body]) => [...body.matchAll(/<(a|button)\b/g)].length);
    assert.deepEqual(shape(fr), shape(en), id);
    for (const [heading, body] of [...en.blocks, ...fr.blocks]) assert.doesNotMatch(heading + body, /—/, `${id}: no em dash`);
  }
});

test("About says who runs it and who pays, without promising an approval", () => {
  const html = (lang) => pages.blocksHtml(pages.page("about", lang, { t, review: {} }));
  assert.match(html("en"), /run by one person in Alberta/);
  assert.match(html("en"), /pays the costs\. There are no sponsors, ads or paid listings/);
  assert.match(html("fr"), /gérée? par une personne en Alberta/);
  assert.match(html("fr"), /en paie les coûts\. Il n’y a ni commanditaire ni publicité\. Aucun programme ne paie pour figurer ici/);
  assert.doesNotMatch(read("public/app.js"), /small team/);
});

test("the contact address is the one the feedback form uses", () => {
  assert.ok(read("public/app.js").includes(`const FEEDBACK_EMAIL = "${pages.EMAIL}"`));
});

test("every program guide links to the permanent pages in its own language", () => {
  for (const file of fs.readdirSync(path.join(ROOT, "public/guides"))) {
    const html = read(`public/guides/${file}`), footer = html.slice(html.indexOf("<footer"));
    const lang = /<html lang="fr/.test(html) ? "fr" : "en";
    for (const id of [...Object.keys(pages.PATHS), "help-today"]) assert.ok(footer.includes(`href="${PERMANENT.PATHS[id][lang]}"`), `${file}: ${id}`);
  }
});
