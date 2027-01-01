#!/usr/bin/env node
/**
 * Generates src/benefits-context.js from public/data.js.
 *
 * The assistant searches the site's verified federal, provincial and local
 * records instead of trusting the model's memory. It gets only a short list of
 * matches and redacted details. The guide keeps the checked amounts and limits.
 *
 * Run after editing the BENEFITS array in data.js:
 *     npm run gen:context
 */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const {
  assertGroundingNarrativeSafe,
  redactGroundingNarrative,
} = require("./benefits-context-safety");
const { buildLinkCatalogue } = require("./link-sources");

const ROOT = path.join(__dirname, "..");
const SRC = path.join(ROOT, "public", "data.js");
const GRANTS_SRC = path.join(ROOT, "public", "grants-data.js");
const ORGS_SRC = path.join(ROOT, "public", "orgs-data.js");
const APP = path.join(ROOT, "public", "app.js");
const OUT = path.join(ROOT, "src", "benefits-context.js");
const OUT_LINKS = path.join(ROOT, "src", "links.js");

const ctx = { window: {}, document: {}, console };
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(SRC, "utf8") +
    '\n;globalThis.__B = typeof BENEFITS !== "undefined" ? BENEFITS : null;' +
    '\n;globalThis.__BC_CITIES = typeof BC_CITIES !== "undefined" ? BC_CITIES : null;' +
    '\n;globalThis.__ON_CITIES = typeof ON_CITIES !== "undefined" ? ON_CITIES : null;' +
    '\n;globalThis.__SK_CITIES = typeof SK_CITIES !== "undefined" ? SK_CITIES : [];' +
    '\n;globalThis.__MB_CITIES = typeof MB_CITIES !== "undefined" ? MB_CITIES : [];' +
    '\n;globalThis.__NB_CITIES = typeof NB_CITIES !== "undefined" ? NB_CITIES : [];' +
    '\n;globalThis.__NS_CITIES = typeof NS_CITIES !== "undefined" ? NS_CITIES : [];' +
    '\n;globalThis.__PE_CITIES = typeof PE_CITIES !== "undefined" ? PE_CITIES : [];' +
    '\n;globalThis.__NL_CITIES = typeof NL_CITIES !== "undefined" ? NL_CITIES : [];' +
    '\n;globalThis.__QC_CITIES = typeof QC_CITIES !== "undefined" ? QC_CITIES : [];' +
    '\n;globalThis.__SHARED_CITIES = typeof SHARED_CITIES !== "undefined" ? SHARED_CITIES : {};' +
    '\n;globalThis.__CITIES = CITIES_BY_PROVINCE;' +
    '\n;globalThis.__ON_REGIONS = typeof ON_REGIONS !== "undefined" ? ON_REGIONS : [];' +
    '\n;globalThis.__HELP = typeof HELP_ORGS !== "undefined" ? HELP_ORGS : null;' +
    // Province fallback maps. These are reached only through answer-dependent link
    // functions, so addLink() never saw them and skipped them silently — three of the six
    // values were unmonitored. They are a small fixed set of already-written URLs, so they
    // are registered directly rather than by evaluating a function with invented answers.
    '\n;globalThis.__STUDENT_AID = typeof STUDENT_AID !== "undefined" ? STUDENT_AID : null;' +
    '\n;globalThis.__TWO_ELEVEN = typeof TWO_ELEVEN !== "undefined" ? TWO_ELEVEN : null;' +
    '\n;globalThis.__EMPLOYMENT = typeof EMPLOYMENT !== "undefined" ? EMPLOYMENT : null;' +
    '\n;globalThis.__FED_STUDENT_AID = typeof FED_STUDENT_AID !== "undefined" ? FED_STUDENT_AID : null;' +
    '\n;globalThis.__NATIONAL_211 = typeof NATIONAL_211 !== "undefined" ? NATIONAL_211 : null;' +
    "\n" + fs.readFileSync(GRANTS_SRC, "utf8") +
    '\n;globalThis.__GRANTS = typeof GRANTS_DIRECTORY !== "undefined" ? GRANTS_DIRECTORY : null;' +
    "\n" + fs.readFileSync(ORGS_SRC, "utf8") +
    '\n;globalThis.__ORGS = typeof ORGS_DIRECTORY !== "undefined" ? ORGS_DIRECTORY : null;',
  ctx
);

