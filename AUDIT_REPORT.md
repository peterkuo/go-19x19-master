# Quality Audit Report — `go-19x19-master` (v002)

Date: 2026-12-25

| Gate | Scope | Result |
| --- | --- | --- |
| Shards & Integrity | Official KataGo v8 `g170-b20c256x2-s5303129600-d1228401921` (44.80 MB FP16, 4 shards ≤ 12 MB, SHA-256) | **PASS** |
| Neural Calibration | `tools/calibrate-master.mjs 4` (KataGo L6 vs Lite L5 4/4 = 100%, 5x deterministic `Q17`, 47.6% opening WR) | **PASS** |
| Kit, Archive & 18 Locales | `tools/verify.mjs` (11/11 PASS, `offline.html` 2.96 MB isolated, `history/v001.html` archived with fixed prefix) | **PASS** |
| Static & Contrast | 0 dup IDs (177 IDs), 0 CDN refs, OG tags OK, `ink/bg=12.68:1`, `muted/surface2=5.48:1`, `accentInk/accent=7.32:1` | **PASS** |
| Headless Edge CDP E2E | Desktop `1280×800`, Mobile `390×844`, R053 share+toast, QR `188×188`, `localStorage` persist + corrupt JSON safe, error escape bar, `file://offline.html` | **PASS** (0 console/pageerror, 0 HTTP≥400, 0px overflow) |
