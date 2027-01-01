const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

// Safari/WebKit only tabs between form controls unless the user turns on Full
// Keyboard Access; links and buttons are skipped. That is engine policy, not a
// defect in this app, so probe the behaviour rather than hardcoding a browser
// name — a Safari with Full Keyboard Access enabled should run these assertions.
async function tabReachesButtonsAndLinks(page) {
  await page.evaluate(() => document.body.focus());
  await page.keyboard.press("Tab");
  return page.evaluate(() => {
    const a = document.activeElement;
    return !!a && (a.tagName === "A" || a.tagName === "BUTTON");
  });
}

// Give A11Y-03 an explicit focus origin before asserting where Tab lands, and make a
// failure say WHAT had focus instead of only that the skip link did not.
//
// THE MECHANISM BEHIND #198 IS NOT PROVEN. Read this before trusting the fix.
//
// An earlier version of this comment claimed a parser race: that Tab was landing before
// the document was ready. That explanation is WRONG, and the correction matters because
// someone will otherwise stop looking. page.goto() defaults to waiting for "load", so
// readyState is already "complete" when the Tab is pressed, and #skipLink is static
// markup (public/index.html:43) rather than rendered by app.js. The measurement offered
// as proof used waitUntil:"commit", a state this test never enters — it varied the
// navigation timing and the focus setup at the same time and isolated neither.
//
// What is actually established, holding navigation at the real default and varying ONLY
// the focus setup, on firefox:
//
//   without body.focus(), idle          40/40 landed on #skipLink
//   with    body.focus(), idle          40/40
//   without body.focus(), under load    40/40
//   with    body.focus(), under load    40/40
//
// So the CI failure did NOT reproduce locally, and this change shows no measurable
// effect on the path the test actually takes. It is defensible on its own terms — it
// removes a real inconsistency, since tabReachesButtonsAndLinks() above always
// establishes an origin with document.body.focus() and this assertion did not — but it
// is NOT demonstrated to fix the two CI failures, and #198 stays open for that reason.
//
// The durable value here is the diagnostic below. The two existing captures could prove
// #skipLink was not focused but not what was; the next occurrence will name it.
//
// Constraints kept: retries stays 0 (#63), no sleep was added, no timeout was raised,
// and the assertion is not weakened — "first focusable element" is a claim about tabbing
// from the start of a settled document, so establishing that origin is the precondition
// the claim needs. A focusable element ahead of the skip link still fails the test.
//
// KNOWN LIMIT of normalizing focus: if application code ever moved focus during startup,
// body.focus() would overwrite that and hide it. No such startup focus exists today, and
// that would be a different assertion (initial focus, not first tab stop) — but if this
// test ever starts passing while real keyboard users report trouble, suspect this line.
async function settleFocusOrigin(page) {
  // Redundant under page.goto's default "load" wait, and kept deliberately as an
  // explicit precondition rather than an implicit dependency on that default. It is
  // NOT the fix; the body.focus() below is the only behavioural change.
  await page.waitForFunction(
    () => document.readyState === "complete" && !!document.getElementById("skipLink")
  );
  await page.evaluate(() => document.body.focus());
}

// NOTE the timing: this snapshot is taken immediately after the Tab keypress, BEFORE
// toBeFocused() opens its retry window. That is deliberate — what Tab actually produced
// is the informative moment — but it means the message describes t=0, not the state
// after the retries expired. If those two ever disagree, that disagreement is the
// finding.
async function describeActiveElement(page) {
  return page.evaluate(() => {
    const a = document.activeElement;
    if (!a) return "activeElement=null";
    return `activeElement=<${a.tagName.toLowerCase()}${a.id ? "#" + a.id : ""}${
      a.className && typeof a.className === "string" ? "." + a.className.trim().split(/\s+/).join(".") : ""
    }> readyState=${document.readyState} hasFocus=${document.hasFocus()}`;
  });
}

// No per-file timeout override. A hardcoded 5s cap lived here from when the
// suite was Chromium-only on a dev machine; it failed as soon as WebKit ran on a
// 2-vCPU CI runner, where the same work takes several times longer. These tests
// are not testing speed, so they inherit the global budget (45s locally, 90s on
// CI) instead of asserting an arbitrary one.

