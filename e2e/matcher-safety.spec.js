const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

test("the old other answer can be updated from the student grant check", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(model => {
    answers = { ...BLANK(), ...model };
    setState("detail", { detailId: "csg-disability" });
  }, answerModel({ province: "other", city: null, disabilities: ["physical"], canWalkFar: true, situation: ["student"], receives: ["none"] }));
  const check = page.locator('.req-cue[data-req-key="federalStudentGrantArea"]');
  await expect(check).toContainText("Pick your province or territory so we can check this rule.");
  await page.locator("#langBtn").click();
  await expect(check).toContainText("Choisissez votre province ou territoire");
  await check.getByRole("button", { name: "Changer votre lieu de résidence" }).click();
  await expect(page.locator("#wizard-question")).toBeFocused();
  const yukon = page.getByRole("radio", { name: /Yukon/ });
  await yukon.focus();
  await yukon.press("Space");
  await page.locator("#next").click();
  expect(await page.evaluate(() => {
    const grant = BENEFITS.find(b => b.id === "csg-disability");
    return [answers.province, evaluate(grant).needs.some(n => n.key === "federalStudentGrantArea")];
  })).toEqual(["YT", false]);
});

test("#223: directory leads do not exclude overlapping youth bands or financial need at high income", async ({ page }) => {
  await gotoReadyApp(page);
  const cases = [
    ["bear-essentials", { province: "BC", city: "Victoria", ageBand: "19to59", income: "high", functionalNeeds: ["medicalTravel"] }, true],
    ["bear-essentials", { province: "BC", city: "Saanich", ageBand: "18", functionalNeeds: ["equipment"] }, true],
    ["bear-essentials", { province: "BC", city: "Victoria", ageBand: "60to64", functionalNeeds: ["equipment"] }, false],
    ["shine-dreams", { ageBand: "19to59", disabilities: ["physical"] }, true],
    ["shine-dreams", { forWho: "child", ageBand: "6to11", disabilities: ["physical"] }, true],
    ["shine-dreams", { forWho: "child", ageBand: "under6", disabilities: ["physical"] }, false],
    ["shine-dreams", { ageBand: "60to64", disabilities: ["physical"] }, false],
    ["variety-ab", { ageBand: "19to59" }, true],
    ["cknw-kids-fund", { province: "BC", ageBand: "19to59" }, true],
    ["bc-rehab-bursary", { province: "BC", forWho: "child", ageBand: "16to17", disabilities: ["physical"], situation: ["student"] }, true],
    ["kinsmen-bc-equipment", { province: "BC", forWho: "child", ageBand: "18", disabilities: ["physical"], functionalNeeds: ["equipment"] }, true],
  ];
  for (const [id, overrides, expected] of cases) {
    const actual = await page.evaluate(({ id, model }) => {
      const previous = answers;
      answers = model;
      try { return grantMatchesAnswers(GRANTS_DIRECTORY.find(g => g.id === id)); }
      finally { answers = previous; }
    }, { id, model: answerModel(overrides) });
    expect(actual, `${id}: ${JSON.stringify(overrides)}`).toBe(expected);
  }
});

test("#223: directory cards show exact limits, past deadline and advance approval", async ({ page }) => {
  await gotoReadyApp(page);
  await page.evaluate(model => { answers = model; setState("grants"); }, answerModel({ province: "BC", city: "Victoria" }));
  const bear = page.locator('[data-grant-id="bear-essentials"]');
  await expect(bear).toContainText("0–19 (up to their 20th birthday)");
  await expect(bear).toContainText("$15,000");
  await expect(bear).toContainText("received and approved in advance");
  await expect(page.locator('[data-grant-id="bc-rehab-bursary"]')).toContainText("That date has passed");
  await expect(page.locator('[data-grant-id="shine-dreams"]')).toContainText("11–21");
  await page.locator('[data-grants-filter="adults"]').click();
  await expect(bear).toBeVisible();
  await page.locator('[data-grants-filter="children"]').click();
  await expect(bear).toBeVisible();
});

test("batch eight: Fair Pass rejects only clearly excluded adult bands", async ({ page }) => {
  for (const [ageBand, expected] of [["18", "no"], ["19to59", "ready"], ["60to64", "ready"], ["65plus", "no"]]) {
    const results = await evaluateProfile(page, { province: "ON", city: "Toronto", income: "low", ageBand });
    expect(results["toronto-fair-pass"].status, ageBand).toBe(expected);
  }
});

test("batch eight: Hamilton leaves unasked OW and ODSP routes open", async ({ page }) => {
  for (const income of ["low", "moderate", "high"]) {
    const results = await evaluateProfile(page, { province: "ON", city: "Hamilton", income });
    expect(results["hamilton-fare-assist"].status, income).toBe(income === "low" ? "ready" : "almost");
    if (income !== "low") {
      const need = results["hamilton-fare-assist"].needs.find(n => n.text.includes("Hamilton residents who are recipients"));
      expect(need.text).toContain("Ontario Works");
      expect(need.text).toContain("ODSP");
      expect(need.text).toContain("below the Low-Income Measure");
    }
  }
  const toronto = await evaluateProfile(page, { province: "ON", city: "Toronto", income: "high" });
  expect(toronto["hamilton-fare-assist"].status).toBe("no");
  expect(toronto["toronto-fair-pass"].status).toBe("no");
});

test("batch two: HATC unasked routes remain actionable and Richmond PWD receipt remains unconfirmed", async ({ page }) => {
  const hatc = await evaluateProfile(page, { dtc: "no", circumstances: ["none"] });
  expect(hatc["home-accessibility-tax-credit"].status).toBe("almost");
  const pwd = await evaluateProfile(page, { province: "BC", city: "Richmond", income: "high", bcAssistance: "pwd" });
  expect(pwd["richmond-rec-fee-subsidy"].status).toBe("almost");
  const unknown = await evaluateProfile(page, { province: "BC", city: "Richmond", income: "high", bcAssistance: "none" });
  expect(unknown["richmond-rec-fee-subsidy"].status).toBe("almost");
  expect(unknown["richmond-rec-fee-subsidy"].needs.map(n => n.text).join(" ")).toContain("do not receive them");
  const gates = await page.evaluate(() => {
    const keys = ["hatcEligibleDwelling", "hatcQualifyingPerson", "hatcQualifyingRenovationSpend", "richmondFinancialHardship"];
    return keys.map(key => ({ key, fixed: REQS[key].fixed, short: REQS[key].short, who: REQS[key].who }));
  });
  for (const gate of gates) {
    expect(gate.fixed).toBe(false);
    expect(gate.short.length).toBeLessThanOrEqual(80);
    expect(gate.short).not.toMatch(/\d/);
    expect(gate.who).toContain("you");
  }
});

test("batch two: HATC known answers satisfy only their listed checks", async ({ page }) => {
  await gotoReadyApp(page);
  const cases = [
    { dtc: "no", ageBand: "19to59", circumstances: ["none"], income: "high", bcAssistance: "none", expected: [false, false, false, false] },
    { dtc: "yes", ageBand: "19to59", circumstances: ["homeowner"], income: "low", bcAssistance: "none", expected: [true, true, false, true] },
    { dtc: "no", ageBand: "65plus", circumstances: ["none"], income: "high", bcAssistance: "pwd", expected: [false, true, false, false] },
    { dtc: "unsure", ageBand: "19to59", circumstances: ["unsure"], income: "unsure", bcAssistance: "other", expected: [false, false, false, false] },
  ];
  for (const { expected, ...overrides } of cases) {
    const result = await page.evaluate(model => {
      const previous = answers;
      answers = model;
      try {
        return [REQS.hatcEligibleDwelling.met(), REQS.hatcQualifyingPerson.met(), REQS.hatcQualifyingRenovationSpend.met(), REQS.richmondFinancialHardship.met()];
      } finally {
        answers = previous;
      }
    }, answerModel(overrides));
    expect(result).toEqual(expected);
  }
});

test('Ontario town choices preserve county checks and survive restore', async ({page}) => {
  await gotoReadyApp(page);
  await page.evaluate(model => {
    answers = { ...BLANK(), ...model };
    setState('wizard', { stepIndex: visibleSteps().findIndex(s => s.id === 'city') });
  }, answerModel({province:'ON', city:null, disabilities:['physical']}));
  const other = "Other / my town isn't listed";
  await expect(page.locator('#selInput option').last()).toHaveText(other);
  for (const city of ['London','Toronto','Woodstock','Stratford','Sarnia','Chatham-Kent',other]) {
    await page.selectOption('#selInput', city);
    await page.click('#next');
    const result = await page.evaluate(() => {
      const check = id => evaluate(BENEFITS.find(b => b.id === id), {});
      const london = check('london-ontario-renovates');
      return { restored: restoreSnapshot(persistentState()).answers.city, london: london.status,
        ask: london.needs.some(n => n.key === 'londonMiddlesex'), note: localCoverageNote(),
        ottawa: check('ottawa-equipass').status, provincial: check('on-ontario-works').status };
    });
    expect(result.restored).toBe(city);
    expect(result.london).toBe(city === 'Toronto' ? 'no' : 'almost');
    if (city !== 'Toronto') expect(result.ask).toBe(city !== 'London');
    if (city === other) {
      expect(result.note).toBe('');
      expect(result.ottawa).toBe('no');
      expect(result.provincial).not.toBe('no');
    } else await page.evaluate(() => setState('wizard', { stepIndex: visibleSteps().findIndex(s => s.id === 'city') }));
  }
});

function answerModel(overrides = {}) {
  return {
    forWho: "self",
    disabilities: [],
    ageBand: "19to59",
    ageGroup: "adult",
    disabilityVerified: "yes",
    autismDiagnosis: null,
    onsetBefore18: null,
    canWalkFar: null,
    functionalNeeds: ["none"],
    province: "AB",
    msp: null,
    bcAssistance: null,
    circumstances: ["none"],
    citizenPR: true,
    dtc: "yes",
    situation: ["none"],
    income: "low",
    city: "Edmonton",
    postal: null,
    ...overrides,
  };
}

async function gotoReadyApp(page) {
  await page.goto("/");
  // app.js is a classic script; wait until it has actually executed before
  // touching its globals, so a slow or restarting dev server surfaces as a
  // clear wait rather than a confusing ReferenceError.
  await page.waitForFunction(() => history.state !== null && typeof window.evaluateAnswers === "function");
  // The engine probes below need every province, not only the federal set loaded at boot.
  await page.evaluate(() => Promise.all([ensurePacks(COVERED_PROVINCES), ensureRouteFile("grants-data.js")]));
}

async function evaluateProfile(page, overrides = {}) {
  await gotoReadyApp(page);
  return page.evaluate((model) => {
    const evaluated = evaluateAnswers(model);
    return Object.fromEntries(
      evaluated.map(({ b, r }) => [
        b.id,
        {
          status: r.status,
          needs: r.needs.map((need) => ({
            text: need.text,
            actionUrl: need.action?.url || null,
          })),
          reasons: r.reasons,
        },
      ]),
    );
  }, answerModel(overrides));
}

test("unasked DTC and CPP criteria never become ready", async ({ page }) => {
  const results = await evaluateProfile(page, {
    situation: ["unableToWork"],
  });

  expect(results.dtc.status).toBe("almost");
  expect(results.dtc.needs).toHaveLength(2);
  expect(results["cpp-disability"].status).toBe("almost");
  expect(results["cpp-disability"].needs.map((need) => need.text).join(" ")).toMatch(
    /Statement of Contributions/i,
  );
});

