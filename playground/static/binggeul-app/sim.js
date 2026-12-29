/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 빙글 탑 규칙(그림 없음). 고정 틱(1/60초)이라 같은 씨앗 + 같은 입력 = 같은 결과
// → 오늘의 탑 순위·1위 따라 보기(입력만 저장)·서버 확인(서버가 이 파일을 그대로 돌려 점수를 다시 셈).
// 그래서 여기서는 Math.random·시계·Math.pow·Math.hypot·Math.sin·Math.cos 을 쓰지 않는다(기기마다 끝자리가 달라질 수 있음). 삼각함수는 geo.js 의 dsin·dcos.
//
// 규칙 3판(12/27 밤) 한눈에:
//  · 젤리는 '떼'로 온다. 떼는 흰 젤리(아무 줄이나 통함)이거나 한 가지 색(같은 색 줄만 통함: 1.5배, 다른 색 줄은 0.15배로 거의 튕김).
//  · 게이지 하나 = 합동 한 줄. 새로 맞춘 줄이 여럿이면 '겨눈 곳'(손가락을 뗀 자리)에서 가장 가까운 줄 하나만 터진다.
//  · 맞춰 둔 줄은 한 칸 뺐다가 다시 맞추면 다시 '새 줄'이 된다(철컥-탕). 게이지가 덜 찼으면 차는 순간 터진다(예약).
//  · 층을 잡고 있는 동안에는 터지지 않는다 → 맞춰 놓고 기다렸다가, 떼가 줄을 지날 때 손을 떼면 쾅.
//  · 오래 모을수록 큰 합동: 게이지는 세 칸까지 찬다. 터질 때 찬 칸 수(1~3)만큼 세고 넓다 → 작게 자주냐, 참았다 크게냐.
//  · 꿀 도둑: 꼭대기에 닿은 말랑이는 꿀을 안고 길을 거꾸로 내려간다. 길 밖으로 나가기 전에 잡으면 꿀이 돌아온다. 꿀단지가 비어도 도둑이 길에 있으면 아직 안 끝났다.
//  · 연속: 셋 이상(왕은 하나만 맞아도)에게 제대로 먹힌 합동이 이어지면 다음 게이지가 그만큼 먼저 차 있다. 헛방이면 끊긴다 → 잘할수록 빨라지는 손맛.
import { TIERS, SLOTS, slotR, slotA, lineA, pathAt, PATH_LEN, angDiff, dsin, dcos, SEGS } from './geo.js';

export const DT = 1 / 60;
export const RULES = 3;               // 규칙 판 번호. 숫자나 규칙을 바꿔 같은 입력이 다른 결과를 내게 되면 1 올린다 → 순위판 열쇠가 갈려서 옛 기록을 새 규칙으로 잘못 돌리지 않음
export const MAX_TICK = 60 * 60 * 45; // 한 판은 45분까지(끝없는 탑). 화면과 서버가 같은 틱에서 끝냄
export const BASE = ['red', 'blue', 'yellow', 'green'];
export const WILD = { purple: 1, pink: 1 };   // 어느 색 줄에도 끼는 동물(10·20단계 보상)
export const COLORS = BASE;
export const HONEY = 10;
export const ROT_TIME = 0.2;          // 한 칸 돌기(초)
export const GAUGE_T = 5.0;           // 게이지 한 칸이 시간만으로 다 차는 데(초). 처치하면 더 빨리 참
export const GAUGE_MAX = 3;           // 세 칸까지 모음
export const LAST_WAVE = 30;          // 오늘의 탑 꼭대기
export const XP_LV = [3, 8];          // 합동에 낀 횟수가 이만큼 되면 2단·3단
export const FIRST_WAVE_AT = 0.2;     // 첫 떼가 나오는 때(초)
export const GAUGE_START = 0.28;       // 처음 게이지. 시작하고 3.6초에 다 참 = 첫 떼 다섯이 첫 줄(여우 줄) 위를 지나는 때(tools 로 잰 값: 5마리 맞음)

// 밸런스 숫자는 여기 한 곳에서만 바꾼다(tools/binggeul_bot.mjs 로 여러 씨앗을 돌려 맞춤).
export const TUNE = {
  hpGrow: [1.15, 1.145, 1.21],   // 단계마다 젤리 체력: 10단계까지 / 20단계까지 / 그 뒤
  comboBase: 52,       // 1단계 두 마리 줄 합동 한 방(흰 말랑이 체력 26)
  comboGrow: 1.08,     // 단계마다 합동 세기(체력보다 덜 자람 → 동물을 키워야 따라감)
  big: 2,              // 세 마리 줄 배수
  lvCombo: 0.25,       // 줄에 선 동물의 단(0·1·2) 합마다 +25%
  col: [0.25, 0.02, 0.6],   // 색 떼 비율: 처음 / 단계마다 더하기 / 끝
  same: 1.5, other: 0.15,  // 색 젤리: 같은 색 줄 / 다른 색 줄(거의 튕김)
  killGauge: 0.03,     // 하나 잡을 때마다 게이지(합동으로 잡아도 참 → 떼를 잘 맞추면 다음 합동이 빨리 옴)
  gaugeCap: 0.4,       // 합동 직후 게이지는 여기까지만
  lvDmg: [0.75, 2.7, 5.2], lvWide: [0, 0.20, 0.42],   // 게이지 한·두·세 칸 합동의 세기 배수, 빛줄기 반폭 더하기
  over: 1.7,           // 첫 칸이 찬 뒤 둘째·셋째 칸이 차는 빠르기 배수(참는 보람)
  miss: 2.35,          // 두 칸 이상 모은 것이 헛방이면 잃는 칸 수(두 칸짜리는 다 잃고 조금 늦게, 세 칸짜리는 반 칸쯤 남음). 안 보고 모으는 꼼수 막기
  whiff: 0.35,          // 헛방(제대로 맞은 말랑이 0)이면 다음 게이지가 이만큼 늦게 시작
  pack0: 1.6, packN: 0.2,   // n단계 떼 수 = pack0 + n × packN
  auto: 0.45,             // 보통 공격 세기
  half2: 0.36, half3: 0.5,   // 두·세 마리 줄 빛줄기 반폭(라디안)
  thiefHp: 0.6,        // 꿀을 먹고 기운이 남: 훔친 순간 체력이 적어도 이만큼
  thiefAuto: 0.2,      // 꿀 도둑에게 보통 공격은 이만큼만(잡는 것은 합동의 몫)
  thief: 1.8,          // 꿀을 안고 달아나는 빠르기 배수
  thiefHit1: 3,       // 한 칸 합동은 꿀 도둑에게 이만큼 더 세다(급할 때 작게)
  tough: 1.4,          // 두 칸 이상 합동은 왕·뚱·사탕껍질에게 이만큼 더 세다(튼튼한 것에 크게)
  stealGauge: 0.8, stealEvery: 3,   // 꿀을 뺏긴 순간 게이지를 여기까지 채워 줌(3초에 한 번) → 바로 쫓을 수 있게
  any3: 0.8,           // 세 칸 합동은 다른 색 말랑이에게도 이만큼 들어감(색 상관없음 → 다 모은 보람, 외우기 쉬운 규칙)
  wait: 0.1, wait0: 0.1,   // 통하는 말랑이가 빛에 들어올 때까지 기다렸다 터짐(초): 게이지보다 먼저 맞춰 둔 줄 / 방금 손으로 맞춘 줄
  bump: 5, bumpR: 16,  // 꿀을 뺏긴 순간 꼭대기 근처(bumpR 안) 다른 말랑이를 이만큼 밀어냄(한꺼번에 다 털리지 않게)
  streak: 0.04, streakMax: 6, streakHits: 3,   // 연속 1마다 다음 게이지 +4%(6연속까지), 이어지는 조건 = 제대로 맞은 말랑이 수
  ease: [0.7, 0.05, 7], // 처음 단계들은 체력이 낮음: 1단계 70%에서 단계마다 +5%, 7단계부터 100%
  early: [4, 6],       // 처음 단계들의 숨 고르기: 6단계까지는 다음 단계가 4초 늦게 옴(다 잡으면 그대로 일찍 옴 → 잘하는 사람은 안 기다림)
  thief1: [1.3, 5],    // 5단계까지 꿀 도둑 빠르기(처음 하는 사람이 쫓아갈 틈). 그 뒤는 thief
  waveGap: 4, bossGap: 10, clearGap: 1.2, bossClearGap: 3,   // 다음 단계까지(초)
  miniKing: 0.4,       // 꼬마 왕(5·15·25단계) 체력 = 10단계 왕의 이만큼
  bossPacks: 0.6,      // 왕이 오는 단계는 떼를 줄여 왕에게 집중하게
};

