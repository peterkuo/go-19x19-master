'use strict';

(() => {
  const E = GoEngine;
  const AI = GoAI;
  const Classics = GoClassics;
  const P2P = GoP2P;

  const PREFS_KEY = 'go-19x19-master.prefs';
  const PREFS_SCHEMA_VERSION = 1;
  const LANG_KEY = 'go-19x19-master.language';
  const LEVEL_KEY = 'go-19x19-master.level';
  const KOMI_KEY = 'go-19x19-master.komi';
  const EVAL_STRENGTH_KEY = 'go-19x19-master.evalStrength';
  const RULE_KEY = 'go-19x19-master.rule';
  const TOUCH_CONFIRM_KEY = 'go-19x19-master.touchConfirm';
  const ALL_STORAGE_KEYS = [PREFS_KEY, LANG_KEY, LEVEL_KEY, KOMI_KEY, EVAL_STRENGTH_KEY, RULE_KEY, TOUCH_CONFIRM_KEY];

  // DOM Elements
  const $ = id => document.getElementById(id);
  const el = {
    appTitle: $('appTitle'),
    modeBadge: $('modeBadge'),
    version: $('version'),
    levelSelect: $('levelSelect'),
    language: $('language'),
    quickShareBtn: $('quickShareBtn'),
    help: $('help'),
    turnDot: $('turnDot'),
    statusText: $('statusText'),
    capturesInfo: $('capturesInfo'),
    resumeAiBtn: $('resumeAiBtn'),
    backToStudyBtn: $('backToStudyBtn'),
    localAssistSelect: $('localAssistSelect'),
    pvpRulesBtn: $('pvpRulesBtn'),
    statusMeta: $('statusMeta'),
    scoringBanner: $('scoringBanner'),
    scoringHeadline: $('scoringHeadline'),
    scoringScoreLine: $('scoringScoreLine'),
    resumePlayBtn: $('resumePlayBtn'),
    confirmScoreBtn: $('confirmScoreBtn'),
    pvpConsentBanner: $('pvpConsentBanner'),
    pvpConsentText: $('pvpConsentText'),
    pvpAcceptBtn: $('pvpAcceptBtn'),
    pvpDeclineBtn: $('pvpDeclineBtn'),
    moveLog: $('moveLog'),
    boardWrap: $('boardWrap'),
    evalBar: $('evalBar'),
    evalBarFill: $('evalBarFill'),
    boardSvg: $('boardSvg'),
    boardLoupe: $('boardLoupe'),
    loupeSvg: $('loupeSvg'),
    loupeCoord: $('loupeCoord'),
    touchConfirmBar: $('touchConfirmBar'),
    touchConfirmBtn: $('touchConfirmBtn'),
    touchConfirmCoord: $('touchConfirmCoord'),
    touchCancelBtn: $('touchCancelBtn'),
    touchConfirmToggle: $('touchConfirmToggle'),
    playBar: $('playBar'),
    undoBtn: $('undoBtn'),
    redoBtn: $('redoBtn'),
    swapBtn: $('swapBtn'),
    passBtn: $('passBtn'),
    evalBtn: $('evalBtn'),
    evalStrengthSelect: $('evalStrengthSelect'),
    newGameQuickBtn: $('newGameQuickBtn'),
    menuBtn: $('menuBtn'),
    setupBar: $('setupBar'),
    setupBrushBlack: $('setupBrushBlack'),
    setupBrushWhite: $('setupBrushWhite'),
    setupBrushEmpty: $('setupBrushEmpty'),
    setupTurnBtn: $('setupTurnBtn'),
    setupRuleBtn: $('setupRuleBtn'),
    setupKomiBtn: $('setupKomiBtn'),
    setupShareBtn: $('setupShareBtn'),
    setupClearBtn: $('setupClearBtn'),
    setupCancelBtn: $('setupCancelBtn'),
    setupStartBtn: $('setupStartBtn'),
    studyBar: $('studyBar'),
    studyTitle: $('studyTitle'),
    studyMeta: $('studyMeta'),
    studyNote: $('studyNote'),
    studyMoves: $('studyMoves'),
    studyFirstBtn: $('studyFirstBtn'),
    studyPrevBtn: $('studyPrevBtn'),
    studyPlayBtn: $('studyPlayBtn'),
    studyPlayLabel: $('studyPlayLabel'),
    studyNextBtn: $('studyNextBtn'),
    studyEvalBtn: $('studyEvalBtn'),
    studyGuessBtn: $('studyGuessBtn'),
    studyHintBtn: $('studyHintBtn'),
    studyTakeoverBtn: $('studyTakeoverBtn'),
    studyShareBtn: $('studyShareBtn'),
    studyListBtn: $('studyListBtn'),
    studyExitBtn: $('studyExitBtn'),
    studyStatus: $('studyStatus'),
    studyGuessStats: $('studyGuessStats'),
    helpDialog: $('helpDialog'),
    newGameDialog: $('newGameDialog'),
    newGameBtn: $('newGameBtn'),
    newGameSideRow: $('newGameSideRow'),
    optSideBlack: $('optSideBlack'),
    optSideWhite: $('optSideWhite'),
    optRuleChinese: $('optRuleChinese'),
    optRuleJapanese: $('optRuleJapanese'),
    optHandicapSelect: $('optHandicapSelect'),
    modesDialog: $('modesDialog'),
    soloAiBtn: $('soloAiBtn'),
    pvpModeBtn: $('pvpModeBtn'),
    studyLibraryBtn: $('studyLibraryBtn'),
    endgameBtn: $('endgameBtn'),
    ioModeBtn: $('ioModeBtn'),
    resignMenuBtn: $('resignMenuBtn'),
    studyDialog: $('studyDialog'),
    studySearch: $('studySearch'),
    studyCats: $('studyCats'),
    studyList: $('studyList'),
    ioDialog: $('ioDialog'),
    ioCopySgfBtn: $('ioCopySgfBtn'),
    ioCopyMovesBtn: $('ioCopyMovesBtn'),
    ioDownloadSgfBtn: $('ioDownloadSgfBtn'),
    ioDownloadTxtBtn: $('ioDownloadTxtBtn'),
    ioImportInput: $('ioImportInput'),
    ioImportBtn: $('ioImportBtn'),
    shareDialog: $('shareDialog'),
    shareRoomBox: $('shareRoomBox'),
    shareRoomLinkBtn: $('shareRoomLinkBtn'),
    shareRoomQrBtn: $('shareRoomQrBtn'),
    shareRoomDesc: $('shareRoomDesc'),
    nativeShareBtn: $('nativeShareBtn'),
    shareBoardBtn: $('shareBoardBtn'),
    showQrBtn: $('showQrBtn'),
    copyShareUrlBtn: $('copyShareUrlBtn'),
    copyNotationBtn: $('copyNotationBtn'),
    qrDialog: $('qrDialog'),
    qrBox: $('qrBox'),
    qrCaption: $('qrCaption'),
    pvpDialog: $('pvpDialog'),
    pvpLobbyView: $('pvpLobbyView'),
    pvpActiveView: $('pvpActiveView'),
    pvpTabCreate: $('pvpTabCreate'),
    pvpTabJoin: $('pvpTabJoin'),
    pvpTabLocal: $('pvpTabLocal'),
    pvpPaneCreate: $('pvpPaneCreate'),
    pvpPaneJoin: $('pvpPaneJoin'),
    pvpPaneLocal: $('pvpPaneLocal'),
    pvpRuleSelect: $('pvpRuleSelect'),
    pvpKomiSelect: $('pvpKomiSelect'),
    pvpAssistSelect: $('pvpAssistSelect'),
    pvpCreateBtn: $('pvpCreateBtn'),
    pvpCodeInput: $('pvpCodeInput'),
    pvpJoinBtn: $('pvpJoinBtn'),
    pvpLocalRuleSelect: $('pvpLocalRuleSelect'),
    pvpLocalKomiSelect: $('pvpLocalKomiSelect'),
    pvpLocalAssistSelect: $('pvpLocalAssistSelect'),
    pvpStartLocalBtn: $('pvpStartLocalBtn'),
    pvpCodeDisplay: $('pvpCodeDisplay'),
    pvpQrBox: $('pvpQrBox'),
    pvpModalStatus: $('pvpModalStatus'),
    pvpMidAssistRow: $('pvpMidAssistRow'),
    pvpMidAssistSelect: $('pvpMidAssistSelect'),
    pvpCopyBtn: $('pvpCopyBtn'),
    pvpLeaveBtn: $('pvpLeaveBtn'),
    pvpErrorText: $('pvpErrorText'),
    errorEscapeBar: $('errorEscapeBar'),
    errorResetBtn: $('errorResetBtn'),
    errorReloadBtn: $('errorReloadBtn'),
    appToast: $('appToast')
  };

  // App State
  let langPref = 'auto';
  let lang = 'en';
  let aiLevel = 2;
  let defaultRule = E.DEFAULT_RULE;
  let defaultKomi = E.DEFAULT_KOMI;
  let touchConfirmOn = true;
  let bgTheme = 'warm';
  let bgCustom = '#f4f1e8';
  let pendingTouchIdx = -1;

  // R163 eye-care background presets & WCAG luminance derivation
  const BG_PRESETS = {
    warm: { bg: '#f4f1e8', surface: '#fbf9f3', surface2: '#ece7da', ink: '#2c2a26', muted: '#5f5b52', line: '#dad4c5', accent: '#38574a', accentInk: '#f7f5ee', danger: '#9f352b', dark: false },
    parchment: { bg: '#dfd9cb', surface: '#e8e2d5', surface2: '#d5cebe', ink: '#27231e', muted: '#524b41', line: '#c4bba8', accent: '#355245', accentInk: '#ffffff', danger: '#9b2c23', dark: false },
    sage: { bg: '#d3dfd4', surface: '#dfe9e0', surface2: '#c8d6c9', ink: '#1e2820', muted: '#465448', line: '#b4c6b6', accent: '#2c5540', accentInk: '#ffffff', danger: '#9b2c23', dark: false },
    slate: { bg: '#d4dce3', surface: '#e0e7ed', surface2: '#c8d2dc', ink: '#1d252d', muted: '#47535f', line: '#b2beca', accent: '#2b4f6e', accentInk: '#ffffff', danger: '#9b2c23', dark: false },
    walnut: { bg: '#231f1b', surface: '#2e2923', surface2: '#3a332b', ink: '#f3ece0', muted: '#c2b6a3', line: '#4d443a', accent: '#7da68d', accentInk: '#141c17', danger: '#e06c62', dark: true },
    charcoal: { bg: '#161918', surface: '#202523', surface2: '#2a312e', ink: '#eef1ed', muted: '#b1bbb5', line: '#3b4440', accent: '#7bb396', accentInk: '#111814', danger: '#e06c62', dark: true }
  };
  function hexToRgb(hex) {
    const m = /^#?([0-9a-f]{6})$/i.exec(String(hex || ''));
    if (!m) return null;
    const n = parseInt(m[1], 16);
    return [(n >> 16) & 255, (n >> 8) & 255, n & 255];
  }
  function rgbToHex(r, g, b) {
    const c = v => Math.max(0, Math.min(255, Math.round(v))).toString(16).padStart(2, '0');
    return '#' + c(r) + c(g) + c(b);
  }
  function relLum([r, g, b]) {
    const f = c => { const s = c / 255; return s <= 0.03928 ? s / 12.92 : Math.pow((s + 0.055) / 1.055, 2.4); };
    return 0.2126 * f(r) + 0.7152 * f(g) + 0.0722 * f(b);
  }
  function deriveCustomPalette(hex) {
    const rgb = hexToRgb(hex) || [244, 241, 232];
    const dark = relLum(rgb) < 0.32;
    const sh = d => rgbToHex(rgb[0] + d, rgb[1] + d, rgb[2] + d);
    return {
      bg: rgbToHex(...rgb),
      surface: sh(dark ? 14 : 11),
      surface2: sh(dark ? 26 : -14),
      ink: dark ? '#f2f0eb' : '#1f1d1a',
      muted: dark ? '#c2beb5' : '#4a4640',
      line: sh(dark ? 44 : -32),
      accent: dark ? '#7cb396' : '#2f5242',
      accentInk: dark ? '#101814' : '#ffffff',
      danger: dark ? '#e06c62' : '#9f352b',
      dark
    };
  }
  function applyBgTheme(key, customHex) {
    const p = key === 'custom' ? deriveCustomPalette(customHex) : (BG_PRESETS[key] || BG_PRESETS.warm);
    const rs = document.documentElement.style;
    rs.setProperty('--bg', p.bg);
    rs.setProperty('--surface', p.surface);
    rs.setProperty('--surface-2', p.surface2);
    rs.setProperty('--ink', p.ink);
    rs.setProperty('--muted', p.muted);
    rs.setProperty('--line', p.line);
    rs.setProperty('--border', p.line);
    rs.setProperty('--accent', p.accent);
    rs.setProperty('--accent-ink', p.accentInk);
    rs.setProperty('--danger', p.danger);
    document.body.dataset.bgDark = p.dark ? '1' : '0';
    const meta = document.querySelector('meta[name="theme-color"]');
    if (meta) meta.setAttribute('content', p.bg);
    const picker = $('bgColorPicker');
    if (picker) picker.value = key === 'custom' ? p.bg : (BG_PRESETS[key]?.bg || '#f4f1e8');
    document.querySelectorAll('.bg-swatch').forEach(btn => {
      btn.setAttribute('aria-checked', String(btn.dataset.bgTheme === key));
    });
  }
  let touchDragging = false;
  let pendingUndoProposal = false;
  let evalStrength = 'deep';
  let humanColor = E.BLACK;
  let mode = 'ai'; // 'ai' | 'local' | 'online' | 'spectate' | 'study' | 'setup'
  let state = E.createState({ ruleset: defaultRule, komi: defaultKomi });
  let hoverIdx = -1;
  let evalOn = false;
  let evalLoading = false;
  let evalResults = [];
  let hoverEvalResult = null;
  let hoverEvalTimer = null;
  let hoverEvalSeq = 0;
  let aiThinking = false;
  let aiTimer = null;

  // Setup mode state
  let setupBrush = E.BLACK;
  let setupBackupState = null;

  // Study mode state
  let studyItem = null;
  let studyMoves = [];
  let studyIndex = 0;
  let studyPlayTimer = null;
  let studyGuessMode = false;
  let evalPausedByGuess = false;
  let studyHintStage = 0; // 0 = none, 1 = region/line, 2 = exact point
  let studyGuessPlies = 0;
  let studyGuessPureHits = 0;
  let studyHintCount = 0;
  let studyPlyRecorded = false;
  let studyPlyHadWrong = false;
  let studyPlyUsedHint = false;
  let studyReturnSnapshot = null;
  let studyCategory = 'all';

  // Two-player & P2P state
  let assistRule = 'off'; // 'off' | 'both' | 'black' | 'white'
  let pvpSession = null;
  let pvpMyColor = E.BLACK;
  let pvpRoomCode = '';
  let pvpSpectatorCount = 0;
  let pendingAssistProposal = null;
  let scoreRev = 0;
  let myScoreAgreed = false;
  let peerScoreAgreed = false;

  // Defensive storage helpers (schemaVersion + safe JSON fallback; archive-isolation safe)
  function safeGet(k, fb) {
    try { return localStorage.getItem(k) ?? fb; } catch { return fb; }
  }
  function safeSet(k, v) {
    try { localStorage.setItem(k, String(v)); } catch {}
  }
  function safeRemove(k) {
    try { localStorage.removeItem(k); } catch {}
  }
  function readPrefsSnapshot() {
    try {
      const raw = localStorage.getItem(PREFS_KEY);
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      if (!parsed || typeof parsed !== 'object' || parsed.schemaVersion !== PREFS_SCHEMA_VERSION) return null;
      return parsed;
    } catch {
      return null;
    }
  }
  function persistPrefs() {
    safeSet(LANG_KEY, langPref);
    safeSet(LEVEL_KEY, aiLevel);
    safeSet(RULE_KEY, defaultRule);
    safeSet(KOMI_KEY, defaultKomi);
    safeSet(EVAL_STRENGTH_KEY, evalStrength);
    safeSet(TOUCH_CONFIRM_KEY, touchConfirmOn ? '1' : '0');
    try {
      localStorage.setItem(PREFS_KEY, JSON.stringify({
        schemaVersion: PREFS_SCHEMA_VERSION,
        lang: langPref,
        level: aiLevel,
        rule: defaultRule,
        komi: defaultKomi,
        evalStrength,
        touchConfirm: touchConfirmOn,
        bgTheme,
        bgCustom
      }));
    } catch {}
  }

  // Global error escape hatch (never blocks normal gameplay)
  function showErrorEscape() {
    if (el.errorEscapeBar) el.errorEscapeBar.hidden = false;
  }
  window.addEventListener('error', ev => {
    const msg = String(ev && ev.message || '');
    if (/ResizeObserver loop/i.test(msg)) return;
    showErrorEscape();
  });
  window.addEventListener('unhandledrejection', () => {
    showErrorEscape();
  });
  if (el.errorResetBtn) {
    el.errorResetBtn.addEventListener('click', () => {
      for (const k of ALL_STORAGE_KEYS) safeRemove(k);
      try { history.go(0); } catch {}
    });
  }
  if (el.errorReloadBtn) {
    el.errorReloadBtn.addEventListener('click', () => {
      try { history.go(0); } catch {}
    });
  }

  // Translation helper
  function t(key, vars) {
    const dict = messages[lang] || messages.en;
    let s = dict[key] || messages.en[key] || '';
    if (vars) {
      for (const [k, v] of Object.entries(vars)) {
        s = s.replaceAll('{' + k + '}', String(v));
      }
    }
    return s;
  }

  // Toast near trigger element (top-layer popover="manual", ~1.8s smooth fade-out, no layout shift)
  let toastTimer = null;
  let toastFadeTimer = null;
  function showToast(text, anchorEl) {
    const box = el.appToast;
    if (!box) return;
    if (toastTimer) clearTimeout(toastTimer);
    if (toastFadeTimer) clearTimeout(toastFadeTimer);
    box.classList.remove('is-leaving');
    box.textContent = text;
    try {
      if (box.matches(':popover-open')) box.hidePopover();
      box.showPopover();
    } catch {
      box.style.display = 'block';
    }
    const rect = anchorEl && anchorEl.getBoundingClientRect ? anchorEl.getBoundingClientRect() : null;
    const bw = box.offsetWidth || 200;
    const bh = box.offsetHeight || 38;
    let left = (window.innerWidth - bw) / 2;
    let top = window.innerHeight - bh - 24;
    if (rect && rect.width > 0) {
      left = Math.max(12, Math.min(window.innerWidth - bw - 12, rect.left + rect.width / 2 - bw / 2));
      top = rect.top > bh + 16 ? rect.top - bh - 8 : rect.bottom + 8;
      top = Math.max(12, Math.min(window.innerHeight - bh - 12, top));
    }
    box.style.position = 'fixed';
    box.style.left = Math.round(left) + 'px';
    box.style.top = Math.round(top) + 'px';
    toastTimer = setTimeout(() => {
      box.classList.add('is-leaving');
      toastFadeTimer = setTimeout(() => {
        box.classList.remove('is-leaving');
        try { box.hidePopover(); } catch { box.style.display = 'none'; }
      }, 240);
    }, 1560);
  }

  function cleanCanonicalUrl() {
    if (location.protocol === 'file:') return 'https://peterkuo.github.io/go-19x19-master/';
    return location.origin + location.pathname;
  }

  // R053: Prefer navigator.share, gracefully fall back to copying the clean URL + 1.8s toast
  async function nativeShareLink(url, anchorEl) {
    const shareUrl = url || cleanCanonicalUrl();
    if (navigator.share) {
      try {
        await navigator.share({
          title: t('appTitle'),
          text: t('appTitle'),
          url: shareUrl
        });
        return;
      } catch (err) {
        if (err && err.name === 'AbortError') return;
      }
    }
    copyText(shareUrl, anchorEl);
  }

  function copyText(text, anchorEl) {
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(
        () => showToast(t('copied'), anchorEl),
        () => fallbackCopy(text, anchorEl)
      );
    } else {
      fallbackCopy(text, anchorEl);
    }
  }

  function fallbackCopy(text, anchorEl) {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.style.position = 'fixed';
    ta.style.opacity = '0';
    document.body.appendChild(ta);
    ta.select();
    let ok = false;
    try { ok = document.execCommand('copy'); } catch {}
    ta.remove();
    showToast(ok ? t('copied') : t('copyFailed'), anchorEl);
  }

  function downloadFile(filename, content, mime, anchorEl) {
    const blob = new Blob([content], { type: mime });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.setAttribute('href', url);
    a.setAttribute('download', filename);
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
    showToast(t('downloaded'), anchorEl);
  }

  // Render QR <svg> directly via QrEncode(url, 'svg', ...)
  function renderQrInto(container, url) {
    container.replaceChildren();
    try {
      const svgText = QrEncode(url, 'svg', { ecc: 'medium', border: 2 });
      const parser = new DOMParser();
      const doc = parser.parseFromString(svgText, 'image/svg+xml');
      const svgEl = doc.documentElement;
      if (svgEl && svgEl.tagName.toLowerCase() === 'svg') {
        container.appendChild(document.importNode(svgEl, true));
      }
    } catch {
      container.textContent = url;
    }
  }

  function buildShareUrl() {
    const base = location.protocol === 'file:'
      ? 'https://peterkuo.github.io/go-19x19-master/'
      : (location.origin + location.pathname);
    const u = new URL(base);
    if (mode === 'online' && pvpRoomCode) {
      u.searchParams.set('room', pvpRoomCode);
      return u.toString();
    }
    let hasInit = false;
    for (let i = 0; i < E.CELLS; i++) if (state.initialBoard[i] !== E.EMPTY) { hasInit = true; break; }
    if (hasInit || state.initialTurn !== E.BLACK) {
      const initSt = E.createState({ board: state.initialBoard, turn: state.initialTurn, komi: state.komi });
      u.searchParams.set('pos', E.encodePosition(initSt));
    } else if (state.komi !== E.DEFAULT_KOMI) {
      u.searchParams.set('k', String(state.komi));
    }
    if (state.history.length > 0) {
      u.searchParams.set('m', state.history.map(m => E.formatCoord(m.idx)).join('.'));
    } else if (!hasInit) {
      u.searchParams.set('pos', E.encodePosition(state));
    }
    return u.toString();
  }

  // Evaluation eligibility
  function canUseEval() {
    if (mode === 'spectate' || mode === 'setup') return false;
    if (mode === 'study' && studyGuessMode) return false;
    if (mode === 'local' || mode === 'online') {
      if (assistRule === 'off') return false;
      if (assistRule === 'both') return true;
      if (assistRule === 'black') return state.turn === E.BLACK && (mode === 'local' || pvpMyColor === E.BLACK);
      if (assistRule === 'white') return state.turn === E.WHITE && (mode === 'local' || pvpMyColor === E.WHITE);
    }
    return true;
  }

  function resetStudyPlyGuessState() {
    studyHintStage = 0;
    studyPlyRecorded = false;
    studyPlyHadWrong = false;
    studyPlyUsedHint = false;
  }

  function resetStudyGuessSession() {
    studyGuessPlies = 0;
    studyGuessPureHits = 0;
    studyHintCount = 0;
    resetStudyPlyGuessState();
  }

  function suspendEvalForGuess() {
    if (evalOn) {
      evalPausedByGuess = true;
      evalOn = false;
    }
    cancelHoverEval();
    cancelEval();
    evalResults = [];
    hoverEvalResult = null;
  }

  function exitGuessMode(restoreEval = true) {
    studyGuessMode = false;
    if (el.studyGuessBtn) el.studyGuessBtn.setAttribute('aria-pressed', 'false');
    resetStudyPlyGuessState();
    if (restoreEval && evalPausedByGuess) {
      evalPausedByGuess = false;
      evalOn = true;
    }
  }

  function getBoardSectorBounds(idx) {
    const r = Math.floor(idx / E.SIZE);
    const c = idx % E.SIZE;
    const sr = r <= 6 ? 0 : r >= 12 ? 2 : 1;
    const sc = c <= 6 ? 0 : c >= 12 ? 2 : 1;
    return {
      r, c, sr, sc,
      r0: sr === 0 ? 0 : sr === 1 ? 6 : 12,
      r1: sr === 0 ? 6 : sr === 1 ? 12 : 18,
      c0: sc === 0 ? 0 : sc === 1 ? 6 : 12,
      c1: sc === 0 ? 6 : sc === 1 ? 12 : 18
    };
  }

  function describeBoardRegion(idx) {
    if (idx === E.PASS || idx < 0) return { region: t('passMove'), line: t('passMove') };
    const { r, c, sr, sc } = getBoardSectorBounds(idx);
    const keys = [
      ['regionTL', 'regionT', 'regionTR'],
      ['regionL', 'regionC', 'regionR'],
      ['regionBL', 'regionB', 'regionBR']
    ];
    const lineDist = Math.min(r, E.SIZE - 1 - r, c, E.SIZE - 1 - c) + 1;
    const lineKey = lineDist <= 2 ? 'lineEdge' : lineDist <= 4 ? 'line34' : 'lineCenter';
    return { region: t(keys[sr][sc]), line: t(lineKey) };
  }

  function evalBudgetMs() {
    return evalStrength === 'ultra' ? 950 : evalStrength === 'deep' ? 450 : 200;
  }

  // Core AI & Evaluation hooks (kept clean for go-19x19-master sync-ui.mjs patching)
  let evalSeq = 0;
  let aiSeq = 0;

  // Bind KataGo progress bar & IndexedDB cache manager
  const katagoBar = $('katagoBar');
  const katagoStatusText = $('katagoStatusText');
  const katagoProgFill = $('katagoProgFill');
  const katagoCacheStatus = $('katagoCacheStatus');
  const katagoClearCacheBtn = $('katagoClearCacheBtn');
  const katagoLocalFileInput = $('katagoLocalFileInput');

  function refreshCacheStatus() {
    if (!katagoCacheStatus || typeof AI.getCacheInfo !== 'function') return;
    AI.getCacheInfo().then(info => {
      const totalMb = ((info.cachedFullBytes + info.cachedLightBytes) / 1048576).toFixed(1);
      const hw = info.activeModelId
        ? (() => {
            const parts = [info.activeBackend === 'webgpu' ? (info.activeF16 ? 'WebGPU FP16' : 'WebGPU') : 'CPU'];
            if (info.activeBackend === 'webgpu' && info.activeMaxBatch > 1) parts.push('B' + info.activeMaxBatch);
            if (info.activeWorker) parts.push('Worker');
            return parts.join(' · ');
          })()
        : (info.hasWebGPU ? 'WebGPU' : 'CPU');
      if (info.activeModelId) {
        const tier = info.activeModelId === 'b20c256' ? t('katagoTierFull') : t('katagoTierLite');
        katagoCacheStatus.textContent = t('katagoStatusReady', { tier, hw, mb: totalMb });
      } else {
        katagoCacheStatus.textContent = t('katagoStatusIdle', { hw, mb: totalMb });
      }
    }).catch(() => {});
  }

  if (typeof AI.setProgressListener === 'function') {
    AI.setProgressListener(info => {
      if (!katagoBar) return;
      if (info.phase === 'downloading' || info.phase === 'loading-cache') {
        katagoBar.hidden = false;
        const pct = Math.max(0, Math.min(100, info.pct || 0));
        katagoProgFill.style.width = pct + '%';
        const mb = info.total ? (' (' + (info.loaded / 1048576).toFixed(1) + '/' + (info.total / 1048576).toFixed(1) + ' MB)') : '';
        katagoStatusText.textContent = 'KataGo ' + (info.modelId || '') + ' ' + pct + '%' + mb;
      } else if (info.phase === 'ready') {
        katagoProgFill.style.width = '100%';
        katagoStatusText.textContent = 'KataGo ' + info.modelId + ' (' + info.backend.toUpperCase() + ')';
        setTimeout(() => { katagoBar.hidden = true; }, 1600);
        refreshCacheStatus();
      } else if (info.phase === 'error') {
        katagoBar.hidden = true;
      }
    });
  }
  if (katagoClearCacheBtn) {
    katagoClearCacheBtn.addEventListener('click', () => {
      AI.clearWeightCache().then(() => { refreshCacheStatus(); showToast(t('katagoCacheCleared'), katagoClearCacheBtn); });
    });
  }
  if (katagoLocalFileInput) {
    katagoLocalFileInput.addEventListener('change', () => {
      const f = katagoLocalFileInput.files && katagoLocalFileInput.files[0];
      if (!f) return;
      AI.loadLocalWeightFile(f).then(res => {
        refreshCacheStatus();
        showToast(t('katagoWeightLoaded', { model: res.modelId, backend: res.backend.toUpperCase() }));
      }).catch(() => showToast(t('katagoWeightInvalid')));
    });
  }
  el.help.addEventListener('click', refreshCacheStatus);

  let evalTimer = null;

  function cancelEval() {
    evalSeq++;
    if (evalTimer) { clearTimeout(evalTimer); evalTimer = null; }
    evalLoading = false;
  }

  function refreshEval() {
    cancelEval();
    evalResults = [];
    if (!(evalOn && state.status === 'playing' && !aiThinking && canUseEval())) return;
    if (mode === 'ai' && state.turn !== humanColor) return;
    const seq = evalSeq;
    evalLoading = true;
    const snap = E.cloneState(state);
    const oppLevel = mode === 'ai' ? aiLevel : 6;
    const budget = evalBudgetMs();
    // Defer neural eval until after the browser paints the newly placed stone!
    evalTimer = setTimeout(() => {
      evalTimer = null;
      if (seq !== evalSeq || !evalOn || state.status !== 'playing' || aiThinking) {
        evalLoading = false;
        return;
      }
      const isCancelled = () => seq !== evalSeq || !evalOn || state.status !== 'playing' || aiThinking;
      AI.evaluateMovesAsync(snap, 5, {
        timeMs: budget,
        opponentLevel: oppLevel,
        shouldCancel: isCancelled,
        onProgress(partial) {
          if (isCancelled() || !partial || !partial.length) return;
          evalResults = partial;
          updateStatus();
          renderBoard();
        }
      })
        .then(res => {
          if (isCancelled()) return;
          evalLoading = false;
          evalResults = res || [];
          updateStatus();
          renderBoard();
        })
        .catch(() => {
          if (seq !== evalSeq) return;
          evalLoading = false;
          evalOn = false;
          showToast(t('katagoLoadFailed'), el.evalBtn);
          updateStatus();
          renderBoard();
        });
    }, 24);
  }

  function cancelHoverEval() {
    hoverEvalSeq++;
    if (hoverEvalTimer) { clearTimeout(hoverEvalTimer); hoverEvalTimer = null; }
    hoverEvalResult = null;
  }

  function scheduleHoverEval(idx) {
    cancelHoverEval();
    if (!evalOn || evalLoading || state.status !== 'playing' || aiThinking || !canUseEval()) return;
    if (mode === 'setup' || (mode === 'ai' && state.turn !== humanColor)) return;
    if (idx < 0 || state.board[idx] !== E.EMPTY) return;
    if (evalResults.some(e => e.idx === idx)) return;
    if (E.getIllegalReason(state, idx) !== null) return;
    const seq = ++hoverEvalSeq;
    const snap = E.cloneState(state);
    const oppLv = mode === 'ai' ? aiLevel : 6;
    hoverEvalTimer = setTimeout(() => {
      hoverEvalTimer = null;
      if (seq !== hoverEvalSeq || !evalOn || state.status !== 'playing' || aiThinking) return;
      if (typeof AI.evaluateSingleMoveAsync !== 'function') return;
      AI.evaluateSingleMoveAsync(snap, idx, {
        opponentLevel: oppLv,
        shouldCancel: () => seq !== hoverEvalSeq || !evalOn || state.status !== 'playing' || aiThinking
      }).then(res => {
        if (seq !== hoverEvalSeq || !res) return;
        hoverEvalResult = res;
        updateStatus();
        renderBoard();
      }).catch(() => {});
    }, 180);
  }

  function renderAll() {
    cancelHoverEval();
    cancelEval();
    evalResults = [];
    const willEval = evalOn && state.status === 'playing' && !aiThinking && canUseEval() && !(mode === 'ai' && state.turn !== humanColor);
    evalLoading = willEval;
    updateStatus();
    if (mode === 'study') renderStudyBar();
    else if (mode === 'setup') updateSetupUI();
    else renderMoveLog();
    renderBoard();
    if (willEval) refreshEval();
  }

  function cancelAI() {
    aiSeq++;
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
    aiThinking = false;
  }

  function triggerAI() {
    if (mode !== 'ai' || state.status !== 'playing') return;
    if (state.turn === humanColor) return;
    cancelEval();
    cancelAI();
    const seq = aiSeq;
    aiThinking = true;
    updateStatus();
    aiTimer = setTimeout(() => {
      aiTimer = null;
      const snap = E.cloneState(state);
      AI.chooseMoveAsync(snap, aiLevel).then(move => {
        if (seq !== aiSeq) return;
        aiThinking = false;
        if (move) {
          const res = E.applyMoveIdx(state, move.idx);
          if (res.ok && res.scoring) {
            if (typeof AI.estimateDeadStonesAsync === 'function') {
              const scoringSnap = E.cloneState(state);
              AI.estimateDeadStonesAsync(scoringSnap).then(dead => {
                if (state.status !== 'scoring') return;
                E.setDeadStonesMask(state, dead);
                renderAll();
              }).catch(() => {});
            } else {
              const dead = AI.estimateDeadStones(state);
              E.setDeadStonesMask(state, dead);
            }
          }
        }
        renderAll();
      }).catch(() => {
        if (seq !== aiSeq) return;
        aiThinking = false;
        if (aiLevel >= 6) showToast(t('katagoLoadFailed'));
        renderAll();
      });
    }, 40);
  }

  // SVG Board Rendering (19x19 Go board with coordinates, star points, stones, last move, Ko, territory, eval badges)
  const SVG_NS = 'http://www.w3.org/2000/svg';
  const VIEW = 600;
  const PAD = 30;
  const STEP = 30; // 30 + 18*30 + 30 = 600

  function svgEl(tag, attrs, parent) {
    const node = document.createElementNS(SVG_NS, tag);
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    }
    if (parent) parent.appendChild(node);
    return node;
  }

  function renderBoard() {
    const svg = el.boardSvg;
    svg.replaceChildren();

    // Board grid
    for (let i = 0; i < E.SIZE; i++) {
      const pos = PAD + i * STEP;
      svgEl('line', { x1: PAD, y1: pos, x2: PAD + 18 * STEP, y2: pos, stroke: '#49381f', 'stroke-width': i === 0 || i === 18 ? 1.8 : 1.0 }, svg);
      svgEl('line', { x1: pos, y1: PAD, x2: pos, y2: PAD + 18 * STEP, stroke: '#49381f', 'stroke-width': i === 0 || i === 18 ? 1.8 : 1.0 }, svg);

      // Coordinates
      const colTxt = svgEl('text', { x: pos, y: 17, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#5d4726', 'font-weight': 600 }, svg);
      colTxt.textContent = E.COL_LABELS[i];
      const rowTxt = svgEl('text', { x: 13, y: pos + 3.5, 'text-anchor': 'middle', 'font-size': 10.5, fill: '#5d4726', 'font-weight': 600 }, svg);
      rowTxt.textContent = String(E.SIZE - i);
    }

    // 19x19 Star points (9 Hoshi)
    for (const [sr, sc] of E.STAR_COORDS) {
      svgEl('circle', { cx: PAD + sc * STEP, cy: PAD + sr * STEP, r: 3.4, fill: '#49381f' }, svg);
    }

    // Live Territory / Score Estimator overlay (unified with Evaluate)
    if (evalOn && state.status === 'playing' && canUseEval() && typeof AI.estimateTerritory === 'function') {
      const est = AI.estimateTerritory(state);
      for (let i = 0; i < E.CELLS; i++) {
        if (state.board[i] !== E.EMPTY) continue;
        const val = est.map[i];
        if (Math.abs(val) < 0.25) continue;
        const r = Math.floor(i / E.SIZE);
        const c = i % E.SIZE;
        const x = PAD + c * STEP;
        const y = PAD + r * STEP;
        svgEl('rect', {
          x: x - 5, y: y - 5, width: 10, height: 10, rx: 1.5,
          fill: val > 0 ? '#1a1a18' : '#fcfbf7',
          stroke: '#5d4726', 'stroke-width': 0.8,
          opacity: Math.min(0.75, Math.abs(val) * 0.85),
          'pointer-events': 'none'
        }, svg);
      }
    }

    // Territory preview squares during scoring or finished-by-score
    if ((state.status === 'scoring' || (state.status === 'finished' && state.winReason === 'score')) && state.scoreDetail && state.scoreDetail.territoryMap) {
      const tm = state.scoreDetail.territoryMap;
      for (let i = 0; i < E.CELLS; i++) {
        if (tm[i] === E.EMPTY) continue;
        const r = Math.floor(i / E.SIZE);
        const c = i % E.SIZE;
        const x = PAD + c * STEP;
        const y = PAD + r * STEP;
        svgEl('rect', {
          x: x - 4.5, y: y - 4.5, width: 9, height: 9, rx: 2,
          fill: tm[i] === E.BLACK ? '#1a1a18' : '#fcfbf7',
          stroke: '#5d4726', 'stroke-width': 1.2, opacity: 0.85
        }, svg);
      }
    }

    // Ko forbidden point marker
    if (state.status === 'playing' && state.koPoint >= 0) {
      const kr = Math.floor(state.koPoint / E.SIZE);
      const kc = state.koPoint % E.SIZE;
      const kx = PAD + kc * STEP;
      const ky = PAD + kr * STEP;
      svgEl('rect', {
        x: kx - 5, y: ky - 5, width: 10, height: 10,
        fill: 'none', stroke: '#9f352b', 'stroke-width': 2
      }, svg);
    }

    // Stones
    for (let i = 0; i < E.CELLS; i++) {
      const v = state.board[i];
      if (v === E.EMPTY) continue;
      const r = Math.floor(i / E.SIZE);
      const c = i % E.SIZE;
      const cx = PAD + c * STEP;
      const cy = PAD + r * STEP;
      const isDead = (state.status === 'scoring' || state.status === 'finished') && state.deadStones[i] === 1;

      const g = svgEl('g', isDead ? { opacity: 0.42 } : null, svg);
      // Subtle shadow
      svgEl('circle', { cx: cx + 1.1, cy: cy + 1.4, r: 13.8, fill: 'rgba(0,0,0,0.22)' }, g);
      svgEl('circle', {
        cx, cy, r: 13.8,
        fill: v === E.BLACK ? '#1f1f1d' : '#fbfaf5',
        stroke: v === E.BLACK ? '#0a0a09' : '#9c9586',
        'stroke-width': 1.4
      }, g);
      // Specular highlight
      svgEl('circle', {
        cx: cx - 4, cy: cy - 4, r: 3.6,
        fill: v === E.BLACK ? 'rgba(255,255,255,0.18)' : 'rgba(255,255,255,0.85)'
      }, g);

      if (isDead) {
        svgEl('line', { x1: cx - 5.5, y1: cy - 5.5, x2: cx + 5.5, y2: cy + 5.5, stroke: '#b52b20', 'stroke-width': 3 }, g);
        svgEl('line', { x1: cx + 5.5, y1: cy - 5.5, x2: cx - 5.5, y2: cy + 5.5, stroke: '#b52b20', 'stroke-width': 3 }, g);
      }
    }

    // Last move marker
    if (state.lastMove && !state.lastMove.pass && state.lastMove.idx >= 0) {
      const lr = state.lastMove.r;
      const lc = state.lastMove.c;
      const v = state.board[state.lastMove.idx];
      if (v !== E.EMPTY) {
        svgEl('circle', {
          cx: PAD + lc * STEP, cy: PAD + lr * STEP, r: 4.6,
          fill: 'none', stroke: v === E.BLACK ? '#f7f5ee' : '#2c2a26', 'stroke-width': 2.2
        }, svg);
      }
    }

    // Hover preview stone
    if (hoverIdx >= 0 && state.board[hoverIdx] === E.EMPTY && (mode === 'setup' || state.status === 'playing')) {
      const hr = Math.floor(hoverIdx / E.SIZE);
      const hc = hoverIdx % E.SIZE;
      const previewColor = mode === 'setup' ? setupBrush : state.turn;
      if (previewColor === E.BLACK || previewColor === E.WHITE) {
        const illegal = mode !== 'setup' && E.getIllegalReason(state, hoverIdx);
        if (!illegal) {
          svgEl('circle', {
            cx: PAD + hc * STEP, cy: PAD + hr * STEP, r: 12.8,
            fill: previewColor === E.BLACK ? 'rgba(25,25,23,0.38)' : 'rgba(252,251,247,0.68)',
            stroke: previewColor === E.BLACK ? 'rgba(0,0,0,0.45)' : 'rgba(110,105,95,0.6)',
            'stroke-width': 1.2,
            'pointer-events': 'none'
          }, svg);
        }
      }
    }

    // Pending touch confirmation marker (19x19 anti-misclick)
    if (pendingTouchIdx >= 0 && state.board[pendingTouchIdx] === E.EMPTY && state.status === 'playing') {
      const pr = Math.floor(pendingTouchIdx / E.SIZE);
      const pc = pendingTouchIdx % E.SIZE;
      const px = PAD + pc * STEP;
      const py = PAD + pr * STEP;
      svgEl('circle', {
        cx: px, cy: py, r: 13.4,
        fill: state.turn === E.BLACK ? 'rgba(25,25,23,0.52)' : 'rgba(252,251,247,0.82)',
        stroke: '#38574a', 'stroke-width': 2.5, 'pointer-events': 'none'
      }, svg);
      svgEl('line', { x1: PAD, y1: py, x2: PAD + 18 * STEP, y2: py, stroke: 'rgba(56,87,74,0.38)', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', 'pointer-events': 'none' }, svg);
      svgEl('line', { x1: px, y1: PAD, x2: px, y2: PAD + 18 * STEP, stroke: 'rgba(56,87,74,0.38)', 'stroke-width': 1.2, 'stroke-dasharray': '4 3', 'pointer-events': 'none' }, svg);
    }

    // Evaluate overlay badges & zero-shift evalBar
    if (el.evalBar && el.evalBarFill) {
      const showBar = evalOn && evalResults.length > 0 && state.status === 'playing' && !(mode === 'study' && studyGuessMode);
      if (!showBar) {
        el.evalBar.hidden = true;
      } else {
        const bestRate = Math.max(0.02, Math.min(0.98, state.turn === E.BLACK ? evalResults[0].winRate : 1 - evalResults[0].winRate));
        const pct = Math.round(bestRate * 100);
        const isDesktop = window.matchMedia && window.matchMedia('(min-width: 860px)').matches;
        el.evalBarFill.style.width = isDesktop ? '100%' : pct + '%';
        el.evalBarFill.style.height = isDesktop ? pct + '%' : '100%';
        el.evalBar.title = `${t('evalBarLabel')}: ${t('black')} ${pct}%`;
        el.evalBar.hidden = false;
      }
    }
    if (evalOn && evalResults.length > 0 && state.status === 'playing') {
      for (let i = 0; i < evalResults.length; i++) {
        const ev = evalResults[i];
        if (ev.pass || ev.idx < 0) continue;
        const cx = PAD + ev.c * STEP;
        const cy = PAD + ev.r * STEP;
        const isBest = i === 0;
        svgEl('circle', {
          cx, cy, r: isBest ? 12.5 : 10.5,
          fill: isBest ? 'rgba(56,87,74,0.92)' : 'rgba(56,87,74,0.66)',
          stroke: '#f7f5ee', 'stroke-width': isBest ? 2 : 1.2,
          'pointer-events': 'none'
        }, svg);
        const pct = Math.round(ev.winRate * 100) + '%';
        const txt = svgEl('text', {
          x: cx, y: cy + 3, 'text-anchor': 'middle',
          'font-size': isBest ? 8.2 : 7.4, 'font-weight': 700, fill: '#f7f5ee',
          'pointer-events': 'none'
        }, svg);
        txt.textContent = pct;
      }
    }

    // Cursor / Hover arbitrary move evaluation badge (brilliant-move check)
    if (evalOn && hoverEvalResult && state.status === 'playing' &&
        (hoverEvalResult.idx === hoverIdx || hoverEvalResult.idx === pendingTouchIdx) &&
        !evalResults.some(e => e.idx === hoverEvalResult.idx)) {
      const hv = hoverEvalResult;
      const hx = PAD + hv.c * STEP;
      const hy = PAD + hv.r * STEP;
      const beatsTop = evalResults.length > 0 && hv.winRate > evalResults[0].winRate;
      svgEl('circle', {
        cx: hx, cy: hy, r: beatsTop ? 13 : 11.5,
        fill: beatsTop ? 'rgba(184,115,20,0.96)' : 'rgba(166,110,24,0.88)',
        stroke: beatsTop ? '#ffe680' : '#f7f5ee',
        'stroke-width': beatsTop ? 2.2 : 1.4,
        'pointer-events': 'none'
      }, svg);
      const htxt = svgEl('text', {
        x: hx, y: hy + 3, 'text-anchor': 'middle',
        'font-size': beatsTop ? 8.4 : 7.6, 'font-weight': 700, fill: '#fffdf7',
        'pointer-events': 'none'
      }, svg);
      htxt.textContent = Math.round(hv.winRate * 100) + '%';
    }

    // Two-stage Study Guess Hint overlay (Stage 1: sector region, Stage 2: exact intersection)
    if (mode === 'study' && studyGuessMode && studyIndex < studyMoves.length && studyHintStage > 0) {
      const targetIdx = studyMoves[studyIndex];
      if (targetIdx >= 0) {
        if (studyHintStage === 1) {
          const b = getBoardSectorBounds(targetIdx);
          const x0 = PAD + b.c0 * STEP - STEP * 0.45;
          const y0 = PAD + b.r0 * STEP - STEP * 0.45;
          const w = (b.c1 - b.c0) * STEP + STEP * 0.9;
          const h = (b.r1 - b.r0) * STEP + STEP * 0.9;
          svgEl('rect', {
            x: x0, y: y0, width: w, height: h, rx: 8,
            fill: 'rgba(56, 87, 74, 0.14)',
            stroke: '#38574a',
            'stroke-width': 2.2,
            'stroke-dasharray': '6 4',
            'pointer-events': 'none'
          }, svg);
        } else if (studyHintStage >= 2) {
          const tx = PAD + (targetIdx % E.SIZE) * STEP;
          const ty = PAD + Math.floor(targetIdx / E.SIZE) * STEP;
          svgEl('circle', {
            cx: tx, cy: ty, r: 13.5,
            fill: 'rgba(217, 119, 6, 0.24)',
            stroke: '#d97706',
            'stroke-width': 2.6,
            'pointer-events': 'none'
          }, svg);
          svgEl('circle', {
            cx: tx, cy: ty, r: 4.5,
            fill: '#d97706',
            'pointer-events': 'none'
          }, svg);
        }
      }
    }
  }

  function svgPointToIdx(clientX, clientY) {
    const rect = el.boardSvg.getBoundingClientRect();
    const x = ((clientX - rect.left) / rect.width) * VIEW;
    const y = ((clientY - rect.top) / rect.height) * VIEW;
    const c = Math.round((x - PAD) / STEP);
    const r = Math.round((y - PAD) / STEP);
    if (!E.inBounds(r, c)) return -1;
    const dx = Math.abs(x - (PAD + c * STEP));
    const dy = Math.abs(y - (PAD + r * STEP));
    if (dx > STEP * 0.48 || dy > STEP * 0.48) return -1;
    return r * E.SIZE + c;
  }

  function clearTouchPending() {
    pendingTouchIdx = -1;
    el.touchConfirmBar.hidden = true;
    el.boardLoupe.hidden = true;
  }

  function renderLoupe(idx, clientX, clientY) {
    if (idx < 0) { el.boardLoupe.hidden = true; return; }
    const rect = el.boardWrap.getBoundingClientRect();
    const relX = Math.max(66, Math.min(rect.width - 66, clientX - rect.left));
    const relY = Math.max(134, clientY - rect.top - 22);
    el.boardLoupe.style.left = Math.round(relX) + 'px';
    el.boardLoupe.style.top = Math.round(relY) + 'px';
    el.boardLoupe.hidden = false;
    el.loupeCoord.textContent = E.formatCoord(idx);

    const lsvg = el.loupeSvg;
    lsvg.replaceChildren();
    const cr = Math.floor(idx / E.SIZE);
    const cc = idx % E.SIZE;
    const cell = 28;
    const mid = 70;
    for (let dr = -2; dr <= 2; dr++) {
      const rr = cr + dr;
      if (rr < 0 || rr >= E.SIZE) continue;
      const y = mid + dr * cell;
      const x1 = mid + Math.max(-2, -cc) * cell;
      const x2 = mid + Math.min(2, E.SIZE - 1 - cc) * cell;
      svgEl('line', { x1, y1: y, x2, y2: y, stroke: '#49381f', 'stroke-width': rr === 0 || rr === 18 ? 2 : 1.2 }, lsvg);
    }
    for (let dc = -2; dc <= 2; dc++) {
      const cc2 = cc + dc;
      if (cc2 < 0 || cc2 >= E.SIZE) continue;
      const x = mid + dc * cell;
      const y1 = mid + Math.max(-2, -cr) * cell;
      const y2 = mid + Math.min(2, E.SIZE - 1 - cr) * cell;
      svgEl('line', { x1: x, y1, x2: x, y2, stroke: '#49381f', 'stroke-width': cc2 === 0 || cc2 === 18 ? 2 : 1.2 }, lsvg);
    }
    for (let dr = -2; dr <= 2; dr++) {
      const rr = cr + dr;
      if (rr < 0 || rr >= E.SIZE) continue;
      for (let dc = -2; dc <= 2; dc++) {
        const cc2 = cc + dc;
        if (cc2 < 0 || cc2 >= E.SIZE) continue;
        const v = state.board[rr * E.SIZE + cc2];
        const sx = mid + dc * cell;
        const sy = mid + dr * cell;
        if (v !== E.EMPTY) {
          svgEl('circle', {
            cx: sx, cy: sy, r: 12.2,
            fill: v === E.BLACK ? '#1f1f1d' : '#fbfaf5',
            stroke: v === E.BLACK ? '#0a0a09' : '#9c9586', 'stroke-width': 1.2
          }, lsvg);
        }
      }
    }
    // Target crosshair at center
    svgEl('circle', {
      cx: mid, cy: mid, r: 12,
      fill: state.turn === E.BLACK ? 'rgba(25,25,23,0.42)' : 'rgba(252,251,247,0.75)',
      stroke: '#38574a', 'stroke-width': 2.2
    }, lsvg);
  }

  // Board interactions
  function handleBoardClick(idx) {
    if (idx < 0) return;

    if (mode === 'setup') {
      state.board[idx] = setupBrush;
      state.initialBoard[idx] = setupBrush;
      renderBoard();
      return;
    }

    if (mode === 'study') {
      if (!studyGuessMode || !studyItem) return;
      if (studyIndex >= studyMoves.length) return;
      if (!studyPlyRecorded) {
        studyPlyRecorded = true;
        studyGuessPlies++;
      }
      const expected = studyMoves[studyIndex];
      if (idx === expected) {
        if (!studyPlyHadWrong && !studyPlyUsedHint) studyGuessPureHits++;
        el.studyStatus.textContent = t('studyGuessRight');
        stepStudy(studyIndex + 1);
      } else {
        studyPlyHadWrong = true;
        el.studyStatus.textContent = t('studyGuessWrong');
        renderStudyBar();
      }
      return;
    }

    if (mode === 'spectate') return;

    // Scoring phase: tap any stone to toggle dead/alive group
    if (state.status === 'scoring') {
      if (state.board[idx] === E.EMPTY) return;
      const res = E.toggleDeadGroup(state, idx);
      if (res.ok) {
        if (mode === 'online' && pvpSession) {
          scoreRev++;
          myScoreAgreed = false;
          peerScoreAgreed = false;
          pvpSession.send({ type: 'score_dead', rev: scoreRev, mask: Array.from(state.deadStones) });
          broadcastSpectatorState();
        }
        renderAll();
      }
      return;
    }

    if (state.status !== 'playing' || aiThinking) return;
    if (mode === 'ai' && state.turn !== humanColor) return;
    if (mode === 'online' && state.turn !== pvpMyColor) return;

    const illegal = E.getIllegalReason(state, idx);
    if (illegal) {
      const msgKey = illegal === 'ko' ? 'illegalKo' : illegal === 'superko' ? 'illegalSuperko' : illegal === 'suicide' ? 'illegalSuicide' : null;
      if (msgKey) showToast(t(msgKey), el.boardWrap);
      return;
    }

    const plyBefore = state.history.length;
    const colorBefore = state.turn;
    const res = E.applyMoveIdx(state, idx);
    if (!res.ok) return;

    if (mode === 'online' && pvpSession) {
      pvpSession.send({ type: 'move', ply: plyBefore, color: colorBefore, idx, pass: false });
      broadcastSpectatorState();
    }

    renderAll();
    if (mode === 'ai' && state.status === 'playing' && state.turn !== humanColor) {
      triggerAI();
    }
  }

  function handlePass() {
    if (mode === 'spectate' || mode === 'setup' || mode === 'study') return;
    if (state.status !== 'playing' || aiThinking) return;
    if (mode === 'ai' && state.turn !== humanColor) return;
    if (mode === 'online' && state.turn !== pvpMyColor) return;

    const plyBefore = state.history.length;
    const colorBefore = state.turn;
    const res = E.applyMoveIdx(state, E.PASS);
    if (!res.ok) return;

    if (res.scoring) {
      const dead = AI.estimateDeadStones(state);
      E.setDeadStonesMask(state, dead);
      scoreRev++;
      myScoreAgreed = false;
      peerScoreAgreed = false;
      if (typeof AI.estimateDeadStonesAsync === 'function') {
        const scoringSnap = E.cloneState(state);
        AI.estimateDeadStonesAsync(scoringSnap).then(asyncDead => {
          if (state.status !== 'scoring') return;
          E.setDeadStonesMask(state, asyncDead);
          if (mode === 'online' && pvpSession) {
            scoreRev++;
            pvpSession.send({ type: 'score_dead', rev: scoreRev, mask: Array.from(state.deadStones) });
            broadcastSpectatorState();
          }
          renderAll();
        }).catch(() => {});
      }
    }

    if (mode === 'online' && pvpSession) {
      pvpSession.send({ type: 'move', ply: plyBefore, color: colorBefore, idx: E.PASS, pass: true });
      if (res.scoring) {
        pvpSession.send({ type: 'score_dead', rev: scoreRev, mask: Array.from(state.deadStones) });
      }
      broadcastSpectatorState();
    }

    renderAll();
    if (mode === 'ai' && state.status === 'playing' && state.turn !== humanColor) {
      triggerAI();
    }
  }

  // Status & Move Log rendering
  function updateStatus() {
    const modeKey = mode === 'ai' ? 'modeAi' : mode === 'local' ? 'modeLocal' : mode === 'online' ? 'modeOnline' : mode === 'spectate' ? 'modeSpectate' : mode === 'study' ? 'modeStudy' : 'modeSetup';
    el.modeBadge.textContent = t(modeKey);
    el.levelSelect.hidden = mode !== 'ai';
    el.localAssistSelect.hidden = mode !== 'local';
    el.pvpRulesBtn.hidden = mode !== 'online';
    el.backToStudyBtn.hidden = !studyReturnSnapshot || mode === 'study';

    el.playBar.hidden = mode === 'setup' || mode === 'study';
    el.setupBar.hidden = mode !== 'setup';
    el.studyBar.hidden = mode !== 'study';
    el.moveLog.hidden = mode === 'setup' || mode === 'study';

    // Captures + Komi display
    const rTag = state.ruleset === 'japanese' ? 'JP' : 'CN';
    el.capturesInfo.textContent = `● ${state.captures[E.BLACK]} · ○ ${state.captures[E.WHITE]} · ${rTag} K${state.komi}`;

    // Turn indicator & status text
    el.turnDot.className = 'stone-dot ' + (state.turn === E.BLACK ? 'black' : 'white');
    if (aiThinking) {
      el.statusText.textContent = t('aiThinking');
    } else if (state.status === 'scoring') {
      el.statusText.textContent = t('scoringPrompt');
    } else if (state.status === 'finished') {
      if (state.winReason === 'score' && state.scoreDetail) {
        const d = state.scoreDetail.diff;
        el.statusText.textContent = d > 0 ? t('blackWinsScore', { diff: d }) : d < 0 ? t('whiteWinsScore', { diff: -d }) : t('drawGame');
      } else if (state.winReason === 'timeout') {
        el.statusText.textContent = state.winner === E.BLACK ? t('blackWinsTimeout') : t('whiteWinsTimeout');
      } else {
        el.statusText.textContent = state.winner === E.BLACK ? t('blackWinsResign') : t('whiteWinsResign');
      }
    } else if (state.lastMove && state.lastMove.pass) {
      const side = state.lastMove.color === E.BLACK ? t('black') : t('white');
      const next = state.turn === E.BLACK ? t('blackTurn') : t('whiteTurn');
      el.statusText.textContent = `${t('passedStatus', { side })} · ${next}`;
    } else if (mode === 'online') {
      el.statusText.textContent = state.turn === pvpMyColor ? t('pvpYourTurn') : t('pvpOppTurn');
    } else {
      el.statusText.textContent = state.turn === E.BLACK ? t('blackTurn') : t('whiteTurn');
    }

    // Eval summary in statusMeta
    if (evalOn && evalLoading && state.status === 'playing') {
      el.statusMeta.textContent = '…';
    } else if (evalOn && hoverEvalResult && state.status === 'playing' &&
               (hoverEvalResult.idx === hoverIdx || hoverEvalResult.idx === pendingTouchIdx)) {
      const hv = hoverEvalResult;
      const pct = Math.round(hv.winRate * 100);
      const lead = hv.scoreDiff >= 0 ? `+${hv.scoreDiff}` : String(hv.scoreDiff);
      el.statusMeta.textContent = `${E.formatCoord(hv.idx)} · ${pct}% (${lead})`;
    } else if (evalOn && evalResults.length > 0 && state.status === 'playing') {
      const best = evalResults[0];
      const pct = Math.round(best.winRate * 100);
      const lead = best.scoreDiff >= 0 ? `+${best.scoreDiff}` : String(best.scoreDiff);
      el.statusMeta.textContent = `${E.formatCoord(best.idx)} · ${pct}% (${lead})`;
    } else if (mode === 'online' && pvpSpectatorCount > 0) {
      el.statusMeta.textContent = t('pvpSpectators', { n: pvpSpectatorCount });
    } else {
      el.statusMeta.textContent = t('moveCount', { n: state.history.length });
    }

    // Scoring banner
    el.scoringBanner.hidden = state.status !== 'scoring';
    if (state.status === 'scoring' && state.scoreDetail) {
      const sd = state.scoreDetail;
      const leader = sd.diff > 0 ? `B+${sd.diff}` : sd.diff < 0 ? `W+${-sd.diff}` : '0';
      el.scoringScoreLine.textContent = `● ${sd.blackScore} (${sd.blackStones}+${sd.blackTerritory})  vs  ○ ${sd.whiteScore} (${sd.whiteStones}+${sd.whiteTerritory}+${sd.komi})  →  ${leader}`;
      if (mode === 'online') {
        if (myScoreAgreed && !peerScoreAgreed) el.scoringHeadline.textContent = t('scoringWaitingPeer');
        else if (peerScoreAgreed && !myScoreAgreed) el.scoringHeadline.textContent = t('scoringPeerAgreed');
        else el.scoringHeadline.textContent = t('scoringPrompt');
      } else {
        el.scoringHeadline.textContent = t('scoringPrompt');
      }
      el.confirmScoreBtn.disabled = mode === 'spectate' || (mode === 'online' && myScoreAgreed);
      el.resumePlayBtn.disabled = mode === 'spectate';
    }

    // Resume AI button (when user jumped back in history or swapped so it's AI's turn)
    el.resumeAiBtn.hidden = !(mode === 'ai' && state.status === 'playing' && !aiThinking && state.turn !== humanColor);

    // Action bar buttons state
    const isOnline = mode === 'online' || mode === 'spectate';
    el.undoBtn.disabled = mode === 'spectate' || aiThinking || state.history.length === 0;
    el.redoBtn.disabled = isOnline || aiThinking || state.redoStack.length === 0;
    el.swapBtn.disabled = isOnline || aiThinking || state.status !== 'playing';
    el.passBtn.disabled = mode === 'spectate' || aiThinking || state.status !== 'playing' || (mode === 'ai' && state.turn !== humanColor) || (mode === 'online' && state.turn !== pvpMyColor);
    el.evalBtn.disabled = !canUseEval() || state.status !== 'playing';
    el.evalBtn.setAttribute('aria-pressed', String(evalOn && canUseEval()));
    el.evalBtn.setAttribute('aria-busy', String(evalLoading));
    el.evalBtn.classList.toggle('is-loading', evalLoading);
    el.studyEvalBtn.disabled = studyGuessMode;
    el.studyEvalBtn.setAttribute('aria-pressed', String(evalOn && canUseEval()));
    el.studyEvalBtn.setAttribute('aria-busy', String(evalLoading && mode === 'study'));
    el.studyEvalBtn.classList.toggle('is-loading', evalLoading && mode === 'study');
  }

  function renderMoveLog() {
    el.moveLog.replaceChildren();
    const startChip = document.createElement('button');
    startChip.type = 'button';
    startChip.className = 'move-chip' + (state.history.length === 0 ? ' active' : '');
    startChip.textContent = '0';
    startChip.onclick = () => {
      if (mode === 'online' || mode === 'spectate') return;
      cancelAI();
      E.jumpToPly(state, 0);
      renderAll();
    };
    el.moveLog.appendChild(startChip);

    const curLen = state.history.length;
    for (let i = 0; i < curLen; i++) {
      const m = state.history[i];
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'move-chip' + (i === curLen - 1 ? ' active' : '');
      const capStr = m.captured && m.captured.length ? `×${m.captured.length}` : '';
      chip.textContent = `${i + 1}.${m.color === E.BLACK ? '●' : '○'}${E.formatCoord(m.idx)}${capStr}`;
      chip.onclick = () => {
        if (mode === 'online' || mode === 'spectate') return;
        cancelAI();
        E.jumpToPly(state, i + 1);
        renderAll();
      };
      el.moveLog.appendChild(chip);
    }

    // Future moves in redoStack (shown dimmed so user can click forward)
    for (let j = state.redoStack.length - 1; j >= 0; j--) {
      const m = state.redoStack[j];
      const ply = curLen + (state.redoStack.length - j);
      const chip = document.createElement('button');
      chip.type = 'button';
      chip.className = 'move-chip future';
      chip.textContent = `${ply}.${m.color === E.BLACK ? '●' : '○'}${E.formatCoord(m.idx)}`;
      chip.onclick = () => {
        if (mode === 'online' || mode === 'spectate') return;
        cancelAI();
        E.jumpToPly(state, ply);
        renderAll();
      };
      el.moveLog.appendChild(chip);
    }
    el.moveLog.scrollLeft = el.moveLog.scrollWidth;
  }

  // Setup Mode (Endgame / Tsumego editor)
  function enterSetupMode() {
    cancelAI();
    stopStudyAutoPlay();
    exitGuessMode(true);
    resetStudyGuessSession();
    setupBackupState = E.cloneState(state);
    mode = 'setup';
    state = E.createState({ board: state.board, turn: state.turn, komi: state.komi, ruleset: state.ruleset });
    setupBrush = E.BLACK;
    updateSetupUI();
    renderAll();
  }

  function updateSetupUI() {
    el.setupBrushBlack.setAttribute('aria-pressed', String(setupBrush === E.BLACK));
    el.setupBrushWhite.setAttribute('aria-pressed', String(setupBrush === E.WHITE));
    el.setupBrushEmpty.setAttribute('aria-pressed', String(setupBrush === E.EMPTY));
    el.setupTurnBtn.textContent = state.turn === E.BLACK ? `● ${t('blackTurn')}` : `○ ${t('whiteTurn')}`;
    el.setupRuleBtn.textContent = state.ruleset === 'japanese' ? t('ruleJapanese') : t('ruleChinese');
    el.setupKomiBtn.textContent = `${t('komiLabel')} ${state.komi}`;
  }

  // Study Mode (Classics & Tsumego)
  function stopStudyAutoPlay() {
    if (studyPlayTimer) { clearInterval(studyPlayTimer); studyPlayTimer = null; }
    el.studyPlayBtn.setAttribute('aria-pressed', 'false');
    el.studyPlayLabel.textContent = t('studyPlay');
  }

  function openStudyLibrary() {
    renderStudyList();
    el.studyDialog.showModal();
  }

  function renderStudyList() {
    const cats = [
      ['all', t('catAll')],
      ['classic', t('catClassic')],
      ['opening', t('catOpening')],
      ['tsumego', t('catTsumego')],
      ['tesuji', t('catTesuji')]
    ];
    el.studyCats.replaceChildren();
    for (const [key, label] of cats) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'pill-btn';
      btn.setAttribute('aria-pressed', String(studyCategory === key));
      btn.textContent = label;
      btn.onclick = () => { studyCategory = key; renderStudyList(); };
      el.studyCats.appendChild(btn);
    }

    const q = (el.studySearch.value || '').trim().toLowerCase();
    el.studyList.replaceChildren();
    for (const item of Classics.ITEMS) {
      if (studyCategory !== 'all' && item.category !== studyCategory) continue;
      const title = item.title[lang] || item.title.en;
      const note = item.note[lang] || item.note.en;
      if (q && !title.toLowerCase().includes(q) && !note.toLowerCase().includes(q)) continue;
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'menu-item';
      const st = document.createElement('strong');
      st.textContent = title;
      const sp = document.createElement('span');
      sp.textContent = note;
      btn.append(st, sp);
      btn.onclick = () => {
        el.studyDialog.close();
        loadStudyItem(item);
      };
      el.studyList.appendChild(btn);
    }
  }

  function loadStudyItem(item) {
    cancelAI();
    stopStudyAutoPlay();
    leavePvpQuietly();
    exitGuessMode(true);
    resetStudyGuessSession();
    studyItem = item;
    studyMoves = item.moves.map(c => E.parseCoord(c));
    studyIndex = 0;
    studyReturnSnapshot = null;
    mode = 'study';
    state = Classics.buildInitialState(item, E);
    el.studyStatus.textContent = '';
    el.studyGuessBtn.setAttribute('aria-pressed', 'false');
    renderAll();
  }

  function stepStudy(target) {
    if (!studyItem) return;
    const clamped = Math.max(0, Math.min(studyMoves.length, target));
    state = Classics.buildInitialState(studyItem, E);
    for (let i = 0; i < clamped; i++) {
      E.applyMoveIdx(state, studyMoves[i]);
    }
    studyIndex = clamped;
    resetStudyPlyGuessState();
    renderAll();
  }

  function renderStudyBar() {
    if (!studyItem) return;
    el.studyTitle.textContent = studyItem.title[lang] || studyItem.title.en;
    if (el.studyMeta) {
      el.studyMeta.textContent = t('studyMoveProgress', { n: studyIndex, total: studyMoves.length });
    }
    const note = studyItem.note[lang] || studyItem.note.en;
    const hideSpoiler = studyGuessMode && studyIndex < studyMoves.length;
    el.studyNote.textContent = note;
    el.studyNote.hidden = !note || hideSpoiler;
    if (el.studyHintBtn) {
      el.studyHintBtn.hidden = !studyGuessMode;
      el.studyHintBtn.disabled = !studyGuessMode || studyIndex >= studyMoves.length;
    }
    if (el.studyGuessStats) {
      if (studyGuessMode && (studyGuessPlies > 0 || studyHintCount > 0)) {
        const pct = studyGuessPlies > 0 ? Math.round((studyGuessPureHits / studyGuessPlies) * 100) : 0;
        el.studyGuessStats.textContent = t('studyGuessStats', {
          hits: studyGuessPureHits,
          total: studyGuessPlies,
          pct,
          hints: studyHintCount
        });
        el.studyGuessStats.hidden = false;
      } else {
        el.studyGuessStats.hidden = true;
      }
    }

    el.studyMoves.replaceChildren();
    const startBtn = document.createElement('button');
    startBtn.type = 'button';
    startBtn.className = 'move-chip' + (studyIndex === 0 ? ' active' : '');
    startBtn.textContent = t('studyStartChip');
    startBtn.onclick = () => { stopStudyAutoPlay(); stepStudy(0); };
    el.studyMoves.appendChild(startBtn);

    let activeChip = startBtn;
    for (let i = 0; i < studyMoves.length; i++) {
      const chip = document.createElement('button');
      chip.type = 'button';
      const isActive = studyIndex === i + 1;
      chip.className = 'move-chip' + (isActive ? ' active' : '');
      const masked = hideSpoiler && i >= studyIndex;
      chip.textContent = masked ? `${i + 1}.?` : `${i + 1}.${E.formatCoord(studyMoves[i])}`;
      chip.disabled = masked;
      chip.onclick = () => { stopStudyAutoPlay(); stepStudy(i + 1); };
      el.studyMoves.appendChild(chip);
      if (isActive) activeChip = chip;
    }
    if (activeChip && el.studyMoves.scrollWidth > el.studyMoves.clientWidth) {
      const offset = activeChip.offsetLeft - el.studyMoves.clientWidth / 2 + activeChip.offsetWidth / 2;
      el.studyMoves.scrollLeft = Math.max(0, offset);
    }
    el.studyFirstBtn.disabled = studyIndex === 0;
    el.studyPrevBtn.disabled = studyIndex === 0;
    el.studyNextBtn.disabled = studyIndex >= studyMoves.length;
  }

  // P2P Room Logic
  function leavePvpQuietly() {
    if (pvpSession) {
      pvpSession.close();
      pvpSession = null;
    }
    pvpRoomCode = '';
    pvpSpectatorCount = 0;
    pendingAssistProposal = null;
    el.pvpConsentBanner.hidden = true;
  }

  function broadcastSpectatorState() {
    if (mode !== 'online' || !pvpSession || pvpSession.role !== 'host') return;
    pvpSession.sendToSpectators({
      type: 'sync',
      pos: E.encodePosition(E.createState({ board: state.initialBoard, turn: state.initialTurn, komi: state.komi })),
      moves: state.history.map(m => ({ idx: m.idx, pass: m.pass })),
      status: state.status,
      dead: Array.from(state.deadStones),
      winner: state.winner,
      winReason: state.winReason
    });
  }

  function startPvpSession(role, roomCode, komi, initAssist) {
    leavePvpQuietly();
    cancelAI();
    stopStudyAutoPlay();
    exitGuessMode(true);
    resetStudyGuessSession();
    pvpRoomCode = roomCode;
    pvpMyColor = role === 'host' ? E.BLACK : E.WHITE;
    assistRule = initAssist || 'off';
    mode = 'online';
    state = E.createState({ ruleset: defaultRule, komi: komi ?? defaultKomi });
    el.pvpLobbyView.hidden = true;
    el.pvpActiveView.hidden = false;
    el.pvpCodeDisplay.textContent = roomCode;
    el.pvpMidAssistSelect.value = assistRule;
    el.pvpErrorText.hidden = true;
    renderQrInto(el.pvpQrBox, buildShareUrl());
    el.pvpModalStatus.textContent = role === 'host' ? t('pvpWaiting') : t('pvpConnecting');

    pvpSession = P2P.createSession(role, 'go-19x19-master', roomCode, {
      onStatus(st, detail) {
        if (st === 'waiting') {
          el.pvpModalStatus.textContent = t('pvpWaiting');
        } else if (st === 'connecting') {
          el.pvpModalStatus.textContent = t('pvpConnecting');
        } else if (st === 'connected') {
          el.pvpModalStatus.textContent = t('pvpConnected');
          if (role === 'host') {
            pvpSession.send({ type: 'hello', komi: state.komi, ruleset: state.ruleset, assist: assistRule });
          }
          if (el.pvpDialog.open) el.pvpDialog.close();
          showToast(t('pvpConnected'));
          renderAll();
        } else if (st === 'disconnected') {
          const msg = !navigator.onLine ? t('pvpSelfOffline') : t('pvpDisconnected');
          el.pvpModalStatus.textContent = msg;
          showToast(msg);
          renderAll();
        } else if (st === 'error') {
          el.pvpErrorText.textContent = detail === 'room-not-found' ? t('pvpRoomNotFound') : String(detail);
          el.pvpErrorText.hidden = false;
        }
      },
      onSpectatorCount(n) {
        pvpSpectatorCount = n;
        updateStatus();
      },
      onSpectatorJoin(sendFn) {
        sendFn({
          type: 'spectate_init',
          pos: E.encodePosition(E.createState({ board: state.initialBoard, turn: state.initialTurn, komi: state.komi })),
          moves: state.history.map(m => ({ idx: m.idx, pass: m.pass })),
          status: state.status,
          dead: Array.from(state.deadStones)
        });
      },
      onMessage(msg) {
        if (!msg || !msg.type) return;
        if (msg.type === 'hello') {
          state = E.createState({ komi: typeof msg.komi === 'number' ? msg.komi : defaultKomi, ruleset: msg.ruleset === 'japanese' ? 'japanese' : 'chinese' });
          assistRule = msg.assist || 'off';
          el.pvpMidAssistSelect.value = assistRule;
          renderAll();
        } else if (msg.type === 'spectate_init' || msg.type === 'sync') {
          mode = 'spectate';
          const base = E.decodePosition(msg.pos) || E.createState({ komi: defaultKomi });
          if (Array.isArray(msg.moves)) {
            for (const mv of msg.moves) E.applyMoveIdx(base, mv.pass ? E.PASS : mv.idx);
          }
          if (msg.status === 'scoring' && Array.isArray(msg.dead)) {
            E.setDeadStonesMask(base, msg.dead);
          }
          state = base;
          if (el.pvpDialog.open) el.pvpDialog.close();
          renderAll();
        } else if (msg.type === 'move') {
          const oppColor = E.opponent(pvpMyColor);
          const v = P2P.validateIncomingMove(E, state, msg, oppColor);
          if (!v.ok) return;
          const res = E.applyMoveIdx(state, v.idx);
          if (res.ok && res.scoring) {
            scoreRev++;
            myScoreAgreed = false;
            peerScoreAgreed = false;
          }
          broadcastSpectatorState();
          renderAll();
        } else if (msg.type === 'score_dead') {
          const v = P2P.validateScoringPacket(E, state, msg);
          if (!v.ok) return;
          scoreRev = msg.rev;
          myScoreAgreed = false;
          peerScoreAgreed = false;
          E.setDeadStonesMask(state, msg.mask);
          broadcastSpectatorState();
          renderAll();
        } else if (msg.type === 'score_agree') {
          const v = P2P.validateScoringPacket(E, state, msg);
          if (!v.ok || msg.rev !== scoreRev) return;
          peerScoreAgreed = true;
          if (myScoreAgreed && peerScoreAgreed) {
            E.finalizeScore(state);
          }
          broadcastSpectatorState();
          renderAll();
        } else if (msg.type === 'score_resume') {
          E.resumeFromScoring(state);
          myScoreAgreed = false;
          peerScoreAgreed = false;
          broadcastSpectatorState();
          renderAll();
        } else if (msg.type === 'resign') {
          E.resign(state, E.opponent(pvpMyColor), 'resign');
          broadcastSpectatorState();
          renderAll();
        } else if (msg.type === 'assist_req') {
          pendingAssistProposal = msg.rule;
          const label = t('assist' + msg.rule[0].toUpperCase() + msg.rule.slice(1));
          el.pvpConsentText.textContent = t('pvpAssistRequest', { rule: label });
          el.pvpConsentBanner.hidden = false;
        } else if (msg.type === 'undo_req') {
          pendingUndoProposal = true;
          pendingAssistProposal = null;
          el.pvpConsentText.textContent = t('pvpUndoReq');
          el.pvpConsentBanner.hidden = false;
        } else if (msg.type === 'undo_resp') {
          if (msg.accepted) {
            E.undo(state);
            broadcastSpectatorState();
            renderAll();
          } else {
            showToast(t('pvpUndoDeclined'));
          }
        } else if (msg.type === 'assist_resp') {
          if (msg.accepted) {
            assistRule = msg.rule;
            el.pvpMidAssistSelect.value = assistRule;
            if (el.pvpDialog.open) el.pvpDialog.close();
            const label = t('assist' + assistRule[0].toUpperCase() + assistRule.slice(1));
            showToast(t('pvpAssistUpdated', { rule: label }));
            renderAll();
          } else {
            el.pvpMidAssistSelect.value = assistRule;
            showToast(t('pvpAssistDeclined'));
          }
        }
      }
    });
    renderAll();
  }

  // Export crisp PNG board
  function exportBoardPng(anchorEl) {
    const canvas = document.createElement('canvas');
    canvas.width = 920;
    canvas.height = 920;
    const ctx = canvas.getContext('2d');
    const xml = new XMLSerializer().serializeToString(el.boardSvg);
    const svgBlob = new Blob([xml], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(svgBlob);
    const img = new Image();
    img.onload = () => {
      ctx.fillStyle = '#e1bd7f';
      ctx.fillRect(0, 0, 920, 920);
      ctx.drawImage(img, 0, 0, 920, 920);
      URL.revokeObjectURL(url);
      canvas.toBlob(async blob => {
        if (!blob) return;
        const shareUrl = buildShareUrl();
        if (navigator.share && navigator.canShare && typeof File === 'function') {
          try {
            const file = new File([blob], 'go-19x19-master-board.png', { type: 'image/png' });
            if (navigator.canShare({ files: [file] })) {
              await navigator.share({ title: t('appTitle'), text: t('appTitle'), url: shareUrl, files: [file] });
              return;
            }
          } catch (err) {
            if (err && err.name === 'AbortError') return;
          }
        }
        const pngUrl = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.setAttribute('href', pngUrl);
        a.setAttribute('download', 'go-19x19-master-board.png');
        document.body.appendChild(a);
        a.click();
        a.remove();
        setTimeout(() => URL.revokeObjectURL(pngUrl), 1000);
        showToast(t('downloaded'), anchorEl);
      }, 'image/png');
    };
    img.setAttribute('src', url);
  }

  // Language application
  function applyLanguage() {
    lang = langPref === 'auto'
      ? detectLanguage(navigator.languages, navigator.language)
      : (messages[langPref] ? langPref : 'en');
    document.documentElement.lang = lang;
    document.documentElement.dir = lang === 'ar' ? 'rtl' : 'ltr';
    document.title = t('appTitle');

    for (const node of document.querySelectorAll('[data-text]')) {
      const key = node.getAttribute('data-text');
      if (key) node.textContent = t(key);
    }

    // Populate level selector
    el.levelSelect.replaceChildren();
    for (let lv = 1; lv <= 6; lv++) {
      const opt = document.createElement('option');
      opt.value = String(lv);
      opt.textContent = t('level' + lv);
      el.levelSelect.appendChild(opt);
    }
    el.levelSelect.value = String(aiLevel);

    // Populate language selector
    el.language.replaceChildren();
    const autoOpt = document.createElement('option');
    autoOpt.value = 'auto';
    autoOpt.textContent = t('autoLang');
    el.language.appendChild(autoOpt);
    for (const [code, name] of Object.entries(languageNames)) {
      const opt = document.createElement('option');
      opt.value = code;
      opt.textContent = name;
      el.language.appendChild(opt);
    }
    el.language.value = langPref;

    el.studySearch.placeholder = t('studySearchPlaceholder');

    // R042: Other apps link in Help dialog footer (created via setAttribute to keep offline.html regex clean)
    const footer = el.helpDialog.querySelector('footer');
    if (footer) {
      let otherLink = $('otherAppsLink');
      if (!otherLink) {
        otherLink = document.createElement('a');
        otherLink.id = 'otherAppsLink';
        otherLink.setAttribute('href', 'https://peterkuo.github.io/webApps/');
        otherLink.setAttribute('target', '_blank');
        otherLink.setAttribute('rel', 'noopener noreferrer');
        footer.appendChild(otherLink);
      }
      otherLink.textContent = t('otherApps');
    }

    const swatchNames = { warm: 'bgWarm', parchment: 'bgParchment', sage: 'bgSage', slate: 'bgSlate', walnut: 'bgWalnut', charcoal: 'bgCharcoal' };
    document.querySelectorAll('.bg-swatch').forEach(btn => {
      const lbl = t(swatchNames[btn.dataset.bgTheme]);
      if (lbl) { btn.title = lbl; btn.setAttribute('aria-label', lbl); }
    });
    const picker = $('bgColorPicker');
    if (picker) picker.setAttribute('aria-label', t('bgCustom'));
    if (el.evalBar) el.evalBar.setAttribute('aria-label', t('evalBarLabel') || t('evaluate'));
    applyBgTheme(bgTheme, bgCustom);

    renderAll();
  }

  // Wire UI Events (Desktop instant click + Mobile 19x19 Loupe & Confirm)
  el.boardSvg.addEventListener('pointerdown', ev => {
    if (ev.pointerType !== 'touch' || !touchConfirmOn || mode === 'setup' || state.status !== 'playing') return;
    if (mode === 'spectate' || aiThinking) return;
    const idx = svgPointToIdx(ev.clientX, ev.clientY);
    if (idx < 0) return;
    ev.preventDefault();
    touchDragging = true;
    try { el.boardSvg.setPointerCapture(ev.pointerId); } catch {}
    pendingTouchIdx = idx;
    renderLoupe(idx, ev.clientX, ev.clientY);
    renderBoard();
  });
  el.boardSvg.addEventListener('pointermove', ev => {
    const idx = svgPointToIdx(ev.clientX, ev.clientY);
    if (touchDragging && ev.pointerType === 'touch') {
      ev.preventDefault();
      if (idx >= 0) {
        pendingTouchIdx = idx;
        renderLoupe(idx, ev.clientX, ev.clientY);
        renderBoard();
      }
      return;
    }
    if (ev.pointerType === 'mouse' && idx !== hoverIdx) {
      hoverIdx = idx;
      scheduleHoverEval(idx);
      renderBoard();
    }
  });
  el.boardSvg.addEventListener('pointerup', ev => {
    if (!touchDragging || ev.pointerType !== 'touch') return;
    touchDragging = false;
    el.boardLoupe.hidden = true;
    if (pendingTouchIdx >= 0 && state.board[pendingTouchIdx] === E.EMPTY) {
      el.touchConfirmCoord.textContent = E.formatCoord(pendingTouchIdx);
      el.touchConfirmBar.hidden = false;
      scheduleHoverEval(pendingTouchIdx);
      renderBoard();
    } else {
      clearTouchPending();
      renderBoard();
    }
  });
  el.boardSvg.addEventListener('pointerleave', () => {
    if (hoverIdx !== -1) {
      hoverIdx = -1;
      cancelHoverEval();
      updateStatus();
      renderBoard();
    }
  });
  el.boardSvg.addEventListener('click', ev => {
    if (touchConfirmOn && ev.pointerType === 'touch' && mode !== 'setup' && state.status === 'playing') return;
    const idx = svgPointToIdx(ev.clientX, ev.clientY);
    clearTouchPending();
    handleBoardClick(idx);
  });
  el.touchConfirmBtn.addEventListener('click', () => {
    const idx = pendingTouchIdx;
    clearTouchPending();
    if (idx >= 0) handleBoardClick(idx);
  });
  el.touchCancelBtn.addEventListener('click', () => {
    clearTouchPending();
    renderBoard();
  });
  el.touchConfirmToggle.addEventListener('change', () => {
    touchConfirmOn = el.touchConfirmToggle.checked;
    persistPrefs();
    if (!touchConfirmOn) clearTouchPending();
  });
  document.querySelectorAll('.bg-swatch').forEach(btn => {
    btn.addEventListener('click', () => {
      bgTheme = btn.dataset.bgTheme || 'warm';
      applyBgTheme(bgTheme, bgCustom);
      persistPrefs();
    });
  });
  if ($('bgColorPicker')) {
    $('bgColorPicker').addEventListener('input', ev => {
      bgCustom = ev.target.value;
      bgTheme = 'custom';
      applyBgTheme(bgTheme, bgCustom);
      persistPrefs();
    });
  }

  el.levelSelect.addEventListener('change', () => {
    aiLevel = Number(el.levelSelect.value) || 2;
    persistPrefs();
    renderAll();
  });

  el.language.addEventListener('change', () => {
    langPref = el.language.value;
    persistPrefs();
    applyLanguage();
  });

  el.help.addEventListener('click', () => el.helpDialog.showModal());

  // Global keyboard shortcuts: '?' opens Help, 'Esc' clears pending touch confirm (Ctrl/⌘+S handled by download.js)
  document.addEventListener('keydown', ev => {
    if (ev.defaultPrevented || ev.ctrlKey || ev.metaKey || ev.altKey) return;
    const tag = ev.target && ev.target.tagName;
    if (tag === 'INPUT' || tag === 'TEXTAREA' || tag === 'SELECT' || (ev.target && ev.target.isContentEditable)) return;
    if (ev.key === '?') {
      if (!document.querySelector('dialog[open]')) {
        ev.preventDefault();
        refreshCacheStatus();
        el.helpDialog.showModal();
      }
    } else if (ev.key === 'Escape' && pendingTouchIdx >= 0 && !document.querySelector('dialog[open]')) {
      clearTouchPending();
      renderBoard();
    }
  });

  el.quickShareBtn.addEventListener('click', () => {
    const inOnline = mode === 'online' && pvpRoomCode;
    el.shareRoomBox.hidden = !inOnline;
    if (inOnline) {
      el.shareRoomDesc.textContent = `${t('pvpRoomCode')}: ${pvpRoomCode}`;
    }
    el.shareDialog.showModal();
  });

  el.undoBtn.addEventListener('click', () => {
    if (mode === 'spectate' || aiThinking || state.history.length === 0) return;
    clearTouchPending();
    if (mode === 'online' && pvpSession) {
      pvpSession.send({ type: 'undo_req' });
      showToast(t('pvpUndoWaiting'), el.undoBtn);
      return;
    }
    if (mode === 'ai') {
      E.undo(state);
      if (state.turn !== humanColor && state.history.length > 0) E.undo(state);
    } else {
      E.undo(state);
    }
    renderAll();
  });

  el.redoBtn.addEventListener('click', () => {
    if (mode === 'online' || mode === 'spectate' || aiThinking) return;
    E.redo(state);
    if (mode === 'ai' && state.turn !== humanColor && state.redoStack.length > 0) E.redo(state);
    renderAll();
  });

  el.swapBtn.addEventListener('click', () => {
    if (mode === 'online' || mode === 'spectate' || aiThinking) return;
    if (mode === 'ai') {
      humanColor = E.opponent(humanColor);
      renderAll();
      if (state.status === 'playing' && state.turn !== humanColor) triggerAI();
    } else {
      state.turn = E.opponent(state.turn);
      renderAll();
    }
  });

  el.passBtn.addEventListener('click', handlePass);

  el.resumeAiBtn.addEventListener('click', () => {
    if (mode === 'ai' && state.status === 'playing' && state.turn !== humanColor) {
      triggerAI();
    }
  });

  el.backToStudyBtn.addEventListener('click', () => {
    if (!studyReturnSnapshot) return;
    cancelAI();
    studyItem = studyReturnSnapshot.item;
    studyMoves = studyReturnSnapshot.moves;
    studyIndex = studyReturnSnapshot.index;
    studyReturnSnapshot = null;
    mode = 'study';
    stepStudy(studyIndex);
  });

  el.evalBtn.addEventListener('click', () => {
    evalOn = !evalOn;
    renderAll();
  });

  el.evalStrengthSelect.addEventListener('change', () => {
    evalStrength = el.evalStrengthSelect.value;
    persistPrefs();
    if (evalOn) renderAll();
  });

  el.localAssistSelect.addEventListener('change', () => {
    assistRule = el.localAssistSelect.value;
    if (!canUseEval()) evalOn = false;
    renderAll();
  });

  // Scoring confirmation buttons
  el.confirmScoreBtn.addEventListener('click', () => {
    if (state.status !== 'scoring') return;
    if (mode === 'online' && pvpSession) {
      myScoreAgreed = true;
      pvpSession.send({ type: 'score_agree', rev: scoreRev });
      if (myScoreAgreed && peerScoreAgreed) E.finalizeScore(state);
      broadcastSpectatorState();
    } else {
      E.finalizeScore(state);
    }
    renderAll();
  });

  el.resumePlayBtn.addEventListener('click', () => {
    if (state.status !== 'scoring') return;
    E.resumeFromScoring(state);
    myScoreAgreed = false;
    peerScoreAgreed = false;
    if (mode === 'online' && pvpSession) {
      pvpSession.send({ type: 'score_resume' });
      broadcastSpectatorState();
    }
    renderAll();
  });

  // New Game dialog
  let selectedNewRule = defaultRule;
  let selectedNewKomi = defaultKomi;
  let selectedNewSide = E.BLACK;
  el.newGameQuickBtn.addEventListener('click', () => {
    selectedNewRule = state.ruleset || defaultRule;
    selectedNewKomi = state.komi;
    selectedNewSide = humanColor;
    el.newGameSideRow.hidden = mode !== 'ai';
    el.optRuleChinese.setAttribute('aria-pressed', String(selectedNewRule === 'chinese'));
    el.optRuleJapanese.setAttribute('aria-pressed', String(selectedNewRule === 'japanese'));
    el.optHandicapSelect.value = String(state.handicap || 0);
    for (const b of el.newGameDialog.querySelectorAll('[data-komi]')) {
      b.setAttribute('aria-pressed', String(Number(b.getAttribute('data-komi')) === selectedNewKomi));
    }
    el.optSideBlack.setAttribute('aria-pressed', String(selectedNewSide === E.BLACK));
    el.optSideWhite.setAttribute('aria-pressed', String(selectedNewSide === E.WHITE));
    el.newGameDialog.showModal();
  });
  for (const rb of [el.optRuleChinese, el.optRuleJapanese]) {
    rb.addEventListener('click', () => {
      selectedNewRule = rb.getAttribute('data-rule');
      el.optRuleChinese.setAttribute('aria-pressed', String(selectedNewRule === 'chinese'));
      el.optRuleJapanese.setAttribute('aria-pressed', String(selectedNewRule === 'japanese'));
      selectedNewKomi = Number(el.optHandicapSelect.value) >= 2 ? 0.5 : (selectedNewRule === 'japanese' ? 6.5 : 7.5);
      for (const x of el.newGameDialog.querySelectorAll('[data-komi]')) {
        x.setAttribute('aria-pressed', String(Number(x.getAttribute('data-komi')) === selectedNewKomi));
      }
    });
  }
  el.optHandicapSelect.addEventListener('change', () => {
    const h = Number(el.optHandicapSelect.value) || 0;
    selectedNewKomi = h >= 2 ? 0.5 : (selectedNewRule === 'japanese' ? 6.5 : 7.5);
    for (const x of el.newGameDialog.querySelectorAll('[data-komi]')) {
      x.setAttribute('aria-pressed', String(Number(x.getAttribute('data-komi')) === selectedNewKomi));
    }
  });

  for (const b of el.newGameDialog.querySelectorAll('[data-komi]')) {
    b.addEventListener('click', () => {
      selectedNewKomi = Number(b.getAttribute('data-komi'));
      for (const x of el.newGameDialog.querySelectorAll('[data-komi]')) {
        x.setAttribute('aria-pressed', String(x === b));
      }
    });
  }
  el.optSideBlack.addEventListener('click', () => {
    selectedNewSide = E.BLACK;
    el.optSideBlack.setAttribute('aria-pressed', 'true');
    el.optSideWhite.setAttribute('aria-pressed', 'false');
  });
  el.optSideWhite.addEventListener('click', () => {
    selectedNewSide = E.WHITE;
    el.optSideBlack.setAttribute('aria-pressed', 'false');
    el.optSideWhite.setAttribute('aria-pressed', 'true');
  });
  el.newGameBtn.addEventListener('click', () => {
    el.newGameDialog.close();
    cancelAI();
    stopStudyAutoPlay();
    leavePvpQuietly();
    exitGuessMode(true);
    resetStudyGuessSession();
    defaultRule = selectedNewRule;
    defaultKomi = selectedNewKomi;
    const handicap = Number(el.optHandicapSelect.value) || 0;
    persistPrefs();
    humanColor = selectedNewSide;
    if (mode === 'online' || mode === 'spectate' || mode === 'study' || mode === 'setup') mode = 'ai';
    studyReturnSnapshot = null;
    clearTouchPending();
    state = E.createState({ ruleset: defaultRule, komi: defaultKomi, handicap });
    renderAll();
    if (mode === 'ai' && state.turn !== humanColor) triggerAI();
  });

  // Modes dialog
  el.menuBtn.addEventListener('click', () => {
    el.resignMenuBtn.hidden = state.status !== 'playing' || mode === 'study' || mode === 'setup' || mode === 'spectate';
    el.modesDialog.showModal();
  });
  el.soloAiBtn.addEventListener('click', () => {
    el.modesDialog.close();
    leavePvpQuietly();
    stopStudyAutoPlay();
    exitGuessMode(true);
    resetStudyGuessSession();
    mode = 'ai';
    renderAll();
    if (state.status === 'playing' && state.turn !== humanColor) triggerAI();
  });
  el.pvpModeBtn.addEventListener('click', () => {
    el.modesDialog.close();
    el.pvpLobbyView.hidden = Boolean(pvpSession);
    el.pvpActiveView.hidden = !pvpSession;
    el.pvpDialog.showModal();
  });
  el.studyLibraryBtn.addEventListener('click', () => {
    el.modesDialog.close();
    openStudyLibrary();
  });
  el.endgameBtn.addEventListener('click', () => {
    el.modesDialog.close();
    enterSetupMode();
  });
  el.ioModeBtn.addEventListener('click', () => {
    el.modesDialog.close();
    el.ioImportInput.value = '';
    el.ioDialog.showModal();
  });
  el.resignMenuBtn.addEventListener('click', () => {
    el.modesDialog.close();
    if (state.status !== 'playing') return;
    const loser = mode === 'ai' ? humanColor : mode === 'online' ? pvpMyColor : state.turn;
    E.resign(state, loser, 'resign');
    if (mode === 'online' && pvpSession) {
      pvpSession.send({ type: 'resign' });
      broadcastSpectatorState();
    }
    renderAll();
  });

  // Setup mode controls
  el.setupBrushBlack.addEventListener('click', () => { setupBrush = E.BLACK; updateSetupUI(); });
  el.setupBrushWhite.addEventListener('click', () => { setupBrush = E.WHITE; updateSetupUI(); });
  el.setupBrushEmpty.addEventListener('click', () => { setupBrush = E.EMPTY; updateSetupUI(); });
  el.setupTurnBtn.addEventListener('click', () => {
    state.turn = E.opponent(state.turn);
    state.initialTurn = state.turn;
    updateSetupUI();
  });
  el.setupRuleBtn.addEventListener('click', () => {
    state.ruleset = state.ruleset === 'japanese' ? 'chinese' : 'japanese';
    updateSetupUI();
  });
  el.setupKomiBtn.addEventListener('click', () => {
    const idx = E.KOMI_OPTIONS.indexOf(state.komi);
    state.komi = E.KOMI_OPTIONS[(idx + 1) % E.KOMI_OPTIONS.length];
    updateSetupUI();
  });
  el.setupClearBtn.addEventListener('click', () => {
    state.board.fill(E.EMPTY);
    state.initialBoard.fill(E.EMPTY);
    renderBoard();
  });
  el.setupCancelBtn.addEventListener('click', () => {
    if (setupBackupState) state = setupBackupState;
    mode = 'ai';
    renderAll();
  });
  el.setupStartBtn.addEventListener('click', () => {
    state = E.createState({ board: state.board, turn: state.turn, ruleset: state.ruleset, komi: state.komi });
    humanColor = state.turn;
    mode = 'ai';
    renderAll();
  });
  el.setupShareBtn.addEventListener('click', () => {
    renderQrInto(el.qrBox, buildShareUrl());
    el.qrDialog.showModal();
  });

  // Study mode controls
  el.studySearch.addEventListener('input', renderStudyList);
  el.studyFirstBtn.addEventListener('click', () => { stopStudyAutoPlay(); stepStudy(0); });
  el.studyPrevBtn.addEventListener('click', () => { stopStudyAutoPlay(); stepStudy(studyIndex - 1); });
  el.studyNextBtn.addEventListener('click', () => { stopStudyAutoPlay(); stepStudy(studyIndex + 1); });
  el.studyPlayBtn.addEventListener('click', () => {
    if (studyPlayTimer) {
      stopStudyAutoPlay();
    } else {
      el.studyPlayBtn.setAttribute('aria-pressed', 'true');
      el.studyPlayLabel.textContent = t('studyPause');
      studyPlayTimer = setInterval(() => {
        if (studyIndex >= studyMoves.length) { stopStudyAutoPlay(); return; }
        stepStudy(studyIndex + 1);
      }, 900);
    }
  });
  el.studyEvalBtn.addEventListener('click', () => {
    if (studyGuessMode) return;
    evalOn = !evalOn;
    renderAll();
  });
  el.studyGuessBtn.addEventListener('click', () => {
    studyGuessMode = !studyGuessMode;
    el.studyGuessBtn.setAttribute('aria-pressed', String(studyGuessMode));
    if (studyGuessMode) {
      stopStudyAutoPlay();
      resetStudyGuessSession();
      suspendEvalForGuess();
      el.studyStatus.textContent = '';
    } else {
      resetStudyPlyGuessState();
      el.studyStatus.textContent = '';
      if (evalPausedByGuess) {
        evalPausedByGuess = false;
        evalOn = true;
      }
    }
    renderAll();
  });
  if (el.studyHintBtn) {
    el.studyHintBtn.addEventListener('click', () => {
      if (!studyGuessMode || !studyItem || studyIndex >= studyMoves.length) return;
      const expected = studyMoves[studyIndex];
      if (!studyPlyRecorded) {
        studyPlyRecorded = true;
        studyGuessPlies++;
      }
      studyPlyUsedHint = true;
      if (studyHintStage === 0) {
        studyHintStage = 1;
        studyHintCount++;
        const { region, line } = describeBoardRegion(expected);
        el.studyStatus.textContent = t('studyHintStage1', { region, line });
      } else if (studyHintStage === 1) {
        studyHintStage = 2;
        studyHintCount++;
        el.studyStatus.textContent = t('studyHintStage2', { coord: E.formatCoord(expected) });
      } else {
        el.studyStatus.textContent = t('studyHintStage2', { coord: E.formatCoord(expected) });
      }
      renderStudyBar();
      renderBoard();
    });
  }
  el.studyTakeoverBtn.addEventListener('click', () => {
    stopStudyAutoPlay();
    exitGuessMode(true);
    studyReturnSnapshot = { item: studyItem, moves: studyMoves.slice(), index: studyIndex };
    humanColor = state.turn;
    mode = 'ai';
    renderAll();
  });
  el.studyShareBtn.addEventListener('click', () => {
    renderQrInto(el.qrBox, buildShareUrl());
    el.qrDialog.showModal();
  });
  el.studyListBtn.addEventListener('click', openStudyLibrary);
  el.studyExitBtn.addEventListener('click', () => {
    stopStudyAutoPlay();
    exitGuessMode(true);
    resetStudyGuessSession();
    studyItem = null;
    mode = 'ai';
    state = E.createState({ ruleset: defaultRule, komi: defaultKomi });
    renderAll();
  });

  // I/O SGF & Notation Dialog
  el.ioCopySgfBtn.addEventListener('click', () => copyText(E.exportSGF(state, { app: 'TaiOne Go 19x19 Master' }), el.ioCopySgfBtn));
  el.ioCopyMovesBtn.addEventListener('click', () => copyText(E.exportTextNotation(state), el.ioCopyMovesBtn));
  el.ioDownloadSgfBtn.addEventListener('click', () => downloadFile('go-19x19-master-game.sgf', E.exportSGF(state, { app: 'TaiOne Go 19x19 Master' }), 'application/x-go-sgf;charset=utf-8', el.ioDownloadSgfBtn));
  el.ioDownloadTxtBtn.addEventListener('click', () => downloadFile('go-19x19-master-notation.txt', E.exportTextNotation(state), 'text/plain;charset=utf-8', el.ioDownloadTxtBtn));
  el.ioImportBtn.addEventListener('click', () => {
    const parsed = E.parseNotation(el.ioImportInput.value);
    if (!parsed.ok) {
      showToast(t('importFail'), el.ioImportBtn);
      return;
    }
    cancelAI();
    stopStudyAutoPlay();
    leavePvpQuietly();
    exitGuessMode(true);
    resetStudyGuessSession();
    state = parsed.state;
    mode = 'ai';
    humanColor = state.turn;
    el.ioDialog.close();
    showToast(t('importOk'));
    renderAll();
  });

  // Share Dialog (R053: nativeShareBtn prefers navigator.share, falls back to clean URL copy + 1.8s toast)
  if (el.nativeShareBtn) {
    el.nativeShareBtn.addEventListener('click', () => {
      const shareUrl = (mode === 'online' && pvpRoomCode) ? buildShareUrl() : cleanCanonicalUrl();
      nativeShareLink(shareUrl, el.nativeShareBtn);
    });
  }
  el.shareBoardBtn.addEventListener('click', () => exportBoardPng(el.shareBoardBtn));
  el.showQrBtn.addEventListener('click', () => {
    el.shareDialog.close();
    renderQrInto(el.qrBox, buildShareUrl());
    el.qrDialog.showModal();
  });
  el.copyShareUrlBtn.addEventListener('click', () => copyText(buildShareUrl(), el.copyShareUrlBtn));
  el.copyNotationBtn.addEventListener('click', () => copyText(E.exportSGF(state, { app: 'TaiOne Go 19x19 Master' }), el.copyNotationBtn));
  el.shareRoomLinkBtn.addEventListener('click', () => copyText(buildShareUrl(), el.shareRoomLinkBtn));
  el.shareRoomQrBtn.addEventListener('click', () => {
    el.shareDialog.close();
    renderQrInto(el.qrBox, buildShareUrl());
    el.qrDialog.showModal();
  });

  // P2P Dialog Tabs & Actions
  function setPvpTab(tab) {
    el.pvpTabCreate.setAttribute('aria-pressed', String(tab === 'create'));
    el.pvpTabJoin.setAttribute('aria-pressed', String(tab === 'join'));
    el.pvpTabLocal.setAttribute('aria-pressed', String(tab === 'local'));
    el.pvpPaneCreate.hidden = tab !== 'create';
    el.pvpPaneJoin.hidden = tab !== 'join';
    el.pvpPaneLocal.hidden = tab !== 'local';
  }
  el.pvpTabCreate.addEventListener('click', () => setPvpTab('create'));
  el.pvpTabJoin.addEventListener('click', () => setPvpTab('join'));
  el.pvpTabLocal.addEventListener('click', () => setPvpTab('local'));

  el.pvpCreateBtn.addEventListener('click', () => {
    const code = P2P.generateRoomCode();
    defaultRule = el.pvpRuleSelect.value;
    startPvpSession('host', code, Number(el.pvpKomiSelect.value), el.pvpAssistSelect.value);
  });
  el.pvpJoinBtn.addEventListener('click', () => {
    const code = P2P.sanitizeRoomCode(el.pvpCodeInput.value);
    if (code.length < 4) {
      el.pvpErrorText.textContent = t('pvpRoomNotFound');
      el.pvpErrorText.hidden = false;
      return;
    }
    startPvpSession('guest', code, defaultKomi, 'off');
  });
  el.pvpStartLocalBtn.addEventListener('click', () => {
    el.pvpDialog.close();
    leavePvpQuietly();
    cancelAI();
    stopStudyAutoPlay();
    exitGuessMode(true);
    resetStudyGuessSession();
    assistRule = el.pvpLocalAssistSelect.value;
    el.localAssistSelect.value = assistRule;
    mode = 'local';
    state = E.createState({ ruleset: el.pvpLocalRuleSelect.value, komi: Number(el.pvpLocalKomiSelect.value) });
    renderAll();
  });
  el.pvpCopyBtn.addEventListener('click', () => copyText(buildShareUrl(), el.pvpCopyBtn));
  el.pvpLeaveBtn.addEventListener('click', () => {
    leavePvpQuietly();
    el.pvpDialog.close();
    mode = 'ai';
    renderAll();
  });
  el.pvpRulesBtn.addEventListener('click', () => {
    el.pvpLobbyView.hidden = true;
    el.pvpActiveView.hidden = false;
    el.pvpDialog.showModal();
  });
  el.pvpMidAssistSelect.addEventListener('change', () => {
    if (mode !== 'online' || !pvpSession) return;
    const desired = el.pvpMidAssistSelect.value;
    pvpSession.send({ type: 'assist_req', rule: desired });
    showToast(t('pvpAssistWaiting'), el.pvpMidAssistSelect);
  });
  el.pvpAcceptBtn.addEventListener('click', () => {
    if (!pvpSession) return;
    if (pendingUndoProposal) {
      pendingUndoProposal = false;
      el.pvpConsentBanner.hidden = true;
      E.undo(state);
      pvpSession.send({ type: 'undo_resp', accepted: true });
      broadcastSpectatorState();
      renderAll();
      return;
    }
    if (!pendingAssistProposal) return;
    assistRule = pendingAssistProposal;
    pendingAssistProposal = null;
    el.pvpConsentBanner.hidden = true;
    el.pvpMidAssistSelect.value = assistRule;
    pvpSession.send({ type: 'assist_resp', accepted: true, rule: assistRule });
    renderAll();
  });
  el.pvpDeclineBtn.addEventListener('click', () => {
    if (!pvpSession) return;
    if (pendingUndoProposal) {
      pendingUndoProposal = false;
      el.pvpConsentBanner.hidden = true;
      pvpSession.send({ type: 'undo_resp', accepted: false });
      return;
    }
    if (!pendingAssistProposal) return;
    const prop = pendingAssistProposal;
    pendingAssistProposal = null;
    el.pvpConsentBanner.hidden = true;
    pvpSession.send({ type: 'assist_resp', accepted: false, rule: prop });
  });

  // Expose update-safety check for site.js
  window.__go19x19MasterCanUpdate = () => state.history.length === 0 && !pvpSession;

  // Initialize from versioned storage snapshot (with legacy key fallback & corrupt JSON resilience) & URL params
  if (typeof RELEASE !== 'undefined') el.version.textContent = RELEASE;
  const savedPrefs = readPrefsSnapshot();
  langPref = (savedPrefs && typeof savedPrefs.lang === 'string') ? savedPrefs.lang : safeGet(LANG_KEY, 'auto');
  const urlParams = new URLSearchParams(location.search);
  const urlLang = matchLanguage(urlParams.get('lang'));
  if (urlLang) langPref = urlLang;

  const rawLevel = (savedPrefs && Number.isFinite(Number(savedPrefs.level))) ? Number(savedPrefs.level) : Number(safeGet(LEVEL_KEY, '2'));
  aiLevel = Math.max(1, Math.min(6, rawLevel || 2));
  const rawRule = (savedPrefs && typeof savedPrefs.rule === 'string') ? savedPrefs.rule : safeGet(RULE_KEY, E.DEFAULT_RULE);
  defaultRule = rawRule === 'japanese' ? 'japanese' : 'chinese';
  touchConfirmOn = (savedPrefs && typeof savedPrefs.touchConfirm === 'boolean') ? savedPrefs.touchConfirm : (safeGet(TOUCH_CONFIRM_KEY, '1') !== '0');
  bgTheme = (savedPrefs && ['warm', 'parchment', 'sage', 'slate', 'walnut', 'charcoal', 'custom'].includes(savedPrefs.bgTheme)) ? savedPrefs.bgTheme : 'warm';
  bgCustom = (savedPrefs && typeof savedPrefs.bgCustom === 'string' && /^#[0-9a-f]{6}$/i.test(savedPrefs.bgCustom)) ? savedPrefs.bgCustom : '#f4f1e8';
  el.touchConfirmToggle.checked = touchConfirmOn;
  applyBgTheme(bgTheme, bgCustom);
  const rawKomi = (savedPrefs && Number.isFinite(Number(savedPrefs.komi))) ? Number(savedPrefs.komi) : Number(safeGet(KOMI_KEY, String(E.DEFAULT_KOMI)));
  defaultKomi = Number.isFinite(rawKomi) ? rawKomi : E.DEFAULT_KOMI;
  const rawEval = (savedPrefs && typeof savedPrefs.evalStrength === 'string') ? savedPrefs.evalStrength : safeGet(EVAL_STRENGTH_KEY, 'deep');
  evalStrength = ['fast', 'deep', 'ultra'].includes(rawEval) ? rawEval : 'deep';
  el.evalStrengthSelect.value = evalStrength;

  state = E.createState({ ruleset: defaultRule, komi: defaultKomi });

  // Restore position or room from URL
  const roomParam = P2P.sanitizeRoomCode(urlParams.get('room'));
  const posParam = urlParams.get('pos');
  const mParam = urlParams.get('m');
  if (roomParam.length >= 4) {
    applyLanguage();
    el.pvpDialog.showModal();
    startPvpSession('guest', roomParam, defaultKomi, 'off');
  } else {
    if (posParam || mParam) {
      const parsed = E.parseNotation(location.href);
      if (parsed.ok) state = parsed.state;
    }
    applyLanguage();
  }
})();
