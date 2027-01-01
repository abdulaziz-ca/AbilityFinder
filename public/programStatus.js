/* Calendar-only presentation. Callers supply the record, dates and local clock;
   no catalogue, profile or system time is read here. */
(function (root, factory) {
  if (typeof module === "object" && module.exports) module.exports = factory(require("./i18n.js").t);
  else root.AbilityFinderProgramStatus = factory(root.t);
})(typeof globalThis !== "undefined" ? globalThis : this, function (translate) {
  "use strict";

  // A month sorts after every day within it, including in a conflict list.
  const endKey = date => date.length === 7 ? date + "-31" : date;
  const byEnd = (a, b) => endKey(a).localeCompare(endKey(b));

  function programStatus(id, now, entry, dates = [], lang = "en", lookup = translate) {
    if (!entry && !dates.length) return null;
    const today = typeof now === "string" ? now.slice(0, 10) :
      [now.getFullYear(), now.getMonth() + 1, now.getDate()].map(n => String(n).padStart(2, "0")).join("-");
    const passed = date => endKey(date) < today;
    const active = entry && (entry.until && passed(entry.until) ? entry.after : entry);
    if (active) {
      const result = { state: active.kind, text: active.text };
      if (active.kind === "replaced") result.replacedBy = active.replacedBy || entry.replacedBy;
      return result;
    }
    const deadlines = dates.filter(e => e.kind === "deadline" && e.intake)
      .flatMap(e => [e.date, ...(e.conflict || [])]).sort(byEnd);
    const last = deadlines[deadlines.length - 1];
    const opens = dates.filter(e => e.kind === "opens").sort((a, b) => byEnd(a.date, b.date));
    // A named opening day is no longer ahead on that day. A month alone
    // does not identify a day, so let the entire month run first.
    const due = e => e.date === today || passed(e.date);
    const pastOpens = opens.filter(due);
    const previous = pastOpens[pastOpens.length - 1];
    const next = opens.find(e => !due(e));
    function format(date) {
      const [year, month, day] = date.split("-").map(Number);
      return new Date(year, month - 1, day || 1).toLocaleDateString(lang === "fr" ? "fr-CA" : "en-CA",
        { month: "long", year: "numeric", day: day ? "numeric" : undefined });
    }
    const message = (key, date) => lookup("status." + key, lang).replace("{date}", format(date));
    if (last && passed(last) && (!previous || byEnd(previous.date, last) <= 0)) {
      if (!next) return { state: "paused", text: message("passed", last) };
      return { state: "paused", text: message(next.expected ? "expected" : "reopens", last).replace("{opens}", format(next.date)) };
    }
    // An opening is not confirmation that applications are being accepted.
    if (previous) return { state: "info", text: message("due", previous.date) };
    return null;
  }
  return Object.freeze({ programStatus });
});
