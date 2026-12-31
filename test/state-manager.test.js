"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const {
  StateChangeEmitter,
  cleanA11y,
  buildPersistedState,
  restorePersistedState,
  sanitizeLegacyState,
} = require("../public/stateManager.js");

test("cleanA11y migrates legacy booleans and only allows known display settings", () => {
  const defaults = cleanA11y();
  assert.deepEqual(cleanA11y({ spacing: true, contrast: true, fontScale: 1.25, links: true }), {
    ...defaults, spacing: 1, easyFont: true, contrast: 1, fontScale: 1.25, links: true,
  });
  assert.deepEqual(cleanA11y({ contrast: 3, spacing: "1", lineHeight: true, colour: 1.5,
    fontScale: Infinity, links: 1, cursor: "on", biggerPanel: [], unexpected: true }), defaults);
  assert.deepEqual(cleanA11y([]), defaults);
  const current = { ...defaults, fontScale: 0.9, spacing: 1, contrast: 2, colour: 2, lineHeight: 1,
    decoration: true, cursor: true, align: true, guide: true, biggerPanel: true };
  assert.deepEqual(cleanA11y(current), current, "the new Wide setting does not force the font toggle on");
});

const validSelections = {
  disabilities: ["physical", "autism", "other"],
  ageBands: ["under6", "6to11", "19to59"],
  situations: ["elementary", "student", "working", "none"],
  functionalNeeds: ["dailyLiving", "equipment", "communication", "memorySafety", "sensory", "homeAccess", "careCoordination", "fatiguePain", "none", "unsure"],
  circumstances: ["homeowner", "vehicleOwner", "none", "unsure"],
  provinces: ["AB", "BC", "other"],
  cities: ["Calgary", "Edmonton", "Vancouver"],
  citiesByProvince: { AB: ["Calgary", "Edmonton"], BC: ["Vancouver"] },
  benefitIds: ["dtc", "aish"],
  progressStages: ["saved", "submitted"],
};

const blankAnswers = () => ({
  forWho: null,
  disabilities: [],
  ageBand: null,
  ageGroup: null,
  disabilityVerified: null,
  autismDiagnosis: null,
  onsetBefore18: null,
  canWalkFar: null,
  functionalNeeds: [],
  province: null,
  msp: null,
  bcAssistance: null,
  circumstances: [],
  citizenPR: null,
  dtc: null,
  situation: [],
  income: null,
  city: null,
  postal: null,
});

function liveState() {
  return {
    answers: {
      ...blankAnswers(),
      forWho: "self",
      disabilities: ["physical"],
      citizenPR: true,
      income: "low",
      postal: "T2P 1J9",
      untrusted: "must not persist",
    },
    view: "browse",
    stepIndex: 3,
    detailId: "dtc",
    detailFrom: "browse",
    helpTopic: "msp",
    helpReturnStep: 7,
    progress: { dtc: "submitted" },
    groupMode: "category",
    browseQuery: "tax",
    browseTheme: "money",
    browseLevel: "Federal",
    browseDis: "physical",
    a11y: { fontScale: 1.2, spacing: true, contrast: false, links: true, guide: false, motion: true },
    lang: "fr",
    theme: "light",
    askConsent: true,
    askHistory: [{ role: "user", content: "private question" }],
    calculate: () => "not state",
    validSelections,
  };
}

test("buildPersistedState whitelists app selections and excludes free-text/private runtime context", () => {
  const saved = buildPersistedState(liveState());

  assert.equal(saved.schemaVersion, 2);
  assert.equal(saved.answers.forWho, "self");
  assert.equal(saved.answers.citizenPR, true);
  assert.deepEqual(saved.answers.disabilities, ["physical"]);
  assert.equal("postal" in saved.answers, false);
  assert.equal("untrusted" in saved.answers, false);
  assert.equal("askHistory" in saved, false);
  assert.equal("calculate" in saved, false);
  assert.deepEqual(saved.progress, { dtc: "submitted" });
  assert.equal(saved.helpTopic, "msp");
  assert.equal(saved.helpReturnStep, 7);
  assert.deepEqual(saved.ui, {
    programChanges: null,
    groupMode: "category",
    browseQuery: "tax",
    browseTheme: "money",
    browseLevel: "Federal",
    browseDis: "physical",
    browseNeed: "all",
    a11y: { fontScale: 1.2, spacing: 1, contrast: false, links: true, guide: false, motion: true,
      lineHeight: false, colour: false, decoration: false, cursor: false, align: false, biggerPanel: false, easyFont: true },
    lang: "fr",
    theme: "light",
    askConsent: true,
  });
  const withNeed = buildPersistedState({ ...liveState(), browseNeed: "transitBarrier",
    validSelections: { ...validSelections, browseNeeds: ["transitBarrier"] } });
  assert.equal(withNeed.ui.browseNeed, "transitBarrier");
  const badNeed = buildPersistedState({ ...liveState(), browseNeed: "made-up",
    validSelections: { ...validSelections, browseNeeds: ["transitBarrier"] } });
  assert.equal(badNeed.ui.browseNeed, "all");
});

