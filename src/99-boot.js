  /* ================= boot ================= */
  function boot() {
    sheetWrap = $('#sheetWrap'); sheetEl = $('#sheet');
    db = load(); dailyCopy(); save();
    $('#toastBtn').addEventListener('click', function () { var f = toastFn; $('#toast').classList.remove('on'); toastFn = null; if (f) f(); });
    $('#importFile').addEventListener('change', function (e) {
      var f = e.target.files && e.target.files[0]; if (!f) return;
      var reader = new FileReader();
      reader.onload = function () {
        try {
          var d = JSON.parse(reader.result);
          if (!d || d.v !== 1 || !Array.isArray(d.tasks)) throw new Error('Not a Focus backup file');
          if (!confirm('Replace current data with this backup?')) return;
          keepCopy('Before import'); forgetDeletes();
          db = normalize(d); save(); closeMenu(); render(true); toast('Backup imported');
        } catch (err) { toast('Import failed: ' + err.message); }
        e.target.value = '';
      };
      reader.readAsText(f);
    });
    $('#ver').textContent = 'Version ' + APP_VERSION + ' · data stays on this device';
    ui.route = (location.hash && location.hash.length > 2) ? parseHash() : { name: ROUTES[db.settings.start] ? db.settings.start : 'home', id: '' };
    if (ROUTES[ui.route.name].sub) {
      var ok = ui.route.name === 'project' ? project(ui.route.id) : ui.route.name === 'note' ? byId(db.notes, ui.route.id) : label(areasList(), ui.route.id);
      if (!ok) ui.route = { name: 'home', id: '' };
    }
    try { history.replaceState({ depth: 0 }, '', routeHash(ui.route)); } catch (e) { /* ignore */ }
    render(true);
    window.FocusDebug = { version: APP_VERSION, actionNames: Object.keys(actions), routes: Object.keys(ROUTES) };
    document.documentElement.setAttribute('data-ready', '1');
    if ('serviceWorker' in navigator && (location.protocol === 'https:' || location.hostname === 'localhost' || location.hostname === '127.0.0.1')) {
      navigator.serviceWorker.register('sw.js').catch(function () { /* offline support unavailable */ });
    }
  }
  window.addEventListener('error', function (e) { toast('Error: ' + (e.message || 'unknown')); });
  window.addEventListener('unhandledrejection', function (e) { toast('Error: ' + ((e.reason && e.reason.message) || 'unknown')); });
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
