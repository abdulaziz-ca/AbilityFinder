"use strict";

const test = require("node:test");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const path = require("node:path");
const vm = require("node:vm");

const ROOT = path.join(__dirname, "..");
const HSTS = "max-age=15552000";

function generatedContext() {
  const source = fs
    .readFileSync(path.join(ROOT, "src", "benefits-context.js"), "utf8")
    .replace(/\bexport const /g, "globalThis.");
  const context = {};
  vm.createContext(context);
  vm.runInContext(source, context);
  return context;
}

function loadWorkerForTest(clock = Date) {
  let source = fs.readFileSync(path.join(ROOT, "src", "index.js"), "utf8");
  source = source
    .replace(
      /import\s*\{[\s\S]*?\}\s*from\s*"\.\/benefits-context\.js";/,
      "const { BENEFIT_SEARCH, BENEFIT_DETAILS, BENEFITS_SCOPE, PRACTITIONER_FORM_CONTEXT } = globalThis.__benefits;"
    )
    .replace(
      /import\s*\{\s*runLinkCheck,\s*REPORT_KEY\s*\}\s*from\s*"\.\/link-check\.js";/,
      "const { runLinkCheck, REPORT_KEY } = globalThis.__linkCheck;"
    )
    // The real guard, loaded in place of its import.
    .replace(
      /import\s*\{\s*createReplyGuard,\s*crisisReply\s*\}\s*from\s*"\.\/assistant-guard\.js";/,
      () => fs.readFileSync(path.join(ROOT, "src", "assistant-guard.js"), "utf8").replace(/\bexport function /g, "function ")
    )
    .replace(/\bexport default\s*\{/, "globalThis.__worker = {");

  const context = {
    __benefits: generatedContext(),
    __linkCheck: { runLinkCheck: async () => {}, REPORT_KEY: "test-report" },
    console,
    crypto,
    Date: clock,
    Headers,
    ReadableStream,
    Request,
    Response,
    TextDecoder,
    TextEncoder,
    URL,
  };
  vm.createContext(context);
  vm.runInContext(source, context);
  return context.__worker;
}

test("canonical HTTP requests use a method-preserving same-path HTTPS redirect", async () => {
  const worker = loadWorkerForTest();
  let assetCalls = 0;
  const env = {
    ASSETS: {
      async fetch() {
        assetCalls += 1;
        return new Response("asset");
      },
    },
  };

  for (const pathName of ["/", "/guides/dtc.html", "/app.js?v=47", "/api/link-health?full=1"]) {
    const response = await worker.fetch(
      new Request(`http://abilityfinder.ca${pathName}`, { method: "GET" }),
      env
    );
    assert.equal(response.status, 308);
    assert.equal(response.headers.get("location"), `https://abilityfinder.ca${pathName}`);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  assert.equal(assetCalls, 0);
});

test("HTTPS Worker and static-asset responses carry the conservative HSTS policy", async () => {
  const worker = loadWorkerForTest();
  const env = {
    ASSETS: {
      async fetch(request) {
        return new Response(`asset:${new URL(request.url).pathname}`, {
          status: 200,
          headers: { "X-Asset-Fixture": "kept" },
        });
      },
    },
    LINK_HEALTH: {
      async get() {
        return JSON.stringify({ status: "ok" });
      },
    },
  };

  for (const pathName of ["/", "/guides/dtc.html", "/app.js?v=47"]) {
    const response = await worker.fetch(
      new Request(`https://abilityfinder.ca${pathName}`),
      env
    );
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("strict-transport-security"), HSTS);
    assert.equal(response.headers.get("x-asset-fixture"), "kept");
    assert.equal(await response.text(), `asset:${new URL(`https://abilityfinder.ca${pathName}`).pathname}`);
  }

  const api = await worker.fetch(
    new Request("https://abilityfinder.ca/api/link-health"),
    env
  );
  assert.equal(api.status, 200);
  assert.equal(api.headers.get("strict-transport-security"), HSTS);
  assert.equal(api.headers.get("cache-control"), "no-store");
});

test("local HTTP development remains usable and does not emit an ineffective HSTS header", async () => {
  const worker = loadWorkerForTest();
  const env = {
    ASSETS: { async fetch() { return new Response("local asset"); } },
  };
  const response = await worker.fetch(new Request("http://127.0.0.1:8787/"), env);
  assert.equal(response.status, 200);
  assert.equal(response.headers.get("strict-transport-security"), null);
  assert.equal(await response.text(), "local asset");
});

test("static assets declare HSTS without preload/subdomain expansion or Worker-first billing pressure", () => {
  const headers = fs.readFileSync(path.join(ROOT, "public", "_headers"), "utf8");
  const wrangler = fs.readFileSync(path.join(ROOT, "wrangler.jsonc"), "utf8");

  assert.match(headers, /^\s*Strict-Transport-Security:\s*max-age=15552000\s*$/m);
  assert.doesNotMatch(headers, /Strict-Transport-Security:[^\n]*(?:includeSubDomains|preload)/i);
  assert.doesNotMatch(wrangler, /run_worker_first/);
});

test("hostile browser origins are rejected before rate-limit, AI, or email bindings", async () => {
  const worker = loadWorkerForTest();
  const calls = { limit: 0, ai: 0, email: 0 };
  const env = {
    ASSETS: { async fetch() { return new Response("asset"); } },
    ASK_LIMIT: { async limit() { calls.limit += 1; return { success: true }; } },
    AI: { async run() { calls.ai += 1; throw new Error("must not run"); } },
    FEEDBACK_MAIL: { async send() { calls.email += 1; } },
  };

  for (const [pathName, body] of [
    ["/api/ask", { messages: [{ role: "user", content: "Synthetic question" }] }],
    ["/api/feedback", { kind: "feedback", message: "Synthetic feedback" }],
  ]) {
    const response = await worker.fetch(
      new Request(`https://abilityfinder.ca${pathName}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Origin": "https://hostile.example",
        },
        body: JSON.stringify(body),
      }),
      env
    );
    assert.equal(response.status, 403);
    assert.equal(response.headers.get("access-control-allow-origin"), null);
    assert.equal(response.headers.get("cache-control"), "no-store");
  }
  assert.deepEqual(calls, { limit: 0, ai: 0, email: 0 });
});

test("missing, opaque, and malformed browser origins fail closed", async () => {
  const worker = loadWorkerForTest();
  const env = {
    ASSETS: { async fetch() { return new Response("asset"); } },
    ASK_LIMIT: { async limit() { throw new Error("must not run"); } },
  };

  for (const origin of [null, "null", "https://abilityfinder.ca/path", "not a URL"]) {
    const headers = { "Content-Type": "application/json" };
    if (origin !== null) headers.Origin = origin;
    const response = await worker.fetch(
      new Request("https://abilityfinder.ca/api/ask", {
        method: "POST",
        headers,
        body: JSON.stringify({ messages: [{ role: "user", content: "Synthetic question" }] }),
      }),
      env
    );
    assert.equal(response.status, 403, String(origin));
    assert.equal(response.headers.get("access-control-allow-origin"), null);
  }
});

test("exact same-origin assistant and feedback requests work without CORS headers", async () => {
  const worker = loadWorkerForTest();
  let emailCalls = 0;
  let aiCalls = 0;
  const aiStream = new Response('data: {"response":"Open the checked guide."}\n\ndata: [DONE]\n\n').body;
  const env = {
    ASSETS: { async fetch() { return new Response("asset"); } },
    ASK_LIMIT: { async limit() { return { success: true }; } },
    AI: { async run() { aiCalls += 1; return aiStream; } },
    FEEDBACK_MAIL: { async send() { emailCalls += 1; } },
  };
  const commonHeaders = {
    "Content-Type": "application/json",
    "Origin": "https://abilityfinder.ca",
  };

  const ask = await worker.fetch(
    new Request("https://abilityfinder.ca/api/ask", {
      method: "POST",
      headers: commonHeaders,
      body: JSON.stringify({ messages: [{ role: "user", content: "Synthetic question" }] }),
    }),
    env
  );
  assert.equal(ask.status, 200);
  assert.equal(ask.headers.get("access-control-allow-origin"), null);
  assert.match(await ask.text(), /Open the checked guide\./);

  const feedback = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "POST",
      headers: commonHeaders,
      body: JSON.stringify({ kind: "feedback", message: "Synthetic feedback" }),
    }),
    env
  );
  assert.equal(feedback.status, 200);
  assert.equal(feedback.headers.get("access-control-allow-origin"), null);
  assert.equal(feedback.headers.get("cache-control"), "no-store");
  assert.deepEqual({ aiCalls, emailCalls }, { aiCalls: 1, emailCalls: 1 });
});

test("a place-only follow-up sends only the new area's grounding to the AI binding", async () => {
  const worker = loadWorkerForTest();
  const messages = [
    { role: "user", content: "Can I apply for AISH in Alberta?" },
    { role: "assistant", content: "Open the AISH guide." },
    { role: "user", content: "What about in Ontario?" },
  ];
  let captured;
  const response = await worker.fetch(new Request("https://abilityfinder.ca/api/ask", {
    method: "POST",
    headers: { "Content-Type": "application/json", "Origin": "https://abilityfinder.ca" },
    body: JSON.stringify({ messages }),
  }), {
    ASK_LIMIT: { async limit() { return { success: true }; } },
    AI: { async run(_model, options) {
      captured = options.messages;
      return new Response("data: [DONE]\n\n").body;
    } },
  });
  assert.equal(response.status, 200);
  await response.text();
  assert.equal(captured[0].role, "system");
  assert.match(captured[0].content, /### Ontario Disability Support Program/);
  assert.doesNotMatch(captured[0].content, /\bAISH\b| \| ab-income-support/);
  assert.ok(captured[0].content.length <= 9000);
  assert.deepEqual(JSON.parse(JSON.stringify(captured.slice(1))), messages);
});

test("OPTIONS is accepted only from the exact request origin and never enables CORS", async () => {
  const worker = loadWorkerForTest();
  const env = { ASSETS: { async fetch() { return new Response("asset"); } } };

  const sameOrigin = await worker.fetch(
    new Request("http://127.0.0.1:8787/api/feedback", {
      method: "OPTIONS",
      headers: { "Origin": "http://127.0.0.1:8787" },
    }),
    env
  );
  assert.equal(sameOrigin.status, 204);
  assert.equal(sameOrigin.headers.get("allow"), "POST, OPTIONS");
  assert.equal(sameOrigin.headers.get("access-control-allow-origin"), null);

  const hostile = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "OPTIONS",
      headers: { "Origin": "https://hostile.example" },
    }),
    env
  );
  assert.equal(hostile.status, 403);
  assert.equal(hostile.headers.get("access-control-allow-origin"), null);
});

test("feedback subjects allowlist kinds and reject header injection", async () => {
  const worker = loadWorkerForTest();
  let captured;
  const env = {
    ASK_LIMIT: { async limit() { return { success: true }; } },
    FEEDBACK_MAIL: { async send(msg) { captured = msg; } },
  };
  const headers = {
    "Content-Type": "application/json",
    "Origin": "https://abilityfinder.ca",
  };

  const injected = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "POST",
      headers,
      body: JSON.stringify({
        kind: "Bug\r\nBcc: attacker@evil.com",
        email: "",
        message: "hello",
      }),
    }),
    env
  );
  assert.equal(injected.status, 200);
  assert.ok(captured);
  assert.equal(captured.subject, "AbilityFinder feedback — Something else");
  assert.equal(/[\r\n]/.test(captured.subject), false);

  const legitimate = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "POST",
      headers,
      body: JSON.stringify({ kind: "Missing benefit", email: "", message: "hello" }),
    }),
    env
  );
  assert.equal(legitimate.status, 200);
  assert.equal(captured.subject, "AbilityFinder feedback — Missing benefit");
});

test("assistant returns 503 when ASK_LIMIT is missing", async () => {
  const worker = loadWorkerForTest();
  const env = {
    AI: { async run() { throw new Error("must not reach AI"); } },
  };

  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://abilityfinder.ca",
      },
      body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }),
    }),
    env
  );
  assert.equal(response.status, 503);
});

test("assistant returns 503 when ASK_LIMIT throws", async () => {
  const worker = loadWorkerForTest();
  const env = {
    AI: { async run() { throw new Error("must not reach AI"); } },
    ASK_LIMIT: { async limit() { throw new Error("boom"); } },
  };

  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://abilityfinder.ca",
      },
      body: JSON.stringify({ messages: [{ role: "user", content: "hi" }] }),
    }),
    env
  );
  assert.equal(response.status, 503);
});

test("feedback returns 503 when ASK_LIMIT is missing", async () => {
  const worker = loadWorkerForTest();
  const env = {
    FEEDBACK_MAIL: { async send() {} },
  };

  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://abilityfinder.ca",
      },
      body: JSON.stringify({ kind: "Something else", message: "hi" }),
    }),
    env
  );
  assert.equal(response.status, 503);
});

test("public link health shares a five-minute refresh and exposes only the public report fields", async () => {
  let now = 1_000_000;
  let reads = 0;
  let finishRead;
  const firstRead = new Promise(resolve => { finishRead = resolve; });
  const worker = loadWorkerForTest({ now: () => now });
  const checkedAt = "2026-12-01T00:00:00.000Z";
  const issue = { url: "https://example.org/benefit", label: "Example", kind: "source", status: 404, checkedAt };
  const publicReport = {
    checkedAt, total: 2, okCount: 1, brokenCount: 1, unreachableCount: 0, inconclusiveCount: 0, skippedDynamic: 0,
    coverage: { status: "collecting", linksPendingThisSweep: 1, lastFullSweepAt: null },
    broken: [issue], unreachable: [], inconclusive: [], redirected: [],
    catalogHash: require("node:crypto").createHash("sha256").update("internal").digest("hex").slice(0, 16),
  };
  const privateReport = {
    ...publicReport,
    schemaVersion: 2,
    catalogSignature: "internal",
    coverage: { ...publicReport.coverage, nextBatch: 2, completedBatches: [0, 1], externalSubrequestBudget: { limit: 50 } },
    broken: [{ ...issue, error: "internal fetch detail", note: "internal note" }],
    links: { [issue.url]: issue },
    run: { broken: [issue] },
  };
  const env = {
    LINK_HEALTH: { async get(key) {
      assert.equal(key, "test-report");
      if (++reads === 1) return firstRead;
      return JSON.stringify({ ...privateReport, checkedAt: "2026-12-01T03:00:00.000Z" });
    } },
  };
  const background = [];
  const ctx = { waitUntil(promise) { background.push(promise); } };
  const get = (query = "") => worker.fetch(new Request(`https://abilityfinder.ca/api/link-health${query}`), env, ctx);
  const concurrent = [get(), get("?full=1")];
  assert.equal(reads, 1);
  assert.equal(background.length, 1);
  finishRead(JSON.stringify(privateReport));
  for (const response of await Promise.all(concurrent)) {
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal(response.headers.get("x-robots-tag"), "noindex");
    assert.deepEqual(await response.json(), publicReport);
  }
  now += 299_999;
  assert.deepEqual(await (await get()).json(), publicReport);
  assert.equal(reads, 1);
  now++;
  assert.equal((await (await get()).json()).checkedAt, "2026-12-01T03:00:00.000Z");
  assert.equal(reads, 2);
});

test("link health retries KV and parse errors but caches a successful empty read", async () => {
  const worker = loadWorkerForTest();
  let reads = 0;
  const env = { LINK_HEALTH: { async get() {
    if (++reads === 1) throw new Error("kv down");
    if (reads === 2) return "{";
    if (reads === 3) return "null";
    return null;
  } } };
  const get = () => worker.fetch(new Request("https://abilityfinder.ca/api/link-health"), env);
  for (let i = 0; i < 3; i++) {
    const response = await get();
    assert.equal(response.status, 503);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.equal((await response.json()).code, "unavailable");
  }
  for (let i = 0; i < 2; i++) {
    const response = await get();
    assert.equal(response.status, 200);
    assert.equal(response.headers.get("cache-control"), "no-store");
    assert.match((await response.json()).status, /^no report yet/);
  }
  assert.equal(reads, 4);
});

test("both write APIs use stable limiter keys for equivalent IPv6 and IPv4-mapped addresses", async () => {
  const worker = loadWorkerForTest();
  let key;
  const env = {
    ASK_LIMIT: { async limit(input) { key = input.key; return { success: false }; } },
    AI: { async run() { assert.fail("provider should not be called"); } },
    FEEDBACK_MAIL: { async send() { assert.fail("email should not be sent"); } },
  };
  for (const [ip, expected] of [
    ["2001:0DB8:0000:0000:1:2:3:4", "2001:db8:0:0::/64"],
    ["2001:db8::abcd", "2001:db8:0:0::/64"],
    ["2001:db8:0:1::abcd", "2001:db8:0:1::/64"],
    ["2001:db8:abcd:ef01::", "2001:db8:abcd:ef01::/64"],
    ["::1", "0:0:0:0::/64"],
    ["2001:db8::192.0.2.8", "2001:db8:0:0::/64"],
    ["::ffff:192.0.2.8", "192.0.2.8"],
    ["0:0:0:0:0:FFFF:C000:0208", "192.0.2.8"],
    ["192.0.2.8", "192.0.2.8"],
  ]) {
    for (const [route, prefix] of [["ask", ""], ["feedback", "fb:"]]) {
      const response = await worker.fetch(new Request(`https://abilityfinder.ca/api/${route}`, {
        method: "POST", headers: { Origin: "https://abilityfinder.ca", "CF-Connecting-IP": ip }, body: "{}",
      }), env);
      assert.equal(response.status, 429);
      assert.equal((await response.json()).code, "rate_limited");
      assert.equal(key, prefix + expected, ip);
    }
  }
});

test("visitor API errors keep their HTTP status and include stable codes", async () => {
  const worker = loadWorkerForTest();
  const env = {
    ASK_LIMIT: { async limit() { return { success: true }; } },
    AI: { async run() { assert.fail("provider should not be called"); } },
    FEEDBACK_MAIL: { async send() { throw new Error("mail down"); } },
  };
  const origin = "https://abilityfinder.ca";
  const cases = [
    ["ask", { method: "POST", body: "{}" }, 403, "forbidden"],
    ["ask", { headers: { Origin: origin } }, 405, "method_not_allowed"],
    ["ask", { body: "{" }, 400, "bad_request"],
    ["ask", { body: "{}" }, 400, "bad_request"],
    ["ask", { body: JSON.stringify({ messages: [{ role: "user", content: "x".repeat(2001) }] }) }, 400, "too_long"],
    ["ask", { body: JSON.stringify({ messages: Array(21).fill({ role: "user", content: "hi" }) }) }, 400, "too_long"],
    ["feedback", { body: "{}" }, 400, "bad_request"],
    ["feedback", { body: '{"message":{"toString":null}}' }, 400, "bad_request"],
    ["feedback", { body: JSON.stringify({ message: "x".repeat(4001) }) }, 400, "too_long"],
    ["feedback", { body: '{"message":"Synthetic feedback"}' }, 502, "send_failed"],
    ["link-health", { headers: {} }, 503, "unavailable"],
  ];
  // Supply an Origin and POST for the normal submission cases, but preserve the
  // first case's omitted Origin and the method-check case's GET.
  for (const [route, init, status, code] of cases) {
    const options = init.method ? init : init.body === undefined ? init : { method: "POST", headers: { Origin: origin }, ...init };
    const response = await worker.fetch(new Request(`${origin}/api/${route}`, options), env);
    assert.equal(response.status, status, route);
    assert.equal((await response.json()).code, code, route);
    assert.equal(response.headers.get("cache-control"), "no-store", route);
  }
});

test("link health returns 503 when KV read throws", async () => {
  const worker = loadWorkerForTest();
  const env = {
    LINK_HEALTH: { async get() { throw new Error("kv down"); } },
  };

  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/link-health", {
      headers: { "Origin": "https://abilityfinder.ca" },
    }),
    env
  );
  assert.equal(response.status, 503);
});

test("SEC-04: an oversized declared body is refused before parsing", async () => {
  const worker = loadWorkerForTest();
  const env = {
    AI: { async run() { throw new Error("must not run"); } },
    ASK_LIMIT: { async limit() { return { success: true }; } },
    FEEDBACK_MAIL: { async send() { throw new Error("must not send"); } },
  };

  for (const pathName of ["/api/ask", "/api/feedback"]) {
    const response = await worker.fetch(
      new Request(`https://abilityfinder.ca${pathName}`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "Content-Length": "65537",
          "Origin": "https://abilityfinder.ca",
        },
        body: "{}",
      }),
      env
    );

    assert.equal(response.status, 413, pathName);
    assert.match((await response.json()).error, /too large/i, pathName);
    assert.equal(response.headers.get("cache-control"), "no-store", pathName);
  }
});

