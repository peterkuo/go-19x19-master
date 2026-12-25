#!/usr/bin/env node
'use strict';

// Verifies go-19x19-master:
// 1. Sharded b20c256x2 manifest & SHA-256 integrity + exact KataGoNet loader check.
// 2. KataGo neural network L6 vs calibrated Lite L5 head-to-head + 100% determinism.
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createHash } from 'node:crypto';
import { createRequire } from 'node:module';

const require = createRequire(import.meta.url);
const E = require('../engine.js');
const Net = require('../vendor/katago/katago-net.js');
const AI = require('../ai.js');
const Lite = require('../lite-ai.js');

// 1. Verify sharded b20c256x2 integrity & loadability
const manifest = JSON.parse(readFileSync(new URL('../vendor/katago/b20c256/manifest.json', import.meta.url), 'utf8'));
const assembled = new Uint8Array(manifest.totalBytes);
let off = 0;
for (const sh of manifest.shards) {
  assert.ok(sh.bytes <= 12 * 1024 * 1024, `Shard ${sh.file} exceeds 12MB`);
  const chunk = readFileSync(new URL('../vendor/katago/b20c256/' + sh.file, import.meta.url));
  assert.equal(createHash('sha256').update(chunk).digest('hex'), sh.sha256, `SHA mismatch ${sh.file}`);
  assembled.set(chunk, off);
  off += chunk.byteLength;
}
assert.equal(createHash('sha256').update(assembled).digest('hex'), manifest.sha256, 'Total SHA mismatch');
assert.ok(Net.loadFromArrayBuffer(assembled.buffer, { id: 'b20c256', ...manifest.arch }));
console.log(`SHARD CHECK PASS: b20c256x2 (${(manifest.totalBytes / 1048576).toFixed(2)} MB, ${manifest.shards.length} shards, SHA-256 verified)`);

// 2. Load b6c96 for fast CPU Node.js head-to-head + determinism check
const b6Buf = readFileSync(new URL('../vendor/katago/kata1-b6c96.fp16.bin', import.meta.url));
Net.loadFromArrayBuffer(b6Buf.buffer.slice(b6Buf.byteOffset, b6Buf.byteOffset + b6Buf.byteLength), Net.B6C96_ARCH);

// Verify sensible 19x19 opening move & 5x determinism
const st0 = E.createState({ komi: 7.5 });
const t0 = performance.now();
const first = AI.chooseMove(st0, 6);
const evalMs = performance.now() - t0;
for (let k = 0; k < 4; k++) assert.equal(AI.chooseMove(st0, 6).idx, first.idx, 'L6 determinism');
console.log(`KATAGO 19x19 EVAL PASS: first move=${E.formatCoord(first.idx)}, winRate=${(first.winRate * 100).toFixed(1)}%, scoreLead=${first.scoreDiff}, CPU 1-eval=${evalMs.toFixed(1)}ms, 5x deterministic`);

// Head-to-head: KataGo L6 vs Lite L5 (4 games, 30 plies, alternating colors)
const OPENINGS = [['Q16', 'D4', 'Q4', 'D16'], ['Q16', 'D16', 'R4', 'D4']];
let wins = 0;
const games = Number(process.argv[2] || 4);
for (let g = 0; g < games; g++) {
  const st = E.createState({ komi: 7.5 });
  for (const c of OPENINGS[g % OPENINGS.length]) E.applyMoveIdx(st, E.parseCoord(c));
  const kgColor = g % 2 === 0 ? E.BLACK : E.WHITE;
  for (let p = 0; p < 24 && st.status === 'playing'; p++) {
    const mv = st.turn === kgColor ? AI.chooseMove(st, 6) : Lite.chooseMove(st, 5);
    if (!E.applyMoveIdx(st, mv.idx).ok) break;
  }
  const out = Net.evaluate(E, st);
  const kgLead = st.turn === kgColor ? out.scoreLead : -out.scoreLead;
  if (kgLead > 0) wins++;
}
console.log(`KATAGO L6 vs LITE L5: ${wins}/${games} (${((wins / games) * 100).toFixed(1)}%)`);
assert.ok(wins >= Math.ceil(games * 0.75), 'KataGo L6 should dominate Lite L5');
console.log('CALIBRATE MASTER PASS');
