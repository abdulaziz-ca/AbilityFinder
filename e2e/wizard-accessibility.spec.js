const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");
const { settleWizardCard } = require("./wizard-helpers");

// Every step render animates the card in: `.card` gets `rise 0.5s`, which translateY(10px)s the
// whole card, options and #next included, while `.options` has a matching 10px gap. Playwright
// decides an element is "stable" from two same-valued bounding-box samples, and under load both
// samples can land inside one animation frame — so a click into an unsettled card can be
// dispatched at stale coordinates and hit nothing. Measured for this spec: at the moment the
// #next click fires, the animation is still running ~100ms into its 500ms.
//
// Only FINITE animations are awaited. The page also runs decorative infinite ones (the aurora
// layers and .wiz-mountains drift) whose `finished` promise never resolves; awaiting those would
// hang. The 5000ms race is generous headroom for a starved frame budget, and blowing it now throws
// with the animation names rather than returning as if settled — a silent backstop hid exactly
// the stalls this helper exists to prevent.

test("wizard exposes native choice state, preserves multi-select focus, and focuses each new question", async ({ page }) => {
  await page.goto("/");
  await page.locator(".js-start").first().click();

  const question = page.locator("#wizard-question");
  await expect(question).toBeFocused();
  await expect(page.locator(".wizard-options-fieldset legend")).toHaveText(
    "Who are we finding benefits for?"
  );

  const firstStepChoices = page.getByRole("radio");
  await expect(firstStepChoices).toHaveCount(3);
  await expect(page.getByRole("radio", { name: "Myself" })).not.toBeChecked();
  await expect(page.locator(".wizard-choice[type=radio][name='wizard-forWho']")).toHaveCount(3);

  await settleWizardCard(page);
  await page.locator(".opt", { hasText: "Myself" }).click();
  await expect(question).toContainText("Which of these apply");
  await expect(question).toBeFocused();

  const autism = page.getByRole("checkbox", { name: "Autism spectrum" });
  await autism.focus();
  await page.keyboard.press("Space");
  await expect(autism).toBeChecked();
  await expect(autism).toBeFocused();
  await expect(page.locator(`label[for="${await autism.getAttribute("id")}"]`)).toHaveClass(/selected/);
  await expect(page.locator("#next")).toBeEnabled();

  const physical = page.getByRole("checkbox", { name: "Physical / mobility" });
  await physical.focus();
  await page.keyboard.press("Space");
  await expect(physical).toBeChecked();
  await expect(physical).toBeFocused();
  await expect(autism).toBeChecked();

  await settleWizardCard(page);
  await page.locator("#next").click();
  await expect(question).not.toContainText("Which of these apply");
  await expect(question).toBeFocused();
});

test("route navigation updates title, announces the view, and is not a persistent live region", async ({ page }) => {
  await page.goto("/");

  await expect(page.locator("#app")).not.toHaveAttribute("aria-live", /.*/);
  await expect(page.locator("#routeLive")).toHaveCount(1);

  await page.locator(".js-start").first().click();

  const heading = page.locator("#wizard-question");
  const label = (await heading.textContent()).replace(/\s+/g, " ").trim();
  await expect(page).toHaveTitle(/· AbilityFinder$/);
  await expect(page).toHaveTitle(`${label} · AbilityFinder`);
  await expect(page.locator("#routeLive")).not.toBeEmpty();
});