// 동물(색) 능력.
export const UNIT = {
  red:    { range: 3.2, rate: 0.9,  dmg: 3.0,  splash: 1.2 },             // 횃불: 둘레 태움
  blue:   { range: 3.4, rate: 0.85, dmg: 2.1,  slow: 0.4, slowT: 1.4 },   // 눈뭉치: 느리게
  yellow: { range: 3.6, rate: 2.2,  dmg: 2.16 },                          // 콩알: 빠른 연사
  green:  { range: 3.0, rate: 0.7,  dmg: 3.6,  push: 0.7 },               // 단추 던지기: 뒤로 밀기
  purple: { range: 3.6, rate: 0.6,  dmg: 4.2,  stun: 0.45 },              // 부엉이: 졸음 가루(잠깐 멈춤)
  pink:   { range: 3.4, rate: 1.3,  dmg: 2.6,  chain: 2 },                // 토끼: 옆 젤리 둘에게 튐
};
export const LV_MUL = [1, 1.7, 2.6];    // 1·2·3단
// 젤리. 모양 = 종류, 색 = 약한 색(없으면 흰 젤리). pack = [떼 마릿수 최소, 최대, 떼 안 간격(초)]
export const MOB = {
  plain:  { hp: 26,   spd: 4.25, honey: 1,  r: 0.55, pack: [4, 6, 0.34] },
  fast:   { hp: 15,   spd: 6.6,  honey: 1,  r: 0.42, pack: [5, 7, 0.2] },
  fat:    { tough: 1, hp: 84,   spd: 2.9,  honey: 2,  r: 0.78, pack: [2, 3, 0.8] },
  shield: { hp: 40,   spd: 3.62, honey: 1,  r: 0.6,  pack: [3, 4, 0.42], front: 0.2 },              // 앞에서 맞으면 20%만(합동은 그대로 들어감)
  fickle: { hp: 36,   spd: 4.0,  honey: 1,  r: 0.55, pack: [3, 4, 0.42], fickle: 3 },               // 변덕: 3초마다 색이 바뀜
  split:  { hp: 46,   spd: 3.5,  honey: 1,  r: 0.66, pack: [2, 3, 0.6],  splits: 'plain' },
  armor:  { tough: 1, hp: 60,   spd: 3.2,  honey: 1,  r: 0.62, pack: [2, 3, 0.55], shell: 0.15 },             // 껍데기가 있는 동안 보통 공격은 15%만, 합동에 맞으면 깨짐
  healer: { hp: 36,   spd: 4.25, honey: 1,  r: 0.5,  pack: [4, 5, 0.36], heal: 0.06, healR: 3.5 },  // 둘레 젤리를 초당 6%씩 되살림(흰 말랑이 떼 한가운데에 섞여 옴)
  // 왕: 막으면 꿀을 조금 되찾는다(gain)
  boss:   { hp: 540,  spd: 2.0,  honey: 5,  r: 1.25, boss: true, gain: 2 },
  // 주간 리그 왕(5·10·15·25단계에서 '왕' 자리에 대신 옴)
  umb:    { hp: 540,  spd: 2.0,  honey: 5,  r: 1.25, boss: true, gain: 2, umb: [3.2, 3.0, 0.25] },   // 우산 왕: [접고 있는 초, 펴고 있는 초, 펴고 있을 때 들어오는 피해]
  horn:   { hp: 470,  spd: 1.9,  honey: 5,  r: 1.25, boss: true, gain: 2, horn: [4.2, 6] },         // 나팔 왕: [나팔 부는 간격, 합동에 맞으면 쉬는 초]. 불 때마다 꼬마 둘을 부름
  hop:    { hp: 500,  spd: 2.0,  honey: 5,  r: 1.25, boss: true, gain: 2, hop: [1.9, 0.75, 0.25] },  // 용수철 왕: [웅크린 초, 나는 초, 나는 동안 들어오는 피해]
  boss2:  { hp: 240,  spd: 2.2,  honey: 3,  r: 1.15, boss: true, splits: 'boss2b' },                // 갈라지면 색이 다른 둘
  boss2b: { hp: 110,  spd: 2.9,  honey: 3,  r: 0.85, boss: true, gain: 1 },
  boss3:  { hp: 240,  spd: 2.0,  honey: 10, r: 1.35, boss: true, rainbow: 4, gain: 2 },             // 4초마다 약한 색이 바뀜
};
const FRESH = { 4: 'fast', 6: 'shield', 7: 'fat', 8: 'fickle', 9: 'split', 12: 'armor', 14: 'healer' };   // 그 단계 첫 떼로 처음 나옴
// 주간 리그 조건(월요일 씨앗으로 하나). 숫자만 바꾸는 가벼운 조건들.
export const MODS = {
  none:   { name: '', desc: '' },
  noblue: { name: '펭귄 없이 막기', desc: '이번 주에는 펭귄도 파란 말랑이도 오지 않아요' },
  rush:   { name: '빠른 말랑이', desc: '말랑이가 20% 빠르고 조금 약해요', spd: 1.2, hp: 0.85 },
  honey5: { name: '꿀 5개로 버티기', desc: '꿀이 5개뿐이에요', honey: 5 },
  crowd:  { name: '떼로 몰려오기', desc: '말랑이 떼가 1.5배 많고 작아요', count: 1.5, hp: 0.85 },
  slowg:  { name: '느리고 센 합동', desc: '게이지가 천천히 차고 합동이 2배 세요', gauge: 1.4, combo: 2 },
};
// 주간 리그의 길 모양. zone = [바퀴(0~2), 줄 번호, 반폭(라디안)]: 그 줄 앞의 길 한 토막
export const ROADS = {
  mole:  { name: '두더지 굴길', desc: '굴 속에서는 안 맞아요. 나오는 자리를 노려요', zones: [[0, 1, 0.40], [1, 5, 0.44]], hide: true, hp: 0.95 },
  sticky: { name: '꿀 웅덩이 길', desc: '웅덩이를 밟으면 느려져요. 그 위에 줄을 맞춰요', zones: [[0, 0, 0.32], [1, 1, 0.36], [2, 5, 0.5]], slow: 0.5, hp: 1.15 },
  mirror: { name: '거꾸로 도는 길', desc: '길이 반대로 돌아요. 익힌 손을 바꿔 봐요', mirror: true },
};
export const KINGS = {
  umb:  { name: '우산 왕', desc: '우산을 접었을 때 터뜨려요' },
  horn: { name: '나팔 왕', desc: '합동을 맞히면 나팔이 멎어요' },
  hop:  { name: '용수철 왕', desc: '웅크렸을 때 터뜨려요' },
};
// 한 주 = 왕 하나 + 길이나 조건 하나(둘만 바뀌어야 한눈에 들어옴). 조건 8가지와 왕 3가지가 따로 돌아 24주 동안 같은 짝이 없다
export const WEEK_MODS = ['mole', 'rush', 'sticky', 'noblue', 'mirror', 'crowd', 'slowg', 'honey5'];
export const WEEK_KINGS = ['umb', 'horn', 'hop'];
const LAPS = SEGS.filter(g => g.kind === 'lap').map(g => { let s = 0; for (const x of SEGS) { if (x === g) break; s += x.len; } return { s, len: g.len }; });
// 조건 이름('mole+umb')을 풀어 한 덩어리로. zones 는 길 위 자리 [처음 s, 끝 s]
const made = {};
export function modOf(id = 'none') {
  if (made[id]) return made[id]; const [a, k] = String(id).split('+'), R = ROADS[a], K = KINGS[k], M = Object.assign({}, R || MODS[a] || MODS.none, { id, noblue: a === 'noblue', road: R ? a : null, king: K ? k : null });
  M.zones = ((R && R.zones) || []).map(([lap, m, w]) => { const f = (m + 0.5) / SLOTS, h = w / (Math.PI * 2), L = LAPS[lap]; return [L.s + (f - h) * L.len, L.s + (f + h) * L.len, lap, m, w]; });
  M.cols = M.noblue ? ['red', 'yellow', 'green'] : BASE; return made[id] = M;
}
export const colsOf = M => M.cols;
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
export const weekMod = (d = new Date()) => { const n = Math.floor((kst(d).getTime() / 86400e3 - 4) / 7); return WEEK_MODS[n % WEEK_MODS.length] + '+' + WEEK_KINGS[n % WEEK_KINGS.length]; };

