#!/usr/bin/env node
/** Generate static, indexable benefit guide pages from public/data.js. */
const fs = require("fs");
const path = require("path");
const vm = require("vm");
const { programStatus } = require("../public/programStatus.js");
const { t } = require("../public/i18n.js");
const { docTickId } = require("../public/stateManager.js");
const { TOPICS, renderSections } = require("../public/topics.js");
const { docHelpHtml, ui, movingLinkHtml, helpingLinkHtml } = require("../public/topicIndex.js");
const appeals = require("../public/appeals.js");
const payments = require("../public/payments.js");
const moving = require("../public/moving.js");
const helping = require("../public/helping.js");
const helpToday = require("../public/helpToday.js");
const sharePack = require("../public/sharePack.js");
const sitePages = require("../public/sitePages.js");
const freeHelp = require("../public/freeHelp.js");
const { assetRef } = require("./lib/assets");
// The build day comes from the changelog, not the clock, so the same sources give
// the same files on any day. The visitor's browser refreshes each status badge.
const buildDay = vm.runInNewContext(
  fs.readFileSync(path.join(__dirname, "..", "public", "changelog.js"), "utf8") + "\nDATA_CHANGELOG"
).map((entry) => entry.date).sort().at(-1);

const ROOT = path.join(__dirname, "..");
const DATA = path.join(ROOT, "public", "data.js");
const APP = path.join(ROOT, "public", "app.js");
const OUT_DIR = path.join(ROOT, "public", "guides");
const SITEMAP = path.join(ROOT, "public", "sitemap.xml");

// Reuse gen-benefits-context.js's loading technique: data.js is a classic
// browser script, so evaluate it in an isolated VM and expose BENEFITS.
const ctx = { window: {}, document: {}, console };
vm.createContext(ctx);
vm.runInContext(
  fs.readFileSync(DATA, "utf8") +
    '\n;globalThis.__B = typeof BENEFITS !== "undefined" ? BENEFITS : null;' +
    '\n;globalThis.__M = typeof BENEFIT_META !== "undefined" ? BENEFIT_META : null;' +
    '\n;globalThis.__D = typeof BENEFIT_DATES !== "undefined" ? BENEFIT_DATES : {};' +
    '\n;globalThis.__R = typeof BENEFIT_RENEWALS !== "undefined" ? BENEFIT_RENEWALS : {};' +
    '\n;globalThis.__STATUS = typeof BENEFIT_STATUS !== "undefined" ? BENEFIT_STATUS : {};' +
    '\n;globalThis.__GLOSS = typeof glossaryTermsFor === "function" ? glossaryTermsFor : () => [];' +
    '\n;globalThis.__BC_CITIES = typeof BC_CITIES !== "undefined" ? BC_CITIES : null;' +
    '\n;globalThis.__ON_CITIES = typeof ON_CITIES !== "undefined" ? ON_CITIES : null;' +
    '\n;globalThis.__SK_CITIES = typeof SK_CITIES !== "undefined" ? SK_CITIES : [];' +
    '\n;globalThis.__MB_CITIES = typeof MB_CITIES !== "undefined" ? MB_CITIES : [];' +
    '\n;globalThis.__NB_CITIES = typeof NB_CITIES !== "undefined" ? NB_CITIES : [];' +
    '\n;globalThis.__NS_CITIES = typeof NS_CITIES !== "undefined" ? NS_CITIES : [];' +
    '\n;globalThis.__PE_CITIES = typeof PE_CITIES !== "undefined" ? PE_CITIES : [];' +
    '\n;globalThis.__NL_CITIES = typeof NL_CITIES !== "undefined" ? NL_CITIES : [];' +
    '\n;globalThis.__QC_CITIES = typeof QC_CITIES !== "undefined" ? QC_CITIES : [];' +
    '\n;globalThis.__NOTICES = typeof PROVINCE_NOTICES !== "undefined" ? PROVINCE_NOTICES : {};' +
    '\n;globalThis.__SHARED_CITIES = typeof SHARED_CITIES !== "undefined" ? SHARED_CITIES : {};' +
    '\n;globalThis.__ON_REGIONS = typeof ON_REGIONS !== "undefined" ? ON_REGIONS : [];' +
    '\n;globalThis.__HELP = HELP_ORGS;' +
    '\n;globalThis.__CITIES = CITIES_BY_PROVINCE;',
  ctx
);
const allBenefits = ctx.__B;
const benefitMeta = ctx.__M || {};
const benefitDates = ctx.__D || {};
const STATUS = ctx.__STATUS || {};
const benefitRenewals = ctx.__R || {};
const glossaryTermsFor = ctx.__GLOSS || (() => []);
if (!Array.isArray(allBenefits) || allBenefits.length === 0) {
  console.error("gen:guides — could not read BENEFITS from data.js");
  process.exit(1);
}

const appSource = fs.readFileSync(APP, "utf8");
// Evaluate the app's exact freshness helper: one decision for both surfaces.
const freshnessConstants = ["DATA_VERIFIED_MONTH", "STALE_MONTHS", "MONTHS_EN"]
  .map(name => appSource.match(new RegExp(`^const ${name} = .*;$`, "m"))?.[0]);
