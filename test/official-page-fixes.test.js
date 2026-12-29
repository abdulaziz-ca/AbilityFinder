"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const { loadEngine } = require("../research/2026-10-site-audit/tools/load-engine");

const ROOT = path.join(__dirname, "..");
const E = loadEngine(ROOT);
const record = id => E.BENEFITS.find(b => b.id === id);

function textFiles(dir, found = []) {
  for (const entry of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
    const file = `${dir}/${entry.name}`;
    if (entry.isDirectory()) textFiles(file, found);
    else if (/\.(js|html|json|css|xml|txt)$/.test(file)) found.push(file);
  }
  return found;
}
const published = [...textFiles("public"), ...textFiles("src")];
const read = file => fs.readFileSync(path.join(ROOT, file), "utf8");

test("the dead Kelowna page is gone from public/ and src/", () => {
  const dead = "recreation-programs-registration/financial-assistance-recreation";
  assert.deepEqual(published.filter(file => read(file).includes(dead)), []);
});

test("HVMP publishes its limits and the income table by household size", () => {
  const b = record("hvmp");
  assert.doesNotMatch(JSON.stringify([b, E.BENEFIT_VALUES?.hvmp]), /no published maximum/i);
  assert.doesNotMatch(read("public/guides/hvmp.html"), /no published maximum/i);
  assert.match(b.amount, /\$15,000.*\$15,000/);
  assert.equal(JSON.stringify(b.amountTiers.rows), JSON.stringify([["1 adult", "$38,000", "$54,000 or more"],
    ["2 adults", "$54,000", "$65,000 or more"], ["3 adults", "$65,000", "$71,000 or more"], ["4 or more adults", "$71,000", "Above $71,000"]]));
  assert.doesNotMatch(JSON.stringify([b, E.REQS.hvmpIncome.unmet]), /over \$38,000/);
});

test("Kelowna never refuses someone only for not being a citizen or permanent resident", () => {
  const b = record("kelowna-recreation-assistance");
  assert.ok(!b.requires.includes("citizenPR"));
  assert.equal(E.REQS.kelownaStatus.fixed, false);
  E.setAnswers({ forWho: "self", province: "BC", city: "Kelowna", income: "low", citizenPR: false,
    disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", situation: ["none"],
    functionalNeeds: ["dailyLiving"], circumstances: [], receives: [] });
  try {
    const result = E.evaluate(b, {});
    assert.notEqual(result.status, "no");
    assert.ok(result.needs.some(n => n.key === "kelownaStatus"));
  } finally { E.setAnswers(null); }
});

test("Kelowna never refuses someone on assistance who did not answer low income", () => {
  const b = record("kelowna-recreation-assistance");
  assert.ok(!b.requires.includes("lowIncome"));
  assert.equal(E.REQS.kelownaIncome.fixed, false);
  for (const income of ["mid", "high", "unsure", null]) {
    E.setAnswers({ forWho: "self", province: "BC", city: "Kelowna", income, citizenPR: true,
      disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", situation: ["none"],
      functionalNeeds: ["dailyLiving"], circumstances: [], receives: ["bcPwd"] });
    try {
      const result = E.evaluate(b, {});
      assert.notEqual(result.status, "no", String(income));
      assert.ok(result.needs.some(n => n.key === "kelownaIncome"), String(income));
    } finally { E.setAnswers(null); }
  }
});

test("Quebec records with alternatives are not shown as all required", () => {
  for (const id of ["qc-aides-auditives", "qc-aides-visuelles", "qc-protheses-oculaires"]) {
    const { eligibility } = record(id);
    assert.equal(eligibility.mode, "any", id);
    assert.match(eligibility.note, /^Il faut aussi /, id);
    assert.match(read(`public/guides/${id}.html`), /Le programme exige au moins une/, id);
  }
});

test("March of Dimes is only named together with Disability Can", () => {
  const alone = [];
  for (const file of published) {
    const text = read(file).replace(/Disability Can \(formerly March of Dimes Canada\)/g, "");
    if (/March of Dimes/i.test(text)) alone.push(file);
  }
  assert.deepEqual(alone, []);
});

test("a 19-year-old still in school is asked about autism funding, not refused", () => {
  assert.ok(!record("pe-autism-funding").requires.includes("child"));
  for (const ageBand of ["18", "19to59"]) {
    E.setAnswers({ forWho: "child", province: "PE", city: "Charlottetown", ageBand, ageGroup: "adult",
      disabilities: ["autism"], autismDiagnosis: "yes", situation: ["secondary"], functionalNeeds: ["learning"],
      circumstances: [], receives: [] });
    try {
      const result = E.evaluate(record("pe-autism-funding"), {});
      assert.notEqual(result.status, "no", ageBand);
      assert.ok(result.needs.some(n => n.key === "peAutismAge"), ageBand);
    } finally { E.setAnswers(null); }
  }
});

