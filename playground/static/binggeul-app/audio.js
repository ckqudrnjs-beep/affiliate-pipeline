/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 소리. 효과음 = 진짜 나무·돌·물컹 녹음(CC0)을 자르고 겹친 한 파일(snd/sfx.wav) + 나무 막대(말렛) 음. 배경음악 = CC0 곡(snd/*.mp3). 출처는 CREDITS.txt.
// 장난감 구슬 '딸깍' 같은 높고 딱딱한 소리는 쓰지 않는다. 말렛 음은 흐르는 곡과 같은 음계(5음)에서만 골라 늘 어울리게 하고, 연속 합동이 이어질수록 한 음씩 올라간다.
const MAP = {rot0: [0.0, 0.368], rot1: [0.398, 0.363], rot2: [0.7907, 0.385], place: [1.2057, 0.272], pop0: [1.5077, 0.177], pop1: [1.715, 0.186], pop2: [1.9312, 0.149], pop3: [2.1104, 0.209], popbig: [2.3499, 0.57], puff: [2.95, 0.146], spit: [3.126, 0.067], snow: [3.2228, 0.095], tok: [3.3476, 0.112], block: [3.4897, 0.15], crack: [3.6702, 0.162], munch: [3.8625, 0.241], gloop: [4.1335, 0.333], roar: [4.4963, 0.7], boom: [5.2264, 0.473], dud: [5.7291, 0.158], mar: [5.9176, 0.935], marh: [6.8827, 0.722], marl: [7.6351, 1.113]};   // 이름: [시작초, 길이초]
const V = 1;                                                              // 소리 파일을 바꾸면 1 올린다(브라우저가 일주일 저장하므로, 옛 소리 묶음에 새 자리표 MAP 이 섞이지 않게)
const KEY = { day: 0, night: 6 };                                        // 곡의 으뜸음(도에서 몇 반음). day = 다장조, night = 라#단조와 같은 음들
const PENTA = [0, 2, 4, 7, 9], MUS = 0.56;
let C = null, out = null, end = null, sfx = null, mus = null, buf = null, raw = null, off = false, musicOff = false, key = 0;
let el = null, elG = null, jl = null, jlG = null, want = null, now_ = null, ducked = 1;
try { raw = fetch('snd/sfx.wav?v=' + V).then(r => (r.ok ? r.arrayBuffer() : null)).catch(() => null); } catch (e) {}
function ctx() {
  if (C) return C;
  try { C = new (window.AudioContext || window.webkitAudioContext)({ latencyHint: 'interactive' }); } catch (e) { return null; }
  out = C.createDynamicsCompressor(); out.threshold.value = -9; out.ratio.value = 12; out.attack.value = 0.002; out.release.value = 0.16; const pre = C.createGain(); pre.gain.value = 0.5; end = C.createWaveShaper(); end.oversample = '2x';
  { const N = 1025, c = new Float32Array(N); for (let i = 0; i < N; i++) { const x = (i / (N - 1) * 2 - 1) * 2, a = Math.abs(x); c[i] = Math.sign(x) * (a <= 0.62 ? a : 0.62 + 0.3 * Math.tanh((a - 0.62) / 0.3)); } end.curve = c; }   // 큰 합동이 겹쳐도 끝이 찢어지지 않게 0.92 를 넘지 않음(둥글게 눌림)
  out.connect(pre); pre.connect(end); end.connect(C.destination);
  sfx = C.createGain(); sfx.gain.value = 1; sfx.connect(out); mus = C.createGain(); mus.gain.value = 1; mus.connect(out);
  raw && raw.then(b => { if (!b) return; const v = new DataView(b); let p = 12; while (p + 8 < b.byteLength && v.getUint32(p, false) !== 0x64617461) p += 8 + v.getUint32(p + 4, true);   // 'data' 덩어리(16비트 한 채널)
    const n = Math.floor(Math.min(v.getUint32(p + 4, true), b.byteLength - p - 8) / 2), a = new Int16Array(b.slice(p + 8, p + 8 + n * 2)), B = C.createBuffer(1, n, 24000), d = B.getChannelData(0); for (let i = 0; i < n; i++) d[i] = a[i] / 32768; buf = B; raw = null; }).catch(() => {});
  return C;
}
// ── 켜고 끄기
export function unlock() {   // 첫 손길에서 부른다(휴대폰은 손길 안에서 틀어 본 재생기만 나중에 스스로 틀 수 있음)
  const c = ctx(); if (!c) return; if (c.state !== 'running' && !document.hidden) c.resume().catch(() => {});
  if (!el) {
    const mk = loop => { const a = new Audio(); a.loop = loop; a.preload = 'auto'; a.playsInline = true; const g = C.createGain(); g.gain.value = 0; try { C.createMediaElementSource(a).connect(g); } catch (e) {} g.connect(mus); return [a, g]; };
    [el, elG] = mk(true); [jl, jlG] = mk(false); jlG.gain.value = MUS * 1.25;
    jl.src = 'data:audio/wav;base64,UklGRigAAABXQVZFZm10IBAAAAABAAEAQB8AAIA+AAACABAAZGF0YQQAAAAAAAAA'; jl.play().catch(() => {});
  }
  if (want) flow();
}
export function setMuted(m) { off = m; if (sfx) sfx.gain.value = m ? 0 : 1; flow(); if (m && jl) jl.pause(); }
export const isMuted = () => off;
export function setMusic(on) { musicOff = !on; flow(); }
export const musicOn = () => !musicOff;
// ── 배경음악: 곡 하나를 돌려 튼다. music(null) = 서서히 끔
export function music(name) { want = name; key = KEY[name] || 0; flow(); }
let sw = 0;
function flow() {
  if (!C || !el) return; const t = C.currentTime, n = off || musicOff || document.hidden ? null : want, G = elG.gain;
  if (n === now_) { if (n && el.paused) el.play().catch(() => {}); return; }
  const start = () => { now_ = n; if (!n) { el.pause(); return; } const u = 'snd/' + n + '.mp3?v=' + V; if (el.dataset.n !== n) { el.dataset.n = n; el.src = u; } el.play().catch(() => { now_ = null; }); G.cancelScheduledValues(C.currentTime); G.setValueAtTime(0.0001, C.currentTime); G.linearRampToValueAtTime(MUS, C.currentTime + 1.4); };
  clearTimeout(sw); if (!now_) { start(); return; }
  G.cancelScheduledValues(t); G.setValueAtTime(G.value, t); G.linearRampToValueAtTime(0.0001, t + 0.5); now_ = 'fade'; sw = setTimeout(start, 540);
}
export function duck(v) { ducked = v; if (mus) { mus.gain.cancelScheduledValues(C.currentTime); mus.gain.setTargetAtTime(v, C.currentTime, 0.12); } }   // 멈춤 화면에서 음악을 낮춤
const dip = (v, s) => { const g = mus.gain, t = C.currentTime; g.cancelScheduledValues(t); g.setTargetAtTime(v * ducked, t, 0.012); g.setTargetAtTime(ducked, t + s, 0.18); };   // 합동 순간 음악을 살짝 비켜 줌
function jingle(n) { if (off || musicOff || !jl || !C) return; want = null; flow(); jl.src = 'snd/' + n + '.mp3?v=' + V; jl.play().catch(() => {}); }
document.addEventListener('visibilitychange', () => { if (!C) return; if (document.hidden) { flow(); jl && jl.pause(); C.suspend().catch(() => {}); } else C.resume().then(flow).catch(() => {}); });

// ── 효과음
const rnd = (a, b) => a + Math.random() * (b - a);
const ok = () => !off && buf && C && C.state === 'running';
function play(n, g = 1, r = 1, at = 0, pan = 0) {
  const [o, d] = MAP[n], s = C.createBufferSource(), a = C.createGain(); s.buffer = buf; s.playbackRate.value = r; a.gain.value = g; s.connect(a);
  if (pan && C.createStereoPanner) { const p = C.createStereoPanner(); p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); a.connect(p); p.connect(sfx); } else a.connect(sfx);
  s.start(Math.max(at, C.currentTime), o, d);
}
const semi = n => Math.pow(2, n / 12), deg = i => PENTA[((i % 5) + 5) % 5] + 12 * Math.floor(i / 5);   // 5음계의 i 번째 음
const note = (i, g, at, pan = 0) => { let s = key + deg(i); while (s > 20) s -= 12; if (s >= 9) play('marh', g, semi(s - 12), at, pan); else play('mar', g * 1.1, semi(s), at, pan); };   // 0 = 가운데 도. 너무 높은 음은 한 옥타브씩 내려 원래 빠르기의 1.6배 안에서만 울림(높고 딱딱한 '딸깍'이 되지 않게)
const last = {}; const gap = (n, s) => { const t = C.currentTime; if (t - (last[n] || -9) < s) return false; last[n] = t; return true; };
let popT = 0, popN = 0;
const on = fn => (...a) => { if (ok()) fn(...a); };
export const S = {
  // 층 한 칸: 돌이 갈리다 나무가 '턱' 물림. 아래층일수록 낮고 묵직하게
  rot: on((k = 0, pan = 0) => { if (gap('rot', 0.05)) play('rot' + ((Math.random() * 3) | 0), 0.62, [0.84, 0.97, 1.12][k] * rnd(0.97, 1.03), 0, pan); }),
  place: on((pan = 0) => { play('place', 0.95, rnd(0.95, 1.05), 0, pan); note(2, 0.16, C.currentTime + 0.05, pan); }),
  merge: on(() => { const t = C.currentTime; [0, 2, 4, 5].forEach((d, i) => note(d + 2, 0.3, t + i * 0.075)); }),
  shot: on((c, pan = 0) => {
    if (!gap('shot', 0.05)) return; const v = rnd(0.85, 1.15);
    if (c === 'red') play('puff', 0.4, 0.95 * v, 0, pan); else if (c === 'blue') play('snow', 0.26, v, 0, pan); else if (c === 'yellow') play('spit', 0.24, 1.0 * v, 0, pan);
    else if (c === 'green') play('tok', 0.26, 0.7 * v, 0, pan); else if (c === 'purple') play('puff', 0.45, 0.62 * v, 0, pan); else play('spit', 0.26, 0.75 * v, 0, pan);
  }),
  // 말랑이 터짐: 한꺼번에 잡으면 '뽀보보복' 이어지며 조금씩 높아짐
  pop: on((big = false, pan = 0) => {
    const t = C.currentTime; if (big) { play('popbig', 0.95, rnd(0.94, 1.04), 0, pan); return; }
    if (t - popT > 0.3) popN = 0; const at = Math.max(t, popT + 0.045); if (at - t > 0.55) return; popT = at; popN++;
    play('pop' + ((Math.random() * 4) | 0), popN > 1 ? 0.5 : 0.62, (0.9 + Math.min(popN, 12) * 0.035) * rnd(0.96, 1.05), at, pan);
  }),
  block: on((pan = 0) => { if (gap('block', 0.12)) play('block', 0.3, rnd(0.9, 1.1), 0, pan); }),
  crack: on((pan = 0) => { if (gap('crack', 0.05)) play('crack', 0.6, rnd(0.92, 1.08), 0, pan); }),
  // 합동: 낮은 쿵 + 말렛 화음이 위로 구름. 연속이 이어질수록 한 음씩 높은 데서 시작하고, 셋이 맞으면 두 음을 더 얹음. 빗나가면 화음 없이 '툭'
  combo: on(e => {
    const t = C.currentTime, bad = !e.hits || e.bad * 2 > e.hits, big = e.lv >= 2;
    if (bad) { play('boom', 0.42, 1.15); play('dud', 0.7, 0.95, t + 0.09); return; }
    dip(0.45, 0.22); play('boom', big ? 1 : 0.78, big ? 0.88 : 1); const b = Math.min(e.streak || 0, 6);
    (big ? [0, 2, 4, 5, 7] : [0, 2, 4]).forEach((d, i, A) => note(b + d, (i === A.length - 1 ? 0.62 : 0.46) * (big ? 1.08 : 1), t + 0.045 + i * 0.052, (i - 1.5) * 0.12)); if (e.lv >= 3) { play('boom', 0.9, 0.7, t + 0.05); note(b + 9, 0.6, t + 0.36); } if (big) play('marl', 0.6, semi(key > 5 ? key - 12 : key), t + 0.03);
  }),
  ready: on((lv = 1) => { if (gap('ready', 0.4)) { const b = (lv - 1) * 2; note(b, 0.2, 0); note(b + 2, 0.15, C.currentTime + 0.07); if (lv > 2) note(b + 4, 0.17, C.currentTime + 0.14); } }),   // 게이지 한 칸이 참(칸이 오를수록 높게)
  weak: on(() => { if (gap('weak', 0.2)) play('dud', 0.55, 1.1); }),
  lose: on(() => { const t = C.currentTime + 0.12; note(1, 0.3, t); note(-1, 0.34, t + 0.11); }),                 // 연속이 끊김
  steal: on(() => { const t = C.currentTime; play('munch', 0.95, rnd(0.95, 1.05)); note(0, 0.34, t + 0.12); note(-2, 0.4, t + 0.27); }),
  honey: on(() => { const t = C.currentTime; play('gloop', 0.8); [0, 2, 4].forEach((d, i) => note(d + 3, 0.34, t + 0.12 + i * 0.09)); }),
  wave: on(() => { const t = C.currentTime; note(-3, 0.3, t); note(0, 0.34, t + 0.16); }),
  boss: on(() => { const t = C.currentTime; dip(0.35, 0.9); play('roar', 1, 0.92); play('marl', 0.7, semi(key > 5 ? key - 12 : key), t); play('marl', 0.7, semi((key > 5 ? key - 12 : key) - 2), t + 0.42); }),
  // 나팔 왕: 낮고 둥근 나무 나팔 두 번(뿌-뿌)
  horn: on((pan = 0) => { const t = C.currentTime; for (const [at, f, d] of [[0, 175, 0.16], [0.2, 233, 0.38]]) { const o = C.createOscillator(), o2 = C.createOscillator(), l = C.createBiquadFilter(), g = C.createGain(), p = C.createStereoPanner ? C.createStereoPanner() : null; o.type = 'sawtooth'; o2.type = 'triangle'; o.frequency.setValueAtTime(f * 0.94, t + at); o.frequency.linearRampToValueAtTime(f, t + at + 0.05); o2.frequency.value = f; l.type = 'lowpass'; l.Q.value = 1.4; l.frequency.setValueAtTime(320, t + at); l.frequency.linearRampToValueAtTime(1050, t + at + 0.07); l.frequency.linearRampToValueAtTime(420, t + at + d); g.gain.setValueAtTime(0.0001, t + at); g.gain.linearRampToValueAtTime(0.2, t + at + 0.03); g.gain.setTargetAtTime(0.0001, t + at + d * 0.75, 0.05); o.connect(l); o2.connect(l); l.connect(g); if (p) { p.pan.value = Math.max(-0.7, Math.min(0.7, pan)); g.connect(p); p.connect(sfx); } else g.connect(sfx); for (const x of [o, o2]) { x.start(t + at); x.stop(t + at + d + 0.25); } } }),
  gift: on(() => { const t = C.currentTime; play('place', 0.35, 1.25); note(4, 0.26, t + 0.04); note(5, 0.26, t + 0.13); }),
  clear: on(() => { const t = C.currentTime; [0, 2, 4, 5].forEach((d, i) => note(d + 1, 0.32, t + i * 0.085)); }),
  over: win => { if (C && !off) { on(() => { if (!win) { play('dud', 0.8, 0.8); play('gloop', 0.5, 0.8, C.currentTime + 0.1); } })(); setTimeout(() => jingle(win ? 'win' : 'end'), 350); } },
};
export const _dbg = () => ({ C, out, end, mus, sfx, S, el, jl, state: { want, now_, off, musicOff } });
