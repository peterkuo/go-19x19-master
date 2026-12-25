# 專案交接 — `go-19x19-master`

## 目標與使用情境
- 19×19 圍棋特級大師版（純靜態 WebGPU + 官方 KataGo v8，MIT 授權）：
  - 桌機 WebGPU 預設載入分片官方 **`g170-b20c256x2-s5303129600-d1228401921`**（44.80 MB FP16，4 片各 ≤ 12 MB）並永久寫入 IndexedDB 快取，附下載進度條與快取管理面板。
  - 無 WebGPU／手機端自動降級至官方 **`kata1-b6c96-s175395328-d26788732`**（1.96 MB FP16）防 OOM。
  - L1–L5 由 `node tools/sync-ui.mjs` 單向承繼 `go-19x19` 已校準輕量引擎（`lite-ai.js`），L6 與「◎ 評估」全火力跑 KataGo PUCT MCTS。

## 單檔離線版與授權
- `offline.html`（2.94 MB）僅內嵌輕量 `b6c96` 並保留本機 `.fp16.bin` 選檔載入，不硬塞 45 MB Base64。
- 授權：MIT License（KataGo 程式碼與權重完整聲明見 `vendor/katago/NOTICE.txt`）。
- 版本：`v001`，正式網址：`https://peterkuo.github.io/go-19x19-master/`。

## 本機預覽、測試、建置及發布指令
- 同步 UI：`node tools/sync-ui.mjs`
- 離線打包：`node tools/offline.mjs`
- 規範驗證：`node --test tools/verify.mjs`（11/11 PASS）
- 分片與大師校準：`node tools/calibrate-master.mjs 4`
- 預覽：`node tools/preview.mjs 4196`

## 已測項目與結果
- 分片 SHA-256、`verify.mjs` 11/11、KataGo L6 vs Lite L5 4/4 (100%)、實機雙視窗 + `file://offline.html` E2E 全數通過，詳見 `AUDIT_REPORT.md`。
- 實機待測項目：具備實體獨立顯卡之桌面 Chrome/Edge 實機 WebGPU 推論速度與初次 44.8 MB 分片下載體驗。
