/* ---------- 소리·화면 효과 키우기 (2026-12-06, BK '이펙트와 소리로 효과 극대화')
   - 울림(짧은 메아리) 버스: 기술 소리가 공간에 퍼지게
   - 기술 31개마다 따로 만든 소리(시작음 + 몸통 + 꼬리), 궁극기는 올라가는 소리 → 쾅
   - 맞는 소리는 높낮이를 조금씩 바꾸고, 한꺼번에 많이 맞으면 소리 수를 줄임
   - 궁극기 동안 화면 가장자리 집중선 + 직업 색 테두리 ---------- */
function abus() { const c = A.ctx; if (!c) return null; if (A.rev) return A.rev;
  const inp = c.createGain(), dl = c.createDelay(.5), fb = c.createGain(), lp = c.createBiquadFilter(), out = c.createGain();
  dl.delayTime.value = .13; fb.gain.value = .38; lp.type = 'lowpass'; lp.frequency.value = 2400; out.gain.value = .55;
  inp.connect(dl); dl.connect(lp); lp.connect(fb); fb.connect(dl); lp.connect(out); out.connect(A.master); return A.rev = inp; }
// SPM: 지금 내는 소리 전체 높낮이 배수(같은 기술도 매번 조금씩 다르게, 갈래마다 다르게, 연타하면 올라가게)
let SPM = 1;
// t2: 소리 하나(울림 보내기·좌우 위치)
function t2(f, d, type, v, f2, delay, rv) { const c = A.ctx; if (!c || A.muted) return; f *= SPM; if (f2) f2 *= SPM; const t = c.currentTime + (delay || 0), o = c.createOscillator(), g = c.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t); if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + d);
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .2, t + .008); g.gain.exponentialRampToValueAtTime(.001, t + d);
  o.connect(g); g.connect(A.master); if (rv) { const s = c.createGain(); s.gain.value = rv; g.connect(s); s.connect(abus()); } o.start(t); o.stop(t + d + .03); }
// n2: 잡음(필터가 움직이는 쉭 소리)
function n2(d, v, f0, f1, q, delay, rv, type) { const c = A.ctx; if (!c || A.muted) return; f0 *= SPM; if (f1) f1 *= SPM; const t = c.currentTime + (delay || 0), n = Math.ceil(c.sampleRate * d), b = c.createBuffer(1, n, c.sampleRate), ch = b.getChannelData(0);
  for (let i = 0; i < n; i++) ch[i] = Math.random() * 2 - 1; const s = c.createBufferSource(); s.buffer = b; const f = c.createBiquadFilter(); f.type = type || 'bandpass'; f.Q.value = q || 1;
  f.frequency.setValueAtTime(f0, t); if (f1) f.frequency.exponentialRampToValueAtTime(f1, t + d); const g = c.createGain(); g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(v || .2, t + Math.min(.03, d * .2)); g.gain.exponentialRampToValueAtTime(.001, t + d);
  s.connect(f); f.connect(g); g.connect(A.master); if (rv) { const r = c.createGain(); r.gain.value = rv; g.connect(r); r.connect(abus()); } s.start(t); }
