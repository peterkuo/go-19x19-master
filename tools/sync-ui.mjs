#!/usr/bin/env node
'use strict';

// One-way UI & calibrated L1-L5 engine sync from sibling ../go-19x19 into go-19x19-master.
// Adds WebGPU KataGo weight download progress bar & IndexedDB cache manager UI.
import { copyFileSync, readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const srcApp = resolve(root, '../go-19x19');

for (const f of ['engine.js', 'classics.js', 'style.css', 'qr.js', 'pvp.js', 'download.js']) {
  copyFileSync(resolve(srcApp, f), resolve(root, f));
}

// Append compact progress bar & cache manager styles to style.css
let css = readFileSync(resolve(root, 'style.css'), 'utf8').replaceAll('\r\n', '\n');
css += `
/* KataGo WebGPU Weight Progress & Cache Manager */
.katago-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 6px 10px;
  border-radius: 10px;
  background: var(--surface);
  border: 1px solid var(--border);
  font-size: 0.82rem;
}
.katago-bar[hidden] { display: none; }
.katago-prog-wrap { flex: 1; display: flex; flex-direction: column; gap: 4px; min-width: 0; }
.katago-prog-track { height: 6px; border-radius: 999px; background: var(--surface-2); overflow: hidden; }
.katago-prog-fill { height: 100%; background: var(--accent); width: 0%; transition: width 0.15s ease; }
.katago-cache-box { display: flex; flex-direction: column; gap: 8px; margin-top: 8px; }
.katago-cache-btns { display: flex; flex-wrap: wrap; gap: 6px; }
`;
writeFileSync(resolve(root, 'style.css'), css);

// Sync calibrated L1-L5 lightweight AI as lite-ai.js
const liteSrc = readFileSync(resolve(srcApp, 'ai.js'), 'utf8')
  .replaceAll('\r\n', '\n')
  .replace('const GoAI = (() => {', 'const GoLiteAI = (() => {')
  .replace('module.exports = GoAI;', 'module.exports = GoLiteAI;');
writeFileSync(resolve(root, 'lite-ai.js'), liteSrc);

// Sync & patch locales.js with Grandmaster titles & KataGo UI labels
const MASTER_LOCALE_OVERRIDES = {
  en: {
    appTitle: '19×19 Go Master', level6: 'Lv.6 Grandmaster',
    soloAiDesc: 'Challenge the WebGPU KataGo b20c256x2 19×19 Grandmaster neural network',
    katagoCacheTitle: 'KataGo Engine & Cache',
    katagoClearCache: 'Clear cached weights',
    katagoLoadLocal: 'Load local .fp16.bin'
  },
  'zh-TW': {
    appTitle: '19×19 圍棋大師', level6: 'Lv.6 特級大師',
    soloAiDesc: '挑戰 WebGPU 加速 KataGo b20c256x2（44.8 MB 分片快取）19 路特級大師神經網路',
    katagoCacheTitle: 'KataGo 權重與離線快取',
    katagoClearCache: '清除快取權重',
    katagoLoadLocal: '載入本機 .fp16.bin'
  },
  'zh-CN': {
    appTitle: '19×19 围棋大师', level6: 'Lv.6 特级大师',
    soloAiDesc: '挑战 WebGPU 加速 KataGo b20c256x2 19路特级大师神经网络',
    katagoCacheTitle: 'KataGo 权重与离线缓存',
    katagoClearCache: '清除缓存权重',
    katagoLoadLocal: '加载本地 .fp16.bin'
  },
  ja: { appTitle: '19路囲碁マスター', level6: 'Lv.6 グランドマスター', katagoCacheTitle: 'KataGo モデルとキャッシュ', katagoClearCache: 'キャッシュを削除', katagoLoadLocal: 'ローカル重みを読み込む' },
  ko: { appTitle: '19×19 바둑 마스터', level6: 'Lv.6 그랜드마스터', katagoCacheTitle: 'KataGo 모델 및 캐시', katagoClearCache: '캐시 삭제', katagoLoadLocal: '로컬 가중치 불러오기' },
  es: { appTitle: 'Maestro de Go 19×19', level6: 'Nv.6 Gran Maestro', katagoCacheTitle: 'Motor KataGo y caché', katagoClearCache: 'Borrar caché', katagoLoadLocal: 'Cargar archivo local' },
  pt: { appTitle: 'Mestre de Go 19×19', level6: 'Nv.6 Grande Mestre', katagoCacheTitle: 'Motor KataGo e cache', katagoClearCache: 'Limpar cache', katagoLoadLocal: 'Carregar arquivo local' },
  fr: { appTitle: 'Maître de Go 19×19', level6: 'Niv.6 Grand Maître', katagoCacheTitle: 'Moteur KataGo et cache', katagoClearCache: 'Vider le cache', katagoLoadLocal: 'Charger un fichier local' },
  de: { appTitle: '19×19 Go-Meister', level6: 'St.6 Großmeister', katagoCacheTitle: 'KataGo-Engine & Cache', katagoClearCache: 'Cache leeren', katagoLoadLocal: 'Lokale Datei laden' },
  it: { appTitle: 'Maestro di Go 19×19', level6: 'Lv.6 Grande Maestro', katagoCacheTitle: 'Motore KataGo e cache', katagoClearCache: 'Svuota cache', katagoLoadLocal: 'Carica file locale' },
  ru: { appTitle: 'Мастер Го 19×19', level6: 'Ур.6 Гроссмейстер', katagoCacheTitle: 'Движок KataGo и кэш', katagoClearCache: 'Очистить кэш', katagoLoadLocal: 'Загрузить файл' },
  tr: { appTitle: '19×19 Go Ustası', level6: 'Sv.6 Büyükusta', katagoCacheTitle: 'KataGo Motoru ve Önbellek', katagoClearCache: 'Önbelleği temizle', katagoLoadLocal: 'Yerel dosya yükle' },
  ar: { appTitle: 'أستاذ غو 19×19', level6: 'مستوى 6 أستاذ كبير', katagoCacheTitle: 'محرك KataGo والذاكرة المؤقتة', katagoClearCache: 'مسح الذاكرة المؤقتة', katagoLoadLocal: 'تحميل ملف محلي' },
  hi: { appTitle: '19×19 गो मास्टर', level6: 'स्तर 6 ग्रैंडमास्टर', katagoCacheTitle: 'KataGo इंजन और कैश', katagoClearCache: 'कैश साफ़ करें', katagoLoadLocal: 'लोकल फ़ाइल लोड करें' },
  bn: { appTitle: '১৯×১৯ গো মাস্টার', level6: 'স্তর ৬ গ্র্যান্ডমাস্টার', katagoCacheTitle: 'KataGo ইঞ্জিন ও ক্যাশ', katagoClearCache: 'ক্যাশ মুছুন', katagoLoadLocal: 'লোকাল ফাইল লোড করুন' },
  id: { appTitle: 'Master Go 19×19', level6: 'Lv.6 Grandmaster', katagoCacheTitle: 'Mesin KataGo & Cache', katagoClearCache: 'Hapus cache', katagoLoadLocal: 'Muat file lokal' },
  vi: { appTitle: 'Đại kiện tướng Cờ Vây 19×19', level6: 'Cấp 6 Đại kiện tướng', katagoCacheTitle: 'Công cụ KataGo & Bộ nhớ đệm', katagoClearCache: 'Xóa bộ nhớ đệm', katagoLoadLocal: 'Tải tệp cục bộ' },
  th: { appTitle: 'เซียนโกะ 19×19', level6: 'ระดับ 6 แกรนด์มาสเตอร์', katagoCacheTitle: 'เอนจิน KataGo และแคช', katagoClearCache: 'ล้างแคช', katagoLoadLocal: 'โหลดไฟล์ในเครื่อง' }
};

let localesCode = readFileSync(resolve(srcApp, 'locales.js'), 'utf8').replaceAll('\r\n', '\n');
const patchSnippet = `\nconst masterOverrides = ${JSON.stringify(MASTER_LOCALE_OVERRIDES, null, 2)};\nfor (const [c, ov] of Object.entries(masterOverrides)) {\n  if (messages[c]) Object.assign(messages[c], ov);\n}\n`;
localesCode = localesCode.replace('const languageNames = {', patchSnippet + '\nconst languageNames = {');
writeFileSync(resolve(root, 'locales.js'), localesCode);

// Sync & patch index.html
let html = readFileSync(resolve(srcApp, 'index.html'), 'utf8').replaceAll('\r\n', '\n');
html = html
  .replace('<title>19×19 Go</title>', '<title>19×19 Go Master</title>')
  .replace('download="go-19x19.html"', 'download="go-19x19-master.html"')
  .replace(
    '  <script defer src="./ai.js"></script>',
    '  <script defer src="./lite-ai.js"></script>\n  <script defer src="./vendor/katago/katago-net.js"></script>\n  <script defer src="./ai.js"></script>'
  )
  .replace(
    '      <div id="pvpConsentBanner"',
    `      <div id="katagoBar" class="katago-bar" hidden role="status">
        <div class="katago-prog-wrap">
          <span id="katagoStatusText">KataGo WebGPU</span>
          <div class="katago-prog-track"><div id="katagoProgFill" class="katago-prog-fill"></div></div>
        </div>
      </div>

      <div id="pvpConsentBanner"`
  )
  .replace(
    '    <div class="prefs-box">',
    `    <div class="prefs-box">
      <div class="katago-cache-box">
        <strong data-text="katagoCacheTitle">KataGo Engine &amp; Cache</strong>
        <span id="katagoCacheStatus" class="muted" dir="ltr">WebGPU / IndexedDB</span>
        <div class="katago-cache-btns">
          <button id="katagoClearCacheBtn" type="button" class="small-btn" data-text="katagoClearCache">Clear cached weights</button>
          <label class="small-btn" style="cursor:pointer">
            <span data-text="katagoLoadLocal">Load local .fp16.bin</span>
            <input id="katagoLocalFileInput" type="file" accept=".bin" hidden>
          </label>
        </div>
      </div>
    </div>
    <div class="prefs-box">`
  );
writeFileSync(resolve(root, 'index.html'), html);

// Sync & patch app.js for go-19x19-master storage keys + async KataGo WebGPU + progress/cache UI
let appJs = readFileSync(resolve(srcApp, 'app.js'), 'utf8').replaceAll('\r\n', '\n');
appJs = appJs
  .replaceAll("'go-19x19.", "'go-19x19-master.")
  .replaceAll("'TaiOne Go 19x19'", "'TaiOne Go 19x19 Master'")
  .replaceAll("'go-19x19-board.png'", "'go-19x19-master-board.png'")
  .replaceAll("'go-19x19-game.sgf'", "'go-19x19-master-game.sgf'")
  .replaceAll("'go-19x19-notation.txt'", "'go-19x19-master-notation.txt'")
  .replaceAll('https://peterkuo.github.io/go-19x19/', 'https://peterkuo.github.io/go-19x19-master/')
  .replaceAll("P2P.createSession(role, 'go-19x19',", "P2P.createSession(role, 'go-19x19-master',")
  .replaceAll('__go19x19CanUpdate', '__go19x19MasterCanUpdate');

const syncBlock = `  function refreshEval() {
    evalResults = [];
    if (evalOn && state.status === 'playing' && !aiThinking && canUseEval()) {
      evalResults = AI.evaluateMoves(state, 5, {
        timeMs: evalBudgetMs(),
        opponentLevel: mode === 'ai' ? aiLevel : 6
      });
    }
  }

  function renderAll() {
    refreshEval();
    updateStatus();
    if (mode === 'study') renderStudyBar();
    else if (mode === 'setup') updateSetupUI();
    else renderMoveLog();
    renderBoard();
  }

  function cancelAI() {
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
    aiThinking = false;
  }

  function triggerAI() {
    if (mode !== 'ai' || state.status !== 'playing') return;
    if (state.turn === humanColor) return;
    cancelAI();
    aiThinking = true;
    updateStatus();
    aiTimer = setTimeout(() => {
      aiTimer = null;
      const move = AI.chooseMove(state, aiLevel);
      aiThinking = false;
      if (move) {
        const res = E.applyMoveIdx(state, move.idx);
        if (res.ok && res.scoring) {
          const dead = AI.estimateDeadStones(state);
          E.setDeadStonesMask(state, dead);
        }
      }
      renderAll();
    }, 50);
  }`;

const asyncBlock = `  let evalSeq = 0;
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
      const fullMb = (info.cachedFullBytes / 1048576).toFixed(1);
      const lightMb = (info.cachedLightBytes / 1048576).toFixed(1);
      const hw = info.hasWebGPU ? 'WebGPU' : 'CPU';
      const active = info.activeModelId ? (info.activeModelId + ' · ' + info.activeBackend.toUpperCase()) : hw;
      katagoCacheStatus.textContent = active + ' | Cache: b20=' + fullMb + 'MB, b6=' + lightMb + 'MB';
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
      }
    });
  }
  if (katagoClearCacheBtn) {
    katagoClearCacheBtn.addEventListener('click', () => {
      AI.clearWeightCache().then(() => { refreshCacheStatus(); showToast('Cache cleared', katagoClearCacheBtn); });
    });
  }
  if (katagoLocalFileInput) {
    katagoLocalFileInput.addEventListener('change', () => {
      const f = katagoLocalFileInput.files && katagoLocalFileInput.files[0];
      if (!f) return;
      AI.loadLocalWeightFile(f).then(res => {
        refreshCacheStatus();
        showToast('Loaded ' + res.modelId + ' (' + res.backend.toUpperCase() + ')');
      }).catch(() => showToast('Invalid weight file'));
    });
  }
  el.help.addEventListener('click', refreshCacheStatus);

  function refreshEval() {
    evalSeq++;
    const seq = evalSeq;
    evalResults = [];
    if (!(evalOn && state.status === 'playing' && !aiThinking && canUseEval())) return;
    const snap = E.cloneState(state);
    const oppLevel = mode === 'ai' ? aiLevel : 6;
    const budget = evalBudgetMs();
    AI.evaluateMovesAsync(snap, 5, { timeMs: budget, opponentLevel: oppLevel })
      .then(res => {
        if (seq !== evalSeq || !evalOn || state.status !== 'playing') return;
        evalResults = res || [];
        updateStatus();
        renderBoard();
      })
      .catch(() => {});
  }

  function renderAll() {
    refreshEval();
    updateStatus();
    if (mode === 'study') renderStudyBar();
    else if (mode === 'setup') updateSetupUI();
    else renderMoveLog();
    renderBoard();
  }

  function cancelAI() {
    aiSeq++;
    if (aiTimer) { clearTimeout(aiTimer); aiTimer = null; }
    aiThinking = false;
  }

  function triggerAI() {
    if (mode !== 'ai' || state.status !== 'playing') return;
    if (state.turn === humanColor) return;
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
            const dead = AI.estimateDeadStones(state);
            E.setDeadStonesMask(state, dead);
          }
        }
        renderAll();
      }).catch(() => {
        if (seq !== aiSeq) return;
        aiThinking = false;
        renderAll();
      });
    }, 40);
  }`;

if (!appJs.includes(syncBlock)) throw new Error('sync-ui.mjs: failed to locate syncBlock in app.js');
appJs = appJs.replace(syncBlock, asyncBlock);
writeFileSync(resolve(root, 'app.js'), appJs);

// Sync site.js and versions.js
let siteJs = readFileSync(resolve(srcApp, 'site.js'), 'utf8').replaceAll('\r\n', '\n')
  .replaceAll('__go19x19CanUpdate', '__go19x19MasterCanUpdate')
  .replaceAll('/go-19x19/', '/go-19x19-master/')
  .replaceAll('&t=go-19x19&', '&t=go-19x19-master&');
writeFileSync(resolve(root, 'site.js'), siteJs);

let versionsJs = readFileSync(resolve(srcApp, 'versions.js'), 'utf8').replaceAll('\r\n', '\n')
  .replaceAll('go-19x19-', 'go-19x19-master-');
writeFileSync(resolve(root, 'versions.js'), versionsJs);

// Sync icons
mkdirSync(resolve(root, 'icons'), { recursive: true });
for (const n of [180, 192, 512]) {
  copyFileSync(resolve(srcApp, `icons/app-${n}.png`), resolve(root, `icons/app-${n}.png`));
}

console.log('Synced UI & calibrated L1-L5 from ../go-19x19 into go-19x19-master.');
