// The calmer guide layout: facts said once, closed rows that open when something
// points at them, one focus ring, a sensible phone order, and no side scrolling.
"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const openGuide = (page, id, pack, province, section) => page.evaluate(async ([id, pack, province, section]) => {
  await ensurePacks([pack]);
  answers.province = province;
  detailFrom = "browse";
  setState("detail", { detailId: id, section });
}, [id, pack, province, section]);
const row = (page, key) => page.locator(`.detail .k-more.g-${key}`);
const noOverflow = async (page) => expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(page.viewportSize().width);

test("the facts strip matches the record and the amount is said once", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  const record = await page.evaluate(() => { const b = BENEFITS.find((x) => x.id === "aish"); return { amount: b.amount, time: b.detail.time || BENEFIT_META[b.id].wait, effort: BENEFIT_META[b.id].effort }; });
  const facts = page.locator(".detail .g-facts > div");
  await expect(facts).toHaveCount(3);
  await expect(facts.nth(0).locator(".detail-amount")).toHaveText(record.amount);
  await expect(facts.nth(1)).toContainText(record.time);
  await expect(facts.nth(2)).toContainText(record.effort);
  await expect(page.locator(".detail .detail-amount")).toHaveCount(1);
  expect((await page.locator(".detail .detail-main").textContent()).split(record.amount)).toHaveLength(2);
});

test("rows start closed, open from the keyboard and stay open after a progress change", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  expect(await page.locator(".detail .k-more[open]").count()).toBe(0);
  const tips = row(page, "tips");
  await tips.locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await expect(tips).toHaveAttribute("open", "");
  await page.locator(".side-track [data-track]").selectOption("denied");
  await expect(page.locator(".side-track [data-track]")).toBeFocused();
  await expect(row(page, "tips")).toHaveAttribute("open", "");
  // Marked as denied: that row opens by itself, the others stay closed.
  await expect(row(page, "denied")).toHaveAttribute("open", "");
  await expect(row(page, "pay")).not.toHaveAttribute("open", "");
});

test("printing opens every row and closes the ones it opened", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  for (const url of [null, "/guides/aish.html"]) {
    if (url) await page.goto(url);
    const rows = page.locator("details.k-more.g-row, details.g-show");
    const total = await rows.count();
    expect(total).toBeGreaterThan(3);
    await page.evaluate(() => window.dispatchEvent(new Event("beforeprint")));
    await expect(page.locator("details.k-more.g-row[open], details.g-show[open]")).toHaveCount(total);
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator("details.k-more.g-row[open], details.g-show[open]")).toHaveCount(0);
  }
});

test("a link into a closed row opens it, in the app and on a static guide", async ({ page }) => {
  // The guide waits for appeals.js. Slow it down, so the link must survive that wait.
  let slowed = 0;
  await page.route(/\/appeals\.js/, async (route) => { slowed++; await new Promise((done) => setTimeout(done, 400)); await route.continue(); });
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB", "forms");
  await expect(row(page, "help")).toHaveAttribute("open", "");
  await expect(page.locator('.detail .free-help [data-fh="forms"] h3')).toBeFocused();
  expect(slowed).toBe(1);
  await page.goto("/guides/aish.html");
  await page.evaluate(() => { document.querySelector(".g-tips .k-more-b").id = "probe"; location.hash = "#probe"; });
  await expect(page.locator(".g-tips")).toHaveAttribute("open", "");
  await expect(page.locator("#probe")).toBeFocused();
});

test("the progress control shows one focus ring", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  const rings = async (scope) => {
    await page.locator(`${scope} [data-track]`).first().focus();
    await page.keyboard.press("Shift+Tab");
    await page.keyboard.press("Tab");
    return page.locator(`${scope} .track`).first().evaluate((box) => [box, box.querySelector("select")].filter((el) => {
      const s = getComputedStyle(el);
      return s.outlineStyle !== "none" && parseFloat(s.outlineWidth) > 0;
    }).length);
  };
  expect(await rings(".side-track")).toBe(1);
  await page.evaluate(() => { setStage("aish", "saved"); setState("applications"); });
  expect(await rings(".apps-control")).toBe(1);
});