const boom = (v, dl) => { t2(90, .5, 'sine', v || .45, 32, dl, .3); n2(.4, (v || .45) * .7, 400, 80, .7, dl, .25, 'lowpass'); };
const swish = (v, f0, f1, dl) => n2(.22, v || .28, f0 || 600, f1 || 3200, 1.4, dl, .15);
const chime = (fs, v, dl, gap) => fs.forEach((f, i) => t2(f, .7, 'sine', v || .09, null, (dl || 0) + i * (gap || .05), .5));
// 기술마다 소리. 반환 true면 옛 소리 대신 씀
const SKSFX = {
  // 방패지기: 무겁고 쇠 소리
  pierce: () => { swish(.3, 900, 3600); t2(520, .12, 'square', .06, 260, .03); },
  sweep: () => { swish(.34, 400, 2600); swish(.2, 700, 3000, .07); t2(140, .2, 'triangle', .14, 70, .05); },
  bash: () => { boom(.32); t2(1400, .25, 'triangle', .07, 900, 0, .4); },
  hold: () => { t2(220, .5, 'sine', .14, 330, 0, .5); chime([660, 880], .05, .05); },
  shout: () => { t2(150, .45, 'sawtooth', .13, 110, 0, .4); t2(225, .45, 'sawtooth', .08, 160, .02, .4); n2(.4, .15, 300, 900, .8); },
  flag: () => { n2(.35, .14, 800, 1800, 1.2); chime([523, 659, 784], .08, .05, .06); },
  // 바람술사: 바람·번개
  gust: () => { n2(.45, .32, 300, 2400, .8, 0, .3); },
  twister: () => { n2(.9, .3, 200, 1600, .6, 0, .4); n2(.9, .15, 1600, 300, 1.5, .1, .3); },
  bolt: () => { n2(.08, .45, 4000, 1500, 2); t2(1800, .12, 'square', .08, 200, 0, .3); boom(.18, .04); },
  chain: () => { for (let i = 0; i < 3; i++) { n2(.07, .35, 3500, 1200, 2, i * .07); t2(1500 - i * 200, .08, 'square', .05, 300, i * .07); } },
  cloud: () => { n2(.7, .18, 500, 900, .5, 0, .4); chime([392, 494], .05, .1); },
  mist: () => { n2(1, .16, 300, 700, .4, 0, .5); },
  // 떠돌이 검객: 빠르고 날카로움
  slash3: () => { for (let i = 0; i < 3; i++) swish(.26, 700 + i * 200, 3600, i * .09); },
  whirl: () => { n2(.55, .3, 500, 2800, 1, 0, .2); n2(.55, .2, 2800, 600, 1.5, .15, .2); },
  dashcut: () => { n2(.18, .3, 2000, 600, 1); swish(.34, 900, 4200, .12); t2(2200, .2, 'triangle', .06, 1400, .14, .4); },
  parry: () => { t2(1800, .35, 'triangle', .12, 1500, 0, .5); t2(2700, .3, 'sine', .06, null, .01, .5); },
  mark: () => { t2(880, .3, 'sine', .1, 1760, 0, .4); n2(.2, .1, 2000, 4000, 2); },
  shadow: () => { n2(.4, .2, 1200, 300, 1, 0, .3); t2(300, .4, 'sine', .08, 150, 0, .4); },
  // 덫사냥꾼: 활·덫
  pshot: () => { t2(160, .1, 'triangle', .12, 600); n2(.18, .22, 1800, 3800, 2); },
  rain: () => { for (let i = 0; i < 5; i++) n2(.12, .14, 2500 + Math.random() * 1500, 1200, 2, i * .06); },
  trap: () => { t2(500, .08, 'square', .08, 900); t2(1200, .1, 'square', .06, 700, .06); },
  net: () => { n2(.35, .22, 900, 400, .8); t2(260, .2, 'triangle', .08, 180, .05); },
  roll: () => { n2(.3, .24, 400, 1400, .8); },
  hawk: () => { t2(1800, .3, 'sine', .08, 2600, 0, .4); t2(2600, .25, 'sine', .06, 1900, .12, .4); n2(.3, .14, 1200, 3000, 1.2); },
  // 종지기: 종·울림
  toll: () => { t2(330, 1.4, 'sine', .16, 326, 0, .6); t2(660, 1, 'sine', .07, 655, 0, .6); t2(990, .8, 'triangle', .04, null, 0, .6); },
  wave: () => { t2(220, .6, 'sine', .14, 440, 0, .5); n2(.5, .14, 400, 1600, 1); },
  echo: () => { for (let i = 0; i < 3; i++) t2(880, .4, 'sine', .08 / (i + 1), 870, i * .14, .5); },
  resound: () => { chime([523, 784, 1046, 1318], .08, 0, .07); boom(.15, .1); },
  clang: () => { t2(1500, .5, 'square', .06, 1400, 0, .5); t2(2250, .4, 'triangle', .07, null, 0, .5); n2(.1, .25, 3000, 2000, 3); },
  dome: () => { t2(262, 1.2, 'sine', .12, 264, 0, .6); t2(392, 1.2, 'sine', .08, null, .05, .6); t2(523, 1.2, 'sine', .06, null, .1, .6); },
  /* 셋째 스킬 15개 */
  thspear: () => { swish(.3, 600, 3000); n2(.1, .3, 3800, 1400, 2, .9); boom(.2, .95); },
  shsurf: () => { n2(.5, .26, 300, 1200, .7, 0, .2); t2(1200, .2, 'triangle', .05, 800, .05, .4); },
  rampart: () => { n2(.8, .26, 250, 1400, .6, 0, .4); t2(180, .4, 'sawtooth', .07, 140, 0, .4); },
  updraft: () => { n2(.7, .3, 300, 3200, .9, .2, .4); t2(300, .5, 'sine', .08, 900, .25, .4); },
  orbs: () => { for (let i = 0; i < 3; i++) t2(1200 + i * 300, .3, 'square', .04, 600, i * .08, .4); n2(.3, .12, 3000, 1500, 2); },
  cloudstep: () => { n2(.4, .22, 600, 2200, .7, 0, .4); chime([784, 988], .05, .3); },
  upcut: () => { swish(.32, 500, 4200); t2(400, .25, 'triangle', .06, 900, .03); },
  kick: () => { n2(.1, .2, 2000, 600, 1); boom(.28, .05); },
  tether: () => { for (let i = 0; i < 4; i++) t2(600 - i * 60, .12, 'square', .04, 400, i * .05); n2(.3, .12, 600, 300, .8, 0, .3); },
  hook: () => { t2(160, .1, 'triangle', .12, 600); n2(.35, .18, 1500, 500, 1.2, .05); },
  spring: () => { t2(300, .3, 'sine', .1, 1200); t2(1200, .12, 'square', .04, 600, .05); },
  lure: () => { n2(.25, .18, 700, 300, .8); t2(220, .25, 'triangle', .07, 160, .05); },
  pullbell: () => { t2(660, .8, 'sine', .12, 330, 0, .6); t2(990, .6, 'sine', .05, 495, 0, .6); n2(.6, .12, 1600, 300, .8, 0, .3); },
  eleap: () => { for (let i = 0; i < 2; i++) t2(880, .35, 'sine', .08 / (i + 1), 1320, i * .1, .5); n2(.2, .14, 800, 2400, 1); },
  stake: () => { t2(1100, .6, 'square', .05, 1080, 0, .5); boom(.18); }
};
// 갈래 소리: 첫째 갈래는 낮고 묵직하게(+쿵), 둘째 갈래는 높고 맑게(+반짝), 둘째 줄 갈래는 바람 꼬리
const FKC = [['#ffb070', '#ff8a4a'], ['#8ff0ff', '#c8a0ff']];
function forkOf(id) { const P = G && G.P; if (!P) return [null, null]; const s = skFind(P, id), lv = s ? skLv(P, s) : 0; return [(P.sk[id] || 0) >= 5 && P.fork ? P.fork[id] : null, typeof f2Of === 'function' ? f2Of(P, id) : null]; }
let SKV = {};
function skSfx(id) { const f = SKSFX[id]; if (!f || !A.ctx || A.muted) return !!f;
  const [fk, f2] = forkOf(id), n = SKV[id] = ((SKV[id] || 0) + 1) % 3; // 세 번 번갈아: 조금 낮게 · 그대로 · 조금 높게
  try { abus(); SPM = [.94, 1, 1.06][n] * (fk === 0 ? .86 : fk === 1 ? 1.14 : 1); f();
    SPM = 1; if (fk === 0) { t2(95, .3, 'sine', .16, 45, .04, .3); n2(.2, .12, 500, 120, .7, .04, .2, 'lowpass'); } else if (fk === 1) chime([1318, 1760, 2349], .035, .05, .04);
    if (f2 != null) n2(.3, .1, f2 ? 2400 : 700, f2 ? 5200 : 1600, 1.5, .08, .4); } catch (e) {} SPM = 1; return true; }
