/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 쟁반 드리프트 '같이 하기' 통신(화면 없음, Node 에서도 돈다). 서버(/api/coop)는 메시지만 전달한다.
// 내 카트는 내 기기가 계산하고, AI 카트와 자리를 비운 사람의 카트는 '이끄는 사람'(방에 먼저 온 사람) 기기가 계산한다. 남의 카트는 받은 상태를 조금 늦춰 이어 그린다.
import { CFG, RACERS, COURSES, buildTrack, clamp, wrap, fly } from './sim.js';
import { RULE } from './maps.js';

export const VER = 'jb4'; // 방 서버에 알리는 이름 겸 통신 약속 번호. 주고받는 모양을 바꾸면 올린다(다르면 같은 방에 안 섞인다)
const SEND = .098, BUF = .1, MAXD = .32, SILENT = 5, TAIL = 20, LEAD = 2.4, NAIL = 1e4;
const AIR = [{ name: '방앗간 삼촌', lane: 0, skill: .96, risk: .8 }, RACERS[1], RACERS[2], RACERS[3]], SLOT = [1, 0, 2, 3];
const num = (v, a, b) => typeof v === 'number' && Number.isFinite(v) && v >= a && v <= b, int = (v, a, b) => Number.isInteger(v) && v >= a && v <= b;
const idOK = v => typeof v === 'string' && /^[\w-]{1,24}$/.test(v);
// 별명: 글자·숫자·띄어쓰기만, 12자. 화면 글에 그대로 끼워도 안전하게 꺾쇠·따옴표 같은 것은 지운다
export const cleanName = v => String(v ?? '').normalize('NFC').replace(/[^\p{L}\p{N} ._~!?-]/gu, '').replace(/\s+/g, ' ').trim().replace(/^(.{12}).*$/su, '$1').trim();
export const codeOK = c => /^[A-Z0-9]{6}$/.test(c); // 6자만: 레이드(4자)·에잇섬(5자) 방과 섞이지 않는다
export const PUBLIC = Array.from({ length: 12 }, (_, i) => 'JBQK' + String(i + 1).padStart(2, '0'));
export const newCode = (rnd = Math.random) => { const A = 'ACDEFGHJKLMNPQRTUVWXY', B = A + '34679'; /* 헷갈리는 글자(0·O, 1·I, 5·S, 2·Z, 8·B)는 뺀다 */ let c = ''; do { c = A[Math.floor(rnd() * A.length)]; while (c.length < 6) c += B[Math.floor(rnd() * B.length)]; } while (c.startsWith('JBQK')); return c; };

// ---------- 카트 상태 한 줄: 정수 배열 ----------
const F = [['x', 100, 400], ['z', 100, 400], ['mh', 1000, 7], ['slip', 1000, 3], ['v', 100, 60], ['lat', 100, 20], ['w', 1000, 8], ['st', 100, 1.01], ['th', 1000, 3], ['om', 100, 60], ['pitch', 1000, 4], ['prog', 100, 1e4], ['n', 1, 7], ['drift', 1, 1], ['bst', 1, 2], ['lap', 1, 4], ['spilled', 1, 99]];
export const pack = k => { k.bst = k.boost > 0 ? k.vB > 35 ? 2 : 1 : 0; return [k.seat, ...F.map(([n, m, l]) => Math.round(clamp(Number.isFinite(k[n]) ? k[n] : 0, -l, l) * m))]; };
export function unpack(a, T) {
  if (!Array.isArray(a) || a.length !== F.length + 1 || !int(a[0], 0, 3)) return null; const o = { seat: a[0] };
  for (let i = 0; i < F.length; i++) { const [n, m, l] = F[i]; if (!num(a[i + 1], -l * m - 1, l * m + 1)) return null; o[n] = a[i + 1] / m; }
  if (!Number.isInteger(o.n) || o.n < 0 || !Number.isInteger(o.lap) || o.lap < 0 || !Number.isInteger(o.drift) || !Number.isInteger(o.bst) || o.v < 0 || o.prog < -60 || o.prog > T.L * 4.2) return null;
  const p = T.pt(o.prog, 0); const hw = T.w[T.at(o.prog)]; if (Math.hypot(p.x - o.x, p.z - o.z) > hw + 4) return null; // 길에서 벗어난 자리는 버린다
  const lx = Math.cos(p.h), lz = -Math.sin(p.h); o.d = clamp((o.x - p.x) * lx + (o.z - p.z) * lz, -hw, hw); return o;
}
const DF = [['type', 1, 0, 4], ['x', 100, -400, 400], ['y', 100, -4, 30], ['z', 100, -400, 400], ['vx', 100, -70, 70], ['vy', 100, -30, 30], ['vz', 100, -70, 70], ['a', 100, -900, 900], ['b', 100, -900, 900], ['wa', 100, -40, 40], ['wb', 100, -40, 40], ['life', 100, 0, 12]];
const packD = (D, R) => [D.nid, D.aim >= 0 ? R.karts[D.aim].seat : -1, D.aim >= 0 ? Math.round(D.tt * 1000) : 0, ...DF.map(([n, m]) => Math.round(D[n] * m))];
function unpackD(a) { if (!Array.isArray(a) || a.length !== DF.length + 3 || !int(a[0], 0, 4 * NAIL) || !int(a[1], -1, 3) || !num(a[2], 0, 4000) || (a[1] >= 0 && a[2] < 100) || !int(a[3], 0, 4)) return null; const D = { nid: a[0], aim: a[1], tt: a[2] / 1000 }; for (let i = 0; i < DF.length; i++) { const [n, m, lo, hi] = DF[i]; if (!num(a[i + 3], lo * m - 1, hi * m + 1)) return null; D[n] = a[i + 3] / m; } return D; }

