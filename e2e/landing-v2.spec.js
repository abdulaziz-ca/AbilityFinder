"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

// Landing v2.1: the catalog explorer reads the real index, demos can be paused,
// and topic cards open the catalog on that topic.
test("catalog explorer filters by province and topic and opens a guide that returns home", async ({ page }) => {
  // Hold the page still: on a busy runner a click can land mid smooth-scroll and do nothing.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const explorer = page.locator(".v2-explore");
  await expect(page.locator(".eyebrow").first()).toHaveText("Federal, provincial, territorial and selected local programs");
  await expect(explorer.locator(".v2-ex-item")).toHaveCount(5);
  const federal = Number(await page.locator("#v2ex-n").getAttribute("data-n"));

  await page.selectOption("#v2ex-prov", "ON");
  await expect.poll(() => page.locator("#v2ex-n").getAttribute("data-n").then(Number)).toBeGreaterThan(federal);
  await expect(page.locator("#v2ex-split")).toContainText("provincial");
  await explorer.locator('[data-ex-theme="getting-around"]').click();
  await expect(explorer.locator('[data-ex-theme="getting-around"]')).toHaveAttribute("aria-pressed", "true");
  await expect(explorer.locator(".v2-ex-item").first()).toBeVisible();
  // Program names come from the Ontario pack, so every listed item is a real record.
  const ids = await explorer.locator(".v2-ex-item").evaluateAll((items) => items.map((i) => i.dataset.id));
  expect(await page.evaluate((list) => list.every((id) => BENEFITS.some((b) => b.id === id && benefitTheme(b) === "getting-around")), ids)).toBe(true);

  await explorer.locator(".v2-ex-item").first().click();
  await expect(page.locator("#d-back")).toHaveText(/Back to the home page/);
  await page.locator("#d-back").click();
  await expect(page.locator(".v2-explore")).toBeVisible();
});

test("topic cards open the catalog on their topic", async ({ page }) => {
  await gotoReady(page);
  await page.locator('[data-cat-theme="health"]').click();
  await expect(page.locator('.browse-chip.on[data-btheme="health"]')).toBeVisible();
});

test("auto-playing demos can be paused, and stay still without motion", async ({ page }) => {
  await gotoReady(page);
  const pause = page.locator(".v2-how .v2-pause");
  await pause.scrollIntoViewIfNeeded();
  await expect(pause).toBeVisible();
  await pause.click();
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(pause).toHaveAttribute("aria-label", "Play animation");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(pause).toBeHidden();
  await expect(page.locator("#v2howpanel0 .bx-prog.on")).toHaveCount(2);
});

test("turning on less motion in the accessibility menu stops the landing demos at once", async ({ page }) => {
  await gotoReady(page);
  const pause = page.locator(".v2-how .v2-pause");
  await expect(pause).toBeVisible();
  await page.locator("#a11yFab").click();
  await page.locator('.a11y-toggle[data-toggle="motion"]').click();
  await expect(page.locator("html")).not.toHaveClass(/\bmotion\b/);
  await expect(pause).toBeHidden();
  await expect(page.locator("#v2howpanel0 .bx-prog.on")).toHaveCount(2);
});

test("results overview counts match the lists and its tiles jump to their sections", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    answers = { ...BLANK(), province: "AB", city: "Calgary", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true,
      disabilities: ["physical"], functionalNeeds: ["mobility"], income: "low" };
    await ensurePacks(["AB"]); await ensureRouteFiles("results"); setState("results");
  });
  const ready = page.locator(".v2-ov-tile.ok b");
  await expect(ready).toHaveText(String(await page.locator(".benefit.ready").count()));
  await expect(page.locator(".v2-ov-tile.q b")).toHaveText(String(await page.locator(".benefit.almost").count()));
  await page.locator(".v2-ov-tile.q").click();
  await expect(page.locator(".group-title.almost")).toBeFocused();
  // Answers are labelled; a skipped question says so instead of a dash.
  await expect(page.locator(".answers-bar .chip-q").first()).toHaveText("For");
  await expect(page.locator(".answers-bar .chip.empty").first()).toContainText("Not answered");
  await expect(page.locator(".answers-bar .chip-v", { hasText: /^—$/ })).toHaveCount(0);
});

test("Your answers waits closed below the programs, and one button opens it", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    answers = { ...BLANK(), province: "AB", city: "Calgary", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true,
      disabilities: ["physical"], functionalNeeds: ["medicalTravel", "communication"], income: "low" };
    await ensurePacks(["AB"]); await ensureRouteFiles("results"); setState("results");
  });
  const list = page.locator("#yourAnswers");
  await expect(list).not.toHaveAttribute("open", "");
  expect(await list.evaluate((el) => !!([...document.querySelectorAll(".benefit")].at(-1).compareDocumentPosition(el) & Node.DOCUMENT_POSITION_FOLLOWING))).toBe(true);
  await page.getByRole("button", { name: "Change my answers", exact: true }).click();
  await expect(list).toHaveAttribute("open", "");
  await expect(list.locator("summary")).toBeFocused();
  // A long answer wraps; it is never cut off.
  expect(await list.locator(".chip-v").evaluateAll((els) => els.every((el) => el.scrollWidth <= el.clientWidth + 1))).toBe(true);
  await list.locator(".chip", { hasText: "Province" }).click();
  await expect(page.locator("#wizard-question")).toHaveText("Where do you live?");
});

