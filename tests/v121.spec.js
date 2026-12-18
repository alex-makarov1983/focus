// @ts-check
/* Focus 1.21: task form and swipes, more lists per task, priorities and statuses, Upcoming group, Home edit mode, stats, time left, important days. */
const { test, expect } = require('@playwright/test');

async function open(page, hash = '', before) {
  const errors = [], harness = /access control checks|Load failed|Failed to fetch/i;
  page.on('pageerror', (e) => { if (!harness.test(e.message)) errors.push(e.message); });
  page.on('dialog', (d) => d.accept());
  await page.route(/coingecko|open-meteo/, (r) => r.fulfill({ json: {} }));
  await page.goto('index.html?demo=1' + hash);
  await page.waitForSelector('html[data-ready="1"]');
  if (before) { await page.evaluate(before); await page.reload(); await page.waitForSelector('html[data-ready="1"]'); }
  return errors;
}
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.data.v1')));
async function go(page, route) { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await expect(page.locator('#screen')).toHaveAttribute('data-route', route); }
async function openTask(page, title) { await page.locator('#screen .task-body', { hasText: title }).first().click(); await expect(page.locator('#sheet form[data-form=task]')).toBeVisible(); }

test('Data: priorities Now…Low, statuses in order, Online tag, Someday / Backlog, Купить, new date lists', async ({ page }) => {
  const errors = await open(page);
  const d = await stored(page);
  const pr = d.priorities.slice().sort((a, b) => a.order - b.order).map((p) => p.name);
  expect(pr.slice(0, 5)).toEqual(['Now', 'ASAP', 'High', 'Medium', 'Low']);
  const st = d.statuses.slice().sort((a, b) => a.order - b.order).map((s) => s.name);
  expect(st).toEqual(['Not started', 'In progress', 'Followup', 'Done', 'Paused', 'Archived']);
  expect(d.tags.map((g) => g.name)).toEqual(expect.arrayContaining(['Moscow', 'Bali', 'USA', 'Online']));
  expect(d.lists.find((l) => l.id === 'someday').name).toBe('Someday / Backlog');
  expect(d.lists.some((l) => l.name === 'Купить')).toBe(true);
  expect(d.lists.map((l) => l.id)).toEqual(expect.arrayContaining(['nextmonth', 'year', 'nextyear']));
  expect(errors).toEqual([]);
});

test('Task form: details under the description, links one by one, every N days, also in lists, Move to backlog, Archive', async ({ page }) => {
  const errors = await open(page, '#/inbox');
  await openTask(page, 'Pick a CRM');
  const order = await page.locator('#sheet form[data-form=task] > *').evaluateAll((els) => els.map((e) => (e.querySelector(':scope > span, label > span') || {}).textContent || e.className).map((s) => s.trim()));
  const at = order.indexOf('Description');
  expect(order.slice(at + 1, at + 6)).toEqual(['Subtasks', 'Links', 'AI research link', 'Notes', 'Photos']);
  /* 1.22: details sit together in one block */
  await expect(page.locator('#sheet .tf-group > label > span:first-child')).toHaveText(['List', 'Priority', 'Location', 'Type', 'Project', 'Area', 'Status', 'Repeat', 'Delegated to']);
  await page.locator('#sheet [data-link-in]').fill('example.com/a');
  await page.locator('#sheet [data-link-in]').press('Enter');
  await page.locator('#sheet [data-link-in]').fill('https://example.org/b');
  await page.locator('#sheet [data-act=addLink]').click();
  await expect(page.locator('#sheet .lk-row')).toHaveCount(2);
  await page.locator('#sheet .lk-row').first().locator('.lk-x').click();
  await expect(page.locator('#sheet .lk-row')).toHaveText(['example.org/b×']);
  await expect(page.locator('#sheet [data-act=aiStart]')).toHaveText(['Claude ↗', 'ChatGPT ↗', 'Gemini ↗', 'Grok ↗']);
  await page.locator('#sheet select[name=repeat]').selectOption('days');
  await page.locator('#sheet [name=repeatDays]').fill('10');
  await page.locator('#sheet .also-chip', { hasText: 'Ideas' }).click();
  await page.locator('#sheet .actions [data-act=formBacklog]').click();
  await expect(page.locator('#sheet form[data-form=task]')).toHaveCount(0);
  let d = await stored(page), t = d.tasks.find((x) => x.title.startsWith('Pick a CRM'));
  expect(t.links).toEqual(['https://example.org/b']);
  expect(t.repeat).toBe('days:10');
  expect(t.list).toBe('someday');
  expect(t.alsoLists).toEqual(['l_ideas']);
  /* it shows in both lists */
  await go(page, 'l_ideas');
  await expect(page.locator('#screen .task-title', { hasText: 'Pick a CRM' })).toHaveCount(1);
  await go(page, 'someday');
  await openTask(page, 'Pick a CRM');
  await expect(page.locator('#sheet select[name=repeat]')).toHaveValue('days:10');
  await expect(page.locator('#sheet .actions.task-acts button')).toHaveText(['Save', 'Done', 'Move to backlog', 'Archive', 'Duplicate', 'Delete']);
  await page.locator('#sheet .actions [data-act=formArchive]').click();
  d = await stored(page); t = d.tasks.find((x) => x.title.startsWith('Pick a CRM'));
  expect(t.status).toBe('archived');
  expect(errors).toEqual([]);
});

