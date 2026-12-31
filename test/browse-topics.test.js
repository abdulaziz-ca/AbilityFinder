// A program filed under the wrong topic is missed by the person who browses for it.
const { test } = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const read = (file) => fs.readFileSync(path.join(__dirname, "../public", file), "utf8");
const app = read("app.js");
const start = app.indexOf("function benefitTheme(b)");
const ctx = vm.createContext({});
vm.runInContext(`${read("data.js")};${app.slice(start, app.indexOf("\n}", start) + 2)};this.rows = BENEFITS.map((b) => [b.id, b.category, benefitTheme(b)]);`, ctx);
const rows = [...ctx.rows];
const topic = (id) => rows.find(([rowId]) => rowId === id)?.[2];

test("income support is under money, not family", () => {
  const income = rows.filter(([, category]) => category === "Income support");
  assert.ok(income.length > 20);
  for (const [id, , theme] of income) assert.equal(theme, "money", id);
  for (const id of ["odsp", "aish", "bc-disability-assistance-pwd", "qc-solidarite-sociale"]) assert.equal(topic(id), "money", id);
});

test("parking permits, transit passes and accessible transit are under getting around", () => {
  const travel = rows.filter(([id]) => /accessible-parking|stationnement|transport-adapte|transit-pass|bus-pass|access-a-bus|handi-van|paratransit/.test(id));
  assert.ok(travel.length > 30);
  for (const [id, , theme] of travel) assert.equal(theme, "getting-around", id);
});
