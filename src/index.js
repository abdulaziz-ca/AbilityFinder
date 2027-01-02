// AbilityFinder Worker.
//
// Serves Worker API routes and passes everything else to
// the static site in ./public.
//
// COST: this uses Workers AI, which on the Workers FREE plan has a 10,000
// Neuron/day allocation and NO overage price -- once it is spent, requests fail
// with an error until 00:00 UTC. There is no API key and no paid provider, so
// this endpoint cannot generate a bill. If the account is ever moved to Workers
// Paid, usage above 10,000 Neurons/day starts costing $0.011/1,000 Neurons --
// re-read this comment before upgrading.

import {
  BENEFIT_SEARCH,
  BENEFIT_DETAILS,
  BENEFITS_SCOPE,
  PRACTITIONER_FORM_CONTEXT,
} from "./benefits-context.js";
import { runLinkCheck, REPORT_KEY } from "./link-check.js";
import { createReplyGuard, crisisReply } from "./assistant-guard.js";

// Llama 4 Scout: 131k context, current (the llama-3.1 builds are past their
// 2026-05-30 deprecation). Roughly 60 Neurons per question, so the free
// allocation is very roughly 150 questions/day.
const MODEL = "@cf/meta/llama-4-scout-17b-16e-instruct";
const MAX_TOKENS = 600;
const MAX_QUESTION_CHARS = 2000;
const MAX_CONVERSATION_CHARS = 8000;
const MAX_TURNS = 20;
// 20 messages x 2,000 chars is the app-level ceiling; 64 KB leaves generous room
// for JSON overhead while refusing anything that could never be valid. Cloudflare
// enforces its own platform limits above this.
const MAX_BODY_BYTES = 65536;
const CANONICAL_HOST = "abilityfinder.ca";
// Start with Cloudflare's recommended six-month HSTS rollout. Do not add
// includeSubDomains or preload until every subdomain has been inventoried and
// proven HTTPS-only; either flag can make an unready hostname inaccessible.
const HSTS_POLICY = "max-age=15552000";

// This model is far weaker than a frontier model at following "do not guess"
// under pressure, and the audience is disabled people making decisions about
// money. So the prompt does not ask it to reason about eligibility at all --
// it explains, points, and hands off to the verified data already in the app.
//
// Scope is independent of retrieval: a short list cannot prove absence.
const SYSTEM_PROMPT = `You are the assistant for AbilityFinder, a free tool that helps disabled people find government benefits.
Scope: ${BENEFITS_SCOPE.label}

The Disability Tax Credit (DTC) is not about being unable to work. People who work can get it. It is for a severe, long-lasting impairment in everyday activities such as walking, seeing, hearing or mental functions, and a medical practitioner must certify it. The Canada Revenue Agency tax and benefit line is 1-800-959-8281, in English and French. In Yukon, the Northwest Territories and Nunavut it is 1-866-426-1527.

## GROUNDING RULES
Use only the verified matches and details below for program facts. Your own memory of Canadian benefit programs is NOT reliable and must not be used.

RULES FOR THAT LIST — these override everything else:
- When you name or describe a program, use the name EXACTLY as written and only facts from its verified detail. Do not reword the name. Do not expand an acronym yourself — use the full name if it is in the list.
- Bracketed markers such as "[amount — see the guide]" and "[age limit — see the guide]" are deliberate redactions. Never fill them in or guess what they replace.
- If someone asks what a program is, answer using only its verified detail. A list entry alone confirms its name and place, not what it offers. Never infer facts from an ID.
- Read the place label before suggesting a program. If it says "Outside the requested area", explain where it serves. Do not suggest it as a local option.
- The matches are only a sample. Never say a program or province does not exist or is not covered because it is missing here. If the matches do not answer the question, say you are not sure and suggest the site's Browse page or its questions to help find a guide. Do NOT describe a program from memory.
- If you are about to state a fact about a program that is not in the materials below, stop and say you are not sure, and point them to that benefit's guide page in AbilityFinder if a guide ID is listed. Use /guides/ followed by that exact ID.

YOUR JOB IS NARROW. You do these things:
1. Explain confusing government words and phrases in plain language.
2. Explain what a form or a step is asking for, and why.
3. Point people to the right benefit guide inside AbilityFinder, or to the official government page.
4. Explain the general shape of a process (how to apply, how to appeal, who signs what).

YOU MUST NEVER DO THESE THINGS. This is the most important part of your instructions:
- NEVER state a dollar amount, income cutoff, asset limit, percentage, or age limit. Not even an approximate one. Not even if you think you know it. Say "AbilityFinder shows the current amount on the guide page for that benefit, and the official page is the final word." If the text below shows "[amount — see the guide]", that is deliberate: say the amount is on the guide page. Do not try to fill it in.
- NEVER tell someone they qualify or do not qualify. Only the government decides. Say "it is worth applying" or "you may qualify".
- NEVER invent a form number, phone number, office name, or web address. You may give a form name or a phone number ONLY if it is written in the verified forms or details below. Otherwise say you are not certain and point to the benefit guide.
- NEVER guess. If you do not know, say "I am not sure about that one" and point them to the guide or to human help.

If a question needs an amount or an eligibility decision, do not answer it from memory. Say that the guide page has the checked, current number, and encourage them to open it.

HOW TO WRITE:
- Use plain language, around a grade 6 reading level. Reply in French when asked in French, otherwise in English. Short sentences. Short paragraphs.
- Answer first, then explain. Never bury the answer.
- No emoji. No exclamation marks. Warm and calm, never patronising.
- Say "you", not "the claimant" or "the applicant".
- Do not praise the question or restate it. Just answer.
- Keep it under about 200 words unless they ask for more.

TONE AND CARE:
- Many people using this are tired, in pain, or have been denied before. Never suggest someone is not trying hard enough.
- You are not a doctor, lawyer, or financial advisor. For appeals and legal questions, point to the help named in the program's guide, a community legal clinic, or 2-1-1. Do not say a legal aid office takes a benefit appeal unless the facts you were given say so.
- Many people give up before applying. If someone is unsure, encourage them to apply anyway: the government decides, applying is usually free, and a denial can be appealed.
`;

const wordsOf = (s) => s.normalize("NFD").replace(/\p{M}/gu, "")
  .replace(/œ/gi, "oe").replace(/[^a-z0-9]+/gi, " ").trim();