test('New Inbox tasks go on top; a place tag sets the location', async ({ page }) => {
  const errors = await open(page, '#/inbox');
  await page.evaluate(() => { location.hash = '#/home'; });
  await page.locator('[data-hb=quickadd] input').first().fill('Newest thing');
  await page.locator('[data-hb=quickadd] input').first().press('Enter');
  await go(page, 'inbox');
  await expect(page.locator('#screen .task-title').first()).toHaveText('Newest thing');
  await openTask(page, 'Newest thing');
  await page.locator('#sheet .tag-field button, #sheet .tag-field label', { hasText: 'Moscow' }).first().click();
  await page.locator('#sheet button[type=submit]').first().click();
  const d = await stored(page), t = d.tasks.find((x) => x.title === 'Newest thing');
  expect(t.tags).toContain('moscow');
  expect(d.locations.find((l) => l.id === t.location).name).toBe('Russia');
  expect(errors).toEqual([]);
});

test('Swipe: left opens a sheet with list, priority, project, location, archive, delete; right sends to Someday / Backlog', async ({ page }) => {
  const errors = await open(page, '#/inbox');
  await page.locator('#screen .task', { hasText: 'Pick a CRM' }).click({ button: 'right' });
  const sheet = page.locator('#sheet .when-sheet');
  await expect(sheet).toBeVisible();
  await sheet.locator('[data-act=swPrio]', { hasText: 'Now' }).click();
  let d = await stored(page), t = d.tasks.find((x) => x.title.startsWith('Pick a CRM'));
  expect(d.priorities.find((p) => p.id === t.priority).name).toBe('Now');
  await page.locator('#screen .task', { hasText: 'Pick a CRM' }).click({ button: 'right' });
  await sheet.locator('[data-act=swPlace]', { hasText: 'Bali' }).click();
  d = await stored(page); t = d.tasks.find((x) => x.id === t.id);
  expect(t.tags).toContain('bali');
  expect(d.locations.find((l) => l.id === t.location).name).toBe('Bali');
  await page.locator('#screen .task', { hasText: 'Pick a CRM' }).click({ button: 'right' });
  await expect(sheet.locator('.sw-acts button')).toHaveText(['Open', 'Done', 'Archive', 'Delete']);
  await page.keyboard.press('Escape');
  /* a swipe to the right */
  const row = page.locator('#screen .task', { hasText: 'Renew insurance' });
  await row.evaluate((el) => {
    const r = el.getBoundingClientRect(), y = r.top + r.height / 2, x0 = r.left + 60;
    const ev = (type, x) => el.dispatchEvent(new PointerEvent(type, { bubbles: true, cancelable: true, pointerId: 7, pointerType: 'touch', clientX: x, clientY: y, isPrimary: true }));
    ev('pointerdown', x0); ev('pointermove', x0 + 20); ev('pointermove', x0 + 60); ev('pointermove', x0 + 120); ev('pointerup', x0 + 120);
  });
  await expect(page.locator('.toast', { hasText: 'Someday / Backlog' })).toBeVisible();
  d = await stored(page);
  expect(d.tasks.find((x) => x.title.startsWith('Renew insurance')).list).toBe('someday');
  expect(errors).toEqual([]);
});