test("restorePersistedState returns clean defaults when no initial data exists", () => {
  const restored = restorePersistedState({}, {
    answers: blankAnswers(),
    theme: "dark",
  });

  assert.deepEqual(restored.answers, blankAnswers());
  assert.equal(restored.view, "landing");
  assert.equal(restored.stepIndex, 0);
  assert.equal(restored.detailId, null);
  assert.deepEqual(restored.progress, {});
  assert.equal(restored.groupMode, "priority");
  assert.equal(restored.browseTheme, "all");
  assert.equal(restored.browseLevel, "all");
  assert.equal(restored.browseDis, "all");
  assert.equal(restored.lang, "en");
  assert.equal(restored.theme, "dark");
  assert.equal(restored.askConsent, false);
});

test("restorePersistedState rejects malformed values that could break rendering", () => {
  const restored = restorePersistedState({
    answers: {
      forWho: { bad: true },
      disabilities: "physical",
      citizenPR: "yes",
    },
    view: "made-up-view",
    stepIndex: -4,
    detailId: 123,
    detailFrom: "elsewhere",
    progress: ["not-an-object"],
    ui: {
      groupMode: "sideways",
      browseQuery: { bad: true },
      browseLevel: "International",
      a11y: { fontScale: 100, spacing: "yes" },
      lang: "es",
      theme: "neon",
      askConsent: "true",
    },
  }, { answers: blankAnswers(), theme: "light", validSelections });

  assert.deepEqual(restored.answers, blankAnswers());
  assert.equal(restored.view, "landing");
  assert.equal(restored.stepIndex, 0);
  assert.equal(restored.detailId, null);
  assert.equal(restored.groupMode, "priority");
  assert.equal(restored.browseQuery, "");
  assert.equal(restored.browseLevel, "all");
  assert.equal(restored.a11y.fontScale, 1);
  assert.equal(restored.a11y.spacing, false);
  assert.equal(restored.lang, "en");
  assert.equal(restored.theme, "light");
  assert.equal(restored.askConsent, false);
});

test("restorePersistedState keeps every current uncertainty-help topic and rejects unknown ones", () => {
  for (const helpTopic of ["disabilities", "documentation", "autismAssessment", "functionalNeeds", "msp", "bcAssistance", "circumstances", "dtc"]) {
    const restored = restorePersistedState({ view: "help", helpTopic, helpReturnStep: 6 }, {
      answers: blankAnswers(),
      theme: "dark",
      validSelections,
    });
    assert.equal(restored.view, "help");
    assert.equal(restored.helpTopic, helpTopic);
    assert.equal(restored.helpReturnStep, 6);
  }

  const rejected = restorePersistedState({ view: "help", helpTopic: "made-up" }, {
    answers: blankAnswers(),
    theme: "dark",
    validSelections,
  });
  assert.equal(rejected.view, "wizard");
  assert.equal(rejected.helpTopic, null);
});

test("restorePersistedState rejects unknown catalog selections and progress IDs", () => {
  const restored = restorePersistedState({
    answers: {
      ...blankAnswers(),
      disabilities: ["physical", "made-up"],
      situation: ["working", "made-up"],
      province: "made-up",
      city: "Not A Place",
    },
    progress: { dtc: "submitted", fakeBenefit: "submitted", aish: "made-up" },
    ui: { browseDis: "made-up" },
  }, { answers: blankAnswers(), theme: "dark", validSelections });

  assert.deepEqual(restored.answers.disabilities, ["physical"]);
  assert.deepEqual(restored.answers.situation, ["working"]);
  assert.equal(restored.answers.province, null);
  assert.equal(restored.answers.city, null);
  assert.deepEqual(restored.progress, { dtc: "submitted" });
  assert.equal(restored.browseDis, "all");
});

