/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
/* 네온 생존자 — 5락실 오리지널 생존 로그라이트 (2026-11-14)
   자동 공격 + 레벨업 때 카드 3장 중 1장 선택, 3분 버티면 클리어(이후 무한 모드).
   그림·소리·음악 모두 코드로 생성. 특정 기존 게임의 이름·캐릭터·그림·음악을 쓰지 않는다. */
(function () {
'use strict';
const DEBUG = /svdebug/.test(location.hash);
const CLEAR_T = 180, STEP = 1 / 60;
const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
const FONT_N = '"Press Start 2P",monospace', FONT_K = '"Black Han Sans",system-ui,sans-serif';
const C = { cy: '#22d3ee', pk: '#ff3d9a', ye: '#ffd23f', gr: '#3ddc84', pu: '#b06bff', or: '#ff8a3d', rd: '#ff4d4d', wh: '#ffffff', bl: '#5ab8ff', cr: '#ff3b5c' };

/* ---------- 무기·강화 카드 ---------- */
// 무기 4칸 + 강화 4칸. 모두 최대 5레벨.
const DISC_C = '#2ee6c8';
const WEAP = {
  pulse: { name: '펄스 샷', icon: '🔹', col: C.cy, d: ['가까운 적에게 빛 탄환(정예·보스 먼저)', '피해 +25%', '탄환 +1', '연사 빨라짐', '탄환 +1, 관통 +1'] },
  orbit: { name: '오비트 구슬', icon: '🔮', col: C.pu, d: ['내 주위를 도는 구슬 1개', '구슬 +1', '피해 +30%, 반경 넓게', '구슬 +1', '구슬 +1, 회전 빠르게'] },
  chain: { name: '체인 번개', icon: '⚡', col: C.ye, d: ['적 사이를 튀는 번개(3마리)', '튀는 수 +2', '피해 +30%', '더 자주', '튀는 수 +3, 번개 2줄기'] },
  nova: { name: '네온 파동', icon: '💠', col: C.gr, d: ['퍼지는 고리로 주변 적을 밀어냄', '범위 넓게', '피해 +35%', '더 자주', '고리 2번 연속'] },
  disc: { name: '부메랑 디스크', icon: '🥏', col: DISC_C, d: ['가까운 적 쪽으로 날아갔다 돌아옴', '디스크 +1', '피해 +30%, 크게', '디스크 +1', '더 자주, 더 멀리'] },
  laser: { name: '프리즘 레이저', icon: '🔆', col: C.pk, d: ['적을 꿰뚫는 레이저 기둥', '굵기·길이 +', '피해 +35%', '더 자주', '레이저 3갈래'] },
};
const PASS = {
  speed: { name: '질주 부츠', icon: '👟', d: '이동 속도 +8%' },
  heart: { name: '강화 코어', icon: '❤️', d: '최대 체력 +20, 즉시 20 회복' },
  magnet: { name: '자석 장갑', icon: '🧲', d: '경험치 줍는 범위 +35%' },
  clock: { name: '오버클럭', icon: '⏱️', d: '모든 무기 대기 시간 -8%' },
  power: { name: '증폭 렌즈', icon: '💥', d: '모든 무기 피해 +12%' },
  regen: { name: '재생 회로', icon: '💚', d: '1초마다 체력 0.5 회복' },
  armor: { name: '장갑판', icon: '🛡️', d: '받는 피해 -8%' },
};
const MAXLV = 5, SLOTS = 4;
// 무기 진화(12/15): 무기가 최대 레벨이고 짝 강화(p)를 1레벨이라도 가지면, 다음 카드 창에 금색 '진화' 카드가 나온다(고를 때까지 계속, 고르면 그 무기는 한 번만 바뀜).
// 진화 카드도 같은 시드 카드 난수(offers 의 rng)로 뽑아 같은 날·같은 고르기면 어느 기기에서나 같은 카드. 이름·모양·색 모두 우리 것
const EVO = {
  pulse: { p: 'clock', name: '유성 펄스', icon: '☄️', col: '#ffd23f', d: '관통 1 → 모든 적 관통, 처음 맞힌 자리에서 폭발' },
  orbit: { p: 'armor', name: '수호 고리', icon: '💫', col: '#9df3ff', d: '구슬 4개 → 방패 날 6개, 넓게 돌며 작은 적 탄환도 막아요(포탄은 못 막음)' },
  chain: { p: 'magnet', name: '폭풍 사슬', icon: '🌩️', col: '#c9a2ff', d: '번개 2줄기 → 3줄기, 쓰러뜨린 적의 보석을 끌어와요' },
  nova: { p: 'heart', name: '맥동 코어', icon: '💗', col: '#7dffd9', d: '고리 2번 → 더 큰 고리 3번, 더 세게 밀어내요' },
  disc: { p: 'speed', name: '회오리 톱날', icon: '🌀', col: '#eafffb', d: '디스크 3개 → 큰 톱날 4개, 더 빠르고 멀리' },
  laser: { p: 'power', name: '태양 광선', icon: '☀️', col: '#ffe98a', d: '3갈래 → 금빛 5갈래, 머물며 한 번 더 태워요' },
};
const EVO_OF = {}; for (const k in EVO) EVO_OF[EVO[k].p] = k; // 강화 → 짝 무기
const BOSS_IN = 240, BOSS_N = 5200; // 무한 모드 오버로드(Mk.2~) 기준 체력

/* ---------- 적 ---------- */
const ET = {
  drone: { hp: 12, spd: 72, r: 11, dmg: 7, pts: 10, gem: 1, col: C.cy, sh: 'tri' },
  dart: { hp: 8, spd: 150, r: 9, dmg: 6, pts: 15, gem: 1, col: C.pk, sh: 'dart' },
  tank: { hp: 70, spd: 44, r: 19, dmg: 13, pts: 45, gem: 3, col: C.gr, sh: 'hex' },
  shoot: { hp: 24, spd: 58, r: 12, dmg: 7, pts: 30, gem: 2, col: C.or, sh: 'sq' },
  bat: { hp: 16, spd: 105, r: 10, dmg: 7, pts: 18, gem: 1, col: C.pu, sh: 'moth' },
  elite: { hp: 380, spd: 62, r: 28, dmg: 18, pts: 600, gem: 10, col: C.ye, sh: 'star' },
  boss: { hp: 1800, spd: 52, r: 64, dmg: 24, pts: 4000, gem: 20, col: C.rd, sh: 'boss' },
  // 새 적 3종(12/15, 우리 모양). 뿔소 = 붉은 길을 보여 준 뒤 그 길로 돌진, 쌍둥이 방울 = 쓰러지면 작은 방울 둘로 갈라짐, 포격수 = 멈춰 서서 붉은 원으로 표시한 자리에 느린 포탄
  ram: { hp: 24, spd: 66, r: 14, dmg: 8, pts: 35, gem: 2, col: C.cr, sh: 'ram', name: '뿔소', tip: '붉은 길이 보이면 옆으로!' },
  twin: { hp: 30, spd: 64, r: 14, dmg: 8, pts: 20, gem: 1, col: '#b8f53a', sh: 'twin', name: '쌍둥이 방울', tip: '쓰러지면 둘로 갈라져요' },
  mini: { hp: 9, spd: 118, r: 8, dmg: 5, pts: 8, gem: 1, col: '#b8f53a', sh: 'mini' },
  mort: { hp: 34, spd: 54, r: 14, dmg: 8, pts: 40, gem: 2, col: '#5a8cff', sh: 'mort', name: '포격수', tip: '붉은 원 밖으로 나가요' },
};
// 뿔소: R 안에 오면 WIND 초 멈춰 길을 보여 줌(끝 LOCK 초는 방향 고정) → SPD 로 LEN 만큼 돌진 → REST 초 숨 고르기 → CD 초 뒤 다시. 모두 세계 거리(화면 크기와 무관)
const RAM = { R: 205, WIND: .8, LOCK: .3, SPD: 540, LEN: 430, REST: .9, CD: 1.7 };
// 포격수: IN 안에 오면 멈춤(OUT 밖이면 다시 걸음), CD 초마다 루미가 LEAD 초 뒤에 있을 자리에 반지름 RAD 원을 표시, T 초 뒤 떨어져 피해 D
const MORT = { IN: 210, OUT: 340, CD: 3.4, T: 1.25, RAD: 52, D: 9, LEAD: 1.02 };

/* ---------- 소리(웹오디오 합성) ---------- */
// 길: 효과음(A.fx)·배경음(A.mus → 낮은 통과 A.mlp) → A.master(소리 끔이면 0) → A.lim(한계기: 떼가 몰려도 안 찢어지게) → A.out → 스피커.
// 소리 한 줄기(오실레이터·잡음 하나)는 종류별 상한 VCAP(같은 순간 울리는 수)·전체 상한 VMAX(예약만 된 것까지) 안에서만 만든다(넘으면 그 줄기만 생략).
// 소리는 게임 상태를 읽기만 한다. 난수는 Math.random 만(판 시드 rngS·rngD 안 씀) → 점수·판정·적 순서 그대로. 소리 파일 없음(전부 합성).
const A = { ctx: null, master: null, muted: false, next: 0, step: 0, last: {}, v: {}, nv: 0, pk: 0 };
const VCAP = { m: 16, w: 9, k: 8, g: 5, h: 6, u: 10, b: 12, p: 5 }, VMAX = 62, VLOW = 48; // m 배경음 · w 무기 · k 처치 · g 보석 · h 맞힘 · u 작은 알림(레벨업·캡슐·카드·똑딱) · b 큰 알림(등장·격파·성공·죽음) · p 루미(맞음·심장). 잦은 소리(w·k·g·h)는 전체 48 까지만 → 배경음·알림 자리는 늘 남음
try { A.muted = localStorage.getItem('sv_mute') === '1'; } catch (e) {}
let CHIP = false;
function aErr(k, e) { if (DEBUG) console.error('[sv 소리] ' + k, e); } // 소리 오류로 판이 멈추지 않게 삼키되, 시험 주소(#svdebug)에서는 콘솔에 남김
function aRun(on) { if (!A.ctx) return; try { const p = on ? A.ctx.resume() : A.ctx.suspend(); if (p && p.catch) p.catch(() => {}); } catch (e) {} } // 멈춤·탭 숨김·나가기 = 소리 시계를 세움
function audioInit() {
  if (A.ctx) { if (A.ctx.state !== 'running') aRun(1); return; } // 멈춰 있으면(전화·다른 앱으로 끊긴 경우 포함) 다시 돌림
  const AC = window.AudioContext || window.webkitAudioContext; if (!AC || A.bad) return;
  let c = null;
  try {
    c = new AC(); const m = c.createGain(), o = c.createGain(), fx = c.createGain(), mu = c.createGain(); m.gain.value = A.muted ? 0 : .45; mu.gain.value = .32; o.connect(c.destination);
    let lim = null; try { lim = c.createDynamicsCompressor(); lim.threshold.value = -16; lim.knee.value = 10; lim.ratio.value = 12; lim.attack.value = .003; lim.release.value = .18; lim.connect(o); o.gain.value = .6; } catch (e) { lim = null; o.gain.value = 1; } // 한계기는 작은 소리를 약 2배로 키워 내보내므로(자동 보정) 뒤에서 0.6 으로 되돌림 → 한산할 때 크기는 옛 판과 비슷, 몰릴 때만 눌림
    m.connect(lim || o); fx.connect(m);
    let lp = null; try { lp = c.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.value = 16000; lp.Q.value = .5; lp.connect(m); mu.connect(lp); } catch (e) { lp = null; mu.connect(m); }
    const n = Math.floor(c.sampleRate), mk = hold => { const b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0); let h = 0; for (let i = 0; i < n; i++) { if (i % hold === 0) h = Math.random() * 2 - 1; d[i] = h; } return b; };
    A.nz = mk(1); A.nzc = mk(14); // 잡음 1초 두 장(보통 · 칩 소리 팩용 거친 것): 처치 '톡'·하이햇·폭발에 돌려 씀
    A.master = m; A.out = o; A.lim = lim; A.fx = fx; A.mus = mu; A.mlp = lp; A.mg = .32; A.mf = 16000; A.ctx = c;
    if (c.state === 'suspended') aRun(1);
  } catch (e) { A.ctx = null; A.bad = 1; try { if (c && c.close) c.close(); } catch (er) {} aErr('init', e); }
}
// 한 줄기 자리 잡기. 장부 A.v[종류] = [시작, 끝, 시작, 끝, …]. 끝난 줄기를 지우고, ① 예약된 것까지 전체 수가 상한이거나 ② 그 줄기가 시작하는 순간 같은 종류가 상한만큼 울리고 있으면 false
function vox(c, ts, end) {
  const t = A.ctx.currentTime; let n = 0, m = 0;
  for (const k in VCAP) { const a = A.v[k] || (A.v[k] = []); let j = 0; for (let i = 0; i < a.length; i += 2) if (a[i + 1] > t) { if (k === c && a[i] <= ts && a[i + 1] > ts) m++; a[j++] = a[i]; a[j++] = a[i + 1]; } a.length = j; n += j >> 1; }
  const a = A.v[c]; if (!a || m >= VCAP[c] || n >= (c === 'w' || c === 'k' || c === 'g' || c === 'h' ? VLOW : VMAX)) return false;
  a.push(ts, end); A.nv++; if (++n > A.pk) A.pk = n; return true;
}
function room(c, n) { const a = A.v[c], t = A.ctx.currentTime; let j = 0; if (a) for (let i = 0; i < a.length; i += 2) if (a[i] <= t && a[i + 1] > t) j++; return j + n <= VCAP[c]; } // 종류 c 에 지금 n 줄기 더 울릴 자리가 있나
// 음 한 줄기: f → f2 로 미끄러지고, at 초에 a 까지 올랐다가(hd 초 머문 뒤) dur 에 사라짐. c = 종류(VCAP)
function tone(type, f, t, a, dur, f2, dest, c, at, hd) {
  if (!A.ctx) return; if (CHIP) { type = type === 'sine' && f < 200 ? 'triangle' : 'square'; a *= .5; }
  if (!vox(c || 'u', t, t + dur + .02)) return;
  const o = A.ctx.createOscillator(), g = A.ctx.createGain(); o.type = type; o.frequency.setValueAtTime(f, t);
  if (f2) o.frequency.exponentialRampToValueAtTime(f2, t + dur * .8);
  at = at || .006; g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + at); if (hd) g.gain.setValueAtTime(a, t + at + hd); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  o.connect(g); g.connect(dest || A.fx); o.start(t); o.stop(t + dur + .02);
}
// 잡음 한 줄기: ft 거르개(f → f2 로 훑음). 처치 '톡'·하이햇·폭발·휙 소리
function noise(t, a, dur, ft, f, f2, q, dest, c) {
  if (!A.ctx || !A.nz) return; if (CHIP) a *= .6;
  if (!vox(c || 'u', t, t + dur + .02)) return;
  const s = A.ctx.createBufferSource(), g = A.ctx.createGain(); s.buffer = CHIP ? A.nzc : A.nz; s.loop = true; let n = s;
  if (ft) { const b = A.ctx.createBiquadFilter(); b.type = ft; b.frequency.setValueAtTime(f, t); if (f2) b.frequency.exponentialRampToValueAtTime(f2, t + dur * .9); b.Q.value = q || .7; s.connect(b); n = b; }
  g.gain.setValueAtTime(0, t); g.gain.linearRampToValueAtTime(a, t + .004); g.gain.exponentialRampToValueAtTime(.0005, t + dur);
  n.connect(g); g.connect(dest || A.fx); s.start(t, Math.random() * .9); s.stop(t + dur + .02);
}
function lpf(f, q) { const b = A.ctx.createBiquadFilter(); b.type = 'lowpass'; b.frequency.value = f; b.Q.value = q || .7; b.connect(A.fx); return b; } // 금관처럼 둥근 소리용 거르개(그 소리가 끝나면 같이 사라짐)
const PENT = [0, 2, 4, 7, 9], pent = n => Math.pow(2, PENT[n % 5] / 12 + Math.floor(n / 5)), rv = k => 1 + (Math.random() - .5) * k; // pent = 5음 음계 n 번째 음(배수), rv = 음 높이를 조금 흔듦(같은 소리가 기계처럼 안 들리게)
// 효과음 표. t = 지금 소리 시각, v = 덧붙이는 값(적 종류·보석 크기 등: 소리를 고르는 데만 씀)
const SFX = {
  // 무기: 짧고 작게, 무기마다 다른 결
  shot(t) { const p = rv(.07); tone('square', 1250 * p, t, .02, .05, 480 * p, 0, 'w'); tone('triangle', 640 * p, t, .045, .07, 300 * p, 0, 'w'); }, // 펄스 샷: 핑
  orb(t) { const p = rv(.08); tone('sine', 1245 * p, t, .028, .1, 0, 0, 'w'); tone('triangle', 622 * p, t, .018, .05, 0, 0, 'w'); }, // 오비트 구슬이 닿음: 유리 '팅'
  zap(t) { for (let i = 0; i < 2; i++) noise(t + i * .03, .05, .04, 'highpass', 3000 + Math.random() * 2600, 0, 1, 0, 'w'); tone('sawtooth', 1700 * rv(.2), t, .032, .11, 230, 0, 'w'); tone('square', 98, t, .03, .09, 60, 0, 'w'); }, // 체인 번개: 지직
  nova(t) { tone('sine', 190, t, .15, .3, 55, 0, 'w'); noise(t, .07, .28, 'lowpass', 320, 2600, .8, 0, 'w'); tone('triangle', 380, t, .04, .2, 110, 0, 'w'); }, // 네온 파동: 훙 퍼지는 소리
  disc(t) { noise(t, .075, .17, 'bandpass', 700, 2900, 3, 0, 'w'); tone('triangle', 430 * rv(.06), t, .05, .13, 800, 0, 'w'); }, // 부메랑 디스크: 휙
  laser(t) { tone('sawtooth', 230, t, .045, .22, 1500, 0, 'w'); tone('square', 462, t, .018, .18, 2900, 0, 'w'); noise(t, .03, .2, 'highpass', 5200, 0, .8, 0, 'w'); }, // 프리즘 레이저: 지잉
  // 맞힘: 보통 적은 '틱', 정예는 둔한 '턱', 오버로드는 '쿵'(낮은 몸 + 둔한 잡음 + 짧은 쇳소리)
  hit(t) { const q = t - (A.hT || 0) < .09; A.hT = t; noise(t, .035, .03, 'bandpass', 1900 * rv(.3), 0, 1.2, 0, 'h'); if (!q) tone('square', 205 * rv(.15), t, .02, .045, 115, 0, 'h'); }, // 잇달아 맞힐 때는 잡음 한 줄기만
  ehit(t) { tone('square', 150 * rv(.1), t, .05, .07, 82, 0, 'h'); noise(t, .045, .05, 'lowpass', 1100, 0, .8, 0, 'h'); },
  bhit(t) { tone('sine', 104 * rv(.08), t, .14, .15, 46, 0, 'h'); noise(t, .1, .09, 'lowpass', 520, 170, .9, 0, 'h'); tone('square', 208 * rv(.08), t, .022, .05, 120, 0, 'h'); },
  // 처치 '뽁': 몸(연속 처치마다 5음 음계로 한 칸씩 오름, 0.7초 안에 이어질 때) + 빠르게 떨어지는 음 + '톡'(큰 적은 묵직한 쿵). 떼로 터질 때는 몸 소리만
  kill(t, v) { const fast = t - (A.kT || 0) < .05, n = t - (A.kT || 0) < .7 ? Math.min(12, (A.kN || 0) + 1) : 0; A.kN = n; A.kT = t; const f = 392 * pent(n);
    tone('triangle', f, t, .065, .1, 0, 0, 'k'); if (fast || !room('k', 2)) return;
    tone('sine', f * 2, t, .045, .06, f * .6, 0, 'k'); if (v === 'tank') tone('sine', 150, t, .1, .13, 58, 0, 'k'); else noise(t, .04, .025, 'highpass', 2600 + n * 160, 0, .8, 0, 'k'); },
  ekill(t) { tone('sine', 140, t, .2, .42, 40, 0, 'b'); noise(t, .12, .36, 'lowpass', 2600, 200, .8, 0, 'b'); [784, 988, 1175, 1568].forEach((f, i) => tone('triangle', f, t + .05 + i * .045, .07, .3, 0, 0, 'b')); }, // 정예 격파: 쾅 + 올라가는 4음
  bkill(t) { tone('sine', 120, t, .26, .75, 30, 0, 'b'); noise(t, .17, .65, 'lowpass', 3200, 120, .8, 0, 'b'); noise(t, .07, .22, 'highpass', 4200, 0, .8, 0, 'b'); [392, 523, 659, 784, 1047].forEach((f, i) => tone('triangle', f, t + .1 + i * .08, .11, .3, 0, 0, 'b')); [523, 659, 784].forEach(f => tone('sine', f, t + .5, .07, .85, 0, 0, 'b', .03, .25)); }, // 오버로드 격파: 큰 폭발 + 올라가는 가락 + 밝은 화음
  // 보석: 이어 주우면(0.45초 안) 5음 음계로 올라가고 꼭대기에선 두 음이 번갈아 반짝. 큰 보석(마름모·프리즘)은 5도 위 음이 한 겹 더
  gem(t, v) { const n = t - (A.gT || 0) < .45 ? Math.min(20, (A.gN || 0) + 1) : 0; A.gN = n; A.gT = t; const f = 523 * pent(n > 8 ? 7 + (n & 1) : n);
    tone('sine', f, t, .05, .09, 0, 0, 'g'); if (v) tone('triangle', f * 1.5, t + .03, v > 1 ? .05 : .03, v > 1 ? .24 : .12, 0, 0, 'g'); },
  lvl(t) { [523, 659, 784, 1047].forEach((f, i) => { tone('triangle', f, t + i * .065, .11, .24, 0, 0, 'u'); if (i > 1) tone('sine', f * 2, t + i * .065, .04, .34, 0, 0, 'u'); }); tone('sine', 1568, t + .27, .05, .5, 0, 0, 'u'); noise(t + .26, .025, .32, 'highpass', 6500, 0, .7, 0, 'u'); }, // 레벨업: 종소리처럼 올라가는 4음 + 반짝임
  cap(t) { tone('square', 660, t, .045, .1, 1320, 0, 'u'); tone('sine', 1319, t + .05, .08, .16, 0, 0, 'u'); tone('sine', 1976, t + .1, .06, .22, 0, 0, 'u'); }, // 보급 캡슐 줍기: 띠링
  chest(t) { t += .07; [659, 831, 988, 1319].forEach((f, i) => tone('triangle', f, t + i * .055, .1, .3, 0, 0, 'u')); tone('sine', 1661, t + .24, .06, .55, 0, 0, 'u'); tone('sine', 2637, t + .3, .035, .5, 0, 0, 'u'); noise(t + .2, .03, .45, 'highpass', 7000, 0, .7, 0, 'u'); }, // 캡슐 여는 순간: 금빛 화음 + 긴 반짝임
  card(t, v) { tone('triangle', 784, t, .08, .08, 0, 0, 'u'); tone('triangle', v > 1 ? 1568 : 1175, t + .055, .08, .14, 0, 0, 'u'); }, // 카드 고름: 딩동(캡슐 2단계는 한 옥타브 위)
  swap(t) { noise(t, .05, .13, 'bandpass', 600, 2600, 2, 0, 'u'); tone('triangle', 520, t, .04, .1, 800, 0, 'u'); }, // 카드 바꾸기: 슥
  // 등장 알림: 포위 = 삑삑, 엘리트 = 낮은 경고 두 번(셋온음) + 가라앉는 저음, 오버로드 = 반음씩 내려가는 낮은 경고 3번 + 밀려오는 잡음 + 올라가는 사이렌 + 마지막 쿵
  warn(t) { for (let i = 0; i < 2; i++) tone('square', 932, t + i * .11, .07, .08, 0, 0, 'u'); },
  elite(t) { const d = lpf(1800); for (let i = 0; i < 2; i++) { tone('sawtooth', 233, t + i * .17, .1, .15, 0, d, 'b'); tone('square', 330, t + i * .17, .05, .15, 0, d, 'b'); } tone('sine', 110, t, .13, .42, 68, 0, 'b'); },
  boss(t) { const d = lpf(1300, 2); [110, 104, 98].forEach((f, i) => { tone('sawtooth', f, t + i * .25, .2, .42, 0, d, 'b'); tone('sine', f / 2, t + i * .25, .2, .42, 0, 0, 'b'); }); noise(t, .1, .6, 'lowpass', 180, 3200, .8, 0, 'b'); tone('square', 392, t, .035, .7, 784, d, 'b'); tone('sine', 196, t + .75, .16, .7, 49, 0, 'b'); },
  hurt(t) { tone('square', 170, t, .13, .2, 66, 0, 'p'); noise(t, .12, .12, 'lowpass', 1400, 300, .8, 0, 'p'); tone('sine', 92, t, .13, .16, 44, 0, 'p'); }, // 루미가 맞음: 찌그러지는 음 + 둔한 충격
  die(t) { tone('sawtooth', 420, t, .16, .9, 38, 0, 'b'); tone('sine', 200, t, .18, 1, 30, 0, 'b'); noise(t, .12, .26, 'highpass', 3000, 0, .8, 0, 'b'); [1568, 1319, 1047, 784].forEach((f, i) => tone('sine', f * rv(.04), t + .07 + i * .085, .05, .26, 0, 0, 'b')); }, // 죽는 순간: 깨지는 소리 + 꺼져 내려가는 음 + 흩어지는 조각 4음
  heal(t) { tone('sine', 523, t, .11, .28, 1047, 0, 'u'); tone('triangle', 784, t + .08, .06, .2, 0, 0, 'u'); tone('sine', 1047, t + .16, .05, .32, 0, 0, 'u'); }, // 회복: 부드럽게 올라감
  pick(t) { tone('sine', 300, t, .1, .26, 1200, 0, 'u'); [784, 1175].forEach((f, i) => tone('sine', f, t + .08 + i * .06, .1, .16, 0, 0, 'u')); }, // 자석: 빨려 드는 소리
  bomb(t) { tone('sine', 160, t, .25, .6, 34, 0, 'b'); noise(t, .2, .55, 'lowpass', 4200, 150, .8, 0, 'b'); noise(t, .08, .12, 'highpass', 5000, 0, .8, 0, 'b'); }, // 폭탄: 쾅
  clear(t) { const d = lpf(2400); [0, .13, .26].forEach(o => tone('sawtooth', 392, t + o, .1, .11, 0, d, 'b')); [523, 659, 784].forEach(f => tone('sawtooth', f, t + .39, .085, 1.15, 0, d, 'b', .02, .45)); tone('sine', 131, t + .39, .2, 1.1, 0, 0, 'b', .01, .4); tone('sine', 98, t + .39, .2, .3, 62, 0, 'b'); tone('sine', 1047, t + .55, .06, .9, 0, 0, 'b'); tone('sine', 1568, t + .68, .045, .8, 0, 0, 'b'); noise(t + .39, .05, .9, 'highpass', 6000, 0, .7, 0, 'b'); }, // 3분 성공 팡파르: 따-따-따 딴~(금관 같은 화음 + 낮은 북 + 반짝임)
  tick(t, v) { tone('square', 880 * Math.pow(2, v || 0), t, .028, .035, 0, 0, 'u'); }, // 점수가 올라가는 동안 똑딱(점점 높게)
  ding(t) { tone('sine', 1568, t, .09, .5, 0, 0, 'u'); tone('sine', 2093, t, .05, .6, 0, 0, 'u'); }, // 점수 다 올라감
};
function sfx(k, gap, v) { // 같은 소리는 gap 초 안에 한 번만
  if (!A.ctx || A.muted || A.ctx.state !== 'running' || !SFX[k]) return; const t = A.ctx.currentTime; if (A.last[k] && t - A.last[k] < (gap || .045)) return; A.last[k] = t;
  try { SFX[k](t, v); } catch (e) { aErr(k, e); }
}
// 배경음: 16분음표 순서기(마이너 4화음 돌림). 층 0 = 킥 두 박·베이스·아르페지오·긴 화음(가볍게) / 층 1(1:00 뒤) = + 네 박 킥·하이햇·스네어·엇박 베이스 / 층 2(오버로드가 살아 있는 동안) = + 16분 리드·굵은 베이스, 빠르기도 124 → 130 → 138. 층이 올라가는 순간 심벌 한 번
const PROG = [[45, 57, 60, 64], [41, 53, 57, 60], [43, 55, 59, 62], [40, 52, 55, 59]];
function music(L) {
  if (!A.ctx || A.muted || A.ctx.state !== 'running') return; const now = A.ctx.currentTime, st = 60 / (L > 1 ? 138 : L ? 130 : 124) / 4, M = A.mus, mf = n => 440 * Math.pow(2, (n - 69) / 12);
  if (A.next < now) A.next = now + .05;
  while (A.next < now + .2) {
    const s = A.step % 16, bar = Math.floor(A.step / 16), ch = PROG[bar % 4], t = A.next, ai = (s >> 1) % 3;
    if (L !== A.mL) { if (L > (A.mL || 0)) { noise(t, .2, 1, 'highpass', 5000, 0, .6, M, 'm'); tone('sine', 160, t, .5, .3, 40, M, 'm'); } A.mL = L; } // 층이 올라가는 순간(1:00 · 오버로드 출현): 심벌 + 쿵 한 번
    if (s % 8 === 0 || (L && s % 4 === 0)) { tone('sine', 125, t, .5, .13, 44, M, 'm'); tone('triangle', 250, t, .09, .03, 90, M, 'm'); } // 킥
    if (s % 4 === 0) tone('sine', mf(ch[0] - 12 + (s === 12 ? 7 : 0)), t, .5, .3, 0, M, 'm'); // 베이스(넷째 박은 5도)
    if (s === 0 && !CHIP) for (let i = 1; i < 4; i++) tone('sine', mf(ch[i]), t, .055, st * 16, 0, M, 'm', .3, st * 8); // 긴 화음: 마디마다 부드럽게 부풀었다 사라짐
    if (L > 1) { tone('square', mf(s & 1 ? 76 : ch[1 + ai] + 12), t, s & 1 ? .04 : .065, .1, 0, M, 'm'); if (s % 2 === 0) tone('sawtooth', mf(ch[0] - 12), t, .13, .12, 0, M, 'm'); } // 층 2: 화음 음 사이사이 높은 '미'가 계속 울리는 16분 리드 + 굵은 8분 베이스
    else if (s % 2 === 0) tone('triangle', mf(ch[1 + (bar & 1 ? 2 - ai : ai)] + 12), t, .09, .12, 0, M, 'm'); // 아르페지오(마디마다 오르내림을 번갈아)
    if (L) { if (s % 4 === 2) { noise(t, .09, .045, 'highpass', 7200, 0, .7, M, 'm'); tone('triangle', mf(ch[0]), t, .2, .15, 0, M, 'm'); } else if (s % 4 === 3) noise(t, .03, .025, 'highpass', 8000, 0, .7, M, 'm'); // 엇박 하이햇 + 엇박 베이스
      if (s === 4 || s === 12) { noise(t, .16, .12, 'bandpass', 1700, 0, .7, M, 'm'); tone('triangle', 196, t, .1, .08, 110, M, 'm'); } } // 스네어(2·4박)
    A.next += st; A.step++;
  }
}
function aNew() { A.step = 0; A.next = 0; A.mL = undefined; A.kN = A.gN = A.kT = A.gT = A.hT = A.hbT = A.cn = 0; A.cdS = -1; A.last = {}; } // 새 판: 배경음을 첫 마디부터, 연속 처치·보석 음 높이도 처음부터
// 프레임마다 한 번(소리만): 배경음 잇기·먹먹하게 하기, 체력 30% 아래 심장 소리, 끝 10초 똑딱, 멈춤 뒤 3·2·1 삑
function aTick() {
  if (!A.ctx || !G || A.muted || A.ctx.state !== 'running') return;
  try {
    const t = A.ctx.currentTime, lvl = G.mode === 'lvl', play = G.mode === 'play' && !paused && !(G.cnt > 0), low = play && G.hp > 0 && G.hp / G.maxHp < .3;
    const mg = lvl ? .2 : G.mode === 'play' ? .32 : 0, mf = lvl ? 520 : low ? 2600 : 16000; // 카드 창: 배경음을 끊지 않고 먹먹하고 작게 / 체력 30% 아래: 살짝 먹먹(심장 소리가 들리게) / 죽는 중·성공 연출·결과: 꺼짐
    if (mg !== A.mg || mf !== A.mf) { A.mg = mg; A.mf = mf; A.mus.gain.setTargetAtTime(mg, t, .06); if (A.mlp) A.mlp.frequency.setTargetAtTime(mf, t, .06); }
    if (play || lvl) music(G.boss && !G.boss.dead ? 2 : G.t > 60 ? 1 : 0);
    if (low && t >= (A.hbT || 0)) { const q = G.hp / G.maxHp / .3; A.hbT = t + .5 + q * .42; tone('sine', 62, t, .22, .13, 42, 0, 'p'); tone('triangle', 160, t, .06, .08, 92, 0, 'p'); tone('triangle', 140, t + .15, .09, .11, 78, 0, 'p'); } // 심장: 쿵-쿵, 체력이 줄수록 빨라짐(0.92초 → 0.5초)
    if (play && !G.endless && G.t >= CLEAR_T - 10 && G.t < CLEAR_T) { const s = Math.floor(G.t); if (s !== A.cdS) { A.cdS = s; const l3 = s >= CLEAR_T - 3; tone('square', l3 ? 1568 : 1047, t, l3 ? .05 : .028, .05, 0, 0, 'u'); } } // 3분까지 끝 10초: 1초마다 똑, 끝 3초는 높게
    if (!paused && G.cnt > 0) { const c = Math.ceil(G.cnt); if (c !== A.cn) { A.cn = c; tone('square', 660, t, .05, .09, 0, 0, 'u'); } } else if (A.cn) { A.cn = 0; if (!paused && G.mode === 'play') tone('square', 1320, t, .06, .16, 0, 0, 'u'); }
  } catch (e) { aErr('tick', e); }
}

/* ---------- 스프라이트 ---------- */
let SP = null, RES = 2;
function mkc(w, h) { const c = document.createElement('canvas'); c.width = Math.max(1, Math.ceil(w)); c.height = Math.max(1, Math.ceil(h)); return c; }
function shape(c, sh, r) {
  c.beginPath();
  if (sh === 'tri') { for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
  else if (sh === 'dart') { c.moveTo(r, 0); c.lineTo(-r * .8, r * .7); c.lineTo(-r * .4, 0); c.lineTo(-r * .8, -r * .7); }
  else if (sh === 'hex') { for (let i = 0; i < 6; i++) { const a = i * 1.047; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } }
  else if (sh === 'sq') { c.rect(-r * .8, -r * .8, r * 1.6, r * 1.6); }
  else if (sh === 'bat') { c.moveTo(0, -r * .5); c.lineTo(r, -r * .7); c.lineTo(r * .7, r * .2); c.lineTo(r * .3, 0); c.lineTo(0, r * .6); c.lineTo(-r * .3, 0); c.lineTo(-r * .7, r * .2); c.lineTo(-r, -r * .7); }
  else if (sh === 'moth') { // 네온 나방: 둥근 앞날개 + 작은 뒷날개(우리 모양)
    c.moveTo(0, -r * .5); c.quadraticCurveTo(r * .5, -r * 1.2, r * 1.1, -r * .8); c.quadraticCurveTo(r * 1.15, -r * .1, r * .38, r * .08); c.quadraticCurveTo(r * .95, r * .35, r * .62, r * .95); c.quadraticCurveTo(r * .2, r * .8, 0, r * .35);
    c.quadraticCurveTo(-r * .2, r * .8, -r * .62, r * .95); c.quadraticCurveTo(-r * .95, r * .35, -r * .38, r * .08); c.quadraticCurveTo(-r * 1.15, -r * .1, -r * 1.1, -r * .8); c.quadraticCurveTo(-r * .5, -r * 1.2, 0, -r * .5); }
  else if (sh === 'star') { for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + i * .628, rr = i % 2 ? r * .5 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  else if (sh === 'boss') { for (let i = 0; i < 16; i++) { const a = i * .3927, rr = i % 2 ? r * .78 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } }
  else if (sh === 'ram') { // 뿔소: 앞(+x)으로 벌어진 두 뿔 + 둥근 등(우리 모양)
    c.moveTo(r * 1.22, -r); c.quadraticCurveTo(r * .35, -r * .62, 0, -r * .2); c.quadraticCurveTo(r * .16, 0, 0, r * .2); c.quadraticCurveTo(r * .35, r * .62, r * 1.22, r);
    c.quadraticCurveTo(-r * .3, r * 1.34, -r * 1.02, r * .46); c.quadraticCurveTo(-r * 1.28, 0, -r * 1.02, -r * .46); c.quadraticCurveTo(-r * .3, -r * 1.34, r * 1.22, -r); }
  else if (sh === 'twin') { c.arc(-r * .46, 0, r * .64, 0, 6.2832); c.moveTo(r * 1.1, 0); c.arc(r * .46, 0, r * .64, 0, 6.2832); } // 쌍둥이 방울: 붙어 있는 두 방울
  else if (sh === 'mini') { c.arc(0, 0, r * .92, 0, 6.2832); }
  else if (sh === 'mort') { // 포격수: 위로 벌어진 포구(두꺼운 U) + 넓은 받침
    c.moveTo(-r * 1.02, -r * .98); c.lineTo(-r * .5, -r * .98); c.lineTo(-r * .36, -r * .12); c.lineTo(r * .36, -r * .12); c.lineTo(r * .5, -r * .98); c.lineTo(r * 1.02, -r * .98);
    c.lineTo(r * .8, r * .5); c.lineTo(r * 1.18, r * .98); c.lineTo(-r * 1.18, r * .98); c.lineTo(-r * .8, r * .5); }
  c.closePath();
}
// 적 몸: 어두운 바탕 + 색 채움(가운데 진하게) + 구워 넣은 빛 테두리 + 안쪽 선 + 밝은 코어(모두 미리 그림, 프레임 비용 0)
function enemySprite(t, flash) {
  const e = ET[t], tw = t === 'twin' || t === 'mini', vr = e.r * (tw ? 1.3 : 1), pad = 16, sz = Math.ceil((vr * 2 + pad * 2) * RES), cv = mkc(sz, sz), c = cv.getContext('2d'), boss = t === 'boss'; // tw: 쌍둥이 방울·작은 방울은 그림만 1.3배(판정 반지름 e.r 그대로) — 보석·줍는 것으로 안 보이게
  c.translate(sz / 2, sz / 2); c.scale(RES, RES);
  c.shadowColor = e.col; c.shadowBlur = 16; c.fillStyle = flash ? '#ffffff' : '#0b0620'; shape(c, e.sh, vr); c.fill(); c.shadowBlur = 0;
  if (!flash) {
    const g = c.createRadialGradient(0, 0, 0, 0, 0, vr); g.addColorStop(0, hexA(boss ? '#d0142a' : e.col, boss ? .6 : .55)); g.addColorStop(1, hexA(boss ? '#a00c1e' : e.col, boss ? .4 : .28));
    c.fillStyle = g; c.fill();
  }
  c.lineWidth = 2.6; c.strokeStyle = flash ? '#fff' : e.col; c.shadowColor = e.col; c.shadowBlur = 12; c.stroke(); c.stroke(); c.shadowBlur = 0;
  c.lineWidth = 1; c.strokeStyle = '#ffffffa0'; c.stroke();
  if (tw) { c.lineWidth = 1.5; c.strokeStyle = flash ? '#fff' : '#ff3b5c'; shape(c, e.sh, vr + 2.2); c.stroke(); } // 쌍둥이 방울: 다른 적처럼 얇은 붉은 테(적이라는 표시)
  const cs = t === 'twin' ? [[-vr * .46, 0], [vr * .46, 0]] : t === 'ram' ? [[-e.r * .52, 0]] : t === 'mort' ? [[0, e.r * .42]] : [[0, 0]]; // 코어 자리
  if (!flash && !tw) { c.save(); c.globalAlpha = .55; c.lineWidth = 1.3; c.strokeStyle = e.col; if (t === 'twin' || t === 'ram' || t === 'mort') { c.beginPath(); for (const q of cs) { c.moveTo(q[0] + e.r * .36, q[1]); c.arc(q[0], q[1], e.r * .36, 0, 6.2832); } } else shape(c, e.sh, e.r * .55); c.stroke(); c.restore(); }
  c.fillStyle = flash ? '#fff' : e.col; c.globalAlpha = .9;
  if (boss) { shape(c, 'hex', e.r * .45); c.fill(); c.fillStyle = '#0b0620'; c.beginPath(); c.arc(0, 0, e.r * .2, 0, 7); c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, e.r * .08, 0, 7); c.fill(); }
  else if (tw) for (const q of cs) { const lr = vr * (t === 'mini' ? .92 : .64), ink = flash ? '#fff' : '#12051c'; /* 밝은 코어 대신 화난 얼굴: 흰 눈 두 개 + 찌푸린 눈썹 + 톱니 이빨 */
    c.fillStyle = flash ? '#fff' : '#ffffff'; c.beginPath(); for (const sx of [-1, 1]) { c.moveTo(q[0] + sx * lr * .34 + lr * .2, q[1] - lr * .08); c.arc(q[0] + sx * lr * .34, q[1] - lr * .08, lr * .2, 0, 6.2832); } c.fill();
    c.fillStyle = flash ? '#fff' : '#ff3b5c'; c.beginPath(); for (const sx of [-1, 1]) { c.moveTo(q[0] + sx * lr * .3 + lr * .09, q[1] - lr * .02); c.arc(q[0] + sx * lr * .3, q[1] - lr * .02, lr * .09, 0, 6.2832); } c.fill();
    c.strokeStyle = ink; c.lineCap = 'round'; c.lineWidth = Math.max(1.4, lr * .14); c.beginPath(); for (const sx of [-1, 1]) { c.moveTo(q[0] + sx * lr * .62, q[1] - lr * .42); c.lineTo(q[0] + sx * lr * .14, q[1] - lr * .22); } c.stroke();
    c.fillStyle = flash ? '#fff' : '#fff6e0'; c.beginPath(); const mw = lr * .46, my = q[1] + lr * .34; c.moveTo(q[0] - mw, my); for (let i = 0; i <= 4; i++) c.lineTo(q[0] - mw + i * mw / 2, my + (i % 2 ? lr * .26 : 0)); c.closePath(); c.fill(); c.strokeStyle = ink; c.lineWidth = 1; c.stroke(); }
  else for (const q of cs) { const cr = e.r * (t === 'mini' ? .42 : .3), g = c.createRadialGradient(q[0], q[1], 0, q[0], q[1], cr); g.addColorStop(0, '#ffffff'); g.addColorStop(.45, flash ? '#fff' : e.col); g.addColorStop(1, hexA(flash ? '#ffffff' : e.col, 0)); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(q[0], q[1], cr, 0, 7); c.fill(); }
  c.globalAlpha = 1;
  if (t === 'bat') { c.strokeStyle = flash ? '#fff' : '#f0d9ff'; c.lineWidth = 1.2; c.lineCap = 'round'; c.beginPath(); c.moveTo(-1.5, -e.r * .5); c.quadraticCurveTo(-e.r * .3, -e.r * 1.25, -e.r * .55, -e.r * 1.35); c.moveTo(1.5, -e.r * .5); c.quadraticCurveTo(e.r * .3, -e.r * 1.25, e.r * .55, -e.r * 1.35); c.stroke(); c.fillStyle = flash ? '#fff' : '#ff9ad5'; for (const sd of [-1, 1]) { c.beginPath(); c.arc(sd * e.r * .68, -e.r * .45, 1.7, 0, 7); c.fill(); } }
  return { cv, h: sz / 2 / RES };
}
// 글자 아이콘(보석상자·회복 등)도 빛과 함께 미리 구움
function emojiSprite(ch, col, px) {
  const sz = (px * 2) * RES, cv = mkc(sz, sz), c = cv.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(RES, RES);
  c.shadowColor = col; c.shadowBlur = 12; c.font = px + 'px sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText(ch, 0, 0);
  return { cv, h: sz / 2 / RES };
}
function glow(col, r, core) {
  const sz = r * 2 * RES, cv = mkc(sz, sz), c = cv.getContext('2d'), g = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
  g.addColorStop(0, '#fff'); g.addColorStop(core || .25, col); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, sz, sz);
  return { cv, h: r };
}
// 경험치 보석 = 빛 조각 3단계. 색 사다리 대신 모양으로 구분: 불티(1) → 마름모(3) → 프리즘(10). 값은 그대로.
function lineSprite(R0, f) { const sz = (R0 * 2 + 10) * RES, cv = mkc(sz, sz), c = cv.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(RES, RES); c.lineJoin = 'round'; c.lineCap = 'round'; f(c); return { cv, h: sz / 2 / RES }; }
function gemSprite(k) {
  if (k === 0) return lineSprite(7, c => { const r = 6.5; c.shadowColor = C.cy; c.shadowBlur = 7; c.fillStyle = '#bff6ff'; c.beginPath(); for (let i = 0; i < 8; i++) { const a = -Math.PI / 2 + i * .7854, rr = i % 2 ? r * .3 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 1.5, 0, 7); c.fill(); });
  if (k === 1) return lineSprite(9, c => { const r = 8.5; c.shadowColor = C.cy; c.shadowBlur = 9; c.fillStyle = '#0b2a3a'; c.strokeStyle = '#7be9ff'; c.lineWidth = 2; c.beginPath(); c.moveTo(0, -r); c.lineTo(r * .72, 0); c.lineTo(0, r); c.lineTo(-r * .72, 0); c.closePath(); c.fill(); c.stroke(); c.shadowBlur = 0; c.strokeStyle = '#ffffffd0'; c.lineWidth = 1; c.beginPath(); c.moveTo(-r * .72, 0); c.lineTo(r * .72, 0); c.moveTo(0, -r); c.lineTo(0, r); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 1.8, 0, 7); c.fill(); });
  return lineSprite(13, c => { const r = 12; c.shadowColor = '#fff'; c.shadowBlur = 12; c.fillStyle = '#101a3a'; c.strokeStyle = '#fff'; c.lineWidth = 2.2; c.beginPath(); for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.shadowBlur = 0;
    const cols = [C.cy, C.ye, C.pk]; c.lineWidth = 1.8; for (let i = 0; i < 3; i++) { const a = -Math.PI / 2 + i * 2.094; c.strokeStyle = cols[i]; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.cos(a) * r * .92, Math.sin(a) * r * .92); c.stroke(); } c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2.4, 0, 7); c.fill(); });
}
function buildSprites() {
  const s = { en: {}, enF: {} };
  for (const t in ET) { s.en[t] = enemySprite(t, false); s.enF[t] = enemySprite(t, true); }
  // 맞은 순간의 1.15배 흰 그림: 진화 무기는 한 번에 수십 마리를 맞혀, 그때마다 늘려 찍으면 그 프레임만 느려진다 → 그 크기로 미리 구워 1:1 로 찍는다(보이는 모습은 같음)
  s.enP = {}; for (const t in ET) { if (t === 'boss' || t === 'elite') continue; const f = s.enF[t], w = Math.ceil(f.cv.width * 1.15), cv = mkc(w, w); cv.getContext('2d').drawImage(f.cv, 0, 0, w, w); s.enP[t] = { cv, h: w / 2 / RES }; }
  s.gem = [gemSprite(0), gemSprite(1), gemSprite(2)];
  s.bul = glow(C.cy, 9, .3); s.spark = glow(C.ye, 8, .2); s.wf = glow('#ffffff', 20, .45);
  // 적 탄: 주황 네모 적과 헷갈리지 않게 빨강 가시 모양 + 흰 테두리 + 어두운 심
  s.eb = lineSprite(6.5, c => { const r = 8; c.shadowColor = '#ff2d55'; c.shadowBlur = 5; c.fillStyle = '#ff2d55'; c.strokeStyle = '#fff'; c.lineWidth = 1.3; c.beginPath(); for (let i = 0; i < 8; i++) { const a = i * .7854, rr = i % 2 ? r * .45 : r; c.lineTo(Math.cos(a) * rr, Math.sin(a) * rr); } c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke(); c.fillStyle = '#3a0010'; c.beginPath(); c.arc(0, 0, r * .26, 0, 7); c.fill(); });
  // 포격수 포탄: 붉은 물방울 모양 + 흰 테 + 어두운 심(적 탄 가시와 다른 모양). 포구 빛은 붉은 번짐
  s.shell = lineSprite(11, c => { c.shadowColor = C.cr; c.shadowBlur = 7; c.fillStyle = C.cr; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(0, -11); c.quadraticCurveTo(8.5, -2, 7, 3.5); c.arc(0, 3.5, 7, 0, Math.PI); c.quadraticCurveTo(-8.5, -2, 0, -11); c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke(); c.fillStyle = '#3a0010'; c.beginPath(); c.arc(0, 3.5, 2.6, 0, 7); c.fill(); });
  s.cg = glow(C.cr, 12, .3);
  // 내 오비트 구슬: 보라 나방과 구분되게 흰 심 + 흰 고리 테두리
  s.orb = lineSprite(15, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 15); g.addColorStop(0, '#fff'); g.addColorStop(.3, '#e3c8ff'); g.addColorStop(.55, hexA(C.pu, .55)); g.addColorStop(1, hexA(C.pu, 0)); c.fillStyle = g; c.beginPath(); c.arc(0, 0, 15, 0, 7); c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.arc(0, 0, 8.5, 0, 7); c.stroke(); c.strokeStyle = C.cy; c.lineWidth = 1; c.beginPath(); c.arc(0, 0, 11, -.6, .9); c.stroke(); });
  // 진화 무기 그림(12/15, 우리 모양): 유성 펄스 = 금빛 머리, 수호 고리 = 얼음빛 초승달 방패 날(볼록한 쪽이 바깥), 회오리 톱날 = 흰 갈고리 톱니 10개
  s.bulE = glow(EVO.pulse.col, 16.25, .32);
  s.orbE = lineSprite(19, c => { c.shadowColor = '#3fdcff'; c.shadowBlur = 10; c.fillStyle = '#dffbff'; c.strokeStyle = '#fff'; c.lineWidth = 1.6; c.beginPath(); c.moveTo(-6, -17); c.quadraticCurveTo(22, 0, -6, 17); c.quadraticCurveTo(6, 0, -6, -17); c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke(); c.strokeStyle = '#18a9cc'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(-1, -10); c.quadraticCurveTo(11, 0, -1, 10); c.stroke(); });
  s.discE = lineSprite(23, c => { const r = 21; c.shadowColor = DISC_C; c.shadowBlur = 10; c.fillStyle = EVO.disc.col; c.strokeStyle = DISC_C; c.lineWidth = 1.6; c.beginPath(); for (let i = 0; i < 10; i++) { const a = i * .6283; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); c.lineTo(Math.cos(a + .44) * r * .64, Math.sin(a + .44) * r * .64); } c.closePath(); c.fill(); c.shadowBlur = 0; c.stroke(); c.fillStyle = '#062a26'; c.beginPath(); c.arc(0, 0, r * .36, 0, 7); c.fill(); c.strokeStyle = DISC_C; c.lineWidth = 2; c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, 0, 2.4, 0, 7); c.fill(); });
  s.item = { mag: emojiSprite('🧲', '#fff', 18), bomb: emojiSprite('💣', '#fff', 18),
    // 회복: 초록 육각 적과 헷갈리지 않게 분홍 고리 안 흰 십자
    heal: lineSprite(16, c => { c.shadowColor = '#ff8ac4'; c.shadowBlur = 10; c.fillStyle = '#3a0f2a'; c.strokeStyle = '#ff8ac4'; c.lineWidth = 2.4; c.beginPath(); c.arc(0, 0, 13, 0, 7); c.fill(); c.stroke(); c.shadowBlur = 0; c.fillStyle = '#fff'; c.fillRect(-2.8, -8, 5.6, 16); c.fillRect(-8, -2.8, 16, 5.6); }),
    // 보급 캡슐(정예·보스 보상): 네온 선으로 그린 육각 캡슐(우리 모양)
    chest: lineSprite(22, c => { const r = 19; c.shadowColor = C.ye; c.shadowBlur = 12; c.fillStyle = '#2a1c00'; c.strokeStyle = C.ye; c.lineWidth = 2.6; c.beginPath(); for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + i * 1.047; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.closePath(); c.fill(); c.stroke(); c.shadowBlur = 0; c.strokeStyle = '#fff3b0'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-r * .866, -r * .1); c.lineTo(r * .866, -r * .1); c.stroke(); c.fillStyle = '#fff'; c.strokeStyle = C.pk; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, -r * .1 - 6); c.lineTo(5, -r * .1); c.lineTo(0, -r * .1 + 6); c.lineTo(-5, -r * .1); c.closePath(); c.fill(); c.stroke(); c.strokeStyle = '#fff'; c.lineWidth = 1.2; for (const a of [-2.2, -1.57, -.94]) { c.beginPath(); c.moveTo(Math.cos(a) * (r + 3), Math.sin(a) * (r + 3)); c.lineTo(Math.cos(a) * (r + 7), Math.sin(a) * (r + 7)); c.stroke(); } }) };
  // 바닥 장식: 네온 표지 기둥(그림만, 닿지 않음)
  s.pyl = lineSprite(22, c => { c.globalAlpha = .9; const g = c.createRadialGradient(0, 14, 0, 0, 14, 16); g.addColorStop(0, '#ffffff38'); g.addColorStop(1, '#ffffff00'); c.fillStyle = g; c.save(); c.scale(1, .4); c.beginPath(); c.arc(0, 35, 16, 0, 7); c.fill(); c.restore(); c.strokeStyle = '#ffffffb0'; c.lineWidth = 1.4; c.beginPath(); c.moveTo(0, -20); c.lineTo(5, -8); c.lineTo(3, 14); c.lineTo(-3, 14); c.lineTo(-5, -8); c.closePath(); c.stroke(); c.beginPath(); c.moveTo(-5, -8); c.lineTo(5, -8); c.moveTo(0, -20); c.lineTo(0, 14); c.stroke(); c.fillStyle = '#fff'; c.beginPath(); c.arc(0, -20, 1.8, 0, 7); c.fill(); });
  s.sh = (() => { const cv = mkc(64, 24), c = cv.getContext('2d'); c.scale(1, .375); const g = c.createRadialGradient(32, 32, 0, 32, 32, 32); g.addColorStop(0, 'rgba(0,0,0,.62)'); g.addColorStop(.55, 'rgba(0,0,0,.4)'); g.addColorStop(1, 'rgba(0,0,0,0)'); c.fillStyle = g; c.fillRect(0, 0, 64, 64); return { cv }; })(); // 적 접지 그림자: 흐린 타원 한 장
  s.disc = (() => { const r = 13, sz = (r * 2 + 10) * RES, cv = mkc(sz, sz), c = cv.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(RES, RES); c.shadowColor = DISC_C; c.shadowBlur = 10; c.strokeStyle = '#fff'; c.lineWidth = 4.6; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.shadowBlur = 0; c.strokeStyle = DISC_C; c.lineWidth = 2.6; c.beginPath(); c.arc(0, 0, r, 0, 7); c.stroke(); c.fillStyle = '#eafffb'; /* 청록 고리 + 흰 테(주황 네모 적과 구분) */ for (let i = 0; i < 3; i++) { c.beginPath(); c.arc(Math.cos(i * 2.094) * r * .5, Math.sin(i * 2.094) * r * .5, 3, 0, 7); c.fill(); } return { cv, h: sz / 2 / RES }; })();
  return s;
}

/* ---------- 배경 테마(꾸미기) ---------- */
const THEME = {
  base: { bg: '#07031a', g1: '#22d3ee', g2: '#ff3d9a', p: null },
  desert: { bg: '#170904', g1: '#ff8a3d', g2: '#ffd23f', p: 'sand', fl: 'desert' },
  deep: { bg: '#010b1a', g1: '#16e0c8', g2: '#3a7bff', p: 'bubble', fl: 'deep' },
  sakura: { bg: '#14041a', g1: '#ff8ac4', g2: '#c08bff', p: 'petal', fl: 'sakura' },
  palace: { bg: '#080b18', g1: '#ffb85c', g2: '#3fd6c0', p: 'ember', fl: 'palace' }, // fl = 그려 넣은 바닥(아래 FLOOR)
};
let TH = THEME.base, THK = 'base', parts = [], STARS = null, VIG = null;

/* ---------- 화면·DOM ---------- */
let ov, cv, x, hudBtns, panel, opts, G = null, raf = 0, paused = false, last = 0, acc = 0;
let lay = { s: 1, dpr: 1, cw: 0, ch: 0, vw: 0, vh: 0 };
let SKC = ['#e9fdff', '#22d3ee', '#0e7490'], DES = 'base', TRL = '', OWN = null;
function css() {
  const st = document.createElement('style');
  st.textContent = '.sv-ov{position:fixed;inset:0;z-index:9999;background:#07031a;touch-action:none;user-select:none;-webkit-user-select:none;overflow:hidden}.sv-ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block}'
    + '.sv-btns{position:absolute;top:max(8px,env(safe-area-inset-top));right:max(8px,env(safe-area-inset-right));display:flex;gap:6px;z-index:2}.sv-btns button{width:44px;height:44px;border-radius:11px;border:1px solid #ffffff44;background:#0c0620cc;color:#fff;font-size:18px;cursor:pointer}'
    // 패널: PC 큰 화면에선 넓고 글씨 크게(em), 휴대폰에선 사이트 알림(위 64~180px) 아래로 내림
    + '.sv-pn{position:absolute;inset:0;display:flex;align-items:center;justify-content:center;z-index:3;background:#03010acc;overflow:auto;padding:12px}.sv-pn>div{width:min(clamp(340px,26vw,520px),94vw);margin:auto;text-align:center;color:#fff;background:#0c0620;border:2px solid #22d3ee;border-radius:16px;padding:1.1em 1em;box-shadow:0 0 30px #22d3ee55;font-size:clamp(14px,1vw,18px);animation:svPop .22s cubic-bezier(.2,1.5,.4,1) both}'
    + '@keyframes svPop{from{opacity:0;transform:scale(.82) translateY(12px)}to{opacity:1;transform:none}}@keyframes svFl{from{background-color:#ffffff14}to{background-color:#03010acc}}.sv-pn.fl{animation:svFl .12s ease-out}'
    + '.sv-pn>div.gold{border-color:#ffd23f;box-shadow:0 0 34px #ffd23f88,inset 0 0 22px #ffd23f22}.sv-pn h3{font-family:' + FONT_K + ';font-weight:400;font-size:1.6em;color:#ffd23f;margin:2px 0 .45em;text-shadow:0 0 12px #ffd23f}.sv-pn .sc{font-family:' + FONT_N + ';font-size:1.45em;color:#22d3ee;margin:.3em 0;text-shadow:0 0 10px #22d3ee}.sv-pn p{margin:.4em 0;font-size:1em;color:#cfc8ff;line-height:1.5}'
    + '.sv-pn button{display:block;width:100%;min-height:44px;margin:.55em 0 0;padding:.75em;border-radius:12px;border:0;font:inherit;font-size:1.1em;font-weight:800;cursor:pointer}.sv-pn .p1{background:#ffd23f;color:#1a0f00;box-shadow:0 4px 0 #b8860b}.sv-pn .p2{background:#ff3d9a;color:#fff}.sv-pn .p3{background:#ffffff1a;color:#fff}.sv-pn .p4{background:#3ddc84;color:#04220f;box-shadow:0 4px 0 #15803d}.sv-pn .p5{font-size:max(13px,.85em);color:#a99fd6}'
    + '.sv-cards{display:grid;gap:.55em;margin:.55em 0}.sv-pn .sv-card{display:grid;grid-template-columns:3em 1fr;gap:2px .7em;align-items:center;text-align:left;margin:0;padding:.7em .85em;background:#150c33;color:#fff;border:2px solid var(--c);box-shadow:0 0 14px color-mix(in srgb,var(--c) 40%,transparent);font-weight:400;font-size:1em;animation:svPop .22s cubic-bezier(.2,1.6,.4,1) both}.sv-card:nth-child(1){animation-delay:.06s!important}.sv-card:nth-child(2){animation-delay:.12s!important}.sv-card:nth-child(3){animation-delay:.18s!important}'
    + '.sv-card .ic{grid-row:span 2;font-size:2.1em;text-align:center}.sv-card b{font-size:1.07em}.sv-card b i{font-style:normal;font-size:max(12px,.75em);color:#1a0f00;background:var(--c);border-radius:6px;padding:1px 6px;margin-left:4px;vertical-align:2px}.sv-card b em{font-style:normal;font-weight:800;font-size:max(12px,.75em);color:#1a0f00;background:#ffd23f;border-radius:6px;padding:1px 6px;margin-left:4px;vertical-align:2px;box-shadow:0 0 8px #ffd23f}.sv-pn .ng{display:block;color:#ffe98a;font-size:max(12px,.95em)}.sv-card small{color:#cfc8ff;font-size:max(12px,.9em);line-height:1.35}'
    // 진화 카드: 금색 테 + 금빛 바탕(다른 카드는 무기 색 테). 무기 카드 아래 '진화 짝' 한 줄
    + '.sv-pn .sv-card.evo{border-color:#ffd23f;background:linear-gradient(135deg,#4a3500,#1a1038 48%,#3a2906);box-shadow:inset 0 0 0 1px #fff3b0,0 0 0 2px #0c0620,0 0 0 4px #ffd23f,0 0 16px 4px #ffd23f;animation:svPop .22s cubic-bezier(.2,1.6,.4,1) both,svEvo 1.3s ease-in-out infinite alternate}@keyframes svEvo{from{box-shadow:inset 0 0 0 1px #fff3b0,0 0 0 2px #0c0620,0 0 0 4px #ffd23f,0 0 8px 4px #ffd23f88}to{box-shadow:inset 0 0 0 1px #fff3b0,0 0 0 2px #0c0620,0 0 0 4px #ffd23f,0 0 24px 5px #ffd23f}}'
    + '.sv-card.evo b{color:#ffe98a}.sv-card .fr{display:block;color:#fff;font-weight:700}.sv-card .ev{display:block;color:#ffe98a;font-size:max(12px,.94em)}.sv-card .ev.no{color:#9a91cc}.sv-own span.e{background:#ffd23f2e;box-shadow:inset 0 0 0 1px #ffd23f}'
    + '.sv-pn .k{display:none}@media (pointer:fine){.sv-pn .k{display:inline;color:#9a91cc;font-size:max(12px,.78em);margin-left:4px}}.sv-pn .rr{background:#ffffff14;color:#cfc8ff;font-size:max(12px,.92em);padding:.55em}'
    + '.sv-own{display:flex;flex-wrap:wrap;justify-content:center;gap:4px;margin:4px 0 0;font-size:max(12px,.9em);color:#a99fd6}.sv-own span{background:#ffffff10;border-radius:8px;padding:2px 6px}'
    // 휴대폰 세로: 사이트 알림은 game.js __toastTop 으로 맨 위 한 줄(또는 오른쪽 위 작게)이라 위 64px 만 비움(옛 184px → 320×568 에서 패널이 화면 밖으로 나가던 것)
    + '@media (max-width:760px) and (min-height:560px){.sv-pn{padding:64px 10px 12px}.sv-pn>div{padding:.9em .85em}.sv-pn button{padding:.62em;margin-top:.45em}.sv-pn h3{margin-bottom:.3em}}'
    + '@media (max-width:760px) and (min-height:560px) and (max-height:620px){.sv-pn{padding-top:60px}.sv-pn>div{padding:.7em .8em}.sv-pn p{margin:.22em 0;line-height:1.4}.sv-pn button{padding:.5em;margin-top:.38em}.sv-pn h3{font-size:1.45em;margin:0 0 .2em}.sv-pn .sc{margin:.15em 0}.sv-cards{gap:.4em;margin:.4em 0}.sv-pn .sv-card{padding:.5em .7em}}'
    // PC 큰 화면: 패널을 넓고 크게(1366 에서 355px → 약 490px)
    + '@media (min-width:900px) and (min-height:501px){.sv-pn>div{width:min(clamp(460px,36vw,660px),94vw);font-size:clamp(15px,min(1.2vw,2.3vh),21px)}}'
    // 휴대폰 가로(높이 500 이하): 위 ~116px 사이트 알림 자리를 비우고, 글씨 12px·카드 3장 가로·버튼 2열로 짧게
    + '@media (max-height:500px) and (orientation:landscape){.sv-pn{padding:108px 10px 4px;align-items:flex-start}.sv-pn>div{width:min(800px,96vw);font-size:12px;padding:.6em .8em;margin:0 auto}.sv-pn h3{font-size:1.45em;margin:0 0 .2em}.sv-pn .sc{margin:.1em 0}.sv-pn p{margin:.2em 0;line-height:1.35}'
    + '.sv-cards{grid-template-columns:repeat(3,1fr);margin:.4em 0}.sv-pn .sv-card{grid-template-columns:2.2em 1fr;padding:.45em .55em}.sv-card .ic{font-size:1.6em}.sv-pn button{margin-top:.35em;padding:.5em}.sv-pn>div>button:not(.rr){display:inline-block;width:calc(33.3% - 4px);margin-left:2px;margin-right:2px;vertical-align:top;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;font-size:13px}.sv-own{margin-top:2px;font-size:12px}.sv-pn button{min-height:44px}.sv-pn{padding-top:112px}.sv-pn .ng{display:inline;margin-left:.5em}.sv-card small,.sv-card b i,.sv-card b em,.sv-pn .ng,.sv-pn .rr,.sv-pn .k{font-size:12px}.sv-pn .p5{font-size:13px}}'
    + '@media (max-height:370px) and (orientation:landscape){.sv-pn{padding:46px 8px 2px}.sv-pn>div{padding:.35em .7em}.sv-pn h3{font-size:1.3em;margin:0}.sv-pn .sc{font-size:1.25em;margin:0}.sv-pn p{margin:.08em 0;line-height:1.25}.sv-cards{margin:.25em 0}.sv-pn button{margin-top:.25em}.sv-own{margin-top:1px}}'
    + '@media (max-height:380px) and (min-height:371px) and (orientation:landscape){.sv-pn{padding-top:104px;padding-bottom:0}}'
    + '@media (prefers-reduced-motion:reduce){.sv-pn>div,.sv-pn .sv-card,.sv-pn .sv-card.evo,.sv-pn.fl{animation:none}}';
  document.head.appendChild(st);
}
function mkDom() {
  css();
  ov = document.createElement('div'); ov.className = 'sv-ov'; ov.hidden = true;
  cv = document.createElement('canvas'); x = cv.getContext('2d', { alpha: false }); ov.appendChild(cv);
  hudBtns = document.createElement('div'); hudBtns.className = 'sv-btns';
  hudBtns.innerHTML = '<button type="button" data-k="m" aria-label="소리"></button><button type="button" data-k="p" aria-label="일시정지">Ⅱ</button><button type="button" data-k="x" aria-label="나가기">✕</button>';
  ov.appendChild(hudBtns);
  panel = document.createElement('div'); panel.className = 'sv-pn'; panel.hidden = true; ov.appendChild(panel);
  document.body.appendChild(ov);
  const mb = hudBtns.querySelector('[data-k=m]'); mb.textContent = A.muted ? '🔇' : '🔊';
  hudBtns.addEventListener('pointerdown', e => e.stopPropagation());
  hudBtns.onclick = e => {
    const k = e.target.dataset.k;
    if (k === 'm') { A.muted = !A.muted; mb.textContent = A.muted ? '🔇' : '🔊'; try { localStorage.setItem('sv_mute', A.muted ? '1' : '0'); } catch (er) {} if (A.master) A.master.gain.value = A.muted ? 0 : .45; }
    if (k === 'p') { const n = performance.now(); if (n - pBtnT < 300) return; pBtnT = n; pause(!paused); } // 빠른 두 번 탭은 한 번으로
    if (k === 'x') { if (G && (G.mode === 'play' || G.mode === 'lvl') && !twoTap(e.target, '한 번 더 누르면 나가기 (지금 판은 끝나요)')) return; if (G && G.endless && (G.mode === 'play' || G.mode === 'lvl')) finish(true); /* 무한 모드: 3분 생존은 이미 성공 → 두 번째 탭에 기록 마감 */ else if (G && G.mode === 'dying') finish(false); else if (G && G.mode === 'clear') finish(true); close(); }  // 죽는 연출·3분 클리어 중 ✕: 결과(점수 제출)를 먼저 끝내고 닫음
  };
  panel.addEventListener('pointerdown', e => e.stopPropagation());
  addEventListener('resize', () => { if (!ov.hidden) layout(); });
  document.addEventListener('visibilitychange', () => { if (document.hidden && G && G.mode === 'play' && !paused) pause(true, true); if (A.ctx && !ov.hidden) aRun(!document.hidden && !paused); }); // 탭을 숨기면 카드 창·결과 화면에서도 소리 시계를 세우고, 돌아오면 다시 돌림(멈춤 중이면 그대로)
  addEventListener('blur', () => { for (const k in keys) keys[k] = 0; if (!ov.hidden && G && G.mode === 'play' && !paused && !DEBUG) pause(true, true); });
  input();
}
// 보이는 넓이를 기기와 상관없이 거의 같게(세로폰·가로 PC 모두 약 700×700 넓이)
function fit(cw, ch) {
  let dpr = Math.min(window.devicePixelRatio || 1, 2); if (cw * ch * dpr * dpr > 3.6e6) dpr = Math.sqrt(3.6e6 / (cw * ch));
  let s = Math.sqrt(cw * ch / (700 * 700)); s = Math.min(s, Math.min(cw, ch) / 430); const s0 = s; // s0 = 옛 배율: 적 등장 거리는 이것으로(확대는 그림만, 밸런스 그대로)
  if (ch > cw) s = Math.max(s, cw / 410); // 세로폰: 루미·적이 너무 작지 않게(보이는 폭 약 410)
  else if (ch <= 500) s = Math.max(s, ch / 420); // 휴대폰 가로: 보이는 높이 약 420
  else s = Math.max(s, cw / 1300, ch / 470); // 넓은 PC: 보이는 폭 최대 1300(적 등장 거리는 ringPos 의 최소 560 그대로)
  return { s, s0, dpr, r: clamp(Math.round(s * dpr * 1000) / 1000, 1, 3) }; // r: 그림을 굽는 배율(화면 배율 그대로 구워 1:1 로 찍는다. 그림만)
}
function layout() {
  const cw = ov.clientWidth || innerWidth, ch = ov.clientHeight || innerHeight, { s, s0, dpr, r } = fit(cw, ch);
  lay = { s, dpr, cw, ch, vw: cw / s, vh: ch / s, rR: Math.hypot(cw / s0, ch / s0) / 2 + 40 }; if (G) G.still = 0;
  cv.width = Math.round(cw * dpr); cv.height = Math.round(ch * dpr);
  if (r !== RES || !SP) { RES = r; SP = buildSprites(); }
}

/* ---------- 입력: PC 방향키·WASD(또는 마우스 누른 채 끌기), 모바일 아무 곳이나 대고 끄는 조이스틱 ---------- */
const keys = {}; let stick = null, pBtnT = 0, pnT = 0, PLOCK = 300; // pnT = 패널을 띄운 시각: PLOCK(0.3초) 안의 클릭·키는 무시(연타가 새 패널까지 누르는 것 막기)
function input() {
  addEventListener('keydown', e => {
    if (ov.hidden) return; const k = e.key; if (!paused && A.ctx && A.ctx.state !== 'running') aRun(1); // 키보드만 쓰는 사람: 브라우저가 소리를 막아 둔 채 시작했으면 첫 키에서 소리 시계를 돌림(멈춤 중에는 그대로)
    if (/^Arrow|^[wasdWASD ]$/.test(k)) e.preventDefault();
    if (e.repeat) { if (!paused && /^Arrow|^[wasdWASD]$/.test(k)) keys[k.length === 1 ? k.toLowerCase() : k] = 1; return; } // 길게 눌러 반복되는 키: 이동 기록만(멈춤 풀기·P 토글·카드 고르기는 안 함)
    if (G && G.mode === 'lvl' && panel.hidden && /^[123rR]$/.test(k)) return; // 캡슐 여는 0.25초 동안 카드·카드 바꾸기 키만 안 받음(이동 키는 기록해 연출 뒤 바로 움직임)
    if (G && G.mode === 'lvl' && /^[123]$/.test(k)) { const b = panel.querySelectorAll('.sv-card')[+k - 1]; if (b) b.click(); return; }
    if (G && G.mode === 'lvl' && (k === 'r' || k === 'R')) { const b = panel.querySelector('.rr'); if (b) b.click(); return; }
    if (k === 'Escape' || k === 'p' || k === 'P') { if (G && G.mode === 'play') pause(!paused); return; }
    if (paused && G && G.mode === 'play') { pause(false); return; }
    keys[k.length === 1 ? k.toLowerCase() : k] = 1;
  });
  addEventListener('keyup', e => { const k = e.key; keys[k.length === 1 ? k.toLowerCase() : k] = 0; });
  ov.addEventListener('pointerdown', e => {
    if (paused) { pause(false); return; }
    audioInit(); if (stick && !stick.mouse && e.pointerType !== 'mouse') { stick.alt = { id: e.pointerId, x: e.clientX, y: e.clientY }; try { ov.setPointerCapture(e.pointerId); } catch (er) {} return; } // 둘째 손가락: 기억해 두었다가 첫 손가락을 떼면 조이스틱을 넘겨받음
    stick = { id: e.pointerId, mouse: e.pointerType === 'mouse', sx: e.clientX, sy: e.clientY, x: e.clientX, y: e.clientY };
    try { ov.setPointerCapture(e.pointerId); } catch (er) {}
  });
  ov.addEventListener('pointermove', e => { if (stick && stick.id === e.pointerId) { stick.x = e.clientX; stick.y = e.clientY; } else if (stick && stick.alt && stick.alt.id === e.pointerId) { stick.alt.x = e.clientX; stick.alt.y = e.clientY; } });
  const up = e => { if (stick && stick.id === e.pointerId) { const a = stick.alt; stick = a ? { id: a.id, mouse: false, sx: a.x, sy: a.y, x: a.x, y: a.y } : null; } else if (stick && stick.alt && stick.alt.id === e.pointerId) stick.alt = null; };
  ov.addEventListener('pointerup', up); ov.addEventListener('pointercancel', up);
  ov.addEventListener('contextmenu', e => e.preventDefault());
}
function moveDir() {
  let dx = 0, dy = 0;
  if (keys.ArrowLeft || keys.a) dx -= 1; if (keys.ArrowRight || keys.d) dx += 1; if (keys.ArrowUp || keys.w) dy -= 1; if (keys.ArrowDown || keys.s) dy += 1;
  if (stick) { const sx = stick.x - stick.sx, sy = stick.y - stick.sy, l = Math.hypot(sx, sy), dz = 6, full = 46; if (l > dz) { const m = Math.min(1, (l - dz) / (full - dz)); dx = sx / l * m; dy = sy / l * m; } }
  if (G && G.bot) { const b = botDir(); dx = b[0]; dy = b[1]; }
  const l = Math.hypot(dx, dy); if (l > 1) { dx /= l; dy /= l; }
  return [dx, dy];
}

/* ---------- 그림 전용 상태 V: 판정·점수·시드 난수와 무관(시뮬레이션은 V 를 읽지 않는다). 난수는 Math.random 만 ---------- */
let V = null;
function vNew() { V = { cap: null, cx: null, ev: null, t: 0, pk: [], pop: [], ring: 0, xpFl: 0, mv: 0, gh: [], ghT: 0, die: null, cel: null, rej: 0, kt: [], shk: 0, punch: 0, fl: 0, vz: 1, cmx: 0, cmy: 0, rm: false }; try { V.rm = matchMedia('(prefers-reduced-motion:reduce)').matches; } catch (e) {} }
function vStep(dt) {
  V.t += dt; V.ring = Math.max(0, V.ring - dt); V.xpFl = Math.max(0, V.xpFl - dt); V.rej = Math.max(0, V.rej - dt); V.shk = Math.max(0, V.shk - dt); V.punch = Math.max(0, V.punch - dt); V.fl = Math.max(0, V.fl - dt); { const tz = G.boss && !G.boss.dead ? VZ_B : 1; V.vz = V.rm ? tz : V.vz < tz ? Math.min(tz, V.vz + dt * .44) : Math.max(tz, V.vz - dt * .44); } /* 보스가 살아 있는 동안 화면을 0.5초에 걸쳐 0.78배로 넓게(그림만: lay·판정은 그대로) */ { let tx = 0, ty = 0; if (G.boss && !G.boss.dead) { tx = (G.boss.x - G.px) * CAM_K; ty = (G.boss.y - G.py) * CAM_K; const l = Math.hypot(tx, ty), mx = Math.min(lay.vw, lay.vh) / V.vz * .18; if (l > mx) { tx *= mx / l; ty *= mx / l; } } const k = V.rm ? 1 : Math.min(1, dt * 3); V.cmx += (tx - V.cmx) * k; V.cmy += (ty - V.cmy) * k; } /* 그림 카메라를 보스 쪽으로 최대 25%(짧은 변의 18% 안) 당김. 판정·조작 좌표는 그대로 */ if (V.cx && (V.cx.t += dt) >= .5) V.cx = null; if (V.ev && (V.ev.t += dt) >= .9) V.ev = null; if (V.ev && !V.rm && V.ev.t >= .3 && G) { const q = (V.ev.t - .3) / .6, R = 24 + (1 - (1 - q) * (1 - q)) * 150; for (const e of G.en) if (!e.dead && Math.abs(Math.hypot(e.x - G.px, e.y - G.py) - R) < e.r + 14) e.bh = V.t + .07; } /* 진화 고리가 지나가는 적은 흰 번쩍(그림만: 피해·점수·난수 없음) */
  for (const p of V.pk) p.t += dt; if (V.pk.length && V.pk[0].t >= .16) V.pk = V.pk.filter(p => p.t < .16);
  let old = 0; for (const p of V.pop) { p.t += dt; if (p.t >= p.life) old = 1; } if (old) V.pop = V.pop.filter(p => p.t < p.life);
}
function fxStep(dt) { for (const f of G.fx) { f.t += dt; if (f.t > 0) { f.x += f.vx * dt; f.y += f.vy * dt; f.vx *= .92; f.vy *= .92; } } G.fx = G.fx.filter(f => f.t < f.life); }
function popFx(e) { // 처치: 0.08초 하얗게 부풀다 터짐 + 흰 번쩍. 정예·보스는 2프레임 멈칫한 듯 크게(그림만: 확대·번쩍, 시뮬레이션은 안 멈춤)
  const big = e.type === 'elite' || e.type === 'boss', fp = e.type === 'boss' ? vin(e.x, e.y) : [e.x, e.y];
  if (V.pop.length < 48) V.pop.push({ type: e.type, x: fp[0], y: fp[1], r: e.r, t: 0, life: big ? .16 : .08, big, fl: big || V.pop.length < 10 });
  if (big) { V.punch = .14; V.fl = V.rm ? 0 : .07; V.flp = fp; } // 움직임 줄이기 설정이면 화면 번쩍 없음
  const kt = V.kt; kt.push(V.t); while (kt.length && V.t - kt[0] > .2) kt.shift(); if (kt.length >= 5) V.shk = .14; // 0.2초 안 5마리 이상
}

/* ---------- 게임 상태 ---------- */
function stat(k) { return G.p[k] || 0; }
function cdMul() { return 1 - .08 * stat('clock'); }
function dmgMul() { return 1 + .12 * stat('power'); }
function newGame() {
  twoTapClear();
  const rngS = opts.rng('spawn'), rngD = opts.rng('drop');
  G = {
    mode: 'play', t: 0, px: 0, py: 0, hx: 0, hy: 1, hp: 100, maxHp: 100, inv: 0, lv: 1, xp: 0, need: 3, kills: 0, score: 0, pts: 0,
    en: [], bul: [], eb: [], gems: [], items: [], fx: [], texts: [], dn: [], dnI: 0, kr: [], bossFx: 0, bolts: [], rings: [], beams: [], trail: [], shells: [],
    w: { pulse: 1 }, p: {}, evo: {}, orbCd: [], cd: { pulse: .3 }, orbA: 0, rngS, rngD, spawnAcc: 0, ev: {}, pauseLeft: 1, cnt: 0, autoP: false,
    cont: 0, endless: false, clearT: 0, reroll: 1, pend: 0, chest: 0, boss: null, bossN: 0, debug: DEBUG, shake: 0, flash: 0, dead: 0, regenAcc: 0, best: 0, hurtT: 0, gemN: 0,
  };
  try { G.best = +localStorage.getItem('sv_best_' + opts.day) || 0; } catch (e) {}
  for (const k in keys) keys[k] = 0; stick = null; parts = []; vNew(); aNew();
}
const NEED_K = 3, LV_GAP = 1.5; // Lv.6 뒤부터 더 가파르게(3분에 레벨업 29~30번 → 카드 창 22~25번(캡슐 포함): 6초마다 판이 멈추던 것)
function need(lv) { return Math.round(3 + lv * 2.2 + Math.max(0, lv - 6) * NEED_K + Math.max(0, lv - 12) * 3.5 + Math.max(0, lv - 30) * 10); }

/* 적 등장: 시간표(0~3분) + 무한 모드. 매일 같은 시드라 모두 같은 순서로 나온다 */
function diff() { return G.t; }
function hpMul() { const t = G.t; return 1 + t / 110 + Math.max(0, t - 120) / 140 + Math.max(0, t - CLEAR_T) / 40 + Math.pow(Math.max(0, t - CLEAR_T) / 60, 2) * .6; }
// 적이 주는 피해: 시간이 갈수록 조금씩, 무한 모드에선 빠르게
function dmgIn() { const t = G.t; return 1 + t / 200 + Math.max(0, t - CLEAR_T) / 70; }
function spawnRate() { const t = G.t; return Math.min(12, 1.1 + t * .03 + Math.max(0, t - 100) * .02) + Math.max(0, t - CLEAR_T) * .04; }
function pickType(r) {
  const t = G.t, w = { drone: 10 };
  if (t > 20) w.bat = 3 + Math.min(4, t / 40);
  if (t > 40) w.dart = 4;
  if (t > 65) w.tank = 2 + Math.min(3, (t - 65) / 40);
  if (t > 95) w.shoot = 2.5 + Math.max(0, t - CLEAR_T) / 30;
  if (t > 52) w.ram = 1 + Math.min(1.4, (t - 52) / 80); // 새 적 3종: 첫 등장 알림 몇 초 뒤부터 조금씩 섞임(새 낱말은 뒤에 붙여 0:45 까지는 옛 판과 같은 순서)
  if (t > 84) w.twin = 1.6 + Math.min(1.6, (t - 84) / 70);
  if (t > 114) w.mort = 1 + Math.min(1, (t - 114) / 60);
  let sum = 0; for (const k in w) sum += w[k]; let v = r * sum;
  for (const k in w) { v -= w[k]; if (v <= 0) return k; } return 'drone';
}
function spawnAt(type, x, y, extra) {
  const e = ET[type], m = hpMul() * (type === 'boss' && G.bossN ? BOSS_N / e.hp * (1 + G.bossN * .6) : 1); // 첫 오버로드(2:30)만 3분 안에 잡을 수 있게 낮춘 체력, 무한 모드의 Mk.2 부터는 옛 강도(5200 기준) 그대로
  const o = { type, x, y, hp: e.hp * m, max: e.hp * m, r: type === 'boss' ? 46 : e.r, free: !!(extra && extra.fix), // 보스: 그림만 64로 키우고 판정은 옛 46 그대로(밸런스 유지)
    spd: e.spd * (1 + Math.min(.3, G.t / 600) + Math.min(.9, Math.max(0, G.t - CLEAR_T) / 300)), vx: 0, vy: 0, hitT: 0, kb: 0, kx: 0, ky: 0, cd: extra && (extra.fix || extra.nr) ? 2 : 1 + G.rngS() * 2, ph: extra && (extra.fix || extra.nr) ? 0 : G.rngS() * 6.28, oh: {} };
  if (extra) Object.assign(o, extra);
  G.en.push(o); return o;
}
function ringPos(a, extra) { const R = lay.rR + (extra || 0); return [G.px + Math.cos(a) * R, G.py + Math.sin(a) * R]; }
function spawner(dt) {
  const t = G.t, r = G.rngS;
  // 시간표 이벤트
  const ev = (k, at, f) => { if (!G.ev[k] && t >= at) { G.ev[k] = 1; f(); } };
  // 시작 0.5초: 화면 바로 바깥에서 약한 적 6마리(고정 각도, 시드 rng 안 씀 → 오늘의 같은 판 순서 그대로)
  ev('open', .5, () => { for (let i = 0; i < 6; i++) { const a = .9 + i * 1.047, c = Math.cos(a), s2 = Math.sin(a), d = Math.min(lay.vw / 2 / (Math.abs(c) || 1e-3), lay.vh / 2 / (Math.abs(s2) || 1e-3)) + 24; spawnAt('drone', G.px + c * d, G.py + s2 * d, { fix: 1 }); } });
  for (let i = 0; i < 7; i++) ev('e' + i, 2 + i * .3, () => { const a = .4 + i * 2.513; spawnAt('drone', G.px + Math.cos(a) * 500, G.py + Math.sin(a) * 500, { nr: 1 }); }); // 2~4초: 약한 드론 7마리가 사방 고정 거리 500 에서(모든 화면 같은 판, 시드 난수 안 씀) → 첫 5초에 쏠 것이 있게
  for (let k = 0; k < 2; k++) ev('f' + k, k ? 13 : 9, () => { let n = 0; for (const e of G.en) if ((e.x - G.px) ** 2 + (e.y - G.py) ** 2 < 430 * 430) n++; if (n >= 5 || G.px * G.px + G.py * G.py < 1600) return; const a = k ? .75 : 3.4, c = Math.cos(a), s2 = Math.sin(a); for (let i = -2; i <= 2; i++) spawnAt('drone', G.px + c * 500 - s2 * i * 38, G.py + s2 * 500 + c * i * 38, { nr: 1 }); }); // 9초·13초: 둘레 430 안에 적이 5마리 미만일 때만 드론 5마리 한 줄(고정 거리·각도, 시드 난수 안 씀) → 첫 고리 전 빈 화면 메움. 시작 자리에서 안 움직인 판(막 시작한 사람)에는 안 나옴(가만히 서기 첫 죽음 30초 유지)
  ev('ring1', 45, () => circle('drone', 22)); ev('elite1', 60, () => elite()); ev('ring2', 90, () => circle('bat', 26));
  ev('elite2', 120, () => { elite(2); elite(0); }); ev('swarm', 135, () => circle('dart', 30));
  ev('boss1', 150, () => boss()); ev('ring3', 165, () => circle('tank', 14));
  ev('nRam', 48, () => newFoe('ram', 2)); ev('nTwin', 80, () => newFoe('twin', 3)); ev('nMort', 110, () => newFoe('mort', 2)); // 새 적은 한 종류씩: 0:48 뿔소, 1:20 쌍둥이 방울, 1:50 포격수
  if (t > CLEAR_T) { // 무한 모드: 40초마다 고리, 60초마다 보스
    const k = Math.floor((t - CLEAR_T) / 40); ev('er' + k, CLEAR_T + k * 40 + 20, () => circle(k % 2 ? 'tank' : 'bat', 26 + k * 2));
    const b = Math.floor((t - CLEAR_T) / 60); ev('eb' + b, CLEAR_T + b * 60 + 45, () => boss());
  }
  // 상시 등장
  if (G.en.length < (G.t > CLEAR_T ? 340 : 280)) {
    G.spawnAcc += spawnRate() * dt;
    while (G.spawnAcc >= 1) {
      G.spawnAcc -= 1; const type = pickType(r()), a = r() * 6.283;
      if (type === 'dart' || (type === 'bat' && r() < .5)) { // 무리 지어 오는 적
        const n = 3 + Math.floor(r() * 3); for (let i = 0; i < n; i++) { const p = ringPos(a + (i - n / 2) * .06, i * 6); spawnAt(type, p[0], p[1]); }
      } else { const p = ringPos(a); spawnAt(type, p[0], p[1]); }
    }
  } else { G.spawnAcc = 0; r(); }
}
function circle(type, n) { const a0 = G.rngS() * 6.28; for (let i = 0; i < n; i++) { const p = ringPos(a0 + i / n * 6.283, -20); spawnAt(type, p[0], p[1], { ring: 1 }); } text(0, -80, '포위 경보!', C.or, 1); sfx('warn', .4); }
// 새 적 첫 등장: 화면 바로 밖에서 n마리(각도는 시드 난수 한 번, 적마다 난수 두 번 — 기기와 무관하게 같은 순서) + 이름 알림 한 번. 첫 마리에는 이름표(그림만)
function newFoe(type, n) { const a0 = G.rngS() * 6.283, T = ET[type]; for (let i = 0; i < n; i++) { const a = a0 + i * 6.283 / n, c = Math.cos(a), s2 = Math.sin(a), d = Math.min(lay.vw / 2 / (Math.abs(c) || 1e-3), lay.vh / 2 / (Math.abs(s2) || 1e-3)) + 60; spawnAt(type, G.px + c * d, G.py + s2 * d, i ? null : { tag: 1 }); } text(0, -80, '새 적: ' + T.name, T.col, 1); text(0, -80, T.tip, '#fff', 1); sfx('pick'); }
function elite(n) { const p = ringPos(G.rngS() * 6.283); spawnAt('elite', p[0], p[1]); if (n !== 0) text(0, -80, n > 1 ? '⭐ 엘리트 ' + n + ' 등장' : '⭐ 엘리트 등장', C.ye, 1); sfx('elite', .5); }
function boss() { const p = ringPos(G.rngS() * 6.283); G.boss = spawnAt('boss', p[0], p[1]); G.bossN++; text(0, -90, '오버로드 ' + (G.bossN > 1 ? 'Mk.' + G.bossN : '') + ' 출현!', C.rd, 1); sfx('boss'); G.shake = .8; G.bossFx = 1.5; }
function text(dx, dy, s, col, big) { let w = 0; if (big) for (const o of G.texts) if (o.ui && o.at !== G.t) w = Math.max(w, 2.25 - o.t); G.texts.push({ x: G.px + dx, y: G.py + dy, s, col, big: !!big, t: -w, ui: !!big, at: G.t }); } // 큰 알림 띠: 다른 순간의 알림이 떠 있으면 그것이 다 사라진 뒤(2.2초)로 줄 세움(같은 순간 두 줄은 함께, 글자만)

/* ---------- 공간 격자(충돌 빠르게) ---------- */
const CELL = 64; let grid = new Map();
function gkey(cx, cy) { return (cx + 4096) * 8192 + (cy + 4096); }
function buildGrid() {
  grid = new Map();
  for (const e of G.en) { if (e.dead) continue; const k = gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL)); let a = grid.get(k); if (!a) grid.set(k, a = []); a.push(e); }
}
function near(x0, y0, r, f) {
  const c0 = Math.floor((x0 - r) / CELL), c1 = Math.floor((x0 + r) / CELL), r0 = Math.floor((y0 - r) / CELL), r1 = Math.floor((y0 + r) / CELL);
  for (let cx = c0; cx <= c1; cx++) for (let cy = r0; cy <= r1; cy++) { const a = grid.get(gkey(cx, cy)); if (a) for (const e of a) if (!e.dead && f(e) === false) return; }
}
function nearest(x0, y0, maxR, skip) {
  let best = null, bd = maxR * maxR;
  for (const e of G.en) { if (e.dead || e.grace > G.t || (skip && skip.has(e))) continue; const d = (e.x - x0) ** 2 + (e.y - y0) ** 2; if (d < bd) { bd = d; best = e; } }
  return best;
}

// 조준: 사거리 안에 정예·보스가 있으면 그것부터. 단, 보통 적이 코앞(AIM_G 안)까지 오면 그 적부터(몸 지키기) — 없으면 가장 가까운 적
const AIM_G = 60, FOCUS = 99;
function aim(x0, y0, maxR, skip) {
  const n = nearest(x0, y0, maxR, skip); if (!n || n.type === 'elite' || n.type === 'boss' || (n.x - x0) ** 2 + (n.y - y0) ** 2 < AIM_G * AIM_G) return n;
  let best = null, bd = maxR * maxR;
  for (const e of G.en) { if (e.dead || (e.type !== 'elite' && e.type !== 'boss') || (skip && skip.has(e))) continue; const d = (e.x - x0) ** 2 + (e.y - y0) ** 2; if (d < bd) { bd = d; best = e; } }
  return best || n;
}

/* ---------- 피해 ---------- */
function hurtEnemy(e, d, kx, ky, kb) {
  if (e.dead || e.grace > G.t) return; e.hp -= d; e.hitT = e.type === 'boss' ? (e.hitT > 0 ? e.hitT : .1) : .12; // grace = 갓 갈라진 작은 방울 0.2초(갈라지는 모습이 보이게)
  { let jx = kx || 0, jy = ky || 0; if (!jx && !jy) { jx = e.x - G.px; jy = e.y - G.py; } const jl = Math.hypot(jx, jy) || 1; e.jx = jx / jl; e.jy = jy / jl; } // 맞은 쪽으로 2~4px 밀려 보이는 방향(그림만, 판정 위치는 그대로)
  if (d < 9000) { // 피해 숫자: 같은 적 0.18초 안이면 합치고, 겹치면 옆으로 비킴, 한 틱 새 숫자 최대 8개(그림용 난수만 씀)
    let n = null; for (const o of G.dn) if (o.e === e && o.t < .18) { n = o; break; }
    if (n) { n.raw += d; n.v = Math.round(n.raw); n.big = n.raw >= 25; n.t = 0; if (n.sz < 1.45) n.y -= 5; n.sz = Math.min(1.45, n.sz + .08); }
    else if (G.dnF < 8) {
      G.dnF++; let nx = e.x + (Math.random() - .5) * e.r; const ny = e.y - e.r * .6;
      for (const sh of [0, 26, -52, 78]) { nx += sh; let hit = false; for (const o of G.dn) if (o.t < .5 && Math.abs(o.x - nx) < (String(o.v).length * 7 + 8) * (o.big ? 1.5 : 1) * (o.sz || 1) && Math.abs(o.y - o.t * 44 - ny) < (o.big ? 24 : 14)) { hit = true; break; } if (!hit) break; }
      n = G.dn[G.dnI] || (G.dn[G.dnI] = {}); G.dnI = (G.dnI + 1) % 40; n.e = e; n.x = nx; n.y = ny; n.raw = d; n.v = Math.round(d); n.big = d >= 25; n.t = 0; n.sz = 1;
    }
  }
  if (d >= 30 && d < 9000 && (e.type === 'boss' || e.type === 'elite') && V) e.bh = V.t + .034; // 큰 피해: 그 적만 2프레임 하얗게 + 살짝 크게(그림만)
  if (kb && e.type !== 'boss' && !(e.type === 'ram' && (e.st === 1 || e.st === 2))) { const l = Math.hypot(kx, ky) || 1; /* 조준·돌진 중인 뿔소는 안 밀림: 보여 준 길 그대로 달린다 */ e.kx = kx / l * kb; e.ky = ky / l * kb; e.kb = .12 * (e.type === 'elite' ? .3 : 1); }
  if (e.hp <= 0) kill(e); else { sfx(e.type === 'boss' ? 'bhit' : e.type === 'elite' ? 'ehit' : 'hit', e.type === 'boss' ? .1 : .06); if (G.en.length < 90 && G.fx.length < 160 && d < 9000) for (let i = 0; i < 2; i++) { const a = Math.atan2(-e.jy, -e.jx) + (Math.random() - .5) * 1.6, sp = 90 + Math.random() * 120; G.fx.push({ x: e.x - e.jx * e.r * .7, y: e.y - e.jy * e.r * .7, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: .16 + Math.random() * .1, col: '#ffffff', a, l: 3 + Math.random() * 2, w: 0 }); } } // 맞은 자리 흰 불티(그림만)
}
function kill(e) {
  if (e.free) { e.dead = true; popFx(e); sfx('kill', .035); burst(e.x, e.y, ET[e.type].col, 0, .08); if (G.kr.length >= 30) G.kr.shift(); G.kr.push({ x: e.x, y: e.y, r: e.r, t: 0 }); return; } // 시작 0.5초 연출용 드론: 점수·보석·아이템 뽑기 없음(오늘 순위 점수 그대로)
  e.dead = true; G.kills++; const T = ET[e.type], mul = G.endless ? 1.5 : 1;
  G.pts += Math.round(T.pts * mul);
  const gv = T.gem; dropGem(e.x, e.y, gv);
  if (e.type === 'elite' || e.type === 'boss') { G.items.push({ k: 'chest', x: e.x, y: e.y, t: 0 }); { let n = 0; for (const it of G.items) if (it.k === 'chest') n++; if (n > 60) G.items.splice(G.items.findIndex(it => it.k === 'chest'), 1); } /* 안 주운 캡슐은 60개까지(가장 오래된 것부터 지움) */ G.shake = .3; { const fp = e.type === 'boss' ? vin(e.x, e.y) : [e.x, e.y]; for (let i = 0; i < 18; i++) burst(fp[0], fp[1], T.col, 1); } }
  if (e.type === 'elite') text(0, -80, '⭐ 엘리트 격파! 보급 캡슐', C.ye, 1);
  if (e.type === 'boss') { if (G.boss === e) G.boss = G.en.find(o => o.type === 'boss' && !o.dead && o !== e) || null; /* 남은 보스가 있으면 계속 추적 */ for (const b of G.eb) if (b.bo) b.life = 0; G.inv = Math.max(G.inv, .6); /* 격파 순간: 보스가 쏜 탄을 지우고 0.6초 무적 */ G.pts += Math.round(3000 * mul); text(0, -90, '오버로드 격파! +' + Math.round(3000 * mul).toLocaleString(), C.ye, 1); }
  else { const r = G.rngD(); if (r < .012) G.items.push({ k: 'heal', x: e.x, y: e.y, t: 0 }); else if (r < .016) G.items.push({ k: 'mag', x: e.x, y: e.y, t: 0 }); else if (r < .019) G.items.push({ k: 'bomb', x: e.x, y: e.y, t: 0 }); }
  if (e.type === 'twin' && !G.bombing && G.en.length < 400) { // 쌍둥이 방울: 루미 반대쪽 양옆으로 작은 방울 둘이 튀어 나감(시드 난수 안 씀 → 언제 잡아도 뒤 등장 순서는 그대로)
    const dx = e.x - G.px, dy = e.y - G.py, l = Math.hypot(dx, dy) || 1, ux = dx / l, uy = dy / l;
    for (const sd of [-1, 1]) { const m = spawnAt('mini', e.x - uy * sd * 9, e.y + ux * sd * 9, { nr: 1 }); m.kx = (-uy * sd * .8 + ux * .6) * 240; m.ky = (ux * sd * .8 + uy * .6) * 240; m.kb = .22; m.grace = G.t + .2; } }
  popFx(e); sfx(e.type === 'boss' ? 'bkill' : e.type === 'elite' ? 'ekill' : 'kill', .035, e.type); burst(e.x, e.y, T.col, 0, .08);
  if (G.kr.length >= 30) G.kr.shift(); G.kr.push({ x: e.x, y: e.y, r: e.r, t: 0 });
}
function dropGem(x0, y0, v) {
  if (G.gems.length > 360) { // 너무 많으면 가장 먼 보석에 합침
    let far = G.gems[0], fd = 0; for (const g of G.gems) { const d = (g.x - G.px) ** 2 + (g.y - G.py) ** 2; if (d > fd) { fd = d; far = g; } } far.v += v; far.k = far.v >= 10 ? 2 : far.v >= 3 ? 1 : 0; return;
  }
  G.gems.push({ x: x0, y: y0, v, k: v >= 10 ? 2 : v >= 3 ? 1 : 0, pull: GPULL ? 300 : 0 });
}
function burst(x0, y0, col, big, delay) { if (!big && G.fx.length > 380) return; /* 조각 총량 상한: 떼가 몰릴 때는 생략 */ const n = big ? (G.en.length > 150 ? 1 : 3) : G.en.length > 150 ? 3 : G.en.length > 60 ? 4 : 5; for (let i = 0; i < n; i++) { const a = Math.random() * 6.28, s = (big ? 60 : 130) + Math.random() * (big ? 260 : 210); G.fx.push({ x: x0, y: y0, vx: Math.cos(a) * s, vy: Math.sin(a) * s, t: -(delay || 0), life: big ? .35 + Math.random() * .25 : .75, rs: big ? 0 : 1, col, a: Math.random() * 3.14, l: 4 + Math.random() * 5, w: Math.random() < .5 ? 9 : -9 }); } if (G.fx.length > 500) G.fx.splice(0, G.fx.length - 500); }
function hurtPlayer(d) {
  if (G.inv > 0 || G.god || G.mode !== 'play') return;
  d *= 1 - .08 * stat('armor'); G.hp -= d; G.inv = .55; G.hurtT = .25; G.shake = Math.max(G.shake, .18); sfx('hurt', .1);
  if (G.hp <= 0) { G.hp = 0; die(); }
}

/* ---------- 무기 ---------- */
function fireWeapons(dt) {
  const w = G.w, cm = cdMul(), dm = dmgMul();
  for (const k in w) { G.cd[k] = (G.cd[k] || 0) - dt; }
  // 펄스 샷
  if (w.pulse && G.cd.pulse <= 0) {
    const L = w.pulse, E = G.evo.pulse, n = 1 + (L >= 3) + (L >= 5), t = aim(G.px, G.py, 520); // E = 유성 펄스(진화): 모든 탄이 끝까지 꿰뚫고, 처음 맞힌 자리에서 폭발(주변 적에게 절반 피해)
    if (t) {
      const a0 = Math.atan2(t.y - G.py, t.x - G.px), d = 13 * (L >= 2 ? 1.25 : 1) * (E ? 1.15 : 1) * dm, big = E || t.type === 'elite' || t.type === 'boss'; // 정예·보스를 노린 탄은 사이의 적을 꿰뚫고 날아감(집중탄) — 떼에 막혀 큰 적이 안 죽던 것
      for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * .16; G.bul.push({ k: 'pulse', x: G.px, y: G.py, vx: Math.cos(a) * 520, vy: Math.sin(a) * 520, d, life: 1.1, pierce: big ? FOCUS : L >= 5 ? 1 : 0, r: E ? 8 : 6, hit: null, e: E }); }
      sfx('shot', .08);
    }
    G.cd.pulse = (E ? .33 : L >= 4 ? .36 : .5) * cm;
  }
  // 체인 번개
  if (w.chain && G.cd.chain <= 0) {
    const L = w.chain, E = G.evo.chain, hops = 3 + (L >= 2) * 2 + (L >= 5) * 3 + (E ? 2 : 0), d = 18 * (L >= 3 ? 1.3 : 1) * (E ? 1.15 : 1) * dm, ways = E ? 3 : L >= 5 ? 2 : 1; // E = 폭풍 사슬(진화): 3줄기·10마리, 번개로 쓰러뜨린 적의 보석은 바로 끌려옴
    let any = false, t1 = null; GPULL = E ? 1 : 0;
    for (let wv = 0; wv < ways; wv++) {
      const seen = new Set(); let cx = G.px, cy = G.py, pts = [[cx, cy]];
      let t = aim(cx, cy, 380); if (wv && t && t.type !== 'elite' && t.type !== 'boss') { seen.add(t); if (wv > 1 && t1) seen.add(t1); t = nearest(cx, cy, 380, seen); seen.clear(); } if (wv === 1) t1 = t; // 둘째 줄기: 첫 타깃이 정예·보스면 같이 때리고, 아니면 옛 그대로 둘째로 가까운 적. 셋째 줄기(진화)는 둘째 줄기 적도 건너뜀
      for (let i = 0; i < hops && t; i++) { seen.add(t); pts.push([t.x, t.y]); hurtEnemy(t, d); cx = t.x; cy = t.y; t = nearest(cx, cy, 170, seen); }
      if (pts.length > 1) { G.bolts.push({ pts, t: 0, e: E }); any = true; }
    }
    GPULL = 0; if (any) sfx('zap', .1);
    G.cd.chain = (E ? 1.4 : L >= 4 ? 1.55 : 2.1) * cm;
  }
  // 네온 파동
  if (w.nova && G.cd.nova <= 0) {
    const L = w.nova, E = G.evo.nova, R = 120 * (L >= 2 ? 1.3 : 1) * (E ? 1.2 : 1), d = 18 * (L >= 3 ? 1.35 : 1) * (E ? 1.2 : 1) * dm; // E = 맥동 코어(진화): 더 큰 고리 3번(쿵-쿵-쿵), 더 세게 밀어냄
    G.rings.push({ x: G.px, y: G.py, R, d, t: 0, hit: new Set(), e: E }); if (L >= 5) G.rings.push({ x: G.px, y: G.py, R: R * 1.25, d, t: -.25, hit: new Set(), e: E }); if (E) G.rings.push({ x: G.px, y: G.py, R: R * 1.25, d, t: -.5, hit: new Set(), e: E });
    sfx('nova', .3); G.cd.nova = (E ? 1.9 : L >= 4 ? 2.1 : 2.9) * cm;
  }
  // 부메랑 디스크
  if (w.disc && G.cd.disc <= 0) {
    const L = w.disc, E = G.evo.disc, n = 1 + (L >= 2) + (L >= 4) + (E ? 1 : 0), d = 13 * (L >= 3 ? 1.3 : 1) * (E ? 1.2 : 1) * dm, tg = aim(G.px, G.py, 600), a0 = tg ? Math.atan2(tg.y - G.py, tg.x - G.px) : Math.atan2(G.hy, G.hx), rng = E ? 360 : L >= 5 ? 300 : 230, sp = E ? 520 : 420; // E = 회오리 톱날(진화): 큰 톱날 4개, 더 빠르고 멀리, 더 자주 벰 // 레이저와 같은 규칙: 가장 가까운 적 쪽, 없으면 움직이는 쪽
    for (let i = 0; i < n; i++) { const a = a0 + (i - (n - 1) / 2) * (E ? .42 : .5); G.bul.push({ k: 'disc', x: G.px, y: G.py, a, sp, t: 0, out: rng / sp, d, r: E ? 21 : L >= 3 ? 16 : 13, hitT: new Map(), life: 3, e: E, hg: E ? .24 : .35 }); }
    sfx('disc', .2); G.cd.disc = (E ? 1.1 : L >= 5 ? 1.25 : 1.75) * cm;
  }
  // 프리즘 레이저
  if (w.laser && G.cd.laser <= 0) {
    const L = w.laser, t = aim(G.px, G.py, 600); const a0 = t ? Math.atan2(t.y - G.py, t.x - G.px) : Math.atan2(G.hy, G.hx);
    const E = G.evo.laser, len = E ? 600 : L >= 2 ? 520 : 400, wd = E ? 22 : L >= 2 ? 16 : 11, d = 24 * (L >= 3 ? 1.35 : 1) * dm, n = E ? 5 : L >= 5 ? 3 : 1; // E = 태양 광선(진화): 굵은 금빛 5갈래가 0.36초 머물며 0.17초에 한 번 더(60%) 태움
    for (let i = 0; i < n; i++) {
      const a = a0 + (i - (n - 1) / 2) * (E ? .3 : .45), b = { x: G.px, y: G.py, ux: Math.cos(a), uy: Math.sin(a), len, wd, t: 0, e: E, d };
      G.beams.push(b); beamHit(b, d);
    }
    sfx('laser', .2); G.cd.laser = (E ? 1.6 : L >= 4 ? 1.7 : 2.4) * cm;
  }
}
function beamHit(b, d) { near(b.x + b.ux * b.len / 2, b.y + b.uy * b.len / 2, b.len / 2 + 30, e => { const rx = e.x - b.x, ry = e.y - b.y, along = rx * b.ux + ry * b.uy; if (along < 0 || along > b.len) return; const perp = Math.abs(rx * b.uy - ry * b.ux); if (perp < b.wd / 2 + e.r) hurtEnemy(e, d, b.ux, b.uy, 80); }); }
// 유성 펄스 폭발: 처음 맞힌 적 말고 반지름 R 안의 다른 적에게 피해 + 금빛 고리(그림)
function blast(x0, y0, R, d, skip) { near(x0, y0, R + 20, e => { if (e !== skip && (e.x - x0) ** 2 + (e.y - y0) ** 2 < (R + e.r) ** 2) hurtEnemy(e, d, e.x - x0, e.y - y0, 70); }); if (G.kr.length >= 30) G.kr.shift(); G.kr.push({ x: x0, y: y0, r: R * .36, t: 0, c: EVO.pulse.col }); }
let GPULL = 0; // 폭풍 사슬이 쓰러뜨리는 동안만 1: 그때 떨어진 보석은 바로 끌려옴
function orbitStep(dt) {
  const L = G.w.orbit; if (!L) return;
  const E = G.evo.orbit, n = E ? 6 : 1 + (L >= 2) + (L >= 4) + (L >= 5), R = E ? 98 : L >= 3 ? 82 : 66, d = 12 * (L >= 3 ? 1.3 : 1) * (E ? 1.25 : 1) * dmgMul(), sp = E ? 3.6 : L >= 5 ? 4.2 : 3.2, hr = E ? 15 : 12; // E = 수호 고리(진화): 방패 날 6개가 넓게 돌고, 날마다 1초에 한 번 적 탄환을 지움
  G.orbA += sp * dt; G.orbs = [];
  for (let i = 0; i < n; i++) {
    const a = G.orbA + i / n * 6.283, ox = G.px + Math.cos(a) * R, oy = G.py + Math.sin(a) * R; G.orbs.push([ox, oy, a]);
    near(ox, oy, 30, e => { if ((e.x - ox) ** 2 + (e.y - oy) ** 2 < (e.r + hr) ** 2) { const k = 'o' + i, t = e.oh[k] || 0; if (G.t - t > (E ? .38 : .45)) { e.oh[k] = G.t; hurtEnemy(e, d, e.x - G.px, e.y - G.py, E ? 150 : 120); sfx('orb', .09); } } });
    if (E && !((G.orbCd[i] = (G.orbCd[i] || 0) - dt) > 0)) for (const b of G.eb) if (b.life > 0 && (b.x - ox) ** 2 + (b.y - oy) ** 2 < 18 * 18) { b.life = 0; G.orbCd[i] = 1; if (G.fx.length < 300) for (let j = 0; j < 3; j++) { const fa = Math.random() * 6.28; G.fx.push({ x: b.x, y: b.y, vx: Math.cos(fa) * 110, vy: Math.sin(fa) * 110, t: 0, life: .22, col: EVO.orbit.col, a: fa, l: 4, w: 9 }); } break; } // 막은 자리 불티(그림만)
  }
}
function bulletsStep(dt) {
  for (const b of G.bul) {
    if (b.dead) continue; b.life -= dt; if (b.life <= 0) { b.dead = true; continue; }
    if (b.k === 'pulse') {
      b.x += b.vx * dt; b.y += b.vy * dt;
      near(b.x, b.y, 30, e => { if (b.dead) return false; if (e.grace > G.t || (b.hit && b.hit.has(e))) return; if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2) { hurtEnemy(e, b.d, b.vx, b.vy, 60); if (b.e && !b.bl) { b.bl = 1; blast(b.x, b.y, 46, b.d * .5, e); } if (b.pierce > 0) { b.pierce--; (b.hit = b.hit || new Set()).add(e); } else { b.dead = true; return false; } } });
    } else if (b.k === 'disc') {
      b.t += dt; let vx, vy;
      if (b.t < b.out) { vx = Math.cos(b.a) * b.sp; vy = Math.sin(b.a) * b.sp; } else { const dx = G.px - b.x, dy = G.py - b.y, l = Math.hypot(dx, dy) || 1; if (l < 20) { b.dead = true; continue; } vx = dx / l * b.sp * 1.15; vy = dy / l * b.sp * 1.15; }
      b.x += vx * dt; b.y += vy * dt; b.rot = (b.rot || 0) + dt * (b.e ? 24 : 14); b.vx = vx; b.vy = vy;
      near(b.x, b.y, 40, e => { if (e.grace > G.t) return; if ((e.x - b.x) ** 2 + (e.y - b.y) ** 2 < (e.r + b.r) ** 2) { const t = b.hitT.get(e) || -9; if (G.t - t > (b.hg || .35)) { b.hitT.set(e, G.t); hurtEnemy(e, b.d, vx, vy, 90); } } });
    }
  }
  G.bul = G.bul.filter(b => !b.dead);
  for (const r of G.rings) {
    r.t += dt; if (r.t < 0) continue; const rr = r.R * Math.min(1, r.t / .35);
    near(r.x, r.y, rr + 20, e => { if (e.grace > G.t || r.hit.has(e)) return; const d = Math.hypot(e.x - r.x, e.y - r.y); if (d < rr + e.r) { r.hit.add(e); hurtEnemy(e, r.d, e.x - r.x, e.y - r.y, r.e ? 290 : 220); } });
  }
  G.rings = G.rings.filter(r => r.t < .5);
  for (const b of G.bolts) b.t += dt; G.bolts = G.bolts.filter(b => b.t < .18);
  for (const b of G.beams) { b.t += dt; if (b.e && !b.h2 && b.t >= .17) { b.h2 = 1; beamHit(b, b.d * .6); } } G.beams = G.beams.filter(b => b.t < (b.e ? .36 : .22));
}

/* ---------- 업데이트 ---------- */
function update(dt) {
  if (G.mode !== 'play') return; G.dnF = 0;
  G.t += dt; G.inv = Math.max(0, G.inv - dt); G.hurtT = Math.max(0, G.hurtT - dt); G.shake = Math.max(0, G.shake - dt); G.flash = Math.max(0, G.flash - dt);
  // 이동
  const [mx, my] = moveDir(), spd = 165 * (1 + .08 * stat('speed'));
  G.px += mx * spd * dt; G.py += my * spd * dt; if (mx || my) { const l = Math.hypot(mx, my); G.hx = mx / l; G.hy = my / l; }
  V.mv += ((mx || my ? Math.min(1, Math.hypot(mx, my)) : 0) - V.mv) * .16; V.ghT += dt; if (V.ghT > .04) { V.ghT = 0; if (mx || my) { V.gh.push([G.px, G.py]); if (V.gh.length > 6) V.gh.shift(); } else if (V.gh.length) V.gh.shift(); } // 그림만: 늘어남·잔상
  if (TRL || DES === 'phoenix' || DES === 'dokkaebi' || OWN && OWN.tail) { G.trailT = (G.trailT || 0) + dt; if (G.trailT > .05) { G.trailT = 0; G.trail.push([G.px, G.py]); G.trail.c = (G.trail.c || 0) + 1; if (G.trail.length > 12) G.trail.shift(); } }
  // 재생
  if (stat('regen')) { G.hp = Math.min(G.maxHp, G.hp + .5 * stat('regen') * dt); }
  spawner(dt); buildGrid();
  // 적 이동·공격
  for (const e of G.en) {
    if (e.dead) continue; e.hitT = Math.max(0, e.hitT - dt);
    const dx = G.px - e.x, dy = G.py - e.y, d = Math.hypot(dx, dy) || 1;
    if (d > Math.max(1100, lay.rR + 200)) { const p = ringPos(Math.atan2(-dy, -dx) + Math.PI + (G.rngD() - .5)); e.x = p[0]; e.y = p[1]; continue; } // 너무 멀어진 적은 앞쪽으로 다시(1400 → 1100: 큰 원만 돌며 적을 떼어 놓는 꼼수 줄이기. 넓은 화면에선 등장 고리+200 밑으로 안 내려가 화면 안에서 옮겨지지 않음)
    let vx = dx / d * e.spd, vy = dy / d * e.spd;
    if (e.type === 'dart') { if (!e.dash) { e.dash = 1; e.dx = dx / d; e.dy = dy / d; } vx = e.dx * e.spd; vy = e.dy * e.spd; if (d > 900) e.dash = 0; }
    else if (e.type === 'bat') { e.ph += dt * 5; vx += -dy / d * Math.sin(e.ph) * 60; vy += dx / d * Math.sin(e.ph) * 60; }
    else if (e.type === 'shoot') {
      if (d < 230) { vx = -vx * .6; vy = -vy * .6; } else if (d < 300) { vx = -dy / d * e.spd * .7; vy = dx / d * e.spd * .7; }
      e.cd -= dt; if (e.cd <= 0 && d < 520) { e.cd = 2.6; G.eb.push({ x: e.x, y: e.y, vx: dx / d * 150, vy: dy / d * 150, life: 4, d: 8 }); }
    } else if (e.type === 'ram') { // 뿔소: 조준(멈춤, 끝 0.3초는 방향 고정) → 돌진 → 숨 고르기
      if (e.st === 1) { vx = vy = 0; if ((e.stT -= dt) > RAM.LOCK) { e.dx = dx / d; e.dy = dy / d; } else if (e.stT <= 0) { e.st = 2; e.stT = RAM.LEN / RAM.SPD; sfx('zap', .15); } }
      else if (e.st === 2) { vx = e.dx * RAM.SPD; vy = e.dy * RAM.SPD; if ((e.stT -= dt) <= 0) { e.st = 3; e.stT = RAM.REST; } }
      else if (e.st === 3) { vx = vy = 0; if ((e.stT -= dt) <= 0) { e.st = 0; e.cd = RAM.CD; } }
      else if ((e.cd -= dt) <= 0 && d < RAM.R) { e.st = 1; e.stT = RAM.WIND; e.dx = dx / d; e.dy = dy / d; }
    } else if (e.type === 'mort') { // 포격수: 멈춰 서서, 루미가 곧 있을 자리에 붉은 원을 표시하고 느린 포탄
      if (d < MORT.IN) e.st = 1; else if (d > MORT.OUT) e.st = 0;
      if (e.st) { vx = vy = 0; if ((e.cd -= dt) <= 0) { e.cd = MORT.CD; G.shells.push({ x0: e.x, y0: e.y, x: G.px + mx * spd * MORT.LEAD, y: G.py + my * spd * MORT.LEAD, t: 0 }); } }
    } else if (e.type === 'boss') {
      if (!e.in) { if (d > BOSS_IN) { vx *= 3.4; vy *= 3.4; } else e.in = 1; } // 등장: 루미에게서 고정 거리(화면 크기와 무관)까지 빠르게 들어온 뒤 평소 속도
      e.cd -= dt; if (e.cd <= 0) {
        e.cd = Math.max(1.4, 2.8 - G.bossN * .25); e.pat = ((e.pat || 0) + 1) % 3;
        if (e.pat === 0) { const n = 16 + G.bossN * 4, a0 = G.t; for (let i = 0; i < n; i++) { const a = a0 + i / n * 6.283; G.eb.push({ x: e.x, y: e.y, vx: Math.cos(a) * 130, vy: Math.sin(a) * 130, life: 6, d: 10, bo: 1 }); } }
        else if (e.pat === 1) { for (let i = -2; i <= 2; i++) { const a = Math.atan2(dy, dx) + i * .14; G.eb.push({ x: e.x, y: e.y, vx: Math.cos(a) * 200, vy: Math.sin(a) * 200, life: 5, d: 10, bo: 1 }); } }
        else if (G.en.length < 380) { for (let i = 0; i < 6 + G.bossN * 2; i++) { const a = G.rngD() * 6.283; spawnAt('drone', e.x + Math.cos(a) * 60, e.y + Math.sin(a) * 60); } }
      }
    }
    if (e.kb > 0) { e.kb -= dt; vx = e.kx; vy = e.ky; }
    // 서로 밀어내기(같은 칸 안에서만, 가볍게)
    const a = grid.get(gkey(Math.floor(e.x / CELL), Math.floor(e.y / CELL)));
    if (a && a.length > 1 && !(e.st === 2 && e.type === 'ram')) { let c = 0; for (const o of a) { if (o === e || o.dead) continue; const ox = e.x - o.x, oy = e.y - o.y, dd = ox * ox + oy * oy, rr = (e.r + o.r) * .9; if (dd < rr * rr && dd > .01) { const l = Math.sqrt(dd), push = (rr - l) / l * 40; vx += ox * push; vy += oy * push; } if (++c > 8) break; } }
    e.x += vx * dt; e.y += vy * dt;
    if (!e.free && d < e.r + 11 && !(e.grace > G.t)) hurtPlayer(ET[e.type].dmg * dmgIn());
  }
  fireWeapons(dt); orbitStep(dt); bulletsStep(dt);
  G.en = G.en.filter(e => !e.dead);
  // 적 총알
  for (const b of G.eb) { if (b.life <= 0) continue; b.x += b.vx * dt; b.y += b.vy * dt; b.life -= dt; if ((b.x - G.px) ** 2 + (b.y - G.py) ** 2 < 15 * 15) { b.life = 0; hurtPlayer(b.d * dmgIn()); } }
  G.eb = G.eb.filter(b => b.life > 0);
  // 포격수 포탄: T 초 뒤 표시한 원 안에 루미(중심)가 있으면 피해
  if (G.shells.length) { let n = 0; for (const s of G.shells) if ((s.t += dt) >= MORT.T) { n++; if (G.kr.length >= 30) G.kr.shift(); G.kr.push({ x: s.x, y: s.y, r: MORT.RAD * .36, t: 0, c: C.cr }); burst(s.x, s.y, C.cr, 0); if ((s.x - G.px) ** 2 + (s.y - G.py) ** 2 < MORT.RAD * MORT.RAD) hurtPlayer(MORT.D * dmgIn()); }
    if (n) { G.shells = G.shells.filter(s => s.t < MORT.T); sfx('nova', .3); } }
  // 보석·아이템 줍기
  const mag = 85 * (1 + .35 * stat('magnet'));
  for (const g of G.gems) {
    const dx = G.px - g.x, dy = G.py - g.y, d = Math.hypot(dx, dy);
    if (g.pull || d < mag) { g.pull = Math.min(900, (g.pull || 200) + 1400 * dt); g.x += dx / (d || 1) * g.pull * dt; g.y += dy / (d || 1) * g.pull * dt; }
    if (d < 16) { g.got = 1; G.xp += g.v; sfx('gem', .03, g.k); if (V.pk.length < 24) V.pk.push({ x: -dx, y: -dy, k: g.k, t: 0 }); V.ring = .18; V.xpFl = .25; }
  }
  G.gems = G.gems.filter(g => !g.got);
  for (const it of G.items) {
    it.t += dt; const d = Math.hypot(G.px - it.x, G.py - it.y);
    if (d < 26) {
      it.got = 1;
      if (it.k === 'heal') { G.hp = Math.min(G.maxHp, G.hp + 30); text(0, -30, '+30 ❤', C.gr); sfx('heal'); }
      else if (it.k === 'mag') { for (const g of G.gems) g.pull = 300; text(0, -30, '자석!', C.bl); sfx('pick'); }
      else if (it.k === 'bomb') { G.flash = .35; G.bombing = 1; for (const e of G.en) if (e.type !== 'boss' && e.type !== 'elite' && Math.hypot(e.x - G.px, e.y - G.py) < 420) hurtEnemy(e, 9999); G.bombing = 0; G.en = G.en.filter(e => !e.dead); sfx('bomb'); } // 폭탄은 쌍둥이 방울도 갈라지지 않게 한 번에 정리
      else if (it.k === 'chest') { G.chest++; sfx('cap'); }
    }
  }
  G.items = G.items.filter(i => !i.got);
  // 효과
  fxStep(dt); vStep(dt);
  for (const n of G.dn) n.t += dt; for (const k of G.kr) k.t += dt; if (G.kr.length && G.kr[0].t > .15) G.kr = G.kr.filter(k => k.t < .15); G.bossFx = Math.max(0, G.bossFx - dt);
  for (const t of G.texts) t.t += dt; G.texts = G.texts.filter(t => t.t < (t.big ? 2.2 : .9));
  // 점수 = 처치 점수 + 버틴 시간(초당 10점) + 클리어 보너스
  G.score = Math.floor(G.pts + G.t * 10 + (G.t >= CLEAR_T ? 5000 : 0));
  if (G.mode !== 'play') return; // 이 프레임에 쓰러졌으면 카드 창·3분 성공이 죽음을 덮지 않게
  // 레벨업 / 보급 캡슐 / 3분 클리어
  if (G.t >= (G.lvHold || 0)) { // 카드 창을 닫은 뒤 판 시간 1.5초 동안은 다음 창을 미룸(경험치·캡슐은 쌓였다가 빠짐없이 뜸)
    if (G.xp >= G.need || G.chest > 0) { G.lvDef = !G.evH && G.lvHold > 0 && G.t - G.lvHold < .1; G.evH = 0; } // 미뤄졌다가 1.5초에 바로 뜬 창인가 → 그 뒤 간격은 3초(창이 1.5초마다 줄줄이 뜨지 않게, 그 사이 쌓인 것은 한자리에서 이어서)
    if (G.xp >= G.need) { G.xp -= G.need; G.lv++; G.need = need(G.lv); levelUp(false); return; }
    if (G.chest > 0) { G.chest--; levelUp(true); return; } }
  if (!G.endless && G.t >= CLEAR_T) { clear(); return; }
}

/* ---------- 카드 고르기 ---------- */
function offers(n, rng) {
  const pool = [], out = [], ev = [];
  const nw = Object.keys(G.w).length, np = Object.keys(G.p).length;
  // 진화 카드: 무기 최대 레벨 + 짝 강화 보유면 고를 때까지 매번 맨 앞에 나온다(운 없음). 여럿이면 차례를 같은 시드 카드 난수로 뽑음(카드 한 장에 난수 한 번, 보통 카드와 같음)
  for (const k in EVO) if (G.w[k] >= MAXLV && !G.evo[k] && G.p[EVO[k].p]) ev.push({ t: 'e', k });
  while (out.length < n && ev.length) out.push(ev.splice(Math.min(ev.length - 1, Math.floor(rng() * ev.length)), 1)[0]);
  for (const k in WEAP) { const l = G.w[k] || 0; if (l >= MAXLV) continue; if (!l && nw >= SLOTS) continue; pool.push({ t: 'w', k, l, wt: l ? 3 : 2.2 }); }
  for (const k in PASS) { const l = G.p[k] || 0; if (l >= MAXLV) continue; if (!l && np >= SLOTS) continue; pool.push({ t: 'p', k, l, wt: l ? 1.6 : 1.3 }); }
  while (out.length < n && pool.length) { let s = 0; for (const p of pool) s += p.wt; let v = rng() * s, i = 0; for (; i < pool.length - 1; i++) { v -= pool[i].wt; if (v <= 0) break; } out.push(pool.splice(i, 1)[0]); }
  if (!out.length || (out.length < n && out[out.length - 1].t === 'e')) out.push({ t: 'x', k: 'heal' }, { t: 'x', k: 'pts' }); // 올릴 것이 없으면 회복·보너스(진화 카드만 남았을 때도 고를 거리를 둠)
  out.length = Math.min(out.length, n);
  return out;
}
// 카드 아래 한 줄: 이 무기의 진화 짝(강화), 새 강화 카드에는 그 강화가 진화시키는 내 무기
function evHint(o, nl) {
  if (o.t === 'w') { const P = PASS[EVO[o.k].p], has = G.p[EVO[o.k].p];
    if (has && nl >= MAXLV) return '<span class="ev">★ 다음 카드에 진화가 나와요</span>';
    if (!has && Object.keys(G.p).length >= SLOTS) return '<span class="ev no">진화 짝: ' + P.icon + ' ' + P.name + ' (강화 칸 가득)</span>';
    return '<span class="ev">진화 짝: ' + P.icon + ' ' + P.name + (has ? ' ✓' : '') + '</span>'; }
  const wk = EVO_OF[o.k]; if (wk && G.w[wk] && !G.evo[wk] && !o.l) return '<span class="ev">진화 짝: ' + WEAP[wk].icon + ' ' + WEAP[wk].name + (G.w[wk] >= MAXLV ? ' ★ 다음 카드에 진화' : '') + '</span>';
  return '';
}
function cardHtml(o, i, x2) { // x2 = 보급 캡슐: 한 번에 2단계(최대 레벨까지만)
  if (o.t === 'x') return o.k === 'heal' ? `<button type="button" class="sv-card" data-i="${i}" style="--c:${C.gr}"><span class="ic">🍀</span><b>회복<span class="k">[${i + 1}]</span></b><small>체력 40 회복</small></button>` : `<button type="button" class="sv-card" data-i="${i}" style="--c:${C.ye}"><span class="ic">💰</span><b>보너스 점수<span class="k">[${i + 1}]</span></b><small>점수 +1,000</small></button>`;
  if (o.t === 'e') { const E = EVO[o.k], W = WEAP[o.k]; return `<button type="button" class="sv-card evo" data-i="${i}" style="--c:#ffd23f"><span class="ic">${E.icon}</span><b>${E.name} <em>진화</em><span class="k">[${i + 1}]</span></b><small><span class="fr">${W.icon} ${W.name} → ${E.icon} ${E.name}</span>${E.d}</small></button>`; } // 진화 카드: 금색 테, 무엇이 무엇으로 바뀌는지 + 앞→뒤 한 줄
  const D = o.t === 'w' ? WEAP[o.k] : PASS[o.k], gain = Math.min(x2 ? 2 : 1, MAXLV - o.l), nl = o.l + gain, col = o.t === 'w' ? D.col : '#a99fd6';
  const desc = o.t === 'w' ? D.d.slice(o.l, nl).join(' + ') : D.d + (gain > 1 ? ' ×2' : '');
  return `<button type="button" class="sv-card" data-i="${i}" style="--c:${col}"><span class="ic">${D.icon}</span><b>${D.name} <i>${o.l || x2 ? 'Lv.' + nl : 'NEW'}</i>${gain > 1 ? '<em>×2</em>' : ''}<span class="k">[${i + 1}]</span></b><small>${desc}${nl === MAXLV ? ' · 최대' : ''}${evHint(o, nl)}</small></button>`;
}
function ownedHtml() {
  const a = Object.keys(G.w).map(k => G.evo[k] ? `<span class="e">${EVO[k].icon}★</span>` : `<span>${WEAP[k].icon}${G.w[k]}</span>`).concat(Object.keys(G.p).map(k => `<span>${PASS[k].icon}${G.p[k]}</span>`));
  return `<div class="sv-own">${a.join('')}</div>`;
}
// 보급 캡슐 제목 그림: 바닥에 떨어지는 육각 캡슐과 같은 모양(글자 이모지 대신 선 그림)
const CAPI = '<svg viewBox="-12 -12 24 24" width="1em" height="1em" style="vertical-align:-.14em" aria-hidden="true"><path d="M9.5 5.5 0 11-9.5 5.5v-11L0-11l9.5 5.5z" fill="#2a1c00" stroke="#ffd23f" stroke-width="2"/><path d="M-9.5-1h19" stroke="#fff3b0" stroke-width="1"/><path d="M0-5 3.4-1 0 3-3.4-1z" fill="#fff" stroke="#ff3d9a" stroke-width="1"/></svg>';
function levelUp(chest, again) {
  G.mode = 'lvl'; sfx(again ? 'swap' : chest ? 'chest' : 'lvl');
  const rng = opts.rng('c' + G.lv + (chest ? 'x' + G.ev.chestN : '') + 'r' + (1 - G.reroll)); if (chest) G.ev.chestN = (G.ev.chestN || 0) + 1;
  const list = offers(3, rng);
  if (!chest && !again) { if (G.lq) G.lq.i++; else { let n = 1, xp = G.xp, lv = G.lv; while (n < 9 && xp >= need(lv)) { xp -= need(lv); lv++; n++; } G.lq = n > 1 ? { i: 1, n } : null; } }
  if (G.bot) { pick(list[0], chest ? 2 : 1); return; }
  panel.innerHTML = `<div${chest ? ' class="gold"' : ''}><h3>${chest ? CAPI + ' 보급 캡슐!' : 'LEVEL UP! Lv.' + G.lv + (G.lq ? ' <small style="font-size:.6em;opacity:.85">(' + G.lq.i + '/' + Math.max(G.lq.n, G.lq.i) + ')</small>' : '')}</h3><p>${chest && list.some(o => o.t !== 'x' && MAXLV - o.l >= 2) ? '고른 카드가 <b style="color:#ffd23f">한 번에 2단계</b> 올라요' : '카드 1장을 골라요'}</p><div class="sv-cards">${list.map((o, i) => cardHtml(o, i, chest)).join('')}</div>`
    + (G.reroll > 0 && list[0].t !== 'x' ? '<button type="button" class="rr" data-k="rr">↻ 카드 바꾸기 (한 판 1번)<span class="k"> [R]</span></button>' : '') + ownedHtml() + '</div>';
  const now = performance.now(); panel.classList.remove('fl'); if (now - (G.lvFl || -9e9) > 1500) { void panel.offsetWidth; panel.classList.add('fl'); } G.lvFl = now;
  // 보급 캡슐 여는 순간: 패널 전 0.25초 금빛 고리+불티(그림만. 판은 이미 멈춘 상태라 시뮬레이션 시간·점수 그대로). 타이머로 띄워 화면 갱신이 멈춰 있어도 패널은 뜬다
  if (chest && !again) { const g0 = G; V.cap = { t: 0 }; G.still = 0; panel.hidden = true; for (let i = 0; i < 3; i++) burst(G.px, G.py, C.ye, 0); setTimeout(() => { if (G === g0 && G.mode === 'lvl' && V.cap) { V.cap = null; panel.hidden = false; panel.scrollTop = 0; pnT = performance.now(); } }, 250); }
  else { panel.hidden = false; panel.scrollTop = 0; } pnT = performance.now();
  panel.onclick = e => {
    if (panel.hidden || performance.now() - pnT < PLOCK) return;
    const c = e.target.closest('.sv-card'), r = e.target.closest('[data-k=rr]');
    if (r && G.reroll > 0) { G.reroll--; G.mode = 'play'; panel.hidden = true; G.lv--; levelUpRe(chest); return; }
    if (!c) return; pick(list[+c.dataset.i], chest ? 2 : 1);
  };
}
function levelUpRe(chest) { G.lv++; if (chest) G.ev.chestN--; levelUp(chest, true); }
function pick(o, n) { // n = 올릴 단계 수(보급 캡슐 2, 그 밖에는 1). 최대 레벨을 넘지 않는다
  n = n || 1; sfx('card', .05, n);
  if (o.t === 'e') { G.evo[o.k] = 1; G.cd[o.k] = Math.min(G.cd[o.k] || 0, .3); evoFx(o.k); } // 진화: 이 판 끝까지 그 무기는 진화형(레벨은 5 그대로, 한 무기에 한 번)
  else if (o.t === 'w') G.w[o.k] = Math.min(MAXLV, (G.w[o.k] || 0) + n), G.cd[o.k] = G.cd[o.k] || .2;
  else if (o.t === 'p') { for (let i = 0; i < n && (G.p[o.k] || 0) < MAXLV; i++) { G.p[o.k] = (G.p[o.k] || 0) + 1; if (o.k === 'heart') { G.maxHp += 20; G.hp = Math.min(G.maxHp, G.hp + 20); } } }
  else if (o.k === 'heal') G.hp = Math.min(G.maxHp, G.hp + 40); else G.pts += 1000;
  panel.hidden = true; panel.onclick = null; G.mode = 'play'; G.inv = Math.max(G.inv, .6); G.lvHold = G.t + (G.lvDef ? LV_GAP * 2 : LV_GAP); last = performance.now();
  if (G.xp >= G.need && o.t === 'e') { G.lvHold = G.t + .9; G.evH = 1; return; } // 진화 카드 뒤 밀린 레벨업: 판 시간 0.9초 뒤에 다음 창(진화 연출이 가려지지 않게. 판 시간 기준이라 같은 시드·입력이면 같은 판)
  if (G.xp >= G.need) { G.xp -= G.need; G.lv++; G.need = need(G.lv); levelUp(false); return; } G.lq = null; // 이미 밀린 레벨업은 판을 다시 굴리지 않고 같은 자리에서 바로 다음 카드(제목에 몇 번째인지). 밀린 것이 없을 때만 1.5초 간격
  if (n > 1 && o.t !== 'x' && o.t !== 'e' && V) { V.cx = { k: o.k, w: o.t === 'w', t: 0, a: Math.random() * 6.28 }; const D = o.t === 'w' ? WEAP[o.k] : PASS[o.k]; text(0, -46, D.name + ' Lv.' + (o.t === 'w' ? G.w[o.k] : G.p[o.k]), C.ye); } // 캡슐로 고른 직후 0.5초 금빛 발동 연출(그림만: 피해·판정 없음)
}

// 진화하는 순간(그림·소리만): 금빛 고리가 모였다 터지는 0.9초 연출 + 큰 글자. 판정·점수와 무관
function evoFx(k) { const E = EVO[k]; if (V) V.ev = { k, t: 0, a: Math.random() * 6.28 }; text(0, -80, '진화! ' + E.name, C.ye, 1); sfx('cap'); sfx('nova'); if (V && !V.rm) { G.flash = Math.max(G.flash, .24); for (let i = 0; i < 4; i++) burst(G.px, G.py, i % 2 ? E.col : C.ye, 1); } }

/* ---------- 클리어·게임오버 ---------- */
function keepScore() { const s = G.score; if (G.debug || G.bot || !(s > 0) || s <= (G.sub || 0)) return; G.sub = s; opts.submit(s); try { if (s > (+localStorage.getItem('sv_best_' + opts.day) || 0)) localStorage.setItem('sv_best_' + opts.day, s); } catch (e) {} }
function clear() {
  twoTapClear(); G.mode = 'clear'; G.clearT = G.t; sfx('clear');
  if (!G.debug && opts.bonus && opts.bonus.ach) opts.bonus.ach('sv3');
  G.score = Math.floor(G.pts + G.t * 10 + 5000);
  keepScore(); // 3분 성공 기록은 바로 올려 둠(무한 모드 중에 나가도 남게)
  if (G.bot) { G.endless = true; G.mode = 'play'; return; }
  // 연출(그림만): 남은 적이 가까운 순서로 터져 보이고 가장자리가 금빛으로 번진 뒤 점수가 0.6초 올라가고 패널이 뜬다.
  // 실제 적·탄(G.en·G.eb)은 손대지 않는다 → 점수·처치 수 그대로, 무한 모드로 가면 그 자리에 다시 모여든다.
  const near2 = G.en.slice().sort((p, q) => ((p.x - G.px) ** 2 + (p.y - G.py) ** 2) - ((q.x - G.px) ** 2 + (q.y - G.py) ** 2));
  near2.forEach((e, i) => { e.cv = .12 + i / Math.max(1, near2.length) * .8; });
  V.cel = { t: 0, shown: false, boss: G.boss && !G.boss.dead ? G.boss : null }; if (V.cel.boss) V.cel.boss.cv = .7; // 살아 있는 보스: 0.7초 과열로 떨다 꺼져 보임(그림만, 실제 보스는 그대로)
  if (!V.rm) for (let i = 0; i < 24; i++) { const a = i / 24 * 6.283 + Math.random() * .2, sp = 300 + Math.random() * 380; G.fx.push({ x: G.px, y: G.py, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, t: 0, life: .7 + Math.random() * .35, col: C.ye, a: Math.random() * 3.14, l: 8 + Math.random() * 5, w: Math.random() < .5 ? 11 : -11 }); } // 금색 조각 24개
  G.flash = V.rm ? .1 : .3; G.still = 0; stick = null; for (const n of G.dn) n.t = 9; // 멈춘 피해 숫자가 점수 글자 뒤에 남지 않게(그림 목록)
}
function celStep(dt) {
  const c = V.cel; c.t += dt; vStep(dt); fxStep(dt); G.flash = Math.max(0, G.flash - dt); G.shake = Math.max(0, G.shake - dt);
  let n = 0; for (const e of G.en) if (!e.cpop && e.cv <= c.t) { e.cpop = 1; popFx(e); if (n++ < 10) burst(e.x, e.y, ET[e.type].col, 0, .08); }
  if (n) sfx('kill', .05);
  if (c.t >= .95 && c.t < 1.55) sfx('tick', .05, (c.t - .95) / .6); else if (c.t >= 1.55 && !c.dg) { c.dg = 1; sfx('ding'); } // 점수가 올라가는 0.6초 동안 똑딱(점점 높게) → 다 올라가면 딩(소리만)
  if (c.boss && !c.boss.cpop && !V.rm && G.fx.length < 480) { const b = c.boss, a = Math.random() * 6.28, sp = 120 + Math.random() * 200; G.fx.push({ x: b.x + Math.cos(a) * 40, y: b.y + Math.sin(a) * 40, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp - 60, t: 0, life: .3 + Math.random() * .2, col: C.or, a, l: 5, w: 9 }); } // 과열 불티
  if (!c.shown && c.t >= 1.75) { c.shown = true; clearPanel(); }
}
function clearPanel() {
  panel.innerHTML = '<div><h3>🎉 3분 생존 성공!</h3><div class="sc">' + G.score.toLocaleString() + '</div><p><span style="white-space:nowrap">생존 보너스 +5,000점 포함</span> · <span style="white-space:nowrap">Lv.' + G.lv + '</span> · <span style="white-space:nowrap">처치 ' + G.kills.toLocaleString() + '</span></p>'
    + '<p>계속 버티면 <b>무한 모드</b>: 적이 점점 세지고, 처치 점수가 1.5배예요. 1분마다 오버로드가 다시 나와요.</p>'
    + '<button type="button" class="p4" data-k="go">▶ 계속 버티기 (무한 모드)</button><button type="button" class="p1" data-k="end">여기서 끝내고 기록 올리기</button></div>';
  panel.classList.remove('fl'); panel.hidden = false; panel.scrollTop = 0; pnT = performance.now();
  panel.onclick = e => { if (performance.now() - pnT < PLOCK) return; const k = e.target.dataset.k; if (k === 'go') { G.endless = true; G.mode = 'play'; G.inv = 1.5; panel.hidden = true; panel.onclick = null; last = performance.now(); for (const en of G.en) en.cpop = 0; V.cel = null; V.rej = .8; text(0, -80, '무한 모드! 적이 다시 모여든다', C.pk, 1); sfx('warn'); } else if (k === 'end') finish(true); };
}
function die() { twoTapClear(); G.mode = 'dying'; G.dead = 1.1; for (const n of G.dn) n.t = 9; sfx('die'); G.shake = .6; G.flash = .22; for (let i = 0; i < 30; i++) burst(G.px, G.py, SKC[1], 1);
  V.die = []; for (let i = 0; i < 16; i++) V.die.push([i / 16 * 6.283 + Math.random() * .3, .55 + Math.random() * .6, Math.random() * 6.28, Math.random() < .5 ? 1 : -1]); } // 죽는 순간(그림): 하얗게 부풀다 16개 선 조각으로 깨짐
function finish(cleared) {
  twoTapClear(); G.mode = 'over'; const s = G.score, mm = Math.floor(G.t / 60), ss = Math.floor(G.t % 60);
  const res = { score: s, time: G.t, lv: G.lv, kills: G.kills, clear: G.t >= CLEAR_T }; G.result = res;
  const pb = G.best, ms = v => { v = Math.ceil(v); return Math.floor(v / 60) + ':' + String(v % 60).padStart(2, '0'); };
  const goal = res.clear ? (s >= pb ? '🏆 오늘 최고 기록!' : '오늘 내 최고와 ' + (pb - s).toLocaleString() + '점 차이') : '다음 목표: 3분 성공까지 ' + ms(CLEAR_T - G.t) + (G.t < 150 ? ' · 보스까지 ' + ms(150 - G.t) : ''); // 다음 목표 한 줄
  if (!G.debug && s > 0 && s > (G.sub || 0)) { G.sub = s; opts.submit(s); }
  try { G.best = Math.max(G.best, +localStorage.getItem('sv_best_' + opts.day) || 0); } catch (e) {} if (s > G.best) { G.best = s; try { localStorage.setItem('sv_best_' + opts.day, s); } catch (e) {} }
  if (G.bot) return;
  panel.innerHTML = '<div><h3>' + (res.clear ? (cleared ? '🎉 생존 성공!' : '🏁 무한 모드 종료') : 'GAME OVER') + '</h3><div class="sc">' + s.toLocaleString() + '</div><p>버틴 시간 ' + mm + ':' + String(ss).padStart(2, '0') + ' · Lv.' + G.lv + ' · 처치 ' + G.kills.toLocaleString() + '</p><p>오늘 내 최고 ' + G.best.toLocaleString() + '점 <span class="ng">' + goal + '</span></p>'
    + ownedHtml() + contBtn()
    + '<button type="button" class="p1" data-k="r">▶ 다시 도전</button><button type="button" class="p2" data-k="s">결과 공유</button><button type="button" class="p3" data-k="shop">🛍️ 미니 상점 (스킨·배경)</button><button type="button" class="p3" data-k="x">나가기</button></div>';
  panel.classList.remove('fl'); panel.hidden = false; panel.scrollTop = 0; requestAnimationFrame(() => { panel.scrollTop = 0; }); pnT = performance.now();
  let pnT2 = pnT; panel.onclick = e => { const k = e.target.dataset.k, now = performance.now(), el = now - pnT, el2 = now - pnT2; if (PLOCK && el2 < 800 && !((k === 'shop' || k === 'x') && el2 >= 600)) { pnT2 = Math.min(now, pnT + 900); if (k !== 'r' && k !== 's') return; } if (el < PLOCK) return; /* 연타 보호: 다시 도전은 패널이 뜬 뒤 0.3초 한 번만. 코인 이어하기(0.8초)·미니 상점·나가기(0.6초)는 잠금 중 클릭이 올 때마다 잠금을 다시 잡되 패널이 뜬 뒤 0.9초까지만(끝없는 잠금 방지: 늦어도 1.5~1.7초엔 눌림) */ if (k === 'c') { if (cont()) return; } if (k === 'r') { panel.hidden = true; audioInit(); applySkin(); newGame(); } else if (k === 's') opts.share(s, res); else if (k === 'shop') close('shop'); else if (k === 'x') close(); };
}
/* 출석 코인 이어하기: 한 판에 한 번, 코인 1개 → 체력 절반으로 그 자리에서 계속(점수·레벨 유지). 코인 없어도 게임은 끝까지 무료 */
function contBtn() {
  const B = opts.bonus; if (!B || G.cont || G.result.clear) return '';
  const n = B.coins();
  return n > 0 ? '<button type="button" class="p4" data-k="c">🪙 코인 1개로 이어하기 (보유 ' + n + ')</button>'
    : '<p class="p5">🪙 코인이 있으면 여기서 이어할 수 있어요. 코인은 매일 <b>출석체크</b>로 1개씩 무료!</p>';
}
function cont() {
  if (!G || G.mode !== 'over' || G.cont || !opts.bonus || !opts.bonus.spend(1)) return false;
  G.cont = 1; G.mode = 'play'; G.hp = Math.round(G.maxHp / 2); G.inv = 3; G.eb = []; G.shells = []; G.result = null;
  for (const e of G.en) if (e.type !== 'boss' && Math.hypot(e.x - G.px, e.y - G.py) < 300) { e.dead = true; burst(e.x, e.y, ET[e.type].col, 0); }
  G.en = G.en.filter(e => !e.dead); G.flash = .3;
  text(0, -60, 'CONTINUE!', C.ye, 1); sfx('heal');
  panel.hidden = true; panel.onclick = null; last = performance.now(); return true;
}
// 멈춤: 손으로 멈추는 건 한 판에 1번(다른 게임과 같은 규칙). 자동 멈춤은 횟수에 안 셈. 다시 시작은 3초 카운트다운.
function pause(p, auto) {
  if (!G || G.mode !== 'play') return;
  if (p) {
    if (paused || (G.cnt > 0 && !auto)) return; // 자동 멈춤(탭 숨김·전화)은 3초 카운트다운 중에도 걸림
    if (!auto) { if (G.pauseLeft <= 0) { text(0, -70, '멈춤은 한 판에 1번!', C.rd, 1); return; } G.pauseLeft--; }
    paused = true; G.autoP = !!auto; aRun(0);
  } else { if (!paused) return; paused = false; G.cnt = 3; aRun(1); }
  stick = null; for (const k in keys) keys[k] = 0; last = performance.now(); // 멈춤·복귀 때 눌린 키 기록을 지움(탭을 숨긴 사이 keyup 을 못 받아 혼자 가던 것)
}

/* ---------- 봇(밸런스 시험용, #svdebug 에서만) ---------- */
function botDir() {
  let fx = 0, fy = 0;
  for (const e of G.en) { const dx = G.px - e.x, dy = G.py - e.y, d2 = dx * dx + dy * dy; if (d2 < 220 * 220) { const w = (e.type === 'boss' ? 6 : e.type === 'elite' ? 3 : 1) / Math.max(200, d2); fx += dx * w; fy += dy * w; } }
  for (const b of G.eb) { const dx = G.px - b.x, dy = G.py - b.y, d2 = dx * dx + dy * dy; if (d2 < 120 * 120) { fx += dx * 3 / Math.max(100, d2); fy += dy * 3 / Math.max(100, d2); } }
  for (const s of G.shells) { const dx = G.px - s.x, dy = G.py - s.y, d2 = dx * dx + dy * dy; if (d2 < 90 * 90) { const d = Math.sqrt(d2) || 1; fx += dx / d * .02; fy += dy / d * .02; } } // 포격 원 밖으로
  for (const e of G.en) if (e.type === 'ram' && (e.st === 1 || e.st === 2)) { const rx = G.px - e.x, ry = G.py - e.y, al = rx * e.dx + ry * e.dy, pp = rx * e.dy - ry * e.dx; if (al > -20 && al < RAM.LEN && Math.abs(pp) < 60) { const sg = pp >= 0 ? 1 : -1; fx += e.dy * sg * .03; fy += -e.dx * sg * .03; } } // 뿔소 길에서 옆으로
  { const l = Math.hypot(fx, fy); if (l > 1e-4) { const tx = -fy / l, ty = fx / l; fx += tx * l * .8; fy += ty * l * .8; } }
  const l0 = Math.hypot(fx, fy); let g = null, gd = 1e9; for (const q of G.gems.concat(G.items)) { const d = (q.x - G.px) ** 2 + (q.y - G.py) ** 2; if (d < gd) { gd = d; g = q; } }
  if (g && gd < 320 * 320) { const d = Math.sqrt(gd) || 1, w = l0 < .004 ? .03 : .01; fx += (g.x - G.px) / d * w; fy += (g.y - G.py) / d * w; }
  const l = Math.hypot(fx, fy); return l > 1e-4 ? [fx / l, fy / l] : [Math.cos(G.t * .5), Math.sin(G.t * .5)];
}

/* ---------- 그리기 ---------- */
function applySkin() {
  try { const B = opts.bonus; if (B) { SKC = B.skin().c; DES = B.design('survivor'); THK = B.theme('survivor'); TRL = B.trail(); CHIP = B.sound() === 'chip'; } } catch (e) {}
  skinPart('d', DES); skinPart('h', THK); OWN = HOWN[DES] || null; if (DES === 'phoenix') SKC = ['#fff4c2', '#ff8a3d', '#c2410c']; if (OWN && OWN.c) SKC = OWN.c;
  TH = THEME[THK] || THEME.base; ov.style.background = TH.bg; parts = [];
}
/* 꾸미기 하나에 파일 하나(static/js/skin/survivor-*.js, 고른 사람만 받음: build.py 의 Bonus.part): 파일이 window.NRS 에 적어 둔 함수에 그리기 도구(SVA)를 건네고, 돌려받은 주인공은 HERO·HOWN, 바닥은 THEME·FLOOR 에 끼운다. 겉모습만이고 맞는 범위·속도는 건드릴 수 없다. 쓰는 법은 docs/SHOP_CALENDAR.md */
const HOWN = {};
function skinPart(k, id) {
  if (id === 'base' || (k === 'd' ? HERO : THEME)[id]) return; const n = 'survivor-' + k + '-' + id, F = window.NRS && window.NRS[n]; if (!F) { if (DEBUG && window.Bonus && Bonus.part) Bonus.part(n); return; }
  const q = F(SVA); if (k === 'd') { HERO[id] = q.draw; HOWN[id] = q; } else { THEME[id] = { bg: q.bg, g1: q.g1, g2: q.g2, p: q.air ? id : null, fl: id, air: q.air, row: q.row }; FLOOR[id] = [q.floor, q.set]; }
}
const FLOOR_SH = false, CAM_K = .25; let ZM = 1, VZ_B = .78; /* 보스전 그림 배율: 폭 1400px 미만 화면만 0.78 */ // 적 아래 접지 그림자(흐린 타원 한 장): 어두운 바닥에서 눈에 안 띄고 보스전에서 +3ms 라 꺼 둠(4라운드 재측정) // 그림 확대(정예·보스 처치 순간만 잠깐)
function VZ() { return V ? V.vz : 1; } // 지금 그림 배율(보스전 0.78). 그림에서만 씀
function vin(x0, y0) { const hw = lay.vw / 2 / VZ() * .7, hh = lay.vh / 2 / VZ() * .7; return [clamp(x0, G.cx - hw, G.cx + hw), clamp(y0, G.cy - hh, G.cy + hh)]; } // 보스 처치 연출 자리: 화면 가장자리에서 15% 안쪽으로 묶음(그림만)
function W2S(wx, wy) { const S = lay.s * lay.dpr * ZM; return [(wx - G.cx) * S + cv.width / 2, (wy - G.cy) * S + cv.height / 2]; }
// 바닥: 이 환경(소프트웨어 렌더)에선 화면 전체를 그림으로 덮으면 한 겹에 ~15ms 라, 단색 + 선 + 작은 미리 그린 조각만 쓴다.
// 세계를 512칸으로 나눠 칸마다 같은 무늬(좌표 해시, 게임 난수 안 씀): 판 64 격자·밝은 판·회로선·나사 + 네온 얼룩 1~2개.
// 먼 층(별, 0.35배)은 시차로 깊이.
let BGT = null; const BGC = new Map();
function hexA(col, a) { return col + Math.round(clamp(a, 0, 1) * 255).toString(16).padStart(2, '0'); }
function hrand(i, j) { let h = (i * 374761393 + j * 668265263) | 0; return () => { h = (h ^ (h >>> 13)) * 1274126177 | 0; h ^= h >>> 16; return (h >>> 0) / 4294967296; }; }
function blobSprite(col, r) {
  const sz = r * 2 * RES, cv = mkc(sz, sz), c = cv.getContext('2d'), g = c.createRadialGradient(sz / 2, sz / 2, 0, sz / 2, sz / 2, sz / 2);
  g.addColorStop(0, hexA(col, .24)); g.addColorStop(.45, hexA(col, .1)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(0, 0, sz, sz); return { cv, h: r };
}
function bgCell(i, j) {
  const k = i + ',' + j; let c = BGC.get(k); if (c) return c;
  const r = hrand(i * 7 + 3, j * 13 + 5), lit = [], tr = [], nut = [], bl = [];
  for (let n = 0; n < 9; n++) { const px = Math.floor(r() * 8) * 64, py = Math.floor(r() * 8) * 64; (n < 5 ? lit : n < 7 ? tr : nut).push([px, py, r()]); }
  for (let n = 0, m = 1 + (r() < .35); n < m; n++) bl.push([40 + r() * 432, 40 + r() * 432, Math.floor(r() * 3), .85 + r() * .35]);
  const py = []; for (let n = 0, m = (r() < .7) + (r() < .3); n < m; n++) py.push([30 + r() * 452, 30 + r() * 452, .8 + r() * .5]); // 표지 기둥(그림만). 앞의 r() 순서는 그대로
  const dc = []; for (let n = 0; n < 9 && dc.length < 3; n++) { const X = 40 + r() * 432, Y = 40 + r() * 432, k = r(); if (dc.every(q => Math.hypot(q[0] - X, q[1] - Y) > 190)) dc.push([X, Y, k]); } // 그려 넣은 바닥의 풍경 자리
  c = { lit, tr, nut, bl, py, dc }; if (BGC.size > 200) BGC.clear(); BGC.set(k, c); return c;
}
// 먼 층(0.6배): 큰 네온 윤곽 도형. 좌표 해시로 칸마다 하나
const FARC = new Map();
function farCell(i, j) { const k = i + ',' + j; let c = FARC.get(k); if (c !== undefined) return c; const r = hrand(i * 11 + 7, j * 17 + 1); c = r() < .55 ? [r() * 300, r() * 300, 70 + r() * 90, r() < .45 ? 1 : 0, [3, 4, 6][Math.floor(r() * 3)], r() * 6.28] : null; if (FARC.size > 300) FARC.clear(); FARC.set(k, c); return c; }
function poolSprite(col, n) { const cv2 = mkc(n, n), c = cv2.getContext('2d'), g = c.createRadialGradient(n / 2, n / 2, 0, n / 2, n / 2, n / 2); g.addColorStop(0, hexA(col, .55)); g.addColorStop(.35, hexA(col, .3)); g.addColorStop(.7, hexA(col, .1)); g.addColorStop(1, hexA(col, 0)); c.fillStyle = g; c.fillRect(0, 0, n, n); return cv2; }
// 바닥 타일 한 장(세계 512칸, 이음매 없이 반복)을 화면 배율 그대로 미리 구움: 판 이음매 홈·판마다 밝기 차·점 노이즈·긁힌 결·드문 네온 회로선과 표지 무늬(육각·꺾쇠·점선) + 젖은 바닥에 비친 세로 빛 번짐.
// 난수는 좌표 해시(hrand)만 → 매번 같은 그림, 판 시드·Math.random 과 무관. 불투명 캔버스라 그대로 찍기만 한다.
function floorTile(TP, vr) { // vr = 1: 좌우로 뒤집은 둘째 장(바둑판으로 번갈아 깔아 같은 무늬가 바로 옆에 반복되지 않게)
  const cv2 = mkc(TP, TP), c = cv2.getContext('2d', { alpha: false }), k = TP / 512, r = hrand(91 + vr * 40, 17), px = 1 / k;
  c.scale(k, k); if (vr) { c.translate(512, 0); c.scale(-1, 1); } c.fillStyle = TH.bg; c.fillRect(0, 0, 512, 512);
  for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { const v = r(); c.globalAlpha = .012 + r() * .034; c.fillStyle = v < .55 ? '#9fb4ff' : '#000'; c.fillRect(i * 64, j * 64, 64, 64); } // 판마다 밝기 2~4% 차이
  for (let n = 0; n < 2600; n++) { c.globalAlpha = .035 + r() * .06; c.fillStyle = r() < .5 ? '#fff' : '#000'; const z = (1 + r() * .8) * px; c.fillRect(r() * 512, r() * 512, z, z); } // 점 노이즈
  c.lineCap = 'round'; c.strokeStyle = '#fff';
  for (let n = 0; n < 70; n++) { const X = 12 + r() * 488, Y = 12 + r() * 488, a = (r() - .5) * .9 + (r() < .25 ? 1.57 : 0), l = 5 + r() * 18; c.globalAlpha = .03 + r() * .045; c.lineWidth = (.6 + r() * .5) * px; c.beginPath(); c.moveTo(X, Y); c.lineTo(X + Math.cos(a) * l, Y + Math.sin(a) * l); c.stroke(); } // 긁힌 결
  // 젖은 바닥에 비친 빛: 네온 무늬 아래로 길게 번짐(세로)
  const smear = (X, Y, w, col, h) => { c.save(); c.translate(X + w / 2, Y); c.scale(w / 60, h / 40); const g = c.createRadialGradient(0, 0, 0, 0, 0, 40); g.addColorStop(0, hexA(col, .16)); g.addColorStop(.5, hexA(col, .06)); g.addColorStop(1, hexA(col, 0)); c.globalAlpha = 1; c.fillStyle = g; c.beginPath(); c.arc(0, 0, 40, 0, Math.PI); c.fill(); c.restore(); }; // 무늬 바로 아래로 부드럽게 번지는 반달 빛
  smear(96, 200, 96, TH.g1, 84); smear(330, 76, 60, TH.g2, 70); smear(262, 330, 120, TH.g1, 64); smear(404, 268, 40, TH.g2, 90); smear(40, 396, 50, TH.g2, 60);
  { const r2 = hrand(7 + vr * 3, 55); for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++) { if (r2() > .2) continue; const X = i * 64 + 3, Y = j * 64 + 3, z = 58, g = c.createLinearGradient(0, Y, 0, Y + z); g.addColorStop(0, 'rgba(190,210,255,.085)'); g.addColorStop(1, 'rgba(0,0,0,.16)'); c.globalAlpha = 1; c.fillStyle = g; c.fillRect(X, Y, z, z); c.globalAlpha = .35; c.fillStyle = '#dbe6ff'; c.fillRect(X, Y, z, 2); c.fillRect(X, Y, 2, z); c.globalAlpha = .55; c.fillStyle = '#000'; c.fillRect(X, Y + z - 3, z, 3); c.fillRect(X + z - 3, Y, 3, z); } } // 돋을새김 판(다섯에 하나): 위·왼 밝은 선, 아래·오른 어두운 선, 안쪽 위→아래 그러데이션
  // 판 이음매: 어두운 홈 + 바로 옆 밝은 선
  for (let g = 0; g <= 512; g += 64) { c.globalAlpha = .45; c.strokeStyle = '#000'; c.lineWidth = 2.2; c.beginPath(); c.moveTo(g, 0); c.lineTo(g, 512); c.moveTo(0, g); c.lineTo(512, g); c.stroke();
    c.globalAlpha = g % 512 ? .17 : .3; c.strokeStyle = g % 512 ? TH.g1 : TH.g2; c.lineWidth = .9; c.beginPath(); c.moveTo(g + 1.5, 0); c.lineTo(g + 1.5, 512); c.moveTo(0, g + 1.5); c.lineTo(512, g + 1.5); c.stroke(); }
  // 켜진 네온 회로선(이음매를 따라) — 넓고 흐린 빛 + 가는 심
  const neon = (pts, col, a) => { for (const [w, al] of [[7, .1], [2.2, .42], [.7, .32]]) { c.globalAlpha = al * a; c.strokeStyle = w < 1 ? '#fff' : col; c.lineWidth = w; c.lineJoin = 'round'; c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.stroke(); } };
  neon([[96, 200], [160, 200], [192, 232], [192, 296]], TH.g1, 1); neon([[330, 76], [390, 76]], TH.g2, 1); neon([[262, 330], [320, 330], [352, 362], [382, 362]], TH.g1, .8); neon([[40, 396], [90, 396]], TH.g2, .8);
  // 표지 무늬(우리 모양, 적·보석·예고 꺾쇠와 닮지 않게): 착지 칸 모서리 괄호·눈금 줄·점선·점 격자
  const brk = (X, Y, z, col, a) => { for (const [sx, sy] of [[-1, -1], [1, -1], [1, 1], [-1, 1]]) neon([[X + sx * z, Y + sy * (z - 9)], [X + sx * z, Y + sy * z], [X + sx * (z - 9), Y + sy * z]], col, a); };
  brk(416, 224, 24, TH.g2, .5); brk(96, 96, 22, TH.g1, .4);
  for (let i = 0; i < 6; i++) neon([[214 + i * 9, 146], [214 + i * 9, i % 3 ? 154 : 160]], TH.g1, .45);
  c.setLineDash([7, 7]); neon([[288, 456], [432, 456]], TH.g1, .5); c.setLineDash([]);
  c.globalAlpha = .35; c.fillStyle = TH.g2; for (let i = 0; i < 3; i++) for (let j = 0; j < 3; j++) c.fillRect(148 + i * 9, 428 + j * 9, 2.4, 2.4);
  return cv2;
}
/* ── 새해 세트(2026-12-27): 스킨 '꼬마 도깨비' + 바닥 '궁궐 앞마당'. 겉모습만(맞는 범위·속도 동일). 그림은 한 번만 구워 두고 찍는다 ── */
// 도깨비불: 흔들리는 물방울 불꽃 8장(머리 위·꼬리에 같이 씀)
function wispSet(q3, gl) { // q3 = [바깥, 가운데, 심지] 색, gl = 번지는 빛
  const Q = q3 || ['rgba(38,120,255,.85)', '#3fd8ff', '#f2ffff'], L = gl || '#46dcff';
  return Array.from({ length: 8 }, (_, f) => lineSprite(16, c => {
    const a = f / 8 * 6.2832, w = Math.sin(a) * 2.6, h = 13 + Math.cos(a * 2) * 1.6, g = c.createRadialGradient(0, 5, 0, 0, 3, 17); g.addColorStop(0, hexA(L, .5)); g.addColorStop(1, hexA(L, 0)); c.fillStyle = g; c.fillRect(-18, -16, 36, 36);
    for (const [k, col] of [[1, Q[0]], [.72, Q[1]], [.42, Q[2]]]) { c.fillStyle = col; c.beginPath(); c.moveTo(w * k, 5 - (h + 5) * k); c.bezierCurveTo(w * .3 + 3 * k, 1 - 6 * k, 8.6 * k, 5 - 3 * k, 6.6 * k, 6 + 3.4 * k); c.quadraticCurveTo(3 * k, 6 + 7.4 * k, -1 * k, 6 + 6.6 * k); c.quadraticCurveTo(-8.4 * k, 6 + 4 * k, -7 * k, 5 - 1.6 * k); c.bezierCurveTo(-6 * k, 1 - 5 * k, w * .5 - 1.4 * k, 1 - 6 * k, w * k, 5 - (h + 5) * k); c.fill(); }
  }));
}
/* ── 루미 캐릭터 그림(2026-12-28 새로 그림: 냥이·로봇·유령·불사조·꼬마 도깨비). 몸 반지름 = 1 로 그려 한 번만 굽고 찍는다. 맞는 범위·속도는 모두 같음 ── */
const lgr = (c, a, b, d, e, ...q) => { const g = c.createLinearGradient(a, b, d, e); q.forEach((v, i) => g.addColorStop(i / (q.length - 1), v)); return g; };
const rgr = (c, a, b, r0, d, e, r1, ...q) => { const g = c.createRadialGradient(a, b, r0, d, e, r1); q.forEach((v, i) => g.addColorStop(i / (q.length - 1), v)); return g; };
function hero(key, R0, f) { // 네온 색을 바꾸면 그 색으로 다시 굽는다
  key = 'h_' + key + SKC[1]; if (SP[key]) return SP[key];
  const R = 12 * RES * 1.35, sz = Math.ceil(R * R0 * 2), cv2 = mkc(sz, sz), c = cv2.getContext('2d'); c.translate(sz / 2, sz / 2); c.scale(R, R); c.lineJoin = c.lineCap = 'round'; f(c, SKC[0], SKC[1], SKC[2], R); return SP[key] = { cv: cv2, k: sz / R / 2 };
}
const hput = (p, r) => { const d = p.k * r; x.drawImage(p.cv, -d, -d, d * 2, d * 2); };
const hrim = (c, lite, dark, list, k) => { for (const [q, w] of [[lite, .22 * (k || 1)], [dark, .12 * (k || 1)]]) { c.strokeStyle = c.fillStyle = q; c.lineWidth = w; for (const f of list) { c.beginPath(); f(c); c.stroke(); c.fill(); } } }; // 밝은 테 → 어두운 테(어느 바닥에서도 또렷하게)
const hfill = (c, col, f) => { c.fillStyle = col; c.beginPath(); f(c); c.fill(); };
const rrp = (g, X, Y, w, h, r) => { g.moveTo(X + r, Y); g.arcTo(X + w, Y, X + w, Y + h, r); g.arcTo(X + w, Y + h, X, Y + h, r); g.arcTo(X, Y + h, X, Y, r); g.arcTo(X, Y, X + w, Y, r); g.closePath(); };
const inv = c => mixH(c, '#04091c', .62);
// 눈: 보는 쪽으로 움직이고 가끔 깜빡이고, 맞은 동안은 > <
function lumiEyes(r, ex, ey, col, w, h, dx) {
  const T = performance.now() / 1000; w = w || .15; h = h || .23; dx = dx || .33;
  if (G.inv > 0 && (G.hurtT > 0 || G.inv < .55) && G.mode === 'play' && G.t > 1) { x.strokeStyle = col; x.lineWidth = r * .13; x.lineCap = x.lineJoin = 'round'; for (const s of [-1, 1]) { const X = s * r * dx + ex, Y = -r * .06 + ey; x.beginPath(); x.moveTo(X + s * r * .15, Y - r * .17); x.lineTo(X - s * r * .11, Y); x.lineTo(X + s * r * .15, Y + r * .17); x.stroke(); } return; }
  if (T % 3.7 < .12) { x.strokeStyle = col; x.lineWidth = r * .1; x.lineCap = 'round'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * dx + ex, -r * .1 + ey, r * w, .4, 2.74); x.stroke(); } return; }
  x.fillStyle = col; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * dx + ex, -r * .08 + ey, r * w, r * h, 0, 0, 7); x.fill(); }
  x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.arc(s * r * dx + ex * 1.18 - r * .03, -r * .17 + ey * 1.1, r * w * .46, 0, 7); x.fill(); x.beginPath(); x.arc(s * r * dx + ex * 1.05 + r * .05, r * .03 + ey, r * w * .22, 0, 7); x.fill(); }
}
const hside = () => { const f = G.hx < -.05 ? -1 : G.hx > .05 ? 1 : G.dkf || 1; G.dkf = f; return f; };
function feet(r, st, col, dark, w) { x.fillStyle = col; x.strokeStyle = dark; x.lineWidth = r * .1; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * .42 + st * s * r * .12, r * (1.02 - Math.max(0, st * s) * .3), r * (w || .27), r * .18, 0, 0, 7); x.fill(); x.stroke(); } }

/* 냥이: 줄무늬 고양이. 꼬리는 따로 구워 살랑살랑, 얼굴은 보는 쪽으로 */
const catTail = () => hero('catT', 1.9, (c, a, b, d) => {
  const P = () => { c.beginPath(); c.moveTo(.1, .12); c.bezierCurveTo(-.5, .5, -1.16, .28, -1.06, -.36); c.bezierCurveTo(-.98, -.78, -1.2, -1.02, -1.46, -.92); };
  for (const [q, w] of [[a, .64], [inv(d), .54], [b, .4]]) { c.strokeStyle = q; c.lineWidth = w; P(); c.stroke(); }
  c.lineCap = 'butt'; c.strokeStyle = mixH(d, '#04091c', .25); c.globalAlpha = .85; c.lineWidth = .4; c.setLineDash([.14, .24]); c.lineDashOffset = -.2; P(); c.stroke(); c.setLineDash([]); c.lineCap = 'round'; c.globalAlpha = 1;
  c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .08; c.beginPath(); c.moveTo(-.5, .24); c.bezierCurveTo(-.98, .24, -1.2, -.1, -1.14, -.4); c.stroke(); c.fillStyle = a; c.beginPath(); c.arc(-1.42, -.92, .2, 0, 7); c.fill();
});
const catBody = () => hero('cat', 2, (c, a, b, d) => {
  const dk = inv(d), E = s => g => { g.moveTo(s * .16, -.8); g.quadraticCurveTo(s * .4, -1.36, s * .78, -1.64); g.quadraticCurveTo(s * .95, -1.72, s * 1, -1.5); g.quadraticCurveTo(s * 1.12, -.95, s * .98, -.28); g.closePath(); }, B = g => { g.ellipse(0, 0, 1.06, .98, 0, 0, 7); g.closePath(); };
  hrim(c, a, dk, [E(-1), E(1), B]);
  for (const s of [-1, 1]) { hfill(c, lgr(c, 0, -1.65, 0, -.4, mixH(b, a, .45), b, d), E(s)); hfill(c, lgr(c, 0, -1.4, 0, -.55, '#ffd3e6', '#ff7fb2'), g => { g.moveTo(s * .4, -.86); g.quadraticCurveTo(s * .56, -1.2, s * .82, -1.42); g.quadraticCurveTo(s * .94, -1.02, s * .84, -.6); g.closePath(); }); c.strokeStyle = 'rgba(255,255,255,.55)'; c.lineWidth = .06; c.beginPath(); c.moveTo(s * .5, -1.32); c.quadraticCurveTo(s * .62, -1.48, s * .78, -1.56); c.stroke(); }
  hfill(c, rgr(c, -.36, -.42, .06, 0, 0, 1.12, mixH(a, '#ffffff', .5), mixH(b, a, .3), b, d), B);
  c.save(); c.beginPath(); B(c); c.clip(); c.strokeStyle = mixH(d, dk, .3); c.globalAlpha = .82; c.lineWidth = .15; c.beginPath(); // 이마·볼 줄무늬
  c.moveTo(0, -1); c.lineTo(0, -.62); c.moveTo(-.3, -1); c.quadraticCurveTo(-.3, -.8, -.22, -.68); c.moveTo(.3, -1); c.quadraticCurveTo(.3, -.8, .22, -.68); for (const s of [-1, 1]) { c.moveTo(s * 1.1, -.2); c.quadraticCurveTo(s * .92, -.2, s * .82, -.1); c.moveTo(s * 1.1, .1); c.quadraticCurveTo(s * .94, .08, s * .84, .16); } c.stroke(); c.globalAlpha = 1;
  hfill(c, 'rgba(255,255,255,.92)', g => g.ellipse(0, 1.02, .66, .46, 0, 0, 7)); c.fillStyle = 'rgba(4,14,44,.3)'; c.beginPath(); c.arc(-.18, -.22, 1.18, 0, 7); c.rect(1.5, -1.5, -3, 3); c.fill('evenodd'); c.restore();
  c.strokeStyle = '#5a0f2c'; c.lineWidth = .25; c.beginPath(); c.ellipse(0, .22, .9, .56, 0, .5, 2.64); c.stroke(); c.strokeStyle = '#ff4d6d'; c.lineWidth = .15; c.stroke(); // 목걸이와 방울
  hfill(c, '#5b3500', g => g.arc(0, .84, .22, 0, 7)); hfill(c, rgr(c, -.06, .77, .01, 0, .84, .18, '#fffbe0', '#ffd23f', '#d08a12'), g => g.arc(0, .84, .17, 0, 7)); c.strokeStyle = '#5b3500'; c.lineWidth = .045; c.beginPath(); c.moveTo(-.12, .86); c.lineTo(.12, .86); c.moveTo(0, .86); c.lineTo(0, .97); c.stroke();
  c.strokeStyle = 'rgba(255,255,255,.9)'; c.lineWidth = .1; c.beginPath(); c.arc(0, 0, .84, -2.5, -1.95); c.stroke();
});
const catFace = () => hero('catF', 1.6, (c, a, b, d) => { // 주둥이·코·수염·볼
  for (const s of [-1, 1]) hfill(c, 'rgba(255,120,160,.75)', g => g.ellipse(s * .66, .2, .15, .09, 0, 0, 7));
  hfill(c, '#ffffff', g => { g.ellipse(-.15, .3, .24, .18, 0, 0, 7); g.closePath(); g.moveTo(.39, .3); g.ellipse(.15, .3, .24, .18, 0, 0, 7); }); hfill(c, '#ff5f93', g => { g.moveTo(-.11, .12); g.quadraticCurveTo(0, .07, .11, .12); g.quadraticCurveTo(.08, .24, 0, .25); g.quadraticCurveTo(-.08, .24, -.11, .12); });
  c.strokeStyle = '#3a1030'; c.lineWidth = .06; c.beginPath(); c.moveTo(0, .25); c.lineTo(0, .33); c.moveTo(-.2, .33); c.quadraticCurveTo(-.1, .46, 0, .33); c.quadraticCurveTo(.1, .46, .2, .33); c.stroke();
  for (const [q, w, o] of [[inv(d), .13, 0], ['#ffffff', .065, 0]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); for (const s of [-1, 1]) for (const [y, e] of [[.2, .06], [.34, .36], [.45, .62]]) { c.moveTo(s * .6, y + o); c.quadraticCurveTo(s * .95, (y + e) / 2 - .04 + o, s * 1.36, e + o); } c.stroke(); }
});
function drawCat(r, T) {
  const f = hside(), mv = V.mv, st = Math.sin(T * 15) * mv, hop = Math.abs(st), bob = -hop * .16 * r, q = 1 + (hop - .5) * .1 * mv, br = 1 + Math.sin(T * 2.6) * .02 * (1 - mv);
  x.save(); x.translate(-f * r * .62, r * .46 + bob); x.scale(f, 1); x.rotate(Math.sin(T * (mv > .1 ? 10 : 2.6)) * .24); hput(catTail(), r); x.restore();
  feet(r, st, '#ffffff', inv(SKC[2]));
  x.save(); x.translate(0, bob); x.rotate(f * mv * .06); x.scale(1 / q, q * br); hput(catBody(), r); x.restore();
  const ex = G.hx * r * .26, ey = G.hy * r * .13 + bob; x.save(); x.translate(ex, ey); hput(catFace(), r); x.restore(); lumiEyes(r, ex, ey, '#12072a', .17, .25, .38);
}

/* 로봇: 흰 도자기 껍데기 + 까만 유리 화면. 발 대신 분사 불꽃으로 떠다님 */
const robBody = () => hero('rob', 1.9, (c, a, b, d) => {
  const dk = '#0a1230', B = g => rrp(g, -1.02, -.94, 2.04, 1.8, .7), Er = s => g => { g.arc(s * 1.04, -.08, .34, 0, 7); g.closePath(); }, N = g => { g.moveTo(-.42, .8); g.lineTo(.42, .8); g.lineTo(.3, 1.08); g.lineTo(-.3, 1.08); g.closePath(); }, Cp = g => rrp(g, -.24, -1.12, .48, .28, .1);
  hrim(c, a, dk, [N, Cp, Er(-1), Er(1), B]); hfill(c, lgr(c, -.4, 0, .4, 0, '#5a688f', '#aebbe0', '#3b4670'), N); hfill(c, lgr(c, -.24, 0, .24, 0, mixH(b, a, .4), d), Cp);
  for (const s of [-1, 1]) { hfill(c, lgr(c, 0, -.4, 0, .26, '#dfe7fa', '#8796c2'), Er(s)); hfill(c, d, g => g.arc(s * 1.07, -.08, .22, 0, 7)); hfill(c, rgr(c, s * 1.05, -.12, .01, s * 1.07, -.08, .17, '#ffffff', a, b), g => g.arc(s * 1.07, -.08, .15, 0, 7)); }
  hfill(c, lgr(c, -.8, -.95, .7, .9, '#ffffff', '#f1f5ff', '#cdd8f0', '#8fa0ca'), B); c.save(); c.beginPath(); B(c); c.clip();
  hfill(c, lgr(c, 0, -.95, 0, -.5, mixH(b, a, .55), b), g => { g.moveTo(-1.1, -1); g.lineTo(1.1, -1); g.lineTo(1.1, -.56); g.quadraticCurveTo(0, -.74, -1.1, -.56); g.closePath(); }); c.strokeStyle = 'rgba(30,44,90,.6)'; c.lineWidth = .05; c.beginPath(); c.moveTo(-1.1, -.56); c.quadraticCurveTo(0, -.74, 1.1, -.56); c.stroke();
  hfill(c, lgr(c, 0, .5, 0, .9, b, d), g => { g.moveTo(-1.1, .62); g.quadraticCurveTo(0, .78, 1.1, .62); g.lineTo(1.1, 1); g.lineTo(-1.1, 1); g.closePath(); }); c.beginPath(); c.moveTo(-1.1, .62); c.quadraticCurveTo(0, .78, 1.1, .62); c.stroke(); c.fillStyle = 'rgba(16,26,70,.26)'; c.beginPath(); c.arc(-.22, -.24, 1.2, 0, 7); c.rect(1.5, -1.5, -3, 3); c.fill('evenodd'); c.restore();
  hfill(c, '#1b2650', g => rrp(g, -.86, -.5, 1.72, 1.02, .44)); hfill(c, lgr(c, 0, -.44, 0, .46, '#05081c', '#101b48'), g => rrp(g, -.78, -.43, 1.56, .88, .37)); c.save(); c.beginPath(); rrp(c, -.78, -.43, 1.56, .88, .37); c.clip(); hfill(c, hexA(b, .2), g => g.ellipse(0, .5, .8, .4, 0, 0, 7)); hfill(c, 'rgba(255,255,255,.15)', g => { g.moveTo(-.7, -.5); g.lineTo(-.2, -.5); g.lineTo(-.62, .5); g.lineTo(-1, .5); g.closePath(); }); c.restore(); c.strokeStyle = hexA(a, .75); c.lineWidth = .045; c.beginPath(); c.arc(-.34, 0, .42, -2.6, -1.7); c.stroke();
  ['#ff5a6a', '#ffd23f', '#3ddc84'].forEach((q, i) => hfill(c, q, g => g.arc(-.2 + i * .2, .77, .055, 0, 7))); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .08; c.beginPath(); c.moveTo(-.72, -.72); c.quadraticCurveTo(-.5, -.84, -.24, -.86); c.stroke();
  for (const [p, q] of [[-.84, .55], [.84, .55]]) hfill(c, '#5a688f', g => g.arc(p, q, .055, 0, 7));
});
const robHand = () => hero('robH', .6, (c, a, b, d) => { const H = g => { g.arc(0, 0, .25, 0, 7); g.closePath(); }; hrim(c, a, '#0a1230', [H]); hfill(c, rgr(c, -.08, -.1, .02, 0, 0, .27, '#ffffff', '#dfe7fa', '#8fa0ca'), H); c.strokeStyle = b; c.lineWidth = .08; c.beginPath(); c.arc(0, 0, .19, .3, 2.84); c.stroke(); });
function drawRobot(r, T) {
  const f = hside(), mv = V.mv, bob = Math.sin(T * 3.2) * r * .07 - mv * r * .06, tl = G.hx * mv * .16, c = SKC, L = r * (.62 + mv * .5 + Math.sin(T * 31) * .1 + Math.sin(T * 47) * .06);
  x.save(); x.translate(0, bob); x.rotate(tl); // 분사 불꽃
  x.save(); x.translate(0, r * 1.02); x.rotate(-tl * 1.4); for (const [w, l, q, al] of [[.36, 1.25, c[1], .4], [.27, 1, c[1], .95], [.14, .62, '#ffffff', 1]]) { x.globalAlpha *= al; x.fillStyle = q; x.beginPath(); x.moveTo(-r * w, 0); x.quadraticCurveTo(-r * w * 1.1, L * l * .5, 0, L * l); x.quadraticCurveTo(r * w * 1.1, L * l * .5, r * w, 0); x.closePath(); x.fill(); x.globalAlpha /= al; } x.restore();
  const sw = Math.sin(T * 7) * .12 - tl * 1.6, bx = Math.sin(sw) * r * .62, by = -r * 1.08 - Math.cos(sw) * r * .62, on = Math.floor(T * 3) % 2; // 안테나
  for (const [q, w] of [['#0a1230', .22], ['#dfe7fa', .1]]) { x.strokeStyle = q; x.lineWidth = r * w; x.lineCap = 'round'; x.beginPath(); x.moveTo(0, -r * 1.06); x.quadraticCurveTo(0, -r * 1.4, bx, by); x.stroke(); }
  x.fillStyle = on ? '#ff4d6d' : '#ffd23f'; x.save(); x.globalAlpha *= .3; x.beginPath(); x.arc(bx, by, r * .4, 0, 7); x.fill(); x.restore(); x.strokeStyle = '#0a1230'; x.lineWidth = r * .1; x.beginPath(); x.arc(bx, by, r * .2, 0, 7); x.fill(); x.stroke(); x.fillStyle = '#fff'; x.beginPath(); x.arc(bx - r * .06, by - r * .07, r * .06, 0, 7); x.fill();
  hput(robBody(), r); const hs = Math.sin(T * 9) * mv; for (const s of [-1, 1]) { x.save(); x.translate(s * r * 1.36 - tl * r * 1.2, r * (.42 + hs * s * .16 + Math.sin(T * 3.2 + s) * .05)); hput(robHand(), r); x.restore(); }
  const ex = Math.max(-.2, Math.min(.2, G.hx * .22)) * r, ey = G.hy * r * .1, hurt = G.hurtT > 0, bl = T % 3.1 < .12; // 화면 속 눈
  x.fillStyle = x.strokeStyle = c[0]; x.lineWidth = r * .1; for (const s of [-1, 1]) { const X = s * r * .33 + ex, Y = ey; if (hurt) { x.beginPath(); x.moveTo(X + s * r * .14, Y - r * .15); x.lineTo(X - s * r * .1, Y); x.lineTo(X + s * r * .14, Y + r * .15); x.stroke(); continue; }
    const h = bl ? .05 : mv > .4 ? .2 : .24; x.save(); x.globalAlpha *= .28; x.beginPath(); rrp(x, X - r * .22, Y - r * (h + .08), r * .44, r * (h + .08) * 2, r * Math.min(.2, h)); x.fillStyle = c[1]; x.fill(); x.restore(); x.beginPath(); rrp(x, X - r * .13, Y - r * h, r * .26, r * h * 2, r * Math.min(.12, h * .9)); x.fill(); if (!bl) { x.fillStyle = '#ffffff'; x.beginPath(); x.arc(X - r * .04, Y - r * .1, r * .05, 0, 7); x.fill(); x.fillStyle = c[0]; } }
  if (!hurt && mv < .5) { x.lineWidth = r * .07; x.beginPath(); x.arc(ex, ey + r * .14, r * .1, .3, 2.84); x.stroke(); }
  x.restore();
}

/* 유령: 속이 비치는 몸, 물결치는 치맛단 8장, 두 개의 혼불이 돌고 지나온 자리에 몸이 흐려지며 남음 */
const ghoPic = i => hero('gho' + i, 2.1, (c, a, b, d, R) => {
  const w = i / 8 * 6.2832, B = g => { g.moveTo(-1.02, -.1); g.bezierCurveTo(-1.02, -.75, -.58, -1.16, 0, -1.16); g.bezierCurveTo(.58, -1.16, 1.02, -.75, 1.02, -.1); g.bezierCurveTo(1.04, .3, 1.1, .6, 1.16 + Math.sin(w) * .06, .92); for (let n = 0; n < 4; n++) { const X = 1.12 - n * .56, y = 1.24 + Math.sin(w + n * 1.7) * .13 + (n % 2) * .08; g.bezierCurveTo(X - .06, y, X - .4, y + .04, X - .56, .98 + Math.cos(w + n * 1.7) * .05); } g.bezierCurveTo(-1.1, .6, -1.04, .3, -1.02, -.1); g.closePath(); };
  c.save(); c.shadowColor = b; c.shadowBlur = R * .42; c.strokeStyle = a; c.lineWidth = .1; c.beginPath(); B(c); c.stroke(); c.restore(); c.save(); c.globalCompositeOperation = 'destination-out'; hfill(c, '#000', B); c.restore();
  hfill(c, lgr(c, 0, -1.16, 0, 1.3, '#ffffff', mixH(a, '#ffffff', .3), hexA(mixH(b, a, .5), .86), hexA(b, .38)), B); c.save(); c.beginPath(); B(c); c.clip(); hfill(c, rgr(c, 0, .5, .05, 0, .5, 1, hexA(d, .3), hexA(d, 0)), g => g.rect(-1.3, -.6, 2.6, 2.2)); c.fillStyle = hexA(d, .4); c.beginPath(); c.arc(-.2, -.2, 1.22, 0, 7); c.rect(1.6, -1.6, -3.2, 3.4); c.fill('evenodd');
  c.fillStyle = '#ffffff'; for (const [p, q, z] of [[-.5, .62, .05], [.36, .86, .06], [.66, .4, .04], [-.12, 1, .045], [-.76, .24, .035]]) { c.globalAlpha = .45 + .45 * Math.sin(w * 2 + p * 9); c.beginPath(); c.moveTo(p, q - z * 2.4); c.quadraticCurveTo(p, q, p + z * 2.4, q); c.quadraticCurveTo(p, q, p, q + z * 2.4); c.quadraticCurveTo(p, q, p - z * 2.4, q); c.quadraticCurveTo(p, q, p, q - z * 2.4); c.fill(); } c.globalAlpha = 1; c.restore();
  c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .1; c.beginPath(); c.arc(0, -.14, .82, -2.7, -1.95); c.stroke(); c.strokeStyle = hexA(a, .85); c.lineWidth = .06; c.beginPath(); B(c); c.stroke();
});
function drawGhost(r, T) {
  const f = hside(), mv = V.mv, bob = Math.sin(T * 2.8) * r * .12, fr = (T * (6 + mv * 7) | 0) & 7, tl = G.hx * mv * .2; if (!SP.wispN || SP.wispNc !== SKC[1]) { SP.wispN = wispSet([hexA(SKC[2], .9), SKC[1], '#ffffff'], SKC[1]); SP.wispNc = SKC[1]; }
  const orb = k => { const a = T * 2.1 + k * 3.1416, z = r * (1.02 + .18 * Math.sin(a)); x.drawImage(SP.wispN[((T * 10 | 0) + k * 3) & 7].cv, Math.cos(a) * r * 1.78 - z / 2, Math.sin(a) * r * .42 + r * .62 + bob * .4 - z * .6, z, z); }; for (const k of [0, 1]) if (Math.sin(T * 2.1 + k * 3.1416) < 0) orb(k);
  x.save(); x.translate(0, bob); x.rotate(tl); x.transform(1, 0, -G.hx * mv * .18, 1, 0, 0); hput(ghoPic(fr), r);
  const ex = G.hx * r * .3, ey = G.hy * r * .16; x.fillStyle = hexA(mixH(SKC[0], '#ffffff', .5), .95); for (const s of [-1, 1]) { x.save(); x.translate(s * r * .98, r * (.24 - Math.sin(T * 5 + s * 1.4) * .12 - mv * .1)); x.rotate(s * (-.7 - Math.sin(T * 5 + s * 1.4) * .25)); x.beginPath(); x.ellipse(0, 0, r * .3, r * .17, 0, 0, 7); x.fill(); x.strokeStyle = hexA(SKC[1], .8); x.lineWidth = r * .06; x.stroke(); x.restore(); } // 흔드는 두 팔
  x.fillStyle = 'rgba(255,120,170,.65)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * .62 + ex * .8, r * .17 + ey, r * .15, r * .09, 0, 0, 7); x.fill(); } x.fillStyle = '#2a1a5a'; x.beginPath(); x.ellipse(ex, r * .3 + ey, r * .1, r * (.1 + .05 * Math.abs(Math.sin(T * 3))), 0, 0, 7); x.fill(); lumiEyes(r, ex, ey, '#2a1a5a', .16, .26, .35); x.restore();
  for (const k of [0, 1]) if (Math.sin(T * 2.1 + k * 3.1416) >= 0) orb(k); void f;
}

/* 전설 불사조: 깃털을 겹겹이 단 불날개, 볏, 눈무늬 꽁지깃 셋(지나온 길을 따라 흐름), 뒤로 도는 햇살, 피어오르는 불티 */
const feather = (c, X, Y, a, L, w, cols, dk) => { c.save(); c.translate(X, Y); c.rotate(a); const F = g => { g.moveTo(0, 0); g.bezierCurveTo(L * .2, -w * 1.15, L * .72, -w * 1.05, L, 0); g.bezierCurveTo(L * .78, w * .7, L * .3, w * .85, 0, 0); g.closePath(); }; if (dk) { c.strokeStyle = dk; c.lineWidth = .1; c.beginPath(); F(c); c.stroke(); } hfill(c, lgr(c, 0, 0, L, 0, ...cols), F); c.strokeStyle = 'rgba(255,250,214,.7)'; c.lineWidth = .035; c.beginPath(); c.moveTo(L * .08, 0); c.quadraticCurveTo(L * .5, -w * .16, L * .9, 0); c.stroke(); c.restore(); };
const phWing = () => hero('phW', 3.05, c => { // 붙는 곳 (0,0), 오른쪽 날개
  const pr = Array.from({ length: 8 }, (_, i) => [.1 + i * .03, .02 + i * .05, -1.12 + i * .235, 2.75 - Math.abs(i - 2) * .16 - i * .06, .27]), all = []; for (const q of pr) all.push(q);
  c.save(); for (const [col, w] of [['#fff0b0', .2], ['#5a0d08', .11]]) for (const [X, Y, a, L, wd] of all) { c.save(); c.translate(X, Y); c.rotate(a); c.strokeStyle = c.fillStyle = col; c.lineWidth = w; c.beginPath(); c.moveTo(0, 0); c.bezierCurveTo(L * .2, -wd * 1.15, L * .72, -wd * 1.05, L, 0); c.bezierCurveTo(L * .78, wd * .7, L * .3, wd * .85, 0, 0); c.closePath(); c.stroke(); c.fill(); c.restore(); } c.restore();
  for (let i = pr.length - 1; i >= 0; i--) { const [X, Y, a, L, w] = pr[i]; feather(c, X, Y, a, L, w, ['#7d0c1a', '#c8161f', '#f03a1c', '#ff7a24', '#ffd45a'], '#4a070c'); }
  for (let i = 6; i >= 0; i--) feather(c, .06 + i * .03, .04 + i * .05, -1.02 + i * .24, 1.72 - Math.abs(i - 2) * .1, .23, ['#c8221a', '#ff5a20', '#ff9a2a', '#ffd86a'], '#7d1408'); for (let i = 5; i >= 0; i--) feather(c, .02, .04 + i * .06, -.92 + i * .27, 1, .2, ['#ff8a26', '#ffc94a', '#fff6c8'], '#b0410f');
});
const phBody = () => hero('phB', 1.5, c => {
  const B = g => { g.moveTo(0, -1.02); g.bezierCurveTo(.66, -1.02, 1.04, -.56, 1.04, .02); g.bezierCurveTo(1.04, .62, .6, 1.04, 0, 1.04); g.bezierCurveTo(-.6, 1.04, -1.04, .62, -1.04, .02); g.bezierCurveTo(-1.04, -.56, -.66, -1.02, 0, -1.02); g.closePath(); }; hrim(c, '#fff0b0', '#5a0d08', [B]); hfill(c, rgr(c, -.32, -.4, .05, 0, 0, 1.12, '#fffef0', '#ffdf6e', '#ff9a2c', '#e0401c'), B); c.save(); c.beginPath(); B(c); c.clip();
  for (let j = 0; j < 4; j++) for (let i = -4; i <= 4; i++) { const X = i * .27 + (j % 2) * .135, Y = 1.02 - j * .19; if (X * X + (Y - .1) ** 2 > 1.2) continue; hfill(c, j % 2 ? 'rgba(255,214,110,.75)' : 'rgba(255,240,180,.8)', g => { g.moveTo(X - .15, Y - .1); g.quadraticCurveTo(X - .14, Y + .14, X, Y + .18); g.quadraticCurveTo(X + .14, Y + .14, X + .15, Y - .1); g.closePath(); }); c.strokeStyle = 'rgba(190,60,12,.6)'; c.lineWidth = .035; c.beginPath(); c.moveTo(X - .15, Y - .1); c.quadraticCurveTo(X - .14, Y + .14, X, Y + .18); c.quadraticCurveTo(X + .14, Y + .14, X + .15, Y - .1); c.stroke(); } // 가슴 깃털
  c.fillStyle = 'rgba(150,24,8,.28)'; c.beginPath(); c.arc(-.2, -.22, 1.2, 0, 7); c.rect(1.5, -1.5, -3, 3); c.fill('evenodd'); c.restore(); c.strokeStyle = 'rgba(255,255,255,.95)'; c.lineWidth = .1; c.beginPath(); c.arc(0, 0, .84, -2.5, -1.9); c.stroke();
});
const phCrest = () => hero('phC', 1.9, c => { // 머리 볏: 불꽃처럼 뒤로 휜 깃 다섯
  const L = [[-1.02, .92, -.3], [1.02, .92, .3], [-.52, 1.18, -.2], [.52, 1.18, .2], [0, 1.46, .1]], F = ([a, l, b]) => g => { const w = .2, u = (p, q) => { const X = Math.sin(a) * p + Math.cos(a) * (q + b * (p / l) ** 2), Y = -Math.cos(a) * p + Math.sin(a) * (q + b * (p / l) ** 2); return [X, Y]; }, A = u(0, -.1), B1 = u(l * .3, -w * 1.5), B2 = u(l * .7, -w), T = u(l, 0), C1 = u(l * .72, w * .9), C2 = u(l * .3, w * 1.5), E = u(0, .1); g.moveTo(A[0], A[1]); g.bezierCurveTo(B1[0], B1[1], B2[0], B2[1], T[0], T[1]); g.bezierCurveTo(C1[0], C1[1], C2[0], C2[1], E[0], E[1]); g.closePath(); };
  hrim(c, '#fff0b0', '#5a0d08', L.map(F)); for (const q of L) { const X = Math.sin(q[0]) * q[1], Y = -Math.cos(q[0]) * q[1]; c.strokeStyle = '#7d1408'; c.lineWidth = .07; c.beginPath(); F(q)(c); c.stroke(); hfill(c, lgr(c, 0, 0, X, Y, '#c8161f', '#ff5a20', '#ffb52e', '#fff3b0'), F(q)); }
});
const phEye = () => hero('phE', 1.15, c => { // 깃 끝: 불꽃 모양 깃 + 눈무늬
  const F = g => { g.moveTo(-.95, 0); g.bezierCurveTo(-.7, -.3, -.3, -.52, .06, -.46); g.bezierCurveTo(.4, -.42, .62, -.2, .98, 0); g.bezierCurveTo(.62, .2, .4, .42, .06, .46); g.bezierCurveTo(-.3, .52, -.7, .3, -.95, 0); g.closePath(); }; hrim(c, '#fff0b0', '#5a0d08', [F]); hfill(c, lgr(c, -.9, 0, .95, 0, '#ff5320', '#ff7a24', '#ffb52e', '#fff3b0'), F);
  c.strokeStyle = 'rgba(150,20,10,.5)'; c.lineWidth = .04; c.beginPath(); for (let i = 0; i < 7; i++) for (const s of [-1, 1]) { const X = -.7 + i * .2; c.moveTo(X, 0); c.quadraticCurveTo(X + .1, s * .16, X + .24, s * (.2 + .14 * Math.sin(i / 6 * 3.14))); } c.stroke();
  hfill(c, '#8a1420', g => g.ellipse(.12, 0, .34, .29, 0, 0, 7)); hfill(c, '#ffd257', g => g.ellipse(.13, 0, .27, .22, 0, 0, 7)); hfill(c, '#0c6f86', g => g.ellipse(.15, 0, .19, .165, 0, 0, 7)); hfill(c, '#3ff0d8', g => g.ellipse(.17, 0, .12, .105, 0, 0, 7)); hfill(c, '#ffffff', g => g.arc(.2, -.035, .045, 0, 7)); }); // 꽁지 끝 눈무늬
const phSun = () => hero('phS', 3.3, c => { hfill(c, rgr(c, 0, 0, .2, 0, 0, 3.2, 'rgba(255,214,110,.75)', 'rgba(255,140,40,.32)', 'rgba(255,80,20,.1)', 'rgba(255,60,20,0)'), g => g.arc(0, 0, 3.2, 0, 7)); for (let i = 0; i < 16; i++) { const a = i / 16 * 6.2832, l = i % 2 ? 2.3 : 3, w = i % 2 ? .07 : .11; hfill(c, rgr(c, 0, 0, .8, 0, 0, l, 'rgba(255,236,160,.6)', 'rgba(255,170,60,.28)', 'rgba(255,110,30,0)'), g => { g.moveTo(Math.cos(a - w * 1.6) * .9, Math.sin(a - w * 1.6) * .9); g.lineTo(Math.cos(a) * l, Math.sin(a) * l); g.lineTo(Math.cos(a + w * 1.6) * .9, Math.sin(a + w * 1.6) * .9); g.closePath(); }); } });
const fireSet = () => SP.fire || (SP.fire = wispSet(['rgba(255,70,24,.88)', '#ffa52e', '#fffbe0'], '#ff7a2a'));
function phTail(r, T, S) { // 꽁지깃 셋: 앞마디를 따라오는 사슬(그림만). 뿌리는 가늘고 끝으로 갈수록 넓은 깃, 끝에 눈무늬
  const N = 9, seg = 4.7, P = V.phx || (V.phx = [0, 1, 2].map(k => Array.from({ length: N }, (_, i) => [G.px + (k - 1) * (4 + i * 3.4), G.py + 6 + i * seg * (k === 1 ? 1 : .8)])));
  for (const k of [0, 2, 1]) { const C = P[k], a0 = [G.px + (k - 1) * 3.4 - G.hx * 5 * V.mv, G.py + 6 - G.hy * 3 * V.mv]; if (Math.hypot(C[0][0] - a0[0], C[0][1] - a0[1]) > 120) for (let i = 0; i < N; i++) C[i] = [a0[0] + (k - 1) * i * 3.4, a0[1] + i * seg * .8]; C[0] = a0;
    for (let i = 1; i < N; i++) { const p = C[i - 1], q = C[i], X = q[0] + Math.sin(T * 3.4 - i * .6 + k * 2.1) * .42 + (k - 1) * .55, Y = q[1] + (k === 1 ? .7 : .42), l = Math.hypot(X - p[0], Y - p[1]) || 1; C[i] = [p[0] + (X - p[0]) / l * seg, p[1] + (Y - p[1]) / l * seg]; }
    const W = C.map(q => W2S(q[0], q[1])), n = [], e = W[N - 1], b = W[N - 2]; for (let i = 0; i < N; i++) { const p = W[Math.max(0, i - 1)], q = W[Math.min(N - 1, i + 1)], l = Math.hypot(q[0] - p[0], q[1] - p[1]) || 1; n.push([-(q[1] - p[1]) / l, (q[0] - p[0]) / l]); }
    const wd = i => r * (.1 + .24 * Math.sin(Math.min(1, i / (N - 1) * 1.15) * 1.9)), vane = o => { x.beginPath(); for (let i = 0; i < N; i++) { const w = wd(i) + o; if (i) x.lineTo(W[i][0] + n[i][0] * w, W[i][1] + n[i][1] * w); else x.moveTo(W[0][0] + n[0][0] * w, W[0][1] + n[0][1] * w); } for (let i = N - 1; i >= 0; i--) { const w = wd(i) + o; x.lineTo(W[i][0] - n[i][0] * w, W[i][1] - n[i][1] * w); } x.closePath(); };
    x.lineJoin = x.lineCap = 'round'; x.fillStyle = '#fff0b0'; vane(r * .17); x.fill(); x.fillStyle = '#5a0d08'; vane(r * .1); x.fill(); const g = x.createLinearGradient(W[0][0], W[0][1], e[0], e[1]); g.addColorStop(0, '#ffc94a'); g.addColorStop(.45, '#ff8a26'); g.addColorStop(1, '#f03a1c'); x.fillStyle = g; vane(0); x.fill();
    x.strokeStyle = 'rgba(140,16,10,.55)'; x.lineWidth = Math.max(1, r * .05); x.beginPath(); for (let i = 1; i < N - 1; i++) { const w = wd(i) * .9; for (const s of [-1, 1]) { x.moveTo(W[i - 1][0], W[i - 1][1]); x.lineTo(W[i][0] + n[i][0] * w * s, W[i][1] + n[i][1] * w * s); } } x.stroke(); x.strokeStyle = 'rgba(255,248,200,.9)'; x.lineWidth = Math.max(1, r * .07); x.beginPath(); W.forEach((q, i) => i ? x.lineTo(q[0], q[1]) : x.moveTo(q[0], q[1])); x.stroke();
    x.save(); x.translate(e[0], e[1]); x.rotate(Math.atan2(e[1] - b[1], e[0] - b[0])); x.translate(r * .3, 0); hput(phEye(), r * (k === 1 ? 1.02 : .86)); x.restore(); }
}
function drawPhoenix(r, T, S, ps) { // 그림은 (0,0) 중심으로 옮겨진 상태에서. ps 1 = 해·날개만(적 아래), 2 = 몸만(적 위), 0 = 다
  const f = hside(), mv = V.mv, bob = Math.sin(T * 3) * r * .08, fl = Math.sin(T * (6.5 + mv * 5)), tl = G.hx * mv * .16;
  if (ps !== 2) { x.save(); x.rotate(T * .3); x.globalAlpha *= .72 + .16 * Math.sin(T * 4); hput(phSun(), r * (1 + .04 * Math.sin(T * 5))); x.restore(); }
  x.save(); x.translate(0, bob); x.rotate(tl); if (ps !== 2) for (const s of [-1, 1]) { x.save(); x.translate(s * r * .5, -r * .1); x.scale(s, 1); x.rotate(-.06 + fl * .34 + s * G.hx * mv * .12); x.scale(1, .86 - fl * .18); hput(phWing(), r); x.restore(); }
  if (ps === 1) { x.restore(); return; }
  x.save(); x.translate(0, -r * .72); x.rotate(Math.sin(T * 5) * .07 - G.hx * mv * .22); hput(phCrest(), r); x.restore(); hput(phBody(), r);
  const ex = G.hx * r * .28, ey = G.hy * r * .14; x.fillStyle = 'rgba(255,70,60,.55)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * .62 + ex * .7, r * .16 + ey, r * .15, r * .09, 0, 0, 7); x.fill(); }
  lumiEyes(r, ex, ey, '#3a0a10', .17, .25, .36); { const X = ex * 1.25, Y = r * .2 + ey; x.fillStyle = '#ffc62e'; x.strokeStyle = '#7a2408'; x.lineWidth = r * .07; x.lineJoin = 'round'; x.beginPath(); x.moveTo(X - r * .17, Y); x.quadraticCurveTo(X, Y - r * .15, X + r * .17, Y); x.quadraticCurveTo(X + r * .06, Y + r * .1, X, Y + r * .26); x.quadraticCurveTo(X - r * .06, Y + r * .1, X - r * .17, Y); x.closePath(); x.fill(); x.stroke(); x.beginPath(); x.moveTo(X - r * .13, Y + r * .03); x.lineTo(X + r * .13, Y + r * .03); x.stroke(); } x.restore();
  for (let i = 0; i < 9; i++) { const p = (T * (.55 + (i % 3) * .14) + i * .37) % 1, X = (Math.sin(i * 2.4) * 1.9 + Math.sin(T * 3 + i) * .22) * r, Y = (.9 - p * 3.1) * r, z = r * (.13 * (1 - p) + .03); x.globalAlpha = (1 - p) * .95; x.fillStyle = i % 3 ? '#ffb52e' : '#fff6c0'; x.beginPath(); x.moveTo(X, Y - z * 1.5); x.lineTo(X + z, Y); x.lineTo(X, Y + z * 1.5); x.lineTo(X - z, Y); x.closePath(); x.fill(); } x.globalAlpha = 1; void f;
}
// 꼬마 도깨비(오른쪽 보기): 뻗친 뒷머리 → 어깨에 멘 나무 방망이(따로 흔들림) → 구슬 몸·앞머리·저고리. 눈·입·발은 매 프레임
const DKL = '#d9fff4', DKD = '#0c0630';
const dokHair = () => hero('dkH', 2.2, c => {
  const spk = [[-1.05, .32], [-1.62, .02], [-1.12, -.32], [-1.6, -.86], [-.86, -.82], [-1.04, -1.56], [-.36, -1.14], [-.12, -1.86], [.24, -1.14], [.86, -1.6], [.76, -.86], [1.46, -.96], [1.08, -.36], [1.5, -.06], [1.05, .32]], H = g => { spk.forEach((q, i) => i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])); g.closePath(); };
  hrim(c, DKL, DKD, [H, g => { g.arc(0, 0, 1.02, 0, 7); g.closePath(); }]); hfill(c, lgr(c, 0, -1.8, 0, .4, '#a98cff', '#5a3bd0', '#1f1160'), H); c.strokeStyle = 'rgba(224,212,255,.75)'; c.lineWidth = .05; c.beginPath(); for (const [a, b, p, q] of [[-.9, -1.36, -.5, -.9], [-.06, -1.66, .06, -1.1], [.76, -1.42, .6, -.94], [-1.44, -.78, -.98, -.62], [1.3, -.86, .96, -.62]]) { c.moveTo(a, b); c.lineTo(p, q); } c.stroke();
});
const dokClub = () => hero('dkC', 2.5, c => { // 손에 쥔 곳이 (0,0)
  c.rotate(-.74); const bump = [[-.45, -1.32, .12], [-.47, -1.92, .13], [.45, -1.32, .12], [.47, -1.92, .13]], K = g => { g.moveTo(-.14, .3); g.lineTo(-.15, -.6); g.bezierCurveTo(-.42, -1, -.62, -2, -.32, -2.3); g.quadraticCurveTo(0, -2.52, .32, -2.3); g.bezierCurveTo(.62, -2, .42, -1, .15, -.6); g.lineTo(.14, .3); g.closePath(); for (const [p, q, w] of bump) { g.moveTo(p + w, q); g.arc(p, q, w, 0, 7); } };
  hrim(c, DKL, '#1c0d05', [K]); hfill(c, lgr(c, -.6, 0, .6, 0, '#ffdca6', '#d8924c', '#7a451e'), K);
  for (const [p, q, w] of [[-.17, -1.6, .13], [.17, -1.6, .13], [0, -2.04, .14], [0, -1.16, .12]]) { hfill(c, 'rgba(60,26,6,.55)', g => g.arc(p + .03, q + .05, w * 1.12, 0, 7)); hfill(c, rgr(c, p - w * .35, q - w * .4, w * .1, p, q, w, '#fff0cf', '#e8a862', '#8a4f22'), g => g.arc(p, q, w, 0, 7)); }
  c.strokeStyle = 'rgba(255,246,224,.75)'; c.lineWidth = .07; c.beginPath(); c.moveTo(-.33, -1.4); c.quadraticCurveTo(-.42, -1.9, -.2, -2.22); c.stroke(); c.strokeStyle = '#ff4d5e'; c.lineWidth = .12; c.beginPath(); for (const y of [-.46, -.28, -.1]) { c.moveTo(-.16, y - .04); c.lineTo(.16, y + .06); } c.stroke();
});
const dokPic = () => hero('dkB', 1.5, c => {
  const hair = lgr(c, 0, -1.2, 0, .2, '#8f70ff', '#4a2fb8', '#2a1878'); hfill(c, '#052a38', g => g.arc(0, 0, 1.1, 0, 7)); hfill(c, rgr(c, -.32, -.36, .08, 0, 0, 1.04, '#eafff6', '#55e2c8', '#0f7088'), g => g.arc(0, 0, 1, 0, 7));
  c.save(); c.beginPath(); c.arc(0, 0, 1, 0, 7); c.clip(); // 저고리: 다홍 + 흰 깃 + 색동
  hfill(c, '#e8394f', g => { g.moveTo(-1.1, .5); g.quadraticCurveTo(0, .76, 1.1, .5); g.lineTo(1.1, 1.2); g.lineTo(-1.1, 1.2); }); ['#ffd23f', '#3f8cff', '#3ddc84'].forEach((q, i) => { c.fillStyle = q; for (const s of [-1, 1]) c.fillRect(s * (.56 + i * .14) - .06, .4, .12, .7); });
  c.strokeStyle = '#fff'; c.lineWidth = .13; c.beginPath(); c.moveTo(-.44, .6); c.lineTo(.04, 1.02); c.moveTo(.44, .6); c.lineTo(-.04, 1.02); c.stroke(); c.fillStyle = 'rgba(4,20,40,.28)'; c.beginPath(); c.arc(-.18, -.2, 1.16, 0, 7); c.rect(1.4, -1.4, -2.8, 2.8); c.fill('evenodd'); c.restore();
  c.beginPath(); c.moveTo(-1.02, -.1); [[-.8, -.42], [-.7, -.2], [-.46, -.56], [-.24, -.36], [.02, -.62], [.26, -.38], [.46, -.58], [.7, -.22], [.8, -.44], [1.02, -.1]].forEach(q => c.lineTo(q[0], q[1])); c.bezierCurveTo(1.06, -.72, .6, -1.16, 0, -1.16); c.bezierCurveTo(-.6, -1.16, -1.06, -.72, -1.02, -.1); c.closePath(); c.fillStyle = hair; c.fill(); c.strokeStyle = DKD; c.lineWidth = .06; c.stroke(); // 앞머리
  c.strokeStyle = 'rgba(224,212,255,.8)'; c.lineWidth = .08; c.beginPath(); c.arc(0, .02, .98, -2.35, -1.75); c.stroke(); c.fillStyle = '#55e2c8'; c.strokeStyle = '#052a38'; c.lineWidth = .09; c.beginPath(); c.arc(1, .4, .23, 0, 7); c.fill(); c.stroke(); // 앞손
});
const dokHand = () => hero('dkF', .5, c => { c.fillStyle = '#55e2c8'; c.strokeStyle = '#052a38'; c.lineWidth = .09; c.beginPath(); c.arc(0, 0, .24, 0, 7); c.fill(); c.stroke(); });
function dokFire() { const k = SKC[1]; if (!SP.wisp || SP.wispC !== k) { SP.wisp = k === '#22d3ee' ? wispSet() : wispSet([hexA(k, .88), mixH(k, '#ffffff', .4), '#ffffff'], k); SP.wispC = k; } return SP.wisp; } // 불꽃은 고른 네온 색
function drawDok(r, T) { // 그림은 (0,0) 중심으로 옮겨진 상태에서
  const f = hside(), mv = V.mv > .05 ? V.mv : 0, st = Math.sin(T * 14) * mv, hop = Math.abs(st), bob = -hop * .18 * r, q = 1 + (hop - .5) * .12 * mv, br = 1 + Math.sin(T * 2.4) * .018 * (1 - mv), W1 = dokFire()[(T * 11 | 0) & 7].cv, z = r * 2.5;
  feet(r, st, '#0c5f7c', '#052a38');
  x.save(); x.translate(0, bob); x.drawImage(W1, -z / 2 + f * r * .05 - G.hx * mv * r * .3, -r * 2.05 - z * .62, z, z); x.scale(f / q, q * br); x.rotate(mv * .07); hput(dokHair(), r);
  x.save(); x.translate(-r * .94, r * .4); x.rotate(st * .16 + Math.sin(T * 2.4) * .04 * (1 - mv)); hput(dokClub(), r); x.restore(); hput(dokPic(), r); x.save(); x.translate(-r * .94, r * .4); hput(dokHand(), r); x.restore(); x.restore();
  const ex = G.hx * r * .3, ey = G.hy * r * .16 + bob; // 볼·입·송곳니
  x.fillStyle = 'rgba(255,120,150,.7)'; for (const s of [-1, 1]) { x.beginPath(); x.ellipse(s * r * .58 + ex * .7, r * .24 + ey, r * .15, r * .09, 0, 0, 7); x.fill(); }
  x.fillStyle = '#4a0c28'; x.beginPath(); x.moveTo(-r * .2 + ex, r * .24 + ey); x.quadraticCurveTo(ex, r * .3 + ey, r * .2 + ex, r * .24 + ey); x.quadraticCurveTo(r * .1 + ex, r * .52 + ey, ex, r * .5 + ey); x.quadraticCurveTo(-r * .1 + ex, r * .52 + ey, -r * .2 + ex, r * .24 + ey); x.fill();
  x.fillStyle = '#fff'; for (const s of [-1, 1]) { x.beginPath(); x.moveTo(s * r * .17 + ex, r * .24 + ey); x.lineTo(s * r * .05 + ex, r * .27 + ey); x.lineTo(s * r * .11 + ex, r * .39 + ey); x.fill(); }
  lumiEyes(r, ex, ey, '#0b0620');
}
// 청사초롱(위는 붉은 비단, 아래는 푸른 비단)·청동 향로·품계석: 어도 양옆에 줄지어 섬. 그림만, 닿지 않음
function palaceSet() {
  const P = (c, pts) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); };
  const lan = lineSprite(38, c => {
    c.save(); c.translate(2, 29); c.scale(1, .4); hfill(c, rgr(c, 0, 0, 0, 0, 0, 40, 'rgba(255,176,96,.6)', 'rgba(255,140,70,.22)', 'rgba(255,120,60,0)'), g => g.arc(0, 0, 40, 0, 7)); hfill(c, 'rgba(0,0,0,.5)', g => g.arc(-8, 4, 12, 0, 7)); c.restore(); hfill(c, rgr(c, 5, -4, 2, 5, -4, 32, 'rgba(255,190,120,.62)', 'rgba(255,130,80,.2)', 'rgba(255,120,70,0)'), g => g.arc(5, -4, 32, 0, 7));
    P(c, [[-15, 31], [-3, 31], [-5, 25], [-13, 25]]); c.strokeStyle = '#0a0e1c'; c.lineWidth = 1.8; c.stroke(); c.fillStyle = lgr(c, -15, 0, -3, 0, '#c9d2ea', '#7f8bb0', '#3a4468'); c.fill(); // 받침돌
    for (const [q, w] of [['#160a06', 5], ['#8a4a26', 2.8], ['#d99a62', .8]]) { c.strokeStyle = q; c.lineWidth = w; c.beginPath(); c.moveTo(-9, 25); c.lineTo(-9, -20); c.quadraticCurveTo(-9, -31, -1, -31); c.quadraticCurveTo(5, -31, 5, -23); c.stroke(); } // 휜 나무 걸대
    const B = g => { g.moveTo(-2.6, -18); g.bezierCurveTo(-6, -12, -6, 1, -2.6, 7); g.lineTo(12.6, 7); g.bezierCurveTo(16, 1, 16, -12, 12.6, -18); g.closePath(); }; c.strokeStyle = '#120a14'; c.lineWidth = 2.6; c.beginPath(); B(c); c.stroke();
    c.save(); c.beginPath(); B(c); c.clip(); c.fillStyle = rgr(c, 5, -9, 1, 5, -8, 13, '#fff2cc', '#ff8a5a', '#e02a38', '#a8101f'); c.fillRect(-8, -19, 26, 13.4); c.fillStyle = rgr(c, 5, -2, 1, 5, -1, 13, '#d8f0ff', '#5a96ff', '#2355d0', '#12308a'); c.fillRect(-8, -5.6, 26, 14); c.strokeStyle = 'rgba(20,6,20,.42)'; c.lineWidth = .8; c.beginPath(); for (const k of [-.66, -.24, .24, .66]) { c.moveTo(5 + k * 8, -18); c.bezierCurveTo(5 + k * 13, -12, 5 + k * 13, 1, 5 + k * 8, 7); } c.stroke(); c.restore();
    hfill(c, lgr(c, -4, 0, 14, 0, '#fff0b0', '#e8ac3a', '#8a5614'), g => { g.rect(-4.6, -6.6, 19.2, 1.9); }); for (const [Y, w] of [[-20, 9], [7, 9]]) { c.fillStyle = '#120a14'; c.fillRect(5 - w - .8, Y - .8, w * 2 + 1.6, 3.9); hfill(c, lgr(c, -4, 0, 14, 0, '#ffe9a0', '#d8982e', '#7a4a10'), g => g.rect(5 - w, Y, w * 2, 2.3)); }
    c.strokeStyle = '#ffd257'; c.lineWidth = 1; c.beginPath(); c.moveTo(5, 9.6); c.lineTo(5, 13); c.stroke(); hfill(c, '#ffd257', g => g.arc(5, 14, 1.9, 0, 7)); hfill(c, lgr(c, 0, 15, 0, 24, '#ff5a5a', '#b8142a'), g => { g.moveTo(3.4, 15); g.lineTo(6.6, 15); g.lineTo(8, 24); g.lineTo(2, 24); g.closePath(); }); c.strokeStyle = 'rgba(255,210,150,.8)'; c.lineWidth = .5; c.beginPath(); for (const k of [3.6, 5, 6.4]) { c.moveTo(k * .5 + 2.5, 16); c.lineTo(k, 23.6); } c.stroke();
  });
  const cens = lineSprite(34, c => { gshade(c, 4, 28, 24, 7); hfill(c, rgr(c, 0, -8, 2, 0, -8, 26, 'rgba(255,176,96,.4)', 'rgba(255,140,70,.12)', 'rgba(255,120,60,0)'), g => g.arc(0, -8, 26, 0, 7)); const D = '#07140f', br = (a, b) => lgr(c, a, 0, b, 0, '#a8e0b8', '#4f9478', '#1f4a40', '#12302c'), st = (F, f) => { c.strokeStyle = D; c.lineWidth = 2.4; c.beginPath(); F(c); c.stroke(); c.fillStyle = f; c.fill(); }; // 청동 향로(세 발 솥)
    for (const [X, k] of [[0, .86], [-13, 1], [13, 1]]) st(g => { g.moveTo(X - 4 * k, 8); g.quadraticCurveTo(X - 5 * k, 18, X - 2.4 * k, 22); g.lineTo(X - 4 * k, 28); g.lineTo(X + 4 * k, 28); g.lineTo(X + 2.4 * k, 22); g.quadraticCurveTo(X + 5 * k, 18, X + 4 * k, 8); g.closePath(); }, br(X - 5, X + 6)); for (const s of [-1, 1]) st(g => { g.moveTo(s * 13, -9); g.lineTo(s * 13, -20); g.quadraticCurveTo(s * 13, -23, s * 16.5, -23); g.quadraticCurveTo(s * 20, -23, s * 20, -20); g.lineTo(s * 20, -7); g.lineTo(s * 17, -7); g.lineTo(s * 17, -19.6); g.lineTo(s * 16, -19.6); g.lineTo(s * 16, -9); g.closePath(); }, br(s * 13, s * 20));
    st(g => { g.moveTo(-20, -8); g.bezierCurveTo(-24, 8, -14, 15, 0, 15); g.bezierCurveTo(14, 15, 24, 8, 20, -8); g.closePath(); }, br(-22, 22)); st(g => rrp(g, -21.5, -11.4, 43, 5, 2), br(-22, 22)); c.strokeStyle = '#e8c46a'; c.lineWidth = 1.1; c.globalAlpha = .85; c.beginPath(); for (let i = 0; i < 6; i++) { const X = -15 + i * 6; c.moveTo(X - 2, 1); c.lineTo(X - 2, -2.4); c.lineTo(X + 2, -2.4); c.lineTo(X + 2, .4); c.lineTo(X, .4); } c.moveTo(-19, 4.6); c.quadraticCurveTo(0, 9, 19, 4.6); c.stroke(); c.globalAlpha = 1; hfill(c, rgr(c, 0, -11, 1, 0, -11, 15, '#fff0c0', '#ff9a4a', 'rgba(200,60,20,0)'), g => g.ellipse(0, -11, 15, 3, 0, 0, 7)); c.lineWidth = 2.4; for (const [X, a] of [[-4, .3], [3, .24]]) { c.strokeStyle = `rgba(220,230,255,${a})`; c.beginPath(); c.moveTo(X, -13); c.bezierCurveTo(X - 6, -19, X + 7, -24, X + 1, -32); c.stroke(); } });
  const mark = [[[-3.8, -1.4, 3.8, -1.4]], [[-3, -3.6, 3, -3.6], [-3.8, 0, 3.8, 0]], [[-3.2, -4.4, 3.2, -4.4], [-2.6, -2.1, 2.6, -2.1], [-3.8, .3, 3.8, .3]]].map(num => lineSprite(23, c => { gshade(c, 3, 19, 14, 4.6); const F = lgr(c, -9, 0, 9, 0, '#c4cde6', '#8792b6', '#4a5478'); c.strokeStyle = '#0a0e1c'; c.lineWidth = 1.8; P(c, [[-11.5, 20], [11.5, 20], [9, 14], [-9, 14]]); c.stroke(); c.fillStyle = F; c.fill(); c.beginPath(); c.moveTo(-7.4, 14); c.lineTo(-7.4, -15); c.quadraticCurveTo(0, -22, 7.4, -15); c.lineTo(7.4, 14); c.closePath(); c.stroke(); c.fill(); c.strokeStyle = 'rgba(255,255,255,.5)'; c.lineWidth = .8; c.beginPath(); c.moveTo(-6.4, 13); c.lineTo(-6.4, -14.4); c.quadraticCurveTo(-3, -18, 0, -18.4); c.stroke(); // 새긴 글자 正一品·正二品·正三品(임금 자리에서 가까운 차례)
    const ln = q => { for (const [a, b, d, e] of q) { c.moveTo(a, b); c.lineTo(d, e); } }; for (const [col, o, w] of [['rgba(255,255,255,.45)', .7, 1.2], ['#141a30', 0, 1.3]]) { c.strokeStyle = col; c.lineWidth = w; c.save(); c.translate(o, o - .4); c.beginPath(); ln([[-3.6, -13, 3.6, -13], [.2, -13, .2, -6.6], [.2, -9.8, 3, -9.8], [-2.2, -10.2, -2.2, -6.6], [-4, -6.6, 4, -6.6], ...num]); c.rect(-1.9, 2.4, 3.8, 3); c.rect(-4.4, 7, 3.6, 3.6); c.rect(.9, 7, 3.6, 3.6); c.stroke(); c.restore(); } }));
  const emb = lineSprite(7, c => { const g = c.createRadialGradient(0, 0, 0, 0, 0, 11); g.addColorStop(0, '#fff3cf'); g.addColorStop(.2, 'rgba(255,207,122,.9)'); g.addColorStop(.45, 'rgba(255,170,80,.28)'); g.addColorStop(1, 'rgba(255,150,60,0)'); c.fillStyle = g; c.fillRect(-12, -12, 24, 24); });
  return { lan, mark, emb, cens };
}
// 궁궐 마당 타일(세계 512칸, 이어짐): vr 0 = 크기가 제각각인 화강암 박석 + 연꽃 전돌, vr 1 = 가운데 어도(넓은 돌길)와 단청 띠. 세로로 이어 붙인다
function floorPalace(TP, vr) {
  const cv2 = mkc(TP, TP), c = cv2.getContext('2d', { alpha: false }), k = TP / 512, r = hrand(313 + vr * 57, 29); c.scale(k, k); c.fillStyle = '#04060d'; c.fillRect(0, 0, 512, 512); c.lineJoin = 'round'; c.lineCap = 'round';
  const tone = ['#1b233c', '#1f2841', '#242d49', '#192038', '#28314e', '#1f263f', '#232b43']; // 적·보석이 먼저 보이게 어둡게
  c.fillStyle = '#0b1420'; c.fillRect(0, 0, 512, 512);
  const slab = (X, Y, w, h, col, q) => { // 어도의 넓은 돌: 모서리가 조금씩 어긋난 네모
    const j = q.map(v => (v - .5) * 4), a = [[X + 1.4 + j[0], Y + 1.4 + j[1] * .5], [X + w - 1.4 + j[2], Y + 1.4 + j[3] * .5], [X + w - 1.4 + j[4], Y + h - 1.4 + j[5] * .5], [X + 1.4 + j[6], Y + h - 1.4 + j[7] * .5]]; stoneP(a, col);
  };
  const stoneP = (a, col) => { // 돌 한 장: 둥근 모서리, 왼쪽 위 달빛·오른쪽 아래 그늘(얕게)
    let x0 = 1e9, y0 = 1e9, x1 = -1e9, y1 = -1e9; for (const p of a) { x0 = Math.min(x0, p[0]); y0 = Math.min(y0, p[1]); x1 = Math.max(x1, p[0]); y1 = Math.max(y1, p[1]); }
    const n = a.length, path = (dx, dy) => { c.beginPath(); for (let i = 0; i < n; i++) { const p = a[(i + n - 1) % n], q = a[i], s = a[(i + 1) % n], t = Math.min(.5, 7 / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1)), v = Math.min(.5, 7 / (Math.hypot(s[0] - q[0], s[1] - q[1]) || 1)), A = [q[0] + (p[0] - q[0]) * t, q[1] + (p[1] - q[1]) * t], B = [q[0] + (s[0] - q[0]) * v, q[1] + (s[1] - q[1]) * v]; if (i) c.lineTo(A[0] + dx, A[1] + dy); else c.moveTo(A[0] + dx, A[1] + dy); c.quadraticCurveTo(q[0] + dx, q[1] + dy, B[0] + dx, B[1] + dy); } c.closePath(); };
    c.globalAlpha = .7; c.fillStyle = '#04070f'; path(1.6, 2); c.fill(); c.globalAlpha = 1; c.fillStyle = mixH(col, '#a9bcf2', .34); path(-.5, -.6); c.fill(); const g = c.createLinearGradient(x0, y0, x1, y1); g.addColorStop(0, mixH(col, '#93a8e6', .13)); g.addColorStop(.5, col); g.addColorStop(1, mixH(col, '#05070f', .26)); c.fillStyle = g; path(.5, .7); c.fill();
  };
  { // 박석: 흩어 놓은 점마다 가까운 땅을 돌 한 장으로. 512칸 둘레가 이어지게 이웃 점은 돌려 씀
    const N = 7, D = 512 / N, rs = hrand(77, 29), sd = []; for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) sd.push([(i + .5 + (rs() - .5) * .74 + (j % 2 ? .25 : -.25)) * D, (j + .5 + (rs() - .5) * .66) * D, tone[Math.floor(rs() * 7)]]);
    const all = []; for (const ox of [-512, 0, 512]) for (const oy of [-512, 0, 512]) for (const s of sd) { const X = s[0] + ox, Y = s[1] + oy; if (X > -170 && X < 682 && Y > -170 && Y < 682) all.push([X, Y, s[2]]); }
    for (const s of all) { if (s[0] < -90 || s[0] > 602 || s[1] < -90 || s[1] > 602) continue; let P = [[s[0] - 120, s[1] - 120], [s[0] + 120, s[1] - 120], [s[0] + 120, s[1] + 120], [s[0] - 120, s[1] + 120]];
      for (const o of all) { const dx = o[0] - s[0], dy = o[1] - s[1], d = Math.hypot(dx, dy); if (!d || d > 230) continue; const nx = dx / d, ny = dy / d, lim = d / 2 - 2.1, Q = []; for (let i = 0; i < P.length; i++) { const a = P[i], b = P[(i + 1) % P.length], da = (a[0] - s[0]) * nx + (a[1] - s[1]) * ny - lim, db = (b[0] - s[0]) * nx + (b[1] - s[1]) * ny - lim; if (da <= 0) Q.push(a); if (da * db < 0) { const t = da / (da - db); Q.push([a[0] + (b[0] - a[0]) * t, a[1] + (b[1] - a[1]) * t]); } } P = Q; if (P.length < 3) break; }
      if (P.length > 2) stoneP(P, s[2]); }
    const rg = hrand(19, 8); for (let n = 0; n < 150; n++) { const X = 8 + rg() * 496, Z = 8 + rg() * 496; let d1 = 1e9, d2 = 1e9; for (const o of all) { const d = Math.hypot(o[0] - X, o[1] - Z); if (d < d1) { d2 = d1; d1 = d; } else if (d < d2) d2 = d; } if (d2 - d1 > 5) continue; c.strokeStyle = rg() < .5 ? '#3f8f68' : '#2d6b5a'; c.lineWidth = 1.1; c.globalAlpha = .6; c.beginPath(); for (let i = 0; i < 4; i++) { const u = (rg() - .5) * 7; c.moveTo(X + u, Z + 2); c.quadraticCurveTo(X + u, Z - 2, X + u * 1.6, Z - 3 - rg() * 4); } c.stroke(); } } // 틈새 잔디
  for (let n = 0; n < 2600; n++) { c.globalAlpha = .05 + r() * .09; c.fillStyle = r() < .55 ? '#d6e2ff' : '#000'; const z = .7 + r() * 1.1; c.fillRect(r() * 511, r() * 511, z, z); } // 화강암 알갱이
  for (let n = 0; n < 16; n++) { let X = 30 + r() * 440, Z = 30 + r() * 440; c.globalAlpha = .22; c.strokeStyle = '#02030a'; c.lineWidth = .9; c.beginPath(); c.moveTo(X, Z); for (let i = 0; i < 4; i++) { X += (r() - .5) * 14; Z += (r() - .3) * 9; c.lineTo(X, Z); } c.stroke(); } // 금
  const line = (f, col, a) => { for (const [w, al] of [[6, .12], [2, .55], [.7, .5]]) { c.globalAlpha = al * a; c.strokeStyle = w < 1 ? '#fff' : col; c.lineWidth = w; c.beginPath(); f(); c.stroke(); } };
  const lotus = (X, Z, R, col, a) => { line(() => { for (let i = 0; i < 8; i++) { const q = i / 8 * 6.2832, p = (d, e) => [X + Math.cos(q + e) * d, Z + Math.sin(q + e) * d], s = p(R * .3, 0), m1 = p(R * .72, -.36), t2 = p(R, 0), m2 = p(R * .72, .36); c.moveTo(s[0], s[1]); c.quadraticCurveTo(m1[0], m1[1], t2[0], t2[1]); c.quadraticCurveTo(m2[0], m2[1], s[0], s[1]); } }, col, a); line(() => { for (const d of [R * .27, R * 1.14]) { c.moveTo(X + d, Z); c.arc(X, Z, d, 0, 6.2832); } }, col, a * .8); c.globalAlpha = a * .5; c.fillStyle = col; for (let i = 0; i < 8; i++) { const q = i / 8 * 6.2832 + .39; c.beginPath(); c.arc(X + Math.cos(q) * R * .9, Z + Math.sin(q) * R * .9, 2, 0, 7); c.fill(); } };
  const disc = (X, Z, R, col, a) => { c.globalAlpha = .75; c.fillStyle = '#04070f'; c.beginPath(); c.arc(X + 2, Z + 2.6, R + 3, 0, 7); c.fill(); c.globalAlpha = 1; c.fillStyle = '#4a5880'; c.beginPath(); c.arc(X - .6, Z - .8, R + 2, 0, 7); c.fill(); const g = c.createLinearGradient(X - R, Z - R, X + R, Z + R); g.addColorStop(0, '#36426a'); g.addColorStop(.5, '#28325a'); g.addColorStop(1, '#1a2140'); c.fillStyle = g; c.beginPath(); c.arc(X + .4, Z + .6, R + 1, 0, 7); c.fill(); lotus(X, Z, R * .82, col, a); }; // 연꽃을 새긴 둥근 전돌
  if (!vr) disc(256, 256, 52, TH.g2, .55);
  else {
    const x0 = 164, x1 = 348; c.globalAlpha = .55; c.fillStyle = '#000'; c.fillRect(x0 - 8, 0, 8, 512); c.fillRect(x1, 0, 12, 512); // 살짝 돋운 어도 그림자
    for (const [a, w, hs, cl] of [[x0, 50, [86, 84, 86, 85, 86, 85], 1], [x0 + 50, 84, [128, 128, 128, 128], 2], [x0 + 134, 50, [85, 86, 85, 86, 84, 86], 1]]) { let Z = 0; for (const h of hs) { slab(a, Z, w, h, mixH(tone[Math.floor(r() * 6)], '#7f93d6', cl === 2 ? .24 : .13), Array.from({ length: 8 }, () => .5 + (r() - .5) * .3)); Z += h; } }
    for (const Z of [64, 192, 320, 448]) lotus((x0 + x1) / 2, Z, 30, TH.g1, .5);
    for (const X of [x0 - 13, x1 + 13]) { c.globalAlpha = 1; hfill(c, lgr(c, X - 11, 0, X + 11, 0, '#0c3a30', '#17604c', '#0a2f28'), g => g.rect(X - 11, 0, 22, 512)); // 단청 띠
      for (const s of [-1, 1]) for (const [o, w, q] of [[11, 1.2, '#04100e'], [9.4, 1.8, '#b83428'], [7.9, .8, '#f2f4ff'], [6.6, 1.5, '#d89a2c']]) { c.globalAlpha = .82; c.fillStyle = q; c.fillRect(X + s * o - w / 2, 0, w, 512); }
      for (let i = 0; i < 8; i++) { const Z = i * 64 + 32; c.globalAlpha = .9;
        c.save(); c.beginPath(); c.rect(X - 5.8, i * 64, 11.6, 64); c.clip(); for (const [R, q] of [[25.4, '#04100e'], [24.4, '#1c4fa8'], [21.6, '#f2f4ff'], [20.6, '#d89a2c'], [17.8, '#f2f4ff'], [16.8, '#b83428'], [14, '#0f4438']]) hfill(c, q, g => g.arc(X, Z, R, 0, 7)); c.restore(); // 연꽃을 겹겹이 두른 색띠
        hfill(c, '#04100e', g => g.arc(X, Z, 11.6, 0, 7)); hfill(c, '#f2f4ff', g => g.arc(X, Z, 10.6, 0, 7)); hfill(c, '#1c4fa8', g => g.arc(X, Z, 9.7, 0, 7)); for (let n = 0; n < 8; n++) { c.save(); c.translate(X, Z); c.rotate(n * .7854); hfill(c, lgr(c, 0, -2, 0, -9.4, '#ffe0d8', '#e0483c', '#a01c22'), g => { g.moveTo(0, -1.6); g.quadraticCurveTo(-3.8, -5.6, 0, -9.4); g.quadraticCurveTo(3.8, -5.6, 0, -1.6); g.closePath(); }); c.restore(); } hfill(c, '#ffd257', g => g.arc(X, Z, 2.6, 0, 7)); // 연꽃
        for (const Y of i ? [i * 64] : [0, 512]) for (const [w, q] of [[3.9, '#04100e'], [3.2, '#f2f4ff'], [2.3, '#e0483c'], [1, '#ffd257']]) hfill(c, q, g => g.arc(X, Y, w, 0, 7)); } } // 띠와 띠 사이 꽃점
  }
  c.globalAlpha = 1; return cv2;
}
function mixH(a, b, t) { const p = h => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16)), A = p(a), B = p(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join(''); }
/* ── 그려 넣은 바닥(2026-12-28: 사막·심해·벚꽃 밤도 궁궐처럼 새로 그림). 세계 512칸 한 장을 이어 깔고, 그 위에 풍경을 드문드문 세운다. 그림만, 닿지 않음 ── */
// 이음매 없는 부드러운 얼룩: f(u, v) → [r, g, b, a] (u·v 는 0~1 주기). 크기·장과 무관해 한 번만 셈
const TEXC = {};
function softTex(c, key, N, f) { const M = N + 4; let cv2 = TEXC[key]; if (!cv2) { cv2 = TEXC[key] = mkc(M, M); const q = cv2.getContext('2d'), im = q.createImageData(M, M), d = im.data; for (let j = 0; j < M; j++) for (let i = 0; i < M; i++) { const o = f(((i - 2) / N + 1) % 1, ((j - 2) / N + 1) % 1), k = (j * M + i) * 4; d[k] = o[0]; d[k + 1] = o[1]; d[k + 2] = o[2]; d[k + 3] = o[3] * 255; } q.putImageData(im, 0, 0); } const z = 512 / N; c.imageSmoothingQuality = 'high'; c.drawImage(cv2, -2 * z, -2 * z, M * z, M * z); }
// 가장자리에 걸친 작은 그림은 맞은편에도 그려 이어지게
const wput = (c, X, Y, R, f) => { for (const a of X < R ? [0, 512] : X > 512 - R ? [0, -512] : [0]) for (const b of Y < R ? [0, 512] : Y > 512 - R ? [0, -512] : [0]) { c.save(); c.translate(X + a, Y + b); f(c); c.restore(); } };
const tileC = TP => { const cv2 = mkc(TP, TP), c = cv2.getContext('2d', { alpha: false }); c.scale(TP / 512, TP / 512); c.lineJoin = c.lineCap = 'round'; return [cv2, c]; };
const S2 = (u, v, a, b, p) => Math.sin(6.28319 * (a * u + b * v) + (p || 0)); // 0~1 주기 물결
// 모래 언덕 한 칸: 바람 쪽 비탈은 서서히 밝아지다 마루에서 뚝 꺾여 그늘(n = 언덕 줄 수, k = 잔물결 수, w = 굽이)
const dune = (u, v, n, k, w, ph) => { const p = n * v + w * S2(u, v, 1, 0, ph) + w * .5 * S2(u, v, 2, 1, ph + 1.3) + w * .22 * S2(u, v, 3, -1, ph + 3), q = p - Math.floor(p), up = Math.pow(q, 1.25), sh = q < .1 ? 1 - q / .1 : 0, rp = Math.sin(6.28319 * (k * p + .3 * S2(u, v, 4, 1))) * (.02 + .06 * q); const b = Math.max(0, Math.min(1, .17 + .62 * up - .15 * sh + rp + (q > .95 ? (q - .95) * 4.4 : 0))), m = Math.max(0, (q - .984) / .016); return b * (1 - m) + .03 * m; /* 마루가 계단처럼 안 보이게 */ };
function pebbles(c, r, n, cols) { for (let i = 0; i < n; i++) { const X = r() * 512, Y = r() * 512, z = 2 + r() * r() * 7, col = cols[Math.floor(r() * cols.length)], a = r() * 3; wput(c, X, Y, 12, g => { g.rotate(a); g.fillStyle = 'rgba(0,0,0,.42)'; g.beginPath(); g.ellipse(1.6, 2, z * 1.1, z * .8, 0, 0, 7); g.fill(); g.fillStyle = lgr(g, -z, -z, z, z, mixH(col, '#ffffff', .34), col, mixH(col, '#000000', .45)); g.beginPath(); g.ellipse(0, 0, z, z * .72, 0, 0, 7); g.fill(); }); } }

/* 신기루 사막: 달빛 도는 모래 언덕과 바람결, 반쯤 묻힌 옛 돌바닥. 풍경 = 선인장·무너진 기둥·다가가면 사라지는 오아시스 */
function floorDesert(TP, vr) {
  const [cv2, c] = tileC(TP), rb = hrand(41, 7), r = hrand(57 + vr * 31, 11); c.fillStyle = '#3a2013'; c.fillRect(0, 0, 512, 512);
  softTex(c, 'desert', 384, (u, v) => { const b = dune(u, v, 2, 9, .17, .4), h = .84 + .16 * S2(u, v, 1, 1, 2); return [(24 + 108 * b) * h, (12 + 66 * b) * h, (10 + 36 * b) * h, 1]; });
  for (let n = 0; n < 2400; n++) { c.globalAlpha = .05 + rb() * .13; c.fillStyle = rb() < .6 ? '#ffd9a0' : '#120703'; const z = .8 + rb() * 1.1; c.fillRect(rb() * 511, rb() * 511, z, z); } c.globalAlpha = 1; // 모래알
  pebbles(c, rb, 26, ['#7a4c30', '#8d6040', '#5e3a28']);
  if (vr) { // 반쯤 묻힌 해 무늬 돌바닥
    c.save(); c.translate(256, 250); c.rotate(-.14); c.globalAlpha = .55; c.fillStyle = '#0d0502'; c.beginPath(); c.arc(5, 8, 108, 0, 7); c.fill(); c.globalAlpha = 1;
    for (let k = 0; k < 2; k++) { const R0 = k ? 46 : 78, R1 = k ? 74 : 106, n = k ? 8 : 14; for (let i = 0; i < n; i++) { if (r() < .16) continue; const a0 = i / n * 6.2832 + .02, a1 = (i + 1) / n * 6.2832 - .02, v = mixH('#8a5a36', '#c08a56', r()), dx = (r() - .5) * 3, dy = (r() - .5) * 3; c.beginPath(); c.arc(dx, dy, R1, a0, a1); c.arc(dx, dy, R0, a1, a0, true); c.closePath(); c.fillStyle = lgr(c, -80, -80, 80, 80, mixH(v, '#ffe2b0', .2), v, mixH(v, '#1c0a04', .5)); c.fill(); c.strokeStyle = 'rgba(255,214,150,.4)'; c.lineWidth = 1.4; c.stroke(); if (k) { const am = (a0 + a1) / 2; c.strokeStyle = 'rgba(40,16,6,.7)'; c.lineWidth = 2.4; c.beginPath(); c.moveTo(Math.cos(am) * 52, Math.sin(am) * 52); c.lineTo(Math.cos(am) * 68, Math.sin(am) * 68); c.stroke(); } } }
    hfill(c, lgr(c, -40, -40, 40, 40, '#d9a468', '#a06a3c', '#5e3518'), g => g.arc(0, 0, 42, 0, 7)); c.strokeStyle = '#ffb14a'; c.lineCap = 'round'; for (const [w, a] of [[7, .16], [2.6, .8]]) { c.globalAlpha = a; c.lineWidth = w; c.beginPath(); c.arc(0, 0, 15, 0, 7); for (let i = 0; i < 12; i++) { const a = i / 12 * 6.2832; c.moveTo(Math.cos(a) * 21, Math.sin(a) * 21); c.lineTo(Math.cos(a) * (i % 2 ? 28 : 34), Math.sin(a) * (i % 2 ? 28 : 34)); } c.stroke(); } c.globalAlpha = 1; c.restore();
    c.save(); c.beginPath(); c.rect(120, 110, 280, 280); c.clip(); for (let i = 0; i < 9; i++) { const a = i / 9 * 6.28 + .3, X = 256 + Math.cos(a) * (84 + r() * 26), Y = 250 + Math.sin(a) * (84 + r() * 26), z = 26 + r() * 30, g = c.createRadialGradient(X, Y, 0, X, Y, z); g.addColorStop(0, 'rgba(94,54,30,.98)'); g.addColorStop(.6, 'rgba(88,50,28,.7)'); g.addColorStop(1, 'rgba(84,48,26,0)'); c.fillStyle = g; c.fillRect(X - z, Y - z, z * 2, z * 2); } c.restore(); // 덮은 모래
  } else { c.strokeStyle = '#120703'; for (let i = 0; i < 5; i++) { let X = 90 + r() * 330, Y = 90 + r() * 330, a = r() * 6; c.globalAlpha = .5; c.lineWidth = 1.8; c.beginPath(); c.moveTo(X, Y); for (let k = 0; k < 6; k++) { a += (r() - .5) * 1.1; X += Math.cos(a) * 13; Y += Math.sin(a) * 9; c.lineTo(X, Y); } c.stroke(); } c.globalAlpha = 1; }
  return cv2;
}
const gshade = (c, X, Y, w, h) => { c.fillStyle = 'rgba(0,0,0,.42)'; c.beginPath(); c.ellipse(X, Y, w, h, 0, 0, 7); c.fill(); };
function desertSet() {
  const cactus = lineSprite(34, c => { gshade(c, 5, 27, 20, 6); const P = g => { g.moveTo(0, 26); g.lineTo(0, -20); }, A = g => { g.moveTo(0, 10); g.quadraticCurveTo(-15, 11, -15, -1); g.lineTo(-15, -8); }, B = g => { g.moveTo(0, 2); g.quadraticCurveTo(14, 3, 14, -8); g.lineTo(14, -15); };
    for (const [q, d] of [['#071c14', 3], ['#1f7a54', 0], ['#3fbf7c', -5]]) { c.strokeStyle = q; for (const [f, w] of [[A, 9], [B, 8.4], [P, 13]]) { c.lineWidth = w + d; c.save(); if (d < 0) c.translate(-1.8, -.6); c.beginPath(); f(c); c.stroke(); c.restore(); } } c.strokeStyle = 'rgba(8,48,34,.75)'; c.lineWidth = 1; c.beginPath(); for (const X of [-2.8, 1.4]) { c.moveTo(X, 24); c.lineTo(X, -20); } c.stroke();
    c.strokeStyle = '#e6ffd8'; c.lineWidth = .8; c.globalAlpha = .8; c.beginPath(); for (let i = 0; i < 9; i++) { const Y = 20 - i * 5; c.moveTo(6.4, Y); c.lineTo(9.4, Y - 1.6); c.moveTo(-6.4, Y); c.lineTo(-9.4, Y - 1.6); } c.stroke(); c.globalAlpha = 1; for (const [X, Y, z] of [[0, -27, 1], [14, -21, .72], [-15, -14, .66]]) { c.save(); c.translate(X, Y); c.scale(z, z); for (let i = 0; i < 7; i++) { c.save(); c.rotate(i * .9); hfill(c, i % 2 ? '#ff6aa8' : '#ff9ac6', g => g.ellipse(0, -4, 2.6, 4.6, 0, 0, 7)); c.restore(); } hfill(c, '#ffe27a', g => g.arc(0, 0, 2.4, 0, 7)); c.restore(); } });
  const ruin = lineSprite(36, c => { gshade(c, 7, 28, 24, 8); const st = (pts, a, b) => { c.beginPath(); pts.forEach((q, i) => i ? c.lineTo(q[0], q[1]) : c.moveTo(q[0], q[1])); c.closePath(); c.strokeStyle = '#1c0b04'; c.lineWidth = 2; c.stroke(); c.fillStyle = lgr(c, -16, 0, 16, 0, a, b, '#4a2814'); c.fill(); };
    st([[-18, 29], [18, 29], [18, 21], [-18, 21]], '#e2b27c', '#a8703e'); st([[-15, 21], [15, 21], [13, 16], [-13, 16]], '#d29f68', '#96602f'); st([[-11, 16], [11, 16], [11, -13], [7, -19], [3, -14], [-2, -24], [-7, -17], [-11, -21]], '#eec08a', '#b47c46'); c.strokeStyle = 'rgba(60,28,10,.6)'; c.lineWidth = 1.6; c.beginPath(); for (const X of [-6.4, -1.4, 3.6]) { c.moveTo(X, 15); c.lineTo(X, X < 0 ? -15 : -12); } c.stroke(); c.strokeStyle = '#ffb14a'; for (const [w, a] of [[5, .25], [1.6, .95]]) { c.globalAlpha = a; c.lineWidth = w; c.beginPath(); c.arc(0, 1, 4.4, 0, 7); for (let i = 0; i < 8; i++) { const q = i * .785; c.moveTo(Math.cos(q) * 6.4, 1 + Math.sin(q) * 6.4); c.lineTo(Math.cos(q) * 8.6, 1 + Math.sin(q) * 8.6); } c.stroke(); } c.globalAlpha = 1; st([[20, 30], [31, 27], [30, 19], [21, 20]], '#d9a670', '#94602f'); hfill(c, 'rgba(110,64,34,.95)', g => { g.moveTo(-26, 31); g.quadraticCurveTo(-14, 22, 0, 28); g.quadraticCurveTo(14, 24, 34, 31); g.quadraticCurveTo(4, 38, -26, 31); }); });
  const oasis = lineSprite(74, c => { hfill(c, rgr(c, 0, 22, 6, 0, 22, 66, 'rgba(120,255,232,.4)', 'rgba(60,220,200,.14)', 'rgba(60,220,200,0)'), g => g.ellipse(0, 22, 66, 40, 0, 0, 7)); hfill(c, '#2c5a34', g => g.ellipse(0, 25, 50, 20, 0, 0, 7)); hfill(c, '#4f9a52', g => g.ellipse(-1, 23, 47, 18, 0, 0, 7)); hfill(c, lgr(c, 0, 8, 0, 40, '#0b4f6e', '#1fa8b4', '#8ff7ea'), g => g.ellipse(0, 24, 40, 14, 0, 0, 7)); c.strokeStyle = 'rgba(255,255,255,.75)'; c.lineWidth = 1.4; c.beginPath(); for (const [X, Y, w] of [[-16, 20, 9], [8, 27, 12], [14, 18, 6], [-6, 32, 8]]) { c.moveTo(X - w, Y); c.quadraticCurveTo(X, Y - 2, X + w, Y); } c.stroke();
    const palm = (X, Y, h, b, z) => { c.strokeStyle = '#2a1408'; c.lineWidth = 7 * z; const T = [X + b, Y - h]; c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + b * .1, Y - h * .6, T[0], T[1]); c.stroke(); c.strokeStyle = '#a8703e'; c.lineWidth = 4.6 * z; c.stroke(); c.strokeStyle = 'rgba(60,28,10,.7)'; c.lineWidth = 1.2; c.setLineDash([1.4, 4]); c.stroke(); c.setLineDash([]); for (const [a, l] of [[-2.9, 30], [-2.45, 33], [-1.9, 30], [-1.25, 30], [-.7, 33], [-.24, 30], [.25, 22], [2.9, 22]]) { const x1 = T[0] + Math.cos(a) * l * z, y1 = T[1] + Math.sin(a) * l * z * .8 + 10 * z, mx = T[0] + Math.cos(a) * l * .55 * z, my = T[1] + Math.sin(a) * l * .8 * z - 5 * z; for (const [q, w] of [['#0c3320', 8], ['#2f9a5a', 5.2], ['#8ff0a0', 1.3]]) { c.strokeStyle = q; c.lineWidth = w * z; c.beginPath(); c.moveTo(T[0], T[1]); c.quadraticCurveTo(mx, my, x1, y1); c.stroke(); } } for (const [p, q] of [[-3, 3], [3, 4], [0, 6]]) { hfill(c, '#3a1c0a', g => g.arc(T[0] + p * z, T[1] + q * z, 3.6 * z, 0, 7)); hfill(c, '#b9753a', g => g.arc(T[0] + p * z - .7, T[1] + q * z - .7, 2.3 * z, 0, 7)); } }; palm(-30, 20, 52, -8, 1); palm(29, 17, 40, 10, .82); });
  return { a: [cactus, ruin, cactus, oasis], far: 3 };
}

/* 심해 네온: 물결 빛그물이 비친 모래 바닥, 조개·불가사리. 풍경 = 산호·관산호·흔들리는 미역·떠다니는 해파리 */
function floorDeep(TP, vr) {
  const [cv2, c] = tileC(TP), rb = hrand(23, 9), r = hrand(71 + vr * 17, 3); c.fillStyle = '#04202c'; c.fillRect(0, 0, 512, 512);
  softTex(c, 'deep', 384, (u, v) => { const b = dune(u, v, 3, 5, .13, 2.1), h = .8 + .2 * S2(u, v, 1, -1, .6); return [(3 + 16 * b) * h, (18 + 70 * b) * h, (32 + 72 * b) * h, 1]; });
  softTex(c, 'deepL', 176, (u, v) => { // 빛그물(이음매 없는 물결 겹침)
    const px = u * 6.28319 - 250, py = v * 6.28319 - 250; let ix = px, iy = py, q = 1; for (let n = 0; n < 5; n++) { const t = 2.4 * (1 - 3.5 / (n + 1)), nx = px + Math.cos(t - ix) + Math.sin(t + iy), ny = py + Math.sin(t - iy) + Math.cos(t + ix); ix = nx; iy = ny; q += 1 / Math.hypot(px / (Math.sin(ix + t) / .005), py / (Math.cos(iy + t) / .005)); } q = 1.17 - Math.pow(q / 5, 1.4); const e = Math.min(1, Math.pow(Math.abs(q), 8)); return [110, 255, 236, e * .34]; });
  for (let n = 0; n < 1700; n++) { c.globalAlpha = .05 + rb() * .12; c.fillStyle = rb() < .55 ? '#bffcff' : '#000a10'; const z = .8 + rb(); c.fillRect(rb() * 511, rb() * 511, z, z); } c.globalAlpha = 1; pebbles(c, rb, 24, ['#1f5563', '#2b6a72', '#173f50']);
  const shell = (g, z, col) => { hfill(g, 'rgba(0,0,0,.4)', q => q.ellipse(1.5, 2.4, z, z * .8, 0, 0, 7)); hfill(g, lgr(g, 0, -z, 0, z, '#fff4ee', col, mixH(col, '#2a0c2a', .4)), q => { q.moveTo(-z * .3, z * .7); q.quadraticCurveTo(-z * 1.25, 0, -z * .8, -z * .6); q.quadraticCurveTo(0, -z * 1.15, z * .8, -z * .6); q.quadraticCurveTo(z * 1.25, 0, z * .3, z * .7); q.closePath(); }); g.strokeStyle = 'rgba(90,30,70,.6)'; g.lineWidth = z * .11; g.beginPath(); for (const a of [-.95, -.48, 0, .48, .95]) { g.moveTo(0, z * .62); g.lineTo(Math.sin(a) * z * .95, z * .1 - Math.cos(a) * z * .92); } g.stroke(); };
  const star = (g, z, col) => { const P = q => { for (let i = 0; i <= 10; i++) { const a = -1.571 + i * .6283, d = i % 2 ? z * .46 : z; q[i ? 'lineTo' : 'moveTo'](Math.cos(a) * d, Math.sin(a) * d); } q.closePath(); }; g.lineJoin = 'round'; g.save(); g.translate(1.4, 2.4); g.fillStyle = g.strokeStyle = 'rgba(0,0,0,.4)'; g.lineWidth = z * .4; g.beginPath(); P(g); g.fill(); g.stroke(); g.restore(); g.fillStyle = g.strokeStyle = col; g.beginPath(); P(g); g.fill(); g.stroke(); g.strokeStyle = mixH(col, '#ffffff', .5); g.lineWidth = z * .1; g.setLineDash([.1, z * .22]); g.beginPath(); for (let i = 0; i < 5; i++) { const a = -1.571 + i * 1.2566; g.moveTo(0, 0); g.lineTo(Math.cos(a) * z, Math.sin(a) * z); } g.stroke(); g.setLineDash([]); };
  for (let i = 0; i < 7; i++) { const X = 60 + r() * 392, Y = 60 + r() * 392, a = r() * 6.28, z = 6 + r() * 5, k = Math.floor(r() * 4); c.save(); c.translate(X, Y); c.rotate(a); if (i % 3 === 2) star(c, z * 1.25, ['#93605a', '#7f5a78', '#96794f', '#62609a'][k]); else shell(c, z, ['#f0a0b8', '#e8c49a', '#b8a4e8', '#f0b48a'][k]); c.restore(); }
  if (vr) { // 바위 무더기와 말미잘 불빛
    for (const [X, Y, z] of [[214, 262, 44], [282, 246, 52], [256, 300, 36], [322, 292, 26], [178, 304, 22]]) { hfill(c, 'rgba(0,6,12,.55)', g => g.ellipse(X + 7, Y + 10, z * 1.06, z * .8, 0, 0, 7)); hfill(c, lgr(c, X - z, Y - z, X + z, Y + z * .8, '#3f8796', '#1d5566', '#0a2836'), g => { for (let i = 0; i <= 9; i++) { const a = i / 9 * 6.2832, d = z * (.9 + .12 * Math.sin(i * 2.7 + X)); g[i ? 'lineTo' : 'moveTo'](X + Math.cos(a) * d, Y + Math.sin(a) * d * .8); } g.closePath(); }); hfill(c, 'rgba(150,246,236,.18)', g => g.ellipse(X - z * .24, Y - z * .3, z * .46, z * .24, -.4, 0, 7)); }
    for (const [X, Y, q] of [[232, 214, '#ff6ab8'], [306, 208, '#5affd8'], [262, 274, '#ffb45a'], [196, 284, '#8a8cff']]) { hfill(c, rgr(c, X, Y, 0, X, Y, 30, hexA(q, .5), hexA(q, .14), hexA(q, 0)), g => g.arc(X, Y, 30, 0, 7)); for (let i = 0; i < 15; i++) { const a = -3.1 + i / 14 * 3.1, l = 12 + (i % 3) * 3; c.strokeStyle = mixH(q, '#0a2836', .3); c.lineWidth = 3.4; c.beginPath(); c.moveTo(X + Math.cos(a) * 4, Y + 4); c.quadraticCurveTo(X + Math.cos(a) * l * .5, Y - 4 + Math.sin(a) * l * .3, X + Math.cos(a) * l, Y + Math.sin(a) * l * .8); c.stroke(); hfill(c, mixH(q, '#ffffff', .6), g => g.arc(X + Math.cos(a) * l, Y + Math.sin(a) * l * .8, 2.1, 0, 7)); } } }
  return cv2;
}
function deepSet() {
  const coral = (c1, c2, c3) => lineSprite(46, c => { gshade(c, 5, 36, 26, 7); hfill(c, rgr(c, 0, 4, 4, 0, 4, 46, hexA(c2, .4), hexA(c2, .1), hexA(c2, 0)), g => g.arc(0, 4, 46, 0, 7)); const seg = [], go = (X, Y, a, l, w, n) => { const x1 = X + Math.cos(a) * l, y1 = Y + Math.sin(a) * l; seg.push([X, Y, x1, y1, w]); if (!n) return; for (const d of n > 2 ? [-.62, .04, .6] : [-.42, .46]) go(x1, y1, a + d, l * .76, w * .72, n - 1); }; go(0, 36, -1.571, 21, 9, 3); for (const [q, d, o] of [['#0a0418', 3, 0], [c1, 0, 0], [c2, -.45, -.7]]) { c.strokeStyle = q; for (const s of seg) { c.lineWidth = d < 0 ? s[4] * .5 : s[4] + d; c.beginPath(); c.moveTo(s[0] + o, s[1] + o); c.lineTo(s[2] + o, s[3] + o); c.stroke(); } } for (const s of seg) if (s[4] < 4) hfill(c, c3, g => g.arc(s[2], s[3], 2, 0, 7)); });
  const tube = lineSprite(38, c => { gshade(c, 4, 29, 26, 7); for (const [X, h, w, q] of [[-15, 30, 9, '#7a4cff'], [13, 38, 10, '#5a6cff'], [-3, 48, 11, '#9a5cff'], [22, 22, 8, '#7a4cff'], [-24, 18, 7, '#5a6cff']]) { const y0 = 30, y1 = y0 - h; hfill(c, '#0b0626', g => { g.moveTo(X - w * .8 - 1.6, y0 + 1); g.lineTo(X - w - 1.6, y1); g.ellipse(X, y1, w + 1.8, w * .5 + 1.8, 0, Math.PI, 0); g.lineTo(X + w * .8 + 1.6, y0 + 1); g.closePath(); }); hfill(c, lgr(c, X - w, 0, X + w, 0, mixH(q, '#ffffff', .4), q, '#23125e'), g => { g.moveTo(X - w * .8, y0); g.lineTo(X - w, y1); g.lineTo(X + w, y1); g.lineTo(X + w * .8, y0); g.quadraticCurveTo(X, y0 + 3, X - w * .8, y0); }); hfill(c, '#d8f7ff', g => g.ellipse(X, y1, w, w * .46, 0, 0, 7)); hfill(c, rgr(c, X, y1 + 1, 0, X, y1, w * .8, '#0a1c4a', '#1e6cff', '#5af0ff'), g => g.ellipse(X, y1 + .6, w * .72, w * .3, 0, 0, 7)); } });
  const kelp = lineSprite(70, c => { gshade(c, 3, 2, 20, 5); for (const [X, h, b, q] of [[-9, 46, -9, '#0f7a62'], [9, 54, 8, '#128a6a'], [0, 64, 2, '#1fb48a']]) { const P = t => [X + b * t * t * 1.6 + Math.sin(t * 7 + X) * 5 * t, -h * t]; c.strokeStyle = '#03231c'; c.lineWidth = 5; c.beginPath(); for (let i = 0; i <= 14; i++) { const p = P(i / 14); c[i ? 'lineTo' : 'moveTo'](p[0], p[1]); } c.stroke(); c.strokeStyle = q; c.lineWidth = 2.8; c.stroke(); for (let i = 1; i < 13; i++) { const p = P(i / 13), s = i % 2 ? 1 : -1, L = 15 - i * .55; c.save(); c.translate(p[0], p[1]); c.rotate(s > 0 ? -.55 : 3.69); const F = g => { g.moveTo(0, 0); g.quadraticCurveTo(L * .5, -5, L, 0); g.quadraticCurveTo(L * .5, 4.6, 0, 0); }; c.strokeStyle = '#03231c'; c.lineWidth = 2; c.beginPath(); F(c); c.stroke(); hfill(c, lgr(c, 0, 0, L, 0, q, mixH(q, '#a8ffd8', .5)), F); c.restore(); } } });
  const jelly = lineSprite(34, c => { hfill(c, rgr(c, 0, -6, 2, 0, -4, 34, 'rgba(150,232,255,.4)', 'rgba(90,190,235,.14)', 'rgba(90,190,235,0)'), g => g.arc(0, -4, 34, 0, 7)); c.lineWidth = 1.8; for (let i = 0; i < 7; i++) { const X = -12 + i * 4; c.strokeStyle = i % 2 ? 'rgba(226,248,255,.7)' : 'rgba(140,214,244,.7)'; c.beginPath(); c.moveTo(X, 0); c.bezierCurveTo(X + 5, 9, X - 6, 16, X + 2, 24 + (i % 3) * 3); c.stroke(); } hfill(c, lgr(c, 0, -22, 0, 3, 'rgba(246,255,255,.88)', 'rgba(168,224,244,.7)', 'rgba(96,168,214,.45)'), g => { g.moveTo(-17, 0); g.bezierCurveTo(-18, -28, 18, -28, 17, 0); for (let i = 0; i < 4; i++) g.quadraticCurveTo(12.75 - i * 8.5, 5, 8.5 - i * 8.5, 0); g.closePath(); }); c.strokeStyle = 'rgba(255,255,255,.85)'; c.lineWidth = 1.4; c.beginPath(); c.arc(-1, -5, 11.5, -2.7, -1.7); c.stroke(); for (const s of [-1, 1]) hfill(c, 'rgba(255,255,255,.45)', g => g.ellipse(s * 4.6, -9, 3, 4, 0, 0, 7)); });
  return { a: [coral('#c8246a', '#ff5fa8', '#ffe0ef'), kelp, tube, coral('#d8661a', '#ffa04a', '#fff0c8'), jelly], sway: 1, fly: 4 };
}

/* 벚꽃 밤: 달빛 풀밭에 꽃잎이 쌓이고, 웅덩이에 달이 비침. 풍경 = 벚나무·진달래 덤불 */
const PETAL = (g, z) => { g.moveTo(0, z); g.bezierCurveTo(-z * .95, z * .3, -z * .8, -z * .8, -z * .22, -z); g.lineTo(0, -z * .7); g.lineTo(z * .22, -z); g.bezierCurveTo(z * .8, -z * .8, z * .95, z * .3, 0, z); g.closePath(); };
function floorSakura(TP, vr) {
  const [cv2, c] = tileC(TP), rb = hrand(61, 13), r = hrand(83 + vr * 29, 5); c.fillStyle = '#10202a'; c.fillRect(0, 0, 512, 512);
  softTex(c, 'sakura', 96, (u, v) => { const s = Math.max(0, Math.min(1, .5 + .32 * S2(u, v, 1, 1, 2) + .22 * S2(u, v, -2, 1, 1) + .16 * S2(u, v, 1, 3, 3))); return [27 + 12 * s, 24 + 46 * s, 46 + 22 * s, 1]; });
  for (let n = 0; n < 5200; n++) { const X = rb() * 512, Y = (n / 5200 * 512 + rb() * 14) % 512, l = 5 + rb() * 7, b = (rb() - .5) * 6, q = rb(); c.globalAlpha = .3 + rb() * .4; c.strokeStyle = q < .34 ? '#120f26' : q < .7 ? '#28524e' : q < .95 ? '#3a6f60' : '#79b494'; c.lineWidth = 1.1 + rb(); const d = g => { g.beginPath(); g.moveTo(0, 0); g.quadraticCurveTo(b * .3, -l * .6, b, -l); g.stroke(); }; if (X < 8 || X > 504 || Y < 12 || Y > 504) wput(c, X, Y, 12, d); else { c.beginPath(); c.moveTo(X, Y); c.quadraticCurveTo(X + b * .3, Y - l * .6, X + b, Y - l); c.stroke(); } } c.globalAlpha = 1; // 풀잎
  if (vr) { // 달이 비친 웅덩이
    const E = (o) => g => { for (let i = 0; i <= 28; i++) { const a = i / 28 * 6.2832, d = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5); g[i ? 'lineTo' : 'moveTo'](256 + Math.cos(a) * (112 + o) * d, 256 + Math.sin(a) * (70 + o * .8) * d); } g.closePath(); };
    hfill(c, 'rgba(3,8,14,.75)', E(9)); for (let i = 0; i < 26; i++) { const a = i / 26 * 6.2832 + (r() - .5) * .1, d = 1 + .07 * Math.sin(a * 3 + 1) + .05 * Math.sin(a * 5), X = 256 + Math.cos(a) * 119 * d, Y = 256 + Math.sin(a) * 76 * d, z = 9 + r() * 7, col = mixH('#46556e', '#73839e', r()); hfill(c, 'rgba(0,0,0,.45)', g => g.ellipse(X + 1.6, Y + 3, z, z * .72, 0, 0, 7)); hfill(c, lgr(c, X - z, Y - z, X + z, Y + z, mixH(col, '#ffffff', .4), col, mixH(col, '#0a1020', .55)), g => g.ellipse(X, Y, z, z * .72, r() * 3, 0, 7)); }
    hfill(c, lgr(c, 0, 186, 0, 326, '#0b1838', '#1b3a70', '#2f5c96'), E(-3)); c.save(); c.beginPath(); E(-3)(c); c.clip(); hfill(c, rgr(c, 286, 240, 4, 286, 240, 60, 'rgba(255,248,214,.55)', 'rgba(255,240,200,.14)', 'rgba(255,240,200,0)'), g => g.arc(286, 240, 60, 0, 7)); hfill(c, '#fff6d6', g => g.ellipse(286, 240, 21, 17, 0, 0, 7)); hfill(c, 'rgba(214,190,150,.5)', g => { g.arc(280, 236, 4, 0, 7); g.closePath(); g.moveTo(296, 246); g.arc(292, 246, 3.4, 0, 7); }); c.strokeStyle = '#1b3a70'; c.lineWidth = 2; c.beginPath(); for (const [Y, w] of [[246, 22], [251, 17]]) { c.moveTo(286 - w, Y); c.quadraticCurveTo(286, Y + 2, 286 + w, Y); } c.stroke(); c.strokeStyle = 'rgba(255,246,214,.6)'; c.lineWidth = 1.8; c.beginPath(); for (let i = 0; i < 6; i++) { const w = 17 - i * 2 + r() * 5, Y = 266 + i * 8; c.moveTo(286 - w + r() * 6, Y); c.lineTo(286 + w - r() * 6, Y); } c.stroke(); c.strokeStyle = 'rgba(170,206,255,.3)'; c.lineWidth = 1.4; c.beginPath(); for (let i = 0; i < 12; i++) { const X = 160 + r() * 190, Y = 200 + r() * 112, w = 8 + r() * 12; c.moveTo(X - w, Y); c.quadraticCurveTo(X, Y - 2, X + w, Y); } c.stroke(); c.restore(); }
  for (let i = 0; i < 12; i++) { const X = 40 + r() * 432, Y = 40 + r() * 432; if (vr && Math.hypot((X - 256) / 130, (Y - 256) / 92) < 1.1) continue; const q = r() < .5 ? '#ffffff' : '#ffe27a'; for (let k = 0; k < 5; k++) hfill(c, q === '#ffffff' ? '#e6ecff' : '#ffd23f', g => g.arc(X + Math.cos(k * 1.257) * 2.5, Y + Math.sin(k * 1.257) * 2.5, 1.8, 0, 7)); hfill(c, q === '#ffffff' ? '#ffd23f' : '#c8781a', g => g.arc(X, Y, 1.3, 0, 7)); } // 들꽃
  const drift = Array.from({ length: 9 }, () => [rb() * 512, rb() * 512]); for (let n = 0; n < 330; n++) { const D = drift[n % 9], t = rb() * 6.28, d = Math.sqrt(rb()) * (n % 4 ? 62 : 250), X = ((D[0] + Math.cos(t) * d) % 512 + 512) % 512, Y = ((D[1] + Math.sin(t) * d * .62) % 512 + 512) % 512, z = 2.3 + rb() * 2, a = rb() * 6.28, q = rb(); wput(c, X, Y, 6, g => { g.globalAlpha = .7; g.rotate(a); g.fillStyle = 'rgba(0,0,0,.35)'; g.beginPath(); g.ellipse(1, 1.2, z * .8, z * .9, 0, 0, 7); g.fill(); g.fillStyle = q < .35 ? '#ffd9ea' : q < .75 ? '#f7a5cb' : '#d46aa2'; g.beginPath(); PETAL(g, z); g.fill(); }); } // 쌓인 꽃잎
  return cv2;
}
function sakuraSet() {
  const tree = lineSprite(92, c => { const r = hrand(5, 77); c.save(); c.translate(0, 70); c.scale(1, .34); hfill(c, rgr(c, 6, 6, 8, 6, 6, 66, 'rgba(0,0,0,.6)', 'rgba(0,0,0,.4)', 'rgba(0,0,0,0)'), g => g.arc(6, 6, 66, 0, 7)); c.restore();
    for (let i = 0; i < 60; i++) { const a = r() * 6.28, d = 20 + Math.sqrt(r()) * 56, X = Math.cos(a) * d, Y = 72 + Math.sin(a) * d * .3; c.save(); c.translate(X, Y); c.rotate(r() * 6); hfill(c, r() < .5 ? '#f7a5cb' : '#ffd9ea', g => PETAL(g, 2.6)); c.restore(); }
    const br = [[0, 74, 3, 40, 0, 6, 15], [1, 34, -14, 14, -34, -8, 8.5], [1, 28, 16, 10, 38, -14, 8], [0, 16, -4, -8, -10, -34, 7]]; for (const [q, e, o] of [['#170a18', 4, 0], ['#5a3448', 0, 0], ['#a06a80', -.6, -1.8]]) { c.strokeStyle = q; for (const [a, b, m, n, p, s, w] of br) { c.lineWidth = e < 0 ? w * .24 : w + e; c.beginPath(); c.moveTo(a + o, b); c.quadraticCurveTo(m + o, n, p + o, s); c.stroke(); } } hfill(c, '#170a18', g => { g.moveTo(-15, 77); g.quadraticCurveTo(-7, 70, -6, 60); g.lineTo(7, 60); g.quadraticCurveTo(8, 70, 17, 77); g.closePath(); }); hfill(c, '#5a3448', g => { g.moveTo(-11, 75); g.quadraticCurveTo(-5, 69, -4.4, 58); g.lineTo(5, 58); g.quadraticCurveTo(6, 69, 13, 75); g.closePath(); });
    const pf = Array.from({ length: 34 }, () => { const a = r() * 6.28, d = Math.sqrt(r()); return [Math.cos(a) * d * 58, -30 + Math.sin(a) * d * 34, 15 + r() * 11]; }).sort((p, q) => q[1] - p[1]); for (const [X, Y, z] of pf) hfill(c, '#3a1036', g => g.arc(X, Y, z + 2.4, 0, 7)); for (const [X, Y, z] of pf) hfill(c, rgr(c, X - z * .3, Y - z * .45, z * .1, X, Y, z, '#f4a9cc', '#c9609a', '#863069'), g => g.arc(X, Y, z, 0, 7));
    for (let i = 0; i < 210; i++) { const p = pf[Math.floor(r() * pf.length)], a = r() * 6.28, d = Math.sqrt(r()) * p[2] * .92, X = p[0] + Math.cos(a) * d, Y = p[1] + Math.sin(a) * d - 2, z = 1.7 + r() * 1.5, up = Math.max(0, Math.min(1, (-Y + 4) / 62)); c.globalAlpha = .55 + .45 * up; c.fillStyle = up > .5 ? (r() < .5 ? '#ffffff' : '#ffe0ef') : r() < .5 ? '#ffc2dd' : '#ee8fbd'; for (let k = 0; k < 5; k++) { c.beginPath(); c.arc(X + Math.cos(k * 1.257) * z * .72, Y + Math.sin(k * 1.257) * z * .72, z * .58, 0, 7); c.fill(); } c.fillStyle = '#e0487e'; c.beginPath(); c.arc(X, Y, z * .3, 0, 7); c.fill(); } c.globalAlpha = 1; });
  const bush = lineSprite(34, c => { const r = hrand(9, 31); gshade(c, 4, 19, 28, 8); const pf = [[-16, 8, 12], [16, 8, 12], [0, 4, 15], [-8, 12, 11], [9, 13, 11]]; for (const [X, Y, z] of pf) hfill(c, '#081418', g => g.arc(X, Y, z + 1.8, 0, 7)); for (const [X, Y, z] of pf) hfill(c, rgr(c, X - z * .3, Y - z * .5, 1, X, Y, z, '#4f9a78', '#266050', '#123430'), g => g.arc(X, Y, z, 0, 7)); for (let i = 0; i < 26; i++) { const p = pf[Math.floor(r() * 5)], a = r() * 6.28, d = Math.sqrt(r()) * p[2] * .85, X = p[0] + Math.cos(a) * d, Y = p[1] + Math.sin(a) * d - 1.5; for (let k = 0; k < 5; k++) hfill(c, i % 3 ? '#e84f9a' : '#ff8cc0', g => g.ellipse(X + Math.cos(k * 1.257) * 2, Y + Math.sin(k * 1.257) * 2, 1.8, 1.5, k * 1.257, 0, 7)); hfill(c, '#ffe9a0', g => g.arc(X, Y, .9, 0, 7)); } });
  return { a: [tree, bush, tree, bush, bush], tall: [0, 2] };
}
const petalPic = () => ['#ffd9ea', '#f590c0'].map(q => lineSprite(6, c => { hfill(c, 'rgba(60,8,40,.5)', g => PETAL(g, 6)); hfill(c, lgr(c, 0, -5, 0, 5, '#ffffff', q, mixH(q, '#a02a6a', .3)), g => PETAL(g, 4.9)); }));
const bubblePic = () => lineSprite(7, c => { hfill(c, rgr(c, 1.4, 1.6, .4, 0, 0, 6, 'rgba(170,255,250,.05)', 'rgba(150,250,250,.12)', 'rgba(200,255,255,.62)'), g => g.arc(0, 0, 5.8, 0, 7)); c.strokeStyle = 'rgba(210,255,255,.85)'; c.lineWidth = .8; c.beginPath(); c.arc(0, 0, 5.8, 0, 7); c.stroke(); hfill(c, 'rgba(255,255,255,.95)', g => g.ellipse(-2.4, -2.6, 1.5, 1, -.8, 0, 7)); });
const FLOOR = { palace: [floorPalace, palaceSet], desert: [floorDesert, desertSet], deep: [floorDeep, deepSet], sakura: [floorSakura, sakuraSet] };
function drawBg(S) {
  const W = cv.width, H = cv.height;
  if (!BGT || BGT.res !== RES || BGT.th !== THK) {
    BGT = { res: RES, th: THK, bl: [blobSprite(TH.g1, 64), blobSprite(TH.g2, 64), blobSprite(C.pu, 64)] };
    STARS = []; for (let i = 0; i < 110; i++) STARS.push([Math.random(), Math.random(), .6 + Math.random() * 1.4, 0, 0, Math.floor(Math.random() * 3) + (Math.random() < .12 ? 3 : 0)]);
  }
  { // 바닥 타일: 화면 배율로 구운 한 장을 정수 자리에 그대로 반복(처치 순간 확대 중에만 늘려 찍음)
    const TP = Math.ceil(512 * lay.s * lay.dpr); if (!BGT.tile || BGT.tp !== TP || BGT.zb !== VZ_B) { BGT.zb = VZ_B; const TZ = Math.ceil(512 * lay.s * lay.dpr * VZ_B), FL = FLOOR[TH.fl], FT2 = FL ? FL[0] : floorTile, me = BGT; me.tile = [FT2(TP, 0), FT2(TP, 1)]; me.tp = TP; if (FL) me.ps = FL[1]();
      me.tz = TZ === TP ? me.tile : null; me.bz = () => { const z = me.tz || []; z.push(FT2(TZ, z.length)); me.tz = z; }; if (!me.tz) for (const w of [1200, 1700]) setTimeout(() => { if (BGT === me && me.tp === TP && (me.tz || []).length < 2) me.bz(); }, w); } /* 보스전 배율용 타일은 첫 화면이 뜬 뒤 한 장씩 구움(시작이 안 멈칫하게) */ if (ZM === VZ_B) while (!BGT.tz || BGT.tz.length < 2) BGT.bz(); const tls = ZM === VZ_B ? BGT.tz : BGT.tile, one = ZM === 1 || ZM === VZ_B;
    const hw = W / 2 / S, hh = H / 2 / S, z = Math.ceil(512 * S) + 1;
    for (let i = Math.floor((G.cx - hw) / 512); i * 512 < G.cx + hw; i++) for (let j = Math.floor((G.cy - hh) / 512); j * 512 < G.cy + hh; j++) { const X = Math.round((i * 512 - G.cx) * S + W / 2), Y = Math.round((j * 512 - G.cy) * S + H / 2); const tl = tls[(TH.fl === 'palace' || TH.row ? i : i + j) & 1]; if (one) x.drawImage(tl, X, Y); else x.drawImage(tl, X, Y, z, z); }
  }
  const PX = V && V.rm ? 0 : .35; // 움직임 줄이기: 시차 층 고정
  // 먼 층: 별(0.35배) — 밝기 3단계·색 2가지로 묶어 경로 6번만 채움(별마다 스타일 바꾸면 느림)
  if (!TH.fl) for (let k = 0; k < 6; k++) { x.globalAlpha = [.25, .45, .7][k % 3]; x.fillStyle = k < 3 ? '#cfe9ff' : TH.g1; x.beginPath(); for (const st of STARS) { if (st[5] !== k) continue; const sx = ((st[0] * W - G.cx * PX * S) % W + W) % W, sy = ((st[1] * H - G.cy * PX * S) % H + H) % H, z = st[2] * S * .8; x.rect(sx, sy, z, z); } x.fill(); }
  if (!TH.fl) { // 먼 층 2: 큰 윤곽 도형(0.6배) — 색마다 경로 한 번
    const P = V && V.rm ? 0 : .6, cs = 380, ox = G.cx * P, oy = G.cy * P, hw = lay.vw / 2 / VZ() + 160, hh = lay.vh / 2 / VZ() + 160; x.lineWidth = Math.max(1, 1.1 * S);
    for (let k = 0; k < 2; k++) { x.strokeStyle = k ? TH.g2 : TH.g1; x.globalAlpha = k ? .2 : .22; x.beginPath();
      for (let i = Math.floor((ox - hw) / cs); i <= Math.floor((ox + hw) / cs); i++) for (let j = Math.floor((oy - hh) / cs); j <= Math.floor((oy + hh) / cs); j++) {
        const c = farCell(i, j); if (!c || c[3] !== k) continue; const X = (i * cs + c[0] - ox) * S + W / 2, Y = (j * cs + c[1] - oy) * S + H / 2;
        for (const m of c[2] > 135 ? [1, .62] : [1]) { const R = c[2] * S * m; for (let q = 0; q <= c[4]; q++) { const a = c[5] + q / c[4] * 6.2832, px = X + Math.cos(a) * R, py = Y + Math.sin(a) * R; if (q) x.lineTo(px, py); else x.moveTo(px, py); } }
      }
      x.stroke(); }
    x.globalAlpha = 1;
  }
  // 루미 주변 빛 웅덩이(미리 그린 그림 1장, 스킨 색)
  // 화면 크기 그대로 미리 그려 1:1 로 찍는다(늘려 찍으면 소프트웨어 그리기에서 3배 느림)
  { const pn = Math.round(150 * S) * 2; if (!BGT.pool || BGT.poolC !== SKC[1] || BGT.pool.width !== pn) { BGT.pool = poolSprite(SKC[1], pn); BGT.poolC = SKC[1]; }
    if (TH.fl) x.globalAlpha = .62; if (G.mode !== 'dying' || G.dead > .9) x.drawImage(BGT.pool, Math.round((G.px - G.cx) * S + W / 2 - pn / 2), Math.round((G.py - G.cy) * S + H / 2 - pn / 2)); x.globalAlpha = 1; } // 더하기('lighter') 합성은 세로폰에서 프레임 +0.7ms 라 보통 합성 유지(반투명이라 바닥 결·이음매는 빛 속에서도 보임)
  const x0 = G.cx - lay.vw / 2 / VZ(), y0 = G.cy - lay.vh / 2 / VZ(), x1 = x0 + lay.vw / VZ(), y1 = y0 + lay.vh / VZ(), T = 512;
  const i0 = Math.floor((x0 - 130) / T), i1 = Math.floor((x1 + 130) / T), j0 = Math.floor((y0 - 130) / T), j1 = Math.floor((y1 + 130) / T);
  const SX = wx => (wx - G.cx) * S + W / 2, SY = wy => (wy - G.cy) * S + H / 2;
  // 네온 얼룩(바닥에 번진 빛)
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const b of bgCell(i, j).bl) { x.globalAlpha = TH.fl ? .5 : .9; spr(BGT.bl[b[2]], i * T + b[0], j * T + b[1], S, b[3]); }
  // 밝은 판·나사
  if (!TH.fl) for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) {
    const c = bgCell(i, j), bx = i * T, by = j * T;
    for (const q of c.lit) { const X = SX(bx + q[0] + 3), Y = SY(by + q[1] + 3); if (X > W || Y > H || X < -64 * S || Y < -64 * S) continue; x.globalAlpha = .05 + q[2] * .05; x.fillStyle = TH.g1; x.fillRect(X, Y, 58 * S, 58 * S); x.globalAlpha = .12; x.fillStyle = '#fff'; x.fillRect(X, Y, 58 * S, 1.2 * S); x.fillRect(X, Y, 1.2 * S, 58 * S); x.globalAlpha = .5; x.fillStyle = '#000'; x.fillRect(X, Y + 57 * S, 58 * S, 1.4 * S); x.fillRect(X + 57 * S, Y, 1.4 * S, 58 * S); }
    x.globalAlpha = .22; x.fillStyle = '#fff';
    for (const q of c.nut) for (const [ax, ay] of [[7, 7], [55, 7], [7, 55], [55, 55]]) { const X = SX(bx + q[0] + ax), Y = SY(by + q[1] + ay); x.fillRect(X, Y, 2 * S, 2 * S); }
  }
  // 판 64 격자·512 선은 바닥 타일에 구워 넣음(3라운드) — 프레임마다 긋지 않는다
  // 빛 웅덩이 안의 격자는 밝게(짧은 선 몇 개)
  if (G.mode !== 'dying' && !TH.fl) { const R = 128; x.strokeStyle = SKC[1]; x.lineWidth = Math.max(1, S * .8); x.globalAlpha = .2; x.beginPath();
    for (let gx = Math.ceil((G.px - R) / 64) * 64; gx <= G.px + R; gx += 64) { const h = Math.sqrt(R * R - (gx - G.px) ** 2), X = SX(gx); x.moveTo(X, SY(G.py - h)); x.lineTo(X, SY(G.py + h)); }
    for (let gy = Math.ceil((G.py - R) / 64) * 64; gy <= G.py + R; gy += 64) { const h = Math.sqrt(R * R - (gy - G.py) ** 2), Y = SY(gy); x.moveTo(SX(G.px - h), Y); x.lineTo(SX(G.px + h), Y); }
    x.stroke(); }
  // 표지 기둥
  if (TH.fl) { const ps = BGT.ps, TT = performance.now() / 1000; for (let j = j0; j <= j1; j++) for (let i = i0; i <= i1; i++) { const X = i * T, Y = j * T; x.globalAlpha = .94;
    if (TH.fl === 'palace') { if (i & 1) { for (const a of [122, 390]) { spr(ps.mark[0], X + a, Y + 56, S); spr(ps.lan, X + a, Y + 172, S); spr(ps.mark[1], X + a, Y + 300, S); spr(ps.mark[2], X + a, Y + 428, S); } } else for (const q of bgCell(i, j).py) spr(((q[0] + q[1]) | 0) & 1 ? ps.lan : ps.cens, X + 60 + q[0] * .75, Y + q[1], S); continue; } // 어도 양옆 청사초롱·품계석, 옆 마당엔 향로
    for (const q of bgCell(i, j).dc) { if ((i + j) & 1 && Math.hypot(q[0] - 256, q[1] - 256) < 172) continue; const k = Math.floor(q[2] * 997) % ps.a.length, wx = X + q[0], wy = Y + q[1];
      if (k === ps.far) { const a = clamp((Math.hypot(wx - G.px, wy - G.py) - 90) / 150, 0, 1); if (a > .02) { x.globalAlpha = a * (.8 + .16 * Math.sin(TT * 2 + q[0])); spr(ps.a[k], wx, wy + Math.sin(TT * 2.6 + q[1]) * .8, S); x.globalAlpha = .94; } } // 신기루: 다가가면 사라짐
      else if (ps.mv && ps.mv[k]) { const m = ps.mv[k](TT, q); x.globalAlpha = m[4] || .94; spr(ps.a[k], wx + m[0], wy + m[1], S, m[2] || 1, m[3] || 0); x.globalAlpha = .94; } // 꾸미기 파일이 정한 움직임 [가로, 세로, 크기, 기울기, 진하기]
      else if (k === ps.fly) spr(ps.a[k], wx + Math.sin(TT * .5 + q[0]) * 14, wy + Math.sin(TT * .9 + q[1]) * 12, S, 1 + Math.sin(TT * 2.2 + q[0]) * .05); // 떠다니는 해파리
      else if (ps.sway && k === 1) spr(ps.a[k], wx, wy, S, 1, Math.sin(TT * 1.1 + q[0]) * .08); // 흔들리는 미역
      else { if (ps.tall && ps.tall.includes(k)) x.globalAlpha = .94 * (.38 + .62 * clamp((Math.hypot(wx - G.px, wy - 26 - G.py) - 34) / 44, 0, 1)); spr(ps.a[k], wx, wy, S); x.globalAlpha = .94; } } } } // 벚나무 밑에 들어가면 나무가 비침(주인공이 나무 위에 올라선 것처럼 안 보이게)
  else {
  x.globalAlpha = .75; for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const q of bgCell(i, j).py) spr(SP.pyl, i * T + q[0], j * T + q[1], S);
  // 회로선
  x.strokeStyle = TH.g2; x.globalAlpha = .22; x.lineWidth = 1.3 * S; x.beginPath();
  for (let i = i0; i <= i1; i++) for (let j = j0; j <= j1; j++) for (const q of bgCell(i, j).tr) { const bx = i * T + q[0], by = j * T + q[1], f = q[2] > .5 ? 1 : -1; x.moveTo(SX(bx + 8), SY(by + 20)); x.lineTo(SX(bx + 28), SY(by + 20)); x.lineTo(SX(bx + 40), SY(by + 20 + 14 * f)); x.lineTo(SX(bx + 58), SY(by + 20 + 14 * f)); }
  x.stroke(); } x.globalAlpha = 1;
  // 테마 입자(화면 기준, 연출만)
  if (TH.p) {
    if (!parts.length) for (let i = 0; i < 46; i++) parts.push({ x: Math.random(), y: Math.random(), s: .5 + Math.random(), p: Math.random() * 6.28 });
    const T = performance.now() / 1000, W = cv.width, H = cv.height, kt = Math.min(3, Math.max(0, (T - (parts.T || T)) * 60)); parts.T = T; // 화면 빠르기와 무관하게 같은 속도
    for (const p of parts) {
      if (TH.air) TH.air(p, T, W, H, S, kt);
      else if (TH.p === 'sand') { p.x += .0016 * p.s * kt; p.y += Math.sin(T + p.p) * .0003 * kt; const X = ((p.x % 1) + 1) % 1 * (W + 60 * S) - 40 * S, Y = p.y * H + Math.sin(X / S * .02 + p.p) * 6 * S, l = (12 + 16 * p.s) * S; x.fillStyle = '#ffdca6'; x.globalAlpha = .1 + .07 * p.s; x.fillRect(X, Y, l, .9 * S); x.globalAlpha = .34; x.fillRect(X + l * .6, Y, l * .4, 1.2 * S); } // 모래바람
      else if (TH.p === 'ember') { p.y -= .0006 * p.s * kt; p.x += Math.sin(T * .9 + p.p) * .0004 * kt; if (p.y < -.03) p.y = 1.03; const X = ((p.x % 1) + 1) % 1 * W, Y = p.y * H, z = 1.5 * S * p.s; x.globalAlpha = .5 + .38 * Math.sin(T * 3 + p.p); x.drawImage(BGT.ps.emb.cv, X - z * 3, Y - z * 3, z * 6, z * 6); }
      else if (TH.p === 'bubble') { p.y -= .0008 * p.s * kt; if (p.y < -.05) p.y = 1.05; if (!BGT.bub) BGT.bub = bubblePic(); const z = 5 * S * p.s * p.s; x.globalAlpha = .62; x.drawImage(BGT.bub.cv, (p.x + Math.sin(T * .8 + p.p) * .012) * W - z, p.y * H - z, z * 2, z * 2); }
      else { p.y += .0007 * p.s * kt; p.x += Math.sin(T + p.p) * .0005 * kt; if (p.y > 1.05) p.y = -.05; if (!BGT.pet) BGT.pet = petalPic(); const z = 6.4 * S * p.s; x.globalAlpha = .8; x.save(); x.translate(((p.x % 1) + 1) % 1 * W, p.y * H); x.rotate(T * p.s * .8 + p.p); x.scale(1, .45 + .55 * Math.abs(Math.sin(T * 1.7 * p.s + p.p * 3))); x.drawImage(BGT.pet[p.s > 1 ? 0 : 1].cv, -z, -z, z * 2, z * 2); x.restore(); }
    }
    x.globalAlpha = 1;
  }
}
function spr(s, wx, wy, S, scale, rot) {
  const [X, Y] = W2S(wx, wy), h = s.h * S * (scale || 1);
  if (X < -h || Y < -h || X > cv.width + h || Y > cv.height + h) return;
  if (rot) { x.save(); x.translate(X, Y); x.rotate(rot); x.drawImage(s.cv, -h, -h, h * 2, h * 2); x.restore(); }
  else if (Math.abs(h * 2 - s.cv.width) < 1) x.drawImage(s.cv, Math.round(X - s.cv.width / 2), Math.round(Y - s.cv.height / 2)); // 크기가 같으면 정수 자리에 그대로
  else x.drawImage(s.cv, X - h, Y - h, h * 2, h * 2);
}
// 돌려 찍기는 소프트웨어 그리기에서 1:1 찍기보다 훨씬 비싸다 → 새로 생긴 도는 그림(뿔소·방패 날·톱날)은 한 바퀴(per)를 n칸으로 나눠 처음 쓸 때 한 번만 구워 두고 정수 자리에 그대로 찍는다(그림만).
// 화면 배율이 구운 배율과 달라 1:1 이 안 되는 때(보스전 넓게 보기 등)는 옛 방식 그대로
function sprR(s, wx, wy, S, rot, n, per) {
  const h = s.h * S; if (Math.abs(h * 2 - s.cv.width) >= 1) { spr(s, wx, wy, S, 1, rot || 1e-6); return; }
  const [X, Y] = W2S(wx, wy); if (X < -h || Y < -h || X > cv.width + h || Y > cv.height + h) return;
  const P = per || 6.2832, i = ((Math.round(rot / P * n) % n) + n) % n, R = s.rc || (s.rc = []); let c = R[i];
  if (!c) { c = R[i] = mkc(s.cv.width, s.cv.height); const g = c.getContext('2d'); g.translate(c.width / 2, c.height / 2); g.rotate(i * P / n); g.drawImage(s.cv, -s.cv.width / 2, -s.cv.height / 2); }
  x.drawImage(c, Math.round(X - c.width / 2), Math.round(Y - c.height / 2));
}
// 주인공 '루미': 빛나는 구슬 + 디자인 스킨(겉모습만, 판정 동일)
const HERO = { cat: drawCat, robot: drawRobot, ghost: drawGhost, dokkaebi: drawDok, phoenix: drawPhoenix };
const SVA = { clamp, mkc, hexA, mixH, hrand, lineSprite, glow, blobSprite, hero, hput, hrim, hfill, rrp, inv, lgr, rgr, lumiEyes, hside, feet, wispSet, softTex, wput, tileC, S2, dune, pebbles, gshade, PETAL, spr, W2S, // 꾸미기 파일(static/js/skin/survivor-*.js)이 쓰는 그리기 도구
  get x() { return x; }, get G() { return G; }, get V() { return V; }, get SP() { return SP; }, get SKC() { return SKC; }, get RES() { return RES; }, get BGT() { return BGT; }, get TH() { return TH; } };
// 꼬리·잔상은 적보다 먼저 그려(ps 1) 가까운 적이 안 가려지게, 몸은 적 다음(ps 2). ps 0 = 한 번에(진화·죽는 순간)
function drawHero(S, ps = 0) {
  const [X, Y] = W2S(G.px, G.py), r = 12 * S, T = performance.now() / 1000, c = SKC, D = HERO[DES];
  if (ps !== 2) drawTail(S, r, T, c);
  if (ps === 1 && DES !== 'phoenix') return;
  if (G.inv > 0 && G.mode === 'play' && Math.floor(T * 20) % 2) x.globalAlpha = .45;
  x.save(); x.translate(X, Y);
  if (!SP.hg || SP.hgc !== c[1]) { SP.hg = glow(c[1], 26, .05); SP.hgc = c[1]; } if (DES !== 'phoenix') x.drawImage(SP.hg.cv, -26 * S, -26 * S, 52 * S, 52 * S);
  if (D) D(r, T, S, ps);
  else {
    const mvA = Math.atan2(G.hy, G.hx), mvK = V.mv; // 속도 방향으로 늘어남(그림만)
    const g = x.createRadialGradient(-r * .3, -r * .35, r * .1, 0, 0, r); g.addColorStop(0, c[0]); g.addColorStop(.55, c[1]); g.addColorStop(1, c[2]); x.fillStyle = g; x.save(); x.rotate(mvA); x.scale(1 + .2 * mvK, 1 - .13 * mvK); x.rotate(-mvA); x.beginPath(); x.arc(0, 0, r, 0, 7); x.fill(); x.restore(); x.strokeStyle = '#ffffff90'; x.lineWidth = 1.2 * S; x.beginPath(); x.arc(0, 0, r * .98, -2.5, -1.2); x.stroke();
    lumiEyes(r, G.hx * r * .38, G.hy * r * .32, '#0b0620');
  }
  x.restore(); x.globalAlpha = 1;
}
function drawTail(S, r, T, c) {
  if (TRL && window.NRTrail) NRTrail(x, TRL, G.trail.map(p => W2S(p[0], p[1])), r, T, G.trail.c - G.trail.length);
  else for (let k = 0; k < G.trail.length; k++) {
    const p = G.trail[k], a = (k + 1) / G.trail.length, [tx, ty] = W2S(p[0], p[1]);
    if (DES === 'phoenix') { const W = fireSet(), q = G.trail[k + 1] || [G.px, G.py], [ux, uy] = W2S((p[0] + q[0]) / 2, (p[1] + q[1]) / 2); for (const [X2, Y2, m, o] of [[tx, ty, 1, 0], [ux, uy, .72, 4]]) { const z = r * (1.3 + a * 2) * m, sd = Math.sin(k * 2.3 + o) * r * .5; x.globalAlpha = a * .85; x.drawImage(W[((T * 12 | 0) + k * 3 + o) & 7].cv, X2 - z / 2 + sd, Y2 - z * .62 + Math.sin(T * 6 + k + o) * r * .2, z, z); } x.globalAlpha = 1; } // 불길: 점 사이도 채워 이어지게
    else if (OWN && OWN.tail) { x.save(); OWN.tail(tx, ty, a, G.trail.c - G.trail.length + k, r, T); x.restore(); }
    else if (DES === 'dokkaebi') { const z = r * (1 + a * 1.35); x.globalAlpha = a * .8; x.drawImage(dokFire()[((T * 10 | 0) + k * 3) & 7].cv, tx - z / 2, ty - z * .62 + Math.sin(T * 6 + k) * r * .16, z, z); x.globalAlpha = 1; }
  }
  // 잔상(기본 꼬리): 꾸미기 꼬리가 없을 때만
  if (!TRL && DES !== 'phoenix' && DES !== 'dokkaebi' && !(OWN && OWN.tail) && G.mode === 'play') { x.fillStyle = c[1]; for (let k = 0; k < V.gh.length; k++) { const p = V.gh[k], a = (k + 1) / (V.gh.length + 1), [tx, ty] = W2S(p[0], p[1]); x.globalAlpha = a * .3; if (DES === 'ghost') { x.save(); x.translate(tx, ty); hput(ghoPic(k & 7), r * (.7 + a * .3)); x.restore(); } else { x.beginPath(); x.arc(tx, ty, r * (.45 + a * .45), 0, 7); x.fill(); } } x.globalAlpha = 1; }
  if (DES === 'phoenix') phTail(r, T, S);
}
function ramA(e) { return e.st ? Math.atan2(e.dy, e.dx) : Math.atan2(G.py - e.y, G.px - e.x); } // 뿔소가 보는 쪽(그림): 조준·돌진·숨 고르기 중엔 달리는 길, 그 밖엔 루미 쪽
function bossY() { return lay.cw < 350 ? 104 : lay.cw > lay.ch && lay.ch <= 500 ? 68 : 62; }
function hud(S) {
  const W = cv.width, H = cv.height, sc = lay.dpr, top = 8 * sc + (parseFloat(getComputedStyle(hudBtns).top) || 8) * 0;
  // 경험치 막대
  x.fillStyle = '#ffffff18'; x.fillRect(0, 0, W, 7 * sc); x.fillStyle = C.bl; x.fillRect(0, 0, W * Math.min(1, G.xp / G.need), 7 * sc); x.fillStyle = '#ffffff66'; x.fillRect(0, 0, W * Math.min(1, G.xp / G.need), 2 * sc);
  if (V.xpFl > 0) { const q = V.xpFl / .25, tx = W * Math.min(1, G.xp / G.need); x.globalAlpha = q * .55; x.fillStyle = '#fff'; x.fillRect(0, 0, tx, 7 * sc); x.globalAlpha = q; const z = (10 + 8 * q) * sc; x.drawImage(SP.spark.cv, tx - z, 3.5 * sc - z, z * 2, z * 2); x.globalAlpha = 1; } // 줍는 순간 막대 끝 반짝임
  // 글씨 크기: 휴대폰 최소 13px, 큰 PC 화면에선 최대 1.5배
  const u = sc * clamp(Math.min(lay.cw, lay.ch) / 700, 1, 1.5), narrow = lay.cw < 600, tiny = lay.cw < 350, mx = tiny ? W / 2 : narrow ? (90 * sc + W - 150 * sc) / 2 : W / 2, ty0 = tiny ? 58 * u : 16 * u; // 폭 350 미만: 타이머를 버튼 줄 아래 가운데로(소리 버튼·Lv·점수와 안 붙게)
  x.textBaseline = 'top'; x.textAlign = 'left'; x.font = `${13 * u}px ${FONT_N}`; x.lineJoin = 'round'; x.strokeStyle = '#000'; x.lineWidth = 3 * sc;
  const ol = (s2, X2, Y2, col) => { x.strokeText(s2, X2, Y2); x.fillStyle = col; x.fillText(s2, X2, Y2); };
  ol('Lv.' + G.lv, 10 * sc, 16 * u, '#fff'); ol(G.score.toLocaleString(), 10 * sc, 36 * u, C.ye);
  // 시간(가운데)
  const left = G.endless ? G.t : Math.ceil(Math.max(0, CLEAR_T - G.t)), mm = Math.floor(left / 60), ss = Math.floor(left % 60);
  x.textAlign = 'center'; x.font = `${18 * u}px ${FONT_N}`; ol((G.endless ? '+' : '') + mm + ':' + String(ss).padStart(2, '0'), mx, ty0, G.endless ? C.pk : (left < 30 ? C.ye : '#fff'));
  x.font = `${12 * u}px ${FONT_N}`; x.fillStyle = '#b9b0e6'; if (!V.cel) x.fillText(G.endless ? (narrow && !tiny ? 'ENDLESS' : 'ENDLESS x1.5') : 'SURVIVE', mx, ty0 + 26 * u);
  // 체력(주인공 아래)
  const [X, Y] = W2S(G.px, G.py), bw = 34 * S, by = Y + 18 * S;
  x.fillStyle = '#00000088'; x.fillRect(X - bw / 2 - 1, by - 1, bw + 2, 5 * S + 2); x.fillStyle = G.hp / G.maxHp < .3 ? C.rd : C.gr; x.fillRect(X - bw / 2, by, bw * G.hp / G.maxHp, 5 * S);
  // Lv.1 동안만: '첫 카드까지 보석 n/3' + 가장 가까운 보석 쪽 작은 화살표(그림만). 레벨 2 가 되면 사라짐
  if (G.lv === 1 && G.mode === 'play' && !V.cx && !V.cap) {
    let g = null, gd = 1e12; for (const q of G.gems) { const d = (q.x - G.px) ** 2 + (q.y - G.py) ** 2; if (d < gd) { gd = d; g = q; } }
    if (g && gd > 34 * 34) { const a = Math.atan2(g.y - G.py, g.x - G.px), R = 31 * S; x.save(); x.translate(X + Math.cos(a) * R, Y + Math.sin(a) * R); x.rotate(a); x.beginPath(); x.moveTo(7 * S, 0); x.lineTo(-4 * S, -5.5 * S); x.lineTo(-1.5 * S, 0); x.lineTo(-4 * S, 5.5 * S); x.closePath(); x.lineWidth = 2.5 * sc; x.strokeStyle = '#000'; x.stroke(); x.fillStyle = '#9defff'; x.fill(); x.restore(); }
    x.textAlign = 'center'; x.textBaseline = 'top'; x.font = `${Math.round(Math.max(16 * sc, 13 * S))}px ${FONT_K}`; x.lineWidth = 3.5 * sc; { const t = '첫 카드까지 보석 ' + Math.min(3, G.xp) + '/3', fh = Math.round(Math.max(16 * sc, 13 * S)), tw = x.measureText(t).width + fh * .9, y0 = Y + 41 * S; x.fillStyle = 'rgba(6,8,24,.66)'; x.beginPath(); if (x.roundRect) x.roundRect(X - tw / 2, y0 - fh * .26, tw, fh * 1.5, fh * .5); else x.rect(X - tw / 2, y0 - fh * .26, tw, fh * 1.5); x.fill(); x.strokeStyle = '#000'; ol(t, X, y0, '#d5fbff'); }
  }
  // 보스 체력
  if (G.boss && !G.boss.dead && !V.cel) { const bw2 = Math.min(W * .7, 420 * u), by0 = bossY() * u; /* 낮은 가로 화면: 타이머 아래 'SURVIVE' 글자와 안 붙게 6 내림 */ x.fillStyle = '#00000099'; x.fillRect(W / 2 - bw2 / 2, by0, bw2, 10 * u); x.fillStyle = C.rd; x.fillRect(W / 2 - bw2 / 2, by0, bw2 * Math.max(0, G.boss.hp / G.boss.max), 10 * u); x.fillStyle = '#ffffff55'; x.fillRect(W / 2 - bw2 / 2, by0, bw2 * Math.max(0, G.boss.hp / G.boss.max), 3 * u); x.font = `${20 * u}px ${FONT_K}`; x.lineWidth = 4 * sc; ol('오버로드' + (G.bossN > 1 ? ' Mk.' + G.bossN : ''), W / 2, by0 + 14 * u, '#fff'); }
  // 보스 방향 화살표
  if (G.boss && !G.boss.dead && !V.cel) { const [bx, by2] = W2S(G.boss.x, G.boss.y), m = 34 * sc, mt = (bossY() + 58) * sc; // 화면 밖 보스: 가장자리에 붉은 화살표 + 이름(등장 예고 꺾쇠는 가는 선, 이것은 채운 세모 + 흰 테 + 글자)
    if (bx < 0 || by2 < 0 || bx > W || by2 > H) { const ax = clamp(bx, m, W - m), ay = clamp(by2, mt, H - m), a = Math.atan2(by2 - ay, bx - ax), z = (1 + .12 * Math.sin(performance.now() / 110)) * sc; x.save(); x.translate(ax, ay); x.rotate(a); x.fillStyle = C.rd; x.strokeStyle = '#fff'; x.lineWidth = 2.5 * sc; x.lineJoin = 'round'; x.beginPath(); x.moveTo(20 * z, 0); x.lineTo(-12 * z, -14 * z); x.lineTo(-5 * z, 0); x.lineTo(-12 * z, 14 * z); x.closePath(); x.stroke(); x.fill(); x.restore();
      x.font = `${Math.round(13 * sc)}px ${FONT_K}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineWidth = 4 * sc; x.strokeStyle = '#000000c0'; const lx = clamp(ax - Math.cos(a) * 30 * sc, 40 * sc, W - 40 * sc), ly = ay - Math.sin(a) * 30 * sc + (Math.abs(Math.sin(a)) < .5 ? 22 * sc : 0); if (ay > mt + 1) ol('오버로드', lx, ly, '#ff9c9c'); } } // 위쪽 가장자리에서는 체력 막대 이름과 겹쳐 이름 생략
  // 조이스틱
  if (stick && !stick.mouse) { const r = lay.dpr, sx = stick.sx * r, sy = stick.sy * r; x.strokeStyle = '#ffffff44'; x.lineWidth = 2 * r; x.beginPath(); x.arc(sx, sy, 46 * r, 0, 7); x.stroke(); const dx = stick.x - stick.sx, dy = stick.y - stick.sy, l = Math.hypot(dx, dy), m = Math.min(46, l); x.fillStyle = '#ffffff55'; x.beginPath(); x.arc(sx + (l ? dx / l * m : 0) * r, sy + (l ? dy / l * m : 0) * r, 18 * r, 0, 7); x.fill(); }
  void top;
}
const DNL = [], DN_CMP = (a, b) => b.v - a.v; // 피해 숫자 목록을 매 프레임 새로 만들지 않음(그림만)
function draw() {
  VZ_B = lay.cw >= 1400 ? 1 : .78; /* 넓은 PC 화면은 줄이지 않음: 줄여 그리면 스프라이트를 늘려 찍느라 보스전 프레임이 59→40(12/15 측정). 대신 카메라를 보스 쪽으로 당김(CAM_K) */ const RM = V.rm; ZM = (V.punch > 0 && !RM ? 1 + .04 * Math.min(1, V.punch / .1) : 1) * (V.ev && !RM && V.ev.t < .3 ? 1 + .07 * Math.sin(V.ev.t / .3 * Math.PI) : 1) * V.vz; /* 진화 순간: 0.3초 확대 맥박(그림만) */
  const S = lay.s * lay.dpr * ZM; let shx = 0, shy = 0;
  if (V.shk > 0 && !RM) { const a = 1.5 * lay.dpr / S; shx += (Math.random() - .5) * 2 * a; shy += (Math.random() - .5) * 2 * a; } // 한꺼번에 5마리 이상 처치: 1.5px 흔들림(그림만)
  if (G.shake > 0) { shx = (Math.random() - .5) * 10 * G.shake; shy = (Math.random() - .5) * 10 * G.shake; }
  G.cx = G.px + V.cmx + shx; G.cy = G.py + V.cmy + shy;
  drawBg(S);
  // 보석·아이템
  // 끌려오는 보석: 루미 쪽으로 빨려 드는 빛줄기
  x.strokeStyle = '#9defff'; x.lineCap = 'round'; x.lineWidth = 2 * S; x.globalAlpha = .5; x.beginPath();
  for (const g of G.gems) if (g.pull) { const dx = g.x - G.px, dy = g.y - G.py, d = Math.hypot(dx, dy) || 1, l = Math.min(22, g.pull * .03), [X, Y] = W2S(g.x, g.y); x.moveTo(X, Y); x.lineTo(X + dx / d * l * S, Y + dy / d * l * S); }
  x.stroke(); x.globalAlpha = 1;
  for (const g of G.gems) spr(SP.gem[g.k], g.x, g.y, S, g.pull ? .85 : 1);
  const T = performance.now() / 1000;
  for (const it of G.items) {
    spr(SP.item[it.k], it.x, it.y + Math.sin(T * 4) * 3, S, it.k === 'chest' ? 1 + .06 * Math.sin(T * 6) : 1);
  }
  // 파동
  for (const r of G.rings) { if (r.t < 0) continue; const [X, Y] = W2S(r.x, r.y), rr = r.R * Math.min(1, r.t / .35) * S; const al = Math.max(0, 1 - r.t / .5); x.strokeStyle = r.e ? EVO.nova.col : C.gr; x.beginPath(); x.arc(X, Y, rr, 0, 7); if (!r.e) { x.globalAlpha = al * .25; x.lineWidth = 14 * S; x.stroke(); } /* 진화 고리는 더 크고 한 번 더 나오므로 넓은 번짐 겹은 뺌(겹 수·넓이 = 그리기 비용) */ x.globalAlpha = al; x.lineWidth = (r.e ? 6.5 : 4) * S; x.stroke();
    if (r.e) { x.strokeStyle = '#fff'; x.lineWidth = 2 * S; x.stroke(); x.strokeStyle = EVO.nova.col; x.globalAlpha = al * .75; x.lineWidth = 2.2 * S; x.beginPath(); x.arc(X, Y, rr * .84, 0, 7); x.stroke(); } /* 맥동 코어: 민트빛 굵은 고리 + 흰 심 + 안쪽 고리 한 겹 */ x.globalAlpha = 1; }
  // 적의 공격 예고(붉은 표시 = 피해요): 뿔소가 달릴 길(조준 중 옅은 점선 띠 → 방향이 고정되면 밝은 띠+흰 심), 포격수 포탄이 떨어질 원(차오르는 속)
  if (G.mode !== 'dying' && !V.cel) {
    for (let ph = 0; ph < 2; ph++) { let n = 0; x.beginPath(); for (const e of G.en) { if (e.st !== 1 || e.type !== 'ram' || (e.stT <= RAM.LOCK) !== !!ph) continue; const [X, Y] = W2S(e.x, e.y); x.moveTo(X, Y); x.lineTo(X + e.dx * RAM.LEN * S, Y + e.dy * RAM.LEN * S); n++; }
      if (!n) continue; x.lineCap = 'butt'; x.strokeStyle = C.cr; x.lineWidth = 28 * S; x.globalAlpha = ph ? .3 + .12 * Math.sin(T * 38) : .15; x.stroke();
      if (ph) { x.strokeStyle = '#fff'; x.globalAlpha = .95; x.lineWidth = 2.4 * S; x.stroke(); } else { x.globalAlpha = .75; x.lineWidth = 2 * S; x.setLineDash([10 * S, 8 * S]); x.stroke(); x.setLineDash([]); } }
    if (G.shells.length) { x.fillStyle = C.cr; x.globalAlpha = .26; x.beginPath(); for (const s of G.shells) { const [X, Y] = W2S(s.x, s.y), R = MORT.RAD * Math.min(1, s.t / MORT.T) * S; x.moveTo(X + R, Y); x.arc(X, Y, R, 0, 6.2832); } x.fill(); }
    x.globalAlpha = 1; x.lineCap = 'round'; }
  // 적
  const br = 1.04 + .04 * Math.sin(T * 3.2); // 보스 숨쉬기 1.0~1.08
  if (FLOOR_SH && G.mode !== 'dying') { // 적 아래 접지 그림자(한 경로로 한 번에 채움, 그림만)
    const hw = lay.vw / 2 / VZ() + 40, hh = lay.vh / 2 / VZ() + 40;
    const sh = SP.sh.cv; for (const e of G.en) { if (e.cpop) continue; const dx = e.x - G.cx, dy = e.y - G.cy; if (dx < -hw || dx > hw || dy < -hh || dy > hh) continue; const R = (e.type === 'boss' ? 70 : e.r * 1.15) * S; x.drawImage(sh, dx * S + cv.width / 2 - R, (dy + (e.type === 'boss' ? 56 : e.r * .9)) * S + cv.height / 2 - R * .38, R * 2, R * .76); } }
  const evo = V.ev && !RM && V.ev.t < .35 && G.mode === 'play'; if (G.mode !== 'dying' && !evo) drawHero(S, 1); // 꼬리·불사조 날개: 적 아래
  if (G.mode === 'dying') x.globalAlpha = .3; // 죽는 순간: 적을 흐리게 해 루미 자리가 보이게
  const rk = V.rej > 0 ? V.rej / .8 : 0, rkD = rk * rk * 560; // 무한 모드로 이어갈 때: 터져 보인 적이 가장자리 쪽에서 제자리로 밀려 들어옴(그림만, 실제 좌표 그대로)
  if (G.mode !== 'dying' && rk) x.globalAlpha = 1 - rk * .6;
  for (const e of G.en) { if (e.cpop) continue; if (V.cel && e === V.cel.boss) { const k = Math.min(1, V.cel.t / e.cv), jit = RM ? 0 : 7 * k; spr(!RM && Math.floor(V.cel.t * 22) % 2 ? SP.enF.boss : SP.en.boss, e.x + (Math.random() - .5) * jit, e.y + (Math.random() - .5) * jit, S, br * (1 - .14 * k), T * .6); continue; } if (rk) { const dx = e.x - G.px, dy = e.y - G.py, d = Math.hypot(dx, dy) || 1; spr(SP.en[e.type], e.x + dx / d * rkD, e.y + dy / d * rkD, S, e.type === 'boss' ? br : 1, e.type === 'dart' ? Math.atan2(e.dy || 0, e.dx || 1) : e.type === 'ram' ? ramA(e) : 0); continue; } const wu = e.st === 1 && e.type === 'ram' ? 1 - e.stT / RAM.WIND : 0, bh = e.bh > V.t && !RM, s = bh || e.hitT > (e.type === 'boss' ? .07 : 0) || (wu && e.stT <= RAM.LOCK && Math.floor(T * 18) % 2) ? SP.enF[e.type] : SP.en[e.type], hk = e.hitT > 0 && e.type !== 'boss' && e.jx !== undefined ? 3.5 * Math.min(1, e.hitT / .12) : 0; const sc = (bh ? 1.08 : 1) * (e.hitT > 0 ? 1.15 : 1) * (e.type === 'boss' ? br : 1) * (1 + wu * .16); if (sc === 1 && (e.type === 'ram' || e.type === 'dart')) sprR(s, e.x, e.y, S, e.type === 'ram' ? ramA(e) : Math.atan2(e.dy || 0, e.dx || 1), 32); /* 늘 돌려 그리는 적(뿔소·다트): 맞거나 부푸는 순간이 아니면 미리 돌려 구운 그림(32방향) */ else if (sc === 1.15 && e.type !== 'dart' && e.type !== 'ram' && SP.enP[e.type]) spr(SP.enP[e.type], e.x + (hk ? e.jx * hk : 0), e.y + (hk ? e.jy * hk : 0), S); /* 맞은 보통 적: 미리 구운 1.15배 흰 그림 */ else spr(s, e.x + (hk ? e.jx * hk : 0), e.y + (hk ? e.jy * hk : 0), S, sc, e.type === 'dart' ? Math.atan2(e.dy || 0, e.dx || 1) : e.type === 'ram' ? ramA(e) : (e.type === 'boss' || e.type === 'elite') ? T * .6 : 0); }
  x.globalAlpha = 1;
  if (G.mode === 'play' || G.mode === 'lvl') { // 새 적 그림 보탬(그림만): 뿔소 돌진 꼬리, 포격수 포구 빛, 첫 등장 이름표
    let n = 0; x.beginPath(); for (const e of G.en) { if (e.st !== 2 || e.type !== 'ram') continue; const [X, Y] = W2S(e.x, e.y); x.moveTo(X - e.dx * 12 * S, Y - e.dy * 12 * S); x.lineTo(X - e.dx * 70 * S, Y - e.dy * 70 * S); n++; }
    if (n) { x.lineCap = 'round'; x.strokeStyle = C.cr; x.globalAlpha = .45; x.lineWidth = 12 * S; x.stroke(); x.strokeStyle = '#fff'; x.globalAlpha = .8; x.lineWidth = 2.5 * S; x.stroke(); x.globalAlpha = 1; }
    for (const e of G.en) { if (e.type === 'mort' && e.st && e.cd < .6) { x.globalAlpha = .9; spr(SP.cg, e.x, e.y - e.r * .6, S, .5 + (1 - e.cd / .6) * .9); x.globalAlpha = 1; }
    }
  }
  // 처치 순간: 0.08초 하얗게 부풀다 터짐
  let pn = 0; for (const p of V.pop) { const q = p.big ? Math.max(0, (p.t - .034) / (p.life - .034)) : p.t / p.life; // 큰 적은 첫 2프레임 그대로 멈춘 듯
    if (p.fl) { x.globalAlpha = 1 - q * .8; spr(SP.wf, p.x, p.y, S, p.r / 11 * (1 + q * .9)); x.globalAlpha = 1; }
    if (!p.big && ++pn > 12 && SP.enP[p.type]) spr(SP.enP[p.type], p.x, p.y, S); /* 한 프레임에 13마리째부터는 부풂 없이 흰 번쩍만(늘려 찍기 상한, 떼를 한꺼번에 쓸 때) */ else spr(SP.enF[p.type], p.x, p.y, S, (p.big ? 1.2 : 1.15) + q * (p.big ? .5 : .55)); }
  if (V.cel && V.cel.boss) { // 과열로 꺼진 오버로드: 어두운 껍데기 + 이름표(그림만)
    const b = V.cel.boss, [X, Y] = W2S(b.x, b.y), off = !!b.cpop;
    if (off) { x.globalAlpha = .32; spr(SP.en.boss, b.x, b.y, S, .86); x.globalAlpha = 1; }
    if (X > 40 * lay.dpr && X < cv.width - 40 * lay.dpr && Y > 60 * lay.dpr && Y < cv.height - 20 * lay.dpr) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `${Math.round(Math.max(13 * lay.dpr, 15 * S))}px ${FONT_K}`; x.lineWidth = 4 * lay.dpr; x.strokeStyle = '#000'; if (!off) { x.strokeText('과열!', X, Y - 84 * S); x.fillStyle = C.or; x.fillText('과열!', X, Y - 84 * S); } } } /* 꺼진 뒤 이름표는 없음: 제목 아래 '오버로드 과열 정지!' 한 줄과 같은 말이라 */
  { // 등장 예고: 화면 바로 밖(170 안)까지 온 적을 가장자리 쐐기로 알림(그림만)
    const hw = lay.vw / 2 / VZ(), hh = lay.vh / 2 / VZ(), M = 170, tg = {}; let cN = 0;
    if (G.mode === 'play') for (const e of G.en) { if (e.type === 'boss') continue; const dx = e.x - G.cx, dy = e.y - G.cy, ax = Math.abs(dx) - hw, ay = Math.abs(dy) - hh; if (ax < e.r && ay < e.r) continue; const o = Math.max(ax, ay); if (o > M) continue; (tg[e.type] || (tg[e.type] = [])).push(dx, dy, o); if (++cN >= 40) break; }
    x.lineCap = 'round'; x.lineJoin = 'round';
    for (const t in tg) { const a = tg[t], big = t === 'elite' ? 2 : t === 'tank' ? 1.4 : 1; x.strokeStyle = ET[t].col; x.lineWidth = 2.4 * S * (big > 1 ? 1.3 : 1); x.globalAlpha = .85; x.beginPath();
      for (let i = 0; i < a.length; i += 3) { const ex = clamp(a[i], -hw + 7, hw - 7), ey = clamp(a[i + 1], -hh + 7, hh - 7), an = Math.atan2(a[i + 1] - ey, a[i] - ex), z = (4 + 6 * (1 - a[i + 2] / M)) * big * S, X = ex * S + cv.width / 2, Y = ey * S + cv.height / 2, c1 = Math.cos(an), s1 = Math.sin(an);
        x.moveTo(X - s1 * z, Y + c1 * z); x.lineTo(X - c1 * z * 1.1, Y - s1 * z * 1.1); x.lineTo(X + s1 * z, Y - c1 * z); } // 안쪽을 가리키는 꺾쇠(적 몸 모양과 다르게 선으로)
      x.stroke(); }
    x.globalAlpha = 1; }
  // 오버로드: 바깥 고리 두 겹 + 몸과 반대로 도는 안쪽 고리(미리 그린 그림을 돌리기만)
  if (G.boss && !G.boss.dead && !G.boss.cpop && !rk) { // 점선 고리 3겹(바깥 둘 + 몸과 반대로 도는 안쪽), 빛은 넓고 흐린 선 한 번 더(shadowBlur 안 씀)
    const [X, Y] = W2S(G.boss.x, G.boss.y), r = ET.boss.r * S * br;
    for (const [col, rr, w, d1, d2, sp] of [[C.rd, 1.28, 3, 14, 10, -1.4], [C.or, 1.48, 2, 4, 12, 1.2], ['#ff9aa8', .66, 2, 8, 8, -1.8]]) {
      x.strokeStyle = col; x.setLineDash([d1 * S, d2 * S]); x.lineDashOffset = T * sp * 40 * S; x.beginPath(); x.arc(X, Y, r * rr, 0, 6.2832);
      x.globalAlpha = .3; x.lineWidth = w * 3 * S; x.stroke(); x.globalAlpha = 1; x.lineWidth = w * S; x.stroke();
    }
    x.setLineDash([]); x.lineDashOffset = 0; }
  if (evo) { x.globalAlpha = .42 * (1 - V.ev.t / .35); x.fillStyle = '#05020f'; x.fillRect(0, 0, cv.width, cv.height); } // 진화 순간: 0.35초 세상이 멎은 듯 어두워지고 루미·진화 빛만 도드라짐(그림만, 시뮬 시간 그대로)
  // 주인공
  x.globalAlpha = 1;
  if (G.mode !== 'dying') drawHero(S, evo ? 0 : 2);
  else if (G.dead > .98) { const [X, Y] = W2S(G.px, G.py), q = (1.1 - G.dead) / .12; x.save(); x.translate(X, Y); x.scale(1 + q * .7, 1 + q * .7); x.translate(-X, -Y); drawHero(S); x.restore(); x.globalAlpha = q; x.drawImage(SP.spark.cv, X - 30 * S * (1 + q), Y - 30 * S * (1 + q), 60 * S * (1 + q), 60 * S * (1 + q)); x.globalAlpha = 1; } // 0.12초 하얗게 부풂
  // 줍는 순간: 보석이 루미 속으로 빨려 들고 작은 고리
  for (const p of V.pk) { const q = p.t / .16, k2 = (1 - q) * (1 - q) * 1.9; x.globalAlpha = 1 - q * .5; spr(SP.gem[p.k], G.px + p.x * k2, G.py + p.y * k2, S, 1 - q * .75); }
  x.globalAlpha = 1;
  if (V.cap) { const [X, Y] = W2S(G.px, G.py), q = Math.min(1, V.cap.t / .25), e2 = 1 - (1 - q) * (1 - q); x.strokeStyle = C.ye; for (let i = 0; i < 2; i++) { const qq = Math.max(0, e2 - i * .25); if (qq <= 0) continue; x.globalAlpha = (1 - q * .7) * (i ? .6 : 1); x.lineWidth = (i ? 2 : 4) * S; x.beginPath(); x.arc(X, Y, (16 + qq * 70) * S, 0, 7); x.stroke(); } x.globalAlpha = (1 - q) * .9; spr(SP.spark, G.px, G.py, S, 3 + q * 3); x.globalAlpha = 1; } // 캡슐 여는 금빛 고리
  if (V.cx && !RM && G.mode === 'play') { // 캡슐 카드 발동 연출: 고른 무기 모양이 금빛으로 한 번 크게(그림만)
    const c = V.cx, q = c.t / .5, e2 = 1 - (1 - q) * (1 - q), [X, Y] = W2S(G.px, G.py), al = 1 - q * q; x.lineCap = 'round'; x.strokeStyle = C.ye; x.fillStyle = '#fff3b0';
    x.globalAlpha = al * .9; x.lineWidth = 3 * S; x.beginPath(); x.arc(X, Y, (18 + e2 * 60) * S, 0, 7); x.stroke();
    const k = c.w ? c.k : '';
    for (let pass = 0; pass < 2; pass++) { x.strokeStyle = pass ? '#fffbe0' : C.ye; x.globalAlpha = al * (pass ? 1 : .55); const lw = pass ? 1 : 3; x.beginPath();
      if (k === 'pulse') { x.lineWidth = 5 * lw * S; for (let i = 0; i < 10; i++) { const a = c.a + i * .6283, r0 = (24 + e2 * 190) * S, r1 = r0 + 34 * S; x.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); x.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); } }
      else if (k === 'orbit') { x.lineWidth = 4 * lw * S; const R = (66 + e2 * 70) * S; for (let i = 0; i < 6; i++) { const a = c.a + i * 1.047 + q * 5; x.moveTo(X + Math.cos(a) * R + 13 * S, Y + Math.sin(a) * R); x.arc(X + Math.cos(a) * R, Y + Math.sin(a) * R, 13 * S, 0, 6.2832); x.moveTo(X + Math.cos(a - .5) * R, Y + Math.sin(a - .5) * R); x.arc(X, Y, R, a - .5, a); } }
      else if (k === 'chain') { x.lineWidth = 3.5 * lw * S; for (let i = 0; i < 6; i++) { const a = c.a + i * 1.047; x.moveTo(X, Y); for (let j = 1; j <= 5; j++) { const r = j * 44 * e2 * S, aa = a + (j % 2 ? .16 : -.16) + (pass ? 0 : .02); x.lineTo(X + Math.cos(aa) * r, Y + Math.sin(aa) * r); } } }
      else if (k === 'nova') { x.lineWidth = 6 * lw * S; for (const m of [1, .62]) { const R = e2 * 230 * m * S; x.moveTo(X + R, Y); x.arc(X, Y, R, 0, 6.2832); } }
      else if (k === 'disc') { x.lineWidth = 4 * lw * S; const R = Math.sin(q * Math.PI) * 210 * S; for (let i = 0; i < 4; i++) { const a = c.a + i * 1.5708 + q * 2, px = X + Math.cos(a) * R, py = Y + Math.sin(a) * R; x.moveTo(px + 16 * S, py); x.arc(px, py, 16 * S, 0, 6.2832); } }
      else if (k === 'laser') { x.lineWidth = 12 * lw * S; for (let i = 0; i < 3; i++) { const a = c.a + i * 2.094; x.moveTo(X, Y); x.lineTo(X + Math.cos(a) * 520 * e2 * S, Y + Math.sin(a) * 520 * e2 * S); } }
      else { x.lineWidth = 3 * lw * S; for (let i = 0; i < 8; i++) { const a = c.a + i * .7854, r0 = (20 + e2 * 50) * S, r1 = r0 + 12 * S; x.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); x.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); } }
      x.stroke(); }
    x.globalAlpha = al * .8; spr(SP.spark, G.px, G.py, S, 2.5 + q * 2); x.globalAlpha = 1; }
  if (V.ev && G.mode === 'play') { // 진화 연출(그림만, 0.9초): 진화 무기 색 고리와 빛살이 0.3초 모였다가, 무기 색 고리 + 흰 고리 + 무기 색 빛살 12줄로 터져 나감. 움직임 줄이기 설정이면 옅은 고리 하나만
    const c = V.ev, [X, Y] = W2S(G.px, G.py), col = EVO[c.k].col; x.lineCap = 'round';
    if (!RM && c.t < .28) { const q = c.t / .28, e2 = 1 - (1 - q) * (1 - q), R = (20 + e2 * Math.min(cv.width, cv.height) * .48 / S) * S; x.strokeStyle = '#fff'; x.globalAlpha = (1 - q) * .9; x.lineWidth = (7 - 5 * q) * lay.dpr; x.beginPath(); x.arc(X, Y, R, 0, 7); x.stroke(); } // 흰 충격 고리(화면 절반까지 0.28초)
    if (RM) { x.globalAlpha = (1 - c.t / .9) * .8; x.strokeStyle = col; x.lineWidth = 3 * S; x.beginPath(); x.arc(X, Y, 60 * S, 0, 7); x.stroke(); }
    else if (c.t < .3) { const q = c.t / .3, R = (170 - 146 * q * q) * S; x.globalAlpha = .35 + q * .6; x.strokeStyle = col; x.lineWidth = (2 + q * 3) * S; x.beginPath(); x.arc(X, Y, R, 0, 7); for (let i = 0; i < 8; i++) { const a = c.a + i * .7854; x.moveTo(X + Math.cos(a) * (R + 46 * S), Y + Math.sin(a) * (R + 46 * S)); x.lineTo(X + Math.cos(a) * (R + 8 * S), Y + Math.sin(a) * (R + 8 * S)); } x.stroke(); }
    else { const q = (c.t - .3) / .6, e2 = 1 - (1 - q) * (1 - q), al = 1 - q * q;
      for (let i = 0; i < 2; i++) { x.globalAlpha = al * (i ? .95 : .5); x.strokeStyle = i ? '#fffbe0' : col; x.lineWidth = (i ? 3.5 : 8) * S; x.beginPath(); x.arc(X, Y, (24 + e2 * (i ? 150 : 112)) * S, 0, 7); x.stroke(); }
      x.strokeStyle = col; x.globalAlpha = al; x.lineWidth = 3 * S; x.beginPath(); for (let i = 0; i < 12; i++) { const a = c.a + i * .5236, r0 = (30 + e2 * 120) * S, r1 = r0 + (i % 2 ? 22 : 42) * S; x.moveTo(X + Math.cos(a) * r0, Y + Math.sin(a) * r0); x.lineTo(X + Math.cos(a) * r1, Y + Math.sin(a) * r1); } x.stroke();
      x.globalAlpha = al * .9; spr(SP.spark, G.px, G.py, S, 3 + q * 2.5); }
    x.globalAlpha = 1; }
  if (V.ring > 0 && G.mode !== 'dying') { const [X, Y] = W2S(G.px, G.py), q = 1 - V.ring / .18; x.globalAlpha = (1 - q) * .85; x.strokeStyle = '#d5fbff'; x.lineWidth = 2 * S; x.beginPath(); x.arc(X, Y, (14 + q * 13) * S, 0, 7); x.stroke(); x.globalAlpha = 1; }
  if (G.mode === 'dying' && V.die) { // 깨진 선 조각 16개 + 꺼진 자리 고리
    const [X, Y] = W2S(G.px, G.py), k = clamp((1.1 - G.dead - .1) / 1, 0, 1), ez = 1 - (1 - k) * (1 - k); x.lineCap = 'round';
    if (k > 0) { for (let pass = 0; pass < 2; pass++) { x.strokeStyle = pass ? '#fff' : SKC[1]; x.lineWidth = (pass ? 1.6 : 4.5) * S; x.globalAlpha = Math.min(1, (1 - k) * 1.6) * (pass ? 1 : .85); x.beginPath(); for (const d of V.die) { const R = ez * 120 * d[1] * S, cx2 = X + Math.cos(d[0]) * R, cy2 = Y + Math.sin(d[0]) * R, an = d[2] + k * 5 * d[3], l = 11 * S * (1 - k * .5); x.moveTo(cx2 - Math.cos(an) * l, cy2 - Math.sin(an) * l); x.lineTo(cx2 + Math.cos(an) * l, cy2 + Math.sin(an) * l); } x.stroke(); }
      x.globalAlpha = Math.min(.7, k * 2); x.strokeStyle = '#ffffff'; x.lineWidth = 1.5 * S; x.setLineDash([4 * S, 5 * S]); x.beginPath(); x.arc(X, Y, 12 * S, 0, 7); x.stroke(); x.setLineDash([]); }
    x.globalAlpha = 1; }
  if (G.mode === 'dying') { const [X, Y] = W2S(G.px, G.py), k = 1 - G.dead / 1.1; x.lineWidth = 3 * lay.dpr; for (let i = 0; i < 2; i++) { const kk = Math.min(1, k * 1.8 - i * .25); if (kk <= 0) continue; x.globalAlpha = (1 - kk) * .9; x.strokeStyle = i ? '#fff' : SKC[1]; x.beginPath(); x.arc(X, Y, (12 + kk * 150) * S, 0, 7); x.stroke(); } x.globalAlpha = 1; }
  // 오비트
  if (G.orbs && G.evo.orbit && G.orbs.length && G.mode !== 'dying') { // 수호 고리: 돌아가는 옅은 점선 고리 + 방패 날 6개(방금 탄을 막은 날은 1초 흐리게)
    const [X, Y] = W2S(G.px, G.py), R = Math.hypot(G.orbs[0][0] - G.px, G.orbs[0][1] - G.py) * S; x.strokeStyle = EVO.orbit.col; x.globalAlpha = .28; x.lineWidth = 2 * S; x.setLineDash([5 * S, 9 * S]); x.lineDashOffset = -G.orbA * R; x.beginPath(); x.arc(X, Y, R, 0, 6.2832); x.stroke(); x.setLineDash([]); x.lineDashOffset = 0;
    for (let i = 0; i < G.orbs.length; i++) { const o = G.orbs[i]; x.globalAlpha = G.orbCd[i] > 0 ? .6 : 1; sprR(SP.orbE, o[0], o[1], S, o[2], 48); } x.globalAlpha = 1; }
  else if (G.orbs) for (const o of G.orbs) spr(SP.orb, o[0], o[1], S);
  // 탄
  x.strokeStyle = C.cy; x.lineCap = 'round'; x.lineWidth = 5 * S; x.globalAlpha = .45; x.beginPath();
  for (const b of G.bul) if (b.k === 'pulse' && !b.e) { const [X, Y] = W2S(b.x, b.y); x.moveTo(X, Y); x.lineTo(X - b.vx * .045 * S, Y - b.vy * .045 * S); }
  x.stroke(); x.globalAlpha = 1;
  if (G.evo.pulse || G.evo.disc) for (let ph = 0; ph < 2; ph++) { // 진화 탄 꼬리: 유성 펄스 = 긴 금빛 꼬리 + 흰 심, 회오리 톱날 = 넓은 청록 바람 자국
    let n = 0; x.beginPath(); for (const b of G.bul) { if (!b.e || (b.k === 'pulse') !== !ph) continue; const [X, Y] = W2S(b.x, b.y), k = ph ? .06 : .09; x.moveTo(X, Y); x.lineTo(X - (b.vx || 0) * k * S, Y - (b.vy || 0) * k * S); n++; }
    if (!n) continue; if (ph) { x.strokeStyle = DISC_C; x.globalAlpha = .22; x.lineWidth = 26 * S; x.stroke(); } else { x.strokeStyle = EVO.pulse.col; x.globalAlpha = .5; x.lineWidth = 9 * S; x.stroke(); x.strokeStyle = '#fffbe0'; x.globalAlpha = .9; x.lineWidth = 2.6 * S; x.stroke(); } x.globalAlpha = 1; }
  for (const b of G.bul) { if (b.k === 'pulse') spr(b.e ? SP.bulE : SP.bul, b.x, b.y, S, b.e ? 1 : 1.6); else if (b.e) sprR(SP.discE, b.x, b.y, S, b.rot || 0, 8, .62832); /* 톱니 10개 = 36도마다 같은 모양 */ else spr(SP.disc, b.x, b.y, S, b.r / 13, b.rot); }
  if (!V.cel) { if (V.rej > 0) x.globalAlpha = 1 - V.rej / .8; for (const b of G.eb) spr(SP.eb, b.x, b.y, S); x.globalAlpha = 1; }
  if (G.shells.length && !V.cel && G.mode !== 'dying') { // 포격: 떨어질 원의 테두리(점선이 돌아감) + 포물선으로 날아오는 포탄(그림자 점은 땅 위 자리)
    x.strokeStyle = C.cr; x.lineWidth = 2.6 * S; x.setLineDash([9 * S, 6 * S]); x.lineDashOffset = -T * 40 * S; x.beginPath(); for (const s of G.shells) { const [X, Y] = W2S(s.x, s.y); x.moveTo(X + MORT.RAD * S, Y); x.arc(X, Y, MORT.RAD * S, 0, 6.2832); } x.stroke(); x.setLineDash([]); x.lineDashOffset = 0;
    for (const s of G.shells) { const q = s.t / MORT.T, up = Math.sin(q * 3.1416); spr(SP.shell, s.x0 + (s.x - s.x0) * q, s.y0 + (s.y - s.y0) * q - up * 95, S, .85 + up * .55); } }
  // 레이저
  for (const b of G.beams) { const [X, Y] = W2S(b.x, b.y), a = Math.max(0, 1 - b.t / (b.e ? .36 : .22)), wd = b.wd * (b.e && b.h2 ? 1 + .4 * Math.max(0, 1 - (b.t - .17) / .09) : 1), X2 = X + b.ux * b.len * S, Y2 = Y + b.uy * b.len * S; /* 태양 광선: 금빛, 0.17초에 한 번 더 굵어지며 태움 */ x.save(); x.lineCap = 'round';
    if (b.e) { /* 태양 광선 그림(판정 굵기 b.wd 그대로): 가운데는 옅게(0.35) 비우고 밝은 테두리 두 줄 + 가는 심 — 밑의 적·보석이 비쳐 보이게. 좁은 화면(<700)은 0.55배, PC 0.8배 굵기 */
      const w2 = wd * (lay.cw < 700 ? .55 : .8) * S, nx = -b.uy * w2 * .5, ny = b.ux * w2 * .5;
      x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.strokeStyle = '#ff9d1a'; x.globalAlpha = a * .16; x.lineWidth = w2 * 1.5; x.stroke(); x.strokeStyle = EVO.laser.col; x.globalAlpha = a * .35; x.lineWidth = w2; x.stroke();
      x.beginPath(); x.moveTo(X + nx, Y + ny); x.lineTo(X2 + nx, Y2 + ny); x.moveTo(X - nx, Y - ny); x.lineTo(X2 - nx, Y2 - ny); x.globalAlpha = Math.min(1, a * 1.5); x.strokeStyle = '#ffc93a'; x.lineWidth = Math.max(1.6 * lay.dpr, 2.6 * S); x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = Math.max(lay.dpr, 1.1 * S); x.stroke();
      x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.globalAlpha = a * .6; x.lineWidth = Math.max(lay.dpr, 1.3 * S); x.stroke(); }
    else { x.strokeStyle = C.pk; x.beginPath(); x.moveTo(X, Y); x.lineTo(X2, Y2); x.globalAlpha = a * .3; x.lineWidth = wd * 2.2 * S; x.stroke(); x.globalAlpha = a; x.lineWidth = wd * S; x.stroke(); x.strokeStyle = '#fff'; x.lineWidth = wd * .35 * S; x.stroke(); }
    x.restore(); }
  // 번개
  for (const b of G.bolts) { const al = 1 - b.t / .18; x.strokeStyle = b.e ? EVO.chain.col : C.ye; x.beginPath(); b.pts.forEach((p, i) => { const [X, Y] = W2S(p[0] + (i ? (Math.random() - .5) * 8 : 0), p[1] + (i ? (Math.random() - .5) * 8 : 0)); if (i) { x.lineTo(X, Y); if (b.e) { x.lineTo(X + (Math.random() - .5) * 44 * S, Y + (Math.random() - .5) * 44 * S); x.moveTo(X, Y); } } else x.moveTo(X, Y); }); /* 폭풍 사슬: 보랏빛 굵은 줄기 + 마디마다 곁가지 + 흰 심 */ x.globalAlpha = al * .3; x.lineWidth = (b.e ? 9 : 8) * S; x.stroke(); x.globalAlpha = al; x.lineWidth = (b.e ? 3.6 : 2.5) * S; x.stroke(); if (b.e) { x.strokeStyle = '#fff'; x.lineWidth = 1.3 * S; x.stroke(); } x.globalAlpha = 1; }
  // 파편
  // 파편: 네모 대신 네온 선 조각(몸과 같은 화풍). 색·밝기 묶음마다 경로 한 번 + 밝은 것은 흰 심
  { const fb = {}; for (const f of G.fx) { if (f.t < 0) continue; const a = 1 - f.t / f.life, key = (f.rs ? (f.t < .25 ? '1' : '2') : a > .5 ? '1' : '0') + f.col; /* rs = 처치 조각: 0.25초 튀고 0.5초 바닥에 옅게 남음 */ (fb[key] || (fb[key] = [])).push(f); }
    x.lineCap = 'round'; const fw = G.fx.length < 140 ? 3.5 : 2.4; // 조각 굵기: 한산할 때 3.5px, 과밀이면 가늘게(그리기 비용)
    for (const key in fb) { const hi = key[0] === '1'; x.beginPath(); for (const f of fb[key]) { const [X, Y] = W2S(f.x, f.y), a = 1 - f.t / f.life, an = (f.a || 0) + (f.rs ? Math.min(f.t, .25) : f.t) * (f.w || 9), l = (f.l || 5) * S * (f.rs ? (f.t < .25 ? 1 : .8) : .45 + a * .55), c1 = Math.cos(an) * l, s1 = Math.sin(an) * l; x.moveTo(X - c1, Y - s1); x.lineTo(X + c1, Y + s1); }
      x.strokeStyle = key.slice(1); x.globalAlpha = hi ? .95 : key[0] === '2' ? .26 : .45; x.lineWidth = fw * S; x.stroke(); if (hi) { x.strokeStyle = '#fff'; x.globalAlpha = .8; x.lineWidth = fw * .34 * S; x.stroke(); } }
    x.globalAlpha = 1; }
  // 처치 순간 흰 고리
  x.strokeStyle = '#fff'; x.lineWidth = 3 * S; // 처치 자리 고리: 1.4배(반지름 2 → 2.8)
  for (const k of G.kr) { if (k.t >= .15) continue; const [X, Y] = W2S(k.x, k.y), q = k.t / .15, q2 = 1 - (1 - q) * (1 - q); x.globalAlpha = 1 - q; x.strokeStyle = k.c || '#fff'; x.beginPath(); x.arc(X, Y, Math.max(1, k.r * (.6 + 2.2 * q2) * S), 0, 7); x.stroke(); }
  x.globalAlpha = 1;
  // 피해 숫자(최대 40개 돌려 씀)
  x.shadowBlur = 0; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#000';
  // 큰 숫자부터 그리고, 이미 그린 숫자와 겹치면 건너뜀(최대 10개), 루미 얼굴 위는 비킴 — 겹쳐 '3333' 되는 것 막기
  DNL.length = 0; for (const n of G.dn) if (n.t < .5) DNL.push(n); DNL.sort(DN_CMP); const live = DNL, boxes = [], [HX, HY] = W2S(G.px, G.py);
  const hz = G.boss && !G.boss.dead ? (lay.cw > lay.ch && lay.ch <= 400 ? 106 : Math.max(140, 100 * clamp(Math.min(lay.cw, lay.ch) / 700, 1, 1.5) + 8)) * lay.dpr : 0; // 보스가 살아 있는 동안 위쪽 HUD 글자(시간·보스 체력·이름) 자리에는 피해 숫자를 안 그림
  for (const n of live) {
    if (boxes.length >= 10) break; let [X, Y] = W2S(n.x, n.y - n.t * 44); const q = n.t / .5;
    const bw = (String(n.v).length * .62 + .4) * (n.big ? 19 : 13) * (n.sz || 1) * S, bh = (n.big ? 19 : 13) * (n.sz || 1) * S;
    if (Math.abs(X - HX) < 18 * S + bw / 2 && Math.abs(Y - HY) < 18 * S + bh / 2) Y = HY - 18 * S - bh / 2 - 2 * S;
    if (Y - bh / 2 < hz) continue;
    if (boxes.some(b => Math.abs(b[0] - X) < (b[2] + bw) / 2 && Math.abs(b[1] - Y) < (b[3] + bh) / 2)) continue; boxes.push([X, Y, bw, bh]);
    x.globalAlpha = (q < .5 ? 1 : 2 - q * 2) * (n.big ? 1 : .85); x.font = `900 ${Math.round(Math.max((n.big ? 19 : 13) * (n.sz || 1) * S, (n.big ? 16 : 12) * lay.dpr) * (q < .12 ? 1 + (.12 - q) * 3 : 1))}px system-ui,sans-serif`;
    x.lineWidth = (n.big ? 4 : 3) * S; x.strokeText(n.v, X, Y); x.fillStyle = n.big ? C.ye : '#fff'; x.fillText(n.v, X, Y);
  }
  x.globalAlpha = 1;
  if (G.mode === 'play' || G.mode === 'lvl') for (const e of G.en) { // 첫 등장 이름표: 피해 숫자 위에 그림(12/15 비평: 숫자에 가려짐), 몸에서 12 더 위
      if (!e.tag) continue; const [X, Y] = W2S(e.x, e.y), d = lay.dpr; if (e.tg === undefined) { if (X < 36 * d || X > cv.width - 36 * d || Y < 96 * d || Y > cv.height - 30 * d) continue; e.tg = V.t; } // 이름표: 처음 화면 안에 들어온 순간부터 2.5초(마지막 0.5초 흐려짐)
      const q = V.t - e.tg; if (q > 2.5) { e.tag = 0; continue; } const nm = ET[e.type].name, ty = Y - (e.r * (e.type === 'twin' || e.type === 'mini' ? 1.3 : 1) + 27) * S, fz = Math.round(Math.max(14 * S, 17 * d)); /* 휴대폰에서도 글자 높이 12px 이상 */
      x.globalAlpha = Math.min(1, q / .2, (2.5 - q) / .5); x.font = `${fz}px ${FONT_K}`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.lineWidth = 4 * d; x.strokeStyle = '#000'; x.strokeText(nm, X, ty); x.fillStyle = '#fff'; x.fillText(nm, X, ty);
      x.fillStyle = ET[e.type].col; x.beginPath(); x.moveTo(X, ty + fz * .62 + 6 * S); x.lineTo(X - 5 * S, ty + fz * .62); x.lineTo(X + 5 * S, ty + fz * .62); x.closePath(); x.fill(); x.globalAlpha = 1; }
  // 가장자리 어둡게
  if (!VIG || VIG.w !== cv.width || VIG.h !== cv.height) { const g = x.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * .22, cv.width / 2, cv.height / 2, Math.hypot(cv.width, cv.height) / 2); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(.55, 'rgba(0,0,0,.2)'); g.addColorStop(1, 'rgba(0,0,0,.62)'); VIG = { w: cv.width, h: cv.height, g }; }
  if (!VIG.cv) { VIG.cv = mkc(cv.width, cv.height); const vc = VIG.cv.getContext('2d'); vc.fillStyle = VIG.g; vc.fillRect(0, 0, cv.width, cv.height); } x.drawImage(VIG.cv, 0, 0); // 미리 그린 그림을 그대로 찍음(매 프레임 방사형 채우기는 5~7ms)
  if (V.fl > 0 && V.flp) { x.globalAlpha = Math.min(1, V.fl / .05) * .75; spr(SP.wf, V.flp[0], V.flp[1], S, 11); x.globalAlpha = 1; } // 정예·보스 처치: 화면 전체 번쩍임 대신 처치 지점 중심 원형 빛 0.07초
  if (G.mode === 'dying') { x.fillStyle = '#000'; x.globalAlpha = Math.min(.4, (1.1 - G.dead) * .5); x.fillRect(0, 0, cv.width, cv.height); x.globalAlpha = 1; } // 빛이 꺼지듯 어두워짐
  if (V.cel) { const c = V.cel, t = c.t, W = cv.width, H = cv.height, d = lay.dpr, u2 = d * clamp(Math.min(lay.cw, lay.ch) / 520, .8, 1.8);
    if (VIG.gd === undefined) { const g = x.createRadialGradient(W / 2, H / 2, Math.min(W, H) * .28, W / 2, H / 2, Math.hypot(W, H) / 2); g.addColorStop(0, 'rgba(255,210,63,0)'); g.addColorStop(.7, 'rgba(255,210,63,.55)'); g.addColorStop(1, 'rgba(255,255,220,1)'); VIG.gd = g; }
    x.globalAlpha = Math.min(1, t / .3) * (V.rm ? .3 : .38 + .14 * Math.sin(t * 8)) * (c.shown ? .5 : 1); // 움직임 줄이기: 맥동 없이 옅게
    x.fillStyle = VIG.gd; x.fillRect(0, 0, W, H); x.globalAlpha = 1;
    if (!V.rm && !c.shown) { const D = Math.hypot(W, H), [LX, LY] = W2S(G.px, G.py); for (let i = 0; i < 2; i++) { const q = clamp((t - i * .13) / .5, 0, 1); if (q <= 0 || q >= 1) continue; const R = q * D; x.beginPath(); x.arc(LX, LY, R, 0, 6.2832); x.strokeStyle = C.ye; x.globalAlpha = (1 - q) * .45; x.lineWidth = (i ? 14 : 26) * d; x.stroke(); x.globalAlpha = 1 - q * q; x.lineWidth = (i ? 4 : 8) * d; x.stroke(); x.strokeStyle = '#fffbe0'; x.lineWidth = (i ? 1.5 : 3) * d; x.stroke(); } x.globalAlpha = 1; } // 루미 중심 금빛 고리 2겹: 0 → 화면 대각선, 0.5초
    if (!c.shown) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.strokeStyle = '#000000c0';
      const pz = t < .25 ? .6 + t / .25 * .55 : t < .4 ? 1.15 - (t - .25) / .15 * .15 : 1; x.globalAlpha = 1; x.font = `${Math.round(36 * u2 * pz)}px ${FONT_K}`; x.lineWidth = 10 * d; x.strokeStyle = '#000000d0'; x.strokeText('3분 생존 성공!', W / 2, H * .22); x.lineWidth = 4.5 * d; x.strokeStyle = '#fff'; x.strokeText('3분 생존 성공!', W / 2, H * .22); x.fillStyle = '#ffd23f'; x.fillText('3분 생존 성공!', W / 2, H * .22); x.strokeStyle = '#000000c0'; if (c.boss && t >= .3) { x.font = `${Math.round(Math.max(14 * d, 15 * u2))}px ${FONT_K}`; x.lineWidth = 3.5 * d; x.strokeText('오버로드 과열 정지!', W / 2, H * .22 + 27 * u2); x.fillStyle = '#ff9c9c'; x.fillText('오버로드 과열 정지!', W / 2, H * .22 + 27 * u2); } /* 보스를 못 잡고 성공: 보스가 화면 밖이어도 보이게 화면 고정 한 줄 */ // 제목: 처음부터 불투명 금색 + 흰 테(밖은 어두운 테)
      if (t >= .95) { const q = Math.min(1, (t - .95) / .6), v = Math.floor(G.score * (1 - Math.pow(1 - q, 3)));
        { const bw = Math.min(W * .94, 330 * u2), by = H * .22 + 36 * u2, bh = 78 * u2; x.globalAlpha = Math.min(1, (t - .95) / .15) * .62; x.fillStyle = '#05020f'; x.beginPath(); if (x.roundRect) x.roundRect(W / 2 - bw / 2, by, bw, bh, 12 * u2); else x.rect(W / 2 - bw / 2, by, bw, bh); x.fill(); x.globalAlpha = 1; } /* 점수·보너스 줄 뒤 어두운 띠(루미·보석 위에 글자가 놓여도 읽히게) */
        x.font = `${Math.round(26 * u2 * (q >= 1 && t < 1.67 ? 1.12 : 1))}px ${FONT_N}`; x.lineWidth = 5 * d; x.strokeText(v.toLocaleString(), W / 2, H * .22 + 58 * u2); x.fillStyle = q >= 1 ? '#fff' : C.cy; x.fillText(v.toLocaleString(), W / 2, H * .22 + 58 * u2);
        x.font = `${Math.round(Math.max(13 * d, 15 * u2))}px ${FONT_K}`; x.lineWidth = 4 * d; x.strokeText('생존 보너스 +5,000 포함', W / 2, H * .22 + 96 * u2); x.fillStyle = '#ffe98a'; x.fillText('생존 보너스 +5,000 포함', W / 2, H * .22 + 96 * u2); } } }
  // 보스 등장: 화면 가장자리 빨간 깜빡임 0.6초
  if (G.bossFx > 0 && !V.cel) { if (VIG.r === undefined) { const g = x.createRadialGradient(cv.width / 2, cv.height / 2, Math.min(cv.width, cv.height) * .3, cv.width / 2, cv.height / 2, Math.hypot(cv.width, cv.height) / 2); g.addColorStop(0, 'rgba(255,30,50,0)'); g.addColorStop(1, 'rgba(255,30,50,1)'); VIG.r = g; } x.globalAlpha = (G.bossFx / 1.5) * (.55 + .45 * Math.sin(G.bossFx * 12)); x.fillStyle = VIG.r; x.fillRect(0, 0, cv.width, cv.height); x.globalAlpha = 1; }
  // 글자
  for (const t of G.texts) {
    const a = Math.min(1, (t.big ? 2.2 : .9) - t.t); x.globalAlpha = Math.max(0, a); x.textAlign = 'center'; x.textBaseline = 'middle';
    if (t.ui) continue; // 큰 알림 글자는 아래 UI 층에서(무기 그림 위)
    else { const [X, Y] = W2S(t.x, t.y - t.t * 30); x.font = `${Math.max(13 * S, 12 * lay.dpr)}px ${FONT_K}`; x.fillStyle = t.col; x.fillText(t.s, X, Y); }
  }
  x.globalAlpha = 1;
  if (G.hurtT > 0) { if (!VIG.hc) { const w = cv.width, h = cv.height, hc = VIG.hc = mkc(w, h), c2 = hc.getContext('2d'), g = c2.createRadialGradient(1, 1, .72, 1, 1, 1.42); g.addColorStop(0, 'rgba(255,40,60,0)'); g.addColorStop(.45, 'rgba(255,40,60,.4)'); g.addColorStop(1, 'rgba(255,40,60,.95)'); c2.scale(w / 2, h / 2); c2.fillStyle = g; c2.fillRect(0, 0, 2, 2); } /* 화면 비율에 맞춘 타원: 세로 화면에서도 가장자리만 */ x.globalAlpha = Math.min(1, G.hurtT * 4); x.drawImage(VIG.hc, 0, 0); x.globalAlpha = 1; } // 맞을 때: 화면 전체가 아니라 가장자리만 붉게(가운데 알파 0, 미리 그린 한 장)
  if (G.flash > 0) { x.fillStyle = `rgba(255,255,255,${G.flash})`; x.fillRect(0, 0, cv.width, cv.height); }
  if (!V.cel) { let ui = 0; const d = lay.dpr, bk = lay.cw >= 900 && lay.ch > 500 ? 1.6 : 1, u = d * clamp(Math.min(lay.cw, lay.ch) / 700, 1, 1.5), ty0 = lay.cw < 350 ? 58 * u : 16 * u; // 큰 알림(진화·새 적·엘리트): 무기·번쩍임 위 UI 층, 타이머 바로 아래 띠 + 어두운 바탕(12/15 비평: 진화 무기 그림에 가려짐)
    const y0 = Math.max(ty0 + 46 * u + 11 * bk * d, G.boss && !G.boss.dead ? (bossY() + 36) * d * clamp(Math.min(lay.cw, lay.ch) / 700, 1, 1.5) + (10 + 12 * bk) * d : 0);
    x.textAlign = 'center'; x.textBaseline = 'middle'; x.lineJoin = 'round'; x.font = `${Math.round(22 * bk * d)}px ${FONT_K}`;
    for (const t of G.texts) { if (!t.ui || t.t < 0) continue; const a = Math.max(0, Math.min(1, 2.2 - t.t)), ty = y0 + (ui++ % 3) * 32 * bk * d, tw = x.measureText(t.s).width, ph = 30 * bk * d;
      x.globalAlpha = a * .62; x.fillStyle = '#05020f'; x.beginPath(); if (x.roundRect) x.roundRect(cv.width / 2 - tw / 2 - 12 * d, ty - ph / 2, tw + 24 * d, ph, 9 * d); else x.rect(cv.width / 2 - tw / 2 - 12 * d, ty - ph / 2, tw + 24 * d, ph); x.fill();
      x.globalAlpha = a; x.strokeStyle = '#000000b0'; x.lineWidth = 5 * bk * d; x.strokeText(t.s, cv.width / 2, ty); x.fillStyle = t.col; x.fillText(t.s, cv.width / 2, ty); }
    x.globalAlpha = 1; }
  hud(S);
  if (paused) {
    x.fillStyle = TH.bg; x.globalAlpha = .96; x.fillRect(0, 0, cv.width, cv.height); x.globalAlpha = 1; x.textAlign = 'center'; x.textBaseline = 'middle';
    const m0 = Math.min(lay.cw, lay.ch), pk = lay.dpr * clamp(m0 / 600, 1, 1.8), pt = lay.dpr * clamp(m0 / 760, 1, 1.45); // 1920×1080 에서 36px/20px, 휴대폰은 20px/14px 그대로
    x.fillStyle = C.ye; x.font = `${20 * pk}px ${FONT_N}`; x.fillText('PAUSE', cv.width / 2, cv.height * .42);
    x.fillStyle = '#cfc8ff'; x.font = `${14 * pt}px ${FONT_K}`; x.fillText(G.autoP ? '자동 멈춤은 횟수에 들어가지 않아요' : '남은 멈춤 ' + G.pauseLeft + '회 (한 판에 1번)', cv.width / 2, cv.height * .42 + 40 * pk);
    x.fillText('화면을 누르거나 아무 키나 누르면 계속', cv.width / 2, cv.height * .42 + 40 * pk + 26 * pt);
  } else if (G.cnt > 0) { x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = C.ye; x.font = `${42 * lay.dpr}px ${FONT_N}`; x.fillText(String(Math.ceil(G.cnt)), cv.width / 2, cv.height * .4); }
  else if (G.t < 4 && G.mode === 'play') {
    x.globalAlpha = Math.min(1, 4 - G.t); x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillStyle = '#fff'; x.font = `${Math.max(15, lay.ch / 50) * lay.dpr}px ${FONT_K}`;
    const t1 = matchMedia('(pointer:coarse)').matches ? '화면을 대고 끌어서 이동 · 공격은 자동!' : '방향키·WASD로 이동 · 공격은 자동!', fh = Math.max(15, lay.ch / 50) * lay.dpr, lg = Math.max(26 * lay.dpr, fh * 1.5), pw = Math.min(cv.width - 8 * lay.dpr, x.measureText(t1).width + fh * 1.4), hx = cv.width / 2, hy = cv.height * .7;
    x.fillStyle = 'rgba(6,8,24,.62)'; x.beginPath(); if (x.roundRect) x.roundRect(hx - pw / 2, hy - fh * .95, pw, lg + fh * 1.9, fh * .6); else x.rect(hx - pw / 2, hy - fh * .95, pw, lg + fh * 1.9); x.fill(); x.fillStyle = '#fff';
    x.fillText(t1, hx, hy); x.fillText('3분 버티면 성공', hx, hy + lg); x.globalAlpha = 1;
  }
}
let THOLD = null; // 사이트 알림 미루기(build.py 의 window.__toastHold): 판이 도는 동안은 쌓아 두고 끝 화면에서 띄움 → 멈춤·소리 버튼을 안 가림
function toastHold(b) { if (b === THOLD) return; THOLD = b; try { window.__toastHold = b; } catch (e) {} }
function loop(now) {
  raf = requestAnimationFrame(loop);
  let dt = Math.max(0, Math.min(.1, (now - last) / 1000)); last = now; // 시작 준비가 길면 첫 장면은 음수가 된다
  if (!G) return;
  toastHold(G.mode !== 'over');
  const sp = G.fast || 1;
  if (!paused && G.cnt > 0) { G.cnt -= dt; if (G.cnt <= 0) G.cnt = 0; }
  else if (!paused && G.mode === 'play') {
    acc += dt * sp; let n = 0; const maxN = 6 * sp;
    while (acc >= STEP && n < maxN) { update(STEP); acc -= STEP; n++; if (G.mode !== 'play') { acc = 0; break; } }
    if (n >= maxN) acc = 0;
  } else if (G.mode === 'dying') { G.dead -= dt; fxStep(dt); vStep(dt); G.flash = Math.max(0, G.flash - dt); G.hurtT = Math.max(0, G.hurtT - dt); G.shake = Math.max(0, G.shake - dt * .8); if (G.dead <= 0) finish(false); }
  else if (G.mode === 'clear' && V.cel && !V.cel.shown) { acc = 0; celStep(dt); }
  else if (G.mode === 'lvl' && V.cap) { acc = 0; V.cap.t += dt; fxStep(dt); vStep(dt); }
  else acc = 0;
  aTick(); // 배경음·심장 소리·똑딱(소리만, 게임 상태는 읽기만)
  // 카드·결과 패널이 떠 있는 동안은 뒤 화면이 멈춰 있으니 한 번만 그림(패널 연출·배터리 아끼기)
  const still = (G.mode === 'lvl' || G.mode === 'clear' || G.mode === 'over') && !panel.hidden;
  if (still && G.still) return; G.still = still;
  draw();
}
function fs() {
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return;
  const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return;
  try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(() => { if (lay.cw !== (ov.clientWidth || innerWidth) || lay.ch !== (ov.clientHeight || innerHeight)) layout(); }).catch(() => {}); /* 크기가 그대로면 다시 짜지 않는다: 판을 지워 한 장 까맣게 나오고 배경을 한 번 더 구웠다 */ } catch (e) {}
}
function open() {
  ov.hidden = false; document.documentElement.style.overflow = 'hidden';
  applySkin(); if (!DEBUG) fs(); layout(); audioInit(); paused = false; panel.hidden = true; newGame();
  last = performance.now(); acc = 0; cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
}
/* 판 도중 판을 버리는 단추는 두 번 탭(BK 12/14, AGENTS 0장 21): 첫 탭은 누른 단추 글자만 2초간 '한 번 더!'로 바꾸고(판은 계속), 2초 안에 다시 누르면 true.
   안내를 단추 안에 넣어 점수·시간 칸을 가리지 않음. 단추 크기는 그대로 고정(줄 밀림 없음), 글자 12px 이상. 판이 끝나거나 새 판이 시작되면 twoTapClear() 로 원래대로. */
const TT_ON = new Set();
function twoTapOff(el) { if (!el._tt) return; clearTimeout(el._tt.tm); el.innerHTML = el._tt.html; el.style.cssText = el._tt.css; if (el._tt.ti == null) el.removeAttribute('title'); else el.setAttribute('title', el._tt.ti); el._tt = null; TT_ON.delete(el); }
function twoTapClear() { TT_ON.forEach(twoTapOff); }
function twoTap(el, msg) {
  if (el._tt) { twoTapOff(el); return true; }
  twoTapClear();
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el);
  el._tt = { html: el.innerHTML, css: el.style.cssText, ti: el.getAttribute('title') };
  el.style.boxSizing = 'border-box'; el.style.width = r.width + 'px'; el.style.height = r.height + 'px'; el.style.minWidth = el.style.maxWidth = r.width + 'px';  // flex 는 건드리지 않음(세로 줄 flex 에선 flex-basis 가 높이가 됨)
  el.style.overflow = 'hidden'; el.style.whiteSpace = 'normal'; el.style.wordBreak = 'keep-all'; el.style.color = '#ffb36b'; el.style.borderColor = '#ff4fa3';  /* 경고색(분홍 테·주황 글자): 고른 단추(on)의 노랑과 다르게 */
  el.setAttribute('title', msg);  // aria-label(예: '나가기')은 그대로 둠
  const small = r.width < 64;  // 작은 ✕ 단추: 두 줄로 '한 번 / 더!'
  el.innerHTML = small ? '한 번<br>더!' : '한 번 더!';
  el.style.fontSize = Math.max(12, Math.min(parseFloat(cs.fontSize) || 13, small ? 12 : 14)) + 'px'; el.style.lineHeight = small ? '1.05' : cs.lineHeight; if (small) el.style.padding = '0';
  if (el.scrollWidth > el.clientWidth + 1 || el.scrollHeight > el.clientHeight + 1) { el.style.fontSize = '12px'; el.style.paddingLeft = el.style.paddingRight = '2px'; }
  TT_ON.add(el); el._tt.tm = setTimeout(() => twoTapOff(el), 2000);
  return false;
}
function close(why) {
  twoTapClear();
  cancelAnimationFrame(raf); ov.hidden = true; document.documentElement.style.overflow = ''; panel.hidden = true; toastHold(false);
  if (A.ctx && A.mus) { try { A.mus.gain.cancelScheduledValues(0); A.mus.gain.setValueAtTime(0, A.ctx.currentTime); A.mg = 0; } catch (e) {} } // 나갈 때 배경음 꼬리를 끔(다음에 열 때 옛 꼬리가 이어 울리지 않게, 새 판에서 0.2초에 다시 켜짐)
  aRun(0);
  const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} }
  const r = G && G.result; opts.onExit(r || null, why); G = null; paused = false;
}
function warm() { RES = fit(innerWidth, innerHeight).r; SP = buildSprites(); /* 판과 같은 배율로 시작 화면에서 미리 굽는다: 시작을 누른 순간 통째로 다시 굽지 않는다 */ try { document.fonts && document.fonts.load('10px "Press Start 2P"'); document.fonts && document.fonts.load('16px "Black Han Sans"', '생존 새 적 뿔소 쌍둥이 방울 포격수 붉은 길이 보이면 옆으로 쓰러지면 둘로 갈라져요 원 밖으로 나가요 진화 유성 펄스 수호 고리 폭풍 사슬 맥동 코어 회오리 톱날 태양 광선'); } catch (e) {} }
window.SurvivorGame = {
  boot(o) {
    opts = o; if (!ov) { mkDom(); warm(); }
    const api = { open };
    if (DEBUG) window.__sv = { open, close, G: () => G, pause, draw: () => draw(), audio() { const t = A.ctx ? A.ctx.currentTime : 0, cat = {}; let live = 0; for (const k in VCAP) { let n = 0; const a = A.v[k] || []; for (let i = 0; i < a.length; i += 2) if (a[i + 1] > t) n++; cat[k] = n; live += n; } return { ok: !!A.ctx, state: A.ctx ? A.ctx.state : '', live, peak: A.pk, made: A.nv, cat, max: VMAX, muted: A.muted, lim: !!A.lim, layer: A.mL, step: A.step, mg: A.mg, mf: A.mf }; }, sfx(k, v) { A.last[k] = 0; const n = A.nv; sfx(k, 0, v); return A.nv - n; }, bot(b) { G.bot = b; }, fast(n) { G.fast = n; }, god(b) { G.god = b; }, lock(ms) { PLOCK = ms; }, time(t) { G.t = t; }, give(k, n) { if (!WEAP[k] && !PASS[k]) return; for (let i = 0; i < (n || 1); i++) pick(WEAP[k] ? { t: 'w', k, l: G.w[k] || 0 } : { t: 'p', k, l: G.p[k] || 0 }); }, evo(k) { if (EVO[k] && G.w[k] >= MAXLV && !G.evo[k]) pick({ t: 'e', k }); }, cards(n) { return offers(n || 3, opts.rng('dbg')).map(o => o.t + ':' + o.k); }, spawn(t, dx, dy, o) { return ET[t] ? spawnAt(t, G.px + dx, G.py + dy, Object.assign({ nr: 1 }, o)) : null; }, step(n, dt) { for (let i = 0; i < n && G && G.mode !== 'over'; i++) { if (G.mode === 'play') update(dt || STEP); else if (G.mode === 'dying') { G.dead = 0; finish(false); } } }, layout };
    return api;
  },
};
/* 사이트 머리줄: 판 도중 나가기 전에 한 번 더 묻는 데 쓰는 "지금 판 진행 중?" (겉모습·규칙과 무관) */
window.__pgBusy = () => { try { return !!(G && (G.mode === 'play' || G.mode === 'lvl')); } catch (e) { return false; } };
})();
