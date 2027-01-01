const { test, expect } = require("@playwright/test");
const { gotoReady, menuGo } = require("./app-ready");

const visible = (page) => page.locator("#headerMenuPanel .header-menu-item:visible").evaluateAll((els) => els.map((el) => el.dataset.nav));

test("the menu opens short, shows one section at a time and forgets it when closed", async ({ page, browserName }) => {
  await gotoReady(page);
  const toggle = page.locator("#headerMenuToggle"), panel = page.locator("#headerMenuPanel");
  await toggle.click();
  expect(await visible(page)).toEqual(["start", "applications"]);
  const sections = panel.locator(".menu-group-btn");
  await expect(sections).toHaveCount(3);
  const help = panel.getByRole("button", { name: /^Get help/ }), about = panel.getByRole("button", { name: /^About this site/ });
  // Keyboard only.
  await help.focus();
  await page.keyboard.press("Enter");
  await expect(help).toHaveAttribute("aria-expanded", "true");
  await expect(page.getByRole("group", { name: "Get help" })).toBeVisible();
  // Safari moves between buttons with Option+Tab unless full keyboard access is on.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(panel.locator('[data-nav="help-today"]')).toBeFocused();
  await about.click();
  await expect(help).toHaveAttribute("aria-expanded", "false");
  expect(await visible(page)).toEqual(["start", "applications", "about", "updates", "impact", "professionals", "support", "backup", "privacy"]);
  await about.click();
  expect(await visible(page)).toEqual(["start", "applications"]);
  await help.click();
  await page.keyboard.press("Escape");
  await expect(panel).toBeHidden();
  await expect(toggle).toBeFocused();
  await toggle.click();
  expect(await visible(page)).toEqual(["start", "applications"]);
});

test("every menu link opens its page, and the footer keeps six links", async ({ page }) => {
  test.slow();
  await gotoReady(page);
  await expect(page.locator(".site-footer .linklike")).toHaveText(["Help today", "About & how we verify", "Privacy & disclaimer", "Contact", "Accessibility statement", "Support AbilityFinder"]);
  const seen = new Set();
  for (const nav of ["browse", "grants", "coverage", "appeals", "ask-why", "payments", "moving", "turning-65", "helping", "find-practitioner", "after-dtc", "organizations", "about", "updates", "impact", "backup", "privacy", "support", "professionals"]) {
    await menuGo(page, nav);
    await expect(page.locator("#headerMenuPanel")).toBeHidden();
    const heading = page.locator("#app h1").first();
    await expect(heading).toBeVisible();
    await expect.poll(async () => seen.has(await heading.textContent()), nav).toBe(false);
    seen.add(await heading.textContent());
  }
});

for (const height of [480, 640]) for (const [group, end] of [["about", "professionals"], ["help", "turning-65"]]) {
  test(`at 320 by ${height} every item of the long ${group} section can be reached, in French too`, async ({ page }) => {
    await page.setViewportSize({ width: 320, height });
    await gotoReady(page);
    await page.locator("#langBtn").click();
    await page.locator("#headerMenuToggle").click();
    await page.locator(`[aria-controls="menuGroup-${group}"]`).click();
    await expect(page.locator(`#menuGroup-${group}`)).toBeVisible();
    const size = await page.locator("#headerMenuPanel").evaluate((el) => ({ wide: el.scrollWidth - el.clientWidth, page: document.documentElement.scrollWidth }));
    expect(size.wide).toBeLessThanOrEqual(0);
    expect(size.page).toBeLessThanOrEqual(320);
    const last = page.locator('#headerMenuPanel [data-nav="' + end + '"]');
    await last.scrollIntoViewIfNeeded();
    // Measured, not toBeInViewport: WebKit reports 0 for a fixed panel inside the blurred header. The click below hit-tests it.
    const spot = await last.boundingBox();
    expect(spot.y).toBeGreaterThanOrEqual(0);
    expect(spot.y + spot.height).toBeLessThanOrEqual(height);
    await last.click();
    await expect(page.locator("#headerMenuPanel")).toBeHidden();
    await expect(page.locator("#app h1").first()).toBeVisible();
  });
}

test("choosing the page you are on keeps keyboard focus", async ({ page }) => {
  await gotoReady(page, "/?view=backup");
  await page.locator("#headerMenuToggle").click();
  await page.locator('[aria-controls="menuGroup-about"]').click();
  await page.locator('#headerMenuPanel [data-nav="backup"]').press("Enter");
  await expect(page.locator("#headerMenuPanel")).toBeHidden();
  expect(await page.evaluate(() => document.activeElement === document.body)).toBe(false);
});

