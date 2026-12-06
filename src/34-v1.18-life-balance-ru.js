  /* ================= v1.18: Life balance — wheel, needs pyramid, snapshots, quarter focus, principles, coach ================= */
  APP_VERSION = '1.18.0';
  var BAL_KINDS = { g: ['🎯', 'Goals'], p: ['📁', 'Projects'], hq: ['➖', 'Quit'], ha: ['➕', 'Build'], w: ['📋', 'Wishlist'] }, BAL_ORDER = ['g', 'p', 'hq', 'ha', 'w'];
  var BAL_COLORS = ['#2F8F6B', '#5F7780', '#C2477A', '#2E6FB5', '#1F5FA0', '#8A6D3B', '#D97A36', '#B5527D', '#D99A1E', '#7A5BC7', '#6B4FB0', '#3C8C96', '#4E7D3A', '#9C5B2E'];
  /* needs pyramid, bottom to top; ids of the built-in life areas (missing ones are skipped) */
  var BAL_LEVELS = [
    ['Basic needs', ['health_wellness', 'household_comfort', 'love_family']],
    ['Safety', ['business_income', 'wealth_assets']],
    ['Beauty & comfort', ['household_comfort', 'freedom_joy']],
    ['Belonging', ['love_family', 'relatives', 'friends_community']],
    ['Esteem', ['business_income', 'friends_community', 'self_realization_creation_recognition']],
    ['Knowledge', ['learning_self_improvement', 'self_realization_creation_recognition']],
    ['Self-actualisation', ['self_realization_creation_recognition', 'betterment_legacy']]
  ];
  var BAL_FOUNDATION = 'peace_of_mind_meaning';
  var _normalize118 = normalize;
  normalize = function (d) {
    d = _normalize118(d);
    if (!Array.isArray(d.balance)) d.balance = [];
    if (!Array.isArray(d.balanceSnaps)) d.balanceSnaps = [];
    if (!Array.isArray(d.principles)) d.principles = [];
    d.balance.forEach(function (b) { if (!Array.isArray(b.items)) b.items = []; b.items.forEach(function (it) { if (!it.id) it.id = 'bi_' + uid(); }); });
    return d;
  };
  function balOf(id) { var b = byId(db.balance, id); if (!b) { b = { id: id, imp: null, prog: null, joy: null, result: '', next: '', items: [] }; db.balance.push(b); } return b; }
  function balPeek(id) { return byId(db.balance, id) || { imp: null, prog: null, joy: null, items: [] }; }
  function bAvg(a) { var v = a.filter(function (x) { return x != null; }); return v.length ? v.reduce(function (s, x) { return s + x; }, 0) / v.length : null; }
  function f1(v) { return v == null || isNaN(v) ? '–' : v.toFixed(1); }
  function balAreas() { return ordered(db.spheres); }
  function spId(key) { var x = byId(db.spheres, 'sp_' + key); return x ? x.id : null; }
  function gapOf(id) { var b = balPeek(id); return b.imp != null && b.prog != null ? b.imp - b.prog : null; }
  function isRiskA(id) { var g = gapOf(id); return g != null && g >= 3; }
  function colorOf(i) { return BAL_COLORS[i % BAL_COLORS.length]; }
  function levelScore(l) { return bAvg(l[1].map(spId).filter(Boolean).map(function (id) { return balPeek(id).prog; })); }
  function snapAvg(s, k) { return bAvg(Object.keys(s.s || {}).map(function (id) { return s.s[id] && s.s[id][k]; })); }
  function quarterFocus() { var out = []; balAreas().forEach(function (a) { balPeek(a.id).items.forEach(function (it) { if (it.focus && !it.done) out.push({ a: a, it: it }); }); }); return out; }

  ROUTES.balance = { title: 'Life balance', icon: 'status' };
  DRAWER_SUB.balance = function () { var r = balAreas().filter(function (a) { return isRiskA(a.id); }).length; return r ? r + ' area' + (r > 1 ? 's' : '') + ' with a gap of 3+' : 'Wheel, pyramid, coach'; };
  (function () { var g = DRAWER_GROUPS.filter(function (x) { return x[0] === 'Life'; })[0] || DRAWER_GROUPS[0]; if (g[1].indexOf('balance') < 0) g[1].unshift('balance'); })();
  ui.balTab = 'overview'; ui.balOpen = '';

  /* ---------- drawing ---------- */
  function polar(cx, r, deg) { var a = (deg - 90) * Math.PI / 180; return [cx + r * Math.cos(a), cx + r * Math.sin(a)]; }
  function P(n) { return n.toFixed(2); }
  function wheelSvg() {
    var A = balAreas(), n = A.length || 1, CX = 190, R0 = 30, RM = 126, step = 360 / n, h = '';
    var rad = function (v) { return R0 + (RM - R0) * (v / 10); };
    var wedge = function (r1, r2, a1, a2) { var p1 = polar(CX, r2, a1), p2 = polar(CX, r2, a2), p3 = polar(CX, r1, a2), p4 = polar(CX, r1, a1); return 'M' + P(p1[0]) + ' ' + P(p1[1]) + 'A' + r2 + ' ' + r2 + ' 0 0 1 ' + P(p2[0]) + ' ' + P(p2[1]) + 'L' + P(p3[0]) + ' ' + P(p3[1]) + 'A' + r1 + ' ' + r1 + ' 0 0 0 ' + P(p4[0]) + ' ' + P(p4[1]) + 'Z'; };
    var arc = function (r, a1, a2) { var p1 = polar(CX, r, a1), p2 = polar(CX, r, a2); return 'M' + P(p1[0]) + ' ' + P(p1[1]) + 'A' + r + ' ' + r + ' 0 ' + (a2 - a1 > 180 ? 1 : 0) + ' 1 ' + P(p2[0]) + ' ' + P(p2[1]); };
    [2, 4, 6, 8, 10].forEach(function (v) { h += '<circle cx="' + CX + '" cy="' + CX + '" r="' + rad(v) + '" fill="none" stroke="var(--line)" stroke-width="' + (v === 10 ? 1.1 : 0.6) + '"/>'; });
    A.forEach(function (a, i) {
      var b = balPeek(a.id), a1 = i * step + 2, a2 = (i + 1) * step - 2, mid = i * step + step / 2, risk = isRiskA(a.id), col = colorOf(i);
      h += '<g class="petal" data-act="balOpenArea" data-id="' + esc(a.id) + '" role="button" tabindex="0" aria-label="' + esc(a.name) + '">';
      h += '<path d="' + wedge(R0, RM, a1, a2) + '" fill="var(--line)" opacity=".35"/>';
      if (b.prog) h += '<path d="' + wedge(R0, rad(b.prog), a1, a2) + '" fill="' + col + '" opacity=".9"/>';
      if (b.imp) h += '<path d="' + arc(rad(b.imp), a1 - 1, a2 + 1) + '" fill="none" stroke="var(--ink)" stroke-width="3" stroke-linecap="round"/>';
      var lp = polar(CX, RM + 32, mid), short = a.name.split(/[ &,]/)[0];
      h += '<text class="wl' + (risk ? ' risk' : '') + '" x="' + P(lp[0]) + '" y="' + P(lp[1]) + '" text-anchor="middle" dominant-baseline="middle">' + (risk ? '● ' : '') + esc(short) + '</text></g>';
    });
    var joy = bAvg(A.map(function (a) { return balPeek(a.id).joy; }));
    h += '<circle cx="' + CX + '" cy="' + CX + '" r="' + (R0 - 3) + '" fill="color-mix(in srgb, #D99A1E 22%, var(--card))" stroke="#D99A1E" stroke-width="1.5"/><text x="' + CX + '" y="' + (CX + 1) + '" text-anchor="middle" dominant-baseline="middle" class="wj">' + f1(joy) + '</text>';
    return '<svg class="bal-wheel" viewBox="0 0 380 380" role="img" aria-label="Wheel of life">' + h + '</svg>';
  }
  function levelColors(v) { return v == null ? ['var(--line)', 'var(--muted)'] : v < 5 ? ['color-mix(in srgb, var(--urgent) 18%, var(--card))', 'var(--urgent)'] : v < 7 ? ['color-mix(in srgb, #D99A1E 22%, var(--card))', '#B57F0E'] : ['color-mix(in srgb, var(--good) 20%, var(--card))', 'var(--good)']; }
  function pyramidSvg() {
    var W = 360, top = 6, lh = 34, gap = 4, n = BAL_LEVELS.length, h = '';
    BAL_LEVELS.slice().reverse().forEach(function (l, ri) {
      var i = n - 1 - ri, w = 150 + 190 * (i / (n - 1)), x = (W - w) / 2, y = top + ri * (lh + gap), v = levelScore(l), c = levelColors(v);
      h += '<rect x="' + P(x) + '" y="' + y + '" width="' + P(w) + '" height="' + lh + '" rx="8" fill="' + c[0] + '" stroke="' + c[1] + '"/>' +
        '<text x="' + W / 2 + '" y="' + (y + lh / 2 + 1) + '" text-anchor="middle" dominant-baseline="middle" class="pl">' + (i + 1) + '. ' + esc(l[0]) + '  <tspan style="font-weight:700;fill:' + c[1] + '">' + f1(v) + '</tspan></text>';
    });
    var fid = spId(BAL_FOUNDATION), fv = fid ? balPeek(fid).prog : null, fc = levelColors(fv), fy = top + n * (lh + gap) + 2;
    h += '<rect x="4" y="' + fy + '" width="' + (W - 8) + '" height="30" rx="8" fill="' + fc[0] + '" stroke="' + fc[1] + '" stroke-dasharray="4 3"/><text x="' + W / 2 + '" y="' + (fy + 16) + '" text-anchor="middle" dominant-baseline="middle" class="pl">Foundation: Peace of mind  <tspan style="font-weight:700;fill:' + fc[1] + '">' + f1(fv) + '</tspan></text>';
    return '<svg class="bal-pyr" viewBox="0 0 360 330" role="img" aria-label="Needs pyramid">' + h + '</svg>';
  }
  function trendSvg() {
    var A = balAreas(), pts = db.balanceSnaps.slice(-11).map(function (s) { return { d: s.d, p: snapAvg(s, 1), j: snapAvg(s, 2) }; });
    var cp = bAvg(A.map(function (a) { return balPeek(a.id).prog; })), cj = bAvg(A.map(function (a) { return balPeek(a.id).joy; }));
    if (cp != null || cj != null) pts.push({ d: null, p: cp, j: cj });
    var W = 360, H = 150, l = 24, r = 10, t = 10, b = 24, h = '';
    [0, 5, 10].forEach(function (v) { var y = t + (H - t - b) * (1 - v / 10); h += '<line x1="' + l + '" x2="' + (W - r) + '" y1="' + y + '" y2="' + y + '" stroke="var(--line)" stroke-width=".7"/><text x="' + (l - 6) + '" y="' + y + '" text-anchor="end" dominant-baseline="middle" class="tl">' + v + '</text>'; });
    if (pts.length < 2) return '<svg class="bal-trend" viewBox="0 0 360 150" role="img" aria-label="Trend">' + h + '<text x="180" y="70" text-anchor="middle" class="tl">Save a snapshot once a week to see the trend</text></svg>';
    var X = function (i) { return l + (W - l - r) * (i / (pts.length - 1)); }, Y = function (v) { return t + (H - t - b) * (1 - v / 10); };
    function line(k, col) { var seg = pts.map(function (p, i) { return p[k] == null ? null : P(X(i)) + ',' + P(Y(p[k])); }).filter(Boolean); if (seg.length < 2) return ''; return '<polyline points="' + seg.join(' ') + '" fill="none" stroke="' + col + '" stroke-width="2.5" stroke-linejoin="round"/>' + pts.map(function (p, i) { return p[k] == null ? '' : '<circle cx="' + P(X(i)) + '" cy="' + P(Y(p[k])) + '" r="3" fill="' + col + '"/>'; }).join(''); }
    h += line('p', 'var(--good)') + line('j', '#D99A1E');
    var lab = function (i) { return pts[i].d ? fmtDate(pts[i].d) : 'now'; };
    h += '<text x="' + l + '" y="' + (H - 6) + '" class="tl">' + esc(lab(0)) + '</text><text x="' + (W - r) + '" y="' + (H - 6) + '" text-anchor="end" class="tl">' + esc(lab(pts.length - 1)) + '</text>';
    return '<svg class="bal-trend" viewBox="0 0 360 150" role="img" aria-label="Average progress and joy over time">' + h + '</svg><div class="bal-leg"><span><i style="background:var(--good)"></i>progress</span><span><i style="background:#D99A1E"></i>joy</span></div>';
  }

  /* ---------- screens ---------- */
  function balTabs() { return '<div class="seg" role="group" aria-label="Life balance">' + [['overview', 'Overview'], ['areas', 'Areas'], ['coach', 'Coach']].map(function (t) { return '<button data-act="balTab" data-v="' + t[0] + '" aria-pressed="' + (ui.balTab === t[0]) + '">' + t[1] + '</button>'; }).join('') + '</div>'; }
  actions.balTab = function (el) { if (el.dataset.v === 'coach') { balCoachOpen(); return; } ui.balTab = el.dataset.v; render(); };
  screens.balance = function () {
    var html = head('Life balance', 'Rate each area: how important, how far you are, how much joy it brings') + balTabs();
    return html + (ui.balTab === 'areas' ? balAreasHtml() : balOverviewHtml());
  };
  function balOverviewHtml() {
    var A = balAreas(), prog = bAvg(A.map(function (a) { return balPeek(a.id).prog; })), joy = bAvg(A.map(function (a) { return balPeek(a.id).joy; })), risk = A.filter(function (a) { return isRiskA(a.id); }).length;
    var last = db.balanceSnaps[db.balanceSnaps.length - 1];
    var delta = function (cur, k) { if (!last || cur == null) return ''; var p = snapAvg(last, k); if (p == null) return ''; var d = cur - p; if (Math.abs(d) < 0.05) return ''; return '<span class="bd ' + (d > 0 ? 'up' : 'down') + '">' + (d > 0 ? '+' : '') + d.toFixed(1) + '</span>'; };
    var html = '<div class="stat-grid bal-kpis">' + '<div class="stat-tile"><b>' + f1(prog) + delta(prog, 1) + '</b><span>Progress</span></div><div class="stat-tile"><b style="color:#B57F0E">' + f1(joy) + delta(joy, 2) + '</b><span>Joy</span></div><div class="stat-tile"><b style="color:var(--urgent)">' + risk + '</b><span>Gap 3+</span></div></div>';
    html += section('Wheel of life') + '<p class="muted small">Fill: how far you are. Dark arc: how important. Centre: average joy. Tap an area to rate it.</p><div class="card pad bal-wrap">' + wheelSvg() + '</div>';
    var weak = -1; BAL_LEVELS.some(function (l, i) { var v = levelScore(l); if (v != null && v < 6) { weak = i; return true; } return false; });
    var rated = BAL_LEVELS.some(function (l) { return levelScore(l) != null; });
    html += section('Needs pyramid') + '<div class="card pad bal-wrap">' + pyramidSvg() + '<p class="small bal-note">' + (!rated ? 'Rate your areas and the pyramid shows which level to start with.' : weak >= 0 ? 'Start with <b>' + (weak + 1) + '. ' + esc(BAL_LEVELS[weak][0]) + '</b> (' + f1(levelScore(BAL_LEVELS[weak])) + '): the lowest level below 6.' : 'Every rated level is 6 or higher. The biggest gaps on the wheel come first.') + '</p></div>';
    html += section('Trend', null, '<button class="link-btn" data-act="balSnap">Save snapshot</button>') + '<div class="card pad">' + trendSvg() + '<p class="muted small">' + (last ? 'Last snapshot: ' + esc(fmtDate(last.d, { full: true })) : 'No snapshots yet') + '</p></div>';
    var qf = quarterFocus();
    html += section('Quarter focus', qf.length + '/3') + (qf.length ? '<div class="list">' + qf.map(function (x) { return '<button class="area-row" data-act="balOpenArea" data-id="' + esc(x.a.id) + '"><span class="ar-name">' + BAL_KINDS[x.it.k][0] + ' ' + esc(x.it.t) + '</span><span class="muted small">' + esc(x.a.name) + '</span></button>'; }).join('') + '</div>' : '<div class="empty">Open an area and star ☆ up to three goals or projects.</div>');
    html += section('Principles', db.principles.length) + '<div class="list bal-pr">' + db.principles.map(function (p) { return '<div class="bal-pr-row"><span>' + esc(p.text) + '</span><button class="icon-btn small-x" data-act="balDelPrinciple" data-id="' + esc(p.id) + '" aria-label="Delete">×</button></div>'; }).join('') + '</div>' +
      '<form class="quick-add bal-add" data-form="balPrinciple" novalidate><input name="t" class="qa-in" placeholder="New principle" aria-label="New principle" autocomplete="off"><button type="submit" class="qa-add">Add</button></form>';
    return html;
  }
  function dots(id, k, v) { var h = '<div class="bal-dots ' + k + '" role="group">'; for (var i = 1; i <= 10; i++) h += '<button type="button" data-act="balRate" data-id="' + esc(id) + '" data-k="' + k + '" data-v="' + i + '" class="' + (v != null && i <= v ? 'on' : '') + '" aria-pressed="' + (v === i) + '">' + i + '</button>'; return h + '</div>'; }
  function balAreasHtml() {
    return '<div class="list bal-areas">' + balAreas().map(function (a, i) {
      var b = balPeek(a.id), open = ui.balOpen === a.id, risk = isRiskA(a.id);
      var row = '<button class="bal-head" data-act="balToggle" data-id="' + esc(a.id) + '" aria-expanded="' + open + '"><span class="bal-sw" style="background:' + colorOf(i) + '"></span><span class="bal-nm">' + esc(a.name) + '<span class="muted small">' + esc(a.desc || '') + '</span></span><span class="bal-nums' + (risk ? ' risk' : '') + '">' + (b.prog == null && b.imp == null ? 'not rated' : '<b>' + (b.prog == null ? '–' : b.prog) + '</b> of ' + (b.imp == null ? '–' : b.imp) + (b.joy != null ? ' · joy ' + b.joy : '')) + '</span>' +
        '<span class="bal-meter"><i style="width:' + ((b.prog || 0) * 10) + '%;background:' + colorOf(i) + '"></i>' + (b.imp != null ? '<em style="left:' + b.imp * 10 + '%"></em>' : '') + '</span></button>';
      if (!open) return '<div class="bal-area">' + row + '</div>';
      var body = '<div class="bal-body">' +
        '<div class="bal-l">How important <span>' + (b.imp == null ? '—' : b.imp) + '</span></div>' + dots(a.id, 'imp', b.imp) +
        '<div class="bal-l">How far you are <span>' + (b.prog == null ? '—' : b.prog) + '</span></div>' + dots(a.id, 'prog', b.prog) +
        '<div class="bal-l">How much joy <span>' + (b.joy == null ? '—' : b.joy) + '</span></div>' + dots(a.id, 'joy', b.joy) +
        balAreaTrend(a.id) +
        '<label class="field"><span>Result so far</span><textarea data-bal-field="result" data-id="' + esc(a.id) + '" rows="2" placeholder="What you have achieved">' + esc(b.result || '') + '</textarea></label>' +
        '<label class="field"><span>Next step</span><textarea data-bal-field="next" data-id="' + esc(a.id) + '" rows="2" placeholder="One concrete next step">' + esc(b.next || '') + '</textarea></label>' +
        '<div class="field"><span class="bal-sub">Goals, projects, habits, wishes</span>' + balItemsHtml(a.id) +
        '<form class="bal-item-add" data-form="balItem" data-id="' + esc(a.id) + '" novalidate><select name="k" aria-label="Kind">' + BAL_ORDER.map(function (k) { return '<option value="' + k + '">' + BAL_KINDS[k][0] + ' ' + BAL_KINDS[k][1] + '</option>'; }).join('') + '</select><input name="t" placeholder="Add" aria-label="New item" autocomplete="off"><button type="submit" class="tiny-btn">+</button></form></div>' +
        '<div class="btn-row"><button type="button" class="tiny-btn" data-act="balCoachArea" data-id="' + esc(a.id) + '">Talk it through with the coach</button><button type="button" class="tiny-btn" data-go="sphere_' + esc(a.id) + '">Tasks & notes in this area</button></div></div>';
      return '<div class="bal-area open">' + row + body + '</div>';
    }).join('') + '</div><p class="muted small">Areas come from your life areas (Lists, tags & layout → Areas): rename or add them there.</p>';
  }
  function balAreaTrend(id) {
    var last = db.balanceSnaps[db.balanceSnaps.length - 1], cur = balPeek(id).prog;
    if (!last || !last.s || !last.s[id] || last.s[id][1] == null || cur == null) return '';
    var d = cur - last.s[id][1];
    return '<p class="muted small">Since the last snapshot (' + esc(fmtDate(last.d)) + '): ' + (d > 0 ? '+' + d : d === 0 ? 'no change' : d) + '</p>';
  }
  function balItemsHtml(id) {
    var items = balPeek(id).items, h = '';
    BAL_ORDER.forEach(function (k) {
      var xs = items.filter(function (it) { return it.k === k; }); if (!xs.length) return;
      h += '<div class="bal-ik">' + BAL_KINDS[k][1] + '</div>' + xs.map(function (it) {
        var gp = k === 'g' || k === 'p';
        return '<div class="bal-it' + (it.done ? ' done' : '') + '">' + (gp ? '<input type="checkbox" data-bal-done="' + esc(it.id) + '" data-id="' + esc(id) + '"' + (it.done ? ' checked' : '') + ' aria-label="Done">' : '<span class="bal-ic">' + BAL_KINDS[k][0] + '</span>') +
          '<span class="bal-t">' + (gp ? BAL_KINDS[k][0] + ' ' : '') + esc(it.t) + '</span>' + (gp ? '<button type="button" class="bal-star' + (it.focus ? ' on' : '') + '" data-act="balStar" data-id="' + esc(id) + '" data-item="' + esc(it.id) + '" aria-label="Quarter focus">' + (it.focus ? '★' : '☆') + '</button>' : '') +
          '<button type="button" class="icon-btn small-x" data-act="balDelItem" data-id="' + esc(id) + '" data-item="' + esc(it.id) + '" aria-label="Delete">×</button></div>';
      }).join('');
    });
    return h || '<p class="muted small">Nothing yet. Add a goal, project, habit or wish.</p>';
  }

  /* ---------- actions ---------- */
  actions.balOpenArea = function (el) { ui.balTab = 'areas'; ui.balOpen = el.dataset.id; if (ui.route.name !== 'balance') go('balance'); else render(); setTimeout(function () { var x = $('.bal-area.open'); if (x) x.scrollIntoView({ block: 'start' }); }, 30); };
  actions.balToggle = function (el) { ui.balOpen = ui.balOpen === el.dataset.id ? '' : el.dataset.id; render(); };
  actions.balRate = function (el) { var b = balOf(el.dataset.id), k = el.dataset.k, v = +el.dataset.v; b[k] = b[k] === v ? null : v; save(); render(); };
  actions.balStar = function (el) {
    var b = balOf(el.dataset.id), it = byId(b.items, el.dataset.item); if (!it) return;
    if (!it.focus && quarterFocus().length >= 3) { toast('Quarter focus holds up to 3 items'); return; }
    it.focus = !it.focus; save(); render();
  };
  actions.balDelItem = function (el) {
    var b = balOf(el.dataset.id), i = b.items.map(function (x) { return x.id; }).indexOf(el.dataset.item); if (i < 0) return;
    var old = b.items.splice(i, 1)[0]; save(); render();
    toast('Deleted', 'Undo', function () { balOf(el.dataset.id).items.splice(i, 0, old); save(); render(); });
  };
  submitters.balItem = function (form) { var t = val(form, 't'); if (!t) return; balOf(form.dataset.id).items.push({ id: 'bi_' + uid(), k: form.elements.k.value, t: t.slice(0, 200) }); save(); render(); var i = $('form[data-form=balItem] input[name=t]'); if (i) i.focus(); };
  submitters.balPrinciple = function (form) { var t = val(form, 't'); if (!t) return; db.principles.push({ id: 'pr_' + uid(), text: t.slice(0, 200) }); save(); render(); };
  actions.balDelPrinciple = function (el) { var i = db.principles.map(function (x) { return x.id; }).indexOf(el.dataset.id); if (i < 0) return; var old = db.principles.splice(i, 1)[0]; save(); render(); toast('Deleted', 'Undo', function () { db.principles.splice(i, 0, old); save(); render(); }); };
  actions.balSnap = function () {
    var s = {}; balAreas().forEach(function (a) { var b = balPeek(a.id); if (b.imp != null || b.prog != null || b.joy != null) s[a.id] = [b.imp, b.prog, b.joy]; });
    if (!Object.keys(s).length) { toast('Rate at least one area first'); return; }
    var d = today(); db.balanceSnaps = db.balanceSnaps.filter(function (x) { return x.d !== d; }); db.balanceSnaps.push({ id: 'bs_' + d, d: d, s: s });
    save(); render(); toast('Snapshot saved');
  };
  var balTimer = 0;
  document.addEventListener('input', function (e) {
    var f = e.target.dataset && e.target.dataset.balField; if (!f) return;
    balOf(e.target.dataset.id)[f] = e.target.value; clearTimeout(balTimer); balTimer = setTimeout(save, 400);
  });
  document.addEventListener('change', function (e) {
    var id = e.target.dataset && e.target.dataset.balDone; if (!id) return;
    var it = byId(balOf(e.target.dataset.id).items, id); if (it) { it.done = e.target.checked; if (it.done) it.focus = false; save(); render(); }
  });

  /* ---------- coach: the AI assistant with the balance data ---------- */
  var BAL_STARTERS = {
    survey: 'Walk me through my life areas one at a time: ask what changed, help me rate importance, progress and joy honestly, and agree a result and one next step. Start with the lowest weak level of the pyramid or an unrated area.',
    week: 'Weekly review of my life balance: what worked, what did not, where I lost energy, and what to focus on next week.',
    today: 'Help me pick 1–3 most important things for today, given my quarter focus, the pyramid and the biggest gaps.',
    quarter: 'Help me choose the 3 main goals or projects for the next quarter.',
    stuck: 'I feel stuck and keep postponing things. Help me find what is in the way and get moving.'
  };
  function balCoachOpen() {
    ui.balTab = 'overview';
    openSheet('Coach', '<div class="bal-coach"><p class="muted small">The coach is the AI assistant: it sees your areas, ratings, goals, projects, habits, principles, pyramid and snapshots, plus your tasks. Pick a topic:</p>' +
      [['survey', 'Survey my life areas'], ['week', 'Weekly review'], ['today', 'What to do today'], ['quarter', 'Quarter focus'], ['stuck', 'I’m stuck']].map(function (s) { return '<button type="button" class="btn ghost block" data-act="balCoach" data-p="' + s[0] + '">' + esc(s[1]) + '</button>'; }).join('') +
      '<button type="button" class="link-btn" data-go="ai">Open the chat</button></div>');
  }
  actions.balCoach = function (el) { var p = BAL_STARTERS[el.dataset.p]; closeSheet(true); go('ai'); if (!aiReady()) { toast('Add your API key first'); return; } aiSend(p); };
  actions.balCoachArea = function (el) { var a = byId(db.spheres, el.dataset.id); go('ai'); if (!aiReady()) { toast('Add your API key first'); return; } aiSend('Let’s go through my life area “' + (a ? a.name : '') + '”: where I am, what is in the way, and one next step.'); };
  var _aiContext118 = aiContext;
  aiContext = function () {
    var base = _aiContext118(), A = balAreas();
    if (!db.balance.length && !db.principles.length) return base;
    var lines = ['', 'Life balance (each area rated 1–10: importance, progress, joy; a gap of importance − progress ≥ 3 is a risk; Peace of mind is the foundation; work bottom-up through the needs pyramid; the user values joy most):'];
    A.forEach(function (a) {
      var b = balPeek(a.id); if (b.imp == null && b.prog == null && b.joy == null && !b.items.length && !b.result && !b.next) return;
      lines.push('- ' + a.name + ': importance ' + (b.imp == null ? '?' : b.imp) + ', progress ' + (b.prog == null ? '?' : b.prog) + ', joy ' + (b.joy == null ? '?' : b.joy) + (b.result ? '; result: ' + b.result : '') + (b.next ? '; next: ' + b.next : '') +
        (b.items.length ? '; items: ' + b.items.map(function (it) { return BAL_KINDS[it.k][1].toLowerCase() + ': ' + it.t + (it.done ? ' (done)' : '') + (it.focus ? ' (quarter focus)' : ''); }).join('; ') : ''));
    });
    lines.push('Needs pyramid: ' + BAL_LEVELS.map(function (l, i) { return (i + 1) + '. ' + l[0] + ' ' + f1(levelScore(l)); }).join('; '));
    if (db.principles.length) lines.push('Principles: ' + db.principles.map(function (p) { return p.text; }).join('; '));
    if (db.balanceSnaps.length) lines.push('Snapshots (date: avg progress / avg joy): ' + db.balanceSnaps.slice(-6).map(function (s) { return s.d + ': ' + f1(snapAvg(s, 1)) + ' / ' + f1(snapAvg(s, 2)); }).join('; '));
    return base + lines.join('\n');
  };
  /* Home: a Life balance shortcut; the area page shows its rating */
  HB_ROUTE.balance = 'balance';
  var _sphere118 = sphereScreen;
  sphereScreen = function (id) {
    var h = _sphere118(id), b = balPeek(id);
    var card = '<button class="card pad bal-mini" data-act="balOpenArea" data-id="' + esc(id) + '"><span>Importance <b>' + (b.imp == null ? '–' : b.imp) + '</b></span><span>Progress <b>' + (b.prog == null ? '–' : b.prog) + '</b></span><span>Joy <b>' + (b.joy == null ? '–' : b.joy) + '</b></span><span class="link-btn">Rate</span></button>';
    var i = h.indexOf('<div class="section">'); return i >= 0 ? h.slice(0, i) + card + h.slice(i) : h + card;
  };
  if (db) syncMeta(db);

  /* ---------- v1.18: Russian interface (Settings → Display → Language); your own text is never translated ---------- */
  var RU = {
    'Text, photos, links': 'Текст, фото, ссылки', 'Tasks you do again and again': 'Дела, которые повторяются', 'Theme, widgets, personal': 'Тема, виджеты, личное', 'Plans, priorities, research': 'Планы, приоритеты, поиск',
    'Nothing due': 'Сроков нет', 'Nothing overdue': 'Просроченных нет', 'Health, family, business, wealth…': 'Здоровье, семья, бизнес, капитал…', 'Wheel, pyramid, coach': 'Колесо, пирамида, коуч', 'Daily check-offs': 'Отметки каждый день',
    'Mood and notes for each day': 'Настроение и записи за день', '80 years × 52 weeks': '80 лет × 52 недели', 'People to keep in touch with': 'С кем быть на связи', 'Trips and checklists': 'Поездки и чек-листы',
    'Countries, US parks, top places': 'Страны, парки США, лучшие места', 'Quick links': 'Быстрые ссылки', 'Movies, books, talks, music': 'Фильмы, книги, лекции, музыка', 'Where to check messages': 'Где проверять сообщения',
    'Your accounts and links': 'Ваши аккаунты и ссылки', 'Logins · documents · cards': 'Логины · документы · карты', 'Text to copy in one tap': 'Текст для копирования в одно касание', 'Earned, spent, balance, net worth': 'Доходы, расходы, баланс, капитал',
    'Planned big buys': 'Запланированные крупные покупки', 'Shopping, groceries, packing': 'Покупки, продукты, сборы', 'Every feature, in Russian': 'Все функции, по-русски', 'Lists, statuses, tags, Home, menu': 'Листы, статусы, теги, главная, меню',
    'Ideas for the next update': 'Идеи для следующего обновления', 'Sign in and sync': 'Вход и синхронизация', 'Tasks that repeat': 'Повторяющиеся задачи', 'Tasks you do again and again ': 'Дела, которые повторяются',
    'Back': 'Назад', 'Home': 'Главная', 'Now': 'Сейчас', 'Add task': 'Добавить задачу', 'Add': 'Добавить', 'Today': 'Сегодня', 'Tomorrow': 'Завтра', 'Weekend': 'Выходные', 'Next week': 'След. неделя', '❗ ASAP': '❗ ASAP',
    'Past due': 'Просрочено', 'Move all to': 'Перенести всё на', 'Urgent': 'Срочно', 'High': 'Высокий', 'Medium': 'Средний', 'Low': 'Низкий', 'Search & assistant': 'Поиск и ассистент', 'World clocks': 'Часы',
    'Weather & rates': 'Погода и курсы', 'Weather · sun · traffic': 'Погода · солнце · пробки', 'Tap to use location': 'Нажмите, чтобы определить место', 'offline': 'нет сети', 'Converter': 'Конвертер', 'Calculator': 'Калькулятор', 'Tap to open': 'Открыть',
    'Today’s focus': 'Фокус на сегодня', 'ASAP': 'ASAP', 'Lists': 'Листы', 'Inbox': 'Входящие', 'This week': 'Эта неделя', 'This month': 'Этот месяц', 'Most important': 'Самое важное', 'Anytime': 'Когда-нибудь скоро', 'Someday': 'Когда-нибудь',
    'Backlog': 'Бэклог', 'Ideas': 'Идеи', 'Follow-up': 'Ждёт ответа', 'Delegated': 'Поручено', 'Paused': 'На паузе', 'Done': 'Готово', 'All': 'Все', 'Stats': 'Статистика', 'Open': 'Открыть', 'Closed today': 'Закрыто сегодня',
    'Notes': 'Заметки', '+ New': '+ Новая', 'See all': 'Все', 'Time left': 'Осталось времени', 'Whole life': 'Вся жизнь', 'Day': 'День', 'Week': 'Неделя', 'Month': 'Месяц', 'Year': 'Год', 'Set your birth date': 'Укажите дату рождения',
    'Safe': 'Сейф', 'Not set up': 'Не настроен', '+ Add': '+ Добавить', 'Money': 'Деньги', 'Show': 'Показать', 'Hide': 'Скрыть', 'Earned this month': 'Заработано в этом месяце', 'Spent this month': 'Потрачено в этом месяце',
    '+ Add your accounts to track net worth': '+ Добавьте счета, чтобы видеть капитал', 'Shortcuts': 'Ярлыки', 'Edit': 'Изменить', 'All tasks': 'Все задачи', 'Most important & Urgent': 'Важное и срочное', 'Upcoming': 'Предстоящие',
    'Deadlines': 'Дедлайны', 'Repeating tasks': 'Повторяющиеся задачи', 'Logbook': 'Журнал выполненного', 'Archive': 'Архив', 'Search': 'Поиск', 'Calendar': 'Календарь', 'Kanban': 'Канбан', 'Types': 'Типы', 'Projects': 'Проекты',
    'Areas': 'Сферы', 'Life balance': 'Баланс жизни', 'Habits': 'Привычки', 'Journal': 'Дневник', 'Friends': 'Друзья', 'Travel': 'Путешествия', 'Places visited': 'Где я был', 'Bookmarks': 'Закладки', 'Watch': 'Смотреть',
    'Message inboxes': 'Где проверять сообщения', 'My social media': 'Мои соцсети', 'Safe Storage': 'Сейф', 'Copy-paste data': 'Данные для копирования', 'Major Purchases': 'Крупные покупки', 'Shopping lists': 'Списки покупок',
    'Settings': 'Настройки', 'What Focus can do': 'Что умеет Focus', 'Lists, tags & layout': 'Листы, теги и вид', 'Feature requests': 'Пожелания', 'Cloud & account': 'Облако и аккаунт', 'Readme mindset': 'Мои принципы на день',
    '+ Write': '+ Написать', 'My priorities': 'Мои приоритеты', 'How was today?': 'Как прошёл день?', 'Awful': 'Ужасно', 'Bad': 'Плохо', 'Okay': 'Нормально', 'Good': 'Хорошо', 'Great': 'Отлично', '+ Add a note': '+ Добавить запись',
    'Free text': 'Свободный текст', 'Copy': 'Копировать', '→ Note': '→ Заметка', '→ Tasks': '→ Задачи', 'Clear': 'Очистить', 'Reset Home': 'Сбросить главную', 'Show / hide sections': 'Показать / скрыть разделы',
    'Search, or tell me: task, note, expense…': 'Поиск или скажите: задача, заметка, расход…', 'Type or paste anything here. It stays until you clear it.': 'Пишите или вставляйте что угодно. Текст сохранится, пока вы его не очистите.',
    'New': 'Новое', 'Export data': 'Экспорт данных', 'Import': 'Импорт', 'Erase all data': 'Стереть все данные', 'New tasks land here. Add section lines to group them.': 'Сюда попадают новые задачи. Разделители помогают их группировать.',
    '+ Task': '+ Задача', '+ Section line': '+ Разделитель', 'Overdue': 'Просрочено', 'Due today': 'Сегодня срок', 'Next 14 days': 'Ближайшие 14 дней', 'Nothing scheduled in the next two weeks.': 'На две недели ничего не запланировано.',
    'Active tasks with no date.': 'Активные задачи без даты.', 'Ideas and tasks for later.': 'Идеи и задачи на потом.', 'Nothing parked for someday.': 'Ничего не отложено.', 'Completed tasks. Tap the box to restore.': 'Выполненные задачи. Нажмите на галочку, чтобы вернуть.',
    'Search completed tasks': 'Поиск по выполненным', 'Drag ⋮⋮ onto another day to move a task.': 'Перетащите ⋮⋮ на другой день, чтобы перенести задачу.', 'Day view': 'День', 'Status': 'Статус', 'Priority': 'Приоритет', 'List': 'Лист',
    'Type': 'Тип', 'Area': 'Сфера', 'Project': 'Проект', 'Location': 'Место', 'Not started': 'Не начато', 'In progress': 'В работе', 'Personal': 'Личное', 'Business': 'Бизнес', '+ New area': '+ Новая область', '+ Note': '+ Заметка',
    'My order': 'Мой порядок', 'Recently edited': 'Недавно изменённые', 'All notes': 'Все заметки', 'Search notes': 'Поиск по заметкам', 'Income & Expenses': 'Доходы и расходы', 'My balance': 'Мой баланс', 'Add Income': 'Добавить доход',
    'Add Expense': 'Добавить расход', 'Records': 'Записи', 'No records in this period.': 'За этот период записей нет.', '+ Add purchase': '+ Добавить покупку', 'No purchases planned yet.': 'Покупок пока нет.', 'Every open task marked Urgent.': 'Все открытые срочные задачи.',
    'Tasks waiting on someone else.': 'Задачи, которые ждут кого-то другого.', 'Nothing to follow up on.': 'Ничего не ждёт ответа.', 'Tasks handed to assistants.': 'Задачи, поручённые помощникам.', 'Assistant': 'Ассистент', 'AI assistant': 'AI-ассистент',
    'Personal assistant': 'Личный помощник', 'Business assistant': 'Бизнес-помощник', 'Manage assistants in Settings': 'Помощники настраиваются в Настройках', 'Search bookmarks': 'Поиск по закладкам', 'Saved automatically on this device.': 'Сохраняется автоматически на этом устройстве.',
    'Lists, statuses, tags, Home tiles and menu': 'Листы, статусы, теги, плитки и меню', 'App version': 'Версия приложения', 'Simple mode': 'Простой режим', 'Full menu': 'Полное меню', 'Home sections: show / hide': 'Разделы главной: показать / скрыть',
    'Display': 'Экран', 'Compact layout': 'Компактный вид', 'Smaller text and tighter rows, more on screen': 'Мельче текст и плотнее строки, больше данных на экране', 'Text size': 'Размер текста', 'Normal': 'Обычный', 'Small': 'Мелкий',
    'Language': 'Язык', 'Cloud': 'Облако', 'Cloud sync': 'Синхронизация', 'Off: data only on this device': 'Выключена: данные только на этом устройстве', 'Sign in': 'Войти', 'Birth date': 'Дата рождения', 'Appearance': 'Оформление', 'Theme': 'Тема',
    'Match iPhone': 'Как на iPhone', 'Light': 'Светлая', 'Dark': 'Тёмная', 'Start screen': 'Стартовый экран', 'Home widgets': 'Виджеты главной', 'City clocks': 'Часы городов', 'Main currency': 'Основная валюта', 'Live exchange rates': 'Курсы онлайн',
    'Update now': 'Обновить', 'Voice input': 'Голосовой ввод', 'Dictation language': 'Язык диктовки', 'Safe password': 'Пароль сейфа', 'Set': 'Задать', 'Ask for PIN again': 'Спрашивать PIN снова', 'Only when the app restarts': 'Только при перезапуске',
    'After 5 min idle': 'Через 5 минут бездействия', 'After 15 min idle': 'Через 15 минут бездействия', 'Turn on': 'Включить', 'Turn off': 'Выключить', 'Change PIN': 'Сменить PIN', 'Assistants': 'Помощники', 'Names': 'Имена', 'Organize': 'Организация', 'Manage': 'Управление',
    'Data': 'Данные', 'Export': 'Экспорт', '+ Habit': '+ Привычка', 'Tap a day to mark it done.': 'Нажмите на день, чтобы отметить.', 'No paused tasks.': 'Задач на паузе нет.', 'Travel planner': 'Путешествия', '+ Trip': '+ Поездка', '+ Friend': '+ Друг',
    'People to keep in touch with regularly.': 'Люди, с которыми важно быть на связи.', 'Watch · Read · Listen': 'Смотреть · Читать · Слушать', 'To do': 'К выполнению', 'Movie': 'Фильм', 'Series': 'Сериал', 'Book': 'Книга', 'Lecture': 'Лекция', 'Music': 'Музыка', 'Podcast': 'Подкаст',
    'Nothing here yet.': 'Пока пусто.', 'Title or paste a link': 'Название или ссылка', 'Sync your data to every device.': 'Синхронизация на всех устройствах.', 'Email code': 'Код на почту', 'Password': 'Пароль', 'Email me a code': 'Прислать код на почту',
    'Tasks with a hard due date, nearest first.': 'Задачи с жёстким сроком, ближайшие сверху.', 'How each day went.': 'Как прошёл каждый день.', 'Search everything': 'Искать везде', 'Everything that repeats, by how often.': 'Всё, что повторяется, по частоте.',
    'Every day': 'Каждый день', 'Every week': 'Каждую неделю', 'Every month': 'Каждый месяц', 'Every year': 'Каждый год', 'Save': 'Сохранить', 'Drop a task here': 'Перетащите задачу сюда', 'Nothing archived.': 'Архив пуст.', 'Statuses': 'Статусы', 'Tags': 'Теги',
    'Priorities': 'Приоритеты', 'Locations': 'Места', 'Delegated to': 'Кому поручено', 'Home tiles': 'Плитки главной', 'Reset': 'Сбросить', 'Menu': 'Меню', 'Tasks': 'Задачи', 'Views': 'Виды', 'Areas & projects': 'Области и проекты', 'Types & projects': 'Типы и проекты',
    'Life': 'Жизнь', 'Knowledge': 'Знания', 'Vault': 'Хранилище', 'App': 'Приложение', 'All sections': 'Все разделы', 'Edit menu order': 'Изменить порядок меню', 'Find': 'Найти', 'Shopping': 'Покупки', 'Groceries': 'Продукты', 'Travel packing': 'Сборы в поездку',
    'New idea': 'Новая идея', 'Duplicate': 'Дублировать', 'Delete': 'Удалить', 'Cancel': 'Отмена', 'Undo': 'Отменить', 'Close': 'Закрыть', 'Title': 'Название', 'Task title': 'Название задачи', 'Description': 'Описание', 'Date': 'Дата', 'Time': 'Время', 'Repeat': 'Повтор',
    'Subtasks': 'Подзадачи', 'Photos': 'Фото', 'Links': 'Ссылки', 'More fields': 'Ещё поля', 'Edit task': 'Изменить задачу', 'New task': 'Новая задача', 'Mark as done': 'Отметить выполненной', 'Mark as not done': 'Вернуть в работу', 'Research this task with AI': 'Разобрать задачу с AI',
    'Hard deadline': 'Жёсткий срок', 'No date': 'Без даты', 'Pick a date…': 'Выбрать дату…', 'When': 'Когда', 'Move to': 'Перенести в', 'Open task': 'Открыть задачу', 'Overview': 'Обзор', 'Coach': 'Коуч', 'Wheel of life': 'Колесо жизни', 'Needs pyramid': 'Пирамида потребностей',
    'Trend': 'Динамика', 'Save snapshot': 'Сохранить срез', 'Quarter focus': 'Фокус квартала', 'Principles': 'Принципы', 'New principle': 'Новый принцип', 'Progress': 'Прогресс', 'Joy': 'Радость', 'Gap 3+': 'Разрыв 3+', 'How important': 'Насколько важно',
    'How far you are': 'Насколько продвинулся', 'How much joy': 'Сколько радости', 'Result so far': 'Результат', 'Next step': 'Следующий шаг', 'Goals': 'Цели', 'Quit': 'Отказаться', 'Build': 'Приобрести', 'Wishlist': 'Вишлист', 'not rated': 'не оценено',
    'Talk it through with the coach': 'Разобрать с коучем', 'Tasks & notes in this area': 'Задачи и заметки сферы', 'Goals, projects, habits, wishes': 'Цели, проекты, привычки, желания', 'Survey my life areas': 'Опрос по сферам', 'Weekly review': 'Разбор недели',
    'What to do today': 'Что делать сегодня', 'I’m stuck': 'Я буксую', 'Open the chat': 'Открыть чат', 'Rate each area: how important, how far you are, how much joy it brings': 'Оцените каждую сферу: важность, продвижение и радость',
    'Open tasks': 'Открытых задач', 'Closed all time': 'Закрыто всего', 'Streak': 'Серия', 'Last 14 days': 'Последние 14 дней', 'Closed by area': 'Закрыто по сферам', 'Closed by project': 'Закрыто по проектам', 'Closed by priority': 'Закрыто по приоритетам',
    'How many tasks you close': 'Сколько задач вы закрываете', 'Units': 'Единицы', 'Currency': 'Валюта', 'Amount': 'Сумма', 'From': 'Из', 'To': 'В', '⇄ Swap': '⇄ Поменять', 'Length': 'Длина', 'Weight': 'Вес', 'Temperature': 'Температура', 'Volume': 'Объём',
    'Speed': 'Скорость', 'Home sections': 'Разделы главной', 'Show all': 'Показать все', 'Show the full app': 'Показать всё приложение', 'Full app (all sections)': 'Полное приложение (все разделы)', 'Nothing overdue.': 'Просроченных нет.',
    'No notes yet.': 'Заметок пока нет.', 'Bold': 'Жирный', 'Italic': 'Курсив', 'Strikethrough': 'Зачёркнутый', 'Heading': 'Заголовок', 'Bulleted list': 'Маркированный список', 'Numbered list': 'Нумерованный список', 'Table': 'Таблица',
    'New table': 'Новая таблица', 'Edit table': 'Изменить таблицу', 'First row is a header': 'Первая строка — заголовок', '+ Row': '+ Строка', '+ Column': '+ Столбец', '− Row': '− Строка', '− Column': '− Столбец', 'Delete table': 'Удалить таблицу',
    'Dictate': 'Диктовка', 'Photo': 'Фото', 'Link': 'Ссылка', 'Checklist': 'Чек-лист', 'Pin': 'Закрепить', 'Unpin': 'Открепить', 'Lines → tasks': 'Строки → задачи', 'Start writing… Paste a picture or a link here too.': 'Начните писать… Сюда можно вставить картинку или ссылку.',
    'Saved automatically': 'Сохраняется автоматически', 'No type': 'Без типа', 'No area': 'Без сферы', 'No project': 'Без проекта', 'Plan my day': 'Спланировать день', 'What matters most now?': 'Что сейчас важнее всего?', 'Ask me questions': 'Задай мне вопросы'
  };
  var RU_DOW = { Mon: 'Пн', Tue: 'Вт', Wed: 'Ср', Thu: 'Чт', Fri: 'Пт', Sat: 'Сб', Sun: 'Вс' };
  var RU_MON = { Jan: 'янв', Feb: 'фев', Mar: 'мар', Apr: 'апр', May: 'мая', Jun: 'июн', Jul: 'июл', Aug: 'авг', Sep: 'сен', Oct: 'окт', Nov: 'ноя', Dec: 'дек' };
  var RU_RX = [
    [/^Add to (.+)$/, function (m) { return 'Добавить в ' + tr1(m[1]); }],
    [/^Show all \((\d+)\)$/, function (m) { return 'Показать все (' + m[1] + ')'; }],
    [/^(\d+) open tasks?$/, function (m) { return m[1] + ' ' + ruPlural(+m[1], 'открытая задача', 'открытые задачи', 'открытых задач'); }],
    [/^Version (.+)$/, function (m) { return 'Версия ' + m[1].replace('data on this device', 'данные на этом устройстве').replace('cloud sync on', 'синхронизация включена'); }],
    [/^Delegate to (.+)$/, function (m) { return 'Поручить: ' + tr1(m[1]); }],
    [/^Nothing delegated to (.+)\.$/, function (m) { return 'Ничего не поручено: ' + tr1(m[1]) + '.'; }],
    [/^Done (Today|Yesterday)$/, function (m) { return 'Выполнено ' + (m[1] === 'Today' ? 'сегодня' : 'вчера'); }],
    [/^(\d+) closed today$/, function (m) { return 'закрыто сегодня: ' + m[1]; }],
    [/^(\d+) overdue$/, function (m) { return 'просрочено: ' + m[1]; }],
    [/^Next one (.+)$/, function (m) { return 'Ближайший ' + m[1].replace('today', 'сегодня').replace('tomorrow', 'завтра').replace(/in (\d+) days?/, 'через $1 дн.'); }],
    [/^(\d+) tasks? that come back$/, function (m) { return m[1] + ' повторяющихся'; }],
    [/^(\d+) areas? with a gap of 3\+$/, function (m) { return 'сфер с разрывом 3+: ' + m[1]; }],
    [/^Moved to (.+)$/, function (m) { return 'Перенесено: ' + tr1(m[1]); }],
    [/^(Added|Saved|Deleted|Copied|Cleared)$/, function (m) { return { Added: 'Добавлено', Saved: 'Сохранено', Deleted: 'Удалено', Copied: 'Скопировано', Cleared: 'Очищено' }[m[1]]; }],
    [/^((Mon|Tue|Wed|Thu|Fri|Sat|Sun),? )?(Jan|Feb|Mar|Apr|May|Jun|Jul|Aug|Sep|Oct|Nov|Dec) (\d{1,2})(, (\d{4}))?( · (\d\d:\d\d))?$/, function (m) { return (m[2] ? RU_DOW[m[2]] + ', ' : '') + m[4] + ' ' + RU_MON[m[3]] + (m[6] ? ' ' + m[6] : '') + (m[8] ? ' · ' + m[8] : ''); }],
    [/^(Mon|Tue|Wed|Thu|Fri|Sat|Sun) (\d{1,2})$/, function (m) { return RU_DOW[m[1]] + ' ' + m[2]; }]
  ];
  function ruPlural(n, one, few, many) { var a = n % 10, b = n % 100; return a === 1 && b !== 11 ? one : a >= 2 && a <= 4 && (b < 12 || b > 14) ? few : many; }
  function tr1(s) {
    if (RU[s]) return RU[s];
    for (var i = 0; i < RU_RX.length; i++) { var m = s.match(RU_RX[i][0]); if (m) return RU_RX[i][1](m); }
    return s;
  }
  function trText(v) {
    var t = v.trim(); if (!t || !/[A-Za-z]/.test(t)) return v;
    var r = tr1(t); return r === t ? v : v.replace(t, r);
  }
  var NO_TR = '.task-title, .now-title, .fc-title, .ar-name, .rich-view, .title-in, textarea, input, .snip-val, .bal-t, .bal-pr-row, .ai-msg, .scratch, .bal-nm, [data-no-tr], .search-hit .t, .item-card h3, .note-view, .chip.tag';
  function langRu() { return db && db.settings && db.settings.lang === 'ru'; }
  function translateTree(root) {
    if (!langRu() || !root) return;
    if (root.nodeType === 3) { var p = root.parentElement; if (p && !p.closest(NO_TR)) { var nv = trText(root.nodeValue); if (nv !== root.nodeValue) root.nodeValue = nv; } return; }
    if (root.nodeType !== 1) return;
    var w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT), n, list = [];
    while ((n = w.nextNode())) list.push(n);
    list.forEach(function (x) { var p = x.parentElement; if (!p || p.closest(NO_TR) || p.closest('script,style')) return; var nv = trText(x.nodeValue); if (nv !== x.nodeValue) x.nodeValue = nv; });
    var els = root.querySelectorAll ? Array.prototype.slice.call(root.querySelectorAll('[placeholder],[aria-label],[title],[data-sub]')) : [];
    if (root.matches && root.matches('[placeholder],[aria-label],[title],[data-sub]')) els.push(root);
    els.forEach(function (el) { ['placeholder', 'aria-label', 'title', 'data-sub'].forEach(function (a) { var v = el.getAttribute(a); if (v) { var r = trText(v); if (r !== v) el.setAttribute(a, r); } }); });
  }
  var trObs = null;
  function applyLang() {
    var ru = langRu();
    document.documentElement.lang = ru ? 'ru' : 'en';
    if (ru && !trObs && window.MutationObserver) {
      trObs = new MutationObserver(function (muts) { muts.forEach(function (m) { if (m.type === 'characterData') translateTree(m.target); else Array.prototype.forEach.call(m.addedNodes, translateTree); }); });
      trObs.observe(document.body, { childList: true, subtree: true, characterData: true });
      translateTree(document.body);
    } else if (!ru && trObs) { trObs.disconnect(); trObs = null; }
  }
  var _render118 = render;
  render = function (rs) { _render118(rs); applyLang(); };
  var _settings118 = screens.settings;
  screens.settings = function () {
    var h = _settings118(), L = db.settings.lang === 'ru' ? 'ru' : 'en';
    var row = '<div class="set-row"><span class="set-l">Language · Язык</span><select data-chg="uiLang" data-no-tr>' + options([['en', 'English'], ['ru', 'Русский']], L) + '</select></div>';
    return h.replace('<div class="set-row"><span class="set-l">Text size</span>', row + '<div class="set-row"><span class="set-l">Text size</span>');
  };
  document.addEventListener('change', function (e) {
    if (!e.target.dataset || e.target.dataset.chg !== 'uiLang') return;
    var was = langRu(); db.settings.lang = e.target.value; save();
    if (was && !langRu()) { location.reload(); return; } /* back to English: a fresh start puts the original words back */
    render();
  });
  /* the AI assistant answers in the language you write in; tell it the interface language too */
  var _aiContext118b = aiContext;
  aiContext = function () { return _aiContext118b() + (langRu() ? '\nInterface language: Russian. Reply in Russian unless the user writes in English.' : ''); };

  /* the coach and assistant see the text of recent notes too (not only titles) */
  var _aiContext118c = aiContext;
  aiContext = function () {
    var ns = db.notes.slice().sort(function (a, b) { return (b.updatedAt || 0) - (a.updatedAt || 0); }).slice(0, 15).filter(function (n) { return String(n.body || '').trim(); });
    return _aiContext118c() + (ns.length ? '\nRecent notes (first lines): ' + ns.map(function (n) { return (n.title || 'Untitled') + ': ' + String(n.body).replace(/\s+/g, ' ').slice(0, 220); }).join(' || ') : '');
  };
  if (db) syncMeta(db);

