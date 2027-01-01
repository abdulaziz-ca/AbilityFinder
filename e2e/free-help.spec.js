"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const openGuide = (page, id, pack, province, lang = "en") => page.evaluate(async ([id, pack, province, lang]) => {
  await ensurePacks([pack]);
  answers.province = province;
  if (lang !== "en") { LANG = lang; applyA11y(); }
  detailFrom = "results";
  setState("detail", { detailId: id });
}, [id, pack, province, lang]);
const section = (page) => page.locator(".detail .free-help");
const open = async (page) => section(page).locator(":scope > summary").click();
const helpers = (page, group) => section(page).locator(`[data-fh="${group}"] .fh-row`);
const ids = (rows) => rows.evaluateAll((els) => els.map((el) => el.dataset.helper));
const smallTargets = (page, scope) => page.locator(`${scope} a, ${scope} button, ${scope} summary, ${scope} select`).evaluateAll((els) => els
  .filter((el) => el.getClientRects().length && el.getBoundingClientRect().height < 43.5)
  .map((el) => el.textContent.trim()));
const noOverflow = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);

test("AISH shows the form helper, a clinic for each region and the cost on every line", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  await expect(section(page).locator(":scope > summary")).toHaveText("Free help near you");
  await expect(section(page)).not.toHaveAttribute("open", "");
  await open(page);
  expect(await ids(helpers(page, "forms"))).toEqual(["vad"]);
  expect(await ids(helpers(page, "appeals"))).toEqual(["eclc", "student-legal-assistance-calgary", "lethbridge-legal-guidance", "central-alberta-community-legal-clinic"]);
  await expect(section(page).locator(".fh-row .fh-cost")).toHaveCount(5);
  await expect(section(page).locator('[data-helper="student-legal-assistance-calgary"] .fh-cost')).toHaveText("One-time $50 fee. Low income.");
  await expect(section(page).locator('[data-helper="lethbridge-legal-guidance"] .fh-issue')).toHaveText("Helps with AISH issues. Ask if they can help with an appeal.");
  await expect(section(page).getByRole("link", { name: "Call 403-220-6637: Student Legal Assistance (Calgary)" })).toHaveAttribute("href", "tel:4032206637");
  await openGuide(page, "adap", "AB", "AB");
  await open(page);
  await expect(section(page)).toContainText("These clinics name AISH. Ask if they also help with ADAP.");
});

test("SAID states the form gap and gives 211, ODSP and PWD show their helpers", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "sk-said", "SK", "SK");
  await open(page);
  await expect(section(page)).toContainText("We found no published free help with SAID forms. Start with 211 Saskatchewan.");
  await expect(section(page).locator('[data-helper="211-saskatchewan"]')).toBeVisible();
  expect(await ids(helpers(page, "appeals"))).toEqual(["inclusion-saskatchewan", "classic-saskatoon-sk"]);
  await openGuide(page, "odsp", "ON", "ON");
  await open(page);
  await expect(section(page)).toContainText("We found no published free help with ODSP application forms.");
  expect(await ids(helpers(page, "appeals"))).toEqual(["legal-aid-ontario-clinics-on"]);
  await openGuide(page, "bc-pwd-designation", "BC", "BC");
  await open(page);
  expect(await ids(helpers(page, "forms"))).toEqual(["dabc-advocacy-access"]);
  expect(await ids(helpers(page, "appeals"))).toEqual(["dabc-advocacy-access"]);
});

test("a municipal guide has only the 211 line, closed even while gathering", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { progress["calgary-fair-entry"] = "gathering"; });
  await openGuide(page, "calgary-fair-entry", "AB", "AB");
  await expect(section(page)).not.toHaveAttribute("open", "");
  await open(page);
  expect(await ids(section(page).locator(".fh-row"))).toEqual(["ab-211"]);
});

