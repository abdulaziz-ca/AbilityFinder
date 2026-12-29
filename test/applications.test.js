"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const { nextStep, sortCases } = require("../public/applications.js");
const State = require("../public/stateManager.js");

const NOW = new Date(2026, 11, 28, 15, 0); // 2026-12-28, local
const step = (item, now = NOW) => nextStep(item, now);
const deadline = (date, extra) => ({ kind: "deadline", intake: true, date, ...extra });

test("saved: an application deadline ahead, including one due today", () => {
  for (const date of ["2026-12-28", "2026-12-31", "2027-01-01"]) {
    assert.deepEqual(step({ stage: "saved", dates: [deadline(date)] }), { key: "apply", params: { date }, due: date, urgency: "deadline" });
  }
});

test("saved: only application deadlines count, and the nearest one wins", () => {
  assert.equal(step({ stage: "saved", dates: [{ kind: "deadline", date: "2027-01-05" }, { kind: "ends", date: "2027-01-05" }] }).key, "read");
  assert.equal(step({ stage: "saved", dates: [deadline("2027-03-01"), deadline("2027-02-01")] }).due, "2027-02-01");
});

test("saved: month-only dates stay ahead for the whole month", () => {
  const item = { stage: "saved", dates: [deadline("2026-12")] };
  assert.equal(step(item, "2026-12-31").due, "2026-12");
  assert.equal(step(item, "2027-01-01").key, "passed");
});

test("saved: expected and conflicting dates are not stated as firm", () => {
  assert.equal(step({ stage: "saved", dates: [deadline("2027-04-01", { expected: true })] }).key, "applyExpected");
  const conflict = [deadline("2026-12-15", { conflict: ["2027-01-15"] })];
  assert.deepEqual(step({ stage: "saved", dates: conflict }), { key: "applyConflict", params: { date: "2027-01-15" }, due: "2027-01-15", urgency: "deadline" });
});

test("saved and gathering: a closed program points to the next period, even with a later date", () => {
  for (const state of ["paused", "ended", "replaced"]) {
    for (const stage of ["saved", "gathering"]) {
      const out = step({ stage, status: { state }, dates: [deadline("2027-01-01")] });
      assert.deepEqual([out.key, out.urgency, out.due], ["closed", stage, null]);
    }
  }
  assert.equal(step({ stage: "saved", status: { state: "closing" } }).key, "read");
});

test("saved and gathering without a deadline", () => {
  assert.equal(step({ stage: "saved" }).key, "read");
  assert.equal(step({ stage: "gathering" }).key, "collect");
  assert.equal(step({ stage: "gathering", dates: [deadline("2027-01-02")] }).key, "apply");
  assert.deepEqual(step({ stage: "gathering", dates: [deadline("2026-12-27")] }), { key: "passed", params: { date: "2026-12-27" }, due: "2026-12-27", urgency: "deadline" });
});

test("sent: nothing to do through the wait, then check in", () => {
  // Product rule, matching day-count rules and the calendar: the check-in day is
  // the day after the published wait ends, and the tracker acts on that day.
  const item = { stage: "submitted", sentOn: "2026-12-14", waitDays: 14, waitText: "2 weeks", phone: "1-800-000-0000" };
  assert.deepEqual(step(item), { key: "wait", params: { wait: "2 weeks", date: "2026-12-29" }, due: "2026-12-29", urgency: "none" });
  assert.deepEqual(step(item, "2026-12-29"), { key: "callPhone", params: { phone: "1-800-000-0000" }, due: "2026-12-29", urgency: "check" });
  assert.equal(step({ ...item, stage: "waiting", phone: null }, "2026-12-29").key, "callPage");
});

test("sent: the wait is counted across the year end", () => {
  const out = step({ stage: "waiting", sentOn: "2026-12-20", waitDays: 28, waitText: "4 weeks" });
  assert.equal(out.due, "2027-01-18");
});

test("sent: a missing, malformed or future sent date is asked for, never guessed", () => {
  for (const sentOn of [undefined, "", "soon", "2026-12-29"]) {
    assert.deepEqual(step({ stage: "submitted", sentOn, waitDays: 14, waitText: "2 weeks" }), { key: "addDate", params: {}, due: null, urgency: "date" });
  }
});

test("sent: no wait is invented when none is published", () => {
  const sent = { stage: "waiting", sentOn: "2026-01-01", waitDays: null };
  for (const waitText of ["", "Not published", "Not published — ask the program", "Non précisé"]) {
    assert.deepEqual(step({ ...sent, waitText }), { key: "unpublished", params: {}, due: null, urgency: "none" });
  }
  // A published note that is not a length of time is repeated as written.
  assert.deepEqual(step({ ...sent, waitText: "Réponse dans les 45 jours" }), { key: "timing", params: { wait: "Réponse dans les 45 jours" }, due: null, urgency: "none" });
});