test("Alberta core programs stay conditional until defining gates are confirmed", async ({ page }) => {
  const adult = await evaluateProfile(page, {
    disabilities: ["physical"],
    canWalkFar: false,
  });
  expect(adult["adult-health-benefit"].status).toBe("almost");
  expect(adult["parking-placard"].status).toBe("almost");

  const child = await evaluateProfile(page, {
    forWho: "child",
    ageBand: "6to11",
    ageGroup: "child",
    disabilities: ["physical"],
    canWalkFar: false,
  });
  expect(child.fscd.status).toBe("almost");

  const olderAdult = await evaluateProfile(page, {
    ageBand: "65plus",
    ageGroup: "senior",
    disabilities: ["intellectual"],
    onsetBefore18: true,
  });
  expect(olderAdult.pdd.status).toBe("almost");
  expect(olderAdult.pdd.reasons).not.toContain("This is for people aged 18–64.");
});

test("municipal recipient routes and placard vision criteria are not inferred", async ({ page }) => {
  const edmonton = await evaluateProfile(page, {
    dtc: "yes",
    situation: ["unableToWork"],
    city: "Edmonton",
  });
  expect(edmonton["edmonton-fare-assistance"].status).toBe("almost");

  const grandePrairie = await evaluateProfile(page, { city: "Grande Prairie" });
  expect(grandePrairie["grandeprairie-aish-pass"].status).toBe("almost");

  const stAlbert = await evaluateProfile(page, { city: "St. Albert" });
  expect(stAlbert["stalbert-subsidy"].status).toBe("almost");

  const vision = await evaluateProfile(page, {
    disabilities: ["vision"],
    city: "Calgary",
  });
  expect(vision["parking-placard"].status).toBe("almost");

  const noMobilityRoute = await evaluateProfile(page, {
    disabilities: ["mental"],
    city: "Calgary",
  });
  expect(noMobilityRoute["parking-placard"].status).toBe("no");
});

test("shared disability documentation no longer sends Alberta users to StudentAid BC", async ({ page }) => {
  const results = await evaluateProfile(page, {
    disabilityVerified: "no",
    situation: ["student"],
    city: "Calgary",
  });
  const albertaIds = ["adap", "dres", "ab-grant-disability"];
  const actionUrls = albertaIds.flatMap((id) =>
    (results[id]?.needs || []).map((need) => need.actionUrl).filter(Boolean),
  );

  expect(actionUrls).not.toContain(
    "https://studentaidbc.ca/apply/how-to-apply-disability-funding",
  );
});

test("Deaf Students grant keeps representative matcher statuses", async ({ page }) => {
  const ready = await evaluateProfile(page, {
    province: "BC",
    city: "Vancouver",
    situation: ["student"],
    disabilities: ["hearing"],
    disabilityVerified: "yes",
  });
  expect(ready["bc-access-grant-deaf-students"].status).toBe("ready");

  const needsVerification = await evaluateProfile(page, {
    province: "BC",
    city: "Vancouver",
    situation: ["student"],
    disabilities: ["hearing"],
    disabilityVerified: "no",
  });
  expect(needsVerification["bc-access-grant-deaf-students"].status).toBe("almost");

  const wrongDisability = await evaluateProfile(page, {
    province: "BC",
    city: "Vancouver",
    situation: ["student"],
    disabilities: ["physical"],
    disabilityVerified: "yes",
  });
  expect(wrongDisability["bc-access-grant-deaf-students"].status).toBe("no");
});

const achbUrl = "https://www.alberta.ca/alberta-child-health-benefit";
const achbDeclarationUrl = "https://cfr.forms.gov.ab.ca/Form/AEHB3654";

async function childHealthResult(page, overrides = {}) {
  const results = await evaluateProfile(page, {
    forWho: "child",
    ageBand: "6to11",
    ageGroup: "child",
    province: "AB",
    citizenPR: true,
    income: "low",
    situation: ["none"],
    ...overrides,
  });
  return results["child-health-benefit"];
}

test("Alberta Child Health Benefit keeps a child under 18 conditional, never ready", async ({ page }) => {
  const benefit = await childHealthResult(page);

  expect(benefit.status).toBe("almost");
  expect(benefit.status).not.toBe("ready");
  expect(benefit.needs).toHaveLength(2);
  expect(benefit.needs.map((need) => need.text).join(" ")).toMatch(/every family member/i);
  expect(benefit.needs.map((need) => need.text).join(" ")).toMatch(/Income Support.*AISH.*Child and Youth Support Program.*Non-Insured Health Benefits/i);

  const ineligibleStatus = await childHealthResult(page, { citizenPR: false });
  expect(ineligibleStatus.status).toBe("no");
  expect(ineligibleStatus.reasons).toContain("You must be a Canadian citizen or permanent resident.");
});

test("Alberta Child Health Benefit keeps an 18-year-old in high school conditional", async ({ page }) => {
  const benefit = await childHealthResult(page, {
    forWho: "self",
    ageBand: "18",
    ageGroup: "adult",
    situation: ["secondary"],
  });

  expect(benefit.status).toBe("almost");
  expect(benefit.status).not.toBe("ready");
  expect(benefit.needs.map((need) => need.text).join(" ")).toMatch(/lives at home.*grade 12.*AEHB3654/i);
  expect(benefit.needs.find((need) => /AEHB3654/.test(need.text))?.actionUrl).toBe(achbDeclarationUrl);
});

test("19to59 high school is only a conditional proxy for a possible 19-year-old", async ({ page }) => {
  const benefit = await childHealthResult(page, {
    forWho: "self",
    ageBand: "19to59",
    ageGroup: "adult",
    situation: ["secondary"],
  });

  expect(benefit.status).toBe("almost");
  expect(benefit.status).not.toBe("ready");
  expect(benefit.needs.map((need) => need.text).join(" ")).toMatch(/exactly 19.*selected age band also includes older adults.*lives at home.*grade 12.*AEHB3654/i);
});

test("19to59 without high school and clearly older bands route Child Health Benefit to no", async ({ page }) => {
  const broadAdult = await childHealthResult(page, {
    forWho: "self",
    ageBand: "19to59",
    ageGroup: "adult",
    situation: ["student"],
  });
  expect(broadAdult.status).toBe("no");

  for (const ageBand of ["60to64", "65plus"]) {
    const older = await childHealthResult(page, {
      forWho: "self",
      ageBand,
      ageGroup: ageBand === "65plus" ? "senior" : "adult",
      situation: ["secondary"],
    });
    expect(older.status).toBe("no");
  }
});

test("19to59 offers a clearly limited high-school choice", async ({ page }) => {
  await gotoReadyApp(page);
  const options = await page.evaluate(() => {
    const originalBand = answers.ageBand;
    answers.ageBand = "19to59";
    const situationStep = STEPS.find((step) => step.id === "situation");
    const values = situationStep.options().map((option) => ({ value: option.value, label: option.label }));
    answers.ageBand = originalBand;
    return values;
  });

  expect(options).toContainEqual({
    value: "secondary",
    label: "Age 19 and still attending high school through grade 12",
  });
});

test("supplied excluded government coverage cannot be inferred by the production matcher", async ({ page }) => {
  // This synthetic field deliberately is not part of the production questionnaire.
  // Supplying a known Income Support case documents the limitation: the matcher
  // cannot consume it as an exclusion or infer that coverage has been cleared.
  const benefit = await childHealthResult(page, {
    governmentHealthCoverage: ["Income Support"],
  });
  const coverageNeed = benefit.needs.find((need) => /Income Support/.test(need.text));

  expect(benefit.status).toBe("almost");
  expect(benefit.status).not.toBe("ready");
  expect(coverageNeed).toBeTruthy();
  expect(coverageNeed.text).toMatch(/not receiving government health-benefit coverage.*Income Support.*AISH.*Child and Youth Support Program.*Non-Insured Health Benefits/i);
  expect(coverageNeed.text).toMatch(/Private or other health plans are not exclusions.*use them first.*remaining eligible costs/i);
  expect(coverageNeed.text).toMatch(/Canadian Dental Care Plan first.*remaining eligible dental costs/i);
  expect(coverageNeed.actionUrl).toBe(achbUrl);
});

test("Child Health Benefit exposes the official source and AEHB3654 links", async ({ page }) => {
  await gotoReadyApp(page);
  const record = await page.evaluate(() => {
    const benefit = BENEFITS.find((item) => item.id === "child-health-benefit");
    return {
      applyUrl: benefit.applyUrl,
      source: benefit.source,
      declarationUrl: benefit.declarationUrl,
      declarationText: benefit.declarationText,
      html: renderGuideBody(benefit, { status: "almost", needs: [], reasons: [] }),
    };
  });

  expect(record.applyUrl).toBe(achbUrl);
  expect(record.source).toBe(achbUrl);
  expect(record.declarationUrl).toBe(achbDeclarationUrl);
  expect(record.declarationText).toMatch(/AEHB3654/);
  expect(record.html).toContain(`href="${achbUrl}"`);
  expect(record.html).toContain(`href="${achbDeclarationUrl}"`);
});

const dresUrl = "https://www.alberta.ca/disability-related-employment-supports";

async function expectDresConditional(page, overrides = {}) {
  const results = await evaluateProfile(page, {
    province: "AB",
    ageBand: "19to59",
    disabilityVerified: "yes",
    situation: ["working"],
    ...overrides,
  });
  expect(results.dres.status).toBe("almost");
  expect(results.dres.status).not.toBe("ready");
  return results.dres;
}

test("DRES keeps a documented employed Alberta adult conditional", async ({ page }) => {
  const dres = await expectDresConditional(page);
  expect(dres.needs).toHaveLength(3);
  expect(dres.needs.map((need) => need.actionUrl)).toEqual([
    dresUrl,
    dresUrl,
    dresUrl,
  ]);
});

test("DRES does not hard-reject citizenPR=false and confirms Convention Refugee status", async ({ page }) => {
  const dres = await expectDresConditional(page, { citizenPR: false });
  const statusNeed = dres.needs.find((need) => /Convention Refugee/.test(need.text));
  expect(statusNeed).toBeTruthy();
  expect(statusNeed.text).toMatch(/reside in Alberta/i);
  expect(statusNeed.text).toMatch(/legally entitled to work or train in Canada/i);
  expect(statusNeed.actionUrl).toBe(dresUrl);
  expect(dres.reasons).not.toContain("You must be a Canadian citizen or permanent resident.");
});

test("DRES hard-routes age under 16 to no", async ({ page }) => {
  const results = await evaluateProfile(page, {
    ageBand: "12to15",
    ageGroup: "child",
    disabilityVerified: "yes",
    situation: ["working"],
  });
  expect(results.dres.status).toBe("no");
  expect(results.dres.reasons).toContain("You must be at least 16.");
});

test("DRES warns institution students and ordinary-training-only profiles", async ({ page }) => {
  const dres = await expectDresConditional(page, {
    situation: ["student"],
    attendsPublicInstitution: true,
    trainingOnly: true,
  });
  const warning = dres.needs.map((need) => need.text).join(" ");
  expect(warning).toMatch(/Alberta Education-funded K–12/);
  expect(warning).toMatch(/publicly funded Alberta post-secondary institution/);
  expect(warning).toMatch(/contact the school or institution for disability accommodations/i);
  expect(warning).toMatch(/does not fund employment services, for example job matching, employment or skills training, or wage subsidies/i);
});

test("DRES injected employment and covered-device facts cannot manufacture ready", async ({ page }) => {
  const dres = await expectDresConditional(page, {
    functionalNeeds: ["equipment"],
    dresAlbertaResident: true,
    dresLegalWorkStatus: true,
    dresConventionRefugee: true,
    dresPermanentLongTermBarrier: true,
    dresEmploymentDestined: true,
    dresCoveredAccommodation: "assistive device",
    dresInstitutionExcluded: false,
  });
  expect(dres.needs).toHaveLength(3);
  expect(dres.needs.every((need) => need.actionUrl === dresUrl)).toBe(true);
});

