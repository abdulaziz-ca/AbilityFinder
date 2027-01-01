"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const appjs = fs.readFileSync(path.join(__dirname, "..", "public", "app.js"), "utf8");

test("init wires accessibility before it records history.state (guards the #200 readiness signal)", () => {
  const start = appjs.indexOf('addEventListener("DOMContentLoaded"');
  assert.ok(start !== -1, "DOMContentLoaded init handler not found in public/app.js");
  const body = appjs.slice(start);
  const wire = body.indexOf("wireAccessibility()");
  const stamp = body.indexOf('history.replaceState({ ...homeEntry, ...kept, view, stepIndex, detailId, topicId }');
  assert.ok(wire !== -1, "wireAccessibility() call not found in the init handler");
  assert.ok(stamp !== -1, "history.replaceState({ view, stepIndex, detailId, topicId }) not found in the init handler");
  assert.ok(
    wire < stamp,
    "wireAccessibility() must run BEFORE history.replaceState so a non-null history.state proves the app is wired (e2e/app-ready.js waitForAppReady). Reordering silently disarms the readiness wait."
  );
});

test("the readiness helper keys off history.state, matching the init invariant", () => {
  const helper = fs.readFileSync(path.join(__dirname, "..", "e2e", "app-ready.js"), "utf8");
  assert.match(helper, /history\.state/, "e2e/app-ready.js must wait on history.state to stay in sync with the init handler");
});

const vm = require("node:vm");
const publicSource = file => fs.readFileSync(path.join(__dirname, "..", "public", file), "utf8");
const appSlice = (start, end) => appjs.slice(appjs.indexOf(start), appjs.indexOf(end, appjs.indexOf(start)));
function wizardFixture() {
  const context = vm.createContext({
    AbilityFinderState: require("../public/stateManager"),
    icon: () => "", document: { documentElement: { classList: { contains: () => true } } },
  });
  vm.runInContext(publicSource("data.js") + "\n" + publicSource("i18n.js") + "\n" + [
    appSlice("const DATA_PACKS", "const BROWSE_LEVELS"),
    appSlice("function lifeEventNoteHtml", "function validFeedbackEmail"),
    appSlice("function renderStep", "/* Another person means other answers"),
    appSlice("function valueLabel(", "function renderAnswerChips"),
    appSlice("function reqEscape", "function reqCount"),
    appSlice("function benefitIsLocal", "function benefitSearchText"),
    appSlice("function isDesignV2", "/* Design v2 results overview"),
    appSlice("const HELP_PAGES", "function wireHelpPage"),
  ].join("\n") + `
    const PROVINCE_NAME = {};
    globalThis.renderQuestions = (province, forWho, ageBand, lang) => {
      LANG = lang;
      answers = { ...BLANK(), province, forWho, ageBand, ageGroup: ageGroupForBand(ageBand) || 'child', disabilities: ['autism', 'physical'] };
      return visibleSteps().map((step, i) => {
        stepIndex = i;
        return { id: step.id, topic: step.sideNote?.topic, html: renderStep(step) };
      });
    };
    globalThis.renderHelp = (topic, lang) => { LANG = lang; return renderHelpPage(topic); };
    globalThis.stepIds = STEPS.map(s => s.id);
  `, context);
  return context;
}

const personModes = ["self", "child", "family"];
const places = ["AB", "BC", "ON", "SK", "MB", "NB", "NS", "PE", "NL", "QC", "YT", "NT", "NU", "other"];
const ages = ["under6", "6to11", "12to15", "16to17", "18", "19to59", "60to64", "65plus", null];
const onlyProperNames = new Set(["Alberta", "Manitoba", "Ontario", "Saskatchewan", "Yukon", "Nunavut", "Programme de solidarité sociale", "Programme de revenu de base", "Programme d’aide sociale"]);
const capture = (html, pattern) => [...html.matchAll(pattern)].map(m => m[1].trim());

test("every wizard question, option, subline and side note renders in French", () => {
  const { renderQuestions, renderHelp, stepIds } = wizardFixture();
  const seen = new Set(), help = new Set();
  for (const place of places) for (const who of personModes) for (const age of ages) {
    const en = renderQuestions(place, who, age, "en");
    const fr = renderQuestions(place, who, age, "fr");
    assert.deepEqual(fr.map(s => s.id), en.map(s => s.id));
    en.forEach(({ id, topic, html }, i) => {
      seen.add(id);
      if (topic) help.add(topic);
      const label = `${id}: ${place}/${who}/${age}`;
      const panels = [
        ["question", /id="wizard-question"[^>]*>([^<]+)</g, false],
        ["help", /id="wizard-help"[^>]*>([^<]+)</g, false],
        ["option", /class="label">([^<]+)</g, true],
        ["subline", /class="sub">([^<]+)</g, false],
        ["side note", /class="sn-(?:label|sub)">([^<]+)</g, false],
      ];
      for (const [kind, re, proper] of panels) {
        const original = capture(html, re), translated = capture(fr[i].html, re);
        assert.equal(translated.length, original.length, `${label} ${kind}`);
        if (kind === "question" || kind === "help") assert.equal(original.length, 1, label);
        original.forEach((text, k) => {
          if (!proper || !onlyProperNames.has(text)) assert.notEqual(translated[k], text, `${label} ${kind}: ${text}`);
        });
      }
      if (id === "city") {
        const selectText = /<option\b[^>]*>([^<]+)<\/option>/g;
        const original = capture(html, selectText), translated = capture(fr[i].html, selectText);
        assert.equal(translated.length, original.length, label);
        assert.notEqual(translated[0], original[0], label); // placeholder
        original.forEach((text, k) => {
          // All other choices are municipality names from the catalogue.
          if (text.startsWith("Other /")) assert.notEqual(translated[k], text, label);
        });
      }
    });
  }
  assert.deepEqual([...seen].sort(), [...stepIds].sort());
  for (const topic of help) {
    const en = renderHelp(topic, "en"), fr = renderHelp(topic, "fr");
    for (const re of [/<h1[^>]*>([^<]+)</g, /<h4>([^<]+)</g]) {
      const headings = capture(en, re);
      const translated = capture(fr, re);
      assert.equal(translated.length, headings.length, topic);
      headings.forEach((heading, i) => assert.notEqual(translated[i], heading, topic));
    }
    assert.match(fr, /Retour à la question/, topic);
  }
});

test("MSP uses the right verb for the three wizard subjects", () => {
  const { renderQuestions } = wizardFixture();
  const forms = ["Are you", "Is your child", "Is your family member"];
  personModes.forEach((who, i) => {
    const { html } = renderQuestions("BC", who, "19to59", "en").find(s => s.id === "msp");
    assert.ok(capture(html, /id="wizard-question"[^>]*>([^<]+)</g)[0].startsWith(`${forms[i]} enrolled`), who);
  });
});
