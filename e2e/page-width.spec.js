const { test, expect } = require('@playwright/test');
const { gotoReady } = require('./app-ready');

const widths = [320, 375, 768, 1024, 1280, 1440, 1728, 2200];
const topics = ['appeals', 'payments', 'moving', 'helping', 'documents', 'dtc-changes', 'tax-time'];
const views = ['landing', 'browse', 'results', 'wizard', 'detail', 'applications', 'help', 'organizations',
  'grants', 'coverage', 'about', 'updates', 'impact', 'backup', 'privacy', 'support', 'professionals',
  ...topics, 'letter', 'tribunal'];

async function openView(page, name) {
  const view = topics.includes(name) ? 'topic' : name;
  // Use the real router so async loading of topic and program data still runs.
  await page.evaluate(({ view, name }) => {
    if (view === 'help') openFreeHelpPage('AB');
    else if (view === 'topic') navigateTopic(name);
    else setState(view, { stepIndex: 0, detailId: view === 'detail' ? 'dtc' : 'cpp-disability' });
  }, { view, name });
  await expect(page.locator('html')).toHaveAttribute('data-view', view);
  await expect(page.locator('#app h1, #wizard-question').first()).toBeVisible();
}

async function measure(page, shell, title, width) {
  const boxes = await page.evaluate(({ shell, title }) => {
    const box = selector => {
      const { left, width } = document.querySelector(selector).getBoundingClientRect();
      return { left, width };
    };
    return { shell: box(shell), title: box(title), header: box(document.querySelector('#headerMenuToggle') ? '#headerMenuToggle' : '.nav-inner'),
      viewport: document.documentElement.clientWidth, scroll: document.documentElement.scrollWidth };
  }, { shell, title });
  expect(boxes.scroll).toBeLessThanOrEqual(boxes.viewport);
  expect(Math.abs(boxes.title.left - boxes.header.left)).toBeLessThan(2);
  expect(Math.abs(boxes.shell.left - boxes.header.left)).toBeLessThan(2);
  if (width === 1440 || width === 1728) {
    expect(boxes.shell.width / width).toBeGreaterThanOrEqual(width === 1440 ? 0.88 : 0.82);
    expect(boxes.shell.width / width).toBeLessThanOrEqual(width === 1440 ? 0.90 : 0.88);
  } else if (width === 2200) {
    expect(boxes.shell.width).toBeGreaterThanOrEqual(1400);
    expect(boxes.shell.width).toBeLessThanOrEqual(1520);
  }
}

for (const [lang, theme] of [['en', 'dark'], ['fr', 'light']]) {
  test(`${lang}/${theme}: shared page edges and reflow on every view`, async ({ page }) => {
    test.slow();
    await page.emulateMedia({ reducedMotion: 'reduce' });
    await gotoReady(page);
    await page.evaluate(({ lang, theme }) => {
      if (LANG !== lang) document.querySelector('#langBtn').click();
      document.documentElement.dataset.theme = theme;
      Object.assign(answers, { province: 'AB', city: 'Calgary' });
      progress = { dtc: 'saved', 'cpp-disability': 'gathering' };
    }, { lang, theme });
    for (const name of views) {
      await test.step(name, async () => {
        await openView(page, name);
        if (name === 'applications') await expect(page.locator('.apps-list .apps-card')).toHaveCount(2);
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await measure(page, name === 'wizard' ? '.wizard-layout' : '#app > :first-child', '#app h1, #wizard-question', width);
        }
        for (const width of [320, 1440]) {
          await page.setViewportSize({ width, height: 900 });
          await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
          await measure(page, name === 'wizard' ? '.wizard-layout' : '#app > :first-child', '#app h1, #wizard-question', width);
          await page.evaluate(() => { document.documentElement.style.fontSize = ''; });
        }
      });
    }
    for (const path of ['/guides/', '/guides/dtc.html', ...topics.map(id => `/guides/${id}.html`)]) {
      await test.step(path, async () => {
        await page.goto(path);
        await expect(page.locator('main h1')).toBeVisible();
        for (const width of widths) {
          await page.setViewportSize({ width, height: 900 });
          await measure(page, 'main', 'main h1', width);
        }
        await page.setViewportSize({ width: 320, height: 900 });
        await page.evaluate(() => { document.documentElement.style.fontSize = '200%'; });
        await measure(page, 'main', 'main h1', 320);
      });
    }
  });
}

const cardBox = el => el.boundingBox();

