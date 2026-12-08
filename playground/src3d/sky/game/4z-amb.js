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
  6: { r: 53, sc: [0, 2, 3, 5, 7, 8, 11], pr: [0, 5, 3, 4], bpm: 60, pad: 'triangle', lead: 'sine', tint: '#e8cfa0', ta: .07 },    // 옛 도읍: 화성단조, 모랫빛
  7: { r: 64, sc: [0, 2, 4, 6, 7, 9, 11], pr: [0, 1, 4, 3], bpm: 76, pad: 'triangle', lead: 'sine', tint: '#bff0ff', ta: .05 }     // 첫바람 언덕: 리디아, 맑은 하늘빛
};
const ambCh = () => { if (!G || !G.Wd) return 0; const ch = G.Wd.ch; if (ch === 8) { if (dgOn()) return 0; const R = G.P.roam; return R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7; } return AMB[ch] ? ch : 0; };
let AMBS = null; // { ch, g, lp, pads, beat, step, bar }
const ambOn = () => !!AMBS;
function ambNote(f, d, type, v, t, rv) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.type = type; o.frequency.value = f; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v, t + Math.min(.08, d * .2)); g.gain.exponentialRampToValueAtTime(.0005, t + d);
  o.connect(g); g.connect(AMBS.g); if (rv) { const s = c.createGain(); s.gain.value = rv; g.connect(s); const b = abus(); if (b) s.connect(b); } o.start(t); o.stop(t + d + .05); }
function ambKick(t, v) { const c = A.ctx, o = c.createOscillator(), g = c.createGain(); o.frequency.setValueAtTime(120, t); o.frequency.exponentialRampToValueAtTime(42, t + .16); g.gain.setValueAtTime(v, t); g.gain.exponentialRampToValueAtTime(.0005, t + .28); o.connect(g); g.connect(AMBS.g); o.start(t); o.stop(t + .3); }
let AMBN = null;
function ambHat(t, v) { const c = A.ctx; if (!AMBN) { AMBN = c.createBuffer(1, c.sampleRate * .08, c.sampleRate); const d = AMBN.getChannelData(0); for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length); }
  const s = c.createBufferSource(), f = c.createBiquadFilter(), g = c.createGain(); s.buffer = AMBN; f.type = 'highpass'; f.frequency.value = 6000; g.gain.value = v; s.connect(f); f.connect(g); g.connect(AMBS.g); s.start(t); }
function ambStart(ch) { const c = A.ctx, M = AMB[ch], g = c.createGain(), lp = c.createBiquadFilter(); g.gain.value = 0; lp.type = 'lowpass'; lp.frequency.value = 1400; g.connect(lp); lp.connect(A.mus || A.master);
  g.gain.setTargetAtTime(.55, c.currentTime, 2); AMBS = { ch, g, lp, M, beat: 60 / M.bpm, nx: c.currentTime + .3, step: 0, bar: 0 }; }
function ambStop() { const c = A.ctx, S = AMBS; AMBS = null; if (!S || !c) return; S.g.gain.setTargetAtTime(0, c.currentTime, .6); setTimeout(() => { try { S.lp.disconnect(); } catch (e) {} }, 3000); }
// 음계 안 i번째 음(넘치면 한 옥타브 위)
const ambDeg = (M, i) => M.r + M.sc[((i % M.sc.length) + M.sc.length) % M.sc.length] + 12 * Math.floor(i / M.sc.length);
// 녹음한 곡(12/6 스팀 기준 '음악이 모두 코드 합성'): 장마다 CC0 곡(static/img/skymus/ch<n>.mp3, CREDITS.txt). 설정에서 '만든 곡'으로 바꿀 수 있어요.
// 곡이 흐르는 동안 코드 가락·화음은 쉬고, 싸울 때 북·방울 층만 위에 얹어요.
let TRK = null; // { ch, el, g, ok }
function trkStop() { const c = A.ctx, T = TRK; TRK = null; if (!T) return; try { T.g.gain.setTargetAtTime(0, c.currentTime, .8); } catch (e) {} setTimeout(() => { try { T.el.pause(); T.g.disconnect(); } catch (e) {} }, 3500); }
function trkTick(want) { const c = A.ctx; if (!want || OPT.mt === 'syn') { if (TRK) trkStop(); return false; } if (TRK && TRK.ch !== want) trkStop();
  if (!TRK) { const el = new Audio('/img/skymus/' + want + '.mp3?v=2'); /* want = 곡 이름(trkWant) */ el.loop = true; el.crossOrigin = 'anonymous'; el.preload = 'auto'; const T = TRK = { ch: want, el, g: c.createGain(), ok: 0 };
    T.g.gain.value = 0; try { c.createMediaElementSource(el).connect(T.g); T.g.connect(A.mus || A.master); } catch (e) { T.bad = 1; }
    el.addEventListener('playing', () => { T.ok = 1; T.g.gain.setTargetAtTime(.8, c.currentTime, 1.5); }); el.addEventListener('error', () => { T.bad = 1; });
    const pl = el.play(); if (pl && pl.catch) pl.catch(() => { T.retry = 1; }); }
  if (TRK.retry && c.state === 'running') { TRK.retry = 0; const pl = TRK.el.play(); if (pl && pl.catch) pl.catch(() => { TRK.retry = 1; }); }
  return TRK.ok && !TRK.bad; }