// ── 판 이름·씨앗·조건. 화면(main.js·rank.js)과 서버(functions/api/bgrun.js)가 이 두 함수만 쓴다.
//    board = 기록을 넣는 곳(1위 따라 보기도 여기서): d날짜 오늘의 탑 · w월요일 주간 리그 · e날짜 끝없는 탑. 뒤의 .숫자 = 규칙 판(RULES)
//    list = 순위표를 읽는 곳(끝없는 탑은 전체 기간 'all')
export function boardOf(kind, d = new Date()) {
  const day = dayKey(d);
  if (kind === 'day') return { kind, board: `d${day}.${RULES}`, list: `d${day}.${RULES}`, seed: daySeed(d), opts: { mod: 'none', endless: false } };
  if (kind === 'week') { const w = weekKey(d); return { kind, board: `w${w}.${RULES}`, list: `w${w}.${RULES}`, seed: weekSeed(d), opts: { mod: weekMod(d), endless: false } }; }
  if (kind === 'endless') return { kind, board: `e${day}.${RULES}`, list: 'all', seed: daySeed(d) + 300000000, opts: { mod: 'none', endless: true } };
  return null;
}
export const kindOf = board => ({ d: 'day', w: 'week', e: 'endless' })[String(board).charAt(0)] || null;
// 이름으로 판을 되찾는다. 지금 열린 판, 또는 막 끝난 판만: 자정·월요일을 넘겨 끝낸 판은 2시간, 끝없는 탑은 7일 뒤까지 받는다(프로필을 나중에 만든 사람의 기록을 지키려고).
// 기기 시계가 조금 빨라도 되게 여는 때는 10분 이르게. 닫힌 판·없는 날짜·다른 규칙 판이면 null
export function boardAt(board, now = new Date()) {
  const m = /^([dwe])(\d{4})(\d\d)(\d\d)\.\d{1,3}$/.exec(String(board)); if (!m) return null;
  const t0 = Date.UTC(+m[2], m[3] - 1, +m[4]) - 9 * 3600e3, kind = kindOf(board), B = boardOf(kind, new Date(t0 + 12 * 3600e3));
  if (B.board !== board) return null;
  const end = t0 + (kind === 'week' ? 7 : 1) * 86400e3, late = kind === 'endless' ? 7 * 86400e3 : 2 * 3600e3, t = now.getTime();
  return t >= t0 - 600e3 && t < end + late ? B : null;
}

