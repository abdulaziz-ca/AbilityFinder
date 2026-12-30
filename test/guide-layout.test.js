"use strict";
// Nothing is lost in the calmer layout: every content field of every record is in
// its static guide, whether it sits in the open part or in a closed row.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");

const ctx = vm.createContext({ window: {}, document: {}, console });
vm.runInContext(fs.readFileSync("public/data.js", "utf8") + "\nglobalThis.out = { BENEFITS, BENEFIT_META };", ctx);
const { BENEFITS, BENEFIT_META } = ctx.out;

const unescape = (s) => s.replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&quot;/g, '"').replace(/&#39;/g, "'").replace(/&amp;/g, "&");
// Words only: tags and spacing differ between a record and its page.
const words = (s) => unescape(String(s).replace(/<[^>]+>/g, "")).replace(/\s+/g, "");

test("every content field of every record appears in its static guide", () => {
  let pages = 0;
  for (const b of BENEFITS) {
    const file = `public/guides/${b.id}.html`;
    if (!fs.existsSync(file)) continue;
    pages++;
    // The "Read the rest" control sits between the two halves of a long text.
    const page = words(fs.readFileSync(file, "utf8").split("<body>")[1].replace(/<summary>(?:(?!<\/summary>)[\s\S])*<span class="sr-only">(?:(?!<\/summary>)[\s\S])*<\/summary>/g, ""));
    const d = b.detail || {};
    const about = d.aboutList && d.aboutList.items && d.aboutList.items.length ? [d.aboutList.lead, ...d.aboutList.items] : [d.about];
    const note = b.eligibility && b.eligibility.note;
    const fields = [
      b.name, b.summary, b.note, b.amount, d.time || BENEFIT_META[b.id]?.wait, BENEFIT_META[b.id]?.effort, d.phone,
      ...about,
      ...(b.eligibility?.items || [b.requiresNote]),
      ...(!b.eligibility?.items ? [] : note?.items ? [note.lead, ...note.items, note.after] : [note]),
      ...(d.steps || []), ...(d.documents || []), ...(d.tips || []),
      d.coversList?.lead, ...(d.coversList?.items || []),
      ...(b.amountTiers?.rows?.length ? [...b.amountTiers.headers, ...b.amountTiers.rows.flat()] : []),
    ];
    for (const field of fields) if (field) assert.ok(page.includes(words(field)), `${b.id}: ${String(field).slice(0, 80)}`);
  }
  assert.equal(pages, 572);
});

test("rows are closed, and a long list shows five and counts the rest", () => {
  const page = fs.readFileSync("public/guides/aish.html", "utf8");
  assert.doesNotMatch(page, /<details [^>]*class="k-more[^>]* open/);
  for (const [, rest] of page.matchAll(/<details class="g-show"><summary>(\d+)/g)) assert.ok(Number(rest) > 1);
});