test("A11Y-03: skip link is first focusable, visible on focus, and moves focus to main", async ({ page }) => {
  await gotoReady(page);
  const skip = page.locator("#skipLink");

  // Engine-specific: only assert Tab lands on it where the engine tabs to links.
  if (await tabReachesButtonsAndLinks(page)) {
    await gotoReady(page);
    await settleFocusOrigin(page);
    await page.keyboard.press("Tab");
    await expect(skip, `Tab from a settled page should focus #skipLink, but ${await describeActiveElement(page)}`)
      .toBeFocused();
  }

  // Engine-agnostic product claims, asserted everywhere:
  // it is the first focusable element in DOM order,
  await expect(
    page.locator("a[href], button, input, select, textarea, [tabindex]:not([tabindex=\"-1\"])").first()
  ).toHaveAttribute("id", "skipLink");
  // it becomes visible when focused,
  await skip.focus();
  await expect(skip).toBeInViewport();
  // and activating it moves focus to main.
  await skip.press("Enter");
  await expect(page.locator("#app")).toBeFocused();
});

test("A11Y-03: accessibility dialog is modal (focus, trap, Escape, restore, inert)", async ({ page }) => {
  await gotoReady(page);
  const tabsToButtonsAndLinks = await tabReachesButtonsAndLinks(page);
  await gotoReady(page);
  const fab = page.locator("#a11yFab");
  const panel = page.locator("#a11yPanel");
  await fab.focus();
  await fab.press("Enter");
  await expect(panel).toBeVisible();
  await expect(panel).toHaveAttribute("aria-modal", "true");
  // initial focus is inside the panel
  expect(await page.evaluate(() => !!(document.activeElement && document.activeElement.closest("#a11yPanel")))).toBe(true);
  // background is inert
  await expect(page.locator("#app")).toHaveAttribute("inert", "");
  if (tabsToButtonsAndLinks) {
    // Tab stays trapped inside the panel
    for (let i = 0; i < 12; i++) {
      await page.keyboard.press("Tab");
      expect(await page.evaluate(() => !!(document.activeElement && document.activeElement.closest("#a11yPanel")))).toBe(true);
    }
    // Shift+Tab also stays trapped
    await page.keyboard.press("Shift+Tab");
    expect(await page.evaluate(() => !!(document.activeElement && document.activeElement.closest("#a11yPanel")))).toBe(true);
  }
  // Escape closes, restores focus to the opener, removes inert
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(fab).toBeFocused();
  await expect(page.locator("#app")).not.toHaveAttribute("inert", /.*/);
});

test("A11Y-03: feedback empty submit marks invalid, associates + announces, preserves + recovers", async ({ page }) => {
  await gotoReady(page);
  const msg = page.locator("#fb-msg");
  await expect(msg).toHaveAttribute("aria-describedby", "fb-status");
  await expect(page.locator("#fb-status")).toHaveAttribute("role", "status");
  await expect(page.locator("#fb-status")).toHaveAttribute("aria-live", "polite");
  await page.locator("#fb-send").click(); // empty message
  await expect(msg).toHaveAttribute("aria-invalid", "true");
  await expect(msg).toBeFocused();
  await expect(page.locator("#fb-status")).not.toBeEmpty();
  // recovery: valid message + successful submit clears invalid and message
  await msg.fill("Please fix a link.");
  await expect(msg).toHaveValue("Please fix a link."); // text preserved through the flow
  await page.route("**/api/feedback", (r) => r.fulfill({ status: 200, contentType: "application/json", body: JSON.stringify({ ok: true }) }));
  await page.locator("#fb-send").click();
  await expect(msg).toHaveAttribute("aria-invalid", "false");
});

test("A11Y-05: OS reduced-motion suppresses motion equivalently to in-app no-motion", async ({ page }) => {
  const probe = () => page.evaluate(() => { const el = document.querySelector(".ask-fab") || document.body; const cs = getComputedStyle(el); return { anim: cs.animationName, tdur: cs.transitionDuration }; });
  // OS setting
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const os = await probe();
  expect(os.anim === "none" && os.tdur === "0s").toBe(true);
  // in-app setting (no OS preference)
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.reload();
  await page.locator("#a11yFab").click();
  await page.locator("[data-toggle=\"motion\"]").click();
  const inApp = await probe();
  expect(inApp.anim === "none" && inApp.tdur === "0s").toBe(true);
});

const tile = (page, key) => page.locator(`#a11yPanel [data-toggle="${key}"]`);

