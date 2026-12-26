# `go-19x19-master` 專案知識庫

> 最後壓縮日期：2026-12-25
> 本檔為 `go-19x19-master` 專案專屬知識（純標準 Markdown、隨專案 Git 保存，換任何 AI 皆可無痛接手；壓縮後建議 ≤ 150 行）。跨棋種憲法見 `../webapp-kit/docs/TWO-PLAYER-GAME-SPEC.md`。

## ⚠️ 待裁決衝突／待確認是否過時

- 提醒：若未來執行 `node tools/sync-ui.mjs` 從 `../go-19x19` 單向同步 UI，須同步保留本專案 R2 升級項目（四層文件、防禦性儲存與錯誤逃生條、`--tap-min: 44px` tokens、Open Graph、R053 `#nativeShareBtn` 與 18 語系 `r2Overrides`），避免覆蓋退回舊規範。

## 🎯 第一層：願景、憲法與真人原話（神聖不可動區）

> 僅在使用者明確拍板後才可增修或廢止；壓縮時不得自動刪除或改寫。任何 AI 接手前必先完整閱讀此區。

### 專案願景與「為什麼要做」
- 在純靜態零後端瀏覽器中提供對標人類天花板的 19×19 圍棋體驗（桌面 WebGPU 跑官方 KataGo `b20c256x2`，手機／離線自動降級 `b6c96`），同時完整承襲象棋母版一致的棋類操作介面與工具。

### 🏛️ 不可動憲法原則
1. **純靜態 WebGPU + 分片 KataGo + IndexedDB 永久快取**：44.80 MB `b20c256x2` FP16 權重切為 4 片（每片 ≤ 12 MB）遠低於 GitHub 50 MB 警告與 100 MB 硬上限；`sw.js` 刻意排除分片，統一由 IndexedDB 快取並提供進度條與清除／本機載入管理。
2. **無 WebGPU／行動端自動降級**：偵測無 `navigator.gpu` 或窄螢幕時自動降級至 `b6c96`（1.96 MB FP16），避免手機 OOM。
3. **`offline.html` 不硬塞 45 MB Base64**：僅內嵌 `b6c96`（總檔 ~2.9 MB），且移除 `fetch()` 與 `indexedDB` 以通過歷史版本隔離驗證，另保留本機 `.fp16.bin` 選檔載入入口。
4. **單向同步**：共享 UI 與 L1–L5 (`lite-ai.js`) 設計上由 `node tools/sync-ui.mjs` 單向從 `../go-19x19` 同步（但同步前須核對 R2 防禦性與設計規範，不回退）。
5. **遵守棋類憲法（`TWO-PLAYER-GAME-SPEC.md`）**：保留名局打譜、擺殘局、SGF 存讀匯入、電腦輔助（禁用「讓子」）、`opponentLevel` 勝率、`↶ 悔棋 │ ↷ 前進 │ ⇅ 換手`（禁用「重做」；人機無條件悔棋／真人同意制）、右上角獨立彎箭頭分享彈窗與 QR、P2P 4 碼房＋最多 8 人觀戰。

### 🗣️ 真人關鍵原話摘錄（原汁原味保留，公開專案不含個資）
- （本輪由使用者全權委任完成 R2 規範升級、UI 打磨、archive 封存、CI 與 git/gh 發布；尚未有專案額外原話需補錄。）

## 💡 第二層：給人看的技術真相與決策依據（消滅 AI 黑盒）

- `2026-12-25`｜為何 `offline.html` 不可出現 `location.reload`、`fetch(`、`href=`、`src=` 或 `localStorage.clear()`｜`tools/verify.mjs` 與 `tools/history.mjs` 會對 `offline.html` 做嚴格隔離掃描以確保封存舊版永不連網也不會清掉他版資料。因此錯誤逃生條的「重新載入」採 `history.go(0)`，「重設設定」採逐鍵 `localStorage.removeItem(...)`。｜未來若修改 `tools/verify.mjs` 規則，須同步評估封存隔離保證。
- `2026-12-25`｜為何桌面 WebGPU 速度待實機獨顯驗收｜無頭環境通常無實體獨立 GPU，自動走 `b6c96` CPU 路徑；`b20c256x2` 分片完整性與 SHA-256 已於 `tools/calibrate-master.mjs` 驗證，實際推論 FPS 仍需實體獨顯 Chrome/Edge 抽測。