test("PEI dental and social assistance both say automatic enrolment is listed and to apply", () => {
  const lines = [record("pe-social-assistance").detail.aboutList.items, record("pe-dental-care").detail.tips]
    .map(list => list.filter(line => /dental/i.test(line) && /automatic/i.test(line)));
  for (const found of lines) {
    assert.equal(found.length, 1);
    assert.match(found[0], /apply or ask/);
  }
  assert.doesNotMatch(JSON.stringify(record("pe-social-assistance")), /enrols you automatically/);
});

test("the PEI complex needs referral uses the new address", () => {
  assert.equal(record("pe-children-complex-needs").applyUrl,
    "https://services.princeedwardisland.ca/en/service/children-complex-needs-program-referral/");
  assert.deepEqual(published.filter(file => read(file).includes("children-complex-needs-navigator-referral")), []);
});

function match(id, answers) {
  E.setAnswers({ disabilities: [], circumstances: [], receives: [], situation: [], functionalNeeds: [], ...answers });
  try { return E.evaluate(record(id), {}); } finally { E.setAnswers(null); }
}

test("BC nursing leaves respite at eighteen and school cases to assessment", () => {
  for (const ageBand of ["6to11", "18"]) assert.equal(match("bc-nursing-support-services", { province: "BC", ageBand }).status, "almost");
  // A 19-year-old still in high school is asked; other adults are not shown a children's program.
  assert.equal(match("bc-nursing-support-services", { province: "BC", ageBand: "19to59", situation: ["secondary"] }).status, "almost");
  for (const ageBand of ["19to59", "60to64", "65plus"]) assert.equal(match("bc-nursing-support-services", { province: "BC", ageBand }).status, "no");
});

test("Vancouver asks about family size and DTC instead of deciding by band", () => {
  for (const income of ["low", "moderate", "high"]) {
    const result = match("vancouver-leisure-access", { province: "BC", city: "Vancouver", income });
    assert.equal(result.status, "almost");
    assert.match(result.needs[0].text, /family size.*Disability Tax Credit/);
  }
});

test("London or Middlesex County includes unlisted Ontario towns, not Toronto or other provinces", () => {
  const other = "Other / my town isn't listed";
  assert.equal(E.CITIES_BY_PROVINCE.ON.at(-1), other);
  const nearby = ["London", "Woodstock", "Stratford", "Sarnia", "Chatham-Kent", other];
  for (const city of nearby) assert.ok(E.CITIES_BY_PROVINCE.ON.includes(city));
  for (const city of [null, ...E.CITIES_BY_PROVINCE.ON]) {
    if (city && !nearby.includes(city)) {
      assert.equal(match("london-ontario-renovates", { province: "ON", city }).status, "no", city);
      continue;
    }
    const result = match("london-ontario-renovates", { province: "ON", city });
    assert.equal(result.status, "almost");
    assert.equal(result.needs.some(n => n.key === "londonMiddlesex"), city !== "London");
  }
  for (const [province, city] of [["ON", "Toronto"], ["BC", "Other / my town isn't listed"]])
    assert.equal(match("london-ontario-renovates", { province, city }).status, "no");
});

test('the Ontario catch-all never unlocks a city program or changes provincial matches', () => {
  const profile = { province:'ON', city:E.CITIES_BY_PROVINCE.ON.at(-1), disabilities:['physical'], ageBand:'19to59' };
  for (const b of E.BENEFITS.filter(b => E.benefitProvince(b) === 'ON')) {
    const result = match(b.id, profile);
    if (b.level === 'Ontario') assert.equal(result.status, match(b.id, {...profile, city:'London'}).status, b.id);
    else if (b.id !== 'london-ontario-renovates') assert.equal(result.status, 'no', b.id);
  }
});

test("PEI dental requires the card and financial test even with documentation", () => {
  for (const income of ["high", "low"]) {
    const result = match("pe-dental-care", { province: "PE", disabilityVerified: "yes", income });
    assert.equal(result.status, "almost");
    assert.match(result.needs[0].text, /active PEI Health Card.*assistance.*income/);
  }
});

test("PEI diagnosis alone does not establish either autism stream for minors", () => {
  for (const ageBand of ["under6", "16to17"]) {
    const result = match("pe-autism-funding", { province: "PE", disabilities: ["autism"], autismDiagnosis: "yes", ageBand });
    assert.equal(result.status, "almost");
    assert.match(result.needs.find(n => n.key === "peAutismAge").text, /Early Years Autism Service.*school until graduation.*adult help outside school hours/);
  }
});

test("PEI ongoing care and therapies count separately", () => {
  const b = record("pe-children-complex-needs");
  assert.match(b.eligibility.items.join(" "), /two groups.*frequent or ongoing care.*frequent or ongoing medical therapies.*uses or needs/);
  assert.equal(b.detail.tips.filter(t => /uses or needs.*ongoing/.test(t)).length, 2);
});

