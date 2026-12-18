  /* ================= v1.15: compact layout, long-press drag everywhere, Stats, rich text and tables, menu edit mode, full-screen desktop ================= */
  APP_VERSION = '1.15.0';
  function openNow(t) { return !t.done && t.status !== 'archived'; }
  function doneDay(t) { return t.done && t.completedAt ? String(t.completedAt).slice(0, 10) : ''; }

  /* ---------- compact layout (on by default, Settings → Display) ---------- */
  function applyDisplay() {
    var S = db && db.settings; if (!S) return;
    var de = document.documentElement;
    de.classList.toggle('compact', S.compact !== false);
    de.classList.toggle('dense', S.compact !== false && S.textSize === 'small');
  }
  var _render115 = render;
  render = function (rs) {
    applyDisplay();
    _render115(rs);
    enhanceRich(document.getElementById('screen'));
    var hb = document.querySelector('#screen .hblocks');
    if (hb) { if (document.documentElement.classList.contains('wide')) hb.setAttribute('data-sort-axis', 'grid'); else hb.removeAttribute('data-sort-axis'); }
  };
  var _settings115 = screens.settings;
  screens.settings = function () {
    var S = db.settings, on = S.compact !== false;
    var card = '<div class="section"><h2>Display</h2></div><div class="card">' +
      '<label class="set-row"><span><span class="set-l">Compact layout</span><span class="muted small" style="display:block">Smaller text and tighter rows, more on screen</span></span><input type="checkbox" class="switch" data-chg="compactUi"' + (on ? ' checked' : '') + '></label>' +
      '<div class="set-row"><span class="set-l">Text size</span><select data-chg="textSize"' + (on ? '' : ' disabled') + '>' + options([['normal', 'Normal'], ['small', 'Small']], S.textSize === 'small' ? 'small' : 'normal') + '</select></div></div>';
    var h = _settings115(), i = h.indexOf('<div class="section">');
    return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card;
  };
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || !el.dataset) return;
    if (el.dataset.chg === 'compactUi') { db.settings.compact = !!el.checked; save(); render(); }
    if (el.dataset.chg === 'textSize') { db.settings.textSize = el.value; save(); render(); }
  });

  /* ---------- long press anywhere on an entry to drag it (lists, Home sections, Kanban, calendar) ---------- */
  var lp = null, lpEnd = 0;
  function ownGrip(item) {
    return $all('[data-drag],[data-cal-drag]', item).filter(function (g) { return g.closest('[data-sort-item]') === item || (g.hasAttribute('data-cal-drag') && item.contains(g)); })[0] || null;
  }
  function lpCancel() { if (lp) { clearTimeout(lp.timer); lp = null; } }
  document.addEventListener('pointerdown', function (e) {
    lpCancel();
    if (drag || cdrag || (e.button && e.button !== 0)) return;
    var t = e.target;
    if (!t.closest || t.closest('[data-drag],[data-cal-drag],input,textarea,select,[contenteditable],.hb-fold,.check,.fmt-bar')) return;
    var item = t.closest('[data-sort-item]');
    if (!item || !item.parentElement || !item.parentElement.hasAttribute('data-sort-list')) {
      var cal = t.closest('.task, .tblock-wrap'); if (!cal) return; item = cal;
    }
    var grip = ownGrip(item); if (!grip) return;
    lp = { x: e.clientX, y: e.clientY, pid: e.pointerId, type: e.pointerType, grip: grip, item: item };
    lp.timer = setTimeout(function () {
      if (!lp) return;
      var L = lp; lp = null; L.item.classList.add('lp-lift');
      setTimeout(function () { L.item.classList.remove('lp-lift'); }, 250);
      var ev;
      try { ev = new PointerEvent('pointerdown', { bubbles: true, cancelable: true, clientX: L.x, clientY: L.y, pointerId: L.pid, pointerType: L.type, isPrimary: true, button: 0, buttons: 1 }); }
      catch (err) { return; }
      L.grip.dispatchEvent(ev);
      lpEnd = -1;
      if (navigator.vibrate) { try { navigator.vibrate(15); } catch (err) { /* ignore */ } }
    }, e.pointerType === 'mouse' ? 380 : 430);
  }, true);
  document.addEventListener('pointermove', function (e) {
    if (lp && e.pointerId === lp.pid) { lp.x0 = e.clientX; if (Math.abs(e.clientX - lp.x) > 9 || Math.abs(e.clientY - lp.y) > 9) lpCancel(); }
  }, true);
  ['pointerup', 'pointercancel'].forEach(function (n) {
    document.addEventListener(n, function () { lpCancel(); if (lpEnd === -1) lpEnd = Date.now(); }, true);
  });
  document.addEventListener('click', function (e) { if (lpEnd > 0 && Date.now() - lpEnd < 450) { lpEnd = 0; e.stopPropagation(); e.preventDefault(); } }, true);
  document.addEventListener('contextmenu', function (e) { if (lp || drag || lpEnd === -1) e.preventDefault(); });

  /* ---------- Repeating tasks: its own name in the menu ---------- */
  ROUTES.routines.title = 'Repeating tasks';
  DRAWER_SUB.routines = function () { var n = sel.routines().length; return n ? n + ' task' + (n > 1 ? 's' : '') + ' that come back' : 'Tasks you do again and again'; };

  /* ---------- Stats ---------- */
  ROUTES.stats = { title: 'Stats', icon: 'status' };
  DRAWER_SUB.stats = function () { var n = db.tasks.filter(function (t) { return doneDay(t) === today(); }).length; return n + ' closed today'; };
  function statCounts() {
    var t = today(), ws = startOfWeek(t), p = parseYmd(t), ms = ymd(new Date(p.getFullYear(), p.getMonth(), 1)), ys = p.getFullYear() + '-01-01';
    var c = { open: 0, done: 0, today: 0, week: 0, month: 0, year: 0, overdue: 0 };
    db.tasks.forEach(function (x) {
      if (openNow(x)) { c.open++; if (x.date && x.date < t) c.overdue++; return; }
      var d = doneDay(x); if (!x.done) return;
      c.done++;
      if (d === t) c.today++;
      if (d >= ws && d <= t) c.week++;
      if (d >= ms && d <= t) c.month++;
      if (d >= ys && d <= t) c.year++;
    });
    return c;
  }
  function streak() {
    var days = {}; db.tasks.forEach(function (x) { var d = doneDay(x); if (d) days[d] = 1; });
    var d = today(), n = 0; if (!days[d]) d = addDays(d, -1);
    while (days[d]) { n++; d = addDays(d, -1); }
    return n;
  }
  function statTile(n, l, go) { return '<button class="stat-tile"' + (go ? ' data-go="' + go + '"' : '') + '><b>' + n + '</b><span>' + esc(l) + '</span></button>'; }
  function statsMini() {
    var c = statCounts();
    return '<div class="stat-grid">' + statTile(c.open, 'Open', 'alltasks') + statTile(c.today, 'Closed today', 'logbook') + statTile(c.week, 'This week', 'logbook') + statTile(c.month, 'This month', 'stats') + '</div>';
  }
  screens.stats = function () {
    var c = statCounts(), t = today(), days = [], max = 1;
    for (var i = 13; i >= 0; i--) { var d = addDays(t, -i), n = db.tasks.filter(function (x) { return doneDay(x) === d; }).length; days.push([d, n]); if (n > max) max = n; }
    var html = head('Stats', 'How many tasks you close');
    html += '<div class="stat-grid">' + statTile(c.open, 'Open tasks', 'alltasks') + statTile(c.today, 'Closed today', 'logbook') + statTile(c.week, 'This week', 'logbook') + statTile(c.month, 'This month', 'logbook') +
      statTile(c.year, 'This year', 'logbook') + statTile(c.done, 'Closed all time', 'logbook') + statTile(c.overdue, 'Overdue', 'upcoming') + statTile(streak() + ' d', 'Streak') + '</div>';
    html += section('Last 14 days', days.reduce(function (s, x) { return s + x[1]; }, 0));
    html += '<div class="card pad stat-bars" role="img" aria-label="Tasks closed per day, last 14 days">' + days.map(function (x) {
      var pd = parseYmd(x[0]);
      return '<div class="sb' + (x[0] === t ? ' is-today' : '') + '" title="' + esc(fmtDate(x[0], { full: true })) + ': ' + x[1] + '"><span class="sb-n">' + (x[1] || '') + '</span><i style="height:' + Math.round(x[1] / max * 100) + '%"></i><span class="sb-d">' + pd.getDate() + '</span></div>';
    }).join('') + '</div>';
    function breakdown(title, coll, field, emptyName) {
      var rows = {}, names = {};
      db.tasks.forEach(function (x) { if (!x.done) return; var k = x[field] || ''; rows[k] = (rows[k] || 0) + 1; });
      var keys = Object.keys(rows).sort(function (a, b) { return rows[b] - rows[a]; }); if (!keys.length) return '';
      (coll || []).forEach(function (y) { names[y.id] = y.name; });
      var top = rows[keys[0]];
      return section(title) + '<div class="card pad stat-rows">' + keys.slice(0, 8).map(function (k) {
        return '<div class="sr"><span class="sr-l">' + esc(names[k] || (k ? k : emptyName)) + '</span><span class="sr-bar"><i style="width:' + Math.round(rows[k] / top * 100) + '%"></i></span><b>' + rows[k] + '</b></div>';
      }).join('') + '</div>';
    }
    html += breakdown('Closed by area', db.spheres, 'sphere', 'No area');
    html += breakdown('Closed by project', db.projects, 'project', 'No project');
    html += breakdown('Closed by priority', db.priorities, 'priority', 'No priority');
    return html;
  };
  /* in the menu after Logbook */
  (function () { var g = DRAWER_GROUPS[0][1]; if (g.indexOf('stats') < 0) { var i = g.indexOf('logbook'); g.splice(i >= 0 ? i + 1 : g.length, 0, 'stats'); } })();

  /* ---------- Home: Stats section; every section opens its page; total task count ---------- */
  HOME_KEYS.Stats = 'stats';
  var HB_ROUTE = { ai: 'ai', search: 'search', clocks: 'calendar', widgets: 'finance', focus: 'today', important: 'urgent', tiles: 'alltasks', timeleft: 'life', safe: 'safe', money: 'finance', shortcuts: 'structure', mindset: 'life', priorities: 'life', habits: 'habits', journal: 'journal', deadlines: 'deadlines', schedule: 'calendar', stats: 'stats' };
  var _homeInner115 = _home112;
  _home112 = function () {
    var h = _homeInner115();
    var st = section('Stats', null, '<button class="link-btn" data-go="stats">Open</button>') + statsMini();
    var at = h.indexOf('<div class="section"><h2>Time left');
    return at >= 0 ? h.slice(0, at) + st + h.slice(at) : h + st;
  };
  var _home115 = screens.home;
  screens.home = function () {
    var html = _home115();
    var tpl = document.createElement('template'); tpl.innerHTML = html;
    $all('.hblock', tpl.content).forEach(function (b) {
      var k = b.dataset.hb, r = HB_ROUTE[k] || (k === 'ai' ? 'ai' : ''); if (!r || !ROUTES[r]) return;
      var top = b.querySelector('.hb-top'); if (!top) return;
      var hd = top.matches('.focus-card') ? top.querySelector('.fc-head') : top;
      var title = hd && hd.querySelector('h2, h3'); if (!title) return;
      title.setAttribute('data-hbgo', r); title.classList.add('hb-link'); title.setAttribute('role', 'link'); title.setAttribute('tabindex', '0');
      var g = hd.querySelector(':scope > .grip');
      if (hd.querySelector('[data-go]')) return;
      var open = document.createElement('button'); open.type = 'button'; open.className = 'hb-open'; open.setAttribute('data-go', r); open.setAttribute('aria-label', 'Open ' + (ROUTES[r].title || r)); open.innerHTML = ICON.chev;
      if (g) hd.insertBefore(open, g); else hd.appendChild(open);
    });
    /* the Lists tile “All” shows every open task */
    var n = db.tasks.filter(openNow).length;
    var head1 = tpl.content.querySelector('.page-head .sub');
    var badge = homeGreeting(n);
    if (head1) head1.insertAdjacentHTML('beforeend', ' · ' + badge);
    else { var ph = tpl.content.querySelector('.page-head h1'); if (ph) ph.insertAdjacentHTML('afterend', '<div class="sub">' + badge + '</div>'); }
    var d = document.createElement('div'); d.appendChild(tpl.content.cloneNode(true));
    return d.innerHTML.replace('Tap ▾ to fold a section, drag ⋮⋮ to move it.', 'Tap a title to open, ▾ to fold, hold a section (or ⋮⋮) to move it.');
  };
  function greetNow() {
    var d = new Date();
    return DOW[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate() + ', ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
  }
  function greetRoute(names) { for (var i = 0; i < names.length; i++) if (ROUTES[names[i]]) return names[i]; return ''; }
  function homeGreeting(n) {
    var t = today(), asapN = 0, todayN = 0, pastN = 0;
    try { asapN = (sel.asap || sel.urgent)().filter(openNow).length; } catch (e) { /* ignore */ }
    try { todayN = sel.today().filter(function (x) { return openNow(x) && (!x.date || x.date >= t); }).length; } catch (e) { /* ignore */ }
    try { pastN = (sel.pastdue || sel.pastDue || sel.overdue)().filter(openNow).length; } catch (e) { /* ignore */ }
    function link(txt, routes) { var r = greetRoute(routes); return r ? '<button class="all-count" data-go="' + r + '">' + txt + '</button>' : '<b>' + txt + '</b>'; }
    var S = db.settings || {}, name = S.userName || S.name || 'Alex';
    return '<span class="home-greet">Hello ' + esc(name) + ', today is <span id="greetNow">' + esc(greetNow()) + '</span>. You have ' +
      link(n + ' task' + (n === 1 ? '' : 's') + ' in total', ['alltasks']) + ', ' + link(asapN + ' ASAP', ['asap', 'urgent']) + ', ' +
      link(todayN + ' today', ['today']) + ' and ' + link(pastN + ' past due', ['pastdue', 'pastDue', 'overdue']) + '.</span>';
  }
  setInterval(function () { var g = document.getElementById('greetNow'); if (g) g.textContent = greetNow(); }, 15000);
  document.addEventListener('click', function (e) { var t = e.target.closest && e.target.closest('[data-hbgo]'); if (t && !e.target.closest('button')) { e.preventDefault(); go(t.dataset.hbgo); } });
  document.addEventListener('keydown', function (e) { var t = e.target; if ((e.key === 'Enter' || e.key === ' ') && t.dataset && t.dataset.hbgo) { e.preventDefault(); go(t.dataset.hbgo); } });
  var _routines115 = screens.routines;
  screens.routines = function () { return _routines115().replace('<h1>Regular routines</h1>', '<h1>Repeating tasks</h1>'); };
  var _alltasks115 = screens.alltasks;
  screens.alltasks = function () {
    var n = db.tasks.filter(openNow).length;
    var h = _alltasks115(), cnt = '<span class="h1-count">' + n + ' open task' + (n === 1 ? '' : 's') + '</span>';
    return /<div class="sub">/.test(h.slice(0, 400)) ? h.replace('<div class="sub">', '<div class="sub">' + cnt + ' · ') : h.replace(/(<h1>[^<]*<\/h1>)/, '$1<div class="sub">' + cnt + '</div>');
  };
  var _renderDrawer115 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer115();
    var nav = $('#drawerNav'); if (!nav) return;
    var a = nav.querySelector('.nav-link[data-go="alltasks"]'), n = db.tasks.filter(openNow).length;
    if (a && n) { var b = a.querySelector('.badge'); if (b) b.textContent = n; else a.insertAdjacentHTML('beforeend', '<span class="badge">' + n + '</span>'); }
    menuArrange(nav);
  };

  /* ---------- menu: Edit mode to reorder groups and entries (hold or drag ⋮⋮) ---------- */
  ui.menuEdit = false;
  function menuSegments(nav) {
    var segs = [], cur = null;
    Array.prototype.slice.call(nav.children).forEach(function (el) {
      if (el.classList.contains('group-btn')) { cur = { name: el.dataset.g, els: [el] }; segs.push(cur); return; }
      if (!cur) { cur = { name: '_top', els: [] }; segs.push(cur); }
      cur.els.push(el);
    });
    return segs;
  }
  function menuArrange(nav) {
    var L = db.settings.layout, MO = L.menuOrder || {}, gOrder = MO.groups || [], iOrder = MO.items || {};
    var segs = menuSegments(nav), top = segs.filter(function (s) { return s.name === '_top'; }), rest = segs.filter(function (s) { return s.name !== '_top'; });
    rest.sort(function (a, b) { var x = gOrder.indexOf(a.name), y = gOrder.indexOf(b.name); return (x < 0 ? 999 : x) - (y < 0 ? 999 : y); });
    nav.innerHTML = '';
    var edit = ui.menuEdit;
    top.forEach(function (s) { s.els.forEach(function (e) { nav.appendChild(e); }); });
    var holder = edit ? document.createElement('div') : nav;
    if (edit) { holder.setAttribute('data-sort-list', 'menu'); holder.setAttribute('data-sort-group', 'menuGroups'); holder.className = 'menu-groups'; nav.appendChild(holder); }
    rest.forEach(function (s) {
      var links = s.els.filter(function (e) { return e.classList.contains('nav-link'); }), other = s.els.filter(function (e) { return !e.classList.contains('nav-link') && !e.classList.contains('group-btn'); });
      var io = iOrder[s.name] || [];
      links.sort(function (a, b) { var x = io.indexOf(a.dataset.go), y = io.indexOf(b.dataset.go); return (x < 0 ? 999 + links.indexOf(a) : x) - (y < 0 ? 999 + links.indexOf(b) : y); });
      if (!edit) { s.els[0] && holder.appendChild(s.els[0]); links.forEach(function (e) { holder.appendChild(e); }); other.forEach(function (e) { holder.appendChild(e); }); return; }
      var box = document.createElement('div'); box.className = 'menu-grp'; box.setAttribute('data-sort-item', s.name);
      var gb = s.els[0]; gb.removeAttribute('data-act'); gb.insertAdjacentHTML('beforeend', gripBtn(s.name)); box.appendChild(gb);
      var inner = document.createElement('div'); inner.setAttribute('data-sort-list', 'menu:' + s.name); inner.setAttribute('data-sort-group', 'menuItems');
      links.forEach(function (e) { e.setAttribute('data-sort-item', e.dataset.go); e.setAttribute('data-route', e.dataset.go); e.removeAttribute('data-go'); e.insertAdjacentHTML('beforeend', gripBtn(e.textContent.trim())); inner.appendChild(e); });
      box.appendChild(inner); holder.appendChild(box);
    });
    var bar = '<div class="menu-edit-bar">' + (edit ? '<span class="muted small">Hold an entry or drag ⋮⋮ to move it</span><button class="tiny-btn" data-act="menuReset">Reset</button><button class="btn" data-act="menuEdit">Done</button>' : '<button class="link-btn" data-act="menuEdit">Edit menu order</button>') + '</div>';
    nav.insertAdjacentHTML(edit ? 'afterbegin' : 'beforeend', bar);
    nav.classList.toggle('editing', edit);
  }
  actions.menuEdit = function () { ui.menuEdit = !ui.menuEdit; renderDrawer(); };
  actions.menuReset = function () { delete db.settings.layout.menuOrder; save(); renderDrawer(); toast('Menu order reset'); };
  SORT_HANDLERS.menuGroups = function (ids) { var L = db.settings.layout; L.menuOrder = L.menuOrder || {}; L.menuOrder.groups = ids; save(); renderDrawer(); };
  SORT_HANDLERS.menuItems = function (ids, list) { var L = db.settings.layout; L.menuOrder = L.menuOrder || {}; L.menuOrder.items = L.menuOrder.items || {}; L.menuOrder.items[list.dataset.sortList.slice(5)] = ids; save(); renderDrawer(); };
  var _closeMenu115 = closeMenu;
  closeMenu = function () { if (ui.menuEdit) { ui.menuEdit = false; } _closeMenu115(); };

  /* ---------- rich text: bold, italic, strikethrough, lists, tables in notes, task descriptions and Safe notes ---------- */
  ICON.eye = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/></svg>';
  var RICH_SEL = 'textarea.body-in, textarea[name="notes"], textarea[name="note"], textarea[name="desc"]';
  function inlineMd(s) {
    /* s is already escaped */
    return s
      .replace(/\*\*([^*\n]+?)\*\*/g, '<strong>$1</strong>')
      .replace(/~~([^~\n]+?)~~/g, '<s>$1</s>')
      .replace(/(^|[^*\w])\*([^*\n]+?)\*(?!\*)/g, '$1<em>$2</em>')
      .replace(/(^|[^_\w])_([^_\n]+?)_(?!\w)/g, '$1<em>$2</em>')
      .replace(/(https?:\/\/[^\s<]+[^\s<.,;:!?)\]'"])/g, '<a href="$1" target="_blank" rel="noopener noreferrer">$1</a>');
  }
  function tableRow(line) { var s = line.trim(); if (s[0] === '|') s = s.slice(1); if (s.slice(-1) === '|') s = s.slice(0, -1); return s.split('|').map(function (c) { return c.trim(); }); }
  function isSepRow(line) { return /^\s*\|?\s*:?-{2,}:?\s*(\|\s*:?-{2,}:?\s*)*\|?\s*$/.test(line); }
  function renderRich(text) {
    var lines = String(text || '').split('\n'), out = '', i = 0;
    while (i < lines.length) {
      var ln = lines[i];
      if (/^\s*\|/.test(ln)) {
        var rows = []; while (i < lines.length && /^\s*\|/.test(lines[i])) { rows.push(lines[i]); i++; }
        var hasHead = rows.length > 1 && isSepRow(rows[1]);
        var body = rows.filter(function (r, k) { return !(hasHead && k === 1); }).map(tableRow);
        out += '<div class="rt-wrap"><table class="rt">' + body.map(function (cells, k) {
          var tag = hasHead && k === 0 ? 'th' : 'td';
          return '<tr>' + cells.map(function (c) { return '<' + tag + '>' + inlineMd(esc(c)) + '</' + tag + '>'; }).join('') + '</tr>';
        }).join('') + '</table></div>';
        continue;
      }
      if (/^\s*[-*•]\s+/.test(ln)) {
        out += '<ul>'; while (i < lines.length && /^\s*[-*•]\s+/.test(lines[i])) { out += '<li>' + inlineMd(esc(lines[i].replace(/^\s*[-*•]\s+/, ''))) + '</li>'; i++; } out += '</ul>'; continue;
      }
      if (/^\s*\d+[.)]\s+/.test(ln)) {
        out += '<ol>'; while (i < lines.length && /^\s*\d+[.)]\s+/.test(lines[i])) { out += '<li>' + inlineMd(esc(lines[i].replace(/^\s*\d+[.)]\s+/, ''))) + '</li>'; i++; } out += '</ol>'; continue;
      }
      var hm = ln.match(/^(#{1,3})\s+(.*)$/);
      if (hm) { out += '<h' + (hm[1].length + 2) + ' class="rt-h">' + inlineMd(esc(hm[2])) + '</h' + (hm[1].length + 2) + '>'; i++; continue; }
      if (/^[☐☑]\s?/.test(ln)) { out += '<div class="rt-check' + (ln[0] === '☑' ? ' on' : '') + '">' + ln[0] + ' ' + inlineMd(esc(ln.slice(1).trim())) + '</div>'; i++; continue; }
      out += ln.trim() ? '<p>' + inlineMd(esc(ln)) + '</p>' : '<p class="rt-gap"></p>';
      i++;
    }
    return out || '<p class="muted">Nothing written yet.</p>';
  }
  function hasMarkup(s) { return /\*\*|~~|(^|\n)\s*\||(^|\n)\s*([-*•]|\d+[.)])\s|(^|\n)#{1,3}\s|(^|[^*\w])\*[^*\n]+\*|_[^_\n]+_/.test(String(s || '')); }
  function fmtBarHtml(withView) {
    var b = function (k, t, l, cls) { return '<button type="button" class="fmt-b' + (cls ? ' ' + cls : '') + '" data-fmt="' + k + '" aria-label="' + l + '" title="' + l + '">' + t + '</button>'; };
    return '<div class="fmt-bar" role="toolbar" aria-label="Formatting">' + b('bold', '<b>B</b>', 'Bold') + b('italic', '<i>I</i>', 'Italic') + b('strike', '<s>S</s>', 'Strikethrough') +
      b('h', 'H', 'Heading') + b('ul', '•&#8202;—', 'Bulleted list') + b('ol', '1.', 'Numbered list') + b('plain', '¶', 'Plain text (remove list)') + b('table', '⊞', 'Table') +
      (withView ? b('view', ICON.eye, 'Show formatted', 'fmt-view') : '') + '</div>';
  }
  function enhanceRich(root) {
    if (!root) return;
    $all(RICH_SEL, root).forEach(function (ta) {
      if (ta.dataset.rich || ta.closest('.ai-sheet, [data-form="assistant"], [data-form="aiChat"]')) return;
      ta.dataset.rich = '1';
      var isNote = ta.classList.contains('body-in');
      ta.insertAdjacentHTML('beforebegin', fmtBarHtml(true));
      ta.insertAdjacentHTML('afterend', '<div class="rich-view' + (isNote ? ' note-view' : '') + '" hidden></div>');
      if (isNote && db.settings.noteView !== false && hasMarkup(ta.value)) showView(ta, true);
    });
  }
  function barTa(btn) { var bar = btn.closest('.fmt-bar'), ta = bar && bar.nextElementSibling; while (ta && ta.tagName !== 'TEXTAREA') ta = ta.nextElementSibling; return ta; }
  function viewOf(ta) { var v = ta.nextElementSibling; while (v && !v.classList.contains('rich-view')) v = v.nextElementSibling; return v; }
  function showView(ta, on) {
    var v = viewOf(ta), bar = ta.previousElementSibling; if (!v) return;
    if (on) v.innerHTML = renderRich(ta.value);
    v.hidden = !on; ta.hidden = on;
    var vb = bar && bar.querySelector('[data-fmt=view]'); if (vb) { vb.setAttribute('aria-pressed', String(on)); vb.title = on ? 'Edit text' : 'Show formatted'; }
    if (bar) bar.classList.toggle('viewing', on);
  }
  function changed(ta) { ta.dispatchEvent(new Event('input', { bubbles: true })); }
  function wrapSel(ta, mk) {
    var s = ta.selectionStart, e = ta.selectionEnd, v = ta.value, txt = v.slice(s, e);
    if (txt && txt.slice(0, mk.length) === mk && txt.slice(-mk.length) === mk && txt.length > mk.length * 2) {
      ta.value = v.slice(0, s) + txt.slice(mk.length, -mk.length) + v.slice(e); ta.setSelectionRange(s, e - mk.length * 2);
    } else if (v.slice(s - mk.length, s) === mk && v.slice(e, e + mk.length) === mk) {
      ta.value = v.slice(0, s - mk.length) + txt + v.slice(e + mk.length); ta.setSelectionRange(s - mk.length, e - mk.length);
    } else {
      if (!txt) { /* no selection: format the word under the cursor, or start an empty pair */
        var a = s, z = e; while (a > 0 && /\S/.test(v[a - 1])) a--; while (z < v.length && /\S/.test(v[z])) z++;
        if (z > a) { s = a; e = z; txt = v.slice(s, e); }
      }
      ta.value = v.slice(0, s) + mk + txt + mk + v.slice(e);
      if (txt) ta.setSelectionRange(s + mk.length, e + mk.length); else ta.setSelectionRange(s + mk.length, s + mk.length);
    }
    ta.focus(); changed(ta);
  }
  function lineRange(ta) {
    var v = ta.value, s = ta.selectionStart, e = ta.selectionEnd;
    var a = v.lastIndexOf('\n', s - 1) + 1, z = v.indexOf('\n', e > s && v[e - 1] === '\n' ? e - 1 : e); if (z < 0) z = v.length;
    return [a, z];
  }
  function mapLines(ta, fn) {
    var r = lineRange(ta), v = ta.value, lines = v.slice(r[0], r[1]).split('\n');
    var next = fn(lines).join('\n');
    ta.value = v.slice(0, r[0]) + next + v.slice(r[1]); ta.setSelectionRange(r[0] + next.length, r[0] + next.length); ta.focus(); changed(ta);
  }
  function stripPrefix(l) { return l.replace(/^\s*([-*•]|\d+[.)]|#{1,3}|[☐☑])\s+/, ''); }
  var FMT = {
    bold: function (ta) { wrapSel(ta, '**'); },
    italic: function (ta) { wrapSel(ta, '*'); },
    strike: function (ta) { wrapSel(ta, '~~'); },
    h: function (ta) { mapLines(ta, function (ls) { return ls.map(function (l) { return /^#\s/.test(l) ? l.replace(/^#\s+/, '') : '# ' + stripPrefix(l); }); }); },
    ul: function (ta) { mapLines(ta, function (ls) { var all = ls.every(function (l) { return !l.trim() || /^\s*[-*•]\s/.test(l); }); return ls.map(function (l) { return !l.trim() ? l : all ? stripPrefix(l) : '- ' + stripPrefix(l); }); }); },
    ol: function (ta) { mapLines(ta, function (ls) { var all = ls.every(function (l) { return !l.trim() || /^\s*\d+[.)]\s/.test(l); }), n = 0; return ls.map(function (l) { return !l.trim() ? l : all ? stripPrefix(l) : (++n) + '. ' + stripPrefix(l); }); }); },
    plain: function (ta) { mapLines(ta, function (ls) { return ls.map(stripPrefix); }); },
    view: function (ta) { var on = ta.hidden !== true; showView(ta, on); if (ta.classList.contains('body-in')) { db.settings.noteView = on; save(); } if (!on) ta.focus(); },
    table: function (ta) { tableEditor(ta); }
  };
  document.addEventListener('pointerdown', function (e) { if (e.target.closest && e.target.closest('.fmt-b')) e.preventDefault(); });
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-fmt]'); if (!b) return;
    e.preventDefault(); e.stopPropagation();
    var ta = barTa(b); if (!ta) return;
    if (ta.hidden && b.dataset.fmt !== 'view') showView(ta, false);
    FMT[b.dataset.fmt](ta);
  }, true);
  /* tap the formatted view to edit (links still open) */
  document.addEventListener('click', function (e) {
    var v = e.target.closest && e.target.closest('.rich-view'); if (!v || e.target.closest('a')) return;
    var ta = v.previousElementSibling; while (ta && ta.tagName !== 'TEXTAREA') ta = ta.previousElementSibling;
    if (ta) { showView(ta, false); ta.focus(); }
  });

  /* table editor: a grid of cells right under the text; Done writes the table back as text */
  function tableAt(ta) {
    var v = ta.value, lines = v.split('\n'), pos = ta.selectionStart, acc = 0, li = 0;
    for (; li < lines.length; li++) { if (pos <= acc + lines[li].length) break; acc += lines[li].length + 1; }
    if (li >= lines.length || !/^\s*\|/.test(lines[li])) return null;
    var a = li, z = li; while (a > 0 && /^\s*\|/.test(lines[a - 1])) a--; while (z < lines.length - 1 && /^\s*\|/.test(lines[z + 1])) z++;
    var start = 0; for (var k = 0; k < a; k++) start += lines[k].length + 1;
    var end = start; for (k = a; k <= z; k++) end += lines[k].length + (k < z ? 1 : 0);
    var rows = lines.slice(a, z + 1), head = rows.length > 1 && isSepRow(rows[1]);
    return { start: start, end: end, head: head, cells: rows.filter(function (r, i) { return !(head && i === 1); }).map(tableRow) };
  }
  function tableEditor(ta) {
    var old = ta.parentNode.querySelector('.tbl-ed'); if (old) old.remove();
    var found = tableAt(ta), cells = found ? found.cells : [['', '', ''], ['', '', ''], ['', '', '']];
    var cols = Math.max.apply(null, cells.map(function (r) { return r.length; }));
    cells = cells.map(function (r) { while (r.length < cols) r.push(''); return r; });
    var ed = document.createElement('div'); ed.className = 'tbl-ed';
    ed._ta = ta; ed._found = found; ed._head = found ? found.head : true;
    function draw() {
      ed.innerHTML = '<div class="tbl-ed-head"><b>' + (found ? 'Edit table' : 'New table') + '</b><label class="check-row small"><input type="checkbox" data-tbl="headrow"' + (ed._head ? ' checked' : '') + '> First row is a header</label></div>' +
        '<div class="tbl-scroll"><table>' + cells.map(function (r, i) { return '<tr>' + r.map(function (c, j) { return '<td><input data-r="' + i + '" data-c="' + j + '" value="' + esc(c) + '" aria-label="Row ' + (i + 1) + ', column ' + (j + 1) + '"></td>'; }).join('') + '</tr>'; }).join('') + '</table></div>' +
        '<div class="btn-row tbl-btns"><button type="button" class="tiny-btn" data-tbl="addRow">+ Row</button><button type="button" class="tiny-btn" data-tbl="addCol">+ Column</button><button type="button" class="tiny-btn" data-tbl="delRow">− Row</button><button type="button" class="tiny-btn" data-tbl="delCol">− Column</button>' +
        (found ? '<button type="button" class="tiny-btn" style="color:var(--bad)" data-tbl="remove">Delete table</button>' : '') + '<span class="spacer"></span><button type="button" class="tiny-btn" data-tbl="cancel">Cancel</button><button type="button" class="btn" data-tbl="done">Done</button></div>';
    }
    ed._cells = function () { return cells; };
    ed._set = function (c) { cells = c; draw(); };
    draw();
    var bar = ta.previousElementSibling && ta.previousElementSibling.classList.contains('fmt-bar') ? ta.previousElementSibling : ta;
    bar.insertAdjacentElement('afterend', ed);
    var first = ed.querySelector('input[data-r]'); if (first) first.focus();
  }
  function tableText(cells, headRow) {
    var cols = cells[0] ? cells[0].length : 0, clean = function (c) { return String(c).replace(/\|/g, '/').replace(/\n/g, ' ').trim() || ' '; };
    var lines = cells.map(function (r) { return '| ' + r.map(clean).join(' | ') + ' |'; });
    if (headRow && lines.length) lines.splice(1, 0, '|' + new Array(cols + 1).join(' --- |'));
    return lines.join('\n');
  }
  document.addEventListener('input', function (e) {
    var inp = e.target; if (!inp.closest || !inp.closest('.tbl-ed') || !inp.dataset.r) return;
    var ed = inp.closest('.tbl-ed'); ed._cells()[+inp.dataset.r][+inp.dataset.c] = inp.value;
    e.stopPropagation();
  }, true);
  document.addEventListener('change', function (e) {
    var ed = e.target.closest && e.target.closest('.tbl-ed'); if (!ed) return;
    e.stopPropagation();
    if (e.target.dataset.tbl === 'headrow') ed._head = e.target.checked;
  }, true);
  document.addEventListener('click', function (e) {
    var b = e.target.closest && e.target.closest('[data-tbl]'); if (!b || b.tagName === 'INPUT') return;
    var ed = b.closest('.tbl-ed'); if (!ed) return;
    e.preventDefault(); e.stopPropagation();
    var c = ed._cells().map(function (r) { return r.slice(); }), k = b.dataset.tbl, ta = ed._ta;
    if (k === 'addRow') { c.push(c[0] ? c[0].map(function () { return ''; }) : ['']); ed._set(c); }
    else if (k === 'addCol') { c.forEach(function (r) { r.push(''); }); ed._set(c); }
    else if (k === 'delRow') { if (c.length > 1) c.pop(); ed._set(c); }
    else if (k === 'delCol') { if (c[0] && c[0].length > 1) c.forEach(function (r) { r.pop(); }); ed._set(c); }
    else if (k === 'cancel') ed.remove();
    else if (k === 'remove' || k === 'done') {
      var f = ed._found, v = ta.value, txt = k === 'remove' ? '' : tableText(c, ed._head);
      if (f) ta.value = v.slice(0, f.start) + txt + v.slice(f.end);
      else { var p = ta.selectionStart || v.length; var nl = v.indexOf('\n', p); p = nl < 0 ? v.length : nl; var before = v.slice(0, p), after = v.slice(p); txt = (before && !/\n$/.test(before) ? '\n' : '') + txt + (after && !/^\n/.test(after) ? '\n' : ''); ta.value = before + txt + after; }
      ed.remove(); changed(ta);
      if (ta.hidden === false && ta.classList.contains('body-in') && db.settings.noteView !== false) showView(ta, true);
      toast(k === 'remove' ? 'Table deleted' : 'Table saved');
    }
  }, true);
  /* tables and formatting inside forms (tasks, Safe) too */
  var _openSheet115 = openSheet;
  openSheet = function (title, body) { _openSheet115(title, body); enhanceRich(sheetEl); };
  /* note list previews: plain text without the formatting marks */
  function plainMd(s) { return String(s || '').replace(/\*\*|~~|(^|\n)\s*\|?\s*:?-{2,}[-|: ]*/g, '$1').replace(/(^|\n)\s*([-*•]|\d+[.)]|#{1,3})\s+/g, '$1').replace(/\|/g, ' ').replace(/(^|[^\w])[*_]([^*_\n]+)[*_]/g, '$1$2'); }
  var _notes115 = screens.notes;
  screens.notes = function () {
    var h = _notes115();
    db.notes.forEach(function (n) { if (n.body && hasMarkup(n.body)) { var raw = esc(String(n.body).slice(0, 90)), raw2 = esc(String(n.body).slice(0, 120)), p = esc(plainMd(n.body).slice(0, 120)); h = h.split(raw2).join(p).split(raw).join(p.slice(0, 90)); } });
    return h;
  };

  /* ---------- more ways to edit an entry: duplicate a task or a note ---------- */
  actions.dupTask = function (el) {
    var t = task(el.dataset.id); if (!t) return;
    var c = JSON.parse(JSON.stringify(t)); c.id = uid(); c.title = t.title + ' (copy)'; c.done = false; c.status = t.status === 'done' ? 'todo' : t.status; c.completedAt = ''; c.createdAt = Date.now(); c.order = (t.order || 0) + 0.5;
    db.tasks.push(c); save(); closeSheet(true); render();
    toast('Task duplicated', 'Undo', function () { db.tasks = db.tasks.filter(function (x) { return x.id !== c.id; }); save(); render(); });
  };
  actions.dupNote = function (el) {
    var n = byId(db.notes, el.dataset.id); if (!n) return;
    var c = JSON.parse(JSON.stringify(n)); c.id = 'n_' + uid(); c.title = (n.title || 'Untitled') + ' (copy)'; c.createdAt = c.updatedAt = Date.now(); c.pinned = false;
    db.notes.push(c); save(); go('note', c.id); toast('Note duplicated');
  };
  var _taskForm115 = taskForm;
  taskForm = function (t, ctx) {
    _taskForm115(t, ctx);
    if (!t || !t.id) return;
    var form = $('#sheet form[data-form=task]'); if (!form) return;
    var acts = form.querySelector('.actions') || form;
    acts.insertAdjacentHTML('beforeend', '<button type="button" class="btn ghost block" data-act="dupTask" data-id="' + esc(t.id) + '">Duplicate</button>');
  };
  var _note115 = screens.note;
  screens.note = function (id) {
    var h = _note115(id);
    return h.replace('<button class="tiny-btn" data-act="noteToTasks"', '<button class="tiny-btn" data-act="dupNote" data-id="' + esc(id) + '">Duplicate</button><button class="tiny-btn" data-act="noteToTasks"');
  };

  var _kanban115 = screens.kanban;
  screens.kanban = function () { return _kanban115().replace('Drag cards by the handle.', 'Hold a card (or drag ⋮⋮) to move it up, down or to another column.'); };
  if (db) syncMeta(db);

