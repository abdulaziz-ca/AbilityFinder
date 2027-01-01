'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const vm = require('node:vm');
const fs = require('node:fs');
const { programStatus } = require('../public/programStatus');
const { classifyResults } = require('../public/resultsGroups');
const { buildQueue } = require('../scripts/reverify-queue');
const [benefits, statuses, dates, verified] = vm.runInNewContext(fs.readFileSync('public/data.js', 'utf8') +
  '\n;[BENEFITS, BENEFIT_STATUS, BENEFIT_DATES, BENEFIT_VERIFIED]');
const ids = new Set(benefits.map(b => b.id));
const status = (id, now, lang) => programStatus(id, now, statuses[id], dates[id], lang);
const month = /^\d{4}-(0[1-9]|1[0-2])$/;
function validDate(value) {
  if (month.test(value)) return true;
  return /^\d{4}-\d{2}-\d{2}$/.test(value) && Number.isFinite(Date.parse(value)) && new Date(value).toISOString().startsWith(value);
}

test('editorial statuses have provenance, a real expiry and bounded, valid transitions', () => {
  // Extended by the province with no end date (official pages updated December 23, 2026).
  // The status was checked after the rest of the record.
  const openEnded = new Map([['bc-autism-funding-under-6', '2026-12'], ['bc-autism-funding-6-18', '2026-12']]);
  // Only the status line was re-read in December; the rest of the record was not.
  for (const [id, s] of Object.entries(statuses)) {
    assert.ok(ids.has(id), id);
    assert.equal(new URL(s.source).protocol, 'https:', id);
    assert.match(s.verified, month, id);
    assert.equal(s.verified, openEnded.get(id) || (id === 'bc-at-home-saet' && '2026-12') || verified[id] || '2026-07', id);
    if (openEnded.has(id)) assert.deepEqual([s.kind, s.until, s.after], ['info', undefined, undefined], id);
    else assert.ok(validDate(s.until), id);
    for (const item of s.after ? [s, s.after] : [s]) {
      assert.ok(['closing', 'deadline', 'paused', 'ended', 'replaced', 'info'].includes(item.kind), id);
      assert.ok(item.text.trim() && item.text.length <= 120, id);
      if (item.kind === 'replaced' || item.replacedBy) {
        const target = item.replacedBy || s.replacedBy;
        assert.ok(ids.has(target) && target !== id, id);
      }
    }
  }
  const intake = [];
  for (const [id, entries] of Object.entries(dates)) {
    assert.ok(ids.has(id));
    for (const e of entries) {
      assert.ok([e.date, ...(e.conflict || [])].every(validDate), id);
      if (e.intake) {
        assert.equal(e.kind, 'deadline');
        intake.push(id);
      }
    }
  }
  assert.deepEqual(intake.sort(), ['antigonish-low-income-tax-exemption', 'kentville-property-tax-exemption', 'london-ontario-renovates',
    'nb-low-income-seniors-benefit', 'ns-seniors-care-grant', 'ns-seniors-property-tax-rebate', 'saint-john-pro-kids',
    'sydney-cbrm-low-income-tax-exemption', 'torbay-property-tax-reductions', 'truro-low-income-tax-exemption',
    'wolfville-low-income-tax-exemption', 'yarmouth-low-income-tax-exemption']);
});

test('deadline day stays open in local time; reopening supersedes an expired intake', () => {
  const id = 'london-ontario-renovates';
  assert.equal(status(id, new Date(2026, 9, 30, 23, 59)), null);
  assert.deepEqual(status(id, '2026-10-31'), { state: 'paused', text: 'The listed application period ended October 30, 2026. It is expected to reopen April 1, 2027.' });
  assert.match(status(id, '2027-01-01', 'fr').text, /30 octobre 2026.*prévue.*1 avril 2027/);
  assert.deepEqual(status(id, '2027-04-02'), { state: 'info', text: 'Applications were due to open April 1, 2027. Check the official page.' });
  const entries = dates[id].map(e => ({ ...e, expected: false }));
  assert.match(programStatus(id, '2026-12-01', null, entries).text, /It will reopen April 1, 2027/);
});