test('Menu: Upcoming holds the date lists; lists show their counts', async ({ page }) => {
  const errors = await open(page);
  await page.locator('#menuBtn').click();
  const kids = page.locator('#drawerNav .nav-kids .nav-link');
  await expect(kids).toHaveCount(6);
  expect(await kids.evaluateAll((els) => els.map((a) => a.dataset.go))).toEqual(['tomorrow', 'week', 'month', 'nextmonth', 'year', 'nextyear']);
  await expect(page.locator('#drawerNav .nav-kids')).toBeHidden();
  await page.locator('#drawerNav .nav-tog[data-g=Upcoming]').click();
  await expect(page.locator('#drawerNav .nav-kids')).toBeVisible();
  await expect(page.locator('#drawerNav .nav-link[data-go=someday] .badge')).toHaveText('1');
  await expect(page.locator('#drawerNav .nav-link[data-go=someday] .nl')).toHaveText('Someday / Backlog');
  await expect(page.locator('#drawerNav > .nav-link[data-go=l_buy]')).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Home: Edit shows the move handles; All comes first in Lists; shortcuts in groups; stats and time left', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('.hblocks .hb-top > .grip').first()).toBeHidden();
  await page.locator('[data-act=homeEdit]').click();
  await expect(page.locator('.hblocks.editing')).toHaveCount(1);
  await expect(page.locator('.hblocks .hb-top > .grip').first()).toBeVisible();
  await page.locator('[data-act=homeEdit]').click();
  await expect(page.locator('[data-hb=tiles] .tile').first()).toHaveAttribute('data-tile', 'all');
  await expect(page.locator('[data-hb=shortcuts] .sc-h').first()).toHaveText('Tasks');
  await expect(page.locator('[data-hb=quickadd] .now-card')).toHaveCount(1);
  const stats = page.locator('[data-hb=stats] .stat-tile span');
  await expect(stats).toContainText(['Open', 'Closed today', 'This week', 'Last week', 'This month', 'Last month', /^Q1/, /^Q2/, /^Q3/, /^Q4/]);
  await expect(page.locator('[data-hb=timeleft] .tl-row b')).toContainText(['Day', 'End of week', /./, /^Q\d/]);
  expect(errors).toEqual([]);
});

