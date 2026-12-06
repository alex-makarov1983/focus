  /* ================= Settings ================= */
  function setRow(label, control, hint) { return '<label class="set-row"><span><span class="set-l">' + label + '</span>' + (hint ? '<span class="muted small" style="display:block">' + hint + '</span>' : '') + '</span>' + control + '</label>'; }
  function sel2(path, pairs, v) { return '<select data-setting="' + path + '">' + options(pairs, v) + '</select>'; }
  function chk(path, v) { return '<input type="checkbox" class="switch" data-setting="' + path + '"' + (v ? ' checked' : '') + '>'; }
  screens.settings = function () {
    var S = db.settings, m = readCache('focus.market');
    var html = head('Settings', 'Saved automatically on this device.');
    html += section('Appearance') + '<div class="card set-card">' +
      setRow('Theme', sel2('theme', [['system', 'Match iPhone'], ['light', 'Light'], ['dark', 'Dark']], S.theme)) +
      setRow('Start screen', sel2('start', [['home', 'Home'], ['today', 'Today'], ['inbox', 'Inbox'], ['urgent', 'Urgent']], S.start)) + '</div>';
    html += section('Home widgets') + '<div class="card set-card">' + setRow('City clocks', chk('widgets.clocks', S.widgets.clocks), 'Bali, Moscow, New York, Los Angeles') +
      setRow('USDT and BTC rates', chk('widgets.rates', S.widgets.rates)) + setRow('Moscow weather', chk('widgets.weather', S.widgets.weather)) + setRow('Moscow traffic', chk('widgets.traffic', S.widgets.traffic), 'Opens Yandex: there’s no public API for the score') + '</div>';
    html += section('Money') + '<div class="card set-card">' + setRow('Main currency', sel2('currency', CURRENCIES, S.currency)) +
      setRow('Live exchange rates', chk('autoRates', S.autoRates), m ? 'Updated ' + ago(m.t) : 'Not loaded yet') +
      setRow('USD → RUB (manual)', '<input type="number" step="any" data-setting="rates.RUB" value="' + esc(S.rates.RUB) + '">') +
      setRow('USD → IDR (manual)', '<input type="number" step="any" data-setting="rates.IDR" value="' + esc(S.rates.IDR) + '">') +
      setRow('USD → EUR (manual)', '<input type="number" step="any" data-setting="rates.EUR" value="' + esc(S.rates.EUR) + '">') +
      '<div class="set-row"><span class="muted small">Manual rates are used when live rates are off or offline.</span><button class="tiny-btn" data-act="refreshRates">Update now</button></div></div>';
    html += section('Voice input') + '<div class="card set-card">' + setRow('Dictation language', sel2('voiceLang', [['ru-RU', 'Русский'], ['en-US', 'English']], S.voiceLang)) + '</div>';
    html += section('Safe Storage') + '<div class="card set-card">' +
      setRow('Ask for PIN again', sel2('safeAutoLock', [['0', 'Only when the app restarts'], ['5', 'After 5 min idle'], ['15', 'After 15 min idle']], String(S.safeAutoLock))) +
      '<div class="set-row"><span class="set-l">Face ID</span>' + (Vault.faceIdOn() ? '<button class="tiny-btn" data-act="faceIdOff">Turn off</button>' : '<button class="tiny-btn" data-act="faceIdOn">Turn on</button>') + '</div>' +
      '<div class="set-row"><span class="set-l">PIN</span><button class="tiny-btn" data-act="changePin">Change PIN</button></div></div>';
    html += section('Assistants') + '<div class="card set-card">' + setRow('Names', '<input data-setting="assistants" value="' + esc(S.assistants.join(', ')) + '" placeholder="Comma separated">', 'Used in Delegated and the task form') + '</div>';
    html += section('Organize') + '<div class="card set-card"><div class="set-row"><span class="set-l">Areas</span><button class="tiny-btn" data-go="areas">Manage</button></div></div>';
    html += section('Data') + '<div class="card set-card"><div class="set-row"><span class="muted small">Everything stays on this device. Photos and Safe are not in the backup file.</span></div><div class="btn-row" style="padding:0 14px 14px"><button class="btn plain" data-act="exportData">Export</button><button class="btn plain" data-act="importData">Import</button><button class="btn danger" data-act="resetDemo">Reset demo</button></div></div>';
    return html + '<p class="muted small" style="margin-top:14px">Focus ' + APP_VERSION + '</p>';
  };
  document.addEventListener('change', function (e) {
    var t = e.target, path = t.dataset && t.dataset.setting; if (!path) return;
    var v = t.type === 'checkbox' ? t.checked : t.value;
    if (path === 'assistants') v = String(v).split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    if (path === 'safeAutoLock') v = +v;
    if (path.indexOf('rates.') === 0) { v = parseFloat(v); if (!(v > 0)) { toast('Enter a positive number'); return; } }
    var parts = path.split('.'), obj = db.settings;
    while (parts.length > 1) obj = obj[parts.shift()];
    obj[parts[0]] = v;
    save(); applyTheme(); toast('Saved');
  });
  actions.refreshRates = function () { refreshMarket(true).then(function () { toast('Rates updated'); render(); }).catch(function () { toast('Could not load rates (offline?)'); }); };
  function applyTheme() { var t = db.settings.theme; if (t === 'light' || t === 'dark') document.documentElement.setAttribute('data-theme', t); else document.documentElement.removeAttribute('data-theme'); }

  /* ================= render hook ================= */
  var MORE_ROUTES = ['projects', 'project', 'notes', 'note', 'safe', 'finance'];
  var _render = render;
  render = function (resetScroll) {
    _render(resetScroll);
    var more = $('#moreTab'); if (more) { if (MORE_ROUTES.indexOf(ui.route.name) >= 0) more.setAttribute('aria-current', 'page'); else more.removeAttribute('aria-current'); }
    if (ui.route.name === 'home') updateWidgets();
  };
  var _boot = boot;
  boot = function () { _boot(); applyTheme(); setTimeout(photoGC, 4000); };