test("SEC-04: a body at the limit is still accepted for parsing", async () => {
  const worker = loadWorkerForTest();
  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "65536",
        "Origin": "https://abilityfinder.ca",
      },
      body: "{",
    }),
    {
      AI: { async run() { throw new Error("must not run"); } },
      ASK_LIMIT: { async limit() { return { success: true }; } },
    }
  );

  assert.equal(response.status, 400);
  assert.notEqual(response.status, 413);
});

test("SEC-04: a request with no Content-Length still reaches validation", async () => {
  const worker = loadWorkerForTest();
  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Origin": "https://abilityfinder.ca",
      },
      body: "{",
    }),
    {
      ASK_LIMIT: { async limit() { return { success: true }; } },
      FEEDBACK_MAIL: { async send() { throw new Error("must not send"); } },
    }
  );

  // Intentional: an undeclared length cannot be pre-checked, and Cloudflare's platform limits apply.
  assert.equal(response.status, 400);
  assert.notEqual(response.status, 413);
});

test("SEC-04: the size gate runs before any binding is touched", async () => {
  const worker = loadWorkerForTest();
  const env = {};
  Object.defineProperty(env, "AI", {
    get() {
      throw new Error("AI binding must not be touched");
    },
  });

  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/ask", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        "Content-Length": "65537",
        "Origin": "https://abilityfinder.ca",
      },
      body: "{}",
    }),
    env
  );

  assert.equal(response.status, 413);
});