test("every colour-coded label and home block is readable in both themes, with and without high contrast", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const low = (selectors) => page.evaluate((list) => {
    const ctx = Object.assign(document.createElement("canvas"), { width: 1, height: 1 }).getContext("2d", { willReadFrequently: true });
    const paint = (...colours) => { ctx.clearRect(0, 0, 1, 1); colours.forEach((c) => { ctx.fillStyle = c; ctx.fillRect(0, 0, 1, 1); }); return [...ctx.getImageData(0, 0, 1, 1).data]; };
    const lum = (rgb) => { const [r, g, b] = rgb.map((v) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
    const bad = list.split(", ").filter((sel) => ![...document.querySelectorAll(sel)].some((el) => el.getClientRects().length)).map((sel) => `${sel} not found`);
    for (const el of document.querySelectorAll(list)) {
      if (!el.getClientRects().length) continue;
      const layers = [];
      for (let n = el; n; n = n.parentElement) layers.unshift(getComputedStyle(n).backgroundColor);
      const bg = lum(paint(...layers).slice(0, 3)), fg = lum(paint(...layers, getComputedStyle(el).color).slice(0, 3));
      const ratio = (Math.max(bg, fg) + 0.05) / (Math.min(bg, fg) + 0.05);
      if (ratio < 4.5) bad.push(`${el.className} ${ratio.toFixed(2)}`);
    }
    return [...new Set(bad)];
  }, selectors);
  for (const [theme, contrast] of [["dark", false], ["light", false], ["dark", true], ["light", true]]) {
    await page.evaluate(([t, c]) => { document.documentElement.dataset.theme = t; document.body.classList.toggle("a11y-contrast", c); setState("landing"); }, [theme, contrast]);
    expect(await low(".v2-start h3, .v2-start p, .st-name, .st-who, .st-amt small, .st-amt strong, .st-go"), `home ${theme} ${contrast}`).toEqual([]);
    // One of each label, on both backgrounds they appear on.
    await page.evaluate(async () => {
      answers = { ...BLANK(), province: "AB", city: "Edmonton", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true, dtc: "yes", disabilities: ["adhd"], income: "low" };
      await ensurePacks(["AB"]); await ensureRouteFiles("results"); await ensureRouteFile("grants-data.js"); setState("results");
      const kinds = [...PROGRAM_TYPES.map((x) => `program-kind ${x.key}`), "program-kind charity", "tag lvl lvl-federal", "tag lvl lvl-provincial", "tag lvl lvl-local"];
      document.querySelectorAll(".os-tags").forEach((el) => { el.innerHTML = kinds.map((k) => `<span class="${k}">Label</span>`).join(""); });
      document.querySelector(".benefit .top").innerHTML += kinds.map((k) => `<span class="${k}">Label</span>`).join("");
    });
    expect(await low(".program-kind, .tag.lvl, .amount-tag, .os-if, .os-prog b, .os-go"), `results ${theme} ${contrast}`).toEqual([]);
  }
});

test("Other programs groups programs by situation and each one opens its guide", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    answers = { ...BLANK(), province: "AB", city: "Edmonton", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true, dtc: "yes", disabilities: ["adhd"], income: "low",
      functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"], situation: ["none"], disabilityVerified: "yes" };
    await ensurePacks(["AB"]); await ensureRouteFiles("results"); setState("results");
  });
  const section = page.locator(".result-group-other"), cards = section.locator(".os-card");
  const heads = await cards.locator("h3").allTextContents();
  expect(new Set(heads).size).toBe(heads.length);
  await expect(section.locator("h2")).toHaveText(`Other programs to check (${await section.locator('[data-result-group="g2"]').count()})`);
  // Read Aloud says each program once.
  expect(await page.evaluate(() => { buildTtsUnits(); return [...document.querySelectorAll(".os-prog .cr-name")].map((el) => ttsUnits.filter((u) => u.el.contains(el)).length); })).toEqual(Array(await section.locator(".os-prog").count()).fill(1));
  const shared = cards.filter({ hasText: "Medical Expense Tax Credit" });
  await expect(shared).toContainText("Disability Supports Deduction");
  await shared.getByRole("link", { name: /Medical Expense Tax Credit/ }).click();
  await expect(page.locator(".detail-title")).toContainText("Medical Expense Tax Credit");
  // "How to apply" stays on one line on the result cards.
  await page.goBack();
  await expect(page.locator(".benefit .apply").first()).toBeVisible();
  for (const width of [1440, 1024, 800, 375]) {
    await page.setViewportSize({ width, height: 900 });
    expect(await page.locator(".benefit .benefit-actions .apply").evaluateAll((els) => Math.max(...els.map((el) => { const r = document.createRange(); r.selectNodeContents(el.firstChild); return r.getClientRects().length; }))), `${width}px`).toBe(1);
  }
});

test("static guide has an On this page list that follows the reader", async ({ page }) => {
  await page.goto("/guides/aish.html");
  const toc = page.locator(".v2-toc");
  await expect(toc).toBeVisible();
  await expect(toc.locator("ol a").first()).toHaveAttribute("aria-current", "true");
  const details = toc.locator("ol a", { hasText: "More details" });
  await details.click();
  await expect(page.locator(".detail-main .guide-h", { hasText: "More details" })).toBeFocused();
  // One apply button in the side column, not a second one under the list.
  await expect(toc.locator(".v2-toc-apply")).toHaveCount(0);
  await expect(page.locator(".side-card .g-primary")).toHaveAttribute("href", /alberta\.ca/);
});

test("guides index shows each program as a card with its level", async ({ page }) => {
  await page.goto("/guides/");
  const card = page.locator(".gi-item").first();
  await expect(card.locator(".gi-lvl")).toBeVisible();
  await expect(card.locator(".gi-dash")).toBeHidden();
});

test("in-app guide lists its sections and jumps to one", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => { await ensurePacks(["AB"]); detailFrom = "browse"; setState("detail", { detailId: "aish" }); });
  // Related programs' data can finish loading and re-render the guide; let that settle first.
  await page.waitForLoadState("networkidle");
  const link = page.locator(".v2-toc ol a", { hasText: "What you'll need" });
  await expect(link).toBeVisible();
  await link.click();
  await expect(page.locator(".detail-main .guide-h", { hasText: "What you'll need" })).toBeFocused();
  await expect(link).toHaveAttribute("aria-current", "true");
});

test("with Reduce motion saved, the home page headline and buttons are visible after a reload", async ({ page }) => {
  await gotoReady(page);
  await page.locator("#a11yFab").click();
  await page.locator('.a11y-toggle[data-toggle="motion"]').click();
  await page.waitForTimeout(400);
  await page.reload();
  await expect(page.locator("body")).toHaveClass(/a11y-nomotion/);
  for (const sel of [".hero-title", ".hero-cta .js-start"]) {
    await expect(page.locator(sel)).toBeVisible();
    await expect.poll(() => page.locator(sel).evaluate((el) => getComputedStyle(el.closest(".hero-title, .hero-cta")).opacity)).toBe("1");
  }
});

test("wizard rail shows answered questions and reopens one", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { answers = { ...BLANK(), forWho: "self", disabilities: ["physical"] }; setState("wizard", { stepIndex: 2 }); });
  const rail = page.locator(".v2-rail");
  await expect(rail.locator("li.current")).toHaveAttribute("aria-current", "step");
  await expect(rail.locator("li.done")).toHaveCount(2);
  await expect(rail.locator("li.done").nth(1)).toContainText("Physical / mobility");
  await rail.locator("[data-rail-step='1']").click();
  await expect(page.locator("#wizard-question")).toHaveText(/Which of these apply to you/);
});