/* 12/7 BK 'BGM이 너무 크고 어울리지 않아, 장마다·장소마다 바뀌어야': 곡을 장소로 고른다.
   보스와 싸우는 중 boss · 어둠 굴 hollow · 바람탑 tower · 마을 town1~3(장마다 돌려 씀) · 들판 ch1~7. 마을 경계에서 왔다 갔다 하지 않게 2초 버틴 뒤 바꾼다. */
const TOWN_OF = [0, 1, 2, 3, 1, 2, 3, 1];
function trkWant() { if (!G || !G.Wd || !G.P) return 0; const P = G.P, ch = G.Wd.ch, R = P.roam; let k;
  if (G.t - (G.bossNear == null ? -99 : G.bossNear) < 4) k = 'boss';
  else if (ch === 8 && dgOn()) k = 'hollow'; else if (ch === 8 && R && R.tw) k = 'tower';
  else { const c = ch === 8 ? (R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7) : ch; if (!(c >= 1 && c <= 7)) return 0; k = inTown() ? 'town' + TOWN_OF[c] : 'ch' + c; }
  if (k === 'boss' || !G.trkK) { G.trkK = k; G.trkN = null; return k; }
  if (k !== G.trkK) { if (G.trkN !== k) { G.trkN = k; G.trkNT = G.t; } else if (G.t - G.trkNT > 2) { G.trkK = k; G.trkN = null; } } else G.trkN = null;
  return G.trkK; }
/* 12/7 r10 '음악을 빼면 세계가 조용하다': 장소마다 녹음 환경음(CC0)을 음악 밑에 깐다. 새·바람·파도·폭풍·굴 */
const BED_OF = { 1: 'birds', 2: 'wind', 3: 'sea', 4: 'birds', 5: 'storm', 6: 'sea', 7: 'wind' };
let BED = null;
function bedWant() { if (!G || !G.Wd || !G.P || A.muted) return 0; const ch = G.Wd.ch, R = G.P.roam; if (ch === 8 && dgOn()) return 'cave'; if (ch === 8 && R && R.tw) return 'wind';
  const c = ch === 8 ? (R && R.from >= 1 && R.from <= 7 ? R.from : R && R.src || 7) : ch; if (!(c >= 1 && c <= 7)) return 0; return inTown() ? 'birds' : BED_OF[c]; }
function bedTick(want) { const c = A.ctx; if (BED && BED.k !== want) { const B = BED; BED = null; try { B.g.gain.setTargetAtTime(0, c.currentTime, .8); } catch (e) {} setTimeout(() => { try { B.el.pause(); B.g.disconnect(); } catch (e) {} }, 3500); }
  if (BED && BED.retry && c.state === 'running') { BED.retry = 0; const B = BED, pl = B.el.play(); if (pl && pl.catch) pl.catch(() => { B.retry = 1; }); }
  if (!want || BED) return; const el = new Audio('/img/skymus/a_' + want + '.mp3?v=1'); el.loop = true; el.crossOrigin = 'anonymous'; const B = BED = { k: want, el, g: c.createGain() };
  B.g.gain.value = 0; try { c.createMediaElementSource(el).connect(B.g); B.g.connect(A.mus || A.master); } catch (e) { return; }
  el.addEventListener('playing', () => B.g.gain.setTargetAtTime(.55, c.currentTime, 2)); const pl = el.play(); if (pl && pl.catch) pl.catch(() => { B.retry = 1; }); }
