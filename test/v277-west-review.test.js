"use strict";
// Regressions from the v277 review: Alberta, Saskatchewan, Ontario and BC local programs.
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const PUBLIC = path.join(__dirname, "..", "public");
const context = vm.createContext({});
const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");
const data = fs.readFileSync(path.join(PUBLIC, "data.js"), "utf8");
const { extractReqs } = require("../scripts/lib/dense-surfaces");
vm.runInContext(data + ";globalThis.out={BENEFITS,ALBERTA_CITIES,SK_CITIES,BC_CITIES};", context);
const { BENEFITS, ALBERTA_CITIES, SK_CITIES, BC_CITIES } = context.out;
const reqs = extractReqs(path.join(__dirname, ".."));
const record = (id) => BENEFITS.find((b) => b.id === id);

// Location gates read only answers.city, so evaluate their source with that one value.
function cityGate(name, city) {
  const source = app.match(new RegExp(`^  ${name}: \\{ met: (.+?), fixed: true`, "m"))[1];
  return vm.runInNewContext(`(${source})()`, { answers: { city } });
}

test("a rough low-income answer never settles a program's own limits or a narrower disability rule", () => {
  const routes = {
    "sylvan-lake-link-card": "sylvanLakeLinkCardRoute",
    "whitby-access-program": "whitbyAccessProgramRoute",
    "guelph-affordable-bus-pass": "guelphAffordableBusPassRoute",
    "thunder-bay-affordable-access": "thunderBayAffordableAccessRoute",
    "salmon-arm-access-pass": "salmonArmAccessPassRoute",
    "hinton-freedom-express": "hintonFreedomExpressRoute",
    "north-bay-parabus": "northBayParabusRoute",
    "sault-ste-marie-parabus": "saultSteMarieParabusRoute",
    "timmins-paratransit": "timminsParatransitRoute",
  };
  for (const [id, route] of Object.entries(routes)) {
    assert.ok(record(id).requires.includes(route), id);
    assert.equal(reqs[route].fixed, false, route);
    const source = app.slice(app.indexOf(`  ${route}: {`)).split("\n  },")[0];
    assert.match(source, /met: \(\) => false,/, route);
  }
});

test("communities the official pages name can be picked and pass the location gate", () => {
  for (const city of ["Warman", "Martensville", "Langham", "Dalmeny", "Osler"]) {
    assert.ok(SK_CITIES.includes(city), city);
    assert.equal(cityGate("warmanArea", city), true, city);
  }
  for (const [list, gate, city] of [
    [ALBERTA_CITIES, "brooks", "County of Newell"],
    [ALBERTA_CITIES, "slaveLake", "MD of Lesser Slave River"],
    [BC_CITIES, "vernon", "Coldstream"],
  ]) {
    assert.ok(list.includes(city), city);
    assert.equal(cityGate(gate, city), true, city);
  }
});

test("limits and deadlines from closed tips are in the visible note", () => {
  const visible = {
    "cold-lake-adaptive-transit": /not confirmed until/,
    "olds-sunshine-bus": /wait only 5 minutes/,
    "durham-region-transit-assistance": /replaces all other fare discounts/,
    "durham-region-specialized-services": /appeal within 30 days/,
    "ajax-recreation-financial-assistance": /May 1/,
    "ajax-snow-removal-program": /liability waiver.*freezing rain/,
    "clarington-fee-assistance": /current tax year.*this month/,
    "sault-ste-marie-parabus": /1 hour ahead/,
    "thunder-bay-lift-plus": /under 12/,
    "slave-lake-leap": /whichever comes first/,
    "oshawa-recreation-access-assistance": /one program or membership/,
  };
  for (const [id, pattern] of Object.entries(visible)) assert.match(record(id).note, pattern, id);
});

test("tiers read as alternatives, documents are not eligibility routes, and quoted limits stay", () => {
  for (const id of ["whitby-access-program", "guelph-affordable-bus-pass", "thunder-bay-affordable-access"]) {
    assert.equal(record(id).eligibility.mode, "any", id);
  }
  assert.doesNotMatch(record("oshawa-recreation-access-assistance").eligibility.items.join(" "), /references/);
  for (const item of record("barrie-recaccess").eligibility.items.slice(0, 2)) assert.match(item, /resident.*income/);
  assert.match(record("peace-river-taxi-pass").eligibility.items.join(" "), /no children/);
  assert.match(record("ajax-snow-removal-program").eligibility.note, /exactly 65/);
  assert.match(record("pickering-snow-clearing-program").eligibility.items.join(" "), /under 65 with medical proof/);
});