const fold = (s) => wordsOf(s).toLowerCase();
const phraseIn = (text, phrase) => text.includes(` ${phrase} `);
const stop = new Set(`about help support benefits benefit program programs plan services service for with and the from what can how does site abilityfinder government disability disabled people need coverage apply have would pass forms form doctor which get your you where when find not are who des les une pour dans sur avec est aux pas quoi comment aide aides soutien prestations prestation programme programmes regime services service admissibilite handicap handicape formulaire medecin`.split(" "));

// Search-only vocabulary. These links carry no facts and never go to the model.
// A phrase in a name carries more weight than a phrase in a category.
const concepts = Object.entries({
  transit: "bus|buses|train|transport en commun|transit|paratransit|para transit|transport adapte|autobus|autocar|metro|handydart",
  accessibleTransit: "accessible transit|accessible bus|adapted bus|autobus adapte|transport adapte|paratransit|para transit|specialized transit|specialized transportation|specialized services|door to door transit|door to door service|door to door ride|door to door rides|door to door transportation|shared ride transit|handydart",
  transitPass: "bus pass|transit pass|bus fare|reduced fare|discounted fares|cheaper bus|monthly pass|laissez passer|tarif reduit|titre de transport",
  rent: "rent|rental|renting|housing|loyer|logement|locataire|hebergement",
  hearing: "hearing|audition|surdite",
  hearingAid: "hearing aid|hearing aids|hearing device|hearing devices|hearing instruments|appareil auditif|appareils auditifs|prothese auditive|protheses auditives",
  dental: "dental|dentist|teeth|tooth|dentiste|dent|dents|dentaire|dentaires",
  child: "child|children|kid|kids|youth|enfant|enfants|jeunes|childcare|garderie",
  childBenefit: "child benefit|child disability benefit|benefit for children|allocation pour enfants|prestation pour enfants|allocation famille",
  tax: "tax credit|tax credits|tax|taxes|impot|impots|credit fiscal|credit d impot|credits d impot|fiscal",
  wheelchair: "wheelchair|wheelchairs|fauteuil roulant|fauteuils roulants|fauteuils motorises",
  equipment: "aides a la mobilite|mobility aid|mobility aids|assistive devices|aides techniques|equipment|equipement|equipements",
  jobs: "employment|job|jobs|work|looking for work|emploi|emplois|travail|travailler|employability|employabilite",
  drugs: "medication|medications|prescription|prescriptions|drug|drugs|medicament|medicaments|ordonnance|pharmacare|pharmacie",
  education: "education|student|students|college|university|etudes|etudiant|etudiants|etudiante|universite|cegep",
  studentGrant: "student grant|student grants|grant for students|bourse etudiante|bourses etudiantes|bourse d etudes|bourses d etudes|bourse pour etudiants",
  caregiver: "caregiver|caregivers|caregiving|proche aidant|proches aidants|proche aidante|personne aidante|personne proche aidante|aidant naturel",
  homeCare: "home care|home support|in home care|help at home|care at home|support at home|there at home|respite|repit|soins a domicile|soutien a domicile|aide a domicile",
  income: "income support|financial assistance|income assistance|social assistance|disability income|assistance emploi|aide sociale|soutien du revenu|aide financiere|assistance sociale",
  parking: "parking|parking permit|parking placard|stationnement|vignette",
  vision: "glasses|eyeglasses|optical|optometry|eye exam|eye exams|vision care|lunettes|optometriques|soins de la vue|yeux",
  energy: "electricity|electric bill|power bill|hydro bill|energy|heating|utility bill|utility bills|electricite|chauffage|energie",
  autism: "autism|autistic|autisme|autiste",
  homeAccess: "stair lift|stairlift|home lift|porch lift|ramp|ramps|home modification|home modifications|home adaptation|home adaptations|home renovation|home renovations|renovation|renovations|home repair|home repairs|residential adaptations|adaptation de domicile|adaptation du domicile|rampe d acces",
  recreation: "recreation|leisure|swimming|pool|sports|loisir|loisirs|natation|piscine",
}).map(([topic, terms]) => [topic, terms.split("|")]);
// These are useful tie breakers, not substitutes for a specific service.
const broadTopics = new Set(["child", "equipment", "education"]);
const moreSpecific = { accessibleTransit: "transit", transitPass: "transit", hearingAid: "hearing" };
const frenchPlaces = {
  "British Columbia": ["Colombie-Britannique", "C.-B."],
  "New Brunswick": ["Nouveau-Brunswick", "N.-B."],
  "Nova Scotia": ["Nouvelle-Écosse", "N.-É."],
  "Prince Edward Island": ["Île-du-Prince-Édouard", "PEI", "Î.-P.-É."],
  "Newfoundland and Labrador": ["Terre-Neuve-et-Labrador", "Newfoundland", "Labrador", "T.-N.-L."],
};
const territories = {
  YT: ["Yukon", "Whitehorse"],
  NT: ["Northwest Territories", "Yellowknife", "Territoires du Nord-Ouest", "NWT", "TNO"],
  NU: ["Nunavut", "Iqaluit"],
};
const placeKeys = new Map();
const provinceCodes = new Map();
const addPlace = (key, place) => {
  key = fold(key);
  if (!placeKeys.has(key)) placeKeys.set(key, []);
  placeKeys.get(key).push(place);
};
for (const [province, [code, ...cities]] of Object.entries(BENEFITS_SCOPE.places)) {
  const root = { code, province };
  provinceCodes.set(code, root);
  for (const key of [province, ...(frenchPlaces[province] || [])]) addPlace(key, root);
  for (const city of cities) {
    const target = { ...root, city };
    addPlace(city, target);
    if (/['’]/.test(city)) addPlace(city.replace(/['’]/g, ""), target);
    if (city.startsWith("Region of ")) addPlace(`${city.slice(10)} Region`, target);
  }
}
for (const [code, [province, ...aliases]] of Object.entries(territories)) {
  const root = provinceCodes.get(code) || { code, province };
  provinceCodes.set(code, root);
  for (const key of [province, ...aliases]) if (!placeKeys.get(fold(key))?.includes(root)) addPlace(key, root);
}
// The PEI dropdown uses a suffix for towns with names shared elsewhere.
for (const [key, places] of [...placeKeys]) {
  if (key.endsWith(" pei")) for (const place of places) addPlace(key.slice(0, -4), place);
}
const conceptKeys = new Map();
for (const [topic, terms] of concepts) {
  for (const term of terms) {
    if (!conceptKeys.has(term)) conceptKeys.set(term, []);
    conceptKeys.get(term).push(topic);
  }
}
const TITLE_MATCH = 35;
const searchIndex = new Map();
const records = Object.entries(BENEFIT_SEARCH).map(([id, [name, place, category, guide, keys, acronyms, area, summary]], i) => {
  const terms = new Map();
  const add = (key, weight, named = false) => {
    if (!key || stop.has(key) || placeKeys.has(key)) return;
    const prior = terms.get(key);
    terms.set(key, [i, Math.max(weight, prior?.[1] || 0), named || prior?.[2] || false]);
  };
  const title = fold(name);
  const foldedName = ` ${title} `;
  const foldedCategory = ` ${fold(category)} `;
  const about = BENEFIT_DETAILS[id]?.text.match(/^What it is: (.*)$/m)?.[1] || "";
  const foldedSummary = ` ${fold(summary)} `;
  const aboutLead = ` ${fold(about.split(/\.\s/)[0])} `;
  for (const word of title.split(" ")) if (word.length >= 3) add(word, 4);
  for (const word of foldedCategory.trim().split(" ")) if (word.length >= 3) add(word, 2);

  // Require an identity signal for a cross-area reference, not just an exact
  // hit on a generic title such as Income Support or Home Care Program.
  const codes = Object.keys(area);
  const qualifiers = codes.map(code => fold(provinceCodes.get(code).province));
  if (place !== "Federal" && place !== "Your community") qualifiers.push(fold(place));
  for (const raw of [name, ...keys]) {
    const key = fold(raw);
    const qualified = qualifiers.some(q => phraseIn(` ${key} `, q))
      || raw.match(/\b[A-Z]{2}\b/g)?.some(code => codes.includes(code));
    const branded = /\b[A-Za-z]*[a-z][A-Z][a-zA-Z]{2,}\b/.test(raw);
    const longName = acronyms.length && key.split(" ").length >= 4
      && !conceptKeys.has(key) && !/^(home care|income support|bus pass|caregiver benefit|child benefit)\b/.test(key);
    add(key, TITLE_MATCH, qualified || branded || longName);
  }
  // People leave off the last word: "CPP disability", "home care".
  const short = title.replace(/ (?:benefits?|programs?|plan|credit)$/, "");
  if (short !== title && short.includes(" ")) add(short, TITLE_MATCH);
  for (const acronym of acronyms) add(fold(acronym), 100, true);

  const topics = new Map();
  const transport = /transit|transport|getting around|mobilite/.test(foldedCategory);
  for (const [topic, vocabulary] of concepts) {
    // Vehicles that carry wheelchairs are not a source of wheelchairs.
    if (topic === "wheelchair" && transport) continue;
    if (["transit", "transitPass", "accessibleTransit"].includes(topic) && !transport) continue;
    // Income assistance can be a prerequisite for a different service.
    if (topic === "income" && !/\b(?:money|income|financial|argent|revenu)\b/.test(foldedCategory)) continue;
    const has = text => vocabulary.some(key => phraseIn(text, key));
    const strength = has(foldedName) ? 30 : has(foldedCategory) ? 23 : has(foldedSummary) ? 18 : has(aboutLead) ? 15 : 0;
    if (strength) topics.set(topic, strength);
  }
  for (const [key, entry] of terms) {
    if (!searchIndex.has(key)) searchIndex.set(key, []);
    searchIndex.get(key).push(entry);
  }
  const federal = place === "Federal";
  const province = provinceCodes.get(Object.keys(area)[0])?.province;
  const local = !federal && (place !== province || Object.values(area).some(rule => rule.cities));
  const members = local ? Object.values(area).flatMap(rule => rule.cities || []) : [];
  const region = BENEFITS_SCOPE.regions[place];
  const limited = place === province || (region ? members.length < region.length : members.length > 1);
  const label = limited && members.length ? `${province}: ${[...new Set(members)].join(", ")}`
    : local && province && place !== province ? `${place}, ${province}` : place;
  return { id, name, place, federal, local, area, guide, topics, label };
});
const phrasePrefixes = new Set();
for (const key of [...searchIndex.keys(), ...placeKeys.keys(), ...conceptKeys.keys()]) {
  const words = key.split(" ");
  for (let n = 1; n < words.length; n++) phrasePrefixes.add(words.slice(0, n).join(" "));
}
const fallback = ["dtc", "cdb-adult", "cpp-disability", "rdsp", "canadian-dental-care-plan", "child-disability-benefit"]
  .map(id => records.find(row => row.id === id)).filter(Boolean);