test("DRES copy contains only published examples, exclusions and official actions", async ({ page }) => {
  await gotoReadyApp(page);
  const dres = await page.evaluate(() => {
    const benefit = BENEFITS.find((item) => item.id === "dres");
    return {
      benefit,
      value: BENEFIT_VALUES.dres,
      meta: BENEFIT_META.dres || null,
      extra: BENEFIT_EXTRA.dres || null,
    };
  });
  const copy = JSON.stringify(dres);

  for (const publishedExample of [
    "assistive devices, equipment or technology",
    "ASL interpreting and captioning",
    "academic aide or note taker",
    "communication or hearing devices for work",
    "workplace access or modification",
    "work-related vehicle modifications",
  ]) {
    expect(copy).toContain(publishedExample);
  }
  for (const exclusion of [
    "medical treatments or therapies",
    "daily-living items",
    "job matching",
    "employment and skills training",
    "wage subsidies",
  ]) {
    expect(copy).toContain(exclusion);
  }
  expect(copy).toContain("Alberta Education-funded K–12");
  expect(copy).toContain("publicly funded Alberta post-secondary institution");
  expect(copy).not.toMatch(
    /(?<!not )\b(?:funds?|funding for|pays? for|covers?|provides?|offers?)\b[^.!?]{0,120}\b(?:ordinary training|training supports?|coaching|tutoring|focus\/?organization tools?|exam accommodations?|finish training)\b/i,
  );
  expect(copy).not.toMatch(/one of the easiest|very flexible|diagnosis/i);
  expect(dres.benefit.applyUrl).toBe(dresUrl);
  expect(dres.benefit.source).toBe(dresUrl);
  expect(dres.benefit.detail.phone).toBe(
    "Alberta Supports Contact Centre 780-644-9992 or 1-877-644-9992",
  );
  expect(dres.benefit.requires).toEqual([
    "age16plus",
    "ab",
    "disabilityDoc",
    "dresResidencyAndStatus",
    "dresDisabilityBarrier",
    "dresEmploymentRoute",
  ]);
  // DRES now carries the at-a-glance meta row (owner-requested, ticket #202/#203).
  // The safety intent here is that DRES meta stays controlled, plain, and free of
  // unpublished-value / marketing copy — so assert the exact vetted shape rather
  // than forbidding meta outright. `extra` (denials/appeal/faqs marketing copy)
  // remains deliberately absent.
  expect(dres.meta).toEqual({
    difficulty: 3,
    effort: "Application + disability documentation",
    wait: "varies",
  });
  expect(dres.extra).toBeNull();
});

const abGrantConfirmationNeeds = [
  "Confirm Alberta student-funding eligibility, a full-time course load of at least 60% (or a documented reduced load of at least 40%), and at least $1 of Alberta calculated need.",
  "For this financial-assistance application, confirm an approved Schedule 4 lists current disability-related service or equipment costs with quotes or estimates, and that approved costs remain after federal funding is allocated first.",
];
const abGrantPolicyUrl =
  "https://studentaid.alberta.ca/policy/student-aid-policy-manual/eligibility-for-student-loans-and-grants/alberta-student-grants/";

async function expectAbGrantAlmost(page, overrides = {}) {
  const results = await evaluateProfile(page, {
    situation: ["student"],
    province: "AB",
    disabilityVerified: "yes",
    ...overrides,
  });
  const grant = results["ab-grant-disability"];
  expect(grant.status).toBe("almost");
  expect(grant.status).not.toBe("ready");
  expect(grant.needs.map((need) => need.text)).toEqual(abGrantConfirmationNeeds);
  expect(grant.needs.map((need) => need.actionUrl)).toEqual([
    abGrantPolicyUrl,
    abGrantPolicyUrl,
  ]);
  for (const need of grant.needs) {
    expect(new URL(need.actionUrl).hostname).toBe("studentaid.alberta.ca");
  }
  return grant;
}

test("Alberta disability grant first and repeat applications require current confirmations", async ({ page }) => {
  await expectAbGrantAlmost(page, { abGrantApplication: "first" });
  await expectAbGrantAlmost(page, { abGrantApplication: "repeat" });
});

test("Alberta disability grant never infers requested costs or a federal funding gap", async ({ page }) => {
  await expectAbGrantAlmost(page, {
    abGrantRequestedDisabilityCosts: false,
  });
  await expectAbGrantAlmost(page, {
    abGrantRequestedDisabilityCosts: true,
    abGrantFederalCoverage: "full",
  });
});

test("Alberta disability grant does not manufacture ready from unsupported excess-cost facts", async ({ page }) => {
  await expectAbGrantAlmost(page, {
    abGrantRequestedDisabilityCosts: true,
    abGrantCostsApproved: true,
    abGrantFederalCoverage: "eligible-excess",
    abGrantStudyLoadEligible: true,
    abGrantCalculatedNeed: 1,
  });

  const notStudent = await evaluateProfile(page, {
    province: "AB",
    disabilityVerified: "yes",
    situation: ["none"],
  });
  expect(notStudent["ab-grant-disability"].status).toBe("no");
  expect(notStudent["ab-grant-disability"].reasons).toContain(
    "This is for post-secondary students.",
  );

  const notAlberta = await evaluateProfile(page, {
    province: "ON",
    disabilityVerified: "yes",
    situation: ["student"],
  });
  expect(notAlberta["ab-grant-disability"].status).toBe("no");
  expect(notAlberta["ab-grant-disability"].reasons).toContain(
    "This is an Alberta program.",
  );
});

test("Alberta disability grant copy states current federal-first rules without overclaims", async ({ page }) => {
  await gotoReadyApp(page);
  const copy = await page.evaluate(() => {
    const benefit = BENEFITS.find((entry) => entry.id === "ab-grant-disability");
    return JSON.stringify({
      benefit,
      value: BENEFIT_VALUES[benefit.id],
      meta: BENEFIT_META[benefit.id],
    });
  });

  expect(copy).toMatch(/federal funding is allocated first/i);
  expect(copy).toMatch(/current financial-assistance application|each new financial-assistance application/i);
  expect(copy).toMatch(/quotes or estimates/i);
  expect(copy).toMatch(/verification already on file may sometimes be reusable/i);
  expect(copy).toMatch(/\$3,000 per loan year/i);
  expect(copy).toMatch(/receipts by the end of the study period/i);
  expect(copy).toMatch(/unused or undocumented funding.*returned|unused funding.*must be returned/i);
  expect(copy).not.toMatch(/top-up|stacks on top|automatic(?:ally)? stack/i);
  expect(copy).not.toMatch(/Schedule 4 \(once\)|submit medical documentation once|no extra form/i);
  expect(copy).not.toMatch(/one-time submission|documentation is.*reused in future years/i);
});

test("DTC disability amount is not presented as cash, tax savings, or back-pay estimate", async ({ page }) => {
  await gotoReadyApp(page);
  const dtcModel = await page.evaluate(() => {
    const benefit = BENEFITS.find((entry) => entry.id === "dtc");
    const value = BENEFIT_VALUES.dtc;
    return {
      amount: benefit.amount,
      summary: benefit.summary,
      hasMasterKey: Object.prototype.hasOwnProperty.call(benefit, "masterKey"),
      excludeFromEstimate: value.excludeFromEstimate,
      annualMax: value.annualMax ?? null,
      annualTotal: reportAnnualTotal([{ b: benefit }]),
      moneyBand: renderMoneyBand([], [{ b: benefit, r: evaluate(benefit) }]),
      priorityScore: priorityScore(benefit),
    };
  });

  expect(dtcModel.amount).toMatch(/non-refundable tax credit/i);
  expect(dtcModel.summary).not.toMatch(/master key/i);
  expect(dtcModel.hasMasterKey).toBe(false);
  expect(dtcModel.excludeFromEstimate).toBe(true);
  expect(dtcModel.annualMax).toBeNull();
  expect(dtcModel.annualTotal).toBe(0);
  expect(dtcModel.moneyBand).not.toMatch(/back-pay|retroYears|\$25,000/i);
  expect(dtcModel.priorityScore).toBeLessThan(10);

  await expect(page.locator("body")).not.toContainText("$10,138");
  // The landing catalog explorer lists programs, never amounts or a verdict.
  await expect(page.locator(".v2-explore")).toBeVisible();
  await expect(page.locator(".v2-explore")).not.toContainText("$");
});

test("money band covers empty, ready, mixed, zero-total, and RDSP states", async ({ page }) => {
  await gotoReadyApp(page);
  const model = await page.evaluate(() => {
    const entry = (id) => ({ b: BENEFITS.find((benefit) => benefit.id === id), r: { status: "almost" } });
    const text = (html) => {
      const node = document.createElement("div");
      node.innerHTML = html;
      return node.textContent.replace(/\s+/g, " ").trim();
    };
    const originalLang = LANG;
    LANG = "en";
    try {
      const cwb = entry("cwb-disability");
      const child = entry("child-disability-benefit");
      const dtc = entry("dtc");
      const rdsp = entry("rdsp");
      const mixedReady = [cwb, child];
      return {
        empty: renderMoneyBand([], []),
        mixed: text(renderMoneyBand(mixedReady, [rdsp])),
        mixedAnnualTotal: reportAnnualTotal(mixedReady),
        zeroTotal: text(renderMoneyBand([dtc], [])),
        almostOnly: text(renderMoneyBand([], [cwb])),
        almostRdsp: text(renderMoneyBand([], [rdsp])),
        readyRdsp: text(renderMoneyBand([rdsp], [])),
      };
    } finally {
      LANG = originalLang;
    }
  });

  expect(model.empty).toBe("");
  expect(model.mixedAnnualTotal).toBe(4300);
  expect(model.mixed).toContain("Up to ~$4,300 / year");
  expect(model.mixed).not.toContain("$90,000");
  // The empty "no estimate" band was removed on purpose (results redesign): no figure, no band.
  expect(model.zeroTotal).toBe("");
  expect(model.zeroTotal).not.toMatch(/\$[\d,]+/);
  expect(model.almostOnly).toBe("");
  expect(model.almostOnly).not.toMatch(/\$[\d,]+/);
  expect(model.almostRdsp).toBe("");
  expect(model.almostRdsp).not.toContain("$90,000");
  expect(model.almostRdsp).not.toContain("$4,500");
  expect(model.readyRdsp).toContain("Up to ~$4,500 / year");
  expect(model.readyRdsp).toContain("up to $90,000 lifetime (RDSP)");
});

test("money and all-conditional result copy is complete in English and French", async ({ page }) => {
  await gotoReadyApp(page);
  const copy = await page.evaluate(() => {
    const entry = (id) => ({
      b: BENEFITS.find((benefit) => benefit.id === id),
      r: { status: "almost", needs: [], reasons: [] },
    });
    const text = (html) => {
      const node = document.createElement("div");
      node.innerHTML = html;
      return node.textContent.replace(/\s+/g, " ").trim();
    };
    const originalLang = LANG;
    try {
      LANG = "en";
      const en = {
        one: resultsBlurb(0, 1),
        many: resultsBlurb(0, 2),
        almost: text(renderMoneyBand([], [entry("rdsp")])),
        ready: text(renderMoneyBand([entry("rdsp")], [])),
        group: renderMatchedGroups([], [entry("rdsp")], {}),
      };
      LANG = "fr";
      const fr = {
        one: resultsBlurb(0, 1),
        many: resultsBlurb(0, 2),
        mixed: resultsBlurb(1, 1),
        almost: text(renderMoneyBand([], [entry("rdsp")])),
        ready: text(renderMoneyBand([entry("rdsp")], [])),
        group: renderMatchedGroups([], [entry("rdsp")], {}),
      };
      return { en, fr };
    } finally {
      LANG = originalLang;
    }
  });

  expect(copy.en.one).toBe("We did not ask about every requirement. Each program decides if you qualify.");
  expect(copy.en.one).not.toContain("These 1 programs");
  expect(copy.en.many).toBe("We did not ask about every requirement. Each program decides if you qualify.");
  expect(copy.en.almost).toBe("");
  expect(copy.en.ready).toContain("Up to ~$4,500 / year");
  expect(copy.en.group).toMatch(/group-title almost primary/);
  expect(copy.en.group).toContain("More to check");

  const frenchAcknowledgement = "Nous n’avons pas posé de question sur chaque exigence. Chaque programme décide si vous êtes admissible.";
  expect(copy.fr.one).toBe(frenchAcknowledgement);
  expect(copy.fr.many).toBe(frenchAcknowledgement);
  expect(copy.fr.mixed).toBe(frenchAcknowledgement);
  expect(copy.fr.one + copy.fr.many).not.toMatch(/CIPH|crédit d.impôt/i);
  expect(copy.fr.mixed).not.toMatch(/CIPH|crédit d.impôt/i);
  expect(copy.fr.almost).toBe("");
  expect(copy.fr.ready).toMatch(/Jusqu’à ~4\s500\s\$ \/ an/);
  expect(copy.fr.ready).toMatch(/jusqu’à 90\s000\s\$ à vie \(REEI\)/);
  expect(copy.fr.group).toMatch(/group-title almost primary/);
  expect(copy.fr.group).toContain("D’autres points à vérifier");
});

