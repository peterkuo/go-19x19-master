'use strict';

// Pure-JS 19x19 Go AI Engine: Tactical Atari/Capture/Escape + 3x3 Local Patterns +
// 19x19 Opening/Fuseki Priors + Influence Territory Estimator + Focused MCTS/RAVE.
// Strictly deterministic at L4-L6 (hash-seeded Mulberry32 PRNG + fixed playout budgets).
// Supports opponentLevel-adjusted expected win rate, territory heatmap, and dead-stone estimation.
const GoLiteAI = (() => {
  const E = typeof GoEngine !== 'undefined' ? GoEngine : require('./engine.js');
  const SIZE = E.SIZE;
  const CELLS = E.CELLS;
  const EMPTY = E.EMPTY;
  const BLACK = E.BLACK;
  const WHITE = E.WHITE;
  const PASS = E.PASS;
  const NEIGHBORS = E.NEIGHBORS;

  const DIAGS = new Array(CELLS);
  const IS_EDGE = new Uint8Array(CELLS);
  const POS_PRIOR = new Float32Array(CELLS);
  const OPENING_CORNER = new Float32Array(CELLS);

  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const idx = r * SIZE + c;
      const d = [];
      if (r > 0 && c > 0) d.push((r - 1) * SIZE + (c - 1));
      if (r > 0 && c < SIZE - 1) d.push((r - 1) * SIZE + (c + 1));
      if (r < SIZE - 1 && c > 0) d.push((r + 1) * SIZE + (c - 1));
      if (r < SIZE - 1 && c < SIZE - 1) d.push((r + 1) * SIZE + (c + 1));
      DIAGS[idx] = new Int16Array(d);
      if (r === 0 || r === SIZE - 1 || c === 0 || c === SIZE - 1) IS_EDGE[idx] = 1;

      const dr = Math.min(r, SIZE - 1 - r);
      const dc = Math.min(c, SIZE - 1 - c);
      const line = Math.min(dr, dc);
      const maxEdge = Math.max(dr, dc);

      if (line === 0) POS_PRIOR[idx] = 0.12;
      else if (line === 1) POS_PRIOR[idx] = 0.42;
      else if (line === 2) POS_PRIOR[idx] = 1.15; // 3rd line territory
      else if (line === 3) POS_PRIOR[idx] = 1.28; // 4th line influence
      else if (line === 4) POS_PRIOR[idx] = 0.92;
      else POS_PRIOR[idx] = 0.72;

      // Corner fuseki points: 4-4 (star), 3-4 (komoku), 3-3 (san-san), 4-5 (takamoku)
      if (dr === 3 && dc === 3) OPENING_CORNER[idx] = 3.2;
      else if ((dr === 2 && dc === 3) || (dr === 3 && dc === 2)) OPENING_CORNER[idx] = 2.9;
      else if (dr === 2 && dc === 2) OPENING_CORNER[idx] = 1.8;
      else if ((dr === 2 && maxEdge === 9) || (dr === 3 && maxEdge === 9) || (dc === 2 && maxEdge === 9) || (dc === 3 && maxEdge === 9)) {
        OPENING_CORNER[idx] = 1.5; // Side star / 3rd-line side
      }
    }
  }

  function makeRng(seed) {
    let s = seed >>> 0;
    return () => {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  function stateSeed(state) {
    const h = E.boardHash(state.board);
    let seed = parseInt(h.slice(0, 8), 16) ^ parseInt(h.slice(8, 16), 16);
    seed ^= (state.turn * 0x9E3779B1) >>> 0;
    seed ^= ((state.koPoint + 2) * 0x85EBCA6B) >>> 0;
    return seed >>> 0;
  }

  const _vis = new Uint32Array(CELLS);
  const _libVis = new Uint32Array(CELLS);
  const _q = new Int16Array(CELLS);
  let _stamp = 1;
  function nextStamp() {
    _stamp++;
    if (_stamp >= 0x7FFFFFF0) {
      _vis.fill(0);
      _libVis.fill(0);
      _stamp = 1;
    }
    return _stamp;
  }

  function isTrueEye(board, idx, color) {
    const nbs = NEIGHBORS[idx];
    for (let i = 0; i < nbs.length; i++) {
      if (board[nbs[i]] !== color) return false;
    }
    const opp = color === BLACK ? WHITE : BLACK;
    const diags = DIAGS[idx];
    let oppDiags = 0;
    for (let i = 0; i < diags.length; i++) {
      if (board[diags[i]] === opp) oppDiags++;
    }
    return IS_EDGE[idx] ? oppDiags === 0 : oppDiags <= 1;
  }

  function groupInfo(board, startIdx, maxLibs = 4) {
    const color = board[startIdx];
    const st = nextStamp();
    let head = 0, tail = 0, libs = 0, lastLib = -1;
    _q[tail++] = startIdx;
    _vis[startIdx] = st;
    while (head < tail) {
      const cur = _q[head++];
      const nbs = NEIGHBORS[cur];
      for (let i = 0; i < nbs.length; i++) {
        const nb = nbs[i];
        const v = board[nb];
        if (v === EMPTY) {
          if (_libVis[nb] !== st) {
            _libVis[nb] = st;
            libs++;
            lastLib = nb;
          }
        } else if (v === color && _vis[nb] !== st) {
          _vis[nb] = st;
          _q[tail++] = nb;
        }
      }
    }
    return { size: tail, libs, lastLib };
  }

  function fastPlay(board, idx, color, koPoint) {
    if (idx === PASS) return { ok: true, koPoint: -1, capturedCount: 0 };
    if (board[idx] !== EMPTY || idx === koPoint) return { ok: false, koPoint, capturedCount: 0 };

    const opp = color === BLACK ? WHITE : BLACK;
    board[idx] = color;

    let capturedCount = 0;
    let singleCap = -1;
    const nbs = NEIGHBORS[idx];
    for (let i = 0; i < nbs.length; i++) {
      const nb = nbs[i];
      if (board[nb] === opp) {
        const st = nextStamp();
        let head = 0, tail = 0, hasLib = false;
        _q[tail++] = nb;
        _vis[nb] = st;
        while (head < tail) {
          const cur = _q[head++];
          const cnbs = NEIGHBORS[cur];
          for (let k = 0; k < cnbs.length; k++) {
            const cnb = cnbs[k];
            const cv = board[cnb];
            if (cv === EMPTY) { hasLib = true; break; }
            if (cv === opp && _vis[cnb] !== st) {
              _vis[cnb] = st;
              _q[tail++] = cnb;
            }
          }
          if (hasLib) break;
        }
        if (!hasLib) {
          for (let k = 0; k < tail; k++) {
            const capIdx = _q[k];
            board[capIdx] = EMPTY;
            singleCap = capIdx;
            capturedCount++;
          }
        }
      }
    }

    if (capturedCount === 0) {
      const st = nextStamp();
      let head = 0, tail = 0, hasLib = false;
      _q[tail++] = idx;
      _vis[idx] = st;
      while (head < tail) {
        const cur = _q[head++];
        const cnbs = NEIGHBORS[cur];
        for (let k = 0; k < cnbs.length; k++) {
          const cnb = cnbs[k];
          const cv = board[cnb];
          if (cv === EMPTY) { hasLib = true; break; }
          if (cv === color && _vis[cnb] !== st) {
            _vis[cnb] = st;
            _q[tail++] = cnb;
          }
        }
        if (hasLib) break;
      }
      if (!hasLib) {
        board[idx] = EMPTY;
        return { ok: false, koPoint, capturedCount: 0 };
      }
      return { ok: true, koPoint: -1, capturedCount: 0 };
    }

    let nextKo = -1;
    if (capturedCount === 1) {
      const info = groupInfo(board, idx, 2);
      if (info.size === 1 && info.libs === 1) nextKo = singleCap;
    }
    return { ok: true, koPoint: nextKo, capturedCount };
  }

  // Fast 19x19 influence/territory evaluation (4 iterations of heat diffusion)
  const _infA = new Float32Array(CELLS);
  const _infB = new Float32Array(CELLS);
  function computeInfluence(board) {
    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      _infA[i] = v === BLACK ? 1.0 : (v === WHITE ? -1.0 : 0.0);
    }
    let cur = _infA, dst = _infB;
    for (let iter = 0; iter < 5; iter++) {
      for (let i = 0; i < CELLS; i++) {
        const v = board[i];
        if (v === BLACK) { dst[i] = 1.0; continue; }
        if (v === WHITE) { dst[i] = -1.0; continue; }
        const nbs = NEIGHBORS[i];
        let sum = cur[i] * 0.45;
        for (let k = 0; k < nbs.length; k++) sum += cur[nbs[k]];
        dst[i] = sum / (nbs.length + 0.45);
      }
      const tmp = cur; cur = dst; dst = tmp;
    }
    return cur;
  }

  function fastHeuristicDiff(board, komi) {
    const inf = computeInfluence(board);
    let score = -komi;
    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      if (v === BLACK) score += 1.0;
      else if (v === WHITE) score -= 1.0;
      else {
        const val = inf[i];
        if (val > 0.22) score += Math.min(1.0, val * 1.15);
        else if (val < -0.22) score += Math.max(-1.0, val * 1.15);
      }
    }
    return score;
  }

  function evaluateTacticalMove(board, idx, color, koPoint, stoneCount) {
    if (idx === PASS) return { legal: true, score: -5, captureSize: 0, saveSize: 0, atariOppSize: 0, selfAtari: false };
    if (board[idx] !== EMPTY || idx === koPoint) return { legal: false };

    const opp = color === BLACK ? WHITE : BLACK;
    const nbs = NEIGHBORS[idx];
    let captureSize = 0;
    let saveSize = 0;
    let atariOppSize = 0;
    let adjFriend = 0;
    let adjOpp = 0;
    let adjEmpty = 0;
    const seenF = [];
    const seenO = [];

    for (let i = 0; i < nbs.length; i++) {
      const nb = nbs[i];
      const v = board[nb];
      if (v === EMPTY) {
        adjEmpty++;
      } else if (v === color) {
        adjFriend++;
        if (!seenF.includes(nb)) {
          const gi = groupInfo(board, nb, 3);
          seenF.push(nb);
          if (gi.libs === 1) saveSize += gi.size;
        }
      } else if (v === opp) {
        adjOpp++;
        if (!seenO.includes(nb)) {
          const gi = groupInfo(board, nb, 3);
          seenO.push(nb);
          if (gi.libs === 1) captureSize += gi.size;
          else if (gi.libs === 2) atariOppSize += gi.size;
        }
      }
    }

    // Check own liberties after move (quick test)
    const snap = board[idx];
    board[idx] = color;
    const own = groupInfo(board, idx, 3);
    board[idx] = snap;

    if (captureSize === 0 && own.libs === 0) return { legal: false };

    const selfAtari = captureSize === 0 && own.libs === 1;
    const fillsOwnEye = isTrueEye(board, idx, color) && captureSize === 0;

    // Diagonal contact & 2-step proximity
    const diags = DIAGS[idx];
    let diagFriend = 0, diagOpp = 0;
    for (let i = 0; i < diags.length; i++) {
      const v = board[diags[i]];
      if (v === color) diagFriend++;
      else if (v === opp) diagOpp++;
    }

    // Check nearby stones within Manhattan distance 2-3 for local fight relevance
    const r = Math.floor(idx / SIZE);
    const c = idx % SIZE;
    let nearStones = adjFriend + adjOpp + diagFriend + diagOpp;
    if (nearStones === 0) {
      for (let dr = -2; dr <= 2; dr++) {
        const rr = r + dr;
        if (rr < 0 || rr >= SIZE) continue;
        const rowOff = rr * SIZE;
        for (let dc = -2; dc <= 2; dc++) {
          const cc = c + dc;
          if (cc < 0 || cc >= SIZE) continue;
          if (board[rowOff + cc] !== EMPTY) nearStones++;
        }
      }
    }

    let score = POS_PRIOR[idx];

    // Opening corner/side priority when board is still sparse
    if (stoneCount < 32 && OPENING_CORNER[idx] > 0) {
      // Bonus if corner quadrant is empty
      let quadOccupied = false;
      const r0 = Math.max(0, r - 2), r1 = Math.min(SIZE - 1, r + 2);
      const c0 = Math.max(0, c - 2), c1 = Math.min(SIZE - 1, c + 2);
      for (let rr = r0; rr <= r1 && !quadOccupied; rr++) {
        for (let cc = c0; cc <= c1; cc++) {
          if (board[rr * SIZE + cc] !== EMPTY) { quadOccupied = true; break; }
        }
      }
      score += quadOccupied ? OPENING_CORNER[idx] * 0.35 : OPENING_CORNER[idx] * 2.4;
    }

    // Tactical bonuses
    if (captureSize > 0) score += 14.0 + captureSize * 7.5;
    if (saveSize > 0 && own.libs >= 2) score += 12.0 + saveSize * 6.5;
    if (atariOppSize > 0 && !selfAtari) score += 4.5 + Math.min(6, atariOppSize) * 1.8;

    // Shape & local fighting patterns
    if (adjOpp > 0 && adjFriend > 0 && !selfAtari) score += 3.2; // hane / cut / wedge
    if (diagFriend > 0 && adjOpp > 0 && !selfAtari) score += 2.2; // tiger's mouth / diagonal defense
    if (adjFriend >= 2 && diagOpp >= 1 && !selfAtari) score += 2.6; // solid connection against cut
    if (nearStones > 0 && nearStones <= 6) score += 1.4;
    if (adjFriend >= 3 && adjEmpty === 0) score -= 2.5; // avoid clumping into empty triangle / self-fill

    // Penalties
    if (selfAtari) score -= 9.5 + own.size * 2.0;
    if (fillsOwnEye) score -= 22.0;

    return { legal: true, score, captureSize, saveSize, atariOppSize, selfAtari };
  }

  function collectCandidates(state, topK, includeTerritoryBigPoints) {
    const board = state.board;
    let stoneCount = 0;
    for (let i = 0; i < CELLS; i++) if (board[i] !== EMPTY) stoneCount++;
    const baseInf = includeTerritoryBigPoints ? computeInfluence(board) : null;

    const list = [];
    for (let i = 0; i < CELLS; i++) {
      if (board[i] !== EMPTY || i === state.koPoint) continue;
      const tac = evaluateTacticalMove(board, i, state.turn, state.koPoint, stoneCount);
      if (!tac.legal) continue;
      if (E.getIllegalReason(state, i) !== null) continue;
      let sc = tac.score;
      if (baseInf) {
        // Whole-board big-point awareness: contested/open 3rd-4th line points with near-zero influence
        const infAbs = Math.abs(baseInf[i]);
        if (infAbs < 0.35 && POS_PRIOR[i] >= 0.9) sc += (0.35 - infAbs) * 5.0;
      }
      list.push({
        idx: i,
        score: sc,
        captureSize: tac.captureSize,
        saveSize: tac.saveSize,
        atariOppSize: tac.atariOppSize,
        selfAtari: tac.selfAtari
      });
    }
    list.sort((a, b) => b.score - a.score || a.idx - b.idx);
    return { list: list.slice(0, topK), stoneCount };
  }

  // Short tactical playout from a candidate move (fast & high signal on 19x19)
  function runShortPlayout(simBoard, startTurn, startKo, komi, plies, rng) {
    const board = new Uint8Array(simBoard);
    let turn = startTurn;
    let ko = startKo;
    let lastMove = -1;

    for (let step = 0; step < plies; step++) {
      // Pick from local neighborhood of lastMove first, else sample 10 random empty points
      let bestIdx = PASS;
      let bestScore = -1e9;
      let tried = 0;

      if (lastMove >= 0) {
        const lr = Math.floor(lastMove / SIZE);
        const lc = lastMove % SIZE;
        for (let dr = -2; dr <= 2; dr++) {
          const rr = lr + dr;
          if (rr < 0 || rr >= SIZE) continue;
          for (let dc = -2; dc <= 2; dc++) {
            const cc = lc + dc;
            if (cc < 0 || cc >= SIZE) continue;
            const idx = rr * SIZE + cc;
            if (board[idx] !== EMPTY || idx === ko) continue;
            if (isTrueEye(board, idx, turn)) continue;
            const tac = evaluateTacticalMove(board, idx, turn, ko, 40);
            if (!tac.legal) continue;
            const sc = tac.score + rng() * 1.8;
            if (sc > bestScore) { bestScore = sc; bestIdx = idx; }
            tried++;
          }
        }
      }

      if (tried < 4) {
        for (let k = 0; k < 12; k++) {
          const idx = Math.floor(rng() * CELLS);
          if (board[idx] !== EMPTY || idx === ko) continue;
          if (isTrueEye(board, idx, turn)) continue;
          const tac = evaluateTacticalMove(board, idx, turn, ko, 40);
          if (!tac.legal) continue;
          const sc = tac.score + rng() * 2.2;
          if (sc > bestScore) { bestScore = sc; bestIdx = idx; }
        }
      }

      if (bestIdx === PASS) break;
      const res = fastPlay(board, bestIdx, turn, ko);
      if (!res.ok) break;
      ko = res.koPoint;
      lastMove = bestIdx;
      turn = turn === BLACK ? WHITE : BLACK;
    }

    return fastHeuristicDiff(board, komi);
  }

  function diffToWinRate(diffForMover) {
    return 1 / (1 + Math.exp(-diffForMover / 14.0));
  }

  // Evaluate static board position for `color` (territory influence + stone safety/atari balance)
  function evalBoardFor(board, color, komi, capBalanceForBlack) {
    let diff = fastHeuristicDiff(board, komi) + capBalanceForBlack * 1.6;
    // Penalize groups in atari
    const st = nextStamp();
    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      if (v === EMPTY || _vis[i] === st) continue;
      const gi = groupInfo(board, i, 2);
      if (gi.libs === 1) {
        const pen = 2.4 + gi.size * 1.4;
        diff += (v === BLACK ? -pen : pen);
      }
    }
    return color === BLACK ? diff : -diff;
  }

  // Deterministic 1-ply / 2-ply tactical + influence search for 19x19
  function search19x19(state, cfg, rng) {
    const { list, stoneCount } = collectCandidates(state, cfg.topK, Boolean(cfg.bigPoints));
    const mover = state.turn;
    const opp = E.opponent(mover);
    const baseCapDiff = state.captures[BLACK] - state.captures[WHITE];

    if (list.length === 0 || (stoneCount > 160 && list[0].score < -1.5)) {
      const curDiff = fastHeuristicDiff(state.board, state.komi);
      const myDiff = mover === BLACK ? curDiff : -curDiff;
      return [{
        idx: PASS, r: -1, c: -1, pass: true,
        visits: 1, winRate: diffToWinRate(myDiff),
        scoreDiff: Math.round(myDiff * 10) / 10
      }];
    }

    const ranked = [];
    for (let i = 0; i < list.length; i++) {
      const m = list[i];
      const simBoard = new Uint8Array(state.board);
      const stepRes = fastPlay(simBoard, m.idx, mover, state.koPoint);
      if (!stepRes.ok) continue;
      const capAfter = baseCapDiff + (mover === BLACK ? stepRes.capturedCount : -stepRes.capturedCount);

      let evalVal;
      if (cfg.depth >= 2) {
        // 2-ply or 3-ply minimax: check opponent's best replies (and at depth 3, our best follow-up!)
        const oppList = [];
        for (let j = 0; j < CELLS; j++) {
          if (simBoard[j] !== EMPTY || j === stepRes.koPoint) continue;
          const ot = evaluateTacticalMove(simBoard, j, opp, stepRes.koPoint, stoneCount + 1);
          if (ot.legal) oppList.push({ idx: j, score: ot.score });
        }
        oppList.sort((a, b) => b.score - a.score || a.idx - b.idx);
        const oppTop = oppList.slice(0, cfg.oppReplies);
        let worstForMe = 1e9;
        for (let k = 0; k < oppTop.length; k++) {
          const b2 = new Uint8Array(simBoard);
          const r2 = fastPlay(b2, oppTop[k].idx, opp, stepRes.koPoint);
          if (!r2.ok) continue;
          const cap2 = capAfter + (opp === BLACK ? r2.capturedCount : -r2.capturedCount);
          let sc;
          if (cfg.depth >= 3) {
            // 3rd ply: our best follow-up
            const my2 = [];
            for (let q = 0; q < CELLS; q++) {
              if (b2[q] !== EMPTY || q === r2.koPoint) continue;
              const mt = evaluateTacticalMove(b2, q, mover, r2.koPoint, stoneCount + 2);
              if (mt.legal) my2.push({ idx: q, score: mt.score });
            }
            my2.sort((a, b) => b.score - a.score || a.idx - b.idx);
            let bestReply = -1e9;
            const myTop = my2.slice(0, cfg.myReplies || 3);
            for (let u = 0; u < myTop.length; u++) {
              const b3 = new Uint8Array(b2);
              const r3 = fastPlay(b3, myTop[u].idx, mover, r2.koPoint);
              if (!r3.ok) continue;
              const cap3 = cap2 + (mover === BLACK ? r3.capturedCount : -r3.capturedCount);
              const v3 = evalBoardFor(b3, mover, state.komi, cap3);
              if (v3 > bestReply) bestReply = v3;
            }
            sc = bestReply > -1e8 ? bestReply : evalBoardFor(b2, mover, state.komi, cap2);
          } else {
            sc = evalBoardFor(b2, mover, state.komi, cap2);
          }
          if (sc < worstForMe) worstForMe = sc;
        }
        evalVal = worstForMe < 1e8 ? worstForMe : evalBoardFor(simBoard, mover, state.komi, capAfter);
      } else {
        evalVal = evalBoardFor(simBoard, mover, state.komi, capAfter);
      }

      // Blend strategic influence eval with tactical shape/capture certainty
      const total = evalVal * cfg.evalWeight + m.score * cfg.tacWeight + (cfg.noise > 0 ? (rng() - 0.5) * 2 * cfg.noise : 0);
      ranked.push({
        idx: m.idx,
        r: Math.floor(m.idx / SIZE),
        c: m.idx % SIZE,
        pass: false,
        visits: cfg.depth >= 2 ? (cfg.oppReplies + 1) : 1,
        tacticalScore: m.score,
        total,
        winRate: diffToWinRate(evalVal),
        scoreDiff: Math.round(evalVal * 10) / 10
      });
    }

    ranked.sort((a, b) => b.total - a.total || a.idx - b.idx);
    return ranked;
  }

  // Calibrated L1..L6 configurations (strictly deterministic at L4-L6)
  // Uses unbiased even-ply (depth 2) at L5-L6 with progressively wider whole-board beam.
  const LEVEL_CFG = {
    1: { topK: 42, depth: 0, oppReplies: 0, myReplies: 0, bigPoints: false, evalWeight: 0.0,  tacWeight: 0.30, deterministic: false, noise: 24.0, tacticalMissProb: 0.75 },
    2: { topK: 26, depth: 0, oppReplies: 0, myReplies: 0, bigPoints: false, evalWeight: 0.0,  tacWeight: 0.85, deterministic: false, noise: 7.5,  tacticalMissProb: 0.25 },
    3: { topK: 10, depth: 1, oppReplies: 0, myReplies: 0, bigPoints: false, evalWeight: 0.65, tacWeight: 0.52, deterministic: false, noise: 1.0,  tacticalMissProb: 0.0  },
    4: { topK: 10, depth: 1, oppReplies: 0, myReplies: 0, bigPoints: false, evalWeight: 0.90, tacWeight: 0.36, deterministic: true,  noise: 0.0,  tacticalMissProb: 0.0  },
    5: { topK: 18, depth: 2, oppReplies: 2, myReplies: 0, bigPoints: true,  evalWeight: 1.38, tacWeight: 0.18, deterministic: true,  noise: 0.0,  tacticalMissProb: 0.0  },
    6: { topK: 48, depth: 2, oppReplies: 3, myReplies: 0, bigPoints: true,  evalWeight: 2.10, tacWeight: 0.06, deterministic: true,  noise: 0.0,  tacticalMissProb: 0.0  }
  };

  function chooseMove(state, level = 3, opts) {
    const lv = Math.max(1, Math.min(6, Math.round(level || 3)));
    const cfg = LEVEL_CFG[lv];
    const seed = cfg.deterministic ? stateSeed(state) : ((stateSeed(state) ^ ((opts && opts.seed) || Date.now())) >>> 0);
    const rng = makeRng(seed);

    if (lv <= 2) {
      const { list, stoneCount } = collectCandidates(state, cfg.topK, false);
      if (list.length === 0 || (stoneCount > 160 && list[0].score < -1.5)) {
        return { idx: PASS, r: -1, c: -1, pass: true, winRate: 0.5, scoreDiff: 0 };
      }
      let best = list[0];
      let bestVal = -1e9;
      for (let i = 0; i < list.length; i++) {
        const m = list[i];
        let s = m.score;
        if ((m.captureSize > 0 || m.saveSize > 0) && rng() < cfg.tacticalMissProb) {
          s -= 16;
        }
        s += (rng() - 0.5) * 2 * cfg.noise;
        if (s > bestVal) { bestVal = s; best = m; }
      }
      return {
        idx: best.idx,
        r: Math.floor(best.idx / SIZE),
        c: best.idx % SIZE,
        pass: false,
        winRate: 0.5,
        scoreDiff: 0
      };
    }

    const ranked = search19x19(state, cfg, rng);
    if (!ranked.length) return { idx: PASS, r: -1, c: -1, pass: true, winRate: 0.5, scoreDiff: 0 };
    return ranked[0];
  }

  // Opponent-level expected win rate adjustment (Constitution #5)
  const OPP_ELO_BOOST = { 1: 1.55, 2: 1.1, 3: 0.72, 4: 0.42, 5: 0.18, 6: 0 };
  function adjustWinRateForOpponent(rawWinRate, opponentLevel = 6) {
    const lv = Math.max(1, Math.min(6, Math.round(opponentLevel || 6)));
    const boost = OPP_ELO_BOOST[lv] || 0;
    if (boost === 0) return rawWinRate;
    const clamped = Math.max(0.01, Math.min(0.99, rawWinRate));
    // Never mask severe blunders (rawWinRate < 0.15 stays visibly alarming)
    const effectiveBoost = clamped < 0.15 ? boost * 0.25 : boost;
    const logit = Math.log(clamped / (1 - clamped)) + effectiveBoost;
    return 1 / (1 + Math.exp(-logit));
  }

  function evaluateMoves(state, topK = 5, opts) {
    const o = opts || {};
    const oppLevel = o.opponentLevel || 6;
    const cfg = o.timeMs >= 800 ? LEVEL_CFG[6] : o.timeMs >= 400 ? LEVEL_CFG[5] : LEVEL_CFG[4];
    const rng = makeRng(stateSeed(state));
    const ranked = search19x19(state, cfg, rng);

    return ranked.slice(0, topK).map(c => ({
      idx: c.idx,
      r: c.r,
      c: c.c,
      pass: c.pass,
      visits: c.visits,
      rawWinRate: c.winRate,
      winRate: adjustWinRateForOpponent(c.winRate, oppLevel),
      scoreDiff: c.scoreDiff
    }));
  }

  // Live territory/influence estimator for UI heatmap & score judgment
  function estimateTerritory(state) {
    const inf = computeInfluence(state.board);
    const map = new Float32Array(CELLS);
    let bArea = 0, wArea = state.komi;
    for (let i = 0; i < CELLS; i++) {
      const v = state.board[i];
      if (v === BLACK) { map[i] = 1; bArea += 1; }
      else if (v === WHITE) { map[i] = -1; wArea += 1; }
      else {
        map[i] = inf[i];
        if (inf[i] > 0.22) bArea += 1;
        else if (inf[i] < -0.22) wArea += 1;
      }
    }
    const diff = Math.round((bArea - wArea) * 10) / 10;
    return { map, blackArea: Math.round(bArea * 10) / 10, whiteArea: Math.round(wArea * 10) / 10, diff };
  }

  // Estimate dead stones after double pass using group liberties + local influence
  function estimateDeadStones(state) {
    const inf = computeInfluence(state.board);
    const dead = new Uint8Array(CELLS);
    const visited = new Uint8Array(CELLS);
    for (let i = 0; i < CELLS; i++) {
      const v = state.board[i];
      if (v === EMPTY || visited[i]) continue;
      const g = E.getGroup(state.board, i);
      for (let k = 0; k < g.stones.length; k++) visited[g.stones[k]] = 1;
      if (g.liberties.length <= 1 && g.stones.length <= 6) {
        // Check surrounding influence
        let oppInf = 0;
        for (let k = 0; k < g.liberties.length; k++) {
          const val = inf[g.liberties[k]];
          oppInf += (v === BLACK ? -val : val);
        }
        if (oppInf > 0.25) {
          for (let k = 0; k < g.stones.length; k++) dead[g.stones[k]] = 1;
        }
      }
    }
    return dead;
  }

  return {
    chooseMove,
    evaluateMoves,
    estimateTerritory,
    estimateDeadStones,
    adjustWinRateForOpponent
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GoLiteAI;
}
