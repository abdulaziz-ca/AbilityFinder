const { test, expect } = require("@playwright/test");
const { settleWizardCard } = require("./wizard-helpers");
const { menuGo, showAllPrograms } = require("./app-ready");

const ALBERTA_PROGRAM = /AISH|Alberta Adult Health|Alberta Child Health|AADL|Persons with Developmental Disabilities|Family Support for Children with Disabilities|Disability Related Employment Supports/i;

async function deleteAppStorage(page) {
  await page.goto("/");
  await page.evaluate(async () => {
    localStorage.clear();
    sessionStorage.clear();
    if (window.AbilityFinderDB) await window.AbilityFinderDB.close();
    // `blocked` is NOT a failure. Per the IndexedDB spec it means another connection is
    // still open, so the delete request stays PENDING and fires `success` once they close.
    // The old code rejected on it, which turned a benign self-resolving state into a hard
    // failure — it broke two consecutive CI runs on WebKit, where releasing the handle
    // after close() is evidently not synchronous. Wait for the real outcome instead, and
    // only fail on a bounded timeout, reporting whether `blocked` had fired.
    await new Promise((resolve, reject) => {
      const request = indexedDB.deleteDatabase("abilityfinder");
      let blocked = false;
      const timer = setTimeout(() => {
        reject(new Error(
          `indexedDB.deleteDatabase("abilityfinder") did not complete within 15000ms` +
            (blocked ? " — it fired blocked, so a connection stayed open" : ""),
        ));
      }, 15000);
      const settle = (fn, value) => { clearTimeout(timer); fn(value); };
      request.onsuccess = () => settle(resolve);
      request.onerror = () => settle(reject, request.error);
      request.onblocked = () => { blocked = true; };
    });
  });
  await page.reload();
  await expect(page.locator("#app h1")).toBeVisible();
}

// Every step render animates the card in: `.card` gets `rise 0.5s`, which translateY(10px)s the
// whole card, options included, while `.options` has a matching 10px gap. Playwright decides an
// element is "stable" from two same-valued bounding-box samples, and under load both samples can
// land inside one animation frame — so a click into an unsettled card can be dispatched at stale
// coordinates and fall into the gap BETWEEN two options. Nothing is hit, no change event fires,
// and the wizard sits.
//
// Only FINITE animations are awaited. The page also runs decorative infinite ones (the aurora
// layers and .wiz-mountains drift) whose `finished` promise never resolves; awaiting those would
// hang. The 5000ms race is generous headroom for a starved frame budget, and blowing it now throws
// with the animation names rather than returning as if settled — a silent backstop hid exactly
// the stalls this helper exists to prevent.

const PREFLIGHT_TIMEOUT_MS = 10000;
// Bound a promise that has no native Playwright timeout (page.evaluate) so a browser/CDP
// wedge during pick()'s preflight fails fast with a diagnostic instead of silently eating
// the 90s test budget (ticket #62 follow-up).
function withTimeout(promise, ms, label) {
  let timer;
  return Promise.race([
    Promise.resolve(promise).finally(() => clearTimeout(timer)),
    new Promise((_, reject) => {
      timer = setTimeout(
        () => reject(new Error(`pick preflight (${label}) exceeded ${ms}ms — the browser connection is likely wedged.`)),
        ms,
      );
    }),
  ]);
}


// The optional "already get" step follows the DTC question for adults. These
// walks skip it with Continue (it never blocks), and do nothing for a child.
async function skipReceives(page) {
  const onReceives = await page.evaluate(() => view === "wizard" && (visibleSteps()[stepIndex] || {}).id === "receives");
  if (onReceives) {
    await page.locator("#next").click();
    await page.waitForFunction(() => (visibleSteps()[stepIndex] || {}).id !== "receives");
  }
}