test("results UX helpers preserve matcher definitions, values, questions, and input ordering", async ({ page }) => {
  await gotoReadyApp(page);
  const preserved = await page.evaluate(() => {
    const snapshot = () => JSON.stringify({
      benefits: BENEFITS.map((benefit) => ({ id: benefit.id, requires: benefit.requires })),
      reqs: Object.entries(REQS).map(([key, req]) => [key, {
        fixed: req.fixed,
        unmet: req.unmet,
        hasTest: typeof req.test === "function",
        action: req.action || null,
      }]),
      values: BENEFIT_VALUES,
      steps: STEPS.map((step) => ({ id: step.id, type: step.type })),
    });
    const before = snapshot();
    const ready = ["cwb-disability", "child-disability-benefit"].map((id) => ({
      b: BENEFITS.find((benefit) => benefit.id === id),
      r: { status: "ready", needs: [], reasons: [] },
    }));
    const almost = ["rdsp", "dtc"].map((id) => ({
      b: BENEFITS.find((benefit) => benefit.id === id),
      r: { status: "almost", needs: [], reasons: [] },
    }));
    const readyOrder = ready.map((entry) => entry.b.id);
    const almostOrder = almost.map((entry) => entry.b.id);
    renderMoneyBand(ready, almost);
    resultsBlurb(ready.length, almost.length);
    renderMatchedGroups(ready, almost, {});
    return {
      unchanged: before === snapshot(),
      readyOrder,
      readyOrderAfter: ready.map((entry) => entry.b.id),
      almostOrder,
      almostOrderAfter: almost.map((entry) => entry.b.id),
    };
  });

  expect(preserved.unchanged).toBe(true);
  expect(preserved.readyOrderAfter).toEqual(preserved.readyOrder);
  expect(preserved.almostOrderAfter).toEqual(preserved.almostOrder);
});

test("DTC practitioner finder exposes the current scoped CRA certification matrix", async ({ page }) => {
  await gotoReadyApp(page);
  const signerModel = await page.evaluate(() => {
    const benefit = BENEFITS.find((entry) => entry.id === "dtc");
    return {
      matrix: DTC_SIGNER_SCOPES,
      html: practitionerFinder(benefit),
    };
  });

  expect(signerModel.matrix).toEqual([
    { name: "Medical doctor", search: "family doctor", scope: "All impairments" },
    { name: "Nurse practitioner", search: "nurse practitioner", scope: "All impairments" },
    { name: "Optometrist", search: "optometrist", scope: "Vision only" },
    { name: "Audiologist", search: "audiologist", scope: "Hearing only" },
    { name: "Occupational therapist", search: "occupational therapist", scope: "Walking, feeding or dressing only" },
    { name: "Physiotherapist", search: "physiotherapist", scope: "Walking only" },
    { name: "Psychologist", search: "psychologist", scope: "Mental functions only" },
    { name: "Speech-language pathologist", search: "speech-language pathologist", scope: "Speaking only" },
  ]);
  expect(signerModel.html).toContain("Who can certify depends on the functional category");
  expect(signerModel.html).toContain("Check the current CRA matrix");
  expect(signerModel.html).not.toContain("whoever you can get in to see soonest");
  expect(signerModel.html).not.toMatch(/podiatrist/i);
});

test("generated DTC guide uses corrected value and prioritization language", async ({ page }) => {
  const response = await page.request.get("/guides/dtc.html");
  expect(response.ok()).toBe(true);
  const guide = await response.text();

  expect(guide).toMatch(/non-refundable tax credit/i);
  expect(guide).not.toMatch(/master key|single most important step|\$10,138|up to \$25,000/i);
  expect(guide).toMatch(/refund depends on the tax situation for each year/i);
});

test("Alberta disability programs never return ready from unasked criteria", async ({ page }) => {
  const results = await evaluateProfile(page, {
    disabilityVerified: "yes",
    situation: ["unableToWork"],
    income: "low",
    functionalNeeds: ["equipment"],
    province: "AB",
    ageBand: "19to59",
    citizenPR: true,
  });

  const aishNeeds = results.aish.needs.map((need) => need.text).join(" ");
  const adapNeeds = results.adap.needs.map((need) => need.text).join(" ");
  const aadlNeeds = results.aadl.needs.map((need) => need.text).join(" ");
  const adultHealthNeeds = results["adult-health-benefit"].needs
    .map((need) => need.text)
    .join(" ");

  for (const id of ["aish", "adap", "aadl", "adult-health-benefit"]) {
    expect(results[id].status).toBe("almost");
  }

  expect(aishNeeds).toMatch(/\$100,000/);
  // DATA-46: Alberta official wording is "a severe disability that permanently
  // prevents employment" — assert the official test, not the earlier phrasing.
  expect(aishNeeds).toMatch(/permanently prevents employment/);
  expect(adapNeeds).toMatch(/significantly impedes/);
  expect(adapNeeds).toMatch(/\$100,000/);
  expect(aadlNeeds).toMatch(/Alberta Health Care Insurance Plan/);
  expect(aadlNeeds).toMatch(/approved vendor/);
  expect(aadlNeeds).toMatch(/Veterans Affairs/);
  expect(adultHealthNeeds).toMatch(/\$16,580/);
  expect(adultHealthNeeds).toMatch(/high ongoing prescription drug needs/);

  expect(results.aadl.needs).toHaveLength(3);
  expect(results.aish.needs).toHaveLength(2);
  expect(results.adap.needs).toHaveLength(2);
  expect(results["adult-health-benefit"].needs).toHaveLength(2);
});

test("no Alberta answer combination reaches ready", async ({ page }) => {
  const targetIds = ["aish", "adap", "aadl", "adult-health-benefit"];
  await gotoReadyApp(page);

  for (const income of ["low", "moderate", "high"]) {
    for (const disabilityVerified of ["yes", "no", "unsure"]) {
      for (const situation of [["unableToWork"], ["working"], ["none"]]) {
        for (const functionalNeeds of [["equipment"], ["dailyLiving"], ["none"], ["unsure"]]) {
          const statuses = await page.evaluate(
            ({ model, ids }) => {
              const evaluated = evaluateAnswers(model);
              return Object.fromEntries(
                evaluated
                  .filter(({ b }) => ids.includes(b.id))
                  .map(({ b, r }) => [b.id, r.status]),
              );
            },
            {
              model: answerModel({
                income,
                disabilityVerified,
                situation,
                functionalNeeds,
                province: "AB",
                ageBand: "19to59",
                citizenPR: true,
              }),
              ids: targetIds,
            },
          );

          for (const id of targetIds) {
            expect(statuses[id]).not.toBe("ready");
          }
        }
      }
    }
  }
});

test("Surrey route confirmation does not infer receipt from PWD designation", async ({ page }) => {
  for (const profile of [
    { province: "BC", city: "Surrey", income: "low", bcAssistance: "none" },
    { province: "BC", city: "Surrey", income: "low", bcAssistance: "pwd" },
    { province: "BC", city: "Surrey", income: "high", bcAssistance: "pwd" },
  ]) {
    const result = await evaluateProfile(page, profile);
    expect(result["surrey-leisure-access"].status).toBe("almost");
    expect(result["surrey-leisure-access"].needs.map(need => need.text).join(" ")).toMatch(/may qualify.*Check which route applies/);
  }
});

test("jurisdiction, age and status produce a clean no-match", async ({ page }) => {
  const albertaIds = ["aish", "adap", "aadl", "adult-health-benefit"];
  const adultProgramIds = ["aish", "adult-health-benefit"];

  const outsideAlberta = await evaluateProfile(page, {
    province: "BC",
    functionalNeeds: ["equipment"],
  });
  for (const id of albertaIds) expect(outsideAlberta[id].status).toBe("no");

  for (const ageBand of ["under6", "6to11", "12to15", "16to17"]) {
    const underage = await evaluateProfile(page, { ageBand });
    // Applications open about six months before 18, so 16 to 17 is one step away.
    expect(underage.adap.status).toBe(ageBand === "16to17" ? "almost" : "no");
  }

  const senior = await evaluateProfile(page, { ageBand: "65plus" });
  expect(senior["adult-health-benefit"].status).toBe("no");
  // AISH uses OAS eligibility, not a fixed upper age limit; never ready.
  expect(senior.aish.status).toBe("almost");
  expect(senior.aish.status).not.toBe("ready");
  // ADAP uses OAS eligibility, not a fixed upper age limit.
  expect(senior.adap.status).toBe("almost");

  const nonCitizen = await evaluateProfile(page, { citizenPR: false });
  for (const id of adultProgramIds) expect(nonCitizen[id].status).toBe("no");
  expect(nonCitizen.adap.status).toBe("no");

  const noEquipmentNeed = await evaluateProfile(page, { functionalNeeds: ["none"] });
  expect(noEquipmentNeed.aadl.status).toBe("no");
});

test("shared predicates are unchanged for other programs", async ({ page }) => {
  await gotoReadyApp(page);
  const sharedPredicateResults = await page.evaluate((model) => {
    const changedIds = new Set(["aish", "adap", "aadl", "adult-health-benefit"]);
    return evaluateAnswers(model)
      .filter(
        ({ b }) =>
          !changedIds.has(b.id) &&
          b.requires.some((requirement) =>
            ["disabilityDoc", "lowIncome"].includes(requirement),
          ),
      )
      .map(({ b, r }) => ({ id: b.id, status: r.status }));
  }, answerModel());

  expect(sharedPredicateResults.length).toBeGreaterThanOrEqual(6);
  // The shared predicates must still DISCRIMINATE - not collapse every
  // consumer to the same verdict - and must still evaluate without throwing.
  expect(
    sharedPredicateResults.every(({ status }) => ["ready", "almost", "no"].includes(status)),
  ).toBe(true);
  expect(new Set(sharedPredicateResults.map(({ status }) => status)).size).toBeGreaterThanOrEqual(2);
});

const bcWitnessIds = [
  "bc-pwd-designation",
  "bc-disability-assistance-pwd",
  "bc-cy-disability-benefit",
  "bc-fuel-tax-refund-disabilities",
  "bc-icbc-disability-discount",
  "bc-property-tax-deferment-disabilities",
  "bc-healthy-kids",
  "bc-workbc-employment-services",
  "coquitlam-far",
];

const qualifyingBcAdult = {
  province: "BC",
  city: "Coquitlam",
  ageBand: "19to59",
  citizenPR: true,
  msp: "yes",
  bcAssistance: "pwd",
  income: "low",
  functionalNeeds: ["dailyLiving", "equipment", "transitBarrier"],
  circumstances: ["vehicleOwner", "homeowner"],
  disabilities: ["physical"],
};