// 궁극기: 올라가는 소리(0.4초) → 직업 소리
function ultSfx(cls) { if (!A.ctx || A.muted) return; abus(); n2(.45, .25, 300, 4000, 1.2, 0, .3); t2(220, .45, 'sawtooth', .07, 880, 0, .3);
  const d = .42; if (cls === 'warden') boom(.6, d); else if (cls === 'windcaller') { n2(1.4, .35, 200, 1800, .6, d, .5); boom(.3, d); } else if (cls === 'ringer') { chime([262, 392, 523, 784, 1046], .12, d, .05); boom(.3, d); }
  else if (cls === 'trapper') { for (let i = 0; i < 6; i++) n2(.12, .18, 3000, 1200, 2, d + i * .05); boom(.3, d + .1); } else { for (let i = 0; i < 4; i++) swish(.3, 800, 4200, d + i * .06); boom(.3, d + .2); } }
// 맞는 소리: 같은 소리가 겹쳐 시끄럽지 않게 50ms에 3번까지, 높낮이 조금씩
let HITQ = [], CMB = { n: 0, t: -9 };
// 적 재질: 털 뭉치는 퍽, 꼬투리·씨앗은 아삭, 새는 깃털 퍼덕, 쇠·나무 몸은 땡/텅
const MAT = { fluff: 'soft', mudfluff: 'soft', rustfluff: 'soft', saltfluff: 'soft', fluffking: 'soft', seed: 'plant', bogpod: 'plant', boltpod: 'plant', barnpod: 'plant', keeper: 'plant', barnkeeper: 'plant',
  bird: 'bird', gull: 'bird', heron: 'bird', heronling: 'bird', rustcrow: 'bird', cogkeeper: 'metal', rustship: 'metal', crab: 'metal', shellsnail: 'wood', sailray: 'bird', creaker: 'wood', scarecrow: 'wood' };