test("catalog filters sit in labelled groups and Clear filters resets them", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("browse"));
  // Every province pack loads before the full catalog is listed; count only once it is complete.
  const expected = await page.evaluate(async () => { await ensurePacks(COVERED_PROVINCES); render(); return browseFiltered().length; });
  await expect(page.locator("#browseResults .browse-card")).toHaveCount(expected);
  const all = expected;
  await expect(page.locator("#bClear")).toBeHidden();
  await expect(page.getByRole("group", { name: "Where" })).toBeVisible();
  await page.locator('[data-blevel="Federal"]').click();
  await expect(page.locator("#bClear")).toBeVisible();
  expect(await page.locator("#browseResults .browse-card").count()).toBeLessThan(all);
  await page.locator("#bClear").click();
  await expect(page.locator('[data-blevel="all"]')).toHaveClass(/on/);
  await expect(page.locator("#browseResults .browse-card")).toHaveCount(all);
  await expect(page.locator("#browseInput")).toBeFocused();
});

test("organizations directory filters by place (with Canada-wide entries) and by search", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("organizations"));
  const cards = page.locator("#app article.org-card");
  const visible = () => page.locator("#app article.org-card:not([hidden])").count();
  const all = await cards.count();
  await expect(page.locator("#dirCount")).toHaveText(`${all} listed`);
  await page.locator('[data-dir-place="ON"]').click();
  await expect(page.locator('[data-dir-place="ON"]')).toHaveAttribute("aria-pressed", "true");
  const onCount = await visible();
  expect(onCount).toBeGreaterThan(0);
  expect(onCount).toBeLessThan(all);
  expect(await page.locator("#app article.org-card:not([hidden])").evaluateAll((els) => els.every((e) => /\bON\b|\bCA\b/.test(e.dataset.dirWhere)))).toBe(true);
  await page.locator('[data-dir-place="all"]').click();
  await page.locator("#dirSearch").fill("zzzz-no-such-org");
  await expect(page.locator("#dirEmpty")).toBeVisible();
  await expect(page.locator("#dirCount")).toHaveText("0 listed");
});

test("info pages get an On this page list and older data changes fold away", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("privacy"));
  const toc = page.locator("section.legal .v2-toc");
  await expect(toc).toBeVisible();
  const link = toc.locator("ol a").nth(2);
  const name = (await link.textContent()).trim();
  await link.click();
  await expect(page.locator("section.legal .legal-block h2", { hasText: name })).toBeFocused();
  await page.evaluate(() => setState("updates"));
  const more = page.locator(".v2-more");
  await expect(more).toBeVisible();
  await expect(page.locator(".updates-changelog").first().locator(".updates-feed-item")).toHaveCount(15);
  await more.locator("summary").click();
  await expect(more.locator(".updates-feed-item").first()).toBeVisible();
});

test("catalog filter chips are in French on the French site, English unchanged", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("browse"));
  await expect(page.locator('[data-blevel="Federal"]')).toHaveText("Federal");
  await page.evaluate(() => { LANG = "fr"; render(); });
  await expect(page.locator('[data-blevel="Federal"]')).toHaveText("Fédéral");
  await expect(page.locator('[data-blevel="British Columbia"]')).toHaveText("Colombie-Britannique");
  await expect(page.locator('[data-bdis="physical"]')).toHaveText("Handicap physique ou mobilité réduite");
  await expect(page.locator('[data-btheme="all"]')).toHaveText("Toutes les catégories");
});

test("help topic and partner overview render with the v2 layout", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => { helpReturnStep = 1; helpTopic = "disabilities"; setState("help"); });
  await expect(page.locator(".helppage .pt-item")).not.toHaveCount(0);
  await page.locator("#hp-back2").click();
  await expect(page.locator("#wizard-question")).toBeVisible();
  await page.evaluate(() => setState("partner-overview"));
  await expect(page.locator(".partner-metrics > div")).toHaveCount(2);
  await expect(page.locator("#partnerOverview")).not.toContainText("does not track visitors");
});

// The browser session in the comparison: a fictional search played on one clock.
const demoState = (page) => page.locator(".v2-search").evaluate((demo) => { const cmp = demo; return {
  scene: cmp.dataset.scene,
  step: cmp.dataset.step,
  typed: [...demo.querySelectorAll(".js-type")].map((el) => el.textContent),
  badge: Number(demo.querySelector(".js-tabs").textContent),
  drawn: [...demo.querySelectorAll(".bx-tab")].filter((el) => el.getClientRects().length).length,
  height: Math.round(demo.getBoundingClientRect().height),
  pointer: demo.querySelector(".bx-ptr").style.transform,
}; });
const showDemo = (page) => page.locator(".v2-search").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));

test("the search demo keeps its height and its tab count through every scene", async ({ page }) => {
  test.slow();
  await page.clock.install();
  await gotoReady(page);
  await showDemo(page);
  // As below: only the test moves the clock.
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 1000);
  const seen = [];
  await expect.poll(async () => {
    await page.clock.runFor(450);
    const now = await demoState(page);
    seen.push(now);
    return now.scene;
  }, { timeout: 90_000, intervals: [20] }).toBe("stuck");
  await page.clock.runFor(1000);
  seen.push(await demoState(page));
  for (const s of seen) expect(s.drawn, s.scene).toBe(s.badge);
  expect(new Set(seen.map((s) => s.height)).size).toBe(1);
  expect(new Set(seen.map((s) => s.scene)).size).toBeGreaterThanOrEqual(8);
  expect(seen.at(-1)).toMatchObject({ step: "4", badge: 12, drawn: 12 });
});

test("pausing the search demo holds the typing, the scene and the pointer", async ({ page }) => {
  await gotoReady(page);
  await showDemo(page);
  // The demo advances slowly on a busy runner, so allow it time to reach mid-typing.
  await expect.poll(async () => (await demoState(page)).typed[0].length, { timeout: 15_000 }).toBeGreaterThan(3);
  await page.locator(".v2-compare .v2-pause").click();
  const held = await demoState(page);
  await page.waitForTimeout(1200);
  expect(await demoState(page)).toEqual(held);
  await page.locator(".v2-compare .v2-pause").click();
  await showDemo(page);
  await expect.poll(async () => JSON.stringify(await demoState(page))).not.toBe(JSON.stringify(held));
});

test("without motion the search demo shows its finished frame at 320px with no overflow", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoReady(page);
  await expect(page.locator(".v2-compare .v2-pause")).toBeHidden();
  expect(await demoState(page)).toMatchObject({ scene: "stuck", step: "4", badge: 12, drawn: 12,
    typed: ["disability benefits ontario", "do i qualify for disability benefits"] });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  await expect(page.locator(".v2-search [href], .v2-search input, .v2-search [tabindex]")).toHaveCount(0);
});

