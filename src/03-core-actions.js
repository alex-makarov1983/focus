  /* ================= task operations ================= */
  function nextDate(d, rep) {
    if (rep === 'daily') return addDays(d, 1);
    if (rep === 'weekly') return addDays(d, 7);
    if (rep === 'monthly') return addMonths(d, 1);
    if (rep === 'yearly') return addMonths(d, 12);
    return d;
  }
  function completeTask(t) {
    t.done = true; t.status = 'done'; t.completedAt = today();
    if (t.repeat) {
      var base = t.date || today(); var nd = nextDate(base, t.repeat); var guard = 0;
      while (nd < today() && guard++ < 1000) nd = nextDate(nd, t.repeat);
      var copy = JSON.parse(JSON.stringify(t));
      copy.id = uid(); copy.done = false; copy.status = 'todo'; copy.completedAt = ''; copy.date = nd; copy.createdAt = Date.now();
      copy.subtasks = copy.subtasks.map(function (s) { return { id: uid(), title: s.title, done: false }; });
      if (copy.list === 'inbox') copy.list = 'anytime';
      t.repeat = ''; // the completed instance stops repeating; the new copy carries it on
      db.tasks.push(copy);
      return copy;
    }
    return null;
  }
  function reopenTask(t) { t.done = false; t.completedAt = ''; if (t.status === 'done') t.status = 'todo'; }
  function toggleTask(id) {
    var t = task(id); if (!t) return;
    if (!t.done) {
      var snapshot = JSON.parse(JSON.stringify(t));
      var spawned = completeTask(t);
      save(); render();
      toast(spawned ? 'Done. Next one on ' + fmtDate(spawned.date) : 'Completed', 'Undo', function () {
        var cur = task(id); if (cur) { Object.keys(snapshot).forEach(function (k) { cur[k] = snapshot[k]; }); }
        if (spawned) db.tasks = db.tasks.filter(function (x) { return x.id !== spawned.id; });
        save(); render();
      });
    } else {
      reopenTask(t); save(); render(); toast('Restored to ' + whereLabel(t));
    }
  }
  function whereRoute(t) {
    if (t.done) return 'logbook';
    if (t.list === 'inbox') return 'inbox';
    if (t.list === 'someday') return 'someday';
    if (t.date && t.date <= today()) return 'today';
    if (t.date) return 'upcoming';
    return 'anytime';
  }
  function whereLabel(t) { return ROUTES[whereRoute(t)].title; }
  function reorderIds(ids) {
    var ts = ids.map(function (i) { return task(i) || byId(db.headings, i); }).filter(Boolean);
    var orders = ts.map(function (t) { return t.order; }).sort(function (a, b) { return a - b; });
    for (var i = 1; i < orders.length; i++) if (orders[i] <= orders[i - 1]) orders[i] = orders[i - 1] + 0.001;
    ts.forEach(function (t, i) { t.order = orders[i]; });
  }
  function setTaskStatus(t, s) {
    if (s === 'done') { if (!t.done) completeTask(t); return; }
    if (t.done) reopenTask(t);
    t.status = s;
  }

  /* ================= form submissions ================= */
  function val(form, name) { var el = form.elements[name]; return el ? String(el.value || '').trim() : ''; }
  var submitters = {
    task: function (form) {
      var title = val(form, 'title');
      if (!title) { $('#taskErr').textContent = 'Give the task a title.'; form.elements.title.focus(); return; }
      var id = form.dataset.id; var isNew = !id;
      var t = isNew ? { id: form.dataset.preId || uid(), done: false, completedAt: '', order: minOrder() - 1, createdAt: Date.now(), subtasks: [] } : task(id);
      if (!t) { closeSheet(); return; }
      t.title = title; t.notes = val(form, 'notes'); t.list = val(form, 'list') || 'inbox';
      t.date = val(form, 'date'); t.time = val(form, 'time'); t.priority = val(form, 'priority') || 'medium';
      t.project = val(form, 'project'); t.repeat = val(form, 'repeat');
      var p = t.project && project(t.project);
      t.area = p ? p.area : val(form, 'area');
      t.subtasks = $all('[data-sub]', form).map(function (row, i) {
        var inputs = row.querySelectorAll('input');
        var prev = (t.subtasks || [])[i];
        return { id: prev ? prev.id : uid(), title: inputs[1].value.trim(), done: inputs[0].checked };
      }).filter(function (s) { return s.title; });
      var pending = val(form, 'newSub') || ($('#newSub', form) && $('#newSub', form).value.trim());
      if (pending) t.subtasks.push({ id: uid(), title: pending, done: false });
      var status = val(form, 'status') || 'todo';
      if (isNew) { t.status = 'todo'; db.tasks.push(t); }
      setTaskStatus(t, status);
      save(); closeSheet(); render();
      var r = whereRoute(t);
      if (isNew) {
        toast('Added to ' + ROUTES[r].title, ui.route.name === r ? '' : 'View', function () { go(r); });
      } else toast('Saved');
    },
    project: function (form) {
      var name = val(form, 'name');
      if (!name) { $('#projErr').textContent = 'Give the project a name.'; return; }
      var id = form.dataset.id;
      var p = id ? project(id) : { id: uid(), order: db.projects.length + 1 };
      if (!p) { closeSheet(); return; }
      p.name = name; p.area = byId(db.areas, val(form, 'area')) ? val(form, 'area') : db.areas[0].id; p.status = val(form, 'status') || 'active';
      if (!id) db.projects.push(p);
      db.tasks.forEach(function (t) { if (t.project === p.id) t.area = p.area; });
      save(); closeSheet();
      if (!id) { go('project', p.id); toast('Project created in ' + label(areasList(), p.area)); }
      else { render(); toast('Saved'); }
    },
    finance: function (form) {
      var amount = parseFloat(val(form, 'amount'));
      if (!(amount > 0)) { $('#finErr').textContent = 'Enter an amount greater than 0.'; return; }
      var date = val(form, 'date');
      if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { $('#finErr').textContent = 'Choose a date.'; return; }
      var id = form.dataset.id;
      var r = id ? byId(db.finance, id) : { id: uid(), kind: form.dataset.kind };
      if (!r) { closeSheet(); return; }
      r.type = val(form, 'type') === 'planned' ? 'planned' : 'actual';
      r.amount = Math.round(amount * 100) / 100; r.currency = val(form, 'currency') || 'USD'; r.date = date;
      r.category = val(form, 'category') || 'Other'; r.note = val(form, 'note');
      if (!id) db.finance.push(r);
      save(); closeSheet();
      ui.finPeriod = 'month'; ui.finMonth = date.slice(0, 7);
      if (ui.route.name !== 'finance') go('finance'); else render();
      toast((r.kind === 'income' ? 'Income' : 'Expense') + ' saved');
    },
    purchase: function (form) {
      var title = val(form, 'title'); var amount = parseFloat(val(form, 'amount'));
      if (!title || !(amount >= 0) || val(form, 'amount') === '') { $('#purErr').textContent = 'Add a name and a budget.'; return; }
      var id = form.dataset.id;
      var p = id ? byId(db.purchases, id) : { id: uid() };
      if (!p) { closeSheet(); return; }
      p.title = title; p.amount = Math.round(amount * 100) / 100; p.saved = Math.max(0, parseFloat(val(form, 'saved')) || 0);
      p.currency = val(form, 'currency') || 'USD'; p.priority = val(form, 'priority') || 'medium';
      p.status = val(form, 'status') || 'Planned'; p.date = val(form, 'date'); p.note = val(form, 'note');
      if (!id) db.purchases.push(p);
      save(); closeSheet(); render(); toast(id ? 'Saved' : 'Purchase added');
    },
    safeSetup: function (form) {
      var pw = form.elements.pw.value, pw2 = form.elements.pw2.value;
      if (pw.length < 8) { $('#safeErr').textContent = 'Use at least 8 characters.'; return; }
      if (pw !== pw2) { $('#safeErr').textContent = 'Passwords do not match.'; return; }
      busy(form, true);
      Vault.create(pw).then(function () { render(); toast('Safe created'); afterUnlock(); }).catch(function (e) { busy(form, false); $('#safeErr').textContent = 'Could not create Safe: ' + e.message; });
    },
    safeUnlock: function (form) {
      busy(form, true);
      Vault.unlock(form.elements.pw.value).then(function () { render(); afterUnlock(); })
        .catch(function () { busy(form, false); $('#safeErr').textContent = 'Wrong password.'; form.elements.pw.select(); });
    },
    safe: function (form) {
      if (!Vault.unlocked()) { closeSheet(); render(); return; }
      var title = val(form, 'title');
      if (!title) { $('#safeFormErr').textContent = 'Give the record a name.'; return; }
      var id = form.dataset.id;
      var r = id ? byId(Vault.records, id) : { id: uid() };
      if (!r) { closeSheet(); return; }
      r.title = title; r.type = val(form, 'type'); r.link = val(form, 'link'); r.login = val(form, 'login');
      r.secret = form.elements.secret.value; r.note = val(form, 'note');
      if (!id) Vault.records.push(r);
      busy(form, true);
      Vault.persist().then(function () { closeSheet(); render(); toast('Saved to Safe'); })
        .catch(function (e) { busy(form, false); toast('Could not save: ' + e.message); });
    }
  };
  function busy(form, on) { var b = form.querySelector('[type=submit]'); if (b) { b.disabled = on; b.style.opacity = on ? 0.6 : 1; } }
  function afterUnlock() { if (ui.safePendingAdd) { ui.safePendingAdd = false; safeForm(null); } }

  /* ================= actions ================= */
  function ctxOf(el) { try { return JSON.parse(el.dataset.ctx || '{}'); } catch (e) { return {}; } }
  var actions = {
    openMenu: openMenu, closeMenu: closeMenu, back: back,
    openAdd: function () { closeMenu(); chooser(); },
    closeSheet: function () { closeSheet(); },
    choose: function (el) {
      var k = el.dataset.kind; closeSheet(true);
      if (k === 'task') taskForm(null, {});
      else if (k === 'note') newNote({});
      else if (k === 'safe') {
        if (Vault.unlocked()) safeForm(null);
        else { ui.safePendingAdd = Vault.exists(); go('safe'); toast(Vault.exists() ? 'Unlock Safe Storage to add a record' : 'Create a Safe password first'); }
      } else financeForm(null, k);
    },
    newTask: function (el) { taskForm(null, ctxOf(el)); },
    editTask: function (el) { var t = task(el.dataset.id); if (t) taskForm(t, {}); },
    toggleTask: function (el) { if (el.dataset.close) closeSheet(true); toggleTask(el.dataset.id); },
    deleteTask: function (el) {
      var t = task(el.dataset.id); if (!t || !confirm('Delete "' + t.title + '"?')) return;
      var idx = db.tasks.indexOf(t); db.tasks.splice(idx, 1); save(); closeSheet(); render();
      toast('Task deleted', 'Undo', function () { db.tasks.splice(idx, 0, t); save(); render(); });
    },
    formDate: function (el) {
      var form = el.closest('form'); var n = el.dataset.n;
      form.elements.date.value = n === '' ? '' : addDays(today(), +n);
      if (n !== '' && form.elements.list.value === 'inbox') form.elements.list.value = 'anytime';
    },
    addSub: function (el) {
      var form = el.closest('form'); var inp = $('#newSub', form); var v = inp.value.trim(); if (!v) { inp.focus(); return; }
      $('#subs', form).insertAdjacentHTML('beforeend', subRow({ title: v, done: false })); inp.value = ''; inp.focus();
    },
    removeSub: function (el) { var row = el.closest('[data-sub]'); if (row) row.remove(); },
    calView: function (el) { ui.calView = el.dataset.v; render(); },
    calShift: function (el) {
      var n = +el.dataset.n;
      ui.calDate = ui.calView === 'month' ? addMonths(ui.calDate, n) : addDays(ui.calDate, ui.calView === 'week' ? 7 * n : n);
      render();
    },
    calToday: function () { ui.calDate = today(); render(); },
    calPick: function (el) { ui.calDate = el.dataset.date; render(); },
    openDay: function (el) { ui.calDate = el.dataset.date; ui.calView = 'day'; render(); },
    kanbanBy: function (el) { ui.kanbanBy = el.dataset.v; render(); },
    projFilter: function (el) { ui.projFilter = el.dataset.v; render(); },
    newProject: function (el) { projectForm(null, el.dataset.area || (ui.projFilter !== 'all' ? ui.projFilter : 'personal')); },
    editProject: function (el) { var p = project(el.dataset.id); if (p) projectForm(p); },
    deleteProject: function (el) {
      var p = project(el.dataset.id); if (!p) return;
      var n = db.tasks.filter(function (t) { return t.project === p.id; }).length;
      if (!confirm('Delete project "' + p.name + '"?' + (n ? ' Its ' + n + ' tasks will be kept without a project.' : ''))) return;
      db.tasks.forEach(function (t) { if (t.project === p.id) { t.project = ''; t.area = p.area; } });
      db.notes.forEach(function (x) { if (x.project === p.id) x.project = ''; });
      db.projects = db.projects.filter(function (x) { return x.id !== p.id; });
      save(); closeSheet(); toast('Project deleted');
      if (ui.route.name === 'project') back(); else render();
    },
    newNote: function (el) { newNote({ project: el.dataset.project || '' }); },
    pinNote: function (el) { var n = byId(db.notes, el.dataset.id); if (!n) return; n.pinned = !n.pinned; save(); el.textContent = n.pinned ? 'Unpin' : 'Pin'; el.setAttribute('aria-pressed', String(n.pinned)); },
    deleteNote: function (el) {
      var n = byId(db.notes, el.dataset.id); if (!n || !confirm('Delete this note?')) return;
      db.notes = db.notes.filter(function (x) { return x.id !== n.id; }); save(); toast('Note deleted'); back();
    },
    noteToTasks: function (el) {
      var n = byId(db.notes, el.dataset.id); if (!n) return;
      var lines = n.body.split('\n').map(function (l) { return l.replace(/^\s*([-*•]|\d+[.)]|\[\s?\])\s*/, '').trim(); }).filter(Boolean);
      if (!lines.length) { toast('Write some lines first'); return; }
      if (!confirm('Create ' + lines.length + ' Inbox task' + (lines.length > 1 ? 's' : '') + ' from this note?')) return;
      var o = minOrder();
      lines.forEach(function (l, i) {
        db.tasks.push({ id: uid(), title: l.slice(0, 300), notes: 'From note: ' + (n.title || 'Untitled'), list: 'inbox', date: '', time: '', priority: 'medium', status: 'todo', done: false, completedAt: '', area: n.area || '', project: n.project || '', repeat: '', subtasks: [], order: o - lines.length + i, createdAt: Date.now() });
      });
      save(); toast(lines.length + ' tasks added to Inbox', 'View', function () { go('inbox'); });
    },
    newFinance: function (el) { financeForm(null, el.dataset.kind); },
    editFinance: function (el) { var r = byId(db.finance, el.dataset.id); if (r) financeForm(r); },
    deleteFinance: function (el) {
      if (!confirm('Delete this record?')) return;
      db.finance = db.finance.filter(function (x) { return x.id !== el.dataset.id; }); save(); closeSheet(); render(); toast('Record deleted');
    },
    finType: function (el) {
      var form = el.closest('form'); form.elements.type.value = el.dataset.v;
      $all('[data-act=finType]', form).forEach(function (b) { b.setAttribute('aria-pressed', String(b === el)); });
    },
    finPeriod: function (el) { ui.finPeriod = el.dataset.v; render(); },
    finShift: function (el) {
      var n = +el.dataset.n; var d = ui.finMonth + '-01';
      ui.finMonth = addMonths(d, ui.finPeriod === 'year' ? 12 * n : n).slice(0, 7); render();
    },
    newPurchase: function () { purchaseForm(null); },
    editPurchase: function (el) { var p = byId(db.purchases, el.dataset.id); if (p) purchaseForm(p); },
    deletePurchase: function (el) {
      if (!confirm('Delete this purchase?')) return;
      db.purchases = db.purchases.filter(function (x) { return x.id !== el.dataset.id; }); save(); closeSheet(); render(); toast('Purchase deleted');
    },
    newSafe: function () { if (Vault.unlocked()) safeForm(null); },
    editSafe: function (el) { if (!Vault.unlocked()) return; var r = byId(Vault.records, el.dataset.id); if (r) safeForm(r); },
    deleteSafe: function (el) {
      if (!Vault.unlocked() || !confirm('Delete this record?')) return;
      Vault.records = Vault.records.filter(function (x) { return x.id !== el.dataset.id; });
      Vault.persist().then(function () { closeSheet(); render(); toast('Record deleted'); });
    },
    safeReveal: function (el) { ui.revealed[el.dataset.id] = !ui.revealed[el.dataset.id]; render(); },
    safeCopy: function (el) {
      var r = Vault.unlocked() && byId(Vault.records, el.dataset.id); if (!r) return;
      copyText(r[el.dataset.f] || '').then(function () { toast('Copied. Clipboard clears in 30 s'); setTimeout(function () { copyText(' ').catch(function () {}); }, 30000); })
        .catch(function () { toast('Copy failed. Tap Show and copy manually.'); });
    },
    safeLock: function () { Vault.lock(); render(); toast('Safe locked'); },
    safeReset: function () {
      if (!confirm('Erase all Safe Storage records on this device? This cannot be undone.')) return;
      Vault.wipe(); render(); toast('Safe Storage erased');
    },
    exportData: function () {
      var blob = new Blob([JSON.stringify(db, null, 2)], { type: 'application/json' });
      var a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = 'focus-backup-' + today() + '.json';
      document.body.appendChild(a); a.click(); setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 1000);
      toast('Backup exported (Safe Storage is not included)');
    },
    importData: function () { $('#importFile').click(); },
    resetDemo: function () {
      if (!confirm('Replace all tasks, projects, notes and money records with demo data?')) return;
      db = seedData(); save(); closeMenu(); ui.stack = []; ui.route = { name: 'home', id: '' };
      try { history.replaceState({ depth: 0 }, '', routeHash(ui.route)); } catch (e) { /* ignore */ }
      render(true); toast('Demo data restored');
    }
  };
  function newNote(opts) {
    var p = opts.project && project(opts.project);
    var n = { id: uid(), title: '', body: '', area: p ? p.area : '', project: opts.project || '', pinned: false, updatedAt: Date.now() };
    db.notes.push(n); save(); go('note', n.id);
    setTimeout(function () { var el = $('.title-in'); if (el) el.focus(); }, 30);
  }
  function copyText(text) {
    if (navigator.clipboard && navigator.clipboard.writeText) return navigator.clipboard.writeText(text);
    return new Promise(function (res, rej) {
      var ta = document.createElement('textarea'); ta.value = text; ta.setAttribute('readonly', ''); ta.style.position = 'fixed'; ta.style.opacity = '0';
      document.body.appendChild(ta); ta.select();
      try { document.execCommand('copy') ? res() : rej(new Error('copy')); } catch (e) { rej(e); }
      ta.remove();
    });
  }

  /* ================= event wiring ================= */
  document.addEventListener('click', function (e) {
    if (dragJustEnded) { dragJustEnded = false; if (e.target.closest('[data-drag]')) return; }
    var el = e.target.closest('[data-act],[data-go]');
    if (!el) {
      if (e.target === sheetWrap) closeSheet();
      return;
    }
    if (el.disabled) return;
    if (Vault.unlocked()) Vault.touch();
    if (el.hasAttribute('data-go')) { e.preventDefault(); go(el.dataset.go, el.dataset.id || ''); return; }
    var fn = actions[el.dataset.act];
    if (fn) { e.preventDefault(); fn(el, e); }
  });
  document.addEventListener('submit', function (e) {
    var form = e.target; var fn = submitters[form.dataset.form];
    if (fn) { e.preventDefault(); fn(form); }
  });
  document.addEventListener('keydown', function (e) {
    if (e.key === 'Escape') { if (sheetOpen()) closeSheet(); else if ($('#drawer').classList.contains('on')) closeMenu(); }
    if (e.key === 'Enter' && e.target.id === 'newSub') { e.preventDefault(); actions.addSub(e.target); }
  });
  var saveNoteSoon = debounce(function () { save(); var s = $('#noteSaved'); if (s) s.textContent = 'Saved'; }, 400);
  document.addEventListener('input', function (e) {
    var t = e.target;
    if (t.dataset.input) {
      ui[t.dataset.input] = t.value;
      if (t.dataset.input === 'noteQuery') { var tmp = document.createElement('div'); tmp.innerHTML = screens.notes(); $('#noteResults').innerHTML = $('#noteResults', tmp).innerHTML; }
      else render();
      return;
    }
    if (t.dataset.noteField) {
      var n = byId(db.notes, ui.route.id); if (!n) return;
      n[t.dataset.noteField] = t.value; n.updatedAt = Date.now();
      if (t.tagName === 'TEXTAREA') autosize(t);
      var s = $('#noteSaved'); if (s) s.textContent = 'Saving…';
      saveNoteSoon();
    }
  });
  document.addEventListener('change', function (e) {
    var t = e.target;
    if (t.dataset.noteField && t.tagName === 'SELECT') {
      var n = byId(db.notes, ui.route.id); if (!n) return;
      n[t.dataset.noteField] = t.value;
      if (t.dataset.noteField === 'project' && t.value) { var p = project(t.value); if (p) { n.area = p.area; var a = $('[data-note-field=area]'); if (a) a.value = p.area; } }
      n.updatedAt = Date.now(); save();
    }
    if (t.name === 'project' && t.form && t.form.dataset.form === 'task' && t.value) {
      var pr = project(t.value); if (pr) t.form.elements.area.value = pr.area;
    }
  });
  function autosize(ta) { ta.style.height = 'auto'; ta.style.height = Math.max(ta.scrollHeight, window.innerHeight * 0.5) + 'px'; }

  /* ================= drag & drop (pointer events: touch, pen, mouse) ================= */
  var drag = null, dragJustEnded = false;
  document.addEventListener('pointerdown', function (e) {
    var grip = e.target.closest('[data-drag]');
    if (!grip || (e.pointerType === 'mouse' && e.button !== 0)) return;
    var item = grip.closest('[data-sort-item]'); var list = item && item.parentElement;
    if (!item || !list || !list.hasAttribute('data-sort-list')) return;
    e.preventDefault();
    var rect = item.getBoundingClientRect();
    var ghost = item.cloneNode(true);
    ghost.classList.add('drag-ghost'); ghost.removeAttribute('data-sort-item');
    ghost.style.width = rect.width + 'px'; ghost.style.left = rect.left + 'px'; ghost.style.top = rect.top + 'px';
    document.body.appendChild(ghost);
    item.classList.add('drag-placeholder');
    item.style.opacity = '0.35';
    document.body.classList.add('dragging');
    drag = { id: item.dataset.sortItem, item: item, ghost: ghost, group: list.dataset.sortGroup, from: list, offY: e.clientY - rect.top, offX: e.clientX - rect.left, x: e.clientX, y: e.clientY, pid: e.pointerId, moved: false, startY: e.clientY, startX: e.clientX };
    if (navigator.vibrate) { try { navigator.vibrate(10); } catch (err) { /* ignore */ } }
    requestAnimationFrame(autoScroll);
  });
  document.addEventListener('pointermove', function (e) {
    if (!drag || e.pointerId !== drag.pid) return;
    e.preventDefault();
    drag.x = e.clientX; drag.y = e.clientY;
    if (Math.abs(drag.y - drag.startY) > 3 || Math.abs(drag.x - drag.startX) > 3) drag.moved = true;
    placeGhost(); placeItem();
  }, { passive: false });
  document.addEventListener('touchmove', function (e) { if (drag) e.preventDefault(); }, { passive: false });
  function placeGhost() { drag.ghost.style.left = (drag.x - drag.offX) + 'px'; drag.ghost.style.top = (drag.y - drag.offY) + 'px'; }
  function placeItem() {
    var under = document.elementFromPoint(drag.x, drag.y);
    if (!under) return;
    var list = under.closest('[data-sort-list]');
    if (!list || list.dataset.sortGroup !== drag.group) return;
    if (drag.group === 'tasks' && list !== drag.from) return;
    var kids = Array.prototype.filter.call(list.children, function (c) { return c.hasAttribute('data-sort-item') && c !== drag.item; });
    var before = null;
    for (var i = 0; i < kids.length; i++) { var r = kids[i].getBoundingClientRect(); if (drag.y < r.top + r.height / 2) { before = kids[i]; break; } }
    if (before) { if (drag.item.nextSibling !== before || drag.item.parentElement !== list) list.insertBefore(drag.item, before); }
    else if (list.lastElementChild !== drag.item) list.appendChild(drag.item);
  }
  function autoScroll() {
    if (!drag) return;
    var edge = 80, speed = 0;
    if (drag.y < edge + 50) speed = -Math.ceil((edge + 50 - drag.y) / 6);
    else if (drag.y > window.innerHeight - edge - 70) speed = Math.ceil((drag.y - (window.innerHeight - edge - 70)) / 6);
    if (speed) window.scrollBy(0, speed);
    if (drag.group === 'kanban') {
      var board = $('#board');
      if (board) {
        /* Hold at an edge to move the board one column at a time (predictable on narrow screens). */
        var zone = 44, dir = drag.x < zone ? -1 : drag.x > window.innerWidth - zone ? 1 : 0;
        var now = Date.now();
        if (!dir) drag.edgeSince = 0;
        else {
          if (!drag.edgeSince) drag.edgeSince = now;
          if (now - drag.edgeSince > 380 && now - (drag.lastJump || 0) > 1000) {
            var col = board.querySelector('.column');
            var step = col ? col.getBoundingClientRect().width + 12 : 300;
            try { board.scrollBy({ left: dir * step, behavior: 'smooth' }); } catch (e) { board.scrollLeft += dir * step; }
            drag.lastJump = now;
          }
        }
      }
    }
    if (speed || drag.group === 'kanban') placeItem();
    requestAnimationFrame(autoScroll);
  }
  function endDrag(e, cancelled) {
    if (!drag || (e && e.pointerId !== drag.pid)) return;
    var d = drag; drag = null;
    d.ghost.remove(); d.item.classList.remove('drag-placeholder'); d.item.style.opacity = '';
    document.body.classList.remove('dragging');
    dragJustEnded = true; setTimeout(function () { dragJustEnded = false; }, 350);
    if (cancelled || !d.moved) { render(); return; }
    var list = d.item.parentElement;
    var ids = Array.prototype.filter.call(list.children, function (c) { return c.hasAttribute('data-sort-item'); }).map(function (c) { return c.dataset.sortItem; });
    if (d.group === 'kanban') {
      var t = task(d.id); var key = list.dataset.sortList;
      if (t) {
        applyKanbanKey(t, key);
      }
      reorderIds(ids);
      save(); render();
      if (t && list !== d.from) toast('Moved to ' + label(kanbanCols(), key));
    } else {
      reorderIds(ids); save(); render();
    }
  }
  document.addEventListener('pointerup', function (e) { endDrag(e, false); });
  document.addEventListener('pointercancel', function (e) { endDrag(e, true); });

  /* ================= menu, toast, render ================= */
  function openMenu() {
    renderDrawer();
    $('#drawer').classList.add('on'); $('#shade').classList.add('on');
    $('#drawer').setAttribute('aria-hidden', 'false'); $('#menuBtn').setAttribute('aria-expanded', 'true');
    var cur = $('#drawer [aria-current="page"]') || $('#drawer .nav-link'); if (cur) { try { cur.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  function closeMenu() {
    var d = $('#drawer'); if (!d || !d.classList.contains('on')) return;
    d.classList.remove('on'); $('#shade').classList.remove('on');
    d.setAttribute('aria-hidden', 'true'); $('#menuBtn').setAttribute('aria-expanded', 'false');
  }
  function renderDrawer() {
    var counts = { inbox: sel.inbox().length, today: sel.today().length, upcoming: sel.upcoming().length, anytime: sel.anytime().length, someday: sel.someday().length };
    var active = ROUTES[ui.route.name].sub ? { note: 'notes', area: 'areas', project: 'projects' }[ui.route.name] : ui.route.name;
    $('#drawerNav').innerHTML = DRAWER_GROUPS.map(function (g) {
      return '<div class="group">' + g[0] + '</div>' + g[1].map(function (r) {
        return '<button class="nav-link" data-go="' + r + '"' + (r === active ? ' aria-current="page"' : '') + '>' + ICON[ROUTES[r].icon] + '<span>' + esc(ROUTES[r].title) + '</span>' + (counts[r] ? '<span class="badge">' + counts[r] + '</span>' : '') + '</button>';
      }).join('');
    }).join('');
  }
  var toastTimer, toastFn;
  function toast(msg, btnText, fn) {
    var el = $('#toast'); if (!el) return;
    $('#toastMsg').textContent = msg;
    var b = $('#toastBtn');
    if (btnText && fn) { b.hidden = false; b.textContent = btnText; toastFn = fn; } else { b.hidden = true; toastFn = null; }
    el.classList.add('on');
    clearTimeout(toastTimer); toastTimer = setTimeout(function () { el.classList.remove('on'); toastFn = null; }, btnText ? 5000 : 2600);
  }

  function routeTitle(r) {
    if (r.name === 'project') { var p = project(r.id); return p ? p.name : 'Project'; }
    if (r.name === 'note') { var n = byId(db.notes, r.id); return n && n.title ? n.title : 'Note'; }
    if (r.name === 'area') return label(areasList(), r.id) || 'Area';
    return ROUTES[r.name].title;
  }
  function render(resetScroll) {
    var r = ui.route; var main = $('#screen');
    var focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.input : null;
    var caret = focusKey ? document.activeElement.selectionStart : 0;
    var html;
    try { html = screens[r.name](r.id); }
    catch (err) { console.error(err); html = head('Something went wrong') + '<div class="empty">' + esc(err.message) + '</div><button class="btn block" style="margin-top:12px" data-act="resetDemo">Reset demo data</button>'; }
    main.innerHTML = html;
    main.setAttribute('data-route', r.name);
    $('#backBtn').disabled = !(ui.stack.length || r.name !== 'home');
    var tabRoute = ROUTES[r.name].sub ? { project: 'projects' }[r.name] : r.name;
    $all('.tab[data-go]').forEach(function (b) { if (b.dataset.go === tabRoute) b.setAttribute('aria-current', 'page'); else b.removeAttribute('aria-current'); });
    var title = routeTitle(r);
    $('#miniTitle').textContent = title;
    document.title = title + ' · Focus';
    if ($('#drawer').classList.contains('on')) renderDrawer();
    if (r.name === 'note') { var ta = $('.body-in'); if (ta) autosize(ta); }
    if (focusKey) { var inp = $('[data-input="' + focusKey + '"]'); if (inp) { inp.focus(); try { inp.setSelectionRange(caret, caret); } catch (e) { /* ignore */ } } }
    if (resetScroll) { window.scrollTo(0, 0); try { main.focus({ preventScroll: true }); } catch (e) { /* ignore */ } }
  }
  window.addEventListener('scroll', function () { $('#topbar').classList.toggle('scrolled', window.scrollY > 44); }, { passive: true });


