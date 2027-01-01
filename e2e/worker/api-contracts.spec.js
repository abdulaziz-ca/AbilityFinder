import { test, expect } from "@playwright/test";
import { gotoReady } from "../app-ready";

for (const width of [1440, 390]) {
  test(`assistant sends the new place as a separate turn at ${width}px`, async ({ page }, testInfo) => {
    await gotoReady(page);
    await page.setViewportSize({ width, height: width === 1440 ? 960 : 844 });
    await page.emulateMedia({ reducedMotion: "reduce" });
    const questions = [];
    // Wrangler's local AI binding does not run a model. Test the browser's
    // conversation transport here; the Node suite inspects the real AI prompt.
    await page.route("**/api/ask", async route => {
      const { messages } = route.request().postDataJSON();
      const reply = questions.length ? "For Ontario, start with the Ontario Disability Support Program guide." : "For Alberta, start with the AISH guide.";
      questions.push(messages.filter(message => message.role === "user").map(message => message.content));
      await route.fulfill({ contentType: "text/event-stream", body: `event: delta\ndata: ${JSON.stringify({ text: reply })}\n\nevent: done\ndata: {}\n\n` });
    });
    await page.locator("#askFab").click();
    await page.locator("#askAccept").click();
    const input = page.locator("#askInput");
    await input.fill("Can I apply for AISH in Alberta?");
    await input.press("Enter");
    await expect(page.locator("#askLog")).toContainText("start with the AISH guide");
    await expect(input).toBeEnabled();
    await input.fill("What about in Ontario?");
    await input.press("Enter");
    await expect(page.locator("#askLog")).toContainText("start with the Ontario Disability Support Program guide");
    expect(questions).toEqual([["Can I apply for AISH in Alberta?"], ["Can I apply for AISH in Alberta?", "What about in Ontario?"]]);
    await expect(page.locator("#askSend")).toBeVisible();
    for (const theme of ["dark", "light"]) {
      await page.locator("html").evaluate((html, mode) => { html.dataset.theme = mode; }, theme);
      await page.screenshot({ path: testInfo.outputPath(`assistant-${width}-${theme}.png`), animations: "disabled" });
    }
  });
}

function expectNoCorsGrant(response) {
  expect(response.headers()["access-control-allow-origin"]).toBeUndefined();
}

test("security headers are served from _headers", async ({ request }) => {
  const response = await request.get("/");
  expect(response.ok()).toBeTruthy();

  const csp = response.headers()["content-security-policy"];
  expect(csp).toBeTruthy();
  expect(csp).toContain("default-src 'self'");
  expect(csp).toContain("script-src 'self'");

  const scriptSrc = csp
    .split(";")
    .map((directive) => directive.trim())
    .find((directive) => /^script-src(?:\s|$)/i.test(directive));
  expect(scriptSrc).toBeTruthy();
  expect(scriptSrc).not.toContain("'unsafe-inline'");

  expect(response.headers()["strict-transport-security"]).toContain("max-age=15552000");
});

test("SEC-02: the assistant API refuses cross-origin and origin-less callers", async ({ request }) => {
  const crossOrigin = await request.post("/api/ask", {
    headers: { Origin: "https://evil.example" },
    data: "{}",
  });
  expect(crossOrigin.status()).toBe(403);
  expect((await crossOrigin.json()).code).toBe("forbidden");
  expect(crossOrigin.headers()["cache-control"]).toBe("no-store");
  expectNoCorsGrant(crossOrigin);

  const originless = await request.post("/api/ask", { data: "{}" });
  expect(originless.status()).toBe(403);
  expect(originless.headers()["cache-control"]).toBe("no-store");
  expectNoCorsGrant(originless);
});

test("SEC-02: a same-origin preflight is allowed without CORS grants", async ({ request, baseURL }) => {
  const response = await request.fetch("/api/ask", {
    method: "OPTIONS",
    headers: { Origin: new URL(baseURL).origin },
  });

  expect(response.status()).toBe(204);
  expectNoCorsGrant(response);
});

test("method handling", async ({ request, baseURL }) => {
  const response = await request.get("/api/ask", {
    headers: { Origin: new URL(baseURL).origin },
  });

  expect(response.status()).toBe(405);
  expect((await response.json()).code).toBe("method_not_allowed");
});

test("SEC-04: oversized bodies are refused on both write endpoints", async ({ request, baseURL }) => {
  const oversizedBody = "x".repeat(65_537);

  for (const endpoint of ["/api/ask", "/api/feedback"]) {
    const response = await request.post(endpoint, {
      headers: {
        Origin: new URL(baseURL).origin,
        "Content-Type": "application/json",
        "Content-Length": String(oversizedBody.length),
      },
      data: oversizedBody,
    });

    expect(response.status(), endpoint).toBe(413);
    const json = await response.json();
    expect(json.error, endpoint).toMatch(/too large/i);
    expect(json.code, endpoint).toBe("too_long");
  }
});

test("SEC-04: a small malformed body still reaches validation", async ({ request, baseURL }) => {
  const response = await request.post("/api/ask", {
    headers: {
      Origin: new URL(baseURL).origin,
      "Content-Type": "application/json",
    },
    data: "not-json",
  });

  expect(response.status()).toBe(400);
  expect(response.status()).not.toBe(413);
  expect((await response.json()).code).toBe("bad_request");
});

test("the link-health report is public and serves from KV", async ({ request }) => {
  const response = await request.get("/api/link-health");
  expect(response.status()).toBe(200);
  expect(response.headers()["cache-control"]).toBe("no-store");
  expect(response.headers()["x-robots-tag"]).toBe("noindex");
  const report = await response.json();
  for (const internal of ["catalogSignature", "schemaVersion", "links", "run"]) {
    expect(report).not.toHaveProperty(internal);
  }
});

test("DEPLOY-01: parked data is not served, and real assets are", async ({ request }) => {
  const guide = await request.get("/guides/aish");
  expect(guide.status()).toBe(200);

  const parkedData = await request.get("/data-provinces-later.js");
  expect(parkedData.status()).toBe(404);

  const missing = await request.get("/nope-does-not-exist");
  expect(missing.status()).toBe(404);
});