test("language switch keeps the search demo paused in place, and French search text names benefits and the alinéa", async ({ page }) => {
  await gotoReady(page);
  await showDemo(page);
  // The demo advances slowly on a busy runner, so allow it time to reach mid-typing.
  await expect.poll(async () => (await demoState(page)).typed[0].length, { timeout: 15_000 }).toBeGreaterThan(4);
  const pause = page.locator(".v2-compare .v2-pause");
  await pause.click();
  const held = await demoState(page);
  await page.evaluate(() => toggleLang());
  await showDemo(page);
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator(".v2-demo")).toContainText("demandes de prestations d’invalidité en Ontario");
  await expect(page.locator(".v2-demo")).toContainText("voir l’alinéa 4(2)b)");
  await page.evaluate(() => toggleLang());
  await showDemo(page);
  await page.waitForTimeout(400);
  expect(await demoState(page)).toEqual(held);
});

test("in the search demo, print holds the transition pointer, search presses a visible suggestion and each new tab matches its page", async ({ page }) => {
  await gotoReady(page);
  const frames = await page.evaluate(() => {
    // Seek by rebuilding a paused comparison, independent of machine speed.
    const section = document.querySelector(".v2-compare");
    const start = document.querySelector(".js-start");
    const seek = time => {
      v2Observers.forEach(io => io.disconnect());
      v2Observers.clear();
      v2DemoResume = { paused: true, time };
      v2Demo(section);
    };
    seek(3200);
    const pointer = () => section.querySelector(".bx-ptr").style.transform;
    const before = pointer();
    window.dispatchEvent(new Event("beforeprint"));
    window.dispatchEvent(new Event("afterprint"));
    const after = pointer();
    const pointerHits = (target) => {
      const tip = section.querySelector(".bx-ptr").getBoundingClientRect(), box = target.getBoundingClientRect();
      return tip.left >= box.left && tip.left < box.right && tip.top >= box.top && tip.top < box.bottom;
    };
    seek(8950);
    const plus = section.querySelector(".bx-bar .bx-new.press");
    const plusHit = plus && pointerHits(plus);
    seek(10550);
    const pressed = section.querySelector('.bx-page[data-page="home2"] .bx-sug4.press');
    const visible = pressed && !pressed.hidden && getComputedStyle(pressed).visibility === "visible";
    const suggestionHit = visible && pointerHits(pressed.querySelector("span"));
    const tabs = [14100, 14700, 15300, 15900].map(time => {
      seek(time);
      const tab = section.querySelector(".bx-tab.on");
      return [tab.hidden, tab.dataset.i, section.querySelector(".v2-demo").dataset.scene];
    });
    return { before, after, visible, plusHit, suggestionHit, tabs, stable: start === document.querySelector(".js-start") };
  });
  expect(frames.before).toBe(frames.after);
  expect(frames.visible).toBe(true);
  expect(frames.plusHit).toBe(true);
  expect(frames.suggestionHit).toBe(true);
  expect(frames.tabs).toEqual([[false, "5", "pile-manual"], [false, "7", "pile-results"], [false, "9", "pile-forum"], [false, "11", "stuck"]]);
  expect(frames.stable).toBe(true);
});

// One window per tab in the two sections below the comparison.
const windowState = (loc) => loc.evaluate((root) => { const win = root.matches(".bx-win") ? root : root.querySelector(".bx-win"); return {
  scene: win.dataset.scene,
  tabs: [...win.querySelectorAll(".bx-tab")].filter((el) => el.getClientRects().length).length,
  height: Math.round(win.getBoundingClientRect().height),
  pointer: win.querySelector(".bx-ptr").style.transform,
  classes: [...win.querySelectorAll(".bx-body *")].map((el) => el.getAttribute("class")).join(),
}; });

// "Start with one": the tax credit, then the four programs that need it.
test("Start with one shows the data's own amounts, and every block opens its guide and comes back", async ({ page }) => {
  await gotoReady(page);
  const section = page.locator(".v2-start");
  await expect(section.locator("h2")).toHaveText("Start with one. Four more can follow.");
  await expect(section.locator(".st-amt strong")).toHaveText(["$204.20", "$290", "$4,500", "$860"]);
  // The tax supplement changes every year, so its card says which year. CRA: $860 for 2026.
  await expect(section.locator(".st-work .st-amt small").last()).toHaveText("a year (2026)");
  const shown = await section.locator(".st-card").evaluateAll((cards) => cards.map((c) => [
    Number(c.querySelector("strong").textContent.replace(/[^0-9.]/g, "")), c.querySelector(".st-amt small:last-child").textContent, c.dataset.startGuide]));
  const data = await page.evaluate(() => V2_START.map(([id]) => BENEFIT_VALUES[id]));
  shown.forEach(([amount, period], i) => {
    expect(amount).toBe(data[i].monthlyMax || data[i].annualMax);
    expect(period).toBe(data[i].monthlyMax ? "a month" : `a year${data[i].year ? ` (${data[i].year})` : ""}`);
  });
  await expect(section.locator(".st-note")).toContainText("All four need the tax credit approved first.");
  for (const id of ["dtc", "cdb-adult", "child-disability-benefit", "rdsp", "cwb-disability"]) {
    await section.locator(`[data-start-guide="${id}"]`).click();
    expect(await page.evaluate(() => [view, detailId])).toEqual(["detail", id]);
    await page.locator("#d-back").click();
    await expect(section).toBeVisible();
  }
});

test("Start with one keeps all its words inside the blocks at every width, language and text size", async ({ page }) => {
  await gotoReady(page);
  for (const lang of ["en", "fr"]) {
    if (lang === "fr") await page.evaluate(() => toggleLang());
    for (const [width, size] of [[1728, ""], [1440, ""], [1100, ""], [768, ""], [375, ""], [320, ""], [1440, "200%"], [320, "200%"]]) {
      await page.setViewportSize({ width, height: 900 });
      await page.evaluate((v) => { document.documentElement.style.fontSize = v; }, size);
      const out = await page.locator(".v2-start").evaluate((section) => [...section.querySelectorAll(".st-lead > *, .st-card > *, .st-amt strong")].filter((el) => {
        const r = el.getBoundingClientRect(), box = el.closest(".st-lead, .st-card").getBoundingClientRect();
        return el.scrollWidth > el.clientWidth + 2 && getComputedStyle(el).display === "block" || r.right > box.right + 1 || r.bottom > box.bottom + 1;
      }).map((el) => el.textContent.trim().slice(0, 40)));
      expect(out, `${lang} ${width} ${size}`).toEqual([]);
      if (!size || width > 320) expect(await page.evaluate(() => document.documentElement.scrollWidth), `${lang} ${width} ${size}`).toBeLessThanOrEqual(width);
    }
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
  }
});

test("Read Aloud reads Start with one but no example window", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  expect(await page.evaluate(() => {
    buildTtsUnits();
    return [ttsUnits.some(({ el }) => el.closest(".v2-start")), ttsUnits.some(({ el }) => el.closest(".bx-win"))];
  })).toEqual([true, false]);
});

