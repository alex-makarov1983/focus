  /* ================= v1.11: every task field has a list you can edit; Type, Area, Location, Links, AI chat; longer description; “What Focus can do” ================= */
  APP_VERSION = '1.11.0'; /* 1.12 is set below */

  var PRIORITY_DEFAULTS = [{ id: 'urgent', name: 'Urgent', color: 'red', builtin: true }, { id: 'high', name: 'High', color: 'orange', builtin: true }, { id: 'medium', name: 'Medium', color: 'blue', builtin: true }, { id: 'low', name: 'Low', color: 'gray', builtin: true }];
  var SPHERE_DEFAULTS = ['Health', 'Security', 'Wealth', 'Family', 'Friends & Relatives', 'Household & Assets management', 'Travel, Leisure & Hobbies', 'Routines', 'Self improvement', 'Recognition', 'Self-realization', 'Betterment'];
  var LOCATION_DEFAULTS = ['Online', 'USA', 'Russia', 'Bali'];
  var ASSISTANT_DEFAULTS = ['AI assistant', 'Personal assistant', 'Business assistant'];
  function slug(s) { return String(s).toLowerCase().replace(/[^a-z0-9]+/g, '_').replace(/^_|_$/g, '') || uid(); }
  function seedNamed(names, prefix) { return names.map(function (n, i) { return { id: prefix + slug(n), name: n, order: i + 1 }; }); }

  var _normalize111 = normalize;
  normalize = function (d) {
    d = _normalize111(d);
    var L = d.settings.layout;
    if (!Array.isArray(d.priorities) || !d.priorities.length) d.priorities = PRIORITY_DEFAULTS.map(function (x, i) { return Object.assign({ order: i + 1 }, x); });
    ['urgent', 'medium'].forEach(function (id) { if (!byId(d.priorities, id)) d.priorities.push(Object.assign({ order: 0 }, byId(PRIORITY_DEFAULTS, id))); });
    if (!Array.isArray(d.spheres)) d.spheres = seedNamed(SPHERE_DEFAULTS, 'sp_');
    if (!Array.isArray(d.locations)) d.locations = seedNamed(LOCATION_DEFAULTS, 'lo_');
    if (!L.v111b) { ASSISTANT_DEFAULTS.forEach(function (n) { if (d.settings.assistants.indexOf(n) < 0) d.settings.assistants.push(n); }); L.v111b = true; }
    d.tasks.forEach(function (t) {
      if (typeof t.sphere !== 'string' || (t.sphere && !byId(d.spheres, t.sphere))) t.sphere = '';
      if (typeof t.location !== 'string' || (t.location && !byId(d.locations, t.location))) t.location = '';
      if (!Array.isArray(t.links)) t.links = [];
      if (typeof t.aiChat !== 'string') t.aiChat = '';
      if (!byId(d.priorities, t.priority)) t.priority = 'medium';
    });
    syncMeta(d);
    return d;
  };
  /* priorities feed the app's own tables, so every screen, sort and chip follows them */
  var _syncMeta111 = syncMeta;
  syncMeta = function (d) {
    d = d || db; _syncMeta111(d);
    if (!d || !Array.isArray(d.priorities)) return;
    var ps = ordered(d.priorities);
    PRIORITIES.length = 0; ps.forEach(function (p) { PRIORITIES.push([p.id, p.name]); });
    Object.keys(PRIORITY_RANK).forEach(function (k) { delete PRIORITY_RANK[k]; });
    Object.keys(PRANK).forEach(function (k) { delete PRANK[k]; });
    ps.forEach(function (p, i) { PRIORITY_RANK[p.id] = i; PRANK[p.id] = i; });
    ROUTES.areas.title = 'Types';
  };
  var BUILTIN_PRIO = ['urgent', 'high', 'medium', 'low'];
  priorityChip = function (p) {
    var x = db && db.priorities ? byId(db.priorities, p) : null;
    if (!x) return '<span class="chip">' + esc(p) + '</span>';
    if (BUILTIN_PRIO.indexOf(p) >= 0) return '<span class="chip ' + esc(p) + '">' + esc(x.name) + '</span>';
    return '<span class="chip tg tg-' + esc(x.color || 'gray') + '">' + esc(x.name) + '</span>';
  };

  /* ---------- task form: Type, Area, Location, Links, AI research chat, a long description ---------- */
  function optionList(arr, cur, none) { return '<option value="">' + esc(none) + '</option>' + ordered(arr).map(function (x) { return '<option value="' + esc(x.id) + '"' + (x.id === cur ? ' selected' : '') + (x.desc ? ' title="' + esc(x.desc) + '"' : '') + '>' + esc(x.name) + '</option>'; }).join(''); }
  function sphereHint(id) { var x = id && db.spheres ? byId(db.spheres, id) : null; return x && x.desc ? x.desc : ''; }
  function linkChips(urls) { return urls.length ? '<div class="link-chips">' + urls.map(function (u) { return '<a class="tiny-btn link-tiny" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">' + esc(host(u)) + ' ↗</a>'; }).join('') + '</div>' : ''; }
  var _taskForm111 = taskForm;
  taskForm = function (t, ctx) {
    ctx = ctx || {};
    _taskForm111(t, ctx);
    var form = $('#sheet form[data-form=task]'); if (!form || form.querySelector('[name=sphere]')) return;
    var E = form.elements;
    if (E.area) { var lab = E.area.closest('label'); if (lab && lab.querySelector('span')) lab.querySelector('span').textContent = 'Type'; }
    if (E.list && !E.list.querySelector('option[value="_today"]')) {
      var o = document.createElement('option'); o.value = '_today'; o.textContent = (listById('today') || {}).name || 'Today';
      var inb = E.list.querySelector('option[value=inbox]'); E.list.insertBefore(o, inb ? inb.nextSibling : E.list.firstChild);
    }
    var row = E.project ? E.project.closest('.fields2') : null;
    var sphere = t ? t.sphere || '' : ctx.sphere || '', loc = t ? t.location || '' : ctx.location || '';
    if (row) row.insertAdjacentHTML('afterend', '<div class="fields2"><label class="field"><span>Area</span><select name="sphere">' + optionList(db.spheres, sphere, 'None') + '</select><span class="hint sphere-hint" data-sphere-hint>' + esc(sphereHint(sphere)) + '</span></label>' +
      '<label class="field"><span>Location</span><select name="location">' + optionList(db.locations, loc, 'Any') + '</select></label></div>');
    if (E.notes) {
      var nl = E.notes.closest('label'); if (nl && nl.querySelector('span')) nl.querySelector('span').textContent = 'Description';
      E.notes.rows = 10; E.notes.classList.add('task-desc'); E.notes.placeholder = 'Details, context, what “done” looks like…';
      var links = t ? (t.links || []) : [], chat = t ? t.aiChat || '' : '';
      var photosField = $all('.field > span', form).filter(function (x) { return x.textContent === 'Photos'; })[0];
      var anchorEl = photosField ? photosField.parentNode : nl;
      anchorEl.insertAdjacentHTML('afterend', '<label class="field"><span>Links <span class="muted small">· one per line</span></span><textarea name="links" rows="3" autocapitalize="off" spellcheck="false" placeholder="https://…">' + esc(links.join('\n')) + '</textarea></label>' + linkChips(links) +
        '<label class="field"><span>AI research chat</span><input name="aiChat" type="url" inputmode="url" autocapitalize="off" value="' + esc(chat) + '" placeholder="Paste the link to the chat about this task"></label>' +
        (chat ? '<div class="link-chips"><a class="tiny-btn link-tiny" href="' + esc(chat) + '" target="_blank" rel="noopener noreferrer">Open the AI chat ↗</a></div>' : ''));
    }
  };
  function cleanUrl(u) { u = normUrl(u); return /^https?:\/\//i.test(u) ? u : ''; }
  var _submitTask111 = submitters.task;
  submitters.task = function (form) {
    var E = form.elements;
    if (!form.dataset.id && !form.dataset.preId) form.dataset.preId = uid();
    var id = form.dataset.id || form.dataset.preId;
    if (E.list && E.list.value === '_today') { E.list.value = 'anytime'; if (E.date && !E.date.value) E.date.value = today(); }
    var extra = E.sphere ? { sphere: E.sphere.value, location: E.location.value, links: String(E.links.value || '').split(/\s*\n\s*/).map(cleanUrl).filter(Boolean), aiChat: cleanUrl(E.aiChat.value || '') } : null;
    _submitTask111(form);
    var t = task(form.dataset.id || form.dataset.preId || id); if (!t || !extra) return;
    Object.assign(t, extra); save(); if (!sheetOpen()) render();
  };
  var _projectForm111 = projectForm;
  projectForm = function (p, area) {
    _projectForm111(p, area);
    var s = $('#sheet form[data-form=project] select[name=area]'); if (s && s.closest('label').querySelector('span')) s.closest('label').querySelector('span').textContent = 'Type';
  };
  var _taskMeta111 = taskMeta;
  taskMeta = function (t, opts) {
    var h = _taskMeta111(t, opts), extra = '';
    var lo = t.location && byId(db.locations, t.location); if (lo) extra += '<span class="chip">📍 ' + esc(lo.name) + '</span>';
    var sp = t.sphere && byId(db.spheres, t.sphere); if (sp) extra += '<span>' + esc(sp.name) + '</span>';
    if ((t.links && t.links.length) || t.aiChat) extra += '<span title="Links">🔗 ' + ((t.links || []).length + (t.aiChat ? 1 : 0)) + '</span>';
    return extra ? h.replace(/<\/span>$/, extra + '</span>') : h;
  };
  var _areas111 = screens.areas;
  screens.areas = function () { return _areas111().replace('Every project belongs to one area.', 'Every project belongs to one type: Personal or Business.'); };
  var _renderDrawer111 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer111();
    var g = $('#drawerNav .group-btn[data-g="Areas & projects"]');
    if (g && g.firstChild && g.firstChild.nodeType === 3) g.firstChild.nodeValue = 'Types & projects';
  };

  /* ---------- editable option lists: priorities, life areas, locations ---------- */
  var OPT = {
    priorities: { one: 'priority', field: 'priority', color: true, locked: ['urgent', 'medium'], fallback: 'medium', prefix: 'pr_', coll: function () { return db.priorities; } },
    spheres: { one: 'area', field: 'sphere', fallback: '', prefix: 'sp_', coll: function () { return db.spheres; } },
    locations: { one: 'location', field: 'location', fallback: '', prefix: 'lo_', coll: function () { return db.locations; } }
  };
  function optForm(kind, x) {
    var K = OPT[kind], locked = x && K.locked && K.locked.indexOf(x.id) >= 0, builtinColor = kind === 'priorities' && x && BUILTIN_PRIO.indexOf(x.id) >= 0;
    openSheet((x ? 'Edit ' : 'New ') + K.one, '<form data-form="optItem" data-kind="' + kind + '" data-id="' + esc(x ? x.id : '') + '" novalidate>' +
      '<label class="field"><span>Name</span><input name="name" value="' + esc(x ? x.name : '') + '" required maxlength="50" autofocus></label>' +
      (K.color && !builtinColor ? colorSelect(x && x.color) : '') +
      (kind === 'spheres' ? '<label class="field"><span>What it covers</span><input name="desc" value="' + esc(x && x.desc || '') + '" maxlength="160" placeholder="e.g. sport, sleep, food"></label>' : '') +
      (locked ? '<p class="muted small">The app relies on this one: you can rename it, not delete it.</p>' : '') +
      '<p class="err" id="optErr" role="alert"></p><div class="actions"><button class="btn block" type="submit">Save</button>' +
      (x && !locked ? '<button type="button" class="btn danger block" data-act="deleteOpt" data-kind="' + kind + '" data-id="' + esc(x.id) + '">Delete</button>' : '') + '</div></form>');
  }
  submitters.optItem = function (form) {
    var kind = form.dataset.kind, K = OPT[kind], arr = K.coll(), name = val(form, 'name');
    if (!name) { $('#optErr').textContent = 'Give it a name.'; return; }
    var x = form.dataset.id ? byId(arr, form.dataset.id) : null;
    if (!x && arr.some(function (y) { return y.name.toLowerCase() === name.toLowerCase(); })) { $('#optErr').textContent = 'This name already exists.'; return; }
    if (!x) { x = { id: K.prefix + uid(), order: Math.max.apply(null, arr.map(function (y) { return y.order || 0; }).concat([0])) + 1 }; arr.push(x); }
    x.name = name.slice(0, 50); if (form.elements.color) x.color = form.elements.color.value;
    if (form.elements.desc) x.desc = val(form, 'desc').slice(0, 160);
    syncMeta(); save(); closeSheet(); render(); toast('Saved');
  };
  actions.newOpt = function (el) { optForm(el.dataset.kind, null); };
  actions.editOpt = function (el) { var x = byId(OPT[el.dataset.kind].coll(), el.dataset.id); if (x) optForm(el.dataset.kind, x); };
  actions.deleteOpt = function (el) {
    var kind = el.dataset.kind, K = OPT[kind], arr = K.coll(), x = byId(arr, el.dataset.id); if (!x) return;
    var used = db.tasks.filter(function (t) { return t[K.field] === x.id; });
    var fb = K.fallback ? byId(arr, K.fallback) : null;
    if (!confirm('Delete “' + x.name + '”?' + (used.length ? ' ' + plural(used.length, 'task') + (fb ? ' change to ' + fb.name + '.' : ' lose it.') : ''))) return;
    used.forEach(function (t) { t[K.field] = K.fallback; });
    arr.splice(arr.indexOf(x), 1);
    syncMeta(); save(); closeSheet(true); render(); toast('Deleted');
  };
  SORT_HANDLERS.priorities = collHandler(function () { return db.priorities; }, function () { syncMeta(); });
  SORT_HANDLERS.spheres = collHandler(function () { return db.spheres; });
  SORT_HANDLERS.locations = collHandler(function () { return db.locations; });

  /* Delegated to: names, kept in Settings → assistants */
  function assistantForm(i) {
    var n = i == null ? '' : db.settings.assistants[i];
    openSheet(i == null ? 'New “Delegated to”' : 'Edit “Delegated to”', '<form data-form="assistantName" data-i="' + (i == null ? '' : i) + '" novalidate><label class="field"><span>Name</span><input name="name" value="' + esc(n) + '" required maxlength="40" autofocus placeholder="e.g. Personal assistant, Wayan"></label>' +
      '<p class="err" id="asErr" role="alert"></p><div class="actions"><button class="btn block" type="submit">Save</button>' + (i == null ? '' : '<button type="button" class="btn danger block" data-act="deleteAssistant" data-i="' + i + '">Delete</button>') + '</div></form>');
  }
  submitters.assistantName = function (form) {
    var name = val(form, 'name'), A = db.settings.assistants, i = form.dataset.i === '' ? null : +form.dataset.i;
    if (!name) { $('#asErr').textContent = 'Give it a name.'; return; }
    if (A.some(function (x, j) { return j !== i && x.toLowerCase() === name.toLowerCase(); })) { $('#asErr').textContent = 'This name already exists.'; return; }
    if (i == null) A.push(name); else { var old = A[i]; A[i] = name; db.tasks.forEach(function (t) { if (t.delegatedTo === old) t.delegatedTo = name; }); }
    save(); closeSheet(); render(); toast('Saved');
  };
  actions.newAssistant = function () { assistantForm(null); };
  actions.editAssistant = function (el) { assistantForm(+el.dataset.i); };
  actions.deleteAssistant = function (el) {
    var A = db.settings.assistants, i = +el.dataset.i, n = A[i]; if (n == null) return;
    var used = db.tasks.filter(function (t) { return t.delegatedTo === n; });
    if (!confirm('Delete “' + n + '”?' + (used.length ? ' ' + plural(used.length, 'task') + ' will no longer be delegated.' : ''))) return;
    used.forEach(function (t) { t.delegatedTo = ''; }); A.splice(i, 1);
    save(); closeSheet(true); render(); toast('Deleted');
  };
  SORT_HANDLERS.assistants = function (ids) { var old = db.settings.assistants.slice(); db.settings.assistants = ids.map(function (i) { return old[+i]; }).filter(function (x) { return x != null; }); saved(); };

  var _structure111 = screens.structure;
  screens.structure = function () {
    var html = _structure111(), add = '';
    function optSection(kind, title, hint) {
      var K = OPT[kind], arr = ordered(K.coll());
      return section(title, arr.length, '<button class="link-btn" data-act="newOpt" data-kind="' + kind + '">+ New</button>') + (hint ? '<p class="muted small st-hint">' + hint + '</p>' : '') +
        (arr.length ? sortList(kind, kind, arr.map(function (x) {
          var n = db.tasks.filter(function (t) { return !t.done && t[K.field] === x.id; }).length;
          return sortItem(x.id, x.name, '<div class="st-row">' + (K.color ? dot(x.color || ({ urgent: 'red', high: 'orange', medium: 'blue', low: 'gray' }[x.id])) : '') + '<span class="st-name">' + esc(x.name) + '<span class="muted small">' + (x.desc ? esc(x.desc) + ' · ' : '') + plural(n, 'open task') + '</span></span>' + '<button type="button" class="tiny-btn" data-act="editOpt" data-kind="' + kind + '" data-id="' + esc(x.id) + '">Edit</button></div>');
        }).join(''), 'list st-list') : '<div class="empty">Nothing yet.</div>');
    }
    add += optSection('priorities', 'Priorities', 'Urgent fills Most important; Medium is the default for new tasks.');
    add += section('Types', db.areas.length, '<button class="link-btn" data-act="newArea">+ New</button>') + '<p class="muted small st-hint">Personal or Business. Every project belongs to one type.</p>' +
      '<div class="list st-list">' + areasList().map(function (a) { return '<div class="st-row" style="padding-left:12px">' + ICON.folder + '<span class="st-name">' + esc(a[1]) + '<span class="muted small">' + plural(db.projects.filter(function (p) { return p.area === a[0]; }).length, 'project') + '</span></span><button type="button" class="tiny-btn" data-act="editArea" data-id="' + esc(a[0]) + '">Edit</button></div>'; }).join('') + '</div>';
    add += optSection('spheres', 'Areas', 'Life areas for tasks and notes.');
    add += optSection('locations', 'Locations', 'Where a task can be done.');
    var A = db.settings.assistants;
    add += section('Delegated to', A.length, '<button class="link-btn" data-act="newAssistant">+ New</button>') +
      (A.length ? sortList('assistants', 'assistants', A.map(function (n, i) { return sortItem(String(i), n, '<div class="st-row"><span class="st-name">' + esc(n) + '<span class="muted small">' + plural(db.tasks.filter(function (t) { return !t.done && t.delegatedTo === n; }).length, 'open task') + '</span></span><button type="button" class="tiny-btn" data-act="editAssistant" data-i="' + i + '">Edit</button></div>'); }).join(''), 'list st-list') : '<div class="empty">Nobody yet.</div>');
    var k = html.indexOf('<div class="section"><h2>Home tiles');
    return k >= 0 ? html.slice(0, k) + add + html.slice(k) : html + add;
  };

  /* ---------- “What Focus can do”: the feature description, inside the app ---------- */
  ROUTES.about = { title: 'What Focus can do', icon: 'note' };
  DRAWER_GROUPS[DRAWER_GROUPS.length - 1][1].splice(1, 0, 'about');
  DRAWER_SUB.about = 'Every feature, in Russian';
  ui.aboutHtml = '';
  function mdInline(s) {
    return esc(s).replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>').replace(/`([^`]+)`/g, '<code>$1</code>')
      .replace(/\[([^\]]+)\]\((https?:\/\/[^)\s]+)\)/g, '<a href="$2" target="_blank" rel="noopener noreferrer">$1</a>').replace(/\[([^\]]+)\]\([^)]*\)/g, '$1');
  }
  function mdToHtml(md) {
    var out = [], list = null, para = [];
    function flush() { if (para.length) { out.push('<p>' + mdInline(para.join(' ')) + '</p>'); para = []; } if (list) { out.push('</' + list + '>'); list = null; } }
    md.split('\n').forEach(function (line) {
      var m;
      if (!line.trim()) { flush(); return; }
      if ((m = line.match(/^(#{1,3})\s+(.*)/))) { flush(); out.push('<h' + (m[1].length + 1) + '>' + mdInline(m[2]) + '</h' + (m[1].length + 1) + '>'); return; }
      if ((m = line.match(/^\s*[-*]\s+(.*)/)) || (m = line.match(/^\s*\d+\.\s+(.*)/))) {
        var kind = /^\s*\d+\./.test(line) ? 'ol' : 'ul';
        if (para.length) { out.push('<p>' + mdInline(para.join(' ')) + '</p>'); para = []; }
        if (list !== kind) { if (list) out.push('</' + list + '>'); out.push('<' + kind + '>'); list = kind; }
        out.push('<li>' + mdInline(m[1]) + '</li>'); return;
      }
      if (list) { out.push('</' + list + '>'); list = null; }
      para.push(line.trim());
    });
    flush();
    return out.join('');
  }
  screens.about = function () {
    if (!ui.aboutHtml) {
      fetch('docs/FEATURES.md?v=' + APP_VERSION, { cache: 'no-cache' }).then(function (r) { if (!r.ok) throw new Error('HTTP ' + r.status); return r.text(); })
        .then(function (md) { ui.aboutHtml = mdToHtml(md.replace(/^# .*\n/, '')); if (ui.route.name === 'about') render(); })
        .catch(function () { ui.aboutHtml = '<div class="empty">The description opens when you are online the first time.</div>'; if (ui.route.name === 'about') render(); });
    }
    return head('What Focus can do', 'Version ' + esc(APP_VERSION)) + '<div class="card pad doc">' + (ui.aboutHtml || '<p class="muted">Loading…</p>') + '</div>';
  };
  var _settings111 = screens.settings;
  screens.settings = function () {
    var h = _settings111(), link = '<button class="all-tasks-link st-link" data-go="about"><span>' + ICON.note + 'What Focus can do · version ' + esc(APP_VERSION) + '</span>' + ICON.chev + '</button>';
    var i = h.indexOf('<button class="all-tasks-link st-link" data-go="structure">');
    return i >= 0 ? h.slice(0, i) + link + h.slice(i) : h + link;
  };
  if (db) syncMeta(db);