test("at 760px and double text size the right pane opens without moving the left", async ({ page }) => {
  await page.setViewportSize({ width: 760, height: 480 });
  await gotoReady(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  const toggle = page.locator("#headerMenuToggle"), panel = page.locator("#headerMenuPanel");
  await toggle.click();
  const help = panel.getByRole("button", { name: "Get help", exact: true });
  const find = panel.getByRole("button", { name: "Find my benefits", exact: true });
  // Focus scrolls the left list at this size; opening the pane must not scroll it again.
  await help.focus();
  const before = await find.boundingBox();
  const closed = await panel.boundingBox();
  await page.keyboard.press("ArrowRight");
  const first = panel.getByRole("link", { name: "Help today", exact: true });
  await expect(first).toBeFocused();
  await expect(first).toHaveAccessibleDescription("Food, shelter or a crisis line.");
  await expect.poll(async () => (await panel.boundingBox()).width).toBeGreaterThan(closed.width + 300);
  const open = await panel.boundingBox();
  expect(open.x + open.width).toBeLessThanOrEqual(760);
  expect(await find.boundingBox()).toEqual(before);
  expect((await first.boundingBox()).x).toBeGreaterThan(before.x + before.width);
  await first.press("ArrowLeft");
  await expect(help).toBeFocused();
  await expect(help).toHaveAttribute("aria-expanded", "false");
  await page.locator("#brandHome").dispatchEvent("click");
  await expect(panel).toBeHidden();
});

test("phone drill-in focuses Back and makes the covered list inert", async ({ page, browserName }) => {
  await page.setViewportSize({ width: 375, height: 640 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  await gotoReady(page);
  const toggle = page.locator("#headerMenuToggle"), panel = page.locator("#headerMenuPanel");
  await toggle.click();
  const section = panel.locator('[aria-controls="menuGroup-help"]');
  await section.press("Enter");
  const back = panel.getByRole("button", { name: "Back", exact: true });
  await expect(back).toBeFocused();
  expect((await back.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await expect(panel.locator(".menu-layout > button[inert]")).toHaveCount(5);
  const first = panel.locator('[data-nav="help-today"]');
  // Safari reaches buttons with Option+Tab unless the system setting is on.
  await page.keyboard.press(browserName === "webkit" ? "Alt+Tab" : "Tab");
  await expect(first).toBeFocused();
  expect(await panel.locator("#menuGroup-help").evaluate(el => el.getAnimations({ subtree: true }).length)).toBe(0);
  await back.press("Enter");
  await expect(section).toBeFocused();
  await expect(section).toHaveAttribute("aria-expanded", "false");
  await expect(panel.locator(".menu-layout > button[inert]")).toHaveCount(0);
  await section.press("ArrowRight");
  await expect(first).toBeFocused();
  await page.keyboard.press("Escape");
  await expect(toggle).toBeFocused();
  await toggle.press("Enter");
  await expect(section).toHaveAttribute("aria-expanded", "false");
  await expect(back).toBeHidden();
});

test("the coverage page's list buttons open their pages", async ({ page }) => {
  for (const name of ["grants", "organizations"]) {
    await gotoReady(page);
    await menuGo(page, "coverage");
    const before = await page.locator("#app h1").first().textContent();
    await page.locator(`#app [data-info-nav="${name}"]`).click();
    await expect(page.locator("#app h1").first()).not.toHaveText(before);
  }
});

test("on wide screens About groups work and data in two roomy columns", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoReady(page);
  await page.locator("#headerMenuToggle").click();
  await page.locator('[aria-controls="menuGroup-about"]').press("Enter");
  const work = page.getByRole("group", { name: "Our work" });
  const data = page.getByRole("group", { name: "Your data" });
  await expect(work.getByRole("button")).toHaveCount(5);
  await expect(data.getByRole("button")).toHaveCount(2);
  const [a, b] = await Promise.all([work.boundingBox(), data.boundingBox()]);
  expect(b.x).toBeGreaterThan(a.x + a.width);
  expect(Math.abs(a.y - b.y)).toBeLessThan(1);
  for (const item of await work.getByRole("button").all()) {
    expect((await item.boundingBox()).height).toBeGreaterThanOrEqual(64);
    await expect(item.locator(".menu-icon")).toHaveCSS("width", "50px");
  }
});

test("on a phone the round buttons show on the home page only, and the menu opens both panels everywhere", async ({ page }) => {
  await page.setViewportSize({ width: 375, height: 740 });
  await gotoReady(page);
  const toggle = page.locator("#headerMenuToggle"), ask = page.locator("#askFab"), access = page.locator("#a11yFab");
  await expect(ask).toBeVisible();
  await expect(access).toBeVisible();
  for (const view of ["browse", "wizard", "results", "applications", "privacy"]) {
    await page.evaluate((v) => setState(v), view);
    await expect(ask).toBeHidden();
    await expect(access).toBeHidden();
  }
  for (const view of ["privacy", "backup"]) for (const [name, dialog, close] of [["Ask a question", "#askPanel", "#askClose"], ["Accessibility", "#a11yPanel", "#a11yClose"]]) {
    await page.evaluate((v) => { if (window.view !== v) setState(v); scrollTo(0, 0); }, view);
    await toggle.click();
    await page.locator("#headerMenuPanel").getByRole("button", { name, exact: true }).click();
    await expect(page.locator("#headerMenuPanel")).toBeHidden();
    await expect(page.locator(dialog)).toBeInViewport({ ratio: 1 });
    expect(await page.evaluate(() => scrollY), `${name} on ${view}`).toBe(0);
    await page.locator(close).click();
    await expect(page.locator(dialog)).toBeHidden();
    await expect(toggle).toBeFocused();
  }
  await page.setViewportSize({ width: 1280, height: 800 });
  await expect(ask).toBeVisible();
  await toggle.click();
  await expect(page.locator(".menu-tools")).toBeHidden();
});
