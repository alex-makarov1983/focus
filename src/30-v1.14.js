  /* ================= v1.14: Tomorrow / This week / This month, Ideas, life areas in the menu, calendar drag, Kanban by anything, one search-and-assistant bar ================= */
  APP_VERSION = '1.14.0';

  /* ---------- date-based smart lists ---------- */
  LIST_DEFAULTS.splice(2, 0, { id: 'tomorrow', name: 'Tomorrow', builtin: true }, { id: 'week', name: 'This week', builtin: true }, { id: 'month', name: 'This month', builtin: true });
  var SMART_DATE = ['today', 'tomorrow', 'week', 'month'];
  function weekEnd(d) { return addDays(startOfWeek(d), 6); }
  function monthEnd(d) { var p = parseYmd(d); return ymd(new Date(p.getFullYear(), p.getMonth() + 1, 0)); }
  function smartRange(id) {
    var t = today(), tm = addDays(t, 1), we = weekEnd(t), me = monthEnd(t);
    if (id === 'today') return ['', t];
    if (id === 'tomorrow') return [tm, tm];
    if (id === 'week') return [addDays(t, 2), we];
    if (id === 'month') return [addDays(we > tm ? we : tm, 1), me];
    return null;
  }
  /* the date a task gets when it is put into a date list */
  function smartDate(id) { var r = smartRange(id); if (!r) return ''; if (id === 'today') return today(); return r[0] <= r[1] ? r[0] : r[1]; }
  function inSmart(t, id) { var r = smartRange(id); return !!(t.date && r && (id === 'today' ? t.date <= r[1] : t.date >= r[0] && t.date <= r[1])); }
  sel.smart = {
    tomorrow: function () { return db.tasks.filter(function (t) { return active(t) && t.list !== 'someday' && inSmart(t, 'tomorrow'); }).sort(byDateOrder); },
    week: function () { return db.tasks.filter(function (t) { return active(t) && t.list !== 'someday' && inSmart(t, 'week'); }).sort(byDateOrder); },
    month: function () { return db.tasks.filter(function (t) { return active(t) && t.list !== 'someday' && inSmart(t, 'month'); }).sort(byDateOrder); }
  };
  function byDateOrder(a, b) { var p = (a.date || '9') + (a.time || '99'), q = (b.date || '9') + (b.time || '99'); return p < q ? -1 : p > q ? 1 : byOrder(a, b); }
  ROUTES.tomorrow = { title: 'Tomorrow', icon: ROUTES.today.icon }; ROUTES.week = { title: 'This week', icon: ROUTES.calendar.icon }; ROUTES.month = { title: 'This month', icon: ROUTES.calendar.icon };
  function smartScreen(id) {
    var l = listById(id), r = smartRange(id), name = l ? l.name : ROUTES[id].title;
    var sub = r[0] && r[0] > r[1] ? 'Nothing left in this range' : fmtDate(r[0], { full: true, dow: true }) + (r[0] !== r[1] ? ' – ' + fmtDate(r[1], { full: true, dow: true }) : '');
    return head(name, sub) + taskList(sel.smart[id](), id, 'Nothing planned here.') + addTaskBtn({ list: 'inbox', date: smartDate(id), where: name }, 'Add to ' + name);
  }
  screens.tomorrow = function () { return smartScreen('tomorrow'); };
  screens.week = function () { return smartScreen('week'); };
  screens.month = function () { return smartScreen('month'); };
  var _listForKey114 = listForKey;
  listForKey = function (key) { var k = String(key || ''); return SMART_DATE.indexOf(k) > 0 ? k : _listForKey114(k); };

  /* All tasks: where each task shows, and what moving it changes */
  sectionOf = function (t, vis) {
    var L = t.list || 'inbox', chain = [];
    if (L === 'someday' || isCustomList(L)) chain.push(L);
    if (t.priority === 'urgent') chain.push('urgent');
    SMART_DATE.forEach(function (id) { if (inSmart(t, id)) chain.push(id); });
    if (L === 'inbox') chain.push('inbox');
    chain.push('anytime');
    for (var i = 0; i < chain.length; i++) if (vis[chain[i]]) return chain[i];
    return '_other';
  };
  moveTaskToList = function (t, to) {
    var me = monthEnd(today());
    function unschedule() { if (t.date && t.date <= me) { t.date = ''; t.time = ''; t.deadline = false; } }
    if (to === 'someday' || isCustomList(to)) { t.list = to; return; }
    if (to === 'inbox' || to === 'anytime') { t.list = to; if (t.priority === 'urgent') t.priority = 'high'; unschedule(); return; }
    if (t.list === 'someday' || isCustomList(t.list)) t.list = 'inbox';
    if (to === 'urgent') { t.priority = 'urgent'; return; }
    if (SMART_DATE.indexOf(to) >= 0) { t.date = smartDate(to); if (t.priority === 'urgent') t.priority = 'high'; }
  };

  /* ---------- Ideas list; life areas get a menu and pages ---------- */
  var _normalize114 = normalize;
  normalize = function (d) {
    d = _normalize114(d);
    var L = d.settings.layout;
    if (!L.v114) {
      if (!byId(d.lists, 'l_ideas')) d.lists.push({ id: 'l_ideas', name: 'Ideas', builtin: false, order: 999 });
      var seq = ['inbox', 'today', 'tomorrow', 'week', 'month', 'urgent', 'anytime', 'someday'];
      var rest = ordered(d.lists).filter(function (l) { return seq.indexOf(l.id) < 0; });
      seq.map(function (id) { return byId(d.lists, id); }).filter(Boolean).concat(rest).forEach(function (l, i) { l.order = i + 1; });
      L.v114 = true;
    }
    syncMeta(d);
    return d;
  };
  ROUTES.lifeareas = { title: 'Areas', icon: 'status' };
  DRAWER_SUB.lifeareas = 'Health, family, business, wealth…';
  var sphereRoutes = [];
  var _syncMeta114 = syncMeta;
  syncMeta = function (d) {
    d = d || db; _syncMeta114(d);
    if (!d || !d.spheres) return;
    sphereRoutes.forEach(function (r) { delete ROUTES[r]; delete screens[r]; });
    sphereRoutes = [];
    ordered(d.spheres).forEach(function (x) { var r = 'sphere_' + x.id; ROUTES[r] = { title: x.name, icon: 'status' }; screens[r] = function () { return sphereScreen(x.id); }; sphereRoutes.push(r); });
    var g = DRAWER_GROUPS.filter(function (x) { return x[0] === 'Areas'; })[0];
    if (!g) { var at = DRAWER_GROUPS.map(function (x) { return x[0]; }).indexOf('Areas & projects'); g = ['Areas', []]; DRAWER_GROUPS.splice(at >= 0 ? at + 1 : 1, 0, g); }
    g[1].length = 0; g[1].push('lifeareas'); Array.prototype.push.apply(g[1], sphereRoutes);
    /* date lists in the menu after Today */
    var g0 = DRAWER_GROUPS[0][1];
    ['month', 'week', 'tomorrow'].forEach(function (r) { if (g0.indexOf(r) < 0) { var i = g0.indexOf('today'); g0.splice(i >= 0 ? i + 1 : 1, 0, r); } });
    ['tomorrow', 'week', 'month'].forEach(function (id) { var l = byId(d.lists, id); if (l) ROUTES[id].title = l.name; });
    if (DRAWER_GROUPS.some(function (x) { return x[1].indexOf('search') >= 0; }) === false) { var v = DRAWER_GROUPS.filter(function (x) { return x[0] === 'Views'; })[0]; if (v) v[1].unshift('search'); }
    /* every section has a shortcut on Home */
    var all = [];
    DRAWER_GROUPS.forEach(function (x) { x[1].forEach(function (r) { if (r !== 'home' && ROUTES[r] && dynRoutes.indexOf(r) < 0 && sphereRoutes.indexOf(r) < 0 && all.indexOf(r) < 0) all.push(r); }); });
    HOME_LINKS.length = 0; Array.prototype.push.apply(HOME_LINKS, all);
  };
  function sphereOpen(id) { return db.tasks.filter(function (t) { return isOpen(t) && t.sphere === id; }); }
  screens.lifeareas = function () {
    return head('Areas', 'Your life areas. Every task and note can belong to one.', '<button class="tiny-btn" data-go="structure">Edit</button>') + '<div class="list">' + ordered(db.spheres).map(function (x) {
      var n = sphereOpen(x.id).length, nn = db.notes.filter(function (o) { return o.sphere === x.id; }).length;
      return '<button class="area-row" data-go="sphere_' + esc(x.id) + '"><span class="ar-name">' + esc(x.name) + '</span><span class="muted small">' + esc(x.desc || '') + '</span><span class="ar-n">' + n + ' task' + (n === 1 ? '' : 's') + (nn ? ' · ' + nn + ' note' + (nn === 1 ? '' : 's') : '') + '</span></button>';
    }).join('') + '</div>';
  };
  function sphereScreen(id) {
    var x = byId(db.spheres, id); if (!x) return head('Area') + '<div class="empty">This area was deleted.</div>';
    var ts = sphereOpen(id).sort(byDateOrder), notes = db.notes.filter(function (o) { return o.sphere === id; });
    var html = head(x.name, esc(x.desc || ''));
    html += section('Tasks', ts.length) + taskList(ts, 'sphere-' + id, 'No open tasks in this area.', { sortable: false, showDate: true });
    html += addTaskBtn({ list: 'inbox', sphere: id, where: x.name }, 'Add to ' + x.name);
    html += section('Notes', notes.length, '<button class="link-btn" data-act="newSphereNote" data-id="' + esc(id) + '">+ Note</button>') + (notes.length ? '<div class="list">' + notes.map(function (o) { return '<button class="area-row" data-go="note" data-id="' + esc(o.id) + '"><span class="ar-name">' + esc(o.title || 'Untitled') + '</span><span class="muted small">' + esc(String(o.body || '').slice(0, 90)) + '</span></button>'; }).join('') + '</div>' : '<div class="empty">No notes in this area.</div>');
    return html;
  }
  actions.newSphereNote = function (el) { newNote({}); var n = db.notes[db.notes.length - 1]; if (n) { n.sphere = el.dataset.id; save(); } };

  /* ---------- new tasks: Inbox by default, at the bottom (of a section line, if you add there) ---------- */
  var _addCtx114 = addCtx;
  addCtx = function () {
    var r = ui.route.name;
    if (SMART_DATE.indexOf(r) > 0) return { list: 'inbox', date: smartDate(r), where: ROUTES[r].title };
    if (r.indexOf('sphere_') === 0 && byId(db.spheres, r.slice(7))) return { list: 'inbox', sphere: r.slice(7), where: ROUTES[r].title };
    var c = _addCtx114(); if (c.list === 'anytime' && r !== 'anytime') c.list = 'inbox'; return c;
  };
  function sectionEndOrder(hid) {
    var items = sel.inbox().map(function (t) { return { id: t.id, o: t.order }; }).concat(db.headings.map(function (h) { return { id: h.id, o: h.order, h: true }; })).sort(function (a, b) { return a.o - b.o; });
    var i = items.map(function (x) { return x.id; }).indexOf(hid); if (i < 0) return maxOrder() + 1;
    var j = i + 1; while (j < items.length && !items[j].h) j++;
    if (j >= items.length) return maxOrder() + 1;
    return (items[j - 1].o + items[j].o) / 2;
  }
  function placeNewInbox(t, section) { if (t && t.list === 'inbox') { t.order = section ? sectionEndOrder(section) : maxOrder() + 1; } }
  var _quickCreate114 = quickCreate;
  quickCreate = function (title, c) {
    c = c || {};
    var t = _quickCreate114(title, c);
    if (c.sphere && byId(db.spheres, c.sphere)) t.sphere = c.sphere;
    placeNewInbox(t, c.section); save();
    return t;
  };
  var _taskForm114 = taskForm;
  taskForm = function (t, ctx) {
    ctx = ctx || {};
    _taskForm114(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form) return;
    if (!t && ctx.section) form.dataset.section = ctx.section;
    var L = form.elements.list;
    if (L && !L.querySelector('option[value="_tomorrow"]')) {
      var after = L.querySelector('option[value="_today"]');
      [['_tomorrow', 'tomorrow'], ['_week', 'week'], ['_month', 'month']].reverse().forEach(function (x) {
        var o = document.createElement('option'); o.value = x[0]; o.textContent = (listById(x[1]) || {}).name || ROUTES[x[1]].title;
        if (after) L.insertBefore(o, after.nextSibling); else L.appendChild(o);
      });
    }
  };
  var _submitTask114 = submitters.task;
  submitters.task = function (form) {
    var E = form.elements, isNew = !form.dataset.id;
    if (!form.dataset.id && !form.dataset.preId) form.dataset.preId = uid();
    var id = form.dataset.id || form.dataset.preId, before = task(id);
    var pick = E.list ? E.list.value : '';
    var smart = { _today: 'today', _tomorrow: 'tomorrow', _week: 'week', _month: 'month' }[pick];
    if (smart) {
      var keep = before && before.list !== 'someday' ? before.list : 'inbox';
      if (E.list.querySelector('option[value="' + keep + '"]')) E.list.value = keep; else E.list.value = 'inbox';
      if (E.date && (!E.date.value || !before || !inSmart({ date: E.date.value }, smart))) E.date.value = smartDate(smart);
    }
    _submitTask114(form);
    var t = task(form.dataset.id || form.dataset.preId || id); if (!t) return;
    if (isNew) { placeNewInbox(t, form.dataset.section); save(); render(); }
  };
  headingRow = function (h) {
    return '<div class="heading-row" data-sort-item="' + esc(h.id) + '"><button class="grip" data-drag aria-label="Drag section ' + esc(h.title) + '">' + ICON.grip + '</button><button class="heading-btn" data-act="editHeading" data-id="' + esc(h.id) + '"><span>' + esc(h.title) + '</span></button>' +
      '<button class="tiny-btn sec-add" data-act="addToSection" data-id="' + esc(h.id) + '" aria-label="Add a task to ' + esc(h.title) + '">+ Task</button></div>';
  };
  actions.addToSection = function (el) { taskForm(null, { list: 'inbox', section: el.dataset.id }); };

  /* ---------- Kanban by type, project, area, status, list, priority, location, delegated ---------- */
  var KB = [['status', 'Status'], ['priority', 'Priority'], ['list', 'List'], ['area', 'Type'], ['sphere', 'Area'], ['project', 'Project'], ['location', 'Location'], ['delegated', 'Delegated']];
  var _kanbanCols114 = kanbanCols, _kanbanMatch114 = kanbanMatch, _applyKanban114 = applyKanbanKey;
  kanbanCols = function () {
    var by = ui.kanbanBy;
    if (by === 'area') return areasList().concat([['_none', 'No type']]);
    if (by === 'list') return LISTS.slice();
    if (by === 'sphere') return ordered(db.spheres).map(function (x) { return [x.id, x.name]; }).concat([['_none', 'No area']]);
    if (by === 'location') return ordered(db.locations).map(function (x) { return [x.id, x.name]; }).concat([['_none', 'Anywhere']]);
    if (by === 'delegated') return db.settings.assistants.map(function (n) { return [n, n]; }).concat([['_none', 'Not delegated']]);
    return _kanbanCols114();
  };
  kanbanMatch = function (t, key) {
    var by = ui.kanbanBy;
    if (['list', 'sphere', 'location', 'delegated'].indexOf(by) < 0) return _kanbanMatch114(t, key);
    if (!isOpen(t)) return false;
    var v = by === 'list' ? (t.list || 'inbox') : by === 'sphere' ? t.sphere : by === 'location' ? t.location : t.delegatedTo;
    return (v || '_none') === key;
  };
  applyKanbanKey = function (t, key) {
    var by = ui.kanbanBy, v = key === '_none' ? '' : key;
    if (by === 'list') t.list = key;
    else if (by === 'sphere') t.sphere = v;
    else if (by === 'location') t.location = v;
    else if (by === 'delegated') t.delegatedTo = v;
    else _applyKanban114(t, key);
  };
  var _kanban114 = screens.kanban;
  screens.kanban = function () {
    var h = _kanban114(), by = ui.kanbanBy;
    var seg = '<div class="seg seg-scroll" role="group" aria-label="Group by">' + KB.map(function (x) { return '<button data-act="kanbanBy" data-v="' + x[0] + '" aria-pressed="' + (by === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    return h.replace(/<div class="seg" role="group" aria-label="Group by">[\s\S]*?<\/div>/, seg);
  };

  /* ---------- calendar: drag tasks to another day (month, week) or time (day); add from every day ---------- */
  function calRow(t) {
    var r = taskRow(t, { sortable: false, showDate: false, showTime: true });
    var g = '<button class="grip cal-grip" data-cal-drag="' + esc(t.id) + '" aria-label="Drag ' + esc(t.title) + ' to another day">' + ICON.grip + '</button>';
    return r.replace('<span style="width:12px"></span>', g);
  }
  function calList(ts, empty) { return ts.length ? '<div class="list">' + ts.map(calRow).join('') + '</div>' : '<div class="empty">' + esc(empty) + '</div>'; }
  function addOn(d) { return '<button class="link-btn" data-act="newTask" data-ctx="' + esc(JSON.stringify({ list: 'inbox', date: d, where: fmtDate(d, { full: true }) })) + '">+ Task</button>'; }
  calMonth = function (d) {
    var pd = parseYmd(d), first = new Date(pd.getFullYear(), pd.getMonth(), 1), start = startOfWeek(ymd(first)), t = today();
    var counts = {}; db.tasks.forEach(function (x) { if (x.date && isOpen(x)) counts[x.date] = (counts[x.date] || 0) + 1; });
    var cells = '';
    for (var i = 0; i < 42; i++) {
      var cd = addDays(start, i), c = parseYmd(cd);
      if (i >= 35 && c.getMonth() !== pd.getMonth()) break;
      var n = Math.min(counts[cd] || 0, 3), dots = '';
      for (var k = 0; k < n; k++) dots += '<i></i>';
      cells += '<button class="day-cell' + (c.getMonth() !== pd.getMonth() ? ' other' : '') + (cd === t ? ' today' : '') + '" data-act="calPick" data-date="' + cd + '" data-cal-drop="' + cd + '" aria-pressed="' + (cd === d) + '" aria-label="' + esc(fmtDate(cd, { full: true, dow: true })) + (counts[cd] ? ', ' + counts[cd] + ' tasks' : '') + '">' + c.getDate() + '<span class="dots">' + dots + '</span></button>';
    }
    var html = '<div class="card month"><div class="dow">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="days">' + cells + '</div></div>';
    var ts = sel.onDate(d);
    html += '<p class="muted small cal-hint">Drag ⋮⋮ onto another day to move a task.</p>';
    html += section(fmtDate(d, { dow: true }), ts.length, addOn(d) + '<button class="link-btn" data-act="calView" data-v="day">Day view</button>');
    return html + calList(ts, 'No tasks on this day.') + addTaskBtn({ list: 'inbox', date: d }, 'Add task on ' + fmtDate(d, { full: true }));
  };
  calWeek = function (d) {
    var ws = startOfWeek(d), t = today(), html = '<p class="muted small cal-hint">Drag ⋮⋮ onto another day to move a task.</p>';
    for (var i = 0; i < 7; i++) {
      var cd = addDays(ws, i), ts = sel.onDate(cd);
      html += '<div class="week-day' + (cd === t ? ' is-today' : '') + '" data-cal-drop="' + cd + '"><div class="wd-head"><button data-act="openDay" data-date="' + cd + '">' + esc(fmtDate(cd, { dow: true, full: true })) + '</button><span class="muted small">' + (ts.length ? ts.length + ' tasks' : '') + '</span>' + addOn(cd) + '</div>' +
        (ts.length ? calList(ts, '') : '<div class="empty" style="padding:10px">Free</div>') + '</div>';
    }
    return html;
  };
  calDay = function (d) {
    var ts = sel.onDate(d), allDay = ts.filter(function (x) { return !x.time; }), timed = ts.filter(function (x) { return x.time; });
    var html = '<div class="cal-jump"><span class="cal-drop-day" data-cal-drop="' + addDays(d, -1) + '">‹ ' + esc(fmtDate(addDays(d, -1), { dow: true })) + '</span><span class="muted small">Drag ⋮⋮ to a time, or here to another day</span><span class="cal-drop-day" data-cal-drop="' + addDays(d, 1) + '">' + esc(fmtDate(addDays(d, 1), { dow: true })) + ' ›</span></div>';
    html += section('All day', allDay.length, addOn(d)) + '<div data-cal-drop="' + d + '" data-cal-time="">' + calList(allDay, 'No all-day tasks.') + '</div>';
    html += section('Schedule', timed.length);
    var minH = 7, maxH = 21;
    timed.forEach(function (x) { var h = parseInt(x.time, 10); if (h < minH) minH = h; if (h > maxH) maxH = h; });
    var rows = '';
    for (var h = minH; h <= maxH; h++) {
      var inHour = timed.filter(function (x) { return parseInt(x.time, 10) === h; });
      rows += '<div class="hour" data-cal-drop="' + d + '" data-cal-time="' + pad(h) + ':00"><span class="h">' + pad(h) + ':00</span><div class="slot">' + inHour.map(function (x) {
        return '<div class="tblock-wrap"><button class="grip cal-grip" data-cal-drag="' + esc(x.id) + '" aria-label="Drag ' + esc(x.title) + '">' + ICON.grip + '</button><button class="tblock' + (x.done ? ' done' : '') + '" data-act="editTask" data-id="' + esc(x.id) + '"><div class="t">' + esc(x.time) + '</div>' + esc(x.title) + '</button></div>';
      }).join('') + '</div></div>';
    }
    html += '<div class="card timeline">' + rows + '</div>';
    return html + addTaskBtn({ list: 'inbox', date: d }, 'Add task on ' + fmtDate(d, { full: true }));
  };
  /* a small drag engine of its own: a floating label follows the finger, the day or hour under it lights up */
  var cdrag = null;
  function calTarget(x, y) { var el = document.elementFromPoint(x, y); return el ? el.closest('[data-cal-drop]') : null; }
  document.addEventListener('pointerdown', function (e) {
    var g = e.target.closest && e.target.closest('[data-cal-drag]'); if (!g || (e.button && e.button !== 0)) return;
    var t = task(g.dataset.calDrag); if (!t) return;
    e.preventDefault();
    var ghost = document.createElement('div'); ghost.className = 'cal-ghost'; ghost.textContent = t.title; document.body.appendChild(ghost);
    cdrag = { id: t.id, pid: e.pointerId, ghost: ghost, over: null };
    try { g.setPointerCapture(e.pointerId); } catch (err) { /* old browser */ }
    moveGhost(e.clientX, e.clientY); document.body.classList.add('cal-dragging');
  });
  function moveGhost(x, y) {
    if (!cdrag) return;
    cdrag.ghost.style.transform = 'translate(' + (x + 12) + 'px,' + (y - 18) + 'px)';
    var over = calTarget(x, y);
    if (over !== cdrag.over) { if (cdrag.over) cdrag.over.classList.remove('cal-over'); if (over) over.classList.add('cal-over'); cdrag.over = over; }
  }
  document.addEventListener('pointermove', function (e) { if (cdrag && e.pointerId === cdrag.pid) { e.preventDefault(); moveGhost(e.clientX, e.clientY); } }, { passive: false });
  function endCal(e, cancel) {
    if (!cdrag || (e && e.pointerId !== cdrag.pid)) return;
    var c = cdrag; cdrag = null; document.body.classList.remove('cal-dragging'); c.ghost.remove(); if (c.over) c.over.classList.remove('cal-over');
    var target = cancel ? null : (e ? calTarget(e.clientX, e.clientY) : null), t = task(c.id);
    if (!target || !t) return;
    var nd = target.dataset.calDrop, tm = target.hasAttribute('data-cal-time') ? target.dataset.calTime : null;
    if (nd === t.date && (tm === null || tm === t.time)) return;
    var snap = { date: t.date, time: t.time };
    t.date = nd; if (tm !== null) t.time = tm;
    save(); render();
    toast('Moved to ' + fmtDate(nd, { full: true, dow: true }) + (tm ? ' ' + tm : ''), 'Undo', function () { var x = task(c.id); if (x) { x.date = snap.date; x.time = snap.time; save(); render(); } });
    _suppressClick = { t: Date.now(), x: e.clientX, y: e.clientY };
  }
  /* the release of a drag can turn into a click on the day under it; swallow only that one */
  var _suppressClick = null;
  document.addEventListener('pointerup', function (e) { endCal(e, false); });
  document.addEventListener('pointercancel', function (e) { endCal(e, true); });
  document.addEventListener('click', function (e) {
    var sc = _suppressClick; if (!sc) return;
    _suppressClick = null;
    if (Date.now() - sc.t < 600 && Math.abs(e.clientX - sc.x) < 12 && Math.abs(e.clientY - sc.y) < 12) { e.stopPropagation(); e.preventDefault(); }
  }, true);

  /* ---------- Home: one bar for search and the assistant; Today shows date and time; compact ---------- */
  STANDALONE.unshift(['omni-wrap', 'ai', 'Search & assistant']);
  function nowLabel() { var n = new Date(); return fmtDate(today(), { dow: true, full: true }) + ' · ' + pad(n.getHours()) + ':' + pad(n.getMinutes()); }
  var _homeInner114 = _home112;
  _home112 = function () {
    var h = _homeInner114();
    h = h.replace(/<button class="home-search"[\s\S]*?<\/button>/, '');
    var omni = '<form class="omni" data-form="omni" novalidate autocomplete="off" role="search">' + ICON.search +
      '<input id="omniIn" name="q" type="search" enterkeyhint="send" placeholder="Search, or tell me: task, note, expense…" aria-label="Search or tell the assistant" value="' + esc(ui.omniQ || '') + '">' +
      '<button type="button" class="ai-bar omni-ai" data-act="openAssistant" aria-label="Open the assistant">' + ICON.spark + '</button>' +
      '<button type="button" class="ai-mic" data-act="voiceAssistant" aria-label="Speak to the assistant">' + ICON.mic + '</button></form><div id="omniResults" class="omni-results"></div>';
    var chips = (h.match(/<div class="ai-chips">[\s\S]*?<\/div>/) || [''])[0];
    h = h.replace(/<div class="ai-bar2">[\s\S]*?<\/button><\/div>/, '').replace(chips, '');
    /* the bar goes first, right under the title */
    var ph = h.indexOf('<div class="page-head"'), phEnd = ph >= 0 ? h.indexOf('</div></div>', ph) + 12 : 0;
    h = h.slice(0, phEnd) + '<div class="omni-wrap">' + omni + '</div>' + chips + h.slice(phEnd);
    h = h.replace('<h2>Today’s focus</h2>', '<h2>Today’s focus</h2><span class="fc-now" id="fcNow">' + esc(nowLabel()) + '</span>');
    return h;
  };
  setInterval(function () { var el = document.getElementById('fcNow'); if (el) el.textContent = nowLabel(); }, 20000);
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'omniIn') return;
    ui.omniQ = e.target.value; ui.searchQ = e.target.value;
    var box = $('#omniResults'); if (box) box.innerHTML = e.target.value.trim().length >= 2 ? searchResultsHtml() : '';
  });
  submitters.omni = function (form) {
    var text = val(form, 'q'); ui.omniQ = '';
    assistantSheet();
    var ta = $('#aiText'); if (ta && text) { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); }
  };
  var _openAssistant114 = actions.openAssistant;
  actions.openAssistant = function (el) {
    var q = $('#omniIn'), text = q ? q.value.trim() : '';
    _openAssistant114(el);
    var ta = $('#aiText'); if (ta && text) { ta.value = text; ta.dispatchEvent(new Event('input', { bubbles: true })); }
  };

  /* a trip's page shows the trip's name in the top bar (and the browser tab), not just “Trip” */
  var _routeTitle114 = routeTitle;
  routeTitle = function (r) {
    if (r.name === 'trip') { var tr = byId(db.trips, r.id); return tr && tr.title ? tr.title : 'Trip'; }
    return _routeTitle114(r);
  };

  /* ---------- currency converter ---------- */
  var CONV = ['USD', 'EUR', 'RUB', 'IDR', 'AUD', 'USDT', 'BTC'];
  function convResult(form) {
    var m = readCache('focus.fx2'), per = m && m.per, a = parseFloat(String(form.elements.amount.value).replace(',', '.')), f = form.elements.from.value, to = form.elements.to.value, out = $('#convOut');
    if (!out) return;
    if (!per || !per[f] || !per[to]) { out.textContent = 'Rates load when you are online.'; return; }
    if (!(a >= 0)) { out.textContent = '—'; return; }
    var v = a / per[f] * per[to], dp = to === 'BTC' ? 8 : v >= 100 ? 0 : 2;
    out.textContent = (Math.round(v * Math.pow(10, dp)) / Math.pow(10, dp)).toLocaleString('en-US', { maximumFractionDigits: dp }) + ' ' + to;
  }
  actions.openConverter = function () {
    var S = db.settings, f = S.convFrom || 'USD', to = S.convTo || 'RUB';
    openSheet('Converter', '<form data-form="converter" novalidate><label class="field"><span>Amount</span><input name="amount" inputmode="decimal" value="' + esc(S.convAmount || '100') + '" autofocus></label>' +
      '<div class="fields2"><label class="field"><span>From</span><select name="from">' + options(CONV.map(function (c) { return [c, c]; }), f) + '</select></label>' +
      '<label class="field"><span>To</span><select name="to">' + options(CONV.map(function (c) { return [c, c]; }), to) + '</select></label></div>' +
      '<div class="btn-row"><button type="button" class="tiny-btn" data-act="convSwap">⇄ Swap</button></div><p class="conv-out" id="convOut" aria-live="polite">…</p><p class="muted small">Rates from CoinGecko via USDT, refreshed every 30 minutes.</p></form>');
    var form = $('#sheet form[data-form=converter]');
    refreshFx2().then(function () { convResult(form); }).catch(function () { convResult(form); });
    convResult(form);
  };
  actions.convSwap = function () { var form = $('#sheet form[data-form=converter]'); if (!form) return; var E = form.elements, x = E.from.value; E.from.value = E.to.value; E.to.value = x; convResult(form); };
  ['input', 'change'].forEach(function (ev) {
    document.addEventListener(ev, function (e) {
      var form = e.target.closest && e.target.closest('form[data-form=converter]'); if (!form) return;
      var E = form.elements; db.settings.convFrom = E.from.value; db.settings.convTo = E.to.value; db.settings.convAmount = E.amount.value; convResult(form);
    });
  });
  submitters.converter = function (form) { convResult(form); save(); closeSheet(); };
  if (db) syncMeta(db);

