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
  await expect(page.locator(".eyebrow").first()).toHaveText(/Canada-wide/);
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
  const pause = page.locator(".v2-compare .v2-pause");
  await pause.scrollIntoViewIfNeeded();
  if (await pause.isVisible()) {
    await pause.click();
    await expect(pause).toHaveAttribute("aria-pressed", "true");
    await expect(pause).toHaveAttribute("aria-label", "Play animation");
  }
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.reload();
  await expect(page.locator(".v2-compare .v2-pause")).toBeHidden();
  await expect(page.locator(".v2-cmp")).toHaveAttribute("data-step", "4");
});

test("turning on less motion in the accessibility menu stops the landing demos at once", async ({ page }) => {
  await gotoReady(page);
  await expect(page.locator(".v2-compare .v2-pause")).toBeVisible();
  await page.locator("#a11yFab").click();
  await page.locator('.a11y-toggle[data-toggle="motion"]').click();
  await expect(page.locator("html")).not.toHaveClass(/\bmotion\b/);
  await expect(page.locator(".v2-compare .v2-pause")).toBeHidden();
  await expect(page.locator(".v2-cmp")).toHaveAttribute("data-step", "4");
  expect(await planState(page)).toMatchObject({ bars: 3, chips: 4, dot: 17, arrow: 1, next: true });
});

test("results overview counts match the lists and its tiles jump to their sections", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    answers = { ...BLANK(), province: "AB", city: "Calgary", forWho: "self", ageBand: "19to59", ageGroup: "adult", citizenPR: true,
      disabilities: ["physical"], functionalNeeds: ["mobility"], income: "low" };
    await ensurePacks(["AB"]); setState("results");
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
  await expect(page.locator('[data-bdis="physical"]')).toHaveText("Physique / mobilité");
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
// The left window only: the plan beside it is read by planState.
const demoState = (page) => page.locator(".v2-cmp").evaluate((cmp) => { const demo = cmp.querySelector(".v2-cmp-pane.bad"); return {
  scene: cmp.dataset.scene,
  step: cmp.dataset.step,
  typed: [...demo.querySelectorAll(".js-type")].map((el) => el.textContent),
  badge: Number(demo.querySelector(".js-tabs").textContent),
  drawn: [...demo.querySelectorAll(".bx-tab")].filter((el) => el.getClientRects().length).length,
  height: Math.round(demo.getBoundingClientRect().height),
  pointer: demo.querySelector(".bx-ptr").style.transform,
}; });
const showDemo = (page) => page.locator(".v2-cmp").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));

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
  const held = await demoState(page), heldPlan = await planState(page);
  await page.waitForTimeout(1200);
  expect(await demoState(page)).toEqual(held);
  expect(await planState(page)).toEqual(heldPlan);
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
  await expect(page.locator(".v2-cmp [href], .v2-cmp button, .v2-cmp input, .v2-cmp [tabindex]")).toHaveCount(0);
});

test("Read Aloud includes the summary but no fictional advice", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  expect(await page.evaluate(() => {
    buildTtsUnits();
    return [ttsUnits.some(el => el.closest(".v2-compare .sr-only")), ttsUnits.some(el => el.closest(".v2-demo"))];
  })).toEqual([true, false]);
});

