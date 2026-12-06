  /* ================= v1.8.1: All tasks, tap anywhere on Safe, Face ID that finishes setting up on iPhone, full-height Safe form ================= */
  APP_VERSION = '1.8.1';

  /* ---------- All tasks ---------- */
  ROUTES.alltasks = { title: 'All tasks', icon: 'task' };
  DRAWER_GROUPS[0][1].unshift('alltasks');
  sel.allOpen = function () { return db.tasks.filter(isOpen); };
  screens.alltasks = function () {
    var all = sel.allOpen(), html = head('All tasks', all.length + ' open · ' + sel.doneToday().length + ' done today');
    html += addTaskBtn({});
    [['inbox', 'Inbox'], ['anytime', 'Anytime'], ['someday', 'Someday']].forEach(function (l) {
      var xs = all.filter(function (t) { return (t.list || 'inbox') === l[0]; }).sort(byOrder);
      if (xs.length) html += section(l[1], xs.length) + taskList(xs, 'all-' + l[0], '', { showDate: true });
    });
    if (!all.length) html += '<div class="empty">No open tasks. Nice.</div>';
    return html;
  };
  var _renderDrawer181 = renderDrawer;
  renderDrawer = function () {
    _renderDrawer181();
    var a = $('#drawerNav .nav-link[data-go=alltasks]'), n = sel.allOpen().length;
    if (a && n && !a.querySelector('.badge')) a.insertAdjacentHTML('beforeend', '<span class="badge">' + n + '</span>');
  };
  var _home181 = screens.home;
  screens.home = function () {
    var h = _home181(), n = sel.allOpen().length;
    var i = h.indexOf('<div class="tiles eight"'); if (i < 0) return h;
    var end = h.indexOf('</button>', h.indexOf('data-go="paused"', i)) + 9;
    end = h.indexOf('</div>', end);
    if (end < 0) return h;
    return h.slice(0, end + 6) + '<button class="all-tasks-link" data-go="alltasks"><span>All open tasks</span><b>' + n + '</b>' + ICON.chev + '</button>' + h.slice(end + 6);
  };

  /* ---------- Safe: tap anywhere on a block ---------- */
  document.addEventListener('click', function (e) {
    var card = e.target.closest && e.target.closest('.safe-c[data-safe]');
    if (!card || e.target.closest('a, button, input, label')) return;
    var r = byId(Vault.records, card.dataset.safe); if (r) safeForm(r);
  });
  var _home181b = screens.home;
  screens.home = function () {
    return _home181b().replace('<div class="card pad safe-quick"', '<div class="card pad safe-quick tap" data-go="safe" role="link" tabindex="0" aria-label="Open Safe"');
  };
  document.addEventListener('keydown', function (e) {
    if ((e.key === 'Enter' || e.key === ' ') && e.target.classList && e.target.classList.contains('safe-quick')) { e.preventDefault(); go('safe'); }
  });

  /* ---------- Face ID for the Safe: iPhone needs a second tap to read the key, so ask for it ---------- */
  Vault.sealPrf = function (id, salt, bytes) {
    var self = this;
    return aesKey(bytes).then(function (k) { return seal(k, self.raw); }).then(function (box) { self.meta.prf = { credId: b64e(id), salt: b64e(salt), box: box }; return self.persist(); });
  };
  Vault.enableFaceId = function () {
    var self = this, salt = rnd(32);
    return navigator.credentials.create({ publicKey: {
      rp: { name: 'Focus' }, user: { id: rnd(16), name: 'focus-safe', displayName: 'Focus Safe' }, challenge: rnd(32),
      pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
      authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'required' },
      timeout: 60000, extensions: { prf: { eval: { first: salt } } } } }).then(function (cred) {
      var ext = cred.getClientExtensionResults() || {};
      if (!ext.prf || ext.prf.enabled === false) throw new Error('unsupported');
      var id = new Uint8Array(cred.rawId), first = ext.prf.results && ext.prf.results.first;
      if (first) return self.sealPrf(id, salt, new Uint8Array(first));
      ui.facePending = { id: id, salt: salt };
      return self.prfGet(id, salt).then(function (bytes) { ui.facePending = null; return self.sealPrf(id, salt, bytes); }, function () { throw new Error('confirm'); });
    });
  };
  faceIdError = function (e) {
    if (e && e.message === 'confirm') { render(); toast('One more step: confirm with Face ID', 'Confirm', actions.faceIdConfirm); return; }
    var n = e && e.name, m = (e && e.message) || '';
    toast(m === 'unsupported' ? 'This iPhone can’t use Face ID for the Safe (needs iOS 18 or later and iCloud Keychain turned on). Use your PIN.'
      : n === 'NotAllowedError' ? 'Face ID was cancelled or timed out. Try again.'
      : n === 'InvalidStateError' ? 'Face ID is already set up for this Safe on this device.'
      : n === 'SecurityError' ? 'Face ID needs the app opened from its https address.'
      : 'Face ID failed: ' + (n ? n + ' — ' : '') + (m || 'unknown error'));
  };
  actions.faceIdOn = function () {
    if (!Vault.unlocked()) { go('safe'); toast('Unlock Safe first'); return; }
    Vault.enableFaceId().then(function () { render(); toast('Face ID unlock is on'); }).catch(faceIdError);
  };
  actions.faceIdConfirm = function () {
    var p = ui.facePending; if (!p || !Vault.unlocked()) return;
    Vault.prfGet(p.id, p.salt).then(function (bytes) { return Vault.sealPrf(p.id, p.salt, bytes); })
      .then(function () { ui.facePending = null; render(); toast('Face ID unlock is on'); }).catch(function (e) { faceIdError(e && e.message === 'unsupported' ? e : e); });
  };
  actions.safeFaceId = function () { Vault.unlockFaceId().then(function () { render(); afterUnlock(); }).catch(faceIdError); };
  var _safe181 = screens.safe;
  screens.safe = function () {
    var html = _safe181();
    if (Vault.exists() && !Vault.unlocked() && Vault.blob().prf) {
      var btn = '<button type="button" class="btn ghost block" style="margin-top:10px" data-act="safeFaceId">Unlock with Face ID</button>';
      html = html.replace(btn, '').replace('<p class="muted small">You’ll only be asked once per app launch.</p>', '<p class="muted small">You’ll only be asked once per app launch.</p><button type="button" class="btn block face-first" data-act="safeFaceId">' + ICON.lock + 'Unlock with Face ID</button><p class="muted small" style="text-align:center;margin:8px 0 2px">or enter your PIN</p>').replace(/(<input[^>]*name="pin"[^>]*?) autofocus/, '$1');
    }
    if (Vault.unlocked() && ui.facePending) html = html.replace('<div class="btn-row" style="margin-bottom:12px">', '<div class="card pad row between" style="margin-bottom:12px"><span class="small">Finish turning on Face ID</span><button class="tiny-btn" data-act="faceIdConfirm">Confirm</button></div><div class="btn-row" style="margin-bottom:12px">');
    return html;
  };

  /* ---------- Safe record form opens at full height so every field is visible ---------- */
  var _openSheet181 = openSheet;
  openSheet = function (title, body) { sheetEl.classList.remove('tall'); _openSheet181(title, body); };
  var _safeForm181 = safeForm;
  safeForm = function (r, draft) { _safeForm181(r, draft); sheetEl.classList.add('tall'); };