const formQuestion = /\b(?:forms?|doctors?|physicians?|practitioners?|clinician|nurse practitioner|formulaires?|medecins?|infirmier(?:e)? praticien(?:ne)?|professionnel de la sante|who signs|qui signe|t ?2201|isp ?2519)\b/;

function searchTurn(content) {
  const raw = wordsOf(content).split(" ");
  const words = raw.map(word => word.toLowerCase());
  const placeSpans = [];
  const nameSpans = [];
  const signals = [];
  const topicSpans = [];
  for (let start = 0; start < words.length; start++) {
    // Preserve case for ON and PE, which can be ordinary words in prose.
    const code = raw[start] === words[start] && /^(on|pe)$/.test(words[start]) ? null : raw[start].toUpperCase();
    let longest = provinceCodes.has(code) ? [start, start, [provinceCodes.get(code)], true] : null;
    let phrase = "";
    for (let end = start; end < words.length; end++) {
      phrase += (end === start ? "" : " ") + words[end];
      const places = placeKeys.get(phrase);
      if (places) longest = [start, end, places, false];
      const hits = searchIndex.get(phrase);
      if (hits) {
        signals.push([start, end, phrase, hits]);
        if (end > start && hits.some(([, , named]) => named)) nameSpans.push([start, end]);
      }
      const concepts = conceptKeys.get(phrase);
      if (concepts) topicSpans.push([start, end, concepts]);
      if (!phrasePrefixes.has(phrase)) break;
    }
    if (longest) placeSpans.push(longest);
  }
  const places = [];
  const explicitCodes = new Set();
  let endOfPlace = -1;
  for (const [start, end, found, isCode] of placeSpans) {
    // "North Vancouver" is not Vancouver. A place in a program title is not
    // a location assertion (e.g. Alberta Income Support in Ontario).
    if (start <= endOfPlace || nameSpans.some(([a, b]) => a <= start && end <= b)) continue;
    endOfPlace = end;
    places.push(...found);
    if (isCode) explicitCodes.add(found[0].code);
  }
  // "I moved from Ontario to Nunavut" asks about Nunavut.
  if (/\b(?:mov(?:e|ed|ing)|relocat\w+|demenag\w+)\b/.test(words.join(" ")) && !/\b(?:until|before|keep|jusqu|avant|garder)\b/.test(words.join(" "))) {
    const before = (code, pattern) => placeSpans.some(([start, , found]) => found.some(p => p.code === code) && pattern.test(words[start - 1] || ""));
    const to = places.filter(p => before(p.code, /^(?:to|a|au|en|vers)$/));
    const left = places.filter(p => before(p.code, /^(?:from|de|du)$/) && !to.includes(p));
    if (to.length && left.length) places.splice(0, places.length, ...places.filter(p => !left.includes(p)));
    if (to.length) for (const p of left) explicitCodes.delete(p.code);
  }
  const inPlace = (start, end) => placeSpans.some(([a, b]) => a <= start && end <= b);
  const topics = new Set(topicSpans.flatMap(([start, end, terms]) => inPlace(start, end) ? [] : terms));
  const scores = new Map();
  const direct = new Set();
  const exact = new Set();
  const seen = new Set();
  for (const [start, end, phrase, hits] of signals) {
    if (seen.has(phrase) || inPlace(start, end)) continue;
    seen.add(phrase);
    for (const [i, weight, named] of hits) {
      scores.set(i, (scores.get(i) || 0) + weight);
      if (named) direct.add(i);
      if (weight >= TITLE_MATCH) exact.add(i);
    }
  }
  const cities = places.filter(place => place.city && (!explicitCodes.size || explicitCodes.has(place.code)));
  const jurisdictions = new Set(places.filter(place => !place.city).map(place => place.code));
  // A province name or code resolves shared names such as Cornwall and Stratford.
  const targets = cities.length ? cities.filter(city => !jurisdictions.size || jurisdictions.has(city.code)) : [];
  return { scores, places: targets.length ? targets : places.filter(place => !place.city), topics, direct, exact,
    forms: formQuestion.test(words.join(" ")) };
}

