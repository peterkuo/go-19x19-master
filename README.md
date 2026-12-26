# 19×19 Go Master

Play online: https://peterkuo.github.io/go-19x19-master/

More tools: https://peterkuo.github.io/webApps/

A pure-static, WebGPU-accelerated 19×19 Go (Weiqi / Baduk) Grandmaster web app powered by official **KataGo v8** neural network weights.

## Features

- **KataGo v8 Neural Network (WebGPU + IndexedDB)**: Runs official KataGo **`g170-b20c256x2`** (44.80 MB FP16, sharded into 4 × ~11.2 MB chunks with SHA-256 verification and permanent IndexedDB offline cache) directly on your GPU via native WGSL compute shaders (`shader-f16` when supported, batched MCTS up to 32–40 evaluations depending on depth budget)—zero backend, zero external CDN.
- **Automatic Hardware Fallback**: Automatically switches to lightweight KataGo **`kata1-b6c96`** (1.96 MB FP16, 1–3 MCTS evaluations) on devices without WebGPU, on mobile screens to prevent OOM, or in standalone offline mode.
- **Calibrated L1–L5 + Grandmaster L6**: Levels 1–5 inherit the calibrated lightweight 19×19 engine (with beginner-friendly Lv.2 default on first launch); Level 6 and Evaluate run KataGo PUCT MCTS. Actual playing strength varies with GPU vs. CPU hardware, chosen evaluation depth (`fast` / `deep` / `ultra`, 200–950 ms budget), and board complexity—no uncalibrated ELO or dan rank claims are made.
- **Full 19×19 Go Rules & Tools**: Chinese & Japanese scoring, 2–9 stone handicap, live territory estimator, mobile 5×5 magnifier loupe + two-step confirm, 12-item Study & Tsumego library (including complete 325-move Ear-Reddening Game & 180-move AlphaGo vs. Lee Sedol Game 4) with anti-spoiler Guess Mode and 2-stage hints, Endgame setup, SGF I/O, and Online P2P rooms with up to 8 spectators.
- **Portable Offline HTML**: `offline.html` (~2.9 MB) embeds `b6c96` for instant offline play and supports loading local `.fp16.bin` weights from disk.

## Local Development

```powershell
node tools/sync-ui.mjs
node tools/offline.mjs
node --test tools/verify.mjs
node tools/calibrate-master.mjs 4
node tools/preview.mjs 4196
```

I write under the pen name TaiOne, which sounds like Taiwan. I hope these little tools bring Taiwan a little closer to your heart.

[MIT License](LICENSE) · [KataGo Weights Notice](vendor/katago/NOTICE.txt)
