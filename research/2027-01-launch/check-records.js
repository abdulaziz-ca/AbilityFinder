"use strict";

const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");
const records = require("./records.js");
const french = require("./french.json");

const data = fs.readFileSync(path.join(__dirname, "../../public/data.js"), "utf8");
const models = vm.runInNewContext(`${data}\n;BENEFITS.filter(b => ["cpp-disability", "cdb-adult"].includes(b.id))`);
const cpp = models.find(b => b.id === "cpp-disability");
const cdb = models.find(b => b.id === "cdb-adult");
const own = (o, k) => Object.hasOwn(o, k);
const ids = ["ei-sickness", "ei-caregiving", "oas-gis", "veterans-disability", "nihb", "jordans-principle"];
let failed = records.length !== ids.length || ids.some(id => records.filter(b => b.id === id).length !== 1);
if (failed) console.error("Expected one record for each of the six launch IDs.");

for (const b of records) {
  const missing = Object.keys(cpp).filter(k => !own(b, k));
  const optional = missing.filter(k => !own(cdb, k));
  const required = missing.filter(k => own(cdb, k));
  const detail = Object.keys(cpp.detail).filter(k => !own(b.detail || {}, k));
  const extra = Object.keys(b).filter(k => !own(cpp, k));
  const extraDetail = Object.keys(b.detail || {}).filter(k => !own(cpp.detail, k));
  const fr = french[b.id] || {};
  const missingFr = ["name", "summary", "amount", "note", "applyText", "detail"].filter(k => !own(fr, k));
  const badFrDetail = Object.keys(cpp.detail).filter(k => !own(fr.detail || {}, k) ||
    (Array.isArray(b.detail?.[k]) && fr.detail[k].length !== b.detail[k].length));
  const issues = [...required, ...detail.map(k => `detail.${k}`), ...extra.map(k => `extra:${k}`),
    ...extraDetail.map(k => `extra:detail.${k}`), ...missingFr.map(k => `fr.${k}`),
    ...badFrDetail.map(k => `fr.detail.${k}`)];
  console.log(`${b.id}: ${issues.length ? issues.join(", ") : "no required keys missing"}${optional.length ? ` (omits optional CPP key: ${optional.join(", ")})` : ""}`);
  failed ||= issues.length > 0;
}
if (failed) process.exitCode = 1;