test("approved: keep the letter and list only upcoming dates", () => {
  const dates = [{ kind: "ends", date: "2027-03-31" }, { kind: "deadline", date: "2026-10-01" }, { kind: "opens", date: "2027-01" }];
  const out = step({ stage: "approved", dates });
  assert.equal(out.key, "approved");
  assert.equal(out.urgency, "none");
  assert.deepEqual(out.params.dates.map((e) => e.date), ["2027-01", "2027-03-31"]);
});

test("denied: the record's appeal text when it has one; unknown stages get nothing", () => {
  assert.equal(step({ stage: "denied", hasAppeal: true }).key, "deniedAppeal");
  assert.equal(step({ stage: "denied" }).key, "deniedLetter");
  assert.equal(step({ stage: "" }), null);
});

test("sortCases: deadlines, overdue check-ins, denials, gathering, saved, then the rest", () => {
  const c = (id, urgency, due = null) => ({ id, step: { urgency, due } });
  const input = [c("nothing", "none", "2026-01-01"), c("saved", "saved"), c("date", "date"), c("gather", "gathering"), c("denied", "review"),
    c("checkLate", "check", "2026-12-01"), c("checkEarly", "check", "2026-11-01"), c("month", "deadline", "2027-01"),
    c("day", "deadline", "2027-01-30"), c("passed", "deadline", "2026-12-27")];
  assert.deepEqual(sortCases(input).map((x) => x.id), ["passed", "day", "month", "checkEarly", "checkLate", "denied", "gather", "saved", "date", "nothing"]);
  assert.equal(input[0].id, "nothing", "the input is left alone");
});

/* ---------------------------------------------------------- saved history */
const valid = { benefitIds: ["dtc", "aish", "rdsp"], progressStages: ["saved", "gathering", "submitted", "waiting", "approved", "denied"] };
const clean = (progressLog, progress = { dtc: "waiting", aish: "saved" }) =>
  State.buildPersistedState({ progress, progressLog, validSelections: valid }).progressLog;

test("history keeps known programs, stages and real past dates only", () => {
  const good = { stage: "saved", date: "2026-03-04" };
  assert.deepEqual(clean({
    dtc: [good, { stage: "nope", date: "2026-03-04" }, { stage: "saved", date: "2026-02-30" }, { stage: "waiting", date: "2999-01-01" },
      { stage: "waiting", date: "1999-12-31" }, { stage: "waiting", date: "yesterday" }, { stage: "waiting" }, { stage: "waiting", date: "2026-03-05", note: "x" }, null, "saved", [good]],
    aish: "saved", rdsp: [good], unknown: [good],
  }), { dtc: [good] });
  for (const bad of [null, [], "x", 3]) assert.deepEqual(clean(bad), {});
});

test("history drops repeats on the same day and keeps the latest twelve", () => {
  const e = (stage, day) => ({ stage, date: `2026-01-${String(day).padStart(2, "0")}` });
  assert.deepEqual(clean({ dtc: [e("saved", 1), e("gathering", 1), e("saved", 1)] }).dtc, [e("gathering", 1), e("saved", 1)]);
  const many = Array.from({ length: 20 }, (_, i) => e("saved", i + 1));
  assert.deepEqual(clean({ dtc: many }).dtc, many.slice(-12));
});

test("history and the next-step toggle survive restore, legacy migration and saves without them", () => {
  const progressLog = { dtc: [{ stage: "waiting", date: "2026-03-04" }] };
  const saved = State.buildPersistedState({ progress: { dtc: "waiting" }, progressLog, appsOnlyNext: true, view: "applications", detailFrom: "applications", validSelections: valid });
  const back = State.restorePersistedState(saved, { validSelections: valid });
  assert.deepEqual([back.progressLog, back.appsOnlyNext, back.view, back.detailFrom], [progressLog, true, "applications", "applications"]);
  const old = State.restorePersistedState({ progress: { dtc: "waiting" } }, { validSelections: valid });
  assert.deepEqual([old.progressLog, old.appsOnlyNext], [{}, false]);
  const legacy = State.sanitizeLegacyState({ progress: { dtc: "waiting" }, progressLog, ui: { appsOnlyNext: true } }, valid);
  assert.deepEqual([legacy.progressLog, legacy.ui.appsOnlyNext], [progressLog, true]);
});