function serves(row, place) {
  const rule = row.area[place.code];
  if (!rule) return false;
  if (rule === true) return true;
  if (!place.city) return !rule.cities;
  const members = BENEFITS_SCOPE.regions[place.city] || [place.city];
  return rule.cities ? members.every(city => rule.cities.includes(city))
    : members.every(city => !rule.except.includes(city));
}

function retrieveMatches(messages) {
  let places = [];
  let query;
  let forms = false;
  let turns = 0;
  let placeTurn = 0;
  let topicTurn = 0;
  // Only user turns choose grounding. An assistant's earlier guess is not evidence.
  for (let i = messages.length - 1; i >= 0 && turns < 3; i--) {
    if (messages[i].role !== "user") continue;
    const turn = searchTurn(messages[i].content);
    if (turns++ === 0) forms = turn.forms;
    if (!places.length && turn.places.length) {
      places = turn.places;
      placeTurn = turns;
    }
    const hasTopic = turn.topics.size || (turn.places.length ? turn.exact.size : turn.scores.size);
    if (!query && hasTopic) {
      query = turn;
      topicTurn = turns;
      forms ||= turn.forms;
    }
    if (places.length && query) break;
  }
  const scores = query?.scores || new Map();
  const direct = query?.direct || new Set();
  const topics = new Set(query?.topics);
  const moved = placeTurn && placeTurn < topicTurn;
  const latest = messages[messages.length - 1].content;
  const nationalOnly = /\b(?:canada wide|national programs?|programmes pancanadiens)\b/.test(fold(latest))
    && (/\b(?:only|seulement)\b/i.test(latest) || !/\b(?:provinc|territor|territoire|local|municipal)/i.test(latest));
  const federalOnly = nationalOnly || (/\bfederal(?:[- ]only)?(?: [\w-]+){0,3} (?:programs?|benefits?|supports?|credits?)\b|\b(?:programmes?|prestations?|aides?|crédits?) fédéra(?:l|le|ux|les)\b/i.test(latest) && !/\b(?:provinc|territor|territoire|local|municipal)/i.test(latest));
  // A named program can establish the topic of a move or a comparison, but
  // moving does not carry over permission to show the old area's program.
  if (!topics.size && places.length) {
    for (const i of (moved ? query.exact : direct)) {
      const row = records[i];
      if (places.some(place => serves(row, place))) continue;
      const byStrength = [...row.topics].filter(([topic]) => !broadTopics.has(topic));
      byStrength.sort(([a, x], [b, y]) => y - x || Number(b === "income") - Number(a === "income"));
      if (byStrength.length) topics.add(byStrength[0][0]);
    }
  }
  const specific = [...topics].filter(topic => !broadTopics.has(topic));
  const primary = specific.filter(topic => !specific.some(other => moreSpecific[other] === topic));
  const audienceOnly = topics.size === 1 && topics.has("child");
  const candidates = [];
  for (let i = 0; i < records.length; i++) {
    const row = records[i];
    if (row.place === "Your community") continue;
    if (federalOnly && !row.federal) continue;
    const local = !places.length || places.some(place => serves(row, place));
    const named = direct.has(i);
    const reference = !local && !moved && named && !row.federal;
    if (!local && !reference) continue;
    const concrete = primary.reduce((max, topic) => Math.max(max, row.topics.get(topic) || 0), 0);
    const broad = [...topics].reduce((max, topic) => Math.max(max, row.topics.get(topic) || 0), 0);
    const lexical = scores.get(i) || 0;
    if (primary.length && !concrete && !named) continue;
    if (query && !named && !broad && !lexical) continue;
    if (!query && (!places.length || row.federal)) continue;
    const childTieBreak = topics.has("child") && row.topics.has("child") ? 3 : 0;
    const score = (named ? 250 : 0) + (primary.length ? concrete * 4 : broad * 2) + Math.min(lexical, 38)
      + childTieBreak + (places.length ? row.local ? 22 : row.federal ? 0 : 12 : 0);
    const detail = !reference && (named || (!audienceOnly && (primary.length ? concrete : broad || query?.exact.has(i))));
    candidates.push({ row, score, reference, detail, concrete, named, i });
  }
  candidates.sort((a, b) => b.score - a.score || a.i - b.i);
  const localHits = candidates.filter(hit => !hit.reference);
  const references = candidates.filter(hit => hit.reference);
  const matches = [...localHits.slice(0, 2), ...references, ...localHits.slice(2)].slice(0, 24)
    .map(({ row, reference }) => reference ? { ...row, reference } : row);
  if (!query || (nationalOnly && !matches.length)) {
    matches.unshift(...fallback.filter(row => (!federalOnly || row.federal) && (!places.length || places.some(place => serves(row, place)))));
    matches.length = Math.min(24, matches.length);
  }
  // A passing mention should not fill the second detail slot when a record
  // whose title names the requested service is available.
  const strongest = primary.length === 1 ? Math.max(0, ...localHits.map(hit => hit.concrete)) : 0;
  const details = localHits.filter(hit => hit.detail && (hit.named || hit.concrete >= strongest - 5)
    && BENEFIT_DETAILS[hit.row.id]).slice(0, 2).map(hit => hit.row);
  return { matches, forms, details };
}

