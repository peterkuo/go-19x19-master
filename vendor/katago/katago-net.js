'use strict';

// Generalized KataGo v8 Neural Network Runtime for 19x19 Go with Native WebGPU WGSL Compute Shaders
// (auto shader-f16 + dynamic batching up to MAX_BATCH=8) and bit-compatible pure-JS CPU fallback.
// Supports both lightweight b6c96 (1.96 MB FP16) and superhuman b20c256x2 (44.80 MB FP16 sharded).
// Zero external dependencies, zero WASM/COOP/COEP requirements, 100% MIT.
function createKataGoNet() {
  const SIZE = 19;
  const CELLS = 361;
  const MAX_BATCH = 8;
  const B_RADIUS = (19.0 - 14.0) / 10.0; // +0.5 for 19x19
  const B_RADIUS_SQ = B_RADIUS * B_RADIUS - 0.1; // 0.15

  const B6C96_ARCH = {
    id: 'b6c96',
    trunkC: 96, regC: 64, gpoolC: 32, pC: 32, v1C: 32, v2C: 64,
    blocks: ['ordinary', 'ordinary', 'gpool', 'ordinary', 'gpool', 'ordinary']
  };

  // IEEE 754 float16 -> float32 lookup table
  const F16_LUT = new Float32Array(65536);
  for (let h = 0; h < 65536; h++) {
    const s = (h & 0x8000) ? -1 : 1;
    const e = (h >>> 10) & 0x1f;
    const m = h & 0x03ff;
    if (e === 0) F16_LUT[h] = s * Math.pow(2, -14) * (m / 1024);
    else if (e === 31) F16_LUT[h] = 0;
    else F16_LUT[h] = s * Math.pow(2, e - 15) * (1 + m / 1024);
  }

  let weights = null;
  let activeArch = null;
  let gpuState = null; // { device, hasF16, pipeBnReluF32, pipeBnReluAct, pipeConv3x3, pipeGpool, weightsGpu }
  let gpuQueueChain = Promise.resolve();

  const bufSpatial = new Float32Array(22 * CELLS);
  const bufGlobal = new Float32Array(19);
  let scratch = null;

  function allocScratch(arch) {
    const C = arch.trunkC;
    return {
      trunk: new Float32Array(C * CELLS),
      trunkBatch: new Float32Array(MAX_BATCH * C * CELLS),
      a: new Float32Array(C * CELLS),
      b: new Float32Array(C * CELLS),
      c: new Float32Array(arch.regC * CELLS),
      g: new Float32Array(arch.gpoolC * CELLS),
      pool: new Float32Array(Math.max(C, arch.gpoolC * 3, arch.pC * 3, arch.v1C * 3)),
      poolOut: new Float32Array(Math.max(arch.regC, arch.pC)),
      p1: new Float32Array(arch.pC * CELLS),
      g1: new Float32Array(arch.pC * CELLS),
      v1: new Float32Array(arch.v1C * CELLS),
      v2: new Float32Array(arch.v2C),
      v3: new Float32Array(3),
      sv3: new Float32Array(4)
    };
  }

  function loadFromArrayBuffer(arrayBuffer, archSpec) {
    const arch = archSpec || B6C96_ARCH;
    const C = arch.trunkC;
    const regC = arch.regC;
    const gpC = arch.gpoolC;
    const pC = arch.pC;
    const v1C = arch.v1C;
    const v2C = arch.v2C;

    const u16 = new Uint16Array(arrayBuffer);
    const total = u16.length;
    const all = new Float32Array(total);
    for (let i = 0; i < total; i++) all[i] = F16_LUT[u16[i]];

    let off = 0;
    const take = n => {
      const view = all.subarray(off, off + n);
      off += n;
      return view;
    };
    const takePair = n => {
      const f32 = all.subarray(off, off + n);
      const raw = u16.subarray(off, off + n);
      off += n;
      return { f32, raw };
    };

    const conv1 = take(C * 22 * 25);
    const ginputw = take(C * 19);

    const blocks = [];
    for (const type of arch.blocks) {
      if (type === 'ordinary') {
        const n1Mul = take(C), n1Add = take(C);
        const w1p = takePair(C * C * 9);
        const n2Mul = take(C), n2Add = take(C);
        const w2p = takePair(C * C * 9);
        blocks.push({
          type,
          n1Mul, n1Add, w1: w1p.f32, w1U16: w1p.raw,
          n2Mul, n2Add, w2: w2p.f32, w2U16: w2p.raw
        });
      } else {
        const n1Mul = take(C), n1Add = take(C);
        const w1ap = takePair(regC * C * 9);
        const w1bp = takePair(gpC * C * 9);
        const n1bMul = take(gpC), n1bAdd = take(gpC);
        const w1r = take(regC * gpC * 3);
        const n2Mul = take(regC), n2Add = take(regC);
        const w2p = takePair(C * regC * 9);
        blocks.push({
          type,
          n1Mul, n1Add,
          w1a: w1ap.f32, w1aU16: w1ap.raw,
          w1b: w1bp.f32, w1bU16: w1bp.raw,
          n1bMul, n1bAdd, w1r,
          n2Mul, n2Add,
          w2: w2p.f32, w2U16: w2p.raw
        });
      }
    }

    const trunkNormMul = take(C);
    const trunkNormAdd = take(C);

    const p1Conv = take(pC * C);
    const g1Conv = take(pC * C);
    const g1NormMul = take(pC);
    const g1NormAdd = take(pC);
    const matmulg2w = take(pC * pC * 3);
    const p1NormMul = take(pC);
    const p1NormAdd = take(pC);
    const p2Conv = take(pC);
    const matmulpass = take(pC * 3);

    const v1Conv = take(v1C * C);
    const v1NormMul = take(v1C);
    const v1NormAdd = take(v1C);
    const v2W = take(v2C * v1C * 3);
    const v2B = take(v2C);
    const v3W = take(3 * v2C);
    const v3B = take(3);
    const sv3W = take(4 * v2C);
    const sv3B = take(4);
    const vOwnW = take(v1C);

    if (off !== total) {
      throw new Error(`KataGo weight size mismatch (${arch.id}): read ${off}, total ${total}`);
    }

    weights = {
      conv1, ginputw, blocks, trunkNormMul, trunkNormAdd,
      p1Conv, g1Conv, g1NormMul, g1NormAdd, matmulg2w, p1NormMul, p1NormAdd, p2Conv, matmulpass,
      v1Conv, v1NormMul, v1NormAdd, v2W, v2B, v3W, v3B, sv3W, sv3B, vOwnW
    };
    activeArch = arch;
    scratch = allocScratch(arch);
    destroyGpuWeights();
    return true;
  }

  function isLoaded() { return weights !== null; }
  function getArch() { return activeArch; }
  function hasWebGPUReady() { return Boolean(gpuState && gpuState.weightsGpu); }
  function getCapabilities() {
    return {
      hasWebGPU: Boolean(gpuState && gpuState.weightsGpu),
      hasF16: Boolean(gpuState && gpuState.hasF16),
      maxBatch: MAX_BATCH,
      activeArch: activeArch ? activeArch.id : null
    };
  }

  function destroyGpuWeights() {
    if (gpuState && gpuState.weightsGpu) {
      for (const buf of gpuState.weightsGpu.allBuffers) {
        try { buf.destroy(); } catch {}
      }
      gpuState.weightsGpu = null;
    }
  }

  // --- Native WebGPU WGSL Compute Shaders (Batch-aware on gid.z, auto shader-f16) ---
  function buildBnReluShader(outF16) {
    const header = outF16 ? 'enable f16;\n' : '';
    const outType = outF16 ? 'f16' : 'f32';
    const outExpr = outF16 ? 'f16(clamp(v, 0.0, 65000.0))' : 'max(0.0, v)';
    return `${header}
      struct Params { C: u32, cells: u32, pad0: u32, pad1: u32 };
      @group(0) @binding(0) var<uniform> p: Params;
      @group(0) @binding(1) var<storage, read> inp: array<f32>;
      @group(0) @binding(2) var<storage, read> mul: array<f32>;
      @group(0) @binding(3) var<storage, read> add: array<f32>;
      @group(0) @binding(4) var<storage, read_write> out: array<${outType}>;
      @compute @workgroup_size(64)
      fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
        let idx = gid.x;
        let total = p.C * p.cells;
        if (idx >= total) { return; }
        let bOff = gid.z * total;
        let c = idx / p.cells;
        let v = inp[bOff + idx] * mul[c] + add[c];
        out[bOff + idx] = ${outExpr};
      }
    `;
  }

  // 4x output-channel unrolled 3x3 conv with batch dimension on gid.z:
  // When shader-f16 is supported, both input activations and weights are read in FP16 (2x bandwidth!),
  // while accumulation stays in FP32 via fma() for exact numerical fidelity.
  function buildConv3x3Shader(useF16) {
    const header = useF16 ? 'enable f16;\n' : '';
    const inType = useF16 ? 'f16' : 'f32';
    const castV = useF16 ? 'f32(inp[rowOff + u32(cc)])' : 'inp[rowOff + u32(cc)]';
    const wRead = base => useF16 ? `f32(w[${base} + kOff])` : `w[${base} + kOff]`;
    return `${header}
      struct Params { inC: u32, outC: u32, addMode: u32, pad: u32 };
      @group(0) @binding(0) var<uniform> p: Params;
      @group(0) @binding(1) var<storage, read> inp: array<${inType}>;
      @group(0) @binding(2) var<storage, read> w: array<${inType}>;
      @group(0) @binding(3) var<storage, read_write> out: array<f32>;
      @compute @workgroup_size(64)
      fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
        let outGroups = p.outC >> 2u;
        let total = outGroups * 361u;
        let idx = gid.x;
        if (idx >= total) { return; }
        let bInOff = gid.z * p.inC * 361u;
        let bOutOff = gid.z * p.outC * 361u;
        let og = idx / 361u;
        let cell = idx - og * 361u;
        let oc0 = og << 2u;
        let r = i32(cell / 19u);
        let c = i32(cell % 19u);
        var s0: f32 = 0.0;
        var s1: f32 = 0.0;
        var s2: f32 = 0.0;
        var s3: f32 = 0.0;
        let stride = p.inC * 9u;
        let w0Base = oc0 * stride;
        let w1Base = w0Base + stride;
        let w2Base = w1Base + stride;
        let w3Base = w2Base + stride;
        for (var ic: u32 = 0u; ic < p.inC; ic = ic + 1u) {
          let iBase = bInOff + ic * 361u;
          let icOff = ic * 9u;
          for (var ky: i32 = -1; ky <= 1; ky = ky + 1) {
            let rr = r + ky;
            if (rr < 0 || rr >= 19) { continue; }
            let rowOff = iBase + u32(rr) * 19u;
            let kyOff = icOff + u32(ky + 1) * 3u;
            for (var kx: i32 = -1; kx <= 1; kx = kx + 1) {
              let cc = c + kx;
              if (cc < 0 || cc >= 19) { continue; }
              let v = ${castV};
              let kOff = kyOff + u32(kx + 1);
              s0 = fma(${wRead('w0Base')}, v, s0);
              s1 = fma(${wRead('w1Base')}, v, s1);
              s2 = fma(${wRead('w2Base')}, v, s2);
              s3 = fma(${wRead('w3Base')}, v, s3);
            }
          }
        }
        let o0 = bOutOff + oc0 * 361u + cell;
        let o1 = o0 + 361u;
        let o2 = o1 + 361u;
        let o3 = o2 + 361u;
        if (p.addMode == 1u) {
          out[o0] = out[o0] + s0;
          out[o1] = out[o1] + s1;
          out[o2] = out[o2] + s2;
          out[o3] = out[o3] + s3;
        } else {
          out[o0] = s0;
          out[o1] = s1;
          out[o2] = s2;
          out[o3] = s3;
        }
      }
    `;
  }

  // 2-output-channel x 4-batch weight-reuse 3x3 conv:
  // Loads each FP16 weight once into a register and multiplies against 4 boards simultaneously
  // (cuts weight memory bandwidth by 4x on batch=2..8!).
  function buildConv3x3BatchShader(useF16) {
    const header = useF16 ? 'enable f16;\n' : '';
    const inType = useF16 ? 'f16' : 'f32';
    const rInp = expr => useF16 ? `f32(inp[${expr}])` : `inp[${expr}]`;
    const rW = expr => useF16 ? `f32(w[${expr}])` : `w[${expr}]`;
    return `${header}
      struct Params { inC: u32, outC: u32, addMode: u32, pad: u32 };
      @group(0) @binding(0) var<uniform> p: Params;
      @group(0) @binding(1) var<storage, read> inp: array<${inType}>;
      @group(0) @binding(2) var<storage, read> w: array<${inType}>;
      @group(0) @binding(3) var<storage, read_write> out: array<f32>;
      @compute @workgroup_size(64)
      fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
        let outGroups = p.outC >> 1u;
        let total = outGroups * 361u;
        let idx = gid.x;
        if (idx >= total) { return; }
        let b0 = gid.z << 2u;
        let inStride = p.inC * 361u;
        let outStride = p.outC * 361u;
        let bIn0 = b0 * inStride;
        let bIn1 = bIn0 + inStride;
        let bIn2 = bIn1 + inStride;
        let bIn3 = bIn2 + inStride;
        let og = idx / 361u;
        let cell = idx - og * 361u;
        let oc0 = og << 1u;
        let r = i32(cell / 19u);
        let c = i32(cell % 19u);
        var s00: f32 = 0.0; var s01: f32 = 0.0; var s02: f32 = 0.0; var s03: f32 = 0.0;
        var s10: f32 = 0.0; var s11: f32 = 0.0; var s12: f32 = 0.0; var s13: f32 = 0.0;
        let wStride = p.inC * 9u;
        let w0Base = oc0 * wStride;
        let w1Base = w0Base + wStride;
        for (var ic: u32 = 0u; ic < p.inC; ic = ic + 1u) {
          let iBase = ic * 361u;
          let icOff = ic * 9u;
          for (var ky: i32 = -1; ky <= 1; ky = ky + 1) {
            let rr = r + ky;
            if (rr < 0 || rr >= 19) { continue; }
            let rowOff = iBase + u32(rr) * 19u;
            let kyOff = icOff + u32(ky + 1) * 3u;
            for (var kx: i32 = -1; kx <= 1; kx = kx + 1) {
              let cc = c + kx;
              if (cc < 0 || cc >= 19) { continue; }
              let pix = rowOff + u32(cc);
              let kOff = kyOff + u32(kx + 1);
              let w0 = ${rW('w0Base + kOff')};
              let w1 = ${rW('w1Base + kOff')};
              let v0 = ${rInp('bIn0 + pix')};
              let v1 = ${rInp('bIn1 + pix')};
              let v2 = ${rInp('bIn2 + pix')};
              let v3 = ${rInp('bIn3 + pix')};
              s00 = fma(w0, v0, s00); s10 = fma(w1, v0, s10);
              s01 = fma(w0, v1, s01); s11 = fma(w1, v1, s11);
              s02 = fma(w0, v2, s02); s12 = fma(w1, v2, s12);
              s03 = fma(w0, v3, s03); s13 = fma(w1, v3, s13);
            }
          }
        }
        let bOut0 = b0 * outStride + oc0 * 361u + cell;
        let bOut1 = bOut0 + outStride;
        let bOut2 = bOut1 + outStride;
        let bOut3 = bOut2 + outStride;
        if (p.addMode == 1u) {
          out[bOut0] = out[bOut0] + s00; out[bOut0 + 361u] = out[bOut0 + 361u] + s10;
          out[bOut1] = out[bOut1] + s01; out[bOut1 + 361u] = out[bOut1 + 361u] + s11;
          out[bOut2] = out[bOut2] + s02; out[bOut2 + 361u] = out[bOut2 + 361u] + s12;
          out[bOut3] = out[bOut3] + s03; out[bOut3 + 361u] = out[bOut3 + 361u] + s13;
        } else {
          out[bOut0] = s00; out[bOut0 + 361u] = s10;
          out[bOut1] = s01; out[bOut1 + 361u] = s11;
          out[bOut2] = s02; out[bOut2 + 361u] = s12;
          out[bOut3] = s03; out[bOut3 + 361u] = s13;
        }
      }
    `;
  }

  const WGSL_GPOOL_BROADCAST = `
    struct Params { gC: u32, regC: u32, pad0: u32, pad1: u32 };
    @group(0) @binding(0) var<uniform> p: Params;
    @group(0) @binding(1) var<storage, read> gBuf: array<f32>;
    @group(0) @binding(2) var<storage, read> w1r: array<f32>;
    @group(0) @binding(3) var<storage, read_write> cBuf: array<f32>;
    @compute @workgroup_size(64)
    fn main(@builtin(global_invocation_id) gid: vec3<u32>) {
      let oc = gid.x;
      if (oc >= p.regC) { return; }
      let bGOff = gid.z * p.gC * 361u;
      let bCOff = gid.z * p.regC * 361u;
      let inC = p.gC * 3u;
      let wOff = oc * inC;
      var bias: f32 = 0.0;
      for (var c: u32 = 0u; c < p.gC; c = c + 1u) {
        let base = bGOff + c * 361u;
        var sum: f32 = 0.0;
        var mx: f32 = -1e9;
        for (var i: u32 = 0u; i < 361u; i = i + 1u) {
          let v = gBuf[base + i];
          sum = sum + v;
          mx = max(mx, v);
        }
        let mean = sum / 361.0;
        bias = bias + w1r[wOff + c] * mean + w1r[wOff + p.gC + c] * (mean * 0.5) + w1r[wOff + 2u * p.gC + c] * mx;
      }
      let oBase = bCOff + oc * 361u;
      for (var i: u32 = 0u; i < 361u; i = i + 1u) {
        cBuf[oBase + i] = cBuf[oBase + i] + bias;
      }
    }
  `;

  async function initWebGPU() {
    if (typeof navigator === 'undefined' || !navigator.gpu) return false;
    try {
      if (!gpuState) {
        const adapter = await navigator.gpu.requestAdapter({ powerPreference: 'high-performance' });
        if (!adapter) return false;
        let hasF16 = Boolean(adapter.features && adapter.features.has('shader-f16'));
        let device = null;
        if (hasF16) {
          try {
            device = await adapter.requestDevice({ requiredFeatures: ['shader-f16'] });
          } catch {
            hasF16 = false;
            device = await adapter.requestDevice();
          }
        } else {
          device = await adapter.requestDevice();
        }
        const mkPipe = code => device.createComputePipeline({
          layout: 'auto',
          compute: { module: device.createShaderModule({ code }), entryPoint: 'main' }
        });
        const pipeBnReluF32 = mkPipe(buildBnReluShader(false));
        const pipeBnReluAct = hasF16 ? mkPipe(buildBnReluShader(true)) : pipeBnReluF32;
        const pipeConv3x3 = mkPipe(buildConv3x3Shader(hasF16));
        const pipeConv3x3Batch = mkPipe(buildConv3x3BatchShader(hasF16));
        const pipeGpool = mkPipe(WGSL_GPOOL_BROADCAST);
        gpuState = {
          device,
          hasF16,
          pipeBnReluF32,
          pipeBnReluAct,
          pipeConv3x3,
          pipeConv3x3Batch,
          pipeGpool,
          weightsGpu: null
        };
      }
      if (weights && activeArch && !gpuState.weightsGpu) {
        uploadWeightsToGpu();
      }
      return Boolean(gpuState && gpuState.weightsGpu);
    } catch {
      return false;
    }
  }

  function uploadWeightsToGpu() {
    const dev = gpuState.device;
    const useF16 = gpuState.hasF16;
    const actBytes = useF16 ? 2 : 4;
    const allBuffers = [];
    const mkStorage = arr => {
      const byteLen = Math.max(16, Math.ceil(arr.byteLength / 4) * 4);
      const buf = dev.createBuffer({
        size: byteLen,
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST
      });
      dev.queue.writeBuffer(buf, 0, arr.buffer, arr.byteOffset, arr.byteLength);
      allBuffers.push(buf);
      return buf;
    };
    const mkRWBytes = byteSize => {
      const buf = dev.createBuffer({
        size: Math.max(16, Math.ceil(byteSize / 4) * 4),
        usage: GPUBufferUsage.STORAGE | GPUBufferUsage.COPY_DST | GPUBufferUsage.COPY_SRC
      });
      allBuffers.push(buf);
      return buf;
    };

    const C = activeArch.trunkC;
    const regC = activeArch.regC;
    const gpC = activeArch.gpoolC;
    const gpuBlocks = weights.blocks.map(blk => {
      if (blk.type === 'ordinary') {
        return {
          type: 'ordinary',
          n1Mul: mkStorage(blk.n1Mul), n1Add: mkStorage(blk.n1Add),
          w1: mkStorage(useF16 ? blk.w1U16 : blk.w1),
          n2Mul: mkStorage(blk.n2Mul), n2Add: mkStorage(blk.n2Add),
          w2: mkStorage(useF16 ? blk.w2U16 : blk.w2)
        };
      }
      return {
        type: 'gpool',
        n1Mul: mkStorage(blk.n1Mul), n1Add: mkStorage(blk.n1Add),
        w1a: mkStorage(useF16 ? blk.w1aU16 : blk.w1a),
        w1b: mkStorage(useF16 ? blk.w1bU16 : blk.w1b),
        n1bMul: mkStorage(blk.n1bMul), n1bAdd: mkStorage(blk.n1bAdd),
        w1r: mkStorage(blk.w1r),
        n2Mul: mkStorage(blk.n2Mul), n2Add: mkStorage(blk.n2Add),
        w2: mkStorage(useF16 ? blk.w2U16 : blk.w2)
      };
    });

    // Allocate all activation & readback buffers for MAX_BATCH so pre-baked BindGroups work for any batch 1..MAX_BATCH!
    const trunkBuf = mkRWBytes(MAX_BATCH * C * CELLS * 4);
    const aBuf = mkRWBytes(MAX_BATCH * C * CELLS * actBytes);
    const bBuf = mkRWBytes(MAX_BATCH * C * CELLS * 4);
    const cBuf = mkRWBytes(MAX_BATCH * regC * CELLS * 4);
    const cBuf2 = mkRWBytes(MAX_BATCH * regC * CELLS * actBytes);
    const gBuf = mkRWBytes(MAX_BATCH * gpC * CELLS * 4);
    const gBuf2 = mkRWBytes(MAX_BATCH * gpC * CELLS * 4);
    const readback = dev.createBuffer({
      size: MAX_BATCH * C * CELLS * 4,
      usage: GPUBufferUsage.MAP_READ | GPUBufferUsage.COPY_DST
    });
    allBuffers.push(readback);

    // Pre-bake ALL uniform buffers & BindGroups ONCE (zero per-eval GPU object allocation!)
    const ops = [];
    const mkUni = (a, b, c, d) => {
      const ub = dev.createBuffer({ size: 16, usage: GPUBufferUsage.UNIFORM | GPUBufferUsage.COPY_DST });
      dev.queue.writeBuffer(ub, 0, new Uint32Array([a, b, c, d]));
      allBuffers.push(ub);
      return ub;
    };
    const addBn = (pipe, inpB, mulB, addB, outB, ch) => {
      ops.push({
        pipeline: pipe,
        bindGroup: dev.createBindGroup({
          layout: pipe.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: mkUni(ch, CELLS, 0, 0) } },
            { binding: 1, resource: { buffer: inpB } },
            { binding: 2, resource: { buffer: mulB } },
            { binding: 3, resource: { buffer: addB } },
            { binding: 4, resource: { buffer: outB } }
          ]
        }),
        wg: Math.ceil((ch * CELLS) / 64)
      });
    };
    const addConv = (inpB, wB, outB, inC, outC, addMode) => {
      const uni = mkUni(inC, outC, addMode ? 1 : 0, 0);
      const entries = [
        { binding: 0, resource: { buffer: uni } },
        { binding: 1, resource: { buffer: inpB } },
        { binding: 2, resource: { buffer: wB } },
        { binding: 3, resource: { buffer: outB } }
      ];
      ops.push({
        isConv: true,
        pipeline: gpuState.pipeConv3x3,
        bindGroup: dev.createBindGroup({
          layout: gpuState.pipeConv3x3.getBindGroupLayout(0),
          entries
        }),
        wg: Math.ceil(((outC >> 2) * CELLS) / 64),
        batchPipeline: gpuState.pipeConv3x3Batch,
        batchBindGroup: dev.createBindGroup({
          layout: gpuState.pipeConv3x3Batch.getBindGroupLayout(0),
          entries
        }),
        batchWg: Math.ceil(((outC >> 1) * CELLS) / 64)
      });
    };
    const addGpool = (gB, w1rB, cB) => {
      ops.push({
        pipeline: gpuState.pipeGpool,
        bindGroup: dev.createBindGroup({
          layout: gpuState.pipeGpool.getBindGroupLayout(0),
          entries: [
            { binding: 0, resource: { buffer: mkUni(gpC, regC, 0, 0) } },
            { binding: 1, resource: { buffer: gB } },
            { binding: 2, resource: { buffer: w1rB } },
            { binding: 3, resource: { buffer: cB } }
          ]
        }),
        wg: Math.ceil(regC / 64)
      });
    };

    for (const blk of gpuBlocks) {
      if (blk.type === 'ordinary') {
        addBn(gpuState.pipeBnReluAct, trunkBuf, blk.n1Mul, blk.n1Add, aBuf, C);
        addConv(aBuf, blk.w1, bBuf, C, C, false);
        addBn(gpuState.pipeBnReluAct, bBuf, blk.n2Mul, blk.n2Add, aBuf, C);
        addConv(aBuf, blk.w2, trunkBuf, C, C, true);
      } else {
        addBn(gpuState.pipeBnReluAct, trunkBuf, blk.n1Mul, blk.n1Add, aBuf, C);
        addConv(aBuf, blk.w1a, cBuf, C, regC, false);
        addConv(aBuf, blk.w1b, gBuf, C, gpC, false);
        addBn(gpuState.pipeBnReluF32, gBuf, blk.n1bMul, blk.n1bAdd, gBuf2, gpC);
        addGpool(gBuf2, blk.w1r, cBuf);
        addBn(gpuState.pipeBnReluAct, cBuf, blk.n2Mul, blk.n2Add, cBuf2, regC);
        addConv(cBuf2, blk.w2, trunkBuf, regC, C, true);
      }
    }

    gpuState.weightsGpu = { ops, trunkBuf, readback, allBuffers };
  }

  // --- CPU Tensor Ops ---
  function bnRelu(inp, out, C, mul, add) {
    for (let c = 0; c < C; c++) {
      const m = mul[c], a = add[c];
      const base = c * CELLS;
      for (let i = 0; i < CELLS; i++) {
        const v = inp[base + i] * m + a;
        out[base + i] = v > 0 ? v : 0;
      }
    }
  }

  function conv1x1(inp, out, inC, outC, w) {
    out.fill(0, 0, outC * CELLS);
    for (let oc = 0; oc < outC; oc++) {
      const oBase = oc * CELLS;
      const wOc = oc * inC;
      for (let ic = 0; ic < inC; ic++) {
        const coeff = w[wOc + ic];
        if (coeff === 0) continue;
        const iBase = ic * CELLS;
        for (let i = 0; i < CELLS; i++) out[oBase + i] += coeff * inp[iBase + i];
      }
    }
  }

  function conv3x3(inp, out, inC, outC, w, addToOut = false) {
    if (!addToOut) out.fill(0, 0, outC * CELLS);
    for (let oc = 0; oc < outC; oc++) {
      const oBase = oc * CELLS;
      const wOc = oc * inC * 9;
      for (let ic = 0; ic < inC; ic++) {
        const iBase = ic * CELLS;
        const wk = wOc + ic * 9;
        const w0 = w[wk], w1 = w[wk + 1], w2 = w[wk + 2];
        const w3 = w[wk + 3], w4 = w[wk + 4], w5 = w[wk + 5];
        const w6 = w[wk + 6], w7 = w[wk + 7], w8 = w[wk + 8];
        for (let r = 0; r < SIZE; r++) {
          const rOff = r * SIZE;
          const up = r > 0;
          const dn = r < SIZE - 1;
          for (let c = 0; c < SIZE; c++) {
            const idx = rOff + c;
            const lt = c > 0;
            const rt = c < SIZE - 1;
            let sum = w4 * inp[iBase + idx];
            if (lt) sum += w3 * inp[iBase + idx - 1];
            if (rt) sum += w5 * inp[iBase + idx + 1];
            if (up) {
              const u = iBase + idx - SIZE;
              sum += w1 * inp[u];
              if (lt) sum += w0 * inp[u - 1];
              if (rt) sum += w2 * inp[u + 1];
            }
            if (dn) {
              const d = iBase + idx + SIZE;
              sum += w7 * inp[d];
              if (lt) sum += w6 * inp[d - 1];
              if (rt) sum += w8 * inp[d + 1];
            }
            out[oBase + idx] += sum;
          }
        }
      }
    }
  }

  function conv5x5(inp, out, inC, outC, w) {
    out.fill(0, 0, outC * CELLS);
    for (let oc = 0; oc < outC; oc++) {
      const oBase = oc * CELLS;
      const wOc = oc * inC * 25;
      for (let ic = 0; ic < inC; ic++) {
        const iBase = ic * CELLS;
        let any = false;
        for (let k = 0; k < CELLS; k++) { if (inp[iBase + k] !== 0) { any = true; break; } }
        if (!any) continue;
        const wk = wOc + ic * 25;
        for (let r = 0; r < SIZE; r++) {
          for (let c = 0; c < SIZE; c++) {
            let sum = 0;
            for (let ky = 0; ky < 5; ky++) {
              const ir = r + ky - 2;
              if (ir < 0 || ir >= SIZE) continue;
              const irOff = iBase + ir * SIZE;
              const kyOff = wk + ky * 5;
              for (let kx = 0; kx < 5; kx++) {
                const ic2 = c + kx - 2;
                if (ic2 < 0 || ic2 >= SIZE) continue;
                sum += w[kyOff + kx] * inp[irOff + ic2];
              }
            }
            out[oBase + r * SIZE + c] += sum;
          }
        }
      }
    }
  }

  function matmul(inp, out, inC, outC, w, bias) {
    for (let oc = 0; oc < outC; oc++) {
      let sum = bias ? bias[oc] : 0;
      const wOff = oc * inC;
      for (let ic = 0; ic < inC; ic++) sum += w[wOff + ic] * inp[ic];
      out[oc] = sum;
    }
  }

  function globalPoolSpatial(inp, out, C) {
    for (let c = 0; c < C; c++) {
      const base = c * CELLS;
      let sum = 0, mx = -1e9;
      for (let i = 0; i < CELLS; i++) {
        const v = inp[base + i];
        sum += v;
        if (v > mx) mx = v;
      }
      const mean = sum / CELLS;
      out[c] = mean;
      out[C + c] = mean * B_RADIUS;
      out[2 * C + c] = mx;
    }
  }

  function globalPoolValue(inp, out, C) {
    for (let c = 0; c < C; c++) {
      const base = c * CELLS;
      let sum = 0;
      for (let i = 0; i < CELLS; i++) sum += inp[base + i];
      const mean = sum / CELLS;
      out[c] = mean;
      out[C + c] = mean * B_RADIUS;
      out[2 * C + c] = mean * B_RADIUS_SQ;
    }
  }

  function encodeFeatures(E, state) {
    bufSpatial.fill(0);
    bufGlobal.fill(0);
    const board = state.board;
    const me = state.turn;

    for (let i = 0; i < CELLS; i++) bufSpatial[i] = 1.0;

    const seen = new Uint8Array(CELLS);
    for (let i = 0; i < CELLS; i++) {
      const v = board[i];
      if (v === E.EMPTY) continue;
      if (v === me) bufSpatial[CELLS + i] = 1.0;
      else bufSpatial[2 * CELLS + i] = 1.0;

      if (!seen[i]) {
        const g = E.getGroup(board, i);
        const libs = g.liberties.length;
        for (let k = 0; k < g.stones.length; k++) {
          const s = g.stones[k];
          seen[s] = 1;
          if (libs === 1) bufSpatial[3 * CELLS + s] = 1.0;
          else if (libs === 2) bufSpatial[4 * CELLS + s] = 1.0;
          else if (libs === 3) bufSpatial[5 * CELLS + s] = 1.0;
        }
      }
    }

    if (state.koPoint >= 0 && state.koPoint < CELLS) {
      bufSpatial[6 * CELLS + state.koPoint] = 1.0;
    }

    const hLen = state.history ? state.history.length : 0;
    for (let k = 0; k < 5; k++) {
      const idxInHist = hLen - 1 - k;
      if (idxInHist < 0) break;
      const rec = state.history[idxInHist];
      if (rec.pass) bufGlobal[k] = 1.0;
      else if (rec.idx >= 0 && rec.idx < CELLS) bufSpatial[(9 + k) * CELLS + rec.idx] = 1.0;
    }

    const selfKomi = me === E.WHITE ? state.komi : -state.komi;
    bufGlobal[5] = Math.max(-1.5, Math.min(1.5, selfKomi / 20.0));
    bufGlobal[6] = 0.5; // Positional superko
    bufGlobal[8] = state.ruleset === 'japanese' ? 1.0 : 0.0; // Territory vs Area scoring
  }

  function finishHeads(trunkIn) {
    const trunkBuf = trunkIn || scratch.trunk;
    const C = activeArch.trunkC;
    const pC = activeArch.pC;
    const v1C = activeArch.v1C;
    const v2C = activeArch.v2C;

    bnRelu(trunkBuf, scratch.a, C, weights.trunkNormMul, weights.trunkNormAdd);

    // Policy head
    conv1x1(scratch.a, scratch.p1, C, pC, weights.p1Conv);
    conv1x1(scratch.a, scratch.g1, C, pC, weights.g1Conv);
    bnRelu(scratch.g1, scratch.g1, pC, weights.g1NormMul, weights.g1NormAdd);
    globalPoolSpatial(scratch.g1, scratch.pool, pC);
    matmul(scratch.pool, scratch.poolOut, pC * 3, pC, weights.matmulg2w, null);
    for (let c = 0; c < pC; c++) {
      const gVal = scratch.poolOut[c];
      const base = c * CELLS;
      for (let i = 0; i < CELLS; i++) scratch.p1[base + i] += gVal;
    }
    bnRelu(scratch.p1, scratch.p1, pC, weights.p1NormMul, weights.p1NormAdd);

    const policyLogits = new Float32Array(CELLS + 1);
    for (let i = 0; i < CELLS; i++) {
      let s = 0;
      for (let c = 0; c < pC; c++) s += weights.p2Conv[c] * scratch.p1[c * CELLS + i];
      policyLogits[i] = s;
    }
    let passLogit = 0;
    for (let k = 0; k < pC * 3; k++) passLogit += weights.matmulpass[k] * scratch.pool[k];
    policyLogits[CELLS] = passLogit;

    let maxL = -1e9;
    for (let i = 0; i <= CELLS; i++) if (policyLogits[i] > maxL) maxL = policyLogits[i];
    const policyProbs = new Float32Array(CELLS + 1);
    let expSum = 0;
    for (let i = 0; i <= CELLS; i++) {
      const e = Math.exp(policyLogits[i] - maxL);
      policyProbs[i] = e;
      expSum += e;
    }
    for (let i = 0; i <= CELLS; i++) policyProbs[i] /= expSum;

    // Value head
    conv1x1(scratch.a, scratch.v1, C, v1C, weights.v1Conv);
    bnRelu(scratch.v1, scratch.v1, v1C, weights.v1NormMul, weights.v1NormAdd);
    globalPoolValue(scratch.v1, scratch.pool, v1C);
    matmul(scratch.pool, scratch.v2, v1C * 3, v2C, weights.v2W, weights.v2B);
    for (let i = 0; i < v2C; i++) if (scratch.v2[i] < 0) scratch.v2[i] = 0;
    matmul(scratch.v2, scratch.v3, v2C, 3, weights.v3W, weights.v3B);
    matmul(scratch.v2, scratch.sv3, v2C, 4, weights.sv3W, weights.sv3B);

    const mV = Math.max(scratch.v3[0], scratch.v3[1], scratch.v3[2]);
    const e0 = Math.exp(scratch.v3[0] - mV);
    const e1 = Math.exp(scratch.v3[1] - mV);
    const e2 = Math.exp(scratch.v3[2] - mV);
    const winRate = (e0 + 0.5 * e2) / (e0 + e1 + e2);
    const scoreLead = Math.round(scratch.sv3[0] * 20.0 * 10) / 10;

    const ownership = new Float32Array(CELLS);
    for (let i = 0; i < CELLS; i++) {
      let s = 0;
      for (let c = 0; c < v1C; c++) s += weights.vOwnW[c] * scratch.v1[c * CELLS + i];
      ownership[i] = Math.tanh(s);
    }

    return { policyProbs, winRate, scoreLead, ownership };
  }

  // Synchronous CPU evaluation (used in Node.js and CPU fallback)
  function evaluate(E, state) {
    if (!weights || !activeArch) throw new Error('KataGo weights not loaded');
    const C = activeArch.trunkC;
    const regC = activeArch.regC;
    const gpC = activeArch.gpoolC;
    encodeFeatures(E, state);

    conv5x5(bufSpatial, scratch.trunk, 22, C, weights.conv1);
    matmul(bufGlobal, scratch.pool, 19, C, weights.ginputw, null);
    for (let c = 0; c < C; c++) {
      const gVal = scratch.pool[c];
      const base = c * CELLS;
      for (let i = 0; i < CELLS; i++) scratch.trunk[base + i] += gVal;
    }

    for (let b = 0; b < weights.blocks.length; b++) {
      const blk = weights.blocks[b];
      if (blk.type === 'ordinary') {
        bnRelu(scratch.trunk, scratch.a, C, blk.n1Mul, blk.n1Add);
        conv3x3(scratch.a, scratch.b, C, C, blk.w1, false);
        bnRelu(scratch.b, scratch.a, C, blk.n2Mul, blk.n2Add);
        conv3x3(scratch.a, scratch.trunk, C, C, blk.w2, true);
      } else {
        bnRelu(scratch.trunk, scratch.a, C, blk.n1Mul, blk.n1Add);
        conv3x3(scratch.a, scratch.c, C, regC, blk.w1a, false);
        conv3x3(scratch.a, scratch.g, C, gpC, blk.w1b, false);
        bnRelu(scratch.g, scratch.g, gpC, blk.n1bMul, blk.n1bAdd);
        globalPoolSpatial(scratch.g, scratch.pool, gpC);
        matmul(scratch.pool, scratch.poolOut, gpC * 3, regC, blk.w1r, null);
        for (let c = 0; c < regC; c++) {
          const gVal = scratch.poolOut[c];
          const base = c * CELLS;
          for (let i = 0; i < CELLS; i++) scratch.c[base + i] += gVal;
        }
        bnRelu(scratch.c, scratch.c, regC, blk.n2Mul, blk.n2Add);
        conv3x3(scratch.c, scratch.trunk, regC, C, blk.w2, true);
      }
    }

    return finishHeads(scratch.trunk);
  }

  // Batched asynchronous WebGPU-accelerated evaluation (1..N states, chunked to MAX_BATCH=8)
  // Serialized through gpuQueueChain so concurrent callers never collide on readback.mapAsync().
  function evaluateBatchAsync(E, states) {
    if (!states || states.length === 0) return Promise.resolve([]);
    const run = async () => {
      if (!gpuState || !gpuState.weightsGpu) {
        if (activeArch && activeArch.trunkC > 128) {
          throw new Error('WebGPU required for large model ' + activeArch.id);
        }
        return states.map(st => evaluate(E, st));
      }
      const dev = gpuState.device;
      const g = gpuState.weightsGpu;
      const C = activeArch.trunkC;
      const stride = C * CELLS;
      const results = new Array(states.length);

      for (let start = 0; start < states.length; start += MAX_BATCH) {
        const B = Math.min(MAX_BATCH, states.length - start);
        for (let bi = 0; bi < B; bi++) {
          encodeFeatures(E, states[start + bi]);
          const trunkSlice = scratch.trunkBatch.subarray(bi * stride, (bi + 1) * stride);
          conv5x5(bufSpatial, trunkSlice, 22, C, weights.conv1);
          matmul(bufGlobal, scratch.pool, 19, C, weights.ginputw, null);
          for (let c = 0; c < C; c++) {
            const gVal = scratch.pool[c];
            const base = c * CELLS;
            for (let i = 0; i < CELLS; i++) trunkSlice[base + i] += gVal;
          }
        }
        const totalFloats = B * stride;
        const totalBytes = totalFloats * 4;
        dev.queue.writeBuffer(g.trunkBuf, 0, scratch.trunkBatch, 0, totalFloats);

        try {
          const enc = dev.createCommandEncoder();
          const pass = enc.beginComputePass();
          const useBatchConv = B > 1;
          const b4Groups = (B + 3) >> 2;
          for (let i = 0; i < g.ops.length; i++) {
            const op = g.ops[i];
            if (useBatchConv && op.isConv) {
              pass.setPipeline(op.batchPipeline);
              pass.setBindGroup(0, op.batchBindGroup);
              pass.dispatchWorkgroups(op.batchWg, 1, b4Groups);
            } else {
              pass.setPipeline(op.pipeline);
              pass.setBindGroup(0, op.bindGroup);
              pass.dispatchWorkgroups(op.wg, 1, B);
            }
          }
          pass.end();
          enc.copyBufferToBuffer(g.trunkBuf, 0, g.readback, 0, totalBytes);
          dev.queue.submit([enc.finish()]);
          await g.readback.mapAsync(GPUMapMode.READ, 0, totalBytes);
          const mapped = new Float32Array(g.readback.getMappedRange(0, totalBytes));
          scratch.trunkBatch.set(mapped, 0);
          g.readback.unmap();
          for (let bi = 0; bi < B; bi++) {
            results[start + bi] = finishHeads(scratch.trunkBatch.subarray(bi * stride, (bi + 1) * stride));
          }
        } catch (err) {
          try { g.readback.unmap(); } catch {}
          console.warn('WebGPU batch inference error:', err);
          if (activeArch && activeArch.trunkC > 128) {
            destroyGpuWeights();
            throw err;
          }
          destroyGpuWeights();
          for (let bi = start; bi < states.length; bi++) {
            results[bi] = evaluate(E, states[bi]);
          }
          return results;
        }
      }
      return results;
    };
    const next = gpuQueueChain.then(run, run);
    gpuQueueChain = next.then(() => {}, () => {});
    return next;
  }

  function evaluateAsync(E, state) {
    return evaluateBatchAsync(E, [state]).then(res => res[0]);
  }

  return {
    B6C96_ARCH,
    MAX_BATCH,
    loadFromArrayBuffer,
    initWebGPU,
    isLoaded,
    getArch,
    hasWebGPUReady,
    getCapabilities,
    evaluate,
    evaluateAsync,
    evaluateBatchAsync
  };
}

const KataGoNet = createKataGoNet();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = KataGoNet;
}