test("restorePersistedState preserves a valid BC city and new conservative matching answers", () => {
  const restored = restorePersistedState({
    answers: {
      ...blankAnswers(),
      forWho: "child",
      disabilities: ["physical"],
      ageBand: "6to11",
      ageGroup: "child",
      disabilityVerified: "yes",
      functionalNeeds: ["equipment"],
      province: "BC",
      msp: "yes",
      bcAssistance: "none",
      circumstances: ["none"],
      situation: ["elementary"],
      city: "Vancouver",
    },
  }, { answers: blankAnswers(), theme: "dark", validSelections });

  assert.equal(restored.answers.province, "BC");
  assert.equal(restored.answers.city, "Vancouver");
  assert.equal(restored.answers.ageBand, "6to11");
  assert.deepEqual(restored.answers.functionalNeeds, ["equipment"]);
  assert.deepEqual(restored.answers.situation, ["elementary"]);
});

test("exact ages from the brief v42 field are discarded while its derived band survives", () => {
  const restored = restorePersistedState({ answers: { ...blankAnswers(), age: 34, ageBand: "19to59", ageGroup: "adult" } }, {
    answers: blankAnswers(), theme: "dark", validSelections,
  });
  assert.equal("age" in restored.answers, false);
  assert.equal(restored.answers.ageBand, "19to59");
  assert.equal(restored.answers.ageGroup, "adult");
});

test("sanitizeLegacyState applies the whitelist and preserves supported legacy UI state", () => {
  const migrated = sanitizeLegacyState({
    answers: {
      ...blankAnswers(),
      forWho: "self",
      income: "low",
      postal: "T2P 1J9",
      unexpected: "private",
    },
    view: "results",
    groupMode: "category",
    ui: { theme: "light", askConsent: true },
    unexpectedRoot: "private",
  }, validSelections);

  assert.equal(migrated.answers.postal, undefined);
  assert.equal(migrated.answers.unexpected, undefined);
  assert.equal(migrated.unexpectedRoot, undefined);
  assert.equal(migrated.ui.groupMode, "category");
  assert.equal(migrated.ui.theme, "light");
  assert.equal(migrated.ui.askConsent, true);
});

test("StateChangeEmitter notifies every subscriber and supports unsubscribe", () => {
  const events = new StateChangeEmitter();
  const seen = [];
  const unsubscribe = events.subscribe((reason) => seen.push(`first:${reason}`));
  events.subscribe((reason) => seen.push(`second:${reason}`));

  events.emit("answer-change");
  unsubscribe();
  events.emit("filter-change");

  assert.deepEqual(seen, [
    "first:answer-change",
    "second:answer-change",
    "second:filter-change",
  ]);
});


test("restore validates cities against the province catalogue, including Ontario", () => {
  const selections = {
    ...validSelections,
    provinces: ["AB", "BC", "ON", "other"],
    cities: [...validSelections.cities, "Toronto"],
    citiesByProvince: { ...validSelections.citiesByProvince, ON: ["Toronto"], other: [] },
  };
  for (const [province, city, expected] of [
    ["ON", "Toronto", "Toronto"], ["ON", "Unknown", null],
    ["ON", "Calgary", null], ["AB", "Calgary", "Calgary"],
    ["BC", "Vancouver", "Vancouver"], ["AB", "Vancouver", null],
    ["BC", "Calgary", null], ["other", "Toronto", null],
    ["unknown", "Toronto", null],
  ]) {
    const restored = restorePersistedState({ answers: { province, city } }, {
      answers: blankAnswers(), validSelections: selections,
    });
    assert.equal(restored.answers.city, expected, `${province}: ${city}`);
  }
  for (const citiesByProvince of [undefined, {}]) {
    const restored = restorePersistedState({ answers: { province: "ON", city: "Toronto" } }, {
      answers: blankAnswers(), validSelections: { ...selections, citiesByProvince },
    });
    assert.equal(restored.answers.city, null);
  }
});
