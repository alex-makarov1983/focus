// @ts-check
/* Focus 1.15: long press to drag, Stats, rich text and tables, menu edit mode, compact layout, Home sections open their page. */
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 2400 } });

async function open(page, hash = '') {
  const errors = [], harness = /access control checks|Load failed|Failed to fetch/i;
  page.on('pageerror', (e) => { if (!harness.test(e.message)) errors.push(e.message); });
  await page.route(/coingecko/, (r) => r.fulfill({ json: {} }));
  await page.route(/open-meteo/, (r) => r.fulfill({ json: {} }));
  await page.goto('index.html?demo=1' + hash);
  await page.waitForSelector('html[data-ready="1"]');
  return errors;
}
const h1 = (page) => page.locator('#screen h1').first();
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.data.v1')));
async function go(page, route) { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await expect(page.locator('#screen')).toHaveAttribute('data-route', route); }
async function seed(page, n) {
  await page.evaluate((k) => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    d.tasks = d.tasks.filter((t) => t.list !== 'inbox');
    for (let i = 0; i < k; i++) d.tasks.push({ id: 'lp' + i, title: 'Hold me ' + i, list: 'inbox', date: '', time: '', priority: 'medium', status: 'todo', done: false, completedAt: '', order: -100 + i, tags: [], subtasks: [], createdAt: Date.now() });
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  }, n);
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
}
/* press and hold on the entry itself (no handle), then move */
async function holdDrag(page, from, dx, dy) {
  await from.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(), sx = a.x + a.width / 2, sy = a.y + a.height / 2, steps = 12;
  if (test.info().project.name === 'iphone-chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
    await page.waitForTimeout(650);
    for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + dx * i / steps, y: sy + dy * i / steps }] }); await page.waitForTimeout(20); }
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(sx, sy); await page.mouse.down(); await page.waitForTimeout(650);
    await page.mouse.move(sx + dx, sy + dy, { steps }); await page.mouse.up();
  }
  await page.waitForTimeout(300);
}

test('Long press anywhere on a task drags it, and does not open the task', async ({ page }) => {
  const errors = await open(page);
  await seed(page, 4);
  await go(page, 'inbox');
  const titles = () => page.locator('#screen .list .task-title').allTextContents();
  expect((await titles()).slice(0, 2)).toEqual(['Hold me 0', 'Hold me 1']);
  const first = page.locator('#screen .task-body', { hasText: 'Hold me 0' });
  const h = (await first.boundingBox()).height;
  await holdDrag(page, first, 0, h * 2.2);
  expect((await titles()).indexOf('Hold me 0')).toBeGreaterThan(0);
  await expect(page.locator('#sheetWrap')).toHaveAttribute('aria-hidden', 'true');
  expect(errors).toEqual([]);
});

test('Stats: counts closed tasks; in the menu and on Home; Home section titles open their page', async ({ page }) => {
  const errors = await open(page);
  await go(page, 'stats');
  await expect(h1(page)).toHaveText('Stats');
  await expect(page.locator('.stat-tile')).toHaveCount(8);
  await expect(page.locator('.stat-bars .sb')).toHaveCount(14);
  await go(page, 'home');
  await expect(page.locator('[data-hb=stats] .stat-tile')).toHaveCount(4);
  await page.locator('[data-hb=money] .hb-link').click();
  await expect(page.locator('#screen')).toHaveAttribute('data-route', 'finance');
  await go(page, 'home');
  await expect(page.locator('#screen .page-head .all-count')).toContainText('open task');
  expect(errors).toEqual([]);
});

test('Notes: bold, lists and a table from the toolbar; the formatted view shows them', async ({ page }) => {
  const errors = await open(page);
  await go(page, 'notes');
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.notes.push({ id: 'n_rich', title: 'Rich', body: 'word\nalpha\nbeta', createdAt: Date.now(), updatedAt: Date.now() }); localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await page.evaluate(() => { location.hash = '#/note/n_rich'; }); await expect(page.locator('textarea.body-in')).toBeVisible();
  const ta = page.locator('textarea.body-in');
  await ta.evaluate((el) => { el.focus(); el.setSelectionRange(0, 4); });
  await page.locator('[data-fmt=bold]').click();
  await ta.evaluate((el) => { el.setSelectionRange(9, 19); });
  await page.locator('[data-fmt=ol]').click();
  await expect(ta).toHaveValue('**word**\n1. alpha\n2. beta');
  await page.locator('[data-fmt=table]').click();
  const cells = page.locator('.tbl-ed input[data-r]');
  await expect(cells).toHaveCount(9);
  await cells.nth(0).fill('Name'); await cells.nth(1).fill('Qty');
  await page.locator('[data-tbl=done]').click();
  await expect(ta).toHaveValue(/\| Name \| Qty \|/);
  await page.locator('[data-fmt=view]').click();
  await expect(page.locator('.rich-view strong')).toHaveText('word');
  await expect(page.locator('.rich-view ol li')).toHaveCount(2);
  await expect(page.locator('.rich-view table.rt th').first()).toHaveText('Name');
  await expect.poll(async () => ((await stored(page)).notes.find((n) => n.id === 'n_rich') || {}).body).toContain('| Name | Qty |');
  expect(errors).toEqual([]);
});

test('Task form: formatting bar on the description, Save top right, Duplicate', async ({ page }) => {
  const errors = await open(page);
  await seed(page, 1);
  await go(page, 'inbox');
  await page.locator('#screen .task-body', { hasText: 'Hold me 0' }).click();
  await expect(page.locator('#sheet .sheet-head .head-save')).toBeVisible();
  await expect(page.locator('#sheet .fmt-bar')).toHaveCount(1);
  await page.locator('#sheet [data-act=dupTask]').click();
  await expect(page.locator('#screen .task-title', { hasText: 'Hold me 0 (copy)' })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Menu: Edit mode reorders groups and keeps the order; Repeating tasks is in the menu; compact layout toggles', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#menuBtn').click();
  await expect(page.locator('#drawerNav .nav-link', { hasText: 'Repeating tasks' })).toHaveCount(1);
  await page.locator('#drawerNav [data-act=menuEdit]').click();
  await expect(page.locator('#drawerNav .menu-grp').first()).toBeVisible();
  const groups = await page.locator('#drawerNav .menu-grp').evaluateAll((els) => els.map((e) => e.dataset.sortItem));
  await page.evaluate((g) => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.settings.layout.menuOrder = { groups: [g[1], g[0]] }; localStorage.setItem('focus.data.v1', JSON.stringify(d)); }, groups);
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await page.locator('#menuBtn').click();
  const order = await page.locator('#drawerNav .group-btn[data-g]').evaluateAll((els) => els.map((e) => e.dataset.g));
  expect(order[0]).toBe(groups[1]);
  await page.keyboard.press('Escape');
  await expect(page.locator('html')).toHaveClass(/compact/);
  await go(page, 'settings');
  await page.locator('[data-chg=compactUi]').uncheck();
  await expect(page.locator('html')).not.toHaveClass(/compact/);
  expect(errors).toEqual([]);
});
