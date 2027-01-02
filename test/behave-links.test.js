"use strict";
// Answers, tabs, downloads and dates that behave as people expect (behave 1-10), and the
// addresses, pictures and error words that go with them (links 1-8). The on-screen halves
// are in e2e/behave-links.spec.js.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const read = (...p) => fs.readFileSync(path.join(ROOT, ...p), "utf8");
const { benefitPage, publishableBenefits, sitePage, SITE_PAGES, topicPage, guideIndex } = require("../scripts/gen-guide-pages");
const { TOPICS } = require("../public/topics.js");
const { t } = require("../public/i18n.js");
const Backup = require("../public/backup.js");
const qr = require("../scripts/make-qr.js");
const pack = require("../public/sharePack.js");
const same = (actual, expected, note) => assert.deepEqual(JSON.parse(JSON.stringify(actual)), expected, note);

function appContext() {
  const classList = { contains: () => false, toggle() {}, add() {}, remove() {} };
  const context = {
    console, setTimeout, clearTimeout, TextEncoder, URL, URLSearchParams, Intl, Map, Set, Promise, structuredClone,
    Blob: function Blob() {}, navigator: {}, history: { pushState() {}, replaceState() {} }, location: {},
    window: { location: { search: "" }, addEventListener() {}, open() {}, matchMedia: () => ({ matches: false }) },
    document: {
      addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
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
  const run = (code) => vm.runInContext(code, context);
  run("notifyStateChange = () => {}; storageNotice = () => {};");
  return { context, run };
}
const PERSON = `answers = { ...BLANK(), forWho: "self", ageBand: "19to59", ageGroup: "adult", province: "AB", city: "Calgary",
  disabilities: ["physical"], dtcStatus: "approved", receives: ["aish"], income: "low" };
  confirmedFacts = { a: true }; progress = { aish: "submitted" };`;
const FOR_WHO = `STEPS.find((s) => s.key === "forWho")`;

/* ---- behave ---- */
test("1: another person starts clean after a yes, and Cancel keeps everything", () => {
  const { context, run } = appContext();
  let asked = [], reply = false;
  context.window.confirm = (text) => { asked.push(text); return reply; };
  run(PERSON);
  const before = run("JSON.stringify([answers, confirmedFacts, progress])");
  assert.equal(run(`applyWizardSelection(${FOR_WHO}, "child")`), false);
  assert.equal(run("JSON.stringify([answers, confirmedFacts, progress])"), before);
  same(asked, [t("wiz.confirmPerson", "en")]);
  reply = true;
  assert.equal(run(`applyWizardSelection(${FOR_WHO}, "child")`), true);
  same(run("answers"), { ...JSON.parse(run("JSON.stringify(BLANK())")), forWho: "child", province: "AB", city: "Calgary" });
  same(run("[confirmedFacts, progress]"), [{}, { aish: "submitted" }]);
  // The same choice again, or a first choice, asks nothing.
  asked = [];
  run(`applyWizardSelection(${FOR_WHO}, "child"); applyWizardSelection(${FOR_WHO}, "self")`);
  assert.equal(asked.length, 0);
  assert.equal(run("answers.forWho"), "self");
  for (const lang of ["en", "fr"]) assert.doesNotMatch(t("wiz.confirmPerson", lang), /—/);
});

test("2: after a conflict this tab stops writing and says so, without a reload", async () => {
  const { context, run } = appContext();
  let writes = 0, reloads = 0;
  const notices = [];
  context.window.location.reload = () => { reloads++; };
  context.note = (v) => notices.push(v);
  context.write = () => { writes++; };
  run("storageNotice = (blocked) => note([blocked, saveConflict]); AbilityFinderDB.saveState = async () => { write(); AbilityFinderDB.lastWriteConflict = true; return false; }");
  assert.equal(await run("saveState()"), false);
  // Even if a later write could pass, this tab holds older answers.
  run("AbilityFinderDB.saveState = async () => { write(); AbilityFinderDB.lastWriteConflict = false; return true; }");
  assert.equal(await run("saveState()"), false);
  assert.equal(writes, 1, "nothing more is written from the stale tab");
  assert.equal(reloads, 0, "the page is not reloaded under the person");
  same(notices, [[true, true], [true, true]]);
});

test("2: the notice stays, has a Reload button and follows the page language", () => {
  const { context, run } = appContext();
  const app = read("public", "app.js");
  let note = null;
  const make = (tag) => ({ tag, kids: [], listeners: {}, textContent: "", setAttribute(k, v) { this[k] = v; },
    append(...k) { this.kids.push(...k); }, addEventListener(type, f) { this.listeners[type] = f; },
    querySelector(want) { return this.kids.find((k) => k.tag === want) || null; }, remove() { note = null; } });
  let reloads = 0;
  context.window.location.reload = () => { reloads++; };
  context.document.createElement = make;
  context.document.getElementById = (id) => id === "storageNote" ? note : id === "app" ? { before(el) { note = el; } } : null;
  run(app.slice(app.indexOf("function storageNotice("), app.indexOf("\n}", app.indexOf("function storageNotice(")) + 2));
  run("storageNotice(true)");
  assert.equal(note.querySelector("button"), null);
  run("saveConflict = true; storageNotice(true); storageNotice(false)");
  assert.equal(note.role, "alert");
  assert.equal(note.querySelector("p").textContent, t("storage.conflict", "en"));
  run('LANG = "fr"; storageNotice(false)');
  assert.equal(note.querySelector("button").textContent, "Recharger");
  note.querySelector("button").listeners.click();
  assert.equal(reloads, 1);
});

test("3: only the current pack is required; an old program's pack is set apart with a retry", async () => {
  const { context, run } = appContext();
  run(PERSON);
  // Tests load the whole catalogue at once, so give one program a pack of its own.
  const row = "ns-seniors-care-grant";
  run(`CATALOGUE_INDEX.find((r) => r[0] === "${row}")[2] = "NS"`);
  run(`progress = { aish: "submitted", "${row}": "waiting" }; view = "results"`);
  same(run("packsForView()"), ["AB"]);
  assert.ok(run("extraPacksForView()").includes("NS"));
  run('view = "applications"');
  same(run("packsForView()"), []);
  // data.js holds every program in tests, so stand in for a browser with one pack.
  context.need = [];
  run('missingPacks = (provs) => [...new Set(provs)].filter((p) => p === "NS"); ensurePacks = (p) => { need.push(p[0]); return new Promise(() => {}); };');
  context.setTimeout = (f) => { setImmediate(f); return 1; };
  await run('settleExtraPacks(["NS"])'); // stalls for ever, yet the page goes on
  assert.ok(run('packsSetAside.has("NS")'));
  const html = run("missingPacksHtml()");
  assert.match(html, /data-pack-retry/);
  assert.match(html, /Nova Scotia/);
  assert.match(html, /still saved on this device/);
  await run('packRequests.set("NS", 1); render = () => {}; retryPacks()');
  assert.equal(run('packRequests.has("NS") || packsSetAside.has("NS")'), false, "retry asks for the file again");
  assert.match(run('progress = { "' + row + '": "waiting" }; renderApplications()'), /data-pack-retry/);
  assert.doesNotMatch(run("renderApplications()"), new RegExp(t("apps.empty", "en").slice(0, 30)));
});

test("4: an unfinished edit is never saved, and leaving it restores answers and facts", () => {
  const { run } = appContext();
  run(PERSON);
  run('editingReturn = true; editBefore = { answers: cloneAnswers(), confirmedFacts }; view = "wizard";');
  run('applyWizardSelection(STEPS.find((s) => s.key === "disabilities"), "learning")');
  same(run("answers.disabilities"), ["physical", "learning"]);
  same(run("persistentState().answers.disabilities"), ["physical"]);
  assert.match(read("public", "app.js"), /confirmedFacts: editBefore \? editBefore\.confirmedFacts : confirmedFacts/);
  run("dropDraft()");
  same(run("[answers.disabilities, confirmedFacts, editingReturn, editBefore]"), [["physical"], { a: true }, false, null]);
  // Done keeps the change.
  run('editingReturn = true; editBefore = { answers: cloneAnswers(), confirmedFacts }; applyWizardSelection(STEPS.find((s) => s.key === "disabilities"), "learning"); endEdit(); dropDraft();');
  same(run("persistentState().answers.disabilities"), ["physical", "learning"]);
  const app = read("public", "app.js");
  const back = app.slice(app.indexOf('window.addEventListener("popstate"'), app.indexOf('window.addEventListener("popstate"') + 900);
  assert.match(back, /if \(!editing\) dropDraft\(\)/);
  // A full reset or an opened backup can never bring a draft's old answers back.
  for (const m of app.matchAll(/\n( *)(?!let )(.*)answers = BLANK\(\);/g)) {
    assert.match(app.slice(m.index - 400, m.index + m[0].length), /endEdit\(\);/, m[0].trim());
  }
});

test("5: the printed plan has the other groups under their own headings with what is left to check", () => {
  const { run } = appContext();
  run(PERSON);
  const html = run(`(() => {
    const b = BENEFITS.filter((x) => x.level === "Alberta" && x.source && x.id !== "aish");
    const needs = [{ text: "A remaining check" }];
    return renderPrintActionPlan([{ b: b[0], r: { needs: [], status: "ready" } }], [],
      [{ b: b[1], r: { needs, status: "almost" }, situation: "you rent your home", situationFr: "vous louez" }, { b: b[0], r: { needs: [] }, situation: "x", situationFr: "x" }],
      [{ b: b[2], r: { needs, status: "almost" }, reason: "dtc" }]);
  })()`);
  const [main, ...others] = html.split('<section class="print-others">');
  assert.equal(others.length, 2);
  const names = run("BENEFITS.filter((x) => x.level === 'Alberta' && x.source && x.id !== 'aish').slice(0, 3).map((b) => reqEscape(b.name))");
  assert.ok(main.includes(names[0]) && others[0].includes(names[1]) && others[1].includes(names[2]));
  assert.ok(!others[0].includes(`>${names[0]}<`), "a program in the main list is not printed twice");
  for (const [i, key] of ["grp.g2", "grp.g3"].entries()) {
    assert.ok(others[i].includes(`<h2>${t(key, "en")} (1)</h2>`), key);
    assert.match(others[i], /A remaining check/);
  }
  assert.ok(others[0].includes("If you rent your home") && others[1].includes(t("grp.g3Dtc", "en")));
  assert.match(read("public", "app.js"), /renderPrintActionPlan\(groups\.g1, groups\.paused, groups\.g2, groups\.g3\)/);
});

test("Canada-wide results show only national grants and helpers, unlike standalone directories", () => {
  const { run } = appContext();
  run(`${PERSON} answers.province = "other"; answers.city = null;`);
  const html = run("renderResults()");
  const grants = [...html.matchAll(/data-result-grant="([^"]+)"/g)].map((m) => m[1]);
  const helpers = [...html.matchAll(/data-helper="([^"]+)"/g)].map((m) => m[1]);
  assert.ok(grants.includes("dog-guides"));
  assert.ok(helpers.includes("rdsp-helpline"));
  assert.ok(run(`(${JSON.stringify(grants)}).every(id => GRANTS_DIRECTORY.find(g => g.id === id).coverage.includes("CA"))`));
  assert.ok(run(`(${JSON.stringify(helpers)}).every(id => HELP_ORGS.find(o => o.id === id).coverage.includes("CA"))`));
  assert.match(run("renderGrants()"), /data-grant-id="easter-seals-ab"/);
  assert.equal([...run("renderFreeHelpPage()").matchAll(/data-helper=/g)].length, run("HELP_ORGS.length"));
});

test("Canada-wide action plans omit tracked provincial programs without removing them from Applications", () => {
  const { run } = appContext();
  run(`${PERSON} answers.province = "other"; answers.city = null; answers.receives = [];
    progress = { aish: "submitted", dtc: "submitted" };`);
  const plan = run("renderPrintActionPlan([])");
  for (const [id, printed] of [["aish", false], ["dtc", true]]) {
    const name = run(`reqEscape(BENEFITS.find(b => b.id === "${id}").name)`);
    assert.equal(plan.includes(`<h2>${name}</h2>`), printed, id);
    assert.ok(run("renderApplications()").includes(`data-app="${id}"`), id);
  }
});

test("changing province clears same-name cities except the shared border city", () => {
  const { run } = appContext();
  run("ensurePacks = async () => {};");
  for (const [from, to, city, expected] of [
    ["AB", "QC", "Beaumont", null], ["NS", "QC", "Amherst", null],
    ["AB", "AB", "Beaumont", "Beaumont"], ["AB", "SK", "Lloydminster", "Lloydminster"],
    ["SK", "AB", "Lloydminster", "Lloydminster"], ["SK", "other", "Lloydminster", null],
  ]) {
    run(`answers.province = "${from}"; answers.city = "${city}";`);
    assert.ok(run(`applyWizardSelection(STEPS.find(s => s.id === "residency"), "${to}")`));
    assert.equal(run("answers.city"), expected, `${city}: ${from} to ${to}`);
  }
});

test("French results translate standard city and area reasons and mark custom English reasons", () => {
  const { run } = appContext();
  run(`${PERSON} LANG = "fr";`);
  const reasons = () => [...run("renderResults()").matchAll(/<span class="why"[^>]*>[^<]+<\/span>/g)].map(m => m[0]);
  const ab = reasons();
  assert.ok(ab.includes('<span class="why">Lieu de résidence exigé pour ce programme local : Hinton.</span>'));
  assert.ok(ab.includes('<span class="why">Ce programme est destiné aux résidents de la région de Spruce Grove qui remplissent ses conditions.</span>'));
  assert.ok(ab.includes('<span class="why" lang="en">This is a Town of Cochrane program.</span>'));
  run('answers.province = "QC"; answers.city = "Montréal"; answers.receives = [];');
  assert.ok(reasons().includes('<span class="why">Ce programme local est destiné aux résidents de la région suivante : Côte-de-Beaupré.</span>'));
  run(`${PERSON} LANG = "en";`);
  assert.ok(reasons().includes('<span class="why">This is a local program for Hinton residents.</span>'));
});

test("6: a page left open past midnight is drawn again, unless a field is in use", () => {
  const { context, run } = appContext();
  let drawn = 0, busy = null;
  const body = {}, heading = { matches: () => false }, root = {
    contains: (el) => el === busy, querySelectorAll: (s) => s === "input" ? root.inputs : [], querySelector: () => null, inputs: [],
  };
  context.count = () => { drawn++; };
  context.document.querySelector = (s) => /appsRoot|phone-sheet/.test(s) ? root : null;
  context.document.activeElement = body;
  run('render = () => { count(); appsShownDay = isoToday(); }; view = "applications"; appsShownDay = isoToday(); refreshAppsDay()');
  assert.equal(drawn, 0, "same day: nothing happens");
  const open = (input) => ({ validity: {}, dataset: { trackDate: "aish" }, value: "", getAttribute: () => null, matches: () => true, ...input });
  for (const input of [open({ value: "2026-01-02" }), open({ validity: { badInput: true } }), open({ getAttribute: () => "true" })]) {
    root.inputs = [input];
    run('appsShownDay = "2020-01-01"; appsPatchedDay = null; refreshAppsDay()');
    assert.equal(drawn, 0, "an unsaved date is never replaced");
  }
  root.inputs = [];
  busy = context.document.activeElement = heading;
  run("appsPatchedDay = null; refreshAppsDay()");
  assert.equal(drawn, 0, "a control in use keeps its focus");
  busy = null; context.document.activeElement = body;
  run("refreshAppsDay()");
  assert.equal(drawn, 1);
  assert.equal(run("appsShownDay === isoToday()"), true);
  assert.match(read("public", "app.js"), /addEventListener\("visibilitychange"/);
});

test("7: a backup keeps each choice once and never a 'none' beside a real one", () => {
  const exclusive = { situation: ["none"], receives: ["none", "unsure"], disabilities: [] };
  const tidy = (answers) => Backup.tidyAnswers(answers, exclusive);
  same(tidy({ situation: ["rent", "none", "rent"], receives: ["unsure", "aish", "none"], disabilities: ["physical", "physical"], income: "low" }),
    { answers: { situation: ["rent"], receives: ["aish"], disabilities: ["physical"], income: "low" }, changed: true });
  same(tidy({ receives: ["unsure", "none"] }), { answers: { receives: ["unsure"] }, changed: true });
  const clean = { situation: ["none"], receives: ["aish", "cppd"], disabilities: null };
  same(tidy(clean), { answers: clean, changed: false });
  const { run } = appContext();
  const multi = run(`STEPS.filter((s) => s.type === "multi" && s.exclusive).map((s) => s.key)`);
  assert.ok(multi.length >= 2);
  assert.match(read("public", "app.js"), /if \(tidy\.changed\) lines\.push\(b\("tidied"\)\)/);
  for (const lang of ["en", "fr"]) assert.notEqual(t("backup.tidied", lang), "backup.tidied");
});

test("8: a program the person already gets says so before its match", () => {
  const { run } = appContext();
  run(PERSON);
  run('receivedIds = () => ["aish"]; visibleSteps().forEach((s) => { if (!stepAnswered(s)) answers[s.key] = s.type === "multi" ? [stepOptions(s)[0].value] : (stepOptions(s)[0]?.value ?? "x"); });');
  const guide = (id) => run(`renderGuideBody(BENEFITS.find((x) => x.id === "${id}"))`);
  const html = guide("aish"), at = [t("guide.have", "en"), t("guide.haveCheck", "en"), "data-fact-status"].map((s) => html.indexOf(s));
  assert.ok(at[0] > 0 && at[0] < at[1] && at[1] < at[2], at.join());
  assert.ok(!guide("dtc").includes(t("guide.have", "en")));
  assert.equal(t("guide.have", "en"), "You said you already get this.");
  assert.match(t("guide.haveCheck", "fr"), /nouvelle demande/);
});

test("9: search reads apostrophes, curly quotes and spaces alike, and a swapped pair as one slip", () => {
  const { run } = appContext();
  const forms = ["credit d impot", "crédit d'impôt", "crédit d’impôt", "credit dʼimpot", "crédit d`impôt"].map((s) => run(`searchFold(${JSON.stringify(s)})`));
  assert.equal(new Set(forms).size, 1, forms.join(" | "));
  const found = (q) => run(`browseQuery = ${JSON.stringify(q)}; browseFiltered().map((b) => b.id)`);
  assert.ok(found("credit d impot").length > 0);
  same(found("credit d impot"), JSON.parse(JSON.stringify(found("crédit d’impôt"))));
  assert.equal(run('editDistance("parikng", "parking", 2)'), 1);
  assert.equal(run('editDistance("parking", "parking", 2)'), 0);
  assert.equal(run('editDistance("parkin", "parking", 2)'), 1);
  assert.ok(run('editDistance("abcdef", "uvwxyz", 2)') > 2);
  assert.equal(run('browseQuery = "parikng"; browseSuggestion()'), "parking");
});

test("10: dates and money the app writes follow the page language; record text does not", () => {
  const { run } = appContext();
  const plain = (s) => String(s).replace(/[\u00a0\u202f]/g, " ");
  const made = (code) => plain(run(code));
  run('LANG = "en"');
  assert.equal(made("money(1234)"), "$1,234");
  assert.match(made('formatBenefitDate({ date: "2027-03-05" })'), /March 5, 2027/);
  const value = (v) => { run(`BENEFIT_VALUES.testing = ${JSON.stringify(v)}`); return made('valueParts({ id: "testing", amount: "x" }).head'); };
  const note = value({ kind: "services", note: "$1,000 per year" });
  run('LANG = "fr"');
  assert.equal(made("money(1234)"), "1 234 $");
  assert.match(made('formatBenefitDate({ date: "2027-03-05" })'), /5 mars 2027/);
  assert.equal(value({ kind: "cash", monthlyMax: 1200 }), "Jusqu’à 1 200 $ / mois");
  assert.equal(value({ kind: "services", note: "$1,000 per year" }), note);
});

/* ---- links ---- */
const benefit = (id) => publishableBenefits.find((b) => b.id === id);
const FRENCH = [() => benefitPage(benefit("qc-hlm")), ...SITE_PAGES.filter((p) => p.lang === "fr").map((p) => () => sitePage(p))];
const ENGLISH = [() => benefitPage(benefit("dtc")), () => topicPage(TOPICS[0]), () => guideIndex, () => read("public", "index.html"),
  ...SITE_PAGES.filter((p) => p.lang === "en").map((p) => () => sitePage(p))];

test("links 1: each page shares the picture of its own language", () => {
  for (const [pages, lang, locale, alt] of [[ENGLISH, "en", "en_CA", "AbilityFinder: disability benefits across Canada"], [FRENCH, "fr", "fr_CA", "AbilityFinder : prestations d’invalidité partout au Canada"]]) {
    assert.ok(pages.length > 2);
    for (const page of pages) {
      const html = page(), meta = (name) => new RegExp(`<meta (?:property|name)="${name}" content="([^"]*)"`).exec(html)?.[1];
      const url = `https://abilityfinder.ca/share-${lang}.jpg`;
      same([meta("og:image"), meta("twitter:image"), meta("og:image:width"), meta("og:image:height"), meta("og:image:alt"), meta("og:locale")],
        [url, url, "1200", "630", alt, locale]);
      assert.doesNotMatch(html, /og-image\.jpg/);
    }
    // A JPEG's first frame header holds its real size.
    const file = fs.readFileSync(path.join(ROOT, `public/share-${lang}.jpg`));
    let at = 2;
    while (!(file[at + 1] >= 0xc0 && file[at + 1] <= 0xc2)) at += 2 + file.readUInt16BE(at + 2);
    same([file.readUInt16BE(at + 7), file.readUInt16BE(at + 5)], [1200, 630]);
  }
  assert.ok(fs.existsSync(path.join(ROOT, "public/og-image.jpg")), "pictures already shared keep working");
});

test("links 2: a French page opens the app in French; an English page is unchanged", () => {
  const appLinks = (html) => [...html.matchAll(/<a\b[^>]*?\shref="((?:https:\/\/abilityfinder\.ca)?\/(?:[?#][^"]*)?)"/g)].map((m) => m[1]);
  for (const page of FRENCH) {
    const links = appLinks(page());
    assert.ok(links.length >= 2);
    for (const href of links) assert.match(href, /[?;&]lang=(?:fr|en)\b/, href);
  }
  const hlm = appLinks(FRENCH[0]());
  for (const href of ["/?view=wizard&amp;lang=fr", "/?view=help&in=QC&amp;lang=fr", "https://abilityfinder.ca/?lang=fr", "https://abilityfinder.ca/?fix=qc-hlm&amp;lang=fr"]) assert.ok(hlm.includes(href), href);
  assert.ok(appLinks(benefitPage(benefit("dtc"))).every((href) => !href.includes("lang=")));
  assert.match(FRENCH[0](), /href="https:\/\/abilityfinder\.ca\/guides\/"/, "other pages keep their address");
});

/* Reads a finished code back the way a phone does: format bits, mask, bytes. */
function decode(grid) {
  const size = grid.length, reserved = (r, c) => r < 9 && c < 9 || r < 9 && c >= size - 8 || r >= size - 8 && c < 9 || r === 6 || c === 6
    || Math.abs(r - (size - 7)) <= 2 && Math.abs(c - (size - 7)) <= 2;
  let format = 0;
  for (let i = 14; i >= 0; i--) format = format << 1 | (i < 6 ? grid[i][8] : i < 8 ? grid[i + 1][8] : grid[size - 15 + i][8]);
  format ^= 0x5412;
  assert.equal(format >> 13, 0, "error correction level M");
  const mask = [(r, c) => (r + c) % 2, (r) => r % 2, (r, c) => c % 3, (r, c) => (r + c) % 3, (r, c) => ((r >> 1) + Math.floor(c / 3)) % 2,
    (r, c) => r * c % 2 + r * c % 3, (r, c) => (r * c % 2 + r * c % 3) % 2, (r, c) => ((r + c) % 2 + r * c % 3) % 2][format >> 10 & 7];
  let bits = "";
  for (let right = size - 1, up = true; right > 0; right -= 2, up = !up) {
    if (right === 6) right--;
    for (let i = 0; i < size; i++) for (const c of [right, right - 1]) {
      const r = up ? size - 1 - i : i;
      if (!reserved(r, c)) bits += Number(grid[r][c] !== (mask(r, c) === 0));
    }
  }
  assert.equal(bits.slice(0, 4), "0100", "byte mode");
  const length = parseInt(bits.slice(4, 12), 2);
  return Buffer.from(Array.from({ length }, (_, i) => parseInt(bits.slice(12 + i * 8, 20 + i * 8), 2))).toString("utf8");
}
test("links 3: the French sheet and its code open the site in French", () => {
  assert.equal(pack.ADDRESS_FR, "https://abilityfinder.ca/?lang=fr");
  for (const [file, address, title] of qr.FILES) {
    const svg = read("public", file);
    assert.equal(svg, qr.svg(address, title), `stale ${file}: run node scripts/make-qr.js`);
    const box = Number(/viewBox="0 0 (\d+) /.exec(svg)[1]), grid = Array.from({ length: box - 8 }, () => Array(box - 8).fill(false));
    for (const [, x, y, w] of svg.matchAll(/M(\d+) (\d+)h(\d+)v1/g)) for (let i = 0; i < +w; i++) grid[y - 4][+x - 4 + i] = true;
    assert.equal(decode(grid), address);
  }
  same(qr.FILES.map((f) => f[1]), [pack.ADDRESS, pack.ADDRESS_FR]);
  const fr = JSON.stringify(pack.page("fr")), en = JSON.stringify(pack.page("en"));
  assert.match(fr, /qr-home-fr\.svg/);
  assert.match(fr, /class=\\"share-address\\">abilityfinder\.ca\/\?lang=fr</);
  assert.doesNotMatch(fr, /Touchez <b>EN|passer au français/);
  assert.ok(pack.MESSAGES.fr.includes(pack.ADDRESS_FR) && !pack.MESSAGES.en.includes("lang="));
  assert.match(en, /qr-home\.svg/);
});

test("links 4: the not-found page leads home, to the guides and to help today, in both languages", () => {
  const html = read("public", "404.html");
  const links = [...html.matchAll(/<a href="([^"]+)"(?: data-href-fr="([^"]+)")? data-i18n="([^"]+)">([^<]+)</g)].map(([, en, fr, key, text]) => {
    assert.equal(t(key, "en"), text);
    assert.notEqual(t(key, "fr"), text);
    return [en, fr || en];
  });
  same(links, [["/", "/?lang=fr"], ["/guides/", "/guides/"], ["/help-today", "/fr/aide-maintenant"]]);
  assert.match(read("public", "guide-prefs.js"), /\[data-href-fr\]/);
});

