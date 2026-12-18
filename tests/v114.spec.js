// @ts-check
/* Focus 1.14: Tomorrow / This week / This month, Ideas, life areas in the menu, every section as a Home shortcut,
   calendar drag and add, Kanban by anything, one bar for search and the assistant, EUR→RUB and a converter, Inbox order. */
const { test, expect } = require('@playwright/test');
test.use({ viewport: { width: 390, height: 2400 } });

async function press(page, locator) { if (test.info().project.use.hasTouch) await locator.tap(); else await locator.click(); }
async function open(page, hash = '') {
  const errors = [], harness = /access control checks|Load failed|Failed to fetch/i;
  page.on('pageerror', (e) => { if (!harness.test(e.message)) errors.push(e.message); });
  await page.route(/coingecko/, (r) => r.fulfill({ json: { bitcoin: { usd: 97120 }, tether: { usd: 1, rub: 95.4, idr: 16350, eur: 0.92, aud: 1.53 } } }));
  await page.route(/open-meteo/, (r) => r.fulfill({ json: {} }));
  await page.goto('index.html?demo=1' + hash);
  await page.waitForSelector('html[data-ready="1"]');
  return errors;
}
const h1 = (page) => page.locator('#screen h1').first();
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.data.v1')));
const ymdIn = (page, n) => page.evaluate((k) => { const d = new Date(); d.setDate(d.getDate() + k); return d.getFullYear() + '-' + String(d.getMonth() + 1).padStart(2, '0') + '-' + String(d.getDate()).padStart(2, '0'); }, n);
async function go(page, route) { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await expect(page.locator('#screen')).toHaveAttribute('data-route', route); }
async function drag(page, from, to, where = 'middle') {
  await from.scrollIntoViewIfNeeded();
  const a = await from.boundingBox(), b = await to.boundingBox();
  const sx = a.x + a.width / 2, sy = a.y + a.height / 2, tx = b.x + b.width / 2, ty = where === 'bottom' ? b.y + b.height - 10 : b.y + b.height / 2, steps = 14, BOTTOM = where === 'bottom';
  if (test.info().project.name === 'iphone-chromium') {
    const cdp = await page.context().newCDPSession(page);
    await cdp.send('Input.dispatchTouchEvent', { type: 'touchStart', touchPoints: [{ x: sx, y: sy }] });
    for (let i = 1; i <= steps; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: sx + (tx - sx) * i / steps, y: sy + (ty - sy) * i / steps }] }); await page.waitForTimeout(16); }
    const c = await to.boundingBox(), cx = c.x + c.width / 2, cy = BOTTOM ? c.y + c.height - 10 : c.y + c.height / 2;
    for (let i = 1; i <= 4; i++) { await cdp.send('Input.dispatchTouchEvent', { type: 'touchMove', touchPoints: [{ x: tx + (cx - tx) * i / 4, y: ty + (cy - ty) * i / 4 }] }); await page.waitForTimeout(30); }
    await page.waitForTimeout(120); await cdp.send('Input.dispatchTouchEvent', { type: 'touchEnd', touchPoints: [] });
  } else {
    await page.mouse.move(sx, sy); await page.mouse.down();
    for (let i = 1; i <= steps; i++) { await page.mouse.move(sx + (tx - sx) * i / steps, sy + (ty - sy) * i / steps); await page.waitForTimeout(16); }
    const c = await to.boundingBox(), cx = c.x + c.width / 2, cy = BOTTOM ? c.y + c.height - 10 : c.y + c.height / 2;
    for (let i = 1; i <= 4; i++) { await page.mouse.move(tx + (cx - tx) * i / 4, ty + (cy - ty) * i / 4); await page.waitForTimeout(30); }
    await page.waitForTimeout(120); await page.mouse.up();
  }
  await page.waitForTimeout(200);
}