async function pick(page, text) {
  const questionBefore = await page
    .locator("#wizard-question")
    .textContent({ timeout: PREFLIGHT_TIMEOUT_MS })
    .catch(() => null);
  // The wizard is adaptive (skipIf() keys off answers.disabilities) and hasText
  // is a SUBSTRING match, so a stalled advance used to let the next pick() click
  // a plausible-looking option on the WRONG step — surfacing one or two steps
  // later as a zero-match locator that ate the full test timeout. Assert the
  // option belongs to the step actually on screen, so divergence fails HERE.
  const onScreen = await withTimeout(page.evaluate((wanted) => {
    const norm = (s) => String(s).replace(/\s+/g, " ").trim().toLowerCase();
    if (view !== "wizard") return { view };
    const step = visibleSteps()[stepIndex];
    if (!step) return { view, id: null, labels: [] };
    const labels = stepOptions(step).map((o) =>
      typeof o === "object" ? `${optionText(step, o)}${o.sub ? ` ${o.sub}` : ""}` : String(o),
    );
    const optionLabels = [...document.querySelectorAll("label.opt")].filter((el) =>
      norm(el.textContent).includes(norm(wanted)),
    );
    const pairedInput = optionLabels.length === 1
      ? document.getElementById(optionLabels[0].getAttribute("for"))
      : null;
    return {
      view,
      id: step.id,
      labels,
      matches: labels.filter((l) => norm(l).includes(norm(wanted))).length,
      type: step.type,
      alreadySelected: !!(pairedInput && pairedInput.checked),
      question: (document.getElementById("wizard-question") || {}).textContent || null,
    };
  }, text), PREFLIGHT_TIMEOUT_MS, "onScreen step-identity check");
  if (onScreen.view !== "wizard") {
    throw new Error(`pick(${JSON.stringify(text)}): not in the wizard (view="${onScreen.view}")`);
  }
  if (onScreen.matches !== 1) {
    throw new Error(
      `pick(${JSON.stringify(text)}): wizard is on step "${onScreen.id}", whose options are ` +
        `[${onScreen.labels.join(" | ")}] — ${onScreen.matches} of them match. ` +
        `Expected exactly 1. The walk has diverged from the step this pick assumes.`,
    );
  }
  // A single-answer step auto-advances off the radio's change event, so clicking an
  // option that is ALREADY checked fires nothing: goNext never runs and the wizard
  // sits there. That is the one case that could hang, and it is knowable now rather
  // than after a wait — which is why the settle wait below no longer needs a short
  // bound. Multi-answer steps are excluded: re-clicking there legitimately deselects.
  if (onScreen.type !== "multi" && onScreen.alreadySelected) {
    throw new Error(
      `pick(${JSON.stringify(text)}) on step "${onScreen.id}": that option is already ` +
        `selected, so clicking it fires no change event and the wizard will never advance. ` +
        `The walk has already answered this step.`,
    );
  }
  // Settle the card we are about to click into. This pick may follow a direct `#next` click,
  // a `.js-start` click, or a previous pick — only the last of those left the card settled, so
  // waiting here rather than only at the end is what makes every entry path safe.
  await settleWizardCard(page);
  // The bounds in pick() are sequential, not overlapping: the leading settleWizardCard
  // can spend up to ~25s (10s proving the card exists, then 15s in its evaluate), the
  // click can spend 30s, the fatal post-click waitForFunction can then spend 20s, and the
  // trailing settleWizardCard another ~25s. That is ~100s of explicitly bounded phases
  // against a 90s test timeout, which is deliberate: the phases are alternatives in
  // practice, and the aim is that whichever one stalls fails with a diagnostic message
  // instead of a bare test timeout. It is NOT an end-to-end cap on pick().
  //
  // pick()'s preflight is now bounded too (ticket #62 follow-up): the #wizard-question
  // textContent carries an explicit PREFLIGHT_TIMEOUT_MS, and the step-identity
  // page.evaluate — which has no native Playwright timeout — is wrapped in withTimeout()
  // so a browser/CDP wedge during preflight fails fast with a diagnostic instead of
  // silently consuming the 90s test budget. Everything settleWizardCard does was already
  // bounded (it used to open with a bare card.count(), a third un-timed call that a
  // 2026-08-17 review caught and the shared helper in e2e/wizard-helpers.js replaced with
  // a timed waitFor).
  //
  // The adjacent 20s bound does NOT justify this one; they are separate sequential
  // budgets. An earlier revision wrongly argued they were the same, and preserving the
  // review's correction here keeps the next reader from re-deriving that reasoning. The
  // earlier arithmetic also under-counted the path by omitting the trailing settle, and
  // then under-counted each settle by ignoring its existence check.
  //
  // A legitimate click takes only low hundreds of milliseconds locally, while CI is
  // roughly 1.75x slower, so 30s sits far above plausible actionability delay while
  // cutting a genuine stall from 90 silent seconds to about 35 diagnosed ones — 30s
  // for the click plus at most 5s for the bounded diagnostic below. It was 30s only
  // on paper before that diagnostic was bounded: the same wedge that expires the
  // click could hang the evaluate collecting the failure context, taking the whole
  // 90s anyway and losing the message. No job cap is raised and retries: 0 is
  // untouched: this is strictly more patient than the unbounded click it replaces
  // and strictly less patient than the 90s test timeout it stops that click from
  // consuming.
  await page
    .locator(".opt", { hasText: text })
    .click({ timeout: 30000 })
    .catch(async (error) => {
      // WHY bounded: the wedge that makes the click time out can equally hang this
      // diagnostic evaluate, which would consume the rest of the 90s test timeout and
      // destroy the very context the 30s bound exists to capture. 5s is ample for a
      // healthy page and short enough that the failure stays a ~35s diagnosed failure.
      const DIAG_MS = 5000;
      let diagTimer;
      const now = await Promise.race([
        page
          .evaluate(() => ({
          view,
          stepId: (visibleSteps()[stepIndex] || {}).id,
          opts: [...document.querySelectorAll("label.opt")].map((el) =>
            el.textContent.replace(/\s+/g, " ").trim(),
          ),
          }))
          .catch(() => null),
        new Promise((resolve) => {
          diagTimer = setTimeout(() => resolve("timeout"), DIAG_MS);
        }),
      ]).finally(() => clearTimeout(diagTimer));
      const readable = now && now !== "timeout";
      throw new Error(
        `pick(${JSON.stringify(text)}): the click did not land within 30000ms. ` +
          `At expiry the wizard was on step ${JSON.stringify(readable ? now.stepId : undefined)} ` +
          `(view="${readable ? now.view : "unreadable"}") showing [${
            readable ? now.opts.join(" | ") : now === "timeout" ? `diagnostic timed out after ${DIAG_MS}ms — the browser connection is likely wedged` : "unreadable"
          }]. ` +
          `Step at check time was ${JSON.stringify(onScreen.id)}. If those differ, the card ` +
          `re-rendered between the check and the click. Original: ${error.message}`,
      );
    });
  // Single-answer steps auto-advance (goNext on a 150-200 ms timer); multi-answer
  // steps stay put and enable Continue. Wait for whichever actually happens rather
  // than sleeping past the longest timer.
  // Bounded and fatal. The only state that could never resolve — clicking an
  // already-checked radio — is now rejected before the click, so this bound is not
  // a hang guard: it is headroom for a loaded machine, and blowing it is a real
  // failure worth reporting rather than swallowing. A stall was observed here on a
  // full-suite run, which the old swallowed 3s bound had been hiding.
  await page
    .waitForFunction(
      (prev) => {
        const question = document.getElementById("wizard-question");
        const next = document.getElementById("next");
        if (!question) return true; // left the wizard entirely (e.g. results)
        if (question.textContent !== prev) return true; // auto-advanced
        return !!next && /Continue/.test(next.textContent || "") && !next.disabled;
      },
      questionBefore,
      { timeout: 20000 },
    )
    .catch(() => {
      throw new Error(
        `pick(${JSON.stringify(text)}) on step "${onScreen.id}": the wizard did not settle ` +
          `within 20000ms — it neither auto-advanced past ${JSON.stringify(questionBefore)} nor ` +
          `enabled a Continue button. The click landed but fired no change event, or goNext stalled.`,
      );
    });
  // Settles the card that this advance just rendered, which protects a following direct
  // `#next` click — those do not go through pick() and have no wait of their own.
  await settleWizardCard(page);
}