const qualifyingBcChild = {
  ...qualifyingBcAdult,
  forWho: "child",
  ageBand: "6to11",
  ageGroup: "child",
  functionalNeeds: ["childHighNeeds"],
  bcAssistance: "none",
  msp: "yes",
};

test("Waterloo sole-source assistance is not rejected by the generic income answer", async ({ page }) => {
  const results = await evaluateProfile(page, {
    province: "ON", city: "Kitchener", ageBand: "19to59",
    income: "high", circumstances: ["homeowner"],
  });
  const b = results["waterloo-ontario-renovates"];
  expect(b.status).toBe("almost");
  expect(b.needs.map((need) => need.text).join(" ")).toMatch(/sole source of income/);
});

test("BC programs never return ready from unasked criteria", async ({ page }) => {
  const adult = await evaluateProfile(page, qualifyingBcAdult);
  for (const id of [
    "bc-pwd-designation",
    "bc-disability-assistance-pwd",
    "bc-fuel-tax-refund-disabilities",
    "bc-icbc-disability-discount",
    "bc-property-tax-deferment-disabilities",
    "bc-workbc-employment-services",
    "coquitlam-far",
  ]) {
    expect(adult[id].status).toBe("almost");
  }

  const child = await evaluateProfile(page, qualifyingBcChild);
  expect(child["bc-cy-disability-benefit"].status).toBe("almost");
  expect(child["bc-healthy-kids"].status).toBe("almost");
});

test("BC needs carry the official wording", async ({ page }) => {
  const adult = await evaluateProfile(page, qualifyingBcAdult);
  const child = await evaluateProfile(page, qualifyingBcChild);
  const needsText = (results, id) =>
    results[id].needs.map((need) => need.text).join(" ");

  expect(needsText(adult, "bc-disability-assistance-pwd")).toMatch(/\$100,000/);
  expect(needsText(adult, "bc-disability-assistance-pwd")).toMatch(/\$200,000/);
  expect(needsText(adult, "bc-pwd-designation")).toMatch(/prescribed-class/i);
  expect(needsText(adult, "bc-pwd-designation")).toMatch(/not automatically lost/i);
  expect(needsText(adult, "bc-pwd-designation")).toMatch(/at least two years/);
  expect(needsText(adult, "bc-disability-assistance-pwd")).toMatch(/at least two years/);
  expect(needsText(child, "bc-cy-disability-benefit")).toMatch(/April 1, 2027/);
  expect(needsText(child, "bc-cy-disability-benefit")).toMatch(/Support is available now/);
  expect(needsText(adult, "bc-fuel-tax-refund-disabilities")).toMatch(/BCANDS/);
  expect(needsText(adult, "bc-fuel-tax-refund-disabilities")).toMatch(/CNIB/);
  expect(needsText(adult, "bc-icbc-disability-discount")).toMatch(/registration is confirmed/);
  expect(needsText(adult, "bc-property-tax-deferment-disabilities")).toMatch(/25% equity/);
  expect(needsText(adult, "bc-property-tax-deferment-disabilities")).toMatch(/at least one year/);
  expect(needsText(child, "bc-healthy-kids")).toMatch(/\$42,000/);
  expect(needsText(adult, "bc-workbc-employment-services")).toMatch(/unemployed or underemployed/);
  expect(needsText(adult, "coquitlam-far")).toMatch(/refugees/);
  expect(needsText(adult, "coquitlam-far")).toMatch(/study or work permit/);
});

test("no BC answer combination reaches ready", async ({ page }) => {
  const models = [];
  for (const income of ["low", "moderate", "high"]) {
    for (const bcAssistance of ["pwd", "other", "none"]) {
      for (const msp of ["yes", "no"]) {
        for (const functionalNeeds of [
          ["dailyLiving"],
          ["equipment"],
          ["transitBarrier"],
          ["childHighNeeds"],
          ["none"],
        ]) {
          for (const circumstances of [["vehicleOwner", "homeowner"], ["none"]]) {
            for (const ageBand of ["6to11", "19to59", "65plus"]) {
              models.push(
                answerModel({
                  ...qualifyingBcAdult,
                  province: "BC",
                  income,
                  bcAssistance,
                  msp,
                  functionalNeeds,
                  circumstances,
                  ageBand,
                }),
              );
            }
          }
        }
      }
    }
  }

  await gotoReadyApp(page);
  const readyMatches = await page.evaluate(
    ({ profiles, ids }) =>
      profiles.flatMap((model, index) =>
        evaluateAnswers(model)
          .filter(({ b, r }) => ids.includes(b.id) && r.status === "ready")
          .map(({ b }) => ({ id: b.id, index, model })),
      ),
    { profiles: models, ids: bcWitnessIds },
  );

  expect(readyMatches).toEqual([]);
});

test("preserved BC no-match gates still fire", async ({ page }) => {
  const outsideBc = await evaluateProfile(page, {
    ...qualifyingBcAdult,
    province: "AB",
    city: "Edmonton",
  });
  for (const id of bcWitnessIds) expect(outsideBc[id].status).toBe("no");

  const noMsp = await evaluateProfile(page, { ...qualifyingBcChild, msp: "no" });
  expect(noMsp["bc-healthy-kids"].status).toBe("no");

  const receivesPwd = await evaluateProfile(page, {
    ...qualifyingBcChild,
    bcAssistance: "pwd",
  });
  expect(receivesPwd["bc-healthy-kids"].status).toBe("no");

  const noAssistance = await evaluateProfile(page, {
    ...qualifyingBcAdult,
    bcAssistance: "none",
  });
  // bcPwdStatus is fixed:false by design — someone without the designation can
  // still apply for it, so the program stays visible with a confirm step
  // rather than being hidden behind a hard no-match.
  expect(noAssistance["bc-property-tax-deferment-disabilities"].status).toBe("almost");
  expect(
    noAssistance["bc-property-tax-deferment-disabilities"].needs
      .map((need) => need.text)
      .join(" "),
  ).toMatch(/PWD designation or disability assistance/i);

  const noCircumstances = await evaluateProfile(page, {
    ...qualifyingBcAdult,
    circumstances: ["none"],
  });
  expect(noCircumstances["bc-property-tax-deferment-disabilities"].status).toBe("no");
  expect(noCircumstances["bc-fuel-tax-refund-disabilities"].status).toBe("no");

  const adult = await evaluateProfile(page, {
    ...qualifyingBcChild,
    forWho: "self",
    ageBand: "19to59",
    ageGroup: "adult",
  });
  expect(adult["bc-cy-disability-benefit"].status).toBe("no");

  const outsideCoquitlam = await evaluateProfile(page, {
    ...qualifyingBcAdult,
    city: "Kelowna",
  });
  expect(outsideCoquitlam["coquitlam-far"].status).toBe("no");
});

test("under-inclusion regressions are fixed", async ({ page }) => {
  const moderateIncomeFamily = await evaluateProfile(page, {
    ...qualifyingBcChild,
    income: "moderate",
    msp: "yes",
    bcAssistance: "none",
    forWho: "child",
    ageBand: "6to11",
  });
  expect(moderateIncomeFamily["bc-healthy-kids"].status).not.toBe("no");
  expect(moderateIncomeFamily["bc-healthy-kids"].status).toBe("almost");

  const unemployedAdult = await evaluateProfile(page, {
    ...qualifyingBcAdult,
    situation: ["none"],
    income: "low",
  });
  expect(unemployedAdult["bc-workbc-employment-services"].status).not.toBe("no");
  expect(unemployedAdult["bc-workbc-employment-services"].status).toBe("almost");
});

test("the Alberta slice is preserved", async ({ page }) => {
  const results = await evaluateProfile(page, {
    province: "AB",
    city: "Edmonton",
    ageBand: "19to59",
    citizenPR: true,
    disabilityVerified: "yes",
    situation: ["unableToWork"],
    income: "low",
    functionalNeeds: ["equipment"],
  });

  for (const id of ["aish", "adap", "aadl", "adult-health-benefit"]) {
    expect(results[id].status).toBe("almost");
  }
  expect(results.aish.needs).toHaveLength(2);
  expect(results.adap.needs).toHaveLength(2);
  expect(results.aadl.needs).toHaveLength(3);
  expect(results["adult-health-benefit"].needs).toHaveLength(2);
  expect(results.aish.needs.map((need) => need.text).join(" ")).toMatch(/\$100,000/);
});

test("shared predicates still serve their other consumers", async ({ page }) => {
  const changedIds = new Set([
    ...bcWitnessIds,
    "aish",
    "adap",
    "aadl",
    "adult-health-benefit",
  ]);
  await gotoReadyApp(page);
  const sharedPredicateResults = await page.evaluate(
    ({ model, excludedIds }) =>
      evaluateAnswers(model)
        .filter(({ b }) => !excludedIds.includes(b.id))
        .map(({ b, r }) => ({ id: b.id, status: r.status })),
    { model: answerModel(), excludedIds: [...changedIds] },
  );

  expect(sharedPredicateResults.length).toBeGreaterThanOrEqual(6);
  // The shared predicates must still DISCRIMINATE - not collapse every
  // consumer to the same verdict - and must still evaluate without throwing.
  expect(
    sharedPredicateResults.every(({ status }) => ["ready", "almost", "no"].includes(status)),
  ).toBe(true);
  expect(new Set(sharedPredicateResults.map(({ status }) => status)).size).toBeGreaterThanOrEqual(2);
});

test("federal programs never return ready from unasked criteria", async ({ page }) => {
  const adultProfile = {
    province: "AB",
    city: "Edmonton",
    ageBand: "19to59",
    dtc: "yes",
    income: "low",
    situation: ["working"],
    disabilityVerified: "yes",
    functionalNeeds: ["equipment"],
    citizenPR: true,
  };
  const adult = await evaluateProfile(page, adultProfile);
  for (const id of ["cdb-adult", "rdsp", "cwb-disability"]) {
    expect(adult[id].status).toBe("almost");
  }

  const student = await evaluateProfile(page, {
    ...adultProfile,
    situation: ["student"],
  });
  for (const id of ["csg-disability", "csg-dse"]) {
    expect(student[id].status).toBe("almost");
  }

  const child = await evaluateProfile(page, {
    forWho: "child",
    ageBand: "6to11",
    ageGroup: "child",
    dtc: "yes",
    province: "AB",
    city: "Edmonton",
  });
  expect(child["child-disability-benefit"].status).toBe("almost");
});

test("federal needs carry the official wording", async ({ page }) => {
  const adultProfile = {
    province: "AB",
    city: "Edmonton",
    ageBand: "19to59",
    dtc: "yes",
    income: "low",
    situation: ["working"],
    disabilityVerified: "yes",
    functionalNeeds: ["equipment"],
    citizenPR: true,
  };
  const adult = await evaluateProfile(page, adultProfile);
  const student = await evaluateProfile(page, {
    ...adultProfile,
    situation: ["student"],
  });
  const child = await evaluateProfile(page, {
    forWho: "child",
    ageBand: "6to11",
    ageGroup: "child",
    dtc: "yes",
    province: "AB",
    city: "Edmonton",
  });
  const needsText = (results, id) =>
    results[id].needs.map((need) => need.text).join(" ");

  expect(needsText(adult, "cdb-adult")).toMatch(/filed your 2025 federal income tax return/);
  expect(needsText(adult, "cdb-adult")).toMatch(
    /temporary resident who has lived in Canada throughout the previous 18 months/,
  );
  expect(needsText(adult, "cdb-adult")).toMatch(/federal penitentiary/);
  // #216: amount calculation is guide context, not an application check.
  expect(needsText(adult, "cdb-adult")).not.toMatch(/reduce the benefit/);
  const context = await page.evaluate(() => Object.fromEntries(
    BENEFITS.filter(b => ["cdb-adult", "rdsp"].includes(b.id))
      .map(b => [b.id, b.detail.aboutList.items.join(" ")])
  ));
  expect(context["cdb-adult"]).toMatch(/your benefit amount will be \$0/);
  expect(needsText(child, "child-disability-benefit")).toMatch(
    /paid together with the Canada Child Benefit/,
  );
  expect(needsText(child, "child-disability-benefit")).toMatch(/primarily responsible/);
  expect(needsText(adult, "rdsp")).toMatch(/social insurance number/);
  expect(needsText(adult, "rdsp")).toMatch(/turns 59/);
  expect(needsText(adult, "rdsp")).toMatch(/\$200,000/);
  expect(needsText(adult, "rdsp")).not.toMatch(/turns 49/);
  expect(context.rdsp).toMatch(/turns 49/);
  expect(needsText(adult, "cwb-disability")).toMatch(
    /full-time student for more than 13 weeks/,
  );
  expect(needsText(adult, "cwb-disability")).toMatch(/at least 90 days/);
  expect(needsText(adult, "cwb-disability")).toMatch(/diplomat/);
  expect(needsText(student, "csg-disability")).toMatch(/assessed financial need/);
  expect(needsText(student, "csg-disability")).toMatch(/designated school/);
  expect(needsText(student, "csg-disability")).toMatch(
    /Northwest Territories, Nunavut and Quebec/,
  );
  expect(needsText(student, "csg-dse")).toMatch(/rehabilitation caseworker/);
  expect(needsText(student, "csg-dse")).toMatch(/confirming their cost/);
});

