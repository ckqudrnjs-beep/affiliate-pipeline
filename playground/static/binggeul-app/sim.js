/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 규칙(그림 없음). 고정 틱(1/60초)이라 같은 씨앗 + 같은 입력 = 같은 결과
// → 오늘의 탑 순위·1위 따라 보기(입력만 저장)·서버 확인(서버가 이 파일을 그대로 돌려 점수를 다시 셈).
// 그래서 여기서는 Math.random·시계·Math.pow·Math.hypot·Math.sin·Math.cos 을 쓰지 않는다(기기마다 끝자리가 달라질 수 있음). 삼각함수는 geo.js 의 dsin·dcos.
import { TIERS, SLOTS, slotR, slotA, lineA, pathAt, PATH_LEN, angDiff, dsin, dcos } from './geo.js';

export const DT = 1 / 60;
export const BASE = ['red', 'blue', 'yellow', 'green'];
export const WILD = { purple: 1, pink: 1 };   // 어느 색 줄에도 끼는 동물(10·20단계 보상)
export const COLORS = BASE;
export const HONEY = 10;
export const ROT_TIME = 0.2;          // 한 칸 돌기(초)
export const GAUGE_T = 7.0;           // 합동 게이지가 시간만으로 다 차는 데(초). 처치하면 더 빨리 참
export const LAST_WAVE = 30;          // 오늘의 탑 꼭대기
export const XP_LV = [3, 8];          // 합동에 낀 횟수가 이만큼 되면 2단·3단

// 동물(색) 능력. 숫자는 여기 한 곳에서만 바꾼다.
export const UNIT = {
  red:    { range: 3.2, rate: 0.9,  dmg: 3.0,  splash: 1.2 },             // 불꽃: 둘레 태움
  blue:   { range: 3.4, rate: 0.85, dmg: 2.1,  slow: 0.4, slowT: 1.4 },   // 눈뭉치: 느리게
  yellow: { range: 3.6, rate: 2.2,  dmg: 2.16 },                          // 콩알: 빠른 연사
  green:  { range: 3.0, rate: 0.7,  dmg: 3.6,  push: 0.7 },               // 풀잎: 뒤로 밀기
  purple: { range: 3.6, rate: 0.6,  dmg: 4.2,  stun: 0.45 },              // 부엉이: 졸음 가루(잠깐 멈춤)
  pink:   { range: 3.4, rate: 1.3,  dmg: 2.6,  chain: 2 },                // 토끼: 옆 젤리 둘에게 튐
};
export const LV_MUL = [1, 1.7, 2.6];    // 1·2·3단
export const MOB = {
  plain:  { hp: 26,   spd: 4.25, honey: 1,  r: 0.55 },
  fast:   { hp: 16,   spd: 7.0,  honey: 1,  r: 0.42 },
  fat:    { hp: 80,   spd: 2.75, honey: 2,  r: 0.78 },
  shield: { hp: 40,   spd: 3.62, honey: 1,  r: 0.6,  front: 0.2 },              // 앞에서 맞으면 20%만
  color:  { hp: 34,   spd: 4.0,  honey: 1,  r: 0.55 },                          // 같은 색에 3배, 다른 색엔 절반
  split:  { hp: 46,   spd: 3.5,  honey: 1,  r: 0.66, splits: 'plain' },
  armor:  { hp: 60,   spd: 3.2,  honey: 1,  r: 0.62, shell: 0.15 },             // 껍데기가 있는 동안 보통 공격은 15%만, 합동에 맞으면 깨짐
  healer: { hp: 36,   spd: 3.8,  honey: 1,  r: 0.5,  heal: 0.05, healR: 3.5 },  // 둘레 젤리를 초당 5%씩 되살림
  boss:   { hp: 900,  spd: 2.0,  honey: 5,  r: 1.25, boss: true },
  boss2:  { hp: 700,  spd: 2.2,  honey: 3,  r: 1.15, boss: true, splits: 'boss2b' },
  boss2b: { hp: 380,  spd: 2.9,  honey: 3,  r: 0.85, boss: true },
  boss3:  { hp: 1300, spd: 2.0,  honey: 10, r: 1.35, boss: true, rainbow: true },
};
// 주간 리그 조건(월요일 씨앗으로 하나). 숫자만 바꾸는 가벼운 조건들.
export const MODS = {
  none:   { name: '', desc: '' },
  noblue: { name: '눈뭉치 없는 주', desc: '이번 주에는 펭귄이 오지 않아요' },
  rush:   { name: '날쌘 젤리 주', desc: '젤리가 20% 빠르고 조금 약해요', spd: 1.2, hp: 0.85 },
  honey5: { name: '꿀 다섯 주', desc: '꿀이 5개뿐이에요', honey: 5 },
  crowd:  { name: '우르르 주', desc: '젤리가 1.5배 많고 작아요', count: 1.5, hp: 0.7 },
  slowg:  { name: '묵직한 합동 주', desc: '게이지가 천천히 차고 합동이 1.4배 세요', gauge: 1.4, combo: 1.4 },
};
export const WEEK_MODS = ['rush', 'noblue', 'crowd', 'honey5', 'slowg'];

