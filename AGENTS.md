# 19×19 Go Master (`go-19x19-master`) — Project Guide

- Pure-static WebGPU + KataGo Grandmaster edition of `../go-19x19`.
- **License**: **MIT** (KataGo engine & weights and all runtime code are MIT / permissive; full attribution in `vendor/katago/NOTICE.txt`).
- **Dual-tier KataGo v8 Neural Networks**:
  - **Desktop WebGPU (default)**: Official KataGo v8 **`g170-b20c256x2-s5303129600-d1228401921`** (44.80 MB FP16, split into 4 × ~11.2 MB shards in `vendor/katago/b20c256/` with SHA-256 manifest, downloaded on demand with progress bar and permanently cached in IndexedDB).
  - **Automatic CPU / Mobile / Offline Fallback**: Official KataGo v8 **`kata1-b6c96-s175395328-d26788732`** (1.96 MB FP16).
  - **Single-file `offline.html`**: Embeds lightweight `b6c96` (~2.9 MB total; never stuffs 45 MB Base64) and supports loading a local `.fp16.bin` weight file from disk via Help → KataGo Engine & Cache.
- **One-way UI & L1–L5 sync**: Run `node tools/sync-ui.mjs` to sync shared UI and calibrated L1–L5 (`lite-ai.js`) from `../go-19x19`.
- Commands:
  - Sync from `go-19x19`: `node tools/sync-ui.mjs`
  - Build offline HTML: `node tools/offline.mjs`
  - Verify kit & 18 locales: `node --test tools/verify.mjs`
  - Calibrate KataGo L6 & verify shards: `node tools/calibrate-master.mjs 4`
  - Preview: `node tools/preview.mjs 4196`