test("RDSP keeps contributions and grants as separate deadlines", async ({ page }) => {
  const results = await evaluateProfile(page, {
    province: "AB",
    city: "Edmonton",
    ageBand: "19to59",
    dtc: "yes",
    income: "low",
    situation: ["working"],
    disabilityVerified: "yes",
    functionalNeeds: ["equipment"],
    citizenPR: true,
  });
  const needs = results.rdsp.needs;
  const contributionsIndex = needs.findIndex((need) => /turns 59/.test(need.text));
  const grantsIndex = needs.findIndex((need) => /turns 49/.test(need.text));

  expect(contributionsIndex).toBeGreaterThanOrEqual(0);
  // #216: grant/bond deadline is retained as context, not a plan prerequisite.
  expect(grantsIndex).toBe(-1);
  expect(needs[contributionsIndex].text).toMatch(/\$200,000/);
  expect(needs[contributionsIndex].text).not.toMatch(/grant|bond/i);
  const grantContext = await page.evaluate(() => BENEFITS.find(b => b.id === "rdsp").detail.aboutList.items.join(" "));
  expect(grantContext).toMatch(/Grant.*turns 49/);
  expect(grantContext).toMatch(/A bond can be paid into an RDSP until the year in which the beneficiary turns 49/);
  expect(grantContext).not.toMatch(/\$200,000/);
});

test("no federal answer combination reaches ready", async ({ page }) => {
  const targetIds = [
    "cdb-adult",
    "child-disability-benefit",
    "rdsp",
    "cwb-disability",
    "csg-disability",
    "csg-dse",
  ];
  const models = [];
  for (const dtc of ["yes", "no", "unsure"]) {
    for (const income of ["low", "moderate", "high"]) {
      for (const situation of [["working"], ["student"], ["unableToWork"], ["none"]]) {
        for (const ageBand of ["6to11", "19to59", "60to64", "65plus"]) {
          for (const citizenPR of [true, false]) {
            models.push(
              answerModel({
                dtc,
                income,
                situation,
                ageBand,
                citizenPR,
                province: "AB",
              }),
            );
          }
        }
      }
    }
  }

  await gotoReadyApp(page);
  const readyMatches = await page.evaluate(
    ({ profiles, ids }) =>
      profiles.flatMap((model, index) =>
        evaluateAnswers(model)
          .filter(({ b, r }) => ids.includes(b.id) && r.status === "ready")
          .map(({ b }) => ({ id: b.id, index, model })),
      ),
    { profiles: models, ids: targetIds },
  );

  expect(readyMatches).toEqual([]);
});

test("preserved federal no-match gates still fire", async ({ page }) => {
  const senior = await evaluateProfile(page, { ageBand: "65plus" });
  expect(senior["cdb-adult"].status).toBe("no");

  const adult = await evaluateProfile(page, {
    forWho: "self",
    ageBand: "19to59",
  });
  expect(adult["child-disability-benefit"].status).toBe("no");

  const overContributionAge = await evaluateProfile(page, { ageBand: "60to64" });
  expect(overContributionAge.rdsp.status).toBe("no");

  const notWorking = await evaluateProfile(page, { situation: ["none"] });
  expect(notWorking["cwb-disability"].status).toBe("no");

  const notStudent = await evaluateProfile(page, { situation: ["working"] });
  expect(notStudent["csg-disability"].status).toBe("no");
  expect(notStudent["csg-dse"].status).toBe("no");
});

test("BC students are routed to StudentAid BC, not called ineligible", async ({ page }) => {
  const results = await evaluateProfile(page, {
    province: "BC",
    city: "Vancouver",
    situation: ["student"],
    ageBand: "19to59",
    dtc: "yes",
    disabilityVerified: "yes",
    msp: "yes",
    bcAssistance: "none",
    income: "low",
  });

  for (const id of ["csg-disability", "csg-dse"]) {
    expect(results[id].status).toBe("no");
    const reasons = results[id].reasons.join(" ");
    expect(reasons).toMatch(/StudentAid BC/);
    expect(reasons).not.toMatch(/not eligible|ineligible/i);
  }

  for (const id of [
    "bc-csg-students-disabilities",
    "bc-assistance-program-students-disabilities",
  ]) {
    expect(results[id]).toBeTruthy();
    expect(results[id].status).not.toBe("no");
    expect(["ready", "almost"]).toContain(results[id].status);
  }
});

test("Alberta and BC slices are preserved", async ({ page }) => {
  const alberta = await evaluateProfile(page, {
    province: "AB",
    city: "Edmonton",
    ageBand: "19to59",
    citizenPR: true,
    disabilityVerified: "yes",
    situation: ["unableToWork"],
    income: "low",
    functionalNeeds: ["equipment"],
  });

  expect(alberta.aish.status).toBe("almost");
  expect(alberta.aish.needs).toHaveLength(2);
  expect(alberta.adap.status).toBe("almost");
  expect(alberta.adap.needs).toHaveLength(2);
  expect(alberta.aadl.status).toBe("almost");
  expect(alberta.aadl.needs).toHaveLength(3);
  expect(alberta["adult-health-benefit"].status).toBe("almost");
  expect(alberta["adult-health-benefit"].needs).toHaveLength(2);

  const bc = await evaluateProfile(page, {
    province: "BC",
    city: "Coquitlam",
    ageBand: "19to59",
    msp: "yes",
    bcAssistance: "pwd",
    citizenPR: true,
    income: "low",
    functionalNeeds: ["dailyLiving", "equipment", "transitBarrier"],
    circumstances: ["vehicleOwner", "homeowner"],
  });
  for (const id of [
    "bc-pwd-designation",
    "bc-disability-assistance-pwd",
    "bc-fuel-tax-refund-disabilities",
    "bc-icbc-disability-discount",
    "bc-property-tax-deferment-disabilities",
    "bc-workbc-employment-services",
    "coquitlam-far",
  ]) {
    expect(bc[id].status).toBe("almost");
  }
});

test("ready remains reachable while the Alberta child profile stays conditional", async ({ page }) => {
  const albertaLowIncomeChild = await evaluateProfile(page, {
    forWho: "child",
    province: "AB",
    ageBand: "6to11",
    ageGroup: "child",
    income: "low",
  });
  // Only the 2026-10-17 provincial income-tested benefits, whose rule is the
  // income answer itself, may be ready; everything else stays conditional.
  const abReady = Object.keys(albertaLowIncomeChild).filter((id) => albertaLowIncomeChild[id].status === "ready").sort();
  expect(abReady).toEqual(["ab-blue-cross-non-group", "ab-child-family-benefit"]);
  expect(albertaLowIncomeChild["ab-rent-assistance-benefit"].status).toBe("almost"); // renting is never asked
  expect(albertaLowIncomeChild["child-health-benefit"].status).toBe("almost");
  expect(albertaLowIncomeChild["child-health-benefit"].needs.map((need) => need.text).join(" ")).toMatch(/government health-benefit coverage/i);

  const bcPwdAdult = await evaluateProfile(page, {
    province: "BC",
    city: "Coquitlam",
    msp: "yes",
    bcAssistance: "pwd",
    functionalNeeds: ["dailyLiving", "equipment", "transitBarrier"],
    circumstances: ["vehicleOwner", "homeowner"],
  });
  const bcReady = Object.values(bcPwdAdult).filter((r) => r.status === "ready");
  expect(bcReady.length).toBeGreaterThan(0);
});

test("renovation tax credits stay conditional on the work actually being done, never ready", async ({ page }) => {
  const results = await evaluateProfile(page, {
    forWho: "self",
    ageBand: "19to59",
    ageGroup: "adult",
    province: "BC",
    citizenPR: true,
    dtc: "yes",
    circumstances: ["homeowner"],
    situation: ["none"],
    disabilities: ["physical"],
    disabilityVerified: "yes",
  });

  for (const id of ["home-accessibility-tax-credit", "bc-home-reno-tax-credit", "multigenerational-home-renovation-tax-credit"]) {
    const benefit = results[id];
    expect(benefit, `expected a result for ${id}`).toBeTruthy();
    expect(benefit.status, `${id} must not claim readiness before the work is done`).toBe("almost");
    expect(benefit.status).not.toBe("ready");
    const text = benefit.needs.map((need) => need.text).join(" ");
    if (id === "home-accessibility-tax-credit") {
      expect(text).toMatch(/only once a qualifying renovation has actually been done and paid for in the tax year/i);
      expect(text).toMatch(/non-refundable.*reduces the tax you owe/i);
    } else {
      expect(text).toMatch(/only once the qualifying renovation has actually been done/i);
    }
  }
});

test("Kelowna KFAP is refused for post-secondary students, who the City excludes", async ({ page }) => {
  const asStudent = await evaluateProfile(page, {
    forWho: "self",
    ageBand: "19to59",
    ageGroup: "adult",
    province: "BC",
    city: "Kelowna",
    citizenPR: true,
    income: "low",
    situation: ["student"],
    disabilities: ["physical"],
    disabilityVerified: "yes",
  });
  const kfap = asStudent["kelowna-recreation-assistance"];
  expect(kfap, "expected a result for kelowna-recreation-assistance").toBeTruthy();
  expect(kfap.status, "the City publishes this exclusion, so it must be a hard no").toBe("no");
  expect(kfap.reasons.join(" ")).toMatch(/post-secondary students/i);
  expect(kfap.reasons.join(" ")).toMatch(/discounted student rate/i);

  const notStudent = await evaluateProfile(page, {
    forWho: "self",
    ageBand: "19to59",
    ageGroup: "adult",
    province: "BC",
    city: "Kelowna",
    citizenPR: true,
    income: "low",
    situation: ["none"],
    disabilities: ["physical"],
    disabilityVerified: "yes",
  });
  const kfapOther = notStudent["kelowna-recreation-assistance"];
  expect(kfapOther.reasons.join(" ")).not.toMatch(/post-secondary students/i);
});

test("Ontario accessible parking permit is province-gated and ready for a mobility profile", async ({ page }) => {
  // Ontario resident with a qualifying mobility limitation → ready to apply.
  const onMobility = await evaluateProfile(page, { province: "ON", disabilities: ["vision"] });
  expect(onMobility["on-parking-permit"].status).toBe("ready");

  // Same permit must never surface for a non-Ontario resident.
  const abResident = await evaluateProfile(page, { province: "AB", disabilities: ["vision"] });
  expect(abResident["on-parking-permit"].status).toBe("no");
});

