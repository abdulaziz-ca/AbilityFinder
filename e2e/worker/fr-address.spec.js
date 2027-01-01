const { test, expect } = require("@playwright/test");

test("/fr opens the French home page and leaves the French pages alone", async ({ request }) => {
  for (const path of ["/fr", "/fr/"]) {
    const res = await request.get(path, { maxRedirects: 0 });
    expect(res.status(), path).toBe(302);
    expect(res.headers().location, path).toMatch(/\/\?lang=fr$/);
  }
  const page = await request.get("/fr/a-propos", { maxRedirects: 0 });
  expect(page.status()).toBe(200);
});
