# 專案交接 — `go-19x19-master`

## 目標與使用情境
- 19×19 圍棋特級大師版（純靜態 WebGPU + 官方 KataGo v8，MIT 授權）：
  - 桌機 WebGPU 預設載入分片官方 **`g170-b20c256x2-s5303129600-d1228401921`**（44.80 MB FP16，4 片各 ≤ 12 MB）並永久寫入 IndexedDB 快取，附下載進度條與快取管理面板。
  - 無 WebGPU／手機端自動降級至官方 **`kata1-b6c96-s175395328-d26788732`**（1.96 MB FP16）防 OOM。
  - L1–L5 承繼已校準輕量引擎（`lite-ai.js`），L6 與「◎ 評估」全火力跑 KataGo PUCT MCTS。

## 單檔離線版、封存與授權
- 目前版本：**`v003`**，正式網址：`https://peterkuo.github.io/go-19x19-master/`。
- `offline.html`（2.96 MB）僅內嵌輕量 `b6c96` 並保留本機 `.fp16.bin` 選檔載入，不硬塞 45 MB Base64。
- 歷史封存：`history/v001.html` 與 `history/index.json`（自 `d4f3da1` 封存，已修正 `tools/history.mjs` 舊版 `go-9x9` 下載檔名與儲存隔離前綴）。
- 授權：MIT License（KataGo 程式碼與權重完整聲明見 `vendor/katago/NOTICE.txt`）。

## 本輪（`v003`）Wave3 Flagship90 評審修繕（依 `docs/REVIEW.md` Top 3）
- **KataGo 權重與點目接線修復（`ai.js` + `app.js`）**：
  - 修復 `ensureModelLoaded()` 下載失敗未清回 `loadPromise = null` 的卡死 Bug，並於失敗時透過進度監聽與 Toast 提示使用者可重試。
  - 解除 `estimateDeadStones` 僅限 `b6c96` 的人工限制，新增 `ownership` 盤面快取與非同步 `estimateTerritoryAsync` / `estimateDeadStonesAsync`，讓已載入的 `b20c256`（WebGPU）與 `b6c96` 都能直接驅動即時領地熱區與點目死子判定；並拉開 CPU 評估檔位（2 / 3 / 5 次）。
  - 補齊 `#studyExitBtn` 離開打譜時遺漏的 `ruleset: defaultRule`。
- **主畫面分析入口 2→1 與手機首屏瘦身（`index.html` + `style.css` + `app.js`）**：
  - 移除 `.status-right` 僅 `28px` 高的 `#territoryBtn`，將領地熱區整併進 `◎ 評估`（並補上評估計算中的 `aria-busy` / `.is-loading` 視覺回饋）。
  - 將低頻 `#evalStrengthSelect`（「快速／深入／極致」）移入 `#helpDialog` 偏好設定區，使 `#playBar` 精簡為整齊 2 排（4 鍵動作列 + 3 鍵「◎ 評估｜↺ 新局｜☰ 模式」）。
  - 將 `#moveLog` 移至 `#studyBar` 之後，桌機版仍維持右欄下方位置，手機版則自然排於 `#playBar` 下方，釋放首屏棋盤空間。
- **選單去重、去工程師腔與死活題防暴雷（`index.html` + `app.js` + `locales.js`）**：
  - 移除 `#modesDialog` 內與右上角 `#quickShareBtn` 重複的 `#notationModeBtn`。
  - 將 `#katagoCacheStatus` 與本機匯入按鈕改為 18 語系白話文案（新增 `r3Overrides` 補齊 18 語系）。
  - 開啟猜棋模式（`studyGuessMode`）時自動隱藏 `#studyNote` 直至答對最後一手，避免死活題正解座標破梗。
- **驗證結果**：已重建 `offline.html`，通過 `node --test tools/verify.mjs`（11/11 PASS）、`stability-lint.mjs`（0 error / 0 warn）、`stability-smoke.mjs`（5/5 gates PASS）與 KataGo `ownership` / 死子接線實測。

## 本輪（`v002`）R2 規範升級與 UI 打磨
- **四層 `docs/KNOWLEDGE.md`**：對齊 `webapp-kit` `d6540e5`（≤ 150 行）。
- **防禦性前端底線**：新增 `go-19x19-master.prefs`（`schemaVersion: 1`）與既有個別 key 並存且全面包 `try/catch`（損毀 JSON 安全降級）；加入全域 `error` / `unhandledrejection` 逃生條 `#errorEscapeBar`（重設設定採逐鍵 `removeItem`、重載採 `history.go(0)`，嚴守離線隔離）；零外部 CDN。
- **Design Tokens、無障礙與 UI 打磨**：補齊 `--line`、`--tap-min: 44px`、`--shadow-sm/md`、`--ease`、全域 `:focus-visible`、`@media (prefers-reduced-motion: reduce)`；微調 `--muted: #5f5b52`（WCAG AA ≥ 5.4:1）與 `.move-chip.future` 可讀性；主要互動按鈕 ≥ 44×44px；棋盤與棋子圓點立體層次、按鈕微觸感；Toast 改 1.8s 平滑淡出不擠版。
- **快捷鍵與 Open Graph**：補齊 `?` 開啟說明、`Esc` 取消觸控暫選，保留 `Ctrl/⌘+S` 下載離線單檔；補齊 `og:type` / `og:title` / `og:description` / `og:url`。
- **R053 分享升級**：保留右上角獨立彎箭頭 `#quickShareBtn` 開啟 `#shareDialog`（遵守棋類憲法），彈窗頂端新增 `#nativeShareBtn` 優先呼叫 `navigator.share`，不支援降級複製乾淨正式網址＋1.8s Toast；分享棋盤 PNG 優先走 `navigator.canShare({ files })`。
- **Bug 修復**：`tools/history.mjs` 修正 `go-9x9` 殘留；`tools/directory-names.mjs` 預設專案名修正；`app.js` 補齊 `setupStartBtn` 與啟動初始化遺漏的 `ruleset`；KataGo 快取提示全面改走 18 語系 `r2Overrides`。
- **GitHub Actions CI**：新增 `.github/workflows/verify.yml` 與 `tools/smoke.mjs`（複用 `tools/preview.mjs` 安全放行清單）。

## 本機預覽、測試、建置及發布指令
- 編下一版／離線打包：`node tools/prepare-preview.mjs`（或 `node tools/offline.mjs`）
- 封存舊版：`node tools/history.mjs <full-published-commit>`
- 規範驗證：`node --test tools/verify.mjs`（11/11 PASS）
- 分片與大師校準：`node tools/calibrate-master.mjs 4`（4/4 = 100%）
- CI 煙霧測試（需 playwright）：`node tools/smoke.mjs`
- 預覽：`node tools/preview.mjs 4196`

## 已測項目與結果、實機待測項目
- 已通過：`verify.mjs` 11/11、`calibrate-master.mjs 4`（KataGo L6 vs Lite L5 4/4 = 100%）、無頭 Edge CDP（`1280×800`、`390×844`、互動、R053、QR `188×188`、`localStorage` 持久化、損毀 JSON 降級、錯誤逃生條、`file://offline.html`）全數 PASS（詳見 `AUDIT_REPORT.md`）。
- 實機待測項目：具備實體獨立顯卡之桌面 Chrome/Edge 實機 WebGPU 推論速度與初次 44.8 MB 分片下載體驗。
- 下一步：同步留意若日後從 `../go-19x19` 執行 `tools/sync-ui.mjs`，勿覆蓋本版 R2 規範升級。
