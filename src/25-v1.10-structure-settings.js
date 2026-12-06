  /* ================= Lists, tags & layout (settings) ================= */
  function rowBtns(act, id, extra) { return (extra || '') + '<button type="button" class="tiny-btn" data-act="' + act + '" data-id="' + esc(id) + '">Edit</button>'; }
  function visBtn(act, id, on, what) { return '<button type="button" class="icon-btn vis-btn" data-act="' + act + '" data-id="' + esc(id) + '" aria-pressed="' + !!on + '" aria-label="' + (on ? 'Hide ' : 'Show ') + esc(what) + '">' + (on ? ICON.eye : ICON.eyeOff) + '</button>'; }
  function dot(c) { return '<span class="tg-dot tg-' + esc(c || 'gray') + '"></span>'; }
  screens.structure = function () {
    var L = db.settings.layout, html = head('Lists, tags & layout', 'Shape the app around how you work. Drag ⋮⋮ to reorder.');
    html += section('Lists', db.lists.length, '<button class="link-btn" data-act="newList">+ New list</button>');
    html += sortList('lists', 'lists', ordered(db.lists).map(function (l) {
      var n = l.builtin ? '' : ' · ' + sel.inList(l.id).length + ' open';
      var meta = (l.builtin ? 'Built-in' : 'Your list') + n + (l.sort && l.sort !== 'manual' ? ' · sorted by ' + label(LIST_SORTS, l.sort).toLowerCase() : '') + (l.hidden ? ' · hidden' : '');
      return sortItem(l.id, l.name, '<div class="st-row' + (l.hidden ? ' off' : '') + '">' + ICON.list + '<span class="st-name">' + esc(l.name) + '<span class="muted small">' + esc(meta) + '</span></span>' + visBtn('listVis', l.id, !l.hidden, l.name) + rowBtns('editList', l.id) + '</div>');
    }).join(''), 'list st-list');
    html += '<p class="muted small st-hint">Built-in lists can be renamed, sorted and hidden. Today and Most important are smart lists: they show tasks by date and by priority.</p>';
    html += section('Statuses', db.statuses.length, '<button class="link-btn" data-act="newStatus">+ New status</button>');
    html += sortList('statuses', 'statuses', ordered(db.statuses).map(function (s) {
      var n = s.id === 'done' ? '' : ' · ' + plural(db.tasks.filter(function (t) { return !t.done && (t.status || 'todo') === s.id; }).length, 'task');
      return sortItem(s.id, s.name, '<div class="st-row">' + dot(s.color) + '<span class="st-name">' + esc(s.name) + '<span class="muted small">' + (s.builtin ? 'Built-in' : 'Your status') + n + '</span></span>' + rowBtns('editStatus', s.id) + '</div>');
    }).join(''), 'list st-list');
    html += section('Tags', db.tags.length, '<button class="link-btn" data-act="newTag">+ New tag</button>');
    html += db.tags.length ? sortList('tags', 'tags', ordered(db.tags).map(function (g) {
      return sortItem(g.id, g.name, '<div class="st-row">' + dot(g.color) + '<span class="st-name">#' + esc(g.name) + '<span class="muted small">' + plural(sel.withTag(g.id).length, 'open task') + '</span></span>' + rowBtns('editTag', g.id) + '</div>');
    }).join(''), 'list st-list') : '<div class="empty">No tags. Add one to group tasks across lists.</div>';
    html += section('Home tiles', null, '<button class="link-btn" data-act="resetTiles">Reset</button>');
    html += '<p class="muted small st-hint">Tiles with counts on Home. Turn on the ones you want, drag to set the order. New lists appear here automatically.</p>';
    html += sortList('homeTiles', 'homeTiles', tileDefs().map(function (x) {
      return sortItem(x.key, x.label, '<label class="st-row check-line"><input type="checkbox" data-chg="tileVis" data-id="' + esc(x.key) + '"' + (x.on ? ' checked' : '') + '><span class="st-name">' + esc(x.label) + '<span class="muted small">' + ({ list: 'List', tag: 'Tag', status: 'Status', view: 'View' }[x.kind]) + ' · ' + x.n + '</span></span></label>');
    }).join(''), 'list st-list');
    html += section('Menu');
    html += '<p class="muted small st-hint">Untick what you don’t use to hide it from the ☰ menu. Hidden screens still work from links.</p><div class="card set-card">';
    DRAWER_GROUPS.forEach(function (g) {
      var items = g[1].filter(function (r) { return ROUTES[r] && r !== 'settings' && r !== 'structure'; });
      if (!items.length) return;
      html += '<div class="st-group"><div class="st-gname">' + esc(g[0]) + '</div><div class="st-checks">' + items.map(function (r) {
        return '<label class="check-row"><input type="checkbox" data-chg="menuVis" data-id="' + esc(r) + '"' + (L.menuHidden.indexOf(r) < 0 ? ' checked' : '') + '><span>' + esc(ROUTES[r].title) + '</span></label>';
      }).join('') + '</div></div>';
    });
    html += '</div>';
    var starts = ['home', 'alltasks', 'inbox', 'today', 'urgent', 'anytime', 'calendar', 'kanban', 'projects', 'notes'].concat(ordered(db.lists).filter(function (l) { return !l.builtin; }).map(listRoute));
    var newIn = [['inbox', label(LISTS, 'inbox')], ['anytime', label(LISTS, 'anytime')], ['someday', label(LISTS, 'someday')]].concat(ordered(db.lists).filter(function (l) { return !l.builtin; }).map(function (l) { return [l.id, l.name]; }));
    html += section('Pages & task rows') + '<div class="card set-card">' +
      '<label class="set-row"><span class="set-l">Open the app on</span><select data-chg="setLayout" data-k="start">' + options(starts.filter(function (r) { return ROUTES[r]; }).map(function (r) { return [r, ROUTES[r].title]; }), db.settings.start || 'home') + '</select></label>' +
      '<label class="set-row"><span class="set-l">New tasks from Home and All tasks go to</span><select data-chg="setLayout" data-k="newTaskList">' + options(newIn, L.newTaskList) + '</select></label>' +
      '<label class="set-row"><span class="set-l">All tasks: show empty lists as drop targets</span><input type="checkbox" data-chg="setLayout" data-k="emptyLists"' + (L.emptyLists ? ' checked' : '') + '></label>' +
      '<label class="set-row"><span class="set-l">Show status on task rows</span><input type="checkbox" data-chg="setLayout" data-k="rowStatus"' + (L.rowStatus ? ' checked' : '') + '></label>' +
      '<label class="set-row"><span class="set-l">Show tags on task rows</span><input type="checkbox" data-chg="setLayout" data-k="rowTags"' + (L.rowTags ? ' checked' : '') + '></label>' +
      '</div>';
    return html;
  };
  SORT_HANDLERS.lists = collHandler(function () { return db.lists; }, function () { syncMeta(); });
  SORT_HANDLERS.statuses = collHandler(function () { return db.statuses; }, function () { syncMeta(); });
  SORT_HANDLERS.tags = collHandler(function () { return db.tags; }, function () { syncMeta(); });
  SORT_HANDLERS.homeTiles = function (ids) { db.settings.layout.tiles = ids; saved(); };
  actions.resetTiles = function () { db.settings.layout.tiles = []; db.settings.layout.tileVis = {}; saved(); toast('Home tiles reset'); };
  actions.tileVis = function (el) { db.settings.layout.tileVis[el.dataset.id] = !!el.checked; db.settings.layout.tiles = tileDefs().map(function (x) { return x.key; }); save(); };
  actions.menuVis = function (el) {
    var h = db.settings.layout.menuHidden, r = el.dataset.id, i = h.indexOf(r);
    if (el.checked && i >= 0) h.splice(i, 1); else if (!el.checked && i < 0) h.push(r);
    save();
  };
  actions.setLayout = function (el) {
    var k = el.dataset.k, v = el.type === 'checkbox' ? !!el.checked : el.value;
    if (k === 'start') db.settings.start = v; else db.settings.layout[k] = v;
    save(); toast('Saved');
  };
  actions.listVis = function (el) {
    var l = listById(el.dataset.id); if (!l) return;
    if (!l.hidden && visibleLists().length <= 1) { toast('Keep at least one list visible'); return; }
    l.hidden = !l.hidden; save(); render(); toast(l.name + (l.hidden ? ' hidden' : ' shown'));
  };
  /* inputs in the settings screen act on change, not on click */
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.closest || !el.closest('#screen')) return;
    var a = el.dataset && el.dataset.chg;
    if (a && actions[a]) actions[a](el);
  });

  /* ---------- list, status and tag forms ---------- */
  function colorSelect(cur) { return '<label class="field"><span>Colour</span><select name="color">' + options(COLORS, cur || 'gray') + '</select></label>'; }
  function listForm(l) {
    var isNew = !l, L = db.settings.layout, key = l ? 'list:' + l.id : '';
    var onHome = l ? (L.tileVis[key] != null ? !!L.tileVis[key] : true) : true, inMenu = l ? L.menuHidden.indexOf(l.id) < 0 : true;
    openSheet(isNew ? 'New list' : 'Edit list', '<form data-form="list" data-id="' + esc(l ? l.id : '') + '" novalidate>' +
      '<label class="field"><span>Name</span><input name="name" value="' + esc(l ? l.name : '') + '" required maxlength="60" autofocus placeholder="e.g. Errands, Calls, Betterplace"></label>' +
      '<label class="field"><span>Sort tasks by</span><select name="sort">' + options(LIST_SORTS, (l && l.sort) || 'manual') + '</select></label>' +
      '<label class="check-row"><input type="checkbox" name="visible"' + (!l || !l.hidden ? ' checked' : '') + '><span>Show this list</span></label>' +
      '<label class="check-row"><input type="checkbox" name="home"' + (onHome ? ' checked' : '') + '><span>Tile with count on Home</span></label>' +
      '<label class="check-row"><input type="checkbox" name="menu"' + (inMenu ? ' checked' : '') + '><span>In the ☰ menu</span></label>' +
      (l && l.builtin ? '<p class="muted small">' + (l.id === 'today' ? 'Smart list: tasks dated today or earlier.' : l.id === 'urgent' ? 'Smart list: open tasks with priority Urgent.' : 'Built-in list. You can rename and hide it, not delete it.') + '</p>' : '') +
      '<p class="err" id="listErr" role="alert"></p>' +
      '<div class="actions"><button class="btn block" type="submit">' + (isNew ? 'Create list' : 'Save list') + '</button>' + (l && !l.builtin ? '<button type="button" class="btn danger block" data-act="deleteList" data-id="' + esc(l.id) + '">Delete list</button>' : '') + '</div></form>');
  }
  submitters.list = function (form) {
    var name = val(form, 'name'); if (!name) { $('#listErr').textContent = 'Give the list a name.'; return; }
    var E = form.elements, id = form.dataset.id, l = id ? listById(id) : null, isNew = !l;
    if (!l && !id) { l = { id: 'l_' + uid(), builtin: false, order: Math.max.apply(null, db.lists.map(function (x) { return x.order || 0; }).concat([0])) + 1 }; db.lists.push(l); }
    if (!l) { closeSheet(); return; }
    if (l.builtin && l.short && name !== l.name) delete l.short;
    l.name = name.slice(0, 60); l.sort = E.sort.value || 'manual';
    var wantVis = E.visible.checked;
    if (!wantVis && !l.hidden && visibleLists().length <= 1) wantVis = true;
    l.hidden = !wantVis;
    var L = db.settings.layout, mi = L.menuHidden.indexOf(l.id);
    L.tileVis['list:' + l.id] = !!E.home.checked;
    if (E.menu.checked && mi >= 0) L.menuHidden.splice(mi, 1); else if (!E.menu.checked && mi < 0) L.menuHidden.push(l.id);
    syncMeta(); save(); closeSheet();
    if (isNew) { go(l.id); toast('List created. Drag tasks into it on All tasks.'); } else { render(); toast('List saved'); }
  };
  actions.newList = function () { listForm(null); };
  actions.editList = function (el) { var l = listById(el.dataset.id); if (l) listForm(l); };
  actions.deleteList = function (el) {
    var l = listById(el.dataset.id); if (!l || l.builtin) return;
    var n = db.tasks.filter(function (t) { return t.list === l.id; }).length;
    if (!confirm('Delete the list “' + l.name + '”?' + (n ? ' Its ' + n + ' task' + (n > 1 ? 's' : '') + ' move to Inbox.' : ''))) return;
    db.tasks.forEach(function (t) { if (t.list === l.id) t.list = 'inbox'; });
    db.lists = db.lists.filter(function (x) { return x.id !== l.id; });
    var L = db.settings.layout; delete L.tileVis['list:' + l.id]; L.tiles = L.tiles.filter(function (k) { return k !== 'list:' + l.id; });
    L.menuHidden = L.menuHidden.filter(function (r) { return r !== l.id; });
    if (L.newTaskList === l.id) L.newTaskList = 'inbox';
    if (db.settings.start === l.id) db.settings.start = 'home';
    syncMeta(); save(); closeSheet(true);
    if (ui.route.name === l.id) { ui.route = { name: 'structure', id: '' }; render(true); } else render();
    toast('List deleted');
  };

  function statusForm(s) {
    var locked = s && LOCKED_STATUSES.indexOf(s.id) >= 0;
    openSheet(s ? 'Edit status' : 'New status', '<form data-form="status" data-id="' + esc(s ? s.id : '') + '" novalidate>' +
      '<label class="field"><span>Name</span><input name="name" value="' + esc(s ? s.name : '') + '" required maxlength="40" autofocus placeholder="e.g. Waiting for payment, Review"></label>' + colorSelect(s && s.color) +
      (s && s.id === 'archived' ? '<p class="muted small">Archived tasks leave every list and show only under Archive.</p>' : s && s.id === 'paused' ? '<p class="muted small">Paused tasks stay out of Today and are listed under Paused.</p>' : '') +
      (locked ? '<p class="muted small">This status is needed by the app: you can rename it, not delete it.</p>' : '') +
      '<p class="err" id="statusErr" role="alert"></p>' +
      '<div class="actions"><button class="btn block" type="submit">' + (s ? 'Save status' : 'Create status') + '</button>' + (s && !locked ? '<button type="button" class="btn danger block" data-act="deleteStatus" data-id="' + esc(s.id) + '">Delete status</button>' : '') + '</div></form>');
  }
  submitters.status = function (form) {
    var name = val(form, 'name'); if (!name) { $('#statusErr').textContent = 'Give the status a name.'; return; }
    var id = form.dataset.id, s = id ? statusById(id) : null;
    if (!s) { s = { id: 'st_' + uid(), builtin: false, order: Math.max.apply(null, db.statuses.map(function (x) { return x.order || 0; }).concat([0])) + 1 }; db.statuses.push(s); }
    s.name = name.slice(0, 40); s.color = form.elements.color.value || 'gray';
    syncMeta(); save(); closeSheet(); render(); toast('Status saved');
  };
  actions.newStatus = function () { statusForm(null); };
  actions.editStatus = function (el) { var s = statusById(el.dataset.id); if (s) statusForm(s); };
  actions.deleteStatus = function (el) {
    var s = statusById(el.dataset.id); if (!s || LOCKED_STATUSES.indexOf(s.id) >= 0) return;
    var n = db.tasks.filter(function (t) { return !t.done && t.status === s.id; }).length;
    if (!confirm('Delete the status “' + s.name + '”?' + (n ? ' Its ' + n + ' task' + (n > 1 ? 's' : '') + ' go back to ' + statusById('todo').name + '.' : ''))) return;
    db.tasks.forEach(function (t) { if (t.status === s.id) t.status = 'todo'; });
    db.statuses = db.statuses.filter(function (x) { return x.id !== s.id; });
    var r = statusRoute(s); if (r) db.settings.layout.menuHidden = db.settings.layout.menuHidden.filter(function (x) { return x !== r; });
    syncMeta(); save(); closeSheet(true);
    if (ui.route.name === r) { ui.route = { name: 'structure', id: '' }; render(true); } else render();
    toast('Status deleted');
  };

  function tagForm(g) {
    openSheet(g ? 'Edit tag' : 'New tag', '<form data-form="tag" data-id="' + esc(g ? g.id : '') + '" novalidate>' +
      '<label class="field"><span>Name</span><input name="name" value="' + esc(g ? g.name : '') + '" required maxlength="40" autofocus placeholder="e.g. Calls, Errands, Betterplace"></label>' + colorSelect(g && g.color) +
      (g && g.id === 'delegated' ? '<p class="muted small">Tasks you delegate to an assistant get this tag automatically.</p>' : '') +
      '<p class="err" id="tagErr" role="alert"></p>' +
      '<div class="actions"><button class="btn block" type="submit">' + (g ? 'Save tag' : 'Create tag') + '</button>' + (g ? '<button type="button" class="btn danger block" data-act="deleteTag" data-id="' + esc(g.id) + '">Delete tag</button>' : '') + '</div></form>');
  }
  submitters.tag = function (form) {
    var name = val(form, 'name').replace(/^#/, ''); if (!name) { $('#tagErr').textContent = 'Give the tag a name.'; return; }
    var id = form.dataset.id, g = id ? tagById(id) : null;
    if (!g && db.tags.some(function (x) { return x.name.toLowerCase() === name.toLowerCase(); })) { $('#tagErr').textContent = 'A tag with this name already exists.'; return; }
    if (!g) { g = { id: 'tg_' + uid(), builtin: false, order: Math.max.apply(null, db.tags.map(function (x) { return x.order || 0; }).concat([0])) + 1 }; db.tags.push(g); }
    g.name = name.slice(0, 40); g.color = form.elements.color.value || 'gray';
    syncMeta(); save(); closeSheet(); render(); toast('Tag saved');
  };
  actions.newTag = function () { tagForm(null); };
  actions.editTag = function (el) { var g = tagById(el.dataset.id); if (g) tagForm(g); };
  actions.deleteTag = function (el) {
    var g = tagById(el.dataset.id); if (!g) return;
    var n = db.tasks.filter(function (t) { return hasTag(t, g.id); }).length;
    if (!confirm('Delete the tag “' + g.name + '”?' + (n ? ' It is removed from ' + n + ' task' + (n > 1 ? 's' : '') + '; the tasks stay.' : ''))) return;
    db.tasks.forEach(function (t) { if (hasTag(t, g.id)) t.tags = t.tags.filter(function (x) { return x !== g.id; }); });
    db.tags = db.tags.filter(function (x) { return x.id !== g.id; });
    var r = tagRoute(g); db.settings.layout.menuHidden = db.settings.layout.menuHidden.filter(function (x) { return x !== r; });
    syncMeta(); save(); closeSheet(true);
    if (ui.route.name === r) { ui.route = { name: 'structure', id: '' }; render(true); } else render();
    toast('Tag deleted');
  };

  /* Settings links to the new screen */
  var _settings110 = screens.settings;
  screens.settings = function () {
    var h = _settings110(), link = '<button class="all-tasks-link st-link" data-go="structure"><span>' + ICON.list + 'Lists, statuses, tags, Home tiles and menu</span>' + ICON.chev + '</button>';
    var i = h.indexOf('<div class="section">');
    return i >= 0 ? h.slice(0, i) + link + h.slice(i) : h + link;
  };
  if (db) syncMeta(db);

