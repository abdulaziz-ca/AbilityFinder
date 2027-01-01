"use strict";
// One regression test per defect in the v253-257 review (items 1-16, A-D).
// Items 13 and 14, and the on-screen parts of 15, 16, C and D, are also in e2e.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const app = read("public", "app.js");
const topics = read("public", "topics.js");
const tracker = require("../public/applications.js");
const State = require("../public/stateManager.js");

function appContext() {
  const classList = { contains: () => false, toggle() {}, add() {}, remove() {} };
  const context = {
    console, setTimeout, clearTimeout, TextEncoder, URL, URLSearchParams, Intl, Map, Set, Promise, structuredClone,
    Blob: function Blob() {}, navigator: {}, history: { pushState() {}, replaceState() {} }, location: {},
    window: { location: { search: "" }, addEventListener() {}, open() {}, matchMedia: () => ({ matches: false }) },
    document: {
      addEventListener() {}, querySelector: () => null, querySelectorAll: () => [],
      documentElement: { classList, setAttribute() {}, getAttribute: () => null }, body: { classList },
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  };
  context.window.window = context.window;
  context.window.document = context.document;
  context.globalThis = context;
  vm.createContext(context);
  for (const file of ["dbManager.js", "stateManager.js", "icons.js", "i18n.js", "data.js", "changelog.js", "grants-data.js", "orgs-data.js",
    "resultsGroups.js", "programStatus.js", "topicIndex.js", "topics.js", "appeals.js", "payments.js", "moving.js", "helping.js", "practitioners.js", "afterDtc.js", "turning65.js", "reasons.js", "helpToday.js", "sharePack.js", "letter.js", "tribunal.js", "freeHelp.js", "applications.js", "backup.js", "app.js"]) {
    vm.runInContext(read("public", file), context, { filename: file });
  }
  return context;
}
const context = appContext();
const run = (code) => vm.runInContext(code, context);
const meta = (id) => run(`BENEFIT_META[${JSON.stringify(id)}]`);
const NOW = "2026-12-28";
const sent = (id, sentOn, today = NOW) => tracker.nextStep({
  stage: "submitted", sentOn, followUp: meta(id).followUp, waitText: meta(id).wait,
  waitDays: run(`waitToDays(BENEFIT_META[${JSON.stringify(id)}].wait)`),
}, today);

test("1: an emergency repair applicant is never told to wait a year", () => {
  const step = sent("ns-housing-repair-accessibility", "2026-10-01", "2026-12-31");
  assert.deepEqual([step.key, step.urgency, step.due], ["urgent", "check", null]);
  assert.match(step.params.wait, /emergency, contact the program now.*1 to 3 days.*3 to 12 months/);
});

test("1: a wait with branches we cannot tell apart gets no date", () => {
  for (const id of ["ns-housing-repair-accessibility", "nl-mtap", "quebec-equimobilite", "gatineau-echo",
    "nl-direct-home-services", "waterloo-homemaking-support", "dawson-creek-leisure-access", "toronto-welcome-policy",
    "on-parking-permit", "handydart-translink", "rdsp", "parking-placard", "grandeprairie-aish-pass"]) {
    assert.equal(sent(id, "2026-10-01").due, null, id);
  }
  for (const wait of ["1 to 3 days; 3 to 12 months otherwise", "2 weeks online, 7 weeks in person", "3 weeks after the deadline"]) {
    assert.equal(run(`waitToDays(${JSON.stringify(wait)})`), null, wait);
  }
});

test("2: Quebec basic income says who gets which return, and the two exceptions", () => {
  for (const words of [/envoyez au ministre votre déclaration de revenus de l’année précédente/, /celle de votre conjoint/,
    /état assermenté/, /violence de votre conjoint/, /réduire votre revenu de base/]) assert.match(topics, words);
});

test("3: the grant keeps its closing terms, and closing day is not an instruction to apply", () => {
  const dates = run('BENEFIT_DATES["ns-seniors-care-grant"]');
  const before = tracker.nextStep({ stage: "gathering", dates }, "2026-12-30");
  assert.equal(before.key, "apply");
  assert.match(before.params.cutoff, /4 pm.*postmarked/);
  const day = tracker.nextStep({ stage: "gathering", dates }, "2026-12-31");
  assert.equal(day.key, "cutoff");
  assert.match(day.params.cutoff, /received by 4 pm/);
  assert.match(run('benefitDateEvent(BENEFITS.find(b => b.id === "ns-seniors-care-grant"), BENEFIT_DATES["ns-seniors-care-grant"][0]).desc'), /4 pm/);
});

test("4: Alberta clocks start at notice, and 12 months is for denied applicants", () => {
  for (const text of [...["aish", "adap"].map(id => run(`AbilityFinderAppeals.guideHtml("${id}", "en", () => "")`)), topics]) {
    assert.match(text, /30 days of notice of the decision and your right to appeal/);
    assert.match(text, /application was denied, you have 12 months from notice of the first decision/);
    assert.match(text, /cannot do this while an appeal is underway/);
    assert.doesNotMatch(text, /from when you are told|12 months from the first decision/);
  }
});

test("5 and 8: ODSP monthly claims, up-front help and work-cost approval stay apart", () => {
  const guide = JSON.stringify(run('BENEFITS.find(b => b.id === "on-odsp-employment-supports").detail.aboutList'));
  for (const text of [topics, guide]) {
    assert.match(text, /Each month you report earnings, deduct licensed child care in full or up to \$600/);
    assert.match(text, /up to \$600 per child in 12 months for unlicensed/i);
    assert.match(text, /approv(ed|al) first.*(can’t get other funds|cannot claim costs if you can get other funding)/i);
  }
});

test("6: partners who lived together report social assistance on the higher net income", () => {
  assert.match(topics, /the one with the higher net income reports all the payments/);
  assert.match(topics, /does not apply to workers’ compensation/);
});

test("7: day waits give a check-in date that is never early", () => {
  assert.equal(tracker.checkIn("2026-12-28", { days: 45 }), "2027-02-12");
  // 14 weekdays plus 3 for holidays from Thursday 1 October, then the day after.
  assert.equal(tracker.checkIn("2026-10-01", { businessDays: 14 }), "2026-10-27");
  const early = sent("sk-housing-benefit", "2026-10-01", "2026-10-26");
  assert.deepEqual([early.key, early.due], ["checkDate", "2026-10-27"]);
  const late = sent("sk-housing-benefit", "2026-10-01", "2026-12-31");
  assert.deepEqual([late.key, late.urgency], ["contact", "check"]);
  assert.match(late.params.rule.action, /contact the Saskatchewan Housing Corporation/);
  const words = run('I18N.en["apps.step.timing"] + I18N.fr["apps.step.timing"]');
  assert.doesNotMatch(words, /Nothing to do yet|Rien à faire/);
});

test("9: BC 211 hours are the same everywhere", () => {
  const local = run('JSON.stringify(BENEFITS.find(b => b.id === "local-supports").detail)');
  assert.equal(local.split("9 a.m. to 9 p.m., every day, including holidays").length - 1, 2);
  assert.doesNotMatch(local, /excluding( statutory)? holidays|Monday to Friday/);
});

test("10: a refusal-only service is never offered with the form", () => {
  const help = require("../public/freeHelp.js");
  const research = JSON.parse(read("research", "2026-12-free-help", "helpers.json"));
  for (const [program, entry] of Object.entries(help.PROGRAM_HELP)) {
    for (const id of entry.forms || []) {
      const facts = research.find((h) => h.id === id || h.existingIds.includes(id));
      if (facts) assert.ok(facts.topics.forms, `${program}: ${id} has no published form help`);
    }
  }
  assert.ok(!JSON.stringify(Object.values(help.PROGRAM_HELP).map((e) => e.forms || [])).includes("ns-sci"));
});

test("11: the free B.C. ID on giving up a licence keeps its exception", () => {
  assert.match(topics, /No charge if you give up your driver’s licence by choice\. This does not apply if you surrender it for not meeting/);
});

test("12: a changed date updates the same calendar event", () => {
  const ics = (date, now) => run(`buildCalendarIcs([benefitDateEvent(BENEFITS[0], { kind: "deadline", date: ${JSON.stringify(date)}, label: "L", text: "T" })], new Date(${JSON.stringify(now)}))`);
  const first = ics("2027-06-30", "2026-12-28T12:00:00Z"), second = ics("2027-07-31", "2026-12-28T12:00:05Z");
  const value = (text, key) => new RegExp(`^${key}:(.*)$`, "m").exec(text)[1].trim();
  assert.equal(value(first, "UID"), value(second, "UID"));
  assert.ok(Number(value(second, "SEQUENCE")) > Number(value(first, "SEQUENCE")));
  assert.match(second, /^LAST-MODIFIED:20261228T120005Z/m);
  assert.doesNotMatch(app, /uid: `[^`]*\$\{(date|icsDate\()/);
  for (const [id, dates] of Object.entries(run("BENEFIT_DATES"))) {
    const keys = dates.map((d) => d.purpose || d.kind);
    assert.equal(new Set(keys).size, keys.length, `${id}: two dates would share one event`);
  }
  for (const lang of ["en", "fr"]) assert.match(run(`I18N.${lang}["renew.hint"]`), /remove the old one|supprimez l’ancien/);
});

test("13: a guide section waits for the guide to render", () => {
  assert.match(app, /view === "detail" && pendingGuideSection\) focusGuideSection/);
  assert.match(app, /addEventListener\("popstate", \(e\) => \{\s*pendingGuideSection = null;/);
});

test("14: the boot history entry keeps the topic, and the new views are restorable", () => {
  assert.ok(app.includes("history.replaceState({ ...homeEntry, ...kept, view, stepIndex, detailId, topicId }, \"\");"));
  for (const view of ["backup", "summary", "applications", "topic"]) assert.match(read("public", "stateManager.js"), new RegExp(`const VIEWS = .*"${view}"`));
});

test("15: a province with no matching helper says so", () => {
  const html = run('helpKind = "appeals"; helpWay = "asl"; const out = renderHelpDirectory("ON"); helpKind = helpWay = ""; out');
  assert.match(html, /<p class="fh-none" role="status">No helper matches these filters\./);
});

test("16: the renewal field and storage share one upper limit", () => {
  const max = State.renewalLimit(new Date(2026, 11, 28));
  assert.equal(max, "2056-12-28");
  assert.equal(State.renewalLimit(new Date(2028, 1, 29)), "2058-02-28");
  assert.match(app, /max="\$\{maxDate\}"/);
  for (const lang of ["en", "fr"]) assert.match(run(`I18N.${lang}["renew.invalid"]`), /\{min\}.*\{max\}/);
});

test("A-D: passphrase form, download lifetime, skipped count and summary links", () => {
  assert.equal(app.split('.normalize("NFC")').length - 1, 3);
  assert.match(read("public", "backup.js"), /passphrase\.normalize\("NFC"\)/);
  const revokes = [...app.matchAll(/revokeObjectURL\(url\), (\d+)\)/g)].map((m) => m[1]);
  assert.deepEqual(revokes, ["60000", "60000", "60000"]);
  assert.match(app, /if \(info\.dropped > 0\) lines\.push/);
  assert.match(app, /aria-label="\$\{t\("summary\.page"\)\}: \$\{reqEscape\(b\.name\)\}"/);
  assert.equal(require("../public/backup.js").build.length, 1);
});

test("changelog revision 19 lists only records whose shown facts changed", () => {
  const ids = run("DATA_CHANGELOG.find(e => e.revision === 19).changes.map(c => c.recordId)");
  for (const id of ["ns-housing-repair-accessibility", "sk-housing-benefit", "ns-seniors-care-grant"]) assert.ok(ids.includes(id), id);
  for (const id of ["gatineau-echo", "rdsp", "parking-placard", "london-ontario-renovates"]) assert.ok(!ids.includes(id), id);
});
