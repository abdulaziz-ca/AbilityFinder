"use strict";
/* Runs the real evaluator (public/app.js + public/data.js) on the profiles that used
   to get a wrong result. "ready" needs every defining fact to be asked and answered;
   "no" needs the record's own text to rule the person out. */
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const { loadEngine } = require("../research/2026-10-site-audit/tools/load-engine");
const { programStatus } = require("../public/programStatus");
const { groupOf, classifyResults } = require("../public/resultsGroups");
const i18n = require("../public/i18n.js");

const ROOT = path.join(__dirname, "..");
const E = loadEngine(ROOT);
const [STATUS, DATES] = vm.runInNewContext(`${fs.readFileSync(path.join(ROOT, "public/data.js"), "utf8")}\n;[BENEFIT_STATUS, BENEFIT_DATES]`);
const byId = (id) => E.BENEFITS.find((b) => b.id === id);
const CHILD = ["under6", "6to11", "12to15", "16to17"];
const AGES = [...CHILD, "18", "19to59", "60to64", "65plus"];

/* Only the named answers are given; everything else is exactly as unanswered. */
const profile = (o) => ({
  forWho: CHILD.includes(o.ageBand) ? "child" : "self", disabilities: [], ageBand: null,
  ageGroup: CHILD.includes(o.ageBand) ? "child" : o.ageBand === "65plus" ? "senior" : "adult",
  disabilityVerified: null, autismDiagnosis: null, onsetBefore18: null, canWalkFar: null, functionalNeeds: [],
  province: null, msp: null, bcAssistance: null, circumstances: [], citizenPR: null, dtc: null, receives: [],
  situation: [], income: null, city: null, postal: null, ...o,
});
function run(id, answers) {
  const model = profile(answers);
  E.setAnswers(model);
  try { return E.evaluate(byId(id), {}); } finally { E.setAnswers(null); }
}
const needs = (r) => r.needs.map((n) => n.text).join(" ");
const status = (id, day) => programStatus(id, day, STATUS[id], DATES[id]);

test("the two Allowances point ages 60 to 64 to checks, not matches", () => {
  for (const [id, partnerGate] of [
    ["oas-allowance", "oasAllowancePartner"],
    ["oas-allowance-survivor", "oasAllowanceSurvivorPartner"],
  ]) {
    for (const ageBand of [...AGES, null]) {
      const result = run(id, { province: "AB", ageBand, income: "low", citizenPR: "yes" });
      assert.equal(result.status, ageBand === "60to64" || ageBand === null ? "almost" : "no", `${id}: ${ageBand}`);
      if (ageBand === "60to64") {
        assert.deepEqual(Array.from(result.needs, n => n.key), [partnerGate, "oasGisIncomeResidence"]);
      }
    }
  }
  assert.equal(run("oas-gis", { ageBand: "60to64" }).status, "no");
  assert.equal(run("oas-gis", { ageBand: "65plus" }).status, "almost");
});

