"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { benefitPage, publishableBenefits, guideIndex, topicPage, renderSitemap, reviewedDate } = require("../scripts/gen-guide-pages");
const { TOPICS } = require("../public/topics");

const guide = id => publishableBenefits.find(b => b.id === id);
const title = html => /<title>([^<]+)<\/title>/.exec(html)[1];
const sitemapEntry = (xml, id) => xml.split("<url>").find(block => block.includes(`/guides/${id}</loc>`));

test("benefit guides, topics and the index get a real icon and sharing metadata", () => {
  const ico = fs.readFileSync(path.join(__dirname, "../public/favicon.ico"));
  assert.equal(ico.readUInt16LE(0), 0);
  assert.equal(ico.readUInt16LE(2), 1);
  assert.ok(ico.readUInt16LE(4) >= 1);
  assert.ok(ico.readUInt32LE(18) + ico.readUInt32LE(14) <= ico.length);
  for (const html of [benefitPage(guide("dtc")), topicPage(TOPICS[0]), guideIndex]) {
    assert.match(html, /rel="icon" href="\/favicon\.svg\?v=[0-9a-f]{10}"/);
    assert.match(html, /property="og:image" content="https:\/\/abilityfinder\.ca\/share-en\.jpg"/);
    assert.match(html, /property="og:title" content="[^"]+"/);
    assert.match(html, /property="og:description" content="[^"]+"/);
    assert.match(html, /name="twitter:card" content="summary_large_image"/);
  }
});

test("same-name guides add their real program place to titles and headings", () => {
  for (const name of ["Caregiver Benefit", "L.I.F.E. Program (Leisure Involvement For Everyone)", "Leisure Access Program (LAP)"]) {
    const pair = publishableBenefits.filter(b => b.name === name);
    assert.equal(pair.length, 2, name);
    const pages = pair.map(benefitPage);
    assert.notEqual(title(pages[0]), title(pages[1]));
    for (const [i, html] of pages.entries()) {
      assert.ok(title(html).startsWith(`${name} (${pair[i].level})`));
      assert.ok(html.includes(`class="detail-title">${name} (${pair[i].level})</h1>`));
    }
  }
  assert.equal(title(benefitPage(guide("dtc"))), "Disability Tax Credit (DTC) — AbilityFinder");
});

test("sitemap gives exact recorded date precision, with none for inherited reviews or the index", () => {
  for (const raw of ["", "2026", "2026-13", "2026-02-30", "2026-04-31", "2026-00", "2026-12-00"]) assert.equal(reviewedDate(raw), "");
  assert.equal(reviewedDate("2026-12"), "2026-12");
  assert.equal(reviewedDate("2026-12-31"), "2026-12-31");
  const xml = renderSitemap(`  <url>\n    <loc>https://abilityfinder.ca/</loc>\n  </url>`);
  assert.match(xml, /<loc>https:\/\/abilityfinder\.ca\/<\/loc>/);
  assert.match(sitemapEntry(xml, "beaumont-recreation-inclusion-subsidy"), /<lastmod>2026-12<\/lastmod>/);
  assert.doesNotMatch(sitemapEntry(xml, ""), /<lastmod>/);
  const inherited = publishableBenefits.find(b => benefitPage(b).includes("Part of the July 2026 catalogue review"));
  assert.ok(inherited);
  assert.doesNotMatch(sitemapEntry(xml, inherited.id), /<lastmod>/);
  assert.match(sitemapEntry(xml, TOPICS[0].id), new RegExp(`<lastmod>${TOPICS[0].updated}</lastmod>`));
});

test("breadcrumb JSON-LD uses canonical URLs and the page language", () => {
  const b = publishableBenefits.find(row => row.lang === "fr");
  const html = benefitPage(b);
  const parse = html => JSON.parse(/<script type="application\/ld\+json">([^<]+)<\/script>/.exec(html)[1]);
  const data = parse(html);
  assert.equal(data["@type"], "BreadcrumbList");
  assert.deepEqual(data.itemListElement, [
    { "@type": "ListItem", position: 1, name: "Accueil", item: "https://abilityfinder.ca/" },
    { "@type": "ListItem", position: 2, name: "Guides des programmes", item: "https://abilityfinder.ca/guides/" },
    { "@type": "ListItem", position: 3, name: b.name, item: `https://abilityfinder.ca/guides/${b.id}` },
  ]);
  assert.equal(parse(guideIndex).itemListElement.length, 2);
  const escaped = benefitPage({ ...b, name: "Fixture </script>" });
  assert.equal(parse(escaped).itemListElement[2].name, "Fixture </script>");
});
