#!/usr/bin/env node
'use strict';

// Parses official KataGo v8 .bin.gz (g170-b20c256x2-s5303129600-d1228401921) into
// sharded FP16 binaries (<= 12 MB/shard) with pre-folded BatchNorm + SHA-256 manifest.
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { gunzipSync } from 'node:zlib';
import { createHash } from 'node:crypto';
import { resolve, dirname } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const inPath = process.argv[2] || 'C:/Users/justc/.gemini/antigravity/brain/01544ec7-66cf-4e5f-b89f-39544697088c/scratch/kata1-b20c256x2.bin.gz';
const outDir = resolve(root, 'vendor/katago/b20c256');
mkdirSync(outDir, { recursive: true });

const f32Buf = new Float32Array(1);
const u32Buf = new Uint32Array(f32Buf.buffer);
function floatToHalf(val) {
  f32Buf[0] = val;
  const x = u32Buf[0];
  const sign = (x >>> 16) & 0x8000;
  let exp = ((x >>> 23) & 0xff) - 112;
  let mant = x & 0x007fffff;
  if (exp <= 0) {
    if (exp < -10) return sign;
    mant = (mant | 0x00800000) >>> (1 - exp);
    return sign | ((mant + 0x00001000) >>> 13);
  }
  if (exp >= 31) return sign | 0x7bff;
  return sign | (exp << 10) | ((mant + 0x00001000) >>> 13);
}

const raw = gunzipSync(readFileSync(inPath));
let off = 0;

function skipWs() {
  while (off < raw.length && (raw[off] === 32 || raw[off] === 10 || raw[off] === 13 || raw[off] === 9)) off++;
}
function nextStr() {
  skipWs();
  const start = off;
  while (off < raw.length && raw[off] !== 32 && raw[off] !== 10 && raw[off] !== 13 && raw[off] !== 9) off++;
  return raw.subarray(start, off).toString('utf8');
}
function nextInt() { return parseInt(nextStr(), 10); }
function nextFloat() { return parseFloat(nextStr()); }

function readFloats(n) {
  skipWs();
  // Check for @BIN@ binary float32 marker
  if (off + 5 <= raw.length && raw[off] === 64 && raw[off + 1] === 66 && raw[off + 2] === 73 && raw[off + 3] === 78 && raw[off + 4] === 64) {
    off += 5;
    const byteLen = n * 4;
    const arr = new Float32Array(n);
    const dv = new DataView(raw.buffer, raw.byteOffset + off, byteLen);
    for (let i = 0; i < n; i++) arr[i] = dv.getFloat32(i * 4, true);
    off += byteLen;
    return arr;
  }
  const arr = new Float32Array(n);
  for (let i = 0; i < n; i++) arr[i] = nextFloat();
  return arr;
}

function readConv() {
  const name = nextStr();
  const ky = nextInt(), kx = nextInt(), inC = nextInt(), outC = nextInt();
  const dy = nextInt(), dx = nextInt();
  const rawW = readFloats(ky * kx * inC * outC);
  // Transpose [ky, kx, inC, outC] -> [outC, inC, ky, kx]
  const w = new Float32Array(rawW.length);
  let p = 0;
  for (let y = 0; y < ky; y++) {
    for (let x = 0; x < kx; x++) {
      for (let ic = 0; ic < inC; ic++) {
        for (let oc = 0; oc < outC; oc++) {
          w[((oc * inC + ic) * ky + y) * kx + x] = rawW[p++];
        }
      }
    }
  }
  return { name, ky, kx, inC, outC, dy, dx, w };
}

function readMatMul() {
  const name = nextStr();
  const inC = nextInt(), outC = nextInt();
  const rawW = readFloats(inC * outC);
  // Transpose [inC, outC] -> [outC, inC]
  const w = new Float32Array(rawW.length);
  let p = 0;
  for (let ic = 0; ic < inC; ic++) {
    for (let oc = 0; oc < outC; oc++) {
      w[oc * inC + ic] = rawW[p++];
    }
  }
  return { name, inC, outC, w };
}

function readMatBias() {
  const name = nextStr();
  const c = nextInt();
  return { name, c, b: readFloats(c) };
}

function readBatchNorm() {
  const name = nextStr();
  const c = nextInt();
  const eps = nextFloat();
  const hasScale = nextInt();
  const hasBias = nextInt();
  const mean = readFloats(c);
  const variance = readFloats(c);
  const scale = hasScale ? readFloats(c) : new Float32Array(c).fill(1);
  const bias = hasBias ? readFloats(c) : new Float32Array(c).fill(0);
  const mul = new Float32Array(c);
  const add = new Float32Array(c);
  for (let i = 0; i < c; i++) {
    const invStd = 1 / Math.sqrt(variance[i] + eps);
    mul[i] = scale[i] * invStd;
    add[i] = bias[i] - mean[i] * mul[i];
  }
  return { name, c, mul, add };
}

function readActv() { return nextStr(); }

const modelName = nextStr();
const version = nextInt();
const numFeatures = nextInt();
const numGlobalFeatures = nextInt();
if (version !== 8) throw new Error(`Expected KataGo v8, got v${version}`);

