/* ==========================================================================
   AURA // DAILY OS
   Daily discipline, automatic habits and streaks. Vanilla JS, no deps.
   Storage: localStorage "aura.daily.v3" (reads the old ARENA keys once)
   ========================================================================== */
(function () {
  'use strict';

  var STORAGE_KEY = 'aura.daily.v3';
  var STATE_OWNER_KEY = 'aura.state.owner';
  var LEGACY_KEYS = ['arena.daily.v2', 'arena.daily.v1'];
  var MAX_TITLE = 80;
  var MAX_WHY = 120;
  var MAX_ITEMS = 12;
  var MAX_STREAK = 3650;
  var MIN_DAYS = 2;
  var MAX_DAYS = 90;
  var WON_AT = 67;
  /* Habits are detected from patterns, not from a brittle run of streak days.
     A task (or a whole folder routine) is promoted once it repeats often
     enough inside a rolling window, and it steps away only after a long, clear
     absence so a single off day never breaks it. */
  var HABIT_WINDOW_DAYS = 21;
  var HABIT_QUICK_RUN = 2;
  var HABIT_PROMOTE_MIN_DONE = 3;
  var HABIT_PROMOTE_RATIO = 0.5;
  var HABIT_PROMOTE_RECENT_DAYS = 4;
  var HABIT_DAYS_TO_PAUSE = 5;
  var HABIT_REVIVE_LOOKBACK = 2;
  var HABIT_FOLDER_MIN_FULL_DAYS = 2;
  var HABIT_FOLDER_RATIO = 0.5;

  var CHECK_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="3" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M5.5 12.8 9.8 17.1 18.5 7.6"/></svg>';

  var X_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.2" ' +
    'stroke-linecap="round" aria-hidden="true">' +
    '<path d="M6 6l12 12M18 6 6 18"/></svg>';

  var EDIT_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 20h4.2L19 9.2a2.1 2.1 0 0 0 0-3l-1.2-1.2a2.1 2.1 0 0 0-3 0L4 15.8V20Z"/>' +
    '<path d="m13.6 6.4 4 4"/></svg>';

  /* A quiet three-line grip, low-contrast grey so it reads as an affordance
     without competing with the task itself. */
  var GRIP_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" aria-hidden="true">' +
    '<path d="M5 8.5h14M5 12h14M5 15.5h14"/></svg>';

  var CHEVRON_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.9" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="m7 10 5 5 5-5"/></svg>';

  var FOLDER_SVG =
    '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" ' +
    'stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">' +
    '<path d="M4 7.5A2.5 2.5 0 0 1 6.5 5h3.1l1.8 2h6.1A2.5 2.5 0 0 1 20 9.5v6a2.5 2.5 0 0 1-2.5 2.5h-11A2.5 2.5 0 0 1 4 15.5Z"/></svg>';

  var DAY_LABELS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

  var els = {
    topMeta: document.getElementById('topMeta'),
    perfectPill: document.getElementById('perfectPill'),
    perfectCount: document.getElementById('perfectCount'),
    weekStrip: document.getElementById('weekStrip'),
    weekPrev: document.getElementById('weekPrev'),
    weekNext: document.getElementById('weekNext'),
    progressGlow: document.getElementById('progressGlow'),
    progressDate: document.getElementById('progressDate'),
    progressCard: document.getElementById('progressCard'),
    progressRest: document.getElementById('progressRest'),
    progressCount: document.getElementById('progressCount'),
    progressTargetText: document.getElementById('progressTargetText'),
    progressPct: document.getElementById('progressPct'),
    progressPctNum: document.getElementById('progressPctNum'),
    progressVerdict: document.getElementById('progressVerdict'),
    scale: document.getElementById('scale'),
    scaleFill: document.getElementById('scaleFill'),
    scaleMarker: document.getElementById('scaleMarker'),
    scaleStatus: document.getElementById('scaleStatus'),
    restToggle: document.getElementById('restToggle'),
    restToggleText: document.getElementById('restToggleText'),
    restToggleIcon: document.getElementById('restToggleIcon'),
    restState: document.getElementById('restState'),
    restStateCount: document.getElementById('restStateCount'),
    focusSub: document.getElementById('focusSub'),
    focusModeNote: document.getElementById('focusModeNote'),
    focusSwitch: document.getElementById('focusSwitch'),
    focusSwitchText: document.getElementById('focusSwitchText'),
    planList: document.getElementById('planList'),
    planEmpty: document.getElementById('planEmpty'),
    planCount: document.getElementById('planCount'),
    nnList: document.getElementById('nnList'),
    nnEmpty: document.getElementById('nnEmpty'),
    nnCount: document.getElementById('nnCount'),
    addBtn: document.getElementById('addBtn'),
    editBtn: document.getElementById('editBtn'),
    folderBtn: document.getElementById('folderBtn'),
    folderSheet: document.getElementById('folderSheet'),
    folderPanel: document.getElementById('folderPanel'),
    folderVeil: document.getElementById('folderVeil'),
    folderSheetClose: document.getElementById('folderSheetClose'),
    folderCreateForm: document.getElementById('folderCreateForm'),
    folderNewName: document.getElementById('folderNewName'),
    folderError: document.getElementById('folderError'),
    folderManageList: document.getElementById('folderManageList'),
    folderManageEmpty: document.getElementById('folderManageEmpty'),
    viewToday: document.getElementById('viewToday'),
    viewCalendar: document.getElementById('viewCalendar'),
    viewAccount: document.getElementById('viewAccount'),
    calPrev: document.getElementById('calPrev'),
    calNext: document.getElementById('calNext'),
    calMonth: document.getElementById('calMonth'),
    calWins: document.getElementById('calWins'),
    calLosses: document.getElementById('calLosses'),
    calRest: document.getElementById('calRest'),
    calStreak: document.getElementById('calStreak'),
    calBest: document.getElementById('calBest'),
    calRate: document.getElementById('calRate'),
    calWeekdays: document.getElementById('calWeekdays'),
    calGrid: document.getElementById('calGrid'),
    tabbar: document.getElementById('tabbar'),
    boot: document.getElementById('boot'),
    ptr: document.getElementById('ptr'),
    ptrText: document.getElementById('ptrText'),
    sheet: document.getElementById('sheet'),
    sheetVeil: document.getElementById('sheetVeil'),
    sheetPanel: document.getElementById('sheetPanel'),
    sheetTitle: document.getElementById('sheetTitle'),
    sheetClose: document.getElementById('sheetClose'),
    sheetCancel: document.getElementById('sheetCancel'),
    sheetDelete: document.getElementById('sheetDelete'),
    confirm: document.getElementById('confirm'),
    confirmVeil: document.getElementById('confirmVeil'),
    confirmTitle: document.getElementById('confirmTitle'),
    confirmItem: document.getElementById('confirmItem'),
    confirmNote: document.getElementById('confirmNote'),
    confirmHold: document.getElementById('confirmHold'),
    confirmHoldText: document.getElementById('confirmHoldText'),
    confirmCancel: document.getElementById('confirmCancel'),
    taskForm: document.getElementById('taskForm'),
    fieldTitle: document.getElementById('fieldTitle'),
    fieldWhy: document.getElementById('fieldWhy'),
    fieldTime: document.getElementById('fieldTime'),
    fieldFolder: document.getElementById('fieldFolder'),
    fieldFolderNameRow: document.getElementById('fieldFolderNameRow'),
    fieldFolderName: document.getElementById('fieldFolderName'),
    formError: document.getElementById('formError'),
    labelTitle: document.getElementById('labelTitle'),
    labelWhy: document.getElementById('labelWhy'),
    taskExtras: document.getElementById('taskExtras'),
    toast: document.getElementById('toast'),
    accessGate: document.getElementById('accessGate'),
    accessForm: document.getElementById('accessForm'),
    accessCode: document.getElementById('accessCode'),
    accessError: document.getElementById('accessError'),
    accessSubmit: document.getElementById('accessSubmit'),
    lockBtn: document.getElementById('lockBtn'),
    authGate: document.getElementById('authGate'),
    authTitle: document.getElementById('authTitle'),
    authNote: document.getElementById('authNote'),
    authForm: document.getElementById('authForm'),
    authEmailField: document.getElementById('authEmailField'),
    authEmail: document.getElementById('authEmail'),
    authCode: document.getElementById('authCode'),
    authCodeInput: document.getElementById('authCodeInput'),
    authLinks: document.getElementById('authLinks'),
    authResend: document.getElementById('authResend'),
    authChangeEmail: document.getElementById('authChangeEmail'),
    authError: document.getElementById('authError'),
    authMessage: document.getElementById('authMessage'),
    authSubmit: document.getElementById('authSubmit'),
    authLoading: document.getElementById('authLoading'),
    authFoot: document.getElementById('authFoot'),
    accountAvatar: document.getElementById('accountAvatar'),
    accountEmail: document.getElementById('accountEmail'),
    accountSession: document.getElementById('accountSession'),
    accountStatus: document.getElementById('accountStatus'),
    accountStatusText: document.getElementById('accountStatusText'),
    acctStreak: document.getElementById('acctStreak'),
    acctBest: document.getElementById('acctBest'),
    acctRate: document.getElementById('acctRate'),
    acctCompletion: document.getElementById('acctCompletion'),
    acctDone: document.getElementById('acctDone'),
    acctDays: document.getElementById('acctDays'),
    signOutBtn: document.getElementById('signOutBtn'),
    footStatus: document.getElementById('footStatus')
  };

  var sb = window.AuraSupabase || null;

  var cloud = {
    user: null,
    writeFails: 0,
    saveTimer: 0,
    retryTimer: 0,
    hydrateTimer: 0,
    refreshTimer: 0,
    saving: false,
    dirty: false,
    hydrating: false,
    blocked: false,
    /* A local edit that has not reached the row yet. While it exists the
       mirror holds still, so the edit cannot be overwritten by a read. */
    pendingWrite: false,
    /* Set while a fetched snapshot is being written into local storage, so
       adopting it never schedules an upload of itself. */
    applying: false,
    /* Every local edit bumps this. A read that started before an edit must
       not adopt its snapshot: the row it carries predates the tap. */
    editSeq: 0,
    refreshing: false,
    refreshAgain: false,
    watch: null,
    watchToken: '',
    savePromise: null,
    resolveSave: null
  };

  /* Cloud retries back off instead of giving up: one bad read must never
     switch sync off for the rest of the session. */
  var CLOUD_RETRY_MIN = 4000;
  var CLOUD_RETRY_MAX = 45000;
  var cloudRetryStep = 0;
  var STATE_BACKUP_KEY = 'aura.daily.v3.precloud';

  /* Account gate state: which step is showing, the address the code was sent
     to, and the resend cooldown. Nothing here survives a reload. */
  var authStep = 'email';
  var authAddress = '';
  var authBusy = false;
  var resendTimer = 0;
  /* The project issues codes of its own length (Supabase allows 6 to 10). AURA
     accepts any of them rather than assuming six: a single field takes the
     whole code, so the length can never leave the form stuck. A six-digit
     code verifies itself as soon as it is complete, and the button stays for
     any longer code. */
  var CODE_MIN = 6;
  var CODE_MAX = 10;
  var CODE_AUTO_SUBMIT = 6;
  var autoSubmittedCode = '';
  var RESEND_SECONDS = 30;

  var state = loadState();
  var todayKey = keyOf(new Date());
  var selectedKey = todayKey;
  var view = state.view || 'today';
  var calCursor = (function () {
    var now = new Date();
    return new Date(now.getFullYear(), now.getMonth(), 1);
  })();
  var editMode = false;
  var editingId = null;
  var toastTimer = 0;

  /* Access-code gate configuration. The secret code is NEVER stored or
     compared here: only the verification endpoint URL is configured, and the
     user-entered code is submitted to it over HTTPS. Wire the URL up via the
     <meta name="aura-access-endpoint"> tag, window.AURA_ACCESS_ENDPOINT, or
     the ACCESS_VERIFY_URL constant below. */
  var ACCESS_VERIFY_URL = 'https://vxmonbjokwcsmboblupd.supabase.co/functions/v1/verify-aura-code';
  var ACCESS_STORAGE_KEYS = ['aura.access.unlocked', 'aura.accessUnlocked', 'auraUnlocked'];

  function accessEndpoint() {
    if (window.AURA_ACCESS_ENDPOINT) return String(window.AURA_ACCESS_ENDPOINT).trim();
    var meta = document.querySelector('meta[name="aura-access-endpoint"]');
    if (meta && meta.content) {
      var c = String(meta.content).trim();
      if (c) return c;
    }
    return String(ACCESS_VERIFY_URL || '').trim();
  }

  /* Set the moment a code is accepted, so a browser that refuses storage
     still opens after a successful check instead of looping back to the gate. */
  var unlockedThisLoad = false;

  function isUnlocked() {
    if (unlockedThisLoad) return true;
    try {
      for (var i = 0; i < ACCESS_STORAGE_KEYS.length; i += 1) {
        if (localStorage.getItem(ACCESS_STORAGE_KEYS[i]) === '1') return true;
      }
    } catch (e) {}
    return false;
  }

  function setUnlocked(value) {
    unlockedThisLoad = !!value;
    try {
      for (var i = 0; i < ACCESS_STORAGE_KEYS.length; i += 1) {
        if (value) localStorage.setItem(ACCESS_STORAGE_KEYS[i], '1');
        else localStorage.removeItem(ACCESS_STORAGE_KEYS[i]);
      }
    } catch (e) {}
  }

  function showAccessGate() {
    if (els.accessGate) {
      els.accessGate.hidden = false;
      els.accessGate.setAttribute('aria-hidden', 'false');
    }
    if (els.authGate) {
      els.authGate.hidden = true;
      els.authGate.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('is-auth');
    document.body.classList.add('is-locked');
    if (els.accessCode) {
      window.setTimeout(function () { try { els.accessCode.focus(); } catch (e) {} }, 50);
    }
  }

  function hideAccessGate() {
    if (els.accessGate) {
      els.accessGate.hidden = true;
      els.accessGate.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('is-locked');
  }

  /* ------------------------------ account gate --------------------------- */

  function setAuthError(message) {
    if (!els.authError) return;
    if (message) {
      els.authError.textContent = message;
      els.authError.hidden = false;
    } else {
      els.authError.textContent = '';
      els.authError.hidden = true;
    }
  }

  function setAuthMessage(message) {
    if (!els.authMessage) return;
    if (message) {
      els.authMessage.textContent = message;
      els.authMessage.hidden = false;
    } else {
      els.authMessage.textContent = '';
      els.authMessage.hidden = true;
    }
  }

  function codeValue() {
    if (!els.authCodeInput) return '';
    return String(els.authCodeInput.value || '').replace(/\D/g, '').slice(0, CODE_MAX);
  }

  function setCodeValue(value) {
    if (!els.authCodeInput) return;
    els.authCodeInput.value = String(value || '').replace(/\D/g, '').slice(0, CODE_MAX);
  }

  function focusCode() {
    if (!els.authCodeInput) return;
    try {
      els.authCodeInput.focus();
      els.authCodeInput.select();
    } catch (err) {}
  }

  /* After a rejected code, the caret goes to the end of what is still there:
     a mistyped digit can be fixed, and a longer project code can be finished
     instead of retyped after the automatic attempt at six digits. */
  function focusCodeEnd() {
    if (!els.authCodeInput) return;
    try {
      els.authCodeInput.focus();
      var end = els.authCodeInput.value.length;
      els.authCodeInput.setSelectionRange(end, end);
    } catch (err) {}
  }

  function setAuthBusy(busy, label) {
    if (!els.authSubmit) return;
    els.authSubmit.disabled = !!busy;
    els.authSubmit.textContent = busy
      ? (label || 'Working…')
      : (authStep === 'code' ? 'Verify & continue' : 'Send code');
  }

  function startResendCountdown(seconds) {
    if (resendTimer) window.clearInterval(resendTimer);
    var left = seconds;
    var update = function () {
      if (!els.authResend) return;
      if (left <= 0) {
        window.clearInterval(resendTimer);
        resendTimer = 0;
        els.authResend.disabled = false;
        els.authResend.textContent = 'Resend code';
        return;
      }
      els.authResend.disabled = true;
      els.authResend.textContent = 'Resend in ' + left + 's';
      left -= 1;
    };
    update();
    resendTimer = window.setInterval(update, 1000);
  }

  function setAuthStep(step) {
    authStep = step === 'code' ? 'code' : 'email';
    var inCode = authStep === 'code';

    if (els.authTitle) {
      els.authTitle.hidden = false;
      els.authTitle.textContent = inCode ? 'Enter your code' : 'Enter your email';
    }
    if (els.authNote) {
      /* No period after the address: it reads like part of the email. */
      els.authNote.textContent = inCode
        ? 'We emailed a sign-in code to ' + authAddress
        : 'Your plan, habits and streaks, synced across your devices.';
    }
    if (els.authNote) els.authNote.hidden = false;
    if (els.authEmailField) els.authEmailField.hidden = inCode;
    if (els.authCode) els.authCode.hidden = !inCode;
    if (els.authLinks) els.authLinks.hidden = !inCode;
    if (els.authFoot) {
      els.authFoot.textContent = inCode
        ? 'The code works once. Check spam if it has not arrived.'
        : 'No password. AURA emails you a one-time code.';
    }
    setAuthError('');

    if (inCode) {
      setCodeValue('');
      autoSubmittedCode = '';
      window.setTimeout(focusCode, 60);
      return;
    }

    if (resendTimer) {
      window.clearInterval(resendTimer);
      resendTimer = 0;
    }
    if (els.authResend) {
      els.authResend.disabled = false;
      els.authResend.textContent = 'Resend code';
    }
    window.setTimeout(function () {
      if (!els.authEmail) return;
      try { els.authEmail.focus(); } catch (err) {}
    }, 60);
  }

  /* A complete six-digit code verifies itself. The remembered value stops a
     repeated input event from firing the same request twice, and a value of
     any other length (a longer project code) waits for the button. */
  function maybeAutoSubmitCode(code) {
    if (code.length !== CODE_AUTO_SUBMIT || code === autoSubmittedCode) return;
    if (authBusy) return;
    autoSubmittedCode = code;
    submitCode();
  }

  /* One field, any code length: digits only, spaces or dashes from a pasted
     email are dropped, and a six-digit code submits without a tap. */
  function handleCodeInput(event) {
    var field = event && event.target ? event.target : els.authCodeInput;
    if (!field || field !== els.authCodeInput) return;
    var clean = String(field.value || '').replace(/\D/g, '').slice(0, CODE_MAX);
    if (field.value !== clean) field.value = clean;
    if (clean) setAuthError('');
    if (clean.length !== CODE_AUTO_SUBMIT) autoSubmittedCode = '';
    maybeAutoSubmitCode(clean);
  }

  function handleCodePaste(event) {
    var field = event && event.target ? event.target : null;
    if (!field || field !== els.authCodeInput) return;
    if (!event.clipboardData || !event.clipboardData.getData) return;
    var text = String(event.clipboardData.getData('text') || '');
    var digits = text.replace(/\D/g, '');
    if (!digits) return;
    event.preventDefault();
    setCodeValue(digits);
    setAuthError('');
    maybeAutoSubmitCode(codeValue());
  }

  /* The email step can never appear before the access-code step: a locked
     browser always gets the access gate first, even if something tries to
     open the account gate early. */
  function showAuthGate(step) {
    if (!isUnlocked()) {
      showAccessGate();
      return;
    }
    if (els.authGate) {
      els.authGate.hidden = false;
      els.authGate.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('is-auth');
    if (els.authForm) els.authForm.hidden = false;
    if (els.authLoading) els.authLoading.hidden = true;
    if (els.authFoot) els.authFoot.hidden = false;
    if (!step || step === 'email') authAddress = '';
    setAuthMessage('');
    setAuthStep(step || 'email');
    setAuthBusy(false);
  }

  function showAuthChecking(label) {
    if (!isUnlocked()) {
      showAccessGate();
      return;
    }
    var text = label || 'Checking your session…';
    if (els.authGate) {
      els.authGate.hidden = false;
      els.authGate.setAttribute('aria-hidden', 'false');
    }
    document.body.classList.add('is-auth');
    if (els.authForm) els.authForm.hidden = true;
    if (els.authLinks) els.authLinks.hidden = true;
    if (els.authCode) els.authCode.hidden = true;
    if (els.authTitle) {
      els.authTitle.hidden = true;
      els.authTitle.textContent = '';
    }
    if (els.authNote) els.authNote.hidden = true;
    if (els.authLoading) {
      els.authLoading.hidden = false;
      var loadingSpan = els.authLoading.lastElementChild;
      if (loadingSpan) loadingSpan.textContent = text;
    }
    if (els.authFoot) els.authFoot.hidden = true;
    setAuthError('');
    setAuthMessage('');
  }

  function hideAuthGate() {
    if (els.authGate) {
      els.authGate.hidden = true;
      els.authGate.setAttribute('aria-hidden', 'true');
    }
    document.body.classList.remove('is-auth');
  }

  /* Every failure is translated into AURA's own words. Raw backend text is
     never shown, which also keeps the account provider out of the UI. */
  function mapAuthError(err, step) {
    var raw = String((err && err.message) || '');
    var text = raw.toLowerCase();
    var code = String((err && err.code) || '').toLowerCase();
    var status = Number(err && err.status) || 0;

    if (status === 429 || text.indexOf('rate limit') !== -1 || text.indexOf('too many') !== -1) {
      return 'Too many attempts. Wait a minute, then try again.';
    }
    if (!status || status >= 500) {
      return 'AURA can’t reach your account right now. Check your connection and try again.';
    }
    if (code === 'otp_expired' || text.indexOf('expired') !== -1) {
      return 'That code has expired. Tap Resend code to get a new one.';
    }
    if (text.indexOf('signups not allowed') !== -1 ||
      (text.indexOf('signup') !== -1 && text.indexOf('disabled') !== -1)) {
      return 'New AURA accounts are paused right now.';
    }
    if (code === 'validation_failed' || text.indexOf('invalid email') !== -1 ||
      text.indexOf('unable to validate email') !== -1) {
      return 'Enter a valid email address.';
    }
    if (step === 'code') {
      return 'That code is not right. Check the email and try again.';
    }
    return 'AURA could not send the code. Try again in a moment.';
  }

  function validEmail(value) {
    return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(value || '').trim());
  }

  /* Step 1: ask for a code. Step 2: the code is the only way in. */
  async function handleAuthSubmit(event) {
    if (event) event.preventDefault();
    if (authBusy) return;
    if (authStep === 'code') {
      submitCode();
      return;
    }

    var email = String((els.authEmail && els.authEmail.value) || '').trim().toLowerCase();
    setAuthError('');
    setAuthMessage('');

    if (!validEmail(email)) {
      setAuthError('Enter a valid email address.');
      return;
    }
    if (!sb || !sb.configured() || typeof sb.sendCode !== 'function') {
      setAuthError('AURA accounts are unavailable right now. Reload and try again.');
      return;
    }

    authBusy = true;
    setAuthBusy(true, 'Sending…');
    try {
      await sb.sendCode(email);
      authAddress = email;
      setAuthStep('code');
      setAuthMessage('Code sent to ' + email);
      startResendCountdown(RESEND_SECONDS);
    } catch (err) {
      setAuthError(mapAuthError(err, 'email'));
    } finally {
      authBusy = false;
      setAuthBusy(false);
    }
  }

  async function submitCode() {
    if (authBusy) return;
    var code = codeValue();
    setAuthError('');

    if (code.length < CODE_MIN) {
      setAuthError('Enter the full code from the email.');
      focusCode();
      return;
    }
    if (!sb || typeof sb.verifyCode !== 'function') {
      setAuthError('AURA accounts are unavailable right now. Reload and try again.');
      return;
    }

    authBusy = true;
    setAuthBusy(true, 'Verifying…');
    try {
      var session = await sb.verifyCode(authAddress, code);
      /* Only now does a session exist, and only now does AURA open. */
      await onSignedIn(session);
    } catch (err) {
      setAuthError(mapAuthError(err, 'code'));
      /* A wrong code stays in the field so one digit can be corrected, and a
         six-digit automatic attempt never strands a longer project code. */
      autoSubmittedCode = '';
      focusCodeEnd();
    } finally {
      authBusy = false;
      setAuthBusy(false);
    }
  }

  async function handleResend() {
    if (authBusy || !authAddress) return;
    if (resendTimer) {
      window.clearInterval(resendTimer);
      resendTimer = 0;
    }
    if (!sb || typeof sb.sendCode !== 'function') {
      setAuthError('AURA accounts are unavailable right now. Reload and try again.');
      return;
    }

    setAuthError('');
    setAuthMessage('');
    authBusy = true;
    if (els.authResend) els.authResend.disabled = true;
    try {
      await sb.sendCode(authAddress);
      setAuthMessage('A new code is on its way.');
      setCodeValue('');
      autoSubmittedCode = '';
      focusCode();
      startResendCountdown(RESEND_SECONDS);
    } catch (err) {
      setAuthError(mapAuthError(err, 'email'));
      if (els.authResend) els.authResend.disabled = false;
    } finally {
      authBusy = false;
    }
  }

  function handleChangeEmail() {
    authAddress = '';
    if (els.authEmail) els.authEmail.value = '';
    setAuthMessage('');
    setAuthStep('email');
    setAuthBusy(false);
  }

  async function afterUnlock() {
    hideAccessGate();

    /* No account service, no way to verify, no workspace: the gate holds and
       says why instead of quietly letting the app through. */
    if (!sb || !sb.configured()) {
      showAuthGate('email');
      setAuthError('AURA accounts are unavailable right now. Reload in a moment.');
      return;
    }

    showAuthChecking('Checking your session…');
    var session = null;
    try {
      session = await sb.getSession();
    } catch (err) {
      session = null;
    }

    if (session && session.user) {
      cloud.user = session.user;
      updateAccountUI();
      setSyncStatus('Syncing…', 'saving');
      showAuthChecking('Loading from cloud');
      /* hydrateCloudState keeps its own retry/status handling, so a failed
         read never blocks the workspace or pretending the session is empty. */
      await hydrateCloudState(cloud.user);
      hideAuthGate();
      return;
    }

    showAuthGate('email');
  }

  function setAccessError(msg) {
    if (!els.accessError) return;
    if (msg) {
      els.accessError.textContent = msg;
      els.accessError.hidden = false;
    } else {
      els.accessError.textContent = '';
      els.accessError.hidden = true;
    }
  }

  async function verifyAccessCode(code) {
    var url = accessEndpoint();
    if (!url) {
      throw new Error('Access verification endpoint is not configured.');
    }
    var response = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ code: code })
    });
    if (!response.ok) throw new Error('Verification request failed.');
    var data = await response.json().catch(function () { return {}; });
    return !!(data && data.valid === true);
  }

  function handleAccessSubmit(event) {
    if (event) event.preventDefault();
    var code = els.accessCode ? String(els.accessCode.value || '').trim() : '';
    if (!code) { setAccessError('Enter an access code.'); return; }
    setAccessError('');
    if (els.accessSubmit) {
      els.accessSubmit.disabled = true;
      els.accessSubmit.textContent = 'Checking…';
    }
    verifyAccessCode(code)
      .then(function (valid) {
        if (valid) {
          setUnlocked(true);
          if (els.accessCode) els.accessCode.value = '';
          afterUnlock();
          toast('Unlocked');
        } else {
          setAccessError('Invalid or expired access code.');
        }
      })
      .catch(function (err) {
        setAccessError((err && err.message) ? err.message : 'Verification failed.');
      })
      .finally(function () {
        if (els.accessSubmit) {
          els.accessSubmit.disabled = false;
          els.accessSubmit.textContent = 'Unlock';
        }
      });
  }

  function lockApp() {
    setUnlocked(false);
    if (els.accessCode) els.accessCode.value = '';
    setAccessError('');
    showAccessGate();
  }

  /* ------------------------------- helpers ------------------------------- */

  function uid() {
    return 't' + Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
  }

  function pad(n) {
    return n < 10 ? '0' + n : String(n);
  }

  function keyOf(date) {
    var d = new Date(date);
    return d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
  }

  function fromKey(key) {
    var parts = String(key).split('-');
    return new Date(Number(parts[0]), Number(parts[1]) - 1, Number(parts[2]));
  }

  function shiftKey(key, days) {
    var d = fromKey(key);
    d.setDate(d.getDate() + days);
    return keyOf(d);
  }

  function trimText(value, max) {
    return String(value == null ? '' : value).replace(/\s+/g, ' ').trim().slice(0, max);
  }

  function normalizeTime(value) {
    var t = String(value == null ? '' : value).trim();
    return /^([01][0-9]|2[0-3]):[0-5][0-9]$/.test(t) ? t : '';
  }

  function clampDays(value) {
    var n = parseInt(value, 10);
    if (!n || n < MIN_DAYS) n = 7;
    return Math.min(MAX_DAYS, Math.max(MIN_DAYS, n));
  }

  function validDateKey(value) {
    return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
  }

  function shortDate(key) {
    if (!key) return '—';
    var d = fromKey(key);
    var opts = { month: 'short', day: 'numeric' };
    if (d.getFullYear() !== new Date().getFullYear()) opts.year = 'numeric';
    return d.toLocaleDateString(undefined, opts);
  }

  function makeEl(tag, cls, text) {
    var node = document.createElement(tag);
    if (cls) node.className = cls;
    if (text != null) node.textContent = text;
    return node;
  }

  /* Direction of the first strong character, so a Hebrew card lays out RTL
     and an English one lays out LTR — mirrors dir="auto" for container order. */
  var RTL_CHAR = /[\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;
  var STRONG_CHAR = /[A-Za-z\u0590-\u08FF\uFB1D-\uFDFF\uFE70-\uFEFF]/;

  function textDir(text) {
    var strong = String(text || '').match(STRONG_CHAR);
    return strong && RTL_CHAR.test(strong[0]) ? 'rtl' : 'ltr';
  }

  /* A short, stable fingerprint for titles that carry no letters or digits
     (emoji-only names, for example), so every habit still owns a real key
     instead of collapsing into the empty string. */
  function streakKeyHash(text) {
    var hash = 0;
    for (var i = 0; i < text.length; i += 1) {
      hash = (hash * 31 + text.charCodeAt(i)) | 0;
    }
    return (hash >>> 0).toString(36);
  }

  /* A habit keeps a stable key across renames, so its streak follows the
     routine itself instead of a raw record id. The key keeps every script's
     letters and digits (Hebrew, Arabic, Cyrillic, …), not just ASCII: a
     Hebrew habit must never collapse to an empty key, or its run resets the
     moment the record id changes. */
  function streakKeyFor(title) {
    var text = String(title == null ? '' : title);
    if (text.normalize) text = text.normalize('NFKC');
    var key = text
      .toLowerCase()
      .replace(/[^\p{L}\p{N}]+/gu, '-')
      .replace(/^-+|-+$/g, '');
    /* Slice by code point, so a surrogate pair is never cut in half. */
    key = Array.from(key).slice(0, 60).join('');
    return key || 'h-' + streakKeyHash(text.trim());
  }

  function taskKey(task) {
    return (task && task.key) || streakKeyFor(task && task.title);
  }

  /* -------------------------------- seed --------------------------------- */

  function seedTasks() {
    var now = Date.now();
    var today = keyOf(new Date(now));
    function task(title, why, time, recurring) {
      return {
        id: uid(), title: title, why: why, time: time, recurring: recurring,
        createdAt: now, date: recurring ? '' : today
      };
    }
    return [
      task('Morning workout', 'Builds discipline and stamina — starts the day strong', '06:30', false),
      task('Deep work — 90 minutes', 'Sharpens focus and compounds skill', '09:00', false),
      task('Read 20 pages', 'Feeds the mind and quiets the noise', '21:30', false),
      task('10,000 steps', 'Movement is the base layer of energy', '', true),
      task('2L water', 'Keeps energy steady from morning to night', '', true),
      task('No screens after 23:00', 'Protects sleep — tomorrow starts tonight', '23:00', true)
    ];
  }

  function seedPrograms() {
    return [
      {
        id: uid(),
        title: 'Morning Protocol',
        why: 'Win the first hour and the rest of the day follows.',
        duration: 21,
        items: ['Wake at 06:00', '10 min sunlight', 'Cold shower', 'Journal 5 min'],
        startedAt: null
      },
      {
        id: uid(),
        title: 'Strength Base',
        why: 'A stronger body raises the ceiling on everything else.',
        duration: 28,
        items: ['Train 45 min', 'Protein 150g', '8,000 steps'],
        startedAt: null
      },
      {
        id: uid(),
        title: 'Focus Reset',
        why: 'Rebuild attention span after a scattered season.',
        duration: 14,
        items: ['90 min deep work', 'No phone first hour', 'Read 20 pages'],
        startedAt: null
      }
    ];
  }

  function seedState() {
    return {
      v: 3,
      view: 'today',
      tasks: seedTasks(),
      folders: [],
      days: {},
      restDays: {},
      programs: seedPrograms(),
      /* Legacy workout records from older builds are kept as-is, but AURA no
         longer has a workout surface; new accounts start with none. */
      workouts: [],
      focus: {
        active: false,
        targets: []
      }
    };
  }

  /* ------------------------------- storage ------------------------------- */

  function normalizeTask(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var title = trimText(raw.title, MAX_TITLE);
    if (!title) return null;
    var recurring = !!raw.recurring;
    /* A one-day task belongs to the date it was created for. Tasks saved by
       older builds carried no date, so they enter today once instead of
       silently rolling forward with every render. */
    var date = validDateKey(raw.date) || keyOf(new Date());
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      title: title,
      why: trimText(raw.why, MAX_WHY),
      time: normalizeTime(raw.time),
      recurring: recurring,
      /* Habits are managed automatically: `habitActive` hides a missed habit
         without deleting its record, and `habitSince` keeps a brand-new habit
         from being judged on days before it existed. */
      habitActive: recurring ? raw.habitActive !== false : true,
      habitSince: recurring ? validDateKey(raw.habitSince) : null,
      habitPausedAt: recurring ? validDateKey(raw.habitPausedAt) : null,
      autoHabit: !!raw.autoHabit,
      createdAt: Number(raw.createdAt) || Date.now(),
      date: recurring ? '' : date,
      key: trimText(raw.key, 80) || streakKeyFor(title),
      programId: typeof raw.programId === 'string' ? raw.programId : '',
      programItem: trimText(raw.programItem, MAX_TITLE),
      folderId: typeof raw.folderId === 'string' ? raw.folderId : ''
    };
  }

  /* A day keeps its own frozen copy of what was scheduled, so adding, editing
     or deleting a task later can never rewrite a day that already happened. */
  function normalizeDayItem(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var title = trimText(raw.title, MAX_TITLE);
    if (!title) return null;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      title: title,
      why: trimText(raw.why, MAX_WHY),
      time: normalizeTime(raw.time),
      recurring: !!raw.recurring,
      habitActive: raw.habitActive !== false,
      autoHabit: !!raw.autoHabit,
      habitPausedAt: validDateKey(raw.habitPausedAt),
      key: trimText(raw.key, 80) || streakKeyFor(title),
      programId: typeof raw.programId === 'string' ? raw.programId : '',
      programItem: trimText(raw.programItem, MAX_TITLE),
      programTitle: trimText(raw.programTitle, MAX_TITLE),
      folderId: typeof raw.folderId === 'string' ? raw.folderId : ''
    };
  }

  /* Folders are a light, account-wide grouping: a title, an order (the array
     itself) and whether the list inside is folded away. */
  function normalizeFolder(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var title = trimText(raw.title || raw.name, MAX_TITLE);
    if (!title) return null;
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      title: title,
      collapsed: !!raw.collapsed
    };
  }

  function normalizeProgram(raw) {
    if (!raw || typeof raw !== 'object') return null;
    var title = trimText(raw.title, MAX_TITLE);
    if (!title) return null;
    var items = [];
    if (Array.isArray(raw.items)) {
      for (var i = 0; i < raw.items.length && items.length < MAX_ITEMS; i++) {
        var text = trimText(raw.items[i], MAX_TITLE);
        if (text) items.push(text);
      }
    }
    return {
      id: typeof raw.id === 'string' && raw.id ? raw.id : uid(),
      title: title,
      why: trimText(raw.why, MAX_WHY),
      duration: clampDays(raw.duration),
      items: items,
      startedAt: /^\d{4}-\d{2}-\d{2}$/.test(raw.startedAt) ? raw.startedAt : null
    };
  }

  function normalizeState(raw) {
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.tasks)) return null;

    /* The folder array is the folder order. Unknown or duplicate ids are
       repaired here, never trusted into a render. */
    var folders = [];
    var folderIds = {};
    if (Array.isArray(raw.folders)) {
      raw.folders.forEach(function (item) {
        var folder = normalizeFolder(item);
        if (!folder) return;
        if (folderIds[folder.id]) folder.id = uid();
        folderIds[folder.id] = true;
        folders.push(folder);
      });
    }

    var tasks = [];
    var seen = {};
    raw.tasks.forEach(function (item) {
      var task = normalizeTask(item);
      if (!task) return;
      if (seen[task.id]) task.id = uid();
      seen[task.id] = true;
      /* A folder link that points nowhere (or a program item, which is owned
         by its track) simply falls back to the ungrouped list. */
      if (task.programId || (task.folderId && !folderIds[task.folderId])) {
        task.folderId = '';
      }
      tasks.push(task);
    });

    var programs = [];
    if (Array.isArray(raw.programs)) {
      raw.programs.forEach(function (item) {
        var pg = normalizeProgram(item);
        if (pg) programs.push(pg);
      });
    } else {
      programs = seedPrograms();
    }

    /* Workouts were retired with the studio. Their records stay untouched in
       storage so an older build (or a later restore) still has them. */
    var workouts = Array.isArray(raw.workouts) ? raw.workouts : [];

    /* A link to a program that no longer exists would lock an orphaned task,
       so drop the link (the task itself stays) instead of carrying it on. */
    var programIds = {};
    programs.forEach(function (pg) { programIds[pg.id] = true; });
    tasks.forEach(function (task) {
      if (task.programId && !programIds[task.programId]) {
        task.programId = '';
        task.programItem = '';
      }
    });

    var days = {};
    if (raw.days && typeof raw.days === 'object') {
      Object.keys(raw.days).forEach(function (key) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
        var record = raw.days[key];
        if (!record || typeof record !== 'object' || !Array.isArray(record.items)) return;
        var items = [];
        var ids = {};
        record.items.forEach(function (rawItem) {
          var item = normalizeDayItem(rawItem);
          if (!item) return;
          if (ids[item.id]) item.id = uid();
          ids[item.id] = true;
          if (item.programId || (item.folderId && !folderIds[item.folderId])) {
            item.folderId = '';
          }
          items.push(item);
        });
        var done = [];
        if (Array.isArray(record.done)) {
          record.done.forEach(function (id) {
            if (typeof id === 'string' && ids[id] && done.indexOf(id) === -1) done.push(id);
          });
        }
        days[key] = { items: items, done: done };
      });
    }

    /* Older builds only stored the completed ids. Rebuild a best-effort
       snapshot for each of those days from the tasks that existed then, so no
       logged tick disappears in the upgrade. */
    if (!Object.keys(days).length && raw.history && typeof raw.history === 'object') {
      function coversThen(task, key) {
        if (!task.programId) return true;
        for (var i = 0; i < programs.length; i += 1) {
          var pg = programs[i];
          if (pg.id !== task.programId) continue;
          if (!pg.startedAt) return false;
          return key >= pg.startedAt && key <= shiftKey(pg.startedAt, pg.duration - 1);
        }
        return false;
      }

      Object.keys(raw.history).forEach(function (key) {
        if (!/^\d{4}-\d{2}-\d{2}$/.test(key)) return;
        var logged = raw.history[key];
        if (!Array.isArray(logged) || !logged.length) return;
        var end = fromKey(key).getTime() + 86399999;
        var byId = {};
        var items = [];
        tasks.forEach(function (task) {
          if (task.createdAt > end || !coversThen(task, key)) return;
          var item = {
            id: task.id,
            title: task.title,
            why: task.why,
            time: task.time,
            recurring: !!task.recurring,
            habitActive: task.habitActive !== false,
            autoHabit: !!task.autoHabit,
            key: taskKey(task),
            programId: task.programId,
            programItem: task.programItem,
            programTitle: '',
            folderId: task.folderId || ''
          };
          byId[item.id] = true;
          items.push(item);
        });
        var done = logged.filter(function (id) { return typeof id === 'string' && byId[id]; });
        if (items.length) days[key] = { items: items, done: done };
      });
    }

    /* Superfocus stores the ids of the tasks it keeps sharp. A single task
       picked by the old timer build is carried over as one target. */
    var focusRaw = raw.focus && typeof raw.focus === 'object' ? raw.focus : {};
    var focusTargets = [];
    if (Array.isArray(focusRaw.targets)) {
      focusRaw.targets.forEach(function (id) {
        if (typeof id === 'string' && id && focusTargets.indexOf(id) === -1) {
          focusTargets.push(id);
        }
      });
    } else if (typeof focusRaw.taskId === 'string' && focusRaw.taskId) {
      focusTargets.push('task:' + focusRaw.taskId);
    }

    /* Rest days are deliberate recovery dates. They carry no verdict, so
       they are stored separately from the day records. */
    var restDays = {};
    if (raw.restDays && typeof raw.restDays === 'object') {
      Object.keys(raw.restDays).forEach(function (key) {
        if (/^\d{4}-\d{2}-\d{2}$/.test(key) && raw.restDays[key]) restDays[key] = true;
      });
    }

    return {
      v: 3,
      /* A view saved by a retired tab (programs, workouts, challenges) lands
         back on Today instead of opening a screen that no longer exists. */
      view: raw.view === 'calendar' || raw.view === 'account'
        ? raw.view
        : 'today',
      tasks: tasks,
      folders: folders,
      days: days,
      restDays: restDays,
      programs: programs,
      workouts: workouts,
      focus: {
        active: !!focusRaw.active && focusTargets.length > 0,
        targets: focusTargets
      }
    };
  }

  function loadState() {
    function parse(key) {
      try {
        return JSON.parse(window.localStorage.getItem(key) || 'null');
      } catch (err) {
        return null;
      }
    }

    var raw = parse(STORAGE_KEY);
    if (!raw || typeof raw !== 'object' || !Array.isArray(raw.tasks)) {
      for (var i = 0; i < LEGACY_KEYS.length; i += 1) {
        var legacy = parse(LEGACY_KEYS[i]);
        if (legacy && Array.isArray(legacy.tasks)) {
          raw = legacy;
          break;
        }
      }
    }

    return normalizeState(raw) || seedState();
  }

  var saveWarned = false;

  /* Writes the current state to this device only. Used both by save() and by
     a snapshot arriving from the cloud (which must never echo back up). */
  function persistLocal() {
    var payload;
    try {
      payload = JSON.stringify(state);
      window.localStorage.setItem(STORAGE_KEY, payload);
      if (window.localStorage.getItem(STORAGE_KEY) !== payload) {
        throw new Error('storage write did not stick');
      }
    } catch (err) {
      /* Private mode or quota: the session still works, but say so once. */
      if (!saveWarned && els.toast) {
        saveWarned = true;
        toast('This device isn’t saving progress');
      }
    }
  }

  function save() {
    persistLocal();
    /* Stamp the edit before any read can be compared against it. */
    cloud.editSeq += 1;

    /* Local storage stays the instant, offline fallback. The cloud copy is
       debounced so a burst of ticks becomes one upsert. */
    if (!cloud.hydrating && !cloud.applying && cloud.user) scheduleCloudSave();
  }

  /* --------------------------- cloud sync -------------------------------- */

  function setSyncStatus(text, stateName) {
    if (!els.accountStatusText) return;
    els.accountStatusText.textContent = text;
    if (els.accountStatus) {
      els.accountStatus.dataset.state = stateName || 'idle';
    }
  }

  /* Lifetime numbers for the Account tab. Only days that actually carried
     work are counted: rest days and empty days never enter the win rate or
     the completion figure, exactly as the Calendar treats them. */
  function accountStats() {
    var stats = { wins: 0, losses: 0, rests: 0, done: 0, planned: 0, days: 0 };
    var keys = Object.keys(state.days || {}).concat(Object.keys(state.restDays || {})).sort();
    if (!keys.length) return stats;

    for (var key = keys[0]; key <= todayKey; key = shiftKey(key, 1)) {
      var mark = dayTally(key);
      if (mark === 'rest') {
        stats.rests += 1;
        continue;
      }
      if (mark === 'empty') continue;
      var result = dayResult(key);
      stats.days += 1;
      stats.done += result.done;
      stats.planned += result.total;
      /* Today is still open, so it only ever counts as a win. Treating a
         half-finished today as a loss would drag the win rate down every
         morning — the same reason the streak walk skips it. */
      if (mark === 'win') stats.wins += 1;
      else if (key !== todayKey) stats.losses += 1;
    }
    return stats;
  }

  function renderAccount() {
    if (!els.viewAccount) return;
    /* The walk over every tracked day is only worth doing for a page that is
       on screen; opening the tab renders it through renderAll. */
    if (view !== 'account') return;
    var streaks = winStreaks();
    var stats = accountStats();
    var decided = stats.wins + stats.losses;
    var rate = decided ? Math.round((stats.wins / decided) * 100) : null;
    var completion = stats.planned ? Math.round((stats.done / stats.planned) * 100) : null;

    if (els.acctStreak) els.acctStreak.textContent = String(streaks.current);
    if (els.acctBest) els.acctBest.textContent = String(streaks.best);
    if (els.acctRate) els.acctRate.textContent = rate === null ? '—' : rate + '%';
    if (els.acctCompletion) els.acctCompletion.textContent = completion === null ? '—' : completion + '%';
    if (els.acctDone) els.acctDone.textContent = String(stats.done);
    if (els.acctDays) els.acctDays.textContent = String(stats.days);
  }

  function updateAccountUI() {
    var signedIn = !!cloud.user;
    if (els.footStatus) {
      els.footStatus.innerHTML = signedIn
        ? '<span class="dot-live" aria-hidden="true"></span> Saved to your account'
        : '<span class="dot-live" aria-hidden="true"></span> Saved on this device';
    }
    var email = signedIn ? String(cloud.user.email || 'Signed in') : 'Not signed in';
    if (els.accountEmail) els.accountEmail.textContent = email;
    if (els.accountAvatar) els.accountAvatar.textContent = (email.charAt(0) || 'A').toUpperCase();
    if (els.accountSession) {
      els.accountSession.textContent = signedIn
        ? 'Signed in with a one-time email code'
        : 'Signed out';
    }
    if (!signedIn) setSyncStatus('Saved on this device', 'idle');
    renderAccount();
  }

  function scheduleCloudSave() {
    if (!cloud.user || !sb || cloud.blocked) return;
    /* Claim the screen at the moment of the edit, not when the debounce
       fires: a Realtime read arriving during the gap must see a pending
       write and stand still instead of restoring the pre-tap row. */
    cloud.pendingWrite = true;
    if (cloud.saveTimer) window.clearTimeout(cloud.saveTimer);
    setSyncStatus('Saving…', 'saving');
    cloud.saveTimer = window.setTimeout(function () {
      cloud.saveTimer = 0;
      flushCloudSave();
    }, 1200);
  }

  async function flushCloudSave(options) {
    if (!cloud.user || !sb || cloud.blocked) return;
    if (cloud.saving) {
      cloud.dirty = true;
      return cloud.savePromise;
    }
    if (cloud.saveTimer) {
      window.clearTimeout(cloud.saveTimer);
      cloud.saveTimer = 0;
    }

    cloud.saving = true;
    cloud.dirty = false;
    cloud.pendingWrite = true;
    cloud.savePromise = new Promise(function (resolve) { cloud.resolveSave = resolve; });
    var snapshot = JSON.parse(JSON.stringify(state));
    var snapshotSeq = cloud.editSeq;
    try {
      await sb.saveState(cloud.user.id, snapshot, options);
      /* A tick made while this write was in flight is not in the snapshot:
         keep the row on hold until the follow-up write carries it. */
      cloud.pendingWrite = cloud.editSeq !== snapshotSeq;
      if (cloud.pendingWrite) cloud.dirty = true;
      cloud.writeFails = 0;
      setSyncStatus('Synced to cloud', 'synced');
    } catch (err) {
      cloud.dirty = true;
      cloud.writeFails = (cloud.writeFails || 0) + 1;
      setSyncStatus('Saved locally · retrying', 'error');
      /* A write the account keeps refusing (expired rights, a changed schema)
         must not freeze the mirror forever: after a few tries the row leads
         again, and the next read puts this device back on it. */
      if (cloud.writeFails >= 5) {
        cloud.writeFails = 0;
        cloud.pendingWrite = false;
        cloud.dirty = false;
        scheduleCloudRefresh(1000);
      }
      if (cloud.retryTimer) window.clearTimeout(cloud.retryTimer);
      cloud.retryTimer = window.setTimeout(function () {
        cloud.retryTimer = 0;
        flushCloudSave();
      }, 15000);
    } finally {
      cloud.saving = false;
      if (cloud.resolveSave) {
        var resolve = cloud.resolveSave;
        cloud.resolveSave = null;
        cloud.savePromise = null;
        resolve();
      }
      if (cloud.dirty && !cloud.retryTimer) scheduleCloudSave();
    }
  }

  /* The row is the account's truth, so nothing is merged: a snapshot either
     matches this device or replaces it. A task deleted on one device must
     stay deleted on the others instead of being resurrected by a stale copy. */
  function canonical(value) {
    if (Array.isArray(value)) {
      return '[' + value.map(canonical).join(',') + ']';
    }
    if (value && typeof value === 'object') {
      var keys = Object.keys(value).sort();
      var parts = [];
      for (var i = 0; i < keys.length; i += 1) {
        parts.push(JSON.stringify(keys[i]) + ':' + canonical(value[keys[i]]));
      }
      return '{' + parts.join(',') + '}';
    }
    return JSON.stringify(value === undefined ? null : value);
  }

  /* jsonb does not keep the key order it was given, so the comparison runs on
     a canonical form and a round-trip that changes nothing changes nothing
     on screen either. */
  function sameState(a, b) {
    try {
      var left = normalizeState(a);
      var right = normalizeState(b);
      if (!left || !right) return false;
      /* Which tab is open is this device's own choice, not the account's. */
      delete left.view;
      delete right.view;
      return canonical(left) === canonical(right);
    } catch (err) {
      return false;
    }
  }

  /* Replace this device's copy with the account's snapshot, exactly — the
     local write is deliberate and must not schedule an upload of itself. */
  function adoptCloudState(snapshot) {
    var next = normalizeState(snapshot) || freshAccountState();
    /* The account holds the work; the open tab stays where this device put
       it, so a change on the phone never yanks the laptop off its screen. */
    next.view = view;
    cloud.applying = true;
    state = next;
    view = state.view;
    persistLocal();
    cloud.applying = false;
    renderAll();
    updateAccountUI();
  }

  function readStateOwner() {
    try { return window.localStorage.getItem(STATE_OWNER_KEY) || ''; } catch (err) { return ''; }
  }

  function writeStateOwner(userId) {
    try {
      if (userId) window.localStorage.setItem(STATE_OWNER_KEY, userId);
      else window.localStorage.removeItem(STATE_OWNER_KEY);
    } catch (err) {}
  }

  /* A brand-new account starts from AURA's own starting state, never from
     whatever copy happens to sit in this browser. */
  function freshAccountState() {
    var fresh = seedState();
    fresh.view = 'today';
    return fresh;
  }

  /* Replaced local work is kept aside rather than deleted out of sight. */
  function stashLocalState() {
    try {
      var raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      window.localStorage.setItem(STATE_BACKUP_KEY, raw);
    } catch (err) {}
  }

  function clearCloudRetry() {
    if (cloud.hydrateTimer) window.clearTimeout(cloud.hydrateTimer);
    cloud.hydrateTimer = 0;
  }

  /* One failed read used to switch cloud sync off for the rest of the session,
     which left the account stuck on "saved locally" until a reload. A retry
     keeps it moving: 4s, 8s, 16s … capped, and it stops as soon as the read
     lands or the user signs out. */
  function scheduleCloudRetry() {
    if (!cloud.user || cloud.hydrateTimer) return;
    var delay = Math.min(CLOUD_RETRY_MAX, CLOUD_RETRY_MIN * Math.pow(2, cloudRetryStep));
    cloudRetryStep += 1;
    cloud.hydrateTimer = window.setTimeout(function () {
      cloud.hydrateTimer = 0;
      if (cloud.user) hydrateCloudState(cloud.user);
    }, delay);
  }

  /* Back online, or back in the tab: pick sync straight back up. */
  function retryCloudNow() {
    if (!cloud.user || !sb) return;
    if (cloud.blocked) {
      clearCloudRetry();
      hydrateCloudState(cloud.user);
      return;
    }
    syncCloudNow(0);
  }

  /* --------------------------- live mirror -------------------------------- */

  /* Re-read the row shortly after something says it may have changed. Reads
     are grouped, so focus + a realtime event + a repaint become one request. */
  function scheduleCloudRefresh(delay) {
    if (!cloud.user || !sb) return;
    if (cloud.refreshTimer) window.clearTimeout(cloud.refreshTimer);
    cloud.refreshTimer = window.setTimeout(function () {
      cloud.refreshTimer = 0;
      refreshCloudState();
    }, typeof delay === 'number' ? delay : 300);
  }

  /* A local edit that has not landed owns the screen until it does, so a read
     can never replace it mid-flight. Everything else adopts the row as is. */
  function localWritePending() {
    return !!(cloud.saving || cloud.dirty || cloud.pendingWrite);
  }

  async function refreshCloudState() {
    var user = cloud.user;
    if (!user || !sb) return;
    if (cloud.hydrating) return;
    if (cloud.refreshing) {
      cloud.refreshAgain = true;
      return;
    }
    if (localWritePending()) {
      if (cloud.dirty && !cloud.saveTimer) flushCloudSave();
      return;
    }

    cloud.refreshing = true;
    var readSeq = cloud.editSeq;
    try {
      var row = await sb.loadState(user.id);
      /* Signed out, switched account, or a local edit arrived meanwhile. A
         read that began before a tap carries the pre-tap row, so it is
         dropped rather than allowed to flip the tick back. */
      if (cloud.user !== user || localWritePending()) return;
      if (cloud.editSeq !== readSeq) return;
      var snapshot = row && row.state_json ? row.state_json : null;
      if (!snapshot) return;

      if (!sameState(snapshot, state)) {
        adoptCloudState(snapshot);
      }
      if (cloud.blocked) {
        cloud.blocked = false;
        cloudRetryStep = 0;
        clearCloudRetry();
      }
      setSyncStatus('Synced to cloud', 'synced');
    } catch (err) {
      /* Best effort — the retry ladder and the next focus try again. */
    } finally {
      cloud.refreshing = false;
      if (cloud.refreshAgain) {
        cloud.refreshAgain = false;
        scheduleCloudRefresh(150);
      }
    }
  }

  /* Focus, visibility, pageshow and online all come through here. */
  function syncCloudNow(delay) {
    if (!cloud.user || !sb) return;
    refreshWatchToken();
    if (localWritePending()) {
      if (!cloud.saveTimer) flushCloudSave();
      return;
    }
    scheduleCloudRefresh(typeof delay === 'number' ? delay : 0);
  }

  function stopRealtimeWatch() {
    if (cloud.watch && typeof cloud.watch.close === 'function') cloud.watch.close();
    cloud.watch = null;
    cloud.watchToken = '';
  }

  /* Live row changes, on top of the focus/visibility re-read below. If the
     socket never connects the app still mirrors on the next focus. */
  function startRealtimeWatch() {
    stopRealtimeWatch();
    if (!cloud.user || !sb || typeof sb.watchState !== 'function') return;
    var user = cloud.user;
    cloud.watch = sb.watchState(user.id, function () {
      if (cloud.user !== user) return;
      scheduleCloudRefresh(200);
    });
    var live = typeof sb.readSession === 'function' ? sb.readSession() : null;
    cloud.watchToken = live && live.access_token ? live.access_token : '';
  }

  /* The socket carries the token it joined with, and a long-lived tab can
     outlive it. When a read has refreshed the session, reconnect so live
     changes keep flowing instead of waiting for the next focus. */
  function refreshWatchToken() {
    if (!cloud.watch || typeof cloud.watch.reconnect !== 'function') return;
    var live = typeof sb.readSession === 'function' ? sb.readSession() : null;
    var token = live && live.access_token ? live.access_token : '';
    if (!token || token === cloud.watchToken) return;
    cloud.watchToken = token;
    cloud.watch.reconnect();
  }

  async function hydrateCloudState(user) {
    if (!user || !user.id || !sb) return;
    /* A retry that fires while a read is already in flight has nothing to add. */
    if (cloud.hydrating) return;
    cloud.hydrating = true;

    var row = null;
    try {
      row = await sb.loadState(user.id);
    } catch (err) {
      /* Nothing is written up from a read that never landed: a guess must not
         overwrite the account's own row. The copy on screen stays usable and
         the retry keeps working in the background. */
      cloud.blocked = true;
      cloud.hydrating = false;
      if (cloud.user === user) {
        setSyncStatus('Saved locally · reconnecting', 'pending');
        scheduleCloudRetry();
      }
      return;
    }

    /* Signed out (or switched account) while the read was in flight. */
    if (cloud.user !== user) {
      cloud.hydrating = false;
      return;
    }

    cloud.blocked = false;
    cloudRetryStep = 0;
    clearCloudRetry();

    var mine = readStateOwner() === user.id;
    var snapshot = row && row.state_json ? row.state_json : null;

    if (snapshot) {
      /* The account's row is the whole truth. A device that belongs to
         somebody else keeps its old copy aside instead of uploading it, and
         no local task is ever added back into the account. */
      if (!mine) stashLocalState();
      cloud.pendingWrite = false;
      cloud.dirty = false;
      cloud.writeFails = 0;
      writeStateOwner(user.id);
      cloud.hydrating = false;
      adoptCloudState(snapshot);
      setSyncStatus('Synced to cloud', 'synced');
      startRealtimeWatch();
      return;
    }

    /* No row yet: the account starts clean. Pre-account leftovers or a
       previous account's tasks are stashed, never uploaded into it. */
    if (!mine) {
      stashLocalState();
      cloud.applying = true;
      state = freshAccountState();
      view = state.view;
      selectedKey = todayKey;
      persistLocal();
      cloud.applying = false;
      renderAll();
    }
    writeStateOwner(user.id);
    cloud.hydrating = false;
    cloud.dirty = true;
    cloud.pendingWrite = true;
    startRealtimeWatch();
    flushCloudSave();
  }

  async function onSignedIn(session) {
    if (!session || !session.user) return;
    cloud.user = session.user;
    updateAccountUI();
    setSyncStatus('Syncing…', 'saving');
    showAuthChecking('Syncing your AURA…');
    try {
      await hydrateCloudState(cloud.user);
    } finally {
      hideAuthGate();
    }
    toast('✓ Signed in');
  }

  async function handleSignOut() {
    if (cloud.saveTimer) window.clearTimeout(cloud.saveTimer);
    if (cloud.retryTimer) window.clearTimeout(cloud.retryTimer);
    if (cloud.refreshTimer) window.clearTimeout(cloud.refreshTimer);
    cloud.refreshTimer = 0;
    stopRealtimeWatch();
    clearCloudRetry();
    cloudRetryStep = 0;
    cloud.saveTimer = 0;
    cloud.retryTimer = 0;
    try {
      if (cloud.saving && cloud.savePromise) await cloud.savePromise;
      else await flushCloudSave({ keepalive: true });
    } catch (err) {}
    if (cloud.saveTimer) window.clearTimeout(cloud.saveTimer);
    if (cloud.retryTimer) window.clearTimeout(cloud.retryTimer);
    cloud.saveTimer = 0;
    cloud.retryTimer = 0;
    try { if (sb) await sb.signOut(); } catch (err) {}
    cloud.user = null;
    cloud.dirty = false;
    cloud.blocked = false;
    cloud.pendingWrite = false;
    cloud.writeFails = 0;
    updateAccountUI();
    showAuthGate('email');
    toast('Signed out');
  }

  /* Re-read the saved day before repainting, so a second tab (or a page
     restored from the back/forward cache) can never show stale checkmarks. */
  function syncFromStorage() {
    var raw = null;
    var stored;
    try {
      raw = window.localStorage.getItem(STORAGE_KEY);
      if (!raw) return;
      stored = loadState();
    } catch (err) {
      return;
    }
    var sameDays = JSON.stringify(stored.days) === JSON.stringify(state.days);
    var sameTasks = JSON.stringify(stored.tasks) === JSON.stringify(state.tasks);
    var sameRest = JSON.stringify(stored.restDays) === JSON.stringify(state.restDays);
    var sameFocus = JSON.stringify(stored.focus) === JSON.stringify(state.focus);
    var samePrograms = JSON.stringify(stored.programs) === JSON.stringify(state.programs);
    if (sameDays && sameTasks && sameRest && sameFocus && samePrograms) return;
    state.tasks = stored.tasks;
    state.days = stored.days;
    state.restDays = stored.restDays;
    state.focus = stored.focus;
    state.programs = stored.programs;
    renderAll();
  }

  /* ------------------------------- progress ------------------------------ */

  function completionsFor(key) {
    var record = state.days[key];
    return record && Array.isArray(record.done) ? record.done : [];
  }

  function isDone(id, key) {
    return completionsFor(key).indexOf(id) !== -1;
  }

  /* A program item belongs to its program, not to the user's everyday
     habits. It only counts while the track covers that day; once the program
     ends it retires from Today and the day's math without being deleted. */
  function programCoversDay(p, key) {
    if (!p || !p.startedAt) return false;
    return key >= p.startedAt && key <= shiftKey(p.startedAt, p.duration - 1);
  }

  function programById(id) {
    for (var i = 0; i < state.programs.length; i++) {
      if (state.programs[i].id === id) return state.programs[i];
    }
    return null;
  }

  function folderById(id) {
    if (!id) return null;
    for (var i = 0; i < state.folders.length; i++) {
      if (state.folders[i].id === id) return state.folders[i];
    }
    return null;
  }

  function folderByName(title) {
    var key = trimText(title, MAX_TITLE).toLowerCase();
    if (!key) return null;
    for (var i = 0; i < state.folders.length; i++) {
      if (state.folders[i].title.toLowerCase() === key) return state.folders[i];
    }
    return null;
  }

  function taskActiveOn(task, key) {
    if (task.programId) return programCoversDay(programById(task.programId), key);
    /* Only non-negotiables recur. A regular task lives on its own date. */
    if (task.recurring) return true;
    return task.date === key;
  }

  /* Freeze a task into a day's own record, naming its program now so a past
     day still reads correctly after that program is deleted. */
  function frozenTask(task) {
    var p = task.programId ? programById(task.programId) : null;
    return {
      id: task.id,
      title: task.title,
      why: task.why,
      time: task.time,
      recurring: !!task.recurring,
      habitActive: task.habitActive !== false,
      autoHabit: !!task.autoHabit,
      key: taskKey(task),
      programId: task.programId || '',
      programItem: task.programItem || '',
      programTitle: p ? p.title : (task.programTitle || ''),
      folderId: task.folderId || ''
    };
  }

  /* Today is the only day that follows live edits: its snapshot is rebuilt
     from the task list on every render, while every past day stays sealed. */
  function syncTodaySnapshot() {
    var record = state.days[todayKey];
    if (!record) record = state.days[todayKey] = { items: [], done: [] };

    var ids = {};
    var items = [];
    state.tasks.forEach(function (task) {
      if (!taskActiveOn(task, todayKey)) return;
      ids[task.id] = true;
      items.push(frozenTask(task));
    });

    if (JSON.stringify(record.items) !== JSON.stringify(items)) record.items = items;
    /* A program that just ended leaves its items behind, not their ticks. */
    record.done = (Array.isArray(record.done) ? record.done : []).filter(function (id) {
      return ids[id];
    });
    return record;
  }

  function dayItems(key) {
    if (key === todayKey) return syncTodaySnapshot().items;
    var record = state.days[key];
    return record && Array.isArray(record.items) ? record.items : [];
  }

  function activeTasksOn(key) {
    return dayItems(key);
  }

  /* Legacy program items still belong to their day record, but Today no longer
     renders a Program Routine block, so they stay out of the live score. A
     stopped habit is hidden from the lists, so it stays out of the score too. */
  function scoreTasksOn(key) {
    return activeTasksOn(key).filter(function (task) {
      return !task.programId && task.habitActive !== false;
    });
  }

  function doneCount(key) {
    var ids = completionsFor(key);
    var n = 0;
    scoreTasksOn(key).forEach(function (task) {
      if (ids.indexOf(task.id) !== -1) n += 1;
    });
    return n;
  }

  /* Every key an item answers to: the stable stored key (which survives a
     rename) and the slug of the title it carries now, so a day frozen before
     keys were stored still links to the routine. A Hebrew name keeps its
     letters instead of collapsing to an empty key. */
  function streakKeys(task) {
    var keys = {};
    if (task.key) keys[task.key] = true;
    var slug = streakKeyFor(task.title);
    if (slug) keys[slug] = true;
    return keys;
  }

  /* A tick counts for an item when the day's own record carries it, or when a
     same-kind item with the item's stable key was ticked there. The key is
     what makes consecutive days work: a routine that was removed and re-added
     (a new record id, the same name) keeps its run instead of dropping back to
     0. That holds for a one-off Ideal Day task as much as for a recurring
     habit — a "לצחצח שיניים" card completed yesterday and again today is one
     run. Identity stays strict: an exact record that is present but unticked
     always wins, and only items of the same kind (habit with habit, one-off
     with one-off) from the same program can stand in, so a habit can never
     borrow a task's tick or hand one over. */
  function taskDoneOn(task, key) {
    if (!task) return false;
    var record = state.days[key];
    if (!record) return false;
    var done = Array.isArray(record.done) ? record.done : [];
    var items = Array.isArray(record.items) ? record.items : [];

    /* The exact same record on that day owns the answer. */
    var sameId = items.filter(function (item) { return item.id === task.id; })[0];
    if (sameId) return done.indexOf(sameId.id) !== -1;

    var keys = streakKeys(task);
    return items.some(function (item) {
      /* A one-off task and a habit are different kinds, so a shared name in
         the other list can never join this item's run. */
      if (!!item.recurring !== !!task.recurring) return false;
      if ((item.programId || '') !== (task.programId || '')) return false;
      var itemKeys = streakKeys(item);
      var match = false;
      Object.keys(itemKeys).forEach(function (candidate) {
        if (keys[candidate]) match = true;
      });
      return match && done.indexOf(item.id) !== -1;
    });
  }

  function streakFor(task, key) {
    var cursor = key;
    var n = 0;
    var guard = 0;
    while (guard < MAX_STREAK) {
      guard += 1;
      /* Rest days freeze the run without adding to it. */
      if (isRestDay(cursor)) {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      /* The run ends on the first day the item was not done: an unticked
         today is not a streak, and it must not be dressed up as one. */
      if (!taskDoneOn(task, cursor)) break;
      n += 1;
      cursor = shiftKey(cursor, -1);
    }
    return n;
  }

  /* --------------------------- automatic habits --------------------------- */

  /* The first day a habit can be judged on. A task created today must never
     be retired for days before it existed, and a promoted task starts on the
     first completed day of the run that earned it. */
  function habitStartKey(task) {
    if (task.habitSince && validDateKey(task.habitSince)) return task.habitSince;
    var created = Number(task.createdAt);
    return created ? keyOf(new Date(created)) : '';
  }

  /* How a task behaved across a rolling window of non-rest days. Rest days and
     days before the item existed are skipped, so the ratio measures genuine
     opportunities rather than calendar noise. */
  function habitWindowStats(task, endKey, span) {
    var days = span || HABIT_WINDOW_DAYS;
    var start = habitStartKey(task);
    var done = 0;
    var eligible = 0;
    var recentDone = false;
    var cursor = endKey;
    for (var guard = 0; guard < MAX_STREAK && eligible < days; guard += 1) {
      if (isRestDay(cursor)) {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      if (start && cursor < start) break;
      eligible += 1;
      if (taskDoneOn(task, cursor)) {
        done += 1;
        if (eligible <= HABIT_PROMOTE_RECENT_DAYS) recentDone = true;
      }
      cursor = shiftKey(cursor, -1);
    }
    return {
      done: done,
      eligible: eligible,
      recentDone: recentDone,
      ratio: eligible ? done / eligible : 0
    };
  }

  /* A pattern is real when the item was completed repeatedly (not necessarily
     every single day) and is still alive recently. Two consecutive days stay a
     fast lane, so a brand-new daily routine is picked up immediately. */
  function patternPromoted(task, key) {
    if (doneRunEnding(task, key, HABIT_QUICK_RUN) >= HABIT_QUICK_RUN) return true;
    var stats = habitWindowStats(task, key);
    return stats.done >= HABIT_PROMOTE_MIN_DONE &&
      stats.recentDone &&
      stats.ratio >= HABIT_PROMOTE_RATIO;
  }

  /* Five missed non-rest days in a row is a stopped habit. A single off day
     (or a short weekend) leaves it comfortably in place. */
  function patternStopped(task, key) {
    if (taskDoneOn(task, key)) return false;
    if (missedRunEnding(task, shiftKey(key, -1), HABIT_DAYS_TO_PAUSE) <
      HABIT_DAYS_TO_PAUSE) return false;
    /* A clear absence plus a weak recent pattern. A sparse-but-real routine
       keeps its place instead of being retired for a quiet stretch. */
    return habitWindowStats(task, key).ratio < HABIT_PROMOTE_RATIO;
  }

  /* Has this habit's routine been completed again since it was paused? A
     re-added task with the same name counts, so resuming the routine brings
     the habit back without a manual switch. */
  function keyCompletedSince(task, sinceKey) {
    var keys = streakKeys(task);
    var cursor = todayKey;
    for (var guard = 0; guard <= HABIT_REVIVE_LOOKBACK; guard += 1) {
      if (sinceKey && cursor <= sinceKey) break;
      if (taskDoneOn(task, cursor)) return true;
      var record = state.days[cursor];
      if (record) {
        var done = Array.isArray(record.done) ? record.done : [];
        var items = Array.isArray(record.items) ? record.items : [];
        var hit = items.some(function (item) {
          if (done.indexOf(item.id) === -1) return false;
          var itemKeys = streakKeys(item);
          return Object.keys(itemKeys).some(function (candidate) {
            return !!keys[candidate];
          });
        });
        if (hit) return true;
      }
      cursor = shiftKey(cursor, -1);
    }
    return false;
  }

  /* A folder routine is completed together: every one of its Ideal Day items
     is ticked on the same day, repeatedly. Its members are then promoted as a
     group, which is how a "brush teeth" morning/evening pair becomes habits. */
  function folderRoutineReady(folderId) {
    var members = state.tasks.filter(function (task) {
      return task.folderId === folderId && !task.programId && !task.recurring &&
        taskActiveOn(task, todayKey);
    });
    if (members.length < 2) return null;
    /* Only promote the routine the user is completing now, never a set of new
       tasks that merely inherited an old folder's history. */
    var todayDone = members.every(function (task) {
      return isDone(task.id, todayKey);
    });
    if (!todayDone) return null;

    var fullDays = 0;
    var seen = 0;
    var cursor = todayKey;
    for (var guard = 0; guard < MAX_STREAK && seen < HABIT_WINDOW_DAYS; guard += 1) {
      if (isRestDay(cursor)) {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      var items = dayItems(cursor).filter(function (item) {
        return item.folderId === folderId && !item.programId && !item.recurring;
      });
      if (!items.length) {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      seen += 1;
      var allDone = items.every(function (item) { return isDone(item.id, cursor); });
      if (allDone) fullDays += 1;
      cursor = shiftKey(cursor, -1);
    }

    if (fullDays < HABIT_FOLDER_MIN_FULL_DAYS) return null;
    if (fullDays / Math.max(seen, 1) < HABIT_FOLDER_RATIO) return null;
    return members;
  }

  /* Turn an item into an automatic habit, remembering the first day of the run
     that earned it so earlier days are never judged against it. */
  function promoteTask(task, sinceKey) {
    task.recurring = true;
    task.date = '';
    task.habitActive = true;
    task.habitPausedAt = null;
    task.autoHabit = true;
    task.habitSince = sinceKey || shiftKey(todayKey, -(HABIT_QUICK_RUN - 1));
  }

  /* Consecutive completed non-rest days ending at endKey, capped at limit.
     Rest days freeze the run instead of breaking it. */
  function doneRunEnding(task, endKey, limit) {
    var run = 0;
    var cursor = endKey;
    for (var guard = 0; guard < MAX_STREAK && run < limit; guard += 1) {
      if (isRestDay(cursor)) {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      if (!taskDoneOn(task, cursor)) break;
      run += 1;
      cursor = shiftKey(cursor, -1);
    }
    return run;
  }

  /* Consecutive missed non-rest days ending at endKey, capped at limit. A
     completion ends the run, a rest day freezes it (the same way recovery
     freezes a streak), and days before the habit began are ignored. */
  function missedRunEnding(task, endKey, limit) {
    var run = 0;
    var start = habitStartKey(task);
    var cursor = endKey;
    for (var guard = 0; guard < MAX_STREAK && run < limit; guard += 1) {
      if (isRestDay(cursor)) break;
      if (start && cursor < start) break;
      if (taskDoneOn(task, cursor)) break;
      run += 1;
      cursor = shiftKey(cursor, -1);
    }
    return run;
  }

  /* Habits need no manual add button and no fragile streak. Folder routines
     are promoted together, individual items are promoted from a repeated
     pattern, a genuine absence retires a habit, and resuming the routine
     brings it back. This runs before every paint, so the logic is identical
     offline, after a reload and after a cloud snapshot lands. */
  function evaluateHabits() {
    /* A rest day freezes streaks and check-offs alike, so habit automation
       holds still too instead of retiring something during recovery. */
    if (isRestDay(todayKey)) return false;

    var changed = false;

    /* Folder routine first: several items completed together repeat as a
       whole, so they should arrive in habits as a whole. */
    state.folders.forEach(function (folder) {
      var members = folderRoutineReady(folder.id);
      if (!members) return;
      members.forEach(function (task) {
        promoteTask(task);
        changed = true;
      });
    });

    state.tasks.forEach(function (task) {
      if (task.programId) return;

      if (!task.recurring) {
        if (!taskActiveOn(task, todayKey)) return;
        if (!patternPromoted(task, todayKey)) return;
        promoteTask(task);
        changed = true;
        return;
      }

      if (task.habitActive === false) {
        /* A single resumed completion (or a re-added card with the same name)
           brings a retired habit straight back. */
        if (!keyCompletedSince(task, task.habitPausedAt || '')) return;
        task.habitActive = true;
        task.habitPausedAt = null;
        task.habitSince = shiftKey(todayKey, -1);
        changed = true;
        return;
      }

      /* A completion today means the habit is back in play: historical misses
         must not pause it a moment after the user returned. */
      if (taskDoneOn(task, todayKey)) return;

      if (patternStopped(task, todayKey)) {
        task.habitActive = false;
        task.habitPausedAt = todayKey;
        changed = true;
      }
    });

    return changed;
  }

  /* The run a card can show, and only while that exact instance is ticked on
     the day on screen: `isDone` is an id match, so a sibling habit can never
     lend a badge to a card that was not completed. The number the pill shows
     is `streakFromRun`, the same rule the Calendar uses — the first completion
     shows no pill, two consecutive days read `1`, three read `2`. */
  function streakRun(task, key) {
    if (!isDone(task.id, key)) return 0;
    return streakFor(task, key);
  }

  // Smallest completed count whose rounded percentage clears the win bar.
  function winTarget(total) {
    if (!total) return 0;
    for (var k = 1; k <= total; k++) {
      if (Math.round((k / total) * 100) >= WON_AT) return k;
    }
    return total;
  }

  /* A row answers to exactly one list. The flag on the frozen item decides
     it, so an id that somehow appears twice can never cross lists. */
  function cardListFor(task) {
    return task && task.recurring ? 'non-negotiables' : 'ideal-day';
  }

  /* Tapping a control inside a row is that row's business only: no pointer,
     touch or click event may bubble into a neighbouring row or a parent
     handler that acts on something else. */
  function isolateRowControl(node) {
    ['pointerdown', 'pointerup', 'mousedown', 'mouseup', 'touchstart', 'touchend']
      .forEach(function (type) {
        node.addEventListener(type, function (event) {
          event.stopPropagation();
        }, { passive: true });
      });
  }

  /* One tap, one change: a duplicated click for the same card is ignored, so
     a tap can never tick and immediately untick the same item, and a ghost
     click landing on a sibling row inside the same gesture is ignored too. */
  var TOGGLE_GUARD_MS = 350;
  /* A ghost click from the same gesture lands almost immediately; a real
     second tap on another row takes far longer than this. */
  var GHOST_GUARD_MS = 120;
  var lastToggle = { id: '', key: '', at: 0 };

  function toggleTask(id, dayKey, list) {
    /* The day is the one the card was painted for, not whatever the view has
       moved to since, so a tick can never land on a neighbouring day. */
    var key = dayKey || selectedKey;
    /* Rest is enforced here, not just by hiding the list: a concealed row or
       a stale handler still cannot tick a rest day. */
    if (isRestDay(key)) {
      toast('Rest day · check-offs are paused');
      return;
    }

    /* Today is rebuilt from the live task list on every render, so it is
       refreshed here too: a stale record can never swallow the tick. Past
       days stay sealed and are read as they are. */
    var record = key === todayKey ? syncTodaySnapshot() : state.days[key];
    if (!record) return;
    if (!Array.isArray(record.items)) record.items = [];
    if (!Array.isArray(record.done)) record.done = [];

    /* Resolve the exact row this tap belongs to — same id AND same list.
       Nothing else on the day may be ticked in its place. */
    var target = null;
    for (var i = 0; i < record.items.length; i += 1) {
      var candidate = record.items[i];
      if (candidate.id !== id) continue;
      if (list && cardListFor(candidate) !== list) continue;
      target = candidate;
      break;
    }
    if (!target) return;

    var stamp = Date.now();
    var duplicate = lastToggle.id === id && lastToggle.key === key &&
      stamp - lastToggle.at < TOGGLE_GUARD_MS;
    /* Any second tap inside the same gesture is a ghost, even if it lands on
       another row: only the row that was actually pressed may change. */
    var ghost = !!list && lastToggle.key === key &&
      stamp - lastToggle.at < GHOST_GUARD_MS && lastToggle.id !== id;
    if (duplicate || ghost) return;
    lastToggle = { id: id, key: key, at: stamp };

    var listIds = record.done.slice();
    var index = listIds.indexOf(target.id);
    var adding = index === -1;

    if (adding) listIds.push(target.id);
    else listIds.splice(index, 1);

    record.done = listIds;
    /* Capture where everything sits before the repaint, so a card or folder
       that sinks to the bottom glides there instead of jumping. */
    var moveRects = captureEntryRects();
    save();
    renderAll(adding ? target.id : null);
    animateEntryMoves(moveRects);

    /* Silent on purpose: completing a task makes no sound. */
    if (adding) vibrate(8);
  }

  function vibrate(ms) {
    if (!navigator.vibrate) return;
    try { navigator.vibrate(ms); } catch (err) { /* ignore */ }
  }

  /* -------------------------------- render ------------------------------- */

  function renderWeek() {
    els.weekStrip.textContent = '';

    /* The strip follows the open day, so paging a week (by arrow or by a date
       tap) keeps the same weekday in view instead of snapping home. */
    var anchor = fromKey(selectedKey);
    var weekStart = new Date(anchor);
    weekStart.setDate(anchor.getDate() - anchor.getDay());

    for (var i = 0; i < 7; i++) {
      var d = new Date(weekStart);
      d.setDate(weekStart.getDate() + i);
      var key = keyOf(d);

      var btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'wk';
      btn.dataset.key = key;

      var future = key > todayKey;
      if (key === todayKey) btn.classList.add('is-today');
      else if (future) btn.classList.add('is-future');
      if (key === selectedKey) btn.classList.add('is-selected');

      var day = makeEl('span', 'wk-day',
        d.toLocaleDateString(undefined, { weekday: 'short' }).replace(/\.$/, ''));
      var date = makeEl('span', 'wk-date', String(d.getDate()));
      var result = dayResult(key);
      var dot = makeEl('span', 'wk-dot');
      dot.setAttribute('aria-hidden', 'true');

      /* An open day carries a live dot; a closed day carries its final mark.
         The current day before its threshold is still a red dot, not a loss.
         Rest days get their own neutral moon, never a red cross. Empty days
         stay neutral — never a red mark for having nothing planned. */
      if (result.rest) {
        dot.classList.add('is-rest');
        dot.textContent = '☾';
      } else if (result.total) {
        if (future) {
          /* A future day is still a plan: a quiet gold ring, never a verdict. */
          dot.classList.add('is-scheduled');
        } else if (key < todayKey) {
          if (result.won) {
            dot.classList.add('is-check');
            dot.textContent = '✓';
          } else {
            dot.classList.add('is-cross');
            dot.textContent = '✕';
          }
        } else if (key === todayKey) {
          dot.classList.add(result.won ? 'is-win' : 'is-loss');
        }
      }

      var label = d.toLocaleDateString(undefined, {
        weekday: 'long', month: 'short', day: 'numeric'
      });
      if (result.rest) {
        label += ' — rest day, streak frozen';
      } else if (future) {
        label += result.total
          ? ' — planned, ' + result.total + (result.total === 1 ? ' task' : ' tasks')
          : ' — nothing planned yet';
      } else if (key < todayKey && result.total) {
        label += ' — closed, ' + (result.won ? 'win' : 'loss') +
          ', ' + result.done + ' of ' + result.total;
      } else if (key === todayKey && result.total) {
        label += ' — ' + (result.won ? 'on track' : 'below threshold') +
          ', ' + result.done + ' of ' + result.total;
      } else if (key <= todayKey) {
        label += ' — nothing scheduled';
      }
      btn.setAttribute('aria-label', label);
      btn.setAttribute('aria-pressed', key === selectedKey ? 'true' : 'false');
      btn.title = label;

      btn.appendChild(day);
      btn.appendChild(date);
      btn.appendChild(dot);

      btn.addEventListener('click', function (event) {
        var target = event.currentTarget;
        if (target.disabled || superfocusOn()) return;
        selectedKey = target.dataset.key;
        renderAll();
      });

      els.weekStrip.appendChild(btn);
    }

    renderWeekNav();
  }

  /* Paging is explicit: two quiet arrows flank the strip. Forward paging keeps
     going into planned weeks, so a future date can be opened just like any
     other; only Superfocus locks the arrows. */
  function renderWeekNav() {
    if (!els.weekPrev || !els.weekNext) return;
    var locked = superfocusOn();
    els.weekPrev.disabled = locked;
    els.weekNext.disabled = locked;
    els.weekPrev.setAttribute('aria-disabled', locked ? 'true' : 'false');
    els.weekNext.setAttribute('aria-disabled', locked ? 'true' : 'false');
  }

  /* The new week slides in from the side it came from, so the strip reads as
     one continuous line rather than a repaint. The motion is restarted on every
     tap (even a repeat in the same direction) and cleared on a timer so a
     missed animationend can never leave the strip stuck mid-slide. */
  function animateWeekStrip(direction) {
    els.weekStrip.classList.remove('wk-from-next', 'wk-from-prev');
    void els.weekStrip.offsetWidth;
    els.weekStrip.classList.add(direction > 0 ? 'wk-from-next' : 'wk-from-prev');
    if (animateWeekStrip._timer) clearTimeout(animateWeekStrip._timer);
    animateWeekStrip._timer = setTimeout(function () {
      if (els.weekStrip) els.weekStrip.classList.remove('wk-from-next', 'wk-from-prev');
    }, 420);
  }

  /* One day per tap: the arrows are a step, not a page. The strip slides only
     when the open day crosses the edge of the visible week, so stepping inside
     the same week simply moves the highlight. */
  function weekStartKeyFor(key) {
    var anchor = fromKey(key);
    var weekStart = new Date(anchor);
    weekStart.setDate(anchor.getDate() - anchor.getDay());
    return keyOf(weekStart);
  }

  function stepWeek(direction) {
    if (!direction || superfocusOn()) return;
    /* Both directions are open: past days stay reviewable and future days can
       hold a plan. Planning tomorrow is one tap away. */
    var before = weekStartKeyFor(selectedKey);
    selectedKey = shiftKey(selectedKey, direction);
    var after = weekStartKeyFor(selectedKey);
    renderAll();
    if (after !== before) animateWeekStrip(direction);
  }

  function bindWeekNav() {
    if (els.weekPrev) {
      els.weekPrev.addEventListener('click', function () { stepWeek(-1); });
    }
    if (els.weekNext) {
      els.weekNext.addEventListener('click', function () { stepWeek(1); });
    }
    if (els.weekStrip) {
      els.weekStrip.addEventListener('animationend', function () {
        els.weekStrip.classList.remove('wk-from-next', 'wk-from-prev');
      });
    }
  }

  /* A rest day is intentional recovery: no WIN, no LOSS, and it never breaks
     a streak or enters a win rate. */
  function isRestDay(key) {
    return !!(state.restDays && state.restDays[key]);
  }

  /* One verdict for a day, shared by the scale, the week strip and the monthly
     calendar, so all three always agree on WIN vs LOSS. */
  function dayResult(key) {
    var total = scoreTasksOn(key).length;
    var done = doneCount(key);
    var pct = total ? Math.round((done / total) * 100) : 0;
    var rest = isRestDay(key);
    return {
      total: total,
      done: done,
      pct: pct,
      tasks: { total: total, done: done },
      rest: rest,
      /* No items at all is not a failure: the day simply carries no score. */
      empty: total === 0,
      /* A rest day is never a win, even when every box was ticked. */
      won: !rest && total > 0 && pct >= WON_AT,
      perfect: !rest && total > 0 && done === total
    };
  }

  function renderProgress() {
    var result = dayResult(selectedKey);
    var total = result.total;
    var done = result.done;
    var pct = result.pct;
    var empty = result.empty;
    var rest = result.rest;
    /* A future day is a canvas, not a verdict: it never wears the red/green
       language of a day that has already been lived. */
    var future = selectedKey > todayKey;
    var color = rest ? '#b9a7f5'
      : future ? (empty ? '#8d879b' : '#ffe49a')
        : empty ? '#8d879b'
          : pct >= WON_AT ? '#34d399' : pct >= 34 ? '#fbbf24' : '#ff6b6b';
    var glow = rest ? 'rgba(139, 92, 246, 0.22)'
      : future ? (empty ? 'rgba(141, 135, 155, 0.14)' : 'rgba(245, 201, 78, 0.18)')
        : empty ? 'rgba(141, 135, 155, 0.14)'
          : pct >= WON_AT
            ? 'rgba(34, 197, 94, 0.24)'
            : pct >= 34 ? 'rgba(245, 158, 11, 0.2)' : 'rgba(239, 68, 68, 0.2)';

    els.progressPctNum.textContent = String(pct);
    els.progressPct.style.color = color;
    els.progressDate.textContent =
      (selectedKey === todayKey ? 'Today · ' : future ? 'Ahead · ' : '') +
      fromKey(selectedKey).toLocaleDateString(undefined, {
        weekday: 'long', month: 'short', day: 'numeric'
      });

    els.scale.style.setProperty('--p', pct + '%');
    els.scaleMarker.style.color = color;
    els.scale.setAttribute('aria-valuenow', String(pct));
    els.scale.setAttribute('aria-valuetext', done + ' of ' + total + ' completed');
    els.progressGlow.style.background =
      'radial-gradient(circle, ' + glow + ' 0%, transparent 68%)';

    var won = result.won;

    /* On a rest day the card drops its score, count and scale: recovery is
       the whole state, so nothing on it reads like an unfinished day. */
    if (els.progressCard) els.progressCard.classList.toggle('is-rest', rest);
    if (els.progressRest) els.progressRest.hidden = !rest;

    if (rest) {
      els.scaleStatus.textContent = 'Rest day · streak frozen';
      els.scaleStatus.classList.remove('is-win');
    } else if (future) {
      els.scaleStatus.textContent = empty
        ? 'Nothing planned · add a task'
        : 'Planning ahead · ' + total + (total === 1 ? ' task' : ' tasks');
      els.scaleStatus.classList.remove('is-win');
    } else if (empty) {
      els.scaleStatus.textContent = 'Nothing scheduled · neutral day';
      els.scaleStatus.classList.remove('is-win');
    } else if (won) {
      els.scaleStatus.textContent = 'Win zone · threshold cleared';
      els.scaleStatus.classList.add('is-win');
    } else {
      els.scaleStatus.textContent = 'Threshold at ' + WON_AT + '%';
      els.scaleStatus.classList.remove('is-win');
    }

    /* The counter line is the finish line now, not a tally: how many boxes
       still stand between this day and a WIN. It stays green while the day
       is winnable, then floods vivid green once the threshold is cleared. */
    if (els.progressCount) {
      var need = Math.max(0, winTarget(total) - done);
      els.progressCount.hidden = rest;
      els.progressCount.classList.toggle('is-won', won && !future);
      els.progressCount.classList.toggle('is-empty', empty);
      if (future) {
        if (empty) {
          els.progressTargetText.textContent = 'No tasks planned yet';
          els.progressCount.setAttribute('aria-label', 'Nothing planned for this day yet');
        } else {
          els.progressTargetText.innerHTML =
            '<b>' + total + '</b> ' + (total === 1 ? 'task' : 'tasks') + ' planned';
          els.progressCount.setAttribute(
            'aria-label',
            total + (total === 1 ? ' task' : ' tasks') + ' planned for this day'
          );
        }
      } else if (empty) {
        els.progressTargetText.textContent = 'No tasks scheduled';
        els.progressCount.setAttribute('aria-label', 'Nothing scheduled, no win target');
      } else if (won) {
        els.progressTargetText.innerHTML = '<b>WIN</b> cleared';
        els.progressCount.setAttribute('aria-label', 'WIN cleared, the threshold is met');
      } else {
        els.progressTargetText.innerHTML =
          '<b>' + need + '</b> ' + (need === 1 ? 'task' : 'tasks') + ' to WIN';
        els.progressCount.setAttribute(
          'aria-label',
          need + (need === 1 ? ' task' : ' tasks') + ' needed to reach the WIN threshold'
        );
      }
    }

    /* An empty day is neither won nor lost, a rest day is deliberately
       neither, and a future day is not judged at all until it arrives. */
    els.progressVerdict.textContent = rest ? 'REST'
      : future ? (empty ? 'OPEN' : 'PLANNED')
        : empty ? 'CLEAR' : won ? 'WIN' : 'LOSS';
    els.progressVerdict.dataset.state = rest ? 'rest'
      : future ? 'future'
        : empty ? 'clear' : won ? 'win' : 'loss';
    els.progressVerdict.setAttribute(
      'aria-label',
      rest
        ? 'Day status: rest day, no win or loss'
        : future
          ? 'Day status: ' + (empty ? 'nothing planned yet' : total + ' tasks planned')
          : empty
            ? 'Day status: nothing scheduled'
            : 'Day status: ' + (won ? 'WIN' : 'LOSS') + ' — ' + done + ' of ' + total +
                ' tasks done, ' + WON_AT + '% needed to win'
    );

    if (els.restToggle) {
      /* Recovery is a starting choice, never a retreat: once a single action
         is ticked the day is in play. */
      var restLocked = !rest && done > 0;
      els.restToggle.classList.toggle('is-on', rest);
      els.restToggle.classList.toggle('is-locked', restLocked);
      els.restToggle.setAttribute('aria-pressed', rest ? 'true' : 'false');
      els.restToggle.setAttribute('aria-disabled', restLocked ? 'true' : 'false');
      els.restToggle.title = restLocked
        ? 'Rest Day is locked once progress starts'
        : rest ? 'Turn this rest day off' : 'Mark this day as recovery';
      if (els.restToggleText) {
        els.restToggleText.textContent = rest
          ? 'Rest day on'
          : restLocked ? 'Rest day locked' : 'Rest day';
      }
      if (els.restToggleIcon) els.restToggleIcon.textContent = restLocked ? '🔒' : '☾';
    }

    if (rest) {
      els.topMeta.textContent = 'Rest day. Recovery is part of the plan.';
    } else if (future) {
      els.topMeta.textContent = total
        ? 'Planning ahead · ' + total + (total === 1 ? ' task' : ' tasks') + '.'
        : 'Planning ahead. Add tasks for this day.';
    } else if (selectedKey !== todayKey) {
      els.topMeta.textContent = total
        ? 'Reviewing an earlier day.'
        : 'Nothing was scheduled on this day.';
    } else if (empty) {
      els.topMeta.textContent = 'Nothing scheduled. Add a task when you are ready.';
    } else if (done === total) {
      els.topMeta.textContent = 'Perfect day. Every box closed.';
    } else {
      els.topMeta.textContent = 'Today’s standard, executed.';
    }

    /* The header reads the very same runs the Calendar reads — straight from
       the stored day records — so the two numbers can never disagree. */
    var streak = winStreaks().current;
    els.perfectCount.textContent = String(streak);
    els.perfectPill.classList.toggle('is-hot', streak > 0);
    els.perfectPill.title = streak > 0
      ? streak + (streak === 1 ? ' consecutive win day' : ' consecutive win days')
      : 'Consecutive win days';
  }

  function programOf(task) {
    return task.programId ? programById(task.programId) : null;
  }

  function buildCard(task, flash) {
    /* The card's own day, id and list are captured now: the tick cannot
       follow a later view change or act on a neighbouring row. */
    var cardKey = selectedKey;
    var listName = cardListFor(task);
    var done = isDone(task.id, cardKey);
    var program = programOf(task);
    /* A frozen past day can name a program that has since been deleted. */
    var programTitle = program ? program.title : (task.programTitle || '');
    var isProgram = !!task.programId;
    /* The day on screen owns its cards: a task added on, or carried into, a
       past day can be edited and deleted right there. Only program items stay
       owned by their track. */
    var editable = !isProgram;

    var li = document.createElement('li');
    li.className = 'task-card';
    li.dataset.id = task.id;
    li.dataset.list = listName;
    li.dataset.dayKey = cardKey;
    var focusId = 'task:' + task.id;
    li.dataset.focusId = focusId;
    if (superfocusOn()) {
      li.classList.add(isFocusTarget(focusId) ? 'is-focus-target' : 'is-focus-dim');
    }
    if (done) li.classList.add('is-done');
    if (isProgram) li.classList.add('is-program');
    if (flash && flash === task.id) li.classList.add('just-done');

    var check = document.createElement('button');
    check.type = 'button';
    check.className = 'check';
    check.setAttribute('role', 'checkbox');
    check.setAttribute('aria-checked', done ? 'true' : 'false');
    check.setAttribute('aria-label', (done ? 'Mark not done: ' : 'Complete: ') + task.title);
    check.innerHTML = CHECK_SVG;
    check.dataset.id = task.id;
    check.dataset.list = listName;
    check.dataset.dayKey = cardKey;
    /* Bind the control strictly to this row's id, list and day, and keep
       every pointer/touch/click event inside it. */
    check.addEventListener('click', function (event) {
      event.stopPropagation();
      event.preventDefault();
      toggleTask(task.id, cardKey, listName);
    });
    isolateRowControl(check);

    /* A program task keeps its structure: it is checked off here but never
       opened as a standalone ad-hoc task. */
    var body;
    if (!editable) {
      body = document.createElement('div');
      body.className = 'task-body is-locked';
    } else {
      body = document.createElement('button');
      body.type = 'button';
      body.className = 'task-body';
      body.setAttribute('aria-label', superfocusOn()
        ? (isFocusTarget(focusId) ? 'Release from Superfocus: ' : 'Keep in Superfocus: ') + task.title
        : 'Edit ' + task.title);
      body.addEventListener('click', function (event) {
        event.stopPropagation();
        /* In Superfocus a tap chooses what stays sharp; editing comes back
           the moment focus is turned off. */
        if (superfocusOn()) {
          toggleFocusTarget(focusId);
          return;
        }
        openTaskSheet(task);
      });
      isolateRowControl(body);
    }

    var top = document.createElement('span');
    top.className = 'task-top';

    if (task.time) {
      top.appendChild(makeEl('span', 'task-time', task.time));
    }

    if (isProgram && programTitle) {
      var tag = makeEl('span', 'task-prog', '◆ ' + programTitle);
      tag.dir = 'auto';
      tag.setAttribute('title', 'Part of the ' + programTitle + ' program');
      top.appendChild(tag);
    }

    var title = makeEl('span', 'task-title', task.title);
    title.dir = 'auto';
    top.appendChild(title);
    body.appendChild(top);

    /* A program task repeats the track's purpose on every card; the program
       card already says it once, so keep the routine rows quiet. */
    var repeatWhy = program && task.why === program.why;
    if (task.why && !repeatWhy) {
      var why = makeEl('span', 'task-why', task.why);
      why.dir = 'auto';
      body.appendChild(why);
    }

    var side = document.createElement('div');
    side.className = 'task-side';

    /* Only the ticked instance on this day owns a badge, so no run can leak
       onto an unrelated or unfinished card beside it. The pill counts the
       streak exactly as the Calendar does: two days in a row read `1`. */
    var run = streakRun(task, selectedKey);
    var streak = streakFromRun(run);
    if (streak > 0) {
      var badge = makeEl('span', 'streak' + (run >= 3 ? ' is-hot' : ''), '🔥 ' + streak);
      badge.setAttribute('title', run + ' consecutive days');
      side.appendChild(badge);
    }

    /* Deleting a linked task alone would leave the program short an item;
       it leaves with the program instead. */
    if (!isProgram && editable) {
      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'task-del';
      del.setAttribute('aria-label', 'Delete ' + task.title);
      del.innerHTML = X_SVG;
      del.addEventListener('click', function (event) {
        event.stopPropagation();
        /* Delete from the card's own day, not silently from today. */
        askDelete(task.recurring ? 'habit' : 'task', task.title, function () {
          removeTask(task.id, cardKey);
        });
      });
      isolateRowControl(del);
      side.appendChild(del);
    }

    /* The only drag surface on a row: tapping the body, the tick or the ×
       keeps its own meaning, so a reorder can never start by accident. */
    var grip = document.createElement('button');
    grip.type = 'button';
    grip.className = 'task-grip';
    grip.setAttribute('aria-label', 'Reorder ' + task.title);
    grip.setAttribute('title', 'Drag to reorder');
    grip.innerHTML = GRIP_SVG;
    grip.addEventListener('pointerdown', function (event) {
      startTaskDrag(event, li, listName, cardKey);
    });
    grip.addEventListener('keydown', function (event) {
      if (event.key !== 'ArrowUp' && event.key !== 'ArrowDown') return;
      event.preventDefault();
      moveTaskByKeyboard(li, event.key === 'ArrowUp' ? -1 : 1);
    });
    isolateRowControl(grip);
    side.appendChild(grip);

    li.appendChild(check);
    li.appendChild(body);
    li.appendChild(side);
    return li;
  }


  /* Rest is a strict state on Today: the day's lists are concealed behind a
     quiet moon panel, so there is no list — and no check-off — to work with. */
  function pausedItemCount(key) {
    return activeTasksOn(key).filter(function (task) {
      return !task.programId && task.habitActive !== false;
    }).length;
  }

  function renderRestState() {
    var rest = isRestDay(selectedKey);
    document.body.classList.toggle('rest-day', rest);
    if (!els.restState) return;
    els.restState.hidden = !rest;
    if (!rest) return;

    var paused = pausedItemCount(selectedKey);
    if (els.restStateCount) {
      els.restStateCount.textContent = paused
        ? paused + ' item' + (paused === 1 ? '' : 's') +
          ' paused · nothing to win or lose'
        : 'Nothing scheduled · nothing to win or lose';
    }
  }

  /* ----------------------------- task folders ---------------------------- */

  function folderGroupItems(items, includeEmpty) {
    var known = {};
    state.folders.forEach(function (folder) { known[folder.id] = true; });

    var ungrouped = [];
    items.forEach(function (task) {
      if (!task.folderId || !known[task.folderId]) ungrouped.push(task);
    });

    var groups = [];
    state.folders.forEach(function (folder) {
      var grouped = items.filter(function (task) {
        return task.folderId === folder.id;
      });
      /* An empty folder still paints in Ideal Day, so it is a visible drop
         target the moment it is created. A folder that only holds habits is
         not echoed here — it already lives in Non-Negotiables. */
      if (grouped.length) {
        groups.push({ folder: folder, items: grouped });
      } else if (includeEmpty && !folderTaskCount(folder.id, selectedKey)) {
        groups.push({ folder: folder, items: [] });
      }
    });
    return { ungrouped: ungrouped, groups: groups };
  }

  function toggleFolder(groupEl, folder) {
    var next = !folder.collapsed;
    folder.collapsed = next;
    groupEl.classList.toggle('is-collapsed', next);
    var head = groupEl.querySelector('.folder-head');
    var body = groupEl.querySelector('.folder-body');
    if (head) {
      head.setAttribute('aria-expanded', next ? 'false' : 'true');
      head.title = next ? 'Expand folder' : 'Collapse folder';
    }
    if (body) {
      body.setAttribute('aria-hidden', next ? 'true' : 'false');
      body.inert = next;
    }
    save();
    vibrate(4);
  }

  function isFolderComplete(items) {
    if (!items || !items.length) return false;
    return items.every(function (task) { return isDone(task.id, selectedKey); });
  }

  /* A completed folder pulses green once, not on every repaint. The memo keeps
     the last complete set per list and resets when the open day changes, so a
     week jump never replays an old celebration. */
  var folderCompletionMemo = {};

  function folderCompletionTracker(listId, key, grouped) {
    var memo = folderCompletionMemo[listId];
    var fresh = !memo || memo.key !== key;
    if (fresh) {
      memo = folderCompletionMemo[listId] = { key: key, ids: {} };
      grouped.groups.forEach(function (group) {
        if (isFolderComplete(group.items)) memo.ids[group.folder.id] = true;
      });
    }
    return function (folderId, complete) {
      if (fresh) return false;
      var was = !!memo.ids[folderId];
      if (complete) memo.ids[folderId] = true;
      else delete memo.ids[folderId];
      return complete && !was;
    };
  }

  function buildFolderGroup(folder, items, flash, listName, complete, justComplete) {
    var group = document.createElement('li');
    group.className = 'task-folder' +
      (folder.collapsed ? ' is-collapsed' : '') +
      (complete ? ' is-complete' : '') +
      (justComplete ? ' just-complete' : '');
    group.dataset.folderId = folder.id;
    if (listName) group.dataset.list = listName;

    var headRow = document.createElement('div');
    headRow.className = 'folder-head-row';

    var head = document.createElement('button');
    head.type = 'button';
    head.className = 'folder-head';
    head.setAttribute('aria-expanded', folder.collapsed ? 'false' : 'true');
    head.title = folder.collapsed ? 'Expand folder' : 'Collapse folder';

    var chevron = makeEl('span', 'folder-chevron');
    chevron.innerHTML = CHEVRON_SVG;
    var title = makeEl('span', 'folder-title', folder.title);
    title.dir = 'auto';
    var count = makeEl('span', 'folder-count', String(items.length));
    count.setAttribute('aria-hidden', 'true');

    head.appendChild(chevron);
    head.appendChild(title);
    head.appendChild(count);
    head.addEventListener('click', function (event) {
      event.stopPropagation();
      toggleFolder(group, folder);
    });
    headRow.appendChild(head);

    /* Folders use the same grey grip as task rows, so reordering one reads as
       the same gesture. Habits' folder echoes stay drag-free: the folder order
       is shared. */
    if (listName === 'ideal-day') {
      var grip = document.createElement('button');
      grip.type = 'button';
      grip.className = 'task-grip folder-grip';
      grip.setAttribute('aria-label', 'Reorder folder ' + folder.title);
      grip.title = 'Drag to reorder folder';
      grip.innerHTML = GRIP_SVG;
      grip.addEventListener('pointerdown', function (event) {
        startFolderDrag(event, group);
      });
      isolateRowControl(grip);
      headRow.appendChild(grip);
    }

    var body = document.createElement('div');
    body.className = 'folder-body';
    body.setAttribute('aria-hidden', folder.collapsed ? 'true' : 'false');
    body.inert = !!folder.collapsed;

    var inner = document.createElement('div');
    inner.className = 'folder-body-inner';
    var list = document.createElement('ul');
    list.className = 'task-list task-folder-list';
    /* Inside a folder the same rule holds: open tasks first, ticked ones sink
       to the folder's own bottom. The stored order still decides the order
       within each half, so dragging keeps its meaning. */
    var activeItems = [];
    var doneItems = [];
    items.forEach(function (task) {
      (isDone(task.id, selectedKey) ? doneItems : activeItems).push(task);
    });
    activeItems.concat(doneItems).forEach(function (task) {
      list.appendChild(buildCard(task, flash));
    });
    inner.appendChild(list);
    body.appendChild(inner);

    group.appendChild(headRow);
    group.appendChild(body);
    return group;
  }

  /* Active entries stay on top; a completed folder or standalone card sinks to
     the bottom in one flowing move, and rises back the moment it is unticked. */
  function fillList(listEl, items, emptyEl, flash, includeEmptyFolders) {
    listEl.textContent = '';
    var grouped = folderGroupItems(items, includeEmptyFolders);
    var listName = listEl === els.nnList ? 'non-negotiables' : 'ideal-day';
    var justCompleted = folderCompletionTracker(listEl.id, selectedKey, grouped);
    var active = [];
    var done = [];
    function add(entry) {
      (entry.done ? done : active).push(entry);
    }

    grouped.ungrouped.forEach(function (task) {
      add({ kind: 'task', task: task, done: isDone(task.id, selectedKey) });
    });
    grouped.groups.forEach(function (group) {
      var complete = isFolderComplete(group.items);
      add({
        kind: 'folder',
        group: group,
        done: complete,
        justComplete: justCompleted(group.folder.id, complete)
      });
    });

    active.concat(done).forEach(function (entry) {
      if (entry.kind === 'task') {
        listEl.appendChild(buildCard(entry.task, flash));
        return;
      }
      listEl.appendChild(buildFolderGroup(entry.group.folder, entry.group.items,
        flash, listName, entry.done, entry.justComplete));
    });
    if (emptyEl) emptyEl.hidden = items.length > 0;
  }

  /* --------------------------- drag reordering ---------------------------- */

  var DRAG_GAP = 9;
  var DRAG_THRESHOLD = 4;
  var taskDrag = null;

  function taskCardsIn(container) {
    if (!container) return [];
    return Array.prototype.filter.call(container.children, function (child) {
      return child.classList && child.classList.contains('task-card');
    });
  }

  function containerFolderId(container) {
    var group = container && container.closest ? container.closest('.task-folder') : null;
    return group ? (group.dataset.folderId || '') : '';
  }

  function listRootFor(listName) {
    return listName === 'non-negotiables' ? els.nnList : els.planList;
  }

  function findTaskContainer(listName, folderId) {
    var root = listRootFor(listName);
    if (!root) return null;
    if (!folderId) return root;
    var groups = root.querySelectorAll('.task-folder');
    for (var i = 0; i < groups.length; i += 1) {
      if ((groups[i].dataset.folderId || '') === folderId) {
        return groups[i].querySelector('.task-folder-list');
      }
    }
    return null;
  }

  /* Every place a row can land in this list: the ungrouped tail and each
     folder's own list, in the order they appear on screen. */
  function listContainers(listName) {
    var root = listRootFor(listName);
    var out = [];
    if (!root) return out;
    out.push({ container: root, folderId: '', group: null });
    var groups = root.querySelectorAll('.task-folder');
    for (var i = 0; i < groups.length; i += 1) {
      var list = groups[i].querySelector('.task-folder-list');
      if (!list) continue;
      out.push({
        container: list,
        folderId: groups[i].dataset.folderId || '',
        group: groups[i]
      });
    }
    return out;
  }

  /* The pointer decides the destination: a folder head or body files the row
     into that folder, anything else returns it to the ungrouped list. */
  function dropZoneAt(listName, x, y, cardId, rects, homeGroup) {
    var root = listRootFor(listName);
    if (!root) return null;
    var el = document.elementFromPoint(x, y);
    if (!el || !root.contains(el)) return null;

    function insertIndex(container) {
      var index = 0;
      taskCardsIn(container).forEach(function (item) {
        if (item.dataset.id === cardId) return;
        var rect = rects[item.dataset.id] || item.getBoundingClientRect();
        if (y > rect.top + rect.height / 2) index += 1;
      });
      return index;
    }

    var group = el.closest ? el.closest('.task-folder') : null;
    /* A pointer in the padding or gap around a folder still belongs to that
       folder, so a vertical drag inside it never ejects the row by accident. */
    if (!group) {
      var groups = folderGroupsIn(root);
      var nearest = null;
      groups.forEach(function (candidate) {
        var rect = candidate.getBoundingClientRect();
        if (y < rect.top || y > rect.bottom) return;
        if (!nearest || rect.height < nearest.rect.height) nearest = { group: candidate, rect: rect };
      });
      if (nearest) group = nearest.group;
    }
    if (group && root.contains(group)) {
      var list = group.querySelector('.task-folder-list');
      if (!list) return null;
      var collapsed = group.classList.contains('is-collapsed');
      return {
        container: list,
        folderId: group.dataset.folderId || '',
        group: group,
        index: collapsed ? taskCardsIn(list).length : insertIndex(list)
      };
    }

    /* Still hovering in the home folder's own band (its rounded top and
       bottom edges): keep the row filed while it settles. */
    if (homeGroup) {
      var homeRect = homeGroup.getBoundingClientRect();
      if (y >= homeRect.top - DRAG_GAP && y <= homeRect.bottom + DRAG_GAP) {
        var homeList = homeGroup.querySelector('.task-folder-list');
        if (homeList) {
          return {
            container: homeList,
            folderId: homeGroup.dataset.folderId || '',
            group: homeGroup,
            index: homeGroup.classList.contains('is-collapsed')
              ? taskCardsIn(homeList).length
              : insertIndex(homeList)
          };
        }
      }
    }

    return { container: root, folderId: '', group: null, index: insertIndex(root) };
  }

  function startTaskDrag(event, card, listName, dayKey) {
    if (taskDrag || folderDrag || superfocusOn()) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    var container = card.parentNode;
    var containers = listContainers(listName);
    var allCards = [];
    containers.forEach(function (zone) {
      zone.cards = taskCardsIn(zone.container);
      allCards = allCards.concat(zone.cards);
    });
    if (!allCards.length) return;

    event.preventDefault();
    event.stopPropagation();

    var rects = {};
    allCards.forEach(function (item) {
      rects[item.dataset.id] = item.getBoundingClientRect();
    });

    var folderGroup = container.closest ? container.closest('.task-folder') : null;
    var ownIndex = taskCardsIn(container).indexOf(card);
    taskDrag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      card: card,
      container: container,
      folderGroup: folderGroup,
      listName: listName,
      dayKey: dayKey,
      folderId: containerFolderId(container),
      containers: containers,
      cards: taskCardsIn(container),
      rects: rects,
      oldIndex: ownIndex,
      targetIndex: ownIndex,
      targetContainer: container,
      targetFolderId: containerFolderId(container),
      targetGroup: folderGroup,
      targetCollapsed: false,
      shift: 0,
      dragging: false
    };

    window.addEventListener('pointermove', onTaskDragMove, { passive: false });
    window.addEventListener('pointerup', finishTaskDrag, { passive: false });
    window.addEventListener('pointercancel', cancelTaskDrag, { passive: false });
  }

  function applyDragOffsets(drag) {
    drag.containers.forEach(function (zone) {
      taskCardsIn(zone.container).forEach(function (item, index) {
        if (item === drag.card) return;
        var offset = 0;
        if (zone.container === drag.container && drag.targetContainer === drag.container) {
          if (drag.oldIndex < drag.targetIndex && index > drag.oldIndex && index <= drag.targetIndex) {
            offset = -drag.shift;
          } else if (drag.oldIndex > drag.targetIndex && index >= drag.targetIndex && index < drag.oldIndex) {
            offset = drag.shift;
          }
        } else if (zone.container === drag.container) {
          if (index > drag.oldIndex) offset = -drag.shift;
        } else if (zone.container === drag.targetContainer) {
          if (index >= drag.targetIndex) offset = drag.shift;
        }
        item.style.transform = offset ? 'translateY(' + offset + 'px)' : '';
      });
    });
  }

  function onTaskDragMove(event) {
    var drag = taskDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    var dy = event.clientY - drag.startY;

    if (!drag.dragging) {
      if (Math.abs(dy) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      drag.shift = drag.rects[drag.card.dataset.id].height + DRAG_GAP;
      drag.card.classList.add('is-dragging');
      /* The lifted card must not answer elementFromPoint, or it would hide the
         folder it is being dropped onto. */
      drag.card.style.pointerEvents = 'none';
      drag.containers.forEach(function (zone) {
        zone.container.classList.add('is-reordering');
      });
      if (drag.folderGroup) drag.folderGroup.classList.add('is-dragging');
    }
    if (event.cancelable) event.preventDefault();

    var zone = dropZoneAt(drag.listName, event.clientX, event.clientY,
      drag.card.dataset.id, drag.rects, drag.folderGroup);
    if (zone) {
      drag.targetContainer = zone.container;
      drag.targetFolderId = zone.folderId;
      drag.targetGroup = zone.group;
      drag.targetIndex = zone.index;
      drag.targetCollapsed = !!(zone.group &&
        zone.group.classList.contains('is-collapsed'));
    }

    drag.card.style.transform = 'translateY(' + dy + 'px) scale(1.012)';
    applyDragOffsets(drag);

    drag.containers.forEach(function (item) {
      if (!item.group) return;
      item.group.classList.toggle('is-drop-target',
        item.group === drag.targetGroup && !!drag.targetFolderId);
    });
  }

  function cleanTaskDrag(drag) {
    window.removeEventListener('pointermove', onTaskDragMove);
    window.removeEventListener('pointerup', finishTaskDrag);
    window.removeEventListener('pointercancel', cancelTaskDrag);
    if (!drag) return;
    drag.containers.forEach(function (zone) {
      zone.container.classList.remove('is-reordering');
      taskCardsIn(zone.container).forEach(function (item) {
        item.classList.remove('is-dragging');
        item.style.transform = '';
        item.style.transition = '';
        item.style.pointerEvents = '';
      });
      if (zone.group) zone.group.classList.remove('is-drop-target');
    });
    drag.card.style.pointerEvents = '';
    if (drag.folderGroup) drag.folderGroup.classList.remove('is-dragging');
  }

  function cancelTaskDrag(event) {
    var drag = taskDrag;
    if (!drag) return;
    if (event && event.pointerId !== drag.pointerId) return;
    taskDrag = null;
    cleanTaskDrag(drag);
  }

  function finishTaskDrag(event) {
    var drag = taskDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    taskDrag = null;

    if (!drag.dragging) {
      cleanTaskDrag(drag);
      return;
    }

    var oldRects = drag.rects;
    var cardId = drag.card.dataset.id;
    var movedFolders = drag.targetContainer !== drag.container;

    if (!movedFolders) {
      var oldOrder = taskCardsIn(drag.container).map(function (item) {
        return item.dataset.id;
      });
      var newOrder = oldOrder.filter(function (id) { return id !== cardId; });
      newOrder.splice(drag.targetIndex, 0, cardId);
      var changed = newOrder.join('|') !== oldOrder.join('|');
      cleanTaskDrag(drag);
      if (!changed) return;

      reorderTaskGroup(drag.listName, drag.dayKey, newOrder);
      renderAll();
      settleReorderedCards(drag.listName, oldRects);
      return;
    }

    var targetCards = taskCardsIn(drag.targetContainer).filter(function (item) {
      return item.dataset.id !== cardId;
    });
    var anchor = targetCards[drag.targetIndex] || null;
    var beforeId = anchor ? anchor.dataset.id : '';
    var afterId = !beforeId && drag.targetIndex > 0 && targetCards[drag.targetIndex - 1]
      ? targetCards[drag.targetIndex - 1].dataset.id
      : '';

    /* A file lands visible: a folded destination opens as the row arrives. */
    var targetFolder = drag.targetFolderId ? folderById(drag.targetFolderId) : null;
    if (targetFolder && drag.targetCollapsed) targetFolder.collapsed = false;
    var movedFolderId = drag.targetFolderId;

    cleanTaskDrag(drag);
    moveTaskToContainer(drag.listName, drag.dayKey, cardId, movedFolderId,
      beforeId, afterId);
    renderAll();
    settleReorderedCards(drag.listName, oldRects);
    vibrate(6);
    if (targetFolder) toast('Filed in ' + targetFolder.title);
    else toast('Removed from folder');
  }

  /* Cross-folder moves rewrite the folder link and the order in one pass, so
     the row keeps its place inside its new group and survives a reload. */
  function moveTaskToContainer(listName, dayKey, cardId, folderId, beforeId, afterId) {
    function rehome(array) {
      var index = -1;
      for (var i = 0; i < array.length; i += 1) {
        if (array[i].id === cardId) { index = i; break; }
      }
      if (index === -1) return false;

      var task = array.splice(index, 1)[0];
      task.folderId = folderId;

      var at = -1;
      if (beforeId) {
        for (var j = 0; j < array.length; j += 1) {
          if (array[j].id === beforeId) { at = j; break; }
        }
      } else if (afterId) {
        for (var k = 0; k < array.length; k += 1) {
          if (array[k].id === afterId) { at = k + 1; break; }
        }
      }
      if (at === -1) at = array.length;
      array.splice(at, 0, task);
      return true;
    }

    if (dayKey >= todayKey) rehome(state.tasks);

    if (dayKey === todayKey) {
      syncTodaySnapshot();
    } else {
      var record = state.days[dayKey];
      if (!record) record = state.days[dayKey] = { items: [], done: [] };
      if (!Array.isArray(record.items)) record.items = [];
      rehome(record.items);
    }
    save();
  }

  /* Replace only the slots the moved group already owns, so the other list
     (and any ungrouped rows around a folder) keeps its own order untouched. */
  function applyIdOrder(array, orderedIds) {
    var wanted = {};
    orderedIds.forEach(function (id) { wanted[id] = true; });

    var byId = {};
    var slots = [];
    array.forEach(function (item, index) {
      if (!wanted[item.id]) return;
      byId[item.id] = item;
      slots.push(index);
    });

    var present = orderedIds.filter(function (id) { return !!byId[id]; });
    slots.forEach(function (slot, index) {
      array[slot] = byId[present[index]];
    });
  }

  function reorderTaskGroup(listName, dayKey, orderedIds) {
    /* A past day's frozen copy reorders on its own; today and future days
       also write the live task order so the new plan survives a reload. */
    if (dayKey >= todayKey) applyIdOrder(state.tasks, orderedIds);

    if (dayKey === todayKey) {
      syncTodaySnapshot();
    } else {
      var record = state.days[dayKey];
      if (!record) record = state.days[dayKey] = { items: [], done: [] };
      if (!Array.isArray(record.items)) record.items = [];
      applyIdOrder(record.items, orderedIds);
    }
    save();
  }

  /* FLIP across every container in the list: a row that changed folders flies
     from where it was lifted to where it landed, while the rows it displaced
     glide apart. */
  function settleReorderedCards(listName, oldRects) {
    listContainers(listName).forEach(function (zone) {
      taskCardsIn(zone.container).forEach(function (card) {
        var previous = oldRects[card.dataset.id];
        if (!previous) return;
        var next = card.getBoundingClientRect();
        var delta = previous.top - next.top;
        if (!delta) return;

        card.style.transition = 'none';
        card.style.transform = 'translateY(' + delta + 'px)';
        void card.offsetHeight;
        window.requestAnimationFrame(function () {
          card.style.transition = '';
          window.requestAnimationFrame(function () {
            card.style.transform = '';
          });
        });
        window.setTimeout(function () {
          if (card.classList.contains('is-dragging')) return;
          card.style.transition = '';
          card.style.transform = '';
        }, 320);
      });
    });
  }

  /* ------------------------- folder reordering ---------------------------- */

  var folderDrag = null;

  function folderGroupsIn(root) {
    if (!root) return [];
    return Array.prototype.filter.call(root.children, function (child) {
      return child.classList && child.classList.contains('task-folder');
    });
  }

  function startFolderDrag(event, group) {
    if (folderDrag || taskDrag || superfocusOn()) return;
    if (event.pointerType === 'mouse' && event.button !== 0) return;
    var root = group.parentNode;
    var groups = folderGroupsIn(root);
    if (groups.length < 2) return;

    event.preventDefault();
    event.stopPropagation();

    var rects = {};
    groups.forEach(function (item) {
      rects[item.dataset.folderId] = item.getBoundingClientRect();
    });

    var index = groups.indexOf(group);
    folderDrag = {
      pointerId: event.pointerId,
      startY: event.clientY,
      group: group,
      root: root,
      groups: groups,
      rects: rects,
      oldIndex: index,
      targetIndex: index,
      shift: rects[group.dataset.folderId].height + DRAG_GAP,
      dragging: false
    };

    window.addEventListener('pointermove', onFolderDragMove, { passive: false });
    window.addEventListener('pointerup', finishFolderDrag, { passive: false });
    window.addEventListener('pointercancel', cancelFolderDrag, { passive: false });
  }

  function onFolderDragMove(event) {
    var drag = folderDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    var dy = event.clientY - drag.startY;

    if (!drag.dragging) {
      if (Math.abs(dy) < DRAG_THRESHOLD) return;
      drag.dragging = true;
      drag.group.classList.add('is-dragging');
      drag.group.style.pointerEvents = 'none';
      drag.root.classList.add('is-reordering');
    }
    if (event.cancelable) event.preventDefault();

    var index = 0;
    drag.groups.forEach(function (item) {
      if (item === drag.group) return;
      var rect = drag.rects[item.dataset.folderId];
      if (event.clientY > rect.top + rect.height / 2) index += 1;
    });
    drag.targetIndex = index;

    drag.group.style.transform = 'translateY(' + dy + 'px)';
    drag.groups.forEach(function (item, idx) {
      if (item === drag.group) return;
      var offset = 0;
      if (drag.oldIndex < drag.targetIndex && idx > drag.oldIndex && idx <= drag.targetIndex) {
        offset = -drag.shift;
      } else if (drag.oldIndex > drag.targetIndex && idx >= drag.targetIndex && idx < drag.oldIndex) {
        offset = drag.shift;
      }
      item.style.transform = offset ? 'translateY(' + offset + 'px)' : '';
    });
  }

  function cleanFolderDrag(drag) {
    window.removeEventListener('pointermove', onFolderDragMove);
    window.removeEventListener('pointerup', finishFolderDrag);
    window.removeEventListener('pointercancel', cancelFolderDrag);
    if (!drag) return;
    drag.root.classList.remove('is-reordering');
    drag.groups.forEach(function (item) {
      item.classList.remove('is-dragging');
      item.style.transform = '';
      item.style.transition = '';
      item.style.pointerEvents = '';
    });
  }

  function cancelFolderDrag(event) {
    var drag = folderDrag;
    if (!drag) return;
    if (event && event.pointerId !== drag.pointerId) return;
    folderDrag = null;
    cleanFolderDrag(drag);
  }

  function finishFolderDrag(event) {
    var drag = folderDrag;
    if (!drag || event.pointerId !== drag.pointerId) return;
    folderDrag = null;
    if (!drag.dragging) {
      cleanFolderDrag(drag);
      return;
    }

    var movedId = drag.group.dataset.folderId;
    var oldOrder = drag.groups.map(function (item) { return item.dataset.folderId; });
    var newOrder = oldOrder.filter(function (id) { return id !== movedId; });
    newOrder.splice(drag.targetIndex, 0, movedId);
    var oldRects = drag.rects;

    cleanFolderDrag(drag);
    if (newOrder.join('|') === oldOrder.join('|')) return;

    reorderFolders(newOrder);
    renderAll();
    settleReorderedFolders(oldRects);
    vibrate(4);
  }

  /* The folder array is the folder order everywhere, so the new order survives
     a reload and a cloud snapshot alike. */
  function reorderFolders(orderedIds) {
    var byId = {};
    state.folders.forEach(function (folder) { byId[folder.id] = folder; });
    var next = [];
    orderedIds.forEach(function (id) {
      if (!byId[id]) return;
      next.push(byId[id]);
      delete byId[id];
    });
    state.folders.forEach(function (folder) {
      if (byId[folder.id]) next.push(folder);
    });
    state.folders = next;
    save();
  }

  /* FLIP a node that changed place during a repaint. */
  function flipNode(node, delta) {
    node.style.transition = 'none';
    node.style.transform = 'translateY(' + delta + 'px)';
    void node.offsetHeight;
    node.style.transition = 'transform 0.34s cubic-bezier(0.22, 1, 0.36, 1)';
    window.requestAnimationFrame(function () {
      window.requestAnimationFrame(function () {
        node.style.transform = '';
      });
    });
    window.setTimeout(function () {
      if (node.classList.contains('is-dragging')) return;
      node.style.transition = '';
      node.style.transform = '';
    }, 460);
  }

  function settleReorderedFolders(oldRects) {
    [els.planList, els.nnList].forEach(function (root) {
      folderGroupsIn(root).forEach(function (group) {
        var previous = oldRects[group.dataset.folderId];
        if (!previous) return;
        var delta = previous.top - group.getBoundingClientRect().top;
        if (delta) flipNode(group, delta);
      });
    });
  }

  /* --------------------- completed-to-bottom motion ----------------------- */

  /* Measure every row that can sink or rise: top-level cards, folders and the
     cards living inside each folder's own list. */
  function captureEntryRects() {
    var rects = {};
    [els.planList, els.nnList].forEach(function (root) {
      if (!root) return;
      Array.prototype.forEach.call(root.children, function (child) {
        if (child.classList.contains('task-folder')) {
          rects['f:' + child.dataset.folderId] = child.getBoundingClientRect();
          /* Rows inside a folder move on their own too, so capture them under
             their own key instead of letting the folder carry them silently. */
          Array.prototype.forEach.call(
            child.querySelectorAll('.task-folder-list > .task-card'),
            function (card) {
              rects['c:' + card.dataset.id] = card.getBoundingClientRect();
            }
          );
        } else if (child.classList.contains('task-card')) {
          rects['t:' + child.dataset.id] = child.getBoundingClientRect();
        }
      });
    });
    return rects;
  }

  function animateEntryMoves(oldRects) {
    var moves = [];
    [els.planList, els.nnList].forEach(function (root) {
      if (!root) return;
      var folderDeltas = {};
      /* Measure every node before a single transform lands, so a folder that
         glides down does not inflate its children's own travel. */
      Array.prototype.forEach.call(root.children, function (child) {
        if (child.classList.contains('task-folder')) {
          var folderId = child.dataset.folderId;
          var previous = oldRects['f:' + folderId];
          var delta = previous ? previous.top - child.getBoundingClientRect().top : 0;
          folderDeltas[folderId] = delta || 0;
          if (delta) moves.push({ node: child, delta: delta });
        } else if (child.classList.contains('task-card')) {
          var previousCard = oldRects['t:' + child.dataset.id];
          if (!previousCard) return;
          var cardDelta = previousCard.top - child.getBoundingClientRect().top;
          if (cardDelta) moves.push({ node: child, delta: cardDelta });
        }
      });
      Array.prototype.forEach.call(
        root.querySelectorAll('.task-folder-list > .task-card'),
        function (card) {
          var previousCard = oldRects['c:' + card.dataset.id];
          if (!previousCard) return;
          var group = card.closest('.task-folder');
          var folderId = group ? group.dataset.folderId : '';
          /* The folder's own FLIP already moves its cards; only the remaining
             shift inside the folder is animated here. */
          var cardDelta = previousCard.top - card.getBoundingClientRect().top -
            (folderDeltas[folderId] || 0);
          if (cardDelta) moves.push({ node: card, delta: cardDelta });
        }
      );
    });
    moves.forEach(function (move) { flipNode(move.node, move.delta); });
  }

  function moveTaskByKeyboard(card, direction) {
    if (!card || !direction || taskDrag) return;
    var container = card.parentNode;
    var cards = taskCardsIn(container);
    var index = cards.indexOf(card);
    var next = index + direction;
    if (index === -1 || next < 0 || next >= cards.length) return;

    var oldRects = {};
    cards.forEach(function (item) {
      oldRects[item.dataset.id] = item.getBoundingClientRect();
    });
    var order = cards.map(function (item) { return item.dataset.id; });
    order.splice(index, 1);
    order.splice(next, 0, card.dataset.id);

    var listName = card.dataset.list;
    var folderId = containerFolderId(container);
    reorderTaskGroup(listName, card.dataset.dayKey, order);
    renderAll();
    settleReorderedCards(listName, oldRects);

    var fresh = findTaskContainer(listName, folderId);
    var focusTarget = null;
    taskCardsIn(fresh).some(function (item) {
      if (item.dataset.id !== card.dataset.id) return false;
      focusTarget = item.querySelector('.task-grip');
      return true;
    });
    if (focusTarget) {
      try { focusTarget.focus({ preventScroll: true }); } catch (err) { focusTarget.focus(); }
    }
  }

  /* -------------------------------- lists -------------------------------- */

  function renderLists(flash) {
    /* Read the selected day's own snapshot: a past day shows what it held,
       not whatever the list happens to contain today. Program items are not
       personal habits, so they never enter Ideal Day or Non-Negotiables. */
    var items = dayItems(selectedKey);
    var plan = items.filter(function (t) { return !t.recurring && !t.programId; });
    var activeHabits = items.filter(function (t) {
      return t.recurring && !t.programId && t.habitActive !== false;
    });

    fillList(els.planList, plan, els.planEmpty, flash, true);
    fillList(els.nnList, activeHabits, els.nnEmpty, flash, false);

    function countLabel(list, noun) {
      var done = list.filter(function (t) { return isDone(t.id, selectedKey); }).length;
      return list.length + ' ' + noun + (list.length === 1 ? '' : 's') +
        (list.length ? ' · ' + done + ' done' : '');
    }

    els.planCount.textContent = countLabel(plan, 'task');
    els.nnCount.textContent = countLabel(activeHabits, 'habit');
  }
  function linkedTaskFor(p, title) {
    var key = String(title || '').toLowerCase();
    for (var i = 0; i < state.tasks.length; i++) {
      var task = state.tasks[i];
      if (task.programId !== p.id) continue;
      if (String(task.programItem || task.title).toLowerCase() === key) return task;
    }
    return null;
  }

  function linkTaskToProgram(task, p, title) {
    task.programId = p.id;
    task.programItem = title;
    /* Program items are owned by the track: they stay out of the user's
       Non-Negotiables and off the live Today score. */
    task.recurring = true;
  }

  /* One-time repair for programs started before tasks carried a link: bind
     the matching task that is already in the list, never invent new ones. */
  function ensureProgramLinks() {
    var changed = false;
    state.programs.forEach(function (p) {
      if (!p.startedAt) return;
      p.items.forEach(function (title) {
        if (linkedTaskFor(p, title)) return;
        for (var i = 0; i < state.tasks.length; i++) {
          var task = state.tasks[i];
          if (task.programId) continue;
          if (task.title.toLowerCase() !== title.toLowerCase()) continue;
          linkTaskToProgram(task, p, title);
          changed = true;
          break;
        }
      });
    });
    if (changed) save();
  }

  /* ------------------------------ superfocus ----------------------------- */

  /* Every task on Today can be chosen for focus. */
  function focusablesToday() {
    var out = [];
    dayItems(todayKey).forEach(function (task) {
      if (task.programId) return;
      out.push({
        id: 'task:' + task.id,
        title: task.title,
        done: isDone(task.id, todayKey),
        kind: 'task'
      });
    });
    return out;
  }

  /* Stored targets are ids, so a task renamed or removed today can never
     leave a stale blur target behind. */
  function focusTargetsToday() {
    var valid = {};
    focusablesToday().forEach(function (item) { valid[item.id] = true; });
    return (state.focus.targets || []).filter(function (id) {
      return !!valid[id];
    });
  }

  function superfocusOn() {
    return !!state.focus.active && view === 'today' && selectedKey === todayKey;
  }

  function isFocusTarget(id) {
    return superfocusOn() && focusTargetsToday().indexOf(id) !== -1;
  }

  function setFocusTargets(next) {
    var seen = {};
    state.focus.targets = (next || []).filter(function (id) {
      if (typeof id !== 'string' || seen[id]) return false;
      seen[id] = true;
      return true;
    });
    save();
    renderAll();
  }

  function startSuperfocus() {
    if (!focusablesToday().length) {
      state.focus.active = false;
      save();
      renderAll();
      toast('Add a task first · Superfocus needs something to hold');
      return;
    }
    selectedKey = todayKey;
    view = 'today';
    state.view = view;
    state.focus.active = true;
    /* Start empty: the choosing happens on Today itself, by tapping. */
    state.focus.targets = [];
    /* Focus is a clean surface: entering it always leaves edit mode, so no
       delete × or edit affordance can survive on screen. */
    editMode = false;
    save();
    /* Hold the exact spot the switch was tapped: entering never scrolls. */
    var keepScroll = window.scrollY || window.pageYOffset || 0;
    renderAll();
    window.scrollTo(0, keepScroll);
    toast('Superfocus on · tap the tasks to keep sharp');
    vibrate(10);
  }

  function stopSuperfocus() {
    state.focus.active = false;
    state.focus.targets = [];
    save();
    renderAll();
    toast('Superfocus off');
  }

  function toggleFocusTarget(id) {
    var list = focusTargetsToday().slice();
    var index = list.indexOf(id);
    if (index === -1) list.push(id);
    else list.splice(index, 1);
    setFocusTargets(list);
  }

  function renderSuperfocus() {
    var on = superfocusOn();
    var targets = on ? focusTargetsToday() : [];

    if (els.focusSwitch) {
      els.focusSwitch.checked = on;
      /* Never disabled: the same switch is how Superfocus is turned off. */
      els.focusSwitch.disabled = false;
    }
    if (els.focusSwitchText) els.focusSwitchText.textContent = on ? 'ON' : 'OFF';

    document.body.classList.toggle('superfocus', on);
    if (els.viewToday) els.viewToday.classList.toggle('is-focusing', on);
    if (els.focusSub) {
      els.focusSub.textContent = on
        ? 'Tap a task on Today to keep it sharp. Tap it again to release it.'
        : 'Turn it on, then tap the tasks on Today you want to keep sharp.';
    }
    if (els.focusModeNote) {
      els.focusModeNote.textContent = !on
        ? 'Turn it on, then tap the tasks you want kept sharp'
        : targets.length
          ? targets.length + ' sharp · tap one to release · switch off to finish'
          : 'Nothing sharp yet · tap a task on Today';
    }

  }

  /* -------------------------------- render all ---------------------------- */

  /* A month of real outcomes: green for a cleared day, red for a lost one,
     and quiet grey for a day that carried nothing to judge. */
  function renderCalendar() {
    var year = calCursor.getFullYear();
    var month = calCursor.getMonth();
    var title = new Date(year, month, 1).toLocaleDateString(undefined, {
      month: 'long', year: 'numeric'
    });
    els.calMonth.textContent = title;

    els.calWeekdays.textContent = '';
    DAY_LABELS.forEach(function (label) {
      els.calWeekdays.appendChild(makeEl('span', 'cal-weekday', label.slice(0, 1)));
    });

    els.calGrid.textContent = '';
    var first = new Date(year, month, 1);
    var offset = first.getDay();
    var daysInMonth = new Date(year, month + 1, 0).getDate();

    for (var blank = 0; blank < offset; blank += 1) {
      var gap = makeEl('span', 'cal-cell is-blank');
      gap.setAttribute('aria-hidden', 'true');
      els.calGrid.appendChild(gap);
    }

    var wins = 0;
    var losses = 0;
    var rests = 0;
    for (var day = 1; day <= daysInMonth; day += 1) {
      var date = new Date(year, month, day);
      var key = keyOf(date);
      var future = key > todayKey;
      var result = future ? null : dayResult(key);
      var rest = !future && result.rest;
      /* Today is not lost until it is over: until the threshold is cleared (or
         the day closes), its cell carries a small red dot, not an L. */
      var pending = !future && key === todayKey && !rest &&
        result.total > 0 && !result.won;
      var stateName = future ? 'future'
        : rest ? 'rest'
          : pending ? 'pending'
            : (result.total === 0 ? 'empty' : (result.won ? 'win' : 'loss'));
      if (!future && rest) rests += 1;
      else if (!future && result.total && !pending) {
        if (result.won) wins += 1;
        else losses += 1;
      }

      var cell = makeEl('button', 'cal-cell is-' + stateName +
        (key === todayKey ? ' is-today' : '') +
        (key === selectedKey ? ' is-selected' : ''));
      cell.type = 'button';
      cell.appendChild(makeEl('span', 'cal-day', String(day)));
      if (!future) {
        cell.appendChild(pending
          ? makeEl('span', 'cal-mark is-pending')
          : makeEl('span', 'cal-mark',
            rest ? 'R' : result.total === 0 ? '·' : (result.won ? 'W' : 'L')));
      }

      var label = date.toLocaleDateString(undefined, {
        weekday: 'long', month: 'long', day: 'numeric'
      });
      label += future ? ' — not yet'
        : rest ? ' — rest day, streak frozen'
          : result.total === 0 ? ' — nothing scheduled'
            : pending ? ' — today, still open, ' + result.done + ' of ' +
              result.total + ' done'
              : ' — ' + (result.won ? 'WIN' : 'LOSS') + ', ' + result.done +
                ' of ' + result.total + ' done';
      cell.setAttribute('aria-label', label);
      cell.title = label;
      if (future) {
        cell.disabled = true;
      } else {
        cell.dataset.key = key;
        cell.addEventListener('click', function (event) {
          selectedKey = event.currentTarget.dataset.key;
          setView('today');
        });
      }
      els.calGrid.appendChild(cell);
    }

    /* A clean tally of the month on screen, plus the runs that cross it. */
    var streaks = winStreaks();
    var decided = wins + losses;
    var rate = decided ? Math.round((wins / decided) * 100) : null;

    els.calWins.textContent = String(wins);
    els.calLosses.textContent = String(losses);
    els.calRest.textContent = String(rests);
    els.calStreak.textContent = String(streaks.current);
    els.calBest.textContent = String(streaks.best);
    els.calRate.textContent = rate === null ? '—' : rate + '%';
  }

  /* A day's real outcome, with rest and empty days kept distinct from a
     loss so neither can quietly extend or end a run. */
  function dayTally(key) {
    if (isRestDay(key)) return 'rest';
    var result = dayResult(key);
    if (!result.total) return 'empty';
    return result.won ? 'win' : 'loss';
  }

  /* A run of wins only becomes a streak on its second day: one standalone win
     is still `0`, two in a row is `1`, three in a row is `2` and so on. */
  function streakFromRun(run) {
    return run > 1 ? run - 1 : 0;
  }

  /* The one streak walk the whole app reads: the header pill, the Calendar's
     Current and Best tiles are all this function, so no two numbers can drift.
     A run counts consecutive WIN days: today counts once it is won, and an
     open today (still in progress or with nothing scheduled) falls back to
     yesterday instead of ending the run behind it. Rest days freeze the run.
     Any other day ends it — a LOSS for sure, and also a day that carried
     nothing scheduled, so an old past run can never stay labelled "current"
     after the days since it have gone quiet. A lone win day is not a streak
     yet, so both tiles report the run's second day as `1` (see
     `streakFromRun`). */
  function winStreaks() {
    var current = 0;
    var cursor = todayKey;
    for (var guard = 0; guard < MAX_STREAK; guard += 1) {
      var mark = dayTally(cursor);
      if (mark === 'rest') {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      if (mark === 'win') {
        current += 1;
        cursor = shiftKey(cursor, -1);
        continue;
      }
      /* Today can still be won, or may simply have nothing on it yet, so it
         never ends the run behind it. */
      if (cursor === todayKey) {
        cursor = shiftKey(cursor, -1);
        continue;
      }
      break;
    }
    current = streakFromRun(current);

    var keys = Object.keys(state.days).concat(Object.keys(state.restDays || {})).sort();
    var best = current;
    if (keys.length) {
      var run = 0;
      for (var key = keys[0]; key <= todayKey; key = shiftKey(key, 1)) {
        var mark = dayTally(key);
        if (mark === 'rest' || mark === 'empty') continue;
        if (mark === 'win') {
          run += 1;
          var streak = streakFromRun(run);
          if (streak > best) best = streak;
        } else {
          run = 0;
        }
      }
    }
    return { current: current, best: best };
  }

  function applyView() {
    els.viewToday.hidden = view !== 'today';
    els.viewCalendar.hidden = view !== 'calendar';
    if (els.viewAccount) els.viewAccount.hidden = view !== 'account';

    var tabs = els.tabbar.querySelectorAll('.tab');
    Array.prototype.forEach.call(tabs, function (tab) {
      var on = tab.dataset.view === view;
      tab.classList.toggle('is-active', on);
      if (on) tab.setAttribute('aria-current', 'page');
      else tab.removeAttribute('aria-current');
    });
  }

  function renderAll(flash) {
    /* A repaint after midnight follows the open day forward, so a tick made
       just past midnight lands on the new day instead of the old one. */
    var nextToday = keyOf(new Date());
    if (nextToday !== todayKey && selectedKey === todayKey) selectedKey = nextToday;
    todayKey = nextToday;

    /* A repaint replaces the rows, so an in-flight gesture has no surface to
       finish on. Drop it cleanly before the DOM changes beneath it. */
    if (taskDrag) cancelTaskDrag();
    if (folderDrag) cancelFolderDrag();

    /* Automatic habits settle before anything paints, so Ideal Day,
       Non-Negotiables, the score and the Calendar all read the same state.
       If this repaint came from adopting a cloud snapshot, mirror the settled
       habits back up too; otherwise the row would keep disagreeing with the
       deterministic local result on every read. */
    if (evaluateHabits()) {
      save();
      if (cloud.applying && cloud.user) scheduleCloudSave();
    }

    /* Superfocus owns the screen: edit affordances are never painted on it. */
    if (superfocusOn()) editMode = false;

    renderWeek();
    renderProgress();
    renderRestState();
    renderLists(flash);
    if (els.folderSheet && !els.folderSheet.hidden) renderFolderManager();
    renderCalendar();
    renderAccount();

    document.body.classList.toggle('editing', editMode);
    els.editBtn.classList.toggle('is-on', editMode);
    els.editBtn.setAttribute('aria-pressed', editMode ? 'true' : 'false');

    applyView();
    renderSuperfocus();
  }

  function setView(next) {
    var target = next === 'calendar' || next === 'account' ? next : 'today';
    /* Superfocus is a committed state: tabs stay locked until it is exited. */
    if (superfocusOn() && target !== 'today') {
      toast('Superfocus is on · exit to switch tabs');
      return;
    }
    view = target;
    state.view = view;
    save();
    /* Reset before the repaint: a shorter view painted at the old, deeper
       offset leaves an empty strip above the tab bar on mobile. */
    window.scrollTo(0, 0);
    renderAll();
    if (window.scrollY !== 0) window.scrollTo(0, 0);
  }

  /* --------------------------------- sheet ------------------------------- */

  function showError(message) {
    els.formError.textContent = message;
    els.formError.hidden = false;
  }

  function clearError() {
    els.formError.hidden = true;
  }

  function applySheetMode() {
    els.taskExtras.hidden = false;
    els.sheetTitle.textContent = editingId ? 'Edit task' : 'New task';
    els.labelTitle.textContent = 'Task';
    els.labelWhy.textContent = 'Why it matters';
    els.fieldTitle.placeholder = 'What are you doing?';
    els.fieldWhy.placeholder = 'Where does this take you?';
  }

  function setFolderPicker(folderId) {
    if (!els.fieldFolder) return;
    els.fieldFolder.textContent = '';

    var none = document.createElement('option');
    none.value = '';
    none.textContent = 'No folder';
    els.fieldFolder.appendChild(none);

    state.folders.forEach(function (folder) {
      var option = document.createElement('option');
      option.value = folder.id;
      option.textContent = folder.title;
      els.fieldFolder.appendChild(option);
    });

    var create = document.createElement('option');
    create.value = '__new';
    create.textContent = '＋ New folder…';
    els.fieldFolder.appendChild(create);

    els.fieldFolder.value = folderById(folderId) ? folderId : '';
    if (els.fieldFolderName) els.fieldFolderName.value = '';
    if (els.fieldFolderNameRow) els.fieldFolderNameRow.hidden = true;
  }

  /* The sheet creates a folder only when the task is saved, so a cancelled
     edit leaves no orphan behind. An existing name is reused instead of
     growing a duplicate folder. */
  function folderChoice() {
    if (!els.fieldFolder) return { id: '' };
    var choice = els.fieldFolder.value;
    if (choice !== '__new') return { id: folderById(choice) ? choice : '' };

    var title = trimText(els.fieldFolderName ? els.fieldFolderName.value : '', MAX_TITLE);
    if (!title) {
      showError('Name the folder first.');
      if (els.fieldFolderName) els.fieldFolderName.focus();
      return null;
    }

    var existing = folderByName(title);
    if (existing) return { id: existing.id };

    var folder = { id: uid(), title: title, collapsed: false };
    state.folders.push(folder);
    return { id: folder.id };
  }

  function bindFolderPicker() {
    if (!els.fieldFolder) return;
    els.fieldFolder.addEventListener('change', function () {
      clearError();
      var creating = els.fieldFolder.value === '__new';
      if (els.fieldFolderNameRow) els.fieldFolderNameRow.hidden = !creating;
      if (!els.fieldFolderName) return;
      els.fieldFolderName.value = '';
      if (creating) {
        window.setTimeout(function () {
          try { els.fieldFolderName.focus(); } catch (err) {}
        }, 40);
      }
    });
    if (els.fieldFolderName) {
      els.fieldFolderName.addEventListener('input', function () {
        if (els.fieldFolderName.value.trim()) clearError();
      });
    }
  }

  /* --------------------------- folder manager ---------------------------- */

  /* The header button opens a lightweight manager, so folders can be created,
     renamed or removed without opening a task form first. */
  function folderTaskCount(folderId, key) {
    return dayItems(key).filter(function (task) {
      return task.folderId === folderId;
    }).length;
  }

  function renderFolderManager() {
    if (!els.folderManageList) return;
    els.folderManageList.textContent = '';

    state.folders.forEach(function (folder) {
      var row = document.createElement('li');
      row.className = 'folder-manage-row';
      row.dataset.folderId = folder.id;

      var icon = makeEl('span', 'folder-manage-icon');
      icon.innerHTML = FOLDER_SVG;

      var name = document.createElement('input');
      name.type = 'text';
      name.className = 'folder-manage-name';
      name.value = folder.title;
      name.dir = 'auto';
      name.maxLength = MAX_TITLE;
      name.setAttribute('aria-label', 'Rename ' + folder.title);

      var commit = function () {
        var next = trimText(name.value, MAX_TITLE);
        if (!next) {
          name.value = folder.title;
          return;
        }
        var duplicate = folderByName(next);
        if (duplicate && duplicate.id !== folder.id) {
          name.value = folder.title;
          toast('A folder with that name already exists');
          return;
        }
        if (next === folder.title) return;
        folder.title = next;
        save();
        renderAll();
        renderFolderManager();
      };
      name.addEventListener('change', commit);
      name.addEventListener('blur', commit);
      name.addEventListener('keydown', function (event) {
        if (event.key !== 'Enter') return;
        event.preventDefault();
        name.blur();
      });

      var count = makeEl('span', 'folder-manage-count',
        String(folderTaskCount(folder.id, selectedKey)));
      count.setAttribute('aria-hidden', 'true');
      count.title = 'Tasks on this day';

      var del = document.createElement('button');
      del.type = 'button';
      del.className = 'folder-manage-del';
      del.setAttribute('aria-label', 'Delete ' + folder.title);
      del.innerHTML = X_SVG;
      del.addEventListener('click', function () { deleteFolder(folder); });

      row.appendChild(icon);
      row.appendChild(name);
      row.appendChild(count);
      row.appendChild(del);
      els.folderManageList.appendChild(row);
    });

    if (els.folderManageEmpty) els.folderManageEmpty.hidden = state.folders.length > 0;
  }

  function createFolderFromSheet() {
    var title = trimText(els.folderNewName ? els.folderNewName.value : '', MAX_TITLE);
    if (!title) {
      els.folderError.textContent = 'Name the folder first.';
      els.folderError.hidden = false;
      if (els.folderNewName) els.folderNewName.focus();
      return;
    }

    var existing = folderByName(title);
    if (existing) {
      if (els.folderNewName) els.folderNewName.value = '';
      els.folderError.hidden = true;
      toast('That folder already exists');
      return;
    }

    state.folders.push({ id: uid(), title: title, collapsed: false });
    if (els.folderNewName) els.folderNewName.value = '';
    els.folderError.hidden = true;
    save();
    renderAll();
    renderFolderManager();
    vibrate(6);
    toast('✓ Folder created');
  }

  /* Deleting a folder never deletes its work: tasks simply return to the
     ungrouped part of their day. */
  function deleteFolder(folder) {
    askDelete('folder', folder.title, function () {
      state.folders = state.folders.filter(function (item) {
        return item.id !== folder.id;
      });
      state.tasks.forEach(function (task) {
        if (task.folderId === folder.id) task.folderId = '';
      });
      Object.keys(state.days || {}).forEach(function (key) {
        var record = state.days[key];
        if (!record || !Array.isArray(record.items)) return;
        record.items.forEach(function (item) {
          if (item.folderId === folder.id) item.folderId = '';
        });
      });
      save();
      renderAll();
      renderFolderManager();
      toast('Folder removed · tasks ungrouped');
    });
  }

  function openFolderSheet() {
    if (!els.folderSheet || superfocusOn()) return;
    els.folderError.hidden = true;
    if (els.folderNewName) els.folderNewName.value = '';
    renderFolderManager();
    els.folderSheet.hidden = false;
    document.body.classList.add('sheet-open');

    var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (finePointer) {
      window.setTimeout(function () {
        if (!els.folderSheet.hidden && els.folderNewName) els.folderNewName.focus();
      }, 60);
    }
  }

  function closeFolderSheet() {
    if (!els.folderSheet) return;
    els.folderSheet.hidden = true;
    if (els.sheet.hidden) document.body.classList.remove('sheet-open');
  }

  function openTaskSheet(task) {
    if (task && task.programId) return;
    editingId = task ? task.id : null;

    els.fieldTitle.value = task ? task.title : '';
    els.fieldWhy.value = task ? task.why : '';
    els.fieldTime.value = task ? task.time : '';
    setFolderPicker(task ? task.folderId : '');
    els.sheetDelete.hidden = !task;
    clearError();
    applySheetMode();
    showSheet();
  }

  function showSheet() {
    els.sheet.hidden = false;
    document.body.classList.add('sheet-open');

    var finePointer = window.matchMedia && window.matchMedia('(pointer: fine)').matches;
    if (finePointer) {
      window.setTimeout(function () {
        if (!els.sheet.hidden) els.fieldTitle.focus();
      }, 60);
    }
  }

  function closeSheet() {
    els.sheet.hidden = true;
    document.body.classList.remove('sheet-open');
    editingId = null;
  }

  function saveTask() {
    var wasEditing = !!editingId;
    var title = trimText(els.fieldTitle.value, MAX_TITLE);
    if (!title) {
      showError('Give the task a name first.');
      els.fieldTitle.focus();
      return;
    }

    var data = {
      title: title,
      why: trimText(els.fieldWhy.value, MAX_WHY),
      time: normalizeTime(els.fieldTime.value)
    };

    /* A folder is chosen or created here, not before the form is submitted:
       cancelling the sheet never leaves an empty folder behind. */
    var folder = folderChoice();
    if (!folder) return;

    /* A new task lands on the exact day being viewed, so a past or upcoming
       day can be filled in. Habits are never switched on by hand: a repeated
       pattern, or a folder routine completed together, earns the promotion. */
    var targetKey = selectedKey;

    if (editingId) {
      state.tasks.forEach(function (task) {
        if (task.id !== editingId) return;
        task.title = data.title;
        task.why = data.why;
        task.time = data.time;
        task.folderId = folder.id;
        /* Habits keep their automatic status untouched by an edit. */
        if (!task.recurring && !task.date) task.date = targetKey;
        /* A key stored by an older build could be empty (non-ASCII names
           used to strip to ""). Backfill it once, then keep it stable. */
        if (!task.key) task.key = streakKeyFor(data.title);
      });
      /* Every day but today renders its own sealed snapshot, so an edit made
         on a viewed day has to land in that day's copy too — including a
         frozen card whose task no longer exists in the live list. */
      if (targetKey !== todayKey) {
        var editRecord = state.days[targetKey];
        if (editRecord && Array.isArray(editRecord.items)) {
          editRecord.items.forEach(function (item) {
            if (item.id !== editingId) return;
            item.title = data.title;
            item.why = data.why;
            item.time = data.time;
            item.folderId = folder.id;
            if (!item.key) item.key = streakKeyFor(data.title);
          });
        }
      }
    } else {
      var created = {
        id: uid(),
        title: data.title,
        why: data.why,
        time: data.time,
        recurring: false,
        habitActive: true,
        habitSince: null,
        habitPausedAt: null,
        autoHabit: false,
        date: targetKey,
        key: streakKeyFor(data.title),
        folderId: folder.id,
        createdAt: Date.now()
      };
      state.tasks.unshift(created);
      /* A past day renders from its own frozen record, so a task added there
         has to join that record directly. */
      if (targetKey !== todayKey) {
        var record = state.days[targetKey];
        if (!record) record = state.days[targetKey] = { items: [], done: [] };
        if (!Array.isArray(record.items)) record.items = [];
        record.items.unshift(frozenTask(created));
      }
    }

    /* A task saved into a folded folder would vanish the moment the sheet
       closes; open that folder so the save is visible. */
    var savedFolder = folderById(folder.id);
    if (savedFolder) savedFolder.collapsed = false;

    save();
    closeSheet();
    renderAll();
    toast(wasEditing
      ? 'Task updated'
      : targetKey === todayKey
        ? 'Task added'
        : '✓ Task added to ' + fromKey(targetKey).toLocaleDateString(undefined, { month: 'short', day: 'numeric' }));
  }

  function saveSheet(event) {
    event.preventDefault();
    saveTask();
  }

  /* ------------------------- hold-to-confirm delete ----------------------- */

  /* Deleting is permanent, so every × opens this dialog instead of firing at
     once: the action only runs after a deliberate press-and-hold. Releasing
     early cancels, and the fill shows how much of the hold is left. */

  var CONFIRM_HOLD_MS = 900;
  var confirmCallback = null;
  var confirmOpener = null;
  var confirmStartAt = 0;
  var confirmRaf = 0;
  var confirmDone = false;

  var CONFIRM_COPY = {
    task: {
      title: 'Delete this task?',
      note: 'It leaves the day you delete it on; other days keep their own record.'
    },
    habit: {
      title: 'Delete this non-negotiable?',
      note: 'It leaves that day’s list; other days keep their own ticks.'
    },
    folder: {
      title: 'Delete this folder?',
      note: 'Its tasks stay in your day, just ungrouped.'
    }
  };

  function askDelete(kind, title, onConfirm) {
    var copy = CONFIRM_COPY[kind] || CONFIRM_COPY.task;
    confirmCallback = onConfirm;
    confirmOpener = document.activeElement;
    if (confirmOpener && typeof confirmOpener.blur === 'function') confirmOpener.blur();
    els.confirmTitle.textContent = copy.title;
    els.confirmItem.textContent = title || '';
    els.confirmNote.textContent = copy.note;
    resetConfirmHold();
    confirmDone = false;
    els.confirm.hidden = false;
    document.body.classList.add('confirm-open');
    window.setTimeout(function () {
      if (!els.confirm.hidden) els.confirmHold.focus();
    }, 40);
  }

  function closeConfirm(restoreFocus) {
    resetConfirmHold();
    confirmCallback = null;
    els.confirm.hidden = true;
    document.body.classList.remove('confirm-open');
    var opener = confirmOpener;
    confirmOpener = null;
    if (!restoreFocus || !opener) return;
    if (!document.contains(opener) || opener.offsetParent === null) return;
    try { opener.focus({ preventScroll: true }); } catch (err) { /* ignore */ }
  }

  function resetConfirmHold() {
    if (confirmRaf) {
      window.cancelAnimationFrame(confirmRaf);
      confirmRaf = 0;
    }
    confirmStartAt = 0;
    els.confirmHold.classList.remove('is-holding');
    els.confirmHold.style.setProperty('--hold', '0');
    els.confirmHoldText.textContent = 'Hold to delete';
  }

  function startConfirmHold(event) {
    if (event) event.preventDefault();
    if (els.confirm.hidden || confirmRaf || confirmDone) return;
    confirmStartAt = 0;
    els.confirmHold.classList.add('is-holding');
    els.confirmHoldText.textContent = 'Keep holding…';
    vibrate(6);
    confirmRaf = window.requestAnimationFrame(stepConfirmHold);
  }

  function stepConfirmHold(now) {
    confirmRaf = 0;
    if (!confirmStartAt) confirmStartAt = now;
    var ratio = Math.min(1, (now - confirmStartAt) / CONFIRM_HOLD_MS);
    els.confirmHold.style.setProperty('--hold', ratio.toFixed(4));
    if (ratio >= 1) {
      finishConfirmHold();
      return;
    }
    confirmRaf = window.requestAnimationFrame(stepConfirmHold);
  }

  function finishConfirmHold() {
    if (confirmDone) return;
    confirmDone = true;
    if (confirmRaf) {
      window.cancelAnimationFrame(confirmRaf);
      confirmRaf = 0;
    }
    els.confirmHold.style.setProperty('--hold', '1');
    els.confirmHold.classList.remove('is-holding');
    vibrate(18);
    var run = confirmCallback;
    closeConfirm(false);
    if (run) run();
  }

  /* Remove a task on the day it is deleted on without rewriting the rest of
     history: other days keep the copy and ticks they were lived with. */
  function purgeTasks(ids, key) {
    if (!ids.length) return;
    state.tasks = state.tasks.filter(function (t) { return ids.indexOf(t.id) === -1; });
    var record = state.days[key || todayKey];
    if (!record) return;
    record.items = (record.items || []).filter(function (item) {
      return ids.indexOf(item.id) === -1;
    });
    record.done = (record.done || []).filter(function (id) {
      return ids.indexOf(id) === -1;
    });
  }

  function removeTask(id, key) {
    purgeTasks([id], key);
    save();
    renderAll();
    toast('✓ Task deleted');
  }

  /* A day card can outlive the live task it came from, so the sheet needs to
     read the frozen copy when the task itself is already gone. */
  function dayItemById(id, key) {
    var record = state.days[key];
    var items = record && Array.isArray(record.items) ? record.items : [];
    for (var i = 0; i < items.length; i++) {
      if (items[i].id === id) return items[i];
    }
    return null;
  }

  function deleteFromSheet() {
    if (!editingId) return;
    var id = editingId;
    var task = state.tasks.filter(function (t) { return t.id === id; })[0];
    if (task && task.programId) return;
    var frozen = task ? null : dayItemById(id, selectedKey);
    if (!task && !frozen) return;
    var recurring = task ? !!task.recurring : !!frozen.recurring;
    var title = task ? task.title : frozen.title;
    var sheetKey = selectedKey;
    askDelete(recurring ? 'habit' : 'task', title, function () {
      closeSheet();
      removeTask(id, sheetKey);
    });
  }

  /* --------------------------------- toast ------------------------------- */

  /* A leading ✓ is rendered as its own green glyph, so confirmations read as
     a success at a glance rather than as plain status text. */
  function toast(message) {
    if (toastTimer) {
      window.clearTimeout(toastTimer);
      toastTimer = 0;
    }

    var text = String(message == null ? '' : message);
    var success = text.charAt(0) === '✓';
    els.toast.textContent = '';
    els.toast.classList.toggle('is-success', success);

    if (success) {
      var mark = makeEl('span', 'toast-check', '✓');
      mark.setAttribute('aria-hidden', 'true');
      els.toast.appendChild(mark);
      els.toast.appendChild(makeEl('span', 'toast-msg', text.slice(1).trim()));
    } else {
      els.toast.textContent = text;
    }

    els.toast.hidden = false;
    toastTimer = window.setTimeout(function () {
      els.toast.hidden = true;
      toastTimer = 0;
    }, 2400);
  }

  /* -------------------------------- events ------------------------------- */

  els.addBtn.addEventListener('click', function () { openTaskSheet(null); });

  /* Rest days are a deliberate choice, so a single tap toggles the selected
     date. They never score as a win or a loss, and they can only be claimed
     while the day still sits at 0 — no escape hatch once progress starts. */
  if (els.restToggle) {
    els.restToggle.addEventListener('click', function () {
      if (!state.restDays) state.restDays = {};
      if (isRestDay(selectedKey)) {
        delete state.restDays[selectedKey];
        toast('Rest day cleared');
      } else {
        if (dayResult(selectedKey).done > 0) {
          vibrate(14);
          toast('Rest day is locked · progress already started');
          return;
        }
        state.restDays[selectedKey] = true;
        toast('Rest day · streak frozen');
      }
      save();
      renderAll();
    });
  }

  els.calPrev.addEventListener('click', function () {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() - 1, 1);
    renderCalendar();
  });
  els.calNext.addEventListener('click', function () {
    calCursor = new Date(calCursor.getFullYear(), calCursor.getMonth() + 1, 1);
    renderCalendar();
  });

  els.editBtn.addEventListener('click', function () {
    editMode = !editMode;
    renderAll();
    if (editMode) toast('Tap × to delete, or a task to edit');
  });

  if (els.folderBtn) {
    els.folderBtn.addEventListener('click', openFolderSheet);
  }
  if (els.folderCreateForm) {
    els.folderCreateForm.addEventListener('submit', function (event) {
      event.preventDefault();
      createFolderFromSheet();
    });
  }
  if (els.folderNewName) {
    els.folderNewName.addEventListener('input', function () {
      if (els.folderNewName.value.trim()) els.folderError.hidden = true;
    });
  }
  if (els.folderSheetClose) els.folderSheetClose.addEventListener('click', closeFolderSheet);
  if (els.folderVeil) els.folderVeil.addEventListener('click', closeFolderSheet);

  Array.prototype.forEach.call(els.tabbar.querySelectorAll('.tab'), function (tab) {
    tab.addEventListener('click', function () {
      setView(tab.dataset.view);
    });
  });

  els.taskForm.addEventListener('submit', saveSheet);
  bindFolderPicker();
  if (els.accessForm) els.accessForm.addEventListener('submit', handleAccessSubmit);
  if (els.lockBtn) els.lockBtn.addEventListener('click', lockApp);
  if (els.authForm) els.authForm.addEventListener('submit', handleAuthSubmit);
  if (els.authResend) els.authResend.addEventListener('click', handleResend);
  if (els.authChangeEmail) els.authChangeEmail.addEventListener('click', handleChangeEmail);
  if (els.authCodeInput) {
    els.authCodeInput.addEventListener('input', handleCodeInput);
    els.authCodeInput.addEventListener('paste', handleCodePaste);
  }
  bindWeekNav();
  if (els.signOutBtn) els.signOutBtn.addEventListener('click', handleSignOut);
  els.sheetDelete.addEventListener('click', deleteFromSheet);
  els.sheetClose.addEventListener('click', closeSheet);
  els.sheetCancel.addEventListener('click', closeSheet);
  els.sheetVeil.addEventListener('click', closeSheet);

  els.confirmCancel.addEventListener('click', function () { closeConfirm(true); });
  els.confirmVeil.addEventListener('click', function () { closeConfirm(true); });

  els.confirmHold.addEventListener('pointerdown', startConfirmHold);
  ['pointerup', 'pointercancel', 'pointerleave'].forEach(function (type) {
    els.confirmHold.addEventListener(type, function () {
      if (!confirmDone) resetConfirmHold();
    });
  });
  els.confirmHold.addEventListener('contextmenu', function (event) {
    event.preventDefault();
  });
  els.confirmHold.addEventListener('keydown', function (event) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    if (event.repeat) {
      event.preventDefault();
      return;
    }
    startConfirmHold(event);
  });
  els.confirmHold.addEventListener('keyup', function (event) {
    if (event.key !== ' ' && event.key !== 'Enter') return;
    event.preventDefault();
    if (!confirmDone) resetConfirmHold();
  });

  els.fieldTitle.addEventListener('input', function () {
    if (!els.fieldTitle.value.trim()) return;
    clearError();
  });

  els.focusSwitch.addEventListener('change', function () {
    if (els.focusSwitch.checked) startSuperfocus();
    else stopSuperfocus();
  });

  document.addEventListener('keydown', function (event) {
    if (event.key !== 'Escape') return;
    if (!els.confirm.hidden) closeConfirm(true);
    else if (!els.sheet.hidden) closeSheet();
    else if (els.folderSheet && !els.folderSheet.hidden) closeFolderSheet();
    else if (superfocusOn()) stopSuperfocus();
  });

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      flushCloudSave({ keepalive: true });
      return;
    }
    syncFromStorage();
    rollover();
    retryCloudNow();
  });

  window.addEventListener('online', retryCloudNow);

  /* Coming back to the app is a reason to mirror the account row: another
     device may have changed it while this tab was in the background. */
  window.addEventListener('focus', function () { syncCloudNow(200); });

  window.addEventListener('pagehide', function () {
    flushCloudSave({ keepalive: true });
  });

  /* iOS can restore a standalone page from the back/forward cache. Repaint
     from storage so the day's ticks are never lost on the way back. */
  window.addEventListener('pageshow', function (event) {
    if (event.persisted) {
      resetPull();
      syncFromStorage();
      renderAll();
    }
    syncCloudNow(300);
  });

  /* ------------------------ pull to refresh + veil ------------------------ */

  /* There is no native pull-to-refresh here (overscroll is contained), so this
     replaces the grey sheet with AURA's own: dark glass, indigo/gold glow and a
     gold → violet spinner. Releasing past the trigger reloads the shell. */

  var PULL_MAX = 76;
  var PULL_TRIGGER = 52;
  var PULL_SLIDE = 64;
  var pull = { startY: 0, active: false, armed: false, loading: false };

  function setPull(distance) {
    if (!els.ptr) return;
    var d = Math.max(0, Math.min(PULL_MAX, distance));
    els.ptr.style.setProperty('--ptr', Math.min(d, PULL_SLIDE) + 'px');
    els.ptr.style.setProperty('--ptr-o', (d / PULL_MAX).toFixed(3));
    pull.armed = d >= PULL_TRIGGER;
    els.ptr.classList.toggle('is-armed', pull.armed);
    if (!pull.loading) els.ptrText.textContent = pull.armed ? 'Release to refresh' : 'Pull to refresh';
  }

  function canPull() {
    if (pull.loading || superfocusOn() || !els.sheet.hidden || !els.confirm.hidden) return false;
    return (window.scrollY || document.documentElement.scrollTop || 0) <= 0;
  }

  function resetPull() {
    pull.active = false;
    pull.loading = false;
    if (!els.ptr) return;
    els.ptr.classList.remove('is-loading', 'is-armed');
    setPull(0);
  }

  function beginReload() {
    if (!els.ptr) {
      window.location.reload();
      return;
    }
    setPull(PULL_MAX);
    pull.loading = true;
    els.ptr.classList.add('is-loading');
    els.ptrText.textContent = 'Refreshing';
    window.setTimeout(function () {
      window.location.reload();
    }, 420);
  }

  document.addEventListener('touchstart', function (event) {
    if (event.touches.length !== 1 || !canPull()) return;
    pull.startY = event.touches[0].clientY;
    pull.active = true;
  }, { passive: true });

  document.addEventListener('touchmove', function (event) {
    if (!pull.active) return;
    var dy = event.touches[0].clientY - pull.startY;
    if (dy <= 0) {
      setPull(0);
      if (dy < -8) pull.active = false;
      return;
    }
    if (!canPull()) {
      pull.active = false;
      setPull(0);
      return;
    }
    if (event.cancelable) event.preventDefault();
    setPull(dy * 0.55);
  }, { passive: false });

  document.addEventListener('touchend', function () {
    if (!pull.active) return;
    pull.active = false;
    if (pull.armed && !pull.loading) beginReload();
    else if (!pull.loading) setPull(0);
  }, { passive: true });

  document.addEventListener('touchcancel', function () {
    pull.active = false;
    if (!pull.loading) setPull(0);
  }, { passive: true });

  if (els.boot) {
    var dismissBoot = function () { els.boot.classList.add('is-gone'); };
    window.addEventListener('load', dismissBoot);
    window.setTimeout(dismissBoot, 900);
  }

  /* --------------------------------- boot -------------------------------- */

  function rollover() {
    var key = keyOf(new Date());
    if (key === todayKey) return;
    var followingToday = selectedKey === todayKey;
    todayKey = key;
    if (followingToday) selectedKey = key;
    /* A new day has its own tasks, so a running focus session keeps only the
       targets that still exist; anything new is picked by tapping. */
    if (state.focus.active) {
      state.focus.targets = focusTargetsToday();
      if (!focusablesToday().length) state.focus.active = false;
    }
    renderAll();
    /* The new day's snapshot is born empty, so every routine starts fresh. */
    save();
  }

  window.setInterval(rollover, 60000);

  /* iOS ignores user-scalable=no, so also close the gesture gaps. */
  ['gesturestart', 'gesturechange', 'gestureend'].forEach(function (type) {
    document.addEventListener(type, function (event) {
      event.preventDefault();
    }, { passive: false });
  });

  document.addEventListener('touchmove', function (event) {
    if (event.touches.length > 1) event.preventDefault();
  }, { passive: false });

  document.addEventListener('dblclick', function (event) {
    event.preventDefault();
  }, { passive: false });

  /* The shell is cached by a service worker, and GitHub Pages serves every
     file (sw.js included) with max-age=600. Without this, a returning install
     can keep running yesterday's app.js against today's index.html — which is
     how the account gate once stayed hidden. So: never trust the HTTP cache
     for sw.js, look for a new worker on load and whenever the app comes back
     to the foreground, take over a waiting worker at once, and reload once
     when a newer worker has claimed this page. */
  if ('serviceWorker' in navigator && window.isSecureContext) {
    /* Captured before registering: a page that was already controlled is the
       one that may be running an older shell. */
    var hadController = !!navigator.serviceWorker.controller;
    var swReloaded = false;
    var shellModalOpen = function () {
      return [els.sheet, els.folderSheet, els.confirm].some(function (el) {
        return el && !el.hidden;
      });
    };
    var reloadForNewShell = function () {
      if (swReloaded) return;
      /* Never pull the page out from under a half-typed sheet: that edit is
         picked up on the next normal visit instead. */
      if (shellModalOpen()) return;
      try {
        if (window.sessionStorage.getItem('aura.sw.reloaded') === '1') return;
        window.sessionStorage.setItem('aura.sw.reloaded', '1');
      } catch (err) {}
      swReloaded = true;
      window.location.reload();
    };

    navigator.serviceWorker.addEventListener('controllerchange', function () {
      /* Only a worker that replaced one which already controlled this page
         needs a reload; the first install must not reload a fresh visit. */
      if (hadController) reloadForNewShell();
    });

    window.addEventListener('load', function () {
      navigator.serviceWorker.register('./sw.js', { updateViaCache: 'none' })
        .then(function (registration) {
          if (registration.waiting) {
            registration.waiting.postMessage({ type: 'SKIP_WAITING' });
          }
          return registration.update();
        })
        .catch(function () {
          /* Registration is optional; the app runs without it. */
        });
    });

    document.addEventListener('visibilitychange', function () {
      if (document.hidden) return;
      navigator.serviceWorker.getRegistration().then(function (registration) {
        if (!registration) return;
        if (registration.waiting) registration.waiting.postMessage({ type: 'SKIP_WAITING' });
        registration.update().catch(function () {});
      }).catch(function () {});
    });
  }

  ensureProgramLinks();
  /* A saved session may point at yesterday's one-day tasks; re-target it to
     today's work before the first paint. */
  if (state.focus.active) {
    state.focus.targets = focusTargetsToday();
    if (!focusablesToday().length) state.focus.active = false;
  }
  renderAll();
  save();

  /* Access-code gate first, then the Supabase account gate. Both persist
     per browser/device; the account session is restored on every load. */
  updateAccountUI();
  if (isUnlocked()) afterUnlock(); else showAccessGate();
})();
