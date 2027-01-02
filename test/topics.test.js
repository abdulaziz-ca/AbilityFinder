"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { TOPICS, TICK_IDS, topicById, inSeason, renderSections } = require("../public/topics.js");
const AFState = require("../public/stateManager.js");

const ROOT = path.join(__dirname, "..");
const ctx = vm.createContext({ window: {}, document: {}, console });
vm.runInContext(fs.readFileSync(path.join(ROOT, "public/data.js"), "utf8") + "\nglobalThis.ids = BENEFITS.map(b => b.id);", ctx);
const known = new Set(ctx.ids);
const KINDS = new Set(["text", "table", "steps", "checklist", "list", "links", "facts", "doc", "map", "appeals", "payments", "moving", "helping"]);
// Each topic names the official hosts it may cite.
const OFFICIAL = {
  "find-practitioner": /^(?:aco\.alinityapp\.com|acot\.ca|albertafindaprovider\.ca|cap\.alinityapp\.com|caslpm\.ca|catalogue\.servicecanada\.gc\.ca|cdn-contenu\.quebec\.ca|chcpbc\.alinityapp\.com|collegeoptom\.on\.ca|cotm\.ca|cpnb\.ca|cpsa\.ca|cpsm\.mb\.ca|cpsnb\.alinityapp\.com|cpsnl\.alinityapp\.com|cpsns\.ns\.ca|cpspei\.alinityapp\.com|crns\.alinityapp\.com|manuals\.alberta\.ca|members\.cpbao\.ca|nbaot\.org|nbhealthlink\.ca|nlchp\.alinityapp\.com|nlcn\.ca|nlpsychboard\.ca|novascotia\.ca|ns-rp\.ca|nsco\.ca|nsnmr\.alinityapp\.com|nsotr\.ca|nsraslp\.ca|patientconnect\.nlchi\.nl\.ca|peicnm\.ca|publications\.saskatchewan\.ca|register\.cpso\.on\.ca|registry\.bccnm\.ca|sante\.gouv\.qc\.ca|search\.cpsa\.ca|secure\.cpmb\.ca|skcp\.ca|www\.acslpa\.ca|www\.alberta\.ca|www\.bclaws\.gov\.bc\.ca|www\.canada\.ca|www\.caslpo\.com|www\.cmq\.org|www\.cno\.org|www\.coto\.org|www\.cpsbc\.ca|www\.cpso\.on\.ca|www\.crnm\.mb\.ca|www\.gnb\.ca|www\.gov\.mb\.ca|www\.gov\.nl\.ca|www\.healthlinkbc\.ca|www\.mani\.mess\.gouv\.qc\.ca|www\.nanb\.nb\.ca|www\.nlotb\.ca|www\.nshealth\.ca|www\.nurses\.ab\.ca|www\.oeq\.org|www\.ontario\.ca|www\.ooaq\.qc\.ca|www\.ooq\.org|www\.ordrepsy\.qc\.ca|www\.quebec\.ca|www\.saskatchewan\.ca|www2\.gnb\.ca|www2\.gov\.bc\.ca)$/,
  "after-dtc": /^(?:manuals\.alberta\.ca|novascotia\.ca|publications\.saskatchewan\.ca|www\.bccourts\.ca|www\.canada\.ca|www\.gov\.nl\.ca|www\.ontario\.ca|www\.princeedwardisland\.ca|www\.revenuquebec\.ca|www\.saskatchewan\.ca|www2\.gov\.bc\.ca)$/,
  "turning-65": /^(?:cdn-contenu\.quebec\.ca|manuals\.alberta\.ca|novascotia\.ca|pubsaskdev\.blob\.core\.windows\.net|www\.alberta\.ca|www\.canada\.ca|www\.gnb\.ca|www\.gov\.mb\.ca|www\.gov\.nl\.ca|www\.mani\.mess\.gouv\.qc\.ca|www\.novascotia\.ca|www\.ontario\.ca|www\.princeedwardisland\.ca|www\.ramq\.gouv\.qc\.ca|www\.retraitequebec\.gouv\.qc\.ca|www\.saskatchewan\.ca|www2\.gnb\.ca|www2\.gov\.bc\.ca)$/,
  "ask-why": /^(?:laws\.gnb\.ca|laws\.yukon\.ca|yukon\.ca|gnwt\.ca|www\.gov\.nu\.ca|manuals\.alberta\.ca|novascotia\.ca|nslegislature\.ca|oipc\.ab\.ca|oipc\.novascotia\.ca|oipc\.sk\.ca|publications\.saskatchewan\.ca|web2\.gov\.mb\.ca|www\.alberta\.ca|www\.assembly\.nl\.ca|www\.assembly\.pe\.ca|www\.cai\.gouv\.qc\.ca|www\.bclaws\.gov\.bc\.ca|www\.canada\.ca|www\.gnb\.ca|www\.gov\.mb\.ca|www\.gov\.nl\.ca|www\.novascotia\.ca|www\.oipc\.bc\.ca|www\.ontario\.ca|www\.priv\.gc\.ca|www\.quebec\.ca|www\.retraitequebec\.gouv\.qc\.ca|www\.saskatchewan\.ca|www2\.gnb\.ca|www2\.gov\.bc\.ca)$/,
  appeals: /^(?:www\.nunavutlegislation\.ca|accessoap\.ca|catalogue\.servicecanada\.gc\.ca|cdn-contenu\.quebec\.ca|cfr\.forms\.gov\.ab\.ca|docs\.assembly\.pe\.ca|eaat\.ca|files\.ontario\.ca|forms\.gov\.mb\.ca|forms\.mgcs\.gov\.on\.ca|laws\.gnb\.ca|laws\.yukon\.ca|yukon\.ca|gnwt\.ca|www\.gov\.nu\.ca|manuals\.alberta\.ca|novascotia\.ca|ontariohealthathome\.ca|open\.alberta\.ca|publications\.saskatchewan\.ca|pubsaskdev\.blob\.core\.windows\.net|saaq\.gouv\.qc\.ca|tribunalsontario\.ca|web2\.gov\.mb\.ca|www\.alberta\.ca|www\.assembly\.nl\.ca|www\.bclaws\.gov\.bc\.ca|www\.canada\.ca|www\.communitylivingbc\.ca|www\.gnb\.ca|www\.gov\.mb\.ca|www\.gov\.nl\.ca|www\.hsarb\.on\.ca|www\.humanservices\.alberta\.ca|www\.legisquebec\.gouv\.qc\.ca|www\.ontario\.ca|www\.sac-isc\.gc\.ca|www\.veterans\.gc\.ca|www\.princeedwardisland\.ca|www\.retraitequebec\.gouv\.qc\.ca|www\.rrq\.gouv\.qc\.ca|www\.saskatchewan\.ca|www\.sst-tss\.gc\.ca|www\.taq\.gouv\.qc\.ca|www2\.gnb\.ca|www2\.gov\.bc\.ca)$/,
  payments: /^(?:www\.nunavutlegislation\.ca|antifraudcentre-centreantifraude\.ca|docs\.assembly\.pe\.ca|gazette\.gc\.ca|laws\.gnb\.ca|laws\.yukon\.ca|yukon\.ca|gnwt\.ca|www\.gov\.nu\.ca|manuals\.alberta\.ca|novascotia\.ca|open\.alberta\.ca|publications\.saskatchewan\.ca|pubsaskdev\.blob\.core\.windows\.net|web2\.gov\.mb\.ca|www\.alberta\.ca|www\.assembly\.nl\.ca|www\.canada\.ca|www\.gov\.mb\.ca|www\.gov\.nl\.ca|www\.legisquebec\.gouv\.qc\.ca|www\.ontario\.ca|www\.princeedwardisland\.ca|www\.quebec\.ca|www\.retraitequebec\.gouv\.qc\.ca|www\.saskatchewan\.ca|www2\.gnb\.ca|www2\.gov\.bc\.ca)$/,
  moving: /^(?:yukon\.ca|www\.gov\.nu\.ca|gnwt\.ca|www\.idmv\.inf\.gov\.nt\.ca|manuals\.alberta\.ca|www\.alberta\.ca|open\.alberta\.ca|novascotia\.ca|www\.novascotia\.ca|publications\.saskatchewan\.ca|pubsaskdev\.blob\.core\.windows\.net|sgi\.sk\.ca|www\.ehealthsask\.ca|www\.saskabilities\.ca|www\.saskatchewan\.ca|web2\.gov\.mb\.ca|www\.gov\.mb\.ca|www\.manitobapossible\.ca|static1\.squarespace\.com|www\.canada\.ca|www\.gnb\.ca|www2\.gnb\.ca|www\.gov\.nl\.ca|www\.ontario\.ca|www\.princeedwardisland\.ca|www\.quebec\.ca|www\.legisquebec\.gouv\.qc\.ca|www\.ramq\.gouv\.qc\.ca|www\.retraitequebec\.gouv\.qc\.ca|saaq\.gouv\.qc\.ca|www\.omhm\.qc\.ca|www2\.gov\.bc\.ca|www\.communitylivingbc\.ca|www\.icbc\.com|www\.bchousing\.org)$/,
  helping: /^(?:www\.idmv\.inf\.gov\.nt\.ca|www\.canada\.ca|catalogue\.servicecanada\.gc\.ca|gazette\.gc\.ca|www\.veterans\.gc\.ca|www\.sst-tss\.gc\.ca|budget\.canada\.ca|www\.parl\.ca|www\.alberta\.ca|cfr\.forms\.gov\.ab\.ca|manuals\.alberta\.ca|www2\.gov\.bc\.ca|www\.communitylivingbc\.ca|www\.bclaws\.gov\.bc\.ca|www\.trustee\.bc\.ca|www\.saskatchewan\.ca|publications\.saskatchewan\.ca|www\.gov\.mb\.ca|www\.ontario\.ca|www\.dsontario\.ca|cdn-contenu\.quebec\.ca|www\.quebec\.ca|www\.retraitequebec\.gouv\.qc\.ca|www\.gnb\.ca|www2\.gnb\.ca|laws\.gnb\.ca|laws\.yukon\.ca|yukon\.ca|gnwt\.ca|www\.gov\.nu\.ca|www\.fcnb\.ca|novascotia\.ca|www\.princeedwardisland\.ca|www\.gov\.nl\.ca|www\.engagenl\.ca|assembly\.nl\.ca)$/,
  "dtc-changes": /^(?:www\.)?(?:parl|canada)\.ca$/,
  "aish-or-adap": /^(?:www\.|manuals\.|open\.)?alberta\.ca$/,
  documents: /^(?:(?:www2?|sgi|manuals|open|partners|ircc|catalogue|vitalstats|etatcivil)\.){0,2}(?:canada|gc|servicecanada\.gc|sac-isc\.gc|alberta|albertafindaprovider|gov\.bc|bclaws\.gov\.bc|healthlinkbc|sk|ehealthsask|saskatchewan|gov\.mb|mpi\.mb|ontario|quebec|gouv\.qc|gnb|novascotia|nshealth|gov\.nl)\.ca$|^(?:www\.|www\.partners\.)icbc\.com$|^albertafindaprovider\.ca$/,
  "tax-time": /^(?:(?:www|budget)\.)?(?:canada|quebec|revenuquebec)\.ca$/,
  "working-on-assistance": /^(?:(?:www2?|web2|laws|manuals|publications)\.)?(?:gov\.bc|alberta|saskatchewan|gov\.mb|ontario|gouv\.qc|legisquebec\.gouv\.qc|quebec|gnb|novascotia|princeedwardisland|gov\.nl|canada)\.ca$/,
};

