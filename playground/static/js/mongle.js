/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 몽글숲 아지트 — 5락실 느긋한 육성 게임 (BK 11/14 정식 릴리즈)
// 숲 정령 몽글이를 돌보고, 산책 보내고, 요리하고, 아지트를 꾸미는 느긋한 육성 게임. 전투 없음.
// 그림은 모두 /js/mongle-art.js 에서 코드로 그림. 저장은 이 기기(localStorage 'mg_save_v1').
(function () {
'use strict';
const A = window.MongleArt, TAU = Math.PI * 2;
const W = 390, H = 844;
const DEBUG = /mgdebug/.test(location.hash);
const TRIAL_DIV = 1; // 정식(11/14): 실제 시간 30분 · 2시간 · 6시간
const KDAY = () => new Date(Date.now() + 9 * 3600e3).toISOString().slice(0, 10);
const KHOUR = () => new Date(Date.now() + 9 * 3600e3).getUTCHours();
const EX_MAX = 5, EX_ACORN = 100, COOK_COST = 10, FEED_COST = 5, WALK_MAX = 3, PAT_MAX = 10;
const STAGE_LV = [1, 2, 5, 12]; // 씨앗 · 새싹 · 꼬마 · 어른
const STAGE_N = ['씨앗', '새싹', '꼬마', '어른'];
function ro(s) { const k = s.charCodeAt(s.length - 1) - 0xAC00; if (k < 0 || k > 11171) return s + '로'; const j = k % 28; return s + (j === 0 || j === 8 ? '로' : '으로'); } // 받침 없음·ㄹ받침 → 로
const BRANCH = { power: ['든든 도토리', '산책을 많이 다녀서 튼튼해졌어요'], wise: ['반짝 별꽃', '도감을 많이 채워서 똑똑해졌어요'], heart: ['포근 하트', '많이 쓰다듬어 줘서 다정해졌어요'] };

// ── 재료·코스·요리·엽서
const ING = {
  honey: ['꿀', (c, x, y, s) => A.honey(c, x, y, s), '들꽃 언덕'],
  herb: ['허브', (c, x, y, s) => A.herb(c, x, y, s), '들꽃 언덕 · 별빛 호수'],
  berry: ['딸기', (c, x, y, s) => A.berry(c, x, y, s), '버섯 숲 · 들꽃 언덕'],
  mush: ['버섯', (c, x, y, s) => A.mushroom(c, x, y + 4 * s, s, '#ff7d6b'), '버섯 숲'],
  star: ['별열매', (c, x, y, s) => A.starfruit(c, x, y, s), '별빛 호수'],
};
const INGK = Object.keys(ING);
const COURSE = [
  { n: '들꽃 언덕', min: 30, col: '#ffb52e', lv: 2, get: [['honey', 1, 2], ['herb', 1, 2], ['berry', 0, 1]], ac: [10, 20], xp: 15, pin: [180, 276], ic: (c, x, y) => A.honey(c, x, y, 1) },
  { n: '버섯 숲', min: 120, col: '#ff7d6b', lv: 3, get: [['mush', 2, 3], ['berry', 1, 2]], ac: [30, 50], xp: 40, pin: [96, 210], ic: (c, x, y) => A.mushroom(c, x, y + 4, 1.05, '#ff7d6b') },
  { n: '별빛 호수', min: 360, col: '#5aa8e0', lv: 5, get: [['star', 1, 2], ['honey', 0, 1], ['herb', 0, 1]], ac: [60, 90], xp: 90, pin: [286, 176], ic: (c, x, y) => A.starfruit(c, x, y, 1.05) },
];
const CARDS = [
  [['나비 친구', '들꽃 언덕에서 주황 나비를 따라 한참 뛰어다녔어요. 숨이 차서 꽃밭에 벌러덩 누웠대요.'], ['꿀단지 발견', '언덕 꼭대기 그루터기 아래에서 누가 두고 간 꿀단지를 찾았어요. 딱 한 입만 맛봤대요.'], ['분홍 편지', '바람에 날아온 분홍 편지를 주웠어요. "오늘도 좋은 하루!"라고 적혀 있었어요.']],
  [['커다란 버섯', '몽글이보다 큰 빨간 버섯 아래에서 비를 피했어요. 빗소리가 자장가 같았대요.'], ['다람쥐의 비밀', '다람쥐가 도토리를 숨기는 걸 봤어요. 어디인지는 비밀로 해 주기로 했대요.'], ['반딧불 길', '해가 지자 반딧불이 줄지어 길을 밝혀 줬어요. 덕분에 길을 잃지 않았어요.']],
  [['별똥비', '호수 위로 별똥별이 비처럼 쏟아졌어요. 몽글이의 소원은 "내일도 산책!"이었대요.'], ['별열매 나무', '물가에 반짝이는 별열매가 열려 있었어요. 가장 잘 익은 것만 골라 왔대요.'], ['달빛 웅덩이', '달빛이 고인 웅덩이에 발을 담갔더니 발끝이 반짝반짝 빛났대요.']],
];
const RECIPE = [
  { id: 'stew', n: '버섯 딸기 스튜', need: { mush: 1, berry: 1 }, d: { k: 'soup', c: '#f2a07a' }, fx: { bonus: 0.2, mood: 30 }, desc: '다음 산책 보상 +20% · 기분 +30', hint: '숲에서 나는 빨간 것 두 가지' },
  { id: 'mochi', n: '딸기 꿀떡', need: { berry: 1, honey: 1 }, d: { k: 'mochi' }, fx: { mood: 40, full: 20 }, desc: '기분 +40 · 배 +20', hint: '새콤한 것 + 달콤한 것' },
  { id: 'soup', n: '버섯 허브 수프', need: { mush: 2, herb: 1 }, d: { k: 'mush', c: '#d9e8b0' }, fx: { fast: 0.3, full: 40 }, desc: '다음 산책 시간 -30% · 배 +40', hint: '버섯 두 개 + 초록 잎 하나' },
  { id: 'tea', n: '허브 꿀차', need: { herb: 1, honey: 1 }, d: { k: 'tea', c: '#e6c56a' }, fx: { full: 30, mood: 30 }, desc: '배 +30 · 기분 +30', hint: '향긋한 잎 + 달콤한 것' },
  { id: 'jelly', n: '별빛 젤리', need: { star: 1, honey: 1 }, d: { k: 'jelly' }, fx: { xp: 60 }, desc: '경험치 +60', hint: '반짝이는 열매 + 달콤한 것' },
  { id: 'parfait', n: '반짝 파르페', need: { star: 1, berry: 1, honey: 1 }, d: { k: 'parfait' }, fx: { bonus: 0.3, card: 1, xp: 30 }, desc: '다음 산책 보상 +30% · 엽서 꼭 받기 · 경험치 +30', hint: '별·딸기·꿀 셋 다' },
];
const MYSTERY = { id: 'x', n: '수상한 죽', d: { k: 'x' }, fx: { full: 10 }, desc: '배 +10 · 다른 조합을 찾아봐요' };

// ── 꾸미기 (도토리로 사기) / 몽글이 색 (5락실 코인)
const DECO = {
  wall: { n: '벽지', o: [['peach', '살구', 0, { a: '#fbe6cf', b: '#f4cfae', dot: '#e59a8a' }], ['mint', '민트', 60, { a: '#e3f6ea', b: '#c7ead6', dot: '#7cc3a8' }], ['sky', '하늘', 60, { a: '#e4f0ff', b: '#c8dcf6', dot: '#7aa0e0' }], ['lilac', '라일락', 80, { a: '#f1e8ff', b: '#dccdf6', dot: '#b08ae6' }]] },
  curtain: { n: '커튼', o: [['pink', '분홍', 0, ['#ff9eae', '#ffc4cd', '#f2879a', '#c25b6e']], ['mint', '민트', 50, ['#8fdcc0', '#c4f0de', '#6cc4a4', '#3f8a72']], ['butter', '버터', 50, ['#ffd987', '#fff0c2', '#f0c060', '#b08530']], ['lav', '보라', 60, ['#b9a0f0', '#ddd0ff', '#a088e0', '#6a50a8']]] },
  rug: { n: '러그', o: [['mint', '민트', 0, '#9fd3c7'], ['pink', '분홍', 50, '#f5b3c3'], ['butter', '버터', 50, '#f6d98c'], ['lav', '보라', 60, '#c3b3ef']] },
  cushion: { n: '방석', o: [['pink', '분홍', 0, '#ffb3c1'], ['mint', '민트', 40, '#a8e6cf'], ['sky', '하늘', 40, '#a8ccf5'], ['butter', '버터', 40, '#ffd98a']] },
  pot: { n: '화분', o: [['plant', '초록 화분', 0], ['berry', '딸기 화분', 110], ['fan', '선풍기와 수박', 130], ['maple', '단풍 화분', 120], ['tree', '꼬마 트리', 150]] }, // 오른쪽 아래 화분 자리. 그림은 /js/skin/mongle-pot-<id>.js
};
const DECOK = Object.keys(DECO);
const EXTRA = [['garland', '전구 줄', 120], ['mobile', '별 모빌', 100], ['frame', '엽서 액자', 80], ['ball', '털실 공', 60], ['tent', '꼬마 텐트', 150], ['pouf', '구름 쿠션', 70], ['byung', '해달 병풍', 160], ['cho', '청사초롱', 130]];
// 놀이 소품(바닥에 놓임): [id, 소품 x, y, 몽글이가 설 x, y, 갈 때 말] — 몽글이가 가끔 가서 놂(SV.extra 에 켜 둔 것만)
const TOYS = [['ball', 104, 640, 194, 626, '공놀이 할래요!'], ['tent', 126, 552, 126, 549, '텐트 놀이 할래요!'], ['pouf', 300, 560, 300, 542, '구름 쿠션 폭신폭신~']]; // 공은 왼쪽 빈 러그(몽글이가 따라감) · 텐트는 책장 아래로 · 쿠션 위에 앉음
const TOYS_S = { tent: 1.6, pouf: 1.35, ball: 1 };
const SPOT = { wall: [292, 300], curtain: [130, 260], rug: [130, 606], cushion: [262, 632], garland: [195, 150], mobile: [64, 160], frame: [300, 200], ball: [108, 626], tent: [126, 520], pouf: [300, 540], byung: [231, 420], cho: [140, 382], pot: [350, 575] };
const PALS = [['mint', '민트', 0], ['peach', '복숭아', 3], ['sky', '하늘', 3], ['lilac', '라일락', 3]]; // 가격 = 5락실 코인
const WEAR = [['scarf', '목도리', 80], ['hat', '밀짚모자', 150], ['hanbok', '설빔 한복', 180], ['berry', '딸기 모자', 150], ['duck', '오리 튜브', 170], ['acorn', '도토리 모자', 150], ['deer', '사슴 머리띠', 160]]; // 도토리
const SLOT = { hat: 'head', berry: 'head', acorn: 'head', deer: 'head', scarf: 'body', hanbok: 'body', duck: 'body' }; // 같은 자리는 하나만. 머리 하나 + 몸 하나는 같이 입음
// 정한 날(한국 시간 0시)에 저절로 열리는 물건. 그 전에는 목록에 안 보임(이미 가졌거나 관리자가 준 것은 보임)
const OPEN = {
  'w:hanbok': '2027-01-25', 'x:byung': '2027-01-25', 'x:cho': '2027-01-25',
  'w:berry': '2027-05-17', 'pot:berry': '2027-05-17', 'w:duck': '2027-07-26', 'pot:fan': '2027-07-26',
  'w:acorn': '2027-10-18', 'pot:maple': '2027-10-18', 'w:deer': '2027-11-29', 'pot:tree': '2027-11-29',
}, NEW_DAYS = 21;
const opened = k => !OPEN[k] || KDAY() >= OPEN[k];
const isNew = k => !!OPEN[k] && opened(k) && Date.parse(KDAY()) - Date.parse(OPEN[k]) < NEW_DAYS * 864e5;
const wears = () => WEAR.filter(w => opened('w:' + w[0]) || SV.wear[w[0]] || gOwn('w', w[0])).sort((a, b) => isNew('w:' + b[0]) - isNew('w:' + a[0])); // 새로 온 옷이 맨 앞
const potOwn = k => k === 'plant' || !!SV.decoOwn['pot:' + k] || gOwn('pot', k);
const pots = () => DECO.pot.o.filter(o => opened('pot:' + o[0]) || potOwn(o[0]));
const potNew = () => pots().some(o => isNew('pot:' + o[0]) && !potOwn(o[0]));
const potIn = k => { try { const B = opts && opts.bonus; return k === 'plant' || !B || !B.part || B.part('mongle-pot-' + k); } catch (e) { return true; } }; // 그림 받아 오기. 오기 전에는 A.pot 이 초록 화분을 그림
const potK = () => { const k = SV.deco.pot; return DECO.pot.o.some(o => o[0] === k) && potOwn(k) ? k : 'plant'; };
const extras = () => EXTRA.filter(e => opened('x:' + e[0]) || SV.decoOwn['x:' + e[0]] || gOwn('x', e[0]));
const newKey = () => Object.keys(OPEN).filter(isNew).map(k => OPEN[k]).sort().pop() || ''; // 아직 안 본 새 물건이 있으면 점으로 알림
const unseen = t => { const k = newKey(); return !!k && (SV.seen || {})[t] !== k; };
const seen = t => { const k = newKey(); if (k && (SV.seen || {})[t] !== k) { SV.seen = Object.assign({}, SV.seen, { [t]: k }); save(); } };
const inSeol = () => { const d = KDAY(); return d >= '2027-01-25' && d <= '2027-02-21'; }; // 새해 인사는 정월대보름까지만

// 관리자(/admin) 지급: Bonus own 키 g:mongle:<종류>:<id> 도 가진 것으로 친다 (games/mongle/items.json)
function gOwn(k, id) { try { const B = opts && opts.bonus; return !!(B && (B.state().own || {})['g:mongle:' + k + ':' + id]); } catch (e) { return false; } }
// ── 저장
let SV, raw0 = null; // raw0 = 이 창이 마지막으로 읽거나 쓴 저장 글
function fresh() {
  return { v: 1, born: 0, lv: 1, xp: 0, full: 70, mood: 70, ts: Date.now(), acorn: 50, inv: { honey: 1, herb: 1, berry: 1, mush: 0, star: 0 },
    walks: 0, pats: 0, cooks: 0, free1: 0, branch: '', pal: 'mint', palOwn: { mint: 1 }, wear: {}, wearOn: {}, deco: { wall: 'peach', curtain: 'pink', rug: 'mint', cushion: 'pink', pot: 'plant' }, decoOwn: {}, extra: {},
    dex: { r: {}, c: {} }, walk: null, buff: null, wd: { d: '', n: 0 }, ex: { d: '', n: 0 }, care: { d: '', pat: 0, feed: 0, walk: 0, cook: 0, deco: 0, done: 0 }, px: 0 };
}
function load() { // 옛 저장 호환: 빠진 키·null 키는 새 기본값으로 채움(기본값 복사본에 저장값을 덮어씀)
  let r = null; try { raw0 = localStorage.getItem('mg_save_v1'); r = JSON.parse(raw0); } catch (e) { r = null; } if (!r || typeof r !== 'object' || Array.isArray(r)) r = {};
  const f = fresh(), ob = v => v && typeof v === 'object' && !Array.isArray(v);
  for (const k of ['inv', 'dex', 'deco', 'care', 'wd', 'ex', 'extra', 'decoOwn', 'palOwn', 'wear', 'wearOn']) r[k] = Object.assign(f[k], ob(r[k]) ? r[k] : {});
  for (const k in r) if (r[k] === null && f[k] !== null && f[k] !== undefined) delete r[k];
  SV = Object.assign(f, r); if (!ob(SV.dex.r)) SV.dex.r = {}; if (!ob(SV.dex.c)) SV.dex.c = {};
  if (SV.lv >= STAGE_LV[3] && !BRANCH[SV.branch]) SV.branch = 'heart'; // 깨진 어른 저장에서 화면이 멈추지 않게
}
function save() { try { const s = JSON.stringify(SV); localStorage.setItem('mg_save_v1', s); raw0 = s; } catch (e) {} }
// 몽글숲을 창(탭) 두 개로 열어 두면 다른 창이 저장한 것을 먼저 받아들이고 움직인다. 안 그러면 이 창이 들고 있던 옛 값이 그 창에서 산 것을 덮어쓴다.
// 그림 한 장마다, 그리고 누르기·닫기 직전에 부른다(글 비교 한 번이라 가볍다)
function sync() {
  let s = null; try { s = localStorage.getItem('mg_save_v1'); } catch (e) {}
  if (s && s !== raw0) { load(); bgCache.k = ''; }
}
function care() { if (SV.care.d !== KDAY()) SV.care = { d: KDAY(), pat: 0, feed: 0, walk: 0, cook: 0, deco: 0, done: 0 }; return SV.care; }
const stage = () => SV.lv >= STAGE_LV[3] ? 3 : SV.lv >= STAGE_LV[2] ? 2 : SV.lv >= STAGE_LV[1] ? 1 : 0;
const need = lv => 20 + lv * 12;
const dexN = () => Object.keys(SV.dex.r).length + Object.keys(SV.dex.c).length + INGK.filter(k => SV.dex['i' + k]).length;
const dexMax = RECIPE.length + 9 + INGK.length;
const night = () => { const h = KHOUR(); return h >= 19 || h < 6; };
function decay() { // 시간 지나면 배·기분이 천천히 내려감 (0 아래로는 안 내려감, 벌칙 없음)
  const now = Date.now(), dt = (now - SV.ts) / 60000; if (dt < 1) return;
  SV.full = Math.max(0, SV.full - dt / 12); SV.mood = Math.max(0, SV.mood - dt / 15); SV.ts = now;
}

// ── 화면 상태
let opts, ov, cv, c, dpr = 1, sc = 1, ox = 0, oy = 0, raf = 0, last = 0, T = 0, tab = 'home', modal = null, hits = [], parts = [], bubble = { s: '', t: 0 }, bubR = null, cookSel = [], cookT = -1, cookRes = null, dexTab = 'i', petT = 0, bounce = 0, flash = 0, decoCat = 'wall', HV = H, CUT = 0, hitL = 0, fx = [], stamp = -1, stampP = 0, munch = 0, fly = null, xpTip = null, mq = [], shake = null;
// 쓰다듬기 손맛: 기울임·'^^' 얼굴·부위 반응·끌어 쓰다듬기 / 꾸미기 엿보기 / 몽글이 위치(소품으로 놀러 감)
let moving = false, lean = 0, leanT = 0, joyT = 0, wakeT = 0, awakeTil = 0, zoneK = '', zoneT = 0, cheekT = 0, drag = null, patCnt = -9, peek = null, peekK = 0, lookT = 0, lookX = 0, PX = 212, PY = 624, play = null, playCd = 8, bowT = -1, bowCd = 6, actK = '', wearPg = 0; // bowT·actK = 옷이 하는 짓의 시계와 그 옷
let sqY = 1, sqV = 0, sqHold = 0, sqAmp = 1, leanV = 0, playLean = 0, burpT = 0, ballX = 0; // 몸 스프링(눌림·튐)·기울기 스프링·배 두드리기·굴러가는 공 위치
const CHEER = { evolve: 1.3, dish: 0.6, back: 0.6 }; // 축하 창: 뜬 뒤 이 시간 동안 탭 무시(진화 창은 변신 연출 1.2초가 끝나야 '와아!'·X 가 나타나고 1.3초부터 눌림 — 씨앗 연타로 바로 닫히던 것 방지)
const LOCK = 0.35; // 창이 뜬 뒤 이 시간(초) 동안은 바깥 탭으로 안 닫힘(뜨자마자 잘못 닫히는 것 방지). 단추·X 는 바로 됨
function pushModal(m) { m.t = 0; if (!modal && stamp < 0 && !stampP) modal = m; else mq.push(m); } // 창이 겹치면 줄 세움(도장·다른 창 뒤로)
function closeModal() { if (modal && modal.cl) modal.cl(); else modal = null; }
const bgCache = { k: '', cv: null }, sideCache = { k: '', cv: null };
const cardCache = {};

// ── 소리 (웹오디오 합성)
const AU = { ctx: null, on: true, bgm: null, step: 0, next: 0 };
function audioInit() {
  try { AU.on = localStorage.getItem('mg_snd') !== '0'; } catch (e) {}
  if (!AU.ctx) { try { AU.ctx = new (window.AudioContext || window.webkitAudioContext)(); AU.mg = AU.ctx.createGain(); AU.mg.gain.value = 0.5; AU.mg.connect(AU.ctx.destination); } catch (e) { return; } }
  if (AU.ctx.state!=='running') AU.ctx.resume();
}
function tone(f, d, type, vol, when, slide) {
  if (!AU.ctx || !AU.on) return; const t0 = AU.ctx.currentTime + (when || 0), o = AU.ctx.createOscillator(), g = AU.ctx.createGain();
  o.type = type || 'sine'; o.frequency.setValueAtTime(f, t0); if (slide) o.frequency.exponentialRampToValueAtTime(slide, t0 + d);
  g.gain.setValueAtTime(0, t0); g.gain.linearRampToValueAtTime(vol || 0.2, t0 + 0.01); g.gain.exponentialRampToValueAtTime(0.001, t0 + d);
  o.connect(g); g.connect(AU.mg); o.start(t0); o.stop(t0 + d + 0.05);
}
function sfx(k) {
  if (k === 'pat') { tone(660, 0.12, 'sine', 0.18); tone(990, 0.14, 'sine', 0.14, 0.07); }
  else if (k === 'tap') tone(520, 0.06, 'triangle', 0.12);
  else if (k === 'pop') tone(380, 0.12, 'triangle', 0.2, 0, 760);
  else if (k === 'coin') { tone(1320, 0.1, 'square', 0.06); tone(1760, 0.16, 'square', 0.06, 0.07); }
  else if (k === 'bub') { for (let i = 0; i < 5; i++) tone(200 + Math.random() * 220, 0.08, 'sine', 0.12, i * 0.12, 420 + Math.random() * 200); }
  else if (k === 'ok') [523, 659, 784, 1047].forEach((f, i) => tone(f, 0.22, 'triangle', 0.16, i * 0.08));
  else if (k === 'lv') [523, 659, 784, 1047, 1319, 1568].forEach((f, i) => tone(f, 0.35, 'triangle', 0.15, i * 0.09));
  else if (k === 'no') tone(220, 0.18, 'square', 0.06, 0, 160);
  else if (k === 'stamp') { tone(140, 0.25, 'triangle', 0.35, 0.18, 70); [784, 988, 1175, 1568].forEach((f, i) => tone(f, 0.3, 'triangle', 0.14, 0.32 + i * 0.09)); }
  else if (k === 'purr') { tone(150, 0.22, 'triangle', 0.08, 0, 120); tone(170, 0.2, 'triangle', 0.06, 0.09, 140); }
  else if (k === 'giggle') [880, 1047, 932, 1175].forEach((f, i) => tone(f, 0.07, 'sine', 0.1, i * 0.06));
  else if (k === 'nyam') { tone(300, 0.08, 'triangle', 0.16, 0, 220); tone(300, 0.08, 'triangle', 0.16, 0.2, 220); }
  else if (k === 'walk') [392, 523, 659].forEach((f, i) => tone(f, 0.18, 'sine', 0.16, i * 0.11));
  else if (k === 'bell') [0, 0.13, 0.42, 0.55].forEach((w, i) => { tone(i % 2 ? 2093 : 1760, 0.5, 'sine', 0.05, w); tone(i % 2 ? 4180 : 3520, 0.2, 'sine', 0.014, w); }); // 작은 방울
  else if (k === 'quack') { tone(430, 0.11, 'triangle', 0.14, 0, 300); tone(400, 0.13, 'triangle', 0.13, 0.17, 280); }
  else if (k === 'leaf') for (let i = 0; i < 4; i++) tone(900 + Math.random() * 500, 0.05, 'triangle', 0.03, i * 0.07, 500);
}
const SCALE = [0, 2, 4, 7, 9, 12, 14, 16];
function bgm() { // 오르골 느낌 배경음 (끄기 버튼 · 설정 기억)
  if (!AU.ctx || !AU.on) return; const now = AU.ctx.currentTime; if (AU.next < now) AU.next = now + 0.05;
  const pat = [0, 2, 4, 5, 4, 2, 3, 1, 0, 2, 4, 6, 7, 5, 4, 2], bass = [-12, -12, -8, -8, -10, -10, -5, -5];
  while (AU.next < now + 0.4) {
    const i = AU.step % 16, n = SCALE[pat[i]] + (night() ? -2 : 0);
    tone(523.25 * Math.pow(2, n / 12), 0.6, 'sine', 0.05, AU.next - now); tone(523.25 * Math.pow(2, (n + 12) / 12), 0.25, 'triangle', 0.012, AU.next - now);
    if (i % 2 === 0) tone(261.6 * Math.pow(2, bass[(i / 2) | 0] / 12), 0.9, 'triangle', 0.04, AU.next - now);
    AU.step++; AU.next += 0.36;
  }
}

// ── 그리기 도우미
function fz(size) { const m = c.getTransform(), k = Math.hypot(m.a, m.b) / dpr; return k > 0 ? Math.max(size, 13.2 / k) : size; } // 화면(CSS px) 기준 최소 13px(보조 글씨 포함)
function txt(s, x, y, size, col, al, font, mw) { size = fz(size); c.font = size + 'px ' + (font || 'Jua') + ', "Black Han Sans", sans-serif'; c.fillStyle = col; c.textAlign = al || 'left'; c.textBaseline = 'middle'; mw ? c.fillText(s, x, y, mw) : c.fillText(s, x, y); }
function tw(s, size) { c.font = fz(size) + 'px Jua, sans-serif'; return c.measureText(s).width; }
function lines(s, w, size) { c.font = fz(size) + 'px Jua, sans-serif'; const L = []; let line = ''; for (const wd of s.split(' ')) { const t = line ? line + ' ' + wd : wd; if (c.measureText(t).width > w && line) { L.push(line); line = wd; } else line = t; } if (line) L.push(line); return L; }
function wrap(s, x, y, w, size, col, lh, al) { const L = lines(s, w, size); size = fz(size); lh = Math.max(lh, size * 1.3); L.forEach((t, i) => txt(t, x, y + i * lh, size, col, al)); return y + Math.max(0, L.length - 1) * lh; }
function spill(s, w, size, lh, room) { const z = fz(size), n = (lines(s, w, size).length - 1) * Math.max(lh, z * 1.3) + z * 0.6; return n > room ? Math.ceil(n - room + 8) : 0; } // 여러 줄 글이 아래 자리(room)를 얼마나 넘는지(글씨가 커지는 휴대폰 가로)
function pill(x, y, w, h, fill, stroke) { A.rr(c, x, y, w, h, h / 2); c.fillStyle = fill; c.fill(); if (stroke) { c.strokeStyle = stroke; c.lineWidth = 2; c.stroke(); } }
function card(x, y, w, h, fill) { A.rr(c, x, y + 3, w, h, 18); c.fillStyle = 'rgba(150,100,70,0.18)'; c.fill(); A.rr(c, x, y, w, h, 18); c.fillStyle = fill || '#fffaf3'; c.fill(); c.strokeStyle = '#efd3ba'; c.lineWidth = 2; c.stroke(); }
function tag(x, y, s, col) { const w = tw(s, 12) + 14, h = Math.max(20, fz(12) + 2); pill(x, y + 10 - h / 2, w, h, col); txt(s, x + 7, y + 10.5, 12, '#fff'); return w; }
function hit(x, y, w, h, fn, bg) { // 화면(장치 px) 기준으로 저장 — 어떤 변환 아래서도 맞음. 누름 영역은 화면 기준 최소 44x44 CSS px
  const m = c.getTransform(), X = m.a * x + m.e, Y = m.d * y + m.f, Wd = m.a * w, Hd = m.d * h, mn = 44 * dpr;
  hits.push({ X, Y, Wd, Hd, ex: Math.max(0, (mn - Wd) / 2), ey: Math.max(0, (mn - Hd) / 2), m, fn, bg, L: hitL });
}
function baseT() { c.setTransform(dpr * sc, 0, 0, dpr * sc, ox * dpr, oy * dpr); }
function squeeze() { if (!CUT) return; const g = (666 - CUT) / 666; c.translate(W / 2, 94); c.scale(g, g); c.translate(-W / 2, -94); } // 짧은 화면: 가운데 내용만 줄임
function btn(x, y, w, h, label, col, fn, size, dx) {
  dx = dx || 0;
  const off = !fn; col = off ? '#cdbfb3' : col;
  const g = c.createLinearGradient(0, y, 0, y + h); g.addColorStop(0, A.mix(col, '#ffffff', 0.3)); g.addColorStop(1, col);
  A.rr(c, x, y + 4, w, h, h / 2); c.fillStyle = A.mix(col, '#000000', 0.3); c.fill(); A.rr(c, x, y, w, h, h / 2); c.fillStyle = g; c.fill();
  c.fillStyle = 'rgba(255,255,255,0.35)'; A.rr(c, x + 8, y + 4, w - 16, h * 0.35, h * 0.18); c.fill();
  c.font = fz(size || 16) + 'px Jua, sans-serif'; c.textAlign = 'center'; c.textBaseline = 'middle'; c.lineJoin = 'round'; c.lineWidth = 2.6; c.strokeStyle = A.mix(col, '#000000', off ? 0.35 : 0.5); c.strokeText(label, x + w / 2 + dx, y + h / 2 + 1);
  txt(label, x + w / 2 + dx, y + h / 2 + 1, size || 16, '#fff', 'center');
  if (fn) hit(x, y, w, h + 4, fn);
}
function bar(x, y, w, v, col, label) { pill(x, y, w, 12, 'rgba(90,60,50,0.18)'); if (v > 0.02) { A.rr(c, x, y, Math.max(12, w * Math.min(1, v)), 12, 6); const g = c.createLinearGradient(0, y, 0, y + 12); g.addColorStop(0, A.mix(col, '#ffffff', 0.35)); g.addColorStop(1, col); c.fillStyle = g; c.fill(); } if (label) txt(label, x - 6, y + 6.5, 12, '#6a4a40', 'right'); }
const inSlot = q => Object.keys(SLOT).find(k => SLOT[k] === q && SV.wearOn[k]) || ''; // 그 자리에 입고 있는 옷
const workHat = () => SN[0] === 'w' || SV.wearOn.hanbok || inSlot('head') ? {} : { hat: 'straw' }; // 산책·요리할 때는 밀짚모자(한복 차림이거나 머리에 쓴 것이 있으면 그대로. 겨울 계절 옷이면 벗는다)
const worn = f => ({ scarf: f('scarf') ? '#ff8f6b' : null, hat: f('hat') ? 'straw' : null, hanbok: !!f('hanbok'), berry: !!f('berry'), duck: !!f('duck'), acorn: !!f('acorn'), deer: !!f('deer') }); // A.mongle 에 줄 옷
function mg(x, y, s, o) { A.mongle(c, x, y, s, Object.assign({ stage: stage(), branch: SV.branch, pal: SV.pal, t: T }, worn(k => SV.wearOn[k]), o || {})); }
function toastAt(x, y, s, col) { parts.push({ k: 'txt', x, y, vx: 0, vy: -38, life: 1.4, max: 1.4, s, col: col || '#c75b3f' }); }
function burst(x, y, kind, n) { for (let i = 0; i < n; i++) { const a = Math.random() * TAU, v = 60 + Math.random() * 120; parts.push({ k: kind, x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60, life: 0.9 + Math.random() * 0.5, max: 1.4, r: 4 + Math.random() * 5, col: ['#ffd36b', '#ff9eae', '#9be0ff', '#a8ecc8'][i % 4] }); } }
function ring(x, y, col) { parts.push({ k: 'ring', x, y, life: 0.6, max: 0.6, col: col || '#ffd36b' }); }
function heartPath(x, y, r) { c.beginPath(); c.moveTo(x, y + r * 0.9); c.bezierCurveTo(x - r * 1.6, y - r * 0.2, x - r * 0.7, y - r * 1.3, x, y - r * 0.45); c.bezierCurveTo(x + r * 0.7, y - r * 1.3, x + r * 1.6, y - r * 0.2, x, y + r * 0.9); }

// ── 진행 로직
function addXp(n, x, y) {
  SV.xp += n;
  if (x != null) { // 글자가 아직 보이면(0.5초 안·출처 상관없이) 한 글자로 합쳐 숫자만 바꾸고 살짝 튐 → 겹침 없음
    if (xpTip && xpTip.life > 0 && parts.includes(xpTip) && (T - xpTip.t0 < 0.5 || xpTip.life > 0.5)) { xpTip.n += n; xpTip.s = '+' + xpTip.n + ' 경험치'; xpTip.life = xpTip.max; xpTip.vy = -14; xpTip.pop = 0.25; xpTip.t0 = T; }
    else { if (xpTip) xpTip.life = Math.min(xpTip.life, 0.25); toastAt(x, y, '+' + n + ' 경험치', '#7a5ad0'); xpTip = parts[parts.length - 1]; xpTip.n = n; xpTip.t0 = T; xpTip.vy = -14; }
  }
  const st0 = stage(); let up = false;
  while (SV.xp >= need(SV.lv)) { SV.xp -= need(SV.lv); SV.lv++; up = true; }
  if (up) {
    sfx('lv'); flash = 0.6; burst(205, 560, 'spark', 26);
    if (stage() > st0) { if (stage() === 3) SV.branch = pickBranch(); pushModal({ k: 'evolve', st: stage() }); confetti(20); }
    else toastAt(205, 470, 'Lv.' + SV.lv + ' 레벨 업!', '#e07a5f');
  }
  save();
}
function confetti(n) { for (let i = 0; i < n; i++) fx.push({ k: 'conf', x: W / 2 + (Math.random() - 0.5) * 120, y: H / 2 - 120, vx: (Math.random() - 0.5) * 320, vy: -180 - Math.random() * 220, life: 1.6 + Math.random() * 0.8, max: 2.4, r: 5 + Math.random() * 4, rot: Math.random() * 6, col: ['#ffd36b', '#ff9eae', '#9be0ff', '#a8ecc8', '#c3b3ef'][i % 5] }); }
function pickBranch() { const p = SV.walks * 3, w = dexN() * 4, h = SV.pats / 2; return p >= w && p >= h ? 'power' : w >= h ? 'wise' : 'heart'; }
function careMark(k) { // 쓰다듬기는 횟수를 같은 칸(cr.pat)에 세서 여기 오기 전에 이미 1이다: '이미 했으면 끝'으로 하지 말고, 다 찼는지는 늘 본다
  const cr = care(); if (!cr[k]) cr[k] = 1;
  if (!cr.done && ['pat', 'feed', 'walk', 'cook', 'deco'].every(q => cr[q])) { cr.done = 1; SV.acorn += 50; SV.px = (+SV.px || 0) + 30; if (modal) stampP = 1; else stampGo(); } // 창(꾸미기 등)이 열려 있으면 닫힌 직후 홈에서 도장. 경험치(SV.px)·말풍선·레벨업은 도장이 끝난 뒤
  save();
}
function stampGo() { stamp = 0; stampP = 0; bubble.t = 0; sfx('stamp'); burst(195, 700, 'spark', 20); }
function rint(a, b) { return a + Math.floor(Math.random() * (b - a + 1)); }
function walkLeft() { return SV.walk ? Math.max(0, SV.walk.e - Date.now()) : 0; }
function fmt(ms) { const s = Math.ceil(ms / 1000), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60), ss = s % 60; return (h ? h + ':' + String(m).padStart(2, '0') : m) + ':' + String(ss).padStart(2, '0'); }
function minT(m) { return m >= 60 ? (m / 60) + '시간' : m + '분'; }
function walkDur(i) { return COURSE[i].min * 60000 / TRIAL_DIV; }
function sendWalk(i) {
  const C = COURSE[i];
  if (stage() === 0) { say('싹이 나면 산책 갈 수 있어요!'); sfx('no'); return; }
  if (SV.lv < C.lv) { sfx('no'); return; }
  if (SV.wd.d !== KDAY()) SV.wd = { d: KDAY(), n: 0 };
  if (SV.wd.n >= WALK_MAX || SV.walk) { sfx('no'); return; }
  const b = SV.buff || {}; let dur = walkDur(i); if (b.fast) dur *= 1 - b.fast;
  SV.walk = { c: i, s: Date.now(), e: Date.now() + dur, bonus: (b.bonus || 0), card: b.card || 0, low: SV.full < 30 || SV.mood < 30 ? 1 : 0 };
  SV.buff = null; SV.wd.n++; careMark('walk'); sfx('walk'); save();
  toastAt(195, Math.max(300, CUT + 140), ro(C.n) + ' 출발!', '#2f7d68'); // 짧은 화면: 위 상태 줄 아래에서 떠오르게
}
function claimWalk() {
  const w = SV.walk; if (!w || Date.now() < w.e) return;
  const C = COURSE[w.c], mul = (1 + w.bonus) * (w.low ? 0.8 : 1), got = {};
  for (const [k, a, b] of C.get) { const n = Math.round(rint(a, b) * mul); if (n > 0) { got[k] = n; SV.inv[k] = (SV.inv[k] || 0) + n; SV.dex['i' + k] = 1; } }
  const ac = Math.round(rint(C.ac[0], C.ac[1]) * mul); SV.acorn += ac;
  let cd = null; if (w.card || Math.random() < 0.4) { const fr = [0, 1, 2].filter(v => !SV.dex.c[w.c + '-' + v]); const v = fr.length ? fr[rint(0, fr.length - 1)] : rint(0, 2); cd = [w.c, v]; SV.dex.c[w.c + '-' + v] = 1; }
  SV.walk = null; SV.walks++; SV.px = (+SV.px || 0) + C.xp; // 경험치는 창을 닫은 뒤에(창을 띄운 채 나가도 다음에 받게 저장해 둠)
  pushModal({ k: 'back', c: w.c, got, ac, cd });
  SV.full = Math.max(0, SV.full - 10); save(); sfx('ok');
}
function feed() {
  if (SV.walk) return; if (SV.acorn < FEED_COST) { short(FEED_COST, 'feed', 212, 650); return; }
  if (SV.full >= 95) { say('배불러요!'); sfx('tap'); return; }
  SV.acorn -= FEED_COST; SV.full = Math.min(100, SV.full + 35); SV.mood = Math.min(100, SV.mood + 5); fly = { t: 0 }; sfx('tap');
  play = null; for (let i = 0; i < 8; i++) parts.push({ k: 'crumb', x: PX + (Math.random() - 0.5) * 24, y: mouthY() + 6, vx: (Math.random() - 0.5) * 110, vy: -20 - Math.random() * 50, life: 0.7, max: 0.7, r: 2.6, col: '#f6d98c', wait: 0.35 + i * 0.09 });
  say(['냠냠! 맛있어요', '고마워요!', '배가 든든해요'][rint(0, 2)]); careMark('feed'); addXp(5, PX + 96, PY - petH() * 0.7); save();
}
function pat(x, y, stroke) {
  if (!isFinite(x) || !isFinite(y)) { x = PX; y = PY - petH() * 0.55; }
  if (SV.walk) return; const cr = care(), wasAsleep = sleeping();
  bounce = stroke ? 0.18 : 0.3; petT = 1.8; joyT = 1.8; awakeTil = Math.max(awakeTil, T + 20); // 쓰다듬은 뒤 바로 다시 잠들지 않음
  if (!stroke) leanV += Math.max(-1, Math.min(1, (x - PX) / (petH() * 0.5))) * 2.4; // 누른 쪽으로 몸이 휘청(기울기 스프링에 속도 주기)
  const ph = petH(), rel = (PY - y) / ph, dx = (x - PX) / (ph * 0.6);
  zoneK = rel > 0.7 ? 'head' : rel > 0.3 && Math.abs(dx) > 0.42 ? 'cheek' : 'belly'; zoneT = 0.5;
  if (wasAsleep) { awakeTil = T + 30; wakeT = 1.1; joyT = 0; petT = 1.1; sfx('pop'); say(['!? …앗, 깼어요!', '음냐… 안녕!'][rint(0, 1)]); }
  else if (!stroke) sfx('pat');
  sfx('purr');
  const nh = stroke ? 3 : rint(6, 8); // 하트 6~8개를 ±40px로 퍼뜨리고 크기 0.6~1.2배
  for (let i = 0; i < nh; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 2.4; parts.push({ k: 'heart', x: x + (Math.random() - 0.5) * 80, y: y - 26 + (Math.random() - 0.5) * 40, vx: Math.cos(a) * (40 + Math.random() * 50), vy: Math.sin(a) * (60 + Math.random() * 50) - 30, life: 1.1 + Math.random() * 0.5, max: 1.5, r: 10 * (0.6 + Math.random() * 0.6), col: ['#ff7f9e', '#ff9eb8', '#ff6f8f'][i % 3] }); }
  if (!stroke) parts.push({ k: 'ring', x: PX, y: PY - 2, flat: 1, life: 0.6, max: 0.6, col: '#ff9eae' }); // 발밑 물결(얼굴·눈을 덮지 않게)
  const sayPat = l => { if (!wasAsleep && (!stroke || bubble.t < 1.5)) say(l[rint(0, l.length - 1)]); }; // 누른 순간 말풍선을 쓰다듬기 말로 바로 바꿈(끌기 중엔 1.5초에 한 번)
  const can = q => !stroke && !wasAsleep && bowT < 0 && stage() > 0 && ACT[inSlot(q)] ? inSlot(q) : '', hk = can('head'), dk = can('body'); // 옷을 누르면 그 옷이 하는 짓(한복 = 세배)
  if (zoneK === 'head' && hk) act(hk);
  else if (zoneK === 'head') { for (let i = 0; i < 3; i++) parts.push({ k: 'leafp', x: PX + (Math.random() - 0.5) * 20, y: PY - ph - 4, vx: (Math.random() - 0.5) * 120, vy: -90 - Math.random() * 60, life: 1.1, max: 1.1, r: 8, rot: Math.random() * 6, col: A.PAL[SV.pal].leaf || '#7fd36a' }); sayPat(['잎이 간질간질해요', '머리 쓰담쓰담 좋아요!']); }
  else if (zoneK === 'cheek') { cheekT = 1.5; sayPat(['볼이 말랑말랑~', '헤헤, 부끄러워요']); }
  else if (dk) act(dk);
  else { sfx('giggle'); sayPat(['헤헤 간지러워!', '꺄르르, 간지러워요!']); if (!stroke) parts.push({ k: 'txt', x: PX, y: stage() === 0 ? PY - ph - 18 : PY + 22, vx: 0, vy: -16, life: 0.9, max: 0.9, s: '꺄르르', col: '#e0608a' }); } // 반응 글자는 몸 아래쪽(씨앗은 '싹트기까지' 라벨과 안 겹치게 머리 위)
  SV.mood = Math.min(100, SV.mood + 4);
  if (stroke && T - patCnt < 0.32) { save(); return; } // 끌기: 반응은 매번, 쓰다듬기 횟수는 0.32초에 한 번까지(톡톡 누르기와 같은 빠르기)
  patCnt = T;
  if (cr.pat < PAT_MAX) { cr.pat++; SV.pats++; addXp(stage() === 0 ? 4 : 2, PX + 96, PY - ph * 0.7); /* 경험치 글자는 말풍선(왼쪽 위) 반대쪽 오른편 */ } else if (cr.pat === PAT_MAX) { cr.pat++; say('오늘은 충분히 쓰다듬었어요. 고마워요!'); }
  careMark('pat');
  if (stage() === 0 && !wasAsleep && Math.random() < 0.5) say(['꼼지락…', '따뜻해요…', '싹이 날 것 같아요!'][rint(0, 2)]);
  save();
}
function matchRecipe(sel) { const m = {}; sel.forEach(k => m[k] = (m[k] || 0) + 1); return RECIPE.find(r => { const ks = Object.keys(r.need); return ks.length === Object.keys(m).length && ks.every(k => r.need[k] === m[k]); }) || null; }
function cook() {
  if (!cookSel.length || cookT >= 0) return;
  if (cookSel.some(k => cookSel.filter(q => q === k).length > (SV.inv[k] || 0))) { cookSel = []; sfx('no'); return; } // 다른 창에서 그 재료를 먼저 쓴 때
  if (SV.acorn < COOK_COST) { short(COOK_COST, 'cook', 240, 650); return; }
  SV.acorn -= COOK_COST; cookSel.forEach(k => SV.inv[k]--); cookRes = matchRecipe(cookSel) || MYSTERY; cookT = 0; sfx('bub'); save();
}
function cookDone() {
  const r = cookRes, f = r.fx, isNew = r.id !== 'x' && !SV.dex.r[r.id]; if (r.id !== 'x') SV.dex.r[r.id] = 1;
  if (f.full) SV.full = Math.min(100, SV.full + f.full); if (f.mood) SV.mood = Math.min(100, SV.mood + f.mood);
  if (f.bonus || f.fast || f.card) SV.buff = { n: r.n, bonus: f.bonus || 0, fast: f.fast || 0, card: f.card || 0 };
  SV.cooks++; pushModal({ k: 'dish', r, isNew }); careMark('cook'); cookSel = []; cookT = -1; sfx('ok'); burst(195, 300, 'spark', 22);
  addXp(10 + (f.xp || 0)); save(); // 요리 창을 먼저 띄운 뒤 careMark → 5/5 도장은 창을 닫은 뒤 홈에서
}
function exchange() {
  const B = opts.bonus; if (SV.ex.d !== KDAY()) SV.ex = { d: KDAY(), n: 0 };
  if (SV.ex.n >= EX_MAX || !B || !B.spend(1)) { sfx('no'); return; }
  SV.ex.n++; SV.acorn += EX_ACORN; sfx('coin'); toastAt(300, 60, '도토리 +' + EX_ACORN, '#6b4423'); save();
}
function say(s) { bubble = { s, t: 4.5 }; }
const PS = () => stage() === 0 ? 1.8 : 1.6; // 홈 몽글이 크기(예전 1.4/1.15 → ×1.4 안팎)
function petH() { const st = stage(); return (st === 0 ? 40 : st === 3 ? 74 * 1.18 : 66 * (st === 1 ? 0.78 : 1)) * PS() * pDepth(); }
function pDepth() { return 0.8 + 0.2 * Math.max(0, Math.min(1, (PY - 520) / 104)); } // 안쪽(벽 쪽)으로 가면 조금 작게
function mouthY() { const st = stage(); return PY - (st === 0 ? 20 : 25 * (st === 3 ? 1.18 : st === 1 ? 0.78 : 1)) * PS() * pDepth(); }
const sleeping = () => night() && Math.sin(T * 0.2) > 0.6 && T > awakeTil && bubble.t <= 0 && petT <= 0 && !play;
function short(cost, key, x, y) { const n = cost - SV.acorn; sfx('no'); shake = { k: key, t: 0.45 }; (modal ? fx : parts).push({ k: 'txt', x, y, vx: 0, vy: -24, life: 1.8, max: 1.8, s: '도토리가 ' + n + '개 모자라요', col: '#d04a3a', bg: 1 }); } // 못 살 때: 단추 흔들림 + 글자
const shk = key => shake && shake.k === key ? Math.sin(shake.t * 55) * 6 * (shake.t / 0.45) : 0;
function idleLine() {
  if (SV.walk) return ''; if (stage() === 0) return '쓰다듬어 주면 싹이 나요!';
  if (SV.full < 40) return '배고파요…'; if (SV.mood < 40) return '심심해요…';
  if (sleeping()) return ['쿨… 쿨…', '음냐… 도토리…'][Math.floor(T / 8) % 2]; // 잠든 얼굴엔 잠꼬대
  if (SV.wd.d !== KDAY() || SV.wd.n < WALK_MAX) return unseen('grow') && Math.floor(T / 6) % 2 ? '성장 탭에 새 옷이 왔대요!' : '산책 가고 싶어요!';
  if (unseen('grow') && Math.floor(T / 6) % 2) return '성장 탭에 새 옷이 왔대요!'; // 새 옷 알림(보면 사라짐)
  return ['오늘도 고마워요', '아지트가 포근해요', '요리 냄새 좋아요', '내일 또 산책 가요!'][Math.floor(T / 6) % 4];
}

function petMove(dt) { // 소품으로 놀러 가기('놓은 물건에 반응') — 키우기 규칙과 무관한 모습만
  moving = false;
  if (SV.walk || stage() === 0) { play = null; PX = 212; PY = 624; return; }
  const go = (tx, ty) => { const dx = tx - PX, dy = ty - PY, d = Math.hypot(dx, dy), v = 150 * dt; if (d <= v) { PX = tx; PY = ty; return true; } PX += dx / d * v; PY += dy / d * v; moving = true; return false; };
  if (!play) {
    if (PX !== 212 || PY !== 624) { go(212, 624); return; }
    const toys = TOYS.filter(t => SV.extra[t[0]]);
    if (!toys.length || modal || drag || petT > 0 || fly || munch > 0 || tab !== 'home') return;
    playCd -= dt; if (playCd > 0) return;
    const t = toys[rint(0, toys.length - 1)]; play = { k: t[0], x: t[1], y: t[2], px: t[3], py: t[4], t: 0, at: false }; playCd = 12 + Math.random() * 10; say(t[5]); return;
  }
  if (!SV.extra[play.k] || fly) { play = null; return; }
  if (!play.at) { if (go(play.px, play.py)) { play.at = true; play.t = 0; bounce = 0.3; sfx('pop'); } }
  else {
    const n0 = Math.floor(play.t / 0.6); play.t += dt; const n1 = Math.floor(play.t / 0.6);
    if (play.k === 'ball') { // 0.6초마다 공을 ±22 굴리고, 몽글이가 공을 따라 좌우로 깡총(공 쪽으로 기울임)
      ballX = ballOff(play.t); PX = play.px + ballX * 0.9; playLean = -0.08 + Math.max(-1, Math.min(1, ballX / 22)) * 0.1;
      if (n1 !== n0) { bounce = n1 % 2 ? 0.12 : 0.2; if (n1 % 2 === 0) sfx('tap'); }
      if (Math.random() < dt * 1.5) parts.push({ k: 'heart', x: PX, y: PY - petH(), vx: 0, vy: -50, life: 1, max: 1, r: 6, col: '#ff8fb0' });
    } else if (play.k === 'tent') { playLean = Math.sin(play.t * 2.2) * 0.08; if (n1 !== n0 && n1 % 2) bounce = 0.12; } // 텐트 안에서 갸웃갸웃
    else playLean = Math.sin(play.t * 3) * 0.1;
    if (play.t > 6) { play = null; playLean = 0; ballX = 0; }
  }
}
// 옷마다 가끔 하는 짓(겉모습만): 한복 = 세배(0.4초 숙이고 0.7초 멈췄다 일어남), 딸기 모자 = 갸웃, 오리 튜브 = 뒤뚱, 도토리 모자 = 끄덕끄덕, 사슴뿔 = 코 반짝. 입을 때·그 옷을 누를 때·26~40초마다
const ACT = { hanbok: 1.6, berry: 1.7, duck: 1.9, acorn: 1.5, deer: 2 }; // 길이(초)
const ACT_SND = { hanbok: 'pop', berry: 'giggle', duck: 'quack', acorn: 'leaf', deer: 'bell' };
const SAY = { hanbok: ['설빔 어때요? 곱죠?', '공손히 인사드려요!'], seol: ['새해 복 많이 받으세요!', '세배 받으세요!', '올해도 건강하세요!'], berry: ['킁킁, 딸기 냄새 나요?', '새콤달콤한 모자예요!'], duck: ['꽥꽥! 물놀이 가요!', '둥둥 떠 볼래요!'], acorn: ['도토리 모자, 딱 맞죠?', '머리가 따끈따끈해요!'], deer: ['딸랑딸랑! 썰매 탈래요?', '코가 반짝반짝해요!'], xmas: ['메리 크리스마스!', '딸랑딸랑! 썰매 탈래요?'] };
const sayKey = k => k === 'hanbok' && inSeol() ? 'seol' : k === 'deer' && /-12-2[0-5]$/.test(KDAY()) ? 'xmas' : k;
function actLine(k) { const l = SAY[sayKey(k)]; return l[rint(0, l.length - 1)]; }
function sayFont(k) { if (SAY[k] && document.fonts && document.fonts.load) document.fonts.load('16px Jua', SAY[sayKey(k)].join('')).catch(() => {}); } // '킁'·'꽥' 같은 드문 글자는 글꼴 조각이 늦게 와서 첫 말풍선만 다른 글씨로 보였다: 입은 옷의 말은 미리 받아 둠
function act(k) { if (!ACT[k]) return; actK = k; bowT = 0; bowCd = 26 + Math.random() * 14; }
function pose() { // 지금 하는 짓의 몸짓: r 기울기 · y 뛰기 · sx, sy 눌림, 나머지는 A.mongle 로
  const t = bowT, k = t < 0 ? '' : actK, o = { r: 0, y: 0, sx: 1, sy: 1, bow: 0, nose: 0, look: null, blink: false, joy: false }, env = (a, b) => { const v = Math.max(0, Math.min(1, t / a, (ACT[k] - t) / b)); return v * v * (3 - 2 * v); };
  if (k === 'hanbok') { const b = t < 0.4 ? Math.sin(t / 0.4 * Math.PI / 2) : t < 1.1 ? 1 : t < 1.6 ? Math.cos((t - 1.1) / 0.5 * Math.PI / 2) : 0; o.bow = b; o.sx = 1 + b * 0.05; o.sy = 1 - b * 0.16; o.blink = b > 0.35; }
  else if (k === 'berry') { const e = env(0.35, 0.4); o.r = 0.17 * e; o.look = 0.8 * e; o.joy = e > 0.4; }
  else if (k === 'duck') { const e = env(0.15, 0.3), q = t * 8.27; o.r = Math.sin(q) * 0.14 * e; o.y = -Math.abs(Math.sin(q)) * 9 * e; o.look = 0; }
  else if (k === 'acorn') { const b = Math.abs(Math.sin(t / 1.5 * TAU)); o.bow = b * 0.55; o.sx = 1 + b * 0.04; o.sy = 1 - b * 0.1; o.blink = b > 0.55; o.look = 0; }
  else if (k === 'deer') { const e = env(0.2, 0.45); o.nose = e * (0.6 - 0.4 * Math.cos(t * 9.4)); o.r = Math.sin(t * 9.4) * 0.05 * e; o.look = 0; }
  return o;
}
function actStep(dt) {
  if (bowT >= 0) {
    const a = bowT, k = actK, home = tab === 'home', at = q => a < q && bowT >= q, R = () => Math.random() - 0.5; bowT += dt;
    if (a === 0) { sfx(ACT_SND[k]); if (home) say(actLine(k)); }
    if (home || (tab === 'grow' && !(growTwo() && growPg))) { // 성장 탭에서는 단 위의 몽글이 자리에
      const X = home ? PX : 110, Y = home ? PY : 284, ph = home ? petH() : 74;
      if (k === 'hanbok' && at(1.15) && home) for (let i = 0; i < 8; i++) parts.push({ k: 'conf', x: X + R() * 90, y: Y - ph * 0.9, vx: R() * 150, vy: -110 - Math.random() * 90, life: 1.5, max: 1.5, r: 4 + Math.random() * 3, rot: Math.random() * 6, col: ['#e8425a', '#ffc93a', '#3fae74', '#3f7fdc', '#ff93b8'][i % 5] });
      if (k === 'berry' && at(0.4)) for (let i = 0; i < 7; i++) parts.push({ k: 'heart', x: X + ph * (0.3 + Math.random() * 0.4), y: Y - ph * (0.75 + Math.random() * 0.35), vx: 12 + Math.random() * 46, vy: -46 - Math.random() * 40, life: 1.2, max: 1.2, r: 5 + Math.random() * 4, col: ['#ff5a6e', '#ff9eb8', '#ff7f9e'][i % 3], wait: i * 0.05 }); // 말풍선 반대쪽으로
      if (k === 'duck' && (at(0.36) || at(0.74) || at(1.12) || at(1.5))) for (let i = 0; i < 8; i++) { const q = i % 2 ? 1 : -1; parts.push({ k: 'drip', x: X + q * (ph * 0.8 + Math.random() * 8), y: Y - 8 - Math.random() * 12, vx: q * (24 + Math.random() * 60), vy: -80 - Math.random() * 80, life: 0.7, max: 0.7, r: 2 + Math.random() * 1.8 }); } // 튜브 양 끝 바깥에서 튐
      if (k === 'acorn' && (at(0.3) || at(1.05))) for (let i = 0; i < 3; i++) { const q = i % 2 ? 1 : -1; parts.push({ k: 'oak', x: X + q * ph * (0.44 + Math.random() * 0.24), y: Y - ph * (0.98 - Math.random() * 0.2), vx: q * (6 + Math.random() * 16), vy: 16 + Math.random() * 14, life: 2.2, max: 2.2, r: 0.8 + Math.random() * 0.3, rot: Math.random() * 6, sw: Math.random() * 6, i: (i + (bowT > 1 ? 2 : 0)) % 4 }); } // 머리 옆에서 살랑살랑
      if (k === 'acorn' && at(0.75)) parts.push({ k: 'nut', x: X + ph * 0.42, y: Y - ph * 0.72, vx: 34, vy: -40, life: 1.9, max: 1.9, r: ph / 100, rot: 0, fy: Y + 2 }); // 도토리 한 알이 톡 떨어져 굴러감
      if (k === 'deer' && (at(0.1) || at(0.75) || at(1.4))) for (let i = 0; i < 4; i++) { const q = [-0.42, 0.42, 0.2, -0.24][i]; parts.push({ k: 'spark', x: X + q * ph + R() * 14, y: Y - ph * (i < 2 ? 1.24 : 1.02) + R() * 12, vx: q * 90 + R() * 40, vy: -34 - Math.random() * 44, life: 0.8, max: 0.8, r: 3 + Math.random() * 3, col: i % 2 ? '#ffd36b' : '#ff9f7a' }); } // 뿔과 방울 둘레에서(얼굴을 덮지 않게)
    }
    if (bowT > ACT[k]) bowT = -1; return;
  }
  const on = Object.keys(ACT).filter(k => SV.wearOn[k]);
  if (!on.length || SV.walk || stage() === 0 || tab !== 'home' || modal || play || fly || munch > 0 || drag || petT > 0 || sleeping()) return;
  bowCd -= dt; if (bowCd <= 0) act(on[rint(0, on.length - 1)]);
}
function ballOff(t) { const n = Math.floor(t / 0.6), f = (t % 0.6) / 0.6, to = n % 2 ? -22 : 22, fr = n === 0 ? 0 : -to; return fr + (to - fr) * (1 - Math.pow(1 - f, 3)); }
function drawToys() { for (const t of TOYS) if (SV.extra[t[0]]) { const pl = play && play.at && play.k === t[0] ? play.t : 0; A.toy(c, t[0], t[1] + (t[0] === 'ball' && pl ? ballX : 0), t[2], T, pl, TOYS_S[t[0]]); } }
function startPeek(k) { if (tab !== 'home') return; const p = k === 'cho' && SV.extra.tent ? [96, 382] : SPOT[k] || [195, 300]; peek = { t: 0, x: p[0], y: p[1], fired: 0 }; }
function peekStep(dt) { // 꾸미기에서 사면: 창이 0.35초에 내려가 바뀐 곳 반짝 + 몽글이 '우와!' → 다시 올라옴
  peekK = 0; if (!peek) return; if (!modal) { peek = null; return; } peek.t += dt; const t = peek.t, e = u => 1 - Math.pow(1 - u, 3);
  peekK = t < 0.35 ? e(t / 0.35) : t < 1.45 ? 1 : t < 1.8 ? 1 - e((t - 1.45) / 0.35) : 0;
  if (!peek.fired && t > 0.3) { peek.fired = 1; burst(peek.x, peek.y, 'spark', 18); ring(peek.x, peek.y, '#fff2a0'); lookX = Math.max(-1, Math.min(1, (peek.x - PX) / 80)); lookT = 1.5; petT = 1.4; joyT = 1.2; bounce = 0.3; say(['우와!', '우와, 예뻐요!', '반짝반짝해요!'][rint(0, 2)]); }
  if (t >= 1.8) peek = null;
}

// ── DOM
function mkDom() {
  const st = document.createElement('style');
  st.textContent = '#mg-ov{position:fixed;left:0;top:0;width:100vw;height:100vh;max-width:100vw;overflow:hidden;z-index:2147483000;background:#f3d9c0;touch-action:none;user-select:none;-webkit-user-select:none}#mg-ov canvas{position:absolute;inset:0;width:100%;height:100%;display:block}';
  document.head.appendChild(st);
  if (!document.querySelector('link[data-mgfont]')) { const l = document.createElement('link'); l.rel = 'stylesheet'; l.href = 'https://fonts.googleapis.com/css2?family=Jua&display=swap'; l.dataset.mgfont = 1; document.head.appendChild(l); }
  ov = document.createElement('div'); ov.id = 'mg-ov'; ov.hidden = true; cv = document.createElement('canvas'); ov.appendChild(cv); document.body.appendChild(ov);
  c = cv.getContext('2d');
  cv.addEventListener('pointerdown', e => {
    e.preventDefault(); audioInit(); if (peek) return; sync(); if (cookT >= 0.25 && !modal) { cookDone(); return; } // 끓는 중 아무 데나 누르면 바로 완성
    if (modal && CHEER[modal.k] && modal.t < CHEER[modal.k]) return; // 축하 창이 뜬 직후(연타 중)에는 모든 탭 무시 — 바로 닫히는 것 방지
    const px = e.clientX * dpr, py = e.clientY * dpr;
    let top = 0; for (const h of hits) top = Math.max(top, h.L); const hs = hits.filter(h => h.L === top);
    const inn = (h, ex, ey) => px >= h.X - ex && px <= h.X + h.Wd + ex && py >= h.Y - ey && py <= h.Y + h.Hd + ey;
    let pk = null; for (let i = hs.length - 1; i >= 0 && !pk; i--) if (!hs[i].bg && inn(hs[i], 0, 0)) pk = hs[i];
    if (!pk) { let bd = 1e9; for (const h of hs) if (!h.bg && inn(h, h.ex, h.ey)) { const d = Math.hypot(px - h.X - h.Wd / 2, py - h.Y - h.Hd / 2); if (d < bd) { bd = d; pk = h; } } } // 작은 단추는 넓힌 영역에서 가장 가까운 것
    if (!pk) pk = hs.find(h => h.bg && inn(h, 0, 0));
    drag = null; if (pk) pk.fn((px - pk.m.e) / pk.m.a, (py - pk.m.f) / pk.m.d); if (drag && !drag.m && pk) { drag.m = pk.m; drag.id = e.pointerId; }
  });
  cv.addEventListener('pointermove', e => { // 몽글이를 누른 채 끌면 40px마다 쓰다듬기 + 손가락 따라 몸 기울임
    if (!drag || !drag.m || modal || peek || (drag.id != null && drag.id !== e.pointerId)) return; const m = drag.m, x = (e.clientX * dpr - m.e) / m.a, y = (e.clientY * dpr - m.f) / m.d;
    drag.acc += Math.hypot(x - drag.x, y - drag.y); drag.vx = (drag.vx || 0) * 0.5 + (x - drag.x) * 0.5; drag.x = x; drag.y = y;
    leanT = Math.max(-1, Math.min(1, (x - drag.x0) / 50 * 0.7 + drag.vx / 6 * 0.3)) * 0.21; // 끈 방향 dx에 비례해 최대 ±12° 기울기
    if (drag.acc >= 40) { drag.acc %= 40; pat(x, y, true); }
  });
  const up = e => { if (drag && drag.id != null && drag.id !== e.pointerId) return; drag = null; }; cv.addEventListener('pointerup', up); cv.addEventListener('pointercancel', up); cv.addEventListener('pointerleave', up);
  addEventListener('bonus-look', season); addEventListener('resize', layout); if (window.visualViewport) visualViewport.addEventListener('resize', () => { if (!ov.hidden) layout(); });
  const cookFlush = () => { if (cookT >= 0 && cookRes) cookDone(); }; /* 끓는 중에 나가도 요리 결과는 받게(재료만 빠지지 않게) */
  addEventListener('pagehide', cookFlush); document.addEventListener('visibilitychange', () => { if (document.hidden) cookFlush(); });
  document.addEventListener('visibilitychange', () => { if (!AU.ctx || ov.hidden) return; if (document.hidden) AU.ctx.suspend(); else AU.ctx.resume(); });
  addEventListener('keydown', e => { if (ov.hidden) return; if (e.key === 'Escape') { if (modal) closeModal(); else close(); } });
}
function layout() {
  if (!cv) return; dpr = Math.min(2, window.devicePixelRatio || 1);
  // 화면 폭: 페이지(사이트 머리줄 등)가 넓어 레이아웃 폭이 화면보다 커져도 실제 보이는 폭(visualViewport)에 맞춤 → 가로 넘침 없음
  const vv = window.visualViewport, vw = Math.round(vv ? Math.min(innerWidth, vv.width) : innerWidth), vh = Math.round(vv ? Math.min(innerHeight, vv.height) : innerHeight);
  ov.style.width = vw + 'px'; ov.style.height = vh + 'px'; let px = vw * dpr * vh * dpr; if (px > 3.6e6) dpr *= Math.sqrt(3.6e6 / px);
  cv.width = Math.round(vw * dpr); cv.height = Math.round(vh * dpr);
  // 세로 화면(폰): 폭을 꽉 채움. 높이가 모자라면 가운데 내용을 최대 120만큼 줄여서 맞춤(아래 탭은 늘 보임)
  if (vw / vh < 0.75) { sc = Math.min(vw / W, vh / (H - 120)); HV = Math.min(H, vh / sc); }
  else { sc = Math.min(vw / W, vh / H); HV = H; if (vw / vh > 1.2) { sc = Math.min(vw / W, sc * 1.35); HV = Math.min(H, vh / sc); } } // PC 가로 화면: 방·펫 ×1.35(위 장식 일부는 HUD 뒤로 — 폰 짧은 화면과 같은 방식)
  CUT = H - HV; ox = (vw - W * sc) / 2; oy = (vh - HV * sc) / 2; bgCache.k = ''; sideCache.k = '';
}

// ── 계절 옷: SN 이 있으면 창밖·창턱·산책길만 그 계절로(그림은 /js/skin/mongle-s-<계절>.js). '' 이면 지금 모습 그대로
let SN = '', SE = null, MN = 0, GP, CP; const SES = {}, PN = {}, CV = {};
function season() { const b = opts.bonus, n = b && b.season ? b.season('mongle') : '', F = n && window.NRS && NRS['mongle-s-' + n]; MN = KDAY().substr(5, 2) % 3; SN = F ? n + MN : ''; SE = F ? SES[n] || (SES[n] = F(kit())) : null; }
const kit = () => { // 계절 파일에 건네는 붓과, 네 철이 같이 쓰는 물건(장독·소나무·벚나무 줄기·새집·오솔길·그네). dye: '#rrggbb' 색에 밤 색 곱하기
  let g, D, M = {}, m = 0; const { sin, cos, sqrt } = Math, hs = n => (n = sin(n * 127.1 + 3.7) * 43758.5) - Math.floor(n), rp = (n, f) => { for (let i = 0; i < n; i++) f(i); },
    q = v => D && v[0] === '#' ? '#' + D.map((m, i) => Math.min(255, parseInt(v.substr(1 + i * 2, 2), 16) * m | 0).toString(16).padStart(2, 0)).join('') + v.slice(7) : v,
    gr = (G, C) => { C.forEach((v, i) => G.addColorStop(i / (C.length - 1), q(v))); return G; }, rg = (x, y, r, ...C) => gr(g.createRadialGradient(x, y, 0, x, y, r), C), lg = (x, y, X, Y, ...C) => gr(g.createLinearGradient(x, y, X, Y), C),
    p2 = d => M[d] || (m++ > 600 && (M = {}, m = 0), M[d] = new Path2D(d)), // 같은 길은 다시 만들지 않는다
    el = (v, x, y, a, b = a, r = 0) => { g.fillStyle = q(v); g.beginPath(); g.ellipse(x, y, a, b, r, 0, 7); g.fill(); }, ln = (w, v, d) => { g.lineWidth = w; g.strokeStyle = q(v); g.stroke(p2(d)); }, sh = (v, d) => { g.fillStyle = q(v); g.fill(p2(d)); },
    at = (x, y, s, f, r = 0) => { g.save(); g.translate(x, y); g.rotate(r); g.scale(s, Math.abs(s)); f(); g.restore(); },
    puff = (x, y, r, C, sd, k = 0.8) => C.forEach((v, i) => { // 잎·구름 덩이: 어두운 색부터, 한 색은 한 번에
      const u = i / (C.length - 1), e = (X, Y, a, b) => { g.moveTo(X + a, Y); g.ellipse(X, Y, a, b, 0, 0, 7); }; g.fillStyle = q(v); g.beginPath(); if (!i) e(x, y, r * 0.75, r * 0.7 * k);
      rp(12, j => { const a = i ? hs(sd + i * 17 + j) * 6.28 : j * 0.524, d = r * (0.74 - 0.26 * u) * (i ? sqrt(hs(sd + j * 7 + i)) : 0.9), z = r * (0.36 - 0.2 * u) * (0.75 + 0.5 * hs(sd + j * 3 + i * 5)); e(x + cos(a) * d - r * 0.18 * u, y + (sin(a) * d - r * 0.3 * u) * k, z, z * 0.85); }); g.fill(); }),
    mass = (v, P) => { g.fillStyle = q(v); g.beginPath(); P.forEach(([x, y, a, b = a]) => { g.moveTo(x + a, y); g.ellipse(x, y, a, b, 0, 0, 7); }); g.fill(); }; // 둥근 것 여럿을 한 덩어리로: 구름에 안쪽 금이 생기지 않는다
  return { A, hs, rp, el, ln, rg, lg, sh, at, puff, mass, on: x => { g = x; }, ctx: () => g, dye: d => { D = d; }, mo: () => MN, // mo: 그 철의 몇째 달(0·1·2). 열 때 정해 닫을 때까지 그대로
    hill: (H, y, a, p) => { let d = 'M0 ' + H; for (let x = 0; x < 371; x += 10) d += 'L' + x + ' ' + (y + sin(x / 74 + p) * a + sin(x / 28.5 + p) * a * 0.3); return d + 'L370 ' + H + 'Z'; }, road: h => `M185 ${h}C74 ${0.85 * h} 55.5 ${0.72 * h} 92.5 ${0.64 * h}C166.5 ${0.55 * h} 222 ${0.62 * h} 266.4 ${0.54 * h}`,
    loop: P => { const n = P.length, m = i => { const [a, b] = P[i % n], [d, e] = P[(i + 1) % n]; return (a + d) / 2 + ' ' + (b + e) / 2; }; return 'M' + m(0) + P.map((_, i) => 'Q' + P[(i + 1) % n].join(' ') + ' ' + m(i + 1)).join('') + 'Z'; }, // 점들을 둥글게 이은 닫힌 덩이
    star: (P, L, x, y, w, h) => { L.forEach(l => ln(0.5, '#dfe6ff44', 'M' + l.map(i => [x + P[i][0] * w, y + P[i][1] * h]).join('L'))); P.forEach(([a, b, s]) => { a = x + a * w; b = y + b * h; el(rg(a, b, 4.4 * s, '#e6ecff88', '#e6ecff00'), a, b, 4.4 * s); el('#ffffff', a, b, 1.05 * s); }); },
    way: (k, e, f, n, p) => at(0, 0, 1, () => { // 창밖 오솔길: 앞으로 올수록 넓어지고 언덕마루에서 넘어간다(가늘면 김이나 연기로 보인다). p: 잔돌
      const L = k === 1, d = L ? 'M102.4 130C104 141 117 146 120 155C123 164 114 174 119 190H152C141 178 134 169 131 158C128 147 108 141 105.8 130Z' : 'M56.6 130C57.6 140 62.6 145 61 153C60 163 48 172 36 190H74C72 178 73 167 71.6 156C70 146 61.4 140 60 130Z'; g.clip(p2('M0 138C40 129 90 132 150 139V190H0Z')); ln(1.4, e, d); sh(lg(0, 134, 0, 190, f, n), d);
      if (p) (L ? [[126, 186], [138, 184], [122, 176], [131, 173], [125, 165], [127, 157], [119, 149]] : [[48, 185], [63, 187], [56, 177], [68, 175], [62, 168], [67, 160], [64, 150]]).forEach(([x, y]) => el(p, x, y, (y - 138) * 0.034, (y - 138) * 0.017)); }),
    trunk: (...C) => { const T = 'M104 192C111 168 109 140 105 120C102 104 93 86 78 71C60 54 34 45 4 49V45C36 38 64 45 84 61C96 71 106 81 112 92C114 80 120 56 136 28L147 24C135 50 129 78 127 100C125 126 127 160 138 192Z'; sh(lg(100, 0, 136, 0, ...C), T); ln(1.1, '#42282866', T); ln(1.3, '#51353399', 'M112 186C116 160 114 138 112 118M122 186C123 150 121 120 126 84M96 82C84 68 66 56 44 50'); },
    nest: (C, f) => at(114, 137, 1, () => { const R = 'M-13.5-7.5L0-20.5 13.5-7.5 11-5.4 0-15.4-11-5.4Z', B = 'M-10-9L0-16 10-9V12H-10Z', b = '#5d3b34'; sh('#3a242833', 'M-9-9h23v24h-20z'); sh(lg(-10, 0, 10, 0, ...C), B); ln(1, b, B); ln(0.7, '#8a573488', 'M-10-3H10M-10 4H10'); el('#4a2b26', 0, -2, 4.6); ln(1.4, b, 'M0 6v3.4'); el('#c98a50', 0, 6, 1.4); if (f) f(); else { sh(lg(0, -20, 0, -8, '#e8806a', '#b84c3f'), R); ln(1, b, R); } }),
    jar: (x, y, w, h, n, top) => at(x, y, 1, () => { // 장독: 윤기 도는 짙은 갈색, 손가락으로 그은 물결, 어깨 위에 얹힌 뚜껑. top(반폭, 높이)은 뚜껑 위에 앉는 것
      const m = w * 0.6, b = w * 0.5, B = m + 2.6, y0 = -h - 3.4, J = `M${-b} 0C${-w * 1.1} ${-h * 0.22} ${-w * 1.16} ${-h * 0.8} ${-m} ${-h}H${m}C${w * 1.16} ${-h * 0.8} ${w * 1.1} ${-h * 0.22} ${b} 0Q0 ${h * 0.07} ${-b} 0Z`, v = w * 0.29;
      el('#2a1c2a4d', w * 0.18, 0.4, w * 1.05, w * 0.2); sh(lg(-w, 0, w, 0, '#8a4a34', '#b46c4a', '#7a4331', '#4a2822', '#5e3830'), J); ln(0.9, '#2e151499', J);
      ln(1, '#3a1c1a88', `M${-w * 0.84} ${-h * 0.79}Q0 ${-h * 0.7} ${w * 0.84} ${-h * 0.79}`); ln(1.3, '#dba27cb0', n % 2 ? `M${-w * 0.9} ${-h * 0.5}q${v / 2} ${-h * 0.13} ${v} 0t${v} 0t${v} 0t${v} 0t${v} 0t${v} 0` : `M${-w * 0.9} ${-h * 0.56}Q0 ${-h * 0.44} ${w * 0.9} ${-h * 0.56}M${-w * 0.5} ${-h * 0.4}q3-6 6 0M${w * 0.1} ${-h * 0.38}q3-6 6 0`);
      g.lineCap = 'round'; ln(w * 0.15, '#ffe6d2cc', `M${-w * 0.56} ${-h * 0.86}Q${-w * 0.8} ${-h * 0.72} ${-w * 0.79} ${-h * 0.56}`); el('#ffe6d299', -w * 0.75, -h * 0.4, w * 0.06, h * 0.05);
      el('#2a1210', 0, -h, m + 1, w * 0.13); const l = lg(-B, 0, B, 0, '#94553d', '#bd7a59', '#7d4634', '#452420'), E = `M${-B} ${y0}Q0 ${y0 + w * 0.3} ${B} ${y0}`;
      sh(l, E + `L${B - 0.6} ${y0 + 3.2}Q0 ${y0 + 3.2 + w * 0.3} ${0.6 - B} ${y0 + 3.2}Z`); sh(l, E + `C${B * 0.9} ${y0 - 4.4} ${B * 0.4} ${y0 - 5.6} 0 ${y0 - 5.6}S${-B * 0.9} ${y0 - 4.4} ${-B} ${y0}Z`); ln(0.8, '#e8b49499', E); el('#8f523c', 0, y0 - 5.6, 2.6, 1.6); if (top) top(B, y0);
    }),
    pine: (C, s) => { sh(lg(0, -34, 0, 1, '#c9774c', '#a9644a', '#6d4d43'), 'M-3 1C-1.4-6 1.4-11 .2-18C-.8-24 .8-29 1.4-36H4.4C4.2-28 2.6-23 3.4-17C4.4-10 1.6-5 3 1Z'); ln(1.5, '#b56a4a', 'M1-25Q-4-28-8-34M3-26Q8-28 11-34'); puff(-7, -36, 9, C, s, 0.62); puff(9, -37, 9.6, C, s + 3, 0.62); puff(1.5, -42, 11.5, C, s + 6, 0.66); }, // 우리 소나무: 길고 붉게 굽은 줄기, 잎은 꼭대기에만
    swing: (q, S, a, f) => at(337, 297 * q, 1.2 * S, () => at(-30, -37, 1, () => { ln(0.9, '#8a6a4a', 'M-3.6 0V24M3.6 0V24'); sh('#c98a50', 'M-5.6 23h11.2v2.6h-11.2z'); ln(0.7, '#5d3b34', 'M-5.6 23h11.2v2.6h-11.2z'); if (f) f(); }, a)) };
};
function pane(k, nt, q) { // 멈춘 창밖(150x190)은 한 번만 굽는다. k: 0 가운데 창, 1·2 옆 벽 창, 3 상태 줄 뒤
  const n = [SN, nt, q].join(), p = PN[k] || (PN[k] = { o: document.createElement('canvas') }); if (p.n !== n) { p.n = n; p.o.width = Math.ceil(150 * q); p.o.height = Math.ceil(190 * q); const g = p.o.getContext('2d'); g.scale(q, q); SE.win(g, nt, k); } return p.o;
}
function glass([x, y, s, k], f) { // 유리 네 칸에만 그림: 창살과 커튼은 늘 앞에
  c.save(); c.translate(x, y); c.scale(s, s); c.clip(GP || (GP = new Path2D('M4.2 102.2V75A70.8 70.8 0 0 1 72.7 4.2H77.3V6H72.7V102.2ZM77.3 102.2V4.2A70.8 70.8 0 0 1 145.8 75V102.2ZM4.2 106.8H72.7V185.8H4.2ZM77.3 106.8H145.8V185.8H77.3Z')));
  if (k % 3 < 1) c.clip(CP || (CP = new Path2D('M28-8C30 66 6 95 16 118C4 142-4 180-14 208H164C154 180 146 142 134 118C144 95 120 66 122-8Z'))); f(); c.restore();
}
const midWin = () => [120, 140, 1, CUT > 200 ? 3 : 0];
function wall() { // 옆 벽: 창(1 장독대 · 2 벚나무)과 그만큼 비켜 선 액자 f · 시계 k. 사이는 늘 24px 넘게 비운다
  const e = Math.min(ox / sc, 520), g = 24 / sc, r = { w: [], f: -e * 0.55, k: e * 0.4 }, add = (x, s, i) => r.w.push([x, 376 - 202 * s, s, i]);
  if (!SE || CUT < 200) return r; // 가운데 창이 다 보이는 화면(접는 폰·네모난 창)에는 달지 않는다: 같은 풍경이 둘 나란히 보인다
  const a = Math.min(0.74, (e - 168 - g) / 172), k = Math.max(58, Math.min(r.k, e - 181 - g)), b = Math.min(0.74, (e - 53 - k - g) / 172);
  if (a > 0.55) { const l = -8 - 171 * a; add(l + 10.5 * a, a, 1); r.f = l - Math.max(g, (e + l - 146) * 0.42) - 74; }
  if (b > 0.45) { r.k = k; add(W + (k + 43 + g + e - 10) / 2 - 75 * b, b, 2); }
  return r;
}
const wins = () => [midWin()].concat(wall().w);
function wallWin([x, y, s, k], nt) { // 옆 벽 창: 가운데 창과 같은 틀
  baseT(); c.translate(x, y - CUT); c.scale(s, s); const F = new Path2D('M0 190V75A75 75 0 0 1 150 75V190Z'), v = nt ? '#8e6a6a' : '#fff4e6', l = (w, o, p) => { c.lineWidth = w; c.strokeStyle = o; p ? c.stroke(p) : c.stroke(); };
  c.save(); c.clip(F); c.drawImage(pane(k, nt, sc * dpr * s), 0, 0, 150, 190); c.restore(); l(9, v, F); l(2, '#8a5a3e', F); l(5, v, new Path2D('M75 6V190M0 104.5H150'));
  A.rr(c, -10, 188, 170, 12, 4); c.fillStyle = nt ? '#9a7466' : '#f6dcc0'; c.fill(); l(2, '#8a5a3e');
}
function lights(nt) { // 창마다 드는 빛: 바닥에 창 모양으로 눕는다. 방과 옆 벽에 같은 좌표로 그려 이음매가 없다
  const u = SE.sun, v = u[nt ? 2 : 0]; wins().forEach(([x, y, s]) => {
    A.glow(c, x + 75 * s, y + 90 * s, 122 * s, u[nt ? 2 : 0], 0.2); c.save(); c.globalCompositeOperation = 'lighter'; c.transform(s, 0, -0.62 * s, -0.62 * s, x + 128 * s, 492 + 118 * s); c.fillStyle = A.rgba(v, u[nt ? 3 : 1] / 4);
    for (const m of [0, 2, 4, 6]) for (const [X, Y, w, h] of [[4, 8, 66, 92], [80, 8, 66, 92], [4, 110, 66, 76], [80, 110, 66, 76]]) { A.rr(c, X + m, Y + m, w - 2 * m, h - 2 * m, 8); c.fill(); } c.restore();
  });
}
function cover(w, u, v) { // 덮개: 구운 배경에서 창 자리를 떼어 유리만 뚫는다. 움직이는 것 위에 덮으면 매 장 창 모양대로 자르지 않아도 된다. u·v: 배경 한 점의 크기
  const [x, y, s, k] = w, { a, e, f } = c.getTransform(), X = Math.floor(a * x + e), Y = Math.floor(a * y + f), p = CV[k] || (CV[k] = { o: document.createElement('canvas') }), o = p.o, keep = c;
  o.width = Math.ceil(150 * s * a) + 1; o.height = Math.ceil(200 * s * a) + 1; p.r = [(X - e) * u, (Y - f) * v, o.width * u, o.height * v];
  c = o.getContext('2d'); c.drawImage(keep.canvas, -X, -Y); c.setTransform(a, 0, 0, a, e - X, f - Y); c.globalCompositeOperation = 'destination-out'; glass(w, () => c.fillRect(0, 0, 150, 190)); c.globalCompositeOperation = 'source-over'; sill(w, SE.base); c = keep;
}
function sill([x, y, s, k], f) { if (f && k !== 1) { c.save(); c.translate(x + (k ? 92 : 90) * s, y + 188 * s); f(c, T, night()); c.restore(); } } // 창턱 물건: 멈춘 것(base)은 덮개에, 움직이는 것(sill)은 매 장
function winAir(ws) { ws.forEach(w => { const [x, y, s, k] = w, p = CV[k]; c.save(); c.beginPath(); c.rect(...p.r); c.clip(); c.translate(x, y); c.scale(s, s); SE.air(c, T, night(), k); c.restore(); c.drawImage(p.o, ...p.r); sill(w, SE.sill); }); }

// ── 장면
function drawSides() { // 가로 화면 양옆: 같은 방의 벽·바닥을 이어 그림(같은 게임 좌표 → 이음새 없음) + 램프 빛이 옆까지 번짐
  const vw = cv.width / dpr, vh = cv.height / dpr; c.setTransform(dpr, 0, 0, dpr, 0, 0);
  if (ox < 4) { c.fillStyle = night() ? '#3a2f4e' : '#f3d9c0'; c.fillRect(0, 0, vw, vh); return; }
  const D = SV.deco, sk = [vw, vh, night(), D.wall, D.curtain, sc, CUT, Math.floor(Date.now() / 60000), SN].join('|'); // 벽시계: 1분에 한 번 다시 그림
  if (sideCache.k !== sk) {
    const o = sideCache.cv || document.createElement('canvas'); o.width = Math.ceil(vw * dpr); o.height = Math.ceil(vh * dpr); const keep = c; c = o.getContext('2d');
    const nt = night(), wp = DECO.wall.o.find(q => q[0] === D.wall)[3], cc = DECO.curtain.o.find(q => q[0] === D.curtain)[3];
    const wr = wideRoom() || { ext: Math.ceil(ox / sc / 816 + 0.01) * 816, h: Math.max(H, (vh - oy) / sc + CUT + 40) }, ext = wr.ext; // 816 = 벽지 무늬 34·판자 48 의 공배수 → 무늬가 가운데 방과 딱 맞음
    c.setTransform(dpr * sc, 0, 0, dpr * sc, ox * dpr, oy * dpr); c.translate(0, -CUT);
    c.save(); c.translate(-ext, 0); A.room(c, W + ext * 2, wr.h, 470, 0, nt, wp); c.restore();
    c.fillStyle = A.rgba(wp.b, 1); c.fillRect(-ext, -oy / sc - 10, W + ext * 2, oy / sc + 10); // 위쪽 여백(세로 남는 곳)
    roomLight(c, nt); A.glow(c, 340, 358, 120, '#ffcf7a', 0.45); // 램프 불빛(가운데 방의 같은 빛이 옆으로 이어짐)
    if (SE) lights(nt);
    // 왼쪽: 둥근 창 하나 더 + 소파 + 액자 · 오른쪽: 선반 + 화분 + 작은 창
    const L = -Math.min(ox / sc, 520), Rr = W + Math.min(ox / sc, 520), wl = wall();
    // 옆 공간은 가운데(창·책장·램프)와 다른 물건으로: 왼쪽 액자 둘·소파·러그 끝 / 오른쪽 벽시계·털실 바구니·화분
    if (L < -150) { frames(wl.f, 300, nt); sofa(L * 0.55, 470); shadowE(L * 0.25 + 10, 471, 40, 6); A.plant(c, L * 0.25 + 10, 470, 1.1, 0); A.rug(c, Math.min(L * 0.42, -128), 650, 120, 34, '#f2b8a8'); } // 깔개 오른쪽 끝이 가운데 방 밑으로 들어가 자로 자른 듯 잘리지 않게
    if (Rr > W + 150) { wallClock(wl.w.length ? W + wl.k : W + (Rr - W) * 0.4, 290, nt); basket(W + (Rr - W) * 0.32, 640); shadowE(W + (Rr - W) * 0.72, 561, 30, 7); A.plant(c, W + (Rr - W) * 0.72, 560, 1.2, 0); }
    // 가장자리로 갈수록 살짝 어둡게(가운데로 눈이 감)
    c.setTransform(dpr, 0, 0, dpr, 0, 0);
    for (const side of [0, 1]) { const x0 = side ? ox + W * sc : 0, x1 = side ? vw : ox, g = c.createLinearGradient(side ? x0 : x1, 0, side ? x1 : x0, 0); g.addColorStop(0, 'rgba(40,20,30,0)'); g.addColorStop(1, nt ? 'rgba(30,15,35,0.45)' : 'rgba(60,30,20,0.28)'); c.fillStyle = g; c.fillRect(x0, 0, x1 - x0, vh); }
    if (SE) { const u = 1 / sc / dpr; wl.w.forEach(w => wallWin(w, nt)); baseT(); c.translate(0, -CUT); wl.w.forEach(w => cover(w, u, u)); } // 덮개는 다 그린 뒤 한꺼번에(뜰 때마다 배경이 복사됨)
    c = keep; sideCache.k = sk; sideCache.cv = o;
  }
  c.drawImage(sideCache.cv, 0, 0, vw, vh);
  if (SE) { baseT(); c.translate(0, -CUT); winAir(wall().w); c.setTransform(dpr, 0, 0, dpr, 0, 0); }
  if (tab === 'home' && ox > 60) for (let i = 0; i < 12; i++) { const side = i % 2, x = side ? ox + W * sc + ((i * 97 + T * 6) % Math.max(1, ox)) : (i * 131 + T * 6) % Math.max(1, ox), y = oy + (300 + (i * 137) % 300 + Math.sin(T + i) * 6) * sc; A.glow(c, x, y, 7 * sc, '#ffe9b0', 0.5); }
}
function wideRoom() { if (ox / sc < 100) return null; const vh = cv.height / dpr; return { ext: Math.ceil(ox / sc / 816 + 0.01) * 816, h: Math.max(H, (vh - oy) / sc + CUT + 40) }; } // PC: 가운데 방도 옆과 같은 큰 방으로 그려 판자 원근이 이어짐
function frames(x, y, nt) { // 옆 벽 액자 둘(풍경·하트)
  c.save(); c.translate(x, y); c.rotate(-0.03);
  A.rr(c, -70, -40, 84, 64, 6); c.fillStyle = '#b07a4a'; c.fill(); c.strokeStyle = '#6e4224'; c.lineWidth = 2; c.stroke();
  const g = c.createLinearGradient(0, -34, 0, 18); g.addColorStop(0, nt ? '#4a4a7a' : '#bfe6ff'); g.addColorStop(1, nt ? '#2e3a5a' : '#fff1d0'); A.rr(c, -63, -33, 70, 50, 3); c.fillStyle = g; c.fill();
  c.fillStyle = nt ? '#3f6a5a' : '#8fcf7f'; c.beginPath(); c.moveTo(-63, 17); c.quadraticCurveTo(-40, -8, -20, 6); c.quadraticCurveTo(-6, -6, 7, 8); c.lineTo(7, 17); c.closePath(); c.fill();
  c.fillStyle = nt ? '#fff6c8' : '#fff7b0'; c.beginPath(); c.arc(-12, -20, 6, 0, TAU); c.fill();
  c.rotate(0.08); A.rr(c, 26, -20, 46, 46, 23); c.fillStyle = '#f6d6b8'; c.fill(); c.strokeStyle = '#a5735a'; c.stroke();
  c.fillStyle = '#ff8fa3'; c.beginPath(); c.moveTo(49, 14); c.bezierCurveTo(30, 0, 38, -12, 49, -4); c.bezierCurveTo(60, -12, 68, 0, 49, 14); c.fill();
  c.restore();
}
function wallClock(x, y, nt) { // 옆 벽 둥근 시계(실제 시각)
  c.save(); c.translate(x, y); const d = new Date(Date.now() + 9 * 3600e3), hh = d.getUTCHours() % 12 + d.getUTCMinutes() / 60, mm = d.getUTCMinutes();
  c.fillStyle = 'rgba(50,25,15,0.18)'; c.beginPath(); c.arc(3, 5, 40, 0, TAU); c.fill();
  c.fillStyle = '#c08a5a'; c.beginPath(); c.arc(0, 0, 40, 0, TAU); c.fill(); c.strokeStyle = '#6e4224'; c.lineWidth = 2; c.stroke();
  c.fillStyle = nt ? '#f4ead8' : '#fffaf0'; c.beginPath(); c.arc(0, 0, 32, 0, TAU); c.fill();
  c.strokeStyle = '#8a6a5a'; c.lineWidth = 2; for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; c.beginPath(); c.moveTo(Math.cos(a) * 26, Math.sin(a) * 26); c.lineTo(Math.cos(a) * (i % 3 ? 29 : 23), Math.sin(a) * (i % 3 ? 29 : 23)); c.stroke(); }
  c.lineCap = 'round'; c.strokeStyle = '#4a3530'; c.lineWidth = 3.4; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(hh / 12 * TAU) * 15, -Math.cos(hh / 12 * TAU) * 15); c.stroke();
  c.lineWidth = 2.2; c.beginPath(); c.moveTo(0, 0); c.lineTo(Math.sin(mm / 60 * TAU) * 23, -Math.cos(mm / 60 * TAU) * 23); c.stroke();
  c.fillStyle = '#e07a5f'; c.beginPath(); c.arc(0, 0, 3.5, 0, TAU); c.fill(); c.restore();
}
function basket(x, y) { // 털실 바구니(엮은 결 + 털실 공 셋)
  shadowE(x, y + 2, 70, 9); c.save(); c.translate(x, y);
  [['#9be0ff', -26, -44], ['#ffb3c1', 4, -50], ['#ffd36b', 28, -42]].forEach(([col, bx, by]) => { const g = c.createRadialGradient(bx - 5, by - 6, 2, bx, by, 18); g.addColorStop(0, A.mix(col, '#ffffff', 0.5)); g.addColorStop(1, col); c.fillStyle = g; c.beginPath(); c.arc(bx, by, 18, 0, TAU); c.fill(); c.strokeStyle = A.mix(col, '#000000', 0.25); c.lineWidth = 1.2; for (let i = 0; i < 3; i++) { c.beginPath(); c.ellipse(bx, by, 18, 6 + i * 4, i * 0.9, 0, TAU); c.stroke(); } });
  c.beginPath(); c.moveTo(-58, -40); c.lineTo(58, -40); c.lineTo(48, 0); c.lineTo(-48, 0); c.closePath();
  const g = c.createLinearGradient(0, -40, 0, 0); g.addColorStop(0, '#e0a868'); g.addColorStop(1, '#a8703e'); c.fillStyle = g; c.fill(); c.strokeStyle = '#7a4b2f'; c.lineWidth = 2; c.stroke();
  c.save(); c.clip(); c.strokeStyle = 'rgba(110,60,25,0.45)'; c.lineWidth = 1.4; for (let yy = -32; yy < 0; yy += 8) { c.beginPath(); c.moveTo(-60, yy); c.lineTo(60, yy); c.stroke(); } for (let xx = -56; xx < 60; xx += 10) { c.beginPath(); c.moveTo(xx, -40); c.lineTo(xx * 0.85, 0); c.stroke(); } c.restore();
  A.rr(c, -62, -46, 124, 10, 5); c.fillStyle = '#c98a50'; c.fill(); c.stroke(); c.restore();
}
function sofa(x, y) { // 코드로 그린 작은 소파(옆 방 연장)
  shadowE(x, y + 1, 96, 8); c.save(); c.translate(x, y);
  const g = c.createLinearGradient(0, -70, 0, 0); g.addColorStop(0, '#f6b8a0'); g.addColorStop(1, '#d9846a');
  A.rr(c, -80, -74, 160, 46, 20); c.fillStyle = g; c.fill(); c.strokeStyle = '#9a5444'; c.lineWidth = 2; c.stroke();
  A.rr(c, -86, -38, 172, 30, 12); c.fillStyle = '#e99a80'; c.fill(); c.stroke();
  for (const sx of [-1, 1]) { A.rr(c, sx * 86 - 14, -54, 28, 48, 12); c.fillStyle = '#f0a88e'; c.fill(); c.stroke(); }
  c.fillStyle = '#7a4b2f'; c.fillRect(-72, -8, 8, 8); c.fillRect(64, -8, 8, 8);
  A.rr(c, -50, -66, 40, 30, 10); c.fillStyle = '#fff2c2'; c.fill(); c.strokeStyle = '#d9b060'; c.stroke();
  c.restore();
}
function shadowE(x, y, rx, ry) { const g = c.createRadialGradient(x, y, 0, x, y, rx); g.addColorStop(0, 'rgba(50,25,15,0.3)'); g.addColorStop(1, 'rgba(50,25,15,0)'); c.save(); c.translate(x, y); c.scale(1, ry / rx); c.translate(-x, -y); c.fillStyle = g; c.beginPath(); c.arc(x, y, rx, 0, TAU); c.fill(); c.restore(); }
function roomLight(c, nt) { // 램프 아래 바닥 빛 웅덩이 + 벽에 번진 불빛 (방·양옆 같은 좌표 → 이음새 없음)
  c.save(); c.globalCompositeOperation = 'lighter';
  let g = c.createRadialGradient(340, 520, 0, 340, 520, 160); g.addColorStop(0, nt ? 'rgba(255,200,120,0.3)' : 'rgba(255,200,120,0.2)'); g.addColorStop(1, 'rgba(255,200,120,0)');
  c.translate(340, 520); c.scale(1, 0.5); c.translate(-340, -520); c.fillStyle = g; c.beginPath(); c.arc(340, 520, 160, 0, TAU); c.fill(); c.restore();
  c.save(); c.globalCompositeOperation = 'lighter'; g = c.createRadialGradient(340, 360, 0, 340, 360, 230); g.addColorStop(0, nt ? 'rgba(255,190,110,0.22)' : 'rgba(255,200,130,0.1)'); g.addColorStop(1, 'rgba(255,190,110,0)'); c.fillStyle = g; c.beginPath(); c.arc(340, 360, 230, 0, TAU); c.fill(); c.restore();
}
function roomBg() {
  const D = SV.deco, k = [D.wall, D.curtain, D.rug, night(), SV.extra.garland, SV.extra.frame, SV.extra.byung, Object.keys(SV.dex.c)[0], cv.width, sc, SN].join('|');
  if (bgCache.k === k) return bgCache.cv;
  const o = bgCache.cv || document.createElement('canvas'), s = sc * dpr; o.width = Math.ceil(W * s); o.height = Math.ceil(H * s);
  const g = o.getContext('2d'), keep = c; c = g; c.setTransform(s, 0, 0, s, 0, 0);
  const wp = DECO.wall.o.find(q => q[0] === D.wall)[3], cc = DECO.curtain.o.find(q => q[0] === D.curtain)[3], nt = night();
  const wr = wideRoom(); if (wr) { c.save(); c.translate(-wr.ext, 0); A.room(c, W + wr.ext * 2, wr.h, 470, 0, nt, wp); c.restore(); } else A.room(c, W, H, 470, 0, nt, wp);
  A.window(c, 120, 140, 150, 190, 2, nt, cc);
  roomLight(c, nt);
  shadowE(64, 451, 58, 7); shadowE(80, 591, 42, 8); shadowE(352, 641, 26, 6); shadowE(340, 471, 24, 5);
  A.shelf(c, 16, 250, 96, 200, 1);
  if (SV.extra.frame) { // 엽서 액자
    c.save(); c.translate(300, 200); c.rotate(0.04); A.rr(c, -34, -26, 68, 54, 6); c.fillStyle = '#b07a4a'; c.fill(); c.strokeStyle = '#6e4224'; c.lineWidth = 2; c.stroke();
    c.save(); A.rr(c, -28, -20, 56, 42, 3); c.clip(); c.translate(-28, -20); const ck = Object.keys(SV.dex.c)[0] || '0-0'; const [a, b] = ck.split('-').map(Number); A.scene(c, 56, 42, a, b, 0, SV.pal); c.restore(); c.restore();
  }
  if (SV.extra.byung) A.byung(c, 232, 480, 1, nt); // 해달 병풍: 창 아래 벽 앞
  A.rug(c, 200, 600, 150, 52, DECO.rug.o.find(q => q[0] === D.rug)[3]);
  if (SE) { lights(nt); const w = midWin(); glass(w, () => c.drawImage(pane(w[3], nt, s), 0, 0, 150, 190)); if (w[3] && !wall().w.length) sill(w, SE.base); }
  if (SV.extra.garland) { c.strokeStyle = '#6e4a3a'; c.lineWidth = 1.5; c.beginPath(); c.moveTo(0, 96); c.quadraticCurveTo(W / 2, 150, W, 96); c.stroke(); }
  if (SE && CUT < 200) cover(midWin(), W / o.width, H / o.height);
  c = keep; bgCache.k = k; bgCache.cv = o; return o;
}
function drawGarland() { if (!SV.extra.garland) return; for (let i = 0; i < 11; i++) { const x = 18 + i * 32, tt = x / W, y = (1 - tt) * (1 - tt) * 96 + 2 * (1 - tt) * tt * 150 + tt * tt * 96 + 6; const on = Math.sin(T * 2 + i) > -0.3; const col = ['#ffd36b', '#ff9eae', '#9be0ff', '#a8ecc8'][i % 4]; if (on) A.glow(c, x, y, 16, col, night() ? 0.8 : 0.45); c.fillStyle = A.mix(col, '#ffffff', on ? 0.3 : 0); c.beginPath(); c.ellipse(x, y, 4, 5.5, 0, 0, TAU); c.fill(); } }
function drawMobile() { if (!SV.extra.mobile) return; c.save(); c.translate(64, 120); c.strokeStyle = '#a08070'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(0, -30); c.lineTo(0, 0); c.moveTo(-30, 0); c.lineTo(30, 0); c.stroke(); [-30, 0, 30].forEach((x, i) => { const L = 18 + i * 8, sw = Math.sin(T * 1.5 + i) * 0.15; c.save(); c.translate(x, 0); c.rotate(sw); c.beginPath(); c.moveTo(0, 0); c.lineTo(0, L); c.stroke(); if (i === 1) { c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, L + 8, 8, 0.6, 5.7); c.arc(4, L + 6, 6, 5.4, 0.9, true); c.fill(); } else A.starfruit(c, 0, L + 9, 0.6); c.restore(); }); c.restore(); }