function ambTick() { const c = A.ctx; if (!c) return; bedTick(OPT.mt !== 'syn' ? bedWant() : 0); const want = A.muted ? 0 : ambCh(); const rec = trkTick(!A.muted && OPT.mt !== 'syn' ? trkWant() : 0);
  if (AMBS && AMBS.ch !== want) ambStop(); if (!AMBS && want) ambStart(want); if (!AMBS) return;
  const S = AMBS, M = S.M, P = G.P; // 싸움 층(12/6 4차 평가 '싸워도 음악이 그대로'): 쫓기면 북·빠르기, 보스면 더 빠르고 낮은 울림
  if (!S.ck || G.t - S.ck > .5) { S.ck = G.t; S.boss = G.mobs.some(m => m.D.boss && !m.dead && m.st !== 'idle' && hyp(m.x - P.x, m.y - P.y) < 14); S.fight = S.boss || G.t - (G.fightT || -99) < 5 || G.mobs.some(m => !m.dead && m.st === 'chase' && hyp(m.x - P.x, m.y - P.y) < 8);
    S.beat = 60 / (M.bpm * (S.boss ? 1.3 : S.fight ? 1.18 : 1)); S.lp.frequency.setTargetAtTime(S.boss ? 2600 : S.fight ? 2000 : 1400, c.currentTime, .8); }
  while (S.nx < c.currentTime + .25) { const t = S.nx, b = S.step % 8, root = M.pr[S.bar % M.pr.length];
    if (S.fight && !rec) { if (b % 2 === 0) ambKick(t, S.boss ? .16 : .11); else ambHat(t, S.boss ? .05 : .035); if (S.boss) ambNote(MIDI(ambDeg(M, root) - 24), S.beat * .9, 'sawtooth', .025, t, 0); }
    if (rec) { S.step++; if (S.step % 8 === 0) S.bar++; S.nx += S.beat; continue; }
    if (b === 0) { for (const k of [0, 2, 4]) ambNote(MIDI(ambDeg(M, root + k) - 12), S.beat * 8.4, M.pad, k ? .022 : .03, t, .25); ambNote(MIDI(ambDeg(M, root) - 24), S.beat * 8, 'sine', .05, t, 0); }
    // 가락: 박자마다 40% 확률, 화음 음 둘레를 걷듯이
    if (b % 2 === 0 && Math.random() < .42) { S.mel = (S.mel == null ? root + 4 : S.mel) + pick([-2, -1, 1, 1, 2, 0]); S.mel = Math.max(root, Math.min(root + 9, S.mel)); ambNote(MIDI(ambDeg(M, S.mel)), S.beat * rnd(1.4, 2.6), M.lead, .03, t + rnd(0, .04), .5); }
    if (b === 4 && Math.random() < .3) ambNote(MIDI(ambDeg(M, root + 7)), S.beat * 3, 'sine', .016, t, .6);
    S.nx += S.beat; S.step++; if (S.step % 8 === 0) S.bar++; } }
// 색감(12/6): 화면을 덮어 바래게 하지 않고, 낮 햇살 줄기 + 장마다 떠다니는 것(꽃가루·풍차 잎·물안개·거꾸로 잎·불티·모래먼지·바람 줄)만 더해요.
const AMB_P = { 1: ['#fff3b0', 'dot', 1], 2: ['#e8b060', 'leaf', 1], 3: ['#e6fbff', 'mist', 0], 4: ['#a8e070', 'leaf', -1], 5: ['#cfe0ff', 'spark', 1], 6: ['#f0dcb0', 'dot', .5], 7: ['#ffffff', 'streak', 1] };
/* 12/8 BK '빛이 비춰 겹쳐지는 에셋이 뭉개진다': 화면 햇살 줄기를 맨 위(더하기)에 그려 집·인물·적이 하얗게 바랬음 → 하늘 바로 뒤(섬보다 먼저)에 그려 하늘·구름에만 비침 */
function ambShafts(cw, ch) { const k = ambCh(); if (!k || G.ambOff || OPT.q === 'lo') return; const M = AMB[k], t = G.t;
  x.save(); x.globalCompositeOperation = 'lighter'; // 햇살 줄기: 왼쪽 위에서 비스듬히, 천천히 숨 쉬듯
  const fk = G.sunK = (G.sunK == null ? 1 : G.sunK) + ((G.t - (G.fightT || -99) < 3 ? .4 : 1) - (G.sunK == null ? 1 : G.sunK)) * .04; /* r16: 싸우는 동안 햇살 줄기는 40%(효과 빛과 겹쳐 하얗게 날지 않게) */
  for (let i = 0; i < 3; i++) { const a = M.ta * fk * (.9 + .35 * Math.sin(t * .23 + i * 2.1)), x0 = cw * (.12 + i * .22) + Math.sin(t * .05 + i) * 30, w = cw * (.07 + i * .025);
    const g = x.createLinearGradient(x0, 0, x0 + ch * .5, ch); g.addColorStop(0, M.tint); g.addColorStop(1, 'rgba(0,0,0,0)'); x.globalAlpha = a; x.fillStyle = g;
    x.beginPath(); x.moveTo(x0, 0); x.lineTo(x0 + w, 0); x.lineTo(x0 + w + ch * .5, ch); x.lineTo(x0 + ch * .5, ch); x.closePath(); x.fill(); }
  x.restore(); }
