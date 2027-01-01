'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const path = require('node:path');
const os = require('node:os');
const vm = require('node:vm');
const { buildQueue } = require('../scripts/reverify-queue');
const rootDir = path.resolve(__dirname, '..');
// Not earlier than the newest review month, so no record's age is clamped to zero.
const today = '2026-12-28';

test('queue contains exactly one entry for every benefit, with identity and actual metadata', t => {
  const context = vm.createContext({ window: {}, document: {}, console });
  vm.runInContext(fs.readFileSync(path.join(rootDir, 'public/data.js'), 'utf8') +
    ';globalThis.records = BENEFITS; globalThis.dates = BENEFIT_VERIFIED;', context);
  const queue = buildQueue({ rootDir, today });
  const inherited = queue.filter(b => b.inherited).length;
  const oldest = [...queue].sort((a, b) => b.ageDays - a.ageDays)[0];
  t.diagnostic(`As of ${today}: records=${queue.length}, inherited=${inherited}, own-date=${queue.length - inherited}, oldest=${oldest.verified} (${oldest.ageDays} days)`);
  assert.equal(queue.length, context.records.length);
  assert.equal(new Set(queue.map(b => b.id)).size, queue.length);
  for (const record of context.records) {
    const entry = queue.find(b => b.id === record.id);
    assert.ok(entry.id && entry.name);
    assert.equal(entry.name, record.name);
    assert.equal(entry.scope, record.level || null);
    assert.equal(entry.inherited, !context.dates[record.id]);
    if (context.dates[record.id]) assert.equal(entry.verified, context.dates[record.id]);
    assert.equal(entry.priority, entry.ageDays + (entry.inherited ? 60 : 0) + (entry.hasDollarFigures ? 30 : 0) + (entry.pageChanged ? 90 : 0));
    assert.ok(Array.isArray(entry.urls));
    if (typeof record.source === 'string') assert.ok(entry.urls.includes(record.source));
  }
});

test('priority is descending and deterministic', () => {
  const queue = buildQueue({ rootDir, today });
  for (let i = 1; i < queue.length; i++) assert.ok(queue[i - 1].priority >= queue[i].priority);
  assert.deepEqual(queue, buildQueue({ rootDir, today }));
});

test('injecting a later day increases every age by elapsed UTC days', () => {
  // Both days fall after the newest review month, so no age is held at zero.
  const queue = buildQueue({ rootDir, today: '2027-01-10' });
  const later = buildQueue({ rootDir, today: '2027-01-20' });
  for (const entry of queue) assert.equal(later.find(b => b.id === entry.id).ageDays, entry.ageDays + 10);
});

test('an open page change raises priority; a missing or corrupt baseline changes nothing', t => {
  const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'queue-watch-'));
  t.after(() => fs.rmSync(temp, { recursive: true, force: true }));
  fs.mkdirSync(path.join(temp, 'public'));
  fs.mkdirSync(path.join(temp, 'research/page-watch'), { recursive: true });
  for (const file of ['data.js', 'app.js']) fs.copyFileSync(path.join(rootDir, 'public', file), path.join(temp, 'public', file));
  const baseline = path.join(temp, 'research/page-watch/baseline.json');
  const plain = buildQueue({ rootDir: temp, today });
  assert.ok(plain.every(b => b.pageChanged === null));
  for (const bad of ['{not json', 'null', '{"urls":null}', '{"urls":{"https://x.test/":null}}']) {
    fs.writeFileSync(baseline, bad);
    assert.deepEqual(buildQueue({ rootDir: temp, today }), plain);
  }
  const [byId, byUrl] = plain.slice(-2);
  fs.writeFileSync(baseline, JSON.stringify({ version: 1, urls: {
    'https://example.test/a': { ids: [byId.id], change: { seen: '2026-12-20' } },
    [byUrl.urls[0].split('#')[0]]: { change: { seen: '2026-12-21' } },
    'https://example.test/quiet': { ids: [plain[0].id] },
  } }));
  const queue = buildQueue({ rootDir: temp, today });
  const get = id => queue.find(b => b.id === id);
  assert.equal(get(byId.id).pageChanged, '2026-12-20');
  assert.equal(get(byId.id).priority, byId.priority + 90);
  assert.equal(get(byUrl.id).pageChanged, '2026-12-21');
  assert.equal(get(plain[0].id).pageChanged, null);
  assert.equal(get(plain[0].id).priority, plain[0].priority);
});
