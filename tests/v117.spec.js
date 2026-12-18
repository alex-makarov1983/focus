// @ts-check
/* Focus 1.17: swipe a task (right = done, left = When / Move), smart one-line add with chips, move all past-due at once. */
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
const ymd = (page, n) => page.evaluate((k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, n);
async function seed(page) {
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    const day = (k) => { const x = new Date(); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const base = { notes: '', time: '', status: 'todo', area: '', project: '', repeat: '', subtasks: [], done: false, completedAt: '', createdAt: 1, photos: [], tags: [], priority: 'medium' };
    d.tasks = [{ ...base, id: 's1', title: 'Swipe me', list: 'inbox', date: '', order: 1 }, { ...base, id: 's2', title: 'Swipe left', list: 'inbox', date: '', order: 2 }];
    for (let i = 1; i <= 3; i++) d.tasks.push({ ...base, id: 'od' + i, title: 'Old ' + i, list: 'inbox', date: day(-i), order: 10 + i });
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  });
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
}
async function swipe(page, loc, dx) {
  const b = await loc.boundingBox(), x = b.x + b.width / 2, y = b.y + b.height / 2;
  const cdp = await page.context().newCDPSession(page);
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x, y }] });
  for (let i = 1; i <= 10; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: x + dx * i / 10, y }] }); await page.waitForTimeout(16); }
  await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  await page.waitForTimeout(250);
}

test('Swipe right sends a task to Someday / Backlog (1.21); swipe left opens When / Move and sets Tomorrow', async ({ page }) => {
  test.skip(test.info().project.name !== 'iphone-chromium', 'real touch events');
  const errors = await open(page);
  await seed(page);
  await page.evaluate(() => { location.hash = '#/inbox'; });
  await swipe(page, page.locator('#screen .task', { hasText: 'Swipe me' }), 160);
  await expect.poll(async () => (await stored(page)).tasks.find((t) => t.id === 's1').list).toBe('someday');
  await swipe(page, page.locator('#screen .task', { hasText: 'Swipe left' }), -160);
  await expect(page.locator('#sheet .when-sheet')).toBeVisible();
  await page.locator('#sheet [data-act=whenSet][data-v=tomorrow]').click();
  const tm = await ymd(page, 1);
  await expect.poll(async () => (await stored(page)).tasks.find((t) => t.id === 's2').date).toBe(tm);
  expect(errors).toEqual([]);
});

test('Right-click a task opens When / Move; Move to Someday', async ({ page }) => {
  test.skip(test.info().project.name !== 'desktop-chromium', 'mouse');
  const errors = await open(page);
  await seed(page);
  await page.evaluate(() => { location.hash = '#/inbox'; });
  await page.locator('#screen .task-body', { hasText: 'Swipe left' }).click({ button: 'right' });
  await page.locator('#sheet [data-act=whenList][data-v=someday]').click();
  await expect.poll(async () => (await stored(page)).tasks.find((t) => t.id === 's2').list).toBe('someday');
  expect(errors).toEqual([]);
});

test('Smart one-line add: chips and words set the date, time and ASAP; Now chip files it in Now', async ({ page }) => {
  const errors = await open(page);
  const inp = page.locator('.home-qa .qa-in');
  await inp.click();
  await expect(page.locator('.home-qa .qa-chips')).toBeVisible();
  await inp.fill('Call bank 10:30');
  await page.locator('.home-qa [data-qa-chip=tomorrow]').click();
  await page.locator('.home-qa [data-qa-chip="!"]').click();
  await expect(page.locator('.home-qa .qa-hint')).toContainText('10:30');
  await page.locator('.home-qa .qa-add').click();
  const tm = await ymd(page, 1);
  let t = (await stored(page)).tasks.find((x) => x.title === 'Call bank');
  expect(t).toBeTruthy(); expect(t.date).toBe(tm); expect(t.time).toBe('10:30'); expect(t.priority).toBe('urgent');
  await page.locator('.home-qa .qa-in').click();
  await page.locator('.home-qa .qa-in').fill('Write report');
  await page.locator('.home-qa [data-qa-chip=_now]').click();
  await page.locator('.home-qa .qa-add').click();
  t = (await stored(page)).tasks.find((x) => x.title === 'Write report');
  expect(t.list).toBe('l_now');
  await expect(page.locator('.now-title')).toContainText('Write report');
  expect(errors).toEqual([]);
});

test('Past due: move all to Today in one tap, with Undo', async ({ page }) => {
  const errors = await open(page);
  await seed(page);
  await page.locator('[data-hb=overdue] [data-act=overdueAll][data-v=today]').click();
  const td = await ymd(page, 0);
  await expect.poll(async () => (await stored(page)).tasks.filter((t) => t.id.startsWith('od') && t.date === td).length).toBe(3);
  await expect(page.locator('[data-hb=overdue] .task')).toHaveCount(0);
  await page.locator('#toastBtn').click();
  await expect.poll(async () => (await stored(page)).tasks.filter((t) => t.id.startsWith('od') && t.date === td).length).toBe(0);
  expect(errors).toEqual([]);
});
