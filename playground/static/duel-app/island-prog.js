/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬 경험치·레벨·꾸미기(BK 12/15 '오래 플레이한 사람에게 메리트, 플레이 자체의 메리트는 안 됨').
// 겉모습만 바뀜: 판(island-sim.js)에는 아무것도 넘기지 않는다. 저장은 세 곳(isleProg·nr_bonus.isle·isleProgBak), 프로필이 있으면 nr_bonus 를 통해 서버까지(아래 '기록 지키기').
// 규칙·곡선·꾸미기 표의 기준 문서: docs/EIGHTSOME_PROGRESS.md (규칙을 더할 때는 아래 XP_RULES 에 줄을 더하고 VERSION 을 올리고 문서 표에도 한 줄).
(() => {
  "use strict";
  const KEY = "isleProg", VERSION = 1, MAX_LV = 30;
  const $ = id => document.getElementById(id);
  const esc = s => String(s).replace(/[&<>"]/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]));

  // ───────── 경험치 규칙 표(하나뿐) ─────────
  // kind "add" = 더하기(줄마다 cap), 합계는 BASE_CAP 까지 → kind "mult" = 퍼센트 덧붙임(줄마다 cap %) → 판 합계 MATCH_CAP → kind "bonus" = 상한 밖 보너스(줄마다 cap)
  // m = { surv 초, place, places(순위 칸 수: 혼자 8·듀오 4·4대4 2), win, kills, assists, revives, dmg, streak(이번 판 포함 연속 1위), top3(이번 판 포함 연속 윗자리), firstWinToday }
  const XP_RULES = [
    { id: "play", kind: "add", label: "한 판", cap: 20, since: "2026-12-15", calc: m => (m.surv >= 30 ? 20 : 5), doc: "30초 넘게 버티면 20, 아니면 5" },
    { id: "surv", kind: "add", label: "버틴 시간", cap: 90, since: "2026-12-15", calc: m => Math.floor(m.surv / 4), doc: "4초에 1 (6분 = 90)" },
    { id: "place", kind: "add", label: "순위", cap: 56, since: "2026-12-15", calc: m => (!m.duel && m.places > 1 ? Math.round(56 * (m.places - m.place) / (m.places - 1)) : 0), doc: "1위 56 → 꼴찌 0 (칸 수에 맞춰 고르게)" },
    { id: "duelRound", kind: "add", label: "라운드 승리", cap: 48, since: "2026-12-19", calc: m => (m.duel ? (m.duelWins | 0) * 12 : 0), doc: "결투장 라운드 승리당 12 (4승 = 48)" },
    { id: "win", kind: "add", label: m => (m.mode === "tide4" ? "밀물전 승리" : m.duel ? "결투 승리" : "1위"), cap: 30, since: "2026-12-15", calc: m => (m.win ? 30 : 0), doc: "혼자 = 마지막 한 사람, 팀전 = 우리 팀 승리, 결투 = 4라운드 선승" },
    { id: "kill", kind: "add", label: "처치", cap: 96, since: "2026-12-15", calc: m => m.kills * 12, doc: "1명에 12 (8명까지)" },
    { id: "assist", kind: "add", label: "도움", cap: 30, since: "2026-12-15", calc: m => m.assists * 5, doc: "내가 15초 안에 맞힌 적을 남이 처치하면 5" },
    { id: "revive", kind: "add", label: "동료 살리기", cap: 40, since: "2026-12-15", calc: m => m.revives * 10, doc: "팀전에서 쓰러진 동료를 살리면 10" },
    { id: "dmg", kind: "add", label: "준 피해", cap: 20, since: "2026-12-15", calc: m => Math.floor(m.dmg / 30), doc: "피해 30에 1" },
    { id: "streak", kind: "mult", label: m => `연승 ${m.streak}`, cap: 50, since: "2026-12-15", calc: m => (m.win && m.streak >= 2 ? Math.min(50, m.streak * 10) : 0), doc: "1위를 이어 가면 2연승 +20% … 5연승부터 +50%(최대)" },
    { id: "top3", kind: "mult", label: m => `윗자리 ${m.top3}판 연속`, cap: 15, since: "2026-12-15", calc: m => (!m.win && m.top3 >= 3 ? Math.min(15, (m.top3 - 2) * 5) : 0), doc: "1위 아닌 윗자리(혼자 3위·듀오 2위 안)를 3판 넘게 이어 가면 +5%씩, 최대 +15%(연승 보너스와 같이 안 붙음)" },
    { id: "daywin", kind: "bonus", label: "오늘 첫 1위", cap: 50, since: "2026-12-15", calc: m => (m.win && m.firstWinToday ? 50 : 0), doc: "하루 한 번" },
  ];
  const BASE_CAP = 250, MATCH_CAP = 300;

  // ───────── 레벨 곡선 ─────────
  // 다음 레벨까지 = 220 + 52·(레벨-1)^1.12 (10 단위). 보통 한 판 ≈ 120 → 5레벨 ≈ 11판(첫 저녁), 30레벨 ≈ 300판(하루 1시간 3~4주)
  const NEED = [0]; for (let l = 1; l < MAX_LV; l++) NEED[l] = Math.round((220 + 52 * Math.pow(l - 1, 1.12)) / 10) * 10;
  const CUM = [0, 0]; for (let l = 1; l < MAX_LV; l++) CUM[l + 1] = CUM[l] + NEED[l];
  function levelOf(xp) { let l = 1; while (l < MAX_LV && xp >= CUM[l + 1]) l++; return l; }
  function lvInfo(xp) { const lv = levelOf(xp); if (lv >= MAX_LV) return { lv, cur: 0, need: 0, k: 1 }; const cur = xp - CUM[lv], need = NEED[lv]; return { lv, cur, need, k: cur / need }; }

  // ───────── 꾸미기(겉모습만) ─────────
  // suit: 군복 천의 올리브 부분만 새 색(a 바탕·b 얼룩·c 밝은 얼룩), helmet: 헬멧 천 색, gun: 모든 총 공통 스킨(uSkPat 무늬 셰이더), tag: 같이 하기 이름표 앞 칭호
  const SLOTS = [["suit", "군복"], ["helmet", "헬멧"], ["gun", "총 무늬"], ["tag", "칭호"], ["nade", "투척물"], ["char", "캐릭터"]];   // 새 칸은 맨 뒤에만(cosCode 순서가 옛 판과 맞아야 함)
  const ITEMS = [
    { id: "desert", slot: "suit", lv: 2, name: "사막 군복", a: "#a08658", b: "#5e4a30", c: "#bba071", tex: "sand", tile: 0.6 },
    { id: "sandhelm", slot: "helmet", lv: 3, name: "모래 헬멧", col: "#9c8558" },
    { id: "deserthelm", slot: "helmet", lv: 4, name: "사막 점박이 헬멧", a: "#a08658", b: "#5e4a30", c: "#bba071", col: "#a08658" },
    { id: "sandgun", slot: "gun", lv: 4, name: "사막 모래", a: "#b39a6c", b: "#6c5737", c: "#d1ba8a", col: "#b39a6c", amt: 0.88, tex: "sand" },
    { id: "rookie", slot: "tag", lv: 5, name: "섬 신병", col: "#9be15d" },
    { id: "forest", slot: "suit", lv: 6, name: "야자잎 군복", a: "#5f7547", b: "#2f5f58", c: "#c4b27c", d: "#86a15b", pat: "photo", tex: "palm", tile: 0.62 },
    { id: "frondhelm", slot: "helmet", lv: 7, name: "야자잎 헬멧", a: "#5f7547", b: "#2f5f58", c: "#c4b27c", d: "#86a15b", col: "#5f7547" },
    { id: "navyhelm", slot: "helmet", lv: 8, name: "남색 헬멧", col: "#33456b" },
    { id: "forestgun", slot: "gun", lv: 9, name: "숲 녹색", a: "#4f6d42", b: "#264638", c: "#88a35f", d: "#1c2e24", col: "#4f6d42", amt: 0.88, tex: "palm" },
    { id: "reed", slot: "suit", lv: 8, name: "갈대밭 군복", a: "#8a8068", b: "#6d4f38", c: "#a39a80", d: "#6b6a45", pat: "photo", tex: "reed", tile: 0.42 },
    { id: "nightsea", slot: "suit", lv: 10, name: "밤바다 군복", a: "#34507a", b: "#18243c", c: "#6d9cc9", star: 1, pat: "photo", tex: "net", tile: 0.5 },
    { id: "nightseahelm", slot: "helmet", lv: 11, name: "밤바다 헬멧", a: "#34507a", b: "#18243c", c: "#6d9cc9", col: "#34507a" },
    { id: "searock", slot: "suit", lv: 12, name: "갯바위 군복", a: "#4a4846", b: "#1c1b1b", c: "#a8a290", d: "#5d5b58", pat: "photo", tex: "rock", tile: 0.46 },
    { id: "mudflat", slot: "suit", lv: 14, name: "갯벌 군복", a: "#75695a", b: "#3c342c", c: "#a09582", tex: "mud", tile: 0.75 },
    { id: "mudflathelm", slot: "helmet", lv: 15, name: "갯벌 헬멧", a: "#75695a", b: "#3c342c", c: "#a09582", col: "#75695a" },
    { id: "citrus", slot: "suit", lv: 17, name: "귤밭 군복", a: "#4f5c33", b: "#26331f", c: "#a9672f", d: "#75803f", star: 1, pat: "photo", tex: "citrus", tile: 0.4 },
    { id: "hunter", slot: "tag", lv: 16, name: "밀물 사냥꾼", col: "#4cc3ff" },
    { id: "tidegun", slot: "gun", lv: 12, name: "청록 물결", a: "#2fa39a", b: "#155e5a", c: "#7fd6c8", d: "#0d3b39", col: "#2fa39a", amt: 0.9, tex: "wave" },   // 12/18 기존 보유자 유지(밀물 색)
    { id: "silvergun", slot: "gun", lv: 17, name: "은 도금", a: "#98aec2", b: "#506072", c: "#cce0f5", d: "#303c4a", col: "#a4b8cc", amt: 0.96, metal: 1, star: 1, tex: "engrave", tile: 0.95 },
    { id: "boltgun", slot: "gun", lv: 13, name: "벼락", a: "#0d1424", b: "#2b3b66", c: "#58b8ff", pat: "bolt", col: "#2f6fd0", amt: 0.96, star: 1 },   // 12/26 BK '홀로그램이나 용이나 번개'
    { id: "dragongun", slot: "gun", lv: 23, name: "여의주 용", a: "#0b2233", b: "#123f52", c: "#ffd36a", pat: "cloudragon", col: "#c99a2f", amt: 0.97, star: 1 },
    { id: "dansuit", slot: "suit", lv: 23, name: "단청 군복", a: "#214238", b: "#1d3f8f", c: "#e6b432", d: "#c83b2b", star: 1, tex: "danset", fx: "dan" },
    { id: "hologun", slot: "gun", lv: 1, coin: 30, name: "홀로그램", a: "#3a3f58", b: "#6a6f92", c: "#ffffff", pat: "holo", col: "#b9a7ff", amt: 0.95, star: 1 },
    { id: "flamegun", slot: "gun", lv: 1, coin: 25, name: "도깨비불", a: "#070b14", b: "#0c2a55", c: "#1f8cff", d: "#9ff0ff", pat: "flame", col: "#1f8cff", amt: 0.96, star: 1 },
    { id: "flamehelm", slot: "helmet", lv: 1, coin: 20, name: "도깨비불 헬멧", a: "#10151f", b: "#0f49ad", c: "#2f8ff0", d: "#a5ecff", star: 1, col: "#152238" },
    { id: "flamesuit", slot: "suit", lv: 1, coin: 35, name: "도깨비불 군복", a: "#10151f", b: "#0f49ad", c: "#2f8ff0", d: "#a5ecff", star: 1, fx: "flame" },
    { id: "holohelm", slot: "helmet", lv: 1, coin: 20, name: "홀로그램 헬멧", a: "#3a3f58", b: "#8f7bff", c: "#59d6d2", d: "#ff9ad0", star: 1, col: "#565a7a" },
    { id: "holosuit", slot: "suit", lv: 1, coin: 40, name: "홀로그램 군복", a: "#262a3a", b: "#8f7bff", c: "#59d6d2", d: "#ff9ad0", star: 1, fx: "holo" },
    { id: "whitehelm", slot: "helmet", lv: 18, name: "흰 헬멧", col: "#d5dade" },
    { id: "snowhelm", slot: "helmet", lv: 19, name: "설원 헬멧", a: "#aab4bf", b: "#5f6b78", c: "#dfe5ea", col: "#aab4bf" },
    { id: "snow", slot: "suit", lv: 20, name: "설원 군복", a: "#aab4bf", b: "#5f6b78", c: "#dfe5ea", star: 1, tex: "snow", tile: 0.62 },
    { id: "dancheonggun", slot: "gun", lv: 21, name: "단청", a: "#2c7a64", b: "#c83b2b", c: "#e6b432", d: "#ece8dc", col: "#2c7a64", amt: 0.95, star: 1, tex: "dan" },
    { id: "silver", slot: "suit", lv: 22, name: "은빛 군복", a: "#5c6570", b: "#2f363f", c: "#b4bfcb", d: "#1b2027", star: 1, tex: "silver", tile: 0.5, glint: 0.9, th: [0.16, 0.42] },
    { id: "danhelm", slot: "helmet", lv: 22, name: "단청 헬멧", a: "#214238", b: "#1d3f8f", c: "#e6b432", d: "#c83b2b", star: 1, col: "#214238" },   // 12/27 BK '헬멧, 군복을 단청, 도깨비불, 홀로그램, 자개, 불씨숯 세트를 만들어줘': 같은 이름의 총 무늬와 한 벌
    { id: "goldgun", slot: "gun", lv: 24, name: "금 도금", a: "#d8a836", b: "#785615", c: "#ffe384", d: "#473108", col: "#d9a62e", amt: 1, metal: 1, star: 1, tex: "engrave", tile: 0.95 },
    { id: "jagaehelm", slot: "helmet", lv: 24, name: "자개 헬멧", a: "#121316", b: "#1d2228", c: "#6ae6d2", d: "#c986f2", star: 1, col: "#1d2326" },
    { id: "tiger", slot: "suit", lv: 25, name: "호랑이 군복", a: "#d48430", b: "#261c16", c: "#f2ba6d", d: "#5c3416", star: 1, tex: "tiger", tile: 0.6 },
    { id: "tigerhelm", slot: "helmet", lv: 25, name: "호랑이 헬멧", a: "#d48430", b: "#261c16", c: "#f2ba6d", d: "#5c3416", star: 1, col: "#d48430" },
    { id: "jagaegun", slot: "gun", lv: 26, name: "자개 (나전)", a: "#121316", b: "#1d2228", c: "#6ae6d2", d: "#c986f2", col: "#182428", amt: 0.96, star: 1, tex: "engrave", tile: 0.95, fin: "jagae" },
    { id: "jagaesuit", slot: "suit", lv: 26, name: "자개 군복", a: "#14161b", b: "#1d2228", c: "#6ae6d2", d: "#c986f2", star: 1, tex: "engrave", fx: "jagae" },
    { id: "ace", slot: "tag", lv: 27, name: "에잇섬 고수", col: "#ffc93c" },
    { id: "goldrimhelm", slot: "helmet", lv: 27, name: "금테 헬멧", a: "#262a2e", b: "#16191c", c: "#e6be58", d: "#8a681c", star: 1, col: "#262a2e" },
    { id: "gold", slot: "suit", lv: 28, name: "황금 군복", a: "#94691a", b: "#45300a", c: "#e0b84e", d: "#241805", star: 1, tex: "gold", tile: 0.56, glint: 1, th: [0.09, 0.3] },
    { id: "emberhelm", slot: "helmet", lv: 28, name: "불씨 숯 헬멧", a: "#1c1a19", b: "#0f0e0d", c: "#ff6a1a", d: "#ffb838", star: 1, col: "#2a211c" },
    { id: "tigergun", slot: "gun", lv: 29, name: "호랑이 무늬", a: "#d6842c", b: "#241912", c: "#f4bc6c", d: "#5a3214", col: "#d6842c", amt: 0.94, star: 1, tex: "tiger" },
    { id: "dragonhelm", slot: "helmet", lv: 29, name: "용비늘 헬멧", a: "#2b5e4e", b: "#132924", c: "#d9b04a", d: "#0c1b18", star: 1, col: "#2b5e4e" },
    { id: "sunset", slot: "suit", lv: 30, name: "노을 군복", a: "#b4552e", b: "#5a2418", c: "#eb9a58", d: "#2e1610", star: 1, tex: "sunset", tile: 0.95 },
    { id: "dragon", slot: "suit", lv: 30, name: "용비늘 군복", a: "#2b5e4e", b: "#132924", c: "#d9b04a", d: "#0c1b18", star: 1, tex: "scale", tile: 0.5, glint: 0.6, th: [0.14, 0.4] },
    { id: "embergun", slot: "gun", lv: 30, name: "불씨 숯", a: "#1c1a19", b: "#0f0e0d", c: "#ff6a1a", d: "#ffb838", col: "#261a14", amt: 0.95, star: 1, tex: "ember", tile: 0.8, fin: "ember" },
    { id: "embersuit", slot: "suit", lv: 30, name: "불씨 숯 군복", a: "#35322f", b: "#0d0b0a", c: "#ff6a1a", d: "#ffb838", star: 1, tex: "ember", tile: 0.42, fx: "ember" },
    // 던지는 무기 무늬(12/27 BK '섬광 수류탄 연막에도 스킨을'): 수류탄·연막탄·섬광탄 껍데기 셋에 같이 입힘. 연기 색·섬광 세기는 모두 같음(공정)
    { id: "sandnade", slot: "nade", lv: 5, name: "모래결 투척물", a: "#b39a6c", b: "#6c5737", c: "#d1ba8a", col: "#a48c61", tex: "sand" },
    { id: "palmnade", slot: "nade", lv: 10, name: "야자잎 투척물", a: "#5f7547", b: "#2f5f58", c: "#c4b27c", col: "#5f7547", tex: "palm" },
    { id: "wavenade", slot: "nade", lv: 15, name: "물결 투척물", a: "#2fa39a", b: "#155e5a", c: "#7fd6c8", col: "#2fa39a", tex: "wave" },
    { id: "dannade", slot: "nade", lv: 20, name: "단청 투척물", a: "#2c7a64", b: "#c83b2b", c: "#e6b432", col: "#2c7a64", star: 1, tex: "dan" },
    { id: "tigernade", slot: "nade", lv: 25, name: "호랑이 투척물", a: "#d6842c", b: "#241912", c: "#f4bc6c", col: "#d6842c", star: 1, tex: "tiger" },
    { id: "goldnade", slot: "nade", lv: 28, name: "금넝쿨 투척물", a: "#593f1a", b: "#2a1c08", c: "#e0b84e", col: "#c99a2f", star: 1, tex: "gold", fin: "gold" },
    { id: "pearlnade", slot: "nade", lv: 1, coin: 20, name: "자개 투척물", a: "#121316", b: "#1d2228", c: "#6ae6d2", col: "#6ae6d2", star: 1, tex: "engrave", fin: "jagae" },
    { id: "embernade", slot: "nade", lv: 1, coin: 20, name: "불씨 투척물", a: "#1c1a19", b: "#0f0e0d", c: "#ff6a1a", col: "#ff6a1a", star: 1, tex: "ember", fin: "ember" },
    // 캐릭터(12/31 BK '캐릭터 2개'): 레벨·코인 없이 누구나. from(ms)을 적으면 그때 저절로 열림. 둘 다 바로 엶(1/1 BK '정비공도 올려 바로')
    { id: "fisher", slot: "char", lv: 1, name: "어부", col: "#a5811c", desc: "노란 우비와 고무장화" },
    { id: "mechanic", slot: "char", lv: 1, name: "정비공", col: "#8a4a2a", desc: "멜빵바지와 고글 털모자" },
    { id: "legend", slot: "tag", lv: 30, name: "섬의 전설", col: "#ff8a5c", star: 1 },
  ];
  const BY_ID = {}; for (const it of ITEMS) BY_ID[it.id] = it;

  // ───────── 코인(12/26 BK '코인으로 살 수 있게'): 5락실 출석·미션 코인과 같은 지갑(nr_bonus.coins, 상한 199). 돈으로는 못 삼 ─────────
  // 새 총 = 팀전·결투를 '그 총으로 시작할 권리'. 섬과 사격장에서는 누구나 주워 씀. 세기는 똑같음
  const GUN_COIN = { marksman: 25, lmg: 25, autopistol: 15, twin: 15, bow: 15 }, COIN_MAX = 199, OWN = "g:eightsome:";
  const LV_COIN = n => (n > MAX_LV ? 5 : n === MAX_LV ? 10 : n % 5 ? 2 : 5), STAR_XP = 4000;   // 레벨마다 2, 5의 배수 5, 30레벨 10, 그 뒤 별 하나에 5
  const starsOf = xp => (xp < CUM[MAX_LV] ? 0 : Math.min(999, Math.floor((xp - CUM[MAX_LV]) / STAR_XP)));
  const GK = [[15, "손에 익음"], [60, "능숙"], [180, "명수"], [450, "달인"]];   // 총별 처치 수 → 숙련 단계(총에 매다는 매듭 장식 빛깔)
  const gkRank = n => { let r = 0; while (r < GK.length && n >= GK[r][0]) r++; return r; };
  const bag = () => { const o = rd(NR); if (o && typeof o === "object" && !Array.isArray(o)) return o; try { return localStorage.getItem(NR) ? null : {}; } catch (e) { return null; } };   // 읽히지 않는 꾸러미는 null(건드리지 않음)
  const putBag = o => { localStorage.setItem(NR, JSON.stringify(o)); try { if (parent !== window) { parent.dispatchEvent(new Event("bonus-save")); if (parent.Bonus && parent.Bonus.render) parent.Bonus.render(); } } catch (e) {} };
  const coins = () => { const o = bag(); return o ? num(+o.coins, 0, COIN_MAX) : 0; };
  const owns = k => { const o = bag(); return !!(o && o.own && o.own[OWN + k]); };
  // 개발자·테스터는 코인 없이(1/1 BK '개발자는 코인 제약없이 사용 테스터도 코인제약없이'): 확인은 사이트 공용 /js/tester.js 가 서버에 물음(테스터로 지정한 프로필 · 관리자 로그인한 기기).
  //   확인된 것을 기기에 적어 둠: 켤 때마다 답이 오기 전에 입던 옷이 벗겨지지 않게. 프로필이나 개발자 표가 바뀌면 안 믿고, 서버가 '아님'이라고 하면 지움(못 물어본 것은 그대로). 지갑과 산 표시는 안 건드림
  const PASS = "isle_free", ls = k => { try { return localStorage.getItem(k) || ""; } catch (e) { return ""; } };
  const passId = () => { const c = ls("nr_pcode"), d = ls("nr_dev"); if (!c && !d) return ""; let h = 2166136261; for (const x of c + "|" + d) h = Math.imul(h ^ x.charCodeAt(0), 16777619); return (h >>> 0).toString(36); };   // 복구 코드를 또 적지 않게 해시만
  const free = () => { const v = ls(PASS); return !!v && v === passId(); };
  const bagEq = () => { const i = (bag() || {}).isle, e = i && i.eq; return e && typeof e === "object" ? { ...e } : {}; };
  let wasFree = null;   // 마지막으로 화면에 알린 자격
  function settle(eq0) {   // 처음 확인됨: 다른 기기에서 입던 코인 꾸미기를 프로필(eq0)에서 되살림 · 아님: 못 쓰게 된 것만 벗음. 바뀐 것은 바로 적음(안 적으면 다음 load 때 빈 것이 이김)
    const now = free(), p = get(); let ch = 0;
    for (const [s] of SLOTS) { const it = BY_ID[now && !p.eq[s] && eq0 ? eq0[s] : p.eq[s]]; if (!it || it.slot !== s) continue; const ok = isOpen(it, p.xp); if (now ? ok && !p.eq[s] : !ok) { p.eq[s] = now ? it.id : null; ch = 1; } }
    if (ch) save();
    if (ch || now !== wasFree) { wasFree = now; fire(); const ov = $("equip"); if (ov && !ov.classList.contains("hidden")) paintEquip(); }
    return now;
  }
  async function checkPass(again) {
    const id = passId(), had = free(), eq0 = bagEq(); if (wasFree == null) wasFree = had;
    if (!id) { if (ls(PASS)) try { localStorage.removeItem(PASS); } catch (e) {} return settle(); }
    let ok = false;
    try { if (!window.nrTester) await new Promise((y, n) => { const s = document.createElement("script"); s.src = "/js/tester.js"; s.onload = y; s.onerror = n; document.head.appendChild(s); }); ok = !!(await window.nrTester()); } catch (e) { return settle(); }
    const c = ls("nr_tester").split("|"), mine = c[1] === ls("nr_pcode");   // 묻는 사이 프로필이 바뀌면 앞사람 답이 올 수 있음 → 한 번 더 물음
    if (id !== passId() || (c[0] && !mine)) { if (!again) return checkPass(1); if (id !== passId() || ok) return settle(); }
    try { if (ok) localStorage.setItem(PASS, id); else if (mine && c[3] === "0") localStorage.removeItem(PASS); } catch (e) {}
    return settle(had ? null : eq0);
  }
  const ownsGun = w => !GUN_COIN[w] || free() || owns("gun:" + w);
  const isOpen = (it, xp) => owns("skin:" + it.id) || (it.coin ? free() : !(it.from > nowMs()) && it.lv <= levelOf(xp == null ? get().xp : xp));   // 산 것·관리자가 준 것(12/27 BK '테스터에게 줄 수 있게') 또는 레벨로 열린 것
  function buy(kind, id) {   // 값 빼기와 산 표시를 한 번에 적음(하나만 남는 일이 없게). 돌려줌: "ok" · "have" · "poor" · "err"
    const p = kind === "gun" ? GUN_COIN[id] : (BY_ID[id] || {}).coin; if (!p) return "err";
    try {
      const o = bag(); if (!o) return "err"; const k = OWN + kind + ":" + id, own = o.own && typeof o.own === "object" ? o.own : {}, c = num(+o.coins, 0, COIN_MAX);
      if (own[k] || free()) return "have"; if (c < p) return "poor";
      o.own = { ...own, [k]: 1 }; o.coins = c - p; putBag(o); return "ok";
    } catch (e) { return "err"; }
  }
  // 레벨 보상 코인: 어디까지 줬는지 P.cl 에 적음. 상한(199)에 안 들어가는 것은 다음에 줌. 코인과 cl 을 같은 저장으로 적어 두 번 주거나 빠지지 않음
  function payLevels() {
    const p = P, top = levelOf(p.xp) + starsOf(p.xp); let cl = Math.max(1, p.cl | 0), got = 0;
    if (cl >= top) return 0;
    try {
      const o = bag(); if (!o) return 0; let c = num(+o.coins, 0, COIN_MAX);
      while (cl < top && c + LV_COIN(cl + 1) <= COIN_MAX) { cl++; c += LV_COIN(cl); got += LV_COIN(cl); }
      if (!got) return 0;
      p.cl = cl; o.coins = c; o.isle = toIsle(p); putBag(o); return got;
    } catch (e) { return 0; }
  }

  // ───────── 봇 단계(12/27 BK '1번 해줘'): 새내기 → 보통 → 고수 ─────────
  // bl = { n 판 수, w 이긴 판, k 한 판 최다 처치 } 단계별 세 칸. 합칠 때 칸마다 큰 쪽(절대 줄지 않음). 열림은 따로 적지 않고 기록에서 셈(기록이 살면 열림도 삶)
  //  보통 = 새내기에서 한 번 이김 · 고수 = 보통에서 한 번 이김. 가만히 서서 이긴 판(처치·도움·준 피해 없음)은 이긴 판으로 안 셈
  const BOT = ["새내기", "보통", "고수"], BOT_DESC = ["봇이 늦게 쏘고 덜 아파요", "봇이 제대로 싸워요", "봇이 빨리, 정확히 쏴요"], BOT_GO = ["새내기로 하기", "보통으로 하기", "고수로 하기"], BOT_G = [1, 5, 20], BOT_GN = ["", "구리", "은", "금"], BL_KEY = "isleBotLv", BL_BAK = "isleBl";
  const blank = () => ({ n: [0, 0, 0], w: [0, 0, 0], k: [0, 0, 0] });
  const blSane = o => { const r = blank(); if (o && typeof o === "object") for (const c of ["n", "w", "k"]) if (Array.isArray(o[c])) for (let i = 0; i < 3; i++) r[c][i] = num(o[c][i], 0, c === "k" ? 99 : 1e6); return r; };
  const blMax = (a, b) => { a = blSane(a); b = blSane(b); for (const c of ["n", "w", "k"]) for (let i = 0; i < 3; i++) a[c][i] = Math.max(a[c][i], b[c][i]); return a; };
  const blAny = b => b.n[0] + b.n[1] + b.n[2] + b.w[0] + b.w[1] + b.w[2] > 0;
  const botGrade = w => { let g = 0; while (g < 3 && w >= BOT_G[g]) g++; return g; };   // 이긴 판 1 구리 · 5 은 · 20 금
  //  (단계 기록에 없는 판이 있으면 = 이 기능 전부터 했거나 오늘의 섬·같이 하기로 이미 보통 봇과 겨뤄 본 사람 → 한 번도 못 이겼어도 보통이 열려 있음)
  const botOpen = (l, p) => { p = p || get(); const b = p.bl, won = b.w[1] > 0 || b.w[2] > 0; return l <= 0 || won || l === 1 && (b.w[0] > 0 || p.n > b.n[0] + b.n[1] + b.n[2]); };
  function botPick(set) {   // 고른 단계(고른 적 없으면 열린 것 가운데 보통까지). 잠긴 것은 못 고름
    if (set != null) { if (!botOpen(set)) return botPick(); try { localStorage.setItem(BL_KEY, String(set)); } catch (e) {} return set; }
    let v = null; try { v = localStorage.getItem(BL_KEY); } catch (e) {}
    v = /^[012]$/.test(v || "") ? +v : botOpen(1) ? 1 : 0; while (v > 0 && !botOpen(v)) v--; return v;
  }
  // 휘장 그림: 방패 안 물결 1·2·3줄(단계), 테와 물결 빛 = 구리·은·금. 아직 못 이겼으면 빈 테두리, 잠긴 단계는 자물쇠
  const MD_C = [null, ["#f0c19a", "#a8683c", "#4a2712"], ["#f4f7f9", "#97a5b0", "#36424b"], ["#ffe9ae", "#cf9a2e", "#573a08"]];
  let mdN = 0;
  function botMedal(l, g, lock, cls) {
    const S0 = "M12 1.6 21 4.4V13.2C21 19.6 17 24 12 26.4 7 24 3 19.6 3 13.2V4.4Z", y = [[14], [11, 16.4], [8.8, 13.6, 18.4]][l], w = l === 2 ? 1.7 : 2, C = MD_C[g], id = "md" + ++mdN;
    const wave = c => y.map(v => { const h = v > 17 ? 4.2 : 5.6; return `<path d="M${12 - h} ${v}q${h / 4}-2.6 ${h / 2} 0t${h / 2} 0 ${h / 2} 0 ${h / 2} 0" fill="none" stroke="${c}" stroke-width="${w}" stroke-linecap="round"/>`; }).join("");
    const body = lock ? `<path d="${S0}" fill="rgba(8,15,18,.45)" stroke="currentColor" stroke-width="1.4"/><rect x="7.6" y="12" width="8.800" height="7" rx="1" fill="none" stroke="currentColor" stroke-width="1.5"/><path d="M9.300 12V9.700a2.700 2.700 0 0 1 5.400 0V12" fill="none" stroke="currentColor" stroke-width="1.5"/>`
      : C ? `<defs><linearGradient id="${id}" x1="0" y1="0" x2=".7" y2="1"><stop offset="0" stop-color="${C[0]}"/><stop offset=".55" stop-color="${C[1]}"/><stop offset="1" stop-color="${C[2]}"/></linearGradient></defs><path d="${S0}" fill="url(#${id})" stroke="${C[2]}" stroke-width="1"/><path d="M12 3.700 19 5.900V13.200C19 18.400 16 22 12 24.100 8 22 5 18.400 5 13.200V5.900Z" fill="none" stroke="${C[0]}" stroke-opacity=".75" stroke-width=".8"/>${wave(C[2])}`
      : `<path d="${S0}" fill="rgba(8,15,18,.45)" stroke="currentColor" stroke-width="1.4"/>${wave("currentColor")}`;
    return `<svg class="md${cls ? " " + cls : ""}" viewBox="0 0 24 28" width="24" height="28" aria-hidden="true">${body}</svg>`;
  }

  // ───────── 저장(망가져도 버팀) ─────────
  const today = () => { const d = new Date(Date.now() + 9 * 3600e3); return d.getUTCFullYear() * 10000 + (d.getUTCMonth() + 1) * 100 + d.getUTCDate(); };   // 오늘의 섬과 같은 한국 날짜
  const num = (v, lo, hi) => (typeof v === "number" && isFinite(v) ? Math.max(lo, Math.min(hi, Math.floor(v))) : lo);
  function fresh() { return { v: VERSION, xp: 0, eq: { suit: null, helmet: null, gun: null, tag: null }, streak: 0, top3: 0, day: 0, dayWin: 0, n: 0, w: 0, t: 0, ft: 0, gk: {}, cl: 0, bl: blank() }; }
  // 첫 물때 배지(12/21 BK 랭킹 1단계): 공개 첫 2주(2026-12-24 18:00 ~ 2027-01-07 23:59 한국 시간, 12/22 BK '12/24 저녁에 오픈')에 어느 방식이든 한 판을 끝낸 사람 → 영구 표시 ft=1.
  //  겉표시뿐(능력·경험치와 무관). 한 번 붙으면 합치기(merge·서버 mergeIsle·사이트 MI)에서 절대 안 떨어짐.
  const FT_FROM = Date.UTC(2026, 11, 24, 9), FT_TO = Date.UTC(2027, 0, 7, 15);   // 한국 시간 = UTC+9
  const inFirstTide = ms => ms >= FT_FROM && ms < FT_TO;
  // 시험용 시각 ?now=2026-12-26T12:00(한국 시간): ?seed= 시험 주소나 localhost 에서만 받음. 배지 판정에만 쓰고, 순위 기록(island-daily.js)은 늘 진짜 시계
  function nowMs() {
    try {
      const q = new URLSearchParams(location.search), n = q.get("now");
      if (n && (q.get("seed") || /^(localhost|127\.)/.test(location.hostname))) { const t = Date.parse(/(z|[+-]\d\d:?\d\d)$/i.test(n) ? n : n + "+09:00"); if (isFinite(t)) return t; }
    } catch (e) {}
    return Date.now();
  }
  // 레벨 휘장(12/22 BK '레벨 표시로 먼저 쓰기'): 갯벌 → 모래톱 → 방파제 → 등대 → 섬지기. 그림 = tex/ui/rank1~5.webp. 실력 등급(3단계)이 나오면 그때 다시 정함
  const RANKS = [[1, "갯벌"], [5, "모래톱"], [12, "방파제"], [20, "등대"], [30, "섬지기"]];
  function rankOf(lv) { let i = 0; while (i + 1 < RANKS.length && lv >= RANKS[i + 1][0]) i++; return { n: i + 1, name: RANKS[i][1], img: `tex/ui/rank${i + 1}.webp`, next: RANKS[i + 1] || null }; }
  const rankImg = (lv, cls) => { const R = rankOf(lv); return `<img class="rk${cls ? " " + cls : ""}" src="${R.img}" width="31" height="40" alt="${R.name} 휘장" title="${R.name}${R.next ? ` · 다음 ${R.next[1]} Lv ${R.next[0]}` : ""}">`; };
  const FT_MARK = '<img class="ftm" src="tex/ui/ft.webp" width="35" height="40" alt="첫 물때" title="첫 물때: 공개 첫 2주(12/24~1/7)에 함께한 사람">';
  // 기록 지키기(BK 12/15 '데이터가 날아가면 게임과 사이트는 망하는겁니다'): 세 곳에 둠
  //  ① isleProg(게임 쪽 저장) ② nr_bonus.isle(5락실 프로필 꾸러미 → 프로필이 있으면 서버로 동기화) ③ isleProgBak(최근 3개 사본)
  //  읽을 때는 셋을 합치고(경험치·1위·판 수는 큰 쪽, 꾸미기는 나중 것), 쓸 때도 경험치는 절대 줄이지 않음. 서버 profile.js mergeIsle 과 같은 규칙.
  const BAK = "isleProgBak", NR = "nr_bonus", DUEL_HIST = "isleDuelHist";
  function duelHist() { const a = rd(DUEL_HIST); return Array.isArray(a) ? a : []; }
  function recordDuel(m) {
    try {
      const h = duelHist();
      const d = new Date(), pad = n => String(n).padStart(2, "0");
      h.push({
        mode: m.mode === "duel2" || m.mode === "tide4" ? m.mode : "duel1",
        win: !!m.win,
        score: `${m.duelWins | 0}:${m.duelOpp | 0}`,
        device: m.dev === "phone" ? "phone" : "pc",
        date: `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`,
      });
      localStorage.setItem(DUEL_HIST, JSON.stringify(h.slice(-50)));
    } catch (e) {}
  }
  let P = null, Ppc = "";   // Ppc = P 를 읽을 때의 프로필 코드
  function sane(o) {   // 아무 값 → 깨끗한 P(모르는 것은 0)
    const p = fresh(); if (!o || typeof o !== "object") return p;
    p.xp = num(o.xp, 0, 5000000); p.streak = num(o.streak, 0, 9999); p.top3 = num(o.top3, 0, 9999); p.day = num(o.day, 0, 99991231); p.dayWin = num(o.dayWin, 0, 1); p.n = num(o.n, 0, 1e6); p.w = num(o.w, 0, 1e6); p.t = num(o.t, 0, 9e12); p.ft = o.ft ? 1 : 0; p.cl = num(o.cl, 0, 9999);
    if (o.gk && typeof o.gk === "object") for (const k of Object.keys(o.gk).slice(0, 40)) if (/^[a-z]{2,12}$/.test(k)) { const n = num(o.gk[k], 0, 1e6); if (n) p.gk[k] = n; }
    p.bl = blSane(o.bl);
    if (o.eq && typeof o.eq === "object") for (const [s] of SLOTS) { const it = BY_ID[o.eq[s]]; if (it && it.slot === s && isOpen(it, p.xp)) p.eq[s] = it.id; }
    return p;
  }
  const toIsle = p => ({ v: VERSION, xp: p.xp, lv: levelOf(p.xp), st: p.streak, t3: p.top3, w: p.w, m: p.n, eq: Object.fromEntries(SLOTS.map(([s]) => [s, p.eq[s]]).filter(e => e[1])), d: p.day, dw: p.dayWin, t: p.t, ...(p.ft ? { ft: 1 } : {}), ...(Object.keys(p.gk).length ? { gk: { ...p.gk } } : {}), ...(p.cl ? { cl: p.cl } : {}), ...(blAny(p.bl) ? { bl: blSane(p.bl) } : {}) });
  const fromIsle = i => (i && typeof i === "object" ? sane({ xp: i.xp, streak: i.st, top3: i.t3, w: i.w, n: i.m, eq: i.eq, day: i.d, dayWin: i.dw, t: i.t, ft: i.ft, gk: i.gk, cl: i.cl, bl: i.bl }) : null);
  function merge(a, b) {   // 둘 다 P 모양
    if (!a) return b; if (!b) return a;
    const hi = b.xp > a.xp || (b.xp === a.xp && b.t >= a.t) ? b : a, nw = b.t >= a.t ? b : a;
    const o = sane({ ...hi, xp: Math.max(a.xp, b.xp), w: Math.max(a.w, b.w), n: Math.max(a.n, b.n), t: Math.max(a.t, b.t), eq: nw.eq, ft: a.ft || b.ft, cl: Math.max(a.cl | 0, b.cl | 0), bl: blMax(a.bl, b.bl), gk: Object.fromEntries([...new Set([...Object.keys(a.gk || {}), ...Object.keys(b.gk || {})])].map(k => [k, Math.max((a.gk || {})[k] | 0, (b.gk || {})[k] | 0)])) });
    return o;
  }
  const myPc = () => { try { return localStorage.getItem("nr_pcode") || ""; } catch (e) { return ""; } };
  const rd = k => { try { return JSON.parse(localStorage.getItem(k) || "null"); } catch (e) { return null; } };
  function load() {
    let p = null;
    // 한 기기를 여럿이 쓰다 다른 사람 복구 코드를 불러오면, 앞 사람의 게임 쪽 저장·사본은 섞지 않음(pc = 저장할 때 프로필 코드)
    //  표 없는 옛 사본은 게임 쪽 저장이 남의 것이면 그 사람 것으로 봄
    const pc = myPc(); let main = rd(KEY); Ppc = pc;
    const foreign = !!(main && typeof main === "object" && main.pc && main.pc !== pc);
    const mine = o => !!o && typeof o === "object" && (o.pc ? o.pc === pc : !foreign);
    if (!mine(main)) main = null; if (main) p = sane(main);
    const nr = rd(NR); if (nr && nr.isle) p = merge(p, fromIsle(nr.isle));
    const bak = rd(BAK); if (Array.isArray(bak)) for (const b of bak.slice(-3)) if (mine(b)) p = merge(p, sane(b));
    P = p || fresh();
    { const o = rd(BL_BAK); if (o && typeof o === "object" && (!o.pc || o.pc === pc)) P.bl = blMax(P.bl, o.bl); }   // 단계 기록을 모르는 옛 탭이 위 세 곳을 덮어써도 남는 따로 둔 사본
    // 다른 곳(프로필 꾸러미·사본)에서 더 큰 기록을 찾았으면 게임 쪽 저장·사본에도 바로 적어 둠(다음에 그 칸이 바뀌어도 안 잃게)
    const m0 = main && typeof main === "object" ? sane(main) : null;
    if (P.xp > 0 && (!m0 || P.xp > m0.xp || P.w > m0.w || (P.ft && !m0.ft))) { try { const lv = levelOf(P.xp); localStorage.setItem(KEY, JSON.stringify({ ...P, pc: myPc(), lv, unlocked: ITEMS.filter(i => !i.coin && !(i.from > nowMs()) && i.lv <= lv).map(i => i.id) })); let b = rd(BAK); if (!Array.isArray(b)) b = []; b.push({ ...P, pc: myPc() }); localStorage.setItem(BAK, JSON.stringify(b.slice(-3))); } catch (e) {} }
    return P;
  }
  function save(snap) {
    P.t = Date.now();
    // 다른 창(사이트·다른 탭)이 그새 더 많이 쌓았으면 그것과 합침 → 절대 줄지 않음
    const nr = rd(NR); if (nr && nr.isle) { const m = merge(P, fromIsle(nr.isle)); if (m.ft) P.ft = 1; P.gk = m.gk; P.cl = m.cl; P.bl = m.bl; if (m.xp > P.xp || m.w > P.w || m.n > P.n) { const eq = P.eq; P = m; P.eq = sane({ xp: P.xp, eq }).eq; } }
    const lv = levelOf(P.xp);
    try { localStorage.setItem(KEY, JSON.stringify({ ...P, pc: myPc(), lv, unlocked: ITEMS.filter(i => !i.coin && !(i.from > nowMs()) && i.lv <= lv).map(i => i.id) })); } catch (e) {}
    if (blAny(P.bl)) try { const o = rd(BL_BAK), mine = o && typeof o === "object" && (!o.pc || o.pc === myPc()); if (mine) P.bl = blMax(P.bl, o.bl); localStorage.setItem(BL_BAK, JSON.stringify({ pc: myPc(), bl: P.bl })); } catch (e) {}
    // 5락실 프로필 꾸러미: isle 칸만 고쳐 씀(코인 등 다른 칸은 그대로). 꾸러미가 깨져 읽히지 않으면 건드리지 않음
    try { const raw = localStorage.getItem(NR); let o = raw ? JSON.parse(raw) : {}; if (o && typeof o === "object" && !Array.isArray(o)) { o.isle = toIsle(P); localStorage.setItem(NR, JSON.stringify(o)); } } catch (e) {}
    // 사이트(같은 출처의 부모 창)에 바로 알림 → Profile.sync 가 서버에 올림(결과 화면에서 곧바로 닫아도 안 놓치게)
    try { if (parent !== window) parent.dispatchEvent(new Event("bonus-save")); } catch (e) {}
    if (snap) { try { let b = rd(BAK); if (!Array.isArray(b)) b = []; b.push({ ...P, pc: myPc() }); localStorage.setItem(BAK, JSON.stringify(b.slice(-3))); } catch (e) {} }
  }
  function get() { return P && (!Ppc || Ppc === myPc()) ? P : load(); }   // 다른 탭에서 프로필을 바꿨으면 앞사람 기록을 들고 있지 않고 다시 읽는다
  function equip(slot, id) { const p = get(), it = id && BY_ID[id]; if (id && (!it || it.slot !== slot || !isOpen(it))) return false; p.eq[slot] = id || null; save(); fire(); return true; }
  // 같이 하기: 내 꾸미기를 'suit.helmet.gun.tag' 짧은 글로. 받은 글은 아는 id 만 남김(레벨은 남의 기기라 못 봄 · 겉모습뿐이라 괜찮음)
  function cosCode() { const e = get().eq; return SLOTS.map(([s]) => e[s] || "").join("."); }
  function parseCos(str) { const out = {}; if (typeof str !== "string" || str.length > 80) return out; const a = str.split("."); SLOTS.forEach(([s], i) => { const it = BY_ID[a[i]]; if (it && it.slot === s) out[s] = it; }); return out; }
  function myCos() { const e = get().eq, out = {}; for (const [s] of SLOTS) if (e[s]) out[s] = BY_ID[e[s]]; return out; }
  const listeners = []; function fire() { for (const f of listeners) try { f(myCos()); } catch (e) {} }

  // ───────── 판 끝 정산 ─────────
  function award(m0) {
    const p = load(), d = today(), pick0 = botPick();   // 다른 창에서 바뀐 것까지 다시 읽고 시작
    if (p.day !== d) { p.day = d; p.dayWin = 0; }
    const m = Object.assign({ surv: 0, place: 8, places: 8, win: false, kills: 0, assists: 0, revives: 0, dmg: 0 }, m0);
    m.surv = Math.max(0, Math.min(3600, +m.surv || 0)); m.place = Math.max(1, Math.min(m.places, m.place | 0 || m.places));
    const upper = m.win || m.place <= Math.max(1, Math.ceil(m.places * 3 / 8));
    m.streak = m.win ? p.streak + 1 : 0; m.top3 = upper ? p.top3 + 1 : 0; m.firstWinToday = m.win && !p.dayWin;
    const lines = []; let base = 0, pct = 0, bonus = 0;
    for (const r of XP_RULES) {
      const v = Math.max(0, Math.min(r.cap, Math.round(r.calc(m) || 0))); if (!v) continue;
      const label = typeof r.label === "function" ? r.label(m) : r.label;
      if (r.kind === "add") { base += v; lines.push({ id: r.id, label, v }); }
      else if (r.kind === "mult") { pct += v; lines.push({ id: r.id, label, pct: v }); }
      else { bonus += v; lines.push({ id: r.id, label, v, bonus: 1 }); }
    }
    const capped = base > BASE_CAP; if (capped) lines.push({ id: "cap", label: "한 판 최대", v: BASE_CAP - base }); base = Math.min(BASE_CAP, base);
    let total = Math.min(MATCH_CAP, Math.round(base * (1 + pct / 100)));
    { let left = total - base; const P = lines.filter(l => l.pct); P.forEach((l, i) => { l.v = i === P.length - 1 ? left : Math.min(left, Math.round((total - base) * l.pct / pct)); left -= l.v; }); }   // 줄마다의 수를 더하면 늘 합계와 같게(한 판 최대치에 걸리면 줄어든 만큼도 한 줄로)
    total += bonus;
    const before = p.xp, lv0 = levelOf(before);
    p.xp = before + total; p.streak = m.streak; p.top3 = m.top3; p.n++; if (m.win) p.w++; if (m.firstWinToday) p.dayWin = 1;
    const ftNew = !p.ft && inFirstTide(nowMs()); if (ftNew) p.ft = 1;   // 첫 물때: 기간 안에 끝낸 첫 판
    const lv1 = levelOf(p.xp), st0 = starsOf(before), st1 = starsOf(p.xp), gkUp = [];
    if (m.gk) for (const w of Object.keys(m.gk)) { const n = Math.max(0, Math.min(60, m.gk[w] | 0)); if (!n || !/^[a-z]{2,12}$/.test(w)) continue; const a = p.gk[w] | 0, r = gkRank(a + n); p.gk[w] = a + n; if (r > gkRank(a)) gkUp.push([w, r]); }
    // 봇 단계 기록: 혼자 하는 보통 판만(m.lv 가 있을 때). 오늘의 섬·같이 하기·사격장은 안 들어감
    let bl = null;
    if (m.lv === 0 || m.lv === 1 || m.lv === 2) {
      const l = m.lv, b = p.bl, before = { ...p, n: p.n - 1 }, o0 = [botOpen(1, before), botOpen(2, before)], w0 = b.w[l], k = Math.max(0, Math.min(99, m.kills | 0)), kBest = k > b.k[l] && b.n[l] > 0;
      b.n[l]++; if (m.win && (k > 0 || m.assists > 0 || m.dmg > 0)) b.w[l]++; if (k > b.k[l]) b.k[l] = k;
      const open = !o0[1] && botOpen(2, p) ? 2 : !o0[0] && botOpen(1, p) ? 1 : 0;   // 친구 도전장으로 한 단계를 건너뛰어 이겨도 알림
      if (open) { let v = null; try { v = localStorage.getItem(BL_KEY); } catch (e) {} if (v == null) botPick(pick0); }   // 새로 열려도 말없이 어려워지지 않게: 고른 적 없으면 지금 단계에 머무름
      bl = { l, n: b.n[l], w: b.w[l], k: b.k[l], kBest, g0: botGrade(w0), g1: botGrade(b.w[l]), open };
    }
    save(true); const coin = payLevels(); if (coin) save(true);
    if (m.duel) recordDuel(m);
    return { lines, total, capped, before, after: p.xp, lv0, lv1, streak: m.streak, st0, st1, gkUp, coin, bl, unlocked: ITEMS.filter(i => !i.coin && i.lv > lv0 && i.lv <= lv1), ft: !!P.ft, ftNew };
  }
  function addXp(n) { const p = load(), lv0 = levelOf(p.xp); p.xp = Math.max(0, p.xp + Math.max(0, n | 0)); save(true); payLevels(); badge(); return { xp: p.xp, lv0, lv: levelOf(p.xp) }; }   // 시험용: 더하기만(빼기 없음)

  // ───────── 화면: 시작 화면 배지 ─────────
  const badgeCbs = [];
  function badge() {
    for (const f of badgeCbs) try { f(); } catch (e) {}
    const st = $("start"); if (!st) return;
    let b = $("prog-badge");
    if (!b) {
      b = document.createElement("button"); b.id = "prog-badge"; b.type = "button";
      ($("s-prof") || st).appendChild(b);
      b.addEventListener("click", e => { e.stopPropagation(); e.target.closest(".eqw") ? openEquip("wpn") : openEquip(); });
      setTimeout(loadEqt, 1500);   // 꾸미기를 누르기 전에 칸 그림을 미리 받아 둠
    }
    keepBtn(b);
    const p = get(), I = lvInfo(p.xp), t = p.eq.tag && BY_ID[p.eq.tag];
    b.innerHTML = `${rankImg(I.lv)}<span class="lv">Lv ${I.lv}</span>${p.ft ? FT_MARK : ""}<span class="pb"><i style="width:${(I.k * 100).toFixed(1)}%"></i></span><span class="nx">${I.lv >= MAX_LV ? (starsOf(p.xp) ? `★ ${starsOf(p.xp)}` : "최고 레벨") : `${I.cur}/${I.need}`}</span>${t ? `<span class="ti" style="color:${t.col}">${esc(t.name)}</span>` : ""}<span class="eqb eqw">무기</span><span class="eqb">꾸미기</span>`;
  }

  // ───────── 화면: 병사 등록·기록 지키기(화면은 island-id.js. 저장하는 곳은 5락실 프로필 = 별명 + 복구 코드) ─────────
  function keepBtn(after) {
    let k = $("prog-keep");
    if (!k) { k = document.createElement("button"); k.id = "prog-keep"; k.type = "button"; after.insertAdjacentElement("afterend", k); k.addEventListener("click", e => { e.stopPropagation(); openKeep(); }); }
    if (window.ISLE_ID) window.ISLE_ID.paintKeep(); else k.textContent = "병사 등록 · 기록 지키기";
  }
  // 등록·복구 코드·불러오기 화면은 island-id.js(12/24). 그 파일을 못 받았으면 5락실 프로필 페이지로
  function openKeep() { if (window.ISLE_ID) return window.ISLE_ID.open(); try { (window.top || window).location.href = "/profile"; } catch (er) { location.href = "/profile"; } }

  // ───────── 화면: 꾸미기(12/17 BK '캐릭터 모양으로 예쁘게': 진짜 병사 3D 미리보기 + 칸마다 실제 그림) ─────────
  // island.js 의 window.__islePreview 가 있으면 본 렌더러로 병사·총을 그림(판과 같은 무늬 셰이더). 없거나 준비 전이면 예전 2D 그림·색 점.
  function swatch(it) {
    if (!it) return "background:#4f5a36";
    if (it.slot === "suit" || (it.slot === "helmet" && it.a && it.b)) return `background:radial-gradient(circle at 25% 30%, ${it.b} 0 18%, transparent 19%),radial-gradient(circle at 70% 65%, ${it.b} 0 20%, transparent 21%),radial-gradient(circle at 70% 20%, ${it.c} 0 12%, transparent 13%),radial-gradient(circle at 30% 80%, ${it.c} 0 11%, transparent 12%),${it.a}`;
    if (it.slot === "gun" || it.slot === "nade") return it.a && it.b ? `background:linear-gradient(135deg, ${it.a} 0%, ${it.c || it.a} 45%, ${it.b} 100%)` : `background:linear-gradient(160deg, ${it.col}, #2b2d2f 140%)`;
    return `background:${it.col}`;
  }
  // ── '무기' 칸(12/26): 팀전·결투를 시작할 총 고르기 + 코인으로 새 총 열기 ──
  const COIN_SVG = '<svg class="coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9.500" fill="#e8b64a" stroke="#8a5f16" stroke-width="1.800"/><rect x="9" y="9" width="6" height="6" fill="none" stroke="#8a5f16" stroke-width="1.800"/></svg>';
  const SIM = () => window.ISLE_SIM, core = () => window.__isleCore, wpns = () => { const S = SIM(); return S && S.LOAD_P ? [...S.LOAD_P, ...S.LOAD_S] : []; };
  const loadNow = () => { const c = core(); return (c && c.loadCode ? c.loadCode() : "rifle.pistol").split("."); };
  let eqWpn = null, eqMsg = "", eqScroll = false, eqSec = false;   // eqSec = 무기 창에서 보조무기 칸(1/1 BK '무기 설정을 꾸미기에서 하는 이유가 뭔지? … 보조무기 설정이 안되는것 같아': 무기 창을 꾸미기에서 떼고, 주무기·보조무기 칸을 나누고, 한 번 누르면 정해짐)
  // 막대 네 개(0~1). 값은 판 계산 표(island-sim.js WEAPONS)에서 바로 읽어 늘 게임과 같음. 12/27 이동 = 총 무게가 걸음 빠르기에 거는 값(heft), 장탄수는 이름 옆 글자로
  function gunBars(w) {
    const W = SIM().WEAPONS[w], pel = W.pellets || 1, rpm = W.mag <= 2 ? W.mag * 60 / ((W.mag - 1) * 60 / W.rpm + W.reload) : W.rpm, c1 = v => Math.max(0.05, Math.min(1, v)), mv = ["이동", c1((SIM().heft(W) - 0.8) / 0.3)];
    if (W.melee) return [["한 방", c1(W.dmg / 110)], ["빠르기", c1(W.rpm / 900)], mv, ["소리 작기", 0.8]];
    return [["한 방", c1(W.dmg * pel / 110)], ["빠르기", c1(rpm / 900)], ["거리", c1(((W.fall && W.fall[0]) || W.range || 30) / 90)], mv];
  }
  let eqSlot = "suit", eqPeek = null, eq3d = false, eqThumbs = null;
  const DEF_NAME = { suit: "기본 올리브", helmet: "기본 헬멧", gun: "기본", tag: "칭호 없음", nade: "기본", char: "병사" };
  const TEX_NAME = { palm: "야자잎 그림자", reed: "마른 갈대", net: "그물 물결", rock: "젖은 바위", citrus: "귤나무 잎", sand: "바람이 그린 모래결", snow: "서리 앉은 가지", silver: "은실로 짠 학과 구름", gold: "금실로 짠 넝쿨과 모란", engrave: "손으로 새긴 넝쿨", tiger: "호랑이 털", sunset: "해 질 녘 구름", scale: "금빛 테 용비늘", wave: "겹겹 물결", dan: "단청 연꽃", ember: "숯 속 불씨", mud: "갯골 물길" };
  const FX_NAME = { dan: "단에 두른 머리초와 등의 연꽃", flame: "단에서 오르는 푸른 불길", holo: "빛 따라 색이 도는 천과 얼음 박", jagae: "검은 비단에 나전 넝쿨", ember: "단부터 타들어 가는 숯" };   // 한 벌 무늬 군복
  const HELM_NAME = { sandhelm: "가죽끈 방풍 고글", deserthelm: "마른 풀을 꽂은 천", frondhelm: "야자잎을 꽂은 천", navyhelm: "뱃밧줄 두 줄", nightseahelm: "그물 물결과 물안경", mudflathelm: "갯골 천과 갈대", whitehelm: "남색 줄무늬", snowhelm: "서리 천과 방풍 고글", tigerhelm: "호랑이 털과 놋쇠 징", goldrimhelm: "옻칠에 금넝쿨 띠", dragonhelm: "용비늘과 등지느러미", danhelm: "머리초 띠와 정수리 연꽃", flamehelm: "테에서 오르는 푸른 불길", holohelm: "깨진 얼음 박", jagaehelm: "옻칠에 귀갑 자개 띠", emberhelm: "타들어 가는 숯과 불씨" };
  const PAT_NAME = { bolt: "번쩍이는 벼락", cloudragon: "구름 속 용", holo: "빛 따라 바뀌는 박", flame: "푸른 불길" };
  const LOCK_SVG = '<svg viewBox="0 0 24 24" aria-hidden="true"><path fill="currentColor" d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5Zm-3 8V7a3 3 0 0 1 6 0v3H9Z"/></svg>';
  function drawPreview(cv) {   // 예전 2D 그림(미리보기 엔진이 없을 때만)
    const g = cv.getContext("2d"), W = cv.width, H = cv.height, c = viewCos();
    g.setTransform(W / 160, 0, 0, H / 230, 0, 0); g.clearRect(0, 0, 160, 230);
    const suit = c.suit || { a: "#5a6338", b: "#3d4427", c: "#7a7d4a" }, helm = c.helmet ? c.helmet.col : "#4c5531", gun = c.gun ? c.gun.col : "#2b2d2f";
    const cx = 80;
    const cloth = (x, y, w, h) => {
      g.save(); g.beginPath(); g.roundRect(x, y, w, h, 8); g.clip(); g.fillStyle = suit.a; g.fillRect(x, y, w, h);
      let s = 7; const rnd = () => (s = (s * 16807) % 2147483647) / 2147483647;
      for (let i = 0; i < 26; i++) { g.fillStyle = i % 3 ? suit.b : suit.c; g.beginPath(); g.ellipse(x + rnd() * w, y + rnd() * h, 5 + rnd() * 9, 3 + rnd() * 6, rnd() * 3, 0, 7); g.fill(); }
      g.restore();
    };
    cloth(cx - 34, 70, 68, 78); cloth(cx - 30, 146, 26, 70); cloth(cx + 4, 146, 26, 70); cloth(cx - 52, 74, 18, 62); cloth(cx + 34, 74, 18, 62);
    g.fillStyle = "#1c1e1b"; g.fillRect(cx - 32, 212, 28, 12); g.fillRect(cx + 4, 212, 28, 12);
    g.fillStyle = "#e9b98f"; g.beginPath(); g.arc(cx, 52, 18, 0, 7); g.fill();
    g.fillStyle = helm; g.beginPath(); g.ellipse(cx, 44, 24, 17, 0, Math.PI, 0); g.fill(); g.fillRect(cx - 26, 42, 52, 6);
    g.fillStyle = "#3fe0c5"; g.fillRect(cx - 52, 86, 18, 6); g.fillRect(cx + 34, 86, 18, 6);
    g.save(); g.translate(cx + 18, 118); g.rotate(-0.25); g.fillStyle = gun; g.fillRect(-10, -6, 70, 12); g.fillStyle = "#1d2127"; g.fillRect(56, -3, 22, 6); g.fillRect(4, 4, 9, 16); g.restore();
  }
  // 미리보기에 보일 것 = 입은 것 + (잠긴 칸을 눌러 보는 중이면) 그 하나
  function viewCos() { const c = { ...myCos() }, pk = eqPeek && BY_ID[eqPeek]; if (pk) c[pk.slot] = pk; if (eqSlot === "helmet") delete c.char;   // 헬멧은 병사가 씀(캐릭터는 제 모자) → 헬멧 칸에서는 병사로 보여 줌
    if (eqSlot === "wpn" && eqWpn) c.wpn = eqWpn; return c; }
  function thumbList() { const out = []; for (const w of wpns()) out.push({ key: "wpn:" + w, slot: "wpn", it: { id: w } }); for (const [s] of SLOTS) { if (s === "tag") continue; out.push({ key: s + ":", slot: s, it: null }); for (const it of ITEMS) if (it.slot === s) out.push({ key: s + ":" + it.id, slot: s, it }); } return out; }
  // 칸 그림(12/25 BK '꾸미기에 들어가면 군복·헬멧·총·칭호가 한동안 안 뜬다'): 열 때마다 36장을 그 자리에서 그리느라 화면 전체가 멈췄음(칭호 칸도 못 눌림).
  // 미리 찍어 둔 한 장(tex/ui/eqthumbs.webp, tools/isle_eq_thumbs.js 로 다시 만듦)에서 잘라 씀. 여기 없는 새 물건이나 그림을 못 읽은 때만 예전처럼 그 자리에서 그림.
  const EQT = { px: 240, cols: 6, src: "tex/ui/eqthumbs.webp?v=20270101_1", keys: "wpn:smg wpn:rifle wpn:carbine wpn:shotgun wpn:battle wpn:sniper wpn:marksman wpn:lmg wpn:bow wpn:pistol wpn:revolver wpn:autopistol wpn:twin wpn:oar suit: suit:desert suit:forest suit:reed suit:nightsea suit:searock suit:mudflat suit:citrus suit:dansuit suit:flamesuit suit:holosuit suit:snow suit:silver suit:tiger suit:jagaesuit suit:gold suit:sunset suit:dragon suit:embersuit helmet: helmet:sandhelm helmet:deserthelm helmet:frondhelm helmet:navyhelm helmet:nightseahelm helmet:mudflathelm helmet:flamehelm helmet:holohelm helmet:whitehelm helmet:snowhelm helmet:danhelm helmet:jagaehelm helmet:tigerhelm helmet:goldrimhelm helmet:emberhelm helmet:dragonhelm gun: gun:sandgun gun:forestgun gun:tidegun gun:silvergun gun:boltgun gun:dragongun gun:hologun gun:flamegun gun:dancheonggun gun:goldgun gun:jagaegun gun:tigergun gun:embergun nade: nade:sandnade nade:palmnade nade:wavenade nade:dannade nade:tigernade nade:goldnade nade:pearlnade nade:embernade char: char:fisher char:mechanic".split(" ") };
  let eqtImg = null, eqtSt = 0;   // 0 아직 · 1 읽는 중 · 2 됨 · 3 못 읽음
  function loadEqt() {
    if (eqtSt) return; eqtSt = 1;
    const im = new Image(); im.decoding = "async";
    im.onload = () => { eqtImg = im; eqtSt = 2; const ov = $("equip"); if (ov && !ov.classList.contains("hidden")) { fillThumbs(); if (!eqLive) drawFlat(); } };
    im.onerror = () => { eqtSt = 3; const ov = $("equip"); if (ov && !ov.classList.contains("hidden")) { if (eq3d) try3d(); paintEquip(); } };
    im.src = EQT.src;
  }
  const eqtAt = k => eqtSt === 3 ? -1 : EQT.keys.indexOf(k);
  function openEquip(slot, w) {
    loadEqt(); eqMsg = "";
    if (slot === "wpn" || eqSlot === "wpn") { eqSlot = slot === "wpn" ? "wpn" : "suit"; eqWpn = w || loadNow()[0]; eqSec = SIM().LOAD_S.includes(eqWpn); eqScroll = true; }
    let ov = $("equip");
    if (!ov) {
      ov = document.createElement("div"); ov.id = "equip"; document.body.appendChild(ov);
      ov.innerHTML = `<div class="eqc"><div class="eqstage"><canvas id="eq-prev" width="320" height="460" aria-label="병사 미리보기"></canvas><div class="eqplate"></div><div class="eqcap"></div><div class="eqhint">끌어서 돌려 보기</div></div><div class="eqside"></div></div>`;
      ov.addEventListener("click", e => {
        e.stopPropagation();
        const b = e.target.closest("button"); if (!b) { if (e.target === ov) closeEquip(); return; }
        if (b.dataset.x) return closeEquip();
        eqMsg = "";
        if (b.dataset.s) { eqSlot = b.dataset.s; eqPeek = null; return paintEquip(); }
        if (b.dataset.k2) { eqSec = b.dataset.k2 === "s"; eqWpn = loadNow()[eqSec ? 1 : 0]; eqScroll = true; return paintEquip(); }
        if (b.dataset.w) { eqWpn = b.dataset.w; const c = core(); if (ownsGun(eqWpn) && c && c.setLoad) c.setLoad(eqSec ? "s" : "p", eqWpn); return paintEquip(); }   // 쓸 수 있는 총은 한 번 눌러 바로 정함, 안 산 총은 보기만
        if (b.dataset.buy) {
          const [k, id] = b.dataset.buy.split(":"), r = buy(k, id);
          if (r === "ok" || r === "have") { if (k === "gun") { const c = core(); if (c && c.setLoad) c.setLoad(SIM().LOAD_S.includes(id) ? "s" : "p", id); eqMsg = "샀어요. 이제 팀전과 결투를 이 무기로 시작해요"; } else { eqPeek = null; const sl = (BY_ID[id] || {}).slot || "gun"; equip(sl, id); eqMsg = sl === "gun" ? "샀어요. 모든 총에 입혔어요" : "샀어요. 바로 입었어요"; } }
          else eqMsg = r === "poor" ? "코인이 모자라요" : "지금은 살 수 없어요. 잠시 뒤 다시 해 주세요";
          badge(); return paintEquip();
        }
        if (b.dataset.i != null) {
          const it = BY_ID[b.dataset.i];
          if (it && !isOpen(it)) { eqPeek = it.id; return paintEquip(); }   // 잠긴 것은 입어 보기만 · 12/19 BK: 다시 누르면 원래 옷으로 돌아가 헷갈림 → 계속 입어 봄(입는 중인 옷을 누르면 돌아감)
          eqPeek = null; equip(eqSlot, b.dataset.i || null); paintEquip(); badge();
        }
      });
      ov.addEventListener("keydown", e => { e.stopPropagation(); if (e.key === "Escape") closeEquip(); });
      addEventListener("resize", () => { if (!ov.classList.contains("hidden")) { gunPrevH(); sizePrev(); } });
    }
    ov.classList.remove("hidden"); eqPeek = null;
    // 두 번째부터는 바로 3D. 처음에는 미리 찍은 그림으로 칸·무대를 먼저 보이고, 그게 화면에 나온 다음 3D 병사를 켬(첫 준비가 화면을 잠깐 붙잡아 칸까지 늦게 뜨던 것)
    clearInterval(eqWait);
    if (!eqWarm) eq3d = eqLive = false;
    ov.classList.toggle("flat", !eqLive);
    const ok = eqWarm && try3d(); paintEquip();
    const t0 = performance.now(); let seen = 0;
    if (!ok) eqWait = setInterval(() => {
      if (ov.classList.contains("hidden")) return clearInterval(eqWait);
      if (eqtSt === 1 && performance.now() - t0 < 5000) return;
      const PV = window.__islePreview; if (!PV || !PV.ok || !PV.ok() || ++seen < 3) return;
      clearInterval(eqWait); if (try3d()) paintEquip();
    }, 120);
  }
  addEventListener("islechar", () => { const ov = $("equip"); if (ov && !ov.classList.contains("hidden")) paintEquip(); });
  let eqWait = 0, eqWarm = false, eqLive = false, eqSeq = 0;   // eqLive = 3D 병사가 실제로 무대에 나옴(그 전까지는 미리 찍은 그림을 그대로 둠)
  function try3d() {
    const ov = $("equip"), PV = window.__islePreview, cv = $("eq-prev");
    const pr = PV && PV.open(cv, viewCos(), thumbList().filter(e => eqtAt(e.key) < 0), Math.round(150 * Math.min(2, window.devicePixelRatio || 1)));
    eq3d = !!pr; const seq = ++eqSeq; if (!eq3d) eqLive = false; ov.classList.toggle("flat", !eqLive);
    if (!eq3d) { cv.width = 320; cv.height = 460; return false; }
    pr.then(th => {
      if (seq !== eqSeq) return;   // 준비하는 사이 닫음 → 다음에 열 때 처음부터
      eqWarm = eqLive = true; ov.classList.remove("flat", "pic"); sizePrev();   // 바로 다음 장면에 3D 가 그려져 빈 무대가 안 보임
      if (th) { eqThumbs = th; fillThumbs(); }
    }).catch(e => { console.warn("꾸미기 3D", e); if (!eq3d) return; try { PV.close(); } catch (e2) {} eq3d = eqLive = false; ov.classList.add("flat"); cv.width = 320; cv.height = 460; paintEquip(); });   // 3D 가 안 되면 예전 2D 그림으로
    return true;
  }
  function gunPrevH() { const ov = $("equip"), cv = $("eq-prev"), cap = ov && ov.querySelector(".eqcap"); if (!cv || !cap) return; cv.style.height = ""; if (eqSlot === "wpn") cv.style.height = `${Math.max(90, cap.offsetTop - 6)}px`; }
  function sizePrev() {   // 미리보기 캔버스 = 보이는 크기 × 화면 배율(2 이하)
    const cv = $("eq-prev"); if (!cv || !eq3d || !eqLive) return;
    const r = cv.getBoundingClientRect(), k = Math.min(2, window.devicePixelRatio || 1);
    const w = Math.max(64, Math.round(r.width * k)), h = Math.max(64, Math.round(r.height * k));
    if (cv.width !== w || cv.height !== h) { cv.width = w; cv.height = h; const PV = window.__islePreview; if (PV.now) PV.now(); }
  }
  function closeEquip() { clearInterval(eqWait); const ov = $("equip"); if (ov) ov.classList.add("hidden"); eqPeek = null; eqSeq++; eqLive = false; if (window.__islePreview) window.__islePreview.close(); }
  function fillThumbs() {
    for (const c of document.querySelectorAll("#equip canvas.th:not(.ok)")) {
      const i = eqtAt(c.dataset.k), P = EQT.px;
      if (i >= 0) { if (eqtSt === 2) { c.width = c.height = P; c.getContext("2d").drawImage(eqtImg, (i % EQT.cols) * P, Math.floor(i / EQT.cols) * P, P, P, 0, 0, P, P); c.classList.add("ok"); } continue; }
      const t = eqThumbs && eqThumbs[c.dataset.k]; if (!t) continue; c.width = t.width; c.height = t.height; c.getContext("2d").drawImage(t, 0, 0); c.classList.add("ok");
    }
  }
  // 병사 모델이 아직일 때 무대: 미리 찍은 그림(그것도 없으면 예전 2D 그림)
  function drawFlat() {
    const cv = $("eq-prev"); if (!cv) return;
    const vc = viewCos(), s = eqSlot === "tag" ? "suit" : eqSlot, i = eqtAt(s + ":" + (s === "wpn" ? eqWpn : vc[s] ? vc[s].id : "")), P = EQT.px;
    $("equip").classList.toggle("pic", i >= 0); $("equip").classList.toggle("wpnpic", s === "wpn" || s === "gun" || s === "nade"); if (i < 0 && s === "wpn") { cv.width = cv.height = 8; return; } if (i < 0) { cv.width = 320; cv.height = 460; return drawPreview(cv); }
    cv.width = cv.height = P;
    const g = cv.getContext("2d"); g.imageSmoothingQuality = "high";
    if (eqtSt === 2) g.drawImage(eqtImg, (i % EQT.cols) * P, Math.floor(i / EQT.cols) * P, P, P, 0, 0, P, P);
    if (s === "wpn" || s === "gun" || s === "nade") for (const v of [0, 1]) { const q = g.createLinearGradient(0, 0, v ? 0 : P, v ? P : 0); q.addColorStop(0, "transparent"); q.addColorStop(0.1, "#000"); q.addColorStop(0.9, "#000"); q.addColorStop(1, "transparent"); g.globalCompositeOperation = "destination-in"; g.fillStyle = q; g.fillRect(0, 0, P, P); g.globalCompositeOperation = "source-over"; }   // 네모난 그림 가장자리가 무대 바탕에 드러나지 않게
  }
  function plate(t) { return t ? `<span class="tp${t.star ? " star" : ""}" style="--tc:${t.col}"><i></i><em>${esc(t.name)}</em><i></i></span>` : `<span class="tp none"><em>칭호 없음</em></span>`; }
  const kst = ms => new Date(ms + 9 * 36e5), openAt = it => it.from > nowMs() ? `${kst(it.from).getUTCMonth() + 1}월 ${kst(it.from).getUTCDate()}일에 열림` : `Lv ${it.lv}에 열림`;
  const buyBtn = (k, id, p, have) => (have >= p ? `<button data-buy="${k}:${id}" class="eqbuy">${COIN_SVG}코인 ${p}개로 사기</button>` : `<button class="eqbuy no" disabled>${COIN_SVG}코인 ${p - have}개 더 모으면 살 수 있어요</button>`);
  function paintEquip() {
    const ov = $("equip"), p = get(), I = lvInfo(p.xp), lv = I.lv, side = ov.querySelector(".eqside");
    const list = ITEMS.filter(i => i.slot === eqSlot), cur = p.eq[eqSlot], vc = viewCos(), pk = eqPeek && BY_ID[eqPeek];
    const thumb = (it, lock) => eqSlot === "tag" ? `<span class="th tagth">${plate(it)}</span>`
      : eq3d || eqtAt(eqSlot + ":" + (it ? it.id : "")) >= 0 ? `<canvas class="th" data-k="${eqSlot}:${it ? it.id : ""}" width="8" height="8"></canvas>` : `<i class="th sw" style="${swatch(it)}"></i>`;
    const card = (it) => {
      const id = it ? it.id : "", lock = !!it && !isOpen(it), on = (cur || "") === id, peek = !!it && eqPeek === id;
      const st = lock ? (it.coin ? `${COIN_SVG}코인 ${it.coin}` : `${LOCK_SVG}${openAt(it).replace("일에 ", "일 ")}`) : on ? "입는 중" : it ? (it.coin || it.lv > lv ? "내 것" : it.slot === "char" ? "누구나" : `Lv ${it.lv}`) : "기본";
      return `<button data-i="${id}" class="${on ? "on" : ""}${lock ? " lock" : ""}${peek ? " peek" : ""}${it && it.star ? " star" : ""}" aria-pressed="${on}">${thumb(it, lock)}${lock && !it.coin ? `<span class="lk">${LOCK_SVG}</span>` : ""}${on ? '<span class="ck">✓</span>' : ""}<span class="nm">${esc(it ? it.name : DEF_NAME[eqSlot])}</span><small>${st}</small></button>`;
    };
    const have = coins(), stars = starsOf(p.xp), ld = loadNow(), WPN = eqSlot === "wpn", S = SIM();
    const wcard = w => {
      const W = S.WEAPONS[w], own = ownsGun(w), use = ld.includes(w), r = gkRank(p.gk[w] | 0);
      return `<button data-w="${w}" class="wc${use ? " on" : ""}${own ? "" : " lock"}${eqWpn === w ? " peek" : ""}" aria-pressed="${use}"><canvas class="th" data-k="wpn:${w}" width="8" height="8"></canvas>${use ? '<span class="ck">✓</span>' : ""}${r ? `<span class="gkr r${r}" title="숙련 ${GK[r - 1][1]}">${GK[r - 1][1]}</span>` : ""}<span class="nm">${esc(W.name)}</span><small>${own ? esc(W.kind) : `${COIN_SVG}코인 ${GUN_COIN[w]}`}</small></button>`;
    };
    const grid = WPN ? `<h4>팀전과 결투를 시작할 때 드는 무기</h4>${(eqSec ? S.LOAD_S : S.LOAD_P).map(wcard).join("")}` : card(null) + list.map(card).join("");
    const g0 = side.querySelector(".eqg"), at = (WPN ? "w" + eqSec : eqSlot), top = g0 && g0.dataset.at === at ? g0.scrollTop : 0;   // 하나 누를 때마다 목록이 맨 위로 튀지 않게
    side.innerHTML = `<div class="eqh"><b>${WPN ? "무기" : "꾸미기"}</b><span class="lvb"><em>Lv ${lv}</em><span class="pb"><i style="width:${(I.k * 100).toFixed(1)}%"></i></span><small>${lv < MAX_LV ? `다음 레벨까지 ${I.need - I.cur}` : stars ? `별 ${stars}개` : "최고 레벨"}</small></span><span class="eqcoin" title="코인: 5락실 출석·미션과 레벨 보상으로 모아요">${COIN_SVG}${free() ? "제약 없음" : have}</span><button data-x="1" class="eqx" aria-label="닫기">닫기</button></div>
      <div class="eqt" role="tablist">${WPN ? [["p", "주무기", 0], ["s", "보조무기", 1]].map(([k, t, n]) => `<button data-k2="${k}" role="tab" aria-selected="${eqSec === !!n}" class="${eqSec === !!n ? "on" : ""}"><b>${t}</b><small>${esc(S.WEAPONS[ld[n]].name)}</small></button>`).join("") : [...SLOTS].sort((a, b) => (b[0] === "char") - (a[0] === "char")).map(([s, t]) => { const e = p.eq[s] && BY_ID[p.eq[s]]; return `<button data-s="${s}" role="tab" aria-selected="${s === eqSlot}" class="${s === eqSlot ? "on" : ""}"><b>${t}</b><small>${esc(e ? e.name : DEF_NAME[s])}</small></button>`; }).join("")}</div>
      <div class="eqg${WPN ? eqSec ? " wg w5" : " wg" : ""}" data-at="${at}">${grid}</div>
      <div class="eqn">${WPN ? "섬에서는 누구나 주워서 쓰고, 사격장에서 먼저 쏴 볼 수 있어요 · 코인은 출석·미션·레벨 보상으로만 모아요" : "겉모습만 바뀌어요 · 능력치·체력·총알은 모두 똑같아요 · 잠긴 것도 눌러서 입어 볼 수 있어요"}</div>`;
    // 무대: 칭호 명찰 + 지금 고른 것 설명
    ov.querySelector(".eqplate").innerHTML = vc.tag ? plate(vc.tag) : "";
    const show = pk || (cur && BY_ID[cur]) || null;
    const own = eqSlot === "helmet" && myCos().char, desc = own ? `${show ? show.name : DEF_NAME.helmet}<small>병사로 바꾸면 써요 · ${esc(own.name)} 모자는 그대로</small>` : !show ? DEF_NAME[eqSlot] : `${show.name}<small>${show.desc || HELM_NAME[show.id] || FX_NAME[show.fx] || TEX_NAME[show.fin === "jagae" ? "" : show.tex] || PAT_NAME[show.pat] || (show.fin === "jagae" ? "옻칠에 박은 자개 넝쿨" : show.slot === "tag" ? "칭호" : "무늬")}</small>`;
    ov.querySelector(".eqcap").innerHTML = `${pk ? `<span class="pv">${LOCK_SVG}입어 보는 중 · ${openAt(pk)}</span>` : ""}<b>${desc}</b>`;
    if (pk && pk.coin) ov.querySelector(".eqcap").innerHTML = `<b>${desc}</b>${buyBtn("skin", pk.id, pk.coin, have)}`;
    else if (eqMsg && !WPN) ov.querySelector(".eqcap").innerHTML = `<span class="pv">${esc(eqMsg)}</span><b>${desc}</b>`;
    if (eqSlot === "char" && show && !pk) {   // 골랐는데 무대에 병사가 서 있는 까닭
      const why = { weak: "이 기기에서는 가벼운 병사로 보여요", fail: "못 받았어요 · 다음 판에 다시 받아요", wait: "받는 중이에요" }[eq3d && window.__islePreview.charState ? window.__islePreview.charState(show.id) : ""];
      if (why) ov.querySelector(".eqcap").innerHTML = `<span class="pv">${why}</span><b>${desc}</b>`;
    }
    if (WPN) {
      const w = eqWpn, W = S.WEAPONS[w], own = ownsGun(w), n = p.gk[w] | 0, r = gkRank(n), nx = GK[r], use = ld.includes(w);
      ov.querySelector(".eqplate").innerHTML = "";
      ov.querySelector(".eqcap").innerHTML = `<div class="wi"><b>${esc(W.name)}<small>${esc(W.kind)}</small>${W.mag > 1 ? `<small>${W.mag}발</small>` : ""}<small>${W.kg}kg</small></b><div class="wb">${gunBars(w).map(([t, k]) => `<span>${t}</span><i><u style="width:${(k * 100).toFixed(0)}%"></u></i>`).join("")}</div>
        <div class="wk"><span>숙련 <em>${r ? GK[r - 1][1] : "처음"}</em></span><i><u style="width:${(nx ? Math.min(1, (n - (r ? GK[r - 1][0] : 0)) / (nx[0] - (r ? GK[r - 1][0] : 0))) * 100 : 100).toFixed(0)}%"></u></i><span>${nx ? `${n}/${nx[0]} 처치` : `${n} 처치`}</span></div></div>
        ${eqMsg ? `<span class="pv">${esc(eqMsg)}</span>` : ""}${!own ? buyBtn("gun", w, GUN_COIN[w], have) : use && !eqMsg ? '<span class="wuse">시작 무기로 골랐어요</span>' : ""}`;
    }
    { const g = side.querySelector(".eqg"); if (top) g.scrollTop = top; }
    if (WPN && eqScroll) { eqScroll = false; const c = side.querySelector("[data-w].peek"); if (c) c.scrollIntoView({ block: "nearest" }); }
    { gunPrevH(); ov.querySelector(".eqstage").classList.toggle("wm", !!WPN && eqLive); }   // 설명 칸이 총 그림을 덮지 않게 그림은 그 위까지만
    if (eq3d) { window.__islePreview.set(vc, null, WPN ? "gun" : eqSlot === "helmet" || eqSlot === "gun" || eqSlot === "nade" ? eqSlot : "full"); }
    if (!eqLive) drawFlat();
    fillThumbs();
  }

  // ───────── 화면: 결과 카드 경험치 ─────────
  // 12/26 다음 보상 미리 보기: 다음 레벨에 열리는 것(그림) + 코인, 이번 판에 오른 숙련
  function nextOf(lv) { for (let l = lv + 1; l <= MAX_LV; l++) { const it = ITEMS.find(i => !i.coin && i.lv === l); if (it) return [l, it]; } return null; }
  function nextHtml(res) {
    const S = SIM(), L = [], I = lvInfo(res.after), gn = w => (S && S.WEAPONS[w] ? S.WEAPONS[w].name : w);
    if (res.bl) { const b = res.bl, nx = BOT_G[b.g1]; L.push(`<span class="n bl">${botMedal(b.l, b.g1)}<span>${BOT[b.l]} 봇 · ${b.w}승 / ${b.n}판 <br><b>${b.g1 > b.g0 ? `${BOT_GN[b.g1]} 휘장을 받았어요` : b.kBest ? `최다 처치 새 기록 ${b.k}명` : nx ? `${BOT_GN[b.g1 + 1]} 휘장까지 ${nx - b.w}승` : `최다 처치 ${b.k}명`}</b></span></span>`); }
    if (res.coin) L.push(`<span class="c">${COIN_SVG}레벨 보상 코인 <b>+${res.coin}</b></span>`);
    for (const [w, r] of (res.gkUp || []).slice(0, 2)) L.push(`<span class="g r${r}">${esc(gn(w))} <b>${GK[r - 1][1]}</b> 매듭</span>`);
    const N = nextOf(I.lv);
    if (N) L.push(`<span class="n">${N[1].slot === "tag" ? "" : `<canvas width="48" height="48" data-k="${N[1].slot}:${N[1].id}"></canvas>`}<span>다음 보상 · Lv ${N[0]}까지 ${CUM[N[0]] - res.after} XP <br><b>${esc(N[1].name)}</b></span></span>`);
    else { const k = (res.after - CUM[MAX_LV]) % STAR_XP; L.push(`<span class="n"><span>다음 별까지 ${STAR_XP - k} XP <br><b>별 ${starsOf(res.after)}개 · 별마다 코인 ${LV_COIN(MAX_LV + 1)}</b></span></span>`); }
    return `<div class="xpnx">${L.join("")}</div>`;
  }
  function drawNext(c) {
    loadEqt(); const i = eqtAt(c.dataset.k), P = EQT.px; if (i < 0) { c.remove(); return; }
    const go = n => { if (eqtSt === 2) { c.width = c.height = 96; const g = c.getContext("2d"); g.imageSmoothingQuality = "high"; g.drawImage(eqtImg, (i % EQT.cols) * P, Math.floor(i / EQT.cols) * P, P, P, 0, 0, 96, 96); } else if (n < 40 && eqtSt < 3 && c.isConnected) setTimeout(() => go(n + 1), 150); }; go(0);
  }
  function showResult(res, host) {
    let box = $("r-xp");
    if (!box) { box = document.createElement("div"); box.id = "r-xp"; host.insertAdjacentElement("afterend", box); }
    if (!res) { box.innerHTML = '<div class="xpwait">팀 결과가 나오면 경험치가 들어와요</div>'; return; }
    const i0 = lvInfo(res.before), i1 = lvInfo(res.after), up = res.lv1 > res.lv0;
    box.innerHTML = `<div class="xprow">${res.lines.map(l => `<span class="${l.pct ? "mul" : l.bonus ? "bon" : ""}">${esc(l.label)} <b>${l.v < 0 ? "−" + -l.v : "+" + l.v}${l.pct ? ` (${l.pct}%)` : ""}</b></span>`).join("")}</div>
      <div class="xpbar">${rankImg(i0.lv)}<span class="lv">Lv <b>${i0.lv}</b></span>${get().ft && !res.ftNew ? FT_MARK : ""}<span class="pb"><i style="width:${(i0.k * 100).toFixed(1)}%"></i></span><span class="tot">+${res.total} XP</span></div>
      ${res.ftNew ? '<div class="xpft"><img src="tex/ui/ft.webp" width="63" height="72" alt=""><span><b>첫 물때</b> 휘장을 받았어요<br><i>공개 첫 2주에 함께한 사람에게만 남아요</i></span></div>' : ""}${res.bl && res.bl.open ? `<div class="xplv">${botMedal(res.bl.open, 0)}<span><b>${BOT[res.bl.open]} 단계가 열렸어요</b><i> · ${BOT_DESC[res.bl.open]}</i></span><button type="button">${BOT_GO[res.bl.open]}</button></div>` : ""}<div class="xpup hidden"></div>${nextHtml(res)}`;
    const lb = box.querySelector(".xplv button"); if (lb) lb.onclick = e => { e.stopPropagation(); botPick(res.bl.open); const ag = $("btn-again"); if (ag) ag.click(); };
    const nt = box.querySelector(".xpnx canvas"); if (nt) drawNext(nt);
    const bar = box.querySelector(".pb i"), lvb = box.querySelector(".lv b"), upEl = box.querySelector(".xpup");
    // 막대가 차오름: 레벨이 오르면 끝까지 채우고 다음 레벨에서 다시
    let lvNow = i0.lv; const steps = [];
    for (let l = i0.lv; l < i1.lv; l++) steps.push([l, 100]);
    steps.push([i1.lv, i1.k * 100]);
    let si = 0;
    const next = () => {
      if (si >= steps.length) return;
      const [l, w] = steps[si++];
      if (l !== lvNow) { lvNow = l; lvb.textContent = l; const ri = box.querySelector(".xpbar .rk"), R = rankOf(l); if (ri && ri.getAttribute("src") !== R.img) { ri.src = R.img; ri.alt = R.name + " 휘장"; } bar.style.transition = "none"; bar.style.width = "0%"; void bar.offsetWidth; }
      bar.style.transition = "width .6s ease-out"; bar.style.width = w.toFixed(1) + "%";
      setTimeout(next, 650);
    };
    setTimeout(next, 250);
    if (window.ISLE_ID) window.ISLE_ID.afterResult();   // 기록이 어디에 저장됐는지 한 줄(등록 전이면 등록 단추)
    if (up) setTimeout(() => {
      upEl.classList.remove("hidden");
      const R = rankOf(res.lv1), pro = R.n > rankOf(res.lv0).n; upEl.classList.toggle("pro", pro);
      upEl.innerHTML = `${pro ? rankImg(res.lv1, "big") : ""}<span><b>레벨 업! Lv ${res.lv1}</b>${pro ? ` · ${R.name} 휘장을 달았어요` : ""}${res.unlocked.length ? ` · 새 꾸미기: ${res.unlocked.map(i => esc(i.name)).join(", ")} <button type="button" class="xpeq">꾸미기</button>` : ""}</span>`;
      const q = upEl.querySelector(".xpeq"); if (q) q.onclick = e => { e.stopPropagation(); openEquip(); };
    }, 650 * steps.length);
    badge();
  }

  // 다른 창(5락실 페이지가 서버에서 받아 합친 기록 등)이 저장소를 바꾸면 다시 읽음
  addEventListener("storage", e => { if (e.key === KEY || e.key === NR || e.key === null) { load(); badge(); fire(); } if (e.key === "nr_pcode" || e.key === "nr_dev") checkPass(); });
  window.ISLE_PROG = { VERSION, XP_RULES, BASE_CAP, MATCH_CAP, NEED, CUM, MAX_LV, ITEMS, SLOTS, levelOf, lvInfo, RANKS, rankOf, GUN_COIN, BOT, BOT_DESC, BOT_G, BOT_GN, botOpen, botPick, botGrade, botMedal, onBadge: f => badgeCbs.push(f), GK, gkRank, LV_COIN, STAR_XP, starsOf, coins, free, checkPass, ownsGun, isOpen, buy, payLevels, get, load, equip, merge, toIsle, fromIsle, FT_FROM, FT_TO, inFirstTide, nowMs, cosCode, parseCos, myCos, award, addXp, duelHist, badge, thumbList, eqtKeys: EQT.keys, openEquip, closeEquip, showResult, onChange: f => listeners.push(f) };
  checkPass();   // 아래 줄들이 꾸러미를 다시 적기 전에 먼저(입던 옷을 기억해 둠)
  load(); if (P.xp > 0) payLevels();   // 이 기능이 생기기 전에 올린 레벨 몫은 처음 한 번 한꺼번에
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", badge); else badge();
})();