const allBenefits = ctx.__B;
if (!Array.isArray(allBenefits) || allBenefits.length === 0) {
  console.error("gen:context — could not read BENEFITS from data.js");
  process.exit(1);
}

const appSource = fs.readFileSync(APP, "utf8");
const bcEnabledMatch = /^const BC_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!bcEnabledMatch) {
  throw new Error("gen:context — could not find literal const BC_ENABLED = true/false in public/app.js");
}
const bcEnabled = bcEnabledMatch[1] === "true";
const bcCities = ctx.__BC_CITIES;
if (!Array.isArray(bcCities)) {
  throw new Error("gen:context — could not read BC_CITIES from data.js");
}
const onEnabledMatch = /^const ON_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!onEnabledMatch) {
  throw new Error("gen:context — could not find literal const ON_ENABLED = true/false in public/app.js");
}
const onEnabled = onEnabledMatch[1] === "true";
const onCities = ctx.__ON_CITIES;
if (!Array.isArray(onCities)) {
  throw new Error("gen:context — could not read ON_CITIES from data.js");
}
const skEnabledMatch = /^const SK_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!skEnabledMatch) {
  throw new Error("gen:context — could not find literal const SK_ENABLED = true/false in public/app.js");
}
const skEnabled = skEnabledMatch[1] === "true";
const skCities = ctx.__SK_CITIES || [];
const sharedCities = ctx.__SHARED_CITIES || {};
// Shared border cities (Lloydminster) stay with their Alberta records.
const benefitIsSaskatchewan = (b) => b.level === "Saskatchewan" || (skCities.includes(b.level) && !sharedCities[b.level]);
const mbEnabledMatch = /^const MB_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!mbEnabledMatch) {
  throw new Error("gen:context — could not find literal const MB_ENABLED = true/false in public/app.js");
}
const mbEnabled = mbEnabledMatch[1] === "true";
const mbCities = ctx.__MB_CITIES || [];
const benefitIsManitoba = (b) => b.level === "Manitoba" || mbCities.includes(b.level);
const nbEnabledMatch = /^const NB_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!nbEnabledMatch) {
  throw new Error("gen:context — could not find literal const NB_ENABLED = true/false in public/app.js");
}
const nbEnabled = nbEnabledMatch[1] === "true";
const nbCities = ctx.__NB_CITIES || [];
const benefitIsNewBrunswick = (b) => b.level === "New Brunswick" || nbCities.includes(b.level);
const nsEnabledMatch = /^const NS_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!nsEnabledMatch) {
  throw new Error("gen:context — could not find literal const NS_ENABLED = true/false in public/app.js");
}
const nsEnabled = nsEnabledMatch[1] === "true";
const nsCities = ctx.__NS_CITIES || [];
const benefitIsNovaScotia = (b) => b.level === "Nova Scotia" || nsCities.includes(b.level);
const peEnabledMatch = /^const PE_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!peEnabledMatch) {
  throw new Error("gen:context — could not find literal const PE_ENABLED = true/false in public/app.js");
}
const peEnabled = peEnabledMatch[1] === "true";
const peCities = ctx.__PE_CITIES || [];
const benefitIsPrinceEdwardIsland = (b) => b.level === "Prince Edward Island" || peCities.includes(b.level);
const nlEnabledMatch = /^const NL_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!nlEnabledMatch) {
  throw new Error("gen:context — could not find literal const NL_ENABLED = true/false in public/app.js");
}
const nlEnabled = nlEnabledMatch[1] === "true";
const nlCities = ctx.__NL_CITIES || [];
const benefitIsNewfoundlandandLabrador = (b) => b.level === "Newfoundland and Labrador" || nlCities.includes(b.level);
const qcEnabledMatch = /^const QC_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!qcEnabledMatch) {
  throw new Error("gen:context — could not find literal const QC_ENABLED = true/false in public/app.js");
}
const qcEnabled = qcEnabledMatch[1] === "true";
const qcCities = ctx.__QC_CITIES || [];
// Beaumont is also in Alberta and Amherst in Nova Scotia, so check the province rule too.
const benefitIsQuebec = (b) => b.level === "Quebec" || (qcCities.includes(b.level) && (b.requires || []).includes("qc"));
const benefitIsBritishColumbia = (b) =>
  b.level === "British Columbia" || b.level === "Metro Vancouver" || bcCities.includes(b.level);
