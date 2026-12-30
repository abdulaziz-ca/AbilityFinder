// Static guide pages: apply the visitor's theme and display settings before
// first paint, the same way the app does (site audit 2026-10, D-ENGINEERING
// P2-5). Guides used to always render dark and ignore text size and contrast.
// External file so the strict CSP (script-src 'self') holds. Read-only: it
// never writes state.
// DESIGN_V2 must match theme-init.js (test/design-v2.test.js checks this).
var DESIGN_V2 = true;
(function () {
  var root = document.documentElement;
  if (DESIGN_V2) { root.classList.add("v2"); root.setAttribute("data-view", "guide"); }
  var light = !DESIGN_V2 && window.matchMedia && matchMedia("(prefers-color-scheme: light)").matches;
  root.setAttribute("data-theme", light ? "light" : "dark");
  if (!window.AbilityFinderDB) return;
  window.AbilityFinderDB.loadState({}).then(function (state) {
    var ui = (state && state.ui) || {};
    if (ui.theme === "light" || ui.theme === "dark") root.setAttribute("data-theme", ui.theme);
    var a = ui.a11y || {};
    if (typeof a.fontScale === "number" && a.fontScale >= 0.9 && a.fontScale <= 1.6) {
      root.style.fontSize = Math.round(16 * a.fontScale) + "px";
    }
    var classes = { spacing: "a11y-spacing", contrast: "a11y-contrast", links: "a11y-links", motion: "a11y-nomotion" };
    function apply() {
      Object.keys(classes).forEach(function (key) {
        if (a[key] === true) document.body.classList.add(classes[key]);
      });
    }
    if (document.body) apply();
    else document.addEventListener("DOMContentLoaded", apply, { once: true });
  }).catch(function () {});
})();

// The moving page's tool is the only extra script a guide needs. It is added here,
// with this file's own ?v=, so every guide keeps the same versioned assets.
(function () {
  var own = document.currentScript && document.currentScript.getAttribute("src");
  if (!own) return;
  document.addEventListener("DOMContentLoaded", function () {
    if (!document.querySelector("[data-moving-tool]")) return;
    var script = document.createElement("script");
    script.src = own.replace("guide-prefs.js", "moving.js");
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
    script.src = own.replace("guide-prefs.js", "helping.js");
    document.body.appendChild(script);
  }, { once: true });
})();

// Design v2: an "On this page" list beside the guide, built from its section headings,
// with the current section marked while scrolling. The page reads fine without it.
(function () {
  if (!DESIGN_V2) return;
  function build() {
    var main = document.querySelector(".detail-main"), side = document.querySelector(".detail-side");
    if (!main || !side || side.querySelector(".v2-toc")) return;
    var heads = Array.prototype.slice.call(main.querySelectorAll(":scope > section > .guide-h"));
    if (heads.length < 3) return;
    var fr = (document.documentElement.lang || "").indexOf("fr") === 0;
    var nav = document.createElement("nav");
    nav.className = "v2-toc";
    nav.setAttribute("aria-label", fr ? "Sur cette page" : "On this page");
    var html = "<p>" + (fr ? "Sur cette page" : "On this page") + "</p><ol>";
    heads.forEach(function (h, i) {
      if (!h.id) { var id = "af-guide-sec-" + (i + 1), n = 1; while (document.getElementById(id)) id = "af-guide-sec-" + (i + 1) + "-" + (++n); h.id = id; }
      html += '<li><a href="#' + h.id + '">' + h.textContent.trim().replace(/[<>&]/g, "") + "</a></li>";
    });
    nav.innerHTML = html + "</ol>";
    side.appendChild(nav);
    // Current section = the last heading above the reading line.
    var links = nav.querySelectorAll("ol a"), queued = false;
    // A link moves keyboard focus to its section too, not only the scroll position.
    Array.prototype.forEach.call(links, function (a, i) {
      a.addEventListener("click", function (e) {
        e.preventDefault();
        var h = heads[i];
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

// Topic pages keep sources and long wording closed on screen; print them open.
window.addEventListener("beforeprint", function () {
  Array.prototype.forEach.call(document.querySelectorAll("details.topic-more, details.topic-region-body"), function (d) { d.open = true; });
});

// Guide rows and "Show more" lists print open, then close again.
window.addEventListener("beforeprint", function () {
  Array.prototype.forEach.call(document.querySelectorAll("details.k-more:not([open]), details.g-show:not([open]), details.k-rest:not([open])"), function (d) { d.open = true; d.setAttribute("data-print-opened", ""); });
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