async function expectDisplay(page, guide = false) {
  const paragraph = page.locator(guide ? ".detail-lede" : ".hero-sub").first();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(255, 255, 255)");
  await expect(page.locator("body")).toHaveCSS("color", "rgb(0, 0, 0)");
  await expect(page.locator("html")).toHaveCSS("font-size", "25.6px");
  await expect(page.locator("html")).toHaveCSS("filter", "saturate(0)");
  const [size, line, letter, word] = await paragraph.evaluate((el) => {
    const style = getComputedStyle(el);
    return [style.fontSize, style.lineHeight, style.letterSpacing, style.wordSpacing].map(parseFloat);
  });
  expect(line / size).toBeCloseTo(2);
  expect(letter / size).toBeCloseTo(0.12);
  expect(word / size).toBeCloseTo(0.16);
  await expect(paragraph).toHaveCSS("text-align", "left");
  await expect(paragraph).toHaveCSS("font-family", /^Verdana, Tahoma/);
  await expect(paragraph).toHaveCSS("animation-name", "none");
  const link = page.locator("a.brand").first();
  await expect(link).toHaveCSS("text-decoration-line", "underline");
  await expect(link).toHaveCSS("cursor", /data:image\/svg/);
  await expect(page.locator("#readingGuide")).toBeVisible();
  if (guide) {
    await expect(page.locator(".nav-right a").first()).toHaveCSS("color", "rgb(18, 53, 138)");
    await expect.poll(() => page.locator(".detail-hero").evaluate((el) => getComputedStyle(el, "::before").display)).toBe("none");
  } else {
    await expect(page.locator(".v2-marquee")).toBeHidden();
    await expect(page.locator(".v2-sources p")).toBeVisible();
    await expect(page.locator(".v2-sources p")).toHaveCSS("text-align", "left");
    await expect(page.locator(".bx-win").first()).toBeHidden();
  }
}

test("the display tiles apply together, survive reload, reach static guides, and reset", async ({ page }) => {
  await gotoReady(page);
  await page.setViewportSize({ width: 1280, height: 900 });
  await page.locator("#a11yFab").click();
  const contrast = tile(page, "contrast");
  await contrast.click();
  await expect(page.locator("body")).toHaveCSS("background-color", "rgb(0, 0, 0)");
  await expect(contrast).toHaveAccessibleName("Contrast: Dark high contrast");
  await expect(contrast.locator(".a11y-check")).toBeVisible();
  await expect(contrast.locator(".filled")).toHaveCount(1);
  await contrast.click();
  await expect(page.locator("#a11yStatus")).toHaveText("Contrast: Light high contrast");
  await expect(contrast.locator(".filled")).toHaveCount(2);
  await tile(page, "colour").click();
  await expect(page.locator("html")).toHaveCSS("filter", "saturate(0.55)");
  await tile(page, "colour").click();
  const font = tile(page, "fontScale");
  for (const level of ["Large", "Larger", "Largest"]) {
    await font.click();
    await expect(font).toHaveAccessibleName(`Bigger text: ${level}`);
  }
  for (const key of ["spacing", "lineHeight"]) {
    await tile(page, key).click();
    await tile(page, key).click();
  }
  for (const key of ["links", "motion", "decoration", "easyFont", "cursor", "guide", "align"]) {
    await tile(page, key).click();
    await expect(tile(page, key)).toHaveAttribute("aria-pressed", "true");
  }
  const panel = page.locator("#a11yPanel");
  const oldIcon = await font.locator(".a11y-glyph").evaluate((el) => el.getBoundingClientRect().width);
  await tile(page, "biggerPanel").click();
  await expect(tile(page, "biggerPanel")).toHaveAttribute("aria-checked", "true");
  await expect(panel).toHaveCSS("width", "460px");
  expect(await font.locator(".a11y-glyph").evaluate((el) => el.getBoundingClientRect().width)).toBeGreaterThan(oldIcon);
  await expectDisplay(page);
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState({}))?.ui.a11y.biggerPanel)).toBe(true);
  await page.reload();
  await expectDisplay(page);
  await page.locator("#a11yFab").click();
  await expect(panel).toHaveCSS("width", "460px");
  await page.goto("/guides/aadl.html");
  await expectDisplay(page, true);
  await expect(page.locator("body")).toHaveClass(/a11y-bigger-panel/);
  const guideLink = page.locator(".nav-right a").first();
  await guideLink.focus();
  await expect.poll(() => guideLink.evaluate((el) => {
    const linkBox = el.getBoundingClientRect();
    const guideBox = document.querySelector("#readingGuide").getBoundingClientRect();
    const mid = linkBox.top + linkBox.height / 2;
    return guideBox.top <= mid && guideBox.bottom >= mid;
  })).toBe(true);
  await gotoReady(page);
  await page.locator("#a11yFab").click();
  await page.locator("#a11yReset").click();
  await expect(page.locator("#a11yStatus")).toHaveText("All accessibility settings reset.");
  await expect(panel.locator(".is-active")).toHaveCount(0);
  await expect(page.locator("body")).not.toHaveClass(/a11y-/);
  await expect(page.locator("html")).toHaveCSS("filter", "none");
  await expect(page.locator("html")).toHaveCSS("font-size", "16px");
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState({})).ui.a11y)).toEqual(
    await page.evaluate(() => AbilityFinderState.cleanA11y()));
});

