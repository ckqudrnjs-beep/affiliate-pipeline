// 장마다 배경 음악·색감(12/6 3차 평가 '분위기 5점'): 소리로 만든 잔잔한 화음 + 그 장 음계의 느린 가락. 하늘은 늘 낮(색감은 은은하게만).
// 어둠 굴 안에서는 굴 소리(4w-dungeon.js)만 나요. 떠도는 섬·바람탑은 원래 장의 음악을 빌려 써요.
const MIDI = n => 440 * Math.pow(2, (n - 69) / 12);
// r: 으뜸음(MIDI), sc: 음계(반음), pr: 화음 진행(음계 안 몇 번째 음에서 쌓을지), bpm, pad: 화음 소리, lead: 가락 소리, tint: 색감, ta: 색감 세기
const AMB = {
  1: { r: 62, sc: [0, 2, 4, 7, 9], pr: [0, 3, 1, 4], bpm: 72, pad: 'triangle', lead: 'sine', tint: '#ffe2a8', ta: .10 },       // 들꽃 섬: 따뜻한 오음계
  2: { r: 60, sc: [0, 2, 4, 5, 7, 9, 11], pr: [0, 5, 3, 4], bpm: 80, pad: 'triangle', lead: 'triangle', tint: '#ffd08a', ta: .10 }, // 풍차: 밝은 장조, 조금 빠르게
  3: { r: 57, sc: [0, 2, 3, 5, 7, 8, 10], pr: [0, 5, 6, 4], bpm: 66, pad: 'sawtooth', lead: 'sine', tint: '#9fd6d0', ta: .10 },    // 녹슨 하늘항: 단조, 물빛
  4: { r: 55, sc: [0, 2, 3, 5, 7, 9, 10], pr: [0, 3, 6, 4], bpm: 64, pad: 'triangle', lead: 'sine', tint: '#b8e6a0', ta: .11 },   // 거꾸로 숲: 도리아, 숲빛
  5: { r: 58, sc: [0, 1, 4, 5, 7, 8, 10], pr: [0, 1, 5, 0], bpm: 84, pad: 'sawtooth', lead: 'triangle', tint: '#a8c4ff', ta: .12 }, // 번개 둥지: 긴장, 푸른빛
  6: { r: 53, sc: [0, 2, 3, 5, 7, 8, 11], pr: [0, 5, 3, 4], bpm: 60, pad: 'triangle', lead: 'sine', tint: '#e8cfa0', ta: .11 },    // 옛 도읍: 화성단조, 모랫빛
  7: { r: 64, sc: [0, 2, 4, 6, 7, 9, 11], pr: [0, 1, 4, 3], bpm: 76, pad: 'triangle', lead: 'sine', tint: '#bff0ff', ta: .10 }     // 첫바람 언덕: 리디아, 맑은 하늘빛
};
const ambCh = () => { if (!G || !G.Wd) return 0; const ch = G.Wd.ch; if (ch === 8) { if (dgOn()) return 0; const R = G.P.roam; return R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7; } return AMB[ch] ? ch : 0; };
let AMBS = null; // { ch, g, lp, pads, beat, step, bar }
const ambOn = () => !!AMBS;
function ambNote(f, d, type, v, t, rv) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.08, d * .2)); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g); g.connect(AMBS.g); if (rv) { const s = c.createGain(); s.gain.value = rv; g.connect(s); const b = abus(); if (b) s.connect(b); } o.start(t); o.stop(t + d + .05); }
function ambStart(ch) { const c = A.ctx, M = AMB[ch], g = c.createGain(), lp = c.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 1400; g.connect(lp); lp.connect(A.master);
  g.gain.setTargetAtTime(.55, c.currentTime, 2); AMBS = { ch, g, lp, M, beat: 60 / M.bpm, nx: c.currentTime + .3, step: 0, bar: 0 }; }