// ---------- 받은 자리 이어 보기 ----------
// 길을 따라 e초 앞: 코너 안쪽은 도는 길이 짧아 더 빨리 나아간다
export function along(T, s, d, v, e) { let L = Math.max(0, v * e); const n = T.ds; for (let i = Math.floor(s / n), g = 0; g < 400; i++, g++) { const f = Math.max(.35, 1 - T.k[((i % T.N) + T.N) % T.N] * d), c = ((i + 1) * n - s) * f; if (c >= L) return s + L / f; L -= c; s = (i + 1) * n; } return s; }
// 짧게 비면 하던 회전으로, 더 길게 비면 길을 따라 앞질러 간다(코너 밖으로 튀어 나가지 않게)
function ahead(T, s, e, o) {
  const m = s.mh + s.w * e * .5, f = Math.sin(m), c = Math.cos(m), bx = s.x + (f * s.v + c * s.lat) * e, bz = s.z + (c * s.v - f * s.lat) * e; Object.assign(o, s); o.x = bx; o.z = bz; o.mh = wrap(s.mh + s.w * e); o.th = s.th * Math.exp(-Math.max(0, e) * 1.5); o.prog = s.prog + s.v * e;
  if (e > .1) { const u0 = clamp((e - .1) / .35, 0, 1), u = u0 * u0 * (3 - 2 * u0), v1 = Math.min(s.v, 21), run = (e < .8 ? along(T, s.prog, s.d, s.v, e) : along(T, along(T, s.prog, s.d, s.v, .8), s.d, v1, e - .8)) - s.prog, d = s.d + (clamp(s.d, -3, 3) - s.d) * u, p = T.pt(s.prog + run, d), q = T.pt(s.prog, d), h = wrap(wrap(s.mh - q.h) * (1 - u) + p.h); o.x = bx + (p.x - bx) * u; o.z = bz + (p.z - bz) * u; o.mh = wrap(o.mh + wrap(h - o.mh) * u); o.slip = s.slip * (1 - u); o.st = s.st * (1 - u); o.w = s.w * (1 - u); o.prog = s.prog + run; if (e > .6) { o.drift = 0; o.bst = 0; } }
  return o;
}
const her = (a, b, va, vb, h, u) => { const u2 = u * u, u3 = u2 * u; return (2 * u3 - 3 * u2 + 1) * a + (u3 - 2 * u2 + u) * h * va + (3 * u2 - 2 * u3) * b + (u3 - u2) * h * vb; };
export function sample(T, B, t, o = {}) {
  const n = B.length, z = B[n - 1]; if (t >= z.t) return ahead(T, z, Math.min(t - z.t, SILENT + 1), o); if (t <= B[0].t) return ahead(T, B[0], Math.max(-.4, t - B[0].t), o);
  let i = n - 2; while (i > 0 && B[i].t > t) i--; const a = B[i], b = B[i + 1], h = b.t - a.t, u = clamp((t - a.t) / Math.max(h, 1e-3), 0, 1); Object.assign(o, a);
  if (h > .6) { for (const n of ['x', 'z', 'prog', 'v']) o[n] = a[n] + (b[n] - a[n]) * u; const p = T.pt(o.prog, a.d + (b.d - a.d) * u); o.x = p.x; o.z = p.z; o.mh = p.h; return o; }
  const fa = Math.sin(a.mh), ca = Math.cos(a.mh), fb = Math.sin(b.mh), cb = Math.cos(b.mh);
  o.x = her(a.x, b.x, fa * a.v + ca * a.lat, fb * b.v + cb * b.lat, h, u); o.z = her(a.z, b.z, ca * a.v - fa * a.lat, cb * b.v - fb * b.lat, h, u); o.th = clamp(her(a.th, b.th, clamp(a.om, -12, 12), clamp(b.om, -12, 12), h, u), -1.3, 1.3);
  o.mh = wrap(her(0, wrap(b.mh - a.mh), a.w, b.w, h, u) + a.mh); for (const n of ['slip', 'v', 'lat', 'w', 'st', 'om', 'pitch', 'prog', 'd']) o[n] = a[n] + (b[n] - a[n]) * u; return o;
}

