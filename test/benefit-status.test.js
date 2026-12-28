"use strict";
const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const vm = require("node:vm");
const path = require("node:path");

const ctx = vm.createContext({});
vm.runInContext(fs.readFileSync(path.join(__dirname, "..", "public", "data.js"), "utf8") + "\nglobalThis.S = BENEFIT_STATUS; globalThis.D = BENEFIT_DATES; globalThis.ids = BENEFITS.map(b => b.id);", ctx);

test("time-limited status badges point at real programs, use a known kind and stay short", () => {
  const ids = new Set(ctx.ids);
  for (const [id, s] of Object.entries(ctx.S)) {
    assert.ok(ids.has(id), `${id} is a program`);
    assert.ok(["closing", "paused", "deadline", "ended", "replaced", "info"].includes(s.kind), `${id} kind`);
    assert.ok(s.text && s.text.length <= 120, `${id} text length ${s.text.length}`);
  }
});

test("every generated guide for a time-limited program shows its badge", () => {
  for (const [id, s] of Object.entries(ctx.S)) {
    const file = path.join(__dirname, "..", "public", "guides", `${id}.html`);
    const html = fs.readFileSync(file, "utf8");
    const day = html.match(/data-as-of="([\d-]+)"/)?.[1];
    assert.ok(day, `${id} dated fallback`);
    const current = require("../public/programStatus").programStatus(id, day, s, ctx.D[id]);
    assert.ok(html.includes("data-program-status="), `${id} can refresh`);
    if (current) {
      assert.ok(html.includes(`status-badge status-${current.state}`), `${id} badge`);
      assert.ok(html.includes(`data-status-text>${current.text}</span>`), `${id} text`);
    } else assert.match(html, /class="status-badge" [^>]+ hidden>/);
  }
});
