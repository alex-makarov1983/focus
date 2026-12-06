  /* ================= v1.6.1: monthly balances made simple ================= */
  APP_VERSION = '1.6.1';

  /* My debts are always stored as negative, debts to me as positive, whatever sign you type. */
  function signedAmount(cat, v) { return cat === 'mydebt' ? -Math.abs(v) : cat === 'theirdebt' ? Math.abs(v) : v; }
  function shownAmount(cat, v) { return cat === 'mydebt' || cat === 'theirdebt' ? Math.abs(v) : v; }
  function parseAmount(raw) {
    raw = String(raw == null ? '' : raw).replace(/\s/g, '').replace(',', '.');
    if (raw === '') return null;
    var n = parseFloat(raw);
    return isNaN(n) ? NaN : Math.round(n * 100) / 100;
  }
  function amountLabel(cat) { return cat === 'mydebt' ? 'I owe' : cat === 'theirdebt' ? 'Owed to me' : 'Balance'; }
  function putBalance(accId, date, amount) {
    db.balances = db.balances.filter(function (b) { return !(b.account === accId && b.date === date); });
    db.balances.push({ id: uid(), account: accId, date: date, amount: amount });
  }
  function monthName(d) { return MONTHS[parseYmd(d).getMonth()]; }
  function recordedThisMonth() { var m = today().slice(0, 7); return db.balances.some(function (b) { return b.date.slice(0, 7) === m; }); }

  /* ---------- account form: name, type, currency, balance and date in one step ---------- */
  accountForm = function (a) {
    var lb = a ? latestBalances('')[a.id] : null, cat = a ? a.category : 'bank';
    openSheet(a ? 'Edit account' : 'New account', '<form data-form="account" data-id="' + esc(a ? a.id : '') + '" novalidate>' +
      '<label class="field"><span>Account name</span><input name="name" value="' + esc(a ? a.name : '') + '" required' + (a ? '' : ' autofocus') + ' placeholder="e.g. BCA Bali, Tinkoff RUB, Loan to Ivan"></label><p class="hint" id="accErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="fields2"><label class="field"><span>Type</span><select name="category" data-acc-cat>' + options(ACC_CATS, cat) + '</select></label>' +
      '<label class="field"><span>Currency</span><select name="currency">' + options(CURRENCIES, a ? a.currency : 'USD') + '</select></label></div>' +
      '<div class="fields2"><label class="field"><span id="accAmtL">' + amountLabel(cat) + '</span><input name="amount" type="text" inputmode="decimal" placeholder="' + (lb ? esc(String(shownAmount(cat, lb.amount))) : '0') + '"></label>' +
      '<label class="field"><span>Date of the entry</span><input type="date" name="date" value="' + today() + '" required></label></div>' +
      '<p class="hint">' + (a ? (lb ? 'Last entry: ' + esc(fmtMoney(lb.amount, a.currency)) + ' on ' + esc(fmtDate(lb.date, { full: true })) + '. Enter a new amount to add an entry for this date, or leave it empty.' : 'No entries yet.') : 'Credit cards and debts: type the amount without a minus, Focus counts it as money you owe.') + '</p>' +
      '<div class="actions"><button class="btn block" type="submit">Save account</button>' + (a ? '<button type="button" class="btn danger block" data-act="deleteAccount" data-id="' + esc(a.id) + '">Delete account and its history</button>' : '') + '</div></form>');
  };
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute || !t.hasAttribute('data-acc-cat')) return;
    var l = $('#accAmtL'); if (l) l.textContent = amountLabel(t.value);
  });
  submitters.account = function (form) {
    var name = val(form, 'name'), err = $('#accErr');
    if (!name) { err.textContent = 'Name the account.'; return; }
    var amt = parseAmount(val(form, 'amount')), date = val(form, 'date');
    if (amt !== null && isNaN(amt)) { err.textContent = 'The balance must be a number.'; return; }
    if (amt !== null && !/^\d{4}-\d{2}-\d{2}$/.test(date)) { err.textContent = 'Choose the date of the entry.'; return; }
    var isNew = !form.dataset.id, a = isNew ? { id: 'acc_' + uid() } : byId(db.accounts, form.dataset.id);
    if (!a) { closeSheet(); return; }
    var oldCat = a.category;
    a.name = name; a.category = val(form, 'category'); a.currency = val(form, 'currency');
    if (isNew) db.accounts.push(a);
    if (!isNew && oldCat !== a.category) db.balances.forEach(function (b) { if (b.account === a.id) b.amount = signedAmount(a.category, b.amount); });
    if (amt !== null) putBalance(a.id, date, signedAmount(a.category, amt));
    save(); closeSheet(); ui.moneyTab = 'balance'; render();
    toast(amt !== null ? 'Saved ' + name + ': ' + fmtMoney(signedAmount(a.category, amt), a.currency) : 'Account saved');
  };

  /* ---------- monthly entry: every account on one screen, grouped, with last month shown ---------- */
  actions.recordBalances = function (el) {
    var date = (el && el.dataset && el.dataset.date) || today(), lb = latestBalances(date);
    var groups = ACC_CATS.map(function (c) {
      var accs = db.accounts.filter(function (a) { return a.category === c[0]; }); if (!accs.length) return '';
      return '<div class="bal-grp">' + esc(c[1]) + '</div>' + accs.map(function (a) {
        var b = lb[a.id];
        return '<label class="bal-field"><span class="bf-name">' + esc(a.name) + '<span class="muted small">' + esc(a.currency) + (b ? ' · last ' + esc(fmtDate(b.date, { full: true })) : ' · no entries yet') + '</span></span>' +
          '<input type="text" inputmode="decimal" name="acc_' + esc(a.id) + '" value="' + (b ? esc(String(shownAmount(a.category, b.amount))) : '') + '" placeholder="0" aria-label="' + esc(a.name + ', ' + amountLabel(a.category)) + '"></label>';
      }).join('');
    }).join('');
    openSheet('Record balances', '<form data-form="balances" novalidate>' +
      '<label class="field"><span>Date of the entry</span><input type="date" name="date" value="' + esc(date) + '" required></label>' +
      (db.accounts.length ? '<p class="hint">Prefilled with the latest amounts: change only what moved. Debts are typed without a minus.</p>' + groups : '<p class="hint">Add your first account below. Next month every account will be listed here.</p>') +
      '<div class="bal-grp">Add an account</div>' +
      '<div class="bal-new"><input class="input" name="new_name" placeholder="Account name" aria-label="New account name">' +
      '<div class="fields2"><select class="input" name="new_cat" aria-label="New account type">' + options(ACC_CATS, 'bank') + '</select>' +
      '<select class="input" name="new_cur" aria-label="New account currency">' + options(CURRENCIES, 'USD') + '</select></div>' +
      '<input class="input" name="new_amount" type="text" inputmode="decimal" placeholder="Amount" aria-label="New account amount"></div>' +
      '<p class="hint" id="balErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="actions"><button class="btn block" type="submit">Save balances</button></div></form>');
  };
  submitters.balances = function (form) {
    var date = val(form, 'date'), err = $('#balErr');
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { err.textContent = 'Choose the date of the entry.'; return; }
    var bad = [];
    db.accounts.forEach(function (a) { var v = parseAmount((form.elements['acc_' + a.id] || {}).value); if (v !== null && isNaN(v)) bad.push(a.name); });
    var nn = val(form, 'new_name'), na = parseAmount(val(form, 'new_amount'));
    if (na !== null && isNaN(na)) bad.push(nn || 'the new account');
    if (bad.length) { err.textContent = 'Not a number: ' + bad.join(', ') + '.'; return; }
    if (!nn && na !== null) { err.textContent = 'Name the new account.'; form.elements.new_name.focus(); return; }
    db.accounts.forEach(function (a) {
      var v = parseAmount((form.elements['acc_' + a.id] || {}).value);
      if (v === null) db.balances = db.balances.filter(function (b) { return !(b.account === a.id && b.date === date); });
      else putBalance(a.id, date, signedAmount(a.category, v));
    });
    if (nn) {
      var acc = { id: 'acc_' + uid(), name: nn, category: val(form, 'new_cat') || 'bank', currency: val(form, 'new_cur') || 'USD' };
      db.accounts.push(acc);
      if (na !== null) putBalance(acc.id, date, signedAmount(acc.category, na));
    }
    save(); closeSheet(); ui.moneyTab = 'balance'; render(); toast('Balances saved for ' + fmtDate(date, { full: true }));
  };
  actions.newAccount = function () { accountForm(null); };

  /* ---------- Money remembers the tab you used last ---------- */
  ui.moneyTab = readCache('focus.moneyTab') || ui.moneyTab;
  actions.moneyTab = function (el) { ui.moneyTab = el.dataset.v; writeCache('focus.moneyTab', ui.moneyTab); render(); };

  /* ---------- My balance: monthly nudge at the top ---------- */
  var _balanceView161 = balanceView;
  balanceView = function () {
    var html = _balanceView161();
    if (!db.accounts.length || recordedThisMonth()) return html;
    var nudge = '<div class="notice bal-due"><span>' + esc(monthName(today())) + ' balances aren’t recorded yet.</span><button class="tiny-btn" data-act="recordBalances">Record now</button></div>';
    var i = html.indexOf('<div class="btn-row"');
    return i >= 0 ? html.slice(0, i) + nudge + html.slice(i) : nudge + html;
  };

  /* ---------- Home: net worth, and a reminder when this month isn't recorded ---------- */
  var _moneyCard161 = moneyCard;
  moneyCard = function () {
    var html = _moneyCard161(), extra;
    if (!db.accounts.length) extra = '<button class="link-btn" data-act="newAccount">+ Add your accounts to track net worth</button>';
    else if (!recordedThisMonth()) extra = '<button class="link-btn" data-act="recordBalances">Record ' + esc(monthName(today())) + ' balances</button>';
    else return html;
    return html.replace(/<\/div>$/, extra + '</div>');
  };

  /* ================= v1.6.2: tap an account to add or edit its balances; Credit cards ================= */
  APP_VERSION = '1.6.2';

  /* ---------- Credit cards: money you owe the bank, always counted as negative ---------- */
  (function () { for (var i = 0; i < ACC_CATS.length; i++) if (ACC_CATS[i][0] === 'mydebt') { ACC_CATS.splice(i, 0, ['card', 'Credit cards']); return; } })();
  function owes(cat) { return cat === 'mydebt' || cat === 'card'; }
  signedAmount = function (cat, v) { return owes(cat) ? -Math.abs(v) : cat === 'theirdebt' ? Math.abs(v) : v; };
  shownAmount = function (cat, v) { return owes(cat) || cat === 'theirdebt' ? Math.abs(v) : v; };
  amountLabel = function (cat) { return owes(cat) ? 'I owe' : cat === 'theirdebt' ? 'Owed to me' : 'Balance'; };
  balanceTotals = function (onDate, cur) {
    var lb = latestBalances(onDate), s = { cash: 0, bank: 0, crypto: 0, card: 0, mydebt: 0, theirdebt: 0, asset: 0 };
    db.accounts.forEach(function (a) { var b = lb[a.id]; if (b && a.category in s) s[a.category] += convert(b.amount, a.currency, cur); });
    s.liquid = s.cash + s.bank + s.crypto + s.card + s.mydebt + s.theirdebt; s.net = s.liquid + s.asset;
    return s;
  };
  function balCurrency() { return MONEY_CURS.indexOf(ui.balCur) >= 0 ? ui.balCur : (MONEY_CURS.indexOf(db.settings.currency) >= 0 ? db.settings.currency : 'USD'); }

  /* ---------- My balance: Credit cards in the summary, whole account rows tappable ---------- */
  var _balanceView162 = balanceView;
  balanceView = function () {
    var html = _balanceView162();
    if (!db.accounts.length) return html;
    var cur = balCurrency(), s = balanceTotals('', cur);
    html = html.replace('<div class="sum-row"><span>My debts</span>', '<div class="sum-row"><span>Credit cards</span><span class="money" data-sum="card">' + esc(fmtMoney(Math.round(s.card), cur)) + '</span></div><div class="sum-row"><span>My debts</span>');
    html = html.replace(/<tr><td>([^<]*)<\/td><td><button class="cell-btn" data-act="editAccount" data-id="([^"]+)"/g,
      '<tr class="acc-row" data-act="editAccount" data-id="$2"><td>$1</td><td><button class="cell-btn" data-act="editAccount" data-id="$2"');
    return html.replace('<div class="table-wrap">', '<p class="muted small" style="margin:-2px 0 8px">Tap an account to add or edit its balances.</p><div class="table-wrap">');
  };

  /* ---------- one account: current balance, add an entry, edit or delete any entry ---------- */
  function accountSheet(a, entryId) {
    var hist = db.balances.filter(function (b) { return b.account === a.id; }).sort(function (x, y) { return x.date < y.date ? 1 : -1; });
    var last = hist[0], edit = entryId ? byId(db.balances, entryId) : null, cat = a.category;
    var catName = label(ACC_CATS, cat) || cat;
    var html = '<div class="acc-now"><span class="muted small">' + esc(catName) + ' · ' + esc(a.currency) + '</span>' +
      '<span class="acc-amt money' + (last && last.amount < 0 ? ' neg' : '') + '" id="accNow">' + (last ? esc(fmtMoney(last.amount, a.currency)) : '—') + '</span>' +
      '<span class="muted small">' + (last ? 'as of ' + esc(fmtDate(last.date, { full: true })) : 'No entries yet') + '</span></div>';
    html += '<form data-form="accEntry" data-keep-submit data-id="' + esc(a.id) + '" data-entry="' + esc(edit ? edit.id : '') + '" class="card pad acc-entry" novalidate>' +
      '<strong>' + (edit ? 'Edit entry' : 'New entry') + '</strong>' +
      '<div class="fields2"><label class="field"><span>' + amountLabel(cat) + ', ' + esc(a.currency) + '</span><input name="amount" type="text" inputmode="decimal" value="' + (edit ? esc(String(shownAmount(cat, edit.amount))) : '') + '" placeholder="' + (last ? esc(String(shownAmount(cat, last.amount))) : '0') + '"' + (edit ? '' : ' autofocus') + '></label>' +
      '<label class="field"><span>Date of the entry</span><input type="date" name="date" value="' + esc(edit ? edit.date : today()) + '" required></label></div>' +
      '<p class="hint" id="entryErr" role="alert" style="color:var(--bad)">' + '</p>' +
      '<div class="btn-row"><button class="btn" type="submit">' + (edit ? 'Save changes' : 'Add entry') + '</button>' +
      (edit ? '<button type="button" class="btn plain" data-act="openAccount" data-id="' + esc(a.id) + '">Cancel</button><button type="button" class="btn danger" data-act="deleteEntry" data-id="' + esc(edit.id) + '">Delete</button>' : '') + '</div></form>';
    html += '<div class="section"><h2>History<span class="count">' + hist.length + '</span></h2></div>';
    html += hist.length ? '<div class="list">' + hist.map(function (b, i) {
      var prev = hist[i + 1], diff = prev ? b.amount - prev.amount : null;
      return '<button class="rec entry-row' + (edit && edit.id === b.id ? ' on' : '') + '" data-act="editEntry" data-id="' + esc(b.id) + '"><span><strong>' + esc(fmtDate(b.date, { full: true })) + '</strong>' +
        (diff ? '<span class="muted small" style="display:block">' + (diff > 0 ? '▲ ' : '▼ ') + esc(fmtMoney(Math.abs(diff), a.currency)) + ' vs previous</span>' : '<span class="muted small" style="display:block">Tap to edit</span>') +
        '</span><span class="amt money' + (b.amount < 0 ? ' neg' : '') + '">' + esc(fmtMoney(b.amount, a.currency)) + '</span></button>';
    }).join('') + '</div>' : '<div class="empty">Add the first balance above.</div>';
    html += '<div class="actions"><button type="button" class="btn plain block" data-act="editAccountDetails" data-id="' + esc(a.id) + '">Edit name, type or currency</button></div>';
    openSheet(a.name, html);
  }
  actions.editAccount = function (el) { var a = byId(db.accounts, el.dataset.id); if (a) accountSheet(a); };
  actions.openAccount = actions.editAccount;
  actions.editAccountDetails = function (el) { var a = byId(db.accounts, el.dataset.id); if (a) accountForm(a); };
  actions.editEntry = function (el) {
    var b = byId(db.balances, el.dataset.id), a = b && byId(db.accounts, b.account);
    if (a) { accountSheet(a, b.id); var f = $('#sheet form[data-form=accEntry] input[name=amount]'); if (f) { try { f.focus({ preventScroll: true }); } catch (e) { f.focus(); } } }
  };
  actions.deleteEntry = function (el) {
    var b = byId(db.balances, el.dataset.id); if (!b) return;
    var a = byId(db.accounts, b.account), copy = Object.assign({}, b);
    db.balances.splice(db.balances.indexOf(b), 1); save(); render(); if (a) accountSheet(a);
    toast('Entry deleted', 'Undo', function () { db.balances.push(copy); save(); render(); if (a && sheetOpen()) accountSheet(a); });
  };
  submitters.accEntry = function (form) {
    var a = byId(db.accounts, form.dataset.id); if (!a) { closeSheet(); return; }
    var amt = parseAmount(val(form, 'amount')), date = val(form, 'date'), err = $('#entryErr');
    if (amt === null || isNaN(amt)) { err.textContent = 'Enter the amount as a number.'; form.elements.amount.focus(); return; }
    if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) { err.textContent = 'Choose the date of the entry.'; return; }
    var v = signedAmount(a.category, amt), e = form.dataset.entry ? byId(db.balances, form.dataset.entry) : null;
    if (e) {
      db.balances = db.balances.filter(function (b) { return b === e || !(b.account === a.id && b.date === date); });
      e.date = date; e.amount = v;
    } else putBalance(a.id, date, v);
    save(); render(); accountSheet(a);
    toast((e ? 'Updated ' : 'Added ') + fmtMoney(v, a.currency) + ' on ' + fmtDate(date, { full: true }));
  };

  /* After editing details from the account sheet, go back to it. */
  var _submitAccount162 = submitters.account;
  submitters.account = function (form) {
    var id = form.dataset.id;
    _submitAccount162(form);
    var a = id && byId(db.accounts, id);
    if (a && !sheetOpen()) setTimeout(function () { accountSheet(a); }, 260);
  };

  /* ================= v1.6.3: account order you control, balance on create, formatted amounts with currency ================= */
  APP_VERSION = '1.6.3';

  /* ---------- amounts: spaces between thousands while you type, currency sign in the field ---------- */
  var CUR_SYM = { USD: '$', EUR: '€', RUB: '₽', IDR: 'Rp' };
  function curSym(c) { return CUR_SYM[c] || c || ''; }
  function fmtTyping(s) {
    s = String(s == null ? '' : s).replace(/[^\d.,\-]/g, '');
    var neg = s.charAt(0) === '-'; s = s.replace(/-/g, '');
    if (!s) return neg ? '-' : '';
    var i = s.search(/[.,]/), intp = i >= 0 ? s.slice(0, i) : s, dec = i >= 0 ? s.slice(i + 1).replace(/[.,]/g, '').slice(0, 2) : null;
    intp = intp.replace(/^0+(?=\d)/, '');
    if (intp === '' && dec !== null) intp = '0';
    return (neg ? '-' : '') + intp.replace(/\B(?=(\d{3})+(?!\d))/g, ' ') + (dec !== null ? '.' + dec : '');
  }
  parseAmount = function (raw) {
    raw = String(raw == null ? '' : raw).replace(/[^\d.,\-]/g, '');
    if (raw === '' || raw === '-') return raw === '-' ? NaN : null;
    var neg = raw.charAt(0) === '-'; raw = raw.replace(/-/g, '');
    var i = raw.search(/[.,]/);
    if (i >= 0) raw = raw.slice(0, i) + '.' + raw.slice(i + 1).replace(/[.,]/g, '');
    var n = parseFloat(raw); if (isNaN(n)) return NaN;
    n = Math.round(n * 100) / 100;
    return neg ? -n : n;
  };
  function moneyInput(name, value, cur, attrs) {
    return '<span class="money-in"><span class="cur-sym" data-cur-sym>' + esc(curSym(cur)) + '</span><input name="' + name + '" type="text" inputmode="decimal" autocomplete="off" data-money="1" value="' + esc(value === '' || value == null ? '' : fmtTyping(String(value))) + '"' + (attrs || '') + '></span>';
  }
  function upgradeMoney(inp, cur) {
    if (!inp || inp.dataset.money) return;
    inp.dataset.money = '1'; inp.type = 'text'; inp.setAttribute('inputmode', 'decimal'); inp.setAttribute('autocomplete', 'off');
    inp.classList.remove('input');
    var wrap = document.createElement('span'); wrap.className = 'money-in';
    inp.parentNode.insertBefore(wrap, inp);
    var sym = document.createElement('span'); sym.className = 'cur-sym'; sym.setAttribute('data-cur-sym', ''); sym.textContent = curSym(cur);
    wrap.appendChild(sym); wrap.appendChild(inp);
    if (inp.value) inp.value = fmtTyping(inp.value);
    if (inp.placeholder && /\d/.test(inp.placeholder)) inp.placeholder = fmtTyping(inp.placeholder);
  }
  document.addEventListener('input', function (e) {
    var t = e.target; if (!t.dataset || !t.dataset.money) return;
    var pos = t.selectionStart == null ? t.value.length : t.selectionStart;
    var before = t.value.slice(0, pos).replace(/[^\d.,\-]/g, '').length, v = fmtTyping(t.value);
    if (v === t.value) return;
    t.value = v;
    var n = 0, k = 0; while (k < v.length && n < before) { if (/[\d.\-]/.test(v.charAt(k))) n++; k++; }
    try { t.setSelectionRange(k, k); } catch (x) { /* ignore */ }
  });
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.getAttribute || !t.getAttribute('data-cur-for') || !t.form) return;
    var inp = t.form.elements[t.getAttribute('data-cur-for')], sym = inp && inp.parentNode.querySelector('[data-cur-sym]');
    if (sym) sym.textContent = curSym(t.value);
  });

  /* ---------- one order for accounts everywhere: summary groups, table, monthly entry ---------- */
  function sortAccounts() {
    db.accounts.forEach(function (a, i) { if (typeof a.order !== 'number') a.order = i + 1; });
    db.accounts.sort(function (x, y) { return x.order - y.order; });
  }
  actions.moveAcc = function (el) {
    sortAccounts(); db.accounts.forEach(function (x, k) { x.order = k + 1; });
    var a = byId(db.accounts, el.dataset.id); if (!a) return;
    var same = db.accounts.filter(function (x) { return x.category === a.category; }), i = same.indexOf(a), b = same[i + (+el.dataset.d)];
    if (!b) return;
    var t = a.order; a.order = b.order; b.order = t;
    sortAccounts(); save();
    var inSheet = !!(el.closest && el.closest('#sheet'));
    render();
    if (inSheet) accountSheet(a);
    else { var again = $('#screen [data-act=moveAcc][data-id="' + a.id + '"][data-d="' + el.dataset.d + '"]'); if (again && !again.disabled) try { again.focus({ preventScroll: true }); } catch (x) { /* ignore */ } }
  };
  actions.accReorder = function () { ui.accReorder = !ui.accReorder; render(); };
  var ARROW_UP = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 14l6-6 6 6"/></svg>';
  var ARROW_DOWN = '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 10l6 6 6-6"/></svg>';

  balanceView = function () {
    sortAccounts();
    var cur = balCurrency(), ro = !!ui.accReorder;
    var html = '<div class="seg" role="group" aria-label="Show amounts in">' + MONEY_CURS.map(function (c) { return '<button data-act="balCur" data-v="' + c + '" aria-pressed="' + (c === cur) + '">' + c + '</button>'; }).join('') + '</div>';
    if (db.accounts.length && !recordedThisMonth()) html += '<div class="notice bal-due"><span>' + esc(monthName(today())) + ' balances aren’t recorded yet.</span><button class="tiny-btn" data-act="recordBalances">Record now</button></div>';
    html += '<div class="btn-row" style="margin-bottom:14px"><button class="btn" data-act="recordBalances">Record balances</button><button class="btn plain" data-act="newAccount">+ Account</button></div>';
    if (!db.accounts.length) return html + '<div class="empty">Add your accounts (cash, banks, crypto, credit cards, debts, assets) with their current balance, then update them once a month.</div>';
    var s = balanceTotals('', cur);
    var row = function (k, l, v, cls) { return '<div class="sum-row' + (cls ? ' ' + cls : '') + '"><span>' + l + '</span><span class="money" data-sum="' + k + '">' + esc(fmtMoney(Math.round(v), cur)) + '</span></div>'; };
    html += balSummaryHtml(s, cur, row);
    html += netChart(cur);
    var lb = latestBalances('');
    html += section('Accounts', db.accounts.length, '<button class="link-btn" data-act="accReorder" aria-pressed="' + ro + '">' + (ro ? 'Done' : 'Reorder') + '</button>');
    html += '<p class="muted small" style="margin:-2px 0 8px">' + (ro ? 'Drag ⋮⋮ or use the arrows to move an account within its group. Every list in Money follows this order.' : 'Tap an account to add or edit its balances.') + '</p>';
    if (ro) {
      ACC_CATS.forEach(function (c) {
        var accs = db.accounts.filter(function (a) { return a.category === c[0]; }); if (!accs.length) return;
        html += '<div class="bal-grp">' + esc(c[1]) + '</div><div class="list" data-sort-list="acc-' + c[0] + '" data-sort-group="accounts">' + accs.map(function (a, i) {
          var b = lb[a.id];
          return '<div class="acc-ro" data-sort-item="' + esc(a.id) + '"><button class="grip" data-drag aria-label="Drag ' + esc(a.name) + '">' + ICON.grip + '</button><span class="ar-name">' + esc(a.name) + '</span><span class="ar-amt money">' + (b ? esc(fmtMoney(b.amount, a.currency)) : '—') + '</span>' +
            '<button class="mv-btn" data-act="moveAcc" data-id="' + esc(a.id) + '" data-d="-1" aria-label="Move ' + esc(a.name) + ' up"' + (i === 0 ? ' disabled' : '') + '>' + ARROW_UP + '</button><button class="mv-btn" data-act="moveAcc" data-id="' + esc(a.id) + '" data-d="1" aria-label="Move ' + esc(a.name) + ' down"' + (i === accs.length - 1 ? ' disabled' : '') + '>' + ARROW_DOWN + '</button></div>';
        }).join('') + '</div>';
      });
    } else {
    html += '<div class="table-wrap"><table class="bal' + (ro ? ' reorder' : '') + '"><thead><tr>' + (ro ? '' : '<th>Record date</th>') + '<th>Account</th><th class="num">Amount, ' + esc(cur) + '</th>' + (ro ? '<th><span class="sr-only">Move</span></th>' : '') + '</tr></thead><tbody>';
    ACC_CATS.forEach(function (c) {
      var accs = db.accounts.filter(function (a) { return a.category === c[0]; }); if (!accs.length) return;
      html += '<tr class="grp"><td colspan="3">' + esc(c[1]) + '</td></tr>';
      accs.forEach(function (a, i) {
        var b = lb[a.id];
        html += '<tr class="acc-row"' + (ro ? '' : ' data-act="editAccount" data-id="' + esc(a.id) + '"') + '>' + (ro ? '' : '<td>' + (b ? esc(fmtDate(b.date, { full: true })) : '—') + '</td>') +
          '<td><button class="cell-btn" data-act="editAccount" data-id="' + esc(a.id) + '">' + esc(a.name) + '</button></td>' +
          '<td class="num money' + (b && b.amount < 0 ? ' neg' : '') + '">' + (b ? esc(fmtMoney(Math.round(convert(b.amount, a.currency, cur)), cur)) + (a.currency !== cur ? '<span class="orig">' + esc(fmtMoney(b.amount, a.currency)) + '</span>' : '') : '—') + '</td>' +
          (ro ? '<td class="mv"><button class="mv-btn" data-act="moveAcc" data-id="' + esc(a.id) + '" data-d="-1" aria-label="Move ' + esc(a.name) + ' up"' + (i === 0 ? ' disabled' : '') + '>' + ARROW_UP + '</button><button class="mv-btn" data-act="moveAcc" data-id="' + esc(a.id) + '" data-d="1" aria-label="Move ' + esc(a.name) + ' down"' + (i === accs.length - 1 ? ' disabled' : '') + '>' + ARROW_DOWN + '</button></td>' : '') +
          '</tr>';
      });
    });
    html += '</tbody></table></div>';
    }
    var dates = balanceDates().reverse();
    html += section('History', dates.length) + '<div class="list">' + dates.map(function (d) {
      return '<button class="rec" data-act="recordBalances" data-date="' + d + '"><span><strong>' + esc(fmtDate(d, { full: true })) + '</strong><span class="muted small" style="display:block">Tap to edit balances</span></span><span class="amt money">' + esc(fmtMoney(Math.round(balanceTotals(d, cur).net), cur)) + '</span></button>';
    }).join('') + '</div>';
    var m = readCache('focus.market');
    html += '<p class="muted small" style="margin-top:12px">Converted at ' + (db.settings.autoRates && m ? 'live rates (' + ago(m.t) + ')' : 'your rates in Settings') + ': 1 USD = ' + getRates().RUB.toFixed(2) + ' RUB = ' + Math.round(getRates().IDR) + ' IDR.</p>';
    return html;
  };

  /* ---------- new account: balance comes right after the name and is required ---------- */
  function newAmountLabel(cat) { return cat === 'mydebt' || cat === 'card' ? 'How much I owe now' : cat === 'theirdebt' ? 'How much is owed to me now' : 'Current balance'; }
  accountForm = function (a) {
    var lb = a ? latestBalances('')[a.id] : null, cat = a ? a.category : 'bank', cur = a ? a.currency : 'USD';
    openSheet(a ? 'Edit account' : 'New account', '<form data-form="account" data-id="' + esc(a ? a.id : '') + '" novalidate>' +
      '<label class="field"><span>Account name</span><input name="name" value="' + esc(a ? a.name : '') + '" required' + (a ? '' : ' autofocus') + ' placeholder="e.g. BCA Bali, Tinkoff RUB, Visa card" enterkeyhint="next"></label>' +
      '<label class="field"><span id="accAmtL"' + (a ? '' : ' data-new="1"') + '>' + (a ? amountLabel(cat) + ' · new entry, optional' : newAmountLabel(cat)) + '</span>' +
      moneyInput('amount', '', cur, a ? ' placeholder="' + (lb ? esc(fmtTyping(String(shownAmount(cat, lb.amount)))) : '0') + '"' : ' placeholder="0" required') + '</label>' +
      '<p class="hint" id="accErr" role="alert" style="color:var(--bad)"></p>' +
      '<div class="fields2"><label class="field"><span>Type</span><select name="category" data-acc-cat>' + options(ACC_CATS, cat) + '</select></label>' +
      '<label class="field"><span>Currency</span><select name="currency" data-cur-for="amount">' + options(CURRENCIES, cur) + '</select></label></div>' +
      '<label class="field"><span>Date of the entry</span><input type="date" name="date" value="' + today() + '" required></label>' +
      '<p class="hint">' + (a ? (lb ? 'Last entry: ' + esc(fmtMoney(lb.amount, a.currency)) + ' on ' + esc(fmtDate(lb.date, { full: true })) + '.' : 'No entries yet.') : 'Credit cards and debts: type the amount without a minus, Focus counts it as money you owe.') + '</p>' +
      '<div class="actions"><button class="btn block" type="submit">Save account</button>' + (a ? '<button type="button" class="btn danger block" data-act="deleteAccount" data-id="' + esc(a.id) + '">Delete account and its history</button>' : '') + '</div></form>');
  };
  document.addEventListener('change', function (e) {
    var t = e.target; if (!t.hasAttribute || !t.hasAttribute('data-acc-cat')) return;
    var l = $('#accAmtL'); if (l && l.dataset.new) l.textContent = newAmountLabel(t.value);
  });
  var _submitAccount163 = submitters.account;
  submitters.account = function (form) {
    if (!form.dataset.id && val(form, 'name') && parseAmount(val(form, 'amount')) === null) {
      $('#accErr').textContent = 'Enter the current balance (0 if the account is empty).'; form.elements.amount.focus(); return;
    }
    _submitAccount163(form);
    sortAccounts(); save();
  };

  /* ---------- monthly entry and the account screen use the same order and formatted amounts ---------- */
  var _recordBalances163 = actions.recordBalances;
  actions.recordBalances = function (el) {
    sortAccounts();
    _recordBalances163(el);
    db.accounts.forEach(function (a) { upgradeMoney($('#sheet input[name="acc_' + a.id + '"]'), a.currency); });
    upgradeMoney($('#sheet input[name=new_amount]'), 'USD');
    var nc = $('#sheet select[name=new_cur]'); if (nc) nc.setAttribute('data-cur-for', 'new_amount');
  };
  var _submitBalances163 = submitters.balances;
  submitters.balances = function (form) {
    if (val(form, 'new_name') && parseAmount(val(form, 'new_amount')) === null) {
      $('#balErr').textContent = 'Enter the balance of the new account (0 if it’s empty).'; form.elements.new_amount.focus(); return;
    }
    _submitBalances163(form);
    sortAccounts(); save();
  };
  var _accountSheet163 = accountSheet;
  accountSheet = function (a, entryId) {
    sortAccounts();
    _accountSheet163(a, entryId);
    upgradeMoney($('#sheet form[data-form=accEntry] input[name=amount]'), a.currency);
    var same = db.accounts.filter(function (x) { return x.category === a.category; }), i = same.indexOf(a), det = $('#sheet [data-act=editAccountDetails]');
    if (same.length > 1 && det) det.parentNode.insertAdjacentHTML('beforebegin',
      '<div class="btn-row acc-move"><button type="button" class="btn plain" data-act="moveAcc" data-id="' + esc(a.id) + '" data-d="-1"' + (i === 0 ? ' disabled' : '') + '>' + ARROW_UP + 'Move up</button>' +
      '<button type="button" class="btn plain" data-act="moveAcc" data-id="' + esc(a.id) + '" data-d="1"' + (i === same.length - 1 ? ' disabled' : '') + '>' + ARROW_DOWN + 'Move down</button></div>');
  };

  /* ================= v1.6.4: saldo = liquid money + debts to me − my debts and credit cards; Stocks ================= */
  APP_VERSION = '1.6.4';
  ACC_CATS = [['cash', 'Cash'], ['bank', 'Banks'], ['crypto', 'Crypto'], ['stocks', 'Stocks'], ['theirdebt', 'Debts to me'], ['mydebt', 'My debts'], ['card', 'Credit cards'], ['asset', 'Assets']];
  /* Whatever sign was typed (older versions needed a minus), debts and cards always reduce the saldo. */
  function signedFor(cat, v) { v = Number(v) || 0; return owes(cat) ? -Math.abs(v) : cat === 'theirdebt' ? Math.abs(v) : v; }
  balanceTotals = function (onDate, cur) {
    var lb = latestBalances(onDate), s = { cash: 0, bank: 0, crypto: 0, stocks: 0, theirdebt: 0, mydebt: 0, card: 0, asset: 0 };
    db.accounts.forEach(function (a) { var b = lb[a.id]; if (b && a.category in s) s[a.category] += convert(signedFor(a.category, b.amount), a.currency, cur); });
    s.liquid = s.cash + s.bank + s.crypto + s.stocks;
    s.debts = s.mydebt + s.card;
    s.saldo = s.liquid + s.theirdebt + s.debts;
    s.net = s.saldo + s.asset;
    return s;
  };
  var _normalize164 = normalize;
  normalize = function (d) {
    d = _normalize164(d);
    var cat = {};
    (d.accounts || []).forEach(function (a) { cat[a.id] = a.category; });
    (d.balances || []).forEach(function (b) {
      var c = cat[b.account];
      if (c === 'mydebt' || c === 'card') { if (b.amount > 0) b.amount = -b.amount; }
      else if (c === 'theirdebt' && b.amount < 0) b.amount = -b.amount;
    });
    return d;
  };
  function balSummaryHtml(s, cur, row) {
    var sub = function (k, l) { return '<div class="sum-row sub"><span>' + l + '</span><span class="money" data-sum="' + k + '">' + esc(fmtMoney(Math.round(s[k]), cur)) + '</span></div>'; };
    return '<div class="card pad" id="balSummary">' +
      row('liquid', 'Cash + banks + crypto + stocks', s.liquid, 'main') + sub('cash', 'Cash') + sub('bank', 'Banks') + sub('crypto', 'Crypto') + sub('stocks', 'Stocks') +
      row('theirdebt', '+ Debts to me', s.theirdebt, 'main') +
      row('debts', '− My debts and credit cards', s.debts, 'main') + sub('mydebt', 'My debts') + sub('card', 'Credit cards') +
      row('saldo', 'Total saldo', s.saldo, 'total') +
      row('asset', '+ Assets value', s.asset, 'main') +
      row('net', 'Net worth', s.net, 'total big') + '</div>';
  }

