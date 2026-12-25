# 19×19 Go Master

Play online: https://peterkuo.github.io/go-19x19-master/

More tools: https://peterkuo.github.io/webApps/

A pure-static, WebGPU-accelerated 19×19 Go (Weiqi / Baduk) Grandmaster web app powered by official **KataGo v8** neural network weights.

## Features

- **Superhuman KataGo Neural Network (WebGPU)**: Runs official KataGo **`b20c256x2`** (44.80 MB FP16, sharded into 4 × ~11.2 MB chunks with SHA-256 verification and permanent IndexedDB offline cache) directly on your GPU via native WGSL compute shaders—zero backend, zero external CDN.
- **Automatic Hardware Fallback**: Automatically switches to lightweight KataGo **`b6c96`** (1.96 MB FP16) on devices without WebGPU or on mobile screens to prevent OOM.
- **Calibrated L1–L5 + Grandmaster L6**: Levels 1–5 inherit the calibrated lightweight 19×19 engine for instant beginner-to-expert play; Level 6 and Evaluate run full KataGo PUCT MCTS.
- **Full 19×19 Go Rules & Tools**: Chinese & Japanese scoring, 2–9 stone handicap, live territory estimator, mobile 5×5 magnifier loupe + two-step confirm, 12-item Study & Tsumego library, Endgame setup, SGF I/O, and Online P2P rooms with up to 8 spectators.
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
