"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const publicDir = path.join(__dirname, "..", "public");
const unsupported = [
  /\(\?<([=!])/g,
  /\.\s*(?:at|requestSubmit|findLast(?:Index)?|toSorted|toReversed|toSpliced)\s*(?:\?\.)?\s*\(/g,
  /\bObject\s*(?:\.|\?\.)\s*hasOwn\b/g,
  /\bstructuredClone\s*(?:\?\.)?\s*\(/g,
  // Only look where a literal can start. In markup, </p></div> is not a regex with a v flag.
  /(?:^|[=(),\[\]!?:;{}&|~+*%-]|=>|\b(?:return|case|throw|yield|typeof|void|delete|in|of|else|do))\s*\/(?![/*])(?:\\.|[^/\\\r\n])+\/[dgimsuy]*v[dgimsuy]*(?![\w$])/gm,
  /\bRegExp\s*\([^\r\n]*?,\s*(["'`])[dgimsuy]*v[dgimsuy]*\1\s*\)/g,
];

test("public JS avoids syntax and APIs missing from Safari 15.0 and Chrome 90", () => {
  const hits = [];
  for (const file of fs.readdirSync(publicDir).filter((name) => name.endsWith(".js")).sort()) {
    const source = fs.readFileSync(path.join(publicDir, file), "utf8");
    for (const pattern of unsupported) {
      for (const match of source.matchAll(pattern)) {
        const line = source.slice(0, match.index).split("\n").length;
        hits.push(`${file}:${line}: ${match[0].slice(0, 80)}`);
      }
    }
  }
  assert.deepEqual(hits, [], hits.join("\n"));
});