test("1: the preschool autism service needs autism, and a child who has not started grade primary", () => {
  const base = { province: "NS", ageBand: "under6" };
  const other = run("ns-preschool-autism", { ...base, disabilities: ["physical"] });
  assert.equal(other.status, "almost");
  assert.match(needs(other), /concerns about your child's development, talk to your care provider/);
  assert.equal(run("ns-preschool-autism", { ...base, disabilities: ["autism"] }).needs.map((n) => n.key).join(), "nsBeforeGradePrimary");
});

test("2: middle income is a limit to check wherever the limit rises with family size or is unknown", () => {
  const cases = [["toronto-welcome-policy", "ON", "Toronto"], ["toronto-fair-pass", "ON", "Toronto"], ["grt-affordable-transit", "ON", "Kitchener"],
    ["mississauga-activeassist", "ON", "Mississauga"], ["brampton-activeassist", "ON", "Brampton"], ["ottawa-equipass", "ON", "Ottawa"],
    ["ottawa-hand-in-hand", "ON", "Ottawa"], ["windsor-affordable-pass", "ON", "Windsor"], ["windsor-recreation-assistance", "ON", "Windsor"],
    ["victoria-life", "BC", "Victoria"], ["saanich-life", "BC", "Saanich"], ["calgary-fair-entry", "AB", "Calgary"],
    ["leduc-subsidies", "AB", "Leduc"], ["cochrane-connect-card", "AB", "Cochrane"], ["canmore-affordable-services", "AB", "Canmore"],
    ["okotoks-fee-assistance", "AB", "Okotoks"], ["sprucegrove-low-income-transit", "AB", "Spruce Grove"], ["lloydminster-recreation-access", "AB", "Lloydminster"]];
  const otherRoute = ["toronto-welcome-policy", "mississauga-activeassist", "saanich-life"];
  for (const [id, province, city] of cases) {
    const at = (income) => run(id, { province, city, ageBand: "19to59", income });
    assert.equal(at("moderate").status, "almost", id);
    assert.match(needs(at("moderate")), /Some limits are higher for bigger families|may rise with family size/, id);
    // These pages list another way in, or a limit above the "Higher income" line.
    assert.equal(at("high").status, otherRoute.includes(id) ? "almost" : "no", `${id}: higher income`);
  }
  assert.equal(run("child-health-benefit", { province: "AB", ageBand: "6to11", citizenPR: true, income: "moderate" }).status, "almost");
  // The record's own text ends this credit far below the "Middle income" answer.
  const credit = (income) => run("bc-sales-tax-credit", { province: "BC", ageBand: "19to59", income }).status;
  assert.deepEqual(["low", "moderate", "high", "unsure"].map(credit), ["almost", "no", "no", "almost"]);
  // Every record on the shared gate is listed above, so a new one is a decision, not an accident.
  const users = E.BENEFITS.filter((b) => b.requires.some((key) => ["lowIncome", "lowIncomeOrOtherRoute"].includes(key))).map((b) => b.id).sort();
  assert.deepEqual([...users], [...cases.map(([id]) => id), "child-health-benefit", "bc-monthly-nutritional-supplement"].sort());
});

test("2: middle-income rows sit in the later group; an unsure income keeps its card", () => {
  for (const [income, group] of [["moderate", "g2"], ["high", "g2"], ["unsure", "g1"]]) {
    const answers = profile({ province: "ON", city: "Toronto", ageBand: "19to59", income });
    const entry = { b: byId("toronto-welcome-policy"), r: run("toronto-welcome-policy", answers) };
    assert.equal(groupOf(entry, answers), group, income);
  }
});

test("3 and 4: a program whose main fact is never asked is never ready", () => {
  const cases = [["on-enhanced-respite", "ON", null], ["mb-prenatal-benefit", "MB", null], ["sk-personal-care-home-benefit", "SK", null],
    ["ns-ambulance-fee-waiver", "NS", null], ["nl-child-care-subsidy", "NL", null], ["ns-student-loan-forgiveness-disabilities", "NS", null],
    ["nb-rrap", "NB", null], ["sarnia-cnib-pass", "ON", "Sarnia"]];
  for (const [id, province, city] of cases) {
    const seen = AGES.map((ageBand) => run(id, { province, city, ageBand, income: "low", disabilityVerified: "yes", disabilities: ["physical", "vision"] }).status);
    assert.ok(!seen.includes("ready"), id);
    assert.ok(seen.includes("almost"), id);
  }
});

test("5: the New Brunswick renovation credit waits for paid work", () => {
  const r = run("nb-seniors-home-renovation-credit", { province: "NB", ageBand: "65plus", income: "low" });
  assert.equal(r.status, "almost");
  assert.match(needs(r), /done and paid for/);
});

test("6: other drug coverage is never asked, so drug plans that exclude it are never ready", () => {
  const generic = run("pe-generic-drug", { province: "PE", ageBand: "19to59", income: "low" });
  assert.equal(generic.status, "almost");
  assert.match(needs(generic), /no private drug insurance/);
  const seniors = run("ns-seniors-pharmacare", { province: "NS", ageBand: "65plus" });
  assert.equal(seniors.status, "almost");
  assert.match(needs(seniors), /another program or plan/);
});

test("7: Work-Able is paused with its own words", () => {
  const s = status("bc-work-able-internship", "2026-12-31");
  assert.equal(s.state, "paused");
  assert.match(s.text, /Check back in Spring 2027/);
  assert.equal(status("bc-work-able-internship", "2027-03-01").state, "info");
});

test("8: Nova Scotia deadlines are in the past tense and the button names no date", () => {
  const grant = byId("ns-seniors-care-grant"), rebate = byId("ns-seniors-property-tax-rebate");
  assert.doesNotMatch(grant.applyText, /\d|by/);
  assert.match(grant.summary, /was 31 December 2026/);
  assert.match(grant.eligibility.note, /had to arrive by 4 pm/);
  assert.match(rebate.summary, /was 31 December 2026/);
  for (const id of [grant.id, rebate.id]) assert.equal(status(id, "2027-01-01").state, "paused", id);
});

test("9: ages 16 and 17 are one step away from adult benefits; younger is no", () => {
  const cases = [["odsp", "ON"], ["bc-pwd-designation", "BC"], ["bc-disability-assistance-pwd", "BC"], ["aish", "AB"], ["adap", "AB"]];
  for (const [id, province] of cases) {
    const at = (ageBand) => run(id, { province, ageBand, citizenPR: true, income: "low", functionalNeeds: ["dailyLiving"] });
    assert.equal(at("16to17").status, "almost", id);
    assert.match(needs(at("16to17")), /up to about six months before you turn 18/, id);
    assert.equal(at("12to15").status, "no", id);
    assert.doesNotMatch(needs(at("19to59")), /six months before/, id);
  }
});

test("10 to 12: passed deadlines show a status from the record's own dates", () => {
  for (const id of ["sydney-cbrm-low-income-tax-exemption", "nb-low-income-seniors-benefit", "truro-low-income-tax-exemption",
    "wolfville-low-income-tax-exemption", "yarmouth-low-income-tax-exemption", "antigonish-low-income-tax-exemption",
    "kentville-property-tax-exemption", "torbay-property-tax-reductions"]) {
    assert.equal(status(id, "2027-01-01")?.state, "paused", id);
  }
  assert.equal(status("sydney-cbrm-low-income-tax-exemption", "2026-12-31"), null, "open on its last day");
  const nb = byId("nb-low-income-seniors-benefit");
  assert.match(nb.note, /Applications for 2026 closed on December 31, 2026/);
  assert.match(nb.detail.steps.join(" "), /Apply again each year/);
  assert.match(nb.eligibility.items.join(" "), /For the 2026 benefit, you lived in New Brunswick on December 31, 2025/);
  assert.equal(status("sylvan-lake-you-can-play-too", "2026-12-31").state, "paused");
  // Late requests are still taken, so these are never hidden as closed.
  for (const id of ["oshawa-snow-clearing-assistance", "pickering-snow-clearing-program"]) assert.equal(status(id, "2026-12-31").state, "info", id);
  const kids = (day) => status("saint-john-pro-kids", day)?.state;
  assert.deepEqual(["2026-12-31", "2027-01-02", "2027-02-16"].map(kids), ["paused", "info", "paused"]);
});

test("13: the RDSP family member rule leads with its end, in both places", () => {
  const lead = "Ended December 31, 2026 for family members, unless a new law has passed: ask the bank before you go.";
  assert.equal(byId("rdsp").detail.aboutList.items[0], lead);
  assert.ok(fs.readFileSync(path.join(ROOT, "public/helping.js"), "utf8").includes(`"RDSP", "rdspapply rc4460 budget c43", [\n      "${lead}"`));
});

test("14: 19 to 21 and in school is one step away from children's rehab", () => {
  const at = (situation) => run("on-childrens-rehab", { province: "ON", ageBand: "19to59", disabilityVerified: "yes", situation });
  for (const school of ["student", "secondary"]) {
    assert.equal(at([school]).status, "almost", school);
    assert.match(needs(at([school])), /up to age 21/);
  }
  assert.equal(at(["working"]).status, "no");
});

test("15: 60 to 64 cannot settle the Newfoundland and Labrador age rule", () => {
  const at = (ageBand) => run("nl-seniors-benefit", { province: "NL", ageBand, income: "low" }).status;
  assert.deepEqual(["19to59", "60to64", "65plus"].map(at), ["no", "almost", "ready"]);
});

test("16: the Quebec housing allowance needs a certain age or a family", () => {
  const at = (o) => run("qc-allocation-logement", { province: "QC", income: "low", ...o }).status;
  assert.equal(at({ ageBand: "19to59" }), "almost");
  assert.equal(at({ ageBand: "60to64" }), "ready");
  assert.equal(at({ ageBand: "6to11", forWho: "child" }), "ready");
});

test("17: finished benefit years say no newer amount is posted", () => {
  for (const id of ["sk-low-income-tax-credit", "nl-income-supplement"]) assert.match(byId(id).amount, /The official page has not posted newer amounts\.$/, id);
});

test("18: French says what Verified means", () => {
  for (const key of ["orgs.rules.5", "grants.lede"]) assert.match(i18n.t(key, "fr"), /« Vérifié » indique quand.*octobre 2026/, key);
});

test("19: Lloydminster is a rule to check from elsewhere, for both provinces", () => {
  const id = "lloydminster-recreation-access";
  for (const [province, city] of [["AB", "Calgary"], ["SK", "Regina"]]) {
    const answers = profile({ province, city, ageBand: "19to59", income: "low" });
    const r = run(id, answers);
    assert.equal(r.status, "almost");
    assert.match(needs(r), /does not apply to First Nations, Metis, and\/or Inuit/);
    assert.ok(E.benefitInResultsScope(byId(id), answers), province);
    const groups = classifyResults([{ b: byId(id), r }], answers);
    assert.match(groups.g2[0].situation, /^you live in Lloydminster, or are First Nations, Métis or Inuit$/);
  }
  // Not a suggestion for the rest of the country.
  for (const [province, city] of [["BC", "Vancouver"], ["ON", "Toronto"]]) assert.equal(run(id, { province, city, ageBand: "19to59", income: "low" }).status, "no", province);
  const results = fs.readFileSync(path.join(ROOT, "public/app.js"), "utf8").split("function renderResults()")[1].split("\n}\n")[0];
  assert.match(results, /benefitProvinces\(e\.b\)/);
  assert.doesNotMatch(results, /benefitProvince\(/);
});

test("round 2: renting, owning, work, child care or another benefit is asked about, never assumed", () => {
  const cases = [
    ["ab-sharp", /registered owner of your home/], ["ab-rent-assistance-benefit", /be a tenant/], ["ab-seniors-benefit", /Old Age Security/],
    ["ab-seniors-dental-optical", /approved for Seniors Financial Assistance/], ["ab-seniors-special-needs-assistance", /Seniors Financial Assistance application/],
    ["bc-safer", /must rent/], ["bc-rental-assistance-program", /in rent/],
    ["mb-rent-assist", /pay rent/], ["mb-residential-adaptations", /own the home/], ["mb-child-benefit", /not get EIA/], ["mb-55-plus", /not get EIA/],
    ["nb-childcare-assistance", /work, study or have a referral/], ["nb-healthy-smiles-clear-vision", /Canadian Dental Care Plan/], ["nb-portable-rent-supplement", /listed condition/],
    ["nb-prescription-drug-program", /listed group/], ["nb-public-housing", /housing situation/], ["nb-rent-supplement", /housing situation/],
    ["nl-prenatal-nutrition", /pregnant or have a child under five/], ["nl-rental-housing", /rent and heat/],
    ["ns-child-care-subsidy", /approved child care setting/], ["ns-harp", /your own heat/], ["ns-rent-supplement", /must rent/], ["ns-seniors-care-grant", /title or lease/],
    ["on-gains", /Guaranteed Income Supplement/], ["on-oesp", /electricity customer/], ["on-seniors-dental", /no other dental benefits/],
    ["pe-child-care-subsidy", /need child care/], ["pe-home-energy-low-income", /pay all heating/],
    ["qc-adaptation-vehicule", /ergothérapeute/], ["qc-carte-accompagnement-autocar", /accompagnateur/],
    ["sk-active-families-benefit", /joined an eligible activity/], ["sk-adaptations-for-independence", /own the home/], ["sk-employment-incentive", /\$500 a month from work/],
    ["sk-family-health-benefits", /working family/], ["sk-housing-benefit", /must rent/], ["sk-seniors-income-plan", /Guaranteed Income Supplement/],
    ["halifax-affordable-transit-pass", /Community Services/, "NS", "Halifax"], ["ottawa-equipass", /transportation benefits from Social Services/, "ON", "Ottawa"],
    ["saskatoon-accessible-parking-permit-subsidy", /SaskAbilities/, "SK", "Saskatoon"], ["st-johns-attendant-pass", /support to join/, "NL", "St. John's"],
  ];
  for (const [id, text, prov, city = null] of cases) {
    const province = prov || id.slice(0, 2).toUpperCase();
    const seen = AGES.map((ageBand) => run(id, { province, city, ageBand, income: "low", disabilityVerified: "yes", situation: ["none"] }));
    assert.ok(!seen.some((r) => r.status === "ready"), id);
    assert.ok(seen.some((r) => r.status === "almost" && text.test(needs(r))), id);
  }
});

test("round 2: the B.C. home answer picks the sentence for the two rent programs", () => {
  const at = (id, o) => run(id, { province: "BC", ageBand: "60to64", income: "low", bcAssistance: "none", ...o });
  for (const id of ["bc-safer", "bc-rental-assistance-program"]) {
    for (const home of ["homeowner", "none", "unsure"]) assert.equal(at(id, { circumstances: [home] }).status, "almost", `${id} ${home}`);
    assert.match(needs(at(id, { circumstances: ["homeowner"] })), /pad rental/, id);
    assert.doesNotMatch(needs(at(id, { circumstances: ["none"] })), /pad rental/, id);
  }
  assert.match(needs(at("bc-rental-assistance-program", { bcAssistance: "pwd" })), /must not be on income or disability assistance/);
});

test("round 2: answers we do ask decide the rest", () => {
  const at = (id, province, city, o) => run(id, { province, city, ageBand: "19to59", income: "low", disabilityVerified: "yes", ...o }).status;
  const split = [["brantford-recreation-subsidy", "ON", "Brantford"], ["bridgewater-pro-kids", "NS", "Bridgewater"]];
  for (const [id, province, city] of split) {
    assert.equal(at(id, province, city, { ageBand: "6to11" }), "ready", id);
    assert.equal(at(id, province, city, {}), "almost", id);
  }
  assert.equal(at("st-johns-adult-recreation-subsidy", "NL", "St. John's", {}), "ready");
  assert.equal(at("st-johns-adult-recreation-subsidy", "NL", "St. John's", { ageBand: "6to11" }), "almost");
  assert.equal(at("halton-split", "ON", "Oakville", {}), "ready");
  assert.equal(at("halton-split", "ON", "Halton Hills", {}), "almost");
  for (const [id, province] of [["ns-direct-family-support-children", "NS"], ["nl-special-child-welfare-allowance", "NL"]]) {
    assert.equal(at(id, province, null, { ageBand: "6to11" }), "almost", `${id}: the kind of disability is not enough on its own`);
    assert.equal(at(id, province, null, { ageBand: "6to11", income: "high" }), "almost", id);
  }
  assert.equal(at("bc-bus-pass", "BC", null, { bcAssistance: "pwd" }), "ready");
  const senior = run("bc-bus-pass", { province: "BC", ageBand: "65plus", income: "low", bcAssistance: "none" });
  assert.equal(senior.status, "almost");
  assert.match(needs(senior), /Guaranteed Income Supplement/);
});

test("round 2: 16 and 17 are one step away from the Canada Disability Benefit", () => {
  const at = (ageBand) => run("cdb-adult", { province: "ON", ageBand, citizenPR: true, dtc: "approved", income: "low" });
  assert.equal(at("16to17").status, "almost");
  assert.match(needs(at("16to17")), /start applying up to six months before your 18th birthday/);
  assert.equal(at("12to15").status, "no");
  assert.equal(at("65plus").status, "no");
  assert.doesNotMatch(needs(at("19to59")), /18th birthday/);
  assert.equal(run("cpp-disability", { province: "ON", ageBand: "16to17" }).status, "no", "its own age rule is unchanged");
});

test("last-resort income programs keep their program checks even with a low income", () => {
  const cases = [
    ["qc-aide-sociale", "QC", /revenus.*biens.*santé/],
    ["qc-solidarite-sociale", "QC", /santé.*revenus.*biens/],
    ["ab-income-support", "AB", /basic needs.*income and assets/],
    ["on-ontario-works", "ON", /need for food and housing.*income and assets/],
  ];
  for (const [id, province, text] of cases) for (const income of ["low", "moderate", "high", "unsure"])
    for (const citizenPR of [true, false, "unsure"]) {
      const r = run(id, { province, ageBand: "19to59", income, disabilityVerified: "yes", citizenPR });
      assert.equal(r.status, "almost", id);
      assert.match(needs(r), text, id);
      assert.ok(r.needs.every(n => n.text.length < 120), id);
      if (id === "ab-income-support" && citizenPR === false) assert.match(needs(r), /status rules for refugees and refugee claimants/);
    }
});

/* Every program that says "Matches your answers" when only age, province, city, income
   and documented disability are known. A new name here means a person is told they match
   on very little: read the record, then add it to the fixture only if those answers
   really settle its defining rule. */
test("guard: the list of programs that are ready on a minimal profile is reviewed", () => {
  const ready = E.BENEFITS.filter((b) => {
    const level = E.benefitProvince(b);
    const provinces = level ? [level] : Object.keys(E.CITIES_BY_PROVINCE);
    for (const province of provinces) for (const city of [null, ...(E.CITIES_BY_PROVINCE[province] || [])])
      for (const ageBand of AGES) for (const income of ["low", "moderate", "high"])
        if (run(b.id, { province, city, ageBand, income, disabilityVerified: "yes" }).status === "ready") return true;
    return false;
  }).map((b) => b.id).sort();
  const file = path.join(__dirname, "fixtures", "minimal-profile-ready.json");
  assert.deepEqual([...ready], JSON.parse(fs.readFileSync(file, "utf8")));
});
