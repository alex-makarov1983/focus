  /* ================= v1.19: Trash for 30 days; daily backups in the cloud and on this device ================= */
  APP_VERSION = '1.19.0';
  ICON.trash = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M4 7h16M10 11v6M14 11v6M6 7l1 12a2 2 0 0 0 2 2h6a2 2 0 0 0 2-2l1-12M9 7V4h6v3"/></svg>';
  ICON.backup = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3.5 12a8.5 8.5 0 1 0 2.5-6"/><path d="M3 4v5h5M12 8v4l3 2"/></svg>';

  var TRASH_DAYS = 30, DAY_MS = 86400000;
  var TRASH_LABELS = {
    tasks: 'Task', notes: 'Note', projects: 'Project', headings: 'Inbox section', habits: 'Habit', journal: 'Journal day',
    bookmarks: 'Bookmark', media: 'Watch · Read · Listen', finance: 'Money record', accounts: 'Account', balances: 'Balance',
    purchases: 'Purchase', trips: 'Trip', friends: 'Friend', areas: 'Type', spheres: 'Area', lists: 'List', tags: 'Tag',
    statuses: 'Status', priorities: 'Priority', locations: 'Location', shopLists: 'Shopping list', listItems: 'Shopping item',
    inboxes: 'Message inbox', snippets: 'Copy-paste', socials: 'Social account', features: 'Feature request'
  };

  /* ---------- Trash: every id list in the data is watched; whatever leaves it lands in the Trash ---------- */
  function isIdList(a) { return Array.isArray(a) && a.every(function (x) { return x && typeof x === 'object' && !Array.isArray(x) && x.id != null && x.id !== ''; }); }
  function idIndex(d) {
    var m = {};
    Object.keys(d).forEach(function (k) {
      if (k === 'trash' || !isIdList(d[k])) return;
      var o = {}; d[k].forEach(function (x) { o[String(x.id)] = x; }); m[k] = o;
    });
    return m;
  }
  var lastSeen = null;
  /* next save starts fresh: used when the whole data set is replaced on purpose (import, restore, erase) */
  function forgetDeletes() { lastSeen = null; }
  function trackDeletes() {
    if (!db) return;
    if (!Array.isArray(db.trash)) db.trash = [];
    var now = idIndex(db);
    if (lastSeen) {
      Object.keys(lastSeen).forEach(function (k) {
        if (!Array.isArray(db[k])) return;
        var cur = now[k] || {};
        Object.keys(lastSeen[k]).forEach(function (id) {
          if (cur[id]) return;
          var key = k + ':' + id;
          if (db.trash.some(function (e) { return e.id === key; })) return;
          db.trash.push({ id: key, coll: k, itemId: id, item: clone(lastSeen[k][id]), deletedAt: Date.now() });
        });
      });
    }
    /* an item that is back where it was (Undo, or restored) leaves the Trash */
    db.trash = db.trash.filter(function (e) { return !(now[e.coll] && now[e.coll][e.itemId]); });
    lastSeen = now;
  }
  function purgeTrash(d) {
    var limit = Date.now() - TRASH_DAYS * DAY_MS;
    d.trash = (Array.isArray(d.trash) ? d.trash : []).filter(function (e) { return e && e.id && e.coll && e.item && (e.deletedAt || 0) > limit; });
  }
  var _normalize119 = normalize;
  normalize = function (d) { d = _normalize119(d); purgeTrash(d); return d; };
  var _save119 = save;
  save = function () { trackDeletes(); _save119(); };

  function trashTitle(e) {
    var x = e.item || {};
    var t = x.title || x.name || x.text || x.label || x.url || (e.coll === 'journal' ? x.date : '') || (e.coll === 'finance' ? [x.amount, x.currency, x.category].filter(Boolean).join(' ') : '');
    return String(t || 'Untitled').replace(/<[^>]*>/g, '').slice(0, 140);
  }
  function daysLeft(e) { return Math.max(0, Math.ceil(((e.deletedAt || 0) + TRASH_DAYS * DAY_MS - Date.now()) / DAY_MS)); }
  function whenDeleted(e) { var d = new Date(e.deletedAt || 0); return fmtDate(ymd(d), { dow: false }) + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes()); }

  ROUTES.trash = { title: 'Trash', icon: 'trash' };
  screens.trash = function () {
    var xs = (db.trash || []).slice().sort(function (a, b) { return (b.deletedAt || 0) - (a.deletedAt || 0); });
    var html = head('Trash', 'Deleted items stay here for ' + TRASH_DAYS + ' days, then go for good.', xs.length ? '<button class="tiny-btn" data-act="emptyTrash">Empty</button>' : '');
    if (!xs.length) return html + '<div class="empty">Trash is empty.</div>';
    return html + '<div class="list trash-list">' + xs.map(function (e) {
      return '<div class="trash-row" data-trash="' + esc(e.id) + '"><span class="trash-main"><span class="trash-t" data-no-tr>' + esc(trashTitle(e)) + '</span>' +
        '<span class="meta"><span class="chip">' + esc(TRASH_LABELS[e.coll] || e.coll) + '</span><span>' + esc(whenDeleted(e)) + '</span><span>' + plural(daysLeft(e), 'day') + ' left</span></span></span>' +
        '<button class="tiny-btn" data-act="restoreTrash" data-id="' + esc(e.id) + '">Restore</button>' +
        '<button class="icon-btn" data-act="dropTrash" data-id="' + esc(e.id) + '" aria-label="Delete forever: ' + esc(trashTitle(e)) + '">' + ICON.close + '</button></div>';
    }).join('') + '</div>';
  };
  actions.restoreTrash = function (el) {
    var e = byId(db.trash || [], el.dataset.id); if (!e) return;
    if (!Array.isArray(db[e.coll])) db[e.coll] = [];
    if (!db[e.coll].some(function (x) { return String(x.id) === e.itemId; })) db[e.coll].push(clone(e.item));
    db.trash = db.trash.filter(function (x) { return x.id !== e.id; });
    db = normalize(db); save(); render();
    toast('Restored: ' + trashTitle(e));
  };
  actions.dropTrash = function (el) {
    var e = byId(db.trash || [], el.dataset.id); if (!e) return;
    db.trash = db.trash.filter(function (x) { return x.id !== e.id; });
    save(); render(); toast('Deleted forever');
  };
  actions.emptyTrash = function () {
    var n = (db.trash || []).length; if (!n) return;
    if (!confirm('Delete ' + plural(n, 'item') + ' in the Trash forever?')) return;
    db.trash = []; save(); render(); toast('Trash emptied');
  };

  /* ---------- copies on this device: one a day, plus one before every import, restore or erase ---------- */
  var COPIES_KEY = 'focus.backups.v1', COPIES_MAX = 10, DAILY_KEEP = 7;
  function readCopies() { try { var a = JSON.parse(localStorage.getItem(COPIES_KEY) || '[]'); return Array.isArray(a) ? a : []; } catch (e) { return []; } }
  function writeCopies(a) {
    while (a.length) {
      try { localStorage.setItem(COPIES_KEY, JSON.stringify(a)); return true; } catch (e) { a.shift(); } /* storage full: drop the oldest */
    }
    try { localStorage.removeItem(COPIES_KEY); } catch (e) { /* ignore */ }
    return false;
  }
  function counts(d) { return { tasks: (d.tasks || []).filter(function (t) { return !t.done; }).length, notes: (d.notes || []).length }; }
  function keepCopy(label, data) {
    var d = data || db; if (!d) return;
    var a = readCopies();
    a.push({ id: 'bk_' + uid(), t: Date.now(), day: today(), label: label || 'Daily copy', n: counts(d), data: d });
    var daily = a.filter(function (x) { return x.label === 'Daily copy'; });
    if (daily.length > DAILY_KEEP) { var drop = daily[0]; a = a.filter(function (x) { return x !== drop; }); }
    while (a.length > COPIES_MAX) a.shift();
    writeCopies(a);
  }
  function dailyCopy() {
    if (!db) return;
    var a = readCopies(), t = today();
    if (a.some(function (x) { return x.label === 'Daily copy' && x.day === t; })) return;
    keepCopy('Daily copy');
  }
  /* the app can stay open past midnight: the first save of a new day makes that day's copy too */
  var _save119b = save;
  save = function () { _save119b(); try { dailyCopy(); } catch (e) { /* a copy problem never blocks a save */ } };

  function restoreData(d, label) {
    keepCopy('Before restore');
    forgetDeletes();
    var keepLang = db.settings && db.settings.lang;
    db = normalize(clone(d));
    if (keepLang && db.settings && !db.settings.lang) db.settings.lang = keepLang;
    save(); ui.stack = []; render(true);
    var undoCopy = readCopies().filter(function (x) { return x.label === 'Before restore'; }).pop();
    toast('Restored: ' + label, 'Undo', function () { if (!undoCopy) return; forgetDeletes(); db = normalize(clone(undoCopy.data)); save(); render(true); toast('Back to how it was'); });
  }

  /* ---------- cloud backups: written by the server, one a day for 30 days ---------- */
  ui.cloudBackups = null; ui.cloudBackupsErr = '';
  function loadCloudBackups(force) {
    if (!Cloud.signedIn()) { ui.cloudBackups = null; return; }
    if (ui.cloudBackupsBusy || (ui.cloudBackups && !force)) return;
    ui.cloudBackupsBusy = true; ui.cloudBackupsErr = '';
    Cloud.api('GET', '/rest/v1/focus_backups?select=day,created_at,version&order=day.desc&user_id=eq.' + Cloud.sess.user.id)
      .then(function (r) { return Cloud.json(r); })
      .then(function (rows) { ui.cloudBackups = rows || []; })
      .catch(function (e) { ui.cloudBackups = []; ui.cloudBackupsErr = e.message || 'Could not load'; })
      .then(function () { ui.cloudBackupsBusy = false; if (ui.route.name === 'backups') render(); });
  }
  function timeOf(iso) { var d = new Date(iso); return isNaN(d) ? '' : pad(d.getHours()) + ':' + pad(d.getMinutes()); }
  function dayOf(iso) { var d = new Date(iso); return isNaN(d) ? '' : ymd(d); }

  ROUTES.backups = { title: 'Backups', icon: 'backup' };
  screens.backups = function () {
    var html = head('Backups', 'A copy of your data is kept every day. Restoring replaces what is in the app now; the Safe is not changed.');
    html += section('In the cloud', null, Cloud.signedIn() ? '<button class="link-btn" data-act="reloadCloudBackups">Refresh</button>' : '');
    if (!Cloud.signedIn()) html += '<div class="empty">Sign in under Cloud &amp; account to keep 30 days of daily backups in the cloud.<br><button class="link-btn" data-go="account">Cloud &amp; account</button></div>';
    else {
      loadCloudBackups(false);
      var cb = ui.cloudBackups;
      if (!cb) html += '<div class="empty">Loading…</div>';
      else if (ui.cloudBackupsErr) html += '<div class="empty">' + esc(ui.cloudBackupsErr) + '</div>';
      else if (!cb.length) html += '<div class="empty">The first cloud backup is made with the next change you sync.</div>';
      else html += '<div class="list">' + cb.map(function (b) {
        return '<div class="trash-row"><span class="trash-main"><span class="trash-t">' + esc(fmtDate(dayOf(b.created_at) || b.day, { dow: true })) + '</span><span class="meta"><span>As it was before ' + esc(timeOf(b.created_at)) + '</span></span></span>' +
          '<button class="tiny-btn" data-act="restoreCloud" data-day="' + esc(b.day) + '" data-label="' + esc(fmtDate(dayOf(b.created_at) || b.day) + ' ' + timeOf(b.created_at)) + '">Restore</button></div>';
      }).join('') + '</div>';
    }
    var copies = readCopies().slice().reverse();
    html += section('On this device', copies.length, '<button class="link-btn" data-act="saveCopyNow">Save a copy now</button>');
    html += copies.length ? '<div class="list">' + copies.map(function (c) {
      var d = new Date(c.t);
      return '<div class="trash-row"><span class="trash-main"><span class="trash-t">' + esc(c.label) + '</span><span class="meta"><span>' + esc(fmtDate(ymd(d), { dow: true }) + ' · ' + pad(d.getHours()) + ':' + pad(d.getMinutes())) + '</span><span>' + plural((c.n && c.n.tasks) || 0, 'open task') + '</span><span>' + plural((c.n && c.n.notes) || 0, 'note') + '</span></span></span>' +
        '<button class="tiny-btn" data-act="restoreCopy" data-id="' + esc(c.id) + '">Restore</button></div>';
    }).join('') + '</div>' : '<div class="empty">No copies yet.</div>';
    html += section('File') + '<div class="card set-card"><div class="set-row"><span class="set-l">Download everything as a file (the Safe is not included)</span><button class="tiny-btn" data-act="exportData">Export</button></div></div>';
    html += '<p class="muted small" style="margin-top:10px">Deleted something by mistake? Single items are in the <button class="link-btn" data-go="trash">Trash</button> for ' + TRASH_DAYS + ' days.</p>';
    return html;
  };
  actions.reloadCloudBackups = function () { ui.cloudBackups = null; loadCloudBackups(true); render(); };
  actions.saveCopyNow = function () { keepCopy('Saved by you'); render(); toast('Copy saved on this device'); };
  actions.restoreCopy = function (el) {
    var c = readCopies().filter(function (x) { return x.id === el.dataset.id; })[0]; if (!c) return;
    var d = new Date(c.t), label = c.label + ', ' + fmtDate(ymd(d)) + ' ' + pad(d.getHours()) + ':' + pad(d.getMinutes());
    if (!confirm('Restore “' + label + '”? ' + plural((c.n && c.n.tasks) || 0, 'open task') + ', ' + plural((c.n && c.n.notes) || 0, 'note') + '. What is in the app now is saved as a copy first.')) return;
    restoreData(c.data, label);
  };
  actions.restoreCloud = function (el) {
    var day = el.dataset.day, label = el.dataset.label;
    Cloud.api('GET', '/rest/v1/focus_backups?select=data&user_id=eq.' + Cloud.sess.user.id + '&day=eq.' + encodeURIComponent(day))
      .then(function (r) { return Cloud.json(r); })
      .then(function (rows) {
        var d = rows && rows[0] && rows[0].data; if (!d) throw new Error('Backup not found');
        var n = counts(d);
        if (!confirm('Restore the backup of ' + label + '? ' + plural(n.tasks, 'open task') + ', ' + plural(n.notes, 'note') + '. What is in the app now is saved as a copy on this device first.')) return;
        restoreData(d, label);
      })
      .catch(function (e) { toast('Could not restore: ' + (e.message || 'error')); });
  };

  /* Erase all data: keep a copy first, and don't send everything to the Trash */
  var _resetDemo119 = actions.resetDemo;
  actions.resetDemo = function (el) {
    var before = db, copy = JSON.stringify(db);
    forgetDeletes();
    _resetDemo119(el);
    if (db !== before) keepCopy('Before erase', JSON.parse(copy));
    else lastSeen = idIndex(db);
  };

  /* menu, settings, Russian words */
  var appGroup = DRAWER_GROUPS.filter(function (g) { return g[0] === 'App'; })[0];
  if (appGroup) ['backups', 'trash'].forEach(function (r) { if (appGroup[1].indexOf(r) < 0) appGroup[1].push(r); });
  DRAWER_SUB.trash = 'Deleted items, kept 30 days';
  DRAWER_SUB.backups = 'Daily copies in the cloud and here';
  var _settings119 = screens.settings;
  screens.settings = function () {
    var h = _settings119(), n = (db.trash || []).length;
    var links = '<button class="all-tasks-link st-link" data-go="backups"><span>' + ICON.backup + 'Backups</span>' + ICON.chev + '</button>' +
      '<button class="all-tasks-link st-link" data-go="trash"><span>' + ICON.trash + 'Trash' + (n ? ' · ' + n : '') + '</span>' + ICON.chev + '</button>';
    var i = h.indexOf('<div class="section">');
    return i >= 0 ? h.slice(0, i) + links + h.slice(i) : h + links;
  };
  Object.assign(RU, {
    'Trash': 'Корзина', 'Backups': 'Резервные копии', 'Empty': 'Очистить', 'Restore': 'Восстановить', 'Trash is empty.': 'Корзина пуста.',
    'Deleted items, kept 30 days': 'Удалённое, хранится 30 дней', 'Daily copies in the cloud and here': 'Копии каждый день в облаке и здесь',
    'Deleted items stay here for 30 days, then go for good.': 'Удалённое хранится здесь 30 дней, потом удаляется совсем.',
    'A copy of your data is kept every day. Restoring replaces what is in the app now; the Safe is not changed.': 'Копия данных сохраняется каждый день. Восстановление заменяет то, что сейчас в приложении; Сейф не меняется.',
    'In the cloud': 'В облаке', 'On this device': 'На этом устройстве', 'File': 'Файл', 'Refresh': 'Обновить', 'Save a copy now': 'Сохранить копию сейчас',
    'Daily copy': 'Копия за день', 'Before restore': 'Перед восстановлением', 'Before import': 'Перед импортом', 'Before erase': 'Перед удалением всех данных', 'Saved by you': 'Сохранено вами',
    'No copies yet.': 'Копий пока нет.', 'Export': 'Экспорт', 'Loading…': 'Загрузка…',
    'The first cloud backup is made with the next change you sync.': 'Первая копия в облаке появится со следующим изменением.',
    'Download everything as a file (the Safe is not included)': 'Скачать всё файлом (без Сейфа)',
    'Deleted forever': 'Удалено навсегда', 'Trash emptied': 'Корзина очищена', 'Copy saved on this device': 'Копия сохранена на этом устройстве', 'Back to how it was': 'Вернул как было',
    'Task': 'Задача', 'Note': 'Заметка', 'Project': 'Проект', 'Inbox section': 'Раздел Inbox', 'Habit': 'Привычка', 'Journal day': 'День в дневнике', 'Bookmark': 'Закладка',
    'Money record': 'Запись о деньгах', 'Account': 'Счёт', 'Balance': 'Баланс', 'Purchase': 'Покупка', 'Trip': 'Поездка', 'Friend': 'Друг', 'Type': 'Тип', 'Area': 'Область',
    'List': 'Лист', 'Tag': 'Тег', 'Status': 'Статус', 'Priority': 'Приоритет', 'Location': 'Место', 'Shopping list': 'Список покупок', 'Shopping item': 'Покупка в списке',
    'Message inbox': 'Где проверять сообщения', 'Copy-paste': 'Копипаст', 'Social account': 'Соцсеть', 'Feature request': 'Идея для Focus'
  });
  RU_RX.push(
    [/^(\d+) days? left$/, function (m) { return 'осталось ' + m[1] + ' ' + ruPlural(+m[1], 'день', 'дня', 'дней'); }],
    [/^As it was before (\d\d:\d\d)$/, function (m) { return 'Как было до ' + m[1]; }],
    [/^Restored: (.+)$/, function (m) { return 'Восстановлено: ' + m[1]; }],
    [/^(\d+) open tasks?$/, function (m) { return m[1] + ' ' + ruPlural(+m[1], 'открытая задача', 'открытые задачи', 'открытых задач'); }],
    [/^(\d+) notes?$/, function (m) { return m[1] + ' ' + ruPlural(+m[1], 'заметка', 'заметки', 'заметок'); }]
  );
  if (db) syncMeta(db);

