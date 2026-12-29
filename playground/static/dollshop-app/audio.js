/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 얼음! 인형가게: 소리는 전부 그 자리에서 합성(음원 파일 0). 배경음은 우리가 지은 밤의 오르골 가락.
const LS = 'ds_mute'; let AC = null, out = null, bgm = null, nb = null, hum = null, mute = false; try { mute = localStorage.getItem(LS) === '1'; } catch (e) { mute = false; }
const now = () => AC.currentTime;
function init() {
  if (AC) { if (AC.state !== 'running') AC.resume().catch(() => {}); return true; }
  try { AC = new (window.AudioContext || window.webkitAudioContext)(); } catch (e) { return false; }
  const comp = AC.createDynamicsCompressor(); comp.threshold.value = -16; comp.ratio.value = 4; out = AC.createGain(); out.gain.value = mute ? 0 : .8; out.connect(comp); comp.connect(AC.destination);
  nb = AC.createBuffer(1, AC.sampleRate, AC.sampleRate); const d = nb.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = Math.random() * 2 - 1;
  // 빛 속 긴장음: 낮게 웅웅
  const o = AC.createOscillator(), o2 = AC.createOscillator(), g = AC.createGain(), f = AC.createBiquadFilter(); o.type = 'sawtooth'; o2.type = 'sawtooth'; o.frequency.value = 110; o2.frequency.value = 110.7; f.type = 'lowpass'; f.frequency.value = 500; g.gain.value = 0; o.connect(f); o2.connect(f); f.connect(g); g.connect(out); o.start(); o2.start(); hum = { g, f, o, o2 };
  return true;
}
function tone(fr, d, o = {}) { if (!AC) return; const t = now() + (o.at || 0), q = AC.createOscillator(), g = AC.createGain(); q.type = o.type || 'triangle'; q.frequency.setValueAtTime(fr, t); if (o.to) q.frequency.exponentialRampToValueAtTime(o.to, t + d); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .15, t + (o.a || .005)); g.gain.exponentialRampToValueAtTime(.0001, t + d); q.connect(g); g.connect(o.dst || out); q.start(t); q.stop(t + d + .03); }
function noise(d, o = {}) { if (!AC) return; const t = now() + (o.at || 0), s = AC.createBufferSource(), f = AC.createBiquadFilter(), g = AC.createGain(); s.buffer = nb; s.loop = true; f.type = o.ft || 'bandpass'; f.frequency.setValueAtTime(o.f || 1200, t); if (o.to) f.frequency.exponentialRampToValueAtTime(o.to, t + d); f.Q.value = o.q || .8; g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(o.v || .2, t + (o.a || .01)); g.gain.exponentialRampToValueAtTime(.0001, t + d); s.connect(f); f.connect(g); g.connect(o.dst || out); s.start(t, Math.random() * .5); s.stop(t + d + .02); }
export const S = {
  init, get muted() { return mute; }, toggle() { mute = !mute; try { localStorage.setItem(LS, mute ? '1' : '0'); } catch (e) { /* 저장 못 해도 */ } if (out) out.gain.setTargetAtTime(mute ? 0 : .8, now(), .03); return mute; },
  pat(run) { noise(.06, { f: run ? 700 : 500, v: run ? .05 : .03, q: 1.5 }); },   // 솜 발소리
  slipper() { noise(.22, { f: 1800, to: 900, v: .07, q: .6, a: .06 }); },          // 주인 슬리퍼 끄는 소리
  // 사탕 줍기. d: 내 기록보다 빠르면 -1(위로 튀는 두 음), 늦으면 1(아래로 처지는 두 음)
  candy(n, d) { const f = 660 * Math.pow(2, Math.min(n, 12) / 12); tone(f, .14, { type: 'sine', v: .14 }); if (d < 0) { tone(f * 1.5, .1, { type: 'sine', v: .1, at: .06 }); tone(f * 2, .26, { type: 'triangle', v: .1, at: .13 }); } else if (d > 0) tone(f * .75, .3, { type: 'triangle', v: .12, at: .08, to: f * .6 }); else tone(f * 1.5, .18, { type: 'sine', v: .08, at: .05 }); },
  tick() { tone(2100, .025, { type: 'sine', v: .035 }); },
  near() { tone(1250, .05, { type: 'triangle', v: .09 }); },
  record() { [784, 1047, 1319, 1568].forEach((f, i) => tone(f, .32, { type: 'triangle', v: .12, at: i * .07 })); },
  freeze() { tone(1568, .08, { type: 'sine', v: .05 }); },
  perfect(c) { [1047, 1319, 1568, 2093].slice(0, 2 + Math.min(2, c)).forEach((f, i) => tone(f * (1 + Math.min(c, 6) * .02), .25, { type: 'triangle', v: .11, at: i * .05 })); noise(.4, { f: 6000, v: .05, q: .4 }); },
  safe() { tone(880, .12, { type: 'sine', v: .06 }); },
  rustle() { for (let i = 0; i < 4; i++) noise(.06, { f: 3600 + i * 1100, v: .12, q: 1.4, at: i * .055, a: .006 }); },   // 사탕 봉지 바스락
  open() { noise(.3, { f: 700, to: 260, v: .07, q: .8, a: .05 }); tone(392, .14, { type: 'triangle', v: .1, at: .08 }); tone(587, .26, { type: 'triangle', v: .11, at: .2 }); },   // 문이 끼익 열림
  drop(n) { tone(1400 - Math.min(n, 10) * 60, .07, { type: 'sine', v: .07 }); noise(.05, { f: 2600, v: .04, q: 1.2 }); },   // 사탕이 바닥에 톡
  eat() { noise(.06, { f: 1900, v: .11, q: 2.2 }); noise(.07, { f: 1300, v: .1, q: 2.2, at: .08 }); tone(330, .1, { type: 'sine', v: .07, to: 190, at: .02 }); },   // 주인이 사탕을 냠
  phew() { noise(.32, { f: 2200, to: 800, v: .05, q: .5, a: .1 }); },   // 휴
  huh() { tone(320, .18, { type: 'square', v: .07, to: 520 }); tone(520, .25, { type: 'square', v: .06, at: .2, to: 760 }); },     // 어?
  warn() { for (let i = 0; i < 2; i++) noise(.16, { f: 1500, to: 800, v: .09, at: i * .22, a: .04 }); tone(200, .1, { type: 'square', v: .04, at: .44 }); },
  squeak() { tone(1300, .09, { type: 'square', v: .09, to: 1900 }); tone(1900, .12, { type: 'square', v: .08, at: .09, to: 1200 }); },
  caught() { tone(500, .5, { type: 'triangle', to: 180, v: .18 }); tone(160, .3, { type: 'sine', v: .2, at: .1, to: 80 }); [784, 659, 523].forEach((f, i) => tone(f, .2, { at: .4 + i * .12, type: 'square', v: .05 })); },
  deliver(n) { const k = Math.min(n, 10); for (let i = 0; i < 3 + k; i++) tone(523 * Math.pow(2, (i * 2 % 12) / 12) * (1 + (i / 7 | 0)), .14, { type: 'triangle', v: .09, at: i * .05 }); },
  win() { [523, 659, 784, 1047, 1319].forEach((f, i) => tone(f, .3, { at: i * .1, type: 'triangle', v: .12 })); }, lose() { [523, 466, 392, 330].forEach((f, i) => tone(f, .3, { at: i * .14, type: 'triangle', v: .1 })); },
  star(i) { tone(1047 * Math.pow(1.25, i), .3, { type: 'triangle', v: .14 }); tone(2093 * Math.pow(1.25, i), .2, { type: 'sine', v: .06, at: .04 }); },
  click() { tone(900, .05, { type: 'square', v: .04 }); },
  light(on, k) { if (!AC) return; hum.g.gain.setTargetAtTime(on ? .03 + k * .05 : 0, now(), on ? .05 : .2); hum.f.frequency.setTargetAtTime(400 + k * 900, now(), .1); },
  music(on) { if (!AC) return; if (!on) { if (bgm) { clearInterval(bgm.t); bgm.g.gain.setTargetAtTime(0, now(), .2); bgm = null; } return; } if (bgm) return; const g = AC.createGain(); g.gain.value = .32; g.connect(out); bgm = { g, i: 0, at: now() + .1, t: 0 }; const q = bgm; const run = () => { if (q.at < now()) q.at = now() + .05; while (q.at < now() + .25) { stepM(q); q.at += .2; q.i = (q.i + 1) % 64; } }; q.t = setInterval(run, 70); run(); },
};
// 오르골: 다장조 살금살금 걸음 가락(우리 것). 0 = 쉼
const MEL = [72, 0, 76, 0, 79, 0, 76, 74, 72, 0, 0, 0, 74, 0, 77, 0, 81, 0, 79, 77, 76, 0, 0, 0, 72, 0, 76, 79, 84, 0, 83, 81, 79, 0, 76, 0, 77, 76, 74, 0, 71, 0, 74, 0, 72, 0, 0, 0, 69, 0, 72, 76, 77, 0, 76, 74, 72, 0, 71, 0, 72, 0, 0, 0];
const BASS = [48, 55, 52, 55, 50, 57, 53, 57, 48, 55, 52, 55, 47, 55, 50, 55];
const mf = m => 440 * Math.pow(2, (m - 69) / 12);
function stepM(q) { const o = { dst: q.g, at: Math.max(0, q.at - now()) }, m = MEL[q.i]; if (m) { tone(mf(m), .5, { ...o, type: 'sine', v: .1 }); tone(mf(m) * 3, .2, { ...o, type: 'sine', v: .02 }); } if (q.i % 4 === 0) tone(mf(BASS[(q.i / 4) % 16]), .5, { ...o, type: 'triangle', v: .08 }); if (q.i % 2 === 1) noise(.03, { ...o, f: 5000, v: .015 }); }
