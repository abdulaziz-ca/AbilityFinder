// Regression tests for the December 2026 whole-site check.
import { test, expect } from "@playwright/test";
import { gotoReady, showAllPrograms } from "./app-ready.js";

const ADULT = `({ ...BLANK(), forWho: "self", disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", disabilityVerified: "yes", canWalkFar: true,
  functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"], situation: ["none"], province: "ON", citizenPR: true, dtc: "no", income: "low", city: "Toronto" })`;
const open = (page, view) => page.evaluate((v) => setState(v), view);
const names = (page) => page.locator("#browseResults .browse-card h3").allTextContents();

test("Start over asks first, and Back never shows results without answers", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; progress = { dtc: "submitted" }; setState("results")`);
  await expect(page.locator("#restart")).toBeVisible();
  page.once("dialog", (d) => d.dismiss());
  await page.locator("#restart").click();
  expect(await page.evaluate(() => [answers.income, progress.dtc, view])).toEqual(["low", "submitted", "results"]);
  page.once("dialog", (d) => d.accept());
  await page.locator("#restart").click();
  await expect.poll(() => page.evaluate(() => view)).toBe("landing");
  await page.goBack();
  await expect(page.locator("#wizard-question")).toBeVisible();
  expect(await page.evaluate(() => [view, stepIndex])).toEqual(["wizard", 0]);
});

test("the site opens when reading localStorage throws", async ({ page }) => {
  await page.addInitScript(() => Object.defineProperty(window, "localStorage", { get() { throw new DOMException("denied", "SecurityError"); } }));
  await gotoReady(page);
  await expect(page.locator("#app h1")).toBeVisible();
});

test("a browser that saves nothing says so and still works", async ({ page }) => {
  await page.addInitScript(() => { IDBFactory.prototype.open = () => { throw new DOMException("blocked", "SecurityError"); }; });
  await gotoReady(page);
  await open(page, "wizard");
  await expect(page.locator("#storageNote")).toContainText("not saving anything");
  await expect(page.locator("#wizard-question")).toBeVisible();
});

test("the browser's Back button returns to the previous question", async ({ page }) => {
  await gotoReady(page);
  await open(page, "wizard");
  const question = page.locator("#wizard-question");
  const first = await question.textContent();
  await page.locator(".opt", { hasText: "Myself" }).click();
  await expect(question).not.toHaveText(first);
  await page.goBack();
  await expect(question).toHaveText(first);
  await page.goForward();
  await expect(question).not.toHaveText(first);
  await page.locator("#back").click();
  await expect(question).toHaveText(first);
  await page.goBack();
  await expect.poll(() => page.evaluate(() => view)).toBe("landing");
});

test("not sure about citizenship or income never refuses and never matches", async ({ page }) => {
  await gotoReady(page);
  const result = await page.evaluate(`(() => {
    const gate = (requires, change) => { const old = answers; answers = { ...${ADULT}, ...change };
      try { return evaluate({ id: "x", requires }, {}).status; } finally { answers = old; } };
    return { citizen: [true, false, "unsure"].map((v) => gate(["citizenPR"], { citizenPR: v })),
      income: ["low", "high", "unsure"].map((v) => gate(["lowIncome"], { income: v })) };
  })()`);
  expect(result).toEqual({ citizen: ["ready", "no", "almost"], income: ["ready", "no", "almost"] });
  await page.evaluate(`answers = { ...${ADULT}, citizenPR: "unsure", income: "unsure" }; setState("results")`);
  await expect(page.locator("#restart")).toBeVisible();
  await page.evaluate(() => saveState());
  await page.reload();
  await expect(page.locator("#restart")).toBeVisible();
  expect(await page.evaluate(() => [answers.citizenPR, answers.income])).toEqual(["unsure", "unsure"]);
});

test("programs that cannot be downloaded offer a retry that works", async ({ page }) => {
  await gotoReady(page);
  let offline = true;
  await page.route(/data-browse/, (route) => offline ? route.abort() : route.continue());
  await open(page, "browse");
  await expect(page.locator(".render-error h1")).toHaveText("We could not load the programs");
  offline = false;
  await page.locator("#reRetry").click();
  await expect(page.locator("#browseInput")).toBeVisible();
});

test("search understands accents, apostrophes and short names, and offers a close spelling", async ({ page }) => {
  await gotoReady(page);
  await open(page, "browse");
  const box = page.locator("#browseInput");
  for (const [query, program] of [["CIPH", "Disability Tax Credit"], ["reei", "Registered Disability Savings Plan"]]) {
    await box.fill(query);
    await expect.poll(async () => (await names(page)).some((n) => n.includes(program))).toBe(true);
  }
  const counts = [];
  for (const query of ["Montreal", "Montréal", "crédit d'impôt", "crédit d’impôt"]) { await box.fill(query); counts.push(await page.locator("#browseCount").textContent()); }
  expect(counts[0]).toBe(counts[1]);
  expect(counts[2]).toBe(counts[3]);
  expect(counts.some((c) => /^0 /.test(c))).toBe(false);
  await box.fill("disabilty");
  await page.locator("[data-bsuggest]").click();
  await expect(box).toHaveValue("disability");
  await expect(box).toBeFocused();
  await expect(page.locator("#browseResults .browse-card").first()).toBeVisible();
  await box.fill('Tom &quot; "test');
  await page.locator('[data-bdis="autism"]').click();
  await expect(box).toHaveValue('Tom &quot; "test');
});

test("every program is listed, and French pages mark English program text", async ({ page }) => {
  await gotoReady(page);
  await open(page, "browse");
  // The list opens 48 at a time; "Show more" adds to it and moves focus to the first new card.
  const shown = page.locator("#browseResults .browse-card");
  await expect(shown).toHaveCount(48);
  await page.locator('[data-bmore="next"]').click();
  await expect(shown).toHaveCount(96);
  await expect(shown.nth(48).locator(".js-detail")).toBeFocused();
  await expect(page.locator("#browseStatus")).toContainText("96");
  // Back from a guide keeps the longer list; a new filter starts at the top again.
  await shown.nth(60).locator(".js-detail").click();
  await expect(page.locator(".detail h1")).toBeVisible();
  await page.goBack();
  await expect(shown).toHaveCount(96);
  await expect(shown.nth(60).locator(".js-detail")).toBeFocused();
  await expect(shown.nth(60)).toBeInViewport();
  // The guide's own Back button returns to the same card.
  await shown.nth(70).locator(".js-detail").click();
  await page.locator("#d-back").click();
  await expect(shown.nth(70).locator(".js-detail")).toBeFocused();
  // Paper has no Show more: print every match, then put the screen back.
  const all = await page.evaluate(() => browseFiltered().length);
  await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
  await expect(shown).toHaveCount(all);
  await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
  await expect(shown).toHaveCount(96);
  // A search with no result also starts the list again.
  await page.locator("#browseInput").fill("zzzzzz");
  await page.locator("#browseInput").fill("");
  await expect(shown).toHaveCount(48);
  await page.locator('[data-blevel="Federal"]').click();
  await page.locator('[data-blevel="all"]').click();
  await expect(shown).toHaveCount(48);
  await showAllPrograms(page);
  // The list does not count the community help pointer as a program.
  await expect(page.locator("#browseResults .browse-card")).toHaveCount(await page.evaluate(() => CATALOGUE_INDEX.filter(row => row[1] !== "Your community").length));
  await expect(page.locator('#browseResults [data-id="local-supports"]')).toHaveCount(0);
  await page.locator("#langBtn").click();
  await page.locator("#browseInput").fill("DTC");
  await expect(page.locator('#browseResults .browse-card:has([data-id="dtc"]) h3')).toHaveAttribute("lang", "en");
  await page.locator("#browseInput").fill("zzzzzz");
  await expect(page.locator(".browse-empty")).toContainText("Aucune prestation");
});

test("switching language changes program names and search text at once, and the support page", async ({ page }) => {
  await gotoReady(page);
  await open(page, "browse");
  await page.locator("#browseInput").fill("veterans");
  await expect.poll(() => names(page)).toContain("Veterans Affairs Canada Disability Benefits");
  await page.locator("#langBtn").click();
  await page.locator("#browseInput").fill("anciens combattants");
  await expect.poll(() => names(page)).toContain("Prestations d’invalidité d’Anciens Combattants Canada");
  await open(page, "support");
  await expect(page.locator("h1")).toHaveText("Aidez AbilityFinder à rester utile");
  await expect(page.locator(".js-feedback").first()).toHaveText("formulaire de commentaires");
});

test("phone filters and Back are easy to tap; nothing decorative loops for ever", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 800 });
  await gotoReady(page);
  const endless = () => page.evaluate(() => document.getAnimations().filter((a) => a.effect.getTiming().iterations === Infinity).map((a) => a.animationName));
  expect(await endless()).toEqual([]);
  await open(page, "browse");
  for (const target of ["#b-back", "[data-btheme]", "[data-blevel]"]) {
    expect((await page.locator(target).first().boundingBox()).height).toBeGreaterThanOrEqual(43.5);
  }
  await open(page, "wizard");
  await expect(page.locator("#wizard-question")).toBeVisible();
  expect(await endless()).toEqual([]);
});

const QUEBEC = { forWho: "self", disabilities: ["physical"], disabilityVerified: "yes", ageBand: "19to59", ageGroup: "adult", dtc: "yes", functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"], situation: ["student"] };

test("the federal student grants are not suggested in Quebec, and are elsewhere", async ({ page }) => {
  await gotoReady(page);
  for (const [province, expected] of [["QC", false], ["ON", true]]) {
    const got = await page.evaluate(async ([a, p]) => {
      answers = { ...BLANK(), ...a, province: p }; await ensurePacks([p]);
      return ["csg-disability", "csg-dse"].map((id) => evaluate(BENEFITS.find((b) => b.id === id)).status !== "no");
    }, [QUEBEC, province]);
    expect(got, province).toEqual([expected, expected]);
  }
});

test("French results: headings and labels are French, record text is marked English", async ({ page }) => {
  await gotoReady(page);
  await page.locator("#langBtn").click();
  await page.evaluate(async (a) => { answers = { ...BLANK(), ...a, province: "AB", situation: ["none"] }; await ensurePacks(["AB"]); await ensureRouteFiles("results"); setState("results"); }, QUEBEC);
  const group = page.locator(".result-group-other");
  await expect(group).toBeVisible();
  expect(await page.evaluate(() => [...document.querySelectorAll(".result-group-h, .os-if, .program-kind, .needs-h, .req-count")].filter((el) => el.closest("[lang]").lang !== "fr").map((el) => el.textContent))).toEqual([]);
  for (const text of await group.locator(".os-if").allTextContents()) expect(text).toMatch(/^Si /);
  await expect(group.locator(".cr-name").first()).toHaveAttribute("lang", "en");
  await expect(page.locator(".req-list").first()).toHaveAttribute("lang", "en");
  await expect(page.locator(".lvl-federal").first()).toHaveText("Fédéral");
});

test("Back then Forward keeps an answer edit an edit", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; ensurePacks(["ON"]).then(() => setState("results"))`);
  await page.locator("#changeAnswers").click();
  await page.locator("#yourAnswers [data-edit]").first().click();
  await expect(page.locator("#back")).toHaveText("Cancel");
  // Changed but not finished, then Back and Forward: Cancel still puts it back.
  await page.evaluate(() => applyWizardSelection(STEPS.find((s) => s.key === "disabilities"), "learning"));
  await page.goBack();
  await expect(page.locator("#yourAnswers")).toBeVisible();
  await page.goForward();
  await expect(page.locator("#back")).toHaveText("Cancel");
  await page.locator("#back").click();
  await expect(page.locator("#yourAnswers")).toBeVisible();
  expect(await page.evaluate(() => answers.disabilities)).toEqual(["physical"]);
});

