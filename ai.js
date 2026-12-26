'use strict';

// go-19x19-master Grandmaster AI Engine:
// - L1..L5: Inherits calibrated lightweight 19x19 engine (GoLiteAI from lite-ai.js) for instant response.
// - L6 ("Grandmaster") & "Evaluate": Official KataGo v8 neural network PUCT MCTS with:
//   1. Zero-fetch Blob Web Worker offloading (0 ms main-thread freeze, works in offline.html too)
//   2. Native WebGPU WGSL shader-f16 + 4x-unrolled conv3x3 (auto f32 fallback)
//   3. Virtual Loss Batched MCTS (up to batch=8 simultaneous leaf evaluations per GPU pass)
const GoAI = (() => {
  const E = typeof GoEngine !== 'undefined' ? GoEngine : require('./engine.js');
  const Lite = typeof GoLiteAI !== 'undefined' ? GoLiteAI : require('./lite-ai.js');
  const Net = typeof KataGoNet !== 'undefined' ? KataGoNet : require('./vendor/katago/katago-net.js');

  const CELLS = E.CELLS;
  const SIZE = E.SIZE;
  const PASS = E.PASS;

  const IDB_NAME = 'go-19x19-master-weights';
  const IDB_STORE = 'models';

  let loadPromise = null;
  let activeModelId = null; // 'b20c256' | 'b6c96'
  let activeBackend = 'cpu'; // 'webgpu' | 'cpu'
  let activeF16 = false;
  let activeWorker = false;
  let activeMaxBatch = 1;
  let progressCb = null;
  let cachedOwnership = null; // { key, ownership, scoreLead, turn, modelId }

  // --- Shared Virtual Loss Batched Neural MCTS (runs in Worker OR main thread) ---
  function runNeuralMCTSImpl(Eng, KNet, state, numEvals, maxTimeMs, batchLimit, opts) {
    const N_CELLS = Eng.CELLS;
    const N_SIZE = Eng.SIZE;
    const N_PASS = Eng.PASS;
    const t0 = Date.now();
    const shouldCancel = opts && typeof opts.shouldCancel === 'function' ? opts.shouldCancel : null;
    const onProgress = opts && typeof opts.onProgress === 'function' ? opts.onProgress : null;
    const yieldBetween = Boolean(opts && opts.yieldBetween);
    const maxB = Math.max(1, Math.min(KNet.MAX_BATCH || 8, batchLimit || 1));

    return (async () => {
      const rootOut = await KNet.evaluateAsync(Eng, state);
      if (shouldCancel && shouldCancel()) return { rootOut, candidates: [] };

      const root = {
        move: N_PASS, parent: null, visits: 1,
        valueSum: rootOut.winRate, scoreSum: rootOut.scoreLead,
        prior: 1, children: []
      };

      const legal = [];
      for (let i = 0; i < N_CELLS; i++) {
        if (rootOut.policyProbs[i] > 0.002 && Eng.getIllegalReason(state, i) === null) {
          legal.push({ idx: i, p: rootOut.policyProbs[i] });
        }
      }
      if (rootOut.policyProbs[N_CELLS] > 0.002 || legal.length === 0) {
        legal.push({ idx: N_PASS, p: Math.max(0.001, rootOut.policyProbs[N_CELLS]) });
      }
      legal.sort((a, b) => b.p - a.p || a.idx - b.idx);
      const rootTop = legal.slice(0, 14);
      let pSum = 0;
      for (const m of rootTop) pSum += m.p;
      for (const m of rootTop) {
        root.children.push({
          move: m.idx, parent: root, visits: 0, valueSum: 0, scoreSum: 0,
          prior: m.p / (pSum || 1), children: null
        });
      }

      const buildCandidates = () => {
        let bestVisitedWr = -1;
        for (let i = 0; i < root.children.length; i++) {
          const ch = root.children[i];
          if (ch.visits > 0) {
            const wr = ch.valueSum / ch.visits;
            if (wr > bestVisitedWr) bestVisitedWr = wr;
          }
        }
        const unvisitedCap = bestVisitedWr >= 0
          ? Math.max(0.01, Math.min(rootOut.winRate, bestVisitedWr) - 0.012)
          : rootOut.winRate;

        return root.children
          .map(c => {
            const visited = c.visits > 0;
            const wr = visited
              ? (c.valueSum / c.visits)
              : Math.max(0.01, unvisitedCap - (1 - Math.min(1, c.prior * 3)) * 0.015);
            const sd = visited
              ? Math.round((c.scoreSum / c.visits) * 10) / 10
              : Math.round((rootOut.scoreLead - (bestVisitedWr >= 0 ? 0.3 : 0)) * 10) / 10;
            return {
              idx: c.move,
              r: c.move === N_PASS ? -1 : Math.floor(c.move / N_SIZE),
              c: c.move === N_PASS ? -1 : c.move % N_SIZE,
              pass: c.move === N_PASS,
              visits: c.visits,
              prior: c.prior,
              winRate: wr,
              scoreDiff: sd
            };
          })
          .sort((a, b) => b.winRate - a.winRate || b.visits - a.visits || b.prior - a.prior || a.idx - b.idx);
      };

      if (onProgress && numEvals > 1) {
        onProgress(buildCandidates());
      }

      const C_PUCT = 1.25;
      let totalEvals = 1;

      while (totalEvals < numEvals) {
        if (shouldCancel && shouldCancel()) break;
        if (maxTimeMs && Date.now() - t0 >= maxTimeMs) break;
        if (yieldBetween) {
          await new Promise(r => setTimeout(r, 0));
          if (shouldCancel && shouldCancel()) break;
        }

        const wantB = Math.min(maxB, numEvals - totalEvals);
        const pendingNodes = new Set();
        const batchItems = [];

        for (let k = 0; k < wantB; k++) {
          const simState = Eng.cloneState(state);
          let node = root;
          const path = [root];

          while (node.children && node.children.length > 0 && simState.status === 'playing') {
            const sqrtN = Math.sqrt(Math.max(1, node.visits));
            const fpu = node.visits > 0 ? Math.max(0.05, (node.valueSum / node.visits) - 0.18) : 0.4;
            let best = null, bestScore = -1e9;
            for (let i = 0; i < node.children.length; i++) {
              const ch = node.children[i];
              const q = ch.visits > 0 ? (ch.valueSum / ch.visits) : fpu;
              const u = C_PUCT * ch.prior * sqrtN / (1 + ch.visits);
              if (q + u > bestScore) { bestScore = q + u; best = ch; }
            }
            if (!best) break;
            const res = Eng.applyMoveIdx(simState, best.move);
            if (!res.ok) { node.children = node.children.filter(c => c !== best); continue; }
            node = best;
            path.push(node);
          }

          if (simState.status !== 'playing') {
            const sc = Eng.computeAreaScore(simState.board, null, simState.komi, simState.ruleset, simState.captures);
            const myDiff = simState.turn === Eng.BLACK ? sc.diff : -sc.diff;
            const leafWin = myDiff > 0 ? 1 : (myDiff < 0 ? 0 : 0.5);
            let w = 1 - leafWin, s = -myDiff;
            for (let p = path.length - 1; p >= 0; p--) {
              path[p].visits++; path[p].valueSum += w; path[p].scoreSum += s;
              w = 1 - w; s = -s;
            }
            totalEvals++;
            continue;
          }

          if (pendingNodes.has(node)) break;
          pendingNodes.add(node);
          // Virtual loss: increment visit counts so subsequent batch selections explore distinct branches
          for (let p = 0; p < path.length; p++) path[p].visits += 1;
          batchItems.push({ node, simState, path });
        }

        if (batchItems.length === 0) break;

        let outs;
        try {
          outs = await KNet.evaluateBatchAsync(Eng, batchItems.map(it => it.simState));
        } catch (err) {
          for (let k = 0; k < batchItems.length; k++) {
            const path = batchItems[k].path;
            for (let p = 0; p < path.length; p++) path[p].visits -= 1;
          }
          throw err;
        }

        for (let k = 0; k < batchItems.length; k++) {
          const { node, simState, path } = batchItems[k];
          const out = outs[k];
          // Revert virtual loss before true backpropagation
          for (let p = 0; p < path.length; p++) path[p].visits -= 1;

          if (!node.children) {
            const kids = [];
            for (let i = 0; i < N_CELLS; i++) {
              if (out.policyProbs[i] > 0.01 && Eng.getIllegalReason(simState, i) === null) {
                kids.push({ idx: i, p: out.policyProbs[i] });
              }
            }
            if (out.policyProbs[N_CELLS] > 0.01 || kids.length === 0) {
              kids.push({ idx: N_PASS, p: Math.max(0.001, out.policyProbs[N_CELLS]) });
            }
            kids.sort((a, b) => b.p - a.p || a.idx - b.idx);
            const topK = kids.slice(0, 6);
            let ks = 0;
            for (const m of topK) ks += m.p;
            node.children = topK.map(m => ({
              move: m.idx, parent: node, visits: 0, valueSum: 0, scoreSum: 0,
              prior: m.p / (ks || 1), children: null
            }));
          }

          let w = 1 - out.winRate, s = -out.scoreLead;
          for (let p = path.length - 1; p >= 0; p--) {
            path[p].visits++; path[p].valueSum += w; path[p].scoreSum += s;
            w = 1 - w; s = -s;
          }
          totalEvals++;
        }

        if (onProgress && !(shouldCancel && shouldCancel())) {
          onProgress(buildCandidates());
        }
      }

      return { rootOut, candidates: buildCandidates() };
    })();
  }

  // --- Zero-Fetch Inline Blob Web Worker Harness ---
  function kataGoWorkerMain() {
    const cancelled = new Set();
    self.onmessage = async ev => {
      const msg = ev.data || {};
      const id = msg.id;
      if (msg.type === 'ping') {
        self.postMessage({ type: 'pong', id });
        return;
      }
      if (msg.type === 'cancel') {
        cancelled.add(id);
        return;
      }
      try {
        if (msg.type === 'load') {
          KataGoNet.loadFromArrayBuffer(msg.buffer, msg.arch);
          const gpuOk = await KataGoNet.initWebGPU();
          if (msg.requireWebGPU && !gpuOk) {
            throw new Error('WebGPU required for ' + (msg.arch && msg.arch.id));
          }
          const caps = KataGoNet.getCapabilities();
          self.postMessage({
            type: 'done', id,
            result: {
              gpuOk,
              hasF16: caps.hasF16,
              maxBatch: caps.maxBatch,
              modelId: msg.arch ? msg.arch.id : 'b6c96'
            }
          });
        } else if (msg.type === 'mcts') {
          const out = await runNeuralMCTSImpl(
            GoEngine, KataGoNet, msg.state, msg.numEvals, msg.maxTimeMs, msg.batchLimit,
            {
              shouldCancel: () => cancelled.has(id),
              onProgress: cands => {
                if (!cancelled.has(id)) {
                  self.postMessage({ type: 'progress', id, candidates: cands });
                }
              }
            }
          );
          cancelled.delete(id);
          self.postMessage({
            type: 'done', id,
            result: {
              rootOut: {
                winRate: out.rootOut.winRate,
                scoreLead: out.rootOut.scoreLead,
                ownership: out.rootOut.ownership
              },
              candidates: out.candidates
            }
          });
        } else if (msg.type === 'evalSingle') {
          const out = await KataGoNet.evaluateAsync(GoEngine, msg.state);
          self.postMessage({
            type: 'done', id,
            result: {
              winRate: out.winRate,
              scoreLead: out.scoreLead,
              ownership: out.ownership
            }
          });
        } else if (msg.type === 'evalBatch') {
          const outs = await KataGoNet.evaluateBatchAsync(GoEngine, msg.states);
          self.postMessage({
            type: 'done', id,
            result: outs.map(o => ({
              winRate: o.winRate,
              scoreLead: o.scoreLead,
              ownership: o.ownership,
              topMove: (() => {
                let bi = 0, bp = -1;
                for (let i = 0; i <= 361; i++) if (o.policyProbs[i] > bp) { bp = o.policyProbs[i]; bi = i; }
                return bi;
              })()
            }))
          });
        }
      } catch (err) {
        cancelled.delete(id);
        self.postMessage({ type: 'error', id, message: err && err.message ? err.message : String(err) });
      }
    };
  }

  let workerInst = null;
  let workerReady = false;
  let workerDisabled = false;
  let workerInitPromise = null;
  let workerReqSeq = 1;
  const workerPending = new Map();

  function serializeStateForWorker(state) {
    return E.cloneState(state);
  }

  function ensureWorker() {
    if (workerDisabled) return Promise.resolve(false);
    if (workerReady && workerInst) return Promise.resolve(true);
    if (workerInitPromise) return workerInitPromise;
    if (typeof Worker === 'undefined' || typeof Blob === 'undefined' || typeof URL === 'undefined' ||
        typeof createGoEngine !== 'function' || typeof createKataGoNet !== 'function') {
      workerDisabled = true;
      return Promise.resolve(false);
    }

    workerInitPromise = new Promise(resolve => {
      let settled = false;
      const fail = () => {
        if (settled) return;
        settled = true;
        workerDisabled = true;
        workerReady = false;
        if (workerInst) { try { workerInst.terminate(); } catch {} workerInst = null; }
        resolve(false);
      };
      try {
        const blobCode =
          "'use strict';\n" +
          'const GoEngine = (' + createGoEngine.toString() + ')();\n' +
          'const KataGoNet = (' + createKataGoNet.toString() + ')();\n' +
          runNeuralMCTSImpl.toString() + '\n' +
          '(' + kataGoWorkerMain.toString() + ')();\n';
        const blob = new Blob([blobCode], { type: 'application/javascript' });
        const blobUrl = URL.createObjectURL(blob);
        const w = new Worker(blobUrl);
        setTimeout(() => { try { URL.revokeObjectURL(blobUrl); } catch {} }, 5000);
        const timer = setTimeout(fail, 2500);
        w.onerror = () => { clearTimeout(timer); fail(); };
        w.onmessage = ev => {
          const msg = ev.data || {};
          if (msg.type === 'pong' && !settled) {
            clearTimeout(timer);
            settled = true;
            workerInst = w;
            workerReady = true;
            w.onerror = err => {
              console.warn('KataGo worker runtime error:', err && err.message);
            };
            resolve(true);
            return;
          }
          const entry = workerPending.get(msg.id);
          if (!entry) return;
          if (msg.type === 'progress') {
            if (entry.onProgress) entry.onProgress(msg.candidates);
          } else if (msg.type === 'done') {
            workerPending.delete(msg.id);
            entry.resolve(msg.result);
          } else if (msg.type === 'error') {
            workerPending.delete(msg.id);
            entry.reject(new Error(msg.message || 'Worker error'));
          }
        };
        w.postMessage({ type: 'ping', id: 0 });
      } catch {
        fail();
      }
    });
    return workerInitPromise;
  }

  function workerCall(payload, opts) {
    const id = workerReqSeq++;
    const o = opts || {};
    return new Promise((resolve, reject) => {
      workerPending.set(id, { resolve, reject, onProgress: o.onProgress || null });
      let cancelPoll = null;
      if (typeof o.shouldCancel === 'function') {
        cancelPoll = setInterval(() => {
          if (o.shouldCancel()) {
            clearInterval(cancelPoll);
            try { workerInst.postMessage({ type: 'cancel', id }); } catch {}
          }
        }, 40);
      }
      const cleanup = fn => val => {
        if (cancelPoll) clearInterval(cancelPoll);
        fn(val);
      };
      workerPending.set(id, {
        resolve: cleanup(resolve),
        reject: cleanup(reject),
        onProgress: o.onProgress || null
      });
      try {
        if (o.transfer && o.transfer.length) {
          workerInst.postMessage({ ...payload, id }, o.transfer);
        } else {
          workerInst.postMessage({ ...payload, id });
        }
      } catch (err) {
        if (cancelPoll) clearInterval(cancelPoll);
        workerPending.delete(id);
        reject(err);
      }
    });
  }

  async function loadWeightsIntoBackend(arrayBuffer, arch, requireWebGPU, transferable) {
    const useWorker = await ensureWorker();
    if (useWorker) {
      const buf = transferable ? arrayBuffer : arrayBuffer.slice(0);
      const res = await workerCall(
        { type: 'load', buffer: buf, arch, requireWebGPU },
        { transfer: [buf] }
      );
      activeModelId = arch.id;
      activeBackend = res.gpuOk ? 'webgpu' : 'cpu';
      activeF16 = Boolean(res.hasF16);
      activeWorker = true;
      activeMaxBatch = res.gpuOk ? (res.maxBatch || 8) : 1;
      return { modelId: activeModelId, backend: activeBackend, hasF16: activeF16, worker: true };
    }
    Net.loadFromArrayBuffer(arrayBuffer, arch);
    const gpuOk = await Net.initWebGPU();
    if (requireWebGPU && !gpuOk) {
      throw new Error('WebGPU required for ' + arch.id);
    }
    const caps = Net.getCapabilities();
    activeModelId = arch.id;
    activeBackend = gpuOk ? 'webgpu' : 'cpu';
    activeF16 = Boolean(caps.hasF16);
    activeWorker = false;
    activeMaxBatch = gpuOk ? (caps.maxBatch || 8) : 1;
    return { modelId: activeModelId, backend: activeBackend, hasF16: activeF16, worker: false };
  }

  function isBackendLoaded() {
    return activeWorker ? Boolean(activeModelId) : Net.isLoaded();
  }

  function stateOwnershipKey(state) {
    let h = (state.turn * 31 + Math.round((state.komi || 0) * 10) * 131 + (state.ruleset === 'japanese' ? 7 : 3)) >>> 0;
    const b = state.board;
    for (let i = 0; i < CELLS; i++) {
      h = (Math.imul(h, 33) ^ (b[i] + i)) >>> 0;
    }
    return `${h}:${state.history ? state.history.length : 0}:${state.turn}:${state.komi}:${state.ruleset}`;
  }

  function cacheOwnership(state, out) {
    if (!out || !out.ownership) return;
    cachedOwnership = {
      key: stateOwnershipKey(state),
      ownership: Float32Array.from(out.ownership),
      scoreLead: out.scoreLead,
      turn: state.turn,
      modelId: activeModelId || 'katago'
    };
  }

  function ownershipToTerritory(state, out) {
    const map = new Float32Array(CELLS);
    const sign = state.turn === E.BLACK ? 1 : -1;
    let bArea = 0;
    let wArea = state.komi || 0;
    for (let i = 0; i < CELLS; i++) {
      const val = Math.max(-1, Math.min(1, out.ownership[i] * sign));
      map[i] = val;
      bArea += (1 + val) * 0.5;
      wArea += (1 - val) * 0.5;
    }
    const diff = typeof out.scoreLead === 'number'
      ? Math.round((out.scoreLead * sign) * 10) / 10
      : Math.round((bArea - wArea) * 10) / 10;
    return {
      map,
      blackArea: Math.round(bArea * 10) / 10,
      whiteArea: Math.round(wArea * 10) / 10,
      diff,
      source: out.modelId || activeModelId || 'katago'
    };
  }

  function ownershipToDeadStones(state, out) {
    const dead = new Uint8Array(CELLS);
    const me = state.turn;
    const visited = new Uint8Array(CELLS);
    for (let i = 0; i < CELLS; i++) {
      const v = state.board[i];
      if (v === E.EMPTY || visited[i]) continue;
      const g = E.getGroup(state.board, i);
      let sum = 0;
      for (let k = 0; k < g.stones.length; k++) {
        visited[g.stones[k]] = 1;
        sum += out.ownership[g.stones[k]];
      }
      const avg = sum / g.stones.length;
      if ((v === me && avg < -0.3) || (v !== me && avg > 0.3)) {
        for (let k = 0; k < g.stones.length; k++) dead[g.stones[k]] = 1;
      }
    }
    return dead;
  }

  function setProgressListener(fn) { progressCb = fn; }
  function emitProgress(info) { if (typeof progressCb === 'function') progressCb(info); }

  function openWeightsDb() {
    return new Promise((resolve, reject) => {
      if (typeof indexedDB === 'undefined') return reject(new Error('No IndexedDB'));
      const req = indexedDB.open(IDB_NAME, 1);
      req.onupgradeneeded = () => {
        if (!req.result.objectStoreNames.contains(IDB_STORE)) {
          req.result.createObjectStore(IDB_STORE);
        }
      };
      req.onsuccess = () => resolve(req.result);
      req.onerror = () => reject(req.error);
    });
  }

  async function idbGet(key) {
    try {
      const db = await openWeightsDb();
      return await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readonly');
        const req = tx.objectStore(IDB_STORE).get(key);
        req.onsuccess = () => resolve(req.result || null);
        req.onerror = () => reject(req.error);
      });
    } catch { return null; }
  }

  async function idbSet(key, val) {
    try {
      const db = await openWeightsDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).put(val, key);
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch { return false; }
  }

  async function clearWeightCache() {
    try {
      const db = await openWeightsDb();
      await new Promise((resolve, reject) => {
        const tx = db.transaction(IDB_STORE, 'readwrite');
        tx.objectStore(IDB_STORE).clear();
        tx.oncomplete = () => resolve();
        tx.onerror = () => reject(tx.error);
      });
      return true;
    } catch { return false; }
  }

  async function getCacheInfo() {
    const full = await idbGet('b20c256');
    const light = await idbGet('b6c96');
    return {
      activeModelId,
      activeBackend,
      activeF16,
      activeWorker,
      activeMaxBatch,
      hasWebGPU: typeof navigator !== 'undefined' && Boolean(navigator.gpu),
      cachedFullBytes: full && full.buffer ? full.buffer.byteLength : 0,
      cachedLightBytes: light && light.buffer ? light.buffer.byteLength : 0
    };
  }

  async function detectPreferredTier() {
    if (typeof navigator === 'undefined' || !navigator.gpu) return 'b6c96';
    const isMobile = typeof window !== 'undefined' && window.innerWidth < 720;
    if (isMobile) return 'b6c96';
    try {
      const adapter = await navigator.gpu.requestAdapter();
      if (!adapter) return 'b6c96';
      return 'b20c256';
    } catch {
      return 'b6c96';
    }
  }

  async function loadLocalWeightFile(file) {
    const ab = await file.arrayBuffer();
    const isFull = ab.byteLength > 20 * 1024 * 1024;
    const arch = isFull ? {
      id: 'b20c256',
      trunkC: 256, regC: 192, gpoolC: 64, pC: 48, v1C: 48, v2C: 112,
      blocks: ['ordinary','ordinary','ordinary','ordinary','gpool','ordinary','ordinary','ordinary','ordinary','gpool','ordinary','ordinary','ordinary','ordinary','gpool','ordinary','ordinary','ordinary','ordinary','ordinary']
    } : Net.B6C96_ARCH;
    await idbSet(arch.id, { arch, buffer: ab, savedAt: Date.now() });
    await loadWeightsIntoBackend(ab, arch, isFull, true);
    emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
    return { modelId: activeModelId, backend: activeBackend };
  }

  async function ensureModelLoaded(requestedTier) {
    if (isBackendLoaded() && (!requestedTier || requestedTier === activeModelId)) return true;
    if (loadPromise && !requestedTier) return loadPromise;

    const task = (async () => {
      // 1. Embedded offline lightweight b6c96 weights (for single-file offline.html; zero fetch!)
      if (typeof window !== 'undefined' && typeof window.__KATAGO_B6C96_B64 === 'string') {
        const cachedFull = requestedTier !== 'b6c96' ? await idbGet('b20c256') : null;
        if (cachedFull && cachedFull.buffer && cachedFull.arch) {
          try {
            await loadWeightsIntoBackend(cachedFull.buffer, cachedFull.arch, true, true);
            emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
            return true;
          } catch {}
        }
        const bin = atob(window.__KATAGO_B6C96_B64);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        await loadWeightsIntoBackend(bytes.buffer, Net.B6C96_ARCH, false, true);
        emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
        return true;
      }

      // 2. Node.js headless environment
      if (typeof process !== 'undefined' && process.versions && process.versions.node && typeof window === 'undefined') {
        const fs = require('node:fs');
        const path = require('node:path');
        const p = path.resolve(__dirname, 'vendor/katago/kata1-b6c96.fp16.bin');
        const buf = fs.readFileSync(p);
        Net.loadFromArrayBuffer(buf.buffer.slice(buf.byteOffset, buf.byteOffset + buf.byteLength), Net.B6C96_ARCH);
        activeModelId = 'b6c96';
        activeBackend = 'cpu';
        activeF16 = false;
        activeWorker = false;
        activeMaxBatch = 1;
        return true;
      }

      // 3. Browser static sharded download + IndexedDB permanent cache
      const tier = requestedTier || await detectPreferredTier();
      if (tier === 'b20c256') {
        try {
          const cached = await idbGet('b20c256');
          if (cached && cached.buffer && cached.arch) {
            emitProgress({ phase: 'loading-cache', modelId: 'b20c256', pct: 95 });
            await loadWeightsIntoBackend(cached.buffer, cached.arch, true, true);
            emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
            return true;
          }
          const mRes = await fetch('./vendor/katago/b20c256/manifest.json');
          if (!mRes.ok) throw new Error('Manifest load failed: ' + mRes.status);
          const manifest = await mRes.json();
          const full = new Uint8Array(manifest.totalBytes);
          let received = 0;
          for (let i = 0; i < manifest.shards.length; i++) {
            const sh = manifest.shards[i];
            emitProgress({ phase: 'downloading', modelId: 'b20c256', loaded: received, total: manifest.totalBytes, pct: Math.round((received / manifest.totalBytes) * 100) });
            const r = await fetch('./vendor/katago/b20c256/' + sh.file);
            if (!r.ok) throw new Error('Shard fetch failed: ' + sh.file);
            const chunk = new Uint8Array(await r.arrayBuffer());
            full.set(chunk, received);
            received += chunk.byteLength;
            emitProgress({ phase: 'downloading', modelId: 'b20c256', loaded: received, total: manifest.totalBytes, pct: Math.round((received / manifest.totalBytes) * 100) });
          }
          const arch = { id: 'b20c256', ...manifest.arch };
          await idbSet('b20c256', { arch, buffer: full.buffer, sha256: manifest.sha256, savedAt: Date.now() });
          await loadWeightsIntoBackend(full.buffer, arch, true, true);
          emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
          return true;
        } catch (err) {
          console.warn('KataGo b20c256 unavailable, falling back to lightweight b6c96:', err);
        }
      }

      // Lightweight b6c96 fallback (1.96 MB)
      const cachedLight = await idbGet('b6c96');
      if (cachedLight && cachedLight.buffer) {
        await loadWeightsIntoBackend(cachedLight.buffer, Net.B6C96_ARCH, false, true);
        emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
        return true;
      }
      emitProgress({ phase: 'downloading', modelId: 'b6c96', loaded: 0, total: 2050000, pct: 10 });
      const res = await fetch('./vendor/katago/kata1-b6c96.fp16.bin');
      if (!res.ok) throw new Error('Failed to load KataGo weights: ' + res.status);
      const ab = await res.arrayBuffer();
      await idbSet('b6c96', { arch: Net.B6C96_ARCH, buffer: ab, savedAt: Date.now() });
      await loadWeightsIntoBackend(ab, Net.B6C96_ARCH, false, true);
      emitProgress({ phase: 'ready', modelId: activeModelId, backend: activeBackend, pct: 100 });
      return true;
    })();

    const wrapped = task.then(
      ok => {
        if (loadPromise === wrapped) loadPromise = null;
        return ok;
      },
      err => {
        if (loadPromise === wrapped) loadPromise = null;
        emitProgress({ phase: 'error', message: err && err.message ? err.message : 'Load failed' });
        throw err;
      }
    );
    loadPromise = wrapped;
    return wrapped;
  }

  async function runNeuralMCTSAsync(state, numEvals, maxTimeMs = 1200, opts = null) {
    const batchLimit = activeBackend === 'webgpu' ? activeMaxBatch : 1;
    if (activeWorker && workerInst) {
      const res = await workerCall(
        {
          type: 'mcts',
          state: serializeStateForWorker(state),
          numEvals,
          maxTimeMs,
          batchLimit
        },
        {
          shouldCancel: opts && opts.shouldCancel,
          onProgress: opts && opts.onProgress
        }
      );
      if (res && res.rootOut) cacheOwnership(state, res.rootOut);
      return res;
    }
    const res = await runNeuralMCTSImpl(E, Net, state, numEvals, maxTimeMs, batchLimit, {
      shouldCancel: opts && opts.shouldCancel,
      onProgress: opts && opts.onProgress,
      yieldBetween: true
    });
    if (res && res.rootOut) cacheOwnership(state, res.rootOut);
    return res;
  }

  async function evalSingleBoardAsync(state, opts) {
    if (activeWorker && workerInst) {
      return workerCall({ type: 'evalSingle', state: serializeStateForWorker(state) }, opts);
    }
    return Net.evaluateAsync(E, state);
  }

  async function evalBatchBoardsAsync(states) {
    if (activeWorker && workerInst) {
      return workerCall({ type: 'evalBatch', states: states.map(serializeStateForWorker) });
    }
    return Net.evaluateBatchAsync(E, states);
  }

  function chooseMove(state, level = 3, opts) {
    const lv = Math.max(1, Math.min(6, Math.round(level || 3)));
    if (lv < 6 || !Net.isLoaded()) return Lite.chooseMove(state, lv, opts);
    const out = Net.evaluate(E, state);
    let bestIdx = PASS, bestP = out.policyProbs[CELLS];
    for (let i = 0; i < CELLS; i++) {
      if (out.policyProbs[i] > bestP && E.getIllegalReason(state, i) === null) {
        bestP = out.policyProbs[i]; bestIdx = i;
      }
    }
    return {
      idx: bestIdx, r: bestIdx === PASS ? -1 : Math.floor(bestIdx / SIZE),
      c: bestIdx === PASS ? -1 : bestIdx % SIZE, pass: bestIdx === PASS,
      winRate: out.winRate, scoreDiff: out.scoreLead
    };
  }

  async function chooseMoveAsync(state, level = 3, opts) {
    const lv = Math.max(1, Math.min(6, Math.round(level || 3)));
    if (lv < 6) return Lite.chooseMove(state, lv, opts);
    try {
      await ensureModelLoaded();
      const o = opts || {};
      const evals = o.neuralEvals || (activeBackend === 'webgpu' ? 32 : 3);
      const maxTime = o.maxTimeMs || (activeBackend === 'webgpu' ? 1200 : 900);
      const { candidates } = await runNeuralMCTSAsync(state, evals, maxTime);
      if (!candidates.length) return { idx: PASS, r: -1, c: -1, pass: true, winRate: 0.5, scoreDiff: 0 };
      return candidates[0];
    } catch (err) {
      console.warn('KataGo move fallback to Lite L6:', err);
      return Lite.chooseMove(state, 6, opts);
    }
  }

  async function evaluateMovesAsync(state, topK = 5, opts) {
    try {
      await ensureModelLoaded();
      const o = opts || {};
      const oppLevel = o.opponentLevel || 6;
      const evals = activeBackend === 'webgpu'
        ? (o.timeMs >= 800 ? 40 : o.timeMs >= 400 ? 16 : 1)
        : (o.timeMs >= 800 ? 3 : o.timeMs >= 400 ? 2 : 1);
      const mapCands = list => list.slice(0, topK).map(c => ({
        idx: c.idx, r: c.r, c: c.c, pass: c.pass, visits: c.visits,
        rawWinRate: c.winRate,
        winRate: Lite.adjustWinRateForOpponent(c.winRate, oppLevel),
        scoreDiff: c.scoreDiff
      }));
      const { candidates } = await runNeuralMCTSAsync(state, evals, o.timeMs || 900, {
        shouldCancel: o.shouldCancel,
        onProgress: typeof o.onProgress === 'function' ? (cands => o.onProgress(mapCands(cands))) : null
      });
      return mapCands(candidates);
    } catch (err) {
      console.warn('KataGo eval fallback to Lite:', err);
      return Lite.evaluateMoves(state, topK, opts);
    }
  }

  function estimateTerritory(state) {
    const key = stateOwnershipKey(state);
    if (cachedOwnership && cachedOwnership.key === key) {
      return ownershipToTerritory(state, cachedOwnership);
    }
    if (!activeWorker && Net.isLoaded() && activeModelId === 'b6c96') {
      const out = Net.evaluate(E, state);
      cacheOwnership(state, out);
      return ownershipToTerritory(state, out);
    }
    return Lite.estimateTerritory(state);
  }

  async function estimateTerritoryAsync(state) {
    if (!isBackendLoaded()) return Lite.estimateTerritory(state);
    const key = stateOwnershipKey(state);
    if (cachedOwnership && cachedOwnership.key === key) {
      return ownershipToTerritory(state, cachedOwnership);
    }
    const out = await evalSingleBoardAsync(state);
    cacheOwnership(state, out);
    return ownershipToTerritory(state, out);
  }

  function estimateDeadStones(state) {
    const key = stateOwnershipKey(state);
    if (cachedOwnership && cachedOwnership.key === key) {
      return ownershipToDeadStones(state, cachedOwnership);
    }
    if (activeWorker || !Net.isLoaded()) return Lite.estimateDeadStones(state);
    const out = Net.evaluate(E, state);
    cacheOwnership(state, out);
    return ownershipToDeadStones(state, out);
  }

  async function estimateDeadStonesAsync(state) {
    if (!isBackendLoaded()) return Lite.estimateDeadStones(state);
    const key = stateOwnershipKey(state);
    if (cachedOwnership && cachedOwnership.key === key) {
      return ownershipToDeadStones(state, cachedOwnership);
    }
    const out = await evalSingleBoardAsync(state);
    cacheOwnership(state, out);
    return ownershipToDeadStones(state, out);
  }

  // Single-move KataGo lookahead for arbitrary cursor/hover intersection (brilliant-move check!)
  async function evaluateSingleMoveAsync(state, idx, opts) {
    if (state.status !== 'playing' || idx < 0 || idx >= CELLS) return null;
    if (E.getIllegalReason(state, idx) !== null) return null;
    const o = opts || {};
    const oppLevel = o.opponentLevel || 6;
    const sim = E.cloneState(state);
    const res = E.applyMoveIdx(sim, idx);
    if (!res.ok) return null;
    try {
      await ensureModelLoaded();
      if (o.shouldCancel && o.shouldCancel()) return null;
      const out = await evalSingleBoardAsync(sim, { shouldCancel: o.shouldCancel });
      if (o.shouldCancel && o.shouldCancel()) return null;
      // out is from the opponent's perspective (next player to move), so flip!
      const rawWinRate = 1 - out.winRate;
      const scoreDiff = Math.round((-out.scoreLead) * 10) / 10;
      return {
        idx,
        r: Math.floor(idx / SIZE),
        c: idx % SIZE,
        pass: false,
        rawWinRate,
        winRate: Lite.adjustWinRateForOpponent(rawWinRate, oppLevel),
        scoreDiff
      };
    } catch {
      return typeof Lite.evaluateSingleMove === 'function'
        ? Lite.evaluateSingleMove(state, idx, opts)
        : null;
    }
  }

  return {
    setProgressListener,
    ensureModelLoaded,
    loadLocalWeightFile,
    clearWeightCache,
    getCacheInfo,
    evalBatchBoardsAsync,
    chooseMove,
    chooseMoveAsync,
    evaluateMoves: Lite.evaluateMoves,
    evaluateMovesAsync,
    evaluateSingleMoveAsync,
    estimateTerritory,
    estimateTerritoryAsync,
    estimateDeadStones,
    estimateDeadStonesAsync,
    adjustWinRateForOpponent: Lite.adjustWinRateForOpponent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GoAI;
}
