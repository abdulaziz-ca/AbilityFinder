const { test, expect } = require("@playwright/test");
const path = require("node:path");
const { gotoReady } = require("./app-ready");

const sse = text => `event: delta\ndata: ${JSON.stringify({ text })}\n\nevent: done\ndata: {}\n\n`;
async function openChat(page) {
  await page.locator("#askFab").click();
  await page.locator("#askAccept").click();
}

const results = async (page) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    answers = { ...BLANK(), forWho: "self", province: "AB", city: "Edmonton", ageBand: "19to59", ageGroup: "adult",
      disabilities: ["physical"], functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"],
      situation: ["none"], citizenPR: true, income: "low", dtc: "yes" };
    await ensurePacks(["AB"]);
    await ensureRouteFiles("results");
    setState("results");
  });
};

test("scenario edits and the results switch keep focus and announce their effect", async ({ page }) => {
  await results(page);
  await page.locator("#scenario-title").click();
  const field = page.locator('[data-scenario-select="income"]');
  const live = page.locator("#routeLive");
  await field.selectOption("high");
  await expect(field).toBeFocused();
  await expect(live).toContainText("Change added:");
  await page.locator('[data-scenario-remove="income"]').click();
  await expect(page.locator(".scenario-diff")).toBeFocused();
  await expect(live).toContainText("Change removed:");
  await field.selectOption("high");
  await page.locator(".scenario-reset").click();
  await expect(page.locator(".scenario-diff")).toBeFocused();
  await expect(live).toHaveText("Changes cleared.");
  const category = page.locator('[data-group="category"]');
  await category.click();
  await expect(category).toBeFocused();
  await expect(category).toHaveAttribute("aria-pressed", "true");
  await expect(live).toHaveText("Results: By category.");
});

test("assistant's last answer and limit share one live message", async ({ page }) => {
  await gotoReady(page);
  let turn = 0;
  await page.route("**/api/ask", route => route.fulfill({ status: 200, contentType: "text/event-stream", body: sse(`Answer ${++turn}.`) }));
  await openChat(page);
  await expect(page.locator("#askLog")).toHaveAttribute("aria-live", "off");
  for (let i = 1; i <= 10; i++) {
    await page.locator("#askInput").fill(`Question ${i}`);
    await page.locator("#askSend").click();
    await expect(page.locator("#askSend")).toBeVisible();
    if (i < 10) await expect(page.locator("#askLive")).toHaveText(`Answer ${i}.`);
  }
  await expect(page.locator("#askLive")).toHaveText("Answer 10. This conversation has reached its limit. Start a new one to keep asking.");
  await expect(page.locator("#askNew")).toBeFocused();
});

test("sending and stopping keep input focus, and Escape closes only the top panel", async ({ page }) => {
  await gotoReady(page);
  let finish;
  const paused = new Promise(resolve => { finish = resolve; });
  await page.route("**/api/ask", async route => {
    await paused;
    await route.fulfill({ status: 200, contentType: "text/event-stream", body: sse("Done.") }).catch(() => {});
  });
  try {
    await openChat(page);
    const input = page.locator("#askInput");
    await input.fill("Test question");
    await page.locator("#askSend").click();
    await expect(input).toBeFocused();
    await page.locator("#askStop").click();
    await expect(input).toBeFocused();
    await expect(page.locator("#askLive")).toHaveText("Response stopped.");

    await page.locator("#a11yFab").click();
    await expect(page.locator("#a11yPanel")).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(page.locator("#a11yPanel")).toBeHidden();
    await expect(page.locator("#askPanel")).toBeVisible();
    await page.locator(".hero-cta .js-start").focus();
    await page.keyboard.press("Escape");
    await expect(page.locator("#askPanel")).toBeHidden();
    await expect(page.locator("#askFab")).toBeFocused();
  } finally { finish(); }
});

test("browse disability, need and clear announce the new result count", async ({ page }) => {
  await gotoReady(page);
  await page.locator(".hero-cta .js-browse").click();
  for (const sel of ['[data-bdis="physical"]', '[data-bneed]:not([data-bneed="all"])', "#bClear"]) {
    const chip = page.locator(sel).first();
    await chip.click();
    await expect(sel === "#bClear" ? page.locator("#browseInput") : chip).toBeFocused();
    await expect(page.locator("#browseStatus")).toHaveText(await page.locator("#browseCount").textContent());
  }
});