const ipow = (b, e) => { let r = 1; for (let i = 0; i < e; i++) r *= b; return r; };
// 씨앗 난수(mulberry32)
export function rng(seed) { let a = seed >>> 0; return () => { a |= 0; a = a + 0x6D2B79F5 | 0; let t = Math.imul(a ^ a >>> 15, 1 | a); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; }; }
const kst = d => new Date(d.getTime() + 9 * 3600e3);
export function dayKey(d = new Date()) { const k = kst(d); return k.getUTCFullYear() * 10000 + (k.getUTCMonth() + 1) * 100 + k.getUTCDate(); }
export const daySeed = dayKey;
// 그 주 월요일(KST) 날짜 8자리
export function weekKey(d = new Date()) { const k = kst(d); const back = (k.getUTCDay() + 6) % 7; return dayKey(new Date(d.getTime() - back * 86400e3)); }
export const weekSeed = d => 900000000 + weekKey(d) % 1000000;
// 주마다 조건이 차례로 돈다(1970-01-05 월요일부터 센 주 번호)
export const weekMod = (d = new Date()) => WEEK_MODS[Math.floor((kst(d).getTime() / 86400e3 - 4) / 7) % WEEK_MODS.length];

// 단계 구성(씨앗으로 정해짐): [{type, at(초), color?, hpMul}]
export function makeWave(n, R, M = MODS.none) {
  const out = []; const hpMul = ipow(1.13, n - 1) * (M.hp || 1);
  const bossN = n % 10 === 0 ? n / 10 : 0;
  const count = Math.round((5 + n * 1.25) * (M.count || 1)), gap = Math.max(0.45, 1.25 - n * 0.025) / (M.count || 1);
  const pool = ['plain'];
  if (n >= 3) pool.push('fast');
  if (n >= 4) pool.push('shield');
  if (n >= 6) pool.push('fat');
  if (n >= 7) pool.push('color');
  if (n >= 9) pool.push('split');
  if (n >= 12) pool.push('armor');
  if (n >= 14) pool.push('healer');
  let t = 0;
  // 단계마다 '주제'가 있어 읽기 쉬움: 앞 절반은 한 종류 무리, 뒤 절반은 섞임. 새 종류가 처음 나오는 단계는 그 종류가 주제.
  const fresh = { 3: 'fast', 4: 'shield', 6: 'fat', 7: 'color', 9: 'split', 12: 'armor', 14: 'healer' }[n];
  const theme = fresh || pool[Math.floor(R() * pool.length)];
  for (let i = 0; i < count; i++) {
    let type = i < count / 2 ? theme : pool[Math.floor(R() * pool.length)];
    if (type === 'healer' && i % 3) type = 'plain';             // 되살림 젤리는 드문드문
    out.push({ type, at: t, color: type === 'color' ? BASE[Math.floor(R() * 4)] : null, hpMul });
    t += gap * (type === 'fast' ? 0.6 : type === 'fat' ? 1.6 : 1) * (0.8 + R() * 0.4);
  }
  if (bossN) {
    const kind = ['boss', 'boss2', 'boss3'][(bossN - 1) % 3];
    out.push({ type: kind, at: t + 1.5, color: null, hpMul: hpMul * bossN, bossN });
  }
  return out;
}