const onRegions = ctx.__ON_REGIONS || [];
const benefitIsOntario = (b) =>
  b.level === "Ontario" || onCities.includes(b.level) || onRegions.includes(b.level);
let benefits = allBenefits;
if (!bcEnabled) benefits = benefits.filter((b) => !benefitIsBritishColumbia(b));
if (!onEnabled) benefits = benefits.filter((b) => !benefitIsOntario(b));
if (!skEnabled) benefits = benefits.filter((b) => !benefitIsSaskatchewan(b));
if (!mbEnabled) benefits = benefits.filter((b) => !benefitIsManitoba(b));
if (!nbEnabled) benefits = benefits.filter((b) => !benefitIsNewBrunswick(b));
if (!nsEnabled) benefits = benefits.filter((b) => !benefitIsNovaScotia(b));
if (!peEnabled) benefits = benefits.filter((b) => !benefitIsPrinceEdwardIsland(b));
if (!nlEnabled) benefits = benefits.filter((b) => !benefitIsNewfoundlandandLabrador(b));
if (!qcEnabled) benefits = benefits.filter((b) => !benefitIsQuebec(b));
console.log(
  `BC_ENABLED=${bcEnabled} ON_ENABLED=${onEnabled} SK_ENABLED=${skEnabled} MB_ENABLED=${mbEnabled} NB_ENABLED=${nbEnabled} NS_ENABLED=${nsEnabled} PE_ENABLED=${peEnabled} NL_ENABLED=${nlEnabled} QC_ENABLED=${qcEnabled} — excluded ${allBenefits.length - benefits.length} dark-province entries; generating ${benefits.length} entries.`
);

const clean = (s) => String(s ?? "").replace(/\s+/g, " ").trim();

const byId = new Map(benefits.map((b) => [b.id, b]));

// PRACTITIONER_FORMS lives in app.js, not data.js. It is the verified answer to
// "which form does my doctor sign" — the ungrounded model got this wrong too
// (it called T2201 the "Medical Certificate"). Pull just that object literal
// rather than evaluating app.js, which expects a DOM.
const formsMatch = /const PRACTITIONER_FORMS = (\{[\s\S]*?\});/.exec(appSource);
if (!formsMatch) {
  console.error("gen:context — could not find PRACTITIONER_FORMS in app.js");
  process.exit(1);
}
const forms = vm.runInNewContext(`(${formsMatch[1]})`);

// Evaluate the same switch-driven labels that the browser uses, not a second scope list.
const scopeInputs = appSource.match(/^const (?:[A-Z]{2}_ENABLED|_SCOPE_FULL|_SCOPE_ABBR) = .*;$/gm) || [];
const { provinces, abbreviations } = vm.runInNewContext(
  scopeInputs.join("\n") + "\n({ provinces: _SCOPE_FULL, abbreviations: _SCOPE_ABBR })"
);
const scope = {
  label: `Federal programs across Canada, plus selected programs in ${provinces.join(", ")} and their listed cities. In the territories, AbilityFinder lists federal and territorial programs and only a few city programs.`,
  provinces,
  places: Object.fromEntries(provinces.map((province, i) => {
    const code = ({ Alberta: "AB", PEI: "PE" })[abbreviations[i]] || abbreviations[i];
    const extras = code === "ON" ? onRegions : code === "BC" ? ["Metro Vancouver"] : code === "AB" ? ["Spruce Grove area"] : [];
    return [province, [code, ...(ctx.__CITIES[code] || []).filter(city => !city.startsWith("Other /")), ...extras]];
  })),
};
// Evaluate only the geographic `met` predicates, never personal eligibility.
// Use the same registry (and Metro Vancouver list) as the questionnaire.
const reqsSource = /^const ageIn = [\s\S]*?^const REQS = \{[\s\S]*?^\};/m.exec(appSource)?.[0];
if (!reqsSource) throw new Error("Could not find the app's geographic gates");
const answers = {};
const reqs = vm.runInContext(`const answers = globalThis.__answers;\n${reqsSource}\nREQS`,
  Object.assign(ctx, { __answers: answers }));