test("school initiates BC rescue training, clinician refers for care", () => {
  const d = record("bc-nursing-support-services").detail;
  for (const lines of [d.steps, d.documents]) {
    assert.match(lines[0], /rescue training.*school/i);
    assert.match(lines[1], /respite.*doctor or nurse practitioner/);
  }
  assert.match(read("public/data.js"), /"bc-nursing-support-services": .*effort: "Rescue training: school referral/);
});

test("Red Deer recreation routes come before the online tax option", () => {
  const d = record("reddeer-fee-assistance").detail;
  assert.match(d.steps.join(" "), /Alberta Works.*Bridges.*RAB.*refugee claimants.*same-day.*confirmation number.*CRA.*online/);
  assert.match(d.documents.join(" "), /Transit:.*recreation approval.*GIS/);
});

test("London needs ID and assessments for every adult", () => {
  const d = record("london-ontario-renovates").detail;
  assert.match(d.steps.join(" "), /photo ID and a CRA Notice of Assessment for each adult.*tax year/);
  assert.equal(d.documents.filter(t => /(?:photo ID|CRA Notice of Assessment) for each adult in the household/.test(t)).length, 2);
});

test("Québec acrylic dentures require written approval", () => {
  const d = record("qc-services-dentaires").detail;
  for (const list of [d.documents, d.tips]) assert.match(list.join(" "), /acrylique.*autorisation écrite.*centre local d’emploi.*dentiste ou au denturologiste participant/);
});

test("Québec clinic emergencies and permanent teeth are scoped", () => {
  const b = record("qc-services-dentaires");
  assert.match(b.note, /en clinique, urgences seulement/);
  assert.match(b.detail.aboutList.items.join(" "), /traitement de canal sur dent permanente/);
});

test("PEI hearing rebate excludes the couple ceiling and requires hardship for co-pays", () => {
  const b = record("pe-seniors-hearing-aid");
  for (const list of [b.detail.aboutList.items, b.detail.tips]) assert.match(list.join(" "), /couples.*below \$100,000/);
  assert.match(b.eligibility.note, /financial hardship/);
});

test('PEI checks hearing loss and finances in every income band', () => {
  for (const income of ['low','moderate','high']) {
    const r = match('pe-seniors-hearing-aid', { province:'PE', ageBand:'65plus', disabilities:['hearing'], income });
    assert.equal(r.status, 'almost');
    assert.match(r.needs.find(n => n.key === 'peSeniorsHearingAidRoute').text, /audiogram.*50 dB.*coverage.*income.*assets/);
  }
});

test('PEI child funding excludes only bands wholly past school', () => {
  for (const ageBand of ['under6','6to11','12to15','16to17','18','19to59','60to64','65plus']) {
    const r = match('pe-autism-funding', {province:'PE', ageBand, disabilities:['autism'], autismDiagnosis:'yes'});
    // Preschool or school until graduation: the broad adult band still includes students.
    assert.equal(r.status, ['60to64','65plus'].includes(ageBand) ? 'no' : 'almost', ageBand);
  }
});

test('PEI dental distinguishes intermediate coverage from the last band', () => {
  const tips = record('pe-dental-care').detail.tips.join(' ');
  assert.match(tips, /over \$22,014 to \$24,215: 80%.*over \$28,618 to \$30,820: 20%/);
});

test('PEI dental assistance means financial help, not all disability services', () => {
  const b = record('pe-dental-care');
  assert.match(b.eligibility.items[0], /financial assistance from the Department of Social Development and Housing/);
  assert.doesNotMatch(JSON.stringify(b), /AccessAbility Supports|disability assistance/);
});

test('Red Deer transit lists housing and income independently of recreation', () => {
  const d = record('reddeer-fee-assistance').detail;
  for (const list of [d.steps,d.documents]) assert.match(list.join(' '), /current tenant.*Red Deer Housing Authority.*low income cut-off/i);
  assert.doesNotMatch(d.tips.join(' '), /one application/i);
});

test('Québec first admission requires both conditions and limits carnet credit', () => {
  const e = record('qc-revenu-base').eligibility;
  assert.equal(e.mode, 'all');
  assert.match(e.items.join(' '), /^Première admission.*contraintes sévères.*solidarité sociale.*adulte.*66.*72/);
  assert.match(e.note.items.join(' '), /Carnet.*article 48.*perdu.*solidarité sociale.*dentaires et pharmaceutiques/);
});

test("Québec readmission waives the duration once the prior barrier ends", () => {
  const { lead, items } = record("qc-revenu-base").eligibility.note;
  assert.match([lead, ...items].join(" "), /Première admission.*66 mois.*72.*Réadmission.*ne s’applique pas.*pris fin.*contraintes sévères.*ressources.*ce mois-là/);
});

test("calendar downloads say the file must be opened, in English and French", () => {
  const strings = read("public/i18n.js");
  for (const text of ["Open the .ics file to add the date to your calendar", "Ouvrez le fichier .ics pour ajouter la date à votre calendrier"])
    assert.ok(strings.includes(text), text);
  assert.doesNotMatch(read("public/app.js"), /check your downloads/);
});
