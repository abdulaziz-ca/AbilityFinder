const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");

const DIR = path.join(__dirname, "..", "dashboard");
const NOW = Date.parse("2026-12-31T20:00:00Z");
const load = (name, tag = "") => {
  let source = fs.readFileSync(path.join(DIR, "src", name), "utf8");
  const uri = s => "data:text/javascript;base64," + Buffer.from(s).toString("base64");
  source = source.replace('"./collect.js"', () => JSON.stringify(uri(fs.readFileSync(path.join(DIR, "src", "collect.js"), "utf8"))));
  return import(uri(source + "\n//" + tag));
};
const row = (count, visits, dimensions) => ({ count, sum: { visits }, avg: { sampleInterval: 1 }, dimensions });
const answer = (query, v) => {
  if (query.includes("httpRequests1dGroups")) return { viewer: { zones: [{ d: [{ dimensions: { date: "2026-12-31" }, uniq: { uniques: 40 } }] }] } };
  if (query.includes("aiInference")) return { viewer: { accounts: [{ today: [{ sum: { requests: 12 } }], week: [], ai: [], speed: [{ quantiles: { largestContentfulPaintP75: 1500000 } }] }] } };
  const oldest = query.match(/datetime_geq:"(\d{4}-\d\d-\d\d)/)[1];
  return { viewer: { accounts: [{ people: [row(3, 1, { date: oldest })], robots: [row(9, 0, { date: oldest })], page: [row(3, 1, { name: "/" })], country: [row(3, 1, { name: "CA" })], device: [row(3, 1, { name: "mobile" })], browser: [], source: [row(2, 0, { name: "abilityfinder.ca" }), row(1, 1, { name: "" })] }] } };
};

test("weekly answers add up to each period without gaps or overlaps", async () => {
  const { collect, WINDOWS, PERIODS } = await load("collect.js");
  assert.deepEqual(WINDOWS.flatMap(([a, b]) => Array.from({ length: b - a + 1 }, (_, i) => a + i)), Array.from({ length: 90 }, (_, i) => i));
  for (const p of PERIODS) assert.ok(WINDOWS.some(([, oldest]) => oldest === p - 1));
  let calls = 0;
  const out = await collect({ gql: async (q, v) => { calls++; return answer(q, v); }, accountId: "a", zoneId: "z", now: NOW, links: { total: 10, brokenCount: 3, broken: [{ status: 403 }, { status: 404 }, { status: 404 }] } });
  assert.ok(calls < 50, "the free plan allows 50 calls");
  assert.equal(out.days.length, 90);
  assert.equal(out.days.at(-1).date, "2026-12-31");
  for (const p of PERIODS) assert.equal(out.top.find(r => r.kind === "page" && r.period === p).views, out.days.filter(d => d.ago < p).reduce((n, d) => n + d.views, 0));
  assert.deepEqual(out.top.filter(r => r.kind === "source" && r.period === 7).map(r => r.name), ["Typed in or unknown"]);
  assert.deepEqual(out.links, { total: 10, checked: null, broken: 2, refused: 1 });
  assert.equal(out.limits.load, 1.5);
});

test("a part that fails is named, and the rest still arrives", async () => {
  const { collect } = await load("collect.js");
  const out = await collect({ gql: async (q, v) => { if (q.includes("aiInference")) throw new Error("no"); return answer(q, v); }, accountId: "a", zoneId: "z", now: NOW });
  assert.deepEqual(out.failed, ["limits"]);
  assert.equal(out.limits, null);
  assert.ok(out.top.length);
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
  for (const flag of ["__Host-", "HttpOnly", "Secure", "SameSite=Lax"]) assert.ok(set.includes(flag));
  const cookie = set.split(";")[0];
  const ok = await get(cookie);
  assert.equal(ok.status, 200);
  assert.equal(ok.headers.get("Cache-Control"), "no-store");
  assert.equal(ok.headers.get("Set-Cookie"), null, "a late answer cannot sign a device back in");
  t.mock.method(Date, "now", () => Number(cookie.match(/=(\d+)/)[1]) * 1000 - 5 * 86400e3);
  assert.match((await get(cookie)).headers.get("Set-Cookie"), /__Host-/, "renewed near its end");
  Date.now.mock.restore();
  assert.equal((await get(cookie.slice(0, -1) + (cookie.endsWith("0") ? "1" : "0"))).status, 401);
  assert.equal((await get(cookie.replace(/=\d+/, "=99999999999"))).status, 401);
  assert.equal((await get(cookie, { ...env, DASH_PASSWORD: "another long phrase" })).status, 401);
  assert.equal((await get(cookie, { ...env, DASH_PASSWORD: "short" })).status, 503, "a short password never opens the page");
  assert.equal((await get(cookie, { ...env, ANALYTICS_TOKEN: "" })).status, 503);
  allowed = false;
  assert.equal((await post({ password: env.DASH_PASSWORD })).status, 429);
});