test("old spacing and contrast migrate; level cycles and size controls work with keys", async ({ page, browserName }) => {
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"; // Safari needs Option to reach buttons
  await gotoReady(page);
  await page.evaluate(async () => {
    const saved = persistentState();
    saved.ui.a11y = { spacing: true, contrast: true, fontScale: 1.25, colour: 3 };
    await AbilityFinderDB.saveState(saved);
  });
  await page.reload();
  await expect(page.locator("body")).toHaveClass(/a11y-easy-font/);
  await expect(page.locator("body")).toHaveClass(/a11y-spacing/);
  await expect(page.locator("body")).toHaveClass(/a11y-contrast/);
  await expect(page.locator("html")).toHaveCSS("filter", "none");
  await page.locator("#a11yFab").focus();
  await page.keyboard.press("Enter");
  await expect(page.locator("#a11yClose")).toBeFocused();
  for (let i = 0; i < 5; i++) await page.keyboard.press(tab);
  await expect(page.locator('#a11yPanel [data-size="up"]')).toBeFocused();
  await page.keyboard.press("Space");
  await expect(page.locator("#a11yPercent")).toHaveText("135%");
  await page.keyboard.press(tab);
  await expect(tile(page, "contrast")).toBeFocused();
  await page.keyboard.press("Space");
  await expect(tile(page, "contrast")).toHaveAccessibleName("Contrast: Light high contrast");
  await page.keyboard.press("Space");
  await expect(tile(page, "contrast")).toHaveAccessibleName("Contrast: Off");
  await expect(tile(page, "contrast")).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(page.locator("#a11yFab")).toBeFocused();
});

