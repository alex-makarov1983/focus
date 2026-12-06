  /* ================= v1.1: data model ================= */
  APP_VERSION = '1.1.0';
  var DEFAULT_SETTINGS = {
    theme: 'system', start: 'home', currency: 'USD', voiceLang: 'ru-RU', autoRates: true,
    rates: { RUB: 95, IDR: 16300, EUR: 0.92 },
    widgets: { clocks: true, rates: true, weather: true, traffic: true },
    assistants: ['Assistant'], safeAutoLock: 0
  };
  function normalize2(d) {
    if (!Array.isArray(d.areas) || !d.areas.length) d.areas = [{ id: 'personal', name: 'Personal' }, { id: 'business', name: 'Business' }];
    ['headings', 'bookmarks', 'accounts', 'balances'].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    var s = d.settings || {};
    d.settings = Object.assign({}, DEFAULT_SETTINGS, s);
    d.settings.rates = Object.assign({}, DEFAULT_SETTINGS.rates, s.rates || {});
    d.settings.widgets = Object.assign({}, DEFAULT_SETTINGS.widgets, s.widgets || {});
    if (!Array.isArray(d.settings.assistants)) d.settings.assistants = ['Assistant'];
    d.tasks.forEach(function (t) { if (!Array.isArray(t.photos)) t.photos = []; if (t.delegatedTo == null) t.delegatedTo = ''; });
    return d;
  }
  var _normalize = normalize;
  normalize = function (d) { return normalize2(_normalize(d)); };
  var _seedData = seedData;
  seedData = function () {
    var d = normalize2(_seedData());
    var t = today();
    d.headings = [{ id: 'h1', title: 'Admin', order: 5.5 }];
    d.tasks[3].delegatedTo = 'Assistant';
    d.bookmarks = [
      { id: 'bm1', title: 'Yandex Maps: Moscow traffic', url: 'https://yandex.ru/maps/213/moscow/probki/', tag: 'Moscow', note: '', createdAt: Date.now() },
      { id: 'bm2', title: 'Open-Meteo', url: 'https://open-meteo.com/', tag: 'Tools', note: 'Weather data source', createdAt: Date.now() },
      { id: 'bm3', title: 'GitHub', url: 'https://github.com/', tag: 'Tools', note: '', createdAt: Date.now() }
    ];
    d.accounts = [
      { id: 'a1', name: 'Wallet cash', category: 'cash', currency: 'USD' },
      { id: 'a2', name: 'Main bank (USD)', category: 'bank', currency: 'USD' },
      { id: 'a3', name: 'Bank (RUB)', category: 'bank', currency: 'RUB' },
      { id: 'a4', name: 'Crypto wallet (USDT)', category: 'crypto', currency: 'USD' },
      { id: 'a5', name: 'Credit card', category: 'mydebt', currency: 'USD' },
      { id: 'a6', name: 'Loan to a friend', category: 'theirdebt', currency: 'USD' },
      { id: 'a7', name: 'Apartment', category: 'asset', currency: 'USD' }
    ];
    var m0 = addMonths(t.slice(0, 7) + '-01', -2), m1 = addMonths(t.slice(0, 7) + '-01', -1), m2 = t.slice(0, 7) + '-01';
    var vals = { a1: [900, 1100, 1200], a2: [15000, 16500, 18000], a3: [380000, 420000, 450000], a4: [4000, 4600, 5000], a5: [-3100, -2700, -2300], a6: [1500, 1000, 1000], a7: [240000, 245000, 250000] };
    d.balances = [];
    [m0, m1, m2].forEach(function (date, i) { Object.keys(vals).forEach(function (a) { d.balances.push({ id: uid(), account: a, date: date, amount: vals[a][i] }); }); });
    return d;
  };

  /* ================= routes & icons ================= */
  ICON.urgent = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 3.5l9 16H3z"/><path d="M12 10v4.5M12 17.2v.3"/></svg>';
  ICON.followup = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 12a8 8 0 1 0 2.4-5.7"/><path d="M4 4.5V9h4.5M12 8v4.5l3 2"/></svg>';
  ICON.delegated = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><circle cx="9" cy="8" r="3.5"/><path d="M3 19.5c.9-3.2 3.2-4.8 6-4.8 1.6 0 3 .5 4.1 1.5M15.5 13.5h6M18.5 10.5l3 3-3 3"/></svg>';
  ICON.bookmarks = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M6.5 3.5h11v17l-5.5-4-5.5 4z"/></svg>';
  ICON.settings = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><path d="M4 7h10M18 7h2M4 17h2M10 17h10"/><circle cx="16" cy="7" r="2.2"/><circle cx="8" cy="17" r="2.2"/></svg>';
  ICON.mic = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><rect x="9" y="3.5" width="6" height="11" rx="3"/><path d="M5.5 11.5a6.5 6.5 0 0 0 13 0M12 18v2.5"/></svg>';
  ICON.camera = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M4 8.5a2 2 0 0 1 2-2h2l1.5-2h5L16 6.5h2a2 2 0 0 1 2 2V18a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2z"/><circle cx="12" cy="13" r="3.5"/></svg>';
  Object.assign(ROUTES, {
    urgent: { title: 'Urgent', icon: 'urgent' }, followup: { title: 'Follow-up', icon: 'followup' },
    delegated: { title: 'Delegated', icon: 'delegated' }, bookmarks: { title: 'Bookmarks', icon: 'bookmarks' },
    settings: { title: 'Settings', icon: 'settings' }
  });
  ROUTES.finance.title = 'Money';
  DRAWER_GROUPS = [
    ['Plan', ['home', 'inbox', 'today', 'urgent', 'upcoming', 'anytime', 'someday', 'followup', 'logbook']],
    ['Views', ['calendar', 'kanban']],
    ['Organize', ['areas', 'projects', 'notes', 'bookmarks', 'delegated']],
    ['Private', ['safe']],
    ['Money', ['finance', 'purchases']],
    ['App', ['settings']]
  ];
  STATUSES[2][1] = 'Follow-up';
  SAFE_TYPES = ['Login', 'Address', 'Document', 'Bank card', 'Bank account', 'Safenote'];
  Object.assign(ui, { moneyTab: 'overview', balCur: '', bmQuery: '', bmTag: '', safeView: 'all', safeTag: '' });
  sel.urgent = function () { return db.tasks.filter(function (t) { return isOpen(t) && t.priority === 'urgent'; }).sort(function (a, b) { return ((a.date || '9') < (b.date || '9') ? -1 : 1) || a.order - b.order; }); };

  /* ================= market & weather (cached) ================= */
  function readCache(k) { try { return JSON.parse(localStorage.getItem(k) || 'null'); } catch (e) { return null; } }
  function writeCache(k, v) { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) { /* ignore */ } }
  function fetchJson(url) { return fetch(url, { cache: 'no-store' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); }); }
  var FRESH = 10 * 60 * 1000;
  function refreshMarket(force) {
    var c = readCache('focus.market');
    if (!force && c && Date.now() - c.t < FRESH) return Promise.resolve(c);
    return fetchJson('https://api.coingecko.com/api/v3/simple/price?ids=bitcoin,tether&vs_currencies=usd,rub,idr,eur').then(function (j) {
      var tu = (j.tether && j.tether.usd) || 1;
      var m = { t: Date.now(), btcUsd: j.bitcoin.usd, usdtRub: j.tether.rub, rates: { RUB: j.tether.rub / tu, IDR: j.tether.idr / tu, EUR: j.tether.eur / tu } };
      writeCache('focus.market', m); return m;
    });
  }
  function refreshWeather(force) {
    var c = readCache('focus.weather');
    if (!force && c && Date.now() - c.t < FRESH) return Promise.resolve(c);
    return fetchJson('https://api.open-meteo.com/v1/forecast?latitude=55.7558&longitude=37.6173&current=temperature_2m,apparent_temperature,weather_code,wind_speed_10m&wind_speed_unit=ms&timezone=Europe%2FMoscow').then(function (j) {
      var w = { t: Date.now(), temp: j.current.temperature_2m, feels: j.current.apparent_temperature, code: j.current.weather_code, wind: j.current.wind_speed_10m };
      writeCache('focus.weather', w); return w;
    });
  }
  function weatherText(code) {
    if (code === 0) return 'Clear'; if (code <= 2) return 'Partly cloudy'; if (code === 3) return 'Overcast';
    if (code === 45 || code === 48) return 'Fog'; if (code >= 51 && code <= 57) return 'Drizzle'; if (code >= 61 && code <= 67) return 'Rain';
    if (code >= 71 && code <= 77) return 'Snow'; if (code >= 80 && code <= 82) return 'Showers'; if (code >= 85 && code <= 86) return 'Snow showers';
    if (code >= 95) return 'Thunderstorm'; return '';
  }
  function getRates() {
    var m = readCache('focus.market'), S = db.settings;
    var r = (S.autoRates && m && m.rates) ? m.rates : S.rates;
    return { USD: 1, RUB: +r.RUB || S.rates.RUB, IDR: +r.IDR || S.rates.IDR, EUR: +r.EUR || S.rates.EUR };
  }
  function convert(amount, from, to) { var r = getRates(); return (Number(amount) || 0) / (r[from] || 1) * (r[to] || 1); }
  function ago(t) { var m = Math.round((Date.now() - t) / 60000); return m < 1 ? 'just now' : m < 60 ? m + ' min ago' : Math.round(m / 60) + ' h ago'; }

  /* ================= Home ================= */
  var CLOCKS = [['Bali', 'Asia/Makassar'], ['Moscow', 'Europe/Moscow'], ['New York', 'America/New_York'], ['Los Angeles', 'America/Los_Angeles']];
  function clocksHtml() {
    return CLOCKS.map(function (c) {
      var time = '', day = '';
      try {
        time = new Intl.DateTimeFormat('en-GB', { timeZone: c[1], hour: '2-digit', minute: '2-digit' }).format(new Date());
        day = new Intl.DateTimeFormat('en-US', { timeZone: c[1], weekday: 'short' }).format(new Date());
      } catch (e) { time = '—'; }
      return '<div class="clock"><span class="city">' + esc(c[0]) + '</span><span class="ctime">' + esc(time) + '</span><span class="cday">' + esc(day) + '</span></div>';
    }).join('');
  }
  function widgetsHtml() {
    var W = db.settings.widgets, m = readCache('focus.market'), w = readCache('focus.weather'), out = '';
    if (W.rates) {
      out += '<div class="widget"><span class="wl">USDT → RUB</span><span class="wv" id="wUsdt">' + (m ? esc(m.usdtRub.toFixed(2)) + ' ₽' : '…') + '</span><span class="ws" id="wMarketT">' + (m ? 'CoinGecko · ' + ago(m.t) : 'Loading') + '</span></div>';
      out += '<div class="widget"><span class="wl">BTC → USD</span><span class="wv" id="wBtc">' + (m ? esc(fmtMoney(Math.round(m.btcUsd), 'USD')) : '…') + '</span><span class="ws">Bitcoin price</span></div>';
    }
    if (W.weather) out += '<div class="widget"><span class="wl">Moscow weather</span><span class="wv" id="wTemp">' + (w ? (w.temp > 0 ? '+' : '') + Math.round(w.temp) + '°' : '…') + '</span><span class="ws" id="wCond">' + (w ? esc(weatherText(w.code)) + ' · wind ' + Math.round(w.wind) + ' m/s' : 'Loading') + '</span></div>';
    if (W.traffic) out += '<a class="widget" href="https://yandex.ru/maps/213/moscow/probki/" target="_blank" rel="noopener noreferrer"><span class="wl">Moscow traffic</span><span class="wv">Yandex ↗</span><span class="ws">Opens live score</span></a>';
    return out ? '<div class="widgets">' + out + '</div>' : '';
  }
  function updateWidgets() {
    if (ui.route.name !== 'home') return;
    var W = db.settings.widgets;
    if (W.rates) refreshMarket().then(function (m) {
      var a = $('#wUsdt'), b = $('#wBtc'), c = $('#wMarketT');
      if (a) a.textContent = m.usdtRub.toFixed(2) + ' ₽'; if (b) b.textContent = fmtMoney(Math.round(m.btcUsd), 'USD'); if (c) c.textContent = 'CoinGecko · ' + ago(m.t);
    }).catch(function () { var c = $('#wMarketT'); if (c) c.textContent = 'Offline: rates unavailable'; });
    if (W.weather) refreshWeather().then(function (w) {
      var a = $('#wTemp'), b = $('#wCond');
      if (a) a.textContent = (w.temp > 0 ? '+' : '') + Math.round(w.temp) + '°'; if (b) b.textContent = weatherText(w.code) + ' · wind ' + Math.round(w.wind) + ' m/s';
    }).catch(function () { var b = $('#wCond'); if (b) b.textContent = 'Offline: weather unavailable'; });
  }
  setInterval(function () { var c = $('#clocks'); if (c) c.innerHTML = clocksHtml(); }, 20000);
  setInterval(function () { if (!document.hidden) updateWidgets(); }, FRESH);

  screens.home = function () {
    var d = new Date(), t = today(), S = db.settings;
    var html = head('Home', esc(DOW[d.getDay()] + ', ' + MONTHS[d.getMonth()] + ' ' + d.getDate()));
    if (S.widgets.clocks) html += '<div class="clocks" id="clocks">' + clocksHtml() + '</div>';
    html += widgetsHtml();
    html += '<div class="tiles five">' + tile('today', 'Today', sel.today().length) + tile('urgent', 'Urgent', sel.urgent().length, sel.urgent().length > 0) +
      tile('inbox', 'Inbox', sel.inbox().length) + tile('someday', 'Someday', sel.someday().length) + tile('followup', 'Follow-up', sel.waiting().length) +
      tile('delegated', 'Delegated', db.tasks.filter(function (x) { return isOpen(x) && x.delegatedTo; }).length) + '</div>';
    html += '<div class="card pad safe-quick"><span class="row">' + ICON.lock + '<span><strong>Safe notes</strong><span class="muted small" style="display:block">' + (Vault.unlocked() ? (Vault.records.length + ' records · unlocked') : (Vault.exists() ? 'Locked' : 'Not set up')) + '</span></span></span><span class="row"><button class="tiny-btn" data-go="safe">Open</button><button class="tiny-btn" data-act="homeSafeAdd">+ Add</button></span></div>';
    var top = db.tasks.filter(function (x) { return isOpen(x) && x.list !== 'someday' && (x.priority === 'urgent' || x.priority === 'high') && (!x.date || x.date <= addDays(t, 2)); })
      .sort(function (a, b) { return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority] || ((a.date || '9') < (b.date || '9') ? -1 : 1); }).slice(0, 5);
    html += section('Top priorities', top.length) + taskList(top, 'home-top', 'No urgent or high-priority tasks. Nice.', { sortable: false });
    var timed = sel.onDate(t).filter(function (x) { return x.time; });
    html += section('Daily planner', null, '<button class="link-btn" data-go="calendar">View calendar</button>');
    html += timed.length ? '<div class="card pad stack">' + timed.map(function (x) { return '<button class="tblock' + (x.done ? ' done' : '') + '" data-act="editTask" data-id="' + esc(x.id) + '"><div class="t">' + esc(x.time) + '</div>' + esc(x.title) + '</button>'; }).join('') + '</div>' : '<div class="empty">Nothing scheduled with a time today.</div>';
    var es = earnedSpent(); var cur = S.currency;
    html += section('Money this month', null, '<button class="link-btn" data-go="finance">Open</button>');
    html += '<div class="grid2"><div class="tile static"><div class="l">Earned</div><div class="n pos money">' + esc(fmtMoney(es.earned, cur)) + '</div></div><div class="tile static"><div class="l">Spent</div><div class="n money">' + esc(fmtMoney(es.spent, cur)) + '</div></div></div>';
    return html;
  };
  function earnedSpent() {
    var cur = db.settings.currency, m = today().slice(0, 7), e = 0, s = 0;
    db.finance.forEach(function (r) { if (r.type === 'actual' && r.date && r.date.slice(0, 7) === m) { var v = convert(r.amount, r.currency, cur); if (r.kind === 'income') e += v; else s += v; } });
    return { earned: Math.round(e), spent: Math.round(s) };
  }
  screens.urgent = function () { return head('Urgent', 'Every open task marked Urgent.') + taskList(sel.urgent(), 'urgent', 'No urgent tasks.') + addTaskBtn({ list: 'anytime' }, 'Add task'); };
  screens.followup = function () { return head('Follow-up', 'Tasks waiting on someone else.') + taskList(sel.waiting(), 'followup', 'Nothing to follow up on.'); };

  /* ================= Inbox section lines ================= */
  function headingRow(h) {
    return '<div class="heading-row" data-sort-item="' + esc(h.id) + '"><button class="grip" data-drag aria-label="Drag section ' + esc(h.title) + '">' + ICON.grip + '</button><button class="heading-btn" data-act="editHeading" data-id="' + esc(h.id) + '"><span>' + esc(h.title) + '</span></button></div>';
  }
  screens.inbox = function () {
    var items = sel.inbox().map(function (t) { return { o: t.order, html: taskRow(t) }; })
      .concat(db.headings.map(function (h) { return { o: h.order, html: headingRow(h) }; })).sort(function (a, b) { return a.o - b.o; });
    return head('Inbox', 'New tasks land here. Add section lines to group them.') +
      (items.length ? '<div class="list" data-sort-list="inbox" data-sort-group="tasks">' + items.map(function (x) { return x.html; }).join('') + '</div>' : '<div class="empty">Inbox is empty. Tap + to capture a task.</div>') +
      '<div class="btn-row" style="margin-top:12px"><button class="btn ghost" data-act="newTask" data-ctx="{}">+ Task</button><button class="btn ghost" data-act="newHeading">+ Section line</button></div>';
  };
  function headingForm(h) {
    openSheet(h ? 'Edit section line' : 'New section line', '<form data-form="heading" data-id="' + esc(h ? h.id : '') + '" novalidate>' +
      '<label class="field"><span>Section name</span><input name="title" value="' + esc(h ? h.title : '') + '" required maxlength="80" autofocus placeholder="e.g. Calls, Errands"></label><p class="hint" id="headErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="actions"><button class="btn block" type="submit">Save</button>' + (h ? '<button type="button" class="btn danger block" data-act="deleteHeading" data-id="' + esc(h.id) + '">Delete line (tasks stay)</button>' : '') + '</div></form>');
  }
  submitters.heading = function (form) {
    var title = val(form, 'title'); if (!title) { $('#headErr').textContent = 'Name the section.'; return; }
    var h = form.dataset.id ? byId(db.headings, form.dataset.id) : null;
    if (h) h.title = title; else db.headings.push({ id: uid(), title: title, order: minOrder() - 1 });
    save(); closeSheet(); render(); toast(h ? 'Saved' : 'Section line added. Drag it into place.');
  };
  actions.newHeading = function () { headingForm(null); };
  actions.editHeading = function (el) { var h = byId(db.headings, el.dataset.id); if (h) headingForm(h); };
  actions.deleteHeading = function (el) { db.headings = db.headings.filter(function (x) { return x.id !== el.dataset.id; }); save(); closeSheet(); render(); toast('Section line deleted'); };

  /* ================= Areas: create, rename, delete ================= */
  var _areas = screens.areas;
  screens.areas = function () { return _areas() + '<button class="btn ghost block" style="margin-top:12px" data-act="newArea">+ New area</button>'; };
  var _area = screens.area;
  screens.area = function (id) {
    var html = _area(id);
    if (!byId(db.areas, id)) return html;
    return html + '<div class="btn-row" style="margin-top:18px"><button class="btn plain" data-act="editArea" data-id="' + esc(id) + '">Rename area</button><button class="btn danger" data-act="deleteArea" data-id="' + esc(id) + '">Delete area</button></div>';
  };
  function areaForm(a) {
    openSheet(a ? 'Rename area' : 'New area', '<form data-form="area" data-id="' + esc(a ? a.id : '') + '" novalidate><label class="field"><span>Area name</span><input name="name" value="' + esc(a ? a.name : '') + '" required maxlength="40" autofocus placeholder="e.g. Family, Health"></label><p class="hint" id="areaErr" role="alert" style="color:var(--bad)"></p><div class="actions"><button class="btn block" type="submit">Save</button></div></form>');
  }
  submitters.area = function (form) {
    var name = val(form, 'name'); if (!name) { $('#areaErr').textContent = 'Name the area.'; return; }
    var a = form.dataset.id ? byId(db.areas, form.dataset.id) : null;
    if (a) a.name = name; else { a = { id: 'area_' + uid(), name: name }; db.areas.push(a); }
    save(); closeSheet(); render(); toast('Area saved');
  };
  actions.newArea = function () { areaForm(null); };
  actions.editArea = function (el) { var a = byId(db.areas, el.dataset.id); if (a) areaForm(a); };
  actions.deleteArea = function (el) {
    var id = el.dataset.id;
    if (db.areas.length <= 1) { toast('Keep at least one area'); return; }
    if (db.projects.some(function (p) { return p.area === id; })) { toast('Move or delete this area’s projects first'); return; }
    if (!confirm('Delete this area? Its tasks and notes will have no area.')) return;
    db.areas = db.areas.filter(function (a) { return a.id !== id; });
    db.tasks.forEach(function (t) { if (t.area === id) t.area = ''; }); db.notes.forEach(function (n) { if (n.area === id) n.area = ''; });
    save(); toast('Area deleted'); back();
  };

  /* ================= Kanban: status, priority, area, project ================= */
  function kanbanCols() {
    var by = ui.kanbanBy;
    if (by === 'status') return STATUSES;
    if (by === 'priority') return PRIORITIES;
    if (by === 'area') return areasList().concat([['_none', 'No area']]);
    return db.projects.filter(function (p) { return p.status !== 'completed'; }).sort(byOrder).map(function (p) { return [p.id, p.name]; }).concat([['_none', 'No project']]);
  }
  function kanbanMatch(t, key) {
    var by = ui.kanbanBy;
    if (by === 'status') return key === 'done' ? (t.done && t.completedAt >= addDays(today(), -14)) : (!t.done && t.status === key);
    if (t.done) return false;
    if (by === 'priority') return t.priority === key;
    if (by === 'area') return (taskArea(t) || '_none') === key;
    return (t.project || '_none') === key;
  }
  function applyKanbanKey(t, key) {
    var by = ui.kanbanBy;
    if (by === 'status') setTaskStatus(t, key);
    else if (by === 'priority') t.priority = key;
    else if (by === 'area') { var a = key === '_none' ? '' : key; var p = t.project && project(t.project); if (p && p.area !== a) t.project = ''; t.area = a; }
    else if (key === '_none') { if (t.project) { t.area = taskArea(t); t.project = ''; } }
    else { var pr = project(key); if (pr) { t.project = key; t.area = pr.area; } }
  }
  screens.kanban = function () {
    var by = ui.kanbanBy;
    var html = head('Kanban', 'Drag cards by the handle. Hold at the edge to scroll.');
    html += '<div class="seg" role="group" aria-label="Group by">' + [['status', 'Status'], ['priority', 'Priority'], ['area', 'Area'], ['project', 'Project']].map(function (x) {
      return '<button data-act="kanbanBy" data-v="' + x[0] + '" aria-pressed="' + (by === x[0]) + '">' + x[1] + '</button>';
    }).join('') + '</div><div class="board" id="board">';
    kanbanCols().forEach(function (c) {
      var ts = db.tasks.filter(function (t) { return kanbanMatch(t, c[0]); }).sort(byOrder);
      html += '<section class="column" aria-label="' + esc(c[1]) + '"><h3>' + esc(c[1]) + '<span class="muted">' + ts.length + '</span></h3><div class="cards" data-sort-list="' + esc(c[0]) + '" data-sort-group="kanban">' +
        ts.map(function (t) { return '<div class="kcard" data-sort-item="' + esc(t.id) + '"><button class="grip" data-drag aria-label="Drag ' + esc(t.title) + '">' + ICON.grip + '</button><button class="task-body" data-act="editTask" data-id="' + esc(t.id) + '"><span class="task-title">' + esc(t.title) + '</span>' + taskMeta(t) + '</button></div>'; }).join('') + '</div></section>';
    });
    return html + '</div>';
  };

  /* ================= task meta: photos & delegation ================= */
  var _taskMeta = taskMeta;
  taskMeta = function (t, opts) {
    var h = _taskMeta(t, opts), extra = '';
    if (t.delegatedTo) extra += '<span class="chip accent">→ ' + esc(t.delegatedTo) + '</span>';
    if (t.photos && t.photos.length) extra += '<span>📷 ' + t.photos.length + '</span>';
    return extra ? h.replace(/<\/span>$/, extra + '</span>') : h;
  };

  /* ================= photos (IndexedDB) ================= */
  var PhotoDB = {
    open: function () {
      if (this.p) return this.p;
      this.p = new Promise(function (res, rej) {
        var r = indexedDB.open('focus-photos', 1);
        r.onupgradeneeded = function () { r.result.createObjectStore('photos'); };
        r.onsuccess = function () { res(r.result); }; r.onerror = function () { rej(r.error); };
      });
      return this.p;
    },
    tx: function (mode, fn) {
      return this.open().then(function (d) {
        return new Promise(function (res, rej) {
          var tx = d.transaction('photos', mode); var req = fn(tx.objectStore('photos'));
          tx.oncomplete = function () { res(req && req.result); }; tx.onerror = function () { rej(tx.error); };
        });
      });
    },
    /* Bytes, not Blob: Safari can't keep Blobs in IndexedDB in private mode. */
    put: function (id, blob) {
      var self = this;
      var bytes = blob.arrayBuffer ? blob.arrayBuffer() : new Promise(function (res, rej) { var fr = new FileReader(); fr.onload = function () { res(fr.result); }; fr.onerror = function () { rej(fr.error); }; fr.readAsArrayBuffer(blob); });
      return bytes.then(function (buf) { return self.tx('readwrite', function (s) { return s.put({ type: blob.type || 'image/jpeg', bytes: buf }, id); }); });
    },
    get: function (id) {
      return this.tx('readonly', function (s) { return s.get(id); }).then(function (v) {
        if (!v) return null; if (v instanceof Blob) return v; return new Blob([v.bytes], { type: v.type });
      });
    },
    del: function (id) { return this.tx('readwrite', function (s) { return s.delete(id); }); },
    keys: function () { return this.tx('readonly', function (s) { return s.getAllKeys(); }); }
  };
  function resizeImage(file) {
    return new Promise(function (res, rej) {
      var img = new Image(), url = URL.createObjectURL(file);
      img.onload = function () {
        var max = 1600, w = img.naturalWidth, h = img.naturalHeight, k = Math.min(1, max / Math.max(w, h));
        var c = document.createElement('canvas'); c.width = Math.round(w * k); c.height = Math.round(h * k);
        c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
        c.toBlob(function (b) { if (b) res(b); else rej(new Error('Could not process photo')); }, 'image/jpeg', 0.82);
      };
      img.onerror = function () { URL.revokeObjectURL(url); rej(new Error('Not an image')); };
      img.src = url;
    });
  }
  function appendThumb(container, id) {
    container.insertAdjacentHTML('beforeend', '<div class="thumb" data-photo="' + esc(id) + '"><button type="button" class="thumb-img" data-act="viewPhoto" data-id="' + esc(id) + '" aria-label="View photo"><img alt=""></button><button type="button" class="thumb-x" data-act="removePhoto" aria-label="Remove photo">✕</button></div>');
    var img = container.lastElementChild.querySelector('img');
    PhotoDB.get(id).then(function (b) { if (b) img.src = URL.createObjectURL(b); }).catch(function () { /* ignore */ });
  }
  actions.removePhoto = function (el) { var t = el.closest('[data-photo]'); if (t) t.remove(); };
  actions.viewPhoto = function (el) {
    PhotoDB.get(el.dataset.id).then(function (b) {
      if (!b) return;
      var v = document.createElement('div'); v.className = 'viewer'; v.setAttribute('data-act', 'closeViewer');
      v.innerHTML = '<img alt="Task photo"><span class="viewer-x">Close</span>'; v.querySelector('img').src = URL.createObjectURL(b);
      document.body.appendChild(v);
    });
  };
  actions.closeViewer = function (el) { el.remove(); };
  document.addEventListener('change', function (e) {
    var input = e.target;
    if (!input.matches || !input.matches('[data-photo-input]')) return;
    var box = $('#thumbs'); var files = Array.prototype.slice.call(input.files || []);
    files.reduce(function (p, f) {
      return p.then(function () { return resizeImage(f); }).then(function (blob) { var id = 'ph_' + uid(); return PhotoDB.put(id, blob).then(function () { if (box) appendThumb(box, id); }); });
    }, Promise.resolve()).catch(function (err) { toast('Photo not added: ' + err.message); });
    input.value = '';
  });
  function photoGC() {
    var used = {}; db.tasks.forEach(function (t) { (t.photos || []).forEach(function (p) { used[p] = 1; }); });
    PhotoDB.keys().then(function (keys) { keys.forEach(function (k) { if (!used[k]) PhotoDB.del(k); }); }).catch(function () { /* ignore */ });
  }

  /* ================= task form additions ================= */
  function micBtn(sel) { return '<button type="button" class="mic-btn" data-act="dictate" data-target="' + esc(sel) + '" aria-label="Dictate">' + ICON.mic + '</button>'; }
  var _taskForm = taskForm;
  taskForm = function (t, ctx) {
    ctx = ctx || {};
    _taskForm(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form) return;
    var cur = t || { photos: [], delegatedTo: ctx.delegatedTo || '' };
    ['title', 'notes'].forEach(function (n) {
      var el = form.elements[n]; el.id = 'tf_' + n; el.closest('.field').classList.add('has-mic');
      el.insertAdjacentHTML('afterend', micBtn('#tf_' + n));
    });
    var names = db.settings.assistants.slice(); if (cur.delegatedTo && names.indexOf(cur.delegatedTo) < 0) names.push(cur.delegatedTo);
    form.querySelector('.actions').insertAdjacentHTML('beforebegin',
      '<label class="field"><span>Delegated to</span><select name="delegatedTo"><option value="">Not delegated</option>' + options(names, cur.delegatedTo) + '</select></label>' +
      '<div class="field"><span>Photos</span><div class="thumbs" id="thumbs"></div><label class="tiny-btn file-btn">' + ICON.camera + ' Add photo<input type="file" accept="image/*" multiple data-photo-input class="sr-only"></label></div>');
    (cur.photos || []).forEach(function (id) { appendThumb($('#thumbs'), id); });
  };
  var _submitTask = submitters.task;
  submitters.task = function (form) {
    var pre = form.dataset.id || uid(); if (!form.dataset.id) form.dataset.preId = pre;
    var photos = $all('[data-photo]', form).map(function (x) { return x.dataset.photo; });
    var deleg = val(form, 'delegatedTo');
    var before = task(pre); var old = before ? (before.photos || []).slice() : [];
    _submitTask(form);
    var t = task(pre); if (!t) return;
    t.photos = photos; t.delegatedTo = deleg;
    old.forEach(function (p) { if (photos.indexOf(p) < 0) PhotoDB.del(p).catch(function () { /* ignore */ }); });
    save(); render();
  };

  /* ================= voice input ================= */
  var rec = null;
  actions.dictate = function (el) {
    var SR = window.SpeechRecognition || window.webkitSpeechRecognition;
    var field = el.dataset.target ? $(el.dataset.target) : null;
    if (!SR) { toast('Voice input isn’t available here. Tap the mic on the iPhone keyboard instead.'); if (field) field.focus(); return; }
    if (rec) { rec.stop(); return; }
    if (!field) return;
    rec = new SR(); rec.lang = db.settings.voiceLang || 'ru-RU'; rec.interimResults = true; rec.continuous = true;
    var base = field.value ? field.value.replace(/\s*$/, field.tagName === 'TEXTAREA' ? '\n' : ' ') : '', fin = '';
    rec.onresult = function (e) {
      var interim = '';
      for (var i = e.resultIndex; i < e.results.length; i++) { if (e.results[i].isFinal) fin += e.results[i][0].transcript; else interim += e.results[i][0].transcript; }
      field.value = base + fin + interim; field.dispatchEvent(new Event('input', { bubbles: true }));
    };
    rec.onerror = function (e) { toast(e.error === 'not-allowed' ? 'Allow microphone access to dictate' : 'Voice input stopped (' + e.error + ')'); };
    rec.onend = function () { el.classList.remove('listening'); rec = null; };
    el.classList.add('listening');
    try { rec.start(); toast('Listening… tap the mic again to stop'); } catch (err) { rec = null; el.classList.remove('listening'); toast('Could not start voice input'); }
  };
  function voiceSheet() {
    openSheet('Voice capture', '<form data-form="voice" novalidate><p class="hint">Speak several tasks: each sentence or line becomes an Inbox task. Or save everything as one note.</p>' +
      '<div class="field has-mic"><textarea id="voiceText" name="text" rows="6" placeholder="Tap the mic and speak…"></textarea>' + micBtn('#voiceText') + '</div>' +
      '<div class="actions"><button class="btn block" type="submit">Save as Inbox tasks</button><button type="button" class="btn ghost block" data-act="voiceNote">Save as a note</button></div></form>');
  }
  function splitTasks(text) { return text.split(/\n+|[.!?;]\s+|\s+(?:затем|потом|then|and then)\s+/i).map(function (s) { return s.replace(/[.!?;]+$/, '').trim(); }).filter(Boolean); }
  submitters.voice = function (form) {
    var items = splitTasks(form.elements.text.value);
    if (!items.length) { toast('Nothing to save yet'); return; }
    var o = minOrder();
    items.forEach(function (title, i) {
      db.tasks.push({ id: uid(), title: title.slice(0, 300), notes: '', list: 'inbox', date: '', time: '', priority: 'medium', status: 'todo', done: false, completedAt: '', area: '', project: '', repeat: '', subtasks: [], photos: [], delegatedTo: '', order: o - items.length + i, createdAt: Date.now() });
    });
    save(); closeSheet(); render(); toast(items.length + ' task' + (items.length > 1 ? 's' : '') + ' added to Inbox', 'View', function () { go('inbox'); });
  };
  actions.voiceNote = function (el) {
    var text = el.closest('form').elements.text.value.trim(); if (!text) { toast('Nothing to save yet'); return; }
    var n = { id: uid(), title: text.split('\n')[0].slice(0, 60), body: text, area: '', project: '', pinned: false, updatedAt: Date.now() };
    db.notes.push(n); save(); closeSheet(); go('note', n.id); toast('Note saved');
  };
  var _noteScreen = screens.note;
  screens.note = function (id) {
    return _noteScreen(id).replace('<button class="tiny-btn" data-act="pinNote"', '<button class="tiny-btn mic-inline" data-act="dictate" data-target=".body-in">' + ICON.mic + ' Dictate</button><button class="tiny-btn" data-act="pinNote"');
  };

  /* ================= + chooser and More ================= */
  chooser = function () {
    var items = [['task', 'Task', ICON.task], ['voice', 'Voice', ICON.mic], ['note', 'Note', ICON.note], ['safe', 'Safe', ICON.lock], ['income', 'Income', ICON.income], ['expense', 'Expense', ICON.expense], ['bookmark', 'Bookmark', ICON.bookmarks]];
    openSheet('Add new', '<div class="chooser">' + items.map(function (x, i) {
      return '<button type="button" class="choice' + (i === 0 || i === items.length - 1 ? ' wide' : '') + '" data-act="choose" data-kind="' + x[0] + '">' + x[2] + x[1] + '</button>';
    }).join('') + '</div>');
  };
  var _choose = actions.choose;
  actions.choose = function (el) {
    var k = el.dataset.kind;
    if (k === 'voice') { closeSheet(true); voiceSheet(); return; }
    if (k === 'bookmark') { closeSheet(true); bookmarkForm(null); return; }
    if (k === 'safe') { closeSheet(true); safeAdd(); return; }
    _choose(el);
  };
  function safeAdd() {
    if (Vault.unlocked()) safeForm(null);
    else { ui.safePendingAdd = Vault.exists(); go('safe'); toast(Vault.exists() ? 'Unlock Safe to add a record' : 'Create a PIN first'); }
  }
  actions.homeSafeAdd = safeAdd;
  actions.openMore = function () {
    closeMenu();
    openSheet('More', '<div class="chooser">' + [['projects', 'Projects', ICON.projects], ['notes', 'Notes', ICON.note], ['safe', 'Safe', ICON.lock], ['finance', 'Money', ICON.finance]].map(function (x) {
      return '<button type="button" class="choice" data-go="' + x[0] + '">' + x[2] + x[1] + '</button>';
    }).join('') + '</div>');
  };

  /* ================= Bookmarks ================= */
  function normUrl(u) { u = (u || '').trim(); if (u && !/^[a-z][a-z0-9+.-]*:/i.test(u)) u = 'https://' + u; return u; }
  function host(u) { try { return new URL(u).hostname.replace(/^www\./, ''); } catch (e) { return u; } }
  screens.bookmarks = function () {
    var q = ui.bmQuery.trim().toLowerCase(), tag = ui.bmTag;
    var tags = []; db.bookmarks.forEach(function (b) { if (b.tag && tags.indexOf(b.tag) < 0) tags.push(b.tag); }); tags.sort();
    var bs = db.bookmarks.filter(function (b) { return (!q || (b.title + ' ' + b.url + ' ' + b.tag + ' ' + b.note).toLowerCase().indexOf(q) >= 0) && (!tag || b.tag === tag); });
    var html = head('Bookmarks', db.bookmarks.length + ' saved links', '<button class="btn ghost" data-act="newBookmark">+ Add</button>');
    html += '<input class="input search" type="search" placeholder="Search bookmarks" data-input="bmQuery" value="' + esc(ui.bmQuery) + '" aria-label="Search bookmarks">';
    if (tags.length) html += '<div class="chips">' + [''].concat(tags).map(function (t) { return '<button class="chip-btn" data-act="bmTag" data-v="' + esc(t) + '" aria-pressed="' + (tag === t) + '">' + esc(t || 'All') + '</button>'; }).join('') + '</div>';
    if (!bs.length) return html + '<div class="empty">' + (db.bookmarks.length ? 'No bookmarks match.' : 'Save links you open often. Tap + Add.') + '</div>';
    var groups = {}; bs.forEach(function (b) { var g = b.tag || 'Untagged'; (groups[g] = groups[g] || []).push(b); });
    Object.keys(groups).sort().forEach(function (g) {
      html += section(g, groups[g].length) + '<div class="list">' + groups[g].map(function (b) {
        return '<div class="bm"><a href="' + esc(b.url) + '" target="_blank" rel="noopener noreferrer"><strong>' + esc(b.title || host(b.url)) + '</strong><span class="muted small">' + esc(host(b.url)) + (b.note ? ' · ' + esc(b.note) : '') + '</span></a><button class="tiny-btn" data-act="editBookmark" data-id="' + esc(b.id) + '">Edit</button></div>';
      }).join('') + '</div>';
    });
    return html;
  };
  function bookmarkForm(b) {
    var tags = []; db.bookmarks.forEach(function (x) { if (x.tag && tags.indexOf(x.tag) < 0) tags.push(x.tag); });
    openSheet(b ? 'Edit bookmark' : 'New bookmark', '<form data-form="bookmark" data-id="' + esc(b ? b.id : '') + '" novalidate>' +
      '<label class="field"><span>Link</span><input name="url" value="' + esc(b ? b.url : '') + '" inputmode="url" autocapitalize="off" autocorrect="off" required placeholder="example.com" autofocus></label><p class="hint" id="bmErr" role="alert" style="color:var(--bad)"></p>' +
      '<label class="field"><span>Title</span><input name="title" value="' + esc(b ? b.title : '') + '" placeholder="Optional"></label>' +
      '<label class="field"><span>Tag</span><input name="tag" list="bmTags" value="' + esc(b ? b.tag : '') + '" placeholder="e.g. Work"></label><datalist id="bmTags">' + tags.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>' +
      '<label class="field"><span>Note</span><input name="note" value="' + esc(b ? b.note : '') + '"></label>' +
      '<div class="actions"><button class="btn block" type="submit">Save bookmark</button>' + (b ? '<button type="button" class="btn danger block" data-act="deleteBookmark" data-id="' + esc(b.id) + '">Delete bookmark</button>' : '') + '</div></form>');
  }
  submitters.bookmark = function (form) {
    var url = normUrl(val(form, 'url'));
    if (!url || !/^https?:\/\/[^\s.]+\.[^\s]+/i.test(url)) { $('#bmErr').textContent = 'Enter a web address.'; return; }
    var b = form.dataset.id ? byId(db.bookmarks, form.dataset.id) : { id: uid(), createdAt: Date.now() };
    b.url = url; b.title = val(form, 'title') || host(url); b.tag = val(form, 'tag'); b.note = val(form, 'note');
    if (!form.dataset.id) db.bookmarks.push(b);
    save(); closeSheet(); if (ui.route.name !== 'bookmarks') go('bookmarks'); else render(); toast('Bookmark saved');
  };
  actions.newBookmark = function () { bookmarkForm(null); };
  actions.editBookmark = function (el) { var b = byId(db.bookmarks, el.dataset.id); if (b) bookmarkForm(b); };
  actions.deleteBookmark = function (el) { if (!confirm('Delete this bookmark?')) return; db.bookmarks = db.bookmarks.filter(function (x) { return x.id !== el.dataset.id; }); save(); closeSheet(); render(); toast('Bookmark deleted'); };
  actions.bmTag = function (el) { ui.bmTag = el.dataset.v; render(); };

  /* ================= Delegated ================= */
  screens.delegated = function () {
    var names = db.settings.assistants.slice();
    db.tasks.forEach(function (t) { if (t.delegatedTo && names.indexOf(t.delegatedTo) < 0) names.push(t.delegatedTo); });
    var html = head('Delegated', 'Tasks handed to assistants.');
    html += '<div class="notice" style="margin-bottom:6px">Assistants will edit and complete these tasks; only you can delete them. Sharing with an assistant’s own phone needs a sync server, which is the next build step. For now this list lives on your device.</div>';
    names.forEach(function (n) {
      var open = db.tasks.filter(function (t) { return t.delegatedTo === n && !t.done; }).sort(byOrder);
      var done = db.tasks.filter(function (t) { return t.delegatedTo === n && t.done; }).length;
      html += section(n, open.length, done ? '<span class="muted small">' + done + ' done</span>' : '') + taskList(open, 'deleg-' + n, 'Nothing delegated to ' + n + '.');
      html += addTaskBtn({ delegatedTo: n, list: 'anytime' }, 'Delegate a task to ' + n);
    });
    return html + '<button class="link-btn" style="margin-top:10px" data-go="settings">Manage assistants in Settings</button>';
  };

  /* ================= Money: overview + My balance ================= */
  var _finance = screens.finance;
  var ACC_CATS = [['cash', 'Cash'], ['bank', 'Banks'], ['crypto', 'Crypto'], ['mydebt', 'My debts'], ['theirdebt', 'Debts to me'], ['asset', 'Assets']];
  var MONEY_CURS = ['USD', 'RUB', 'IDR'];
  screens.finance = function () {
    var tab = ui.moneyTab, cur = db.settings.currency;
    var html = head('Money', tab === 'balance' ? 'Monthly balances and net worth' : 'Income and expenses, planned vs actual');
    html += '<div class="seg" role="group" aria-label="Money section"><button data-act="moneyTab" data-v="overview" aria-pressed="' + (tab !== 'balance') + '">Income & Expenses</button><button data-act="moneyTab" data-v="balance" aria-pressed="' + (tab === 'balance') + '">My balance</button></div>';
    if (tab === 'balance') return html + balanceView();
    var es = earnedSpent();
    html += '<div class="grid2" style="margin-bottom:6px"><div class="tile static"><div class="l">Earned this month</div><div class="n pos money" id="earned">' + esc(fmtMoney(es.earned, cur)) + '</div></div><div class="tile static"><div class="l">Spent this month</div><div class="n money" id="spent">' + esc(fmtMoney(es.spent, cur)) + '</div></div></div>';
    html += '<p class="muted small" style="margin:0 0 14px">Actual records, converted to ' + esc(cur) + ' at current rates.</p>';
    return html + _finance();
  };
  actions.moneyTab = function (el) { ui.moneyTab = el.dataset.v; render(); };
  actions.balCur = function (el) { ui.balCur = el.dataset.v; render(); };
  function latestBalances(onDate) {
    var out = {};
    db.balances.forEach(function (b) { if (onDate && b.date > onDate) return; var c = out[b.account]; if (!c || b.date > c.date) out[b.account] = b; });
    return out;
  }
  function balanceTotals(onDate, cur) {
    var lb = latestBalances(onDate), s = { cash: 0, bank: 0, crypto: 0, mydebt: 0, theirdebt: 0, asset: 0 };
    db.accounts.forEach(function (a) { var b = lb[a.id]; if (b) s[a.category] += convert(b.amount, a.currency, cur); });
    s.liquid = s.cash + s.bank + s.crypto + s.mydebt + s.theirdebt; s.net = s.liquid + s.asset;
    return s;
  }
  function balanceDates() { var d = []; db.balances.forEach(function (b) { if (d.indexOf(b.date) < 0) d.push(b.date); }); return d.sort(); }
  function netChart(cur) {
    var dates = balanceDates(); if (!dates.length) return '';
    var pts = dates.map(function (d) { return balanceTotals(d, cur).net; });
    var W = 340, H = 150, L = 8, R = 8, T = 18, B = 26;
    var mn = Math.min.apply(null, pts), mx = Math.max.apply(null, pts); if (mn === mx) { mn -= 1; mx += 1; }
    var x = function (i) { return dates.length === 1 ? W / 2 : L + i * (W - L - R) / (dates.length - 1); };
    var y = function (v) { return T + (mx - v) * (H - T - B) / (mx - mn); };
    var poly = pts.map(function (v, i) { return x(i).toFixed(1) + ',' + y(v).toFixed(1); }).join(' ');
    var lbl = function (d) { var p = parseYmd(d); return MONTHS[p.getMonth()].slice(0, 3) + ' ' + String(p.getFullYear()).slice(2); };
    return '<div class="card pad chart"><div class="row between"><strong>My net worth</strong><span class="muted small">' + esc(cur) + '</span></div>' +
      '<svg viewBox="0 0 ' + W + ' ' + H + '" role="img" aria-label="Net worth over time" id="netChart"><polyline fill="none" stroke="var(--accent)" stroke-width="2.5" stroke-linejoin="round" points="' + poly + '"/>' +
      pts.map(function (v, i) { return '<circle cx="' + x(i).toFixed(1) + '" cy="' + y(v).toFixed(1) + '" r="3.5" fill="var(--accent)"><title>' + esc(dates[i] + ': ' + fmtMoney(Math.round(v), cur)) + '</title></circle>'; }).join('') +
      '<text x="' + L + '" y="' + (H - 6) + '" font-size="11" fill="var(--muted)">' + esc(lbl(dates[0])) + '</text><text x="' + (W - R) + '" y="' + (H - 6) + '" font-size="11" fill="var(--muted)" text-anchor="end">' + esc(lbl(dates[dates.length - 1])) + '</text>' +
      '<text x="' + (W - R) + '" y="12" font-size="11" fill="var(--muted)" text-anchor="end">' + esc(fmtMoney(Math.round(pts[pts.length - 1]), cur)) + '</text></svg></div>';
  }
  function balanceView() {
    var cur = MONEY_CURS.indexOf(ui.balCur) >= 0 ? ui.balCur : (MONEY_CURS.indexOf(db.settings.currency) >= 0 ? db.settings.currency : 'USD');
    var html = '<div class="seg" role="group" aria-label="Show amounts in">' + MONEY_CURS.map(function (c) { return '<button data-act="balCur" data-v="' + c + '" aria-pressed="' + (c === cur) + '">' + c + '</button>'; }).join('') + '</div>';
    html += '<div class="btn-row" style="margin-bottom:14px"><button class="btn" data-act="recordBalances">Record balances</button><button class="btn plain" data-act="newAccount">+ Account</button></div>';
    if (!db.accounts.length) return html + '<div class="empty">Add your accounts (cash, banks, crypto, debts, assets), then record their balances once a month.</div>';
    var s = balanceTotals('', cur);
    var row = function (k, l, v, cls) { return '<div class="sum-row' + (cls ? ' ' + cls : '') + '"><span>' + l + '</span><span class="money" data-sum="' + k + '">' + esc(fmtMoney(Math.round(v), cur)) + '</span></div>'; };
    html += '<div class="card pad" id="balSummary">' + row('cash', 'Cash', s.cash) + row('bank', 'Banks', s.bank) + row('crypto', 'Crypto', s.crypto) + row('mydebt', 'My debts', s.mydebt) + row('theirdebt', 'Debts to me', s.theirdebt) +
      row('liquid', 'Total liquid', s.liquid, 'total') + row('asset', 'Assets value', s.asset) + row('net', 'Net worth', s.net, 'total big') + '</div>';
    html += netChart(cur);
    var lb = latestBalances('');
    html += section('Accounts', db.accounts.length) + '<div class="table-wrap"><table class="bal"><thead><tr><th>Record date</th><th>Account</th><th class="num">Amount, ' + esc(cur) + '</th></tr></thead><tbody>';
    ACC_CATS.forEach(function (c) {
      var accs = db.accounts.filter(function (a) { return a.category === c[0]; }); if (!accs.length) return;
      html += '<tr class="grp"><td colspan="3">' + esc(c[1]) + '</td></tr>';
      accs.forEach(function (a) {
        var b = lb[a.id];
        html += '<tr><td>' + (b ? esc(fmtDate(b.date, { full: true })) : '—') + '</td><td><button class="cell-btn" data-act="editAccount" data-id="' + esc(a.id) + '">' + esc(a.name) + '</button></td><td class="num money' + (b && b.amount < 0 ? ' neg' : '') + '">' + (b ? esc(fmtMoney(Math.round(convert(b.amount, a.currency, cur)), cur)) + (a.currency !== cur ? '<span class="orig">' + esc(fmtMoney(b.amount, a.currency)) + '</span>' : '') : '—') + '</td></tr>';
      });
    });
    html += '</tbody></table></div>';
    var dates = balanceDates().reverse();
    html += section('History', dates.length) + '<div class="list">' + dates.map(function (d) {
      return '<button class="rec" data-act="recordBalances" data-date="' + d + '"><span><strong>' + esc(fmtDate(d, { full: true })) + '</strong><span class="muted small" style="display:block">Tap to edit balances</span></span><span class="amt money">' + esc(fmtMoney(Math.round(balanceTotals(d, cur).net), cur)) + '</span></button>';
    }).join('') + '</div>';
    var m = readCache('focus.market');
    html += '<p class="muted small" style="margin-top:12px">Converted at ' + (db.settings.autoRates && m ? 'live rates (' + ago(m.t) + ')' : 'your rates in Settings') + ': 1 USD = ' + getRates().RUB.toFixed(2) + ' RUB = ' + Math.round(getRates().IDR) + ' IDR.</p>';
    return html;
  }
  function accountForm(a) {
    openSheet(a ? 'Edit account' : 'New account', '<form data-form="account" data-id="' + esc(a ? a.id : '') + '" novalidate>' +
      '<label class="field"><span>Account name</span><input name="name" value="' + esc(a ? a.name : '') + '" required autofocus placeholder="e.g. Tinkoff RUB, Cash at home"></label><p class="hint" id="accErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="fields2"><label class="field"><span>Type</span><select name="category">' + options(ACC_CATS, a ? a.category : 'bank') + '</select></label>' +
      '<label class="field"><span>Currency</span><select name="currency">' + options(CURRENCIES, a ? a.currency : 'USD') + '</select></label></div>' +
      '<p class="hint">Credit cards and loans: choose My debts and record a negative amount.</p>' +
      '<div class="actions"><button class="btn block" type="submit">Save account</button>' + (a ? '<button type="button" class="btn danger block" data-act="deleteAccount" data-id="' + esc(a.id) + '">Delete account and its history</button>' : '') + '</div></form>');
  }
  submitters.account = function (form) {
    var name = val(form, 'name'); if (!name) { $('#accErr').textContent = 'Name the account.'; return; }
    var a = form.dataset.id ? byId(db.accounts, form.dataset.id) : { id: 'acc_' + uid() };
    a.name = name; a.category = val(form, 'category'); a.currency = val(form, 'currency');
    if (!form.dataset.id) db.accounts.push(a);
    save(); closeSheet(); ui.moneyTab = 'balance'; render(); toast('Account saved');
  };
  actions.newAccount = function () { accountForm(null); };
  actions.editAccount = function (el) { var a = byId(db.accounts, el.dataset.id); if (a) accountForm(a); };
  actions.deleteAccount = function (el) {
    if (!confirm('Delete this account and all its recorded balances?')) return;
    db.accounts = db.accounts.filter(function (a) { return a.id !== el.dataset.id; }); db.balances = db.balances.filter(function (b) { return b.account !== el.dataset.id; });
    save(); closeSheet(); render(); toast('Account deleted');
  };
  actions.recordBalances = function (el) {
    if (!db.accounts.length) { toast('Add an account first'); accountForm(null); return; }
    var date = (el && el.dataset.date) || today(), lb = latestBalances(date);
    var rows = ACC_CATS.map(function (c) {
      return db.accounts.filter(function (a) { return a.category === c[0]; }).map(function (a) {
        var b = lb[a.id];
        return '<label class="field"><span>' + esc(a.name) + ' · ' + esc(c[1]) + ' · ' + esc(a.currency) + '</span><input type="number" step="any" name="acc_' + esc(a.id) + '" value="' + (b ? esc(b.amount) : '') + '" placeholder="0"></label>';
      }).join('');
    }).join('');
    openSheet('Record balances', '<form data-form="balances" novalidate><label class="field"><span>Record date</span><input type="date" name="date" value="' + esc(date) + '" required></label>' +
      '<p class="hint">Prefilled with the latest amounts. Use a minus sign for credit cards and debts you owe.</p>' + rows +
      '<div class="actions"><button class="btn block" type="submit">Save balances</button></div></form>');
  };
  submitters.balances = function (form) {
    var date = val(form, 'date'); if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { toast('Choose a date'); return; }
    db.accounts.forEach(function (a) {
      var raw = String((form.elements['acc_' + a.id] || {}).value || '').replace(',', '.').replace(/\s/g, '');
      db.balances = db.balances.filter(function (b) { return !(b.account === a.id && b.date === date); });
      if (raw !== '' && !isNaN(parseFloat(raw))) db.balances.push({ id: uid(), account: a.id, date: date, amount: Math.round(parseFloat(raw) * 100) / 100 });
    });
    save(); closeSheet(); ui.moneyTab = 'balance'; render(); toast('Balances saved for ' + fmtDate(date, { full: true }));
  };

