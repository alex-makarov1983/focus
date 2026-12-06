  /* ================= v1.13: new life areas with what each covers; notes get Type and Area too ================= */
  APP_VERSION = '1.13.0'; /* 1.14 is set below */
  var AREAS_113 = [
    ['Health & Wellness', 'спорт, фитнес, энергия, сон, питание'],
    ['Peace of mind & Meaning', 'спокойствие, смысл, позитивное настроение'],
    ['Love & Family', 'жена, дети'],
    ['Business & Income', 'дело, доход, вдохновение от работы'],
    ['Wealth & Assets', 'управление активами, недвижимость, защита, юридическое и налоговое соответствие'],
    ['Household & Comfort', 'уровень жизни, порядок, хозяйство, делегирование, автоматизация'],
    ['Friends & Community', 'друзья, нетворкинг, сообщества'],
    ['Relatives', 'родные, о которых заботишься'],
    ['Freedom & Joy', 'путешествия, хобби, впечатления'],
    ['Learning & Self-improvement', 'учёба, навыки, языки, рост'],
    ['Self-realization, Creation & Recognition', 'реализация, творчество и свои продукты, признание, публичность'],
    ['Betterment & Legacy', 'отдача, польза, наследие']
  ];
  /* the 1.11 areas, and where their tasks and notes go */
  var AREA_MOVES = { sp_health: 'health_wellness', sp_security: 'wealth_assets', sp_wealth: 'wealth_assets', sp_family: 'love_family', sp_friends_relatives: 'friends_community', sp_household_assets_management: 'household_comfort', sp_travel_leisure_hobbies: 'freedom_joy', sp_routines: 'household_comfort', sp_self_improvement: 'learning_self_improvement', sp_recognition: 'self_realization_creation_recognition', sp_self_realization: 'self_realization_creation_recognition', sp_betterment: 'betterment_legacy' };
  SPHERE_DEFAULTS.length = 0; AREAS_113.forEach(function (a) { SPHERE_DEFAULTS.push(a[0]); });
  var _normalize113 = normalize;
  normalize = function (d) {
    d = _normalize113(d);
    var L = d.settings.layout;
    if (!L.v113) {
      var fresh = AREAS_113.map(function (a, i) { var id = 'sp_' + slug(a[0]), old = byId(d.spheres, id); return Object.assign(old || {}, { id: id, name: old ? old.name : a[0], desc: old && old.desc ? old.desc : a[1], order: i + 1 }); });
      var keep = d.spheres.filter(function (x) { return !AREA_MOVES[x.id] && !fresh.some(function (f) { return f.id === x.id; }); });
      keep.forEach(function (x, i) { x.order = fresh.length + i + 1; });
      d.spheres = fresh.concat(keep);
      d.tasks.concat(d.notes).forEach(function (t) { if (t.sphere && AREA_MOVES[t.sphere]) t.sphere = 'sp_' + AREA_MOVES[t.sphere]; });
      L.v113 = true;
    }
    d.notes.forEach(function (n) { if (typeof n.sphere !== 'string' || (n.sphere && !byId(d.spheres, n.sphere))) n.sphere = ''; });
    return d;
  };
  /* notes: Type (Personal / Business) and Area under the text, saved as you pick them */
  var _note113 = screens.note;
  screens.note = function (id) {
    var h = _note113(id), n = byId(db.notes, id); if (!n) return h;
    h = h.replace('<select data-note-field="area" aria-label="Area"><option value="">No area</option>', '<select data-note-field="area" aria-label="Type"><option value="">No type</option>');
    var sp = '<select data-note-field="sphere" aria-label="Area">' + optionList(db.spheres, n.sphere || '', 'No area') + '</select>';
    return h.replace('<select data-note-field="project"', sp + '<select data-note-field="project"');
  };
  /* the hint under Area follows the choice */
  document.addEventListener('change', function (e) {
    var el = e.target; if (!el || el.name !== 'sphere') return;
    var hint = el.parentNode && el.parentNode.querySelector('[data-sphere-hint]'); if (hint) hint.textContent = sphereHint(el.value);
  });
  if (db) syncMeta(db);

  /* ---------- Places visited: world map and completion by region ---------- */
  var REGIONS = [['EU', 'Europe'], ['AS', 'Asia'], ['NA', 'North & Central America'], ['SA', 'South America'], ['AF', 'Africa'], ['OC', 'Oceania']];
  ui.world = null; ui.worldErr = false; ui.vOpen = {};
  function loadWorld() {
    if (ui.world || ui.worldBusy) return;
    ui.worldBusy = true;
    fetch('data/world.json?v=' + APP_VERSION).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.json(); })
      .then(function (w) { ui.world = w; ui.worldBusy = false; if (ui.route.name === 'visited') render(); })
      .catch(function () { ui.worldErr = true; ui.worldBusy = false; if (ui.route.name === 'visited') render(); });
  }
  function worldMapHtml(V) {
    var W = ui.world;
    if (!W) { loadWorld(); return '<div class="vmap card"><p class="muted small vmap-msg">' + (ui.worldErr ? 'The map opens when you are online the first time.' : 'Loading the map…') + '</p></div>'; }
    var svg = '<svg class="vmap-svg" viewBox="0 0 ' + W.w + ' ' + W.h + '" role="img" aria-label="World map: ' + Object.keys(V).length + ' countries visited">' +
      '<path class="vm-other" d="' + W.other + '"/>';
    Object.keys(W.shapes).forEach(function (c) {
      svg += '<path class="vm-c' + (V[c] ? ' on' : '') + '" d="' + W.shapes[c] + '" data-act="mapCountry" data-id="' + c + '"><title>' + esc(countryName(c)) + (V[c] ? ' · visited' : '') + '</title></path>';
    });
    Object.keys(W.dots).forEach(function (c) {
      var p = W.dots[c];
      svg += '<circle class="vm-c vm-dot' + (V[c] ? ' on' : '') + '" cx="' + p[0] + '" cy="' + p[1] + '" r="4.5" data-act="mapCountry" data-id="' + c + '"><title>' + esc(countryName(c)) + (V[c] ? ' · visited' : '') + '</title></circle>';
    });
    return '<div class="vmap card">' + svg + '</svg><p class="muted small vmap-msg">Tap a country to mark it visited.</p></div>';
  }
  function regionsHtml(V, rowFn) {
    var W = ui.world; if (!W) return '';
    var all = COUNTRY_CODES.map(function (c) { return { key: c, name: countryName(c), icon: flag(c), cont: W.cont[c] || 'AS' }; });
    return section('By region') + REGIONS.map(function (R) {
      var xs = all.filter(function (x) { return x.cont === R[0]; }).sort(function (a, b) { return (V[b.key] ? 1 : 0) - (V[a.key] ? 1 : 0) || a.name.localeCompare(b.name); });
      var n = xs.filter(function (x) { return V[x.key]; }).length, pct = xs.length ? Math.round(100 * n / xs.length) : 0;
      return '<details class="vregion card" data-region="' + R[0] + '"' + (ui.vOpen[R[0]] ? ' open' : '') + '><summary><span class="vr-name">' + esc(R[1]) + '</span><span class="vr-n"><strong>' + n + '</strong> of ' + xs.length + ' · ' + pct + '%</span><span class="vbar"><i style="width:' + pct + '%"></i></span></summary>' +
        '<div class="list vlist">' + xs.map(rowFn).join('') + '</div></details>';
    }).join('');
  }
  var _visited113 = screens.visited;
  screens.visited = function () {
    var h = _visited113();
    if (ui.visitedTab !== 'countries') return h;
    var V = db.visited.countries;
    function row(r) { var on = !!V[r.key]; return '<div data-vname="' + esc(r.name.toLowerCase()) + '">' + checkRow(on, 'visitToggle', r.key, (on ? 'Unmark ' : 'Mark visited: ') + r.name, '<span class="task-body"><span class="task-title">' + r.icon + ' ' + esc(r.name) + '</span>' + (on && V[r.key] !== true ? '<span class="meta"><span>' + esc(fmtDate(V[r.key], { full: true })) + '</span></span>' : '') + '</span>') + '</div>'; }
    /* map after the summary; regions replace the long flat lists once the map data is here */
    var i = h.indexOf('<input class="input search"');
    var top = h.slice(0, i), filter = h.slice(i, h.indexOf('>', i) + 1);
    if (!ui.world) return top + worldMapHtml(V) + h.slice(i);
    return top + worldMapHtml(V) + filter + regionsHtml(V, row);
  };
  actions.mapCountry = function (el) {
    var c = el.dataset.id, V = db.visited.countries, was = V[c];
    if (was) delete V[c]; else V[c] = today();
    save(); render();
    toast((was ? 'Unmarked ' : 'Visited: ') + countryName(c), 'Undo', function () { if (was) V[c] = was; else delete V[c]; save(); render(); });
  };
  document.addEventListener('toggle', function (e) {
    var d = e.target; if (!d || !d.classList || !d.classList.contains('vregion')) return;
    if (!d.closest('#screen') || document.querySelector('#screen [data-vfilter]') && document.querySelector('#screen [data-vfilter]').value.trim()) return;
    ui.vOpen[d.dataset.region] = d.open;
  }, true);
  document.addEventListener('input', function (e) {
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-vfilter')) return;
    var q = e.target.value.trim().toLowerCase();
    $all('#screen .vregion').forEach(function (d) {
      if (!q) { d.hidden = false; d.open = !!ui.vOpen[d.dataset.region]; return; }
      var any = $all('[data-vname]', d).some(function (r) { return !r.hidden; });
      d.hidden = !any; d.open = any;
    });
  });
