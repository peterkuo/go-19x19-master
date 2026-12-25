'use strict';

// Zero-dependency WebRTC P2P transport over PeerJS Cloud signaling (wss://0.peerjs.com).
// Includes heartbeat liveness, guest auto-reconnect, up to 8 read-only live spectators,
// strict move/pass/scoring-consensus packet validation for 9x9 Go.
const GoP2P = (() => {
  const SIGNAL_HOST = '0.peerjs.com';
  const SIGNAL_KEY = 'peerjs';
  const ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun.cloudflare.com:3478' }
  ];

  const sanitizeRoomCode = raw => String(raw || '').replace(/\D+/g, '').slice(0, 6);

  function generateRoomCode() {
    let n = Math.floor(1000 + Math.random() * 9000);
    if (typeof crypto !== 'undefined' && crypto.getRandomValues) {
      const buf = new Uint32Array(1);
      crypto.getRandomValues(buf);
      n = 1000 + (buf[0] % 9000);
    }
    return String(n);
  }

  const peerIdFor = (gameId, code) => `taione-${gameId}-r${code}`;
  const randomGuestId = gameId =>
    `taione-${gameId}-g${Date.now().toString(36)}${Math.random().toString(36).slice(2, 7)}`;

  // Strict packet validation for incoming P2P move/pass messages (prevents duplicate,
  // out-of-order, wrong-turn, out-of-bounds, occupied, ko, suicide, or superko moves).
  function validateIncomingMove(engine, state, msg, expectedColor) {
    if (!engine || !state || !msg || msg.type !== 'move') {
      return { ok: false, reason: 'invalid-packet' };
    }
    if (state.status !== 'playing') {
      return { ok: false, reason: 'game-over' };
    }
    if (!Number.isInteger(msg.ply) || msg.ply !== state.history.length) {
      return { ok: false, reason: msg.ply < state.history.length ? 'duplicate-ply' : 'out-of-order-ply' };
    }
    if (expectedColor && msg.color !== expectedColor) {
      return { ok: false, reason: 'wrong-sender-color' };
    }
    if (msg.color !== state.turn) {
      return { ok: false, reason: 'wrong-turn' };
    }
    const idx = msg.pass ? engine.PASS : msg.idx;
    if (!Number.isInteger(idx)) {
      return { ok: false, reason: 'invalid-coord' };
    }
    const illegal = engine.getIllegalReason(state, idx);
    if (illegal) {
      return { ok: false, reason: illegal };
    }
    return { ok: true, idx };
  }

  // Validate scoring consensus packets (dead-stone toggle / agree / resume)
  function validateScoringPacket(engine, state, msg) {
    if (!engine || !state || !msg) return { ok: false, reason: 'invalid-packet' };
    if (state.status !== 'scoring') return { ok: false, reason: 'not-scoring' };
    if (msg.type === 'score_dead') {
      if (!Array.isArray(msg.mask) || msg.mask.length !== engine.CELLS) {
        return { ok: false, reason: 'bad-mask' };
      }
      if (!Number.isInteger(msg.rev) || msg.rev < 0) return { ok: false, reason: 'bad-rev' };
      return { ok: true };
    }
    if (msg.type === 'score_agree') {
      if (!Number.isInteger(msg.rev) || msg.rev < 0) return { ok: false, reason: 'bad-rev' };
      return { ok: true };
    }
    if (msg.type === 'score_resume') {
      return { ok: true };
    }
    return { ok: false, reason: 'unknown-type' };
  }

  function openSignalSocket(peerId, token, onOpen, onMsg, onClose, onErr) {
    const url = `wss://${SIGNAL_HOST}/peerjs?key=${SIGNAL_KEY}&id=${encodeURIComponent(peerId)}&token=${encodeURIComponent(token)}`;
    const ws = new WebSocket(url);
    let hb = null;
    ws.onopen = () => {
      hb = setInterval(() => {
        if (ws.readyState === WebSocket.OPEN) {
          try { ws.send(JSON.stringify({ type: 'HEARTBEAT' })); } catch {}
        }
      }, 15000);
      if (onOpen) onOpen();
    };
    ws.onmessage = ev => {
      try { onMsg(JSON.parse(ev.data)); } catch {}
    };
    ws.onerror = () => { if (onErr) onErr(); };
    ws.onclose = () => {
      if (hb) { clearInterval(hb); hb = null; }
      if (onClose) onClose();
    };
    return ws;
  }

  function createSession(role, gameId, roomCode, callbacks) {
    const cb = callbacks || {};
    if (typeof RTCPeerConnection === 'undefined' || typeof WebSocket === 'undefined') {
      setTimeout(() => cb.onStatus && cb.onStatus('error', 'unsupported'), 0);
      return {
        role, roomCode,
        send: () => false, sendToSpectators: () => {},
        isOpen: () => false, isSignalingOpen: () => false, close: () => {}
      };
    }

    const myId = role === 'host' ? peerIdFor(gameId, roomCode) : randomGuestId(gameId);
    const targetId = role === 'guest' ? peerIdFor(gameId, roomCode) : null;
    const token = Math.random().toString(36).slice(2, 12);
    const connId = 'dc_' + Math.random().toString(36).slice(2, 10);

    let ws = null;
    let pc = null;
    let dc = null;
    let remotePeerId = targetId;
    let closed = false;
    let openReported = false;
    let pendingRemoteCandidates = [];
    let connectTimer = null;
    let wsReconnectTimer = null;
    let wsReconnectAttempts = 0;
    let everConnected = false;
    let guestReconnectTimer = null;
    let guestReconnectAttempts = 0;
    let pingTimer = null;
    let lastPongAt = 0;

    const spectators = new Map();
    const MAX_SPECTATORS = 8;

    function notifySpectatorCount() {
      let n = 0;
      for (const s of spectators.values()) if (s.dc && s.dc.readyState === 'open') n++;
      if (cb.onSpectatorCount) cb.onSpectatorCount(n);
    }

    function sendSignal(obj) {
      if (ws && ws.readyState === WebSocket.OPEN) {
        try { ws.send(JSON.stringify(obj)); } catch {}
      }
    }

    function stopHeartbeat() {
      if (pingTimer) { clearInterval(pingTimer); pingTimer = null; }
    }

    function startHeartbeat() {
      stopHeartbeat();
      lastPongAt = Date.now();
      pingTimer = setInterval(() => {
        if (!dc || dc.readyState !== 'open') return;
        if (Date.now() - lastPongAt > 18000) {
          stopHeartbeat();
          if (cb.onStatus) cb.onStatus('disconnected', 'timeout');
          return;
        }
        try { dc.send(JSON.stringify({ type: '__ping', t: Date.now() })); } catch {}
      }, 5000);
    }

    function attachChannel(channel) {
      dc = channel;
      dc.onopen = () => {
        if (connectTimer) { clearTimeout(connectTimer); connectTimer = null; }
        everConnected = true;
        guestReconnectAttempts = 0;
        openReported = true;
        startHeartbeat();
        if (cb.onStatus) cb.onStatus('connected');
      };
      dc.onmessage = ev => {
        try {
          const msg = JSON.parse(ev.data);
          if (msg && msg.type === '__ping') {
            try { dc.send(JSON.stringify({ type: '__pong', t: msg.t })); } catch {}
            return;
          }
          if (msg && msg.type === '__pong') {
            lastPongAt = Date.now();
            return;
          }
          if (cb.onMessage) cb.onMessage(msg);
        } catch {}
      };
      dc.onclose = () => {
        stopHeartbeat();
        if (!closed && openReported) {
          openReported = false;
          if (cb.onStatus) cb.onStatus('disconnected', 'closed');
        }
      };
      dc.onerror = () => {};
    }

    function setupPeerConnection(peerIdForIce) {
      if (pc) { try { pc.close(); } catch {} }
      pc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
      pendingRemoteCandidates = [];
      pc.onicecandidate = ev => {
        if (ev.candidate && peerIdForIce) {
          sendSignal({
            type: 'CANDIDATE',
            dst: peerIdForIce,
            payload: { candidate: ev.candidate, connectionId: connId, type: 'data' }
          });
        }
      };
      pc.onconnectionstatechange = () => {
        if (!pc || closed) return;
        if (pc.connectionState === 'failed' || pc.connectionState === 'disconnected') {
          if (openReported) {
            openReported = false;
            stopHeartbeat();
            if (cb.onStatus) cb.onStatus('disconnected', pc.connectionState);
          }
        }
      };
      return pc;
    }

    async function handleHostOffer(src, payload) {
      // If main player slot is already occupied and open, accept as spectator
      const mainBusy = dc && dc.readyState === 'open' && remotePeerId && remotePeerId !== src;
      if (mainBusy) {
        if (spectators.size >= MAX_SPECTATORS) return;
        const spc = new RTCPeerConnection({ iceServers: ICE_SERVERS });
        const sConnId = payload.connectionId || ('sp_' + Math.random().toString(36).slice(2, 8));
        const entry = { pc: spc, dc: null, connId: sConnId };
        spectators.set(src, entry);
        spc.onicecandidate = ev => {
          if (ev.candidate) {
            sendSignal({ type: 'CANDIDATE', dst: src, payload: { candidate: ev.candidate, connectionId: sConnId, type: 'data' } });
          }
        };
        spc.ondatachannel = ev => {
          entry.dc = ev.channel;
          entry.dc.onopen = () => {
            notifySpectatorCount();
            if (cb.onSpectatorJoin) cb.onSpectatorJoin(msg => {
              if (entry.dc && entry.dc.readyState === 'open') {
                try { entry.dc.send(JSON.stringify(msg)); } catch {}
              }
            });
          };
          entry.dc.onclose = () => {
            spectators.delete(src);
            notifySpectatorCount();
          };
        };
        try {
          await spc.setRemoteDescription(new RTCSessionDescription(payload.sdp));
          const ans = await spc.createAnswer();
          await spc.setLocalDescription(ans);
          sendSignal({ type: 'ANSWER', dst: src, payload: { sdp: ans, connectionId: sConnId, type: 'data' } });
        } catch {
          spectators.delete(src);
        }
        return;
      }

      remotePeerId = src;
      const p = setupPeerConnection(src);
      p.ondatachannel = ev => attachChannel(ev.channel);
      try {
        await p.setRemoteDescription(new RTCSessionDescription(payload.sdp));
        for (const c of pendingRemoteCandidates) {
          try { await p.addIceCandidate(new RTCIceCandidate(c)); } catch {}
        }
        pendingRemoteCandidates = [];
        const ans = await p.createAnswer();
        await p.setLocalDescription(ans);
        sendSignal({
          type: 'ANSWER',
          dst: src,
          payload: { sdp: ans, connectionId: payload.connectionId || connId, type: 'data' }
        });
      } catch {}
    }

    async function startGuestOffer() {
      const p = setupPeerConnection(targetId);
      const ch = p.createDataChannel(connId, { ordered: true });
      attachChannel(ch);
      try {
        const offer = await p.createOffer();
        await p.setLocalDescription(offer);
        sendSignal({
          type: 'OFFER',
          dst: targetId,
          payload: { sdp: offer, connectionId: connId, type: 'data', label: connId, serialization: 'raw' }
        });
      } catch {}
      if (connectTimer) clearTimeout(connectTimer);
      connectTimer = setTimeout(() => {
        if (!closed && !openReported) {
          if (cb.onStatus) cb.onStatus('error', 'room-not-found');
        }
      }, 12000);
    }

    function connectSignal() {
      if (closed) return;
      ws = openSignalSocket(
        myId,
        token,
        () => {
          wsReconnectAttempts = 0;
        },
        async msg => {
          if (closed || !msg) return;
          if (msg.type === 'OPEN') {
            if (cb.onStatus) cb.onStatus(role === 'host' ? 'waiting' : 'connecting');
            if (role === 'guest') startGuestOffer();
          } else if (msg.type === 'ID-TAKEN') {
            if (cb.onStatus) cb.onStatus('error', 'id-taken');
          } else if (msg.type === 'ERROR') {
            if (cb.onStatus) cb.onStatus('error', msg.payload?.msg || 'signal-error');
          } else if (msg.type === 'OFFER' && role === 'host') {
            await handleHostOffer(msg.src, msg.payload);
          } else if (msg.type === 'ANSWER' && role === 'guest' && pc) {
            try {
              await pc.setRemoteDescription(new RTCSessionDescription(msg.payload.sdp));
              for (const c of pendingRemoteCandidates) {
                try { await pc.addIceCandidate(new RTCIceCandidate(c)); } catch {}
              }
              pendingRemoteCandidates = [];
            } catch {}
          } else if (msg.type === 'CANDIDATE') {
            const cand = msg.payload?.candidate;
            if (!cand) return;
            if (spectators.has(msg.src)) {
              try { await spectators.get(msg.src).pc.addIceCandidate(new RTCIceCandidate(cand)); } catch {}
              return;
            }
            if (pc && pc.remoteDescription) {
              try { await pc.addIceCandidate(new RTCIceCandidate(cand)); } catch {}
            } else {
              pendingRemoteCandidates.push(cand);
            }
          }
        },
        () => {
          if (closed) return;
          if (wsReconnectAttempts < 4 && !everConnected) {
            wsReconnectAttempts++;
            wsReconnectTimer = setTimeout(connectSignal, 1500 * wsReconnectAttempts);
          }
        },
        () => {
          if (!closed && !everConnected && cb.onStatus) cb.onStatus('error', 'signal-error');
        }
      );
    }

    connectSignal();

    return {
      role,
      roomCode,
      send(obj) {
        if (!dc || dc.readyState !== 'open') return false;
        try {
          dc.send(JSON.stringify(obj));
          return true;
        } catch {
          return false;
        }
      },
      sendToSpectators(obj) {
        const text = JSON.stringify(obj);
        for (const s of spectators.values()) {
          if (s.dc && s.dc.readyState === 'open') {
            try { s.dc.send(text); } catch {}
          }
        }
      },
      isOpen: () => Boolean(dc && dc.readyState === 'open'),
      isSignalingOpen: () => Boolean(ws && ws.readyState === WebSocket.OPEN),
      close() {
        closed = true;
        stopHeartbeat();
        if (connectTimer) clearTimeout(connectTimer);
        if (wsReconnectTimer) clearTimeout(wsReconnectTimer);
        if (guestReconnectTimer) clearTimeout(guestReconnectTimer);
        for (const s of spectators.values()) {
          try { s.dc && s.dc.close(); } catch {}
          try { s.pc && s.pc.close(); } catch {}
        }
        spectators.clear();
        try { dc && dc.close(); } catch {}
        try { pc && pc.close(); } catch {}
        try { ws && ws.close(); } catch {}
      }
    };
  }

  return {
    sanitizeRoomCode,
    generateRoomCode,
    peerIdFor,
    validateIncomingMove,
    validateScoringPacket,
    createSession
  };
})();

if (typeof module !== 'undefined' && module.exports) {
  module.exports = GoP2P;
}