const HITS = {
  soft: [p => { n2(.09, .3, 500 * p, 160 * p, .9, 0, 0, 'lowpass'); t2(130 * p, .1, 'sine', .16, 70 * p); }, p => { n2(.11, .26, 700 * p, 220 * p, .8, 0, 0, 'lowpass'); t2(110 * p, .12, 'sine', .14, 60 * p); }, p => { n2(.08, .3, 420 * p, 140 * p, 1, 0, 0, 'lowpass'); t2(150 * p, .08, 'triangle', .1, 80 * p); }],
  plant: [p => { n2(.06, .3, 2600 * p, 900 * p, 2.2); t2(240 * p, .07, 'square', .05, 120 * p); }, p => { n2(.05, .28, 3200 * p, 1400 * p, 2.6); n2(.08, .16, 800 * p, 300 * p, 1, .02); }, p => { n2(.07, .3, 2200 * p, 700 * p, 2); t2(200 * p, .06, 'triangle', .1, 100 * p); }],
  bird: [p => { n2(.12, .22, 1400 * p, 3800 * p, 1.2); t2(160 * p, .07, 'triangle', .12, 90 * p); }, p => { n2(.1, .2, 1800 * p, 4200 * p, 1.4); n2(.06, .18, 600 * p, 300 * p, 1, .03); }, p => { n2(.14, .2, 1200 * p, 3400 * p, 1); t2(180 * p, .06, 'sine', .12, 100 * p); }],
  metal: [p => { t2(1250 * p, .28, 'square', .045, 1190 * p, 0, .3); t2(1870 * p, .22, 'triangle', .06, null, 0, .3); n2(.05, .25, 3500 * p, 2000 * p, 3); }, p => { t2(980 * p, .3, 'square', .04, 940 * p, 0, .3); t2(2450 * p, .18, 'sine', .05, null, 0, .3); n2(.05, .22, 3000 * p, 1800 * p, 3); }, p => { t2(1500 * p, .24, 'triangle', .07, 1420 * p, 0, .3); n2(.06, .24, 4000 * p, 2200 * p, 2.5); }],
  wood: [p => { t2(320 * p, .12, 'triangle', .16, 220 * p); n2(.06, .2, 1300 * p, 700 * p, 2); }, p => { t2(260 * p, .14, 'triangle', .15, 180 * p); n2(.07, .18, 1100 * p, 600 * p, 2); }, p => { t2(380 * p, .1, 'square', .05, 260 * p); t2(190 * p, .12, 'triangle', .13, 140 * p); }],
  flesh: [p => { n2(.07, .28, 900 * p, 400 * p, 1.4); t2(170 * p, .09, 'triangle', .14, 80 * p); }, p => { n2(.08, .26, 1100 * p, 450 * p, 1.2); t2(150 * p, .1, 'sine', .15, 75 * p); }, p => { n2(.06, .3, 800 * p, 350 * p, 1.6); t2(190 * p, .08, 'triangle', .12, 90 * p); }] };
