"use strict";
/* v291: Browse uses a light list, Home a small index of updates, and some files load with
   their page. None of it may change what a person sees or reads as "nothing here". */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const PUBLIC = path.join(__dirname, "..", "public");
const read = (name) => fs.readFileSync(path.join(PUBLIC, name), "utf8");
const PACKS = require("../scripts/gen-data-packs").PACKS.map((p) => `data-pack-${p}.js`);
const AT_BOOT = [...read("index.html").matchAll(/<script src="([\w-]+\.js)\?v=/g)].map((m) => m[1]);

/* The page as index.html loads it, plus the files asked for. Later downloads wait in `asked`. */
function page(...files) {
  const asked = [], classList = { add() {}, remove() {}, toggle() {}, contains: () => true };
  const context = {
    console, Intl, Date, Map, Set, URL, URLSearchParams, TextEncoder, TextDecoder, setTimeout, clearTimeout,
    Event: function Event() {}, AbortController: function AbortController() {}, Blob: function Blob() {}, navigator: {},
    history: { pushState() {}, replaceState() {} }, location: {},
    window: { location: { search: "" }, addEventListener() {}, matchMedia: () => ({ matches: false }) },
    document: {
      addEventListener() {}, querySelector: () => null, querySelectorAll: () => [], getElementById: () => null,
      createElement: () => ({ remove() {} }), head: { appendChild: (script) => asked.push(script) },
      documentElement: { classList, setAttribute() {}, getAttribute: () => null }, body: { classList },
    },
    localStorage: { getItem: () => null, setItem() {}, removeItem() {} },
  };
  context.window.document = context.document;
  context.globalThis = context;
  vm.createContext(context);
  const load = (file) => vm.runInContext(read(file), context, { filename: file });
  AT_BOOT.filter((file) => !["theme-init.js", "app.js"].includes(file)).forEach(load);
  load("app.js");
  files.forEach(load);
  const run = (code) => vm.runInContext(code, context);
  run("notifyStateChange = () => {}; saveState = async () => true;");
  return { run, load, asked, json: (code) => JSON.parse(run(`JSON.stringify(${code})`)) };
}
const PERSON = `answers = { ...BLANK(), forWho: "self", ageBand: "19to59", ageGroup: "adult", province: "AB", city: "Calgary",
  disabilities: ["physical"], dtc: "yes", receives: ["aish"], situation: ["none"], income: "low" };`;

test("Home no longer asks for files that only other pages need", () => {
  for (const file of ["changelog.js", "grants-data.js", "orgs-data.js", "backup.js", "resultsGroups.js", "data-browse.js"])
    assert.ok(!AT_BOOT.includes(file), file);
  assert.ok(AT_BOOT.includes("changeIndex.js"));
});

test("Browse is the same from the light list as from the full records, for every program in both languages", () => {
  const light = page("data-browse.js"), full = page(...PACKS);
  assert.equal(light.run("browseRecords() === BENEFITS"), false);
  assert.equal(full.run("browseRecords() === BENEFITS"), true);
  const same = (code, what) => assert.deepEqual(light.json(code), full.json(code), what);
  same("browsePrograms().map(b => b.id)", "order");
  assert.equal(light.run("browsePrograms().length"), light.run('CATALOGUE_INDEX.filter(row => row[1] !== "Your community").length'));
  same("browsePrograms().map(b => benefitSearchText(b))", "search text");
  for (const lang of ["en", "fr"]) for (const [dis, need] of [["all", "all"], ["physical", "equipment"]]) {
    for (const p of [light, full]) p.run(`LANG = "${lang}"; view = "browse"; browseDis = "${dis}"; browseNeed = "${need}"`);
    same("browsePrograms().map(browseCard)", `${lang} cards`);
    same("browseNotesHtml(browseFiltered())", "notes");
  }
  const scopes = light.json("BROWSE_LEVELS.map(level => level.key)"), themes = light.json('["all", ...THEMES.map(theme => theme.key)]');
  for (const level of scopes) for (const theme of themes) {
    for (const p of [light, full]) p.run(`browseLevel = "${level}"; browseTheme = "${theme}"; browseDis = "all"; browseNeed = "all"`);
    same("browseFiltered().map(b => b.id)", `${level} ${theme}`);
  }
  for (const p of [light, full]) p.run('browseLevel = browseTheme = "all"');
  for (const need of light.json("BROWSE_NEEDS")) same(`browsePrograms().filter(b => isNeedSpecific(b, "${need}")).map(b => b.id)`, need);
  for (const q of ["", "dtc", "REEI", "crédit d’impôt", "Montréal", "bus pass", "$", "parking", "first nations", "autism", "wheelchair", "hearing aids",
    "logement", "low income", "renovation", "transit vancouver", "zzzz", "disabilty", "parikng", "T2201", "a", "co-op"]) {
    for (const p of [light, full]) p.run(`browseQuery = ${JSON.stringify(q)}`);
    same("browseFiltered().map(b => b.id)", q);
    same("browseSuggestion()", `suggestion for ${q}`);
  }
});

test("light records never reach eligibility, results, saved programs or print", () => {
  const app = read("app.js");
  assert.equal(app.split("AF_BROWSE_RECORDS").length - 1, 3, "only the ready check and browseRecords() read it");
  // browseRecords: its own name, the Browse list, its order, and a Browse card's "replaced by" link.
  assert.equal(app.split("browseRecords()").length - 1, 4);
  const { run } = page("data-browse.js");
  assert.equal(run('BENEFITS.some(b => "find" in b || b.id === "aish")'), false);
  run('view = "detail"; detailId = "aish"');
  assert.equal(run("JSON.stringify(packsForView())"), '["AB"]', "a guide opened from Browse loads its full pack");
  // A pack that arrives later replaces its light records.
  const later = page("data-browse.js");
  later.run("browsePrograms()");
  later.load("data-pack-AB.js");
  assert.ok(later.run('browsePrograms().find(b => b.id === "aish").detail.steps.length'));
});

test("the order is worked out once while only the search changes, and again when a filter does", () => {
  const { run } = page(...PACKS);
  run("let sorts = 0; const score = priorityScore; priorityScore = (b) => { sorts++; return score(b); }; browseFiltered();");
  const once = run("sorts");
  assert.ok(once > 500);
  run('browseQuery = "d"; browseFiltered(); browseQuery = "di"; browseFiltered();');
  assert.equal(run("sorts"), once);
  run('browseDis = "physical"; browseFiltered();');
  assert.ok(run("sorts") > once);
});

test("the change index agrees with the full feed", () => {
  const { json } = page("changelog.js");
  const { watermark, changes } = json("collectProgramChanges()");
  const latest = {};
  for (const { recordId, revision } of changes) latest[recordId] = Math.max(latest[recordId] || 0, revision);
  assert.deepEqual(json("AF_CHANGE_INDEX"), { watermark, revisions: latest });
});

test("the full feed is asked for exactly when the results would list an update", () => {
  const files = [...PACKS, "grants-data.js", "resultsGroups.js"];
  const light = page(...files), full = page(...files, "changelog.js");
  const ids = light.json("Object.keys(AF_CHANGE_INDEX.revisions)");
  const matched = `(() => { const g = resultGroups(browseCatalog().filter(b => benefitInResultsScope(b, answers)).map(b => ({ b, r: evaluate(b) })));
    return [...g.g0, ...g.g1, ...g.g2, ...g.g3, ...g.paused]; })()`;
  let yes = 0;
  for (const progress of [{}, { [ids[0]]: "saved" }]) for (const id of ids) {
    for (const p of [light, full]) p.run(`${PERSON} view = "results"; progress = ${JSON.stringify(progress)};
      programChanges = { version: 1, seenByProgram: Object.fromEntries(CATALOGUE_INDEX.map(row => [row[0], AF_CHANGE_INDEX.watermark])) };
      programChanges.seenByProgram["${id}"] = 0;`);
    const expected = full.run(`pendingProgramUpdates(${matched}).length > 0`);
    assert.equal(light.run("updatesNotLoaded()"), expected, id);
    yes += expected;
  }
  assert.ok(yes > 0 && yes < ids.length * 2);
});

test("updates that cannot load say so, offer Try again and stay unread", async () => {
  const { run, load, asked } = page(...PACKS, "grants-data.js", "resultsGroups.js");
  run(`${PERSON} view = "results"; progress = { dtc: "saved" };
    programChanges = { version: 1, seenByProgram: Object.fromEntries(CATALOGUE_INDEX.map(row => [row[0], 0])) };`);
  const before = run("JSON.stringify(programChanges)");
  const wait = run("settleUpdates()");
  assert.match(asked[0].src, /^changelog\.js\?v=/);
  asked[0].onerror();
  await wait;
  run("baselineProgramChanges()");
  assert.equal(run("updatesSetAside"), true);
  assert.equal(run("JSON.stringify(programChanges)"), before);
  for (const lang of ["en", "fr"]) {
    run(`LANG = "${lang}"`);
    const html = run("renderProgramUpdates([])");
    assert.match(html, /data-pack-retry/);
    assert.ok(html.includes(run('t("updates.notLoaded")')) && !html.includes("—"));
    assert.doesNotMatch(html, /hide-program-updates/);
  }
  run("render = () => {}; retryPacks()");
  const again = run("settleUpdates()");
  assert.equal(asked.length, 2);
  load("changelog.js");
  asked[1].onload();
  await again;
  // Not updatesNotLoaded() again: Node's vm keeps an old "undefined" for a const added later. Browsers do not.
  assert.equal(run("updatesSetAside"), false);
  assert.ok(run('pendingProgramUpdates([]).some(item => item.b.id === "dtc")'));
});

test("a page waits for its own files, retries a failed one, and never counts a broken file as loaded", async () => {
  const { run, load, asked, json } = page();
  for (const [view, files] of [["organizations", ["orgs-data.js"]], ["grants", ["grants-data.js"]], ["results", ["grants-data.js", "resultsGroups.js"]],
    ["backup", ["backup.js"]], ["updates", ["changelog.js"]], ["browse", ["data-browse.js"]], ["landing", []], ["detail", []]])
    assert.deepEqual(json(`routeFilesFor("${view}")`), files, view);
  const failed = run('ensureRouteFiles("organizations")');
  asked[0].onerror();
  await assert.rejects(failed);
  const broken = run('ensureRouteFiles("organizations")');
  asked[1].onload(); // arrived, but did not run
  await assert.rejects(broken, /did not start/);
  const good = run('ensureRouteFiles("organizations")');
  assert.equal(asked.length, 3);
  load("orgs-data.js");
  asked[2].onload();
  await good;
  assert.deepEqual(json('routeFilesFor("organizations")'), []);
  assert.match(run("renderOrganizations()"), /data-org-id/);
});