async function enterAge(page, age) {
  const label = age < 6 ? "Younger than 6"
    : age < 12 ? "6 to 11"
      : age < 16 ? "12 to 15"
        : age < 18 ? "16 to 17"
          : age === 18 ? "18"
            : age < 60 ? "19 to 59"
              : age < 65 ? "60 to 64" : "65 or older";
  await pick(page, label);
}

async function completeBcWizard(page, forWho = "Myself") {
  await page.locator(".js-start").first().click();
  await pick(page, forWho);
  await pick(page, "Something else / not listed");
  await page.locator("#next").click();
  await enterAge(page, forWho === "Myself" ? 34 : 9);
  await pick(page, "Yes, it is documented");
  await pick(page, forWho === "Myself" ? "None of these" : "Has very high or complex developmental support needs");
  await page.locator("#next").click();
  await pick(page, "British Columbia");
  await pick(page, "Yes");
  await pick(page, "None of these");
  await pick(page, "None of these");
  await page.locator("#next").click();
  await pick(page, "Yes");
  await pick(page, "No, not yet");
  await skipReceives(page);
  await pick(page, forWho === "Myself" ? "None of these" : "In elementary school");
  await page.locator("#next").click();
  await pick(page, "Lower income");
  await page.locator("#selInput").selectOption("Vancouver");
  await page.locator("#next").click();
  await expect(page.locator(".results-head")).toBeVisible();
}