test("Did you mean only offers a search that finds something with the filters on", async ({ page }) => {
  await gotoReady(page);
  const hint = await page.evaluate(async () => {
    await ensurePacks(COVERED_PROVINCES);
    browseQuery = "ontario autism progrm"; const all = browseSuggestion();
    browseLevel = "Federal"; const federal = browseSuggestion(); browseLevel = "all"; browseQuery = "";
    return { all, federal };
  });
  expect(hint).toEqual({ all: "ontario autism program", federal: "" });
});

test("a failed download says so and moves focus to the message", async ({ page }) => {
  await gotoReady(page);
  await page.route("**/data-browse.js*", (route) => route.abort());
  await page.evaluate(() => setState("browse"));
  await expect(page.locator(".render-error h1")).toBeFocused();
  await expect(page.locator("#routeLive")).toHaveText(await page.locator(".render-error h1").textContent());
  await page.unroute("**/data-browse.js*");
  await page.locator("#reRetry").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#app h1").first()).toBeFocused();
  await expect(page.locator(".render-error")).toHaveCount(0);
});

test("Back from a home page guide returns to its card; Read Aloud reads all four amounts", async ({ page }) => {
  await gotoReady(page);
  for (const back of [() => page.locator("#d-back").click(), () => page.goBack()]) {
    await page.locator('[data-start-guide="rdsp"]').click();
    await expect(page.locator("#d-back")).toBeVisible();
    await back();
    await expect(page.locator('[data-start-guide="rdsp"]')).toBeFocused();
    await expect(page.locator('[data-start-guide="rdsp"]')).toBeInViewport();
  }
  // Two distinct home entries: each remembers its own card. In-page Back
  // does not add a third Home entry or reopen the guide on the next Back.
  await page.evaluate(() => { setState("privacy"); setState("landing"); });
  await page.locator('[data-start-guide="cdb-adult"]').click();
  await page.locator("#d-back").click();
  await expect(page.locator('[data-start-guide="cdb-adult"]')).toBeFocused();
  await page.goBack();
  await expect(page.locator("html")).toHaveAttribute("data-view", "privacy");
  await page.goBack();
  await expect(page.locator('[data-start-guide="rdsp"]')).toBeFocused();
  const read = await page.evaluate(() => { buildTtsUnits(); return ttsUnits.map(({ text }) => text.replace(/\s+/g, " ")); });
  for (const amount of ["$204.20", "$290", "$4,500", "$860"]) expect(read.filter((text) => text.includes(amount)).length, amount).toBeGreaterThanOrEqual(1);
});