const showHow = (page) => page.locator(".v2-how .v2-stage").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));

test("language switch preserves Pause and elapsed time in How it works", async ({ page }) => {
  await gotoReady(page);
  await showHow(page);
  const panel = page.locator("#v2howpanel0"), pause = page.locator(".v2-how .v2-pause");
  const bar = () => page.locator("#v2howtab0 .bar").evaluate((el) => Number(/[\d.]+/.exec(el.style.transform)?.[0] || 0));
  await expect.poll(bar, { timeout: 15_000 }).toBeGreaterThan(0.1);
  await pause.click();
  const held = [await windowState(panel), await bar()];
  await page.evaluate(() => toggleLang());
  await showHow(page);
  await expect(pause).toHaveAttribute("aria-pressed", "true");
  await page.evaluate(() => toggleLang());
  await showHow(page);
  await page.waitForTimeout(400);
  expect([await windowState(panel), await bar()]).toEqual(held);
});

test("print holds a paused window where it was", async ({ page }) => {
  await gotoReady(page);
  await showHow(page);
  const panel = page.locator("#v2howpanel0");
  await expect.poll(async () => (await windowState(panel)).pointer, { timeout: 15_000 }).not.toBe("");
  await page.locator(".v2-how .v2-pause").click();
  const before = await windowState(panel);
  await page.evaluate(() => { window.dispatchEvent(new Event("beforeprint")); window.dispatchEvent(new Event("afterprint")); });
  const after = await windowState(panel);
  // Firefox can place the same spot a few hundredths of a pixel away; half a pixel is not a move.
  const spot = (state) => state.pointer.match(/-?[\d.]+(?=px)/g).map(Number);
  expect(spot(after)).toHaveLength(2);
  spot(after).forEach((v, i) => expect(Math.abs(v - spot(before)[i])).toBeLessThan(0.5));
  expect({ ...after, pointer: "" }).toEqual({ ...before, pointer: "" });
});

// One window per tab in "How it works" and "Everything you need to apply".
const STAGES = [["v2how", 3], ["v2feat", 4]];
test("Safari chrome centers the address, keeps two tabs equal, and omits single-tab strips", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const win = page.locator("#v2howpanel2 .bx-win");
  await expect(page.locator(".bx-win:not(.has-tabs) .bx-tabs")).toHaveCount(0);
  await expect(page.locator(".bx-win .bx-tabs")).toHaveCount(2);
  await expect(page.locator("#v2howpanel0 .bx-url")).toHaveText("abilityfinder.ca");
  for (const width of [1440, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    await page.locator("#v2howtab0").click();
    expect(await page.locator("#v2howpanel0 .bx-url").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    await page.locator("#v2howtab2").click();
    const { gap, centered, equalTabs, clippedIcons, overflow, extras } = await win.evaluate(win => {
      const box = el => el.getBoundingClientRect();
      const bar = box(win.querySelector(".bx-bar")), addr = box(win.querySelector(".bx-addr")), strip = box(win.querySelector(".bx-tabs"));
      const tabs = [...win.querySelectorAll(".bx-tab:not([hidden])")];
      return {
        gap: Math.abs(strip.top - bar.bottom),
        centered: Math.abs((addr.left + addr.right) - (bar.left + bar.right)) < 2,
        equalTabs: tabs.length === 2 && tabs.every(tab => Math.abs(box(tab).width - box(tabs[0]).width) < 1),
        clippedIcons: tabs.some(tab => box(tab.querySelector(".bx-ico")).right > box(tab).right),
        overflow: document.documentElement.scrollWidth > innerWidth,
        extras: [...win.querySelectorAll(".bx-extra")].filter(el => el.getClientRects().length).length,
      };
    });
    expect(gap).toBeLessThan(0.5); // engines round fractional pixels differently
    if (width === 1440) expect(centered).toBe(true);
    expect(equalTabs).toBe(true);
    expect(clippedIcons).toBe(false);
    expect(overflow).toBe(false);
    expect(extras).toBe(width === 1440 ? 3 : 0);
  }
});

for (const [id, count] of STAGES) {
  test(`${id}: every tab plays its scene, Pause holds it, and the page never moves`, async ({ page }) => {
    test.slow();
    await gotoReady(page);
    const section = page.locator(".v2-feat", { has: page.locator(`#${id}tab0`) });
    await section.locator(".v2-stage").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
    const pause = section.locator(".v2-pause"), heights = new Set();
    for (let i = 0; i < count; i++) {
      await section.locator(`#${id}tab${i}`).click();
      const panel = section.locator(`#${id}panel${i}`);
      await expect(panel).toBeVisible();
      // The tab's text pushes the pause button down as it opens. Playwright scrolls the page to
      // other positions when it retries a moving button, which takes the demo out of view.
      await pause.evaluate(async (el) => {
        for (let same = 0, top = null; same < 10;) {
          await new Promise(requestAnimationFrame);
          const now = el.getBoundingClientRect().top; same = now === top ? same + 1 : 0; top = now;
        }
      });
      const start = await windowState(panel);
      await expect.poll(async () => (await windowState(panel)).classes, { timeout: 15_000 }).not.toBe(start.classes);
      await pause.click();
      const bar = () => section.locator(`#${id}tab${i} .bar`).evaluate((el) => el.style.transform);
      const held = [await windowState(panel), await bar()];
      await page.waitForTimeout(500);
      expect([await windowState(panel), await bar()]).toEqual(held);
      await pause.click();
      await expect.poll(async () => JSON.stringify([await windowState(panel), await bar()])).not.toBe(JSON.stringify(held));
      await page.waitForTimeout(600); // the tab descriptions finish opening
      heights.add(await section.evaluate((el) => `${el.offsetHeight} ${el.querySelector(".v2-stage").offsetHeight}`));
    }
    expect([...heights]).toHaveLength(1);
  });
}

test("the next tab opens only after the scene is over, and waits while the section is hovered", async ({ page }) => {
  await page.clock.install();
  await gotoReady(page);
  const section = page.locator(".v2-how"), tab = (i) => section.locator(`#v2howtab${i}`);
  await section.locator(".v2-stage").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await tab(1).click();
  await page.clock.runFor(12_000);
  await expect(tab(1)).toHaveAttribute("aria-selected", "true");
  await page.evaluate(() => document.activeElement.blur());
  await page.mouse.move(1, 1);
  await page.clock.runFor(1000);
  await expect(tab(2)).toHaveAttribute("aria-selected", "true");
});

test("without motion every tab shows its finished frame and nothing runs", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const done = { v2how: [".bx-prog.on", ".bx-row.open", ".bx-tab.on >> text=Official page"], v2feat: [".bx-row.open", ".bx-toast.on", ".js-ready >> text=5 of 5 ready", ".bx-row.open"] };
  for (const [id, count] of STAGES) {
    await expect(page.locator(".v2-feat", { has: page.locator(`#${id}tab0`) }).locator(".v2-pause")).toBeHidden();
    for (let i = 0; i < count; i++) {
      await page.locator(`#${id}tab${i}`).click();
      const panel = page.locator(`#${id}panel${i}`);
      await expect(panel.locator(done[id][i]).last()).toBeVisible();
      const still = await windowState(panel);
      await page.waitForTimeout(200);
      expect(await windowState(panel)).toEqual(still);
    }
  }
});