test('browse cards change columns; only the guide pill opens the guide', async ({ page }) => {
  await gotoReady(page);
  await openView(page, 'browse');
  const grid = page.locator('.v2-browse .benefits-grid');
  const card = grid.locator('.browse-card').first();
  const pill = card.getByRole('button', { name: 'View guide' });
  for (const [width, columns] of [[375, 1], [900, 2], [1440, 2], [1500, 3]]) {
    await page.setViewportSize({ width, height: 900 });
    const colCount = await grid.evaluate(el => getComputedStyle(el).gridTemplateColumns.split(' ').length);
    expect(colCount).toBe(columns);
    const [c, b] = await Promise.all([cardBox(card), cardBox(pill)]);
    expect(b.height).toBeGreaterThanOrEqual(44);
    expect(b.width).toBeLessThan(c.width - 48);
    expect(b.x - c.x).toBeLessThan(28);
    if (columns > 1) {
      const next = grid.locator('.browse-card').nth(1);
      const [amount, nextAmount, nextPill] = await Promise.all([cardBox(card.locator('.benefit-value')), cardBox(next.locator('.benefit-value')), cardBox(next.getByRole('button', { name: 'View guide' }))]);
      expect(Math.abs(amount.y - nextAmount.y)).toBeLessThan(1);
      expect(Math.abs(b.y - nextPill.y)).toBeLessThan(1);
    }
  }
  await card.locator('h3').click();
  await expect(grid).toBeVisible();
  await pill.press('Enter');
  await expect(page.locator('html')).toHaveAttribute('data-view', 'detail');
});

test('paper controls stay after the fields and previews scroll independently on tall desktops', async ({ page }) => {
  await gotoReady(page);
  for (const view of ['letter', 'tribunal']) {
    await openView(page, view);
    const fields = page.locator('.letter-fields'), preview = page.locator('.letter-preview');
    await page.setViewportSize({ width: 1440, height: 640 });
    await expect(preview).toHaveCSS('position', 'sticky');
    expect((await cardBox(preview)).x).toBeGreaterThan((await cardBox(fields)).x + (await cardBox(fields)).width);
    expect(await preview.evaluate(el => el.scrollHeight > el.clientHeight)).toBe(true);
    expect(await fields.evaluate(el => el.nextElementSibling.matches('.letter-preview'))).toBe(true);
    await page.setViewportSize({ width: 1440, height: 500 });
    await expect(preview).toHaveCSS('position', 'static');
    await page.setViewportSize({ width: 375, height: 800 });
    expect((await cardBox(preview)).y).toBeGreaterThanOrEqual((await cardBox(fields)).y + (await cardBox(fields)).height - 1);
  }
});

test('topic section links open a closed card and focus its heading in both versions', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoReady(page);
  await openView(page, 'documents');
  for (const path of [null, '/guides/documents.html']) {
    if (path) await page.goto(path);
    const toc = page.getByRole('navigation', { name: 'On this page' });
    await expect(toc).toHaveCSS('position', 'sticky');
    await toc.locator('a[href="#topic-h-medical-form"]').press('Enter');
    await expect(page.locator('#topic-medical-form details').first()).toHaveAttribute('open', '');
    await expect(page.locator('#topic-h-medical-form')).toBeFocused();
  }
});


test('tracked applications sit side by side on wide screens and stack on phones', async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await gotoReady(page);
  await page.evaluate(() => { progress = { dtc: 'saved', 'cpp-disability': 'gathering' }; });
  await openView(page, 'applications');
  const cards = page.locator('.apps-list .apps-card');
  await expect(cards).toHaveCount(2);
  expect((await cardBox(cards.nth(1))).x).toBeGreaterThan((await cardBox(cards.first())).x);
  await page.setViewportSize({ width: 320, height: 680 });
  expect((await cardBox(cards.nth(1))).y).toBeGreaterThan((await cardBox(cards.first())).y);
});

test('the disclaimer is wide, centered and at most three lines on a computer', async ({ page }) => {
  await gotoReady(page);
  for (const language of ['en', 'fr']) {
    for (const width of [1440, 1728]) {
      await page.setViewportSize({ width, height: 900 });
      const lines = await page.locator('.disclaimer').evaluate((el) => {
        const range = document.createRange(); range.selectNodeContents(el);
        return Math.round(range.getBoundingClientRect().height / parseFloat(getComputedStyle(el).lineHeight));
      });
      expect(lines, `${language} ${width}`).toBeLessThanOrEqual(3);
      await expect(page.locator('.disclaimer')).toHaveCSS('text-align', 'center');
      const box = await page.locator('.disclaimer').boundingBox();
      expect(box.width, `${language} ${width} wide`).toBeGreaterThan(width * 0.6);
      expect(Math.abs(box.x + box.width / 2 - (await page.evaluate(() => document.documentElement.clientWidth)) / 2), `${language} ${width} centered`).toBeLessThan(2);
    }
    await page.locator('#langBtn').click();
  }
});