function ambGrade(cw, ch) { const k = ambCh(); if (!k || G.ambOff || OPT.q === 'lo') return; const M = AMB[k], t = G.t, P = AMB_P[k];
  x.save();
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
// 마을 랜드마크(12/6 4차 평가 '마을이 장마다 같은 배치'): 배치는 그대로 두고(길 익힌 것 유지) 장마다 마을 가장자리에 그 장만의 큰 표지 하나.
function lmSpot(Wd, O) { const T = Wd.islands[Wd.town]; if (!T) return null; for (let i = 0; i < 30; i++) { const p = funSpot(T.cx, T.cy, T.r * .5, T.r * .85, O); if (p && Object.values(Wd.npcAt || {}).every(([nx, ny]) => hyp(nx - p.x, ny - p.y) > 2.4)) return p; } return null; }
function lmDraw(o, sx, sy, t) { const ch = G.Wd.ch, ol = '#3a2a1c'; x.save(); x.lineJoin = 'round'; x.lineWidth = 2.5; x.strokeStyle = ol;
  const sh = (w) => { x.fillStyle = 'rgba(0,0,0,.25)'; x.beginPath(); x.ellipse(sx, sy + 2, w, w * .42, 0, 0, TAU); x.fill(); };
  const poly = (pts, c) => { x.fillStyle = c; x.beginPath(); pts.forEach(([a, b], i) => i ? x.lineTo(sx + a, sy + b) : x.moveTo(sx + a, sy + b)); x.closePath(); x.fill(); x.stroke(); };
  if (ch === 1) { sh(26); x.strokeStyle = '#5a8a3a'; x.lineWidth = 6; x.beginPath(); x.moveTo(sx, sy); x.quadraticCurveTo(sx + 8, sy - 60, sx + 2, sy - 118); x.stroke(); x.lineWidth = 2;
    for (let i = 0; i < 26; i++) { const a = i / 26 * TAU + Math.sin(t * .6) * .05, r = 34 + (i % 3) * 3; x.strokeStyle = 'rgba(255,255,255,.85)'; x.beginPath(); x.moveTo(sx + 2, sy - 118); x.lineTo(sx + 2 + Math.cos(a) * r, sy - 118 + Math.sin(a) * r * .9); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(sx + 2 + Math.cos(a) * r, sy - 118 + Math.sin(a) * r * .9, 3, 0, TAU); x.fill(); }
    x.fillStyle = '#c8a860'; x.beginPath(); x.arc(sx + 2, sy - 118, 8, 0, TAU); x.fill(); }
  else if (ch === 2) { sh(30); poly([[-18, 0], [18, 0], [11, -110], [-11, -110]], '#d8c0a0'); poly([[-15, -110], [15, -110], [0, -132]], '#a84a3a'); x.save(); x.translate(sx, sy - 100); x.rotate(t * .8);
    for (let i = 0; i < 4; i++) { x.rotate(TAU / 4); x.fillStyle = '#f0e6d0'; x.beginPath(); x.rect(-5, 6, 10, 56); x.fill(); x.stroke(); } x.restore(); x.fillStyle = ol; x.beginPath(); x.arc(sx, sy - 100, 4, 0, TAU); x.fill(); }
  else if (ch === 3) { sh(24); poly([[-16, 0], [16, 0], [9, -120], [-9, -120]], '#f0ece0'); for (let i = 0; i < 3; i++) poly([[-15 + i * 2.2, -20 - i * 38], [15 - i * 2.2, -20 - i * 38], [14 - i * 2.2, -34 - i * 38], [-14 + i * 2.2, -34 - i * 38]], '#c84a3a');
    poly([[-12, -120], [12, -120], [12, -138], [-12, -138]], '#ffe69a'); poly([[-14, -138], [14, -138], [0, -152]], '#3a4a5a'); const a = t * 1.2; x.globalAlpha = .25; x.fillStyle = '#fff6c0'; x.beginPath(); x.moveTo(sx, sy - 129); x.lineTo(sx + Math.cos(a) * 160, sy - 129 + Math.sin(a) * 30 - 14); x.lineTo(sx + Math.cos(a) * 160, sy - 129 + Math.sin(a) * 30 + 14); x.closePath(); x.fill(); }
  else if (ch === 4) { sh(34); x.fillStyle = '#6a4a30'; x.beginPath(); x.moveTo(sx - 10, sy); x.lineTo(sx + 10, sy); x.lineTo(sx + 7, sy - 70); x.lineTo(sx - 7, sy - 70); x.closePath(); x.fill(); x.stroke();
    for (let i = 0; i < 7; i++) { const a = -Math.PI / 2 + (i - 3) * .42; x.strokeStyle = '#6a4a30'; x.lineWidth = 4; x.beginPath(); x.moveTo(sx, sy - 70); x.quadraticCurveTo(sx + Math.cos(a) * 30, sy - 90, sx + Math.cos(a) * 46, sy - 120 + Math.abs(i - 3) * 8); x.stroke(); }
    x.fillStyle = '#7ac85a'; x.strokeStyle = ol; x.lineWidth = 2; x.beginPath(); x.ellipse(sx, sy - 30, 44, 22, 0, Math.PI, TAU); x.fill(); x.stroke(); }
  else if (ch === 5) { sh(22); poly([[-12, 0], [12, 0], [4, -140], [-4, -140]], '#8a8a98'); for (let i = 0; i < 4; i++) poly([[-12 + i * 2, -20 - i * 32], [12 - i * 2, -20 - i * 32], [0, -34 - i * 32]], '#6a6a78');
    const on = Math.sin(t * 3.7) > .85; x.strokeStyle = on ? '#e8f8ff' : '#9fe4ff'; x.lineWidth = on ? 3 : 1.5; x.globalAlpha = on ? 1 : .5; x.beginPath(); x.moveTo(sx, sy - 140); x.lineTo(sx + 6, sy - 156); x.lineTo(sx - 4, sy - 166); x.lineTo(sx + 3, sy - 184); x.stroke(); }
  else if (ch === 6) { sh(30); poly([[-20, 0], [20, 0], [16, -96], [-16, -96]], '#b8a888'); poly([[-16, -96], [16, -96], [18, -104], [-18, -104]], '#9a8a6a'); x.fillStyle = '#2a2220'; x.beginPath(); x.arc(sx, sy - 70, 9, Math.PI, TAU); x.rect(sx - 9, sy - 70, 18, 14); x.fill();
    x.save(); x.translate(sx, sy - 82); x.rotate(Math.sin(t * 1.4) * .18); x.fillStyle = '#c89a3a'; x.beginPath(); x.moveTo(-7, 0); x.quadraticCurveTo(-8, -14, 0, -14); x.quadraticCurveTo(8, -14, 7, 0); x.closePath(); x.fill(); x.stroke(); x.restore();
    poly([[16, -104], [20, -104], [26, -118], [18, -112]], '#9a8a6a'); }
  else if (ch === 7) { sh(26); poly([[-14, 0], [14, 0], [8, -128], [0, -138], [-8, -128]], '#e8e4dc'); x.strokeStyle = '#8ad0f0'; x.lineWidth = 2; for (let i = 0; i < 3; i++) { x.beginPath(); x.arc(sx, sy - 40 - i * 30, 6, 0, TAU); x.stroke(); }
    for (let i = 0; i < 3; i++) { const yy = sy - 60 - i * 26, wv = Math.sin(t * 4 + i) * 6; x.strokeStyle = ['#ff8a8a', '#8ad0f0', '#ffd166'][i]; x.lineWidth = 3; x.beginPath(); x.moveTo(sx + 8, yy); x.quadraticCurveTo(sx + 30, yy - 6 + wv, sx + 52, yy + wv); x.stroke(); } }
  x.restore(); }