const geographic = key => /\banswers\.(?:city|province)\b/.test(String(reqs[key]?.met));
const codes = [...Object.keys(ctx.__CITIES), "YT", "NT", "NU"];
const cityLists = Object.fromEntries(codes.map(code => [code,
  (ctx.__CITIES[code] || []).filter(city => !city.startsWith("Other /"))]));
const regions = new Set([...onRegions, "Metro Vancouver", "Spruce Grove area"]);
const placeCodes = new Map(Object.entries(scope.places).flatMap(([province, [code, ...places]]) =>
  [province, ...places].map(place => [place, codes.filter(c => c === code || cityLists[c].includes(place))])));
// These records have narrower service than their province rule. The BC Transit
// registration map verifies handyDART communities; the Taxi Saver record only
// verifies the Victoria system. The NS record names two regions but has no city
// gate of its own. Reuse the app's city gates for those same regions.
const bcRegistration = vm.runInContext("BC_TRANSIT_HANDYDART_REGISTRATION", ctx);
const restricted = {
  "handydart-bctransit": city => Object.hasOwn(bcRegistration, city),
  "taxi-saver-bctransit": city => bcRegistration[city]?.startsWith("https://www.bctransit.com/victoria/"),
  "ns-community-bus-pass": () => reqs.halifaxArea.met() || reqs.sydneyArea.met(),
};
const unspecified = "\u0000no-such-place";
const regionalMembers = {};
function serviceArea(b) {
  // This is a link finder, not a program with a verified service area.
  if (b.level === "Your community") return {};
  const gates = (b.requires || []).filter(geographic);
  const federal = b.level === "Federal";
  const levelCodes = federal ? codes : placeCodes.get(b.level);
  if (!levelCodes) throw new Error(`Unknown service area for ${b.id}: ${b.level}`);
  const byCode = {};
  for (const code of levelCodes) {
    answers.province = code;
    const meets = city => {
      answers.city = city;
      return gates.every(key => reqs[key].met());
    };
    const unrestricted = meets(unspecified) && !restricted[b.id];
    const matches = city => meets(city) && (!restricted[b.id] || restricted[b.id](city));
    const included = cityLists[code].filter(matches);
    if (unrestricted) {
      if (!federal && cityLists[code].includes(b.level)) byCode[code] = { cities: [b.level] };
      else if (!regions.has(b.level)) {
        const except = cityLists[code].filter(city => !included.includes(city));
        byCode[code] = except.length ? { except } : true;
      }
    } else if (included.length) byCode[code] = { cities: included };
    if (regions.has(b.level) && byCode[code]?.cities) {
      regionalMembers[b.level] ||= new Set();
      for (const city of byCode[code].cities) regionalMembers[b.level].add(city);
    }
  }
  if (!Object.keys(byCode).length) throw new Error(`No verified service area for ${b.id}`);
  return byCode;
}

const formContext = Object.entries(forms).filter(([id]) => byId.has(id)).map(([id, label]) => {
  const name = redactGroundingNarrative(clean(byId.get(id).name));
  return `- ${name}: a practitioner signs ${clean(label)}.`;
}).join("\n");

/** Search aliases for a benefit: title, acronym, and any form code. */
function keysFor(b) {
  const keys = new Set();
  const name = clean(b.name);
  // Parentheticals can describe the audience rather than name the program.
  // Only a standalone acronym is a named alias, not "income & disability assistance".
  const bare = name.split(/\s+[—–]\s+/)[0].replace(/\s*\([^)]*\)\s*/g, " ").trim();
  const firstSentence = clean(b.detail?.about || b.summary).replace(/^The /i, "");
  const alias = firstSentence.toLowerCase().startsWith(`${bare.toLowerCase()} (`)
    ? firstSentence.slice(bare.length).match(/^ \(([A-Z][A-Z0-9-]{2,})\)/)?.[1] : null;
  const acronyms = [...new Set([...name.matchAll(/\(([A-Z][A-Z0-9-]{2,})\)/g)].map(m => m[1]).concat(alias || []))];
  if (bare.length >= 6) keys.add(bare);
  // Form codes ("T2201") route form questions to the right benefit.
  const form = forms[b.id];
  if (form) for (const m of String(form).matchAll(/\b([A-Z]+-?\d{3,})\b/g)) keys.add(m[1].toLowerCase());
  return { keys: [...keys], acronyms };
}