test("topics have a complete, unambiguous shape", () => {
  assert.equal(new Set(TOPICS.map(t => t.id)).size, TOPICS.length);
  for (const topic of TOPICS) {
    assert.match(topic.id, /^[a-z0-9-]+$/);
    assert.ok(topic.title && topic.lead && topic.place && /^\d{4}-\d{2}$/.test(topic.updated));
    for (const id of [...topic.related, ...topic.guideLinks]) assert.ok(known.has(id), `unknown benefit ${id}`);
    assert.equal(new Set(topic.sections.map(s => s.id)).size, topic.sections.length);
    for (const s of topic.sections) {
      assert.ok(s.heading && KINDS.has(s.kind), s.id);
      assert.ok(s.sources.length, `${s.id} has no source`);
      for (const source of s.sources) {
        const url = new URL(source.url);
        assert.equal(url.protocol, "https:");
        assert.match(url.hostname, OFFICIAL[topic.id], source.url);
        assert.ok(source.label);
      }
      if (s.kind === "table") for (const row of s.rows) assert.equal(row.cells.length, s.columns.length, row.label);
    }
  }
  assert.equal(topicById("aish-or-adap").sections.at(-1).items.length <= 5, true);
  assert.equal(topicById("nope"), null);
});

test("topic copy never promises an outcome or coaches an answer", () => {
  // Copy only: an official address can contain words the copy may not.
  const html = TOPICS.map(t => `${t.title} ${t.lead} ${renderSections(t)}`).join(" ").replace(/ href="[^"]*"/g, "")
    .replace(/Guaranteed Income Supplement/g, ""); // the program's own name
  assert.doesNotMatch(html, /you (?:will )?qualify|you(?:'|’)ll (?:get|qualify)|you will (?:get|be approved)|guaranteed|do not (?:say|mention|tell)|(?:avoid|don(?:'|’)t) (?:saying|telling)|act now|hurry/i);
  assert.match(html, /Answer every question truthfully/);
});