const trunkTag = nextStr();
const numBlocks = nextInt();
const trunkC = nextInt();
const midC = nextInt();
const regC = nextInt();
const gpoolC = nextInt();
const headC = nextInt();

const tensors = [];
const push = arr => tensors.push(arr);

const conv1 = readConv();
const ginputw = readMatMul();
push(conv1.w);
push(ginputw.w);

const blockTypes = [];
for (let b = 0; b < numBlocks; b++) {
  const bType = nextStr();
  const bName = nextStr();
  blockTypes.push(bType === 'gpool_block' ? 'gpool' : 'ordinary');
  if (bType === 'ordinary_block') {
    const n1 = readBatchNorm(); readActv();
    const w1 = readConv();
    const n2 = readBatchNorm(); readActv();
    const w2 = readConv();
    push(n1.mul); push(n1.add); push(w1.w);
    push(n2.mul); push(n2.add); push(w2.w);
  } else if (bType === 'gpool_block') {
    const n1 = readBatchNorm(); readActv();
    const w1a = readConv();
    const w1b = readConv();
    const n1b = readBatchNorm(); readActv();
    const w1r = readMatMul();
    const n2 = readBatchNorm(); readActv();
    const w2 = readConv();
    push(n1.mul); push(n1.add);
    push(w1a.w); push(w1b.w);
    push(n1b.mul); push(n1b.add);
    push(w1r.w);
    push(n2.mul); push(n2.add);
    push(w2.w);
  } else {
    throw new Error(`Unsupported block type: ${bType}`);
  }
}

const trunkNorm = readBatchNorm(); readActv();
push(trunkNorm.mul); push(trunkNorm.add);

// Policy head
const pTag = nextStr();
const p1Conv = readConv();
const g1Conv = readConv();
const g1Norm = readBatchNorm(); readActv();
const matmulg2w = readMatMul();
const p1Norm = readBatchNorm(); readActv();
const p2Conv = readConv();
const matmulpass = readMatMul();
push(p1Conv.w); push(g1Conv.w);
push(g1Norm.mul); push(g1Norm.add);
push(matmulg2w.w);
push(p1Norm.mul); push(p1Norm.add);
push(p2Conv.w); push(matmulpass.w);

// Value head
const vTag = nextStr();
const v1Conv = readConv();
const v1Norm = readBatchNorm(); readActv();
const v2W = readMatMul();
const v2B = readMatBias(); readActv();
const v3W = readMatMul();
const v3B = readMatBias();
const sv3W = readMatMul();
const sv3B = readMatBias();
const vOwnW = readConv();
push(v1Conv.w);
push(v1Norm.mul); push(v1Norm.add);
push(v2W.w); push(v2B.b);
push(v3W.w); push(v3B.b);
push(sv3W.w); push(sv3B.b);
push(vOwnW.w);

skipWs();
console.log(`Parsed ${modelName}: v${version}, blocks=${numBlocks}, C=${trunkC}, regC=${regC}, gpoolC=${gpoolC}, pC=${p1Conv.outC}, v1C=${v1Conv.outC}, v2C=${v2W.outC}`);
console.log(`Bytes consumed: ${off}/${raw.length}`);
if (off !== raw.length) throw new Error(`Byte mismatch: ${off} vs ${raw.length}`);

let totalFloats = 0;
for (const arr of tensors) totalFloats += arr.length;
const outU16 = new Uint16Array(totalFloats);
let dstOff = 0;
for (const arr of tensors) {
  for (let i = 0; i < arr.length; i++) outU16[dstOff++] = floatToHalf(arr[i]);
}
const fullBuf = Buffer.from(outU16.buffer);
const totalSha256 = createHash('sha256').update(fullBuf).digest('hex');

// Split into <= 12 MB shards (far below GitHub 50MB warning & 100MB hard limit)
const SHARD_SIZE = 12 * 1024 * 1024;
const shards = [];
for (let s = 0; s * SHARD_SIZE < fullBuf.length; s++) {
  const start = s * SHARD_SIZE;
  const end = Math.min(fullBuf.length, start + SHARD_SIZE);
  const chunk = fullBuf.subarray(start, end);
  const file = `part${String(s).padStart(2, '0')}.bin`;
  writeFileSync(resolve(outDir, file), chunk);
  shards.push({
    file,
    bytes: chunk.length,
    sha256: createHash('sha256').update(chunk).digest('hex')
  });
}

const manifest = {
  id: 'b20c256',
  name: modelName,
  version,
  totalFloats,
  totalBytes: fullBuf.length,
  sha256: totalSha256,
  arch: {
    trunkC, regC, gpoolC,
    pC: p1Conv.outC,
    v1C: v1Conv.outC,
    v2C: v2W.outC,
    blocks: blockTypes
  },
  shards
};
writeFileSync(resolve(outDir, 'manifest.json'), JSON.stringify(manifest, null, 2) + '\n');
console.log(`Packed ${fullBuf.length} bytes (${(fullBuf.length / 1048576).toFixed(2)} MB) into ${shards.length} shards.`);