// 새 동물이 오는 순서(씨앗). 색마다 4마리씩(미리 선 여우 둘 포함) = 16, 여기에 10·20단계 보상 둘 = 18자리.
export function arrivals(R, M = MODS.none) {
  const bag = ['red', 'blue', 'blue', 'blue', 'yellow', 'yellow', 'yellow', 'green', 'green', 'green', 'green'];
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
  const out = ['red', 'blue', 'yellow'].concat(bag);   // 처음 셋은 정해 둠(첫 합동이 30초 안에 나오게)
  if (M === MODS.noblue) { const alt = ['red', 'yellow', 'green']; let a = 0; for (let i = 0; i < out.length; i++) if (out[i] === 'blue') out[i] = alt[a++ % 3]; }
  return out;
}
const giftGap = i => 8 + i * 0.6;      // i 번째 동물이 오기까지(초)

export function newGame(seed, opts = {}) {
  const R = rng(seed), M = MODS[opts.mod] || MODS.none;
  const G = {
    seed, R, M, mod: opts.mod || 'none', last: opts.endless ? 0 : LAST_WAVE,
    tick: 0, t: 0, honey: M.honey || HONEY, honeyMax: M.honey || HONEY, wave: 0, waveT: 0, spawnQ: [], nextWaveAt: 4,
    rot: TIERS.map(() => 0), rotVis: TIERS.map(() => 0),
    slots: TIERS.map(() => Array(SLOTS).fill(null)), placed: 2,
    mobs: [], nextId: 1, arrive: arrivals(R, M), arriveI: 0, hand: [], handMax: 3, nextGiftAt: 0, bonus: [],
    gauge: 1, lines: Array(SLOTS).fill(null), refund: 0,
    score: 0, kills: 0, combos: 0, best: 0, over: false, win: false, cleared: 0, ev: [], inputs: [],
  };
  // 시작: 1층 앞과 2층 왼쪽에 여우를 하나씩 미리 세워 둠(2층을 한 칸 돌리면 첫 합동), 손에 여우 하나
  G.slots[0][0] = unit('red'); G.slots[1][1] = unit('red');
  G.hand.push(G.arrive[G.arriveI++]);
  G.nextGiftAt = giftGap(1);
  return G;
}
const unit = c => ({ c, lv: 0, xp: 0, cd: 0, shot: 0, cheer: 0, buff: 0 });

// ── 입력(모두 틱에 묶어 기록 → 따라 보기·서버 확인). 기록 한 줄 = [틱, 0 돌리기|1 앉히기, 층, 방향 또는 자리]
export function input(G, a) {
  if (G.over) return false;
  const ok = apply(G, a);
  if (ok) G.inputs.push(a.type === 'rot' ? [G.tick, 0, a.k, a.d > 0 ? 1 : -1] : [G.tick, 1, a.k, a.j]);
  return ok;
}
function apply(G, a) {
  const k = a.k | 0; if (!(k >= 0 && k < TIERS.length)) return false;
  if (a.type === 'rot') { const d = a.d > 0 ? 1 : -1; G.rot[k] = ((G.rot[k] + d) % SLOTS + SLOTS) % SLOTS; G.ev.push({ e: 'rot', k, d }); return true; }
  if (a.type === 'place') {
    const j = a.j | 0; if (!(j >= 0 && j < SLOTS) || !G.hand.length || G.slots[k][j]) return false;
    G.slots[k][j] = unit(G.hand.shift()); G.placed++; G.ev.push({ e: 'place', k, j, c: G.slots[k][j].c });
    return true;
  }
  return false;
}
export function replayInput(G, rec) { // 기록 한 줄을 그대로 다시 넣음(틱은 부르는 쪽이 맞춤)
  if (G.over) return false;
  const ok = apply(G, rec[1] === 0 ? { type: 'rot', k: rec[2], d: rec[3] } : { type: 'place', k: rec[2], j: rec[3] });
  if (ok) G.inputs.push(rec);
  return ok;
}
// 입력 기록 전체를 처음부터 돌려 결과만 냄(서버 확인·1위 속도 비교). maxTick 을 넘으면 멈춤.
export function replay(seed, opts, inputs, maxTick = 60 * 60 * 45) {
  const G = newGame(seed, opts); let i = 0;
  const lastIn = inputs.length ? inputs[inputs.length - 1][0] : 0;
  while (!G.over && G.tick < maxTick) {
    while (i < inputs.length && inputs[i][0] <= G.tick) { replayInput(G, inputs[i]); i++; }
    step(G); G.ev.length = 0;
    if (G.tick > lastIn + 60 * 60 * 8) break;   // 입력이 끝나고 8분이 지나도 안 끝나면 그만(끝나지 않은 기록)
  }
  return G;
}