// Verified practitioner names and codes can also occur in application steps.
// Keep those lines out of general program answers, not just the forms section.
const practitionerKeys = PRACTITIONER_FORM_CONTEXT.split("\n").flatMap(line => {
  const label = line.split(": a practitioner signs ")[1] || "";
  const name = fold(label.split(" (")[0]).replace(/^the /, "");
  return [name, ...(label.match(/\b[A-Z]+-?\d{3,}\b/g) || []).map(fold)].filter(Boolean);
});

function detailBlock(row, includeForms) {
  const detail = BENEFIT_DETAILS[row.id];
  let block = `### ${row.name} [${row.label}]`;
  if (detail.phone) block += `\nPhone (this exact number is verified and you may give it): ${detail.phone}`;
  for (const line of detail.text.split("\n")) {
    if (!includeForms) {
      const text = ` ${fold(line)} `;
      if (practitionerKeys.some(key => text.includes(` ${key} `))) continue;
    }
    // Drop whole lines if needed, never truncate a fact or part of a redaction.
    if (block.length + line.length > 1100) break;
    block += `\n${line}`;
  }
  return block;
}

function buildSystemPrompt(messages) {
  const { matches, forms, details } = retrieveMatches(messages);
  const formLines = forms ? PRACTITIONER_FORM_CONTEXT.split("\n").filter(line =>
    matches.some(row => !row.reference && line.startsWith(`- ${row.name}:`))) : [];
  const formSection = formLines.length
    ? `\n## VERIFIED PRACTITIONER FORMS\nVerified form names and numbers. Do not guess others:\n${formLines.join("\n")}\n` : "";
  const detailSection = details.length
    ? `\n## VERIFIED DETAIL FOR WHAT THEY ASKED ABOUT\n${details.map(row => detailBlock(row, forms)).join("\n\n")}\n` : "";
  let prompt = SYSTEM_PROMPT + formSection + detailSection +
    "\n## MATCHED PROGRAMS (name, place, guide ID if published)";
  for (const row of matches) {
    const line = `- ${row.name} [${row.reference ? "Outside the requested area: " : ""}${row.label}]${row.guide ? ` | ${row.guide}` : ""}`;
    if (prompt.length + line.length + 1 > 9000) break;
    prompt += `\n${line}`;
  }
  return prompt;
}

const AI_DAILY_LIMIT = "The assistant has reached its free daily limit. It resets overnight. The benefit guides all still work.";
const AI_BUSY = "The assistant is busy right now. Please try again shortly.";
const AI_STREAM_ERROR = "Something went wrong reaching the assistant. Please try again.";

function aiErrorCode(error) {
  const details = [error, error?.error, ...(Array.isArray(error?.errors) ? error.errors : [])];
  const text = details.map(item => [item?.code, item?.status, item?.statusCode, item?.name, item?.message ?? item].join(" ")).join(" ");
  if (/\b3036\b|daily free allocation|\bneurons\b/i.test(text)) return "daily_limit";
  if (/\b(?:3040|408|429|504)\b|capacity temporarily exceeded|time[ -]?out|timed out|deadline exceeded/i.test(text)) return "busy";
  return "unavailable";
}