test("My applications links the gathering and refused stages to the right group", async ({ page }) => {
  await gotoReady(page);
  for (const [stage, label, group] of [["gathering", "Help with the form", "forms"], ["denied", "Help if you are refused", "appeals"]]) {
    await page.evaluate(async (stage) => { await ensurePacks(["AB"]); answers.province = "AB"; setStage("aish", stage); setState("applications"); }, stage);
    await page.locator(`.apps-card [data-apps-free="${group}"]`).click();
    await expect(section(page)).toHaveAttribute("open", "");
    await expect(section(page).locator(`[data-fh="${group}"] h3`)).toBeFocused();
    await expect(section(page).locator(`[data-fh="${group}"] h3`)).toHaveText(label === "Help with the form" ? "With the form" : "If you are refused");
  }
});

test("the full list filters by kind and contact way, with counts and province first", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  await open(page);
  await section(page).getByRole("link", { name: "More help" }).click();
  const area = page.locator(".freehelp-page .help-area");
  await expect(area.locator("h1")).toContainText("Real people who can help");
  await expect(area.getByText("Some helpers do not publish every way to reach them.")).toHaveCount(1);
  const cards = area.locator(".help-card:visible");
  const all = await cards.count();
  expect(await cards.first().getAttribute("data-helper")).toBe("vad");
  for (const name of ["Forms", "If you are refused", "Find services", "Phone", "Text or chat", "TTY or relay", "Sign language", "In person"]) {
    const button = area.getByRole("button", { name: new RegExp(`^${name} \\d+$`) });
    const n = Number(await button.locator(".fh-count").textContent());
    await button.click();
    await expect(button).toHaveAttribute("aria-pressed", "true");
    await expect(cards).toHaveCount(n);
    await expect(button).toBeFocused();
    await button.click();
    await expect(cards).toHaveCount(all);
  }
  await page.locator("[data-fh-back]").first().click();
  await expect(page.locator("h1.detail-title")).toContainText("AISH");
});

test("a deep link opens the list for one province, and the results list still shows it", async ({ page }) => {
  await gotoReady(page, "/?view=help&in=BC");
  await expect(page.locator(".freehelp-page [data-helper='dabc-advocacy-access']")).toBeVisible();
  await expect(page.locator(".freehelp-page [data-helper='vad']")).toHaveCount(0);
});

test("Nunavut has its own helper and the Canada-wide ones", async ({ page }) => {
  await gotoReady(page, "/?view=help&in=NU");
  await expect(page.locator("main select").first()).toHaveValue("NU");
  await expect(page.locator('[data-helper="nu-ndms"]')).toBeVisible();
  expect(await page.locator("[data-helper]").evaluateAll(cards => cards.some(c => HELP_ORGS.find(o => o.id === c.dataset.helper)?.coverage.includes("CA")))).toBe(true);
});

test("territory help links show its own and Canada-wide help in English and French", async ({ page }) => {
  await gotoReady(page, "/?view=help&in=NT");
  const selector = page.locator("[data-fh-province]");
  await expect(selector).toHaveValue("NT");
  await expect(page.locator(".help-area")).toContainText("Northwest Territories");
  await expect(page.locator('[data-helper="nt-inclusion-nwt"]')).toBeVisible();
  await expect(page.locator('[data-helper="nu-ndms"]')).toHaveCount(0);
  await expect(page.locator('[data-helper="vad"]')).toHaveCount(0);
  await expect(page.locator('[data-helper="barrier-free-benefits"]')).toBeVisible();
  await page.locator("#langBtn").click();
  await expect(page.locator(".help-area")).toContainText("Territoires du Nord-Ouest");
  await selector.selectOption("");
  await expect(page.locator('[data-helper="vad"]')).toBeVisible();
  await page.locator("#langBtn").click();
  await expect(selector).toHaveValue("");
  await expect(page.locator('[data-helper="vad"]')).toBeVisible();
});