test("French phone sheet fits at 320 and 390 pixels and keeps its actions in view", async ({ page }) => {
  await gotoReady(page);
  await page.locator("#langBtn").click();
  await page.evaluate(() => setState("accessibility"));
  const menu = page.locator("#headerMenuToggle");
  await page.setViewportSize({ width: 390, height: 780 });
  await menu.click();
  await page.locator('[data-tool="a11yFab"]').click();
  const dialog = page.getByRole("dialog", { name: "Accessibilité" });
  await expect(dialog).toBeVisible();
  await expect(dialog.getByRole("button", { name: "Contraste: Désactivé" })).toBeVisible();
  await tile(page, "biggerPanel").click();
  for (let i = 0; i < 3; i++) await tile(page, "fontScale").click();
  for (const width of [320, 390]) {
    await page.setViewportSize({ width, height: 780 });
    await expect(dialog).toHaveCSS("width", `${width}px`);
    await dialog.locator(".a11y-scroll").evaluate((el) => { el.scrollTop = el.scrollHeight; });
    await expect(dialog.locator(".a11y-scroll")).toHaveJSProperty("scrollLeft", 0);
    expect(await dialog.locator(".a11y-scroll").evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    await expect(dialog.getByRole("heading")).toBeInViewport({ ratio: 1 });
    await expect(dialog.getByRole("button", { name: "Réinitialiser les réglages" })).toBeInViewport({ ratio: 1 });
  }
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await menu.click();
  await page.locator('[data-tool="a11yFab"]').click();
  await dialog.getByRole("button", { name: "À propos de l’accessibilité du site" }).click();
  await expect(dialog).toBeHidden();
  expect(await page.evaluate(() => history.state.view)).toBe("accessibility");
});

test("every dialog control can be tabbed to at 320×256 with 160% text", async ({ page, browserName }) => {
  const tab = browserName === "webkit" ? "Alt+Tab" : "Tab"; // Safari needs Option to reach buttons
  await gotoReady(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#langBtn").click();
  await page.evaluate(() => { a11y.fontScale = 1.6; a11y.biggerPanel = true; applyA11y(); });
  await page.setViewportSize({ width: 320, height: 256 });
  const menu = page.locator("#headerMenuToggle");
  await menu.click();
  await page.locator('[data-tool="a11yFab"]').click();
  const dialog = page.getByRole("dialog", { name: "Accessibilité" });
  await expect(dialog.locator("#a11yPercent")).toHaveText(/160\s%/);
  const controls = dialog.locator("button:visible:not([disabled])");
  const total = await controls.count();
  expect(total).toBeGreaterThan(10);
  for (let i = 0; i < total; i++) {
    await expect(controls.nth(i)).toBeFocused();
    await expect(controls.nth(i)).toBeInViewport({ ratio: 1 });
    await page.keyboard.press(tab);
  }
  await expect(controls.first()).toBeFocused();
  await expect(controls.first()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press(browserName === "webkit" ? "Alt+Shift+Tab" : "Shift+Tab");
  await expect(controls.last()).toBeFocused();
  await expect(controls.last()).toBeInViewport({ ratio: 1 });
  await page.keyboard.press("Escape");
  await expect(dialog).toBeHidden();
  await expect(menu).toBeFocused();
});

test("the header and wizard bottom bar keep their viewport position in Grey mode", async ({ page }) => {
  await gotoReady(page);
  await page.setViewportSize({ width: 768, height: 600 });
  await page.locator("#a11yFab").click();
  await tile(page, "colour").click();
  await tile(page, "colour").click();
  await page.keyboard.press("Escape");
  await page.evaluate(() => {
    answers.forWho = "self";
    setState("wizard", { stepIndex: visibleSteps().findIndex((step) => step.id === "disabilities") });
  });
  await expect(page.locator(".nav-row")).toHaveCSS("position", "fixed");
  await expect(page.locator("html")).toHaveCSS("filter", "saturate(0)");
  const edges = () => page.evaluate(() => [document.querySelector("header").getBoundingClientRect().top, document.querySelector(".nav-row").getBoundingClientRect().bottom]);
  expect(await edges()).toEqual([0, 600]);
  await page.evaluate(() => window.scrollTo({ top: 250, behavior: "instant" }));
  expect(await page.evaluate(() => window.scrollY)).toBeGreaterThan(0);
  expect(await edges()).toEqual([0, 600]);
});

if (process.env.A11Y_SCREENSHOTS) test("capture the six accessibility panel views", async ({ page, browser }) => {
  await gotoReady(page);
  const capture = (target, name) => target.screenshot({
    path: `${process.env.A11Y_SCREENSHOTS}/a11y-${name}.png`, animations: "disabled",
  });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 1440, height: 960 });
  await page.locator("#a11yFab").click();
  await capture(page, "dark");
  await tile(page, "biggerPanel").click();
  await capture(page, "bigger-panel");
  await page.locator("#a11yReset").click();
  await page.keyboard.press("Escape");
  await page.locator("#themeToggle").click();
  await page.locator("#a11yFab").click();
  await capture(page, "light");
  await page.keyboard.press("Escape");
  await page.evaluate(async () => {
    answers = { ...BLANK(), province: "AB", city: "Edmonton", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true, dtc: "yes", disabilities: ["adhd"], income: "low" };
    await ensurePacks(["AB"]);
    await ensureRouteFiles("results");
    setState("results");
  });
  await page.locator("#a11yFab").click();
  await tile(page, "contrast").click();
  await capture(page, "dark-high-contrast");
  await tile(page, "contrast").click();
  await capture(page, "light-high-contrast-results");

  const phone = await browser.newPage({ baseURL: new URL(page.url()).origin,
    viewport: { width: 390, height: 844 }, isMobile: true, hasTouch: true, reducedMotion: "reduce" });
  try {
    await gotoReady(phone);
    await phone.locator("#a11yFab").click();
    await expect(tile(phone, "cursor")).toBeHidden();
    await capture(phone, "phone");
  } finally { await phone.close(); }
});

test("A11Y-06: language control accessible name contains the visible EN/FR token", async ({ page }) => {
  await gotoReady(page);
  const langBtn = page.locator("#langBtn");
  const visEn = (await page.locator("#langLabel").textContent()).trim();
  expect(await langBtn.getAttribute("aria-label")).toContain(visEn); // contains "EN"
  await langBtn.click(); // toggle language
  const visFr = (await page.locator("#langLabel").textContent()).trim();
  expect(await langBtn.getAttribute("aria-label")).toContain(visFr); // contains "FR"
});