test.beforeEach(async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await deleteAppStorage(page);
});

test("BC residents receive BC and federal results without Alberta programs", async ({ page }) => {
  await completeBcWizard(page);
  const matched = page.locator(".benefits-grid");
  await expect(matched.getByRole("heading", { name: "Fair PharmaCare", exact: true })).toHaveCount(1);
  await expect(matched.locator("h3").filter({ hasText: ALBERTA_PROGRAM })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "Leisure Access Program (LAP)", exact: true })).toHaveCount(1);
  await expect(matched.getByRole("heading", { name: "Local transit & recreation discounts", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "Autism Funding: Under Age 6", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "BC Children and Youth Disability Benefit", exact: true })).toHaveCount(0);
});

test("BC child journey reaches child disability programs", async ({ page }) => {
  await completeBcWizard(page, "My child");
  const matched = page.locator(".benefits-grid");
  await expect(matched.getByRole("heading", { name: "BC Children and Youth Disability Benefit", exact: true })).toHaveCount(1);
  await expect(matched.getByRole("heading", { name: "Autism Funding: Under Age 6", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "Autism Funding: Ages 6-18", exact: true })).toHaveCount(0);
  await expect(matched.locator("h3").filter({ hasText: ALBERTA_PROGRAM })).toHaveCount(0);
  await expect(page.locator('[data-result-grant="variety-bc"]')).toBeVisible();
  await expect(page.locator('[data-result-grant="cknw-kids-fund"]')).toBeVisible();
  await expect(page.locator('[data-result-grant="variety-ab"]')).toHaveCount(0);
  await expect(page.locator(".program-kind", { hasText: "Charitable fund" }).first()).toBeVisible();
  const schoolSupport = page.locator(".support-section", { hasText: "Prepare for a school support meeting" });
  await schoolSupport.locator("summary").click();
  await expect(schoolSupport.locator(".support-card", { hasText: "Prepare for a school support meeting" })).toBeVisible();
  await expect(page.getByRole("heading", { name: "Disability Alliance BC" }).first()).toBeVisible();
  await expect(page.getByRole("heading", { name: "Voice of Albertans with Disabilities (VAD)" })).toHaveCount(0);
});