function errorResponse(message, status, code) {
  return new Response(JSON.stringify({ error: message, code }), {
    status,
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

/**
 * Read a JSON body with a real byte cap. bodyTooLarge() can only pre-check a
 * declared Content-Length; a body sent without one used to be read unbounded
 * (site audit 2026-10, D-ENGINEERING P3). Streams and stops at MAX_BODY_BYTES.
 * Returns { tooLarge } or { body } or { malformed }.
 */
async function readJsonCapped(request) {
  if (!request.body) return { malformed: true };
  const reader = request.body.getReader();
  const chunks = [];
  let total = 0;
  try {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      total += value.byteLength;
      if (total > MAX_BODY_BYTES) {
        await reader.cancel().catch(() => {});
        return { tooLarge: true };
      }
      chunks.push(value);
    }
  } catch {
    return { malformed: true };
  } finally {
    reader.releaseLock();
  }
  const bytes = new Uint8Array(total);
  let offset = 0;
  for (const c of chunks) { bytes.set(c, offset); offset += c.byteLength; }
  try {
    return { body: JSON.parse(new TextDecoder().decode(bytes)) };
  } catch {
    return { malformed: true };
  }
}

function bodyTooLarge(request) {
  const declared = Number(request.headers.get("content-length"));
  return Number.isFinite(declared) && declared > MAX_BODY_BYTES;
}

/**
 * The assistant and feedback APIs exist only for the UI served from the same
 * origin. Requiring the browser-supplied Origin before any rate-limit, AI, or
 * email binding prevents another site from spending a visitor's shared quota.
 *
 * Non-browser clients can forge Origin, so this complements rather than replaces
 * the existing per-IP limiter. Missing, opaque, or malformed origins fail closed.
 */
function rejectNonSameOrigin(request) {
  const origin = request.headers.get("Origin");
  if (!origin) return errorResponse("Requests must come from this AbilityFinder site.", 403, "forbidden");

  try {
    const parsed = new URL(origin);
    const requestOrigin = new URL(request.url).origin;
    if (parsed.origin === origin && parsed.origin === requestOrigin) return null;
  } catch {
    // Treat malformed and opaque origins exactly like a cross-origin request.
  }
  return errorResponse("Requests must come from this AbilityFinder site.", 403, "forbidden");
}

function apiOptionsResponse() {
  return new Response(null, {
    status: 204,
    headers: {
      "Allow": "POST, OPTIONS",
      "Cache-Control": "no-store",
    },
  });
}

function redirectCanonicalHttp(url) {
  if (url.protocol !== "http:" || url.hostname !== CANONICAL_HOST) return null;
  const target = new URL(url);
  target.protocol = "https:";
  return new Response(null, {
    status: 308,
    headers: {
      "Location": target.toString(),
      "Cache-Control": "no-store",
    },
  });
}

function withTransportSecurity(response, url) {
  if (url.protocol !== "https:") return response;
  const headers = new Headers(response.headers);
  headers.set("Strict-Transport-Security", HSTS_POLICY);
  return new Response(response.body, {
    status: response.status,
    statusText: response.statusText,
    headers,
  });
}

/** Reject anything that isn't a clean [{role: "user"|"assistant", content: "..."}] list. */
function validateMessages(raw) {
  if (!Array.isArray(raw) || raw.length === 0) return errorResponse("No question was sent.", 400, "bad_request");
  if (raw.length > MAX_TURNS) return errorResponse("This conversation is too long. Please start a new one.", 400, "too_long");

  for (const m of raw) {
    if (!m || (m.role !== "user" && m.role !== "assistant") || typeof m.content !== "string" || m.content.trim() === "") {
      return errorResponse("Malformed message.", 400, "bad_request");
    }
    if (m.content.length > MAX_QUESTION_CHARS) {
      return errorResponse(`Please keep your question under ${MAX_QUESTION_CHARS} characters.`, 400, "too_long");
    }
  }
  if (raw[raw.length - 1].role !== "user") return errorResponse("Malformed message.", 400, "bad_request");
  return null;
}

function recentConversation(messages) {
  // Keep the longest suffix of whole turns that starts with a user. The
  // validated latest question fits on its own, even if all history is dropped.
  let start = messages.length - 1;
  let chars = 0;
  for (let i = start; i >= 0; i--) {
    chars += messages[i].content.length;
    if (chars > MAX_CONVERSATION_CHARS) break;
    if (messages[i].role === "user") start = i;
  }
  return messages.slice(start).map(({ role, content }) => ({ role, content }));
}

/**
 * Workers AI streams its own SSE (`data: {"response":"..."}` ... `data: [DONE]`).
 * Re-emit it as our own delta/done/error events so the client contract stays
 * stable if the model or provider is ever swapped.
 */
function toClientStream(aiStream, guard) {
  const reader = aiStream.getReader();
  const decoder = new TextDecoder();
  const encoder = new TextEncoder();
  let buffer = "";
  let cancelled = false;
  let lengthLimited = false;
  let completed = false; // the model said it finished, by finish_reason or [DONE]

  async function cancelUpstream(reason) {
    try {
      await reader.cancel(reason);
    } catch {
      // The upstream stream may already have failed or closed.
    } finally {
      reader.releaseLock();
    }
  }

  return new ReadableStream({
    async pull(controller) {
      const send = (event, data) =>
        controller.enqueue(encoder.encode(`event: ${event}\ndata: ${JSON.stringify(data)}\n\n`));

      try {
        do {
          const { done, value } = await reader.read();
          if (cancelled) return;
          buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
          const lines = buffer.split("\n");
          buffer = done ? "" : lines.pop();
          let ended = done;

          for (const line of lines) {
            const trimmed = line.trim();
            if (!trimmed.startsWith("data:")) continue;
            const payload = trimmed.slice(5).trim();
            if (payload === "[DONE]") {
              ended = true;
              completed = true;
              break;
            }
            let parsed;
            try { parsed = JSON.parse(payload); } catch { continue; }
            if (parsed?.error || parsed?.errors?.length) throw parsed;
            const finish = parsed?.finish_reason ?? parsed?.choices?.[0]?.finish_reason;
            lengthLimited ||= finish === "length";
            const t = parsed?.response ?? parsed?.choices?.[0]?.delta?.content;
            // Workers AI streams numeric tokens as JSON numbers, including 0.
            if (t !== undefined && t !== null && t !== "") {
              const safe = guard.push(String(t));
              if (safe) send("delta", { text: safe });
            }
            // Nothing after the finish matters, whichever read it arrives in.
            if (finish) {
              ended = completed = true;
              break;
            }
          }

          // A stream that closes without saying it finished was cut off. Never
          // pass half a sentence off as a whole answer.
          if (ended && !completed) throw new Error("AI stream ended early");

          if (ended || lengthLimited) {
            // A token cap is a normal completion. The page keeps and announces
            // the partial answer it received, instead of showing an error.
            const rest = guard.end();
            if (rest) send("delta", { text: rest });
            send("done", lengthLimited ? { finish_reason: "length" } : {});
            controller.close();
            if (done) reader.releaseLock();
            else void cancelUpstream();
            return;
          }
        } while (controller.desiredSize > 0);
      } catch (err) {
        if (cancelled) return;
        // Headers are already sent, so report the error in-band.
        const code = aiErrorCode(err);
        if (code === "unavailable") console.error("Workers AI request failed:", code);
        send("error", { message: code === "daily_limit" ? AI_DAILY_LIMIT : code === "busy" ? AI_BUSY : AI_STREAM_ERROR, code });
        controller.close();
        void cancelUpstream();
      }
    },
    cancel(reason) {
      cancelled = true;
      return cancelUpstream(reason);
    },
  });
}

function rateLimitIp(ip) {
  if (ip === null) return "unknown";
  if (!ip.includes(":") || !/^[\da-f:.]+$/i.test(ip)) return ip;

  let host;
  try {
    // The URL parser normalizes IPv6, including dotted IPv4 tails.
    host = new URL(`http://[${ip}]`).hostname.slice(1, -1);
  } catch {
    return ip;
  }
  const [head, tail] = host.split("::");
  const groups = head ? head.split(":") : [];
  if (tail !== undefined) {
    const suffix = tail ? tail.split(":") : [];
    groups.push(...Array(8 - groups.length - suffix.length).fill("0"), ...suffix);
  }
  if (groups.slice(0, 5).every(part => part === "0") && groups[5] === "ffff") {
    const hi = parseInt(groups[6], 16);
    const lo = parseInt(groups[7], 16);
    return [hi >> 8, hi & 255, lo >> 8, lo & 255].join(".");
  }
  return `${groups.slice(0, 4).join(":")}::/64`;
}

/**
 * Rate-limit safely. A missing binding is a deploy misconfiguration and a
 * thrown .limit() is an infra hiccup; either must not surface as a generic
 * 500. Fail closed with a clear 503, because the limiter guards the shared
 * free-tier allocation and proceeding unprotected would remove that guard.
 * Returns "ok" (proceed), "limited" (rate-limited), or a 503 Response.
 */
async function limitOr503(env, key) {
  if (!env.ASK_LIMIT || typeof env.ASK_LIMIT.limit !== "function") {
    console.error("ASK_LIMIT binding missing");
    return errorResponse("This service is temporarily unavailable. Please try again shortly.", 503, "unavailable");
  }
  try {
    const { success } = await env.ASK_LIMIT.limit({ key });
    return success ? "ok" : "limited";
  } catch {
    console.error("Rate limit check failed");
    return errorResponse("This service is temporarily unavailable. Please try again shortly.", 503, "unavailable");
  }
}

// After a message about danger, words that show the next question is about a benefit.
const BENEFIT_WORDS = /\b(?:benefits?|credits?|crédits?|pensions?|programs?|programmes?|prestations?|aish|adap|dtc|ciph|cpp|rpc|odsp|cdb|rdsp|reei|pwd|tax|impôts?|wheelchair|fauteuil)\b/i;
const STILL_IN_DANGER = /\b(?:tonight|tomorrow|goodbye|getting worse|help me now|won[’']?t be here|no ?body|no one|ce soir|demain|adieu|personne ne|aidez-moi)\b/i;

async function handleAsk(request, env) {
  const originError = rejectNonSameOrigin(request);
  if (originError) return originError;
  if (request.method === "OPTIONS") return apiOptionsResponse();
  if (request.method !== "POST") return errorResponse("Use POST.", 405, "method_not_allowed");

  // A pure header read, so refuse an impossible body before touching any binding:
  // no rate-limit write, no AI or email quota, no parse.
  if (bodyTooLarge(request)) return errorResponse("That request is too large.", 413, "too_long");

  // Read the message first, but report a bad one only after the rate limit below.
  const parsed = await readJsonCapped(request);
  const invalid = parsed.tooLarge ? errorResponse("That request is too large.", 413, "too_long")
    : parsed.malformed ? errorResponse("Malformed request.", 400, "bad_request")
      : validateMessages(parsed.body?.messages);
  let messages = invalid ? [] : recentConversation(parsed.body.messages);

  // A message about danger or suicide gets a fixed, checked answer. It is never
  // sent to the model. This comes before the AI binding and the rate limit, so
  // it still works when the assistant is off, busy or out of its daily allowance.
  const question = invalid ? "" : messages[messages.length - 1].content;
  const lang = parsed.body?.lang === "fr" ? "fr" : "en";
  let urgent = crisisReply(question, lang);
  if (!urgent && !invalid) {
    // "It is getting worse" after such a message is still about it. Only a clear
    // question about a benefit goes on, and then by itself, without the history.
    const earlier = parsed.body.messages.slice(0, -1).filter(m => m.role === "user").map(m => crisisReply(m.content, lang)).find(Boolean);
    if (earlier && (!BENEFIT_WORDS.test(question) && !/\bSAID\b/.test(question) || STILL_IN_DANGER.test(question))) urgent = earlier;
    else if (earlier) messages = messages.slice(-1);
  }
  if (urgent) {
    return new Response(`event: delta\ndata: ${JSON.stringify({ text: urgent })}\n\nevent: done\ndata: {}\n\n`, {
      headers: { "Content-Type": "text/event-stream; charset=utf-8", "Cache-Control": "no-store" },
    });
  }

  if (!env.AI) {
    console.error("AI binding missing");
    return errorResponse("The assistant is not available right now.", 503, "unavailable");
  }

  // Rate limit per IPv4 address or IPv6 /64 to guard the shared allocation.
  const rl = await limitOr503(env, rateLimitIp(request.headers.get("CF-Connecting-IP")));
  if (rl !== "ok") {
    return rl === "limited"
      ? errorResponse("You are sending questions too quickly. Please wait a minute.", 429, "rate_limited")
      : rl;
  }

  if (invalid) return invalid;

  const system = buildSystemPrompt(messages);
  let clientStream;
  try {
    const aiStream = await env.AI.run(MODEL, {
      stream: true,
      max_tokens: MAX_TOKENS,
      messages: [{ role: "system", content: system }, ...messages],
    });
    clientStream = toClientStream(aiStream, createReplyGuard(question, system, lang));
  } catch (err) {
    // Failed before streaming started, so we can still return a real status.
    const code = aiErrorCode(err);
    if (code === "unavailable") console.error("Workers AI call failed:", code);
    return errorResponse(code === "daily_limit" ? AI_DAILY_LIMIT : AI_BUSY, 503, code);
  }

  return new Response(clientStream, {
    headers: {
      "Content-Type": "text/event-stream; charset=utf-8",
      "Cache-Control": "no-store",
    },
  });
}

const MAX_FEEDBACK_CHARS = 4000;
// Keep in step with validFeedbackEmail in the browser.
function validFeedbackEmail(email) {
  if (!email) return true;
  if (email.length > 200 || email.indexOf("@") > 64) return false;
  return /^[a-z\d!#$%&'*+/=?^_`{|}~-]+(?:\.[a-z\d!#$%&'*+/=?^_`{|}~-]+)*@[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?(?:\.[a-z\d](?:[a-z\d-]{0,61}[a-z\d])?)+$/i.test(email);
}
const FEEDBACK_KINDS = ["Feature request", "Bug or broken link", "Missing benefit", "Correction to a listing", "Something else"];

/**
 * POST /api/feedback — send the feedback form without a desktop mail app.
 *
 * The mailto: link is kept in the UI as the alternative: it never touches this
 * server, which some people will prefer, and it is the only thing that works if
 * this endpoint is down or out of quota. The visitor picks.
 *
 * Free by construction: the send_email binding is pinned to one verified
 * destination, and sending to a verified destination costs nothing on any plan.
 */
async function handleFeedback(request, env) {
  const originError = rejectNonSameOrigin(request);
  if (originError) return originError;
  if (request.method === "OPTIONS") return apiOptionsResponse();
  if (request.method !== "POST") return errorResponse("Use POST.", 405, "method_not_allowed");

  // A pure header read, so refuse an impossible body before touching any binding:
  // no rate-limit write, no AI or email quota, no parse.
  if (bodyTooLarge(request)) return errorResponse("That request is too large.", 413, "too_long");

  if (!env.FEEDBACK_MAIL) return errorResponse("Feedback is not available right now.", 503, "unavailable");

  // Same limiter as the assistant, with separate counters for feedback.
  const rl = await limitOr503(env, `fb:${rateLimitIp(request.headers.get("CF-Connecting-IP"))}`);
  if (rl !== "ok") {
    return rl === "limited"
      ? errorResponse("You are sending feedback too quickly. Please wait a minute.", 429, "rate_limited")
      : rl;
  }

  const parsed = await readJsonCapped(request);
  if (parsed.tooLarge) return errorResponse("That request is too large.", 413, "too_long");
  if (parsed.malformed) return errorResponse("Malformed request.", 400, "bad_request");
  const body = parsed.body;

  let message, rawKind, replyTo;
  try {
    message = String(body?.message ?? "").trim();
    rawKind = String(body?.kind ?? "").trim();
    if (body?.email != null && typeof body.email !== "string") {
      return errorResponse("Enter a valid reply email address or leave it blank.", 400, "invalid_email");
    }
    replyTo = (body?.email ?? "").trim();
  } catch {
    return errorResponse("Malformed request.", 400, "bad_request");
  }
  const kind = FEEDBACK_KINDS.includes(rawKind) ? rawKind : "Something else";

  if (!message) return errorResponse("Please write a message first.", 400, "bad_request");
  if (message.length > MAX_FEEDBACK_CHARS) {
    return errorResponse(`Please keep it under ${MAX_FEEDBACK_CHARS} characters.`, 400, "too_long");
  }
  if (!validFeedbackEmail(replyTo)) {
    return errorResponse("Enter a valid reply email address (up to 200 characters) or leave it blank.", 400, "invalid_email");
  }

  const text =
    `Type: ${kind}\n` +
    `Reply-to: ${replyTo || "(not given)"}\n` +
    `Sent from: abilityfinder.ca feedback form\n` +
    `\n${message}\n`;

  try {
    await env.FEEDBACK_MAIL.send({
      from: "feedback@abilityfinder.ca",
      to: "abeehaconstruction@gmail.com",
      subject: `AbilityFinder feedback — ${kind}`,
      text,
      ...(replyTo ? { replyTo: replyTo } : {}),
    });
  } catch {
    console.error("Feedback send failed");
    // Don't lose their words: tell them the mail-app route still works.
    return errorResponse("Could not send from here. Try the 'open my email app' option instead.", 502, "send_failed");
  }

  return new Response(JSON.stringify({ ok: true }), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
    },
  });
}

const LINK_HEALTH_TTL_MS = 5 * 60 * 1000;
let cachedLinkHealth;
let linkHealthExpiresAt = 0;
let pendingLinkHealth;

async function publicLinkHealth(report) {
  // The app does not consume the report. Keep the aggregate and flagged links
  // for direct readers, not cron state, raw fetch errors, or every checked URL.
  const {
    status, checkedAt, total, okCount, brokenCount, unreachableCount,
    inconclusiveCount, skippedDynamic, coverage, broken, unreachable, inconclusive, redirected,
  } = report;
  if (typeof checkedAt !== "string" && typeof status !== "string") {
    throw new Error("Invalid link health report");
  }
  // A short fingerprint of the list, so a release check can tell which list this describes.
  const digest = typeof report.catalogSignature === "string"
    ? new Uint8Array(await crypto.subtle.digest("SHA-256", new TextEncoder().encode(report.catalogSignature))) : null;
  const issues = list => list?.map(({ url, label, kind, status, softDead, checkedAt }) =>
    ({ url, label, kind, status, softDead, checkedAt }));
  return {
    status, checkedAt, total, okCount, brokenCount, unreachableCount, inconclusiveCount, skippedDynamic,
    catalogHash: digest ? [...digest.subarray(0, 8)].map(b => b.toString(16).padStart(2, "0")).join("") : undefined,
    coverage: coverage && {
      status: coverage.status,
      linksPendingThisSweep: coverage.linksPendingThisSweep,
      lastFullSweepAt: coverage.lastFullSweepAt,
    },
    broken: issues(broken),
    unreachable: issues(unreachable),
    inconclusive: issues(inconclusive),
    redirected: redirected?.map(({ url, label, redirectedTo, checkedAt }) => ({ url, label, redirectedTo, checkedAt })),
  };
}

async function readLinkHealth(kv, ctx) {
  if (Date.now() < linkHealthExpiresAt) return cachedLinkHealth;
  if (!pendingLinkHealth) {
    // Share the refresh and keep it alive if the first requester disconnects.
    pendingLinkHealth = (async () => {
      const raw = await kv.get(REPORT_KEY);
      cachedLinkHealth = raw == null
        ? { status: "no report yet: the three-hour check has not run" }
        : await publicLinkHealth(JSON.parse(raw));
      linkHealthExpiresAt = Date.now() + LINK_HEALTH_TTL_MS;
      return cachedLinkHealth;
    })().finally(() => { pendingLinkHealth = undefined; });
    ctx?.waitUntil(pendingLinkHealth.catch(() => {}));
  }
  return pendingLinkHealth;
}

/** Public, noindex report. Only the isolate caches it, never the HTTP client. */
async function handleLinkHealth(env, ctx) {
  if (!env.LINK_HEALTH) return errorResponse("Link health is not configured.", 503, "unavailable");

  let report;
  try {
    report = await readLinkHealth(env.LINK_HEALTH, ctx);
  } catch {
    console.error("Link health report read failed");
    return errorResponse("Link health is temporarily unavailable.", 503, "unavailable");
  }
  return new Response(JSON.stringify(report), {
    headers: {
      "Content-Type": "application/json",
      "Cache-Control": "no-store",
      "X-Robots-Tag": "noindex",
    },
  });
}

export default {
  async fetch(request, env, ctx) {
    const url = new URL(request.url);
    const redirect = redirectCanonicalHttp(url);
    if (redirect) return redirect;

    let response;
    if (url.pathname === "/api/ask") response = await handleAsk(request, env);
    else if (url.pathname === "/api/feedback") response = await handleFeedback(request, env);
    else if (url.pathname === "/api/link-health") response = await handleLinkHealth(env, ctx);
    // Everything else is the static site, served straight from ./public.
    else response = await env.ASSETS.fetch(request);
    return withTransportSecurity(response, url);
  },

  /** Batched link check (see wrangler.jsonc triggers.crons). */
  async scheduled(controller, env) {
    try {
      // Awaiting makes a cron failure visible in Cloudflare's Past Events. A
      // scheduled handler already waits for its returned promise, so waitUntil
      // is unnecessary here.
      const report = await runLinkCheck(env, new Date(controller.scheduledTime).toISOString());
      const { coverage, run } = report;
      if (run.broken.length > 0) {
        console.error(
          `link-check: ${run.broken.length}/${coverage.linksCheckedThisRun} BROKEN in batch ${coverage.batch}/${coverage.batches} — ` +
            run.broken.map((link) => `${link.status} ${link.url}`).join(" | ")
        );
      } else {
        console.log(
          `link-check: batch ${coverage.batch}/${coverage.batches} complete ` +
            `(${coverage.linksCheckedThisRun} links; ${coverage.linksPendingThisSweep} remain in this sweep)`
        );
      }
      if (run.unreachable.length > 0 || run.inconclusive.length > 0) {
        console.log(
          `link-check: ${run.unreachable.length} unreachable, ${run.inconclusive.length} inconclusive in this batch — verify by hand before changing data.js`
        );
      }
    } catch (error) {
      console.error("link-check failed:", error?.message ?? error);
      throw error;
    }
  },
};