function hud() {
  c.save(); baseT();
  const g = c.createLinearGradient(0, 0, 0, 92); g.addColorStop(0, 'rgba(255,248,238,0.97)'); g.addColorStop(1, 'rgba(255,240,226,0.94)');
  A.rr(c, 10, 10, W - 20, 84, 22); c.fillStyle = g; c.fill(); c.strokeStyle = '#e7c4a6'; c.lineWidth = 2; c.stroke();
  c.save(); A.rr(c, 20, 20, 64, 64, 18); c.fillStyle = A.mix(A.PAL[SV.pal].mid, '#ffffff', 0.6); c.fill(); c.clip(); if (SV.walk) { c.globalAlpha = 0.5; } mg(52, stage() === 0 ? 76 : 90, stage() === 3 ? 0.5 : 0.62, { t: 0.3, ...worn(() => 0) }); c.restore();
  A.rr(c, 20, 20, 64, 64, 18); c.strokeStyle = A.PAL[SV.pal].lo; c.lineWidth = 2.5; c.stroke();
  txt('Lv.' + SV.lv, 94, 34, 17, '#4a3530'); const nl = stage() === 3 ? BRANCH[SV.branch][0] : STAGE_N[stage()] + ' 몽글이', nx = 100 + tw('Lv.' + SV.lv, 17), nm = [nl, nl.split(' ')[0]].find(q => tw(q, 12) <= 218 - nx) || '', nf = Math.max(12, Math.min(14, 14 * (216 - nx) / (tw(nm, 14) || 1))); txt(nm, nx, 34.5, nf, '#e07a5f'); // 자리가 모자라면(휴대폰 가로) '꼬마'만
  const bx = Math.max(118, 97 + tw('기분', 12)), big = fz(12) > 17; bar(bx, big ? 50 : 52, 214 - bx, SV.mood / 100, '#ff8fa3', '기분'); bar(bx, big ? 71 : 70, 214 - bx, SV.full / 100, '#ffc15a', '배');
  pill(224, 22, 116, 28, '#fff', '#f0d2b6'); A.coinAcorn(c, 241, 38, 1); txt(SV.acorn.toLocaleString(), 258, 36.5, 16, '#6b4423'); if (tw(SV.acorn.toLocaleString(), 16) + tw('도토리', 12) + 6 <= 76) txt('도토리', 334, 36.5, 12, '#8a6e5e', 'right');
  const coins = opts.bonus ? opts.bonus.coins() : 0;
  pill(224, 56, 116, 28, '#fff', '#f0d2b6'); A.coin5(c, 241, 70, 0.95); txt(String(coins), 258, 70.5, 16, '#7a5a00'); txt(tw(String(coins), 16) + tw('5락실 코인', 12) + 6 > 76 ? '코인' : '5락실 코인', 334, 70.5, 12, '#8a6e5e', 'right'); // 넓은 화면에서 글씨가 커져 숫자와 겹치면 '코인'만
  // 🔊 · ✕
  const rb = (y, draw, fn) => { c.beginPath(); c.arc(361, y, 14, 0, TAU); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#f0d2b6'; c.lineWidth = 2; c.stroke(); c.save(); c.translate(361, y); c.strokeStyle = '#a5735a'; c.fillStyle = '#a5735a'; c.lineWidth = 2.2; c.lineCap = 'round'; draw(); c.restore(); hit(345, y - 16, 32, 32, fn); };
  rb(36, () => { c.beginPath(); c.moveTo(-7, -3); c.lineTo(-3, -3); c.lineTo(2, -7); c.lineTo(2, 7); c.lineTo(-3, 3); c.lineTo(-7, 3); c.closePath(); c.fill(); if (AU.on) { c.beginPath(); c.arc(3, 0, 6, -0.8, 0.8); c.stroke(); } else { c.beginPath(); c.moveTo(5, -4); c.lineTo(10, 4); c.moveTo(10, -4); c.lineTo(5, 4); c.stroke(); } }, () => { AU.on = !AU.on; try { localStorage.setItem('mg_snd', AU.on ? '1' : '0'); } catch (e) {} });
  rb(72, () => { c.beginPath(); c.moveTo(-5, -5); c.lineTo(5, 5); c.moveTo(5, -5); c.lineTo(-5, 5); c.stroke(); }, () => close());
  c.restore();
}
const TABS = [['home', '아지트'], ['walk', '산책'], ['cook', '요리'], ['dex', '도감'], ['grow', '성장']];
function icon(k, x, y, on) {
  c.save(); c.translate(x, y); c.lineWidth = 2.4; c.strokeStyle = on ? '#c75b3f' : '#a58a7a'; c.fillStyle = on ? '#ffd9b8' : 'rgba(0,0,0,0)'; c.lineJoin = 'round'; c.lineCap = 'round'; c.beginPath();
  if (k === 'home') { c.moveTo(-11, 0); c.lineTo(0, -10); c.lineTo(11, 0); c.lineTo(8, 0); c.lineTo(8, 10); c.lineTo(-8, 10); c.lineTo(-8, 0); c.closePath(); }
  if (k === 'walk') { c.ellipse(-4, 4, 5, 7, -0.3, 0, TAU); c.moveTo(11, -2); c.ellipse(6, -4, 5, 7, 0.3, 0, TAU); }
  if (k === 'cook') { c.moveTo(-11, -3); c.lineTo(11, -3); c.quadraticCurveTo(11, 10, 0, 10); c.quadraticCurveTo(-11, 10, -11, -3); c.moveTo(-14, -3); c.lineTo(14, -3); }
  if (k === 'dex') { c.moveTo(0, -7); c.quadraticCurveTo(-6, -10, -12, -8); c.lineTo(-12, 8); c.quadraticCurveTo(-6, 6, 0, 9); c.quadraticCurveTo(6, 6, 12, 8); c.lineTo(12, -8); c.quadraticCurveTo(6, -10, 0, -7); c.lineTo(0, 9); }
  if (k === 'grow') { c.moveTo(0, -11); c.lineTo(10, 0); c.lineTo(4, 0); c.lineTo(4, 10); c.lineTo(-4, 10); c.lineTo(-4, 0); c.lineTo(-10, 0); c.closePath(); }
  c.fill(); c.stroke(); c.restore();
}
function tabs() {
  A.rr(c, 10, H - 84, W - 20, 74, 26); c.fillStyle = 'rgba(255,250,243,0.97)'; c.fill(); c.strokeStyle = '#e7c4a6'; c.lineWidth = 2; c.stroke();
  TABS.forEach((t, i) => {
    const x = 10 + (W - 20) / 5 * (i + 0.5), on = t[0] === tab;
    if (on) { A.rr(c, x - 34, H - 78, 68, 62, 20); c.fillStyle = '#ffe9d6'; c.fill(); }
    icon(t[0], x, H - 56, on); txt(t[1], x, H - 30, 13, on ? '#c75b3f' : '#a58a7a', 'center');
    // 알림 점
    const dot = (t[0] === 'walk' && SV.walk && walkLeft() === 0) || (t[0] === 'home' && !care().done && stage() > 0 && !SV.walk && care().pat === 0) || (t[0] === 'grow' && unseen('grow'));
    if (dot) { c.beginPath(); c.arc(x + 16, H - 66, 5, 0, TAU); c.fillStyle = '#ff6b6b'; c.fill(); }
    hit(x - 36, H - 82, 72, 70, () => { if (tab !== t[0]) { tab = t[0]; wearPg = 0; sfx('tap'); } });
  });
}

function sHome() {
  c.drawImage(roomBg(), 0, 0, W, H); if (SE) { const w = midWin(); w[3] ? wall().w.length || sill(w, SE.sill) : winAir([w]); }
  drawGarland(); drawMobile();
  if (SV.extra.cho) { c.save(); if (SV.extra.tent) { c.translate(236, 0); c.scale(-1, 1); } A.cho(c, 118, 488, 1, T, night()); c.restore(); } // 청사초롱: 책장과 병풍 사이. 텐트가 있으면 꼭대기와 안 겹치게 왼쪽(책장 앞)으로 걸림
  A.lamp(c, 340, 470, 1, true);
  const pk = potK(); if (pk === 'plant') A.plant(c, 352, 640, 0.9, T); else potIn(pk);
  A.table(c, 80, 590, 1, T);
  A.cushion(c, 215, 628, 1, DECO.cushion.o.find(q => q[0] === SV.deco.cushion)[3]);
  drawToys();
  if (peek && peek.fired) A.glow(c, peek.x, peek.y, 70 + Math.sin(T * 10) * 10, '#fff2a0', 0.7 * (1 - Math.min(1, peek.t / 1.8)));
  // 반짝이 먼지
  for (let i = 0; i < 10; i++) { const x = (i * 61 + T * 8) % W, y = 300 + ((i * 137) % 300) + Math.sin(T + i) * 6; A.glow(c, x, y, 6, '#ffe9b0', 0.6); }
  const back = SV.walk && walkLeft() === 0;
  if (!SV.walk || back) {
    const ph = petH(), ps = PS() * pDepth();
    // 몸 스프링: sy(세로) 0.80→1.15→1, sx는 반대로(부피 유지 느낌) — frame()의 스프링 물리가 sqY를 움직임
    const bp = burpT > 0 ? Math.abs(Math.sin((0.8 - burpT) / 0.8 * Math.PI * 3)) : 0; // 배 두드리기 3번: 통통
    const sy = sqY * (1 - bp * 0.04), sx = (1 + (1 - sqY) * 0.9) * (1 + bp * 0.03);
    // 오물거림 0.8초: 볼이 1.15배로 두 번 부풀고, 그 사이 'O' 입으로 씹기
    const mu = munch > 0 ? 1 - munch / 0.8 : 1, hump = munch > 0 ? Math.abs(Math.sin(mu * TAU)) : 0, puff = hump * 1.15, mk = 1 + hump * 0.05;
    const mo = fly ? Math.min(1, Math.max(0, (fly.t - 0.06) / 0.12)) : munch > 0 ? 0.35 + 0.65 * (1 - hump) : 0;
    if (stage() === 0) { // 씨앗: 싹트기까지 진행 고리
      const pr = Math.min(1, SV.xp / need(1)), left = Math.max(1, Math.ceil((need(1) - SV.xp) / 4));
      c.lineCap = 'round'; c.lineWidth = 7; c.strokeStyle = 'rgba(255,255,255,0.7)'; c.beginPath(); c.arc(212, 590, 74, 0, TAU); c.stroke();
      c.strokeStyle = '#7cc37a'; c.beginPath(); c.arc(212, 590, 74, -Math.PI / 2, -Math.PI / 2 + TAU * pr); c.stroke();
      pill(146, 630, 132, 24, 'rgba(255,250,243,0.95)', '#a8d89a'); txt('싹트기까지 ' + left + '번', 212, 642.5, 13, '#3f7d3a', 'center');
    }
    const asleep = sleeping(), joy = joyT > 0 && !fly && munch <= 0 && wakeT <= 0, inTent = play && play.at && play.k === 'tent', onPouf = play && play.at && play.k === 'pouf';
    const mood = petT > 0 || back || munch > 0 || (play && play.at) ? 'happy' : (SV.full < 40 || SV.mood < 40) ? 'sad' : asleep ? 'sleep' : 'idle';
    const jy = stamp >= 0 && stamp < 1.6 ? -Math.abs(Math.sin(stamp * 7.8)) * 34 * (1 - stamp / 1.6) : moving ? -Math.abs(Math.sin(T * 10)) * 10 : 0; // 5/5 도장 콩콩 · 소품으로 깡총깡총
    const zq = zoneT > 0 ? zoneT / 0.5 : 0, wob = zoneK === 'head' ? Math.sin(zoneT * 34) * 0.09 * zq : 0, wig = zoneK === 'belly' ? Math.sin(zoneT * 46) * 5 * zq : 0;
    { const rx = 40 * ps / 1.6 * sx * (1 + jy / 120); c.fillStyle = 'rgba(80,50,30,0.25)'; c.beginPath(); c.ellipse(PX, PY + 2, Math.max(10, rx), Math.max(3, rx * 0.22), 0, 0, TAU); c.fill(); } // 서 있는 곳마다 접지 그림자(뛰면 작아짐)
    if (inTent) { c.save(); c.beginPath(); A.tentDoor(c, play.x, play.y, 1.6); c.clip(); } // 텐트 안: 문 구멍으로만 보임
    const po = pose();
    c.save(); c.translate(PX + wig, PY + jy + po.y); c.rotate(lean + wob + po.r); c.transform(1, 0, -lean * 0.8, 1, 0, 0); c.scale(po.sx, po.sy); c.scale(mk * sx * (onPouf ? 1.06 : 1), mk * sy * (onPouf ? 0.86 + Math.sin(play.t * 3) * 0.02 : 1)); // 발밑 기준점에서 기울기(회전+위쪽 밀림: 둥근 몸도 기운 게 보이게)·눌림·늘어남
    const lk = lookT > 0 ? lookX : play ? Math.max(-1, Math.min(1, (play.x - PX) / 60)) : Math.sin(T * 0.5) * 0.6;
    mg(0, 0, ps, { mood, joy: joy || po.joy, blush: joy ? 0.6 + (cheekT > 0 ? 0.4 : 0) : cheekT > 0 ? 0.6 : 0, puff, mouthO: mo, tummy: bp, bag: back, look: po.look == null ? lk * (1 - po.bow) : po.look, bow: po.bow, nose: po.nose, blink: po.blink || (!joy && !play && (T % 4) < 0.12) ? 1 : 0 });
    c.restore();
    if (inTent) { c.restore(); A.toy(c, 'tent', play.x, play.y, T, play.t, 1.6, 'front'); } // 몸 아래 절반은 텐트 앞 깔개 뒤로
    if (onPouf) A.toy(c, 'pouf', play.x, play.y, T, play.t, 1.35, 'front'); // 구름 쿠션에 폭 파묻혀 앉음(쿠션 앞자락이 몸 아래를 가림)
    if (wakeT > 0) { const k = Math.min(1, (1.1 - wakeT) / 0.15); c.save(); c.translate(PX + 46, PY - ph - 14 - (1 - k) * 10); c.scale(0.6 + 0.4 * k, 0.6 + 0.4 * k); txt('!', 0, 0, 34, '#e0503f', 'center', 'Black Han Sans'); c.restore(); }
    if (fly) { // 밥 주기: 도토리가 단추에서 입으로 0.35초 포물선
      const q = Math.min(1, fly.t / 0.35), fx0 = 126, fy0 = 704, fx1 = PX, fy1 = mouthY();
      A.coinAcorn(c, fx0 + (fx1 - fx0) * q, fy0 + (fy1 - fy0) * q - Math.sin(q * Math.PI) * 110, 1.3 - 0.5 * q);
    }
    if (back) { // 산책 귀환: 머리 위 선물 꾸러미(통통 튐) — 누르면 바로 보상 창
      const gy = PY - ph - 10 - Math.abs(Math.sin(T * 4)) * 10; drawGift(PX + 72, gy); hit(PX + 44, gy - 30, 56, 56, () => claimWalk());
    }
    if (stage() === 0 && !SV.pats && !modal) { // 첫 방문: 씨앗 위 손가락 안내(깜빡임)
      c.save(); c.globalAlpha = 0.55 + 0.45 * Math.sin(T * 6); drawFinger(282, 616 + Math.sin(T * 6) * 5); c.restore();
    }
    const pr = Math.max(80, ph * 0.8), pcy = PY - ph * 0.5;
    hit(PX - pr, pcy - pr, pr * 2, pr * 2, (x, y) => { if (Math.hypot(x - PX, y - pcy) > pr) return; if (back) { claimWalk(); return; } pat(x, y); drag = { x, y, x0: x, vx: 0, acc: 0, m: null }; }); // 터치 범위 = 몸 크기 원 · 누른 채 끌면 쓰다듬기
  } else {
    const C = COURSE[SV.walk.c];
    const wt = '몽글이는 ' + C.n + ' 산책 중', ww = Math.max(200, tw(wt, 14) + 28), wz = Math.max(20, fz(13) * 1.1); card(210 - ww / 2, 548, ww, wz * 2 + 16); txt(wt, 210, 566, 14, '#6a4a40', 'center'); txt('돌아올 때까지 ' + fmt(walkLeft()), 210, 566 + wz, 13, '#a58a7a', 'center');
  }
  if (pk !== 'plant') A.pot(c, pk, 345, 641, 0.84, T, night()); // 계절 소품은 키가 커서 몽글이·구름 쿠션보다 앞에
  // 말풍선
  const s = stamp >= 0 ? '' : bubble.t > 0 ? bubble.s : back ? '다녀왔어요! 선물을 눌러요' : idleLine();
  if (s) { // 말풍선: 보통은 몽글이 왼쪽 위 · 텐트 놀이 땐 오른쪽(텐트 입구를 안 가리게) · PC 넓은 화면은 1.25배
    const rt = !!(play && play.k === 'tent' && !SV.walk), big = wideRoom() ? 1.25 : 1, home = stage() > 0 && !(SV.walk && !back), dr = SV.wearOn.deer && home ? petH() * 0.24 : 0, up = home ? petH() * (SV.wearOn.deer ? 0.28 : stage() === 3 ? 0.25 : 0.16) : 0 /* 새싹·꽃을 가리지 않는 높이 */, px = PX - 38 - dr * 0.5, by = SV.walk && !back ? 466 : Math.min(466, PY - petH() - 66 - up), w = Math.min((W - 32) / big, tw(s, 15) + 30);
    const x = rt ? Math.max(16, Math.min(W - 16 - w * big, PX + 70)) : Math.max(px - (px - 16) / big, Math.min(px + (W - 16 - px) / big - w, PX - 92 - dr * 0.5 - w / 2)), ax = rt ? x : Math.min(x + w - 14, px); // 꼬리(ax)를 두고 키우므로 키운 뒤에도 판 안에 남게
    c.save(); c.globalAlpha = bubble.t > 0 ? Math.min(1, bubble.t * 2) : 1; if (big !== 1) { c.translate(ax, by + 62); c.scale(big, big); c.translate(-ax, -(by + 62)); }
    card(x, by, w, 44); c.beginPath();
    if (rt) { c.moveTo(x + 30, by + 42); c.lineTo(x - 2, by + 60); c.lineTo(x + 14, by + 36); } else { c.moveTo(Math.min(x + w - 20, PX - 52 - dr * 0.5), by + 42); c.lineTo(ax, by + 62); c.lineTo(Math.min(x + w - 4, PX - 30 - dr * 0.5), by + 42); }
    c.fillStyle = '#fffaf3'; c.fill(); txt(s, x + w / 2, by + 23, 15, '#6a4a40', 'center', '', w - 20); c.restore(); bubR = [ax + (x - ax) * big, by + 62 - 62 * big, w * big, 45 * big]; }
  hud();
  // 오늘의 돌보기
  const cr = care(), n = ['pat', 'feed', 'walk', 'cook', 'deco'].filter(k => cr[k]).length;
  const cx0 = Math.max(132, 36 + tw('오늘의 돌보기', 15)), cxw = W - 36 - (cx0 + tw(n + '/5', 12) + 14), cn = cr.done ? ['내일 또 만나요', '내일 또'] : ['다 하면 도토리 +50', '다 하면 +50'];
  card(16, 654, W - 32, 100); txt('오늘의 돌보기', 30, 672, 15, '#6a4a40'); tag(cx0, 662, n + '/5', cr.done ? '#e0a030' : '#7cc3a8'); txt(tw(cn[0], 13) <= cxw ? cn[0] : cn[1], W - 30, 672, 13, cr.done ? '#c7895a' : '#a58a7a', 'right'); // 글씨가 커지는 휴대폰 가로에서도 제목·딱지·오른쪽 글이 안 겹치게
  // 돌보기 단추 5개(바로 하기): 아이콘 + 글씨, 화면 기준 44px 이상. 한 것은 초록 + 오른쪽 위 체크(글씨와 안 겹침)
  const go = { pat: () => { if (SV.walk) { if (!walkLeft()) { claimWalk(); return; } say('산책에서 돌아오면 쓰다듬어 줘요'); return; } pat(PX, PY - petH() * 0.5); }, feed: () => { if (SV.walk) { if (!walkLeft()) { claimWalk(); return; } say('산책 중이에요'); return; } feed(); }, walk: () => { tab = 'walk'; sfx('tap'); }, cook: () => { tab = 'cook'; sfx('tap'); }, deco: () => { if (potNew() && unseen('deco')) decoCat = 'pot'; modal = { k: 'deco', t: 0 }; sfx('tap'); } };
  [['쓰다듬기', 'pat'], ['밥 주기', 'feed'], ['산책', 'walk'], ['요리', 'cook'], ['꾸미기', 'deco']].forEach((p, i) => { const k = p[1], x = 26 + i * 69 + (k === 'feed' ? shk('feed') : 0), y = 686, w = 62, h = 52, on = cr[k], off = k === 'feed' && SV.walk;
    A.rr(c, x, y + 4, w, h, 16); c.fillStyle = on ? '#5fb894' : '#d99a6c'; c.fill(); A.rr(c, x, y, w, h, 16); c.fillStyle = on ? '#d9f5e6' : off ? '#f1e8e0' : '#fff6ec'; c.fill(); c.strokeStyle = on ? '#8fd3b4' : '#f0c9a6'; c.lineWidth = 2; c.stroke();
    const ix = x + w / 2, iy = y + 17, col = on ? '#2f7d68' : '#a0553a';
    if (k === 'pat') { c.save(); c.translate(ix, iy + 1); c.fillStyle = on ? '#6cc59f' : '#ff8fa3'; c.beginPath(); c.moveTo(0, 8); c.bezierCurveTo(-13, -1, -7, -11, 0, -4); c.bezierCurveTo(7, -11, 13, -1, 0, 8); c.fill(); c.restore(); }
    else if (k === 'feed') { A.coinAcorn(c, ix - 8, iy + 1, 0.62); txt(String(FEED_COST), ix + 3, iy, 14, col); }
    else if (k === 'deco') { c.save(); c.translate(ix, iy); c.fillStyle = on ? '#6cc59f' : '#c3a2ee'; c.beginPath(); for (let q = 0; q < 10; q++) { const r = q % 2 ? 4 : 10, an = -Math.PI / 2 + q * Math.PI / 5; c.lineTo(Math.cos(an) * r, Math.sin(an) * r); } c.closePath(); c.fill(); c.restore(); }
    else icon(k, ix, iy, true);
    txt(k === 'pat' && tw(p[0], 13) > w - 2 ? '쓰담' : p[0], ix, y + 39, 13, col, 'center', '', w - 4); // 글씨가 커지는 휴대폰 가로에서 단추 밖으로 안 넘치게
    if (on) { c.beginPath(); c.arc(x + w - 7, y + 7, 8, 0, TAU); c.fillStyle = '#3fae84'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); c.beginPath(); c.moveTo(x + w - 11, y + 7); c.lineTo(x + w - 8, y + 10); c.lineTo(x + w - 3, y + 4); c.stroke(); }
    if (k === 'deco' && !on && unseen('deco')) { c.beginPath(); c.arc(x + w - 7, y + 7, 5.5, 0, TAU); c.fillStyle = '#ff6b6b'; c.fill(); c.strokeStyle = '#fff'; c.lineWidth = 2; c.stroke(); } // 새 소품이 들어옴
    hit(x, y, w, h + 4, go[k]); });
}