// 지금 한 줄(살) m 에 선 동물들
export function lineAt(G, m) {
  const out = [];
  for (let k = 0; k < TIERS.length; k++) { const j = ((m - G.rot[k]) % SLOTS + SLOTS) % SLOTS; const u = G.slots[k][j]; if (u) out.push({ k, j, u }); }
  return out;
}
// 그 줄의 합동: 같은 색 2마리 이상(부엉이·토끼는 어느 색에나 낌)이면 {color, n, members}
export function comboOf(G, m) {
  const L = lineAt(G, m); const cnt = {}; let wild = 0;
  for (const x of L) { if (WILD[x.u.c]) wild++; else cnt[x.u.c] = (cnt[x.u.c] || 0) + 1; }
  let best = null;
  for (const c of BASE) if (cnt[c] && cnt[c] + wild >= 2 && (!best || cnt[c] + wild > best.n)) best = { color: c, n: cnt[c] + wild };
  if (best) best.members = L.filter(x => x.u.c === best.color || WILD[x.u.c]);
  return best;
}

const P = {};
function mobPos(m) { pathAt(m.s, P); m.x = P.x; m.y = P.y; m.z = P.z; m.a = P.a; m.out = P.out; }

function hurt(G, m, dmg, color, fromA, combo) {
  if (m.dead) return;
  const D = MOB[m.type];
  let f = 1;
  if (D.front && fromA !== undefined) { // 앞방패: 진행 방향 앞쪽(각도가 더 큰 쪽)에서 오면 막힘
    const d = angDiff(fromA, m.a); if (d > 0.05) f *= D.front;
  }
  if (m.shell && !combo) f *= D.shell;
  const mc = D.rainbow ? m.rainbowC : m.type === 'color' ? m.color : null;
  if (mc) f *= color === mc ? 3 : 0.5;
  m.hp -= dmg * f; m.hit = 1;
  if (f < 0.4) G.ev.push({ e: 'block', id: m.id });
  if (m.hp <= 0) kill(G, m);
}
function kill(G, m) {
  const D = MOB[m.type];
  m.dead = true; G.kills++; G.score += D.boss ? 500 : 10; G.gauge = Math.min(1, G.gauge + 0.035);
  G.ev.push({ e: 'die', id: m.id, type: m.type, x: m.x, y: m.y, z: m.z });
  if (D.splits) for (let i = 0; i < 2; i++) spawn(G, { type: D.splits, hpMul: m.hpMul * (D.boss ? 1 : 0.5), wv: m.wv, bossN: m.bossN }, Math.max(0, m.s - 0.4 - i * (D.boss ? 1.6 : 0.6)));
}
function spawn(G, w, s = 0) {
  const D = MOB[w.type], M = G.M;
  const m = { id: G.nextId++, wv: w.wv || G.wave, type: w.type, s, hp: D.hp * w.hpMul, max: D.hp * w.hpMul, spd: D.spd * (M.spd || 1), slowT: 0, slow: 0, stunT: 0, burn: 0, color: w.color, hpMul: w.hpMul, hit: 0, bossN: w.bossN || 0, rainbowC: 'red', shell: !!D.shell };
  if (D.boss) m.spd *= 1 + Math.max(0, m.bossN - 3) * 0.05;   // 끝없는 탑의 4번째 보스부터 조금씩 빨라짐
  mobPos(m); G.mobs.push(m); G.ev.push({ e: 'spawn', id: m.id, type: m.type });
  return m;
}

