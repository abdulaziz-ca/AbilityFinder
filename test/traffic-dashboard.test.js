const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DIR = path.join(__dirname, "..", "dashboard");
const NOW = Date.parse("2026-12-31T20:00:00Z");
const DAY = 864e5;
const LAUNCH = "2026-07-14", PEOPLE = "2026-10-20", TODAY = "2026-12-31";
const uri = s => "data:text/javascript;base64," + Buffer.from(s).toString("base64");
const source = name => fs.readFileSync(path.join(DIR, "src", name), "utf8")
  .replace(/"\.\/(history|collect)\.js"/g, (_, dep) => JSON.stringify(uri(source(dep + ".js"))));
const load = (name, tag = "") => import(uri(source(name) + "\n//" + tag));
const row = (count, visits, date, name, sampleInterval = 1) => ({ count, sum: { visits }, avg: { sampleInterval }, dimensions: { date, name } });
const days = (first, last) => {
  const dates = [];
  for (let t = Date.parse(first); t <= Date.parse(last); t += DAY) dates.push(new Date(t).toISOString().slice(0, 10));
  return dates;
};
const range = (query, v) => {
  if (query.includes("httpRequests1dGroups")) return days(v.s, v.e);
  const [start, until] = [...query.matchAll(/datetime_(?:geq|lt):"([^"]+)"/g)].slice(0, 2).map(m => m[1]);
  return days(start, new Date(Date.parse(until) - 1).toISOString().slice(0, 10));
};
const answer = (query, v) => {
  if (query.includes("aiInference")) return { viewer: { accounts: [{ today: [{ sum: { requests: 12 } }], week: [], ai: [], speed: [{ quantiles: { largestContentfulPaintP75: 1500000 } }] }] } };
  const dates = range(query, v);
  assert.ok(dates.length <= 7);
  if (query.includes("httpRequests1dGroups")) return { viewer: { zones: [{ d: dates.map(date => ({ dimensions: { date }, uniq: { uniques: 40 }, sum: { pageViews: 11, requests: 60 } })) }] } };
  assert.ok(dates.every(date => date >= PEOPLE));
  assert.match(query, /dimensions\{date name:requestPath\}/);
  assert.equal([...query.matchAll(/avg\{sampleInterval\}/g)].length, 7);
  return { viewer: { accounts: [{
    people: dates.map(date => row(3, 1, date)), robots: dates.map(date => row(9, 0, date)),
    page: dates.map(date => row(3, 1, date, "/")), country: dates.map(date => row(3, 1, date, "CA")),
    device: dates.map(date => row(3, 1, date, "mobile")), browser: [],
    source: dates.flatMap(date => [row(2, 0, date, "abilityfinder.ca"), row(1, 1, date, "")])
  }] } };
};
const zKey = date => "traffic:z:" + date;
const pKey = date => "traffic:p:" + date;
const seed = (kv, key, part) => kv.store.set(key, JSON.stringify(part));
const zonePart = { addresses: 40, requests: 60 };
const peoplePart = (rough = false) => ({ visits: 1, views: 3, robots: 9, rough,
  top: { page: [["/", 3, 1]], country: [], device: [], browser: [], source: [] } });
const kvStore = () => {
  const store = new Map();
  const kv = {
    reads: 0, writes: 0, store, visible: store,
    async get(keys, type) {
      kv.reads++;
      assert.equal(type, "text");
      assert.ok(Array.isArray(keys) && keys.length <= 100);
      return new Map(keys.map(key => [key, kv.visible.get(key) ?? null]));
    },
    async put(key, value) { kv.writes++; store.set(key, value); }
  };
  return kv;
};
const setup = (now = NOW, kv = kvStore()) => ({ kv, now, accountId: "a", zoneId: "z", gql: async (q, v) => answer(q, v) });
const sum = (rows, key) => rows.reduce((n, d) => n + (d[key] ?? 0), 0);

function assertPeriodTotals(out) {
  for (const period of [7, 30, 90, 365, "all"]) {
    const range = period === "all" ? out.days : out.days.slice(-period);
    const top = out.top.filter(r => r.kind === "page" && r.period === period);
    assert.ok(top.length <= 25);
    for (const key of ["views", "visits"]) assert.equal(sum(top, key), sum(range, key), `${period} ${key}`);
  }
}

