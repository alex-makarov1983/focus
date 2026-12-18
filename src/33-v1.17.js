  /* ================= v1.17: swipe a task (done / when), smart one-line add with chips, move all past-due at once ================= */
  APP_VERSION = '1.17.0';
  function nextDow(dow) { var d = parseYmd(today()), diff = (dow - d.getDay() + 7) % 7 || 7; return addDays(today(), diff); }
  var WHEN = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['weekend', 'Weekend'], ['nextweek', 'Next week'], ['pick', 'Pick a date…'], ['nodate', 'No date']];
  function whenDate(k) { return k === 'today' ? today() : k === 'tomorrow' ? addDays(today(), 1) : k === 'weekend' ? nextDow(6) : k === 'nextweek' ? nextDow(1) : ''; }

  /* ---------- quick “When / Move” sheet: from a swipe left, or a right-click on a computer ---------- */
  function whenSheet(id) {
    var t = task(id); if (!t) return;
    var lists = [['inbox', 'Inbox']], nl = nowList(), al = asapList();
    if (nl) lists.push([nl.id, nl.name]);
    if (al) lists.push([al.id, al.name]); else lists.push(['_urgent', 'ASAP (urgent)']);
    lists.push(['anytime', 'Anytime'], ['someday', 'Someday']);
    ordered(db.lists).forEach(function (l) { if (isCustomList(l.id) && !lists.some(function (x) { return x[0] === l.id; })) lists.push([l.id, l.name]); });
    openSheet(t.title, '<div class="when-sheet" data-id="' + esc(id) + '"><div class="muted small">When</div><div class="when-grid">' +
      WHEN.map(function (w) { return '<button type="button" class="when-b" data-act="whenSet" data-id="' + esc(id) + '" data-v="' + w[0] + '">' + esc(w[1]) + (whenDate(w[0]) ? '<span class="muted small">' + esc(fmtDate(whenDate(w[0]), { dow: true })) + '</span>' : '') + '</button>'; }).join('') +
      '</div><input type="date" class="when-pick" data-id="' + esc(id) + '" aria-label="Pick a date" hidden>' +
      '<div class="muted small" style="margin-top:12px">Move to</div><div class="when-grid">' + lists.map(function (l) { return '<button type="button" class="when-b" data-act="whenList" data-id="' + esc(id) + '" data-v="' + esc(l[0]) + '">' + esc(l[1]) + '</button>'; }).join('') + '</div>' +
      '<div class="btn-row" style="margin-top:12px"><button type="button" class="tiny-btn" data-act="editTask" data-id="' + esc(id) + '">Open task</button><button type="button" class="tiny-btn" data-act="toggleTask" data-id="' + esc(id) + '" data-close="1">Done</button></div></div>');
  }
  function snapshot(t) { return { date: t.date, time: t.time, list: t.list, priority: t.priority }; }
  function restore(id, s) { return function () { var x = task(id); if (x) { Object.assign(x, s); save(); render(); } }; }
  function applyDate(t, d) {
    var s = snapshot(t); t.date = d; if (!d) t.time = '';
    if (t.list === 'someday' && d) t.list = 'inbox';
    save(); closeSheet(true); render();
    toast(d ? 'Moved to ' + fmtDate(d, { dow: true }) : 'Date cleared', 'Undo', restore(t.id, s));
  }
  actions.whenSet = function (el) {
    var t = task(el.dataset.id); if (!t) return;
    if (el.dataset.v === 'pick') { var p = $('#sheet .when-pick'); if (p) { p.hidden = false; p.value = t.date || today(); try { p.showPicker(); } catch (e) { p.focus(); } } return; }
    applyDate(t, whenDate(el.dataset.v));
  };
  document.addEventListener('change', function (e) { if (e.target.classList && e.target.classList.contains('when-pick') && e.target.value) { var t = task(e.target.dataset.id); if (t) applyDate(t, e.target.value); } });
  actions.whenList = function (el) {
    var t = task(el.dataset.id); if (!t) return;
    var s = snapshot(t), v = el.dataset.v, name;
    if (v === '_urgent') { t.priority = 'urgent'; if (t.list === 'someday') t.list = 'inbox'; name = 'ASAP'; }
    else { t.list = v; var l = listById(v); name = l ? l.name : v; if (v === 'anytime' || v === 'someday') { t.date = ''; t.time = ''; } }
    save(); closeSheet(true); render();
    toast('Moved to ' + name, 'Undo', restore(t.id, s));
  };

  /* ---------- swipe a task row: right = done, left = When / Move ---------- */
  var sw = null, swClick = null;
  /* what a swipe to the right does (1.21: Someday / Backlog) */
  var swipeRight = function (id) { actions.toggleTask({ dataset: { id: id } }); };
  /* the release of a swipe can turn into a tap on the row; swallow only that one */
  document.addEventListener('click', function (e) { var c = swClick; if (!c) return; swClick = null; if (Date.now() - c.t < 500 && c.row.contains(e.target)) { e.preventDefault(); e.stopPropagation(); } }, true);
  function swipeRow(target) {
    var row = target.closest && target.closest('.task, .fc-row');
    if (!row || row.closest('.cal-grip, .tblock-wrap') || !row.querySelector('[data-act=toggleTask], [data-act=editTask]')) return null;
    var idEl = row.querySelector('[data-id]'); return idEl ? { row: row, id: idEl.dataset.id } : null;
  }
  document.addEventListener('pointerdown', function (e) {
    sw = null;
    if (e.pointerType !== 'touch' || drag || cdrag) return;
    if (e.target.closest('[data-drag],[data-cal-drag],input,textarea,select,.check')) return;
    var r = swipeRow(e.target); if (!r || r.row.classList.contains('done')) return;
    sw = { x: e.clientX, y: e.clientY, pid: e.pointerId, row: r.row, id: r.id, on: false, dx: 0 };
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (!sw || e.pointerId !== sw.pid) return;
    if (drag) { sw = null; return; }
    var dx = e.clientX - sw.x, dy = e.clientY - sw.y;
    if (!sw.on) {
      if (Math.abs(dy) > 12 && Math.abs(dy) > Math.abs(dx)) { sw = null; return; }
      if (Math.abs(dx) < 14 || Math.abs(dx) < Math.abs(dy) * 1.4) return;
      sw.on = true; lpCancel(); sw.row.classList.add('swiping');
    }
    sw.dx = dx;
    sw.row.style.transform = 'translateX(' + Math.max(-140, Math.min(140, dx)) + 'px)';
    sw.row.classList.toggle('sw-done', dx > 80); sw.row.classList.toggle('sw-when', dx < -80);
  }, true);
  function endSwipe(e, cancel) {
    if (!sw || (e && e.pointerId !== sw.pid)) return;
    var s = sw; sw = null; if (!s.on) return;
    s.row.style.transform = ''; s.row.classList.remove('swiping', 'sw-done', 'sw-when');
    swClick = { row: s.row, t: Date.now() };
    if (cancel) return;
    if (s.dx > 80) swipeRight(s.id);
    else if (s.dx < -80) whenSheet(s.id);
  }
  document.addEventListener('pointerup', function (e) { endSwipe(e, false); }, true);
  document.addEventListener('pointercancel', function (e) { endSwipe(e, true); }, true);
  /* a computer: right-click a task for the same menu */
  document.addEventListener('contextmenu', function (e) {
    if (e.defaultPrevented || !e.target.closest || e.target.closest('input,textarea,a')) return;
    var r = swipeRow(e.target); if (!r || !task(r.id)) return;
    e.preventDefault(); whenSheet(r.id);
  });

  /* ---------- smart one-line add: understands dates, times, ! and #project; chips under the line ---------- */
  function smartParse(text) { try { var it = parseItem(text); return it && it.kind === 'task' && it.f.title ? it.f : null; } catch (e) { return null; } }
  function smartHint(f) {
    if (!f) return '';
    var b = [];
    if (f.date) b.push('📅 ' + fmtDate(f.date, { dow: true })); if (f.time) b.push('🕑 ' + f.time); if (f.priority === 'urgent') b.push('❗ ASAP');
    if (f.project) { var p = project(f.project); if (p) b.push('# ' + p.name); }
    if (f.delegatedTo) b.push('@' + f.delegatedTo);
    return b.length ? '<span class="qa-parse">' + b.map(esc).join(' · ') + ' — “' + esc(f.title) + '”</span>' : '';
  }
  var QA_CHIPS = [['today', 'Today'], ['tomorrow', 'Tomorrow'], ['saturday', 'Weekend'], ['next week', 'Next week'], ['!', '❗ ASAP'], ['_now', 'Now']];
  var _quickAddHtml117 = quickAddHtml;
  quickAddHtml = function (ctx, slot) {
    var h = _quickAddHtml117(ctx, slot);
    var chips = '<div class="qa-chips" hidden>' + QA_CHIPS.filter(function (c) { return c[0] !== '_now' || (nowList() && !(ctx && ctx.list === (nowList() || {}).id)); }).map(function (c) { return '<button type="button" class="qa-chip" data-act="qaChip" data-qa-chip="' + esc(c[0]) + '">' + esc(c[1]) + '</button>'; }).join('') + '</div><div class="qa-hint" aria-live="polite"></div>';
    return h.replace(/<\/form>$/, chips + '</form>');
  };
  addTaskBtn = function (ctx) { return quickAddHtml(ctx); };
  document.addEventListener('focusin', function (e) { if (e.target.classList && e.target.classList.contains('qa-in')) { var c = e.target.form && e.target.form.querySelector('.qa-chips'); if (c) c.hidden = false; } });
  document.addEventListener('input', function (e) {
    if (!e.target.classList || !e.target.classList.contains('qa-in')) return;
    var h = e.target.form && e.target.form.querySelector('.qa-hint'); if (!h) return;
    var raw = e.target.value, f = smartParse(raw);
    if (f && (!(f.date || f.time || f.priority || f.project || f.delegatedTo) || raw.trim().toLowerCase().indexOf(f.title.toLowerCase()) !== 0)) f = null;
    h.innerHTML = smartHint(f);
  });
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.qa-chip')) e.preventDefault(); });
  actions.qaChip = function (c) {
    var form = c.closest('form'), inp = form && form.elements.title; if (!inp) return;
    if (c.dataset.qaChip === '_now') { var on = form.dataset.toNow !== '1'; form.dataset.toNow = on ? '1' : ''; c.setAttribute('aria-pressed', String(on)); }
    else {
      var tok = c.dataset.qaChip, v = inp.value.replace(/\s+$/, '');
      if (tok === '!') {
        var has = /(^|\s)!(?=\s|$)/.test(v);
        v = has ? v.replace(/(^|\s)!(?=\s|$)/g, '') : v + ' !';
        c.setAttribute('aria-pressed', String(!has));
      } else {
        /* one date at a time: a new date chip replaces the one before */
        v = v.replace(/(^|\s)(today|tomorrow|saturday|next week)(?=\s|$)/gi, '') + ' ' + tok;
        $all('[data-qa-chip]', form).forEach(function (b) { if (b.dataset.qaChip !== '_now' && b.dataset.qaChip !== '!') b.setAttribute('aria-pressed', String(b === c)); });
      }
      inp.value = v.replace(/\s+/g, ' ').replace(/^\s/, '') + ' ';
    }
    inp.focus(); inp.dispatchEvent(new Event('input', { bubbles: true }));
  };
  var _quickTask117 = submitters.quickTask;
  submitters.quickTask = function (form) {
    var inp = form.elements.title, raw = inp ? inp.value : '', f = smartParse(raw), toNow = form.dataset.toNow === '1';
    if (f && !(f.date || f.time || f.priority || f.project || f.delegatedTo)) f = null; /* nothing recognised: keep the words as typed */
    /* only words at the end count (“Call bank tomorrow 10:30 !”), so a title like “Today’s plan” stays as typed */
    if (f && raw.trim().toLowerCase().indexOf(f.title.toLowerCase()) !== 0) f = null;
    if (f && f.title) inp.value = f.title;
    var ids = {}; db.tasks.forEach(function (x) { ids[x.id] = 1; });
    _quickTask117(form);
    var t = db.tasks.filter(function (x) { return !ids[x.id]; })[0] || null;
    if (!t) return;
    if (f) {
      if (f.date) t.date = f.date; if (f.time) t.time = f.time; if (f.priority) t.priority = f.priority;
      if (f.project) { t.project = f.project; var p = project(f.project); if (p) t.area = p.area; }
      if (f.area) t.area = f.area;
      if (f.delegatedTo) { t.delegatedTo = f.delegatedTo; if (db.settings.assistants && db.settings.assistants.indexOf(f.delegatedTo) < 0) db.settings.assistants.push(f.delegatedTo); }
    }
    if (toNow && nowList()) t.list = nowList().id;
    if (f || toNow) { save(); render(); var nx = $('#screen .quick-add[data-slot="' + form.dataset.slot + '"] .qa-in'); if (nx) { try { nx.focus({ preventScroll: true }); } catch (e) { nx.focus(); } } }
  };

  /* ---------- Past due: move all at once ---------- */
  function moveAllOverdue(d) {
    var ts = overdueTasks(); if (!ts.length) return;
    var snaps = ts.map(function (t) { return [t.id, snapshot(t)]; });
    ts.forEach(function (t) { t.date = d; });
    save(); render();
    toast(plural(ts.length, 'task') + ' moved to ' + fmtDate(d, { dow: true }), 'Undo', function () { snaps.forEach(function (s) { var x = task(s[0]); if (x) Object.assign(x, s[1]); }); save(); render(); });
  }
  actions.overdueAll = function (el) { moveAllOverdue(whenDate(el.dataset.v)); };
  function overdueBtns() { return '<div class="btn-row od-all"><span class="muted small">Move all to</span><button type="button" class="tiny-btn" data-act="overdueAll" data-v="today">Today</button><button type="button" class="tiny-btn" data-act="overdueAll" data-v="tomorrow">Tomorrow</button><button type="button" class="tiny-btn" data-act="overdueAll" data-v="nextweek">Next week</button></div>'; }
  var _overdue117 = screens.overdue;
  screens.overdue = function () { var h = _overdue117(); return overdueTasks().length ? h.replace('<div class="list"', overdueBtns() + '<div class="list"') : h; };
  var _homeInner117 = _home112;
  _home112 = function () {
    var h = _homeInner117();
    if (!overdueTasks().length) return h;
    var i = h.indexOf('<div class="section"><h2>Past due'); if (i < 0) return h;
    var j = h.indexOf('</div>', i) + 6;
    return h.slice(0, j) + overdueBtns() + h.slice(j);
  };
  if (db) syncMeta(db);

