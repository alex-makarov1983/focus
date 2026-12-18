// @ts-check
// Focus 1.23: “Show all” on Home's Add to Inbox; shared lists between two accounts (against a fake Supabase).
const { test, expect } = require('@playwright/test');
const BASE = 'https://supabase.test';

test('home: Add to Inbox has Show all, which opens the Inbox', async ({ page }) => {
  await page.goto('index.html#/home'); await page.waitForSelector('html[data-ready="1"]');
  const link = page.locator('[data-hb=quickadd] .link-btn[data-go=inbox]');
  await expect(link).toHaveText('Show all');
  await link.click();
  await expect(page).toHaveURL(/#\/inbox/);
});

function fake() {
  const users = {}, tokens = {}, lists = [], members = [], items = {}, invites = [];
  let n = 0;
  const issue = (u) => { const t = 'tok' + (++n); tokens[t] = u; return { access_token: t, refresh_token: 'r' + t, expires_in: 3600, user: { id: u.id, email: u.email } }; };
  const canUse = (u, id) => lists.some((l) => l.id === id && (l.owner_id === u.id || members.some((m) => m.list_id === id && m.email === u.email)));
  return {
    users, lists, members, items, invites,
    async install(context) {
      await context.route(/coingecko|open-meteo|euwrwoxfgeylgyarrzea/, (r) => r.abort());
      await context.route(BASE + '/**', async (route) => {
        const req = route.request(), url = new URL(req.url()), p = url.pathname, m = req.method(), q = url.searchParams;
        const cors = { 'Access-Control-Allow-Origin': '*', 'Access-Control-Allow-Headers': '*', 'Access-Control-Allow-Methods': 'GET,POST,PUT,PATCH,DELETE,OPTIONS' };
        const json = (status, body) => route.fulfill({ status, headers: cors, contentType: 'application/json', body: JSON.stringify(body) });
        if (m === 'OPTIONS') return route.fulfill({ status: 204, headers: cors, body: '' });
        if (p === '/auth/v1/signup') { const b = req.postDataJSON(); users[b.email] = { id: 'u' + Object.keys(users).length, email: b.email, pw: b.password }; return json(200, issue(users[b.email])); }
        if (p === '/auth/v1/token') { const b = req.postDataJSON(); const u = users[b.email]; return u && u.pw === b.password ? json(200, issue(u)) : json(400, { error_description: 'Invalid login credentials' }); }
        const u = tokens[(req.headers()['authorization'] || '').replace('Bearer ', '')];
        if (!u) return json(401, { message: 'JWT expired' });
        if (p === '/rest/v1/focus_state' || p === '/rest/v1/focus_vault_keys' || p === '/rest/v1/focus_backups') return json(200, []);
        if (p === '/rest/v1/rpc/focus_save') return json(200, [{ new_version: 1, conflict: false }]);
        if (p === '/rest/v1/shared_lists') {
          if (m === 'GET') return json(200, lists.filter((l) => canUse(u, l.id)).map((l) => ({ ...l, shared_list_members: members.filter((x) => x.list_id === l.id).map((x) => ({ email: x.email })) })));
          if (m === 'POST') { const l = { id: '00000000-0000-4000-8000-00000000000' + lists.length, name: req.postDataJSON().name, owner_id: u.id, created_at: new Date().toISOString() }; lists.push(l); return json(201, [l]); }
        }
        if (p === '/rest/v1/shared_items') {
          if (m === 'GET') { const ids = (q.get('list_id') || '').replace(/^in\.\(|\)$/g, '').split(','); return json(200, Object.values(items).filter((i) => ids.includes(i.list_id) && !i.deleted && canUse(u, i.list_id))); }
          if (m === 'POST') {
            const b = req.postDataJSON(); if (!canUse(u, b.list_id)) return json(403, { message: 'new row violates row-level security policy' });
            const old = items[b.id]; items[b.id] = { ...(old || { created_email: u.email }), ...b, updated_email: u.email, updated_at: new Date().toISOString() };
            return route.fulfill({ status: 201, headers: cors, body: '' });
          }
        }
        if (p === '/functions/v1/focus-share') {
          const b = req.postDataJSON(), l = lists.find((x) => x.id === b.list_id);
          if (!l || l.owner_id !== u.id) return json(403, { error: 'Only the owner of the list can invite' });
          if (!members.some((x) => x.list_id === l.id && x.email === b.email)) members.push({ list_id: l.id, email: b.email });
          invites.push(b.email); return json(200, { ok: true, invited: !users[b.email] });
        }
        return json(404, { message: 'not emulated: ' + m + ' ' + p });
      });
    }
  };
}
async function device(browser, sb, email) {
  const context = await browser.newContext({ ...test.info().project.use, serviceWorkers: 'block', bypassCSP: true });
  await context.addInitScript((b) => { window.FOCUS_CLOUD_URL = b; }, BASE);
  await sb.install(context);
  const page = await context.newPage();
  await page.goto('index.html#/account'); await page.waitForSelector('html[data-ready="1"]');
  await page.locator('[data-act=authTab][data-v=pw]').first().click();
  await page.locator('input[name=email]').fill(email);
  await page.locator('input[name=pw]').fill('long-password-1');
  await page.locator('[data-act=cloudSignUp]').click();
  await expect(page.locator('#cloudEmail')).toHaveText(email);
  return { context, page };
}

test('shared list: the owner invites by email, both add and tick the same tasks', async ({ browser }) => {
  const sb = fake();
  const A = await device(browser, sb, 'alex@example.com');
  await A.page.evaluate(() => { location.hash = '#/shared'; });
  await A.page.locator('[data-act=shNewList]').click();
  await A.page.locator('#sheet input[name=name]').fill('Family tasks list');
  await A.page.locator('#sheet button[type=submit]').click();
  await expect(A.page.locator('#screen h1')).toHaveText('Family tasks list');
  await A.page.locator('#shAddIn').fill('Buy a Christmas tree');
  await A.page.locator('form[data-form=shItem] button[type=submit]').click();
  await expect(A.page.locator('#screen .task-title', { hasText: 'Buy a Christmas tree' })).toHaveCount(1);
  await expect.poll(() => Object.values(sb.items).length).toBe(1);
  await A.page.locator('[data-act=shShare]').click();
  await A.page.locator('#sheet input[name=email]').fill('Vika@Example.com');
  await A.page.locator('#sheet button[type=submit]').click();
  await expect(A.page.locator('#shInvMsg')).toContainText('Invitation sent to vika@example.com');
  expect(sb.invites).toEqual(['vika@example.com']);

  const V = await device(browser, sb, 'vika@example.com');
  await V.page.evaluate(() => { location.hash = '#/shared'; });
  await expect(V.page.locator('#screen h1')).toHaveText('Family tasks list');
  await expect(V.page.locator('#screen .task-title', { hasText: 'Buy a Christmas tree' })).toHaveCount(1);
  await V.page.locator('#menuBtn').click();
  await expect(V.page.locator('#drawerNav .nav-link[data-go=shared]')).toContainText('Family tasks list');
  await V.page.locator('#drawer [data-act=closeMenu]').first().click();
  await V.page.locator('#shAddIn').fill('Pick up Diana at 5');
  await V.page.locator('form[data-form=shItem] button[type=submit]').click();
  await expect.poll(() => Object.values(sb.items).length).toBe(2);

  await A.page.locator('[data-act=closeSheet]').first().click().catch(() => {});
  await A.page.evaluate(() => window.dispatchEvent(new Event('online')));
  await expect(A.page.locator('#screen .task-title', { hasText: 'Pick up Diana at 5' })).toHaveCount(1);
  await expect(A.page.locator('#screen .task', { hasText: 'Pick up Diana at 5' })).toContainText('added by vika');
  await A.page.locator('#screen .task', { hasText: 'Pick up Diana at 5' }).locator('[data-act=shToggle]').click();
  await expect.poll(() => Object.values(sb.items).find((i) => i.title === 'Pick up Diana at 5').done).toBe(true);
  await A.context.close(); await V.context.close();
});

test('shared lists: signed out, the page explains how to start', async ({ page }) => {
  await page.goto('index.html#/shared'); await page.waitForSelector('html[data-ready="1"]');
  await expect(page.locator('#screen')).toContainText('Sign in first');
});