test("backfill reaches launch, separates pre-RUM unknowns, and never re-fetches complete final days", async () => {
  const { fill, readHistory, finalDate } = await load("history.js");
  const { collect } = await load("collect.js");
  const options = setup();
  const fetched = { zone: new Set(), rum: new Set() };
  let calls = 0;
  options.gql = async (q, v) => {
    calls++;
    const seen = fetched[q.includes("httpRequests1dGroups") ? "zone" : "rum"];
    for (const date of range(q, v)) {
      assert.ok(!seen.has(date), `${date} must not be fetched again`);
      assert.ok(date <= finalDate(NOW));
      seen.add(date);
    }
    return answer(q, v);
  };
  for (let i = 0; i < 10; i++) {
    const before = calls + options.kv.reads, writes = options.kv.writes;
    await fill(options);
    assert.ok(calls + options.kv.reads - before <= 30);
    assert.ok(options.kv.writes - writes <= 200);
  }
  const { days: history } = await readHistory(options.kv, NOW);
  assert.deepEqual(Object.keys(history).sort(), days(LAUNCH, "2026-12-29"));
  const before = calls;
  await fill(options);
  assert.equal(before, calls);
  assert.deepEqual([history[LAUNCH].visits, history[LAUNCH].views, history[LAUNCH].robots], [undefined, undefined, undefined]);
  assert.equal(history[LAUNCH].requests, 60);
  assert.equal(history[PEOPLE].visits, 1);
  const out = await collect({ ...setup(), history, links: { total: 10, brokenCount: 3, broken: [{ status: 403 }, { status: 404 }, { status: 404 }] }, gql: async (q, v) => {
    if (!q.includes("aiInference")) assert.deepEqual(range(q, v), ["2026-12-30", TODAY]);
    return answer(q, v);
  } });
  assert.deepEqual(out.days.map(d => d.date), days(LAUNCH, TODAY));
  assert.deepEqual(out.days[0], { date: LAUNCH, visits: null, views: null, robots: null, addresses: 40, requests: 60, rough: false });
  assert.deepEqual(out.days.at(-1), { date: TODAY, visits: 1, views: 3, robots: 9, addresses: 40, requests: 60, rough: false });
  assert.deepEqual(out.saved, { days: 169, from: LAUNCH, to: "2026-12-29", missing: 0 });
  assertPeriodTotals(out);
  assert.deepEqual(out.top.filter(r => r.kind === "source" && r.period === 7).map(r => r.name), ["Typed in or unknown"]);
  assert.deepEqual(out.links, { total: 10, checked: null, broken: 2, refused: 1 });
  assert.equal(out.limits.load, 1.5);
});

test("a failed people window and an omitted zone day do not block successful parts or later weeks", async () => {
  const { fill, readHistory } = await load("history.js");
  const now = Date.parse("2026-11-11T03:17:00Z"), options = setup(now), { kv } = options;
  for (const date of days(LAUNCH, "2026-10-19")) seed(kv, zKey(date), zonePart);
  const gap = "2026-10-21", zoneFailure = "2026-10-27";
  let failing = true;
  options.gql = async (q, v) => {
    if (q.includes("aiInference")) return answer(q, v);
    const zone = q.includes("httpRequests1dGroups"), dates = range(q, v);
    if (failing && ((!zone && dates.includes(PEOPLE)) || (zone && dates.includes(zoneFailure)))) throw new Error("down");
    const data = answer(q, v);
    if (zone) data.viewer.zones[0].d = data.viewer.zones[0].d.filter(r => r.dimensions.date !== gap);
    return data;
  };
  await fill(options);
  const partial = (await readHistory(kv, now)).days;
  assert.deepEqual(partial[PEOPLE], zonePart);
  assert.equal(partial[gap], undefined);
  assert.equal(partial[zoneFailure].addresses, undefined);
  assert.equal(partial[zoneFailure].views, 3);
  assert.equal(partial["2026-11-09"].requests, 60);
  assert.equal(partial["2026-11-09"].views, 3);
  const { collect } = await load("collect.js");
  const out = await collect({ ...options, history: partial, backfillBudget: 26 });
  assert.deepEqual(out.failed, ["people", "everything"]);
  assert.equal(out.saved.days + out.saved.missing, days(LAUNCH, "2026-11-09").length);
  assert.equal(out.saved.missing, 14);
  failing = false;
  await fill(options);
  const history = (await readHistory(kv, now)).days;
  assert.equal(history[PEOPLE].views, 3);
  assert.equal(history[gap].views, 3);
  assert.equal(history[gap].requests, undefined);
  assert.equal(history[zoneFailure].requests, 60);
});