test("renderSections escapes its input", () => {
  const html = renderSections({ sections: [{ id: "x", heading: "<b>", kind: "text", body: ["a \"<img>"], sources: [{ label: "<i>", url: "https://www.alberta.ca/?a=1&b=2" }] }] });
  assert.doesNotMatch(html, /<b>|<img>|<i>/);
});

test("only a known topic id is restored or saved", () => {
  const validSelections = { topicIds: ["aish-or-adap"] };
  const restore = (topicId) => AFState.restorePersistedState({ view: "topic", topicId }, { validSelections });
  assert.equal(restore("aish-or-adap").view, "topic");
  assert.equal(restore("aish-or-adap").topicId, "aish-or-adap");
  for (const bad of ["other", null, 7, "__proto__"]) {
    assert.equal(restore(bad).view, "landing");
    assert.equal(restore(bad).topicId, null);
  }
  assert.equal(AFState.buildPersistedState({ view: "topic", topicId: "aish-or-adap", validSelections }).topicId, "aish-or-adap");
  assert.equal(AFState.buildPersistedState({ view: "topic", topicId: "x", validSelections }).topicId, null);
});

// Every line of copy in a topic, as one string each.
const copy = (topic) => [topic.lead, ...topic.sections.flatMap((s) => [s.heading, ...(s.body || []),
  ...(s.items || []).map((i) => typeof i === "string" ? i : i.text),
  ...(s.rows || []).flatMap((r) => [r.label, ...r.cells]),
  ...(s.more ? [s.more.summary, ...s.more.lines] : []), ...(s.links || []).map((l) => l.text)])];