test("the demos hold nothing focusable, each panel says what it shows, and Read Aloud skips the windows", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  await expect(page.locator(".bx-win")).toHaveCount(8);
  await expect(page.locator(".bx-win:not([aria-hidden='true'])")).toHaveCount(0);
  await expect(page.locator(".bx-win :is(a, button, input, select, textarea, summary, [href], [tabindex], [contenteditable])")).toHaveCount(0);
  const said = await page.locator('.v2-stage [role="tabpanel"] > .sr-only').allTextContents();
  expect(said).toHaveLength(7);
  expect(said.every((s) => s.startsWith("Example:"))).toBe(true);
  expect(await page.evaluate(() => { buildTtsUnits(); return ttsUnits.some(({ el }) => el.closest(".bx-win")); })).toBe(false);
});

test("at 320px the page and every demo fit, in English and French", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoReady(page);
  for (const lang of ["en", "fr"]) {
    if (lang === "fr") await page.evaluate(() => toggleLang());
    for (const [id, count] of STAGES) for (let i = 0; i < count; i++) {
      await page.locator(`#${id}tab${i}`).click();
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${lang} ${id} ${i}`).toBeLessThanOrEqual(320);
      const wide = await page.locator(".bx-win").evaluateAll((wins) => wins.filter((w) => w.offsetParent).flatMap((w) => [
        w.getBoundingClientRect().right > w.parentElement.getBoundingClientRect().right + 1 && w.dataset.scene,
        ...[...w.querySelectorAll(".bx-body")].map((b) => b.scrollWidth > b.clientWidth + 1 && b.parentElement.dataset.page)].filter(Boolean)));
      expect(wide, `${lang} ${id} ${i}`).toEqual([]);
    }
  }
});

test("the catalog explorer's bars follow the filters and rows show one line of summary", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  await expect(page.locator(".v2-mix-row.p")).toBeHidden();
  await expect(page.locator(".v2-mix-row.l")).toBeHidden();
  await expect(page.locator(".v2-mix-hint")).toHaveText("Pick a province or territory to add its programs.");
  await page.selectOption("#v2ex-prov", "ON");
  await expect.poll(async () => (await page.locator(".v2-mix-row b").allTextContents()).reduce((a, b) => a + Number(b), 0))
    .toBe(await page.locator("#v2ex-n").getAttribute("data-n").then(Number));
  const line = page.locator(".v2-ex-sum").first();
  await expect(line).toBeVisible();
  expect(await line.evaluate((el) => el.offsetHeight)).toBeLessThan(26);
});

const lifeRoutes = {
  diagnosed: [["detail", "dtc"], ["topic", "documents"], ["detail", "cdb-adult"]],
  turning18: [["detail", "cdb-adult"], ["detail", "rdsp"], ["topic", "helping"]],
  parent: [["detail", "dtc"], ["detail", "child-disability-benefit"], ["browse", "family"]],
  unable: [["detail", "cpp-disability"], ["browse", "money"], ["topic", "working-on-assistance"]],
  alberta: [["topic", "moving"], ["browse", "all"], ["topic", "documents"]],
  helper: [["topic", "helping"], ["topic", "documents"], ["topic", "appeals"]],
};
for (const [situation, routes] of Object.entries(lifeRoutes)) {
  test(`first steps for ${situation} open the named pages and restore focus on return`, async ({ page }) => {
    await gotoReady(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    const row = page.locator(`[data-life-pick="${situation}"]`);
    if (situation === "alberta") await page.selectOption("#v2ex-prov", "BC");
    if (situation !== "diagnosed") await row.click();
    await expect(row).toHaveAttribute("aria-expanded", "true");
    const panel = page.locator(`#v2-life-panel-${situation}`);
    await expect(panel.getByRole("listitem")).toHaveCount(3);
    await expect(panel).toBeVisible();
    for (const [i, [route, id]] of routes.entries()) {
      const step = panel.locator(".v2-life-step").nth(i);
      await step.click();
      await expect(page.locator("html")).toHaveAttribute("data-view", route);
      if (route === "browse") {
        await expect(page.locator(`[data-btheme="${id}"]`)).toHaveAttribute("aria-pressed", "true");
        if (situation === "alberta") await expect(page.locator('[data-blevel="British Columbia"]')).toHaveAttribute("aria-pressed", "true");
        await expect(page.locator("#browseResults .benefit").first()).toBeVisible();
        await page.locator("#b-back").click();
      } else {
        expect(await page.evaluate((r) => r === "topic" ? topicId : detailId, route)).toBe(id);
        const back = page.locator(route === "topic" ? "[data-topic-back]" : "#d-back").first();
        await expect(back).toBeVisible();
        if (i === 0) await page.goBack(); else await back.click();
      }
      await expect(panel).toBeVisible();
      await expect(step).toBeFocused();
    }
  });
}

for (const [situation, who, work] of [["diagnosed", null, false], ["turning18", null, false], ["parent", "child", false], ["unable", "self", true], ["alberta", null, false], ["helper", "family", false]]) {
  test(`answering from ${situation} starts the real questionnaire with its presets`, async ({ page }) => {
    await gotoReady(page);
    await page.emulateMedia({ reducedMotion: "reduce" });
    if (situation !== "diagnosed") await page.locator(`[data-life-pick="${situation}"]`).click();
    await page.locator(`#v2-life-panel-${situation}`).getByRole("button", { name: "Answer the questions" }).click();
    await expect(page.locator("html")).toHaveAttribute("data-view", "wizard");
    await expect(page.locator("#wizard-question")).toBeFocused();
    expect(await page.evaluate(() => [answers.forWho, answers.situation?.includes("unableToWork") || false, stepIndex])).toEqual([who, work, who ? 1 : 0]);
    if (["turning18", "alberta"].includes(situation)) await expect(page.locator(".life-note")).toBeVisible();
  });
}

