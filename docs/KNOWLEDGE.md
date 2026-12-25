# 專案知識庫 — `go-19x19-master`

> 最後壓縮日期：2026-12-25
> 跨棋種共通憲法見 `../webapp-kit/docs/KNOWLEDGE-TWO-PLAYER.md`，19×19 規則與 UI 見 `../go-19x19/docs/KNOWLEDGE.md`。

## 🏛️ 第一層：專案憲法原則
1. **純靜態 WebGPU + 分片 KataGo + IndexedDB 永久快取**：44.80 MB `b20c256x2` FP16 權重切為 4 片（每片 ≤ 12 MB）遠低於 GitHub 50 MB 警告與 100 MB 硬上限；`sw.js` 刻意排除分片，統一由 IndexedDB 快取並提供進度條與清除／本機載入管理。
2. **無 WebGPU／行動端自動降級**：偵測無 `navigator.gpu` 或窄螢幕時自動降級至 `b6c96`（1.96 MB FP16），避免手機 OOM。
3. **`offline.html` 不硬塞 45 MB Base64**：僅內嵌 `b6c96`（總檔 ~2.9 MB），且移除 `fetch()` 與 `indexedDB` 以通過歷史版本隔離驗證，另保留本機 `.fp16.bin` 選檔載入入口。
4. **單向同步**：所有共享 UI 與 L1–L5 (`lite-ai.js`) 由 `node tools/sync-ui.mjs` 單向從 `../go-19x19` 同步。

## ⭐ 第二層：核心重點與現行決策
- **授權**：KataGo 原始碼與 `katagotraining.org` 官方權重皆為 MIT / 寬鬆授權，故本專案維持 **MIT License** 並於 `vendor/katago/NOTICE.txt` 完整署名。
- **零依賴原生 WGSL Compute Shaders**：直接在 `vendor/katago/katago-net.js` 實作 KataGo v8 WGSL 計算著色器（`bnRelu` / `conv3x3` / `gpool`），免去 20 MB `onnxruntime-web` 膨脹與 COOP/COEP 限制。

## 📥 第三層：近期討論收件區
（空）