let HITV = 0;
function hitSfx(crit, m) { const c = A.ctx; if (!c || A.muted) return; const now = c.currentTime;
  if (G && G.t - CMB.t < 1.4) CMB.n++; else CMB.n = 1; if (G) CMB.t = G.t;
  if (G && CMB.n % 10 === 0) comboPop(CMB.n);
  HITQ = HITQ.filter(t => now - t < .05); if (HITQ.length >= 3) return; HITQ.push(now);
  const L = HITS[MAT[m && m.D && m.D.spr] || 'flesh'], p = (.9 + Math.random() * .2) * (1 + Math.min(CMB.n, 30) * .012); HITV = (HITV + 1 + (Math.random() < .5 ? 1 : 0)) % 3; L[HITV](p); rsx(RSX_MAT[MAT[m && m.D && m.D.spr] || 'flesh'] || 'flesh', crit ? .5 : .34, p * (.95 + Math.random() * .1));
  if (crit) { rsx('crit', .3, 1 + Math.random() * .1); t2(2400, .3, 'triangle', .07, 1700, .01, .45); t2(3600, .2, 'sine', .04, null, .02, .45); n2(.14, .32, 4200, 1200, 1.8); t2(80, .18, 'sine', .2, 40, 0, .2); } }
// 10연타마다: 맑은 소리 + 글씨
function comboPop(n) { const P = G.P, k = Math.min(4, n / 10 | 0); chime([784, 988, 1175, 1568].slice(0, 1 + k).map(f => f * (1 + k * .05)), .06, 0, .05);
  G.txt.push({ x: P.x, y: P.y, z: 2.4, t: 0, s: n + '연타!', pop: 1, c: ['#ffe08a', '#ffc04a', '#ff9a4a', '#ff6a8a', '#d08aff'][k], big: 1 }); }
let KILLT = 0;
function killSfx(big) { const c = A.ctx; if (!c || A.muted || c.currentTime - KILLT < .06) return; KILLT = c.currentTime; rsx('kill', big ? .55 : .38, big ? .8 : 1 + Math.random() * .15); abus(); const kv = Math.random() * 3 | 0; if (kv === 0) t2(600 + Math.random() * 120, .14, 'triangle', .08, 1200, 0, .2); else if (kv === 1) { t2(520, .1, 'sine', .08, 1040, 0, .2); t2(780, .12, 'sine', .05, 1560, .04, .2); } else n2(.16, .12, 1800, 5000, 2, 0, .2); n2(.18, .14 * big, 1400, 500, 1); if (big >= 1.6) boom(.25 * big / 2); }
// 궁극기 화면 효과: 가장자리 집중선 + 직업 색 테두리 (1.2초)
function ultScreen(cls) { G.ultS = { t: 0, c: CLASSES[cls] && /^#[0-9a-f]{6}$/i.test(CLASSES[cls].col) ? CLASSES[cls].col : '#ffd166' }; }
function drawUltScreen(cw, ch) { const U = G.ultS; if (!U) return; U.t += 1 / 60; if (U.t > 1.2) { G.ultS = null; return; } const k = U.t / 1.2, a = (1 - k) * Math.min(1, U.t * 8);
  x.save(); const R = Math.hypot(cw, ch) / 2, cx = cw / 2, cy = ch / 2; const g = x.createRadialGradient(cx, cy, R * .45, cx, cy, R); g.addColorStop(0, U.c + '00'); g.addColorStop(1, U.c + 'aa'); x.globalAlpha = a * .8; x.fillStyle = g; x.fillRect(0, 0, cw, ch);
  x.globalAlpha = a * .55; x.strokeStyle = '#fff'; for (let i = 0; i < 46; i++) { const an = i / 46 * TAU + hsh(i, Math.floor(U.t * 20)) * .1, r0 = R * (.62 + hsh(i, 3) * .2), r1 = R * 1.05; x.lineWidth = 1 + hsh(i, 7) * 2.5; x.beginPath(); x.moveTo(cx + Math.cos(an) * r0, cy + Math.sin(an) * r0); x.lineTo(cx + Math.cos(an) * r1, cy + Math.sin(an) * r1); x.stroke(); }
  x.restore(); }