test("paper checks agree across results, full and static guides and clear with local data", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(async () => {
    await ensurePacks(["AB"]);
    answers = { ...BLANK(), province: "AB", ageGroup: "adult", ageBand: "19to59", prolonged: "yes", certifier: "yes" };
    setStage("dtc", "saved");
    setState("results");
  });
  const ticks = async () => page.evaluate(async () => (await AbilityFinderDB.loadState({})).topicTicks || []);
  const toggle = page.locator('[data-guide-toggle="dtc"]');
  await toggle.click();
  const inline = page.locator('#guide-panel-dtc');
  const box = inline.getByRole('checkbox').first();
  const id = await box.getAttribute('data-doc-tick');
  const num = await inline.getByRole('checkbox').count();
  expect(id).toMatch(/^doc:dtc:[0-9a-f]{8}$/);
  await box.focus();
  const scroll = await page.evaluate(() => window.scrollY);
  await page.keyboard.press('Space');
  await expect(box).toBeChecked();
  await expect(box).toBeFocused();
  expect(await page.evaluate(() => window.scrollY)).toBe(scroll);
  await expect(inline.locator('.guide-papers [role="status"]')).toHaveText(`1 of ${num} ready`);
  await expect(inline.locator('[data-doc-total]')).toHaveText(`1 of ${num}`);
  await expect.poll(ticks).toEqual([id]);
  await inline.locator('[data-open-full-guide]').click();
  await expect(page.locator(`[data-doc-tick="${id}"]`)).toBeChecked();
  await page.getByRole('link', { name: `Papers ready: 1 of ${num}` }).click();
  await expect(page.locator('.guide-papers h2')).toBeFocused();
  await page.reload();
  await expect(page.locator(`[data-doc-tick="${id}"]`)).toBeChecked();

  const snapshot = async () => page.evaluate(() => AbilityFinderDB.loadState({}));
  const before = await snapshot();
  await page.goto('/guides/dtc.html');
  const staticBox = page.locator(`[data-doc-tick="${id}"]`);
  await expect(staticBox).toBeChecked();
  await staticBox.uncheck();
  await expect(page.locator('[data-doc-total]')).toHaveText(`0 of ${num}`);
  const { topicTicks, ...unchanged } = before;
  await expect.poll(snapshot).toEqual(unchanged);
  await gotoReady(page);
  await expect(page.locator(`[data-doc-tick="${id}"]`)).not.toBeChecked();
  await page.locator(`[data-doc-tick="${id}"]`).check();
  await expect.poll(ticks).toEqual([id]);
  page.on('dialog', dialog => dialog.accept());
  await page.locator('#brandHome, .brand').first().click();
  await expect.poll(ticks).toEqual([]);
  await page.goto('/guides/dtc.html');
  await expect(staticBox).not.toBeChecked();
});

test("a federal paper mark and both counts follow the language", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => setState("detail", { detailId: "oas-gis" }));
  const papers = page.locator('.guide-papers');
  const box = papers.getByRole('checkbox').first();
  const count = papers.locator('[data-doc-count]');
  const total = page.locator('[data-doc-total]');
  const id = await box.getAttribute('data-doc-tick');
  await box.check();
  await expect(count).toHaveText('1 of 4 ready');
  await page.locator('#langBtn').click();
  await expect(box).toHaveAttribute('data-doc-tick', id);
  await expect(box).toBeChecked();
  await expect(count).toHaveText('Documents prêts : 1 sur 4');
  await expect(total).toHaveText('1 sur 4');
  await box.uncheck();
  await page.locator('#langBtn').click();
  await expect(box).not.toBeChecked();
  await expect(count).toHaveText('0 of 4 ready');
  await expect(total).toHaveText('0 of 4');
});

test("unchecking a federal paper clears both its old French and current IDs", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => {
    const b = BENEFITS.find(b => b.id === "oas-gis");
    topicTicks = [b.detail.documents[0], b.fr.detail.documents[0]].map(text => AbilityFinderState.docTickId(b.id, text));
    setState("detail", { detailId: b.id });
  });
  const box = page.locator('.guide-papers').getByRole('checkbox').first();
  await expect(box).toBeChecked();
  await box.uncheck();
  await expect.poll(() => page.evaluate(() => topicTicks)).toEqual([]);
  await page.locator('#langBtn').click();
  await expect(box).not.toBeChecked();
  await expect(page.locator('[data-doc-total]')).toHaveText('0 sur 4');
});