const tax = topicById("tax-time");

test("every dollar amount in the tax topic sits next to a year", () => {
  const money = copy(tax).filter((line) => line.includes("$"));
  assert.ok(money.length > 3);
  for (const line of money) assert.match(line, /20\d\d/, line);
});

test("every proposed measure is labelled, and unpublished items are not guessed", () => {
  const lines = copy(tax);
  const proposed = lines.filter((line) => /propos(?!ed top-up$)|2027 supplement|new rules for/i.test(line));
  assert.ok(proposed.length >= 2);
  for (const line of proposed) assert.ok(line === "A proposed top-up" || line.startsWith("Proposed. Not law yet."), line);
  assert.doesNotMatch(lines.join(" "), /\$7,250|June 15, 2027|\$339|\$679|AISH|ADAP|ODSP|maximum fee|fee cap/);
});

test("tax topic links only to known guides and has unique tick ids", () => {
  for (const s of tax.sections) for (const link of s.links || []) if (link.guide) assert.ok(known.has(link.guide), link.guide);
  assert.equal(new Set(TICK_IDS).size, TICK_IDS.length);
  assert.ok(TICK_IDS.length >= 8);
  assert.doesNotMatch(renderSections(tax), /<input|checkbox/);
  assert.match(renderSections(tax, { ticks: ["t4a"] }), /data-topic-tick="t4a" checked/);
});