// 단계 구성(씨앗으로 정해짐): [{type, at(초), color, hpMul}]. 젤리는 떼로 오고, 떼 하나는 한 종류·한 색.
const hpAt = n => ipow(TUNE.hpGrow[0], Math.min(n, 10) - 1) * ipow(TUNE.hpGrow[1], Math.max(0, Math.min(n, 20) - 10)) * ipow(TUNE.hpGrow[2], Math.max(0, n - 20));
export function makeWave(n, R, M = modOf()) {
  const ease = n < TUNE.ease[2] ? TUNE.ease[0] + TUNE.ease[1] * (n - 1) : 1;
  const out = [], hpMul = hpAt(n) * ease * (M.hp || 1), cm = M.count || 1;
  const bossN = n % 10 === 0 ? n / 10 : 0, mini = n % 10 === 5;   // 5·15·25단계 = 꼬마 왕
  const pool = ['plain', 'plain']; for (const k in FRESH) if (n >= +k) pool.push(FRESH[k]);
  const cols = M.cols, king = M.king || 'boss';
  const packs = Math.max(1, Math.round((TUNE.pack0 + n * TUNE.packN) * cm * (bossN || mini ? TUNE.bossPacks : 1)));
  const gap = Math.max(1.2, 3 - n * 0.07) / cm;
  const pc = n < 3 ? 0 : Math.min(TUNE.col[2], TUNE.col[0] + n * TUNE.col[1]);     // 색 떼 비율: 3단계부터, 뒤로 갈수록 많이
  let t = 0;
  for (let p = 0; p < packs; p++) {
    const r1 = R(), r2 = R(), r3 = R(), r4 = R(), r5 = R();     // 떼마다 난수를 같은 수만큼 씀(조건이 달라도 순서가 안 밀리게)
    const type = p === 0 && FRESH[n] ? FRESH[n] : pool[Math.floor(r1 * pool.length)];
    const K = MOB[type].pack, size = K[0] + Math.floor(r2 * (K[1] - K[0] + 1));
    let color = r3 < pc ? cols[Math.floor(r4 * cols.length)] : null;
    if (n === 3 && p === 0) color = 'red';                     // 첫 색 떼는 빨강(처음 서 있는 여우 줄)
    if (type === 'fickle') color = cols[Math.floor(r4 * cols.length)];
    for (let i = 0; i < size; i++) out.push({ type: type === 'healer' && i !== (size >> 1) ? 'plain' : type, at: t + i * K[2], color, hpMul, pk: p });
    t += size * K[2] + gap * (0.8 + r5 * 0.4);
  }
  if (mini) out.push({ type: king, at: t + 0.5, color: (c => (n > 5 ? c : null))(cols[Math.floor(R() * cols.length)]), hpMul: hpMul * TUNE.miniKing, bossN: 1, mini: true, pk: packs });
  if (bossN) {
    const kind = [king, 'boss2', 'boss3'][(bossN - 1) % 3], a = Math.floor(R() * cols.length), b = (a + 1 + Math.floor(R() * (cols.length - 1))) % cols.length;
    out.push({ type: kind, at: t + 1, color: null, hpMul: hpMul * bossN, bossN, pk: packs, twin: [cols[a], cols[b]] });
  }
  return out;
}

// 새 동물이 오는 순서(씨앗). 색마다 4마리씩(미리 선 여우 둘 포함) = 16, 여기에 10·20단계 보상 둘 = 18자리.
export function arrivals(R, M = modOf()) {
  const bag = ['red', 'blue', 'blue', 'blue', 'yellow', 'yellow', 'yellow', 'green', 'green', 'green', 'green'];
  for (let i = bag.length - 1; i > 0; i--) { const j = Math.floor(R() * (i + 1)); const t = bag[i]; bag[i] = bag[j]; bag[j] = t; }
  const out = ['red', 'blue', 'yellow'].concat(bag);   // 처음 셋은 정해 둠(첫 합동이 30초 안에 나오게)
  if (M.noblue) { const alt = ['red', 'yellow', 'green']; let a = 0; for (let i = 0; i < out.length; i++) if (out[i] === 'blue') out[i] = alt[a++ % 3]; }
  return out;
}
const giftGap = i => 7 + i * 0.45;      // i 번째 동물이 오기까지(초)

export function newGame(seed, opts = {}) {
  const R = rng(seed), M = modOf(opts.mod);
  const G = {
    seed, R, M, mod: opts.mod || 'none', last: opts.endless ? 0 : LAST_WAVE,
    tick: 0, t: 0, honey: M.honey || HONEY, honeyMax: M.honey || HONEY, wave: 0, waveT: 0, spawnQ: [], nextQ: null, saved: 0, lost: [], by: 0, nextWaveAt: FIRST_WAVE_AT,
    rot: TIERS.map(() => 0), rotVis: TIERS.map(() => 0),
    slots: TIERS.map(() => Array(SLOTS).fill(null)), placed: 2,
    mobs: [], nextId: 1, arrive: arrivals(R, M), arriveI: 0, hand: [], handMax: 3, nextGiftAt: 0, bonus: [],
    gauge: GAUGE_START, lines: Array(SLOTS).fill(null), refund: 0, hold: false, aim: -1, armed: false, waitT: 0, helpAt: -9,
    score: 0, kills: 0, combos: 0, best: 0, streak: 0, bestStreak: 0, over: false, win: false, cleared: 0, ev: [], inputs: [], log: [], dmgC: 0, dmgA: 0,
  };
  // 시작: 1층 앞과 2층 왼쪽에 여우를 하나씩 미리 세워 둠(2층을 한 칸 돌리면 첫 합동), 손에 여우 하나
  G.slots[0][0] = unit('red'); G.slots[1][1] = unit('red');
  G.hand.push(G.arrive[G.arriveI++]);
  G.nextGiftAt = giftGap(1); G.nextQ = makeWave(1, R, M);
  return G;
}
const unit = c => ({ c, lv: 0, xp: 0, cd: 0, shot: 0, cheer: 0, buff: 0 });

