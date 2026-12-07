/* App Lock — a real working app locker, all client-side.
   The PIN / pattern is never stored in plain text: only a salted
   SHA-256 hash (Web Crypto API, with a pure-JS SHA-256 fallback)
   lives in localStorage. All data stays on this device. */
(function () {
  'use strict';

  var STORE_KEY = 'applock.data.v1';
  var MAX_ATTEMPTS = 5;
  var LOCKOUT_MS = 30000;

  var DEMO_APPS = [
    { id: 'gallery',  name: 'Gallery',  desc: 'Photos and videos',        demo: ['Beach trip — 24 photos', 'Family album — 58 photos', 'Screenshots — 12 items'] },
    { id: 'messages', name: 'Messages', desc: 'SMS and chats',             demo: ['Morium: I will be home soon', 'Mehedi: see you tomorrow', 'Bank: your OTP is 482913'] },
    { id: 'photos',   name: 'Photos',   desc: 'Camera and albums',        demo: ['Camera roll — 312 items', 'Favourites — 41 items', 'Hidden album — locked'] },
    { id: 'banking',  name: 'Banking',  desc: 'Bank and payments',        demo: ['Balance: ৳ 24,500', 'Last payment: ৳ 1,200 — shop', 'Card ending 4821'] },
    { id: 'whatsapp', name: 'WhatsApp', desc: 'Calls and messages',       demo: ['Family group — 3 new messages', 'Morium — voice note 0:42', 'Work group — 12 new messages'] },
    { id: 'files',    name: 'Files',    desc: 'Documents and downloads',  demo: ['Report.pdf — 2.1 MB', 'Salary slip — March', 'Downloads — 9 files'] },
    { id: 'settings', name: 'Settings', desc: 'Phone settings',           demo: ['Wi-Fi: HomeNet — connected', 'Battery: 78%', 'Storage: 41 GB free'] },
    { id: 'notes',    name: 'Notes',    desc: 'Private notes',            demo: ['Shopping list', 'Ideas for the shop', 'Passwords — do not share'] }
  ];

  /* ---------- storage ---------- */
  function defaultState() {
    return {
      salt: null, hash: null, mode: 'pin', pinLength: 4, enabled: false,
      lockedApps: { gallery: true, banking: true, whatsapp: true },
      hiddenApps: {},
      log: [], failed: 0, lockoutUntil: 0, bioId: null
    };
  }
  function load() {
    try {
      var raw = localStorage.getItem(STORE_KEY);
      if (!raw) return defaultState();
      var s = JSON.parse(raw);
      var d = defaultState();
      for (var k in d) if (s[k] === undefined) s[k] = d[k];
      return s;
    } catch (e) { return defaultState(); }
  }
  var state = load();
  function save() {
    try { localStorage.setItem(STORE_KEY, JSON.stringify(state)); } catch (e) {}
  }

  /* ---------- helpers ---------- */
  function $(id) { return document.getElementById(id); }
  function show(el) { el.classList.remove('hidden'); }
  function hide(el) { el.classList.add('hidden'); }
  function toast(msg) {
    var t = $('toast');
    t.textContent = msg;
    show(t);
    clearTimeout(toast._t);
    toast._t = setTimeout(function () { hide(t); }, 2600);
  }
  function esc(s) {
    return String(s).replace(/[&<>"']/g, function (c) {
      return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c];
    });
  }
  function fmtTime(iso) {
    try { return new Date(iso).toLocaleString(); } catch (e) { return iso; }
  }

  /* ---------- SHA-256 ---------- */
  function sha256Sync(ascii) {
    function rr(v, a) { return (v >>> a) | (v << (32 - a)); }
    var maxWord = Math.pow(2, 32), result = '';
    var words = [], asciiBitLength = ascii.length * 8;
    var hash = sha256Sync.h = sha256Sync.h || [];
    var k = sha256Sync.k = sha256Sync.k || [];
    var primeCounter = k.length, isComposite = {};
    for (var candidate = 2; primeCounter < 64; candidate++) {
      if (!isComposite[candidate]) {
        for (var i = 0; i < 313; i += candidate) isComposite[i] = candidate;
        hash[primeCounter] = (Math.pow(candidate, 0.5) * maxWord) | 0;
        k[primeCounter++] = (Math.pow(candidate, 1 / 3) * maxWord) | 0;
      }
    }
    ascii += '\x80';
    while (ascii.length % 64 - 56) ascii += '\x00';
    for (var i = 0; i < ascii.length; i++) {
      var j = ascii.charCodeAt(i);
      if (j >> 8) return '';
      words[i >> 2] |= j << ((3 - i) % 4) * 8;
    }
    words[words.length] = ((asciiBitLength / maxWord) | 0);
    words[words.length] = (asciiBitLength);
    for (var j = 0; j < words.length;) {
      var w = words.slice(j, j += 16), oldHash = hash;
      hash = hash.slice(0, 8);
      for (var i = 0; i < 64; i++) {
        var w15 = w[i - 15], w2 = w[i - 2];
        var a = hash[0], e = hash[4];
        var temp1 = hash[7]
          + (rr(e, 6) ^ rr(e, 11) ^ rr(e, 25))
          + ((e & hash[5]) ^ ((~e) & hash[6]))
          + k[i]
          + (w[i] = (i < 16) ? w[i] : (w[i - 16] + (rr(w15, 7) ^ rr(w15, 18) ^ (w15 >>> 3)) + w[i - 7] + (rr(w2, 17) ^ rr(w2, 19) ^ (w2 >>> 10))) | 0);
        var temp2 = (rr(a, 2) ^ rr(a, 13) ^ rr(a, 22)) + ((a & hash[1]) ^ (a & hash[2]) ^ (hash[1] & hash[2]));
        hash = [(temp1 + temp2) | 0].concat(hash);
        hash[4] = (hash[4] + temp1) | 0;
      }
      for (var i = 0; i < 8; i++) hash[i] = (hash[i] + oldHash[i]) | 0;
    }
    for (var i = 0; i < 8; i++) {
      for (var j = 3; j + 1; j--) {
        var b = (hash[i] >> (j * 8)) & 255;
        result += ((b < 16) ? 0 : '') + b.toString(16);
      }
    }
    return result;
  }

  function hashValue(value) {
    var input = state.salt + ':' + value;
    if (window.crypto && crypto.subtle && window.isSecureContext) {
      return crypto.subtle.digest('SHA-256', new TextEncoder().encode(input)).then(function (buf) {
        return Array.prototype.map.call(new Uint8Array(buf), function (b) {
          return ('0' + b.toString(16)).slice(-2);
        }).join('');
      }).catch(function () { return sha256Sync(input); });
    }
    return Promise.resolve(sha256Sync(input));
  }

  function newSalt() {
    var bytes = new Uint8Array(16);
    if (window.crypto && crypto.getRandomValues) {
      crypto.getRandomValues(bytes);
    } else {
      for (var i = 0; i < 16; i++) bytes[i] = Math.floor(Math.random() * 256);
    }
    return Array.prototype.map.call(bytes, function (b) {
      return ('0' + b.toString(16)).slice(-2);
    }).join('');
  }

  /* ---------- lockout / intruder log ---------- */
  function isLockedOut() {
    if (state.lockoutUntil && Date.now() < state.lockoutUntil) return true;
    if (state.lockoutUntil && Date.now() >= state.lockoutUntil) {
      state.lockoutUntil = 0; state.failed = 0; save();
    }
    return false;
  }
  function lockoutSecondsLeft() {
    return Math.ceil((state.lockoutUntil - Date.now()) / 1000);
  }
  function recordFailure(method, target) {
    state.failed += 1;
    state.log.unshift({ time: new Date().toISOString(), method: method, target: target });
    if (state.log.length > 100) state.log.length = 100;
    if (state.failed >= MAX_ATTEMPTS) {
      state.lockoutUntil = Date.now() + LOCKOUT_MS;
      state.failed = 0;
    }
    save();
  }

  var countdownTimer = null;
  function startCountdown() {
    stopCountdown();
    countdownTimer = setInterval(function () {
      var el = $('lockCountdown');
      if (isLockedOut()) {
        el.textContent = 'Too many wrong attempts. Try again in ' + lockoutSecondsLeft() + ' seconds.';
        show(el);
      } else {
        hide(el);
        stopCountdown();
        $('lockMsg').textContent = '';
        hide($('lockMsg'));
      }
    }, 500);
  }
  function stopCountdown() {
    if (countdownTimer) { clearInterval(countdownTimer); countdownTimer = null; }
  }

  /* ---------- views ---------- */
  var VIEWS = ['setupView', 'mainView', 'appView', 'settingsView', 'logView'];
  function showView(name) {
    VIEWS.forEach(function (v) { (v === name ? show : hide)($(v)); });
    window.scrollTo(0, 0);
  }

  /* ---------- PIN keypad ---------- */
  function buildPinPad(padEl, dotsEl, maxDots, onDigit) {
    padEl.innerHTML = '';
    dotsEl.innerHTML = '';
    for (var i = 0; i < maxDots; i++) {
      var d = document.createElement('span');
      dotsEl.appendChild(d);
    }
    var keys = ['1', '2', '3', '4', '5', '6', '7', '8', '9', 'C', '0', 'Del'];
    keys.forEach(function (k) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'key' + (k === 'C' || k === 'Del' ? ' wide' : '');
      b.textContent = k === 'Del' ? '⌫' : k;
      b.setAttribute('aria-label', k === 'Del' ? 'Delete last digit' : (k === 'C' ? 'Clear' : 'Digit ' + k));
      b.addEventListener('click', function () { onDigit(k); });
      padEl.appendChild(b);
    });
  }
  function paintDots(dotsEl, count, maxDots) {
    var spans = dotsEl.children;
    for (var i = 0; i < maxDots; i++) {
      if (spans[i]) spans[i].className = i < count ? 'filled' : '';
    }
  }

  /* ---------- pattern pad ---------- */
  function buildPattern(gridEl, svgEl, onDone) {
    gridEl.innerHTML = '';
    svgEl.innerHTML = '';
    var nodes = [];
    for (var i = 0; i < 9; i++) {
      var b = document.createElement('button');
      b.type = 'button';
      b.className = 'pattern-node';
      b.dataset.node = String(i);
      b.setAttribute('aria-label', 'Dot ' + (i + 1));
      var dot = document.createElement('i');
      b.appendChild(dot);
      gridEl.appendChild(b);
      nodes.push(b);
    }
    var seq = [], drawing = false, wrap = svgEl.parentElement;
    var NS = 'http://www.w3.org/2000/svg';

    function nodeCenter(idx) {
      var wr = wrap.getBoundingClientRect();
      var r = nodes[idx].getBoundingClientRect();
      return { x: r.left - wr.left + r.width / 2, y: r.top - wr.top + r.height / 2 };
    }
    function drawLines() {
      svgEl.innerHTML = '';
      svgEl.setAttribute('width', wrap.clientWidth);
      svgEl.setAttribute('height', wrap.clientHeight);
      svgEl.setAttribute('viewBox', '0 0 ' + wrap.clientWidth + ' ' + wrap.clientHeight);
      for (var i = 1; i < seq.length; i++) {
        var a = nodeCenter(seq[i - 1]), c = nodeCenter(seq[i]);
        var line = document.createElementNS(NS, 'line');
        line.setAttribute('x1', a.x); line.setAttribute('y1', a.y);
        line.setAttribute('x2', c.x); line.setAttribute('y2', c.y);
        line.setAttribute('stroke', '#38bdf8'); line.setAttribute('stroke-width', '4');
        line.setAttribute('stroke-linecap', 'round');
        svgEl.appendChild(line);
      }
    }
    function addNode(idx) {
      if (seq.indexOf(idx) !== -1) return;
      seq.push(idx);
      nodes[idx].classList.add('active');
      drawLines();
    }
    function nodeFromPoint(x, y) {
      var el = document.elementFromPoint(x, y);
      if (!el) return -1;
      var node = el.closest ? el.closest('.pattern-node') : null;
      if (!node || !gridEl.contains(node)) return -1;
      return parseInt(node.dataset.node, 10);
    }
    function finish() {
      if (!drawing) return;
      drawing = false;
      var done = seq.slice();
      var result = done.length >= 4 ? done.join('') : null;
      seq = [];
      nodes.forEach(function (n) { n.classList.remove('active'); });
      svgEl.innerHTML = '';
      if (result) onDone(result);
      else if (done.length > 0) toast('Pattern needs at least 4 dots.');
    }

    gridEl.addEventListener('pointerdown', function (e) {
      if (isLockedOut()) return;
      e.preventDefault();
      var idx = nodeFromPoint(e.clientX, e.clientY);
      if (idx < 0) return;
      drawing = true;
      seq = [];
      nodes.forEach(function (n) { n.classList.remove('active'); });
      svgEl.innerHTML = '';
      addNode(idx);
    });
    window.addEventListener('pointermove', function (e) {
      if (!drawing) return;
      var idx = nodeFromPoint(e.clientX, e.clientY);
      if (idx >= 0) addNode(idx);
    });
    window.addEventListener('pointerup', finish);
    window.addEventListener('pointercancel', finish);
  }

  /* ---------- setup flow (first run / change) ---------- */
  var setupMode = 'pin';
  var setupFirst = null;      // first entry, waiting for confirmation
  var setupContext = 'first'; // 'first' or 'change'
  var setupPin = '';

  function setSetupMode(mode) {
    setupMode = mode;
    $('setupModePin').classList.toggle('active', mode === 'pin');
    $('setupModePattern').classList.toggle('active', mode === 'pattern');
    if (mode === 'pin') { show($('setupPinArea')); hide($('setupPatternArea')); }
    else { hide($('setupPinArea')); show($('setupPatternArea')); }
    setupFirst = null;
    setupPin = '';
    paintDots($('setupPinDots'), 0, 6);
    hide($('setupError'));
    updateSetupHint();
  }
  function updateSetupHint() {
    var base = setupMode === 'pin'
      ? 'PIN: 4–6 digits. Enter it twice to confirm. On a computer you can also type the digits on your keyboard.'
      : 'Draw a pattern connecting at least 4 dots. Draw it twice to confirm.';
    $('setupHint').textContent = setupFirst
      ? (setupMode === 'pin' ? 'Enter the same PIN again to confirm.' : 'Draw the same pattern again to confirm.')
      : base;
  }
  function setupError(msg) {
    var el = $('setupError');
    el.textContent = msg;
    show(el);
  }
  function openSetup(context, mode) {
    setupContext = context || 'first';
    $('setupTitle').textContent = setupContext === 'first' ? 'Set up your lock' : 'Change your lock';
    if (setupContext === 'first') hide($('setupCancelBtn')); else show($('setupCancelBtn'));
    showView('setupView');
    setSetupMode(mode || state.mode || 'pin');
  }
  function finishSetup(value) {
    if (!setupFirst) {
      setupFirst = value;
      setupPin = '';
      paintDots($('setupPinDots'), 0, 6);
      updateSetupHint();
      toast(setupMode === 'pin' ? 'Now enter the same PIN again.' : 'Now draw the same pattern again.');
      return;
    }
    if (setupFirst !== value) {
      setupFirst = null;
      setupPin = '';
      paintDots($('setupPinDots'), 0, 6);
      updateSetupHint();
      setupError('The two entries did not match. Please try again.');
      return;
    }
    state.salt = newSalt();
    hashValue(value).then(function (h) {
      state.hash = h;
      state.mode = setupMode;
      state.pinLength = setupMode === 'pin' ? value.length : 4;
      state.enabled = true;
      state.failed = 0;
      state.lockoutUntil = 0;
      save();
      setupFirst = null;
      setupPin = '';
      toast('Lock saved. Your apps are protected.');
      renderAll();
      showView('mainView');
    });
  }

  function setupDigit(k) {
    if (k === 'C') { setupPin = ''; }
    else if (k === 'Del') { setupPin = setupPin.slice(0, -1); }
    else if (setupPin.length < 6) { setupPin += k; }
    paintDots($('setupPinDots'), setupPin.length, 6);
  }

  function wireSetup() {
    $('setupModePin').addEventListener('click', function () { setSetupMode('pin'); });
    $('setupModePattern').addEventListener('click', function () { setSetupMode('pattern'); });
    buildPinPad($('setupPinPad'), $('setupPinDots'), 6, setupDigit);
    buildPattern($('setupPatternGrid'), $('setupPatternSvg'), function (pattern) {
      finishSetup(pattern);
    });
    $('setupConfirmBtn').addEventListener('click', function () {
      hide($('setupError'));
      if (setupMode === 'pattern') {
        setupError('Draw your pattern on the grid above — it saves when you lift your finger.');
        return;
      }
      if (setupPin.length < 4) { setupError('PIN must be 4–6 digits.'); return; }
      finishSetup(setupPin);
    });
    $('setupCancelBtn').addEventListener('click', function () {
      setupFirst = null; setupPin = '';
      renderAll();
      showView('mainView');
    });
  }

  /* ---------- lock screen ---------- */
  var pendingAction = null; // {type, appId, label}
  var lockPin = '';

  function openLock(action) {
    pendingAction = action;
    lockPin = '';
    paintDots($('lockPinDots'), 0, state.pinLength || 4);
    hide($('lockMsg'));
    $('lockTitle').textContent = 'Locked';
    $('lockSubtitle').textContent = action.label || 'Enter your PIN to continue';
    if (state.mode === 'pattern') {
      hide($('lockPinArea')); show($('lockPatternArea'));
      $('lockSubtitle').textContent = action.label || 'Draw your pattern to continue';
    } else {
      show($('lockPinArea')); hide($('lockPatternArea'));
    }
    if (state.bioId && window.PublicKeyCredential) show($('lockBioBtn')); else hide($('lockBioBtn'));
    if (isLockedOut()) {
      startCountdown();
      $('lockCountdown').textContent = 'Too many wrong attempts. Try again in ' + lockoutSecondsLeft() + ' seconds.';
      show($('lockCountdown'));
    } else {
      hide($('lockCountdown'));
    }
    show($('lockOverlay'));
  }
  function closeLock() {
    hide($('lockOverlay'));
    stopCountdown();
    pendingAction = null;
    lockPin = '';
  }
  function lockFail(msg) {
    var card = document.querySelector('.lock-card');
    card.classList.remove('shake');
    void card.offsetWidth;
    card.classList.add('shake');
    var el = $('lockMsg');
    el.textContent = msg;
    show(el);
  }

  function verifyAndDispatch(value, method) {
    if (isLockedOut()) { startCountdown(); return; }
    var target = pendingAction ? pendingAction.label : 'unlock';
    hashValue(value).then(function (h) {
      if (h === state.hash) {
        state.failed = 0;
        save();
        var action = pendingAction;
        closeLock();
        dispatchAction(action);
      } else {
        recordFailure(method, target);
        lockPin = '';
        paintDots($('lockPinDots'), 0, state.pinLength || 4);
        if (isLockedOut()) {
          startCountdown();
          lockFail('Too many wrong attempts. Locked for 30 seconds.');
        } else {
          lockFail('Wrong ' + (method === 'pattern' ? 'pattern' : 'PIN') + '. ' + (MAX_ATTEMPTS - state.failed) + ' attempts left.');
        }
        renderLog();
      }
    });
  }

  function dispatchAction(action) {
    if (!action) return;
    if (action.type === 'open-app') {
      var app = DEMO_APPS.find(function (a) { return a.id === action.appId; });
      if (app) showApp(app);
    } else if (action.type === 'vault') {
      openVault();
    } else if (action.type === 'change-pin') {
      openSetup('change', 'pin');
    } else if (action.type === 'change-pattern') {
      openSetup('change', 'pattern');
    } else if (action.type === 'switch-mode') {
      openSetup('change', state.mode === 'pin' ? 'pattern' : 'pin');
    } else if (action.type === 'turn-off') {
      state.enabled = false;
      state.hash = null;
      state.salt = null;
      state.bioId = null;
      state.failed = 0;
      state.lockoutUntil = 0;
      save();
      toast('Lock turned off.');
      renderAll();
      showView('mainView');
    }
  }

  function lockDigit(k) {
    if (isLockedOut()) { startCountdown(); return; }
    if (k === 'C') { lockPin = ''; }
    else if (k === 'Del') { lockPin = lockPin.slice(0, -1); }
    else if (lockPin.length < (state.pinLength || 4)) { lockPin += k; }
    paintDots($('lockPinDots'), lockPin.length, state.pinLength || 4);
    if (lockPin.length === (state.pinLength || 4)) {
      verifyAndDispatch(lockPin, 'pin');
    }
  }

  function wireLock() {
    buildPinPad($('lockPinPad'), $('lockPinDots'), 6, lockDigit);
    buildPattern($('lockPatternGrid'), $('lockPatternSvg'), function (pattern) {
      verifyAndDispatch(pattern, 'pattern');
    });
    $('lockCancelBtn').addEventListener('click', closeLock);
    $('lockBioBtn').addEventListener('click', unlockWithBiometrics);
  }

  /* ---------- biometrics (WebAuthn — real, with honest fallback) ---------- */
  function bufToB64(buf) {
    var bytes = new Uint8Array(buf), s = '';
    for (var i = 0; i < bytes.length; i++) s += String.fromCharCode(bytes[i]);
    return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  }
  function b64ToBuf(b64) {
    var s = b64.replace(/-/g, '+').replace(/_/g, '/');
    while (s.length % 4) s += '=';
    var bin = atob(s), bytes = new Uint8Array(bin.length);
    for (var i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
    return bytes.buffer;
  }
  function randomChallenge() {
    var b = new Uint8Array(32);
    crypto.getRandomValues(b);
    return b;
  }

  function setupBiometrics() {
    var status = $('bioStatus');
    if (!window.PublicKeyCredential || !navigator.credentials) {
      status.textContent = 'Biometric unlock is not supported on this device or browser.';
      return;
    }
    status.textContent = 'Waiting for your device biometric prompt…';
    navigator.credentials.create({
      publicKey: {
        challenge: randomChallenge(),
        rp: { name: 'App Lock' },
        user: { id: randomChallenge().slice(0, 16), name: 'applock-user', displayName: 'App Lock user' },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required' },
        timeout: 60000
      }
    }).then(function (cred) {
      state.bioId = bufToB64(cred.rawId);
      save();
      status.textContent = 'Biometric unlock is on. You can use it on the lock screen.';
      renderSettings();
      toast('Biometric unlock set up.');
    }).catch(function (err) {
      status.textContent = 'Biometric setup did not complete: ' + (err && err.name ? err.name : 'cancelled') + '. Your PIN still works.';
    });
  }

  function unlockWithBiometrics() {
    if (!state.bioId || isLockedOut()) return;
    navigator.credentials.get({
      publicKey: {
        challenge: randomChallenge(),
        allowCredentials: [{ id: b64ToBuf(state.bioId), type: 'public-key' }],
        userVerification: 'required',
        timeout: 60000
      }
    }).then(function () {
      state.failed = 0;
      save();
      var action = pendingAction;
      closeLock();
      dispatchAction(action);
    }).catch(function (err) {
      lockFail('Biometric unlock failed: ' + (err && err.name ? err.name : 'cancelled') + '. Use your PIN or pattern.');
    });
  }

  /* ---------- apps list / vault / opened app ---------- */
  var vaultOpen = false;

  function appRow(app, inVault) {
    var li = document.createElement('li');
    li.className = 'app-row' + (state.enabled && state.lockedApps[app.id] ? ' locked-row' : '');
    var icon = document.createElement('div');
    icon.className = 'app-icon';
    icon.textContent = app.name.charAt(0);
    var info = document.createElement('div');
    info.className = 'app-info';
    var name = document.createElement('strong');
    name.textContent = app.name;
    var desc = document.createElement('span');
    desc.textContent = app.desc + (state.enabled && state.lockedApps[app.id] ? ' • Locked' : ' • Open');
    info.appendChild(name);
    info.appendChild(desc);
    var openBtn = document.createElement('button');
    openBtn.type = 'button';
    openBtn.className = 'btn small app-open';
    openBtn.textContent = 'Open';
    openBtn.addEventListener('click', function () { tapApp(app); });
    li.appendChild(icon);
    li.appendChild(info);
    li.appendChild(openBtn);
    if (!inVault) {
      var lockLabel = document.createElement('label');
      lockLabel.className = 'switch';
      var cb = document.createElement('input');
      cb.type = 'checkbox';
      cb.checked = !!state.lockedApps[app.id];
      cb.disabled = !state.enabled;
      cb.setAttribute('aria-label', 'Lock ' + app.name);
      cb.addEventListener('change', function () {
        state.lockedApps[app.id] = cb.checked;
        save();
        renderApps();
        toast(app.name + (cb.checked ? ' locked.' : ' unlocked.'));
      });
      lockLabel.appendChild(cb);
      lockLabel.appendChild(document.createTextNode('Lock'));
      li.appendChild(lockLabel);
      var hideBtn = document.createElement('button');
      hideBtn.type = 'button';
      hideBtn.className = 'btn small';
      hideBtn.textContent = 'Hide';
      hideBtn.addEventListener('click', function () {
        state.hiddenApps[app.id] = true;
        save();
        renderApps();
        toast(app.name + ' hidden. Open the vault to see it.');
      });
      li.appendChild(hideBtn);
    } else {
      var unhideBtn = document.createElement('button');
      unhideBtn.type = 'button';
      unhideBtn.className = 'btn small';
      unhideBtn.textContent = 'Unhide';
      unhideBtn.addEventListener('click', function () {
        delete state.hiddenApps[app.id];
        save();
        renderApps();
        toast(app.name + ' is visible again.');
      });
      li.appendChild(unhideBtn);
    }
    return li;
  }

  function renderApps() {
    var list = $('appsList');
    list.innerHTML = '';
    var visible = DEMO_APPS.filter(function (a) { return !state.hiddenApps[a.id]; });
    visible.forEach(function (app) { list.appendChild(appRow(app, false)); });
    renderVault();
    $('lockStatusText').textContent = state.enabled
      ? 'Lock is on (' + (state.mode === 'pin' ? 'PIN' : 'Pattern') + '). Tap a locked app to unlock it.'
      : 'Lock is off. Set up a PIN or pattern to protect your apps.';
  }

  function renderVault() {
    var vaultList = $('vaultApps');
    vaultList.innerHTML = '';
    var hidden = DEMO_APPS.filter(function (a) { return state.hiddenApps[a.id]; });
    var box = $('vaultLocked');
    box.innerHTML = '';
    if (!vaultOpen) {
      hide(vaultList);
      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'btn primary';
      btn.id = 'vaultBtn';
      btn.textContent = hidden.length ? 'Open vault (' + hidden.length + ' hidden)' : 'Open vault';
      btn.disabled = !state.enabled;
      btn.addEventListener('click', function () {
        openLock({ type: 'vault', label: 'Enter your ' + (state.mode === 'pin' ? 'PIN' : 'pattern') + ' to open the vault' });
      });
      box.appendChild(btn);
      if (!state.enabled) {
        var p = document.createElement('p');
        p.className = 'muted small';
        p.textContent = 'Set up a lock first to use the vault.';
        box.appendChild(p);
      }
    } else {
      show(vaultList);
      hidden.forEach(function (app) { vaultList.appendChild(appRow(app, true)); });
      if (!hidden.length) {
        var empty = document.createElement('li');
        empty.className = 'muted small';
        empty.textContent = 'Vault is empty. Use Hide on any app to move it here.';
        vaultList.appendChild(empty);
      }
      var lockBtn = document.createElement('button');
      lockBtn.type = 'button';
      lockBtn.className = 'btn';
      lockBtn.textContent = 'Lock vault';
      lockBtn.addEventListener('click', function () {
        vaultOpen = false;
        renderVault();
      });
      box.appendChild(lockBtn);
    }
  }

  function openVault() {
    vaultOpen = true;
    renderVault();
    toast('Vault open.');
  }

  function tapApp(app) {
    if (state.enabled && state.lockedApps[app.id]) {
      openLock({ type: 'open-app', appId: app.id, label: 'Enter your ' + (state.mode === 'pin' ? 'PIN' : 'pattern') + ' to open ' + app.name });
    } else {
      showApp(app);
    }
  }

  function showApp(app) {
    $('appViewTitle').textContent = app.name;
    $('appViewBody').textContent = 'Demo screen — this is a web demo of App Lock, not your real ' + app.name + ' app. In the Android app this would open the real app.';
    var box = $('appViewContent');
    box.innerHTML = '';
    app.demo.forEach(function (line) {
      var row = document.createElement('div');
      row.className = 'fake-row';
      row.textContent = line;
      box.appendChild(row);
    });
    showView('appView');
  }

  /* ---------- settings / log ---------- */
  function renderSettings() {
    var info = state.enabled
      ? 'Lock is on — ' + (state.mode === 'pin' ? 'PIN (' + state.pinLength + ' digits)' : 'Pattern') + '. Failed attempts: ' + state.failed + ' of ' + MAX_ATTEMPTS + ' before a 30-second lockout.'
      : 'Lock is off. No PIN or pattern is set.';
    $('lockoutInfo').textContent = info;
    var bio = $('bioStatus');
    if (!window.PublicKeyCredential) {
      bio.textContent = 'Biometric unlock is not supported on this device or browser.';
      $('bioSetupBtn').disabled = true;
    } else if (state.bioId) {
      bio.textContent = 'Biometric unlock is on.';
      show($('bioRemoveBtn'));
    } else {
      bio.textContent = 'Biometric unlock is off. It uses your device fingerprint or face unlock through WebAuthn.';
      hide($('bioRemoveBtn'));
    }
    var off = !state.enabled;
    $('changePinBtn').disabled = off;
    $('changePatternBtn').disabled = off;
    $('switchModeBtn').disabled = off;
    $('turnOffBtn').disabled = off;
    $('bioSetupBtn').disabled = off || !window.PublicKeyCredential;
  }

  function renderLog() {
    var list = $('logList');
    list.innerHTML = '';
    if (!state.log.length) {
      var li = document.createElement('li');
      li.textContent = 'No failed attempts yet. Well done.';
      list.appendChild(li);
      return;
    }
    state.log.forEach(function (entry) {
      var li = document.createElement('li');
      var b = document.createElement('b');
      b.textContent = 'Failed ' + entry.method + ' attempt';
      li.appendChild(b);
      li.appendChild(document.createTextNode(' — ' + fmtTime(entry.time) + (entry.target ? ' — ' + entry.target : '')));
      list.appendChild(li);
    });
  }

  function renderAll() {
    renderApps();
    renderSettings();
    renderLog();
    if (state.enabled) hide($('setupLockBtn')); else show($('setupLockBtn'));
  }

  function wireMain() {
    $('setupLockBtn').addEventListener('click', function () { openSetup('first', 'pin'); });
    $('settingsBtn').addEventListener('click', function () {
      renderSettings();
      showView('settingsView');
    });
    $('logBtn').addEventListener('click', function () {
      renderLog();
      showView('logView');
    });
    $('appBackBtn').addEventListener('click', function () { showView('mainView'); });
    $('settingsBackBtn').addEventListener('click', function () { showView('mainView'); });
    $('logBackBtn').addEventListener('click', function () { showView('mainView'); });
    $('changePinBtn').addEventListener('click', function () {
      openLock({ type: 'change-pin', label: 'Enter your current PIN first' });
    });
    $('changePatternBtn').addEventListener('click', function () {
      openLock({ type: 'change-pattern', label: 'Enter your current ' + (state.mode === 'pin' ? 'PIN' : 'pattern') + ' first' });
    });
    $('switchModeBtn').addEventListener('click', function () {
      openLock({ type: 'switch-mode', label: 'Enter your current ' + (state.mode === 'pin' ? 'PIN' : 'pattern') + ' first' });
    });
    $('turnOffBtn').addEventListener('click', function () {
      openLock({ type: 'turn-off', label: 'Enter your current ' + (state.mode === 'pin' ? 'PIN' : 'pattern') + ' to turn the lock off' });
    });
    $('bioSetupBtn').addEventListener('click', setupBiometrics);
    $('bioRemoveBtn').addEventListener('click', function () {
      state.bioId = null;
      save();
      renderSettings();
      toast('Biometric unlock removed.');
    });
    $('resetBtn').addEventListener('click', function () {
      if (window.confirm('Reset everything? This removes the lock, all app choices, hidden apps and the intruder log.')) {
        try { localStorage.removeItem(STORE_KEY); } catch (e) {}
        window.location.reload();
      }
    });
    $('clearLogBtn').addEventListener('click', function () {
      state.log = [];
      save();
      renderLog();
      toast('Intruder log cleared.');
    });
  }

  /* ---------- install / service worker ---------- */
  function wirePwa() {
    var deferred = null;
    window.addEventListener('beforeinstallprompt', function (e) {
      e.preventDefault();
      deferred = e;
      show($('installBtn'));
    });
    $('installBtn').addEventListener('click', function () {
      if (!deferred) return;
      deferred.prompt();
      deferred.userChoice.then(function () { deferred = null; hide($('installBtn')); });
    });
    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.register('sw.js').catch(function () {});
    }
  }

  /* ---------- keyboard PIN entry (desktop) ---------- */
  function wireKeyboard() {
    document.addEventListener('keydown', function (e) {
      if (e.metaKey || e.ctrlKey || e.altKey) return;
      var t = e.target;
      if (t && (t.tagName === 'INPUT' || t.tagName === 'TEXTAREA' || t.tagName === 'SELECT')) return;
      var key = e.key;
      var digit = /^[0-9]$/.test(key) ? key : (key === 'Backspace' ? 'Del' : null);
      // Lock screen has priority: it is an overlay on top of everything.
      if (!$('lockOverlay').classList.contains('hidden') && !$('lockPinArea').classList.contains('hidden') && state.mode !== 'pattern') {
        if (digit) { e.preventDefault(); lockDigit(digit); }
        else if (key === 'Escape') { e.preventDefault(); closeLock(); }
        return;
      }
      // Setup screen (first run / change PIN).
      if (!$('setupView').classList.contains('hidden') && setupMode === 'pin' && !$('setupPinArea').classList.contains('hidden')) {
        if (digit) { e.preventDefault(); setupDigit(digit); }
        else if (key === 'Escape' && !$('setupCancelBtn').classList.contains('hidden')) { e.preventDefault(); $('setupCancelBtn').click(); }
      }
    });
  }

  /* ---------- init ---------- */
  function init() {
    wireSetup();
    wireLock();
    wireKeyboard();
    wireMain();
    wirePwa();
    renderAll();
    if (!state.enabled) {
      openSetup('first', 'pin');
    } else {
      showView('mainView');
    }
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }
})();