function ambStop() { const c = A.ctx, S = AMBS; AMBS = null; if (!S || !c) return; S.g.gain.setTargetAtTime(0, c.currentTime, .6); setTimeout(() => { try { S.lp.disconnect(); } catch (e) {} }, 3000); }
// 음계 안 i번째 음(넘치면 한 옥타브 위)
const ambDeg = (M, i) => M.r + M.sc[((i % M.sc.length) + M.sc.length) % M.sc.length] + 12 * Math.floor(i / M.sc.length);
function ambTick() { const c = A.ctx; if (!c) return; const want = A.muted ? 0 : ambCh();
  if (AMBS && AMBS.ch !== want) ambStop(); if (!AMBS && want) ambStart(want); if (!AMBS) return;
  const S = AMBS, M = S.M; // 조금 앞서 다음 박자들을 미리 잡아 둔다(끊기지 않게)
  while (S.nx < c.currentTime + .25) { const t = S.nx, b = S.step % 8, root = M.pr[S.bar % M.pr.length];
    if (b === 0) { for (const k of [0, 2, 4]) ambNote(MIDI(ambDeg(M, root + k) - 12), S.beat * 8.4, M.pad, k ? .022 : .03, t, .25); ambNote(MIDI(ambDeg(M, root) - 24), S.beat * 8, 'sine', .05, t, 0); }
    // 가락: 박자마다 40% 확률, 화음 음 둘레를 걷듯이
    if (b % 2 === 0 && Math.random() < .42) { S.mel = (S.mel == null ? root + 4 : S.mel) + pick([-2, -1, 1, 1, 2, 0]); S.mel = Math.max(root, Math.min(root + 9, S.mel)); ambNote(MIDI(ambDeg(M, S.mel)), S.beat * rnd(1.4, 2.6), M.lead, .03, t + rnd(0, .04), .5); }
    if (b === 4 && Math.random() < .3) ambNote(MIDI(ambDeg(M, root + 7)), S.beat * 3, 'sine', .016, t, .6);
    S.nx += S.beat; S.step++; if (S.step % 8 === 0) S.bar++; } }
// 색감(12/6): 화면을 덮어 바래게 하지 않고, 낮 햇살 줄기 + 장마다 떠다니는 것(꽃가루·풍차 잎·물안개·거꾸로 잎·불티·모래먼지·바람 줄)만 더해요.
const AMB_P = { 1: ['#fff3b0', 'dot', 1], 2: ['#e8b060', 'leaf', 1], 3: ['#e6fbff', 'mist', 0], 4: ['#a8e070', 'leaf', -1], 5: ['#cfe0ff', 'spark', 1], 6: ['#f0dcb0', 'dot', .5], 7: ['#ffffff', 'streak', 1] };
function ambGrade(cw, ch) { const k = ambCh(); if (!k || G.ambOff) return; const M = AMB[k], t = G.t, P = AMB_P[k];
  x.save(); x.globalCompositeOperation = 'lighter'; // 햇살 줄기: 왼쪽 위에서 비스듬히, 천천히 숨 쉬듯
  for (let i = 0; i < 3; i++) { const a = M.ta * (.9 + .35 * Math.sin(t * .23 + i * 2.1)), x0 = cw * (.12 + i * .22) + Math.sin(t * .05 + i) * 30, w = cw * (.07 + i * .025);
    const g = x.createLinearGradient(x0, 0, x0 + ch * .5, ch); g.addColorStop(0, M.tint); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g;
    x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0 + w, 0); x.lineTo(x0 + w + ch * .5, ch); x.lineTo(x0 + ch * .5, ch); x.closePath(); x.fill(); }
  x.globalCompositeOperation = 'source-over';
  for (let i = 0; i < 28; i++) { const s1 = (i * 0.6180339) % 1, s2 = (i * 0.4142135) % 1, sp = 10 + s2 * 22, dir = P[2];
    let px = (s1 * (cw + 80) + t * sp * (P[1] === 'streak' ? 9 : 1.6)) % (cw + 80) - 40, py = (s2 * ch + t * sp * dir * .7 + Math.sin(t * .8 + i) * 12) % ch; if (py < 0) py += ch;
    x.globalAlpha = (P[1] === 'mist' ? .1 : .35) * (.6 + .4 * Math.sin(t * 1.3 + i)); x.fillStyle = P[0]; x.strokeStyle = P[0];
    if (P[1] === 'dot') { x.beginPath(); x.arc(px, py, 1.8 + (i % 3) * .7, 0, TAU); x.fill(); }
    else if (P[1] === 'leaf') { x.save(); x.translate(px, py); x.rotate(t * (1 + i % 3) + i); x.beginPath(); x.ellipse(0, 0, 4.2, 2, 0, 0, TAU); x.fill(); x.restore(); }
    else if (P[1] === 'mist') { if (i % 3) continue; x.beginPath(); x.ellipse(px, py, 70 + s1 * 60, 14 + s2 * 10, 0, 0, TAU); x.fill(); }
    else if (P[1] === 'spark') { if (Math.sin(t * 6 + i * 3) < .6) continue; x.lineWidth = 1.2; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 3, py + 5); x.lineTo(px - 1, py + 8); x.stroke(); }
    else if (P[1] === 'streak') { if (i % 2) continue; x.lineWidth = 1; x.beginPath(); x.moveTo(px, py); x.lineTo(px + 26 + s1 * 20, py - 3); x.stroke(); } }
  x.restore(); }
