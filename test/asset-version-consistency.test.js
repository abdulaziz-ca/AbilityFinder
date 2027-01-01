"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const ROOT = path.join(__dirname, "..");
const PUBLIC = path.join(ROOT, "public");
const { assetHash, assetRefs, releaseOf, versionedAssets } = require("../scripts/lib/assets");
const { stamp } = require("../scripts/gen-asset-hashes");
const indexHtml = fs.readFileSync(path.join(PUBLIC, "index.html"), "utf8");
const stylesCss = fs.readFileSync(path.join(PUBLIC, "styles.css"), "utf8");

function filesIn(dir, ending) {
  return fs.readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? filesIn(path.join(dir, e.name), ending) : e.name.endsWith(ending) ? [path.join(dir, e.name)] : []);
}

function attributesIn(tag) {
  return Object.fromEntries(
    [...tag.matchAll(/([\w:-]+)(?:\s*=\s*(?:"([^"]*)"|'([^']*)'|([^\s"'=<>`]+)))?/g)]
      .map((match) => [match[1].toLowerCase(), match[2] ?? match[3] ?? match[4] ?? ""])
  );
}

test("every ?v= is the hash of the file's bytes, on every page and in the list app.js reads", () => {
  const names = versionedAssets(), hashes = new Map(names.map((name) => [name, assetHash(name)])), problems = [];
  const pages = filesIn(PUBLIC, ".html");
  assert.ok(pages.length > 500, "every guide is checked");
  for (const page of pages) {
    const html = fs.readFileSync(page, "utf8"), refs = assetRefs(html);
    assert.equal([...html.matchAll(/\?v\b/g)].length, [...html.matchAll(/[\w-]\.(?:js|css|svg)\?v=[0-9a-f]{10}(?=["' ])/g)].length, `${page}: every ?v is a file and a hash`);
    for (const [name, version] of refs) if (hashes.get(name) !== version) problems.push(`${path.relative(PUBLIC, page)}: ${name}?v=${version}, expected ${hashes.get(name)}`);
  }
  assert.deepEqual(problems.slice(0, 10), [], "run npm run gen:guides");
  for (const page of ["index.html", "404.html", "embed.html"]) {
    const html = fs.readFileSync(path.join(PUBLIC, page), "utf8");
    assert.equal(html, stamp(html), `${page} is stale: run npm run gen:guides`);
  }
  assert.match(releaseOf(indexHtml) || "", /^\d+$/, "index.html keeps a release number for people and tests");
});

test("every file app.js or a guide asks for later is in the page's list, and no script or stylesheet fixes a version itself", () => {
  const listed = new Set(assetRefs(indexHtml).map(([name]) => name));
  const app = fs.readFileSync(path.join(PUBLIC, "app.js"), "utf8");
  const asked = [...app.matchAll(/assetUrl\("([^"]+)"\)/g)].map((m) => m[1]);
  const routes = app.slice(app.indexOf("const ROUTE_FILES = {"), app.indexOf("const routeFileRequests"));
  asked.push(...[...routes.matchAll(/^  "([^"]+)":/gm)].map((m) => m[1]));
  asked.push(...Object.values(require("../public/topicIndex.js").MODULES).map(([file]) => `${file}.js`));
  asked.push(...require("../scripts/gen-data-packs").PACKS.map((p) => `data-pack-${p}.js`));
  assert.ok(asked.length > 25);
  assert.deepEqual(asked.filter((name) => !listed.has(name)), []);
  const calls = [...app.matchAll(/loadDataScript\(([^)]*)/g)].map((m) => m[1]).filter((arg) => arg !== "src");
  for (const arg of calls) assert.match(arg, /assetUrl\(/, "every later file goes through assetUrl()");
  for (const file of [...filesIn(PUBLIC, ".js"), ...filesIn(PUBLIC, ".css")])
    assert.doesNotMatch(fs.readFileSync(file, "utf8"), /\.(?:js|css|svg)\?v=[0-9a-f]/, file);
  // Guide tools carry their own version on the page that uses them.
  for (const [page, tools] of [["moving", ["moving.js"]], ["helping", ["helping.js"]], ["ask-why", ["appeals.js", "reasons.js"]]]) {
    const html = fs.readFileSync(path.join(PUBLIC, "guides", `${page}.html`), "utf8");
    assert.equal(/ data-tools="([^"]*)"/.exec(html)?.[1], tools.map((name) => `/${name}?v=${assetHash(name)}`).join(" "), page);
  }
});

test("font preloads match the stylesheet", () => {
  const fontPreloadHrefs = [...indexHtml.matchAll(/<link\b[^>]*>/gi)]
    .map((match) => attributesIn(match[0]))
    .filter((attributes) => attributes.rel?.split(/\s+/).includes("preload") && attributes.as === "font")
    .map((attributes) => attributes.href);

  assert.ok(fontPreloadHrefs.length > 0, "public/index.html must preload at least one font");
  for (const href of fontPreloadHrefs) {
    assert.ok(href, "every font preload must have an href");
    assert.ok(
      stylesCss.includes(href),
      `font preload ${href} is missing from public/styles.css; a preload must exactly match its CSS URL`
    );
  }

  const cssFontUrls = [...stylesCss.matchAll(/url\(\s*["']?([^"')\s]+)["']?\s*\)/gi)]
    .map((match) => match[1])
    .filter((url) => /\.(?:woff2?|ttf|otf)(?:\?|$)/i.test(url));
  const referencedFonts = new Set([...fontPreloadHrefs, ...cssFontUrls]);
  for (const fontUrl of referencedFonts) {
    const relativePath = fontUrl.split("?", 1)[0];
    const fontPath = path.resolve(PUBLIC, relativePath);
    assert.equal(
      fontPath.startsWith(`${PUBLIC}${path.sep}`),
      true,
      `font URL ${fontUrl} must resolve under public/`
    );
    assert.equal(
      fs.existsSync(fontPath),
      true,
      `referenced font file ${relativePath} does not exist under public/`
    );
  }
});
