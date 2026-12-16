  /* ================= v1.20: a new left menu, Safe syncs like the rest, Home modules, notes linked to tasks, data tools in Settings ================= */
  APP_VERSION = '1.20.0';

  /* a deleted list leaves no dead entry in the menu */
  var _syncMeta120 = syncMeta;
  syncMeta = function (d) {
    _syncMeta120(d);
    DRAWER_GROUPS.forEach(function (g) { for (var i = g[1].length - 1; i >= 0; i--) if (!ROUTES[g[1][i]]) g[1].splice(i, 1); });
  };

  /* ---------- data: ASAP is Most important, Backlog is Someday ---------- */
  var _normalize120 = normalize;
  normalize = function (d) {
    d = _normalize120(d);
    var L = d.settings.layout;
    if (!L.v120) {
      var gone = L.v120gone || {};
      d.lists.forEach(function (l) {
        if (l.builtin) return;
        var n = String(l.name || '').trim().toLowerCase();
        if (n === 'asap') gone[l.id] = 'asap';
        if (n === 'backlog') gone[l.id] = 'someday';
      });
      d.lists = d.lists.filter(function (l) { return !gone[l.id]; });
      var u = byId(d.lists, 'urgent'); if (u) { u.name = 'ASAP'; delete u.short; }
      if (d.settings.widgets) d.settings.widgets.indices = false;
      L.v120gone = gone; L.v120 = true;
    }
    var g = L.v120gone || {};
    d.tasks.forEach(function (t) {
      var to = g[t.list]; if (!to) return;
      if (to === 'asap') { t.list = 'anytime'; t.priority = 'urgent'; } else t.list = 'someday';
    });
    syncMeta(d);
    return d;
  };

  /* ---------- the left menu, in a fixed order ---------- */
  var MENU_TOP = ['search', 'home', 'inbox', 'overdue', 'today', 'tomorrow', 'week', 'month', 'upcoming', 'urgent', 'anytime', 'someday', '@Ideas', '@Wishlist', 'logbook', 'archive', 'alltasks', 'calendar', 'kanban', 'notes', 'safe', 'snippets'];
  var MENU_GROUPS = [
    ['Areas', ['lifeareas', 'sphere_']],
    ['Knowledge', ['bookmarks', 'media', 'inboxes', 'socials']],
    ['Money', ['finance', 'purchases', 'shopping']],
    ['Life', ['balance', 'habits', 'journal', 'life', 'friends', 'travel', 'visited']],
    ['App settings', ['settings', 'account', 'backups', 'trash', 'structure', 'about', 'features']]
  ];
  var MENU_LABEL = { projects: 'All projects', alltasks: 'All', snippets: 'Copy-paste', safe: 'Safe Storage', overdue: 'Past due' };
  var MENU_CLOSED = { Areas: 1, More: 1 };
  function menuClosed(g) { var c = readCache('focus.menu120') || {}; return c[g] != null ? !!c[g] : !!MENU_CLOSED[g]; }
  actions.navGroup = function (el) {
    var c = readCache('focus.menu120') || {}, g = el.dataset.g;
    c[g] = menuClosed(g) ? 0 : 1; writeCache('focus.menu120', c);
    var box = el.nextElementSibling;
    if (box && box.classList.contains('nav-grp')) { box.hidden = !!c[g]; el.setAttribute('aria-expanded', String(!c[g])); }
    else renderDrawer();
  };
  function menuRoute(r) { if (r.charAt(0) !== '@') return r; var l = findList(r.slice(1)); return l ? l.id : ''; }
  function typeTree(cur) {
    var r = ui.route, types = ordered(db.areas), known = {};
    types.forEach(function (a) { known[a.id] = 1; });
    var groups = types.map(function (a) { return { id: a.id, name: a.name }; });
    if (db.projects.some(function (p) { return !known[p.area]; })) groups.push({ id: '', name: 'No type' });
    return groups.map(function (a) {
      var ps = db.projects.filter(function (p) { return p.status !== 'completed' && (a.id ? p.area === a.id : !known[p.area]); }).sort(function (x, y) { return (x.order || 0) - (y.order || 0); });
      var key = 'type:' + (a.id || '-'), closed = menuClosed(key);
      return '<button class="nav-type" data-act="navGroup" data-g="' + esc(key) + '" aria-expanded="' + !closed + '">' + ICON.folder + '<span>' + esc(a.name) + '</span>' + (ps.length ? '<span class="muted small">' + ps.length + '</span>' : '') + ICON.chev + '</button>' +
        '<div class="nav-grp nav-sub"' + (closed ? ' hidden' : '') + '>' + ps.map(function (p) {
          var st = projectStats(p.id), pct = st.total ? st.done / st.total : 0;
          return '<button class="nav-proj child" data-go="project" data-id="' + esc(p.id) + '"' + (r.name === 'project' && r.id === p.id ? ' aria-current="page"' : '') + '><span class="ring">' + ICON.ring(pct) + '</span><span>' + esc(p.name) + '</span>' + (st.open ? '<span class="badge">' + st.open + '</span>' : '') + '</button>';
        }).join('') + (a.id ? '<button class="nav-proj child nav-typeall" data-go="area" data-id="' + esc(a.id) + '"' + (r.name === 'area' && r.id === a.id ? ' aria-current="page"' : '') + '><span class="ring"></span><span>All of ' + esc(a.name) + '</span></button>' : '') + '</div>';
    }).join('');
  }
  var _drawerClosed120 = drawerClosed;
  var _renderDrawer120 = renderDrawer;
  renderDrawer = function () {
    if (ui.menuEdit || db.settings.simple) { _renderDrawer120(); return; }
    drawerClosed = function () { return {}; };
    try { _renderDrawer120(); } finally { drawerClosed = _drawerClosed120; }
    var nav = $('#drawerNav'); if (!nav) return;
    var links = {}, used = {};
    $all('.nav-link[data-go]', nav).forEach(function (a) { if (!links[a.dataset.go]) links[a.dataset.go] = a; });
    function take(r) { var a = links[r]; if (!a || used[r]) return ''; used[r] = 1; return a; }
    function lbl(a, text, plain) {
      var nl = a.querySelector('.nl'); if (!nl) return;
      if (text) nl.textContent = text;
      if (plain) { nl.removeAttribute('data-sub'); a.classList.remove('two'); }
    }
    var cur = ui.route.name, out = document.createElement('div');
    MENU_TOP.forEach(function (r) {
      var id = menuRoute(r), a = id && take(id); if (!a) return;
      lbl(a, MENU_LABEL[id] || '', true); out.appendChild(a);
    });
    function group(name, els, extraHtml) {
      if (!els.length && !extraHtml) return;
      var closed = menuClosed(name);
      out.insertAdjacentHTML('beforeend', '<button class="group-btn" data-act="navGroup" data-g="' + esc(name) + '" aria-expanded="' + !closed + '">' + esc(name) + ICON.chev + '</button>');
      var box = document.createElement('div'); box.className = 'nav-grp'; box.hidden = closed;
      if (extraHtml) box.innerHTML = extraHtml;
      els.forEach(function (a) { lbl(a, MENU_LABEL[a.dataset.go] || ''); box.appendChild(a); });
      out.appendChild(box);
    }
    var pl = take('projects');
    group('Projects', pl ? [pl] : [], typeTree(cur));
    MENU_GROUPS.forEach(function (g) {
      var els = [];
      g[1].forEach(function (r) {
        if (r.slice(-1) === '_') Object.keys(links).forEach(function (k) { if (k.indexOf(r) === 0) { var a = take(k); if (a) els.push(a); } });
        else { var a = take(r); if (a) els.push(a); }
      });
      group(g[0], els);
    });
    var rest = Object.keys(links).filter(function (k) { return !used[k]; }).map(function (k) { used[k] = 1; return links[k]; });
    group('More', rest);
    nav.innerHTML = '';
    while (out.firstChild) nav.appendChild(out.firstChild);
    nav.classList.add('menu120');
    /* the open page is visible even inside a closed group */
    var on = nav.querySelector('[aria-current="page"]'), box = on && on.closest('.nav-grp[hidden]');
    while (box) { box.hidden = false; var b = box.previousElementSibling; if (b) b.setAttribute('aria-expanded', 'true'); box = box.parentNode.closest('.nav-grp[hidden]'); }
  };

  /* ---------- Home: weather & traffic, currencies, converter & calculator as three modules; no index links ---------- */
  var _widgets120 = widgetsHtml;
  widgetsHtml = function () {
    var h = _widgets120(); if (!h) return h;
    var tpl = document.createElement('template'); tpl.innerHTML = h;
    var box = tpl.content.querySelector('.widgets'); if (!box) return h;
    var w = [], fx = [], tools = [];
    Array.prototype.slice.call(box.children).forEach(function (el) {
      var href = el.getAttribute('href') || '', act = el.getAttribute('data-act') || '', l = el.querySelector('.wl'), t = l ? l.textContent : '';
      if (/google\.com\/finance/.test(href)) return;
      if (/^(openConverter|openCalc)$/.test(act)) tools.push(el);
      else if (t.indexOf('→') >= 0) fx.push(el);
      else w.push(el);
    });
    function grp(cls, els) { return els.length ? '<div class="widgets ' + cls + '">' + els.map(function (e) { return e.outerHTML; }).join('') + '</div>' : ''; }
    return grp('w-weather', w) + grp('w-rates', fx) + grp('w-tools', tools);
  };
  STANDALONE.forEach(function (s) { if (s[1] === 'widgets') s[2] = 'Weather & traffic'; });
  STANDALONE.unshift(['w-tools', 'tools', 'Converter & calculator'], ['w-rates', 'rates', 'Currencies']);
  var _structure120 = screens.structure;
  screens.structure = function () { return _structure120().replace(/<label class="set-row"><span class="set-l">S&amp;P 500 and Dow Jones links<\/span>[^]*?<\/label>/, ''); };

  /* ---------- notes linked to tasks ---------- */
  function noteName(n) { return n.title || String(plainMd(String(n.body || ''))).replace(/\s+/g, ' ').trim().slice(0, 40) || 'Untitled'; }
  function liveNoteIds(ids) { return (ids || []).filter(function (id) { return byId(db.notes, id); }); }
  function noteChips(ids) {
    return ids.map(function (id) {
      var n = byId(db.notes, id); if (!n) return '';
      return '<span class="nl-chip"><button type="button" class="nl-open" data-act="openLinkedNote" data-id="' + esc(id) + '">📝 ' + esc(noteName(n)) + '</button><button type="button" class="nl-x" data-act="unlinkNote" data-id="' + esc(id) + '" aria-label="Unlink ' + esc(noteName(n)) + '">×</button></span>';
    }).join('');
  }
  function noteOptions(ids) {
    return db.notes.filter(function (n) { return ids.indexOf(n.id) < 0; }).sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); })
      .map(function (n) { return '<option value="' + esc(n.id) + '">' + esc(noteName(n)) + '</option>'; }).join('');
  }
  function noteLinksHtml(ids) {
    return '<div class="field note-links" data-note-links><span>Notes</span><input type="hidden" name="noteIds" value="' + esc(ids.join(',')) + '">' +
      '<div class="nl-chips">' + noteChips(ids) + '</div>' +
      '<div class="nl-add"><select data-link-note aria-label="Link a note"><option value="">Link a note…</option>' + noteOptions(ids) + '</select>' +
      '<button type="button" class="tiny-btn" data-act="newLinkedNote">+ New note</button></div></div>';
  }
  function formNoteIds(form) { var i = form.elements.noteIds; return i && i.value ? i.value.split(',').filter(Boolean) : []; }
  function setFormNoteIds(form, ids) {
    var box = form.querySelector('[data-note-links]'); if (!box) return;
    form.elements.noteIds.value = ids.join(',');
    box.querySelector('.nl-chips').innerHTML = noteChips(ids);
    box.querySelector('[data-link-note]').innerHTML = '<option value="">Link a note…</option>' + noteOptions(ids);
    form.dataset.dirty = '1';
  }
  var _taskForm120 = taskForm;
  taskForm = function (t, ctx) {
    _taskForm120(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form || form.querySelector('[data-note-links]')) return;
    var ids = liveNoteIds(t ? t.noteIds : (ctx && ctx.noteIds));
    var anchor = form.querySelector('[name=aiChat]'), lab = anchor && anchor.closest('label');
    if (lab) { var nx = lab.nextElementSibling; (nx && nx.classList.contains('link-chips') ? nx : lab).insertAdjacentHTML('afterend', noteLinksHtml(ids)); }
    else { var acts = form.querySelector('.actions'); if (acts) acts.insertAdjacentHTML('beforebegin', noteLinksHtml(ids)); else form.insertAdjacentHTML('beforeend', noteLinksHtml(ids)); }
  };
  document.addEventListener('change', function (e) {
    var el = e.target;
    if (el && el.hasAttribute && el.hasAttribute('data-link-note') && el.value) {
      var form = el.closest('form'), ids = formNoteIds(form); if (ids.indexOf(el.value) < 0) ids.push(el.value); setFormNoteIds(form, ids); return;
    }
    if (el && el.hasAttribute && el.hasAttribute('data-link-task') && el.value) {
      var t = task(el.value), nid = el.dataset.note; if (!t) return;
      t.noteIds = liveNoteIds(t.noteIds); if (t.noteIds.indexOf(nid) < 0) t.noteIds.push(nid);
      save(); render(); toast('Task linked');
    }
  });
  actions.unlinkNote = function (el) { var form = el.closest('form'); setFormNoteIds(form, formNoteIds(form).filter(function (x) { return x !== el.dataset.id; })); };
  actions.newLinkedNote = function (el) {
    var form = el.closest('form'), E = form.elements, title = String(E.title && E.title.value || '').trim();
    var n = { id: uid(), title: title ? 'Notes: ' + title : 'New note', body: '', area: E.area ? E.area.value : '', project: E.project ? E.project.value : '', pinned: false, createdAt: Date.now(), updatedAt: Date.now(), photos: [], links: [], sphere: '' };
    db.notes.push(n); save();
    var ids = formNoteIds(form); ids.push(n.id); setFormNoteIds(form, ids); toast('Note created and linked');
  };
  actions.openLinkedNote = function (el) {
    var id = el.dataset.id, form = el.closest('form');
    if (form && form.dataset.form === 'task' && String(form.elements.title.value || '').trim()) { form.dataset.dirty = '1'; closeSheet(); } else closeSheet();
    setTimeout(function () { go('note', id); }, 0);
  };
  var _submitTask120 = submitters.task;
  submitters.task = function (form) {
    if (!form.dataset.id && !form.dataset.preId) form.dataset.preId = uid();
    var has = !!form.elements.noteIds, ids = formNoteIds(form);
    _submitTask120(form);
    if (!has) return;
    var t = task(form.dataset.id || form.dataset.preId); if (!t) return;
    var old = (t.noteIds || []).join(',');
    if (ids.length) t.noteIds = ids; else delete t.noteIds;
    if (old !== ids.join(',')) { save(); if (!sheetOpen()) render(); }
  };
  function noteTasks(nid) { return db.tasks.filter(function (t) { return (t.noteIds || []).indexOf(nid) >= 0; }).sort(function (a, b) { return (a.done ? 1 : 0) - (b.done ? 1 : 0) || byOrder(a, b); }); }
  var _note120 = screens.note;
  screens.note = function (id) {
    var h = _note120(id), n = byId(db.notes, id); if (!n) return h;
    var ts = noteTasks(id), linked = ts.map(function (t) { return t.id; });
    var opts = db.tasks.filter(function (t) { return isOpen(t) && linked.indexOf(t.id) < 0; }).sort(byOrder).map(function (t) { return '<option value="' + esc(t.id) + '">' + esc(t.title) + '</option>'; }).join('');
    var block = '<div class="note-tasks"><div class="section"><h2>Linked tasks' + (ts.length ? ' <span class="count">' + ts.length + '</span>' : '') + '</h2></div>' +
      (ts.length ? '<div class="card nt-list">' + ts.map(function (t) {
        return '<div class="nt-row' + (t.done ? ' done' : '') + '"><button class="check p-' + esc(t.priority) + '" role="checkbox" aria-checked="' + !!t.done + '" data-act="toggleTask" data-id="' + esc(t.id) + '" aria-label="Complete ' + esc(t.title) + '"><span class="box">' + ICON.tick + '</span></button>' +
          '<button class="nt-title" data-act="editTask" data-id="' + esc(t.id) + '">' + esc(t.title) + '</button><button class="tiny-btn" data-act="unlinkTask" data-id="' + esc(t.id) + '" data-note="' + esc(id) + '">Unlink</button></div>';
      }).join('') + '</div>' : '<p class="muted small">No tasks linked to this note yet.</p>') +
      '<div class="nl-add"><select data-link-task data-note="' + esc(id) + '" aria-label="Link a task"><option value="">Link a task…</option>' + opts + '</select><button class="tiny-btn" data-act="newTaskForNote" data-id="' + esc(id) + '">+ New task</button></div></div>';
    var at = h.indexOf('<div class="muted small" id="noteSaved"');
    if (at < 0) at = h.lastIndexOf('</div>');
    return h.slice(0, at) + block + h.slice(at);
  };
  actions.unlinkTask = function (el) { var t = task(el.dataset.id); if (!t) return; t.noteIds = (t.noteIds || []).filter(function (x) { return x !== el.dataset.note; }); if (!t.noteIds.length) delete t.noteIds; save(); render(); toast('Unlinked'); };
  actions.newTaskForNote = function (el) { var n = byId(db.notes, el.dataset.id); if (!n) return; taskForm(null, { noteIds: [n.id], project: n.project || '', list: 'inbox' }); };

  /* ---------- Safe: syncs with the account like the rest of the data ----------
     The Safe stays encrypted. Its key is kept in the account (focus_vault_keys, owner only), so a new
     device needs only to sign in and choose a PIN. Records merge one by one, like tasks.
     Settings → Safe Storage can turn this off; then a Safe password is needed, as before. */
  var HOLD = 'focus.vault.hold';
  function keyInAccount() { return !(db && db.settings && db.settings.safeKeyCloud === false); }
  cloudVault = function (b) {
    if (!b || !b.data || !b.kid) return null;
    if (!b.pass && !keyInAccount()) return null;
    var o = { v: 3, kid: b.kid, data: b.data }; if (b.pass) o.pass = b.pass;
    return o;
  };
  Cloud.localVault = function () {
    var h = readCache(HOLD); if (h && h.rv) return h.rv;
    try { return cloudVault(JSON.parse(localStorage.getItem('focus.vault.v2') || 'null')); } catch (e) { return null; }
  };
  function realLocalVault() { try { return cloudVault(JSON.parse(localStorage.getItem('focus.vault.v2') || 'null')); } catch (e) { return null; } }
  Vault.needsKey = function () { var b = this.blob(); return !!(b && !b.wrapPin && b.data && b.kid); };
  Vault.needsPass = function () { var b = this.blob(); return !!(b && !b.wrapPin && b.pass); };
  function adoptVault(rv) {
    Vault.lock(); Vault.meta = null;
    localStorage.setItem('focus.vault.v2', JSON.stringify({ v: 2, kid: rv.kid, data: rv.data, pass: rv.pass, prf: null, fails: 0, lockUntil: 0 }));
    if (ui.route.name === 'safe' && !sheetOpen()) setTimeout(render, 0);
  }
  function vaultStep(rv, bv) {
    var hold = readCache(HOLD);
    if (hold) {
      if (rv && !same(rv, hold.rv)) { hold.rv = rv; writeCache(HOLD, hold); }
      if (Vault.unlocked()) resolveHold();
      return hold.rv;
    }
    var L = Vault.blob(), lv = realLocalVault();
    if (!rv) return lv;
    if (same(rv, lv)) return lv;
    if (!L) { adoptVault(rv); return rv; }
    if (L.kid && L.kid === rv.kid) {
      if (!lv || (Cloud.meta.base && same(lv, bv))) {
        L.data = rv.data; if (rv.pass) L.pass = rv.pass; else delete L.pass;
        localStorage.setItem('focus.vault.v2', JSON.stringify(L));
        if (Vault.unlocked()) Vault.finish(Vault.raw, L).then(function () { if (ui.route.name === 'safe' && !sheetOpen()) render(); }, function () { Vault.lock(); });
        else if (ui.route.name === 'safe' && !sheetOpen()) setTimeout(render, 0);
        return rv;
      }
      /* changed here and in the cloud: merge record by record once the Safe is open */
      writeCache(HOLD, { rv: rv, bv: Cloud.meta.base && bv && bv.kid === rv.kid ? bv : null });
      if (Vault.unlocked()) resolveHold();
      return rv;
    }
    if (!L.wrapPin) { adoptVault(rv); return rv; }
    /* this device had its own, different Safe: keep it aside (its records can be added later) and use the account's Safe */
    localStorage.setItem('focus.vault.v2.backup', JSON.stringify(L));
    adoptVault(rv);
    return rv;
  }
  var holdBusy = false;
  function resolveHold() {
    if (holdBusy) return;
    holdBusy = true;
    Promise.resolve(Cloud.inflight).then(null, function () {}).then(function () {
      var h = readCache(HOLD), L = Vault.blob();
      if (!h || !Vault.unlocked() || !L) return;
      if (!h.rv || h.rv.kid !== L.kid) { writeCache(HOLD, null); return; }
      return Promise.all([unseal(Vault.key, h.rv.data), h.bv ? unseal(Vault.key, h.bv.data).then(null, function () { return null; }) : null]).then(function (res) {
        var remote = JSON.parse(dec8.decode(res[0])), base = res[1] ? JSON.parse(dec8.decode(res[1])) : null;
        Vault.records = mergeList(base, Vault.records || [], remote);
        if (h.rv.pass && !Vault.meta.pass) Vault.meta.pass = h.rv.pass;
        writeCache(HOLD, null);
        return Vault.persist().then(function () { if (ui.route.name === 'safe' && !sheetOpen()) render(); });
      });
    }).catch(function () { /* stays on hold; tried again next time */ }).then(function () { holdBusy = false; });
  }
  Cloud.applyRemote = function (row) {
    var base = this.meta.base ? JSON.parse(this.meta.base) : null;
    var local = clone(db), merged = mergeState(base, local, row.data || {}), changedLocal = !same(merged, local);
    if (changedLocal) { db = normalize(merged); writeLocal(); }
    var bv = this.meta.baseVault ? JSON.parse(this.meta.baseVault) : null, rv = row.vault || null;
    var vaultOut = vaultStep(rv, bv);
    if (changedLocal && !sheetOpen() && !(document.activeElement && /INPUT|TEXTAREA/.test(document.activeElement.tagName))) render();
    return { needPush: !same(db, row.data || {}) || !same(vaultOut, rv) };
  };

  /* the key in the account */
  var keySent = '';
  function keyPath() { return '/rest/v1/focus_vault_keys'; }
  function escrowKey() {
    if (!keyInAccount() || !Cloud.signedIn() || !Vault.raw || !Vault.meta || !Vault.meta.kid) return Promise.resolve();
    var tag = Cloud.sess.user.id + ':' + Vault.meta.kid; if (keySent === tag) return Promise.resolve();
    keySent = tag;
    return Cloud.api('POST', keyPath() + '?on_conflict=user_id', { kid: Vault.meta.kid, k: b64e(Vault.raw) }, { headers: { Prefer: 'resolution=merge-duplicates,return=minimal' } })
      .then(function (r) { if (!r.ok) keySent = ''; else Cloud.schedule(); }, function () { keySent = ''; });
  }
  function fetchKey() {
    return Cloud.api('GET', keyPath() + '?select=kid,k&user_id=eq.' + Cloud.sess.user.id).then(function (r) { return Cloud.json(r); }).then(function (rows) { return rows && rows[0] ? rows[0] : null; });
  }
  function dropKey() { keySent = ''; if (!Cloud.signedIn()) return Promise.resolve(); return Cloud.api('DELETE', keyPath() + '?user_id=eq.' + Cloud.sess.user.id).catch(function () { /* offline */ }); }
  var _finish120 = Vault.finish;
  Vault.finish = function (raw, b) {
    return _finish120.call(this, raw, b).then(function (x) {
      if (Vault.meta && !Vault.meta.kid) { Vault.meta.kid = b64e(rnd(9)); Vault.persist(); }
      escrowKey(); if (readCache(HOLD)) resolveHold();
      return x;
    });
  };
  var _create120 = Vault.create;
  Vault.create = function (pin, records) { return _create120.call(this, pin, records).then(function (x) { escrowKey(); return x; }); };
  Vault.openWithKey = function (raw, pin) {
    var self = this, b = this.blob(), salt = rnd(16), iter = 600000;
    return pinKey(pin, salt, iter).then(function (pk) { return seal(pk, raw); }).then(function (wrapPin) {
      b.salt = b64e(salt); b.iter = iter; b.wrapPin = wrapPin; b.prf = null; b.fails = 0; b.lockUntil = 0; b.v = 2;
      return self.finish(raw, b);
    });
  };
  var _sync120 = Cloud.sync;
  Cloud.sync = function () {
    var p = _sync120.apply(this, arguments);
    if (p && p.then) p.then(function () { if (Vault.unlocked()) escrowKey(); });
    return p;
  };
  ui.safeUsePass = false;
  actions.safeUsePass = function () { ui.safeUsePass = !ui.safeUsePass; render(); };
  submitters.safeOpenKey = function (form) {
    var pin = form.elements.pin.value, pin2 = form.elements.pin2.value, err = $('#sokErr');
    if (!/^\d{4}$/.test(pin)) { err.textContent = 'Choose a 4-digit PIN for this device.'; return; }
    if (pin !== pin2) { err.textContent = 'The PINs don’t match.'; return; }
    busy(form, true);
    var b = Vault.blob();
    fetchKey().then(function (row) {
      if (!row || row.kid !== b.kid) throw new Error('nokey');
      return Vault.openWithKey(b64d(row.k), pin);
    }).then(function () { render(); toast('Safe opened on this device'); }, function (e) {
      busy(form, false);
      err.textContent = e.message === 'nokey' ? 'The Safe key isn’t in your account yet. Open the Safe once on the device where it works (with this version of Focus), then try again.' : 'Could not open: ' + e.message;
    });
  };
  function oldSafe() { try { var o = JSON.parse(localStorage.getItem('focus.vault.v2.backup') || 'null'); var b = Vault.meta || Vault.blob(); return o && o.wrapPin && o.data && (!b || o.kid !== b.kid) ? o : null; } catch (e) { return null; } }
  submitters.safeImportOld = function (form) {
    var o = oldSafe(), pin = form.elements.pin.value, err = $('#siErr'); if (!o || !Vault.unlocked()) return;
    busy(form, true);
    pinKey(pin, b64d(o.salt), o.iter).then(function (pk) { return unseal(pk, o.wrapPin); }).then(function (raw) { return aesKey(raw); }).then(function (k) { return unseal(k, o.data); }, function () { throw new Error('wrong'); })
      .then(function (bytes) {
        var recs = JSON.parse(dec8.decode(bytes)), have = {}, added = 0;
        Vault.records.forEach(function (r) { have[r.id] = r; });
        recs.forEach(function (r) {
          if (have[r.id] && same(have[r.id], r)) return;
          if (have[r.id]) r = Object.assign({}, r, { id: 'sr_' + uid() });
          Vault.records.push(r); added++;
        });
        return Vault.persist().then(function () { localStorage.removeItem('focus.vault.v2.backup'); render(); toast(added ? plural(added, 'record') + ' added to the Safe' : 'Nothing new: those records are already here'); });
      })
      .catch(function (e) { busy(form, false); err.textContent = e.message === 'wrong' ? 'Wrong PIN for that Safe.' : 'Could not add: ' + e.message; });
  };
  actions.safeDropOld = function () {
    if (!window.confirm('Delete the other Safe that was on this device? Its records can’t be recovered.')) return;
    localStorage.removeItem('focus.vault.v2.backup'); render(); toast('Deleted');
  };
  var _safe120 = screens.safe;
  screens.safe = function () {
    if (Vault.needsKey() && (keyInAccount() || !Vault.needsPass()) && (!Vault.needsPass() || !ui.safeUsePass)) {
      var top = head('Safe Storage');
      if (!Cloud.signedIn()) {
        if (Vault.needsPass()) return _safe120();
        return top + '<div class="card pad"><p>Your Safe syncs with your account. Sign in to open it on this device.</p><button class="btn" data-go="account">Sign in</button></div>';
      }
      return top + '<form class="card pad" data-form="safeOpenKey" autocomplete="off" novalidate><h2 class="form-title">Open the Safe on this device</h2>' +
        '<p class="muted small">Your Safe synced from your account. Choose a 4-digit PIN for this device.</p>' +
        pinInput('pin', 'PIN for this device', ' autofocus') + pinInput('pin2', 'Repeat PIN', '') +
        '<p class="hint" id="sokErr" role="alert" style="color:var(--bad)"></p><div class="actions"><button class="btn block" type="submit">Open Safe</button></div>' +
        (Vault.needsPass() ? '<button type="button" class="link-btn" style="margin-top:10px" data-act="safeUsePass">Use the Safe password instead</button>' : '') + '</form>';
    }
    var html = _safe120();
    if (keyInAccount() && Cloud.signedIn()) html = html.replace(/<div class="card pad row between safe-pass-note"[^]*?<\/button><\/div>/, '');
    var o = Vault.unlocked() && oldSafe();
    if (o) {
      var card = '<form class="card pad safe-old" data-form="safeImportOld" autocomplete="off" novalidate style="margin-bottom:12px"><h2 class="form-title">Another Safe was on this device</h2>' +
        '<p class="muted small">Before sync, this device had its own Safe. Enter its PIN to add its records here.</p>' + pinInput('pin', 'PIN of that Safe', '') +
        '<p class="hint" id="siErr" role="alert" style="color:var(--bad)"></p><div class="btn-row"><button class="btn" type="submit">Add its records</button><button type="button" class="btn plain" data-act="safeDropOld">Delete it</button></div></form>';
      var at = html.indexOf('</div>', html.indexOf('page-head')) + 6;
      html = html.slice(0, at) + card + html.slice(at);
    }
    return html;
  };
  var _settings120 = screens.settings;
  screens.settings = function () {
    var html = _settings120(), mark = '<div class="section"><h2>Safe Storage</h2></div><div class="card set-card">';
    var on = keyInAccount();
    var row = '<label class="set-row"><span><span class="set-l">Sync the Safe with my account</span><span class="muted small" style="display:block">' +
      (on ? 'On: sign in on a new device and choose a PIN. The Safe is as safe as your account, so use a strong account password.' : 'Off: the Safe syncs only with a Safe password.') +
      '</span></span><input type="checkbox" data-safe-sync' + (on ? ' checked' : '') + '></label>';
    if (on) html = html.replace('Not set: the Safe stays on this device only.', 'Optional. Needed only if account sync of the Safe is off.');
    html = html.replace('data-act="exportData">Export<', 'data-act="exportData">Export data<').replace('data-act="importData">Import<', 'data-act="importData">Import data<').replace('data-act="resetDemo">Reset demo<', 'data-act="resetDemo">Erase all data<');
    return html.indexOf(mark) >= 0 ? html.replace(mark, mark + row) : html;
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.hasAttribute || !el.hasAttribute('data-safe-sync')) return;
    if (el.checked) { delete db.settings.safeKeyCloud; save(); if (Vault.unlocked()) escrowKey(); toast(Vault.unlocked() ? 'Safe syncs with your account' : 'Safe syncs with your account. Open it once to finish.'); }
    else { db.settings.safeKeyCloud = false; save(); dropKey(); toast(Vault.hasPass() ? 'Safe key removed from your account. The Safe password still syncs it.' : 'Safe key removed from your account. The Safe stays on this device.'); }
    render();
  });

  /* ---------- Russian ---------- */
  Object.assign(RU, {
    'All': 'Все', 'Copy-paste': 'Копипаст', 'Past due': 'Просрочено', 'ASAP': 'ASAP', 'Projects': 'Проекты', 'Knowledge': 'Знания', 'Money': 'Деньги', 'Life': 'Жизнь',
    'App settings': 'Настройки приложения', 'More': 'Ещё', 'All projects': 'Все проекты', 'No type': 'Без типа',
    'Weather & traffic': 'Погода и пробки', 'Currencies': 'Валюты', 'Converter & calculator': 'Конвертер и калькулятор',
    'Notes': 'Заметки', 'Link a note…': 'Привязать заметку…', '+ New note': '+ Новая заметка', 'Linked tasks': 'Связанные задачи', 'Link a task…': 'Привязать задачу…',
    '+ New task': '+ Новая задача', 'Unlink': 'Отвязать', 'No tasks linked to this note yet.': 'К этой заметке пока не привязаны задачи.', 'Task linked': 'Задача привязана',
    'Unlinked': 'Отвязано', 'Export data': 'Экспорт данных', 'Import data': 'Импорт данных', 'Erase all data': 'Удалить все данные', 'Note created and linked': 'Заметка создана и привязана', 'New note': 'Новая заметка',
    'Open the Safe on this device': 'Открыть Сейф на этом устройстве', 'Your Safe synced from your account. Choose a 4-digit PIN for this device.': 'Сейф синхронизировался из аккаунта. Выберите 4-значный PIN для этого устройства.',
    'PIN for this device': 'PIN для этого устройства', 'Repeat PIN': 'Повторите PIN', 'Open Safe': 'Открыть Сейф', 'Use the Safe password instead': 'Открыть паролем Сейфа',
    'Your Safe syncs with your account. Sign in to open it on this device.': 'Сейф синхронизируется с аккаунтом. Войдите, чтобы открыть его на этом устройстве.', 'Sign in': 'Войти',
    'Safe opened on this device': 'Сейф открыт на этом устройстве', 'Another Safe was on this device': 'На этом устройстве был другой Сейф',
    'Before sync, this device had its own Safe. Enter its PIN to add its records here.': 'До синхронизации на этом устройстве был свой Сейф. Введите его PIN, чтобы добавить его записи сюда.',
    'PIN of that Safe': 'PIN того Сейфа', 'Add its records': 'Добавить записи', 'Delete it': 'Удалить его', 'Wrong PIN for that Safe.': 'Неверный PIN того Сейфа.',
    'Sync the Safe with my account': 'Синхронизировать Сейф с аккаунтом',
    'On: sign in on a new device and choose a PIN. The Safe is as safe as your account, so use a strong account password.': 'Вкл: на новом устройстве войдите и выберите PIN. Сейф защищён так же, как аккаунт, поэтому нужен надёжный пароль аккаунта.',
    'Off: the Safe syncs only with a Safe password.': 'Выкл: Сейф синхронизируется только с паролем Сейфа.',
    'Optional. Needed only if account sync of the Safe is off.': 'Необязательно. Нужен, только если синхронизация Сейфа с аккаунтом выключена.',
    'Safe syncs with your account': 'Сейф синхронизируется с аккаунтом', 'Choose a 4-digit PIN for this device.': 'Выберите 4-значный PIN для этого устройства.', 'The PINs don’t match.': 'PIN не совпадают.',
    'Nothing new: those records are already here': 'Ничего нового: эти записи уже здесь', 'Deleted': 'Удалено'
  });
  RU_RX.push(
    [/^All of (.+)$/, function (m) { return 'Всё: ' + m[1]; }],
    [/^Notes: (.+)$/, function (m) { return 'Заметки: ' + m[1]; }],
    [/^(\d+) records? added to the Safe$/, function (m) { return 'В Сейф добавлено записей: ' + m[1]; }]
  );
  if (db) syncMeta(db);
