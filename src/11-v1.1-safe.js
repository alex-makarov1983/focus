  /* ================= Safe Storage v2: 4-digit PIN or Face ID ================= */
  var VAULT2 = 'focus.vault.v2';
  var enc8 = new TextEncoder(), dec8 = new TextDecoder();
  function b64e(u8) { var s = ''; for (var i = 0; i < u8.length; i++) s += String.fromCharCode(u8[i]); return btoa(s); }
  function b64d(str) { var s = atob(str); var u = new Uint8Array(s.length); for (var i = 0; i < s.length; i++) u[i] = s.charCodeAt(i); return u; }
  function rnd(n) { return crypto.getRandomValues(new Uint8Array(n)); }
  function aesKey(raw) { return crypto.subtle.importKey('raw', raw, 'AES-GCM', false, ['encrypt', 'decrypt']); }
  function pinKey(pin, salt, iter) {
    return crypto.subtle.importKey('raw', enc8.encode(pin), 'PBKDF2', false, ['deriveKey']).then(function (base) {
      return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: salt, iterations: iter, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
    });
  }
  function seal(key, bytes) { var iv = rnd(12); return crypto.subtle.encrypt({ name: 'AES-GCM', iv: iv }, key, bytes).then(function (ct) { return { iv: b64e(iv), ct: b64e(new Uint8Array(ct)) }; }); }
  function unseal(key, box) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(box.iv) }, key, b64d(box.ct)).then(function (b) { return new Uint8Array(b); }); }
  var Vault = {
    raw: null, key: null, records: null, meta: null, legacy: null, lastActivity: 0,
    supported: function () { return !!(window.crypto && crypto.subtle && window.isSecureContext !== false); },
    blob: function () { try { return JSON.parse(localStorage.getItem(VAULT2) || 'null'); } catch (e) { return null; } },
    exists: function () { return !!this.blob(); },
    hasLegacy: function () { try { return !this.exists() && !!localStorage.getItem(VAULT_KEY); } catch (e) { return false; } },
    unlocked: function () { return !!this.key; },
    touch: function () { this.lastActivity = Date.now(); },
    create: function (pin, records) {
      var self = this, raw = rnd(32), salt = rnd(16), iter = 600000;
      return pinKey(pin, salt, iter).then(function (pk) { return seal(pk, raw); }).then(function (wrapPin) {
        self.meta = { v: 2, salt: b64e(salt), iter: iter, wrapPin: wrapPin, prf: null, fails: 0, lockUntil: 0 };
        self.raw = raw; return aesKey(raw);
      }).then(function (k) { self.key = k; self.records = records || []; self.touch(); return self.persist(); });
    },
    finish: function (raw, b) {
      var self = this;
      return aesKey(raw).then(function (k) {
        return unseal(k, b.data).then(function (bytes) {
          b.fails = 0; b.lockUntil = 0; self.meta = b; self.raw = raw; self.key = k;
          self.records = JSON.parse(dec8.decode(bytes)); self.touch();
          localStorage.setItem(VAULT2, JSON.stringify(b));
        });
      });
    },
    unlockPin: function (pin) {
      var self = this, b = this.blob();
      if (b.lockUntil && Date.now() < b.lockUntil) return Promise.reject(new Error('wait'));
      return pinKey(pin, b64d(b.salt), b.iter).then(function (pk) { return unseal(pk, b.wrapPin); }).then(function (raw) { return self.finish(raw, b); }, function () {
        b.fails = (b.fails || 0) + 1; b.lockUntil = b.fails >= 5 ? Date.now() + 30000 * Math.pow(2, Math.min(b.fails - 5, 6)) : 0;
        localStorage.setItem(VAULT2, JSON.stringify(b)); throw new Error('wrong');
      });
    },
    persist: function () {
      var self = this;
      return seal(this.key, enc8.encode(JSON.stringify(this.records))).then(function (box) { self.meta.data = box; localStorage.setItem(VAULT2, JSON.stringify(self.meta)); });
    },
    changePin: function (pin) {
      var self = this, salt = rnd(16);
      return pinKey(pin, salt, this.meta.iter).then(function (pk) { return seal(pk, self.raw); }).then(function (w) { self.meta.salt = b64e(salt); self.meta.wrapPin = w; return self.persist(); });
    },
    lock: function () { this.raw = null; this.key = null; this.records = null; ui.revealed = {}; },
    wipe: function () { this.lock(); this.meta = null; this.legacy = null; try { localStorage.removeItem(VAULT2); localStorage.removeItem(VAULT_KEY); } catch (e) { /* ignore */ } },
    faceIdCapable: function () { return !!(window.PublicKeyCredential && navigator.credentials && navigator.credentials.create); },
    faceIdOn: function () { var b = this.meta || this.blob(); return !!(b && b.prf); },
    prfGet: function (credId, salt) {
      return navigator.credentials.get({ publicKey: { challenge: rnd(32), allowCredentials: [{ type: 'public-key', id: credId }], userVerification: 'required', timeout: 60000, extensions: { prf: { eval: { first: salt } } } } })
        .then(function (a) { var r = a.getClientExtensionResults() || {}; if (!r.prf || !r.prf.results || !r.prf.results.first) throw new Error('unsupported'); return new Uint8Array(r.prf.results.first); });
    },
    enableFaceId: function () {
      var self = this, salt = rnd(32);
      return navigator.credentials.create({ publicKey: {
        rp: { name: 'Focus' }, user: { id: rnd(16), name: 'focus-safe', displayName: 'Focus Safe' }, challenge: rnd(32),
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'preferred' },
        timeout: 60000, extensions: { prf: { eval: { first: salt } } } } }).then(function (cred) {
        var ext = cred.getClientExtensionResults() || {};
        if (!ext.prf || ext.prf.enabled === false) throw new Error('unsupported');
        var id = new Uint8Array(cred.rawId);
        var first = ext.prf.results && ext.prf.results.first;
        return (first ? Promise.resolve(new Uint8Array(first)) : self.prfGet(id, salt)).then(aesKey).then(function (k) { return seal(k, self.raw); })
          .then(function (box) { self.meta.prf = { credId: b64e(id), salt: b64e(salt), box: box }; return self.persist(); });
      });
    },
    unlockFaceId: function () {
      var self = this, b = this.blob(), p = b.prf;
      return this.prfGet(b64d(p.credId), b64d(p.salt)).then(aesKey).then(function (k) { return unseal(k, p.box); }).then(function (raw) { return self.finish(raw, b); });
    },
    disableFaceId: function () { this.meta.prf = null; return this.persist(); },
    unlockLegacy: function (pw) {
      var self = this, blob = JSON.parse(localStorage.getItem(VAULT_KEY));
      return crypto.subtle.importKey('raw', enc8.encode(pw), 'PBKDF2', false, ['deriveKey']).then(function (base) {
        return crypto.subtle.deriveKey({ name: 'PBKDF2', salt: b64d(blob.salt), iterations: blob.iterations, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
      }).then(function (k) { return crypto.subtle.decrypt({ name: 'AES-GCM', iv: b64d(blob.iv) }, k, b64d(blob.ct)); })
        .then(function (p) { self.legacy = JSON.parse(dec8.decode(p)).map(function (r) { r.tags = r.tags || []; if (SAFE_TYPES.indexOf(r.type) < 0) r.type = r.type === 'Card' ? 'Bank card' : r.type === 'Note' ? 'Safenote' : 'Login'; return r; }); });
    }
  };
  setInterval(function () {
    var m = db && db.settings && db.settings.safeAutoLock;
    if (m && Vault.unlocked() && Date.now() - Vault.lastActivity > m * 60000) { Vault.lock(); if (ui.route.name === 'safe') render(); toast('Safe locked'); }
  }, 15000);
  function pinInput(name, label, extra) {
    return '<label class="field"><span>' + label + '</span><input class="pin-in" type="password" name="' + name + '" inputmode="numeric" pattern="[0-9]*" maxlength="4" autocomplete="off" required' + (extra || '') + '></label>';
  }
  screens.safe = function () {
    var html = head('Safe Storage', 'Logins, addresses, documents, cards and private notes.');
    if (!Vault.supported()) return html + '<div class="empty">Safe Storage needs a secure (https) connection.</div>';
    if (Vault.hasLegacy() && !Vault.legacy) {
      return html + '<form class="card pad" data-form="safeLegacy" autocomplete="off" novalidate><h2 class="form-title">Upgrade your Safe</h2><p class="muted small">Enter your old Safe password once. Next you’ll set a 4-digit PIN.</p><label class="field"><span>Old Safe password</span><input type="password" name="pw" required></label><p class="hint" id="safeErr" role="alert"></p><button class="btn block" type="submit">Continue</button></form>';
    }
    if (!Vault.exists()) {
      return html + '<div class="notice">Encrypted on this device. A 4-digit PIN is quick but easy to guess for someone holding your unlocked phone and its data; Face ID is stronger. This build hasn’t had a security audit, so keep real card numbers in a dedicated password manager for now.</div>' +
        '<form class="card pad" style="margin-top:12px" data-form="safeSetup" autocomplete="off" novalidate><h2 class="form-title">' + (Vault.legacy ? 'Set a PIN to finish the upgrade' : 'Create a 4-digit PIN') + '</h2>' +
        pinInput('pin', 'PIN', ' autofocus') + pinInput('pin2', 'Repeat PIN') + '<p class="hint" id="safeErr" role="alert"></p><button class="btn block" type="submit">Create Safe</button></form>';
    }
    if (!Vault.unlocked()) {
      var b = Vault.blob(), wait = b.lockUntil && Date.now() < b.lockUntil;
      return html + '<form class="card pad" data-form="safeUnlock" autocomplete="off" novalidate><h2 class="form-title">Safe is locked</h2><p class="muted small">You’ll only be asked once per app launch.</p>' +
        pinInput('pin', 'PIN', ' autofocus') + '<p class="hint" id="safeErr" role="alert">' + (wait ? 'Too many attempts. Try again in ' + Math.ceil((b.lockUntil - Date.now()) / 1000) + ' s.' : '') + '</p><button class="btn block" type="submit">Unlock</button>' +
        (b.prf ? '<button type="button" class="btn ghost block" style="margin-top:10px" data-act="safeFaceId">Unlock with Face ID</button>' : '') + '</form>' +
        '<button class="link-btn" style="margin-top:12px" data-act="safeReset">Forgot PIN? Erase Safe Storage</button>';
    }
    var q = ui.safeQuery.trim().toLowerCase(), view = ui.safeView, tag = ui.safeTag;
    var tags = []; Vault.records.forEach(function (r) { (r.tags || []).forEach(function (t) { if (tags.indexOf(t) < 0) tags.push(t); }); }); tags.sort();
    var recs = Vault.records.filter(function (r) {
      return (!q || [r.title, r.type, r.link, r.login, r.note, (r.tags || []).join(' ')].join(' ').toLowerCase().indexOf(q) >= 0) && (!tag || (r.tags || []).indexOf(tag) >= 0);
    }).sort(function (a, b) { return a.title.localeCompare(b.title); });
    html += '<div class="btn-row" style="margin-bottom:12px"><button class="btn" data-act="newSafe">+ Add record</button><button class="btn plain" data-act="safeLock">' + ICON.lock + 'Lock</button></div>';
    if (Vault.faceIdCapable() && !Vault.faceIdOn()) html += '<div class="card pad row between" style="margin-bottom:12px"><span class="small">Unlock with Face ID next time?</span><button class="tiny-btn" data-act="faceIdOn">Turn on</button></div>';
    html += '<div class="seg" role="group" aria-label="Group records"><button data-act="safeView" data-v="all" aria-pressed="' + (view === 'all') + '">All</button><button data-act="safeView" data-v="type" aria-pressed="' + (view === 'type') + '">By type</button><button data-act="safeView" data-v="tag" aria-pressed="' + (view === 'tag') + '">By tag</button></div>';
    html += '<input class="input search" type="search" placeholder="Search Safe" data-input="safeQuery" value="' + esc(ui.safeQuery) + '" aria-label="Search Safe Storage">';
    if (tags.length) html += '<div class="chips">' + [''].concat(tags).map(function (t) { return '<button class="chip-btn" data-act="safeTag" data-v="' + esc(t) + '" aria-pressed="' + (tag === t) + '">' + esc(t ? '#' + t : 'All tags') + '</button>'; }).join('') + '</div>';
    if (!recs.length) return html + '<div class="empty">' + (q || tag ? 'No records match.' : 'No records yet. Add a login, address, document, card or note.') + '</div>';
    if (view === 'all') return html + recs.map(safeCard).join('');
    var groups = {};
    recs.forEach(function (r) {
      var keys = view === 'type' ? [r.type] : ((r.tags && r.tags.length) ? r.tags : ['Untagged']);
      keys.forEach(function (k) { (groups[k] = groups[k] || []).push(r); });
    });
    var order = view === 'type' ? SAFE_TYPES.filter(function (t) { return groups[t]; }) : Object.keys(groups).sort();
    order.forEach(function (k) { html += section(view === 'tag' && k !== 'Untagged' ? '#' + k : k, groups[k].length) + groups[k].map(safeCard).join(''); });
    return html;
  };
  function safeCard(r) {
    var shown = !!ui.revealed[r.id], rows = '';
    if (r.link) rows += '<div class="secret-row"><span class="label">Link</span><span class="val"><a href="' + esc(normUrl(r.link)) + '" target="_blank" rel="noopener noreferrer">' + esc(r.link) + '</a></span></div>';
    if (r.login) rows += '<div class="secret-row"><span class="label">Login</span><span class="val">' + esc(r.login) + '</span><button class="tiny-btn" data-act="safeCopy" data-id="' + esc(r.id) + '" data-f="login">Copy</button></div>';
    if (r.secret) rows += '<div class="secret-row"><span class="label">Pass</span><span class="val">' + (shown ? esc(r.secret) : '••••••••') + '</span><button class="tiny-btn" data-act="safeReveal" data-id="' + esc(r.id) + '" aria-pressed="' + shown + '">' + (shown ? 'Hide' : 'Show') + '</button><button class="tiny-btn" data-act="safeCopy" data-id="' + esc(r.id) + '" data-f="secret">Copy</button></div>';
    if (r.note) rows += '<div class="secret-row"><span class="label">Note</span><span class="val" style="white-space:pre-wrap">' + esc(r.note) + '</span></div>';
    var tags = (r.tags || []).map(function (t) { return '<span class="chip">#' + esc(t) + '</span>'; }).join('');
    return '<div class="card pad" style="margin-bottom:10px" data-safe="' + esc(r.id) + '"><div class="row between"><h3 class="safe-title">' + esc(r.title) + '</h3><button class="tiny-btn" data-act="editSafe" data-id="' + esc(r.id) + '">Edit</button></div><div class="meta" style="margin-top:4px"><span class="chip accent">' + esc(r.type) + '</span>' + tags + '</div>' + rows + '</div>';
  }
  function safeForm(r) {
    var isNew = !r;
    r = r || { title: '', link: '', login: '', secret: '', note: '', type: 'Login', tags: [] };
    var all = []; (Vault.records || []).forEach(function (x) { (x.tags || []).forEach(function (t) { if (all.indexOf(t) < 0) all.push(t); }); });
    openSheet(isNew ? 'New Safe record' : 'Edit Safe record', '<form data-form="safe" data-id="' + esc(isNew ? '' : r.id) + '" autocomplete="off" novalidate>' +
      '<label class="field"><span>Name</span><input name="title" value="' + esc(r.title) + '" required placeholder="e.g. Bank website"' + (isNew ? ' autofocus' : '') + '></label><p class="hint" id="safeFormErr" role="alert" style="color:var(--bad)"></p>' +
      '<label class="field"><span>Link</span><input name="link" value="' + esc(r.link) + '" inputmode="url" autocapitalize="off" autocorrect="off" placeholder="example.com"></label>' +
      '<label class="field"><span>Login</span><input name="login" value="' + esc(r.login) + '" autocapitalize="off" autocorrect="off" spellcheck="false"></label>' +
      '<label class="field"><span>Pass</span><input name="secret" type="password" value="' + esc(r.secret) + '" autocomplete="new-password"></label>' +
      '<label class="field"><span>Note</span><textarea name="note" rows="3">' + esc(r.note) + '</textarea></label>' +
      '<label class="field"><span>Type</span><select name="type">' + options(SAFE_TYPES, r.type) + '</select></label>' +
      '<label class="field"><span>Tag</span><input name="tags" list="safeTags" value="' + esc((r.tags || []).join(', ')) + '" placeholder="e.g. family, bali (comma separated)" autocapitalize="off"></label>' +
      '<datalist id="safeTags">' + all.map(function (t) { return '<option value="' + esc(t) + '">'; }).join('') + '</datalist>' +
      '<div class="actions"><button class="btn block" type="submit">' + (isNew ? 'Save record' : 'Save changes') + '</button>' +
      (isNew ? '' : '<button type="button" class="btn danger block" data-act="deleteSafe" data-id="' + esc(r.id) + '">Delete record</button>') + '</div></form>');
  };
  function pinErr(msg) { var e = $('#safeErr'); if (e) e.textContent = msg; }
  submitters.safeLegacy = function (form) {
    busy(form, true);
    Vault.unlockLegacy(form.elements.pw.value).then(function () { render(); }).catch(function () { busy(form, false); pinErr('Wrong password.'); });
  };
  submitters.safeSetup = function (form) {
    var pin = form.elements.pin.value, pin2 = form.elements.pin2.value;
    if (!/^\d{4}$/.test(pin)) { pinErr('Use exactly 4 digits.'); return; }
    if (pin !== pin2) { pinErr('PINs don’t match.'); return; }
    busy(form, true);
    Vault.create(pin, Vault.legacy || []).then(function () {
      if (Vault.legacy) { try { localStorage.removeItem(VAULT_KEY); } catch (e) { /* ignore */ } Vault.legacy = null; }
      render(); toast('Safe created'); afterUnlock();
    }).catch(function (e) { busy(form, false); pinErr('Could not create Safe: ' + e.message); });
  };
  submitters.safeUnlock = function (form) {
    var pin = form.elements.pin.value;
    if (!/^\d{4}$/.test(pin)) { pinErr('Enter your 4-digit PIN.'); return; }
    busy(form, true);
    Vault.unlockPin(pin).then(function () { render(); afterUnlock(); }).catch(function (e) {
      busy(form, false); render();
      var b = Vault.blob();
      pinErr(e.message === 'wait' || (b.lockUntil && Date.now() < b.lockUntil) ? 'Too many attempts. Try again in ' + Math.ceil((b.lockUntil - Date.now()) / 1000) + ' s.' : 'Wrong PIN.');
    });
  };
  submitters.safe = function (form) {
    if (!Vault.unlocked()) { closeSheet(); render(); return; }
    var title = val(form, 'title'); if (!title) { $('#safeFormErr').textContent = 'Give the record a name.'; return; }
    var r = form.dataset.id ? byId(Vault.records, form.dataset.id) : { id: uid() };
    r.title = title; r.link = val(form, 'link'); r.login = val(form, 'login'); r.secret = form.elements.secret.value; r.note = val(form, 'note');
    r.type = val(form, 'type'); r.tags = val(form, 'tags').split(',').map(function (t) { return t.trim().replace(/^#/, ''); }).filter(Boolean);
    if (!form.dataset.id) Vault.records.push(r);
    busy(form, true);
    Vault.persist().then(function () { closeSheet(); render(); toast('Saved to Safe'); }).catch(function (e) { busy(form, false); toast('Could not save: ' + e.message); });
  };
  function faceIdError(e) {
    toast(e && e.message === 'unsupported' ? 'Face ID unlock needs iOS 18+ with iCloud Keychain. Use your PIN.' : (e && e.name === 'NotAllowedError' ? 'Face ID was cancelled' : 'Face ID failed: ' + ((e && e.message) || 'unknown')));
  }
  actions.safeFaceId = function () { Vault.unlockFaceId().then(function () { render(); afterUnlock(); }).catch(faceIdError); };
  actions.faceIdOn = function () {
    if (!Vault.unlocked()) { go('safe'); toast('Unlock Safe first'); return; }
    Vault.enableFaceId().then(function () { render(); toast('Face ID unlock is on'); }).catch(faceIdError);
  };
  actions.faceIdOff = function () { if (!Vault.unlocked()) { go('safe'); toast('Unlock Safe first'); return; } Vault.disableFaceId().then(function () { render(); toast('Face ID unlock is off'); }); };
  actions.safeView = function (el) { ui.safeView = el.dataset.v; render(); };
  actions.safeTag = function (el) { ui.safeTag = el.dataset.v; render(); };
  actions.changePin = function () {
    if (!Vault.unlocked()) { go('safe'); toast('Unlock Safe first'); return; }
    openSheet('Change PIN', '<form data-form="changePin" autocomplete="off" novalidate>' + pinInput('pin', 'New PIN', ' autofocus') + pinInput('pin2', 'Repeat new PIN') + '<p class="hint" id="safeErr" role="alert"></p><div class="actions"><button class="btn block" type="submit">Save PIN</button></div></form>');
  };
  submitters.changePin = function (form) {
    var pin = form.elements.pin.value;
    if (!/^\d{4}$/.test(pin)) { pinErr('Use exactly 4 digits.'); return; }
    if (pin !== form.elements.pin2.value) { pinErr('PINs don’t match.'); return; }
    busy(form, true); Vault.changePin(pin).then(function () { closeSheet(); toast('PIN changed'); render(); });
  };