test("sequential fills with a stale KV read preserve all days", async () => {
  const { fill, readHistory } = await load("history.js");
  const kv = kvStore(), first = setup(Date.parse("2026-07-18T03:17:00Z"), kv), second = setup(Date.parse("2026-07-20T03:17:00Z"), kv);
  kv.visible = new Map();
  await fill(first);
  assert.equal(kv.store.size, 3);
  second.gql = async (q, v) => {
    const result = answer(q, v);
    result.viewer.zones[0].d = result.viewer.zones[0].d.filter(r => r.dimensions.date > "2026-07-16");
    return result;
  };
  await fill(second);
  kv.visible = kv.store;
  const { days: history } = await readHistory(kv, second.now);
  assert.deepEqual(Object.keys(history).sort(), days(LAUNCH, "2026-07-18"));
  assert.equal(kv.writes, 5);
  assert.equal(history[LAUNCH].addresses, 40);
  assert.equal(history["2026-07-18"].addresses, 40);
});

test("one corrupt value or wrong shape does not swallow another day or its other part", async () => {
  const { fill, readHistory } = await load("history.js");
  const { collect } = await load("collect.js");
  for (const bad of ["{", JSON.stringify({ ...peoplePart(), top: { ...peoplePart().top, page: [["/", null, 1]] } })]) {
    const options = setup(), { kv } = options;
    seed(kv, zKey(PEOPLE), zonePart);
    seed(kv, zKey("2026-10-21"), zonePart);
    seed(kv, pKey("2026-10-21"), peoplePart());
    kv.store.set(pKey(PEOPLE), bad);
    const snapshot = await readHistory(kv, NOW);
    assert.equal(snapshot.failed, true);
    const out = await collect({ ...options, history: snapshot.days, historyFailed: snapshot.failed });
    assert.deepEqual(out.failed, ["history"]);
    assert.equal(out.days.find(d => d.date === PEOPLE).views, null);
    assert.equal(out.days.find(d => d.date === PEOPLE).requests, 60);
    assert.equal(out.saved.days, 1);
    assert.equal(out.saved.from, "2026-10-21");
    assert.equal(out.saved.to, "2026-10-21");
    const full = options.gql;
    options.gql = async (q, v) => {
      if (!q.includes("httpRequests1dGroups")) throw new Error("down");
      return full(q, v);
    };
    await fill(options);
    assert.equal(kv.store.get(pKey(PEOPLE)), bad);
    options.gql = full;
    await fill(options);
    assert.equal((await readHistory(kv, NOW)).days[PEOPLE].views, 3);
    assert.equal((await readHistory(kv, NOW)).failed, false);
  }
});

test("daily and period folding preserves sums, protects labels, and ranks each kind by the right count", async () => {
  const { fetchWindow, KIND_NAMES } = await load("history.js");
  const { collect, topLists } = await load("collect.js");
  const options = setup();
  options.gql = async (q, v) => {
    const data = answer(q, v);
    if (q.includes("bot:0")) {
      const g = data.viewer.accounts[0];
      for (const kind of KIND_NAMES) g[kind] = range(q, v).flatMap(date => [
        ...Array.from({ length: 45 }, (_, i) => row(100 + i, 45 - i, date, `${date}/${i}`)),
        row(1, 0, date, ""), row(1, 0, date, kind === "source" ? "Unknown" : "Typed in or unknown")
      ]);
      const views = 5492, visits = 1035;
      g.people = range(q, v).map(date => row(views, visits, date));
      g.source.push(...range(q, v).map(date => row(500, 300, date, "abilityfinder.ca")));
    }
    return data;
  };
  const { people } = await fetchWindow({ start: TODAY, end: TODAY, rum: true }, options);
  for (const kind of KIND_NAMES) {
    const list = people[TODAY].top[kind], byVisits = ["source", "country"].includes(kind);
    assert.equal(list.length, 21);
    assert.equal(list[0][0], `${TODAY}/${byVisits ? 0 : 44}`);
    assert.deepEqual(list.find(([name]) => name === "Other"), byVisits ? ["Other", 3537, 378] : ["Other", 3051, 864]);
    assert.equal(list.reduce((n, r) => n + r[1], 0), 5492);
    assert.ok(list.some(([name]) => name === "Unknown"));
    assert.ok(list.some(([name]) => name === "Typed in or unknown"));
  }
  const out = await collect(options);
  assertPeriodTotals(out);
  for (const kind of KIND_NAMES) {
    const top = out.top.filter(r => r.kind === kind && r.period === 7);
    assert.equal(top.length, 25);
    assert.equal(top[0].name, `2026-12-30/${["source", "country"].includes(kind) ? 0 : 44}`);
    assert.equal(sum(top, "views"), 2 * 5492);
    assert.equal(sum(top, "visits"), 2 * 1035);
    for (const name of ["Other", "Unknown", "Typed in or unknown"]) assert.ok(top.some(r => r.name === name));
    assert.ok(!top.some(r => r.name === "abilityfinder.ca"));
  }
  assert.deepEqual(topLists([TODAY], people).filter(r => r.period === "all" && r.kind === "page").map(r => r.name).sort(),
    people[TODAY].top.page.map(([name]) => name).sort());
});