test("the tax season runs January 1 to April 30, 2027", () => {
  assert.equal(inSeason(tax, "2026-12-31"), false);
  assert.equal(inSeason(tax, "2027-01-01"), true);
  assert.equal(inSeason(tax, "2027-04-30"), true);
  assert.equal(inSeason(tax, "2027-05-01"), false);
  assert.equal(inSeason(topicById("aish-or-adap"), "2027-02-01"), false);
});

test("only known checklist ids are saved or restored", () => {
  const validSelections = { topicTickIds: TICK_IDS };
  const dirty = ["t4a", "t4a", "nope", "__proto__", 4, null, "t5007"];
  assert.deepEqual(AFState.buildPersistedState({ topicTicks: dirty, validSelections }).topicTicks, ["t4a", "t5007"]);
  assert.deepEqual(AFState.restorePersistedState({ topicTicks: dirty }, { validSelections }).topicTicks, ["t4a", "t5007"]);
  assert.deepEqual(AFState.sanitizeLegacyState({ topicTicks: dirty }, validSelections).topicTicks, ["t4a", "t5007"]);
  for (const bad of ["t4a", { t4a: true }, 1, null]) {
    assert.deepEqual(AFState.restorePersistedState({ topicTicks: bad }, { validSelections }).topicTicks, []);
  }
  assert.deepEqual(AFState.restorePersistedState({ topicTicks: ["t4a"] }, {}).topicTicks, []);
  assert.equal("topicTicks" in AFState.buildPersistedState({ validSelections }), false);
});

test("paper tick ids follow the record text and only valid benefit ids survive cleaning", () => {
  const { docTickId, cleanTopicTicks, TOPIC_TICK_LIMIT } = AFState;
  const id = docTickId("aish", "Medical report");
  assert.match(id, /^doc:aish:[0-9a-f]{8}$/);
  assert.equal(docTickId("aish", "Medical report"), id);
  assert.notEqual(docTickId("aish", "Updated medical report"), id);
  assert.notEqual(docTickId("dtc", "Medical report"), id);
  const validSelections = { topicTickIds: TICK_IDS, benefitIds: ["aish"] };
  const dirty = [id, id, "t4a", id + "\n", "doc:dtc:1234abcd", "doc:aish:1234ABCD", "doc:aish:1234abc", "doc:aish:1234abcde", "doc:aish:1234gabc", "doc:aish:extra:1234abcd", "arbitrary"];
  assert.deepEqual(cleanTopicTicks(dirty, validSelections), [id, "t4a"]);
  assert.deepEqual(cleanTopicTicks([id], { topicTickIds: [id] }), []);
  assert.deepEqual(AFState.restorePersistedState({ topicTicks: dirty }, { validSelections }).topicTicks, [id, "t4a"]);
  assert.deepEqual(AFState.buildPersistedState({ topicTicks: dirty, validSelections }).topicTicks, [id, "t4a"]);
  const many = Array.from({ length: TOPIC_TICK_LIMIT + 1 }, (_, i) => `doc:aish:${i.toString(16).padStart(8, "0")}`);
  assert.deepEqual(cleanTopicTicks(many, validSelections), many.slice(0, TOPIC_TICK_LIMIT));
});

