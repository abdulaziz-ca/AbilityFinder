"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { renewalFor, nextStep, sortCases } = require("../public/applications.js");
const State = require("../public/stateManager.js");

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "public", "data.js"), "utf8") +
  "\nglobalThis.out = { R: BENEFIT_RENEWALS, ids: BENEFITS.map((b) => b.id) };", ctx);
const { R, ids } = JSON.parse(JSON.stringify(ctx.out));

test("BENEFIT_RENEWALS: known programs, known kinds, https sources, checked month, short steps", () => {
  for (const [id, rule] of Object.entries(R)) {
    assert.ok(ids.includes(id), id);
    assert.ok(["own-date", "own-year", "yearly", "none"].includes(rule.kind), id);
    assert.match(rule.source, /^https:\/\//, id);
    assert.match(rule.verified, /^\d{4}-\d{2}$/, id);
    assert.ok(rule.steps.length >= 1 && rule.steps.length <= 4, id);
    for (const line of rule.steps) assert.ok(line.length <= 120 && line.split(/\s+/).length <= 25, `${id}: ${line}`);
    if (rule.kind === "none") for (const key of ["ask", "month", "day", "date", "year"]) assert.ok(!(key in rule), `${id}.${key}`);
    else assert.ok(rule.ask, id);
    assert.equal("month" in rule || "day" in rule, rule.kind === "yearly", id);
  }
});

test("the only fixed dates are the three published yearly ones", () => {
  const yearly = Object.entries(R).filter(([, r]) => r.kind === "yearly").map(([id, r]) => `${id} ${r.month}-${r.day}`).sort();
  assert.deepEqual(yearly, ["cdb-adult 4-30", "rdsp 12-31", "saskatoon-accessible-parking-permit-subsidy 10-31"]);
});

const own = { kind: "own-date" };
const at = (saved, now, rule = own) => renewalFor(rule, saved, now);

test("own date: ask, ahead, soon from the chosen reminder date, passed the day after", () => {
  assert.equal(at(undefined, "2026-12-28").state, "ask");
  const saved = { date: "2027-06-30", remind: 3 };
  assert.deepEqual(at(saved, "2027-03-29"), { state: "ahead", date: "2027-06-30", remindOn: "2027-03-30" });
  assert.equal(at(saved, "2027-03-30").state, "soon");
  assert.equal(at(saved, "2027-06-30").state, "soon");
  assert.equal(at(saved, "2027-07-01").state, "passed");
  assert.equal(at({ date: "2027-06-30", remind: 6 }, "2027-01-01").state, "soon");
  assert.equal(at({ date: "2027-06-30", remind: 1 }, "2027-05-29").state, "ahead");
});

test("month lengths and 29 February never roll over into the next month", () => {
  assert.equal(at({ date: "2027-05-31", remind: 3 }, "2027-01-01").remindOn, "2027-02-28");
  assert.equal(at({ date: "2028-05-31", remind: 3 }, "2027-01-01").remindOn, "2028-02-29");
  assert.equal(at({ date: "2028-02-29", remind: 1 }, "2027-01-01").remindOn, "2028-01-29");
  const leap = { kind: "yearly", month: 2, day: 29 };
  assert.equal(at({}, "2027-01-01", leap).date, "2027-02-28");
  assert.equal(at({}, "2027-03-01", leap).date, "2028-02-29");
});

test("own year means 31 December; no end date and none need no date", () => {
  const rule = { kind: "own-year" };
  assert.deepEqual(at({ year: 2027 }, "2026-12-28", rule), { state: "ahead", date: "2027-12-31", remindOn: "2027-09-30" });
  assert.equal(at({ year: 2027 }, "2027-12-31", rule).state, "soon");
  assert.equal(at({ year: 2027 }, "2028-01-01", rule).state, "passed");
  assert.equal(at({ noEnd: true }, "2026-12-28", rule).state, "noEnd");
  assert.equal(at(undefined, "2026-12-28", { kind: "none" }).state, "none");
});

test("a yearly date stays through the day itself, then rolls to next year", () => {
  assert.equal(at({}, "2027-04-30", R["cdb-adult"]).date, "2027-04-30");
  assert.equal(at({}, "2027-05-01", R["cdb-adult"]).date, "2028-04-30");
  assert.equal(at(undefined, "2026-12-28", R.rdsp).state, "soon");
});

test("approved programs with a renewal coming up sit after check and before review", () => {
  const item = (state) => nextStep({ stage: "approved", renewal: { state, date: "2027-01-31" } }, "2026-12-28");
  assert.deepEqual(item("soon"), { key: "renewSoon", params: { date: "2027-01-31", dates: [] }, due: "2027-01-31", urgency: "renewal" });
  assert.equal(item("passed").key, "renewPassed");
  assert.equal(item("ahead").urgency, "none");
  assert.equal(nextStep({ stage: "approved", yearOnly: true, renewal: { state: "soon", date: "2027-12-31" } }, "2027-11-01").params.date, "2027");
  const order = sortCases(["review", "renewal", "check"].map((urgency) => ({ step: { urgency, due: null } })));
  assert.deepEqual(order.map((c) => c.step.urgency), ["check", "renewal", "review"]);
});

const validSelections = {
  benefitIds: ["parking-placard", "dtc", "rdsp", "aish"],
  progressStages: ["saved", "approved"],
  renewalKinds: { "parking-placard": "own-date", dtc: "own-year", rdsp: "yearly" },
};
const progress = { "parking-placard": "approved", dtc: "approved", rdsp: "approved", aish: "approved" };
const clean = (renewals, p = progress) => State.buildPersistedState({ progress: p, renewals, validSelections }).renewals;

test("sanitizer keeps one matching field and drops everything else", () => {
  assert.deepEqual(clean({
    "parking-placard": { date: "2028-02-29", remind: 6, year: 2027, note: "x" },
    dtc: { year: 2030, remind: 2 },
    rdsp: { date: "2027-01-01", remind: 1 },
    aish: { date: "2027-01-01" },
    unknown: { date: "2027-01-01" },
  }), { "parking-placard": { date: "2028-02-29", remind: 6 }, dtc: { year: 2030, remind: 3 }, rdsp: { remind: 1 } });
  assert.deepEqual(clean({ dtc: { noEnd: true } }), { dtc: { noEnd: true, remind: 3 } });
});

test("sanitizer drops impossible, out-of-range and ambiguous values and untracked programs", () => {
  for (const date of ["2027-02-29", "1999-12-31", "2099-01-01", "soon", 20270101, undefined]) {
    assert.deepEqual(clean({ "parking-placard": { date } }), {}, String(date));
  }
  for (const entry of [{ year: 1999 }, { year: 2099 }, { year: "2027" }, { year: 2027.5 }, { year: 2027, noEnd: true }, { noEnd: "yes" }, [], null]) {
    assert.deepEqual(clean({ dtc: entry }), {}, JSON.stringify(entry));
  }
  assert.deepEqual(clean({ dtc: { year: 2027 } }, {}), {});
  assert.deepEqual(State.buildPersistedState({ progress, renewals: { dtc: { year: 2027 } } }).renewals, {});
});

test("restore and legacy saves pass through the same rules", () => {
  const saved = { progress, renewals: { dtc: { year: 2027, remind: 1 }, junk: { year: 2027 } } };
  const expected = { dtc: { year: 2027, remind: 1 } };
  assert.deepEqual(State.restorePersistedState(saved, { validSelections }).renewals, expected);
  assert.deepEqual(State.sanitizeLegacyState(saved, validSelections).renewals, expected);
  assert.deepEqual(State.restorePersistedState({ progress }, { validSelections }).renewals, {});
});
