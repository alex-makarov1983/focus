// @ts-check
/* Focus 1.16: Home led by Now, Today, ASAP and Past due; Notes and Free text on Home; show/hide sections; simpler menu; Simple mode; units converter. */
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
async function seed(page) {
  await page.evaluate(() => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    const day = (k) => { const x = new Date(); x.setDate(x.getDate() + k); return x.getFullYear() + '-' + String(x.getMonth() + 1).padStart(2, '0') + '-' + String(x.getDate()).padStart(2, '0'); };
    const base = { notes: '', time: '', status: 'todo', area: '', project: '', repeat: '', subtasks: [], done: false, completedAt: '', createdAt: 1, photos: [], tags: [] };
    d.tasks = [];
    d.tasks.push({ ...base, id: 'n1', title: 'Doing now', list: 'l_now', date: '', priority: 'medium', order: 1 });
    d.tasks.push({ ...base, id: 'n2', title: 'Next in Now', list: 'l_now', date: '', priority: 'medium', order: 2 });
    for (let i = 1; i <= 7; i++) d.tasks.push({ ...base, id: 'o' + i, title: 'Late ' + i, list: 'inbox', date: day(-i), priority: 'medium', order: 10 + i });
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  });
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
}

test('Home order: Now first, then Add task, Past due (5 + Show all); no suggestion bubbles; Notes before Time left; Free text last', async ({ page }) => {
  const errors = await open(page);
  await seed(page);
  const keys = await page.locator('#screen .hblock').evaluateAll((els) => els.map((e) => e.dataset.hb));
  expect(keys.slice(0, 3)).toEqual(['now', 'quickadd', 'overdue']);
  expect(keys.indexOf('notes')).toBe(keys.indexOf('timeleft') - 1);
  expect(keys[keys.length - 1]).toBe('scratch');
  await expect(page.locator('.now-title')).toContainText('Doing now');
  await expect(page.locator('[data-hb=overdue] .task')).toHaveCount(5);
  await expect(page.locator('[data-hb=overdue] [data-go=overdue]').first()).toBeVisible();
  await expect(page.locator('#screen .ai-chips')).toHaveCount(0);
  await page.locator('.now-card .check').click();
  await expect(page.locator('.now-title')).toContainText('Next in Now');
  expect(errors).toEqual([]);
});

test('Free text on Home is kept, and turns into tasks', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#homeScratch').fill('Buy milk\nCall Anna');
  await expect.poll(async () => (await stored(page)).settings.scratch).toBe('Buy milk\nCall Anna');
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('#homeScratch')).toHaveValue('Buy milk\nCall Anna');
  await page.locator('[data-act=scratchTasks]').click();
  const d = await stored(page);
  expect(d.tasks.filter((t) => ['Buy milk', 'Call Anna'].includes(t.title) && t.list === 'inbox')).toHaveLength(2);
  await expect(page.locator('#homeScratch')).toHaveValue('');
  expect(errors).toEqual([]);
});

test('Home sections can be hidden and shown again', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('[data-hb=clocks]')).toHaveCount(1);
  await page.locator('[data-act=homeModules]').first().click();
  await page.locator('#sheet input[name=hb][value=clocks]').uncheck();
  await expect(page.locator('[data-hb=clocks]')).toHaveCount(0);
  await page.locator('#sheet input[name=hb][value=clocks]').check();
  await expect(page.locator('[data-hb=clocks]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Menu shows the everyday sections, the rest under All sections; Simple mode trims Home and the task form', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#menuBtn').click();
  await expect(page.locator('#drawerNav > .nav-link[data-go=today]')).toBeVisible();
  await expect(page.locator('#drawerNav .menu-more')).toBeHidden();
  await page.locator('#drawerNav [data-act=menuMore]').click();
  await expect(page.locator('#drawerNav .menu-more .nav-link[data-go=kanban]')).toBeVisible();
  await page.keyboard.press('Escape');
  await page.evaluate(() => { location.hash = '#/settings'; });
  await page.locator('[data-chg=simpleUi]').check();
  await page.evaluate(() => { location.hash = '#/home'; });
  await expect(page.locator('[data-hb=clocks]')).toHaveCount(0);
  await expect(page.locator('[data-hb=now]')).toHaveCount(1);
  await page.locator('.home-qa .qa-more').click();
  await expect(page.locator('#sheet details.more-fields')).toHaveCount(1);
  await expect(page.locator('#sheet input[name=title]')).toBeVisible();
  expect(errors).toEqual([]);
});

test('Converter: metric and imperial units', async ({ page }) => {
  const errors = await open(page);
  await page.evaluate(() => { document.querySelector('[data-act=openConverter]').click(); });
  await page.locator('#sheet [data-act=openUnits]').click();
  await page.locator('#sheet input[name=amount]').fill('10');
  await expect(page.locator('#unitOut')).toContainText('6.214 miles');
  await page.locator('#sheet [data-act=unitCat][data-v=temp]').click();
  await page.locator('#sheet input[name=amount]').fill('100');
  await expect(page.locator('#unitOut')).toContainText('212');
  expect(errors).toEqual([]);
});
