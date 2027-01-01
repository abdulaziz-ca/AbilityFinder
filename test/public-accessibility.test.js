"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const { t } = require("../public/i18n.js");

const read = file => fs.readFileSync(file, "utf8");
const app = read("public/app.js");
const index = read("public/index.html");
const css = read("research/2026-10-redesign/impl/v2.css");
const section = (start, end) => app.slice(app.indexOf(start), app.indexOf(end, app.indexOf(start) + 1));

test("scenario and results updates restore a control or the summary and announce", () => {
  const results = section('const scenarioUpdate =', 'const print = document.getElementById("printList")');
  assert.match(results, /render\(\);\s*\(document.querySelector\(target\) \|\| document.querySelector\("\.scenario-diff"\)\)\?\.focus\(\);\s*appsAnnounce\(message\)/);
  for (const key of ["scenario.updated", "scenario.removed", "scenario.cleared", "res.viewChanged"]) assert.ok(results.includes(`t("${key}")`));
  assert.match(results, /render\(\);\s*document.querySelector\(`\[data-group="\$\{mode\}"\]`\)\?\.focus\(\)/);
  assert.match(app, /class="scenario-diff" tabindex="-1"/);
});

test("assistant announces the final answer and cap together, not streamed text", () => {
  assert.match(index, /id="askLog" role="log" aria-live="off"/);
  assert.match(section("async function askSend(", "function showAskCap("), /if \(askHistory.length >= ASK_MAX_MESSAGES\) showAskCap\(answer\);\s*else askAnnounce\(answer\)/);
  const controls = Object.fromEntries(["askNew", "askInput", "askSend", "askStop"].map(id => [id, {}]));
  let spoken;
  controls.askNew.focus = () => { doc.activeElement = controls.askNew; };
  const doc = { activeElement: controls.askInput, getElementById: id => controls[id] };
  vm.runInNewContext(`${section("function showAskCap(", "function resetAskConversation(")}\nshowAskCap("Final answer.")`, {
    document: doc, t, askAnnounce: msg => { spoken = msg; },
  });
  assert.equal(spoken, `Final answer. ${t("ask.capReached")}`);
  assert.equal(doc.activeElement, controls.askNew);
  assert.equal(controls.askInput.disabled, true);
});

test("pressed controls have a silent tick and a Highlight outline in forced colors", () => {
  const cues = css.slice(css.indexOf("/* A decorative tick on the chosen option"), css.indexOf('html.v2[data-view="guide"] .guide-link,', css.indexOf("/* A decorative tick on the chosen option")));
  assert.match(cues, /\[aria-pressed\]::before\s*\{\s*content: "";[^}]*border: solid currentColor/);
  assert.match(cues, /\[aria-pressed="false"\]::before\s*\{ display: none/);
  const forced = cues.slice(cues.indexOf("@media (forced-colors: active)"));
  for (const cls of ["browse-chip", "grants-filter", "gt-btn", "v2-chip", "fh-filter"]) assert.match(forced, new RegExp(`\\.${cls}\\b`));
  assert.match(forced, /outline: 2px solid Highlight/);
});

test("browse rerenders announce through browseStatus and grants keeps the route", () => {
  const browse = section('const clear = document.getElementById("bClear");\n  if (clear) clear.addEventListener', '// delegate "View guide"');
  assert.equal([...browse.matchAll(/announceBrowseCount\(\);/g)].length, 3);
  const status = {};
  vm.runInNewContext(`${section("function announceBrowseCount()", "function refreshBrowse()")}\nannounceBrowseCount()`, {
    browseStatusTimer: 0, clearTimeout() {}, setTimeout(fn) { fn(); },
    document: { getElementById: id => ({ browseStatus: status, browseCount: { textContent: "7 benefits" } })[id] },
  });
  assert.equal(status.textContent, "7 benefits");
  const grants = section("function wireGrants()", "function renderOrganizations()");
  assert.doesNotMatch(grants, /lastRenderKey\s*=|announcePage\(/);
  assert.match(grants, /render\(\);[^]*?focus\(\{ preventScroll: true \}\);\s*\}\s*v2DirApply\(true\)/);
});

test("assistant hands focus to the input and Escape respects a dialog above it", () => {
  const wire = section("function wireAssistant()", 'document.addEventListener("DOMContentLoaded", async () => {');
  assert.match(wire, /askStop.addEventListener\("click", \(\) => \{ input.focus\(\);/);
  assert.match(wire, /input.focus\(\);\s*input.value = "";\s*askSend\(q\)/);
  assert.match(wire, /document.addEventListener\("keydown"[^]*?otherDialog[^]*?if \(otherDialog[^]*?return;[^]*?open\(false\);/);
});

test("shared display preferences store only independent, validated theme and text values", () => {
  const values = new Map([["abilityfinder.v2", "keep this untouched"]]);
  let storageEvent;
  const ctx = { localStorage: { getItem: key => values.get(key) ?? null, setItem: (key, value) => values.set(key, value) },
    addEventListener(type, fn) { assert.equal(type, "storage"); storageEvent = fn; } };
  vm.runInNewContext(read("public/dbManager.js"), ctx);
  const prefs = ctx.AbilityFinderDisplay.prefs;
  assert.equal(prefs.get("theme", "dark"), "dark");
  prefs.set("theme", "light");
  prefs.set("fontScale", 1.25);
  prefs.set("fontScale", 9);
  prefs.set("answers", "discard this");
  assert.deepEqual([...values], [["abilityfinder.v2", "keep this untouched"], ["abilityfinder.display.theme", '"light"'], ["abilityfinder.display.fontScale", "1.25"]]);
  const updates = [];
  prefs.listen((key, value) => updates.push([key, value]));
  storageEvent({ key: "abilityfinder.v2" });
  storageEvent({ key: "abilityfinder.display.theme" });
  assert.deepEqual(updates, [["theme", "light"]]);
  Object.defineProperty(ctx, "localStorage", { get() { throw Error("blocked"); } });
  assert.doesNotThrow(() => prefs.set("theme", "dark"));
  assert.equal(prefs.get("fontScale", 1), 1);
  for (const file of ["public/guides/aadl.html", "public/fr/confidentialite.html"]) {
    const html = read(file);
    assert.match(html, /class="skip-link" href="#main-content"/);
    assert.match(html, /<main id="main-content" tabindex="-1"/);
    assert.match(html, /class="guide-display"/);
    assert.doesNotMatch(html, /<style\b|\sstyle="|<script(?![^>]*(?:src=|application\/ld\+json))[^>]*>/);
  }
});

test("the home motion button uses the existing setting and is hidden for device reduction", () => {
  assert.match(app, /id="heroMotion"[^\n]*a11y.motion \? "display.motionPlay" : "display.motionPause"/);
  assert.match(app, /getElementById\("heroMotion"\)\?\.addEventListener\("click", \(\) => \{\s*a11y.motion = !a11y.motion;\s*applyA11y\(\);\s*persistA11y\(\);/);
  assert.match(css, /@media \(prefers-reduced-motion: reduce\) \{ html.v2 \.hero-motion \{ display: none; \}/);
});