test('Tomorrow, This week, This month: lists after Today; the form puts a task there; dragging on All tasks sets the date', async ({ page }) => {
  await open(page, '#/inbox');
  await press(page, page.locator('#screen .task-body', { hasText: 'Renew insurance documents' }));
  await page.locator('#sheet select[name=list]').selectOption('_tomorrow');
  await press(page, page.locator('#sheet button[type=submit]'));
  const tm = await ymdIn(page, 1);
  let t = (await stored(page)).tasks.find((x) => x.id === 't5');
  expect([t.list, t.date]).toEqual(['inbox', tm]);
  await go(page, 'tomorrow');
  await expect(h1(page)).toHaveText('Tomorrow');
  await expect(page.locator('#screen .task-title', { hasText: 'Renew insurance documents' })).toHaveCount(1);
  await go(page, 'alltasks');
  await expect(page.locator('#screen .section h2')).toContainText(['Inbox', 'Today', 'Tomorrow', 'This week', 'This month']);
  /* drag up from Anytime: lists above the finger don't move while it travels */
  await drag(page, page.locator('#screen .task', { hasText: 'Research new supplier options' }).locator('[data-drag]'), page.locator('[data-sort-list="all:tomorrow"]'), 'bottom');
  t = (await stored(page)).tasks.find((x) => x.id === 't7');
  expect(t.date).toBe(tm);
  await expect(page.locator('[data-sort-list="all:tomorrow"] .task-title', { hasText: 'Research new supplier options' })).toHaveCount(1);
  await press(page, page.locator('#menuBtn'));
  await expect(page.locator('#drawer .nav-link[data-go=tomorrow]')).toHaveCount(1);
  await expect(page.locator('#drawer .nav-link[data-go=week]')).toHaveCount(1);
  await expect(page.locator('#drawer .nav-link[data-go=month]')).toHaveCount(1);
});

test('Inbox: new tasks go to Inbox, at the bottom; “+ Task” on a section line adds at the end of that section; Ideas list exists', async ({ page }) => {
  await open(page, '#/inbox');
  await press(page, page.locator('#screen [data-act=newTask]').first());
  await page.locator('#sheet input[name=title]').fill('Last one');
  await press(page, page.locator('#sheet button[type=submit]'));
  /* 1.21: new tasks go on top */
  await expect(page.locator('#screen [data-sort-list=inbox] .task-title').first()).toHaveText('Last one');
  /* a section line, then a task added to it lands under it, before the next line */
  await press(page, page.locator('[data-act=newHeading]'));
  await page.locator('#sheet input[name=title]').fill('Calls');
  await press(page, page.locator('#sheet button[type=submit]'));
  await press(page, page.locator('.heading-row', { hasText: 'Calls' }).locator('[data-act=addToSection]'));
  await page.locator('#sheet input[name=title]').fill('Call Aldo');
  await press(page, page.locator('#sheet button[type=submit]'));
  const order = await page.locator('#screen [data-sort-list=inbox] > *').evaluateAll((xs) => xs.map((x) => (x.querySelector('.task-title, .heading-btn span') || {}).textContent));
  const ci = order.indexOf('Calls'), ai = order.indexOf('Call Aldo');
  expect(ai).toBeGreaterThan(ci);
  /* from Home, too: Inbox */
  await go(page, 'home');
  const d = await stored(page);
  expect(d.tasks.find((t) => t.title === 'Call Aldo').list).toBe('inbox');
  expect(d.lists.some((l) => l.id === 'l_ideas' && l.name === 'Ideas')).toBe(true);
});