test("BC directories show BC resources and keep Alberta entries out", async ({ page }) => {
  await completeBcWizard(page);
  await menuGo(page, "grants");
  await expect(page.locator('[data-grant-id="variety-bc"]')).toBeVisible();
  await expect(page.locator('[data-grant-id="cp-cares"]')).toHaveCount(0);
  await page.locator("[data-grants-back]").first().click();
  await menuGo(page, "organizations");
  await expect(page.locator('[data-org-id="dabc"]')).toBeVisible();
  await expect(page.locator('[data-org-id="vad"]')).toHaveCount(0);
  await page.locator("[data-orgs-back]").first().click();
  await expect(page.locator(".site-footer")).toHaveCSS("text-align", "center");
  await expect(page.locator(".site-footer")).toHaveCSS("align-items", "center");
});

test("BC adult post-secondary answers exclude child and unrelated work programs", async ({ page }) => {
  await page.locator(".js-start").first().click();
  await pick(page, "Myself");
  await pick(page, "Learning disability");
  await page.locator("#next").click();
  await enterAge(page, 22);
  await pick(page, "Yes, it is documented");
  await pick(page, "None of these");
  await page.locator("#next").click();
  await pick(page, "British Columbia");
  await pick(page, "Yes");
  await pick(page, "None of these");
  await pick(page, "None of these");
  await page.locator("#next").click();
  await pick(page, "Yes");
  await pick(page, "No, not yet");
  await skipReceives(page);
  await pick(page, "In post-secondary school");
  await page.locator("#next").click();
  await pick(page, "Middle income");
  await page.locator("#selInput").selectOption("Vancouver");
  await page.locator("#next").click();

  const matched = page.locator(".benefits-grid");
  await expect(matched.getByRole("heading", { name: "B.C. Access Grant for Students with Disabilities", exact: true })).toHaveCount(1);
  await expect(matched.getByRole("heading", { name: "Learning Disability Assessment Bursary", exact: true })).toHaveCount(1);
  await expect(matched.getByRole("heading", { name: "Autism Funding: Under Age 6", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "BC Children and Youth Disability Benefit", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "Work-Able Accessible Employment Program (BC Public Service)", exact: true })).toHaveCount(0);
  // BC-BC-14: WorkBC officially covers final-year post-secondary students with
  // disabilities, so the card is shown with a "confirm which route applies"
  // step rather than hidden. It can never reach "ready".
  await expect(matched.getByRole("heading", { name: "WorkBC Employment Services", exact: true })).toHaveCount(1);
  await expect(matched.locator(".program-kind", { hasText: "Government grant/bursary" }).first()).toBeVisible();
  await expect(page.locator('[data-result-grant="variety-bc"]')).toHaveCount(0);
});

test("Alberta adult post-secondary answers exclude child programs", async ({ page }) => {
  await page.locator(".js-start").first().click();
  await pick(page, "Myself");
  await pick(page, "Learning disability");
  await page.locator("#next").click();
  await enterAge(page, 22);
  await pick(page, "Yes, it is documented");
  await pick(page, "None of these");
  await page.locator("#next").click();
  await pick(page, "Alberta");
  await pick(page, "Yes");
  await pick(page, "No, not yet");
  await skipReceives(page);
  await pick(page, "In post-secondary school");
  await page.locator("#next").click();
  await pick(page, "Middle income");
  await page.locator("#selInput").selectOption("Calgary");
  await page.locator("#next").click();

  const matched = page.locator(".benefits-grid");
  await expect(matched.getByRole("heading", { name: "Canada Student Grant for Students with Disabilities", exact: true })).toHaveCount(1);
  await expect(matched.getByRole("heading", { name: "Family Support for Children with Disabilities (FSCD)", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "Child Disability Benefit", exact: true })).toHaveCount(0);
  await expect(matched.getByRole("heading", { name: "Alberta Child Health Benefit", exact: true })).toHaveCount(0);
});

