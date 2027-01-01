"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const appeals = require("../public/appeals.js");
const { topic, programs, letterText, resultHtml, toolHtml, wire, UI, SRC } = require("../public/reasons.js");
const { renderSections } = require("../public/topics.js");

const source = fs.readFileSync("public/reasons.js", "utf8");
const ctx = vm.createContext({ window: {} });
vm.runInContext(`${fs.readFileSync("public/data.js", "utf8")}\nglobalThis.records = BENEFITS;`, ctx);
const known = new Set(ctx.records.map(b => b.id));
const CODES = ["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"];
const WARNING = "This letter does not stop the clock. It is not an appeal or a review. Your time limit keeps running.";
const byId = id => programs.find(p => p.id === id);
const section = id => JSON.stringify(topic.sections.find(s => s.id === id));
const text = html => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

test("the topic has the agreed fields and every section has https sources", () => {
  assert.equal(topic.id, "ask-why");
  assert.equal(topic.place, "Canada-wide");
  assert.equal(topic.updated, "2026-12");
  assert.equal(topic.kickerKey, "topic.kickerGuide");
  assert.equal(topic.sections[0].lead, true);
  assert.equal(topic.sections.filter(s => s.lead).length, 1);
  assert.equal(new Set(topic.sections.map(s => s.id)).size, topic.sections.length);
  for (const s of topic.sections) {
    assert.ok(s.sources.length, s.id);
    // A longer plain list would fold its end away.
    if (s.kind === "list") assert.ok(s.items.length <= 7, s.id);
  }
  for (const s of [...Object.values(SRC), ...topic.sections.flatMap(x => x.sources), ...programs.flatMap(p => p.sources)]) {
    assert.ok(s.label);
    assert.match(s.url, /^https:\/\//);
  }
});

test("all ten provinces have a card, and Quebec is in French", () => {
  assert.deepEqual(topic.sections.filter(s => s.region).map(s => s.region), CODES);
  const quebec = topic.sections.find(s => s.region === "QC");
  assert.equal(quebec.lang, "fr");
  assert.equal(quebec.heading, "Québec");
  assert.match(quebec.note, /^Free to read your file\..*In French\.$/); // topics.js marks every card note as English
  assert.match(section("qc"), /La consultation est gratuite/);
  for (const code of ["FED", ...CODES]) assert.ok(programs.some(p => p.region === code), code);
});

test("program and guide ids exist, and each program has an appeals route", () => {
  for (const id of [...programs.map(p => p.id), ...topic.related, ...topic.guideLinks, ...topic.sections.flatMap(s => (s.links || []).map(l => l.guide).filter(Boolean))]) assert.ok(known.has(id), id);
  for (const p of programs) assert.ok(appeals.byId[p.id], p.id);
  assert.equal(new Set(programs.map(p => p.id)).size, programs.length);
});

test("the wording avoids promises, em dashes and missing values", () => {
  const all = [JSON.stringify(topic), JSON.stringify(programs), JSON.stringify(UI), ...programs.flatMap(p => ["en", "fr"].flatMap(l => [letterText(p.id, {}, l), resultHtml(p.id, l)]))].join("\n");
  assert.doesNotMatch(all, /—|you qualify|you are eligible|you will get|vous êtes admissible|undefined|\[object|\bnull\b/i);
  assert.doesNotMatch(source, /—/);
  for (const [key, pair] of Object.entries(UI)) assert.ok(pair.length === 2 && pair[0] && pair[1], key);
});

test("the warning is the first thing on the page, shows without scripts and is never folded", () => {
  for (const province of ["", "ON", "QC"]) {
    const html = renderSections(topic, { province, lang: "en" });
    assert.ok(text(html).startsWith(`Read this first ${WARNING}`));
    const before = html.slice(0, html.indexOf(WARNING));
    assert.doesNotMatch(before, /<details|hidden/);
    assert.match(html.slice(0, html.indexOf("data-reasons-tool")), /href="\/guides\/appeals"/);
  }
  assert.match(renderSections(topic, { lang: "fr", contentAttrs: ' lang="en"' }), /data-reasons-warning lang="en"/);
});

test("every result repeats the warning first, links to the program's appeal steps and folds nothing", () => {
  for (const p of programs) for (const [lang, i] of [["en", 0], ["fr", 1]]) {
    const html = resultHtml(p.id, lang);
    const name = Array.isArray(p.name) ? p.name[i] : p.name;
    assert.ok(html.includes(`</h3><p><strong>${UI.warning[i]}</strong></p>`), p.id);
    assert.ok(html.indexOf(UI.warning[i]) < 200, `${p.id} ${name}`);
    assert.ok(html.includes(`/guides/appeals#topic-${appeals.byId[p.id].key}`), p.id);
    assert.doesNotMatch(html, /<details/);
  }
  assert.equal(resultHtml(""), "");
  assert.equal(resultHtml("constructor"), "");
});

test("time limits come from appeals.js at run time and are not copied", () => {
  for (const p of programs) {
    const hint = appeals.deadlineHint(appeals.byId[p.id]);
    assert.ok(hint, p.id);
    assert.ok(text(resultHtml(p.id)).replace(/&#39;/g, "'").includes(text(hint)), p.id);
    assert.ok(!source.includes(hint), p.id);
  }
  const route = appeals.byId["qc-aide-sociale"];
  const saved = route.first.deadline;
  try {
    route.first.deadline = "TEST LIMIT";
    assert.match(resultHtml("qc-aide-sociale"), /TEST LIMIT/);
  } finally { route.first.deadline = saved; }
});

test("no program claims that asking for reasons changes a time limit", () => {
  for (const p of programs) assert.match(text(resultHtml(p.id)), /do not say that asking for reasons or a file changes this time limit|does not say that (a file request|asking for papers) adds time/, p.id);
});

test("a letter exists only where an address was published", () => {
  const without = programs.filter(p => !p.to).map(p => p.id);
  assert.deepEqual(without, ["ab-income-support", "sk-said", "sk-income-support", "mb-eia", "on-ontario-works", "nb-social-assistance", "pe-social-assistance", "nl-income-support"]);
  for (const p of programs) for (const lang of ["en", "fr"]) {
    const letter = letterText(p.id, {}, lang);
    assert.equal(Boolean(letter), Boolean(p.to), p.id);
    assert.ok(p.to ? p.cost && p.law && p.notes.length : p.contact, p.id);
    if (!p.to) assert.match(text(resultHtml(p.id, "en")), /No written address is published/);
  }
  assert.equal(letterText("nope"), "");
  assert.equal(letterText("toString"), "");
});

test("the letter keeps its blanks, says what it is not and never asks for a SIN", () => {
  const en = letterText("cpp-disability");
  for (const blank of ["[your name]", "[your address]", "[file number on your letter]", "[date on the letter]"]) assert.ok(en.includes(blank), blank);
  assert.match(en, /It is not an appeal, an objection or a request to review the decision/);
  assert.match(en, /under the Privacy Act/);
  assert.doesNotMatch(en, /whole file/);
  assert.match(letterText("cpp-disability", { scope: "file" }), /whole file/);
  const fr = letterText("dtc", { name: "Test", number: "A-1", date: "2026-12-05" }, "fr");
  assert.match(fr, /Ce n’est ni un appel, ni une opposition, ni une demande de révision de la décision\. Je pourrais présenter une telle demande séparément\./);
  assert.match(fr, /\nMadame, Monsieur,\n/);
  assert.match(fr, /\nJe vous remercie de votre attention\.\n/);
  assert.match(fr, /en vertu de la loi suivante : Loi sur la protection des renseignements personnels/);
  assert.match(letterText("acsd", {}, "fr"), /renseignements personnels du dossier de mon enfant en vertu de la loi suivante :/);
  assert.match(fr, /Date de la lettre de décision : 5 décembre 2026/);
  assert.match(fr, /Numéro de dossier : A-1/);
  assert.match(letterText("qc-rente-invalidite", {}, "fr"), /en vertu de l’article 83/);
  for (const p of programs) for (const lang of ["en", "fr"]) assert.doesNotMatch(letterText(p.id, {}, lang), /\bSIN\b|\bNAS\b|social insurance|assurance sociale/i, p.id);
  assert.match(letterText("dtc", { date: "2026-02-31" }), /\[date on the letter\]/);
});

test("every control has a label, status is announced and typing is escaped", () => {
  const html = toolHtml();
  const controls = html.match(/<(?:select|input)\b/g).length;
  assert.equal(controls, 6);
  assert.equal((html.match(/<label>[^<]+<(?:select|input)\b/g) || []).length, controls);
  assert.match(html, /role="status"/);
  assert.match(html, /data-reasons-tool hidden/);
  assert.doesNotMatch(html, /\son\w+=/);
  assert.doesNotMatch(source, /localStorage|sessionStorage|document\.cookie|fetch\(|XMLHttpRequest/);
});

// A tiny stand-in for the page: enough to run the real event handlers.
function fakePage() {
  const node = () => ({ value: "", hidden: false, innerHTML: "", textContent: "", attrs: {}, on: {}, setAttribute(k, v) { this.attrs[k] = v; }, addEventListener(type, fn) { this.on[type] = fn; } });
  const parts = new Map();
  const tool = Object.assign(node(), { querySelector(q) { if (!parts.has(q)) parts.set(q, node()); return parts.get(q); } });
  const warning = node();
  return { tool, warning, part: key => tool.querySelector(`[data-reasons-${key}]`), scope: { querySelector: q => q === "[data-reasons-tool]" ? tool : q === "[data-reasons-warning]" ? warning : null } };
}

test("the tool writes the letter as you type and keeps your text as text", () => {
  const page = fakePage();
  assert.ok(wire(page.scope, { lang: "en", province: "ON" }));
  assert.equal(page.tool.hidden, false);
  assert.match(page.tool.innerHTML, /<option value="">Choose a program<\/option><optgroup label="Ontario">/);
  const program = page.part("program");
  program.value = "odsp";
  program.on.change();
  assert.equal(page.part("letter").hidden, false);
  assert.equal(page.part("status").textContent, UI.ready[0]);
  page.part("name").value = "<img src=x>";
  page.part("name").on.input();
  assert.match(page.part("preview").innerHTML, /&lt;img src=x&gt;/);
  assert.doesNotMatch(page.part("preview").innerHTML, /<img/);
  program.value = "qc-rente-invalidite";
  program.on.change();
  assert.equal(page.part("lang").value, "fr");
  program.value = "mb-eia";
  program.on.change();
  assert.equal(page.part("letter").hidden, true);
  assert.equal(page.part("status").textContent, UI.noLetter[0]);
  assert.equal(wire({ querySelector: () => null }), null);
});

test("the French page gets a French warning and French controls", () => {
  const page = fakePage();
  wire(page.scope, { lang: "fr" });
  assert.match(page.warning.innerHTML, /Cette lettre n’arrête pas le délai/);
  assert.equal(page.warning.attrs.lang, "fr");
  assert.match(page.tool.innerHTML, /Choisissez un programme/);
  assert.match(page.tool.innerHTML, /<option value="decision">Documents d’une décision<\/option>/);
  assert.match(toolHtml(), /<option value="decision">Papers for one decision<\/option>/);
  assert.match(letterText("dtc", { scope: "decision" }), /the written reasons for the decision/);
  const manitoba = text(resultHtml("mb-eia", "fr"));
  assert.match(manitoba, /Aide à l’emploi et au revenu du Manitoba \(EIA\)/);
  assert.match(manitoba, /Demandez à votre agent d’aide à l’emploi et au revenu \(EIA\) si vous pouvez voir votre dossier\. Le manuel du programme le permet sans formulaire\./);
});

test("French results and topic cards mark English sources only", () => {
  assert.match(resultHtml("mb-eia", "fr"), /Manitoba EIA manual: access to files \(en anglais\)/);
  assert.doesNotMatch(resultHtml("mb-eia", "en"), /\(en anglais\)/);
  assert.doesNotMatch(resultHtml("qc-aide-sociale", "fr"), /\(en anglais\)/);
  const page = fakePage();
  const links = [SRC.mbManual, SRC.qcAccess].map(s => ({ href: s.url, textContent: s.label }));
  page.tool.parentElement = { querySelectorAll: selector => {
    assert.equal(selector, ".topic-sources a");
    return links;
  } };
  wire(page.scope, { lang: "fr" });
  wire(page.scope, { lang: "fr" });
  assert.equal(links[0].textContent, `${SRC.mbManual.label} (en anglais)`);
  assert.equal(links[1].textContent, SRC.qcAccess.label);
  wire(page.scope, { lang: "en" });
  assert.equal(links[0].textContent, SRC.mbManual.label);
});

test("key facts do not drift", () => {
  assert.match(section("on"), /\$5 request fee \(2026\).*45 business days from receipt of a complete request received on or after July 1, 2026.*30 business days/);
  assert.match(section("bc"), /30 business days/);
  assert.match(section("mb"), /45 days.*60 days.*120 days/);
  assert.match(section("nb"), /40 business days/);
  assert.match(section("ns"), /up to 60 days.*within 60 days of receiving the decision/);
  assert.match(section("nl"), /20 business days.*15 business days/);
  assert.match(section("ab"), /60 business days/);
  assert.match(section("qc"), /20 jours.*10 jours.*30 jours/);
  assert.match(letterText("dtc"), /555 MacKenzie Avenue, 5th Floor\nOttawa ON K1A 0L5/);
  assert.match(letterText("cdb-adult"), /140 Promenade du Portage\nGatineau QC K1A 0J9/);
  assert.match(letterText("odsp"), /621 Main Street West.*\nNorth Bay, Ontario P1B 2V6[\s\S]*cheque for \$5\.00/);
  assert.match(letterText("aish"), /10405 Jasper Avenue\nEdmonton AB T5J 4R7/);
  assert.match(letterText("qc-aide-sociale"), /425, rue Jacques-Parizeau, 4e étage\nQuébec \(Québec\) G1R 4Z1/);
  assert.equal(byId("bc-disability-assistance-pwd").to[1], "PO Box 9569, Stn Prov Govt");
});

test("records-request notices give the correct starting points and exceptions", () => {
  assert.match(section("ab"), /within 60 business days of being told about the decision, act or failure to act.*up to 30 additional days/);
  assert.match(section("bc"), /30 days of being told the decision.*30 business days from the date the body responded.*can allow more time.*did not answer by its deadline, the law does not apply the 30-day review limit/);
  assert.match(section("sk"), /Photocopies can cost \$0\.25 a page.*After two hours of search and preparation, each half hour or part of one costs \$15.*actual amount spent.*estimate if the fee is over \$100.*do not pay fees for a record they refuse to share/);
  assert.match(section("sk"), /30 days after the office receives your form.*it can add 30 days.*one year after receiving the ministry’s answer.*starts when its response deadline passed, including any extension/);
  assert.match(section("mb"), /45 days from receipt of a formal request.*add up to 30 days in some cases, or longer if the Ombudsman agrees/);
  assert.match(section("on"), /financial hardship or if the information would benefit public health or safety/);
  assert.match(section("on"), /30 business days from when the institution gives notice.*before July 1, 2026, the limit is 30 calendar days/);
  assert.match(text(resultHtml("odsp", "en")), /Before that date, the limit was 30 calendar days\. The office can extend the deadline/);
  assert.match(text(resultHtml("odsp", "fr")), /45 jours ouvrables.*demande complète.*1er juillet 2026.*30 jours civils.*peut prolonger le délai/);
  assert.match(section("qc"), /30 jours à compter du refus ou de la fin du délai de réponse.*plus de temps si vous avez un motif raisonnable/);
  assert.match(section("ns"), /60 days from when the answer was due.*may allow more time to ask for a review.*There is no charge/);
});
