'use strict';

// 19x19 Go (Weiqi / Baduk) core rules engine.
// Rules: Chinese Area Scoring (default, Komi 7.5) & Japanese Territory Scoring (Komi 6.5),
// Handicap 0..9 standard star points, Simple Ko + Positional Superko, no suicide,
// double-Pass dead-stone confirmation, full SGF & text notation I/O, D4 symmetry.
function createGoEngine() {
  const SIZE = 19;
  const CELLS = SIZE * SIZE; // 361
  const EMPTY = 0;
  const BLACK = 1;
  const WHITE = 2;
  const PASS = -1;

  const DEFAULT_RULE = 'chinese'; // 'chinese' | 'japanese'
  const DEFAULT_KOMI = 7.5;
  const KOMI_OPTIONS = [0, 0.5, 5.5, 6.5, 7.5];
  const HANDICAP_OPTIONS = [0, 2, 3, 4, 5, 6, 7, 8, 9];
  const COL_LABELS = 'ABCDEFGHJKLMNOPQRST'; // Standard Go coordinates skip 'I'

  // Standard 19x19 star points (hoshi): rows/cols 3, 9, 15
  const STAR_COORDS = [
    [3, 3], [3, 9], [3, 15],
    [9, 3], [9, 9], [9, 15],
    [15, 3], [15, 9], [15, 15]
  ];
  const STAR_POINTS = STAR_COORDS.map(([r, c]) => r * SIZE + c);

  // Standard 19x19 handicap stone order: D4(15,3), Q16(3,15), D16(3,3), Q4(15,15), K10(9,9), D10(9,3), Q10(9,15), K16(3,9), K4(15,9)
  function getHandicapPoints(h) {
    const P = (r, c) => r * SIZE + c;
    const d4 = P(15, 3), q16 = P(3, 15), d16 = P(3, 3), q4 = P(15, 15);
    const k10 = P(9, 9), d10 = P(9, 3), q10 = P(9, 15), k16 = P(3, 9), k4 = P(15, 9);
    switch (Number(h) || 0) {
      case 2: return [d4, q16];
      case 3: return [d4, q16, q4];
      case 4: return [d4, q16, d16, q4];
      case 5: return [d4, q16, d16, q4, k10];
      case 6: return [d4, q16, d16, q4, d10, q10];
      case 7: return [d4, q16, d16, q4, d10, q10, k10];
      case 8: return [d4, q16, d16, q4, d10, q10, k16, k4];
      case 9: return [d4, q16, d16, q4, d10, q10, k16, k4, k10];
      default: return [];
    }
  }

  // Precomputed 4-neighbor adjacency table (Int16Array because CELLS = 361 > 127)
  const NEIGHBORS = new Array(CELLS);
  for (let r = 0; r < SIZE; r++) {
    for (let c = 0; c < SIZE; c++) {
      const nb = [];
      if (r > 0) nb.push((r - 1) * SIZE + c);
      if (r < SIZE - 1) nb.push((r + 1) * SIZE + c);
      if (c > 0) nb.push(r * SIZE + (c - 1));
      if (c < SIZE - 1) nb.push(r * SIZE + (c + 1));
      NEIGHBORS[r * SIZE + c] = new Int16Array(nb);
    }
  }

  // Deterministic 64-bit Zobrist table (two 32-bit unsigned ints per [cell, color])
  const ZOBRIST_LO = new Uint32Array(CELLS * 3);
  const ZOBRIST_HI = new Uint32Array(CELLS * 3);
  (() => {
    let s = 0x9E3779B9;
    function nextU32() {
      s = (s + 0x6D2B79F5) >>> 0;
      let t = Math.imul(s ^ (s >>> 15), 1 | s);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return (t ^ (t >>> 14)) >>> 0;
    }
    for (let i = 0; i < CELLS * 3; i++) {
      ZOBRIST_LO[i] = nextU32();
      ZOBRIST_HI[i] = nextU32();
    }
  })();

  function inBounds(r, c) {
    return r >= 0 && r < SIZE && c >= 0 && c < SIZE;
  }

  function opponent(color) {
    return color === BLACK ? WHITE : BLACK;
  }

  function idxOf(r, c) {
    return r * SIZE + c;
  }

  function rcOf(idx) {
    return [Math.floor(idx / SIZE), idx % SIZE];
  }

  function boardHash(board) {
    let lo = 0;
    let hi = 0;
    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      if (v !== EMPTY) {
        const off = i * 3 + v;
        lo = (lo ^ ZOBRIST_LO[off]) >>> 0;
        hi = (hi ^ ZOBRIST_HI[off]) >>> 0;
      }
    }
    return lo.toString(16).padStart(8, '0') + hi.toString(16).padStart(8, '0');
  }

  function formatCoord(idx) {
    if (idx === PASS || idx === null || idx === undefined) return 'PASS';
    const r = Math.floor(idx / SIZE);
    const c = idx % SIZE;
    return COL_LABELS[c] + String(SIZE - r);
  }

  function parseCoord(str) {
    if (!str) return null;
    const s = String(str).trim().toUpperCase();
    if (s === 'PASS' || s === 'TT' || s === '--') return PASS;
    const m = /^([A-HJ-T])(1[0-9]|[1-9])$/.exec(s);
    if (!m) return null;
    const c = COL_LABELS.indexOf(m[1]);
    const r = SIZE - Number(m[2]);
    if (c < 0 || r < 0 || r >= SIZE) return null;
    return r * SIZE + c;
  }

  function toSgfCoord(idx) {
    if (idx === PASS) return '';
    const r = Math.floor(idx / SIZE);
    const c = idx % SIZE;
    return String.fromCharCode(97 + c) + String.fromCharCode(97 + r);
  }

  function fromSgfCoord(str) {
    if (!str || str === '' || str.toLowerCase() === 'tt') return PASS;
    const s = str.trim().toLowerCase();
    if (s.length !== 2) return null;
    const c = s.charCodeAt(0) - 97;
    const r = s.charCodeAt(1) - 97;
    if (!inBounds(r, c)) return null;
    return r * SIZE + c;
  }

  // D4 Dihedral symmetry transforms (sym in 0..7)
  function transformRC(r, c, sym) {
    const N = SIZE - 1;
    switch (sym & 7) {
      case 0: return [r, c];
      case 1: return [c, N - r];
      case 2: return [N - r, N - c];
      case 3: return [N - c, r];
      case 4: return [r, N - c];
      case 5: return [N - r, c];
      case 6: return [c, r];
      case 7: return [N - c, N - r];
      default: return [r, c];
    }
  }

  function transformIdx(idx, sym) {
    if (idx === PASS) return PASS;
    const [r, c] = transformRC(Math.floor(idx / SIZE), idx % SIZE, sym);
    return r * SIZE + c;
  }

  function transformBoard(board, sym) {
    const out = new Uint8Array(CELLS);
    for (let i = 0; i < CELLS; i++) {
      out[transformIdx(i, sym)] = board[i];
    }
    return out;
  }

  // Reusable scratch buffers for fast group/liberty analysis
  const _visStone = new Uint16Array(CELLS);
  const _visLib = new Uint16Array(CELLS);
  const _queue = new Int16Array(CELLS);
  let _stamp = 1;

  function nextStamp() {
    _stamp++;
    if (_stamp >= 65000) {
      _visStone.fill(0);
      _visLib.fill(0);
      _stamp = 1;
    }
    return _stamp;
  }

  // Returns { color, stones: number[], liberties: number[] }
  function getGroup(board, startIdx) {
    const color = board[startIdx];
    if (color === EMPTY) return { color: EMPTY, stones: [], liberties: [] };
    const st = nextStamp();
    const stones = [];
    const liberties = [];
    let head = 0, tail = 0;
    _queue[tail++] = startIdx;
    _visStone[startIdx] = st;
    while (head < tail) {
      const cur = _queue[head++];
      stones.push(cur);
      const nbs = NEIGHBORS[cur];
      for (let i = 0; i < nbs.length; i++) {
        const nb = nbs[i];
        const v = board[nb];
        if (v === EMPTY) {
          if (_visLib[nb] !== st) {
            _visLib[nb] = st;
            liberties.push(nb);
          }
        } else if (v === color && _visStone[nb] !== st) {
          _visStone[nb] = st;
          _queue[tail++] = nb;
        }
      }
    }
    return { color, stones, liberties };
  }

  // Fast liberty count (stops early if count >= limit)
  function countLiberties(board, startIdx, limit = 361) {
    const color = board[startIdx];
    if (color === EMPTY) return 0;
    const st = nextStamp();
    let head = 0, tail = 0, libs = 0;
    _queue[tail++] = startIdx;
    _visStone[startIdx] = st;
    while (head < tail) {
      const cur = _queue[head++];
      const nbs = NEIGHBORS[cur];
      for (let i = 0; i < nbs.length; i++) {
        const nb = nbs[i];
        const v = board[nb];
        if (v === EMPTY) {
          if (_visLib[nb] !== st) {
            _visLib[nb] = st;
            libs++;
            if (libs >= limit) return libs;
          }
        } else if (v === color && _visStone[nb] !== st) {
          _visStone[nb] = st;
          _queue[tail++] = nb;
        }
      }
    }
    return libs;
  }

  function createState(options) {
    const opts = typeof options === 'number' ? { komi: options } : (options || {});
    const ruleset = opts.ruleset === 'japanese' ? 'japanese' : DEFAULT_RULE;
    const handicap = HANDICAP_OPTIONS.includes(Number(opts.handicap)) ? Number(opts.handicap) : 0;
    const defaultK = handicap >= 2 ? 0.5 : (ruleset === 'japanese' ? 6.5 : DEFAULT_KOMI);
    const komi = typeof opts.komi === 'number' && Number.isFinite(opts.komi) ? opts.komi : defaultK;
    const board = new Uint8Array(CELLS);
    if (opts.board && opts.board.length === CELLS) {
      for (let i = 0; i < CELLS; i++) {
        const v = opts.board[i];
        board[i] = (v === BLACK || v === WHITE) ? v : EMPTY;
      }
    } else if (handicap >= 2) {
      for (const p of getHandicapPoints(handicap)) board[p] = BLACK;
    }
    const turn = opts.turn === WHITE ? WHITE : (opts.turn === BLACK ? BLACK : (handicap >= 2 ? WHITE : BLACK));
    const initHash = boardHash(board);
    const posHashes = new Set([initHash]);
    const koPoint = Number.isInteger(opts.koPoint) && opts.koPoint >= 0 && opts.koPoint < CELLS ? opts.koPoint : -1;

    return {
      board,
      initialBoard: new Uint8Array(board),
      initialTurn: turn,
      ruleset,
      handicap,
      komi,
      turn,
      koPoint,
      initialKoPoint: koPoint,
      captures: { [BLACK]: 0, [WHITE]: 0 },
      consecutivePasses: 0,
      status: 'playing', // 'playing' | 'scoring' | 'finished'
      winner: 0,
      winReason: '',
      deadStones: new Uint8Array(CELLS),
      scoreDetail: null,
      positionHashes: posHashes,
      hashHistory: [initHash],
      history: [],
      redoStack: [],
      lastMove: null
    };
  }

  function cloneState(state) {
    return {
      board: new Uint8Array(state.board),
      initialBoard: new Uint8Array(state.initialBoard),
      initialTurn: state.initialTurn,
      ruleset: state.ruleset || DEFAULT_RULE,
      handicap: state.handicap || 0,
      komi: state.komi,
      turn: state.turn,
      koPoint: state.koPoint,
      initialKoPoint: state.initialKoPoint,
      captures: { [BLACK]: state.captures[BLACK], [WHITE]: state.captures[WHITE] },
      consecutivePasses: state.consecutivePasses,
      status: state.status,
      winner: state.winner,
      winReason: state.winReason,
      deadStones: new Uint8Array(state.deadStones),
      scoreDetail: state.scoreDetail ? {
        ...state.scoreDetail,
        territoryMap: state.scoreDetail.territoryMap ? new Uint8Array(state.scoreDetail.territoryMap) : null,
        deadMask: state.scoreDetail.deadMask ? new Uint8Array(state.scoreDetail.deadMask) : null
      } : null,
      positionHashes: new Set(state.positionHashes),
      hashHistory: state.hashHistory.slice(),
      history: state.history.map(m => ({
        ...m,
        captured: m.captured ? m.captured.slice() : []
      })),
      redoStack: state.redoStack.map(m => ({ ...m })),
      lastMove: state.lastMove ? { ...state.lastMove } : null
    };
  }

  // Test legality of playing at idx (or PASS) without mutating state.
  // Returns null if legal, or: 'game-over' | 'out-of-bounds' | 'occupied' | 'ko' | 'suicide' | 'superko'
  function getIllegalReason(state, idx) {
    if (state.status !== 'playing') return 'game-over';
    if (idx === PASS) return null;
    if (!Number.isInteger(idx) || idx < 0 || idx >= CELLS) return 'out-of-bounds';
    if (state.board[idx] !== EMPTY) return 'occupied';
    if (idx === state.koPoint) return 'ko';

    const color = state.turn;
    const opp = opponent(color);
    const board = state.board;

    board[idx] = color;
    const captured = [];
    const nbs = NEIGHBORS[idx];
    const checkedOpp = [];
    for (let i = 0; i < nbs.length; i++) {
      const nb = nbs[i];
      if (board[nb] === opp && !checkedOpp.includes(nb)) {
        const g = getGroup(board, nb);
        for (let k = 0; k < g.stones.length; k++) checkedOpp.push(g.stones[k]);
        if (g.liberties.length === 0) {
          for (let k = 0; k < g.stones.length; k++) captured.push(g.stones[k]);
        }
      }
    }

    if (captured.length === 0) {
      const libs = countLiberties(board, idx, 1);
      if (libs === 0) {
        board[idx] = EMPTY;
        return 'suicide';
      }
    }

    for (let i = 0; i < captured.length; i++) board[captured[i]] = EMPTY;
    const nextHash = boardHash(board);
    for (let i = 0; i < captured.length; i++) board[captured[i]] = opp;
    board[idx] = EMPTY;

    if (state.positionHashes.has(nextHash)) {
      return 'superko';
    }
    return null;
  }

  function isLegalMove(state, idx) {
    return getIllegalReason(state, idx) === null;
  }

  function getLegalMoves(state, includePass = true) {
    if (state.status !== 'playing') return [];
    const moves = [];
    for (let i = 0; i < CELLS; i++) {
      if (state.board[i] === EMPTY && getIllegalReason(state, i) === null) {
        moves.push(i);
      }
    }
    if (includePass) moves.push(PASS);
    return moves;
  }

  // Scoring: Chinese Area Scoring (stones + territory) OR Japanese Territory Scoring (territory + prisoners + dead opponent stones)
  function computeAreaScore(board, deadStones, komi = DEFAULT_KOMI, ruleset = DEFAULT_RULE, captures = null) {
    const eff = new Uint8Array(CELLS);
    let blackStones = 0;
    let whiteStones = 0;
    let deadBlack = 0;
    let deadWhite = 0;
    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      if (v !== EMPTY && deadStones && deadStones[i]) {
        eff[i] = EMPTY;
        if (v === BLACK) deadBlack++;
        else deadWhite++;
      } else {
        eff[i] = v;
        if (v === BLACK) blackStones++;
        else if (v === WHITE) whiteStones++;
      }
    }

    const territoryMap = new Uint8Array(CELLS);
    const visited = new Uint8Array(CELLS);
    let blackTerritory = 0;
    let whiteTerritory = 0;
    let neutralPoints = 0;

    for (let i = 0; i < CELLS; i++) {
      if (eff[i] !== EMPTY || visited[i]) continue;
      let head = 0, tail = 0;
      _queue[tail++] = i;
      visited[i] = 1;
      let touchB = false;
      let touchW = false;
      const region = [];
      while (head < tail) {
        const cur = _queue[head++];
        region.push(cur);
        const nbs = NEIGHBORS[cur];
        for (let k = 0; k < nbs.length; k++) {
          const nb = nbs[k];
          const nv = eff[nb];
          if (nv === EMPTY) {
            if (!visited[nb]) {
              visited[nb] = 1;
              _queue[tail++] = nb;
            }
          } else if (nv === BLACK) {
            touchB = true;
          } else if (nv === WHITE) {
            touchW = true;
          }
        }
      }
      if (touchB && !touchW) {
        blackTerritory += region.length;
        for (let k = 0; k < region.length; k++) territoryMap[region[k]] = BLACK;
      } else if (touchW && !touchB) {
        whiteTerritory += region.length;
        for (let k = 0; k < region.length; k++) territoryMap[region[k]] = WHITE;
      } else {
        neutralPoints += region.length;
      }
    }

    const capB = captures ? (captures[BLACK] || 0) : 0;
    const capW = captures ? (captures[WHITE] || 0) : 0;
    let blackScore, whiteScore;
    if (ruleset === 'japanese') {
      blackScore = blackTerritory + capB + deadWhite;
      whiteScore = whiteTerritory + capW + deadBlack + komi;
    } else {
      blackScore = blackStones + blackTerritory;
      whiteScore = whiteStones + whiteTerritory + komi;
    }
    const diff = Math.round((blackScore - whiteScore) * 10) / 10;

    return {
      ruleset,
      blackStones,
      whiteStones,
      blackTerritory,
      whiteTerritory,
      neutralPoints,
      deadBlack,
      deadWhite,
      capturesBlack: capB,
      capturesWhite: capW,
      komi,
      blackScore,
      whiteScore,
      diff,
      winner: diff > 0 ? BLACK : (diff < 0 ? WHITE : 0),
      territoryMap,
      deadMask: deadStones ? new Uint8Array(deadStones) : new Uint8Array(CELLS)
    };
  }

  function applyMoveIdx(state, idx, opts) {
    const keepRedo = opts && opts.keepRedo;
    const reason = getIllegalReason(state, idx);
    if (reason) return { ok: false, reason };

    const color = state.turn;
    const opp = opponent(color);
    const prevKo = state.koPoint;
    const prevPasses = state.consecutivePasses;
    const prevHash = state.hashHistory[state.hashHistory.length - 1];

    if (idx === PASS) {
      state.consecutivePasses++;
      state.koPoint = -1;
      state.turn = opp;
      const rec = {
        idx: PASS,
        r: -1,
        c: -1,
        pass: true,
        color,
        captured: [],
        prevKo,
        prevPasses,
        prevHash,
        nextHash: prevHash
      };
      state.history.push(rec);
      state.hashHistory.push(prevHash);
      if (!keepRedo) state.redoStack = [];
      state.lastMove = { idx: PASS, r: -1, c: -1, pass: true, color };

      if (state.consecutivePasses >= 2) {
        state.status = 'scoring';
        state.deadStones.fill(0);
        state.scoreDetail = computeAreaScore(state.board, state.deadStones, state.komi, state.ruleset, state.captures);
      }
      return { ok: true, move: rec, scoring: state.status === 'scoring' };
    }

    const board = state.board;
    board[idx] = color;
    const captured = [];
    const nbs = NEIGHBORS[idx];
    const checkedOpp = [];
    for (let i = 0; i < nbs.length; i++) {
      const nb = nbs[i];
      if (board[nb] === opp && !checkedOpp.includes(nb)) {
        const g = getGroup(board, nb);
        for (let k = 0; k < g.stones.length; k++) checkedOpp.push(g.stones[k]);
        if (g.liberties.length === 0) {
          for (let k = 0; k < g.stones.length; k++) {
            captured.push(g.stones[k]);
            board[g.stones[k]] = EMPTY;
          }
        }
      }
    }

    let nextKo = -1;
    if (captured.length === 1) {
      const own = getGroup(board, idx);
      if (own.stones.length === 1 && own.liberties.length === 1) {
        nextKo = captured[0];
      }
    }

    const nextHash = boardHash(board);
    state.captures[color] += captured.length;
    state.koPoint = nextKo;
    state.consecutivePasses = 0;
    state.turn = opp;
    state.positionHashes.add(nextHash);
    state.hashHistory.push(nextHash);

    const [r, c] = rcOf(idx);
    const rec = {
      idx,
      r,
      c,
      pass: false,
      color,
      captured,
      prevKo,
      prevPasses,
      prevHash,
      nextHash
    };
    state.history.push(rec);
    if (!keepRedo) state.redoStack = [];
    state.lastMove = { idx, r, c, pass: false, color };
    return { ok: true, move: rec, captured };
  }

  function applyMove(state, r, c, opts) {
    if (r === -1 || c === -1) return applyMoveIdx(state, PASS, opts);
    if (!inBounds(r, c)) return { ok: false, reason: 'out-of-bounds' };
    return applyMoveIdx(state, idxOf(r, c), opts);
  }

  function undo(state) {
    if (state.history.length === 0) return false;
    const rec = state.history.pop();
    const opp = opponent(rec.color);

    if (!rec.pass) {
      state.board[rec.idx] = EMPTY;
      for (let i = 0; i < rec.captured.length; i++) {
        state.board[rec.captured[i]] = opp;
      }
      state.captures[rec.color] -= rec.captured.length;
      const removedHash = state.hashHistory.pop();
      if (!state.hashHistory.includes(removedHash)) {
        state.positionHashes.delete(removedHash);
      }
    } else {
      state.hashHistory.pop();
    }

    state.turn = rec.color;
    state.koPoint = rec.prevKo;
    state.consecutivePasses = rec.prevPasses;
    state.status = 'playing';
    state.winner = 0;
    state.winReason = '';
    state.deadStones.fill(0);
    state.scoreDetail = null;

    const prev = state.history.length > 0 ? state.history[state.history.length - 1] : null;
    state.lastMove = prev ? { idx: prev.idx, r: prev.r, c: prev.c, pass: prev.pass, color: prev.color } : null;
    state.redoStack.push({ idx: rec.idx, r: rec.r, c: rec.c, pass: rec.pass, color: rec.color });
    return true;
  }

  function redo(state) {
    if (state.redoStack.length === 0) return false;
    const next = state.redoStack.pop();
    const res = applyMoveIdx(state, next.idx, { keepRedo: true });
    if (!res.ok) {
      state.redoStack.push(next);
      return false;
    }
    return true;
  }

  function jumpToPly(state, targetPly) {
    const clamped = Math.max(0, Math.min(state.history.length + state.redoStack.length, targetPly));
    while (state.history.length > clamped) {
      if (!undo(state)) break;
    }
    while (state.history.length < clamped) {
      if (!redo(state)) break;
    }
    return state.history.length;
  }

  function toggleDeadGroup(state, idx) {
    if (state.status !== 'scoring') return { ok: false, reason: 'not-scoring' };
    if (!Number.isInteger(idx) || idx < 0 || idx >= CELLS) return { ok: false, reason: 'out-of-bounds' };
    if (state.board[idx] === EMPTY) return { ok: false, reason: 'empty' };
    const g = getGroup(state.board, idx);
    const mark = state.deadStones[idx] ? 0 : 1;
    for (let i = 0; i < g.stones.length; i++) {
      state.deadStones[g.stones[i]] = mark;
    }
    state.scoreDetail = computeAreaScore(state.board, state.deadStones, state.komi, state.ruleset, state.captures);
    return { ok: true, marked: mark === 1, stones: g.stones, scoreDetail: state.scoreDetail };
  }

  function setDeadStonesMask(state, mask) {
    if (state.status !== 'scoring') return { ok: false, reason: 'not-scoring' };
    state.deadStones.fill(0);
    if (mask && mask.length === CELLS) {
      for (let i = 0; i < CELLS; i++) {
        if (mask[i] && state.board[i] !== EMPTY) state.deadStones[i] = 1;
      }
    }
    state.scoreDetail = computeAreaScore(state.board, state.deadStones, state.komi, state.ruleset, state.captures);
    return { ok: true, scoreDetail: state.scoreDetail };
  }

  function finalizeScore(state) {
    if (state.status !== 'scoring') return { ok: false, reason: 'not-scoring' };
    state.scoreDetail = computeAreaScore(state.board, state.deadStones, state.komi, state.ruleset, state.captures);
    state.status = 'finished';
    state.winner = state.scoreDetail.winner;
    state.winReason = 'score';
    return { ok: true, scoreDetail: state.scoreDetail };
  }

  function resumeFromScoring(state) {
    if (state.status !== 'scoring') return false;
    state.status = 'playing';
    state.consecutivePasses = 0;
    state.deadStones.fill(0);
    state.scoreDetail = null;
    return true;
  }

  function resign(state, loserColor, reason = 'resign') {
    if (state.status === 'finished') return false;
    state.status = 'finished';
    state.winner = opponent(loserColor);
    state.winReason = reason;
    return true;
  }

  // Compact position encoding (base-3 board in 121 chars: 120*3 + 1 = 361) + turn + komi + ruleset + ko
  const B64 = '0123456789abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ-_';
  function encodePosition(state) {
    let s = '';
    for (let i = 0; i < 360; i += 3) {
      const v = state.board[i] * 9 + state.board[i + 1] * 3 + state.board[i + 2];
      s += B64[v];
    }
    s += B64[state.board[360]];
    const turnChar = state.turn === WHITE ? 'w' : 'b';
    const ruleTag = state.ruleset === 'japanese' ? 'jp' : 'cn';
    const koStr = state.koPoint >= 0 ? formatCoord(state.koPoint) : '';
    return `g19_${s}_${turnChar}_${state.komi}_${ruleTag}` + (koStr ? `_${koStr}` : '');
  }

  function decodePosition(code) {
    if (!code || typeof code !== 'string') return null;
    const m = /^g19_([0-9a-zA-Z_-]{121})_([bw])_(-?\d+(?:\.\d+)?)(?:_(cn|jp))?(?:_([A-HJ-T](?:1[0-9]|[1-9])))?$/.exec(code.trim());
    if (!m) return null;
    const board = new Uint8Array(CELLS);
    const enc = m[1];
    for (let g = 0; g < 120; g++) {
      const v = B64.indexOf(enc[g]);
      if (v < 0 || v >= 27) return null;
      board[g * 3] = Math.floor(v / 9);
      board[g * 3 + 1] = Math.floor((v % 9) / 3);
      board[g * 3 + 2] = v % 3;
    }
    const lastV = B64.indexOf(enc[120]);
    if (lastV < 0 || lastV > 2) return null;
    board[360] = lastV;
    const turn = m[2] === 'w' ? WHITE : BLACK;
    const komi = Number(m[3]);
    if (!Number.isFinite(komi) || komi < -50 || komi > 50) return null;
    const ruleset = m[4] === 'jp' ? 'japanese' : 'chinese';
    const koPoint = m[5] ? parseCoord(m[5]) : -1;
    return createState({ board, turn, komi, ruleset, koPoint: koPoint === null ? -1 : koPoint });
  }

  // Standard SGF Export
  function exportSGF(state, meta) {
    const m = meta || {};
    const ru = state.ruleset === 'japanese' ? 'Japanese' : 'Chinese';
    const parts = [
      `(;GM[1]FF[4]CA[UTF-8]SZ[19]RU[${ru}]`,
      `KM[${state.komi}]`,
      `AP[${(m.app || 'TaiOne Go 19x19').replace(/[\]\\]/g, '')}]`
    ];
    if (state.handicap >= 2) parts.push(`HA[${state.handicap}]`);
    if (m.blackName) parts.push(`PB[${String(m.blackName).replace(/[\]\\]/g, '')}]`);
    if (m.whiteName) parts.push(`PW[${String(m.whiteName).replace(/[\]\\]/g, '')}]`);
    if (state.status === 'finished') {
      if (state.winReason === 'score' && state.scoreDetail) {
        const d = state.scoreDetail.diff;
        parts.push(`RE[${d > 0 ? 'B+' + d : d < 0 ? 'W+' + (-d) : '0'}]`);
      } else if (state.winner) {
        parts.push(`RE[${state.winner === BLACK ? 'B+R' : 'W+R'}]`);
      }
    }

    const ab = [];
    const aw = [];
    for (let i = 0; i < CELLS; i++) {
      if (state.initialBoard[i] === BLACK) ab.push(`[${toSgfCoord(i)}]`);
      else if (state.initialBoard[i] === WHITE) aw.push(`[${toSgfCoord(i)}]`);
    }
    if (ab.length) parts.push('AB' + ab.join(''));
    if (aw.length) parts.push('AW' + aw.join(''));
    if (state.initialTurn === WHITE) parts.push('PL[W]');

    for (let i = 0; i < state.history.length; i++) {
      const mv = state.history[i];
      const tag = mv.color === BLACK ? 'B' : 'W';
      parts.push(`;${tag}[${toSgfCoord(mv.idx)}]`);
    }
    parts.push(')');
    return parts.join('');
  }

  // Standard SGF Import (main line, supports SZ[19], RU, KM, HA, AB, AW, PL, B[], W[])
  function importSGF(sgfText) {
    if (!sgfText || typeof sgfText !== 'string') return { ok: false, reason: 'empty' };
    const text = sgfText.trim();
    if (!text.startsWith('(') || !text.includes(';')) return { ok: false, reason: 'not-sgf' };

    const nodes = [];
    let depth = 0;
    let inBracket = false;
    let escaped = false;
    let curNode = null;
    let propName = '';
    let propVal = '';
    let mainBranchDone = false;

    for (let i = 0; i < text.length; i++) {
      const ch = text[i];
      if (inBracket) {
        if (escaped) {
          propVal += ch;
          escaped = false;
        } else if (ch === '\\') {
          escaped = true;
        } else if (ch === ']') {
          inBracket = false;
          if (curNode && propName) {
            if (!curNode[propName]) curNode[propName] = [];
            curNode[propName].push(propVal);
          }
          propVal = '';
        } else {
          propVal += ch;
        }
        continue;
      }

      if (ch === '(') {
        depth++;
        if (depth === 2 && nodes.length > 0 && !mainBranchDone) {
          // Enter first variation
        } else if (depth > 1 && mainBranchDone) {
          let skip = 1;
          while (i + 1 < text.length && skip > 0) {
            i++;
            if (text[i] === '[') {
              while (i + 1 < text.length) {
                i++;
                if (text[i] === '\\') i++;
                else if (text[i] === ']') break;
              }
            } else if (text[i] === '(') skip++;
            else if (text[i] === ')') skip--;
          }
          depth--;
        }
      } else if (ch === ')') {
        if (depth === 1) break;
        depth--;
        mainBranchDone = true;
      } else if (ch === ';') {
        curNode = {};
        nodes.push(curNode);
        propName = '';
      } else if (ch === '[') {
        inBracket = true;
        propVal = '';
      } else if (/[A-Z]/.test(ch)) {
        if (curNode) {
          if (propVal === '' && (!curNode[propName] || text[i - 1] !== ']')) {
            propName += ch;
          } else {
            propName = ch;
          }
        }
      }
    }

    if (nodes.length === 0) return { ok: false, reason: 'no-nodes' };
    const root = nodes[0];
    if (root.SZ && root.SZ[0] && Number(root.SZ[0]) !== SIZE) {
      return { ok: false, reason: 'wrong-size' };
    }
    const ruleset = root.RU && /japan/i.test(root.RU[0] || '') ? 'japanese' : 'chinese';
    const handicap = root.HA && HANDICAP_OPTIONS.includes(Number(root.HA[0])) ? Number(root.HA[0]) : 0;
    let komi = ruleset === 'japanese' ? 6.5 : DEFAULT_KOMI;
    if (root.KM && root.KM[0] !== undefined) {
      const k = Number(root.KM[0]);
      if (Number.isFinite(k) && k >= -50 && k <= 50) komi = k;
    }

    const board = new Uint8Array(CELLS);
    if (root.AB) {
      for (const pt of root.AB) {
        const idx = fromSgfCoord(pt);
        if (idx !== null && idx >= 0) board[idx] = BLACK;
      }
    } else if (handicap >= 2) {
      for (const p of getHandicapPoints(handicap)) board[p] = BLACK;
    }
    if (root.AW) {
      for (const pt of root.AW) {
        const idx = fromSgfCoord(pt);
        if (idx !== null && idx >= 0) board[idx] = WHITE;
      }
    }

    let turn = handicap >= 2 ? WHITE : BLACK;
    if (root.PL && root.PL[0]) {
      turn = root.PL[0].toUpperCase() === 'W' ? WHITE : BLACK;
    } else if (nodes.length > 1) {
      if (nodes[1].W) turn = WHITE;
      else if (nodes[1].B) turn = BLACK;
    }

    const state = createState({ board, turn, komi, ruleset, handicap });
    const startIdx = (root.B || root.W) ? 0 : 1;
    for (let i = startIdx; i < nodes.length; i++) {
      const n = nodes[i];
      let mvColor = 0;
      let raw = null;
      if (n.B) { mvColor = BLACK; raw = n.B[0]; }
      else if (n.W) { mvColor = WHITE; raw = n.W[0]; }
      else continue;

      const idx = fromSgfCoord(raw);
      if (idx === null) return { ok: false, reason: 'bad-coord', moveIndex: i };
      if (state.status === 'scoring') resumeFromScoring(state);
      if (state.turn !== mvColor) state.turn = mvColor;
      const res = applyMoveIdx(state, idx);
      if (!res.ok) return { ok: false, reason: res.reason, moveIndex: i };
    }

    return { ok: true, state, meta: { blackName: root.PB?.[0] || '', whiteName: root.PW?.[0] || '', result: root.RE?.[0] || '' } };
  }

  function exportTextNotation(state) {
    const ru = state.ruleset === 'japanese' ? 'Japanese' : 'Chinese';
    const lines = [`# Go 19x19 (${ru}, Komi ${state.komi})`];
    let hasInit = false;
    for (let i = 0; i < CELLS; i++) if (state.initialBoard[i] !== EMPTY) { hasInit = true; break; }
    if (hasInit || state.initialTurn !== BLACK) {
      const initSt = createState({
        board: state.initialBoard, turn: state.initialTurn,
        komi: state.komi, ruleset: state.ruleset, koPoint: state.initialKoPoint
      });
      lines.push(`Position: ${encodePosition(initSt)}`);
    }
    const tokens = [];
    for (let i = 0; i < state.history.length; i++) {
      const m = state.history[i];
      const tag = m.color === BLACK ? 'B' : 'W';
      tokens.push(`${i + 1}. ${tag}:${formatCoord(m.idx)}`);
    }
    if (tokens.length) lines.push(tokens.join(' '));
    return lines.join('\n');
  }

  function parseNotation(raw) {
    if (!raw || typeof raw !== 'string') return { ok: false, reason: 'empty' };
    const text = raw.trim();
    if (!text) return { ok: false, reason: 'empty' };

    if (text.startsWith('(') && text.includes(';')) {
      return importSGF(text);
    }

    if (/^https?:\/\//i.test(text) || text.includes('?pos=') || text.includes('?m=') || text.includes('&pos=') || text.includes('&m=')) {
      try {
        const u = new URL(text.startsWith('http') ? text : 'https://example.org/' + text.replace(/^[^?]+/, ''));
        const pos = u.searchParams.get('pos');
        const movesParam = u.searchParams.get('m');
        const komiParam = u.searchParams.get('k');
        const ruleParam = u.searchParams.get('r') === 'jp' ? 'japanese' : 'chinese';
        let st = pos ? decodePosition(pos) : createState({
          ruleset: ruleParam,
          komi: komiParam !== null ? Number(komiParam) : (ruleParam === 'japanese' ? 6.5 : DEFAULT_KOMI)
        });
        if (!st) return { ok: false, reason: 'bad-pos' };
        if (movesParam) {
          const toks = movesParam.split(/[.,\s-]+/).filter(Boolean);
          for (const tok of toks) {
            const idx = parseCoord(tok);
            if (idx === null) return { ok: false, reason: 'bad-coord' };
            const res = applyMoveIdx(st, idx);
            if (!res.ok) return { ok: false, reason: res.reason };
          }
        }
        return { ok: true, state: st };
      } catch { /* fall through */ }
    }

    if (/^g19_[0-9a-zA-Z_-]{121}_/.test(text) && !text.includes('\n')) {
      const st = decodePosition(text);
      return st ? { ok: true, state: st } : { ok: false, reason: 'bad-pos' };
    }

    const ruleset = /japanese/i.test(text) ? 'japanese' : 'chinese';
    let komi = ruleset === 'japanese' ? 6.5 : DEFAULT_KOMI;
    const kmMatch = /komi\s*[:=]?\s*(-?\d+(?:\.\d+)?)/i.exec(text);
    if (kmMatch) {
      const k = Number(kmMatch[1]);
      if (Number.isFinite(k) && k >= -50 && k <= 50) komi = k;
    }
    const posMatch = /Position:\s*(g19_[0-9a-zA-Z_-]{121}_[^\s]+)/i.exec(text);
    let st = posMatch ? decodePosition(posMatch[1]) : createState({ komi, ruleset });
    if (!st) return { ok: false, reason: 'bad-pos' };

    const body = text
      .replace(/^#.*$/gm, '')
      .replace(/^Position:.*$/gmi, '');

    const moveRegex = /(?:([BW])\s*[:.]\s*)?(PASS|[A-HJ-T](?:1[0-9]|[1-9]))\b/gi;
    let found = 0;
    let m;
    while ((m = moveRegex.exec(body)) !== null) {
      found++;
      const colorHint = m[1] ? (m[1].toUpperCase() === 'W' ? WHITE : BLACK) : 0;
      const idx = parseCoord(m[2]);
      if (idx === null) return { ok: false, reason: 'bad-coord' };
      if (st.status === 'scoring') resumeFromScoring(st);
      if (colorHint && st.turn !== colorHint) st.turn = colorHint;
      const res = applyMoveIdx(st, idx);
      if (!res.ok) return { ok: false, reason: res.reason };
    }

    if (found === 0 && !posMatch) return { ok: false, reason: 'no-moves' };
    return { ok: true, state: st };
  }

  return {
    SIZE,
    CELLS,
    EMPTY,
    BLACK,
    WHITE,
    PASS,
    DEFAULT_RULE,
    DEFAULT_KOMI,
    KOMI_OPTIONS,
    HANDICAP_OPTIONS,
    COL_LABELS,
    STAR_COORDS,
    STAR_POINTS,
    NEIGHBORS,
    getHandicapPoints,
    inBounds,
    opponent,
    idxOf,
    rcOf,
    boardHash,
    formatCoord,
    parseCoord,
    toSgfCoord,
    fromSgfCoord,
    transformRC,
    transformIdx,
    transformBoard,
    getGroup,
    countLiberties,
    createState,
    cloneState,
    getIllegalReason,
    isLegalMove,
    getLegalMoves,
    computeAreaScore,
    applyMove,
    applyMoveIdx,
    undo,
    redo,
    jumpToPly,
    toggleDeadGroup,
    setDeadStonesMask,
    finalizeScore,
    resumeFromScoring,
    resign,
    encodePosition,
    decodePosition,
    exportSGF,
    importSGF,
    exportTextNotation,
    parseNotation
  };
}

const GoEngine = createGoEngine();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GoEngine;
}