test("sampling marks populated days and old empty days, but not recent empty or old exact days", async () => {
  const { fetchWindow, historyCsv } = await load("history.js");
  const { collect } = await load("collect.js");
  const start = "2026-12-21", end = "2026-12-27", options = setup();
  options.gql = async (q, v) => {
    const data = answer(q, v);
    if (!q.includes("bot:0")) return data;
    const g = data.viewer.accounts[0];
    for (const kind of Object.keys(g)) g[kind] = [];
    g.people = [row(3, 1, "2026-12-22"), row(30, 10, "2026-12-23", undefined, 10), row(3, 1, "2026-12-26")];
    g.robots = [row(1, 0, "2026-12-24", undefined, 10)];
    g.page = [row(30, 10, "2026-12-26", "/", 10)];
    return data;
  };
  const { people } = await fetchWindow({ start, end, rum: true }, options);
  const marks = [true, false, true, true, false, true, false];
  assert.deepEqual(days(start, end).map(d => people[d].rough), marks);
  for (const date of [start, "2026-12-25"]) assert.deepEqual([people[date].visits, people[date].views, people[date].robots], [0, 0, 0]);
  const out = await collect({ ...setup(), history: people });
  assert.deepEqual(out.days.filter(d => d.date >= start && d.date <= end).map(d => d.rough), marks);
  const csv = historyCsv(people).split("\r\n");
  assert.match(csv[0], /,rounded$/);
  assert.deepEqual(csv.slice(1, -1).map(line => line.split(",").at(-1)), marks.map(mark => mark ? "yes" : ""));
});

test("a rough people part can be upgraded to exact even when the exact count is lower", async () => {
  const { fill, saveHistory, readHistory } = await load("history.js");
  const options = setup(), { kv } = options, date = "2026-12-29";
  seed(kv, pKey(date), { ...peoplePart(true), views: 10 });
  seed(kv, zKey(date), zonePart);
  await fill(options);
  const { days: history } = await readHistory(kv, NOW);
  assert.equal(history[date].views, 3);
  assert.equal(history[date].rough, false);
  const before = kv.writes;
  await saveHistory(kv, history, [{ people: { [date]: { ...peoplePart(true), views: 20 } } }], NOW);
  assert.equal(kv.writes, before);
  assert.equal(JSON.parse(kv.store.get(pKey(date))).rough, false);
});

test("a part that fails is named, and the rest still arrives with unknowns kept null", async () => {
  const { collect } = await load("collect.js");
  const out = await collect({ ...setup(), backfillBudget: 26, gql: async (q, v) => {
    if (q.includes("aiInference") || (q.includes("bot:0") && range(q, v).includes(TODAY))) throw new Error("no");
    return answer(q, v);
  } });
  assert.deepEqual(out.failed, ["people", "limits"]);
  assert.equal(out.limits, null);
  assert.deepEqual(out.days.at(-1), { date: TODAY, visits: null, views: null, robots: null, addresses: 40, requests: 60, rough: false });
  assert.ok(out.top.length);
  assert.ok(out.saved.missing > 0);
});

