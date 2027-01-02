const { test, expect } = require("@playwright/test");

async function catalogEntry(page, id) {
  await page.goto("/");
  // app.js is a classic script; wait until it has actually executed before
  // touching its globals, so a slow or restarting dev server surfaces as a
  // clear wait rather than a confusing ReferenceError.
  await page.waitForFunction(() => history.state !== null && typeof window.valueParts === "function");
  // The engine probes below need every province, not only the federal set loaded at boot.
  await page.evaluate(() => typeof ensurePacks === "function" ? ensurePacks(COVERED_PROVINCES) : null);
  return page.evaluate((benefitId) => {
    const benefit = BENEFITS.find((entry) => entry.id === benefitId);
    return {
      benefit,
      value: BENEFIT_VALUES[benefitId] || null,
      extra: BENEFIT_EXTRA[benefitId] || null,
      valueParts: valueParts(benefit),
    };
  }, id);
}

test("Canada Disability Benefit uses the July 2026 maximum without folding in the supplement", async ({ page }) => {
  const cdb = await catalogEntry(page, "cdb-adult");

  expect(cdb.benefit.amount).toBe("Up to $204.20 / month for July 2026–June 2027");
  expect(cdb.value).toMatchObject({ annualMax: 2450.4, monthlyMax: 204.2 });
  expect(cdb.valueParts.head).toBe("Up to $2,450.40 / year ($204.20/mo)");
  expect(cdb.benefit.detail.tips.join(" ")).toMatch(/\$150 lump sum/i);
  expect(cdb.benefit.detail.tips.join(" ")).toMatch(/not included in the monthly maximum/i);
  expect(cdb.extra.faqs.map((entry) => entry.a).join(" ")).toMatch(/\$204\.20 per month/i);

  const guide = await (await page.request.get("/guides/cdb-adult.html")).text();
  expect(guide).toMatch(/\$204\.20 \/ month for July 2026–June 2027/i);
  expect(guide).toMatch(/separate fixed \$150 lump sum/i);
  expect(guide).not.toMatch(/Up to \$2,400 \/ year \(\$200 \/ month\)/i);
});

test("AISH and ADAP explain the mandatory CDB or DTC outcome update", async ({ page }) => {
  for (const id of ["aish", "adap"]) {
    const entry = await catalogEntry(page, id);
    expect(entry.extra.taxNote).toMatch(/requires you to report the outcome/i);
    expect(entry.benefit.detail.tips.join(" ")).toMatch(/report the outcome of your CDB and\/or DTC application/i);
    expect(entry.benefit.detail.tips.join(" ")).toMatch(/not applying or not reporting costs \$200 a month/i);
    expect(entry.benefit.detail.tips.join(" ")).not.toMatch(/February 28, 2026/i);

    const guide = await (await page.request.get(`/guides/${id}.html`)).text();
    expect(guide).toMatch(/report the outcome of your CDB and\/or DTC application/i);
  }
});

// BC extended the program in December 2026 and stopped publishing the 2027 cut-offs.
test("both Autism Funding records keep the 50% rule, stay open and show no old cut-off", async ({ page }) => {
  for (const id of ["bc-autism-funding-under-6", "bc-autism-funding-6-18"]) {
    const entry = await catalogEntry(page, id);
    const copy = [entry.benefit.note, entry.benefit.detail.about, entry.benefit.detail.time, ...entry.benefit.detail.tips].join(" ");
    // Long text comes in paragraphs; read them as one run.
    const guide = (await (await page.request.get(`/guides/${id}.html`)).text()).replace(/<\/p>\s*(?:<details class="k-rest"><summary>(?:(?!<\/summary>)[\s\S])*<\/summary>)?\s*<p[^>]*>/g, " ");
    for (const text of [copy, guide]) {
      expect(text).toMatch(/must not exceed 50%.*first 12 months being available at 20%/i);
      expect(text).toMatch(/until further notice/i);
      expect(text).toMatch(/within 6 months of each service or purchase/i);
      expect(text).not.toMatch(/ends March 31, 2027|until March 2027|May 31, 2027|September 30, 2027|delivered by March 31/i);
    }
  }
});

test("BC Bus Pass distinguishes the no-fee PWD choice from the senior fee", async ({ page }) => {
  const pass = await catalogEntry(page, "bc-bus-pass");
  const copy = [
    pass.benefit.amount,
    pass.benefit.note,
    pass.benefit.detail.about,
    ...pass.benefit.detail.tips,
  ].join(" ");

  expect(pass.benefit.amount).toBe(
    "No annual fee for PWD recipients; $45/year for eligible low-income seniors",
  );
  expect(copy).toMatch(/PWD recipients pay no annual fee/i);
  expect(copy).toMatch(/\$45.*low-income-senior/i);
  expect(copy).toMatch(/\$52 monthly cash transportation supplement/i);
  expect(pass.benefit.source).toMatch(/general-supplements-and-programs\/bc-bus-pass-program$/);

  const guide = await (await page.request.get("/guides/bc-bus-pass.html")).text();
  expect(guide).toMatch(/No annual fee for PWD recipients/i);
  expect(guide).toMatch(/\$45\/year for eligible low-income seniors/i);
  expect(guide).not.toMatch(/The fee is \$45 per year/i);
});
