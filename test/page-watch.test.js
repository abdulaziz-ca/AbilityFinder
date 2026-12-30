'use strict';
const test = require('node:test');
const assert = require('node:assert/strict');
const fs = require('node:fs');
const os = require('node:os');
const path = require('node:path');
const { watch, collectUrls, extractLines, extractFacts, parseArgs, UsageError } = require('../scripts/page-watch');

const fixture = fs.readFileSync(path.join(__dirname, 'fixtures/page-watch/program.html'), 'utf8');
const NOW = Date.parse('2026-12-28T12:00:00Z');
const A = 'https://a.example/program';
const B = 'https://b.example/other';

const page = (body, init = {}) => new Response(body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8' }, ...init });

/** A temp repo, a fake clock and a fake network. `site` maps url -> body, response or function. */
function world(t, urls = { [A]: ['alpha'] }) {
  const rootDir = fs.mkdtempSync(path.join(os.tmpdir(), 'page-watch-test-'));
  t.after(() => fs.rmSync(rootDir, { recursive: true, force: true }));
  const state = { time: NOW, site: {}, calls: [] };
  const collected = () => ({
    urls: new Map(Object.entries(urls).map(([url, ids]) => [url, { ids: new Set(ids), labels: new Set(['label']) }])),
    verified: { alpha: '2026-10-01' },
  });
  const run = (options = {}) => watch({
    rootDir, collected: collected(), now: () => state.time, sleep: async ms => { state.time += ms; },
    fetch: async (url, init) => {
      state.calls.push({ url, time: state.time, init });
      let answer = state.site[url];
      if (answer instanceof Error) throw answer;
      // A function builds a fresh response; a stored one is cloned so it can be read again.
      if (typeof answer === 'function') { answer = answer(); if (answer instanceof Response) return answer; }
      return typeof answer === 'string' ? page(answer) : answer.clone();
    }, ...options,
  });
  const file = name => path.join(rootDir, 'research/page-watch', name);
  const baseline = () => JSON.parse(fs.readFileSync(file('baseline.json'), 'utf8')).urls;
  return { rootDir, state, run, baseline, file };
}

test('extraction handles nested tags, entities, French and dropped blocks', () => {
  const lines = extractLines(fixture, NOW);
  const text = lines.join('\n');
  for (const wanted of ['Nested block one.', 'Nested block two & three words.', 'jusqu’à 1 234,50 $ par mois', 'Household Income limit',
    'Deadline updated: apply by June 1, 2027']) assert.ok(text.includes(wanted), wanted);
  for (const gone of ['menu', 'Site header', 'Government', 'commented', 'var a', 'icon words', 'Pick one', 'Send', 'Related links',
    'Last updated', 'Date modified', '2026-12-01', 'Mise à jour', 'December 28, 2026']) assert.ok(!text.includes(gone), gone);
});

test('volatile lines are dropped but lines with an amount are kept', () => {
  const lines = extractLines('<body><p>Last updated: the rate is $20</p><p>Updated 2026: 5% off</p><p>Copyright 2026</p><p>Page last reviewed: May 2026</p></body>', NOW);
  assert.deepEqual(lines, ['Last updated: the rate is $20', 'Updated 2026: 5% off']);
});

test('a trap link injected inside a tag or a word does not change the text', () => {
  const trap = '<a href="/40x-page.html"> </a>';
  assert.deepEqual(extractLines(`<body><table><tr><td clas${trap}s="x">Regula${trap}tion 115</td></tr></table></body>`, NOW), ['Regulation 115']);
});

test('facts include amounts, percentages, dates and phone numbers', () => {
  const facts = extractFacts(extractLines(fixture, NOW));
  for (const fact of ['$1,940', '1 234,50 $', '75%', 'March 31 2027', '1er mai 2027', '800-555-0199']) assert.ok(facts.includes(fact), `${fact} in ${facts}`);
  assert.ok(!facts.includes('$999') && !facts.includes('$5'));
});

test('the first sight makes a baseline with no page text; reorder is not a change', async t => {
  const w = world(t);
  w.state.site[A] = fixture;
  assert.equal((await w.run()).counts.new, 1);
  const stored = fs.readFileSync(w.file('baseline.json'), 'utf8');
  assert.ok(!stored.includes('wheelchair ramps'));
  assert.ok(!stored.includes('Nested block'));
  assert.equal(w.baseline()[A].firstSeen, '2026-12-28');
  assert.ok(w.baseline()[A].lines.every(h => /^[0-9a-f]{12}$/.test(h)));
  assert.equal(w.state.calls[0].init.headers['User-Agent'], 'AbilityFinder-reverify/1.0 (+https://abilityfinder.ca)');
  w.state.site[A] = fixture.replace('<div>Nested block one.</div><div>Nested block two &amp; three&nbsp;words.</div>',
    '<div>Nested block two &amp; three&nbsp;words.</div><div>Nested block one.</div>').replace('December 1, 2026', 'December 27, 2026');
  const again = await w.run();
  assert.deepEqual([again.counts.same, again.counts.changed], [1, 0]);
  assert.match(again.report, /Same means the page has not changed since its first check\. It does not mean our record is right\./);
});

test('a changed dollar amount is ranked first and stays reported until accepted by id', async t => {
  const C = 'https://c.example/third';
  const w = world(t, { [A]: ['alpha'], [B]: ['beta', 'gamma'], [C]: [] });
  w.state.site = { [A]: fixture, [B]: fixture, [C]: fixture };
  await w.run();
  const before = w.baseline()[A];
  w.state.site[A] = fixture.replace('$1,940', '$2,005');
  w.state.site[B] = fixture.replace('Nested block one.', 'You must apply in person.');
  w.state.site[C] = fixture.replace('Nested block one.', 'A brand new sentence.');
  const result = await w.run();
  assert.equal(result.counts.changed, 3);
  const order = [...result.report.matchAll(/^### (\S+)/gm)].map(m => m[1]);
  assert.deepEqual(order, [A, B, C]);
  assert.match(result.report, /Facts gone: \$1,940/);
  assert.match(result.report, /Facts new: \$2,005/);
  assert.match(result.report, /New: `You can get up to \$2,005/);
  assert.match(result.report, /Removed: `Nested block one\.`/);
  assert.match(result.report, /alpha \(verified 2026-10-01\)/);
  assert.equal(w.baseline()[A].textHash, before.textHash);

  w.state.time += 3 * 86400000;
  assert.equal((await w.run()).counts.changed, 3);
  assert.equal(w.baseline()[A].change.seen, '2026-12-28');

  const calls = w.state.calls.length;
  assert.deepEqual((await w.run({ accept: ['alpha'] })).accepted, [A]);
  assert.equal(w.state.calls.length, calls, 'accept refetches nothing');
  assert.equal(w.baseline()[A].change, undefined);
  assert.ok(w.baseline()[A].facts.includes('$2,005'));
  assert.deepEqual((await w.run({ accept: [`${B}#part`] })).accepted, [B]);
  const after = await w.run();
  assert.deepEqual([after.counts.same, after.counts.changed], [2, 1]);
  await assert.rejects(w.run({ accept: ['nobody'] }), UsageError);
});

test('going back to the baseline clears the change', async t => {
  const w = world(t);
  w.state.site[A] = fixture;
  await w.run();
  w.state.site[A] = fixture.replace('75%', '80%');
  assert.equal((await w.run()).counts.changed, 1);
  w.state.site[A] = fixture;
  assert.equal((await w.run()).counts.same, 1);
  assert.equal(w.baseline()[A].change, undefined);
});

test('blocked, error and thin results never overwrite a baseline or clear a change', async t => {
  const w = world(t);
  w.state.site[A] = fixture;
  await w.run();
  w.state.site[A] = fixture.replace('$1,940', '$2,005');
  await w.run();
  const { status, checked, reason, ...kept } = w.baseline()[A];
  const longMention = `<main>${'<p>Real program text about support.</p>'.repeat(60)}<p>This form uses a captcha.</p></main>`;
  const cases = [
    ['blocked', new Response('no', { status: 403 })], ['blocked', new Response('no', { status: 429 })], ['blocked', new Response('no', { status: 503 })],
    ['blocked', '<title>Just a moment...</title><body>Checking your browser before access.</body>'],
    ['blocked', '<body><noscript>Please enable JavaScript to view this page.</noscript></body>'],
    ['thin', '<main><p>Coming soon.</p></main>'],
    ['error', new Response('gone', { status: 404 })], ['error', new Error('network down')],
  ];
  for (const [expected, answer] of cases) {
    w.state.site[A] = answer;
    const result = await w.run();
    assert.equal(result.counts[expected === 'error' ? 'errors' : expected], 1, `${expected} ${result.urls[A].reason}`);
    assert.equal(result.counts.changed, 1);
    const { status: s, checked: c, reason: r, ...now } = w.baseline()[A];
    assert.equal(s, expected);
    assert.deepEqual(now, kept);
  }
  w.state.site[A] = longMention;
  assert.equal((await w.run()).urls[A].status, 'ok');
});

test('a blocked or thin first sight is not baselined, and a blocked URL is asked once', async t => {
  const w = world(t, { [A]: [], [B]: [] });
  w.state.site = { [A]: new Response('', { status: 403 }), [B]: '<main>short</main>' };
  const result = await w.run();
  assert.deepEqual([result.counts.blocked, result.counts.thin, result.counts.new], [1, 1, 0]);
  assert.equal(w.baseline()[A].textHash, undefined);
  assert.equal(w.baseline()[B].textHash, undefined);
  assert.equal(w.state.calls.length, 2);
});

test('two versions stay pending and are checked again, not ignored', async t => {
  const w = world(t);
  let n = 0;
  w.state.site[A] = fixture;
  await w.run();
  w.state.site[A] = () => fixture.replace('<h1>', `<p>Visitor number ${++n}, save $${n}</p><h1>`);
  const second = await w.run();
  assert.deepEqual([second.counts.same, second.counts.changed, second.counts.pending], [0, 0, 1]);
  assert.match(second.report, /Pending: two versions/);
  assert.ok(w.baseline()[A].pending.factsGone.includes('$1'));
  assert.equal(w.baseline()[A].unstable, undefined);
  const calls = w.state.calls.length;
  w.state.site[A] = fixture.replace('<h1>', '<p>Visitor number 1, save $1</p><h1>');
  assert.equal((await w.run()).counts.changed, 1);
  assert.equal(w.state.calls.length, calls + 2);
  assert.equal(w.baseline()[A].pending, undefined);
});

test('a disputed amount, date or eligibility rule never clears an open change', async t => {
  const w = world(t);
  w.state.site[A] = fixture;
  await w.run();
  for (const revised of [fixture.replace('$1,940', '$2,005'), fixture.replace('March 31', 'April 30'),
    fixture.replace('Nested block one.', 'Only residents are eligible.')]) {
    const previous = w.baseline()[A].change;
    const pair = [revised, fixture];
    w.state.site[A] = () => pair.shift();
    assert.equal((await w.run()).counts.pending, 1);
    assert.deepEqual(w.baseline()[A].change, previous);
    w.state.site[A] = revised;
    assert.equal((await w.run()).counts.changed, 1);
    assert.equal(w.baseline()[A].pending, undefined);
  }
  const previous = w.baseline()[A].change;
  const pair = [fixture, fixture.replace('75%', '90%')];
  w.state.site[A] = () => pair.shift();
  assert.equal((await w.run()).counts.pending, 1);
  assert.deepEqual(w.baseline()[A].change, previous);
});

test('legacy unstable hashes and facts no longer hide amounts or dates', async t => {
  const w = world(t);
  w.state.site[A] = fixture;
  await w.run();
  const urls = w.baseline();
  w.state.site[A] = fixture.replace('$1,940', '$2,005').replace('March 31', 'April 30');
  const { change } = (await w.run({ dryRun: true })).urls[A];
  urls[A].unstable = [...change.linesAdded, ...change.linesRemoved];
  urls[A].unstableFacts = [...change.factsNew, ...change.factsGone];
  delete urls[A].headings;
  fs.writeFileSync(w.file('baseline.json'), JSON.stringify({ urls }));
  assert.equal((await w.run()).counts.changed, 1);
  assert.deepEqual(w.baseline()[A].change.factsNew, ['$2,005', 'April 30 2027']);
  assert.equal(w.baseline()[A].change.linesAdded.length, 2);
});

test('binds each definition and simple row to its label, not list order', async t => {
  for (const pair of [
    (k,v) => `<dt>${k}</dt><dd><p>${v}</p></dd>`,
    (k,v) => `<tr><th>${k}</th><td><p>${v}</p></td></tr>`,
    (k,v) => `<tr><td>${k}</td><td><p>${v}</p></td></tr>`,
  ]) {
    const w = world(t);
    const rates = body => fixture.replace('</main>', `<h2>Rates</h2>${body}</main>`);
    w.state.site[A] = rates(pair('Single','$100') + pair('Couple','$200'));
    await w.run();
    w.state.site[A] = rates(pair('Couple','$200') + pair('Single','$100'));
    assert.equal((await w.run()).counts.same, 1);
    w.state.site[A] = rates(pair('Single','$200') + pair('Couple','$100'));
    assert.equal((await w.run()).counts.changed, 1);
  }
});

test('migration compares old definition hashes before learning the new pairs', async t => {
  const w = world(t);
  const base = fixture.replace('</main>', '<h2>Rates</h2><p>Single</p><p>$100</p><p>Couple</p><p>$200</p></main>');
  w.state.site[A] = base;
  await w.run();
  const urls = w.baseline();
  delete urls[A].format;
  fs.writeFileSync(w.file('baseline.json'), JSON.stringify({ urls }));
  const rates = base.replace(/<p>Single<\/p>.*<p>\$200<\/p>/, '<dl><dt>Single</dt><dd>$100</dd><dt>Couple</dt><dd>$200</dd></dl>');
  w.state.site[A] = rates.replace('$100', '$110');
  assert.equal((await w.run()).counts.changed, 1);
  assert.equal(w.baseline()[A].format, undefined);
  w.state.site[A] = rates;
  assert.equal((await w.run()).counts.same, 1);
  assert.equal(w.baseline()[A].format, 2);
  w.state.site[A] = rates.replace('$100', '$200').replace('Couple</dt><dd>$200', 'Couple</dt><dd>$100');
  assert.equal((await w.run()).counts.changed, 1);
});

test('old renderer upgrades quietly, then accordion labels but not controls count', async t => {
  const w = world(t);
  const page = (heading, control) => fixture.replace('</main>', `<h2>${heading}</h2><p>Travel</p><button>${control}</button></main>`);
  w.state.site[A] = page('', 'Print'); // old renderer dropped the entire button
  await w.run();
  const urls = w.baseline();
  delete urls[A].format;
  fs.writeFileSync(w.file('baseline.json'), JSON.stringify({ urls }));
  w.state.site[A] = page('<button>Eligible expenses</button>', 'Print');
  assert.equal((await w.run()).counts.same, 1);
  assert.equal(w.baseline()[A].format, 2);
  w.state.site[A] = page('<button>Eligible expenses</button>', 'Share');
  assert.equal((await w.run()).counts.same, 1);
  w.state.site[A] = page('<button>Excluded expenses</button>', 'Share');
  assert.equal((await w.run()).counts.changed, 1);
});

test('legacy plain hashes upgrade quietly, then heading swaps but not list order are reported', async t => {
  const w = world(t);
  const section = (a, b) => fixture.replace('</main>', `<h2>Eligible</h2>${a}<h2>Excluded</h2>${b}</main>`);
  const student = '<p>Students</p>', worker = '<p>Workers</p>', other = '<p>Other</p>';
  w.state.site[A] = section(student + other, worker);
  await w.run();
  const urls = w.baseline();
  urls[A].lines.sort();
  delete urls[A].headings;
  fs.writeFileSync(w.file('baseline.json'), JSON.stringify({ urls }));
  assert.equal((await w.run()).counts.same, 1);
  assert.ok(w.baseline()[A].headings);
  w.state.site[A] = section(other + student, worker);
  assert.equal((await w.run()).counts.same, 1);
  w.state.site[A] = section(other + worker, student);
  const moved = await w.run();
  assert.equal(moved.counts.changed, 1);
  assert.match(moved.report, /under a different heading/);
  assert.match(moved.report, /New: `Students`/);
  await w.run({ accept: ['alpha'] });
  assert.equal((await w.run()).counts.same, 1);
});

test('only a date or time after a metadata label is dropped', () => {
  const rules = ['Revised eligibility age: 60', 'Revised eligibility age: 65', 'Updated limits 2026',
    'Last updated: June 1, 2026 for applicants over 60', 'Modified', 'Students aged 18'];
  const metadata = ['Revised: May 2026', 'Last modified: 2026-01-02T10:30:00Z', 'Modified: 10:15 pm',
    'Date de modification : 1er mai 2026', 'Page last reviewed', 'March 31, 2027'];
  const html = [...rules, ...metadata].map(s => `<p>${s}</p>`).join('');
  assert.deepEqual(extractLines(html, NOW), rules);
});

test('checks and accepts cannot race; failures release the lock and dead locks recover', async t => {
  const w = world(t, { [A]: ['alpha'], [B]: ['beta'] });
  w.state.site = { [A]: fixture, [B]: fixture };
  await w.run();
  w.state.site[A] = fixture.replace('75%', '90%');
  const first = w.run({ only: ['alpha'] });
  await assert.rejects(w.run({ only: ['beta'] }), /locked/);
  await assert.rejects(w.run({ accept: ['alpha'] }), /locked/);
  await first;
  assert.ok(w.baseline()[A].change);
  await assert.rejects(w.run({ only: ['missing'] }), UsageError);
  assert.ok(!fs.existsSync(w.file('watch.lock')));
  fs.writeFileSync(w.file('watch.lock'), '2147483647');
  w.state.site[B] = fixture.replace('75%', '80%');
  await w.run({ only: ['beta'] });
  assert.ok(w.baseline()[A].change && w.baseline()[B].change);
  await w.run({ accept: ['alpha'] });
  assert.ok(!w.baseline()[A].change && w.baseline()[B].change);
  assert.ok(!fs.existsSync(w.file('watch.lock')));
});

test('one request at a time per host, one second apart, and at most ten hosts at once', async t => {
  const list = {};
  for (let h = 0; h < 14; h++) for (let p = 0; p < 2; p++) list[`https://h${h}.example/${p}`] = [];
  const w = world(t, list);
  let time = NOW, open = 0, most = 0;
  const busy = new Map(), ended = new Map();
  const result = await watch({
    rootDir: w.rootDir, collected: { urls: new Map(Object.keys(list).map(u => [u, { ids: new Set(), labels: new Set() }])), verified: {} },
    now: () => time, sleep: async ms => { time += ms; },
    fetch: async url => {
      const host = new URL(url).hostname;
      assert.ok(!busy.get(host), 'two requests to one host');
      if (ended.has(host)) assert.ok(time - ended.get(host) >= 1000, 'gap under 1 s');
      busy.set(host, true);
      most = Math.max(most, ++open);
      await new Promise(resolve => setImmediate(resolve));
      open--;
      busy.set(host, false);
      ended.set(host, time);
      return page(fixture);
    },
  });
  assert.equal(result.counts.new, 28);
  assert.equal(most, 10);
});

test('redirects are followed up to five times, only to http, and bodies are capped', async t => {
  const w = world(t);
  const hop = location => new Response(null, { status: 302, headers: { location } });
  w.state.site = { [A]: hop('/1') };
  for (let i = 1; i < 5; i++) w.state.site[`https://a.example/${i}`] = hop(`/${i + 1}`);
  w.state.site['https://a.example/5'] = fixture;
  const ok = await w.run();
  assert.equal(ok.urls[A].finalUrl, 'https://a.example/5');
  w.state.site['https://a.example/5'] = hop('/6');
  assert.equal((await w.run()).urls[A].reason, 'too many redirects');
  w.state.site[A] = hop('file:///etc/passwd');
  assert.match((await w.run()).urls[A].reason, /non-http/);
  w.state.site[A] = () => page('x'.repeat(5 * 1024 * 1024 + 1));
  assert.equal((await w.run()).urls[A].reason, 'body over 5 MB');
});

test('PDFs compare text when it can be read and bytes when it cannot', async t => {
  const w = world(t);
  const pdf = body => new Response(`%PDF-${body}`, { headers: { 'content-type': 'application/pdf' } });
  const text = amount => async () => `${'A line about the program and who can use it.\n'.repeat(6)}Pay $${amount}\n`;
  w.state.site[A] = pdf('one');
  await w.run({ pdfText: text(10) });
  w.state.site[A] = pdf('two');
  assert.equal((await w.run({ pdfText: text(10) })).counts.same, 1);
  assert.equal((await w.run({ pdfText: text(12) })).counts.changed, 1);
  const none = world(t);
  none.state.site[A] = pdf('one');
  await none.run({ pdfText: async () => null });
  assert.equal(none.baseline()[A].mode, 'bytes');
  none.state.site[A] = pdf('two');
  const changed = await none.run({ pdfText: async () => null });
  assert.equal(changed.counts.changed, 1);
  assert.match(changed.report, /bytes changed/);
});

test('unused URLs leave the baseline, dry run writes nothing, --only limits fetching', async t => {
  const w = world(t, { [A]: ['alpha'], [B]: ['beta'] });
  w.state.site = { [A]: fixture, [B]: fixture };
  await w.run({ dryRun: true });
  assert.ok(!fs.existsSync(path.join(w.rootDir, 'research')));
  await w.run();
  w.state.calls = [];
  await w.run({ only: ['alpha'] });
  await w.run({ only: ['b.example'] });
  assert.deepEqual(w.state.calls.map(c => c.url), [A, B]);
  assert.equal((await w.run({ only: ['alpha', 'beta'] })).counts.checked, 2);
  await assert.rejects(w.run({ only: ['nope'] }), UsageError);
  await watch({ rootDir: w.rootDir, collected: { urls: new Map([[A, { ids: new Set(), labels: new Set() }]]), verified: {} },
    fetch: async () => page(fixture), now: () => NOW, sleep: async () => {} });
  assert.deepEqual(Object.keys(w.baseline()), [A]);
});

test('bad options are refused', () => {
  for (const args of [['--nope'], ['--only'], ['--accept', '--dry-run'], ['--only', 'a', '--accept', 'b'], ['--dry-run', '--dry-run']]) {
    assert.throws(() => parseArgs(args), UsageError);
  }
});

test('the real URL list is http only, without fragments or our own site', () => {
  const { urls } = collectUrls();
  assert.ok(urls.size > 600);
  for (const url of urls.keys()) assert.ok(/^https?:\/\//.test(url) && !url.includes('#') && !/abilityfinder\.ca/.test(new URL(url).hostname), url);
  assert.ok([...urls.values()].some(u => u.ids.has('dtc')));
});
