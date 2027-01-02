/* =============================================================================
   AbilityFinder — app (router + wizard + eligibility engine + guides)
   Views: landing → wizard → results → detail
   Plain JS, no build step, works from a local server.
   State is saved to IndexedDB + wired to the browser history so the Back
   button and reloads never lose the user's answers.
   ========================================================================== */

const DATA_PACKS = true;
// The index also names the unchanged, deployed full-data fallback. Core exports
// are configurable globals so full data.js can shadow them without redeclarations.
const CATALOGUE_INDEX = typeof BENEFIT_INDEX !== "undefined"
  ? BENEFIT_INDEX : BENEFITS.map(b => [b.id, b.level, null, b.category || ""]);
const catalogueById = new Map(CATALOGUE_INDEX.map(row => [row[0], row]));
const packRequests = new Map();
const LOAD_LIMIT = 60000; // a download that never answers must end, so Try again can ask anew
function addDataScript(src, integrity) {
  return new Promise((resolve, reject) => {
    const script = document.createElement("script");
    const fail = () => { clearTimeout(timer); script.remove(); reject(new Error("Program data could not be downloaded. Please try again.")); };
    const timer = setTimeout(fail, LOAD_LIMIT);
    script.src = src;
    if (integrity) script.integrity = integrity;
    script.onload = () => { clearTimeout(timer); resolve(); };
    script.onerror = fail;
    document.head.appendChild(script);
  });
}
/* A tab left open across an update would otherwise run new data with old code. The browser
   refuses a file whose bytes are not the ones this page was built with. A wrong copy may also
   sit in the browser's cache, so it is asked for once more, past the cache. */
async function fetchDataBody(url, cache, limit, readBody) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), limit);
  try {
    const response = await fetch(url, { cache, signal: controller.signal });
    if (!response.ok) throw new Error("Download failed");
    return await readBody(response);
  } finally {
    clearTimeout(timer);
  }
}
function loadDataScript(src) {
  const integrity = assetList("assetIntegrity")[src.split("?")[0]];
  return addDataScript(src, integrity).catch(async error => {
    if (!integrity) throw error;
    try { await fetchDataBody(src, "reload", LOAD_LIMIT, response => response.arrayBuffer()); }
    catch { throw error; }
    return addDataScript(src, integrity);
  });
}
/* Stop a retry if another render or answer edit has taken over. A true return
   tells the caller not to repaint, whether we reloaded or the click is stale. */
async function reloadIfUpdated() {
  const revision = packRenderRevision;
  const draft = editBefore;
  const stale = () => revision !== packRenderRevision || draft !== editBefore;
  try {
    const page = await fetchDataBody("/", "no-store", 5000, response => response.text());
    if (stale()) return true;
    const now = new DOMParser().parseFromString(page, "text/html").getElementById("assetVersions")?.textContent;
    if (!now || now === document.getElementById("assetVersions")?.textContent) return false;
    window.location.reload();
    return true;
  } catch { return stale(); }
}
function assetList(id) {
  try { return JSON.parse(document.getElementById(id).textContent) || {}; } catch (_) { return {}; /* an older page without the list */ }
}
/* Each file's address carries a hash of its bytes (npm run gen:guides writes the list into
   index.html), so an update only downloads the files that changed. */
function assetUrl(name) {
  return `${name}?v=${assetList("assetVersions")[name] || document.querySelector('script[src*="app.js?v="]')?.getAttribute("src").split("?v=")[1] || "291"}`;
}
function ensurePacks(provs) {
  if (!DATA_PACKS || typeof AF_ADD_PACK === "undefined") return Promise.resolve();
  return Promise.all([...new Set(provs)].filter(p => COVERED_PROVINCES.includes(p)).map(p => {
    if (AF_LOADED_PACKS.has(p)) return Promise.resolve();
    if (!packRequests.has(p)) {
      const request = loadDataScript(assetUrl(`data-pack-${p}.js`))
        .then(() => { if (!AF_LOADED_PACKS.has(p)) throw new Error(`Program pack ${p} did not load.`); })
        .catch(error => { packRequests.delete(p); throw error; });
      packRequests.set(p, request);
    }
    return packRequests.get(p);
  }));
}
/* Programs a page would like to show but can do without, such as ones a person saved in
   another province. They load apart: a slow or missing file leaves a note with a retry,
   and never holds the page back for longer than this. */
const EXTRA_PACK_WAIT = 2500;
const packsSetAside = new Set();
function missingPacks(provs) {
  if (!DATA_PACKS || typeof AF_LOADED_PACKS === "undefined") return [];
  return [...new Set(provs)].filter(p => COVERED_PROVINCES.includes(p) && !AF_LOADED_PACKS.has(p));
}
function settleExtraPacks(provs) {
  if (!provs.length) return Promise.resolve();
  const loads = provs.map(p => ensurePacks([p]).catch(() => {}));
  let timer;
  const limit = new Promise(resolve => { timer = setTimeout(resolve, EXTRA_PACK_WAIT); });
  return Promise.race([Promise.all(loads), limit]).then(() => {
    clearTimeout(timer);
    provs.forEach((p, i) => {
      if (!missingPacks([p]).length) return;
      packsSetAside.add(p);
      void loads[i].then(showLatePacks);
    });
  });
}
// A late file fills its gap by itself, but never under someone's hands: then Retry shows it.
function showLatePacks() {
  const note = document.querySelector("#app [data-missing-packs]");
  if (!note || note.dataset.missingPacks.split(" ").every(p => missingPacks([p]).length)) return;
  const app = document.getElementById("app"), at = document.activeElement;
  const heading = app.contains(at) && at.matches("h1, h2");
  if (app.contains(at) && !heading || appsFieldOpen()) return;
  render();
  if (heading) focusPageHeading();
}
function focusPageHeading() {
  const heading = document.querySelector("#app h1, #app h2");
  if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
}
function missingPacksHtml(ids = Object.keys(progress), key = "packs.saved") {
  const missing = missingPacks(packsForIds(ids));
  if (!missing.length) return "";
  return `<div class="callout packs-missing" role="note" data-missing-packs="${missing.join(" ")}"><div><p>${t(key).replace("{places}", missing.map(v2PlaceName).join(", "))}</p><button class="btn btn-secondary" type="button" data-pack-retry>${t("load.retry")}</button></div></div>`;
}
let packRetryFocus = false;
async function retryPacks() {
  if (await reloadIfUpdated()) return;
  if (grantsSetAside) { grantsSetAside = false; routeFileRequests.delete("grants-data.js"); }
  missingPacks([...packsSetAside]).forEach(p => packRequests.delete(p)); // a stalled download is asked for again
  packsSetAside.clear();
  if (updatesSetAside) { updatesSetAside = false; routeFileRequests.delete("changelog.js"); }
  packRetryFocus = true;
  appsAnnounce(t("packs.loading"));
  render();
}
/* The topic pages' text is only needed once a topic is opened; topicIndex.js has
   what the rest of the app needs about them. */
let topicsRequest = null;
function ensureTopics() {
  if (typeof AbilityFinderTopics !== "undefined") return Promise.resolve();
  if (!topicsRequest) {
    topicsRequest = loadDataScript(assetUrl("topics.js"))
      .catch(error => { topicsRequest = null; throw error; });
  }
  return topicsRequest;
}
let appealsRequest = null;
function ensureAppeals() {
  if (typeof AbilityFinderAppeals !== "undefined") return Promise.resolve();
  if (!appealsRequest) {
    appealsRequest = loadDataScript(assetUrl("appeals.js"))
      .catch(error => { appealsRequest = null; throw error; });
  }
  return appealsRequest;
}
let letterRequest = null;
function ensureLetter() {
  if (typeof AbilityFinderLetter !== "undefined") return Promise.resolve();
  if (!letterRequest) {
    letterRequest = ensureAppeals().then(() => loadDataScript(assetUrl("letter.js")))
      .catch(error => { letterRequest = null; throw error; });
  }
  return letterRequest;
}
let tribunalRequest = null;
function ensureTribunal() {
  if (typeof AbilityFinderTribunal !== "undefined") return Promise.resolve();
  if (!tribunalRequest) {
    tribunalRequest = ensureLetter().then(() => loadDataScript(assetUrl("tribunal.js")))
      .catch(error => { tribunalRequest = null; throw error; });
  }
  return tribunalRequest;
}
let paymentsRequest = null;
// payments.js reads its time limits from appeals.js, so that loads first.
function ensurePayments() {
  if (typeof AbilityFinderPayments !== "undefined") return Promise.resolve();
  if (!paymentsRequest) {
    paymentsRequest = ensureAppeals().then(() => loadDataScript(assetUrl("payments.js")))
      .catch(error => { paymentsRequest = null; throw error; });
  }
  return paymentsRequest;
}
let helpingRequest = null;
function ensureHelping() {
  if (typeof AbilityFinderHelping !== "undefined") return Promise.resolve();
  if (!helpingRequest) {
    helpingRequest = loadDataScript(assetUrl("helping.js"))
      .catch(error => { helpingRequest = null; throw error; });
  }
  return helpingRequest;
}
function needsHelpingForView() {
  return view === "topic" && topicId === "helping" && typeof AbilityFinderHelping === "undefined";
}
const topicModuleRequests = new Map();
function ensureTopicModule() {
  const [file, name] = AbilityFinderTopicIndex.MODULES[topicId] || [];
  if (view !== "topic" || !file || typeof globalThis[name] !== "undefined") return null;
  if (!topicModuleRequests.has(file)) {
    // ask-why reads its time limits from appeals.js, so that loads first.
    topicModuleRequests.set(file, (topicId === "ask-why" ? ensureAppeals() : Promise.resolve())
      .then(() => loadDataScript(assetUrl(`${file}.js`)))
      // A file that arrives but does not run would otherwise make render() wait on it for ever.
      .then(() => { if (typeof globalThis[name] === "undefined") throw new Error(`${file}.js did not start`); })
      .catch(error => { topicModuleRequests.delete(file); throw error; }));
  }
  return topicModuleRequests.get(file);
}
/* Files only some pages need. render() waits for them, and a failed download shows the
   message with Try again, never an empty list. */
const ROUTE_FILES = {
  "orgs-data.js": { views: ["organizations"], ready: () => typeof ORGS_DIRECTORY !== "undefined" },
  "grants-data.js": { views: ["grants"], ready: () => typeof GRANTS_DIRECTORY !== "undefined" },
  "resultsGroups.js": { views: ["results"], ready: () => typeof AbilityFinderResultsGroups !== "undefined" },
  "backup.js": { views: ["backup"], ready: () => typeof AbilityFinderBackup !== "undefined" },
  "changelog.js": { views: ["updates"], ready: () => typeof AbilityFinderProgramChanges !== "undefined" },
  "data-browse.js": { views: ["browse"], ready: () => typeof AF_BROWSE_RECORDS !== "undefined" || !missingPacks(COVERED_PROVINCES).length },
};
const routeFileRequests = new Map();
function ensureRouteFile(file) {
  const { ready } = ROUTE_FILES[file];
  if (ready()) return Promise.resolve();
  if (!routeFileRequests.has(file)) {
    routeFileRequests.set(file, loadDataScript(assetUrl(file))
      .then(() => { if (!ready()) throw new Error(`${file} did not start`); })
      .catch(error => { routeFileRequests.delete(file); throw error; }));
  }
  return routeFileRequests.get(file);
}
const routeFilesFor = (name) => Object.keys(ROUTE_FILES).filter(file => ROUTE_FILES[file].views.includes(name) && !ROUTE_FILES[file].ready());
const ensureRouteFiles = (name) => Promise.all(routeFilesFor(name).map(ensureRouteFile));
let sitePagesRequest = null;
function ensureSitePages() {
  if (typeof AbilityFinderSitePages !== "undefined") return Promise.resolve();
  if (!sitePagesRequest) {
    sitePagesRequest = loadDataScript(assetUrl("sitePages.js"))
      .catch(error => { sitePagesRequest = null; throw error; });
  }
  return sitePagesRequest;
}
function needsSitePagesForView() {
  return (view === "privacy" || view === "about") && typeof AbilityFinderSitePages === "undefined";
}
let movingRequest = null;
function ensureMoving() {
  if (typeof AbilityFinderMoving !== "undefined") return Promise.resolve();
  if (!movingRequest) {
    movingRequest = loadDataScript(assetUrl("moving.js"))
      .catch(error => { movingRequest = null; throw error; });
  }
  return movingRequest;
}
function needsMovingForView() {
  return view === "topic" && topicId === "moving" && typeof AbilityFinderMoving === "undefined";
}
// Only the topic page waits for it. A guide fills its short block afterwards, so
// focus moved to a heading right after navigation is not lost.
function needsPaymentsForView() {
  return view === "topic" && topicId === "payments" && typeof AbilityFinderPayments === "undefined";
}
function needsAppealsForView() {
  if (typeof AbilityFinderAppeals !== "undefined") return false;
  if (view === "topic") return topicId === "appeals";
  if (view === "detail") return !!AbilityFinderTopicIndex.APPEAL_KEYS[detailId];
  return view === "applications" && Object.keys(progress).some(id => progress[id] === "denied" && AbilityFinderTopicIndex.APPEAL_KEYS[id]);
}
function packsForIds(ids) {
  const selected = new Set(ids);
  return CATALOGUE_INDEX.filter(row => selected.has(row[0])).map(row => row[2]).filter(Boolean);
}
function packsForView() {
  if (view === "letter" || view === "tribunal") return packsForIds([detailId]);
  if (view === "topic") return typeof AbilityFinderTopics === "undefined" ? [] : packsForIds(AbilityFinderTopics.topicById(topicId)?.related || []);
  if (["coverage", "updates", "impact"].includes(view)) return COVERED_PROVINCES;
  if (view === "results") return [answers.province];
  if (view === "detail") return packsForIds([detailId]);
  return [];
}
function extraPacksForView() {
  if (["results", "applications", "summary"].includes(view)) return packsForIds(Object.keys(progress));
  if (view === "detail") return packsForIds(BENEFIT_EXTRA[detailId]?.related || []);
  return [];
}
const BC_ENABLED = true;
// Ontario rollout — dark until launch (ticket #91)
const ON_ENABLED = true;
// Saskatchewan: live with provincial records (cities come later).
const SK_ENABLED = true;
// Manitoba: live with provincial and Winnipeg records; PROVINCE_NOTICES.MB cautions users.
const MB_ENABLED = true;
// New Brunswick: live with provincial and city records.
const NB_ENABLED = true;
// Nova Scotia: live with provincial and city records.
const NS_ENABLED = true;
// Prince Edward Island rollout — dark until launch.
const PE_ENABLED = true;
// Newfoundland and Labrador rollout — dark until launch.
const NL_ENABLED = true;
// Quebec rollout — dark until launch.
const QC_ENABLED = true;
// Scope labels compose from the enabled-province set, so flipping a flag updates them everywhere.
// Invariant: with ON_ENABLED=false (and BC_ENABLED=true) these produce exactly the prior Alberta+BC strings.
const _SCOPE_FULL = ["Alberta", ...(BC_ENABLED ? ["British Columbia"] : []), ...(ON_ENABLED ? ["Ontario"] : []), ...(SK_ENABLED ? ["Saskatchewan"] : []), ...(MB_ENABLED ? ["Manitoba"] : []), ...(NB_ENABLED ? ["New Brunswick"] : []), ...(NS_ENABLED ? ["Nova Scotia"] : []), ...(PE_ENABLED ? ["Prince Edward Island"] : []), ...(NL_ENABLED ? ["Newfoundland and Labrador"] : []), ...(QC_ENABLED ? ["Quebec"] : []), "Yukon", "Northwest Territories", "Nunavut"];
const _SCOPE_DEMONYM = ["Albertans", ...(BC_ENABLED ? ["British Columbians"] : []), ...(ON_ENABLED ? ["Ontarians"] : []), ...(SK_ENABLED ? ["Saskatchewanians"] : []), ...(MB_ENABLED ? ["Manitobans"] : []), ...(NB_ENABLED ? ["New Brunswickers"] : []), ...(NS_ENABLED ? ["Nova Scotians"] : []), ...(PE_ENABLED ? ["Islanders"] : []), ...(NL_ENABLED ? ["Newfoundlanders and Labradorians"] : []), ...(QC_ENABLED ? ["Quebecers"] : []), "Yukoners", "N.W.T. residents", "Nunavummiut"];
const _SCOPE_ABBR = ["Alberta", ...(BC_ENABLED ? ["BC"] : []), ...(ON_ENABLED ? ["ON"] : []), ...(SK_ENABLED ? ["SK"] : []), ...(MB_ENABLED ? ["MB"] : []), ...(NB_ENABLED ? ["NB"] : []), ...(NS_ENABLED ? ["NS"] : []), ...(PE_ENABLED ? ["PEI"] : []), ...(NL_ENABLED ? ["NL"] : []), ...(QC_ENABLED ? ["QC"] : []), "YT", "NT", "NU"];
const _joinAnd = (a) => (a.length <= 1 ? (a[0] || "") : `${a.slice(0, -1).join(", ")} and ${a[a.length - 1]}`);
const _joinOrComma = (a) => (a.length <= 1 ? (a[0] || "") : `${a.slice(0, -1).join(", ")}, or ${a[a.length - 1]}`);
const _joinOr = (a) => (a.length <= 1 ? (a[0] || "") : `${a.slice(0, -1).join(", ")} or ${a[a.length - 1]}`);
const SCOPE_LABEL = `Alberta${BC_ENABLED ? ", BC" : ""}${ON_ENABLED ? ", ON" : ""}${SK_ENABLED ? ", SK" : ""}${MB_ENABLED ? ", MB" : ""}${NB_ENABLED ? ", NB" : ""}${NS_ENABLED ? ", NS" : ""}${PE_ENABLED ? ", PEI" : ""}${NL_ENABLED ? ", NL" : ""}${QC_ENABLED ? ", QC" : ""}, YT, NT, NU + federal`;
const SCOPE_LABEL_LONG = _joinAnd(_SCOPE_FULL);
const SCOPE_RESIDENTS = _joinAnd(_SCOPE_DEMONYM);
const SCOPE_ORGANIZATIONS = `${_SCOPE_FULL.join(", ")}, and national`;
const SCOPE_REGION_LABEL = _SCOPE_ABBR.join(" + ");
const SCOPE_DESTINATION = _joinOr(_SCOPE_FULL);
// "selected ... ones" rather than "fully built out": the catalogue holds chosen
// programs, not every provincial or municipal benefit. Both languages keep the
// residency explanation, which is the whole point of help on a residency question
// and was never a completeness claim.
const SCOPE_RESIDENCY_HELP = "Pick where the person lives. Programs differ by province and territory. If you would rather not say, use the last choice.";
const SCOPE_RESIDENCY_HELP_FR = "Indiquez où la personne habite. Les programmes varient selon la province et le territoire. Si vous préférez ne pas le dire, prenez le dernier choix.";

/* -------------------------------------------------- answer state (defaults) */
const BLANK = () => ({
  forWho: null,        // "self" | "child" | "family"
  disabilities: [],    // from DISABILITIES values
  ageBand: null,       // eligibility-relevant age range selected in the wizard
  ageGroup: null,      // derived "child" | "adult" | "senior"
  disabilityVerified: null, // "yes" | "no" | "unsure"
  autismDiagnosis: null,    // "yes" | "no" | "unsure" (only asked when relevant)
  onsetBefore18: null, // true | false  (dynamic: autism/intellectual)
  canWalkFar: null,    // true | false  (dynamic: physical)
  functionalNeeds: [],// selected functional impacts; never a diagnosis verdict
  province: null,      // "AB" | "BC" | "ON" | "SK" | "MB" | "NB" | "NS" | "PE" | "NL" | "QC" | "YT" | "NT" | "NU" | "other" (Canada-wide programs only)
  msp: null,           // "yes" | "no" | "unsure" (BC only)
  bcAssistance: null,  // "pwd" | "other" | "none" | "unsure" (BC only)
  circumstances: [],  // concrete ownership/education facts used by a few BC programs
  citizenPR: null,     // true | false | "unsure"
  dtc: null,           // "yes" | "no" | "unsure"
  receives: [],        // benefit ids the person says they already get (RECEIVES_OPTIONS), or "none"/"unsure"
  situation: [],       // "student","working","looking","unableToWork","none"
  income: null,        // "low" | "moderate" | "high"
  city: null,          // an ALBERTA_CITIES string
  postal: null,        // optional — used to find local practitioners
});

/* ── Who are we talking about? ────────────────────────────────────────────────
   Every question used to say "you", even after someone said they were doing
   this for their child. Being asked "can you walk 50 metres?" about your kid is
   confusing at best, and it quietly signals the tool wasn't built for you.

   `subj()` is the subject ("you" / "your child" / "your family member") and
   `poss()` the possessive. Use them in question text instead of hardcoding.
   Third person is deliberate over a name: we never ask for one, and we are not
   going to start — see the privacy page. */
const FOR_WHO = {
  self: {
    subj: "you", poss: "your", them: "you",
    doQ: "Do you", areQ: "Are you", canQ: "Can you", haveQ: "Have you",
  },
  child: {
    subj: "your child", poss: "your child's", them: "them",
    doQ: "Does your child", areQ: "Is your child", canQ: "Can your child", haveQ: "Has your child",
  },
  family: {
    subj: "your family member", poss: "their", them: "them",
    doQ: "Does your family member", areQ: "Is your family member",
    canQ: "Can your family member", haveQ: "Has your family member",
  },
};
const who = () => FOR_WHO[answers.forWho] || FOR_WHO.self;
const subj = () => who().subj;
const poss = () => who().poss;

/* which kind of practitioner best fits the chosen disability (for finding help) */
const PRACTITIONERS = {
  vision: "optometrist",
  hearing: "audiologist",
  speech: "speech-language pathologist",
  adhd: "psychologist",
  learning: "psychologist",
  mental: "psychologist",
  autism: "psychologist",
  intellectual: "psychologist",
  braininjury: "neurologist",
};
function practitionerType() {
  for (const d of answers.disabilities) if (PRACTITIONERS[d]) return PRACTITIONERS[d];
  return "family doctor";
}
function mapsSearchUrl(query, coords) {
  // coords: center the map on the exact spot (path form with @lat,lng,zoom)
  if (coords) {
    return `https://www.google.com/maps/search/${encodeURIComponent(query)}/@${coords.lat},${coords.lng},12z`;
  }
  // otherwise let Google geocode a place string. Use the documented ?api=1 form
  // (the bare /maps/search/<text> form can leave the map at world view).
  let where = "";
  if (answers.postal) where = ` near ${answers.postal}`;
  else if (answers.city) where = ` in ${answers.city}, ${PROVINCE_NAME[answers.province] || ""}, Canada`;
  return `https://www.google.com/maps/search/?api=1&query=${encodeURIComponent(query + where)}`;
}

/* configure where feedback is emailed. Change this to your real inbox. */
const FEEDBACK_EMAIL = "feedback@abilityfinder.ca";
// Set to the donation page URL (e.g. Ko-fi) to show the donation section.
const DONATION_URL = "";
let answers = BLANK();

/* view state */
let view = "landing";   // landing, wizard, results, browse, detail, privacy, about, support, updates, help, accessibility, professionals, partner-overview, impact, dtc-prep, grants, organizations
let stepIndex = 0;
let detailId = null;
let topicId = null; // open topic page (topics.js)
let topicTicks = []; // ticked checklist items on topic pages; device only
let topicFrom = null; // "applications" when a topic page was opened from there; memory only
let detailFrom = "results"; // "results" | "browse" | "landing" — where the guide was opened from
let confirmedFacts = {}; // program + gate + version + component choices; device only
let progress = {};      // { benefitId: stageKey } — where the user is in each application
let progressDates = {}; // { benefitId: "YYYY-MM-DD" } — the day the person says they submitted (never guessed)
let progressLog = {};   // { benefitId: [{ stage, date }] } — when the person changed each stage
let renewals = {};      // { benefitId: { date | year | noEnd, remind } } — what the person typed; see BENEFIT_RENEWALS
let appsOnlyNext = false; // "My applications": show only the next step
let lifeEventNote = null; // note for a home-page starting point (e.g. "Just moved"); session only
let editingReturn = false; // when true, editing one answer returns to results
let editBefore = null; // the answers as they were, so Cancel can put them back
let groupMode = "priority"; // "priority" | "category" — how results are grouped
const expandedBenefitIds = new Set(); // results-only accordion state; deliberately never persisted
let scenarioOpen = false; // results-only "what if" panel; deliberately never persisted
let dtcPrepFrom = "professionals"; // in-memory return target for the printable DTC sheet
let grantsAudience = "all"; // directory-only audience filter; deliberately never persisted
const scenarioChanges = new Map(); // hypothetical answer overrides; memory only, cleared on route changes

/* browse/search view state (explore all benefits without doing the wizard) */
let browseQuery = "";
/* Starting over also forgets the last program search and filters: they can say as much
   about a person as their answers do, and the next person may share the computer. */
function clearProgramSearch() {
  browseQuery = ""; browseTheme = "all"; browseLevel = "all"; browseDis = "all"; browseNeed = "all";
}
let browseTheme = "all"; // a THEMES key, or "all"
let browseLevel = "all"; // "all" | "Federal" | "Alberta" | "local"
let browseDis = "all";   // a DISABILITIES value, or "all" — sorts, never hides
let browseNeed = "all";  // a browseable functional-need value, or "all" — sorts, never hides
let helpTopic = null;    // current contextual "I'm not sure" help page
let helpReturnStep = 0;  // which wizard step to come back to

// An answer being changed from the results is a draft until Done. Leaving any other way
// puts the saved answers back.
function endEdit() { editingReturn = false; editBefore = null; }
function dropDraft() {
  if (editBefore) { answers = editBefore.answers; confirmedFacts = editBefore.confirmedFacts; }
  endEdit();
}

/* the application journey, in order. No entry = "Not started". */
const STAGES = [
  { key: "saved",     label: "Saved for later",         short: "Saved",     ic: "bookmark", cls: "saved" },
  { key: "gathering", label: "Getting documents / doctor", short: "In progress", ic: "clock", cls: "gathering" },
  { key: "submitted", label: "Application submitted",    short: "Submitted", ic: "check",    cls: "submitted" },
  { key: "waiting",   label: "Waiting to hear back",     short: "Waiting",   ic: "clock",    cls: "waiting" },
  { key: "approved",  label: "Approved",                 short: "Approved",  ic: "check",    cls: "approved" },
  { key: "denied",    label: "Denied",                   short: "Denied",    ic: "info",     cls: "denied" },
];
const STAGE = Object.fromEntries(STAGES.map((s) => [s.key, s]));
// Stages after an application has gone in: these keep the "submitted on" date.
const SUBMITTED_STAGES = new Set(["submitted", "waiting", "approved", "denied"]);
const isoToday = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`; };

/* accessibility preferences (kept separate so "start over" never resets them) */
let a11y = AbilityFinderState.cleanA11y();
let askConsent = false;

/* ---------------------------------------------------------- helper getters */
const has = (arr, v) => arr.includes(v);
const wizardDone = () => visibleSteps().every(stepAnswered); // completed the current adaptive questionnaire?
const isStudent = () => has(answers.situation, "student");
const isWorking = () => has(answers.situation, "working");
const isLooking = () => has(answers.situation, "looking");
const isUnableToWork = () => has(answers.situation, "unableToWork");
const lowIncome = () => answers.income === "low";
const hasDisability = (v) => has(answers.disabilities, v);
const hasFunctionalNeed = (v) => has(answers.functionalNeeds, v);
const functionalNeedUnknown = () => hasFunctionalNeed("unsure");
const hasCircumstance = (v) => has(answers.circumstances, v);
// Halton SPLIT there is only for registered ActiVan or Taxi Scrip users. Kept out of the
// gate body because the context generator reads gates that name a city as service areas.
const inHaltonHills = () => answers.city === "Halton Hills";
const circumstanceUnknown = () => hasCircumstance("unsure");
const AGE_BANDS = [
  { value: "under6", label: "Younger than 6", sub: "Baby, toddler or preschool age" },
  { value: "6to11", label: "6 to 11", sub: "Usually elementary school" },
  { value: "12to15", label: "12 to 15", sub: "Usually junior high or secondary school" },
  { value: "16to17", label: "16 to 17", sub: "Secondary school or transition planning" },
  { value: "18", label: "18", sub: "Adult benefits may begin; school supports can continue" },
  { value: "19to59", label: "19 to 59" },
  { value: "60to64", label: "60 to 64" },
  { value: "65plus", label: "65 or older" },
];
const ageGroupForBand = (band) =>
  ["under6", "6to11", "12to15", "16to17"].includes(band)
    ? "child"
    : ["18", "19to59", "60to64"].includes(band)
      ? "adult"
      : band === "65plus" ? "senior" : null;
const ageIn = (...bands) => bands.includes(answers.ageBand);
const isUnder18 = () => ageIn("under6", "6to11", "12to15", "16to17");
const isAdultAge = () => ageIn("18", "19to59", "60to64");
const isSeniorAge = () => answers.ageBand === "65plus";
const isEmploymentActive = () => isWorking() || isLooking();
const METRO_VANCOUVER_CITIES = [
  "Burnaby", "Coquitlam", "Delta", "Langley", "Maple Ridge", "New Westminster",
  "North Vancouver", "Pitt Meadows", "Port Coquitlam", "Port Moody", "Richmond",
  "Surrey", "Vancouver", "West Vancouver", "White Rock",
];

/* =============================================================================
   REQUIREMENTS  (key -> {met, fixed, unmet, action?})
   fixed=true  -> a trait the user can't easily change -> "not a match"
   fixed=false -> actionable (get DTC, enroll, etc.)     -> "one step away"
   ========================================================================== */
const DTC_URL =
  "https://www.canada.ca/en/revenue-agency/services/forms-publications/forms/t2201.html";
const DTC_ELIGIBILITY_URL =
  "https://www.canada.ca/en/revenue-agency/services/tax/individuals/segments/tax-credits-deductions-persons-disabilities/disability-tax-credit/eligible-dtc.html";
const DRES_URL = "https://www.alberta.ca/disability-related-employment-supports";
const ACHB_URL = "https://www.alberta.ca/alberta-child-health-benefit";
const ACHB_DEPENDENT_DECLARATION_URL = "https://cfr.forms.gov.ab.ca/Form/AEHB3654";

const APPLY_BEFORE_18 = "You can apply up to about six months before you turn 18.";

const REQS = {
  eiSicknessWork: {
    get lang() { return LANG; },
    met: () => false,
    fixed: () => ageIn("under6", "6to11"),
    unmet: () => ageIn("under6", "6to11")
      ? (LANG === "fr" ? "Cette tranche d’âge est trop jeune pour ces prestations." : "This age band is too young for this benefit.")
      : (LANG === "fr"
        ? "Vérifiez les heures assurables, la baisse de revenu et le certificat médical."
        : "Check insured hours, the drop in pay and the medical certificate."),
  },
  eiCaregivingWork: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez les règles de travail, le lien avec la personne et le certificat médical."
      : "Check the work rules, the family tie and the medical certificate.",
  },
  oasGisAge: {
    get lang() { return LANG; },
    met: () => answers.ageBand === "65plus",
    fixed: () => Boolean(answers.ageBand) && answers.ageBand !== "65plus",
    unmet: () => LANG === "fr"
      ? "La pension et le supplément sont pour les personnes de 65 ans ou plus."
      : "The pension and supplement are for people aged 65 or older.",
  },
  oasGisIncomeResidence: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez les règles de revenu, de statut et de résidence."
      : "Check income, status and years of residence.",
  },
  oasAllowanceAge: {
    get lang() { return LANG; },
    met: () => answers.ageBand === "60to64",
    fixed: () => Boolean(answers.ageBand) && answers.ageBand !== "60to64",
    unmet: () => LANG === "fr" ? "Cette prestation s’adresse aux personnes de 60 à 64 ans." : "This benefit is for people aged 60 to 64.",
  },
  oasAllowancePartner: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez si votre conjoint reçoit la SV et peut recevoir le SRG."
      : "Check if your spouse or common-law partner gets OAS and can get GIS.",
  },
  oasAllowanceSurvivorPartner: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez les règles sur le décès de votre conjoint, le remariage et les nouvelles unions de fait."
      : "Check the rules on the death of a partner, remarriage and new common-law relationships.",
  },
  vacServiceCheck: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez si le lien entre le problème de santé et le service répond aux règles."
      : "Check whether the health condition is linked to service under the program rules.",
  },
  nihbClientCheck: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez la résidence et les règles d’inscription ou de reconnaissance."
      : "Check residence and the registration or recognition rules.",
  },
  jordanChildProfile: {
    get lang() { return LANG; },
    met: () => answers.forWho === "child",
    fixed: () => Boolean(answers.forWho) && answers.forWho !== "child",
    unmet: () => LANG === "fr"
      ? "Ce guide s’affiche dans les résultats pour votre enfant."
      : "This guide appears in results for your child.",
  },
  jordanFirstNationCheck: {
    get lang() { return LANG; },
    met: () => false,
    unmet: () => LANG === "fr"
      ? "Vérifiez l’âge de l’enfant, son lieu de résidence et son lien avec une Première Nation."
      : "Check the child's age, residence and link to a First Nation.",
  },

  dtc: {
    met: () => answers.dtc === "yes",
    fixed: false,
    unmet: "This needs Disability Tax Credit approval first.",
    action: { text: "Start the DTC (T2201)", url: DTC_URL },
  },
  prolonged: {
    short: "Ask a medical practitioner which CRA route to check",
    who: ["you", "professional"],
    // The questionnaire does not collect the CRA's practitioner-certified,
    // comparative marked-restriction, cumulative-effect, or life-sustaining-
    // therapy evidence. Keep this unresolved instead of turning a lay answer
    // into DTC readiness. Verified against the CRA eligibility page 2026-08-14.
    met: () => false,
    fixed: false,
    unmet: "Ask a medical practitioner to decide with you whether you meet a CRA route: a marked restriction in one category, combined limitations in two or more categories, or life-sustaining therapy. Read the full criteria.",
    action: { text: "Read the CRA's eligibility criteria", url: DTC_ELIGIBILITY_URL },
  },
  certifier: {
    // This requirement is shared by DTC and parking placards, so its copy must
    // stay program-neutral. Documentation in the profile is not the same as an
    // authorized practitioner certifying the program's application form.
    met: () => false,
    fixed: false,
    unmet: "Have an authorized practitioner certify the program's required form.",
  },

  adult: { met: isAdultAge, fixed: true, unmet: "This is for people aged 18–64." },
  torontoFairPassAge: {
    short: "Check the Fair Pass age range and other TTC fares",
    who: ["you"],
    met: () => ageIn("19to59", "60to64"),
    fixed: true,
    unmet: "Fair Pass lists applicants as between 20 and 64 years of age. If you are 13 to 19 or 65 and over, the City points you to the TTC's youth, student and seniors fares instead.",
  },
  // The application opens before 18, and "16 to 17" cannot tell how close the birthday is.
  cdbAge: {
    short: "Check how close you are to turning eighteen",
    who: ["you"],
    met: isAdultAge,
    fixed: () => !ageIn("16to17"),
    unmet: () => ageIn("16to17") ? "You can start applying up to six months before your 18th birthday." : "This is for people aged 18–64.",
  },
  ottawaTransportBenefits: {
    short: "Check that you do not get transportation benefits from Social Services",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must not already get transportation benefits from Social Services.",
  },
  workingAge: { met: isAdultAge, fixed: true, unmet: "This is for people aged 18–64." },
  child: { met: isUnder18, fixed: true, unmet: "This is for children under 18." },
  under6: { met: () => ageIn("under6"), fixed: true, unmet: "This program is only for children younger than 6." },
  age6to18: { met: () => ageIn("6to11", "12to15", "16to17", "18"), fixed: true, unmet: "This program is for children and youth aged 6–18." },
  under19: { met: () => isUnder18() || ageIn("18"), fixed: true, unmet: "This is for children and youth younger than 19." },
  // Starts at five or on school entry, and the "under 6" answer cannot tell which.
  bcSaetAge: { met: () => ageIn("6to11", "12to15", "16to17"), fixed: () => !ageIn("under6"),
    short: "Check that your child is five or has started school",
    who: ["you"],
    unmet: "Your child must be at least five, or have started school." },
  // The age bands cannot express the last day of the nineteenth birthday month.
  bcCydbAge: { met: () => isUnder18() || ageIn("18"), fixed: true,
    short: "Check the age range",
    who: ["you"],
    unmet: "This benefit is for children and youth from age 0 until the last day of their 19th birthday month." },
  age12plus: { met: () => ageIn("12to15", "16to17", "18", "19to59", "60to64", "65plus"), fixed: true, unmet: "You must be at least 12." },
  age16plus: { met: () => ageIn("16to17", "18", "19to59", "60to64", "65plus"), fixed: true, unmet: "You must be at least 16." },
  age18plus: { met: () => ageIn("18", "19to59", "60to64", "65plus"), fixed: true, unmet: "You must be at least 18." },
  age60plus: { met: () => ageIn("60to64", "65plus"), fixed: true, unmet: "This is for people aged 60 or older." },
  age65plus: { met: isSeniorAge, fixed: true, unmet: "This is for people aged 65 or older." },
  // ODSP and PWD take applications up to about six months before 18, and the
  // "16 to 17" answer cannot tell how close the birthday is.
  adultBenefitAge: {
    short: "Check how close you are to turning eighteen",
    who: ["you"],
    met: () => ageIn("18", "19to59", "60to64", "65plus"),
    fixed: () => !ageIn("16to17"),
    unmet: () => ageIn("16to17") ? APPLY_BEFORE_18 : "You must be at least 18.",
  },
  // The service page sends parents with concerns to their care provider, so not
  // picking autism is never a refusal.
  nsPreschoolAutismRoute: {
    short: "Have concerns? Talk to your care provider",
    who: ["you", "professional"],
    met: () => hasDisability("autism"),
    fixed: false,
    unmet: "This service is for children with autism. If you have concerns about your child's development, talk to your care provider.",
  },
  // The "Under 6" answer cannot tell whether a five-year-old has started school.
  nsBeforeGradePrimary: {
    short: "Check that your child has not started grade primary",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This is for children of preschool age. Services end when your child enters grade primary.",
  },
  nsSeniorsPharmacareCoverage: {
    short: "Check that you have no other drug coverage",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must not have prescription drug coverage under another program or plan.",
  },
  // Nineteen to 21 and in school still fits, and the age answer cannot tell 21 from 59.
  onChildrensRehabAge: {
    short: "Check the age limit for people in school",
    who: ["you"],
    met: () => isUnder18() || ageIn("18"),
    fixed: () => !(ageIn("19to59") && (isStudent() || has(answers.situation, "secondary"))),
    unmet: () => ageIn("19to59") && (isStudent() || has(answers.situation, "secondary"))
      ? "If you are in school, you can use this service up to age 21."
      : "This is for children and youth up to 19, or up to 21 if in school.",
  },
  age19plus: { met: () => ageIn("19to59", "60to64", "65plus"), fixed: true, unmet: "This program starts at age 19." },
  under60: { met: () => ageIn("under6", "6to11", "12to15", "16to17", "18", "19to59"), fixed: true, unmet: "You must be under 60 to open this." },
  ab: { met: () => answers.province === "AB", fixed: true, unmet: "This is an Alberta program." },
  bc: { met: () => answers.province === "BC", fixed: true, unmet: "This is a British Columbia program." },
  on: { met: () => answers.province === "ON", fixed: true, unmet: "This is an Ontario program." },
  odspMedical: {
    short: "Check ODSP's disability decision or prescribed-class route",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "ODSP decides whether you meet its definition of a person with a disability: a substantial mental or physical impairment that is continuous or recurrent and expected to last a year or more, where the direct and cumulative effect results in a substantial restriction in your ability to work, care for yourself, or take part in community life, verified by an approved health care professional. Your caseworker gives you a Disability Determination Package to complete and return within 90 days. If you receive CPP-D or QPP-D you are in a prescribed class and skip this step.",
    action: { text: "Review ODSP eligibility", url: "https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support" },
  },
  passportDevelopmental: {
    met: () => hasDisability("intellectual") || hasDisability("autism"),
    fixed: true,
    unmet: "Passport is for an adult with a developmental disability.",
  },
  passportDso: {
    short: "Ask Developmental Services Ontario about its review and the assessment",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "Developmental Services Ontario confirms whether you are eligible for government-funded adult developmental services, and a psychologist or psychological associate registered with the College of Psychologists of Ontario should have determined the developmental disability.",
    action: { text: "Apply through Developmental Services Ontario", url: "https://www.ontario.ca/page/passport-program-adults-developmental-disability" },
  },
  tdpDeductible: {
    short: "Check household drug costs, insurance and other drug coverage",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet:
      "The Trillium Drug Program is for households spending about 4% or more of their after-tax income on prescription drugs, who do not already qualify for the Ontario Drug Benefit and do not have insurance covering 100% of their drugs.",
    action: { text: "Apply to the Trillium Drug Program", url: "https://www.ontario.ca/page/get-help-high-prescription-drug-costs" },
  },
  hvmpMobility: {
    short: "Check how your disability limits movement and daily tasks",
    who: ["you"],
    // HVMP's criterion is broader than the parking-oriented `mobility` gate, and the
    // service coordinator decides it. fixed:false so a profile that does not obviously
    // match is told the criterion rather than being refused outright.
    met: () =>
      hasDisability("physical") || hasDisability("vision") || answers.canWalkFar === false,
    fixed: false,
    unmet:
      "This is for a disability that impedes mobility and results in substantial restriction in activities of daily living, such as personal care or getting to medical care and community services.",
  },
  hvmpIncome: {
    short: "Check the income limit and whether you may need to pay a share",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "Income limits depend on the number of adults, so check the table in the guide.",
    action: { text: "See how to apply", url: "https://disabilitycan.ca/program/ontario-home-and-vehicle-modification-program" },
  },
  hvmpCoordinator: {
    short: "Check other funding first and ask the coordinator about approval",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "You must first access any other sources of available public or private funding, and the program's service coordinator decides whether you meet the eligibility criteria and approves expenditures that comply with the program guidelines.",
    action: { text: "See how to apply", url: "https://disabilitycan.ca/program/ontario-home-and-vehicle-modification-program" },
  },
  ssahDocumentation: {
    short: "A health professional documents your child's limits; funding is not guaranteed",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "SSAH needs a regulated health professional to document your child's functional limitations, and it is a discretionary program — funding is provided according to available resources, so meeting the rules does not guarantee an amount.",
    action: { text: "See how to apply for SSAH", url: "https://www.ontario.ca/page/special-services-home" },
  },
  acsdSeverity: {
    short: "Ask ACSD how it reviews your child's disability and extra costs",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "ACSD assesses how severe your child's disability is, along with the extraordinary costs related to it, to decide both eligibility and the amount.",
    action: { text: "Review ACSD eligibility", url: "https://www.ontario.ca/page/assistance-children-severe-disabilities-program" },
  },
  acsdIncome: {
    short: "Check family income, family size and disability costs with ACSD",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "ACSD is for families with a total household income of $77,640 or less. The amount also depends on the size of your family and your child's disability-related costs.",
    action: { text: "Review ACSD eligibility", url: "https://www.ontario.ca/page/assistance-children-severe-disabilities-program" },
  },
  adpClinical: {
    short: "Ask an ADP authorizer about the assessment for your device",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet:
      "Each ADP device category has its own clinical criteria. A registered authorizer for that device type must assess you and confirm you meet them, and that the equipment is generally needed for 6 months or longer.",
    action: { text: "See how to apply by device type", url: "https://www.ontario.ca/page/assistive-devices-program" },
  },
  oapDiagnosis: {
    met: () => answers.autismDiagnosis === "yes",
    fixed: false,
    unmet: "The Ontario Autism Program requires a written autism diagnosis from a qualified professional.",
  },
  odspFinancial: {
    short: "Check with ODSP about income, assets and what does not count",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "ODSP looks at your income, assets, living expenses, family size and shelter costs to decide financial need. Non-exempt assets must stay at or under $40,000 for a single person or $50,000 for a couple. Some income and assets are exempt, including child support, the Ontario Child Benefit, RDSP payments, and the home you own and live in.",
    action: { text: "Review ODSP eligibility", url: "https://www.ontario.ca/page/ontario-disability-support-program-eligibility-income-support" },
  },
  federalStudentGrantArea: {
    // "Canada-wide programs only" names no place, so it cannot settle this.
    met: () => !["QC", "NU", "NT", "other"].includes(answers.province),
    fixed: () => answers.province !== "other",
    unmet: () => answers.province === "other" ? t("req.studentTerritory") : "Quebec, Nunavut and the Northwest Territories have their own student aid instead of this grant." },
  notBcStudentAidDuplicate: {
    short: "In B.C., apply for this federal grant through StudentAid BC",
    who: ["you"], met: () => answers.province !== "BC", fixed: true, unmet: "Use the StudentAid BC version of this federal grant; it is the same program with B.C.-specific application steps." },
  qc: { met: () => answers.province === "QC", fixed: true, unmet: "This is a Quebec program." },
  mb: { met: () => answers.province === "MB", fixed: true, unmet: "This is a Manitoba program." },
  sk: { met: () => answers.province === "SK", fixed: true, unmet: "This is a Saskatchewan program." },
  ns: { met: () => answers.province === "NS", fixed: true, unmet: "This is a Nova Scotia program." },
  nb: { met: () => answers.province === "NB", fixed: true, unmet: "This is a New Brunswick program." },
  nl: { met: () => answers.province === "NL", fixed: true, unmet: "This is a Newfoundland & Labrador program." },
  pe: { met: () => answers.province === "PE", fixed: true, unmet: "This is a Prince Edward Island program." },
  yt: { met: () => answers.province === "YT", fixed: true, unmet: "This is a Yukon program." },
  nt: { met: () => answers.province === "NT", fixed: true, unmet: "This is a Northwest Territories program." },
  nu: { met: () => answers.province === "NU", fixed: true, unmet: "This is a Nunavut program." },
  provinceCovered: { met: () => COVERED_PROVINCES.includes(answers.province), fixed: true, unmet: "Available across the covered provinces & territories." },
  citizenPR: { met: () => answers.citizenPR === true, fixed: () => answers.citizenPR !== "unsure", unmet: "You must be a Canadian citizen or permanent resident." },
  achbAge: {
    short: "Check the child's age and high school rules for coverage",
    who: ["you"],
    met: () => isUnder18() || (ageIn("18", "19to59") && has(answers.situation, "secondary")),
    fixed: true,
    unmet: "Ordinary Alberta Child Health Benefit coverage is for children under 18. An 18- or 19-year-old must still be attending high school through grade 12.",
  },
  achbOlderDependent: {
    // The broad 19–59 answer plus "secondary" is only a safe proxy for a
    // possible 19-year-old. Exact age, home residence, grade and the required
    // declaration are not collected, so an older dependent can never be ready.
    met: () => isUnder18(),
    fixed: false,
    unmet: () => ageIn("19to59")
      ? "Confirm the person is exactly 19 (the selected age band also includes older adults), lives at home, is attending high school through grade 12, and submit the Declaration of 18 and 19 Year Old Dependent (AEHB3654)."
      : "Confirm the 18-year-old lives at home, is attending high school through grade 12, and submit the Declaration of 18 and 19 Year Old Dependent (AEHB3654).",
    action: { text: "Open declaration AEHB3654", url: ACHB_DEPENDENT_DECLARATION_URL },
  },
  achbFamilyResidencyStatus: {
    short: "Check where each family member lives and their status in Canada",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Confirm the applicant and every family member included in the application live in Alberta and are Canadian citizens or permanent residents.",
    action: { text: "Review Alberta Child Health Benefit eligibility", url: ACHB_URL },
  },
  achbCoverageCoordination: {
    short: "Check excluded coverage and coordination for services covered by both plans",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Confirm the family is not receiving government health-benefit coverage through Income Support, AISH, the Child and Youth Support Program, or Non-Insured Health Benefits for First Nations and Inuit. Private or other health plans are not exclusions: use them first and ACHB may cover remaining eligible costs. For dental services covered by both plans, claim from the Canadian Dental Care Plan first; ACHB may then cover remaining eligible dental costs.",
    action: { text: "Review coverage and coordination rules", url: ACHB_URL },
  },

  // We never ask household size. Published limits rise with it, and some pages give no
  // dollar limit, so "Middle income" is a limit to check, not a refusal.
  lowIncome: {
    short: "Check the income limit for your family size",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: () => answers.income === "high",
    unmet: () => answers.income === "high"
      ? "This is for lower-income households."
      : "Check the program's income limit. Some limits are higher for bigger families.",
  },
  // The page lists another way in, or a limit above the "Higher income" line for big families.
  lowIncomeOrOtherRoute: {
    short: "Check the income limit or the other ways to qualify",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Check the income limit, which may rise with family size, and any other way in that the guide lists.",
  },
  // The B.C. credit is gone well below the "Middle income" answer, for singles and couples.
  // "Lower income" goes up to about $35,000, so it does not show that any credit is left.
  bcStcIncome: {
    short: "Check your net income against the credit's limits",
    who: ["you"],
    met: () => false,
    fixed: () => ["moderate", "high"].includes(answers.income),
    unmet: () => ["moderate", "high"].includes(answers.income)
      ? "This credit phases out at a low income."
      : "Check your net income. The credit gets smaller above $15,000 if you are single, or $18,000 for a couple.",
  },
  hamiltonFareRoute: {
    short: "Check the Ontario Works, ODSP or household income route",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Hamilton residents who are recipients of Ontario Works or the Ontario Disability Support Program (ODSP), or whose household incomes are below the Low-Income Measure, can apply for themselves and their family.",
  },
  niagaraTbpRoute: {
    short: "Check the Ontario Works, ODSP or low-income route",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You must get Ontario Works or ODSP, or Niagara Region must approve you as low income.",
  },
  // The wizard asks about post-secondary study but not full-time vs part-time.
  notFullTimePostSecondary: {
    short: "Check the full-time student rule",
    who: ["you"],
    met: () => !isStudent(),
    fixed: false,
    unmet: "Full-time post-secondary students are not eligible.",
  },
  haltonSplitRoute: {
    short: "Check the low-income, Ontario Works or ODSP route",
    who: ["you", "program"],
    met: () => lowIncome() && !inHaltonHills(),
    fixed: false,
    unmet: "Low income, Ontario Works or ODSP (the Region decides), plus ActiVan or Taxi Scrip in Halton Hills.",
  },
  abbotsfordPrcIncome: {
    short: "Check your income against the City's low-income chart",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Family net income after tax must be within the City of Abbotsford's low-income cutoff chart.",
  },
  mapleRidgeIncome: {
    short: "Check the Low Income Cut-off or third-party route",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income before tax must be at or below the Low Income Cut-off, or a third party verifies your need.",
  },
  nanaimoLeapRoute: {
    short: "Check the six financial-need routes",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You must show financial need by one of LEAP's six routes, such as assistance, GIS or income below the guidelines.",
  },
  newWestRoute: {
    short: "Check the agency referral or income route",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You need an agency referral, or household income below $50,000 shown on a recent tax assessment.",
  },
  princeGeorgeIncome: {
    short: "Check your income against the City's guidelines",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Annual income must be below the Statistics Canada Low Income Guidelines listed by the City.",
  },
  physicianConfirmedDisability: {
    short: "Check that a physician can confirm a permanent disability",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "A physician must confirm a permanent disability.",
  },
  mapleRidgeDisabilityProof: {
    short: "Check your disability documents or third-party verification",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You need disability documents such as PWD or DTC approval, or third-party verification.",
  },
  // The wizard asks about post-secondary study; LEAP excludes all post-secondary students.
  nanaimoNotStudent: { met: () => !isStudent(), fixed: true, unmet: "Post-secondary students are not eligible for LEAP." },
  banffAccessProgramRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your gross household income must be at or below the limit for your household size.",
  },
  blackfaldsRecreationFeeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Total household income must be below the Statistics Canada Low Income Cut-Off.",
  },
  chestermereCommunityAccessProgramRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income must be low, based on the Low Income Cut-Offs.",
  },
  draytonValleyRecreationFeeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your gross household income must be below the Statistics Canada Low Income Cut-Off.",
  },
  edsonLeisureAssistRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your income must be below the LICO, or you must get AISH, Income Support or GIS.",
  },
  rockyMountainHouseRfapRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Total family income must be at or under the limit for your family size, or you have an agency referral.",
  },
  strathmoreCommunityAccessCardRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income and family size must meet the Town's financial criteria.",
  },
  whitecourtRecreationFeeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your circumstances must meet the financial criteria for people unable to pay the full fee.",
  },
  bellevilleRecreationFeeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your total family income must be within the City's chart limit for your family size.",
  },
  chathamKentAffordableBusPassRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your family income must be at or below the before-tax low-income measure for your family size.",
  },
  cornwallFairRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your yearly family income must be at or below the Low Income Cut-Off.",
  },
  peterboroughRecreationSubsidyRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income must be under the cut-off chart, or you receive Ontario Works or ODSP.",
  },
  peterboroughOwOdspTransitPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be an adult on Ontario Works or a person on ODSP.",
  },
  campbellRiverLifeRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You live in Campbell River and meet the income limits on the LIFE form.",
  },
  colwoodLangfordLifeRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income is at or below the Statistics Canada low income thresholds.",
  },
  courtenayComoxRapLeapRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income is within the Statistics Canada after-tax low-income measure.",
  },
  cranbrookLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income is at or below the chart limit for your family size.",
  },
  duncanLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your gross household income is under the cutoff for your household size.",
  },
  missionPlayPassRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your income is at or below the CRA low income thresholds, or you are on income assistance.",
  },
  pentictonLifeRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You need a limited family income, as set out on the LIFE form.",
  },
  pentictonAccessPassRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You need a permanent cognitive or physical disability.",
  },
  pittMeadowsFeeSubsidyRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your income must be at or below the federal low-income cut-off.",
  },
  portMoodyLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Total family income must be within the limits for your family size.",
  },
  princeRupertRecreationAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You get a named assistance benefit or show financial need with tax documents.",
  },
  quesnelLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You get income assistance or your household income is under the limit.",
  },
  squamishRecreationAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Gross household income must be under the limit for your household size.",
  },
  terraceAffordableRecreationAccessRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must get one of the named assistance or disability benefits.",
  },
  whiteRockLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your family income must be at or below the limit for your family size.",
  },
  // Post-secondary study is asked in the wizard; these programs exclude those students.
  noPostSecondaryStudents: { met: () => !isStudent(), fixed: true, unmet: "This program does not accept post-secondary students." },
  brantfordRecreationSubsidyRoute: {
    short: "Check the child's age and the City's income chart",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "For children and youth 17 and under, with income within the City chart or on Ontario Works or ODSP.",
  },
  cornwallCommunityBusPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must get ODSP or Ontario Works benefits.",
  },
  dawsonCreekLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Family income at or below the Statistics Canada Low-Income Cut-Off.",
  },
  highRiverCommunityAccessProgramRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income at or below the limit for your household size.",
  },
  langleyLeisureAccessGrantRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Low income under the program's income requirements; temporary residents are excluded.",
  },
  morinvilleWrapRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income within the Low-Income Cut-Offs chart for your household size.",
  },
  nelsonRdckLeisureAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Named government assistance, or income below the Low Income Measure on your Notice of Assessment.",
  },
  portCoquitlamFinancialAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Family income within the LICO table, or a Community Partner referral.",
  },
  sarniaCnibPassRoute: {
    short: "Check that you hold a CNIB card",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a valid CNIB card.",
  },
  taberFeeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Income below the thresholds in the Town's Fee Assistance Procedure.",
  },
  westVancouverRecreationFinancialAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Low income without significant savings or assets, as set in the handout.",
  },
  onChildBenefitRoute: {
    short: "Check the income test and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "Low-income to moderate-income families with children under 18 in their care.",
  },
  onDsoAdultServicesRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Adult with a developmental disability confirmed by a psychologist, living in Ontario.",
  },
  onEnhancedRespiteRoute: {
    short: "Check the round-the-clock care and medical equipment rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Child under 18 at home, medically fragile or technology dependent, needing 24-hour care.",
  },
  onGainsRoute: {
    short: "Check that you get Old Age Security and the Supplement",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must get Old Age Security and the Guaranteed Income Supplement, and have low private income.",
  },
  onHealthySmilesRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Child 17 or under in a household under the income limit, or on named assistance programs.",
  },
  onOntarioWorksRoute: {
    short: "Check financial need",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Ontario Works checks your need for food and housing and reviews your income and assets.",
  },
  onSeniorsDentalRoute: {
    short: "Check other dental benefits and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must have no other dental benefits except the Canadian Dental Care Plan, with income within the limit.",
  },
  onTrilliumBenefitRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Ontario residents with low-to-moderate income; the Canada Revenue Agency decides from your return.",
  },
  onDrugBenefitRoute: {
    short: "Check which Ontario Drug Benefit route fits you",
    who: ["you"],
    met: () => isSeniorAge(),
    fixed: false,
    unmet: "Age 65 or older, or on Ontario Works or the Ontario Disability Support Program, or another listed group.",
  },
  onHomeCommunityCareRoute: {
    short: "Ask for a care needs assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "People of any age assessed by Ontario Health atHome as needing care at home.",
  },
  onNorthernHealthTravelGrantRoute: {
    short: "Check your district, referral and travel distance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Northern Ontario residents who travel 100 km or more one way for referred specialist care.",
  },
  onOdspEmploymentSupportsRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "People who already get ODSP income support, and their eligible family members.",
  },
  onOdspHealthBenefitsRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "People who get ODSP income support and their families.",
  },
  onOespRoute: {
    short: "Check whose name is on the electricity bill, and the income levels",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be the electricity customer, or be billed for your own meter, with income within the program levels.",
  },
  bcCsilRoute: {
    short: "Ask for a care needs assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Assessed as having high physical care needs and a physical disability, and medically stable.",
  },
  bcFamilyBenefitRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Family with a child under 18; the amount is reduced as family income rises.",
  },
  bcHomeSupportRoute: {
    short: "Ask for a care needs assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are assessed by a health authority as needing personal assistance or caregiver respite.",
  },
  bcIncomeAssistanceRoute: {
    short: "Check the income test; disability assistance (PWD) is a separate program",
    who: ["you", "program"],
    met: () => lowIncome() && answers.bcAssistance !== "pwd",
    fixed: false,
    unmet: "You are in need and have no other resources after using all other income and assets.",
  },
  vancouverAccessRoute: {
    short: "Check which Leisure Access rules apply to you",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Check routes and exclusions: income limits vary by family size and whether you get the Disability Tax Credit.",
  },
  bcNursingAge: {
    short: "Check the child or youth's age and school grade",
    who: ["you"],
    // The questionnaire offers "secondary" to the 19–59 band only for a
    // 19-year-old still in high school, who can be in grade 12.
    met: () => isUnder18() || ageIn("18") || (ageIn("19to59") && has(answers.situation, "secondary")),
    fixed: true,
    unmet: "Home respite is for children and youth up to age 19; school care is for kindergarten to grade 12.",
  },
  bcNursingSupportServicesRoute: {
    short: "Ask for a nursing assessment of your child's care needs",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Child or youth with a chronic, complex medical condition needing a registered nurse's skill.",
  },
  bcPpmbRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You already get income or hardship assistance and meet the PPMB health and barrier tests.",
  },
  bcRentalAssistanceProgramRoute: {
    short: "Check your rent, income and dependent child, and that you are not on assistance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: () => ["pwd", "other"].includes(answers.bcAssistance)
      ? "You must not be on income or disability assistance, unless it ended and you only get Medical Services Only."
      : hasCircumstance("homeowner")
        ? "More than 30% of your income must go to pad rental for the home you own, and you need a dependent child."
        : "You must pay more than 30% of your income in rent, have a dependent child and have income of $60,000 or less.",
  },
  bcSaferRoute: {
    short: "Check your rent and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: () => hasCircumstance("homeowner")
      ? "If you own a manufactured home, its pad rental counts as rent. It must be more than 30% of your income."
      : "You must rent and pay more than 30% of your income in rent, with income under $40,000 a year.",
  },
  abBlueCrossNonGroupRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome() && !isSeniorAge(),
    fixed: false,
    unmet: "Anyone under 65 can join, but only lower-income households get the premium subsidy.",
  },
  abBrainInjuryRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You are an adult with an acquired brain injury.",
  },
  abChildFamilyBenefitRoute: {
    short: "Check the income test and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "You are a parent of children under 18 with a lower or middle family income.",
  },
  abHomeCareRoute: {
    short: "Ask for a care needs assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "A professional assessment of unmet care needs decides access.",
  },
  abIncomeSupportRoute: {
    short: "Check basic needs, income and assets",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: () => answers.citizenPR === true
      ? "Alberta checks if you can pay for basic needs and reviews your income and assets."
      : "Alberta checks basic needs, income and assets. Check the status rules for refugees and refugee claimants.",
  },
  abRentAssistanceBenefitRoute: {
    short: "Check that you rent, and the local income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be a tenant, and your income must be below the local limit for your community.",
  },
  abSeniorsBenefitRoute: {
    short: "Check that you get Old Age Security, and the income test",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must get the Old Age Security pension and meet the income rules.",
  },
  abSeniorsDentalOpticalRoute: {
    short: "Check that you are approved for Seniors Financial Assistance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be approved for Seniors Financial Assistance programs and be within the income limits.",
  },
  abSeniorsSpecialNeedsAssistanceRoute: {
    short: "Check your Seniors Financial Assistance application and income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must have sent in a Seniors Financial Assistance application and meet the income rules.",
  },
  abSharpRoute: {
    short: "Check that you own your home, and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be a registered owner of your home, with income of $75,000 or less.",
  },
  bcSubsidizedHousingRoute: {
    short: "Check the income limits and your disability pension or DTC",
    who: ["you", "professional"],
    met: () => lowIncome() && (answers.dtc === "yes" || answers.bcAssistance === "pwd"),
    fixed: false,
    unmet: "You get a disability pension or are disabled for income tax purposes, with income under the limits.",
  },
  onChildrensRehabRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Child or youth up to 19 (21 if in school) with a physical or developmental disability or communication difficulty.",
  },
  skSaidRoute: {
    short: "Check the disability and financial need rules",
    who: ["you", "professional"],
    met: () => lowIncome() && answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You need a significant and enduring disability and too little money for basic needs.",
  },
  skIncomeSupportRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You are 18 or older, live in Saskatchewan and have no or low income.",
  },
  skEmploymentIncentiveRoute: {
    short: "Check the income test, your work earnings and that you are raising a child",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must earn at least $500 a month from work, be raising a child, and be under the family income limit.",
  },
  skHousingBenefitRoute: {
    short: "Check that you rent, your rent share and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must rent, spend 35 per cent or more of income on rent and utilities, and be under the income limit.",
  },
  skSailRoute: {
    short: "Ask a health professional for a referral",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need a referral from a health care professional for a physical disability or chronic condition.",
  },
  skSupplementaryHealthRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be enrolled in SAID, Saskatchewan Income Support or the Employment Incentive, or in a listed group.",
  },
  skFamilyHealthBenefitsRoute: {
    short: "Check the income test and that you are a working family",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be a low-income working family and meet the income test.",
  },
  skSpecialSupportRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Coverage depends on your family income and drug costs.",
  },
  skSeniorsDrugPlanRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You are 65 or older and your net income is under the age credit limit.",
  },
  skSeniorsIncomePlanRoute: {
    short: "Check that you get Old Age Security and the Supplement",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must get Old Age Security and the Guaranteed Income Supplement, with income below the set level.",
  },
  skAutismIndividualizedFundingRoute: {
    short: "Check the diagnosis and that the child is under twelve",
    who: ["you", "professional"],
    met: () => answers.autismDiagnosis === "yes" && ageIn("under6", "6to11"),
    fixed: false,
    unmet: "Your child has an Autism Spectrum Disorder diagnosis and is under age 12.",
  },
  skCognitiveDisabilityStrategyRoute: {
    short: "Ask the ministry whether your need qualifies",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You have a cognitive disability and an unmet need that no other system can support.",
  },
  skFamilyRespiteIntellectualDisabilityRoute: {
    short: "Check the income or disability route",
    who: ["you", "program"],
    met: () => lowIncome() || answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Your child has an intellectual disability and your family meets the income test.",
  },
  skHomeCareRoute: {
    short: "Ask for a care needs assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The health authority assesses your need for home care and decides your services.",
  },
  skAdaptationsForIndependenceRoute: {
    short: "Check that you own the home, and the disability, income and asset limits",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must own the home, with a resident who has a housing-related disability, and meet the income and asset limits.",
  },
  skEapdRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You are at least 16 and declare a disability that needs specialized supports for work.",
  },
  skPersonalCareHomeBenefitRoute: {
    short: "Check the care home and income rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are 65 or older, in a licensed personal care home, and your income is below set levels.",
  },
  skActiveFamiliesBenefitRoute: {
    short: "Check your child's activity and age, and the family income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child, 18 or younger, must have joined an eligible activity, with family income of $120,000 or less.",
  },
  skLowIncomeTaxCreditRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You file a return as a resident and meet the income and family criteria.",
  },
  skCochlearProcessorRoute: {
    short: "Ask your audiologist whether your processor qualifies",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "People with a cochlear implant who need a replacement external processor and meet the clinical indicators.",
  },
  reginaAffordableAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income must be under the limit for your household size.",
  },
  saskatoonLeisureAccessProgramRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income before tax must be at or below the limit for your household size.",
  },
  saskatoonLowIncomeBusPassRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Last year's Notice of Assessment must show income under the limit.",
  },
  reginaDiscounted31DayPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be in SAID, SIS, SES or SEI.",
  },
  mooseJawDiscountedMonthlyPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be in SIS, SEI, SAID or SES and show proof.",
  },
  saskatoonAccessibleParkingPermitSubsidyRoute: {
    short: "Check your SaskAbilities placard and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must have a valid SaskAbilities parking placard, with household income below the Low Income Cut-Off.",
  },
  yorktonDiscountedMonthlyPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be in a provincially sponsored social assistance program.",
  },
  mbSupportsPersonsDisabilitiesRoute: {
    short: "Check the disability and financial rules",
    who: ["you", "professional"],
    met: () => lowIncome() && answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Severe and prolonged disability that affects daily living, plus financial eligibility for income assistance.",
  },
  mbEiaRoute: {
    short: "Check the income or disability route",
    who: ["you", "program"],
    met: () => lowIncome() || answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You live in Manitoba and are in financial need; a disability route applies to adults 18 or older.",
  },
  mbRentAssistRoute: {
    short: "Check that you rent, and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must pay rent or room and board for unsubsidized housing, with net income under your household limit.",
  },
  mbPharmacareRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Coverage depends on your family income and what you pay for eligible prescriptions.",
  },
  mbDisabilityHealthSupportsRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You take part in EIA, Children's disABILITY Services or Community Living disABILITY Services.",
  },
  mbChildrensDisabilityServicesRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Child under 18 with a medical diagnosis of a listed condition.",
  },
  mbCommunityLivingDisabilityServicesRoute: {
    short: "Ask the program about an eligibility assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Adult with an intellectual disability that existed before age 18, who needs help with personal care or property.",
  },
  mbHomeCareRoute: {
    short: "Ask for a care needs assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Home care is based on an assessment of your needs by your regional health authority.",
  },
  mbPrimaryCaregiverTaxCreditRoute: {
    short: "Check the care-level assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The person you care for is assessed at care level 2 or higher and lives at home.",
  },
  mbChildBenefitRoute: {
    short: "Check the income test, your child and that you do not get EIA",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be raising a child, be under the income level, and not get EIA unless it is only health benefits.",
  },
  mb55PlusRoute: {
    short: "Check your age, the income ranges and that you do not get EIA",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be 55 or older, be within the income ranges, and not get EIA unless it is only health benefits.",
  },
  mbResidentialAdaptationsRoute: {
    short: "Check that you own the home, and the disability and income limits",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "You must own the home, be within the income limit, and have a household member with a disability.",
  },
  winnipegRecreationFeeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your economic family income must be below the low income cut-off for your family size.",
  },
  winnipegWinnpassRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome() && !isSeniorAge(),
    fixed: false,
    unmet: "Winnipeg residents 64 and under qualify through assistance, new arrival status, or low household income.",
  },
  mbEapdRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You need a disability and must be 16 or older and legally entitled to work in Manitoba.",
  },
  mbRentSupplementRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income must be under the CMHC Program Income Limits.",
  },
  mbPrenatalBenefitRoute: {
    short: "Check the pregnancy and income rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be pregnant, live in Manitoba and have net family income under $32,000 a year.",
  },
  brandonCnibFreeTransitRoute: {
    short: "Check that you hold a CNIB card",
    who: ["you"],
    met: () => hasDisability("vision"),
    fixed: false,
    unmet: "You are a CNIB registered client.",
  },
  nbSocialAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Low household income, judged against your family type.",
  },
  nbDisabilitySupportProgramRoute: {
    short: "Check the age range and the long-term disability rule",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes" && ageIn("19to59", "60to64"),
    fixed: false,
    unmet: "You must be 19 to 64 with a long-term disability and need support.",
  },
  nbSelfManagedSupportRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Only people already in one of those two programs qualify.",
  },
  nbEmploymentSupportServicesRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be receiving Disability Support Program services.",
  },
  nbTessRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You must have a permanent disability; income support is not required.",
  },
  nbFamilySupportsChildrenRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Your child must have a disability with unmet needs.",
  },
  nbVehicleRetrofitRoute: {
    short: "Check the physical disability rule",
    who: ["you", "professional"],
    met: () => hasDisability("physical"),
    fixed: false,
    unmet: "Individuals need a physical disability; some organizations may also apply.",
  },
  nbPrescriptionDrugProgramRoute: {
    short: "Check that you fit one of the listed groups",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must fit a listed group, such as having a Social Development card, or being 65 with no other drug coverage.",
  },
  nbHealthySmilesClearVisionRoute: {
    short: "Check the federal dental plan, other coverage and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child must be in the Canadian Dental Care Plan, with no other coverage and income within the limit.",
  },
  nbPreschoolAutismRoute: {
    short: "Check the autism diagnosis",
    who: ["you", "professional"],
    met: () => answers.autismDiagnosis === "yes",
    fixed: false,
    unmet: "Your child needs an autism spectrum disorder diagnosis made between ages 0 and 5.",
  },
  nbLongTermCareHomeSupportRoute: {
    short: "Ask for a long-term care assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need long-term help with daily activities, as found in an assessment.",
  },
  nbExtraMuralRoute: {
    short: "Ask your health provider about a referral",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need health care that can be given safely at home.",
  },
  nbLowIncomeSeniorsBenefitRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The 2026 benefit was for people who got the Guaranteed Income Supplement, Allowance or Allowance for the Survivor during 2025. The 2027 rules are not posted yet.",
  },
  nbChildTaxBenefitRoute: {
    short: "Check the income test and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "Payments fall as family net income rises above $20,000.",
  },
  nbHealthServicesEquipmentRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You are a Social Development client or dependent with the Health Card the program requires.",
  },
  nbPortableRentSupplementRoute: {
    short: "Check your housing situation, the disability and the income ceiling",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "Your housing must meet a listed condition, you need a verified disability, and income must be under the ceiling.",
  },
  nbRentSupplementRoute: {
    short: "Check your housing situation and the income ceiling",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be in a listed housing situation, such as crowded housing, with income under the ceiling.",
  },
  nbRrapRoute: {
    short: "Check home ownership and the income limit",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "You own the home, the suite is for a person with an activity restriction, and income is under the limit.",
  },
  nbAmbulanceFeeExemptionRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You get Social Assistance or the Guaranteed Income Supplement, or fit another listed group.",
  },
  monctonCnibFreeTransitRoute: {
    short: "Check that you hold a CNIB card",
    who: ["you"],
    met: () => hasDisability("vision"),
    fixed: false,
    unmet: "You hold a valid CNIB card.",
  },
  beaumontRecreationInclusionSubsidyRoute: {
    short: "Check your household income against the City's limit",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your household income must be at or below the City's limit, such as $40,000 for one person.",
  },
  hintonFreedomExpressRoute: {
    short: "Check the physical or cognitive disability rule",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check whether a physical or cognitive disability prevents you from using regular transit for some or all trips.",
  },
  northBayParabusRoute: {
    short: "Check whether a disability stops you boarding regular buses",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "North Bay ParaBus is for people who cannot board regular buses because of a disability.",
  },
  saultSteMarieParabusRoute: {
    short: "Check the physical disability or vision loss rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check for a physical barrier to regular buses, such as a mobility aid, vision loss, dialysis or not walking 175 m.",
  },
  timminsParatransitRoute: {
    short: "Check the rules for steps or walking distance",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check whether a disability stops you going up or down steps or walking 175 metres.",
  },
  brooksRecreationFeeAssistanceRoute: {
    short: "Check your income or benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Brooks needs ADAP, Income Support, the Guaranteed Income Supplement or income below the cut-off.",
  },
  hintonLowIncomeRecreationAccessRoute: {
    short: "Check your income or benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Hinton lists low income, AISH, CPP Disability, Income Support, EI, newcomers and children in care.",
  },
  innisfailFeeAssistanceRoute: {
    short: "Check your income or benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Innisfail's fee help is for residents facing hardship, such as low income, AISH or unemployment benefits.",
  },
  coldLakeAdaptiveTransitRoute: {
    short: "Check that you have a disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You are a permanent Cold Lake resident with a permanent, temporary or intermittent disability.",
  },
  peaceRiverTaxiPassRoute: {
    short: "Check your income or AISH",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Peace River taxi passes need AISH, low income, or Northern Lakes College enrolment.",
  },
  peaceRiverSnowAngelsRoute: {
    short: "Check that you are a senior or have a mobility limit",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Snow Angels is for people 65 or older, or with a disability that limits physical mobility.",
  },
  peaceRiverRonCampbellSportsFundRoute: {
    short: "Check that the family needs help with sports fees",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This fund is based on financial need, for children up to 18 in minor sports.",
  },
  ponokaAishRecreationDiscountRoute: {
    short: "Check that you receive AISH",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This Ponoka discount is for people who receive AISH.",
  },
  slaveLakeLeapRoute: {
    short: "Check your income or benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "LEAP is for residents below the low income cut off, or with proof from an income-tested benefit.",
  },
  oldsAishPddAquaticRateRoute: {
    short: "Check that you have AISH or PDD",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This swim rate is for people with AISH or in the PDD program.",
  },
  transitServiceApproval: {
    short: "Apply to the transit service, which approves each rider",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The transit service reviews your application and decides if you can ride.",
  },
  calgaryTransitAccessRoute: {
    short: "Check if you can use buses or CTrains",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A disability must stop you using buses and CTrains, even with a responsible caregiver if you are 12 or younger.",
  },
  edmontonDatsCompanionRoute: {
    short: "Check your DATS registration and fare",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be a fare-paying DATS rider on regular Edmonton Transit.",
  },
  edmontonArcTapExemptionRoute: {
    short: "Check if a disability prevents tapping",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A physical or cognitive disability must make it impossible for you to tap your Arc card.",
  },
  redDeerActionBusRoute: {
    short: "Check where you live and why you need the bus",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The City lists Red Deer residents who cannot take a trip on regular buses due to a physical or cognitive disability.",
  },
  lethbridgeAccessARideRoute: {
    short: "Check if you can use regular transit",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be unable to use regular transit safely and with dignity, and complete a medical assessment.",
  },
  medicineHatAdaptiveTransitRoute: {
    short: "Check regular bus access and the assessment",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A physical or cognitive disability must stop you using regular buses, and the City must assess and register you.",
  },
  grandePrairieAccessgpRoute: {
    short: "Check how you use regular buses",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A physical or cognitive limit must stop you using regular buses for some or all trips.",
  },
  stAlbertHandibusRoute: {
    short: "Check your age, address and transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in St. Albert, be 16 or older and have a disability that stops you using transit.",
  },
  strathconaMobilityBusRoute: {
    short: "Check your age and bus access",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be 18 or older and unable to use fixed-route buses due to a physical or functional limitation.",
  },
  parklandAccessibleTransportationRoute: {
    short: "Check your age, address and transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Town lists a disability and age 16 or older, and the form also lists age 65 or older.",
  },
  woodBuffaloSpecializedTransitRoute: {
    short: "Check if a mobility issue stops you using the bus",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The service is for Wood Buffalo residents who cannot use regular buses because of a mobility challenge.",
  },
  airdrieAccessRoute: {
    short: "Check your address and access to regular buses",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Airdrie and have a physical or cognitive limit that stops you using regular buses on some or all trips.",
  },
  fortSaskTransitCompanionRoute: {
    short: "Check the local support person rule",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A support person must be assisting a rider with a disability on the local service.",
  },
  fortSaskAccessibleMinivanRoute: {
    short: "Check your address and mobility needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Fort Saskatchewan, use a mobility aid and be unable to use the subsidized taxi.",
  },
  chilliwackLeisureAccessPassRoute: {
    short: "Check residency and the income or referral rule",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Chilliwack and meet an income, income assistance or agency letter rule.",
  },
  winnipegTransitPlusAttendantRoute: {
    short: "Check if Transit Plus requires an attendant",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Transit Plus must decide you need an attendant to travel safely or get help the driver cannot give.",
  },
  calgaryTransitTravelTrainingRoute: {
    short: "Check if transit training matches your needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This training is for people with disabilities who want hands-on help learning to use transit.",
  },
  victoriaSummerCampInclusionRoute: {
    short: "Check your child’s camp support needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your child must need extra support to take part safely and fully in a City summer camp.",
  },
  greaterVictoriaLeisureAssistantPassRoute: {
    short: "Check where you live and the help you need",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Greater Victoria and need a support person for leisure activities because of a disability.",
  },
  reginaParatransitAttendantRoute: {
    short: "Check if you need an attendant",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must ride Regina Paratransit and need help during the trip or at your destination.",
  },
  calgaryLowIncomeMarketPermitRoute: {
    short: "Check Fair Entry and building eligibility",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need Fair Entry approval and an eligible large building address in a Residential Parking Zone.",
  },
  saskatoonAccessTransitAttendantRoute: {
    short: "Check if you need an Access Transit attendant",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must need medical or behavioural help on Access Transit that the driver cannot give.",
  },
  selkirkMobilityRoute: {
    short: "Check your Selkirk address and call to confirm",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Selkirk and register; call the operator to check any other rules.",
  },
  comoxTripRoute: {
    short: "Check Comox residence, income and student status",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Comox, meet the income limit and not be a post-secondary student.",
  },
  pittMeadowsAccessSupportPassRoute: {
    short: "Check if you need support at drop-in programs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must need support to take part in the drop-in program.",
  },
  newWestminsterSupportPassRoute: {
    short: "Check if your support person can help",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be unable to take part on your own and be able to take part safely with your support person.",
  },
  surreyDayCampSupportRoute: {
    short: "Check your child’s age and support needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your child must have a disability and be 6 to 12 years old.",
  },
  burnabyOneToOneRecreationSupportRoute: {
    short: "Check if you need individual support",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your child must need one-to-one help to take part in an eligible City activity.",
  },
  torontoTtcSupportPersonRoute: {
    short: "Check if you need a support person",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A health care professional must confirm you need a support person on transit because of a disability.",
  },
  ottawaParaTaxiCouponsRoute: {
    short: "Check your Para Transpo registration",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be registered with Para Transpo to buy taxi coupons.",
  },
  peelTranshelpRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Peel and have a confirmed disability that stops you from using regular transit some or all of the time.",
  },
  londonSpecializedTransitRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in London and have a disability that keeps you from using regular transit on a regular basis.",
  },
  yorkMorParatransitRoute: {
    short: "Check which transit barriers apply to you",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "York Region checks if you have a listed cognitive, physical or vision barrier.",
  },
  yorkTransitAssistanceRoute: {
    short: "Check your age, income and transit benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in York Region, be 18 to 64, meet its income limit and not get transit help through OW or ODSP.",
  },
  kingstonAccessBusRoute: {
    short: "Check your location and transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in or visit Kingston and have a disability under the AODA that prevents use of regular transit.",
  },
  niagaraSpecializedTransitRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Niagara Region and have a disability that prevents you from using regular buses.",
  },
  peterboroughAccessibleVanRoute: {
    short: "Check your location and transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check with Peterborough Transit if a mobility impairment prevents you from using regular buses.",
  },
  bellevilleMobilityBusRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Belleville Ward 1 or 2 with a disability that stops you using regular transit.",
  },
  haltonHillsActivanRoute: {
    short: "Check whether the age or disability rule applies",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "ActiVan is for people who have a disability or are 65 or older.",
  },
  sarniaCareAVanRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The resident route is for people in Sarnia whose physical disability prevents them from using regular transit.",
  },
  cornwallSpecializedServiceRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The resident route is for people in Cornwall whose disability prevents them from using the regular bus.",
  },
  stThomasParallelTransitRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in St. Thomas and be unable to use its regular transit because of a disability.",
  },
  orilliaOwlsRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Orillia, be unable to use regular transit and need a wheelchair-accessible vehicle.",
  },
  brockvilleParaTransitRoute: {
    short: "Check where you live and your transit needs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Brockville and have a mobility or cognitive disability that stops you from using regular transit.",
  },
  peelAffordableTransitRoute: {
    short: "Check your age, household income and status",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Peel, meet its income and status rules, and apply under the adult or youth rules.",
  },
  peelTranshelpTaxiVouchersRoute: {
    short: "Check your TransHelp account",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be a TransHelp passenger with an account in good standing.",
  },
  mississaugaLowIncomeTaxRebateRoute: {
    short: "Check your home, income and benefit status",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check the one-year home rule and either the age and GIS rules or the disability and ODSP rules.",
  },
  hamiltonTaxiScripRoute: {
    short: "Check DARTS eligibility and where you live",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Hamilton, meet DARTS eligibility rules, and register for Taxi Scrip.",
  },
  hamiltonRecreationAssistanceRoute: {
    short: "Check where you live and your family income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Hamilton and have income below the city’s limit for your family size.",
  },
  newmarketCareRoute: {
    short: "Check where you live and your proof of income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Newmarket and show that you need financial help by providing proof of income.",
  },
  newmarketWaterWastewaterRebateRoute: {
    short: "Check your water bill and benefit",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Newmarket, pay the water bill, and get GIS, ODSP, Ontario Works or a similar benefit the town accepts.",
  },
  markhamAssistedRecyclingRoute: {
    short: "Check if you need help putting waste out",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "A doctor must confirm that you cannot put waste at the curb, and no one else can be available to help.",
  },
  richmondHillFeeAssistanceRoute: {
    short: "Check residency, income and other funding",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Richmond Hill, meet its income rules and have no other funding except York Region PLAY for a top-up.",
  },
  burlingtonLowIncomeTaxReductionRoute: {
    short: "Check home ownership and your benefit",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check the one-year main-home rule, the one-property rule, paid taxes, and either monthly ODSP or the age and GIS rules.",
  },
  yorkSupportPersonCardRoute: {
    short: "Check if you need a support person",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "An authorized health care professional must confirm that your disability means you need a support person on YRT.",
  },
  kingstonTaxDeferralRoute: {
    short: "Check your home and benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must meet the main-home and ownership rules and receive ODSP, or be 65 or older and receive GIS.",
  },
  mississaugaOutdoorMaintenanceRoute: {
    short: "Check income, benefits and help at home",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must meet the low-income and home rules, have GIS or ODSP, and be 65 or older or have a disability.",
  },
  waterlooTownshipsKiwanisTransitRoute: {
    short: "Check where you live and your age or disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Wellesley, Wilmot or Woolwich and meet at least one of the listed age or disability rules.",
  },
  auroraRecreationOneToOneSupportRoute: {
    short: "Check residency and your need for staff support",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "For winter 2027, the child must live in Aurora, be 4 to 12 and need extra staff help because of a disability.",
  },
  northDumfriesMobilityplusRoute: {
    short: "Check residency and the age or disability rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in North Dumfries and meet one of its listed age or disability rules for the resident route.",
  },
  quebecStacRoute: {
    short: "Vérifiez les critères du STAC",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap avec incapacité durable et une limite de mobilité reconnue par le STAC.",
  },
  quebecRtcAccompagnateurRoute: {
    short: "Vérifiez les règles du laissez-passer",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap ou une mobilité réduite qui empêche de prendre l’autobus du RTC sans aide.",
  },
  rimouskiTransportAdapteRoute: {
    short: "Vérifiez les critères du transport adapté",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable et une limite de mobilité reconnue.",
  },
  shawiniganTransportAdapteRoute: {
    short: "Vérifiez les règles d’admission",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le comité vérifie si une incapacité durable gêne vos activités et limite vos déplacements.",
  },
  victoriavilleServiceTacRoute: {
    short: "Vérifiez les critères du Service TAC",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable et une limite de mobilité qui empêche de prendre le transport régulier.",
  },
  rouynNorandaTransportAdapteRoute: {
    short: "Vérifiez votre admission au transport adapté",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap ou une perte d’autonomie et une admission au transport adapté.",
  },
  rouynNorandaAccesLoisirsRoute: {
    short: "Vérifiez le seuil de revenu du programme",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le revenu avant impôt doit être sous le seuil qui correspond à la taille de votre famille.",
  },
  jolietteTransportAdapteRoute: {
    short: "Vérifiez les critères de la MRC",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut habiter dans la MRC et avoir un handicap durable qui limite la mobilité.",
  },
  septIlesTransportAdapteRoute: {
    short: "Vérifiez vos besoins avec la CTASI",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap qui limite la mobilité, une mobilité réduite ou une perte d’autonomie.",
  },
  valleyfieldCampIntegrationRoute: {
    short: "Vérifiez les critères du camp de jour",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut résider dans la ville et avoir un handicap ou des besoins particuliers, et respecter l’âge du camp.",
  },
  valleyfieldTransportAdapteRoute: {
    short: "Vérifiez les critères de transport adapté",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut une incapacité qui limite les déplacements et qui répond aux critères du transport adapté.",
  },
  saintHyacintheTransportAdapteRoute: {
    short: "Vérifiez les critères de transport adapté",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable et une limite de mobilité reconnue, attestée par un professionnel de la santé.",
  },
  magogTransportAdapteRoute: {
    short: "Vérifiez les critères de transport adapté",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable et une limite de mobilité reconnue qui justifie le transport adapté.",
  },
  thetfordMinesTransportAdapteRoute: {
    short: "Vérifiez les critères et demandez l’admission",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap qui empêche certains trajets en transport régulier ou en voiture et une admission.",
  },
  saintGeorgesCampIntegrationRoute: {
    short: "Vérifiez l’âge, le lieu de résidence et les besoins",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut habiter à Saint-Georges, avoir de 6 à 12 ans et pouvoir participer à la plupart des activités avec du soutien.",
  },
  blainvilleLoisirsEntreeAccompagnateurRoute: {
    short: "Vérifiez les règles de la carte et de l’activité",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut avoir au moins 5 ans, avoir un handicap ou un trouble de santé mentale permanent et détenir la CAL.",
  },
  mirabelLoisirsEntreeAccompagnateurRoute: {
    short: "Vérifiez si vous avez la carte et le type d’activité",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut la Carte accompagnement loisir et une activité culturelle, physique ou sportive de la Ville.",
  },
  chateauguayCampIntegrationRoute: {
    short: "Vérifiez l’âge, la résidence et les besoins",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut vivre à Châteauguay, avoir des besoins particuliers ou un handicap, et respecter l’âge du camp.",
  },
  chamblyCampAccompagnementRoute: {
    short: "Vérifiez l’âge, la résidence et les besoins",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut résider à Chambly, avoir des besoins particuliers ou un handicap et respecter l’âge du camp.",
  },
  bridgewaterLowIncomeTaxExemptionRoute: {
    short: "Check your home and income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must own and live in the home and have gross household income of $35,000 or less.",
  },
  halifaxPropertyTaxExemptionDeferralRoute: {
    short: "Check your home value, income and ownership",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must own and live in the home, and meet the current limits on household income and taxable home value.",
  },
  halifaxSnowRemovalRoute: {
    short: "Check the age or disability, home and income rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must have a disability or be 65 or older, and meet the 2026–27 home and income rules.",
  },
  halifaxRecreationInclusionSupportRoute: {
    short: "Check support needs and staff availability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You or your family member must need help to take part in a municipal recreation program.",
  },
  halifaxRecreationAslRoute: {
    short: "Check the program and registration",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The program must be run by the municipality, and the person needing an interpreter must register before booking.",
  },
  cornwallPeiEverybodyPlaysRoute: {
    short: "Ask the town about financial need",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The town offers help for children and youth who face financial barriers to taking part.",
  },
  stJohnsAdaptiveEquipmentRoute: {
    short: "Check the loan and reservation rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The service lends adaptive gear for mobility disabilities, by reservation and when gear is available.",
  },
  stJohnsSeniorsTaxReductionRoute: {
    short: "Check your age, benefit and home ownership",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must own and live in the home and receive the GIS at age 65 or older, or the Allowance for the Survivor at 60 to 64.",
  },
  cbsAccessibleTransitRoute: {
    short: "Check residence, transit needs and assessment",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in town, have a limitation that affects regular travel, and complete a functional assessment.",
  },
  mountPearlPearlRecreationAidRoute: {
    short: "Check residence, financial need and reference",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Mount Pearl, have trouble paying the full fee and supply a community leader’s reference.",
  },
  stJohnsRecreationSupportRoute: {
    short: "Check recreation support needs and deadlines",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Apply by the deadline if you need one-to-one city staff or plan to bring your own support worker.",
  },
  whitehorseGamesCentreDisabilityRoute: {
    short: "Check that your disability is permanent",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This rate is for a permanent physical or cognitive disability, with a doctor's note.",
  },
  whitehorseAccessibleParkingRoute: {
    short: "Check the walking or vision rule",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This permit needs a limit on walking 50 metres, or very low vision, confirmed by a health professional.",
  },
  yellowknifeYkflexRoute: {
    short: "Check your address, transit needs and form",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Yellowknife, be unable to use regular buses safely due to disability, and have a health provider sign.",
  },
  yellowknifeDisabilityFareRoute: {
    short: "Check the discounted fare categories",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check with the City about proof if you are disabled, a registered YKFlex rider, a student or 60 or older.",
  },
  yellowknifeAccessForAllRoute: {
    short: "Check your address and household income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Yellowknife and either meet the net income limit or get NWT Income Assistance.",
  },
  yellowknifeDisabilityTaxReliefRoute: {
    short: "Check home ownership, and age or disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must own and live in the home and be 65 or older or meet the bylaw’s disability rules.",
  },
  iqaluitAttendantFreeRoute: {
    short: "Check that you need an attendant",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Free entry is for an attendant who comes with a person with a disability.",
  },
  iqaluitAccessibleAdditionFeesRoute: {
    short: "Check that the work is an accessible addition",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The lower fee is for accessible additions or accessible homes that need a City application.",
  },
  iqaluitFeeReductionRoute: {
    short: "Check that the fee causes financial hardship",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must show a City committee that paying the fee or charge would cause financial hardship.",
  },
  leducLatsRoute: {
    short: "Check age or disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "LATS is for people 65 or older, and for people 18 or older with a physical or cognitive disability.",
  },
  leducCnibFreeTransitRoute: {
    short: "Check that you have a CNIB card",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This free ride is for people who hold a CNIB card.",
  },
  coaldaleFeeAssistanceRoute: {
    short: "Check your household income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your household income (line 236) must be under the Town's limit for your family size.",
  },
  coaldaleSnowAngelsRoute: {
    short: "Check that no one at home can shovel",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a condition or disability that stops you shovelling, and no able-bodied person at home.",
  },
  kelownaAccessPassRoute: {
    short: "Check that your disability is permanent",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Access Pass needs papers that confirm a permanent physical or cognitive disability.",
  },
  ottawaTaxDeferralRoute: {
    short: "Check income, home value and ownership",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "For 2026: household income of $59,397.64 or less, and a home assessed at $498,000 or less.",
  },
  londonIncomeTransitPassRoute: {
    short: "Check your household income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your income must be under the Low Income Cut-Off after tax for your household size.",
  },
  londonPlayYourWayRoute: {
    short: "Check your family income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The City pays all or half of the fee, based on your family size and income.",
  },
  vaughanRecassistRoute: {
    short: "Check your family income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your total family income must be under the Low Income Cut-Offs.",
  },
  vaughanSupportPersonRoute: {
    short: "Ask for the City's assessment",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The City decides after an assessment and supporting papers.",
  },
  hvgbLowIncomeTaxReliefRoute: {
    short: "Check your household income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The 2026 form covers gross household income up to $48,639.",
  },
  labradorCityTaxRebateRoute: {
    short: "Check your income with the Town",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Town sets the income limits, and its posted ones are from 2024.",
  },
  lavalTarificationLoisirRoute: {
    short: "Vérifiez votre revenu familial",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le revenu familial avant impôt doit être inférieur au seuil du revenu viable.",
  },
  lavalSubvention65Route: {
    short: "Vérifiez votre âge et votre résidence",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut avoir 65 ans ou plus le 1er mai de l’année de la demande et résider à Laval.",
  },
  longueuilSecoursAdapteRoute: {
    short: "Vérifiez votre besoin d’aide pour évacuer",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le programme vise les personnes à mobilité limitée ou qui ne peuvent pas évacuer seules.",
  },
  brossardCampAccompagnementRoute: {
    short: "Vérifiez que c’est pour un enfant",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Ce programme vise les jeunes de Brossard ayant des besoins cognitifs ou physiques particuliers.",
  },
  anjouAccompagnementLoisirRoute: {
    short: "Vérifiez que vous habitez à Anjou",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Ce service est réservé aux résidents de l’arrondissement d’Anjou.",
  },
  nipawinParatransitRoute: {
    short: "Check the rider rules with the town",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The town page does not give exact rules, so the service confirms if you can ride.",
  },
  whistlerPlayCreditRoute: {
    short: "Check how long you have lived there, and your income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need 6 months in Whistler and a household income under the program limit.",
  },
  hayRiverDisabilityTaxReliefRoute: {
    short: "Check home ownership, and age or disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must own and live in the home, and be 65 or older or meet the disability rules.",
  },
  kenoraHanditransitRoute: {
    short: "Check that one of the city's reasons fits you",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a health or mobility reason the city accepts, and a signed registration form.",
  },
  bracebridgeMobilityRoute: {
    short: "Check the walking and address rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a physical disability that keeps you off the bus, and a home inside the town boundary.",
  },
  drydenMyliftRoute: {
    short: "Check the rider rules with the City",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The City page does not give exact rules, so MyLift confirms if you can ride.",
  },
  meafordMovesPlusRoute: {
    short: "Check your home address and proof of disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in Meaford and show a permanent or temporary disability.",
  },
  princeEdwardCountySpecializedTransitRoute: {
    short: "Check that one of the client groups fits you",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must register as a person with a disability, aged 55 or older, or without stable housing.",
  },
  norfolkSupportPersonRoute: {
    short: "Check that a support person travels with you",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a disability and a support person who rides with you.",
  },
  shelburneLowIncomeTaxExemptionRoute: {
    short: "Check home ownership, household income and paid taxes",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must own and live in the home, have a low household income, and have last year's taxes paid.",
  },
  regimTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  bromeMissisquoiTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  nouvelleBeauceTransportAdapteRoute: {
    short: "Vérifiez votre municipalité et les critères d’admission",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut habiter une municipalité desservie et être admis selon la politique du Québec.",
  },
  montmagnyTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  lacSaintJeanEstTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  montcalmTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  argenteuilTransportAdapteRoute: {
    short: "Vérifiez votre adresse et les critères d’admission",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut habiter la MRC et avoir un handicap durable qui limite vos déplacements.",
  },
  bellechasseTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  amosTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  matawinieTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  charlevoixTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  laurentidesTaclTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  plumobileTransportAdapteRoute: {
    short: "Vérifiez les critères d’admission du service",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un handicap durable qui limite vos déplacements, et l’accord du comité d’admission.",
  },
  stettlerHandiBusRoute: {
    short: "Check that you have a disability or are a senior",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Stettler Handi Bus is for people with disabilities and seniors 60 and over.",
  },
  vegrevilleTransportationServicesRoute: {
    short: "Check your age, disability or financial hardship",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Help is for people 65+, with a disability limiting transportation, or in financial hardship.",
  },
  wetaskiwinManlukSupportPersonRoute: {
    short: "Check that you bring a support person",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You have a disability and a support person comes with you.",
  },
  martensvilleRecreationAccessibilityRoute: {
    short: "Check your household income with the City",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Martensville's discounts need household income that meets City criteria.",
  },
  warmanCommunityCultureArtsFundRoute: {
    short: "Check that the family cannot afford the activity",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This fund is for children whose families lack the money for programs.",
  },
  sylvanLakeYouCanPlayTooRoute: {
    short: "Check your income with the Town",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This Sylvan Lake subsidy is for residents who qualify based on income.",
  },
  sylvanLakeLinkCardRoute: {
    short: "Check your household income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The Sylvan Link Card needs gross yearly income at or below the limit for your household size.",
  },
  devonResidentAffordabilityRoute: {
    short: "Check your household income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Devon's program limit is $75,000 household income, or $100,000 with children.",
  },
  steinbachAccessibleTransitRoute: {
    short: "Check for a mobility disability or your age",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You have a mobility disability, or you are 55 or older.",
  },
  riverviewWheelchairRoute: {
    short: "Check that you need a wheelchair or scooter",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet: "You permanently or temporarily need a wheelchair or scooter, and the Town approves your application.",
  },
  adaptedTransitAdmission: {
    short: "Check that the transit service has approved you",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The transit service must register and approve you under its own admission rules.",
  },
  transportAdapteAdmission: {
    short: "Demandez votre admission au transport adapté",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le service de transport adapté doit vous admettre selon ses propres critères.",
  },
  charlottetownFareArea: {
    short: "Check the fare for trips outside Greater Charlottetown",
    who: ["you", "program"],
    // The vans run across PEI, so living elsewhere is a cost to check, never a refusal.
    met: () => ["Charlottetown", "Cornwall, PEI", "Stratford, PEI"].includes(answers.city),
    fixed: false,
    unmet: "Trips outside Greater Charlottetown, Cornwall and Stratford are charged by the kilometre.",
  },
  patElephantTripRoute: {
    short: "Ask the service if it can meet your needs and trip",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The service confirms that it can meet your mobility needs and serve your trip.",
  },
  monctonCodiacAttendantPassRoute: {
    short: "Check that you need a companion to ride the bus",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You have a disability and need someone to help you ride.",
  },
  dieppeProKidsRoute: {
    short: "Check your family income and your child's age",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child is 2 to 18 and your family income is within the program's threshold.",
  },
  edmundstonProKidsRoute: {
    short: "Check that your child needs help paying",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your child is 18 or younger, lives in Edmundston, and there is a financial need.",
  },
  riverviewProKidsRoute: {
    short: "Check the rules with the Town for your child",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Your child lives in Riverview and is not in another paid program that season.",
  },
  sydneyCbrmLowIncomeTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your CBRM home and household income is under $41,664.",
  },
  kentvillePropertyTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your Kentville home and household income is $37,000 or less.",
  },
  kentvilleSpikeFundRoute: {
    short: "Check that you need help paying for recreation",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You live in the Kentville area and need financial help to join a recreation program.",
  },
  truroLowIncomeTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your Truro home and household income is within the Town's limit.",
  },
  truroCommunityActionFundRoute: {
    short: "Check that you need help and no other fund covers you",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You live in Truro or Colchester County, need help, and do not qualify for other funding.",
  },
  wolfvilleLowIncomeTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your Wolfville home and family income is $48,750 or less.",
  },
  wolfvilleMudleyFundRoute: {
    short: "Check with the Town that your child needs help",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The child is from Wolfville and needs financial help to join activities.",
  },
  yarmouthLowIncomeTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in a Yarmouth single-family home and household income is under $39,000.",
  },
  amherstLowIncomeTaxReductionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your Amherst home, and the Town confirms your income, including if it is exactly $32,000.",
  },
  antigonishLowIncomeTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your Antigonish home and household income is $35,000 or less.",
  },
  lunenburgPropertyTaxReliefRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your Lunenburg home and household income is $49,210 or less.",
  },
  newGlasgowLowIncomeTaxExemptionRoute: {
    short: "Check your household income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own and live in your New Glasgow home and household income is $24,855 or less.",
  },
  durhamRegionTransitAssistanceRoute: {
    short: "Check you get Ontario Works or ODSP",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Transit Assistance Program is for people getting Ontario Works or ODSP in Durham Region.",
  },
  ajaxRecreationFinancialAssistanceRoute: {
    short: "Check the Ajax income or social assistance rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Ajax recreation discounts are for residents with low income, Ontario Works or ODSP.",
  },
  ajaxSnowRemovalProgramRoute: {
    short: "Check you are a senior or cannot clear snow",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Ajax: over 65 with no able-bodied person under 65 at home, or a physical disability; at exactly 65, ask the Town.",
  },
  claringtonFeeAssistanceRoute: {
    short: "Check Clarington fee help or inclusion rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check Clarington's low income, Ontario Works, ODSP, Ukraine emergency travel or inclusion support rules.",
  },
  oshawaRecreationAccessAssistanceRoute: {
    short: "Check the Oshawa disability or income rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Oshawa recreation help needs a permanent disability, or family income within the city's limit.",
  },
  oshawaSnowClearingAssistanceRoute: {
    short: "Check the Oshawa snow help rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Oshawa needs age 65+ or a disability, and nobody under 65 without a disability in the household.",
  },
  oshawaPropertyTaxGrantRoute: {
    short: "Check you get ODSP, or GIS as a senior",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Oshawa tax grant is for homeowners on ODSP, or 65+ on the Guaranteed Income Supplement.",
  },
  pickeringRecreationFinancialAssistanceRoute: {
    short: "Check the Pickering financial need rule",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Pickering recreation help is for residents in financial need, including ODSP or Ontario Works.",
  },
  pickeringSnowClearingProgramRoute: {
    short: "Check the Pickering snow program rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Pickering: owners over 65, or under 65 with a permanent physical or cognitive disability; at exactly 65, ask.",
  },
  pickeringPropertyTaxGrantRoute: {
    short: "Check the Pickering grant or deferral benefit rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check the grant's GIS (senior) or ODSP rules, received or qualified for, and the deferral's GIS, GAINS or ODSP rules.",
  },
  whitbyAccessProgramRoute: {
    short: "Check Whitby's household income limits",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Whitby's Access Program needs household income within 25% of the low income cut-off.",
  },
  whitbyDisabilityTaxRebateRoute: {
    short: "Check you currently get ODSP",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Whitby's tax rebate and deferral are for homeowners currently getting ODSP.",
  },
  barrieRecaccessRoute: {
    short: "Check Barrie income or support person rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Barrie recACCESS needs low household income; free support persons are for participants with disabilities.",
  },
  barrieCnibFreeTransitRoute: {
    short: "Check you have a CNIB card",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Free Barrie Transit rides are for people with a valid CNIB card.",
  },
  barriePropertyTaxDeferralRoute: {
    short: "Check you are a senior or get ODSP",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Barrie's tax deferral is for property owners 65 or older, or getting ODSP.",
  },
  sudburyGovaDisabilityFareRoute: {
    short: "Check the GOVA disability fare rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The GOVA reduced pass needs ODSP, ACSD, CPP or veterans disability, or CNIB registration.",
  },
  sudburyPropertyTaxDeferralRoute: {
    short: "Check the low-income senior or disability rule",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Sudbury's tax deferral is for low-income older adults and homeowners with disabilities.",
  },
  guelphAffordableBusPassRoute: {
    short: "Check Guelph's low-income bus pass limits",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The Guelph Affordable Bus Pass is for low-income households under the city's limits.",
  },
  guelphFeeAssistanceRecreationRoute: {
    short: "Check Guelph's recreation fee help rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Guelph fee help is for adults and seniors with limited income, or children through a partner foundation.",
  },
  guelphPalLeisureAccessCardsRoute: {
    short: "Check the Guelph PAL or Leisure Access rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Guelph's PAL and Leisure Access cards are for people with a disability.",
  },
  guelphPropertyTaxDeferralRoute: {
    short: "Check the Guelph tax deferral rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check Guelph's senior or disability rules and which benefits count for your situation.",
  },
  northBayDisabilityTransitPassRoute: {
    short: "Check the North Bay disability fare rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "North Bay's disability pass needs ODSP or CPP disability; free rides need a CNIB card.",
  },
  northBayPropertyTaxDeferralRoute: {
    short: "Check your benefits or your spouse's benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "North Bay asks if you or your spouse receive ODSP or get the Guaranteed Income Supplement at age 65 or older.",
  },
  saultSteMariePropertyTaxDeferralRoute: {
    short: "Check your benefits or your spouse's benefits",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check whether you or your spouse receive ODSP or get GIS as a low-income senior in Sault Ste. Marie.",
  },
  thunderBayAffordableAccessRoute: {
    short: "Check age, household income and other transit help",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Check income; recreation is 18+, the bus pass is 25 to 59 without Ontario Works, ODSP or Passport transit help.",
  },
  thunderBayDiscountLiftPassRoute: {
    short: "Check you have proof of disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The discount Lift Pass needs proof of disability; a support person needs an approved ID card.",
  },
  thunderBayTaxWaterCreditRoute: {
    short: "Check the Thunder Bay tax credit rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Check the ODSP, CPP disability or GIS (65+) rules, and ask if the $49,325 household income limit applies to you.",
  },
  timminsReducedTransitFareRoute: {
    short: "Check you get ODSP",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Timmins' reduced disability fare needs proof of Ontario Disability Support Program benefits.",
  },
  timminsLowIncomeTaxUtilityRebateRoute: {
    short: "Check you get GIS, OW, ODSP or CPP-D",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Timmins' rebate is for owners whose household gets GIS, Ontario Works, ODSP or CPP-D.",
  },
  deltaLeisureAccessProgramRoute: {
    short: "Check Delta income or disability benefit rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Delta's access pass needs low income, income assistance or disability benefits.",
  },
  northVancouverNvrcFinancialAssistanceRoute: {
    short: "Check NVRC hardship or support person rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "NVRC help is for North Vancouver residents in financial hardship; support persons help people take part.",
  },
  vernonAffordableAccessRoute: {
    short: "Check Vernon benefit or disability rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Vernon discounts need a qualifying government benefit or a permanent disability.",
  },
  salmonArmAccessPassRoute: {
    short: "Check the low income rule",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The Access Pass needs low income by the Low Income Cut-Off for small communities.",
  },
  williamsLakeRecreationPassesRoute: {
    short: "Check Williams Lake card or disability rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "These passes need limited money in the taxation area, or a permanent disability.",
  },
  parksvilleRdnRecreationAssistanceRoute: {
    short: "Check the Oceanside fee help rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Oceanside help is for low-income residents; free assistant entry is for swim or skate support.",
  },
  montrealAccesLoisirsRoute: {
    short: "Vérifiez le seuil de revenu d’Accès-Loisirs",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le revenu familial avant impôt doit être sous le seuil de faible revenu.",
  },
  saguenayTarificationSocialeRoute: {
    short: "Vérifiez les critères de la tarification sociale",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut 18 ans ou l’émancipation, ne pas étudier, et aide sociale, arrivée récente sans emploi ou faible revenu.",
  },
  saguenayAccesLoisirsRoute: {
    short: "Vérifiez le seuil de revenu d’Accès-Loisirs",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le revenu familial brut doit être sous le seuil de faible revenu.",
  },
  saguenayCampJourAccompagnementRoute: {
    short: "Vérifiez l’âge et les besoins de votre enfant",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Votre enfant de 5 à 10 ans a besoin d’un accompagnateur et a la Carte Accès Saguenay.",
  },
  levisAccesTransportRoute: {
    short: "Demandez à votre organisme communautaire",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut être à faible revenu ou vulnérable et faire partie de la clientèle d’un organisme distributeur.",
  },
  levisAccesLoisirsRoute: {
    short: "Vérifiez le seuil de revenu d’Accès-Loisirs",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le revenu familial avant impôt doit être sous le seuil de faible revenu.",
  },
  sherbrookeSolidariteTransportRoute: {
    short: "Vérifiez avec un organisme partenaire de la STS",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Il faut un faible revenu et recevoir des services réguliers d’un organisme communautaire partenaire.",
  },
  sherbrookeFondsSportLoisirRoute: {
    short: "Vérifiez le revenu et l’âge pour le Fonds",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le Fonds aide les jeunes de moins de 18 ans de familles à faible revenu.",
  },
  saintJeanSurRichelieuRabaisLoisirsRoute: {
    short: "Vérifiez avec la Ville la preuve demandée",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le rabais est offert aux adultes handicapés.",
  },
  granbyAccesLoisirsRoute: {
    short: "Vérifiez le revenu maximal d’Accès-loisirs",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le revenu familial annuel ne doit pas dépasser le maximum selon la taille du ménage.",
  },
  paradiseLowIncomeTaxAssistanceRoute: {
    short: "Check the income limit for Paradise tax help",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The program is for low-income property owners: $22,488 individual or $53,904 family.",
  },
  torbayPropertyTaxReductionsRoute: {
    short: "Check: GIS or low income for Torbay tax relief",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need the Guaranteed Income Supplement or a low income, for your primary residence.",
  },
  portugalCoveStPhilipsTaxReductionsRoute: {
    short: "Check: GIS or low income for PCSP tax relief",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need the Guaranteed Income Supplement or a low net income, and own your home.",
  },
  conceptionBaySouthTaxReductionsRoute: {
    short: "Check: GIS as a senior or low income for CBS tax relief",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a low family income, or be 65+ with the Guaranteed Income Supplement.",
  },
  mountPearlTaxReliefRoute: {
    short: "Check: GIS or low family income",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need the Guaranteed Income Supplement or family income under $40,000, for your home.",
  },
  ganderPropertyTaxReductionRoute: {
    short: "Check the household income limit for Gander",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The reduction is for owners with household income of $27,000 or less.",
  },
  clarenvillePropertyTaxReductionRoute: {
    short: "Check the household income limit for Clarenville",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The reduction is for a primary residence with household income of $30,000 or less.",
  },
  labradorCitySnowClearingAssistanceRoute: {
    short: "Check that you are a senior or have a disability",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You are 65 or older or have a disability, and no able-bodied person under 65 lives with you.",
  },
  saintJohnProKidsRoute: {
    short: "Check the income test and that the program is for your child",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child is 2 to 18 and your family income is within the program's limit for your family size.",
  },
  nbDrugPlanRoute: {
    short: "Check whether you have other drug coverage",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Open to residents without drug coverage; premiums rise with household income.",
  },
  nbHearingAidProgramRoute: {
    short: "Check your health card coverage",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be a Social Development client or dependent with a qualifying health card.",
  },
  nbPublicHousingRoute: {
    short: "Check your housing situation and the income ceiling",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be in a listed housing situation, such as crowded housing, with income under the ceiling.",
  },
  nbSeniorsHomeRenovationCreditRoute: {
    short: "Check the senior and household rules",
    who: ["you", "program"],
    met: () => isSeniorAge(),
    fixed: false,
    unmet: "No income test: seniors and family living with them can claim at any income.",
  },
  nbChildcareAssistanceRoute: {
    short: "Check your child's program, the parents' work or study, and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Parents must work, study or have a referral, your child must be in a program, and income must be up to $80,000.",
  },
  nbHomeownerRepairRoute: {
    short: "Check the income limit and that you own your home",
    who: ["you", "program"],
    met: () => lowIncome() && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "Low-income homeowners, or owners needing disability or seniors' changes, may qualify.",
  },
  nsIncomeAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You cannot financially support yourself or your family.",
  },
  nsDisabilitySupportProgramRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "You meet Disability Support Program policy, including a functional and financial assessment.",
  },
  nsDirectFamilySupportChildrenRoute: {
    short: "Check the listed disabilities and the income guidelines",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "Your child lives with family, has a diagnosed disability the program lists, and family income meets the guidelines.",
  },
  nsCaregiverBenefitRoute: {
    short: "Ask Continuing Care about an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The person you care for has low income and a high level of disability, assessed by a care coordinator.",
  },
  nsOsdPharmacareRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You are on Income Assistance or in the Disability Support Program, or are a child in care.",
  },
  nsFamilyPharmacareRoute: {
    short: "Check whether you have other drug coverage",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Residents with a Health Card can register; costs scale with family size and income.",
  },
  nsHarpRoute: {
    short: "Check that you pay for your own heat, and the income test",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must pay for your own heat, and be under the income limit or get one of the listed benefits.",
  },
  nsSeniorsCareGrantRoute: {
    short: "Check whose name is on your title or lease, and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your name must be on the title or lease of your home, with household net income of $45,100 or less.",
  },
  nsSeniorsPropertyTaxRebateRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You get, or are eligible for, the Guaranteed Income Supplement or the Allowance.",
  },
  nsHousingRepairAccessibilityRoute: {
    short: "Check the income limit and that you own your home",
    who: ["you", "program"],
    met: () => lowIncome() && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "Homeowner with household income under the Program Guide limits; accessible stream needs a disability.",
  },
  nsRentSupplementRoute: {
    short: "Check that you rent, your rent share and the income limits",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must rent an eligible unit, be under the income limits, and spend over 40% of income on average market rent.",
  },
  nsPovertyReductionCreditRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You got Income Assistance all last year, filed taxes, had income under $16,000 and no children.",
  },
  nsChildrensOralHealthRoute: {
    short: "Check your child's age",
    who: ["you", "program"],
    met: () => ageIn("under6", "6to11"),
    fixed: () => Boolean(answers.ageBand) && !ageIn("under6", "6to11", "12to15"),
    unmet: "Your child is 14 or younger with a valid Nova Scotia health card; no income test is stated.",
  },
  nsCommunityBusPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You get Income Assistance or are in the Disability Support Program, in Halifax or Cape Breton.",
  },
  nsSeniorsWheelchairLoanRoute: {
    short: "Ask for a therapist assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are 65 or older, need help due to disability or illness, and have category A income.",
  },
  nsDayProgramsRoute: {
    short: "Check the disability documents the program asks for",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "The program supports adults and youth with disabilities.",
  },
  nsPublicHousingRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your household income must be below the limit for your area and bedrooms.",
  },
  nsAmbulanceFeeWaiverRoute: {
    short: "Check your ambulance bill date and income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You have an ambulance bill from the last 90 days and your income is too low to pay it.",
  },
  nsStudentLoanForgivenessDisabilitiesRoute: {
    short: "Check your student loan and course load",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "You have a Nova Scotia student loan and studied at 40% to 60% of a full course load with a disability.",
  },
  bridgewaterProKidsRoute: {
    short: "Check the income test and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "Your child cannot join an activity because of cost, and family income is under the limit for your size.",
  },
  nsChildBenefitRoute: {
    short: "Check the income test and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "Your adjusted family net income is below $34,000 and you have a child under 18.",
  },
  nsAffordableLivingTaxCreditRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You are a low- or modest-income individual or family.",
  },
  nsHomeCareRoute: {
    short: "Ask Continuing Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need care at home, and a Care Coordinator assesses your needs.",
  },
  nsHomeSupportDirectFundingRoute: {
    short: "Ask Continuing Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You have unmet care needs and an assessment confirms you are eligible.",
  },
  nsSelfManagedCareRoute: {
    short: "Ask Continuing Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are 19 or older with a physical disability and need help with daily living.",
  },
  nsHomeLiftRoute: {
    short: "Ask Continuing Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You get funded home care and a therapist says you need a lift.",
  },
  nsSpecializedBedLoanRoute: {
    short: "Ask Continuing Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "A Care Coordinator assesses you and decides if you need a specialized bed.",
  },
  nsRespiteCareRoute: {
    short: "Ask Continuing Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The person needs personal care and a Care Coordinator confirms eligibility.",
  },
  nsChildCareSubsidyRoute: {
    short: "Check your child care setting, your child's age and the income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child, 12 or younger, must be in an approved child care setting, with family income under $70,000.",
  },
  peCaregiverBenefitRoute: {
    short: "Ask Home Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Home Care must assess high ongoing care needs and a high likelihood of long-term care.",
  },
  peRenovationPersonsDisabilitiesRoute: {
    short: "Check the income limit, disability and home ownership",
    who: ["you", "professional"],
    met: () => lowIncome() && answers.disabilityVerified === "yes" && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "You need a permanent disability and a household income of $50,000 or less.",
  },
  peHomeRenovationSeniorsRoute: {
    short: "Check the income limit and home ownership",
    who: ["you", "program"],
    met: () => lowIncome() && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "You must be 60 or older with a household income of $50,000 or less.",
  },
  peSeniorsSafeAtHomeRoute: {
    short: "Check the income limit and home ownership",
    who: ["you", "program"],
    met: () => lowIncome() && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "You must be 60 or older with a combined income of $50,000 or less.",
  },
  peDentalCareRoute: {
    short: "Check your PEI Health Card and income or assistance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need an active PEI Health Card and either qualifying assistance or income within the limit for your family size.",
  },
  peHomeEnergyLowIncomeRoute: {
    short: "Check that you own the home or pay its heating, and the income routes",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You own the home, or rent and pay all heating, and have income of $35,000 or less or a supplement the guide lists.",
  },
  peCatastrophicDrugRoute: {
    short: "Check your PEI Health Card, tax return and drug costs",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need a valid PEI Health Card, a tax return filed in PEI, income checks, and drug costs above your yearly cap.",
  },
  peAccessabilitySupportsRoute: {
    short: "Check the diagnosis and that you apply before age sixty-five",
    who: ["you", "professional"],
    met: () => answers.disabilityVerified === "yes" && !isSeniorAge(),
    fixed: false,
    unmet: "You need a diagnosed disability with a significant impairment lasting 12 months or more.",
  },
  peSocialAssistanceRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You are 18 or older and your income cannot cover the basic costs of living.",
  },
  peSeniorsHearingAidRoute: {
    short: "Check your audiogram, coverage and income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "PEI checks your audiogram (average of 50 dB or more across four pitches), other coverage, income and assets.",
  },
  peFamilyHealthBenefitRoute: {
    short: "Check the income limit and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "You are a low-income family supporting at least one child under the age limits.",
  },
  peGenericDrugRoute: {
    short: "Check that you have no drug insurance and are under sixty-five",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are under 65 with no private drug insurance and a PEI Health Card.",
  },
  peFinancialAssistanceDrugRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be approved for financial assistance under the Social Assistance Act.",
  },
  peSeniorsIndependenceInitiativeRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You are 65 or older with net household income under the single or couple limit.",
  },
  peFamilyHousingRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Low household income, poor housing or other special circumstances; income is compared with a limit for unit size.",
  },
  peSeniorsHousingRoute: {
    short: "Check your age and the income limits",
    who: ["you", "program"],
    met: () => lowIncome() && ageIn("60to64", "65plus"),
    fixed: false,
    unmet: "You are 60 or older (55 with a disability); income is compared with a limit for unit size.",
  },
  peChildCareSubsidyRoute: {
    short: "Check your child care, your child's age and the income test",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must need child care for a child aged 12 or under, and your needs assessment and income must support it.",
  },
  peAutismAge: {
    short: "Check preschool or school enrolment and support needs",
    who: ["you"],
    met: () => false,
    // School funding runs until graduation. The broad adult band includes students.
    fixed: () => ageIn("60to64", "65plus"),
    unmet: "Enrol in the Early Years Autism Service, or be in school until graduation and need adult help outside school hours.",
  },
  peAutismFundingRoute: {
    short: "Check the autism diagnosis",
    who: ["you", "professional"],
    met: () => answers.autismDiagnosis === "yes",
    fixed: false,
    unmet: "Your child needs a diagnosed autism spectrum disorder and the right program enrolment.",
  },
  peSeverePermanentDisabilityBenefitRoute: {
    short: "Check your federal Severe Permanent Disability Benefit approval",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must already be approved for the federal Severe Permanent Disability Benefit.",
  },
  peHomeCareRoute: {
    short: "Ask Home Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need home health care or support, based on an assessment of your needs.",
  },
  peSeniorsPropertyTaxDeferralRoute: {
    short: "Check the income limit and home ownership",
    who: ["you", "program"],
    met: () => lowIncome() && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "You are sixty-five or older and your household income is under $42,000 a year.",
  },
  peChildrenComplexNeedsRoute: {
    short: "Check the program's health criteria",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child is under eighteen with a lasting health condition and at least two listed needs.",
  },
  peCoachRoute: {
    short: "Ask your care provider about a referral",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are sixty-five or older, frail, mainly homebound and referred by a primary care provider.",
  },
  peAdultDayProgramsRoute: {
    short: "Ask Home Care for an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "This program is for seniors; a coordinator assesses your eligibility.",
  },
// Territories: every route is a rule the questions do not settle, so results say "check".
  ytSocialAssistanceRoute: {
    short: "Check your income and needs",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytSupplementaryAllowanceRoute: {
    short: "Check social assistance, and the disability or Old Age Security rule",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytSeniorsIncomeSupplementRoute: {
    short: "Check that you get the federal supplement or allowance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytPioneerUtilityGrantRoute: {
    short: "Check your income and the application dates",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytChronicDiseaseDisabilityRoute: {
    short: "Check that your condition is covered and a health practitioner supports it",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytSeniorsPharmacareRoute: {
    short: "Check the age rule and your Yukon health card",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytDentalProgramRoute: {
    short: "Check your household income and that you have no other dental plan",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytMedicalTravelRoute: {
    short: "Check that your health care provider can apply before you travel",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytChildrensDisabilityServicesRoute: {
    short: "Check that a report shows how the disability limits daily life",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytAdultDisabilityServicesRoute: {
    short: "Check that you have an intellectual or developmental disability",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytHomeCareRoute: {
    short: "Check that an assessment shows you need home care",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytHomeRepairRoute: {
    short: "Check that you own your home and your household income is under the limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytRentBenefitRoute: {
    short: "Check your income source, your rent and the household limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytSocialHousingRoute: {
    short: "Check your time in Yukon, your income and your assets",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ytHearingServicesRoute: {
    short: "Phone to ask about your appointment and costs",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntIncomeAssistanceDisabilityRoute: {
    short: "Check that your needs are greater than your income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntIncomeAssistanceRoute: {
    short: "Check that your needs are greater than your income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntSeniorSupplementaryBenefitRoute: {
    short: "Check that you get the federal supplement or allowance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntSeniorHomeHeatingRoute: {
    short: "Check your income, and that you pay for your own heat",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntChildBenefitRoute: {
    short: "Check that family net income is under the limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntExtendedHealthBenefitsRoute: {
    short: "Check that you have no other health plan you could use",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntMedicalTravelRoute: {
    short: "Check which plan covers your travel",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntHomeCareRoute: {
    short: "Check your needs with your local home care program",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntMobilityModificationsRoute: {
    short: "Check your income, your home and the next intake",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntSeniorsHomeRepairRoute: {
    short: "Check your income, your home and the next intake",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntSeniorsAgingInPlaceRoute: {
    short: "Check your income, your home and the next intake",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntPropertyTaxReliefRoute: {
    short: "Check your age, pension or medical certificate",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntPublicHousingRoute: {
    short: "Check your household income and your local housing list",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntHousingBenefitRoute: {
    short: "Check your rent, income and approved landlord",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  ntStudentDisabilityGrantsRoute: {
    short: "Check the residency, school and disability rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuIncomeAssistanceRoute: {
    short: "Check your income and needs with a worker",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuSeniorSupplementaryBenefitRoute: {
    short: "Check that you get the federal supplement or allowance",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuSeniorFuelSubsidyRoute: {
    short: "Check that you own your home and your income is under the limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuChildBenefitRoute: {
    short: "Check that family net income is under the limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuDaycareSubsidyRoute: {
    short: "Check your family income, and your work, school or training",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuExtendedHealthBenefitsRoute: {
    short: "Check which group you are in and what other plan you have",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuMedicalTravelRoute: {
    short: "Check which plan covers your travel",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuHomeCareRoute: {
    short: "Check your needs with your health centre",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuEldersHousingRoute: {
    short: "Check the age or disability benefit rule, and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuHomeRenovationRoute: {
    short: "Check your income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuEmergencyRepairRoute: {
    short: "Check your income and that you own your home",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuHousingBenefitRoute: {
    short: "Check your rent, and ask a worker for a referral",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuPublicHousingRoute: {
    short: "Check the rules with your local housing organization",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nuStudentDisabilityGrantRoute: {
    short: "Check that you get, or can get, Nunavut student aid",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Our questions do not cover this rule, so check it with the program before you apply.",
  },
  nlIncomeSupportRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You are eighteen or older, live in the province and pass a financial assessment.",
  },
  nlDisabilityBenefitRoute: {
    short: "Check your Disability Tax Credit and the income limits",
    who: ["you", "professional"],
    met: () => lowIncome() && answers.dtc === "yes",
    fixed: false,
    unmet: "You are eighteen to sixty-four, have the Disability Tax Credit and meet the income limits.",
  },
  nlHealthRelatedServicesRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "These services are for people who receive Income Support.",
  },
  nlChildBenefitRoute: {
    short: "Check the income test and that you are raising a child",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "Your family has children under eighteen and income below the program limit.",
  },
  nlPrenatalNutritionRoute: {
    short: "Check the pregnancy or child rule, and the income benefit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be pregnant or have a child under five, and be eligible for the Child Benefit or get Income Support.",
  },
  nlFoundationPlanRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You receive Income Support or certain health authority services.",
  },
  nl65plusPlanRoute: {
    short: "Check that you get the federal senior benefits",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are sixty-five or older and get both federal senior benefits, OAS and GIS.",
  },
  nlAccessPlanRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your net yearly income is at or under the limit for your family type.",
  },
  nlAssurancePlanRoute: {
    short: "Check your drug costs against your income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your eligible drug costs are above a set share of your net income.",
  },
  nlSpecialAssistanceRoute: {
    short: "Ask for a financial assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You live in the community, need supplies for daily living and meet the financial criteria.",
  },
  nlHomeSupportRoute: {
    short: "Ask for a home support assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need home support and pass a functional and financial assessment.",
  },
  nlSpecialChildWelfareAllowanceRoute: {
    short: "Check the type of disability and the financial needs test",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "Your child has a physical or intellectual disability and lives at home, and you pass a financial needs test.",
  },
  nlDirectHomeServicesRoute: {
    short: "Ask for a developmental assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your infant or preschool child shows or is at risk for significant developmental delay.",
  },
  nlCommunityBehaviouralServicesRoute: {
    short: "Ask about a referral",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are school-aged or older with a developmental disability and significant behaviour concerns.",
  },
  nlPaidFamilyCaregivingRoute: {
    short: "Ask for a home support assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You are an adult home support client who needs personal or behaviour care a family member can give.",
  },
  nlHomeModificationRoute: {
    short: "Check the income limit, disability and home ownership",
    who: ["you", "program"],
    met: () => lowIncome() && answers.disabilityVerified === "yes" && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "You are a homeowner needing accessibility changes, under the yearly income limit.",
  },
  nlHomeRepairRoute: {
    short: "Check the income limit and home ownership",
    who: ["you", "program"],
    met: () => lowIncome() && hasCircumstance("homeowner"),
    fixed: false,
    unmet: "You are a homeowner with combined yearly income under the limit for your area.",
  },
  nlRentalHousingRoute: {
    short: "Check your rent share or home, and the income levels",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Check if you pay over 30 per cent of income on rent and heat, or your home is unsuitable, and the income levels.",
  },
  nlHousingBenefitRoute: {
    short: "Check the housing need test",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your household net income may be at or under the limit and you are in severe core housing need.",
  },
  nlSeniorsBenefitRoute: {
    short: "Check your age at year end and the income test",
    // The "60 to 64" answer cannot tell 64 from 60.
    who: ["you", "program"],
    met: () => lowIncome() && isSeniorAge(),
    fixed: false,
    unmet: "You are 64 or older by year end and your family net income is under the limit.",
  },
  nlIncomeSupplementRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Your family net income is low; the credit phases out as income rises.",
  },
  nlChildCareSubsidyRoute: {
    short: "Check the child care, service need and income rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your child is in regulated care, you have a need such as work or study, and income is under the limit.",
  },
  nlStudentDisabilitiesRoute: {
    short: "Check the disability verification form",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need a verified disability that limits your studies or work.",
  },
  stJohnsChildrenRecreationSubsidyRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome() && isUnder18(),
    fixed: false,
    unmet: "Need is judged by Statistics Canada's Low Income Cut Off, using family income and size.",
  },
  stJohnsAdultRecreationSubsidyRoute: {
    short: "Check the adult age rule and the income test",
    who: ["you", "program"],
    met: () => lowIncome() && ageIn("19to59", "60to64", "65plus"),
    fixed: false,
    unmet: "You must be over eighteen, and need is judged by Statistics Canada's Low Income Cut Off.",
  },
  stJohnsAttendantPassRoute: {
    short: "Ask a professional to confirm you need a support person",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "You must need another person's support to join activities, and a professional must verify it.",
  },
  cornerBrookFreeTransitPassRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You receive income support or youth services, or you are a senior receiving GIS.",
  },
  nlMovingIntoWorkforceRoute: {
    short: "Check that you get the assistance program it names",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must already receive Income Support.",
  },
  nlDentalProgramsRoute: {
    short: "Check which dental program covers your age",
    who: ["you", "program"],
    met: () => ageIn("under6", "6to11"),
    fixed: false,
    unmet: "Children up to twelve are covered; older youth and adults need Income Support or a plan enrolment.",
  },
  nlCaregiverBenefitRoute: {
    short: "Ask NL Health Services about an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The senior you care for must be under the household income limit and have high care needs.",
  },
  qcSolidariteSocialeRoute: {
    short: "Vérifiez la santé, les revenus et les biens",
    who: ["you", "professional", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le programme vérifie les contraintes sévères de santé, les revenus et les biens.",
  },
  qcAideSocialeRoute: {
    short: "Vérifiez les revenus, les biens et la santé",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Le programme vérifie les revenus, les biens et l’absence de contraintes sévères de santé.",
  },
  qcRevenuBaseRoute: {
    short: "Vérifiez votre historique à la solidarité sociale",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez des contraintes sévères de santé depuis longtemps, selon l'un des cas prévus.",
  },
  qcObjectifEmploiRoute: {
    short: "Vérifiez si c'est votre première demande d'aide sociale",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous demandez l'aide sociale pour la première fois et y êtes admissible.",
  },
  qcReussirRoute: {
    short: "Vérifiez que vous recevez le programme d’aide nommé",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous êtes admissible à la solidarité sociale ou au revenu de base et avez des contraintes sévères.",
  },
  qcAllocationFamilleRoute: {
    short: "Vérifiez que vous avez un enfant à charge",
    who: ["you", "program"],
    lang: "fr",
    met: () => isUnder18(),
    fixed: false,
    unmet: "Vous avez un enfant de moins de 18 ans à charge et le montant dépend du revenu familial.",
  },
  qcSupplementEnfantHandicapeRoute: {
    short: "Vérifiez les documents sur l’incapacité demandés",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Votre enfant de moins de 18 ans a une incapacité importante qui durera au moins un an.",
  },
  qcSehnseRoute: {
    short: "Demandez l'évaluation des besoins de votre enfant",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Votre enfant de moins de 18 ans a des incapacités très importantes ou des soins complexes.",
  },
  qcRenteInvaliditeRoute: {
    short: "Vérifiez vos cotisations et faites évaluer votre invalidité",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Retraite Québec doit vous reconnaître invalide avant 65 ans et vous devez avoir assez cotisé.",
  },
  qcSoutienFamillesRoute: {
    short: "Demandez une évaluation au CLSC",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous vivez avec un proche ayant une déficience ou un TSA et vous en prenez soin chaque jour.",
  },
  qcAidesAuditivesRoute: {
    short: "Faites évaluer votre audition",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Votre perte auditive doit atteindre le seuil prévu pour votre âge, selon un audiogramme.",
  },
  qcAidesVisuellesRoute: {
    short: "Faites évaluer votre vision dans un centre de réadaptation",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Une évaluation doit montrer une déficience visuelle permanente qui limite vos activités.",
  },
  qcAppareilsDeficiencePhysiqueRoute: {
    short: "Vérifiez les conditions liées à votre appareil",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Vous devez avoir une déficience physique et remplir les conditions de l'appareil demandé.",
  },
  qcAidesEliminationRoute: {
    short: "Demandez une note médicale",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez un problème d'élimination lié à une déficience ou à un TSA, établi par une note médicale.",
  },
  qcChienAssistanceRoute: {
    short: "Vérifiez les conditions sur le chien et l'école",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une déficience motrice permanente et un chien d'assistance à la motricité d'une école accréditée.",
  },
  qcAidesVieQuotidienneRoute: {
    short: "Demandez une évaluation à l'établissement qui vous suit",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une déficience significative et persistante ou un TSA et vous recevez l'aide d'un établissement.",
  },
  qcTriporteursRoute: {
    short: "Demandez une évaluation à un ergothérapeute",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une incapacité significative et persistante à la marche, motrice ou cardio-respiratoire sévère.",
  },
  qcAmbulateursRoute: {
    short: "Demandez une évaluation à un professionnel",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous êtes majeur et avez une déficience physique qui limite votre locomotion.",
  },
  qcTricyclesRoute: {
    short: "Demandez une évaluation pour votre enfant",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "L'enfant est mineur, a une déficience physique ou intellectuelle et ne peut pas utiliser un vélo standard.",
  },
  qcChaussuresOrthetiquesRoute: {
    short: "Demandez une évaluation à un professionnel",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une incapacité permanente à la marche, sévère à très sévère, liée au pied ou à la cheville.",
  },
  qcAidesCommunicationRoute: {
    short: "Demandez une évaluation de vos besoins de communication",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une déficience ou un TSA qui entraîne des incapacités à communiquer.",
  },
  qcTransportHebergementRoute: {
    short: "Vérifiez la distance jusqu'à vos services",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une déficience physique ou intellectuelle et des déplacements de plus de 50 km.",
  },
  qcServicesDeficienceRoute: {
    short: "Vérifiez les documents sur l’incapacité demandés",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Vous avez une déficience physique, intellectuelle ou un TSA, ou vous êtes un proche de cette personne.",
  },
  qcSoutienDomicileRoute: {
    short: "Demandez une évaluation au CLSC",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous vivez à domicile, avez besoin d'aide et êtes jugé admissible par le CLSC.",
  },
  qcAdaptationDomicileRoute: {
    short: "Vérifiez les documents sur l’incapacité demandés",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Vous avez une incapacité significative et persistante et vous êtes citoyen ou résident permanent.",
  },
  qcSupplementLoyerRoute: {
    short: "Vérifiez le critère de revenu du programme",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome(),
    fixed: false,
    unmet: "Votre ménage a un faible revenu et respecte les règles d'un des deux volets.",
  },
  qcAdaptationVehiculeRoute: {
    short: "Vérifiez le handicap physique et la recommandation d’un ergothérapeute",
    who: ["you", "professional"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Un handicap physique doit vous empêcher d'utiliser un véhicule, et un ergothérapeute doit recommander l'adaptation.",
  },
  qcCarteAccompagnementLoisirRoute: {
    short: "Vérifiez les documents sur l’incapacité demandés",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Vous êtes une personne handicapée résidant au Québec et vous avez cinq ans ou plus.",
  },
  qcAllocationLogementRoute: {
    short: "Vérifiez l’âge ou la famille, et le revenu",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome() && (ageIn("60to64", "65plus") || (answers.forWho === "child" && isUnder18())),
    fixed: false,
    unmet: "Le programme s'adresse aux familles et aux personnes de 50 ans ou plus; Revenu Québec confirme l'admissibilité.",
  },
  qcHlmRoute: {
    short: "Vérifiez le critère de revenu du programme",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome(),
    fixed: false,
    unmet: "Vous avez un faible revenu et vous répondez aux critères d'admissibilité du locateur.",
  },
  qcAssuranceMedicamentsRoute: {
    short: "Vérifiez si vous avez accès à un régime collectif",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous êtes au régime public si vous n'avez pas accès à un régime privé.",
  },
  qcPrestationsSpecialesRoute: {
    short: "Vérifiez que vous recevez le programme d’aide nommé",
    who: ["you"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous recevez une prestation d'un programme d'assistance sociale, comme la solidarité sociale.",
  },
  qcBesoinsParticuliersAdultesRoute: {
    short: "Vérifiez vos études et la confirmation médicale",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une déficience avec incapacité significative et persistante, confirmée par un médecin.",
  },
  qcBesoinsParticuliersJeunesRoute: {
    short: "Vérifiez l'école de l'enfant et la confirmation médicale",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Votre enfant a une déficience avec incapacité significative et persistante, confirmée par un médecin.",
  },
  qcPretsBoursesDfmRoute: {
    short: "Vérifiez vos études et la confirmation de votre déficience",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez une déficience entraînant une incapacité significative et persistante, confirmée par votre médecin.",
  },
  quebecEquimobiliteRoute: {
    short: "Vérifiez le critère de revenu ou d’incapacité",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome() || answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Votre revenu est sous le seuil de faible revenu, ou vous utilisez le STAC.",
  },
  gatineauEchoRoute: {
    short: "Vérifiez le critère de revenu du programme",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome(),
    fixed: false,
    unmet: "Vous êtes sous le seuil de faible revenu, prestataire d'aide sociale ou nouvel arrivant.",
  },
  troisRivieresTarificationSocialeRoute: {
    short: "Vérifiez le critère de revenu du programme",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome(),
    fixed: false,
    unmet: "Un organisme communautaire accrédité juge que vous êtes en situation de vulnérabilité.",
  },
  qcCarteAccompagnementAutocarRoute: {
    short: "Vérifiez que vous avez besoin d’un accompagnateur",
    who: ["you", "professional"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous devez avoir 8 ans ou plus, un handicap permanent et besoin d'un accompagnateur pour vos trajets interurbains.",
  },
  qcAgirTotRoute: {
    short: "Vérifiez l'âge de votre enfant",
    who: ["you", "professional"],
    lang: "fr",
    met: () => ageIn("under6"),
    fixed: false,
    unmet: "Votre enfant a moins de 7 ans et son développement vous inquiète.",
  },
  qcArtistesHandicapRoute: {
    short: "Vérifiez votre admissibilité aux bourses du CALQ",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous êtes artiste ou écrivain en situation de handicap, avec un projet financé par le CALQ.",
  },
  qcCreditSolidariteRoute: {
    short: "Vérifiez le critère de revenu du programme",
    who: ["you", "program"],
    lang: "fr",
    met: () => lowIncome(),
    fixed: false,
    unmet: "Votre revenu familial doit être inférieur au maximum prévu pour votre situation.",
  },
  qcCreditPersonneAidanteRoute: {
    short: "Vérifiez les conditions sur la personne aidée",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous aidez un proche de 70 ans ou plus, ou ayant une déficience grave et prolongée.",
  },
  qcDeficienceGraveProlongeeRoute: {
    short: "Faites remplir l'attestation de déficience",
    who: ["you", "professional"],
    lang: "fr",
    met: () => answers.dtc === "yes",
    fixed: false,
    unmet: "Vous avez une déficience grave et prolongée attestée par un professionnel de la santé.",
  },
  qcPrimeTravailAdapteeRoute: {
    short: "Vérifiez vos revenus de travail",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous travaillez, votre revenu familial est sous le maximum, et vous avez des contraintes sévères à l'emploi.",
  },
  qcCreditMaintienDomicileRoute: {
    short: "Vérifiez que vous avez soixante-dix ans ou plus",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez 70 ans ou plus; le montant dépend de votre revenu familial.",
  },
  qcProthesesOculairesRoute: {
    short: "Demandez une ordonnance à votre ophtalmologiste",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Vous avez besoin d'une prothèse oculaire à la suite d'une perte ou d'une atteinte de l'œil.",
  },
  qcLunettesEnfantsRoute: {
    short: "Faites faire un examen de la vue",
    who: ["you", "program"],
    lang: "fr",
    met: () => false,
    fixed: false,
    unmet: "Aucune condition de revenu : l'enfant doit avoir moins de 18 ans et une ordonnance.",
  },
  qcServicesDentairesRoute: {
    short: "Vérifiez l'âge ou votre carnet de réclamation",
    who: ["you", "program"],
    lang: "fr",
    met: () => ageIn("under6"),
    fixed: false,
    unmet: "Vous avez moins de 10 ans ou un carnet de réclamation d'un programme d'aide financière.",
  },
  qcServicesOptometriquesRoute: {
    short: "Vérifiez votre âge ou votre carnet de réclamation",
    who: ["you", "program"],
    lang: "fr",
    met: () => ageIn("under6", "6to11", "12to15", "16to17", "65plus"),
    fixed: false,
    unmet: "Aucun test de revenu : l'âge ou un carnet de réclamation depuis 12 mois détermine l'accès.",
  },
  halifaxAffordableTransitPassRoute: {
    short: "Check that you do not get Community Services assistance, and your income",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must not get assistance from the Department of Community Services, with income of $59,000 or less.",
  },
  halifaxRecreationAccessRoute: {
    short: "Check the program's income test",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "You can show financial need under Statistics Canada's Low Income Cut-Offs.",
  },
  mordenHandiVanRoute: {
    short: "Check that you are a senior or have limited mobility",
    who: ["you", "professional"],
    met: () => hasFunctionalNeed("transitBarrier") || isSeniorAge(),
    fixed: false,
    unmet: "For seniors and persons with mobility limitations; the page gives no other rules.",
  },
  kingstonMfapIncome: {
    short: "Check your income against the MFAP limit",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "Household income must be at or under the MFAP limit (after-tax Low-Income Measure plus 15 percent).",
  },
  lowIncomeOrDisabilityIncome: {
    // Household-size thresholds and actual receipt of AISH/CPP-D are not asked.
    // DTC approval or inability to work cannot stand in for either route.
    met: () => false,
    fixed: false,
    unmet: "Confirm the municipality's household-income limit or an accepted benefit-recipient route.",
  },
  municipalProgramEligibility: {
    met: () => false,
    fixed: false,
    unmet: "Confirm the program's household-income or qualifying benefit-recipient route.",
  },

  student: { met: () => isStudent(), fixed: true, unmet: "This is for post-secondary students." },
  notPostSecondaryStudent: {
    short: "Check Kelowna's student rule and ask about student pass rates",
    who: ["you"],
    met: () => !isStudent(),
    fixed: true,
    unmet: "Kelowna does not accept post-secondary students for this program. Students can instead ask for the discounted student rate on passes, by showing a valid student ID plus proof of full-time enrolment with your name on it.",
  },
  childcare: { met: () => has(answers.situation, "childcare"), fixed: true, unmet: "This support is for a child attending or seeking child care." },
  working: { met: () => isWorking(), fixed: true, unmet: "This is for people with employment income." },
  lookingOrTraining: {
    met: () => isWorking() || isLooking() || isStudent(),
    fixed: false,
    unmet: "You should be working, looking for work, or in training.",
  },
  unableToWork: { met: () => isUnableToWork(), fixed: true, unmet: "This is for people a disability regularly stops from working." },
  employmentActive: { met: isEmploymentActive, fixed: true, unmet: "This is for someone working or looking for work." },
  cppContrib: {
    // Current work status does not establish the official contribution history.
    met: () => false,
    fixed: false,
    unmet: "Check your CPP Statement of Contributions for the required contribution history.",
  },
  cppDisabilityContributorLink: {
    short: "Check the parent gets a CPP disability benefit, and the child's age and school",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This is paid because of a parent's disability rather than the child's: a parent or guardian must be receiving a CPP disability benefit or a post-retirement disability benefit, and the child must be under 18, or 18 to 25 and attending a recognized school or university.",
    action: { text: "Check CPP children's benefit eligibility", url: "https://www.canada.ca/en/services/benefits/publicpensions/cpp/cpp-childrens-benefit.html" },
  },
  cdbTaxFiling: {
    short: "Check tax residency and tax returns for you and your partner",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be a Canadian resident for income tax purposes, and you and your spouse or common-law partner must have filed your 2025 federal income tax return before payments can start.",
    action: { text: "Review Canada Disability Benefit eligibility", url: "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/eligibility.html" },
  },
  cdbStatus: {
    short: "Check CDB status routes and federal imprisonment exceptions",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be a Canadian citizen, a permanent resident, a protected person, a temporary resident who has lived in Canada throughout the previous 18 months, or registered or entitled to be registered under the Indian Act. If you are serving a sentence of 2 years or more in a federal penitentiary you are not eligible, except for the first and last month of that sentence.",
    action: { text: "Review Canada Disability Benefit eligibility", url: "https://www.canada.ca/en/services/benefits/disability/canada-disability-benefit/eligibility.html" },
  },
  ccbEligibility: {
    short: "Check Canada Child Benefit rules and yearly tax filing",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The Child Disability Benefit is paid together with the Canada Child Benefit, so you must already be eligible for the CCB — living with the child, being primarily responsible for their care and upbringing, and a resident of Canada for tax purposes — and you must file your taxes every year.",
    action: { text: "Check Canada Child Benefit eligibility", url: "https://www.canada.ca/en/revenue-agency/services/child-family-benefits/canada-child-benefit.html" },
  },
  rdspOpening: {
    short: "Check SIN and residency rules for opening an RDSP and contributing",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "To open a plan the beneficiary needs a valid social insurance number and must be a resident of Canada when the plan is opened and when each contribution is made.",
    action: { text: "Review RDSP eligibility", url: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-disability-savings-plan-rdsp/eligibility-contributions.html" },
  },
  rdspContributionWindow: {
    short: "Check the age deadline for adding money to an RDSP",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Contributions are permitted until the end of the year in which the beneficiary turns 59. There is no annual contribution limit, but the lifetime contribution limit for a beneficiary is \$200,000.",
    action: { text: "Review RDSP contribution limits", url: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/registered-disability-savings-plan-rdsp/rdsp-limits-transfers-rollovers.html" },
  },
  cwbEligibility: {
    short: "Check CWB residence, family, income rules and exclusions",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must be a resident of Canada throughout the year, be 19 or older on December 31 or live with your spouse, common-law partner or child, and have net income below the level set for your province or territory. You are not eligible if you were enrolled as a full-time student for more than 13 weeks in the year unless you have an eligible dependant on December 31, if you were confined to a prison or similar institution for at least 90 days during the year, or if you do not have to pay tax in Canada because you are an officer or servant of another country, such as a diplomat, or a family member or employee of that person.",
    action: { text: "Check CWB eligibility", url: "https://www.canada.ca/en/revenue-agency/services/tax/individuals/topics/about-your-tax-return/tax-return/completing-a-tax-return/deductions-credits-expenses/line-45300-canada-workers-benefit-cwb/who-is-eligible.html" },
  },
  csgNeedAndProgram: {
    short: "Check need, school and disability records; some provinces run their own aid",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must have an assessed financial need, be enrolled in a qualified program at a designated school, have a disability recognized by the Canada Student Financial Assistance Program, and include documentation of your disability with your application. The Northwest Territories, Nunavut and Quebec run their own student aid programs; if you live there, apply through that program instead.",
    action: { text: "Review the grant's eligibility", url: "https://www.canada.ca/en/employment-social-development/services/education/grants/disabilities.html" },
  },
  csgServicesEquipment: {
    short: "Ask a qualified person to confirm school support needs and costs",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "You must also send written confirmation from a qualified person — a rehabilitation caseworker, an official from a centre for students with disabilities, a guidance counsellor, or your school's financial aid administrator — that you need the education-related services or equipment, plus a document confirming their cost.",
    action: { text: "Review the services and equipment grant", url: "https://www.canada.ca/en/services/benefits/education/student-aid/grants-loans/disabilities-service-equipment.html" },
  },
  abGrantStudyAidEligibility: {
    short: "Check Alberta student aid rules, course load and assessed need",
    who: ["you", "program"],
    // Course-load percentage, Alberta funding eligibility, and Alberta's
    // calculated-need result are not collected by the questionnaire.
    met: () => false,
    fixed: false,
    unmet: "Confirm Alberta student-funding eligibility, a full-time course load of at least 60% (or a documented reduced load of at least 40%), and at least $1 of Alberta calculated need.",
    action: { text: "Review Alberta grant eligibility", url: "https://studentaid.alberta.ca/policy/student-aid-policy-manual/eligibility-for-student-loans-and-grants/alberta-student-grants/" },
  },
  abGrantCurrentCostRequest: {
    short: "Check approved cost records and what is left after federal funding",
    who: ["you", "program"],
    // A disability document does not establish a current approved Schedule 4
    // request, current costs, or a gap after the federal grant is allocated first.
    met: () => false,
    fixed: false,
    unmet: "For this financial-assistance application, confirm an approved Schedule 4 lists current disability-related service or equipment costs with quotes or estimates, and that approved costs remain after federal funding is allocated first.",
    action: { text: "Review Schedule 4 and cost rules", url: "https://studentaid.alberta.ca/policy/student-aid-policy-manual/eligibility-for-student-loans-and-grants/alberta-student-grants/" },
  },
  disabilityDoc: {
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Have a qualified professional verify the disability or functional limitation first.",
  },
  dresResidencyAndStatus: {
    short: "Check Alberta residency and your right to work or train in Canada",
    who: ["you"],
    // The questionnaire's citizen/PR answer cannot rule out a Convention Refugee,
    // and it does not establish current Alberta residency or legal work status.
    met: () => false,
    fixed: false,
    unmet: "Confirm that you reside in Alberta, are legally entitled to work or train in Canada, and are a Canadian citizen, permanent resident, or Convention Refugee.",
    action: { text: "Review DRES eligibility", url: DRES_URL },
  },
  dresDisabilityBarrier: {
    short: "Check records of how your disability affects school or work",
    who: ["you"],
    // A general documentation answer does not establish DRES's duration and
    // barrier tests. Keep both unresolved even when unsupported fields appear.
    met: () => false,
    fixed: false,
    unmet: "Confirm that your documented disability is permanent or long-term and creates a barrier to education, training, or employment.",
    action: { text: "Review DRES disability criteria", url: DRES_URL },
  },
  dresEmploymentRoute: {
    short: "Check DRES employment and accommodation routes and exclusions",
    who: ["you", "program"],
    // Work/training answers do not establish employment-destined status, the
    // requested accommodation, or whether an institutional exclusion applies.
    met: () => false,
    fixed: false,
    unmet: "Confirm that you are employed or employment destined and that the request is for a DRES-funded accommodation. Education or training supports are not available while attending Alberta Education-funded K–12 or a publicly funded Alberta post-secondary institution; contact the school or institution for disability accommodations. DRES does not fund employment services, for example job matching, employment or skills training, or wage subsidies.",
    action: { text: "Review DRES routes and exclusions", url: DRES_URL },
  },
  pddEligibility: {
    met: () => false,
    fixed: false,
    unmet: "Confirm PDD's citizenship and assessed intellectual/adaptive-function criteria.",
  },
  abServiceDogQualified: {
    short: "Check your service dog's training and records against the accepted routes",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "Your service dog must already be qualified — assessed by one of Alberta's approved service dog providers, graduated from an Assistance Dogs International accredited program, or qualified by an organization contracted by a provincial or territorial government in Canada to an equivalent standard.",
  },
  abCapccContinuingCareHome: {
    short: "Check whether you live in a type A or B care home and can share your goals",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This is for people living in a type A or type B continuing care home in Alberta who can take part in setting their own goals and communicate their preferences. The questionnaire does not ask where you live.",
  },
  abSpecialNeedsHousingPlacement: {
    short: "Ask your local housing provider about its rules and waiting list",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Income limits are set community by community, and you apply to a local housing provider rather than to the province, so that provider confirms eligibility. Each housing operator may keep a waitlist when there are no current vacancies.",
  },
  abSpecialNeedsHousingStatus: {
    short: "Check your status against the listed routes",
    who: ["you"],
    met: () => answers.citizenPR === true,
    fixed: false,
    unmet: "You must be a Canadian citizen or permanent resident, a refugee sponsored by the Government of Canada, or a privately sponsored refugee whose sponsorship has broken down. Evacuees from Ukraine with a Canada-Ukraine Authorization for Emergency Travel are eligible to apply. Some housing providers may have additional eligibility criteria.",
  },
  fscdEligibility: {
    met: () => false,
    fixed: false,
    unmet: "Confirm guardianship, the child's status, and medical documentation of disability or an awaiting-diagnosis assessment.",
  },
  aishMedical: {
    short: "Ask about AISH's disability review and your doctor's report",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet: "AISH decides whether you have a severe disability that permanently prevents employment. A doctor must complete the medical report, and AISH reviews the treatments, therapies, rehabilitation and training that might improve your condition.",
    action: { text: "Review AISH eligibility", url: "https://www.alberta.ca/aish-eligibility" },
  },
  aishFinancial: {
    short: "Check income, assets and other benefits you may need to apply for",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "AISH counts your income and your spouse or partner's income, and your combined non-exempt assets must stay at or under $100,000. You must also apply for other income you may qualify for, such as CPP-D, the Canada Disability Benefit, EI or WCB.",
    action: { text: "Review AISH eligibility", url: "https://www.alberta.ca/aish-eligibility" },
  },
  surreyLeisureRoute: {
    short: "Check which Surrey Leisure Access route applies",
    who: ["you"],
    // The wizard's PWD answer can mean designation alone, not current receipt.
    // No existing answer establishes any of the City's listed routes.
    met: () => false,
    fixed: false,
    unmet: "Surrey says you may qualify through income tax documents against its family size and income table, Ministry of Social Development client status, the Disability Tax Credit with lower net income, Guaranteed Income Supplement for seniors, qualifying legal care or SAJE support, or a refugee referral through an approved agency. Check which route applies.",
  },
  aishAge: {
    short: "Check your age and Old Age Security eligibility",
    who: ["you"],
    met: () => isAdultAge(),
    fixed: () => isUnder18() && !ageIn("16to17"),
    unmet: () => ageIn("16to17") ? APPLY_BEFORE_18 : "AISH is for adults aged 18 and older who are not eligible to receive an Old Age Security pension. If you are 65 or older, check whether you are eligible to receive an Old Age Security pension.",
  },
  adapAge: {
    short: "Check your age and Old Age Security eligibility",
    who: ["you"],
    met: () => isAdultAge(),
    fixed: () => isUnder18() && !ageIn("16to17"),
    unmet: () => ageIn("16to17") ? APPLY_BEFORE_18 : "ADAP is for adults aged eighteen and older who are not eligible to receive an Old Age Security pension. If you are sixty-five or older, check whether you are eligible to receive an Old Age Security pension.",
  },
  adapMedical: {
    short: "Check Alberta's disability review for AISH and ADAP",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Alberta decides whether your severe disability significantly impedes employment, continuously or episodically. For ADAP it must be determined to significantly restrict but not prevent you from being employed. One application assesses both AISH and ADAP.",
    action: { text: "Review ADAP eligibility", url: "https://www.alberta.ca/adap-eligibility" },
  },
  adapFinancial: {
    short: "Check ADAP income reviews, assets and other possible benefits",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "ADAP reviews your income monthly and your non-exempt assets must stay at or under $100,000. You must also apply for other income you may qualify for, such as CPP-D, the Canada Disability Benefit, EI or WCB.",
    action: { text: "Review ADAP eligibility", url: "https://www.alberta.ca/adap-eligibility" },
  },
  ahcipRegistered: {
    met: () => false,
    fixed: false,
    unmet: "Confirm you are registered for the Alberta Health Care Insurance Plan (AHCIP) and hold a valid card.",
    action: { text: "Check AHCIP registration", url: "https://www.alberta.ca/ahcip-how-to-apply" },
  },
  aadlAssessment: {
    short: "Ask an authorized health professional about assessment and AADL benefits",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "An authorized health professional must assess you, and the item must be an AADL benefit bought from an AADL-approved vendor. AADL defines long-term and chronic as 6 months or longer.",
    action: { text: "Review AADL eligibility", url: "https://www.alberta.ca/aadl-eligibility-and-application-for-benefits" },
  },
  aadlOtherPayer: {
    short: "Check comparable benefits you may receive and the NIHB fallback",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You may not be eligible for AADL if you are eligible to receive comparable benefits from another source: Veterans Affairs (for a medical condition from active duty), Workers' Compensation Board, Non-Insured Health Benefits (NIHB) or a private insurance plan. If a benefit is not available through NIHB and you are eligible for AADL, AADL benefits can be accessed.",
  },
  homeAccessNeed: {
    met: () => hasFunctionalNeed("homeAccess"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "This is for someone who needs disability-related changes to the home for access or safety.",
  },
  rampMobilityRoute: {
    short: "Check RAMP's routes for mobility aids or listed conditions",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "RAMP may be for an Albertan of any age who uses a wheelchair, a senior (65+) who uses a 4-wheel walker on an ongoing basis, or someone living with a progressive neuro-degenerative disease including multiple sclerosis, muscular dystrophy, ALS, COPD, Parkinson's disease, Alzheimer's disease, spina bifida, a spinal cord injury, or non-recovering stroke.",
    action: { text: "Review RAMP eligibility", url: "https://www.alberta.ca/residential-access-modification-program" },
  },
  rampIncomeAndResidency: {
    short: "Check RAMP's family income and Alberta residency rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Maximum family income runs from \$36,900 for a single adult to \$94,500 for a couple with five children, with \$7,131 added when a child permanently uses a wheelchair. You must also have lived in Alberta for 90 continuous days.",
    action: { text: "Check the RAMP income table", url: "https://www.alberta.ca/residential-access-modification-program" },
  },
  adultHealthIncome: {
    short: "Check your family size against Alberta's current income table",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Alberta sets a maximum income by family size — $16,580 for a single adult and $23,212 for a couple with no children, rising with each child. Check your family size against the current table.",
    action: { text: "Check the income table", url: "https://www.alberta.ca/alberta-adult-health-benefit" },
  },
  adultHealthGateway: {
    short: "Check the health benefit routes and other coverage exclusions",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Confirm pregnancy, high ongoing prescription drug needs, or the qualifying AISH/Income Support transition route. You cannot already be receiving Income Support, AISH, the Child and Youth Support Program, Non-Insured Health Benefits or another federal First Nations or Inuit program, or the Alberta Seniors Benefit.",
  },
  abPlacardMobility: {
    short: "Check the parking permit rules for walking or vision limits",
    who: ["you"],
    met: () => hasDisability("physical") && answers.canWalkFar === false,
    fixed: () =>
      !hasDisability("physical") &&
      !hasDisability("vision"),
    unmet: "Confirm inability to walk 50 metres or vision loss that substantially limits safe, independent navigation in parking areas.",
    action: {
      text: "Review Alberta's parking placard criteria",
      url: "https://www.alberta.ca/get-parking-placard-people-disabilities",
    },
  },
  autismDiagnosis: {
    short: "Check whether the autism diagnosis meets B.C. standards",
    who: ["you", "professional"],
    met: () => answers.autismDiagnosis === "yes",
    fixed: false,
    unmet: "BC Autism Funding requires an autism diagnosis that meets B.C. standards.",
  },
  autismSelected: { met: () => hasDisability("autism"), fixed: true, unmet: "This funding is specifically for an autistic child or youth." },
  palliativeCandidateCondition: {
    met: () => hasDisability("chronic") || hasDisability("other"),
    fixed: true,
    unmet: "This is for someone who has reached the end stage of a life-threatening disease or illness.",
  },
  psychiatricMedicationCandidate: {
    met: () => hasDisability("mental") || hasDisability("other"),
    fixed: true,
    unmet: "This plan covers psychiatric medications specifically.",
  },
  planGClinicalAndFinancialNeed: {
    short: "Your prescriber confirms health need with a care team; check the income test",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "You need both clinical and financial need: your prescriber confirms the clinical side with your local mental health and substance use team, and the financial test is an annual income lower than $42,000.",
  },
  planPRegistration: {
    short: "Ask a doctor or nurse practitioner to send the registration form",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "A physician or nurse practitioner registers the patient with PharmaCare — there is no form for the patient or family to submit. Ask the doctor or nurse practitioner to send the BC Palliative Care Benefits registration form.",
  },
  bcMsp: {
    short: "Check your Medical Services Plan enrolment",
    who: ["you"],
    met: () => answers.msp === "yes",
    fixed: () => answers.msp === "no",
    unmet: "Confirm B.C. Medical Services Plan enrolment first.",
    action: { text: "Check or apply for MSP", url: "https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/eligibility-and-enrolment" },
  },
  bcSupplementaryBenefitsEligibility: {
    short: "Check the income and other eligibility routes",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You may be eligible in several ways: your adjusted net income last year was less than $42,000, or you are an Income Assistance recipient, a Convention refugee, an inmate of a B.C. Correctional Facility, enroled with MSP through the At Home Program, a long term care resident receiving the GIS, enroled with MSP as a Mental Health Client, or a First Nations individual with valid B.C. Medical Plan coverage through FNHA. You live in B.C., have lived in Canada as a citizen or permanent resident for at least the last 12 months before applying, and are not exempt from paying income tax under another act.",
    action: { text: "Apply for Supplementary Benefits", url: "https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/benefits/services-covered-by-msp/supplementary-benefits" },
  },
  firstNationsStatus: {
    short: "Ask FNHA Health Benefits about status and B.C. residency rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "This program is for First Nations people with Indian status living in B.C. The questionnaire does not ask about status, so check directly with FNHA Health Benefits.",
    action: { text: "Check FNHA Health Benefits eligibility", url: "https://www.fnha.ca/benefits/eligibility" },
  },
  // Benefit-specific alternatives: do not narrow other users of the shared gates.
  bcMedTransportRoute: {
    short: "Check which medical transportation eligibility route may apply",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You may be eligible if you receive disability assistance; income assistance in the PPMB category; income assistance while residing in a special care facility; or Medical Services Only. Other routes are Transitional Health Services after income assistance in PPMB or while residing in a special care facility; a person or child approved as facing a life-threatening health need with a direct and immediate life-threatening need for medical transportation; or a child in a family receiving income assistance, disability assistance, hardship assistance, MSO or Transitional Health Services.",
  },
  bcMedTransportNeed: {
    short: "Check extraordinary travel costs for essential medical treatment",
    who: ["you", "professional", "program"],
    met: () => hasFunctionalNeed("medicalTravel"),
    fixed: false,
    unmet: "You do not have resources available to cover your medical transportation costs. You must have extraordinary medical transportation costs for essential medical treatment. This includes daily appointments or a need to travel out of town. If local treatment is not available within a reasonable timeframe or due to extenuating circumstances, provide verification that you require essential medical treatment outside your community with a medical practitioner, nurse practitioner, specialist and/or at a hospital.",
  },
  bcStcAgeOrFamily: {
    short: "Check the age, spouse or common-law partner, or parent route",
    who: ["you"],
    met: () => ageIn("19to59", "60to64", "65plus"),
    fixed: false,
    unmet: "For the tax year, you were nineteen or older, had a spouse or common-law partner, or were a parent.",
  },
  burnabyFairPlayRoute: {
    short: "Check which FAIR Play application route may apply",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must meet one FAIR Play route: federal or provincial government income assistance; combined family income within the FAIR Play income scale; applying for a child with a disability while currently receiving the Child Disability Benefit (this application is only for your child); government or privately sponsored refugee status or current Canadian Ukraine Emergency Travel Authorization (CUAET); or an approved agency referral. The agency-referral route uses a FAIR Play Agency Referral Form submitted by your approved referral agency worker, not a household application.",
  },
  bcAtHomeMedicalRoute: {
    short: "Check assessed daily-living, direct nursing or palliative eligibility",
    who: ["you", "professional", "program"],
    // Self-reported dependence is not the program's eligibility assessment.
    met: () => false,
    fixed: false,
    unmet: "Medical-benefit routes are alternatives: assessed dependence in at least three of eating, dressing, toileting and washing; eligibility for Nursing Support Services direct nursing care, without an eligibility assessment; or a palliative condition with life expectancy of up to six months as indicated by a physician or nurse practitioner, without an eligibility assessment. The questionnaire cannot establish the assessment, nursing eligibility or palliative certification.",
  },
  bcPwdStatus: {
    short: "Check your B.C. PWD designation or disability assistance status",
    who: ["you"],
    met: () => answers.bcAssistance === "pwd",
    fixed: false,
    unmet: "This requires B.C. PWD designation or disability assistance first.",
    action: { text: "Start through My Self Serve", url: "https://myselfserve.gov.bc.ca/" },
  },
  bcAssistanceStatus: {
    short: "Check the guide for accepted B.C. assistance or status categories",
    who: ["you"],
    met: () => ["pwd", "other"].includes(answers.bcAssistance),
    fixed: () => answers.bcAssistance === "none",
    unmet: "This requires a qualifying B.C. assistance, care, or protected-status category; check the guide first.",
  },
  bcBusPassStatus: {
    short: "Check the bus pass routes for disability assistance or senior status",
    who: ["you"],
    met: () => answers.bcAssistance === "pwd",
    fixed: false,
    unmet: () => isSeniorAge()
      ? "You must get the Guaranteed Income Supplement (GIS), or be 65 or older and miss it only because of residency rules."
      : "This requires B.C. disability assistance/PWD status or one of the listed low-income senior categories.",
  },
  bcPwdMedical: {
    short: "Ask about the ministry review and the health reports it needs",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet: "The ministry decides whether your impairment is severe and likely to continue for at least two years. A medical practitioner or nurse practitioner completes the medical report, and a medical practitioner, nurse practitioner or other prescribed professional completes the assessor report.",
    action: { text: "Review the PWD designation criteria", url: "https://www2.gov.bc.ca/gov/content/family-social-supports/services-for-people-with-disabilities/disability-assistance" },
  },
  bcPwdDesignationFinancial: {
    short: "Check the usual PWD application path and routes that may skip it",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "The standard designation application is generally reached through a financial eligibility screen for assistance. An existing designation is not automatically lost if you later become financially ineligible, and prescribed-class routes — including CPP disability benefits, the At Home Program, Community Living BC support services and PharmaCare palliative care benefits — can lead to designation without the standard application.",
    action: { text: "Review the PWD designation criteria", url: "https://www2.gov.bc.ca/gov/content/family-social-supports/services-for-people-with-disabilities/disability-assistance" },
  },
  bcDisabilityAssistanceFinancial: {
    short: "Ask the ministry about its family income and asset test",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Disability assistance depends on the ministry's own family-unit income and asset test. Exempt asset limits are \$100,000 for a single person, couple or family where one person has the PWD designation, and \$200,000 for a couple where both adults have the designation.",
    action: { text: "Review disability assistance eligibility", url: "https://www2.gov.bc.ca/gov/content/family-social-supports/services-for-people-with-disabilities/disability-assistance" },
  },
  bcDisabilitySupplement: {
    short: "Check family income limits and yearly tax filing",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Payments begin in July 2027. The CRA will use your 2026 tax return to check your family income, so file on time. For one eligible child, the supplement stops at a family income of about $200,000.",
    action: { text: "Read how the supplement works", url: "https://www2.gov.bc.ca/gov/content/health/managing-your-health/child-behaviour-development/support-needs/financial-supports/disability-supplement" },
  },
  bcCydbIntake: {
    met: () => false,
    fixed: false,
    unmet: "Support is available now: new families apply through the existing pathways — Autism Funding or the At Home Program. Autism Funding is open until further notice. Children and youth in those programs will move to the Disability Benefit if they are eligible. BC plans to take direct applications after April 1, 2027.",
    action: { text: "Read the transition guidance", url: "https://www2.gov.bc.ca/gov/content/health/managing-your-health/child-behaviour-development/support-needs/financial-supports/disability-benefit" },
  },
  bcFuelTaxRoute: {
    short: "Check which disability proof the fuel tax refund program accepts",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet: "You must be 16 or older. You may qualify through B.C. Disability Assistance Certification, a BCANDS, Veterans' Affairs or CNIB letter, or medical certification of a listed condition, such as a permanent mental disability. See the full list in the guide's eligibility section.",
    action: { text: "Review the fuel tax refund routes", url: "https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/motor-fuel-carbon-tax/refund-disabilities" },
  },
  bcFuelTaxRegistered: {
    short: "Check your fuel tax refund registration approval before claiming",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "This discount requires an approved registration in the Fuel Tax Refund Program for Persons with Disabilities. You can claim only after your registration is confirmed.",
    action: { text: "Register for the fuel tax refund program", url: "https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/motor-fuel-carbon-tax/refund-disabilities" },
  },
  bcDefermentProperty: {
    short: "Check residency, home ownership, equity and unpaid property bills",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must have lived in B.C. for at least one year, be the registered owner of the property as your principal residence, keep at least 25% equity in it, and have paid all previous years' property taxes, utility fees, penalties and interest.",
    action: { text: "Review deferment eligibility", url: "https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/property-tax-deferment-program/eligibility" },
  },
  hatcEligibleDwelling: {
    short: "Check ownership and ordinary or expected residence in the Canadian home",
    who: ["you"],
    met: () => hasCircumstance("homeowner"),
    fixed: false,
    unmet: "The home must be in Canada and owned (jointly or otherwise) by the person the renovation is for or by the family member claiming for them. It must be ordinarily lived in (or expected to be ordinarily lived in) during the year by the qualifying person if they own it, or by both the owner and the qualifying person if the family member owns it. In that family-owner route, the qualifying person must not, throughout the year, own and ordinarily inhabit another housing unit in Canada. Co-op shares can count.",
  },
  hatcQualifyingPerson: {
    short: "Check DTC eligibility during the year or senior status at year end",
    who: ["you"],
    met: () => answers.dtc === "yes" || isSeniorAge(),
    fixed: false,
    unmet: "The renovation must be for a qualifying individual: someone eligible for the Disability Tax Credit at any time in the year, or aged 65 or older at the end of the year. A spouse, common-law partner or certain other relatives can make the claim for them.",
    action: { text: "Start the DTC (T2201)", url: DTC_URL },
  },
  hatcQualifyingRenovationSpend: {
    short: "Check the renovation is done and paid for, and keep the receipts",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This credit is non-refundable: it reduces the tax you owe based on eligible expenses (up to $20,000 a year), so it applies only once a qualifying renovation has actually been done and paid for in the tax year. Keep your invoices and receipts.",
  },
  richmondFinancialHardship: {
    short: "Check listed assistance or, without it, income and other financial limits",
    who: ["you", "program"],
    met: () => answers.income === "low",
    fixed: false,
    unmet: "You must be in financial hardship in one of two ways: you receive one of the government assistance programs the City lists (for example Disability Assistance, Income Assistance, the Guaranteed Income Supplement or the Canada Disability Benefit), or you do not receive them but meet the City's family net income and other financial limits.",
  },
  bcHomeRenoSpend: {
    short: "Check the renovation expenses qualify, and keep the receipts",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This credit pays back part of what you spend, so it applies only once the qualifying renovation has actually been done. An eligible expense is deemed to have been paid on the earlier of the date it was paid or the date it becomes payable. Keep your invoices and receipts.",
  },
  qualifyingRenovationSpend: {
    short: "Check the renovation is done and paid for, and keep the receipts",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This credit pays back part of what you spend, so it applies only once the qualifying renovation has actually been done and paid for. Keep your invoices and receipts.",
  },
  mhrtcSecondaryUnit: {
    short: "Check the separate-unit rules and who the renovation is for",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This credit is only for creating a self-contained secondary unit with its own private entrance, kitchen, bathroom and sleeping area, so that a senior or an adult eligible for the Disability Tax Credit can live with a relative. Only one such renovation can ever be claimed for that person.",
  },
  excisePermanentMobilityCertified: {
    short: "Ask a medical practitioner about certifying your mobility limits",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "A qualified medical practitioner must certify that you have a permanent mobility impairment and cannot safely use public transportation.",
  },
  cdcpRequirements: {
    short: "Check dental coverage, tax returns, family income and residency",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must meet all four CDCP requirements: you have no access to private dental insurance or coverage, you and your spouse or partner have filed your Canadian tax returns, your adjusted family net income is under $90,000, and you are a Canadian resident.",
  },
  disabilityMedicalExpensesPaid: {
    short: "Check paid medical costs and receipts for your tax return",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This is claimed on your tax return for money you have already spent, so it applies once you have paid the expenses and have the receipts.",
  },
  caregiverSupportClaim: {
    short: "Check who gives support and who claims it on their tax return",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This is claimed by the person providing support, on their own tax return, for a spouse, partner or dependant with a mental or physical impairment.",
  },
  bcHomeOwnerGrantDisabilityRoute: {
    short: "Check the disability assistance or spending route and any Form B requirement",
    who: ["you", "professional", "program"],
    met: () => false,
    fixed: false,
    unmet: "One of two routes applies. A: the ministry designates you a person with disabilities and you get disability or hardship assistance, or a supplement. B: you, your spouse or a relative living with you has a disability, with qualifying care costs or home changes. Route B needs Form B (FIN 74).",
    action: { text: "Check the grant criteria", url: "https://www2.gov.bc.ca/gov/content/taxes/property-taxes/annual-property-tax/home-owner-grant/person-with-disabilities" },
  },
  rahaEligibility: {
    short: "Check income and asset limits; wait for written approval before work starts",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You or someone in your household must have a permanent disability or loss of physical ability, and the household must be within BC Housing income and asset limits. Adaptations finished before BC Housing gives written approval are not eligible.",
    action: { text: "Check BC RAHA eligibility", url: "https://www.bchousing.org/housing-assistance/BC-RAHA" },
  },
  bcHealthyKidsIncome: {
    short: "Check income rules and apply for MSP supplementary benefits first",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Your family must be eligible for MSP supplementary benefits, which means an adjusted net income of $42,000 or less. Apply to Health Insurance BC for supplementary benefits first.",
    action: { text: "Apply for MSP supplementary benefits", url: "https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/benefits/premium-assistance" },
  },
  bcWorkBcRoute: {
    short: "Check which WorkBC route fits your work or school situation",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "WorkBC serves people who are unemployed or underemployed. People with disabilities who are employed also qualify if they are at significant risk of losing a job, or work more than 20 hours a week and are seeking more hours. Final-year high-school and post-secondary students with disabilities qualify too. Confirm which route applies to you.",
    action: { text: "Check WorkBC eligibility", url: "https://www.workbc.ca/discover-employment-services/workbc-centres/employment-services/employment-services-eligibility" },
  },
  kelownaStatus: {
    // A "no" to citizen/PR may still be a refugee or recent immigrant, so this never refuses.
    short: "Check Kelowna's immigration status rules",
    who: ["you"],
    met: () => answers.citizenPR === true,
    fixed: false,
    unmet: "Temporary visitors and business class, investor or entrepreneur immigrants cannot use this Kelowna program.",
    action: { text: "Review Kelowna's eligibility", url: "https://www.kelowna.ca/city-services/financial-assistance/financial-assistance-program" },
  },
  kelownaIncome: {
    // Assistance and hardship are also routes, so an income that is not "low" never refuses.
    short: "Check Kelowna's three income routes",
    who: ["you", "program"],
    met: () => answers.income === "low",
    fixed: false,
    unmet: "You need one: income within the guideline, government or community assistance, or financial hardship.",
    action: { text: "Review Kelowna's eligibility", url: "https://www.kelowna.ca/city-services/financial-assistance/financial-assistance-program" },
  },
  coquitlamStatus: {
    short: "Check Coquitlam's residency and immigration status rules",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "Coquitlam serves Canadian citizens, permanent residents and refugees who have settled in Coquitlam. Temporary residents — including visitors and study or work permit holders — and business-class, investor or entrepreneur immigrants are not eligible.",
    action: { text: "Review Coquitlam's eligibility", url: "https://www.coquitlam.ca/499/Financial-Assistance-for-Recreation" },
  },
  coquitlamIncome: {
    short: "Check your household size against Coquitlam's income table",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Coquitlam verifies household income against the Low Income Cut-off for your household size, which ranges from \$27,478 for one person to \$72,715 for seven or more. Check your household size against the current table.",
    action: { text: "Review Coquitlam's eligibility", url: "https://www.coquitlam.ca/499/Financial-Assistance-for-Recreation" },
  },
  archIncomeOrAssistance: {
    short: "Check Kamloops' assistance, income or pension routes",
    who: ["you"],
    // ARCH accepts any ONE of three official routes. The questionnaire can
    // suggest none of them: the income band is far below the City's
    // household-size Low Income Guidelines, and an assistance status is not the
    // same as currently receiving MSDPR Income Assistance. Never deny on income
    // alone.
    met: () => false,
    fixed: false,
    unmet: "Kamloops accepts any one of three routes: you receive Income Assistance from the Ministry of Social Development and Poverty Reduction, your annual income is below the Statistics Canada Low Income Guidelines listed on the application form, or you receive a Canadian pension or long-term disability payment below those guidelines.",
    action: { text: "Check ARCH eligibility", url: "https://www.kamloops.ca/recreation-culture/programs-activities/accessible-recreation/arch-program" },
  },
  notBcAssistance: {
    short: "Check whether Healthy Kids or ministry coverage is the right route",
    who: ["you"],
    met: () => answers.bcAssistance === "none",
    fixed: () => ["pwd", "other"].includes(answers.bcAssistance),
    unmet: "BC Healthy Kids is for eligible lower-income families not already receiving ministry assistance; those on assistance receive equivalent ministry coverage.",
  },

  /* disability-type driven */
  bcParkingMobility: {
    short: "Check that a mobility limitation applies",
    who: ["you"],
    met: () => hasDisability("physical") && answers.canWalkFar === false,
    fixed: false,
    unmet: "People with mobility limitations are entitled to a permit, for example people who use a wheelchair, crutches, a cane or other mobility aid, or whose health prevents them from walking very far.",
  },
  mobility: {
    // eligible if physical + can't walk 50m, OR vision loss affecting mobility
    met: () =>
      (hasDisability("physical") && answers.canWalkFar === false) ||
      hasDisability("vision"),
    fixed: true,
    unmet: "For a mobility limitation (can't walk ~50m) or vision loss.",
  },
  equipmentNeed: {
    met: () => hasFunctionalNeed("equipment"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "This is for someone who needs disability-related medical equipment or supplies.",
  },
  dailyLivingLimit: {
    short: "Check daily living limits and the help or supports you need",
    who: ["you"],
    met: () => hasFunctionalNeed("dailyLiving"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "PWD requires significant restrictions in daily living plus an assistive device, the significant help or supervision of another person, or the services of an assistance animal.",
  },
  // Never a refusal: some diagnoses are admitted directly, and the question is not asked at 18.
  childHighNeeds: {
    met: () => hasFunctionalNeed("childHighNeeds"),
    fixed: false,
    unmet: "For children with significant and complex support needs, or a diagnosis that qualifies directly.",
  },
  transitBarrier: {
    met: () => hasFunctionalNeed("transitBarrier"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "This is for someone who cannot use regular public transit without assistance for some or all trips.",
  },
  nutritionNeed: {
    met: () => hasFunctionalNeed("nutrition"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "This supplement requires a qualifying medical need for a special diet or nutritional products.",
  },
  medicalTravelNeed: {
    met: () => hasFunctionalNeed("medicalTravel"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "This is for essential medical travel that cannot be obtained in the home community.",
  },
  metroVancouver: { met: () => METRO_VANCOUVER_CITIES.includes(answers.city), fixed: true, unmet: "This TransLink program is for Metro Vancouver residents." },
  outsideMetroVancouver: {
    short: "Check whether to use B.C. Transit or TransLink for your area",
    who: ["you"], met: () => !!answers.city && !METRO_VANCOUVER_CITIES.includes(answers.city), fixed: true, unmet: "Use the TransLink program in Metro Vancouver; this listing is for B.C. Transit communities." },
  translinkHandyCard: { met: () => false, fixed: false, unmet: "Get a TransLink HandyCard first (TaxiSavers are sold to HandyCard members)." },
  bcTransitHandyDart: { met: () => false, fixed: false, unmet: "Register as a permanent handyDART customer and obtain a handyPASS first." },
  atHomeProgram: { met: () => false, fixed: false, unmet: "The child must first be enrolled in the At Home Program." },
  recentGraduate: { met: () => hasCircumstance("recentGraduate"), fixed: () => !circumstanceUnknown(),
    short: "Check your qualification and graduation date",
    who: ["you"],
    unmet: "Work-Able requires a recent graduate of a recognized post-secondary institution (two-year diploma, associate degree, bachelor's degree, master's degree or doctorate) with a graduation date within three years of the program start date." },
  vehicleOwner: { met: () => hasCircumstance("vehicleOwner"), fixed: () => !circumstanceUnknown(), unmet: "You must own, lease, or have an ownership interest in a qualifying vehicle." },
  homeowner: { met: () => hasCircumstance("homeowner"), fixed: () => answers.circumstances.length > 0 && !circumstanceUnknown(), unmet: "You or the eligible family member must own and live in the home and meet the program's other property rules." },
  mhrtcQualifyingIndividual: {
    short: "Check who the unit is for",
    who: ["you"],
    met: () => isSeniorAge() || (answers.dtc === "yes" && ageIn("18", "19to59", "60to64")),
    fixed: false,
    unmet: "The secondary unit must allow a senior or an adult who is eligible for the disability tax credit to live with a qualifying relative. Check whether the person the unit is for is one of these.",
  },
  homeRenoCandidate: {
    met: () => answers.dtc === "yes" || isSeniorAge(),
    fixed: true,
    unmet: "This credit requires DTC eligibility (any age), age 65+, or an eligible supporting family member living with the person.",
  },
  bcVehicleDisabilityRoute: {
    short: "Check which disability confirmation the registration page accepts",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "Confirm your disability with one of the routes the registration page lists: B.C. Disability Assistance Certification; a letter from BCANDS, Veterans' Affairs (100% disability pension) or CNIB; or medical certification of a listed permanent condition.",
    action: { text: "Review fuel-tax registration routes", url: "https://www2.gov.bc.ca/gov/content/taxes/sales-taxes/motor-fuel-carbon-tax/refund-disabilities" },
  },
  exciseMobilityImpairment: {
    short: "Check whether your mobility impairment is permanent and affects transit",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "This refund is for people with a permanent mobility impairment who cannot safely use public transportation.",
  },
  vehicleDisability: {
    met: () => hasDisability("physical") || hasDisability("vision") || hasFunctionalNeed("transitBarrier"),
    fixed: () => !functionalNeedUnknown(),
    unmet: "The vehicle programs require one of the listed mobility, vision, or public-transit disability criteria.",
  },
  // The Cognitive Disability Strategy page does not define the term, so the clear
  // cognitive categories qualify and "something else" stays open rather than refused.
  skCognitiveDisability: {
    met: () => ["intellectual", "autism", "braininjury", "learning"].some(hasDisability),
    fixed: () => !hasDisability("other"),
    unmet: "This is for people with a cognitive disability and their families.",
  },
  intellectualDisability: { met: () => hasDisability("intellectual"), fixed: true, unmet: "This is for a child with an intellectual disability." },
  brainInjuryDisability: { met: () => hasDisability("braininjury"), fixed: true, unmet: "This is for adults with an acquired brain injury." },
  visionDisability: { met: () => hasDisability("vision"), fixed: true, unmet: "This program is for people who are blind or have low vision." },
  physicalDisability: { met: () => hasDisability("physical"), fixed: true, unmet: "This program is for people with a physical or mobility disability." },
  hearingDisability: { met: () => hasDisability("hearing"), fixed: true, unmet: "This grant is specifically for Deaf or hard-of-hearing students." },
  learningDisability: { met: () => hasDisability("learning"), fixed: true, unmet: "This bursary is specifically for a recommended learning-disability assessment." },
  // The bursary pays for the assessment, so no documentation is needed first
  // (official page, 2026-10-15 snapshot). What it asks for instead: StudentAid
  // BC eligibility, a designated public B.C. institution, and a recommendation.
  bcLdAssessmentReferral: {
    short: "Check that your school recommends an assessment",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need StudentAid BC eligibility, a designated public college or university, and its accessibility office's referral.",
    action: { text: "See the bursary page", url: "https://studentaidbc.ca/explore/grants-scholarships/learning-disability-assessment-bursary" },
  },
  bcClbcStream: {
    short: "Check which CLBC stream fits",
    who: ["you", "program"],
    met: () => false,
    fixed: () => !(hasDisability("intellectual") || hasDisability("autism")),
    unmet: "CLBC supports adults with a developmental disability (significantly impaired intellectual and adaptive functioning that started before age 18). Through the Personalized Supports Initiative it also supports adults without a developmental disability who have a diagnosis of FASD or Autism Spectrum Disorder and, in either case, need significant help with day-to-day tasks (significant limitation in adaptive functioning).",
  },
  bcWorkAbleSelfIdentify: {
    short: "Check that you self-identify as having a disability",
    who: ["you"],
    met: () => answers.disabilityVerified === "yes",
    fixed: false,
    unmet: "Work-Able asks you to self-identify as having a disability. It does not ask you to disclose your specific disability or diagnosis.",
  },
  developmental: {
    // PDD: a developmental disability that began before age 18
    met: () =>
      (hasDisability("intellectual") || hasDisability("autism")) &&
      answers.onsetBefore18 === true,
    fixed: true,
    unmet: "For an intellectual / developmental disability that began before age 18.",
  },

  calgary: { met: () => answers.city === "Calgary", fixed: true, unmet: "This is a City of Calgary program." },
  edmonton: { met: () => answers.city === "Edmonton", fixed: true, unmet: "This is a City of Edmonton program." },
  toronto: { met: () => answers.city === "Toronto", fixed: true, unmet: "This is a City of Toronto program." },
  ottawa: { met: () => answers.city === "Ottawa", fixed: true, unmet: "This is a City of Ottawa program." },
  mississauga: { met: () => answers.city === "Mississauga", fixed: true, unmet: "This is a City of Mississauga program." },
  brampton: { met: () => answers.city === "Brampton", fixed: true, unmet: "This is a City of Brampton program." },
  hamilton: { met: () => answers.city === "Hamilton", fixed: true, unmet: "This is a City of Hamilton program." },
  // Niagara Region members in ON_CITIES; other Niagara municipalities are not listed in the wizard.
  niagaraRegion: { met: () => ["St. Catharines", "Welland", "Niagara Falls"].includes(answers.city), fixed: true, unmet: "This is a Niagara Region program for Niagara residents." },
  kingston: { met: () => answers.city === "Kingston", fixed: true, unmet: "This is a City of Kingston program." },
  // Halton Region members in ON_CITIES.
  haltonRegion: { met: () => ["Burlington", "Oakville", "Milton", "Halton Hills"].includes(answers.city), fixed: true, unmet: "This is a Halton Region program for Halton residents." },
  windsor: { met: () => answers.city === "Windsor", fixed: true, unmet: "This is a City of Windsor program." },
  yorkRegion: {
    met: () => ["Aurora", "Markham", "Newmarket", "Richmond Hill", "Vaughan"].includes(answers.city),
    fixed: true,
    unmet: "This is a York Region program.",
  },
  waterlooRegion: {
    met: () => ["Cambridge", "Kitchener", "North Dumfries", "Waterloo", "Wellesley", "Wilmot", "Woolwich"].includes(answers.city),
    fixed: true,
    unmet: "This is a Region of Waterloo program.",
  },
  waterlooUrban: {
    met: () => ["Cambridge", "Kitchener", "Waterloo"].includes(answers.city),
    fixed: true,
    unmet: "This part of the service covers Cambridge, Kitchener and Waterloo; townships have a separate specialized service.",
  },
  waterlooRenovatesEligibility: {
    short: "Ask the Region to check income, home value and home records",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "The Region must confirm:\n• Total gross income of all household members (including those with disabilities) at or below the family-size maximum, or Ontario Works or Ontario Disability Support Program financial support as the household's sole source of income.\n• The home's maximum $600,000 value and sole and principal residence with no other property ownership.\n• Up-to-date property taxes and mortgage payments, and full-value home insurance.",
    action: { text: "See funding and application details", url: "https://www.regionofwaterloo.ca/programs-and-services/employment-and-financial-supports/financial-support-for-renters-and-homeowners/funding-for-home-repairs/" },
  },
  waterlooHomemakingFinancial: {
    short: "Ask the Region about the low income or social support route",
    who: ["you", "program"],
    met: () => lowIncome(),
    fixed: false,
    unmet: "The Region lists financial criteria of low income or social support. Ask the Region which applies to you.",
  },
  windsorEssex: {
    short: "Check Windsor-Essex residency and local program eligibility",
    who: ["you", "program"],
    met: () => answers.city === "Windsor",
    fixed: true,
    unmet: "This is for Windsor-Essex residents. This tool can only place residents of the City of Windsor, and the program says eligibility may differ across municipalities.",
  },
  yorkRecreationFamilyRoute: {
    short: "Check which York Region subsidy route applies to your family",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "York Region lists routes such as receiving a rent subsidy, Ontario Works, ODSP or ACSD, or a child care fee subsidy with an annual income of $43,000 or less. Overnight camp also lists some housing communities. Families who meet one of the Region's listed routes may be eligible.",
  },
  yorkRecreationAge: {
    short: "Check the age range for the subsidy you want",
    who: ["you"],
    met: () => ageIn("6to11", "12to15", "16to17", "18"),
    fixed: false,
    unmet: "PLAY assists children ages four to 18 and single parents. Summer day camp is for ages four to 12, and youth overnight camp for ages 12 to 17.",
  },
  waterlooHomemakingNeed: {
    short: "Ask about the program's home help review and the records it needs",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "The program confirms that significant functional impairments affect your homemaking tasks, that you need help at home due to illness, recovery from injury, aging or disability, and that you meet its financial criteria. Full financial and health information is required when you reach the top of the waitlist.",
    action: { text: "Apply through Caredove", url: "https://www.regionofwaterloo.ca/programs-and-services/seniors-and-long-term-care/community-programs-for-older-adults/homemaking-support/" },
  },
  waterlooWasteSupportApproval: {
    short: "Ask the Region which waste support route you can apply for",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "Assisted collection is for a disability or physical limitation when nobody is available to help, and only for eligible households that receive municipal curbside waste collection; the medical exemption's bag tags go to approved applicants. Either way you apply to the Region first.",
    action: { text: "See both waste support programs", url: "https://www.regionofwaterloo.ca/programs-and-services/garbage-and-organics/garbage/curbside-waste-support/" },
  },
  yorkHomemakersNeed: {
    short: "Contact York Region to ask about health and financial need rules",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "York Region checks that you are temporarily or permanently ill or disabled and that you meet its financial need requirements. The thresholds are not published, so you need to contact York Region.",
    action: { text: "Call York Region to apply", url: "https://www.york.ca/support/financial-assistance/homemakers-services" },
  },
  visionDisability: {
    met: () => hasDisability("vision"),
    fixed: true,
    unmet: "This is for people who are blind or partially sighted.",
  },
  ottawaOdspReceipt: {
    short: "Check your Ottawa residency and ODSP and transit proof",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet:
      "You need to be an Ottawa resident receiving ODSP benefits. Proving it takes your 9-digit ODSP identification number from an ODSP document, plus either a Presto card number or a Para Transpo ID number.",
    action: { text: "See reduced fares", url: "https://www.octranspo.com/en/fares/reduced-fares/" },
  },
  paraTranspoRegistered: {
    met: () => false,
    fixed: false,
    unmet: "You need to be registered as a Para Transpo customer, and you will be asked for your Para Transpo registration number.",
    action: { text: "See reduced fares", url: "https://www.octranspo.com/en/fares/reduced-fares/" },
  },
  atpApproval: {
    short: "Ask about transit program approval and household tax records",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet: "You need to be approved for the Affordable Transit Program, which is based on household net income from line 23600 of each household member's tax return.",
  },
  mobilityplusRegistered: {
    short: "Check that you are a MobilityPLUS customer in the three cities",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You need to be registered with MobilityPLUS. MobilityPLUS customers who live and travel in Cambridge, Kitchener and Waterloo can buy taxi coupons. Customers on MobilityPLUS North Dumfries or Kiwanis Transit services are not eligible.",
  },
  waterlooMobilityPlusTransit: {
    short: "Check which MobilityPLUS eligibility type fits",
    who: ["you", "professional"],
    met: () => false,
    fixed: false,
    unmet: "MobilityPLUS eligibility may be unconditional (a disability prevents you from using conventional transit), conditional (environmental or physical barriers limit your ability to consistently use it) or temporary (a temporary disability prevents you from using it).",
  },
  cnibCustomer: {
    met: () => false,
    fixed: false,
    unmet: "You need to be a CNIB customer.",
  },
  supportPersonApproval: {
    met: () => false,
    fixed: false,
    unmet: "You need to apply to the Transit Support Person program.",
  },
  aCardProof: {
    met: () => false,
    fixed: false,
    unmet:
      "You need either a CNIB one-piece photo ID card or an Attorney-General of Ontario Guide Dog photo ID card.",
    action: { text: "See reduced fares", url: "https://www.octranspo.com/en/fares/reduced-fares/" },
  },
  londonMiddlesex: {
    short: "Check that your home is in London or Middlesex County",
    who: ["you"],
    met: () => answers.province === "ON" && answers.city === "London",
    // The wizard asks where you live in or near, not which county owns the address.
    fixed: () => answers.province !== "ON" || (ON_CITIES.includes(answers.city) &&
      !["Other / my town isn't listed", "Woodstock", "Stratford", "Sarnia", "Chatham-Kent"].includes(answers.city)),
    unmet: "Your main home must be in London or Middlesex County.",
  },
  londonRenovatesEligibility: {
    short: "Ask London to check income, assets, home value and residency",
    who: ["you", "program"],
    // Deliberately NOT the lowIncome gate: the ceiling is $95,000, which is moderate
    // rather than low, so a fixed low-income gate would refuse eligible households. The
    // test also covers liquid assets and property assessment value, which the wizard
    // never asks about, so it stays unresolved and the record reads "One step away".
    met: () => false,
    fixed: false,
    unmet:
      "London checks that your gross household income is at or below $95,000, your household liquid assets are at or below $30,000, and your home's property tax assessment value is at or below $320,000, and that it is your sole and principal residence in London or Middlesex County.",
    action: { text: "See how to apply", url: "https://london.ca/living-london/building-renovating/home-repair-accessibility-funding" },
  },
  p2pIncomeTest: {
    short: "Ask local transit or recreation staff for your family's income limit",
    who: ["you", "program"],
    met: () => false,
    fixed: false,
    unmet:
      "Eligibility depends on your household's combined income being at or below the Market Basket Measure threshold for its family size. The programme page does not list those thresholds and directs applicants to contact their local municipal transit or recreation department for them.",
  },
  // Municipalities with their own verified programs (researched 2026-07-15).
  reddeer: { met: () => answers.city === "Red Deer", fixed: true, unmet: "This is a City of Red Deer program." },
  lethbridge: { met: () => answers.city === "Lethbridge", fixed: true, unmet: "This is a City of Lethbridge program." },
  medicinehat: { met: () => answers.city === "Medicine Hat", fixed: true, unmet: "This is a City of Medicine Hat program." },
  grandeprairie: { met: () => answers.city === "Grande Prairie", fixed: true, unmet: "This is a City of Grande Prairie program." },
  stalbert: {
    short: "Check whether the City of St. Albert program is for your area",
    who: ["you"], met: () => answers.city === "St. Albert", fixed: true, unmet: "This is a City of St. Albert program." },
  strathcona: { met: () => ["Sherwood Park", "Ardrossan", "Strathcona County (rural)"].includes(answers.city), fixed: true, unmet: "This is a Strathcona County program." },
  airdrie: { met: () => answers.city === "Airdrie", fixed: true, unmet: "This is a City of Airdrie program." },
  woodbuffalo: { met: () => answers.city === "Fort McMurray", fixed: true, unmet: "This is a Wood Buffalo (Fort McMurray) program." },
  sprucegrovearea: { met: () => ["Spruce Grove", "Stony Plain"].includes(answers.city), fixed: true, unmet: "This is for eligible Spruce Grove-area residents." },
  leduc: { met: () => answers.city === "Leduc", fixed: true, unmet: "This is a City of Leduc program." },
  leducCnibFreeTransitArea: { met: () => ["Leduc","Nisku"].includes(answers.city), fixed: true, unmet: "This is a local program for the Leduc area." },
  cochrane: { met: () => answers.city === "Cochrane", fixed: true, unmet: "This is a Town of Cochrane program." },
  okotoksArea: {
    met: () => answers.province === "AB" && ["Okotoks", "Foothills County"].includes(answers.city),
    fixed: () => !!answers.city && answers.city !== "Other / my town isn't listed",
    unmet: "This program serves Okotoks and Foothills County, Alberta.",
  },
  okotoksResidency: {
    short: "Check that you live in the Town of Okotoks or Foothills County",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "You must live in the Town of Okotoks or Foothills County.",
  },
  canmore: { met: () => answers.city === "Canmore", fixed: true, unmet: "This is a Town of Canmore program." },
  // First Nations, Métis and Inuit applicants are exempt from the residency rule. We do
  // not ask about identity, so living elsewhere is a rule to check, never a refusal.
  // The City drops its residency rule for First Nations, Métis and Inuit applicants. We never ask
  // about identity, so people elsewhere in its two provinces see it as a thing to check.
  lloydminster: { met: () => answers.city === "Lloydminster", fixed: () => !["AB", "SK"].includes(answers.province),
    short: "Check the City of Lloydminster residency rule",
    who: ["you"],
    unmet: "This is a City of Lloydminster program. The residency requirement does not apply to First Nations, Metis, and/or Inuit applicants, who must still meet the income eligibility." },
  fortsask: { met: () => answers.city === "Fort Saskatchewan", fixed: true, unmet: "This is a City of Fort Saskatchewan program." },
  fortsaskIncomeRoute: {
    short: "Check your income route (approved program or income limit)",
    who: ["you"],
    met: () => false,
    fixed: false,
    unmet: "The applicant must be receiving funding from an approved Government program (such as AISH, CPPD, FSCD or Income Support), or have a combined household income at or under the Statistics Canada Low Income Thresholds listed on the City’s page. Proof of income verification is required.",
  },
  vancouver: { met: () => answers.city === "Vancouver", fixed: true, unmet: "This is a City of Vancouver program." },
  surrey: { met: () => answers.city === "Surrey", fixed: true, unmet: "This is a City of Surrey program." },
  morden: { met: () => answers.city === "Morden", fixed: true, unmet: "This is a local program for Morden residents." },
  halifaxArea: { met: () => ["Halifax","Dartmouth","Bedford","Cole Harbour","Eastern Passage","Hammonds Plains","Lower Sackville","Musquodoboit Harbour","Sheet Harbour"].includes(answers.city), fixed: true, unmet: "This is a local program for Halifax Regional Municipality." },
  montrAl: { met: () => answers.city === "Montr\u00e9al", fixed: true, unmet: "This is a local program for Montréal residents." },
  laval: { met: () => answers.city === "Laval", fixed: true, unmet: "This is a local program for Laval residents." },
  longueuilEtBrossardArea: { met: () => ["Longueuil", "Brossard"].includes(answers.city), fixed: true, unmet: "This is a local program for Longueuil et Brossard residents." },
  villeDeQuBec: { met: () => answers.city === "Ville de Qu\u00e9bec", fixed: true, unmet: "This is a local program for Ville de Québec residents." },
  gatineau: { met: () => answers.city === "Gatineau", fixed: true, unmet: "This is a local program for Gatineau residents." },
  sherbrooke: { met: () => answers.city === "Sherbrooke", fixed: true, unmet: "This is a local program for Sherbrooke residents." },
  troisRiviRes: { met: () => answers.city === "Trois-Rivi\u00e8res", fixed: true, unmet: "This is a local program for Trois-Rivières residents." },
  stJohnS: { met: () => answers.city === "St. John's", fixed: true, unmet: "This is a local program for residents of the capital city." },
  stJohnSArea: { met: () => ["St. John's", "Mount Pearl"].includes(answers.city), fixed: true, unmet: "This is a local program for residents of the capital city and Mount Pearl." },
  paradise: { met: () => answers.city === "Paradise", fixed: true, unmet: "This is a local program for Paradise residents." },
  cornerBrook: { met: () => answers.city === "Corner Brook", fixed: true, unmet: "This is a local program for Corner Brook residents." },
  bridgewater: { met: () => answers.city === "Bridgewater", fixed: true, unmet: "This is a local program for Bridgewater residents." },
  moncton: { met: () => answers.city === "Moncton", fixed: true, unmet: "This is a local program for Moncton residents." },
  dieppe: { met: () => answers.city === "Dieppe", fixed: true, unmet: "This is a local program for Dieppe residents." },
  fredericton: { met: () => answers.city === "Fredericton", fixed: true, unmet: "This is a local program for Fredericton residents." },
  beaumont: {
    short: "Check that you live in the City's service area",
    who: ["you"],
    met: () => answers.city === "Beaumont",
    // The City also takes people in the Leduc catchment area, with a letter.
    fixed: () => !!answers.city && !["Leduc", "Other / my town isn't listed"].includes(answers.city),
    unmet: "This program serves Beaumont and the Leduc catchment area.",
  },
  brooks: { met: () => ["Brooks", "County of Newell"].includes(answers.city), fixed: true, unmet: "This program serves Brooks and the County of Newell." },
  hinton: { met: () => answers.city === "Hinton", fixed: true, unmet: "This is a local program for Hinton residents." },
  innisfail: { met: () => answers.city === "Innisfail", fixed: true, unmet: "This is a local program for Innisfail residents." },
  coldLake: { met: () => answers.city === "Cold Lake", fixed: true, unmet: "This is a local program for Cold Lake residents." },
  peaceRiver: { met: () => answers.city === "Peace River", fixed: true, unmet: "This is a local program for Peace River residents." },
  ponoka: { met: () => answers.city === "Ponoka", fixed: true, unmet: "This is a local program for Ponoka residents." },
  slaveLake: { met: () => ["Slave Lake", "MD of Lesser Slave River"].includes(answers.city), fixed: true, unmet: "LEAP serves Slave Lake and the MD of Lesser Slave River." },
  olds: { met: () => answers.city === "Olds", fixed: true, unmet: "This is a local program for Olds residents." },
  oldsTrip: { met: () => answers.city === "Olds", fixed: true, unmet: "The Sunshine Bus is for trips within Olds, including trips by non-residents." },
  stAlbert: { met: () => answers.city === "St. Albert", fixed: true, unmet: "This is a local program for St. Albert residents." },
  parklandAccessibleTransportationArea: { met: () => ["Spruce Grove","Stony Plain","Parkland County"].includes(answers.city), fixed: true, unmet: "This is a local program for Spruce Grove, Stony Plain and Parkland County." },
  woodBuffaloSpecializedTransitArea: { met: () => ["Fort McMurray","Anzac","Janvier"].includes(answers.city), fixed: true, unmet: "This is a local program for Fort McMurray, Anzac and Janvier." },
  chilliwack: { met: () => answers.city === "Chilliwack", fixed: true, unmet: "This is a local program for Chilliwack residents." },
  greaterVictoriaLeisureAssistantPassArea: { met: () => ["Victoria","Esquimalt","Oak Bay","North Saanich","Saanich","Sooke","Colwood","Langford","View Royal","Central Saanich","Sidney","Metchosin","Highlands"].includes(answers.city), fixed: true, unmet: "This is a local program for Greater Victoria." },
  selkirk: { met: () => answers.city === "Selkirk", fixed: true, unmet: "This is a local program for Selkirk residents." },
  comox: { met: () => answers.city === "Comox", fixed: true, unmet: "This is a local program for Comox residents." },
  peelTranshelpArea: { met: () => ["Mississauga","Brampton","Caledon"].includes(answers.city), fixed: true, unmet: "This is a local program for Mississauga, Brampton and Caledon." },
  london: { met: () => answers.city === "London", fixed: true, unmet: "This is a local program for London residents." },
  yorkMorParatransitArea: { met: () => ["Markham","Vaughan","Richmond Hill","Newmarket","Aurora","East Gwillimbury","Georgina","King","Whitchurch-Stouffville"].includes(answers.city), fixed: true, unmet: "This is a local program for York Region." },
  yorkTransitAssistanceArea: { met: () => ["Markham","Vaughan","Richmond Hill","Newmarket","Aurora","East Gwillimbury","Georgina","King","Whitchurch-Stouffville"].includes(answers.city), fixed: true, unmet: "This is a local program for York Region." },
  oakville: { met: () => answers.city === "Oakville", fixed: true, unmet: "This is a local program for Oakville residents." },
  burlington: { met: () => answers.city === "Burlington", fixed: true, unmet: "This is a local program for Burlington residents." },
  milton: { met: () => answers.city === "Milton", fixed: true, unmet: "This is a local program for Milton residents." },
  niagaraSpecializedTransitArea: { met: () => ["St. Catharines","Niagara Falls","Welland","Fort Erie","Grimsby","Lincoln","Niagara-on-the-Lake","Pelham","Port Colborne","Thorold","Wainfleet","West Lincoln"].includes(answers.city), fixed: true, unmet: "This is a local program for Niagara Region." },
  haltonHills: { met: () => answers.city === "Halton Hills", fixed: true, unmet: "This is a local program for Halton Hills residents." },
  sarniaCareAVanArea: { met: () => ["Sarnia","Point Edward"].includes(answers.city), fixed: true, unmet: "This is a local program for Sarnia and Point Edward." },
  stratford: { met: () => answers.city === "Stratford", fixed: true, unmet: "This is a local program for Stratford residents." },
  woodstock: { met: () => answers.city === "Woodstock", fixed: true, unmet: "This is a local program for Woodstock residents." },
  stThomas: { met: () => answers.city === "St. Thomas", fixed: true, unmet: "This is a local program for St. Thomas residents." },
  orillia: { met: () => answers.city === "Orillia", fixed: true, unmet: "This is a local program for Orillia residents." },
  brockville: { met: () => answers.city === "Brockville", fixed: true, unmet: "This is a local program for Brockville residents." },
  peelAffordableTransitArea: { met: () => ["Mississauga","Brampton","Caledon"].includes(answers.city), fixed: true, unmet: "This is a local program for Mississauga, Brampton and Caledon." },
  peelTranshelpTaxiVouchersArea: { met: () => ["Mississauga","Brampton","Caledon"].includes(answers.city), fixed: true, unmet: "This is a local program for Mississauga, Brampton and Caledon." },
  newmarket: { met: () => answers.city === "Newmarket", fixed: true, unmet: "This is a local program for Newmarket residents." },
  markham: { met: () => answers.city === "Markham", fixed: true, unmet: "This is a local program for Markham residents." },
  richmondHill: { met: () => answers.city === "Richmond Hill", fixed: true, unmet: "This is a local program for Richmond Hill residents." },
  yorkSupportPersonCardArea: { met: () => ["Markham","Vaughan","Richmond Hill","Newmarket","Aurora","East Gwillimbury","Georgina","King","Whitchurch-Stouffville"].includes(answers.city), fixed: true, unmet: "This is a local program for York Region." },
  waterlooTownshipsKiwanisTransitArea: { met: () => ["Wellesley","Wilmot","Woolwich"].includes(answers.city), fixed: true, unmet: "This is a local program for Wellesley, Wilmot and Woolwich." },
  aurora: { met: () => answers.city === "Aurora", fixed: true, unmet: "This is a local program for Aurora residents." },
  northDumfries: { met: () => answers.city === "North Dumfries", fixed: true, unmet: "This is a local program for North Dumfries residents." },
  quebecStacArea: { met: () => ["Ville de Québec","L'Ancienne-Lorette","Saint-Augustin-de-Desmaures","Wendake"].includes(answers.city), fixed: true, unmet: "This is a local program for Ville de Québec, L'Ancienne-Lorette, Saint-Augustin-de-Desmaures and Wendake." },
  villeDeQuebec: { met: () => answers.city === "Ville de Québec", fixed: true, unmet: "This is a local program for Ville de Québec residents." },
  rimouski: { met: () => answers.city === "Rimouski", fixed: true, unmet: "This is a local program for Rimouski residents." },
  shawiniganTransportAdapteArea: { met: () => ["Shawinigan","Saint-Mathieu-du-Parc","Saint-Boniface","Saint-Élie-de-Caxton","Charette"].includes(answers.city), fixed: true, unmet: "This is a local program for Shawinigan, Saint-Mathieu-du-Parc, Saint-Boniface, Saint-Élie-de-Caxton and Charette." },
  victoriaville: { met: () => answers.city === "Victoriaville", fixed: true, unmet: "This is a local program for Victoriaville residents." },
  rouynNoranda: { met: () => answers.city === "Rouyn-Noranda", fixed: true, unmet: "This is a local program for Rouyn-Noranda residents." },
  jolietteTransportAdapteArea: { met: () => ["Joliette","Crabtree","Notre-Dame-de-Lourdes","Notre-Dame-des-Prairies","Saint-Ambroise-de-Kildare","Saint-Charles-Borromée","Sainte-Mélanie","Saint-Paul","Saint-Thomas","Village Saint-Pierre"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Joliette." },
  septIles: { met: () => answers.city === "Sept-Îles", fixed: true, unmet: "This is a local program for Sept-Îles residents." },
  salaberryDeValleyfield: { met: () => answers.city === "Salaberry-de-Valleyfield", fixed: true, unmet: "This is a local program for Salaberry-de-Valleyfield residents." },
  valleyfieldTransportAdapteArea: { met: () => ["Salaberry-de-Valleyfield","Coteau-du-Lac","Les Coteaux","Rivière-Beaudette","Saint-Louis-de-Gonzague","Saint-Polycarpe","Saint-Stanislas-de-Kostka","Saint-Zotique","Saint-Étienne-de-Beauharnois","Saint-Télesphore"].includes(answers.city), fixed: true, unmet: "This is a local program for Salaberry-de-Valleyfield and nearby communities." },
  saintHyacintheTransportAdapteArea: { met: () => ["Saint-Hyacinthe","La Présentation","Saint-Barnabé-Sud","Saint-Bernard-de-Michaudville","Saint-Damase","Saint-Denis-sur-Richelieu","Saint-Dominique","Sainte-Hélène-de-Bagot","Sainte-Madeleine","Sainte-Marie-Madeleine","Saint-Hugues","Saint-Jude","Saint-Liboire","Saint-Louis","Saint-Marcel-de-Richelieu","Saint-Pie","Saint-Simon","Saint-Valérien-de-Milton"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC des Maskoutains." },
  magogTransportAdapteArea: { met: () => ["Magog","Austin","Ayer's Cliff","Bolton-Est","Canton de Hatley","Canton de Stanstead","Eastman","North Hatley","Orford","Potton","Sainte-Catherine-de-Hatley","Stanstead","Hatley"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Memphrémagog." },
  thetfordMines: { met: () => answers.city === "Thetford Mines", fixed: true, unmet: "This is a local program for Thetford Mines residents." },
  saintGeorges: { met: () => answers.city === "Saint-Georges", fixed: true, unmet: "This is a local program for Saint-Georges residents." },
  blainville: { met: () => answers.city === "Blainville", fixed: true, unmet: "This is a local program for Blainville residents." },
  mirabel: { met: () => answers.city === "Mirabel", fixed: true, unmet: "This is a local program for Mirabel residents." },
  chateauguay: { met: () => answers.city === "Châteauguay", fixed: true, unmet: "This is a local program for Châteauguay residents." },
  chambly: { met: () => answers.city === "Chambly", fixed: true, unmet: "This is a local program for Chambly residents." },
  halifaxPropertyTaxExemptionDeferralArea: { met: () => ["Halifax","Dartmouth","Bedford","Cole Harbour","Eastern Passage","Hammonds Plains","Lower Sackville","Musquodoboit Harbour","Sheet Harbour"].includes(answers.city), fixed: true, unmet: "This is a local program for Halifax Regional Municipality." },
  halifaxSnowRemovalArea: { met: () => ["Halifax","Dartmouth","Bedford","Cole Harbour","Eastern Passage","Hammonds Plains","Lower Sackville","Musquodoboit Harbour","Sheet Harbour"].includes(answers.city), fixed: true, unmet: "This is a local program for Halifax Regional Municipality." },
  halifaxRecreationInclusionSupportArea: { met: () => ["Halifax","Dartmouth","Bedford","Cole Harbour","Eastern Passage","Hammonds Plains","Lower Sackville","Musquodoboit Harbour","Sheet Harbour"].includes(answers.city), fixed: true, unmet: "This is a local program for Halifax Regional Municipality." },
  halifaxRecreationAslArea: { met: () => ["Halifax","Dartmouth","Bedford","Cole Harbour","Eastern Passage","Hammonds Plains","Lower Sackville","Musquodoboit Harbour","Sheet Harbour"].includes(answers.city), fixed: true, unmet: "This is a local program for Halifax Regional Municipality." },
  cornwallPEI: { met: () => answers.city === "Cornwall, PEI", fixed: true, unmet: "This is a local program for Cornwall, PEI residents." },
  whitehorse: { met: () => answers.city === "Whitehorse", fixed: true, unmet: "This is a local program for Whitehorse residents." },
  yellowknife: { met: () => answers.city === "Yellowknife", fixed: true, unmet: "This is a local program for Yellowknife residents." },
  iqaluit: { met: () => answers.city === "Iqaluit", fixed: true, unmet: "This is a local program for Iqaluit residents." },
  coaldale: { met: () => answers.city === "Coaldale", fixed: true, unmet: "This is a local program for Coaldale residents." },
  coaldaleFeeAssistanceArea: { met: () => ["Coaldale","Lethbridge County"].includes(answers.city), fixed: true, unmet: "This is a local program for the Coaldale area." },
  coaldaleHandiRideArea: { met: () => ["Coaldale","Lethbridge County"].includes(answers.city), fixed: true, unmet: "This is a local program for the Coaldale area." },
  vaughan: { met: () => answers.city === "Vaughan", fixed: true, unmet: "This is a local program for Vaughan residents." },
  happyValleyGooseBay: { met: () => answers.city === "Happy Valley-Goose Bay", fixed: true, unmet: "This is a local program for Happy Valley-Goose Bay residents." },
  baieComeauTransportAdapteArea: { met: () => ["Baie-Comeau","Pointe-Lebel","Pointe-aux-Outardes","Chute-aux-Outardes","Ragueneau"].includes(answers.city), fixed: true, unmet: "This is a local program for the Baie-Comeau area." },
  longueuilSecoursAdapteArea: { met: () => ["Longueuil","Brossard"].includes(answers.city), fixed: true, unmet: "This is a local program for Longueuil and Brossard." },
  brossard: { met: () => answers.city === "Brossard", fixed: true, unmet: "This is a local program for Brossard residents." },
  montreal: { met: () => answers.city === "Montréal", fixed: true, unmet: "This is a local program for Montréal residents." },
  melfort: { met: () => answers.city === "Melfort", fixed: true, unmet: "This is a local program for Melfort residents." },
  nipawin: { met: () => answers.city === "Nipawin", fixed: true, unmet: "This is a local program for Nipawin residents." },
  whistler: { met: () => answers.city === "Whistler", fixed: true, unmet: "This is a local program for Whistler residents." },
  hayRiver: { met: () => answers.city === "Hay River", fixed: true, unmet: "This is a local program for Hay River residents." },
  kawarthaLakesLimoArea: { met: () => ["Kawartha Lakes","Lindsay"].includes(answers.city), fixed: true, unmet: "This is a local program for the Kawartha Lakes area." },
  cobourg: { met: () => answers.city === "Cobourg", fixed: true, unmet: "This is a local program for Cobourg residents." },
  portHope: { met: () => answers.city === "Port Hope", fixed: true, unmet: "This is a local program for Port Hope residents." },
  owenSound: { met: () => answers.city === "Owen Sound", fixed: true, unmet: "This is a local program for Owen Sound residents." },
  collingwoodTransitPlusArea: { met: () => ["Collingwood","Wasaga Beach","Clearview","Stayner"].includes(answers.city), fixed: true, unmet: "This is a local program for Collingwood, Wasaga Beach and Clearview." },
  kenora: { met: () => answers.city === "Kenora", fixed: true, unmet: "This is a local program for Kenora residents." },
  bracebridge: { met: () => answers.city === "Bracebridge", fixed: true, unmet: "This is a local program for Bracebridge residents." },
  dryden: { met: () => answers.city === "Dryden", fixed: true, unmet: "This is a local program for Dryden residents." },
  meaford: { met: () => answers.city === "Meaford", fixed: true, unmet: "This is a local program for Meaford residents." },
  dysartEtAlHaliburton: { met: () => answers.city === "Dysart et al (Haliburton)", fixed: true, unmet: "This is a local program for Dysart et al (Haliburton) residents." },
  saugeenMobilityTransitArea: { met: () => ["Saugeen Shores","Arran-Elderslie","Brockton","Chatsworth","Grey Highlands","Hanover","Huron-Kinloss","Kincardine","South Bruce","Southgate","West Grey"].includes(answers.city), fixed: true, unmet: "This is a local program for 11 towns in Grey and Bruce counties." },
  simcoeLinxPlusArea: { met: () => ["Midland","Penetanguishene","Collingwood","Wasaga Beach","New Tecumseth","Bradford West Gwillimbury","Elmvale","Midhurst","Angus","Stayner","Oro Station","Waubaushene","Coldwater"].includes(answers.city), fixed: true, unmet: "This is a local program for Simcoe County towns near LINX routes." },
  princeEdwardCounty: { met: () => answers.city === "Prince Edward County", fixed: true, unmet: "This is a local program for Prince Edward County residents." },
  norfolkCounty: { met: () => answers.city === "Norfolk County", fixed: true, unmet: "This is a local program for Norfolk County residents." },
  shelburneMunicipality: { met: () => answers.city === "Shelburne (Municipality)", fixed: true, unmet: "This is a local program for Shelburne (Municipality) residents." },
  regimTransportAdapteArea: { met: () => ["Gaspé","Sainte-Anne-des-Monts","Cap-Chat","Bonaventure","Carleton-sur-Mer","Sainte-Madeleine-de-la-Rivière-Madeleine","Shigawake","Matapédia","Saint-Georges-de-Malbaie","Coin-du-Banc","La Martre","Marsoui","Rivière-à-Claude","Mont-Saint-Pierre","Saint-Maxime-du-Mont-Louis","Saint-Godefroi","Hope Town","Hope","Paspébiac","New Carlisle","Caplan","New Richmond","Maria","Nouvelle","Escuminac","Pointe-à-la-Croix"].includes(answers.city), fixed: true, unmet: "This is a local program for Gaspésie towns in the RÉGÎM network." },
  bromeMissisquoiTransportAdapteArea: { met: () => ["Cowansville","Bromont","Farnham","Lac-Brome","Bedford","Sutton","Dunham","Frelighsburg","Brigham","Abercorn","Canton de Bedford","Bolton-Ouest","Brome","East Farnham","Notre-Dame-de-Stanbridge","Pike River","Saint-Armand","Saint-Ignace-de-Stanbridge","Sainte-Sabine","Stanbridge East","Stanbridge Station","Ange-Gardien","Sainte-Brigide-d'Iberville"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC Brome-Missisquoi." },
  nouvelleBeauceTransportAdapteArea: { met: () => ["Sainte-Marie","Frampton","Saint-Bernard","Saint-Elzéar","Sainte-Hénédine","Saint-Isidore","Sainte-Marguerite","Saints-Anges","Scott","Vallée-Jonction"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de La Nouvelle-Beauce." },
  montmagnyTransportAdapteArea: { met: () => ["Montmagny","Saint-Just-de-Bretenières","Sainte-Lucie-de-Beauregard","Berthier-sur-Mer","Cap-Saint-Ignace","Lac-Frontière","Notre-Dame-du-Rosaire","Saint-Antoine-de-l'Isle-aux-Grues","Saint-Fabien-de-Panet","Saint-François-de-la-Rivière-du-Sud","Saint-Paul-de-Montminy","Saint-Pierre-de-la-Rivière-du-Sud","Sainte-Apolline-de-Patton","Sainte-Euphémie-sur-Rivière-du-Sud"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Montmagny." },
  lacSaintJeanEstTransportAdapteArea: { met: () => ["Alma","Saint-Bruno","Hébertville","Hébertville-Station","Saint-Gédéon","Métabetchouan-Lac-à-la-Croix","Desbiens","Saint-Nazaire","Labrecque","Lamarche","Saint-Henri-de-Taillon","Sainte-Monique","L'Ascension-de-Notre-Seigneur"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Lac-Saint-Jean-Est." },
  montcalmTransportAdapteArea: { met: () => ["Saint-Lin-Laurentides","Sainte-Julienne","Saint-Roch-de-l'Achigan","Saint-Calixte","Saint-Esprit","Saint-Jacques","Saint-Alexis","Saint-Liguori","Sainte-Marie-Salomé","Saint-Roch-Ouest"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Montcalm." },
  argenteuilTransportAdapteArea: { met: () => ["Lachute","Brownsburg-Chatham","Gore","Grenville","Grenville-sur-la-Rouge","Harrington","Mille-Isles","Saint-André-d'Argenteuil","Wentworth"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC d’Argenteuil." },
  bellechasseTransportAdapteArea: { met: () => ["Saint-Henri","Saint-Anselme","Sainte-Claire","Beaumont","Saint-Charles-de-Bellechasse","Saint-Raphaël","Saint-Gervais","Saint-Michel-de-Bellechasse","Saint-Damien-de-Buckland","Saint-Malachie","Armagh","Honfleur","La Durantaye","Notre-Dame-Auxiliatrice-de-Buckland","Saint-Lazare-de-Bellechasse","Saint-Léon-de-Standon","Saint-Nazaire-de-Dorchester","Saint-Nérée-de-Bellechasse","Saint-Philémon","Saint-Vallier"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Bellechasse." },
  amos: { met: () => answers.city === "Amos", fixed: true, unmet: "This is a local program for Amos residents." },
  matawinieTransportAdapteArea: { met: () => ["Rawdon","Saint-Félix-de-Valois","Chertsey","Entrelacs","Notre-Dame-de-la-Merci","Saint-Alphonse-Rodriguez","Saint-Côme","Saint-Damien","Saint-Donat","Saint-Jean-de-Matha","Saint-Michel-des-Saints","Saint-Zénon","Sainte-Béatrix","Sainte-Émélie-de-l'Énergie","Sainte-Marcelline-de-Kildare"].includes(answers.city), fixed: true, unmet: "This is a local program for the MRC de Matawinie." },
  charlevoixTransportAdapteArea: { met: () => ["Baie-Saint-Paul","La Malbaie","Clermont","Saint-Irénée","Saint-Hilarion","Saint-Aimé-des-Lacs","Saint-Urbain","Les Éboulements","Saint-Siméon","Petite-Rivière-Saint-François","L'Isle-aux-Coudres","Baie-Sainte-Catherine","Notre-Dame-des-Monts"].includes(answers.city), fixed: true, unmet: "This is a local program for Charlevoix." },
  laurentidesTaclTransportAdapteArea: { met: () => ["Mont-Tremblant","Sainte-Agathe-des-Monts","Saint-Sauveur","Sainte-Adèle","Rivière-Rouge","Labelle","Val-David","Val-Morin","Mont-Blanc","Morin-Heights","Piedmont","La Conception","Brébeuf","Huberdeau","Amherst","Arundel","Nominingue","Saint-Adolphe-d'Howard","L'Ascension","La Macaza","La Minerve","Barkmere","Lac-Supérieur","Montcalm","Lac-Tremblant-Nord","Ivry-sur-le-Lac","Val-des-Lacs","Lantier","Sainte-Lucie-des-Laurentides","Estérel","Wentworth-Nord","Lac-des-Seize-Îles","Sainte-Anne-des-Lacs","Sainte-Marguerite-du-Lac-Masson"].includes(answers.city), fixed: true, unmet: "This is a local program for the Laurentides, from Labelle to Saint-Sauveur." },
  plumobileTransportAdapteArea: { met: () => ["Beaupré","Boischatel","Saint-François-de-l'Île-d'Orléans","Sainte-Famille-de-l'Île-d'Orléans","Saint-Jean-de-l'Île-d'Orléans","Saint-Pierre-de-l'Île-d'Orléans","Saint-Laurent-de-l'Île-d'Orléans","Sainte-Pétronille","Château-Richer","L'Ange-Gardien (Côte-de-Beaupré)","Sainte-Anne-de-Beaupré","Saint-Ferréol-les-Neiges","Saint-Joachim","Saint-Tite-des-Caps"].includes(answers.city), fixed: true, unmet: "This is a local program for the Côte-de-Beaupré area." },
  stettler: { met: () => answers.city === "Stettler", fixed: true, unmet: "The Handi Bus serves Stettler and the surrounding county." },
  vegreville: { met: () => answers.city === "Vegreville", fixed: true, unmet: "This service covers Vegreville and surrounding areas." },
  wetaskiwin: { met: () => answers.city === "Wetaskiwin", fixed: true, unmet: "This is a local program for Wetaskiwin residents." },
  martensville: { met: () => answers.city === "Martensville", fixed: true, unmet: "This is a local program for Martensville residents." },
  warmanArea: { met: () => ["Warman", "Martensville", "Langham", "Dalmeny", "Osler"].includes(answers.city), fixed: true, unmet: "This fund serves Warman, Martensville, Langham, Dalmeny, Osler and nearby areas." },
  sylvanLake: { met: () => answers.city === "Sylvan Lake", fixed: true, unmet: "This is a local program for Sylvan Lake residents." },
  devon: { met: () => answers.city === "Devon", fixed: true, unmet: "This is a local program for Devon residents." },
  steinbach: { met: () => answers.city === "Steinbach", fixed: true, unmet: "This is a local program for Steinbach residents." },
  riverview: { met: () => answers.city === "Riverview", fixed: true, unmet: "This is a local program for Riverview residents." },
  monctonArea: { met: () => ["Moncton","Dieppe","Riverview"].includes(answers.city), fixed: true, unmet: "This is a local program for Moncton, Dieppe and Riverview residents." },
  edmundston: { met: () => answers.city === "Edmundston", fixed: true, unmet: "This is a local program for Edmundston residents." },
  saintJohnArea: { met: () => ["Saint John","Grand Bay-Westfield","Quispamsis","Rothesay"].includes(answers.city), fixed: true, unmet: "This is a local program for Saint John, Grand Bay-Westfield, Quispamsis and Rothesay residents." },
  dieppeArea: { met: () => ["Dieppe","Memramcook"].includes(answers.city), fixed: true, unmet: "This is a local program for Dieppe and Memramcook residents." },
  kentvilleServingArea: { met: () => ["Kentville"].includes(answers.city), fixed: true, unmet: "This is for Kentville and the areas it serves, so choose Kentville if you live in or near it." },
  colchesterArea: { met: () => ["Truro"].includes(answers.city), fixed: true, unmet: "This is for Truro and Colchester County residents, so choose Truro if you live in or near it." },
  levisTransitArea: { met: () => ["Lévis","Saint-Lambert-de-Lauzon"].includes(answers.city), fixed: true, unmet: "This is a local program for Lévis and Saint-Lambert-de-Lauzon residents." },
  drummondvilleTransitArea: { met: () => ["Drummondville","Saint-Cyrille-de-Wendover"].includes(answers.city), fixed: true, unmet: "This is a local program for Drummondville and Saint-Cyrille-de-Wendover residents." },
  amiBusArea: { met: () => ["Granby","Roxton Pond","Saint-Alphonse-de-Granby","Sainte-Cécile-de-Milton","Saint-Paul-d'Abbotsford"].includes(answers.city), fixed: true, unmet: "This is a local program for Granby and the four municipalities it names." },
  bathurst: { met: () => answers.city === "Bathurst", fixed: true, unmet: "This is a local program for Bathurst residents." },
  sydneyArea: { met: () => ["Sydney","Glace Bay"].includes(answers.city), fixed: true, unmet: "This is for Cape Breton Regional Municipality residents, so choose Sydney or Glace Bay if you are in or near them." },
  kentville: { met: () => answers.city === "Kentville", fixed: true, unmet: "This is a local program for Kentville residents." },
  truro: { met: () => answers.city === "Truro", fixed: true, unmet: "This is a local program for Truro residents." },
  wolfville: { met: () => answers.city === "Wolfville", fixed: true, unmet: "This is a local program for Wolfville residents." },
  yarmouth: { met: () => answers.city === "Yarmouth", fixed: true, unmet: "This is a local program for Yarmouth residents." },
  amherst: { met: () => answers.city === "Amherst", fixed: true, unmet: "This is a local program for Amherst residents." },
  antigonish: { met: () => answers.city === "Antigonish", fixed: true, unmet: "This is a local program for Antigonish residents." },
  lunenburg: { met: () => answers.city === "Lunenburg", fixed: true, unmet: "This is a local program for Lunenburg residents." },
  newGlasgow: { met: () => answers.city === "New Glasgow", fixed: true, unmet: "This is a local program for New Glasgow residents." },
  ajaxArea: { met: () => ["Ajax","Clarington","Oshawa","Pickering","Whitby"].includes(answers.city), fixed: true, unmet: "This is a local program for Durham Region and nearby communities." },
  ajax: { met: () => answers.city === "Ajax", fixed: true, unmet: "This is a local program for Ajax residents." },
  clarington: { met: () => answers.city === "Clarington", fixed: true, unmet: "This is a local program for Clarington residents." },
  oshawa: { met: () => answers.city === "Oshawa", fixed: true, unmet: "This is a local program for Oshawa residents." },
  pickering: { met: () => answers.city === "Pickering", fixed: true, unmet: "This is a local program for Pickering residents." },
  whitby: { met: () => answers.city === "Whitby", fixed: true, unmet: "This is a local program for Whitby residents." },
  barrie: { met: () => answers.city === "Barrie", fixed: true, unmet: "This is a local program for Barrie residents." },
  greaterSudbury: { met: () => answers.city === "Greater Sudbury", fixed: true, unmet: "This is a local program for Greater Sudbury residents." },
  guelph: { met: () => answers.city === "Guelph", fixed: true, unmet: "This is a local program for Guelph residents." },
  northBay: { met: () => answers.city === "North Bay", fixed: true, unmet: "This is a local program for North Bay residents." },
  saultSteMarie: { met: () => answers.city === "Sault Ste. Marie", fixed: true, unmet: "This is a local program for Sault Ste. Marie residents." },
  thunderBay: { met: () => answers.city === "Thunder Bay", fixed: true, unmet: "This is a local program for Thunder Bay residents." },
  timmins: { met: () => answers.city === "Timmins", fixed: true, unmet: "This is a local program for Timmins residents." },
  delta: { met: () => answers.city === "Delta", fixed: true, unmet: "This is a local program for Delta residents." },
  northVancouver: { met: () => answers.city === "North Vancouver", fixed: true, unmet: "This is a local program for North Vancouver residents." },
  vernon: { met: () => ["Vernon", "Coldstream"].includes(answers.city), fixed: true, unmet: "Affordable Access serves Vernon, Coldstream and electoral areas B and C." },
  salmonArm: { met: () => answers.city === "Salmon Arm", fixed: true, unmet: "The pass covers Salmon Arm and some surrounding areas." },
  williamsLake: { met: () => answers.city === "Williams Lake", fixed: true, unmet: "The passes are for Williams Lake; the Affordable card serves the Central Cariboo Recreation Taxation Area." },
  parksville: { met: () => answers.city === "Parksville", fixed: true, unmet: "This program serves the Oceanside area, including Parksville." },
  guelphTrip: { met: () => answers.city === "Guelph", fixed: true, unmet: "Guelph Mobility Services also serves visitors approved for accessible transit elsewhere." },
  thunderBayTrip: { met: () => answers.city === "Thunder Bay", fixed: true, unmet: "Lift+ serves Thunder Bay residents and visitors." },
  saguenay: { met: () => answers.city === "Saguenay", fixed: true, unmet: "This is a local program for Saguenay residents." },
  levis: { met: () => answers.city === "Lévis", fixed: true, unmet: "This is a local program for Lévis residents." },
  saintJeanSurRichelieu: { met: () => answers.city === "Saint-Jean-sur-Richelieu", fixed: true, unmet: "This is a local program for Saint-Jean-sur-Richelieu residents." },
  terrebonneArea: { met: () => ["Terrebonne","Saint-Jérôme","Repentigny"].includes(answers.city), fixed: true, unmet: "This is a local program for Terrebonne, Saint-Jérôme and Repentigny residents." },
  granby: { met: () => answers.city === "Granby", fixed: true, unmet: "This is a local program for Granby residents." },
  torbay: { met: () => answers.city === "Torbay", fixed: true, unmet: "This is a local program for Torbay residents." },
  portugalCoveStPhilips: { met: () => answers.city === "Portugal Cove-St. Philip's", fixed: true, unmet: "This is a local program for Portugal Cove-St. Philip's residents." },
  conceptionBaySouth: { met: () => answers.city === "Conception Bay South", fixed: true, unmet: "This is a local program for Conception Bay South residents." },
  mountPearl: { met: () => answers.city === "Mount Pearl", fixed: true, unmet: "This is a local program for Mount Pearl residents." },
  gander: { met: () => answers.city === "Gander", fixed: true, unmet: "This is a local program for Gander residents." },
  clarenville: { met: () => answers.city === "Clarenville", fixed: true, unmet: "This is a local program for Clarenville residents." },
  labradorCity: { met: () => answers.city === "Labrador City", fixed: true, unmet: "This is a local program for Labrador City residents." },
  saintJohn: { met: () => answers.city === "Saint John", fixed: true, unmet: "This is a local program for Saint John residents." },
  brandon: { met: () => answers.city === "Brandon", fixed: true, unmet: "This is a local program for Brandon residents." },
  winnipeg: { met: () => answers.city === "Winnipeg", fixed: true, unmet: "This is a local program for Winnipeg residents." },
  swiftCurrent: { met: () => answers.city === "Swift Current", fixed: true, unmet: "This is a local program for Swift Current residents." },
  regina: { met: () => answers.city === "Regina", fixed: true, unmet: "This is a local program for Regina residents." },
  saskatoon: { met: () => answers.city === "Saskatoon", fixed: true, unmet: "This is a local program for Saskatoon residents." },
  northBattleford: { met: () => answers.city === "North Battleford", fixed: true, unmet: "This is a local program for North Battleford residents." },
  mooseJaw: { met: () => answers.city === "Moose Jaw", fixed: true, unmet: "This is a local program for Moose Jaw residents." },
  princeAlbert: { met: () => answers.city === "Prince Albert", fixed: true, unmet: "This is a local program for Prince Albert residents." },
  // From January 4, 2027 accessible rides are part of regular transit, so this never rules anyone out.
  yorktonAccessibleRide: {
    short: "Check if you need an accessible or door-to-door ride",
    who: ["you"],
    met: () => hasFunctionalNeed("transitBarrier"),
    fixed: false,
    unmet: "This is for riders who need an accessible vehicle or a door-to-door ride.",
  },
  yorkton: { met: () => answers.city === "Yorkton", fixed: true, unmet: "This is a local program for Yorkton residents." },
  brantford: { met: () => answers.city === "Brantford", fixed: true, unmet: "This is a local program for Brantford residents." },
  dawsonCreek: { met: () => answers.city === "Dawson Creek", fixed: true, unmet: "This is a local program for Dawson Creek residents." },
  highRiver: { met: () => answers.city === "High River", fixed: true, unmet: "This is a local program for High River residents." },
  langley: { met: () => answers.city === "Langley", fixed: true, unmet: "This is a local program for Langley residents." },
  morinville: { met: () => answers.city === "Morinville", fixed: true, unmet: "This is a local program for Morinville residents." },
  nelson: { met: () => answers.city === "Nelson", fixed: true, unmet: "This is a local program for Nelson residents." },
  portCoquitlam: { met: () => answers.city === "Port Coquitlam", fixed: true, unmet: "This is a local program for Port Coquitlam residents." },
  sarnia: { met: () => answers.city === "Sarnia", fixed: true, unmet: "This is a local program for Sarnia residents." },
  taber: { met: () => answers.city === "Taber", fixed: true, unmet: "This is a local program for Taber residents." },
  westVancouver: { met: () => answers.city === "West Vancouver", fixed: true, unmet: "This is a local program for West Vancouver residents." },
  banff: { met: () => answers.city === "Banff", fixed: true, unmet: "This is a local program for Banff residents." },
  blackfalds: { met: () => answers.city === "Blackfalds", fixed: true, unmet: "This is a local program for Blackfalds residents." },
  chestermere: { met: () => answers.city === "Chestermere", fixed: true, unmet: "This is a local program for Chestermere residents." },
  draytonValley: { met: () => answers.city === "Drayton Valley", fixed: true, unmet: "This is a local program for Drayton Valley residents." },
  edson: { met: () => answers.city === "Edson", fixed: true, unmet: "This is a local program for Edson residents." },
  rockyMountainHouse: { met: () => answers.city === "Rocky Mountain House", fixed: true, unmet: "This is a local program for Rocky Mountain House residents." },
  strathmore: { met: () => answers.city === "Strathmore", fixed: true, unmet: "This is a local program for Strathmore residents." },
  whitecourt: { met: () => answers.city === "Whitecourt", fixed: true, unmet: "This is a local program for Whitecourt residents." },
  belleville: { met: () => answers.city === "Belleville", fixed: true, unmet: "This is a local program for Belleville residents." },
  chathamKent: { met: () => answers.city === "Chatham-Kent", fixed: true, unmet: "This is a local program for Chatham-Kent residents." },
  cornwall: { met: () => answers.city === "Cornwall", fixed: true, unmet: "This is a local program for Cornwall residents." },
  peterborough: { met: () => answers.city === "Peterborough", fixed: true, unmet: "This is a local program for Peterborough residents." },
  campbellRiver: { met: () => answers.city === "Campbell River", fixed: true, unmet: "This is a local program for Campbell River residents." },
  colwoodArea: { met: () => ["Colwood", "Langford"].includes(answers.city), fixed: true, unmet: "This is a local program for Colwood residents." },
  courtenayArea: { met: () => ["Courtenay", "Comox"].includes(answers.city), fixed: true, unmet: "This is a local program for Courtenay residents." },
  cranbrook: { met: () => answers.city === "Cranbrook", fixed: true, unmet: "This is a local program for Cranbrook residents." },
  duncan: { met: () => answers.city === "Duncan", fixed: true, unmet: "This is a local program for Duncan residents." },
  mission: { met: () => answers.city === "Mission", fixed: true, unmet: "This is a local program for Mission residents." },
  penticton: { met: () => answers.city === "Penticton", fixed: true, unmet: "This is a local program for Penticton residents." },
  pittMeadows: { met: () => answers.city === "Pitt Meadows", fixed: true, unmet: "This is a local program for Pitt Meadows residents." },
  portMoody: { met: () => answers.city === "Port Moody", fixed: true, unmet: "This is a local program for Port Moody residents." },
  princeRupert: { met: () => answers.city === "Prince Rupert", fixed: true, unmet: "This is a local program for Prince Rupert residents." },
  quesnel: { met: () => answers.city === "Quesnel", fixed: true, unmet: "This is a local program for Quesnel residents." },
  squamish: { met: () => answers.city === "Squamish", fixed: true, unmet: "This is a local program for Squamish residents." },
  terrace: { met: () => answers.city === "Terrace", fixed: true, unmet: "This is a local program for Terrace residents." },
  whiteRock: { met: () => answers.city === "White Rock", fixed: true, unmet: "This is a local program for White Rock residents." },
  abbotsford: { met: () => answers.city === "Abbotsford", fixed: true, unmet: "This is a City of Abbotsford program." },
  mapleRidge: { met: () => answers.city === "Maple Ridge", fixed: true, unmet: "This is a City of Maple Ridge program." },
  nanaimo: { met: () => answers.city === "Nanaimo", fixed: true, unmet: "This is a City of Nanaimo program." },
  newWestminster: { met: () => answers.city === "New Westminster", fixed: true, unmet: "This is a City of New Westminster program." },
  princeGeorge: { met: () => answers.city === "Prince George", fixed: true, unmet: "This is a City of Prince George program." },
  burnaby: { met: () => answers.city === "Burnaby", fixed: true, unmet: "This is a City of Burnaby program." },
  richmondbc: { met: () => answers.city === "Richmond", fixed: true, unmet: "This is a City of Richmond program." },
  victoria: { met: () => answers.city === "Victoria", fixed: true, unmet: "This is a City of Victoria program." },
  saanich: { met: () => answers.city === "Saanich", fixed: true, unmet: "This is a District of Saanich program." },
  kelowna: { met: () => answers.city === "Kelowna", fixed: true, unmet: "This is a City of Kelowna program." },
  coquitlam: { met: () => answers.city === "Coquitlam", fixed: true, unmet: "This is a City of Coquitlam program." },
  kamloops: { met: () => answers.city === "Kamloops", fixed: true, unmet: "This is a City of Kamloops program." },
  cityOther: {
    // Anywhere we DON'T have a verified municipal program → the 2-1-1 finder.
    // Derived from the records themselves (cityHasOwnProgram), so a new city program
    // can never be shadowed by the generic fallback again.
    met: () => !!answers.city && !cityHasOwnProgram(answers.city),
    fixed: true,
    unmet: "For communities without their own listed program.",
  },
};

/* Does a city have its own listed program? Derived from the requirement registry:
   a local record is gated to a city when one of its rules mentions the city answer and
   fails for a place that doesn't exist (so "outside Metro Vancouver"-style rules don't
   count). Replaces the hand-kept CITIES_WITH_PROGRAMS list, which had drifted to cover
   only Alberta, BC and Ontario. Only loaded records count; results load the person's
   province pack first. */
const cityProgramCache = new Map();
function cityHasOwnProgram(city) {
  if (!city) return false;
  const key = `${answers.province}|${city}|${BENEFITS.length}`;
  if (cityProgramCache.has(key)) return cityProgramCache.get(key);
  const saved = answers.city;
  const cityRule = (r) => REQS[r] && typeof REQS[r].met === "function" && /answers\.city/.test(String(REQS[r].met));
  const metFor = (r, place) => { answers.city = place; try { return !!REQS[r].met(); } catch { return false; } };
  let found = false;
  try {
    found = BENEFITS.some((b) => {
      if (b.level === "Your community" || !benefitIsLocal(b)) return false;
      // Two provinces can share a town name (Beaumont, Amherst).
      const provinces = benefitProvinces(b);
      if (answers.province && provinces.length && !provinces.includes(answers.province)) return false;
      const gates = (b.requires || []).filter((r) => cityRule(r) && !metFor(r, "\u0000no-such-place"));
      return gates.length > 0 && gates.every((r) => metFor(r, city));
    });
  } finally { answers.city = saved; }
  cityProgramCache.set(key, found);
  return found;
}
/* Communities and regions with at least one listed local program, from the catalogue
   index (no pack download needed). Used for the coverage counts. */
function localProgramAreas() {
  const provinceLevels = new Set(["Federal", "Your community", "Alberta", "British Columbia", "Ontario", "Saskatchewan", "Manitoba", "New Brunswick", "Nova Scotia", "Prince Edward Island", "Newfoundland and Labrador", "Quebec", "Yukon", "Northwest Territories", "Nunavut"]);
  return [...new Set(CATALOGUE_INDEX.map((row) => row[1]).filter((level) => level && !provinceLevels.has(level)))];
}
/* Provinces whose catalogue has no local (city or regional) program yet. */
const provinceHasLocalPrograms = (prov) => CATALOGUE_INDEX.some(([, level, pack]) => pack === prov && benefitIsLocal({ level }));

/* ── Browse targeting maps ────────────────────────────────────────────────────
   Derive these from the requirement registry itself so browse ordering follows
   the eligibility gates instead of a second hand-maintained tag table. The gate
   helpers that test membership are `hasDisability` and `hasFunctionalNeed`;
   `Array#some(hasDisability)` is also used by skCognitiveDisability.

   Only literal positive membership checks are safe to infer. Negated checks are
   ignored, and syntax this small parser does not recognize simply leaves a gate
   unmapped (the safe "applies to any" browse default). The three original browse
   mappings remain explicit overrides and win over anything derived. */
const BROWSE_NEEDS = [
  "transitBarrier", "equipment", "nutrition", "medicalTravel", "communication",
  "memorySafety", "sensory", "homeAccess", "careCoordination", "fatiguePain",
];
const BROWSE_NEED_LABEL_KEYS = {
  transitBarrier: "browse.need.transitBarrier",
  equipment: "browse.need.equipment",
  nutrition: "browse.need.nutrition",
  medicalTravel: "browse.need.medicalTravel",
  communication: "browse.need.communication",
  memorySafety: "browse.need.memorySafety",
  sensory: "browse.need.sensory",
  homeAccess: "browse.need.homeAccess",
  careCoordination: "browse.need.careCoordination",
  fatiguePain: "browse.need.fatiguePain",
};
function positiveLiteralHelperValues(source, helper) {
  const out = new Set();
  const direct = new RegExp(`${helper}\\(\\s*(["'])([^"']+)\\1\\s*\\)`, "g");
  for (const match of source.matchAll(direct)) {
    const prefix = source.slice(0, match.index);
    if (!/!\s*(?:\(\s*)*$/.test(prefix)) out.add(match[2]);
  }
  const some = new RegExp(`\\[([^\\]]*)\\]\\.some\\(\\s*${helper}\\s*\\)`, "g");
  for (const match of source.matchAll(some)) {
    for (const literal of match[1].matchAll(/(["'])([^"']+)\1/g)) out.add(literal[2]);
  }
  return [...out];
}
function deriveBrowseRequirementMaps() {
  const disabilities = {};
  const needs = {};
  for (const [gate, req] of Object.entries(REQS)) {
    if (typeof req.met !== "function") continue;
    const source = req.met.toString();
    const gateDisabilities = positiveLiteralHelperValues(source, "hasDisability")
      .filter((value) => value !== "other");
    const gateNeeds = positiveLiteralHelperValues(source, "hasFunctionalNeed")
      .filter((value) => BROWSE_NEEDS.includes(value));
    if (gateDisabilities.length) disabilities[gate] = gateDisabilities;
    if (gateNeeds.length) needs[gate] = gateNeeds;
  }
  return { disabilities, needs };
}
const DERIVED_BROWSE_MAPS = deriveBrowseRequirementMaps();
const DIS_BY_REQ = {
  ...DERIVED_BROWSE_MAPS.disabilities,
  mobility: ["physical", "vision"],
  equipmentNeed: EQUIP_NEED,
  developmental: ["intellectual", "autism"],
};
const NEED_BY_REQ = {
  ...DERIVED_BROWSE_MAPS.needs,
  // Transit services whose own check is not the transit answer.
  riverviewWheelchairRoute: ["transitBarrier"],
  patElephantTripRoute: ["transitBarrier"],
};

/* some benefit URLs are functions of the answers (province-specific) */
const resolveUrl = (u) => (typeof u === "function" ? u(answers) : u);

const TERRITORY_CODES = ["YT", "NT", "NU"];
const knownDirectoryPlace = (code) => COVERED_PROVINCES.includes(code) || TERRITORY_CODES.includes(code);
const hasCoverage = (record, code) => Array.isArray(record?.coverage) && record.coverage.includes(code);

function coverageApplies(record, province = answers.province) {
  if (province === "CA") return hasCoverage(record, "CA");
  if (!knownDirectoryPlace(province)) return true; // No answer, legacy « other », or all locations.
  return hasCoverage(record, "CA") || hasCoverage(record, province);
}

function resultsDirectoryPlace() {
  return answers.province === "other" ? "CA" : answers.province;
}

function directoryScope(entries, place) {
  if (place === "CA") return t("dir.scope.canada");
  if (!knownDirectoryPlace(place)) return t("dir.scope.choose");
  const local = entries.some(entry => hasCoverage(entry, place) && !hasCoverage(entry, "CA"));
  const national = entries.some(entry => hasCoverage(entry, "CA"));
  const key = local ? (national ? "both" : "local") : (national ? "fallback" : "empty");
  return t(`dir.scope.${key}`).replace("{place}", v2PlaceName(place));
}

function coverageLabel(record) {
  const coverage = Array.isArray(record && record.coverage) ? record.coverage : [];
  if (coverage.includes("CA")) return "Canada-wide";
  if (coverage.includes("BC")) return "British Columbia";
  if (coverage.includes("ON")) return "Ontario";
  if (coverage.includes("SK")) return "Saskatchewan";
  if (coverage.includes("MB")) return "Manitoba";
  if (coverage.includes("NB")) return "New Brunswick";
  if (coverage.includes("NS")) return "Nova Scotia";
  if (coverage.includes("PE")) return "Prince Edward Island";
  if (coverage.includes("NL")) return "Newfoundland and Labrador";
  if (coverage.includes("QC")) return "Quebec";
  if (coverage.includes("AB")) return "Alberta";
  const territories = TERRITORY_CODES.filter(code => coverage.includes(code));
  if (territories.length) return territories.map(v2PlaceName).join(", ");
  return "Check service area";
}

/* format the structured value model into a money-forward headline + sub-line */
function valueParts(b) {
  const v = BENEFIT_VALUES[b.id];
  if (!v) return { head: b.amount, sub: "", est: false };
  if (v.excludeFromEstimate) return { head: b.amount, sub: "", est: false };
  // Our own wording around a typed amount follows the page language. Text from the record never changes.
  const fr = LANG === "fr";
  const m = (n) => fr ? v2Money(n) : "$" + Number(n).toLocaleString("en-CA", {
    minimumFractionDigits: Number.isInteger(n) ? 0 : 2,
    maximumFractionDigits: 2,
  });
  const upTo = fr ? "Jusqu’à" : "Up to", perYear = fr ? "/ an" : "/ year", perMonth = fr ? "/ mois" : "/ month";
  let head = "", ours = true;
  if (["services", "coverage", "access", "discount"].includes(v.kind)) {
    head = v.note || b.amount; ours = false;
  } else if (v.monthlyMin && v.monthlyMax && v.monthlyMin !== v.monthlyMax) {
    head = `${m(v.monthlyMin)}–${m(v.monthlyMax)} ${perMonth}`;
  } else if (v.annualMax) {
    const range = v.annualMin && v.annualMin !== v.annualMax ? `${m(v.annualMin)}–${m(v.annualMax)}` : `${upTo} ${m(v.annualMax)}`;
    if (v.kind === "taxCredit") head = `≈ ${range} ${perYear}`;
    else { head = `${range} ${perYear}`; if (v.monthlyMax) head += ` (${m(v.monthlyMax)}/${fr ? "mois" : "mo"})`; }
  } else if (v.monthlyMax) {
    head = `${upTo} ${m(v.monthlyMax)} ${perMonth}`;
  } else { head = v.note || b.amount; ours = false; }
  if (v.year) head += ` · ${v.year}`;

  const subs = [];
  if (v.kind === "taxCredit" && v.note) subs.push(v.note);
  if (v.aside) subs.push(v.aside);
  // In French this line is ours, so it stays apart from the record's own words.
  const life = fr && v.lifetimeMax ? `jusqu’à ${m(v.lifetimeMax)} à vie` : "";
  if (v.lifetimeMax && !fr) subs.push(`up to ${m(v.lifetimeMax)} lifetime`);
  const cash = ["cash", "taxCredit", "grant"].includes(v.kind);
  return { head, sub: subs.join(" · "), est: cash, life, ours: fr && ours };
}

// "What you get" for services and coverage, "How much" for money.
function valueLabelKey(b) {
  return ["services", "coverage", "access", "discount"].includes(BENEFIT_VALUES[b.id]?.kind) ? "g2.whatYouGet" : "g2.howMuch";
}

// Separate the headline from its context at display time, without changing the record.
/* "Maximum" only where the record has a set maximum or says "up to". A flat amount is not a maximum. */
function saysMaximum(b, head) {
  const v = BENEFIT_VALUES[b.id] || {};
  if (!head.includes("$") || v.fixed) return false; // fixed: everyone who gets it gets the same amount
  // "$150 per person, up to $450 per family": the first amount is flat, so the tag would be wrong.
  if (/^[^$]*(?:up to|maximum|jusqu)/i.test(head)) return true;
  return !!(v.annualMax || v.monthlyMax);
}
function cardValue(b) {
  const { head, sub, est, life, ours } = valueParts(b);
  const label = valueLabelKey(b), service = label === "g2.whatYouGet";
  const capital = (text) => text.charAt(0).toLocaleUpperCase(recLang(b)) + text.slice(1);
  const divider = head.indexOf(" — ");
  const value = divider < 0 ? head : head.slice(0, divider);
  const note = divider < 0 ? "" : capital(head.slice(divider + 3));
  const currency = /^(?:(?:≈\s*)?(?:(?:Living allowance )?Up to |Maximum )?\$\d+(?:,\d{3})*(?:\.\d+)?(?:(?:–| to | or )\$\d+(?:,\d{3})*(?:\.\d+)?)?|\d[\d   ,]*\s\$)(?=\s|[/,;.)]|$)/i;
  const frenchMoney = /^(?:≈\s)?(?:Jusqu’à\s)?\d[\d\s,]*\$(?:–\d[\d\s,]*\$)?/;
  const amount = service ? "" : (value.match(ours ? frenchMoney : currency)?.[0] || "");
  const period = amount && value.slice(amount.length).trim().replace(/^\/\s*(year|month|mois|mo|an)\b/, (_, unit) => t(`g2.per.${unit[0] === "m" ? "month" : "year"}`));
  const A = recAttr(b), own = ours ? "" : A;
  const under = ours ? [[period, own], [sub, A]] : [[[period, sub].filter(Boolean).join(" · "), A]];
  return `<span class="value-label">${t(label)}</span>
    <span class="amount${amount ? " amount-money" : ""}"><span${own}>${reqEscape(capital(amount || value))}</span>${est && saysMaximum(b, head) ? `<span class="amount-tag">${icon("info")}${t("g2.publishedMax")}</span>` : ""}</span>
    ${[...under, [note, A], [life, ""]].filter(([line]) => line).map(([line, lang]) => `<span class="amount-sub"${lang}>${reqEscape(line)}</span>`).join("")}`;
}

const money = (n) => LANG === "fr" ? v2Money(Math.round(n)) : "$" + Math.round(n).toLocaleString("en-CA");

function difficultyInfo(d) {
  d = d || 3;
  const label = d <= 2 ? "Easy" : d === 3 ? "Medium" : "Hard";
  const cls = d <= 2 ? "easy" : d === 3 ? "med" : "hard";
  return { label, cls, dots: "●".repeat(d) + "○".repeat(5 - d) };
}
function metaRow(b) {
  const meta = BENEFIT_META[b.id];
  if (!meta) return "";
  const di = difficultyInfo(meta.difficulty);
  return `<div class="bmeta">
    <span class="bm-diff ${di.cls}"><span class="dots">${di.dots}</span>${di.label}</span>
    ${meta.effort ? `<span class="bm"><b>Apply:</b> ${meta.effort}</span>` : ""}
    ${meta.wait ? `<span class="bm"><b>Wait:</b> ${meta.wait}</span>` : ""}
  </div>`;
}
/*
 * This is an editorial ordering aid, not an official recommendation or a
 * substitute for urgency or deadlines. The score combines an ease term derived
 * from BENEFIT_META.difficulty (the documented scale is 1 for easy through 5
 * for hard) with a value term derived from BENEFIT_VALUES. The final calculation
 * is value * 1.4 + ease.
 *
 * All eight constants in that calculation and its inputs — 6, 1000, 14, 100,
 * 12000, 8, 3 and 1.4 — are editorial. They were chosen by hand, no rationale
 * for them is recorded anywhere in this repository, and they have never been
 * validated against representative user profiles.
 *
 * That choice has a visible consequence in the current catalogue. Ease spans
 * only 1–5, while the weighted value contribution reaches about 19.6, so any
 * programme with a dollar value outranks programmes scored on ease alone. 86%
 * of the catalogue scores on ease alone, which means the former ease-only claim
 * describes the bulk of the list but not its top. cpp-disability is the worked
 * example: it has the hardest difficulty (5), giving it ease 1, yet ranks third
 * overall.
 *
 * Validating or replacing these weights is the remaining work for TaskView #68.
 * Before any re-weighting, the owner must specify a representative profile set,
 * recorded hypotheses, a validation method and an objective threshold. The
 * DATA-51 guard inside the function is part of this boundary: values flagged
 * excludeFromEstimate are display-only and deliberately do not shift ordering,
 * and wiring value into priority was deferred to this work.
 */
function priorityScore(b) {
  const v = BENEFIT_VALUES[b.id] || {};
  const meta = BENEFIT_META[b.id] || {};
  const ease = 6 - (meta.difficulty || 3);
  // DATA-51: values flagged excludeFromEstimate are typed for display only and
  // must not shift priority ordering; wiring value into priority is deferred to
  // the priority/UX work. This preserves todays ordering exactly (dtc/aish/adap
  // already scored ease-only, and BC benefits had no entry = ease-only).
  if (v.excludeFromEstimate) return ease;
  let value = 0;
  if (v.annualMax) value += Math.min(v.annualMax / 1000, 14);
  else if (v.monthlyMax) value += Math.min(v.monthlyMax / 100, 14);
  if (v.lifetimeMax) value += Math.min(v.lifetimeMax / 12000, 8);
  if (["services", "coverage"].includes(v.kind)) value += 3;
  return value * 1.4 + ease;
}

function renderMoneyBand(ready, almost) {
  if (!ready.length && !almost.length) return "";

  // Only READY benefits can contribute a figure. Conditional matches have at
  // least one unanswered gate, so neither annual nor lifetime values are shown.
  const readyVals = ready.map((e) => BENEFIT_VALUES[e.b.id]).filter(Boolean);
  const annualTotal = readyVals.filter((v) => ["cash", "grant", "taxCredit"].includes(v.kind) && !v.excludeFromEstimate && v.annualMax).reduce((s, v) => s + v.annualMax, 0);
  const lifetime = readyVals.find((v) => v.lifetimeMax && !v.excludeFromEstimate);
  const round100 = (n) => Math.round(n / 100) * 100;
  const extras = [];
  if (lifetime) extras.push(t("mb.lifetime").replace("{amount}", money(lifetime.lifetimeMax)));

  if (annualTotal > 0) {
    return `
  <div class="money-band">
    <div class="mb-head">
      <span class="mb-badge">${icon("money")}</span>
      <div>
        <div class="mb-total">${t("mb.upTo").replace("{amount}", `<b>~${money(round100(annualTotal))}</b>`)}</div>
        <div class="mb-sub">${t("mb.readySub")}${extras.length ? " · " + extras.join(" · ") : ""}</div>
      </div>
    </div>
    ${matchStatusNote("ready")}
    <p class="mb-caveat">${t("mb.caveat")}</p>
  </div>`;
  }

  // No figure to show: render nothing. An empty "no estimate" band only added
  // reading load above the programs (site audit 2026-10, DECISION.md).
  return "";
}

/* Apply-button text. A record without its own label gets one that is always
   true: where the link goes, not a promise that it opens an application form
   (site audit 2026-10, C-CONTENT-TRUST P2-16). */
function applyLabel(b) {
  if (b.applyText) return b.applyText;
  try {
    const host = new URL(resolveUrl(b.applyUrl)).hostname.replace(/^www2?\./, "");
    return `Open the official page on ${host}`;
  } catch { return t("af.applyGeneric"); }
}

/* "Abbreviations on this page": GLOSSARY terms that appear in this program's
   text (data.js glossaryTermsFor). Closed by default; English-only. */
function glossaryBlock(b) {
  const terms = typeof glossaryTermsFor === "function" ? glossaryTermsFor(b) : [];
  if (!terms.length) return "";
  return guideRow(b, "abbr", "Abbreviations on this page", `<dl class="glossary-list">${terms.map(([a, e]) => `<div><dt><abbr title="${reqEscape(e)}">${reqEscape(a)}</abbr></dt><dd>${reqEscape(e)}</dd></div>`).join("")}</dl>`, { cls: "guide-glossary" }).replace("<details ", '<details lang="en" ');
}

function statusFor(id, now = new Date()) {
  return AbilityFinderProgramStatus.programStatus(id, now, BENEFIT_STATUS[id], BENEFIT_DATES[id], LANG);
}
function statusBadge(b) {
  const s = statusFor(b.id);
  if (!s) return "";
  const replacement = s.replacedBy && (view === "browse" ? browseRecords() : BENEFITS).find(item => item.id === s.replacedBy);
  const record = BENEFIT_STATUS[b.id];
  const lang = record && (record.text === s.text || record.after?.text === s.text) ? recLang(b) : LANG;
  const link = replacement ? ` <a href="/guides/${guideSlug(replacement)}">${reqEscape(replacement.name)}</a>` : "";
  return `<p class="status-badge status-${reqEscape(s.state)}" lang="${lang}">${icon("clock")}${reqEscape(s.text)}${link}</p>`;
}

/* -------------------------------------------------------------- engine */
function evaluate(benefit, scopedConfirmations = confirmedFacts) {
  let checkedFacts = false;
  const needs = [];
  const reasons = [];
  let reasonLang;
  for (const key of benefit.requires) {
    const req = REQS[key];
    // Fail closed: a requirement key with no definition (a typo in data.js)
    // must never silently drop a gate and produce a false "Matches your answers".
    if (!req) {
      console.error(`AbilityFinder: unknown requirement "${key}" on ${benefit.id}`);
      needs.push({ key, text: "We could not check one requirement. Read the official page to confirm." });
      continue;
    }
    if (req.met()) continue;
    const fixed = typeof req.fixed === "function" ? req.fixed() : req.fixed;
    if (!fixed && AbilityFinderState.confirmedGatePasses(benefit.id, key, scopedConfirmations)) {
      checkedFacts = true;
      continue;
    }
    if (fixed) {
      if (!reasons.length) reasonLang = req.lang;
      reasons.push(typeof req.unmet === "function" ? req.unmet() : req.unmet);
    } else {
      let text = typeof req.unmet === "function" ? req.unmet() : req.unmet;
      if (key === "dtc" && answers.dtc === "unsure") {
        text = "This needs Disability Tax Credit approval. If you are not sure whether you have it, check your CRA account or apply.";
      }
      const useCue = !(key === "dtc" && answers.dtc === "unsure");
      const pickTerritory = key === "federalStudentGrantArea" && answers.province === "other";
      needs.push({ key, text, action: req.action, lang: pickTerritory ? LANG : req.lang,
        short: pickTerritory ? text : useCue ? req.short : undefined,
        who: pickTerritory ? ["you"] : useCue ? req.who : undefined,
        ...(pickTerritory ? { editResidency: true } : {}) });
    }
  }
  if (reasons.length) return { status: "no", needs, reasons, reasonLang };
  if (needs.length) return { status: "almost", needs, reasons };
  return { status: "ready", needs, reasons, checkedFacts };
}

/* =============================================================================
   WIZARD STEPS  (questions only — the intro is now the landing page)
   ========================================================================== */
const STEPS = [
  {
    id: "forWho", type: "single", kicker: "Getting started",
    q: "Who are we finding benefits for?",
    help: "This tailors everything to the right person.",
    key: "forWho",
    options: [
      { value: "self", label: "Myself" },
      { value: "child", label: "My child" },
      { value: "family", label: "Another family member", sub: "a partner, parent, sibling or someone you care for" },
    ],
    onPick(v, previous) {
      // Relationship does not establish age. A person's child may be 4, 14, or
      // 40, and the exact band materially changes eligibility.
      if (previous !== v) {
        answers.ageBand = null;
        answers.ageGroup = null;
        answers.situation = [];
        answers.functionalNeeds = [];
      }
    },
  },
  {
    id: "disabilities", type: "multi", kicker: "Your disability",
    q: () => (answers.forWho === "self" ? "Which of these apply to you?" : `Which of these apply to ${subj()}?`),
    help: "Pick all that fit — you can choose more than one. This is private. We do not receive your answers.",
    sideNote: {
      topic: "disabilities",
      label: "Not sure which one to pick?",
      sub: "You don't need a diagnosis — read this first",
    },
    key: "disabilities",
    options: DISABILITIES.map(o => o.value === "other" ? { ...o, sub: "Pick this if nothing else fits." } : o),
  },
  {
    id: "age", type: "single", kicker: "Age",
    q: () => (answers.forWho === "self" ? "How old are you?" : `How old is ${subj()}?`),
    help: "Choose the closest range. These eight cutoffs keep child, transition-age, adult and senior programs from being mixed together.",
    key: "ageBand",
    options: AGE_BANDS,
    onPick(v, previous) {
      answers.ageGroup = ageGroupForBand(v);
      if (previous !== v) {
        answers.situation = [];
        answers.functionalNeeds = [];
      }
    },
  },
  {
    id: "disabilityVerified", type: "single", kicker: "Documentation",
    q: () => `Has a qualified professional documented ${poss()} disability or functional limitation?`,
    help: "This does not decide whether someone is disabled. It prevents programs that require professional verification from being shown as ready before that step is complete.",
    sideNote: {
      topic: "documentation",
      label: "Not sure what counts as documented?",
      sub: "See which records count and how to check",
    },
    key: "disabilityVerified",
    options: [
      { value: "yes", label: "Yes, it is documented" },
      { value: "no", label: "No, not yet" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    id: "autismDiagnosis", type: "single", kicker: "A required detail",
    q: () => answers.forWho === "self"
      ? "Do you have an autism diagnosis that meets provincial assessment standards?"
      : `Does ${subj()} have an autism diagnosis that meets provincial assessment standards?`,
    help: "A diagnosis is required for the current BC Autism Funding programs. It does not guarantee approval for other benefits.",
    sideNote: {
      topic: "autismAssessment",
      label: "Not sure whether the assessment counts?",
      sub: "See what document to look for",
    },
    key: "autismDiagnosis",
    skipIf: () => !hasDisability("autism"),
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No / not yet" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    // DYNAMIC — only if autism / intellectual selected (drives PDD eligibility)
    id: "onset", type: "single", kicker: "A bit more",
    q: "Did this begin before age 18?",
    help: "Some provincial programs (like PDD in Alberta) are specifically for developmental disabilities that started in childhood.",
    key: "onsetBefore18",
    skipIf: () => !(hasDisability("autism") || hasDisability("intellectual")),
    options: [
      { value: true, label: "Yes, it began in childhood" },
      { value: false, label: "No, it started as an adult" },
    ],
  },
  {
    // DYNAMIC — only if a physical/mobility condition is selected
    id: "mobilityQ", type: "single", kicker: "A bit more",
    q: () => `${who().canQ} comfortably walk about 50 metres (half a block)?`,
    help: () => `This helps show whether an accessible parking placard may apply to ${who().them}. The program decides.`,
    key: "canWalkFar",
    skipIf: () => !hasDisability("physical"),
    options: [
      { value: true, label: "Yes, usually fine" },
      { value: false, label: "No, that's difficult or impossible" },
    ],
  },
  {
    id: "functionalNeeds", type: "multi", kicker: "How daily life is affected",
    q: () => `Which of these are true for ${subj()}?`,
    help: "Pick only what applies. These functional details are more important than a diagnosis for many programs.",
    sideNote: {
      topic: "functionalNeeds",
      label: "Not sure which daily-life answer fits?",
      sub: "Read plain examples before deciding",
    },
    key: "functionalNeeds",
    options: () => {
      const childOptions = isUnder18() ? [
        { value: "childHighNeeds", icon: "family", label: "Has very high or complex developmental support needs" },
        { value: "childThreeAdls", icon: "help", label: "Depends on help with at least 3 of eating, dressing, toileting and washing" },
      ] : [];
      const adultOptions = ageIn("18", "19to59", "60to64", "65plus") ? [
        { value: "dailyLiving", icon: "help", label: "Needs significant help, supervision, an assistive device or service animal for daily activities" },
      ] : [];
      return [
        ...childOptions,
        ...adultOptions,
        { value: "transitBarrier", icon: "transit", label: "Cannot use regular public transit without assistance for some or all trips" },
        { value: "equipment", icon: "health", label: "Needs disability-related medical equipment or supplies" },
        { value: "nutrition", icon: "health", label: "Needs a medically prescribed special diet or nutritional products" },
        { value: "medicalTravel", icon: "transit", label: "Must travel outside the community for essential medical care" },
        { value: "communication", icon: "speech", label: "Needs help communicating, understanding others, or being understood" },
        { value: "memorySafety", icon: "braininjury", label: "Needs prompting or supervision because memory, judgment, or safety is affected" },
        { value: "sensory", icon: "autism", label: "Needs sensory or behavioural support to take part safely in daily activities" },
        { value: "homeAccess", icon: "physical", label: "Needs disability-related changes to the home for access or safety" },
        { value: "careCoordination", icon: "compass", label: "Needs help organizing medication, appointments, forms, or services" },
        { value: "fatiguePain", icon: "chronic", label: "Pain, fatigue, seizures, or changing symptoms regularly limit daily activities" },
        { value: "none", icon: "none", label: "None of these" },
        { value: "unsure", icon: "help", label: "I'm not sure" },
      ];
    },
    exclusive: ["none", "unsure"],
  },
  {
    id: "residency", type: "single", kicker: "About you",
    q: () => BC_ENABLED ? `Where ${who().doQ.toLowerCase()} live?` : `${who().doQ} live in Alberta?`,
    help: SCOPE_RESIDENCY_HELP,
    key: "province",
    options: () => [
      { value: "AB", label: BC_ENABLED ? "Alberta" : "Yes, I live in Alberta" },
      ...(BC_ENABLED ? [{ value: "BC", label: "British Columbia" }] : []),
      ...(ON_ENABLED ? [{ value: "ON", label: "Ontario" }] : []),
      ...(SK_ENABLED ? [{ value: "SK", label: "Saskatchewan" }] : []),
      ...(MB_ENABLED ? [{ value: "MB", label: "Manitoba" }] : []),
      ...(NB_ENABLED ? [{ value: "NB", label: "New Brunswick" }] : []),
      ...(NS_ENABLED ? [{ value: "NS", label: "Nova Scotia" }] : []),
      ...(PE_ENABLED ? [{ value: "PE", label: "Prince Edward Island" }] : []),
      ...(NL_ENABLED ? [{ value: "NL", label: "Newfoundland and Labrador" }] : []),
      ...(QC_ENABLED ? [{ value: "QC", label: "Quebec" }] : []),
      ...[["YT", "Yukon"], ["NT", "Northwest Territories"], ["NU", "Nunavut"]].map(([value, label]) => ({ value, label })),
      // For people who would rather not say. "other" is the code older saves already hold.
      { value: "other", label: t("res.nationalOnly"), sub: t("res.nationalOnlySub") },
    ],
    onPick(v, previous) {
      const shared = SHARED_CITIES[answers.city];
      // The same name in another province usually means a different town.
      if (!(CITIES_BY_PROVINCE[v] || []).includes(answers.city)
        || (v !== previous && !(shared?.includes(previous) && shared.includes(v)))) answers.city = null;
    },
  },
  {
    id: "msp", type: "single", kicker: "British Columbia health coverage",
    q: () => `${who().areQ} enrolled in B.C.'s Medical Services Plan (MSP)?`,
    help: "Fair PharmaCare and the At Home Program require MSP enrolment.",
    sideNote: {
      topic: "msp",
      label: "Not sure whether MSP is active?",
      sub: "How to check your B.C. coverage",
    },
    key: "msp",
    skipIf: () => answers.province !== "BC",
    options: [
      { value: "yes", label: "Yes" },
      { value: "no", label: "No" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    id: "bcAssistance", type: "single", kicker: "British Columbia assistance",
    q: () => `Which B.C. assistance status applies to ${subj()}?`,
    help: "Several health, transport and income programs require an existing assistance status. Pick the closest answer; each guide lists the full exceptions.",
    sideNote: {
      topic: "bcAssistance",
      label: "Not sure which assistance status applies?",
      sub: "Understand PWD and where to check",
    },
    key: "bcAssistance",
    skipIf: () => answers.province !== "BC",
    options: [
      { value: "pwd", label: "PWD designation or disability assistance" },
      { value: "other", label: "Other qualifying assistance, care or protected status" },
      { value: "none", label: "None of these" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    id: "circumstances", type: "multi", kicker: "A few specific programs",
    q: () => `Which of these are true for ${subj()}?`,
    help: "These answers prevent vehicle, property and recent-graduate programs from appearing when they cannot apply.",
    sideNote: {
      topic: "circumstances",
      label: "Not sure about ownership or dates?",
      sub: "See exactly what each choice is asking",
    },
    key: "circumstances",
    skipIf: () => answers.province !== "BC",
    options: [
      { value: "homeowner", icon: "family", label: "Owns and lives in a home" },
      { value: "vehicleOwner", icon: "transit", label: "Owns, leases or has an ownership interest in a vehicle" },
      { value: "recentGraduate", icon: "student", label: "Graduated from post-secondary within the last 3 years" },
      { value: "none", icon: "none", label: "None of these" },
      { value: "unsure", icon: "help", label: "I'm not sure" },
    ],
    exclusive: ["none", "unsure"],
  },
  {
    id: "citizen", type: "single", kicker: "About you",
    q: () => `${who().areQ} a Canadian citizen or permanent resident?`,
    help: "Most government benefits require this.",
    key: "citizenPR",
    options: [
      { value: true, label: "Yes" },
      { value: false, label: "No / not yet" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    id: "dtc", type: "single", kicker: "A federal tax credit",
    q: () => `${who().areQ} approved for the Disability Tax Credit (DTC)?`,
    help: "DTC approval is required for several federal programs, but not for every disability benefit. If you don't have it, we'll show you the official application guide.",
    key: "dtc",
    options: () => [
      { value: "yes", label: answers.forWho === "self" ? "Yes, I'm approved" : "Yes, approved" },
      { value: "no", label: "No, not yet" },
      { value: "unsure", label: "I'm not sure what that is" },
    ],
    // Answering "not sure" and moving on costs someone the single biggest
    // benefit in the app. Give them a way to actually find out, right here.
    sideNote: {
      topic: "dtc",
      label: "Not sure if you have it?",
      sub: "How to check in 2 minutes",
    },
  },
  {
    // Site audit 2026-10 ("already get" question). Presentation only: a program the person says
    // they already get is listed as "You already get this" instead of as a
    // program to check. It never changes evaluate() or any other match.
    id: "receives", type: "multi", kicker: "Benefits you already get",
    q: () => `${who().doQ} already get any of these?`,
    help: "Optional — you can skip this. Programs you already get are listed as “You already get this” instead of as something to check. This does not change any other result.",
    key: "receives",
    optional: true,
    keepsFacts: true,
    skipIf: () => answers.ageGroup === "child",
    options: () => [
      ...receivesChoices(answers.province).map((o) => ({ value: o.value, icon: "money", label: o.label })),
      { value: "none", icon: "none", label: "None of these" },
      { value: "unsure", icon: "help", label: "I'm not sure" },
    ],
    exclusive: ["none", "unsure"],
  },
  {
    id: "situation", type: "multi", kicker: "Your situation",
    q: () => `What best describes ${poss()} situation right now?`,
    help: "Pick all that apply — this opens up work & school supports.",
    key: "situation",
    options: () => {
      // A pre-v39 in-progress session can contain the old broad child age but
      // no exact age band. Never fall through to adult-only choices while that
      // session is being repaired; give it regular-school choices and route the
      // person back to the missing age question on restore (see loadState()).
      if (!answers.ageBand && answers.ageGroup === "child") return [
        { value: "childcare", icon: "family", label: "In child care or preschool" },
        { value: "elementary", icon: "student", label: "In elementary or middle school" },
        { value: "secondary", icon: "student", label: "In junior high or high school" },
        { value: "none", icon: "none", label: "Not currently in school or child care" },
      ];
      if (answers.ageBand === "under6") return [
        { value: "childcare", icon: "family", label: "In child care or preschool" },
        { value: "none", icon: "none", label: "Not in child care or preschool" },
      ];
      if (answers.ageBand === "6to11") return [
        { value: "elementary", icon: "student", label: "In elementary school" },
        { value: "none", icon: "none", label: "Not currently in school" },
      ];
      if (["12to15", "16to17"].includes(answers.ageBand)) {
        const teen = [
          { value: "secondary", icon: "student", label: "In junior high or high school" },
          { value: "working", icon: "working", label: "Working / have a job" },
          { value: "looking", icon: "looking", label: "Looking for work or training" },
          { value: "none", icon: "none", label: "None of these" },
        ];
        return answers.ageBand === "16to17"
          ? teen
          : teen.filter((option) => !["working", "looking"].includes(option.value));
      }
      const adultOptions = [
        ...(answers.ageBand === "18"
          ? [{ value: "secondary", icon: "student", label: "In junior high or high school" }]
          : answers.ageBand === "19to59"
            ? [{ value: "secondary", icon: "student", label: "Age 19 and still attending high school through grade 12" }]
            : []),
        { value: "student", icon: "student", label: "In post-secondary school" },
        { value: "working", icon: "working", label: "Working / have a job" },
        { value: "looking", icon: "looking", label: "Looking for work or training" },
        { value: "unableToWork", icon: "unable", label: () => `A disability stops ${answers.forWho === "self" ? "me" : subj()} from working` },
        { value: "none", icon: "none", label: "None of these" },
      ];
      return adultOptions;
    },
    exclusive: "none",
  },
  {
    id: "income", type: "single", kicker: "Your household",
    q: "Roughly, what's your household income?",
    help: "Some money benefits are for lower incomes. Your browser saves this rough category so you can come back later. It is never sent to us.",
    key: "income",
    options: [
      { value: "low", label: "Lower income", sub: "Under ~$35,000" },
      { value: "moderate", label: "Middle income", sub: "~$35,000–$80,000" },
      { value: "high", label: "Higher income", sub: "Over ~$80,000" },
      { value: "unsure", label: "I'm not sure" },
    ],
  },
  {
    id: "city", type: "select", kicker: "Your community",
    q: () => `Which city or town ${who().doQ.toLowerCase()} live in or near?`,
    // Honest where no local program is listed yet (e.g. PEI): the town still finds local
    // 2-1-1 help and nearby practitioners, but there are no city discounts to unlock.
    help: () => provinceHasLocalPrograms(answers.province)
      ? "Unlocks local transit and recreation discounts. Start typing to find yours."
      : `We don't list city programs for ${PROVINCE_NAME[answers.province] || "your province"} yet. Your town still helps us point you to local 2-1-1 help and nearby practitioners.`,
    key: "city",
    placeholder: "Choose your city or town…",
    /* Skip when the province has no municipal list yet. Ontario went live with
       province-level records only, so CITIES_BY_PROVINCE.ON is empty; without this
       an Ontario resident was asked to choose a city from an empty dropdown and
       could not answer. Keyed on the list being empty rather than on the province
       name, so the step reappears by itself once Ontario municipalities are added. */
    skipIf: () =>
      !COVERED_PROVINCES.includes(answers.province) ||
      (answers.province === "BC" && !BC_ENABLED) ||
      (answers.province === "SK" && !SK_ENABLED) ||
      (answers.province === "MB" && !MB_ENABLED) ||
      (answers.province === "NB" && !NB_ENABLED) ||
      (answers.province === "NS" && !NS_ENABLED) ||
      (answers.province === "PE" && !PE_ENABLED) ||
      (answers.province === "NL" && !NL_ENABLED) ||
      (answers.province === "QC" && !QC_ENABLED) ||
      (CITIES_BY_PROVINCE[answers.province] || []).length === 0,
    options: ALBERTA_CITIES, // replaced at render time by the province's list
  },
];

/* the city list depends on the chosen province */
const stepOptions = (step) =>
  step.id === "city"
    ? (CITIES_BY_PROVINCE[answers.province] || [])
    // options may be a function so labels can address the right person
    : typeof step.options === "function"
      ? step.options()
      : step.options;

/* Choices for the "already get" question. Each value is the benefit record id.
   Province-specific programs are offered only for that province. */
const RECEIVES_OPTIONS = [
  { value: "aish", province: "AB", label: "AISH (Assured Income for the Severely Handicapped)" },
  { value: "adap", province: "AB", label: "ADAP (Alberta Disability Assistance Program)" },
  { value: "bc-disability-assistance-pwd", province: "BC", label: "B.C. disability assistance (PWD)" },
  { value: "odsp", province: "ON", label: "ODSP (Ontario Disability Support Program)" },
  { value: "sk-said", province: "SK", label: "SAID (Saskatchewan Assured Income for Disability)" },
  { value: "mb-supports-persons-disabilities", province: "MB", label: "Manitoba Supports for Persons with Disabilities (MSPD)" },
  { value: "mb-eia", province: "MB", label: "EIA (Employment and Income Assistance)" },
  { value: "nb-social-assistance", province: "NB", label: "Social Assistance (including Extended Benefits)" },
  { value: "nb-disability-support-program", province: "NB", label: "Disability Support Program" },
  { value: "ns-income-assistance", province: "NS", label: "Employment Support and Income Assistance (ESIA)" },
  { value: "ns-disability-support-program", province: "NS", label: "Disability Support Program (Flex or Independent Living Support)" },
  { value: "pe-social-assistance", province: "PE", label: "Social Assistance" },
  { value: "pe-accessability-supports", province: "PE", label: "AccessAbility Supports (including Assured Income)" },
  { value: "nl-income-support", province: "NL", label: "Income Support" },
  { value: "nl-disability-benefit", province: "NL", label: "Newfoundland and Labrador Disability Benefit" },
  { value: "qc-solidarite-sociale", province: "QC", label: "Programme de solidarité sociale" },
  { value: "qc-revenu-base", province: "QC", label: "Programme de revenu de base" },
  { value: "qc-aide-sociale", province: "QC", label: "Programme d’aide sociale" },
  { value: "yt-social-assistance", province: "YT", label: "Social Assistance" },
  { value: "yt-supplementary-allowance", province: "YT", label: "Yukon Supplementary Allowance" },
  { value: "nt-income-assistance-disability", province: "NT", label: "Income Assistance for Seniors and Persons with Disabilities" },
  { value: "nt-income-assistance", province: "NT", label: "Income Assistance" },
  { value: "nu-income-assistance", province: "NU", label: "Income Assistance" },
  { value: "cpp-disability", label: "CPP disability benefit" },
];
const receivesChoices = (province) => RECEIVES_OPTIONS.filter((o) => !o.province || o.province === province);
/* Benefit ids the answer model says the person already gets. Stale picks (a
   province or age change after answering) are dropped, never trusted. */
function receivedIds(model = answers) {
  if (model.ageGroup === "child" || !Array.isArray(model.receives)) return [];
  const allowed = new Set(receivesChoices(model.province).map((o) => o.value));
  return model.receives.filter((v) => allowed.has(v));
}

const visibleSteps = () => STEPS.filter((s) => !(s.skipIf && s.skipIf()));

const BROWSE_LEVELS = [
  { key: "all", label: "All levels" },
  { key: "Federal", label: "Federal" },
  { key: "Alberta", label: "Alberta" },
  { key: "British Columbia", label: "British Columbia" },
  ...(ON_ENABLED ? [{ key: "Ontario", label: "Ontario" }] : []),
  ...(SK_ENABLED ? [{ key: "Saskatchewan", label: "Saskatchewan" }] : []),
  ...(MB_ENABLED ? [{ key: "Manitoba", label: "Manitoba" }] : []),
  ...(NB_ENABLED ? [{ key: "New Brunswick", label: "New Brunswick" }] : []),
  ...(NS_ENABLED ? [{ key: "Nova Scotia", label: "Nova Scotia" }] : []),
  ...(PE_ENABLED ? [{ key: "Prince Edward Island", label: "Prince Edward Island" }] : []),
  ...(NL_ENABLED ? [{ key: "Newfoundland and Labrador", label: "Newfoundland and Labrador" }] : []),
  ...(QC_ENABLED ? [{ key: "Quebec", label: "Quebec" }] : []),
  { key: "Yukon", label: "Yukon" },
  { key: "Northwest Territories", label: "Northwest Territories" },
  { key: "Nunavut", label: "Nunavut" },
  { key: "local", label: "Local / city" },
];

/* changeIndex.js has the newest update number and, for each program, its latest one. The
   words are in changelog.js, loaded only when there is something to show. */
const collectProgramChanges = () => AbilityFinderProgramChanges.collect(DATA_CHANGELOG, CATALOGUE_INDEX.map(row => row[0]));
const PROGRAM_CHANGE_DATA = typeof AF_CHANGE_INDEX !== "undefined" ? { watermark: AF_CHANGE_INDEX.watermark, changes: null }
  : typeof AbilityFinderProgramChanges !== "undefined" ? collectProgramChanges()
  // No index means no notices or new baselines. Preserve existing review markers
  // during validation rather than rejecting them against a fabricated zero.
  : { watermark: Number.MAX_SAFE_INTEGER, changes: [] };
let programChanges = null;

const PERSISTENCE_SELECTIONS = {
  programChangeWatermark: PROGRAM_CHANGE_DATA.watermark,
  disabilities: DISABILITIES.map((item) => item.value),
  ageBands: AGE_BANDS.map((item) => item.value),
  situations: ["childcare", "elementary", "secondary", "student", "working", "looking", "unableToWork", "none"],
  functionalNeeds: ["childHighNeeds", "childThreeAdls", "dailyLiving", "transitBarrier", "equipment", "nutrition", "medicalTravel", "communication", "memorySafety", "sensory", "homeAccess", "careCoordination", "fatiguePain", "none", "unsure"],
  circumstances: ["homeowner", "vehicleOwner", "recentGraduate", "none", "unsure"],
  receives: [...RECEIVES_OPTIONS.map((o) => o.value), "none", "unsure"],
  provinces: [...STEPS.find((step) => step.key === "province").options().map((item) => item.value)],
  cities: [...ALBERTA_CITIES, ...(BC_ENABLED ? BC_CITIES : []), ...(ON_ENABLED ? ON_CITIES : []), ...(SK_ENABLED ? SK_CITIES.filter((c) => !ALBERTA_CITIES.includes(c)) : []), ...(MB_ENABLED ? MB_CITIES : []), ...(NB_ENABLED ? NB_CITIES : []), ...(NS_ENABLED ? NS_CITIES : []), ...(PE_ENABLED ? PE_CITIES : []), ...(NL_ENABLED ? NL_CITIES : []), ...(QC_ENABLED ? QC_CITIES : []), ...YT_CITIES, ...NT_CITIES, ...NU_CITIES],
  citiesByProvince: { AB: ALBERTA_CITIES, BC: BC_ENABLED ? BC_CITIES : [], ON: ON_ENABLED ? ON_CITIES : [], SK: SK_ENABLED ? SK_CITIES : [], MB: MB_ENABLED ? MB_CITIES : [], NB: NB_ENABLED ? NB_CITIES : [], NS: NS_ENABLED ? NS_CITIES : [], PE: PE_ENABLED ? PE_CITIES : [], NL: NL_ENABLED ? NL_CITIES : [], QC: QC_ENABLED ? QC_CITIES : [], YT: YT_CITIES, NT: NT_CITIES, NU: NU_CITIES },
  browseLevels: BROWSE_LEVELS.map((level) => level.key),
  browseNeeds: BROWSE_NEEDS,
  benefitIds: CATALOGUE_INDEX.map(row => row[0]),
  topicIds: AbilityFinderTopicIndex.IDS,
  topicTickIds: AbilityFinderTopicIndex.TICK_IDS,
  progressStages: STAGES.map((stage) => stage.key),
  renewalKinds: Object.fromEntries(Object.entries(BENEFIT_RENEWALS)
    .filter(([, rule]) => rule.kind !== "none").map(([id, rule]) => [id, rule.kind])),
};

/* =============================================================================
   PERSISTENCE + HISTORY
   ========================================================================== */
const stateChanges = new AbilityFinderState.StateChangeEmitter();

function persistentState() {
  return AbilityFinderState.buildPersistedState({
    // A half-made edit is never saved: what is stored stays as it was until Done.
    answers: editBefore ? editBefore.answers : answers,
    confirmedFacts: editBefore ? editBefore.confirmedFacts : confirmedFacts, view, stepIndex, detailId,
    topicId, topicTicks, detailFrom, progress, progressDates, progressLog, renewals, appsOnlyNext, groupMode,
    browseQuery, browseTheme, browseLevel, browseDis, browseNeed, a11y, lang: LANG,
    helpTopic, helpReturnStep, programChanges,
    theme: document.documentElement.getAttribute("data-theme"), askConsent,
    validSelections: PERSISTENCE_SELECTIONS,
  });
}

// Another tab saved a newer full snapshot. Never overwrite it with stale answers: this
// tab stops saving and says so, until the person reloads to get the newer record.
let saveConflict = false;
let resetFailed = false;
async function saveState() {
  let saved = false;
  try { saved = !saveConflict && await AbilityFinderDB.saveState(persistentState()); }
  catch { /* A refused write is still a failed save. */ }
  if (!saved && AbilityFinderDB.lastWriteConflict) saveConflict = true;
  storageNotice(!saved);
  return saved;
}

// Say so when this browser refuses to keep anything, instead of losing work on reload.
let storageBlocked = false;
function storageNotice(blocked = storageBlocked) {
  storageBlocked = blocked;
  let note = document.getElementById("storageNote");
  if (!blocked && !saveConflict && !resetFailed) { note?.remove(); return; }
  if (note && saveConflict && !note.querySelector("button")) { note.remove(); note = null; }
  if (!note) {
    note = document.createElement("div");
    note.id = "storageNote"; note.className = `storage-note${saveConflict ? " save-conflict" : ""}`;
    note.setAttribute("role", saveConflict ? "alert" : "status");
    note.append(document.createElement("p"));
    if (saveConflict) {
      const reload = document.createElement("button");
      reload.type = "button"; reload.className = "btn btn-primary";
      reload.addEventListener("click", () => window.location.reload());
      note.append(reload);
    }
    document.getElementById("app")?.before(note);
  }
  const say = (el, text) => { if (el && el.textContent !== text) el.textContent = text; };
  say(note.querySelector("p"), t(resetFailed ? "storage.resetFailed" : saveConflict ? "storage.conflict" : "storage.blocked"));
  say(note.querySelector("button"), t("storage.reload"));
}

function notifyStateChange(reason) {
  stateChanges.emit(reason);
}

stateChanges.subscribe(() => { void saveState(); });

async function loadState() {
  // One-time import protects work saved by releases that used localStorage. The
  // manager deletes those legacy keys only after the IndexedDB write succeeds.
  await AbilityFinderDB.migrateLegacyState(undefined, (legacy) =>
    AbilityFinderState.sanitizeLegacyState(legacy, PERSISTENCE_SELECTIONS));
  const saved = await AbilityFinderDB.loadState({});
  const restored = restoreSnapshot(saved);
  restored.theme = AbilityFinderDisplay.prefs.get("theme", restored.theme);
  restored.a11y.fontScale = AbilityFinderDisplay.prefs.get("fontScale", restored.a11y.fontScale);
  applyRestored(restored);
}

/* Never show results, or a later question, before the earlier questions are answered. */
function guardRoute() {
  // Older snapshots may not contain the current age band and functional answers.
  // Never render broad results from an incomplete legacy questionnaire.
  if (view === "results" && !wizardDone()) {
    const firstMissing = visibleSteps().findIndex((step) => !stepAnswered(step));
    view = "wizard";
    stepIndex = Math.max(0, firstMissing);
  } else {
    stepIndex = Math.min(stepIndex, Math.max(0, visibleSteps().length - 1));
    // Old in-progress sessions may point beyond questions added in a newer
    // release. Resume at the earliest unanswered question so a missing age band
    // can never produce adult situation options for a child.
    if (view === "wizard") {
      const firstMissing = visibleSteps().findIndex((step) => !stepAnswered(step));
      if (firstMissing >= 0 && stepIndex > firstMissing) stepIndex = firstMissing;
    }
  }
}

function restoreSnapshot(saved) {
  return AbilityFinderState.restorePersistedState(saved, {
    answers: BLANK(),
    theme: document.documentElement.getAttribute("data-theme") || "dark",
    validSelections: PERSISTENCE_SELECTIONS,
  });
}

function applyRestored(restored) {
  endEdit();
  programChanges = restored.programChanges;
  answers = restored.answers;
  // v43 returns to the smaller tap-to-select age ranges. v42 also persisted the
  // derived band, so current sessions keep their progress without retaining the
  // exact age value that release briefly collected.
  answers.ageGroup = ageGroupForBand(answers.ageBand);
  view = restored.view;
  stepIndex = restored.stepIndex;
  detailId = restored.detailId;
  topicId = restored.topicId;
  topicTicks = restored.topicTicks || [];
  detailFrom = restored.detailFrom;
  helpTopic = restored.helpTopic;
  helpReturnStep = restored.helpReturnStep;
  confirmedFacts = restored.confirmedFacts;
  progress = restored.progress;
  progressDates = restored.progressDates || {};
  progressLog = restored.progressLog || {};
  renewals = restored.renewals || {};
  appsOnlyNext = restored.appsOnlyNext;
  groupMode = restored.groupMode;
  browseQuery = restored.browseQuery;
  browseTheme = restored.browseTheme;
  browseLevel = restored.browseLevel;
  browseDis = restored.browseDis;
  browseNeed = restored.browseNeed;
  a11y = restored.a11y;
  LANG = restored.lang;
  askConsent = restored.askConsent;
  document.documentElement.setAttribute("data-theme", restored.theme);

  // Drop unknown tracker stages and invalid guide IDs before either can render.
  for (const id in progress) if (!STAGE[progress[id]]) delete progress[id];
  if (view === "detail" && !CATALOGUE_INDEX.some(([id]) => id === detailId)) view = "results";
  guardRoute();
}

/* ---------------------------------------------------- accessibility engine */
function persistA11y() {
  notifyStateChange("accessibility-change");
}
const A11Y_TILES = {
  contrast: ["contrastMode", ["darkContrast", "lightContrast"]],
  links: ["link"],
  fontScale: ["textSize", ["large", "larger", "largest"]],
  spacing: ["textSpacing", ["wide", "wider"]],
  lineHeight: ["lineHeight", ["lineHigh", "lineHigher"]],
  motion: ["unable"],
  decoration: ["hideDecoration"],
  easyFont: ["learning"],
  cursor: ["pointer"],
  guide: ["readingGuide"],
  align: ["alignLeft"],
  colour: ["colourMode", ["soft", "grey"]],
};
const A11Y_TEXT_LEVELS = [1.2, 1.4, 1.6];

function a11yPercent() {
  return new Intl.NumberFormat(LANG === "fr" ? "fr-CA" : "en-CA", { style: "percent" }).format(a11y.fontScale);
}

function syncA11yPanel() {
  document.getElementById("a11yPercent").textContent = a11yPercent();
  document.querySelectorAll("#a11yPanel [data-toggle]").forEach((btn) => {
    const key = btn.dataset.toggle;
    const words = A11Y_TILES[key]?.[1];
    const value = a11y[key];
    const active = key === "fontScale" ? value !== 1 : !!value;
    btn.classList.toggle("is-active", active);
    if (!words) {
      btn.setAttribute(key === "biggerPanel" ? "aria-checked" : "aria-pressed", String(active));
      return;
    }
    const level = key === "fontScale" ? (value > 1 ? A11Y_TEXT_LEVELS.findIndex((scale) => value <= scale) + 1 : 0) : Number(value);
    const word = key === "fontScale" && (!active || A11Y_TEXT_LEVELS[level - 1] !== value)
      ? (active ? a11yPercent() : t("a11y.off")) : t(`a11y.${words[level - 1] || "off"}`);
    btn.querySelector(".a11y-level").textContent = word;
    btn.setAttribute("aria-label", `${t(`a11y.${key}`)}: ${word}`);
    btn.querySelectorAll(".a11y-dots i").forEach((dot, i) => dot.classList.toggle("filled", active && i < level));
  });
}

function applyA11y() {
  a11y = AbilityFinderState.cleanA11y(a11y);
  AbilityFinderDisplay.applyDisplay(document, a11y, isDesignV2());
  // Re-evaluate in-flight reveals and landing animations when motion changes.
  if (typeof wireReveals === "function") wireReveals();
  if (typeof v2MotionSync === "function") v2MotionSync();
  syncA11yPanel();
}

const inertFallback = new WeakMap();
function setInert(el, on) {
  if ("inert" in el) { el.inert = on; return; }
  const previous = inertFallback.get(el);
  if (on && !previous) {
    const selector = 'a[href], button, input, select, textarea, summary, [tabindex], [contenteditable]';
    const focusable = [...(el.matches(selector) ? [el] : []), ...el.querySelectorAll(selector)];
    inertFallback.set(el, { hidden: el.getAttribute("aria-hidden"), pointer: el.style.pointerEvents,
      tabs: focusable.map(item => [item, item.getAttribute("tabindex")]) });
    el.setAttribute("aria-hidden", "true");
    el.style.pointerEvents = "none";
    focusable.forEach(item => item.setAttribute("tabindex", "-1"));
  } else if (!on && previous) {
    const restore = (item, name, value) => value === null ? item.removeAttribute(name) : item.setAttribute(name, value);
    restore(el, "aria-hidden", previous.hidden);
    el.style.pointerEvents = previous.pointer;
    previous.tabs.forEach(([item, value]) => restore(item, "tabindex", value));
    inertFallback.delete(el);
  }
}

function wireAccessibility() {
  const fab = document.getElementById("a11yFab");
  const panel = document.getElementById("a11yPanel");
  const close = document.getElementById("a11yClose");
  if (!fab || !panel) return;

  document.getElementById("a11yTiles").innerHTML = Object.entries(A11Y_TILES).map(([key, [glyph, words]]) => `
    <button class="a11y-toggle a11y-tile" type="button" data-toggle="${key}">
      ${icon(glyph, "a11y-glyph")}${icon("check", "a11y-check")}
      <span data-i18n="a11y.${key}">${t(`a11y.${key}`)}</span>
      ${words ? `<span class="a11y-dots" aria-hidden="true">${"<i></i>".repeat(words.length)}</span><span class="a11y-level"></span>` : ""}
    </button>`).join("");
  syncA11yPanel();

  const scroller = panel.querySelector(".a11y-scroll");
  const status = document.getElementById("a11yStatus");
  // Firefox leaves a control that is already half in view where it is.
  panel.addEventListener("focusin", (e) => { if (e.target !== panel && e.target !== scroller) e.target.scrollIntoView({ block: "nearest", behavior: "instant" }); });
  let lastFocus = null;
  let madeInert = [];
  const openPanel = (open) => {
    panel.hidden = !open;
    fab.setAttribute("aria-expanded", String(open));
    if (open) {
      lastFocus = document.activeElement === document.body ? fab : document.activeElement;
      madeInert = [fab, ...Array.from(document.body.children).filter((el) =>
        !el.contains(panel) && !el.matches("script, .wrap")), ...document.querySelector(".wrap").children]
        .filter(el => !el.inert && !inertFallback.has(el));
      panel.scrollTop = scroller.scrollTop = 0;
      status.textContent = "";
      close.focus({ preventScroll: true });
      madeInert.forEach(el => setInert(el, true));
    } else {
      madeInert.forEach(el => setInert(el, false));
      (lastFocus?.getClientRects().length ? lastFocus : document.getElementById("headerMenuToggle") || fab).focus({ preventScroll: true });
    }
  };
  fab.addEventListener("click", () => openPanel(panel.hidden));
  close.addEventListener("click", () => openPanel(false));
  document.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && !panel.hidden) { e.preventDefault(); openPanel(false); }
  });
  panel.addEventListener("keydown", (e) => {
    if (e.key !== "Tab") return;
    const first = close, last = document.getElementById("a11yAbout");
    if (e.shiftKey && document.activeElement === first) { e.preventDefault(); last.focus(); }
    else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
  });

  const update = (message) => {
    applyA11y();
    persistA11y();
    status.textContent = message();
  };
  const announceSize = () => `${t("a11y.size")}: ${a11yPercent()}`;
  panel.querySelectorAll("[data-size]").forEach((b) => b.addEventListener("click", () => {
    const shift = b.dataset.size === "up" ? 10 : -10;
    a11y.fontScale = b.dataset.size === "reset" ? 1 : Math.min(160, Math.max(90, Math.round(a11y.fontScale * 100) + shift)) / 100;
    AbilityFinderDisplay.prefs.set("fontScale", a11y.fontScale);
    update(announceSize);
  }));
  panel.querySelectorAll("[data-toggle]").forEach((b) => b.addEventListener("click", () => {
    const key = b.dataset.toggle;
    const words = A11Y_TILES[key]?.[1];
    if (key === "fontScale") {
      a11y.fontScale = A11Y_TEXT_LEVELS.find((scale) => scale > a11y.fontScale) || 1;
      AbilityFinderDisplay.prefs.set("fontScale", a11y.fontScale);
    }
    else if (words) a11y[key] = Number(a11y[key]) < words.length ? Number(a11y[key]) + 1 : false;
    else a11y[key] = !a11y[key];
    update(() => b.getAttribute("aria-label") || `${t(`a11y.${key}`)}: ${t(a11y[key] ? "a11y.on" : "a11y.off")}`);
    b.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
  }));
  document.getElementById("a11yRead").addEventListener("click", toggleReadAloud);
  document.getElementById("a11yReset").addEventListener("click", () => {
    stopReadAloud();
    a11y = AbilityFinderState.cleanA11y();
    AbilityFinderDisplay.prefs.set("fontScale", a11y.fontScale);
    scroller.scrollTop = 0;
    update(() => t("a11y.resetDone"));
  });
  document.getElementById("a11yAbout").addEventListener("click", () => {
    openPanel(false);
    setState("accessibility");
  });
}

/* --------- text-to-speech with per-sentence highlighting --------- */
let ttsUnits = [], ttsIndex = 0, ttsActive = false;

function ttsEscape(s) { return s.replace(/[&<>]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;" }[c])); }
function attrEscape(value) {
  return String(value ?? "").replace(/[&<>"']/g, (c) => ({
    "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;",
  }[c]));
}
function splitSentences(text) {
  // A stop ends a sentence only before a space, so "$204.20" is read as one amount.
  const m = text.replace(/\s+/g, " ").trim().match(/.+?(?:[.!?]+["”’»)]*(?=\s|$)|$)/g);
  return m ? m.map((s) => s.trim()).filter(Boolean) : [text.trim()];
}
function buildTtsUnits() {
  ttsUnits = [];
  const app = document.getElementById("app");
  const selector = "h1, h2, h3, p, li, dt, dd, .amount, .step-kicker, .eyebrow, .group-title, .st-card, .v2-life-panel [data-nav], .opt .label, .opt .sub";
  const select = app.querySelector("#selInput");
  const selectLabel = select && document.getElementById(select.getAttribute("aria-labelledby"));
  let run = null;
  function flush() {
    if (run?.text.trim()) {
      for (const text of splitSentences(run.text)) ttsUnits.push({ ...run, text });
    }
    run = null;
  }
  function visit(el, owner, lang) {
    if (el.hidden || el.matches('[aria-hidden="true"], script, style, select') || el.offsetParent === null) return;
    lang = el.getAttribute("lang") || lang;
    if (el === selectLabel) {
      flush();
      ttsUnits.push({ el, lang, text: el.textContent.trim(), select });
      return;
    }
    if (el.matches(selector) && !el.matches("li.os-card")) owner = el;
    // Retain sentence highlighting for plain text, without re-reading a nested unit.
    if (owner === el && !el.children.length && splitSentences(el.textContent).length > 1) {
      flush();
      el.innerHTML = splitSentences(el.textContent).map(text => `<span class="tts-s">${ttsEscape(text)}</span>`).join(" ");
    }
    const closed = el.matches("details:not([open])");
    for (const node of el.childNodes) {
      if (node.nodeType === Node.ELEMENT_NODE) {
        if (!closed || node === el.querySelector(":scope > summary")) visit(node, node.matches(".tts-s") ? node : owner, lang);
      } else if (owner && !closed && node.nodeType === Node.TEXT_NODE) {
        if (run?.el !== owner || run.lang !== lang) { flush(); run = { el: owner, lang, text: "" }; }
        run.text += node.textContent;
      }
    }
  }
  visit(app, null, app.closest("[lang]")?.lang || LANG);
  flush();
}
function toggleReadAloud() {
  const rb = document.getElementById("a11yRead");
  if (!("speechSynthesis" in window)) {
    if (rb) rb.querySelector(".lbl").textContent = t("a11y.noSpeech");
    return;
  }
  if (ttsActive) { stopReadAloud(); return; }
  buildTtsUnits();
  if (!ttsUnits.length) return;
  ttsActive = true; ttsIndex = 0;
  setReadState(true);
  speakNext();
}
function speakNext() {
  if (!ttsActive) return;
  if (ttsIndex >= ttsUnits.length) { stopReadAloud(); return; }
  document.querySelectorAll(".tts-active").forEach((e) => e.classList.remove("tts-active"));
  const { el, text, lang, select } = ttsUnits[ttsIndex];
  el.classList.add("tts-active");
  el.scrollIntoView({ block: "center", behavior: a11y.motion || matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  const selected = select?.selectedOptions[0];
  const valueLang = selected?.closest("[lang]")?.lang || lang;
  const value = selected?.textContent.trim();
  const u = new SpeechSynthesisUtterance(value && valueLang === lang ? `${text} ${value}` : text);
  u.lang = ttsVoiceLang(lang);
  u.rate = 0.98;
  u.onend = () => {
    if (value && valueLang !== lang && ttsActive) {
      const choice = new SpeechSynthesisUtterance(value);
      choice.lang = ttsVoiceLang(valueLang);
      choice.rate = u.rate;
      choice.onend = choice.onerror = advanceTts;
      window.speechSynthesis.speak(choice);
    } else advanceTts();
  };
  u.onerror = advanceTts;
  window.speechSynthesis.speak(u);
}
function ttsVoiceLang(lang) { return lang === "fr" || lang === "en" ? `${lang}-CA` : lang; }
function advanceTts() { ttsIndex++; speakNext(); }
function stopReadAloud() {
  ttsActive = false;
  if ("speechSynthesis" in window) window.speechSynthesis.cancel();
  document.querySelectorAll(".tts-active").forEach((e) => e.classList.remove("tts-active"));
  setReadState(false);
}
function setReadState(speaking) {
  const rb = document.getElementById("a11yRead");
  if (!rb) return;
  rb.classList.toggle("speaking", speaking);
  rb.querySelector(".lbl").textContent = speaking ? t("a11y.stop") : t("a11y.read");
}

/* ---------------------------------------------------- language */
function persistLang() { notifyStateChange("language-change"); }
function applyStaticI18n() {
  document.documentElement.lang = LANG;
  document.querySelectorAll("[data-i18n]").forEach((el) => { el.textContent = t(el.dataset.i18n); });
  document.querySelectorAll("[data-href-fr]").forEach((el) => { el.setAttribute("href", LANG === "fr" ? el.dataset.hrefFr : el.dataset.hrefEn); });
  document.querySelectorAll("[data-i18n-label]").forEach((el) => { el.setAttribute("aria-label", t(el.dataset.i18nLabel)); });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((el) => { el.placeholder = t(el.dataset.i18nPlaceholder); });
  document.querySelectorAll("[data-i18n-title]").forEach((el) => { el.title = t(el.dataset.i18nTitle); });
  syncA11yPanel();
  const label = document.getElementById("langLabel");
  if (label) label.textContent = LANG === "fr" ? "FR" : "EN";
  const langBtn = document.getElementById("langBtn");
  if (langBtn) langBtn.setAttribute("aria-label", `${LANG === "fr" ? "FR" : "EN"} — ${t("lang.switch")}`);
}
function toggleLang() {
  LANG = LANG === "en" ? "fr" : "en";
  persistLang();
  stopReadAloud();
  applyStaticI18n();
  lastRenderKey = null; // force full re-render of current view
  const place = window.scrollY;
  render();
  window.scrollTo({ top: place, behavior: "instant" }); // the same page in the other language, so stay put
}

function wireHeaderMenu() {
  const button = document.getElementById("headerMenuToggle");
  const panel = document.getElementById("headerMenuPanel");
  if (!button || !panel) return;

  const iconSlot = button.querySelector(".header-menu-icon");
  if (iconSlot) iconSlot.innerHTML = icon("menu");

  const menuNavigation = {
    start: navigateStart,
    applications: () => setState("applications"),
    browse: navigateBrowse,
    coverage: () => setState("coverage"),
    grants: navigateGrants,
    appeals: () => navigateTopic("appeals"),
    payments: () => navigateTopic("payments"),
    moving: () => navigateTopic("moving"),
    helping: () => navigateTopic("helping"),
    "find-practitioner": () => navigateTopic("find-practitioner"),
    "after-dtc": () => navigateTopic("after-dtc"),
    "turning-65": () => navigateTopic("turning-65"),
    "ask-why": () => navigateTopic("ask-why"),
    organizations: navigateOrganizations,
    about: navigateAbout,
    support: navigateSupport,
    updates: navigateUpdates,
    privacy: navigatePrivacy,
    professionals: navigateProfessionals,
    impact: navigateImpact,
    backup: () => setState("backup"),
  };
  panel.querySelectorAll(".menu-item[data-nav]").forEach((item) => {
    const navigate = menuNavigation[item.dataset.nav];
    if (navigate) item.addEventListener("click", navigate);
  });

  // Phones: the two round buttons show on the home page only, so the menu opens the same panels everywhere.
  const tools = panel.querySelector(".menu-tools");
  tools.querySelectorAll("[data-tool]").forEach((item) => {
    const fab = document.getElementById(item.dataset.tool);
    item.hidden = !fab || !!fab.parentElement.hidden;
    item.addEventListener("click", () => { setOpen(false, true); fab.click(); });
  });

  panel.querySelectorAll("[data-menu-icon]").forEach((slot) => { slot.innerHTML = icon(slot.dataset.menuIcon); });

  const phone = window.matchMedia("(max-width: 759.98px)");
  const layout = panel.querySelector(".menu-layout");
  const list = [...layout.children].filter((el) => el.matches("button"));
  const sections = list.filter((el) => el.matches(".menu-group-btn")).map((control) => {
    const content = document.getElementById(control.getAttribute("aria-controls"));
    return { control, content, back: content.querySelector(".menu-back") };
  });
  let active = null;
  const openGroup = (wanted, focus = null) => {
    const previous = active;
    active = wanted;
    const drilled = phone.matches && !!active;
    for (const item of [...list, tools]) setInert(item, drilled);
    for (const section of sections) {
      const on = section === active;
      section.control.setAttribute("aria-expanded", String(on));
      setInert(section.content, !on);
      section.content.hidden = !on;
    }
    panel.classList.toggle("menu-open-group", !!active);
    if (phone.matches && (active !== previous || focus === "back")) layout.scrollTop = 0;
    if (focus === "link" && !phone.matches) active.content.scrollTop = 0;
    if (focus === "link") active.content.querySelector(".menu-item").focus({ preventScroll: true });
    if (focus === "back") active.back.focus({ preventScroll: true });
    if (focus === "section") previous?.control.focus();
  };
  for (const section of sections) {
    const { control, content, back } = section;
    control.addEventListener("click", () => {
      if (!phone.matches) control.focus({ preventScroll: true });
      if (active === section) openGroup(null);
      else openGroup(section, phone.matches ? "back" : null);
    });
    control.addEventListener("keydown", (event) => {
      if (event.key === "ArrowRight") {
        event.preventDefault();
        openGroup(section, "link");
      }
      if (event.key === "ArrowLeft" && active === section) {
        event.preventDefault();
        openGroup(null, "section");
      }
    });
    content.addEventListener("keydown", (event) => {
      if (event.key !== "ArrowLeft") return;
      event.preventDefault();
      openGroup(null, "section");
    });
    back.addEventListener("click", () => openGroup(null, "section"));
  }
  phone.addEventListener("change", () => {
    if (!active || panel.hidden) return;
    const focused = document.activeElement;
    openGroup(active, phone.matches && list.includes(focused) ? "back" : !phone.matches && focused === active.back ? "link" : null);
  });

  const setOpen = (open, returnFocus = false) => {
    if (open) {
      openGroup(null);
      layout.scrollTop = 0;
    }
    panel.hidden = !open;
    button.setAttribute("aria-expanded", String(open));
    if (!open && returnFocus) button.focus();
  };

  button.addEventListener("click", () => setOpen(panel.hidden));
  panel.addEventListener("click", (event) => {
    // If the page did not move focus itself, keep it off the item we are about to hide.
    if (event.target.closest(".header-menu-item")) setOpen(false, panel.contains(document.activeElement));
  });
  document.addEventListener("keydown", (event) => {
    if (event.key === "Escape" && !panel.hidden) setOpen(false, true);
  });
  document.addEventListener("click", (event) => {
    if (!panel.hidden && !event.target.closest(".header-menu-wrap")) setOpen(false);
  });
}

function clearScenario() {
  scenarioOpen = false;
  scenarioChanges.clear();
}

let pendingGuideSection = null;
// The home control to focus on the next render.
let browseOpened = null; // the program whose guide was opened from the list
let browseFocus = null; // set on the way back, so the list returns to that card
let landingFocus = null;
function focusLandingOrigin(app) {
  if (view !== "landing" || !landingFocus) return;
  const control = [...app.querySelectorAll("[data-start-guide], [data-home-return]")]
    .find(el => (el.dataset.homeReturn || el.dataset.startGuide) === landingFocus);
  if (!control) return; // An explorer row may still be loading.
  landingFocus = null;
  control.scrollIntoView({ block: "center", behavior: "instant" });
  control.focus({ preventScroll: true });
}
function focusBrowseOrigin(app) {
  if (view !== "browse" || !browseFocus) return;
  const control = app.querySelector(`#browseResults .js-detail[data-id="${CSS.escape(browseFocus)}"]`);
  browseFocus = null;
  if (!control) return; // no longer in the list: the heading keeps focus
  control.scrollIntoView({ block: "center", behavior: "instant" });
  control.focus({ preventScroll: true });
}
// Ask before clearing anything a person would lose (site audit 2026-10, D-ENGINEERING P3).
function confirmStartOver() {
  const hasWork = JSON.stringify(answers) !== JSON.stringify(BLANK()) || Object.keys(progress).length > 0 || topicTicks.length > 0;
  return !(hasWork || hasLetterDraft() || hasAskWhyForm()) || window.confirm(t("brand.confirmStartOver"));
}

let resetPending = false;
async function startOver() {
  if (resetPending || !confirmStartOver()) return;
  resetPending = true;
  try {
    stopReadAloud();
    endEdit();
    answers = BLANK();
    confirmedFacts = {};
    progress = {}; progressDates = {}; progressLog = {}; renewals = {}; topicTicks = [];
    const letterCleared = clearLetterDraft();
    const sheetCleared = clearAskWhyForm();
    clearProgramSearch();
    resetFailed = false;
    setState("landing", { stepIndex: 0, detailId: null, skipSave: true });
    const saved = await saveState();
    resetFailed = !saved || !letterCleared || !sheetCleared;
    storageNotice();
  } finally { resetPending = false; }
}

function setState(nextView, opts = {}, push = true) {
  landingFocus = null;
  pendingGuideSection = nextView === "detail" ? opts.section : null;
  if (nextView !== "results") clearScenario();
  if (nextView !== "wizard" && nextView !== "help") lifeEventNote = null;
  if (!editingReturn || !["wizard", "help"].includes(nextView)) dropDraft();
  view = nextView;
  if ("stepIndex" in opts) stepIndex = opts.stepIndex;
  if ("detailId" in opts) detailId = opts.detailId;
  if ("topicId" in opts) topicId = opts.topicId;
  const snap = { view, stepIndex, detailId, topicId };
  if (push) snap.inApp = true; // the page before this one is ours, so Back can go there
  if (editingReturn) snap.editing = true;
  if (opts.fromStep != null) snap.fromStep = opts.fromStep;
  if (push && opts.homeFrom) snap.homeFrom = opts.homeFrom;
  if (push && nextView === "topic" && pendingTopicSection) snap.section = pendingTopicSection;
  // A deep link names one page only. Moving on drops it, so a reload keeps the page in view.
  if (push) history.pushState(snap, "", window.location.search ? window.location.pathname : "");
  else history.replaceState(snap, "");
  if (!opts.skipSave) notifyStateChange("navigation");
  render();
}

window.addEventListener("popstate", (e) => {
  pendingGuideSection = null;
  clearScenario();
  const s = e.state;
  browseFocus = view === "detail" && s?.view === "browse" ? browseOpened : null;
  const editing = !!s?.editing && ["wizard", "help"].includes(s.view);
  if (!editing) dropDraft(); // Back out of an edit is the same as Cancel
  if (s) {
    view = s.view;
    stepIndex = s.stepIndex ?? stepIndex;
    detailId = s.detailId ?? null;
    topicId = s.topicId ?? null;
    if (view === "topic" && !AbilityFinderTopicIndex.IDS.includes(topicId)) view = "landing";
    pendingTopicSection = view === "topic" ? s.section || null : null;
  } else {
    pendingTopicSection = null;
    view = "landing";
  }
  // Forward into a question opened from the results: it is still an edit, with Cancel and Done.
  editingReturn = editing;
  // Cancel still means the answers from before the edit began, even after Back and Forward.
  if (editingReturn) editBefore ||= { answers: cloneAnswers(), confirmedFacts };
  landingFocus = view === "landing" ? s?.from || null : null;
  if (view === "landing") {
    if (s?.homeControls) ({ v2CatsProv, v2LifeSelected, v2ExploreProv, v2ExploreTheme } = s.homeControls);
  }
  if (view === "detail" && s?.homeFrom) detailFrom = "landing";
  guardRoute();
  notifyStateChange("browser-history");
  render();
});

/* =============================================================================
   RENDER ROUTER
   ========================================================================== */
const PROVINCE_NAME = {
  AB: "Alberta", BC: "British Columbia", ON: "Ontario", QC: "Quebec",
  MB: "Manitoba", SK: "Saskatchewan", NS: "Nova Scotia", NB: "New Brunswick",
  NL: "Newfoundland & Labrador", PE: "Prince Edward Island",
  YT: "Yukon", NT: "Northwest Territories", NU: "Nunavut",
};

/* The `level` string a provincial record carries, for every province we cover.
   Derived rather than written out, so a newly covered province is counted as
   provincial instead of silently falling through to the municipal bucket — which
   is exactly what happened to Ontario's nine records on launch day. */
const PROVINCE_LEVEL_NAMES = new Set(
  COVERED_PROVINCES.map((code) => PROVINCE_NAME[code]).filter(Boolean)
);
let lastRenderKey = null;
let hasRenderedView = false; // true after the first render; gates route-change focus so it never fires on initial load (keeps the skip link first-focusable)
/**
 * Last line of defence.
 *
 * render() writes #app.innerHTML. If anything it calls throws, the assignment
 * never happens and the visitor is left with a blank page and no way out — not
 * even a refresh, because the broken view is restored from IndexedDB. That
 * shipped once (valueLabel() read step.options directly after it became a
 * function on one step): the wizard rendered fine, so per-piece checks passed,
 * but "Find my benefits" jumps straight to results when you already have
 * answers, and results threw.
 *
 * A benefits site going blank for a disabled person is not a cosmetic failure —
 * they leave, and they don't get the money. So: never let one throw eat the
 * page. Show something honest, and always offer a way to start over.
 */
function renderSafely(fn, label) {
  try {
    return fn();
  } catch (err) {
    console.error(`render failed (${label}):`, err);
    return `
    <section class="card render-error">
      <h2>Something went wrong on our end</h2>
      <p>This is our bug, not anything you did. Your answers are still saved.</p>
      <p class="re-detail">${label}: ${String(err && err.message ? err.message : err).slice(0, 160)}</p>
      <div class="re-actions">
        <button class="btn btn-primary" id="reRetry" type="button">Try again</button>
        <button class="btn btn-ghost" id="reReset" type="button">Start over (clears your answers)</button>
      </div>
      <p class="re-foot">If it keeps happening, please tell us — the feedback form is on the home page, and it genuinely gets read.</p>
    </section>`;
  }
}

/* A new page: its title, a spoken announcement, and focus on its heading. */
function announcePage() {
  const appEl = document.getElementById("app");
  const heading = appEl && appEl.querySelector("h1, h2");
  const label = (heading && heading.textContent ? heading.textContent : "AbilityFinder").replace(/\s+/g, " ").trim();
  document.title = label === "AbilityFinder" ? "AbilityFinder" : `${label} · AbilityFinder`;
  const live = document.getElementById("routeLive");
  if (live) live.textContent = label;
  const focusTarget = document.getElementById("wizard-question") || heading;
  // Move focus on route CHANGES only, not the initial page load, so the skip
  // link stays the first focusable element on load (reconciles A11Y-02 + A11Y-03).
  if (focusTarget && hasRenderedView) { focusTarget.tabIndex = -1; focusTarget.focus({ preventScroll: true }); }
  hasRenderedView = true;
}

let packRenderRevision = 0;
function render() {
  const revision = ++packRenderRevision;
  if ((view === "letter" || view === "tribunal") && !Object.prototype.hasOwnProperty.call(AbilityFinderTopicIndex.APPEAL_KEYS, detailId)) {
    setState("topic", { topicId: "appeals", detailId: null }, false);
    return;
  }
  const extraPacks = missingPacks(extraPacksForView()).filter(p => !packsSetAside.has(p));
  const needsLetter = view === "letter" && typeof AbilityFinderLetter === "undefined";
  const needsTribunal = view === "tribunal" && typeof AbilityFinderTribunal === "undefined";
  const required = packsForView();
  const needsTopics = view === "topic" && typeof AbilityFinderTopics === "undefined";
  const needsAppeals = needsAppealsForView();
  const needsPayments = needsPaymentsForView();
  const needsMoving = needsMovingForView();
  const needsHelping = needsHelpingForView();
  const needsSitePages = needsSitePagesForView();
  const topicModule = ensureTopicModule();
  const needsRouteFiles = routeFilesFor(view).length > 0;
  if (needsRouteFiles || needsLetter || needsTribunal || needsTopics || needsAppeals || needsPayments || needsMoving || needsHelping || needsSitePages || topicModule || extraPacks.length || DATA_PACKS && typeof AF_LOADED_PACKS !== "undefined" && required.some(p => COVERED_PROVINCES.includes(p) && !AF_LOADED_PACKS.has(p))) {
    // Keep the current page visible while its successor downloads. A newer
    // navigation wins over an older in-flight render (including Back/Forward).
    void Promise.all([needsTopics ? ensureTopics() : null, needsAppeals ? ensureAppeals() : null, needsPayments ? ensurePayments() : null, needsMoving ? ensureMoving() : null, needsHelping ? ensureHelping() : null, needsSitePages ? ensureSitePages() : null, topicModule, needsLetter ? ensureLetter() : null, needsTribunal ? ensureTribunal() : null, ensureRouteFiles(view), ensurePacks(required), settleExtraPacks(extraPacks)]).then(() => {
      if (revision === packRenderRevision) render();
    }).catch(error => {
      if (revision !== packRenderRevision) return;
      console.error("program data did not load:", error);
      document.getElementById("app").innerHTML = `<section class="card render-error"><h1>${t(["organizations", "grants", "backup", "updates"].includes(view) ? "load.pageTitle" : "load.title")}</h1><p>${t("load.body")}</p>
        <div class="re-actions"><button class="btn btn-primary" id="reRetry" type="button">${t("load.retry")}</button></div></section>`;
      lastRenderKey = null; // trying again is a new page, so it gets its own heading and focus
      announcePage();
      document.getElementById("reRetry")?.addEventListener("click", async () => { if (!await reloadIfUpdated()) render(); });
    });
    return;
  }
  const late = [!updatesSetAside && updatesNotLoaded() && settleUpdates(), !grantsSetAside && grantsNotLoaded() && settleGrants()].filter(Boolean);
  if (late.length) {
    void Promise.all(late).then(() => { if (revision === packRenderRevision) render(); });
    return;
  }
  // The stylesheet uses this attribute for view-specific layout.
  document.documentElement.dataset.view = view;
  const app = document.getElementById("app");
  // Discard the picker and fields even if read-aloud still holds a DOM node.
  document.getElementById("backupRoot")?.dispatchEvent(new Event("discard"));
  const progress = document.querySelector(".progress");
  const bar = document.getElementById("progress-bar");
  // remember scroll so re-rendering the SAME page (e.g. ticking a checkbox)
  // doesn't yank the user to the top.
  const renderKey = `${view}|${stepIndex}|${detailId}|${topicId}`;
  const samePage = renderKey === lastRenderKey;
  const keepScroll = window.scrollY;

  if (view === "landing") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderLanding, "landing");
    wireLanding();
  } else if (view === "wizard") {
    const steps = visibleSteps();
    if (stepIndex > steps.length - 1) stepIndex = steps.length - 1;
    progress.style.display = "block";
    bar.style.width = `${(stepIndex / steps.length) * 100}%`;
    app.innerHTML = renderSafely(() => renderStep(steps[stepIndex]), "wizard");
    wireStep(steps[stepIndex]);
  } else if (view === "results") {
    progress.style.display = "block";
    bar.style.width = "100%";
    app.innerHTML = renderSafely(renderResults, "results");
    wireResults();
    wireFactChecks();
  } else if (view === "browse") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderBrowse, "browse");
    wireBrowse();
  } else if (view === "detail") {
    progress.style.display = "block";
    bar.style.width = "100%";
    app.innerHTML = renderSafely(() => renderDetail(detailId), "guide");
    wireDetail();
    wireFactChecks();
  } else if (view === "privacy") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderPrivacy, "privacy");
    wirePrivacy();
  } else if (view === "about") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderAbout, "about");
    wireAbout();
  } else if (view === "coverage") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderCoverage, "coverage");
    wireInfoPage(["cv-back", "cv-back2"]);
  } else if (view === "support") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderSupport, "support");
    wireSupport();
  } else if (view === "updates") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderUpdates, "updates");
    wireUpdates();
  } else if (view === "help") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(() => (helpTopic === "free-help" ? renderFreeHelpPage() : renderHelpPage(helpTopic)), "help");
    wireHelpPage();
  } else if (view === "accessibility") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderAccessibilityStatement, "accessibility statement");
    wireAccessibilityStatement();
  } else if (view === "professionals") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderProfessionals, "for professionals");
    wireProfessionals();
  } else if (view === "partner-overview") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderPartnerOverview, "partner overview");
    wirePartnerOverview();
  } else if (view === "impact") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderImpact, "impact and coverage");
    wireImpact();
  } else if (view === "topic") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderTopic, "topic page");
    wireTopic();
  } else if (view === "dtc-prep") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderDtcPrep, "DTC preparation sheet");
    wireDtcPrep();
  } else if (view === "grants") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderGrants, "grants and charitable funds");
    wireGrants();
  } else if (view === "organizations") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderOrganizations, "organizations that can help");
    wireOrganizations();
  } else if (view === "backup") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderBackup, "backup");
    wireBackup();
  } else if (view === "summary") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderPhoneSummary, "phone summary");
    wirePhoneSummary();
  } else if (view === "letter") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderLetter, "letter");
    if (document.getElementById("letterRoot")) wireLetter();
  } else if (view === "tribunal") {
    // A known id with no tribunal papers behaves like the letter page's unknown id.
    if (!AbilityFinderTribunal.docsFor(detailId).length) { setState("topic", { topicId: "appeals", detailId: null }, false); return; }
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderTribunal, "tribunal");
    if (document.getElementById("tribunalRoot")) wireTribunal();
  } else if (view === "applications") {
    progress.style.display = "none";
    app.innerHTML = renderSafely(renderApplications, "my applications");
    wireApplications();
  }
  if (samePage) {
    window.scrollTo(0, keepScroll);
  } else {
    stopReadAloud(); // don't keep narrating an old page
    window.scrollTo(0, 0);
  }
  if (!samePage) announcePage();
  focusLandingOrigin(app);
  focusBrowseOrigin(app);
  // Error-card recovery actions, wired here so they work from any view.
  // Recovery actions are wired here, not inline, so the self-only script CSP
  // never has to allow inline event handlers.
  const reRetry = document.getElementById("reRetry");
  if (reRetry) reRetry.addEventListener("click", () => window.location.reload());
  const reReset = document.getElementById("reReset");
  if (reReset) reReset.addEventListener("click", startOver);
  // Content CTAs can appear on results and information pages as well as the
  // landing page. Wire them after every render so none become inert links.
  wireNavigation(app);
  const packRetry = app.querySelector("[data-pack-retry]");
  app.querySelectorAll("[data-pack-retry]").forEach(button => button.addEventListener("click", retryPacks));
  if (packRetryFocus && samePage) {
    appsAnnounce(t(packRetry ? "packs.failed" : "packs.loaded"));
    if (packRetry) packRetry.focus({ preventScroll: true }); else focusPageHeading();
  }
  packRetryFocus = false;
  // Re-run after the scroll settles: "is it on screen already?" is meaningless
  // if we ask before scrollTo has moved us.
  wireReveals();
  if (document.documentElement.classList.contains("v2")) v2Enhance(view, app);
  lastRenderKey = renderKey;
  // A link to one section of a topic waits for the page to be there.
  if (view === "topic" && pendingTopicSection) showTopicSection(pendingTopicSection);
  pendingTopicSection = null;
  if (view === "detail" && pendingGuideSection) focusGuideSection(pendingGuideSection);
  pendingGuideSection = null;
}

function focusGuideSection(section) {
  const target = section === "checklist"
    ? document.querySelector(".detail .doc-list")?.closest("section")?.querySelector("h2")
    : section === "help" ? document.querySelector(".detail .doc-help summary")
    : document.querySelector(`.detail .free-help [data-fh="${section}"] h3`);
  if (!target) return;
  for (let box = target.closest("details"); box; box = box.parentElement.closest("details")) {
    box.open = true;
    if (box.dataset.row) guideRowState.set(box.dataset.row, true);
  }
  if (!target.matches("summary")) target.tabIndex = -1;
  target.focus({ preventScroll: true });
  target.scrollIntoView({ block: section === "help" ? "center" : "start" });
}

/* =============================================================================
   Design v2 enhancements (DESIGN_V2 in theme-init.js). Visual only: no record,
   answer, status or route changes. Motion is off under prefers-reduced-motion
   and under the app's own "reduce motion" setting.
   ========================================================================== */
function v2MotionAllowed() {
  return !(window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches) && !document.body.classList.contains("a11y-nomotion");
}
/* "Less motion" (accessibility menu or the device setting) is the site-wide pause for the
   ribbon, the source strip and the demos, so a change applies at once: the landing page is
   rebuilt, which stops its timers and redraws the ribbon as a still frame. */
let v2LastMotion = null;
function v2MotionSync() {
  if (!document.documentElement.classList.contains("v2")) return;
  const motion = v2MotionAllowed();
  // Compare with what the page actually shows: saved settings are applied after the first
  // render, and that first change must take effect too (it once left the hero invisible).
  v2LastMotion = motion;
  if (!hasRenderedView) return;
  if (motion === document.documentElement.classList.contains("motion")) return;
  document.documentElement.classList.toggle("motion", motion);
  if (view !== "landing") return;
  v2RibbonToken++;
  if (v2RibbonStop) { v2RibbonStop(); v2RibbonStop = null; }
  if (v2RibbonHost) v2RibbonHost.remove();
  render();
}
if (typeof window !== "undefined" && typeof window.matchMedia === "function") {
  const reduce = window.matchMedia("(prefers-reduced-motion: reduce)");
  if (reduce && reduce.addEventListener) reduce.addEventListener("change", () => v2MotionSync());
}
let v2RibbonStop = null;
let v2RibbonHost = null;
let v2RibbonToken = 0;
let v2LastView = null;
const v2GL = new WeakMap(); // canvas -> { gl, kit } so a re-used canvas keeps its context
function v2Enhance(currentView, app) {
  document.documentElement.classList.toggle("motion", v2MotionAllowed());
  // Each render replaces the page, so observers and listeners from the previous one are released first.
  v2Observers.forEach((io) => io.disconnect()); v2Observers.clear();
  if (v2TocCleanup) { v2TocCleanup(); v2TocCleanup = null; }
  if (currentView !== "landing") { v2DemoResume = null; v2StageResume = {}; }
  if (currentView !== "landing") { v2RibbonToken++; if (v2RibbonStop) { v2RibbonStop(); v2RibbonStop = null; } }
  // The entrance plays only when the view changes; same-view re-renders (a toggle, an answer) stay still.
  if (currentView !== v2LastView && v2MotionAllowed()) { app.classList.remove("v2-route-in"); void app.offsetWidth; app.classList.add("v2-route-in"); }
  v2LastView = currentView;
  if (currentView === "landing") v2Landing(app);
  if (currentView === "detail") v2GuideToc(app);
  if (currentView === "topic") v2TopicToc(app);
  if (["about", "coverage", "support", "privacy", "updates", "impact", "professionals", "accessibility"].includes(currentView)) v2InfoToc(app);
}
/* Guide page: an "On this page" list in the side column, built from the section
   headings, marking the section being read. Same behaviour as the static guides
   (guide-prefs.js); in the app the links scroll instead of changing the URL. */
let v2TocCleanup = null;
function v2GuideToc(app) {
  const main = app.querySelector(".detail-main"), side = app.querySelector(".detail-side");
  if (!main || !side || side.querySelector(".v2-toc")) return;
  const heads = [...main.querySelectorAll(":scope > section > .guide-h, :scope > .dates-to-know h2")];
  v2BuildToc(heads, side);
}
/* Info pages (about, privacy, coverage…): the same "On this page" list beside the sections. */
function v2InfoToc(app) {
  const page = app.querySelector("section.legal");
  if (!page || page.querySelector(".v2-toc")) return;
  const heads = [...page.querySelectorAll(":scope > .legal-block > h2")];
  if (v2BuildToc(heads, page)) page.classList.add("has-toc");
}
function v2TopicToc(app) {
  const page = app.querySelector(".topic-page"), main = page?.querySelector(".detail-main");
  if (!main) return;
  const heads = [...main.querySelectorAll(":scope > .topic-section > .guide-h, :scope > .topic-section > details > summary h2")];
  if (v2BuildToc(heads, page, main)) page.classList.add("has-toc");
}
function v2BuildToc(heads, side, topicMain = null) {
  if (heads.length < 3) return false;
  const nav = document.createElement("nav");
  nav.className = "v2-toc"; nav.setAttribute("aria-label", t("l2g.toc"));
  // Unique ids (another element may already use a short one); links resolve through `heads`, not by id lookup.
  heads.forEach((h, i) => { if (!h.id) { let id = `af-guide-sec-${i + 1}`, n = 1; while (document.getElementById(id)) id = `af-guide-sec-${i + 1}-${++n}`; h.id = id; } });
  nav.innerHTML = `<p>${t("l2g.toc")}</p><ol>${heads.map((h) => {
    const lang = h.closest("[lang]")?.lang;
    return `<li><a href="#${reqEscape(h.id)}"${lang ? ` lang="${reqEscape(lang)}"` : ""}>${reqEscape(h.textContent.trim())}</a></li>`;
  }).join("")}</ol>`;
  side.insertBefore(nav, topicMain);
  const links = [...nav.querySelectorAll("ol a")];
  links.forEach((a, i) => a.addEventListener("click", (e) => {
    e.preventDefault();
    const h = heads[i];
    if (topicMain && h.closest("details")) h.closest("details").open = true;
    h.scrollIntoView({ behavior: v2MotionAllowed() ? "smooth" : "auto", block: "start" });
    h.setAttribute("tabindex", "-1"); h.focus({ preventScroll: true });
  }));
  // Current section = the last heading above the reading line.
  let queued = false, frame = 0;
  const mark = () => {
    queued = false;
    let cur = 0;
    heads.forEach((h, i) => { if (h.getBoundingClientRect().top <= 140) cur = i; });
    links.forEach((a, i) => { if (i === cur) a.setAttribute("aria-current", "true"); else a.removeAttribute("aria-current"); });
  };
  const onScroll = () => { if (!queued) { queued = true; frame = requestAnimationFrame(mark); } };
  window.addEventListener("scroll", onScroll, { passive: true });
  v2TocCleanup = () => { window.removeEventListener("scroll", onScroll); cancelAnimationFrame(frame); };
  mark();
  return true;
}
function v2Landing(app) {
  const hero = app.querySelector(".hero-full");
  if (hero && !hero.querySelector(".v2-ribbon")) {
    // One canvas (one WebGL context) for the whole session, moved into each new hero:
    // re-rendering the landing page must not pile up GPU contexts.
    if (!v2RibbonHost) {
      v2RibbonHost = document.createElement("div");
      v2RibbonHost.className = "v2-ribbon"; v2RibbonHost.setAttribute("aria-hidden", "true");
      v2RibbonHost.innerHTML = "<canvas></canvas>";
    }
    hero.prepend(v2RibbonHost);
    if (v2RibbonStop) { v2RibbonStop(); v2RibbonStop = null; }
    // The shader compile is the costliest part of the landing page, so it waits until the page
    // has loaded and the browser is idle; a re-render or navigation before then skips it.
    const token = ++v2RibbonToken;
    const start = () => {
      if (token !== v2RibbonToken || !v2RibbonHost.isConnected) return;
      // Automated browsers (tests, crawlers) and browsers without WebGL get a static CSS glow.
      if (navigator.webdriver !== true) v2RibbonStop = v2Ribbon(v2RibbonHost.querySelector("canvas"), !v2MotionAllowed());
      v2RibbonHost.classList.add(v2RibbonStop ? "on" : "flat");
    };
    const idle = () => (window.requestIdleCallback ? requestIdleCallback(start, { timeout: 1500 }) : setTimeout(start, 200));
    if (document.readyState === "complete") idle(); else window.addEventListener("load", idle, { once: true });
  }
  ["eyebrow", "hero-title", "hero-sub", "hero-cta", "trust"].forEach((cls, i) => {
    const el = hero && hero.querySelector("." + cls);
    if (el && v2MotionAllowed()) { el.classList.add("v2-fade"); el.style.animationDelay = `${0.08 + i * 0.12}s`; }
  });
  const preview = app.querySelector(".hero-preview-wrap");
  if (preview && v2MotionAllowed()) v2Observe(preview, "in"); else if (preview) preview.classList.add("in");
  app.querySelectorAll(".reveal-v2").forEach((el) => v2MotionAllowed() ? v2Observe(el, "in") : el.classList.add("in"));
  app.querySelectorAll(".life-event-card").forEach((c) => c.addEventListener("pointermove", (e) => {
    const r = c.getBoundingClientRect(); c.style.setProperty("--x", `${e.clientX - r.left}px`); c.style.setProperty("--y", `${e.clientY - r.top}px`);
  }));
  v2ExploreWire(app);
  v2LifeWire(app);
  app.querySelectorAll(".v2-feat").forEach(v2Stage);
  const compare = app.querySelector(".v2-compare");
  if (compare) v2Demo(compare);
  app.querySelectorAll("[data-start-guide]").forEach((el) => el.addEventListener("click", () => {
    detailFrom = "landing";
    setState("detail", { detailId: el.dataset.startGuide, homeFrom: v2RememberHome(el) });
  }));
  v2CatsWire(app);
}
const v2Observers = new Set(); // disconnected when the landing page is left, so detached sections are released
function v2Observe(el, cls) {
  if (!("IntersectionObserver" in window)) { el.classList.add(cls); return; }
  const io = new IntersectionObserver((es) => es.forEach((e) => { if (e.isIntersecting) { e.target.classList.add(cls); io.disconnect(); v2Observers.delete(io); } }), { threshold: 0.12 });
  v2Observers.add(io); io.observe(el);
}
/* Silk ribbon behind the landing hero (WebGL). One static frame when motion is reduced;
   stops when the tab is hidden or the landing view is left. CSS-only fallback: nothing. */
function v2Ribbon(canvas, still) {
  const cached = v2GL.get(canvas);
  const gl = cached ? cached.gl : canvas.getContext("webgl", { antialias: false });
  if (!gl) return null;
  const vs = "attribute vec2 p; void main(){ gl_Position = vec4(p,0.,1.); }";
  const head = "precision highp float; uniform vec2 r; uniform float t;";
  // First pass: where each of the 34 lines sits in each column. The height depends only on the
  // column, so it is worked out once per column (one small strip) instead of once per pixel.
  const lines = `${head}
  vec3 hash3(vec2 p){ vec3 q = vec3(dot(p,vec2(127.1,311.7)), dot(p,vec2(269.5,183.3)), dot(p,vec2(419.2,371.9))); return fract(sin(q)*43758.5453); }
  float noise(vec2 p){ vec2 i=floor(p), f=fract(p); vec2 u=f*f*(3.-2.*f);
    float a=dot(hash3(i).xy-.5, f), b=dot(hash3(i+vec2(1,0)).xy-.5, f-vec2(1,0)), c=dot(hash3(i+vec2(0,1)).xy-.5, f-vec2(0,1)), d=dot(hash3(i+vec2(1,1)).xy-.5, f-vec2(1,1));
    return mix(mix(a,b,u.x), mix(c,d,u.x), u.y); }
  float fbm(vec2 p){ float v=0., a=.5; for(int i=0;i<5;i++){ v+=a*noise(p); p*=2.03; a*=.5; } return v; }
  void main(){
    vec2 uv = gl_FragCoord.xy / r.xy; float x = r.x > r.y ? uv.x * (r.x / r.y) : uv.x * 1.6;
    float fi = floor(gl_FragCoord.y) / 33., tt = t * .16;
    float y = .62 + (x - .75) * .95 + .16 * sin(x * 2.1 + fi * 2.6 + tt) + .07 * sin(x * 4.3 - fi * 5.0 + tt * 1.7) + .12 * fbm(vec2(x * .8 + fi * .6, tt * .35)) + (fi - .5) * .62;
    vec3 e = fract(clamp((y + 4.) / 16., 0., .9999) * vec3(1., 255., 65025.));
    gl_FragColor = vec4(e - e.yzz * vec3(1. / 255., 1. / 255., 0.), 1.);
  }`;
  // Second pass: the glow around those lines.
  const fs = `${head} uniform sampler2D ys;
  vec3 pal(float x){ vec3 a=vec3(.43,.37,.96), b=vec3(.33,.55,1.), c=vec3(.23,.84,.77), d=vec3(.98,.74,.36), e=vec3(.96,.45,.72); x=fract(x);
    if(x<.25) return mix(a,b,x*4.); if(x<.5) return mix(b,c,(x-.25)*4.); if(x<.75) return mix(c,d,(x-.5)*4.); return mix(d,e,(x-.75)*4.); }
  void main(){
    vec2 uv = gl_FragCoord.xy / r.xy; vec2 p = uv; p.x *= r.x / r.y;
    vec2 P = r.x > r.y ? p : vec2(uv.x * 1.6, uv.y * .9 + .12);
    float fade = r.x > r.y ? smoothstep(.46, .80, uv.x) : .45 * smoothstep(-.3, 1.0, uv.x);
    if (fade <= 0.) { gl_FragColor = vec4(0.); return; } // the side behind the headline stays empty
    float tt = t * .16; vec3 col = vec3(0.);
    for (int i = 0; i < 34; i++) {
      float fi = float(i) / 33.; float x = P.x;
      float y = dot(texture2D(ys, vec2(uv.x, (float(i) + .5) / 34.)).rgb, vec3(1., 1. / 255., 1. / 65025.)) * 16. - 4.;
      float dd = abs(P.y - y); float w = .0022 + .007 * fi;
      if (dd > w * 34.) continue; // too far away to add any light
      float line = exp(-dd * dd / (w * w)) * .9 + exp(-dd * dd / (w * w * 90.)) * .10;
      col += pal(fi * .85 + x * .22 + tt * .03) * line * (.22 + .40 * fi);
    }
    col = 1. - exp(-col * 1.05); col = mix(vec3(dot(col, vec3(.33))), col, 1.35);
    col *= fade;
    col *= 1. - smoothstep(.90, 1.0, uv.y); col *= smoothstep(.0, .18, uv.y);
    float a = clamp(max(col.r, max(col.g, col.b)) * 1.4, 0., 1.);
    gl_FragColor = vec4(col, a);
  }`;
  const sh = (type, src) => { const s = gl.createShader(type); gl.shaderSource(s, src); gl.compileShader(s); return s; };
  let kit = cached && cached.kit;
  if (!kit) {
    const buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const link = (src) => {
      const pr = gl.createProgram(); gl.attachShader(pr, sh(gl.VERTEX_SHADER, vs)); gl.attachShader(pr, sh(gl.FRAGMENT_SHADER, src));
      gl.bindAttribLocation(pr, 0, "p"); gl.linkProgram(pr);
      return gl.getProgramParameter(pr, gl.LINK_STATUS) ? { pr, r: gl.getUniformLocation(pr, "r"), t: gl.getUniformLocation(pr, "t") } : null;
    };
    const strip = link(lines), glow = link(fs);
    if (!strip || !glow) return null;
    gl.disable(gl.DITHER); // the strip holds packed numbers, so its bytes must stay exact
    gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    const tex = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, tex);
    for (const [k, v] of [[gl.TEXTURE_MIN_FILTER, gl.NEAREST], [gl.TEXTURE_MAG_FILTER, gl.NEAREST], [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE], [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE]]) gl.texParameteri(gl.TEXTURE_2D, k, v);
    kit = { strip, glow, tex, target: gl.createFramebuffer() };
    v2GL.set(canvas, { gl, kit });
  }
  // Half resolution: the ribbon is soft, and this keeps phones and CPU renderers cool.
  const scale = 0.5 / Math.max(1, (window.devicePixelRatio || 1) / 2);
  const size = () => {
    canvas.width = Math.max(1, Math.round(canvas.clientWidth * scale)); canvas.height = Math.max(1, Math.round(canvas.clientHeight * scale));
    gl.bindTexture(gl.TEXTURE_2D, kit.tex); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, canvas.width, 34, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    gl.bindFramebuffer(gl.FRAMEBUFFER, kit.target); gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, kit.tex, 0);
  };
  const pass = (part, target, height, ms) => {
    gl.bindFramebuffer(gl.FRAMEBUFFER, target); gl.viewport(0, 0, canvas.width, height); gl.useProgram(part.pr);
    gl.uniform2f(part.r, canvas.width, canvas.height); gl.uniform1f(part.t, ms / 1000 + 40); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  };
  const draw = (ms) => {
    gl.bindTexture(gl.TEXTURE_2D, null); pass(kit.strip, kit.target, 34, ms);
    gl.bindTexture(gl.TEXTURE_2D, kit.tex); pass(kit.glow, null, canvas.height, ms);
  };
  size();
  const onResize = () => { size(); draw(performance.now()); };
  window.addEventListener("resize", onResize);
  let raf = 0, alive = true, seen = true, last = 0;
  const loop = (ms) => { if (ms - last > 32) { draw(ms); last = ms; } raf = requestAnimationFrame(loop); }; // ~30 fps
  // Draws only while someone can see it: not in a hidden tab, and not after scrolling past it.
  const sync = () => { cancelAnimationFrame(raf); if (alive && seen && !still && !document.hidden) raf = requestAnimationFrame(loop); };
  const io = "IntersectionObserver" in window ? new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }) : null;
  if (still) draw(0); else { sync(); io?.observe(canvas); }
  document.addEventListener("visibilitychange", sync);
  return () => { alive = false; cancelAnimationFrame(raf); io?.disconnect(); window.removeEventListener("resize", onResize); document.removeEventListener("visibilitychange", sync); };
}

/* =============================================================================
   LANDING PAGE
   ========================================================================== */
/* ── Landing page, design v2 ───────────────────────────────────────────────────
   Live demos instead of static lists. Everything shown as an example is labelled
   as one; the catalog explorer and the topic counts read the real catalogue index,
   never a person's answers, so nothing here is a match verdict. */
const V2_PROVINCES = [["AB", "Alberta", "Alberta"], ["BC", "British Columbia", "Colombie-Britannique"], ["MB", "Manitoba", "Manitoba"], ["NB", "New Brunswick", "Nouveau-Brunswick"], ["NL", "Newfoundland and Labrador", "Terre-Neuve-et-Labrador"], ["NS", "Nova Scotia", "Nouvelle-Écosse"], ["ON", "Ontario", "Ontario"], ["PE", "Prince Edward Island", "Île-du-Prince-Édouard"], ["QC", "Quebec", "Québec"], ["SK", "Saskatchewan", "Saskatchewan"], ["YT", "Yukon", "Yukon"], ["NT", "Northwest Territories", "Territoires du Nord-Ouest"], ["NU", "Nunavut", "Nunavut"]];
let v2ExploreProv; // undefined follows the profile on first visit; null = federal only
let v2CatsProv = null; // null = the full national catalogue
let v2ExploreTheme = "all";
const v2ProvinceOptions = (prov, label) => `<option value="">${t(label)}</option>${V2_PROVINCES.map(([code, en, fr]) =>
  `<option value="${code}"${prov === code ? " selected" : ""}>${LANG === "fr" ? fr : en}</option>`).join("")}`;
const v2LevelKeys = ["f", "p", "l"];
const v2LevelLabels = { f: "l2.fdFed", p: "l2.exProvincial", l: "l2.fdLocal" };
const v2LevelKey = (level) => level === "Federal" ? "f" : PROVINCE_LEVELS.has(level) ? "p" : "l";
const v2LevelCounts = (rows) => rows.reduce((counts, [, level]) => {
  counts[v2LevelKey(level)]++;
  return counts;
}, { f: 0, p: 0, l: 0 });
const v2ThemeIcon = (key) => (THEMES.find((th) => th.key === key) || THEMES[0]).icon;

// Pack is the home province, not necessarily the whole service area.
function catalogueMatches([id, level, pack, category], scope, theme = "all", includeFederal = false) {
  if (level === "Your community") return false; // A pointer to help, not a program.
  if (theme !== "all" && benefitTheme({ category: category || "" }) !== theme) return false;
  if (scope === "all") return true;
  if (scope === "local") return benefitIsLocal({ level });
  if (level === "Federal") return scope === "Federal" || includeFederal;
  const provinces = SHARED_CITIES[level] || (pack ? [pack] : benefitProvinces(BENEFITS.find(b => b.id === id)));
  return provinces.includes(scope);
}

function v2CatalogRows(prov, theme) {
  return CATALOGUE_INDEX.filter(row => catalogueMatches(row, prov || "Federal", theme, true));
}
const v2CountFrames = new WeakMap();
function v2CountTo(el, n) {
  if (!el) return;
  cancelAnimationFrame(v2CountFrames.get(el));
  const from = Number(el.textContent) || 0;
  el.dataset.n = n;
  if (!v2MotionAllowed() || from === n) { el.textContent = n; return; }
  const t0 = performance.now();
  const step = (now) => {
    if (!el.isConnected) return;
    const k = v2MotionAllowed() ? Math.min(1, (now - t0) / 520) : 1;
    el.textContent = Math.round(from + (n - from) * (1 - Math.pow(1 - k, 3)));
    if (k < 1) v2CountFrames.set(el, requestAnimationFrame(step));
  };
  v2CountFrames.set(el, requestAnimationFrame(step));
}

const V2_START = [["cdb-adult", "cdb"], ["child-disability-benefit", "child"], ["rdsp", "rdsp"], ["cwb-disability", "work"]];
const v2Money = (n) => new Intl.NumberFormat(LANG === "fr" ? "fr-CA" : "en-CA", { style: "currency", currency: "CAD", currencyDisplay: "narrowSymbol", minimumFractionDigits: Number.isInteger(n) ? 0 : 2 }).format(n);

const V2_LIFE = [
  ["diagnosed", "compass", [["guide", "dtc", "dtc"], ["topic", "documents", "papers"], ["guide", "cdb-adult", "adult"]]],
  ["turning18", "clock", [["guide", "cdb-adult", "turn18"], ["guide", "rdsp", "savings"], ["topic", "helping", "sign"]]],
  ["parent", "family", [["guide", "dtc", "childDtc"], ["guide", "child-disability-benefit", "child"], ["browse", "family", "family"]]],
  ["unable", "unable", [["guide", "cpp-disability", "cpp"], ["browse", "money", "income"], ["topic", "working-on-assistance", "work"]]],
  ["alberta", "globe", [["topic", "moving", "move"], ["place", "nearby", "nearby"], ["topic", "documents", "gather"]]],
  ["helper", "help", [["topic", "helping", "forms"], ["topic", "documents", "gather"], ["topic", "appeals", "appeal"]]],
];
let v2LifeSelected = V2_LIFE[0][0];
function v2LifeHtml() {
  return V2_LIFE.map(([key, ic, steps], i) => {
    const open = v2LifeSelected === key;
    const note = key === "turning18" || key === "alberta" ? `<p class="v2-life-note"><strong>${t("l2.life.good")}</strong> ${t("l2.life.note." + key)}</p>` : "";
    return `<button class="v2-life-row" type="button" id="v2-life-${key}" style="--row:${i + 1}" data-life-pick="${key}" aria-expanded="${open}"${open ? ' aria-disabled="true"' : ""} aria-controls="v2-life-panel-${key}">
      <span class="v2-ic">${icon(ic)}</span>${t("life." + key + ".h")}${icon("arrowRight", "v2-life-caret")}
    </button>
    <section class="v2-life-panel" id="v2-life-panel-${key}" aria-labelledby="v2-life-title-${key}"${open ? "" : " hidden"}>
      <h3 id="v2-life-title-${key}">${t("l2.life.title." + key)}</h3>
      <ol>${steps.map(([kind, id, reason], j) => {
        const label = kind === "place" && !v2ExploreProv ? "explorer" : id;
        return `<li><button type="button" class="v2-life-step" data-life-kind="${kind}" data-life-id="${id}" data-home-return="${key}:${j}">
          <span><strong>${t("l2.life.step." + label)}${kind === "topic" ? t("l2.life.english") : ""}</strong> <small>${t("l2.life.why." + reason)}</small></span>${icon("arrowRight")}
        </button></li>`;
      }).join("")}</ol>
      <button class="btn btn-primary" type="button" data-nav="life-${key}">${t("l2.life.answer")} ${icon("arrowRight")}</button>
      ${note}
    </section>`;
  }).join("");
}

// Each row contributes to exactly one kind. Keep the two largest kinds and
// group the rest as Other if showing them all would take more than three chips.
const V2_CAT_KINDS = {
  "Housing": "housing", "Home support": "home", "Home": "home", "Daily living supports": "daily", "Community supports": "daily",
  "Family": "family", "Family supports": "family", "Children": "family",
  "Transit": "transit", "Recreation": "recreation", "Getting around & recreation": "aroundAndRec", "Getting around": "around", "Parking": "parking",
  "Health": "health", "Health (for children)": "health", "Equipment": "equipment", "Health & equipment": "combinedHealth",
  "Income support": "income", "Money": "income", "Money (for parents)": "familyPayments", "Tax": "tax", "Money & taxes": "tax", "Money & savings": "savings",
  "Education": "education", "Employment": "work", "Work": "work",
};
const V2_CAT_TONES = { money: "income", health: "health", "getting-around": "discount", employment: "grant", education: "tax", family: "service" };
function v2CatData(key) {
  const rows = CATALOGUE_INDEX.filter(row => catalogueMatches(row, v2CatsProv || "all", key));
  const split = v2LevelCounts(rows);
  const kinds = new Map();
  for (const [, , , category] of rows) {
    const kind = V2_CAT_KINDS[category] || "other";
    kinds.set(kind, (kinds.get(kind) || 0) + 1);
  }
  const chips = [...kinds.entries()].filter(([kind]) => kind !== "other").sort((a, b) => b[1] - a[1]);
  if (chips.length + Number(kinds.has("other")) > 3) chips.length = 2;
  const remaining = rows.length - chips.reduce((n, [, count]) => n + count, 0);
  if (remaining) chips.push(["other", remaining]);
  const levels = v2LevelKeys.filter((k) => split[k]);
  return {
    n: rows.length, countLabel: t(rows.length === 1 ? "l2.cat.one" : "l2.catPrograms"),
    chips: chips.map(([kind, count]) => `<span class="v2-cat-kind">${t("l2.cat.kind." + kind)} <b>${count}</b></span>`).join(" ") || t("l2.cat.none"),
    bar: levels.map((k) => `<i class="${k}" style="flex-grow:${split[k]}"></i>`).join(""),
    legend: levels.map((k) => `<span class="${k}">${t(v2LevelLabels[k])} ${split[k]}</span>`).join(" "),
  };
}

function renderLandingV2() {
  const esc = reqEscape;
  if (v2ExploreProv === undefined) v2ExploreProv = COVERED_PROVINCES.includes(answers.province) ? answers.province : null;
  const returning = landingFocus?.split(":")[0];
  if (V2_LIFE.some(([key]) => key === returning)) v2LifeSelected = returning;
  const pause = `<button class="v2-pause" type="button" aria-pressed="false" aria-label="${t("l2.pause")}" title="${t("l2.pause")}"><svg class="pz" viewBox="0 0 24 24" aria-hidden="true"><rect x="7" y="6" width="3.2" height="12" rx="1"/><rect x="13.8" y="6" width="3.2" height="12" rx="1"/></svg><svg class="pl" viewBox="0 0 24 24" aria-hidden="true"><path d="M8 6.2v11.6c0 .8.9 1.3 1.6.8l8.6-5.8c.6-.4.6-1.2 0-1.6L9.6 5.4C8.9 4.9 8 5.4 8 6.2z"/></svg></button>`;
  const tabsBlock = (id, title, sub, items, lede) => `<div class="v2-tabs"><h2 id="${id}-h">${title}${sub ? ` <span>${sub}</span>` : ""}</h2>${lede ? `<p class="v2-lede">${lede}</p>` : ""}<div role="tablist" aria-label="${title.replace(/<[^>]+>/g, "")}">${items.map(([h, p], i) =>
    `<button class="v2-tab" role="tab" type="button" id="${id}tab${i}" aria-controls="${id}panel${i}" aria-selected="${i === 0}" tabindex="${i === 0 ? 0 : -1}"><span class="bar" aria-hidden="true"></span><b>${t(h)}</b><small><span><span class="v2-tab-d"><i>${t(p)}</i></span></span></small></button>`).join("")}</div>${pause}</div>`;
  // Each panel: one sentence for screen readers, then its session, which they skip.
  const stage = (id, panels) => `<div class="v2-stage">${panels.map(([sr, html], i) => `<div role="tabpanel" id="${id}panel${i}" aria-labelledby="${id}tab${i}"${i ? " hidden" : ""}><p class="sr-only">${t(sr)}</p>${html}</div>`).join("")}</div>`;

  /* Searching on your own. The window is made up and hidden from assistive tech; the text beside
     it says the same. It leads into "Start with one" below. */
  const compare = `
    <section class="v2-sec v2-compare" aria-labelledby="v2cmp-h">
      <div class="v2-demo v2-search" data-step="0">
        ${v2DemoBrowser()}
        <div class="v2-search-side">
          <h2 id="v2cmp-h">${t("prob.title")}</h2>
          <ul class="sr-only">${[1, 2, 3, 4].map((i) => `<li>${t("prob.bad" + i)}</li>`).join("")}</ul>
          <p class="v2-tabs-n" aria-hidden="true"><b class="js-tabs">1</b> <span class="js-tabword">${t("l2.cmpTab1")}</span></p>
          <p class="v2-search-end">${t("l2.cmpSelfEnd")}</p>
          ${pause}
        </div>
      </div>
    </section>`;

  // Start with one: the tax credit leads, then the four programs that need it. Amounts come from BENEFIT_VALUES.
  const startFirst = `
    <section class="v2-sec v2-start" aria-labelledby="v2start-h">
      <h2 id="v2start-h">${t("st.h1")} <span>${t("st.h2")}</span></h2>
      <div class="st-grid">
        <div class="st-lead"><p>${t("st.here")}</p><h3>${t("l2.cmpP1")}</h3><p class="st-about">${t("st.about")}</p>
          <button class="btn st-go" type="button" data-start-guide="dtc">${t("st.apply")} ${icon("arrowRight")}</button></div>
        ${V2_START.map(([id, key]) => { const v = BENEFIT_VALUES[id], monthly = !!v.monthlyMax; return `<button class="st-card st-${key}" type="button" data-start-guide="${id}">
          <span class="st-name">${t(`st.${key}`)}</span> <span class="st-who">${t(`st.${key}Who`)}</span>
          <span class="st-amt"><small>${t("st.upTo")}</small> <strong>${v2Money(monthly ? v.monthlyMax : v.annualMax)}</strong> <small>${t(monthly ? "st.month" : "st.year")}${v.year ? ` (${v.year})` : ""}</small></span>${icon("arrowRight")}
        </button>`; }).join("")}
      </div>
      <p class="st-note">${t("st.note")}</p>
    </section>`;

  return `
  <section class="landing v2-landing">
    <section class="hero-full">
      <div class="hero-atmos" aria-hidden="true"></div>
      <div class="hero-inner">
        <span class="eyebrow"><span class="dot"></span>${t("l2.eyebrow")}</span>
        <h1 class="hero-title">${t("land.title")}</h1>
        <p class="hero-sub">${t("land.sub")}</p>
        <div class="hero-cta">
          <button class="btn btn-primary js-start">${t("land.find")} ${icon("arrowRight")}</button>
          <button class="btn btn-ghost js-browse">${icon("search")} ${t("menu.browse")}</button>
        </div>
        <div class="trust">
          <span>${icon("lock")}${t("trust.private")}</span>
          <span>${icon("check")}${t("trust.free")}</span>
          <span>${icon("link")}${t("trust.official")}</span>
        </div>
        <p class="hero-today">${t("today.ask")} <a class="linklike" href="${LANG === "fr" ? "/fr/aide-maintenant" : "/help-today"}">${t("today.link")}</a></p>
        <button class="linklike hero-motion" id="heroMotion" type="button">${t(a11y.motion ? "display.motionPlay" : "display.motionPause")}</button>
      </div>
    </section>

    <div class="hero-preview-wrap v2-explore-wrap">
      <section class="preview v2-explore" aria-labelledby="v2ex-h">
        ${v2BrowserBar("abilityfinder.ca")}
        <div class="v2-explore-grid">
          <div class="v2-explore-controls">
            <h2 class="v2-kicker" id="v2ex-h">${t("l2.exLabel")}</h2>
            <label class="v2-field"><span>${t("l2.exWhere")}</span>
              <select id="v2ex-prov" class="select-input">
                ${v2ProvinceOptions(v2ExploreProv, "l2.exCanada")}
              </select>
            </label>
            <fieldset class="v2-chipset"><legend>${t("l2.exTopic")}</legend>
              ${[["all", "grid", t("l2.exAll")], ...THEMES.map((th) => [th.key, th.icon, t("l2.th." + th.key)])].map(([key, ic, label]) =>
                `<button type="button" class="v2-chip" data-ex-theme="${key}" aria-pressed="${v2ExploreTheme === key}">${icon(ic)}${label}</button>`).join("")}
            </fieldset>
            <div class="v2-mix" aria-hidden="true"><p>${t("l2.exMix")}</p>${v2LevelKeys.map((k) => `<div class="v2-mix-row ${k}"${!v2ExploreProv && k !== "f" ? " hidden" : ""}><span>${t(v2LevelLabels[k])}</span><b data-n="0">0</b><i><i></i></i></div>`).join("")}<p class="v2-mix-hint"${v2ExploreProv ? " hidden" : ""}>${t("l2.exPick")}</p></div>
          </div>
          <div class="v2-explore-out">
            <div class="v2-count"><span aria-hidden="true"><b id="v2ex-n" data-n="0">0</b> <span id="v2ex-lbl">${t("l2.exCount")}</span></span><p class="v2-split" id="v2ex-split" aria-hidden="true"></p><p class="sr-only" id="v2ex-status" role="status"></p></div>
            <p class="v2-top-lbl">${t("l2.exTop")}</p>
            <ul class="v2-ex-list" id="v2ex-list"></ul>
            <p class="v2-ex-note">${icon("info")}${t("l2.exNote")}</p>
            <div class="v2-ex-actions">
              <button class="btn btn-primary js-start">${t("l2.exCta")} ${icon("arrowRight")}</button>
              <button class="btn btn-ghost" type="button" id="v2ex-all">${t("l2.exSeeAll")}</button>
            </div>
          </div>
        </div>
      </section>
    </div>

    <section class="v2-sources" aria-label="${t("v2.sourcesLabel")}"><p>${t("v2.sources")}</p><div class="v2-marquee" aria-hidden="true"><div class="v2-track">${(() => { const d = ["canada.ca", "alberta.ca", "gov.bc.ca", "ontario.ca", "saskatchewan.ca", "gov.mb.ca", "gnb.ca", "novascotia.ca", "princeedwardisland.ca", "gov.nl.ca", "quebec.ca", "ramq.gouv.qc.ca"]; return [...d, ...d].map((x) => `<span>${x}</span>`).join(""); })()}</div></div></section>

    ${compare}

    ${startFirst}

    <section class="v2-sec v2-feat v2-how reveal-v2" aria-labelledby="v2how-h">
      ${tabsBlock("v2how", t("l2.howH"), "", [["how.1h", "how.1p"], ["how.2h", "how.2p"], ["how.3h", "how.3p"]], t("l2.howSub"))}
      ${stage("v2how", v2HowDemos().map((html, i) => [`l2.srHow${i + 1}`, html]))}
    </section>

    <section class="v2-sec v2-feat reveal-v2" aria-labelledby="v2feat-h">
      ${tabsBlock("v2feat", t("v2.featH"), t("v2.featH2"), [["v2.f1h", "v2.f1p"], ["v2.f2h", "v2.f2p"], ["v2.f3h", "v2.f3p"], ["v2.f4h", "v2.f4p"]])}
      ${stage("v2feat", v2FeatDemos().map((html, i) => [`l2.srFeat${i + 1}`, html]))}
    </section>

    <section class="v2-sec life-events reveal-v2" aria-labelledby="life-events-title">
      <div class="v2-sec-head stacked"><h2 class="v2-h2" id="life-events-title">${t("l2.life.h")}</h2><p>${t("l2.lifeSub")}</p></div>
      <div class="v2-life">${v2LifeHtml()}</div>
    </section>

    <section class="v2-sec v2-cats reveal-v2" aria-labelledby="v2cats-h">
      <div class="v2-cat-head">
        <div class="v2-sec-head stacked"><h2 class="v2-h2" id="v2cats-h">${t("l2.catH")}</h2><p>${t("l2.catSub")}</p></div>
        <label class="v2-field" for="v2cats-prov"><span>${t("l2.cat.place")}</span><select id="v2cats-prov" class="select-input">${v2ProvinceOptions(v2CatsProv, "l2.cat.canada")}</select></label>
      </div>
      <p class="sr-only" id="v2cats-status" role="status"></p>
      <div class="v2-cat-grid">
        ${THEMES.map((th) => {
          const key = th.key, label = t("l2.th." + key), { n, countLabel, chips, bar, legend } = v2CatData(key);
          return `<button type="button" class="v2-cat" data-cat-theme="${key}" data-home-return="cat:${key}" aria-labelledby="v2cat-${key}" aria-describedby="v2cat-info-${key}">
            <span class="v2-cat-top"><span class="v2-ic program-kind ${V2_CAT_TONES[key]}">${icon(th.icon)}</span><span class="v2-cat-n" aria-hidden="true"><b data-n="${n}">${n}</b> <span>${countLabel}</span></span></span>
            <span class="v2-cat-name" id="v2cat-${key}">${label}</span>
            <span class="v2-cat-details" id="v2cat-info-${key}">
              <span class="sr-only v2-cat-total">${n} ${countLabel}.</span>
              <span class="v2-cat-eg">${chips}</span>
              <span class="v2-cat-bar" aria-hidden="true">${bar}</span>
              <span class="v2-cat-legend"${legend ? "" : " hidden"}>${legend}</span>
            </span>
            <span class="v2-cat-go">${t("l2.catBrowse")} ${icon("arrowRight")}</span>
          </button>`;
        }).join("")}
      </div>
      <p class="cats-note">${t("cats.note")}</p>
    </section>

${landingTailHtml()}
  </section>`;
}

/* Fills the explorer's results from the catalogue index; loads a province's
   program names the first time that province is picked. */
function v2ExploreUpdate(root) {
  const out = root.querySelector(".v2-explore-out");
  if (!out) return;
  const prov = v2ExploreProv, theme = v2ExploreTheme;
  const rows = v2CatalogRows(prov, theme);
  const counts = v2LevelCounts(rows);
  v2CountTo(root.querySelector("#v2ex-n"), rows.length);
  root.querySelector("#v2ex-lbl").textContent = rows.length === 1 ? t("l2.exCountOne") : t("l2.exCount");
  root.querySelector("#v2ex-split").textContent = prov ? t("l2.exSplit").replace("{f}", counts.f).replace("{p}", counts.p).replace("{l}", counts.l) : t("l2.exFedOnly");
  // One announcement with the final numbers (the visible count animates, so it is hidden from screen readers).
  root.querySelector("#v2ex-status").textContent = `${rows.length} ${root.querySelector("#v2ex-lbl").textContent}. ${root.querySelector("#v2ex-split").textContent}${prov ? "" : " " + t("l2.exPick")}`;
  root.querySelector(".v2-mix-hint").hidden = !!prov;
  v2LevelKeys.forEach((k) => {
    const row = root.querySelector(`.v2-mix-row.${k}`), n = counts[k];
    row.hidden = !prov && k !== "f";
    v2CountTo(row.querySelector("b"), n);
    row.querySelector("i i").style.transform = `scaleX(${rows.length ? n / rows.length : 0})`;
  });
  const list = root.querySelector("#v2ex-list");
  const ids = new Set(rows.map((r) => r[0]));
  const loaded = BENEFITS.filter((b) => ids.has(b.id));
  // Counts include shared cities in other packs. The preview uses the selected
  // province's pack and records already loaded, without fetching extra packs.
  if (rows.some(([, , pack]) => pack === prov && pack) && !AF_LOADED_PACKS.has(prov)) {
    list.innerHTML = Array.from({ length: 5 }, () => `<li class="v2-skel" aria-hidden="true"><i></i><span></span></li>`).join("") + `<li class="sr-only">${t("l2.exLoading")}</li>`;
    ensurePacks([prov]).then(() => {
      if (v2ExploreProv === prov && v2ExploreTheme === theme && root.isConnected) {
        v2ExploreUpdate(root);
        focusLandingOrigin(root);
      }
    })
      .catch(() => { if (v2ExploreProv === prov && root.isConnected) list.innerHTML = `<li class="v2-ex-err">${t("l2.exError")}</li>`; });
    return;
  }
  const top = loaded.sort((a, b) => priorityScore(b) - priorityScore(a)).slice(0, 5);
  // One line of the summary; the guide has it in full. Amounts stay out of this list.
  const line = (b) => b.summary && !b.summary.includes("$") ? `<small class="v2-ex-sum" lang="${recLang(b)}">${b.summary}</small>` : "";
  list.innerHTML = top.map((b, i) => `<li style="--i:${i}"><button type="button" class="v2-ex-item" data-id="${reqEscape(b.id)}" data-home-return="explorer-${reqEscape(b.id)}"><span class="v2-ic">${icon(v2ThemeIcon(benefitTheme(b)))}</span><span class="v2-row-t"><b${recLang(b) !== "en" ? ` lang="${recLang(b)}"` : ""}>${reqEscape(b.name)}</b>${line(b)}</span>${levelBadge(b)}${icon("arrowRight")}</button></li>`).join("");
}
function v2ExploreWire(app) {
  const root = app.querySelector(".v2-explore");
  if (!root) return;
  const sel = root.querySelector("#v2ex-prov");
  sel.addEventListener("change", () => {
    v2ExploreProv = sel.value || null;
    const step = app.querySelector('[data-life-kind="place"] strong');
    if (step) step.textContent = t(v2ExploreProv ? "l2.life.step.nearby" : "l2.life.step.explorer");
    v2ExploreUpdate(root);
  });
  root.querySelectorAll("[data-ex-theme]").forEach((chip) => chip.addEventListener("click", () => {
    v2ExploreTheme = chip.dataset.exTheme;
    root.querySelectorAll("[data-ex-theme]").forEach((c) => c.setAttribute("aria-pressed", String(c === chip)));
    v2ExploreUpdate(root);
  }));
  root.querySelector("#v2ex-list").addEventListener("click", (e) => {
    const item = e.target.closest(".v2-ex-item");
    if (item) {
      detailFrom = "landing";
      setState("detail", { detailId: item.dataset.id, homeFrom: v2RememberHome(item) });
    }
  });
  root.querySelector("#v2ex-all").addEventListener("click", () => { browseTheme = v2ExploreTheme; browseQuery = ""; navigateBrowse(); });
  v2ExploreUpdate(root);
}

/* The small sessions on the home page: "searching on your own", and one per tab of "How it works" and "Everything you need to apply".
   Every site, page and post here is made up, and all of it sits inside an aria-hidden
   window with nothing focusable, so nothing in it can be reached or read out. */
const v2Say = (key) => key.includes(".") ? key : t(`l2.${key}`); // "abilityfinder.ca" is already an address
const V2_ICO = { s: "search", m: "list", r: "scale", f: "help", h: "globe", p: "money", a: "compass" };
const v2Ico = (kind) => `<span class="bx-ico k-${kind}">${icon(V2_ICO[kind])}</span>`;
const v2Page = (id, body, cls = "") => `<div class="bx-page${cls && " " + cls}" data-page="${id}"><div class="bx-body">${body}</div></div>`;
function v2BrowserBar(url) {
  const glyph = (d) => `<svg viewBox="0 0 16 16" aria-hidden="true" focusable="false"><path d="${d}"/></svg>`;
  return `<div class="bx-bar" aria-hidden="true">
      <span class="bx-nav"><span class="bx-lights"><i></i><i></i><i></i></span><span class="bx-extra">${glyph("M3 2.5h10a1 1 0 0 1 1 1v9a1 1 0 0 1-1 1H3a1 1 0 0 1-1-1v-9a1 1 0 0 1 1-1ZM6 3v10")}</span>${glyph("M10 3 5 8l5 5")}${glyph("M6 3l5 5-5 5")}</span>
      <span class="bx-addr"><span class="bx-location">${icon("lock")}${icon("search")}<span class="bx-url">${reqEscape(url)}</span></span><span class="bx-reload">${glyph("M12.5 6a5 5 0 1 0 .4 4M13 2v4H9")}</span></span>
      <span class="bx-tools"><span class="bx-extra">${glyph("M6 7H4v7h8V7h-2M8 10V2M5.5 4.5 8 2l2.5 2.5")}</span><span class="bx-new">${glyph("M8 3v10M3 8h10")}</span><span class="bx-extra">${glyph("M2 5h9v9H2zM5 5V2h9v9h-3")}</span></span>
    </div>`;
}
function v2Browser(tabs, url, pages, cls = "") {
  return `<div class="bx-win${cls && " " + cls}${tabs.length > 1 ? " has-tabs" : ""}${cls ? "" : " search-address"}" aria-hidden="true">
    ${v2BrowserBar(url)}
    ${tabs.length > 1 ? `<div class="bx-tabs">${tabs.map(([kind, name], i) => `<span class="bx-tab${i ? "" : " on"}" data-i="${i}"${i ? " hidden" : ""}><span class="bx-x">×</span><span class="bx-tab-label">${v2Ico(kind)}<span class="bx-tt">${reqEscape(name)}</span></span></span>`).join("")}</div>` : ""}
    <div class="bx-load"><i></i></div>
    <div class="bx-view">${pages}<span class="bx-cover top"></span><span class="bx-cover bottom"></span></div>
    <span class="bx-click"></span><svg class="bx-ptr" viewBox="0 0 16 22" aria-hidden="true"><path d="M1 1v16.500l4-3.800 2.700 6.300 3-1.300-2.700-6.200h5.600z"/></svg>
  </div>`;
}
const V2_DEMO_TAB_ICONS = ["s", "m", "s", "f", "r", "m", "p", "s", "h", "f", "r", "s"];
const V2_DEMO_TAB_NAMES = ["cmpNewTab", "cmpSiteManual", "cmpNewTab", "cmpSiteForum", "cmpSiteReg", "cmpSiteManual", "cmpSiteForm", "cmpQuery", "cmpSiteHelp", "cmpSiteForum", "cmpSiteReg", "cmpQuery2"];
function v2DemoBrowser() {
  const tx = v2Say;
  const home = (id, key) => v2Page(id, `<p class="bx-logo">${tx("cmpSearchName")}</p>
    <div class="bx-box">${icon("search")}<span class="bx-typed"><span class="js-type" data-key="${key}"></span><i class="v2-caret"></i></span></div>
    <ul class="bx-sugs">${[0, 1, 2, 3, 4].map((i) => `<li class="bx-sug bx-sug${i}">${icon("search")}<span>${tx("cmpSug" + i)}</span></li>`).join("")}</ul>
    <span class="bx-go">${tx("cmpSearchName")}</span>`, "bx-home");
  const result = (kind, site, crumb, title, snip, extra) => `<div class="bx-r ${extra || ""}"><p class="bx-site">${v2Ico(kind)}<span><span>${tx(site)}</span><small>${tx(crumb)}</small></span></p>
    ${extra === "ad" ? `<p class="bx-ad">${tx("cmpSponsored")}</p>` : ""}<p class="bx-title">${tx(title)}</p><p class="bx-snip">${tx(snip)}</p></div>`;
  const ad = result("p", "cmpSiteAd", "cmpCrumbAd", "cmpAdTitle", "cmpAdSnip", "ad");
  const manual = result("m", "cmpSiteManual", "cmpCrumbManual", "cmpManTitle", "cmpManSnip", "r-manual");
  const reg = result("r", "cmpSiteReg", "cmpCrumbReg", "cmpRegTitle", "cmpRegSnip");
  const forum = result("f", "cmpSiteForum", "cmpCrumbForum", "cmpForTitle", "cmpForSnip", "r-forum");
  const para = (key) => `<p>${tx(key)}</p>`;
  const doc = v2Page("doc", `<p class="bx-docpath">${tx("cmpCrumbManual")} · PDF</p><p class="bx-h">${tx("cmpDocH1")}</p>${["cmpDoc1", "cmpDoc2", "cmpDoc3"].map(para).join("")}<p class="bx-h">${tx("cmpDocH2")}</p>${["cmpDoc4", "cmpDoc5", "cmpDoc6"].map(para).join("")}<p class="bx-h">${tx("cmpDocH3")}</p>${["cmpDoc7", "cmpDoc8", "cmpDoc1", "cmpDoc5"].map(para).join("")}`, "bx-doc");
  const post = (who, when, body, cls) => `<div class="bx-post ${cls || ""}"><p class="bx-who"><b>${tx(who)}</b><small>${tx(when)}</small></p><p>${tx(body)}</p></div>`;
  const thread = v2Page("forum", `<p class="bx-h">${tx("cmpForTitle")}</p>${post("cmpWho1", "cmpWhen1", "cmpPost1")}${post("cmpWho2", "cmpWhen2", "cmpPost2", "reply")}${post("cmpWho3", "cmpWhen3", "cmpPost3", "reply")}`, "bx-forum");
  return v2Browser(V2_DEMO_TAB_NAMES.map((name, i) => [V2_DEMO_TAB_ICONS[i], tx(name)]), tx("cmpAddr"),
    home("home1", "cmpQuery") + v2Page("res1", ad + manual + reg + forum) + doc + home("home2", "cmpQuery2") + v2Page("res2", forum + reg + ad + manual) + thread);
}

/* AbilityFinder's own pages in the demos, drawn like the real wizard, list and guide. */
function v2AfBrowser(pages, second) {
  const head = `<div class="bx-app"><span>${icon("compass")}AbilityFinder</span><span class="v2-ex-tag">${t("l2.example")}</span></div>`;
  return v2Browser([["a", "AbilityFinder"], ...(second ? [["h", second]] : [])], "abilityfinder.ca", head + pages, "af");
}
const v2Btn = (label, cls) => `<span class="bx-btn ${cls}">${label}</span>`;
// A question. `from` and `to`: the progress bar before and after the answer, in percent.
function v2Ask(id, kicker, question, control, from, to) {
  return v2Page(id, `<div class="bx-prog" style="--a:${from / 100};--b:${to / 100}"><i></i></div><p class="bx-kick">${kicker}</p><p class="bx-q">${question}</p>${control}
    <div class="bx-acts">${v2Btn(t("wiz.back"), "ghost")}${v2Btn(t("wiz.next"), "js-next")}</div><p class="bx-note">${icon("lock")}<span>${t("l2.stays")}</span></p>`, "bx-ask");
}
const v2Opts = (labels, pick) => `<div class="bx-opts">${labels.map(([label, sub], i) => `<span class="bx-opt${i === pick ? " js-pick" : ""}"><i></i><span>${label}${sub ? ` <small>${sub}</small>` : ""}</span></span>`).join("")}</div>`;
const v2AgeOpts = () => v2Opts([[t("l2.age1")], [t("l2.age2"), t("l2.cmpA2")], [t("l2.age3")]], 1);
const v2Chips = (labels, cls = "") => `<div class="bx-chips">${labels.map((label) => `<span class="bx-chip ${cls}">${cls ? "" : icon("check")}${label}</span>`).join("")}</div>`;
const v2Row = (ic, name, sub, tone, pill, cls = "", more = "") => `<div class="bx-row ${cls}"><span class="v2-ic">${icon(ic)}</span><div class="bx-row-t"><b>${name}</b><small>${sub}</small></div><span class="v2-pill ${tone}">${pill}</span>${more ? `<div class="bx-more">${more}</div>` : ""}</div>`;
const v2Checks = (keys) => `<div class="bx-checks">${keys.map((key, i) => `<span class="bx-check js-c${i + 1}"><i>${icon("check")}</i><span>${t("l2." + key)}</span></span>`).join("")}</div>`;
const v2Ready = (n, m) => t("l2.ready").replace("{n}", n).replace("{m}", m);
const v2Guide = (id, extra) => v2Page(id, `<p class="bx-kick">${t("l2.fdFed")}</p><p class="bx-q">${t("l2.cmpP1")}</p>
  <p class="bx-sub"><b>${t("guide.need")}</b><small class="js-ready">${v2Ready(0, 3)}</small></p>${v2Checks(["hg1", "hg2", "hg3"])}${extra}`);

/* One window per tab: "How it works", then "Everything you need to apply". */
function v2HowDemos() {
  const lines = (n) => Array.from({ length: n }, () => `<span class="bx-line"></span>`).join("");
  return [
    v2AfBrowser(v2Ask("who", t("l2r.q.forWho"), t("l2.hq"), v2Opts([[t("l2.hq1")], [t("l2.hq2")], [t("l2.hq3")]], 0), 6, 14)
      + v2Ask("age", t("l2r.q.age"), t("l2.ageQ"), v2AgeOpts(), 14, 26)),
    v2AfBrowser(v2Page("list", `<p class="bx-q">${t("l2.hrH")}</p>${v2Chips([t("l2.cmpA1"), t("l2.cmpA2"), t("l2.cmpA3")])}
      <div class="bx-filter"><span class="js-all on">${t("l2.exAll")}</span><span class="js-money">${t("l2.th.money")}</span></div>
      <div class="bx-rows">${v2Row("money", t("l2.cmpP1"), t("l2.fdFed"), "q", t("l2.cmpS4"), "js-r1", `<b>${t("l2.why")}</b><span>${icon("check")}${t("l2.fdWhy1")}</span>`)}${v2Row("transit", t("l2.fd3"), t("l2.fdLocal"), "q", t("l2.cmpS2"), "js-r2")}${v2Row("money", t("l2.cmpP3"), t("l2.fdFed"), "q", t("l2.cmpS3"), "js-r3")}</div>`)),
    v2AfBrowser(v2Guide("guide", `<p class="bx-note">${icon("clock")}<span>${t("l2.hgChecked")}</span></p>${v2Btn(`${t("l2.applyOfficial")} ${icon("external")}`, "js-apply")}`)
      + v2Page("official", `<p class="bx-kick">${t("l2.example")}</p><p class="bx-q">${t("l2.offH")}</p><p class="bx-offp">${t("l2.offP")}</p><div class="bx-form">${lines(5)}</div>`, "bare"), t("l2.official")),
  ];
}
function v2FeatDemos() {
  // A 30-day example month: 17 closes, 10 is the reminder, 24 is a date that is not final.
  const cal = Array.from({ length: 35 }, (_, i) => { const d = i - 2; return `<span class="${{ 10: "js-rem", 17: "hit", 24: "draft" }[d] || ""}">${d > 0 && d <= 30 ? d : ""}</span>`; }).join("");
  const days = Array.from({ length: 7 }, (_, i) => `<small>${new Date(2024, 0, 7 + i).toLocaleDateString(LANG, { weekday: "narrow" })}</small>`).join(""); // Sunday first
  const docs = ["fk1", "fk2", "fk3", "fk4", "fk5"];
  const wait = t("v2.p1b");
  return [
    v2AfBrowser(v2Page("list", `<p class="bx-q">${t("l2.hrH")}</p><div class="bx-rows">${v2Row("money", t("l2.fd1"), t("l2.fdFed"), "ok", t("l2.cmpS1"), "js-r1", `<b>${t("l2.fdAnsH")}</b><span>${icon("check")}${t("l2.fdWhy1")}</span><b>${t("l2.fdStillH")}</b><span class="q">${icon("info")}${t("l2.fdStill")}</span>`)}${v2Row("money", t("l2.fd2"), t("l2.fdWhy2"), "q", wait, "js-r2")}${v2Row("transit", t("l2.fd3"), t("l2.fdWhy3"), "q", wait, "js-r3")}</div>`)),
    v2AfBrowser(v2Page("cal", `<p class="bx-q">${t("v2.f2h")}</p><div class="bx-cal"><div class="bx-cal-grid">${days}${cal}</div><div class="bx-cal-side"><p class="bx-kick">${t("l2.fcMonth")}</p>
      <p class="bx-date hit"><i></i>${t("l2.fcClose")}</p><p class="bx-date draft"><i></i>${t("l2.fcDraft")}</p>${v2Btn(`${icon("clock")} ${t("dates.add")}`, "ghost js-add")}</div></div><p class="bx-toast">${icon("check")}<span>${t("l2.fcToast")}</span></p>`)),
    v2AfBrowser(v2Page("docs", `<p class="bx-q">${t("v2.f3h")}</p><p class="bx-sub"><b>${t("l2.fkH")}</b><small class="js-ready">${v2Ready(0, 5)}</small></p><div class="bx-prog meter"><i></i></div>${v2Checks(docs)}`)),
    v2AfBrowser(v2Page("help", `<p class="bx-q">${t("v2.f4h")}</p><div class="bx-rows">${v2Row("phone", t("l2.fh1"), t("l2.fh1s"), "ok", t("l2.fhFree"), "js-r1", `<span>${icon("phone")}${t("l2.fhCall")}</span><span>${icon("lock")}${t("l2.fhPriv")}</span>`)}${v2Row("scale", t("l2.fh2"), t("l2.fh2p"), "ok", t("l2.fhFree"), "js-r2")}${v2Row("help", t("l2.fh3"), t("l2.fh3p"), "ok", t("l2.fhFree"), "js-r3")}</div>`)),
  ];
}

/* The timelines. One row per scene, played in order; every time is in milliseconds from
   the start of its scene.
   page: which page shows · tabs: tabs drawn (the newest is in front; 1 if absent) · pile: tabs
   open one by one · url: address bar · load: loading time · type: the query being typed
   move: pointer stops [ms, target]: a selector in the page, "page|selector" for another page,
   "+" or [x, y] as fractions of the window · scroll: [ms, pixels, selector (to its top) or
   "fit selector" (just far enough to show all of it)]
   click: time or times, each on the stop the pointer rests at · hover: when the last one lights up
   do: [ms, selector, change] with change "class", "-class" or "=n/m" for a ready count; it stays */
const V2_DEMO_SCENES = [
  { id: "home", ms: 3100, page: "home1", tabs: 1, url: "cmpAddr", type: { key: "cmpQuery", from: 300, to: 2250 }, move: [[0, [0.86, 0.9]], [2200, [0.86, 0.9]], [2900, ".bx-sug0 span"]], click: 2950 },
  { id: "results", ms: 2900, page: "res1", tabs: 1, url: "cmpQuery", load: 600, scroll: [[0, 0], [1100, 0], [1900, 56]], move: [[0, [0.5, 0.5]], [1900, [0.5, 0.5]], [2500, ".r-manual .bx-title"]], hover: 2450, click: 2750 },
  { id: "manual", ms: 3000, page: "doc", tabs: 2, url: "cmpUrlManual", slide: true, load: 400, scroll: [[0, 0], [700, 0], [1500, 120], [2000, 120], [2800, 270]], move: [[0, [0.82, 0.62]], [2400, [0.82, 0.62]], [2900, "+"]], click: 2950 },
  { id: "search-again", ms: 1700, page: "home2", tabs: 3, url: "cmpAddr", slide: true, type: { key: "cmpQuery2", from: 150, to: 1150 }, move: [[0, "+"], [800, "+"], [1450, ".bx-sug4 span"]], click: 1550 },
  { id: "results-again", ms: 1500, page: "res2", tabs: 3, url: "cmpQuery2", load: 350, move: [[0, "home2|.bx-sug4 span"], [950, ".r-forum .bx-title"]], hover: 900, click: 1250 },
  { id: "forum", ms: 1900, page: "forum", tabs: 4, url: "cmpUrlForum", slide: true, load: 300, scroll: [[0, 0], [800, 0], [1600, 90]], move: [[0, [0.7, 0.55]], [1900, [0.9, 0.12]]] },
  { id: "pile-manual", ms: 600, page: "doc", tabs: 6, pile: true, url: "cmpUrlManual", slide: true, move: [[0, [0.9, 0.12]]] },
  { id: "pile-results", ms: 600, page: "res1", tabs: 8, pile: true, url: "cmpQuery", slide: true, move: [[0, [0.9, 0.12]]] },
  { id: "pile-forum", ms: 600, page: "forum", tabs: 10, pile: true, url: "cmpUrlForum", slide: true, move: [[0, [0.9, 0.12]]] },
  { id: "stuck", ms: 1500, page: "res2", tabs: 12, pile: true, url: "cmpQuery2", move: [[0, [0.9, 0.12]], [900, [0.9, 0.82]]] },
];
const v2Length = (scenes) => scenes.reduce((sum, s) => sum + s.ms, 0);
const V2_DEMO_END = v2Length(V2_DEMO_SCENES);
// When the tab count and the closing line change colour (data-step 1 to 4).
const V2_DEMO_STEPS = [2500, 5600, 14100, 16000];
const V2_HOW_SCENES = [
  [{ id: "who", ms: 2500, page: "who", move: [[0, [0.82, 0.86]], [450, [0.82, 0.86]], [1100, ".js-pick"]], click: 1200, do: [[1220, ".js-pick", "pick"], [1700, ".bx-prog", "on"]] },
    { id: "age", ms: 3000, page: "age", move: [[0, "who|.js-pick"], [600, "who|.js-pick"], [1200, ".js-pick"], [1700, ".js-pick"], [2300, ".js-next"]], click: [1300, 2400], do: [[1320, ".js-pick", "pick"], [2500, ".bx-prog", "on"]] }],
  [{ id: "list", ms: 5600, page: "list", move: [[0, [0.94, 0.95]], [1900, [0.94, 0.95]], [2500, ".js-money"], [3300, ".js-money"], [3900, ".js-r1 b"]], click: [2600, 4000],
    do: [[500, ".js-r1", "in"], [850, ".js-r2", "in"], [1200, ".js-r3", "in"], [2620, ".js-all", "-on"], [2620, ".js-money", "on"], [2700, ".js-r2", "-in"], [2950, ".js-r2", "gone"], [4020, ".js-r1", "open"]] }],
  [{ id: "guide", ms: 3900, page: "guide", scroll: [[0, 0], [2000, 0], [2350, "fit .js-apply"]], move: [[0, [0.84, 0.88]], [400, [0.84, 0.88]], [950, ".js-c1"], [1350, ".js-c1"], [1750, ".js-c2"], [2400, ".js-c2"], [3000, ".js-apply"]], click: [1050, 1850, 3400],
    do: [[1070, ".js-c1", "on"], [1070, ".js-ready", "=1/3"], [1870, ".js-c2", "on"], [1870, ".js-ready", "=2/3"]] },
    { id: "official", ms: 1700, page: "official", tabs: 2, url: "offUrl", slide: true, load: 500, move: [[0, "guide|.js-apply"]] }],
];
const V2_FEAT_SCENES = [
  [{ id: "list", ms: 4800, page: "list", move: [[0, [0.94, 0.95]], [1900, [0.94, 0.95]], [2700, ".js-r1 b"]], click: 2850, do: [[400, ".js-r1", "in"], [800, ".js-r2", "in"], [1200, ".js-r3", "in"], [2870, ".js-r1", "open"]] }],
  [{ id: "cal", ms: 5200, page: "cal", move: [[0, [0.9, 0.9]], [500, [0.9, 0.9]], [1200, ".bx-cal-grid .hit"], [2000, ".bx-cal-grid .hit"], [2800, ".js-add"]], click: [1350, 2950], do: [[1370, ".bx-cal-grid .hit", "on"], [3050, ".js-rem", "rem"], [3050, ".bx-toast", "on"]] }],
  [{ id: "docs", ms: 5400, page: "docs", move: [[0, [0.88, 0.9]], [400, [0.88, 0.9]], ...[1, 2, 3, 4, 5].flatMap((n) => [[n * 850 + 50, `.js-c${n}`], [n * 850 + 400, `.js-c${n}`]])], click: [1, 2, 3, 4, 5].map((n) => n * 850 + 120),
    do: [1, 2, 3, 4, 5].flatMap((n) => [[n * 850 + 140, `.js-c${n}`, "on"], [n * 850 + 140, ".js-ready", `=${n}/5`], [n * 850 + 140, ".meter", `m${n}`]]) }],
  [{ id: "help", ms: 4600, page: "help", move: [[0, [0.9, 0.9]], [1700, [0.9, 0.9]], [2500, ".js-r1 b"]], click: 2650, do: [[300, ".js-r1", "in"], [700, ".js-r2", "in"], [1100, ".js-r3", "in"], [2670, ".js-r1", "open"]] }],
];

const v2Ease = (k) => k <= 0 ? 0 : k >= 1 ? 1 : k < 0.5 ? 2 * k * k : 1 - 2 * (1 - k) * (1 - k);
// Uneven, like a person typing: the share of the time each character takes.
const V2_PACE = [1, 0.7, 1.5, 0.8, 0.9, 1.9, 0.6, 1.1, 0.8, 1.3, 0.7];
function v2Typed(text, k) {
  const weights = [...text].map((c, i) => V2_PACE[i % V2_PACE.length] + (c === " " ? 0.7 : 0));
  let left = k * weights.reduce((a, b) => a + b, 0), n = 0;
  while (n < text.length && left >= weights[n]) left -= weights[n++];
  return k >= 1 ? text : text.slice(0, n);
}

/* Draws one window at any moment of its timeline, from the time alone, so a pause, a
   print or a rebuild always gives the same frame. Positions are measured once and kept
   until measure() is called (resize, fonts) or a `do` step changes the layout. */
function v2Window(win, scenes, { tabName, counted } = {}) {
  const $ = (sel, root = win) => root.querySelector(sel);
  const all = (sel, root = win) => [...root.querySelectorAll(sel)];
  const view = $(".bx-view"), tabEls = all(".bx-tab"), url = $(".bx-url"), ptr = $(".bx-ptr"), ring = $(".bx-click"), bar = $(".bx-load i"), covers = all(".bx-cover");
  const pages = Object.fromEntries(all(".bx-page").map((el) => [el.dataset.page, el]));
  const end = v2Length(scenes), home = url.textContent;
  const typing = Object.entries(pages).filter(([, el]) => $(".js-type", el));

  // Lasting changes: put everything back as it was, then apply all that has happened so far.
  const steps = [], first = new Map();
  scenes.reduce((from, scene) => { (scene.do || []).forEach(([ms, sel, change]) => steps.push([from + ms, $(sel, pages[scene.page]), change])); return from + scene.ms; }, 0);
  steps.forEach(([, el, change]) => { if (!first.has(el)) first.set(el, [el.className, change[0] === "=" ? el.textContent : null]); });
  let done = 0;
  const apply = (time) => {
    const now = steps.filter(([at]) => at <= time).length;
    if (now === done) return;
    done = now;
    first.forEach(([cls, text], el) => { el.className = cls; if (text !== null) el.textContent = text; });
    steps.slice(0, now).forEach(([, el, change]) => {
      if (change[0] === "=") el.textContent = v2Ready(...change.slice(1).split("/"));
      else if (change[0] === "-") el.classList.remove(change.slice(1));
      else el.classList.add(change);
    });
  };

  let kept = new Map();
  const keep = (key, make) => { const id = `${key}|${done}`; if (!kept.has(id)) kept.set(id, make()); return kept.get(id); };
  const size = () => keep("size", () => { const b = win.getBoundingClientRect(), v = view.getBoundingClientRect(); return { w: b.width, h: b.height, x: v.left - b.left, y: v.top - b.top, inner: win.clientWidth }; });
  /* Text is never left half showing: a scroll comes to rest on a line, and a line that
     does not fit above the bottom edge is covered. */
  const lines = (name) => keep(`lines|${name}`, () => {
    const body = pages[name].firstElementChild, top = body.getBoundingClientRect().top, found = [];
    const walker = document.createTreeWalker(body, NodeFilter.SHOW_TEXT), range = document.createRange();
    for (let node = walker.nextNode(); node; node = walker.nextNode()) {
      if (!node.textContent.trim()) continue;
      range.selectNodeContents(node);
      for (const r of range.getClientRects()) found.push([r.top - top - 1, r.bottom - top + 1]);
    }
    all(".bx-ico, .bx-go, .bx-box, .bx-btn, .bx-opt, .bx-chip, .v2-ic, .v2-pill", body).forEach((el) => { const r = el.getBoundingClientRect(); if (r.height) found.push([r.top - top, r.bottom - top]); });
    return found;
  });
  const rest = (name, wanted) => !wanted ? 0 : keep(`rest|${name}|${wanted}`, () => {
    const body = pages[name].firstElementChild, all = lines(name);
    const fit = String(wanted).startsWith("fit ");
    let y = wanted;
    if (typeof wanted === "string") {
      const r = $(fit ? wanted.slice(4) : wanted, body).getBoundingClientRect(), top = body.getBoundingClientRect().top;
      y = fit ? Math.max(0, Math.min(r.top - top, r.bottom - top - pages[name].clientHeight)) : r.top - top;
    }
    y = Math.min(y, Math.max(0, body.offsetHeight - pages[name].clientHeight));
    for (let i = 0; i < 6; i++) { const cut = all.filter(([a, b]) => a < y && b > y); if (!cut.length) break; y = fit ? Math.max(...cut.map(([, b]) => b)) : Math.min(...cut.map(([a]) => a)); }
    return Math.max(0, Math.round(y));
  });
  const scrollAt = (scene, ms) => {
    const keys = scene.scroll;
    if (!keys) return { y: 0, moving: false };
    let i = 0;
    while (i + 1 < keys.length && keys[i + 1][0] <= ms) i++;
    const [t0, y0] = keys[i], next = keys[i + 1], a = rest(scene.page, y0);
    if (!next || next[1] === y0) return { y: a, moving: false };
    const b = rest(scene.page, next[1]), k = (ms - t0) / (next[0] - t0);
    return { y: a + (b - a) * v2Ease(k), moving: k > 0 && a !== b };
  };
  // Where a pointer stop is, in window pixels. `scrolled`: how far a page is scrolled at the time.
  const point = (page, target, count, scrolled) => {
    const { w, h, x: vx, y: vy } = size();
    if (Array.isArray(target)) return [w * target[0], h * target[1]];
    if (target.includes("|")) [page, target] = target.split("|");
    const el = target === "+" ? $(".bx-new") : $(target, pages[page]);
    const measure = () => {
      const r = el.getBoundingClientRect();
      if (!r.width) return null; // a suggestion that is not listed yet
      const from = target === "+" ? win.getBoundingClientRect() : pages[page].firstElementChild.getBoundingClientRect();
      const top = target === "+" ? [0, 0] : [vx, vy + pages[page].offsetTop];
      return [r.left - from.left + top[0] + Math.min(r.width * 0.55, 120), r.top - from.top + top[1] + r.height * 0.6];
    };
    const id = `at|${page}|${target}|${target === "+" ? count : ""}`;
    const at = keep(id, measure) || (kept.delete(`${id}|${done}`), [0, 0]);
    return [Math.max(4, Math.min(at[0], w - 18)), Math.max(4, Math.min(at[1] - (target === "+" ? 0 : scrolled(page)), h - 24))];
  };

  let shown = "", lit = [];
  all(".hover, .press").forEach((el) => el.classList.remove("hover", "press"));
  const light = (el, cls) => { el.classList.add(cls); lit.push([el, cls]); };
  const draw = (time) => {
    const before = lit; lit = []; // highlights that stay on are left alone, so a still frame costs nothing
    apply(time);
    size(); // before the tabs change, while the window has its real width
    let i = 0, ms = Math.min(time, end);
    while (i < scenes.length - 1 && ms >= scenes[i].ms) ms -= scenes[i++].ms;
    const scene = scenes[i], prior = scenes[i - 1], finished = time >= end;
    win.dataset.scene = scene.id;

    // Tabs: a pile-up opens one at a time. The newest shows first, then the ones behind it.
    const active = (scene.tabs || 1) - 1;
    const count = scene.pile ? Math.min(scene.tabs, (prior ? prior.tabs : 1) + 1 + Math.floor(ms / 250)) : active + 1;
    tabEls.forEach((tab, n) => {
      tab.hidden = n !== active && n >= count - 1;
      tab.classList.toggle("on", n === active);
      const label = tabName && tabName(n, i), span = $(".bx-tt", tab);
      if (label && span.textContent !== label) span.textContent = label;
    });
    win.classList.toggle("crowded", count > (size().inner < 420 ? 2 : 4));
    if (counted) counted(count);

    // Address bar, loading line, pages.
    const address = scene.url ? v2Say(scene.url) : home;
    if (url.textContent !== address) url.textContent = address;
    win.classList.toggle("search-address", scene.url === "cmpAddr" || !!scene.url?.startsWith("cmpQuery"));
    url.classList.toggle("empty", scene.url === "cmpAddr");
    const loading = scene.load && ms < scene.load;
    bar.style.opacity = loading ? "1" : "0";
    bar.style.transform = `scaleX(${loading ? 0.15 + 0.85 * v2Ease(ms / scene.load) : 0})`;
    // As in a browser, a page stays up until the next one arrives: two pages never show at once.
    const waiting = i && !finished && scene.load && !scene.slide && ms < scene.load * 0.5;
    const up = waiting ? prior.page : scene.page;
    const arrived = finished || !i ? 1 : Math.min(1, Math.max(0, (ms - (scene.load ? scene.load * 0.5 : 0)) / 200));

    // Typing and suggestions.
    for (const [name, page] of typing) {
      const out = $(".js-type", page), full = v2Say(out.dataset.key);
      const own = scenes.findIndex((s) => s.page === name), spec = scenes[own].type;
      const value = i > own ? full : i < own ? "" : v2Typed(full, (ms - spec.from) / (spec.to - spec.from));
      if (out.textContent !== value) out.textContent = value;
      let listed = 0;
      all(".bx-sug", page).forEach((li) => {
        const match = value.length > 2 && listed < 4 && li.textContent.trim().toLowerCase().startsWith(value.toLowerCase());
        li.hidden = !match; if (match) listed++;
      });
      page.classList.toggle("suggesting", listed > 0);
    }

    // Read every position first, then write, so a frame never forces a second layout.
    const scroll = scrollAt(scene, ms), behind = prior ? scrollAt(prior, prior.ms).y : 0;
    const scrolled = (page) => page === scene.page ? scroll.y : prior && page === prior.page ? behind : 0;
    const move = scene.move, clicks = [].concat(scene.click ?? []);
    let k = 0;
    while (k + 1 < move.length && move[k + 1][0] <= ms) k++;
    let at = point(scene.page, move[k][1], count, scrolled);
    if (move[k + 1]) {
      const to = point(scene.page, move[k + 1][1], count, scrolled), p = v2Ease((ms - move[k][0]) / (move[k + 1][0] - move[k][0]));
      at = [at[0] + (to[0] - at[0]) * p, at[1] + (to[1] - at[1]) * p];
    }
    // Set off from where the last scene left the pointer, without any frame history.
    if (prior && ms < 250 && !finished) {
      const from = point(prior.page, prior.move[prior.move.length - 1][1], count, () => behind);
      at = at.map((v, axis) => from[axis] + (v - from[axis]) * v2Ease(ms / 250));
    }
    const settled = !scroll.moving && !waiting && (finished || (arrived >= 1 && (!i || ms >= 260)));
    const key = `${up}|${scroll.y}|${settled}|${done}`;
    let cover = null;
    if (key !== shown) {
      shown = key;
      let top = 0, bottom = 0;
      if (settled) {
        const edge = scroll.y + pages[scene.page].clientHeight;
        for (const [a, b] of lines(scene.page)) {
          if (a < scroll.y && b > scroll.y) top = Math.max(top, b - scroll.y);
          if (a < edge && b > edge) bottom = Math.max(bottom, edge - a);
        }
      }
      cover = [Math.ceil(top), bottom ? Math.ceil(bottom) + 2 : 0];
    }

    if (cover) cover.forEach((h, n) => { covers[n].style.height = `${h}px`; });
    for (const [name, el] of Object.entries(pages)) {
      el.style.visibility = name === up ? "visible" : "hidden";
      el.style.transform = name === up && scene.slide && ms < 260 ? `translateX(${Math.round(28 * (1 - v2Ease(ms / 260)))}px)` : "none";
      el.firstElementChild.style.opacity = name === up && !waiting ? String(arrived) : "1";
    }
    if (waiting && prior.page !== scene.page) pages[prior.page].firstElementChild.style.transform = `translateY(${-behind}px)`;
    pages[scene.page].firstElementChild.style.transform = `translateY(${-scroll.y}px)`;
    ptr.style.transform = `translate(${at[0]}px, ${at[1]}px)`;
    const since = ms - (clicks.filter((c) => c <= ms).pop() ?? Infinity), clicking = since >= 0 && since < 250;
    ring.style.opacity = clicking ? String(1 - since / 250) : "0";
    ring.style.transform = `translate(${at[0]}px, ${at[1]}px) scale(${clicking ? 0.3 + since / 220 : 0.3})`;
    // Each click lights up the stop the pointer rests at, until the pointer leaves it again.
    clicks.forEach((c) => {
      let a = move.length - 1;
      while (a > 0 && move[a][0] > c) a--;
      const goal = move[a][1];
      if (typeof goal !== "string" || goal.includes("|")) return;
      while (a + 1 < move.length && move[a + 1][1] === goal) a++;
      if (ms < (scene.hover || c - 120) || (a + 1 < move.length && ms > move[a][0])) return;
      const el = goal === "+" ? $(".bx-new") : $(goal, pages[scene.page]), on = goal.endsWith("span") ? el.parentElement : el;
      light(on, "hover");
      if (ms >= c && ms - c < 250) light(on, "press");
    });
    before.forEach(([el, cls]) => { if (!lit.some(([e, c]) => e === el && c === cls)) el.classList.remove(cls); });
  };
  return { draw, end, measure() { kept = new Map(); shown = ""; } };
}

/* One clock for a section: Pause, the hidden tab, scrolling away and printing all hold it
   exactly where it is. Without motion there is no timer: the finished frame shows and the
   pause button is hidden.
   box: the demo · end(): length · draw(time), measure() · next(): what follows the end (loops if
   absent) · wait(): true to rest on the finished frame · saved: { time, paused } from before a rebuild */
function v2Player({ section, box, end, rest = 300, draw, measure, next, wait, saved, save }) {
  const btn = section.querySelector(".v2-pause"), motion = v2MotionAllowed();
  let { time, paused } = motion && saved || { time: motion ? 0 : end(), paused: false };
  let frame = 0, last = 0, seen = false, held = null; // held: the time put aside while printing
  const redraw = () => { measure(); if (box.isConnected) draw(time); };
  const resting = () => time >= end() + rest && !!wait && wait();
  const tick = (now) => {
    frame = 0;
    if (!section.isConnected) { teardown(); return; }
    // A long gap (a busy tab) does not skip part of the story.
    const passed = Math.min(100, Math.max(0, now - last)); last = now;
    if (held === null) {
      time += passed;
      if (time >= end() + rest) { if (resting()) { draw(time); return; } time = 0; if (next) next(); }
      draw(time);
    }
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    const play = motion && seen && !paused && !document.hidden && !resting();
    if (play && !frame) { last = performance.now(); frame = requestAnimationFrame(tick); }
    if (!play && frame) { cancelAnimationFrame(frame); frame = 0; }
    // Small fades run in CSS; hold those too.
    if (box.getAnimations) box.getAnimations({ subtree: true }).forEach((a) => paused || !seen || document.hidden ? a.pause() : a.play());
  };
  // Print shows the finished frame, then the story carries on from where it was.
  const printing = () => { if (held === null) { held = time; time = end(); redraw(); } };
  const printed = () => { if (held !== null) { time = held; held = null; redraw(); } };
  let io = null, resize = null;
  const teardown = () => {
    if (frame) cancelAnimationFrame(frame);
    frame = 0; io?.disconnect(); resize?.disconnect();
    document.removeEventListener("visibilitychange", sync);
    window.removeEventListener("beforeprint", printing);
    window.removeEventListener("afterprint", printed);
  };
  v2Observers.add({ disconnect() { if (motion) save({ time: held ?? time, paused }); teardown(); } });
  draw(time);
  // Line positions change with the width of the window and when the fonts arrive.
  if ("ResizeObserver" in window) { resize = new ResizeObserver(redraw); resize.observe(box); }
  document.fonts?.ready.then(redraw);
  // Starts a scene; while paused (or without motion) it shows that scene finished instead.
  const player = { sync, start() { time = motion && !paused ? 0 : end(); measure(); draw(time); sync(); } };
  btn.hidden = !motion;
  if (!motion) return player;
  window.addEventListener("beforeprint", printing);
  window.addEventListener("afterprint", printed);
  document.addEventListener("visibilitychange", sync);
  const showPauseState = () => {
    btn.setAttribute("aria-pressed", String(paused)); btn.setAttribute("aria-label", t(paused ? "l2.play" : "l2.pause")); btn.title = t(paused ? "l2.play" : "l2.pause");
    box.classList.toggle("paused", paused);
  };
  showPauseState();
  btn.addEventListener("click", () => {
    paused = !paused;
    if (!paused && time >= end()) time = 0;
    showPauseState();
    sync();
  });
  // Starts when it scrolls into view and rests while it is out of view.
  if ("IntersectionObserver" in window) {
    io = new IntersectionObserver((es) => { seen = es[es.length - 1].isIntersecting; sync(); }, { threshold: 0.3 });
    io.observe(box);
  } else { seen = true; sync(); }
  return player;
}

/* "Searching on your own": one window, and beside it the number of tabs it has open. */
let v2DemoResume = null;
function v2Demo(section) {
  const demo = section.querySelector(".v2-demo"), tabs = demo.querySelector(".js-tabs"), word = demo.querySelector(".js-tabword");
  const own = v2Window(demo.querySelector(".bx-win"), V2_DEMO_SCENES, {
    tabName: (n, i) => v2Say(n === 0 && i > 0 ? "cmpQuery" : n === 2 && i > 3 ? "cmpQuery2" : V2_DEMO_TAB_NAMES[n]),
    counted(count) {
      const noun = v2Say(count === 1 ? "cmpTab1" : "cmpTabs");
      if (tabs.textContent !== String(count)) tabs.textContent = count;
      if (word.textContent !== noun) word.textContent = noun;
    },
  });
  v2Player({
    section, box: demo, end: () => V2_DEMO_END, saved: v2DemoResume, save: (state) => { v2DemoResume = state; },
    measure() { own.measure(); },
    draw(time) {
      own.draw(time);
      const step = V2_DEMO_STEPS.filter((at) => time >= at).length;
      demo.dataset.step = step; demo.dataset.scene = demo.querySelector(".bx-win").dataset.scene;
      V2_DEMO_STEPS.forEach((_, k) => demo.classList.toggle(`s${k + 1}`, step > k));
    },
  });
}

/* Tabs with a session in each panel. The scene, the tab's progress bar and Pause share one
   clock; the next tab comes when the scene is over, but not while the section is hovered or
   has the keyboard focus (the scene itself still plays to its end). */
let v2StageResume = {};
function v2Stage(section) {
  const tabs = [...section.querySelectorAll('[role="tab"]')], panels = [...section.querySelectorAll('[role="tabpanel"]')], list = section.querySelector('[role="tablist"]');
  const id = tabs[0].id, saved = v2StageResume[id], REST = 1400;
  const wins = panels.map((p, k) => v2Window(p.querySelector(".bx-win"), (section.classList.contains("v2-how") ? V2_HOW_SCENES : V2_FEAT_SCENES)[k]));
  let i = saved ? saved.i : 0, over = false, focused = false;
  const show = (n) => {
    i = (n + tabs.length) % tabs.length;
    tabs.forEach((tb, k) => { tb.setAttribute("aria-selected", String(k === i)); tb.tabIndex = k === i ? 0 : -1; tb.querySelector(".bar").style.transform = ""; });
    panels.forEach((p, k) => { p.hidden = k !== i; });
    wins[i].measure();
  };
  show(i);
  const player = v2Player({
    section, box: section.querySelector(".v2-stage"), rest: REST, saved, save: (state) => { v2StageResume[id] = { ...state, i }; },
    end: () => wins[i].end, next: () => show(i + 1), wait: () => over || focused,
    draw(time) { wins[i].draw(time); tabs[i].querySelector(".bar").style.transform = `scaleX(${Math.min(1, time / (wins[i].end + REST))})`; },
    // Every description gets the height of the longest, so the page never moves between tabs.
    measure() { wins[i].measure(); list.style.setProperty("--tab-d", `${Math.max(...tabs.map((tb) => Math.ceil(tb.querySelector("small i").getBoundingClientRect().height)))}px`); },
  });
  const pick = (n, focus) => { show(n); if (focus) tabs[i].focus(); player.start(); };
  tabs.forEach((tb, k) => {
    tb.addEventListener("click", () => pick(k));
    tb.addEventListener("keydown", (e) => {
      const by = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[e.key];
      if (by) { e.preventDefault(); pick(i + by, true); }
    });
  });
  section.addEventListener("pointerenter", () => { over = true; }); section.addEventListener("pointerleave", () => { over = false; player.sync(); });
  section.addEventListener("focusin", (e) => { focused = !e.target.closest(".v2-pause"); }); section.addEventListener("focusout", () => { focused = false; player.sync(); });
}
function v2RememberHome(el) {
  const from = el.dataset.homeReturn || el.dataset.startGuide;
  const homeControls = { v2CatsProv, v2LifeSelected, v2ExploreProv, v2ExploreTheme };
  history.replaceState({ view, stepIndex, detailId, topicId, from, homeControls }, "");
  return from;
}
function v2ReturnHome() {
  // Only entries pushed directly from a marked home entry carry homeFrom.
  if (!history.state?.homeFrom || history.state.view !== view) return false;
  history.back();
  return true;
}
function v2OpenBrowse(el, theme, province = null) {
  browseTheme = theme;
  browseLevel = V2_PROVINCES.find(([code]) => code === province)?.[1] || "all";
  browseDis = browseNeed = "all";
  browseQuery = "";
  setState("browse", { homeFrom: v2RememberHome(el) });
}
function v2LifeWire(app) {
  const root = app.querySelector(".v2-life");
  if (!root) return;
  const picks = [...root.querySelectorAll("[data-life-pick]")];
  const show = (key) => {
    v2LifeSelected = key;
    for (const pick of picks) {
      const open = pick.dataset.lifePick === key;
      pick.setAttribute("aria-expanded", String(open));
      if (open) pick.setAttribute("aria-disabled", "true"); else pick.removeAttribute("aria-disabled");
      document.getElementById(pick.getAttribute("aria-controls")).hidden = !open;
    }
  };
  root.addEventListener("click", (e) => {
    const pick = e.target.closest("[data-life-pick]");
    if (pick && pick.dataset.lifePick !== v2LifeSelected) {
      if (ttsActive) stopReadAloud();
      show(pick.dataset.lifePick);
      // Collapsing a panel above the pressed row must not leave it off screen.
      pick.scrollIntoView({ block: "nearest", behavior: "instant" });
    }
    const step = e.target.closest("[data-life-kind]");
    if (!step) return;
    const { lifeKind: kind, lifeId: id } = step.dataset;
    if (kind === "guide") {
      detailFrom = "landing";
      setState("detail", { detailId: id, homeFrom: v2RememberHome(step) });
    } else if (kind === "topic") {
      navigateTopic(id, "landing", null, v2RememberHome(step));
    } else if (kind === "browse") {
      v2OpenBrowse(step, id);
    } else if (v2ExploreProv) {
      v2OpenBrowse(step, "all", v2ExploreProv);
    } else {
      const select = app.querySelector("#v2ex-prov");
      select.scrollIntoView({ block: "center", behavior: "instant" });
      select.focus({ preventScroll: true });
    }
  });
}
function v2CatsWire(app) {
  const select = app.querySelector("#v2cats-prov");
  if (!select) return;
  const cards = [...app.querySelectorAll("[data-cat-theme]")];
  for (const card of cards) {
    const bar = card.querySelector(".v2-cat-bar");
    if (v2MotionAllowed()) v2Observe(bar, "in");
    card.addEventListener("click", () => v2OpenBrowse(card, card.dataset.catTheme, v2CatsProv));
    card.addEventListener("pointermove", (e) => { const r = card.getBoundingClientRect(); card.style.setProperty("--x", `${e.clientX - r.left}px`); card.style.setProperty("--y", `${e.clientY - r.top}px`); });
  }
  select.addEventListener("change", () => {
    v2CatsProv = select.value || null;
    let total = 0;
    for (const card of cards) {
      const { n, countLabel, chips, bar, legend } = v2CatData(card.dataset.catTheme);
      total += n;
      v2CountTo(card.querySelector(".v2-cat-n b"), n);
      card.querySelector(".v2-cat-n span").textContent = countLabel;
      card.querySelector(".v2-cat-total").textContent = `${n} ${countLabel}.`;
      card.querySelector(".v2-cat-eg").innerHTML = chips;
      card.querySelector(".v2-cat-bar").innerHTML = bar;
      const key = card.querySelector(".v2-cat-legend");
      key.innerHTML = legend;
      key.hidden = !legend;
    }
    app.querySelector("#v2cats-status").textContent = `${select.selectedOptions[0].textContent}: ${total} ${t(total === 1 ? "l2.cat.one" : "l2.catPrograms")}.`;
  });
}

/* Final call to action, feedback form and footer: shared by both landing designs. */
function landingTailHtml() {
  return `
    <div class="final-cta">
      <h2>${t("final.title")}</h2>
      <p>${t("final.sub")}</p>
      <button class="btn btn-primary js-start">${t("land.find")} ${icon("arrowRight")}</button>
    </div>

    <div class="section feedback" id="feedback">
      <span class="eyebrow"><span class="dot"></span>${t("fb.label")}</span>
      <h2 class="section-title">${t("fb.title")}</h2>
      <p class="feedback-lead">${t("fb.lead")}</p>
      <div class="fb-grid">
        <label class="fb-field"><span class="fb-lbl">${t("fb.typeLabel")}</span>
          <select id="fb-type" class="select-input">
            <option value="Feature request">${t("fb.tFeature")}</option>
            <option value="Bug or broken link">${t("fb.tBug")}</option>
            <option value="Missing benefit">${t("fb.tMissing")}</option>
            <option value="Correction to a listing">${t("fb.tFix")}</option>
            <option value="Something else">${t("fb.tOther")}</option>
          </select>
        </label>
        <label class="fb-field"><span class="fb-lbl">${t("fb.emailLabel")} <span class="opt-tag">${t("fb.optional")}</span></span>
          <input type="email" id="fb-email" class="text-input" aria-describedby="fb-email-error"${exampleAttr("letter.example.email")} />
          <span id="fb-email-error" class="err" role="status" aria-live="polite"></span>
        </label>
      </div>
      <label class="fb-field"><span class="fb-lbl">${t("fb.msgLabel")}</span>
        <textarea id="fb-msg" class="text-input" rows="4"${exampleAttr("fb.placeholder")} aria-describedby="fb-status" aria-invalid="false"></textarea>
      </label>
      <div class="fb-actions">
        <button class="btn btn-primary" id="fb-send">${t("fb.send")} ${icon("arrowRight")}</button>
        <button class="btn btn-ghost" id="fb-mailto" type="button">${icon("external")} ${t("fb.emailApp")}</button>
      </div>
      <p class="fb-note" id="fb-status" role="status" aria-live="polite">${t("fb.note")}</p>
    </div>

    <p class="disclaimer">${t("disclaimer")}</p>

    <footer class="site-footer">
      <div class="sf-brand">${icon("compass")} AbilityFinder</div>
      <div class="sf-links">
        <a class="linklike" href="${LANG === "fr" ? "/fr/aide-maintenant" : "/help-today"}">${t("menu.helpToday")}</a>
        <a class="linklike js-about" href="${LANG === "fr" ? "/fr/a-propos" : "/about"}">${t("menu.about")}</a>
        <a class="linklike js-privacy" href="${LANG === "fr" ? "/fr/confidentialite" : "/privacy"}">${t("menu.privacy")}</a>
        <a class="linklike" href="${LANG === "fr" ? "/fr/contact" : "/contact"}">${t("footer.contact")}</a>
        <button class="linklike" type="button" data-info-nav="accessibility">${t("footer.accessibility")}</button>
        <button class="linklike js-support">${t("menu.support")}</button>
        <span class="sf-note">${t("l2.eyebrow")} · ${t("footer.checked")}</span>
      </div>
    </footer>
`;
}

function renderLanding() {
  if (document.documentElement.classList.contains("v2")) return renderLandingV2();
  const cat = (ic, key) => `<span class="cat">${icon(ic)}${t("cat." + key)}</span>`;
  return `
  <section class="landing">
    <section class="hero-full">
      <div class="hero-atmos" aria-hidden="true">
        <span class="hero-bloom"></span>
        <svg class="hero-ridges" viewBox="0 0 1440 480" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">
          <defs>
            <linearGradient id="hrA" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#9aa6b8" stop-opacity="0.5"/><stop offset="1" stop-color="#9aa6b8" stop-opacity="0"/></linearGradient>
            <linearGradient id="hrB" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#b79a86" stop-opacity="0.55"/><stop offset="1" stop-color="#b79a86" stop-opacity="0"/></linearGradient>
            <linearGradient id="hrC" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#4a3d34" stop-opacity="0.9"/><stop offset="1" stop-color="#4a3d34" stop-opacity="0.2"/></linearGradient>
          </defs>
          <path d="M0,262 C210,222 360,286 560,250 S960,206 1180,258 1360,250 1440,262 L1440,480 L0,480 Z" fill="url(#hrA)"/>
          <path d="M0,318 C240,286 420,344 660,312 S1040,268 1260,326 1400,320 1440,322 L1440,480 L0,480 Z" fill="url(#hrB)"/>
          <path d="M0,372 C200,350 380,398 640,370 S1060,338 1300,384 1420,382 1440,384 L1440,480 L0,480 Z" fill="url(#hrC)"/>
        </svg>
        <span class="hero-fade"></span>
        <div class="hero-wave" aria-hidden="true">
          <svg class="hw hw-a" viewBox="0 0 2880 140" preserveAspectRatio="none"><path d="M0,74 c 180,-46 540,-46 720,0 c 180,46 540,46 720,0 c 180,-46 540,-46 720,0 c 180,46 540,46 720,0 L2880,140 L0,140 Z"/></svg>
          <svg class="hw hw-b" viewBox="0 0 2880 140" preserveAspectRatio="none"><path d="M0,86 c 240,42 480,42 720,0 c 240,-42 480,-42 720,0 c 240,42 480,42 720,0 c 240,-42 480,-42 720,0 L2880,140 L0,140 Z"/></svg>
        </div>
      </div>
      <div class="hero-inner">
        <span class="eyebrow"><span class="dot"></span>${t("l2.eyebrow")}</span>
        <h1 class="hero-title">${t("land.title")}</h1>
        <p class="hero-sub">${t("land.sub")}</p>
        <div class="hero-cta">
          <button class="btn btn-primary js-start">${t("land.find")} ${icon("arrowRight")}</button>
          <button class="btn btn-ghost js-browse">${icon("search")} ${t("menu.browse")}</button>
        </div>
        <div class="trust">
          <span>${icon("lock")}${t("trust.private")}</span>
          <span>${icon("check")}${t("trust.free")}</span>
          <span>${icon("link")}${t("trust.official")}</span>
        </div>
      </div>
    </section>

    <div class="hero-preview-wrap" aria-hidden="true">
      <div class="preview">
        <div class="preview-top"><span class="pv-dot"></span><b>Example programs</b></div>
        <p class="match-note">Illustration only — not matched to anyone's answers.</p>
        <div class="pv-hero">
          <div class="pv-hero-l">
            <span class="pv-hero-lbl">Example results</span>
            <span class="pv-hero-val">Amounts vary</span>
          </div>
          <div class="pv-gauge"><span class="pv-gauge-fill"></span><span class="pv-gauge-tick" style="left:74%"></span></div>
        </div>
        <div class="pv-list">
          ${["pv.dtc", "pv.rdsp", "pv.transit", "pv.cdb"].map(key => `<div class="pv-row"><span class="pv-ic">${icon(key === "pv.transit" ? "transit" : "money")}</span><span class="pv-meta"><b>${t(key)}</b><span>Check the guide for details</span></span></div>`).join("")}
        </div>
      </div>
    </div>

    <section class="section life-events" aria-labelledby="life-events-title">
      <h2 class="section-title" id="life-events-title">${t("life.title")}</h2>
      <div class="life-event-grid">
        <button class="life-event-card menu-item reveal" type="button" data-nav="life-diagnosed">
          <span class="life-event-icon" aria-hidden="true">${icon("compass")}</span>
          <span class="life-event-copy"><span class="life-event-title">${t("life.diagnosed.h")}</span><span class="life-event-description">${t("life.diagnosed.p")}</span></span>
          <span class="life-event-arrow" aria-hidden="true">${icon("arrowRight")}</span>
        </button>
        <button class="life-event-card menu-item reveal" type="button" data-nav="life-turning18">
          <span class="life-event-icon" aria-hidden="true">${icon("clock")}</span>
          <span class="life-event-copy"><span class="life-event-title">${t("life.turning18.h")}</span><span class="life-event-description">${t("life.turning18.p")}</span></span>
          <span class="life-event-arrow" aria-hidden="true">${icon("arrowRight")}</span>
        </button>
        <button class="life-event-card menu-item reveal" type="button" data-nav="life-parent">
          <span class="life-event-icon" aria-hidden="true">${icon("family")}</span>
          <span class="life-event-copy"><span class="life-event-title">${t("life.parent.h")}</span><span class="life-event-description">${t("life.parent.p")}</span></span>
          <span class="life-event-arrow" aria-hidden="true">${icon("arrowRight")}</span>
        </button>
        <button class="life-event-card menu-item reveal" type="button" data-nav="life-unable">
          <span class="life-event-icon" aria-hidden="true">${icon("unable")}</span>
          <span class="life-event-copy"><span class="life-event-title">${t("life.unable.h")}</span><span class="life-event-description">${t("life.unable.p")}</span></span>
          <span class="life-event-arrow" aria-hidden="true">${icon("arrowRight")}</span>
        </button>
        <button class="life-event-card menu-item reveal" type="button" data-nav="life-alberta">
          <span class="life-event-icon" aria-hidden="true">${icon("globe")}</span>
          <span class="life-event-copy"><span class="life-event-title">${t("life.alberta.h")}</span><span class="life-event-description">${t("life.alberta.p")}</span></span>
          <span class="life-event-arrow" aria-hidden="true">${icon("arrowRight")}</span>
        </button>
        <button class="life-event-card menu-item reveal" type="button" data-nav="life-helper">
          <span class="life-event-icon" aria-hidden="true">${icon("help")}</span>
          <span class="life-event-copy"><span class="life-event-title">${t("life.helper.h")}</span><span class="life-event-description">${t("life.helper.p")}</span></span>
          <span class="life-event-arrow" aria-hidden="true">${icon("arrowRight")}</span>
        </button>
      </div>
    </section>

    <div class="section problem">
      <h2 class="section-title">${t("prob.title")}</h2>
      <div class="compare">
        <div class="compare-col bad">
          <div class="compare-h">${t("prob.badH")}</div>
          <ul>
            <li>${t("prob.bad1")}</li><li>${t("prob.bad2")}</li>
            <li>${t("prob.bad3")}</li><li>${t("prob.bad4")}</li>
          </ul>
        </div>
        <div class="compare-col good">
          <div class="compare-h">${icon("compass")} ${t("prob.goodH")}</div>
          <ul>
            <li>${t("prob.good1")}</li><li>${t("prob.good2")}</li>
            <li>${t("prob.good3")}</li><li>${t("prob.good4")}</li>
          </ul>
        </div>
      </div>
    </div>

    <div class="section" id="how">
      <p class="section-label">${t("how.title")}</p>
      <div class="steps3">
        <div class="step3"><div class="step3-n">1</div><div><h3>${t("how.1h")}</h3><p>${t("how.1p")}</p></div></div>
        <div class="step3"><div class="step3-n">2</div><div><h3>${t("how.2h")}</h3><p>${t("how.2p")}</p></div></div>
        <div class="step3"><div class="step3-n">3</div><div><h3>${t("how.3h")}</h3><p>${t("how.3p")}</p></div></div>
      </div>
    </div>

    <div class="section">
      <p class="section-label">${t("cats.title")}</p>
      <div class="cats">
        ${cat("money", "money")}${cat("health", "health")}${cat("education", "education")}
        ${cat("working", "employment")}${cat("transit", "transit")}${cat("family", "family")}
      </div>
      <p class="cats-note">${t("cats.note")}</p>
    </div>

${landingTailHtml()}
  </section>`;
}

function navigateStart() {
  // if they already have answers, jump straight to results
  if (wizardDone()) setState("results");
  else {
    const firstMissing = visibleSteps().findIndex((step) => !stepAnswered(step));
    setState("wizard", { stepIndex: Math.max(0, firstMissing) });
  }
}
function navigateBrowse() { setState("browse"); }
function navigateGrants() { setState("grants"); }
function navigateOrganizations() { setState("organizations"); }
function navigatePrivacy() { setState("privacy"); }
function navigateAbout() { setState("about"); }
function navigateSupport() { setState("support"); }
function navigateUpdates() { setState("updates"); }
function navigateAccessibility() { setState("accessibility"); }
function navigateProfessionals() { setState("professionals"); }
function navigatePartnerOverview() { setState("partner-overview"); }
function navigateImpact() { setState("impact"); }
function navigateDtcPrep(from = "professionals") {
  dtcPrepFrom = from === "detail" ? "detail" : "professionals";
  setState("dtc-prep");
}

let pendingTopicSection = null;
function navigateTopic(id, from = null, section = null, homeFrom = null) {
  topicFrom = from;
  if (!AbilityFinderTopicIndex.IDS.includes(id)) return;
  pendingTopicSection = section ? `topic-${section}` : null;
  setState("topic", { topicId: id, homeFrom });
}

/* Opens a topic section (a province may be collapsed), scrolls to it and moves focus there. */
function showTopicSection(id) {
  const section = document.getElementById(id);
  if (!section) return;
  const body = section.closest(".topic-region-body") || section.querySelector(".topic-region-body");
  if (body) body.open = true;
  // The target can be a closed card, inside a closed province.
  section.querySelector(":scope > details")?.setAttribute("open", "");
  for (let d = section.closest("details"); d; d = d.parentElement.closest("details")) d.open = true;
  section.scrollIntoView();
  const heading = section.querySelector("h2, h3") || section;
  heading.tabIndex = -1;
  heading.focus({ preventScroll: true });
}

/* A real link to a permanent page: a plain click stays in the app, and opening it
   in a new tab, copying it or following it from search uses the permanent page. */
function inAppLink(go) {
  return (event) => {
    if (event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    go();
  };
}
/* Shared by the landing-page footer and content CTAs. */
function wireNavigation(root) {
  root.querySelectorAll(".js-start").forEach((el) => el.addEventListener("click", navigateStart));
  root.querySelectorAll(".js-browse").forEach((el) => el.addEventListener("click", navigateBrowse));
  root.querySelectorAll(".js-privacy").forEach((el) => el.addEventListener("click", inAppLink(navigatePrivacy)));
  root.querySelectorAll(".js-about").forEach((el) => el.addEventListener("click", inAppLink(navigateAbout)));
  root.querySelectorAll(".js-support").forEach((el) => el.addEventListener("click", navigateSupport));
  root.querySelectorAll(".js-updates").forEach((el) => el.addEventListener("click", navigateUpdates));
  const infoNavigation = { backup: () => setState("backup"), summary: () => setState("summary"), applications: () => setState("applications"), accessibility: navigateAccessibility, professionals: navigateProfessionals, impact: navigateImpact, grants: navigateGrants, organizations: navigateOrganizations };
  root.querySelectorAll("[data-info-nav]").forEach((el) => {
    const navigate = infoNavigation[el.dataset.infoNav];
    if (navigate) el.addEventListener("click", navigate);
  });
}

const LIFE_EVENT_ANSWERS = {
  "life-diagnosed": [],
  // No age preset: the person turning 18 may be 16, 17 or 18, and a parent may be answering.
  "life-turning18": [],
  "life-parent": [["forWho", "child"]],
  "life-unable": [["forWho", "self"], ["situation", "unableToWork"]],
  "life-alberta": [],
  "life-helper": [["forWho", "family"]],
};

function startFromLifeEvent(startingPoint) {
  const selections = LIFE_EVENT_ANSWERS[startingPoint];
  if (!selections) return;

  // Every starting point begins a fresh questionnaire — so, like the logo, ask before
  // clearing answers or tracked applications the person would lose.
  const hasWork = JSON.stringify(answers) !== JSON.stringify(BLANK()) || Object.keys(progress).length > 0 || topicTicks.length > 0;
  if ((hasWork || hasLetterDraft() || hasAskWhyForm()) && !window.confirm(t("brand.confirmStartOver"))) return;
  // Preseeds are applied by the same validated selection helper the wizard's own taps use.
  endEdit();
  answers = BLANK();
  confirmedFacts = {};
  progress = {}; progressDates = {}; progressLog = {}; renewals = {}; topicTicks = []; clearLetterDraft(); clearAskWhyForm(); clearProgramSearch();
  selections.forEach(([key, value]) => {
    const step = STEPS.find((candidate) => candidate.key === key);
    if (!step) return;
    applyWizardSelection(step, value);
  });
  // Start at the first question still to answer, not back at question one.
  const first = Math.max(0, visibleSteps().findIndex((step) => !stepAnswered(step)));
  lifeEventNote = LIFE_EVENT_NOTES[startingPoint] ? { key: LIFE_EVENT_NOTES[startingPoint], step: first, kind: startingPoint } : null;
  setState("wizard", { stepIndex: first });
}
/* A short, honest note for starting points that need more than pre-filled answers.
   Shown on the first question, and for a move again on the province question. Not saved. */
const LIFE_EVENT_NOTES = { "life-turning18": "life.note.turning18", "life-alberta": "life.note.moved" };
function lifeEventNoteHtml(step) {
  if (!lifeEventNote || view !== "wizard") return "";
  const show = stepIndex === lifeEventNote.step || (lifeEventNote.kind === "life-alberta" && step.id === "residency");
  return show ? `<p class="life-note" role="note">${icon("info")}<span>${t(lifeEventNote.key)}</span></p>` : "";
}

// Keep in step with validFeedbackEmail in the Worker.
function validFeedbackEmail(email) {
  if (!email) return true;
  if (email.length > 200 || email.indexOf("@") > 64) return false;
  return /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i.test(email);
}

function wireLanding() {
  document.getElementById("heroMotion")?.addEventListener("click", () => {
    a11y.motion = !a11y.motion;
    applyA11y();
    persistA11y();
    document.getElementById("heroMotion")?.focus({ preventScroll: true });
  });
  const app = document.getElementById("app");
  app.querySelectorAll(".life-event-card.menu-item[data-nav], .v2-life-panel [data-nav]").forEach((card) => {
    card.addEventListener("click", () => startFromLifeEvent(card.dataset.nav));
  });

  /* Feedback has two routes on purpose.
     - "Send" posts to /api/feedback and we mail it — no mail app needed, which
       is what most people expect and the only thing that works on a phone with
       no mail account configured.
     - "Open my email app" is the original mailto:. It never touches our server,
       so it stays available for anyone who'd rather not send us anything
       directly — and it still works if the endpoint is down. */
  const fbFields = () => ({
    kind: document.getElementById("fb-type").value,
    email: document.getElementById("fb-email").value.trim(),
    message: document.getElementById("fb-msg").value.trim(),
    status: document.getElementById("fb-status"),
  });

  const emailField = document.getElementById("fb-email");
  const emailError = document.getElementById("fb-email-error");
  const setEmailError = (invalid) => {
    emailField.setAttribute("aria-invalid", String(invalid));
    emailError.textContent = invalid ? t("fb.invalidEmail") : "";
    if (invalid) emailField.focus();
  };
  const checkEmail = (email) => {
    const invalid = !validFeedbackEmail(email);
    setEmailError(invalid);
    return !invalid;
  };
  emailField?.addEventListener("input", () => setEmailError(false));

  let fbBusy = false;
  const send = document.getElementById("fb-send");
  if (send)
    send.addEventListener("click", async () => {
      if (fbBusy) return; // no duplicate submissions
      const { kind, email, message, status } = fbFields();
      if (!checkEmail(email)) return;
      const msgEl = document.getElementById("fb-msg");
      if (!message) {
        status.textContent = t("fb.needMsg");
        status.classList.add("err");
        if (msgEl) { msgEl.setAttribute("aria-invalid", "true"); msgEl.focus(); }
        return;
      }
      if (msgEl) msgEl.setAttribute("aria-invalid", "false");
      status.classList.remove("err");
      fbBusy = true; send.disabled = true;
      status.textContent = t("fb.sending");
      const controller = new AbortController();
      const timer = setTimeout(() => controller.abort(), fbTimeoutMs());
      try {
        const res = await fetch("/api/feedback", {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ kind, email, message }),
          signal: controller.signal,
        });
        if (!res.ok) {
          let code;
          try { code = (await res.json()).code; } catch { /* generic error */ }
          if (code === "invalid_email") { status.textContent = ""; setEmailError(true); return; }
          throw new Error(serverErrorText("fb", code));
        }
        status.classList.remove("err");
        status.innerHTML = `${icon("check")} ${t("fb.sent")}`;
        document.getElementById("fb-msg").value = ""; // clear only on success
      } catch (err) {
        status.classList.add("err");
        const msg = err.name === "AbortError" ? t("fb.timeout") : err instanceof TypeError ? serverErrorText("fb") : err.message;
        status.textContent = `${msg} ${t("fb.orMailApp")}`; // message text preserved for retry
      } finally {
        clearTimeout(timer);
        fbBusy = false; send.disabled = false;
      }
    });

  const mailtoBtn = document.getElementById("fb-mailto");
  if (mailtoBtn)
    mailtoBtn.addEventListener("click", () => {
      const { kind, email, message, status } = fbFields();
      if (!checkEmail(email)) return;
      const msgEl = document.getElementById("fb-msg");
      if (!message) {
        status.textContent = t("fb.needMsg");
        status.classList.add("err");
        if (msgEl) { msgEl.setAttribute("aria-invalid", "true"); msgEl.focus(); }
        return;
      }
      status.classList.remove("err");
      const subject = `AbilityFinder feedback — ${kind}`;
      const body = `Type: ${kind}\n` + (email ? `Reply-to: ${email}\n` : "") + `\n${message}\n`;
      window.location.href = `mailto:${FEEDBACK_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
      status.innerHTML = `${t("fb.thanks")}<b>${FEEDBACK_EMAIL}</b>.`;
    });
}

/* =============================================================================
   "I DON'T KNOW" HELP PAGES  (reachable from a wizard step, returns to it)

   Every question that offers "I'm not sure" links to a question-specific page.
   These are decision aids, not extra eligibility screens: they explain what the
   words mean, what record to look for, and when to keep the unsure answer.

   NOTE ON THE DISABILITY PAGE: there is deliberately no "list of disabilities
   the government recognises", because there isn't one. Eligibility is decided
   by how much you are limited, not by your diagnosis — that is the entire point
   of "severe and prolonged". Publishing a list would be false, and would feed
   the exact belief ("my condition isn't on the list, so I don't qualify") that
   stops people applying. So the page says the true thing instead.

   ALSO DELIBERATELY ABSENT: a "describe your disability and we'll pick for you"
   box. Mapping free text to a disability category is diagnosis-adjacent
   guesswork; get it wrong and we steer someone away from money they're owed.
   The assistant is explicitly fenced off from exactly this. Pointing people to
   someone who can actually answer is the honest version.
   ========================================================================== */
const HELP_PAGES = {
  disabilities: {
    kicker: "Not sure which to pick?",
    title: "You don't need a diagnosis to use this",
    lead: "This question trips people up more than any other. Here's the honest answer.",
    blocks: [
      {
        h: "There is no official list of “qualifying disabilities”",
        p: "People expect one, and it doesn't exist. The government doesn't decide by diagnosis — it decides by <b>how much your condition limits you day to day</b>, even with treatment. Two people with the same diagnosis can get different answers. Someone with a condition nobody's heard of can still qualify.",
      },
      {
        h: "Some programs depend on the category",
        p: "We use these categories to match you to programs and suggest the right kind of practitioner. Some programs depend on the category you pick, so it can change which results you see. Picking a category does not establish eligibility — the program decides. You can change your answers anytime. Your answers stay on this device. We don't send them anywhere.",
      },
      {
        h: "So what should you pick?",
        p: `Pick what is closest. If two fit, pick both — it's a multi-select. If nothing fits, pick <b>“Something else / not listed”</b>. Some programs depend on a specific category, so check each guide's requirements. You can change your answers anytime.`,
      },
      {
        h: "If you don't have a diagnosis yet",
        p: "You can still apply for most of this. What the forms need is a <b>practitioner describing your limitations</b> — not a label. Start with a family doctor or nurse practitioner and describe what you struggle to do, and how long it takes. If you don't have a practitioner, the benefit guides here have a “find one near you” search.",
      },
      {
        h: "If you want to talk to a person",
        p: "The “Real people who can help” section on your results lists help for your province. Check each organization's listing for who it serves and how to contact it.",
      },
    ],
    foot:
      "Still stuck? Pick the closest option and keep going — you can change any answer afterwards by tapping it on the results page.",
  },
  documentation: {
    kicker: "Professional documentation",
    title: "What “documented” means here",
    lead: "You are only telling AbilityFinder whether a qualified professional has recorded the disability or its day-to-day effects.",
    blocks: [
      {
        h: "Choose yes when there is a professional record",
        p: "Examples include a diagnostic or assessment report, a medical chart note, a specialist letter, or a benefit form completed by a doctor, nurse practitioner, psychologist, occupational therapist or another professional relevant to the program. You do not need to upload or show it here.",
      },
      {
        h: "A school plan alone may not satisfy every program",
        p: "An individualized education plan or school accommodation record is useful evidence, but some government programs require a medical practitioner or another specifically named professional. The guide for each program tells you who must confirm what.",
      },
      {
        h: "How to check",
        p: "Look for an assessment report or letter, check the patient portal if the clinic uses one, or ask the clinic whether the disability or functional limitation is recorded in the chart. If you cannot confirm that, keep <b>“I'm not sure”</b>; AbilityFinder will show the requirement as something to verify instead of calling it complete.",
      },
    ],
    foot: "This answer does not decide whether the person is disabled. It only prevents a documentation requirement from being treated as complete when it may not be.",
  },
  autismAssessment: {
    kicker: "B.C. autism assessment",
    title: "How to tell whether the diagnosis meets B.C. standards",
    lead: "The current B.C. Autism Funding application asks for an assessment and diagnosis that meet the province's requirements.",
    blocks: [
      {
        h: "Look for the diagnostic paperwork",
        p: "A B.C. Autism Assessment Network assessment normally produces a clinical outcome form. A private or out-of-province diagnosis needs the forms and confirmation described by B.C. A school identification, screening result or referral by itself is not the same as the required diagnostic assessment.",
      },
      {
        h: "Ask the assessor or Autism Information Services",
        p: "If the report does not make this clear, ask the diagnosing clinic whether it meets current B.C. Autism Funding standards. Autism Information Services can also explain the next step at <b>1-844-878-4700</b>.",
      },
      {
        h: "Use the unsure answer until it is confirmed",
        p: `Choosing <b>“I'm not sure”</b> keeps AbilityFinder from presenting Autism Funding as ready. It does not remove other disability supports. <a href="https://www2.gov.bc.ca/gov/content/health/managing-your-health/child-behaviour-development/support-needs/autism-spectrum-disorder/diagnosis" target="_blank" rel="noopener noreferrer">Read B.C.'s official assessment guidance</a>.`,
      },
    ],
    foot: "B.C. says the current Autism Funding program continues during its announced transition. Always check the official page for the latest application rules.",
  },
  functionalNeeds: {
    kicker: "Daily-life needs",
    title: "Choose what is true in everyday life",
    lead: "These choices describe practical barriers and support needs. They are not diagnoses and they do not guarantee a program.",
    blocks: [
      {
        h: "Think about a usual difficult day",
        p: "Consider what happens most days even with medication, equipment or routines: whether another person must help or supervise, whether regular transit is usable, and whether equipment, a prescribed diet or medical travel is actually needed.",
      },
      {
        h: "Pick every statement that clearly applies",
        p: "This is a multi-select question. It includes personal care, transit, equipment, communication, memory and safety, sensory needs, home access, care coordination, pain and fatigue. For a child, the eating, dressing, toileting and washing choice means help with at least three of those listed activities. For transit, choose the barrier only when regular public transit cannot be used without assistance for some or all trips.",
      },
      {
        h: "Use unsure instead of guessing",
        p: "If you cannot tell whether a program would consider the need significant enough, choose <b>“I'm not sure”</b>. Do not choose “None of these” unless every statement is clearly false. The relevant guides will tell you what must be confirmed.",
      },
    ],
    foot: "Describe function honestly. The government or funding organization—not AbilityFinder—decides whether its threshold is met.",
  },
  msp: {
    kicker: "B.C. health coverage",
    title: "How to check MSP enrolment",
    lead: "MSP is British Columbia's public medical coverage. An active enrolment is different from simply having lived in B.C. or having applied in the past.",
    blocks: [
      {
        h: "A Personal Health Number is a useful clue",
        p: "People enrolled in MSP receive a Personal Health Number, usually shown on a BC Services Card. Because that number stays with a person for life, the card alone may not prove that coverage is currently active.",
      },
      {
        h: "The reliable check is an account confirmation",
        p: "B.C. provides an online MSP Account Confirmation request. You can also call Health Insurance BC at <b>604-683-7151</b> in the Lower Mainland or <b>1-800-663-7100</b> elsewhere in B.C.",
      },
      {
        h: "Keep unsure until you verify it",
        p: `Choose <b>“I'm not sure”</b> if you cannot confirm active enrolment. AbilityFinder will mark MSP-dependent programs as needing confirmation. <a href="https://www2.gov.bc.ca/gov/content/health/health-drug-coverage/msp/bc-residents/eligibility-and-enrolment" target="_blank" rel="noopener noreferrer">Check enrolment or request confirmation on the official B.C. page</a>.`,
      },
    ],
    foot: "No health number or confirmation? The official page also explains how to apply for MSP.",
  },
  bcAssistance: {
    kicker: "B.C. assistance status",
    title: "PWD, disability assistance and other statuses",
    lead: "This question asks about an existing government assistance status—not whether the person has a disability generally.",
    blocks: [
      {
        h: "PWD is a provincial designation",
        p: "Choose the first answer if the Ministry has granted the Persons with Disabilities (PWD) designation or the person currently receives B.C. disability assistance. The federal Disability Tax Credit is separate and does not by itself mean someone has PWD status.",
      },
      {
        h: "Other qualifying status depends on the program",
        p: "Some B.C. health and supplement programs also cover people in named income-assistance, child-in-care, palliative-care or protected-status groups. Those exceptions differ by program, so use the second answer only when you know an official status applies.",
      },
      {
        h: "Where to check",
        p: `Look at a Ministry decision letter or My Self Serve account, or ask the Ministry office handling the file. If the wording is still unclear, choose <b>“I'm not sure”</b> and confirm it in each guide. <a href="https://www2.gov.bc.ca/gov/content/governments/policies-for-government/bcea-policy-and-procedure-manual/pwd-designation-and-application/designation-application" target="_blank" rel="noopener noreferrer">Read the official PWD designation guidance</a>.`,
      },
    ],
    foot: "Selecting PWD here never grants the designation. It only tells the matcher that the person says the Ministry has already granted it.",
  },
  circumstances: {
    kicker: "Specific B.C. programs",
    title: "What the ownership and graduation choices mean",
    lead: "These narrow facts keep property, vehicle and recent-graduate programs out of results when they cannot apply.",
    blocks: [
      {
        h: "Owns and lives in a home",
        p: "Choose this only when the person—or the eligible family member named by the program—has an ownership interest in the home and lives there. Renting a home is not ownership.",
      },
      {
        h: "Owns, leases or has an interest in a vehicle",
        p: "Choose this when the person owns or leases a vehicle, or is named in another legally recognized ownership interest. Being a passenger or occasionally using someone else's vehicle is not enough for vehicle-owner programs.",
      },
      {
        h: "Graduated within the last three years",
        p: "Use the completion date on the post-secondary credential or official school record. If the date or completion status is unclear, choose <b>“I'm not sure”</b> so the related program appears only as a condition to investigate.",
      },
    ],
    foot: "If every statement is clearly false, choose “None of these.” Otherwise choose the true statements or keep “I'm not sure” until you can check.",
  },
  dtc: {
    kicker: "A federal tax credit",
    title: "How to tell if you have the DTC",
    lead: "The Disability Tax Credit unlocks more than anything else here — the RDSP, the Canada Disability Benefit, the Child Disability Benefit. It's worth two minutes to find out.",
    blocks: [
      {
        h: "You'd know if you applied",
        p: "The DTC isn't automatic and nobody gets it by accident. Someone had to send the CRA a <b>Form T2201</b> with a practitioner's section filled in, and the CRA had to write back approving it. If none of that rings a bell, the answer is almost certainly <b>“No, not yet”</b>.",
      },
      {
        h: "The reliable way to check",
        p: "Sign in to <b>CRA My Account</b> and look under benefits and credits — an active DTC shows there, with the years it covers. No account? Call the CRA at <b>1-800-959-8281</b> (in the territories, <b>1-866-426-1527</b>) and ask “am I approved for the disability tax credit?”. They'll tell you.",
      },
      {
        h: "It might be on an old tax return",
        p: "If someone claimed it for you, it appears as the disability amount on your return (or on a parent's or spouse's, if it was transferred to them). Worth asking whoever does your taxes.",
      },
      {
        h: "It can expire",
        p: "Approvals are sometimes granted for a set number of years. If you were approved years ago and nothing's been re-submitted, it may have lapsed — CRA My Account shows the end year.",
      },
      {
        h: "Not approved? That's the normal starting point",
        p: "Answer <b>“No, not yet”</b> and we'll include the DTC step-by-step guide. It explains the CRA's “severe and prolonged” rules and which practitioner can certify each functional category.",
      },
    ],
    foot:
      "If you're unsure, answering “No, not yet” is the safer choice — we'll show you the DTC guide either way, and you can change the answer later.",
  },
};

function renderHelpPage(topic) {
  const hp = wizardHelpText(topic, HELP_PAGES[topic]);
  if (!hp) return `<div class="card">${t("wiz.helpMissing")}</div>`;
  const back = (id) => `<button class="back-link${id === "hp-back2" ? " bottom" : ""}" id="${id}">${icon("arrowLeft")} ${t("wiz.helpBack")}</button>`;
  return `
  <section class="legal helppage">
    ${back("hp-back")}
    <p class="section-label">${hp.kicker}</p>
    <h1 class="legal-title">${hp.title}</h1>
    <p class="legal-lede">${hp.lead}</p>
    <ol class="pt-list">
      ${hp.blocks
        .map(
          (b, i) => `<li class="pt-item reveal" style="--i:${i}">
            <span class="pt-num" aria-hidden="true">${i + 1}</span>
            <div><h4>${b.h}</h4><p>${b.p}</p></div>
          </li>`
        )
        .join("")}
    </ol>
    <p class="pt-foot">${icon("info")} <span>${hp.foot}</span></p>
    ${back("hp-back2")}
  </section>`;
}

function wireHelpPage() {
  ["hp-back", "hp-back2"].forEach((id) => {
    const el = document.getElementById(id);
    // Return to the exact question they left, not the top of the wizard.
    if (el) el.addEventListener("click", () => setState("wizard", { stepIndex: helpReturnStep }));
  });
}

/* =============================================================================
   PRIVACY & DISCLAIMER
   ========================================================================== */
/* Wording shared with the permanent pages: public/sitePages.js. */
function renderSitePage(id, back) {
  const P = AbilityFinderSitePages, lang = LANG === "fr" ? "fr" : "en";
  const own = CATALOGUE_INDEX.filter(([rowId]) => !verifiedFor({ id: rowId }).inherited).length;
  const page = P.page(id, lang, { t, inApp: true, review: { checked: own, rest: CATALOGUE_INDEX.length - own, month: sitePageReviewMonth() } });
  const path = P.PATHS[id][lang];
  return `
  <section class="legal">
    <button class="back-link" id="${back}-back">${icon("arrowLeft")} ${t("menu.back")}</button>
    <p class="section-label">${page.kicker}</p>
    <h1 class="legal-title">${page.title}</h1>
    <p class="legal-lede">${page.lede}</p>
    ${P.blocksHtml(page)}
    <p class="cred-reviewed">${t("site.permanent")} <a href="${path}">abilityfinder.ca${path}</a></p>
    <button class="back-link bottom" id="${back}-back2">${icon("arrowLeft")} ${t("menu.back")}</button>
  </section>`;
}
function sitePageReviewMonth() {
  const [year, month] = DATA_VERIFIED_MONTH.split("-").map(Number);
  return `${(LANG === "fr" ? MONTHS_FR : MONTHS_EN)[month - 1]} ${year}`;
}
function renderPrivacy() { return renderSitePage("privacy", "p"); }
function wirePrivacy() {
  ["p-back", "p-back2"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", leaveSitePage);
  });
}
/* Back means the page before this one; someone who arrived here directly goes home. */
function leaveSitePage() { if (history.state?.inApp) history.back(); else setState("landing"); }

/* =============================================================================
   ABOUT & METHODOLOGY
   ========================================================================== */
function renderAbout() { return renderSitePage("about", "a"); }

function renderSupport() {
  const form = `<button class="linklike js-feedback">${t("support.form")}</button>`;
  const donation = DONATION_URL ? `
    <div class="legal-block">
      <h2>${t("support.donate.h")}</h2>
      <p>${t("support.donate.p")}</p>
      <p><a class="btn btn-primary" href="${ttsEscape(DONATION_URL)}" target="_blank" rel="noopener noreferrer">${t("support.donate.button")} ${icon("external")}</a></p>
    </div>` : "";
  return `
  <section class="legal">
    <button class="back-link" id="s-back">${icon("arrowLeft")} ${t("menu.back")}</button>
    <p class="section-label">${t("menu.support")}</p>
    <h1 class="legal-title">${t("support.h")}</h1>
    <p class="legal-lede">${t("support.lede")}</p>

    <div class="legal-block">
      <h2>${t("support.free.h")}</h2>
      <p>${t("support.free.p")}</p>
    </div>
    <div class="legal-block">
      <h2>${t("support.ways.h")}</h2>
      <p>${t("support.ways.share").replace("{form}", form)}</p>
      <p>${t("support.ways.orgs").replace("{form}", form)}</p>
    </div>
    ${donation}

    <button class="back-link bottom" id="s-back2">${icon("arrowLeft")} ${t("menu.back")}</button>
  </section>`;
}

/* Scrolls to the form on the home page and puts keyboard focus on its heading. */
function showFeedbackForm() {
  requestAnimationFrame(() => {
    const area = document.getElementById("feedback");
    if (!area) return;
    area.scrollIntoView({ block: "start" });
    const heading = area.querySelector("h2, h3");
    if (heading) { heading.tabIndex = -1; heading.focus({ preventScroll: true }); }
  });
}
function wireInfoPage(backIds, back = () => setState("landing")) {
  backIds.forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", back);
  });
  document.querySelectorAll(".js-feedback").forEach((el) => {
    el.addEventListener("click", () => {
      setState("landing");
      showFeedbackForm();
    });
  });
}
function wireAbout() { wireInfoPage(["a-back", "a-back2"], leaveSitePage); }

/* "What we don't cover yet" (task #206). Honest limits, so people know where
   else to look. The city lists use the same rule as the note on the results page
   (cityHasOwnProgram), so the two can never disagree or drift from the catalogue. */
const LOCAL_LEVELS_EXCLUDED = new Set(["Federal", "Alberta", "British Columbia", "Ontario", "Saskatchewan", "Manitoba", "New Brunswick", "Nova Scotia", "Prince Edward Island", "Newfoundland and Labrador", "Quebec", "Yukon", "Northwest Territories", "Nunavut"]);
function citiesWithoutLocalPrograms() {
  const saved = answers.province;
  try {
    return Object.fromEntries(Object.entries(CITIES_BY_PROVINCE).map(([prov, cities]) => {
      answers.province = prov;
      return [prov, cities.filter((city) => !/^Other/i.test(city) && !cityHasOwnProgram(city))];
    }));
  } finally { answers.province = saved; }
}
function renderCoverage() {
  const block = (h, body) => `<div class="legal-block"><h2>${h}</h2>${body}</div>`;
  const missing = citiesWithoutLocalPrograms();
  const names = { AB: "Alberta", BC: "British Columbia", ON: "Ontario", ...(SK_ENABLED ? { SK: "Saskatchewan" } : {}), ...(MB_ENABLED ? { MB: "Manitoba" } : {}), ...(NB_ENABLED ? { NB: "New Brunswick" } : {}), ...(NS_ENABLED ? { NS: "Nova Scotia" } : {}), ...(PE_ENABLED ? { PE: "Prince Edward Island" } : {}), ...(NL_ENABLED ? { NL: "Newfoundland and Labrador" } : {}), ...(QC_ENABLED ? { QC: "Quebec" } : {}), YT: "Yukon", NT: "Northwest Territories", NU: "Nunavut" };
  const cityRows = Object.entries(missing).filter(([p]) => names[p]).map(([p, list]) =>
    `<p><b>${names[p]}:</b> ${list.length ? reqEscape(list.join(", ")) : "every listed community has at least one local program"}.</p>`).join("");
  const localCount = CATALOGUE_INDEX.filter(([, level]) => !LOCAL_LEVELS_EXCLUDED.has(level)).length;
  return `
  <section class="legal" lang="en">
    <button class="back-link" id="cv-back">${icon("arrowLeft")} Back</button>
    <p class="section-label">Our limits</p>
    <h1 class="legal-title">What we don’t cover yet</h1>
    <p class="legal-lede">AbilityFinder does not list every program. This page says plainly what is missing, so you know where else to look.</p>
    ${block("Where we cover", `<p>We cover Canada-wide federal programs and provincial and territorial programs in ${SCOPE_LABEL_LONG}, plus ${localCount} city and regional programs.</p>`)}
    ${block("Communities with no local program in our catalogue yet", `<p>These communities are in our list, but we have not added a city or regional program for them. They may still have one: ask your city hall or recreation centre.</p>${cityRows}`)}
    ${block("Kinds of help we do not list", `<ul class="cred-list">
      <li>${icon("info")}<span>Programs for one medical condition rather than disability, such as condition-specific drug programs.</span></li>
      <li>${icon("info")}<span>Programs whose rules or amounts are not published, or that change by local office, until we can state them accurately.</span></li>
      <li>${icon("info")}<span>Private, workplace or insurance benefits, and one-off pilots.</span></li>
      <li>${icon("info")}<span>Some charity grants and community organizations: our <button class="linklike" data-info-nav="grants">grants</button> and <button class="linklike" data-info-nav="organizations">organizations</button> lists hold the ones we have checked.</span></li>
    </ul>`)}
    ${block("Language", `<p>The menus can switch to French, but program details are in English for now.</p>`)}
    ${block("Where else to look", `<p>211 can point you to local programs: <a href="https://ab.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>Alberta 211</a>, <a href="https://bc.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>BC 211</a>, <a href="https://211ontario.ca" target="_blank" rel="noopener noreferrer" data-ext>211 Ontario</a>${SK_ENABLED ? `, <a href="https://sk.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 Saskatchewan</a>` : ""}${MB_ENABLED ? `, <a href="https://mb.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 Manitoba</a>` : ""}${NB_ENABLED ? `, <a href="https://nb.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 New Brunswick</a>` : ""}${NS_ENABLED ? `, <a href="https://ns.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 Nova Scotia</a>` : ""}${PE_ENABLED ? `, <a href="https://pe.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 Prince Edward Island</a>` : ""}${NL_ENABLED ? `, <a href="https://nl.211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 Newfoundland and Labrador</a>` : ""}${QC_ENABLED ? `, <a href="https://www.211qc.ca/" target="_blank" rel="noopener noreferrer" data-ext>211 Quebec</a>` : ""}. Elsewhere in Canada, visit <a href="https://211.ca/" target="_blank" rel="noopener noreferrer" data-ext>211.ca</a>.</p>`)}
    ${block("Know a program we missed?", `<p>Tell us through the <button class="linklike js-feedback">feedback form</button>. We add a program only after we read its official page.</p>`)}
    <button class="back-link bottom" id="cv-back2">${icon("arrowLeft")} Back</button>
  </section>`;
}
function wireSupport() { wireInfoPage(["s-back", "s-back2"]); }

function infoList(keys) {
  return `<ul class="cred-list">${keys.map((key) => `<li>${icon("check")}<span>${t(key)}</span></li>`).join("")}</ul>`;
}

function renderAccessibilityStatement() {
  const block = (h, body) => `<div class="legal-block"><h2>${h}</h2>${body}</div>`;
  return `<section class="legal credibility-page">
    <button class="back-link" id="access-back">${icon("arrowLeft")} ${t("access.back")}</button>
    <p class="section-label">${t("access.kicker")}</p>
    <h1 class="legal-title">${t("access.title")}</h1>
    <p class="legal-lede">${t("access.lede")}</p>
    ${block(t("access.commitment.h"), `<p>${t("access.commitment.p")}</p>`)}
    ${block(t("access.works.h"), infoList(Array.from({ length: 10 }, (_, i) => `access.works.${i + 1}`)))}
    ${block(t("access.test.h"), `<p>${t("access.test.p1")}</p><p>${t("access.test.p2")}</p>`)}
    ${block(t("access.limits.h"), infoList(["access.limits.1", "access.limits.2", "access.limits.3"]))}
    ${block(t("access.barrier.h"), `<p>${t("access.barrier.p")} <button class="linklike" type="button" data-page-feedback>${t("fb.send")}</button></p>`)}
    <p class="cred-reviewed">${t("access.reviewed")}</p>
    <button class="back-link bottom" id="access-back2">${icon("arrowLeft")} ${t("access.back")}</button>
  </section>`;
}

function renderProfessionals() {
  const block = (h, body) => `<div class="legal-block"><h2>${h}</h2>${body}</div>`;
  return `<section class="legal credibility-page professionals-page">
    <button class="back-link" id="pro-back">${icon("arrowLeft")} Back</button>
    <p class="section-label">${t("pro.kicker")}</p>
    <h1 class="legal-title">${t("pro.title")}</h1>
    <p class="legal-lede">${t("pro.lede")}</p>
    ${block(t("pro.what.h"), `<p>${t("pro.what.p")}</p>`)}
    ${block(t("pro.use.h"), infoList(["pro.use.1", "pro.use.2", "pro.use.3", "pro.use.4"]))}
    ${block(t("pro.not.h"), `<p>${t("pro.not.p")} <button class="linklike" type="button" data-prof-nav="browse">${t("trust.official")}</button></p>`)}
    ${block(t("pro.link.h"), `<p>${t("pro.link.p")}</p><p class="stable-links"><a href="https://abilityfinder.ca/">abilityfinder.ca</a><span>abilityfinder.ca/guides/&lt;program&gt;.html</span></p>`)}
    ${block("Embed AbilityFinder on your site", `<p>Add the AbilityFinder card to your organization’s website.</p><div class="embed-snippet"><code id="embedSnippet" tabindex="0">&lt;iframe src=&quot;https://abilityfinder.ca/embed&quot; title=&quot;AbilityFinder benefit check&quot; width=&quot;100%&quot; height=&quot;360&quot; style=&quot;border:0&quot; loading=&quot;lazy&quot;&gt;&lt;/iframe&gt;</code><button class="btn btn-secondary" id="copyEmbedSnippet" type="button">Copy snippet</button></div>`)}
    ${block(t("pro.share.h"), `<p>${t("pro.share.p")}</p><p><a class="btn btn-primary cred-cta" href="${LANG === "fr" ? "/fr/partager" : "/share"}">${t("pro.share.button")} ${icon("arrowRight")}</a></p>`)}
    ${block(t("pro.partner.h"), `<p>${t("pro.partner.p")}</p><p><button class="btn btn-primary cred-cta" type="button" data-prof-nav="partner">${t("pro.partner.button")} ${icon("arrowRight")}</button></p>`)}
    ${block(t("pro.dtc.h"), `<p>${t("pro.dtc.p")}</p><p><button class="btn btn-primary cred-cta" type="button" data-prof-nav="dtc-prep">${t("pro.dtc.button")} ${icon("arrowRight")}</button></p>`)}
    ${block(t("orgs.pro.h"), `<p>${t("orgs.pro.p")}</p><p><button class="btn btn-primary cred-cta" type="button" data-prof-nav="organizations">${t("orgs.pro.button")} ${icon("arrowRight")}</button></p>`)}
    ${block(t("pro.contact.h"), `<p>${t("pro.contact.p")} <button class="linklike" type="button" data-page-feedback>${t("fb.send")}</button></p>`)}
    <button class="back-link bottom" id="pro-back2">${icon("arrowLeft")} Back</button>
  </section>`;
}

function renderPartnerOverview() {
  const programCount = browseCatalog(CATALOGUE_INDEX.map(([id, level]) => ({ id, level }))).length;
  const municipalityCount = localProgramAreas().length;
  return `<article class="partner-overview" id="partnerOverview">
    <header class="partner-head">
      <div>
        <p class="section-label">${t("partner.kicker")}</p>
        <h1 class="legal-title">${t("partner.title")}</h1>
        <p class="legal-lede">${t("partner.lede")}</p>
      </div>
      <div class="partner-actions">
        <button class="tool-btn" id="partnerPrint" type="button">${icon("print")}${t("partner.print")}</button>
        <button class="back-link" id="partner-back">${icon("arrowLeft")} Back</button>
      </div>
    </header>
    <section class="partner-metrics" aria-label="${t("partner.coverage.h")}">
      <div><strong>${programCount}</strong><span>${t("partner.coverage.programs")}</span></div>
      <div><strong>${municipalityCount}</strong><span>${t("partner.coverage.municipalities")}</span></div>
    </section>
    <div class="partner-grid">
      <section><h2>${icon("check")}${t("partner.verify.h")}</h2><p>${t("partner.verify.p")}</p></section>
      <section><h2>${icon("lock")}${t("partner.privacy.h")}</h2><p>${t("partner.privacy.p")}</p></section>
      <section><h2>${icon("compass")}${t("partner.impact.h")}</h2><p>${t("partner.impact.p")} <button class="linklike" type="button" data-partner-nav="impact">${t("partner.impact.link")}</button></p></section>
      <section><h2>${icon("link")}${t("partner.contact.h")}</h2><p>${t("partner.contact.p")} <button class="linklike" type="button" data-page-feedback>${t("fb.send")}</button></p></section>
    </div>
    <footer class="partner-foot">AbilityFinder · abilityfinder.ca · ${t("access.reviewed")}</footer>
  </article>`;
}

/* "Suggest a fix" on a program, grant or organization: open the feedback form with the
   correction type chosen and the listing named. Only the listing's name and id are added —
   never the person's answers or tracked applications. */
function listingName(id) {
  const b = BENEFITS.find((x) => x.id === id);
  if (b) return b.name;
  const pools = [typeof ORGS_DIRECTORY !== "undefined" ? ORGS_DIRECTORY : [], typeof GRANTS_DIRECTORY !== "undefined" ? GRANTS_DIRECTORY : []];
  for (const pool of pools) { const e = Array.isArray(pool) && pool.find((x) => x.id === id); if (e) return e.name; }
  return null;
}
function openCorrection(id) {
  const name = listingName(id);
  if (!name) return false;
  setState("landing");
  requestAnimationFrame(() => {
    const type = document.getElementById("fb-type"), msg = document.getElementById("fb-msg");
    if (type) type.value = "Correction to a listing";
    if (msg && !msg.value.trim()) msg.value = `${t("fb.fixPrefix").replace("{name}", name)} [${id}]\n`;
    document.getElementById("feedback")?.scrollIntoView({ block: "start" });
    if (msg) { msg.focus({ preventScroll: true }); msg.setSelectionRange(msg.value.length, msg.value.length); }
  });
  return true;
}
function suggestFixButton(id) {
  return `<button class="linklike suggest-fix" type="button" data-suggest-fix="${reqEscape(id)}">${icon("help")} ${t("fb.suggestFix")}</button>`;
}

function wirePageFeedback() {
  document.querySelectorAll("[data-page-feedback]").forEach((el) => el.addEventListener("click", () => {
    setState("landing");
    requestAnimationFrame(() => document.getElementById("feedback")?.scrollIntoView({ block: "start" }));
  }));
}
function wireAccessibilityStatement() {
  ["access-back", "access-back2"].forEach((id) => document.getElementById(id)?.addEventListener("click", () => setState("landing")));
  wirePageFeedback();
}
function wireProfessionals() {
  ["pro-back", "pro-back2"].forEach((id) => document.getElementById(id)?.addEventListener("click", () => setState("landing")));
  document.querySelector('[data-prof-nav="browse"]')?.addEventListener("click", navigateBrowse);
  document.querySelector('[data-prof-nav="partner"]')?.addEventListener("click", navigatePartnerOverview);
  document.querySelector('[data-prof-nav="dtc-prep"]')?.addEventListener("click", () => navigateDtcPrep("professionals"));
  document.querySelector('[data-prof-nav="organizations"]')?.addEventListener("click", navigateOrganizations);

  const snippet = document.getElementById("embedSnippet");
  const copyButton = document.getElementById("copyEmbedSnippet");
  const selectSnippet = () => {
    if (!snippet) return;
    const selection = window.getSelection();
    const range = document.createRange();
    range.selectNodeContents(snippet);
    selection.removeAllRanges();
    selection.addRange(range);
  };
  snippet?.addEventListener("click", selectSnippet);
  snippet?.addEventListener("focus", selectSnippet);
  copyButton?.addEventListener("click", async () => {
    const text = snippet?.textContent || "";
    try {
      if (!navigator.clipboard?.writeText) throw new Error("Clipboard API unavailable");
      await navigator.clipboard.writeText(text);
      copyButton.textContent = "Copied";
      window.setTimeout(() => { copyButton.textContent = "Copy snippet"; }, 1800);
    } catch (_) {
      selectSnippet();
      copyButton.textContent = "Snippet selected — copy it";
    }
  });
  wirePageFeedback();
}
/* Topic pages (topics.js): content is English; only the page chrome is translated. */
function renderTopic() {
  const topic = AbilityFinderTopics.topicById(topicId);
  const en = LANG === "en" ? "" : ' lang="en"';
  const [year, month] = topic.updated.split("-").map(Number);
  const updated = new Intl.DateTimeFormat(LANG === "fr" ? "fr-CA" : "en-CA", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  const back = `<button class="back-link" type="button" data-topic-back>${icon("arrowLeft")} ${t("topic.back")}</button>`;
  const related = topic.related.map((id) => BENEFITS.find((b) => b.id === id)).filter(Boolean);
  return `<article class="detail topic-page">
    ${back}
    <header class="detail-hero">
      <p class="eyebrow">${t(topic.kickerKey || "topic.kicker")}</p>
      <h1 class="detail-title"${en}>${topic.title}</h1>
      <p class="detail-lede"${en}>${topic.lead}</p>
      <p class="topic-updated">${t("topic.updated").replace("{month}", updated)}</p>
      ${LANG === "en" ? "" : `<p class="topic-updated">${t("det.enNote")}</p>`}
      <button class="tool-btn topic-print" type="button" data-topic-print>${icon("print")}${t("topic.print")}</button>
    </header>
    <div class="detail-main">
      ${AbilityFinderTopics.renderSections(topic, { sourcesLabel: t("topic.sources"), lang: LANG, province: answers.province, labels: { showAll: t("topic.showAll"), showMore: t("t2.showMore") }, contentAttrs: en, linkAttrs: ' target="_blank" rel="noopener noreferrer" data-ext', ticks: topicTicks })}
      ${related.length ? `<section class="guide-block topic-section"><h2 class="guide-h">${t("topic.related")}</h2>${AbilityFinderTopicIndex.ui.actions(related.map((b) => AbilityFinderTopicIndex.ui.action({ href: `/guides/${b.id}`, title: `<span${en}>${b.name}</span>`, attrs: `data-topic-related="${b.id}"` })))}</section>` : ""}
    </div>
    ${back}
  </article>`;
}

function wireTopic() {
  const topic = AbilityFinderTopics.topicById(topicId);
  if (!topic) return;
  document.querySelectorAll("[data-topic-back]").forEach((el) => el.addEventListener("click", () => {
    if (v2ReturnHome()) return;
    // A reload clears the in-memory row map, but not the originating guide.
    if (!topicFrom && topic.guideLinks.includes(detailId)) guideRowState.set(`${detailId}:related`, true);
    setState(topicFrom || (detailId && ([...topic.related, ...topic.guideLinks].includes(detailId)
      || topic.id === "appeals" && AbilityFinderTopicIndex.APPEAL_KEYS[detailId]
      || topic.id === "payments" && AbilityFinderTopicIndex.PAYMENT_KEYS[detailId]
      || topic.id === "moving" && AbilityFinderTopicIndex.MOVING_IDS.includes(detailId)
      || topic.id === "helping" && AbilityFinderTopicIndex.HELPING_IDS.includes(detailId)
      || topic.id === "documents" && AbilityFinderTopicIndex.docTypesFor(detailId).length) ? "detail" : "landing"));
  }));
  document.querySelectorAll("[data-topic-tick]").forEach((box) => box.addEventListener("change", () => {
    const id = box.dataset.topicTick;
    topicTicks = box.checked ? [...new Set([...topicTicks, id])] : topicTicks.filter((other) => other !== id);
    notifyStateChange("topic-tick");
  }));
  document.querySelectorAll("[data-topic-guide]").forEach((el) => el.addEventListener("click", (event) => {
    event.preventDefault();
    detailFrom = "results";
    setState("detail", { detailId: el.dataset.topicGuide });
  }));
  document.querySelectorAll("[data-topic-open]").forEach((el) => el.addEventListener("click", (event) => {
    event.preventDefault();
    navigateTopic(el.dataset.topicOpen, null, el.dataset.topicSection);
  }));
  if (topic.id === "moving") AbilityFinderMoving.wire(document, { province: answers.province, lang: LANG });
  if (topic.id === "ask-why") AbilityFinderReasons.wire(document, { province: answers.province, lang: LANG, openAppeals: (key) => navigateTopic("appeals", null, key) });
  if (topic.id === "helping") AbilityFinderHelping.wire(document, { province: answers.province, lang: LANG });
  document.querySelector("[data-topic-show-all]")?.addEventListener("click", () =>
    document.querySelectorAll(".topic-region .topic-region-body").forEach((el) => { el.open = true; }));
  document.querySelector("[data-topic-print]")?.addEventListener("click", () => {
    window.print();
  });
  document.querySelectorAll("[data-topic-related]").forEach((el) => el.addEventListener("click", (event) => {
    event.preventDefault();
    detailFrom = "results";
    setState("detail", { detailId: el.dataset.topicRelated });
  }));
}

function renderDtcPrep() {
  const dtc = BENEFITS.find((benefit) => benefit.id === "dtc");
  if (!dtc) return `<div class="card">DTC catalog entry not found.</div>`;
  const formUrl = resolveUrl(dtc.applyUrl);
  const sourceUrl = resolveUrl(dtc.source);
  const sheet = getDtcSheet(), kit = AbilityFinderTopicIndex.ui;
  const check = (key) => `<li><label><input type="checkbox" data-dtc-tick="${key}"${sheet.ticks.includes(key) ? " checked" : ""}><span>${t(`dtcPrep.before.${key}`)}</span></label></li>`;
  const note = (key) => `<div class="dtc-prep-prompt"><label for="dtc-note-${key}">${t(`dtcPrep.notes.${key}`)}</label>
      <textarea id="dtc-note-${key}" data-dtc-note="${key}" rows="3" maxlength="5000" autocomplete="off"${exampleAttr(`dtcPrep.example.${key}`)}>${reqEscape(sheet.notes[key] || "")}</textarea>
      <p class="dtc-note-print" aria-hidden="true"></p></div>`;
  const official = (href, title) => kit.action({ href, title, attrs: 'target="_blank" rel="noopener noreferrer" data-ext' });
  return `<article class="dtc-prep" id="dtcPrepSheet">
    <button class="back-link" type="button" data-dtc-prep-back>${icon("arrowLeft")} ${t("dtcPrep.back")}</button>
    <header class="dtc-prep-head">
      <div><h1>${t("dtcPrep.title")}</h1>
        <p class="dtc-prep-lede">${t("dtcPrep.lede")}</p></div>
      <button class="btn btn-primary" type="button" data-dtc-prep-print>${icon("print")} ${t("dtcPrep.print")}</button>
    </header>
    <div class="dtc-prep-grid">
      <div class="dtc-prep-main">
        <section class="dtc-prep-section" aria-labelledby="dtc-before">
          <div class="dtc-prep-row"><h2 id="dtc-before">${t("dtcPrep.before.h")}</h2><p class="dtc-prep-count" role="status" id="dtcPrepCount">${dtcSheetCount()}</p></div>
          <ul class="dtc-prep-checklist" role="list">${DTC_TICKS.map(check).join("")}</ul>
          ${kit.actions([kit.action({ href: LANG === "fr" ? "/?view=topic&amp;for=find-practitioner&amp;lang=fr" : "/guides/find-practitioner", title: t("dtcPrep.find"), icon: "person", attrs: "data-dtc-find" })])}
        </section>
        <section class="dtc-prep-section" aria-labelledby="dtc-notes">
          <h2 id="dtc-notes">${t("dtcPrep.notes.h")}</h2>
          <p class="dtc-prep-note-label">${t("dtcPrep.notes.label")}</p>
          ${["1", "2", "3"].map(note).join("")}
          <div class="dtc-prep-private"><p>${t("letter.privacy")}</p>
            <button type="button" class="tool-btn" data-dtc-clear${hasDtcSheet() ? "" : " hidden"}>${t("dtcPrep.clear")}</button></div>
          <p class="sr-only" role="status" id="dtcPrepStatus"></p>
        </section>
      </div>
      <aside class="dtc-prep-side" aria-labelledby="dtc-theirs">
        <section class="dtc-prep-section">
          <h2 id="dtc-theirs">${t("dtcPrep.practitioner.h")}</h2>
          <p>${t("dtcPrep.practitioner.partB")}</p>
          <dl><div><dt>${t("dtcPrep.digital.h")}</dt><dd>${t("dtcPrep.digital.p")}</dd></div>
            <div><dt>${t("dtcPrep.paper.h")}</dt><dd>${t("dtcPrep.paper.p")}</dd></div></dl>
          <p class="dtc-prep-warn">${icon("info")}<span>${t("dtcPrep.noUpload")}</span></p>
        </section>
        <section class="dtc-prep-section dtc-prep-sources">
          <h2>${t("dtcPrep.sources.h")}</h2>
          ${kit.actions([official(formUrl, t("dtcPrep.sources.form")), official(sourceUrl, t("dtcPrep.practitioner.list"))])}
        </section>
      </aside>
    </div>
    <footer>${t("dtcPrep.footer")}</footer>
  </article>`;
}

// What someone ticks and types on the sheet stays in this tab, like a letter draft.
const DTC_TICKS = ["sin", "practitioner", "examples", "route"], dtcSheetKey = "af-dtc-sheet";
let dtcSheet = null;
function getDtcSheet() {
  if (!dtcSheet) {
    let raw;
    try { raw = JSON.parse(sessionStorage.getItem(dtcSheetKey)); } catch { /* memory only */ }
    dtcSheet = { ticks: DTC_TICKS.filter(k => Array.isArray(raw?.ticks) && raw.ticks.includes(k)), notes: {} };
    for (const k of ["1", "2", "3"]) if (typeof raw?.notes?.[k] === "string") dtcSheet.notes[k] = raw.notes[k].slice(0, 5000);
  }
  return dtcSheet;
}
function hasDtcSheet() {
  const sheet = getDtcSheet();
  return sheet.ticks.length > 0 || Object.values(sheet.notes).some(text => text.trim());
}
function clearDtcSheet() {
  dtcSheet = null;
  try { sessionStorage.removeItem(dtcSheetKey); return true; } catch { return false; }
}
const dtcSheetCount = () => t("dtcPrep.count").replace("{n}", getDtcSheet().ticks.length).replace("{total}", DTC_TICKS.length);

function wireDtcPrep() {
  const root = document.getElementById("dtcPrepSheet");
  if (!root) return;
  const clear = root.querySelector("[data-dtc-clear]");
  const notes = [...root.querySelectorAll("[data-dtc-note]")];
  // A text box cuts long notes off on paper, so print a plain copy of them.
  const mirror = input => { input.nextElementSibling.textContent = input.value; };
  const save = () => {
    try { sessionStorage.setItem(dtcSheetKey, JSON.stringify(getDtcSheet())); } catch { /* memory only */ }
    clear.hidden = !hasDtcSheet();
  };
  notes.forEach(input => {
    mirror(input);
    input.addEventListener("input", () => { getDtcSheet().notes[input.dataset.dtcNote] = input.value; mirror(input); save(); });
  });
  root.querySelectorAll("[data-dtc-tick]").forEach(box => box.addEventListener("change", () => {
    const sheet = getDtcSheet();
    sheet.ticks = DTC_TICKS.filter(k => k === box.dataset.dtcTick ? box.checked : sheet.ticks.includes(k));
    root.querySelector("#dtcPrepCount").textContent = dtcSheetCount();
    save();
  }));
  clear.addEventListener("click", () => {
    if (!window.confirm(t("dtcPrep.clearConfirm"))) return;
    clearDtcSheet();
    render();
    document.getElementById("dtc-note-1")?.focus();
    const status = document.getElementById("dtcPrepStatus");
    if (status) status.textContent = t("dtcPrep.cleared");
  });
  root.querySelector("[data-dtc-find]").addEventListener("click", event => {
    if (event.metaKey || event.ctrlKey || event.shiftKey || event.button) return;
    event.preventDefault();
    navigateTopic("find-practitioner");
  });
  root.querySelector("[data-dtc-prep-print]").addEventListener("click", () => window.print());
  root.querySelector("[data-dtc-prep-back]").addEventListener("click", () => setState(dtcPrepFrom, dtcPrepFrom === "detail" ? { detailId: "dtc" } : {}));
}

function wirePartnerOverview() {
  document.getElementById("partner-back")?.addEventListener("click", () => setState("professionals"));
  document.getElementById("partnerPrint")?.addEventListener("click", () => window.print());
  document.querySelector('[data-partner-nav="impact"]')?.addEventListener("click", navigateImpact);
  wirePageFeedback();
}

/* Design v2 directories (grants, organizations): search and a "Where" filter in a side
   column, entries in a two-column grid. Filtering here is in-page only. */
const v2DirWhere = (entry) => Array.isArray(entry.coverage) && entry.coverage.length ? entry.coverage.join(" ") : "CA";
// Search and place are kept per directory, so grants and organizations never share filters.
const v2DirState = { grants: { q: "", place: "all" }, organizations: { q: "", place: "all" } };
const v2Dir = () => v2DirState[view] || (v2DirState[view] = { q: "", place: "all" });
const v2PlaceName = (code) => {
  if (TERRITORY_CODES.includes(code)) return t(`place.${code}`);
  const p = V2_PROVINCES.find(([c]) => c === code);
  return p ? (LANG === "fr" ? p[2] : p[1]) : PROVINCE_NAME[code] || code;
};
function v2DirectoryLayout(entries, extraFilters, grid) {
  const state = v2Dir();
  const places = [...new Set(entries.flatMap((e) => v2DirWhere(e).split(" ")))].filter((c) => c !== "CA").sort((a, b) => v2PlaceName(a).localeCompare(v2PlaceName(b)));
  const hasCanada = entries.some((e) => v2DirWhere(e).split(" ").includes("CA"));
  // A saved place that this list no longer offers falls back to everything.
  if (state.place !== "all" && !(state.place === "CA" ? hasCanada : places.includes(state.place))) state.place = "all";
  const chip = (key, label) => `<button type="button" class="browse-chip${state.place === key ? " on" : ""}" aria-pressed="${state.place === key}" data-dir-place="${key}">${label}</button>`;
  const whereChips = [chip("all", t(knownDirectoryPlace(answers.province) ? "dir.scope.allResults" : "l2d.everywhere")), hasCanada ? chip("CA", t("l2d.canadaWide")) : "", ...places.map((c) => chip(c, v2PlaceName(c)))].join("");
  return `<div class="v2-browse-layout v2-dir-layout">
    <aside class="v2-filters" aria-label="${t("l2b.filters")}">
      <div class="browse-search v2-dir-search">${icon("search")}<input type="search" class="text-input" id="dirSearch" ${exampleAttr("l2d.searchExample")} aria-label="${t("l2d.search")}" value="${ttsEscape(state.q)}"></div>
      ${extraFilters}
      ${places.length ? `<div class="v2-fgroup"><p class="v2-fh" id="v2fh-where">${t("l2b.where")}</p><div class="browse-chiprow" role="group" aria-labelledby="v2fh-where">${whereChips}</div></div>` : ""}
    </aside>
    <div class="v2-browse-main">
      <div class="v2-browse-bar"><div class="browse-count" id="dirCount"></div></div>
      <p class="sr-only" id="dirStatus" role="status"></p>
      ${grid}
      <p class="browse-empty" id="dirEmpty" hidden>${icon("search")} ${t("l2d.none")}</p>
    </div>
  </div>`;
}
let v2DirTimer = 0;
function v2DirApply(announce) {
  const cards = [...document.querySelectorAll("#app [data-dir-where]")];
  const { q: query, place } = v2Dir();
  const q = query.trim().toLowerCase();
  let n = 0;
  cards.forEach((card) => {
    const where = card.dataset.dirWhere.split(" ");
    // A province also lists the Canada-wide entries, since those apply there too.
    const inPlace = place === "all" || where.includes(place) || (place !== "CA" && where.includes("CA"));
    const show = inPlace && (!q || card.dataset.dirText.includes(q));
    card.hidden = !show; if (show) n++;
  });
  const text = t(n === 1 ? "l2d.countOne" : "l2d.count").replace("{n}", n);
  const count = document.getElementById("dirCount"); if (count) count.textContent = text;
  const empty = document.getElementById("dirEmpty"); if (empty) empty.hidden = n > 0;
  const status = document.getElementById("dirStatus");
  if (status && announce) { clearTimeout(v2DirTimer); v2DirTimer = setTimeout(() => { status.textContent = text; }, 700); }
}
function v2WireDirectory() {
  const search = document.getElementById("dirSearch");
  if (!search) return;
  search.addEventListener("input", () => { v2Dir().q = search.value; v2DirApply(true); });
  document.querySelectorAll("#app [data-dir-place]").forEach((chip) => chip.addEventListener("click", () => {
    v2Dir().place = chip.dataset.dirPlace;
    document.querySelectorAll("#app [data-dir-place]").forEach((c) => { c.classList.toggle("on", c === chip); c.setAttribute("aria-pressed", String(c === chip)); });
    v2DirApply(true);
  }));
  v2DirApply(false);
}

function renderGrants() {
  const directory = typeof GRANTS_DIRECTORY !== "undefined" && Array.isArray(GRANTS_DIRECTORY)
    ? GRANTS_DIRECTORY
    : [];
  const scoped = directory.filter((grant) => coverageApplies(grant));
  const visible = scoped.filter((grant) => grantsAudience === "all" || grant.audience === "all" || grant.audience === grantsAudience);
  const filters = ["all", "children", "adults"].map((audience) => `
    <button class="grants-filter" type="button" data-grants-filter="${audience}" aria-pressed="${grantsAudience === audience}">
      ${t(`grants.filter.${audience}`)}
    </button>`).join("");
  const cards = visible.map((grant) => `
    <article class="grant-card" data-grant-id="${ttsEscape(grant.id)}" data-dir-where="${v2DirWhere(grant)}" data-dir-text="${ttsEscape([grant.name, grant.org, grant.whoFor, grant.offers].join(" ").toLowerCase())}">
      <header>
        <span class="grant-card-icon" aria-hidden="true">${icon("money")}</span>
        <div><h2>${ttsEscape(grant.name)}</h2><p class="grant-org">${ttsEscape(grant.org)} · ${coverageLabel(grant)}</p></div>
      </header>
      <dl>
        <div><dt>${t("grants.who")}</dt><dd>${ttsEscape(grant.whoFor)}</dd></div>
        <div><dt>${t("grants.offers")}</dt><dd>${ttsEscape(grant.offers)}</dd></div>
        <div><dt>${t("grants.apply")}</dt><dd><a href="${ttsEscape(grant.url)}" target="_blank" rel="noopener noreferrer">${ttsEscape(grant.howToApply)} ${icon("external")}</a></dd></div>
      </dl>
      <p class="grant-verified">${icon("check")}${t("grants.verified").replace("{date}", plainEnglishDate(grant.verified))}</p>
      ${suggestFixButton(grant.id)}
    </article>`).join("");
  return `<section class="legal grants-page">
    <button class="back-link" type="button" data-grants-back>${icon("arrowLeft")} ${t("grants.back")}</button>
    <p class="section-label">${t("grants.kicker")}</p>
    <h1 class="legal-title">${t("grants.title")}</h1>
    <p class="legal-lede">${t("grants.lede")} ${directoryScope(scoped, answers.province)}</p>
    ${isDesignV2() ? v2DirectoryLayout(visible, `<div class="v2-fgroup"><p class="v2-fh" id="v2fh-aud">${t("l2d.audience")}</p><div class="grants-filters" role="group" aria-labelledby="v2fh-aud">${filters}</div></div>`, `<div class="grants-grid">${cards}</div>`) : `<div class="grants-filters" role="group" aria-label="${t("grants.filter.label")}">${filters}</div>
    <div class="grants-grid">${cards}</div>`}
    <aside class="grants-suggest">
      <span aria-hidden="true">${icon("help")}</span>
      <div><h2>${t("grants.suggest.h")}</h2><p>${t("grants.suggest.p")}</p>
      <button class="linklike" type="button" data-page-feedback>${t("grants.suggest.button")}</button></div>
    </aside>
    <button class="back-link bottom" type="button" data-grants-back>${icon("arrowLeft")} ${t("grants.back")}</button>
  </section>`;
}

function wireGrants() {
  document.querySelectorAll("[data-grants-back]").forEach((button) => button.addEventListener("click", () => setState("landing")));
  document.querySelectorAll("[data-grants-filter]").forEach((button) => button.addEventListener("click", () => {
    grantsAudience = button.dataset.grantsFilter;
    const railScroll = button.parentElement.scrollLeft;
    const filtersScroll = button.closest(".v2-filters")?.scrollTop || 0;
    render();
    const next = document.querySelector(`[data-grants-filter="${grantsAudience}"]`);
    if (next) {
      next.parentElement.scrollLeft = railScroll;
      const filters = next.closest(".v2-filters");
      if (filters) filters.scrollTop = filtersScroll;
      next.focus({ preventScroll: true });
    }
    v2DirApply(true);
  }));
  wirePageFeedback();
  v2WireDirectory();
}

function renderOrganizations() {
  const directory = typeof ORGS_DIRECTORY !== "undefined" && Array.isArray(ORGS_DIRECTORY)
    ? ORGS_DIRECTORY
    : [];
  const visible = directory.filter((organization) => coverageApplies(organization));
  const cards = visible.map((organization) => `
    <article class="org-card" data-org-id="${ttsEscape(organization.id)}" data-dir-where="${v2DirWhere(organization)}" data-dir-text="${ttsEscape([organization.name, organization.region, organization.whatTheyDo].join(" ").toLowerCase())}">
      <header>
        <span class="org-card-icon" aria-hidden="true">${icon("help")}</span>
        <div><h2>${ttsEscape(organization.name)}</h2><p class="org-region"${recAttr(organization)}>${ttsEscape(organization.region)}</p></div>
      </header>
      <dl>
        <div class="org-region-row"><dt>${t("orgs.region")}</dt><dd${recAttr(organization)}>${ttsEscape(organization.region)}</dd></div>
        <div><dt>${t("orgs.what")}</dt><dd${recAttr(organization)}>${ttsEscape(organization.whatTheyDo)}</dd></div>
      </dl>
      <a class="org-link" href="${ttsEscape(organization.url)}" target="_blank" rel="noopener noreferrer">${t("orgs.website")} ${icon("external")}</a>
      ${orgVerifiedLabel(organization) ? `<p class="org-verified">${icon("check")}${t("orgs.verified").replace("{date}", orgVerifiedLabel(organization))}</p>` : ""}
      ${suggestFixButton(organization.id)}
    </article>`).join("");
  const rules = Array.from({ length: 6 }, (_, index) => {
    const content = t(`orgs.rules.${index + 1}`);
    return `<li>${index === 5 ? `<button class="linklike" type="button" data-page-feedback>${content}</button>` : content}</li>`;
  }).join("");
  return `<section class="legal orgs-page">
    <button class="back-link" type="button" data-orgs-back>${icon("arrowLeft")} ${t("orgs.back")}</button>
    <p class="section-label">${t("orgs.kicker")}</p>
    <h1 class="legal-title">${t("orgs.title")}</h1>
    <p class="legal-lede">${t("orgs.lede")} ${directoryScope(visible, answers.province)}</p>
    ${isDesignV2() ? v2DirectoryLayout(visible, "", `<div class="orgs-grid">${cards}</div>`) : `<div class="orgs-grid">${cards}</div>`}
    <section class="orgs-rules" aria-labelledby="orgs-rules-title">
      <h2 id="orgs-rules-title">${icon("check")}${t("orgs.rules.h")}</h2>
      <ul>${rules}</ul>
    </section>
    <aside class="orgs-suggest">
      <span aria-hidden="true">${icon("help")}</span>
      <div><h2>${t("orgs.suggest.h")}</h2><p>${t("orgs.suggest.p")}</p>
      <button class="linklike" type="button" data-page-feedback>${t("orgs.suggest.button")}</button></div>
    </aside>
    <button class="back-link bottom" type="button" data-orgs-back>${icon("arrowLeft")} ${t("orgs.back")}</button>
  </section>`;
}

function wireOrganizations() {
  document.querySelectorAll("[data-orgs-back]").forEach((button) => button.addEventListener("click", () => setState("landing")));
  wirePageFeedback();
  v2WireDirectory();
}

function impactCatalogStats() {
  const programs = browseCatalog();
  const indexed = browseCatalog(CATALOGUE_INDEX.map(([id, level]) => ({ id, level })));
  const levels = indexed.reduce((counts, benefit) => {
    if (benefit.level === "Federal") counts.federal += 1;
    else if (PROVINCE_LEVEL_NAMES.has(benefit.level)) counts.provincial += 1;
    else counts.municipal += 1;
    return counts;
  }, { federal: 0, provincial: 0, municipal: 0 });
  return {
    programs: indexed.length,
    municipalities: localProgramAreas().length,
    categories: new Set(programs.map((benefit) => benefit.category).filter(Boolean)).size,
    sourced: programs.filter((benefit) => benefit.source).length,
    ...levels,
  };
}

function renderImpact() {
  const stats = impactCatalogStats();
  const metric = (value, label) => `<div class="impact-metric"><strong>${value}</strong><span>${label}</span></div>`;
  return `<section class="legal credibility-page impact-page">
    <button class="back-link" id="impact-back">${icon("arrowLeft")} ${t("impact.back")}</button>
    <p class="section-label">${t("impact.kicker")}</p>
    <h1 class="legal-title">${t("impact.title")}</h1>
    <p class="legal-lede">${t("impact.lede")}</p>

    <div class="legal-block">
      <h2>${icon("compass")}${t("impact.coverage.h")}</h2>
      <div class="impact-metrics">
        ${metric(stats.programs, t("impact.coverage.programs"))}
        ${metric(stats.municipalities, t("impact.coverage.municipalities"))}
        ${metric(stats.categories, t("impact.coverage.categories"))}
      </div>
      <div class="impact-levels" aria-label="${t("impact.coverage.levels")}">
        <span><b>${stats.federal}</b> ${t("impact.coverage.federal")}</span>
        <span><b>${stats.provincial}</b> ${t("impact.coverage.provincial")}</span>
        <span><b>${stats.municipal}</b> ${t("impact.coverage.municipal")}</span>
      </div>
    </div>

    <div class="legal-block">
      <h2>${icon("check")}${t("impact.truth.h")}</h2>
      <p>${t("impact.truth.sources").replace("{sourced}", stats.sourced).replace("{programs}", stats.programs)}</p>
      <p>${t("impact.truth.monitor")}</p>
      <p>${t("impact.truth.changes")} <button class="linklike" type="button" data-impact-nav="updates">${t("impact.links.updates")}</button>.</p>
    </div>

    <div class="legal-block">
      <h2>${icon("info")}${t("impact.usage.h")}</h2>
      <p>${t("impact.usage.p")}</p>
    </div>

    <div class="legal-block">
      <h2>${icon("money")}${t("impact.estimates.h")}</h2>
      <p>${t("impact.estimates.p1")}</p>
      <p>${t("impact.estimates.p2")}</p>
    </div>

    <nav class="impact-links" aria-label="${t("impact.links.label")}">
      <button type="button" data-impact-nav="professionals">${icon("working")}<span>${t("impact.links.professionals")}</span>${icon("arrowRight")}</button>
      <button type="button" data-impact-nav="partner">${icon("compass")}<span>${t("impact.links.partner")}</span>${icon("arrowRight")}</button>
      <button type="button" data-impact-nav="updates">${icon("check")}<span>${t("impact.links.updates")}</span>${icon("arrowRight")}</button>
      <button type="button" data-impact-nav="grants">${icon("money")}<span>${t("grants.related")}</span>${icon("arrowRight")}</button>
    </nav>
    <button class="back-link bottom" id="impact-back2">${icon("arrowLeft")} ${t("impact.back")}</button>
  </section>`;
}

function wireImpact() {
  ["impact-back", "impact-back2"].forEach((id) => document.getElementById(id)?.addEventListener("click", () => setState("landing")));
  const destinations = { professionals: navigateProfessionals, partner: navigatePartnerOverview, updates: navigateUpdates, grants: navigateGrants };
  document.querySelectorAll("[data-impact-nav]").forEach((element) => {
    const navigate = destinations[element.dataset.impactNav];
    if (navigate) element.addEventListener("click", navigate);
  });
}

function plainEnglishDate(isoDate) {
  if (typeof isoDate !== "string" || !isoDate.trim()) return "Date not available";
  const date = new Date(`${isoDate}T00:00:00Z`);
  if (Number.isNaN(date.getTime())) return isoDate;
  return new Intl.DateTimeFormat(LANG === "fr" ? "fr-CA" : "en-CA", {
    year: "numeric",
    month: "long",
    day: "numeric",
    timeZone: "UTC",
  }).format(date);
}

function plainEnglishMonth(monthDate) {
  if (typeof monthDate !== "string" || !/^\d{4}-\d{2}$/.test(monthDate)) return "Date not available";
  const [year, month] = monthDate.split("-").map(Number);
  if (month < 1 || month > 12) return monthDate;
  return new Intl.DateTimeFormat(LANG === "fr" ? "fr-CA" : "en-CA", {
    year: "numeric",
    month: "long",
    timeZone: "UTC",
  }).format(new Date(Date.UTC(year, month - 1, 1)));
}

function recentlyVerifiedBenefits() {
  const programs = browseCatalog();
  const verifiedDates = typeof BENEFIT_VERIFIED === "object" && BENEFIT_VERIFIED ? BENEFIT_VERIFIED : {};
  const catalogMonth = typeof DATA_VERIFIED_MONTH === "string" ? DATA_VERIFIED_MONTH : "";
  return programs.filter((benefit) => benefit && typeof benefit === "object").map((benefit, catalogIndex) => {
    const rawDate = benefit.id ? verifiedDates[benefit.id] : null;
    const reviewMonth = typeof rawDate === "string" && /^\d{4}-\d{2}$/.test(rawDate)
      ? rawDate
      : catalogMonth;
    return { benefit, catalogIndex, reviewMonth };
  })
    .sort((a, b) => String(b.reviewMonth).localeCompare(String(a.reviewMonth)) || a.catalogIndex - b.catalogIndex)
    .slice(0, 10);
}

function renderUpdates() {
  const verifiedItems = recentlyVerifiedBenefits().map(({ benefit, reviewMonth }) => `
    <li class="updates-feed-item">
      <div class="updates-feed-heading">
        <h3>${ttsEscape(String(benefit.name || "Unnamed program"))}</h3>
        <time datetime="${ttsEscape(String(reviewMonth || ""))}">${ttsEscape(plainEnglishMonth(reviewMonth))}</time>
      </div>
      <p>${ttsEscape(String(benefit.summary || "See the program guide for details."))}</p>
    </li>`).join("");
  const changes = typeof DATA_CHANGELOG !== "undefined" && Array.isArray(DATA_CHANGELOG)
    ? DATA_CHANGELOG.filter((change) => change && typeof change === "object")
    : [];
  const changeItem = (change) => `
          <li class="updates-feed-item">
            <time datetime="${ttsEscape(String(change.date || ""))}">${ttsEscape(plainEnglishDate(change.date))}</time>
            <p>${ttsEscape(String(change.text || "Catalog updated."))}</p>
          </li>`;
  const sortedChanges = [...changes].sort((a, b) => String(b.date || "").localeCompare(String(a.date || "")));
  // Design v2: the latest changes in view, the rest one click away (nothing removed).
  const shownChanges = isDesignV2() ? sortedChanges.slice(0, 15) : sortedChanges;
  const olderChanges = isDesignV2() ? sortedChanges.slice(15) : [];
  const changelogSection = changes.length ? `
    <div class="legal-block">
      <h2>${t("updates.changelog.h")}</h2>
      <ol class="updates-feed updates-changelog">${shownChanges.map(changeItem).join("")}</ol>
      ${olderChanges.length ? `<details class="v2-more"><summary>${t("l2i.olderChanges").replace("{n}", olderChanges.length)}</summary><ol class="updates-feed updates-changelog">${olderChanges.map(changeItem).join("")}</ol></details>` : ""}
    </div>` : "";
  return `<section class="legal updates-page">
    <button class="back-link" id="u-back">${icon("arrowLeft")} ${t("updates.back")}</button>
    <p class="section-label">${t("updates.kicker")}</p>
    <h1 class="legal-title">${t("updates.title")}</h1>
    <p class="legal-lede">${t("updates.lede")}</p>
    <p class="updates-fixnote">${icon("help")} <span>${t("updates.fixNote")}</span></p>
    <div class="legal-block">
      <h2>${t("updates.verified.h")}</h2>
      <p>${t("updates.verified.note")}</p>
      <ol class="updates-feed">${verifiedItems}</ol>
    </div>
    ${changelogSection}
    <button class="back-link bottom" id="u-back2">${icon("arrowLeft")} ${t("updates.back")}</button>
  </section>`;
}
function wireUpdates() {
  ["u-back", "u-back2"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", () => setState("landing"));
  });
}

/* =============================================================================
   MY APPLICATIONS — what is on the go, and the one thing to do next.
   The rules live in applications.js; this only gathers record facts and draws.
   ========================================================================== */
// The first number in a record's phone text that can be dialled, if there is one.
const PHONE_RE = /(?:\+?1[-.\s]?)?\(?\b\d{3}\)?[-.\s]?\d{3}[-.\s]\d{4}\b|\b[2-9]-?1-?1\b/;

function applicationCases(now = new Date()) {
  const catalog = browseCatalog();
  const cases = [];
  for (const id of Object.keys(progress)) {
    const b = catalog.find((item) => item.id === id);
    if (!b || !STAGE[progress[id]]) continue;
    const phoneText = (b.detail && b.detail.phone) || "";
    const phone = PHONE_RE.exec(phoneText)?.[0] || null;
    const waitText = (BENEFIT_META[id] && BENEFIT_META[id].wait) || "";
    const appeal = typeof AbilityFinderAppeals !== "undefined" && AbilityFinderAppeals.byId[id];
    const rule = progress[id] === "approved" ? BENEFIT_RENEWALS[id] || null : null;
    const renewal = rule ? AbilityFinderApplications.renewalFor(rule, renewals[id], now) : null;
    const step = AbilityFinderApplications.nextStep({
      renewal, yearOnly: !!rule && rule.kind === "own-year",
      stage: progress[id], sentOn: progressDates[id], followUp: BENEFIT_META[id]?.followUp, waitDays: waitToDays(waitText), waitText,
      dates: BENEFIT_DATES[id] || [], status: statusFor(id, now), phone, hasAppeal: !!appeal?.published,
    }, now);
    cases.push({ id, b, step, phone, phoneText, appeal, rule, renewal });
  }
  return AbilityFinderApplications.sortCases(cases);
}

// A year alone stays a year.
const appsDay = (iso) => iso.length === 4 ? iso : localDateFromIso(iso).toLocaleDateString(LANG === "fr" ? "fr-CA" : "en-CA",
  { year: "numeric", month: "long", day: iso.length === 7 ? undefined : "numeric" });
const appsRecordText = (b, text) => `<span lang="${recLang(b)}">${reqEscape(text)}</span>`;
const appsOfficial = (b) => resolveUrl(b.applyUrl || b.source);

// Seasonal topic pages (tax time) are offered only between their two dates.
function appsSeasonLinks() {
  return AbilityFinderTopicIndex.IDS.filter((id) => AbilityFinderTopicIndex.inSeason(AbilityFinderTopicIndex.META[id].season, isoToday()))
    .map((id) => `<p class="topic-cta apps-season"><button class="linklike" type="button" data-apps-topic="${id}">${t("apps.taxTime")} ${icon("arrowRight")}</button></p>`).join("");
}

/* The next step as plain HTML: one translated sentence, record text marked with its language. */
function checkInNotes(rule) {
  return [rule?.businessDays && t("apps.holidays"), rule?.receipt && t("apps.receipt")].filter(Boolean).join(" ");
}
function appsStepText({ b, step }) {
  const { rule, cutoff, wait } = step.params;
  const sentence = reqEscape(t(`apps.step.${step.key}`))
    .replace("{date}", () => reqEscape(step.params.date ? appsDay(step.params.date) : ""))
    .replace("{wait}", () => appsRecordText(b, step.key === "contact" ? rule.action
      : step.key === "urgent" ? wait : String(wait || "").replace(/\.$/, "")));
  return [sentence, cutoff && appsRecordText(b, cutoff), checkInNotes(rule)].filter(Boolean).join(" ");
}
// The time limit, on its own highlighted line. "Not published" stays plain text.
function appsDue(deadline, lang) {
  if (/^Not published/.test(deadline)) return `<p class="k-nodue" lang="${lang}">${reqEscape(deadline)}</p>`;
  return `<p class="k-due">${AbilityFinderTopicIndex.ui.icon("clock")}<span><span class="k-due-l">${t("tribunal.deadline")}</span> <strong lang="${lang}">${reqEscape(deadline)}</strong></span></p>`;
}
function appsStepDetail({ b, step, appeal }) {
  if (step.key === "deniedAppeal" || step.key === "deniedLetter") {
    const first = appeal?.first;
    const target = first ? `#topic-${appeal.key}` : "";
    const source = first && appeal.region === "QC" ? "fr" : "en";
    const summary = first ? `<div class="apps-quote"><p lang="${source}">${reqEscape(first.what)}</p>${appsDue(first.deadline, source)}</div>` : "";
    const steps = AbilityFinderTopicIndex.ui.action({ href: `/guides/appeals${target}`, title: `${t(first ? "appeals.steps" : "appeals.general")}<span class="sr-only">: ${reqEscape(b.name)}</span>`, attrs: `data-apps-topic="appeals" data-topic-section="${first ? appeal.key : ""}"` });
    return `${summary}${AbilityFinderTopicIndex.ui.actions([appeal ? AbilityFinderAppeals.letterLink(appeal, b.id, LANG, t, b.name) : "", steps].filter(Boolean))}`;
  }
  if (step.params.dates && step.params.dates.length) {
    return `<ul class="apps-dates">${step.params.dates.map((e) =>
      `<li><b>${reqEscape(appsDay(e.date))}</b> <span lang="${recLang(b)}">${reqEscape(e.text)}</span></li>`).join("")}</ul>`;
  }
  return "";
}

// Next steps as action rows: the whole row is the link, and the guide leads.
function appsAction(b, { href, title, attrs, icon: name, main }) {
  return AbilityFinderTopicIndex.ui.action({ href, title: `${title}<span class="sr-only">: ${reqEscape(b.name)}</span>`, attrs, icon: name, main });
}
function appsGuideLink(b, key) {
  const checklist = key === "collect" && b.detail && b.detail.documents && b.detail.documents.length;
  return appsAction(b, { href: `/guides/${guideSlug(b)}`, title: t(checklist ? "apps.checklist" : "apps.guide"), attrs: `data-apps-guide="${b.id}"${checklist ? " data-checklist" : ""}`, main: !key.startsWith("denied") });
}
function appsPhone({ b, phone, phoneText }) {
  if (!phoneText) return "";
  if (!phone) return `<span class="apps-phone">${t("apps.phone")} ${appsRecordText(b, phoneText)}</span>`;
  const at = phoneText.indexOf(phone);
  const digits = phone.replace(/[^\d+]/g, "");
  return `<span class="apps-phone" lang="${recLang(b)}">${reqEscape(phoneText.slice(0, at))}<a class="apps-link" href="tel:${digits}">${reqEscape(phone)}</a>${reqEscape(phoneText.slice(at + phone.length))}</span>`;
}
function appsLinks(item) {
  // The official page is offered wherever the step is to check or contact someone.
  const official = ["closed", "passed", "applyExpected", "applyConflict", "callPhone", "callPage", "contact", "cutoff", "unpublished", "timing", "urgent", "renewPassed"].includes(item.step.key);
  const { b, id } = item;
  const help = progress[id] === "gathering" && AbilityFinderTopicIndex.docTypesFor(id).length;
  const want = progress[id] === "gathering" ? "forms" : progress[id] === "denied" ? "appeals" : "";
  const person = want && AbilityFinderFreeHelp.forGuide(b, benefitProvince(b) || answers.province || null, HELP_ORGS).groups.some((g) => g.key === want);
  const pay = progress[id] === "approved" && AbilityFinderTopicIndex.PAYMENT_KEYS[id];
  const guide = `/guides/${guideSlug(b)}`;
  const rows = [appsGuideLink(b, item.step.key)];
  if (help) rows.push(appsAction(b, { href: guide, title: AbilityFinderTopicIndex.DOC_HELP_TITLE[LANG === "fr" ? "fr" : "en"], attrs: `data-apps-help="${id}"` }));
  if (person) rows.push(appsAction(b, { href: guide, title: t(`fh.apps.${want}`), attrs: `data-apps-free="${want}" data-apps-id="${id}"`, icon: "person" }));
  if (pay) rows.push(appsAction(b, { href: `/guides/payments#topic-${pay}`, title: t("payments.link"), attrs: `data-apps-topic="payments" data-topic-section="${pay}"`, icon: "money" }));
  if (official) rows.push(appsAction(b, { href: reqEscape(appsOfficial(b)), title: t("apps.official"), attrs: 'target="_blank" rel="noopener noreferrer" data-ext' }));
  return `<div class="apps-links">${AbilityFinderTopicIndex.ui.actions(rows)}${item.phoneText ? `<p class="apps-call">${appsPhone(item)}</p>` : ""}</div>`;
}

function appsNextCard(cases) {
  const item = cases.find((c) => c.step.urgency !== "none");
  return `<section class="apps-next" aria-labelledby="apps-next-h">
    <h2 id="apps-next-h">${t("apps.nextTitle")}</h2>
    ${item ? `<p class="apps-next-name" lang="${recLang(item.b)}">${reqEscape(item.b.name)}</p>
    <p class="apps-next-step">${appsStepText(item)}</p>${appsStepDetail(item)}
    ${item.step.key === "addDate" ? `<button class="btn btn-primary" type="button" data-apps-date="${item.id}">${t("apps.addDate")}</button>` : ""}
    ${appsLinks(item)}` : `<p class="apps-next-step">${t("apps.nothing")}</p>`}
  </section>`;
}

function appsHistory(id) {
  const log = progressLog[id] || [];
  const rows = log.map((e) => `<li><span>${stageLabel(e.stage)}</span> <span>${reqEscape(appsDay(e.date))}</span></li>`);
  // Older saves know the stage but not when it was chosen. Never guess.
  if (!log.some((e) => e.stage === progress[id])) rows.push(`<li><span>${stageLabel(progress[id])}</span> <span>${t("apps.noDate")}</span></li>`);
  return `<details class="apps-history"><summary>${t("apps.history")}</summary><ol>${rows.join("")}</ol></details>`;
}

function appsCardBody(item) {
  return `<p class="apps-label">${t("apps.nextStep")}</p><p class="apps-step-text">${appsStepText(item)}</p>${appsStepDetail(item)}${appsLinks(item)}`;
}
function appsCard(item) {
  const { b, id } = item;
  const sent = progressDates[id] ? ` · ${t("track.submittedOn")} ${reqEscape(appsDay(progressDates[id]))}` : "";
  return `<article class="apps-card" data-app="${id}">
    <h3 lang="${recLang(b)}">${reqEscape(b.name)}</h3>
    <p class="apps-print-stage">${stageLabel(progress[id])}${sent}</p>
    <div class="apps-control">${statusControl(b)}</div>
    ${statusBadge(b)}
    <div class="apps-step">${appsCardBody(item)}</div>
    ${appsRenewal(item)}
    ${appsHistory(id)}
  </article>`;
}

/* Renewal: the person types the date printed on their own letter or permit. */
const renewalMonth = (ym) => new Date(Number(ym.slice(0, 4)), Number(ym.slice(5, 7)) - 1, 1)
  .toLocaleDateString(LANG === "fr" ? "fr-CA" : "en-CA", { year: "numeric", month: "long" });
const renewalShown = (rule, renewal) => appsDay(rule.kind === "own-year" ? renewal.date.slice(0, 4) : renewal.date);
function renewalStatus({ rule, renewal }) {
  if (renewal.state === "none") return "";
  if (renewal.state === "ask") return t("renew.status.ask");
  if (renewal.state === "noEnd") return t("renew.status.noEnd");
  if (renewal.state === "passed") return t("apps.step.renewPassed");
  return t(`renew.status.${rule.kind === "yearly" ? "yearly" : rule.kind === "own-year" ? "year" : "date"}`)
    .replace("{date}", renewalShown(rule, renewal)).replace("{remind}", appsDay(renewal.remindOn));
}
// Steps, the published notice and the source: the same lines a guide shows.
function renewalFacts(b, rule) {
  const A = recAttr(b);
  return `<ul class="renew-steps">${rule.steps.map((line) => `<li${A}>${reqEscape(line)}</li>`).join("")}</ul>
    ${rule.official ? `<p class="renew-official"${A}>${reqEscape(rule.official)}</p>` : ""}
    <p class="renew-source"><a class="apps-link" href="${reqEscape(rule.source)}" target="_blank" rel="noopener noreferrer" data-ext>${t("renew.source")} ${icon("external")}<span class="sr-only">: ${reqEscape(b.name)}</span></a>
    <span>${reqEscape(t("renew.checked").replace("{month}", renewalMonth(rule.verified)))}</span></p>`;
}
function appsRenewal(item) {
  const { b, id, rule } = item;
  if (!rule) return "";
  const saved = renewals[id] || {};
  const maxDate = AbilityFinderState.renewalLimit();
  const year = maxDate.slice(0, 4);
  const label = rule.ask ? `<span lang="${recLang(b)}">${reqEscape(rule.ask)}</span>` : "";
  const field = rule.kind === "own-date"
    ? `<label class="renew-field">${label}<input type="date" data-renew-date value="${saved.date || ""}" min="2000-01-01" max="${maxDate}"></label>`
    : rule.kind === "own-year"
      ? `<label class="renew-field">${label}<input type="number" inputmode="numeric" data-renew-year${exampleAttr("renew.exampleYear")} min="2000" max="${year}" step="1" value="${saved.year || ""}"${saved.noEnd ? " disabled" : ""}></label>
         <label class="renew-check"><input type="checkbox" data-renew-noend${saved.noEnd ? " checked" : ""}><span>${t("renew.noEnd")}</span></label>`
      : rule.kind === "yearly" ? `<p class="renew-yearly">${label}</p>` : "";
  const remind = rule.kind === "none" ? "" : `<label class="renew-field"><span>${t("renew.remind")}</span><select data-renew-remind>${
    AbilityFinderApplications.REMIND_MONTHS.map((n) => `<option value="${n}"${(saved.remind || 3) === n ? " selected" : ""}>${t(`renew.months.${n}`)}</option>`).join("")}</select></label>`;
  return `<section class="apps-renewal" data-renewal="${id}" aria-labelledby="renew-${id}">
    <h4 id="renew-${id}">${t("renew.title")}<span class="sr-only">: ${reqEscape(b.name)}</span></h4>
    ${field}${remind}
    ${rule.kind === "none" ? "" : `<p class="renew-status">${reqEscape(renewalStatus(item))}</p><p class="renew-hint">${t("renew.hint")}</p>`}
    ${renewalFacts(b, rule)}
  </section>`;
}
function appsUpcoming(cases) {
  const rows = cases.filter((c) => c.renewal && c.renewal.date)
    .sort((a, b) => a.renewal.date.localeCompare(b.renewal.date));
  if (!rows.length) return "";
  return `<section class="apps-section" aria-labelledby="apps-renewals"><h2 id="apps-renewals">${t("renew.upcoming")}</h2><ul class="apps-list renew-list">${rows.map(({ b, rule, renewal }) => {
    const note = renewal.state === "passed" ? t("renew.passed") : rule.kind === "yearly" ? t("renew.yearlyNote") : "";
    return `<li><span lang="${recLang(b)}">${reqEscape(b.name)}</span> <b>${reqEscape(renewalShown(rule, renewal))}</b>${note ? ` <span class="renew-note">${note}</span>` : ""}</li>`;
  }).join("")}</ul></section>`;
}
/* Saved on change, without re-rendering a field the person may still be typing in.
   Returns false while a value is half-typed or out of range. */
function saveRenewal(box) {
  const id = box.dataset.renewal;
  const rule = BENEFIT_RENEWALS[id];
  const remind = Number(box.querySelector("[data-renew-remind]").value);
  const invalid = input => {
    const message = t("renew.invalid").replace("{min}", input.min).replace("{max}", input.max);
    box.querySelector(".renew-status").textContent = message;
    appsAnnounce(message);
    input.setAttribute("aria-invalid", "true");
    return false;
  };
  box.querySelector("[aria-invalid]")?.removeAttribute("aria-invalid");
  let entry = { remind };
  if (rule.kind === "own-date") {
    const input = box.querySelector("[data-renew-date]");
    if (!input.validity.valid) return invalid(input);
    const value = input.value;
    if (!value) entry = null;
    else entry.date = value;
  } else if (rule.kind === "own-year") {
    const input = box.querySelector("[data-renew-year]");
    const noEnd = box.querySelector("[data-renew-noend]").checked;
    input.disabled = noEnd;
    if (noEnd) { input.value = ""; entry.noEnd = true; }
    else if (!input.validity.valid) return invalid(input);
    else if (!input.value) entry = null;
    else {
      const year = Number(input.value);
      entry.year = year;
    }
  }
  if (entry) renewals[id] = entry; else delete renewals[id];
  notifyStateChange("progress-change");
  return true;
}

// Kept outside the app state snapshot, including when storage is unavailable.
const letterStorageKey = "af-letter-draft";
let letterDraft = null;
function getLetterDraft() {
  if (!letterDraft) {
    let raw;
    try { raw = JSON.parse(sessionStorage.getItem(letterStorageKey)); } catch { /* memory only */ }
    letterDraft = AbilityFinderLetter.readDraft(raw);
  }
  return letterDraft;
}
function hasLetterDraft() {
  if (letterDraft) return Object.values(letterDraft.fields).some(Boolean);
  try { return !!sessionStorage.getItem(letterStorageKey); } catch { return false; }
}
const hasAskWhyForm = () => hasDtcSheet() || (typeof AbilityFinderReasons !== "undefined" && AbilityFinderReasons.hasForm());
function clearAskWhyForm() {
  if (typeof AbilityFinderReasons !== "undefined") AbilityFinderReasons.clearForm();
  return clearDtcSheet();
}
function clearLetterDraft() {
  letterDraft = null;
  try { sessionStorage.removeItem(letterStorageKey); return true; } catch { return false; }
}
function exampleAttr(key) {
  return ` placeholder="${reqEscape(t(key))}"`;
}
function renderLetter() {
  const route = AbilityFinderAppeals.byId[detailId];
  const { first, key, kind } = route;
  const cfg = AbilityFinderLetter.options(route, LANG);
  const benefit = BENEFITS.find(b => b.id === detailId);
  const province = benefitProvince(benefit) || answers.province || "";
  const hasHelp = AbilityFinderFreeHelp.forGuide(benefit, province || null, HELP_ORGS).groups.some(g => g.key === "appeals");
  const helpUrl = hasHelp ? `/guides/${guideSlug(benefit)}` : `/?view=help&amp;in=${province}`;
  const label = k => t(`letter.${k}`);
  const program = id => reqEscape(AbilityFinderLetter.programName(id, listingName(id), LANG));
  const sourceLang = route.region === "QC" ? "fr" : "en";
  const field = (k, type = "text", autocomplete = "off", optional = false, hint = "") => {
    const title = k === "number" ? cfg.number : label(k === "other" ? "describe" : k);
    const attrs = `id="letter-${k}" data-field="${k}" autocomplete="${autocomplete}" maxlength="5000"${hint ? ` aria-describedby="hint-${k}"` : ""}`;
    const example = type === "date" ? "" : exampleAttr(`letter.example.${k === "number" && ["odsp", "ow"].includes(key) ? "member" : k}`);
    return `<label for="letter-${k}">${title}${optional ? ` ${label("optional")}` : ""}</label>
      ${hint ? `<p id="hint-${k}"${k === "delay" ? ` lang="${sourceLang}"` : ""}>${reqEscape(hint)}</p>` : ""}
      ${type === "area" ? `<textarea ${attrs}${example} rows="4"></textarea>` : `<input ${attrs}${example} type="${type}">`}`;
  };
  const radio = (k, choices) => `<fieldset><legend>${label(k)}</legend>${choices.map(choice =>
    `<label><input type="radio" name="letter-${k}" data-field="${k}" value="${choice}">${label(k === "self" && choice === "no" ? "someone" : choice)}</label>`).join("")}</fieldset>`;
  const button = k => `<button type="button" class="tool-btn" id="letter-${k}">${label(k)}</button>`;
  const kit = AbilityFinderTopicIndex.ui;
  const rows = [];
  if (AbilityFinderAppeals.tribunalKeys.includes(key)) rows.push(kit.action({ href: `/?view=tribunal&amp;for=${detailId}`, title: t("tribunal.fromLetter"), icon: "scale", attrs: `data-tribunal="${detailId}"` }));
  rows.push(kit.action({ href: `/guides/appeals#topic-${key}`, title: t(first ? "appeals.steps" : "appeals.general"), attrs: 'id="letter-steps"' }));
  return `<div class="apps letter" id="letterRoot">
    <div class="apps-head"><h1 tabindex="-1">${label(kind)}: ${program(detailId)}</h1><p>${label("privacy")}</p></div>
    ${route.ids.length > 1 ? `<label for="letter-program">${label("program")}</label><select id="letter-program">${route.ids.map(id => `<option value="${id}"${id === detailId ? " selected" : ""}>${program(id)}</option>`).join("")}</select>` : ""}
    <section class="apps-next"><h2>${label("before")}</h2>
      ${first ? `<p lang="${sourceLang}">${reqEscape(first.what)}</p>${appsDue(first.deadline, sourceLang)}` : ""}
      ${cfg.form ? `<p>${label("form")} ${reqEscape(cfg.form)}</p>` : ""}
      ${kind === "ask" ? `<p>${label("warning")}</p>` : ""}
      ${key === "aadl" ? `<p>${label("aadl")}</p>` : ""}
      ${kit.actions(rows)}
    </section>
    <div class="letter-workspace">
    <div class="letter-fields">
    <section><h2>${label("about")}</h2>
      ${radio("self", ["yes", "no"])}
      <div id="letter-proxy" hidden>${field("person")}${field("relationship", "text", "off", false, label("permission"))}</div>
      ${field("name", "text", "name")}${field("address", "area", "street-address")}${field("phone", "tel", "tel")}${field("email", "email", "email")}
      ${cfg.needs.includes("dob") ? field("dob", "date", "bday") : ""}
      ${cfg.hand ? `<p>${label(key === "devices" ? "health" : key === "dtc" ? "sin" : "client")}</p>` : ""}
      ${field("number", "text", "off", true)}${cfg.needs.includes("caseworker") ? field("caseworker", "text", "off", true) : ""}
    </section>
    <section><h2>${label("decisionTitle")}</h2>
      ${field("decision", "date")}${field("received", "date")}${cfg.needs.includes("toldDate") ? field("toldDate", "date") : ""}
      ${radio("event", ["refused", "stopped", "cut", "repay", "other"])}<div id="letter-detail" hidden>${field("other")}</div>
      ${cfg.needs.includes("taxYears") ? field("taxYears", "text", "off", true) : ""}
    </section>
    <section><h2>${label("why")}</h2><p>${label("truth")}</p>
      ${field("reasons", "area", "off", false, label("reasonHint"))}${field("daily", "area", "off", true, label("dailyHint"))}${field("files", "area", "off", true)}
    </section>
    <section><h2>${label("time")}</h2>${radio("late", ["no", "yes", "unsure"])}
      ${cfg.noLate ? `<p lang="${sourceLang}">${reqEscape(route.late)}</p>` : `<div id="letter-lateInfo" hidden>${field("delay", "area", "off", false, route.late)}</div>`}
    </section>
    ${radio("lang", ["en", "fr"])}
    </div>
    <div class="letter-preview" role="region" aria-labelledby="letter-preview-title" tabindex="0">
    <h2 id="letter-preview-title">${label("preview")}</h2><div id="letter-preview"></div>
    <div id="letter-missing"></div>
    <div class="apps-actions">${["copy", "print", "download", "clear"].map(button).join("")}</div>
    <div id="letter-confirm" hidden><p>${label("confirm")}</p>${button("yes")} ${button("cancel")}</div>
    <p role="status" id="letter-status"></p>
    </div>
    </div>
    <section><h2>${label("send")}</h2>
      <div lang="${sourceLang}">${first ? `<p>${reqEscape(first.how)}</p>` : AbilityFinderAppeals.stepsHtml(route)}
      ${kit.more({ title: sourceLang === "fr" ? "Formulaires, pages et téléphones" : "Forms, pages and phone numbers", body: kit.actions(route.links.map(link => kit.action({ href: reqEscape(link.url), title: reqEscape(link.label), icon: link.url.startsWith("tel:") ? "phone" : "list", attrs: 'rel="noopener noreferrer" target="_blank"' }))) })}</div>
      <p>${label("keep")}</p><p>${label("help")}</p>
      ${kit.actions([kit.action({ href: helpUrl, title: t("fh.apps.appeals"), icon: "person", attrs: `id="letter-help"${hasHelp ? "" : ` data-province="${province}"`}` })])}
    </section>
  </div>`;
}
function wireLetter() {
  const id = detailId;
  const route = AbilityFinderAppeals.byId[id];
  const L = AbilityFinderLetter;
  const draft = getLetterDraft();
  const fields = L.values(route, draft, id);
  const root = document.getElementById("letterRoot");
  const el = key => root.querySelector(`#letter-${key}`);
  const label = key => t(`letter.${key}`);
  const status = key => { el("status").textContent = key ? label(key) : ""; };
  const preview = el("preview");
  const refresh = () => {
    el("proxy").hidden = fields.self !== "no";
    el("detail").hidden = fields.event !== "other";
    if (el("lateInfo")) el("lateInfo").hidden = !["yes", "unsure"].includes(fields.late);
    preview.lang = L.language(route, LANG, draft);
    const { text, missing } = L.build(id, listingName(id), fields, preview.lang, isoToday());
    preview.textContent = text;
    el("missing").innerHTML = missing.length ? `<h3>${label("missing")}</h3><ul role="list">${missing.map(k =>
      `<li><button class="tool-btn" type="button" data-missing="${k}">${label(k === "address" && id !== "dtc" ? "contact" : k === "other" ? "describe" : k)}</button></li>`).join("")}</ul>` : `<p>${label("check")}</p>`;
  };
  for (const input of root.querySelectorAll("[data-field]")) {
    const key = input.dataset.field;
    const value = key === "lang" ? L.language(route, LANG, draft) : fields[key];
    if (input.type === "radio") input.checked = value === input.value;
    else input.value = value;
    input.addEventListener("input", () => {
      if (key === "lang") draft.lang = input.value;
      else draft.fields[L.fieldKey(route, key, id)] = fields[key] = input.value.slice(0, 5000);
      try { sessionStorage.setItem(letterStorageKey, JSON.stringify(draft)); } catch { /* memory only */ }
      status();
      refresh();
    });
  }
  refresh();
  el("missing").addEventListener("click", event => {
    const key = event.target.dataset.missing;
    // "What happened" is a set of choices, so its first one takes the focus.
    if (key) (el(key) || root.querySelector(`[data-field="${key}"]`)).focus();
  });
  el("program")?.addEventListener("change", event => {
    setState("letter", { detailId: event.target.value });
    document.getElementById("letter-program")?.focus();
  });
  el("steps").addEventListener("click", event => { event.preventDefault(); navigateTopic("appeals", null, route.key); });
  el("help").addEventListener("click", event => {
    event.preventDefault();
    if (el("help").hasAttribute("data-province")) openFreeHelpPage(el("help").dataset.province);
    else setState("detail", { detailId: id, section: "appeals" });
  });
  el("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(preview.textContent); status("copied"); }
    catch { status("failed"); }
  });
  el("print").addEventListener("click", () => window.print());
  el("download").addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["﻿", preview.textContent], { type: "text/plain;charset=utf-8" }));
    link.download = `letter-${id}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status("saved");
  });
  el("clear").addEventListener("click", () => { el("confirm").hidden = false; el("cancel").focus(); });
  el("cancel").addEventListener("click", () => { el("confirm").hidden = true; el("clear").focus(); });
  el("yes").addEventListener("click", () => {
    const erased = clearLetterDraft();
    render();
    document.querySelector("#letterRoot h1").focus();
    document.getElementById("letter-status").textContent = label(erased ? "cleared" : "clearFailed");
  });
}

// Tribunal papers share the letter's tab-only draft and its Clear.
function tribunalDoc(id) {
  const docs = AbilityFinderTribunal.docsFor(id);
  const saved = getLetterDraft().fields[AbilityFinderTribunal.fieldKey(id, "doc")];
  return docs.includes(saved) ? saved : docs[0];
}
function renderTribunal() {
  const T = AbilityFinderTribunal;
  const id = detailId;
  const route = AbilityFinderAppeals.byId[id];
  const doc = tribunalDoc(id);
  const draft = getLetterDraft();
  const fields = T.values(id, doc, draft);
  const benefit = BENEFITS.find(b => b.id === id);
  const province = benefitProvince(benefit) || answers.province || "";
  const hasHelp = AbilityFinderFreeHelp.forGuide(benefit, province || null, HELP_ORGS).groups.some(g => g.key === "appeals");
  const helpUrl = hasHelp ? `/guides/${guideSlug(benefit)}` : `/?view=help&amp;in=${province}`;
  const label = k => t(`tribunal.${k}`);
  const shared = k => t(`letter.${k}`);
  const program = x => reqEscape(AbilityFinderLetter.programName(x, listingName(x), LANG));
  const sourceLang = route.region === "QC" ? "fr" : "en";
  const note = T.notes(id, doc, LANG);
  const list = lines => `<ul>${lines.map(n => `<li>${reqEscape(n)}</li>`).join("")}</ul>`;
  const kit = AbilityFinderTopicIndex.ui;
  const select = (name, title, options, chosen) => `<div class="renew-field"><label for="trib-${name}">${title}</label><select id="trib-${name}">${options.map(([value, text]) => `<option value="${value}"${value === chosen ? " selected" : ""}>${text}</option>`).join("")}</select></div>`;
  const attrs = k => `id="trib-${k}" data-field="${k}"`;
  const areas = ["address", "decided", "facts", "r1", "r2", "r3", "r4", "r5", "daily", "asking", "sending", "docs", "notesDocs", "shows", "delay", "stopped", "grounds", "why", "dates", "told", "repContact", "repCan", "badDay", "missed", "questions"];
  const types = { decision: "date", received: "date", helpFrom: "date", hearing: "date", phone: "tel", email: "email" };
  const complete = { name: "name", address: "street-address", phone: "tel", email: "email" };
  const sharedFields = ["self", "person", "relationship", "name", "address", "phone", "email"];
  const title = k => /^r\d$/.test(k) ? `${label("r")} ${k[1]}` : sharedFields.includes(k) ? shared(k)
    : k === "decision" && route.key === "dtc" ? label("dtcDecision") : label(k);
  const radio = (k, choices, text) => `<fieldset><legend>${title(k)}</legend>${choices.map(choice =>
    `<label><input type="radio" name="trib-${k}" data-field="${k}" value="${choice}">${text(choice)}</label>`).join("")}</fieldset>`;
  const shown = Math.max(1, ...[1, 2, 3, 4, 5].filter(n => fields[`r${n}`]));
  const field = k => {
    if (k === "self") return radio(k, ["yes", "no"], c => shared(c === "no" ? "someone" : c));
    if (k === "agree") return radio(k, ["yes", "no", "none", "unasked"], c => label(`agree.${c}`));
    if (["confirmLimit", "informal", "copySent", "moveCopySent"].includes(k) || T.supports.includes(k)) {
      const text = k === "interpreter" && T.configs[route.key].ownInterpreter ? "ownInterpreter" : k;
      return `<div><label class="renew-check"><input type="checkbox" ${attrs(k)}>${label(text)}</label></div>`;
    }
    const owner = Object.keys(T.details).find(s => T.details[s] === k);
    const optional = ["relationship", "email", "file", "shows", "helpFrom", "stopped", "daily", "sending"].includes(k) ? ` ${shared("optional")}` : "";
    const hint = k === "r1" && id === "cpp-disability" && doc === "reasons" ? label("cppHint") : "";
    const example = types[k] === "date" ? "" : exampleAttr(`${sharedFields.includes(k) ? "letter" : "tribunal"}.example.${k}`);
    const control = areas.includes(k) ? `<textarea ${attrs(k)}${example} rows="3" maxlength="5000"${hint ? ` aria-describedby="trib-hint-${k}"` : ""}></textarea>`
      : `<input ${attrs(k)}${example} type="${types[k] || "text"}" maxlength="5000" autocomplete="${complete[k] || "off"}">`;
    const wrap = owner ? ` data-detail="${owner}" hidden` : k === "person" || k === "relationship" ? ` data-proxy hidden` : /^r\d$/.test(k) && +k[1] > shown ? " hidden" : "";
    return `<div${wrap}><label for="trib-${k}">${title(k)}${optional}</label>${hint ? `<p id="trib-hint-${k}">${hint}</p>` : ""}${control}</div>`;
  };
  const names = T.fieldsFor(id, doc);
  const form = names.map(k => (k === "interpreter" ? `<p>${label("hint")}</p><h3>${label("access")}</h3>` : "") + field(k) + (k === "r5" ? `<button type="button" class="tool-btn" id="trib-add"${shown === 5 ? " hidden" : ""}>${label("add")}</button>` : "")).join("");
  const button = k => `<button type="button" class="tool-btn" id="trib-${k}">${shared(k)}</button>`;
  const to = T.where(id, doc, LANG);
  const formName = T.formName(id, doc, LANG);
  return `<div class="apps letter" id="tribunalRoot">
    <div class="apps-head"><h1 tabindex="-1">${label("title")}: ${program(id)}</h1><p>${shared("privacy")}</p></div>
    ${route.ids.length > 1 ? select("program", shared("program"), route.ids.map(x => [x, program(x)]), id) : ""}
    ${select("doc", label("what"), T.docsFor(id).map(d => [d, T.docName(d, LANG)]), doc)}
    <section class="apps-next"><h2>${label("know")}</h2>
      ${note.first ? `<p><strong>${reqEscape(note.first)}</strong></p>` : ""}
      ${note.deadline ? appsDue(note.deadline, sourceLang) : ""}
      ${note.lines.length ? list(note.lines) : ""}
      ${note.refused.length ? `<p>${label("not")}</p><ul>${note.refused.map(r => `<li>${reqEscape(r.name)}. ${reqEscape(r.why)}</li>`).join("")}</ul>` : ""}
      ${kit.more({ title: label("sources"), body: `${note.more.length ? list(note.more) : ""}${kit.actions(T.sources(id).map(s => kit.action({ href: reqEscape(s.url), title: reqEscape(s.label), attrs: 'rel="noopener noreferrer" target="_blank"' })))}` })}
      ${kit.actions([kit.action({ href: `/guides/appeals#topic-${route.key}`, title: t("appeals.steps"), attrs: 'id="trib-steps"' })])}
    </section>
    <div class="letter-workspace">
    <div class="letter-fields">
    <section><h2>${label("fill")}</h2>${form}</section>
    <fieldset><legend>${shared("lang")}</legend>${["en", "fr"].map(c => `<label><input type="radio" name="trib-lang" data-field="lang" value="${c}">${shared(c)}</label>`).join("")}</fieldset>
    ${names.includes("copySent") || names.includes("moveCopySent") ? `<p id="trib-reminder">${label("copyReminder")}</p>` : ""}
    </div>
    <div class="letter-preview" role="region" aria-labelledby="trib-preview-title" tabindex="0">
    <h2 id="trib-preview-title">${label("preview")}</h2><div id="trib-preview"></div>
    <div id="trib-missing"></div>
    <div class="apps-actions">${["copy", "print", "download", "clear"].map(button).join("")}</div>
    <div id="trib-confirm" hidden><p>${shared("confirm")}</p>${button("yes")} ${button("cancel")}</div>
    <p role="status" id="trib-status"></p>
    </div>
    </div>
    <section>${to ? `<h2>${shared("send")}</h2>${formName ? `<p>${label("form")} ${reqEscape(formName)}</p>` : ""}<p>${reqEscape(to)}</p><p>${label("keep")}</p>` : ""}
      <p>${shared("help")}</p>
      ${kit.actions([kit.action({ href: helpUrl, title: t("fh.apps.appeals"), icon: "person", attrs: `id="trib-help"${hasHelp ? "" : ` data-province="${province}"`}` })])}
    </section>
  </div>`;
}
function wireTribunal() {
  const T = AbilityFinderTribunal;
  const id = detailId;
  const route = AbilityFinderAppeals.byId[id];
  const doc = tribunalDoc(id);
  const draft = getLetterDraft();
  const fields = T.values(id, doc, draft);
  const root = document.getElementById("tribunalRoot");
  const el = key => root.querySelector(`#trib-${key}`);
  const status = key => { el("status").textContent = key ? t(`letter.${key}`) : ""; };
  const preview = el("preview");
  const save = () => { try { sessionStorage.setItem(letterStorageKey, JSON.stringify(draft)); } catch { /* memory only */ } };
  const labelFor = k => root.querySelector(`[data-field="${k}"]`)?.closest("div, fieldset")?.querySelector("label, legend")?.textContent;
  const refresh = () => {
    for (const box of root.querySelectorAll("[data-proxy]")) box.hidden = fields.self !== "no";
    for (const box of root.querySelectorAll("[data-detail]")) box.hidden = !fields[box.dataset.detail];
    if (el("reminder")) el("reminder").hidden = doc === "move"
      ? fields.moveCopySent === "1" && !!fields.moveCopyTo.trim()
      : fields.copySent === "1" && !!fields.copyTo.trim();
    preview.lang = AbilityFinderLetter.language(route, LANG, draft);
    const { text, missing } = T.build(id, doc, listingName(id), fields, preview.lang, isoToday());
    preview.textContent = text;
    el("missing").innerHTML = missing.length ? `<h3>${t("letter.missing")}</h3><ul role="list">${missing.map(k =>
      `<li><button class="tool-btn" type="button" data-missing="${k}">${reqEscape(k === "interpreter" ? t("tribunal.access") : k === "address" && route.key !== "dtc" ? t("letter.contact") : labelFor(k) || k)}</button></li>`).join("")}</ul>` : `<p>${t("letter.check")}</p>`;
  };
  for (const input of root.querySelectorAll("[data-field]")) {
    const key = input.dataset.field;
    const value = key === "lang" ? AbilityFinderLetter.language(route, LANG, draft) : fields[key];
    if (input.type === "radio") input.checked = value === input.value;
    else if (input.type === "checkbox") input.checked = !!value;
    else input.value = value;
    input.addEventListener("input", () => {
      const typed = input.type === "checkbox" ? (input.checked ? "1" : "") : input.value.slice(0, 5000);
      if (key === "lang") draft.lang = typed;
      else {
        draft.fields[T.fieldKey(id, key, doc)] = fields[key] = typed;
        // Any edit to a paper means the copy already sent is no longer the same paper.
        const sent = { evidence: "copySent", move: "moveCopySent" }[doc];
        if (sent && key !== sent && el(sent)) {
          el(sent).checked = false;
          draft.fields[T.fieldKey(id, sent)] = fields[sent] = "";
        }
      }
      save();
      status();
      refresh();
    });
  }
  refresh();
  el("missing").addEventListener("click", event => {
    const key = event.target.closest("[data-missing]")?.dataset.missing;
    if (key) (el(key) || root.querySelector(`[data-field="${key}"]`)).focus();
  });
  el("add")?.addEventListener("click", () => {
    const next = [2, 3, 4, 5].map(n => el(`r${n}`).parentElement).find(box => box.hidden);
    if (next) { next.hidden = false; next.querySelector("textarea").focus(); }
    el("add").hidden = !el("r5").parentElement.hidden;
  });
  el("doc").addEventListener("change", event => {
    draft.fields[T.fieldKey(id, "doc")] = event.target.value;
    save();
    render();
    document.getElementById("trib-doc").focus();
  });
  el("program")?.addEventListener("change", event => {
    setState("tribunal", { detailId: event.target.value });
    document.getElementById("trib-program")?.focus();
  });
  el("steps").addEventListener("click", event => { event.preventDefault(); navigateTopic("appeals", null, route.key); });
  el("help").addEventListener("click", event => {
    event.preventDefault();
    if (el("help").hasAttribute("data-province")) openFreeHelpPage(el("help").dataset.province);
    else setState("detail", { detailId: id, section: "appeals" });
  });
  el("copy").addEventListener("click", async () => {
    try { await navigator.clipboard.writeText(preview.textContent); status("copied"); }
    catch { status("failed"); }
  });
  el("print").addEventListener("click", () => window.print());
  el("download").addEventListener("click", () => {
    const link = document.createElement("a");
    link.href = URL.createObjectURL(new Blob(["\ufeff", preview.textContent], { type: "text/plain;charset=utf-8" }));
    link.download = `${doc}-${id}.txt`;
    link.click();
    setTimeout(() => URL.revokeObjectURL(link.href), 1000);
    status("saved");
  });
  el("clear").addEventListener("click", () => { el("confirm").hidden = false; el("cancel").focus(); });
  el("cancel").addEventListener("click", () => { el("confirm").hidden = true; el("clear").focus(); });
  el("yes").addEventListener("click", () => {
    clearLetterDraft();
    render();
    document.querySelector("#tribunalRoot h1").focus();
    document.getElementById("trib-status").textContent = t("letter.cleared");
  });
}

/* File inputs and the pending preview belong to this render only. No form
   action, field names, history entries or state changes while previewing. */
function renderBackup() {
  const saved = persistentState();
  const info = AbilityFinderBackup.summary(saved, saved);
  const hasData = info.programs || info.answers || saved.topicTicks?.length || LANG !== "en" ||
    saved.ui.theme !== "dark" || Object.entries(a11y).some(([key, value]) => key === "fontScale" ? value !== 1 : value);
  const b = key => t(`backup.${key}`);
  const button = (id, key, primary = false) => `<button type="button" class="btn ${primary ? "btn-primary" : "btn-ghost"}" id="${id}">${b(key)}</button>`;
  const pass = (id, label, opening = false) => `<label for="${id}">${b(label)}</label>
    <input id="${id}" type="password" autocomplete="${opening ? "off" : "new-password"}" spellcheck="false" autocapitalize="none"
      aria-describedby="${opening ? "openError" : "passHint saveError"}">`;
  return `<div class="apps transfer" id="backupRoot">
    <div class="apps-head"><h1>${b("title")}</h1></div>
    <section aria-labelledby="saveTitle">
      <h2 id="saveTitle" tabindex="-1">${b("save")}</h2>
      ${hasData ? `<h3>${b("holds")}</h3><p>${b("contents")}</p>
        <label class="protect"><input type="checkbox" id="protect" checked> ${b("protect")}</label>
        ${globalThis.crypto?.subtle ? `<div id="keys">
          <p id="passHint">${b("hint")}</p>
          ${pass("newPass", "pass")}${pass("repeatPass", "repeat")}
          ${button("showPass", "show")}
          <p>${b("forget")}</p>
        </div>` : `<p>${b("unavailable")}</p>`}
        <p id="plainWarning" hidden>${b("warning")}</p>
        <p id="saveError" role="alert" tabindex="-1"></p>
        ${button("saveFile", "download", true)}
        <p id="saveStatus" role="status" tabindex="-1"></p>` : `<p>${b("empty")}</p>`}
    </section>
    <section aria-labelledby="openTitle">
      <h2 id="openTitle">${b("open")}</h2>
      <label for="backupFile">${b("choose")}</label>
      <input id="backupFile" type="file" accept=".json,application/json" autocomplete="off" aria-describedby="openError">
      <div hidden id="unlockFile">
        ${pass("openPass", "pass", true)}
        <div class="apps-actions">${button("showOpen", "show")}${button("unlock", "unlock", true)}</div>
      </div>
      <p id="openError" tabindex="-1" role="alert"></p>
      <div id="preview" hidden>
        <h3 tabindex="-1" id="previewTitle">${b("preview")}</h3>
        <ul id="counts"></ul>
        <p><strong>${b("replace")}</strong></p>
        <div class="apps-actions">
          ${hasData ? button("saveFirst", "first") : ""}
          ${button("replaceFile", "confirm", true)}${button("cancelFile", "cancel")}
        </div>
      </div>
    </section>
    <button type="button" class="tool-btn" data-info-nav="applications">${t("apps.open")}</button>
  </div>`;
}

function wireBackup() {
  const root = document.getElementById("backupRoot");
  if (!root) return;
  const api = AbilityFinderBackup;
  const el = id => root.querySelector(`#${id}`);
  const b = key => t(`backup.${key}`);
  function error(id, code, field) {
    el(id).textContent = b(code);
    if (field) field.setAttribute("aria-invalid", "true");
    (field || el(id)).focus();
  }
  function visibility(button, fields) {
    const show = visible => {
      fields.forEach(field => { field.type = visible ? "text" : "password"; });
      button.textContent = b(visible ? "hide" : "show");
    };
    button.onclick = () => show(fields[0].type === "password");
    return () => {
      show(false);
      fields.forEach(field => { field.value = ""; field.removeAttribute("aria-invalid"); });
    };
  }
  const protect = el("protect");
  if (protect) {
    const save = el("saveFile");
    const pass = el("newPass"), repeat = el("repeatPass");
    const clear = pass ? visibility(el("showPass"), [pass, repeat]) : () => {};
    protect.onchange = () => {
      clear();
      el("saveError").textContent = el("saveStatus").textContent = "";
      if (pass) el("keys").hidden = !protect.checked;
      el("plainWarning").hidden = protect.checked;
      save.disabled = protect.checked && !pass;
    };
    protect.onchange();
    save.onclick = async () => {
      el("saveStatus").textContent = el("saveError").textContent = "";
      if (protect.checked) {
        pass.removeAttribute("aria-invalid");
        repeat.removeAttribute("aria-invalid");
        if (Array.from(pass.value.normalize("NFC")).length < 10) return error("saveError", "short", pass);
        if (pass.value.normalize("NFC") !== repeat.value.normalize("NFC")) return error("saveError", "mismatch", repeat);
      }
      const made = isoToday();
      save.disabled = protect.disabled = true;
      try {
        const text = await api.seal(api.build(persistentState()), made, protect.checked ? pass.value : null);
        if (!root.isConnected) return;
        const link = document.createElement("a");
        link.download = `af-backup-${made}.json`;
        link.href = URL.createObjectURL(new Blob([text], { type: "application/json" }));
        link.click();
        const url = link.href;
        setTimeout(() => URL.revokeObjectURL(url), 60000);
        clear();
        el("saveStatus").textContent = b("saved").replace("{name}", link.download);
        el("saveStatus").focus();
      } catch (err) {
        error("saveError", err.code === "tooBig" ? "tooBig" : "failed");
      } finally { save.disabled = protect.disabled = false; }
    };
  }

  const picker = el("backupFile"), password = el("openPass");
  const clearOpen = visibility(el("showOpen"), [password]);
  let pending = null;
  let attempt = 0;
  function discard() {
    attempt++;
    pending = null;
    picker.value = "";
    clearOpen();
    el("unlockFile").hidden = el("preview").hidden = true;
    el("counts").replaceChildren();
    if (protect) { protect.checked = true; protect.onchange(); }
  }
  window.addEventListener("pagehide", discard);
  root.addEventListener("discard", () => {
    window.removeEventListener("pagehide", discard);
    discard();
  });
  async function preview() {
    const token = ++attempt;
    const current = () => token === attempt && root.isConnected;
    pending = null;
    el("preview").hidden = true;
    picker.removeAttribute("aria-invalid");
    password.removeAttribute("aria-invalid");
    el("openError").textContent = "";
    const file = picker.files[0];
    if (!file) return;
    if (file.size > api.MAX_BYTES) return error("openError", "tooBig", picker);
    el("unlock").disabled = true;
    try {
      const text = await file.text();
      if (!current()) return;
      const opened = await api.open(text, password.value);
      if (!current()) return;
      const { made } = opened;
      const restored = restoreSnapshot(opened.data);
      // Repeated choices, or "none" beside a real one, are put right here and said in the preview.
      const exclusive = Object.fromEntries(STEPS.filter((step) => step.type === "multi").map((step) => [step.key, [step.exclusive || []].flat()]));
      restored.answers = api.tidyAnswers(restored.answers, exclusive).answers;
      const tidy = api.tidyAnswers(opened.data.answers, exclusive);
      const data = { ...opened.data, answers: tidy.answers };
      // Match applyRestored and the write allowlist, not just the read allowlist.
      restored.answers.ageGroup = ageGroupForBand(restored.answers.ageBand);
      const saved = AbilityFinderState.buildPersistedState({ ...restored, validSelections: PERSISTENCE_SELECTIONS });
      const info = api.summary(api.build(saved), data, PERSISTENCE_SELECTIONS.benefitIds);
      const lines = [b("made").replace("{date}", appsDay(made)), b("programs").replace("{n}", info.programs),
        b(info.answers ? "answers" : "noAnswers"), b("dates").replace("{n}", info.dates)];
      if (tidy.changed) lines.push(b("tidied"));
      if (info.dropped > 0) lines.push(b("dropped").replace("{n}", info.dropped));
      if (info.losses.length) lines.push(b("partial"), ...info.losses.map(key => b(`loss.${key}`)));
      el("counts").replaceChildren(...lines.map(line => {
        const li = document.createElement("li");
        li.textContent = line;
        return li;
      }));
      clearOpen();
      pending = { restored, partial: info.losses.length > 0 };
      el("unlockFile").hidden = true;
      el("preview").hidden = false;
      el("previewTitle").focus();
    } catch (err) {
      if (!current()) return;
      if (err.code === "needsPassphrase" && el("unlockFile").hidden) {
        el("unlockFile").hidden = false;
        password.focus();
      } else {
        const code = typeof err.code === "string" ? err.code : "damaged";
        error("openError", code, ["wrongPassphrase", "needsPassphrase"].includes(code) ? password : picker);
      }
    } finally { if (current()) el("unlock").disabled = false; }
  }
  picker.onchange = () => { clearOpen(); el("unlockFile").hidden = true; void preview(); };
  el("unlock").onclick = preview;
  password.onkeydown = event => { if (event.key === "Enter") el("unlock").click(); };
  el("cancelFile").onclick = () => { picker.value = ""; picker.onchange(); picker.focus(); };
  el("saveFirst")?.addEventListener("click", () => { el("saveTitle").focus(); el("saveTitle").scrollIntoView({ block: "center" }); });
  el("replaceFile").onclick = async () => {
    if (!pending) return;
    const { restored: next, partial } = pending;
    const ids = Object.keys(next.progress);
    el("replaceFile").disabled = true;
    try {
      // A denied program also needs the appeal steps. Without them the page redraws later
      // and wipes out the message that says whether the file was saved.
      const denied = ids.some(id => next.progress[id] === "denied" && AbilityFinderTopicIndex.APPEAL_KEYS[id]);
      // A province that does not load is no reason to refuse the file: My applications says
      // which programs are missing and offers to try again.
      await Promise.all([settleExtraPacks(missingPacks(packsForIds(ids))), denied ? ensureAppeals() : null]);
    } catch {
      if (pending?.restored === next && root.isConnected) error("openError", "retry");
      return;
    } finally { el("replaceFile").disabled = false; }
    if (pending?.restored !== next || !root.isConnected || view !== "backup") return;
    pending = null;
    root.inert = true;
    let previous, saved;
    try {
      previous = restoreSnapshot(persistentState());
      picker.value = "";
      applyRestored(next);
      view = ids.length ? "applications" : "landing";
      resetAskConversation(true);
      saved = await saveState();
    } catch {
      try {
        if (previous) applyRestored(previous);
      } catch {
        // Even if the same UI hook fails on rollback, leave the file picker usable.
      }
      view = "backup";
      setInert(root, false);
      discard();
      error("openError", "applyError");
      return;
    } finally {
      setInert(root, false);
    }
    if (!saved && saveConflict) {
      // Another tab saved first. This file is not opened over it, here or there.
      applyRestored(previous);
      view = "backup";
      discard();
      error("openError", "conflict");
      return;
    }
    AbilityFinderDisplay.prefs.set("theme", next.theme);
    AbilityFinderDisplay.prefs.set("fontScale", a11y.fontScale);
    applyStaticI18n();
    applyA11y();
    document.getElementById("askConsent").hidden = false;
    document.getElementById("askBody").hidden = true;
    history.replaceState({ view, stepIndex, detailId, topicId }, "", window.location.pathname);
    render();
    const message = document.createElement("p");
    message.className = "backup-confirm";
    message.tabIndex = -1;
    message.textContent = b(!saved ? "unsaved" : partial ? "partialDone" : "done");
    document.getElementById("app").prepend(message);
    message.focus();
    appsAnnounce(message.textContent);
  };
}

/* A page left open past midnight. Next steps, waits and renewals count from today, so they
   are worked out again when the local date changes, or when the tab is shown again. */
let appsShownDay = null;   // the day the whole page was drawn
let appsPatchedDay = null; // the day its words were last updated around a control in use
let appsDayTimer = 0;
// Someone is on a control here, or a field holds a date that is not saved yet.
function appsFieldOpen() {
  const root = document.querySelector("#appsRoot, .phone-sheet"), at = document.activeElement;
  if (!root) return false;
  if (root.contains(at) && !at.matches("h1")) return true;
  return [...root.querySelectorAll("input")].some((input) => input.validity?.badInput || input.getAttribute("aria-invalid") === "true"
    || input.matches("[data-track-date]") && input.value !== (progressDates[input.dataset.trackDate] || ""));
}
function refreshAppsDay() {
  const today = isoToday();
  if (!["applications", "summary"].includes(view) || !appsShownDay || appsShownDay === today) return;
  const root = document.querySelector("#appsRoot, .phone-sheet");
  if (!root) return;
  if (!appsFieldOpen()) {
    const heading = root.contains(document.activeElement);
    const open = [...root.querySelectorAll(".apps-history[open]")].map((d) => d.closest("[data-app]").dataset.app);
    render();
    open.forEach((id) => document.querySelector(`#appsRoot [data-app="${id}"] .apps-history`)?.setAttribute("open", ""));
    if (heading) focusPageHeading();
    return;
  }
  if (view === "summary" || appsPatchedDay === today) return;
  // Change only words that hold no focus. The cards move to their new group later, once nobody is on them.
  const cases = applicationCases();
  let all = true;
  const fill = (el, change) => { if (!el) return; if (el.contains(document.activeElement)) all = false; else change(el); };
  fill(root.querySelector(".apps-next"), (el) => { el.outerHTML = appsNextCard(cases); });
  fill(root.querySelector("#appsUpcoming"), (el) => { el.innerHTML = appsUpcoming(cases); });
  root.querySelectorAll("[data-app]").forEach((card) => {
    const item = cases.find((c) => c.id === card.dataset.app);
    if (!item) return;
    fill(card.querySelector(".apps-step"), (el) => { el.innerHTML = appsCardBody(item); });
    const status = card.querySelector(".renew-status");
    if (status && !card.querySelector("[aria-invalid]")) status.textContent = renewalStatus(item);
    card.querySelector("[data-track-date]")?.setAttribute("max", today);
  });
  if (all) appsPatchedDay = today;
}
function watchAppsDay() {
  refreshAppsDay();
  clearTimeout(appsDayTimer);
  if (["applications", "summary"].includes(view)) appsDayTimer = setTimeout(watchAppsDay, 30000);
}

function renderPhoneSummary() {
  appsShownDay = isoToday();
  const cases = applicationCases();
  const programs = cases.map(item => {
    const { b, id, phoneText } = item;
    const url = reqEscape(appsOfficial(b));
    const page = `<a class="apps-link" href="${url}" aria-label="${t("summary.page")}: ${reqEscape(b.name)}">${t("summary.page")}</a><span class="summary-url">: ${url}</span>`;
    return `<article>
      <h2 lang="${recLang(b)}">${reqEscape(b.name)}</h2>
      <p>${stageLabel(progress[id])}</p>
      ${progressDates[id] ? `<p>${t("track.submittedOn")} ${appsDay(progressDates[id])}</p>` : ""}
      <p>${phoneText ? appsPhone(item) : `${t("summary.noPhone")} ${page}`}</p>
      <p><strong>${t("apps.nextStep")}:</strong> ${appsStepText(item)}</p>
    </article>`;
  }).join("");
  return `<div class="apps phone-sheet">
    <div class="apps-head"><h1>${t("summary.title")}</h1></div>
    <p>${t("summary.date").replace("{date}", appsDay(isoToday()))}</p>
    <p>${t("summary.privacy")}</p>
    <div class="apps-actions">
      ${cases.length ? `<button type="button" class="tool-btn" id="phonePrint">${icon("print")}${t("apps.print")}</button>
      <button type="button" class="tool-btn" id="phoneCopy" aria-describedby="copyStatus">${t("summary.copy")}</button>` : ""}
      <button type="button" class="tool-btn" data-info-nav="applications">${t("apps.back")}</button>
      <span role="status" id="copyStatus" tabindex="-1"></span>
    </div>
    ${missingPacksHtml()}
    ${programs || (missingPacks(packsForIds(Object.keys(progress))).length ? "" : `<p>${t("apps.empty")}</p>`)}
  </div>`;
}
function wirePhoneSummary() {
  watchAppsDay();
  // Left open overnight, the sheet still shows yesterday. Redraw it before it is used.
  const freshen = (id) => {
    if (!appsShownDay || appsShownDay === isoToday()) return;
    render();
    document.getElementById(id)?.focus();
  };
  document.getElementById("phonePrint")?.addEventListener("click", () => { freshen("phonePrint"); window.print(); });
  document.getElementById("phoneCopy")?.addEventListener("click", async () => {
    freshen("phoneCopy");
    const status = document.getElementById("copyStatus");
    const blocks = document.querySelectorAll(".phone-sheet h1, .phone-sheet > p, .phone-sheet article");
    const text = Array.from(blocks, block => block.matches("article")
      ? Array.from(block.children, line => line.textContent.trim()).join("\n") : block.textContent).join("\n\n");
    try {
      await navigator.clipboard.writeText(text);
      status.textContent = t("summary.copied");
    } catch {
      status.textContent = t("summary.failed");
      status.focus();
    }
  });
}

function renderApplications() {
  appsShownDay = isoToday();
  const cases = applicationCases();
  const tools = `<button class="tool-btn" type="button" data-info-nav="backup">${t("backup.link")}</button>
    <button class="tool-btn" type="button" data-info-nav="summary">${t("summary.title")}</button>`;
  const head = `<div class="apps-head"><h1>${t("apps.title")}</h1><p>${t("apps.privacy")}</p></div>`;
  if (!cases.length) {
    return `<div class="apps" id="appsRoot">${head}
      <section class="apps-empty">${missingPacksHtml() || `<p>${t("apps.empty")}</p>`}
        <div class="apps-actions">
          <button class="btn btn-primary js-start" type="button">${t("apps.start")}</button>
          <button class="btn btn-ghost js-browse" type="button">${t("apps.browse")}</button>
          ${tools}
        </div>
      </section>${appsSeasonLinks()}</div>`;
  }
  const group = (item) => ["approved", "denied"].includes(progress[item.id]) ? "decided"
    : ["submitted", "waiting"].includes(progress[item.id]) && item.step.urgency === "none" ? "waiting" : "needs";
  const sections = ["needs", "upcoming", "waiting", "decided"].map((key) => {
    if (key === "upcoming") return `<div id="appsUpcoming">${appsUpcoming(cases)}</div>`;
    const items = cases.filter((item) => group(item) === key);
    return items.length ? `<section class="apps-section" aria-labelledby="apps-${key}"><h2 id="apps-${key}">${t(`apps.group.${key}`)}</h2><div class="apps-list">${items.map(appsCard).join("")}</div></section>` : "";
  }).join("");
  return `<div class="apps${appsOnlyNext ? " only-next" : ""}" id="appsRoot">${head}
    ${missingPacksHtml()}
    ${appsNextCard(cases)}
    <div class="apps-actions">
      ${tools}
      <button class="tool-btn apps-only" type="button" aria-pressed="${appsOnlyNext}">${t("apps.onlyNext")}</button>
      ${appsOnlyNext ? "" : `<button class="tool-btn" type="button" id="appsPrint">${icon("print")}${t("apps.print")}</button>
      <button class="tool-btn" type="button" id="appsRemind">${icon("clock")}<span>${t("apps.calendar")}</span></button>`}
    </div>
    ${appsOnlyNext ? "" : sections}
    ${appsOnlyNext ? "" : appsSeasonLinks()}
  </div>`;
}

const appsAnnounce = (text) => {
  const live = document.getElementById("routeLive");
  if (live) live.textContent = text;
};
function appsAnnounceStep(id) {
  const item = applicationCases().find((c) => c.id === id);
  if (!item) return;
  const holder = document.createElement("span");
  holder.innerHTML = appsStepText(item);
  appsAnnounce(`${item.b.name}. ${t("apps.nextStep")}: ${holder.textContent}`);
}

let appsChange = 0;
function wireApplications() {
  const root = document.getElementById("appsRoot");
  if (!root) return;
  watchAppsDay();
  root.addEventListener("click", event => {
    const link = event.target.closest("[data-apps-topic]");
    if (!link || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    navigateTopic(link.dataset.appsTopic, "applications", link.dataset.topicSection);
  });
  root.addEventListener("change", (event) => {
    const select = event.target.closest("[data-track]");
    if (select) {
      const id = select.dataset.track;
      const name = browseCatalog().find((b) => b.id === id)?.name || "";
      setStage(id, select.value);
      const finish = () => {
        render();
        const again = document.querySelector(`#appsRoot [data-track="${id}"]`);
        if (again) { again.focus(); appsAnnounceStep(id); }
        else {
          const heading = document.querySelector("#appsRoot h1");
          if (heading) { heading.tabIndex = -1; heading.focus(); }
          appsAnnounce(t("apps.removed").replace("{name}", name));
        }
      };
      // The first "denied" downloads the appeal steps. Focus and the spoken step
      // wait for them, or the redraw would drop focus and read out the wrong step.
      const change = ++appsChange;
      if (needsAppealsForView()) {
        ensureAppeals().catch(() => {}).then(() => { if (change === appsChange && view === "applications") finish(); });
      } else finish();
      return;
    }
    const box = event.target.closest("[data-renewal]");
    if (box) {
      if (!saveRenewal(box)) return;
      const cases = applicationCases();
      const item = cases.find((c) => c.id === box.dataset.renewal);
      root.querySelector(".apps-next").outerHTML = appsNextCard(cases);
      root.querySelector("#appsUpcoming").innerHTML = appsUpcoming(cases);
      box.closest(".apps-card").querySelector(".apps-step").innerHTML = appsCardBody(item);
      const status = renewalStatus(item);
      box.querySelector(".renew-status").textContent = status;
      appsAnnounce(`${item.b.name}. ${status}`);
      return;
    }
    const date = event.target.closest("[data-track-date]");
    if (!date || !saveSentDate(date)) return;
    // Update the words in place: moving the card now would pull the field away mid-typing.
    const id = date.dataset.trackDate;
    const cases = applicationCases();
    const item = cases.find((c) => c.id === id);
    root.querySelector(".apps-next").outerHTML = appsNextCard(cases);
    if (item) date.closest(".apps-card").querySelector(".apps-step").innerHTML = appsCardBody(item);
    appsAnnounceStep(id);
  });
  root.addEventListener("click", (event) => {
    const guide = event.target.closest("[data-apps-guide], [data-apps-help], [data-apps-free]");
    if (guide) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      detailFrom = "applications";
      const section = guide.dataset.appsFree || (guide.hasAttribute("data-apps-help") ? "help"
        : guide.hasAttribute("data-checklist") ? "checklist" : null);
      setState("detail", { detailId: guide.dataset.appsGuide || guide.dataset.appsHelp || guide.dataset.appsId, section });
      return;
    }
    if (event.target.closest(".apps-only")) {
      appsOnlyNext = !appsOnlyNext;
      notifyStateChange("applications-view-change");
      render();
      document.querySelector(".apps-only")?.focus();
      return;
    }
    const add = event.target.closest("[data-apps-date]");
    if (add) {
      if (appsOnlyNext) { appsOnlyNext = false; notifyStateChange("applications-view-change"); render(); }
      document.querySelector(`#appsRoot [data-track-date="${add.dataset.appsDate}"]`)?.focus();
      return;
    }
    if (event.target.closest("#appsPrint")) window.print();
    const remind = event.target.closest("#appsRemind");
    if (remind) {
      const n = downloadReminders();
      const done = calendarDownloadMessage(n);
      remind.querySelector("span").textContent = done;
      appsAnnounce(done);
    }
  });
}

// Paper shows the history too, then the page goes back to how it was.
if (typeof window !== "undefined" && window.addEventListener) {
  document.addEventListener("visibilitychange", () => { if (document.visibilityState === "visible") watchAppsDay(); });
  window.addEventListener("beforeprint", () => document.querySelectorAll(".apps-history:not([open])").forEach((d) => { d.open = true; d.dataset.printOpened = ""; }));
  window.addEventListener("afterprint", () => document.querySelectorAll(".apps-history[data-print-opened]").forEach((d) => { d.open = false; delete d.dataset.printOpened; }));
}

/* =============================================================================
   WIZARD STEP
   ========================================================================== */
function renderStep(step) {
  const steps = visibleSteps();
  const T = stepText(step);
  const sideNote = step.sideNote && stepSideNote(step);
  let controlHtml;

  if (step.type === "select") {
    const opts = stepOptions(step)
      .map((c) => `<option value="${reqEscape(c)}" ${answers[step.key] === c ? "selected" : ""}>${reqEscape(optionText(step, c))}</option>`)
      .join("");
    controlHtml = `
      <select class="select-input" id="selInput" aria-labelledby="wizard-question" aria-describedby="wizard-help">
        <option value="" ${!answers[step.key] ? "selected" : ""} disabled>${T.placeholder || "Choose…"}</option>
        ${opts}
      </select>`;
  } else {
    const stepOpts = stepOptions(step);
    const optionsHtml = stepOpts
      .map((o, optionIndex) => {
        const selected =
          step.type === "multi"
            ? answers[step.key].includes(o.value)
            : answers[step.key] === o.value;
        const inputId = `wizard-option-${stepIndex}-${optionIndex}`;
        const sub = optionSubText(step, o);
        return `
        <div class="opt-wrap"><input class="wizard-choice sr-only" id="${inputId}"
          type="${step.type === "multi" ? "checkbox" : "radio"}"
          name="wizard-${step.key}" data-value='${JSON.stringify(o.value)}'
          ${selected ? "checked" : ""}>
        <label class="opt ${selected ? "selected" : ""}" for="${inputId}">
          ${o.icon ? icon(o.icon) : ""}
          <span class="label">${optionText(step, o)}${sub ? `<span class="sub">${sub}</span>` : ""}</span>
          <span class="tick" aria-hidden="true"></span>
        </label></div>`;
      })
      .join("");
    // Design v2: long lists (the disability list has 12) sit in two columns on wide screens.
    const twoCol = stepOpts.length === 2 ? "two" : isDesignV2() && stepOpts.length > 6 ? "many" : "";
    controlHtml = `
      <fieldset class="wizard-options-fieldset" aria-describedby="wizard-help${step.type === "multi" || editingReturn ? "" : " wizard-tap-next"}">
        <legend class="sr-only">${T.q}</legend>
        <div class="options ${twoCol}">${optionsHtml}</div>
      </fieldset>`;
  }

  const nextDisabled = !stepAnswered(step);
  const isFirst = stepIndex === 0;

  return `
  <div class="wiz-mountains" aria-hidden="true">
    <svg class="wm wm-3" viewBox="0 0 2880 600" preserveAspectRatio="xMidYMax slice"><path d="M0,430 Q220,300 430,360 T760,290 Q980,250 1180,340 T1520,300 Q1740,240 1980,330 T2360,290 Q2600,250 2880,350 L2880,600 L0,600 Z"/></svg>
    <svg class="wm wm-2" viewBox="0 0 2880 600" preserveAspectRatio="xMidYMax slice"><path d="M0,500 L340,360 470,420 720,300 900,400 1180,330 1440,470 1640,340 1880,440 2140,320 2380,450 2600,360 2880,470 L2880,600 L0,600 Z"/></svg>
    <svg class="wm wm-1" viewBox="0 0 2880 600" preserveAspectRatio="xMidYMax slice"><path d="M0,560 L280,470 400,510 620,420 760,480 980,410 1180,520 1440,430 1560,490 1780,420 1980,515 2220,440 2420,520 2660,450 2880,530 L2880,600 L0,600 Z"/></svg>
  </div>
  <div class="wizard-layout">
    <div class="card wizard-card">
      <p class="step-kicker">${isDesignV2() ? v2StepRing(stepIndex + 1, steps.length) : icon("compass")} ${T.kicker} · ${t("wiz.step")} ${stepIndex + 1} ${t("wiz.of")} ${steps.length}</p>
      <h2 class="step-q" id="wizard-question" tabindex="-1" aria-level="1">${T.q}</h2>
      <p class="step-help" id="wizard-help">${T.help}</p>
      ${lifeEventNoteHtml(step)}
      ${/* ABOVE the options, not below. Someone who doesn't know the answer
            decides that while reading the question — by the time they're
            scanning options they've already picked one and moved on, and on the
            DTC step a wrong guess costs them the biggest benefit here. */ ""}
      ${step.sideNote ? `
        <button class="side-note" id="sideNote" type="button">
          <span class="sn-ic">${icon("help")}</span>
          <span class="sn-body">
            <span class="sn-label">${sideNote[0]}</span>
            <span class="sn-sub">${sideNote[1]}</span>
          </span>
          <span class="sn-go">${icon("arrowRight")}</span>
        </button>` : ""}
      ${step.type !== "multi" && step.type !== "select" && !editingReturn ? `<p class="step-help wizard-tap-next" id="wizard-tap-next">${t("wiz.tapNext")}</p>` : ""}
      ${controlHtml}
    </div>
    <div class="nav-row"><div class="nav-row-in">
      <button class="btn btn-ghost" id="back">${editingReturn ? t("wiz.cancel") : isFirst ? t("wiz.exit") : t("wiz.back")}</button>
      <button class="btn btn-primary" id="next" ${nextDisabled ? "disabled" : ""}>
        ${editingReturn ? t("wiz.done") : step.type === "multi" ? t("wiz.continue") : t("wiz.next")}
      </button>
    </div></div>
    <aside class="wizard-aside">
      ${isDesignV2() ? v2StepRail(steps) : ""}
      <div class="aside-card">
        <h4 aria-level="2">${t("aside.title")}</h4>
        <ul class="aside-list">
          <li>${icon("check")}<span>${t("aside.1")}</span></li>
          <li>${icon("lock")}<span>${t("aside.2")}</span></li>
          <li>${icon("key")}<span>${t("aside.3")}</span></li>
        </ul>
      </div>
    </aside>
  </div>`;
}

/* Design v2: a small progress ring beside the step count (decorative; the text says it). */
function v2StepRing(n, total) {
  const c = 2 * Math.PI * 9, done = c * (n / total);
  return `<svg class="v2-ring" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9" class="bg"/><circle cx="12" cy="12" r="9" class="fg" stroke-dasharray="${done.toFixed(1)} ${c.toFixed(1)}" transform="rotate(-90 12 12)"/></svg>`;
}
/* Design v2: every question in order, marked done (with the answer), current or still to come.
   Answered questions before this one can be reopened, like the Back button would. */
function v2StepRail(steps) {
  const items = steps.map((s, i) => {
    const label = I18N.en["l2r.q." + s.id] ? t("l2r.q." + s.id) : stepText(s).kicker;
    // "Done" means a real answer is saved (an optional question that was skipped is not done),
    // wherever it sits, so editing an early answer from the results keeps later ones marked.
    const v = answers[s.key];
    const hasAnswer = Array.isArray(v) ? v.length > 0 : v !== null && v !== undefined && v !== "";
    const state = i === stepIndex ? "current" : hasAnswer ? "done" : "todo";
    const value = state === "done" ? answerSummary(s) : "";
    const inner = `<span class="v2-rail-dot" aria-hidden="true">${state === "done" ? icon("check") : ""}</span><span class="v2-rail-t"><b>${label}</b>${value && value !== "—" ? `<small>${value}</small>` : ""}</span>`;
    // Earlier questions stay reachable even if skipped; later ones open in order.
    const reachable = i !== stepIndex && (i < stepIndex || hasAnswer);
    return `<li class="${state}"${state === "current" ? ' aria-current="step"' : ""}>${reachable ? `<button type="button" class="v2-rail-btn" data-rail-step="${i}">${inner}<span class="sr-only"> — ${t("l2w.change")}</span></button>` : `<span class="v2-rail-btn">${inner}</span>`}</li>`;
  }).join("");
  return `<nav class="v2-rail" aria-label="${t("l2w.progress")}"><p class="v2-rail-h">${t("l2w.progress")}</p><ol>${items}</ol></nav>`;
}

function stepAnswered(step) {
  // An optional step never holds the wizard back, and a saved answer set from
  // before the step existed still counts as finished.
  if (step.optional) return true;
  if (step.type === "multi") return answers[step.key].length > 0;
  return answers[step.key] !== null;
}

/* Another person means other answers. Ask first, then keep only where they live. Saved
   applications and display settings are not answers, so they stay. */
function changePerson(value) {
  if (answers.forWho === null || answers.forWho === value) return true;
  const { forWho, province, city } = answers;
  const asked = ({ postal, ...rest }) => JSON.stringify(rest);
  if (asked(answers) === asked({ ...BLANK(), forWho, province, city })) return true;
  if (!window.confirm(t("wiz.confirmPerson"))) return false;
  answers = { ...BLANK(), forWho, province, city };
  return true;
}

function applyWizardSelection(step, value) {
  const validOption = stepOptions(step).some((option) => {
    const optionValue = typeof option === "object" ? option.value : option;
    return optionValue === value;
  });
  if (!validOption) return false;

  if (step.key === "forWho" && !changePerson(value)) return false;

  // Presentation-only answers (step.keepsFacts) never affect a gate, so they
  // must not clear the person's program-scoped fact checks.
  if (!step.keepsFacts && JSON.stringify(answers[step.key]) !== JSON.stringify(value)) confirmedFacts = {};
  if (step.type === "multi") toggleMulti(step, value);
  else {
    const previous = answers[step.key];
    answers[step.key] = value;
    if (step.key === "province") void Promise.all([ensurePacks([value]), ensureRouteFiles("results")]).catch(() => {}); // results retries/report failures
    if (step.onPick) step.onPick(value, previous);
  }
  notifyStateChange("wizard-answer");
  return true;
}

function refreshWizardSelectionControls(step) {
  document.querySelectorAll(".wizard-choice").forEach((choice) => {
    const value = JSON.parse(choice.dataset.value);
    const selected = step.type === "multi"
      ? answers[step.key].includes(value)
      : answers[step.key] === value;
    choice.checked = selected;
    const label = choice.nextElementSibling;
    if (label?.classList.contains("opt")) label.classList.toggle("selected", selected);
  });
  const next = document.getElementById("next");
  if (next) next.disabled = !stepAnswered(step);
}

function wireStep(step) {
  v2WireRail();
  const sn = document.getElementById("sideNote");
  if (sn && step.sideNote)
    sn.addEventListener("click", () => {
      helpReturnStep = stepIndex;      // come back to this exact question
      helpTopic = step.sideNote.topic;
      setState("help");
    });
  if (step.type === "select") {
    const sel = document.getElementById("selInput");
    if (sel)
      sel.addEventListener("change", () => {
        // Native select navigation is a draft until explicitly confirmed.
        const next = document.getElementById("next");
        if (next) next.disabled = !sel.value;
      });
    const back = document.getElementById("back");
    const next = document.getElementById("next");
    if (back) back.addEventListener("click", goBack);
    if (next) next.addEventListener("click", () => {
      if (!sel || !applyWizardSelection(step, sel.value)) return;
      goNext();
    });
    return;
  }

  const choices = [...document.querySelectorAll(".wizard-choice")];
  let advancePending = false, advanceTimer = 0;
  choices.forEach((choice, index) => {
    // Label activation can forward a detail=0 click in WebKit. Track the
    // originating pointer instead, scoped to this option and this render.
    let pointerIntentUntil = 0;
    const label = choice.nextElementSibling;
    [choice, label].forEach((target) => {
      target.addEventListener("pointerdown", (event) => {
        pointerIntentUntil = event.isPrimary && event.button === 0 ? performance.now() + 1500 : 0;
      });
      target.addEventListener("pointercancel", () => { pointerIntentUntil = 0; });
    });
    // Safari does not always scroll a tabbed-to answer out from under the top or bottom bar.
    choice.addEventListener("focus", () => {
      if (choice.matches(":focus-visible")) label.scrollIntoView({ block: "nearest", behavior: "instant" });
    });
    choice.addEventListener("keydown", (event) => {
      // A pointer press that never clicked must not turn later keyboard input
      // into an auto-advance, even while the intent window is still open.
      pointerIntentUntil = 0;
      if (step.type === "multi") return;
      const direction = { ArrowDown: 1, ArrowRight: 1, ArrowUp: -1, ArrowLeft: -1 }[event.key];
      if (direction) {
        event.preventDefault();
        choices[(index + direction + choices.length) % choices.length].focus();
      } else if (event.key === "Enter") {
        event.preventDefault();
        choice.click();
      }
    });
    // Pointer activation keeps the existing one-tap path. Keyboard selection
    // records an answer but leaves the question and Next button in place.
    choice.addEventListener("click", () => {
      const pointerActivation = performance.now() < pointerIntentUntil;
      pointerIntentUntil = 0;
      // An edit is saved by Done, so a tap there only chooses.
      if (step.type !== "multi" && pointerActivation && !advancePending && !editingReturn) {
        advancePending = true;
        const idx = stepIndex;
        advanceTimer = setTimeout(() => {
          if (stepIndex !== idx || view !== "wizard") return;
          goNext();
        }, 200);
      }
    });
    choice.addEventListener("change", () => {
      // This question stays on screen while the next page downloads, but it is already closed.
      if (view !== "wizard") return;
      const value = JSON.parse(choice.dataset.value);
      if (!applyWizardSelection(step, value)) {
        // The person chose to keep their answers: stay here and show the saved choice.
        clearTimeout(advanceTimer);
        advancePending = false;
        refreshWizardSelectionControls(step);
        return;
      }
      refreshWizardSelectionControls(step);
      if (isDesignV2()) v2RefreshRail();
      // Keep native selection and focus without replacing the question.
    });
  });

  const back = document.getElementById("back");
  const next = document.getElementById("next");
  if (back) back.addEventListener("click", () => { if (view === "wizard") goBack(); });
  if (next) next.addEventListener("click", () => { if (view === "wizard") goNext(); });
}
/* Design v2 step rail: reopen a question. */
function v2WireRail() {
  document.querySelectorAll("#app [data-rail-step]").forEach((btn) => btn.addEventListener("click", () => {
    setState("wizard", { stepIndex: Number(btn.dataset.railStep) });
  }));
}
/* An answer can add or remove later questions; redraw the rail (never the focused option). */
function v2RefreshRail() {
  const rail = document.querySelector("#app .v2-rail");
  if (!rail) return;
  rail.outerHTML = v2StepRail(visibleSteps());
  v2WireRail();
}

function toggleMulti(step, value) {
  const arr = answers[step.key];
  const idx = arr.indexOf(value);
  if (idx >= 0) { arr.splice(idx, 1); return; }
  if (step.exclusive) {
    const exclusiveValues = Array.isArray(step.exclusive) ? step.exclusive : [step.exclusive];
    if (exclusiveValues.includes(value)) { answers[step.key] = [value]; return; }
    exclusiveValues.forEach((exclusiveValue) => {
      const ex = arr.indexOf(exclusiveValue);
      if (ex >= 0) arr.splice(ex, 1);
    });
  }
  arr.push(value);
}

function finishEdit() {
  endEdit();
  if (!wizardDone()) {
    const firstMissing = visibleSteps().findIndex((step) => !stepAnswered(step));
    setState("wizard", { stepIndex: Math.max(0, firstMissing) });
    return;
  }
  setState("results");
}
function goNext() {
  if (editingReturn) return finishEdit();
  const steps = visibleSteps();
  if (stepIndex >= steps.length - 1) setState("results");
  else setState("wizard", { stepIndex: stepIndex + 1, fromStep: stepIndex });
}
function goBack() {
  if (editingReturn) {
    dropDraft();
    return finishEdit();
  }
  // The browser's Back button and this one share the same history entries.
  if (stepIndex > 0 && history.state?.view === "wizard" && history.state.fromStep === stepIndex - 1) history.back();
  else if (stepIndex === 0) setState("landing", {}, false);
  else setState("wizard", { stepIndex: stepIndex - 1 }, false);
}

/* =============================================================================
   RESULTS
   ========================================================================== */
function cloneAnswers(source = answers) {
  return {
    ...source,
    disabilities: [...source.disabilities],
    functionalNeeds: [...source.functionalNeeds],
    circumstances: [...source.circumstances],
    receives: [...(source.receives || [])],
    situation: [...source.situation],
  };
}

/* REQS intentionally powers both real and hypothetical results. Swap its answer
   model only for this synchronous calculation, then restore the real model before
   returning. Nothing here emits a state change or reaches persistence. */
function evaluateAnswers(answerModel, scopedConfirmations = {}) {
  const realAnswers = answers;
  answers = answerModel;
  try {
    return BENEFITS.map((b) => ({ b, r: evaluate(b, scopedConfirmations) }));
  } finally {
    answers = realAnswers;
  }
}

function scenarioAnswerModel() {
  const model = cloneAnswers();
  for (const change of scenarioChanges.values()) {
    if (change.key === "situation") {
      const set = new Set(model.situation);
      if (change.value) {
        set.delete("none");
        set.add(change.option);
      } else {
        set.delete(change.option);
        if (!set.size) set.add("none");
      }
      model.situation = [...set];
    } else {
      model[change.key] = change.value;
      if (change.key === "ageBand") model.ageGroup = ageGroupForBand(change.value);
      if (change.key === "province" && !(CITIES_BY_PROVINCE[change.value] || []).includes(model.city)) model.city = null;
    }
  }
  return model;
}

function scenarioOptionLabel(step, value) {
  const option = stepOptions(step).find((item) => (typeof item === "object" ? item.value : item) === value);
  return typeof option === "object" ? optionText(step, option) : String(option || value);
}

function scenarioSelect(step, label, options) {
  return `<label class="scenario-field"><span>${label}</span><select class="select-input" data-scenario-select="${step.key}">
    <option value="">${t("scenario.choose")}</option>${options.join("")}
  </select></label>`;
}

function renderScenarioPanel(currentEvaluated) {
  const model = scenarioAnswerModel();
  const controls = [];
  const visible = visibleSteps();
  const age = visible.find((step) => step.key === "ageBand");
  const situation = visible.find((step) => step.key === "situation");
  const income = visible.find((step) => step.key === "income");
  const city = visible.find((step) => step.key === "city");
  const dtc = visible.find((step) => step.key === "dtc");

  if (situation) {
    const options = stepOptions(situation).filter((o) => o.value !== "none").map((o) => {
      const active = model.situation.includes(o.value);
      return `<option value="${o.value}">${active ? t("scenario.stop") : t("scenario.start")} ${optionText(situation, o)}</option>`;
    });
    controls.push(scenarioSelect(situation, t("scenario.situation"), options));
  }
  if (age) controls.push(scenarioSelect(age, t("scenario.age"), stepOptions(age).map((o) => `<option value="${o.value}">${optionText(age, o)}</option>`)));
  if (income) controls.push(scenarioSelect(income, t("scenario.income"), stepOptions(income).map((o) => `<option value="${o.value}">${optionText(income, o)}</option>`)));
  if (city) controls.push(scenarioSelect(city, t("scenario.city"), stepOptions(city).map((value) => `<option value="${value}">${value}</option>`)));
  if (dtc) controls.push(scenarioSelect(dtc, t("scenario.dtc"), stepOptions(dtc).map((o) => `<option value="${o.value}">${optionText(dtc, o)}</option>`)));

  const chips = [...scenarioChanges.values()].map((change) => `<button type="button" class="scenario-chip" data-scenario-remove="${change.id}" aria-label="${t("scenario.remove")} ${change.label}">${change.label}${icon("x")}</button>`).join("");
  let diff = `<p class="scenario-empty">${t("scenario.empty")}</p>`;
  if (scenarioChanges.size) {
    const hypothetical = evaluateAnswers(model, confirmedFacts).filter((e) => benefitInResultsScope(e.b, model));
    const current = new Map(currentEvaluated.map((e) => [e.b.id, e]));
    const changed = new Map(hypothetical.map((e) => [e.b.id, e]));
    // Same presentation classifier as the page, on the hypothetical answers.
    const currentG1 = resultGroups(currentEvaluated, answers).g1;
    const changedG1 = resultGroups(hypothetical, model).g1;
    const inCurrentG1 = new Set(currentG1.map((e) => e.b.id));
    const inChangedG1 = new Set(changedG1.map((e) => e.b.id));
    const gained = changedG1.filter((e) => !inCurrentG1.has(e.b.id));
    const lost = currentG1.filter((e) => !inChangedG1.has(e.b.id));
    const receivedNow = new Set(receivedIds(answers));
    const receivedThen = new Set(receivedIds(model));
    const newlyReady = hypothetical.filter((e) => !receivedThen.has(e.b.id) && e.r.status === "ready" && current.get(e.b.id)?.r.status !== "ready");
    const noLongerReady = currentEvaluated.filter((e) => !receivedNow.has(e.b.id) && e.r.status === "ready" && changed.get(e.b.id)?.r.status !== "ready");
    const row = (key, items, tone) => `<div class="scenario-diff-row ${tone}"><b>${t(key)} <span>${items.length}</span></b>${tone === "ready" ? matchStatusNote("ready") : ""}<p>${items.length ? items.map((e) => e.b.name).join(" · ") : t("scenario.none")}</p></div>`;
    diff = `${row("scenario.gain", gained, "gain")}${row("scenario.lose", lost, "lose")}${row("scenario.newReady", newlyReady, "ready")}${row("scenario.noReady", noLongerReady, "not-ready")}`;
  }

  return `<section class="scenario" aria-labelledby="scenario-title">
    <button type="button" class="scenario-toggle" id="scenario-title" aria-expanded="${scenarioOpen}" aria-controls="scenario-panel">${icon("compass")}<span>${t("scenario.title")}</span>${icon("arrowRight")}</button>
    <div class="scenario-panel" id="scenario-panel"${scenarioOpen ? "" : " hidden"}>
      <p class="scenario-intro">${t("scenario.intro")}</p>
      <div class="scenario-controls">${controls.join("")}</div>
      ${scenarioChanges.size ? `<div class="scenario-active"><span>${t("scenario.active")}</span>${chips}<button type="button" class="linklike scenario-reset">${t("scenario.reset")}</button></div>` : ""}
      <div class="scenario-diff" tabindex="-1">${diff}</div>
      <p class="scenario-estimate"><b>${t("scenario.estimate")}</b> ${t("scenario.note")}</p>
    </div>
  </section>`;
}

// No visit timestamps or previous-results history. Missing/new IDs baseline silently.
function baselineProgramChanges() {
  if (PROGRAM_CHANGE_DATA.watermark === Number.MAX_SAFE_INTEGER) return;
  let changed = false;
  if (!programChanges) { programChanges = { version: 1, seenByProgram: {} }; changed = true; }
  for (const [id] of CATALOGUE_INDEX) {
    if (!Object.prototype.hasOwnProperty.call(programChanges.seenByProgram, id)) {
      programChanges.seenByProgram[id] = PROGRAM_CHANGE_DATA.watermark;
      changed = true;
    }
  }
  if (changed) void saveState();
}

/* True when the results would list an unread update but its words are not here yet. */
function updatesNotLoaded() {
  if (view !== "results" || !programChanges || PROGRAM_CHANGE_DATA.changes || typeof AbilityFinderProgramChanges !== "undefined") return false;
  const unread = new Set(Object.entries(AF_CHANGE_INDEX.revisions)
    .filter(([id, revision]) => revision > programChanges.seenByProgram[id]).map(([id]) => id));
  const received = receivedIds();
  return unread.size > 0 && browseCatalog().some((b) => unread.has(b.id) && (STAGE[progress[b.id]]
    || benefitInResultsScope(b, answers) && (received.includes(b.id) || ["ready", "almost"].includes(evaluate(b).status))));
}
/* Results never wait long for the updates. Without them a note offers Try again, and
   nothing is marked as read. */
let updatesSetAside = false;
// Charitable funds are a small part of the results, so they never hold back the programs.
let grantsSetAside = false;
const grantsNotLoaded = () => view === "results" && !ROUTE_FILES["grants-data.js"].ready();
function settleGrants() {
  let timer;
  const limit = new Promise(resolve => { timer = setTimeout(resolve, EXTRA_PACK_WAIT); });
  const load = ensureRouteFile("grants-data.js").catch(() => {});
  return Promise.race([load, limit]).then(() => {
    clearTimeout(timer);
    grantsSetAside = !ROUTE_FILES["grants-data.js"].ready();
    if (grantsSetAside) void load.then(showLateGrants);
  });
}
function showLateGrants() {
  if (!ROUTE_FILES["grants-data.js"].ready()) return;
  grantsSetAside = false;
  if (view !== "results") return;
  const section = document.querySelector("#app .matched-grants");
  if (!section?.querySelector("[data-missing-grants]")) return;
  // Keep the focused Retry button intact until the visitor leaves it.
  if (section.contains(document.activeElement)) {
    section.addEventListener("focusout", () => setTimeout(showLateGrants, 0), { once: true });
    return;
  }
  const template = document.createElement("template");
  template.innerHTML = renderMatchedGrants();
  const replacement = template.content.firstElementChild;
  section.replaceWith(replacement);
  wireNavigation(replacement);
}
function settleUpdates() {
  let timer;
  const limit = new Promise(resolve => { timer = setTimeout(resolve, EXTRA_PACK_WAIT); });
  return Promise.race([ensureRouteFile("changelog.js").catch(() => {}), limit]).then(() => {
    clearTimeout(timer);
    updatesSetAside = !ROUTE_FILES["changelog.js"].ready();
  });
}

function pendingProgramUpdates(matched) {
  if (!programChanges) return [];
  if (!PROGRAM_CHANGE_DATA.changes) {
    if (typeof AbilityFinderProgramChanges === "undefined") return [];
    PROGRAM_CHANGE_DATA.changes = collectProgramChanges().changes;
  }
  const inResults = new Set(matched.map((e) => e.b.id));
  return browseCatalog().flatMap((b) => {
    if (!inResults.has(b.id) && !STAGE[progress[b.id]]) return [];
    const cursor = programChanges.seenByProgram[b.id];
    if (!Number.isSafeInteger(cursor)) return [];
    const changes = PROGRAM_CHANGE_DATA.changes.filter((change) => change.recordId === b.id && change.revision > cursor);
    return changes.length ? [{ b, changes, provenance: inResults.has(b.id) ? "In your results" : "Saved or tracked" }] : [];
  });
}

// Match gen-guide-pages.js: only records with a static official URL get guides.
function hasGeneratedGuide(b) {
  return [b.applyUrl, b.source].some((url) => {
    const staticUrl = typeof url === "function" ? url.staticUrl : url;
    return typeof staticUrl === "string" && /^https?:\/\//.test(staticUrl);
  });
}

function renderProgramUpdates(matched) {
  if (updatesNotLoaded()) return `<div class="callout packs-missing" role="note" data-missing-updates><div><p>${t("updates.notLoaded")}</p><button class="btn btn-secondary" type="button" data-pack-retry>${t("load.retry")}</button></div></div>`;
  const pending = pendingProgramUpdates(matched);
  if (!pending.length) return "";
  const esc = (value) => String(value).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  return `<section class="program-updates" lang="en" aria-labelledby="program-updates-title">
    <h3 id="program-updates-title">Updates to your programs</h3>
    <p>Details for ${pending.length === 1 ? "1 program" : `${pending.length} programs`} were updated in AbilityFinder.</p>
    <p>These are recorded updates since your last review on this device. They may correct our guide, not a change to the program itself. Other updates may not be listed. The program decides if you qualify.</p>
    <details><summary>Show the updates</summary><ul>${pending.map(({ b, changes, provenance }) => `<li data-updated-program="${esc(b.id)}">
      <h4>${esc(b.name)}</h4><p>${provenance}</p>
      <ul>${changes.map((change) => `<li>Guide update: ${esc(new Date(change.date + "T12:00:00Z").toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric", timeZone: "UTC" }))} — ${esc(change.summary)}</li>`).join("")}</ul>
      <p>${hasGeneratedGuide(b) ? `<a href="/guides/${esc(b.id)}.html">Read the ${esc(b.name)} guide</a> · ` : ""}<a href="${esc(resolveUrl(b.source))}" target="_blank" rel="noopener noreferrer">Official source</a></p>
    </li>`).join("")}</ul></details>
    <button type="button" class="tool-btn" id="hide-program-updates" aria-label="Got it, hide these updates">Got it</button>
    <p id="program-updates-status" role="status" aria-live="polite" aria-atomic="true" tabindex="-1"></p>
  </section>`;
}

function wireProgramUpdates() {
  const button = document.getElementById("hide-program-updates");
  if (!button) return;
  const panel = button.closest("section");
  const ids = [...panel.querySelectorAll("[data-updated-program]")].map((item) => item.dataset.updatedProgram);
  const watermark = PROGRAM_CHANGE_DATA.watermark; // Capture this notice, not a future catalogue.
  button.addEventListener("click", async () => {
    button.disabled = true;
    const previous = Object.fromEntries(ids.map((id) => [id, programChanges.seenByProgram[id]]));
    for (const id of ids) programChanges.seenByProgram[id] = watermark;
    const saved = await saveState();
    if (!saved && AbilityFinderDB.lastWriteConflict) return; // authoritative reload; never retry stale state
    const status = panel.querySelector("[role=status]");
    if (saved) {
      for (const child of [...panel.children]) if (child !== status) child.remove();
      panel.removeAttribute("aria-labelledby");
      status.textContent = "These updates are marked reviewed on this device.";
    } else {
      // A later unrelated save must not persist an acknowledgment reported as failed.
      Object.assign(programChanges.seenByProgram, previous);
      button.disabled = false;
      status.textContent = "We could not save this review on this device. These updates may appear again next time.";
    }
    status.focus({ preventScroll: true });
  });
}

/* Presentation groups (public/resultsGroups.js). Pure: never changes a status. */
function resultGroups(evaluated, model = answers) {
  const now = new Date();
  return AbilityFinderResultsGroups.classifyResults(evaluated, model, receivedIds(model), id =>
    !progress[id] && ["paused", "ended", "replaced"].includes(statusFor(id, now)?.state));
}

// New results copy is English-only for now; mark it so French pages stay honest.
const enOnly = () => (LANG === "en" ? "" : ' lang="en"');

function guideSlug(b) {
  return b.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
}
function guideLink(b, text = t("grp.readGuide")) {
  return `<a class="row-guide-link js-guide-link" href="/guides/${reqEscape(guideSlug(b))}" data-id="${reqEscape(b.id)}">${reqEscape(text)}<span class="sr-only">: ${reqEscape(b.name)}</span></a>`;
}

function renderPaused(items, print = false) {
  if (!items.length) return "";
  const heading = `${t("grp.paused")} (${items.length})`;
  const rows = items.map(({ b }) => print
    ? `<li><b>${reqEscape(b.name)}</b> ${statusBadge(b)} ${reqEscape(resolveUrl(b.source))}</li>`
    : `<li class="compact-row" data-result-group="paused" data-id="${reqEscape(b.id)}">
        <h3 class="cr-name" lang="${recLang(b)}">${reqEscape(b.name)}</h3>
        ${statusBadge(b)}<div>${guideLink(b)}</div></li>`).join("");
  return `<section${print ? "" : ' class="result-group result-group-paused" aria-labelledby="paused-title"'}>
    <h2${print ? "" : ' class="result-group-h" id="paused-title"'}>${heading}</h2>
    <p class="result-group-sub">${t("grp.pausedSub")}</p>
    <ul${print ? "" : ' class="compact-rows"'}>${rows}</ul></section>`;
}

/* G0: programs the person says they already get. One line each. */
function renderAlreadyGet(items) {
  if (!items.length) return "";
  return `<section class="result-group result-group-have" aria-labelledby="g0-title">
    <h2 class="result-group-h" id="g0-title">${t("grp.g0")} (${items.length})</h2>
    <p class="result-group-sub">${t("grp.g0Sub")}</p>
    <ul class="compact-rows">${items.map((e) => `<li class="compact-row" data-result-group="g0" data-id="${reqEscape(e.b.id)}"><b class="cr-name"${recAttr(e.b)}>${reqEscape(e.b.name)}</b> — <span class="cr-have">${t("grp.g0Tag")}</span> · ${guideLink(e.b)}${statusBadge(e.b)}</li>`).join("")}</ul>
  </section>`;
}

/* G2: one card per situation we did not ask about, so programs that share one sit together.
   Each program is one large link to its guide. */
function renderOtherPrograms(items) {
  if (!items.length) return "";
  const bySituation = new Map();
  items.forEach((e) => { const key = LANG === "fr" ? e.situationFr : e.situation; bySituation.set(key, [...(bySituation.get(key) || []), e.b]); });
  const program = (b) => `<li data-result-group="g2" data-id="${reqEscape(b.id)}">
        <a class="os-prog js-guide-link" href="/guides/${reqEscape(guideSlug(b))}" data-id="${reqEscape(b.id)}">
          <span class="os-tags">${typeBadge(b)} ${levelBadge(b)}</span>
          <b class="cr-name"${recAttr(b)}>${reqEscape(b.name)}</b>
          <span class="os-go">${t("grp.readGuide")}${icon("arrowRight")}</span>
        </a>${statusBadge(b)}</li>`;
  return `<section class="result-group result-group-other" aria-labelledby="g2-title">
    <h2 class="result-group-h" id="g2-title">${t("grp.g2")} (${items.length})</h2>
    <p class="result-group-sub">${t("grp.g2Sub")}</p>
    <ul class="os-grid">${[...bySituation].map(([situation, programs]) => `<li class="os-card">
      <h3 class="os-if">${LANG === "fr" ? "Si" : "If"} ${reqEscape(situation)}</h3>
      <ul class="os-list">${programs.map(program).join("")}</ul></li>`).join("")}</ul>
  </section>`;
}

/* G3: one closed native disclosure. Only definite contradictions from the
   person's own answers; prerequisite rows name what is needed first. */
function renderNotNow(items) {
  if (!items.length) return "";
  // The DTC guide is linked above the cards, outside this disclosure.
  const reasons = [["dtc", "grp.g3Dtc"], ["autism", "grp.g3Autism"]];
  const sections = reasons.map(([reason, heading]) => {
    const rows = items.filter((e) => e.reason === reason);
    if (!rows.length) return "";
    return `<div class="later-reason" data-later-reason="${reason}">
      <p class="later-why"><b>${t(heading)}</b></p>
      <ul class="compact-rows">${rows.map((e) => `<li class="compact-row" data-result-group="g3" data-id="${reqEscape(e.b.id)}"><b class="cr-name"${recAttr(e.b)}>${reqEscape(e.b.name)}</b> — ${guideLink(e.b)}${statusBadge(e.b)}</li>`).join("")}</ul>
    </div>`;
  }).join("");
  return `<details class="result-group result-group-later">
    <summary><h2 class="result-group-h" id="g3-title">${t("grp.g3")} (${items.length})</h2></summary>
    <p class="result-group-sub">${t("grp.g3Sub")}</p>
    ${sections}
  </details>`;
}

function provinceNoticeHtml(code) {
  const n = typeof PROVINCE_NOTICES !== "undefined" ? PROVINCE_NOTICES[code] : null;
  if (!n) return "";
  // A notice may carry a French version (n.fr), shown when the interface is French.
  const v = LANG === "fr" && n.fr ? n.fr : n;
  return `<div class="callout province-notice" role="note" lang="${v === n.fr ? "fr" : "en"}"><span class="co-ic">${icon("info")}</span><div><b>${reqEscape(v.title)}</b><p>${reqEscape(v.lede)}</p><ul>${v.items.map((it) => `<li>${reqEscape(it)}</li>`).join("")}</ul></div></div>`;
}

function localDateFromIso(value) {
  const m = /^(\d{4})-(\d{2})(?:-(\d{2}))?$/.exec(String(value || ""));
  if (!m) return null;
  return new Date(+m[1], +m[2] - 1, +(m[3] || 1));
}
function benefitDateUpcoming(entry, now = new Date()) {
  const candidates = [entry.date, ...(entry.conflict || [])].filter(Boolean).sort();
  const latest = candidates[candidates.length - 1];
  if (!latest) return false;
  const today = now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
  if (/^\d{4}-\d{2}$/.test(latest)) return +latest.replace("-", "") >= Math.floor(today / 100);
  return +latest.replace(/-/g, "") >= today;
}
function benefitDateCalendarEligible(entry) {
  return /^\d{4}-\d{2}-\d{2}$/.test(entry.date) && !entry.expected && !(entry.conflict && entry.conflict.length);
}
function formatBenefitDate(entry) {
  const date = localDateFromIso(entry.date);
  if (!date) return entry.date;
  const fr = typeof LANG !== "undefined" && LANG === "fr", locale = fr ? "fr-CA" : "en-CA";
  if (/^\d{4}-\d{2}$/.test(entry.date)) {
    return new Intl.DateTimeFormat(locale, { month: "long", year: "numeric" }).format(date);
  }
  let formatted = new Intl.DateTimeFormat(locale, { month: "long", day: "numeric", year: "numeric" }).format(date);
  if (entry.time) {
    const [hour, minute] = entry.time.split(":").map(Number);
    date.setHours(hour, minute, 0, 0);
    formatted += ` ${fr ? "à" : "at"} ${new Intl.DateTimeFormat(locale, { hour: "numeric", minute: "2-digit", hour12: !fr }).format(date)}`;
  }
  return formatted;
}
function benefitDateRows(benefits, { upcoming = true, now = new Date() } = {}) {
  const rows = [];
  for (const b of benefits) {
    const entries = typeof BENEFIT_DATES !== "undefined" ? BENEFIT_DATES[b.id] || [] : [];
    entries.forEach((entry, index) => {
      if (!upcoming || benefitDateUpcoming(entry, now)) rows.push({ b, entry, index });
    });
  }
  return rows.sort((a, b) => a.entry.date.localeCompare(b.entry.date));
}
function renderBenefitDates(benefits, options = {}) {
  const rows = benefitDateRows(benefits, options);
  if (!rows.length) return "";
  const staticAsOf = options.staticAsOf || "";
  return `<section class="callout dates-to-know" aria-labelledby="${options.headingId || "dates-to-know-title"}">
    <div><h2 id="${options.headingId || "dates-to-know-title"}">${t("dates.heading")}</h2>
    ${staticAsOf ? `<p>${t("dates.static").replace("{month}", reqEscape(staticAsOf))}</p>` : ""}
    <ul class="dates-list">${rows.map(({ b, entry, index }) => {
      const A = recAttr(b);
      const expected = entry.expected && !/expect/i.test(entry.label) ? ` ${t("dates.expected")}` : "";
      const action = benefitDateCalendarEligible(entry) && !options.noCalendar
        ? `<button class="tool-btn date-calendar" type="button" data-date-program="${reqEscape(b.id)}" data-date-index="${index}" aria-label="${reqEscape(t("dates.addLabel").replace("{name}", b.name).replace("{date}", LANG === "fr" ? appsDay(entry.date) : entry.label.toLowerCase()))}">${icon("clock")}${t("dates.add")}</button>`
        : `<p class="date-not-final">${t("dates.notFinal")}</p>`;
      return `<li><p class="date-when">${reqEscape(formatBenefitDate(entry))}</p><h3${A}>${reqEscape(entry.label)}${expected}</h3>${options.inGuide ? "" : `<p><span${A}>${reqEscape(b.name)}</span> — ${guideLink(b)}</p>`}<p${A}>${reqEscape(entry.text)}</p>${action}</li>`;
    }).join("")}</ul></div>
  </section>`;
}

function renderLimitsPanel(hasOtherPrograms) {
  return `<details class="limits-panel">
    <summary>${t("limits.summary")}</summary>
    <ul>
      <li><strong>${t("limits.programsLead")}</strong> ${t("limits.programsBody")} <button class="linklike" type="button" data-nav="coverage">${t("limits.coverage")}</button></li>
      <li><strong>${t("limits.localLead")}</strong> ${t("limits.localBody").replace("{n}", localProgramAreas().length)}</li>
      <li><strong>${t("limits.approvalLead")}</strong> ${t("limits.approvalBody")}</li>
      <li><strong>${t("limits.detailsLead")}</strong> ${t("limits.detailsBody")}${hasOtherPrograms ? ` ${t("limits.otherPrograms")}` : ""}</li>
    </ul>
  </details>`;
}

/* Honest note when the person's town has no listed city program: local help may still
   exist, and the 2-1-1 card is the way to find it. */
function localCoverageNote() {
  const city = answers.city;
  if (!city || city === "Other / my town isn't listed" || cityHasOwnProgram(city)) return "";
  return `<p class="local-coverage-note" role="note">${icon("info")}<span>${t("res.noLocal").replace("{city}", reqEscape(city))}</span></p>`;
}

/** True when design v2 is on (false in test sandboxes without a document). */
function isDesignV2() {
  return typeof document !== "undefined" && !!document.documentElement && document.documentElement.classList.contains("v2");
}
/* Design v2 results overview: what the list holds and how far along the person is.
   Counts only; every tile jumps to its section. */
function v2ResultsOverview(groups, ready, almost) {
  const g1 = [...ready, ...almost];
  // Only programs to check carry a progress control, so only they count here.
  const tracked = g1.filter((e) => STAGE[progress[e.b.id]]).length;
  // In the category view there are no status headings to jump to, so those tiles just count.
  const byCategory = groupMode === "category";
  const tiles = [
    ready.length && ["ok", ready.length, t("grp.ready"), t("l2r.readySub"), byCategory ? "" : ".group-title.ready"],
    almost.length && ["q", almost.length, t("grp.almost"), t("l2r.almostSub"), byCategory ? "" : ".group-title.almost"],
    groups.g0.length && ["have", groups.g0.length, t("l2r.have"), t("l2r.haveSub"), "#g0-title"],
    groups.g2.length && ["other", groups.g2.length, t("l2r.other"), t("l2r.otherSub"), "#g2-title"],
    groups.paused.length && ["paused", groups.paused.length, t("grp.pausedTile"), t("grp.pausedHint"), "#paused-title"],
  ].filter(Boolean);
  if (!tiles.length) return "";
  const pct = g1.length ? Math.round((tracked / g1.length) * 100) : 0;
  const tile = ([tone, n, label, sub, target]) => {
    const inner = `<span class="v2-ov-top"><i class="v2-ov-dot"></i>${label}</span><b data-ov-count="${tone}">${n}</b><small>${sub}</small>`;
    return `<li>${target ? `<button type="button" class="v2-ov-tile ${tone}" data-jump="${target}">${inner}</button>` : `<div class="v2-ov-tile ${tone}">${inner}</div>`}</li>`;
  };
  return `<ul class="v2-overview">
    ${tiles.map(tile).join("")}
    ${g1.length ? `<li class="tracked"><div class="v2-ov-tile tracked"><span class="v2-ov-top">${icon("bookmark")}${t("l2r.progress")}</span><b>${tracked}<span> / ${g1.length}</span></b><span class="v2-ov-bar" aria-hidden="true"><i style="width:${pct}%"></i></span><small>${t("l2r.progressSub")}</small></div></li>` : ""}
  </ul>`;
}
/* A fact check changes a card's status in place (cards are never regrouped mid-edit);
   keep the overview counts equal to what the cards now say. */
function v2RefreshOverview() {
  const main = document.querySelector(".result-group-main");
  if (!main) return;
  [["ok", ".benefit.ready"], ["q", ".benefit.almost"]].forEach(([tone, sel]) => {
    const el = document.querySelector(`[data-ov-count="${tone}"]`);
    if (el) el.textContent = main.querySelectorAll(sel).length;
  });
}

function resultsTerritoryNotice(code) {
  if (!TERRITORY_CODES.includes(code) && code !== "other") return "";
  const indigenous = typeof HELP_ORGS !== "undefined" && HELP_ORGS.find(o => o.id === "idc-nins");
  const help = LANG === "fr" ? "/fr/aide-maintenant" : "/help-today";
  const twoOneOne = LANG === "fr" ? "https://211.ca/fr/" : "https://211.ca/";
  return `<p class="callout" role="note"><span>${t(code === "other" ? "res.otherPlace" : "res.territories")} <a class="linklike" href="${help}">${t("menu.helpToday")}</a> · <a class="linklike" href="${twoOneOne}">${t("fh.211")}</a>${indigenous ? ` · <a class="linklike" href="${reqEscape(indigenous.url)}">${t("res.indigenousHelp")}</a>` : ""}</span></p>`;
}

function resultsDtcNotice() {
  return answers.dtc === "no" ? `<p class="callout"><span>${t("res.noDtc")} <a class="linklike" href="/guides/dtc">${t("res.dtcGuide")}</a></span></p>` : "";
}

function renderFederalChecks(catalog, model) {
  const fr = LANG === "fr";
  const checks = [
    ["veterans-disability", "Check if you have a health condition linked to military or other service.",
      "À vérifier si vous avez un problème de santé lié à votre service militaire ou à un autre service."],
    ["nihb", "Check the rules for registered First Nations people, recognized Inuit and children under two.",
      "Vérifiez les règles pour les membres inscrits des Premières Nations, les Inuit reconnus et les enfants de moins de deux ans."],
    ...(model.forWho === "child" ? [["jordans-principle", "Check if your First Nations child needs help to get a service.",
      "À vérifier si votre enfant des Premières Nations a besoin d’aide pour obtenir un service."]] : []),
  ];
  const rows = checks.flatMap(([id, en, ca]) => {
    const b = catalog.find(record => record.id === id);
    if (!b) return [];
    return [`<li class="compact-row"><b${recAttr(b)}>${reqEscape(b.name)}</b> ${reqEscape(fr ? ca : en)} ${guideLink(b)}</li>`];
  });
  if (!rows.length) return "";
  return `<details class="result-group result-group-if">
    <summary>${fr ? "Vérifiez si ces programmes vous concernent" : "Check if this is you"}</summary>
    <ul class="compact-rows">${rows.join("")}</ul>
  </details>`;
}

function resultReason(r) {
  const reason = r.reasons[0];
  const span = (text, attrs = "") => `<span class="why"${attrs}>${reqEscape(text)}</span>`;
  if (!reason) return span(t("nm.default"));
  // These standard residency reasons differ only in the place name. Keep
  // custom explanations intact and mark their language instead.
  const patterns = [
    [/^This is a local program for (.+) residents\.$/, "nm.city"],
    [/^This is a local program for the (.+) area\.$/, "nm.area"],
    [/^This is for eligible (.+)-area residents\.$/, "nm.areaRules"],
    [/^This is a local program for (?:the )?(.+)\.$/, "nm.city"],
  ];
  for (const [pattern, key] of patterns) {
    const match = reason.match(pattern);
    if (!match) continue;
    const place = LANG === "fr" ? match[1].replace(" and nearby communities", " et les environs").replace(" and ", " et ") : match[1];
    return LANG === "en" ? span(reason) : span(t(key).replace("{place}", () => place));
  }
  return span(reason, recAttr({ lang: r.reasonLang }));
}

function renderResults() {
  const evaluated = browseCatalog().filter((b) => benefitInResultsScope(b, answers)).map((b) => ({ b, r: evaluate(b) }));
  const groups = resultGroups(evaluated);
  const ready = groups.g1.filter((e) => e.r.status === "ready");
  const almost = groups.g1.filter((e) => e.r.status === "almost");
  // "not a match" excludes programs that belong to a DIFFERENT province
  const no = groups.no.filter((e) => {
    // Same scope check as above: a border city (Lloydminster) belongs to two provinces.
    const provinces = benefitProvinces(e.b);
    return !provinces.length || provinces.includes(answers.province);
  });

  // Every in-scope ready/almost program, each exactly once (G1, G2, G3, paused), plus
  // programs the person already gets (G0, any status).
  const matched = [...groups.g0, ...groups.g1, ...groups.g2, ...groups.g3, ...groups.paused];

  let html = `
  <div class="results-head">
    <h1${enOnly()}>${t("res.title")}</h1>
    ${groups.g1.length ? "" : `<p class="results-need-more"${enOnly()}>${t("res.needMore")}</p>`}
    <p>${resultsBlurb(ready.length, almost.length)} ${t("res.notSent")}</p>
    ${isDesignV2() ? v2ResultsOverview(groups, ready, almost) : ""}
  </div>
  ${resultsTerritoryNotice(answers.province)}
  ${renderBenefitDates([...groups.g1, ...groups.g2, ...groups.paused].map((e) => e.b))}
  ${provinceNoticeHtml(answers.province)}
  ${renderProgramUpdates(matched)}
  ${renderMoneyBand(ready, almost)}
  <div class="results-tools">
    <button class="tool-btn" id="printList">${icon("print")}${t("res.print")}</button>
    <button class="tool-btn" id="changeAnswers">${icon("list")}${t("res.changeAnswers")}</button>
    ${groups.g1.length ? `<div class="group-toggle" role="group" aria-label="${t("res.viewLabel")}">
      <button class="gt-btn ${groupMode === "priority" ? "on" : ""}" data-group="priority" aria-pressed="${groupMode === "priority"}">${icon("list")}${t("res.byAnswers")}</button>
      <button class="gt-btn ${groupMode === "category" ? "on" : ""}" data-group="category" aria-pressed="${groupMode === "category"}">${icon("grid")}${t("res.byCategory")}</button>
    </div>` : ""}
  </div>
  ${trackerSummary(matched)}
  ${missingPacksHtml()}
  <p class="results-privacy">${icon("lock")}<span>${t("res.privacyLine")}</span></p>
  ${skippedAnswersLine()}
  ${localCoverageNote()}
  ${renderPrintActionPlan(groups.g1, groups.paused, groups.g2, groups.g3)}`;

  html += resultsDtcNotice();
  html += renderAlreadyGet(groups.g0);
  html += renderMatchedGroups(ready, almost);
  html += renderOtherPrograms(groups.g2);
  html += renderPaused(groups.paused);
  html += renderNotNow(groups.g3);
  html += renderFederalChecks(browseCatalog(), answers);
  html += renderScenarioPanel(evaluated);
  const documents = buildDocumentChecklist(actionPlanBenefits(groups.g1));
  if (documents.length) html += `<details class="document-checklist-details" lang="en"><summary>Documents several programs ask for (${splitDocumentChecklist(documents).shared.length})</summary>${renderDocumentChecklist(documents)}</details>`;

  html += renderMatchedGrants();

  if (no.length) {
    html += `
    <details class="notmatch">
      <summary>${t("nm.summary")} (${no.length}) — ${t("nm.tap")}</summary>
      ${no.map((e) => `
        <div class="nm-item">
          <b${recAttr(e.b)}>${reqEscape(e.b.name)}</b>
          ${resultReason(e.r)}
        </div>`).join("")}
    </details>`;
  }

  html += renderSupportsArea();
  html += renderHelpDirectory(resultsDirectoryPlace());
  html += renderAnswerChips();
  html += `<button class="btn btn-ghost restart" id="restart">${t("restart")}</button>`;
  html += renderLimitsPanel(groups.g2.length > 0);
  html += `<p class="disclaimer">${t("disclaimer")}</p>`;
  return html;
}

/* which province a benefit belongs to (federal / nationwide → null) */
function benefitInResultsScope(b, model) {
  if (b.id === "oas-gis" && model.ageBand !== "65plus") return false;
  if (b.id.startsWith("oas-allowance") && model.ageBand !== "60to64") return false;
  if (["veterans-disability", "nihb", "jordans-principle"].includes(b.id)) return false;
  const provinces = benefitProvinces(b);
  if (provinces.length && !provinces.includes(model.province)) return false;
  if (b.requires.includes("okotoksArea")) {
    return model.province === "AB" && (!model.city || ["Other / my town isn't listed", "Okotoks", "Foothills County"].includes(model.city));
  }
  return true;
}

/* Border cities (Lloydminster) belong to two provinces: a local program there is
   in scope for residents of either. Every other record has exactly one province. */
function benefitProvinces(b) {
  if (SHARED_CITIES[b.level]) return SHARED_CITIES[b.level].filter((p) => p !== "SK" || SK_ENABLED);
  const p = benefitProvince(b);
  return p ? [p] : [];
}

function benefitProvince(b) {
  // Local levels include regional delivery bodies, not only province gates.
  if (benefitIsOntario(b)) return "ON";
  if (benefitIsSaskatchewan(b)) return "SK";
  if (benefitIsManitoba(b)) return "MB";
  if (benefitIsNewBrunswick(b)) return "NB";
  if (benefitIsNovaScotia(b)) return "NS";
  if (benefitIsPrinceEdwardIsland(b)) return "PE";
  if (benefitIsNewfoundlandandLabrador(b)) return "NL";
  if (benefitIsQuebec(b)) return "QC";
  if (benefitIsBritishColumbia(b)) return "BC";
  if (b.level === "Alberta" || ALBERTA_CITIES.includes(b.level) || b.level === "Spruce Grove area") return "AB";
  const r = b.requires;
  if (r.includes("ab") || r.includes("calgary") || r.includes("edmonton")) return "AB";
  for (const p of ["bc", "on", "qc", "mb", "sk", "ns", "nb", "nl", "pe", "yt", "nt", "nu"])
    if (r.includes(p)) return p.toUpperCase();
  return null;
}

/* supports & strategies — their own collapsible category sections */
function renderSupportsArea() {
  const matched = SUPPORTS.filter(supportMatches);
  if (!matched.length) return "";
  /* Low-barrier ideas are kept separate from benefits. Some linked services can
     still have intake steps, fees or waits, so the framing never promises that
     every resource is immediate or application-free. */
  const totalTips = matched.reduce((n, s) => n + (s.tips ? s.tips.length : 0), 0);
  const sections = SUPPORT_CATEGORIES.map((c) => {
    const items = matched.filter((s) => s.cat === c.cat);
    if (!items.length) return "";
    const preview = items.map((i) => i.title).join(" · ");
    const tipCount = items.reduce((n, i) => n + (i.tips ? i.tips.length : 0), 0);
    return `
    <details class="support-section">
      <summary>
        <span class="ss-ic">${icon(c.icon)}</span>
        <span class="ss-body">
          <span class="ss-name">${c.cat}</span>
          <span class="ss-preview">${preview}</span>
        </span>
        <span class="count" title="${tipCount} practical tip${tipCount === 1 ? "" : "s"}">${tipCount}</span>
        <span class="ss-chev">${icon("arrowRight")}</span>
      </summary>
      <div class="support-list">${items.map(renderSupportCard).join("")}</div>
    </details>`;
  }).join("");
  return `
  <div class="supports-area">
    <h2 class="supports-heading">${t("supports.heading")}</h2>
    <p class="supports-sub">${t("supports.sub")}</p>
    <div class="supports-hook">
      <span class="sh-num" aria-hidden="true">${totalTips}</span>
      <p>practical ideas matched to ${who().poss === "your" ? "your" : poss()} answers.
        <b>Some can be tried without an application</b>; linked services may still have
        intake steps, costs or wait lists. Start with one manageable step.</p>
    </div>
    ${sections}
  </div>`;
}

/* human-help directory — real orgs that help people GET the benefits */
let helpKind = "";      // full-help-list filters, in memory only
let helpWay = "";
let helpProvince = null;  // null uses the answer; "" shows all locations. Never saved.
let helpCanGoBack = false;

function renderHelpDirectory(province = answers.province, standalone = false) {
  if (typeof HELP_ORGS === "undefined" || !HELP_ORGS.length) return "";
  const F = AbilityFinderFreeHelp;
  const shown = HELP_ORGS.filter((o) => coverageApplies(o, province));
  const territories = TERRITORY_CODES.filter(code => HELP_ORGS.some(o => hasCoverage(o, code) && !hasCoverage(o, "CA")));
  const places = [...COVERED_PROVINCES.filter(code => !TERRITORY_CODES.includes(code)), ...territories];
  const selection = places.includes(province) ? province : knownDirectoryPlace(province) || province === "CA" ? "CA" : "";
  const option = (code, label) => `<option value="${code}"${code === selection ? " selected" : ""}>${label}</option>`;
  const match = (o, kind, way) => (!kind || F.kindsOf(o).includes(kind)) && (!way || F.waysOf(o).includes(way));
  const ctx = { t, lang: LANG, today: isoToday() };
  const button = (group, value, label) => {
    const n = shown.filter((o) => (group === "kind" ? match(o, value, helpWay) : match(o, helpKind, value))).length;
    const on = (group === "kind" ? helpKind : helpWay) === value;
    return `<button type="button" class="fh-filter" data-fh-filter="${group}" data-value="${value}" aria-pressed="${on}">${label} <span class="fh-count">${n}</span></button>`;
  };
  // Province first, then Canada-wide.
  const nationwide = (o) => Number(o.coverage.includes("CA"));
  const sections = HELP_CATEGORIES.map((c) => {
    const orgs = shown.filter((o) => o.cat === c.cat).sort((a, z) => nationwide(a) - nationwide(z));
    if (!orgs.length) return "";
    return `
    <div class="help-group"${orgs.some((o) => match(o, helpKind, helpWay)) ? "" : " hidden"}>
      <div class="help-group-h">
        <span class="hg-ic">${icon(c.icon)}</span>
        <span class="hg-text"><b>${t(`fh.cat.${c.key}`)}</b><span class="hg-blurb">${t(`fh.blurb.${c.key}`)}</span></span>
      </div>
      <div class="help-list">${orgs.map((o) => (match(o, helpKind, helpWay) ? F.cardHtml(o, ctx) : F.cardHtml(o, ctx).replace('<div class="help-card"', '<div class="help-card" hidden'))).join("")}</div>
    </div>`;
  }).join("");
  const H = standalone ? "h1" : "h2";
  return `
  <div class="help-area" data-province="${province || ""}">
    <${H} class="supports-heading">${icon("help")} ${t("fh.page.title")}</${H}>
    <p class="supports-sub">${t("fh.page.lede")}</p>
    <p class="supports-sub">${t("fh.page.unpublished")}</p>
    ${knownDirectoryPlace(province) || province === "CA" ? `<p class="supports-sub">${directoryScope(shown, province)}</p>` : ""}
    ${standalone ? `<label class="fh-province">${t("fh.page.province")} <select data-fh-province>${option("", t("fh.page.all"))}${option("CA", t("l2d.canadaWide"))}${places.map(code => option(code, v2PlaceName(code))).join("")}</select></label>` : ""}
    <div class="fh-filters" role="group" aria-label="${t("fh.filter.kind")}">${F.KINDS.map((k) => button("kind", k, t(`fh.kind.${k}`))).join("")}</div>
    <div class="fh-filters" role="group" aria-label="${t("fh.filter.way")}">${F.WAYS.map((w) => button("way", w, t(`fh.f.${w}`))).join("")}</div>
    <p class="fh-none" role="status"${shown.some((o) => match(o, helpKind, helpWay)) ? " hidden>" : `>${t("fh.page.none")}`}</p>
    ${sections}
  </div>`;
}

/* Filters hide cards in place, so keyboard focus stays on the button. */
function applyHelpFilters(area) {
  const has = (card, name, value) => !value || card.dataset[name].split(" ").includes(value);
  const cards = [...area.querySelectorAll(".help-card")];
  cards.forEach((card) => { card.hidden = !(has(card, "kinds", helpKind) && has(card, "ways", helpWay)); });
  area.querySelectorAll(".help-group").forEach((group) => { group.hidden = !group.querySelector(".help-card:not([hidden])"); });
  area.querySelectorAll("[data-fh-filter]").forEach((button) => {
    const kind = button.dataset.fhFilter === "kind";
    button.setAttribute("aria-pressed", String((kind ? helpKind : helpWay) === button.dataset.value));
    button.querySelector(".fh-count").textContent = cards.filter((card) => has(card, "kinds", kind ? button.dataset.value : helpKind) && has(card, "ways", kind ? helpWay : button.dataset.value)).length;
  });
  const none = area.querySelector(".fh-none");
  const empty = !cards.some((card) => !card.hidden);
  none.hidden = !empty;
  none.textContent = empty ? t("fh.page.none") : "";
}

function renderFreeHelpPage() {
  const province = helpProvince ?? answers.province ?? "";
  const back = (cls = "") => `<button class="back-link${cls}" type="button" data-fh-back>${icon("arrowLeft")} ${t("fh.page.back")}</button>`;
  return `<section class="legal freehelp-page">${back()}
    ${renderHelpDirectory(province || null, true)}
    ${back(" bottom")}</section>`;
}

function openFreeHelpPage(province) {
  helpProvince = province || null;
  helpKind = "";
  helpWay = "";
  helpCanGoBack = true;
  helpTopic = "free-help";
  setState("help");
}

if (typeof document !== "undefined" && document.addEventListener) {
  document.addEventListener("click", (event) => {
    const filter = event.target.closest?.("[data-fh-filter]");
    if (filter) {
      const value = filter.getAttribute("aria-pressed") === "true" ? "" : filter.dataset.value;
      if (filter.dataset.fhFilter === "kind") helpKind = value; else helpWay = value;
      // Safari does not focus a clicked button by itself.
      filter.focus({ preventScroll: true });
      applyHelpFilters(filter.closest(".help-area"));
      return;
    }
    const more = event.target.closest?.("[data-more-help]");
    if (more) {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      openFreeHelpPage(more.dataset.moreHelp);
      return;
    }
    if (event.target.closest?.("[data-fh-back]")) {
      if (helpCanGoBack) window.history.back(); else setState("landing");
    }
  });
  document.addEventListener("change", (event) => {
    if (!event.target.matches?.("[data-fh-province]")) return;
    helpProvince = event.target.value;
    // "All provinces" must not fall back to the answered province.
    document.querySelector(".freehelp-page .help-area").outerHTML = renderHelpDirectory(helpProvince || null, true);
    document.querySelector("[data-fh-province]").focus();
  });
}

/* The compact "Help with this" expander under a guide. */
/* The inside of the guide's "Free help near you" row. */
function freeHelpBody(b) {
  if (typeof AbilityFinderFreeHelp === "undefined" || typeof HELP_ORGS === "undefined") return "";
  const province = TERRITORY_CODES.includes(answers.province) ? answers.province : benefitProvince(b) || answers.province || null;
  return AbilityFinderFreeHelp.guideBody(b, { province, orgs: HELP_ORGS, t, lang: LANG, today: isoToday(), app: true });
}

/* Charitable funding is not a government entitlement. These matches use only
   explicit directory rules and are deliberately phrased as leads to check. */
function grantMatchesAnswers(grant) {
  if (!grant || grant.matchOnResults === false || !coverageApplies(grant, resultsDirectoryPlace())) return false;
  const age = answers.ageBand;
  const childProfile = answers.forWho === "child" || ["under6", "6to11", "12to15", "16to17"].includes(age);
  if (grant.audience === "children" && !childProfile) return false;
  if (grant.audience === "adults" && childProfile) return false;
  if (grant.ageBands && grant.ageBands.length && !grant.ageBands.includes(age)) return false;
  if (grant.disabilities && grant.disabilities.length && !grant.disabilities.some((d) => hasDisability(d))) return false;
  if (grant.situations && grant.situations.length && !grant.situations.some((s) => answers.situation.includes(s))) return false;
  if (grant.functionalNeeds && grant.functionalNeeds.length && !grant.functionalNeeds.some((need) => hasFunctionalNeed(need))) return false;
  if (grant.cities && grant.cities.length && !grant.cities.includes(answers.city)) return false;
  if (grant.lowIncome && answers.income === "high") return false;
  return true;
}

function renderMatchedGrants() {
  const missing = !ROUTE_FILES["grants-data.js"].ready();
  const directory = typeof GRANTS_DIRECTORY !== "undefined" && Array.isArray(GRANTS_DIRECTORY)
    ? GRANTS_DIRECTORY
    : [];
  const grants = directory.filter(grantMatchesAnswers);
  const cards = grants.map((grant) => `<article class="result-grant" data-result-grant="${ttsEscape(grant.id)}">
    <div><span class="program-kind charity">Charitable fund</span><h3>${ttsEscape(grant.name)}</h3>
    <p>${ttsEscape(grant.offers)}</p><small>${ttsEscape(grant.org)} · ${coverageLabel(grant)}</small></div>
    <a class="apply" href="${ttsEscape(grant.url)}" target="_blank" rel="noopener noreferrer">Check full rules ${icon("external")}</a>
  </article>`).join("");
  return `<section class="matched-grants" aria-labelledby="matched-grants-title">
    <p class="section-label">Separate from government programs</p>
    <h2 id="matched-grants-title">Charitable funds worth checking</h2>
    ${missing ? `<div class="callout packs-missing" role="note" data-missing-grants${LANG === "fr" ? ' lang="fr"' : ""}><div><p>${t("grants.notLoaded")}</p><button class="btn btn-secondary" type="button" data-pack-retry>${t("load.retry")}</button></div></div>` : `
    <p>${grants.length ? "These leads fit the broad answers you gave, but charities use their own detailed rules, budgets and deadlines." : "No charitable fund in the current directory closely matched every broad answer you gave. The full directory may still contain a diagnosis-specific or local fund the questionnaire cannot safely identify."} These are not confirmed eligibility and are not included in the benefit count above.</p>`}
    ${grants.length ? `<div class="result-grants-grid">${cards}</div>` : ""}
    <button class="linklike" type="button" data-info-nav="grants">Browse the full grants and charitable funds directory ${icon("arrowRight")}</button>
  </section>`;
}

function resultsBlurb(readyN, almostN) {
  return t("res.acknowledgement");
}

// Copy only: keep match statuses separate from user-recorded application progress.
function matchStatusLabel(status) {
  return t(status === "ready" ? "grp.ready" : status === "almost" ? "grp.almost" : "nm.summary");
}
function matchStatusNote(status) {
  return status === "ready" ? `<p class="match-note">${t("det.eligible")}</p>` : "";
}

function groupTitle(kind, ic, text, count) {
  return `<div class="group-title ${kind}"><span class="gi">${icon(ic)}</span>${text}<span class="count">${count}</span></div>`;
}

/* Program type says what a result actually is. This avoids presenting a tax
   credit, funded service, transit pass and charitable fund as the same thing. */
const PROGRAM_TYPES = [
  { key: "income", label: "Income benefits", badge: "Income benefit", fr: ["Prestations de revenu", "Prestation de revenu"], icon: "money" },
  { key: "tax", label: "Tax credits & deductions", badge: "Tax credit/deduction", fr: ["Crédits et déductions d’impôt", "Crédit ou déduction d’impôt"], icon: "check" },
  { key: "grant", label: "Government grants & bursaries", badge: "Government grant/bursary", fr: ["Subventions et bourses publiques", "Subvention ou bourse publique"], icon: "education" },
  { key: "service", label: "Funded services & supports", badge: "Funded service/support", fr: ["Services et soutiens financés", "Service ou soutien financé"], icon: "family" },
  { key: "health", label: "Health & equipment coverage", badge: "Health/equipment coverage", fr: ["Santé et équipement couverts", "Santé ou équipement couvert"], icon: "health" },
  { key: "discount", label: "Discounts, passes & permits", badge: "Discount/pass/permit", fr: ["Rabais, laissez-passer et permis", "Rabais, laissez-passer ou permis"], icon: "transit" },
  { key: "loan", label: "Loans & loan forgiveness", badge: "Loan/loan forgiveness", fr: ["Prêts et remises de prêt", "Prêt ou remise de prêt"], icon: "scale" },
  { key: "savings", label: "Savings plans", badge: "Savings plan", fr: ["Régimes d’épargne", "Régime d’épargne"], icon: "key" },
];
/* Programs whose category and payment kind alone would give the wrong label. */
const TYPE_BY_ID = {
  rdsp: "savings", "cwb-disability": "tax",
  "on-trillium-benefit": "tax", "sk-low-income-tax-credit": "tax", "mb-primary-caregiver-tax-credit": "tax", "nb-seniors-home-renovation-credit": "tax",
  "ns-affordable-living-tax-credit": "tax", "qc-credit-solidarite": "tax", "qc-prime-travail-adaptee": "tax", "qc-credit-personne-aidante": "tax",
  "qc-deficience-grave-prolongee": "tax", "qc-credit-maintien-domicile": "tax",
  "bc-autism-funding-under-6": "grant", "bc-autism-funding-6-18": "grant", "sk-autism-individualized-funding": "grant", "pe-autism-funding": "grant",
  "ns-harp": "grant", "ns-direct-family-support-children": "grant", "ns-seniors-property-tax-rebate": "grant", "sk-active-families-benefit": "grant",
  "qc-artistes-handicap": "grant", "qc-prets-bourses-dfm": "service", "pe-severe-permanent-disability-benefit": "loan", "nt-mobility-modifications": "loan", "nt-seniors-home-repair": "loan", "nt-seniors-aging-in-place": "loan", "nu-home-renovation": "loan", "nt-child-benefit": "income", "nu-child-benefit": "income", "ns-student-loan-forgiveness-disabilities": "loan", "ab-sharp": "loan", "qc-prestations-speciales": "grant",
  "nb-childcare-assistance": "service", "ns-child-care-subsidy": "service", "pe-child-care-subsidy": "service", "nl-child-care-subsidy": "service",
  "on-odsp-employment-supports": "service", "bc-pwd-designation": "service", "bc-work-able-internship": "service", "qc-supplement-loyer": "service", "qc-hlm": "service",
  "qc-objectif-emploi": "income",
  "sk-sail": "health", "ns-seniors-wheelchair-loan": "health", "qc-triporteurs": "health", "qc-ambulateurs": "health", "qc-tricycles": "health", "qc-aides-communication": "health",
};
/* Rides you book are a service. Cheaper fares, free-ride passes and cards are the discount type. */
const RIDE_SERVICE = /paratransit|para-transit|access-(?:a-bus|transit)|accessible-transit|adaptive-transit|specialized-(?:transit|services)|mobility(?:plus|-services)|handydart|handi-(?:bus|van)|flexgo-plus|transit-plus|gova-plus|lift-plus|parabus|gobus|sunshine-bus|freedom-express|pat-and-the-elephant|transport-adapte|vegreville-transportation|cbt-link/;
function benefitType(b) {
  if (TYPE_BY_ID[b.id]) return TYPE_BY_ID[b.id];
  if (RIDE_SERVICE.test(b.id)) return "service";
  const kind = (BENEFIT_VALUES[b.id] || {}).kind;
  const category = (b.category || "").toLowerCase();
  if (kind === "taxCredit") return "tax";
  if (category === "income support") return "income";
  if (/grant|bursary/i.test(b.name || "")) return "grant";
  if (kind === "coverage" || category.includes("equipment") || category.startsWith("health")) return "health";
  if (kind === "grant") return category.startsWith("money") ? "income" : "grant";
  if (kind === "discount" || /transit|parking|recreation|getting around|tax/.test(category)) return "discount";
  // Getting in, getting there and parking are passes; everything else you "get access to" is a service.
  if (kind === "access") return category === "daily living supports" && /transit|transport|access-a-bus|handi-van|bus-pass|parking|stationnement|accompagnement|id-card/.test(b.id) ? "discount" : "service";
  return kind === "services" ? "service" : "income";
}

/* The browse directory keeps the broader topic filters people already know;
   result cards and grouping use the more precise program taxonomy above. */
const THEMES = [
  { key: "money", label: "Money & income", icon: "money" },
  { key: "health", label: "Health & equipment", icon: "health" },
  { key: "getting-around", label: "Getting around", icon: "transit" },
  { key: "employment", label: "Work & employment", icon: "working" },
  { key: "education", label: "Education", icon: "education" },
  { key: "family", label: "Family & daily living", icon: "family" },
];
function benefitTheme(b) {
  const c = (b.category || "").toLowerCase();
  if (c.includes("money") || c.includes("income") || c.includes("tax") || c.includes("savings")) return "money";
  if (c.includes("employ") || c.includes("work")) return "employment";
  if (c.includes("education")) return "education";
  if (c.includes("health") || c.includes("equipment")) return "health";
  if (c.includes("getting around") || c.includes("recreation") || c.includes("transit") || c.includes("parking")) return "getting-around";
  return "family";
}
function benefitTypeLabel(b) {
  const type = PROGRAM_TYPES.find((entry) => entry.key === benefitType(b));
  if (!type) return LANG === "fr" ? "Programme public" : "Government program";
  return LANG === "fr" ? type.fr[1] : type.badge;
}
/* One colour and icon per kind of program, one colour per level of government. The words always say it too. */
function typeBadge(b) {
  const type = PROGRAM_TYPES.find((entry) => entry.key === benefitType(b));
  return `<span class="program-kind ${benefitType(b)}">${type ? icon(type.icon) : ""}${benefitTypeLabel(b)}</span>`;
}
const PROVINCE_LEVELS = new Map([["Alberta", "Alberta"], ["British Columbia", "Colombie-Britannique"], ["Manitoba", "Manitoba"], ["New Brunswick", "Nouveau-Brunswick"],
  ["Newfoundland and Labrador", "Terre-Neuve-et-Labrador"], ["Nova Scotia", "Nouvelle-Écosse"], ["Ontario", "Ontario"], ["Prince Edward Island", "Île-du-Prince-Édouard"], ["Quebec", "Québec"], ["Saskatchewan", "Saskatchewan"], ["Yukon", "Yukon"], ["Northwest Territories", "Territoires du Nord-Ouest"], ["Nunavut", "Nunavut"]]);
function levelBadge(b) {
  const tone = b.level === "Federal" ? "federal" : PROVINCE_LEVELS.has(b.level) ? "provincial" : "local";
  const name = LANG !== "fr" ? b.level : tone === "federal" ? "Fédéral" : b.level === "Your community" ? "Votre collectivité" : PROVINCE_LEVELS.get(b.level) || b.level;
  return `<span class="tag lvl lvl-${tone}">${name}</span>`;
}

/* G1 "Programs to check": full cards, already in evidence order (ready first,
   then fewer unmet checks, then name). "By category" regroups the same G1
   items by program type; it never pulls in G2/G3 items. No rank badges: the
   order is not an editorial priority. */
function renderMatchedGroups(ready, almost) {
  const g1 = [...ready, ...almost];
  if (!g1.length) return "";
  let h = `<section class="result-group result-group-main" aria-labelledby="g1-title">
    <h2 class="result-group-h" id="g1-title">${t("grp.g1")} (${g1.length})</h2>`;
  if (groupMode === "category") {
    h += PROGRAM_TYPES.map((th) => {
      const items = g1.filter((e) => benefitType(e.b) === th.key);
      if (!items.length) return "";
      return groupTitle(th.key, th.icon, LANG === "fr" ? th.fr[0] : th.label, items.length) +
        `<div class="benefits-grid">${items.map((e) => benefitCard(e.b, e.r)).join("")}</div>`;
    }).join("");
  } else {
    if (ready.length) {
      h += groupTitle("ready", "check", t("grp.ready"), ready.length) + matchStatusNote("ready");
      h += `<div class="benefits-grid">${ready.map((e) => benefitCard(e.b, e.r)).join("")}</div>`;
    }
    if (almost.length) {
      const isPrimary = !ready.length;
      h += groupTitle(`almost${isPrimary ? " primary" : ""}`, "key", t(isPrimary ? "grp.almostOnly" : "grp.almost"), almost.length);
      h += `<div class="benefits-grid">${almost.map((e) => benefitCard(e.b, e.r)).join("")}</div>`;
    }
  }
  return h + "</section>";
}

/* a compact "where am I" strip above the results (only shows active stages) */
/* ── Reminders as a calendar file ─────────────────────────────────────────────
   The 14-list asked for renewal reminders. Doing that with email/SMS would mean
   storing an address — i.e. holding disability data about an identifiable
   person, breaking the promise on the landing page, for the one population that
   can least afford a breach. A downloaded .ics needs no account, no address, no
   server: the visitor's own calendar does the reminding, offline, forever, even
   if this site disappears. */

/** "8–20 weeks" → 140 days. "at tax time" → null (we will not invent a date). */
function waitToDays(wait) {
  const s = String(wait || "").toLowerCase();
  if (/[;]|\b(?:days?|if|unless|after)\b/.test(s) || (s.match(/weeks?|months?/g) || []).length !== 1) return null;
  const range = /(\d+)\s*(?:[–-]|to)\s*(\d+)\s*(week|month)/.exec(s);
  const single = /~?\s*(\d+)\s*(week|month)/.exec(s);
  const m = range ? { n: +range[2], unit: range[3] } : single ? { n: +single[1], unit: single[2] } : null;
  if (!m) return null; // "at tax time", "next CCB payment", "same day to open"…
  return m.unit === "month" ? m.n * 31 : m.n * 7;
}

const icsDate = (d) =>
  `${d.getFullYear()}${String(d.getMonth() + 1).padStart(2, "0")}${String(d.getDate()).padStart(2, "0")}`;

const icsUtcTimestamp = (d) =>
  `${d.getUTCFullYear()}${String(d.getUTCMonth() + 1).padStart(2, "0")}${String(d.getUTCDate()).padStart(2, "0")}` +
  `T${String(d.getUTCHours()).padStart(2, "0")}${String(d.getUTCMinutes()).padStart(2, "0")}${String(d.getUTCSeconds()).padStart(2, "0")}Z`;

function addCalendarDays(date, days) {
  const result = new Date(date);
  result.setDate(result.getDate() + days);
  return result;
}

/** RFC 5545 TEXT escaping — a stray comma silently corrupts the file otherwise. */
const icsEsc = (s) =>
  String(s).replace(/\\/g, "\\\\").replace(/;/g, "\\;").replace(/,/g, "\\,").replace(/\r?\n/g, "\\n");

/**
 * Fold to 75 OCTETS, continuation lines start with a space (RFC 5545 §3.1).
 *
 * Octets, not characters: our own data is full of en/em dashes ("8–20 weeks"),
 * which are 3 bytes each in UTF-8 — a 75-character line can be 79 bytes. Also
 * never splits mid-character, which would corrupt the file.
 */
function icsFold(line) {
  const enc = new TextEncoder();
  if (enc.encode(line).length <= 75) return line;
  const out = [];
  let cur = "";
  let limit = 75; // continuation lines lose one octet to the leading space
  for (const ch of line) {
    if (enc.encode(cur + ch).length > limit) {
      out.push(cur);
      cur = ch;
      limit = 74;
    } else {
      cur += ch;
    }
  }
  if (cur) out.push(cur);
  return out[0] + (out.length > 1 ? "\r\n " + out.slice(1).join("\r\n ") : "");
}

function buildCalendarIcs(events, now = new Date()) {
  const stamp = icsUtcTimestamp(now);
  // Seconds since 2020 keep SEQUENCE inside RFC 5545’s signed integer range.
  const sequence = Math.max(0, Math.floor((now.getTime() - Date.UTC(2020, 0)) / 1000));
  const lines = [
    "BEGIN:VCALENDAR",
    "VERSION:2.0",
    "PRODID:-//AbilityFinder//Reminders//EN",
    "CALSCALE:GREGORIAN",
    "METHOD:PUBLISH",
  ];
  for (const e of events) {
    lines.push(
      "BEGIN:VEVENT", `UID:${e.uid}`, `DTSTAMP:${stamp}`,
      `SEQUENCE:${sequence}`, `LAST-MODIFIED:${stamp}`,
      `DTSTART;VALUE=DATE:${icsDate(e.date)}`,
      `DTEND;VALUE=DATE:${icsDate(addCalendarDays(e.date, 1))}`,
      icsFold(`SUMMARY:${icsEsc(e.summary)}`),
      icsFold(`DESCRIPTION:${icsEsc(e.desc)}`),
      "TRANSP:TRANSPARENT"
    );
    for (const trigger of e.alarms || ["PT9H"]) lines.push(
      "BEGIN:VALARM", `TRIGGER:${trigger}`, "ACTION:DISPLAY",
      icsFold(`DESCRIPTION:${icsEsc(e.summary)}`), "END:VALARM"
    );
    lines.push("END:VEVENT");
  }
  lines.push("END:VCALENDAR");
  return lines.join("\r\n") + "\r\n";
}

function benefitDateEvent(b, entry) {
  const official = resolveUrl(b.applyUrl || b.source);
  return {
    uid: `date-${b.id}-${entry.purpose || entry.kind}@abilityfinder.ca`,
    date: localDateFromIso(entry.date),
    summary: `${entry.label}: ${b.name}`,
    desc: `${entry.text} Official page: ${official}`,
    alarms: ["-P6DT15H", "PT9H"],
  };
}
function buildBenefitDateIcs(b, entry, now = new Date()) {
  return buildCalendarIcs([benefitDateEvent(b, entry)], now);
}
function downloadBenefitDate(id, index) {
  const b = BENEFITS.find((item) => item.id === id);
  const entry = b && BENEFIT_DATES[id] && BENEFIT_DATES[id][index];
  if (!b || !entry || !benefitDateCalendarEligible(entry)) return false;
  const blob = new Blob([buildBenefitDateIcs(b, entry)], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = `abilityfinder-${id}-date.ics`;
  document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return true;
}

function buildReminderIcs() {
  const now = new Date();
  const events = [];
  const addDays = (n) => addCalendarDays(now, n);

  // Follow-ups for anything submitted / waiting, dated from the benefit's own
  // published wait. Only where that wait is actually a duration.
  for (const b of BENEFITS) {
    const stage = progress[b.id];
    if (stage !== "submitted" && stage !== "waiting") continue;
    const meta = BENEFIT_META[b.id];
    const check = AbilityFinderApplications.checkIn(progressDates[b.id], meta?.followUp, waitToDays(meta?.wait));
    if (!check) continue;
    const sentOn = localDateFromIso(progressDates[b.id]);
    let due = localDateFromIso(check);
    // Already overdue: remind tomorrow rather than in the past (a follow-up due today stays today).
    if (icsDate(due) < icsDate(now)) due = addDays(1);
    const phone = (b.detail && b.detail.phone) ? ` You can call: ${b.detail.phone}.` : "";
    events.push({
      uid: `followup-${b.id}@abilityfinder.ca`,
      date: due,
      summary: `Follow up: ${b.name}`,
      desc:
        `You submitted this on ${sentOn.toLocaleDateString("en-CA")}. ` +
        `The usual wait is ${meta.wait.replace(/\.$/, "")}. ` +
        [checkInNotes(meta.followUp), meta.followUp?.action || "If you have not heard back, check with the program."].filter(Boolean).join(" ") + phone,
    });
  }

  // Renewals of approved programs: one on the person's reminder date, one on the date.
  const today = isoToday();
  for (const b of BENEFITS) {
    const rule = BENEFIT_RENEWALS[b.id];
    if (!rule || progress[b.id] !== "approved") continue;
    const { state, date, remindOn } = AbilityFinderApplications.renewalFor(rule, renewals[b.id], now);
    if (state !== "ahead" && state !== "soon") continue;
    const tomorrow = addDays(1);
    const remind = remindOn < today ? tomorrow : localDateFromIso(remindOn);
    const source = rule.kind === "yearly" ? "yearly" : rule.kind === "own-year" ? "year" : "date";
    const desc = `${t(`renew.ics.${source}`).replace("{date}", rule.kind === "own-year" ? date.slice(0, 4) : appsDay(date))} ${t("renew.ics.page")} ${rule.source}`;
    if (icsDate(remind) < icsDate(localDateFromIso(date))) {
      events.push({ uid: `renewal-remind-${b.id}@abilityfinder.ca`, date: remind, summary: `${t("renew.ics.remind")}: ${b.name}`, desc });
    }
    events.push({ uid: `renewal-date-${b.id}@abilityfinder.ca`, date: localDateFromIso(date), summary: `${t("renew.ics.on")}: ${b.name}`, desc });
  }

  // Amounts and rules change every year; a yearly nudge costs nothing.
  events.push({
    uid: `recheck-benefits@abilityfinder.ca`,
    date: addDays(365),
    summary: "Re-check your disability benefits (AbilityFinder)",
    desc:
      "Benefit amounts and income rules change most years, and new programs appear. " +
      "Re-run the questions at https://abilityfinder.ca to see if anything changed for you.",
  });

  // Exact, non-conflicting dates for every program the person has chosen to track.
  for (const b of BENEFITS) {
    if (!progress[b.id] || !STAGE[progress[b.id]]) continue;
    for (const entry of BENEFIT_DATES[b.id] || []) {
      if (benefitDateUpcoming(entry, now) && benefitDateCalendarEligible(entry)) events.push(benefitDateEvent(b, entry));
    }
  }

  return { ics: buildCalendarIcs(events, now), count: events.length };
}

function calendarDownloadMessage(n) {
  return t(n === 1 ? "apps.added.one" : "apps.added.other").replace("{n}", n);
}
function downloadReminders() {
  const { ics, count } = buildReminderIcs();
  const blob = new Blob([ics], { type: "text/calendar;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = "abilityfinder-reminders.ics";
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 60000);
  return count;
}

function trackerSummary(matched) {
  const counts = {};
  matched.forEach((e) => { const s = progress[e.b.id]; if (s && STAGE[s]) counts[s] = (counts[s] || 0) + 1; });
  const active = STAGES.filter((s) => counts[s.key]);
  if (!active.length) return "";
  const pills = active
    .map((s) => `<span class="ts-pill ${s.cls}">${icon(s.ic)}<b>${counts[s.key]}</b> ${s.short}</span>`)
    .join("");
  const waitingCount = (counts.submitted || 0) + (counts.waiting || 0);
  const remindLbl = waitingCount
    ? "Remind me to follow up"
    : "Add a yearly re-check to my calendar";
  return `<div class="tracker-summary" aria-label="Your application progress">
    <span class="ts-lbl">${icon("compass")} Your progress</span>${pills}
    <button class="ts-open" id="tsApps" type="button">${icon("list")} ${t("apps.open")}</button>
    <button class="ts-remind" id="tsRemind" type="button">${icon("clock")} ${remindLbl}</button>
  </div>`;
}

function setStage(id, value) {
  if (value && STAGE[value]) {
    progress[id] = value;
    progressLog[id] = AbilityFinderState.appendProgressLog(progressLog[id], value, isoToday());
  } else {
    delete progress[id];
    delete progressLog[id];
    delete renewals[id];
  }
  // First time it is marked as sent: assume today, editable right below the select.
  if (SUBMITTED_STAGES.has(progress[id])) { if (!progressDates[id]) progressDates[id] = isoToday(); }
  else delete progressDates[id];
  notifyStateChange("progress-change");
}
const stageLabel = (key) => t(`stage.${key || "none"}`);

/* per-card progress control: pick a stage from Not started → Approved/Denied */
function statusControl(b) {
  const cur = progress[b.id] || "";
  const st = STAGE[cur];
  const opts = `<option value="">${stageLabel("")}</option>` +
    STAGES.map((s) => `<option value="${s.key}"${cur === s.key ? " selected" : ""}>${stageLabel(s.key)}</option>`).join("");
  // Once submitted, the person can record (or correct) the day it went in; reminders count from it.
  const dated = SUBMITTED_STAGES.has(cur)
    ? `<label class="track-date"><span>${t("track.submittedOn")}</span><input type="date" data-track-date="${b.id}" value="${progressDates[b.id] || ""}" max="${isoToday()}" aria-label="${reqEscape(t("track.submittedAria").replace("{name}", b.name))}"></label>`
    : "";
  return `<span class="track ${st ? st.cls : "none"}">
    <span class="track-ic" aria-hidden="true">${icon(st ? st.ic : "bookmark")}</span>
    <select class="track-sel" data-track="${b.id}" aria-label="${reqEscape(t("track.aria").replace("{name}", b.name))}">${opts}</select>
  </span>${dated}`;
}

// Display-only requirements helpers. Never use actor metadata in eligibility.
function reqEscape(value) {
  return String(value).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
}
function reqCount(n) {
  return t(n === 1 ? "req.count.one" : "req.count.other").replace("{n}", n);
}
/* The headings follow the page language; each requirement list is lang="en"; a gate written in French
   (Québec route gates carry lang: "fr") marks its own item. */
function needLang(n) {
  return n && n.lang && n.lang !== "en" ? ` lang="${n.lang}"` : "";
}
function residencyEditButton(need) {
  return need.editResidency ? ` <button class="linklike req-edit-location" data-edit="${visibleSteps().findIndex(step => step.id === "residency")}" type="button">${t("req.editLocation")}</button>` : "";
}
function reqPrint(needs) {
  return needs.length ? `<section><h2>${t("req.heading")}</h2><ul lang="en">${needs.map(n => `<li${needLang(n)}>${reqEscape(n.text)}</li>`).join("")}</ul></section>` : "";
}
function renderRequirements(b, needs, surface = "detail", nextAction = null) {
  const heading = reqEscape(`req-${surface}-${b.id}`);
  const level = surface === "inline" ? 4 : 2;
  const groups = ["you", "professional", "program", "shared", "other"];
  const groupFor = n => !n.short ? "other" : n.who.length > 1 ? "shared" : n.who[0];
  const ordered = groups.flatMap(g => needs.filter(n => groupFor(n) === g));
  const migrated = ordered.filter(n => n.short);
  const direct = migrated.length === 1 && migrated[0].short === migrated[0].text;
  const action = n => n.action && !(n.action.url === nextAction?.action.url && n.action.text === nextAction?.action.text)
    ? `<a class="req-action" lang="en" href="${reqEscape(n.action.url)}" target="_blank" rel="noopener noreferrer" data-ext>${reqEscape(n.action.text)}</a>` : "";
  return `<section class="side-next req-checks" aria-labelledby="${heading}">
    <h${level} id="${heading}" tabindex="-1">${t("req.heading")}</h${level}>
    <p class="req-context">${t("req.context")}</p>
    <div data-fact-requirements="${b.id}">${groups.map(g => {
      const rows = ordered.filter(n => groupFor(n) === g);
      return rows.length ? `<div class="req-group${g === "other" ? " req-fallback" : ""}"><h${level + 1} class="req-group-title">${t(`req.${g}`)}</h${level + 1}><ul class="req-list" lang="en">${rows.map(n => `<li class="req-cue" data-req-key="${reqEscape(n.key)}"${needLang(n)}>${reqEscape(n.short || n.text)}${residencyEditButton(n)}${!n.short || direct ? action(n) : ""}</li>`).join("")}</ul></div>` : "";
    }).join("")}
    ${migrated.length && !direct ? `<details class="req-full"><summary>${reqEscape(t("req.full").replace("{name}", () => b.name))}</summary><ol class="req-full-list" lang="en">${migrated.map(n => `<li data-req-key="${reqEscape(n.key)}"${needLang(n)}><p class="req-cue">${reqEscape(n.short)}</p><p class="req-wording">${reqEscape(n.text)}</p>${action(n)}</li>`).join("")}</ol></details>` : ""}
  </div>${factChecks(b, surface)}</section>`;
}
function reqPreview(b, needs) {
  const shown = [...needs.filter(n => n.editResidency), ...needs.filter(n => n.short && !n.editResidency)].slice(0, 3);
  if (needs.length === 1 && !needs[0].short && [...needs[0].text].length <= 120) shown.push(needs[0]);
  const more = needs.length - shown.length;
  const slug = b.id.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
  return `<section class="needs req-preview" aria-labelledby="req-card-${reqEscape(b.id)}"><h4 class="needs-h" id="req-card-${reqEscape(b.id)}">${t("req.heading")}</h4><div data-fact-requirements="${b.id}"><p class="req-count">${reqCount(needs.length)}</p>${shown.length ? `<ul class="req-list" lang="en">${shown.map(n => `<li class="req-cue"${needLang(n)}>${reqEscape(n.short || n.text)}${residencyEditButton(n)}</li>`).join("")}</ul>` : ""}${more ? `<p class="req-other">${t("req.otherChecks").replace("{n}", more)}</p>` : ""}<a class="req-guide-link js-req-guide" href="/guides/${reqEscape(slug)}" data-id="${reqEscape(b.id)}">${reqEscape(t("req.guide").replace("{name}", () => b.name))}</a></div>${factChecks(b, "card")}</section>`;
}

function factChecks(b, surface) {
  const gates = AbilityFinderState.FACT_REGISTRY[b.id];
  if (!gates || !wizardDone() || evaluate(b).status === "no") return "";
  return `<details class="fact-checks" lang="en" data-fact-checks="${b.id}"><summary>Check this fact (optional)</summary>
    ${answers.forWho !== "self" ? "<p>Answer about the person this benefit is for.</p>" : ""}
    <p>Tell us only yes, no, or not sure. Do not enter any ID numbers. These answers stay on this device. The program still decides.</p>
    ${Object.entries(gates).map(([key, gate]) => `<p>${reqEscape(gate.help.replace(/\byour\b/g, poss()))}</p>${Object.entries(gate.components).map(([component, question]) => {
      const subjectQuestion = question.replace("Are you", who().areQ).replace("approved you", `approved ${subj()}`);
      const name = `fact-${surface}-${b.id}-${key}-${component}`;
      return `<fieldset><legend>${reqEscape(b.name + ": " + subjectQuestion)}</legend>${[ ["yes", "Yes"], ["no", "No"], ["unsure", "Not sure"] ].map(([value, label]) => `<label><input type="radio" name="${name}" data-fact-id="${b.id}" data-fact-gate="${key}" data-fact-component="${component}" value="${value}" ${confirmedFacts[b.id]?.[key]?.components[component] === value ? "checked" : ""}>${label}</label>`).join("")}</fieldset>`;
    }).join("")}`).join("")}
    <button type="button" class="guide-toggle" data-clear-facts="${b.id}">Clear these checks</button>
    <p class="fact-live" role="status" aria-live="polite"></p>
  </details>`;
}
function wireFactChecks() {
  const update = async (id, control, clear = false) => {
    const b = BENEFITS.find(b => b.id === id);
    const before = evaluate(b).status;
    if (clear) delete confirmedFacts[id];
    else {
      const key = control.dataset.factGate;
      const gate = AbilityFinderState.FACT_REGISTRY[id][key];
      confirmedFacts[id] ||= {};
      confirmedFacts[id][key] ||= { version: gate.version, components: {} };
      confirmedFacts[id][key].components[control.dataset.factComponent] = control.value;
    }
    const r = evaluate(b);
    // Never replace the focused control or regroup cards during an answer edit.
    document.querySelectorAll(`[data-fact-status="${id}"]`).forEach(el => {
      el.textContent = matchStatusLabel(r.status);
      el.classList.remove("ready", "almost", "no"); el.classList.add(r.status);
      const parent = el.parentElement;
      parent.querySelectorAll(":scope > .match-note, :scope > .checked-facts-note").forEach(n => n.remove());
      const note = parent.classList.contains("g-match") ? `<p class="match-note">${t(`g2.match.${r.status}`)}</p>` : matchStatusNote(r.status);
      el.insertAdjacentHTML("afterend", note + (r.checkedFacts ? '<p class="checked-facts-note" lang="en">Includes facts you checked on this device.</p>' : ""));
    });
    document.querySelectorAll(`[data-fact-program="${id}"]`).forEach(el => {
      el.classList.remove("ready", "almost", "no"); el.classList.add(r.status);
    });
    if (isDesignV2()) v2RefreshOverview();
    document.querySelectorAll(`[data-fact-requirements="${id}"]`).forEach(el => {
      el.innerHTML = `<p class="req-count">${reqCount(r.needs.length)}</p>${r.needs.length ? `<ul class="req-list">${r.needs.map(n => `<li class="req-cue">${reqEscape(n.text)}</li>`).join("")}</ul>` : ""}`;
    });
    document.querySelectorAll(`[data-fact-checks="${id}"]`).forEach(el => {
      el.querySelectorAll("input").forEach(input => { input.checked = confirmedFacts[id]?.[input.dataset.factGate]?.components[input.dataset.factComponent] === input.value; });
      el.querySelector(".fact-live").textContent = el.contains(control)
        ? before !== "ready" && r.status === "ready" ? "Matches your answers. The program still decides." : before === "ready" && r.status !== "ready" ? "Checks updated." : clear ? "Checks cleared." : ""
        : "";
    });
    const saved = await saveState();
    if (!saved) document.querySelectorAll(`[data-fact-checks="${id}"] .fact-live`).forEach(el => { el.textContent = "Not saved on this device."; });
  };
  document.querySelectorAll("[data-fact-id]").forEach(input => input.addEventListener("change", () => { void update(input.dataset.factId, input); }));
  document.querySelectorAll("[data-clear-facts]").forEach(button => button.addEventListener("click", () => { void update(button.dataset.clearFacts, button, true); }));
}

function benefitCard(b, r, rank) {
  const stage = progress[b.id] || "";
  const rankBadge = rank ? `<span class="rank-badge" title="Our rough order, not official advice">${rank}</span>` : "";
  const needsHtml =
    (r.status === "almost" && r.needs.length) || (r.status !== "no" && AbilityFinderState.FACT_REGISTRY[b.id])
      ? reqPreview(b, r.needs) : "";

  const valueHtml = cardValue(b);
  return `
  <div data-fact-program="${b.id}" class="benefit ${r.status} ${stage ? "stage-" + stage : ""}">
    <div class="benefit-row">
      <div class="benefit-main">
        <div class="top">
          ${isDesignV2() ? `<span class="b-ic" aria-hidden="true">${icon(v2ThemeIcon(benefitTheme(b)))}</span>` : ""}${rankBadge}
          <h3 id="benefit-title-${b.id}"${recAttr(b)}>${b.name}</h3>
          ${typeBadge(b)}
          ${levelBadge(b)}
        </div>
        <span class="tag match-status" data-fact-status="${b.id}">${matchStatusLabel(r.status)}</span>
        ${matchStatusNote(r.status)}${r.checkedFacts ? '<p class="checked-facts-note" lang="en">Includes facts you checked on this device.</p>' : ""}
        ${statusBadge(b)}<p class="summary"${recAttr(b)}>${b.summary}</p>
        ${metaRow(b)}
        ${needsHtml}
      </div>
      <div class="benefit-side">
        <div class="benefit-value">${valueHtml}</div>
        <div class="benefit-actions">
          <button class="apply js-detail" type="button" data-id="${b.id}">${t("guide.how")} ${icon("arrowRight")}</button>
          <button class="guide-toggle" id="guide-toggle-${b.id}" type="button" data-guide-toggle="${b.id}" aria-expanded="${expandedBenefitIds.has(b.id)}" aria-controls="guide-panel-${b.id}">
            <span class="guide-toggle-label">${expandedBenefitIds.has(b.id) ? t("guide.close") : t("guide.full")}</span>
            <span class="guide-toggle-icon" aria-hidden="true">${icon("arrowRight")}</span>
          </button>
          ${statusControl(b)}
        </div>
      </div>
    </div>
    <div class="inline-guide" id="guide-panel-${b.id}" role="region" aria-labelledby="guide-toggle-${b.id} benefit-title-${b.id}" ${expandedBenefitIds.has(b.id) ? "" : "hidden"}>
      ${renderGuideBody(b, r, { inline: true })}
    </div>
  </div>`;
}

/* editable summary of the user's answers */
function valueLabel(step, val) {
  // MUST go through stepOptions(): a step's `options` may be a function (so its
  // labels can address the right person), and `city` builds its list from the
  // province. Reading step.options directly here threw
  // "(step.options || []).find is not a function" and took the whole results
  // page down — renderResults() throws, #app is never written, blank screen.
  const o = (stepOptions(step) || []).find((x) => (typeof x === "string" ? x : x.value) === val);
  return o ? optionText(step, o) : val == null ? "—" : String(val);
}
function answerSummary(step) {
  const v = answers[step.key];
  if (step.type === "multi") return v && v.length ? v.map((x) => valueLabel(step, x)).join(", ") : "—";
  return v == null ? "—" : valueLabel(step, v);
}
function renderAnswerChips() {
  const v2 = isDesignV2();
  const chips = visibleSteps()
    .map((s, i) => {
      if (!v2) return `<button class="chip" data-edit="${i}" title="${stepText(s).q}">${answerSummary(s)}</button>`;
      // Design v2: each chip names its question, and a skipped one says so instead of "—".
      const value = answerSummary(s), empty = value === "—";
      const label = I18N.en["l2r.q." + s.id] ? t("l2r.q." + s.id) : "";
      return `<button class="chip${empty ? " empty" : ""}" data-edit="${i}" title="${stepText(s).q}">${label ? `<span class="chip-q">${label}</span>` : ""}<span class="chip-v">${empty ? t("l2r.notAnswered") : value}</span></button>`;
    })
    .join("");
  return `<details class="answers-bar" id="yourAnswers">
    <summary>${t("res.yourAnswers")}</summary>
    <p class="answers-lbl">${t("res.answersHint")}</p>
    <div class="chips">${chips}</div>
  </details>`;
}
/* Skipped questions, said plainly near the top, with a way straight to the first one. */
function skippedAnswersLine() {
  const skipped = visibleSteps().map((s, i) => [s, i]).filter(([s]) => answerSummary(s) === "—");
  return skipped.length
    ? `<p class="answers-skipped">${t(skipped.length === 1 ? "res.skippedOne" : "res.skipped").replace("{n}", skipped.length)} <button class="linklike" type="button" data-edit="${skipped[0][1]}">${t("res.skippedGo")}</button></p>`
    : "";
}

/* which form a practitioner has to sign, per benefit (for the doctor-finder) */
const PRACTITIONER_FORMS = {
  "ei-sickness": "the EI sickness medical certificate (INS5140 or your provider's own form)",
  "ei-caregiving": "the EI caregiving medical certificate (INS5242B or INS5216B)",
  "veterans-disability": "the medical questionnaire VAC sends you",
  dtc: "the Disability Tax Credit certificate (Form T2201)",
  "cpp-disability": "the CPP disability medical report (ISP-2519)",
  aish: "the Disability Assistance Medical Report (for the combined AISH/ADAP application)",
  adap: "the Disability Assistance Medical Report (for the combined AISH/ADAP application)",
  "parking-placard": "the accessible parking placard form",
  "on-parking-permit": "the Accessible Parking Permit application",
  odsp: "the ODSP Disability Determination Package",
  "on-adp": "the ADP application form for your device type",
  ssah: "the SSAH documentation of your child's functional limitations",
  "passport-program": "the determination of a developmental disability by a psychologist or psychological associate",
};

/* "Find a/an <type>" with the correct article */
const findLabel = (type) => `Find a${/^[aeiou]/i.test(type) ? "n" : ""} ${type}`;

/* Personalized, form-aware "find a practitioner near you" block. */
function practitionerFinder(b) {
  // The general disability-to-practitioner hint is not safe for the DTC:
  // specialists may certify only the CRA categories in the matrix below.
  // Default DTC search to a universally authorized signer.
  const isDtc = b && b.id === "dtc";
  const type = isDtc ? "family doctor" : practitionerType();
  const formName = (b && PRACTITIONER_FORMS[b.id]) || "your disability form";
  const formFlag = `
    <div class="finder-flag">${icon("check")}
      <span>You'll need a practitioner willing to complete <b>${formName}</b>. Not every clinic does these — it's worth calling ahead to ask.</span>
    </div>`;
  /* Other people who can sign this form, where the official program source
     treats them as interchangeable signers. DTC is handled by its scoped
     matrix instead. */
  const shown = new Set([type, "family doctor"]);
  const others = ((b && BENEFIT_SIGNERS[b.id]) || []).filter((s) => !shown.has(s));
  const signerChips = others.length
    ? `<div class="finder-signers">
        <p class="fs-lead">Any of these can sign this form — whoever you can get in to see soonest:</p>
        <div class="fs-chips">
          ${others
            .map(
              (s) =>
                `<a class="fs-chip finder-search" data-ptype="${s}" href="${mapsSearchUrl(s)}" target="_blank" rel="noopener noreferrer" data-ext>${findLabel(s)} ${icon("external")}</a>`
            )
            .join("")}
        </div>
      </div>`
    : "";
  const dtcSignerMatrix = isDtc
    ? `<div class="finder-signers">
        <p class="fs-lead">Who can certify depends on the functional category. A medical doctor or nurse practitioner can certify every category; the other professions are limited:</p>
        <div class="fs-chips">
          ${DTC_SIGNER_SCOPES.map(
            (entry) =>
              `<a class="fs-chip finder-search" data-ptype="${entry.search}" href="${mapsSearchUrl(entry.search)}" target="_blank" rel="noopener noreferrer" data-ext><b>${entry.name}</b> — ${entry.scope} ${icon("external")}</a>`
          ).join("")}
        </div>
        <p class="finder-note">Do not book a limited-scope professional unless the affected function matches the category they are allowed to certify. <a href="${DTC_SIGNER_SOURCE}" target="_blank" rel="noopener noreferrer" data-ext>Check the current CRA matrix ${icon("external")}</a></p>
      </div>`
    : "";

  /* (B) Without the wizard we can only guess "family doctor". Say so, instead of
     quietly showing the weakest option as if it were tailored. */
  const wizardNudge = !wizardDone()
    ? `<p class="finder-nudge">${icon("info")}
        <span>This is the general default. <button type="button" class="linkish" data-finder-wizard>Answer a few questions</button> and it will show the kind of practitioner that fits your situation.</span>
      </p>`
    : "";

  const askTips = `
    <div class="finder-ask">
      <div class="finder-ask-h">What to ask when you call a clinic</div>
      <ul>
        <li>“Do you complete disability forms like ${formName}?”</li>
        <li>“Is there a fee to fill it out, and how much?” — form fees vary and usually aren't covered by your provincial health plan, so it's fair to ask up front.</li>
        <li>“How long is the wait for an appointment to get it done?”</li>
        <li>Book a longer appointment and bring concrete examples of how your condition limits your daily life — it makes the form much stronger.</li>
      </ul>
    </div>`;
  return `
  <div class="finder">
    <p class="finder-lead">${t("finder.lead")}</p>
    ${formFlag}
    <div class="finder-row">
      <label for="finderPostal">${t("finder.postalLabel")}</label>
      <input id="finderPostal" class="text-input finder-postal" data-finder-postal inputmode="text"${exampleAttr("finder.postalPh")} value="${attrEscape(answers.postal)}" />
      <button class="btn btn-ghost" data-finder-loc type="button">${icon("compass")} ${t("finder.useLoc")}</button>
    </div>
    <div class="finder-btns">
      <a class="apply finder-search" data-ptype="${type}" href="${mapsSearchUrl(type)}" target="_blank" rel="noopener noreferrer" data-ext>${findLabel(type)} ${icon("external")}</a>
      ${isDtc
        ? `<a class="apply secondary finder-search" data-ptype="nurse practitioner" href="${mapsSearchUrl("nurse practitioner")}" target="_blank" rel="noopener noreferrer" data-ext>${findLabel("nurse practitioner")} ${icon("external")}</a>`
        : type !== "family doctor"
          ? `<a class="apply secondary finder-search" data-ptype="family doctor" href="${mapsSearchUrl("family doctor")}" target="_blank" rel="noopener noreferrer" data-ext>${findLabel("family doctor")} ${icon("external")}</a>`
          : ""}
    </div>
    ${signerChips}
    ${dtcSignerMatrix}
    ${wizardNudge}
    ${askTips}
    <p class="finder-note" data-finder-note>${t("finder.note")}</p>
  </div>`;
}

/* supports & strategies (non-monetary help) matched to disability + situation */
function supportMatches(item) {
  const disOk = item.dis && item.dis.length ? item.dis.some((d) => hasDisability(d)) : null;
  const sitOk = item.sit && item.sit.length ? item.sit.some((s) => answers.situation.includes(s)) : null;
  const needOk = item.needs && item.needs.length ? item.needs.some((need) => hasFunctionalNeed(need)) : null;
  return disOk === true || sitOk === true || needOk === true;
}
function renderSupportCard(item) {
  const url = item.link ? resolveUrl(item.link) : null;
  return `
  <div class="support-card">
    <h3>${icon(item.icon)} ${item.title}</h3>
    <p class="summary">${item.summary}</p>
    <ul class="support-tips">${item.tips.map((x) => `<li>${x}</li>`).join("")}</ul>
    ${
      url
        ? `<a class="support-resource" href="${url}" target="_blank" rel="noopener noreferrer" data-ext>
             <span class="sr-badge">${icon("link")}</span>
             <span class="sr-body"><span class="sr-eyebrow">${t("supports.resource")}</span><span class="sr-text">${item.linkText}</span></span>
             ${icon("external")}
           </a>`
        : ""
    }
  </div>`;
}

function wireBenefitDateButtons(root = document) {
  root.querySelectorAll(".date-calendar").forEach((button) => button.addEventListener("click", () => {
    if (downloadBenefitDate(button.dataset.dateProgram, Number(button.dataset.dateIndex))) {
      button.classList.add("done");
      button.removeAttribute("aria-label");
      button.innerHTML = `${icon("check")} ${t("dates.downloaded")}`;
      appsAnnounce(t("dates.downloaded"));
    }
  }));
}

function wireResults() {
  wireProgramUpdates();
  wireBenefitDateButtons();
  const scenarioToggle = document.getElementById("scenario-title");
  if (scenarioToggle) scenarioToggle.addEventListener("click", () => {
    scenarioOpen = !scenarioOpen;
    scenarioToggle.setAttribute("aria-expanded", String(scenarioOpen));
    document.getElementById("scenario-panel").hidden = !scenarioOpen;
  });
  const scenarioUpdate = (target, message) => {
    scenarioOpen = true;
    render();
    (document.querySelector(target) || document.querySelector(".scenario-diff"))?.focus();
    appsAnnounce(message);
  };
  document.querySelectorAll("[data-scenario-select]").forEach((select) =>
    select.addEventListener("change", () => {
      if (!select.value) return;
      const key = select.dataset.scenarioSelect;
      const step = STEPS.find((item) => item.key === key);
      if (!step) return;
      const id = key === "situation" ? `situation:${select.value}` : key;
      if (key === "situation") {
        const active = scenarioAnswerModel().situation.includes(select.value);
        const optionLabel = scenarioOptionLabel(step, select.value);
        scenarioChanges.set(`situation:${select.value}`, {
          id: `situation:${select.value}`, key, option: select.value, value: !active,
          label: `${active ? t("scenario.stop") : t("scenario.start")} ${optionLabel}`,
        });
      } else {
        const optionValue = step.type === "select" ? select.value : stepOptions(step)
          .map((item) => typeof item === "object" ? item.value : item)
          .find((value) => String(value) === select.value);
        scenarioChanges.set(key, { id: key, key, value: optionValue, label: `${select.previousElementSibling.textContent}: ${scenarioOptionLabel(step, optionValue)}` });
      }
      scenarioUpdate(`[data-scenario-select="${key}"]`, t("scenario.updated").replace("{change}", scenarioChanges.get(id).label));
    })
  );
  const scenarioChips = [...document.querySelectorAll("[data-scenario-remove]")];
  scenarioChips.forEach((button, index) => button.addEventListener("click", () => {
    const neighbour = scenarioChips[index + 1] || scenarioChips[index - 1];
    const change = scenarioChanges.get(button.dataset.scenarioRemove);
    scenarioChanges.delete(button.dataset.scenarioRemove);
    scenarioUpdate(neighbour ? `[data-scenario-remove="${CSS.escape(neighbour.dataset.scenarioRemove)}"]` : ".scenario-diff", t("scenario.removed").replace("{change}", change.label));
  }));
  document.querySelector(".scenario-reset")?.addEventListener("click", () => {
    scenarioChanges.clear();
    scenarioUpdate(".scenario-diff", t("scenario.cleared"));
  });

  document.querySelectorAll(".js-req-guide").forEach(link =>
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      detailFrom = "results";
      setState("detail", { detailId: link.dataset.id });
      const el = document.getElementById(`req-detail-${link.dataset.id}`);
      if (el) {
        el.focus({ preventScroll: true });
        el.scrollIntoView({ block: "start", behavior: a11y.motion ? "auto" : "smooth" });
      }
    })
  );
  document.querySelectorAll(".js-guide-link").forEach(link =>
    link.addEventListener("click", event => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      detailFrom = "results";
      setState("detail", { detailId: link.dataset.id });
    })
  );
  document.querySelectorAll(".js-detail").forEach((btn) =>
    btn.addEventListener("click", () => {
      detailFrom = "results";
      setState("detail", { detailId: btn.dataset.id });
    })
  );
  document.querySelectorAll("[data-open-full-guide]").forEach((btn) =>
    btn.addEventListener("click", () => {
      detailFrom = "results";
      setState("detail", { detailId: btn.dataset.openFullGuide });
    })
  );
  document.getElementById("changeAnswers")?.addEventListener("click", () => {
    const list = document.getElementById("yourAnswers");
    list.open = true;
    list.scrollIntoView({ block: "start", behavior: v2MotionAllowed() ? "smooth" : "auto" });
    list.querySelector("summary").focus({ preventScroll: true });
  });
  document.querySelectorAll("[data-guide-toggle]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const id = btn.dataset.guideToggle;
      const panel = document.getElementById(`guide-panel-${id}`);
      if (!panel) return;
      const open = btn.getAttribute("aria-expanded") !== "true";
      btn.setAttribute("aria-expanded", String(open));
      panel.hidden = !open;
      btn.querySelector(".guide-toggle-label").textContent = open ? t("guide.close") : t("guide.full");
      if (open) {
        expandedBenefitIds.add(id);
        wireGuideInteractions(panel);
        wireReveals(panel);
      } else expandedBenefitIds.delete(id);
    })
  );
  document.querySelectorAll(".inline-guide:not([hidden])").forEach(wireGuideInteractions);
  // per-benefit progress tracker
  document.querySelectorAll("[data-track]").forEach((sel) =>
    sel.addEventListener("change", () => {
      const id = sel.dataset.track;
      setStage(id, sel.value);
      render(); // same page → scroll position preserved
      const again = document.querySelector(`[data-track="${id}"]`);
      if (again) again.focus();
    })
  );
  document.querySelectorAll("[data-track-date]").forEach((input) =>
    input.addEventListener("change", () => {
      const id = input.dataset.trackDate;
      if (/^\d{4}-\d{2}-\d{2}$/.test(input.value) && input.value <= isoToday()) progressDates[id] = input.value;
      else if (!input.value) delete progressDates[id];
      else { input.value = progressDates[id] || ""; return; }
      notifyStateChange("progress-change");
    })
  );
  // Download reminders as a calendar file (no account, no server).
  const remind = document.getElementById("tsRemind");
  if (remind)
    remind.addEventListener("click", () => {
      const n = downloadReminders();
      remind.classList.add("done");
      const done = calendarDownloadMessage(n);
      remind.innerHTML = `${icon("check")} ${reqEscape(done)}`;
      appsAnnounce(done);
    });

  document.getElementById("tsApps")?.addEventListener("click", () => setState("applications"));

  // group-by toggle (priority ↔ category dashboard)
  document.querySelectorAll("[data-group]").forEach((btn) =>
    btn.addEventListener("click", () => {
      const mode = btn.dataset.group === "category" ? "category" : "priority";
      if (mode === groupMode) return;
      groupMode = mode;
      notifyStateChange("results-filter-change");
      render();
      document.querySelector(`[data-group="${mode}"]`)?.focus();
      appsAnnounce(t("res.viewChanged").replace("{view}", t(mode === "category" ? "res.byCategory" : "res.byAnswers")));
    })
  );

  // Design v2 overview tiles jump to their section and move focus there.
  document.querySelectorAll("#app [data-jump]").forEach((tile) => tile.addEventListener("click", () => {
    const target = document.querySelector(tile.dataset.jump);
    if (!target) return;
    target.scrollIntoView({ behavior: v2MotionAllowed() ? "smooth" : "auto", block: "start" });
    if (!target.hasAttribute("tabindex")) target.setAttribute("tabindex", "-1");
    target.focus({ preventScroll: true });
  }));

  const print = document.getElementById("printList");
  if (print) print.addEventListener("click", () => {
    const date = document.querySelector(".print-action-plan .print-date");
    if (date) date.textContent = appsDay(isoToday());
    window.print();
  });

  document.querySelector('.limits-panel [data-nav="coverage"]')?.addEventListener("click", () => setState("coverage"));

  const r = document.getElementById("restart");
  if (r) r.addEventListener("click", startOver);
}

/* Pure catalog aggregation. Input: evaluated plan entries { b, r }.
   Only case, whitespace and trailing punctuation are ignored for grouping.
   Keep the first original string verbatim; never infer equivalent documents. */
function buildDocumentChecklist(benefits) {
  const grouped = new Map();
  const normalize = (text) => text.toLowerCase().trim().replace(/\s+/g, " ").replace(/[\p{P}\s]+$/gu, "");
  for (const { b, r } of benefits) {
    if (!b || !r || !["ready", "almost"].includes(r.status)) continue;
    const documents = b.detail && b.detail.documents;
    if (!Array.isArray(documents)) continue;
    for (const text of documents) {
      if (typeof text !== "string" || !text.trim()) continue;
      const key = normalize(text);
      if (!key) continue;
      if (!grouped.has(key)) grouped.set(key, { text, programs: [] });
      const entry = grouped.get(key);
      if (!entry.programs.includes(b.name)) entry.programs.push(b.name);
    }
  }
  return [...grouped.values()]
    .map((entry) => ({ text: entry.text, programs: entry.programs.sort((a, b) => a.localeCompare(b, "en")) }))
    .sort((a, b) => b.programs.length - a.programs.length || normalize(a.text).localeCompare(normalize(b.text), "en"));
}

function splitDocumentChecklist(entries) {
  return {
    shared: entries.filter(entry => entry.programs.length >= 2),
    single: entries.filter(entry => entry.programs.length === 1)
  };
}

function renderDocumentChecklist(entries) {
  const { shared, single } = splitDocumentChecklist(entries);
  const more = single.length ? `<p class="document-checklist-more">${single.length === 1 ? "1 more document is" : `${single.length} more documents are each`} needed by only one program. You'll find them on that program's card and guide.</p>` : "";
  return `<div class="document-checklist-content" lang="en">${shared.length ? `<p>Taken from each program's guide. Each program's official page has the final list.</p><ul class="document-checklist">${shared.map((entry) => `<li><span class="document-checklist-box" aria-hidden="true"></span><span class="document-checklist-text">${reqEscape(entry.text)}</span><p>Needed for: ${entry.programs.map(reqEscape).join(", ")}</p></li>`).join("")}</ul>` : ""}${more}</div>`;
}

function actionPlanBenefits(matched) {
  const listed = [...matched];
  // Keep tracked programs in the existing plan list, but the checklist only
  // gathers documents for ready/almost entries, not a tracked "no" program.
  browseCatalog().forEach((b) => {
    if (progress[b.id] && benefitInResultsScope(b, answers) && !listed.some((item) => item.b.id === b.id)) {
      listed.push({ b, r: evaluate(b) });
    }
  });
  return listed;
}

/* On paper: programs outside the main list, with what is still to check for each. */
function printOtherPrograms(heading, sub, items, why = () => "") {
  if (!items.length) return "";
  return `<section class="print-others"><h2>${heading} (${items.length})</h2><p>${sub}</p>${items.map((e) => `<section class="print-benefit">
      <h3${recAttr(e.b)}>${reqEscape(e.b.name)}</h3>
      ${statusBadge(e.b)}${why(e)}
      ${e.r.needs.length ? `<p><b>${t("req.heading")}</b></p><ul lang="en">${e.r.needs.map((n) => `<li${needLang(n)}>${reqEscape(n.text)}</li>`).join("")}</ul>` : ""}
      <p class="print-url">${reqEscape(resolveUrl(e.b.applyUrl || e.b.source))}</p>
    </section>`).join("")}</section>`;
}

/* ---- print-only action plan; built entirely from the local catalog ---- */
function renderPrintActionPlan(matched, paused = [], others = [], later = []) {
  const esc = reqEscape; // one shared helper that also escapes quotes (site audit D-ENGINEERING P3)
  const plan = actionPlanBenefits(matched);
  const listed = plan.map((e) => e.b);
  // A tracked program is already in the main list, so it is not printed twice.
  const rest = (items) => items.filter((e) => !listed.includes(e.b));
  const otherPrograms = printOtherPrograms(t("grp.g2"), t("grp.g2Sub"), rest(others),
    (e) => `<p>${LANG === "fr" ? "Si" : "If"} ${reqEscape(LANG === "fr" ? e.situationFr : e.situation)}</p>`)
    + printOtherPrograms(t("grp.g3"), t("grp.g3Sub"), rest(later),
      (e) => `<p>${t(e.reason === "dtc" ? "grp.g3Dtc" : "grp.g3Autism")}</p>`);
  const documentsToGather = buildDocumentChecklist(plan);
  const printDate = appsDay(isoToday());
  const items = listed.map((b) => {
    const url = resolveUrl(b.applyUrl);
    const nextStep = b.detail && Array.isArray(b.detail.steps) && b.detail.steps.length
      ? `<p class="print-next"><b>Next step:</b> ${esc(b.detail.steps[0])}</p>` : "";
    const documents = b.detail && Array.isArray(b.detail.documents) && b.detail.documents.length
      ? `<div class="print-documents"><b>Forms and documents</b><ul>${b.detail.documents.map((item) => `<li>${esc(item)}</li>`).join("")}</ul></div>` : "";
    const r = evaluate(b);
    return `<section class="print-benefit">
      <h2>${esc(b.name)}</h2>
      <p class="print-match-status">${matchStatusLabel(r.status)}</p>
      ${matchStatusNote(r.status)}${r.checkedFacts ? '<p class="checked-facts-note" lang="en">Includes facts you checked on this device.</p>' : ""}
      ${statusBadge(b)}<p>${esc(b.summary)}</p>
      ${url ? `<p class="print-url"><b>Official link:</b> ${esc(url)}</p>` : ""}
      ${reqPrint(r.needs)}
      ${nextStep}
      ${documents}
    </section>`;
  }).join("");
  return `<article class="print-action-plan" aria-hidden="true">
    <header><h1>AbilityFinder — My action plan</h1><p class="print-date">${esc(printDate)}</p><p>${t("res.acknowledgement")} ${t("res.notSent")}</p></header>
    ${items || (paused.length || otherPrograms ? "" : "<p>No matched or tracked benefits yet.</p>")}
    ${renderPaused(paused, true)}
    ${documentsToGather.length ? `<section class="print-document-checklist" lang="en"><h2>Documents to gather</h2>${renderDocumentChecklist(documentsToGather)}</section>` : ""}
    ${otherPrograms}
    <footer>Generated by abilityfinder.ca — free, independent, not affiliated with any government. Details change; confirm with official sources.</footer>
  </article>`;
}

/* ---- printable / shareable report (Save as PDF → send to a caregiver) ---- */
function reportProfileLine() {
  const parts = [];
  const disLabels = answers.disabilities
    .map((d) => { const o = DISABILITIES.find((x) => x.value === d); return o ? o.label : d; })
    .filter(Boolean);
  if (answers.forWho === "child") parts.push("For a child");
  if (disLabels.length) parts.push(disLabels.join(", "));
  const ageLabel = AGE_BANDS.find((band) => band.value === answers.ageBand)?.label;
  if (ageLabel) parts.push(`Age ${ageLabel}`);
  if (answers.province) parts.push(PROVINCE_NAME[answers.province] || answers.province);
  if (answers.city) parts.push(answers.city);
  const dtc = { yes: "DTC approved", no: "DTC not yet", unsure: "DTC unsure" }[answers.dtc];
  if (dtc) parts.push(dtc);
  const inc = { low: "Lower income", moderate: "Middle income", high: "Higher income" }[answers.income];
  if (inc) parts.push(inc);
  return parts.join(" · ");
}
function reportAnnualTotal(ready) {
  const total = ready
    .map((e) => BENEFIT_VALUES[e.b.id])
    .filter((v) => v && ["cash", "grant", "taxCredit"].includes(v.kind) && !v.excludeFromEstimate && v.annualMax)
    .reduce((s, v) => s + v.annualMax, 0);
  return Math.round(total / 100) * 100;
}
function printResults() {
  const esc = reqEscape; // one shared helper that also escapes quotes (site audit D-ENGINEERING P3)
  // Programs the person already gets are not printed as ones to apply for.
  const received = new Set(receivedIds());
  const evaluated = browseCatalog().filter((b) => benefitInResultsScope(b, answers) && !received.has(b.id)).map((b) => ({ b, r: evaluate(b) }));
  const groups = resultGroups(evaluated);
  const available = [...groups.g1, ...groups.g2, ...groups.g3];
  const ready = available.filter((e) => e.r.status === "ready").sort((a, b) => priorityScore(b.b) - priorityScore(a.b));
  const almost = available.filter((e) => e.r.status === "almost").sort((a, b) => priorityScore(b.b) - priorityScore(a.b));

  const section = ({ b, r }, i) => {
    const v = valueParts(b);
    const value = esc(v.head) + (v.sub ? ` — ${esc(v.sub)}` : "");
    const meta = BENEFIT_META[b.id] || {};
    const di = difficultyInfo(meta.difficulty);
    const metaBits = [meta.effort && `Apply: ${meta.effort}`, meta.wait && `Wait: ${meta.wait}`, `Difficulty: ${di.label}`]
      .filter(Boolean).map(esc).join(" · ");
    const printSteps = b.detail && b.detail.steps && b.detail.steps.length ? b.detail.steps : [
      "Review the current rules and application method on the official program page.",
      "Gather the documents named on that page, apply through the official link, and save your confirmation.",
    ];
    const steps = `<p class="lbl">How to apply</p><ol>${printSteps.map((s) => `<li>${esc(s)}</li>`).join("")}</ol>`;
    const papers = b.detail?.documents || [];
    const docs = papers.length
      ? `<p class="lbl">What you'll need</p><ul>${guidePaperMarks(b, papers).map((mark, i) => `<li>${mark.checked ? "☑" : "☐"} ${esc(papers[i])}</li>`).join("")}</ul>` : "";
    const tracked = progress[b.id] && STAGE[progress[b.id]] ? STAGE[progress[b.id]].label : null;
    const status = matchStatusLabel(r.status);
    const phone = b.detail && b.detail.phone ? `<p class="lnk">Phone: ${esc(b.detail.phone)}</p>` : "";
    return `<section>
      <h3><span class="num">${i}</span>${esc(b.name)} <span class="badge">${esc(status)}</span></h3>
      ${matchStatusNote(r.status)}${r.checkedFacts ? '<p class="checked-facts-note" lang="en">Includes facts you checked on this device.</p>' : ""}
      ${tracked ? `<p>Application progress: ${esc(tracked)}</p>` : ""}
      <p class="meta">${esc(b.level)}${metaBits ? " · " + metaBits : ""}</p>
      <p class="amt">${value}</p>
      ${statusBadge(b)}<p>${esc(b.summary)}</p>
      ${reqPrint(r.needs)}
      ${steps}
      ${docs}
      <p class="lnk">Apply: ${esc(resolveUrl(b.applyUrl))}</p>
      <p class="lnk">Official info: ${esc(resolveUrl(b.source))}</p>
      ${phone}
    </section>`;
  };

  const readyRows = ready.map((e, i) => section(e, i + 1)).join("");
  const almostRows = almost.map((e, i) => section(e, ready.length + i + 1)).join("");
  const total = reportAnnualTotal(ready);
  const profile = reportProfileLine();
  let dateStr = "";
  try { dateStr = new Date().toLocaleDateString("en-CA", { year: "numeric", month: "long", day: "numeric" }); } catch (e) {}

  const doc = `<!doctype html><html><head><meta charset="utf-8"><title>My disability benefits report — AbilityFinder</title>
    <style>
      html{background:#fff;}
      body{font:15px/1.55 -apple-system,Segoe UI,Roboto,sans-serif;color:#16181d;background:#fff;max-width:760px;margin:28px auto;padding:24px 20px;color-scheme:light;}
      header{border-bottom:2px solid #16181d;padding-bottom:14px;margin-bottom:20px;}
      h1{font-size:25px;margin:0 0 4px;letter-spacing:-0.02em;}
      .brand{font-size:12px;letter-spacing:0.08em;text-transform:uppercase;color:#6b74e6;font-weight:700;margin:0 0 8px;}
      .profile{color:#333;margin:6px 0 0;font-size:14px;}
      .total{margin:14px 0 0;font-size:15px;background:#eef0fb;border-radius:8px;padding:12px 14px;}
      .total b{font-size:19px;}
      .grp{font-size:12px;letter-spacing:0.06em;text-transform:uppercase;color:#6b74e6;font-weight:700;margin:26px 0 8px;}
      section{border:1px solid #ddd;border-radius:10px;padding:16px 18px;margin:0 0 12px;break-inside:avoid;page-break-inside:avoid;}
      h3{font-size:16px;margin:0 0 6px;display:flex;align-items:center;gap:8px;flex-wrap:wrap;}
      .num{display:inline-grid;place-items:center;width:22px;height:22px;border-radius:50%;background:#6b74e6;color:#fff;font-size:12px;flex:none;}
      .badge{font-size:11px;font-weight:700;color:#17915f;background:#e3f3ec;border-radius:20px;padding:2px 9px;}
      .meta{color:#666;font-size:12.5px;margin:0 0 8px;}
      .amt{font-weight:700;color:#17915f;margin:0 0 6px;font-size:15px;}
      .lbl{font-weight:600;font-size:13px;margin:12px 0 3px;}
      .lnk{color:#1a4bd6;font-size:12.5px;word-break:break-all;margin:6px 0 0;}
      ol,ul{margin:4px 0;padding-left:20px;} li{margin:3px 0;font-size:13.5px;}
      footer{margin-top:24px;padding-top:14px;border-top:1px solid #ddd;color:#666;font-size:12px;}
      @media print{.noprint{display:none;} body{margin:0;}}
    </style></head><body>
    <header>
      <p class="brand">AbilityFinder · Canada-wide · federal, provincial, territorial and local programs</p>
      <h1>My disability benefits report</h1>
      ${profile ? `<p class="profile"><b>Based on:</b> ${esc(profile)}</p>` : ""}
      ${total > 0 ? `<p class="total">Estimated value represented by programs under Matches your answers: <b>up to ~$${total.toLocaleString("en-CA")}/year</b>, plus one-time back-pay and lifetime savings where noted. This is not an eligibility or payment estimate, and programs may not stack.</p>` : ""}
      ${dateStr ? `<p class="profile" style="color:#888;font-size:12px;margin-top:8px;">Prepared ${esc(dateStr)}. Share this with a family member, caregiver, or case worker.</p>` : ""}
    </header>
    <p>${t("res.acknowledgement")} ${t("res.notSent")}</p>
    ${readyRows ? `<p class="grp">${t("grp.ready")} (${ready.length})</p>${matchStatusNote("ready")}${readyRows}` : ""}
    ${almostRows ? `<p class="grp">${t("grp.almost")} (${almost.length})</p>${almostRows}` : ""}
    ${renderPaused(groups.paused, true)}
    ${!readyRows && !almostRows && !groups.paused.length ? "<p>No matches yet — try adjusting your answers in AbilityFinder.</p>" : ""}
    <footer>
      Amounts are published amounts or limits, not a personal payment estimate. Always confirm current rules and amounts on each official government page before applying.
      This report is a helper, not legal, medical, or financial advice. Each guide shows when it was last checked.
    </footer>
    </body></html>`;
  const w = window.open("", "_blank");
  if (!w) return;
  w.document.write(doc);
  w.document.close();
  w.focus();
  setTimeout(() => { try { w.print(); } catch (e) {} }, 400);
}

/* =============================================================================
   BROWSE / SEARCH — explore every benefit without doing the wizard
   ========================================================================== */
function benefitIsLocal(b) {
  return !["Federal", "Alberta", "British Columbia", "Ontario", "Saskatchewan", "Manitoba", "New Brunswick", "Nova Scotia", "Prince Edward Island", "Newfoundland and Labrador", "Quebec", "Yukon", "Northwest Territories", "Nunavut"].includes(b.level);
}
function benefitIsBritishColumbia(b) {
  return b.level === "British Columbia" || b.level === "Metro Vancouver" || BC_CITIES.includes(b.level);
}
function benefitIsOntario(b) {
  // Regions count too. A record delivered by York Region carries "York Region" as its
  // level, which is neither "Ontario" nor a city, so without ON_REGIONS it would slip
  // past the province filter if Ontario were ever staged dark again.
  return b.level === "Ontario" || ON_CITIES.includes(b.level) || ON_REGIONS.includes(b.level);
}
// Saskatchewan-only levels. A shared border city (Lloydminster) stays with its
// Alberta records, so the dark flag never hides an existing Alberta program.
function benefitIsSaskatchewan(b) {
  return b.level === "Saskatchewan" || (SK_CITIES.includes(b.level) && !SHARED_CITIES[b.level]);
}
function benefitIsManitoba(b) {
  return b.level === "Manitoba" || MB_CITIES.includes(b.level);
}
function benefitIsNewBrunswick(b) {
  return b.level === "New Brunswick" || NB_CITIES.includes(b.level);
}
function benefitIsNovaScotia(b) {
  return b.level === "Nova Scotia" || NS_CITIES.includes(b.level);
}
function benefitIsPrinceEdwardIsland(b) {
  return b.level === "Prince Edward Island" || PE_CITIES.includes(b.level);
}
function benefitIsNewfoundlandandLabrador(b) {
  return b.level === "Newfoundland and Labrador" || NL_CITIES.includes(b.level);
}
function benefitIsQuebec(b) {
  // Beaumont is also in Alberta and Amherst in Nova Scotia, so the town name alone is not enough.
  return b.level === "Quebec" || (QC_CITIES.includes(b.level) && b.requires.includes("qc"));
}
const frenchRecordCache = new WeakMap();
function displayBenefit(b) {
  if (LANG !== "fr" || !b.fr) return b;
  if (!frenchRecordCache.has(b)) frenchRecordCache.set(b, { ...b, ...b.fr, lang: "fr" });
  return frenchRecordCache.get(b);
}

function browseCatalog(records = BENEFITS) {
  let list = records;
  if (!BC_ENABLED) list = list.filter((b) => !benefitIsBritishColumbia(b));
  if (!ON_ENABLED) list = list.filter((b) => !benefitIsOntario(b));
  if (!SK_ENABLED) list = list.filter((b) => !benefitIsSaskatchewan(b));
  if (!MB_ENABLED) list = list.filter((b) => !benefitIsManitoba(b));
  if (!NB_ENABLED) list = list.filter((b) => !benefitIsNewBrunswick(b));
  if (!NS_ENABLED) list = list.filter((b) => !benefitIsNovaScotia(b));
  if (!PE_ENABLED) list = list.filter((b) => !benefitIsPrinceEdwardIsland(b));
  if (!NL_ENABLED) list = list.filter((b) => !benefitIsNewfoundlandandLabrador(b));
  if (!QC_ENABLED) list = list.filter((b) => !benefitIsQuebec(b));
  return list.map(displayBenefit);
}
/* Search ignores accents and punctuation, reads an apostrophe as a space, and knows the common short names. */
const searchFold = (text) => String(text || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "")
  .replace(/[^a-z0-9$%+&]+/g, " ").trim();
const SEARCH_ALIASES = {
  "ei-sickness": ["ei sick leave","assurance-emploi","prestations de maladie de l’assurance-emploi"],
  "ei-caregiving": ["ei caregiver","assurance-emploi","prestations pour proches aidants de l’assurance-emploi","prestations de compassion"],
  "oas-gis": ["oas","gis","sécurité de la vieillesse","supplément de revenu garanti","sv","srg"],
  "oas-allowance": ["oas allowance","allocation de la sv"],
  "oas-allowance-survivor": ["oas survivor allowance","allocation au survivant"],
  "veterans-disability": ["vac","anciens combattants canada","prestations d’invalidité","indemnité pour douleur et souffrance"],
  "nihb": ["nihb","ssna","services de santé non assurés"],
  "jordans-principle": ["jordan principle","principe de jordan","initiative : les enfants inuits d’abord"],
  "dtc": ["ciph", "credit d'impot pour personnes handicapees"],
  "rdsp": ["reei", "regime enregistre d'epargne invalidite"],
  "cdb-adult": ["cdb", "pcph", "prestation canadienne pour les personnes handicapees"],
  "cpp-disability": ["cppd", "cpp-d", "rpc invalidite"],
  "odsp": ["posph", "ontario disability support program"],
  "aish": ["assured income for the severely handicapped"],
  "child-disability-benefit": ["peh", "prestation pour enfants handicapes"],
};
const searchTexts = new Map(); // record -> folded text, built once
function benefitSearchText(b) {
  let text = searchTexts.get(b);
  if (text === undefined) {
    const d = b.detail || {};
    // A Browse record brings its guide words already folded (scripts/gen-data-packs.js).
    text = searchFold([b.name, b.summary, b.category, b.level, b.find, d.about, b.requiresNote, (d.tips || []).join(" "),
      (SEARCH_ALIASES[b.id] || []).join(" ")].filter(Boolean).join(" "));
    searchTexts.set(b, text);
  }
  return text;
}
/* A close spelling, offered only when a search finds nothing. Never applied by itself. */
function editDistance(a, b, max) {
  if (Math.abs(a.length - b.length) > max) return max + 1;
  let before = [], row = Array.from({ length: b.length + 1 }, (_, i) => i);
  for (let i = 1; i <= a.length; i++) {
    const next = [i];
    for (let j = 1; j <= b.length; j++) {
      next[j] = Math.min(row[j] + 1, next[j - 1] + 1, row[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
      // Two letters in the wrong order are one slip.
      if (i > 1 && j > 1 && a[i - 1] === b[j - 2] && a[i - 2] === b[j - 1]) next[j] = Math.min(next[j], before[j - 2] + 1);
    }
    if (Math.min(...next) > max && Math.min(...row) > max) return max + 1;
    before = row;
    row = next;
  }
  return row[b.length];
}
function browseSuggestion() {
  const words = searchFold(browseQuery).split(" ").filter(Boolean);
  if (!words.length || words.length > 7) return "";
  const known = new Map();
  for (const b of browsePrograms())
    for (const word of searchFold(`${b.name} ${b.summary} ${b.level}`).split(" ")) if (word.length > 3) known.set(word, (known.get(word) || 0) + 1);
  let changed = false;
  const fixed = words.map((word) => {
    if (word.length < 5 || known.has(word)) return word;
    const max = word.length > 7 ? 2 : 1;
    let best = "", score = max + 1;
    for (const [candidate, uses] of known) {
      const d = editDistance(word, candidate, max);
      if (d < score || d === score && d <= max && uses > known.get(best)) { best = candidate; score = d; }
    }
    if (!best) return word;
    changed = true;
    return best;
  });
  const text = fixed.join(" ");
  // Only a search that finds something with the filters that are on.
  return changed && browseFiltered(text).length ? text : "";
}
/* ── Disability / functional-need browse ──────────────────────────────────────
   This is a *sort*, never a filter. Hiding non-matching programs would encourage
   self-rejection because most disability benefits depend on functional impact,
   not a diagnosis or one selected need. Specific programs rise first; all other
   potentially useful programs stay visible. */
/** Disabilities a benefit specifically targets. Empty = applies to any. */
function benefitDisabilities(b) {
  const out = new Set();
  for (const r of b.requires || []) (DIS_BY_REQ[r] || []).forEach((d) => out.add(d));
  return [...out];
}
const isDisSpecific = (b, dis) => benefitDisabilities(b).includes(dis);
/** Functional needs a benefit specifically targets. Empty = applies to any. */
function benefitNeeds(b) {
  const out = new Set();
  for (const r of b.requires || []) (NEED_BY_REQ[r] || []).forEach((need) => out.add(need));
  return [...out];
}
const isNeedSpecific = (b, need) => benefitNeeds(b).includes(need);
function browseTargetScore(b) {
  return (browseDis !== "all" && isDisSpecific(b, browseDis) ? 1 : 0)
    + (browseNeed !== "all" && isNeedSpecific(b, browseNeed) ? 1 : 0);
}

/* data-browse.js has only what Browse shows and searches, for programs whose full record
   is not here yet. Browse alone may use it: results, guides, saved programs and print
   read the full records in BENEFITS. */
let browseMerged = { size: -1, records: [] };
function browseRecords() {
  if (typeof AF_BROWSE_RECORDS === "undefined" || !missingPacks(COVERED_PROVINCES).length) return BENEFITS;
  if (browseMerged.size !== BENEFITS.length) {
    const byId = new Map([...AF_BROWSE_RECORDS, ...BENEFITS].map(b => [b.id, b]));
    browseMerged = { size: BENEFITS.length, records: CATALOGUE_INDEX.map(row => byId.get(row[0])).filter(Boolean) };
  }
  return browseMerged.records;
}
function browsePrograms(scope = "all", theme = "all") {
  return browseCatalog(browseRecords()).filter(b => catalogueMatches(catalogueById.get(b.id), scope, theme));
}

/* Typing changes what is listed, not the order, so the order is worked out once per choice of filters. */
let browseRanked = { key: "", records: null, list: [] };
function browseInOrder() {
  const records = browseRecords();
  const key = [LANG, records.length, browseLevel, browseTheme, browseDis, browseNeed].join("|");
  if (browseRanked.records !== records || browseRanked.key !== key) {
    const scope = V2_PROVINCES.find(([, name]) => name === browseLevel)?.[0] || browseLevel;
    // Both selected targets first, then either target, then everything else.
    // With one row at "Any", this naturally becomes matching then non-matching.
    const list = browsePrograms(scope, browseTheme).map(b => [b, browseTargetScore(b), priorityScore(b)])
      .sort((a, b) => b[1] - a[1] || b[2] - a[2]).map(row => row[0]);
    browseRanked = { key, records, list };
  }
  return browseRanked.list;
}
function browseFiltered(query = browseQuery) {
  const q = searchFold(query);
  return browseInOrder().filter(b => !q || benefitSearchText(b).includes(q));
}
/* a status-agnostic card for browsing (no eligibility judgement) */
function browseCard(b) {
  const isTargeted = browseTargetScore(b) > 0;
  const valueHtml = cardValue(b);
  return `
  <div class="benefit browse-card${isTargeted ? " dis-match" : ""}">
    <div class="benefit-row">
      <div class="benefit-main">
        <div class="top">
          ${isDesignV2() ? `<span class="b-ic" aria-hidden="true">${icon(v2ThemeIcon(benefitTheme(b)))}</span>` : ""}<h3${recAttr(b)}>${b.name}</h3>
          ${typeBadge(b)}
          ${levelBadge(b)}
          ${isTargeted ? `<span class="tag dis-tag">${icon("check")} Aimed at this</span>` : ""}
        </div>
        ${statusBadge(b)}<p class="summary"${recAttr(b)}>${b.summary}</p>
        ${metaRow(b)}
      </div>
      <div class="benefit-side">
        <div class="benefit-value">${valueHtml}</div>
        <div class="benefit-actions">
          <button class="apply js-detail" type="button" data-id="${b.id}">${t("guide.view")} ${icon("arrowRight")}</button>
        </div>
      </div>
    </div>
  </div>`;
}
const BROWSE_FIRST = 48;
let browseShown = BROWSE_FIRST;
let browseShownFor = ""; // the filters browseShown belongs to
function browseResultsHtml(items) {
  // New filters start at the top again; coming back from a guide keeps the place.
  const filters = JSON.stringify([browseTheme, browseLevel, browseDis, browseNeed, browseQuery.trim()]);
  if (filters !== browseShownFor) { browseShownFor = filters; browseShown = BROWSE_FIRST; }
  if (!items.length) {
    const hint = browseSuggestion();
    return `<div class="browse-empty"><p>${icon("search")} ${t("l2b.empty")}</p>${hint ? `<p>${t("l2b.didYouMean")} <button class="linklike" type="button" data-bsuggest="${attrEscape(hint)}">${reqEscape(hint)}</button></p>` : ""}</div>`;
  }
  return `<div class="benefits-grid">${items.slice(0, browseShown).map(browseCard).join("")}</div>${browseMoreHtml(items.length)}`;
}
// A long list shows a page at a time, so the footer and the filters stay in reach.
function browseMoreHtml(total) {
  const shown = Math.min(browseShown, total);
  if (shown >= total) return "";
  const next = Math.min(BROWSE_FIRST, total - shown);
  return `<div class="browse-more"><p>${t("l2b.showing").replace("{n}", shown).replace("{total}", total)}</p>
    <div><button class="btn btn-primary" type="button" data-bmore="next">${t("l2b.more").replace("{n}", next)}</button>
    <button class="btn btn-ghost" type="button" data-bmore="all">${t("l2b.showAll").replace("{n}", total)}</button></div></div>`;
}
function showMoreBrowse(all) {
  const items = browseFiltered();
  const grid = document.querySelector("#browseResults .benefits-grid");
  if (!grid) return;
  const from = grid.children.length;
  browseShown = all ? items.length : from + BROWSE_FIRST;
  grid.insertAdjacentHTML("beforeend", items.slice(from, browseShown).map(browseCard).join(""));
  const more = document.querySelector("#browseResults .browse-more");
  if (more) more.outerHTML = browseMoreHtml(items.length);
  clearTimeout(browseStatusTimer); // a count still waiting from a filter would talk over this one
  const status = document.getElementById("browseStatus");
  if (status) status.textContent = t("l2b.showing").replace("{n}", grid.children.length).replace("{total}", items.length);
  // The button may be gone: carry on from the first new card.
  grid.children[from]?.querySelector("button, a")?.focus();
}
function browseChip(active, key, label, kind) {
  return `<button class="browse-chip ${active ? "on" : ""}" type="button" aria-pressed="${active}" data-${kind}="${key}">${label}</button>`;
}
/* The "aimed at this" notes count within what is currently listed (category, place and search
   applied), so they stay true as the other filters change. Say the true thing rather than
   quietly hiding potentially useful benefits. */
function browseNotesHtml(shown) {
  const nSpec = browseDis === "all" ? 0 : shown.filter((b) => isDisSpecific(b, browseDis)).length;
  const disLabel = (DISABILITIES.find((d) => d.value === browseDis) || {}).label || "";
  const disNote = browseDis === "all" ? "" : `
    <p class="browse-disnote">${icon("info")}
      <span>${nSpec
        ? `<b>${nSpec} program${nSpec === 1 ? " is" : "s are"} aimed specifically at ${disLabel.toLowerCase()}</b> — shown first.`
        : `<b>No program is aimed only at ${disLabel.toLowerCase()}</b>.`}
      Everything else still applies to you: most disability benefits go by <b>how much your condition limits you</b>, not by your diagnosis. That's why we don't hide the rest.</span>
    </p>`;
  const nNeedSpec = browseNeed === "all" ? 0 : shown.filter((b) => isNeedSpecific(b, browseNeed)).length;
  const needNote = browseNeed === "all" ? "" : `
    <p class="browse-disnote browse-neednote">${icon("info")}
      <span>${nNeedSpec
        ? `<b>${nNeedSpec} program${nNeedSpec === 1 ? " is" : "s are"} aimed specifically at this need — shown first.</b>`
        : `<b>No program is aimed only at this need.</b>`}
      Everything else may still apply.</span>
    </p>`;
  return disNote + needNote;
}
function renderBrowse() {
  // French labels for the filter chips; English keeps its original wording.
  const fr = LANG === "fr";
  const frDis = (fr && typeof STEP_I18N !== "undefined" && STEP_I18N.fr && STEP_I18N.fr.disabilities && STEP_I18N.fr.disabilities.options) || {};
  const levelLabel = (l) => {
    if (!fr) return l.label;
    if (l.key === "all" || l.key === "Federal" || l.key === "local") return t({ all: "l2b.allLevels", Federal: "l2.fdFed", local: "l2b.localCity" }[l.key]);
    const p = V2_PROVINCES.find((row) => row[1] === l.key);
    return p ? p[2] : l.label;
  };
  const themeChips = [browseChip(browseTheme === "all", "all", fr ? t("l2b.allCat") : "All categories", "btheme")]
    .concat(THEMES.map((th) => browseChip(browseTheme === th.key, th.key, fr ? t("l2.th." + th.key) : th.label, "btheme")))
    .join("");
  const levelChips = BROWSE_LEVELS
    .map((l) => browseChip(browseLevel === l.key, l.key, levelLabel(l), "blevel"))
    .join("");
  const disChips = [browseChip(browseDis === "all", "all", fr ? t("l2b.anyDis") : "Any disability", "bdis")]
    .concat(DISABILITIES.filter((d) => d.value !== "other")
      .map((d) => browseChip(browseDis === d.value, d.value, frDis[d.value] || d.label, "bdis")))
    .join("");
  const needChips = [browseChip(browseNeed === "all", "all", t("browse.need.any"), "bneed")]
    // Offer only needs that at least one program is aimed at; a chip whose only
    // message is "no program is aimed at this" is noise. Nothing is hidden.
    .concat(BROWSE_NEEDS.filter((need) => need === browseNeed || browsePrograms().some((b) => isNeedSpecific(b, need))).map((need) => browseChip(
      browseNeed === need, need, t(BROWSE_NEED_LABEL_KEYS[need]), "bneed")))
    .join("");
  const catalog = browsePrograms();
  const items = browseFiltered();
  const disNote = "", needNote = `<div id="browseNotes">${browseNotesHtml(items)}</div>`;
  if (isDesignV2()) return renderBrowseV2({ themeChips, levelChips, disChips, needChips, disNote, needNote, catalog, items });
  return `
  <section class="browse">
    <button class="back-link" id="b-back">${icon("arrowLeft")} Home</button>
    <div class="browse-head">
      <h1>${t("menu.browse")}</h1>
      <p>Explore all ${catalog.length} federal, provincial, territorial and local programs in our Canada-wide catalog — no questionnaire needed. Want a list tailored to you?
        <button class="linklike" id="b-start">Get my personalized results ${icon("arrowRight")}</button></p>
    </div>
    <div class="browse-search">
      ${icon("search")}
      <input type="search" id="browseInput" class="text-input"${exampleAttr("l2b.search")} value="${attrEscape(browseQuery)}" aria-label="Search benefits" />
    </div>
    <div class="browse-filters">
      <div class="browse-chiprow" role="group" aria-label="Filter by category">${themeChips}</div>
      <div class="browse-chiprow" role="group" aria-label="Filter by level">${levelChips}</div>
      <div class="browse-chiprow" role="group" aria-label="Show what is most relevant to a disability">${disChips}</div>
      <div class="browse-chiprow" role="group" aria-label="${t("browse.need.row")}">${needChips}</div>
    </div>
    ${disNote}
    ${needNote}
    <div class="browse-count" id="browseCount">${items.length} benefit${items.length === 1 ? "" : "s"}</div>
    <div id="browseResults">${browseResultsHtml(items)}</div>
  </section>`;
}
/* Design v2 catalog: filters in a sticky side column with headings, results as a grid of
   compact cards. Same filters, same order, nothing hidden by a disability or need choice. */
const browseFiltersActive = () => browseTheme !== "all" || browseLevel !== "all" || browseDis !== "all" || browseNeed !== "all" || !!browseQuery.trim();
function renderBrowseV2({ themeChips, levelChips, disChips, needChips, disNote, needNote, catalog, items }) {
  const group = (key, label, chips) => `<div class="v2-fgroup"><p class="v2-fh" id="v2fh-${key}">${t(key)}</p><div class="browse-chiprow" role="group" aria-labelledby="v2fh-${key}">${chips}</div></div>`;
  const n = items.length;
  return `
  <section class="browse v2-browse">
    <button class="back-link" id="b-back">${icon("arrowLeft")} ${t("l2b.home")}</button>
    <div class="browse-head">
      <h1>${t("menu.browse")}</h1>
      <p>${t("l2b.intro").replace("{n}", catalog.length)}
        <button class="linklike" id="b-start">${t("l2b.personal")} ${icon("arrowRight")}</button></p>
    </div>
    <div class="browse-search">
      ${icon("search")}
      <input type="search" id="browseInput" class="text-input"${exampleAttr("l2b.search")} value="${attrEscape(browseQuery)}" aria-label="${t("l2b.searchLabel")}" />
    </div>
    <div class="v2-browse-layout">
      <aside class="browse-filters v2-filters" aria-label="${t("l2b.filters")}">
        ${group("l2b.category", "", themeChips)}
        ${group("l2b.where", "", levelChips)}
        ${group("l2b.disability", "", disChips)}
        ${group("l2b.need", "", needChips)}
        <button class="btn btn-ghost v2-clear" id="bClear" type="button"${browseFiltersActive() ? "" : " hidden"}>${icon("x")} ${t("l2b.clear")}</button>
      </aside>
      <div class="v2-browse-main">
        ${disNote}
        ${needNote}
        <div class="v2-browse-bar"><h2 class="browse-count" id="browseCount">${browseCountText(n)}</h2><span class="v2-sortnote">${t("l2.exTop")}</span></div>
        <p class="sr-only" id="browseStatus" role="status"></p>
        <div id="browseResults">${browseResultsHtml(items)}</div>
      </div>
    </div>
  </section>`;
}
let browseStatusTimer = 0;
// Paper has no "Show more", so print every match and put the screen back after.
let browsePrintedFrom = 0;
window.addEventListener("beforeprint", () => {
  const grid = view === "browse" && document.querySelector("#browseResults .benefits-grid");
  if (!grid || browsePrintedFrom) return;
  const rest = browseFiltered().slice(grid.children.length);
  if (!rest.length) return;
  browsePrintedFrom = grid.children.length;
  grid.insertAdjacentHTML("beforeend", rest.map(browseCard).join(""));
});
window.addEventListener("afterprint", () => {
  const grid = browsePrintedFrom && document.querySelector("#browseResults .benefits-grid");
  while (grid && grid.children.length > browsePrintedFrom) grid.lastElementChild.remove();
  browsePrintedFrom = 0;
});
const browseCountText = (n) => isDesignV2() ? t(n === 1 ? "l2b.countOne" : "l2b.count").replace("{n}", n) : `${n} benefit${n === 1 ? "" : "s"}`;
function announceBrowseCount() {
  clearTimeout(browseStatusTimer);
  const status = document.getElementById("browseStatus");
  if (status) browseStatusTimer = setTimeout(() => {
    status.textContent = document.getElementById("browseCount")?.textContent || "";
  }, 700);
}
function refreshBrowse() {
  const results = document.getElementById("browseResults");
  const count = document.getElementById("browseCount");
  const items = browseFiltered();
  if (results) { results.innerHTML = browseResultsHtml(items); }
  const notes = document.getElementById("browseNotes");
  if (notes) notes.innerHTML = browseNotesHtml(items);
  if (count) {
    const n = items.length;
    count.textContent = browseCountText(n);
    // Screen readers hear the count once typing pauses, not after every key.
    announceBrowseCount();
  }
  document.querySelectorAll("[data-btheme]").forEach((c) => {
    c.classList.toggle("on", c.dataset.btheme === browseTheme); c.setAttribute("aria-pressed", String(c.dataset.btheme === browseTheme));
  });
  document.querySelectorAll("[data-blevel]").forEach((c) => {
    c.classList.toggle("on", c.dataset.blevel === browseLevel); c.setAttribute("aria-pressed", String(c.dataset.blevel === browseLevel));
  });
  document.querySelectorAll("[data-bdis]").forEach((c) => {
    c.classList.toggle("on", c.dataset.bdis === browseDis); c.setAttribute("aria-pressed", String(c.dataset.bdis === browseDis));
  });
  document.querySelectorAll("[data-bneed]").forEach((c) => {
    c.classList.toggle("on", c.dataset.bneed === browseNeed); c.setAttribute("aria-pressed", String(c.dataset.bneed === browseNeed));
  });
  const clear = document.getElementById("bClear");
  if (clear) clear.hidden = !browseFiltersActive();
}
function wireBrowse() {
  // On phones, show the active choice even when it started off the chip rail.
  document.querySelectorAll('.v2-filters .browse-chip[aria-pressed="true"]').forEach(chip => {
    const rail = chip.parentElement;
    const bounds = rail.getBoundingClientRect();
    const active = chip.getBoundingClientRect();
    if (rail.scrollWidth > rail.clientWidth && active.right > bounds.right) {
      rail.scrollLeft += active.left - bounds.left - (rail.clientWidth - active.width) / 2;
    }
  });
  const back = document.getElementById("b-back");
  if (back) back.addEventListener("click", () => { if (!v2ReturnHome()) setState("landing"); });
  const start = document.getElementById("b-start");
  if (start) start.addEventListener("click", () => {
    if (wizardDone()) setState("results");
    else {
      const firstMissing = visibleSteps().findIndex((step) => !stepAnswered(step));
      setState("wizard", { stepIndex: Math.max(0, firstMissing) });
    }
  });

  const clear = document.getElementById("bClear");
  if (clear) clear.addEventListener("click", () => {
    browseTheme = "all"; browseLevel = "all"; browseDis = "all"; browseNeed = "all"; browseQuery = "";
    notifyStateChange("browse-filter-change");
    render();
    const search = document.getElementById("browseInput");
    if (search) search.focus();
    announceBrowseCount();
  });

  const input = document.getElementById("browseInput");
  if (input) input.addEventListener("input", () => {
    browseQuery = input.value;
    notifyStateChange("browse-filter-change");
    refreshBrowse();
  });

  document.querySelectorAll("[data-btheme]").forEach((c) =>
    c.addEventListener("click", () => {
      browseTheme = c.dataset.btheme;
      notifyStateChange("browse-filter-change");
      refreshBrowse();
    }));
  document.querySelectorAll("[data-blevel]").forEach((c) =>
    c.addEventListener("click", () => {
      browseLevel = c.dataset.blevel;
      notifyStateChange("browse-filter-change");
      refreshBrowse();
    }));
  document.querySelectorAll("[data-bdis]").forEach((c) =>
    c.addEventListener("click", () => {
      browseDis = c.dataset.bdis;
      notifyStateChange("browse-filter-change");
      render();      // full render: the explainer line above the list has to change too
      const again = document.querySelector(`[data-bdis="${browseDis}"]`);
      if (again) again.focus();
      announceBrowseCount();
    }));
  document.querySelectorAll("[data-bneed]").forEach((c) =>
    c.addEventListener("click", () => {
      browseNeed = c.dataset.bneed;
      notifyStateChange("browse-filter-change");
      render();
      const again = document.querySelector(`[data-bneed="${browseNeed}"]`);
      if (again) again.focus();
      announceBrowseCount();
    }));

  // delegate "View guide" clicks (survives partial innerHTML refreshes)
  const results = document.getElementById("browseResults");
  if (results) results.addEventListener("click", (e) => {
    const hint = e.target.closest("[data-bsuggest]");
    if (hint && input) {
      browseQuery = input.value = hint.dataset.bsuggest;
      notifyStateChange("browse-filter-change");
      refreshBrowse();
      input.focus();
      return;
    }
    const more = e.target.closest("[data-bmore]");
    if (more) { showMoreBrowse(more.dataset.bmore === "all"); return; }
    const btn = e.target.closest(".js-detail");
    if (btn) { detailFrom = "browse"; browseOpened = btn.dataset.id; setState("detail", { detailId: btn.dataset.id }); }
  });
}

/* =============================================================================
   DETAIL — the in-app guide for one benefit
   ========================================================================== */
/* Language of a record's own text. Québec records keep the official French
   wording (b.lang === "fr"); every element that shows record text carries
   lang="fr" when the interface is in another language, so screen readers and
   browser translation read it correctly. Records without b.lang are English. */
function recLang(b) {
  return (b && b.lang) || "en";
}
function recAttr(b) {
  return b && recLang(b) !== LANG ? ` lang="${recLang(b)}"` : "";
}

/* ---------- guide building blocks (scripts/gen-guide-pages.js reuses these) ---------- */
const guideRowState = new Map(); // "program:row" -> open, for rows the person opened or closed

/* A "Label: text" item shows its label on its own line. The words do not change. */
function guideItem(item, esc = (x) => x, split = esc) {
  const m = /^([^:<>.!?]{2,42}?[ \u00a0]?:) (?=\S)/.exec(item);
  if (!m || m[1].trim().split(/\s+/).length > 6) {
    return `<li>${split(item)}</li>`;
  }
  const body = split(item.slice(m[0].length), 260 - m[0].length);
  const label = `<strong class="g-lab">${esc(m[1])}</strong>`;
  // A body in paragraphs gets its label in one too, so Read Aloud reads every part once.
  return body.startsWith("<p") ? `<li><p>${label}</p>${body}</li>` : `<li>${label} ${body}</li>`;
}
/* Long lists lead with five; the rest sit under a counted "Show N more". */
function guideList(items, { cls = "", attr = "", esc, more = "", row = "", open = false, split, item } = {}) {
  const ul = (rows, c, offset = 0) => `<ul class="g-list${c ? ` ${c}` : ""}"${attr}>${rows.map((it, i) => item ? item(it, offset + i) : guideItem(it, esc, split)).join("")}</ul>`;
  if (items.length <= 6) return ul(items, cls);
  return `${ul(items.slice(0, 5), cls)}<details class="g-show"${row ? ` data-row="${row}"` : ""}${open ? " open" : ""}><summary>${more.replace("{n}", items.length - 5)}</summary>${ul(items.slice(5), cls === "doc-list" ? "doc-more" : cls, 5)}</details>`;
}

function guidePaperCount(template, n, total) {
  return template.replace("{n}", n).replace("{total}", total);
}

function guidePaperMarks(b, items) {
  const record = b.fr ? BENEFITS.find(record => record.id === b.id) : b;
  const english = record?.detail?.documents;
  const french = b.fr?.detail?.documents;
  const tickId = text => AbilityFinderState.docTickId(b.id, text);
  return items.map((text, i) => {
    const id = tickId(english?.[i] ?? text);
    const old = french?.[i] == null ? id : tickId(french[i]);
    return { id, legacy: old === id ? "" : old, checked: topicTicks.includes(id) || topicTicks.includes(old) };
  });
}

// Shared with the static generator. Interactive prose stays outside the label.
function guidePapers(items, { id, heading, title, esc, split, attr = "", more, open, marks, count, after = "" }) {
  const ready = marks.filter(mark => mark.checked).length;
  return `<section class="guide-block guide-papers" data-guide-papers="${esc(heading)}">
    <h2 class="guide-h" id="${esc(heading)}" tabindex="-1">${esc(title)}</h2>
    <p class="doc-count" role="status" data-doc-count="${esc(count)}">${esc(guidePaperCount(count, ready, items.length))}</p>
    ${guideList(items, { cls: "doc-list", attr, more, open, row: `${id}:docs`, item: (text, i) => {
      const body = guideItem(text, esc, split).slice(4, -5);
      const { id: key, legacy, checked } = marks[i];
      const box = `<input type="checkbox" data-doc-tick="${esc(key)}"${legacy ? ` data-doc-legacy="${esc(legacy)}"` : ""}${checked ? " checked" : ""}>`;
      // A label allows phrasing content only. Leave the disclosure outside it,
      // and for text containing a link use a separate label for the checkbox.
      const tailAt = body.indexOf('<details class="k-rest"');
      const lead = tailAt < 0 ? body : body.slice(0, tailAt);
      const tail = tailAt < 0 ? "" : body.slice(tailAt);
      if (/<(?:a|details|button|input|select|textarea)\b/i.test(lead)) {
        return `<li class="doc-item doc-item-rich"><label class="doc-check">${box}<span class="sr-only">${esc(text.replace(/<[^>]+>/g, ""))}</span></label><div class="doc-text">${body}</div></li>`;
      }
      const phrasing = lead.replace(/<p(\s[^>]*)?>/g, (_, attrs = "") => `<span class="doc-paragraph"${attrs}>`).replace(/<\/p>/g, "</span>");
      return `<li class="doc-item"><label class="doc-check">${box}<span class="doc-text">${phrasing}</span></label>${tail ? `<div class="doc-text doc-tail">${tail}</div>` : ""}</li>`;
    } })}
    ${after}
  </section>`;
}

function guidePaperProperty({ heading, label, count, ready, total, esc }) {
  return `<div class="g-property"><dt>${esc(label)}</dt><dd><a class="g-paper-jump" href="#${esc(heading)}" data-guide-focus="${esc(heading)}"><span class="sr-only">${esc(label)}: </span><span data-doc-total="${esc(count)}">${esc(guidePaperCount(count, ready, total))}</span></a></dd></div>`;
}

function guideVerifiedProperty({ month, wording, label, lang, wordingLang = lang, esc }) {
  const date = new Intl.DateTimeFormat(`${lang}-CA`, { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(`${month}-01T00:00:00Z`));
  return `<div class="g-property"><dt>${esc(label)}</dt><dd><span class="verified"><time datetime="${esc(month)}" aria-hidden="true">${esc(date)}</time><span class="sr-only" lang="${esc(wordingLang)}">${esc(wording)}</span></span></dd></div>`;
}

/* One closed row under "More details". It remembers what the person did with it. */
function guideRow(b, key, title, body, { hint = "", cls = "", open = false } = {}) {
  if (!body) return "";
  const id = `${b.id}:${key}`;
  return AbilityFinderTopicIndex.ui.more({ title, hint, body, cls: `g-row g-${key}${cls ? ` ${cls}` : ""}`, open: guideRowState.has(id) ? guideRowState.get(id) : open })
    .replace("<details ", `<details data-row="${id}" `);
}
/* Remember a row or "Show more" the person toggles, and open every one for printing. */
if (typeof document !== "undefined" && document.addEventListener && typeof window !== "undefined" && window.addEventListener) {
  document.addEventListener("click", (event) => {
    const box = event.target.closest?.("summary")?.parentElement;
    if (box?.dataset.row) queueMicrotask(() => setTimeout(() => guideRowState.set(box.dataset.row, box.open)));
  });
  window.addEventListener("beforeprint", () => document.querySelectorAll(".topic-page details:not([open]), details.k-more:not([open]), details.g-show:not([open]), details.k-rest:not([open])").forEach((d) => { d.open = true; d.dataset.printOpened = ""; }));
  window.addEventListener("afterprint", () => document.querySelectorAll(".topic-page details[data-print-opened], details.k-more[data-print-opened], details.g-show[data-print-opened], details.k-rest[data-print-opened]").forEach((d) => { d.open = false; delete d.dataset.printOpened; }));
}

function listBlock(title, ic, items, ordered, attr = "", split = (x) => x) {
  if (!items || !items.length) return "";
  const tag = ordered ? "ol" : "ul";
  return `
  <section class="guide-block">
    <h2 class="guide-h">${title}</h2>
    <${tag} class="${ordered ? "g-steps" : "g-list"}"${attr}>${items.map((i) => `<li>${split(i)}</li>`).join("")}</${tag}>
  </section>`;
}

const DATA_VERIFIED = "July 2026";

/* ── Freshness that doesn't over-claim ────────────────────────────────────────
   BENEFIT_VERIFIED in public/data.js is the single source of truth for
   per-benefit review dates. Dates are month-granular, with no fabricated day.
   A benefit absent from the map is covered by the catalog review month. */

/** Machine-comparable twin of DATA_VERIFIED. Keep the two in step. */
const DATA_VERIFIED_MONTH = "2026-07";

/** Past this, the guide tells the reader to confirm the number themselves. */
const STALE_MONTHS = 9;

const MONTHS_EN = ["January","February","March","April","May","June","July","August","September","October","November","December"];
const MONTHS_FR = ["janvier","février","mars","avril","mai","juin","juillet","août","septembre","octobre","novembre","décembre"];
function orgVerifiedLabel(organization) {
  const raw = organization && organization.verified;
  if (typeof raw !== "string") return null;
  const match = /^(\d{4})-(\d{2})(?:-\d{2})?$/.exec(raw);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  if (!(month >= 1 && month <= 12)) return null;
  // Month granularity only, matching the DATA-10 rule against synthetic precision.
  const name = (LANG === "fr" ? MONTHS_FR : MONTHS_EN)[month - 1];
  return `${name} ${year}`;
}

function verifiedFor(b, now = new Date()) {
  const raw = (b && BENEFIT_VERIFIED[b.id]) || DATA_VERIFIED_MONTH; // "YYYY-MM"
  const [y, m] = raw.split("-").map(Number);
  const months = (now.getUTCFullYear() - y) * 12 + (now.getUTCMonth() - (m - 1));
  const label = `${MONTHS_EN[m - 1]} ${y}`;
  const inherited = !(b && BENEFIT_VERIFIED[b.id]);
  return { month: raw, label, inherited, wording: inherited ? `Part of the ${label} catalogue review` : `Info verified ${label}`, months: Math.max(0, months), stale: months >= STALE_MONTHS };
}

/* Phase-2 detail: tax note, FAQs, related programs and the DTC plain-words test */
function p2Sections(b) {
  const x = BENEFIT_EXTRA[b.id];
  if (!x) return { tax: "", faqs: "", related: [], plainTest: "" };
  /* "What 'severe and prolonged' actually means."
     It sits in its own row under "More details"; the six headings are the lesson. */
  const plainTest = x.plainTest
    ? `<div class="plaintest">
        <p class="pt-lead">${x.plainTest.lead}</p>
        <ol class="pt-list">
          ${x.plainTest.points
            .map(
              (pt, i) => `<li class="pt-item">
                <span class="pt-num" aria-hidden="true">${i + 1}</span>
                <div><h4>${pt.h}</h4><p>${pt.p}</p></div>
              </li>`
            )
            .join("")}
        </ol>
        <p class="pt-foot">${icon("info")} <span>${x.plainTest.foot}</span></p>
      </div>`
    : "";
  const tax = x.taxNote ? `<p>${x.taxNote}</p>` : "";
  const faqs = x.faqs && x.faqs.length
    ? x.faqs.map((f) => `<div class="g-faq"><h4>${f.q}</h4><p>${f.a}</p></div>`).join("")
    : "";
  const related = (x.related || []).map((rid) => browseCatalog().find((z) => z.id === rid)).filter(Boolean);
  return { tax, faqs, related, plainTest };
}

function renderGuideBody(b, r = evaluate(b), options = {}) {
  const inline = !!options.inline;
  const backBtn = (idn) => `<button class="back-link${idn === "d-back2" ? " bottom" : ""}" id="${idn}">${icon("arrowLeft")} ${t(typeof detailFrom !== "undefined" && detailFrom === "landing" ? "det.backHome" : typeof detailFrom !== "undefined" && detailFrom === "applications" ? "apps.back" : "det.back")}</button>`;
  const d = b.detail || {};
  const guideSteps = d.steps && d.steps.length ? d.steps : [
    "Open the official program page and review the current eligibility rules, dates and application method.",
    "Gather the documents named on the official application page; requirements can change.",
    "Apply through the official link below, then keep a copy or confirmation number for follow-up.",
  ];
  const vFresh = verifiedFor(b); // Per-benefit freshness.

  const x = BENEFIT_EXTRA[b.id] || {};
  const p2 = p2Sections(b);

  const nextAction = wizardDone() ? r.needs.find((n) => n.action) : null;
  const A = recAttr(b);
  const enNote = LANG !== "en" && recLang(b) === "en" ? `<div class="note">${t("det.enNote")}</div>` : "";
  const guideLimit = `<p class="detail-about guide-limit"><strong>${t("guide.limitLead")}</strong> ${t("guide.limitBody")}</p>`;
  const ui = typeof AbilityFinderTopicIndex === "undefined" ? null : AbilityFinderTopicIndex.ui;
  // Long text in short parts (kit: ui.prose). `split` is the same for inside a list item.
  const prose = (text, cls = "", opts = {}) => ui ? ui.prose(text, { cls, attrs: A, more: t("g2.rest"), row: b.id, state: guideRowState, ...opts }) : `<p${cls ? ` class="${cls}"` : ""}${A}>${text}</p>`;
  const split = (text, over) => ui ? prose(text, "", { inline: true, over }) : text;
  const section = (title, html, cls = "") => html ? `<section class="guide-block${cls ? ` ${cls}` : ""}"><h2 class="guide-h">${title}</h2>${html}</section>` : "";
  const list = (key, items, cls = "", more = "g2.showMore", part = split) => guideList(items, { cls, attr: A, more: t(more), row: `${b.id}:${key}`, open: guideRowState.get(`${b.id}:${key}`), split: part });
  // Who can get it: every word of it stays in view.
  const shown = (text, over) => ui ? prose(text, "", { inline: true, over, hide: false }) : text;

  // The facts strip: how much, how long, how hard. Said once, here.
  const v = valueParts(b);
  const mm = BENEFIT_META[b.id] || {};
  const di = difficultyInfo(mm.difficulty);
  // One row for one fact: the record's own timing text when it has one, else
  // the short meta wait. Two rows ("Wait for a decision" and "Processing") often
  // disagreed (site audit 2026-10, C-CONTENT-TRUST P1-09/P2-07).
  const facts = [
    b.amount ? [t(valueLabelKey(b)), `<p class="detail-amount"${A}>${reqEscape(b.amount)}</p>${v.sub ? `<p class="detail-amount-sub"${A}>${v.sub}</p>` : ""}${v.life ? `<p class="detail-amount-sub">${v.life}</p>` : ""}`] : null,
    d.time || mm.wait ? [t("g2.howLong"), `<p${A}>${d.time || mm.wait}</p>`] : null,
    mm.difficulty || mm.effort ? [t("g2.effort"), `${mm.difficulty ? `<p class="fact-diff ${di.cls}">${di.label}</p>` : ""}${mm.effort ? `<p${A}>${mm.effort}</p>` : ""}`] : null,
  ].filter(Boolean);
  const factsStrip = facts.length ? `<dl class="g-facts">${facts.map(([k, val]) => `<div><dt>${k}</dt><dd>${val}</dd></div>`).join("")}</dl>` : "";

  // What it is. About text that only repeats the summary is not shown twice.
  const aboutText = d.about && d.about !== b.summary ? d.about : "";
  const aboutData = d.aboutList && d.aboutList.items && d.aboutList.items.length ? d.aboutList : null;
  // The DTC's three routes are one closed row each, under the sentence that names them.
  const routes = b.id === "dtc" && aboutData
    ? ["Marked", "Cumulative", "Therapy"].map((name, i) => guideRow(b, `route-${i + 1}`, t(`g2.route${name}`), prose(aboutData.items[i], "", { hide: false }), { hint: t(`g2.route${name}Hint`) })).join("")
    : "";
  const what = aboutData
    ? `${aboutData.lead ? prose(aboutData.lead, "detail-about") : ""}${routes ? `<div class="g-routes">${routes}</div>` : ""}${list("about", aboutData.items.slice(routes ? 3 : 0))}`
    : aboutText ? prose(aboutText, "detail-about") : "";

  // Who can get it.
  const rules = b.eligibility && b.eligibility.items && b.eligibility.items.length ? b.eligibility : null;
  const note = rules && rules.note;
  const who = rules
    ? `<p class="eligibility-lead">${rules.mode === "any" ? t("guide.mustMeetAny") : t("guide.mustMeetAll")}</p>${list("must", rules.items, "", "g2.moreConditions", shown)}${note ? (note.items ? `${prose(note.lead, "eligibility-lead")}${list("must-note", note.items, "", "g2.moreConditions", shown)}${prose(note.after, "detail-about eligibility-note", { hide: false })}` : prose(note, "detail-about eligibility-note", { hide: false })) : ""}${guideLimit}`
    : b.requiresNote ? `${prose(b.requiresNote, "detail-about", { hide: false })}${guideLimit}` : "";

  // Optional structured amount breakdown (bands, tiers, rates) as a small table.
  // The headline amount stays in the facts strip. Cells are authored catalogue
  // content, interpolated like every other benefit field here; the guide
  // generator escapes the same cells for the static pages.
  const tiersSection = b.amountTiers && b.amountTiers.rows && b.amountTiers.rows.length
    ? section(b.amountTiers.caption || "How the amount is worked out", `<div class="tier-scroll"><table class="amount-tiers"${A}><thead><tr>${b.amountTiers.headers.map((h) => `<th scope="col">${h}</th>`).join("")}</tr></thead><tbody>${b.amountTiers.rows.map((row) => `<tr>${row.map((cell) => `<td>${cell}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`, "guide-tiers")
    : "";
  // "What it covers": covered services as a list (detail.coversList), with the
  // record's own lead line ("CLBC funds and coordinates:").
  const covers = d.coversList && d.coversList.items && d.coversList.items.length ? d.coversList : null;
  const coversSection = covers ? section(t("guide.covers"), `${covers.lead ? prose(covers.lead, "eligibility-lead") : ""}${list("covers", covers.items)}`) : "";

  const papers = d.documents || [];
  const marks = guidePaperMarks(b, papers);
  const paperHeading = `papers-${inline ? "inline" : "detail"}-${b.id}`;
  const docs = papers.length ? guidePapers(papers, {
    id: b.id, heading: paperHeading, title: t("guide.need"), attr: A,
    split, esc: reqEscape, more: t("g2.showMore"), open: guideRowState.get(`${b.id}:docs`),
    marks, count: t("g2.papersCount"),
    after: typeof AbilityFinderTopicIndex !== "undefined" ? AbilityFinderTopicIndex.docHelpHtml(b.id, { lang: LANG, app: true }) : "",
  }) : "";
  const papersProperty = papers.length ? guidePaperProperty({
    heading: paperHeading, label: t("g2.papers"), count: t("g2.papersShort"), esc: reqEscape,
    ready: marks.filter(mark => mark.checked).length, total: papers.length,
  }) : "";

  // Everything else is one closed row each under "More details".
  const row = (key, title, html, opts) => guideRow(b, key, title, html, opts);
  const count = (key, n) => t(key).replace("{n}", n);
  const routeKey = typeof AbilityFinderTopicIndex !== "undefined" && AbilityFinderTopicIndex.APPEAL_KEYS[b.id];
  const appeal = !routeKey ? "" : typeof AbilityFinderAppeals !== "undefined"
    ? AbilityFinderAppeals.guideBody(b.id, LANG, t)
    : ui.actions([ui.action({ href: `/guides/appeals#topic-${routeKey}`, title: t("appeals.steps") })]).replace("<ul ", `<ul data-appeal-slot="${b.id}" `);
  const reasons = x.denials && x.denials.length ? `<h4>${t("guide.denials")}</h4>${list("reasons", x.denials)}` : "";
  const paymentKey = typeof AbilityFinderTopicIndex !== "undefined" && AbilityFinderTopicIndex.PAYMENT_KEYS[b.id];
  const payment = !paymentKey ? "" : typeof AbilityFinderPayments !== "undefined"
    ? AbilityFinderPayments.guideBody(b.id, LANG, t)
    : ui.actions([ui.action({ href: `/guides/payments#topic-${paymentKey}`, title: t("payments.steps"), icon: "money" })]).replace("<ul ", `<ul data-payment-slot="${b.id}" `);
  const relatedGap = !inline && typeof missingPacksHtml === "function" ? missingPacksHtml(x.related || [], "packs.related") : "";
  const topicRows = typeof AbilityFinderTopicIndex === "undefined" ? [] : [
    ...Object.entries(AbilityFinderTopicIndex.META).filter(([, topic]) => topic.guideLinks.includes(b.id)).map(([id, topic]) => {
      const anchor = topic.anchors?.[b.id] || "";
      return ui.action({ href: `/guides/${id}${anchor ? `#topic-${anchor}` : ""}`, title: topic.linkText[LANG === "fr" ? "fr" : "en"], attrs: `data-open-topic="${id}" data-topic-section="${anchor}"` }).replace("<li>", '<li class="topic-cta">');
    }),
    AbilityFinderTopicIndex.movingLinkHtml(b.id, LANG, t),
    AbilityFinderTopicIndex.helpingLinkHtml(b.id, LANG, t),
  ].filter(Boolean);
  const more = [
    b.needsPractitioner && !inline ? row("finder", t("g2.finder"), practitionerFinder(b)) : "",
    p2.plainTest ? row("plain", t("g2.plainTest"), p2.plainTest) : "",
    d.tips && d.tips.length ? row("tips", t("g2.tips"), list("tips-more", d.tips, "tip-list"), { hint: count("g2.nTips", d.tips.length) }) : "",
    row("money", t("g2.money"), p2.tax),
    typeof renewalFacts === "function" && BENEFIT_RENEWALS[b.id] ? row("renew", t("g2.renew"), `<div class="renew-guide">${renewalFacts(b, BENEFIT_RENEWALS[b.id])}</div>`, { hint: reqEscape(BENEFIT_RENEWALS[b.id].hint || "") }) : "",
    appeal || reasons ? row("denied", t("g2.denied"), `${appeal}${reasons}`, { hint: routeKey && typeof AbilityFinderAppeals !== "undefined" ? reqEscape(AbilityFinderAppeals.deadlineHint(AbilityFinderAppeals.byId[b.id])) : "", open: typeof progress !== "undefined" && progress[b.id] === "denied" }) : "",
    row("pay", t("g2.pay"), payment),
    row("help", t("g2.freeHelp"), typeof freeHelpBody === "function" ? freeHelpBody(b) : "", { cls: "free-help" }),
    topicRows.length ? row("related", t("g2.related"), ui.actions(topicRows), { hint: count(topicRows.length === 1 ? "g2.nLink" : "g2.nLinks", topicRows.length) }) : "",
    row("works", t("g2.works"), (p2.related && p2.related.length ? ui.actions(p2.related.map((rb) => ui.action({ href: `/guides/${guideSlug(rb)}`, title: rb.name, attrs: `data-related-id="${rb.id}"` }))) : "") + relatedGap),
    row("faqs", t("guide.faqs"), p2.faqs),
    glossaryBlock(b),
    d.phone ? row("phone", t("g2.phone"), `<p${A}>${d.phone}</p>`) : "",
  ].filter(Boolean).join("");

  const sideStatus = matchStatusLabel(r.status);
  const unmet = r.status === "almost" ? r.needs : [];
  const sidePrompt = wizardDone() && (unmet.length || (r.status !== "no" && AbilityFinderState.FACT_REGISTRY[b.id]))
    ? renderRequirements(b, unmet, inline ? "inline" : "detail", nextAction)
    : "";
  // The match result, or the one way into the questionnaire. Shown in the side
  // card, and again above the guide on a phone (CSS shows only one of the two).
  const have = typeof receivedIds === "function" && receivedIds().includes(b.id);
  const matchBlock = wizardDone()
    ? `<div class="g-match">${have ? `<p class="g-have"><b>${t("guide.have")}</b></p><p>${t("guide.haveCheck")}</p>` : ""}<span data-fact-status="${b.id}" class="side-status ${r.status}">${sideStatus}</span><p class="match-note">${t(`g2.match.${r.status}`)}</p>${r.checkedFacts ? '<p class="checked-facts-note" lang="en">Includes facts you checked on this device.</p>' : ""}</div>`
    : `<div class="g-fit"><h2>${t("g2.fit")}</h2><p>${t("g2.fitBody")}</p></div>`;
  const primary = b.applyUrl
    ? `<a class="apply g-primary" href="${resolveUrl(b.applyUrl)}" target="_blank" rel="noopener noreferrer" data-ext><span${A}>${applyLabel(b)}</span> ${icon("external")}</a>`
    : `<p class="g-primary-text"${A}>${applyLabel(b)}</p>`;
  const actions = `<div class="g-actions">${primary}${wizardDone() ? "" : `<button class="k-btn g-secondary" type="button" data-guide-check>${t("af.check")}</button>`}</div>`;
  const link = (href, label, glyph) => `<li><a class="source-link" href="${reqEscape(resolveUrl(href))}" target="_blank" rel="noopener noreferrer" data-ext>${icon(glyph)}<span>${reqEscape(label)}</span></a></li>`;
  const checked = guideVerifiedProperty({ ...vFresh, label: t("g2.lastChecked"), lang: LANG, wordingLang: "en", esc: reqEscape });
  const stale = vFresh.stale ? `<p class="side-stale">${icon("info")} <span>${t("g2.stale").replace("{n}", vFresh.months)}</span></p>` : "";

  return `
  ${inline ? "" : `<div class="detail">
    ${backBtn("d-back")}

    <header class="detail-hero">
      <div class="detail-tags">
        ${typeBadge(b)}
        ${levelBadge(b)}
      </div>
      <h1 class="detail-title"${A}>${b.name}</h1>
      ${statusBadge(b)}${prose(b.summary, "detail-lede", { hide: false })}
    </header>`}

    <div class="detail-body g2${inline ? " inline-guide-body" : ""}">
      <div class="detail-main">
        ${factsStrip}
        <div class="g-phone">${matchBlock}${actions}${wizardDone() && unmet.length ? `<button class="source-link g-tocheck" type="button" data-guide-focus="req-${inline ? "inline" : "detail"}-${b.id}">${t("g2.toCheck")}</button>` : ""}</div>
        ${inline || typeof provinceNoticeHtml !== "function" ? "" : provinceNoticeHtml(benefitProvince(b))}
        ${enNote}
        ${b.note ? `<div class="g-note"><p class="g-note-t">${t("guide.goodToKnow")}</p>${prose(b.note)}</div>` : ""}
        ${section(t("g2.what"), what)}
        ${who ? section(t("g2.who"), who) : guideLimit}
        ${b.id === "dtc" ? `<div class="dtc-prep-guide-cta"><button class="k-act" type="button" data-open-dtc-prep>${icon("print")}<span class="k-act-t"><span>${t("dtcPrep.guideButton")}</span></span></button></div>` : ""}
        ${tiersSection}
        ${coversSection}
        ${renderBenefitDates([b], { headingId: `dates-to-know-${reqEscape(b.id)}`, inGuide: true })}
        ${listBlock(t("guide.how"), "compass", guideSteps, true, d.steps && d.steps.length ? A : "", split)}
        ${docs}
        ${more ? `<section class="g-more"><h2 class="guide-h">${t("g2.details")}</h2>${more}</section>` : ""}
        ${inline ? `<div class="inline-guide-full"><button class="inline-guide-full-link" type="button" data-open-full-guide="${b.id}">${t("guide.openFull")} ${icon("arrowRight")}</button></div>` : ""}
      </div>

      <aside class="detail-side">
        <div class="side-card">
          ${matchBlock}
          ${actions}
          <dl class="g-properties">
            ${inline ? "" : `<div class="g-property side-track"><dt>${t("g2.progress")}</dt><dd>${statusControl(b)}</dd></div>`}
            ${papersProperty}
            ${checked}
          </dl>
          ${stale}
          ${sidePrompt}
          ${nextAction ? `<a class="k-btn side-next-action" href="${nextAction.action.url}" target="_blank" rel="noopener noreferrer" data-ext>${nextAction.action.text} ${icon("external")}</a>` : ""}
          <ul class="g-links">
            ${!inline && progress[b.id] ? `<li><button class="source-link" type="button" data-open-applications>${icon("bookmark")}<span>${t("apps.open")}</span></button></li>` : ""}
            ${b.declarationUrl ? link(b.declarationUrl, b.declarationText || t("g2.declaration"), "list") : ""}
            ${link(b.source, t("det.official"), "external")}
            ${inline ? "" : `<li><button class="source-link copy-link" type="button" data-copy-guide-link="${b.id}">${icon("link")}<span data-copy-label>${t("g2.copy")}</span></button></li>`}
            ${typeof suggestFixButton === "function" ? `<li>${suggestFixButton(b.id)}</li>` : ""}
          </ul>
        </div>
      </aside>
    </div>

    ${inline ? "" : `${backBtn("d-back2")}</div>${unmet.length ? `<article class="print-action-plan" aria-hidden="true" lang="en"><h1 lang="${recLang(b)}">${reqEscape(b.name)}</h1><p lang="${recLang(b)}">${reqEscape(b.summary)}</p><p><b>Official link:</b> ${reqEscape(resolveUrl(b.applyUrl || b.source))}</p>${reqPrint(unmet)}</article>` : ""}`}`;
}

function renderDetail(id) {
  const b = browseCatalog().find((x) => x.id === id);
  if (!b) return `<div class="card">Not found. <button class="back-link" id="d-back">${icon("arrowLeft")} ${t("det.back")}</button></div>`;
  return renderGuideBody(b, evaluate(b));
}

function wireDetail() {
  // Always return to results predictably (works whether the guide was opened
  // in-session or reloaded directly). The browser's own Back button is handled
  // separately by the popstate listener.
  ["d-back", "d-back2"].forEach((id) => {
    const el = document.getElementById(id);
    if (el) el.addEventListener("click", () => {
      if (v2ReturnHome()) return;
      browseFocus = detailFrom === "browse" ? browseOpened : null;
      setState(["browse", "landing", "applications"].includes(detailFrom) ? detailFrom : "results");
    });
  });

  wireGuideInteractions(document.querySelector(".detail") || document);
  wireSideTrack();
}

/* The guide page's own progress control (cards on the results list have theirs). */
function wireSideTrack() {
  const box = document.querySelector(".side-track");
  if (!box) return;
  box.addEventListener("change", (event) => {
    const select = event.target.closest("[data-track]");
    if (select) {
      setStage(select.dataset.track, select.value);
      render();
      document.querySelector(".side-track [data-track]")?.focus();
      return;
    }
    const date = event.target.closest("[data-track-date]");
    if (date) saveSentDate(date);
  });
  box.closest(".side-card")?.querySelector("[data-open-applications]")?.addEventListener("click", () => setState("applications"));
}

/* A date field fires while its parts are still being typed, so it is never re-rendered
   here, and a half-typed year is ignored rather than stored. */
function saveSentDate(input) {
  const id = input.dataset.trackDate;
  if (!input.value) delete progressDates[id];
  else if (input.value > isoToday()) { input.value = progressDates[id] || ""; return false; }
  else if (input.value >= "2000-01-01") progressDates[id] = input.value;
  else return false;
  notifyStateChange("progress-change");
  return true;
}

function wireTopicLinks(root) {
  root.querySelectorAll("[data-open-topic]").forEach((btn) =>
    btn.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      // Back returns to this guide, also when it was open inside the results list.
      if (btn.closest(".inline-guide")) detailFrom = "results";
      const benefit = btn.closest(".inline-guide")?.id.replace("guide-panel-", "");
      if (benefit) detailId = benefit;
      navigateTopic(btn.dataset.openTopic, null, btn.dataset.topicSection);
    }));
}
function wireGuideInteractions(root) {
  if (!root || root.dataset.guideWired === "true") return;
  // Hidden result guides are pre-rendered. Only request appeal data on expansion.
  const slot = root.querySelector("[data-appeal-slot]");
  if (slot) {
    void ensureAppeals().then(() => {
      if (!slot.isConnected) return;
      const block = document.createElement("div");
      block.innerHTML = AbilityFinderAppeals.guideBody(slot.dataset.appealSlot, LANG, t);
      const hint = AbilityFinderAppeals.deadlineHint(AbilityFinderAppeals.byId[slot.dataset.appealSlot]);
      if (hint) slot.closest("details")?.querySelector(":scope > summary")?.insertAdjacentHTML("beforeend", `<span class="k-more-h">${reqEscape(hint)}</span>`);
      slot.replaceWith(block);
      wireTopicLinks(block);
    }).catch(() => { /* The static link remains usable offline from the app. */ });
  }
  const paymentSlot = root.querySelector("[data-payment-slot]");
  if (paymentSlot) {
    void ensurePayments().then(() => {
      if (!paymentSlot.isConnected) return;
      const block = document.createElement("div");
      block.innerHTML = AbilityFinderPayments.guideBody(paymentSlot.dataset.paymentSlot, LANG, t);
      paymentSlot.replaceWith(block);
      wireTopicLinks(block);
    }).catch(() => { /* The static link remains usable offline from the app. */ });
  }
  root.dataset.guideWired = "true";
  wireBenefitDateButtons(root);
  root.addEventListener("change", (event) => {
    const box = event.target.closest("[data-doc-tick]");
    if (!box) return;
    const { docTick: id, docLegacy: legacy } = box.dataset;
    const otherTicks = topicTicks.filter(tick => tick !== id && tick !== legacy);
    topicTicks = AbilityFinderState.cleanTopicTicks(box.checked ? [id, ...otherTicks] : otherTicks, PERSISTENCE_SELECTIONS);
    const papers = box.closest("[data-guide-papers]");
    const inputs = [...papers.querySelectorAll("[data-doc-tick]")];
    const ready = inputs.filter(input => input.checked).length;
    const status = papers.querySelector("[data-doc-count]");
    const total = papers.closest(".g2").querySelector("[data-doc-total]");
    status.textContent = guidePaperCount(status.dataset.docCount, ready, inputs.length);
    if (total) total.textContent = guidePaperCount(total.dataset.docTotal, ready, inputs.length);
    notifyStateChange("topicTicks");
  });
  root.querySelectorAll("[data-copy-guide-link]").forEach((btn) => btn.addEventListener("click", async () => {
    const gid = btn.getAttribute("data-copy-guide-link");
    if (!gid) return;
    const url = `https://abilityfinder.ca/guides/${gid}`; // id-only canonical guide URL — no wizard/profile data
    const label = btn.querySelector("[data-copy-label]");
    try {
      if (!navigator.clipboard?.writeText) throw new Error("no clipboard");
      await navigator.clipboard.writeText(url);
      label.textContent = t("g2.copied");
      window.setTimeout(() => { label.textContent = t("g2.copy"); }, 1800);
    } catch (_) {
      label.textContent = url;
    }
  }));
  // "check my eligibility" CTA (shown when the wizard isn't done yet)
  root.querySelectorAll("[data-guide-check]").forEach((check) =>
    check.addEventListener("click", () => setState("wizard", { stepIndex: 0 }))
  );

  // Related benefits keep their existing deep-link route.
  root.querySelectorAll("[data-related-id]").forEach((link) =>
    link.addEventListener("click", (event) => {
      if (event.button !== 0 || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
      event.preventDefault();
      setState("detail", { detailId: link.dataset.relatedId });
    })
  );
  root.querySelectorAll("[data-guide-focus]").forEach((btn) => btn.addEventListener("click", (event) => {
    const target = document.getElementById(btn.dataset.guideFocus);
    if (!target) return;
    event.preventDefault();
    target.focus({ preventScroll: true });
    target.scrollIntoView({ block: "start" });
  }));

  // The DTC guide links to the printable practitioner-visit preparation sheet.
  wireTopicLinks(root);
  root.querySelectorAll("[data-open-dtc-prep]").forEach((btn) =>
    btn.addEventListener("click", () => navigateDtcPrep("detail"))
  );

  // Each inline guide owns its finder controls, so several open cards never clash.
  const updateFinderLinks = (coords) => {
    root.querySelectorAll(".finder-search").forEach((a) => {
      a.href = mapsSearchUrl(a.dataset.ptype, coords);
    });
  };
  const postal = root.querySelector("[data-finder-postal]");
  if (postal)
    postal.addEventListener("input", () => {
      answers.postal = postal.value.trim() || null;
      // Free-text postal searches stay in memory only; they are deliberately
      // outside the persisted-state whitelist.
      updateFinderLinks(null);
    });
  // "Answer a few questions" nudge — only rendered when the wizard isn't done.
  const finderWizard = root.querySelector("[data-finder-wizard]");
  if (finderWizard)
    finderWizard.addEventListener("click", () => setState("wizard", { stepIndex: 0 }));
  const loc = root.querySelector("[data-finder-loc]");
  const note = root.querySelector("[data-finder-note]");
  if (loc)
    loc.addEventListener("click", () => {
      if (!navigator.geolocation) { if (note) note.textContent = t("finder.locUnsupported"); return; }
      loc.disabled = true;
      if (note) note.textContent = t("finder.locating");
      navigator.geolocation.getCurrentPosition(
        (p) => {
          updateFinderLinks({ lat: p.coords.latitude, lng: p.coords.longitude });
          loc.disabled = false;
          if (note) note.textContent = t("finder.located");
        },
        (err) => {
          loc.disabled = false;
          if (note)
            note.textContent =
              err.code === 1 ? t("finder.locBlocked")
              : err.code === 3 ? t("finder.locTimeout")
              : t("finder.locFail");
        },
        { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 }
      );
    });
}

/* ------------------------------------------------------------------ boot */
/* ── Scroll reveal ────────────────────────────────────────────────────────────
   Sections rise+fade in as they enter view; hairlines draw themselves.

   Three rules this obeys, because the audience is disabled people and motion is
   not a free garnish:
   1. FAIL VISIBLE. `.reveal` hides nothing until JS adds `.reveal-ready` to
      <html>. No JS, JS error, slow parse → the page is just... a page. Nobody
      ever stares at blank space because an observer didn't fire.
   2. Reduced motion wins — both the OS setting and the in-app toggle, checked
      live rather than once at boot, since the toggle can flip mid-session.
   3. Reveal once, then forget. Re-animating on every scroll-by is nausea, not
      delight, and it makes re-reading a paragraph hostile. */
let revealObserver = null;

const motionOff = () =>
  window.matchMedia("(prefers-reduced-motion: reduce)").matches ||
  document.body.classList.contains("a11y-nomotion");

/** Reveal everything, now, and stop trying to be clever. */
function revealAll(root = document) {
  document.documentElement.classList.remove("reveal-ready");
  root.querySelectorAll(".reveal").forEach((el) => el.classList.add("in"));
}

function wireReveals(root = document) {
  if (motionOff()) {
    revealAll(root); // toggle may have flipped mid-animation
    return;
  }

  // If we have no viewport we cannot reason about "on screen", and an
  // IntersectionObserver can never fire against a zero-height root — every
  // .reveal would stay at opacity 0 forever. Seen for real in an embedded
  // browser pane reporting innerHeight === 0. Don't gamble: just show it.
  if (!window.innerHeight || typeof IntersectionObserver === "undefined") {
    revealAll(root);
    return;
  }

  document.documentElement.classList.add("reveal-ready");

  if (!revealObserver) {
    revealObserver = new IntersectionObserver(
      (entries) => {
        for (const e of entries) {
          if (!e.isIntersecting) continue;
          e.target.classList.add("in");
          revealObserver.unobserve(e.target); // once only
        }
      },
      // Fire a little before it hits the viewport so it's already settling when
      // you get there — a reveal you watch happen is a reveal that's too slow.
      { rootMargin: "0px 0px -8% 0px", threshold: 0.08 }
    );
  }

  const pending = [];
  root.querySelectorAll(".reveal:not(.in)").forEach((el) => {
    // Already on screen at render (e.g. the top of a guide)? Show it now —
    // don't make someone scroll to reveal what they're already looking at.
    const r = el.getBoundingClientRect();
    if (r.top < window.innerHeight * 0.92) el.classList.add("in");
    else {
      pending.push(el);
      revealObserver.observe(el);
    }
  });

  // WATCHDOG. Hiding content behind an animation is a bet that the animation
  // will run. If that bet ever loses — observer wedged, layout thrash, some
  // browser we didn't test — a disabled person is left staring at blank space
  // where their benefit information should be. Nothing about this effect is
  // worth that, so after 3s anything still waiting is simply shown.
  if (pending.length) {
    clearTimeout(wireReveals._watchdog);
    wireReveals._watchdog = setTimeout(() => {
      pending.forEach((el) => {
        if (!el.isConnected) return;
        const r = el.getBoundingClientRect();
        if (r.top < window.innerHeight) el.classList.add("in");
      });
    }, 3000);
  }
}

/* ── Assistant ────────────────────────────────────────────────────────────────
   Talks to POST /api/ask on our own origin (hence CSP connect-src 'self' needs
   no change). Backed by Workers AI on the free allocation, so it can run out;
   that is a normal state, not an error, and is worded as such.

   Opt-in on purpose: this sends the current conversation off the device. The
   separate feedback form is also opt-in. Assistant consent is remembered. */
let askHistory = [];
let askBusy = false;
const ASK_MAX_MESSAGES = 20; // matches the Worker MAX_TURNS (10 exchanges)
let askController = null;
let askCancelled = false;
const askTimeoutMs = () => Number(window.__ASK_TIMEOUT_MS) || 30000; // idle/inactivity bound
const fbTimeoutMs = () => Number(window.__FB_TIMEOUT_MS) || 15000;

function askConsented() {
  return askConsent;
}

function askBubble(cls, text) {
  const log = document.getElementById("askLog");
  const el = document.createElement("div");
  el.className = `ask-msg ${cls}`;
  el.textContent = text; // textContent, never innerHTML — model output is untrusted
  log.appendChild(el);
  log.scrollTop = log.scrollHeight;
  return el;
}

function askErrorBubble(message, code) {
  const bubble = askBubble("err", message);
  if (code === "daily_limit") {
    const link = document.createElement("a");
    link.href = "/guides/";
    link.textContent = t("ask.programGuides");
    bubble.append(" ", link);
  }
}

function askAnnounce(msg) {
  const live = document.getElementById("askLive");
  if (live) live.textContent = msg;
}

function askSetBusy(busy) {
  askBusy = busy;
  const send = document.getElementById("askSend");
  const stop = document.getElementById("askStop");
  if (document.activeElement === (busy ? send : stop)) document.getElementById("askInput")?.focus();
  if (send) send.hidden = busy;
  if (stop) stop.hidden = !busy;
}

/* The server sends a fixed code with each error. Say it in the page language, never in the
   server's own words, and fall back to a general message for a code we do not know. */
const SERVER_ERRORS = {
  ask: { daily_limit: "ask.dailyLimit", busy: "ask.busy", rate_limited: "ask.tooFast", too_long: "ask.tooLong", unavailable: "ask.unavailable", forbidden: "err.forbidden" },
  fb: { rate_limited: "fb.tooFast", too_long: "fb.tooLong", unavailable: "fb.unavailable", send_failed: "fb.unavailable", forbidden: "err.forbidden" },
};
function serverErrorText(kind, code) {
  const known = Object.prototype.hasOwnProperty.call(SERVER_ERRORS[kind], String(code));
  return t(known ? SERVER_ERRORS[kind][code] : kind === "ask" ? "ask.generic" : "fb.failGeneric");
}

async function askSend(question) {
  askHistory.push({ role: "user", content: question });
  askBubble("me", question);
  askSetBusy(true);
  askAnnounce(t("ask.thinking"));

  const bubble = askBubble("bot", "");
  let answer = "";
  let finished = false;
  let lengthLimited = false; // the server stopped the answer at its length limit
  askCancelled = false;
  let askTimedOut = false;
  let idleTimer = null;
  const controller = new AbortController();
  askController = controller;
  const clearIdle = () => { if (idleTimer) { clearTimeout(idleTimer); idleTimer = null; } };
  const bumpIdle = () => { clearIdle(); idleTimer = setTimeout(() => { askTimedOut = true; controller.abort(); }, askTimeoutMs()); };
  const interrupted = (fallback, code) => {
    // Keep released text on screen, but drop the whole exchange from request history.
    askHistory.pop();
    const partial = answer.trim() !== "";
    if (!partial) bubble.remove();
    const message = askCancelled ? t("ask.stopped") : partial ? t("ask.cutShort") : fallback;
    if (askCancelled) askBubble("note", message);
    else askErrorBubble(message, partial ? undefined : code);
    askAnnounce(message);
  };

  try {
    bumpIdle();
    const res = await fetch("/api/ask", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ messages: askHistory, lang: LANG }),
      signal: controller.signal,
    });
    if (controller !== askController) return;
    if (!res.ok) {
      clearIdle();
      let code;
      try { code = (await res.json()).code; } catch (e) {}
      const msg = serverErrorText("ask", code);
      if (controller !== askController) return;
      bubble.remove();
      askErrorBubble(msg, code);
      askHistory.pop();
      if (code === "too_long" || askHistory.length >= ASK_MAX_MESSAGES) showAskCap(msg);
      else askAnnounce(msg);
      return;
    }
    const reader = res.body.getReader();
    const decoder = new TextDecoder();
    let buf = "";
    let failed = null;
    while (!finished && !failed) {
      const { done, value } = await reader.read();
      if (controller !== askController) return;
      if (controller.signal.aborted) throw controller.signal.reason;
      if (done) break;
      bumpIdle();
      buf += decoder.decode(value, { stream: true });
      const parts = buf.split("\n\n");
      buf = parts.pop() ?? "";
      for (const part of parts) {
        const ev = /^event:\s*(.+)$/m.exec(part)?.[1]?.trim();
        const dataLine = /^data:\s*(.+)$/m.exec(part)?.[1];
        if (!ev || !dataLine) continue;
        let data;
        try { data = JSON.parse(dataLine); } catch (e) { continue; }
        if (ev === "delta" && data.text !== undefined && data.text !== null) {
          answer += data.text;
          bubble.textContent = answer;
          document.getElementById("askLog").scrollTop = 99999;
        } else if (ev === "error") {
          failed = { message: serverErrorText("ask", data.code), code: data.code };
          break;
        } else if (ev === "done") {
          finished = true;
          lengthLimited = data.finish_reason === "length";
          break;
        }
      }
    }
    clearIdle();
    if (finished || failed) reader.cancel().catch(() => {});
    if (failed) {
      interrupted(failed.message, failed.code);
    } else if (!finished && answer.trim() !== "") {
      interrupted();
    } else if (answer.trim() === "") {
      bubble.remove(); const m = t("ask.noreply"); askBubble("err", m); askAnnounce(m); askHistory.pop();
    } else {
      askHistory.push({ role: "assistant", content: answer });
      if (lengthLimited) {
        askBubble("note", t("ask.lengthCut"));
        answer += `\n${t("ask.lengthCut")}`; // announced with the answer
      }
      if (askHistory.length >= ASK_MAX_MESSAGES) showAskCap(answer);
      else askAnnounce(answer);
    }
  } catch (e) {
    clearIdle();
    if (controller !== askController) return;
    interrupted(askTimedOut ? t("ask.timeout") : t("ask.netfail"));
  } finally {
    clearIdle();
    if (controller === askController) {
      askController = null;
      askSetBusy(false);
    }
  }
}

function showAskCap(message) {
  const newBtn = document.getElementById("askNew");
  const input = document.getElementById("askInput");
  const send = document.getElementById("askSend");
  if (newBtn) { newBtn.hidden = false; newBtn.textContent = t("ask.new"); }
  if ([input, send, document.getElementById("askStop")].includes(document.activeElement)) newBtn?.focus();
  if (input) input.disabled = true;
  if (send) send.disabled = true;
  askAnnounce(`${message} ${t("ask.capReached")}`);
}
function resetAskConversation(restoring = false) {
  askController?.abort();
  askController = null;
  askSetBusy(false);
  askHistory = []; // in-memory only; questionnaire/profile answers are untouched
  const log = document.getElementById("askLog");
  if (log) {
    log.innerHTML = "";
    log.appendChild(askHint());
  }
  const newBtn = document.getElementById("askNew");
  const input = document.getElementById("askInput");
  const send = document.getElementById("askSend");
  if (newBtn) newBtn.hidden = true;
  if (send) send.disabled = false;
  if (input) { input.disabled = false; input.value = ""; if (!restoring) input.focus(); }
  askAnnounce(restoring ? "" : t("ask.newStarted"));
}

function askHint() {
  const hint = document.createElement("p");
  hint.className = "ask-hint";
  hint.dataset.i18n = "ask.hint";
  hint.textContent = t("ask.hint");
  return hint;
}

function wireAssistant() {
  const fab = document.getElementById("askFab");
  const panel = document.getElementById("askPanel");
  const consent = document.getElementById("askConsent");
  const bodyEl = document.getElementById("askBody");
  const input = document.getElementById("askInput");
  const form = document.getElementById("askForm");
  if (!fab || !panel) return;

  // On phones away from the home page the round button is hidden, so focus goes back to the menu.
  const focusOpener = () => (fab.offsetParent ? fab : document.getElementById("headerMenuToggle")).focus();
  const showChat = () => {
    consent.hidden = true;
    bodyEl.hidden = false;
    const log = document.getElementById("askLog");
    if (!log.children.length) log.appendChild(askHint());
  };

  const open = (yes) => {
    panel.hidden = !yes;
    fab.setAttribute("aria-expanded", String(yes));
    if (!yes) return;
    if (askConsented()) { showChat(); input.focus(); }
    else document.getElementById("askAccept").focus();
  };

  fab.addEventListener("click", () => open(panel.hidden));
  document.getElementById("askClose").addEventListener("click", () => { open(false); focusOpener(); });
  const askStop = document.getElementById("askStop");
  if (askStop) askStop.addEventListener("click", () => { input.focus(); askCancelled = true; if (askController) askController.abort(); });
  const askNew = document.getElementById("askNew");
  if (askNew) askNew.addEventListener("click", () => resetAskConversation());

  document.getElementById("askAccept").addEventListener("click", () => {
    askConsent = true;
    notifyStateChange("assistant-consent");
    showChat();
    input.focus();
  });

  // Esc closes, matching the rest of the app's panels.
  document.addEventListener("keydown", (e) => {
    if (e.key !== "Escape" || e.defaultPrevented || panel.hidden) return;
    const otherDialog = document.querySelector('dialog[open], [aria-modal="true"]:not([hidden])');
    if (otherDialog?.getClientRects().length || document.activeElement?.closest('[role="dialog"]:not(#askPanel), [role="alertdialog"]')) return;
    e.preventDefault();
    open(false);
    focusOpener();
  });

  const submitQuestion = (e) => {
    e.preventDefault();
    const q = input.value.trim();
    if (!q || askBusy) return;
    input.focus();
    input.value = "";
    askSend(q);
  };
  // Enter and Send use the same path. Shift+Enter makes a new line.
  input.addEventListener("keydown", (e) => {
    if (e.key === "Enter" && !e.shiftKey && !e.isComposing && e.keyCode !== 229) submitQuestion(e);
  });
  form.addEventListener("submit", submitQuestion);
}

document.addEventListener("DOMContentLoaded", async () => {
  try {
  if (!DATA_PACKS && typeof BENEFIT_INDEX !== "undefined") {
    const fallback = document.querySelector("script[data-full-source]")?.getAttribute("data-full-source");
    await loadDataScript(fallback || assetUrl("data.js"));
  }
  await loadState();
  // Restore all records needed by results, saved follow-ups and deep links
  // before readiness is signalled. Landing never waits for province data.
  // A topic that cannot download is reported by render(), with a retry.
  // Only known deep links. Consume tool links so a reload after import
  // opens the saved destination rather than returning to the file picker.
  let pendingFix = null, pendingFeedback = false;
  const entry = history.state;
  const homeEntry = entry?.homeFrom || (entry?.view === "landing" && entry.homeControls) ? entry : null;
  if (homeEntry) {
    ({ view, stepIndex, detailId, topicId } = homeEntry);
    if (view === "detail") detailFrom = "landing";
    if (view === "landing") ({ v2CatsProv, v2LifeSelected, v2ExploreProv, v2ExploreTheme } = homeEntry.homeControls);
  } else try {
    const params = new URLSearchParams(window.location.search);
    // A link from a French or English page opens the app in that language. First, so the
    // handlers below can still clear the rest of the address.
    const asked = params.get("lang");
    if (asked === "en" || asked === "fr") {
      LANG = asked;
      persistLang();
      params.delete("lang");
      history.replaceState(history.state, "", window.location.pathname + (String(params) && `?${params}`) + window.location.hash);
    }
    const paper = params.has("view") ? params.get("view") : history.state?.view;
    if (paper === "letter" || paper === "tribunal") {
      const id = params.has("view") ? params.get("for") : history.state.detailId;
      detailId = Object.prototype.hasOwnProperty.call(AbilityFinderTopicIndex.APPEAL_KEYS, id) ? id : null;
      view = detailId ? paper : "topic";
      topicId = detailId ? null : "appeals";
      history.replaceState(null, "", window.location.pathname);
    }
    if (["applications", "backup", "summary"].includes(params.get("view"))) {
      view = params.get("view");
      history.replaceState(null, "", window.location.pathname);
    }
    if (["privacy", "about"].includes(params.get("view"))) view = params.get("view");
    // The guide pages are in English, so a French link to a topic opens it here.
    if (params.get("view") === "topic" && AbilityFinderTopicIndex.IDS.includes(params.get("for"))) {
      view = "topic";
      topicId = params.get("for");
      history.replaceState(null, "", window.location.pathname);
    }
    // "Feedback form" on a permanent page: the form is on the home page.
    if (params.get("view") === "feedback") {
      view = "landing";
      pendingFeedback = true;
      history.replaceState(null, "", window.location.pathname);
    }
    // The questionnaire button on a static guide opens the first question.
    if (params.get("view") === "wizard") {
      view = "wizard";
      stepIndex = 0;
      history.replaceState(null, "", window.location.pathname);
    }
    // "More help" on a static guide: the full list, for that guide's province only.
    if (params.get("view") === "help") {
      view = "help";
      helpTopic = "free-help";
      const place = params.get("in");
      helpProvince = knownDirectoryPlace(place) || place === "CA" ? place : null;
    }
    // "Suggest a fix" from a static guide page: only a known listing id is honoured.
    const fix = params.get("fix");
    if (fix && /^[a-z0-9-]{1,80}$/.test(fix)) pendingFix = fix;
  } catch (_) { /* malformed query strings must never block boot */ }
  if (view === "topic") await ensureTopics().catch(() => {});
  // A file that does not load must not stop the site: render() asks again and offers a retry.
  const routeFiles = ensureRouteFiles(view).catch(() => {});
  if (view !== "landing" && view !== "backup") await Promise.all([
    ensurePacks(packsForView()).catch(() => {}),
    settleExtraPacks(missingPacks([answers.province, ...extraPacksForView()])),
  ]);
  await routeFiles;
  if (!routeFilesFor(view).length) await Promise.all([updatesNotLoaded() && settleUpdates(), grantsNotLoaded() && settleGrants()]);
  applyA11y();
  applyStaticI18n();
  wireAccessibility();
  wireAssistant();
  wireHeaderMenu();
  const skipLink = document.getElementById("skipLink");
  if (skipLink) skipLink.addEventListener("click", (e) => { e.preventDefault(); const main = document.getElementById("app"); if (main) { main.setAttribute("tabindex", "-1"); main.focus(); } });
  // e2e readiness (#200): tests treat a non-null history.state as "app fully
  // wired" (see e2e/app-ready.js waitForAppReady). This MUST stay AFTER
  // wireAccessibility() above; test/app-init-order.test.js guards the order so a
  // future reorder cannot silently disarm the readiness wait.
  // After a reload of the same page, Back and an opened topic section still work.
  const kept = entry && !homeEntry && entry.view === view && entry.topicId === topicId ? { inApp: entry.inApp, section: entry.section, ...(entry.editing ? { editing: true } : {}) } : null;
  // A reload in the middle of an edit: the saved answers are back, still with Cancel and Done.
  if (kept?.editing && ["wizard", "help"].includes(view)) {
    editingReturn = true;
    editBefore = { answers: cloneAnswers(), confirmedFacts };
  }
  if (view === "topic" && kept?.section) pendingTopicSection = kept.section;
  history.replaceState({ ...homeEntry, ...kept, view, stepIndex, detailId, topicId }, "");
  render();
  if (!document.querySelector(".render-error")) baselineProgramChanges();
  if (pendingFeedback) showFeedbackForm();
  if (pendingFix) {
    const id = pendingFix;
    const pack = CATALOGUE_INDEX.find((row) => row[0] === id);
    Promise.all(pack ? [ensurePacks([pack[2]].filter(Boolean))] : ["orgs-data.js", "grants-data.js"].map(ensureRouteFile)).catch(() => {}).then(() => {
      if (openCorrection(id)) history.replaceState(history.state, "", window.location.pathname);
    });
  }

  // language switcher
  const langBtn = document.getElementById("langBtn");
  if (langBtn) langBtn.addEventListener("click", toggleLang);

  // light / dark theme toggle (initial theme is set by theme-init.js in <head>)
  const themeBtn = document.getElementById("themeToggle");
  if (themeBtn)
    themeBtn.addEventListener("click", () => {
      const cur = document.documentElement.getAttribute("data-theme") === "light" ? "light" : "dark";
      const next = cur === "light" ? "dark" : "light";
      document.documentElement.setAttribute("data-theme", next);
      AbilityFinderDisplay.prefs.set("theme", next);
      notifyStateChange("theme-change");
    });

  AbilityFinderDisplay.prefs.listen((key, value) => {
    if (key === "theme") document.documentElement.setAttribute("data-theme", value);
    else { a11y.fontScale = value; applyA11y(); }
  });

  // subtle nav border once the page is scrolled
  const nav = document.getElementById("nav");
  const onScroll = () => nav && nav.classList.toggle("scrolled", window.scrollY > 8);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();

  // Logo → start over from scratch (clears answers + tracked progress)
  const brand = document.getElementById("brandHome");
  if (brand)
    brand.addEventListener("click", (e) => {
      e.preventDefault();
      return startOver();
    });

  document.getElementById("app").addEventListener("click", event => {
    const edit = event.target.closest("[data-edit]");
    if (edit) {
      editingReturn = true;
      editBefore = { answers: cloneAnswers(), confirmedFacts };
      setState("wizard", { stepIndex: Number(edit.dataset.edit) });
      return;
    }
    const link = event.target.closest("[data-letter], [data-tribunal]");
    if (!link || event.button || event.ctrlKey || event.metaKey || event.shiftKey || event.altKey) return;
    event.preventDefault();
    if (link.dataset.tribunal) setState("tribunal", { detailId: link.dataset.tribunal });
    else setState("letter", { detailId: link.dataset.letter });
  });

  // "Suggest a fix" buttons anywhere in the app (guides, grants, organizations).
  document.addEventListener("click", (e) => {
    const fix = e.target.closest("[data-suggest-fix]");
    if (fix) { e.preventDefault(); openCorrection(fix.dataset.suggestFix); }
  });

  // Guarantee every external link opens in a NEW tab (never navigates away).
  document.addEventListener("click", (e) => {
    const a = e.target.closest("a[data-ext]");
    if (!a) return;
    e.preventDefault();
    window.open(a.href, "_blank", "noopener");
  });
  window.AbilityFinderStartup?.ready();
  } catch (error) {
    console.error("AbilityFinder startup failed", error);
    window.AbilityFinderStartup?.fail();
  }
});
