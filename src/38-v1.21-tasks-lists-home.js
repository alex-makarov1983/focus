  /* ================= v1.21: task form and swipes, more lists per task, priorities and statuses, Upcoming group, Home edit mode, stats, time left, important days ================= */
  APP_VERSION = '1.21.0';

  /* ---------- new date lists: next month, this year, next year ---------- */
  var MORE_SMART = ['nextmonth', 'year', 'nextyear'];
  LIST_DEFAULTS.push({ id: 'nextmonth', name: 'Next month', builtin: true }, { id: 'year', name: 'This year', builtin: true }, { id: 'nextyear', name: 'Next year', builtin: true });
  Array.prototype.push.apply(SMART_DATE, MORE_SMART);
  ROUTES.nextmonth = { title: 'Next month', icon: ROUTES.calendar.icon };
  ROUTES.year = { title: 'This year', icon: ROUTES.calendar.icon };
  ROUTES.nextyear = { title: 'Next year', icon: ROUTES.calendar.icon };
  var _smartRange121 = smartRange;
  smartRange = function (id) {
    if (MORE_SMART.indexOf(id) < 0) return _smartRange121(id);
    var p = parseYmd(today()), Y = p.getFullYear();
    var nm0 = ymd(new Date(Y, p.getMonth() + 1, 1)), nm1 = ymd(new Date(Y, p.getMonth() + 2, 0)), after = addDays(nm1, 1);
    if (id === 'nextmonth') return [nm0, nm1];
    if (id === 'year') return [after, ymd(new Date(Y, 11, 31))];
    var ny0 = ymd(new Date(Y + 1, 0, 1)); return [after > ny0 ? after : ny0, ymd(new Date(Y + 1, 11, 31))];
  };
  MORE_SMART.forEach(function (id) {
    sel.smart[id] = function () { return db.tasks.filter(function (t) { return active(t) && t.list !== 'someday' && inSmart(t, id); }).sort(byDateOrder); };
    screens[id] = function () { return smartScreen(id); };
  });

  /* ---------- a task can sit in more than one list ---------- */
  function alsoIn(t, id) { return Array.isArray(t.alsoLists) && t.alsoLists.indexOf(id) >= 0; }
  function withAlso(xs, id) {
    var seen = {}; xs.forEach(function (t) { seen[t.id] = 1; });
    var more = db.tasks.filter(function (t) { return !seen[t.id] && isOpen(t) && t.status !== 'paused' && alsoIn(t, id); });
    return more.length ? xs.concat(more) : xs;
  }
  var _inList121 = sel.inList;
  sel.inList = function (id) { return withAlso(_inList121(id), id); };
  ['inbox', 'anytime', 'someday'].forEach(function (id) { var f = sel[id]; if (typeof f === 'function') sel[id] = function () { return withAlso(f.apply(this, arguments), id); }; });

  /* ---------- tags that are places put the task in that location ---------- */
  var PLACE_ALIAS = { moscow: ['moscow', 'russia'], russia: ['russia', 'moscow'], usa: ['usa', 'us', 'united states'], online: ['online'], bali: ['bali'] };
  function tagLocation(tagId, d) {
    d = d || db; var g = byId(d.tags, tagId); if (!g) return null;
    var n = String(g.name).trim().toLowerCase(), names = PLACE_ALIAS[n] || [n];
    for (var i = 0; i < names.length; i++) { var lo = (d.locations || []).filter(function (x) { return String(x.name).trim().toLowerCase() === names[i]; })[0]; if (lo) return lo; }
    return null;
  }
  function placeTags(d) { d = d || db; return ordered(d.tags || []).filter(function (g) { return tagLocation(g.id, d); }); }
  function applyTagLocation(t, d, onlyIfEmpty) {
    if (!t || !Array.isArray(t.tags) || !t.tags.length || (onlyIfEmpty && t.location)) return;
    for (var i = t.tags.length - 1; i >= 0; i--) { var lo = tagLocation(t.tags[i], d); if (lo) { t.location = lo.id; return; } }
  }

  /* ---------- data ---------- */
  var _normalize121 = normalize;
  normalize = function (d) {
    d = _normalize121(d);
    var L = d.settings.layout;
    if (!L.v121) {
      /* priorities: Now, ASAP, High, Medium, Low */
      var ps = d.priorities, now = ps.filter(function (p) { return String(p.name).trim().toLowerCase() === 'now'; })[0];
      if (!now) { now = { id: 'now', name: 'Now', color: 'purple' }; ps.push(now); }
      var u = byId(ps, 'urgent'); if (u) u.name = 'ASAP';
      [now.id, 'urgent', 'high', 'medium', 'low'].forEach(function (id, i) { var p = byId(ps, id); if (p) p.order = i + 1; });
      ps.forEach(function (p) { if ([now.id, 'urgent', 'high', 'medium', 'low'].indexOf(p.id) < 0) p.order = 10 + (p.order || 0); });
      /* statuses: Not started, In progress, Followup, Done, Paused, Archived */
      [['todo', 'Not started'], ['doing', 'In progress'], ['followup', 'Followup'], ['done', 'Done'], ['paused', 'Paused'], ['archived', 'Archived']].forEach(function (x, i) {
        var s = byId(d.statuses, x[0]); if (s) { s.name = x[1]; s.order = i + 1; }
      });
      /* tags: Online joins Moscow, Bali, USA */
      if (!d.tags.some(function (g) { return String(g.name).trim().toLowerCase() === 'online'; })) d.tags.push({ id: 'online', name: 'Online', color: 'teal', order: (d.tags.length || 0) + 1 });
      /* lists: Someday is the backlog; a list for things to buy */
      var sd = byId(d.lists, 'someday'); if (sd) sd.name = 'Someday / Backlog';
      if (!d.lists.some(function (l) { return String(l.name).trim().toLowerCase() === 'купить'; })) d.lists.push({ id: 'l_buy', name: 'Купить', builtin: false, order: 60 });
      d.tasks.forEach(function (t) { applyTagLocation(t, d, true); });
      if (!L.tileVis || typeof L.tileVis !== 'object') L.tileVis = {};
      MORE_SMART.forEach(function (id) { if (L.tileVis['list:' + id] == null) L.tileVis['list:' + id] = false; });
      L.v121 = true;
    }
    if (!Array.isArray(d.importantDays)) d.importantDays = [];
    d.tasks.forEach(function (t) {
      if (t.alsoLists != null) {
        var ok = Array.isArray(t.alsoLists) ? t.alsoLists.filter(function (id, i, a) { return id !== t.list && a.indexOf(id) === i && (id === 'inbox' || id === 'anytime' || id === 'someday' || byId(d.lists, id)); }) : [];
        if (ok.length) t.alsoLists = ok; else delete t.alsoLists;
      }
    });
    syncMeta(d);
    return d;
  };
  var _syncMeta121 = syncMeta;
  syncMeta = function (d) {
    _syncMeta121(d);
    if (ROUTES.archive) ROUTES.archive.title = 'Archive';
    var g0 = DRAWER_GROUPS[0][1], at = g0.indexOf('month');
    MORE_SMART.slice().reverse().forEach(function (r) { if (g0.indexOf(r) < 0) g0.splice(at >= 0 ? at + 1 : g0.length, 0, r); });
  };

  /* ---------- repeat: every two weeks, every N days ---------- */
  REPEATS.splice(3, 0, ['biweekly', 'Every two weeks']);
  var _nextDate121 = nextDate;
  nextDate = function (d, rep) {
    if (rep === 'biweekly') return addDays(d, 14);
    var m = /^days:(\d+)$/.exec(rep || ''); if (m) return addDays(d, Math.max(1, +m[1]));
    return _nextDate121(d, rep);
  };
  var _label121 = label;
  label = function (list, v) {
    if (list === REPEATS) { var m = /^days:(\d+)$/.exec(v || ''); if (m) return 'Every ' + m[1] + ' days'; }
    return _label121(list, v);
  };

  /* ---------- new tasks go to the top of Inbox ---------- */
  placeNewInbox = function (t, section) {
    if (!t || t.list !== 'inbox') return;
    if (section) { t.order = sectionEndOrder(section); return; }
    var m = Infinity;
    db.tasks.forEach(function (x) { if (x !== t && x.list === 'inbox' && typeof x.order === 'number' && x.order < m) m = x.order; });
    (db.headings || []).forEach(function (h) { if (typeof h.order === 'number' && h.order < m) m = h.order; });
    t.order = (m === Infinity ? 1 : m) - 1;
  };

  /* ---------- the task form ---------- */
  function fieldBySpan(form, text) { return $all('.field > span:first-child', form).filter(function (s) { return s.textContent.trim().indexOf(text) === 0; }).map(function (s) { return s.parentNode; })[0] || null; }
  function linkRows(links) {
    return links.map(function (u, i) {
      var short = String(u).replace(/^https?:\/\/(www\.)?/i, '').replace(/\/$/, '');
      return '<div class="lk-row"><a href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(short) + '</a><button type="button" class="lk-x" data-act="rmLink" data-i="' + i + '" aria-label="Remove link ' + esc(short) + '">×</button></div>';
    }).join('');
  }
  function formLinks(form) { var ta = form.elements.links; return ta ? ta.value.split('\n').map(function (x) { return x.trim(); }).filter(Boolean) : []; }
  function setFormLinks(form, links) {
    form.elements.links.value = links.join('\n');
    var box = form.querySelector('.lk-list'); if (box) box.innerHTML = linkRows(links);
    form.dataset.dirty = '1';
  }
  function addFormLink(form, raw) {
    var u = String(raw || '').trim(); if (!u) return false;
    if (!/^[a-z]+:\/\//i.test(u)) u = 'https://' + u;
    if (!/^https?:\/\/[^\s.]+\.[^\s]+$/i.test(u)) { toast('That doesn’t look like a link'); return false; }
    var links = formLinks(form); if (links.indexOf(u) < 0) links.push(u);
    setFormLinks(form, links); return true;
  }
  actions.addLink = function (el) { var form = el.closest('form'), inp = form.querySelector('[data-link-in]'); if (addFormLink(form, inp.value)) inp.value = ''; inp.focus(); };
  actions.rmLink = function (el) { var form = el.closest('form'), links = formLinks(form); links.splice(+el.dataset.i, 1); setFormLinks(form, links); };
  document.addEventListener('keydown', function (e) {
    var el = e.target; if (e.key !== 'Enter' || !el || !el.hasAttribute || !el.hasAttribute('data-link-in')) return;
    e.preventDefault(); var form = el.closest('form'); if (addFormLink(form, el.value)) el.value = '';
  });
  function aiUrls(form) {
    var E = form.elements, q = String(E.title.value || '').trim(), n = String(E.notes && E.notes.value || '').trim();
    var p = 'Help me research this task: ' + q + (n ? '\n\n' + n.slice(0, 1200) : '');
    return { claude: 'https://claude.ai/new?q=' + encodeURIComponent(p), gpt: 'https://chatgpt.com/?q=' + encodeURIComponent(p) };
  }
  actions.aiStart = function (el) {
    var form = el.closest('form'), u = aiUrls(form);
    window.open(el.dataset.ai === 'gpt' ? u.gpt : u.claude, '_blank', 'noopener');
    var inp = form.elements.aiChat; if (inp) inp.focus();
    toast('Paste the chat link here when you’re done');
  };
  function alsoListsHtml(t, ctx) {
    var cur = t ? (t.alsoLists || []) : (ctx && ctx.alsoLists) || [];
    var opts = [['inbox', (listById('inbox') || {}).name || 'Inbox'], ['anytime', (listById('anytime') || {}).name || 'Anytime'], ['someday', (listById('someday') || {}).name || 'Someday']]
      .concat(ordered(db.lists).filter(function (l) { return isCustomList(l.id); }).map(function (l) { return [l.id, l.name]; }));
    return '<div class="field also-lists"><span>Also in lists</span><div class="also-chips">' + opts.map(function (o) {
      return '<label class="also-chip"><input type="checkbox" name="alsoList" value="' + esc(o[0]) + '"' + (cur.indexOf(o[0]) >= 0 ? ' checked' : '') + '><span>' + esc(o[1]) + '</span></label>';
    }).join('') + '</div></div>';
  }
  var _taskForm121 = taskForm;
  taskForm = function (t, ctx) {
    _taskForm121(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form || form.dataset.v121) return;
    form.dataset.v121 = '1';
    var E = form.elements, desc = E.notes ? E.notes.closest('label') : null;
    /* new date lists in the List picker */
    if (E.list && !E.list.querySelector('option[value="_nextmonth"]')) {
      var after = E.list.querySelector('option[value="_month"]');
      MORE_SMART.slice().reverse().forEach(function (id) {
        var o = document.createElement('option'); o.value = '_' + id; o.textContent = (listById(id) || {}).name || ROUTES[id].title;
        if (after) E.list.insertBefore(o, after.nextSibling); else E.list.appendChild(o);
      });
    }
    /* repeat every N days */
    if (E.repeat) {
      var cur = t ? t.repeat || '' : '', m = /^days:(\d+)$/.exec(cur);
      var od = document.createElement('option'); od.value = 'days'; od.textContent = 'Every … days'; E.repeat.appendChild(od);
      if (m) { var oc = document.createElement('option'); oc.value = cur; oc.textContent = 'Every ' + m[1] + ' days'; E.repeat.insertBefore(oc, od); E.repeat.value = cur; }
      E.repeat.closest('label').insertAdjacentHTML('beforeend', '<input type="number" name="repeatDays" class="repeat-days" min="1" max="365" inputmode="numeric" placeholder="Days" value="' + (m ? m[1] : '') + '" aria-label="Repeat every how many days"' + (E.repeat.value === 'days' ? '' : ' hidden') + '>');
    }
    /* links, one at a time */
    var linkLab = E.links ? E.links.closest('label') : null, linkBlock = null;
    if (linkLab) {
      var nx = linkLab.nextElementSibling; if (nx && nx.classList.contains('link-chips')) nx.remove();
      var ta = E.links;
      linkBlock = document.createElement('div'); linkBlock.className = 'field links-field';
      linkBlock.innerHTML = '<span>Links</span><div class="lk-list">' + linkRows(formLinks(form)) + '</div><div class="lk-add"><input type="url" data-link-in inputmode="url" autocapitalize="off" spellcheck="false" placeholder="Paste a link" aria-label="New link"><button type="button" class="tiny-btn" data-act="addLink">Add</button></div>';
      linkLab.replaceWith(linkBlock); ta.hidden = true; linkBlock.appendChild(ta);
    }
    /* AI research link with buttons to start a chat */
    var aiLab = E.aiChat ? E.aiChat.closest('label') : null, aiBlock = null;
    if (aiLab) {
      aiLab.querySelector('span').textContent = 'AI research link';
      E.aiChat.placeholder = 'Paste the link to a Claude or ChatGPT chat';
      aiBlock = document.createElement('div'); aiBlock.className = 'ai-block';
      aiLab.parentNode.insertBefore(aiBlock, aiLab);
      var openChip = aiLab.nextElementSibling && aiLab.nextElementSibling.classList.contains('link-chips') ? aiLab.nextElementSibling : null;
      aiBlock.appendChild(aiLab);
      aiBlock.insertAdjacentHTML('beforeend', '<div class="ai-start"><button type="button" class="tiny-btn" data-act="aiStart" data-ai="claude">Ask Claude ↗</button><button type="button" class="tiny-btn" data-act="aiStart" data-ai="gpt">Ask ChatGPT ↗</button></div>');
      if (openChip) aiBlock.querySelector('.ai-start').appendChild(openChip.querySelector('a') || openChip);
      if (openChip && openChip.parentNode) openChip.remove();
      var res = form.querySelector('.ai-research'); if (res) aiBlock.appendChild(res);
    }
    /* location gets its own row; Area sits next to Delegated to */
    var locSel = E.location, locLab = locSel ? locSel.closest('label') : null, locField = null;
    if (locLab) {
      var pair = locLab.parentNode;
      locField = locLab; locField.querySelector('span').textContent = 'Location';
      var dl = E.delegatedTo ? E.delegatedTo.closest('label') : null;
      if (dl && pair) { pair.appendChild(dl); }
    }
    /* under the description: subtasks, links, AI link, notes, photos, location */
    var subs = fieldBySpan(form, 'Subtasks'), photos = fieldBySpan(form, 'Photos'), notesBox = form.querySelector('[data-note-links]');
    if (desc) {
      var anchor = desc;
      [subs, linkBlock, aiBlock, notesBox, photos, locField].forEach(function (el) { if (el && el !== anchor) { anchor.parentNode.insertBefore(el, anchor.nextSibling); anchor = el; } });
      var hint = desc.nextElementSibling; if (hint && hint.matches && hint.matches('p.hint') && hint !== subs) { /* keep the description hint right under it */ desc.parentNode.insertBefore(hint, desc.nextSibling); }
    }
    /* also in other lists */
    var listRow = E.list ? E.list.closest('.fields2') : null;
    if (listRow) listRow.insertAdjacentHTML('afterend', alsoListsHtml(t, ctx));
    /* the buttons at the bottom */
    var acts = form.querySelector('.actions');
    if (acts && t) {
      acts.className = 'actions task-acts';
      acts.innerHTML = '<button type="button" class="btn ghost" data-act="toggleTask" data-id="' + esc(t.id) + '" data-close="1">' + (t.done ? 'Not done' : 'Done') + '</button>' +
        '<button type="button" class="btn ghost" data-act="formBacklog">Move to backlog</button>' +
        '<button type="button" class="btn ghost" data-act="formArchive">Archive</button>' +
        '<button type="button" class="btn ghost danger-text" data-act="deleteTask" data-id="' + esc(t.id) + '">Delete</button>' +
        '<button type="button" class="btn ghost" data-act="dupTask" data-id="' + esc(t.id) + '">Duplicate</button>';
    }
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || el.name !== 'repeat' || !el.closest('form[data-form=task]')) return;
    var n = el.closest('label').querySelector('.repeat-days'); if (!n) return;
    n.hidden = el.value !== 'days'; if (!n.hidden) n.focus();
  });
  function submitForm(form) { if (form.requestSubmit) form.requestSubmit(); else form.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); }
  actions.formBacklog = function (el) {
    var form = el.closest('form'), E = form.elements;
    if (E.list) E.list.value = 'someday';
    if (E.date) E.date.value = ''; if (E.time) E.time.value = '';
    form.dataset.toast = 'Moved to ' + ((listById('someday') || {}).name || 'Someday');
    submitForm(form);
  };
  actions.formArchive = function (el) {
    var form = el.closest('form'), E = form.elements;
    if (E.status && E.status.querySelector('option[value=archived]')) E.status.value = 'archived';
    form.dataset.toast = 'Archived';
    submitForm(form);
  };
  var _submitTask121 = submitters.task;
  submitters.task = function (form) {
    var E = form.elements;
    var li = form.querySelector('[data-link-in]'); if (li && li.value.trim()) { addFormLink(form, li.value); li.value = ''; delete form.dataset.dirty; }
    if (E.repeat && E.repeat.value === 'days') {
      var n = parseInt(E.repeatDays && E.repeatDays.value, 10);
      if (n > 0) { var v = 'days:' + Math.min(365, n); if (!E.repeat.querySelector('option[value="' + v + '"]')) { var o = document.createElement('option'); o.value = v; o.textContent = v; E.repeat.appendChild(o); } E.repeat.value = v; }
      else E.repeat.value = '';
    }
    if (!form.dataset.id && !form.dataset.preId) form.dataset.preId = uid();
    var id = form.dataset.id || form.dataset.preId, before = task(id);
    var pick = E.list ? E.list.value : '', smart = /^_(nextmonth|year|nextyear)$/.exec(pick);
    if (smart) {
      var keep = before && before.list !== 'someday' ? before.list : 'inbox';
      E.list.value = E.list.querySelector('option[value="' + keep + '"]') ? keep : 'inbox';
      if (E.date && (!E.date.value || !inSmart({ date: E.date.value }, smart[1]))) E.date.value = smartDate(smart[1]);
    }
    var hasAlso = !!form.querySelector('.also-lists'), also = $all('[name=alsoList]:checked', form).map(function (x) { return x.value; });
    var msg = form.dataset.toast; delete form.dataset.toast;
    _submitTask121(form);
    var t = task(form.dataset.id || form.dataset.preId || id); if (!t) return;
    if (hasAlso) { var ok = also.filter(function (x) { return x !== t.list; }); if (ok.length) t.alsoLists = ok; else delete t.alsoLists; }
    applyTagLocation(t);
    save(); if (!sheetOpen()) render();
    if (msg) toast(msg);
  };

  /* leaving the app or the page while editing saves the task */
  function flushSheet() { var f = $('#sheet form[data-dirty="1"][data-form=task]'); if (f && String(f.elements.title.value || '').trim()) closeSheet(); }
  document.addEventListener('visibilitychange', function () { if (document.visibilityState === 'hidden') flushSheet(); });
  window.addEventListener('pagehide', flushSheet);
  window.addEventListener('hashchange', flushSheet, true);

  /* ---------- swipes: right = Someday / Backlog, left = a sheet with everything ---------- */
  swipeRight = function (id) {
    var t = task(id); if (!t) return;
    var s = { list: t.list, date: t.date, time: t.time };
    t.list = 'someday'; t.date = ''; t.time = '';
    save(); render();
    toast('Moved to ' + ((listById('someday') || {}).name || 'Someday'), 'Undo', function () { var x = task(id); if (x) { Object.assign(x, s); save(); render(); } });
  };
  whenSheet = function (id) {
    var t = task(id); if (!t) return;
    var lists = [['inbox', 'Inbox'], ['anytime', 'Anytime'], ['someday', 'Someday / Backlog']].map(function (x) { var l = listById(x[0]); return [x[0], l ? l.name : x[1]]; });
    ordered(db.lists).forEach(function (l) { if (isCustomList(l.id)) lists.push([l.id, l.name]); });
    var btn = function (act, v, text, on, sub) { return '<button type="button" class="when-b' + (on ? ' on' : '') + '" data-act="' + act + '" data-id="' + esc(id) + '" data-v="' + esc(v) + '"' + (on != null ? ' aria-pressed="' + !!on + '"' : '') + '>' + esc(text) + (sub ? '<span class="muted small">' + esc(sub) + '</span>' : '') + '</button>'; };
    var html = '<div class="when-sheet" data-id="' + esc(id) + '">' +
      '<div class="muted small">When</div><div class="when-grid">' + WHEN.map(function (w) { return btn('whenSet', w[0], w[1], null, whenDate(w[0]) ? fmtDate(whenDate(w[0]), { dow: true }) : ''); }).join('') + '</div>' +
      '<input type="date" class="when-pick" data-id="' + esc(id) + '" aria-label="Pick a date" hidden>' +
      '<div class="muted small sw-h">List</div><div class="when-grid">' + lists.map(function (l) { return btn('whenList', l[0], l[1], t.list === l[0]); }).join('') + '</div>' +
      '<div class="muted small sw-h">Priority</div><div class="when-grid five">' + ordered(db.priorities).map(function (p) { return btn('swPrio', p.id, p.name, t.priority === p.id); }).join('') + '</div>' +
      '<div class="muted small sw-h">Project</div><select class="sw-proj" data-id="' + esc(id) + '" aria-label="Project"><option value="">No project</option>' + db.projects.filter(function (p) { return p.status !== 'completed' || p.id === t.project; }).map(function (p) { return '<option value="' + esc(p.id) + '"' + (t.project === p.id ? ' selected' : '') + '>' + esc(p.name) + '</option>'; }).join('') + '</select>' +
      (placeTags().length ? '<div class="muted small sw-h">Location</div><div class="when-grid">' + placeTags().map(function (g) { return btn('swPlace', g.id, g.name, hasTag(t, g.id)); }).join('') + '</div>' : '') +
      '<div class="sw-acts"><button type="button" class="btn ghost" data-act="editTask" data-id="' + esc(id) + '">Open</button><button type="button" class="btn ghost" data-act="toggleTask" data-id="' + esc(id) + '" data-close="1">Done</button>' +
      '<button type="button" class="btn ghost" data-act="swArchive" data-id="' + esc(id) + '">Archive</button><button type="button" class="btn ghost danger-text" data-act="swDelete" data-id="' + esc(id) + '">Delete</button></div></div>';
    openSheet(t.title, html);
  };
  function swUndo(t) { var s = JSON.parse(JSON.stringify(t)); return function () { var x = task(s.id); if (x) { Object.keys(x).forEach(function (k) { delete x[k]; }); Object.assign(x, s); save(); render(); } }; }
  actions.whenList = function (el) {
    var t = task(el.dataset.id); if (!t) return;
    var u = swUndo(t), v = el.dataset.v, l = listById(v);
    t.list = v; if (v === 'anytime' || v === 'someday') { t.date = ''; t.time = ''; }
    if (Array.isArray(t.alsoLists)) { t.alsoLists = t.alsoLists.filter(function (x) { return x !== v; }); if (!t.alsoLists.length) delete t.alsoLists; }
    save(); closeSheet(true); render(); toast('Moved to ' + (l ? l.name : v), 'Undo', u);
  };
  actions.swPrio = function (el) {
    var t = task(el.dataset.id); if (!t) return; var u = swUndo(t), p = byId(db.priorities, el.dataset.v);
    t.priority = el.dataset.v; save(); closeSheet(true); render(); toast('Priority: ' + (p ? p.name : el.dataset.v), 'Undo', u);
  };
  actions.swPlace = function (el) {
    var t = task(el.dataset.id); if (!t) return; var u = swUndo(t), g = tagById(el.dataset.v);
    if (hasTag(t, el.dataset.v)) { t.tags = t.tags.filter(function (x) { return x !== el.dataset.v; }); var lo = tagLocation(el.dataset.v); if (lo && t.location === lo.id) t.location = ''; }
    else { addTag(t, el.dataset.v); applyTagLocation(t); }
    save(); closeSheet(true); render(); toast((hasTag(t, el.dataset.v) ? 'Location: ' : 'Removed ') + (g ? g.name : ''), 'Undo', u);
  };
  actions.swArchive = function (el) {
    var t = task(el.dataset.id); if (!t) return; var u = swUndo(t);
    t.status = 'archived'; save(); closeSheet(true); render(); toast('Archived', 'Undo', u);
  };
  actions.swDelete = function (el) { closeSheet(true); actions.deleteTask(el); };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el.classList || !el.classList.contains('sw-proj')) return;
    var t = task(el.dataset.id); if (!t) return; var u = swUndo(t), p = project(el.value);
    t.project = el.value; if (p) t.area = p.area;
    save(); closeSheet(true); render(); toast(p ? 'Project: ' + p.name : 'No project', 'Undo', u);
  });

  /* ---------- left menu: Upcoming holds the date lists; every list shows its count ---------- */
  MENU_TOP.length = 0;
  Array.prototype.push.apply(MENU_TOP, ['search', 'home', 'inbox', 'overdue', 'today', 'upcoming', 'tomorrow', 'week', 'month', 'nextmonth', 'year', 'nextyear', 'urgent', 'anytime', 'someday', '@Ideas', '@Wishlist', '@Купить', 'logbook', 'archive', 'alltasks', 'calendar', 'kanban', 'notes', 'safe', 'snippets']);
  MENU_CLOSED.Upcoming = 1;
  var UPCOMING_KIDS = ['tomorrow', 'week', 'month', 'nextmonth', 'year', 'nextyear'];
  function routeCount(r) {
    try {
      if (r === 'overdue') return overdueTasks().length;
      if (sel.smart && sel.smart[r]) return sel.smart[r]().length;
      if (['inbox', 'today', 'upcoming', 'urgent', 'anytime', 'someday'].indexOf(r) >= 0 && typeof sel[r] === 'function') return sel[r]().length;
      if (isCustomList(r) && listById(r)) return sel.inList(r).length;
    } catch (e) { /* a list that can't be counted shows no number */ }
    return -1;
  }
  actions.navGroup = function (el) {
    var c = readCache('focus.menu120') || {}, g = el.dataset.g;
    c[g] = menuClosed(g) ? 0 : 1; writeCache('focus.menu120', c);
    var split = el.closest('.nav-split'), box = split ? split.nextElementSibling : el.nextElementSibling;
    if (box && box.classList.contains('nav-grp')) { box.hidden = !!c[g]; el.setAttribute('aria-expanded', String(!c[g])); }
    else renderDrawer();
  };
  var _renderDrawer121 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer121();
    var nav = $('#drawerNav'); if (!nav || !nav.classList.contains('menu120')) return;
    var up = nav.querySelector(':scope > .nav-link[data-go=upcoming]');
    if (up) {
      var kids = UPCOMING_KIDS.map(function (r) { return nav.querySelector(':scope > .nav-link[data-go="' + r + '"]'); }).filter(Boolean);
      var closed = menuClosed('Upcoming'), cur = kids.some(function (a) { return a.getAttribute('aria-current') === 'page'; });
      if (cur) closed = false;
      var split = document.createElement('div'); split.className = 'nav-split';
      up.parentNode.insertBefore(split, up); split.appendChild(up);
      split.insertAdjacentHTML('beforeend', '<button class="nav-tog" data-act="navGroup" data-g="Upcoming" aria-expanded="' + !closed + '" aria-label="Show the date lists">' + ICON.chev + '</button>');
      var box = document.createElement('div'); box.className = 'nav-grp nav-sub nav-kids'; box.hidden = closed;
      kids.forEach(function (a) { box.appendChild(a); });
      split.parentNode.insertBefore(box, split.nextSibling);
    }
    $all('.nav-link[data-go]', nav).forEach(function (a) {
      if (a.querySelector('.badge')) return;
      var n = routeCount(a.dataset.go); if (n > 0) a.insertAdjacentHTML('beforeend', '<span class="badge soft">' + n + '</span>');
    });
  };

  /* ---------- Home: Edit mode, lists, shortcuts by group, quick add like Now ---------- */
  ui.homeEdit = false;
  actions.homeEdit = function () { ui.homeEdit = !ui.homeEdit; if (!ui.homeEdit) ui.editShortcuts = false; render(); };
  var SC_GROUPS = [
    ['Tasks', /^(alltasks|inbox|overdue|today|tomorrow|week|month|nextmonth|year|nextyear|upcoming|urgent|anytime|someday|deadlines|routines|followup|delegated|paused|logbook|archive|l_.*|status_.*|tag_.*)$/],
    ['Views', /^(search|calendar|kanban|stats|ai)$/],
    ['Projects & areas', /^(projects|areas|lifeareas|sphere_.*)$/],
    ['Life', /^(balance|habits|journal|life|friends|travel|visited)$/],
    ['Knowledge', /^(notes|bookmarks|media|inboxes|socials)$/],
    ['Safe', /^(safe|snippets)$/],
    ['Money', /^(finance|purchases|shopping)$/],
    ['App', /^(settings|features|structure|requests|account|backups|trash|about)$/]
  ];
  var _home121 = screens.home;
  screens.home = function () {
    var html = _home121();
    var tpl = document.createElement('template'); tpl.innerHTML = html;
    var root = tpl.content;
    var ph = root.querySelector('.page-head');
    if (ph && !ph.querySelector('[data-act=homeEdit]')) ph.insertAdjacentHTML('beforeend', '<button class="btn plain home-edit-btn" data-act="homeEdit" aria-pressed="' + !!ui.homeEdit + '">' + (ui.homeEdit ? 'Done' : 'Edit') + '</button>');
    var hb = root.querySelector('.hblocks');
    if (hb) hb.classList.toggle('editing', !!ui.homeEdit);
    var hint = root.querySelector('.hb-hint'); if (hint && !ui.homeEdit) hint.remove();
    /* Lists: All first */
    var tiles = root.querySelector('[data-hb=tiles] .list-tiles'), all = tiles && tiles.querySelector('[data-tile=all]');
    if (all) tiles.insertBefore(all, tiles.firstChild);
    /* Shortcuts in groups */
    var sc = root.querySelector('[data-hb=shortcuts] .shortcuts:not(.editing)');
    if (sc) {
      var items = $all('.shortcut[data-go]', sc), groups = SC_GROUPS.map(function (g) { return [g[0], []]; }).concat([['Other', []]]);
      items.forEach(function (b) { var r = b.dataset.go, i = 0; for (; i < SC_GROUPS.length; i++) if (SC_GROUPS[i][1].test(r)) break; groups[i][1].push(b); });
      var wrap = document.createElement('div'); wrap.className = 'sc-groups';
      groups.forEach(function (g) {
        if (!g[1].length) return;
        var box = document.createElement('div'); box.className = 'sc-group';
        box.innerHTML = '<div class="sc-h">' + esc(g[0]) + '</div><div class="shortcuts"></div>';
        g[1].forEach(function (b) { box.lastChild.appendChild(b); });
        wrap.appendChild(box);
      });
      sc.replaceWith(wrap);
    }
    if (!ui.homeEdit) { var se = root.querySelector('[data-hb=shortcuts] [data-act=editShortcuts]'); if (se) se.remove(); }
    var qa = root.querySelector('[data-hb=quickadd] .quick-add'); if (qa && !qa.closest('.now-card')) { var card = document.createElement('div'); card.className = 'now-card qa-card'; qa.parentNode.insertBefore(card, qa); card.appendChild(qa); }
    var qh = root.querySelector('[data-hb=quickadd] h2'); if (qh) qh.textContent = 'Add to Inbox';
    var box = document.createElement('div'); box.appendChild(root.cloneNode(true));
    return box.innerHTML;
  };

  /* ---------- Stats: last week, last month, quarters ---------- */
  function doneOn(x) { return x.done && x.completedAt ? x.completedAt : ''; }
  function countBetween(a, b) { return db.tasks.filter(function (x) { var d = doneOn(x); return d && d >= a && d <= b; }).length; }
  function periodTiles() {
    var t = today(), p = parseYmd(t), Y = p.getFullYear();
    var w0 = startOfWeek(t), lw0 = addDays(w0, -7), lw1 = addDays(w0, -1);
    var m0 = ymd(new Date(Y, p.getMonth(), 1)), lm0 = ymd(new Date(Y, p.getMonth() - 1, 1)), lm1 = addDays(m0, -1);
    var out = [[countBetween(t, t), 'Closed today', 'logbook'], [countBetween(w0, t), 'This week', 'logbook'], [countBetween(lw0, lw1), 'Last week', 'logbook'],
      [countBetween(m0, t), 'This month', 'logbook'], [countBetween(lm0, lm1), 'Last month', 'logbook']];
    for (var q = 0; q < 4; q++) out.push([countBetween(ymd(new Date(Y, q * 3, 1)), ymd(new Date(Y, q * 3 + 3, 0))), 'Q' + (q + 1) + ' ' + Y, 'logbook']);
    return out;
  }
  statsMini = function () {
    var open = db.tasks.filter(isOpen).length;
    return '<div class="stat-grid stat-scroll">' + statTile(open, 'Open', 'alltasks') + periodTiles().map(function (x) { return statTile(x[0], x[1], x[2]); }).join('') + '</div>';
  };
  var _stats121 = screens.stats;
  screens.stats = function () {
    var html = _stats121(), at = html.indexOf('<div class="stat-grid">');
    var row = '<div class="stat-grid stat-scroll stat-periods">' + periodTiles().map(function (x) { return statTile(x[0], x[1], x[2]); }).join('') + '</div>';
    return at >= 0 ? html.slice(0, at) + row + html.slice(at) : html + row;
  };

  /* ---------- Time left: week, quarter, birthday, 50 and 100 ---------- */
  timeLeftHtml = function () {
    var now = new Date(), DAY = 86400000;
    var d0 = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    var w0 = new Date(d0); w0.setDate(w0.getDate() - (d0.getDay() + 6) % 7);
    var m0 = new Date(now.getFullYear(), now.getMonth(), 1), m1 = new Date(now.getFullYear(), now.getMonth() + 1, 1);
    var qi = Math.floor(now.getMonth() / 3), q0 = new Date(now.getFullYear(), qi * 3, 1), q1 = new Date(now.getFullYear(), qi * 3 + 3, 1);
    var y0 = new Date(now.getFullYear(), 0, 1), y1 = new Date(now.getFullYear() + 1, 0, 1);
    function row(name, start, end, txt, cls) {
      var pct = Math.max(0, Math.min(100, (now - start) / (end - start) * 100));
      return '<div class="tl-row' + (cls ? ' ' + cls : '') + '"><div class="tl-top"><b>' + esc(name) + '</b><span>' + esc(txt) + '</span></div><div class="tl-bar"><i style="width:' + pct.toFixed(1) + '%"></i></div></div>';
    }
    var leftMin = Math.max(0, Math.round((d0.getTime() + DAY - now) / 60000));
    function days(end) { var n = Math.ceil((end - now) / DAY); return n + (n === 1 ? ' day left' : ' days left'); }
    var html = row('Day', d0, new Date(d0.getTime() + DAY), Math.floor(leftMin / 60) + ' h ' + (leftMin % 60) + ' m left') +
      row('End of week', w0, new Date(w0.getTime() + 7 * DAY), days(new Date(w0.getTime() + 7 * DAY))) +
      row(MONTHS[now.getMonth()], m0, m1, days(m1)) +
      row('Q' + (qi + 1) + ' ' + now.getFullYear(), q0, q1, days(q1)) +
      row(String(now.getFullYear()), y0, y1, days(y1));
    var b = db.settings.birthDate;
    if (b) {
      var bd = parseYmd(b), age = now.getFullYear() - bd.getFullYear();
      var next = new Date(now.getFullYear(), bd.getMonth(), bd.getDate()); if (next <= d0) { next = new Date(now.getFullYear() + 1, bd.getMonth(), bd.getDate()); } else age--;
      var last = new Date(next.getFullYear() - 1, bd.getMonth(), bd.getDate());
      html += row('Birthday · turning ' + (age + 1), last, next, days(next), 'life');
      [50, 100].forEach(function (yrs) {
        var end = new Date(bd.getFullYear() + yrs, bd.getMonth(), bd.getDate());
        if (end <= now) return;
        var yl = Math.floor((end - now) / (365.25 * DAY)), dl = Math.ceil((end - now) / DAY);
        html += row(yrs + ' years', bd, end, (yl ? '≈ ' + yl + (yl === 1 ? ' year' : ' years') + ' · ' : '') + dl.toLocaleString('en-US') + ' days', 'life');
      });
    } else {
      html += '<div class="tl-row life"><div class="tl-top"><b>Birthday, 50 and 100 years</b><button class="link-btn" data-go="settings">Set your birth date</button></div></div>';
    }
    return section('Time left', null, '<button class="link-btn" data-go="life">Whole life</button>') + '<div class="card pad tl">' + html + '</div>';
  };

  /* ---------- Important days in the calendar ---------- */
  function impNext(x) {
    var t = today(), md = String(x.date || '').slice(5); if (!/^\d\d-\d\d$/.test(md)) return '';
    if (x.yearly === false) return x.date >= t ? x.date : '';
    var y = parseYmd(t).getFullYear(), d = y + '-' + md;
    if (md === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) d = y + '-02-28';
    if (d < t) { y++; d = y + '-' + md; if (md === '02-29' && !(y % 4 === 0 && (y % 100 !== 0 || y % 400 === 0))) d = y + '-02-28'; }
    return d;
  }
  function daysTo(d) { return Math.round((parseYmd(d) - parseYmd(today())) / 86400000); }
  function impSorted() { return db.importantDays.map(function (x) { return { x: x, next: impNext(x) }; }).filter(function (o) { return o.next; }).sort(function (a, b) { return a.next < b.next ? -1 : a.next > b.next ? 1 : 0; }); }
  function impLabel(o) {
    var n = daysTo(o.next), y = parseYmd(o.next).getFullYear() - parseYmd(o.x.date).getFullYear();
    var when = n === 0 ? 'Today' : n === 1 ? 'Tomorrow' : 'in ' + n + ' days';
    return { when: when, n: n, years: o.x.yearly !== false && y > 0 && o.x.showYears !== false ? y : 0 };
  }
  function impCard() {
    var xs = impSorted();
    return section('Important days', xs.length || null, '<button class="link-btn" data-act="newImportant">+ Add</button>') +
      (xs.length ? '<div class="card imp-list">' + xs.slice(0, 8).map(function (o) {
        var l = impLabel(o);
        return '<button class="imp-row' + (l.n <= 7 ? ' soon' : '') + '" data-act="editImportant" data-id="' + esc(o.x.id) + '"><span class="imp-ic">' + esc(o.x.icon || '★') + '</span><span class="imp-main"><b>' + esc(o.x.name) + '</b><span class="muted small">' + esc(fmtDate(o.next, { dow: true })) + (l.years ? ' · ' + l.years + (l.years === 1 ? ' year' : ' years') : '') + '</span></span><span class="imp-when">' + esc(l.when) + '</span></button>';
      }).join('') + '</div>' : '<p class="muted small">Birthdays, anniversaries and other dates to remember. They repeat every year and show how many days are left.</p>');
  }
  var _calendar121 = screens.calendar;
  screens.calendar = function () {
    var html = _calendar121(), map = {};
    impSorted().forEach(function (o) { (map[o.next] = map[o.next] || []).push(o.x.name); });
    html = html.replace(/<button class="day-cell([^"]*)"([^>]*?)data-date="(\d{4}-\d\d-\d\d)"([^>]*)>/g, function (all, cls, a, d, b) {
      if (!map[d]) return all; return '<button class="day-cell' + cls + ' imp"' + a + 'data-date="' + d + '"' + b.replace(/aria-label="([^"]*)"/, function (m, s) { return 'aria-label="' + s + ', ' + esc(map[d].join(', ')) + '"'; }) + ' title="' + esc(map[d].join(', ')) + '">';
    });
    return html + impCard();
  };
  function impForm(x) {
    x = x || {};
    openSheet(x.id ? 'Edit important day' : 'New important day',
      '<form data-form="important"' + (x.id ? ' data-id="' + esc(x.id) + '"' : '') + ' novalidate>' +
      '<label class="field"><span>Name</span><input name="name" required maxlength="80" value="' + esc(x.name || '') + '" placeholder="e.g. Anna’s birthday"></label>' +
      '<div class="fields2"><label class="field"><span>Date</span><input name="date" type="date" required value="' + esc(x.date || '') + '"></label>' +
      '<label class="field"><span>Icon</span><select name="icon">' + ['★', '🎂', '💍', '🎉', '🕯️', '✈️', '❤️'].map(function (i) { return '<option' + ((x.icon || '★') === i ? ' selected' : '') + '>' + i + '</option>'; }).join('') + '</select></label></div>' +
      '<label class="check-row"><input type="checkbox" name="yearly"' + (x.yearly === false ? '' : ' checked') + '><span>Every year</span></label>' +
      '<p class="hint">For a birthday, enter the real date of birth: Focus shows how old they turn.</p>' +
      '<div class="actions"><button class="btn block" type="submit">Save</button>' + (x.id ? '<button type="button" class="btn danger block" data-act="deleteImportant" data-id="' + esc(x.id) + '">Delete</button>' : '') + '</div></form>');
  }
  actions.newImportant = function () { impForm(); };
  actions.editImportant = function (el) { impForm(byId(db.importantDays, el.dataset.id)); };
  actions.deleteImportant = function (el) {
    var i = db.importantDays.map(function (x) { return x.id; }).indexOf(el.dataset.id); if (i < 0) return;
    var x = db.importantDays.splice(i, 1)[0]; save(); closeSheet(true); render();
    toast('Deleted', 'Undo', function () { db.importantDays.splice(i, 0, x); save(); render(); });
  };
  submitters.important = function (form) {
    var E = form.elements, name = String(E.name.value || '').trim(), date = E.date.value;
    if (!name || !/^\d{4}-\d\d-\d\d$/.test(date)) { toast(!name ? 'Add a name' : 'Pick a date'); return; }
    var x = form.dataset.id && byId(db.importantDays, form.dataset.id);
    if (!x) { x = { id: uid() }; db.importantDays.push(x); }
    x.name = name.slice(0, 80); x.date = date; x.icon = E.icon.value; x.yearly = !!E.yearly.checked;
    save(); closeSheet(true); render(); toast('Saved');
  };

  /* ---------- Russian ---------- */
  Object.assign(RU, {
    'Next month': 'Следующий месяц', 'This year': 'Этот год', 'Next year': 'Следующий год', 'Someday / Backlog': 'Когда-нибудь / Бэклог',
    'Every two weeks': 'Каждые две недели', 'Every … days': 'Каждые … дней', 'Days': 'Дней', 'Links': 'Ссылки', 'Paste a link': 'Вставьте ссылку', 'Add': 'Добавить',
    'AI research link': 'Ссылка на AI-исследование', 'Paste the link to a Claude or ChatGPT chat': 'Вставьте ссылку на чат Claude или ChatGPT',
    'Ask Claude ↗': 'Спросить Claude ↗', 'Ask ChatGPT ↗': 'Спросить ChatGPT ↗', 'Paste the chat link here when you’re done': 'Когда закончите, вставьте сюда ссылку на чат',
    'Also in lists': 'Также в листах', 'Move to backlog': 'В бэклог', 'Archive': 'Архив', 'Archived': 'В архиве', 'Delete': 'Удалить', 'Duplicate': 'Дублировать', 'Not done': 'Не сделано',
    'List': 'Лист', 'Priority': 'Приоритет', 'Project': 'Проект', 'Location': 'Локация', 'No project': 'Без проекта', 'Open': 'Открыть',
    'Edit': 'Изменить', 'Done': 'Готово', 'Add to Inbox': 'Добавить во Входящие', 'Views': 'Виды', 'Projects & areas': 'Проекты и сферы', 'Safe': 'Сейф', 'App': 'Приложение', 'Other': 'Другое', 'Tasks': 'Задачи',
    'Last week': 'Прошлая неделя', 'Last month': 'Прошлый месяц', 'End of week': 'До конца недели', 'Birthday, 50 and 100 years': 'День рождения, 50 и 100 лет',
    'Important days': 'Важные даты', 'New important day': 'Новая важная дата', 'Edit important day': 'Изменить важную дату', 'Every year': 'Каждый год', 'Icon': 'Значок', 'Name': 'Название',
    'Birthdays, anniversaries and other dates to remember. They repeat every year and show how many days are left.': 'Дни рождения, годовщины и другие даты. Повторяются каждый год и показывают, сколько дней осталось.',
    'For a birthday, enter the real date of birth: Focus shows how old they turn.': 'Для дня рождения укажите настоящую дату рождения — Focus покажет, сколько исполнится.',
    'Show the date lists': 'Показать листы по датам', 'That doesn’t look like a link': 'Это не похоже на ссылку', 'Saved': 'Сохранено', 'Add a name': 'Добавьте название', 'Pick a date': 'Выберите дату'
  });
  RU_RX.push(
    [/^Every (\d+) days$/, function (m) { return 'Каждые ' + m[1] + ' дн.'; }],
    [/^in (\d+) days$/, function (m) { return 'через ' + m[1] + ' дн.'; }],
    [/^Birthday · turning (\d+)$/, function (m) { return 'День рождения · исполнится ' + m[1]; }],
    [/^(\d+) years$/, function (m) { return m[1] + ' лет'; }],
    [/^Priority: (.+)$/, function (m) { return 'Приоритет: ' + m[1]; }],
    [/^Project: (.+)$/, function (m) { return 'Проект: ' + m[1]; }],
    [/^Location: (.+)$/, function (m) { return 'Локация: ' + m[1]; }]
  );
  if (db) syncMeta(db);
