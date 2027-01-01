#!/usr/bin/env node
"use strict";
// Writes each file's content hash into index.html, 404.html and embed.html. Run by npm run gen:guides,
// after the packs are written and before the guide pages, which add their own.
const fs = require("node:fs");
const path = require("node:path");
const { PUBLIC, GUIDE_ONLY, versionedAssets, assetHash, assetIntegrity, assetRef } = require("./lib/assets");

function stamp(html) {
  const names = versionedAssets();
  const stamped = html.replace(/([A-Za-z0-9._-]+)\?v=[^\s"']*/g, (ref, name) => {
    if (!names.includes(name)) throw new Error(`${name} has a ?v= but no long-cache rule in public/_headers`);
    return assetRef(name);
  });
  const tagged = new Set([...stamped.matchAll(/ src="([A-Za-z0-9._-]+)\?v=/g)].map(m => m[1]));
  const later = names.filter(name => name.endsWith(".js") && !tagged.has(name) && !GUIDE_ONLY.includes(name));
  const list = (html, id, value) => html.replace(new RegExp(`(<script type="application/json" id="${id}">)[^<]*`),
    (_, open) => open + JSON.stringify(Object.fromEntries(later.map(name => [name, value(name)]))));
  return list(list(stamped, "assetVersions", assetHash), "assetIntegrity", assetIntegrity);
}
if (require.main === module) for (const page of ["index.html", "404.html", "embed.html"]) {
  const file = path.join(PUBLIC, page);
  fs.writeFileSync(file, stamp(fs.readFileSync(file, "utf8")));
}
module.exports = { stamp };