// Alternate names used in French for federal programs whose records are English.
const frenchNames = {
  "ei-sickness": ["prestations de maladie de l’assurance-emploi"],
  "ei-caregiving": ["prestations pour proches aidants de l’assurance-emploi","prestations de compassion"],
  "oas-gis": ["sécurité de la vieillesse","supplément de revenu garanti"],
  "veterans-disability": ["prestations d’invalidité d’anciens combattants canada"],
  "nihb": ["services de santé non assurés"],
  "jordans-principle": ["principe de jordan"],
  dtc: ["ciph", "crédit d'impôt pour personnes handicapées", "crédit d'impôt pour les personnes handicapées"],
  "cdb-adult": ["prestation canadienne pour les personnes handicapées"],
  "child-disability-benefit": ["prestation pour enfants handicapés"],
  "cpp-disability": ["invalidité du rpc", "prestations d'invalidité du régime de pensions du canada"],
  rdsp: ["reei", "régime enregistré d'épargne-invalidité"],
  "canadian-dental-care-plan": ["rcsd", "régime canadien de soins dentaires"],
};
const catalogue = {};
const details = {};
for (const b of benefits) {
  const name = redactGroundingNarrative(clean(b.name));
  const guide = [b.applyUrl, b.source].some((url) => /^https?:\/\//.test(
    typeof url === "function" ? url.staticUrl || "" : url || ""
  )) ? b.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") : null;
  assertGroundingNarrativeSafe(name, `${b.id} name`);
  const { keys, acronyms } = keysFor(b);
  const area = serviceArea(b);
  const d = b.detail || {};
  const about = redactGroundingNarrative(clean(d.about || b.summary));
  const summary = redactGroundingNarrative(clean(b.summary));
  assertGroundingNarrativeSafe(summary, `${b.id} summary`);
  catalogue[b.id] = [name, b.level, b.category, guide, [...keys, ...(frenchNames[b.id] || [])], acronyms, area, summary];
  const parts = about ? [`What it is: ${about}`] : [];
  if (d.steps?.length)
    parts.push(`How to apply:\n${d.steps.map((s, i) => `  ${i + 1}. ${redactGroundingNarrative(clean(s))}`).join("\n")}`);
  if (d.documents?.length)
    parts.push(`What you need:\n${d.documents.map((s) => `  - ${redactGroundingNarrative(clean(s))}`).join("\n")}`);
  if (d.tips?.length)
    parts.push(`Practical tips:\n${d.tips.map((s) => `  - ${redactGroundingNarrative(clean(s))}`).join("\n")}`);
  if (d.time) parts.unshift(`How long it takes (verified — you may state this): ${redactGroundingNarrative(clean(d.time))}`);
  if (!parts.length) continue;
  const text = parts.join("\n");
  assertGroundingNarrativeSafe(text, `${b.id} detail grounding`);
  details[b.id] = { text, ...(d.phone ? { phone: clean(d.phone) } : {}) };
}

const out = `// GENERATED FILE — DO NOT EDIT BY HAND.
// Regenerate with:  npm run gen:context
// Sources: public/data.js (BENEFITS, CITIES_BY_PROVINCE) + public/app.js (REQS, PRACTITIONER_FORMS)
//
// ${benefits.length} benefits. Figures are redacted on purpose — the assistant is
// told never to state an amount, and the surest way to hold a small model to
// that is to never show it one. It explains the concept and points at the guide.

/** Lookup rows: [name, place, category, guide slug, search aliases, acronyms, service area by code, search summary]. */
export const BENEFIT_SEARCH = {
${Object.entries(catalogue).map(([id, row]) => `  ${JSON.stringify(id)}: ${JSON.stringify(row)}`).join(",\n")}
};

/** Allowed exact form facts are kept separate from redacted narrative text. */
export const PRACTITIONER_FORM_CONTEXT = ${JSON.stringify(formContext)};

/** Injected only when the question matches — see retrieveMatches() in index.js. */
export const BENEFIT_DETAILS = ${JSON.stringify(details, null, 2)};

/** Generated from the live province switches that control catalogue inclusion. */
export const BENEFITS_SCOPE = Object.freeze(${JSON.stringify({
  ...scope,
  regions: Object.fromEntries(Object.entries(regionalMembers).map(([region, members]) => [region, [...members]])),
})});

export const BENEFIT_COUNT = ${benefits.length};
`;

