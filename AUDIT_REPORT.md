# Quality Audit Report — `go-19x19-master` (v001)

Date: 2026-12-25

| Gate | Scope | Result |
| --- | --- | --- |
| Shards & Integrity | Official KataGo v8 `g170-b20c256x2-s5303129600-d1228401921` (44.80 MB FP16, 4 shards ≤ 12 MB, SHA-256) | **PASS** |
| Neural Calibration | `tools/calibrate-master.mjs` (KataGo L6 vs Lite L5 4/4 = 100%, 5x deterministic `Q17`, 47.6% opening WR) | **PASS** |
| Kit & 18 Locales | `tools/verify.mjs` (11/11 PASS, `offline.html` 2.94 MB zero `fetch()`/zero `indexedDB`, SW excludes heavy shards) | **PASS** |
| Headless Edge E2E | Desktop `1280×800`, Mobile `390×844`, `file://offline.html` | **PASS** (0 errors, 0px overflow, QR `<svg>` 188×188 rendered) |
