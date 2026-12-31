'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const path = require('node:path');
const { execFileSync } = require('node:child_process');

const root = path.join(__dirname, '..');

// Runs a generator under a fake clock, keeping every write in memory.
function outputs(script, day) {
  const code = `
    const fs = require('node:fs');
    const Real = Date, now = Real.parse(${JSON.stringify(day)});
    global.Date = class extends Real {
      constructor(...args) { super(...(args.length ? args : [now])); }
      static now() { return now; }
    };
    const written = {};
    fs.writeFileSync = (file, data) => { written[require('node:path').relative(process.cwd(), String(file))] = String(data); };
    fs.mkdirSync = () => {};
    fs.rmSync = () => {};
    fs.unlinkSync = () => {};
    console.log = () => {};
    const generator = require(${JSON.stringify(path.join(root, script))});
    // Guide templates can be imported without writing for unit and CSP tests.
    generator.writeGuides?.();
    process.stdout.write(JSON.stringify(written));
  `;
  return JSON.parse(execFileSync(process.execPath, ['-e', code], { cwd: root, encoding: 'utf8', maxBuffer: 64 * 1024 * 1024 }));
}

for (const script of ['scripts/gen-guide-pages.js', 'scripts/gen-benefits-context.js']) {
  test(`${script} output does not depend on the clock`, () => {
    const before = outputs(script, '2026-10-01T12:00:00Z');
    const after = outputs(script, '2031-06-15T12:00:00Z');
    assert.ok(Object.keys(before).length > 1);
    assert.deepEqual(Object.keys(after), Object.keys(before));
    for (const file of Object.keys(before)) assert.ok(before[file] === after[file], `${file} changed with the clock`);
  });
}
