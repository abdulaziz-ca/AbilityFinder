/* "My applications": the one next step for each tracked program.
   Pure logic. Callers supply the record facts and the local clock; no
   catalogue, profile, system time or HTML is read or written here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory();
  else root.AbilityFinderApplications = factory();
})(typeof globalThis !== "undefined" ? globalThis : this, function () {
  "use strict";

  const pad = n => String(n).padStart(2, "0");
  const isoOf = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
  // A month sorts after every day within it, so it stays ahead for the whole month.
  const endKey = date => date.length === 7 ? date + "-31" : date;

  function addDays(iso, days) {
    const [y, m, d] = iso.split("-").map(Number);
    return isoOf(new Date(y, m - 1, d + days));
  }

  // Waits that say there is no published wait, in either language of the catalogue.
  const UNPUBLISHED = /^\s*(not published|non précisé)/i;

  // Lower comes first. "none" is never picked as the next thing to do.
  const RANK = Object.freeze({ deadline: 0, check: 1, review: 2, gathering: 3, saved: 4, date: 5, none: 9 });

  const step = (key, urgency, due = null, params = {}) => ({ key, params, due, urgency });

  function deadlineStep(stage, dates, status, today) {
    const intake = (dates || []).filter(e => e.kind === "deadline" && e.intake);
    if (status && ["paused", "ended", "replaced"].includes(status.state)) {
      return step("closed", stage);
    }
    const ahead = [];
    let passed = null;
    for (const entry of intake) {
      const all = [entry.date, ...(entry.conflict || [])].sort((a, b) => endKey(a).localeCompare(endKey(b)));
      const next = all.find(date => endKey(date) >= today);
      if (next) ahead.push({ date: next, expected: !!entry.expected, conflict: !!(entry.conflict && entry.conflict.length) });
      else if (!passed || endKey(all[all.length - 1]) > endKey(passed)) passed = all[all.length - 1];
    }
    ahead.sort((a, b) => endKey(a.date).localeCompare(endKey(b.date)));
    if (ahead.length) {
      const first = ahead[0];
      const key = first.expected ? "applyExpected" : first.conflict ? "applyConflict" : "apply";
      return step(key, "deadline", first.date, { date: first.date });
    }
    if (passed) return step("passed", "deadline", passed, { date: passed });
    return null;
  }

  function nextStep(item, now) {
    const { stage, sentOn, waitDays, waitText, dates = [], status = null, phone = null, hasAppeal = false } = item;
    const today = typeof now === "string" ? now.slice(0, 10) : isoOf(now);
    if (stage === "saved" || stage === "gathering") {
      return deadlineStep(stage, dates, status, today)
        || step(stage === "saved" ? "read" : "collect", stage);
    }
    if (stage === "submitted" || stage === "waiting") {
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sentOn || "") || sentOn > today) return step("addDate", "date");
      if (waitDays > 0) {
        const due = addDays(sentOn, waitDays);
        return today > due
          ? step(phone ? "callPhone" : "callPage", "check", due, { phone })
          : step("wait", "none", due, { wait: waitText, date: due });
      }
      return waitText && !UNPUBLISHED.test(waitText)
        ? step("timing", "none", null, { wait: waitText })
        : step("unpublished", "none");
    }
    if (stage === "approved") {
      const upcoming = dates.filter(e => endKey([e.date, ...(e.conflict || [])].sort().pop()) >= today)
        .sort((a, b) => endKey(a.date).localeCompare(endKey(b.date)));
      return step("approved", "none", null, { dates: upcoming });
    }
    if (stage === "denied") return step(hasAppeal ? "deniedAppeal" : "deniedLetter", "review");
    return null;
  }

  // Cases are { step } objects. Ties keep the order they arrived in.
  function sortCases(cases) {
    return [...cases].sort((a, b) =>
      RANK[a.step.urgency] - RANK[b.step.urgency] ||
      (a.step.due ? endKey(a.step.due) : "9999").localeCompare(b.step.due ? endKey(b.step.due) : "9999"));
  }

  return Object.freeze({ nextStep, sortCases });
});
