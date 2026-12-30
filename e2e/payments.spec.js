"use strict";
const { test, expect } = require("@playwright/test");
const { gotoReady } = require("./app-ready");

const noOverflow = async page => expect(await page.evaluate(() =>
  document.documentElement.scrollWidth <= document.documentElement.clientWidth)).toBe(true);

test("menu loads payment help on demand, puts the province first, and reflows open details", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 720 });
  await gotoReady(page);
  expect(await page.evaluate(() => typeof AbilityFinderPayments)).toBe("undefined");
  await page.evaluate(() => { answers.province = "AB"; });
  await page.locator("#headerMenuToggle").click();
  await page.locator('[data-nav="payments"]').click();
  await expect(page.locator(".topic-page h1")).toHaveText("If a payment is late or wrong");
  await expect(page.locator(".topic-region").first()).toHaveId("topic-ab");
  await expect(page.locator(".topic-region-body[open]")).toHaveCount(1);
  const card = page.locator("#topic-aish-adap");
  await expect(card.locator(":scope > details")).not.toHaveAttribute("open");
  await card.locator(":scope > details > summary").press("Enter");
  await expect(card.locator('a[href="tel:18776449992"]').first()).toBeVisible();
  await expect(card.locator(".topic-more")).not.toHaveAttribute("open");
  await card.locator(".topic-more > summary").press("Enter");
  await expect(card.locator(".topic-more a").first()).toBeVisible();
  await noOverflow(page);
  await page.locator(".topic-page details").evaluateAll(ds => ds.forEach(d => { d.open = true; }));
  await noOverflow(page);
  await page.evaluate(() => { document.documentElement.style.fontSize = "200%"; });
  await noOverflow(page);
});

for (const [id, key, text] of [
  ["aish", "aish-adap", "1-877-644-9992"],
  ["nl-income-support", "nl-is", "5 days after the cheque date"],
]) {
  test(`${id} guide and static guide link to the program's payment steps`, async ({ page }) => {
    await gotoReady(page);
    await page.evaluate(detailId => setState("detail", { detailId }), id);
    const block = page.locator(".pay-body");
    const openPay = () => page.locator("details.g-pay > summary").click();
    await openPay();
    await expect(block).toContainText(text);
    const copy = await block.innerText();
    await block.locator("[data-open-topic]").click();
    await expect(page.locator(`#topic-${key} h3`)).toBeFocused();
    await page.goto(`/guides/${id}.html`);
    await openPay();
    await expect(block).toHaveText(copy, { useInnerText: true });
    await expect(block.locator("[data-open-topic]")).toHaveAttribute("href", `/guides/payments#topic-${key}`);
    await page.goto(`/guides/payments.html#topic-${key}`);
    await expect(page.locator(`#topic-${key}`)).toBeVisible();
  });
}

for (const lang of ["en", "fr"]) {
  test(`only approved applications link to payment steps (${lang})`, async ({ page }) => {
    await gotoReady(page);
    await page.evaluate(lang => {
      LANG = lang;
      progress = { aish: "approved", dtc: "approved", "cdb-adult": "denied" };
      setState("applications");
    }, lang);
    const name = lang === "en" ? "If a payment is late or wrong" : "Si un paiement est en retard ou inexact";
    const link = page.locator('[data-app="aish"] [data-apps-topic="payments"]');
    await expect(link).toContainText(name);
    await expect(page.locator('[data-apps-topic="payments"]')).toHaveCount(1);
    await link.click();
    await expect(page.locator("#topic-aish-adap h3")).toBeFocused();
  });
}