test('Areas: in the menu and as a Home shortcut; an area page lists its tasks; every section has a shortcut', async ({ page }) => {
  await open(page);
  await expect(page.locator('.shortcut[data-go=lifeareas]')).toHaveCount(1);
  for (const r of ['inbox', 'calendar', 'kanban', 'notes', 'visited', 'shopping', 'settings', 'structure', 'about', 'tomorrow']) await expect(page.locator(`.shortcut[data-go=${r}]`)).toHaveCount(1);
  await press(page, page.locator('#menuBtn'));
  await expect(page.locator('#drawer .group-btn', { hasText: /^Areas/ })).toHaveCount(1);
  await expect(page.locator('#drawer .nav-link[data-go^=sphere_]')).toHaveCount(12);
  await page.keyboard.press('Escape');
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.tasks.find((t) => t.id === 't1').sphere = 'sp_business_income'; localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await page.goto('index.html#/lifeareas'); await page.waitForSelector('html[data-ready="1"]');
  await expect(h1(page)).toHaveText('Areas');
  await press(page, page.locator('.area-row', { hasText: 'Business & Income' }));
  await expect(h1(page)).toHaveText('Business & Income');
  await expect(page.locator('#screen .task-title')).toHaveText(['Review quarterly growth plan']);
  await page.locator('#screen .quick-add .qa-in').fill('New client pitch');
  await page.locator('#screen .quick-add .qa-in').press('Enter');
  const t = (await stored(page)).tasks.find((x) => x.title === 'New client pitch');
  expect([t.list, t.sphere]).toEqual(['inbox', 'sp_business_income']);
});

test('Kanban: group by list, area, location and delegated; moving a card changes that field', async ({ page }) => {
  await open(page, '#/kanban');
  await expect(page.locator('[data-act=kanbanBy]')).toHaveText(['Status', 'Priority', 'List', 'Type', 'Area', 'Project', 'Location', 'Delegated']);
  await press(page, page.locator('[data-act=kanbanBy][data-v=list]'));
  await expect(page.locator('.column h3').first()).toContainText('Inbox');
  await press(page, page.locator('[data-act=kanbanBy][data-v=sphere]'));
  await expect(page.locator('.column h3').first()).toContainText('Health & Wellness');
  await press(page, page.locator('[data-act=kanbanBy][data-v=delegated]'));
  await expect(page.locator('[data-sort-list=Assistant] .kcard', { hasText: 'Draft launch announcement' })).toHaveCount(1);
  await press(page, page.locator('[data-act=kanbanBy][data-v=location]'));
  await expect(page.locator('.column h3').last()).toContainText('Anywhere');
});

test('Calendar: drag a task to another day (week), to a day cell (month) and to an hour (day); add a task on a day', async ({ page }) => {
  await open(page, '#/calendar');
  const td = await ymdIn(page, 0);
  await press(page, page.locator('.seg [data-act=calView][data-v=week]'));
  const other = await page.locator('.week-day[data-cal-drop]').evaluateAll((xs, t) => xs.map((x) => x.dataset.calDrop).filter((d) => d !== t)[0], td);
  await drag(page, page.locator('.week-day .task', { hasText: 'Approve renovation budget' }).locator('[data-cal-drag]'), page.locator(`.week-day[data-cal-drop="${other}"]`));
  expect((await stored(page)).tasks.find((t) => t.title === 'Approve renovation budget').date).toBe(other);
  await expect(page.locator('#toast')).toContainText('Moved to');
  await press(page, page.locator('#toastBtn'));
  expect((await stored(page)).tasks.find((t) => t.title === 'Approve renovation budget').date).toBe(td);
  /* add on a day from the week view */
  await press(page, page.locator(`.week-day[data-cal-drop="${other}"] .wd-head [data-act=newTask]`));
  await page.locator('#sheet input[name=title]').fill('Dentist');
  await press(page, page.locator('#sheet button[type=submit]'));
  const dentist = (await stored(page)).tasks.find((t) => t.title === 'Dentist');
  expect([dentist.date, dentist.list]).toEqual([other, 'inbox']);
  /* month: from the day's list onto a cell */
  await press(page, page.locator('.seg [data-act=calView][data-v=month]'));
  await press(page, page.locator('.day-cell.today'));
  await drag(page, page.locator('#screen .task', { hasText: 'Approve renovation budget' }).locator('[data-cal-drag]'), page.locator(`.day-cell[data-cal-drop="${other}"]`));
  expect((await stored(page)).tasks.find((t) => t.title === 'Approve renovation budget').date).toBe(other);
  /* day: into an hour (a tap on the very spot of a drop, right after it, is ignored on purpose) */
  await page.waitForTimeout(700);
  await press(page, page.locator(`.day-cell[data-cal-drop="${other}"]`));
  await press(page, page.locator('.seg [data-act=calView][data-v=day]'));
  await drag(page, page.locator('#screen .task', { hasText: 'Approve renovation budget' }).locator('[data-cal-drag]'), page.locator('.hour[data-cal-time="15:00"]'));
  const t = (await stored(page)).tasks.find((x) => x.title === 'Approve renovation budget');
  expect([t.date, t.time]).toEqual([other, '15:00']);
});