const freshnessFunction = appSource.match(/function verifiedFor\([^]*?\n\}/)?.[0];
if (freshnessConstants.some(x => !x) || !freshnessFunction) throw new Error("Missing app freshness helper");
vm.runInContext(freshnessConstants.join("\n") + "\n" + freshnessFunction + "\nglobalThis.guideFreshness = verifiedFor; globalThis.guideStaleMonths = STALE_MONTHS; globalThis.guideReviewMonth = DATA_VERIFIED_MONTH;", ctx);
// Reuse the app's list and property markup on both guide surfaces.
vm.runInContext(fs.readFileSync(path.join(ROOT, "public", "icons.js"), "utf8"), ctx);
for (const name of ["guideItem", "valueLabelKey", "guideList", "guidePaperCount", "guidePapers", "guidePaperProperty", "guideVerifiedProperty"]) {
  const source = appSource.match(new RegExp(`^function ${name}\\([^]*?\\n\\}`, "m"))?.[0];
  if (!source) throw new Error(`Missing app guide helper ${name}`);
  vm.runInContext(`${source}\nglobalThis.${name} = ${name};`, ctx);
}
const bcEnabledMatch = /^const BC_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!bcEnabledMatch) {
  throw new Error("gen:guides — could not find literal const BC_ENABLED = true/false in public/app.js");
}
const bcEnabled = bcEnabledMatch[1] === "true";
const bcCities = ctx.__BC_CITIES;
if (!Array.isArray(bcCities)) {
  throw new Error("gen:guides — could not read BC_CITIES from data.js");
}
const onEnabledMatch = /^const ON_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!onEnabledMatch) {
  throw new Error("gen:guides — could not find literal const ON_ENABLED = true/false in public/app.js");
}
const onEnabled = onEnabledMatch[1] === "true";
const onCities = ctx.__ON_CITIES;
if (!Array.isArray(onCities)) {
  throw new Error("gen:guides — could not read ON_CITIES from data.js");
}
const skEnabledMatch = /^const SK_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!skEnabledMatch) {
  throw new Error("gen:guides — could not find literal const SK_ENABLED = true/false in public/app.js");
}
const skEnabled = skEnabledMatch[1] === "true";
const skCities = ctx.__SK_CITIES || [];
const sharedCities = ctx.__SHARED_CITIES || {};
// Shared border cities (Lloydminster) stay with their Alberta records.
const benefitIsSaskatchewan = (b) => b.level === "Saskatchewan" || (skCities.includes(b.level) && !sharedCities[b.level]);
const mbEnabledMatch = /^const MB_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!mbEnabledMatch) {
  throw new Error("gen:guides — could not find literal const MB_ENABLED = true/false in public/app.js");
}
const mbEnabled = mbEnabledMatch[1] === "true";
const mbCities = ctx.__MB_CITIES || [];
const benefitIsManitoba = (b) => b.level === "Manitoba" || mbCities.includes(b.level);
const nbEnabledMatch = /^const NB_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!nbEnabledMatch) {
  throw new Error("gen:guides — could not find literal const NB_ENABLED = true/false in public/app.js");
}
const nbEnabled = nbEnabledMatch[1] === "true";
const nbCities = ctx.__NB_CITIES || [];
const benefitIsNewBrunswick = (b) => b.level === "New Brunswick" || nbCities.includes(b.level);
const nsEnabledMatch = /^const NS_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!nsEnabledMatch) {
  throw new Error("gen:guides — could not find literal const NS_ENABLED = true/false in public/app.js");
}
const nsEnabled = nsEnabledMatch[1] === "true";
const nsCities = ctx.__NS_CITIES || [];
const benefitIsNovaScotia = (b) => b.level === "Nova Scotia" || nsCities.includes(b.level);
const peEnabledMatch = /^const PE_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!peEnabledMatch) {
  throw new Error("gen:guides — could not find literal const PE_ENABLED = true/false in public/app.js");
}
const peEnabled = peEnabledMatch[1] === "true";
const peCities = ctx.__PE_CITIES || [];
const benefitIsPrinceEdwardIsland = (b) => b.level === "Prince Edward Island" || peCities.includes(b.level);
const nlEnabledMatch = /^const NL_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!nlEnabledMatch) {
  throw new Error("gen:guides — could not find literal const NL_ENABLED = true/false in public/app.js");
}
const nlEnabled = nlEnabledMatch[1] === "true";
const nlCities = ctx.__NL_CITIES || [];
const benefitIsNewfoundlandandLabrador = (b) => b.level === "Newfoundland and Labrador" || nlCities.includes(b.level);
const qcEnabledMatch = /^const QC_ENABLED = (true|false);\s*$/m.exec(appSource);
if (!qcEnabledMatch) {
  throw new Error("gen:guides — could not find literal const QC_ENABLED = true/false in public/app.js");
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

// Each file carries the hash of its own bytes, so a page only changes with the files it uses.
const asset = (name) => `/${assetRef(name)}`;
// Tools guide-prefs.js adds to a topic page, listed on its tag with their versions.
const GUIDE_TOOLS = { "data-moving-tool": ["moving.js"], "data-helping-tool": ["helping.js"], "data-reasons-tool": ["appeals.js", "reasons.js"] };
const withTools = (html) => {
  const tools = Object.entries(GUIDE_TOOLS).flatMap(([mark, files]) => html.includes(mark) ? files : []);
  return tools.length ? html.replace(/(<script src="\/guide-prefs\.js[^"]*")/, `$1 data-tools="${tools.map(asset).join(" ")}"`) : html;
};
// Short scope label for the header tag, e.g. "Alberta + BC + Ontario".
// Same short form as the app header (_SCOPE_ABBR): ten full province names overflow the nav.
// The guides say "Canada" like the app header; the province list crowded the bar (owner, 2026-10-21).

// Non-breaking spaces stay: French typography uses them before ":" and "$".
const clean = (value) => String(value ?? "").replace(/[^\S\u00a0\u202f]+/g, " ").trim();
const cleanGeneratedWhitespace = (value) => value.replace(/[ \t]+$/gm, "");
const esc = (value) => clean(value)
  .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;")
  .replace(/"/g, "&quot;").replace(/'/g, "&#39;");
const slugify = (id) => clean(id).toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "");
const description = (text, max = 155) => {
  const s = clean(text);
  if (s.length <= max) return s;
  const cut = s.slice(0, max + 1);
  const boundary = cut.lastIndexOf(" ");
  return `${cut.slice(0, boundary > 80 ? boundary : max).replace(/[\s,;:–—-]+$/, "")}…`;
};
const officialLinks = (b) => {
  const links = [];
  const add = (url, label) => {
    const staticUrl = typeof url === "function" ? url.staticUrl : url;
    if (typeof staticUrl !== "string" || !/^https?:\/\//.test(staticUrl) || links.some((x) => x.url === staticUrl)) return;
    links.push({ url: staticUrl, label });
  };
  add(b.applyUrl, clean(b.applyText) || (() => { try { return `Open the official page on ${new URL(b.applyUrl).hostname.replace(/^www2?\./, "")}`; } catch { return "Apply or learn more"; } })());
  add(b.source, labelsFor(b).official);
  return links;
};
/* Guide labels. Québec records (b.lang === "fr") keep the official French wording,
   so their static page is French throughout: page language, headings, navigation
   and footer. Every other page uses the English labels, unchanged. */
const GUIDE_LABELS = {
  en: {
    level: (x) => x, category: (x) => x, verified: (x) => x,
    html: "en", home: "AbilityFinder home", find: "Find benefits", guides: "Program guides",
    independent: "AbilityFinder is independent and not affiliated with any government. Always confirm details with the official source.",
    whatItIs: "What it is", goodToKnow: "Good to know", mustMeet: "What you must meet",
    mustAny: "The program requires at least one of these:", mustAll: "You must meet all of these:",
    amount: "Amount or value", tiers: "How the amount is worked out", glance: "At a glance",
    difficulty: "Difficulty", application: "Application", howLong: "How long", covers: "What it covers",
    dates: "Dates to know", datesAsOf: (month) => `Dates as of the last review (${month}). Check the official page.`, expected: "(expected)", notFinal: "Check the official page; this date is not final.",
    how: "How to apply", need: "What you may need", tips: "Practical tips", timing: "Timing",
    abbr: "Abbreviations on this page", phone: "Phone", confirm: "Confirm before applying",
    nextH: "Your next step", nextP: "Open the official program page, check the current rules, and use its application route.",
    limitLead: "What this guide can't tell you:", limitBody: "whether you will be approved. The program decides, often using details we do not ask for.",
    foot: "Benefit rules and amounts can change. Confirm the current details before applying.",
    suggestFix: "Spotted a mistake? Suggest a fix",
    cta: "Answer a few questions to see benefits you may qualify for",
    official: "Official government source", easy: "Easy", medium: "Medium", hard: "Hard",
    steps: [
      "Open the official program page and review the current eligibility rules, dates and application method.",
      "Gather the documents named on the official application page; requirements can change.",
      "Apply through the official link below, then keep a copy or confirmation number for follow-up.",
    ],
  },
  fr: {
    level: (x) => (x === "Quebec" ? "Québec" : x),
    category: (x) => ({ "Income support": "Soutien du revenu", "Health": "Santé", "Health (for children)": "Santé (enfants)", "Home support": "Soutien à domicile", "Home": "Domicile", "Housing": "Logement", "Money": "Aide financière", "Money (for parents)": "Aide financière (parents)", "Money & taxes": "Argent et impôts", "Transit": "Transport en commun", "Parking": "Stationnement", "Education": "Éducation", "Employment": "Emploi", "Daily living supports": "Soutien à la vie quotidienne", "Community supports": "Soutien communautaire" })[x] || x,
    verified: (x) => {
      const months = { January: "janvier", February: "février", March: "mars", April: "avril", May: "mai", June: "juin", July: "juillet", August: "août", September: "septembre", October: "octobre", November: "novembre", December: "décembre" };
      const m = /^(Info verified|Part of the) (\w+) (\d{4})(?: catalogue review)?$/.exec(x);
      if (!m) return x;
      const when = `${months[m[2]] || m[2]} ${m[3]}`;
      return m[1] === "Info verified" ? `Information vérifiée en ${when}` : `Revue du catalogue de ${when}`;
    },
    html: "fr-CA", home: "Accueil AbilityFinder", find: "Trouver des prestations", guides: "Guides des programmes", guidesShort: "Guides",
    independent: "AbilityFinder est indépendant et n’est affilié à aucun gouvernement. Confirmez toujours les détails auprès de la source officielle.",
    whatItIs: "En quoi consiste le programme", goodToKnow: "Bon à savoir", mustMeet: "Conditions à remplir",
    mustAny: "Le programme exige au moins une de ces conditions :", mustAll: "Vous devez remplir toutes ces conditions :",
    amount: "Montant ou valeur", tiers: "Calcul du montant", glance: "En bref",
    difficulty: "Difficulté", application: "Demande", howLong: "Délai", covers: "Ce qui est couvert",
    dates: "Dates à retenir", datesAsOf: (month) => `Dates à la dernière vérification (${month}). Consultez la page officielle.`, expected: "(prévue)", notFinal: "Consultez la page officielle; cette date n’est pas définitive.",
    how: "Comment faire une demande", need: "Ce dont vous pourriez avoir besoin", tips: "Conseils pratiques", timing: "Délais",
    abbr: "Sigles sur cette page", phone: "Téléphone", confirm: "À confirmer avant de faire une demande",
    nextH: "Prochaine étape", nextP: "Ouvrez la page officielle du programme, vérifiez les règles en vigueur et suivez sa démarche de demande.",
    limitLead: "Ce que ce guide ne peut pas vous dire :", limitBody: "si votre demande sera acceptée. Le programme décide, souvent à partir de renseignements que nous ne demandons pas.",
    foot: "Les règles et les montants peuvent changer. Confirmez les détails à jour avant de faire une demande.",
    suggestFix: "Une erreur? Proposer une correction",
    cta: "Répondez à quelques questions pour voir les prestations auxquelles vous pourriez avoir droit",
    official: "Source gouvernementale officielle", easy: "Facile", medium: "Moyenne", hard: "Difficile",
    steps: [
      "Ouvrez la page officielle du programme et lisez les règles d’admissibilité, les dates et la façon de faire une demande.",
      "Réunissez les documents demandés sur la page officielle; les exigences peuvent changer.",
      "Faites votre demande au moyen du lien officiel ci-dessous, puis gardez une copie ou un numéro de confirmation.",
    ],
  },
};
const labelsFor = (b) => GUIDE_LABELS[b && b.lang === "fr" ? "fr" : "en"];

const formatDate = (entry) => {
  const [year, month, day] = entry.date.split("-").map(Number);
  const date = new Date(year, month - 1, day || 1);
  if (!day) return new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric" }).format(date);
  let value = new Intl.DateTimeFormat("en-CA", { month: "long", day: "numeric", year: "numeric" }).format(date);
  if (entry.time) {
    const [hour, minute] = entry.time.split(":").map(Number);
    date.setHours(hour, minute);
    value += ` at ${new Intl.DateTimeFormat("en-CA", { hour: "numeric", minute: "2-digit", hour12: true }).format(date)}`;
  }
  return value;
};
const staticDates = (b, L) => {
  const entries = benefitDates[b.id] || [];
  if (!entries.length) return "";
  return `<section class="guide-block dates-to-know"><h2 class="guide-h">${L.dates}</h2><p>${esc(L.datesAsOf(ctx.guideFreshness(b).label))}</p><ul class="dates-list">${entries.slice().sort((a, z) => a.date.localeCompare(z.date)).map((entry) => `<li><p class="date-when">${esc(formatDate(entry))}</p><h3>${esc(entry.label)}${entry.expected && !/expect/i.test(entry.label) ? ` ${L.expected}` : ""}</h3><p>${esc(entry.text)}</p></li>`).join("")}</ul></section>`;
};

// The same renewal lines, source and check month the app shows.
const renewing = (b, L) => {
  const rule = benefitRenewals[b.id];
  if (!rule) return "";
  const lang = L.html.slice(0, 2);
  const [year, month] = rule.verified.split("-").map(Number);
  const checked = new Intl.DateTimeFormat(L.html === "en" ? "en-CA" : L.html, { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  return `<div class="renew-guide"><ul class="guide-list">${rule.steps.map((line) => `<li>${esc(line)}</li>`).join("")}</ul>${rule.official ? `<p class="detail-about">${esc(rule.official)}</p>` : ""}<p class="detail-about"><a class="guide-link" href="${esc(rule.source)}" rel="noopener">${t("renew.source", lang)}</a> · ${esc(t("renew.checked", lang).replace("{month}", checked))}</p></div>`;
};

const section = (title, html, cls = "") => html ? `<section class="guide-block${cls ? ` ${cls}` : ""}">
<h2 class="guide-h">${esc(title)}</h2>
${html}
</section>` : "";

const SITE = "https://abilityfinder.ca";
const GUIDES_URL = `${SITE}/guides/`;

function breadcrumbJson(name, canonical, lang) {
  const crumbs = [[t("l2b.home", lang), `${SITE}/`]];
  if (canonical.startsWith(GUIDES_URL)) crumbs.push([t("topic.related", lang), GUIDES_URL]);
  if (canonical !== GUIDES_URL) crumbs.push([name, canonical]);
  return JSON.stringify({
    "@context": "https://schema.org",
    "@type": "BreadcrumbList",
    itemListElement: crumbs.map(([name, item], i) => ({ "@type": "ListItem", position: i + 1, name, item })),
  }).replace(/</g, "\\u003c"); // Prevent HTML parsing from closing the data block.
}

/* A French page opens the app in French: add lang=fr to each link into the app that does
   not name a language. Links to other pages, files and sites stay as they are. */
function appLinksInFrench(html) {
  return html.replace(/(<a\b[^>]*?\shref="(?:https:\/\/abilityfinder\.ca)?\/)(\?[^"#]*)?(?=["#])/g, (link, start, query) =>
    /[?;&]lang=/.test(query || "") ? link : `${start}${query ? `${query}&amp;` : "?"}lang=fr`);
}

const SHARE_IMAGE = {
  en: { file: "share-en.jpg", alt: "AbilityFinder: disability benefits across Canada", locale: "en_CA" },
  fr: { file: "share-fr.jpg", alt: "AbilityFinder : prestations d’invalidité partout au Canada", locale: "fr_CA" },
};
function head({ title, desc, canonical, name, lang = "en", papers = false, alternates = null, share = false }) {
  const image = SHARE_IMAGE[lang.startsWith("fr") ? "fr" : "en"];
  return `  <head>
    <!-- template r2 -->
    <meta charset="UTF-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1.0" />
    <meta name="color-scheme" content="dark light" />
    <title>${esc(title)}</title>
    <meta name="description" content="${esc(desc)}" />
    <link rel="canonical" href="${esc(canonical)}" />${alternates ? Object.entries(alternates).map(([code, href]) => `
    <link rel="alternate" hreflang="${code}" href="${SITE}${href}" />`).join("") : ""}
    <meta property="og:type" content="website" />
    <meta property="og:title" content="${esc(title)}" />
    <meta property="og:description" content="${esc(desc)}" />
    <meta property="og:url" content="${esc(canonical)}" />
    <meta property="og:site_name" content="AbilityFinder" />
    <meta property="og:locale" content="${image.locale}" />
    <meta property="og:image" content="${SITE}/${image.file}" />
    <meta property="og:image:width" content="1200" />
    <meta property="og:image:height" content="630" />
    <meta property="og:image:alt" content="${esc(image.alt)}" />
    <meta name="twitter:card" content="summary_large_image" />
    <meta name="twitter:image" content="${SITE}/${image.file}" />
    <link rel="icon" href="${asset("favicon.svg")}" type="image/svg+xml" />
    <script type="application/ld+json">${breadcrumbJson(name, canonical, lang)}</script>
    <link rel="stylesheet" href="${asset("styles.css")}" />${share ? `
    <link rel="stylesheet" href="${asset("share.css")}" />
    <script defer src="${asset("pageTools.js")}"></script>` : ""}
    <script src="${asset("dbManager.js")}"></script>${papers ? `
    <script defer src="${asset("stateManager.js")}"></script>` : ""}
    <script defer src="${asset("programStatus.js")}"></script>
    <script src="${asset("guide-prefs.js")}"></script>
    <script defer src="/analytics.js"></script>
  </head>`;
}
function header(L = GUIDE_LABELS.en) {
  const lang = L.html.startsWith("fr") ? "fr" : "en";
  return `    <a class="skip-link" href="#main-content">${esc(t("skip.main", lang))}</a>
    <header class="nav">
      <div class="nav-inner">
        <a class="brand" href="https://abilityfinder.ca/" aria-label="${L.home}"><span class="brand-name">AbilityFinder</span></a>
        <div class="nav-right">
          <a class="guide-link" href="https://abilityfinder.ca/">${L.find}</a>
          <a class="guide-link" href="https://abilityfinder.ca/guides/">${L.guidesShort ? `${L.guidesShort}<span class="nav-more">${L.guides.slice(L.guidesShort.length)}</span>` : L.guides}</a>
          <details class="guide-display" hidden>
            <summary>${esc(t("display.label", lang))}</summary>
            <div class="guide-display-options">
              <label>${esc(t("display.label", lang))}
                <select id="guideTheme" class="select-input">
                  <option value="light">${esc(t("display.light", lang))}</option>
                  <option value="dark">${esc(t("display.dark", lang))}</option>
                </select>
              </label>
              <label><input type="checkbox" id="guideText"> ${esc(t("display.larger", lang))}</label>
            </div>
          </details>
        </div>
      </div>
    </header>`;
}
function footer(L = GUIDE_LABELS.en) {
  return `      <footer class="site-footer">
        <div class="sf-brand">AbilityFinder</div>
        <div class="sf-links">
          ${["help-today", "privacy", "about", "contact"].map((id) => `<a class="guide-link" href="${PERMANENT.PATHS[id][L.html === "en" ? "en" : "fr"]}">${esc(PERMANENT.NAMES[id][L.html === "en" ? "en" : "fr"])}</a>`).join("\n          ")}
          <span class="sf-note">${L.independent}</span>
        </div>
      </footer>`;
}

function guideStatus(b, lang) {
  const entry = STATUS[b.id];
  const dates = (benefitDates[b.id] || []).filter(e => e.intake || e.kind === "opens");
  if (!entry && !dates.length) return "";
  // Ship only this guide's data and localized templates, not the app catalogue.
  const messages = {};
  for (const key of ["status.passed", "status.expected", "status.reopens", "status.due"]) messages[key] = t(key, lang);
  const data = { id: b.id, entry, dates, lang, messages };
  const status = programStatus(b.id, buildDay, entry, dates, lang);
  const replacement = allBenefits.find(item => item.id === entry?.replacedBy);
  const link = replacement ? ` <a href="/guides/${slugify(replacement.id)}"${status?.replacedBy ? "" : " hidden"}>${esc(replacement.name)}</a>` : "";
  const asOf = lang === "fr" ? "En date du" : "As of";
  return `<p class="status-badge${status ? ` status-${status.state}` : ""}" data-program-status="${esc(JSON.stringify(data))}" data-as-of="${buildDay}"${status ? "" : " hidden"}><span aria-hidden="true">◷ </span><noscript>${asOf} ${buildDay}: </noscript><span data-status-text>${esc(status?.text)}</span>${link}</p>`;
}

// The province whose helpers a guide shows; federal guides show Canada-wide ones only.
const helpProvinceOf = (b) => freeHelp.PROVINCES[b.level]
  || (b.level === "Federal" ? null
    : Object.keys(ctx.__CITIES).find((p) => ctx.__CITIES[p].includes(b.level))
      || (onRegions.includes(b.level) ? "ON" : b.level === "Spruce Grove area" ? "AB" : null));

function benefitPage(b) {
  const slug = slugify(b.id);
  const canonical = `${GUIDES_URL}${slug}`;
  const desc = description(b.summary);
  const detail = b.detail || {};
  const meta = benefitMeta[b.id] || {};
  const L = labelsFor(b);
  const lang = L.html.slice(0, 2);
  const tr = (key) => t(key, lang);
  const pageName = disambiguateTitle(b.name, L.level(b.level));
  const guideLimit = `<p class="detail-about guide-limit"><strong>${L.limitLead}</strong> ${L.limitBody}</p>`;
  const difficulty = meta.difficulty <= 2 ? L.easy : meta.difficulty === 3 ? L.medium : meta.difficulty ? L.hard : "";
  const level = meta.difficulty <= 2 ? "easy" : meta.difficulty === 3 ? "med" : "hard";
  const steps = Array.isArray(detail.steps) && detail.steps.length ? detail.steps : L.steps;
  const links = officialLinks(b);
  const has = (items) => Array.isArray(items) && items.length;
  const prose = (text, cls = "", opts = {}) => ui.prose(text, { cls, esc, more: tr("g2.rest"), ...opts });
  const list = (items, cls = "", more = "g2.showMore", escape = esc, hide = true) => ctx.guideList(items, { cls, esc: escape, more: tr(more), split: (text, over) => prose(text, "", { inline: true, over, hide, esc: escape }) });

  const facts = [
    b.amount ? [tr(ctx.valueLabelKey(b)), `<p class="detail-amount">${esc(b.amount)}</p>`] : null,
    detail.time || meta.wait ? [tr("g2.howLong"), `<p>${esc(detail.time || meta.wait)}</p>`] : null,
    difficulty || meta.effort ? [tr("g2.effort"), `${difficulty ? `<p class="fact-diff ${level}">${esc(difficulty)}</p>` : ""}${meta.effort ? `<p>${esc(meta.effort)}</p>` : ""}`] : null,
  ].filter(Boolean);

  const routes = b.id === "dtc" && has(detail.aboutList && detail.aboutList.items)
    ? ["Marked", "Cumulative", "Therapy"].map((name, i) => ui.more({ title: esc(tr(`g2.route${name}`)), hint: esc(tr(`g2.route${name}Hint`)), body: prose(detail.aboutList.items[i], "", { hide: false, esc: escWithLinks }), cls: `g-row g-route-${i + 1}` })).join("")
    : "";
  const what = has(detail.aboutList && detail.aboutList.items)
    ? `${detail.aboutList.lead ? prose(detail.aboutList.lead, "detail-about") : ""}${routes ? `<div class="g-routes">${routes}</div>` : ""}${list(detail.aboutList.items.slice(routes ? 3 : 0), "", "g2.showMore", escWithLinks)}`
    : detail.about ? prose(detail.about, "detail-about") : "";
  const rules = has(b.eligibility && b.eligibility.items) ? b.eligibility : null;
  const note = rules && rules.note;
  const who = rules
    ? `<p class="eligibility-lead">${rules.mode === "any" ? L.mustAny : L.mustAll}</p>${list(rules.items, "", "g2.moreConditions", esc, false)}${note ? (note.items ? `${prose(note.lead, "eligibility-lead")}${list(note.items, "", "g2.moreConditions", esc, false)}${prose(note.after, "detail-about eligibility-note", { hide: false })}` : prose(note, "detail-about eligibility-note", { hide: false })) : ""}${guideLimit}`
    : b.requiresNote ? `${prose(b.requiresNote, "detail-about", { hide: false })}${guideLimit}` : "";
  const tiers = has(b.amountTiers && b.amountTiers.rows)
    ? section(b.amountTiers.caption || L.tiers, `<div class="tier-scroll"><table class="amount-tiers"><thead><tr>${b.amountTiers.headers.map((h) => `<th scope="col">${esc(h)}</th>`).join("")}</tr></thead><tbody>${b.amountTiers.rows.map((row) => `<tr>${row.map((cell) => `<td>${esc(cell)}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`, "guide-tiers")
    : "";
  const covers = has(detail.coversList && detail.coversList.items)
    ? section(L.covers, `${detail.coversList.lead ? prose(detail.coversList.lead, "eligibility-lead") : ""}${list(detail.coversList.items)}`)
    : "";
  const papers = detail.documents || [];
  const englishPapers = b.fr ? allBenefits.find(record => record.id === b.id)?.detail?.documents : papers;
  const frenchPapers = b.fr?.detail?.documents;
  const marks = papers.map((text, i) => {
    const id = docTickId(b.id, englishPapers?.[i] ?? text);
    // Ticks made before v302 in French used the French text.
    const old = frenchPapers?.[i] == null ? id : docTickId(b.id, frenchPapers[i]);
    return { id, legacy: old === id ? "" : old, checked: false };
  });
  const paperHeading = `papers-${b.id}`;
  const docs = papers.length ? ctx.guidePapers(papers, {
    id: b.id, heading: paperHeading, title: L.need, esc,
    split: (text, over) => prose(text, "", { inline: true, over, esc: escWithLinks }),
    more: tr("g2.showMore"), marks, count: tr("g2.papersCount"),
    after: docHelpHtml(b.id, { lang: b.lang }),
  }) : "";
  const papersProperty = papers.length ? ctx.guidePaperProperty({
    heading: paperHeading, label: tr("g2.papers"), count: tr("g2.papersShort"), esc, ready: 0, total: papers.length,
  }) : "";

  const row = (key, title, body, { hint = "", cls = "" } = {}) => body ? ui.more({ title: esc(title), hint: esc(hint), body, cls: `g-row g-${key}${cls ? ` ${cls}` : ""}` }) : "";
  const appeal = appeals.guideBody(b.id, lang, t);
  const payment = payments.guideBody(b.id, lang, t);
  const helpOptions = { province: helpProvinceOf(b), orgs: ctx.__HELP, t, lang, today: buildDay, linkClass: "guide-link" };
  const help = freeHelp.guideBody(b, helpOptions);
  const topicRows = [
    ...TOPICS.filter((topic) => topic.guideLinks.includes(b.id)).map((topic) => ui.action({ href: `/guides/${topic.id}${topic.anchors?.[b.id] ? `#topic-${topic.anchors[b.id]}` : ""}`, title: esc(topic.linkText[b.lang === "fr" ? "fr" : "en"]) }).replace("<li>", '<li class="topic-cta">')),
    movingLinkHtml(b.id, lang, t),
    helpingLinkHtml(b.id, lang, t),
  ].filter(Boolean);
  const terms = glossaryTermsFor(b);
  const more = [
    has(detail.tips) ? row("tips", tr("g2.tips"), list(detail.tips, "tip-list"), { hint: tr("g2.nTips").replace("{n}", detail.tips.length) }) : "",
    benefitRenewals[b.id] ? row("renew", tr("g2.renew"), renewing(b, L), { hint: benefitRenewals[b.id].hint || "" }) : "",
    row("denied", tr("g2.denied"), appeal, { hint: appeals.deadlineHint(appeals.byId[b.id]) }),
    row("pay", tr("g2.pay"), payment),
    row("help", tr("g2.freeHelp"), help, { cls: "free-help" }),
    topicRows.length ? row("related", tr("g2.related"), ui.actions(topicRows), { hint: tr(topicRows.length === 1 ? "g2.nLink" : "g2.nLinks").replace("{n}", topicRows.length) }) : "",
    terms.length ? row("abbr", L.abbr, `<dl class="glossary-list">${terms.map(([a, e]) => `<div><dt><abbr title="${esc(e)}">${esc(a)}</abbr></dt><dd>${esc(e)}</dd></div>`).join("")}</dl>`, { cls: "guide-glossary" }) : "",
    detail.phone ? row("phone", L.phone, `<p>${esc(detail.phone)}</p>`) : "",
  ].filter(Boolean).join("\n");

  const primary = links[0];
  const match = `<div class="g-fit"><h2>${esc(tr("g2.fit"))}</h2><p>${esc(tr("g2.fitBody"))}</p></div>`;
  const actions = `<div class="g-actions"><a class="apply g-primary guide-link" href="${esc(primary.url)}" data-ext><span>${esc(primary.label)}</span>${ctx.icon("external")}</a><a class="k-btn g-secondary" href="/?view=wizard">${esc(tr("af.check"))}</a></div>`;
  const fresh = ctx.guideFreshness(b, new Date(buildDay));
  const checked = ctx.guideVerifiedProperty({ ...fresh, wording: L.verified(fresh.wording), label: tr("g2.lastChecked"), lang, esc });
  const warning = tr("g2.stale");
  const stale = `<p class="side-stale" data-stale-after="${ctx.guideStaleMonths}" data-stale-warning="${esc(warning)}"${fresh.stale ? "" : " hidden"}>${ctx.icon("info")} <span>${esc(warning.replace("{n}", fresh.months))}</span></p>`;
  const link = (url, label, glyph) => `<li><a class="source-link guide-link" href="${esc(url)}" data-ext>${ctx.icon(glyph)}<span>${esc(label)}</span></a></li>`;
  const document = `<!DOCTYPE html>
<html lang="${L.html}">
${head({ title: `${pageName} — AbilityFinder`, name: pageName, desc, canonical, lang, papers: papers.length > 0 })}
  <body>
${header(L)}
    <div class="wrap">
      <main id="main-content" tabindex="-1" class="detail">
        <header class="detail-hero">
          <p class="eyebrow">${esc(L.level(b.level))} · ${esc(L.category(b.category))}</p>
          <h1 class="detail-title">${esc(pageName)}</h1>
          ${guideStatus(b, lang)}
          ${prose(b.summary, "detail-lede", { hide: false })}
        </header>
        ${(() => { const N = ctx.__NOTICES || {}; const n = benefitIsManitoba(b) ? N.MB : benefitIsQuebec(b) && N.QC ? (N.QC.fr || N.QC) : null; return n ? `<div class="callout province-notice" role="note"><div><b>${esc(n.title)}</b><p>${esc(n.lede)}</p><ul>${n.items.map((it) => `<li>${esc(it)}</li>`).join("")}</ul></div></div>` : ""; })()}
        <div class="detail-body g2">
          <div class="detail-main">
            ${facts.length ? `<dl class="g-facts">${facts.map(([k, val]) => `<div><dt>${esc(k)}</dt><dd>${val}</dd></div>`).join("")}</dl>` : ""}
            <div class="g-phone">${match}${actions}</div>
            ${b.note ? `<div class="g-note"><p class="g-note-t">${L.goodToKnow}</p>${prose(b.note)}</div>` : ""}
            ${section(tr("g2.what"), what)}
            ${who ? section(tr("g2.who"), who) : guideLimit}
            ${tiers}
            ${covers}
            ${staticDates(b, L)}
            ${section(L.how, `<ol class="g-steps">${steps.map((x) => `<li>${prose(x, "", { inline: true })}</li>`).join("\n")}</ol>`)}
            ${docs}
            ${more ? `<section class="g-more"><h2 class="guide-h">${esc(tr("g2.details"))}</h2>\n${more}\n</section>` : ""}
          </div>
          <aside class="detail-side">
            <div class="side-card">
            ${match}
            ${actions}
            <dl class="g-properties">${papersProperty}${checked}</dl>
            ${stale}
            <p class="detail-foot">${L.foot}</p>
            <ul class="g-links">
              ${b.declarationUrl ? link(b.declarationUrl, b.declarationText || tr("g2.declaration"), "list") : ""}
              ${links.slice(1).map((x) => link(x.url, x.label, "external")).join("\n")}
              <li><a class="source-link guide-fix-link" href="https://abilityfinder.ca/?fix=${esc(b.id)}">${ctx.icon("help")}<span>${esc(tr("fb.suggestFix"))}</span></a></li>
            </ul>
            </div>
          </aside>
        </div>
      </main>
${footer(L)}
    </div>
  </body>
</html>
`;
  return lang.startsWith("fr") ? appLinksInFrench(document) : document;
}

function topicPage(topic) {
  const canonical = `${GUIDES_URL}${topic.id}`;
  const pageName = disambiguateTitle(topic.title, topic.place);
  const [year, month] = topic.updated.split("-").map(Number);
  const updated = new Intl.DateTimeFormat("en-CA", { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1));
  const related = topic.related.map((id) => benefits.find((b) => b.id === id)).filter(Boolean);
  return `<!DOCTYPE html>
<html lang="en">
${head({ title: `${pageName} — AbilityFinder`, name: pageName, desc: description(topic.lead), canonical })}
  <body>
${header()}
    <div class="wrap">
      <main id="main-content" tabindex="-1" class="detail topic-page">
        <header class="detail-hero">
          <p class="eyebrow">${esc(t(topic.kickerKey || "topic.kicker", "en"))}</p>
          <h1 class="detail-title">${esc(pageName)}</h1>
          <p class="detail-lede">${esc(topic.lead)}</p>
          <p class="topic-updated">${esc(t("topic.updated", "en").replace("{month}", updated))}</p>
        </header>
        <div class="detail-main">
${renderSections(topic, { sourcesLabel: t("topic.sources", "en"), labels: { showMore: t("t2.showMore", "en") } })}
          ${related.length ? `<section class="guide-block topic-section"><h2 class="guide-h">${esc(t("topic.related", "en"))}</h2>${ui.actions(related.map((b) => ui.action({ href: `/guides/${slugify(b.id)}`, title: esc(b.name) })))}</section>` : ""}
        </div>
      </main>
${footer()}
    </div>
  </body>
</html>
`;
}

/* Privacy, About and Contact as permanent pages, in both languages. */
const PROVINCE_LEVELS = JSON.parse(appSource.match(/const provinceLevels = new Set\((\[[^\]]+\])\)/)[1]);
const STATS = {
  programs: allBenefits.length,
  // The same list of non-city levels the app's partner overview uses.
  communities: new Set(allBenefits.map((b) => b.level).filter((level) => level && !PROVINCE_LEVELS.includes(level))).size,
};
const PERMANENT = {
  PATHS: { ...sitePages.PATHS, "help-today": helpToday.PATHS, share: sharePack.PATHS },
  NAMES: { ...sitePages.NAMES, "help-today": helpToday.NAMES, share: sharePack.NAMES },
  page: (id, lang, opts) => id === "help-today" ? helpToday.page(lang, opts) : id === "share" ? sharePack.page(lang, { stats: STATS }) : sitePages.page(id, lang, opts),
};
const SITE_PAGES = Object.keys(PERMANENT.PATHS).flatMap((id) => ["en", "fr"].map((lang) => ({ id, lang, path: PERMANENT.PATHS[id][lang] })));
function sitePage({ id, lang, path: route }) {
  const L = GUIDE_LABELS[lang];
  const own = allBenefits.filter((b) => !ctx.guideFreshness(b).inherited).length;
  const [year, month] = ctx.guideReviewMonth.split("-").map(Number);
  const page = PERMANENT.page(id, lang, {
    t: (key) => t(key, lang),
    inApp: false,
    review: { checked: own, rest: allBenefits.length - own, month: new Intl.DateTimeFormat(`${lang}-CA`, { month: "long", year: "numeric" }).format(new Date(year, month - 1, 1)) },
  });
  const other = lang === "en" ? "fr" : "en";
  const name = PERMANENT.NAMES[id][lang];
  const share = id === "share";
  const blocks = share
    ? page.blocks.map(([heading, body, cls]) => `<div class="legal-block${cls ? ` ${cls}` : ""}"><h2>${heading}</h2>${body}</div>`).join("\n")
    : page.blocksHtml || sitePages.blocksHtml(page);
  const document = `<!DOCTYPE html>
<html lang="${L.html}"${share ? ' class="share-page"' : ""}>
${head({ title: `${name} — AbilityFinder`, name, desc: page.lede, canonical: SITE + route, lang, alternates: PERMANENT.PATHS[id], share })}
  <body>
${header(L)}
    <div class="wrap">
      <main id="main-content" tabindex="-1" class="detail site-page">
        <section class="legal">
          <p class="section-label">${page.kicker}</p>
          <h1 class="legal-title">${page.title}</h1>
          <p class="legal-lede">${page.lede}</p>
          <p class="site-lang"><a class="guide-link" href="${PERMANENT.PATHS[id][other]}" lang="${other === "fr" ? "fr-CA" : "en"}" hreflang="${other}">${t("site.otherLang", lang)}</a></p>
${blocks}
        </section>
      </main>
${footer(L)}
    </div>
  </body>
</html>
`;
  return lang.startsWith("fr") ? appLinksInFrench(document) : document;
}

const skippedIds = [];
const publishableBenefits = benefits.filter((b) => {
  if (officialLinks(b).length) return true;
  skippedIds.push(b.id);
  return false;
});

const titleKey = (name) => clean(name).normalize("NFC").toLowerCase();
const titleCounts = new Map();
for (const name of [...publishableBenefits.map(b => b.name), ...TOPICS.map(topic => topic.title)]) {
  const key = titleKey(name);
  titleCounts.set(key, (titleCounts.get(key) || 0) + 1);
}
function disambiguateTitle(name, place) {
  return titleCounts.get(titleKey(name)) > 1 && place ? `${name} (${place})` : name;
}

// aboutList items may carry a plain official link written as <a href="https://...">text</a>
// (the app renders those as links). Everything is escaped first; only that exact
// https-link shape is turned back into a link, so no other markup can get through.
function escWithLinks(text) {
  return esc(text).replace(/&lt;a href=&quot;(https:\/\/[^"&<>\s]+)&quot;&gt;([^<&]*?)&lt;\/a&gt;/g,
    (m, href, label) => `<a class="guide-link" href="${href}" rel="noopener">${label}</a>`);
}

const groups = new Map([["Federal", []], ["Provincial and territorial", []], ["Municipal", []]]);
for (const b of publishableBenefits) {
  const group = b.level === "Federal"
    ? "Federal"
    : ["Alberta", "British Columbia", "Ontario", "Saskatchewan", "Manitoba", "New Brunswick", "Nova Scotia", "Prince Edward Island", "Newfoundland and Labrador", "Quebec", "Yukon", "Northwest Territories", "Nunavut"].includes(b.level)
      ? "Provincial and territorial"
      : "Municipal";
  groups.get(group).push(b);
}
const guideIndex = `<!DOCTYPE html>
<html lang="en">
${head({
  title: "Disability benefit program guides — AbilityFinder",
  desc: `Plain-language guides to Canada-wide federal, provincial, territorial and selected municipal disability programs, with eligibility, value, application steps, and official sources.`,
  canonical: GUIDES_URL,
  name: t("topic.related", "en"),
})}
  <body>
${header()}
    <div class="wrap">
      <main id="main-content" tabindex="-1" class="browse">
        <header class="browse-head">
          <p class="eyebrow">Canada-wide · federal, provincial, territorial and local programs</p>
          <h1>Program guides</h1>
          <p>Browse plain-language guides to the programs in the AbilityFinder catalog.</p>
          <p><a class="btn btn-primary" href="https://abilityfinder.ca/">Answer a few questions to see benefits you may qualify for</a></p>
        </header>
        <section class="section">
          <h2 class="section-title">Comparisons and checklists</h2>
          <ul class="guide-list">
${TOPICS.map((topic) => `            <li class="gi-item"><a class="guide-link" href="/guides/${topic.id}">${esc(topic.title)}</a><span class="gi-dash"> — </span><span class="gi-sum">${esc(topic.lead)}</span><span class="gi-lvl">${esc(topic.place)}</span></li>`).join("\n")}
          </ul>
        </section>
${[...groups].map(([name, items]) => `        <section class="section">
          <h2 class="section-title">${name}</h2>
          <ul class="guide-list">
${items.map((b) => `            <li class="gi-item"><a class="guide-link" href="/guides/${slugify(b.id)}">${esc(b.name)}</a><span class="gi-dash"> — </span><span class="gi-sum">${esc(b.summary)}</span><span class="gi-lvl">${esc(b.level)}</span></li>`).join("\n")}
          </ul>
        </section>`).join("\n")}
      </main>
${footer()}
    </div>
  </body>
</html>
`;

function reviewedDate(raw) {
  if (typeof raw !== "string" || !/^\d{4}-(?:0[1-9]|1[0-2])(?:-(?:0[1-9]|[12]\d|3[01]))?$/.test(raw)) return "";
  if (raw.length === 7) return raw;
  const date = new Date(`${raw}T00:00:00Z`);
  return Number.isFinite(date.getTime()) && date.toISOString().startsWith(raw) ? raw : "";
}

function renderSitemap(previous) {
  const preserved = [...previous.matchAll(/  <url>\n[\s\S]*?  <\/url>/g)]
    .map(m => m[0])
    .filter(block => !/<loc>https:\/\/abilityfinder\.ca\/guides(?:\/|<)/.test(block) && !SITE_PAGES.some(p => block.includes(`<loc>${SITE}${p.path}</loc>`)));
  const guideUrls = [
    ...SITE_PAGES.map(p => [SITE + p.path, ""]),
    [GUIDES_URL, ""],
    ...TOPICS.map(topic => [`${GUIDES_URL}${topic.id}`, reviewedDate(topic.updated)]),
    ...publishableBenefits.map(b => {
      const { month, inherited } = ctx.guideFreshness(b, new Date(buildDay));
      return [`${GUIDES_URL}${slugify(b.id)}`, inherited ? "" : reviewedDate(month)];
    }),
  ];
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${preserved.join("\n")}
${guideUrls.map(([url, lastmod]) => `  <url>
    <loc>${url}</loc>${lastmod ? `\n    <lastmod>${lastmod}</lastmod>` : ""}
    <changefreq>monthly</changefreq>
    <priority>${url === GUIDES_URL ? "0.8" : url.startsWith(GUIDES_URL) ? "0.7" : "0.5"}</priority>
  </url>`).join("\n")}
</urlset>
`;
}

function writeGuides() {
  fs.mkdirSync(OUT_DIR, { recursive: true });
  const outputFiles = new Set(["index.html", ...TOPICS.map(topic => `${topic.id}.html`), ...publishableBenefits.map(b => `${slugify(b.id)}.html`)]);
  for (const file of fs.readdirSync(OUT_DIR)) {
    if (file.endsWith(".html") && !outputFiles.has(file)) fs.unlinkSync(path.join(OUT_DIR, file));
  }
  for (const b of publishableBenefits) {
    fs.writeFileSync(path.join(OUT_DIR, `${slugify(b.id)}.html`), cleanGeneratedWhitespace(benefitPage(b)));
  }
  for (const topic of TOPICS) {
    fs.writeFileSync(path.join(OUT_DIR, `${topic.id}.html`), withTools(cleanGeneratedWhitespace(topicPage(topic))));
  }
  fs.writeFileSync(path.join(OUT_DIR, "index.html"), cleanGeneratedWhitespace(guideIndex));
  for (const entry of SITE_PAGES) {
    const file = path.join(ROOT, "public", `${entry.path.slice(1)}.html`);
    fs.mkdirSync(path.dirname(file), { recursive: true });
    fs.writeFileSync(file, cleanGeneratedWhitespace(sitePage(entry)));
  }
  const oldSitemap = fs.existsSync(SITEMAP) ? fs.readFileSync(SITEMAP, "utf8") : "";
  fs.writeFileSync(SITEMAP, renderSitemap(oldSitemap));
  console.log(`gen:guides — wrote ${publishableBenefits.length} benefit pages + public/guides/index.html and public/sitemap.xml`);
  if (skippedIds.length) console.warn(`gen:guides — skipped entries with no static official source URL: ${skippedIds.join(", ")}`);
}

if (require.main === module) writeGuides();
module.exports = { benefitPage, publishableBenefits, guideIndex, topicPage, renderSitemap, reviewedDate, writeGuides, sitePage, SITE_PAGES, PERMANENT };
