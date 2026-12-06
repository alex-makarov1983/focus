  /* ================= utilities ================= */
  function $(sel, root) { return (root || document).querySelector(sel); }
  function $all(sel, root) { return Array.prototype.slice.call((root || document).querySelectorAll(sel)); }
  function esc(v) {
    return String(v == null ? '' : v).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function pad(n) { return (n < 10 ? '0' : '') + n; }
  function ymd(d) { return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate()); }
  function parseYmd(s) { var p = String(s).split('-'); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function today() { return ymd(new Date()); }
  function addDays(s, n) { var d = parseYmd(s); d.setDate(d.getDate() + n); return ymd(d); }
  function addMonths(s, n) {
    var d = parseYmd(s); var day = d.getDate();
    d.setDate(1); d.setMonth(d.getMonth() + n);
    var last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
    d.setDate(Math.min(day, last)); return ymd(d);
  }
  function uid() { return Date.now().toString(36) + Math.random().toString(36).slice(2, 8); }
  var MONTHS = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'];
  var DOW = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday'];
  function fmtDate(s, opts) {
    if (!s) return '';
    var t = today();
    if (!(opts && opts.full)) {
      if (s === t) return 'Today';
      if (s === addDays(t, 1)) return 'Tomorrow';
      if (s === addDays(t, -1)) return 'Yesterday';
    }
    var d = parseYmd(s);
    var str = MONTHS[d.getMonth()].slice(0, 3) + ' ' + d.getDate();
    if (d.getFullYear() !== new Date().getFullYear()) str += ', ' + d.getFullYear();
    if (opts && opts.dow) str = DOW[d.getDay()].slice(0, 3) + ', ' + str;
    return str;
  }
  function fmtMoney(n, cur) {
    var v = Number(n) || 0;
    var digits = (cur === 'IDR' || cur === 'RUB') ? 0 : (Math.round(v) === v ? 0 : 2);
    var s;
    try { s = v.toLocaleString('en-US', { minimumFractionDigits: digits, maximumFractionDigits: digits }); }
    catch (e) { s = String(v); }
    var sym = { USD: '$', EUR: '€', RUB: '₽', IDR: 'Rp ' }[cur];
    if (cur === 'RUB') return s + ' ₽';
    return (v < 0 ? '−' : '') + (sym || (cur + ' ')) + s.replace('-', '');
  }
  function startOfWeek(s) { var d = parseYmd(s); var wd = (d.getDay() + 6) % 7; d.setDate(d.getDate() - wd); return ymd(d); }
  function debounce(fn, ms) { var t; return function () { var a = arguments, c = this; clearTimeout(t); t = setTimeout(function () { fn.apply(c, a); }, ms); }; }

  var ICON = {
    grip: '<svg viewBox="0 0 16 16" fill="currentColor" aria-hidden="true"><circle cx="5.5" cy="3.5" r="1.4"/><circle cx="10.5" cy="3.5" r="1.4"/><circle cx="5.5" cy="8" r="1.4"/><circle cx="10.5" cy="8" r="1.4"/><circle cx="5.5" cy="12.5" r="1.4"/><circle cx="10.5" cy="12.5" r="1.4"/></svg>',
    tick: '<svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 8.5l3 3 6-7"/></svg>',
    close: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg>',
    task: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="16" height="16" rx="4"/><path d="M8.5 12.2l2.4 2.4 4.6-5"/></svg>',
    note: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 3.5h8.5L19 8v12a.5.5 0 0 1-.5.5h-12A.5.5 0 0 1 6 20z"/><path d="M14 3.5V8h5M9 12.5h6M9 16h4"/></svg>',
    lock: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><rect x="5" y="10.5" width="14" height="10" rx="2.5"/><path d="M8 10.5V8a4 4 0 0 1 8 0v2.5"/></svg>',
    income: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 19V5M6 11l6-6 6 6"/></svg>',
    expense: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M12 5v14M6 13l6 6 6-6"/></svg>',
    person: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="8.5" r="3.8"/><path d="M4.5 20c1.3-3.6 4.2-5.3 7.5-5.3s6.2 1.7 7.5 5.3"/></svg>',
    briefcase: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="7.5" width="17" height="12" rx="2.5"/><path d="M9 7.5V6a1.5 1.5 0 0 1 1.5-1.5h3A1.5 1.5 0 0 1 15 6v1.5M3.5 12.5h17"/></svg>',
    home: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M4 11l8-6.5L20 11v8.5a1 1 0 0 1-1 1h-4.5V15h-5v5.5H5a1 1 0 0 1-1-1z"/></svg>',
    inbox: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M4 13.5l2.5-8h11l2.5 8v5a1.5 1.5 0 0 1-1.5 1.5h-13A1.5 1.5 0 0 1 4 18.5z"/><path d="M4 13.5h4.5l1 2.5h5l1-2.5H20"/></svg>',
    today: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="4"/><path d="M12 2.5v2.5M12 19v2.5M2.5 12H5M19 12h2.5M5.3 5.3l1.8 1.8M16.9 16.9l1.8 1.8M5.3 18.7l1.8-1.8M16.9 7.1l1.8-1.8"/></svg>',
    upcoming: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4M8 14h3"/></svg>',
    anytime: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M5 5h14v4H5zM5 11h14v4H5zM5 17h9"/></svg>',
    someday: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="6" width="17" height="4" rx="1"/><path d="M5 10v8.5a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1V10M10 13.5h4"/></svg>',
    logbook: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 4h12v16.5l-6-3.5-6 3.5z"/><path d="M9.5 10l2 2 3.5-4"/></svg>',
    calendar: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="5" width="17" height="15.5" rx="3"/><path d="M3.5 10h17M8 3v4M16 3v4"/></svg>',
    kanban: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="3.5" y="4.5" width="5" height="15" rx="1.5"/><rect x="9.5" y="4.5" width="5" height="10" rx="1.5"/><rect x="15.5" y="4.5" width="5" height="12.5" rx="1.5"/></svg>',
    areas: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><rect x="4" y="4" width="7" height="7" rx="2"/><rect x="13" y="4" width="7" height="7" rx="2"/><rect x="4" y="13" width="7" height="7" rx="2"/><rect x="13" y="13" width="7" height="7" rx="2"/></svg>',
    projects: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 7.5a2 2 0 0 1 2-2h4l2 2.5h7a2 2 0 0 1 2 2v8a2 2 0 0 1-2 2h-13a2 2 0 0 1-2-2z"/></svg>',
    finance: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 19.5h16M6.5 16V11M11 16V7M15.5 16v-6M20 16V5"/></svg>',
    purchases: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 5h2l2.2 10.2a1 1 0 0 0 1 .8h8.6a1 1 0 0 0 1-.8L20.5 8H7"/><circle cx="10" cy="19.5" r="1.3"/><circle cx="17" cy="19.5" r="1.3"/></svg>'
  };

  /* ================= constants ================= */
  var PRIORITIES = [['urgent', 'Urgent'], ['high', 'High'], ['medium', 'Medium'], ['low', 'Low']];
  var PRIORITY_RANK = { urgent: 0, high: 1, medium: 2, low: 3 };
  var STATUSES = [['todo', 'To Do'], ['doing', 'In Progress'], ['waiting', 'Waiting'], ['done', 'Done']];
  var LISTS = [['inbox', 'Inbox'], ['anytime', 'Anytime'], ['someday', 'Someday']];
  function areasList() { return db.areas.map(function (a) { return [a.id, a.name]; }); }
  var REPEATS = [['', 'Does not repeat'], ['daily', 'Every day'], ['weekly', 'Every week'], ['monthly', 'Every month'], ['yearly', 'Every year']];
  var CURRENCIES = ['USD', 'EUR', 'RUB', 'IDR'];
  var INCOME_CATS = ['Salary', 'Business', 'Rental', 'Investments', 'Other'];
  var EXPENSE_CATS = ['Housing', 'Family living', 'Utilities', 'Transport', 'Health', 'Education', 'Travel', 'Business', 'Other'];
  var PURCHASE_STATUSES = ['Wishlist', 'Researching', 'Planned', 'Saving', 'Bought'];
  var SAFE_TYPES = ['Login', 'Link', 'Contact', 'Card', 'Document', 'Note'];

  function label(pairs, key) { for (var i = 0; i < pairs.length; i++) if (pairs[i][0] === key) return pairs[i][1]; return ''; }
  function options(pairs, selected) {
    return pairs.map(function (p) {
      var v = Array.isArray(p) ? p[0] : p, l = Array.isArray(p) ? p[1] : p;
      return '<option value="' + esc(v) + '"' + (String(v) === String(selected) ? ' selected' : '') + '>' + esc(l) + '</option>';
    }).join('');
  }

  /* ================= routes ================= */
  var ROUTES = {
    home: { title: 'Home', icon: 'home' },
    inbox: { title: 'Inbox', icon: 'inbox' },
    today: { title: 'Today', icon: 'today' },
    upcoming: { title: 'Upcoming', icon: 'upcoming' },
    anytime: { title: 'Anytime', icon: 'anytime' },
    someday: { title: 'Someday', icon: 'someday' },
    logbook: { title: 'Logbook', icon: 'logbook' },
    calendar: { title: 'Calendar', icon: 'calendar' },
    kanban: { title: 'Kanban', icon: 'kanban' },
    areas: { title: 'Areas', icon: 'areas' },
    projects: { title: 'Projects', icon: 'projects' },
    notes: { title: 'Notes', icon: 'note' },
    safe: { title: 'Safe Storage', icon: 'lock' },
    finance: { title: 'Income & Expenses', icon: 'finance' },
    purchases: { title: 'Major Purchases', icon: 'purchases' },
    area: { title: 'Area', sub: true },
    project: { title: 'Project', sub: true },
    note: { title: 'Note', sub: true }
  };
  var DRAWER_GROUPS = [
    ['Plan', ['home', 'inbox', 'today', 'upcoming', 'anytime', 'someday', 'logbook']],
    ['Views', ['calendar', 'kanban']],
    ['Organize', ['areas', 'projects', 'notes']],
    ['Private', ['safe']],
    ['Money', ['finance', 'purchases']]
  ];

  /* ================= data ================= */
  function seedData() {
    var t = today();
    var p1 = 'p_web', p2 = 'p_launch', p3 = 'p_home', p4 = 'p_trip';
    var tasks = [
      { title: 'Review quarterly growth plan', list: 'anytime', date: t, time: '10:00', priority: 'urgent', status: 'doing', project: p1 },
      { title: 'Approve renovation budget', list: 'anytime', date: t, time: '', priority: 'high', status: 'todo', project: p3 },
      { title: 'Call the contractor about roof quote', list: 'anytime', date: addDays(t, -1), time: '', priority: 'high', status: 'waiting', project: p3 },
      { title: 'Draft launch announcement', list: 'anytime', date: addDays(t, 2), time: '14:00', priority: 'medium', status: 'todo', project: p2 },
      { title: 'Renew insurance documents', list: 'inbox', date: '', time: '', priority: 'medium', status: 'todo', area: 'personal' },
      { title: 'Pick a CRM for the sales team', list: 'inbox', date: '', time: '', priority: 'low', status: 'todo', area: 'business' },
      { title: 'Research new supplier options', list: 'anytime', date: '', time: '', priority: 'medium', status: 'todo', project: p2 },
      { title: 'Plan weekend hike route', list: 'anytime', date: addDays(t, 5), time: '', priority: 'low', status: 'todo', project: p4 },
      { title: 'Learn to sail', list: 'someday', date: '', time: '', priority: 'low', status: 'todo', area: 'personal' },
      { title: 'Book dentist appointment', list: 'anytime', date: addDays(t, 8), time: '09:30', priority: 'medium', status: 'todo', area: 'personal', repeat: '' },
      { title: 'Weekly review', list: 'anytime', date: addDays(t, 3), time: '17:00', priority: 'high', status: 'todo', area: 'business', repeat: 'weekly' },
      { title: 'Send measurements to designer', list: 'anytime', date: addDays(t, -2), time: '', priority: 'medium', status: 'done', done: true, completedAt: addDays(t, -1), project: p3 }
    ].map(function (x, i) {
      return {
        id: 't' + (i + 1), title: x.title, notes: '', list: x.list, date: x.date, time: x.time,
        priority: x.priority, status: x.status, done: !!x.done, completedAt: x.completedAt || '',
        area: x.area || '', project: x.project || '', repeat: x.repeat || '', subtasks: [], order: i + 1, createdAt: Date.now()
      };
    });
    tasks[1].subtasks = [{ id: 's1', title: 'Compare three quotes', done: true }, { id: 's2', title: 'Check contingency reserve', done: false }];
    var month = t.slice(0, 7);
    function fin(kind, type, day, amount, category, note) {
      return { id: uid(), kind: kind, type: type, date: month + '-' + pad(day), amount: amount, currency: 'USD', category: category, note: note || '' };
    }
    return {
      v: 1,
      tasks: tasks,
      projects: [
        { id: p1, name: 'Website relaunch', area: 'business', status: 'active', order: 1 },
        { id: p2, name: 'Product launch', area: 'business', status: 'active', order: 2 },
        { id: p3, name: 'Home renovation', area: 'personal', status: 'active', order: 3 },
        { id: p4, name: 'Family trip', area: 'personal', status: 'active', order: 4 }
      ],
      notes: [
        { id: 'n1', title: 'Growth priorities', body: 'Increase qualified leads.\nImprove conversion on the pricing page.\nShip the new onboarding emails.', area: 'business', project: p1, pinned: true, updatedAt: Date.now() - 5000 },
        { id: 'n2', title: 'Renovation checklist', body: 'Roof\nElectrical\nPlumbing\nFlooring\nLandscaping', area: 'personal', project: p3, pinned: false, updatedAt: Date.now() - 9000 },
        { id: 'n3', title: 'Trip ideas', body: 'Mountain cabin, lake kayaking, national park.', area: 'personal', project: p4, pinned: false, updatedAt: Date.now() - 20000 }
      ],
      finance: [
        fin('income', 'planned', 1, 9000, 'Salary'),
        fin('income', 'actual', 1, 9000, 'Salary'),
        fin('income', 'planned', 5, 2500, 'Rental'),
        fin('income', 'actual', 6, 2300, 'Rental'),
        fin('expense', 'planned', 1, 3200, 'Housing'),
        fin('expense', 'actual', 1, 3200, 'Housing'),
        fin('expense', 'planned', 1, 2500, 'Family living'),
        fin('expense', 'actual', 3, 1840, 'Family living', 'Groceries and school'),
        fin('expense', 'planned', 1, 600, 'Transport'),
        fin('expense', 'actual', 4, 720, 'Transport', 'Car service')
      ],
      purchases: [
        { id: 'b1', title: 'Kitchen remodel', amount: 18000, saved: 7000, currency: 'USD', priority: 'high', status: 'Saving', date: addMonths(t, 6), note: '' },
        { id: 'b2', title: 'New laptop', amount: 2400, saved: 2400, currency: 'USD', priority: 'medium', status: 'Planned', date: addMonths(t, 1), note: '' },
        { id: 'b3', title: 'Sailing course', amount: 1500, saved: 0, currency: 'EUR', priority: 'low', status: 'Wishlist', date: '', note: '' }
      ]
    };
  }

  var db;
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (raw) {
        var parsed = JSON.parse(raw);
        if (parsed && parsed.v === 1 && Array.isArray(parsed.tasks)) return normalize(parsed);
      }
    } catch (e) { /* fall through */ }
    return seedData();
  }
  function normalize(d) {
    ['tasks', 'projects', 'notes', 'finance', 'purchases'].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    d.tasks.forEach(function (t, i) {
      if (!t.subtasks) t.subtasks = [];
      if (typeof t.order !== 'number') t.order = i + 1;
      if (!t.list) t.list = 'inbox';
      if (!t.status) t.status = t.done ? 'done' : 'todo';
      if (!t.priority) t.priority = 'medium';
    });
    return d;
  }
  var storageOk = true;
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(db)); storageOk = true; }
    catch (e) {
      if (storageOk) toast('Could not save on this device. Private browsing may block storage.');
      storageOk = false;
    }
  }

  /* ================= selectors ================= */
  function byId(arr, id) { for (var i = 0; i < arr.length; i++) if (arr[i].id === id) return arr[i]; return null; }
  function task(id) { return byId(db.tasks, id); }
  function project(id) { return byId(db.projects, id); }
  function taskArea(t) { var p = t.project && project(t.project); return p ? p.area : (t.area || ''); }
  function isOpen(t) { return !t.done; }
  function byOrder(a, b) { return a.order - b.order; }
  var sel = {
    inbox: function () { return db.tasks.filter(function (t) { return isOpen(t) && t.list === 'inbox'; }).sort(byOrder); },
    today: function () { var d = today(); return db.tasks.filter(function (t) { return isOpen(t) && t.list === 'anytime' && t.date && t.date <= d; }).sort(byOrder); },
    upcoming: function () { var d = today(); return db.tasks.filter(function (t) { return isOpen(t) && t.list === 'anytime' && t.date && t.date > d; }).sort(function (a, b) { return a.date < b.date ? -1 : a.date > b.date ? 1 : a.order - b.order; }); },
    anytime: function () { return db.tasks.filter(function (t) { return isOpen(t) && t.list === 'anytime' && !t.date; }).sort(byOrder); },
    someday: function () { return db.tasks.filter(function (t) { return isOpen(t) && t.list === 'someday'; }).sort(byOrder); },
    logbook: function () { return db.tasks.filter(function (t) { return t.done; }).sort(function (a, b) { return (b.completedAt || '') < (a.completedAt || '') ? -1 : 1; }); },
    overdue: function () { var d = today(); return db.tasks.filter(function (t) { return isOpen(t) && t.list !== 'someday' && t.date && t.date < d; }); },
    waiting: function () { return db.tasks.filter(function (t) { return isOpen(t) && t.status === 'waiting'; }).sort(byOrder); },
    onDate: function (d) { return db.tasks.filter(function (t) { return t.date === d; }).sort(function (a, b) { return (a.time || '99') < (b.time || '99') ? -1 : (a.time || '99') > (b.time || '99') ? 1 : a.order - b.order; }); }
  };
  function minOrder() { var m = 0; db.tasks.concat(db.headings || []).forEach(function (t) { if (t.order < m) m = t.order; }); return m; }

  /* ================= UI state & navigation ================= */
  var ui = {
    route: { name: 'home', id: '' },
    stack: [],
    calView: 'month',
    calDate: today(),
    projFilter: 'all',
    kanbanBy: 'status',
    finPeriod: 'month',
    finMonth: today().slice(0, 7),
    noteQuery: '',
    logQuery: '',
    safeQuery: '',
    revealed: {}
  };

  function routeHash(r) { return '#/' + r.name + (r.id ? '/' + encodeURIComponent(r.id) : ''); }
  function parseHash() {
    var h = (location.hash || '').replace(/^#\/?/, '');
    var parts = h.split('/');
    var name = parts[0] || 'home';
    if (!ROUTES[name]) name = 'home';
    var id = parts[1] ? decodeURIComponent(parts[1]) : '';
    if (ROUTES[name].sub && !id) name = name === 'note' ? 'notes' : name === 'area' ? 'areas' : 'projects';
    return { name: name, id: id };
  }
  function sameRoute(a, b) { return a.name === b.name && (a.id || '') === (b.id || ''); }

  function go(name, id) {
    var next = { name: name, id: id || '' };
    closeMenu();
    if (sheetOpen()) closeSheet(true);
    if (sameRoute(next, ui.route)) { render(); return; }
    leaveRoute();
    ui.stack.push(ui.route);
    ui.route = next;
    try { history.pushState({ depth: ui.stack.length }, '', routeHash(next)); } catch (e) { /* file:// etc */ }
    render(true);
  }
  function back() {
    if (sheetOpen()) { closeSheet(); return; }
    if (ui.stack.length) {
      var usedHistory = false;
      try { if (history.state && history.state.depth === ui.stack.length) { history.back(); usedHistory = true; } } catch (e) { /* ignore */ }
      if (!usedHistory) { leaveRoute(); ui.route = ui.stack.pop(); render(true); }
      return;
    }
    if (ui.route.name !== 'home') {
      leaveRoute();
      var parent = ROUTES[ui.route.name].sub ? { name: ui.route.name === 'note' ? 'notes' : ui.route.name === 'area' ? 'areas' : 'projects', id: '' } : { name: 'home', id: '' };
      ui.route = parent;
      try { history.replaceState({ depth: 0 }, '', routeHash(parent)); } catch (e) { /* ignore */ }
      render(true);
    }
  }
  window.addEventListener('popstate', function (e) {
    var hasDepth = !!(e.state && typeof e.state.depth === 'number');
    var depth = hasDepth ? e.state.depth : -1;
    closeMenu();
    if (sheetOpen()) closeSheet(true);
    var target = parseHash();
    if (!hasDepth) {
      /* A link, bookmark or typed URL: treat it as moving forward to a new screen. */
      if (!sameRoute(target, ui.route)) { leaveRoute(); ui.stack.push(ui.route); ui.route = target; }
      try { history.replaceState({ depth: ui.stack.length }, '', routeHash(ui.route)); } catch (err) { /* ignore */ }
      render(true);
      return;
    }
    leaveRoute();
    if (depth < ui.stack.length) {
      var r = ui.route;
      while (ui.stack.length > depth) r = ui.stack.pop();
      ui.route = r;
    } else {
      ui.stack.push(ui.route);
      ui.route = target;
    }
    render(true);
  });

  /* Hook for leaving a screen (cleanup empty notes) */
  function leaveRoute() {
    var r = ui.route;
    if (r.name === 'note') {
      var n = byId(db.notes, r.id);
      if (n && !n.title.trim() && !n.body.trim()) {
        db.notes = db.notes.filter(function (x) { return x.id !== n.id; });
        save();
      }
    }
  }

