// @ts-check
/* Focus 1.18: Life balance (wheel, ratings, pyramid, snapshots, quarter focus, principles, coach context) and a Russian interface. */
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 2400 } });

async function open(page) {
  const errors = [], harness = /access control checks|Load failed|Failed to fetch/i;
  page.on('pageerror', (e) => { if (!harness.test(e.message)) errors.push(e.message); });
  await page.route(/coingecko/, (r) => r.fulfill({ json: {} }));
  await page.route(/open-meteo/, (r) => r.fulfill({ json: {} }));
  await page.goto('index.html?demo=1');
  await page.waitForSelector('html[data-ready="1"]');
  return errors;
}
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.data.v1')));

test('Life balance: rate an area, add and star a goal, save a snapshot, add a principle; all kept after reload', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { location.hash = '#/balance'; });
  await expect(page.locator('#screen h1')).toHaveText('Life balance');
  await expect(page.locator('.bal-wheel .petal')).toHaveCount(12);
  await page.locator('.bal-wheel .petal').first().dispatchEvent('click');
  await page.locator('.bal-dots.imp button[data-v="9"]').click();
  await page.locator('.bal-dots.prog button[data-v="4"]').click();
  await page.locator('.bal-dots.joy button[data-v="6"]').click();
  await page.locator('form[data-form=balItem] input[name=t]').fill('Run a half marathon');
  await page.locator('form[data-form=balItem] button[type=submit]').click();
  await page.locator('.bal-star').first().click();
  await page.locator('textarea[data-bal-field=next]').fill('Book a coach');
  await page.locator('[data-act=balTab][data-v=overview]').click();
  await expect(page.locator('.bal-kpis .stat-tile').nth(2)).toContainText('1');
  await expect(page.locator('#screen .area-row', { hasText: 'Run a half marathon' })).toHaveCount(1);
  await page.locator('[data-act=balSnap]').click();
  await page.locator('form[data-form=balPrinciple] input').fill('Better done than perfect');
  await page.locator('form[data-form=balPrinciple] button').click();
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  const d = await stored(page);
  const b = d.balance.find((x) => x.imp === 9);
  expect(b.prog).toBe(4); expect(b.joy).toBe(6); expect(b.next).toBe('Book a coach');
  expect(b.items[0]).toMatchObject({ k: 'g', t: 'Run a half marathon', focus: true });
  expect(d.balanceSnaps).toHaveLength(1);
  expect(d.principles.map((p) => p.text)).toEqual(['Better done than perfect']);
  expect(errors).toEqual([]);
});

test('Russian interface: menu, Home and buttons switch to Russian; your own task titles stay as written', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.tasks.push({ id: 'ru1', title: 'Today', list: 'inbox', date: '', time: '', priority: 'medium', status: 'todo', done: false, completedAt: '', order: -5, tags: [], subtasks: [], createdAt: 1 }); localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.locator('[data-chg=uiLang]').selectOption('ru');
  await page.evaluate(() => { location.hash = '#/inbox'; });
  await expect(page.locator('#screen h1')).toHaveText('Входящие');
  await expect(page.locator('#screen .task-title', { hasText: /^Today$/ })).toHaveCount(1);
  await expect(page.locator('.bottom-nav .tab[data-go=today]')).toContainText('Сегодня');
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('html')).toHaveAttribute('lang', 'ru');
  await expect(page.locator('#screen h1')).toHaveText('Входящие');
  expect(errors).toEqual([]);
});
