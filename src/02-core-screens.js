  /* ================= task rendering ================= */
  function priorityChip(p) { return '<span class="chip ' + esc(p) + '">' + esc(label(PRIORITIES, p)) + '</span>'; }
  function taskMeta(t, opts) {
    opts = opts || {};
    var bits = [];
    bits.push(priorityChip(t.priority));
    var p = t.project && project(t.project);
    if (p) bits.push('<span>' + esc(p.name) + '</span>');
    else if (taskArea(t)) bits.push('<span>' + esc(label(areasList(), taskArea(t))) + '</span>');
    if (t.date && opts.showDate !== false) {
      var od = !t.done && t.date < today();
      bits.push('<span class="chip' + (od ? ' overdue' : '') + '">' + esc(fmtDate(t.date)) + (t.time ? ' ' + esc(t.time) : '') + '</span>');
    } else if (t.time && opts.showTime) bits.push('<span class="chip">' + esc(t.time) + '</span>');
    if (t.status === 'waiting' && !t.done) bits.push('<span class="chip accent">Follow-up</span>');
    if (t.status === 'doing' && !t.done) bits.push('<span class="chip accent">In progress</span>');
    if (t.repeat) bits.push('<span title="Repeats">↻ ' + esc(label(REPEATS, t.repeat).replace('Every ', '')) + '</span>');
    if (t.subtasks && t.subtasks.length) {
      var dn = t.subtasks.filter(function (s) { return s.done; }).length;
      bits.push('<span>' + dn + '/' + t.subtasks.length + '</span>');
    }
    if (t.done && t.completedAt && opts.showCompleted) bits.push('<span>Done ' + esc(fmtDate(t.completedAt)) + '</span>');
    return '<span class="meta">' + bits.join('') + '</span>';
  }
  function taskRow(t, opts) {
    opts = opts || {};
    var sortable = opts.sortable !== false && !t.done;
    return '<div class="task' + (t.done ? ' done' : '') + '" data-sort-item="' + esc(t.id) + '">' +
      (sortable ? '<button class="grip" data-drag aria-label="Drag to reorder ' + esc(t.title) + '">' + ICON.grip + '</button>' : '<span style="width:12px"></span>') +
      '<button class="check p-' + esc(t.priority) + '" role="checkbox" aria-checked="' + (t.done ? 'true' : 'false') + '" data-act="toggleTask" data-id="' + esc(t.id) + '" aria-label="Complete ' + esc(t.title) + '"><span class="box">' + ICON.tick + '</span></button>' +
      '<button class="task-body" data-act="editTask" data-id="' + esc(t.id) + '"><span class="task-title">' + esc(t.title) + '</span>' + taskMeta(t, opts) + '</button>' +
      '</div>';
  }
  function taskList(tasks, key, emptyText, opts) {
    if (!tasks.length) return '<div class="empty">' + esc(emptyText) + '</div>';
    return '<div class="list" data-sort-list="' + esc(key) + '" data-sort-group="tasks">' + tasks.map(function (t) { return taskRow(t, opts); }).join('') + '</div>';
  }
  function head(title, sub, right) {
    return '<div class="page-head"><div><h1>' + esc(title) + '</h1>' + (sub ? '<div class="sub">' + sub + '</div>' : '') + '</div>' + (right || '') + '</div>';
  }
  function section(title, count, right) {
    return '<div class="section"><h2>' + esc(title) + (count != null ? '<span class="count">' + count + '</span>' : '') + '</h2>' + (right || '') + '</div>';
  }
  function addTaskBtn(ctx, text) {
    return '<button class="btn ghost block" style="margin-top:12px" data-act="newTask" data-ctx="' + esc(JSON.stringify(ctx || {})) + '">+ ' + esc(text || 'Add task') + '</button>';
  }

  /* ================= screens ================= */
  var screens = {};

  screens.home = function () {
    var d = new Date();
    var t = today();
    var todays = sel.today(), inbox = sel.inbox(), overdue = sel.overdue(), waiting = sel.waiting();
    var top = db.tasks.filter(function (x) {
      return isOpen(x) && x.list !== 'someday' && (x.priority === 'urgent' || x.priority === 'high') && (!x.date || x.date <= addDays(t, 2));
    }).sort(function (a, b) { return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || ((a.date || '9') < (b.date || '9') ? -1 : 1); }).slice(0, 5);
    var timed = sel.onDate(t).filter(function (x) { return x.time; });
    var html = head('Home', esc(DOW[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate()));
    html += '<div class="tiles">' +
      tile('today', 'Today', todays.length) + tile('inbox', 'Inbox', inbox.length) +
      tile('today', 'Overdue', overdue.length, overdue.length > 0) + tile('kanban', 'Waiting on others', waiting.length) + '</div>';
    html += section('Top priorities', top.length);
    html += taskList(top, 'home-top', 'No urgent or high-priority tasks. Nice.', { sortable: false });
    html += section('Daily planner', null, '<button class="link-btn" data-go="calendar">View calendar</button>');
    if (timed.length) {
      html += '<div class="card pad stack">' + timed.map(function (x) {
        return '<button class="tblock' + (x.done ? ' done' : '') + '" data-act="editTask" data-id="' + esc(x.id) + '"><div class="t">' + esc(x.time) + '</div>' + esc(x.title) + '</button>';
      }).join('') + '</div>';
    } else html += '<div class="empty">Nothing scheduled with a time today.</div>';
    html += section('Money this month', null, '<button class="link-btn" data-go="finance">Open</button>');
    var sums = financeSums(t.slice(0, 7), 'month');
    var curs = Object.keys(sums);
    if (!curs.length) html += '<div class="empty">No income or expenses this month.</div>';
    curs.forEach(function (c) {
      var s = sums[c]; var bal = s.income.actual - s.expense.actual;
      html += '<div class="card pad" style="margin-bottom:10px"><div class="row between"><span class="muted">Actual balance · ' + esc(c) + '</span><strong class="money ' + (bal >= 0 ? 'pos' : 'neg') + '">' + esc(fmtMoney(bal, c)) + '</strong></div>' +
        '<div class="row between small" style="margin-top:6px"><span class="muted">Spent ' + esc(fmtMoney(s.expense.actual, c)) + ' of ' + esc(fmtMoney(s.expense.planned, c)) + ' planned</span></div></div>';
    });
    return html;
  };
  function tile(route, l, n, alert) {
    return '<button class="tile' + (alert ? ' alert' : '') + '" data-go="' + route + '"><div class="l">' + esc(l) + '</div><div class="n">' + n + '</div></button>';
  }

  screens.inbox = function () {
    var ts = sel.inbox();
    return head('Inbox', 'New tasks land here until you assign a list.') +
      taskList(ts, 'inbox', 'Inbox is empty. Tap + to capture a task.') + addTaskBtn({}, 'Add to Inbox');
  };
  screens.today = function () {
    var t = today();
    var all = sel.today();
    var over = all.filter(function (x) { return x.date < t; });
    var now = all.filter(function (x) { return x.date === t; });
    var html = head('Today', esc(fmtDate(t, { full: true, dow: true })));
    if (over.length) html += section('Overdue', over.length) + taskList(over, 'today-over', '');
    html += section(over.length ? 'Due today' : 'Focus today', now.length) + taskList(now, 'today', 'Nothing planned for today.');
    var w = sel.waiting();
    if (w.length) html += section('Follow-up', w.length) + taskList(w, 'waiting', '', { sortable: false });
    return html + addTaskBtn({ list: 'anytime', date: t }, 'Add task for today');
  };
  screens.upcoming = function () {
    var t = today(); var all = sel.upcoming(); var html = head('Upcoming', 'Next 14 days');
    var end = addDays(t, 14); var any = false;
    for (var i = 1; i <= 14; i++) {
      var d = addDays(t, i);
      var ts = all.filter(function (x) { return x.date === d; });
      if (!ts.length) continue;
      any = true;
      html += section(fmtDate(d, { dow: true }), ts.length) + taskList(ts, 'up-' + d, '', { showDate: false, showTime: true });
    }
    var later = all.filter(function (x) { return x.date > end; });
    if (later.length) { any = true; html += section('Later', later.length) + taskList(later, 'up-later', '', { sortable: false }); }
    if (!any) html += '<div class="empty">Nothing scheduled in the next two weeks.</div>';
    return html + addTaskBtn({ list: 'anytime', date: addDays(t, 1) }, 'Add task for tomorrow');
  };
  screens.anytime = function () {
    return head('Anytime', 'Active tasks with no date.') + taskList(sel.anytime(), 'anytime', 'No undated active tasks.') + addTaskBtn({ list: 'anytime' }, 'Add to Anytime');
  };
  screens.someday = function () {
    return head('Someday', 'Ideas and tasks for later.') + taskList(sel.someday(), 'someday', 'Nothing parked for someday.') + addTaskBtn({ list: 'someday' }, 'Add to Someday');
  };
  screens.logbook = function () {
    var q = ui.logQuery.trim().toLowerCase();
    var ts = sel.logbook().filter(function (t) { return !q || t.title.toLowerCase().indexOf(q) >= 0; });
    return head('Logbook', 'Completed tasks. Tap the box to restore.') +
      '<input class="input search" type="search" placeholder="Search completed tasks" data-input="logQuery" value="' + esc(ui.logQuery) + '" aria-label="Search completed tasks">' +
      taskList(ts, 'logbook', q ? 'No completed tasks match.' : 'Completed tasks will appear here.', { sortable: false, showCompleted: true });
  };

  /* ----- calendar ----- */
  screens.calendar = function () {
    var v = ui.calView, d = ui.calDate, label2;
    var pd = parseYmd(d);
    if (v === 'month') label2 = MONTHS[pd.getMonth()] + ' ' + pd.getFullYear();
    else if (v === 'week') { var ws = startOfWeek(d); label2 = fmtDate(ws, { full: true }) + ' – ' + fmtDate(addDays(ws, 6), { full: true }); }
    else label2 = fmtDate(d, { full: true, dow: true });
    var html = head('Calendar');
    html += '<div class="seg" role="group" aria-label="Calendar view">' +
      [['month', 'Month'], ['week', 'Week'], ['day', 'Day']].map(function (x) { return '<button data-act="calView" data-v="' + x[0] + '" aria-pressed="' + (v === x[0]) + '">' + x[1] + '</button>'; }).join('') + '</div>';
    html += '<div class="cal-nav"><button class="icon-btn" data-act="calShift" data-n="-1" aria-label="Previous">‹</button><span class="label" id="calLabel">' + esc(label2) + '</span><button class="icon-btn" data-act="calShift" data-n="1" aria-label="Next">›</button><button class="tiny-btn" data-act="calToday">Today</button></div>';
    if (v === 'month') html += calMonth(d);
    else if (v === 'week') html += calWeek(d);
    else html += calDay(d);
    return html;
  };
  function calMonth(d) {
    var pd = parseYmd(d); var first = new Date(pd.getFullYear(), pd.getMonth(), 1);
    var start = startOfWeek(ymd(first)); var t = today();
    var counts = {}; db.tasks.forEach(function (x) { if (x.date && !x.done) counts[x.date] = (counts[x.date] || 0) + 1; });
    var cells = '';
    for (var i = 0; i < 42; i++) {
      var cd = addDays(start, i); var c = parseYmd(cd);
      if (i >= 35 && c.getMonth() !== pd.getMonth()) break;
      var n = Math.min(counts[cd] || 0, 3), dots = '';
      for (var k = 0; k < n; k++) dots += '<i></i>';
      cells += '<button class="day-cell' + (c.getMonth() !== pd.getMonth() ? ' other' : '') + (cd === t ? ' today' : '') + '" data-act="calPick" data-date="' + cd + '" aria-pressed="' + (cd === d) + '" aria-label="' + esc(fmtDate(cd, { full: true, dow: true })) + (counts[cd] ? ', ' + counts[cd] + ' tasks' : '') + '">' + c.getDate() + '<span class="dots">' + dots + '</span></button>';
    }
    var html = '<div class="card month"><div class="dow">' + ['M', 'T', 'W', 'T', 'F', 'S', 'S'].map(function (x) { return '<span>' + x + '</span>'; }).join('') + '</div><div class="days">' + cells + '</div></div>';
    var ts = sel.onDate(d);
    html += section(fmtDate(d, { dow: true }), ts.length, '<button class="link-btn" data-act="calView" data-v="day">Day view</button>');
    html += taskList(ts, 'cal-' + d, 'No tasks on this day.', { sortable: false, showDate: false, showTime: true });
    return html + addTaskBtn({ list: 'anytime', date: d }, 'Add task on ' + fmtDate(d, { full: true }));
  }
  function calWeek(d) {
    var ws = startOfWeek(d), t = today(), html = '';
    for (var i = 0; i < 7; i++) {
      var cd = addDays(ws, i); var ts = sel.onDate(cd);
      html += '<div class="week-day' + (cd === t ? ' is-today' : '') + '"><div class="wd-head"><button data-act="openDay" data-date="' + cd + '">' + esc(fmtDate(cd, { dow: true, full: true })) + '</button><span class="muted small">' + (ts.length ? ts.length + ' tasks' : '') + '</span></div>' +
        (ts.length ? taskList(ts, 'wk-' + cd, '', { sortable: false, showDate: false, showTime: true }) : '<div class="empty" style="padding:12px">Free</div>') + '</div>';
    }
    return html;
  }
  function calDay(d) {
    var ts = sel.onDate(d);
    var allDay = ts.filter(function (x) { return !x.time; });
    var timed = ts.filter(function (x) { return x.time; });
    var html = section('All day', allDay.length) + taskList(allDay, 'day-' + d, 'No all-day tasks.', { sortable: false, showDate: false });
    html += section('Schedule', timed.length);
    var minH = 7, maxH = 21;
    timed.forEach(function (x) { var h = parseInt(x.time, 10); if (h < minH) minH = h; if (h > maxH) maxH = h; });
    var rows = '';
    for (var h = minH; h <= maxH; h++) {
      var inHour = timed.filter(function (x) { return parseInt(x.time, 10) === h; });
      rows += '<div class="hour"><span class="h">' + pad(h) + ':00</span><div class="slot">' + inHour.map(function (x) {
        return '<button class="tblock' + (x.done ? ' done' : '') + '" data-act="editTask" data-id="' + esc(x.id) + '"><div class="t">' + esc(x.time) + '</div>' + esc(x.title) + '</button>';
      }).join('') + '</div></div>';
    }
    html += '<div class="card timeline">' + rows + '</div>';
    return html + addTaskBtn({ list: 'anytime', date: d }, 'Add task on ' + fmtDate(d, { full: true }));
  }

  /* ----- kanban ----- */
  screens.kanban = function () {
    var by = ui.kanbanBy;
    var cols = by === 'status' ? STATUSES : PRIORITIES;
    var html = head('Kanban', 'Drag cards by the handle to move them.');
    html += '<div class="seg" role="group" aria-label="Group by"><button data-act="kanbanBy" data-v="status" aria-pressed="' + (by === 'status') + '">By status</button><button data-act="kanbanBy" data-v="priority" aria-pressed="' + (by === 'priority') + '">By priority</button></div>';
    html += '<div class="board" id="board">';
    cols.forEach(function (c) {
      var ts = db.tasks.filter(function (t) {
        if (by === 'status') return c[0] === 'done' ? (t.done && t.completedAt >= addDays(today(), -14)) : (!t.done && t.status === c[0]);
        return !t.done && t.priority === c[0];
      }).sort(byOrder);
      html += '<section class="column" aria-label="' + esc(c[1]) + '"><h3>' + esc(c[1]) + '<span class="muted">' + ts.length + '</span></h3><div class="cards" data-sort-list="' + esc(c[0]) + '" data-sort-group="kanban">' +
        ts.map(function (t) {
          return '<div class="kcard" data-sort-item="' + esc(t.id) + '"><button class="grip" data-drag aria-label="Drag ' + esc(t.title) + '">' + ICON.grip + '</button><button class="task-body" data-act="editTask" data-id="' + esc(t.id) + '"><span class="task-title">' + esc(t.title) + '</span>' + taskMeta(t) + '</button></div>';
        }).join('') + '</div></section>';
    });
    return html + '</div>';
  };

  /* ----- areas & projects ----- */
  function projectStats(pid) {
    var ts = db.tasks.filter(function (t) { return t.project === pid; });
    var done = ts.filter(function (t) { return t.done; }).length;
    return { total: ts.length, done: done, open: ts.length - done, pct: ts.length ? Math.round(done * 100 / ts.length) : 0 };
  }
  function projectCard(p) {
    var s = projectStats(p.id);
    return '<button class="item-card" data-go="project" data-id="' + esc(p.id) + '"><div class="row between"><h3>' + esc(p.name) + '</h3><span class="chip accent">' + s.open + ' open</span></div>' +
      '<div class="meta">' + esc(label(areasList(), p.area)) + (p.status !== 'active' ? ' · ' + esc(p.status[0].toUpperCase() + p.status.slice(1)) : '') + ' · ' + s.done + '/' + s.total + ' done</div>' +
      '<div class="bar"><span style="width:' + s.pct + '%"></span></div></button>';
  }
  screens.areas = function () {
    var html = head('Areas', 'Every project belongs to one area.') + '<div class="area-tiles">';
    areasList().forEach(function (a) {
      var ps = db.projects.filter(function (p) { return p.area === a[0]; });
      var open = db.tasks.filter(function (t) { return isOpen(t) && taskArea(t) === a[0]; }).length;
      html += '<button class="area-tile" data-go="area" data-id="' + a[0] + '"><span class="mark">' + (a[0] === 'personal' ? ICON.person : a[0] === 'business' ? ICON.briefcase : ICON.areas) + '</span><span><h3>' + a[1] + '</h3><span class="muted small">' + ps.length + ' projects · ' + open + ' open tasks</span></span></button>';
    });
    return html + '</div>';
  };
  screens.area = function (id) {
    var a = label(areasList(), id);
    if (!a) return notFound('This area does not exist.');
    var ps = db.projects.filter(function (p) { return p.area === id; }).sort(byOrder);
    var loose = db.tasks.filter(function (t) { return isOpen(t) && !t.project && t.area === id && t.list !== 'inbox'; }).sort(byOrder);
    var notes = db.notes.filter(function (n) { return n.area === id; });
    var html = head(a, ps.length + ' projects');
    html += section('Projects', ps.length, '<button class="link-btn" data-act="newProject" data-area="' + id + '">+ New project</button>');
    html += ps.length ? ps.map(projectCard).join('') : '<div class="empty">No projects yet.</div>';
    html += section('Tasks without a project', loose.length) + taskList(loose, 'area-' + id, 'None.');
    html += addTaskBtn({ area: id, list: 'anytime' }, 'Add task to ' + a);
    html += section('Notes', notes.length) + (notes.length ? notes.map(noteCard).join('') : '<div class="empty">No notes in this area.</div>');
    return html;
  };
  screens.projects = function () {
    var f = ui.projFilter;
    var ps = db.projects.filter(function (p) { return f === 'all' || p.area === f; }).sort(byOrder);
    var html = head('Projects', db.projects.length + ' total', '<button class="btn ghost" data-act="newProject" data-area="' + (f === 'all' ? '' : f) + '">+ New</button>');
    html += '<div class="seg" role="group" aria-label="Filter by area">' + [['all', 'All']].concat(areasList()).map(function (x) {
      return '<button data-act="projFilter" data-v="' + x[0] + '" aria-pressed="' + (f === x[0]) + '">' + x[1] + '</button>';
    }).join('') + '</div>';
    return html + (ps.length ? ps.map(projectCard).join('') : '<div class="empty">No projects here. Tap + New to create one.</div>');
  };
  screens.project = function (id) {
    var p = project(id);
    if (!p) return notFound('This project was deleted.');
    var s = projectStats(id);
    var open = db.tasks.filter(function (t) { return t.project === id && !t.done; }).sort(byOrder);
    var done = db.tasks.filter(function (t) { return t.project === id && t.done; });
    var notes = db.notes.filter(function (n) { return n.project === id; });
    var html = head(p.name, esc(label(areasList(), p.area)) + ' · ' + esc(p.status[0].toUpperCase() + p.status.slice(1)), '<button class="btn plain" data-act="editProject" data-id="' + esc(id) + '">Edit</button>');
    html += '<div class="card pad"><div class="row between"><span class="muted">Progress</span><strong>' + s.pct + '%</strong></div><div class="bar"><span style="width:' + s.pct + '%"></span></div><div class="muted small" style="margin-top:8px">' + s.done + ' of ' + s.total + ' tasks done</div></div>';
    html += section('Tasks', open.length) + taskList(open, 'proj-' + id, 'No open tasks.');
    html += addTaskBtn({ project: id, area: p.area }, 'Add task to project');
    if (done.length) html += section('Completed', done.length) + taskList(done, 'projdone-' + id, '', { sortable: false });
    html += section('Notes', notes.length, '<button class="link-btn" data-act="newNote" data-project="' + esc(id) + '">+ Note</button>') + (notes.length ? notes.map(noteCard).join('') : '<div class="empty">No notes linked.</div>');
    return html;
  };
  function notFound(msg) { return head('Not found') + '<div class="empty">' + esc(msg) + '</div><button class="btn block" style="margin-top:12px" data-go="home">Go to Home</button>'; }

  /* ----- notes ----- */
  function noteCard(n) {
    var meta = [];
    if (n.pinned) meta.push('Pinned');
    var p = n.project && project(n.project);
    if (p) meta.push(p.name); else if (n.area) meta.push(label(areasList(), n.area));
    meta.push(fmtDate(ymd(new Date(n.updatedAt || Date.now()))));
    return '<button class="item-card" data-go="note" data-id="' + esc(n.id) + '"><h3>' + esc(n.title || 'Untitled') + '</h3><div class="meta">' + esc(meta.join(' · ')) + '</div>' + (n.body ? '<p>' + esc(n.body) + '</p>' : '') + '</button>';
  }
  screens.notes = function () {
    var q = ui.noteQuery.trim().toLowerCase();
    var ns = db.notes.filter(function (n) { return !q || (n.title + ' ' + n.body).toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return (b.pinned - a.pinned) || ((b.updatedAt || 0) - (a.updatedAt || 0)); });
    return head('Notes', db.notes.length + ' notes', '<button class="btn ghost" data-act="newNote">+ New note</button>') +
      '<input class="input search" type="search" placeholder="Search notes" data-input="noteQuery" value="' + esc(ui.noteQuery) + '" aria-label="Search notes">' +
      '<div id="noteResults">' + (ns.length ? ns.map(noteCard).join('') : '<div class="empty">' + (q ? 'No notes match.' : 'No notes yet. Tap + New note.') + '</div>') + '</div>';
  };
  screens.note = function (id) {
    var n = byId(db.notes, id);
    if (!n) return notFound('This note was deleted.');
    var projOpts = '<option value="">No project</option>' + areasList().map(function (a) {
      return '<optgroup label="' + a[1] + '">' + db.projects.filter(function (p) { return p.area === a[0]; }).map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === n.project ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</optgroup>';
    }).join('');
    return '<div class="note-editor" data-note="' + esc(id) + '">' +
      '<input class="title-in" data-note-field="title" placeholder="Title" value="' + esc(n.title) + '" aria-label="Note title">' +
      '<div class="note-meta"><select data-note-field="area" aria-label="Area"><option value="">No area</option>' + options(areasList(), n.area) + '</select>' +
      '<select data-note-field="project" aria-label="Project">' + projOpts + '</select>' +
      '<button class="tiny-btn" data-act="pinNote" data-id="' + esc(id) + '" aria-pressed="' + (!!n.pinned) + '">' + (n.pinned ? 'Unpin' : 'Pin') + '</button>' +
      '<button class="tiny-btn" data-act="noteToTasks" data-id="' + esc(id) + '">Lines → tasks</button>' +
      '<button class="tiny-btn" style="color:var(--bad)" data-act="deleteNote" data-id="' + esc(id) + '">Delete</button></div>' +
      '<textarea class="body-in" data-note-field="body" placeholder="Start writing…" aria-label="Note text">' + esc(n.body) + '</textarea>' +
      '<div class="muted small" id="noteSaved">Saved automatically</div></div>';
  };

  /* ----- finance ----- */
  function inPeriod(date, period, key) { return period === 'year' ? date.slice(0, 4) === key.slice(0, 4) : date.slice(0, 7) === key; }
  function financeSums(key, period) {
    var out = {};
    db.finance.forEach(function (r) {
      if (!r.date || !inPeriod(r.date, period, key)) return;
      var c = r.currency || 'USD';
      if (!out[c]) out[c] = { income: { planned: 0, actual: 0 }, expense: { planned: 0, actual: 0 }, cats: {} };
      out[c][r.kind][r.type] += Number(r.amount) || 0;
      if (r.kind === 'expense') {
        var k = r.category || 'Other';
        if (!out[c].cats[k]) out[c].cats[k] = { planned: 0, actual: 0 };
        out[c].cats[k][r.type] += Number(r.amount) || 0;
      }
    });
    return out;
  }
  screens.finance = function () {
    var period = ui.finPeriod, key = ui.finMonth;
    var y = +key.slice(0, 4), m = +key.slice(5, 7);
    var lbl = period === 'year' ? String(y) : MONTHS[m - 1] + ' ' + y;
    var html = '';
    html += '<div class="btn-row" style="margin-bottom:14px"><button class="btn" data-act="newFinance" data-kind="income">' + ICON.income + 'Add Income</button><button class="btn" data-act="newFinance" data-kind="expense">' + ICON.expense + 'Add Expense</button></div>';
    html += '<div class="seg" role="group" aria-label="Period"><button data-act="finPeriod" data-v="month" aria-pressed="' + (period === 'month') + '">Month</button><button data-act="finPeriod" data-v="year" aria-pressed="' + (period === 'year') + '">Year</button></div>';
    html += '<div class="cal-nav"><button class="icon-btn" data-act="finShift" data-n="-1" aria-label="Previous period">‹</button><span class="label" id="finLabel">' + esc(lbl) + '</span><button class="icon-btn" data-act="finShift" data-n="1" aria-label="Next period">›</button></div>';
    var sums = financeSums(key, period); var curs = Object.keys(sums).sort();
    if (!curs.length) html += '<div class="empty">No records for ' + esc(lbl) + '. Add income or an expense to see totals.</div>';
    curs.forEach(function (c) {
      var s = sums[c];
      var balA = s.income.actual - s.expense.actual, balP = s.income.planned - s.expense.planned;
      html += '<div class="card pad" style="margin-bottom:10px" data-fin-cur="' + esc(c) + '"><div class="row between" style="margin-bottom:10px"><strong>' + esc(c) + '</strong><span class="muted small">' + esc(lbl) + '</span></div>' +
        '<div class="fin-grid money"><span></span><span class="h">Planned</span><span class="h">Actual</span>' +
        '<span class="k">Income</span><span class="v" data-k="income-planned">' + esc(fmtMoney(s.income.planned, c)) + '</span><span class="v pos" data-k="income-actual">' + esc(fmtMoney(s.income.actual, c)) + '</span>' +
        '<span class="k">Expenses</span><span class="v" data-k="expense-planned">' + esc(fmtMoney(s.expense.planned, c)) + '</span><span class="v" data-k="expense-actual">' + esc(fmtMoney(s.expense.actual, c)) + '</span></div>' +
        '<div class="fin-grid money fin-balance"><span class="k">Balance</span><span class="v ' + (balP >= 0 ? 'pos' : 'neg') + '" data-k="balance-planned">' + esc(fmtMoney(balP, c)) + '</span><span class="v ' + (balA >= 0 ? 'pos' : 'neg') + '" data-k="balance-actual">' + esc(fmtMoney(balA, c)) + '</span></div></div>';
      var cats = Object.keys(s.cats);
      if (cats.length) {
        html += '<div class="card pad" style="margin-bottom:10px"><div class="muted small" style="margin-bottom:10px">Expenses by category · ' + esc(c) + '</div>' + cats.map(function (k) {
          var v = s.cats[k]; var pct = v.planned ? Math.min(100, Math.round(v.actual * 100 / v.planned)) : (v.actual ? 100 : 0);
          var over = v.planned && v.actual > v.planned;
          return '<div class="cat-row"><div class="row between small"><strong>' + esc(k) + '</strong><span class="money muted">' + esc(fmtMoney(v.actual, c)) + ' / ' + esc(fmtMoney(v.planned, c)) + '</span></div><div class="bar' + (over ? ' over' : '') + '"><span style="width:' + pct + '%"></span></div></div>';
        }).join('') + '</div>';
      }
    });
    var recs = db.finance.filter(function (r) { return r.date && inPeriod(r.date, period, key); }).sort(function (a, b) { return a.date < b.date ? 1 : -1; });
    html += section('Records', recs.length);
    html += recs.length ? '<div class="list">' + recs.map(function (r) {
      return '<button class="rec" data-act="editFinance" data-id="' + esc(r.id) + '"><span><strong>' + esc(r.category || (r.kind === 'income' ? 'Income' : 'Expense')) + '</strong><span class="meta"><span class="chip ' + (r.kind === 'income' ? 'good' : '') + '">' + (r.kind === 'income' ? 'Income' : 'Expense') + '</span><span class="chip">' + (r.type === 'planned' ? 'Planned' : 'Actual') + '</span><span>' + esc(fmtDate(r.date, { full: true })) + '</span></span>' + (r.note ? '<span class="muted small">' + esc(r.note) + '</span>' : '') + '</span><span class="amt money ' + (r.kind === 'income' ? 'pos' : '') + '">' + (r.kind === 'income' ? '+' : '−') + esc(fmtMoney(r.amount, r.currency)) + '</span></button>';
    }).join('') + '</div>' : '<div class="empty">No records in this period.</div>';
    return html;
  };

  /* ----- purchases ----- */
  screens.purchases = function () {
    var totals = {};
    db.purchases.forEach(function (p) {
      if (p.status === 'Bought') return;
      var c = p.currency || 'USD';
      if (!totals[c]) totals[c] = { amount: 0, saved: 0 };
      totals[c].amount += Number(p.amount) || 0; totals[c].saved += Math.min(Number(p.saved) || 0, Number(p.amount) || 0);
    });
    var html = head('Major Purchases', 'Planned big-ticket items');
    var cs = Object.keys(totals).sort();
    html += cs.length ? cs.map(function (c) {
      var t = totals[c]; var pct = t.amount ? Math.round(t.saved * 100 / t.amount) : 0;
      return '<div class="card pad" style="margin-bottom:10px" data-pur-cur="' + esc(c) + '"><div class="muted small">Total planned budget · ' + esc(c) + '</div><div class="money" style="font-size:28px;font-weight:600;margin-top:2px" data-k="budget">' + esc(fmtMoney(t.amount, c)) + '</div><div class="muted small">Saved ' + esc(fmtMoney(t.saved, c)) + ' (' + pct + '%)</div><div class="bar"><span style="width:' + pct + '%"></span></div></div>';
    }).join('') : '';
    html += '<button class="btn block" data-act="newPurchase" style="margin:4px 0 14px">+ Add purchase</button>';
    var sorted = db.purchases.slice().sort(function (a, b) { return (a.status === 'Bought') - (b.status === 'Bought') || PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority]; });
    html += sorted.length ? sorted.map(function (p) {
      var pct = p.amount ? Math.min(100, Math.round((Number(p.saved) || 0) * 100 / p.amount)) : 0;
      return '<button class="item-card" data-act="editPurchase" data-id="' + esc(p.id) + '"><div class="row between"><h3>' + esc(p.title) + '</h3><strong class="money">' + esc(fmtMoney(p.amount, p.currency)) + '</strong></div><div class="meta">' + priorityChip(p.priority) + '<span class="chip' + (p.status === 'Bought' ? ' good' : '') + '">' + esc(p.status) + '</span>' + (p.date ? '<span>Target ' + esc(fmtDate(p.date, { full: true })) + '</span>' : '') + '</div><div class="bar"><span style="width:' + pct + '%"></span></div><div class="muted small" style="margin-top:6px">Saved ' + esc(fmtMoney(p.saved || 0, p.currency)) + '</div></button>';
    }).join('') : '<div class="empty">No purchases planned yet.</div>';
    return html;
  };

  /* ================= sheets & forms ================= */
  var sheetWrap, sheetEl, lastFocus;
  function sheetOpen() { return sheetWrap && sheetWrap.classList.contains('on'); }
  function openSheet(title, body) {
    lastFocus = document.activeElement;
    sheetEl.innerHTML = '<div class="sheet-grab"></div><div class="sheet-head"><h2 id="sheetTitle">' + esc(title) + '</h2><button class="icon-btn" type="button" data-act="closeSheet" aria-label="Close">' + ICON.close + '</button></div>' + body;
    sheetWrap.classList.add('on'); sheetWrap.setAttribute('aria-hidden', 'false');
    sheetEl.scrollTop = 0;
    var first = sheetEl.querySelector('[autofocus]');
    if (first) { try { first.focus({ preventScroll: true }); } catch (e) { first.focus(); } }
  }
  function closeSheet(silent) {
    if (!sheetWrap) return;
    sheetWrap.classList.remove('on'); sheetWrap.setAttribute('aria-hidden', 'true');
    if (document.activeElement && sheetEl.contains(document.activeElement)) document.activeElement.blur();
    setTimeout(function () { if (!sheetOpen()) sheetEl.innerHTML = ''; }, 250);
    if (!silent && lastFocus && document.contains(lastFocus)) { try { lastFocus.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }

  function chooser() {
    var items = [['task', 'Task', ICON.task], ['note', 'Note', ICON.note], ['safe', 'Safe', ICON.lock], ['income', 'Income', ICON.income], ['expense', 'Expense', ICON.expense]];
    openSheet('Add new', '<div class="chooser">' + items.map(function (x, i) {
      return '<button type="button" class="choice' + (i === 0 ? ' wide' : '') + '" data-act="choose" data-kind="' + x[0] + '">' + x[2] + x[1] + '</button>';
    }).join('') + '</div>');
  }

  function projectOptions(selected) {
    return '<option value="">No project</option>' + areasList().map(function (a) {
      var ps = db.projects.filter(function (p) { return p.area === a[0] && p.status !== 'completed' || p.id === selected; }).filter(function (p) { return p.area === a[0]; });
      return ps.length ? '<optgroup label="' + a[1] + '">' + ps.map(function (p) { return '<option value="' + esc(p.id) + '"' + (p.id === selected ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</optgroup>' : '';
    }).join('');
  }
  function subRow(s) {
    return '<div class="sub-row" data-sub><input type="checkbox" aria-label="Done"' + (s.done ? ' checked' : '') + '><input type="text" class="input" value="' + esc(s.title) + '" aria-label="Subtask" placeholder="Subtask"><button type="button" class="tiny-btn" data-act="removeSub" aria-label="Remove subtask">✕</button></div>';
  }
  function taskForm(t, ctx) {
    var isNew = !t;
    t = t || { title: '', notes: '', list: ctx.list || 'inbox', date: ctx.date || '', time: '', priority: 'medium', status: 'todo', area: ctx.area || '', project: ctx.project || '', repeat: '', subtasks: [] };
    var body = '<form data-form="task" data-id="' + esc(isNew ? '' : t.id) + '" novalidate>' +
      '<label class="field"><span>Task title</span><input name="title" value="' + esc(t.title) + '" required maxlength="300" placeholder="What needs doing?"' + (isNew ? ' autofocus' : '') + ' enterkeyhint="done"></label>' +
      '<p class="hint" id="taskErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="fields2"><label class="field"><span>List</span><select name="list">' + options(LISTS, t.list) + '</select></label>' +
      '<label class="field"><span>Priority</span><select name="priority">' + options(PRIORITIES, t.priority) + '</select></label></div>' +
      (isNew && t.list === 'inbox' ? '<p class="hint">New tasks go to Inbox. Choose Anytime with a date to plan it.</p>' : '') +
      '<div class="fields2"><label class="field"><span>Date</span><input type="date" name="date" value="' + esc(t.date) + '"></label>' +
      '<label class="field"><span>Time</span><input type="time" name="time" value="' + esc(t.time) + '"></label></div>' +
      '<div class="btn-row" style="margin-top:8px"><button type="button" class="tiny-btn" data-act="formDate" data-n="0">Today</button><button type="button" class="tiny-btn" data-act="formDate" data-n="1">Tomorrow</button><button type="button" class="tiny-btn" data-act="formDate" data-n="7">Next week</button><button type="button" class="tiny-btn" data-act="formDate" data-n="">No date</button></div>' +
      '<div class="fields2"><label class="field"><span>Area</span><select name="area"><option value="">None</option>' + options(areasList(), t.area) + '</select></label>' +
      '<label class="field"><span>Project</span><select name="project">' + projectOptions(t.project) + '</select></label></div>' +
      '<div class="fields2"><label class="field"><span>Status</span><select name="status">' + options(STATUSES, t.done ? 'done' : t.status) + '</select></label>' +
      '<label class="field"><span>Repeat</span><select name="repeat">' + options(REPEATS, t.repeat) + '</select></label></div>' +
      '<label class="field"><span>Notes</span><textarea name="notes" rows="3" placeholder="Details, links…">' + esc(t.notes) + '</textarea></label>' +
      '<div class="field"><span>Subtasks</span><div id="subs">' + (t.subtasks || []).map(subRow).join('') + '</div>' +
      '<div class="inline-btn" style="margin-top:8px"><input class="input" id="newSub" placeholder="Add a subtask" aria-label="New subtask" enterkeyhint="done"><button type="button" class="tiny-btn" data-act="addSub">Add</button></div></div>' +
      '<div class="actions"><button class="btn block" type="submit">' + (isNew ? 'Save task' : 'Save changes') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn ghost block" data-act="toggleTask" data-id="' + esc(t.id) + '" data-close="1">' + (t.done ? 'Mark as not done' : 'Mark as done') + '</button><button type="button" class="btn danger block" data-act="deleteTask" data-id="' + esc(t.id) + '">Delete task</button>') +
      '</div></form>';
    openSheet(isNew ? 'New task' : 'Edit task', body);
  }
  function projectForm(p, area) {
    var isNew = !p;
    p = p || { name: '', area: area || 'personal', status: 'active' };
    openSheet(isNew ? 'New project' : 'Edit project', '<form data-form="project" data-id="' + esc(isNew ? '' : p.id) + '" novalidate>' +
      '<label class="field"><span>Project name</span><input name="name" value="' + esc(p.name) + '" required maxlength="120"' + (isNew ? ' autofocus' : '') + '></label><p class="hint" id="projErr" role="alert" style="color:var(--bad)"></p>' +
      '<label class="field"><span>Area</span><select name="area">' + options(areasList(), p.area) + '</select></label>' +
      '<label class="field"><span>Status</span><select name="status">' + options([['active', 'Active'], ['paused', 'Paused'], ['completed', 'Completed']], p.status) + '</select></label>' +
      '<div class="actions"><button class="btn block" type="submit">' + (isNew ? 'Create project' : 'Save changes') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn danger block" data-act="deleteProject" data-id="' + esc(p.id) + '">Delete project</button>') + '</div></form>');
  }
  function financeForm(r, kind) {
    var isNew = !r;
    r = r || { kind: kind, type: 'actual', date: today(), amount: '', currency: lastCurrency(), category: '', note: '' };
    var cats = r.kind === 'income' ? INCOME_CATS : EXPENSE_CATS;
    var title = (isNew ? 'Add ' : 'Edit ') + (r.kind === 'income' ? 'income' : 'expense');
    openSheet(title, '<form data-form="finance" data-id="' + esc(isNew ? '' : r.id) + '" data-kind="' + r.kind + '" novalidate>' +
      '<div class="seg" role="radiogroup" aria-label="Planned or actual" style="margin-top:6px">' +
      '<button type="button" data-act="finType" data-v="planned" aria-pressed="' + (r.type === 'planned') + '">Planned</button><button type="button" data-act="finType" data-v="actual" aria-pressed="' + (r.type === 'actual') + '">Actual</button></div>' +
      '<input type="hidden" name="type" value="' + r.type + '">' +
      '<div class="fields2"><label class="field"><span>Amount</span><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" value="' + esc(r.amount) + '" required' + (isNew ? ' autofocus' : '') + '></label>' +
      '<label class="field"><span>Currency</span><select name="currency">' + options(CURRENCIES, r.currency) + '</select></label></div>' +
      '<p class="hint" id="finErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="fields2"><label class="field"><span>Date</span><input type="date" name="date" value="' + esc(r.date) + '" required></label>' +
      '<label class="field"><span>Category</span><input name="category" list="catList" value="' + esc(r.category) + '" placeholder="' + esc(cats[0]) + '"></label></div>' +
      '<datalist id="catList">' + cats.map(function (c) { return '<option value="' + esc(c) + '">'; }).join('') + '</datalist>' +
      '<label class="field"><span>Note</span><input name="note" value="' + esc(r.note) + '" placeholder="Optional"></label>' +
      '<div class="actions"><button class="btn block" type="submit">' + (isNew ? 'Save ' + (r.kind === 'income' ? 'income' : 'expense') : 'Save changes') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn danger block" data-act="deleteFinance" data-id="' + esc(r.id) + '">Delete record</button>') + '</div></form>');
  }
  function lastCurrency() { var r = db.finance[db.finance.length - 1]; return r ? r.currency : 'USD'; }
  function purchaseForm(p) {
    var isNew = !p;
    p = p || { title: '', amount: '', saved: 0, currency: 'USD', priority: 'medium', status: 'Planned', date: '', note: '' };
    openSheet(isNew ? 'Add purchase' : 'Edit purchase', '<form data-form="purchase" data-id="' + esc(isNew ? '' : p.id) + '" novalidate>' +
      '<label class="field"><span>Purchase</span><input name="title" value="' + esc(p.title) + '" required' + (isNew ? ' autofocus' : '') + '></label>' +
      '<div class="fields2"><label class="field"><span>Budget</span><input name="amount" type="number" inputmode="decimal" min="0" step="0.01" value="' + esc(p.amount) + '" required></label>' +
      '<label class="field"><span>Currency</span><select name="currency">' + options(CURRENCIES, p.currency) + '</select></label></div>' +
      '<p class="hint" id="purErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="fields2"><label class="field"><span>Saved so far</span><input name="saved" type="number" inputmode="decimal" min="0" step="0.01" value="' + esc(p.saved) + '"></label>' +
      '<label class="field"><span>Target date</span><input type="date" name="date" value="' + esc(p.date) + '"></label></div>' +
      '<div class="fields2"><label class="field"><span>Priority</span><select name="priority">' + options(PRIORITIES, p.priority) + '</select></label>' +
      '<label class="field"><span>Status</span><select name="status">' + options(PURCHASE_STATUSES, p.status) + '</select></label></div>' +
      '<label class="field"><span>Note</span><input name="note" value="' + esc(p.note) + '"></label>' +
      '<div class="actions"><button class="btn block" type="submit">' + (isNew ? 'Add purchase' : 'Save changes') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn danger block" data-act="deletePurchase" data-id="' + esc(p.id) + '">Delete purchase</button>') + '</div></form>');
  }
