"use strict";
// Long guide text is shown in short parts: nothing is reworded, nothing is cut
// mid-sentence, and a limit or a deadline is never put behind "Read the rest".
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { ui } = require("../public/topicIndex.js");

const ctx = vm.createContext({ window: {}, document: {}, console });
vm.runInContext(fs.readFileSync("public/data.js", "utf8") + "\nglobalThis.out = BENEFITS;", ctx);

const words = (s) => String(s).replace(/<summary>[\s\S]*?<\/summary>/g, "").replace(/<[^>]+>/g, "").replace(/\s+/g, "");
const rests = (html) => [...html.matchAll(/<details class="k-rest"[^>]*>([\s\S]*?)<\/details>/g)].map((m) => words(m[1]));

test("abbreviations, numbers, brackets and links do not end a sentence", () => {
  for (const text of [
    "Run by B.C. Housing for U.S. and Canadian citizens.", "Some aids, e.g. Canes, and i.e. Walkers.", "Form No. 5 goes to Dr. Smith on St. George.",
    "Open 9 a.m. To 5 p.m. Monday.", "It pays $1.5 million, etc. Ontario sets it, see art. 12 of the Act.", "Bring one (a bill. A lease also works) with you.",
    'See <a href="https://example.test/a. B">the page. It</a> here.', "1. Apply online",
  ]) assert.deepEqual(ui.sentences(text), [text]);
  assert.deepEqual(ui.sentences("It pays monthly. You apply once! Ready? À Québec."), ["It pays monthly. ", "You apply once! ", "Ready? ", "À Québec."]);
});

const long = "This support helps people pay for the things they use at home every day. ".repeat(2);
const extra = "It grew out of an older program that the region ran for a long time. Many families in the area have heard of it by its former name.";

test("an explanation is hidden behind Read the rest, a limit or a deadline never is", () => {
  const html = ui.prose(long + extra, { more: "Read the rest" });
  assert.equal(rests(html).length, 1);
  assert.match(html, /<summary>Read the rest<span class="sr-only">: This support helps people pay for…<\/span><\/summary>/);
  assert.equal(words(html), words(long + extra));
  for (const limit of [
    "You cannot get it twice.", "Eligible households get it.", "The line is $26,440 for one person.", "It isn't paid to tenants.", "Apply within 90 days.", "Send it before March.", "Only owners qualify.",
    "Sauf pour les locataires.", "Il n’est pas versé deux fois.", "Vous devez répondre avant le délai.",
  ]) {
    const out = ui.prose(`${long}${extra} ${limit}`);
    assert.deepEqual(rests(out), [], limit);
    assert.equal(words(out), words(`${long}${extra} ${limit}`));
    assert.ok(out.split("<p>").length > 2, "broken into short paragraphs instead");
  }
});

test("short text and one long sentence are left as they are", () => {
  const sentence = `One sentence ${"that keeps going ".repeat(20)}to the end.`;
  assert.equal(ui.prose(sentence), `<p>${sentence}</p>`);
  assert.equal(ui.prose("Short. Two parts.", { inline: true }), "Short. Two parts.");
});

test("every guide text of every record comes back verbatim, and no limit is hidden", () => {
  assert.equal(ctx.out.length, 623);
  let hidden = 0;
  for (const b of ctx.out) {
    const d = b.detail || {};
    const note = b.eligibility?.note;
    const fields = [b.summary, b.note, b.requiresNote, d.about, d.aboutList?.lead, ...(d.aboutList?.items || []), ...(b.eligibility?.items || []),
      ...(note?.items ? [note.lead, ...note.items, note.after] : [note]), d.coversList?.lead, ...(d.coversList?.items || []), ...(d.steps || []), ...(d.documents || []), ...(d.tips || [])];
    for (const text of fields.filter(Boolean)) {
      assert.equal(ui.sentences(text).join(""), text, b.id);
      const html = ui.prose(text, { inline: true });
      assert.equal(words(html), words(text), b.id);
      for (const rest of rests(html)) {
        hidden++;
        assert.doesNotMatch(ui.sentences(text).filter((s) => rest.includes(words(s))).join(" "), /\b(not|cannot|must|only|except|unless|before|within|deadline|sauf|seulement|doit|avant|délai)\b|n['’]t\b/i, b.id);
      }
    }
  }
  assert.ok(hidden > 0);
});