// ── 한 틱
export function step(G) {
  if (G.over) return;
  G.tick++; G.t += DT;
  const M = G.M;
  // 층 돌아가는 값(규칙은 rot 정수로 바로 판단, rotVis 는 사거리 계산과 '다 돌았나' 판정에 씀)
  for (let k = 0; k < TIERS.length; k++) {
    let d = G.rot[k] - G.rotVis[k]; d = ((d + SLOTS / 2) % SLOTS + SLOTS) % SLOTS - SLOTS / 2;
    const sp = DT / ROT_TIME; G.rotVis[k] = Math.abs(d) < sp ? G.rot[k] : G.rotVis[k] + (d > 0 ? sp : -sp);
    G.rotVis[k] = ((G.rotVis[k] % SLOTS) + SLOTS) % SLOTS;
  }
  // 단계
  if (!G.spawnQ.length && G.t >= G.nextWaveAt) {
    G.wave++; G.waveT = 0; G.spawnQ = makeWave(G.wave, G.R, M);
    G.ev.push({ e: 'wave', n: G.wave, boss: G.wave % 10 === 0 ? ['boss', 'boss2', 'boss3'][(G.wave / 10 - 1) % 3] : null });
    G.nextWaveAt = Infinity;
  }
  if (G.spawnQ.length) {
    G.waveT += DT;
    while (G.spawnQ.length && G.spawnQ[0].at <= G.waveT) spawn(G, G.spawnQ.shift());
    // 다 나오면 11초 뒤 다음 단계(보스 단계 뒤엔 숨 돌릴 틈). 그 전에 다 잡으면 더 일찍. 꼭대기 단계 뒤에는 더 안 나옴.
    if (!G.spawnQ.length) G.nextWaveAt = G.last && G.wave >= G.last ? Infinity : G.t + (G.wave % 10 === 0 ? 22 : 11);
  }
  let alive = 0, low = G.spawnQ.length ? G.wave : G.wave + 1;
  for (const m of G.mobs) if (!m.dead) { alive++; if (m.wv < low) low = m.wv; }
  // 막아 낸 단계 = 그 단계 몬스터가 다 나왔고 다 없어진 가장 높은 단계
  if (low - 1 > G.cleared) {
    for (let n = G.cleared + 1; n < low; n++) {
      G.score += 50 + n * 10; G.ev.push({ e: 'clear', n });
      if (n === 10) G.bonus.push('purple');     // 보스를 막은 보상: 어느 색 줄에도 끼는 동물
      if (n === 20) G.bonus.push('pink');
    }
    G.cleared = low - 1;
    if (G.last && G.cleared >= G.last) { G.score += G.honey * 500; G.over = true; G.win = true; G.ev.push({ e: 'over', win: true }); return; }
  }
  if (!G.spawnQ.length && alive === 0 && G.wave > 0 && G.nextWaveAt !== Infinity) G.nextWaveAt = Math.min(G.nextWaveAt, G.t + (G.wave % 10 === 0 ? 6 : 2.5));
  // 새 동물(손에 최대 3): 보상 동물이 먼저, 그다음 정해진 순서
  if (G.hand.length < G.handMax) {
    if (G.bonus.length) { const c = G.bonus.shift(); G.hand.push(c); G.ev.push({ e: 'gift', c, bonus: true }); }
    else if (G.arriveI < G.arrive.length && G.t >= G.nextGiftAt) { const c = G.arrive[G.arriveI++]; G.hand.push(c); G.ev.push({ e: 'gift', c }); G.nextGiftAt = G.t + giftGap(G.arriveI); }
  }

  // 몬스터 이동
  for (const m of G.mobs) {
    if (m.dead) continue;
    const D = MOB[m.type];
    if (m.slowT > 0) m.slowT -= DT;
    if (D.rainbow) m.rainbowC = BASE[Math.floor(G.t / 4) % 4];
    if (m.burn > 0) { m.burn -= DT; hurt(G, m, 14 * DT * Math.sqrt(m.hpMul), 'red', undefined, true); if (m.dead) continue; }
    m.hit = Math.max(0, m.hit - DT * 5);
    if (m.stunT > 0) { m.stunT -= DT; continue; }
    m.s += m.spd * (m.slowT > 0 ? 1 - m.slow : 1) * DT;
    if (m.s >= PATH_LEN) {
      m.dead = true; G.honey -= D.honey; G.ev.push({ e: 'steal', id: m.id, n: D.honey });
      if (G.honey <= 0) { G.honey = 0; G.over = true; G.ev.push({ e: 'over', win: false }); return; }
      continue;
    }
    mobPos(m);
  }
  // 되살림 젤리
  for (const h of G.mobs) {
    if (h.dead || !MOB[h.type].heal) continue; const D = MOB[h.type];
    for (const m of G.mobs) if (!m.dead && m !== h && m.hp < m.max && Math.abs(m.s - h.s) <= D.healR) m.hp = Math.min(m.max, m.hp + m.max * D.heal * DT);
  }
  // 수비대 공격
  for (let k = 0; k < TIERS.length; k++) {
    const y = TIERS[k].y + 0.6, r = slotR(k);
    for (let j = 0; j < SLOTS; j++) {
      const u = G.slots[k][j]; if (!u) continue;
      u.shot = Math.max(0, u.shot - DT * 4); u.cheer = Math.max(0, u.cheer - DT * 1.2);
      const U = UNIT[u.c]; const a = slotA(j, G.rotVis[k]); const x = dcos(a) * r, z = dsin(a) * r;
      const fast = u.buff > 0 ? 1.5 : 1; u.buff = Math.max(0, u.buff - DT);
      u.cd -= DT * fast; if (u.cd > 0) continue;
      // 사거리 안에서 가장 앞선(꿀단지에 가까운) 몬스터
      let best = null;
      for (const m of G.mobs) { if (m.dead) continue; const dx = m.x - x, dz = m.z - z, dy = (m.y - y) * 0.6; if (dx * dx + dz * dz + dy * dy <= U.range * U.range && (!best || m.s > best.s)) best = m; }
      if (!best) continue;
      u.cd = 1 / U.rate; u.shot = 1;
      const dmg = U.dmg * LV_MUL[u.lv];
      G.ev.push({ e: 'shot', k, j, c: u.c, to: best.id, x, y, z, tx: best.x, ty: best.y, tz: best.z });
      if (U.splash) { for (const m of G.mobs) { if (m.dead) continue; const dx = m.x - best.x, dy = m.y - best.y, dz = m.z - best.z; if (dx * dx + dy * dy + dz * dz < U.splash * U.splash) hurt(G, m, m === best ? dmg : dmg * 0.6, u.c, a); } }
      else hurt(G, best, dmg, u.c, a);
      if (U.chain) { let n = 0; for (const m of G.mobs) { if (n >= U.chain) break; if (m.dead || m === best || Math.abs(m.s - best.s) > 2.6) continue; hurt(G, m, dmg * 0.6, u.c, a); n++; } }
      if (best.dead) continue;
      const B = MOB[best.type].boss;
      if (U.slow) { best.slowT = U.slowT * (B ? 0.5 : 1); best.slow = U.slow * (B ? 0.5 : 1); }
      if (U.stun) best.stunT = Math.max(best.stunT, U.stun * (B ? 0.4 : 1));
      if (U.push) best.s = Math.max(0, best.s - U.push * (B ? 0.15 : 1) * (1 + u.lv * 0.3));
    }
  }
  // 합동(한 줄): 게이지가 찬 상태에서, 돌리거나 앉혀서 한 줄이 '새로' 맞춰지는(색이 바뀌거나 마릿수가 느는) 순간에만 터진다.
  // 맞춰진 채 서 있기만 하면 터지지 않고 그 줄 동물만 빨라진다 → 돌리는 손이 핵심.
  G.gauge = Math.min(1, G.gauge + DT / (GAUGE_T * (M.gauge || 1)));
  let rotating = false;
  for (let k = 0; k < TIERS.length; k++) if (Math.abs(G.rotVis[k] - G.rot[k]) > 0.01) rotating = true;
  let fired = false;
  for (let m = 0; m < SLOTS; m++) {
    const c = comboOf(G, m), prev = G.lines[m];
    if (!c) { if (!rotating) G.lines[m] = null; continue; }
    for (const x of c.members) x.u.buff = 0.2;
    if (rotating) continue;                      // 다 돈 뒤에 판정
    const fresh = !prev || prev.color !== c.color || c.n > prev.n;
    G.lines[m] = { color: c.color, n: c.n };
    if (!fresh) continue;
    if (G.gauge >= 1) { fireCombo(G, m, c); fired = true; }
    else G.ev.push({ e: 'weak', m });            // 맞췄지만 게이지가 덜 참
  }
  if (fired) G.gauge = G.refund;
  G.refund = 0;
  // 정리
  if (G.tick % 60 === 0) G.mobs = G.mobs.filter(m => !m.dead);
}

