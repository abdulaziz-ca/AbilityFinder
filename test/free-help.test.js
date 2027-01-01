"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const freeHelp = require("../public/freeHelp.js");
const { t } = require("../public/i18n.js");

const ROOT = path.join(__dirname, "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const data = vm.runInNewContext(`${read("public", "data.js")}\n;({ BENEFITS, HELP_ORGS, HELP_CATEGORIES })`);
const orgs = JSON.parse(JSON.stringify(data.HELP_ORGS));
const byId = new Map(orgs.map((o) => [o.id, o]));
const benefits = new Map(data.BENEFITS.map((b) => [b.id, b]));
const research = [...JSON.parse(read("research", "2026-12-free-help", "helpers.json")),
  ...JSON.parse(read("research", "2026-12-free-help", "alberta-clinics.json"))];
const factsFor = (id) => research.find((h) => h.id === id || h.existingIds.includes(id));
const rows = Object.entries(freeHelp.PROGRAM_HELP);

test("every PROGRAM_HELP program and helper id exists", () => {
  for (const [program, entry] of rows) {
    assert.ok(benefits.has(program), `program ${program}`);
    for (const id of [...(entry.forms || []), ...(entry.appeals || [])]) assert.ok(byId.has(id), `${program}: ${id}`);
    for (const gap of [entry.formsGap, entry.appealsGap]) if (gap) assert.notEqual(t(`fh.gap.${gap}`, "en"), `fh.gap.${gap}`);
  }
});

test("every helper has a unique id, a source URL, a verified date and a known category", () => {
  assert.equal(byId.size, orgs.length);
  for (const org of orgs) {
    assert.match(org.url, /^https:\/\//, org.id);
    assert.match(org.verified, /^\d{4}-\d{2}-\d{2}$/, org.id);
    assert.ok(data.HELP_CATEGORIES.some((c) => c.cat === org.cat), org.id);
    if (org.verified === "2026-12-28") assert.ok(factsFor(org.id) || org.id === "manitoba-human-rights-commission-mb", `${org.id} was not read`);
  }
});

test('"free" appears only where the helper research says so', () => {
  for (const org of orgs) {
    const said = factsFor(org.id)?.free;
    if (org.cost === "free") assert.equal(said, "yes", org.id);
    const text = [org.name, org.summary, org.serves, org.costText].join(" ").replace(/not free/g, "");
    if (/\bfree\b|gratuit/i.test(text) && !/free interpretation/i.test(text)) assert.ok(["yes", "income-tested"].includes(said), `${org.id}: ${text}`);
    if (said === "no") assert.doesNotMatch(text, /\bfree\b|gratuit/i, org.id);
  }
  assert.equal(byId.get("student-legal-assistance-calgary").costText, "One-time $50 fee. Low income.");
});

test("an appeals group only holds helpers whose page names the appeal, or says to ask", () => {
  const label = { aish: /AISH/, adap: /AISH/, "ab-income-support": /Income Support/, "cpp-disability": /CPP|Canada Pension Plan/ };
  for (const [program, entry] of rows) {
    for (const id of entry.appeals || []) {
      const org = byId.get(id);
      const named = org.helps.appeals || [];
      const issues = org.helps.issues || [];
      assert.ok(named.length || issues.length, `${program}: ${id}`);
      if (label[program]) assert.ok([...named, ...issues].some((x) => label[program].test(x)), `${program}: ${id} does not name it`);
      if (named.length) continue;
      const html = freeHelp.rowHtml(org, { t, lang: "en", today: "2026-12-28", programId: program });
      assert.match(html, /Helps with [^<]+ issues\. Ask if they can help with an appeal\./, `${program}: ${id}`);
    }
  }
  assert.equal(t("fh.note.adap", "en"), "These clinics name AISH. Ask if they also help with ADAP.");
  assert.equal(freeHelp.PROGRAM_HELP.adap.appealsNote, "adap");
});

test("Alberta AISH shows each region, area first", () => {
  const found = freeHelp.forGuide(benefits.get("aish"), "AB", orgs);
  const appeals = found.groups.find((g) => g.key === "appeals").orgs;
  assert.deepEqual(appeals.map((o) => o.serves.split(/[ ,]/)[0]), ["Edmonton", "Calgary", "Southern", "Central"]);
  for (const [program] of rows) for (const province of ["AB", "BC", null]) {
    for (const group of freeHelp.forGuide(benefits.get(program), province, orgs).groups) assert.ok(group.orgs.length <= (province === "AB" ? 4 : 3));
  }
});

test("no string pairs Legal Aid Alberta with AISH", () => {
  const sources = ["data.js", "orgs-data.js", "grants-data.js", "i18n.js", "topics.js", "appeals.js", "payments.js", "moving.js", "helping.js", "practitioners.js", "afterDtc.js", "turning65.js", "reasons.js", "helpToday.js", "sharePack.js", "letter.js", "tribunal.js", "app.js", "freeHelp.js", "changelog.js"].map((f) => read("public", f));
  sources.push(read("src", "benefits-context.js"), read("src", "index.js"));
  for (const source of sources) {
    for (const line of source.split("\n")) {
      for (const string of line.match(/"(?:[^"\\]|\\.)*"|`[^`]*`/g) || []) {
        if (/Legal Aid Alberta/i.test(string)) assert.doesNotMatch(string, /AISH|income.support/i, string.slice(0, 200));
      }
    }
  }
  const legalAid = byId.get("legal-aid-ab");
  assert.doesNotMatch(JSON.stringify(legalAid), /AISH|income.support/i);
  assert.equal(legalAid.costText, "Most services are not free. Ask about the cost first.");
});

test("Newfoundland and Labrador 211 numbers are labelled by what they are", () => {
  // Numbers sit in a no-wrap span; the label around them is what matters here.
  const html = freeHelp.contactLinks(byId.get("nl-211"), t, "en").replace(/<span class="fh-n">([^<]*)<\/span>/g, "$1");
  assert.match(html, /href="tel:18552769072"[^>]*>[^<]*1-855-276-9072 \(also video relay, VRS\)</);
  assert.match(html, />Video relay \(VRS\) on the toll-free line</);
  // No official page confirms 1-855-405-7446 for this province, only for others, so it is not listed.
  assert.doesNotMatch(html, /405-7446/);
  assert.doesNotMatch(html, /href="sms:/);
});

test("a notice is hidden once its date has passed", () => {
  const clinic = byId.get("dabc-law-clinic");
  assert.match(freeHelp.cardHtml(clinic, { t, lang: "en", today: "2027-03-31" }), /closed since August 1, 2026/);
  assert.doesNotMatch(freeHelp.cardHtml(clinic, { t, lang: "en", today: "2027-04-01" }), /closed since/);
  assert.doesNotMatch(JSON.stringify(orgs), /January 4|holiday closure/i);
});

test("a helper the guide already names is not repeated, and municipal guides get 2-1-1 only", () => {
  const eclc = byId.get("eclc");
  assert.ok(freeHelp.alreadyNamed({ detail: { tips: ["Call 780-702-1725."] } }, eclc));
  assert.ok(!freeHelp.alreadyNamed(benefits.get("aish"), eclc));
  const city = data.BENEFITS.find((b) => b.level === "Calgary");
  const found = freeHelp.forGuide(city, "AB", orgs);
  assert.equal(found.municipal, true);
  assert.deepEqual(found.groups, []);
  const html = freeHelp.sectionHtml(city, { province: "AB", orgs, t, today: "2026-12-28", open: true });
  assert.match(html, /^<details class="free-help"><summary>/);
  assert.match(html, /data-helper="ab-211"/);
});

test("the static AISH guide carries the section and no free label on a paid clinic", () => {
  const page = read("public", "guides", "aish.html");
  assert.match(page, /<details class="k-more g-row g-help free-help"><summary><h3 class="k-more-t">Free help near you<\/h3><\/summary>/);
  assert.match(page, /data-helper="student-legal-assistance-calgary"[\s\S]{0,400}One-time \$50 fee\. Low income\./);
  assert.match(read("public", "guides", "sk-said.html"), /We found no published free help with SAID forms\. Start with 211 Saskatchewan\./);
});
