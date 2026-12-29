const { test, expect } = require('@playwright/test');
const { gotoReady } = require('./app-ready');
const { personas, seedSnippet } = require('../scripts/at-kit-seed');

const id = 'london-ontario-renovates';
const october = new Date('2026-10-15T12:00:00-04:00');
const january = new Date('2027-01-10T12:00:00-05:00');
const answers = { ...personas[0].answers, province: 'ON', city: 'London' };
const card = `.result-group-main [data-fact-program="${id}"]`;
const row = `.result-group-paused [data-id="${id}"].compact-row`;

test.use({ timezoneId: 'America/Toronto', reducedMotion: 'reduce' });

async function start(page) {
  await page.clock.setFixedTime(october);
  await page.goto('/robots.txt');
  await page.evaluate(snippet => (0, eval)(snippet), seedSnippet({ answers }));
  await gotoReady(page);
  await expect(page.locator(card)).toBeVisible();
  await expect(page.locator(row)).toHaveCount(0);
}

test('London moves once after intake, in both views and in print', async ({ page }) => {
  await start(page);
  await page.clock.setFixedTime(january);
  await gotoReady(page);
  await expect(page.locator('#paused-title')).toHaveText('Not taking applications right now (1)');
  await expect(page.locator(row)).toContainText('The listed application period ended October 30, 2026. It is expected to reopen April 1, 2027.');
  await expect(page.locator(card)).toHaveCount(0);
  await expect(page.locator('[data-ov-count="paused"]')).toHaveText('1');
  await expect(page.locator('.print-action-plan .status-paused')).toHaveCount(1);
  await page.locator('[data-group="category"]').click();
  await expect(page.locator(row)).toHaveCount(1);
  await expect(page.locator(card)).toHaveCount(0);
  if (process.env.AF_STATUS_SHOTS) {
    for (const theme of ['dark', 'light']) {
      if (await page.locator('html').getAttribute('data-theme') !== theme) await page.locator('#themeToggle').click();
      await expect(page.locator('html')).toHaveAttribute('data-theme', theme);
      for (const width of [1280, 390]) {
        await page.setViewportSize({ width, height: 850 });
        await page.evaluate(() => document.fonts.ready);
        await page.locator('.result-group-paused').evaluate(el => el.scrollIntoView({ block: 'center', behavior: 'instant' }));
        await expect(page.locator(row)).toBeInViewport({ ratio: 1 });
        await page.screenshot({ path: `research/2026-12-refresh-ui/paused-${theme}-${width}.png`, animations: 'disabled' });
      }
    }
  }
  await page.evaluate(() => { LANG = 'fr'; render(); });
  await expect(page.locator(row)).toContainText('30 octobre 2026');
});

test('a saved match stays in its normal place with an updated badge', async ({ page }) => {
  await start(page);
  await page.locator(`[data-track="${id}"]`).selectOption('saved');
  await expect(page.locator(card)).toHaveClass(/stage-saved/);
  await page.clock.setFixedTime(january);
  await gotoReady(page);
  await expect(page.locator(`${card} .status-paused`)).toContainText('October 30, 2026');
  await expect(page.locator(row)).toHaveCount(0);
  await expect(page.locator('.tracker-summary')).toContainText('1 Saved');
});

test('a static guide refreshes its build-time badge on the visitor clock', async ({ page }) => {
  await page.clock.setFixedTime(october);
  await page.goto(`/guides/${id}.html`);
  await expect(page.locator('[data-program-status]')).toBeHidden();
  await page.clock.setFixedTime(january);
  await page.reload();
  await expect(page.locator('.status-paused')).toContainText('expected to reopen April 1, 2027');
  await page.clock.setFixedTime(new Date('2027-04-02T12:00:00-04:00'));
  await page.reload();
  await expect(page.locator('.status-info')).toContainText('Applications were due to open April 1, 2027');
});

// Until December 2026 this checked a firm end and a successor link. BC's pages now
// disagree about the end, so no date may turn SAET into "ended" or "replaced".
test('SAET shows both official answers and is never shown as ended', async ({ page }) => {
  await page.clock.setFixedTime(january);
  await page.goto('/guides/bc-at-home-saet.html');
  await expect(page.locator('.status-info')).toContainText('will continue');
  await page.clock.setFixedTime(new Date('2027-04-01T12:00:00-04:00'));
  await page.reload();
  await expect(page.locator('.status-info')).toContainText('Ask Medical Benefits');
  await expect(page.locator('.status-closing, .status-ended, .status-replaced')).toHaveCount(0);
});
