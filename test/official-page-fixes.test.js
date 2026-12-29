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