test("grants, organizations, full help and guide help respect a named territory", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => Promise.all(["orgs-data.js", "grants-data.js"].map(ensureRouteFile)));
  const issues = await page.evaluate(() => {
    const doc = html => new DOMParser().parseFromString(html, "text/html");
    const issues = [];
    for (const [renderDirectory, selector, attr, records] of [
      [renderGrants, "[data-grant-id]", "grantId", GRANTS_DIRECTORY],
      [renderOrganizations, "[data-org-id]", "orgId", ORGS_DIRECTORY],
      [() => renderHelpDirectory(answers.province, true), ".help-card", "helper", HELP_ORGS],
    ]) {
      const example = records.find(r => r.coverage.includes("AB"));
      records.push({ ...example, id: "test-yukon", coverage: ["YT"] });
      try {
        for (const place of [null, "other", "YT", "NT", "NU"]) {
          answers.province = place;
          const expected = records.filter(r => !place || place === "other" || r.coverage.includes("CA") || r.coverage.includes(place));
          const html = doc(renderDirectory());
          const actual = [...html.querySelectorAll(selector)].map(card => card.dataset[attr]).sort();
          if (actual.join() !== expected.map(r => r.id).sort().join()) issues.push({ attr, place });
          if (attr === "helper" && (!html.querySelector('option[value="YT"]') || !html.querySelector('option[value="NT"]'))) issues.push("territory options");
        }
      } finally { records.pop(); }
    }
    const guide = BENEFITS.find(b => b.id === "dtc");
    const helper = HELP_ORGS.find(o => o.id === "dabc-access-dtc");
    const previousCoverage = helper.coverage;
    helper.coverage = ["YT"];
    try {
      for (const place of ["YT", "NT", "NU"]) {
        answers.province = place;
        const actual = [...doc(freeHelpBody(guide)).querySelectorAll("[data-helper]")].map(card => card.dataset.helper);
        if (actual.includes(helper.id) !== (place === "YT") || !actual.length || actual.some(id => {
          const record = HELP_ORGS.find(r => r.id === id);
          return !record.coverage.includes("CA") && !record.coverage.includes(place);
        })) issues.push({ guide: guide.id, place, actual });
      }
    } finally { helper.coverage = previousCoverage; answers.province = null; }
    return issues;
  });
  expect(issues).toEqual([]);
});

test("320px has no overflow and every target is at least 44px", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  await open(page);
  await noOverflow(page);
  expect(await smallTargets(page, ".detail .free-help")).toEqual([]);
  await section(page).getByRole("link", { name: "More help" }).click();
  await expect(page.locator(".freehelp-page")).toBeVisible();
  await noOverflow(page);
  expect(await smallTargets(page, ".freehelp-page .help-area")).toEqual([]);
});

test("French chrome is French and Quebec helpers are marked as French", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "qc-aide-sociale", "QC", "QC", "fr");
  await expect(section(page).locator(":scope > summary")).toHaveText("De l’aide près de chez vous");
  await open(page);
  await expect(section(page).locator("[data-fh] h3")).toHaveText("En cas de refus");
  await expect(section(page).locator('[data-helper="qc-aide-juridique"] .fh-cost')).toContainText("Gratuit ou avec contribution");
  await openGuide(page, "aish", "AB", "AB", "fr");
  await open(page);
  await expect(section(page).locator('[data-helper="vad"] .fh-name')).toHaveAttribute("lang", "en");
  await expect(section(page).locator('[data-helper="vad"] .fh-cost')).toHaveText("Demandez s’il y a des frais");
});

test("the static guide has the same section and links to the list", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.goto("/guides/aish.html");
  const box = page.locator(".free-help");
  await expect(box).not.toHaveAttribute("open", "");
  await box.locator(":scope > summary").click();
  await expect(box.locator(".fh-row")).toHaveCount(5);
  await expect(box.getByRole("link", { name: "More help" })).toHaveAttribute("href", "/?view=help&in=AB");
  await noOverflow(page);
  expect(await smallTargets(page, ".free-help")).toEqual([]);
});

test("changing province says when no helper matches the filters", async ({ page }) => {
  await gotoReady(page, "/?view=help&in=BC");
  const area = page.locator(".freehelp-page .help-area");
  await area.getByRole("button", { name: /^If you are refused \d+$/ }).click();
  await area.getByRole("button", { name: /^Sign language \d+$/ }).click();
  await expect(area.locator(".fh-none")).toBeHidden();
  await area.locator("[data-fh-province]").selectOption("ON");
  await expect(area.locator(".fh-none")).toHaveText(/No helper matches these filters/);
});