test("the move shortcut focuses the explorer with no province and Read Aloud includes only the open steps", async ({ page }) => {
  await gotoReady(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator('[data-life-pick="alberta"]').click();
  await page.getByRole("button", { name: /Choose your province in the explorer/ }).click();
  await expect(page.locator("#v2ex-prov")).toBeFocused();
  expect(await page.evaluate(() => {
    buildTtsUnits();
    return ttsUnits.filter(({ el }) => el.closest(".v2-life-panel")).map(({ text }) => text.trim());
  })).toEqual([
    "Check what changes after a move",
    "Moving to another province See what moves with you and what stops.",
    "Choose your province in the explorer See what’s listed where you live now.",
    "Papers programs ask for Find out how to get the papers you may need.",
    "Answer the questions",
    "Good to know: Choose your new province when asked where you live.",
  ]);
});

test("province topic counts, chips and level legends reflect the catalogue index", async ({ page }) => {
  await gotoReady(page);
  const province = page.locator("#v2cats-prov");
  await expect(province.locator("option:checked")).toHaveText("All of Canada");
  const expected = await page.evaluate(() => {
    const scopes = [null, "PE"];
    return scopes.map((scope) => Object.fromEntries(THEMES.map(({ key }) => {
      const rows = CATALOGUE_INDEX.filter(([, level, pack, category]) => level !== "Your community" && (!scope || pack === scope) && benefitTheme({ category }) === key);
      const fed = rows.filter(([, level]) => level === "Federal").length;
      const prov = rows.filter(([, level]) => [...PROVINCE_LEVELS.keys()].includes(level)).length;
      return [key, { total: rows.length, levels: [fed, prov, rows.length - fed - prov].filter(Boolean) }];
    })));
  });
  for (const [i, scope] of ["", "PE"].entries()) {
    if (scope) await province.selectOption(scope);
    for (const [key, { total, levels }] of Object.entries(expected[i])) {
      const card = page.locator(`[data-cat-theme="${key}"]`);
      await expect(card.locator(".v2-cat-n b")).toHaveText(String(total));
      const chips = await card.locator(".v2-cat-kind b").allTextContents();
      expect(chips.length).toBeLessThanOrEqual(3);
      expect(chips.reduce((sum, value) => sum + Number(value), 0)).toBe(total);
      const legend = await card.locator(".v2-cat-legend > span").allTextContents();
      expect(legend.map((text) => Number(text.split(" ").pop()))).toEqual(levels);
      if (!total) await expect(card).toContainText("None listed yet");
    }
  }
  const card = page.locator('[data-cat-theme="employment"]');
  await card.click();
  await expect(page.locator('[data-btheme="employment"]')).toHaveAttribute("aria-pressed", "true");
  await expect(page.locator('[data-blevel="Prince Edward Island"]')).toHaveAttribute("aria-pressed", "true");
  const count = expected[1].employment.total;
  await expect(page.locator("#browseCount")).toHaveText(new RegExp(`^${count}\\b`));
  await expect(page.locator("#browseResults .browse-card")).toHaveCount(count);
  await page.locator("#b-back").click();
  await expect(card).toBeFocused();
  await expect(province).toHaveValue("PE");
});

test("all 66 home topic counts match the programs Browse will show", async ({ page, browserName }) => {
  test.slow(browserName === "webkit");
  await gotoReady(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  // Safari refuses more than 100 history changes in 10 seconds, so pause between provinces there.
  const mismatches = await page.evaluate(async (pause) => {
    await ensurePacks(COVERED_PROVINCES);
    const issues = [];
    const $ = selector => document.querySelector(selector);
    for (const [code, label] of [["", "all"], ...V2_PROVINCES]) {
      if (pause) await new Promise(resolve => setTimeout(resolve, pause));
      const select = $("#v2cats-prov");
      select.value = code;
      select.dispatchEvent(new Event("change", { bubbles: true }));
      for (const { key } of THEMES) {
        const expected = CATALOGUE_INDEX.filter(([, level, pack, category]) =>
          level !== "Your community" && (!code || (SHARED_CITIES[level] || [pack]).includes(code)) && benefitTheme({ category }) === key);
        const card = $(`[data-cat-theme="${key}"]`);
        const home = Number(card.querySelector(".v2-cat-n b").textContent);
        card.click();
        const count = Number($("#browseCount").textContent.match(/^\d+/)?.[0]);
        const grid = $("#browseResults .benefits-grid[data-filling]");
        if (grid) await new Promise(resolve => {
          const observer = new MutationObserver(() => {
            if (!grid.hasAttribute("data-filling")) { observer.disconnect(); resolve(); }
          });
          observer.observe(grid, { attributeFilter: ["data-filling"] });
        });
        const browse = [...document.querySelectorAll("#browseResults .browse-card [data-id]")].map(b => b.dataset.id).sort();
        const ids = expected.map(([id]) => id).sort();
        const explorer = v2CatalogRows(code, key).map(([id]) => id).sort();
        const explorerIds = [...(code ? ids : []), ...CATALOGUE_INDEX.filter(([, level, , category]) =>
          level === "Federal" && benefitTheme({ category }) === key).map(([id]) => id)].sort();
        if (home !== count || browse.join() !== ids.join() || explorer.join() !== explorerIds.join() ||
            $(`[data-blevel="${label}"]`).getAttribute("aria-pressed") !== "true") {
          issues.push({ code, key, home, count, browse: browse.length, expected: ids.length, explorer: explorer.length });
        }
        await new Promise(resolve => {
          window.addEventListener("popstate", resolve, { once: true });
          $("#b-back").click();
        });
      }
    }
    browseTheme = "all";
    for (const scope of ["Federal", "local", "all"]) {
      browseLevel = scope;
      const ids = browseFiltered().map(b => b.id).sort();
      const expected = CATALOGUE_INDEX.filter(([, level]) => level !== "Your community" &&
        (scope === "all" || (scope === "Federal" ? level === "Federal" : benefitIsLocal({ level })))).map(([id]) => id).sort();
      if (ids.join() !== expected.join()) issues.push(scope);
    }
    return issues;
  }, browserName === "webkit" ? 1400 : 0);
  expect(mismatches).toEqual([]);
});

test("home Back reuses the original entry after a deep link, reload, language switch and Forward", async ({ page }) => {
  await gotoReady(page, "/?view=privacy");
  await page.emulateMedia({ reducedMotion: "reduce" });
  const route = page.locator("html");
  await expect(route).toHaveAttribute("data-view", "privacy");
  await page.evaluate(() => setState("landing"));
  const life = page.locator('[data-life-pick="turning18"]');
  await life.click();
  const origin = page.locator('#v2-life-panel-turning18 [data-home-return]').first();
  await origin.click();
  await expect(route).toHaveAttribute("data-view", "detail");
  expect(new URL(page.url()).search).toBe("");
  // Playwright's own reload() opens a new history entry in Firefox. A page reload, like the browser button, keeps it.
  await Promise.all([page.waitForEvent("load"), page.evaluate(() => { setTimeout(() => location.reload(), 0); })]);
  await page.waitForFunction(() => history.state !== null);
  await expect(route).toHaveAttribute("data-view", "detail");
  expect(await page.evaluate(() => history.state.homeFrom)).toBeTruthy();
  await page.locator("#langBtn").click();
  await expect(route).toHaveAttribute("lang", "fr");
  await page.locator("#d-back").click();
  await expect(origin).toBeFocused();
  await page.goBack();
  await expect(route).toHaveAttribute("data-view", "privacy");
  await page.goForward();
  await expect(origin).toBeFocused();
  await page.goForward();
  await expect(route).toHaveAttribute("data-view", "detail");
  await page.locator("#d-back").click();
  await expect(origin).toBeFocused();
});

test("French home sections reflow and the compact Safari bar cannot receive focus", async ({ page }) => {
  await gotoReady(page);
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.locator("#langBtn").click();
  const bar = page.locator(".v2-explore .bx-bar");
  await expect(bar).toHaveAttribute("aria-hidden", "true");
  await expect(bar.locator(".bx-lights i")).toHaveCount(3);
  await expect(bar.locator(".bx-url")).toHaveText("abilityfinder.ca");
  await expect(bar.locator("button, a, input, [tabindex], [contenteditable]")).toHaveCount(0);
  await expect(page.locator(".v2-ex-item .lvl-federal").first()).toHaveText("Fédéral");
  await expect(page.getByRole("heading", { name: "Par quoi commencer?" })).toBeVisible();
  await expect(page.getByRole("button", { name: /Documents demandés par les programmes \(en anglais\)/ }).first()).toBeVisible();
  await expect(page.locator("#v2cats-prov option:checked")).toHaveText("Tout le Canada");
  for (const size of ["", "160%"]) {
    await page.evaluate((value) => { document.documentElement.style.fontSize = value; }, size);
    for (const width of [1440, 768, 390, 320]) {
      await page.setViewportSize({ width, height: 900 });
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${width}px ${size}`).toBe(width);
      const overflow = await page.locator(".v2-explore, .v2-life, .v2-cats").evaluateAll((els) =>
        els.filter((el) => el.scrollWidth > el.clientWidth + 1).map((el) => el.className));
      expect(overflow).toEqual([]);
    }
  }
  await expect(bar.locator(".bx-extra").first()).toBeHidden();
  const row = page.locator('[data-life-pick="helper"]');
  await row.click();
  const panel = page.locator("#v2-life-panel-helper");
  expect((await panel.boundingBox()).y).toBeGreaterThanOrEqual((await row.boundingBox()).y + (await row.boundingBox()).height);
  await expect(panel.getByRole("button", { name: "Répondre aux questions" })).toBeVisible();
});

test("Labels say what a program is, and Maximum shows only where the amount is one", async ({ page }) => {
  await gotoReady(page);
  const got = await page.evaluate(async () => {
    await ensurePacks(["AB", "BC", "SK", "MB", "ON", "QC", "NB", "NS", "PE", "NL"]);
    const by = (id) => BENEFITS.find((b) => b.id === id);
    const types = (ids) => ids.map((id) => benefitType(by(id)));
    const tagged = BENEFITS.filter((b) => cardValue(b).includes("amount-tag"));
    return {
      income: types(["ab-income-support", "on-ontario-works", "qc-rente-invalidite", "aish", "nl-disability-benefit"]),
      tax: types(["dtc", "cwb-disability", "qc-credit-solidarite", "disability-supports-deduction"]),
      service: types(["halifax-access-a-bus", "grt-mobilityplus", "handydart-bctransit", "laval-transport-adapte", "ab-home-care", "ns-public-housing", "qc-hlm", "on-home-community-care"]),
      pass: types(["on-parking-permit", "ottawa-community-pass", "grt-cnib-pass", "ns-community-bus-pass"]),
      loan: types(["pe-severe-permanent-disability-benefit", "ab-sharp"]),
      flat: ["sk-cochlear-processor", "ns-harp", "edson-leisure-assist", "pe-caregiver-benefit"].filter((id) => tagged.includes(by(id))),
      // The record's own words or numbers must say it is a ceiling, not the badge itself.
      unsaid: tagged.filter((b) => !/up to|maximum|jusqu/i.test(cardValue(b).replace(/<span class="amount-tag">.*?<\/span>/s, ""))).map((b) => b.id),
      count: tagged.length,
    };
  });
  expect([...new Set(got.income)]).toEqual(["income"]);
  expect([...new Set(got.tax)]).toEqual(["tax"]);
  expect([...new Set(got.service)]).toEqual(["service"]);
  expect([...new Set(got.pass)]).toEqual(["discount"]);
  expect([...new Set(got.loan)]).toEqual(["loan"]);
  expect(got.flat).toEqual([]);
  expect(got.unsaid).toEqual([]);
  expect(got.count).toBeGreaterThan(20);
});

test("Result cards keep the name clear of its labels and stay inside the page", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => {
    answers = { ...BLANK(), forWho: "self", disabilities: ["physical"], disabilityVerified: "yes", ageBand: "19to59", ageGroup: "adult", province: "NL", dtc: "yes", functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"], situation: ["none"] };
    setState("results");
  });
  for (const [width, scale] of [[320, 1], [375, 1.6], [800, 1], [1024, 1], [1100, 1], [1440, 1]]) {
    await page.setViewportSize({ width, height: 900 });
    const bad = await page.evaluate((s) => {
      document.documentElement.style.setProperty("--text-scale", s);
      const out = [];
      for (const card of document.querySelectorAll(".benefit:not(.browse-card)")) {
        if (!card.getClientRects().length) continue;
        const name = card.querySelector("h3")?.textContent.trim();
        const c = card.getBoundingClientRect();
        if (c.right > innerWidth - 4) out.push(`${name}: card runs off the page`);
        const range = document.createRange(); const h = card.querySelector("h3"); if (!h) continue;
        range.selectNodeContents(h);
        const lines = [...range.getClientRects()];
        for (const label of card.querySelectorAll(".top .program-kind, .top .tag")) {
          const r = label.getBoundingClientRect();
          if (lines.some((l) => l.left < r.right - 1 && l.right > r.left + 1 && l.top < r.bottom - 2 && l.bottom > r.top + 2)) out.push(`${name}: label covers the name`);
        }
      }
      return out;
    }, scale);
    expect(bad, `${width}px at ${scale}`).toEqual([]);
  }
});