// Split from one looping test: five full wizard walks in a single test made it
// the longest in the suite and it timed out under CI and matrix load. Separate
// tests keep each walk well inside the budget and name the failing age case.
const schoolChoiceCases = [
  { age: 4, expected: ["In child care or preschool"] },
  { age: 9, expected: ["In elementary school"] },
  { age: 14, expected: ["In junior high or high school"] },
  { age: 17, expected: ["In junior high or high school"] },
  { age: 18, expected: ["In junior high or high school", "In post-secondary school"] },
];

for (const item of schoolChoiceCases) {
  test(`age ${item.age} receives age-appropriate regular-school choices`, async ({ page }) => {
    await page.locator(".js-start").first().click();
    await pick(page, "My child");
    await pick(page, "Something else / not listed");
    await page.locator("#next").click();
    await enterAge(page, item.age);
    await pick(page, "Yes, it is documented");
    await pick(page, "None of these");
    await page.locator("#next").click();
    await pick(page, "Alberta");
    await pick(page, "Yes");
    await pick(page, "No, not yet");
    await skipReceives(page);

    for (const label of item.expected) {
      await expect(page.getByRole("checkbox", { name: label, exact: true })).toBeVisible();
    }
    if (item.age !== 18) {
      await expect(page.getByRole("checkbox", { name: "In post-secondary school", exact: true })).toHaveCount(0);
    }
  });
}

test("age question uses eight tap targets and no typed field", async ({ page }) => {
  await page.locator(".js-start").first().click();
  await pick(page, "Myself");
  await pick(page, "Something else / not listed");
  await page.locator("#next").click();

  await expect(page.locator("#numberInput")).toHaveCount(0);
  await expect(page.locator(".options .opt")).toHaveCount(8);
  await expect(page.getByRole("radio", { name: /Younger than 6/ })).toBeVisible();
  await expect(page.getByRole("radio", { name: /65 or older/ })).toBeVisible();
  await pick(page, "18");
  await expect(page.getByRole("heading", { name: /documented your disability/i })).toBeVisible();
});

test("one-step-away guide uses a compact direct-action card without clipping", async ({ page }) => {
  await completeBcWizard(page);
  await page.evaluate(() => {
    answers.msp = "unknown";
    setState("detail", { detailId: "bc-fair-pharmacare" });
  });

  const card = page.locator(".side-card");
  await expect(card.getByRole("heading", { name: "Requirements to check", exact: true })).toBeVisible();
  await expect(card.locator('.req-group .req-cue')).toHaveText("Check your Medical Services Plan enrolment");
  await card.locator('.req-full summary').click();
  await expect(card.getByText("Confirm B.C. Medical Services Plan enrolment first.", { exact: true })).toBeVisible();
  await expect(card.getByRole("link", { name: /Check or apply for MSP/ })).toHaveAttribute("href", /eligibility-and-enrolment/);
  await expect(page.locator(".detail .g-facts dt").first()).toHaveText("What you get");

  for (const width of [1280, 320]) {
    await page.setViewportSize({ width, height: 800 });
    const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(overflow).toBeLessThanOrEqual(1);
    const clipped = await card.evaluate((element) => element.scrollHeight > element.clientHeight + 1);
    expect(clipped).toBe(false);
  }
});