// ── 입력(모두 틱에 묶어 기록 → 따라 보기·서버 확인). 기록 한 줄 =
//    [틱, 0, 층, 방향(±1), 겨눈 줄(-1~5)] 돌리기 · [틱, 1, 층, 자리] 앉히기 · [틱, 2, 잡음(1)/놓음(0), 겨눈 줄(-1~5)] 층을 잡고 놓기
//    [틱, 3, 층, 방향, 겨눈 줄] 잡으면서 돌리기(2 와 0 을 한 줄로: 한 번 쓸기 = 기록 두 줄)
const aimOf = h => (h === 0 || h === 1 || h === 2 || h === 3 || h === 4 || h === 5 ? h : -1);
export function input(G, a) {
  if (G.over) return false;
  const rec = a.type === 'rot' ? [G.tick, a.on ? 3 : 0, a.k | 0, a.d > 0 ? 1 : -1, aimOf(a.h)] : a.type === 'place' ? [G.tick, 1, a.k | 0, a.j | 0] : a.type === 'hold' ? [G.tick, 2, a.on ? 1 : 0, aimOf(a.h)] : null;
  if (!rec || !apply(G, rec)) return false;
  G.inputs.push(rec); return true;
}
function apply(G, rec) {
  const ty = rec[1];
  if (ty === 2) { G.hold = rec[2] === 1; const h = aimOf(rec[3]); if (h >= 0 || !G.hold) G.aim = h; return true; }
  const k = rec[2]; if (!(k === 0 || k === 1 || k === 2)) return false;
  if (ty === 0 || ty === 3) {
    if (ty === 3) G.hold = true;
    const d = rec[3] > 0 ? 1 : -1; G.rot[k] = ((G.rot[k] + d) % SLOTS + SLOTS) % SLOTS; G.aim = aimOf(rec[4]);
    G.ev.push({ e: 'rot', k, d }); relax(G); return true;
  }
  if (ty === 1) {
    const j = rec[3]; if (!(j >= 0 && j < SLOTS && j === (j | 0)) || !G.hand.length || G.slots[k][j]) return false;
    G.slots[k][j] = unit(G.hand.shift()); G.placed++; G.aim = ((j + G.rot[k]) % SLOTS + SLOTS) % SLOTS;
    G.ev.push({ e: 'place', k, j, c: G.slots[k][j].c }); relax(G); return true;
  }
  return false;
}
export function replayInput(G, rec) { // 기록 한 줄을 그대로 다시 넣음(틱은 부르는 쪽이 맞춤)
  if (G.over || !rec || !apply(G, rec)) return false;
  G.inputs.push(rec); return true;
}
// 입력 기록 전체를 처음부터 돌려 결과만 냄(서버 확인·1위 속도 비교). maxTick 을 넘으면 멈춤.
export function replay(seed, opts, inputs, maxTick = MAX_TICK) {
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
// 풀리거나 줄어든 줄은 '터뜨린 줄' 기록에서 내린다 → 다시 맞추면 새 줄. 돌리거나 앉힐 때마다 바로 부름(빠르게 까딱여도 놓치지 않게).
function relax(G) {
  for (let m = 0; m < SLOTS; m++) {
    const prev = G.lines[m]; if (!prev) continue; const c = comboOf(G, m);
    if (!c || c.color !== prev.color) G.lines[m] = null; else if (c.n < prev.n) prev.n = c.n;
  }
}
export const isFresh = (c, prev) => !!c && (!prev || prev.color !== c.color || c.n > prev.n);   // 새로 맞춘 줄인가(터뜨린 적 없는 줄, 색이 바뀐 줄, 마릿수가 는 줄)
export const beamHalf = (n, lv = 1) => (n >= 3 ? TUNE.half3 : TUNE.half2) + TUNE.lvWide[lv - 1];     // 줄 빛줄기 반폭(라디안). lv = 게이지 칸 수
export const levelOf = G => Math.max(1, Math.min(GAUGE_MAX, Math.floor(G.gauge + 1e-9)));   // 지금 터지면 몇 칸짜리인가
// 지금 게이지가 차 있다면 터질 줄(없으면 -1). 새로 맞춘 줄 가운데 겨눈 줄(aim)에서 가장 가까운 것,
// 겨눈 곳이 없으면(키보드로 겨누기 전) 마릿수가 많은 줄. 여기서 말랑이를 대신 찾아 주면 안 보고 까딱이기만 해도 이기게 됨(12/28 밸런스 r1).
export function pickLine(G, aim = G.aim) {
  let best = -1, bd = 99, bn = 0;
  for (let m = 0; m < SLOTS; m++) {
    const c = comboOf(G, m); if (!isFresh(c, G.lines[m])) continue;
    if (aim >= 0) {
      let d = Math.abs(m - aim); if (d > SLOTS / 2) d = SLOTS - d;
      if (d < bd || (d === bd && c.n > bn)) { best = m; bd = d; bn = c.n; }
    } else if (c.n > bn) { best = m; bn = c.n; }
  }
  return best;
}

const P = {};
const shove = (m, d) => { m.s = m.carry ? Math.min(PATH_LEN - 0.01, m.s + d) : Math.max(0, m.s - d); };   // 밀기: 오르던 말랑이는 아래로, 꿀 도둑은 위로
// 길 특수 토막 위인가 · 굴 속이라 안 맞는가 · 지금 왕이 막는 자세인가(우산을 폈거나 공중에 떴거나)
const inZone = (M, s) => { for (const z of M.zones) if (s >= z[0] && s <= z[1]) return true; return false; };
export const hidden = (G, m) => !!G.M.hide && inZone(G.M, m.s);
export function guarding(m) { const D = MOB[m.type]; return D.umb ? m.ct % (D.umb[0] + D.umb[1]) >= D.umb[0] : D.hop ? m.ct % (D.hop[0] + D.hop[1]) >= D.hop[0] : false; }
export const thiefSpd = m => (m.wv <= TUNE.thief1[1] ? TUNE.thief1[0] : TUNE.thief);   // 꿀을 안고 달아나는 빠르기 배수
const threat = m => (m.carry ? 1000 - m.s : m.s);   // 먼저 쏠 차례: 꿀 도둑(밖에 가까울수록) → 꼭대기에 가까운 말랑이
function mobPos(m) { pathAt(m.s, P); m.x = P.x; m.y = P.y; m.z = P.z; m.a = P.a; m.out = P.out; }
// 지금 그 젤리가 약한 색(없으면 null)
export function weakOf(G, m) {
  const D = MOB[m.type];
  const L = colsOf(G.M);   // 이번 판에 오는 색만 돈다(펭귄 없는 주에는 파랑이 안 나옴)
  if (D.rainbow) return L[Math.floor(G.t / D.rainbow) % L.length];
  if (D.fickle) return L[(Math.floor(G.t / D.fickle) + m.id) % L.length];
  return m.color || null;
}

function hurt(G, m, dmg, color, fromA, combo) {   // combo = 합동의 칸 수(보통 공격이면 없음)
  if (m.dead) return;
  const D = MOB[m.type];
  let f = 1;
  if (D.front && fromA !== undefined) { // 앞방패: 진행 방향 앞쪽(각도가 더 큰 쪽)에서 오면 막힘
    const d = angDiff(fromA, m.a) * (m.carry ? -1 : 1); if (d > 0.05) f *= D.front;
  }
  if (m.shell && !combo) f *= D.shell;
  if (combo && (D.umb || D.hop) && guarding(m)) f *= (D.umb || D.hop)[2];
  if (combo && D.horn && f > 0) m.mute = D.horn[1];
  if (m.carry && !combo) f *= TUNE.thiefAuto;
  if (combo) { const mc = weakOf(G, m); if (mc) f *= color === mc ? TUNE.same : combo >= 3 ? TUNE.any3 : TUNE.other; }   // 색은 합동에만 걸림(보통 공격은 그대로)
  let b = 1; if (combo) { if (m.carry && combo === 1) b = TUNE.thiefHit1; else if (combo >= 2 && (D.boss || D.tough)) b = TUNE.tough; } dmg *= b;
  const d = Math.min(m.hp, dmg * f); if (combo) G.dmgC += d; else G.dmgA += d;   // 통계(밸런스 봇용): 합동이 낸 피해·보통 공격이 낸 피해
  m.hp -= dmg * f; m.hit = 1;
  if (f < 0.5) G.ev.push({ e: 'block', id: m.id });
  if (m.hp <= 0) kill(G, m);
  return f;
}
function kill(G, m) {
  const D = MOB[m.type];
  m.dead = true; G.kills++; G.score += D.boss ? 500 : 10; G.gauge = Math.min(GAUGE_MAX, G.gauge + TUNE.killGauge);
  G.ev.push({ e: 'die', id: m.id, type: m.type, mini: m.mini, carry: m.carry, by: G.by, s: m.s, x: m.x, y: m.y, z: m.z });
  if (m.carry) { G.honey = Math.min(G.honeyMax, G.honey + m.carry); G.saved += m.carry; G.score += 40 * m.carry; G.ev.push({ e: 'save', n: m.carry, x: m.x, y: m.y, z: m.z }); m.carry = 0; }
  if (D.gain && !m.mini && G.honey > 0) { const n = Math.min(D.gain, G.honeyMax - G.honey); if (n > 0) { G.honey += n; G.ev.push({ e: 'honey', n }); } }
  if (D.splits) for (let i = 0; i < 2; i++) spawn(G, { type: D.splits, hpMul: m.hpMul * (D.boss ? 1 : 0.5), wv: m.wv, bossN: m.bossN, color: D.boss && m.twin ? m.twin[i] : m.color }, Math.max(0, m.s - 0.4 - i * (D.boss ? 1.6 : 0.6)));
}
function spawn(G, w, s = 0) {
  const D = MOB[w.type], M = G.M;
  const m = { id: G.nextId++, wv: w.wv === undefined ? G.wave : w.wv, type: w.type, s, hp: D.hp * w.hpMul, max: D.hp * w.hpMul, spd: D.spd * (M.spd || 1), slowT: 0, slow: 0, stunT: 0, burn: 0, color: w.color || null, hpMul: w.hpMul, hit: 0, bossN: w.bossN || 0, twin: w.twin || null, mini: !!w.mini, ct: 0, mute: 0, carry: 0, shell: !!D.shell };
  if (D.boss) m.spd *= 1 + Math.max(0, m.bossN - 3) * 0.05;   // 끝없는 탑의 4번째 보스부터 조금씩 빨라짐
  mobPos(m); G.mobs.push(m); G.ev.push({ e: 'spawn', id: m.id, type: m.type });
  return m;
}

// 다음에 올 떼 n 개(화면의 '다음' 칸): [{type, color, boss}]. 이미 나오기 시작한 떼는 뺀다.
export function upcoming(G, n = 2) {
  const out = []; let last = -1;
  const take = (Q, half) => { for (const w of Q) { if (out.length >= n) return; if (w.pk === last) continue; if (!half || w.pk !== G.curPk) out.push({ type: w.type, color: w.color, boss: !!MOB[w.type].boss, n: Q.filter(x => x.pk === w.pk).length }); last = w.pk; } last = -1; };
  take(G.spawnQ, true); if (!G.last || G.wave < G.last) take(G.nextQ, false);
  return out;
}

// ── 한 틱
export function step(G) {
  if (G.over) return;
  G.tick++; G.t += DT;
  if (G.tick >= MAX_TICK) { G.over = true; G.ev.push({ e: 'over', win: false, long: true }); return; }
  const M = G.M;
  // 층 돌아가는 값(규칙은 rot 정수로 바로 판단, rotVis 는 사거리 계산과 '다 돌았나' 판정에 씀)
  for (let k = 0; k < TIERS.length; k++) {
    let d = G.rot[k] - G.rotVis[k]; d = ((d + SLOTS / 2) % SLOTS + SLOTS) % SLOTS - SLOTS / 2;
    const sp = DT / ROT_TIME; G.rotVis[k] = Math.abs(d) < sp ? G.rot[k] : G.rotVis[k] + (d > 0 ? sp : -sp);
    G.rotVis[k] = ((G.rotVis[k] % SLOTS) + SLOTS) % SLOTS;
  }
  // 단계
  if (!G.spawnQ.length && G.t >= G.nextWaveAt) {
    G.wave++; G.waveT = 0; G.spawnQ = G.nextQ; G.nextQ = makeWave(G.wave + 1, G.R, M);   // 다음 단계를 한 발 먼저 짜 둠 → '다음 떼' 칸
    G.ev.push({ e: 'wave', n: G.wave, boss: G.wave % 10 === 0 ? [M.king || 'boss', 'boss2', 'boss3'][(G.wave / 10 - 1) % 3] : G.wave % 10 === 5 ? 'mini' : null });
    G.nextWaveAt = Infinity;
  }
  if (G.spawnQ.length) {
    G.waveT += DT;
    while (G.spawnQ.length && G.spawnQ[0].at <= G.waveT) { const w = G.spawnQ.shift(); G.curPk = w.pk; spawn(G, w); }
    // 다 나오면 몇 초 뒤 다음 단계(보스 단계 뒤엔 숨 돌릴 틈). 그 전에 다 잡으면 더 일찍. 꼭대기 단계 뒤에는 더 안 나옴.
    if (!G.spawnQ.length) G.curPk = -1; if (!G.spawnQ.length) G.nextWaveAt = G.last && G.wave >= G.last ? Infinity : G.t + (G.wave % 5 === 0 ? TUNE.bossGap : TUNE.waveGap) + (G.wave <= TUNE.early[1] ? TUNE.early[0] : 0);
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
  if (!G.spawnQ.length && alive === 0 && G.wave > 0 && G.nextWaveAt !== Infinity) G.nextWaveAt = Math.min(G.nextWaveAt, G.t + (G.wave % 5 === 0 ? TUNE.bossClearGap : TUNE.clearGap));
  // 새 동물(손에 최대 3): 보상 동물이 먼저, 그다음 정해진 순서
  if (G.hand.length < G.handMax) {
    if (G.bonus.length) { const c = G.bonus.shift(); G.hand.push(c); G.ev.push({ e: 'gift', c, bonus: true }); }
    else if (G.arriveI < G.arrive.length && G.t >= G.nextGiftAt) { const c = G.arrive[G.arriveI++]; G.hand.push(c); G.ev.push({ e: 'gift', c }); G.nextGiftAt = G.t + giftGap(G.arriveI); }
  }

  // 몬스터 이동
  for (const m of G.mobs.slice()) {
    if (m.dead) continue;
    const D = MOB[m.type];
    if (m.slowT > 0) m.slowT -= DT;
    if (m.burn > 0) { m.burn -= DT; m.hp -= m.burnD * DT; if (m.hp <= 0) { kill(G, m); continue; } }
    m.hit = Math.max(0, m.hit - DT * 5);
    if (m.stunT > 0) { m.stunT -= DT; mobPos(m); continue; }
    let go = 1; m.ct += DT;
    if (D.hop) go = guarding(m) ? (D.hop[0] + D.hop[1]) / D.hop[1] : 0;   // 웅크렸다가 한 번에 껑충(평균 빠르기는 같음)
    if (D.horn && !m.carry) { if (m.mute > 0) { m.mute -= DT; m.ct = 0; } else if (m.ct >= D.horn[0]) { m.ct = 0; G.ev.push({ e: 'horn', id: m.id, x: m.x, y: m.y, z: m.z }); for (let i = 0; i < 2; i++) spawn(G, { type: 'plain', hpMul: hpAt(m.wv) * 0.5, wv: m.wv, color: null }, Math.max(0, m.s - 1.4 - i * 0.9)); } }
    if (G.M.slow && !D.boss && inZone(G.M, m.s)) go *= G.M.slow;
    m.s += (m.carry ? -thiefSpd(m) : 1) * m.spd * (m.slowT > 0 ? 1 - m.slow : 1) * go * DT;
    if (m.carry && m.s <= 0) {           // 꿀을 안고 길 밖으로 나감 → 이 꿀은 못 찾음
      m.dead = true; G.lost.push([m.wv, m.type, weakOf(G, m), m.carry, m.mini ? 1 : 0]); G.ev.push({ e: 'gone', id: m.id, n: m.carry, x: m.x, y: m.y, z: m.z });
      continue;
    }
    if (m.s >= PATH_LEN) {
      const n = Math.min(G.honey, D.honey); m.s = PATH_LEN - 0.01;
      if (!n) { m.dead = true; G.ev.push({ e: 'empty', id: m.id }); continue; }   // 꿀단지가 비었으면 빈손으로 사라짐
      m.carry = n; m.hp = Math.max(m.hp, m.max * TUNE.thiefHp); m.burn = 0; m.slowT = 0; G.honey -= n; m.stunT = 0.35; G.ev.push({ e: 'steal', id: m.id, n });
      if (G.gauge < TUNE.stealGauge && G.t - G.helpAt >= TUNE.stealEvery) { G.gauge = TUNE.stealGauge; G.helpAt = G.t; }
      for (const o of G.mobs) if (o !== m && !o.dead && !o.carry && !MOB[o.type].boss && o.s > PATH_LEN - TUNE.bumpR) o.s -= TUNE.bump;
    }
    mobPos(m);
  }
  // 꿀단지가 비었고 꿀을 안은 도둑도 길에 없으면 끝
  if (G.honey <= 0 && !G.mobs.some(m => !m.dead && m.carry)) { G.honey = 0; G.over = true; G.ev.push({ e: 'over', win: false }); return; }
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
      // 사거리 안의 꿀 도둑이 먼저, 없으면 가장 앞선(꿀단지에 가까운) 몬스터
      let best = null;
      for (const m of G.mobs) { if (m.dead || hidden(G, m)) continue; const dx = m.x - x, dz = m.z - z, dy = (m.y - y) * 0.6; if (dx * dx + dz * dz + dy * dy <= U.range * U.range && (!best || threat(m) > threat(best))) best = m; }
      if (!best) continue;
      u.cd = 1 / U.rate; u.shot = 1;
      const dmg = U.dmg * LV_MUL[u.lv] * TUNE.auto;
      G.ev.push({ e: 'shot', k, j, c: u.c, to: best.id, x, y, z, tx: best.x, ty: best.y, tz: best.z });
      if (U.splash) { for (const m of G.mobs.slice()) { if (m.dead || hidden(G, m)) continue; const dx = m.x - best.x, dy = m.y - best.y, dz = m.z - best.z; if (dx * dx + dy * dy + dz * dz < U.splash * U.splash) hurt(G, m, m === best ? dmg : dmg * 0.6, u.c, a); } }
      else hurt(G, best, dmg, u.c, a);
      if (U.chain) { let n = 0; for (const m of G.mobs.slice()) { if (n >= U.chain) break; if (m.dead || hidden(G, m) || m === best || Math.abs(m.s - best.s) > 2.6) continue; hurt(G, m, dmg * 0.6, u.c, a); n++; } }
      if (best.dead) continue;
      const B = MOB[best.type].boss;
      if (U.slow) { best.slowT = U.slowT * (B ? 0.5 : 1); best.slow = U.slow * (B ? 0.5 : 1); }
      if (U.stun) best.stunT = Math.max(best.stunT, U.stun * (B ? 0.4 : 1));
      if (U.push) shove(best, U.push * (B ? 0.15 : 1) * (1 + u.lv * 0.3));
    }
  }
  // 합동(한 줄). 맞춰 선 줄의 동물은 손이 빨라지고(서 있기만 해도), 게이지가 찬 채로 '새로' 맞춘 줄이 있으면 겨눈 곳에서 가장 가까운 한 줄이 터진다.
  let rotating = false;
  for (let k = 0; k < TIERS.length; k++) if (Math.abs(G.rotVis[k] - G.rot[k]) > 0.01) rotating = true;
  if (!rotating) G.gauge = Math.min(GAUGE_MAX, G.gauge + DT / (GAUGE_T * (M.gauge || 1)) * (G.gauge >= 1 ? TUNE.over : 1));   // 층이 돌아가는 동안에는 안 참 → 쉬지 않고 돌리기만 하면 손해
  for (let m = 0; m < SLOTS; m++) { const c = comboOf(G, m); if (c) for (const x of c.members) x.u.buff = 0.2; }
  if (!rotating && !G.hold) {            // 다 돌았고 손을 뗐을 때만 판정
    const m = pickLine(G);
    if (m < 0) { G.armed = false; G.waitT = 0; }
    else if (G.gauge >= 1 && G.waitT < (G.armed ? TUNE.wait : TUNE.wait0) && !inBeam(G, m)) G.waitT += DT;   // 저절로 터질 차례인데 맞을 말랑이가 없음 → 조금 기다림
    else if (G.gauge >= 1) {
      G.waitT = 0; const lv = levelOf(G), had = G.gauge; G.gauge = 0; fireCombo(G, m, comboOf(G, m), lv);
      for (let i = 0; i < SLOTS; i++) { const c = comboOf(G, i); G.lines[i] = c ? { color: c.color, n: c.n } : null; }   // 지금 맞춰진 줄은 모두 '터뜨린 줄'이 됨
      if (G.whiff) G.gauge = lv >= 2 ? had - TUNE.miss : -TUNE.whiff;   // 모아 둔 것이 헛방이면 두 칸 넘게 잃음
      else G.gauge = Math.min(TUNE.gaugeCap, G.gauge + G.refund + Math.min(TUNE.streakMax, G.streak) * TUNE.streak); G.refund = 0; G.armed = false;
    } else if (!G.armed) { G.armed = true; G.ev.push({ e: 'weak', m }); }   // 맞췄지만 게이지가 덜 참 → 차는 순간 터짐
  }
  // 정리
  if (G.tick % 60 === 0) G.mobs = G.mobs.filter(m => !m.dead);
}