test("ODSP is province-gated and never auto-ready", async ({ page }) => {
  // An Ontario adult still has to clear disability adjudication and the financial test.
  const onAdult = await evaluateProfile(page, { province: "ON" });
  expect(onAdult["odsp"].status).toBe("almost");
  expect(onAdult["odsp"].needs.length).toBeGreaterThan(0);

  // ODSP must never surface for a resident of another province.
  const abResident = await evaluateProfile(page, { province: "AB" });
  expect(abResident["odsp"].status).toBe("no");
});

test("Ontario ADP and the Ontario Autism Program are province-gated", async ({ page }) => {
  // ADP always needs a registered authorizer to confirm device-specific clinical criteria.
  const onEquipment = await evaluateProfile(page, { province: "ON", functionalNeeds: ["equipment"] });
  expect(onEquipment["on-adp"].status).toBe("almost");
  expect(onEquipment["on-adp"].needs.length).toBeGreaterThan(0);

  // An autistic child in Ontario with a written diagnosis is ready to register.
  const onAutisticChild = await evaluateProfile(page, {
    province: "ON",
    forWho: "child",
    ageBand: "6to11",
    ageGroup: "child",
    disabilities: ["autism"],
    autismDiagnosis: "yes",
  });
  expect(onAutisticChild["ontario-autism-program"].status).toBe("ready");

  // Neither may surface outside Ontario.
  const abResident = await evaluateProfile(page, { province: "AB", functionalNeeds: ["equipment"] });
  expect(abResident["on-adp"].status).toBe("no");
  expect(abResident["ontario-autism-program"].status).toBe("no");
});

test("SSAH and ACSD are province-gated and never auto-ready", async ({ page }) => {
  const childProfile = {
    province: "ON",
    forWho: "child",
    ageBand: "6to11",
    ageGroup: "child",
  };
  const onChild = await evaluateProfile(page, childProfile);
  // Both are assessed by the ministry, so neither can ever be "ready" from answers alone.
  expect(onChild["ssah"].status).toBe("almost");
  expect(onChild["ssah"].needs.length).toBeGreaterThan(0);
  expect(onChild["acsd"].status).toBe("almost");
  expect(onChild["acsd"].needs.length).toBeGreaterThan(0);

  // Neither may surface outside Ontario.
  const abChild = await evaluateProfile(page, { ...childProfile, province: "AB" });
  expect(abChild["ssah"].status).toBe("no");
  expect(abChild["acsd"].status).toBe("no");
});

test("Passport and HVMP are province-gated and never auto-ready", async ({ page }) => {
  const onAdult = await evaluateProfile(page, {
    province: "ON",
    disabilities: ["intellectual", "physical"],
    canWalkFar: false,
  });
  // Both are assessed by a third party, so neither can be "ready" from answers alone.
  expect(onAdult["passport-program"].status).toBe("almost");
  expect(onAdult["passport-program"].needs.length).toBeGreaterThan(0);
  expect(onAdult["hvmp"].status).toBe("almost");
  expect(onAdult["hvmp"].needs.length).toBeGreaterThan(0);

  // Neither may surface outside Ontario.
  const abResident = await evaluateProfile(page, {
    province: "AB",
    disabilities: ["intellectual", "physical"],
    canWalkFar: false,
  });
  expect(abResident["passport-program"].status).toBe("no");
  expect(abResident["hvmp"].status).toBe("no");

  // Regression guard: HVMP's criterion is "a disability that impedes mobility AND results
  // in substantial restriction in activities of daily living", which the program's service
  // coordinator decides. An earlier draft reused the parking-oriented `mobility` gate,
  // which is fixed and keyed on not walking ~50m — that hard-refused Ontarians who are
  // substantially restricted but can walk that far. HVMP must never return "no" to an
  // Ontario resident on mobility grounds alone.
  const onWalksFar = await evaluateProfile(page, {
    province: "ON",
    disabilities: ["chronic"],
    canWalkFar: true,
  });
  expect(onWalksFar["hvmp"].status).not.toBe("no");
  expect(onWalksFar["hvmp"].needs.length).toBeGreaterThan(0);
});

test("the Trillium Drug Program is province-gated and never auto-ready", async ({ page }) => {
  // Whether a household spends ~4% of after-tax income on drugs is not something the
  // wizard asks, so this can never be "ready" from answers alone.
  const onResident = await evaluateProfile(page, { province: "ON" });
  expect(onResident["trillium-drug-program"].status).toBe("almost");
  expect(onResident["trillium-drug-program"].needs.length).toBeGreaterThan(0);

  const abResident = await evaluateProfile(page, { province: "AB" });
  expect(abResident["trillium-drug-program"].status).toBe("no");
});

test("a dark province's records cannot be browsed or rendered", async ({ page }) => {
  // The Ontario records live in public/data.js so the matcher can be tested against them,
  // but while ON_ENABLED is false they must not be reachable through any user-facing
  // surface. renderResults, renderDetail, printResults, the public counts and the router
  // guard all read the flag-filtered catalogue for exactly this reason.
  await gotoReadyApp(page);
  const probe = await page.evaluate(() => {
    const ontarioIds = BENEFITS.filter((b) => b.level === "Ontario").map((b) => b.id);
    const browsableIds = browseCatalog().map((b) => b.id);
    return {
      onEnabled: ON_ENABLED,
      ontarioCount: ontarioIds.length,
      browsableOntario: ontarioIds.filter((id) => browsableIds.includes(id)),
      renderableOntario: ontarioIds.filter((id) => !/Not found/.test(renderDetail(id))),
    };
  });

  // The staged records must exist in the data file either way, or this proves nothing.
  expect(probe.ontarioCount).toBeGreaterThan(0);

  if (probe.onEnabled) {
    // After go-live the same records must be reachable.
    expect(probe.browsableOntario.length).toBe(probe.ontarioCount);
  } else {
    expect(probe.browsableOntario).toEqual([]);
    expect(probe.renderableOntario).toEqual([]);
  }
});

test("dark Saskatchewan records cannot be browsed or rendered, and Lloydminster stays shared", async ({ page }) => {
  await gotoReadyApp(page);
  const probe = await page.evaluate(() => {
    const skIds = BENEFITS.filter((b) => b.level === "Saskatchewan").map((b) => b.id);
    const browsable = browseCatalog().map((b) => b.id);
    const lloyd = BENEFITS.find((b) => b.id === "lloydminster-recreation-access");
    return {
      skEnabled: SK_ENABLED,
      skCount: skIds.length,
      browsableSk: skIds.filter((id) => browsable.includes(id)),
      renderableSk: skIds.filter((id) => !/Not found/.test(renderDetail(id))),
      lloydBrowsable: browsable.includes(lloyd.id),
      lloydProvinces: benefitProvinces(lloyd),
    };
  });
  expect(probe.skCount).toBeGreaterThan(0);
  // The Alberta program in a shared border city never disappears with the flag.
  expect(probe.lloydBrowsable).toBe(true);
  if (probe.skEnabled) {
    expect(probe.browsableSk.length).toBe(probe.skCount);
    expect(probe.lloydProvinces).toEqual(["AB", "SK"]);
  } else {
    expect(probe.browsableSk).toEqual([]);
    expect(probe.renderableSk).toEqual([]);
    expect(probe.lloydProvinces).toEqual(["AB"]);
  }
});

test("Manitoba shows its caution on results and program pages, other provinces do not", async ({ page }) => {
  await gotoReadyApp(page);
  const probe = await page.evaluate(() => ({
    mb: provinceNoticeHtml("MB"),
    ab: provinceNoticeHtml("AB"),
    mbGuide: renderDetail("mb-eia"),
    abGuide: renderDetail("aish"),
  }));
  expect(probe.mb).toContain("Manitoba is new here");
  expect(probe.mb).toContain("Manitoba Supports for Persons with Disabilities");
  expect(probe.ab).toBe("");
  expect(probe.mbGuide).toContain("province-notice");
  expect(probe.abGuide).not.toContain("province-notice");
});

test("the city question is never asked when the province has no city list", async ({ page }) => {
  // Ontario went live with province-level records only, so CITIES_BY_PROVINCE.ON is
  // empty. Before this guard, COVERED_PROVINCES included ON so the step rendered with
  // an empty dropdown and an Ontario resident could not answer it. The rule is keyed on
  // the list being empty, not on a province name, so the step returns by itself once
  // Ontario municipalities are added.
  await gotoReadyApp(page);
  const byProvince = await page.evaluate(() => {
    const out = {};
    const real = answers.province;
    try {
      // Iterate COVERED_PROVINCES, not Object.keys(CITIES_BY_PROVINCE). An earlier
      // draft of this test used the latter and was vacuous: a province missing from
      // that map is exactly the broken case, so keying off it skipped the province
      // the test exists to protect.
      for (const p of COVERED_PROVINCES) {
        answers.province = p;
        out[p] = {
          shown: visibleSteps().some((s) => s.id === "city"),
          options: (CITIES_BY_PROVINCE[p] || []).length,
          dark: (p === "SK" && !SK_ENABLED) || (p === "MB" && !MB_ENABLED) || (p === "NB" && !NB_ENABLED) || (p === "NS" && !NS_ENABLED) || (p === "PE" && !PE_ENABLED) || (p === "NL" && !NL_ENABLED) || (p === "QC" && !QC_ENABLED),
        };
      }
    } finally {
      answers.province = real;
    }
    return out;
  });

  for (const [province, state] of Object.entries(byProvince)) {
    if (state.dark) {
      expect(state.shown, `${province} is dark, so the city step must be skipped`).toBe(false);
    } else if (state.options === 0) {
      expect(state.shown, `${province} has no cities, so the city step must be skipped`).toBe(false);
    } else {
      expect(state.shown, `${province} has ${state.options} cities, so the step must be asked`).toBe(true);
    }
  }
});

test("Toronto municipal programs are city-gated", async ({ page }) => {
  const torontonian = { province: "ON", city: "Toronto", income: "low", ageBand: "19to59", ageGroup: "adult" };
  const inToronto = await evaluateProfile(page, torontonian);
  expect(inToronto["toronto-fair-pass"].status).toBe("ready");
  expect(inToronto["toronto-welcome-policy"].status).toBe("ready");

  // A different Ontario city must not see them.
  const inOttawa = await evaluateProfile(page, { ...torontonian, city: "Ottawa" });
  expect(inOttawa["toronto-fair-pass"].status).toBe("no");
  expect(inOttawa["toronto-welcome-policy"].status).toBe("no");

  // Nor may another province.
  const inCalgary = await evaluateProfile(page, { ...torontonian, province: "AB", city: "Calgary" });
  expect(inCalgary["toronto-fair-pass"].status).toBe("no");
});

test("Ottawa Hand in Hand is city-gated", async ({ page }) => {
  const inOttawa = await evaluateProfile(page, {
    province: "ON", city: "Ottawa", income: "low", ageBand: "19to59", ageGroup: "adult",
  });
  expect(inOttawa["ottawa-hand-in-hand"].status).toBe("ready");

  // Toronto's programs and Ottawa's must not cross over.
  expect(inOttawa["toronto-fair-pass"].status).toBe("no");
  const inToronto = await evaluateProfile(page, {
    province: "ON", city: "Toronto", income: "low", ageBand: "19to59", ageGroup: "adult",
  });
  expect(inToronto["ottawa-hand-in-hand"].status).toBe("no");
});

test("Mississauga ActiveAssist is city-gated", async ({ page }) => {
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult" };
  const inMississauga = await evaluateProfile(page, { ...base, city: "Mississauga" });
  expect(inMississauga["mississauga-activeassist"].status).toBe("ready");

  // The three Ontario cities' programs must not cross over.
  expect(inMississauga["ottawa-hand-in-hand"].status).toBe("no");
  expect(inMississauga["toronto-welcome-policy"].status).toBe("no");
  const inOttawa = await evaluateProfile(page, { ...base, city: "Ottawa" });
  expect(inOttawa["mississauga-activeassist"].status).toBe("no");
});