test("language switch preserves Pause and elapsed time, and French search text names benefits and the alinéa", async ({ page }) => {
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

test("print holds the transition pointer, search presses a visible suggestion and each new tab matches its page", async ({ page }) => {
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
const STAGES = [["v2how", 3], ["v2feat", 4]];
const planState = (page) => page.locator(".v2-cmp-pane.good").evaluate((pane) => ({
  bars: pane.querySelectorAll(".pl-bar.in").length,
  chips: pane.querySelectorAll(".pl-chip.in").length,
  dot: Number(pane.querySelector(".pl-feed circle").getAttribute("cy")),
  arrow: 1 - Number(pane.querySelector(".pl-draw").getAttribute("stroke-dashoffset")),
  next: pane.querySelector(".pl-next").classList.contains("in"),
  height: Math.round(pane.getBoundingClientRect().height),
}));

test("the roadmap highlights chips, bars and the dependency without resizing", async ({ page }) => {
  await page.clock.install();
  await gotoReady(page);
  await showDemo(page);
  await expect(page.locator(".v2-cmp-pane.good .bx-win, .v2-plan ol")).toHaveCount(0);
  await expect(page.locator(".pl-bar b")).toHaveText(["Disability Tax Credit", "Ontario Disability Support Program", "Canada Disability Benefit"]);
  await expect(page.locator(".pl-chip > span")).toHaveText(["Adult", "Ontario", "Long-term disability", "Low income"]);
  await page.clock.pauseAt(await page.evaluate(() => Date.now()) + 300);
  const seen = [await planState(page)];
  await expect.poll(async () => {
    await page.clock.runFor(300);
    const now = await planState(page);
    seen.push(now);
    return now.next;
  }, { timeout: 60_000, intervals: [20] }).toBe(true);
  expect([...new Set(seen.map((s) => s.bars))]).toEqual(expect.arrayContaining([1, 2, 3]));
  expect(seen.some((s) => s.dot > 3 && s.dot < 17)).toBe(true);
  expect(seen.some((s) => s.arrow > 0 && s.arrow < 1)).toBe(true);
  for (let i = 1; i < seen.length; i++) for (const key of ["bars", "chips", "dot", "arrow"]) {
    expect(seen[i][key], key).toBeGreaterThanOrEqual(seen[i - 1][key]);
  }
  expect(seen.at(-1)).toMatchObject({ bars: 3, chips: 4, arrow: 1, dot: 17 });
  expect(new Set(seen.map((s) => s.height)).size).toBe(1);
});

test("every roadmap frame is readable, with concurrent starts and a later bar on desktop", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoReady(page);
  const frames = await page.locator(".v2-compare").evaluate((section) => {
    const plan = section.querySelector(".v2-plan"), browser = section.querySelector(".bx-win");
    const wideArrow = plan.querySelector(".pl-curve");
    const text = [...section.querySelectorAll(".pl-label, .pl-chip > span, .pl-detail > *, .pl-next b, .good .v2-cmp-end")];
    const schedule = [300, 700, 1100, 1500, 2200, 2900, 3600, 4300, 5200];
    return [0, ...schedule.flatMap(at => [at - 1, at])].map(time => {
      v2Observers.forEach(io => io.disconnect());
      v2Observers.clear();
      v2DemoResume = { paused: true, time };
      v2Demo(section);
      const p = plan.getBoundingClientRect(), b = browser.getBoundingClientRect();
      const [credit, ontario, benefit] = [...plan.querySelectorAll(".pl-bar")].map(el => el.getBoundingClientRect());
      const visible = text.every(el => {
        const r = el.getBoundingClientRect();
        if (!r.width || !r.height || getComputedStyle(el).visibility !== "visible") return false;
        if (r.left < p.left - 1 || r.right > p.right + 1) return false;
        for (let item = el; item !== section; item = item.parentElement) if (getComputedStyle(item).opacity !== "1") return false;
        return true;
      });
      const aligned = Math.abs(p.top - b.top) < 1 && Math.abs(p.bottom - b.bottom) < 1;
      const columns = Math.abs(credit.left - ontario.left) < 1 && Math.abs(credit.right - ontario.right) < 1 &&
        credit.bottom <= ontario.top && ontario.bottom <= benefit.top && benefit.left > credit.right && wideArrow.getBoundingClientRect().width > 0;
      return { active: [...plan.querySelectorAll("[data-at].in")].map(el => Number(el.dataset.at)), expected: schedule.filter(at => at <= time), visible, aligned, columns };
    });
  });
  for (const frame of frames) {
    expect(frame.active).toEqual(frame.expected);
    expect(frame).toMatchObject({ visible: true, aligned: true, columns: true });
  }
  await expect(page.locator(".v2-compare > .sr-only")).toContainText(/Disability Tax Credit.*Ontario Disability Support Program.*Apply at the same time\..*Once the tax credit is approved: Canada Disability Benefit\. Needs the tax credit first\./s);
  const withoutClock = await page.evaluate(() => {
    const template = document.createElement("template");
    template.innerHTML = v2Plan();
    return [template.content.querySelectorAll("[data-at].in").length, template.content.querySelector(".pl-link").classList.contains("pl-linked"),
      template.content.querySelector(".pl-draw").getAttribute("stroke-dashoffset"), template.content.querySelector(".pl-feed circle").getAttribute("cy")];
  });
  expect(withoutClock).toEqual([9, true, "0", "17"]);
});

test("Safari chrome centers the address, keeps crowded tabs equal, and omits single-tab strips", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const comparison = page.locator(".bad .bx-win");
  await expect(page.locator(".bx-win:not(.has-tabs) .bx-tabs")).toHaveCount(0);
  await expect(page.locator(".bx-win .bx-tabs")).toHaveCount(2);
  await expect(page.locator("#v2howpanel0 .bx-url")).toHaveText("abilityfinder.ca");
  for (const width of [1440, 375, 320]) {
    await page.setViewportSize({ width, height: 800 });
    expect(await page.locator("#v2howpanel0 .bx-url").evaluate(el => el.scrollWidth <= el.clientWidth)).toBe(true);
    const { gap, centered, equalTabs, clippedIcons, overflow, extras } = await comparison.evaluate(win => {
      const box = el => el.getBoundingClientRect();
      const bar = box(win.querySelector(".bx-bar")), addr = box(win.querySelector(".bx-addr")), strip = box(win.querySelector(".bx-tabs"));
      const tabs = [...win.querySelectorAll(".bx-tab:not([hidden])")];
      return {
        gap: Math.abs(strip.top - bar.bottom),
        centered: Math.abs((addr.left + addr.right) - (bar.left + bar.right)) < 2,
        equalTabs: tabs.length === 12 && tabs.every(tab => Math.abs(box(tab).width - box(tabs[0]).width) < 1),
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
    await expect(comparison.locator(".bx-x:visible")).toHaveCount(1);
    await expect(comparison.locator(".bx-tt:visible")).toHaveCount(0);
  }
});

test("one Pause holds both sides of the comparison", async ({ page }) => {
  await gotoReady(page);
  await showDemo(page);
  await expect.poll(async () => (await planState(page)).bars, { timeout: 20_000, intervals: [100] }).toBe(1);
  await page.locator(".v2-compare .v2-pause").click();
  const held = [await demoState(page), await planState(page)];
  await page.waitForTimeout(2500);
  expect([await demoState(page), await planState(page)]).toEqual(held);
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
  expect(await planState(page)).toMatchObject({ bars: 3, chips: 4, dot: 17, arrow: 1, next: true });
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
  expect(await page.evaluate(() => { buildTtsUnits(); return ttsUnits.some((el) => el.closest(".bx-win")); })).toBe(false);
});

test("at 320px the page and every demo fit, in English and French", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.setViewportSize({ width: 320, height: 700 });
  await gotoReady(page);
  for (const lang of ["en", "fr"]) {
    if (lang === "fr") await page.evaluate(() => toggleLang());
    expect(await planState(page)).toMatchObject({ bars: 3, chips: 4, dot: 17, arrow: 1, next: true });
    await expect(page.locator(".pl-next .pl-label")).toHaveText(lang === "fr" ? "Prochaine étape" : "Next step");
    const fits = () => page.locator(".v2-cmp").evaluate(cmp => {
      const plan = cmp.querySelector(".v2-plan"), win = cmp.querySelector(".bx-win");
      const group = [...plan.querySelectorAll(".pl-start, .pl-bar, .pl-down, .pl-later")].map(el => el.getBoundingClientRect());
      return Math.abs(plan.offsetHeight - win.offsetHeight) <= 1 &&
        plan.scrollHeight === plan.clientHeight && plan.scrollWidth === plan.clientWidth &&
        group.every((r, i) => r.height > 0 && (!i || group[i - 1].bottom <= r.top)) &&
        [...plan.querySelectorAll(".pl-bar")].every(bar => {
          const box = bar.getBoundingClientRect(), text = bar.querySelector(".pl-detail").getBoundingClientRect();
          return text.right <= box.right && text.bottom <= box.bottom;
        });
    });
    expect(await fits(), `${lang} roadmap`).toBe(true);
    await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
    expect(await fits(), `${lang} roadmap with 200% text`).toBe(true);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
    await page.evaluate(() => { document.documentElement.style.fontSize = ""; });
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
  await expect(page.locator(".v2-mix-row.p b")).toHaveText("Pick a province");
  await page.selectOption("#v2ex-prov", "ON");
  await expect.poll(async () => (await page.locator(".v2-mix-row b").allTextContents()).reduce((a, b) => a + Number(b), 0))
    .toBe(await page.locator("#v2ex-n").getAttribute("data-n").then(Number));
  const line = page.locator(".v2-ex-sum").first();
  await expect(line).toBeVisible();
  expect(await line.evaluate((el) => el.offsetHeight)).toBeLessThan(26);
});
