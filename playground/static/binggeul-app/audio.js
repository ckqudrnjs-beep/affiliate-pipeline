/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 소리: 모두 코드로 합성(0원). 장난감 구슬 '딸깍'이 아니라 묵직한 돌 톱니·나무 소리로.
let C = null, master = null, muted = false, noiseBuf = null;
function ctx() {
  if (C) return C;
  try { C = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return null; }
  master = C.createGain(); master.gain.value = 0.7;
  const comp = C.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4;
  master.connect(comp); comp.connect(C.destination);
  noiseBuf = C.createBuffer(1, C.sampleRate * 1.5, C.sampleRate); const d = noiseBuf.getChannelData(0);
  for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  return C;
}
export function unlock() { const c = ctx(); if (c && c.state === 'suspended') c.resume(); }
export function setMuted(m) { muted = m; if (master) master.gain.value = m ? 0 : 0.7; }
export function isMuted() { return muted; }

function noise(t, dur, f0, f1, q, gain, type = 'bandpass') {
  const s = C.createBufferSource(); s.buffer = noiseBuf;
  const f = C.createBiquadFilter(); f.type = type; f.Q.value = q; f.frequency.setValueAtTime(f0, t); f.frequency.exponentialRampToValueAtTime(Math.max(20, f1), t + dur);
  const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + 0.008); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  s.connect(f); f.connect(g); g.connect(master); s.start(t, Math.random()); s.stop(t + dur + 0.05);
}
function tone(t, dur, f0, f1, gain, type = 'sine', attack = 0.005) {
  const o = C.createOscillator(); o.type = type; o.frequency.setValueAtTime(f0, t); if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, t + dur);
  const g = C.createGain(); g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(gain, t + attack); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
  o.connect(g); g.connect(master); o.start(t); o.stop(t + dur + 0.05);
}
const go = fn => { if (muted || !ctx() || C.state !== 'running') return; fn(C.currentTime); };

export const S = {
  // 층 한 칸: 돌 톱니가 맞물리는 '그륵-쿵'
  rot: (k = 0) => go(t => { noise(t, 0.16, 900 - k * 150, 260, 1.4, 0.32); noise(t + 0.13, 0.12, 180, 70, 0.8, 0.5, 'lowpass'); tone(t + 0.13, 0.14, 95 - k * 8, 55, 0.35); }),
  place: () => go(t => { noise(t, 0.09, 600, 200, 1, 0.25); tone(t, 0.18, 220, 140, 0.18, 'triangle'); }),
  merge: () => go(t => { tone(t, 0.25, 330, 330, 0.12, 'triangle'); tone(t + 0.07, 0.3, 494, 494, 0.12, 'triangle'); tone(t + 0.14, 0.4, 660, 660, 0.1, 'triangle'); }),
  shot: c => go(t => {
    if (c === 'red') { noise(t, 0.22, 1800, 400, 0.7, 0.12); }
    else if (c === 'blue') { noise(t, 0.12, 2400, 1200, 2, 0.08); }
    else if (c === 'yellow') { noise(t, 0.05, 3000, 2000, 3, 0.07); tone(t, 0.05, 900, 700, 0.03, 'square'); }
    else { noise(t, 0.14, 500, 180, 1, 0.12); }
  }),
  // 젤리 터짐: 물컹한 '푸슉'
  pop: (big = false) => go(t => { tone(t, big ? 0.35 : 0.16, big ? 260 : 520, big ? 70 : 140, 0.16, 'sine', 0.003); noise(t, big ? 0.3 : 0.12, 1400, 300, 1.2, big ? 0.3 : 0.14); }),
  block: () => go(t => { tone(t, 0.08, 1300, 1100, 0.06, 'square'); noise(t, 0.06, 4000, 3000, 4, 0.05); }),
  combo: (n = 2) => go(t => {
    noise(t, 0.7, 300, 3200, 0.6, 0.35); // 쉬익
    const ch = n === 3 ? [262, 330, 392, 523] : [262, 330, 392];
    ch.forEach((f, i) => tone(t + 0.05 + i * 0.04, 0.9, f, f, 0.09, 'triangle', 0.02));
    tone(t, 0.6, 90, 40, 0.5, 'sine', 0.01); // 쿵
  }),
  weak: () => go(t => { tone(t, 0.18, 300, 250, 0.08, 'triangle'); }),
  steal: () => go(t => { tone(t, 0.5, 400, 160, 0.18, 'sawtooth', 0.01); noise(t, 0.3, 700, 200, 1, 0.15); }),
  wave: () => go(t => { [196, 262].forEach((f, i) => tone(t + i * 0.18, 0.5, f, f, 0.12, 'triangle', 0.03)); noise(t, 0.6, 200, 600, 0.5, 0.06); }),
  boss: () => go(t => { [98, 92, 87].forEach((f, i) => tone(t + i * 0.35, 0.6, f, f * 0.98, 0.3, 'sawtooth', 0.04)); }),
  gift: () => go(t => { tone(t, 0.12, 660, 660, 0.07, 'sine'); tone(t + 0.08, 0.2, 880, 880, 0.07, 'sine'); }),
  over: () => go(t => { [330, 262, 196, 131].forEach((f, i) => tone(t + i * 0.22, 0.5, f, f * 0.97, 0.13, 'triangle', 0.02)); }),
  clear: () => go(t => { tone(t, 0.15, 523, 523, 0.06, 'triangle'); tone(t + 0.1, 0.25, 784, 784, 0.06, 'triangle'); }),
};
