// Static guide pages: apply the visitor's theme and display settings before
// first paint, the same way the app does (site audit 2026-10, D-ENGINEERING
// P2-5). Guides used to always render dark and ignore text size and contrast.
// External file so the strict CSP (script-src 'self') holds.
// DESIGN_V2 must match theme-init.js (test/design-v2.test.js checks this).
var DESIGN_V2 = true;
(function () {
  const root = document.documentElement;
  if (DESIGN_V2) { root.classList.add("v2"); root.setAttribute("data-view", "guide"); }
  const notFound = root.hasAttribute("data-not-found");
  if (notFound && /^\/fr(?:\/|$)/.test(location.pathname)) root.lang = "fr";
  const lang = root.lang.startsWith("fr") ? "fr" : "en";
  const display = window.AbilityFinderDisplay;
  const prefs = display.prefs;
  const fallbackTheme = !DESIGN_V2 && window.matchMedia?.("(prefers-color-scheme: light)").matches ? "light" : "dark";
  let theme = prefs.get("theme", fallbackTheme);
  let a11y = display.cleanA11y({ fontScale: prefs.get("fontScale", 1) });
  let textChoice, themeChoice;
  const touched = new Set();
  function apply() {
    root.setAttribute("data-theme", theme);
    if (document.body) display.applyDisplay(document, a11y, DESIGN_V2);
    if (themeChoice) themeChoice.value = theme;
    if (textChoice) textChoice.checked = a11y.fontScale > 1;
  }
  apply();
  prefs.listen((key, value) => {
    touched.add(key);
    if (key === "theme") theme = value;
    else a11y.fontScale = value;
    apply();
  });
  window.AbilityFinderDB?.loadState({}).then(state => {
    const ui = state?.ui || {};
    if (!touched.has("theme")) theme = prefs.get("theme", ["dark", "light"].includes(ui.theme) ? ui.theme : fallbackTheme);
    const currentScale = a11y.fontScale;
    a11y = display.cleanA11y(ui.a11y);
    a11y.fontScale = touched.has("fontScale") ? currentScale : prefs.get("fontScale", a11y.fontScale);
    apply();
  }).catch(() => {});
  document.addEventListener("DOMContentLoaded", () => {
    if (notFound) {
      document.title = `${t("notFound.title", lang)} · AbilityFinder`;
      document.querySelectorAll("[data-i18n]").forEach(el => { el.textContent = t(el.dataset.i18n, lang); });
      if (lang === "fr") document.querySelectorAll("[data-href-fr]").forEach(el => { el.href = el.dataset.hrefFr; });
    }
    themeChoice = document.querySelector("#guideTheme");
    textChoice = document.querySelector("#guideText");
    themeChoice?.addEventListener("change", () => {
      touched.add("theme");
      theme = themeChoice.value;
      prefs.set("theme", theme);
      apply();
    });
    textChoice?.addEventListener("change", () => {
      touched.add("fontScale");
      a11y.fontScale = textChoice.checked ? 1.25 : 1;
      prefs.set("fontScale", a11y.fontScale);
      apply();
    });
    apply();
    if (themeChoice) themeChoice.closest("details").hidden = false;
  });
})();

// Paper marks share the app's local snapshot. Only update the checklist,
// never restore or rewrite the app's answers, route, or display settings here.
document.addEventListener("DOMContentLoaded", function () {
  const papers = document.querySelector("[data-guide-papers]");
  if (!papers) return;
  const boxes = [...papers.querySelectorAll("[data-doc-tick]")];
  const status = papers.querySelector("[data-doc-count]");
  const total = document.querySelector("[data-doc-total]");
  const touched = new Set();
  const refresh = () => {
    const n = boxes.filter(box => box.checked).length;
    const label = status.dataset.docCount.replace("{n}", n).replace("{total}", boxes.length);
    if (status.textContent !== label) status.textContent = label;
    total.textContent = total.dataset.docTotal.replace("{n}", n).replace("{total}", boxes.length);
  };
  total.closest("a").addEventListener("click", (event) => {
    event.preventDefault();
    const heading = document.getElementById(papers.dataset.guidePapers);
    heading.focus({ preventScroll: true });
    heading.scrollIntoView({ block: "start" });
  });
  window.AbilityFinderDB?.loadState(null).then(state => {
    const ticks = Array.isArray(state?.topicTicks) ? state.topicTicks : [];
    boxes.forEach(box => { if (!touched.has(box)) box.checked = ticks.includes(box.dataset.docTick) || ticks.includes(box.dataset.docLegacy); });
    refresh();
  }).catch(() => {});

  let writes = Promise.resolve();
  papers.addEventListener("change", (event) => {
    const box = event.target;
    if (!boxes.includes(box)) return;
    touched.add(box);
    refresh();
    const { docTick: id, docLegacy: legacy } = box.dataset;
    const checked = box.checked;
    writes = writes.then(async () => {
      const stateApi = window.AbilityFinderState;
      if (!stateApi || !window.AbilityFinderDB) return;
      // An isolated revision per read/write pair: a failed read must never reuse
      // a revision learned earlier. The DB rejects a write after a concurrent
      // save or clear; don't retry across that boundary.
      const db = new window.IndexedDBManager();
      try {
        const existing = await db.loadState(null);
        if (existing === null && db.hasLegacyState()) {
          // The app owns legacy migration. Don't create a record that would mask it.
          return;
        }
        const state = existing === null ? stateApi.buildPersistedState() : existing;
        if (!state || typeof state !== "object" || Array.isArray(state)) return;
        let ticks = Array.isArray(state.topicTicks) ? state.topicTicks : [];
        ticks = ticks.filter(tick => tick !== id && tick !== legacy);
        if (checked) ticks = [id, ...ticks];
        if (ticks.length) state.topicTicks = ticks.slice(0, stateApi.TOPIC_TICK_LIMIT);
        else delete state.topicTicks;
        await db.saveState(state);
      } finally {
        await db.close();
      }
    }).catch(() => { /* Keep the checkmark for this visit when storage is unavailable. */ });
  });
});

