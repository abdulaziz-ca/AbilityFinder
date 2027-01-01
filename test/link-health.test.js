"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");

function loadDetectSoftDead() {
  let source = fs.readFileSync(path.join(ROOT, "src", "link-check.js"), "utf8");
  source = source
    .replace('import { LINKS, SKIPPED_DYNAMIC } from "./links.js";\n', "")
    .replace(/\bexport function detectSoftDead/, "globalThis.detectSoftDead = function detectSoftDead")
    .replace(/\bexport const /g, "const ")
    .replace(/\bexport async function /g, "async function ");

  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.detectSoftDead;
}

const detectSoftDead = loadDetectSoftDead();

function loadGeneratedLinkCatalog() {
  const source = fs.readFileSync(path.join(ROOT, "src", "links.js"), "utf8")
    .replace("export const LINKS =", "globalThis.LINKS =")
    .replace("export const SKIPPED_DYNAMIC =", "globalThis.SKIPPED_DYNAMIC =");
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context, { filename: "src/links.js" });
  return { links: context.LINKS, skippedDynamic: context.SKIPPED_DYNAMIC };
}

function loadBenefits() {
  const source = fs.readFileSync(path.join(ROOT, "public", "data.js"), "utf8");
  const context = { window: {}, document: {}, console };
  vm.createContext(context);
  vm.runInContext(
    source + "\n;globalThis.BENEFITS_FOR_TEST = BENEFITS;",
    context,
    { filename: "public/data.js" }
  );
  return context.BENEFITS_FOR_TEST;
}

test("detectSoftDead identifies URL-based soft 404s", () => {
  assert.equal(detectSoftDead("https://x.ca/some/404", ""), true);
});

test("detectSoftDead identifies not-found titles", () => {
  assert.equal(
    detectSoftDead(
      "https://x.ca/aish",
      "<html><head><title>Page not found</title></head><body></body></html>"
    ),
    true
  );
});

test("detectSoftDead identifies not-found first headings", () => {
  assert.equal(
    detectSoftDead(
      "https://x.ca/moved",
      "<title>Government of B.C.</title><h1>Page not found</h1>"
    ),
    true
  );
});

test("detectSoftDead accepts healthy title and heading text", () => {
  assert.equal(
    detectSoftDead(
      "https://x.ca/aish",
      "<title>AISH — Alberta.ca</title><h1>Assured Income for the Severely Handicapped</h1>"
    ),
    false
  );
});

test("detectSoftDead ignores not-found wording in body prose", () => {
  assert.equal(
    detectSoftDead(
      "https://x.ca/help",
      "<title>Help</title><body><p>If you ever see a 404 or a page not found message, refresh.</p></body>"
    ),
    false
  );
});

test("generated links monitor a dynamic URL's safe staticUrl exactly once", () => {
  const benefits = loadBenefits();
  const { links, skippedDynamic } = loadGeneratedLinkCatalog();
  const handyDart = benefits.find((benefit) => benefit.id === "handydart-bctransit");
  const chooser = "https://www.bctransit.com/";

  assert.ok(handyDart);
  assert.equal(typeof handyDart.applyUrl, "function");
  assert.equal(handyDart.applyUrl.staticUrl, chooser);
  assert.equal(handyDart.source, handyDart.applyUrl);
  const chooserLinks = links.filter((link) => link.url === chooser);
  assert.equal(chooserLinks.length, 1);
  assert.equal(chooserLinks[0].url, chooser);
  assert.equal(chooserLinks[0].label, "handyDART (BC Transit) — apply");
  assert.equal(chooserLinks[0].kind, "apply");

  const regionalUrls = new Set(
    ["Victoria", "Colwood", "Langford", "Saanich", "Kelowna", "Kamloops", "Nanaimo", "Parksville"]
      .map((city) => handyDart.applyUrl({ city }))
  );
  for (const url of regionalUrls) {
    assert.equal(links.some((link) => link.url === url), false, `Regional URL must not be monitored: ${url}`);
  }

  const dynamicWithoutStaticUrl = benefits.reduce((count, benefit) => {
    return count + [benefit.applyUrl, benefit.source].filter(
      (url) => typeof url === "function" &&
        (typeof url.staticUrl !== "string" || !url.staticUrl.startsWith("http"))
    ).length;
  }, 0);
  assert.equal(skippedDynamic, dynamicWithoutStaticUrl);
});

test("refused checks stay in the report without counting as broken, even after a redirect", async () => {
  const source = fs.readFileSync(path.join(ROOT, "src", "link-check.js"), "utf8")
    .replace('import { LINKS, SKIPPED_DYNAMIC } from "./links.js";\n', "")
    .replace(/\bexport (function|const|async function) /g, "$1 ")
    + "\nglobalThis.runLinkCheck = runLinkCheck;";
  const link = (label) => ({ url: `https://example.org/${label}`, label, kind: "apply" });
  const links = ["401", "403", "redirect", "404", "200", "old", ...Array.from({ length: 5 }, (_, i) => `pad-${i}`)].map(link);
  const context = {
    URL, setTimeout, clearTimeout, AbortController,
    LINKS: links, SKIPPED_DYNAMIC: 0,
    fetch: async (url) => {
      const path = new URL(url).pathname.slice(1);
      const status = path === "redirect" ? 302 : path === "404/limited" ? 429 : path === "old" ? 403 : path.startsWith("pad-") ? 200 : Number(path);
      const headers = new Map(status === 302 ? [["location", "/404/limited"]] : []);
      return { status, headers, ok: status === 200, text: async () => "<title>Help</title>" };
    },
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  let saved;
  const env = { LINK_HEALTH: { get: async () => saved, put: async (_, json) => { saved = json; } } };
  const now = "2027-01-01T00:00:00Z";
  const report = await context.runLinkCheck(env, now);
  assert.equal(report.okCount, 5);
  assert.equal(report.brokenCount, 1);
  assert.equal(report.broken[0].status, 404);
  assert.equal(report.unreachableCount, 0);
  assert.equal(report.inconclusiveCount, 4);
  for (const rows of [report.inconclusive, report.run.inconclusive]) {
    assert.equal(rows.map((row) => row.status).join(","), "401,403,429,403");
    for (const row of rows) {
      assert.match(row.error, /A person needs to check this link/);
      assert.equal(row.softDead, undefined);
    }
  }
  assert.equal(report.links[link("redirect").url].redirectedTo, link("404/limited").url);
  assert.equal(JSON.parse(saved).inconclusiveCount, 4);

  const prior = JSON.parse(saved);
  const oldUrl = link("old").url;
  Object.assign(prior.links[oldUrl], { inconclusive: false, softDead: true, error: "old error" });
  // The next batch leaves this saved result in place.
  saved = JSON.stringify(prior);
  const merged = await context.runLinkCheck(env, "2027-01-01T03:00:00Z");
  assert.equal(merged.links[oldUrl].checkedAt, now);
  assert.equal(merged.links[oldUrl].inconclusive, true);
  assert.equal(merged.links[oldUrl].softDead, undefined);
  assert.ok(merged.inconclusive.some(({ url }) => url === oldUrl));
  assert.ok(merged.broken.every(({ url }) => url !== oldUrl));
});
