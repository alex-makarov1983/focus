  /* ================= v1.10: lists, statuses and tags you manage; drag tasks between lists; Home list tiles; structure settings ================= */
  APP_VERSION = '1.10.0'; /* 1.11 is set below */

  ICON.tag = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12.6V4.5a1 1 0 0 1 1-1h8.1l8 8a1.4 1.4 0 0 1 0 2l-7.1 7.1a1.4 1.4 0 0 1-2 0z"/><circle cx="8.2" cy="8.2" r="1.4"/></svg>';
  ICON.list = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M9 6.5h11M9 12h11M9 17.5h11"/><circle cx="4.5" cy="6.5" r="1.1"/><circle cx="4.5" cy="12" r="1.1"/><circle cx="4.5" cy="17.5" r="1.1"/></svg>';
  ICON.archive = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4" width="17" height="4.5" rx="1.2"/><path d="M5 8.5V19a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V8.5M10 12.5h4"/></svg>';
  ICON.status = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 3.5a8.5 8.5 0 0 1 0 17z" fill="currentColor" stroke="none"/></svg>';
  ICON.eye = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M2.5 12S6 5.5 12 5.5 21.5 12 21.5 12 18 18.5 12 18.5 2.5 12 2.5 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  ICON.eyeOff = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 4l16 16M10 5.7A9.8 9.8 0 0 1 12 5.5c6 0 9.5 6.5 9.5 6.5a17 17 0 0 1-2.7 3.4M6.6 7.4A16 16 0 0 0 2.5 12S6 18.5 12 18.5c1.6 0 3-.4 4.3-1.1M9.9 10a3 3 0 0 0 4.1 4.1"/></svg>';

  var LIST_DEFAULTS = [
    { id: 'inbox', name: 'Inbox', builtin: true },
    { id: 'today', name: 'Today', builtin: true },
    { id: 'urgent', name: 'Most important & Urgent', short: 'Most important', builtin: true },
    { id: 'anytime', name: 'Anytime', builtin: true },
    { id: 'someday', name: 'Someday', builtin: true }
  ];
  var STATUS_DEFAULTS = [
    { id: 'todo', name: 'Not started', color: 'gray', builtin: true },
    { id: 'doing', name: 'In progress', color: 'blue', builtin: true },
    { id: 'followup', name: 'Follow-up', color: 'purple', builtin: true },
    { id: 'paused', name: 'Paused', color: 'orange', builtin: true },
    { id: 'done', name: 'Done', color: 'green', builtin: true },
    { id: 'archived', name: 'Archive', color: 'gray', builtin: true }
  ];
  var TAG_DEFAULTS = [
    { id: 'moscow', name: 'Moscow', color: 'red' },
    { id: 'bali', name: 'Bali', color: 'green' },
    { id: 'usa', name: 'USA', color: 'blue' }
  ];
  var LOCKED_STATUSES = ['todo', 'done'];
  var COLORS = [['gray', 'Gray'], ['blue', 'Blue'], ['green', 'Green'], ['orange', 'Orange'], ['red', 'Red'], ['purple', 'Purple'], ['teal', 'Teal'], ['pink', 'Pink']];
  var LIST_SORTS = [['manual', 'My order (drag)'], ['date', 'Date'], ['priority', 'Priority'], ['title', 'Title A–Z'], ['newest', 'Newest first']];
  var STATUS_ROUTES = { followup: 'followup', paused: 'paused', archived: 'archive' };
  var TAG_ROUTES = {};

  function plural(n, w) { return n + ' ' + w + (n === 1 ? '' : 's'); }
  function isCustomList(id) { return /^l_/.test(id || ''); }
  function listById(id) { return byId(db.lists, id); }
  function tagById(id) { return byId(db.tags, id); }
  function statusById(id) { return byId(db.statuses, id); }
  function hasTag(t, id) { return Array.isArray(t.tags) && t.tags.indexOf(id) >= 0; }
  function addTag(t, id) { if (!Array.isArray(t.tags)) t.tags = []; if (t.tags.indexOf(id) < 0 && (!db || !db.tags || tagById(id))) t.tags.push(id); }
  function ordered(arr) { return arr.slice().sort(function (a, b) { return (a.order || 0) - (b.order || 0); }); }
  function listRoute(l) { return l.id; }
  function tagRoute(g) { return TAG_ROUTES[g.id] || 'tag_' + g.id; }
  function statusRoute(s) { return STATUS_ROUTES[s.id] || (s.id === 'todo' || s.id === 'done' ? '' : 'status_' + s.id); }

  /* ---------- data: lists, statuses, tags (top-level id lists, so cloud sync merges them item by item) ---------- */
  function seedColl(defs) { return defs.map(function (x, i) { return Object.assign({ order: i + 1 }, x); }); }
  function syncTask(t, d) {
    if (!Array.isArray(t.tags)) t.tags = [];
    var tagOk = function (id) { return !!byId(d.tags, id); };
    if (t.status === 'waiting') t.status = byId(d.statuses, 'followup') ? 'followup' : 'todo';
    if (!t.done && t.status !== 'done' && !byId(d.statuses, t.status)) t.status = 'todo';
    if (t.tags.length) t.tags = t.tags.filter(function (id, i, a) { return tagOk(id) && a.indexOf(id) === i; });
    if (t.list && t.list !== 'inbox' && t.list !== 'anytime' && t.list !== 'someday' && !byId(d.lists, t.list)) t.list = 'inbox';
  }
  function normalize19(d) {
    if (!Array.isArray(d.lists) || !d.lists.length) d.lists = seedColl(LIST_DEFAULTS);
    LIST_DEFAULTS.forEach(function (x, i) { if (!byId(d.lists, x.id)) d.lists.push(Object.assign({ order: i + 1 }, x)); });
    if (!Array.isArray(d.statuses) || !d.statuses.length) d.statuses = seedColl(STATUS_DEFAULTS);
    LOCKED_STATUSES.forEach(function (id) { if (!byId(d.statuses, id)) d.statuses.unshift(Object.assign({ order: 0 }, byId(STATUS_DEFAULTS, id))); });
    if (!Array.isArray(d.tags)) d.tags = seedColl(TAG_DEFAULTS);
    var S = d.settings;
    if (!S.layout || typeof S.layout !== 'object') S.layout = {};
    if (!S.layout.v111) migrate111(d);
    if (!S.layout || typeof S.layout !== 'object') S.layout = {};
    var L = S.layout;
    if (!Array.isArray(L.tiles)) L.tiles = [];
    if (!L.tileVis || typeof L.tileVis !== 'object') L.tileVis = {};
    if (!Array.isArray(L.menuHidden)) L.menuHidden = [];
    if (L.emptyLists == null) L.emptyLists = true;
    if (L.rowTags == null) L.rowTags = true;
    if (L.rowStatus == null) L.rowStatus = true;
    if (!L.newTaskList) L.newTaskList = 'inbox';
    d.tasks.forEach(function (t) { syncTask(t, d); });
    syncMeta(d);
    return d;
  }
  var _normalize110 = normalize;
  normalize = function (d) { return normalize19(_normalize110(d)); };
  /* 1.11: Follow-up is a status again, Delegated is the "Delegated to" field, tags start as Moscow, Bali, USA, and there is a Backlog list. Runs once per data set. */
  function migrate111(d) {
    var L = d.settings.layout;
    if (!byId(d.statuses, 'followup')) {
      var doing = byId(d.statuses, 'doing'), at = doing ? (doing.order || 0) + 0.5 : 1.5;
      d.statuses.push({ id: 'followup', name: 'Follow-up', color: 'purple', builtin: true, order: at });
    }
    /* built-in statuses in the order Not started, In progress, Follow-up, Paused, Done, Archive; your own keep their place after them */
    var seq = ['todo', 'doing', 'followup', 'paused', 'done', 'archived'];
    seq.forEach(function (id, i) { var x = byId(d.statuses, id); if (x) x.order = i + 1; });
    d.statuses.forEach(function (x) { if (seq.indexOf(x.id) < 0) x.order = 10 + (x.order || 0); });
    var oldTags = d.tags.filter(function (g) { return g.builtin && (g.id === 'followup' || g.id === 'delegated'); }).map(function (g) { return g.id; });
    d.tasks.forEach(function (t) {
      if (!Array.isArray(t.tags)) return;
      if (t.tags.indexOf('followup') >= 0 && oldTags.indexOf('followup') >= 0 && !t.done && (!t.status || t.status === 'todo' || t.status === 'doing' || t.status === 'waiting')) t.status = 'followup';
      t.tags = t.tags.filter(function (id) { return oldTags.indexOf(id) < 0; });
    });
    d.tags = d.tags.filter(function (g) { return oldTags.indexOf(g.id) < 0; });
    TAG_DEFAULTS.forEach(function (x) { if (!byId(d.tags, x.id) && !d.tags.some(function (g) { return g.name.toLowerCase() === x.name.toLowerCase(); })) d.tags.push(Object.assign({ order: d.tags.length + 1 }, x)); });
    if (!byId(d.lists, 'l_backlog')) d.lists.push({ id: 'l_backlog', name: 'Backlog', builtin: false, order: Math.max.apply(null, d.lists.map(function (l) { return l.order || 0; }).concat([0])) + 1 });
    if (Array.isArray(L.tiles)) L.tiles = L.tiles.map(function (k) { return k === 'tag:followup' ? 'status:followup' : k === 'tag:delegated' ? 'delegated' : k; });
    if (L.tileVis) { if ('tag:followup' in L.tileVis) { L.tileVis['status:followup'] = L.tileVis['tag:followup']; delete L.tileVis['tag:followup']; } if ('tag:delegated' in L.tileVis) { L.tileVis.delegated = L.tileVis['tag:delegated']; delete L.tileVis['tag:delegated']; } }
    L.v111 = true;
  }

  /* Keep the app's constant tables, routes and menu in step with the lists, statuses and tags in the data. */
  var dynRoutes = [];
  function syncMeta(d) {
    d = d || db; if (!d || !d.lists) return;
    var custom = ordered(d.lists).filter(function (l) { return !l.builtin; });
    LISTS.length = 0;
    LISTS.push(['inbox', (byId(d.lists, 'inbox') || {}).name || 'Inbox'], ['anytime', (byId(d.lists, 'anytime') || {}).name || 'Anytime'], ['someday', (byId(d.lists, 'someday') || {}).name || 'Someday']);
    custom.forEach(function (l) { LISTS.push([l.id, l.name]); });
    STATUSES.length = 0;
    ordered(d.statuses).forEach(function (s) { STATUSES.push([s.id, s.name]); });
    dynRoutes.forEach(function (r) { delete ROUTES[r]; delete screens[r]; });
    dynRoutes = [];
    function reg(key, title, icon, fn) { ROUTES[key] = { title: title, icon: icon }; screens[key] = fn; dynRoutes.push(key); }
    custom.forEach(function (l) { reg(l.id, l.name, 'list', function () { return customListScreen(l.id); }); });
    ordered(d.tags).forEach(function (g) { if (!TAG_ROUTES[g.id]) reg('tag_' + g.id, g.name, 'tag', function () { return tagScreen(g.id); }); });
    ordered(d.statuses).forEach(function (s) { var r = statusRoute(s); if (r && !STATUS_ROUTES[s.id]) reg(r, s.name, 'status', function () { return statusScreen(s.id); }); });
    LIST_DEFAULTS.forEach(function (x) { var l = byId(d.lists, x.id); if (l && ROUTES[x.id]) ROUTES[x.id].title = l.name; });
    Object.keys(TAG_ROUTES).forEach(function (id) { var g = byId(d.tags, id); if (g) ROUTES[TAG_ROUTES[id]].title = g.name; });
    var ps = byId(d.statuses, 'paused'); if (ps) ROUTES.paused.title = ps.name;
    var fu = byId(d.statuses, 'followup'); if (fu) ROUTES.followup.title = fu.name;
    var ar = byId(d.statuses, 'archived'); ROUTES.archive.title = ar ? ar.name : 'Archive';
    /* menu: custom lists after the built-in lists, tags after Delegated, statuses after Paused, Archive after Done */
    var g0 = DRAWER_GROUPS[0][1];
    for (var i = g0.length - 1; i >= 0; i--) if (dynRoutes.indexOf(g0[i]) >= 0 || g0[i] === 'archive') g0.splice(i, 1);
    function after(anchor, keys) { var at = g0.indexOf(anchor); if (at < 0) at = g0.length - 1; Array.prototype.splice.apply(g0, [at + 1, 0].concat(keys)); }
    after('someday', custom.map(listRoute));
    after(g0.indexOf('delegated') >= 0 ? 'delegated' : 'someday', ordered(d.tags).filter(function (g) { return !TAG_ROUTES[g.id]; }).map(tagRoute));
    after(g0.indexOf('paused') >= 0 ? 'paused' : 'someday', ordered(d.statuses).map(statusRoute).filter(function (r) { return r && dynRoutes.indexOf(r) >= 0; }));
    if (byId(d.statuses, 'archived')) after(g0.indexOf('logbook') >= 0 ? 'logbook' : 'paused', ['archive']);
  }
  ROUTES.archive = { title: 'Archive', icon: 'archive' };
  ROUTES.structure = { title: 'Lists, tags & layout', icon: 'list' };
  DRAWER_GROUPS[DRAWER_GROUPS.length - 1][1].splice(1, 0, 'structure');
  DRAWER_SUB.structure = 'Lists, statuses, tags, Home, menu';

  /* every save keeps tags consistent with the older fields (Follow-up status, Delegated to) */
  var _save110 = save;
  save = function () { if (db && db.tasks && db.tags) db.tasks.forEach(function (t) { syncTask(t, db); }); _save110(); };

  /* ---------- selectors ---------- */
  isOpen = function (t) { return !t.done && t.status !== 'archived'; };
  sel.waiting = function () { return db.tasks.filter(function (t) { return isOpen(t) && (t.status === 'followup' || t.status === 'waiting'); }).sort(byOrder); };
  sel.delegatedAll = function () { return db.tasks.filter(function (t) { return isOpen(t) && (hasTag(t, 'delegated') || t.delegatedTo); }); };
  sel.archived = function () { return db.tasks.filter(function (t) { return !t.done && t.status === 'archived'; }).sort(byOrder); };
  sel.inList = function (id) { return db.tasks.filter(function (t) { return active(t) && t.list === id; }).sort(byOrder); };
  sel.withTag = function (id) { return db.tasks.filter(function (t) { return isOpen(t) && hasTag(t, id); }).sort(byOrder); };
  sel.withStatus = function (id) { return db.tasks.filter(function (t) { return !t.done && t.status === id; }).sort(byOrder); };
  var _setStatus110 = setTaskStatus;
  setTaskStatus = function (t, s) {
    if (s === 'waiting') s = statusById('followup') ? 'followup' : 'todo';
    _setStatus110(t, s);
  };
  var _quickCreate110 = quickCreate;
  quickCreate = function (title, c) {
    c = c || {};
    var t = _quickCreate110(title, c);
    if (Array.isArray(c.tags) && c.tags.length) { c.tags.forEach(function (id) { addTag(t, id); }); save(); }
    return t;
  };

  /* ---------- per-list sorting ---------- */
  var PRANK = { urgent: 0, high: 1, medium: 2, low: 3 };
  function sortTasks(xs, how) {
    var a = xs.slice();
    if (how === 'date') a.sort(function (x, y) { var p = (x.date || '9999') + (x.time || '99'), q = (y.date || '9999') + (y.time || '99'); return p < q ? -1 : p > q ? 1 : byOrder(x, y); });
    else if (how === 'priority') a.sort(function (x, y) { return (PRANK[x.priority] - PRANK[y.priority]) || byOrder(x, y); });
    else if (how === 'title') a.sort(function (x, y) { return String(x.title).localeCompare(String(y.title)); });
    else if (how === 'newest') a.sort(function (x, y) { return (y.createdAt || 0) - (x.createdAt || 0); });
    return a;
  }
  function listForKey(key) {
    var k = String(key || '');
    var m = { inbox: 'inbox', today: 'today', 'today-over': 'today', urgent: 'urgent', anytime: 'anytime', someday: 'someday' }[k];
    if (m) return m;
    if (k.indexOf('list-') === 0) return k.slice(5);
    return '';
  }
  var _taskList110 = taskList;
  taskList = function (tasks, key, emptyText, opts) {
    var l = listForKey(key) && listById(listForKey(key));
    if (l && l.sort && l.sort !== 'manual') { tasks = sortTasks(tasks, l.sort); opts = Object.assign({}, opts || {}, { sortable: false }); }
    return _taskList110(tasks, key, emptyText, opts);
  };
  var _inbox110 = screens.inbox;
  screens.inbox = function () {
    var l = listById('inbox');
    if (!l || !l.sort || l.sort === 'manual') return _inbox110();
    return head(l.name, 'Sorted by ' + label(LIST_SORTS, l.sort).toLowerCase() + '. Change it in Lists, tags & layout.') + taskList(sel.inbox(), 'inbox', 'Inbox is empty.') + addTaskBtn({});
  };

  /* ---------- screens for custom lists, tags, statuses, Archive ---------- */
  function customListScreen(id) {
    var l = listById(id); if (!l) return head('List') + '<div class="empty">This list was deleted.</div>';
    var xs = sel.inList(id), dn = db.tasks.filter(function (t) { return t.list === id && t.done && t.completedAt === today(); });
    var html = head(l.name, xs.length + ' open' + (l.sort && l.sort !== 'manual' ? ' · sorted by ' + label(LIST_SORTS, l.sort).toLowerCase() : ''), '<button class="tiny-btn" data-act="editList" data-id="' + esc(id) + '">Edit list</button>');
    html += taskList(xs, 'list-' + id, 'No tasks in this list yet.');
    var paused = db.tasks.filter(function (t) { return isOpen(t) && t.list === id && t.status === 'paused'; });
    if (paused.length) html += section(ROUTES.paused.title, paused.length) + taskList(paused, 'list-paused-' + id, '', { sortable: false });
    if (dn.length) html += section('Done today', dn.length) + '<div class="list">' + dn.map(function (t) { return taskRow(t, { sortable: false }); }).join('') + '</div>';
    return html + addTaskBtn({ list: id, where: l.name }, 'Add to ' + l.name);
  }
  function tagScreen(id) {
    var g = tagById(id); if (!g) return head('Tag') + '<div class="empty">This tag was deleted.</div>';
    var xs = sel.withTag(id);
    return head(g.name, 'Open tasks tagged ' + esc(g.name), '<button class="tiny-btn" data-act="editTag" data-id="' + esc(id) + '">Edit tag</button>') + taskList(xs, 'tag-' + id, 'No open tasks with this tag.', { sortable: false }) + addTaskBtn({ tags: [id], where: g.name }, 'Add task tagged ' + g.name);
  }
  function statusScreen(id) {
    var s = statusById(id); if (!s) return head('Status') + '<div class="empty">This status was deleted.</div>';
    var xs = sel.withStatus(id);
    return head(s.name, 'Tasks with this status', '<button class="tiny-btn" data-act="editStatus" data-id="' + esc(id) + '">Edit status</button>') + taskList(xs, 'status-' + id, 'No tasks with this status.', { sortable: false }) + addTaskBtn({ status: id, where: s.name }, 'Add task');
  }
  screens.archive = function () {
    var xs = sel.archived(), s = statusById('archived');
    return head(s ? s.name : 'Archive', 'Kept for reference, hidden from every list. Change the status to bring a task back.') + taskList(xs, 'archive', 'Nothing archived.', { sortable: false });
  };
  var _delegated110 = screens.delegated;
  screens.delegated = function () {
    var h = _delegated110(), xs = db.tasks.filter(function (t) { return isOpen(t) && !t.delegatedTo && hasTag(t, 'delegated'); }).sort(byOrder);
    if (!xs.length) return h;
    var add = section('Tagged ' + ((tagById('delegated') || {}).name || 'Delegated'), xs.length) + taskList(xs, 'deleg-tag', '');
    var k = h.lastIndexOf('<button class="link-btn" style="margin-top:10px" data-go="settings">');
    return k > 0 ? h.slice(0, k) + add + h.slice(k) : h + add;
  };

  /* ---------- where a new task goes ---------- */
  var _addCtx110 = addCtx;
  addCtx = function () {
    var r = ui.route, c;
    if (isCustomList(r.name) && listById(r.name)) return { list: r.name, where: listById(r.name).name };
    if (r.name.indexOf('tag_') === 0 && tagById(r.name.slice(4))) return { list: 'anytime', tags: [r.name.slice(4)], where: tagById(r.name.slice(4)).name };
    if (r.name.indexOf('status_') === 0 && statusById(r.name.slice(7))) return { list: 'anytime', status: r.name.slice(7), where: statusById(r.name.slice(7)).name };
    c = _addCtx110();
    if (r.name === 'followup') c.status = 'followup';
    if (c.list === 'inbox' && !c.project && !c.date && db.settings.layout.newTaskList !== 'inbox' && (r.name === 'home' || r.name === 'alltasks')) {
      var nl = db.settings.layout.newTaskList;
      if (nl === 'anytime' || nl === 'someday' || listById(nl)) { c.list = nl; c.where = (listById(nl) || {}).name || label(LISTS, nl); }
    }
    return c;
  };

  /* ---------- task rows: status and tag chips ---------- */
  var _taskMeta110 = taskMeta;
  taskMeta = function (t, opts) {
    var h = _taskMeta110(t, opts).replace('<span class="chip accent">In progress</span>', '').replace('<span class="chip accent">Follow-up</span>', '');
    var L = db.settings.layout, extra = '';
    if (L.rowStatus && !t.done && t.status && t.status !== 'todo') { var s = statusById(t.status); if (s) extra += '<span class="chip tg tg-' + esc(s.color || 'gray') + '">' + esc(s.name) + '</span>'; }
    if (L.rowTags && t.tags && t.tags.length) t.tags.forEach(function (id) {
      if (id === 'delegated' && t.delegatedTo) return;
      var g = tagById(id); if (g) extra += '<span class="chip tg tg-' + esc(g.color || 'gray') + '">#' + esc(g.name) + '</span>';
    });
    return extra ? h.replace(/<\/span>$/, extra + '</span>') : h;
  };

  /* ---------- task form: tags ---------- */
  function tagPickerHtml(chosen) {
    var tags = ordered(db.tags);
    return '<div class="field tag-field"><span>Tags</span><div class="tag-pick">' + (tags.length ? tags.map(function (g) {
      return '<label class="tag-chip tg tg-' + esc(g.color || 'gray') + '"><input type="checkbox" name="tag" value="' + esc(g.id) + '"' + (chosen.indexOf(g.id) >= 0 ? ' checked' : '') + '><span>' + esc(g.name) + '</span></label>';
    }).join('') : '<span class="muted small">No tags yet. Create them in ☰ → Lists, tags &amp; layout.</span>') + '</div></div>';
  }
  var _taskForm110 = taskForm;
  taskForm = function (t, ctx) {
    ctx = ctx || {};
    _taskForm110(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form || form.querySelector('.tag-pick')) return;
    var chosen = t ? (t.tags || []).slice() : (ctx.tags || []).slice();
    if (!t && ctx.status === 'waiting') ctx.status = 'followup';
    var st = form.elements.status, anchor = st ? (st.closest('.fields2') || st.closest('.field')) : null;
    if (anchor) anchor.insertAdjacentHTML('afterend', tagPickerHtml(chosen));
    if (!t && ctx.status && st && statusById(ctx.status)) st.value = ctx.status;
  };
  var _submitTask110 = submitters.task;
  submitters.task = function (form) {
    var picker = form.querySelector('.tag-pick');
    if (!form.dataset.id && !form.dataset.preId) form.dataset.preId = uid();
    var id = form.dataset.id || form.dataset.preId, before = task(id);
    var hadDeleg = before ? hasTag(before, 'delegated') : false, origTo = before ? before.delegatedTo || '' : '';
    var chosen = picker ? $all('input[name=tag]', form).filter(function (c) { return c.checked; }).map(function (c) { return c.value; }) : null;
    _submitTask110(form);
    var t = task(form.dataset.id || form.dataset.preId || id); if (!t || !chosen) return;
    if (hadDeleg && chosen.indexOf('delegated') < 0 && (t.delegatedTo || '') === origTo) t.delegatedTo = '';
    t.tags = chosen.filter(function (x) { return tagById(x); });
    save(); if (!sheetOpen()) render();
  };

  /* ---------- All tasks: every list, drag a task from one list to another ---------- */
  function visibleLists() { return ordered(db.lists).filter(function (l) { return !l.hidden; }); }
  function sectionOf(t, vis) {
    var L = t.list || 'inbox', chain = [];
    if (L === 'inbox' || L === 'someday' || isCustomList(L)) chain.push(L);
    if (t.priority === 'urgent') chain.push('urgent');
    if (t.date && t.date <= today()) chain.push('today');
    chain.push('anytime');
    for (var i = 0; i < chain.length; i++) if (vis[chain[i]]) return chain[i];
    return '_other';
  }
  screens.alltasks = function () {
    var all = sel.allOpen(), lists = visibleLists(), vis = {}, groups = {};
    lists.forEach(function (l) { vis[l.id] = 1; groups[l.id] = []; });
    groups._other = [];
    all.forEach(function (t) { groups[sectionOf(t, vis)].push(t); });
    var html = head('All tasks', all.length + ' open · ' + sel.doneToday().length + ' done today · drag ⋮⋮ to move between lists');
    html += addTaskBtn({});
    var showEmpty = db.settings.layout.emptyLists !== false;
    lists.concat(groups._other.length ? [{ id: '_other', name: 'Other' }] : []).forEach(function (l) {
      var xs = l.sort && l.sort !== 'manual' ? sortTasks(groups[l.id], l.sort) : groups[l.id].sort(byOrder);
      if (!xs.length && !showEmpty) return;
      html += section(l.name, xs.length, l.id === '_other' ? '' : '<button class="link-btn" data-go="' + esc(l.id) + '">Open</button>');
      html += '<div class="list drop-list" data-sort-list="all:' + esc(l.id) + '" data-sort-group="alllists">' + xs.map(function (t) { return taskRow(t, { showDate: true }); }).join('') + '<div class="drop-empty">Drop a task here</div></div>';
    });
    if (!all.length) html += '<div class="empty">No open tasks. Nice.</div>';
    return html;
  };
  placeItem = function () {
    var under = document.elementFromPoint(drag.x, drag.y); if (!under) return;
    var list = under.closest('[data-sort-list]');
    if (!list || list.dataset.sortGroup !== drag.group) return;
    if (drag.group !== 'kanban' && drag.group !== 'alllists' && list !== drag.from) return;
    var grid = list.dataset.sortAxis === 'grid';
    var kids = Array.prototype.filter.call(list.children, function (c) { return c.hasAttribute('data-sort-item') && c !== drag.item; });
    var before = null;
    for (var i = 0; i < kids.length; i++) {
      var r = kids[i].getBoundingClientRect();
      if (grid ? (drag.y < r.top || (drag.y <= r.bottom && drag.x < r.left + r.width / 2)) : drag.y < r.top + r.height / 2) { before = kids[i]; break; }
    }
    if (!before) before = list.querySelector(':scope > .drop-empty');
    if (before) { if (drag.item.nextSibling !== before || drag.item.parentElement !== list) list.insertBefore(drag.item, before); }
    else if (list.lastElementChild !== drag.item) list.appendChild(drag.item);
  };
  function moveTaskToList(t, to) {
    var td = today(), keepList = t.list === 'anytime' ? 'anytime' : 'anytime';
    if (to === 'inbox' || to === 'someday' || isCustomList(to)) { t.list = to; return; }
    if (to === 'anytime') {
      t.list = 'anytime';
      if (t.priority === 'urgent') t.priority = 'high';
      if (t.date && t.date <= td) { t.date = ''; t.time = ''; t.deadline = false; }
      return;
    }
    if (t.list === 'inbox' || t.list === 'someday' || isCustomList(t.list)) t.list = keepList;
    if (to === 'today') { t.date = td; if (t.priority === 'urgent') t.priority = 'high'; }
    if (to === 'urgent') t.priority = 'urgent';
  }
  var lastDrag19 = null;
  var _endDrag110 = endDrag;
  endDrag = function (e, cancelled) {
    if (drag && (!e || e.pointerId === drag.pid) && drag.group === 'alllists') lastDrag19 = { id: drag.id, from: drag.from };
    _endDrag110(e, cancelled);
  };
  SORT_HANDLERS.alllists = function (ids, list) {
    var d = lastDrag19; lastDrag19 = null;
    var to = list.dataset.sortList.slice(4), from = d && d.from ? d.from.dataset.sortList.slice(4) : to;
    var t = d && task(d.id);
    if (t && to !== from && to !== '_other') {
      var snap = clone(t);
      moveTaskToList(t, to);
      reorderIds(ids); save(); render();
      var l = listById(to);
      toast('Moved to ' + (l ? l.name : to), 'Undo', function () { var x = task(snap.id); if (x) { Object.keys(snap).forEach(function (k) { x[k] = snap[k]; }); save(); render(); } });
      return;
    }
    reorderIds(ids); save(); render();
  };

  /* ---------- Home: a tile with the count for every list, tag and status you want there ---------- */
  function tileDefs() {
    var out = [], imp = sel.urgent();
    var counts = { inbox: sel.inbox().length, today: sel.today().length, urgent: imp.length, anytime: sel.anytime().length, someday: sel.someday().length };
    ordered(db.lists).forEach(function (l) {
      if (l.hidden) return;
      out.push({ key: 'list:' + l.id, route: l.id, label: l.short || l.name, n: l.builtin ? (counts[l.id] != null ? counts[l.id] : sel.smart && sel.smart[l.id] ? sel.smart[l.id]().length : 0) : sel.inList(l.id).length, cls: l.id === 'urgent' && imp.length ? 'alert' : '', kind: 'list', def: true });
    });
    ordered(db.tags).forEach(function (g) { out.push({ key: 'tag:' + g.id, route: tagRoute(g), label: '#' + g.name, n: sel.withTag(g.id).length, kind: 'tag', def: false }); });
    ordered(db.statuses).forEach(function (s) {
      var r = statusRoute(s); if (!r) return;
      out.push({ key: 'status:' + s.id, route: r, label: s.name, n: s.id === 'archived' ? sel.archived().length : s.id === 'followup' ? sel.waiting().length : sel.withStatus(s.id).length, kind: 'status', def: s.id === 'paused' || s.id === 'followup' });
    });
    out.push({ key: 'delegated', route: 'delegated', label: ROUTES.delegated.title, n: sel.delegatedAll().length, kind: 'view', def: true });
    out.push({ key: 'done', route: 'logbook', label: (statusById('done') || {}).name || 'Done', n: sel.doneToday().length, kind: 'view', def: true });
    out.push({ key: 'all', route: 'alltasks', label: 'All', n: sel.allOpen().length, kind: 'view', def: true });
    out.push({ key: 'upcoming', route: 'upcoming', label: ROUTES.upcoming.title, n: sel.upcoming().length, kind: 'view', def: false });
    out.push({ key: 'deadlines', route: 'deadlines', label: ROUTES.deadlines.title, n: sel.deadlines().length, kind: 'view', def: false });
    /* order: saved order first; new lists go after the last list, anything else at the end */
    var saved = db.settings.layout.tiles, keys = out.map(function (x) { return x.key; });
    var order = saved.filter(function (k) { return keys.indexOf(k) >= 0; });
    var defaultOrder = ['list:inbox', 'list:today', 'list:tomorrow', 'list:week', 'list:month', 'list:urgent', 'list:anytime', 'list:someday'];
    out.forEach(function (x) {
      if (order.indexOf(x.key) >= 0) return;
      if (!saved.length) { order.push(x.key); return; }
      if (x.kind === 'list') {
        var lastList = -1; order.forEach(function (k, i) { if (k.indexOf('list:') === 0) lastList = i; });
        order.splice(lastList + 1, 0, x.key);
      } else order.push(x.key);
    });
    if (!saved.length) {
      var rank = function (k) { var i = defaultOrder.indexOf(k); if (i >= 0) return i; if (k.indexOf('list:') === 0) return 8; return { 'status:followup': 9, delegated: 10, 'status:paused': 11, done: 12, all: 13 }[k] || 20; };
      order.sort(function (a, b) { return rank(a) - rank(b) || keys.indexOf(a) - keys.indexOf(b); });
    }
    var vis = db.settings.layout.tileVis;
    return order.map(function (k) { var x = out[keys.indexOf(k)]; x.on = vis[k] != null ? !!vis[k] : x.def; return x; });
  }
  function homeTilesHtml() {
    var xs = tileDefs().filter(function (x) { return x.on; });
    if (!xs.length) return '';
    return '<div class="tiles eight list-tiles" style="margin-top:14px">' + xs.map(function (x) {
      return '<button class="tile' + (x.cls ? ' ' + x.cls : '') + '" data-go="' + esc(x.route) + '" data-tile="' + esc(x.key) + '"><div class="l">' + esc(x.label) + (x.sub ? ' <span class="tile-sub">' + esc(x.sub) + '</span>' : '') + '</div><div class="n">' + x.n + '</div></button>';
    }).join('') + '</div>';
  }
  var _home110 = screens.home;
  screens.home = function () {
    var h = _home110(), i = h.indexOf('<div class="tiles eight"');
    if (i < 0) return h;
    var end = h.indexOf('</button></div>', i); if (end < 0) return h;
    end += 15;
    if (h.substr(end, 30) === '<button class="all-tasks-link"') end = h.indexOf('</button>', end) + 9;
    return h.slice(0, i) + homeTilesHtml() + h.slice(end);
  };

  /* ---------- menu: counts for new entries, hide what you don't use ---------- */
  var _renderDrawer110 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer110();
    var nav = $('#drawerNav'); if (!nav) return;
    function badge(route, n) {
      var a = nav.querySelector('.nav-link[data-go="' + route + '"]'); if (!a) return;
      var b = a.querySelector('.badge');
      if (!n) { if (b) b.remove(); return; }
      if (b) b.textContent = n; else a.insertAdjacentHTML('beforeend', '<span class="badge">' + n + '</span>');
    }
    ordered(db.lists).forEach(function (l) { if (!l.builtin) badge(l.id, sel.inList(l.id).length); });
    ordered(db.tags).forEach(function (g) { badge(tagRoute(g), sel.withTag(g.id).length); });
    badge('delegated', sel.delegatedAll().length);
    ordered(db.statuses).forEach(function (s) { var r = statusRoute(s); if (r && r !== 'archive') badge(r, sel.withStatus(s.id).length); });
    var hidden = db.settings.layout.menuHidden.slice();
    db.lists.forEach(function (l) { if (l.hidden) hidden.push(l.id); });
    if (!statusById('followup')) hidden.push('followup');
    if (!statusById('paused')) hidden.push('paused');
    hidden.forEach(function (r) { $all('.nav-link[data-go="' + r + '"]', nav).forEach(function (a) { if (a.getAttribute('aria-current') !== 'page') a.remove(); }); });
  };

  /* builtin list renamed: the page title follows */
  var _render110 = render;
  render = function (rs) {
    if (!ROUTES[ui.route.name]) ui.route = { name: 'home', id: '' };
    _render110(rs);
    var r = ui.route.name, name = '';
    var l = listById(r); if (l && l.builtin) name = l.name;
    if (r === 'followup') name = (statusById('followup') || {}).name || '';
    if (r === 'areas') name = 'Types';
    if (r === 'paused') name = (statusById('paused') || {}).name || '';
    var h1 = name && $('#screen .page-head h1');
    if (h1 && h1.textContent !== name) h1.textContent = name;
  };