test("Brampton and Mississauga ActiveAssist are separate programs", async ({ page }) => {
  // Same program name and same $275 per person, but different cities and different terms.
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult" };
  const inBrampton = await evaluateProfile(page, { ...base, city: "Brampton" });
  expect(inBrampton["brampton-activeassist"].status).toBe("ready");
  expect(inBrampton["mississauga-activeassist"].status).toBe("no");

  const inMississauga = await evaluateProfile(page, { ...base, city: "Mississauga" });
  expect(inMississauga["mississauga-activeassist"].status).toBe("ready");
  expect(inMississauga["brampton-activeassist"].status).toBe("no");
});

test("Hamilton Fare Assist is city-gated", async ({ page }) => {
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult" };
  const inHamilton = await evaluateProfile(page, { ...base, city: "Hamilton" });
  expect(inHamilton["hamilton-fare-assist"].status).toBe("ready");
  expect(inHamilton["toronto-fair-pass"].status).toBe("no");

  const inToronto = await evaluateProfile(page, { ...base, city: "Toronto" });
  expect(inToronto["hamilton-fare-assist"].status).toBe("no");
});

test("London Ontario Renovates is city-gated and never auto-ready", async ({ page }) => {
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult" };
  const inLondon = await evaluateProfile(page, { ...base, city: "London" });
  // The financial test covers assets and property value, which the wizard never asks.
  expect(inLondon["london-ontario-renovates"].status).toBe("almost");
  expect(inLondon["london-ontario-renovates"].needs.length).toBeGreaterThan(0);

  const inToronto = await evaluateProfile(page, { ...base, city: "Toronto" });
  expect(inToronto["london-ontario-renovates"].status).toBe("no");

  // A moderate-income Londoner must NOT be refused outright: the ceiling is $95,000.
  const moderate = await evaluateProfile(page, { ...base, city: "London", income: "moderate" });
  expect(moderate["london-ontario-renovates"].status).not.toBe("no");
});

test("Ottawa transit discounts are city-gated and honest about proof", async ({ page }) => {
  const base = { province: "ON", city: "Ottawa", income: "low", ageBand: "19to59", ageGroup: "adult" };
  const inOttawa = await evaluateProfile(page, base);

  // EquiPass excludes people with transportation benefits from Social Services, which is never asked.
  expect(inOttawa["ottawa-equipass"].status).toBe("almost");
  // The rest depend on proof the wizard never collects.
  expect(inOttawa["ottawa-community-pass"].status).toBe("almost");
  expect(inOttawa["ottawa-access-pass"].status).toBe("almost");

  // The a-card additionally needs a vision disability.
  const sighted = await evaluateProfile(page, { ...base, disabilities: ["physical"] });
  expect(sighted["ottawa-a-card"].status).toBe("no");
  const blind = await evaluateProfile(page, { ...base, disabilities: ["vision"] });
  expect(blind["ottawa-a-card"].status).toBe("almost");

  // None of them may surface for another city.
  const inToronto = await evaluateProfile(page, { ...base, city: "Toronto" });
  for (const id of ["ottawa-community-pass", "ottawa-access-pass", "ottawa-equipass", "ottawa-a-card"]) {
    expect(inToronto[id].status).toBe("no");
  }
});

test("York Region programs reach every member city, and stop at the boundary", async ({ page }) => {
  // The Region funds these and the municipalities deliver them, so all five member
  // cities in our list must see them — this is why searching a city site found nothing.
  for (const city of ["Aurora", "Markham", "Newmarket", "Richmond Hill", "Vaughan"]) {
    const inCity = await evaluateProfile(page, {
      province: "ON", city, income: "low", ageBand: "6to11", ageGroup: "child", forWho: "child",
    });
    expect(inCity["york-region-recreation-subsidies"].status, `${city} should see the York subsidy`).toBe("almost");
  }

  // And a city outside York Region must not.
  const outside = await evaluateProfile(page, {
    province: "ON", city: "Guelph", income: "low", ageBand: "6to11", ageGroup: "child", forWho: "child",
  });
  expect(outside["york-region-recreation-subsidies"].status).toBe("no");

  // Homemakers depends on an unpublished need assessment, so it can never be "ready".
  const adult = await evaluateProfile(page, { province: "ON", city: "Vaughan", income: "low" });
  expect(adult["york-region-homemakers"].status).toBe("almost");
});

test("Niagara Transit Benefit Pass reaches its three listed cities and keeps the student rule soft", async ({ page }) => {
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult", situation: ["none"] };
  for (const city of ["St. Catharines", "Welland", "Niagara Falls"]) {
    const r = await evaluateProfile(page, { ...base, city });
    expect(r["niagara-transit-benefit-pass"].status, city).toBe("ready");
  }
  expect((await evaluateProfile(page, { ...base, city: "Hamilton" }))["niagara-transit-benefit-pass"].status).toBe("no");
  // Full-time vs part-time study is not asked, so a student is a check, never a refusal.
  expect((await evaluateProfile(page, { ...base, city: "Welland", situation: ["student"] }))["niagara-transit-benefit-pass"].status).toBe("almost");
  expect((await evaluateProfile(page, { ...base, city: "Welland", income: "moderate" }))["niagara-transit-benefit-pass"].status).toBe("almost");
});

test("Kingston Affordable Transit Pass is city-gated and income is a check above low", async ({ page }) => {
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult" };
  expect((await evaluateProfile(page, { ...base, city: "Kingston" }))["kingston-affordable-transit-pass"].status).toBe("ready");
  expect((await evaluateProfile(page, { ...base, city: "Kingston", income: "moderate" }))["kingston-affordable-transit-pass"].status).toBe("almost");
  expect((await evaluateProfile(page, { ...base, city: "Toronto" }))["kingston-affordable-transit-pass"].status).toBe("no");
});

test("Halton SPLIT reaches Burlington, Oakville and Milton only", async ({ page }) => {
  const base = { province: "ON", income: "low", ageBand: "19to59", ageGroup: "adult" };
  for (const city of ["Burlington", "Oakville", "Milton"]) {
    expect((await evaluateProfile(page, { ...base, city }))["halton-split"].status, city).toBe("ready");
  }
  // In Halton Hills it is only for registered ActiVan or Taxi Scrip users, which is never asked.
  expect((await evaluateProfile(page, { ...base, city: "Halton Hills" }))["halton-split"].status).toBe("almost");
  expect((await evaluateProfile(page, { ...base, city: "Mississauga" }))["halton-split"].status).toBe("no");
  expect((await evaluateProfile(page, { ...base, city: "Oakville", income: "moderate" }))["halton-split"].status).toBe("almost");
});

test("new B.C. recreation programs are city-gated, and their own rules stay honest", async ({ page }) => {
  const base = { province: "BC", income: "low", ageBand: "19to59", ageGroup: "adult", disabilityVerified: "yes", situation: ["none"] };
  const cases = [
    ["abbotsford-prc-subsidy", "Abbotsford"], ["abbotsford-specialized-access", "Abbotsford"],
    ["maple-ridge-access-pass-financial", "Maple Ridge"], ["maple-ridge-access-pass-disability", "Maple Ridge"],
    ["nanaimo-leap", "Nanaimo"], ["new-westminster-financial-assistance", "New Westminster"], ["prince-george-lap", "Prince George"],
  ];
  for (const [id, city] of cases) {
    expect((await evaluateProfile(page, { ...base, city }))[id].status, id).toBe("ready");
    expect((await evaluateProfile(page, { ...base, city: "Vancouver" }))[id].status, `${id} outside`).toBe("no");
  }
  // Disability passes: documentation not yet in hand is a check, never a refusal.
  expect((await evaluateProfile(page, { ...base, city: "Abbotsford", disabilityVerified: "no" }))["abbotsford-specialized-access"].status).toBe("almost");
  // LEAP excludes post-secondary students, which the wizard asks about.
  expect((await evaluateProfile(page, { ...base, city: "Nanaimo", situation: ["student"] }))["nanaimo-leap"].status).toBe("no");
});

test("city-sweep programs are city-gated and reach ready only through their own routes", async ({ page }) => {
  const cases = [["banff-access-program","AB","Banff","ready"],["blackfalds-recreation-fee-assistance","AB","Blackfalds","ready"],["chestermere-community-access-program","AB","Chestermere","ready"],["drayton-valley-recreation-fee-assistance","AB","Drayton Valley","ready"],["edson-leisure-assist","AB","Edson","ready"],["rocky-mountain-house-rfap","AB","Rocky Mountain House","ready"],["strathmore-community-access-card","AB","Strathmore","ready"],["whitecourt-recreation-fee-assistance","AB","Whitecourt","ready"],["belleville-recreation-fee-assistance","ON","Belleville","ready"],["chatham-kent-affordable-bus-pass","ON","Chatham-Kent","ready"],["cornwall-fair","ON","Cornwall","ready"],["peterborough-recreation-subsidy","ON","Peterborough","ready"],["peterborough-ow-odsp-transit-pass","ON","Peterborough","almost"],["campbell-river-life","BC","Campbell River","ready"],["colwood-langford-life","BC","Colwood","ready"],["courtenay-comox-rap-leap","BC","Courtenay","ready"],["cranbrook-leisure-access","BC","Cranbrook","ready"],["duncan-leisure-access","BC","Duncan","ready"],["mission-play-pass","BC","Mission","ready"],["penticton-life","BC","Penticton","ready"],["penticton-access-pass","BC","Penticton","ready"],["pitt-meadows-fee-subsidy","BC","Pitt Meadows","ready"],["port-moody-leisure-access","BC","Port Moody","ready"],["prince-rupert-recreation-access","BC","Prince Rupert","ready"],["quesnel-leisure-access","BC","Quesnel","ready"],["squamish-recreation-access","BC","Squamish","ready"],["terrace-affordable-recreation-access","BC","Terrace","almost"],["white-rock-leisure-access","BC","White Rock","ready"]];
  for (const [id, province, city, best] of cases) {
    const base = { province, city, income: "low", ageBand: "19to59", ageGroup: "adult", disabilityVerified: "yes", situation: ["none"] };
    expect((await evaluateProfile(page, base))[id].status, id).toBe(best);
    const other = { AB: "Wetaskiwin", BC: "Williams Lake", ON: "Timmins" }[province];
    expect((await evaluateProfile(page, { ...base, city: other }))[id].status, id + " elsewhere").toBe("no");
  }
});

test("retried city-sweep programs are city-gated and reach ready only through their own routes", async ({ page }) => {
  const cases = [["brantford-recreation-subsidy","ON","Brantford","almost"],["cornwall-community-bus-pass","ON","Cornwall","almost"],["dawson-creek-leisure-access","BC","Dawson Creek","ready"],["high-river-community-access-program","AB","High River","ready"],["langley-leisure-access-grant","BC","Langley","ready"],["morinville-wrap","AB","Morinville","ready"],["nelson-rdck-leisure-access","BC","Nelson","ready"],["port-coquitlam-financial-assistance","BC","Port Coquitlam","ready"],["sarnia-cnib-pass","ON","Sarnia","almost"],["taber-fee-assistance","AB","Taber","ready"],["west-vancouver-recreation-financial-assistance","BC","West Vancouver","ready"]];
  for (const [id, province, city, best] of cases) {
    const base = { province, city, income: "low", ageBand: "19to59", ageGroup: "adult", disabilityVerified: "yes", situation: ["none"] };
    expect((await evaluateProfile(page, base))[id].status, id).toBe(best);
    const other = { AB: "Wetaskiwin", BC: "Williams Lake", ON: "Timmins" }[province];
    expect((await evaluateProfile(page, { ...base, city: other }))[id].status, id + " elsewhere").toBe("no");
  }
});