const working = topicById("working-on-assistance");
const regions = working.sections.filter((s) => s.region);
const rowLines = (s) => (s.rows || []).flatMap((r) => r.lines);
const sectionLines = (s) => [...rowLines(s), ...(s.more ? s.more.lines : []), ...(s.items || [])];

test("every province has the five rows, a source and an amount with a period", () => {
  assert.deepEqual(regions.map((s) => s.region), ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"]);
  const en = ["You can earn", "Above that", "Report", "Health coverage if work ends your payment", "Coming back"];
  const fr = ["Vous pouvez gagner", "Au-delà", "Déclarer", "Santé si le travail met fin à votre paiement", "Revenir"];
  for (const s of regions) {
    assert.deepEqual(s.rows.map((r) => r.label), s.region === "QC" ? fr : en, s.region);
    for (const row of s.rows) assert.ok(row.lines.length && row.lines.every(Boolean), `${s.region} ${row.label}`);
    assert.ok(s.sources.length, s.region);
    assert.ok(rowLines(s).some((line) => /\$.*(month|year|mois|année)|(month|year|mois|année).*\$/.test(line)), s.region);
  }
});

test("every dollar amount in the working topic carries a period", () => {
  const lines = working.sections.flatMap(sectionLines).filter((line) => line.includes("$"));
  assert.ok(lines.length > 40);
  for (const line of lines) assert.match(line, /month|year|week|\b20\d\d\b|mois|année|par jour|times/i, line);
});

test("the Quebec section is French and says so in English", () => {
  const html = renderSections(working);
  const qc = html.slice(html.indexOf('id="topic-qc"'), html.indexOf('id="topic-nb"'));
  assert.match(qc, /<h2[^>]* lang="fr"/);
  assert.match(qc, /<div lang="fr">/);
  assert.match(qc, /<span lang="en">This section is in French, like our Quebec guides\.<\/span>/);
  assert.match(qc, /2027/);
});

test("a known province comes first and open, and no list repeats the row titles", () => {
  const first = (html) => html.match(/topic-region" id="topic-([a-z]+)"/)[1];
  const known = renderSections(working, { province: "SK" });
  assert.equal(first(known), "sk");
  assert.equal((known.match(/topic-region-body" open/g) || []).length, 1);
  assert.match(known, /data-topic-show-all/);
  assert.doesNotMatch(known, /data-topic-jump/);
  for (const province of [undefined, "other", "YT"]) {
    const html = renderSections(working, { province });
    assert.equal(first(html), "ab");
    assert.doesNotMatch(html, /topic-region-body" open|data-topic-show-all|data-topic-jump/);
  }
});

test("the working topic stays neutral and its advice claims no source", () => {
  const all = working.sections.flatMap(sectionLines).join(" ");
  assert.doesNotMatch(all, /you(?:'|’)ll keep|you will keep|you qualify|\bsafe\b|you should (?:not )?work/i);
  assert.doesNotMatch(JSON.stringify(working.advice), /\$|\d|https?:/);
  assert.match(renderSections(working), /Questions to ask:/);
});

test("every guide link and anchor on the working topic points somewhere real", () => {
  const ids = new Set(working.sections.map((s) => s.id));
  assert.deepEqual(Object.keys(working.anchors).sort(), [...working.guideLinks].sort());
  for (const anchor of Object.values(working.anchors)) assert.ok(ids.has(anchor), anchor);
  for (const s of working.sections) for (const link of [...(s.links || []), ...(s.more?.links || [])]) {
    if (link.guide) assert.ok(known.has(link.guide), link.guide);
    if (link.topic) assert.ok(topicById(link.topic), link.topic);
  }
});

const dtc = topicById("dtc-changes");
const dtcSection = (id) => dtc.sections.find((s) => s.id === id);
const PROPOSAL = ["short", "conditions", "signers", "guardian"];

test("the proposed changes page lists exactly the bill's 44 conditions", () => {
  const items = dtcSection("conditions").more.items;
  assert.equal(items.length, 44);
  assert.equal(new Set(items).size, 44);
  assert.ok(items.includes("Traumatic brain injury (severe)"));
  assert.ok(items.includes("Upper limb amputations (transcarpal or higher)"));
  for (const item of items) assert.ok(/^\p{Lu}/u.test(item) && !/[,.]$|inserted/i.test(item), item);
});

test("every proposal section says it is not law and promises nothing", () => {
  assert.match(dtc.lead, /^Not law yet\./);
  for (const id of PROPOSAL) assert.match((dtcSection(id).body || []).join(" "), /not law yet/i, id);
  for (const s of dtc.sections) {
    assert.doesNotMatch(renderSections({ sections: [s] }).replace(/ href="[^"]*"/g, ""), /\bwill\b/i, s.id);
  }
  assert.match(dtcSection("short").status, /^As of December 31, 2026, Bill C-43 passed second reading/);
});

test("new signers count only after royal assent, with no older start date", () => {
  const s = dtcSection("signers");
  assert.equal(s.rows.length, 4);
  assert.match(s.more.lines.join(" "), /royal assent/);
  assert.doesNotMatch(renderSections({ sections: [s] }).replace(/ href="[^"]*"/g, ""), /2027|after 2026/);
});

test("the map is a list of four known guides", () => {
  const map = dtcSection("opens");
  assert.deepEqual(map.cards.map((c) => c.guide), ["cdb-adult", "rdsp", "child-disability-benefit", "cwb-disability"]);
  for (const c of map.cards) {
    assert.ok(known.has(c.guide));
    assert.ok(c.needs.length >= 1 && c.needs.length <= 3, c.guide);
  }
  const html = renderSections({ sections: [map] });
  assert.match(html, /<ul class="topic-map-list" role="list"><li>/);
  assert.equal((html.match(/data-topic-guide=/g) || []).length, 4);
  assert.doesNotMatch(html, /<img|<svg|<script/);
});

test("guardian proposal requires marked restriction, legal authority and tax filing", () => {
  const s = dtcSection("guardian");
  assert.match(s.body.join(" "), /mental functions must markedly restrict a basic activity of daily living/);
  assert.match(s.items[0], /legal authority.*responsible for filing.*income tax return for that year/);
});

test("printing opens only closed rows, so afterprint can close exactly those", () => {
  const read = file => require("node:fs").readFileSync(require("node:path").join(__dirname, "..", file), "utf8");
  for (const file of ["public/app.js", "public/guide-prefs.js"]) {
    assert.match(read(file), /\.topic-page details:not\(\[open\]\)/, file);
    assert.doesNotMatch(read(file), /querySelectorAll\("\.topic-page details"\)/, file);
  }
});

test("the closed DTC route hints keep the limits", () => {
  const { t } = require("../public/i18n.js");
  for (const name of ["Marked", "Cumulative"]) assert.match(t(`g2.route${name}Hint`, "en"), /90%/);
  for (const name of ["Marked", "Therapy"]) assert.match(t(`g2.route${name}Hint`, "en"), /12 continuous months/);
  assert.match(t("g2.routeCumulativeHint", "en"), /Life-sustaining therapy does not count/);
});