test("an old French paper tick shows on the separate guide page and stays off once cleared", async ({ page }) => {
  await gotoReady(page);
  await page.evaluate(() => {
    const b = BENEFITS.find(b => b.id === "oas-gis");
    topicTicks = [AbilityFinderState.docTickId(b.id, b.fr.detail.documents[0])];
    notifyStateChange("topicTicks");
  });
  const saved = () => page.evaluate(async () => (await new IndexedDBManager().loadState(null))?.topicTicks ?? []);
  await expect.poll(async () => (await saved()).length).toBe(1);
  await page.goto('/guides/oas-gis.html');
  const box = page.locator('[data-guide-papers] [data-doc-tick]').first();
  await expect(box).toBeChecked();
  await box.uncheck();
  await expect.poll(saved).toEqual([]);
  await page.reload();
  await expect(page.locator('[data-doc-count]')).toHaveText(/^0 of/);
  await expect(box).not.toBeChecked();
});

test("a static guide can save a paper under Show more on a first visit", async ({ page }) => {
  await page.goto('/guides/london-ontario-renovates.html');
  const more = page.locator('.guide-papers .g-show');
  const box = more.getByRole('checkbox', { includeHidden: true }).first();
  await expect(box).toBeHidden();
  await more.locator('summary').first().click();
  await expect(box).not.toBeChecked();
  await box.check();
  const id = await box.getAttribute('data-doc-tick');
  await expect.poll(() => page.evaluate(() => AbilityFinderDB.loadState(null))).toMatchObject({ schemaVersion: 2, topicTicks: [id], view: 'landing' });
  await page.reload();
  await more.locator('summary').first().click();
  await expect(box).toBeChecked();
  await expect(page.locator('.doc-count')).toHaveText(/^1 of \d+ ready$/);
  await page.getByRole('link', { name: 'Answer the questions' }).click();
  await expect.poll(() => page.evaluate(() => history.state?.view)).toBe('wizard');
});

test("a long paper's disclosure does not toggle its check, and both states print", async ({ page }) => {
  await page.goto('/guides/windsor-affordable-pass.html');
  const item = page.locator('.doc-list li').filter({ has: page.locator('.k-rest') });
  const disclosure = item.locator('summary');
  const box = item.getByRole('checkbox');
  await expect(box).not.toBeChecked();
  await disclosure.click();
  await expect(disclosure.locator('..')).toHaveAttribute('open', '');
  await expect(box).not.toBeChecked();
  await item.locator('label .doc-text').click();
  await expect(box).toBeChecked();
  await page.evaluate(() => window.dispatchEvent(new Event('beforeprint')));
  await page.emulateMedia({ media: 'print' });
  const appearance = input => input.evaluate(el => {
    const css = getComputedStyle(el);
    return { border: css.borderTopColor, tick: getComputedStyle(el, '::after').borderRightWidth };
  });
  expect(await appearance(box)).toEqual({ border: 'rgb(0, 0, 0)', tick: '2px' });
  expect(await appearance(page.locator('.doc-list input:not(:checked)').first())).toEqual({ border: 'rgb(0, 0, 0)', tick: '0px' });
});

test("on a phone the apply button comes before the first section", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 844 });
  await gotoReady(page);
  await openGuide(page, "aish", "AB", "AB");
  for (const url of [null, "/guides/aish.html"]) {
    if (url) await page.goto(url);
    const button = page.locator(".g-phone .g-primary");
    await expect(button).toBeVisible();
    await expect(page.locator(".side-card .g-primary")).toBeHidden();
    const y = async (locator) => (await locator.boundingBox()).y;
    expect(await y(button)).toBeGreaterThan(await y(page.locator(".g-facts")));
    expect(await y(button)).toBeLessThan(await y(page.locator(".detail-main > section.guide-block").first()));
    expect(await y(page.locator(".side-card"))).toBeGreaterThan(await y(page.locator(".g-more")));
  }
});