// 지금 그 줄을 터뜨리면 제대로 맞을 말랑이가 있나
export function inBeam(G, m) {
  const A = lineA(m), c = comboOf(G, m), lv = levelOf(G), w = beamHalf(c.n, lv) * 0.8;
  for (const o of G.mobs) { if (o.dead || o.out || hidden(G, o) || guarding(o) || Math.abs(angDiff(o.a, A)) > w) continue; const k = weakOf(G, o); if (!k || k === c.color || lv >= 3) return true; }
  return false;
}
function fireCombo(G, m, c, lv) {
  G.combos++; G.log.push([G.tick, m, c.n]);   // 언제 어느 줄이 터졌나(서버가 베낀 판을 알아보는 데 씀)
  const A = lineA(m); let lvSum = 0; for (const x of c.members) lvSum += x.u.lv;
  const base = TUNE.comboBase * (c.n >= 3 ? TUNE.big : 1) * (1 + lvSum * TUNE.lvCombo) * ipow(TUNE.comboGrow, G.wave - 1) * (G.M.combo || 1) * TUNE.lvDmg[lv - 1];
  const width = beamHalf(c.n, lv);
  let hits = 0, kills = 0, good = 0, bad = 0, king = false, guard = 0; G.by = lv;   // by = 합동으로 잡힌 말랑이(그림에서 튕겨 날아감)
  for (const mob of G.mobs.slice()) {   // 이 한 방에 갈라져 나온 새끼는 안 맞음
    if (mob.dead || mob.out || hidden(G, mob)) continue;
    if (Math.abs(angDiff(mob.a, A)) > width) continue;
    hits++;
    if (mob.shell) { mob.shell = false; G.ev.push({ e: 'crack', id: mob.id }); }
    const gd = guarding(mob), f = hurt(G, mob, base, c.color, undefined, lv); if (gd) guard++;
    if (f > 1.2) good++; else if (f < 0.5) bad++;
    if (f >= 0.5 && MOB[mob.type].boss) king = true;
    if (mob.dead) { kills++; continue; }
    const B = MOB[mob.type].boss;
    if (c.color === 'blue') { mob.slowT = 3.5; mob.slow = B ? 0.4 : 0.8; }
    if (c.color === 'green') shove(mob, (B ? 1 : 4.5) * (c.n >= 3 ? 1.4 : 1));
    if (c.color === 'red') { mob.burn = 3; mob.burnD = base * f * 0.12; }  // 3초 동안 그 한 방의 36%를 더 태움
  }
  G.by = 0;
  if (c.color === 'yellow') G.refund = c.n >= 3 ? 0.3 : 0.15;   // 노란 합동: 다음 합동이 빨리 옴
  for (const x of c.members) {
    const u = x.u; u.cheer = 1; if (hits > bad) u.xp += lv;   // 제대로 맞힌 합동만 자람. 크게 모은 합동은 그만큼 더
    const ul = u.xp >= XP_LV[1] ? 2 : u.xp >= XP_LV[0] ? 1 : 0;
    if (ul > u.lv) { u.lv = ul; G.ev.push({ e: 'lvup', k: x.k, j: x.j, lv: ul }); }
  }
  G.whiff = hits <= bad;
  const was = G.streak; G.streak = king || hits - bad >= TUNE.streakHits ? was + 1 : 0; if (G.streak > G.bestStreak) G.bestStreak = G.streak;
  G.score += 20 * c.n + hits * 5 + good * 10 + (G.streak > 1 ? Math.min(10, G.streak) * 10 : 0); if (hits > G.best) G.best = hits;
  G.ev.push({ e: 'combo', m, color: c.color, n: c.n, hits, kills, good, bad, guard, A, lv, king, streak: G.streak, was });
}

// 도달한 단계(화면 위 숫자와 같음). 꼭대기 단계까지 다 막으면(완주) 꼭대기 단계 + 1.
export const stageOf = G => (G.win ? G.last + 1 : Math.max(1, G.wave));
// 끝 점수: 도달한 단계가 먼저, 같으면 점수. 순위표는 이 값 하나로 줄을 세운다(단계 = 점수 ÷ 100000 의 몫).
export function finalScore(G) { return stageOf(G) * 100000 + Math.min(99999, G.score); }
export { PATH_LEN, lineA as lineAngle };