let mapCache = { k: '', cv: null };
function sWalk() {
  c.fillStyle = '#fff3e6'; c.fillRect(0, 0, W, H); // 짧은 화면: 지도 윗부분을 HUD 뒤로 밀어 올림(글씨 크기 유지)
  // PC·가로 휴대폰(CUT 219): 지도를 낮게 그려 상태 줄 아래에 세 곳이 다 보이게. 산책 중이 아니면 카드가 없는 만큼(dn) 지도를 키우고 아래를 밂
  const wide = CUT > 200, mh = !wide ? 330 : SV.walk ? 118 : 148, mt = wide ? CUT + 100 : 104, k = mh / 330, dn = wide && !SV.walk ? 30 : 0, two = growTwo(), mk = cv.width + '|' + sc + '|' + mh + SN + (SE && night());
  if (mapCache.k !== mk) { const o = mapCache.cv || document.createElement('canvas'), s = sc * dpr; o.width = Math.ceil((W - 20) * s); o.height = Math.ceil(mh * s); const g = o.getContext('2d'), keep = c; c = g; c.setTransform(s, 0, 0, s, 0, 0); if (SE) SE.map(c, mh, night()); else A.walkMap(c, W - 20, mh, 0); c = keep; mapCache = { k: mk, cv: o }; }
  c.save(); A.rr(c, 10, mt, W - 20, mh, 24); c.clip(); c.drawImage(mapCache.cv, 10, mt, W - 20, mh); c.translate(10, mt); if (SE) { c.save(); SE.walk(c, mh, T, night()); c.restore(); }
  COURSE.forEach((C, i) => { const lk = SV.lv < C.lv; c.globalAlpha = lk ? 0.55 : 1; A.pin(c, C.pin[0], C.pin[1] * k + (SV.walk && SV.walk.c === i ? Math.sin(T * 4) * (wide ? 2 : 3) : 0), wide ? 0.8 : 1, C.col, two ? C.n.split(' ').pop() : C.n, two || (wide && SV.walk) ? '' : minT(C.min / TRIAL_DIV), two ? fz(12.5) : 0); c.globalAlpha = 1; }); // 가로 휴대폰은 글씨가 커지므로 '호수'처럼 짧게. 걸리는 시간은 아래 목록에도 있어 낮은 지도에선 뺌
  // 길 위의 몽글이
  const hx = wide ? 118 : 150, hy = wide ? mh - 7 : 312; let mx = hx, my = hy, wk = SV.walk, lookv = -1;
  if (wk) { const C = COURSE[wk.c], p = Math.min(1, (Date.now() - wk.s) / (wk.e - wk.s)), q = p < 0.5 ? p * 2 : (1 - p) * 2; mx = hx + (C.pin[0] - hx) * q; my = hy + (C.pin[1] * k + 6 - hy) * q - Math.abs(Math.sin(T * 6)) * 4; lookv = p < 0.5 ? Math.sign(C.pin[0] - hx) : -Math.sign(C.pin[0] - hx); if (walkLeft() === 0) { mx = hx; my = hy; } }
  if (stage() > 0) mg(mx, my, wide ? 0.42 : 0.5, { bag: true, ...workHat(), look: lookv, mood: wk ? 'happy' : 'idle' });
  c.restore(); A.rr(c, 10, mt, W - 20, mh, 24); c.strokeStyle = '#efd3ba'; c.lineWidth = 3; c.stroke();
  hud();
  if (SV.wd.d !== KDAY()) SV.wd = { d: KDAY(), n: 0 };
  const left = WALK_MAX - SV.wd.n;
  if (wk) {
    const C = COURSE[wk.c], done = walkLeft() === 0, p = Math.min(1, (Date.now() - wk.s) / (wk.e - wk.s));
    card(16, 446, W - 32, 92); txt(done ? '몽글이가 돌아왔어요!' : C.n + ' 산책 중', 32, 470, 18, '#4a3530');
    if (done) btn(W - 140, 456, 110, 36, '맞이하기', '#7cc3a8', claimWalk);
    else { const lt = fmt(walkLeft()), ll = '남은 시간 ' + lt; txt(tw(C.n + ' 산책 중', 18) + tw(ll, 14) + 12 > W - 64 ? lt : ll, W - 32, 470, 14, '#a58a7a', 'right'); }
    bar(32, 494, W - 64, p, C.col); txt(wk.bonus ? '요리 효과: 보상 +' + Math.round(wk.bonus * 100) + '%' + (wk.card ? ' · 엽서 꼭 받기' : '') : (wk.low ? '배고프거나 심심해서 보상이 조금 줄어요' : '화면을 꺼도 몽글이는 산책을 계속해요'), 32, 522, 12.5, '#9a7a6a', 'left', '', W - 64);
  } else {
    txt(stage() === 0 ? '싹이 나면 산책을 갈 수 있어요' : '어디로 산책 보낼까요?', 20, 458 + dn, 20, '#4a3530');
    txt('오늘 ' + left + '번 남음' + (SV.buff ? ' · ' + SV.buff.n + ' 효과 대기' : ''), 20, 482 + dn, 12.5, '#a58a7a');
  }
  const y0 = wk ? 550 : 500 + dn, gap = wk ? 70 : 76;
  COURSE.forEach((C, i) => {
    const y = y0 + i * gap, ch = gap - 10; card(16, y, W - 32, ch);
    c.save(); A.rr(c, 26, y + 8, ch - 16, ch - 16, 14); c.fillStyle = A.mix(C.col, '#ffffff', 0.75); c.fill(); c.restore(); C.ic(c, 26 + (ch - 16) / 2, y + ch / 2);
    txt(C.n, 88, y + 21, 17, '#4a3530'); tag(88 + tw(C.n, 17) + 8, y + 11, minT(C.min / TRIAL_DIV), C.col);
    const gt = C.get.map(g => ING[g[0]][0]).join(' · ') + ' · 도토리'; // 얻는 것: 가로로 눕힌 휴대폰처럼 글자가 커져 단추 밑으로 들어가면 그림으로
    if (!two && 88 + tw(gt, 13) <= W - (SV.lv < C.lv ? 124 : 114)) txt(gt, 88, y + ch - 18, 13, '#9a7a6a');
    else { C.get.forEach((g, j) => ING[g[0]][1](c, 101 + j * 33, y + ch - 15, 0.56)); A.coinAcorn(c, 101 + C.get.length * 33, y + ch - 15, 0.78); }
    if (SV.lv < C.lv) { pill(W - 118, y + ch / 2 - 16, 96, 32, '#efe4da'); txt('Lv.' + C.lv + ' 열림', W - 70, y + ch / 2, 13, '#a58a7a', 'center'); }
    else btn(W - 108, y + ch / 2 - 18, 82, 36, '보내기', ['#7cc3a8', '#f29a6b', '#6aa8e8'][i], !wk && left > 0 && stage() > 0 ? () => sendWalk(i) : null);
  });
}