test("numbers need the password, and a cookie cannot be made up or outlive a new password", async t => {
  const { default: worker } = await load("index.js");
  t.mock.method(globalThis, "fetch", async (url, init) => { const { query, variables } = JSON.parse(init.body); return Response.json({ data: answer(query, variables) }); });
  let allowed = true;
  const env = { DASH_PASSWORD: "a long test phrase", ANALYTICS_TOKEN: "test", ACCOUNT_ID: "a", ZONE_ID: "z", SIGN_IN_LIMIT: { limit: async () => ({ success: allowed }) } };
  const at = "https://traffic.example.test";
  const get = (cookie, e = env) => worker.fetch(new Request(at + "/api/numbers", { headers: cookie ? { Cookie: cookie } : {} }), e);
  const post = (body, origin = at) => worker.fetch(new Request(at + "/api/sign-in", { method: "POST", headers: { Origin: origin }, body: JSON.stringify(body) }), env);

  assert.equal((await get()).status, 401);
  assert.equal(globalThis.fetch.mock.callCount(), 0, "nothing is read before sign-in");
  assert.equal((await post({ password: "wrong" })).status, 401);
  assert.equal((await post({})).status, 401);
  let pulls = 0, stopped = false;
  const long = new ReadableStream({ pull(c) { if (++pulls > 50) c.close(); else c.enqueue(new Uint8Array(1000)); }, cancel() { stopped = true; } });
  const flood = await worker.fetch(new Request(at + "/api/sign-in", { method: "POST", headers: { Origin: at }, body: long, duplex: "half" }), env);
  assert.equal(flood.status, 401);
  assert.ok(stopped && pulls < 10, "a long body is not read to the end");
  assert.equal((await post({ password: env.DASH_PASSWORD }, "https://other.test")).status, 403);
  const signedIn = await post({ password: env.DASH_PASSWORD });
  assert.equal(signedIn.status, 200);
  const set = signedIn.headers.get("Set-Cookie");
  for (const flag of ["__Host-", "HttpOnly", "Secure", "SameSite=Lax", "Max-Age=15552000"]) assert.ok(set.includes(flag));
  const cookie = set.split(";")[0];
  const ok = await get(cookie);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("Cache-Control"), "no-store");
  assert.equal(ok.headers.get("Set-Cookie"), null, "a late answer cannot sign a device back in");
  const expires = Number(cookie.match(/=(\d+)/)[1]) * 1000;
  assert.ok(Math.abs(expires - Date.now() - 180 * DAY) < 2000);
  let now = expires - 1;
  t.mock.method(Date, "now", () => now);
  const nearEnd = await get(cookie);
  assert.equal(nearEnd.status, 200);
  assert.equal(nearEnd.headers.get("Set-Cookie"), null, "not renewed near its end");
  now = expires;
  assert.equal((await get(cookie)).status, 401);
  Date.now.mock.restore();
  assert.equal((await get(cookie.slice(0, -1) + (cookie.endsWith("0") ? "1" : "0"))).status, 401);
  assert.equal((await get(cookie.replace(/=\d+/, "=99999999999"))).status, 401);
  assert.equal((await get(cookie, { ...env, DASH_PASSWORD: "another long phrase" })).status, 401);
  assert.equal((await get(cookie, { ...env, DASH_PASSWORD: "short" })).status, 503, "a short password never opens the page");
  assert.equal((await get(cookie, { ...env, ANALYTICS_TOKEN: "" })).status, 503);
  allowed = false;
  assert.equal((await post({ password: env.DASH_PASSWORD })).status, 429);
});

test("two years of history stay available, including days outside Cloudflare retention", async () => {
  const { readHistory, fill } = await load("history.js");
  const { collect } = await load("collect.js");
  const today = "2028-08-01", last = "2028-07-30", options = setup(Date.parse(today + "T20:00:00Z"));
  for (const date of days(LAUNCH, last)) {
    seed(options.kv, zKey(date), zonePart);
    if (date >= PEOPLE) seed(options.kv, pKey(date), peoplePart());
  }
  let calls = 0;
  options.gql = async (q, v) => {
    calls++;
    if (!q.includes("aiInference")) assert.deepEqual(range(q, v), ["2028-07-31", today]);
    return answer(q, v);
  };
  await fill(options);
  assert.equal(calls, 0);
  const { days: history } = await readHistory(options.kv, options.now);
  const out = await collect({ ...options, history });
  assert.deepEqual(out.days.map(d => d.date), days(LAUNCH, today));
  assert.deepEqual(out.saved, { days: days(LAUNCH, last).length, from: LAUNCH, to: last, missing: 0 });
  assert.equal(out.days.find(d => d.date === "2027-01-01").views, 3);
  assert.equal(out.days[0].requests, 60);
  assertPeriodTotals(out);
  assert.ok(out.top.find(r => r.period === "all").views > out.top.find(r => r.period === 365).views);
});