test("grants audience reports the filtered count without a route announcement or scroll reset", async ({ page }) => {
  await page.setViewportSize({ width: 1280, height: 800 });
  await gotoReady(page);
  await page.evaluate(() => setState("grants"));
  const chip = page.locator('[data-grants-filter="children"]');
  await chip.scrollIntoViewIfNeeded();
  await chip.focus();
  await page.evaluate(() => window.scrollTo(0, Math.max(100, scrollY)));
  const before = await page.evaluate(() => {
    const target = document.getElementById("routeLive");
    window.routeChanges = 0;
    new MutationObserver(() => window.routeChanges++).observe(target, { childList: true });
    return scrollY;
  });
  await expect(chip).toBeInViewport();
  expect(before).toBeGreaterThan(0);
  await page.keyboard.press("Space");
  await expect(chip).toBeFocused();
  await expect(page.locator("#dirStatus")).toHaveText(await page.locator("#dirCount").textContent());
  expect(await page.evaluate(() => window.routeChanges)).toBe(0);
  expect(await page.evaluate(() => scrollY)).toBe(before);
});

test("pressed filter ticks do not change names and forced colors show the outline", async ({ page, browserName }) => {
  test.skip(browserName !== "chromium", "Forced colors emulation is checked in Chromium.");
  await page.emulateMedia({ forcedColors: "active" });
  await gotoReady(page);
  const check = async (chip) => {
    await expect(chip).toHaveAttribute("aria-pressed", "true");
    await expect(chip).toHaveCSS("outline-width", "2px");
    await expect(chip).toHaveCSS("outline-style", "solid");
    expect(await chip.evaluate(el => getComputedStyle(el, "::before").visibility)).toBe("visible");
  };
  await check(page.locator('.v2-chip[aria-pressed="true"]').first());
  await page.locator(".hero-cta .js-browse").click();
  const all = page.getByRole("button", { name: "All categories", exact: true });
  await check(all);
  await page.evaluate(() => setState("grants"));
  await check(page.locator('[data-grants-filter="all"]'));
  await page.goto("/?view=help");
  await page.locator(".fh-filter").first().click();
  await check(page.locator('.fh-filter[aria-pressed="true"]').first());
  await results(page);
  await check(page.locator('[data-group="priority"]'));
});

test("guide display changes share settings without revising the open app's snapshot", async ({ page, context, browserName }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    window.sameAppDocument = true;
    progress = { dtc: "submitted" };
    await saveState();
  });
  const guide = await context.newPage();
  await guide.goto("/guides/aadl.html");
  // Safari moves to links with Option+Tab unless its setting is changed.
  await guide.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(guide.getByRole("link", { name: "Skip to main content" })).toBeFocused();
  await guide.keyboard.press("Enter");
  await expect(guide.locator("#main-content")).toBeFocused();
  const snapshot = () => guide.evaluate(() => AbilityFinderDB.loadState(null));
  const before = await snapshot();
  await guide.locator(".guide-display > summary").click();
  await guide.locator("#guideTheme").selectOption("light");
  await guide.locator("#guideText").check();
  expect(await snapshot()).toEqual(before);
  await expect(page.locator("html")).toHaveAttribute("data-theme", "light");
  await expect.poll(() => page.locator("html").evaluate(el => getComputedStyle(el).getPropertyValue("--text-scale").trim())).toBe("1.25");
  expect(await page.evaluate(() => saveState())).toBe(true);
  expect(await page.evaluate(() => window.sameAppDocument)).toBe(true);
  expect((await snapshot()).progress.dtc).toBe("submitted");

  await guide.goto("/fr/confidentialite.html");
  await expect(guide.locator(".guide-display > summary")).toHaveText("Affichage");
  await expect(guide.locator("html")).toHaveAttribute("data-theme", "light");
  // The plain static test server returns text for unknown paths; serve the production 404 at a French URL.
  await guide.route("**/fr/page-introuvable", route => route.fulfill({ status: 404, contentType: "text/html", path: path.join(__dirname, "../public/404.html") }));
  await guide.goto("/fr/page-introuvable");
  await expect(guide.locator("html")).toHaveAttribute("lang", "fr");
  await expect(guide.locator("html")).toHaveAttribute("data-theme", "light");
  await expect(guide.getByRole("link", { name: "Aller à AbilityFinder" })).toHaveAttribute("href", "/?lang=fr");
});

test("home motion pauses and resumes, persists, and yields to the device setting", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await gotoReady(page);
  const button = page.locator("#heroMotion");
  await expect(button).toHaveText("Pause motion");
  await expect(page.locator(".v2-track")).toHaveCSS("animation-name", "v2slide");
  await button.click();
  await expect(button).toHaveText("Play motion");
  await expect(button).toBeFocused();
  await expect(page.locator("body")).toHaveClass(/a11y-nomotion/);
  await expect(page.locator(".v2-track")).toHaveCSS("animation-name", "none");
  await expect.poll(() => page.evaluate(async () => (await AbilityFinderDB.loadState(null))?.ui?.a11y?.motion)).toBe(true);
  await gotoReady(page);
  await expect(button).toHaveText("Play motion");
  await button.click();
  await expect(button).toHaveText("Pause motion");
  await expect(page.locator(".v2-track")).toHaveCSS("animation-name", "v2slide");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(button).toBeHidden();
  await expect(page.locator(".v2-track")).toHaveCSS("animation-name", "none");
});