test("links 5: readers without scripts get a heading, a sentence and the guides", () => {
  const main = /<main id="app">([\s\S]*?)<\/main>/.exec(read("public", "index.html"))[1];
  assert.match(main, /<h1>[^<]+<\/h1><p>[^<]+\.<\/p><p><a href="\/guides\/">/);
  assert.match(main, /<noscript><p>[^<]+<\/p><\/noscript>/);
  assert.match(main, /role="status">Loading your saved progress…</);
  const css = read("public", "styles.css");
  assert.match(css, /html\.v2 #app > \.no-script-home \{ display: none; \}/, "with scripts only the loading line shows");
  assert.match(css, /html:not\(\.v2\) #app > \.boot-loading \{ display: none; \}/);
});

test("links 6: the partner card asks nothing it would throw away, and stays out of search", () => {
  const html = read("public", "embed.html");
  assert.doesNotMatch(html, /<fieldset|<button|<script/);
  assert.match(html, /<meta name="robots" content="noindex">/);
  assert.match(html, /<a class="cta" href="https:\/\/abilityfinder\.ca\/\?view=wizard"[^>]*>Find programs that may fit<\/a>/);
  assert.doesNotMatch(JSON.stringify([pack.page("en"), pack.page("fr")]), /asks one question|pose une question/);
});

test("links 7: Try again on the error card reloads and clears nothing", () => {
  const app = read("public", "app.js");
  assert.match(app, /if \(reRetry\) reRetry\.addEventListener\("click", \(\) => window\.location\.reload\(\)\);/);
});

test("links 8: every server error code has words in both languages, and unknown codes fall back", () => {
  const { run } = appContext();
  const codes = [...new Set([...read("src", "index.js").matchAll(/(?:code: |, )"(forbidden|bad_request|too_long|unavailable|method_not_allowed|rate_limited|daily_limit|busy|send_failed)"/g)].map((m) => m[1]))];
  assert.ok(codes.length >= 6, codes.join());
  for (const lang of ["en", "fr"]) {
    run(`LANG = "${lang}"`);
    for (const kind of ["ask", "fb"]) {
      const fallback = t(kind === "ask" ? "ask.generic" : "fb.failGeneric", lang);
      for (const code of ["nope", "constructor", undefined, null, ...codes]) {
        const text = run(`serverErrorText("${kind}", ${JSON.stringify(code)})`);
        assert.ok(text && !/^(?:ask|fb|err)\./.test(text), `${kind} ${code}`);
        if (!codes.includes(code)) assert.equal(text, fallback);
      }
    }
    assert.equal(run('serverErrorText("ask", "daily_limit")'), t("ask.dailyLimit", lang));
    assert.notEqual(run('serverErrorText("fb", "rate_limited")'), t("fb.failGeneric", lang));
  }
  assert.doesNotMatch(read("public", "app.js"), /data\.error|too long\/i/);
});