## ⭐ 第三層：核心決策與踩坑解法（按重要度排序）

### 關鍵決策（為何這樣做）
- **MIT 授權**：KataGo 原始碼與 `katagotraining.org` 官方權重皆為 MIT / 寬鬆授權，故維持 MIT License 並於 `vendor/katago/NOTICE.txt` 完整署名。
- **零依賴原生 WGSL Compute Shaders**：直接在 `vendor/katago/katago-net.js` 實作 KataGo v8 WGSL 計算著色器（`bnRelu` / `conv3x3` / `gpool`），免去 20 MB `onnxruntime-web` 膨脹與 COOP/COEP 限制。
- **版本化儲存向下相容**：`go-19x19-master.prefs`（`schemaVersion: 1`）與既有個別 key 並存，讀到損毀 JSON 自動降級不白屏，既滿足防禦性底線也不丟失舊玩家偏好。
- **R053 分享雙層體驗**：維持右上角獨立彎箭頭 `#quickShareBtn` 開啟 `#shareDialog`（符合棋類憲法），於彈窗頂端新增 `#nativeShareBtn` 優先呼叫 `navigator.share`，不支援時降級複製乾淨正式網址並顯示 1.8s 不擠動版面 Toast；分享棋盤 PNG 時也優先走 `navigator.canShare({ files })`。

### 踩坑與解法（防重踩）
- `2026-12-25`｜`tools/history.mjs` 殘留 `go-9x9` 下載檔名與隔離前綴｜因初始建立時由 `go-9x9` 移植，已修正為 `go-19x19-master`。
- `2026-12-25`｜擺殘局「開打」與啟動還原忽略 `ruleset`｜`setupStartBtn` 與啟動初始化 `E.createState` 漏傳 `ruleset`，導致切到日本規則開打後退回中國規則；已修正並補上 `defaultRule`。
- `2026-12-25`｜`--muted: #6e6a61` 在 `--surface-2` (`#ece7da`) 對比度僅 ~4.35:1（未達 WCAG AA 4.5:1）｜調整為 `#5f5b52`（對比度 ≥ 5.4:1）。
- `2026-12-25`｜`tools/verify.mjs` 以相對路徑讀檔｜執行時須先切到專案根目錄 `C:\projects\webApp\go-19x19-master` 再跑 `node --test tools/verify.mjs`。
- `2026-12-25`｜`app.js` 的 KataGo 快取提示曾硬編碼英文｜已補齊 18 語系 `r2Overrides`（含 `shareLink`、`katago*`、`error*`）。
- `2026-12-26`｜`R106` 體檢發現 `classics.js` 兩場歷史名局僅 18/16 手開局且標題未齊、猜招未鎖 `#studyEvalBtn` 與未來手數提示、`locales.js` 殘留「9 路」與「高段／有段」宣稱｜已於 `v010` 補齊完整 325/180 手原局、實作猜招防洩題＋兩段式提示與純命中率、改預設 Lv.2、修正 18 語系誠實引擎規格，並將以上防線固化進 `tools/r106.test.mjs`。

## 📥 第四層：近期討論收件區（待壓縮）

> 日常討論拍板、解坑、換題、收尾或點名記錄時自動追加於此；滿 10 則、超過 180 行、滿 30 天或里程碑完成時壓縮上移並清空。

- `2026-12-26`｜完成 `R106`（`v010`）全面體檢與修繕（猜招防洩題＋兩段式提示、325/180 手完整名局、手數編號對齊與「9 路」清除、18 語系＋README 誠實引擎表述、預設 Lv.2），已獲授權發布並封存 `v009`。