function sCook() {
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#ffe9d2'); bg.addColorStop(1, '#f6c9a3'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  c.globalAlpha = 0.25; for (let y = 100; y < 430; y += 26) for (let x = (y / 26 % 2) * 13; x < W; x += 26) { A.rr(c, x + 1, y + 1, 24, 24, 4); c.fillStyle = '#fff'; c.fill(); } c.globalAlpha = 1;
  const ck = cookT >= 0, heat = ck ? 1 + Math.sin(T * 20) * 0.15 : 0.8;
  A.glow(c, 195, 330, 140 * heat, '#ff9a3c', ck ? 0.7 : 0.45);
  A.rr(c, 80, 330, 230, 90, 16); const sg = c.createLinearGradient(0, 330, 0, 420); sg.addColorStop(0, '#c9a58a'); sg.addColorStop(1, '#8a6650'); c.fillStyle = sg; c.fill(); c.strokeStyle = '#5a3e30'; c.lineWidth = 2; c.stroke();
  A.rr(c, 150, 372, 90, 36, 12); c.fillStyle = '#3a2420'; c.fill(); A.glow(c, 195, 392, 50, '#ffb04a', 0.8);
  for (let i = 0; i < 5; i++) { c.fillStyle = ['#ffd36b', '#ff8a3c', '#ffb04a'][i % 3]; c.beginPath(); const fx = 165 + i * 15, fh = 18 + Math.sin(T * 9 + i * 2) * 5 * heat; c.moveTo(fx - 6, 404); c.quadraticCurveTo(fx, 404 - fh * 1.3, fx + 6, 404); c.fill(); }
  const shake = ck ? Math.sin(T * 30) * 2 : 0;
  c.save(); c.translate(195 + shake, 300);
  c.beginPath(); c.moveTo(-70, 0); c.lineTo(-62, 52); c.quadraticCurveTo(0, 66, 62, 52); c.lineTo(70, 0); c.closePath();
  const pg = c.createLinearGradient(-70, 0, 70, 0); pg.addColorStop(0, '#f6a07a'); pg.addColorStop(0.45, '#e2603f'); pg.addColorStop(1, '#9c3424'); c.fillStyle = pg; c.fill(); c.strokeStyle = '#5e1e14'; c.lineWidth = 2.4; c.stroke();
  c.fillStyle = 'rgba(255,255,255,0.35)'; A.rr(c, -58, 10, 10, 34, 5); c.fill();
  c.beginPath(); c.ellipse(0, 0, 72, 16, 0, 0, TAU); c.fillStyle = ck ? A.mix('#f2c47a', cookRes.id === 'x' ? '#8a8a6a' : '#ff9a7a', Math.min(1, cookT)) : '#f2c47a'; c.fill(); c.strokeStyle = '#5e1e14'; c.stroke();
  const sp = c.createRadialGradient(-20, -4, 2, 0, 0, 70); sp.addColorStop(0, 'rgba(255,255,255,0.55)'); sp.addColorStop(1, 'rgba(255,255,255,0)'); c.fillStyle = sp; c.fill();
  [-78, 78].forEach(x => { A.rr(c, x - 10, 4, 20, 10, 5); c.fillStyle = '#5e1e14'; c.fill(); });
  cookSel.forEach((k, i) => { const a = T * (ck ? 6 : 1) + i * 2.1, r = ck ? 30 * (1 - Math.min(1, cookT)) : 30; ING[k][1](c, Math.cos(a) * r, -2 + Math.sin(a) * 5, 0.55); });
  if (ck) { c.strokeStyle = '#a5735a'; c.lineWidth = 5; c.lineCap = 'round'; const a = T * 6; c.beginPath(); c.moveTo(Math.cos(a) * 26, Math.sin(a) * 6); c.lineTo(Math.cos(a) * 26 + 34, -60); c.stroke(); }
  c.restore(); A.steam(c, 195, 278, ck ? 2 : 1.4, T);
  if (ck && Math.random() < 0.3) parts.push({ k: 'bub', x: 150 + Math.random() * 90, y: 300, vx: 0, vy: -50, life: 0.6, max: 0.6, r: 3 + Math.random() * 4, col: '#fff' });
  if (stage() > 0 && !SV.walk) mg(330, 430, 0.8, { mood: ck ? 'happy' : 'idle', ...workHat(), look: -1 });
  hud();
  card(16, 446, W - 32, 152); { const a = '재료 넣기 (최대 3개)', b = '냄비 속 재료를 누르면 빼요', two = tw(a, 15) + tw(b, 11.5) + 12 <= W - 64; // 둘이 한 줄에 안 들어가면 재료를 넣기 전에는 앞엣것, 넣은 뒤에는 뒤엣것
    if (two || !cookSel.length) txt(a, 32, 468, 15, '#6a4a40'); if (two || cookSel.length) txt(b, two ? W - 32 : 32, 468, 11.5, '#a58a7a', two ? 'right' : 'left'); }
  INGK.forEach((k, i) => {
    const x = 26 + i * 68, left = () => (SV.inv[k] || 0) - cookSel.filter(q => q === k).length, n = left(), sel = cookSel.includes(k);
    A.rr(c, x, 484, 62, 102, 16); c.fillStyle = sel ? '#ffe9d6' : '#fff'; c.fill(); c.strokeStyle = sel ? '#f29a6b' : '#efd3ba'; c.lineWidth = sel ? 3 : 2; c.stroke();
    c.globalAlpha = n > 0 ? 1 : 0.35; ING[k][1](c, x + 31, 528, 1); c.globalAlpha = 1;
    txt(ING[k][0], x + 31, 566, 13, '#6a4a40', 'center'); txt('x' + Math.max(0, n), x + 55, 496, 11, '#a58a7a', 'right');
    hit(x, 484, 62, 102, () => { if (ck) return; if (left() > 0 && cookSel.length < 3) { cookSel.push(k); sfx('pop'); ring(195, 300, '#ffd36b'); } else sfx('no'); });
  });
  hit(125, 270, 140, 96, () => { if (!ck && cookSel.length) { cookSel.pop(); sfx('tap'); } });
  card(16, 610, W - 32, 100);
  const r = cookSel.length ? matchRecipe(cookSel) : null, known = r && SV.dex.r[r.id];
  if (!cookSel.length) { txt('재료를 골라 냄비에 넣어 보세요', 32, 634, 16, '#4a3530'); txt('찾은 요리 ' + Object.keys(SV.dex.r).length + '/' + RECIPE.length + ' · 힌트는 도감에서', 32, 658, 12.5, '#9a7a6a'); }
  else if (known) { A.dish(c, 58, 650, 0.9, r.d, T); txt(r.n, 100, 634, 17, '#4a3530', 'left', '', 260); txt(r.desc, 100, 658, 12, '#9a7a6a', 'left', '', 260); }
  else { c.beginPath(); c.arc(58, 646, 22, 0, TAU); c.fillStyle = '#f3e3d3'; c.fill(); txt('?', 58, 647, 24, '#c7a58a', 'center'); txt('어떤 요리가 될까요?', 100, 634, 17, '#4a3530'); txt('처음 보는 조합이면 새 요리를 찾을지도!', 100, 658, 12, '#9a7a6a', 'left', '', 260); }
  btn(32, 672, 80, 30, '비우기', '#c9b3a2', cookSel.length && !ck ? () => { cookSel = []; sfx('tap'); } : null, 14);
  btn(122, 672, 236, 30, ck ? '보글보글…' : '요리하기 (도토리 ' + COOK_COST + ')', '#f29a6b', cookSel.length && !ck ? cook : null, 15);
}

