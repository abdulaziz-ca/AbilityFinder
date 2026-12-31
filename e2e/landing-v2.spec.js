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

// "Start with one": the tax credit, then the four programs that need it.
test("Start with one shows the data's own amounts, and every block opens its guide and comes back", async ({ page }) => {
  await gotoReady(page);
  const section = page.locator(".v2-start");
  await expect(section.locator("h2")).toHaveText("Start with one. Four more can follow.");
  await expect(section.locator(".st-amt strong")).toHaveText(["$204.20", "$290", "$4,500", "$843"]);
  const shown = await section.locator(".st-card").evaluateAll((cards) => cards.map((c) => [
    Number(c.querySelector("strong").textContent.replace(/[^0-9.]/g, "")), c.querySelector(".st-amt small:last-child").textContent, c.dataset.startGuide]));
  const data = await page.evaluate(() => V2_START.map(([id]) => BENEFIT_VALUES[id]));
  shown.forEach(([amount, period], i) => {
    expect(amount).toBe(data[i].monthlyMax || data[i].annualMax);
    expect(period).toBe(data[i].monthlyMax ? "a month" : "a year");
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
    return [ttsUnits.some((el) => el.closest(".v2-start")), ttsUnits.some((el) => el.closest(".bx-win"))];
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
  expect(await windowState(panel)).toEqual(before);
});

// One window per tab in "How it works" and "Everything you need to apply".
const windowState = (loc) => loc.evaluate((root) => { const win = root.matches(".bx-win") ? root : root.querySelector(".bx-win"); return {
  scene: win.dataset.scene,
  tabs: [...win.querySelectorAll(".bx-tab")].filter((el) => el.getClientRects().length).length,
  height: Math.round(win.getBoundingClientRect().height),
  pointer: win.querySelector(".bx-ptr").style.transform,
  classes: [...win.querySelectorAll(".bx-body *")].map((el) => el.getAttribute("class")).join(),
}; });
const STAGES = [["v2how", 3], ["v2feat", 4]];
test("Safari chrome centers the address, keeps two tabs equal, and omits single-tab strips", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const win = page.locator("#v2howpanel2 .bx-win");
  await expect(page.locator(".bx-win:not(.has-tabs) .bx-tabs")).toHaveCount(0);
  await expect(page.locator(".bx-win .bx-tabs")).toHaveCount(1);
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
  await expect(page.locator(".bx-win")).toHaveCount(7);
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