test("dense two-year history stays bounded and preserves totals", async t => {
  const { readHistory, KIND_NAMES } = await load("history.js");
  const { collect } = await load("collect.js");
  const first = "2026-10-20", last = "2028-10-19", today = "2028-10-21";
  const options = setup(Date.parse(today + "T20:00:00Z"));
  for (const date of days(first, last)) {
    seed(options.kv, zKey(date), zonePart);
    const day = { views: 220, visits: 110, robots: 9, rough: false, top: {} };
    for (const kind of KIND_NAMES) day.top[kind] = [
      ...Array.from({ length: 20 }, (_, i) => [`${date}/${kind}/${i}`, 10, 5]), ["Other", 20, 10]
    ];
    seed(options.kv, pKey(date), day);
  }
  const start = process.cpuUsage();
  const snapshot = await readHistory(options.kv, options.now);
  const out = await collect({ ...options, history: snapshot.days });
  const response = JSON.stringify(out);
  const { user, system } = process.cpuUsage(start);
  t.diagnostic(`Dense two-year KV decode, collection and JSON response: ${((user + system) / 1000).toFixed(1)} ms local process CPU`);
  assert.ok(response.length > 0);
  assert.equal(snapshot.failed, false);
  assert.equal(out.saved.days, days(first, last).length);
  assertPeriodTotals(out);
  for (const kind of KIND_NAMES) {
    const top = out.top.filter(r => r.kind === kind && r.period === "all");
    assert.equal(top.length, 25);
    if (kind === "page") assert.equal(sum(top, "views"), sum(out.days, "views"));
  }
});

test("numbers and its background fill stay within 30 calls, and export is private", async t => {
  const { default: worker } = await load("index.js", "background and export");
  let now = NOW, calls = 0;
  t.mock.method(Date, "now", () => now);
  t.mock.method(globalThis, "fetch", async (url, init) => {
    calls++;
    const { query, variables } = JSON.parse(init.body);
    return Response.json({ data: answer(query, variables) });
  });
  const kv = kvStore();
  const env = { DASH_PASSWORD: "a long test phrase", ANALYTICS_TOKEN: "test", ACCOUNT_ID: "a", ZONE_ID: "z", HISTORY: kv,
    LINK_HEALTH: { get: async () => { calls++; return null; } }, SIGN_IN_LIMIT: { limit: async () => ({ success: true }) } };
  const origin = "https://traffic.example.test", waiting = [];
  const ctx = { waitUntil: promise => waiting.push(promise) };
  const get = (route, cookie) => worker.fetch(new Request(origin + "/api/" + route, { headers: cookie ? { Cookie: cookie } : {} }), env, ctx);
  assert.equal((await get("export")).status, 401);
  assert.equal((await get("numbers")).status, 401);
  assert.equal(waiting.length + calls + kv.reads + kv.writes, 0);
  const signedIn = await worker.fetch(new Request(origin + "/api/sign-in", {
    method: "POST", headers: { Origin: origin }, body: JSON.stringify({ password: env.DASH_PASSWORD })
  }), env);
  const cookie = signedIn.headers.get("Set-Cookie").split(";")[0];
  const response = await get("numbers", cookie);
  const out = await response.json();
  assert.equal(response.status, 200);
  assert.equal(out.launch, LAUNCH);
  assert.equal(out.peopleSince, PEOPLE);
  assert.equal(out.saved.days, 0);
  assert.ok(out.saved.missing > 0);
  assert.equal(waiting.length, 1);
  await waiting[0];
  assert.ok(calls + kv.reads === 30, `calls: ${calls + kv.reads}`);
  assert.ok(kv.writes > 100 && kv.writes <= 200);
  assert.equal((await get("numbers", cookie)).status, 200);
  assert.equal(waiting.length, 1);
  const exported = await get("export", cookie);
  assert.equal(exported.status, 200);
  assert.match(exported.headers.get("Content-Type"), /^text\/csv/);
  assert.match(exported.headers.get("Content-Disposition"), /^attachment;/);
  assert.equal(exported.headers.get("Cache-Control"), "no-store");
  assert.equal(exported.headers.get("X-Content-Type-Options"), "nosniff");
  const lines = (await exported.text()).trimEnd().split("\r\n");
  assert.equal(lines[0], "date,visits,pages_viewed,automated_views,internet_addresses,requests,rounded");
  assert.match(lines[1], /^\d{4}-\d{2}-\d{2},,,,40,60,$/);
  assert.ok(!lines.some(line => line.startsWith(TODAY)));
  const savedCount = () => kv.store.size;
  const beforeCron = savedCount();
  await worker.scheduled({}, env);
  assert.ok(savedCount() > beforeCron);
  now += DAY;
  await get("numbers", cookie);
  assert.equal(waiting.length, 2);
  await waiting[1];
});