/* The page lists the tools it needs, each with its own version, on this file's tag. A page
   saved before that list existed uses this file's own version instead. */
var guideToolSrc = (function () {
  var tag = document.currentScript, own = tag && tag.getAttribute("src");
  var listed = ((tag && tag.getAttribute("data-tools")) || "").split(" ");
  return function (name) {
    return listed.filter(function (src) { return src.indexOf("/" + name + "?") === 0; })[0] || own.replace("guide-prefs.js", name);
  };
})();

// The moving page's tool is added here,
// from the address the page lists for it.
(function () {
  var own = document.currentScript && document.currentScript.getAttribute("src");
  if (!own) return;
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.querySelector("[data-moving-tool]")) return;
    var script = document.createElement("script");
    script.src = guideToolSrc("moving.js");
    document.body.appendChild(script);
  }, { once: true });
})();

// The page about helping someone apply has its own tool, added the same way.
(function () {
  var own = document.currentScript && document.currentScript.getAttribute("src");
  if (!own) return;
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.querySelector("[data-helping-tool]")) return;
    var script = document.createElement("script");
    script.src = guideToolSrc("helping.js");
    document.body.appendChild(script);
  }, { once: true });
})();

// The page about asking why has a letter tool. It reads the appeal time limits, so those load first.
(function () {
  var own = document.currentScript && document.currentScript.getAttribute("src");
  if (!own) return;
  document.addEventListener("DOMContentLoaded", function () {
    var tool = document.querySelector("[data-reasons-tool]");
    if (!tool) return;
    ["appeals.js", "reasons.js"].forEach(function (name) {
      var script = document.createElement("script");
      script.async = false; // keep this order
      script.src = guideToolSrc(name);
      // Without appeals.js the tool still works and sends people to their letter for the time limit.
      if (name === "reasons.js") script.onerror = script.onload = function () {
        if (typeof AbilityFinderReasons !== "undefined") return; // it started
        tool.textContent = "The letter tool did not load. Reload the page to try again. The rest of this page still works.";
        tool.hidden = false;
      };
      document.body.appendChild(script);
    });
  }, { once: true });
})();