function cardThumb(a, b, w, h) {
  const k = a + '-' + b + '-' + w + '-' + h + '-' + sc + '-' + SV.pal; if (cardCache[k]) return cardCache[k];
  const o = document.createElement('canvas'), s = sc * dpr; o.width = Math.ceil(w * s); o.height = Math.ceil(h * s); const g = o.getContext('2d'), keep = c; c = g; c.setTransform(s, 0, 0, s, 0, 0); A.scene(c, w, h, a, b, 1, SV.pal); c = keep; cardCache[k] = o; return o;
}
// 휴대폰 가로의 도감: 줄이면 글씨(최소 13px)만 커져 서로 겹치므로, 줄이지 않고 한 줄에 하나씩(재료 5줄 · 요리 6줄 · 엽서 3칸씩 3줄)
function sDexWide() {
  hud();
  const z = fz(13), dy = z * 0.58, y0 = 172, rest = 94 + 666 - CUT - 6 - y0, name = '#4a3530', sub = '#9a7a6a';
  [['i', '재료'], ['r', '요리'], ['c', '엽서']].forEach((t, i) => { const x = 20 + i * 119, on = dexTab === t[0]; pill(x, 102, 112, 34, on ? '#f29a6b' : '#fff', on ? null : '#efd3ba'); txt(t[1], x + 56, 119.5, 15, on ? '#fff' : '#a5735a', 'center'); hit(x, 102, 112, 34, () => { dexTab = t[0]; sfx('tap'); }); });
  const n = dexN() + ' / ' + dexMax, tl = 20 + tw('몽글 도감', 15) + 12, tr = W - 20 - tw(n, 15) - 12;
  txt('몽글 도감', 20, 153, 15, name); bar(tl, 147, tr - tl, dexN() / dexMax, '#9b8ae0'); txt(n, W - 20, 153, 15, '#c75b3f', 'right');
  if (dexTab === 'i') {
    const p = rest / 5, h = p - 6;
    INGK.forEach((k, i) => { const y = y0 + i * p, m = y + h / 2, ok = SV.dex['i' + k] || SV.inv[k] > 0; card(16, y, W - 32, h);
      A.rr(c, 26, m - 25, 50, 50, 14); c.fillStyle = '#fff1e4'; c.fill(); if (!ok) c.globalAlpha = 0.25; ING[k][1](c, 51, m, 0.95); c.globalAlpha = 1;
      txt(ok ? ING[k][0] : '???', 88, m - dy, 15, name); txt('갖고 있는 수 ' + (SV.inv[k] || 0), W - 30, m - dy, 13, '#a58a7a', 'right', '', 190); txt('나는 곳: ' + ING[k][2], 88, m + dy, 13, sub, 'left', '', W - 118); });
  } else if (dexTab === 'r') {
    const p = rest / 6, h = p - 5, w = W - 114, fit = s => [s, s.replace('다음 산책 ', '산책 '), s.replace('다음 산책 ', '')].find(q => tw(q, 13) <= w) || s.replace('다음 산책 ', '');
    RECIPE.forEach((r, i) => { const y = y0 + i * p, m = y + h / 2, ok = SV.dex.r[r.id]; card(16, y, W - 32, h);
      if (ok) { const tall = r.d.k === 'parfait'; A.dish(c, 50, m + (tall ? 9 : 2), tall ? 0.6 : 0.76, r.d, T); } else { c.beginPath(); c.arc(50, m, 19, 0, TAU); c.fillStyle = '#f3e3d3'; c.fill(); txt('?', 50, m + 1, 22, '#c7a58a', 'center'); }
      txt(ok ? r.n : '아직 몰라요', 84, m - dy, 15, ok ? name : '#a58a7a'); txt(ok ? fit(r.desc) : '힌트: ' + r.hint, 84, m + dy, 13, ok ? sub : '#c7895a', 'left', '', w); });
  } else {
    const p = rest / 3, h = p - 6, ph = Math.floor(h - z - 12);
    for (let a = 0; a < 3; a++) for (let b = 0; b < 3; b++) { const x = 16 + b * 122, y = y0 + a * p, ok = SV.dex.c[a + '-' + b];
      A.rr(c, x, y + 3, 114, h, 12); c.fillStyle = 'rgba(150,100,70,0.18)'; c.fill(); A.rr(c, x, y, 114, h, 12); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#efd3ba'; c.lineWidth = 2; c.stroke();
      if (ok) { c.drawImage(cardThumb(a, b, 102, ph), x + 6, y + 6, 102, ph); hit(x, y, 114, h, () => { modal = { k: 'card', a, b, t: 0 }; sfx('tap'); }); }
      else { A.rr(c, x + 6, y + 6, 102, ph, 8); c.fillStyle = A.mix(COURSE[a].col, '#ffffff', 0.8); c.fill(); txt('?', x + 57, y + 7 + ph / 2, 34, A.mix(COURSE[a].col, '#ffffff', 0.4), 'center'); }
      txt(ok ? CARDS[a][b][0] : COURSE[a].n, x + 57, y + h - 4 - z / 2, 13, ok ? name : '#a58a7a', 'center', '', 106); } // 아직 없는 엽서는 어디 산책에서 받는지
  }
}
function sDex() {
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#fff6ec'); bg.addColorStop(1, '#ffe6d2'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  if (growTwo()) { sDexWide(); return; }
  squeeze(); hud();
  txt('몽글 도감', 20, 122, 22, '#4a3530'); txt(dexN() + ' / ' + dexMax, W - 20, 122, 15, '#c75b3f', 'right');
  bar(20, 138, W - 40, dexN() / dexMax, '#9b8ae0');
  [['i', '재료'], ['r', '요리'], ['c', '엽서']].forEach((t, i) => { const x = 20 + i * 118, on = dexTab === t[0]; pill(x, 160, 110, 32, on ? '#f29a6b' : '#fff', on ? null : '#efd3ba'); txt(t[1], x + 55, 176.5, 15, on ? '#fff' : '#a5735a', 'center'); hit(x, 160, 110, 32, () => { dexTab = t[0]; sfx('tap'); }); });
  if (dexTab === 'i') {
    INGK.forEach((k, i) => { const y = 206 + i * 104; card(16, y, W - 32, 94); const ok = SV.dex['i' + k] || SV.inv[k] > 0;
      c.save(); A.rr(c, 28, y + 12, 70, 70, 16); c.fillStyle = '#fff1e4'; c.fill(); c.restore(); if (!ok) c.globalAlpha = 0.25; ING[k][1](c, 63, y + 47, 1.3); c.globalAlpha = 1;
      txt(ok ? ING[k][0] : '???', 112, y + 30, 18, '#4a3530'); txt('갖고 있는 수 ' + (SV.inv[k] || 0), W - 32, y + 30, 13, '#a58a7a', 'right'); txt('나는 곳: ' + ING[k][2], 112, y + 60, 13, '#9a7a6a'); });
  } else if (dexTab === 'r') {
    RECIPE.forEach((r, i) => { const col = i % 2, row = (i / 2) | 0, x = 16 + col * 182, y = 206 + row * 172, ok = SV.dex.r[r.id]; card(x, y, 176, 162);
      if (ok) { A.dish(c, x + 88, y + 56, 1.1, r.d, T); txt(r.n, x + 88, y + 104, 15, '#4a3530', 'center'); wrap(r.desc, x + 88, y + 126, 150, 11, '#9a7a6a', 15, 'center'); }
      else { c.beginPath(); c.arc(x + 88, y + 54, 30, 0, TAU); c.fillStyle = '#f3e3d3'; c.fill(); txt('?', x + 88, y + 56, 30, '#c7a58a', 'center'); txt('아직 몰라요', x + 88, y + 104, 15, '#a58a7a', 'center'); wrap('힌트: ' + r.hint, x + 88, y + 126, 150, 11, '#c7895a', 15, 'center'); } });
  } else {
    for (let a = 0; a < 3; a++) { txt(COURSE[a].n, 24, 216 + a * 174, 15, '#6a4a40'); for (let b = 0; b < 3; b++) { const x = 16 + b * 122, y = 230 + a * 174, ok = SV.dex.c[a + '-' + b];
      A.rr(c, x, y + 3, 114, 142, 12); c.fillStyle = 'rgba(150,100,70,0.18)'; c.fill(); A.rr(c, x, y, 114, 142, 12); c.fillStyle = '#fff'; c.fill(); c.strokeStyle = '#efd3ba'; c.lineWidth = 2; c.stroke();
      if (ok) { c.drawImage(cardThumb(a, b, 102, 100), x + 6, y + 6, 102, 100); txt(CARDS[a][b][0], x + 57, y + 124, 13, '#4a3530', 'center'); hit(x, y, 114, 142, () => { modal = { k: 'card', a, b, t: 0 }; sfx('tap'); }); }
      else { A.rr(c, x + 6, y + 6, 102, 100, 8); c.fillStyle = A.mix(COURSE[a].col, '#ffffff', 0.8); c.fill(); txt('?', x + 57, y + 58, 34, A.mix(COURSE[a].col, '#ffffff', 0.4), 'center'); txt('산책에서 받아요', x + 57, y + 124, 12, '#a58a7a', 'center', '', 106); } } }
  }
}

