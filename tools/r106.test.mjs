import { test } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { spawn } from 'node:child_process';
import { existsSync, mkdtempSync, readFileSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { extname, join } from 'node:path';
import { createRequire } from 'node:module';
import { isAllowedPreviewFile } from './preview.mjs';

const require = createRequire(import.meta.url);
const E = require('../engine.js');
const Classics = require('../classics.js');
const { messages } = require('../locales.js');

const read = file => readFileSync(new URL('../' + file, import.meta.url), 'utf8').replaceAll('\r\n', '\n');

const MIME_TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.xml': 'application/xml; charset=utf-8',
  '.txt': 'text/plain; charset=utf-8',
  '.bin': 'application/octet-stream',
  '.webmanifest': 'application/manifest+json',
  '.png': 'image/png',
  '.svg': 'image/svg+xml'
};

function findBrowser() {
  const candidates = process.platform === 'win32'
    ? [
        'C:\\Program Files (x86)\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Microsoft\\Edge\\Application\\msedge.exe',
        'C:\\Program Files\\Google\\Chrome\\Application\\chrome.exe'
      ]
    : ['/usr/bin/microsoft-edge', '/usr/bin/google-chrome', '/usr/bin/chromium'];
  return candidates.find(p => existsSync(p)) || null;
}

test('R106-(2): all built-in classics, openings, tsumego & tesuji are 100% engine-legal and complete', () => {
  const ear = Classics.ITEMS.find(i => i.id === 'ear-reddening');
  const ag4 = Classics.ITEMS.find(i => i.id === 'alphago-g4');
  assert.ok(ear && ear.moves.length === 325, 'Ear-Reddening Game should be full 325 moves');
  assert.ok(ag4 && ag4.moves.length === 180, 'AlphaGo vs Lee Sedol Game 4 should be full 180 moves');
  assert.equal(ear.moves[126], 'K11', 'Ear-Reddening move 127 should be K11');
  assert.equal(ag4.moves[77], 'L11', 'AlphaGo G4 move 78 should be L11');

  for (const item of Classics.ITEMS) {
    const st = Classics.buildInitialState(item, E);
    for (let i = 0; i < item.moves.length; i++) {
      const idx = E.parseCoord(item.moves[i]);
      assert.notEqual(idx, null, `${item.id} move #${i + 1} invalid coord ${item.moves[i]}`);
      const res = E.applyMoveIdx(st, idx);
      assert.ok(res.ok, `${item.id} move #${i + 1} (${item.moves[i]}) illegal: ${res.reason}`);
    }
  }
});

test('R106-(3)(4): 18 languages & README have honest KataGo claims, move numbering by 手, and zero Pure-JS/9路/dan residue', () => {
  const langs = Object.keys(messages);
  assert.equal(langs.length, 18);
  const forbidden = /\bPure[- ]JS\b|(?:^|[^1])9\s*路|高段|有段|유단자|Superhuman|\bELO\s*\d{3,4}/i;
  for (const [code, dict] of Object.entries(messages)) {
    for (const key of ['moveCount', 'studyMoveProgress', 'studyHint', 'studyHintStage1', 'studyHintStage2', 'studyGuessStats', 'soloAiDesc', 'evalExplain']) {
      assert.ok(dict[key]?.trim(), `${code}.${key} missing`);
    }
    assert.match(dict.soloAiDesc, /KataGo/, `${code}.soloAiDesc should mention KataGo`);
    assert.match(dict.evalExplain, /KataGo/, `${code}.evalExplain should mention KataGo`);
    if (code !== 'en') {
      assert.notEqual(dict.soloAiDesc, messages.en.soloAiDesc, `${code}.soloAiDesc should be localized`);
      assert.notEqual(dict.evalExplain, messages.en.evalExplain, `${code}.evalExplain should be localized`);
    }
    for (const [k, v] of Object.entries(dict)) {
      if (typeof v === 'string') {
        assert.doesNotMatch(v, forbidden, `${code}.${k} has forbidden/residual wording: ${v}`);
      }
    }
  }
  const readme = read('README.md');
  assert.doesNotMatch(readme, /Superhuman|\bPure[- ]JS\b|\bELO\s*\d{3,4}/i);
  assert.match(readme, /b20c256x2/);
  assert.match(readme, /b6c96/);
});