test('Time left with a birth date: birthday, 50 and 100 years', async ({ page }) => {
  const errors = await open(page, '', () => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.settings.birthDate = '1983-05-20'; localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  const rows = page.locator('[data-hb=timeleft] .tl-row b');
  await expect(rows.filter({ hasText: /^Birthday · turning \d+$/ })).toHaveCount(1);
  await expect(rows.filter({ hasText: /^50 years$/ })).toHaveCount(1);
  await expect(rows.filter({ hasText: /^100 years$/ })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Calendar: important days repeat every year and count down', async ({ page }) => {
  const errors = await open(page, '#/calendar');
  await page.locator('[data-act=newImportant]').click();
  const day = await page.evaluate(() => { const d = new Date(); d.setDate(d.getDate() + 5); d.setFullYear(1990); return d.toISOString().slice(0, 10); });
  await page.locator('#sheet input[name=name]').fill('Anna’s birthday');
  await page.locator('#sheet input[name=date]').fill(day);
  await page.locator('#sheet select[name=icon]').selectOption('🎂');
  await page.locator('#sheet button[type=submit]').click();
  const row = page.locator('.imp-row', { hasText: 'Anna’s birthday' });
  await expect(row.locator('.imp-when')).toHaveText('in 5 days');
  await expect(row).toContainText(/\d+ years/);
  const d = await stored(page);
  expect(d.importantDays[0]).toMatchObject({ name: 'Anna’s birthday', date: day, yearly: true, icon: '🎂' });
  expect(errors).toEqual([]);
});

test('Simple mode (1.21.1): the short menu in Alex’s order; Settings links to every settings page', async ({ page }) => {
  const errors = await open(page, '', () => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    d.settings.simple = true; d.lists.push({ id: 'l_wish', name: 'Wishlist', builtin: false, order: 50 });
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  });
  await page.locator('#menuBtn').click();
  await expect(page.locator('#drawerNav .nav-link .nl')).toHaveText(['Home', 'Inbox', 'ASAP', 'Купить', 'Ideas', 'Wishlist', 'All tasks', 'Deadlines', 'Repeating', 'Projects', 'Notes', 'Safe', 'Copy-paste', 'Settings']);
  await expect(page.locator('#drawerNav [data-act=toggleSimple]')).toHaveCount(1);
  await page.locator('#drawerNav .nav-link[data-go=settings]').click();
  for (const r of ['account', 'structure', 'backups', 'trash', 'features', 'about']) await expect(page.locator(`#screen .st-link[data-go=${r}]`)).toHaveCount(1);
  await page.locator('#screen .st-link[data-go=backups]').click();
  await page.locator('#menuBtn').click();
  await expect(page.locator('#drawerNav .nav-link[data-go=settings]')).toHaveAttribute('aria-current', 'page');
  expect(errors).toEqual([]);
});

test('Currencies (1.21.2): one row that scrolls sideways', async ({ page }) => {
  const errors = await open(page);
  const box = page.locator('[data-hb=rates] .widgets.w-rates');
  const tops = await box.locator('.widget').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size);
  expect(tops).toBe(1);
  expect(await box.evaluate((el) => el.scrollWidth > el.clientWidth)).toBe(true);
  expect(errors).toEqual([]);
});

test('1.22: Whole life by months and days; Focus in the menu opens Home; Lists on Home in one row', async ({ page }) => {
  const errors = await open(page, '#/life', () => { const d = JSON.parse(localStorage.getItem('focus.data.v1')); d.settings.birthDate = '1983-05-20'; localStorage.setItem('focus.data.v1', JSON.stringify(d)); });
  await expect(page.locator('svg.life-grid')).toHaveAttribute('aria-label', /weeks/);
  await page.locator('[data-act=lifeView][data-v=months]').click();
  await expect(page.locator('svg.life-grid.life-months')).toHaveAttribute('data-total', '960');
  await expect(page.locator('.life-stats .l').first()).toHaveText('Months lived');
  await page.locator('[data-act=lifeView][data-v=days]').click();
  const lived = +(await page.locator('svg.life-grid.life-days').getAttribute('data-lived'));
  expect(lived).toBeGreaterThan(15000);
  await expect(page.locator('#youAreHere')).toHaveCount(1);
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('[data-act=lifeView][data-v=days]')).toHaveAttribute('aria-pressed', 'true');
  await page.locator('#menuBtn').click();
  await page.locator('.drawer-head .brand').click();
  await expect(page.locator('#screen')).toHaveAttribute('data-route', 'home');
  const tops = await page.locator('[data-hb=tiles] .list-tiles .tile').evaluateAll((els) => new Set(els.map((e) => Math.round(e.getBoundingClientRect().top))).size);
  expect(tops).toBe(1);
  expect(errors).toEqual([]);
});
