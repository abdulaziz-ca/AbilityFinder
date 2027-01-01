// v291: files that load with their page, the light Browse list and the small index of updates.
const fs = require("node:fs");
const vm = require("node:vm");
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const index = vm.runInNewContext(`${fs.readFileSync("public/changeIndex.js", "utf8")}; AF_CHANGE_INDEX`);
const ADULT = `({ ...BLANK(), forWho: "self", disabilities: ["physical"], ageBand: "19to59", ageGroup: "adult", disabilityVerified: "yes", canWalkFar: true,
  functionalNeeds: ["none"], circumstances: ["none"], receives: ["none"], situation: ["none"], province: "ON", citizenPR: true, dtc: "no", income: "low", city: "Toronto" })`;
const PAGES = [["organizations", "orgs-data.js", "[data-org-id]"], ["grants", "grants-data.js", "[data-grant-id]"], ["backup", "backup.js", "#backupRoot"],
  ["updates", "changelog.js", ".updates-changelog"], ["browse", "data-browse.js", "#browseResults .browse-card"]];
const requested = (page) => {
  const files = [];
  page.on("request", (r) => files.push(new URL(r.url()).pathname.slice(1)));
  return files;
};
const show = (page, view) => page.evaluate((v) => setState(v), view);

test("Home asks for none of the files other pages need, and every file by its hash", async ({ page }) => {
  const urls = [];
  page.on("request", (r) => urls.push(new URL(r.url())));
  await gotoReady(page);
  for (const [, file] of PAGES) expect(urls.some((u) => u.pathname === `/${file}`), file).toBe(false);
  for (const u of urls.filter((u) => /\.(js|css)$/.test(u.pathname) && u.pathname !== "/analytics.js" && u.hostname === "127.0.0.1")) expect(u.search, u.pathname).toMatch(/^\?v=[0-9a-f]{10}$/);
});

for (const [view, file, content] of PAGES) {
  test(`${view}: opens, reopens after a reload, and a failed download offers Try again`, async ({ page }) => {
    const files = requested(page);
    await gotoReady(page);
    await page.route(`**/${file}*`, (route) => route.abort());
    await show(page, view);
    await expect(page.locator(".render-error h1")).toBeFocused();
    await expect(page.locator(content)).toHaveCount(0);
    await page.unroute(`**/${file}*`);
    await page.locator("#reRetry").click();
    await expect(page.locator(content).first()).toBeVisible();
    await page.evaluate(() => saveState());
    await page.reload();
    await expect(page.locator(content).first()).toBeVisible();
    await expect(page.locator(".render-error")).toHaveCount(0);
    expect(files).toContain(file);
    // Back to Home and forward again needs no second download.
    await show(page, "landing");
    files.length = 0;
    await page.goBack();
    await expect(page.locator(content).first()).toBeVisible();
    await page.goForward();
    await expect(page.locator(".js-start").first()).toBeVisible();
    expect(files).not.toContain(file);
  });
}

test("a link straight to the backup page opens it", async ({ page }) => {
  await gotoReady(page, "/?view=backup");
  await expect(page.locator("#backupRoot")).toBeVisible();
});

test("Browse loads the light list only; a guide then loads its own pack, and Back returns to the same search", async ({ page }) => {
  const files = requested(page);
  await gotoReady(page);
  await show(page, "browse");
  await page.locator("#browseInput").fill("AISH");
  const card = page.locator('#browseResults [data-id="aish"]');
  await expect(card).toBeVisible();
  const count = await page.locator("#browseCount").textContent();
  expect(files.filter((f) => /^data-pack-/.test(f))).toEqual([]);
  await card.click();
  await expect(page.locator(".detail h1")).toContainText("AISH");
  await expect(page.locator(".detail .doc-list li").first()).toBeAttached();
  expect(files.filter((f) => /^data-pack-/.test(f))).toContain("data-pack-AB.js");
  await page.goBack();
  await expect(page.locator("#browseInput")).toHaveValue("AISH");
  await expect(page.locator("#browseCount")).toHaveText(count);
  await page.goForward();
  await expect(page.locator(".detail h1")).toContainText("AISH");
});

test("a guide that cannot load its pack from Browse offers Try again", async ({ page }) => {
  await gotoReady(page);
  await show(page, "browse");
  await page.locator("#browseInput").fill("AISH");
  await page.route("**/data-pack-AB.js*", (route) => route.abort());
  await page.locator('#browseResults [data-id="aish"]').click();
  await expect(page.locator(".render-error h1")).toBeVisible();
  await page.unroute("**/data-pack-AB.js*");
  await page.locator("#reRetry").click();
  await expect(page.locator(".detail h1")).toContainText("AISH");
});

test("saved results reopen, and need the full feed only for an unread update", async ({ page }) => {
  const files = requested(page);
  await gotoReady(page);
  await page.evaluate(`answers = ${ADULT}; setState("results")`);
  await expect(page.locator("#restart")).toBeVisible();
  await page.evaluate(() => saveState());
  await page.reload();
  await expect(page.locator("#restart")).toBeVisible();
  await expect(page.locator(".matched-grants")).toBeVisible();
  expect(files).not.toContain("changelog.js");
});

test("unread updates that cannot load say so, stay unread, and appear after Try again", async ({ page }) => {
  await gotoReady(page);
  const id = Object.keys(index.revisions).find((key) => key === "rdsp") || Object.keys(index.revisions)[0];
  await page.evaluate(`answers = ${ADULT}; progress = { "${id}": "saved" }; programChanges.seenByProgram["${id}"] = 0;`);
  await page.route("**/changelog.js*", (route) => route.abort());
  await show(page, "results");
  const note = page.locator("[data-missing-updates]");
  await expect(note).toBeVisible();
  await expect(page.locator("#hide-program-updates")).toHaveCount(0);
  await page.evaluate(() => saveState());
  await page.reload();
  await expect(note).toBeVisible();
  expect(await page.evaluate((key) => programChanges.seenByProgram[key], id)).toBe(0);
  await page.unroute("**/changelog.js*");
  await note.locator("[data-pack-retry]").click();
  await expect(page.locator(`[data-updated-program="${id}"]`)).toBeAttached();
  await expect(note).toHaveCount(0);
});

test("the tools on static guides load by their own hash", async ({ page }) => {
  const urls = [];
  page.on("request", (r) => urls.push(r.url()));
  for (const [guide, tool, files] of [["moving", "[data-moving-tool]", ["moving.js"]], ["helping", "[data-helping-tool]", ["helping.js"]], ["ask-why", "[data-reasons-tool]", ["appeals.js", "reasons.js"]]]) {
    await page.goto(`/guides/${guide}.html`);
    await expect(page.locator(tool)).toBeVisible();
    for (const file of files) expect(urls.some((u) => new RegExp(`/${file.replace(".", "\\.")}\\?v=[0-9a-f]{10}$`).test(u)), file).toBe(true);
  }
});