test('R106-(1)(5): headless browser E2E for Lv.2 default + persistence, guess anti-spoiler, 2-stage hints & pure hit rate', { skip: !findBrowser() }, async () => {
  const exe = findBrowser();
  const server = createServer((req, res) => {
    const path = new URL(req.url, 'http://localhost').pathname;
    const file = path === '/' ? 'index.html' : path.slice(1);
    if (isAllowedPreviewFile(file)) {
      try {
        const data = readFileSync(new URL('../' + file, import.meta.url));
        res.writeHead(200, { 'Content-Type': MIME_TYPES[extname(file)] || 'application/octet-stream' });
        res.end(data);
        return;
      } catch {}
    }
    res.writeHead(404).end();
  });
  await new Promise(r => server.listen(0, '127.0.0.1', r));
  const { port } = server.address();
  const url = `http://127.0.0.1:${port}/`;

  const profileDir = mkdtempSync(join(tmpdir(), 'go19-r106-'));
  const portFile = join(profileDir, 'DevToolsActivePort');
  const proc = spawn(exe, [
    '--headless=new', '--disable-gpu', '--no-first-run', '--no-default-browser-check',
    '--disable-extensions', '--disable-background-networking', '--disable-features=msEdgeStartupBoost',
    '--remote-debugging-port=0', `--user-data-dir=${profileDir}`, url
  ], { stdio: ['ignore', 'ignore', 'pipe'], windowsHide: true });

  let wsUrl = '';
  let browserWs = null;
  try {
    wsUrl = await new Promise((resolve, reject) => {
      let settled = false;
      let poll = null;
      const done = (fn, v) => {
        if (settled) return;
        settled = true;
        clearTimeout(timer);
        if (poll) clearInterval(poll);
        fn(v);
      };
      const timer = setTimeout(() => done(reject, new Error('DevTools timeout')), 15000);
      let buf = '';
      proc.stderr.on('data', d => {
        buf += d.toString();
        const m = /DevTools listening on (ws:\/\/[^\s]+)/.exec(buf);
        if (m) done(resolve, m[1]);
      });
      poll = setInterval(() => {
        if (!existsSync(portFile)) return;
        try {
          const lines = readFileSync(portFile, 'utf8').trim().split(/\r?\n/);
          const p = Number(lines[0]);
          if (Number.isInteger(p) && p > 0 && lines[1]) done(resolve, `ws://127.0.0.1:${p}${lines[1]}`);
        } catch {}
      }, 100);
    });

    const baseHttp = wsUrl.replace(/^ws:/, 'http:').replace(/\/devtools\/.*$/, '');
    let target = null;
    for (let i = 0; i < 30; i++) {
      try {
        const pages = await (await fetch(baseHttp + '/json/list')).json();
        target = pages.find(p => p.type === 'page') || pages[0];
        if (target?.webSocketDebuggerUrl) break;
      } catch {}
      await new Promise(r => setTimeout(r, 100));
    }
    assert.ok(target?.webSocketDebuggerUrl, 'No CDP page target found');
    const ws = new WebSocket(target.webSocketDebuggerUrl);
    browserWs = new WebSocket(wsUrl);
    await Promise.all([
      new Promise((res, rej) => { ws.onopen = res; ws.onerror = rej; }),
      new Promise((res, rej) => { browserWs.onopen = res; browserWs.onerror = rej; })
    ]);

    let nextId = 1;
    const pending = new Map();
    ws.onmessage = ev => {
      const msg = JSON.parse(ev.data);
      if (msg.id && pending.has(msg.id)) {
        const { resolve, reject } = pending.get(msg.id);
        pending.delete(msg.id);
        if (msg.error) reject(new Error(msg.error.message));
        else resolve(msg.result);
      }
    };
    const send = (method, params = {}) => new Promise((resolve, reject) => {
      const id = nextId++;
      pending.set(id, { resolve, reject });
      ws.send(JSON.stringify({ id, method, params }));
    });
    const evalJs = async expr => {
      const res = await send('Runtime.evaluate', { expression: expr, awaitPromise: true, returnByValue: true });
      if (res.exceptionDetails) throw new Error(res.exceptionDetails.text + ' ' + JSON.stringify(res.exceptionDetails));
      return res.result.value;
    };

    await send('Page.enable');
    await send('Runtime.enable');
    // Wait for page scripts
    for (let i = 0; i < 40; i++) {
      const ready = await evalJs('document.readyState === "complete" && Boolean(document.getElementById("levelSelect")?.value)');
      if (ready) break;
      await new Promise(r => setTimeout(r, 100));
    }

    // 1. Default level is Lv.2 on fresh launch
    assert.equal(await evalJs('document.getElementById("levelSelect").value'), '2');
    // Change to Lv.5 and reload -> remembers Lv.5
    await evalJs(`(() => {
      const sel = document.getElementById('levelSelect');
      sel.value = '5';
      sel.dispatchEvent(new Event('change'));
    })()`);
    await send('Page.reload');
    for (let i = 0; i < 40; i++) {
      const ready = await evalJs('document.readyState === "complete" && Boolean(document.getElementById("levelSelect")?.value)');
      if (ready) break;
      await new Promise(r => setTimeout(r, 100));
    }
    assert.equal(await evalJs('document.getElementById("levelSelect").value'), '5');

    // 2. Open study library, pick Tsumego 1 (moves: T19, S19, P18)
    await evalJs(`(() => {
      document.getElementById('studyLibraryBtn').click();
      const items = [...document.querySelectorAll('#studyList .menu-item')];
      const tsu = items.find(b => /Tsumego 1|死活題 1/.test(b.textContent));
      tsu.click();
    })()`);

    // Enable Evaluate first, then enter Guess mode -> should pause/hide eval & lock studyEvalBtn
    await evalJs(`document.getElementById('studyEvalBtn').click()`);
    assert.equal(await evalJs(`document.getElementById('studyEvalBtn').getAttribute('aria-pressed')`), 'true');
    await evalJs(`document.getElementById('studyGuessBtn').click()`);

    const guessState = await evalJs(`({
      evalDisabled: document.getElementById('studyEvalBtn').disabled,
      evalPressed: document.getElementById('studyEvalBtn').getAttribute('aria-pressed'),
      noteHidden: document.getElementById('studyNote').hidden,
      hintHidden: document.getElementById('studyHintBtn').hidden,
      firstChipText: document.querySelectorAll('#studyMoves .move-chip')[1]?.textContent
    })`);
    assert.equal(guessState.evalDisabled, true);
    assert.equal(guessState.evalPressed, 'false');
    assert.equal(guessState.noteHidden, true);
    assert.equal(guessState.hintHidden, false);
    assert.equal(guessState.firstChipText, '1.?');

    // 2-stage hint: click 1 -> region hint; click 2 -> exact T19 hint
    await evalJs(`document.getElementById('studyHintBtn').click()`);
    const hint1 = await evalJs(`({
      status: document.getElementById('studyStatus').textContent,
      stats: document.getElementById('studyGuessStats').textContent,
      hasRect: Boolean(document.querySelector('#boardSvg rect[stroke="#38574a"]'))
    })`);
    assert.match(hint1.status, /1\/2/);
    assert.match(hint1.stats, /0\/1\s*[（(]0%[）)]/);
    assert.equal(hint1.hasRect, true);

    await evalJs(`document.getElementById('studyHintBtn').click()`);
    const hint2 = await evalJs(`({
      status: document.getElementById('studyStatus').textContent,
      stats: document.getElementById('studyGuessStats').textContent,
      hasRing: Boolean(document.querySelector('#boardSvg circle[stroke="#d97706"]'))
    })`);
    assert.match(hint2.status, /2\/2.*T19/);
    assert.match(hint2.stats, /0\/1\s*[（(]0%[）)]/);
    assert.equal(hint2.hasRing, true);

    // Click T19 on the board (idx = 18 => c=18, r=0 => x=570/600, y=30/600)
    await evalJs(`(() => {
      const svg = document.getElementById('boardSvg');
      const rect = svg.getBoundingClientRect();
      const clientX = rect.left + rect.width * (570 / 600);
      const clientY = rect.top + rect.height * (30 / 600);
      svg.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY }));
    })()`);
    const afterHintedSolve = await evalJs(`({
      meta: document.getElementById('studyMeta').textContent,
      stats: document.getElementById('studyGuessStats').textContent
    })`);
    assert.match(afterHintedSolve.meta, /1 \/ 3/);
    assert.match(afterHintedSolve.stats, /0\/1\s*[（(]0%[）)]/, 'Hinted answer must not inflate pure hit rate');

    // Move 2: S19 directly without hint (c=17, r=0 => x=540/600, y=30/600) -> pure hit rate rises to 1/2 (50%)
    await evalJs(`(() => {
      const svg = document.getElementById('boardSvg');
      const rect = svg.getBoundingClientRect();
      const clientX = rect.left + rect.width * (540 / 600);
      const clientY = rect.top + rect.height * (30 / 600);
      svg.dispatchEvent(new MouseEvent('click', { bubbles: true, clientX, clientY }));
    })()`);
    const afterPureSolve = await evalJs(`({
      meta: document.getElementById('studyMeta').textContent,
      stats: document.getElementById('studyGuessStats').textContent
    })`);
    assert.match(afterPureSolve.meta, /2 \/ 3/);
    assert.match(afterPureSolve.stats, /1\/2\s*[（(]50%[）)]/);

    // Exit guess mode -> eval auto-restores
    await evalJs(`document.getElementById('studyGuessBtn').click()`);
    assert.equal(await evalJs(`document.getElementById('studyEvalBtn').disabled`), false);
    assert.equal(await evalJs(`document.getElementById('studyEvalBtn').getAttribute('aria-pressed')`), 'true');

    // Re-enter guess mode, then Takeover -> AI mode auto-restores eval
    await evalJs(`document.getElementById('studyGuessBtn').click()`);
    assert.equal(await evalJs(`document.getElementById('studyEvalBtn').disabled`), true);
    await evalJs(`document.getElementById('studyTakeoverBtn').click()`);
    assert.equal(await evalJs(`document.getElementById('evalBtn').getAttribute('aria-pressed')`), 'true');

    ws.close();
  } finally {
    try {
      if (browserWs && browserWs.readyState === 1) {
        browserWs.send(JSON.stringify({ id: 9999, method: 'Browser.close', params: {} }));
        await new Promise(r => setTimeout(r, 200));
        browserWs.close();
      }
    } catch {}
    try { proc.kill(); } catch {}
    server.close();
    try { rmSync(profileDir, { recursive: true, force: true }); } catch {}
  }
});
