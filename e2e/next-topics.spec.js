const { test, expect } = require("@playwright/test");
const { gotoReady, menuGo } = require("./app-ready");

const PAGES = { "find-practitioner": "practitioners.js", "after-dtc": "afterDtc.js", "turning-65": "turning65.js", "ask-why": "reasons.js" };

test("each new topic loads its own file only when opened, and fits a phone in both languages", async ({ page }) => {
  test.slow();
  await page.setViewportSize({ width: 320, height: 640 });
  const loaded = [], errors = [];
  page.on("request", (r) => loaded.push(new URL(r.url()).pathname.slice(1)));
  page.on("pageerror", (e) => errors.push(e.message));
  await gotoReady(page);
  for (const [id, file] of Object.entries(PAGES)) {
    expect(loaded, file).not.toContain(file);
    await menuGo(page, id);
    const title = require(`../public/${file}`).topic.title;
    for (const lang of ["en", "fr"]) {
      await expect(page.locator(".topic-page h1")).toHaveText(title);
      await expect(page.locator("html")).toHaveAttribute("lang", lang);
      expect(await page.evaluate(() => document.documentElement.scrollWidth), `${id} ${lang}`).toBeLessThanOrEqual(320);
      await page.locator("#langBtn").click();
    }
    expect(loaded).toContain(file);
  }
  expect(errors).toEqual([]);
});

for (const place of ["app", "static page"]) {
  test(`the ask-why letter builds, warns about the time limit and keeps nothing (${place})`, async ({ page }) => {
    const errors = [];
    page.on("pageerror", (e) => errors.push(e.message));
    if (place === "app") { await gotoReady(page); await menuGo(page, "ask-why"); } else await page.goto("/guides/ask-why.html");
    await expect(page.locator("[data-reasons-warning]")).toBeVisible();
    await page.locator("[data-reasons-program]").selectOption("dtc");
    const result = page.locator("[data-reasons-result]"), letter = page.locator("[data-reasons-preview]");
    await expect(result).toContainText("90 days");
    await page.locator("[data-reasons-name]").fill("Test <b>Person</b>");
    await expect(letter).toContainText("Test <b>Person</b>");
    await expect(letter).toContainText("It is not an appeal");
    expect(await page.evaluate(() => JSON.stringify({ ...localStorage }) + JSON.stringify({ ...sessionStorage }))).not.toContain("Person");
    // Printing leaves only the letter on the page.
    await page.evaluate(() => { window.print = () => {}; });
    await page.locator("[data-reasons-print]").click();
    await page.emulateMedia({ media: "print" });
    await expect(letter).toBeVisible();
    await expect(page.locator("h1").first()).toBeHidden();
    await page.evaluate(() => window.dispatchEvent(new Event("afterprint")));
    await expect(page.locator("h1").first()).toBeVisible();
    expect(errors).toEqual([]);
  });
}

test("a program without a published address shows who to ask and no letter", async ({ page }) => {
  await gotoReady(page);
  await menuGo(page, "ask-why");
  await page.locator("[data-reasons-program]").selectOption("sk-said");
  await expect(page.locator("[data-reasons-result]")).toContainText("Who to ask");
  await expect(page.locator("[data-reasons-letter]")).toBeHidden();
});

test("the appeal link opens that program's own steps", async ({ page }) => {
  await gotoReady(page);
  await menuGo(page, "ask-why");
  await page.locator("[data-reasons-program]").selectOption("dtc");
  const link = page.locator("[data-reasons-result] [data-reasons-open]").first(), key = await link.getAttribute("data-reasons-open");
  await link.click();
  await expect(page.locator(".topic-page h1")).toHaveText("If a program says no");
  await expect(page.locator(`#topic-${key}`)).toBeInViewport();
  await page.goBack();
  await expect(page.locator("[data-reasons-program]")).toHaveValue("dtc");
  await expect(page.locator("[data-reasons-letter]")).toBeVisible();
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("[data-reasons-letter]")).toBeHidden(); // the page's own Print leaves the letter out
  await page.emulateMedia({ media: "screen" });
  await page.goForward();
  await expect(page.locator(`#topic-${key}`)).toBeInViewport();
  await Promise.all([page.waitForEvent("load"), page.evaluate(() => { setTimeout(() => location.reload(), 0); })]); // Firefox drops history on page.reload()
  await expect(page.locator(`#topic-${key}`)).toBeInViewport();
});

test("a topic file that downloads but does not run offers a retry", async ({ page }) => {
  let broken = true;
  await page.route("**/practitioners.js*", (route) => broken ? route.fulfill({ contentType: "text/javascript", body: "/* nothing */" }) : route.continue());
  await gotoReady(page);
  await menuGo(page, "find-practitioner");
  const retry = page.locator("#app").getByRole("button", { name: /try again|retry/i });
  await expect(retry).toBeVisible();
  broken = false;
  await retry.click();
  await expect(page.locator(".topic-page h1")).toBeVisible();
});

test("the static letter tool says so when it cannot load, and copying can fall back to selecting", async ({ page }) => {
  await page.route("**/reasons.js*", (route) => route.abort());
  await page.goto("/guides/ask-why.html");
  await expect(page.locator("[data-reasons-tool]")).toContainText("did not load");
  await page.unroute("**/reasons.js*");
  await page.route("**/reasons.js*", (route) => route.fulfill({ contentType: "text/javascript", body: "/* nothing */" }));
  await page.goto("/guides/ask-why.html");
  await expect(page.locator("[data-reasons-tool]")).toContainText("did not load");
  await page.unroute("**/reasons.js*");
  await page.addInitScript(() => Object.defineProperty(navigator, "clipboard", { configurable: true, value: { writeText: async () => { throw new Error("no"); } } }));
  await page.goto("/guides/ask-why.html");
  await page.locator("[data-reasons-program]").selectOption("dtc");
  await page.locator("[data-reasons-copy]").click();
  await expect(page.locator("[data-reasons-preview]")).toBeFocused();
  expect(await page.evaluate(() => getSelection().toString())).toContain("Please send me a copy");
});

test("a guide leads to the page for that province", async ({ page }) => {
  await page.goto("/guides/odsp.html");
  await expect(page.locator('a[href="/guides/turning-65#topic-on"]')).toHaveCount(1);
  await expect(page.locator('a[href="/guides/find-practitioner#topic-on"]')).toHaveCount(1);
});

test("changing the site language keeps the ask-why form, and starting over empties it", async ({ page }) => {
  let asked = 0;
  page.on("dialog", (d) => { asked++; d.accept(); });
  await gotoReady(page);
  await menuGo(page, "ask-why");
  await page.locator("[data-reasons-program]").selectOption("dtc");
  await page.locator("[data-reasons-name]").fill("Sample Name");
  await page.locator("#langBtn").click();
  await expect(page.locator("[data-reasons-name]")).toHaveValue("Sample Name");
  await expect(page.locator("[data-reasons-program]")).toHaveValue("dtc");
  await expect(page.locator("[data-reasons-preview]")).toContainText("Sample Name");
  for (const button of await page.locator("[data-reasons-copy], [data-reasons-print]").all()) expect((await button.boundingBox()).height).toBeGreaterThanOrEqual(44);
  await page.locator("#brandHome").click();
  expect(asked).toBe(1); // typed work is never cleared without asking
  await menuGo(page, "ask-why");
  await expect(page.locator("[data-reasons-name]")).toHaveValue("");
});