test('Home: one bar for search and the assistant; Today shows date and time; EUR→RUB; converter', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('.hblock[data-hb=ai] .omni')).toHaveCount(1);
  await expect(page.locator('.home-search')).toHaveCount(0);
  await expect(page.locator('#fcNow')).toHaveText(/\w{3}, .+ · \d\d:\d\d/);
  await expect(page.locator('#wEurRub')).toHaveText('103.70');
  await press(page, page.locator('button.widget', { hasText: 'Converter' }));
  await page.locator('#sheet input[name=amount]').fill('100');
  await page.locator('#sheet select[name=from]').selectOption('USD');
  await page.locator('#sheet select[name=to]').selectOption('RUB');
  await expect(page.locator('#convOut')).toHaveText('9,540 RUB');
  await press(page, page.locator('[data-act=convSwap]'));
  await expect(page.locator('#convOut')).toHaveText('1.05 USD');
  await press(page, page.locator('#sheet [data-act=closeSheet]'));
  await expect(page.locator('#sheet form[data-form=converter]')).toHaveCount(0);
  await page.locator('#omniIn').fill('roof');
  await expect(page.locator('#omniResults .s-hit').first()).toContainText(/roof/i);
  await page.locator('#omniIn').fill('Позвонить в банк завтра в 10:00');
  await page.locator('#omniIn').press('Enter');
  await expect(page.locator('#aiText')).toHaveValue('Позвонить в банк завтра в 10:00');
  await expect(page.locator('.ai-item')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('A new task keeps everything chosen in the form: tags, area, location, links', async ({ page }) => {
  await open(page, '#/inbox');
  await press(page, page.locator('#screen [data-act=newTask]').first());
  const F = page.locator('#sheet form[data-form=task]');
  await F.locator('input[name=title]').fill('Visa run');
  await press(page, F.locator('.tag-chip', { hasText: 'Bali' }));
  await F.locator('select[name=sphere]').selectOption({ label: 'Freedom & Joy' });
  await F.locator('select[name=location]').selectOption({ label: 'Bali' });
  await F.locator('[data-link-in]').fill('imigrasi.go.id');
  await press(page, page.locator('#sheet button[type=submit]'));
  const t = (await stored(page)).tasks.find((x) => x.title === 'Visa run');
  expect([t.list, t.tags, t.sphere, t.location, t.links]).toEqual(['inbox', ['bali'], 'sp_freedom_joy', 'lo_bali', ['https://imigrasi.go.id']]);
});

test('A trip page shows the trip name in the top bar and the tab title', async ({ page }) => {
  await open(page);
  await page.evaluate(() => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.trips.push({ id: 'tr_x', title: 'Japan in spring', destination: 'Tokyo', start: '', end: '', status: 'Idea', budget: '', currency: 'USD', notes: '', checklist: [] }); localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await page.goto('index.html#/travel'); await page.waitForSelector('html[data-ready="1"]');
  await press(page, page.locator('.item-card', { hasText: 'Japan in spring' }));
  await expect(h1(page)).toHaveText('Japan in spring');
  await expect(page.locator('#miniTitle')).toHaveText('Japan in spring');
  await expect(page).toHaveTitle('Japan in spring · Focus');
});
