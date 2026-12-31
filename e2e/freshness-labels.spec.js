const { test, expect } = require('@playwright/test');
const { gotoReadyAllPrograms: gotoReady } = require('./app-ready');
for (const inherited of [true, false]) {
  test(`${inherited ? 'catalogue' : 'individual'} review label on detail`, async ({ page }) => {
    await gotoReady(page);
    const expected = await page.evaluate(inherited => {
      const b = BENEFITS.find(b => !BENEFIT_VERIFIED[b.id] === inherited);
      const f = verifiedFor(b);
      setState('detail', { detailId: b.id });
      return { wording: f.wording, inherited: f.inherited, month: f.month, label: f.label };
    }, inherited);
    expect(expected.inherited).toBe(inherited);
    const value = page.locator('.g-properties .verified');
    await expect(value.locator('time')).toBeVisible();
    await expect(value.locator('time')).toHaveText(expected.label);
    await expect(value.locator('time')).toHaveAttribute('datetime', expected.month);
    await expect(value.locator('.sr-only')).toHaveText(expected.wording);
    expect(expected.wording).toMatch(inherited ? /^Part of the .* catalogue review$/ : /^Info verified /);
  });
}
test('a stale warning stays visible in both guide panels', async ({ page }) => {
  await page.clock.setFixedTime(new Date('2027-07-01T12:00:00Z'));
  await gotoReady(page);
  await page.evaluate(() => setState('detail', { detailId: 'aish' }));
  for (const path of [null, '/guides/aish.html']) {
    if (path) await page.goto(path);
    const warning = page.locator('.side-card .side-stale');
    await expect(warning).toBeVisible();
    await expect(warning).toHaveText('This was checked about 12 months ago. Amounts and income rules often change each year. Check the official page before you count on a number here.');
  }
});

test('About reports live verification counts and catalogue month', async ({ page }) => {
  await gotoReady(page);
  const sentence = await page.evaluate(() => {
    const own = BENEFITS.filter(b => !!BENEFIT_VERIFIED[b.id]).length;
    setState('about');
    return `${own} programs were individually re-checked against their official source; the remaining ${BENEFITS.length - own} were last checked in the ${verifiedFor(null).label} catalogue review.`;
  });
  await expect(page.locator('#app')).toContainText(sentence);
});
