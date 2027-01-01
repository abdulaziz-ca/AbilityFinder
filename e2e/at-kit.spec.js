const { test, expect } = require('@playwright/test');
const { gotoReady, waitForAppReady } = require('./app-ready');
const { personas, seedSnippet } = require('../scripts/at-kit-seed');

async function expectGroupedTotal(page, ready, almost) {
  const cards = await page.locator('.benefit.almost').count();
  const rows = await page.locator('[data-result-group]').count();
  expect(cards + rows).toBe(almost);
  await expect(page.locator('.benefit.ready')).toHaveCount(ready);
}

for (const persona of personas) {
  test(`AT kit seed: ${persona.id}`, async ({ page }) => {
    const errors = [];
    page.on('pageerror', error => errors.push(error.message));
    // No app scripts can race the fixture transaction on this document.
    await page.goto('/robots.txt', { waitUntil: 'domcontentloaded' });
    const requests = [];
    page.on('request', request => requests.push(request.url()));
    await page.evaluate(snippet => (0, eval)(snippet), seedSnippet(persona));
    expect(requests).toEqual([]);
    await gotoReady(page);
    await expect(page.locator('.results-head')).toBeVisible();
    // Fixed expectations, independent of the evaluator: changes need a kit review.
    const counts = {
      // Okotoks is no longer a lead outside its Alberta service area.
      // 2026-10-17 provincial sweep: income-tested provincial benefits added (kit reviewed).
      // 2026-12-29: Vancouver Leisure Access moved from ready to check. Its income limit
      // depends on family size and the Disability Tax Credit, which nobody is asked here.
      // bc-child is 28 since 2026-12-29: the B.C. disability supplement was added, and SAET
      // is no longer ruled out under six, because it can start at five or on school entry.
      // 2026-12-31: one rent or electricity program in each of AB, BC and ON moved from ready to
      // check, because nobody is asked who rents or whose name is on the bill. Lloydminster
      // recreation is a check across Alberta: its residency rule has an exception.
      // 2027-01-01: the BC Sales Tax Credit is a check, because it ends well inside "Lower income".
      // 2027-01-01, launch check: Alberta Income Support and Ontario Works moved from ready to
      // check, because basic needs and assets are never asked.
      // 2027-01-01: EI sickness and EI caregiving added as checks (caregiving only, under 12).
      // 2027-01-01: city programs added as checks: three in Calgary, two in Victoria, one in Ontario.
      'ab-self': [1, 31], 'bc-child': [4, 30], 'on-family': [4, 27],
      'bc-self': [10, 29], 'no-matches': [0, 13], returning: [1, 31],
    };
    const [ready, almost] = counts[persona.id];
    await expect(page.locator('.benefit.ready')).toHaveCount(ready);
    // Presentation groups: G1 cards + G2/G3 rows still account for every matched program.
    await expect(page.locator('.results-head h1')).toHaveText('Programs based on your answers');
    await expectGroupedTotal(page, ready, almost);
    await expect(page.locator('.group-title.ready')).toHaveCount(ready ? 1 : 0);
    if (ready) await expect(page.locator('.group-title.ready')).toContainText('Matches your answers');
    if (await page.locator('.group-title.almost').count()) await expect(page.locator('.group-title.almost')).toContainText('More to check');
    await expect(page.locator('.notmatch')).toBeVisible();
    if (persona.returning) {
      await expect(page.locator('.program-updates')).toBeVisible();
      await expect(page.locator('[data-updated-program="bc-autism-funding-under-6"]')).toHaveCount(1);
      await page.locator('.program-updates summary').click();
      await expect(page.locator('[data-updated-program="bc-autism-funding-under-6"]')).toContainText('Saved or tracked');
      await page.getByRole('button', { name: 'Got it, hide these updates', exact: true }).click();
      await expect(page.locator('#program-updates-status')).toHaveText('These updates are marked reviewed on this device.');
      await expect(page.locator('#program-updates-status')).toBeFocused();
      await gotoReady(page);
      await expect(page.locator('.program-updates')).toHaveCount(0);
      await expectGroupedTotal(page, ready, almost);
    } else {
      await expect(page.locator('.program-updates')).toHaveCount(0);
      await page.reload();
      await waitForAppReady(page);
      await expect(page.locator('.results-head')).toBeVisible();
      await expect(page.locator('#selInput')).toHaveCount(0);
      await expect(page.locator('.benefit.ready')).toHaveCount(ready);
      await expectGroupedTotal(page, ready, almost);
      await expect(page.locator('.program-updates')).toHaveCount(0);
    }
    expect(errors).toEqual([]);
  });
}