function writeOrCheck(file, content) {
  if (!process.argv.includes("--check")) return fs.writeFileSync(file, content);
  if (!fs.existsSync(file) || fs.readFileSync(file, "utf8") !== content) {
    throw new Error(`${path.relative(ROOT, file)} is stale. Run npm run gen:context.`);
  }
}
writeOrCheck(OUT, out);
const detailChars = Object.values(details).reduce((a, d) => a + d.text.length, 0);
console.log(
  `gen:context — ${path.relative(ROOT, OUT)}\n` +
  `  indexed catalogue: ${JSON.stringify(catalogue).length} chars (only matches sent)\n` +
  `  details: ${Object.keys(details).length} benefits, ${detailChars} chars total, ` +
    `~${Math.round(detailChars / Object.keys(details).length)} each (sent on match)`
);

/* ---------------------------------------------------------------------------
   src/links.js — every official link we send people to, for the Phase 5A
   monitor. These carry the whole "how do I get it?" promise and rot silently.

   URLs can be functions of the user's answers (city-specific pages). A function
   may expose a safe staticUrl for monitoring; otherwise it cannot be checked
   without inventing a user, so it is skipped and counted rather than silently
   dropped.
--------------------------------------------------------------------------- */
// Link derivation lives in scripts/link-sources.js so this generator and the guard in
// test/data-procedure.test.js cannot disagree about it. They used to keep separate copies
// and drifted in #193.
const { links, skippedDynamic } = buildLinkCatalogue({
  benefits,
  helpOrgs: ctx.__HELP,
  grants: ctx.__GRANTS || [],
  orgs: ctx.__ORGS || [],
  studentAid: ctx.__STUDENT_AID,
  twoEleven: ctx.__TWO_ELEVEN,
  employment: ctx.__EMPLOYMENT,
  fedStudentAid: ctx.__FED_STUDENT_AID,
  national211: ctx.__NATIONAL_211,
});

const linksOut = `// GENERATED FILE — DO NOT EDIT BY HAND.
// Regenerate with:  npm run gen:context
// Sources of truth: public/data.js (BENEFITS.applyUrl/.source, HELP_ORGS),
// public/grants-data.js (GRANTS_DIRECTORY), public/orgs-data.js (ORGS_DIRECTORY)
//
// ${links.length} links. The monitor checks a bounded rotating batch every
// three hours, so this catalog can grow past the Workers FREE plan's 50
// external-subrequest per-invocation limit without dropping coverage.
// ${skippedDynamic} dynamic (function) URLs are skipped — they depend on the
// user's answers and expose no safe static URL to check.

export const LINKS = ${JSON.stringify(links, null, 2)};

export const SKIPPED_DYNAMIC = ${skippedDynamic};
`;

writeOrCheck(OUT_LINKS, linksOut);
console.log(
  `gen:context — wrote ${path.relative(ROOT, OUT_LINKS)}\n` +
  `  ${links.length} checkable links (rotating monitor batches them safely)` +
    `\n  ${skippedDynamic} dynamic URLs skipped (no safe static URL)`
);
for (const id of ["dtc", "multigenerational-home-renovation-tax-credit", "reddeer-fee-assistance", "stalbert-subsidy", "airdrie-fair-access"]) {
  const b = allBenefits.find((x) => x.id === id);
  const al = b.detail.aboutList;
  console.log(id, al ? ("lead=" + (al.lead ? "y" : "n") + " items=" + al.items.length) : "MISSING", "about=" + (b.detail.about ? "kept" : "LOST"));
}
