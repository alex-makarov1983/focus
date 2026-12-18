  /* ================= v1.23: Home “Add to Inbox” shows all of Inbox; shared lists ================= */
  APP_VERSION = '1.23.0';

  /* ---------- Home: “Show all” next to Add to Inbox opens the Inbox ---------- */
  var _home123 = screens.home;
  screens.home = function () {
    var h = _home123.apply(this, arguments);
    var tpl = document.createElement('template'); tpl.innerHTML = h;
    var hd = tpl.content.querySelector('[data-hb=quickadd] .section');
    if (hd && !hd.querySelector('[data-go=inbox]')) {
      hd.insertAdjacentHTML('beforeend', '<button class="link-btn" data-go="inbox">Show all</button>');
    }
    var box = document.createElement('div'); box.appendChild(tpl.content.cloneNode(true));
    return box.innerHTML;
  };

  /* ---------- Shared lists: one list, several Focus accounts (e.g. Family tasks list) ----------
     Lists, members and items live in their own cloud tables (shared_lists, shared_list_members, shared_items),
     not in db: every member reads and writes the same rows. Changes made offline wait in a queue and are sent
     when the connection is back. The owner invites people by email through the focus-share function. */
  ROUTES.shared = { title: 'Shared lists', icon: 'family' };
  ICON.family = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="8.5" cy="8" r="3"/><circle cx="16.5" cy="9" r="2.5"/><path d="M3 19.5c0-3 2.5-5.5 5.5-5.5s5.5 2.5 5.5 5.5"/><path d="M14.5 14.3c.6-.2 1.3-.3 2-.3 2.5 0 4.5 2 4.5 4.5"/></svg>';
  DRAWER_GROUPS[0][1].push('shared');
  if (MENU_TOP.indexOf('shared') < 0) MENU_TOP.splice(MENU_TOP.indexOf('@Wishlist') + 1, 0, 'shared');
  var SH_KEY = 'focus.shared.v1';
  var SH = Object.assign({ lists: [], items: {}, queue: [], at: 0 }, readCache(SH_KEY) || {});
  SH.state = ''; SH.loading = null;
  ui.sharedId = '';
  function shSave() { writeCache(SH_KEY, { lists: SH.lists, items: SH.items, queue: SH.queue, at: SH.at }); }
  function shMe() { return (Cloud.email() || '').toLowerCase(); }
  function shCur() { return SH.lists.filter(function (l) { return l.id === ui.sharedId; })[0] || SH.lists[0] || null; }
  function shOpen(listId) { return (SH.items[listId] || []).filter(function (i) { return !i.deleted && !i.done; }); }
  function shRest(method, path, body, prefer) {
    return Cloud.api(method, '/rest/v1/' + path, body, prefer ? { headers: { Prefer: prefer } } : {}).then(function (r) { return Cloud.json(r); });
  }
  function shRefresh() {
    var r = ui.route && ui.route.name;
    var ae = document.activeElement, typing = ae && /^(INPUT|TEXTAREA)$/.test(ae.tagName) && ae.value && $('#screen') && $('#screen').contains(ae);
    if (r === 'shared' && !sheetOpen() && !typing) render(); else renderDrawer();  /* never wipe what someone is typing */
  }
  /* local edits that are not yet in the cloud win over what the cloud says */
  function shApplyQueue() {
    SH.queue.forEach(function (op) {
      var arr = SH.items[op.list_id] = SH.items[op.list_id] || [], i = arr.findIndex(function (x) { return x.id === op.id; });
      if (i >= 0) arr[i] = Object.assign({}, arr[i], op); else arr.push(Object.assign({}, op));
    });
  }
  function shLoad() {
    if (!Cloud.signedIn()) return Promise.resolve();
    if (SH.loading) return SH.loading;
    SH.tried = true;
    SH.loading = shFlush().then(function () {
      return shRest('GET', 'shared_lists?select=id,name,owner_id,created_at,shared_list_members(email)&order=created_at.asc');
    }).then(function (lists) {
      SH.lists = (lists || []).map(function (l) { return { id: l.id, name: l.name, owner: l.owner_id, members: (l.shared_list_members || []).map(function (m) { return m.email; }) }; });
      if (!SH.lists.length) { SH.items = {}; return []; }
      return shRest('GET', 'shared_items?select=id,list_id,title,notes,due,done,sort,created_email,updated_email,updated_at&deleted=eq.false&order=sort.asc&list_id=in.(' + SH.lists.map(function (l) { return l.id; }).join(',') + ')');
    }).then(function (rows) {
      var items = {};
      SH.lists.forEach(function (l) { items[l.id] = []; });
      (rows || []).forEach(function (x) { if (items[x.list_id]) items[x.list_id].push(x); });
      SH.items = items; shApplyQueue();
      SH.at = Date.now(); SH.state = navigator.onLine === false ? 'offline' : '';
      shSave(); shRefresh();
    }).catch(function (e) {
      SH.state = navigator.onLine === false ? 'offline' : ('error:' + (e && e.message || 'sync failed')); shRefresh();
    }).then(function () { SH.loading = null; });
    return SH.loading;
  }
  function shFlush() {
    if (!SH.queue.length || !Cloud.signedIn()) return Promise.resolve();
    var op = SH.queue[0];
    return shRest('POST', 'shared_items?on_conflict=id', op, 'resolution=merge-duplicates,return=minimal').then(function () {
      SH.queue = SH.queue.filter(function (q) { return q !== op; }); shSave();
      return shFlush();
    }, function (e) {
      if (navigator.onLine !== false && /row-level|violates|permission|not found/i.test(e && e.message || '')) {
        SH.queue = SH.queue.filter(function (q) { return q !== op; }); shSave(); toast('A change to a shared list was refused: ' + (e.message || ''));
      }
    });
  }
  function shPut(listId, fields) {
    var arr = SH.items[listId] = SH.items[listId] || [];
    var cur = fields.id ? arr.filter(function (x) { return x.id === fields.id; })[0] : null;
    var op = Object.assign({ id: 'si_' + uid(), list_id: listId, title: '', notes: '', due: null, done: false, sort: Date.now(), deleted: false },
      cur ? { id: cur.id, title: cur.title, notes: cur.notes || '', due: cur.due || null, done: !!cur.done, sort: cur.sort, deleted: false } : {}, fields, { list_id: listId });
    SH.queue = SH.queue.filter(function (q) { return q.id !== op.id; }).concat([op]);
    if (cur) Object.assign(cur, op, { updated_email: shMe() }); else arr.push(Object.assign({ created_email: shMe() }, op));
    shSave(); shRefresh();
    shFlush().then(function () { if (!SH.queue.length) SH.state = ''; shRefresh(); });
    return op;
  }
  window.addEventListener('online', function () { shLoad(); });
  document.addEventListener('visibilitychange', function () { if (!document.hidden) shLoad(); });
  setInterval(function () { if (!document.hidden && ui.route && ui.route.name === 'shared') shLoad(); }, 20000);
  setTimeout(shLoad, 1500);

  function shWho(email) {
    if (!email) return '';
    if (email === shMe()) return 'you';
    return email.split('@')[0];
  }
  function shItemRow(i) {
    var meta = [];
    if (i.due) meta.push('<span class="chip">' + esc(fmtDate(i.due)) + '</span>');
    if (i.notes) meta.push('<span class="muted small">' + esc(String(i.notes).split('\n')[0].slice(0, 80)) + '</span>');
    var by = i.done ? i.updated_email : i.created_email;
    if (by && by !== shMe()) meta.push('<span class="muted small">' + esc((i.done ? 'done by ' : 'added by ') + shWho(by)) + '</span>');
    return checkRow(!!i.done, 'shToggle', i.id, (i.done ? 'Put back ' : 'Done: ') + i.title,
      '<button class="task-body" data-act="shEdit" data-id="' + esc(i.id) + '"><span class="task-title">' + esc(i.title) + '</span>' + (meta.length ? '<span class="task-meta">' + meta.join(' ') + '</span>' : '') + '</button>');
  }
  screens.shared = function () {
    if (!Cloud.signedIn()) {
      return head('Shared lists', 'Lists you share with family or friends: everyone adds and ticks off the same tasks.') +
        '<div class="empty">Shared lists live in the cloud. Sign in first.<div class="btn-row" style="justify-content:center;margin-top:10px"><button class="btn" data-go="account">Cloud & account</button></div></div>';
    }
    if (!SH.tried && !SH.at && !SH.lists.length) { shLoad(); return head('Shared lists') + '<div class="empty">Loading…</div>'; }
    var cur = shCur(), me = shMe();
    var html = head(cur ? cur.name : 'Shared lists', cur ? shSub(cur) : 'Lists you share with family or friends.', '<button class="btn ghost" data-act="shNewList">+ List</button>');
    if (SH.lists.length > 1) html += '<div class="chips">' + SH.lists.map(function (l) {
      var n = shOpen(l.id).length;
      return '<button class="chip-btn" data-act="shPick" data-id="' + esc(l.id) + '" aria-pressed="' + (cur && l.id === cur.id) + '">' + esc(l.name) + (n ? ' · ' + n : '') + '</button>';
    }).join('') + '</div>';
    if (!cur) return html + '<div class="empty">No shared lists yet. Tap + List, then invite people by email.</div>' + shStatus();
    var all = (SH.items[cur.id] || []).filter(function (i) { return !i.deleted; });
    var open = all.filter(function (i) { return !i.done; }).sort(function (a, b) { return (a.sort || 0) - (b.sort || 0); });
    var done = all.filter(function (i) { return i.done; }).sort(function (a, b) { return String(b.updated_at || '').localeCompare(String(a.updated_at || '')); });
    html += '<form class="mini-add" data-form="shItem" novalidate autocomplete="off"><input class="input" id="shAddIn" name="text" placeholder="Add to ' + esc(cur.name) + '" enterkeyhint="done" aria-label="New task"><button class="btn" type="submit">Add</button></form>';
    html += '<div class="list">' + (open.length ? open.map(shItemRow).join('') : '<div class="empty">Nothing open. Add the first task above.</div>') + '</div>';
    if (done.length) html += section('Done', done.length, '<button class="link-btn" data-act="shClearDone">Clear</button>') + '<div class="list">' + done.slice(0, 30).map(shItemRow).join('') + '</div>';
    html += '<div class="btn-row" style="margin-top:14px">' + (cur.owner === Cloud.sess.user.id
      ? '<button class="tiny-btn" data-act="shShare">People and invites</button><button class="tiny-btn" data-act="shRename">Rename or delete</button>'
      : '<button class="tiny-btn" data-act="shShare">People</button><button class="tiny-btn" data-act="shLeave">Leave this list</button>') + '</div>';
    return html + shStatus();
  };
  function shSub(l) {
    var mine = Cloud.sess && l.owner === Cloud.sess.user.id;
    var people = l.members.filter(function (e) { return e !== shMe(); }).map(shWho);
    if (!mine) people.unshift('the owner');
    return 'Shared ' + (people.length ? 'with ' + esc(people.join(', ')) : '— invite people under “People and invites”');
  }
  function shStatus() {
    var s = SH.queue.length ? (navigator.onLine === false ? 'Offline: ' + SH.queue.length + ' change(s) will be sent when you are back online.' : 'Sending changes…')
      : SH.state.indexOf('error:') === 0 ? 'Could not sync: ' + SH.state.slice(6) : SH.at ? 'Synced ' + new Date(SH.at).toTimeString().slice(0, 5) : '';
    return s ? '<p class="hint" style="margin-top:12px">' + esc(s) + ' <button class="link-btn" data-act="shSync">Refresh</button></p>' : '';
  }
  actions.shPick = function (el) { ui.sharedId = el.dataset.id; render(); };
  actions.shSync = function () { shLoad(); };
  submitters.shItem = function (form) {
    var cur = shCur(), text = val(form, 'text'); if (!cur || !text) return;
    text.split(/\n/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (t, k) { shPut(cur.id, { title: t.slice(0, 1000), sort: Date.now() + k }); });
    var i = $('#shAddIn'); if (i) i.focus();
  };
  function shFind(id) { var cur = shCur(); return cur && (SH.items[cur.id] || []).filter(function (x) { return x.id === id; })[0]; }
  actions.shToggle = function (el) {
    var cur = shCur(), it = shFind(el.dataset.id); if (!it) return;
    shPut(cur.id, { id: it.id, done: !it.done });
    if (!it.done) toast('Done', 'Undo', function () { shPut(cur.id, { id: it.id, done: false }); });
  };
  actions.shEdit = function (el) {
    var it = shFind(el.dataset.id); if (!it) return;
    itemSheet({ title: 'Edit task', form: 'shEdit', id: it.id, del: 'shDelete', fields: fieldIn('title', 'Task', it.title, ' required autofocus') +
      '<label class="field"><span>Date</span><input type="date" name="due" value="' + esc(it.due || '') + '"></label>' +
      '<label class="field"><span>Notes</span><textarea name="notes" rows="4">' + esc(it.notes || '') + '</textarea></label>' +
      (it.created_email ? '<p class="hint">Added by ' + esc(shWho(it.created_email)) + (it.updated_email && it.updated_email !== it.created_email ? ', last changed by ' + esc(shWho(it.updated_email)) : '') + '</p>' : '') });
  };
  submitters.shEdit = function (form) {
    var cur = shCur(), t = val(form, 'title'); if (!cur) return;
    if (!t) { $('#itemErr').textContent = 'Write the task.'; return; }
    shPut(cur.id, { id: form.dataset.id, title: t.slice(0, 1000), due: val(form, 'due') || null, notes: String(form.elements.notes.value || '').slice(0, 10000) });
    closeSheet();
  };
  actions.shDelete = function (el) {
    var cur = shCur(), it = shFind(el.dataset.id); if (!cur || !it) return;
    shPut(cur.id, { id: it.id, deleted: true }); closeSheet();
    toast('Deleted', 'Undo', function () { shPut(cur.id, { id: it.id, deleted: false }); });
  };
  actions.shClearDone = function () {
    var cur = shCur(); if (!cur) return;
    (SH.items[cur.id] || []).filter(function (i) { return i.done && !i.deleted; }).forEach(function (i) { shPut(cur.id, { id: i.id, deleted: true }); });
    toast('Cleared');
  };
  actions.shNewList = function () { itemSheet({ title: 'New shared list', form: 'shList', fields: fieldIn('name', 'List name', '', ' required autofocus placeholder="Family tasks list"') }); };
  actions.shRename = function () { var l = shCur(); if (l) itemSheet({ title: 'Edit list', form: 'shList', id: l.id, del: 'shDeleteList', fields: fieldIn('name', 'List name', l.name, ' required autofocus') }); };
  submitters.shList = function (form) {
    var name = val(form, 'name'); if (!name) { $('#itemErr').textContent = 'Name the list.'; return; }
    var id = form.dataset.id;
    var p = id ? shRest('PATCH', 'shared_lists?id=eq.' + encodeURIComponent(id), { name: name.slice(0, 100) }, 'return=minimal')
      : shRest('POST', 'shared_lists', { name: name.slice(0, 100) }, 'return=representation').then(function (r) { if (r && r[0]) ui.sharedId = r[0].id; });
    p.then(function () { closeSheet(); return shLoad(); }, function (e) { var el = $('#itemErr'); if (el) el.textContent = 'Could not save: ' + (e.message || 'no connection'); });
  };
  actions.shDeleteList = function (el) {
    if (!confirm('Delete this shared list for everyone in it?')) return;
    shRest('DELETE', 'shared_lists?id=eq.' + encodeURIComponent(el.dataset.id), null, 'return=minimal').then(function () { ui.sharedId = ''; closeSheet(); shLoad(); }, function (e) { toast('Could not delete: ' + (e.message || '')); });
  };
  actions.shLeave = function () {
    var l = shCur(); if (!l || !confirm('Leave “' + l.name + '”? You will no longer see it.')) return;
    shRest('DELETE', 'shared_list_members?list_id=eq.' + encodeURIComponent(l.id) + '&email=eq.' + encodeURIComponent(shMe()), null, 'return=minimal').then(function () { ui.sharedId = ''; shLoad(); }, function (e) { toast('Could not leave: ' + (e.message || '')); });
  };
  function shPeopleHtml(l) {
    var mine = l.owner === Cloud.sess.user.id;
    var rows = l.members.map(function (e) {
      return '<div class="set-row"><span>' + esc(e) + (e === shMe() ? ' (you)' : '') + '</span>' + (mine ? '<span class="btn-row"><button type="button" class="tiny-btn" data-act="shInvite" data-email="' + esc(e) + '">Send invite again</button><button type="button" class="tiny-btn" data-act="shRemove" data-email="' + esc(e) + '">Remove</button></span>' : '') + '</div>';
    }).join('');
    return '<div class="card set-card">' + (mine ? '<div class="set-row"><span>' + esc(shMe()) + ' (you, owner)</span></div>' : '') + (rows || '<div class="set-row"><span class="muted">Nobody else yet</span></div>') + '</div>' +
      (mine ? '<form data-form="shInvite" novalidate autocomplete="off" style="margin-top:12px"><label class="field"><span>Invite by email</span><input class="input" type="email" name="email" placeholder="name@example.com" autocapitalize="off" required></label>' +
        '<p class="hint" id="shInvMsg" role="status">They get an email with a link that opens Focus. Next time they can sign in with a code sent to the same email.</p><button class="btn block" type="submit">Invite</button></form>' : '');
  }
  actions.shShare = function () { var l = shCur(); if (l) openSheet(l.name + ': people', shPeopleHtml(l)); };
  function shInvite(email) {
    var l = shCur(), msg = $('#shInvMsg');
    if (msg) msg.textContent = 'Sending…';
    return Cloud.api('POST', '/functions/v1/focus-share', { list_id: l.id, email: email }).then(function (r) { return Cloud.json(r); }).then(function (j) {
      var t = j && j.invited ? 'Invitation sent to ' + email + '.' : 'Added ' + email + '. They already have a Focus account: the list appears when they open Focus.';
      toast(t); return shLoad().then(function () { var c = shCur(); if (c && sheetOpen()) openSheet(c.name + ': people', shPeopleHtml(c)); var m = $('#shInvMsg'); if (m) m.textContent = t; });
    }, function (e) { var m = $('#shInvMsg'); if (m) m.textContent = 'Could not invite: ' + (e.message || 'no connection'); else toast('Could not invite: ' + (e.message || '')); });
  }
  submitters.shInvite = function (form) { var e = val(form, 'email').toLowerCase(); if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(e)) { $('#shInvMsg').textContent = 'Check the email address.'; return; } shInvite(e); };
  actions.shInvite = function (el) { shInvite(el.dataset.email); };
  actions.shRemove = function (el) {
    var l = shCur(), e = el.dataset.email; if (!l || !confirm('Remove ' + e + ' from this list?')) return;
    shRest('DELETE', 'shared_list_members?list_id=eq.' + encodeURIComponent(l.id) + '&email=eq.' + encodeURIComponent(e), null, 'return=minimal').then(function () { return shLoad(); }).then(function () { var c = shCur(); if (c) openSheet(c.name + ': people', shPeopleHtml(c)); }, function (er) { toast('Could not remove: ' + (er.message || '')); });
  };

  /* menu: the item is named after your shared list when you have one, and counts its open tasks */
  var _routeCount123 = routeCount;
  routeCount = function (r) {
    if (r === 'shared') { var n = 0; SH.lists.forEach(function (l) { n += shOpen(l.id).length; }); return SH.lists.length ? n : -1; }
    return _routeCount123(r);
  };
  var _renderDrawer123 = renderDrawer;
  renderDrawer = function () {
    MENU_LABEL.shared = SH.lists.length === 1 ? SH.lists[0].name : 'Shared lists';
    _renderDrawer123();
  };

  Object.assign(RU, {
    'Shared lists': 'Общие листы', 'Lists you share with family or friends.': 'Листы, которыми вы делитесь с семьёй или друзьями.',
    'Lists you share with family or friends: everyone adds and ticks off the same tasks.': 'Листы, которыми вы делитесь с семьёй или друзьями: все добавляют и отмечают одни и те же задачи.',
    'Shared lists live in the cloud. Sign in first.': 'Общие листы хранятся в облаке. Сначала войдите в аккаунт.',
    'People and invites': 'Участники и приглашения', 'People': 'Участники', 'Leave this list': 'Выйти из листа', 'Rename or delete': 'Переименовать или удалить',
    'Invite by email': 'Пригласить по email', 'Invite': 'Пригласить', 'Send invite again': 'Отправить приглашение ещё раз', 'Remove': 'Убрать',
    'New shared list': 'Новый общий лист', 'Edit task': 'Изменить задачу', 'Task': 'Задача', 'Notes': 'Заметки', 'Date': 'Дата', 'Refresh': 'Обновить',
    'Nothing open. Add the first task above.': 'Открытых задач нет. Добавьте первую выше.', 'Nobody else yet': 'Пока никого', 'Cleared': 'Очищено'
  });
