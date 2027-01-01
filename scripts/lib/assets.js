"use strict";
/* Every long-cached file is asked for as name?v=<hash of its bytes>, so a release only
   changes the addresses of files that really changed. public/_headers is the list. */
const crypto = require("node:crypto");
const fs = require("node:fs");
const path = require("node:path");
const PUBLIC = path.join(__dirname, "..", "..", "public");
// Used by guide pages only, so index.html does not list them for app.js.
const GUIDE_ONLY = ["guide-prefs.js", "pageTools.js", "share.css"];

function versionedAssets() {
  const rules = fs.readFileSync(path.join(PUBLIC, "_headers"), "utf8").split(/\n(?=\/)/);
  const listed = rules.filter(rule => /Cache-Control:.*immutable/.test(rule)).map(rule => rule.split("\n")[0].trim().slice(1));
  return listed.filter(name => name !== "fonts/*").flatMap(name => name.endsWith("*")
    ? fs.readdirSync(PUBLIC).filter(file => file.startsWith(name.slice(0, -1))) : [name]).sort();
}
const assetHash = name => crypto.createHash("sha256").update(fs.readFileSync(path.join(PUBLIC, name))).digest("hex").slice(0, 10);
/** The full hash, in the form a script tag's integrity attribute wants. */
const assetIntegrity = name => "sha256-" + crypto.createHash("sha256").update(fs.readFileSync(path.join(PUBLIC, name))).digest("base64");
const assetRef = name => `${name}?v=${assetHash(name)}`;

/** Every versioned file a page names, in a tag or in index.html's list for app.js: [[name, version]]. */
function assetRefs(html) {
  const tags = [...html.matchAll(/([A-Za-z0-9._/-]+)\?v=([^\s"'&<>)]*)/g)].map(m => [m[1].replace(/^\.?\//, ""), m[2]]);
  const list = /<script type="application\/json" id="assetVersions">([^<]*)<\/script>/.exec(html);
  return [...tags, ...Object.entries(list ? JSON.parse(list[1]) : {})];
}
const releaseOf = html => /<meta name="release" content="(\d+)"/.exec(html)?.[1] || null;

module.exports = { PUBLIC, GUIDE_ONLY, versionedAssets, assetHash, assetIntegrity, assetRef, assetRefs, releaseOf };