// Design v2: an "On this page" list beside the guide, built from its section headings,
// with the current section marked while scrolling. The page reads fine without it.
(function () {
  if (!DESIGN_V2) return;
  function build() {
    var main = document.querySelector(".detail-main"), topic = document.querySelector(".topic-page");
    var side = topic || document.querySelector(".detail-side");
    if (!main || !side || side.querySelector(".v2-toc")) return;
    var heads = Array.prototype.slice.call(main.querySelectorAll(topic
      ? ":scope > .topic-section > .guide-h, :scope > .topic-section > details > summary h2"
      : ":scope > section > .guide-h"));
    if (heads.length < 3) return;
    var fr = (document.documentElement.lang || "").indexOf("fr") === 0;
    var nav = document.createElement("nav");
    nav.className = "v2-toc";
    nav.setAttribute("aria-label", fr ? "Sur cette page" : "On this page");
    var label = document.createElement("p"), list = document.createElement("ol");
    label.textContent = nav.getAttribute("aria-label");
    nav.append(label, list);
    heads.forEach(function (h, i) {
      if (!h.id) { var id = "af-guide-sec-" + (i + 1), n = 1; while (document.getElementById(id)) id = "af-guide-sec-" + (i + 1) + "-" + (++n); h.id = id; }
      var item = document.createElement("li"), link = document.createElement("a");
      link.setAttribute("href", "#" + h.id);
      link.textContent = h.textContent.trim();
      item.appendChild(link);
      list.appendChild(item);
    });
    if (topic) {
      topic.insertBefore(nav, main);
      topic.classList.add("has-toc");
    } else side.appendChild(nav);
    // Current section = the last heading above the reading line.
    var links = nav.querySelectorAll("ol a"), queued = false;
    // A link moves keyboard focus to its section too, not only the scroll position.
    Array.prototype.forEach.call(links, function (a, i) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var h = heads[i], card = topic && h.closest("details");
        if (card) card.open = true;
        h.scrollIntoView({ block: "start" });
        if (history.replaceState) history.replaceState(null, "", "#" + h.id);
        h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
      });
    });
    function mark() {
      queued = false;
      var cur = 0;
      for (var i = 0; i < heads.length; i++) if (heads[i].getBoundingClientRect().top <= 140) cur = i;
      for (var k = 0; k < links.length; k++) {
        if (k === cur) links[k].setAttribute("aria-current", "true"); else links[k].removeAttribute("aria-current");
      }
    }
    window.addEventListener("scroll", function () { if (!queued) { queued = true; requestAnimationFrame(mark); } }, { passive: true });
    mark();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build, { once: true });
  else build();
})();

// A cached guide still warns when its review date gets old.
document.addEventListener("DOMContentLoaded", function () {
  const warning = document.querySelector("[data-stale-after]");
  const checked = document.querySelector(".g-property .verified time");
  if (!warning || !checked) return;
  const [year, month] = checked.dateTime.split("-").map(Number);
  const today = new Date();
  const months = (today.getUTCFullYear() - year) * 12 + today.getUTCMonth() + 1 - month;
  warning.hidden = months < Number(warning.dataset.staleAfter);
  if (!warning.hidden) warning.querySelector("span").textContent = warning.dataset.staleWarning.replace("{n}", months);
});

// The page can outlive both a deadline and the following reopening.
document.addEventListener("DOMContentLoaded", function () {
  const badge = document.querySelector("[data-program-status]");
  if (!badge || !window.AbilityFinderProgramStatus) return;
  const { id, entry, dates, lang, messages } = JSON.parse(badge.dataset.programStatus);
  const status = AbilityFinderProgramStatus.programStatus(id, new Date(), entry, dates, lang, key => messages[key]);
  badge.hidden = !status;
  badge.className = status ? "status-badge status-" + status.state : "status-badge";
  badge.querySelector("[data-status-text]").textContent = status ? status.text : "";
  const link = badge.querySelector("a");
  if (link) link.hidden = !status?.replacedBy;
});

// Restore only disclosures that printing opened, including nested topic sources.
window.addEventListener("beforeprint", function () {
  Array.prototype.forEach.call(document.querySelectorAll(".topic-page details:not([open]), details.topic-more:not([open]), details.topic-region-body:not([open]), details.k-more:not([open]), details.g-show:not([open]), details.k-rest:not([open])"), function (d) { d.open = true; d.setAttribute("data-print-opened", ""); });
});
window.addEventListener("afterprint", function () {
  Array.prototype.forEach.call(document.querySelectorAll("[data-print-opened]"), function (d) { d.open = false; d.removeAttribute("data-print-opened"); });
});

// A link into a closed row opens it: the target's own row and every row around it.
(function () {
  function openTarget() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    if (!target) return;
    var boxes = Array.prototype.slice.call(target.querySelectorAll(":scope > details"));
    for (var el = target; el; el = el.parentElement) if (el.matches("details")) boxes.push(el);
    var closed = boxes.filter(function (d) { return !d.open; });
    if (!closed.length) return;
    closed.forEach(function (d) { d.open = true; });
    target.scrollIntoView();
    if (!target.matches("a, button, summary, input, select")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }
  document.addEventListener("DOMContentLoaded", openTarget);
  window.addEventListener("hashchange", openTarget);
})();

// Topic pages: a link to a collapsed province section opens it.
(function () {
  function openTarget() {
    var target = location.hash && document.getElementById(location.hash.slice(1));
    var body = target && (target.closest(".topic-region-body") || target.querySelector(".topic-region-body"));
    if (body) { body.open = true; target.scrollIntoView(); }
  }
  document.addEventListener("DOMContentLoaded", openTarget);
  window.addEventListener("hashchange", openTarget);
})();