test("no side scrolling at 320px, app and static, with every row open", async ({ page }) => {
  test.setTimeout(90000);
  await page.setViewportSize({ width: 320, height: 800 });
  await gotoReady(page);
  const guides = [["dtc", "AB", "AB"], ["odsp", "ON", "ON"], ["aish", "AB", "AB"], ["qc-aide-sociale", "QC", "QC"], ["csg-dse", "AB", "AB"]];
  const openAll = () => page.evaluate(() => document.querySelectorAll("details").forEach((d) => { d.open = true; }));
  for (const [id, pack, province] of guides) {
    await openGuide(page, id, pack, province);
    await openAll();
    await noOverflow(page);
  }
  for (const [id] of guides) {
    await page.goto(`/guides/${id}.html`);
    await openAll();
    await noOverflow(page);
  }
});

test("the DTC's three routes are closed rows under the sentence that names them", async ({ page }) => {
  await gotoReady(page);
  await openGuide(page, "dtc", "AB", "AB");
  const record = await page.evaluate(() => BENEFITS.find((x) => x.id === "dtc").detail.aboutList);
  await expect(page.locator(".detail .g-main, .detail .detail-main").getByText(record.lead, { exact: true })).toBeVisible();
  const routes = page.locator(".detail .g-routes > details");
  await expect(routes).toHaveCount(3);
  await expect(routes.locator(":scope > summary h3")).toHaveText(["Marked restriction", "Cumulative effect", "Life-sustaining therapy"]);
  await expect(routes.locator(":scope > summary .k-more-h").first()).toHaveText(/three times as long even with treatment and devices, generally at least 90% of the time.*12 continuous months/);
  for (let i = 0; i < 3; i++) {
    const route = routes.nth(i);
    await expect(route).not.toHaveAttribute("open", "");
    expect((await route.locator(".k-more-b").textContent()).replace(/\s+/g, "")).toBe(record.items[i].replace(/\s+/g, ""));
    expect((await route.locator(":scope > summary").boundingBox()).height).toBeGreaterThanOrEqual(44);
  }
  await routes.nth(1).locator(":scope > summary").focus();
  await page.keyboard.press("Enter");
  await expect(routes.nth(1)).toHaveAttribute("open", "");
  await page.evaluate(() => render());
  await expect(routes.nth(1)).toHaveAttribute("open", "");
  await page.evaluate(() => dispatchEvent(new Event("beforeprint")));
  await expect(page.locator(".detail .g-routes > details[open]")).toHaveCount(3);
  await page.evaluate(() => dispatchEvent(new Event("afterprint")));
  await expect(page.locator(".detail .g-routes > details[open]")).toHaveCount(1);
});

test("the static DTC page has the same rows and they work without JavaScript", async ({ browser, baseURL }) => {
  const context = await browser.newContext({ javaScriptEnabled: false, baseURL });
  const page = await context.newPage();
  await page.goto("/guides/dtc.html");
  const routes = page.locator(".g-routes > details");
  await expect(routes).toHaveCount(3);
  await routes.first().locator(":scope > summary").click();
  await expect(routes.first().locator(".k-more-b p").first()).toBeVisible();
  const box = page.locator('.doc-list input').first();
  await box.check();
  await expect(box).toBeChecked();
  await context.close();
});

test("an explanation behind Read the rest stays closed, then stays open after a re-render", async ({ page }) => {
  await gotoReady(page);
  const id = await page.evaluate(async () => {
    await ensurePacks(["AB", "BC", "ON"]);
    return BENEFITS.find((b) => b.note && AbilityFinderTopicIndex.ui.prose(b.note).includes("k-rest"))?.id
      || BENEFITS.find((b) => b.detail?.about && b.detail.about !== b.summary && !b.detail.aboutList && AbilityFinderTopicIndex.ui.prose(b.detail.about).includes("k-rest"))?.id;
  });
  expect(id).toBeTruthy();
  await page.evaluate((id) => { detailFrom = "browse"; setState("detail", { detailId: id }); }, id);
  const rest = page.locator(".detail .k-rest").first();
  const summary = rest.locator(":scope > summary");
  await expect(summary).toContainText("Read the rest");
  expect((await summary.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(rest.locator(":scope > p")).toBeHidden();
  await summary.click();
  await expect(rest.locator(":scope > p")).toBeVisible();
  await page.waitForFunction(() => [...guideRowState].some(([key, open]) => key.includes(":rest-") && open));
  await page.evaluate(() => render());
  await expect(page.locator(".detail .k-rest").first()).toHaveAttribute("open", "");
  await noOverflow(page);
});