function wearSet(k, on, quiet) { // 입기/벗기: 같은 자리(머리·몸)는 하나만
  if (on) for (const q in SLOT) if (q !== k && SLOT[q] === SLOT[k] && SV.wearOn[q]) SV.wearOn[q] = false;
  SV.wearOn[k] = on; if (!quiet) sfx('tap'); if (on) { sayFont(k); act(k); } else if (actK === k) bowT = -1; save();
}
// 사기·고르기: 이미 가졌는지와 값은 화면을 그릴 때가 아니라 누른 순간에 다시 본다(두 손가락으로 같이 누르거나 느린 기기에서 빨리 두 번 눌러도 값이 한 번만 빠지게)
let boughtK = '', boughtT = 0;
const bought = k => { boughtK = k; boughtT = performance.now(); };
const justBought = k => boughtK === k && performance.now() - boughtT < 500; // 산 순간의 둘째 누르기가 방금 산 옷을 벗기거나 소품을 끄지 않게
function tapPal(p, x) { // 몽글이 색(5락실 코인)
  const k = p[0]; if (SV.palOwn[k] || gOwn('p', k)) { SV.pal = k; sfx('tap'); save(); bgCache.k = ''; return; }
  const B = opts.bonus; if (B && B.coins() >= p[2] && B.spend(p[2])) { SV.palOwn[k] = 1; SV.pal = k; sfx('ok'); burst(x, 500, 'spark', 14); save(); }
  else { sfx('no'); say('5락실 코인이 ' + p[2] + '개 필요해요'); tab = 'home'; }
}
function tapWear(w, x) { // 옷(도토리)
  const k = w[0]; if (SV.wear[k] || gOwn('w', k)) { if (!justBought('w:' + k)) wearSet(k, !SV.wearOn[k]); return; }
  if (SV.acorn < w[2]) { short(w[2], 'w:' + k, x, 600); return; }
  SV.acorn -= w[2]; SV.wear[k] = 1; bought('w:' + k); wearSet(k, true, 1); careMark('deco'); sfx('ok'); burst(x, 640, 'spark', 12); save();
}
function tapExtra(e, x, yy) { // 소품(도토리, 첫 꾸미기 1개는 무료)
  const k = e[0], pr = SV.free1 ? e[2] : 0;
  if (SV.decoOwn['x:' + k] || gOwn('x', k)) { if (justBought('x:' + k)) return; SV.extra[k] = !SV.extra[k]; sfx('tap'); careMark('deco'); }
  else if (SV.acorn >= pr) { SV.acorn -= pr; SV.free1 = 1; SV.decoOwn['x:' + k] = 1; SV.extra[k] = true; bought('x:' + k); sfx('ok'); burst(x, yy + 30, 'spark', 10); careMark('deco'); }
  else { short(pr, 'x:' + k, x, yy - 6); return; }
  bgCache.k = ''; save(); if (SV.extra[k]) { startPeek(k); if (TOYS.some(t => t[0] === k)) playCd = 2.2; }
}
let growPg = 0;
// 휴대폰 가로(글씨 최소 크기 때문에 한 화면에 다 안 들어감): '성장'과 '색·옷' 두 쪽으로 나누고 줄이지 않음
const growTwo = () => CUT > 0 && sc * (666 - CUT) / 666 < 0.6;
function sGrow() {
  const two = growTwo();
  const bg = c.createLinearGradient(0, 0, 0, H); bg.addColorStop(0, '#eaf7ff'); bg.addColorStop(1, '#fff1e4'); c.fillStyle = bg; c.fillRect(0, 0, W, H);
  for (let i = 0; i < 16; i++) A.glow(c, (i * 83 + T * 5) % W, 110 + (i * 131) % 300, 8, '#ffffff', 0.4);
  if (!two) squeeze();
  hud();
  if (two) {
    ['성장', '색·옷'].forEach((n, i) => { const x = 20 + i * 178, on = growPg === i; pill(x, 102, 172, 34, on ? '#f29a6b' : '#fff', on ? null : '#efd3ba'); txt(n, x + 86, 119.5, 15, on ? '#fff' : '#a5735a', 'center'); if (i && !on && unseen('grow')) { c.beginPath(); c.arc(x + 158, 108, 6, 0, TAU); c.fillStyle = '#ff6b6b'; c.fill(); } hit(x, 102, 172, 34, () => { growPg = i; sfx('tap'); }); });
    c.translate(0, growPg ? -264 : 26); if (growPg) { growWear(true); return; }
  }
  // 몽글이 + 단의 빛
  A.glow(c, 110, 260, 90, '#fff4c8', 0.6);
  c.beginPath(); c.ellipse(110, 286, 70, 16, 0, 0, TAU); const pg = c.createLinearGradient(0, 270, 0, 300); pg.addColorStop(0, '#d9f0c8'); pg.addColorStop(1, '#9fcf8a'); c.fillStyle = pg; c.fill(); c.strokeStyle = '#6fa860'; c.lineWidth = 2; c.stroke();
  if (!SV.walk) { const po = pose(); c.save(); c.translate(110, 284 + po.y); c.rotate(po.r); c.scale(po.sx, po.sy); mg(0, 0, stage() === 0 ? 1.3 : 1.05, { mood: 'happy', look: po.look == null ? 0.4 * (1 - po.bow) : po.look, bow: po.bow, nose: po.nose, joy: po.joy, blink: po.blink ? 1 : 0 }); c.restore(); } else { txt('산책 중…', 110, 250, 16, '#a58a7a', 'center'); }
  const st = stage();
  txt('Lv.' + SV.lv, 200, 140, 26, '#4a3530', 'left', 'Black Han Sans'); const lx = Math.max(270, 208 + c.measureText('Lv.' + SV.lv).width), ln = st === 3 ? BRANCH[SV.branch][0] : STAGE_N[st]; txt(lx + tw(ln, 16) <= W - 14 ? ln : ln.split(' ')[0], lx, 141, 16, '#e07a5f');
  bar(206, 166, 160, SV.xp / need(SV.lv), '#9b8ae0'); txt(SV.xp + ' / ' + need(SV.lv) + ' 경험치', 366, two ? 192 : 188, 11.5, '#9a7a6a', 'right');
  const ny = wrap(st < 3 ? '다음 모습: ' + STAGE_N[st + 1] + ' (Lv.' + STAGE_LV[st + 1] + ')' : BRANCH[SV.branch][1], 200, two ? 218 : 212, W - 220, 13, '#6a4a40', 17);
  const rh = two ? 26 : 20, by = Math.max(240, ny + (two ? 32 : 28)), ex = two ? by + rh * 2 + 20 - 324 : 0;
  if (st === 2 && !two && by + rh * 2 < 290) txt('가장 많이 한 일로 어른 모습이 정해져요', W / 2, 311, 13, '#a58a7a', 'center'); // 단 아래 한 줄(전체 폭) — 글씨가 커지는 작은 휴대폰은 '돌보기' 줄이 여기까지 내려와서 뺌
  const P = SV.walks * 3, Wi = dexN() * 4, He = SV.pats / 2, mx = Math.max(10, P, Wi, He);
  [['산책', P, '#f2a96b'], ['도감', Wi, '#6aa8e8'], ['돌보기', He, '#ff8fa3']].forEach((q, i) => { txt(q[0], 200, by + i * rh, 13, '#6a4a40'); bar(276, by - 6 + i * rh, 90, q[1] / mx, q[2]); });
  c.translate(0, ex);
  // 코인 → 도토리
  if (SV.ex.d !== KDAY()) SV.ex = { d: KDAY(), n: 0 };
  const coins = opts.bonus ? opts.bonus.coins() : 0, exl = EX_MAX - SV.ex.n;
  card(16, 324, W - 32, two ? 90 : 76); A.coin5(c, 40, 352, 1.1); txt('→', 63, 352, 14, '#a58a7a', 'center'); A.coinAcorn(c, 87, 354, 1.1);
  { const q = '코인 1개 → 도토리 ' + EX_ACORN; txt(104 + tw(q, 15) < W - 118 ? q : '1개 → ' + EX_ACORN + '개', 104, 348, 15, '#4a3530'); } txt('오늘 ' + exl + '번 남음' + (two ? '' : ' · 코인은 출석·미션으로 무료'), 32, two ? 389 : 382, 11.5, '#9a7a6a');
  if (two) txt('코인은 출석·미션으로 무료', W / 2, 432, 11.5, '#a58a7a', 'center');
  btn(W - 112, two ? 372 : 336, 84, 32, '바꾸기', '#e0a030', exl > 0 && coins > 0 ? exchange : null, 15);
  if (!two) growWear(false);
}
// 몽글이 색과 옷(성장 탭 아래쪽, 휴대폰 가로에서는 둘째 쪽)
function growWear(two) {
  const st = stage(), up = two ? 8 : 0, fit = (l, a, b) => tw(l, 15) + tw(a, 11.5) + 76 < W ? a : b; // 오른쪽 설명이 왼쪽 제목에 닿으면 짧은 글로
  // 몽글이 색 (5락실 코인)
  card(16, 412, W - 32, 150); txt('몽글이 색', 32, 434, 15, '#6a4a40'); txt(fit('몽글이 색', '5락실 코인 · 겉모습만 바뀌어요', '5락실 코인으로 사요'), W - 32, 434, 11.5, '#a58a7a', 'right');
  PALS.forEach((p, i) => { const x = 28 + i * 86, own = SV.palOwn[p[0]] || gOwn('p', p[0]), on = SV.pal === p[0];
    A.rr(c, x, 448, 78, 104, 16); c.fillStyle = on ? '#ffe9d6' : '#fff'; c.fill(); c.strokeStyle = on ? '#f29a6b' : '#efd3ba'; c.lineWidth = on ? 3 : 2; c.stroke();
    A.mongle(c, x + 39, 508, 0.5, { stage: Math.max(1, Math.min(2, st)), pal: p[0], t: T + i, mood: on ? 'happy' : 'idle' });
    txt(on ? '사용 중' : own ? p[1] : '', x + 39, 530, 12, on ? '#c75b3f' : '#6a4a40', 'center');
    if (!own) { A.coin5(c, x + 26, 532, 0.7); txt(String(p[2]), x + 38, 532.5, 13, '#7a5a00'); }
    hit(x, 448, 78, 104, () => tapPal(p, x + 39)); });
  // 옷 (도토리) — 머리 하나와 몸 하나까지 같이 입음. 네 벌이 넘으면 ◀ ▶ 로 넘김(새 옷이 첫 쪽 맨 앞)
  const all = wears(), np = Math.ceil(all.length / 4); wearPg = Math.max(0, Math.min(wearPg, np - 1)); const WS = np > 1 ? all.slice(wearPg * 4, wearPg * 4 + 4) : all, wn = np > 1 ? 4 : Math.max(2, WS.length), ww = (W - 56 - (wn - 1) * 8) / wn; seen('grow');
  card(16, 574, W - 32, 136 + up * 2); txt('몽글이 옷', 32, 594 + up / 4, 15, '#6a4a40');
  if (np < 2) txt(fit('몽글이 옷', '도토리로 사요 · 눌러서 입기/벗기', '눌러서 입기/벗기'), W - 32, 594 + up / 4, 11.5, '#a58a7a', 'right');
  else {
    const y = 593 + up / 4, x1 = W - 42, x0 = x1 - (two ? 92 : 62), s = '눌러서 입기/벗기'; if (tw('몽글이 옷', 15) + tw(s, 11.5) + 60 < x0) txt(s, x0 - 20, 594 + up / 4, 11.5, '#a58a7a', 'right');
    txt((wearPg + 1) + ' / ' + np, (x0 + x1) / 2, y + 1, 12.5, '#8a6e5e', 'center');
    for (const [x, d] of [[x0, -1], [x1, 1]]) { const ok = wearPg + d >= 0 && wearPg + d < np; c.globalAlpha = ok ? 1 : 0.35; c.beginPath(); c.arc(x, y, 11, 0, TAU); c.fillStyle = '#f29a6b'; c.fill(); c.fillStyle = '#fff'; c.beginPath(); c.moveTo(x + d * 5, y); c.lineTo(x - d * 3, y - 5.5); c.lineTo(x - d * 3, y + 5.5); c.closePath(); c.fill(); c.globalAlpha = 1; hit(x - 12, y - 12, 24, 24, () => { if (!ok) return; wearPg += d; sfx('tap'); }); }
  }
  WS.forEach((w, i) => { const x = 28 + i * (ww + 8) + shk('w:' + w[0]), own = SV.wear[w[0]] || gOwn('w', w[0]), on = SV.wearOn[w[0]], mx = x + ww / 2;
    A.rr(c, x, 606 + up / 2, ww, 98 + up, 14); c.fillStyle = on ? '#ffe9d6' : '#fff'; c.fill(); c.strokeStyle = on ? '#f29a6b' : '#efd3ba'; c.lineWidth = on ? 3 : 2; c.stroke();
    A.mongle(c, mx, 661 - up / 4, 0.52, { stage: 2, pal: SV.pal, t: 0, ...worn(k => k === w[0]) });
    if (isNew('w:' + w[0]) && !own) newTag(x + ww - 7, 612 + up / 2, 1); // 뿔·잎 같은 옷 그림을 덮지 않게 점만
    txt(w[1], mx, 675.5, 13.5, '#4a3530', 'center', '', ww - 6); if (own) txt(on ? '입는 중' : '벗음', mx, 693.5 + up / 2, 12, on ? '#c75b3f' : '#a58a7a', 'center'); else { A.coinAcorn(c, mx - 12 - up / 2, 695.5 + up / 2, 0.55 + up / 30); txt(String(w[2]), mx - 2 - up / 4, 693.5 + up / 2, 12.5, '#6b4423'); }
    hit(x, 606, ww, 98 + up, () => tapWear(w, mx)); });
  txt('기록은 이 기기에만 저장돼요', W / 2, 726 + up * 2, 12, '#b49a8a', 'center');
  txt('현금 결제·뽑기·거래는 없어요', W / 2, 726 + up * 2 + Math.max(17, fz(12) + 2), 12, '#b49a8a', 'center');
}

