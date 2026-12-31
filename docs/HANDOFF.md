# 專案交接 — `go-19x19-master`

## 目標與使用情境
- 19×19 圍棋特級大師版（純靜態 WebGPU + 官方 KataGo v8，MIT 授權）：
  - 桌機 WebGPU 預設載入分片官方 **`g170-b20c256x2-s5303129600-d1228401921`**（44.80 MB FP16，4 片各 ≤ 12 MB）並永久寫入 IndexedDB 快取，附下載進度條與快取管理面板。
  - 無 WebGPU／手機端自動降級至官方 **`kata1-b6c96-s175395328-d26788732`**（1.96 MB FP16）防 OOM。
  - L1–L5 承繼已校準輕量引擎（`lite-ai.js`），L6 與「◎ 評估」全火力跑 KataGo PUCT MCTS。

## 單檔離線版、封存與授權
- 目前版本：**`v011`**，正式網址：`https://peterkuo.github.io/go-19x19-master/`。
- `offline.html` 僅內嵌輕量 `b6c96` 並保留本機 `.fp16.bin` 選檔載入，不硬塞 45 MB Base64。
- 歷史封存：`history/index.json`（含 `v009` 與 `v001` 封存，發布時由 `tools/publish.mjs` 自動封存前一正式版）。
- 授權：MIT License（KataGo 程式碼與權重完整聲明見 `vendor/katago/NOTICE.txt`）。

## 本輪（`v011`）Wave 2 對齊紀錄（原地修繕，遵守 R175 零觸動 KataGo／引擎）
- 依 `R175` **未執行舊版 `sync-ui.mjs`**，完整保留 `ai.js`、`lite-ai.js`、`vendor/katago/`、`engine.js`、`pvp.js`、`classics.js` 與全部 R106 猜招防洩題／提示／深度設定。
- **修復手機頂列破版（`board-topbar-tall: 77px > 56px`）與 `stability-lint` 0 error / 0 warn**：將 `<select id="language">` 移入 `#helpDialog` `.prefs-box`（R100），改採手機直向 5 層 Flex（`.topbar ≤ 52px`、`.board-stage { flex: 0 0 auto; }`、`#moveLog` `order: 4`、`#playBar` 貼底 `44px–56px`）；`#helpDialog` footer 補精確 `href="https://peterkuo.github.io/webApps/"` 與 `verify.mjs`/`history.mjs` 精確白名單（R110）；`t(key)` 改安全 fallback `''`（R095）。
- **R163 護眼背景與功能區配色**：6 組校準預設色票＋自訂 `<input type="color">`（WCAG 亮度推導，持久化至 `go-19x19-master.prefs`，深色同步轉暗彈窗／橫幅／確認條與微降棋盤亮度），於 `locales.js` 以 `r163Overrides`＋`r163LangFix` 補齊 18 語系。
- **v2 體驗檢查**：新增 `#evalBar` 細長勝率條（0px 擠移，猜招時隱藏）與 `?` 勝率依據說明。
- **驗收結果（`v011`）**：重建 `offline.html`、`verify.mjs` **11/11 PASS**、`stability-lint` **0 error / 0 warn**、`stability-smoke` **8/8 gates PASS**。

## 前輪（`v010`）共通規範提案 `R106` 體檢與修繕
1. **猜招防洩題＋兩段式提示（`index.html` + `style.css` + `app.js` + `locales.js`）**：
   - 進入猜著練習（`studyGuessMode`）時自動停止自動播放、暫停並清除 AI 評估建議點／勝率／領地疊加並鎖定 `#studyEvalBtn`（同步於 `#studyMoves` 遮罩尚未猜到的後續手數為 `?` 且禁用點擊）；退出猜著、`從此接手` 或換局／切模式時自動恢復先前開啟的評估狀態。
   - 新增 `#studyHintBtn`（「💡 提示」）：第 1 下標示 3×3 九宮分區＋線位提示（`studyHintStage1` + 棋盤虛線區塊框，不居中暴露精確座標）；第 2 下標示正解落點座標與醒目標記（`studyHintStage2` + 橘色光圈）；提示另計使用次數（`studyHintCount`）並將已使用提示或已猜錯之手排除於純命中率計算（`studyGuessPureHits / studyGuessPlies`），不灌水純命中率。
