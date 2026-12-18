// @ts-check
/* Focus 1.20: a new left menu, ASAP and Someday merges, Home modules, notes linked to tasks, data tools in Settings (Safe sync: see cloud.spec.js). */
const { test, expect } = require('@playwright/test');

async function open(page, hash = '', before) {
  const errors = [], harness = /access control checks|Load failed|Failed to fetch/i;
  page.on('pageerror', (e) => { if (!harness.test(e.message)) errors.push(e.message); });
  page.on('dialog', (d) => d.accept());
  await page.route(/coingecko|open-meteo/, (r) => r.fulfill({ json: {} }));
  await page.goto('index.html?demo=1' + hash);
  await page.waitForSelector('html[data-ready="1"]');
  if (before) {
    await page.evaluate(before);
    await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  }
  return errors;
}
const stored = (page) => page.evaluate(() => JSON.parse(localStorage.getItem('focus.data.v1')));
async function go(page, route) { await page.evaluate((r) => { location.hash = '#/' + r; }, route); await expect(page.locator('#screen')).toHaveAttribute('data-route', route); }

test('Menu: everyday sections in a fixed order, Projects grouped by type, the rest in groups', async ({ page }) => {
  const errors = await open(page, '', () => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    d.lists.push({ id: 'l_wish', name: 'Wishlist', builtin: false, order: 50 });
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  });
  await page.locator('#menuBtn').click();
  const top = await page.locator('#drawerNav > .nav-link, #drawerNav > .nav-split > .nav-link').evaluateAll((els) => els.map((a) => a.dataset.go));
  /* 1.21: the date lists sit inside Upcoming; Купить joins */
  expect(top).toEqual(['search', 'home', 'inbox', 'overdue', 'today', 'upcoming', 'urgent', 'anytime', 'someday', 'l_ideas', 'l_wish', 'shared', 'l_buy', 'logbook', 'archive', 'alltasks', 'calendar', 'kanban', 'notes', 'safe', 'snippets']);
  await expect(page.locator('#drawerNav > .nav-link[data-go=urgent] .nl')).toHaveText('ASAP');
  await expect(page.locator('#drawerNav > .nav-link[data-go=alltasks] .nl')).toHaveText('All');
  await expect(page.locator('#drawerNav > .nav-link[data-go=snippets] .nl')).toHaveText('Copy-paste');
  await expect(page.locator('#drawer .group-btn')).toHaveText(['Projects', 'Areas', 'Knowledge', 'Money', 'Life', 'App settings', 'More']);
  await expect(page.locator('#drawer .nav-type')).toHaveText([/Personal/, /Business/]);
  /* a type folds its projects; the choice is kept */
  await page.locator('#drawer .nav-type', { hasText: 'Business' }).click();
  await expect(page.locator('#drawer .nav-proj.child', { hasText: 'Website relaunch' })).toBeHidden();
  await page.reload(); await page.waitForSelector('html[data-ready="1"]');
  await page.locator('#menuBtn').click();
  await expect(page.locator('#drawer .nav-type', { hasText: 'Business' })).toHaveAttribute('aria-expanded', 'false');
  await page.locator('#drawer .nav-proj.child', { hasText: 'Home renovation' }).click();
  await expect(page.locator('#screen h1').first()).toHaveText('Home renovation');
  /* the footer has no data buttons; Settings has them */
  await expect(page.locator('.drawer-foot button')).toHaveCount(0);
  await go(page, 'settings');
  await expect(page.locator('#screen [data-act=exportData]')).toHaveText('Export data');
  await expect(page.locator('#screen [data-act=importData]')).toHaveText('Import data');
  await expect(page.locator('#screen [data-act=resetDemo]')).toHaveText('Erase all data');
  expect(errors).toEqual([]);
});

test('ASAP list joins Most important (renamed ASAP), Backlog joins Someday', async ({ page }) => {
  const errors = await open(page, '', () => {
    const d = JSON.parse(localStorage.getItem('focus.data.v1'));
    delete d.settings.layout.v120;
    d.lists.push({ id: 'l_asap', name: 'ASAP', builtin: false, order: 40 }, { id: 'l_backlog', name: 'Backlog', builtin: false, order: 41 });
    d.tasks.push({ ...d.tasks[0], id: 'ta1', title: 'Fix the gate', list: 'l_asap', priority: 'medium', date: '' }, { ...d.tasks[0], id: 'tb1', title: 'Learn Spanish', list: 'l_backlog', priority: 'low', date: '' });
    localStorage.setItem('focus.data.v1', JSON.stringify(d));
  });
  const d = await stored(page);
  expect(d.lists.map((l) => l.name)).not.toContain('Backlog');
  expect(d.lists.find((l) => l.id === 'urgent').name).toBe('ASAP');
  expect(d.lists.some((l) => l.id === 'l_asap')).toBe(false);
  const a = d.tasks.find((t) => t.id === 'ta1'), b = d.tasks.find((t) => t.id === 'tb1');
  expect([a.list, a.priority]).toEqual(['anytime', 'urgent']);
  expect(b.list).toBe('someday');
  await go(page, 'urgent');
  await expect(page.locator('#screen h1').first()).toHaveText('ASAP');
  await expect(page.locator('#screen .task-title', { hasText: 'Fix the gate' })).toHaveCount(1);
  await go(page, 'someday');
  await expect(page.locator('#screen .task-title', { hasText: 'Learn Spanish' })).toHaveCount(1);
  expect(errors).toEqual([]);
});

