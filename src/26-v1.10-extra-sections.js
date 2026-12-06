  /* ================= v1.10: sections from the feature list (brought over from the unpublished 1.6 work) ================= */
  var _normalize110x = normalize;
  normalize = function (d) {
    d = _normalize110x(d);
    if (!Array.isArray(d.shopLists)) d.shopLists = [{ id: 'ls_shopping', name: 'Shopping', order: 0 }, { id: 'ls_groceries', name: 'Groceries', order: 1 }, { id: 'ls_packing', name: 'Travel packing', order: 2 }];
    ['listItems', 'inboxes', 'snippets', 'socials', 'features'].forEach(function (k) { if (!Array.isArray(d[k])) d[k] = []; });
    if (!d.visited || typeof d.visited !== 'object' || Array.isArray(d.visited)) d.visited = {};
    ['countries', 'parks', 'places'].forEach(function (k) { if (!d.visited[k] || typeof d.visited[k] !== 'object') d.visited[k] = {}; });
    if (typeof d.mindset !== 'string') d.mindset = '';
    var W = d.settings.widgets; ['fx2', 'indices', 'calc'].forEach(function (k) { if (W[k] == null) W[k] = true; });
    d.inboxes.forEach(function (x) { if (!x.checked || typeof x.checked !== 'object') x.checked = {}; });
    return d;
  };
  function sortByOrder(a) { return a.slice().sort(function (x, y) { return (x.order || 0) - (y.order || 0); }); }
  function nextOrder(a) { return a.reduce(function (m, x) { return Math.max(m, x.order || 0); }, 0) + 1; }
  function checkRow(on, act, id, label, body, extra) {
    return '<div class="task' + (on ? ' done' : '') + '"><span style="width:12px"></span><button class="check" role="checkbox" aria-checked="' + on + '" data-act="' + act + '" data-id="' + esc(id) + '" aria-label="' + esc(label) + '"><span class="box">' + ICON.tick + '</span></button>' + body + (extra || '') + '</div>';
  }

  function svg(p, fill) { return '<svg viewBox="0 0 24 24" fill="' + (fill ? 'currentColor' : 'none') + '" stroke="' + (fill ? 'none' : 'currentColor') + '" stroke-width="1.9" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' + p + '</svg>'; }
  ICON.visited = svg('<path d="M12 21s-6.5-5.6-6.5-11a6.5 6.5 0 0 1 13 0c0 5.4-6.5 11-6.5 11z"/><path d="M9.5 10l2 2 3.5-3.5"/>');
  ICON.inboxes = svg('<path d="M4 6.5h16v11H4z"/><path d="M4 7l8 6 8-6"/><circle cx="19" cy="5.5" r="2.5" fill="currentColor" stroke="none"/>');
  ICON.snippets = svg('<rect x="8.5" y="8.5" width="11" height="12" rx="2"/><path d="M15.5 8.5V5.5a2 2 0 0 0-2-2h-7a2 2 0 0 0-2 2v9a2 2 0 0 0 2 2h2"/>');
  ICON.shop = svg('<path d="M5.5 8h13l-1 12.5h-11z"/><path d="M9 10.5V7a3 3 0 0 1 6 0v3.5"/>');
  ICON.socials = svg('<circle cx="12" cy="12" r="3.5"/><path d="M15.5 12v1.5a2.5 2.5 0 0 0 5 0V12a8.5 8.5 0 1 0-3.3 6.7"/>');
  ICON.features = svg('<path d="M9.5 17.5h5M10 20.5h4M12 3.5a5.5 5.5 0 0 0-3.3 9.9c.6.5.8 1.1.8 1.8v.3h5v-.3c0-.7.3-1.3.8-1.8A5.5 5.5 0 0 0 12 3.5z"/>');
  ICON.calc = svg('<rect x="5" y="3.5" width="14" height="17" rx="2.5"/><path d="M8.5 7.5h7M8.5 12h.01M12 12h.01M15.5 12h.01M8.5 16h.01M12 16h.01M15.5 16h.01"/>');
  /* ---------- simple text sheet used by several sections ---------- */
  function itemSheet(o) {
    openSheet(o.title, '<form data-form="' + o.form + '" data-id="' + esc(o.id || '') + '" novalidate>' + o.fields + '<p class="hint" id="itemErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="actions"><button class="btn block" type="submit">Save</button>' + (o.id ? '<button type="button" class="btn danger block" data-act="' + o.del + '" data-id="' + esc(o.id) + '">Delete</button>' : '') + '</div></form>');
  }
  function fieldIn(name, label, value, extra) { return '<label class="field"><span>' + label + '</span><input name="' + name + '" value="' + esc(value || '') + '"' + (extra || '') + '></label>'; }
  function removeById(key, id) { db[key] = db[key].filter(function (x) { return x.id !== id; }); save(); closeSheet(); render(); }

  /* ---------- Shopping lists (shopping, groceries, packing, your own) ---------- */
  ui.listId = '';
  screens.shopping = function () {
    var lists = sortByOrder(db.shopLists), cur = byId(db.shopLists, ui.listId) || lists[0];
    var html = head('Shopping lists', 'Tick items off as you go. Done items move down.', '<button class="btn ghost" data-act="newShopList">+ List</button>');
    if (!cur) return html + '<div class="empty">No lists yet. Tap + List.</div>';
    html += '<div class="chips">' + lists.map(function (l) {
      var n = db.listItems.filter(function (i) { return i.list === l.id && !i.done; }).length;
      return '<button class="chip-btn" data-act="pickShop" data-id="' + esc(l.id) + '" aria-pressed="' + (l.id === cur.id) + '">' + esc(l.name) + (n ? ' · ' + n : '') + '</button>';
    }).join('') + '</div>';
    var items = db.listItems.filter(function (i) { return i.list === cur.id; });
    var open = sortByOrder(items.filter(function (i) { return !i.done; })), done = items.filter(function (i) { return i.done; }).sort(function (a, b) { return (b.doneAt || 0) - (a.doneAt || 0); });
    html += '<div class="list">' + open.map(function (i) { return checkRow(false, 'listToggle', i.id, 'Got ' + i.text, '<button class="task-body" data-act="editListItem" data-id="' + esc(i.id) + '"><span class="task-title">' + esc(i.text) + '</span></button>'); }).join('') + '</div>';
    html += '<form class="mini-add" data-form="listItem" data-list="' + esc(cur.id) + '" novalidate autocomplete="off"><input class="input" id="listAddIn" name="text" placeholder="Add to ' + esc(cur.name) + '" enterkeyhint="done" aria-label="New item"><button class="btn" type="submit">Add</button></form>';
    if (done.length) html += section('Done', done.length, '<button class="link-btn" data-act="clearListDone" data-id="' + esc(cur.id) + '">Clear</button>') +
      '<div class="list">' + done.map(function (i) { return checkRow(true, 'listToggle', i.id, 'Put back ' + i.text, '<button class="task-body" data-act="editListItem" data-id="' + esc(i.id) + '"><span class="task-title">' + esc(i.text) + '</span></button>'); }).join('') + '</div>';
    return html + '<div class="btn-row" style="margin-top:14px"><button class="tiny-btn" data-act="editShopList" data-id="' + esc(cur.id) + '">Rename or delete “' + esc(cur.name) + '”</button></div>';
  };
  actions.pickShop = function (el) { ui.listId = el.dataset.id; render(); };
  submitters.listItem = function (form) {
    var text = val(form, 'text'); if (!text) return;
    var list = form.dataset.list;
    text.split(/\n|,\s*(?=\S)/).map(function (s) { return s.trim(); }).filter(Boolean).forEach(function (t) {
      db.listItems.push({ id: 'li_' + uid(), list: list, text: t, done: false, order: nextOrder(db.listItems), createdAt: Date.now() });
    });
    ui.listId = list; save(); render();
    var i = $('#listAddIn'); if (i) i.focus();
  };
  actions.listToggle = function (el) { var i = byId(db.listItems, el.dataset.id); if (!i) return; i.done = !i.done; i.doneAt = i.done ? Date.now() : 0; save(); render(); };
  actions.clearListDone = function (el) { db.listItems = db.listItems.filter(function (i) { return !(i.list === el.dataset.id && i.done); }); save(); render(); toast('Cleared'); };
  actions.editListItem = function (el) { var i = byId(db.listItems, el.dataset.id); if (i) itemSheet({ title: 'Edit item', form: 'listItemEdit', id: i.id, del: 'deleteListItem', fields: fieldIn('text', 'Item', i.text, ' required autofocus') }); };
  submitters.listItemEdit = function (form) { var i = byId(db.listItems, form.dataset.id), t = val(form, 'text'); if (!i) return; if (!t) { $('#itemErr').textContent = 'Write the item.'; return; } i.text = t; save(); closeSheet(); render(); };
  actions.deleteListItem = function (el) { removeById('listItems', el.dataset.id); };
  actions.newShopList = function () { itemSheet({ title: 'New list', form: 'shopList', fields: fieldIn('name', 'List name', '', ' required autofocus placeholder="Hardware store, Pharmacy…"') }); };
  actions.editShopList = function (el) { var l = byId(db.shopLists, el.dataset.id); if (l) itemSheet({ title: 'Edit list', form: 'shopList', id: l.id, del: 'deleteShopList', fields: fieldIn('name', 'List name', l.name, ' required autofocus') }); };
  submitters.shopList = function (form) {
    var name = val(form, 'name'); if (!name) { $('#itemErr').textContent = 'Name the list.'; return; }
    var l = form.dataset.id ? byId(db.shopLists, form.dataset.id) : { id: 'ls_' + uid(), order: nextOrder(db.shopLists) };
    l.name = name; if (!form.dataset.id) db.shopLists.push(l);
    ui.listId = l.id; save(); closeSheet(); render();
  };
  actions.deleteShopList = function (el) {
    if (!confirm('Delete this list and everything in it?')) return;
    var id = el.dataset.id; db.listItems = db.listItems.filter(function (i) { return i.list !== id; }); ui.listId = ''; removeById('shopLists', id);
  };

  /* ---------- Places visited: countries, US national parks, top destinations ---------- */
  var COUNTRY_CODES = ('AF AL DZ AD AO AG AR AM AU AT AZ BS BH BD BB BY BE BZ BJ BT BO BA BW BR BN BG BF BI CV KH CM CA CF TD CL CN CO KM CG CD CR CI HR CU CY CZ DK DJ DM DO EC EG SV GQ ER EE SZ ET FJ FI FR GA GM GE DE GH GR GD GT GN GW GY HT HN HU IS IN ID IR IQ IE IL IT JM JP JO KZ KE KI KP KR KW KG LA LV LB LS LR LY LI LT LU MG MW MY MV ML MT MH MR MU MX FM MD MC MN ME MA MZ MM NA NR NP NL NZ NI NE NG MK NO OM PK PW PA PG PY PE PH PL PT QA RO RU RW KN LC VC WS SM ST SA SN RS SC SL SG SK SI SB SO ZA SS ES LK SD SR SE CH SY TJ TZ TH TL TG TO TT TN TR TM TV UG UA AE GB US UY UZ VU VE VN YE ZM ZW VA PS TW XK HK MO PR').split(' ');
  var US_PARKS = ['Acadia', 'American Samoa', 'Arches', 'Badlands', 'Big Bend', 'Biscayne', 'Black Canyon of the Gunnison', 'Bryce Canyon', 'Canyonlands', 'Capitol Reef', 'Carlsbad Caverns', 'Channel Islands', 'Congaree', 'Crater Lake', 'Cuyahoga Valley', 'Death Valley', 'Denali', 'Dry Tortugas', 'Everglades', 'Gates of the Arctic', 'Gateway Arch', 'Glacier', 'Glacier Bay', 'Grand Canyon', 'Grand Teton', 'Great Basin', 'Great Sand Dunes', 'Great Smoky Mountains', 'Guadalupe Mountains', 'Haleakalā', 'Hawaiʻi Volcanoes', 'Hot Springs', 'Indiana Dunes', 'Isle Royale', 'Joshua Tree', 'Katmai', 'Kenai Fjords', 'Kings Canyon', 'Kobuk Valley', 'Lake Clark', 'Lassen Volcanic', 'Mammoth Cave', 'Mesa Verde', 'Mount Rainier', 'New River Gorge', 'North Cascades', 'Olympic', 'Petrified Forest', 'Pinnacles', 'Redwood', 'Rocky Mountain', 'Saguaro', 'Sequoia', 'Shenandoah', 'Theodore Roosevelt', 'Virgin Islands', 'Voyageurs', 'White Sands', 'Wind Cave', 'Wrangell–St. Elias', 'Yellowstone', 'Yosemite', 'Zion'];
  var TOP_PLACES = ['Amalfi Coast', 'Amsterdam', 'Angkor Wat', 'Bali', 'Banff', 'Bangkok', 'Barcelona', 'Bora Bora', 'Budapest', 'Cancún & Tulum', 'Cape Town', 'Dubai', 'Dubrovnik', 'Edinburgh', 'Florence', 'Galápagos Islands', 'Grand Canyon', 'Great Barrier Reef', 'Great Wall of China', 'Ha Long Bay', 'Havana', 'Hawaii', 'Hong Kong', 'Iceland', 'Istanbul', 'Kyoto', 'Lisbon', 'London', 'Machu Picchu', 'Maldives', 'Marrakech', 'New York City', 'Paris', 'Patagonia', 'Petra', 'Prague', 'Pyramids of Giza', 'Rio de Janeiro', 'Rome', 'Santorini', 'Serengeti', 'Seoul', 'Singapore', 'Swiss Alps', 'Sydney', 'Taj Mahal', 'Tokyo', 'Vancouver', 'Venice', 'Vienna'];
  var regionNames = null; try { regionNames = new Intl.DisplayNames(['en'], { type: 'region' }); } catch (e) { /* old browser */ }
  function countryName(c) { try { return (regionNames && regionNames.of(c)) || c; } catch (e) { return c; } }
  function flag(c) { return c.replace(/./g, function (ch) { return String.fromCodePoint(127397 + ch.charCodeAt(0)); }); }
  var VISITED_TABS = [['countries', 'Countries'], ['parks', 'US national parks'], ['places', 'Top destinations']];
  ui.visitedTab = 'countries';
  function visitedRows(kind) {
    if (kind === 'countries') return COUNTRY_CODES.map(function (c) { return { key: c, name: countryName(c), icon: flag(c) }; }).sort(function (a, b) { return a.name.localeCompare(b.name); });
    var base = kind === 'parks' ? US_PARKS : TOP_PLACES;
    var extra = Object.keys(db.visited[kind]).filter(function (k) { return base.indexOf(k) < 0; });
    return base.concat(extra).sort(function (a, b) { return a.localeCompare(b); }).map(function (n) { return { key: n, name: n, icon: '' }; });
  }
  screens.visited = function () {
    var k = ui.visitedTab, V = db.visited[k], rows = visitedRows(k);
    var total = k === 'places' ? null : rows.length, n = Object.keys(V).length;
    var html = head('Places visited', VISITED_TABS.map(function (x) { return Object.keys(db.visited[x[0]]).length + ' ' + x[1].toLowerCase(); }).join(' · '));
    html += '<div class="seg" role="group" aria-label="Which list">' + VISITED_TABS.map(function (x) { return '<button data-act="visitedTab" data-v="' + x[0] + '" aria-pressed="' + (x[0] === k) + '">' + (x[0] === 'parks' ? 'US parks' : x[1].replace('Top destinations', 'Top places')) + '</button>'; }).join('') + '</div>';
    html += '<div class="visit-sum"><strong>' + n + '</strong>' + (total ? ' of ' + total : '') + ' visited' + (total ? '<span class="vbar"><i style="width:' + Math.round(100 * n / total) + '%"></i></span>' : '') + '</div>';
    html += '<input class="input search" type="search" placeholder="Find" data-vfilter aria-label="Find in the list">';
    function row(r) { var on = !!V[r.key]; return '<div data-vname="' + esc(r.name.toLowerCase()) + '">' + checkRow(on, 'visitToggle', r.key, (on ? 'Unmark ' : 'Mark visited: ') + r.name, '<span class="task-body"><span class="task-title">' + (r.icon ? r.icon + ' ' : '') + esc(r.name) + '</span>' + (on && V[r.key] !== true ? '<span class="meta"><span>' + esc(fmtDate(V[r.key], { full: true })) + '</span></span>' : '') + '</span>') + '</div>'; }
    var seen = rows.filter(function (r) { return V[r.key]; }), rest = rows.filter(function (r) { return !V[r.key]; });
    if (seen.length) html += section('Visited', seen.length) + '<div class="list vlist">' + seen.map(row).join('') + '</div>';
    html += section('Not yet', rest.length) + '<div class="list vlist">' + rest.map(row).join('') + '</div>';
    if (k !== 'countries') html += '<form class="mini-add" data-form="visitAdd" novalidate autocomplete="off"><input class="input" name="name" placeholder="Add a place that isn’t listed" aria-label="New place"><button class="btn" type="submit">Add</button></form>';
    return html;
  };
  actions.visitedTab = function (el) { ui.visitedTab = el.dataset.v; render(true); };
  actions.visitToggle = function (el) { var V = db.visited[ui.visitedTab], k = el.dataset.id; if (V[k]) delete V[k]; else V[k] = today(); save(); render(); };
  submitters.visitAdd = function (form) { var n = val(form, 'name'); if (!n) return; db.visited[ui.visitedTab][n] = today(); save(); render(); toast('Added: ' + n); };
  document.addEventListener('input', function (e) {
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-vfilter')) return;
    var q = e.target.value.trim().toLowerCase();
    $all('#screen [data-vname]').forEach(function (r) { r.hidden = !!q && r.dataset.vname.indexOf(q) < 0; });
  });

  /* ---------- Message inboxes: places to check every day ---------- */
  screens.inboxes = function () {
    var t = today(), xs = sortByOrder(db.inboxes), n = xs.filter(function (x) { return x.checked[t]; }).length;
    var html = head('Message inboxes', 'Where messages arrive. Tick each one when you’ve checked it today.', '<button class="btn ghost" data-act="newInbox">+ Place</button>');
    if (!xs.length) return html + '<div class="empty">Add the places you check: Gmail, Telegram, WhatsApp, Instagram DMs, work Slack…</div>';
    html += section('Checked today', n + '/' + xs.length);
    return html + '<div class="list">' + xs.map(function (x) {
      return checkRow(!!x.checked[t], 'inboxCheck', x.id, 'Checked ' + x.name, '<button class="task-body" data-act="editInbox" data-id="' + esc(x.id) + '"><span class="task-title">' + esc(x.name) + '</span>' + (x.note ? '<span class="meta"><span>' + esc(x.note) + '</span></span>' : '') + '</button>',
        x.link ? '<a class="tiny-btn link-tiny" href="' + esc(x.link) + '" target="_blank" rel="noopener noreferrer" data-inbox-open="' + esc(x.id) + '">Open</a>' : '');
    }).join('') + '</div>';
  };
  function inboxForm(x) {
    itemSheet({ title: x ? 'Edit place' : 'New place to check', form: 'inbox', id: x && x.id, del: 'deleteInbox',
      fields: fieldIn('name', 'Name', x && x.name, ' required autofocus placeholder="Work email"') + fieldIn('link', 'Link (optional)', x && x.link, ' inputmode="url" autocapitalize="off" placeholder="https://mail.google.com, tg://, whatsapp://"') + fieldIn('note', 'Note', x && x.note, ' placeholder="Which account"') });
  }
  actions.newInbox = function () { inboxForm(null); };
  actions.editInbox = function (el) { var x = byId(db.inboxes, el.dataset.id); if (x) inboxForm(x); };
  submitters.inbox = function (form) {
    var name = val(form, 'name'); if (!name) { $('#itemErr').textContent = 'Name the place.'; return; }
    var x = form.dataset.id ? byId(db.inboxes, form.dataset.id) : { id: 'ib_' + uid(), order: nextOrder(db.inboxes), checked: {} };
    var link = val(form, 'link'); x.name = name; x.link = link ? (/^[a-z][a-z0-9+.-]*:/i.test(link) ? link : normUrl(link)) : ''; x.note = val(form, 'note');
    if (!form.dataset.id) db.inboxes.push(x);
    save(); closeSheet(); render();
  };
  actions.deleteInbox = function (el) { removeById('inboxes', el.dataset.id); };
  actions.inboxCheck = function (el) { var x = byId(db.inboxes, el.dataset.id), t = today(); if (!x) return; if (x.checked[t]) delete x.checked[t]; else x.checked[t] = true; save(); render(); };
  /* Opening a place marks it checked; the link still opens normally. */
  document.addEventListener('click', function (e) {
    var a = e.target.closest && e.target.closest('[data-inbox-open]'); if (!a) return;
    var x = byId(db.inboxes, a.dataset.inboxOpen), t = today(); if (x && !x.checked[t]) { x.checked[t] = true; save(); setTimeout(render, 300); }
  });

  /* ---------- Copy-paste data ---------- */
  ui.snipQuery = '';
  screens.snippets = function () {
    var q = ui.snipQuery.trim().toLowerCase();
    var xs = db.snippets.filter(function (s) { return !q || (s.label + ' ' + s.value).toLowerCase().indexOf(q) >= 0; }).sort(function (a, b) { return (b.usedAt || b.createdAt || 0) - (a.usedAt || a.createdAt || 0); });
    var html = head('Copy-paste data', 'Text you paste often. Tap Copy.', '<button class="btn ghost" data-act="newSnippet">+ Add</button>');
    html += '<div class="notice" style="margin-bottom:12px">Not encrypted. Keep passwords, card numbers and documents in Safe Storage.</div>';
    if (db.snippets.length > 6) html += '<input class="input search" type="search" placeholder="Search" data-snipq value="' + esc(ui.snipQuery) + '" aria-label="Search copy-paste data">';
    if (!db.snippets.length) return html + '<div class="empty">Add things like your address, company details, IBAN for invoices, email signature, a standard reply.</div>';
    return html + '<div class="list" id="snipList">' + xs.map(function (s) {
      return '<div class="bm"><button class="media-body" data-act="editSnippet" data-id="' + esc(s.id) + '"><strong>' + esc(s.label) + '</strong><span class="muted small snip-val">' + esc(s.value) + '</span></button><button class="tiny-btn" data-act="copySnippet" data-id="' + esc(s.id) + '">Copy</button></div>';
    }).join('') + '</div>';
  };
  document.addEventListener('input', function (e) {
    if (!e.target.hasAttribute || !e.target.hasAttribute('data-snipq')) return;
    ui.snipQuery = e.target.value; var tmp = document.createElement('div'); tmp.innerHTML = screens.snippets(); var a = $('#snipList'), b = tmp.querySelector('#snipList'); if (a && b) a.innerHTML = b.innerHTML;
  });
  function snippetForm(s) {
    itemSheet({ title: s ? 'Edit' : 'New copy-paste item', form: 'snippet', id: s && s.id, del: 'deleteSnippet',
      fields: fieldIn('label', 'Name', s && s.label, ' required autofocus placeholder="Home address"') + '<label class="field"><span>Text to copy</span><textarea name="value" rows="5" required>' + esc(s ? s.value : '') + '</textarea></label>' });
  }
  actions.newSnippet = function () { snippetForm(null); };
  actions.editSnippet = function (el) { var s = byId(db.snippets, el.dataset.id); if (s) snippetForm(s); };
  submitters.snippet = function (form) {
    var label = val(form, 'label'), value = form.elements.value.value; if (!label || !value.trim()) { $('#itemErr').textContent = 'Add a name and the text.'; return; }
    var s = form.dataset.id ? byId(db.snippets, form.dataset.id) : { id: 'sn_' + uid(), createdAt: Date.now() };
    s.label = label; s.value = value; if (!form.dataset.id) db.snippets.push(s);
    save(); closeSheet(); render();
  };
  actions.deleteSnippet = function (el) { removeById('snippets', el.dataset.id); };
  actions.copySnippet = function (el) {
    var s = byId(db.snippets, el.dataset.id); if (!s) return;
    Promise.resolve(copyText(s.value)).then(function () { s.usedAt = Date.now(); save(); toast('Copied: ' + s.label); }, function () { toast('Copy failed. Open the item and copy by hand.'); });
  };

  /* ---------- My social media ---------- */
  var SOCIAL = [['Instagram', 'https://instagram.com/'], ['Telegram', 'https://t.me/'], ['WhatsApp', 'https://wa.me/'], ['Facebook', 'https://facebook.com/'], ['X', 'https://x.com/'], ['LinkedIn', 'https://linkedin.com/in/'], ['YouTube', 'https://youtube.com/@'], ['TikTok', 'https://tiktok.com/@'], ['Threads', 'https://threads.net/@'], ['VK', 'https://vk.com/'], ['Other', '']];
  function socialUrl(s) {
    if (s.url) return s.url;
    var p = SOCIAL.filter(function (x) { return x[0] === s.platform; })[0], h = (s.handle || '').replace(/^@/, '').trim();
    if (!p || !p[1] || !h) return '';
    return p[1] + (s.platform === 'WhatsApp' ? h.replace(/\D/g, '') : h);
  }
  screens.socials = function () {
    var html = head('My social media', 'Your own accounts: handles and links in one place.', '<button class="btn ghost" data-act="newSocial">+ Account</button>');
    if (!db.socials.length) return html + '<div class="empty">Add your Instagram, Telegram, LinkedIn and other accounts. Passwords go to Safe Storage.</div>';
    return html + '<div class="list">' + sortByOrder(db.socials).map(function (s) {
      var u = socialUrl(s);
      return '<div class="bm"><button class="media-body" data-act="editSocial" data-id="' + esc(s.id) + '"><strong>' + esc(s.platform) + (s.handle ? ' · ' + esc(s.handle) : '') + '</strong><span class="muted small">' + esc(s.note || (u ? host(u) : '')) + '</span></button>' +
        '<button class="tiny-btn" data-act="copySocial" data-id="' + esc(s.id) + '">Copy</button>' + (u ? '<a class="tiny-btn link-tiny" href="' + esc(u) + '" target="_blank" rel="noopener noreferrer">Open</a>' : '') + '</div>';
    }).join('') + '</div>';
  };
  function socialForm(s) {
    itemSheet({ title: s ? 'Edit account' : 'New account', form: 'social', id: s && s.id, del: 'deleteSocial',
      fields: '<label class="field"><span>Network</span><select name="platform">' + options(SOCIAL.map(function (x) { return x[0]; }), s ? s.platform : 'Instagram') + '</select></label>' +
        fieldIn('handle', 'Username or phone', s && s.handle, ' autocapitalize="off" placeholder="@alex"') + fieldIn('url', 'Link (optional)', s && s.url, ' inputmode="url" autocapitalize="off" placeholder="Filled in from the username"') + fieldIn('note', 'Note', s && s.note, ' placeholder="Personal, business, Betterplace…"') });
  }
  actions.newSocial = function () { socialForm(null); };
  actions.editSocial = function (el) { var s = byId(db.socials, el.dataset.id); if (s) socialForm(s); };
  submitters.social = function (form) {
    var handle = val(form, 'handle'), url = val(form, 'url'); if (!handle && !url) { $('#itemErr').textContent = 'Add a username or a link.'; return; }
    var s = form.dataset.id ? byId(db.socials, form.dataset.id) : { id: 'so_' + uid(), order: nextOrder(db.socials) };
    Object.assign(s, { platform: val(form, 'platform'), handle: handle, url: url ? normUrl(url) : '', note: val(form, 'note') });
    if (!form.dataset.id) db.socials.push(s);
    save(); closeSheet(); render();
  };
  actions.deleteSocial = function (el) { removeById('socials', el.dataset.id); };
  actions.copySocial = function (el) { var s = byId(db.socials, el.dataset.id); if (!s) return; var v = socialUrl(s) || s.handle; Promise.resolve(copyText(v)).then(function () { toast('Copied'); }, function () { toast('Copy failed'); }); };

  /* ---------- Feature requests for Focus itself ---------- */
  screens.features = function () {
    var open = db.features.filter(function (f) { return !f.done; }).sort(function (a, b) { return a.createdAt - b.createdAt; }), done = db.features.filter(function (f) { return f.done; });
    var html = head('Feature requests', 'Ideas for Focus. Bring them to the next update.');
    html += '<div class="list">' + open.map(function (f) { return checkRow(false, 'featureToggle', f.id, 'Mark done', '<button class="task-body" data-act="editFeature" data-id="' + esc(f.id) + '"><span class="task-title">' + esc(f.text) + '</span><span class="meta"><span>' + esc(fmtDate(ymd(new Date(f.createdAt)), { full: true })) + '</span></span></button>'); }).join('') + '</div>';
    html += '<form class="mini-add" data-form="feature" novalidate autocomplete="off"><input class="input" id="featAddIn" name="text" placeholder="New idea" aria-label="New idea"><button class="btn" type="submit">Add</button></form>';
    if (open.length) html += '<button class="btn ghost block" style="margin-top:10px" data-act="copyFeatures">Copy the list for Claude</button>';
    if (done.length) html += section('Done', done.length) + '<div class="list">' + done.map(function (f) { return checkRow(true, 'featureToggle', f.id, 'Reopen', '<button class="task-body" data-act="editFeature" data-id="' + esc(f.id) + '"><span class="task-title">' + esc(f.text) + '</span></button>'); }).join('') + '</div>';
    return html;
  };
  submitters.feature = function (form) { var t = val(form, 'text'); if (!t) return; db.features.push({ id: 'fq_' + uid(), text: t, done: false, createdAt: Date.now() }); save(); render(); var i = $('#featAddIn'); if (i) i.focus(); };
  actions.featureToggle = function (el) { var f = byId(db.features, el.dataset.id); if (f) { f.done = !f.done; save(); render(); } };
  actions.editFeature = function (el) { var f = byId(db.features, el.dataset.id); if (f) itemSheet({ title: 'Edit idea', form: 'featureEdit', id: f.id, del: 'deleteFeature', fields: '<label class="field"><span>Idea</span><textarea name="text" rows="4" required>' + esc(f.text) + '</textarea></label>' }); };
  submitters.featureEdit = function (form) { var f = byId(db.features, form.dataset.id), t = form.elements.text.value.trim(); if (!f || !t) return; f.text = t; save(); closeSheet(); render(); };
  actions.deleteFeature = function (el) { removeById('features', el.dataset.id); };
  actions.copyFeatures = function () {
    var txt = 'Focus feature requests:\n' + db.features.filter(function (f) { return !f.done; }).map(function (f, i) { return (i + 1) + '. ' + f.text; }).join('\n');
    Promise.resolve(copyText(txt)).then(function () { toast('Copied. Paste it into the chat.'); }, function () { toast('Copy failed'); });
  };

  /* ---------- Watch · Read · Listen: just a title and an optional link ---------- */
  function guessMediaType(link, fallback) {
    var h = link ? host(link) : '';
    if (/youtube|youtu\.be/.test(h)) return 'YouTube';
    if (/spotify|music\.apple|music\.yandex|soundcloud/.test(h)) return /podcast|episode|show/.test(link) ? 'Podcast' : 'Music';
    if (/kinopoisk|imdb|netflix|letterboxd/.test(h)) return 'Movie';
    if (/litres|goodreads|amazon\.|books\.google/.test(h)) return 'Book';
    return fallback || 'Movie';
  }
  var _media7 = screens.media;
  screens.media = function () {
    var html = _media7();
    var add = '<form class="mini-add media-add" data-form="mediaQuick" novalidate autocomplete="off"><input class="input" name="title" placeholder="Title or paste a link" aria-label="Title"><input class="input" name="link" placeholder="Link (optional)" inputmode="url" autocapitalize="off" aria-label="Link"><button class="btn" type="submit">Add</button></form>';
    return html.replace('<div class="seg"', add + '<div class="seg"');
  };
  submitters.mediaQuick = function (form) {
    var title = val(form, 'title'), link = val(form, 'link');
    if (/^https?:\/\/\S+$/i.test(title) && !link) { link = title; title = ''; }
    if (!title && !link) return;
    link = link ? normUrl(link) : '';
    if (!title) title = host(link);
    db.media.push({ id: 'md_' + uid(), createdAt: Date.now(), title: title, type: guessMediaType(link, ui.mediaType), status: 'To do', link: link, by: '', note: '' });
    ui.mediaStatus = 'To do'; save(); render(); toast('Added');
    var f = $('#screen form[data-form=mediaQuick] input'); if (f) f.focus();
  };
  /* The edit form no longer asks for an author. */
  var _editMedia7 = actions.editMedia;
  actions.editMedia = function (el) { _editMedia7(el); var by = $('#sheet input[name=by]'); if (by && !by.value) by.closest('.field').remove(); };
  var _newMedia7 = actions.newMedia;
  actions.newMedia = function () { _newMedia7(); var by = $('#sheet input[name=by]'); if (by) by.closest('.field').remove(); };

  /* ---------- Calculator ---------- */
  function calcEval(s) {
    var toks = String(s).replace(/×/g, '*').replace(/÷/g, '/').replace(/−/g, '-').replace(/,/g, '.').match(/\d*\.?\d+(?:e[+-]?\d+)?|[-+*/%()]/gi);
    if (!toks) return NaN;
    var i = 0;
    function peek() { return toks[i]; }
    function num() {
      var t = toks[i++];
      if (t === '-') return -num(); if (t === '+') return num();
      if (t === '(') { var v = add(); if (toks[i] === ')') i++; return v; }
      var n = parseFloat(t); if (isNaN(n)) throw new Error('bad');
      if (peek() === '%') { i++; n = n / 100; }
      return n;
    }
    function mul() { var v = num(); while (peek() === '*' || peek() === '/') { var o = toks[i++], r = num(); v = o === '*' ? v * r : v / r; } return v; }
    function add() { var v = mul(); while (peek() === '+' || peek() === '-') { var o = toks[i++], r = mul(); v = o === '+' ? v + r : v - r; } return v; }
    try { var out = add(); return i === toks.length ? out : NaN; } catch (e) { return NaN; }
  }
  function calcFmt(n) { if (!isFinite(n)) return 'Error'; var r = Math.round(n * 1e10) / 1e10; return Math.abs(r) >= 1e15 ? r.toExponential(6) : r.toLocaleString('en-US', { maximumFractionDigits: 10 }); }
  ui.calc = '';
  actions.openCalc = function () {
    var keys = ['C', '⌫', '%', '÷', '7', '8', '9', '×', '4', '5', '6', '−', '1', '2', '3', '+', '(', '0', '.', '='];
    openSheet('Calculator', '<div class="calc"><div class="calc-in" id="calcIn" aria-live="polite">' + esc(ui.calc || '0') + '</div><div class="calc-out muted" id="calcOut"></div>' +
      '<div class="calc-keys">' + keys.map(function (k) { return '<button type="button" class="calc-key' + (/[÷×−+=]/.test(k) ? ' op' : '') + (k === '=' ? ' eq' : '') + '" data-calc="' + k + '">' + k + '</button>'; }).join('') + '</div>' +
      '<button type="button" class="btn ghost block" style="margin-top:10px" data-act="calcCopy">Copy result</button></div>');
    calcShow();
  };
  function calcShow() {
    var a = $('#calcIn'), b = $('#calcOut'); if (!a) return;
    a.textContent = ui.calc || '0';
    var v = calcEval(ui.calc); b.textContent = ui.calc && /[-+×÷*/%−]/.test(ui.calc.slice(1)) && isFinite(v) ? '= ' + calcFmt(v) : '';
  }
  function calcKey(k) {
    if (k === 'C') ui.calc = '';
    else if (k === '⌫') ui.calc = ui.calc.slice(0, -1);
    else if (k === '=') { var v = calcEval(ui.calc); ui.calc = isFinite(v) ? String(Math.round(v * 1e10) / 1e10) : ui.calc; }
    else if (k === '(') ui.calc += /[\d.)]$/.test(ui.calc) ? ')' : '(';
    else ui.calc += k;
    calcShow();
  }
  document.addEventListener('click', function (e) { var b = e.target.closest && e.target.closest('[data-calc]'); if (b) { e.preventDefault(); calcKey(b.dataset.calc); } });
  document.addEventListener('keydown', function (e) {
    if (!$('#calcIn') || e.target.matches('input, textarea')) return;
    var map = { '*': '×', '/': '÷', '-': '−', Enter: '=', Backspace: '⌫', Escape: null };
    var k = e.key in map ? map[e.key] : e.key; if (k === null) return;
    if (/^[\d.+%()×÷−=⌫]$/.test(k) || k === '⌫') { e.preventDefault(); calcKey(k === ')' ? '(' : k); }
  });
  actions.calcCopy = function () { var v = calcEval(ui.calc); Promise.resolve(copyText(isFinite(v) ? String(Math.round(v * 1e10) / 1e10) : ui.calc)).then(function () { toast('Copied'); }); };

  /* ---------- Readme mindset, balance hidden by default ---------- */
  actions.editMindset = function () {
    openSheet('Readme mindset', '<form data-form="mindset" novalidate><label class="field"><span>Principles to read every day</span><textarea name="text" rows="10" placeholder="I decide what matters today.&#10;Health first.&#10;One thing at a time.">' + esc(db.mindset) + '</textarea></label><div class="actions"><button class="btn block" type="submit">Save</button></div></form>');
  };
  submitters.mindset = function (form) { db.mindset = form.elements.text.value.trim(); save(); closeSheet(); render(); };
  /* ---------- pull down to refresh ---------- */
  (function () {
    var y0 = null, pulling = false, ind = null, dist = 0;
    function atTop() { return (window.scrollY || document.documentElement.scrollTop || 0) <= 0 && (($('#screen') || {}).scrollTop || 0) <= 0; }
    function blocked(e) { return sheetOpen() || $('#drawer').classList.contains('on') || document.documentElement.classList.contains('locked') || (e.target.closest && e.target.closest('input, textarea, select, [data-drag], .sheet')); }
    document.addEventListener('touchstart', function (e) { if (e.touches.length !== 1 || blocked(e) || !atTop()) { y0 = null; return; } y0 = e.touches[0].clientY; dist = 0; }, { passive: true });
    document.addEventListener('touchmove', function (e) {
      if (y0 == null) return; dist = e.touches[0].clientY - y0;
      if (dist <= 0) { if (ind) ind.style.transform = 'translate(-50%, -60px)'; pulling = false; return; }
      if (!ind) { ind = document.createElement('div'); ind.className = 'ptr'; ind.setAttribute('aria-hidden', 'true'); ind.textContent = '↻'; document.body.appendChild(ind); }
      pulling = true; var p = Math.min(dist, 110);
      ind.style.transform = 'translate(-50%, ' + (p * 0.7 - 40) + 'px) rotate(' + (p * 3) + 'deg)'; ind.classList.toggle('ready', p > 80);
    }, { passive: true });
    document.addEventListener('touchend', function () {
      if (y0 == null) return; y0 = null; if (!pulling || !ind) return; pulling = false;
      var el = ind;
      if (dist > 80) {
        el.classList.add('spin'); el.style.transform = 'translate(-50%, 20px)';
        Promise.all([refreshMarket(true).catch(function () { }), refreshWeather(true).catch(function () { }), Cloud.signedIn() ? Cloud.sync().catch(function () { }) : null])
          .then(function () { render(); toast(Cloud.signedIn() ? 'Refreshed and synced' : 'Refreshed'); })
          .then(function () { el.style.transform = 'translate(-50%, -60px)'; setTimeout(function () { el.classList.remove('spin', 'ready'); }, 250); });
      } else el.style.transform = 'translate(-50%, -60px)';
    });
  })();


  /* ---------- where the new sections live in the menu ---------- */
  Object.assign(ROUTES, {
    visited: { title: 'Places visited', icon: 'visited' }, inboxes: { title: 'Message inboxes', icon: 'inboxes' },
    snippets: { title: 'Copy-paste data', icon: 'snippets' }, shopping: { title: 'Shopping lists', icon: 'shop' },
    socials: { title: 'My social media', icon: 'socials' }, features: { title: 'Feature requests', icon: 'features' }
  });
  function addToGroup(name, keys, after) {
    var g = DRAWER_GROUPS.filter(function (x) { return x[0] === name; })[0]; if (!g) return;
    var at = after ? g[1].indexOf(after) : -1;
    if (at < 0) Array.prototype.push.apply(g[1], keys); else Array.prototype.splice.apply(g[1], [at + 1, 0].concat(keys));
  }
  addToGroup('Life', ['visited']);
  addToGroup('Knowledge', ['inboxes', 'socials']);
  addToGroup('Vault', ['snippets']);
  addToGroup('Money', ['shopping']);
  addToGroup('App', ['features'], 'structure');
  Object.assign(DRAWER_SUB, { visited: 'Countries, US parks, top places', inboxes: 'Where to check messages', snippets: 'Text to copy in one tap', shopping: 'Shopping, groceries, packing', socials: 'Your accounts and links', features: 'Ideas for the next update' });

  /* ---------- Home: EUR and AUD, S&P 500 and Dow, calculator; Readme mindset ---------- */
  function refreshFx2(force) {
    var c = readCache('focus.fx2');
    if (!force && c && Date.now() - c.t < 30 * 60000) return Promise.resolve(c);
    return fetchJson('https://api.coingecko.com/api/v3/simple/price?ids=tether,bitcoin&vs_currencies=usd,eur,aud,rub,idr&include_24hr_change=true').then(function (j) {
      var T = j.tether || {}, tu = T.usd || 1, B = j.bitcoin || {};
      var m = { t: Date.now(), eurUsd: T.eur ? tu / T.eur : null, eurChg: T.eur_24h_change == null ? null : -T.eur_24h_change, audUsd: T.aud ? tu / T.aud : null, audChg: T.aud_24h_change == null ? null : -T.aud_24h_change,
        eurRub: T.rub && T.eur ? T.rub / T.eur : null, eurRubChg: T.rub_24h_change != null && T.eur_24h_change != null ? T.rub_24h_change - T.eur_24h_change : null };
      /* units of each currency per 1 US dollar, for the converter */
      m.per = { USD: 1, USDT: 1 / tu };
      ['EUR', 'AUD', 'RUB', 'IDR'].forEach(function (c) { var v = T[c.toLowerCase()]; if (v) m.per[c] = v / tu; });
      if (B.usd) m.per.BTC = 1 / B.usd;
      writeCache('focus.fx2', m); return m;
    });
  }
  var _widgetsHtml110 = widgetsHtml;
  widgetsHtml = function () {
    var html = _widgetsHtml110(), W = db.settings.widgets, m = readCache('focus.fx2'), out = '';
    function tileW(lbl, id, v, sub) { return '<div class="widget"><span class="wl">' + lbl + '</span><span class="wv" id="' + id + '">' + v + '</span>' + sub + '</div>'; }
    function link(lbl, v, sub, href) { return '<a class="widget" href="' + esc(href) + '" target="_blank" rel="noopener noreferrer"><span class="wl">' + lbl + '</span><span class="wv">' + v + '</span><span class="wchg">' + sub + '</span></a>'; }
    if (W.fx2) {
      out += tileW('EUR → USD', 'wEur', m && m.eurUsd ? esc(m.eurUsd.toFixed(3)) : '…', '<span id="wEurC">' + chg(m && m.eurChg) + '</span>');
      out += tileW('AUD → USD', 'wAud', m && m.audUsd ? esc(m.audUsd.toFixed(3)) : '…', '<span id="wAudC">' + chg(m && m.audChg) + '</span>');
      out += tileW('EUR → RUB', 'wEurRub', m && m.eurRub ? esc(m.eurRub.toFixed(2)) : '…', '<span id="wEurRubC">' + chg(m && m.eurRubChg) + '</span>');
    }
    if (W.indices) { out += link('S&amp;P 500', 'SPX ↗', 'Google Finance', 'https://www.google.com/finance/quote/.INX:INDEXSP'); out += link('Dow Jones', 'DJI ↗', 'Google Finance', 'https://www.google.com/finance/quote/.DJI:INDEXDJX'); }
    if (W.calc) out += '<button class="widget" data-act="openConverter"><span class="wl">Converter</span><span class="wv">$ ⇄ ₽</span><span class="wchg">USD, EUR, RUB, IDR…</span></button>';
    if (W.calc) out += '<button class="widget" data-act="openCalc"><span class="wl">Calculator</span><span class="wv">±×÷</span><span class="wchg">Tap to open</span></button>';
    if (!out) return html;
    if (!html) return '<div class="widgets">' + out + '</div>';
    var k = html.lastIndexOf('</div>');
    return html.slice(0, k) + out + html.slice(k);
  };
  var _updateWidgets110 = updateWidgets;
  updateWidgets = function () {
    _updateWidgets110();
    if (ui.route.name !== 'home' || !db.settings.widgets.fx2) return;
    refreshFx2().then(function (m) {
      function set(id, h) { var el = $('#' + id); if (el) el.innerHTML = h; }
      set('wEur', m.eurUsd ? esc(m.eurUsd.toFixed(3)) : '—'); set('wEurC', chg(m.eurChg));
      set('wAud', m.audUsd ? esc(m.audUsd.toFixed(3)) : '—'); set('wAudC', chg(m.audChg));
      set('wEurRub', m.eurRub ? esc(m.eurRub.toFixed(2)) : '—'); set('wEurRubC', chg(m.eurRubChg));
    }).catch(function () { /* offline: keep what is shown */ });
  };
  var _home110x = screens.home;
  screens.home = function () {
    var h = _home110x();
    var block = section('Readme mindset', null, '<button class="link-btn" data-act="editMindset">' + (db.mindset ? 'Edit' : '+ Write') + '</button>') +
      (db.mindset ? '<button class="card pad mindset" data-act="editMindset">' + esc(db.mindset) + '</button>' : '<button class="empty focus-empty" data-act="editMindset">Write the principles you want to read every day.</button>');
    var k = h.indexOf('<div class="section"><h2>My priorities');
    return k >= 0 ? h.slice(0, k) + block + h.slice(k) : h + block;
  };

  /* ---------- switches for the new Home widgets, on the layout screen ---------- */
  var _structure110x = screens.structure;
  screens.structure = function () {
    var W = db.settings.widgets;
    function sw(k, l) { return '<label class="set-row"><span class="set-l">' + l + '</span><input type="checkbox" data-chg="widget" data-k="' + k + '"' + (W[k] ? ' checked' : '') + '></label>'; }
    return _structure110x() + section('Home widgets') + '<div class="card set-card">' + sw('fx2', 'EUR and AUD rates') + sw('indices', 'S&amp;P 500 and Dow Jones links') + sw('calc', 'Calculator and currency converter') + '</div>';
  };
  actions.widget = function (el) { db.settings.widgets[el.dataset.k] = !!el.checked; save(); toast('Saved'); };

  var _boot110x = boot;
  boot = function () { _boot110x(); window.FocusDebug.calcEval = calcEval; };

