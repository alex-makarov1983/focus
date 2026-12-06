// @ts-check
/* Focus 1.19: Trash for 30 days, daily copies on the device, cloud backups (see cloud.spec.js), built from src/. */
const { test, expect } = require('@playwright/test');

async function press(page, locator) { if (test.info().project.use.hasTouch) await locator.tap(); else await locator.click(); }
async function open(page, hash = '') {
  const errors = [], harness = /access control checks|Load failed|Failed to fetch/i;
  page.on('pageerror', (e) => { if (!harness.test(e.message)) errors.push(e.message); });
  page.on('dialog', (d) => d.accept());
  await page.route(/coingecko|open-meteo/, (r) => r.fulfill({ json: {} }));
  await page.goto('index.html?demo=1' + hash);
  await page.waitForSelector('html[data-ready="1"]');
  return errors;
}
const h1 = (page) => page.locator('#screen h1').first();
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.data.v1')));
const copies = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.backups.v1') || '[]'));
async function go(page, route) { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await expect(page.locator('#screen')).toHaveAttribute('data-route', route); }

test('Browsing every screen sends nothing to the Trash; a daily copy is kept on the device', async ({ page }) => {
  const errors = await open(page);
  const routes = await page.evaluate(() => window.FocusDebug.routes);
  for (const r of routes) await page.evaluate((x) => { location.hash = '#/' + x; }, r);
  await go(page, 'inbox');
  expect((await stored(page)).trash).toEqual([]);
  expect((await copies(page)).map((c) => c.label)).toEqual(['Daily copy']);
  expect(errors).toEqual([]);
});

test('Trash: a deleted task and note land there; restore brings them back; delete forever; empty', async ({ page }) => {
  await open(page, '#/inbox');
  await press(page, page.locator('#screen .task-body', { hasText: 'Renew insurance documents' }));
  await press(page, page.locator('#sheet [data-act=deleteTask]'));
  await expect(page.locator('#screen .task-title', { hasText: 'Renew insurance documents' })).toHaveCount(0);
  const nid = (await stored(page)).notes[0].id, ntitle = (await stored(page)).notes[0].title;
  await page.evaluate((id) => { location.hash = '#/note/' + id; }, nid);
  await press(page, page.locator('[data-act=deleteNote]').first());
  await go(page, 'trash');
  await expect(h1(page)).toHaveText('Trash');
  await expect(page.locator('.trash-t')).toHaveText([ntitle, 'Renew insurance documents']);
  await expect(page.locator('.trash-row').first()).toContainText('30 days left');
  await press(page, page.locator('.trash-row', { hasText: 'Renew insurance documents' }).locator('[data-act=restoreTrash]'));
  await expect(page.locator('.trash-row')).toHaveCount(1);
  let d = await stored(page);
  expect(d.tasks.some((t) => t.title === 'Renew insurance documents')).toBe(true);
  expect(d.trash.map((e) => e.coll)).toEqual(['notes']);
  await go(page, 'inbox');
  await expect(page.locator('#screen .task-title', { hasText: 'Renew insurance documents' })).toHaveCount(1);
  /* delete forever, and empty */
  await go(page, 'trash');
  await press(page, page.locator('.trash-row [data-act=dropTrash]'));
  await expect(page.locator('.empty')).toHaveText('Trash is empty.');
  await go(page, 'inbox');
  await press(page, page.locator('#screen .task-body', { hasText: 'Pick a CRM' }));
  await press(page, page.locator('#sheet [data-act=deleteTask]'));
  await go(page, 'trash');
  await press(page, page.locator('[data-act=emptyTrash]'));
  expect((await stored(page)).trash).toEqual([]);
});

test('Trash: Undo right after a delete takes the item out of the Trash; entries older than 30 days are dropped', async ({ page }) => {
  await open(page, '#/inbox');
  await press(page, page.locator('#screen .task-body', { hasText: 'Renew insurance documents' }));
  await press(page, page.locator('#sheet [data-act=deleteTask]'));
  expect((await stored(page)).trash).toHaveLength(1);
  await press(page, page.locator('#toastBtn'));
  expect((await stored(page)).trash).toHaveLength(0);
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    d.trash = [{ id: 'tasks:old', coll: 'tasks', itemId: 'old', item: { id: 'old', title: 'Old one' }, deletedAt: Date.now() - 31 * 86400000 },
      { id: 'tasks:new', coll: 'tasks', itemId: 'new', item: { id: 'new', title: 'Fresh one' }, deletedAt: Date.now() - 86400000 }];
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  });
  await page.goto('index.html#/trash'); await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('.trash-t')).toHaveText(['Fresh one']);
  await expect(page.locator('.trash-row')).toContainText('29 days left');
});

test('Copies on this device: save one, change things, restore it, and Undo the restore', async ({ page }) => {
  await open(page, '#/backups');
  await expect(h1(page)).toHaveText('Backups');
  await expect(page.locator('.empty', { hasText: 'Sign in' })).toHaveCount(1);
  await press(page, page.locator('[data-act=saveCopyNow]'));
  const before = (await stored(page)).tasks.length;
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.tasks = d.tasks.slice(0, 2); localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await page.goto('index.html#/backups'); await page.waitForSelector('html[data-ready="1"]');
  expect((await stored(page)).tasks).toHaveLength(2);
  await press(page, page.locator('.trash-row', { hasText: 'Saved by you' }).locator('[data-act=restoreCopy]'));
  expect((await stored(page)).tasks).toHaveLength(before);
  expect((await stored(page)).trash).toEqual([]);
  expect((await copies(page)).map((c) => c.label)).toContain('Before restore');
  await press(page, page.locator('#toastBtn'));
  expect((await stored(page)).tasks).toHaveLength(2);
});

test('Erase all data keeps a copy first and does not fill the Trash', async ({ page }) => {
  await open(page, '#/settings');
  await page.evaluate(() => document.querySelector('[data-act=resetDemo]').click());
  const d = await stored(page);
  expect(d.trash).toEqual([]);
  const c = (await copies(page)).find((x) => x.label === 'Before erase');
  expect(c.data.tasks.length).toBeGreaterThan(5);
  await go(page, 'backups');
  await expect(page.locator('.trash-row', { hasText: 'Before erase' })).toHaveCount(1);
});

test('Settings and the menu lead to Backups and Trash; Russian words', async ({ page }) => {
  await open(page, '#/settings');
  await press(page, page.locator('#screen [data-go=trash]').first());
  await expect(h1(page)).toHaveText('Trash');
  await go(page, 'settings');
  await press(page, page.locator('#screen [data-go=backups]').first());
  await expect(h1(page)).toHaveText('Backups');
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.settings.lang = 'ru'; localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await page.goto('index.html#/trash'); await page.waitForSelector('html[data-ready="1"]');
  await expect(h1(page)).toHaveText('Корзина');
});
