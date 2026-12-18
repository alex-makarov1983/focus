  /* ================= v1.21.1: Simple mode menu in a fixed order; Settings gathers every settings page ================= */
  APP_VERSION = '1.21.1';

  var SIMPLE_MENU = [['home', 'Home'], ['inbox', 'Inbox'], ['urgent', 'ASAP'], ['@Купить', ''], ['@Ideas', ''], ['@Wishlist', ''], ['alltasks', 'All tasks'], ['deadlines', 'Deadlines'],
    ['routines', 'Repeating'], ['projects', 'Projects'], ['notes', 'Notes'], ['safe', 'Safe'], ['snippets', 'Copy-paste'], ['settings', 'Settings']];
  var SETTINGS_PAGES = ['account', 'structure', 'backups', 'trash', 'features', 'about'];
  function simpleLink(r, text) {
    var R = ROUTES[r]; if (!R) return '';
    var cur = ui.route.name === r || (r === 'settings' && SETTINGS_PAGES.indexOf(ui.route.name) >= 0);
    var n = r === 'urgent' || r === 'inbox' || isCustomList(r) ? routeCount(r) : -1;
    return '<button class="nav-link" data-go="' + esc(r) + '"' + (cur ? ' aria-current="page"' : '') + '>' + (ICON[R.icon] || ICON.list || '') +
      '<span class="nl">' + esc(text || R.title) + '</span>' + (n > 0 ? '<span class="badge ' + (r === 'inbox' ? 'pill' : 'soft') + '">' + n + '</span>' : '') + '</button>';
  }
  var _renderDrawer1211 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer1211();
    var nav = $('#drawerNav'); if (!nav || !db.settings.simple || ui.menuEdit) return;
    var html = SIMPLE_MENU.map(function (x) {
      var r = x[0];
      if (r.charAt(0) === '@') { var l = findList(r.slice(1)); return l ? simpleLink(l.id, l.name) : ''; }
      return simpleLink(r, x[1]);
    }).join('');
    nav.classList.add('menu120', 'menu-simple');
    nav.innerHTML = html + '<button class="group-btn more-btn" data-act="toggleSimple" aria-expanded="false">Full app (all sections)' + ICON.chev + '</button>';
  };

  /* Settings: one place with links to every settings page */
  var _settings1211 = screens.settings;
  screens.settings = function () {
    var h = _settings1211(), add = '';
    SETTINGS_PAGES.forEach(function (r) {
      if (!ROUTES[r] || h.indexOf('st-link" data-go="' + r + '"') >= 0) return;
      add += '<button class="all-tasks-link st-link" data-go="' + r + '"><span>' + (ICON[ROUTES[r].icon] || '') + esc(ROUTES[r].title) + '</span>' + ICON.chev + '</button>';
    });
    if (!add) return h;
    var i = h.indexOf('<button class="all-tasks-link st-link"');
    if (i < 0) i = h.indexOf('<div class="section">');
    return i >= 0 ? h.slice(0, i) + add + h.slice(i) : h + add;
  };
  Object.assign(RU, { 'Repeating': 'Повторяющиеся', 'Copy-paste': 'Копипаст', 'Full app (all sections)': 'Полное приложение (все разделы)' });