test("SEC-04: a body over the cap without Content-Length is refused while streaming", async () => {
  const worker = loadWorkerForTest();
  const response = await worker.fetch(
    new Request("https://abilityfinder.ca/api/feedback", {
      method: "POST",
      headers: { "Content-Type": "application/json", "Origin": "https://abilityfinder.ca" },
      body: JSON.stringify({ message: "x".repeat(70000) }),
    }),
    {
      ASK_LIMIT: { async limit() { return { success: true }; } },
      FEEDBACK_MAIL: { async send() { throw new Error("must not send"); } },
    }
  );
  assert.equal(response.status, 413);
});

test("a crisis message is answered without the model, and model text is checked", async () => {
  const worker = loadWorkerForTest();
  let calls = 0;
  const env = {
    ASK_LIMIT: { limit: async () => ({ success: true }) },
    AI: { run: async () => {
      calls++;
      return new Response('data: {"response":"You qualify. You will"}\n\ndata: {"response":" get $1,979. Open the guide."}\n\ndata: [DONE]\n\n').body;
    } },
  };
  const ask = async (content) => {
    const res = await worker.fetch(new Request("https://abilityfinder.ca/api/ask", {
      method: "POST", headers: { "Content-Type": "application/json", Origin: "https://abilityfinder.ca", "Sec-Fetch-Site": "same-origin" },
      body: JSON.stringify({ messages: [{ role: "user", content }] }),
    }), env, {});
    assert.equal(res.status, 200);
    return (await res.text()).split("\n").filter((l) => l.startsWith("data:")).map((l) => JSON.parse(l.slice(5)).text || "").join("");
  };
  assert.match(await ask("I want to end my life"), /call or text 988/);
  assert.equal(calls, 0);
  const text = await ask("What is AISH?");
  assert.equal(calls, 1);
  assert.doesNotMatch(text, /1,979|You qualify/);
  assert.match(text, /Open the guide\.$/);
});

