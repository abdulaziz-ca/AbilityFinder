"use strict";
// Regression tests for the v277 review findings in MB, NB, NS, PEI, NL and Quebec records.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (file) => fs.readFileSync(path.join(__dirname, "..", "public", file), "utf8");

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
    vm.runInContext(read(file), context, { filename: file });
  }
  return context;
}
const context = appContext();
const run = (code) => vm.runInContext(code, context);
const record = (id) => JSON.parse(run(`JSON.stringify(BENEFITS.find((b) => b.id === ${JSON.stringify(id)}))`));

const PROV = {
  nb: "NB", ns: "NS", pe: "PE", nl: "NL", qc: "QC",
};
function status(id, fragment = {}) {
  const b = record(id);
  const province = PROV[b.requires.find((r) => PROV[r])];
  const answers = { forWho: "child", ageBand: "6to11", ageGroup: "child", province, city: b.level, income: "low",
    functionalNeeds: ["transitBarrier"], circumstances: [], disabilities: ["physical"], situation: ["none"], ...fragment };
  return run(`evaluateAnswers({ ...BLANK(), ...${JSON.stringify(answers)} }, {}).find((e) => e.b.id === ${JSON.stringify(id)}).r.status`);
}

test("1, 11: child recreation programs accept age 18, ask under 6 to confirm and refuse adults", () => {
  for (const id of ["edmundston-pro-kids", "dieppe-pro-kids", "saint-john-pro-kids"]) {
    for (const ageBand of ["under6", "16to17", "18"]) assert.equal(status(id, { ageBand }), "almost", `${id} ${ageBand}`);
    assert.equal(status(id, { ageBand: "19to59" }), "no", id);
  }
});

test("2: named municipalities are offered and accepted", () => {
  for (const [id, province, city] of [
    ["dieppe-pro-kids", "NB", "Memramcook"],
    ["saint-john-pro-kids", "NB", "Grand Bay-Westfield"],
    ["levis-transport-adapte", "QC", "Saint-Lambert-de-Lauzon"],
    ["drummondville-transport-adapte", "QC", "Saint-Cyrille-de-Wendover"],
    ...["Roxton Pond", "Saint-Alphonse-de-Granby", "Sainte-Cécile-de-Milton", "Saint-Paul-d'Abbotsford"]
      .map((c) => ["granby-transport-adapte", "QC", c]),
  ]) {
    assert.ok(run(`CITIES_BY_PROVINCE.${province}.includes(${JSON.stringify(city)})`), city);
    assert.equal(status(id, { city }), "almost", `${id} ${city}`);
  }
  assert.equal(status("levis-acces-loisirs", { city: "Saint-Lambert-de-Lauzon" }), "no", "other Lévis programs are unchanged");
});

test("4: the rough low-income answer never makes these programs ready", () => {
  for (const id of ["dieppe-pro-kids", "saint-john-pro-kids", "sydney-cbrm-low-income-tax-exemption", "kentville-property-tax-exemption",
    "truro-low-income-tax-exemption", "wolfville-low-income-tax-exemption", "yarmouth-low-income-tax-exemption",
    "amherst-low-income-tax-reduction", "antigonish-low-income-tax-exemption", "lunenburg-property-tax-relief",
    "new-glasgow-low-income-tax-exemption", "montreal-acces-loisirs", "saguenay-acces-loisirs", "levis-acces-loisirs",
    "sherbrooke-fonds-sport-loisir", "granby-acces-loisirs", "paradise-low-income-tax-assistance",
    "gander-property-tax-reduction", "clarenville-property-tax-reduction"]) {
    assert.equal(status(id, { circumstances: ["homeowner"] }), "almost", id);
  }
});

test("5: Riverview transit depends on a wheelchair or scooter, not on the transit answer", () => {
  assert.ok(!record("riverview-access-transit").requires.includes("transitBarrier"));
  assert.equal(status("riverview-access-transit", { functionalNeeds: ["none"] }), "almost");
  assert.equal(status("riverview-access-transit"), "almost");
  for (const gate of ["riverviewWheelchairRoute", "patElephantTripRoute"]) assert.ok(run(`NEED_BY_REQ.${gate}.includes("transitBarrier")`), gate);
});

test("6: Pat and the Elephant is open to any PEI community and stays unconfirmed", () => {
  for (const city of ["Summerside", "Tignish", "Charlottetown"]) {
    assert.equal(status("charlottetown-pat-and-the-elephant", { city, functionalNeeds: ["none"] }), "almost", city);
  }
});

test("8: adapted transit always leaves admission to confirm", () => {
  for (const id of ["bathurst-flexgo-plus", "edmundston-flexgo-plus", "sydney-access-a-bus", "saguenay-transport-adapte",
    "levis-transport-adapte", "saint-jean-sur-richelieu-transport-adapte", "drummondville-transport-adapte",
    "granby-transport-adapte", "exo-transport-adapte"]) {
    assert.equal(status(id, { ageBand: "19to59", ageGroup: "adult", forWho: "self" }), "almost", id);
  }
});

test("9, 20, 21: limits are outside the closed tips and lengths hold", () => {
  for (const [id, words] of [
    ["riverview-access-transit", /outside service hours are not subsidized.*review/is],
    ["bathurst-flexgo-plus", /does not list adapted rides/],
    ["edmundston-flexgo-plus", /does not list adapted rides/],
    ["sydney-cbrm-low-income-tax-exemption", /T4 slips are not accepted/],
    ["kentville-property-tax-exemption", /veterans' allowances/],
    ["yarmouth-low-income-tax-exemption", /5 p\.m\. on August 7.*War Veterans/s],
    ["amherst-low-income-tax-reduction", /War Veterans/],
    ["montreal-acces-loisirs", /talons de paie/],
    ["saguenay-acces-loisirs", /procuration signée/],
    ["levis-transport-adapte", /OPUS/],
    ["levis-transport-adapte", /professionnels autorisés/],
  ]) {
    const b = record(id);
    const shown = [b.note, b.eligibility.note, ...b.eligibility.items, ...(b.detail.steps || []), ...(b.detail.documents || [])];
    assert.match(shown.join("\n"), words, id);
    assert.ok(b.note.length <= 240 && b.eligibility.note.length <= 120, id);
  }
});

test("12, 14: no youth cutoff is invented and references must confirm need", () => {
  for (const id of ["riverview-pro-kids", "wolfville-mudley-fund"]) {
    assert.equal(status(id, { ageBand: "18" }), "almost", id);
  }
  const b = record("riverview-pro-kids");
  assert.match(b.eligibility.items[2], /confirm your financial need/);
  assert.match(b.detail.steps[0], /money is tight/);
  assert.match(b.detail.documents[0], /verify financial need/);
});

test("13: the Saguenay emancipation exception sits on the age condition", () => {
  const { items } = record("saguenay-tarification-sociale").eligibility;
  assert.equal(items.length, 3);
  assert.match(items[0], /18 ans ou plus, sauf.*émancipation/);
  assert.doesNotMatch(items[1], /émancipation/);
  assert.match(items[2], / ou /);
  for (const item of items) assert.ok(item.length <= 120, item);
});

test("19: Amherst leaves the exact income boundary to the Town", () => {
  assert.match(run("REQS.amherstLowIncomeTaxReductionRoute.unmet"), /exactly \$32,000/);
  assert.doesNotMatch(record("amherst-low-income-tax-reduction").eligibility.items.join(" "), /or less/);
});