2. **內建歷史經典名局完整性核對（`classics.js`）**：
   - 修正 `ear-reddening`（補齊 CWI `Shusaku/126.sgf` 完整 325 手原局，含第 127 手 K11 耳赤之妙手，黑勝 2 目）與 `alphago-g4`（補齊 CWI `AlphaGo/LeeSedol/4.sgf` 完整 180 手原局，含第 78 手 L11 神之一手，白中盤勝），原本兩者僅為 18／16 手開局節選且標題未盡一致；5 則布局／定石、3 則死活詰棋、2 則手筋維持原樣；全庫 12 項經 `engine.js` 100% 合法著手驗證通過。
3. **棋譜「手」計數與無殘留（`app.js` + `locales.js`）**：
   - 確認盤面棋譜 `#moveLog`、打譜手順 `#studyMoves`、文字匯出皆採圍棋傳統逐「手」編號；`#statusMeta` 改以 18 語系 `moveCount`（「第 N 手」）呈現，並於打譜標題列新增 `#studyMeta`（「第 N / total 手」）對齊編號。
   - 修復 `locales.js` `zh-TW`/`zh-CN` `studyDesc` 殘留的「9 路」誤植為「19 路」，並將 `studyPrev`/`studyNext` 對齊「上一手／下一手」；確認全 18 語系無 `Pure-JS` 殘留。
4. **引擎棋力宣稱誠實專業（`locales.js` + `README.md`）**：
   - 移除 `zh-TW`（`Lv.4 業餘強手` / `Lv.5 高段` → `Lv.4 熟練` / `Lv.5 專家`）、`zh-CN`、`ja`（`有段` → `エキスパート`）、`ko`（`유단자` → `전문가`）之未換算段位宣稱，以及 `README.md`「Superhuman」誇大字眼。
   - 補齊全 18 語系 `soloAiDesc` 與 `evalExplain`，誠實說明「L1–L5 校準輕量引擎＋L6／評估 KataGo v8 神經網路（WebGPU `b20c256x2` 或 CPU／離線自動降級 `b6c96`）」以及實際棋力受 GPU/CPU 硬體、評估深度（200–950 ms）與盤面複雜度影響。
5. **首次預設難度改為 Lv.2（`app.js`）**：
   - 將 `aiLevel` 初次預設由 `3` 改為 `2`（保留 `go-19x19-master.prefs` / `go-19x19-master.level` 記住使用者上次選擇）。
- **本輪測試與驗收（`v010`）**：
  - 新增 `tools/r106.test.mjs` 並擴充 `tools/smoke.mjs`；已重建 `offline.html`。
  - 全數通過：`node --test tools/verify.mjs`（11/11 PASS）、`node --test tools/r106.test.mjs`（3/3 PASS，含無頭 Edge 真實瀏覽器 E2E）、`stability-lint go-19x19-master`（0 error / 0 warn）、`stability-smoke go-19x19-master`（5/5 gates PASS）。
  - 狀態：已獲使用者授權 `git gh 收尾 archive`，提交並推送發布 `v010`（同步封存 `v009` 並投遞公開目錄佇列）。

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
- R106 體檢與無頭 Edge E2E：`node --test tools/r106.test.mjs`（3/3 PASS）
- 分片與大師校準：`node tools/calibrate-master.mjs 4`（4/4 = 100%）
- CI 煙霧測試（需 playwright）：`node tools/smoke.mjs`
- 預覽：`node tools/preview.mjs 4196`

## 已測項目與結果、實機待測項目
- 已通過（`v010`）：`verify.mjs` 11/11、`r106.test.mjs` 3/3（名局 325/180 手合法性、18 語系與 README 檢查、無頭 Edge Lv.2 預設與記憶、猜著防洩題與兩段式提示／純命中率）、`stability-lint` 0 error/0 warn、`stability-smoke` 5/5 gates。
- 歷史已通過：`calibrate-master.mjs 4`（`v009` 前既有校準）、Edge WebGPU 實測（`v009`）。
- 實機待測項目：具備實體獨立顯卡之桌面 Chrome/Edge 實機 WebGPU 推論速度與初次 44.8 MB 分片下載體驗。
- 下一步：日後若從 `../go-19x19` 執行 `tools/sync-ui.mjs`，須注意保留 R2/R3/R106 升級項目避免被覆蓋。

## 2026-12-29 · wave3 GO-19X19-MASTER-P2-001

按原題修正操作區與顯示，保留原規則，逐項核對網頁與離線版。 Chrome 本機網頁與離線檔、專案測試 11 項通過，靜態檢查無新增錯誤或警告。v012 僅本機預覽，未提交、未發布。

## T5 靜態回測 · v012

已處理 moreapps-id-nonstandard。Chrome 網頁與離線版、專案測試 11 項及 strict 通過。沿用本機候選，未提交、未發布。