// ── 창(모달)
function mBox(h, title, cl) { // 창 틀: 바깥 탭·X·Esc·단추 모두 같은 닫기(cl)로. 잠금은 바깥 탭에만 LOCK 초
  const m0 = modal; m0.cl = () => { if (modal !== m0) return; if (cl) cl(); else modal = null; };
  c.fillStyle = 'rgba(60,35,30,' + (0.45 * (1 - peekK)).toFixed(3) + ')'; c.fillRect(0, -CUT, W, H + CUT); hitL++; const y = (H - h) / 2;
  hit(0, -CUT, W, H + CUT, (px, py) => { if (m0.t > LOCK && (px < 20 || px > W - 20 || py < y || py > y + h)) m0.cl(); }, true);
  const a = Math.min(1, modal.t * 5), q = modal.t, s = modal.k === 'evolve' ? (q < 0.3 ? 0.6 + 0.5 * q / 0.3 : q < 0.6 ? 1.1 - 0.1 * (q - 0.3) / 0.3 : 1) : 0.9 + 0.1 * a; /* 진화 창: 0.6→1.1→1.0 튀어나옴 */ c.save(); c.translate(W / 2, H / 2); c.scale(s, s); c.translate(-W / 2, -H / 2); card(20, y, W - 40, h); if (title) txt(title, W / 2, y + 30, 20, '#4a3530', 'center'); c.restore();
  if (modal.k !== 'evolve' || modal.t > 1.2) { c.beginPath(); c.arc(W - 46, y + 28, 15, 0, TAU); c.fillStyle = '#fff1e4'; c.fill(); c.strokeStyle = '#e7c4a6'; c.lineWidth = 2; c.stroke(); c.strokeStyle = '#a5735a'; c.lineWidth = 2.4; c.lineCap = 'round'; c.beginPath(); c.moveTo(W - 51, y + 23); c.lineTo(W - 41, y + 33); c.moveTo(W - 41, y + 23); c.lineTo(W - 51, y + 33); c.stroke(); hit(W - 68, y + 6, 44, 44, () => m0.cl()); }
  return y; }
function sModal() {
  const m = modal; if (!m) return;
  if (m.k === 'back') {
    const more = m.cd ? spill(CARDS[m.cd[0]][m.cd[1]][1], W - 100, 13.5, 20, 50) : 0, cut = Math.max(0, 560 + more - (H - CUT - 16)); // 글씨가 커지는 휴대폰 가로: 엽서 글이 길어진 만큼 아래를 밀고, 화면을 넘으면 그림을 줄임
    const o = (m.cd ? 0 : 160) - more + cut; // 엽서 없는 귀환: 창을 줄이고 몽글이를 크게
    const y = mBox(560 - o, '몽글이가 돌아왔어요!', () => { modal = null; bgCache.k = ''; burst(205, 560, 'spark', 16); });
    if (m.cd) { const ph = 220 - cut; c.save(); A.rr(c, 40, y + 52, W - 80, ph, 12); c.fillStyle = '#fff'; c.fill(); c.clip(); c.drawImage(cardThumb(m.cd[0], m.cd[1], W - 92, ph - 12), 46, y + 58, W - 92, ph - 12); c.restore(); A.rr(c, 40, y + 52, W - 80, ph, 12); c.strokeStyle = '#e7c4a6'; c.lineWidth = 2; c.stroke(); tag(52, y + 62, '새 엽서', '#e07a5f');
      txt('「' + CARDS[m.cd[0]][m.cd[1]][0] + '」', W / 2, y + 294 - cut, 17, '#4a3530', 'center'); wrap(CARDS[m.cd[0]][m.cd[1]][1], W / 2, y + 320 - cut, W - 100, 13.5, '#7a5a50', 20, 'center'); }
    else { A.glow(c, W / 2, y + 120, 90, '#fff4c8', 0.6); mg(W / 2, y + 173, stage() === 3 ? 0.98 : 1.35, { mood: 'happy', bag: true }); txt(COURSE[m.c].n + '에서 즐겁게 놀았대요', W / 2, y + 199, 15, '#7a5a50', 'center'); } // 다 자란 몽글이는 꽃까지 126 높이 → 제목을 안 덮게
    txt('가져온 것', 44, y + 384 - o, 15, '#6a4a40');
    const items = Object.entries(m.got); let x = 44;
    items.forEach(([k, n]) => { A.rr(c, x, y + 400 - o, 70, 70, 14); c.fillStyle = '#fff1e4'; c.fill(); ING[k][1](c, x + 35, y + 430 - o, 0.95); txt(ING[k][0] + ' ' + n, x + 35, y + 460 - o, 12, '#6a4a40', 'center', '', 66); x += 76; });
    A.rr(c, x, y + 400 - o, 70, 70, 14); c.fillStyle = '#fff1e4'; c.fill(); A.coinAcorn(c, x + 35, y + 434 - o, 1.2); txt('+' + m.ac, x + 35, y + 460 - o, 12, '#6b4423', 'center');
    btn(W / 2 - 90, y + 494 - o, 180, 42, '고마워, 몽글아!', '#7cc3a8', () => m.cl());
  } else if (m.k === 'dish') {
    const y = mBox(380, m.isNew ? '새 요리를 찾았어요!' : '요리 완성!');
    c.save(); c.translate(W / 2, y + 140); c.rotate(T * 0.5); for (let i = 0; i < 12; i++) { c.rotate(TAU / 12); c.fillStyle = 'rgba(255,220,140,0.22)'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-10, -110); c.lineTo(10, -110); c.fill(); } c.restore();
    A.glow(c, W / 2, y + 140, 80, '#fff2a0', 0.6); A.dish(c, W / 2, y + 150, 2, m.r.d, T);
    txt(m.r.n, W / 2, y + 236, 22, '#4a3530', 'center'); wrap(m.r.desc, W / 2, y + 266, W - 100, 14, '#9a7a6a', 20, 'center');
    btn(W / 2 - 80, y + 312, 160, 42, '냠냠!', '#f29a6b', () => m.cl());
  } else if (m.k === 'evolve') {
    const y = mBox(420, '', () => { if (m.t > 0.6) modal = null; }), q = m.t, es = q < 0.3 ? 0.6 + 0.5 * q / 0.3 : q < 0.6 ? 1.1 - 0.1 * (q - 0.3) / 0.3 : 1;
    c.save(); c.translate(W / 2, H / 2); c.scale(es, es); c.translate(-W / 2, -H / 2);
    const a = Math.min(1, m.t / 1.2);
    c.save(); c.translate(W / 2, y + 180); c.rotate(T * 0.7); for (let i = 0; i < 14; i++) { c.rotate(TAU / 14); c.fillStyle = 'rgba(255,230,150,' + (0.3 * a) + ')'; c.beginPath(); c.moveTo(0, 0); c.lineTo(-12, -150); c.lineTo(12, -150); c.fill(); } c.restore();
    A.glow(c, W / 2, y + 170, 120, '#fff6c8', 0.8 * a);
    if (m.t < 1) { c.save(); c.globalAlpha = 1 - a; A.mongle(c, W / 2, y + 230, 1.2, { stage: m.st - 1, pal: SV.pal, t: T }); c.restore(); c.save(); c.globalAlpha = a; mg(W / 2, y + 230, 1.2, { mood: 'happy' }); c.restore(); if (Math.random() < 0.5) burst(W / 2, y + 190, 'spark', 1); }
    else mg(W / 2, y + 230, 1.2, { mood: 'happy' });
    txt(ro(m.st === 3 ? BRANCH[SV.branch][0] : STAGE_N[m.st]) + ' 자랐어요!', W / 2, y + 290, 22, '#4a3530', 'center');
    txt(m.st === 3 ? BRANCH[SV.branch][1] : m.st === 1 ? '이제 산책을 갈 수 있어요' : '더 먼 곳까지 산책할 수 있어요', W / 2, y + 322, 14, '#9a7a6a', 'center');
    c.restore();
    if (m.t > 1.2) btn(W / 2 - 80, y + 350, 160, 42, '와아!', '#9b8ae0', () => m.cl());
  } else if (m.k === 'card') {
    const more = spill(CARDS[m.a][m.b][1], W - 100, 14, 21, 51), cut = Math.max(0, 470 + more - (H - CUT - 16)), ph = 260 - cut, y = mBox(470 + more - cut, CARDS[m.a][m.b][0]);
    c.save(); A.rr(c, 40, y + 54, W - 80, ph, 12); c.clip(); c.drawImage(cardThumb(m.a, m.b, W - 80, ph), 40, y + 54, W - 80, ph); c.restore();
    txt(COURSE[m.a].n + '에서 보낸 엽서', W / 2, y + 336 - cut, 13, '#c7895a', 'center'); wrap(CARDS[m.a][m.b][1], W / 2, y + 362 - cut, W - 100, 14, '#7a5a50', 21, 'center');
    btn(W / 2 - 70, y + 412 + more - cut, 140, 40, '닫기', '#c9b3a2', () => m.cl());
  } else if (m.k === 'intro') {
    const y = mBox(470, '숲에서 씨앗을 주웠어요', () => { modal = null; SV.born = Date.now(); save(); sfx('ok'); burst(212, 600, 'spark', 20); say('쓰다듬어 주면 싹이 나요!'); });
    A.glow(c, W / 2, y + 170, 100, '#fff4c8', 0.7); A.mongle(c, W / 2, y + 220, 1.6, { stage: 0, t: T, pal: SV.pal });
    wrap('따뜻한 아지트에 심고 쓰다듬어 주면 싹이 트고, 몽글이로 자라요. 매일 조금씩 돌보고 산책 보내 주세요.', W / 2, y + 268, W - 100, 14.5, '#7a5a50', 22, 'center');
    btn(W / 2 - 90, y + 384, 180, 44, '아지트에 심기', '#7cc3a8', () => m.cl());
  } else if (m.k === 'deco') sDeco();
}
function miniRoom(wp, cc) { // 꾸미기 견본: 벽지+커튼+창+바닥을 작은 방으로(52×60)
  c.save(); A.rr(c, -26, -30, 52, 60, 8); c.clip(); const nt = night();
  const g = c.createLinearGradient(0, -30, 0, 14); g.addColorStop(0, nt ? A.mix(wp.a, '#3a2f5e', 0.2) : wp.a); g.addColorStop(1, wp.b); c.fillStyle = g; c.fillRect(-26, -30, 52, 46);
  c.fillStyle = wp.dot; for (let j = 0; j < 6; j++) { c.globalAlpha = 0.6; c.beginPath(); c.arc(-19 + (j % 3) * 19, -24 + ((j / 3) | 0) * 30, 2, 0, TAU); c.fill(); } c.globalAlpha = 1;
  c.fillStyle = nt ? '#2a3366' : '#9ad6ff'; A.rr(c, -10, -22, 20, 26, 9); c.fill(); c.strokeStyle = '#8a5a3a'; c.lineWidth = 1.5; c.stroke();
  for (const sx of [-1, 1]) { c.beginPath(); c.moveTo(sx * 9, -25); c.lineTo(sx * 17, -25); c.quadraticCurveTo(sx * 12, -8, sx * 18, 8); c.lineTo(sx * 9, 8); c.closePath(); c.fillStyle = cc[0]; c.fill(); c.strokeStyle = cc[3]; c.lineWidth = 1; c.stroke(); }
  c.fillStyle = '#c98a5a'; c.fillRect(-26, 14, 52, 16); c.fillStyle = 'rgba(60,30,15,0.3)'; c.fillRect(-26, 14, 52, 3);
  c.restore(); A.rr(c, -26, -30, 52, 60, 8); c.strokeStyle = '#d9b89a'; c.lineWidth = 1.5; c.stroke();
}
function sDeco() {
  const y = mBox(600, '아지트 꾸미기', () => { modal = null; tab = 'home'; });
  const lo = fz(13) > 17; // 휴대폰 가로: 글이 커지니 짧게
  txt(SV.free1 ? '도토리로 사요' + (lo ? '' : ' · 산 건 언제든 바꿀 수 있어요') : '첫 꾸미기 1개는 무료예요!', W / 2, y + 54, 13, SV.free1 ? '#a58a7a' : '#d0603f', 'center');
  const price = v => SV.free1 ? v : 0; // 첫 꾸미기 1개 무료(첫날 도토리 50으로도 오늘 돌보기 5/5 가능)
  const TB = DECOK.filter(k => k !== 'pot' || pots().length > 1), tg = TB.length > 4 ? 66 : 82, tb = TB.length > 4 ? 62 : 76; if (!TB.includes(decoCat)) decoCat = 'wall'; // '화분'은 고를 것이 생긴 뒤에만
  TB.forEach((k, i) => { const x = 32 + i * tg, on = decoCat === k; pill(x, y + 70, tb, 30, on ? '#f29a6b' : '#fff', on ? null : '#efd3ba'); txt(DECO[k].n, x + tb / 2, y + 85.5, 14, on ? '#fff' : '#a5735a', 'center'); if (k === 'pot' && !on && potNew()) newTag(x + tb - 5, y + 73, 1); hit(x, y + 70, tb, 30, () => { decoCat = k; sfx('tap'); }); });
  const OP = decoCat === 'pot' ? pots() : DECO[decoCat].o, m3 = OP.length > 4, ow = m3 ? 104 : 154, og = m3 ? 111 : 162, curW = DECO.wall.o.find(q => q[0] === SV.deco.wall)[3], curC = DECO.curtain.o.find(q => q[0] === SV.deco.curtain)[3], ntag = [];
  OP.forEach((o, i) => { const col = m3 ? 3 : 2, x = (m3 ? 32 : 36) + (i % col) * og + shk('deco:' + decoCat + ':' + o[0]), yy = y + 112 + ((i / col) | 0) * 104, own = o[2] === 0 || SV.decoOwn[decoCat + ':' + o[0]] || gOwn(decoCat, o[0]), on = (decoCat === 'pot' ? potK() : SV.deco[decoCat]) === o[0];
    A.rr(c, x, yy, ow, 96, 16); c.fillStyle = on ? '#ffe9d6' : '#fff'; c.fill(); c.strokeStyle = on ? '#f29a6b' : '#efd3ba'; c.lineWidth = on ? 3 : 2; c.stroke();
    // 견본: 벽지·커튼은 작은 방 미리보기
    c.save(); c.translate(m3 ? x + ow / 2 : x + 40, yy + 48);
    if (decoCat === 'wall') miniRoom(o[3], curC);
    else if (decoCat === 'curtain') miniRoom(curW, o[3]);
    else if (decoCat === 'rug') A.rug(c, 0, 4, 32, 16, o[3]);
    else if (decoCat === 'pot') { potIn(o[0]); A.pot(c, o[0], 0, m3 ? (lo ? -1 : 4) : 41, (m3 ? (lo ? 0.35 : 0.39) : 0.62) * (/^(maple|tree)$/.test(o[0]) ? 0.84 : 1), T, false); } // 키 큰 나무 둘은 이름 글과 칸 위에 닿지 않게 작게
    else A.cushion(c, 0, 6, 0.5, o[3]);
    c.restore();
    const pt = decoCat === 'pot', tx = m3 ? x + ow / 2 : pt ? x + 72 : x + 84, al = m3 ? 'center' : 'left', y1 = yy + (m3 ? (lo ? 60 : 66) : 36), y2 = yy + (m3 ? 84 : 62); txt(o[1], tx, y1, pt ? 13 : 15, '#4a3530', al, '', m3 ? ow - 8 : ow - (tx - x) - 4);
    if (on) txt('사용 중', tx, y2, 12.5, '#c75b3f', al); else if (own) txt('고르기', tx, y2, 12.5, '#7cc3a8', al); else if (!price(o[2])) txt('무료!', tx, y2, 14, '#d0603f', al); else { const ax = m3 ? tx - 12 : tx + 8; A.coinAcorn(c, ax, y2 + 4, 0.6); txt(String(o[2]), ax + 12, y2 + 1, 13, '#6b4423'); }
    if (decoCat === 'pot' && isNew('pot:' + o[0]) && !own) ntag.push([x + ow - 14, yy + 5, lo]);
    hit(x, yy, ow, 96, () => buyDeco(decoCat, o, x + ow / 2, yy)); });
  for (const q of ntag) newTag(q[0], q[1], q[2]);
  txt(lo ? '소품 · 몽글이가 가서 놀기도 해요' : '소품 · 놀이 소품을 두면 몽글이가 가서 놀아요', 40, y + 330, 14, '#6a4a40', 'left', '', W - 80);
  const EX = extras(), nc = EX.length > 6 ? 4 : 3, cw = nc === 4 ? 75 : 100, cx = cw / 2, gp = nc === 4 ? 81 : 108, tags = []; seen('deco');
  EX.forEach((e, i) => { const x = 36 + (i % nc) * gp + shk('x:' + e[0]), yy = y + 346 + ((i / nc) | 0) * 86, own = SV.decoOwn['x:' + e[0]] || gOwn('x', e[0]), on = SV.extra[e[0]];
    A.rr(c, x, yy, cw, 78, 14); c.fillStyle = on ? '#ffe9d6' : '#fff'; c.fill(); c.strokeStyle = on ? '#f29a6b' : '#efd3ba'; c.lineWidth = on ? 3 : 2; c.stroke();
    xIcon(e[0], x + cx, yy + (lo ? 17 : 22)); if (isNew('x:' + e[0]) && !own) tags.push(lo ? [x + cw - 6, yy + 6, 1] : [x + cw - 6, yy + 3]);
    txt(e[1], x + cx, yy + 47, nc === 4 ? 12.5 : 14, '#4a3530', 'center', '', cw - 8);
    if (own) txt(on ? '켜짐' : '꺼짐', x + cx, yy + 66, 12.5, on ? '#c75b3f' : '#a58a7a', 'center'); else if (!price(e[2])) txt('무료!', x + cx, yy + 66, 14, '#d0603f', 'center'); else { const q = tw(String(e[2]), 13) / 2; A.coinAcorn(c, x + cx - q - 3, yy + 68, 0.6); txt(String(e[2]), x + cx - q + 8, yy + 66, 13, '#6b4423'); }
    hit(x, yy, cw, 78, () => tapExtra(e, x + cx, yy)); });
  for (const q of tags) newTag(q[0], q[1], q[2]); // 옆 칸에 가리지 않게 맨 나중에
  btn(W / 2 - 70, y + 530, 140, 42, '다 꾸몄어요', '#9b8ae0', () => modal.cl());
}
function newTag(x, y, dot) { if (dot) { c.fillStyle = '#fff'; c.beginPath(); c.arc(x, y, 8, 0, TAU); c.fill(); c.fillStyle = '#e0503f'; c.beginPath(); c.arc(x, y, 6, 0, TAU); c.fill(); return; } /* 가로 휴대폰: 글이 커져 딱지가 옆 그림을 덮으므로 점만 */ const z = Math.max(1, fz(10.5) / 13.2); c.save(); c.translate(x, y); c.scale(z, z); c.fillStyle = '#e0503f'; A.rr(c, -14, -8, 28, 16, 8); c.fill(); txt('새것', 0, 0.5, 10.5, '#fff', 'center'); c.restore(); }
function xIcon(k, x, y) { // 소품 칸 그림(코드)
  c.save(); c.translate(x, y);
  if (k === 'garland') { c.strokeStyle = '#8a6a5a'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-22, -6); c.quadraticCurveTo(0, 8, 22, -6); c.stroke(); ['#ffd36b', '#ff9eae', '#9be0ff', '#a8ecc8', '#ffd36b'].forEach((q, j) => { const xx = -18 + j * 9, yy = -3 + Math.sin(j / 4 * Math.PI) * 5; c.fillStyle = q; c.beginPath(); c.ellipse(xx, yy + 3, 3, 4, 0, 0, TAU); c.fill(); }); }
  else if (k === 'mobile') { c.strokeStyle = '#a08070'; c.lineWidth = 1.2; c.beginPath(); c.moveTo(-14, -8); c.lineTo(14, -8); c.moveTo(-14, -8); c.lineTo(-14, 2); c.moveTo(14, -8); c.lineTo(14, 4); c.moveTo(0, -8); c.lineTo(0, 0); c.stroke(); A.starfruit(c, -14, 6, 0.45); A.starfruit(c, 14, 8, 0.45); c.fillStyle = '#fff6d8'; c.beginPath(); c.arc(0, 6, 6, 0.6, 5.7); c.fill(); }
  else if (k === 'frame') { A.rr(c, -15, -12, 30, 24, 3); c.fillStyle = '#b07a4a'; c.fill(); A.rr(c, -11, -8, 22, 16, 2); c.fillStyle = '#bfe6ff'; c.fill(); c.fillStyle = '#8fd07a'; c.fillRect(-11, 2, 22, 6); }
  else if (k === 'byung') A.byung(c, 0, 14, 0.27, false);
  else if (k === 'cho') A.cho(c, -4, 16, 0.27, T, false);
  else A.toy(c, k, 0, k === 'tent' ? 14 : 10, T, 0, 0.42);
  c.restore();
}
function buyDeco(cat, o, hx, hy) {
  const key = cat + ':' + o[0], own = o[2] === 0 || SV.decoOwn[key] || gOwn(cat, o[0]), pr = SV.free1 ? o[2] : 0;
  if (!own) { if (SV.acorn < pr) { short(pr, 'deco:' + key, hx, hy - 6); return; } SV.acorn -= pr; SV.free1 = 1; SV.decoOwn[key] = 1; sfx('ok'); burst(hx, hy + 40, 'spark', 10); } else sfx('tap');
  const ch = SV.deco[cat] !== o[0]; if (ch) careMark('deco');
  SV.deco[cat] = o[0]; bgCache.k = ''; save(); if (ch) startPeek(cat);
}

