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

  // Check on the day after the stated wait. For business days count only
  // weekdays, plus three extra weekdays for holidays (not a holiday calendar).
  function checkIn(sentOn, rule, fallbackDays) {
    if (!sentOn || rule?.none) return null;
    if (!rule) return fallbackDays > 0 ? addDays(sentOn, fallbackDays + 1) : null;
    if (rule.days) return addDays(sentOn, rule.days + 1);
    const date = new Date(sentOn + "T12:00:00");
    for (let left = rule.businessDays + 3; left > 0;) {
      date.setDate(date.getDate() + 1);
      if (date.getDay() % 6) left--;
    }
    return addDays(isoOf(date), 1);
  }

  // Month-length safe: 31 May less three months is the last day of February.
  function inMonth(year, monthIndex, day) {
    const first = new Date(year, monthIndex, 1);
    const last = new Date(first.getFullYear(), first.getMonth() + 1, 0).getDate();
    return isoOf(new Date(first.getFullYear(), first.getMonth(), Math.min(day, last)));
  }

  const REMIND_MONTHS = Object.freeze([1, 3, 6]);

  /* Where one program's renewal stands. The only dates used are the one the person
     typed and the published yearly ones; nothing is estimated. "soon" starts on the
     reminder date the person chose, and a date is "passed" from the day after it. */
  function renewalFor(record, saved, now) {
    const out = (state, date = null, remindOn = null) => ({ state, date, remindOn });
    if (!record || record.kind === "none") return out("none");
    const today = typeof now === "string" ? now.slice(0, 10) : isoOf(now);
    let date = null;
    if (record.kind === "yearly") {
      const year = Number(today.slice(0, 4));
      date = inMonth(year, record.month - 1, record.day);
      if (date < today) date = inMonth(year + 1, record.month - 1, record.day);
    } else if (record.kind === "own-year") {
      if (saved && saved.noEnd === true) return out("noEnd");
      if (saved && Number.isInteger(saved.year)) date = `${saved.year}-12-31`;
    } else date = (saved && saved.date) || null;
    if (!date) return out("ask");
    const months = saved && REMIND_MONTHS.includes(saved.remind) ? saved.remind : 3;
    const [y, m, d] = date.split("-").map(Number);
    const remindOn = inMonth(y, m - 1 - months, d);
    return out(today > date ? "passed" : today >= remindOn ? "soon" : "ahead", date, remindOn);
  }

  // Waits that say there is no published wait, in either language of the catalogue.
  const UNPUBLISHED = /^\s*(not published|non précisé)/i;

  // Lower comes first. "none" is never picked as the next thing to do.
  const RANK = Object.freeze({ deadline: 0, check: 1, renewal: 2, review: 3, gathering: 4, saved: 5, date: 6, none: 9 });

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
      if (next) ahead.push({ date: next, cutoff: (entry.time || entry.methodCutoff) && entry.text, expected: !!entry.expected, conflict: !!(entry.conflict && entry.conflict.length) });
      else if (!passed || endKey(all[all.length - 1]) > endKey(passed)) passed = all[all.length - 1];
    }
    ahead.sort((a, b) => endKey(a.date).localeCompare(endKey(b.date)));
    if (ahead.length) {
      const first = ahead[0];
      // No program time zone is stated. On closing day show the terms,
      // not an instruction that implies the route is still open.
      if (first.cutoff) return step(first.date === today ? "cutoff" : "apply", "deadline", first.date,
        { date: first.date, cutoff: first.cutoff });
      const key = first.expected ? "applyExpected" : first.conflict ? "applyConflict" : "apply";
      return step(key, "deadline", first.date, { date: first.date });
    }
    if (passed) return step("passed", "deadline", passed, { date: passed });
    return null;
  }

  function nextStep(item, now) {
    const { stage, sentOn, waitDays, waitText, dates = [], status = null, phone = null, hasAppeal = false, renewal = null, yearOnly = false } = item;
    const today = typeof now === "string" ? now.slice(0, 10) : isoOf(now);
    if (stage === "saved" || stage === "gathering") {
      return deadlineStep(stage, dates, status, today)
        || step(stage === "saved" ? "read" : "collect", stage);
    }
    if (stage === "submitted" || stage === "waiting") {
      const rule = item.followUp;
      if (rule?.none) return step(rule.text ? "urgent" : "timing", rule.urgent ? "check" : "none", null, { wait: rule.text || waitText });
      if (!/^\d{4}-\d{2}-\d{2}$/.test(sentOn || "") || sentOn > today) return step("addDate", "date");
      const due = checkIn(sentOn, rule, waitDays);
      if (rule && due) {
        const params = { wait: waitText, date: due, rule };
        if (today < due) return step("checkDate", "none", due, params);
        return step(rule.action ? "contact" : phone ? "callPhone" : "callPage", "check", due, params);
      }
      if (due) {
        return today >= due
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
      if (renewal && (renewal.state === "soon" || renewal.state === "passed")) {
        const shown = yearOnly ? renewal.date.slice(0, 4) : renewal.date;
        return step(renewal.state === "soon" ? "renewSoon" : "renewPassed", "renewal", renewal.date, { date: shown, dates: upcoming });
      }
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

  return Object.freeze({ checkIn, nextStep, sortCases, renewalFor, REMIND_MONTHS });
});
