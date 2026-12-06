  /* ================= v1.16: Home led by Now → Today → ASAP → Past due, Notes and Free text on Home, hide/show Home sections, simpler menu, Simple mode, units converter ================= */
  APP_VERSION = '1.16.0';
  HOME_IMPORTANT_N = 5;
  function findList(name) { var n = name.toLowerCase(); return ordered(db.lists).filter(function (l) { return String(l.name).trim().toLowerCase() === n; })[0] || null; }
  function nowList() { return findList('Now'); }
  function asapList() { var l = findList('ASAP'); return l && l.id !== 'urgent' ? l : null; }
  function overdueTasks() { var t = today(); return db.tasks.filter(function (x) { return active(x) && x.date && x.date < t && x.list !== 'someday'; }).sort(byDateOrder); }

  /* a Now list for the one thing you are doing; a past-due page */
  var _normalize116 = normalize;
  normalize = function (d) {
    d = _normalize116(d);
    var L = d.settings.layout;
    if (!L.v116) {
      if (!d.lists.some(function (l) { return String(l.name).trim().toLowerCase() === 'now'; })) {
        var td = byId(d.lists, 'today');
        d.lists.push({ id: 'l_now', name: 'Now', builtin: false, order: td ? (td.order || 0) - 0.5 : 0 });
      }
      /* the new Home order: Now, Today, ASAP, Past due first; everything else keeps its order */
      var lead = ['now', 'quickadd', 'focus', 'important', 'overdue'];
      if (Array.isArray(L.homeOrder)) L.homeOrder = lead.concat(L.homeOrder.filter(function (k) { return lead.indexOf(k) < 0; }));
      L.v116 = true;
    }
    if (!L.homeHidden || typeof L.homeHidden !== 'object') L.homeHidden = {};
    syncMeta(d);
    return d;
  };
  ROUTES.overdue = { title: 'Past due', icon: ROUTES.deadlines.icon };
  DRAWER_SUB.overdue = function () { var n = overdueTasks().length; return n ? n + ' overdue' : 'Nothing overdue'; };
  screens.overdue = function () {
    var ts = overdueTasks();
    return head('Past due', ts.length ? plural(ts.length, 'task') + ' with a date before today' : 'Nothing overdue') + taskList(ts, 'overdue', 'Nothing overdue. Nice.', { sortable: false, showDate: true });
  };

  /* ---------- Home sections ---------- */
  HOME_KEYS.Now = 'now'; HOME_KEYS['Past due'] = 'overdue'; HOME_KEYS.Notes = 'notes'; HOME_KEYS['Free text'] = 'scratch'; HOME_KEYS['Add task'] = 'quickadd';
  HB_ROUTE.overdue = 'overdue'; HB_ROUTE.notes = 'notes'; HB_ROUTE.important = 'urgent';
  function homeTaskRows(ts, key, empty) { return taskList(ts, key, empty, { sortable: false, showDate: key === 'home-overdue' }); }
  function nowHtml() {
    var l = nowList(); if (!l) return '';
    var ts = sel.inList(l.id), t = ts[0];
    HOME_KEYS[l.name] = 'now'; HB_ROUTE.now = l.id;
    var html = section(l.name, ts.length > 1 ? ts.length : null, ts.length > 1 ? '<button class="link-btn" data-go="' + esc(l.id) + '">Show all</button>' : '') + '<div class="now-card">';
    if (t) {
      html += '<div class="now-task"><button class="check p-' + esc(t.priority) + '" role="checkbox" aria-checked="false" data-act="toggleTask" data-id="' + esc(t.id) + '" aria-label="Complete ' + esc(t.title) + '"><span class="box">' + ICON.tick + '</span></button>' +
        '<button class="now-title" data-act="editTask" data-id="' + esc(t.id) + '">' + esc(t.title) + (ts[1] ? '<span class="muted small now-next">Next: ' + esc(ts[1].title) + '</span>' : '') + '</button></div>';
    } else html += '<p class="muted small now-empty">Nothing in ' + esc(l.name) + '. Add the one thing you are doing right now.</p>';
    if (!t) html += quickAddHtml({ list: l.id, where: l.name }, 'now');
    return html + '</div>';
  }
  function sectionWithAll(title, n, shown, route, extra) {
    return section(title, n, (extra || '') + (n > shown ? '<button class="link-btn" data-go="' + route + '">Show all</button>' : ''));
  }
  function notesHtml() {
    var ns = db.notes.slice().sort(function (a, b) { return (b.pinned ? 1 : 0) - (a.pinned ? 1 : 0) || (b.updatedAt || 0) - (a.updatedAt || 0); }).slice(0, 4);
    var right = '<button class="link-btn" data-act="homeNewNote">+ New</button><button class="link-btn" data-go="notes">See all</button>';
    return section('Notes', db.notes.length, right) + (ns.length ? '<div class="list home-notes">' + ns.map(function (o) {
      var body = plainMd(String(o.body || '')).replace(/\s+/g, ' ').trim();
      return '<button class="area-row" data-go="note" data-id="' + esc(o.id) + '"><span class="ar-name">' + (o.pinned ? '📌 ' : '') + esc(o.title || body.slice(0, 40) || 'Untitled') + '</span>' + (body ? '<span class="muted small">' + esc(body.slice(0, 90)) + '</span>' : '') + '</button>';
    }).join('') + '</div>' : '<div class="empty">No notes yet.</div>');
  }
  actions.homeNewNote = function () { newNote({}); };
  function scratchHtml() {
    return section('Free text', null, '<button class="link-btn" data-act="scratchCopy">Copy</button><button class="link-btn" data-act="scratchNote">→ Note</button><button class="link-btn" data-act="scratchTasks">→ Tasks</button><button class="link-btn" data-act="scratchClear">Clear</button>') +
      '<textarea id="homeScratch" class="scratch" rows="5" placeholder="Type or paste anything here. It stays until you clear it." aria-label="Free text">' + esc(db.settings.scratch || '') + '</textarea>';
  }
  var scratchTimer = 0;
  document.addEventListener('input', function (e) {
    if (e.target.id !== 'homeScratch') return;
    db.settings.scratch = e.target.value;
    clearTimeout(scratchTimer); scratchTimer = setTimeout(save, 400);
  });
  function scratchVal() { var ta = $('#homeScratch'); return ta ? ta.value : (db.settings.scratch || ''); }
  actions.scratchCopy = function () { var v = scratchVal(); if (!v.trim()) { toast('Nothing to copy'); return; } copyText(v).then(function () { toast('Copied'); }, function () { toast('Could not copy'); }); };
  actions.scratchClear = function () {
    var old = scratchVal(); if (!old) return;
    db.settings.scratch = ''; save(); render();
    toast('Cleared', 'Undo', function () { db.settings.scratch = old; save(); render(); });
  };
  actions.scratchNote = function () {
    var v = scratchVal().trim(); if (!v) { toast('Nothing to save'); return; }
    var first = v.split('\n')[0].slice(0, 80);
    var n = { id: uid(), title: first, body: v, area: '', project: '', pinned: false, createdAt: Date.now(), updatedAt: Date.now() };
    db.notes.push(n); db.settings.scratch = ''; save(); render(); toast('Saved as a note', 'Open', function () { go('note', n.id); });
  };
  actions.scratchTasks = function () {
    var lines = scratchVal().split('\n').map(function (s) { return s.replace(/^\s*([-*•]|\d+[.)]|[☐☑])\s*/, '').trim(); }).filter(Boolean);
    if (!lines.length) { toast('Nothing to add'); return; }
    var made = lines.map(function (s) { return quickCreate(s.slice(0, 300), { list: 'inbox', where: 'Inbox' }); });
    var old = db.settings.scratch; db.settings.scratch = ''; save(); render();
    toast(plural(made.length, 'task') + ' added to Inbox', 'Undo', function () { var ids = made.map(function (t) { return t && t.id; }); db.tasks = db.tasks.filter(function (t) { return ids.indexOf(t.id) < 0; }); db.settings.scratch = old; save(); render(); });
  };

  var _homeInner116 = _home112;
  _home112 = function () {
    var h = _homeInner116();
    /* no suggestion bubbles under the search/assistant line */
    h = h.replace(/<div class="ai-chips">[\s\S]*?<\/div>/g, '');
    /* Today: “Show all” instead of “All N” */
    h = h.replace(/(<button class="fc-link" data-go="today">)All (\d+)(<\/button>)/, '$1Show all ($2)$3');
    var od = overdueTasks();
    var add = nowHtml() +
      section('Add task', null) + '<div class="home-qa">' + quickAddHtml({ list: 'inbox', where: 'Inbox' }, 'home') + '</div>' +
      sectionWithAll('Past due', od.length, 5, 'overdue') + homeTaskRows(od.slice(0, 5), 'home-overdue', 'Nothing overdue.');
    var notes = notesHtml();
    var ph = h.indexOf('<div class="page-head"'), phEnd = ph >= 0 ? h.indexOf('</div></div>', ph) + 12 : 0;
    h = h.slice(0, phEnd) + add + h.slice(phEnd);
    var at = h.indexOf('<div class="section"><h2>Time left');
    h = at >= 0 ? h.slice(0, at) + notes + h.slice(at) : h + notes;
    return h + scratchHtml();
  };
  var _home116 = screens.home;
  screens.home = function () {
    var tpl = document.createElement('template'); tpl.innerHTML = _home116();
    var root = tpl.content, hidden = db.settings.layout.homeHidden || {};
    /* ASAP: your ASAP list if you have one, otherwise the urgent ones; five, then “Show all” */
    var imp = root.querySelector('[data-hb=important]');
    if (imp) {
      var h2 = imp.querySelector('.section h2'), al = asapList();
      if (h2 && h2.firstChild && h2.firstChild.nodeType === 3) h2.firstChild.nodeValue = al ? al.name : 'ASAP';
      var link = imp.querySelector('.section .link-btn[data-go]');
      if (al) {
        var ts = sel.inList(al.id), t2 = document.createElement('template');
        t2.innerHTML = homeTaskRows(ts.slice(0, 5), 'home-asap', 'Nothing in ' + al.name + '.');
        Array.prototype.slice.call(imp.children).forEach(function (c) { if (!c.classList.contains('hb-top')) c.remove(); });
        imp.appendChild(t2.content);
        var c = imp.querySelector('.section .count'); if (c) c.textContent = ts.length;
        if (link) link.setAttribute('data-go', al.id);
        else if (ts.length > 5) imp.querySelector('.section').insertAdjacentHTML('beforeend', '<button class="link-btn" data-go="' + esc(al.id) + '">Show all</button>');
      }
      link = imp.querySelector('.section .link-btn[data-go]'); if (link) link.textContent = 'Show all';
    }
    $all('.hblock', root).forEach(function (b) { if (hidden[b.dataset.hb]) b.remove(); });
    var hint = root.querySelector('.hb-hint');
    if (hint) hint.insertAdjacentHTML('beforeend', ' <button class="link-btn" data-act="homeModules">Show / hide sections</button>');
    var d = document.createElement('div'); d.appendChild(root.cloneNode(true));
    return d.innerHTML;
  };
  var HB_NAMES = { now: 'Now', quickadd: 'Add task', focus: 'Today', important: 'ASAP', overdue: 'Past due', ai: 'Search & assistant', clocks: 'World clocks', widgets: 'Weather & rates', tiles: 'Lists', stats: 'Stats', notes: 'Notes', timeleft: 'Time left', safe: 'Safe', money: 'Money', shortcuts: 'Shortcuts', mindset: 'Readme mindset', priorities: 'My priorities', habits: 'Habits today', journal: 'How was today?', scratch: 'Free text', deadlines: 'Deadlines', schedule: 'Today’s schedule' };
  function allHomeKeys() {
    var saved = db.settings.layout.homeHidden; db.settings.layout.homeHidden = {};
    var tpl = document.createElement('template'); tpl.innerHTML = screens.home();
    db.settings.layout.homeHidden = saved;
    return $all('.hblock', tpl.content).map(function (b) { var h = b.querySelector('.hb-top h2, .hb-top h3, .fc-head h2'); return [b.dataset.hb, HB_NAMES[b.dataset.hb] || (h ? h.firstChild && h.firstChild.textContent || h.textContent : b.dataset.hb)]; });
  }
  actions.homeModules = function () {
    var hidden = db.settings.layout.homeHidden || {};
    openSheet('Home sections', '<form data-form="homeModules" data-keep-submit novalidate><p class="muted small">Tick the sections to show on Home. Drag them on Home to change the order.</p>' +
      allHomeKeys().map(function (k) { return '<label class="check-row"><input type="checkbox" name="hb" value="' + esc(k[0]) + '"' + (hidden[k[0]] ? '' : ' checked') + '><span>' + esc(String(k[1]).trim()) + '</span></label>'; }).join('') +
      '<div class="btn-row"><button type="button" class="tiny-btn" data-act="homeModulesAll">Show all</button></div></form>');
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || el.name !== 'hb' || !el.closest('form[data-form=homeModules]')) return;
    var H = db.settings.layout.homeHidden = db.settings.layout.homeHidden || {};
    if (el.checked) delete H[el.value]; else H[el.value] = true;
    save(); render();
  });
  actions.homeModulesAll = function () { db.settings.layout.homeHidden = {}; save(); render(); $all('#sheet input[name=hb]').forEach(function (i) { i.checked = true; }); };
  submitters.homeModules = function () { closeSheet(); };
  var _resetHome116 = actions.resetHome;
  actions.resetHome = function () { delete db.settings.layout.homeHidden; _resetHome116(); };

  /* ---------- simpler menu: the everyday sections, the rest under More ---------- */
  var CORE_MENU = ['home', 'inbox', 'l_now', 'today', 'urgent', 'overdue', 'alltasks', 'calendar', 'notes', 'routines', 'stats', 'settings'];
  (function () { var g = DRAWER_GROUPS[0][1]; if (g.indexOf('overdue') < 0) { var i = g.indexOf('urgent'); g.splice(i >= 0 ? i + 1 : g.length, 0, 'overdue'); } })();
  function coreRoutes() {
    var l = nowList(), a = asapList();
    return CORE_MENU.map(function (r) { return r === 'l_now' ? (l ? l.id : '') : r === 'urgent' && a ? a.id : r; }).filter(Boolean);
  }
  var _renderDrawer116 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer116();
    var nav = $('#drawerNav'); if (!nav || ui.menuEdit || db.settings.fullMenu) return;
    var core = coreRoutes(), top = document.createDocumentFragment();
    core.forEach(function (r) { var a = nav.querySelector('.nav-link[data-go="' + r + '"]'); if (a) top.appendChild(a); });
    var rest = Array.prototype.slice.call(nav.children).filter(function (el) { return !el.classList.contains('menu-edit-bar'); });
    var open = !!db.settings.layout.menuMoreOpen;
    var more = document.createElement('div'); more.className = 'menu-more'; more.hidden = !open;
    rest.forEach(function (el) { more.appendChild(el); });
    var bar = nav.querySelector('.menu-edit-bar');
    nav.innerHTML = '';
    nav.appendChild(top);
    nav.insertAdjacentHTML('beforeend', '<button class="group-btn more-btn" data-act="menuMore" aria-expanded="' + open + '">All sections' + ICON.chev + '</button>');
    nav.appendChild(more);
    if (bar) nav.appendChild(bar);
  };
  actions.menuMore = function () { var L = db.settings.layout; L.menuMoreOpen = !L.menuMoreOpen; save(); renderDrawer(); };

  /* ---------- Simple mode: fewer sections, a shorter task form ---------- */
  var SIMPLE_HOME = { now: 1, quickadd: 1, focus: 1, important: 1, overdue: 1, notes: 1, scratch: 1, ai: 1 };
  var _home116b = screens.home;
  screens.home = function () {
    var h = _home116b(); if (!db.settings.simple) return h;
    var tpl = document.createElement('template'); tpl.innerHTML = h;
    $all('.hblock', tpl.content).forEach(function (b) { if (!SIMPLE_HOME[b.dataset.hb]) b.remove(); });
    var d = document.createElement('div'); d.appendChild(tpl.content.cloneNode(true));
    return d.innerHTML + '<p class="muted small hb-hint">Simple mode is on. <button class="link-btn" data-act="toggleSimple">Show the full app</button></p>';
  };
  var _renderDrawer116b = renderDrawer;
  renderDrawer = function () {
    _renderDrawer116b();
    var nav = $('#drawerNav'); if (!nav || !db.settings.simple || ui.menuEdit) return;
    $all('.menu-more, .more-btn', nav).forEach(function (el) { el.remove(); });
    nav.insertAdjacentHTML('beforeend', '<button class="group-btn more-btn" data-act="toggleSimple" aria-expanded="false">Full app (all sections)' + ICON.chev + '</button>');
  };
  actions.toggleSimple = function () { db.settings.simple = !db.settings.simple; save(); closeMenu(); render(true); toast(db.settings.simple ? 'Simple mode on' : 'Full app'); };
  var SIMPLE_FIELDS = ['title', 'notes', 'date', 'time', 'priority', 'list'];
  var _taskForm116 = taskForm;
  taskForm = function (t, ctx) {
    _taskForm116(t, ctx);
    if (!db.settings.simple) return;
    var form = $('#sheet form[data-form=task]'); if (!form) return;
    var extra = $all('.field, .fields2, .check-row, .subtasks, .photos, .links-field', form).filter(function (el) {
      if (el.closest('details.more-fields')) return false;
      var named = $all('input[name],select[name],textarea[name]', el).map(function (i) { return i.name; });
      return named.length && named.every(function (n) { return SIMPLE_FIELDS.indexOf(n) < 0; });
    });
    if (!extra.length) return;
    var det = document.createElement('details'); det.className = 'more-fields';
    det.innerHTML = '<summary>More fields (' + extra.length + ')</summary>';
    extra[0].parentNode.insertBefore(det, extra[0]);
    extra.forEach(function (el) { det.appendChild(el); });
  };
  var _settings116 = screens.settings;
  screens.settings = function () {
    var S = db.settings;
    var card = '<div class="section"><h2>App version</h2></div><div class="card">' +
      '<label class="set-row"><span><span class="set-l">Simple mode</span><span class="muted small" style="display:block">Home shows Now, Today, ASAP, Past due, Notes and Free text; short menu; short task form</span></span><input type="checkbox" class="switch" data-chg="simpleUi"' + (S.simple ? ' checked' : '') + '></label>' +
      '<label class="set-row"><span><span class="set-l">Full menu</span><span class="muted small" style="display:block">Show every section in the menu instead of the everyday ones and “All sections”</span></span><input type="checkbox" class="switch" data-chg="fullMenu"' + (S.fullMenu ? ' checked' : '') + '></label>' +
      '<button class="set-row link-row" data-act="homeModules"><span class="set-l">Home sections: show / hide</span>' + ICON.chev + '</button></div>';
    var h = _settings116(), i = h.indexOf('<div class="section">');
    return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card;
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.dataset) return;
    if (el.dataset.chg === 'simpleUi') { db.settings.simple = !!el.checked; save(); render(); }
    if (el.dataset.chg === 'fullMenu') { db.settings.fullMenu = !!el.checked; save(); render(); }
  });

  /* ---------- converter: metric ⇄ imperial units ---------- */
  var UNITS = {
    length: { name: 'Length', u: [['km', 'kilometres', 1000], ['m', 'metres', 1], ['cm', 'centimetres', 0.01], ['mm', 'millimetres', 0.001], ['mi', 'miles', 1609.344], ['yd', 'yards', 0.9144], ['ft', 'feet', 0.3048], ['in', 'inches', 0.0254]], d: ['km', 'mi'] },
    weight: { name: 'Weight', u: [['t', 'tonnes', 1000], ['kg', 'kilograms', 1], ['g', 'grams', 0.001], ['lb', 'pounds', 0.45359237], ['oz', 'ounces', 0.028349523125], ['st', 'stone', 6.35029318]], d: ['kg', 'lb'] },
    temp: { name: 'Temperature', u: [['C', '°C Celsius'], ['F', '°F Fahrenheit'], ['K', 'K Kelvin']], d: ['C', 'F'] },
    volume: { name: 'Volume', u: [['l', 'litres', 1], ['ml', 'millilitres', 0.001], ['gal', 'US gallons', 3.785411784], ['qt', 'US quarts', 0.946352946], ['cup', 'US cups', 0.2365882365], ['floz', 'US fl oz', 0.0295735295625], ['ukgal', 'UK gallons', 4.54609]], d: ['l', 'gal'] },
    speed: { name: 'Speed', u: [['kmh', 'km/h', 1 / 3.6], ['ms', 'm/s', 1], ['mph', 'mph', 0.44704], ['kn', 'knots', 0.514444]], d: ['kmh', 'mph'] },
    area: { name: 'Area', u: [['m2', 'm²', 1], ['km2', 'km²', 1e6], ['ha', 'hectares', 1e4], ['sotka', 'sotka (100 m²)', 100], ['ft2', 'ft²', 0.09290304], ['ac', 'acres', 4046.8564224], ['mi2', 'mi²', 2589988.110336]], d: ['m2', 'ft2'] }
  };
  function unitConv(cat, v, f, t) {
    if (cat === 'temp') { var c = f === 'C' ? v : f === 'F' ? (v - 32) * 5 / 9 : v - 273.15; return t === 'C' ? c : t === 'F' ? c * 9 / 5 + 32 : c + 273.15; }
    var U = UNITS[cat].u, a = U.filter(function (x) { return x[0] === f; })[0], b = U.filter(function (x) { return x[0] === t; })[0];
    return v * a[2] / b[2];
  }
  function convTabs(which) { return '<div class="seg" role="group" aria-label="Converter"><button type="button" data-act="openConverter" aria-pressed="' + (which === 'money') + '">Currency</button><button type="button" data-act="openUnits" aria-pressed="' + (which === 'units') + '">Units</button></div>'; }
  var _openConverter116 = actions.openConverter;
  actions.openConverter = function (el) {
    _openConverter116(el);
    var f = $('#sheet form[data-form=converter]'); if (f) f.insertAdjacentHTML('afterbegin', convTabs('money'));
  };
  actions.openUnits = function () {
    var S = db.settings, cat = UNITS[S.unitCat] ? S.unitCat : 'length';
    openSheet('Converter', '<form data-form="units" data-keep-submit novalidate>' + convTabs('units') + unitFields(cat, S.unitFrom, S.unitTo, S.unitAmount || '1') + '</form>');
    unitResult();
  };
  function unitFields(cat, f, t) {
    var U = UNITS[cat], ok = function (k) { return U.u.some(function (x) { return x[0] === k; }); };
    f = ok(f) ? f : U.d[0]; t = ok(t) ? t : U.d[1];
    var opts = function (sel) { return U.u.map(function (x) { return '<option value="' + x[0] + '"' + (x[0] === sel ? ' selected' : '') + '>' + esc(x[1]) + '</option>'; }).join(''); };
    return '<div class="unit-cats seg seg-scroll" role="group" aria-label="What to convert">' + Object.keys(UNITS).map(function (k) { return '<button type="button" data-act="unitCat" data-v="' + k + '" aria-pressed="' + (k === cat) + '">' + UNITS[k].name + '</button>'; }).join('') + '</div>' +
      '<input type="hidden" name="cat" value="' + cat + '">' +
      '<label class="field"><span>Amount</span><input name="amount" inputmode="decimal" value="' + esc(db.settings.unitAmount || '1') + '"></label>' +
      '<div class="fields2"><label class="field"><span>From</span><select name="from">' + opts(f) + '</select></label><label class="field"><span>To</span><select name="to">' + opts(t) + '</select></label></div>' +
      '<div class="btn-row"><button type="button" class="tiny-btn" data-act="unitSwap">⇄ Swap</button></div><p class="conv-out" id="unitOut" aria-live="polite">—</p><div id="unitAll" class="muted small unit-all"></div>';
  }
  function unitResult() {
    var form = $('#sheet form[data-form=units]'); if (!form) return;
    var E = form.elements, cat = E.cat.value, v = parseFloat(String(E.amount.value).replace(',', '.').replace(/\s/g, '')), out = $('#unitOut'), all = $('#unitAll');
    db.settings.unitCat = cat; db.settings.unitFrom = E.from.value; db.settings.unitTo = E.to.value; db.settings.unitAmount = E.amount.value;
    var fmt = function (x) { var a = Math.abs(x); return (Math.round(x * (a >= 100 ? 100 : a >= 1 ? 1000 : 1e6)) / (a >= 100 ? 100 : a >= 1 ? 1000 : 1e6)).toLocaleString('en-US', { maximumFractionDigits: 6 }); };
    var name = function (k) { return (UNITS[cat].u.filter(function (x) { return x[0] === k; })[0] || [k, k])[1]; };
    if (isNaN(v)) { out.textContent = '—'; all.textContent = ''; return; }
    out.textContent = fmt(v) + ' ' + name(E.from.value) + ' = ' + fmt(unitConv(cat, v, E.from.value, E.to.value)) + ' ' + name(E.to.value);
    all.innerHTML = UNITS[cat].u.filter(function (x) { return x[0] !== E.from.value && x[0] !== E.to.value; }).map(function (x) { return '<span>' + fmt(unitConv(cat, v, E.from.value, x[0])) + ' ' + esc(x[1]) + '</span>'; }).join('');
  }
  actions.unitCat = function (el) {
    var form = $('#sheet form[data-form=units]'); if (!form) return;
    db.settings.unitCat = el.dataset.v; db.settings.unitAmount = form.elements.amount.value;
    form.innerHTML = convTabs('units') + unitFields(el.dataset.v, '', '');
    unitResult();
  };
  actions.unitSwap = function () { var form = $('#sheet form[data-form=units]'); if (!form) return; var E = form.elements, x = E.from.value; E.from.value = E.to.value; E.to.value = x; unitResult(); };
  ['input', 'change'].forEach(function (ev) { document.addEventListener(ev, function (e) { if (e.target.closest && e.target.closest('form[data-form=units]')) unitResult(); }); });
  submitters.units = function () { save(); closeSheet(); };
  var _closeSheet116 = closeSheet;
  closeSheet = function (a) { if ($('#sheet form[data-form=units]')) save(); return _closeSheet116(a); };
  if (db) syncMeta(db);