test('Home: weather & traffic, currencies, converter & calculator are separate modules; no index links', async ({ page }) => {
  const errors = await open(page);
  await expect(page.locator('[data-hb=widgets] .widget[data-act=enableGeo]')).toHaveCount(1);
  await expect(page.locator('[data-hb=widgets] .widget', { hasText: '→' })).toHaveCount(0);
  await expect(page.locator('[data-hb=rates] #wUsdt')).toHaveCount(1);
  await expect(page.locator('[data-hb=rates] #wEurRub')).toHaveCount(1);
  await expect(page.locator('[data-hb=tools] [data-act=openConverter]')).toHaveCount(1);
  await expect(page.locator('[data-hb=tools] [data-act=openCalc]')).toHaveCount(1);
  await expect(page.locator('a.widget[href*="google.com/finance"]')).toHaveCount(0);
  /* each can be folded on its own */
  await page.locator('[data-hb=rates] [data-act=homeFold]').click();
  await expect(page.locator('[data-hb=tools] [data-act=openCalc]')).toBeVisible();
  await go(page, 'structure');
  await expect(page.locator('[data-chg=widget][data-k=indices]')).toHaveCount(0);
  expect(errors).toEqual([]);
});

test('Notes link to tasks: from the task form and from the note', async ({ page }) => {
  const errors = await open(page);
  await go(page, 'inbox');
  await page.locator('#screen .task-body', { hasText: 'Pick a CRM' }).click();
  await page.locator('#sheet [data-link-note]').selectOption({ label: 'Growth priorities' });
  await expect(page.locator('#sheet .nl-chip', { hasText: 'Growth priorities' })).toHaveCount(1);
  await page.locator('#sheet [data-act=newLinkedNote]').click();
  await expect(page.locator('#sheet .nl-chip')).toHaveCount(2);
  await page.locator('#sheet button[type=submit]').click();
  let d = await stored(page);
  const t = d.tasks.find((x) => x.title.startsWith('Pick a CRM'));
  expect(t.noteIds.length).toBe(2);
  expect(t.noteIds[0]).toBe('n1');
  expect(d.notes.find((n) => n.id === t.noteIds[1]).title).toBe('Notes: ' + t.title);
  /* the note shows the task; open it, link another, unlink */
  await go(page, 'inbox');
  await page.locator('#screen .task-body', { hasText: 'Pick a CRM' }).click();
  await page.locator('#sheet .nl-open', { hasText: 'Growth priorities' }).click();
  await expect(page.locator('#screen')).toHaveAttribute('data-route', 'note');
  await expect(page.locator('.note-tasks .nt-title')).toHaveText([t.title]);
  const other = d.tasks.find((x) => !x.done && x.id !== t.id);
  await page.locator('.note-tasks [data-link-task]').selectOption(other.id);
  await expect(page.locator('.note-tasks .nt-title')).toHaveCount(2);
  await page.locator('.note-tasks .nt-row', { hasText: t.title }).locator('[data-act=unlinkTask]').click();
  await expect(page.locator('.note-tasks .nt-title')).toHaveText([other.title]);
  d = await stored(page);
  expect(d.tasks.find((x) => x.id === t.id).noteIds).toEqual([t.noteIds[1]]);
  expect(d.tasks.find((x) => x.id === other.id).noteIds).toEqual(['n1']);
  /* + New task from the note comes linked */
  await page.locator('.note-tasks [data-act=newTaskForNote]').click();
  await page.locator('#sheet input[name=title]').fill('Draft the plan');
  await expect(page.locator('#sheet .nl-chip', { hasText: 'Growth priorities' })).toHaveCount(1);
  await page.locator('#sheet button[type=submit]').click();
  await expect(page.locator('.note-tasks .nt-title', { hasText: 'Draft the plan' })).toHaveCount(1);
  expect(errors).toEqual([]);
});