test("every uncertainty choice has contextual help and returns to its question", async ({ page }) => {
  const openHelpAndReturn = async (title) => {
    await expect(page.locator("#sideNote")).toBeVisible();
    await page.locator("#sideNote").click();
    await expect(page.getByRole("heading", { name: title, exact: true })).toBeVisible();
    await page.locator("#hp-back").click();
    await expect(page.locator("#sideNote")).toBeVisible();
  };

  await page.locator(".js-start").first().click();
  await pick(page, "My child");
  await pick(page, "Autism spectrum");
  await page.locator("#next").click();
  await enterAge(page, 9);

  await openHelpAndReturn("What “documented” means here");
  await pick(page, "Yes, it is documented");
  await openHelpAndReturn("How to tell whether the diagnosis meets B.C. standards");
  await pick(page, "Yes");
  await pick(page, "Yes, it began in childhood");
  await openHelpAndReturn("Choose what is true in everyday life");
  await pick(page, "None of these");
  await page.locator("#next").click();
  await pick(page, "British Columbia");
  await openHelpAndReturn("How to check MSP enrolment");
  await pick(page, "I'm not sure");
  await openHelpAndReturn("PWD, disability assistance and other statuses");
  await pick(page, "I'm not sure");
  await openHelpAndReturn("What the ownership and graduation choices mean");
  await pick(page, "I'm not sure");
  await page.locator("#next").click();
  await pick(page, "Yes");
  await openHelpAndReturn("How to tell if you have the DTC");
});

test("the BC Browse chip includes provincial and local BC programs, not federal programs", async ({ page }) => {
  await page.locator(".js-browse").first().click();
  await page.locator('[data-blevel="British Columbia"]').click();
  await showAllPrograms(page);
  const levels = page.locator("#browseResults .tag.lvl");
  await expect(levels.filter({ hasText: /^British Columbia$/ }).first()).toBeVisible();
  await expect(levels.filter({ hasText: /^Vancouver$/ }).first()).toBeVisible();
  await expect(levels.filter({ hasText: /^(Federal|Alberta|Calgary)$/ })).toHaveCount(0);

  await page.locator('[data-blevel="local"]').click();
  await showAllPrograms(page);
  await expect(page.locator("#browseResults .tag.lvl").filter({ hasText: /^Vancouver$/ })).toBeVisible();
  await expect(page.locator("#browseResults .tag.lvl", { hasText: /^(Federal|Alberta|British Columbia)$/ })).toHaveCount(0);
});

test("impact page includes both provinces and all listed municipalities", async ({ page }) => {
  await menuGo(page, "impact");
  await expect(page.locator(".impact-page")).toBeVisible();
  const expectedMunicipalities = await page.evaluate(() => localProgramAreas().length);
  const municipalityMetric = page.locator(".impact-metric", { hasText: "municipalities with local programs" });
  await expect(municipalityMetric.locator("strong")).toHaveText(String(expectedMunicipalities));
  await expect(page.locator('.impact-levels span', { hasText: "provincial" }).locator("b")).not.toHaveText("0");
});

test("footer and accessibility controls reflow at a 320px viewport", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 320, height: 800 });
  await page.emulateMedia({ colorScheme: "light", reducedMotion: "reduce" });
  await page.locator("#a11yFab").click();
  await page.locator('[data-toggle="contrast"]').click();
  await page.locator('[data-toggle="motion"]').click();
  await expect(page.locator("body")).toHaveClass(/a11y-contrast/);
  await expect(page.locator("body")).toHaveClass(/a11y-nomotion/);
  await page.locator("#a11yClose").click();
  await expect(page.locator("#a11yFab")).toBeFocused();
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab"); // Safari needs Option for buttons
  await expect(page.locator(":focus")).toBeVisible();
  const overflow = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(overflow).toBeLessThanOrEqual(1);
  await expect(page.locator(".site-footer")).toHaveCSS("text-align", "center");
  await expect(page.locator(".disclaimer")).toHaveCSS("text-align", "center");
  const disclaimerCenterOffset = await page.locator(".disclaimer").evaluate((element) => {
    const box = element.getBoundingClientRect();
    return Math.abs((box.left + box.right) / 2 - document.documentElement.clientWidth / 2);
  });
  expect(disclaimerCenterOffset).toBeLessThanOrEqual(1);
});