function fireCombo(G, m, c) {
  G.combos++;
  const A = lineA(m); let lvSum = 0; for (const x of c.members) lvSum += x.u.lv;
  const power = (c.n >= 3 ? 3.2 : 1.6) * (1 + lvSum * 0.35) * (G.M.combo || 1);
  const width = c.n >= 3 ? 0.42 : 0.3; // 줄 둘레 각도(라디안)
  const base = 58 * power * ipow(1.09, G.wave - 1);
  let hits = 0, kills = 0;
  for (const mob of G.mobs) {
    if (mob.dead || mob.out) continue;
    if (Math.abs(angDiff(mob.a, A)) > width) continue;
    hits++;
    if (mob.shell) { mob.shell = false; G.ev.push({ e: 'crack', id: mob.id }); }
    hurt(G, mob, base, c.color, undefined, true);
    if (mob.dead) { kills++; continue; }
    const B = MOB[mob.type].boss;
    if (c.color === 'blue') { mob.slowT = 3.5; mob.slow = B ? 0.4 : 0.8; }
    if (c.color === 'green') mob.s = Math.max(0, mob.s - (B ? 1 : 4.5) * (c.n >= 3 ? 1.4 : 1));
    if (c.color === 'red') mob.burn = 3;
  }
  if (c.color === 'yellow') G.refund = Math.min(0.6, kills * 0.08 + (c.n >= 3 ? 0.15 : 0.05));   // 노란 합동: 다음 합동이 빨리 옴
  for (const x of c.members) {
    const u = x.u; u.cheer = 1; u.xp++;
    const lv = u.xp >= XP_LV[1] ? 2 : u.xp >= XP_LV[0] ? 1 : 0;
    if (lv > u.lv) { u.lv = lv; G.ev.push({ e: 'lvup', k: x.k, j: x.j, lv }); }
  }
  G.score += 20 * c.n + hits * 5; if (hits > G.best) G.best = hits;
  G.ev.push({ e: 'combo', m, color: c.color, n: c.n, hits, kills, A });
}

// 도달한 단계(화면 위 숫자와 같음). 꼭대기 단계까지 다 막으면(완주) 꼭대기 단계 + 1.
export const stageOf = G => (G.win ? G.last + 1 : Math.max(1, G.wave));
// 끝 점수: 도달한 단계가 먼저, 같으면 점수. 순위표는 이 값 하나로 줄을 세운다(단계 = 점수 ÷ 100000 의 몫).
export function finalScore(G) { return stageOf(G) * 100000 + Math.min(99999, G.score); }
export { PATH_LEN, lineA as lineAngle };