test("Back and Next sit on the bottom edge on every question and never cover the last answer", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const seen = {};
  for (const [width, height] of [[320, 640], [375, 740], [768, 1024], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    for (let step = 0; step < await page.evaluate(() => { answers = { ...BLANK(), forWho: "self", disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", province: "AB" }; return visibleSteps().length; }); step++) {
      await page.evaluate((stepIndex) => { answers = { ...BLANK(), forWho: "self", disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", province: "AB" }; setState("wizard", { stepIndex }); }, step);
      const top = await page.evaluate(() => {
        const bar = document.querySelector(".nav-row").getBoundingClientRect();
        if (Math.abs(bar.bottom - innerHeight) > 1 || bar.width !== document.documentElement.clientWidth) return -1;
        const last = [...document.querySelectorAll(".opt, #selInput")].at(-1);
        scrollTo(0, document.documentElement.scrollHeight);
        const covered = last.getBoundingClientRect().bottom > bar.top;
        const next = document.getElementById("next").getBoundingClientRect(), back = document.getElementById("back").getBoundingClientRect();
        const reachable = document.elementFromPoint(next.x + next.width / 2, next.y + next.height / 2)?.closest(".nav-row");
        const clash = [...document.querySelectorAll("#askFab, #a11yFab")].some((el) => { const r = el.getBoundingClientRect(); return r.width && r.bottom > bar.top; });
        return covered || !reachable || clash || back.right >= next.left || next.height < 44 ? -2 : Math.round(next.top);
      });
      expect(top, `${width}px question ${step}`).toBeGreaterThan(0);
      expect(seen[width] ??= top).toBe(top);
    }
  }
  // Sideways phone: a pinned bar would cover the answers, so it follows them.
  await page.evaluate(() => setState("wizard", { stepIndex: 0 }));
  for (const width of [740, 844, 932, 1280]) {
    await page.setViewportSize({ width, height: 400 });
    await expect(page.locator(".nav-row")).toHaveCSS("position", "static");
    const box = await page.evaluate(() => { const r = (q) => document.querySelector(q).getBoundingClientRect(); return { below: r(".nav-row").top - [...document.querySelectorAll(".opt")].at(-1).getBoundingClientRect().bottom, gap: r("#next").left - r("#back").right, next: r("#next").width, inside: r(".wizard-card").right - r("#next").right }; });
    expect(box.below, `${width}px`).toBeGreaterThanOrEqual(0);
    expect(box.gap).toBeGreaterThanOrEqual(12);
    expect(box.next).toBeGreaterThan(110);
    expect(Math.abs(box.inside)).toBeLessThan(2);
  }
});

const FULL_EDIT = { forWho: "self", disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", disabilityVerified: "yes", canWalkFar: true, functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"], situation: ["none"], province: "ON", citizenPR: true, dtc: "no", income: "low", city: "Toronto" };

test("choosing or tabbing to an answer keeps it in view", async ({ page, browserName }) => {
  await gotoReady(page);
  for (const [width, height] of [[375, 700], [1000, 800], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.evaluate(() => { answers = BLANK(); setState("landing"); setState("wizard", { stepIndex: 1 }); });
    await settleWizardCard(page);
    const last = page.locator(".opt").last();
    await last.scrollIntoViewIfNeeded();
    await page.evaluate(() => window.scrollBy({ top: 200, behavior: "instant" }));
    const before = await page.evaluate(() => scrollY);
    await last.click();
    await expect(page.locator(".wizard-choice").last()).toBeChecked();
    expect(Math.abs(await page.evaluate(() => scrollY) - before), `click at ${width}px`).toBeLessThan(40);
    await page.locator(".wizard-choice").first().focus();
    const count = await page.locator(".wizard-choice").count();
    for (let i = 1; i < count; i++) {
      await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab"); // Safari needs Option for checkboxes
      const seen = await page.evaluate(() => {
        const r = document.activeElement.nextElementSibling.getBoundingClientRect();
        return { choice: document.activeElement.matches(".wizard-choice"), top: r.top - document.querySelector(".nav").getBoundingClientRect().bottom, bottom: document.querySelector(".nav-row").getBoundingClientRect().top - r.bottom };
      });
      expect(seen.choice).toBe(true);
      expect(seen.top, `answer ${i + 1} at ${width}px`).toBeGreaterThanOrEqual(-1);
      expect(seen.bottom, `answer ${i + 1} at ${width}px`).toBeGreaterThanOrEqual(-1);
    }
  }
});

test("Cancel puts the answer back, Done keeps the change", async ({ page }) => {
  await gotoReady(page);
  for (const [button, kept] of [["#back", ["physical"]], ["#next", ["physical", "learning"]]]) {
    await page.evaluate((a) => { answers = { ...BLANK(), ...structuredClone(a) }; setState("results"); }, FULL_EDIT);
    await page.locator("#changeAnswers").click();
    await page.evaluate(() => document.querySelectorAll("#yourAnswers [data-edit]")[visibleSteps().findIndex((s) => s.key === "disabilities")].click());
    await settleWizardCard(page);
    await page.locator(`.wizard-choice[data-value='"learning"'] + .opt`).click();
    await page.locator(button).click();
    // A new condition can bring up a question of its own, so Done may go there first.
    if (button === "#back") await expect(page.locator("#yourAnswers")).toBeVisible();
    expect(await page.evaluate(() => answers.disabilities)).toEqual(kept);
  }
});

test("large text and short windows keep the answers, buttons and display panel reachable", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate((a) => { answers = { ...BLANK(), ...a }; LANG = "fr"; applyStaticI18n(); document.documentElement.style.fontSize = "200%"; }, FULL_EDIT);
  await page.setViewportSize({ width: 320, height: 700 });
  for (let step = 0; step < await page.evaluate(() => visibleSteps().length); step++) {
    await page.evaluate((stepIndex) => setState("wizard", { stepIndex }), step);
    expect(await page.evaluate(() => [...document.querySelectorAll(".opt, .nav-row-in .btn")].filter((el) => el.getBoundingClientRect().right > innerWidth).map((el) => el.textContent.trim())), `question ${step + 1}`).toEqual([]);
  }
  await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  for (const [width, height] of [[844, 390], [1440, 500], [1440, 900]]) {
    await page.setViewportSize({ width, height });
    await page.locator("#a11yFab").click();
    const box = await page.locator("#a11yPanel").boundingBox();
    expect(box.y, `${width}x${height}`).toBeGreaterThanOrEqual(0);
    await page.locator("#a11yClose").click();
    await page.locator("#askFab").click();
    // Filled to its limit, as with a long chat or large text.
    const top = await page.evaluate(() => { const p = document.getElementById("askPanel"); p.style.minHeight = getComputedStyle(p).maxHeight; const y = p.getBoundingClientRect().top; p.style.minHeight = ""; return y; });
    expect(top, `Ask at ${width}x${height}`).toBeGreaterThanOrEqual(0);
    await page.locator("#askClose").click();
  }
});