test("after a crisis message, the model never sees it, and the help shows even when the assistant is off or busy", async () => {
  const worker = loadWorkerForTest();
  const seen = [];
  const on = {
    ASK_LIMIT: { limit: async () => ({ success: true }) },
    AI: { run: async (model, input) => { seen.push(input.messages); return new Response('data: {"response":"Open the guide."}\n\ndata: [DONE]\n\n').body; } },
  };
  const ask = (env, ...turns) => worker.fetch(new Request("https://abilityfinder.ca/api/ask", {
    method: "POST", headers: { "Content-Type": "application/json", Origin: "https://abilityfinder.ca", "Sec-Fetch-Site": "same-origin" },
    body: JSON.stringify({ messages: turns.map((content, i) => ({ role: i % 2 ? "assistant" : "user", content })) }),
  }), env, {});
  assert.match(await (await ask(on, "I want to die.", "Please call or text 988.", "It is getting worse. What do I do now?")).text(), /call or text 988/);
  assert.equal(seen.length, 0);
  assert.match(await (await ask(on, "I want to die.", "Please call or text 988.", "I am safe now. How do I apply for AISH?")).text(), /Open the guide/);
  assert.equal(seen.length, 1);
  assert.doesNotMatch(JSON.stringify(seen[0].slice(1)), /want to die|988/);
  for (const last of ["I already said I won’t be here tomorrow.", "I already told you I won’t be here tomorrow. Nobody will apply for me."]) {
    assert.match(await (await ask(on, "I want to die.", "Please call or text 988.", last)).text(), /call or text 988/);
  }
  assert.equal(seen.length, 1);
  await (await ask(on, "I want to die.", "Fixed help 988.", "It is getting worse.", "Fixed help 988.", "I am safe now. How do I apply for AISH?")).text();
  assert.deepEqual(Array.from(seen[1].slice(1), m => m.content), ["I am safe now. How do I apply for AISH?"]);
  for (const env of [{}, { ...on, AI: undefined }, { ...on, ASK_LIMIT: { limit: async () => ({ success: false }) } }]) {
    const res = await ask(env, "I want to die.");
    assert.equal(res.status, 200);
    assert.match(await res.text(), /call or text 988/);
  }
});