test("CSV neutralizes spreadsheet formulas in text and escapes CSV delimiters", async () => {
  const { csvCell } = await load("history.js");
  for (const text of ["=1+2", "+123", "-123", "@SUM(A1)", "  \t=2", "\ttext", "＝1"]) assert.equal(csvCell(text), "'" + text);
  assert.equal(csvCell('\n=SUM("foo",1)'), '"\'\n=SUM(""foo"",1)"');
  assert.equal(csvCell('a,"b"'), '"a,""b"""');
  assert.equal(csvCell(null), "");
  assert.equal(csvCell(0), "0");
  assert.equal(csvCell("2026-07-14"), "2026-07-14");
});

test("the UTC cutoff is exact and a backfill skips expired gaps", async () => {
  const { finalDate, windows, datesBetween, fill, readHistory } = await load("history.js");
  assert.equal(finalDate(Date.parse("2026-07-15T23:59:59.999Z")), "2026-07-13");
  assert.equal(finalDate(Date.parse("2026-07-16T00:00:00Z")), LAUNCH);
  const now = Date.parse("2028-08-01T20:00:00Z"), options = setup(now);
  const zoneStart = new Date(now - 364 * DAY).toISOString().slice(0, 10);
  const peopleStart = new Date(now - 183 * DAY).toISOString().slice(0, 10);
  const dates = datesBetween(LAUNCH, finalDate(now));
  const jobsAll = windows(dates, now, {}, { final: true, budget: 100 });
  const oldest = jobsAll.find(job => job.zone);
  assert.equal(oldest.start, zoneStart);
  assert.equal(oldest.rum, false);
  const jobs = windows(datesBetween(new Date(Date.parse(peopleStart) - 2 * DAY).toISOString().slice(0, 10), finalDate(now)), now, {}, { final: true, budget: 100 });
  assert.equal(jobs.find(job => job.rum && !job.exactWindow).start, peopleStart);
  await fill(options);
  const { days: history } = await readHistory(options.kv, now);
  assert.equal(history[LAUNCH], undefined);
  assert.ok(Object.keys(history).every(date => date >= zoneStart));
  assert.ok(Object.values(history).some(day => day.requests === 60));
});


test("a tight budget rotates the starting window even when every earlier query fails", async () => {
  const { fetchWindow, windows, finalDate } = await load("history.js");
  const now = Date.parse("2026-09-30T03:17:00Z"), dates = days(LAUNCH, finalDate(now));
  const all = windows(dates, now, {}, { final: true });
  assert.equal(all[0].start, LAUNCH);
  const tried = new Set();
  for (let hour = 0; hour < all.length; hour++) {
    const [job] = windows(dates, now + hour * 3600e3, {}, { final: true, budget: 1 });
    const result = await fetchWindow(job, { ...setup(now), gql: async () => {
      tried.add(job.start);
      throw new Error("down");
    } });
    assert.deepEqual(result.failed, ["everything"]);
  }
  assert.deepEqual([...tried].sort(), all.map(job => job.start));
});

test("people days near Cloudflare's rounding cutoff are asked for one at a time", async () => {
  const { windows, datesBetween, finalDate } = await load("history.js");
  const now = Date.parse("2027-01-01T04:00:00Z");
  const jobs = windows(datesBetween(LAUNCH, finalDate(now)), now, {}, { final: true });
  const people = jobs.filter(j => j.rum).map(j => [j.start, j.end]);
  for (const date of ["2026-12-22", "2026-12-23", "2026-12-24", "2026-12-25"]) assert.ok(people.some(([a, b]) => a === date && b === date), date);
  assert.deepEqual(people.find(([a]) => a === "2026-12-26"), ["2026-12-26", "2026-12-30"]);
});