// ── 입자
function drawParts(dt, parts) {
  for (let i = parts.length - 1; i >= 0; i--) {
    const p = parts[i]; if (p.wait > 0) { p.wait -= dt; continue; } p.life -= dt; if (p.life <= 0) { parts.splice(i, 1); continue; }
    const a = Math.min(1, p.life / p.max * 1.5);
    if (p.k === 'ring') { const r = (1 - p.life / p.max) * 60; c.strokeStyle = A.rgba(p.col, a * 0.8); c.lineWidth = 3; c.beginPath(); if (p.flat) c.ellipse(p.x, p.y, 30 + r * 1.2, 8 + r * 0.3, 0, 0, TAU); else c.arc(p.x, p.y, r, 0, TAU); c.stroke(); continue; }
    p.x += p.vx * dt; p.y += p.vy * dt; if (p.k === 'spark' || p.k === 'crumb' || p.k === 'conf' || p.k === 'leafp' || p.k === 'drip') p.vy += (p.k === 'leafp' ? 110 : p.k === 'drip' ? 300 : 200) * dt; if (p.k === 'oak') p.x += Math.sin(p.sw + p.life * 4.2) * 26 * dt; if (p.k === 'nut') { p.vy += 420 * dt; if (p.y > p.fy) { p.y = p.fy; p.vy = p.vy > 60 ? -p.vy * 0.36 : 0; p.vx *= 0.8; } p.rot += p.vx * 0.06 * dt; } if (p.k === 'heart') p.vy += 40 * dt; if (p.k === 'conf') { p.vx *= 0.98; p.vy = Math.min(p.vy, 140); }
    c.save(); c.globalAlpha = a;
    if (p.k === 'txt') { const z = fz(16); c.font = z + 'px Jua, sans-serif'; c.textAlign = 'center'; if (p.bg) { c.textBaseline = 'middle'; const w = c.measureText(p.s).width + 24, x = Math.max(6 + w / 2, Math.min(W - 6 - w / 2, p.x)); p.x = x; pill(x - w / 2, p.y - z * 0.9, w, z * 1.75, 'rgba(255,255,255,0.96)', '#f0c4b0'); } c.lineWidth = 4; c.strokeStyle = '#fff'; c.strokeText(p.s, p.x, p.y); c.fillStyle = p.col; c.fillText(p.s, p.x, p.y); }
    else if (p.k === 'heart') { heartPath(p.x, p.y, p.r); const g = c.createLinearGradient(p.x, p.y - p.r, p.x, p.y + p.r); g.addColorStop(0, '#ffc0d0'); g.addColorStop(1, p.col); c.fillStyle = g; c.fill(); c.strokeStyle = '#d04a6a'; c.lineWidth = 1.2; c.stroke(); }
    else if (p.k === 'spark') { c.translate(p.x, p.y); c.rotate(p.life * 6); c.fillStyle = p.col; c.beginPath(); for (let j = 0; j < 8; j++) { const r = j % 2 ? p.r * 0.35 : p.r; c.lineTo(Math.cos(j * Math.PI / 4) * r, Math.sin(j * Math.PI / 4) * r); } c.fill(); }
    else if (p.k === 'conf') { c.translate(p.x, p.y); c.rotate(p.rot + p.life * 5); c.scale(1, Math.cos(p.life * 9)); c.fillStyle = p.col; c.beginPath(); c.ellipse(0, 0, p.r, p.r * 0.6, 0, 0, TAU); c.fill(); }
    else if (p.k === 'oak') A.oak(c, p.x, p.y, p.r, p.rot + Math.sin(p.sw + p.life * 4.2) * 0.8, p.i, Math.cos(p.sw + p.life * 3.4));
    else if (p.k === 'drip') A.drip(c, p.x, p.y, p.r, Math.atan2(p.vy, p.vx));
    else if (p.k === 'nut') { c.translate(p.x, p.y - 8 * p.r); c.rotate(p.rot); A.coinAcorn(c, 0, 5 * p.r, 1.15 * p.r); }
    else if (p.k === 'leafp') { p.vx *= 0.97; A.leaf(c, p.x, p.y, p.r * 1.6, p.r * 0.6, p.rot + p.life * 4, p.col, p.ln || '#3f9a47', 1); }
    else if (p.k === 'bub') { c.strokeStyle = 'rgba(255,255,255,0.8)'; c.lineWidth = 1.5; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.stroke(); }
    else { c.fillStyle = p.col; c.beginPath(); c.arc(p.x, p.y, p.r, 0, TAU); c.fill(); }
    c.restore();
  }
}

// ── 루프
let tickAcc = 0;
function frame(dt, rdt) { // rdt = 실제 흐른 시간(프레임이 느려도 창·요리·도장 시간은 실제 시계대로)
  sync(); rdt = Math.min(0.5, rdt == null ? dt : rdt);
  const pdt = Math.min(0.1, rdt); // 몸 반응은 실제 시계로(프레임이 느려도 눌림·튐 길이가 같음)
  T += dt; if (bubble.t > 0) bubble.t -= dt; if (petT > 0) petT -= pdt; if (joyT > 0) joyT -= pdt; if (wakeT > 0) wakeT -= dt; if (zoneT > 0) zoneT -= dt; if (cheekT > 0) cheekT -= dt; if (lookT > 0) lookT -= dt;
  petMove(dt); actStep(dt); if (!drag) leanT = play && play.at ? playLean : 0;
  if (bounce > 0) { sqHold = 0.045; sqAmp = Math.min(1, bounce / 0.3); bounce = 0; } // 쓰다듬기: 0.045초 눌림(scaleY 0.80) → 스프링으로 1.15까지 튀었다 1로
  for (let rem = pdt; rem > 1e-4; rem -= 1 / 120) { const h = Math.min(1 / 120, rem);
    if (sqHold > 0) { sqHold -= h; sqY += (1 - 0.2 * sqAmp - sqY) * Math.min(1, h * 70); sqV = 0; if (sqHold <= 0) sqV = 2 * sqAmp; }
    else { sqV += (-700 * (sqY - 1) - 6 * sqV) * h; sqY += sqV * h; }
    leanV += (-220 * (lean - leanT) - 14 * leanV) * h; lean += leanV * h; }
  lean = Math.max(-0.26, Math.min(0.26, lean)); sqY = Math.max(0.7, Math.min(1.25, sqY));
  if (burpT > 0) burpT -= pdt; peekStep(rdt); if (flash > 0) flash -= dt; if (modal) modal.t += rdt; if (shake) { shake.t -= rdt; if (shake.t <= 0) shake = null; }
  if (!modal && stampP) { tab = 'home'; stampGo(); } // 미뤄 둔 도장: 창 닫힌 직후 홈에서
  if (!modal && stamp < 0 && mq.length) { modal = mq.shift(); modal.t = 0; }
  tickAcc += dt; if (tickAcc > 1) { tickAcc = 0; decay(); }
  if (cookT >= 0) { cookT += rdt; if (cookT > 1.2) cookDone(); }
  if (fly) { fly.t += pdt; if (fly.t >= 0.35) { fly = null; munch = 0.8; bounce = 0.15; sfx('nyam'); parts.push({ k: 'txt', x: PX, y: PY + 22, vx: 0, vy: -16, life: 1, max: 1, s: '냠냠', col: '#d0603f' }); } }
  if (munch > 0) { munch -= pdt; if (munch <= 0) { burpT = 0.8; sfx('pop'); parts.push({ k: 'txt', x: PX, y: PY + 22, vx: 0, vy: -16, life: 1.1, max: 1.1, s: '꺼억~', col: '#b0703f' }); parts.push({ k: 'heart', x: PX + 30, y: PY - petH() * 0.9, vx: 10, vy: -50, life: 1.2, max: 1.2, r: 11, col: '#ff7f9e' }); } } // 다 먹으면 배 두드리기 + '꺼억' + 하트 1개
  if (stamp >= 0) { stamp += rdt; if (stamp < 1.4 && Math.random() < 0.3) burst(212, 560, 'spark', 1); if (stamp > 4.4) { stamp = -1; say('오늘 고마워요! 내일 또 와요'); } } // 도장 4초 유지 + 0.4초 사라짐
  if (!modal && stamp < 0 && !stampP && +SV.px > 0) { const n = +SV.px; SV.px = 0; addXp(n, PX + 96, PY - petH() * 0.7); } // 그 뒤 경험치·레벨업. 저장에 남겨 두므로 도장 도중에 닫거나 새로고침해도 다음에 받는다
  hits = []; hitL = 0; bubR = null;
  drawSides();
  baseT();
  c.save(); c.beginPath(); c.rect(0, 0, W, HV); c.clip();
  // 짧은 화면: 아지트·요리는 위쪽 장식을 HUD 뒤로 밀어 올리고, 나머지 탭은 squeeze()로 가운데 내용을 줄임
  c.save(); if (CUT && (tab === 'home' || tab === 'cook' || tab === 'walk')) c.translate(0, -(tab === 'cook' ? Math.min(CUT, 179) : CUT)); // 요리: 아래 빈 자리만큼 덜 올려 냄비 속이 보이게
  if (tab === 'home') sHome(); else if (tab === 'walk') sWalk(); else if (tab === 'cook') sCook(); else if (tab === 'dex') sDex(); else sGrow();
  if (tab === 'home' && bubR && parts.length) { const [x, y, w, h] = bubR, r = Math.min(18, h / 2); c.beginPath(); c.rect(-W, -H, W * 3, H * 3); c.moveTo(x + r, y); c.arcTo(x + w, y, x + w, y + h, r); c.arcTo(x + w, y + h, x, y + h, r); c.arcTo(x, y + h, x, y, r); c.arcTo(x, y, x + w, y, r); c.closePath(); c.clip('evenodd'); } // 하트·잎은 말풍선 뒤로 지나감(글을 덮지 않게)
  drawParts(dt, parts); c.restore();
  c.save(); c.translate(0, -CUT); tabs(); c.restore();
  c.save(); c.translate(0, -CUT / 2 + peekK * (H + 40)); sModal(); drawParts(dt, fx); if (stamp >= 0) drawStamp(); c.restore();
  if (flash > 0) { c.fillStyle = 'rgba(255,250,220,' + flash * 0.6 + ')'; c.fillRect(0, 0, W, H); }
  c.restore();
}
function drawGift(x, y) { // 선물 꾸러미(코드 그림)
  c.save(); c.translate(x, y); A.glow(c, 0, 0, 34, '#fff2a0', 0.7);
  A.rr(c, -17, -10, 34, 28, 5); c.fillStyle = '#ff9eae'; c.fill(); c.strokeStyle = '#c25b6e'; c.lineWidth = 2; c.stroke();
  A.rr(c, -20, -17, 40, 10, 4); c.fillStyle = '#ffb3c1'; c.fill(); c.stroke();
  c.fillStyle = '#ffd36b'; c.fillRect(-4, -17, 8, 35); c.beginPath(); c.ellipse(-8, -21, 8, 5, -0.5, 0, TAU); c.ellipse(8, -21, 8, 5, 0.5, 0, TAU); c.fill(); c.strokeStyle = '#c99a2e'; c.lineWidth = 1.5; c.stroke();
  c.restore();
}
function drawFinger(x, y) { // 누르세요 손가락(코드 그림): 둥근 손 + 위로 편 검지
  c.save(); c.translate(x, y); c.rotate(-0.7); c.fillStyle = '#fff3e6'; c.strokeStyle = '#a5735a'; c.lineWidth = 2.4; c.lineJoin = 'round';
  A.rr(c, -6, -34, 12, 34, 6); c.fill(); c.stroke(); A.rr(c, -14, -6, 30, 30, 11); c.fill(); c.stroke();
  c.beginPath(); c.moveTo(-6, 2); c.lineTo(6, 2); c.stroke(); c.restore();
}
function drawStamp() { // 오늘 돌보기 완료 도장 (4초 머문 뒤 0.4초에 사라짐, 2초부터 '내일 또 와요')
  const t = stamp, k = t < 0.25 ? 2.2 - 1.3 * t / 0.25 : t < 0.4 ? 0.9 + 0.1 * (t - 0.25) / 0.15 : 1, a = t < 4 ? 1 : Math.max(0, 1 - (t - 4) / 0.4);
  c.save(); c.globalAlpha = a * 0.35; c.fillStyle = '#3c231e'; c.fillRect(0, -CUT, W, H + CUT); c.globalAlpha = a; c.translate(W / 2, H / 2 - 40); c.rotate(-0.16); c.scale(k, k);
  c.beginPath(); c.arc(0, 0, 104, 0, TAU); c.fillStyle = 'rgba(255,250,240,0.96)'; c.fill(); c.lineWidth = 7; c.strokeStyle = '#e0503f'; c.stroke();
  c.beginPath(); c.arc(0, 0, 92, 0, TAU); c.lineWidth = 2.5; c.stroke();
  txt('오늘 돌보기', 0, -30, 24, '#e0503f', 'center'); txt('완료!', 0, 6, 38, '#e0503f', 'center');
  const aw = tw('도토리 +50', 19), ax = -(26 + aw) / 2; A.coinAcorn(c, ax + 10, 50, 1); txt('도토리 +50', ax + 26, 46, 19, '#c0402f'); // 아이콘 폭만큼 글자를 밀어 겹치지 않게
  c.restore();
  if (t > 2) { c.save(); c.globalAlpha = a * Math.min(1, (t - 2) * 3); const s2 = '내일 또 와요!', w2 = tw(s2, 18) + 40; pill(W / 2 - w2 / 2, H / 2 + 92, w2, 40, '#fffaf3', '#e0503f'); txt(s2, W / 2, H / 2 + 113, 18, '#c0402f', 'center'); c.restore(); }
}
function loop(now) { raf = requestAnimationFrame(loop); const r = Math.max(0, (now - last) / 1000) || 0.016, dt = Math.min(0.05, r); last = now; bgm(); frame(dt, r); }
function fs() { const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) return; const r = ov.requestFullscreen || ov.webkitRequestFullscreen; if (!r) return; try { const p = r.call(ov, { navigationUI: 'hide' }); if (p && p.then) p.then(layout).catch(() => {}); } catch (e) {} }
function open() {
  load(); decay(); care(); season(); ov.hidden = false; document.documentElement.style.overflow = 'hidden'; layout(); if (SE) wins().forEach(w => pane(w[3], night(), sc * dpr * w[2])); /* 창밖은 첫 장면보다 한 박자 먼저 구워 첫 멈춤을 나눈다 */ audioInit(); if (!DEBUG) fs();
  tab = 'home'; modal = SV.born ? null : { k: 'intro', t: 0 }; parts = []; last = performance.now(); cancelAnimationFrame(raf); raf = requestAnimationFrame(loop);
  if (A.on3d) A.on3d(() => { bgCache.k = ''; mapCache.k = ''; for (const k in cardCache) delete cardCache[k]; }); // 3D 몸 그림이 늦게 오면 캐시 다시 그리기
  for (const k in SAY) if (SV.wearOn[k]) sayFont(k);
  if (document.fonts && document.fonts.load) document.fonts.load('16px Jua').then(() => { bgCache.k = ''; mapCache.k = ''; for (const k in cardCache) delete cardCache[k]; }).catch(() => {});
}
function close() {
  cancelAnimationFrame(raf); sync(); save(); ov.hidden = true; document.documentElement.style.overflow = ''; if (AU.ctx) AU.ctx.suspend(); const d = document; if (d.fullscreenElement || d.webkitFullscreenElement) { try { (d.exitFullscreen || d.webkitExitFullscreen).call(d); } catch (e) {} } if (opts.onExit) opts.onExit({ lv: SV.lv, stage: STAGE_N[stage()], walk: !!SV.walk, bye: stage() === 0 ? '꼼지락… 또 쓰다듬어 주세요' : SV.walk && walkLeft() > 0 ? '산책 잘 다녀올게요!' : ['또 놀러 와요!', '오늘도 고마워요, 잘 가요!', '내일 또 만나요!'][rint(0, 2)] }); }

window.MongleGame = {
  boot(o) {
    opts = o || {}; if (!ov) mkDom();
    if (DEBUG) window.__mg = { open, close, SV: () => SV, set(f) { Object.assign(SV, f); save(); bgCache.k = ''; }, tab(t, p) { tab = t; if (p != null) growPg = p; }, modal(m) { modal = m; if (m) m.t = 5; }, fast() { if (SV.walk) SV.walk.e = Date.now(); }, give(n) { SV.acorn += n || 500; INGK.forEach(k => SV.inv[k] = (SV.inv[k] || 0) + 5); save(); }, xp: addXp, frame: () => frame(0.016), T: v => { T = v; }, pat, feed, say, sendWalk, claimWalk, cook: sel => { cookSel = sel; cook(); }, cookDone, layout, act, playToy(k) { const t = TOYS.find(q => q[0] === k); if (t) { play = { k, x: t[1], y: t[2], px: t[3], py: t[4], t: 0, at: false }; say(t[5]); } }, pet: () => ({ PX, PY, sqY, lean, joyT }), reset() { localStorage.removeItem('mg_save_v1'); load(); }, st: () => ({ modal: modal && modal.k, q: mq.length, cookT, stamp, tab, sc, ox, oy, CUT }), list: () => ({ w: wears().map(q => q[0]), pot: pots().map(q => q[0]), potK: potK(), on: WEAR.map(q => q[0]).filter(k => SV.wearOn[k]) }) };
    return { open };
  },
};
})();