test('latest conflicting application date counts, not the agreement, invoice or claim date', () => {
  const windows = [
    { kind: 'deadline', date: '2026-11-15', intake: true, conflict: ['2026-12-01'] },
    { kind: 'deadline', date: '2026-12-15' },
  ];
  assert.equal(programStatus('x', '2026-12-01', null, windows), null);
  assert.deepEqual(programStatus('x', '2026-12-02', null, windows), { state: 'paused', text: 'The listed application deadline, December 1, 2026, has passed. Check the official page for the next one.' });
  for (const key of ['passport-program', 'ssah', 'bc-autism-funding-under-6', 'bc-at-home-saet']) {
    assert.equal(programStatus(key, '2028-01-01', null, dates[key]), null);
  }
});

test('a program that takes applications year-round is never shown as paused', () => {
  for (const day of ['2026-12-02', '2026-12-28', '2027-06-01', '2028-06-01']) {
    assert.notEqual(status('waterloo-ontario-renovates', day)?.state, 'paused', day);
  }
  assert.equal(status('waterloo-ontario-renovates', '2026-12-28').state, 'info');
});

test('month boundaries, multiple deadlines, leap day and year rollover', () => {
  const windows = ['2027-12-31', '2028-02'].map(date => ({ date, kind: 'deadline', intake: true }));
  assert.equal(programStatus('x', '2028-02-29', null, windows), null);
  assert.match(programStatus('x', '2028-03-01', null, windows).text, /February 2028/);
  assert.equal(status('ns-seniors-property-tax-rebate', '2026-12-31'), null);
  assert.equal(status('ns-seniors-property-tax-rebate', '2027-01-01').state, 'paused');
  assert.equal(status('leduc-subsidies', '2026-12-31').state, 'paused');
  assert.equal(status('leduc-subsidies', '2027-01-31'), null);
  assert.deepEqual(status('leduc-subsidies', '2027-02-01'), { state: 'info', text: 'Applications were due to open January 2027. Check the official page.' });
});

test('explicit after wins; only a stated ending is permanent; replacement keeps its id', () => {
  assert.equal(status('bc-at-home-medical', '2027-03-31').state, 'closing');
  assert.equal(status('bc-at-home-medical', '2027-04-01').state, 'paused');
  // BC extended Autism Funding in December 2026 with no end date, so no date may end it.
  for (const id of ['bc-autism-funding-6-18', 'bc-autism-funding-under-6'])
    for (const day of ['2027-03-31', '2027-04-01']) assert.deepEqual(status(id, day), { state: 'info', text: 'Open to new applications until further notice' });
  const entry = { kind: 'closing', until: '2026-12', text: 'Ending', replacedBy: 'dtc', after: { kind: 'replaced', text: 'See replacement' } };
  assert.deepEqual(programStatus('x', '2027-01-01', entry, dates['london-ontario-renovates']), { state: 'replaced', text: 'See replacement', replacedBy: 'dtc' });
});

test('each result belongs to exactly one group and original eligibility is preserved', () => {
  const rows = ['ready', 'almost', 'no', 'ready'].map((status, i) => ({ b: { id: String(i) }, r: { status, needs: [] } }));
  const groups = classifyResults(rows, {}, ['3'], () => true);
  assert.deepEqual(groups.paused, rows.slice(0, 2));
  assert.deepEqual(groups.no, [rows[2]]);
  assert.deepEqual(groups.g0, [rows[3]]);
  assert.equal(Object.values(groups).flat().length, rows.length);
  assert.equal(groups.paused[0].r.status, 'ready');
});

test('maintenance window includes expired dates and the 30th day, not the 31st', () => {
  const queue = buildQueue({ today: '2026-11-01' });
  assert.deepEqual(queue.find(b => b.id === 'waterloo-ontario-renovates').reviewDates, ['2026-11-15', '2026-12-01']);
  assert.deepEqual(queue.find(b => b.id === 'london-ontario-renovates').reviewDates, ['2026-10-30']);
  assert.deepEqual(buildQueue({ today: '2026-12-01' }).find(b => b.id === 'leduc-subsidies').reviewDates, ['2026-12']);
  assert.deepEqual(buildQueue({ today: '2026-11-30' }).find(b => b.id === 'leduc-subsidies').reviewDates, []);
});
