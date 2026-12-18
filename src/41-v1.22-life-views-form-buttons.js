  /* ================= v1.22: Whole life by weeks, months or days; Lists on Home in one row; Focus in the menu opens Home; a compact task card with buttons one under another ================= */
  APP_VERSION = '1.22.0';

  /* ---------- Whole life: weeks, months, days ---------- */
  ui.lifeView = readCache('focus.lifeView') || 'weeks';
  actions.lifeView = function (el) { ui.lifeView = el.dataset.v; writeCache('focus.lifeView', ui.lifeView); render(); };
  var LIFE_KINDS = { months: { cols: 24, perDecade: 5, unit: 'Months', per: 12 }, days: { cols: 73, perDecade: 50, unit: 'Days', per: 365.25 } };
  function lifeGridSvg(kind, lived, total) {
    var K = LIFE_KINDS[kind], cols = K.cols, L = 24, T = 6, step = 395 / cols, cell = step * 0.8, r = kind === 'days' ? 0.6 : 1.4;
    var rows = Math.ceil(total / cols), W = L + cols * step, H = T + rows * step + 2;
    lived = Math.max(0, Math.min(lived, total));
    var cr = Math.floor(lived / cols), cc = lived % cols, last = total % cols || cols;
    var fs = kind === 'days' ? 9 : 8;
    var svg = '<svg class="life-grid life-' + kind + '" viewBox="0 0 ' + W.toFixed(1) + ' ' + H.toFixed(1) + '" role="img" aria-label="Life in ' + kind + ': ' + lived + ' of ' + total + ' ' + kind + ' lived" data-lived="' + lived + '" data-total="' + total + '">' +
      '<defs><pattern id="lp-' + kind + '" x="' + L + '" y="' + T + '" width="' + step + '" height="' + step + '" patternUnits="userSpaceOnUse"><rect width="' + cell + '" height="' + cell + '" rx="' + r + '" style="fill:var(--accent)"/></pattern>' +
      '<pattern id="fp-' + kind + '" x="' + L + '" y="' + T + '" width="' + step + '" height="' + step + '" patternUnits="userSpaceOnUse"><rect width="' + cell + '" height="' + cell + '" rx="' + r + '" style="fill:var(--life-future)"/></pattern></defs>';
    for (var a = 0; a <= 80; a += 10) svg += '<text x="' + (L - 5) + '" y="' + (T + Math.min(a / 10 * K.perDecade, rows - 0.6) * step + Math.min(cell, 6) + 1).toFixed(1) + '" text-anchor="end" font-size="' + fs + '" style="fill:var(--muted)">' + a + '</text>';
    function band(fill, r0, r1) { if (r1 > r0) svg += '<rect x="' + L + '" y="' + (T + r0 * step).toFixed(2) + '" width="' + (cols * step).toFixed(2) + '" height="' + ((r1 - r0) * step).toFixed(2) + '" fill="url(#' + fill + ')"/>'; }
    function partial(fill, row, c0, c1) { if (c1 > c0) svg += '<rect x="' + (L + c0 * step).toFixed(2) + '" y="' + (T + row * step).toFixed(2) + '" width="' + ((c1 - c0) * step).toFixed(2) + '" height="' + step.toFixed(2) + '" fill="url(#' + fill + ')"/>'; }
    var done = lived >= total;
    band('lp-' + kind, 0, done ? rows - 1 : cr);
    if (done) partial('lp-' + kind, rows - 1, 0, last);
    else {
      var rowEnd = cr === rows - 1 ? last : cols;
      partial('lp-' + kind, cr, 0, cc);
      partial('fp-' + kind, cr, cc + 1, rowEnd);
      band('fp-' + kind, cr + 1, rows - 1);
      if (cr < rows - 1) partial('fp-' + kind, rows - 1, 0, last);
      var cx = L + cc * step, y = T + cr * step, big = Math.max(cell + 3, 7), off = (big - cell) / 2;
      var labelLeft = cc > cols * 0.6, lx = labelLeft ? cx - 64 : cx + 22, ly = y - 26 < 4 ? y + 18 : y - 26;
      svg += '<line x1="' + (cx + cell / 2).toFixed(1) + '" y1="' + (y + cell / 2).toFixed(1) + '" x2="' + (lx + 30) + '" y2="' + (ly + 8).toFixed(1) + '" stroke="#F5C518" stroke-width="1.2"/>' +
        '<rect x="' + lx + '" y="' + ly.toFixed(1) + '" width="60" height="16" rx="8" fill="#1a1d2b" stroke="#F5C518" stroke-width="1"/>' +
        '<text x="' + (lx + 30) + '" y="' + (ly + 11.5).toFixed(1) + '" text-anchor="middle" font-size="8.5" font-weight="700" fill="#F5C518">You are here</text>' +
        '<rect id="youAreHere" class="life-now" x="' + (cx - off).toFixed(1) + '" y="' + (y - off).toFixed(1) + '" width="' + big.toFixed(1) + '" height="' + big.toFixed(1) + '" rx="1.5" fill="#F5C518"/>';
    }
    return svg + '</svg>';
  }
  function lifeCounts(kind, birth) {
    var b = String(birth).split('-').map(Number), t = String(today()).split('-').map(Number);
    if (kind === 'months') {
      var m = (t[0] - b[0]) * 12 + (t[1] - b[1]) - (t[2] < b[2] ? 1 : 0);
      return { lived: m, total: 960 };
    }
    var start = Date.UTC(b[0], b[1] - 1, b[2]), end = Date.UTC(b[0] + 80, b[1] - 1, b[2]), now = Date.UTC(t[0], t[1] - 1, t[2]);
    return { lived: Math.floor((now - start) / 86400000), total: Math.round((end - start) / 86400000) };
  }
  var _life122 = screens.life;
  screens.life = function () {
    var html = _life122(), v = ui.lifeView, birth = db.settings.birthDate;
    var seg = '<div class="seg life-seg" role="group" aria-label="Show life in">' + [['weeks', 'Weeks'], ['months', 'Months'], ['days', 'Days']].map(function (x) {
      return '<button data-act="lifeView" data-v="' + x[0] + '" aria-pressed="' + (v === x[0]) + '">' + x[1] + '</button>';
    }).join('') + '</div>';
    var at = html.indexOf('</label>', html.indexOf('data-setting="birthDate"'));
    if (at >= 0) html = html.slice(0, at + 8) + seg + html.slice(at + 8);
    if (v === 'weeks' || !LIFE_KINDS[v] || !birth || html.indexOf('class="card life-card"') < 0) return html;
    var c = lifeCounts(v, birth); if (c.lived < 0) return html;
    var K = LIFE_KINDS[v], lived = Math.min(c.lived, c.total), pct = (lived / c.total * 100).toFixed(1);
    var sub = v === 'months' ? '80 × 12 = 960 months' : '80 years ≈ ' + c.total.toLocaleString('en-US') + ' days';
    html = html.replace('80 × 52 = 4,160 weeks', sub);
    var stats = '<div class="life-stats">' +
      '<div class="tile static"><div class="l">' + K.unit + ' lived</div><div class="n" data-k="lived">' + lived.toLocaleString('en-US') + '</div><div class="muted small">' + pct + '% of 80 years</div></div>' +
      '<div class="tile static"><div class="l">' + K.unit + ' left to 80</div><div class="n" data-k="left">' + Math.max(0, c.total - lived).toLocaleString('en-US') + '</div><div class="muted small">' + (v === 'months' ? 'Each row is 2 years' : 'Each row is 73 days, 5 rows a year') + '</div></div></div>';
    var s0 = html.indexOf('<div class="life-stats">');
    var legend = '<div class="life-legend"><span><i style="background:var(--accent)"></i>Lived</span><span><i style="background:#F5C518"></i>' + (v === 'months' ? 'This month' : 'Today') + '</span><span><i style="background:var(--life-future)"></i>Ahead</span></div>';
    return html.slice(0, s0) + stats + '<div class="card life-card">' + lifeGridSvg(v, lived, c.total) + legend + '</div>';
  };

  /* ---------- the Focus name at the top of the menu opens Home ---------- */
  var _go122 = go;
  go = function (r) { var x = _go122.apply(this, arguments); if (r === 'home') closeMenu(); return x; };


  /* ---------- a more compact task card: names inside the fields, details grouped ---------- */
  function aiPrompt(form) {
    var E = form.elements, q = String(E.title.value || '').trim(), n = String(E.notes && E.notes.value || '').trim();
    return 'Help me research this task: ' + q + (n ? '\n\n' + n.slice(0, 1200) : '');
  }
  var AI_SITES = {
    claude: function (p) { return 'https://claude.ai/new?q=' + encodeURIComponent(p); },
    gpt: function (p) { return 'https://chatgpt.com/?q=' + encodeURIComponent(p); },
    gemini: function () { return 'https://gemini.google.com/app'; },
    grok: function (p) { return 'https://grok.com/?q=' + encodeURIComponent(p); }
  };
  actions.aiStart = function (el) {
    var form = el.closest('form'), p = aiPrompt(form), k = AI_SITES[el.dataset.ai] ? el.dataset.ai : 'claude';
    try { if (navigator.clipboard) navigator.clipboard.writeText(p).catch(function () {}); } catch (e) { /* no clipboard */ }
    window.open(AI_SITES[k](p), '_blank', 'noopener');
    toast(k === 'gemini' ? 'The task is copied: paste it into Gemini, then paste the chat link here' : 'Paste the chat link here when you’re done');
  };
  function compactTaskForm(form) {
    var E = form.elements;
    form.classList.add('tf-compact');
    if (E.title) { E.title.placeholder = 'Task title'; E.title.setAttribute('aria-label', 'Task title'); }
    if (E.notes) { E.notes.placeholder = 'Description'; E.notes.setAttribute('aria-label', 'Description'); }
    if (E.aiChat) { E.aiChat.placeholder = 'AI research link (Claude, ChatGPT, Gemini, Grok)'; E.aiChat.setAttribute('aria-label', 'AI research link'); }
    /* links: the same row as subtasks */
    var lk = form.querySelector('.lk-add');
    if (lk) { lk.className = 'inline-btn lk-add'; var li = lk.querySelector('input'); if (li) li.classList.add('input'); }
    /* AI: four buttons under the link; the research button is hidden for now */
    var start = form.querySelector('.ai-start');
    if (start && !start.querySelector('[data-ai=gemini]')) {
      var openLink = start.querySelector('a');
      start.innerHTML = [['claude', 'Claude'], ['gpt', 'ChatGPT'], ['gemini', 'Gemini'], ['grok', 'Grok']].map(function (x) {
        return '<button type="button" class="tiny-btn" data-act="aiStart" data-ai="' + x[0] + '" aria-label="Ask ' + x[1] + '">' + x[1] + ' ↗</button>';
      }).join('');
      if (openLink) start.appendChild(openLink);
    }
    $all('.ai-research', form).forEach(function (b) { b.hidden = true; });
    /* details grouped in one block */
    var names = ['list', 'priority', 'location', 'area', 'project', 'sphere', 'status', 'repeat', 'delegatedTo'];
    var labs = names.map(function (n) { return E[n] && E[n].closest ? E[n].closest('label') : null; }).filter(Boolean);
    if (labs.length) {
      var group = document.createElement('div'); group.className = 'tf-group';
      var tops = labs.map(function (l) { var x = l; while (x.parentNode && x.parentNode !== form) x = x.parentNode; return x; }).filter(function (x) { return x.parentNode === form; });
      tops.sort(function (a, b) { return a.compareDocumentPosition(b) & Node.DOCUMENT_POSITION_FOLLOWING ? -1 : 1; });
      form.insertBefore(group, tops[0] || null);
      var empties = [];
      labs.forEach(function (l) { var box = l.parentNode; group.appendChild(l); if (box && box !== form && box.classList.contains('fields2')) empties.push(box); });
      empties.forEach(function (b) { if (!b.querySelector('input,select,textarea')) b.remove(); });
      if (E.location) { var ls = E.location.closest('label').querySelector('span'); if (ls) ls.textContent = 'Location'; }
    }
    /* date and time: one compact row */
    var dr = E.date ? E.date.closest('.fields2') : null;
    if (dr) { dr.classList.add('tf-date'); var q = dr.nextElementSibling; if (q && q.classList.contains('btn-row')) q.classList.add('tf-quick'); }
    /* date first, then the grouped details */
    var gr = form.querySelector('.tf-group'), dl = E.deadline && E.deadline.closest ? E.deadline.closest('label') : null;
    if (gr && dl && dl.parentNode === form) form.insertBefore(gr, dl.nextSibling);
    /* Also in lists goes under Tags */
    var also = form.querySelector('.also-lists'), tags = form.querySelector('.tag-field');
    if (also && tags) tags.parentNode.insertBefore(also, tags.nextSibling);
  }

  /* ---------- task form: buttons one under another, Save at the bottom too ---------- */
  actions.formSave = function (el) { var f = el.closest('form'); if (f.requestSubmit) f.requestSubmit(); else f.dispatchEvent(new Event('submit', { cancelable: true, bubbles: true })); };
  var _taskForm122 = taskForm;
  taskForm = function (t, ctx) {
    _taskForm122(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form) return;
    if (!form.classList.contains('tf-compact')) compactTaskForm(form);
    var acts = form.querySelector('.actions.task-acts'); if (!acts) return;
    var b = function (sel) { return acts.querySelector(sel); };
    var order = [b('[data-act=toggleTask]'), b('[data-act=formBacklog]'), b('[data-act=formArchive]'), b('[data-act=dupTask]'), b('[data-act=deleteTask]')].filter(Boolean);
    acts.className = 'actions task-acts stacked';
    acts.innerHTML = '<button type="button" class="btn block" data-act="formSave">Save</button>';
    order.forEach(function (x) { x.classList.add('block'); acts.appendChild(x); });
  };

  Object.assign(RU, {
    'Weeks': 'Недели', 'Months': 'Месяцы', 'Days': 'Дни', 'Months lived': 'Прожито месяцев', 'Days lived': 'Прожито дней', 'Months left to 80': 'Месяцев до 80', 'Days left to 80': 'Дней до 80',
    'Each row is 2 years': 'Каждая строка — 2 года', 'Each row is 73 days, 5 rows a year': 'Каждая строка — 73 дня, 5 строк в году', 'This month': 'Этот месяц', 'Today': 'Сегодня',
    '80 × 12 = 960 месяцев': '80 × 12 = 960 месяцев', '80 × 12 = 960 months': '80 × 12 = 960 месяцев', 'Save': 'Сохранить', 'Task title': 'Название задачи', 'Description': 'Описание', 'Ask Gemini ↗': 'Спросить Gemini ↗', 'Ask Grok ↗': 'Спросить Grok ↗', 'AI research link (Claude, ChatGPT, Gemini, Grok)': 'Ссылка на AI-исследование (Claude, ChatGPT, Gemini, Grok)', 'The task is copied: paste it into Gemini, then paste the chat link here': 'Задача скопирована: вставьте её в Gemini, а потом ссылку на чат сюда'
  });
  RU_RX.push([/^80 years ≈ ([\d,]+) days$/, function (m) { return '80 лет ≈ ' + m[1] + ' дней'; }]);