export function makeNet({ T = null, now = () => performance.now() / 1000, open = u => new WebSocket(u), cb = {} }) {
  const N = { on: false, id: null, host: null, code: '', nick: '', pub: false, peers: new Map(), rtt: .08, seats: null, final: null, lost: false, sent: 0, got: 0, bytes: 0, stat: { sampled: 0, over: 0 } };
  const sticky = new Map(); let ws = null, pingT = 0, pings = 0, rts = [], tried = 0;
  // 코스: 방장이 고르고 출발 메시지에 실어 보낸다. 자리 셈은 모두 이 코스의 길로 한다
  const TR = []; let goal = 0; N.course = T ? Math.max(0, COURSES.indexOf(T.co)) : 0; const setC = c => { N.course = c; T = TR[c] || (TR[c] = buildTrack(COURSES[c])); goal = CFG.LAPS * T.L; }; setC(N.course); N.track = () => T; N.next = null;
  N.pick = c => { if (!int(c, 0, COURSES.length - 1) || N.on && !N.final || (N.id && !N.isHost())) return false; if (N.on) N.next = c; else setC(c); if (N.id) send({ k: 'c', c }); return true; };
  const send = o => { if (!ws || ws.readyState !== 1) return false; const s = JSON.stringify(o); if (s.length > 5900) return false; ws.send(s); N.sent++; N.bytes += s.length; return true; };
  N.send = send; N.isHost = () => !!N.id && N.host === N.id; N.count = () => N.peers.size + 1;

  // ---------- 방 ----------
  N.connect = (url, code, nick) => new Promise(res => {
    N.leave(); const my = ++tried; let s, done = false; const end = (ok, why) => { if (done) return; done = true; clearTimeout(tm); if (!ok && ws === s) { ws = null; } if (!ok) { try { s && s.close(); } catch (e) { /* 이미 닫힘 */ } } res({ ok, why }); };
    const tm = setTimeout(() => end(false, 'slow'), 7000); try { s = open(url + '?r=' + code + '&n=' + encodeURIComponent(nick) + '&c=' + VER); } catch (e) { end(false, 'off'); return; } ws = s; N.nick = nick; N.code = code;
    s.onmessage = e => { if (my !== tried) return; N.got++; let o; try { o = JSON.parse(e.data); } catch (x) { return; } if (!o || typeof o !== 'object' || typeof o.k !== 'string') return;
      if (o.k === 'hello' && !N.id) { if (!idOK(o.id) || !Array.isArray(o.peers)) return end(false, 'off'); if (o.peers.some(p => !p || p.cls !== VER)) return end(false, 'other'); N.id = o.id; N.host = idOK(o.host) ? o.host : o.id; for (const p of o.peers.slice(0, 7)) if (idOK(p.id)) N.peers.set(p.id, { id: p.id, name: cleanName(p.name) || '이름 없음' }); pingT = pings = 0; rts = []; N.ping(); end(true); cb.room && cb.room('hello'); return; }
      if (N.id) try { recv(o); } catch (x) { if (N.debug) throw x; /* 이상한 메시지 하나로 판이 멈추지 않게 */ } };
    s.onerror = () => end(false, 'shut'); s.onclose = () => { if (!done) return end(false, 'shut'); if (my !== tried || ws !== s) return; drop(); };
  });
  N.leave = () => { tried++; const s = ws; ws = null; N.on = false; N.next = null; sticky.clear(); N.id = N.host = N.seats = N.final = null; N.peers.clear(); N.lost = false; if (s) { try { s.onclose = s.onmessage = null; s.close(1000); } catch (e) { /* 이미 닫힘 */ } } };
  function drop() { ws = null; const racing = N.on && !N.final; N.peers.clear(); N.host = N.id; N.lost = true; if (N.on) for (const s of N.seats) if (s.hum && s.id !== N.id) s.gone = true; if (!racing && !N.on) { N.id = null; } cb.lost && cb.lost(racing); }
  N.ping = () => { const t = now(); if (t < pingT) return; pingT = t + (N.on ? 6 : ++pings < 4 ? .5 : 3); send({ k: 'ping', t: Math.round(t * 1000) }); };
  function recv(o) {
    if (o.f !== undefined && (o.k === 'pong' || o.k === 'join' || o.k === 'leave' || o.k === 'hello')) return; // 이 넷은 서버만 보낸다. 사람이 보낸 것에는 서버가 f 를 붙이므로 흉내 낸 것은 버린다
    if (o.k === 'pong') { const r = now() - o.t / 1000; if (num(r, 0, 5)) { rts.push(r); if (rts.length > 8) rts.shift(); N.rtt = Math.min(...rts); } return; } // 가장 빨랐던 왕복: 기기가 바빠 늦게 읽은 것은 뺀다
    if (o.k === 'join') { if (!idOK(o.id) || N.peers.size >= 7) return; if (o.cls !== VER) return; N.peers.set(o.id, { id: o.id, name: cleanName(o.name) || '이름 없음' }); if (idOK(o.host)) N.host = o.host; if (N.isHost()) send({ k: 'c', c: N.next ?? N.course }); cb.room && cb.room('join'); return; }
    if (o.k === 'leave') { N.peers.delete(o.id); if (idOK(o.host)) N.host = o.host; if (N.on) { const s = N.seats.find(q => q.id === o.id); if (s && !s.gone) { s.gone = true; cb.gone && cb.gone(s); } } cb.room && cb.room('leave'); return; }
    if (!N.peers.has(o.f)) return;
    if (o.k === 'start') { if (o.f === N.host) onStart(o); return; }
    if (o.k === 'c') { if (o.f === N.host && int(o.c, 0, COURSES.length - 1) && (!N.on || N.final)) { if (N.on) N.next = o.c; else setC(o.c); cb.course && cb.course(); } return; }
    if (o.k === 's') return onState(o); if (o.k === 'h') { if (!N.on) return; const s = seatOf(o.f); if (s) { s.hid = !!o.o; s.back = o.o === 2; if (o.o !== 1) again(); } return; }
    if (o.k === 'r') { if (N.on && !N.final && R) onFinal(o); return; }
    cb.msg && cb.msg(o);
  }

  // ---------- 판 시작 ----------
  // 자리(0~3)는 방에 있는 동안 그대로: 한 판 더 해도 같은 사람이 같은 카트다
  let raceN = 0;
  N.start = () => {
    if (!N.isHost()) return false; const ids = [N.id, ...N.peers.keys()].slice(0, 4), p = [0, 0, 0, 0]; for (const [i] of sticky) if (!ids.includes(i)) sticky.delete(i);
    for (const i of ids) if (sticky.has(i) && !p[sticky.get(i)]) p[sticky.get(i)] = i; for (const i of ids) if (!p.includes(i)) p[p.indexOf(0)] = i; p.forEach((i, s) => { if (i) sticky.set(i, s); });
    const c = N.next ?? N.course, lead = LEAD + (c === N.course ? 0 : 1.4), m = { k: 'start', c, g: raceN % 4, w: Math.round((lead - N.rtt / 2) * 1000), o: ids, p: p.map(i => i ? [i, i === N.id ? N.nick : N.peers.get(i).name] : 0) }; send(m); begin(m, lead); return true;
  };
  function onStart(o) {
    if (!int(o.c, 0, COURSES.length - 1) || !Array.isArray(o.p) || o.p.length !== 4 || !Array.isArray(o.o) || !o.o.every(idOK) || !num(o.w, 0, 5000) || !int(o.g, 0, 3) || !o.p.every(q => q === 0 || (Array.isArray(q) && idOK(q[0]) && o.o.includes(q[0])))) return;
    if (!o.p.some(q => q && q[0] === N.id)) { cb.late && cb.late(); return; } begin(o, Math.max(.4, o.w / 1000 - N.rtt / 2));
  }
  // ---------- 판 도중 ----------
  let R = null, pend = null, clk = 0, goAt = 0, order = [], my = 0, L = [], src = new Map(), evs = [], nid = 0, out = [], sentAt = 0, hidden = false, ret = 0, retSeen = null, first = 0, tmp = {};
  function begin(o, w) {
    if (o.c !== N.course) setC(o.c); N.next = null; raceN = o.g + 1; N.seats = o.p.map((q, s) => ({ seat: s, hum: !!q, id: q ? q[0] : null, name: q ? cleanName(q[1]) || '이름 없음' : AIR[s].name, gone: !!q && q[0] !== N.id && !N.peers.has(q[0]), hid: false, back: false, heard: 1, fin: null }));
    order = o.o.filter(i => N.seats.some(s => s.id === i)); my = N.seats.findIndex(s => s.id === N.id); L = [my, ...[0, 1, 2, 3].filter(s => s !== my)]; src = new Map(); evs = []; out = []; nid = 0; first = 0; pend = null; ret = 0; sentAt = 0; clk = -w; goAt = now() + w; hidden = false; N.final = null; N.on = true; N.shift = o.g; N.stat = { sampled: 0, over: 0 }; N.sent0 = N.sent; N.got0 = N.got; cb.start && cb.start(w);
  }
  const seatOf = id => N.seats.find(s => s.id === id), away = s => s.id === N.id ? hidden || ret > 0 : s.gone || s.hid || clk - s.heard > SILENT;
  const lead = () => order.find(i => { const s = seatOf(i); return s && !away(s); }) || (hidden || ret ? null : N.id), drv = s => s.hum && !away(s) ? s.id : lead();
  N.drv = s => drv(N.seats[s]); N.lead = lead; N.my = () => my; N.clk = () => clk; N.left = () => -clk; N.kart = s => R.karts[L.indexOf(s)];
  // 새 판의 카트 넷을 자리표대로 앉힌다: 0번은 늘 나, 나머지는 자리 번호 차례
  N.seat = r => {
    R = r; const at = []; r.karts.forEach((k, i) => { at[SLOT[i]] = { x: k.x, z: k.z, h: k.h, mh: k.mh, s: k.s, d: k.d, idx: k.idx, prog: k.prog, rank: k.rank }; });
    r.karts.forEach((k, i) => { const s = N.seats[L[i]]; k.seat = s.seat; k.name = s.name; k.r = AIR[s.seat]; k.offs = k.r.lane; k.hum = s.hum; k.me = i === 0; k.net = 0; Object.assign(k, at[(SLOT[s.seat] + N.shift) % 4]); k.B = []; k.ox = k.oz = k.oh = 0; }); return r;
  };
  const S = f => { let q = src.get(f); if (!q) { q = { base: null, jit: .02, D: null, lags: [] }; src.set(f, q); } return q; };
  // 지연 재기: 최근 3초 가운데 가장 빨리 온 것(base)과, 그보다 얼마나 늦게 오곤 하는지(jit)
  function lag(q, t) { const c = now() - goAt, l = c - t; q.lags.push([c, l]); while (q.lags.length > 60 || q.lags[0][0] < c - 4) q.lags.shift(); q.base = Math.min(...q.lags.map(a => a[1])); const j = l - q.base; q.jit = j > q.jit ? q.jit + (j - q.jit) * .35 : q.jit + (j - q.jit) * .02; if (q.D === null) q.D = q.base + BUF + q.jit; }
  // 시계 맞추기: 서로 잰 지연의 차이 절반이 두 시계의 차이다. 먼저 온 사람 시계에 천천히 맞춰 모두의 기록이 같은 출발을 기준으로 삼게 한다
  function tune(o, q) {
    if (ret > 0 || !Array.isArray(o.b) || !num(o.b[my], -9000, 9000) || q.lags.length < 3) return; const sk = (q.base - o.b[my] / 1000) / 2; if (Math.abs(sk) < .012 || Math.abs(sk) > 1.5) return; const m = clk < -.3 ? sk : clamp(sk, -.012, .012); goAt += m; for (const x of src.values()) { for (const l of x.lags) { l[0] -= m; l[1] -= m; } if (x.base !== null) { x.base -= m; } } }
  const show = q => clk - (q && q.D !== null ? q.D : BUF);
  function onState(o) {
    if (!N.on || N.final || !R || !num(o.t, -5000, 9e5) || !Array.isArray(o.a) || o.a.length > 4) return; const s0 = seatOf(o.f); if (!s0) return; const t = o.t / 1000, q = S(o.f); if (q.t !== undefined && t <= q.t) return;
    if (Math.abs(now() - goAt - t) > 8 && !ret) return; q.t = t; lag(q, t); if (o.f === order[0]) tune(o, q); s0.heard = clk; if (o.a.some(a => Array.isArray(a) && a[0] === s0.seat)) s0.hid = false;
    if (ret > 0 && !retSeen) { const l = now() - goAt - t; if (hidLag !== null && Math.abs(l - hidLag) > .6) { goAt += l - hidLag; for (const x of src.values()) { x.lags = []; x.D = null; } lag(q, t); } }
    for (const a of o.a) {
      const p = unpack(a, T); if (!p) continue; const s = N.seats[p.seat], k = N.kart(p.seat); if (drv(s) !== o.f && s.id !== o.f) continue; p.t = t;
      if (p.seat === my) { if (!ret) continue; retSeen = retSeen || now(); } if (!k.net) continue; const rt = show(q), B = k.B, was = B.length && B.src === o.f && rt > B[B.length - 1].t || B.src !== o.f;
      const b0 = was && B.length ? look(B, B.src === o.f ? rt : show(S(B.src)), tmp, k.va) : null, bx = b0 ? b0.x : k.x - k.ox, bz = b0 ? b0.z : k.z - k.oz, bh = b0 ? b0.mh : wrap(k.mh - k.oh); if (B.src !== o.f) { B.length = 0; B.src = o.f; }
      B.push(p); if (B.length > 24) B.shift(); if (was) { const c = look(B, rt, tmp, k.va); k.ox += bx - c.x; k.oz += bz - c.z; k.oh = wrap(k.oh + wrap(bh - c.mh)); }
    }
    if (Array.isArray(o.e)) for (const e of o.e.slice(0, 40)) if (Array.isArray(e) && int(e[1], 0, 3) && num(e[2], -5000, 9e5)) { const s = N.seats[e[1]]; if (drv(s) !== o.f || e[1] === my && !ret) continue; if (e[0] === 'f') { const z = N.kart(e[1]).B, l = z && z[z.length - 1]; /* 결승선에 닿은 카트이고, 낼 수 있는 가장 빠른 기록보다 늦어야 완주로 친다 */ if (num(e[3], goal / CFG.vMax * 1e3, 9e5) && e[3] / 1000 < clk + 5 && l && l.prog > goal - 15 && int(e[4], 0, 7) && int(e[5], 0, 99)) setFin(s, e[3] / 1000, e[4], e[5]); } evs.push({ f: o.f, s: e[1], t: e[2] / 1000, e }); }
  }
  // 화면을 내렸던 사람이 돌아오면, 그사이 놓쳤을 도착을 다시 알린다(받는 쪽은 같은 도착을 두 번 세지 않는다)
  function again() {
    if (!R) return; const f = N.seats.filter(s => s.fin && drv(s) === N.id).map(s => ['f', s.seat, Math.round(clk * 1000), Math.round(s.fin.t * 1000), s.fin.keep, s.fin.sp]); if (!N.final) { out.push(...f); return; }
    // 이미 결과가 나온 뒤에 돌아왔으면 내가 몰던 카트의 자리와 도착, 결과표를 한꺼번에 다시 보낸다
    send({ k: 's', t: Math.round((now() - goAt) * 1000), a: R.karts.filter(k => !k.net).map(pack), b: [0, 0, 0, 0], e: f }); send({ k: 'r', a: N.final.map(r => [r.seat, Math.round(r.time * 1000), r.est ? 1 : 0, r.keep, r.spilled]) });
  }
  function setFin(s, t, keep, sp) { if (s.fin) return; s.fin = { t, keep, sp }; if (s.hum && !first) first = clk; cb.fin && cb.fin(s); }

  // 규칙 한 걸음 앞: 시계, 누가 누구를 모는지, 남의 카트 자리
  N.pre = dt => {
    const wall = now() - goAt; clk += dt; const er = wall - clk; if (Math.abs(er) > .25) clk = wall; else clk += er * .03; if (R.go) R.t = Math.max(0, clk - dt); R.ease = .025; N.ping();
    if (ret > 0) { ret -= dt; if (ret <= 0 || (retSeen && now() - retSeen > .12)) ret = 0; }
    if (N.final) { return; }
    let sum = 0, n = 0;
    for (const k of R.karts) {
      const s = N.seats[k.seat], d = drv(s), mine = d === N.id && !(k.me && ret > 0);
      if (k.net && mine) take(k, s); else if (!k.net && !mine) { k.net = 1; k.B.length = 0; k.B.src = null; k.ox = k.oz = k.oh = 0; k.x0 = k.x; k.z0 = k.z; }
      if (k.net) glide(k, s, dt); if (k.hum && !s.gone) { sum += Math.min(goal, k.prog); n++; }
    }
    R.lead = { prog: n ? sum / n : R.karts[0].prog };
    if (lead() === N.id) judge(); if (pend && !N.final) tryFinal();
  };
  // 받아서 늦게 그리는 만큼 길을 따라 앞으로 옮긴다: 옆에 나란히 달리는 사람이 내 화면에서만 뒤에 있는 일이 없게(등수·부딪힘도 이 자리로)
  function look(B, t, o, va) { sample(T, B, t, o); const p0 = T.pt(o.prog, o.d), pr = along(T, o.prog, o.d, (va ?? o.v) * Math.cos(clamp(wrap(o.mh - p0.h), -1, 1)), clamp(clk - t, 0, .5)), p1 = T.pt(pr, o.d); o.x += p1.x - p0.x; o.z += p1.z - p0.z; o.mh = wrap(o.mh + wrap(p1.h - p0.h)); o.prog = pr; return o; }
  function glide(k, s, dt) {
    const q = S(k.B.src || drv(s) || 0); if (q.stamp !== clk) { q.stamp = clk; if (q.D !== null) { const w = clamp(q.base + BUF + q.jit * 1.25, 0, q.base + MAXD), e = w - q.D; q.D += clamp(e, -dt * .06, dt * (e > .08 ? .25 : .08)); } }
    const f = Math.exp(-dt * Math.min(5, 9 / (Math.hypot(k.ox, k.oz) + .01))); /* 어긋난 거리는 조금씩 메운다(뒤로 끌리지 않는 빠르기까지만) */ k.ox *= f; k.oz *= f; k.oh *= f; if (k.spin > 0) k.spin = Math.max(0, k.spin - dt); if (k.pot > 0) k.pot = Math.max(0, k.pot - dt); k.safe = 9; k.stum = 0; k.shed = 0;
    if (!k.B.length) { if (!s.fin && clk > 0) { const p = { ...k, d: k.d || 0, w: k.w || 0 }; const o = ahead(T, p, dt, {}); k.x = o.x; k.z = o.z; k.mh = o.mh; k.h = wrap(k.mh + k.slip); k.prog += k.v * dt; } fly(R, k, dt); return; }
    const t = show(q), z = k.B[k.B.length - 1], v1 = sample(T, k.B, t, tmp).v; k.va = k.va === undefined ? v1 : k.va + clamp(v1 - k.va, -dt * 28, dt * 28); /* 쏟거나 박아 확 느려져도 뒤로 당겨지지 않게 앞당김은 천천히 줄인다 */ const o = look(k.B, t, tmp, k.va); if (t > z.t) N.stat.over++; N.stat.sampled++; while (k.B.length > 3 && k.B[1].t < t - .2) k.B.shift();
    for (const n of ['v', 'lat', 'w', 'st', 'th', 'om', 'pitch', 'slip', 'n', 'lap', 'spilled', 'd']) k[n] = o[n];
    k.x = o.x + k.ox; k.z = o.z + k.oz; k.mh = wrap(o.mh + k.oh); k.h = wrap(k.mh + k.slip); k.s = ((o.prog % T.L) + T.L) % T.L; k.idx = T.at(k.s);
    k.prog = o.prog; fly(R, k, dt); // 언덕·뜀틀 높이는 자리에서 바로 나오므로 보내지 않는다
    if (o.drift) { k.dT = k.drift === o.drift ? k.dT + dt : 0; if (!k.drift) k.peak = 0; k.peak = Math.max(k.peak, Math.min(1, Math.abs(k.th))); } k.drift = o.drift; k.boost = o.bst ? .3 : 0; if (o.bst) k.vB = o.bst > 1 ? CFG.vSuper : CFG.vBoost;
  }
  // 이어 받기: 보이던 자리 그대로 내 기기가 몰기 시작한다. 돌아온 내 카트는 가장 새 자리에서
  function take(k, s) {
    const z = k.B.length ? k.B[k.B.length - 1] : null; if (k.me && z) { const o = sample(T, k.B, clk, tmp); for (const n of ['x', 'z', 'mh', 'slip', 'v', 'lat', 'w', 'th', 'pitch', 'n', 'lap', 'spilled', 'd', 'prog']) k[n] = o[n]; } 
    k.net = 0; k.safe = 1; k.drift = 0; k.boost = 0; k.c = clamp(k.th, -.4, .4); k.th = k.c; k.om = k.vs = k.a = k.shed = k.stum = k.pot = 0; k.cool = .8; k.pace = 1; k.s = ((k.prog % T.L) + T.L) % T.L; k.idx = T.at(k.s); k.offs = clamp(k.d || 0, -4, 4); k.tgt = RULE.tiers[clamp(k.lap, 1, 3) - 1]; k.B.length = 0; k.B.src = null; k.lock = false;
    while (k.laps.length < k.lap - 1) k.laps.push(R.t); if (s.fin && !k.fin) { k.fin = s.fin.t; k.keep = s.fin.keep; if (k.me) R.ev.push({ e: 'finish', k }); }
  }
  let hidLag = null;
  N.hide = () => { if (!N.on || N.final || hidden) return; hidden = true; flush(true); send({ k: 'h', o: 1 }); let l = null; for (const q of src.values()) if (q.base !== null) l = l === null ? q.base : Math.min(l, q.base); hidLag = l; };
  N.show = () => {
    if (!hidden) return; hidden = false; if (!N.on || N.final) return;
    if (N.seats.some(s => s.hum && s.id !== N.id && !s.gone && !s.hid)) { send({ k: 'h', o: 2 }); // 돌아오는 중: 내 카트가 지금 어디 있는지 보내 달라
      ret = 1.5; retSeen = null; const k = R.karts[0]; k.net = 1; k.B.length = 0; k.B.src = null; k.ox = k.oz = k.oh = 0; for (const s of N.seats) if (s.id && s.id !== N.id) s.heard = Math.max(s.heard, now() - goAt); }
    else { goAt = now() - clk; send({ k: 'h', o: 0 }); } // 기다리는 사람이 없으면 멈췄던 데서 이어 간다. 아직 숨은 사람에게 돌아왔다고 알려야, 그 사람이 돌아올 때 내 시계에 맞춘다
  };
  N.away = () => hidden || ret > 0;

  // 규칙 한 걸음 뒤: 내가 모는 카트의 일을 모아 보내고, 남의 일을 화면 사건으로 옮긴다
  N.post = () => {
    const ms = Math.round(clk * 1000);
    for (const e of [...R.ev]) {
      const k = e.k; if (!k || k.net || N.final) continue;
      if (e.e === 'spill') { const l = []; for (const D of R.deb) if (D.nid === undefined && D.own === k.id) { D.nid = my * NAIL + (nid++ % NAIL); l.push(packD(D, R)); } out.push(['s', k.seat, ms, e.dir, l]); }
      else if (e.e === 'boost') { if (!e.weak) out.push(['b', k.seat, ms, e.best ? 2 : e.sup ? 1 : 0]); } else if (e.e === 'bump') out.push(['j', k.seat, ms]); else if (e.e === 'wall') { if (e.vn > 3) out.push(['w', k.seat, ms, e.sd, Math.round(clamp(e.vn, 0, 30) * 10)]); }
      else if (e.e === 'slip') { let b = null, bd = 9; for (const D of R.deb) { if (D.told || !(D.used || (D.dead && D.t < D.life))) continue; const g = Math.hypot(D.x - k.x, D.z - k.z); if (g < bd) { bd = g; b = D; } } if (b) b.told = 1; out.push(['p', k.seat, ms, e.by.seat, b && b.nid !== undefined ? b.nid : -1]); }
      else if (e.e === 'crash') out.push(['x', k.seat, ms]);
      else if (e.e === 'pot') out.push(['o', k.seat, ms, e.by.seat]);
      else if (e.e === 'finish') { const s = N.seats[k.seat]; if (!s.fin) { setFin(s, k.fin, k.keep, k.spilled); out.push(['f', k.seat, ms, Math.round(k.fin * 1000), k.keep, k.spilled]); } }
    }
    if (evs.length) { const keep = []; for (const x of evs) { const q = x.f && src.get(x.f), s = x.f && seatOf(x.f); if (x.f && s && !s.gone && !N.final && x.t > show(q)) keep.push(x); else happen(x.e, N.kart(x.s), x.t); } evs = keep; }
    if (!N.final) flush();
  };
  function happen(e, k, t) {
    const me = R.karts[0], by = s => int(s, 0, 3) ? N.kart(s) : null; if (!k) return;
    if (e[0] === 'b') R.ev.push({ e: 'boost', k, sup: !!e[3], best: e[3] === 2, q: 1, dur: 1 }); else if (e[0] === 'j') { if (k.net) { k.vy = 4.6; k.y += .01; } } else if (e[0] === 'w') { if (num(e[4], 0, 301)) R.ev.push({ e: 'wall', k, sd: e[3] < 0 ? -1 : 1, vn: e[4] / 10 }); }
    else if (e[0] === 'p') { const b = by(e[3]); if (!b) return; const D = R.deb.find(d => d.nid === e[4]); if (D) { D.told = 1; if (D.q) { D.used = 1; D.life = Math.min(D.life, D.t + 1.1); } else if (!D.dead) D.dead = .001; } k.spin = .62; if (b === me && k !== me) me.hits++; R.ev.push({ e: 'slip', k, by: b, type: D ? D.type : 1 }); }
    else if (e[0] === 'x') k.spin = .62;
    else if (e[0] === 'o') { const b = by(e[3]); if (!b) return; if (!k.hum || N.seats[k.seat].gone) k.pot = 2.4; if (b === me && k !== me) me.hits++; R.ev.push({ e: 'pot', k, by: b }); }
    else if (e[0] === 'f') { if (k.net && !k.fin && N.seats[k.seat].fin) { k.fin = N.seats[k.seat].fin.t; k.keep = N.seats[k.seat].fin.keep; if (k.me) R.ev.push({ e: 'finish', k }); } }
    else if (e[0] === 's') { const dir = e[3] < 0 ? -1 : 1; R.ev.push({ e: 'spill', k, n: k.n, dir, by: '' });
      if (Array.isArray(e[4])) for (const a of e[4].slice(0, 6)) { const D = unpackD(a); if (!D || R.deb.some(d => d.nid === D.nid)) continue; D.own = k.id; D.t = 0; D.rest = D.dead = 0; if (D.aim >= 0) { const o = N.kart(D.aim); D.aim = o.id; D.x0 = D.x; D.y0 = D.y; D.z0 = D.z; D.t = clamp(clk - t, 0, D.tt - .3); }
        else { const g = clamp(clk - t, 0, .5), y = D.y + D.vy * g - 10 * g * g; D.x += D.vx * g; D.z += D.vz * g; D.gi = N.kart(k.seat).idx; D.y = Math.max(T.gy(D) + .2, y); D.vy -= 20 * g; D.t = g; } // 카트를 앞당겨 그린 만큼 그릇도 날아간 자리에서
        R.deb.push(D); } if (R.deb.length > 72) R.deb.splice(0, R.deb.length - 72); }
  }
  // 한 사람이 1초에 열 통: 내가 모는 카트 상태와 그 사이의 일을 한 통에 묶는다. 출발 전엔 1초에 두 통
  function flush(force) {
    const t = now(); if (!force && t < sentAt + (clk < -.1 ? .5 : SEND)) return; if (hidden && !force) return; sentAt = force || t - sentAt > SEND * 2 ? t : sentAt + SEND;
    if (!N.seats.some(s => s.hum && s.id !== N.id && !s.gone && (!s.hid || s.back))) { out.length = 0; return; }
    const m = { k: 's', t: Math.round(clk * 1000), a: R.karts.filter(k => !k.net).map(pack), b: N.seats.map(s => { const q = s.id && src.get(s.id); return q && q.base !== null ? Math.round(q.base * 1000) : 0; }) }; if (out.length) m.e = out.splice(0, 24); if (m.a.length || m.e) if (!send(m) && m.e && ws) { for (const e of m.e) if (e[0] === 's') e[4] = []; send(m); }
  }

  // ---------- 결과 ----------
  // 남아 있는 사람이 다 들어왔거나 첫 사람 뒤 20초가 지나면 이끄는 사람이 결과표를 한 번 정해 모두에게 보낸다(모든 창이 같은 표)
  const over = slack => { const hs = N.seats.filter(s => s.hum && !s.gone); return hs.length && hs.every(s => s.fin) || first && clk > first + TAIL - slack || clk > 240 - slack; };
  function judge() {
    if (!over(0)) return;
    const rows = N.seats.map(s => { const k = N.kart(s.seat), est = !s.fin; return [s.seat, Math.round((s.fin ? s.fin.t : R.t + Math.max(0, goal - k.prog) / Math.max(12, k.prog / Math.max(1, R.t))) * 1000), est ? 1 : 0, s.fin ? s.fin.keep : k.n, s.fin ? s.fin.sp : k.spilled]; }).sort((a, b) => a[1] - b[1]);
    flush(true); send({ k: 'r', a: rows }); setFinal(rows);
  }
  function onFinal(o) { if (!Array.isArray(o.a) || o.a.length !== 4 || !seatOf(o.f)) return; if (new Set(o.a.map(r => Array.isArray(r) ? r[0] : -1)).size !== 4 || !o.a.every(r => Array.isArray(r) && int(r[0], 0, 3) && num(r[1], 15e3, 3.6e6) && int(r[3], 0, 7) && int(r[4], 0, 99))) return; if (!pend || o.f === lead() || pend.f !== lead()) pend = { f: o.f, a: o.a, at: now() }; tryFinal(); }
  // 받은 결과표는 내 눈에도 판이 끝날 때가 됐을 때만 쓴다. 이끄는 사람이 아닌 이가 보낸 것은 진짜가 오나 3초 기다려 본다
  function tryFinal() { const l = lead(); if (over(1.5) && (pend.f === l || l === N.id || now() > pend.at + 3)) { const a = pend.a; pend = null; setFinal(a); } }
  function setFinal(rows) {
    N.final = rows.map(r => { const s = N.seats[r[0]]; return { seat: r[0], time: r[1] / 1000, est: !!r[2], keep: r[3], spilled: r[4], name: s.name, hum: s.hum, gone: s.gone, me: r[0] === my }; });
    for (const k of R.karts) { if (k.net) take(k, N.seats[k.seat]); if (k.me) ret = 0; if (!k.fin) k.fin = N.final.find(r => r.seat === k.seat).time; } out.length = 0; cb.final && cb.final(N.final);
  }
  N.rows = () => N.final || N.seats.map(s => { const k = N.kart(s.seat); return { seat: s.seat, name: s.name, hum: s.hum, gone: s.gone, me: s.seat === my, time: s.fin ? s.fin.t : null, prog: k.prog, pc: Math.max(0, Math.min(99, Math.floor(k.prog / goal * 100))), spilled: s.fin ? s.fin.sp : k.spilled, keep: s.fin ? s.fin.keep : k.n }; }).sort((a, b) => a.time && b.time ? a.time - b.time : a.time ? -1 : b.time ? 1 : b.prog - a.prog);
  return N;
}
