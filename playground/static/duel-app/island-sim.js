/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬(EIGHTSOME) 게임 상태(시뮬레이션). 렌더·DOM·three.js 에 기대지 않는다.
// 나중에 8명 온라인(방 서버)에서도 같은 코드를 돌릴 수 있게: 사람·봇 = 같은 '전투원' 구조, 입력만 다름.
// 무기 줍기·피해 계산은 한 곳(pickUp / applyDamage)에서만 한다.
window.ISLE_SIM = (() => {
  "use strict";

  // ───────── 난수·잡음 ─────────
  function rng(seed) {
    let a = (seed >>> 0) || 1;
    const R = () => {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
    R.getState = () => a; R.setState = s => { a = s >>> 0; };   // 12/16 방장 넘기기: 난수 자리 저장·되살리기(뽑는 수는 그대로)
    return R;
  }
  function makeNoise(seed) {
    const R = rng(seed * 7 + 13);
    const perm = new Uint8Array(512);
    const p = Array.from({ length: 256 }, (_, i) => i);
    for (let i = 255; i > 0; i--) { const j = Math.floor(R() * (i + 1)); [p[i], p[j]] = [p[j], p[i]]; }
    for (let i = 0; i < 512; i++) perm[i] = p[i & 255];
    const grad = (h, x, y) => { const g = h & 7; const u = g < 4 ? x : y, v = g < 4 ? y : x; return ((g & 1) ? -u : u) + ((g & 2) ? -2 * v : 2 * v); };
    const fade = t => t * t * t * (t * (t * 6 - 15) + 10);
    function n2(x, y) {
      const X = Math.floor(x) & 255, Y = Math.floor(y) & 255;
      x -= Math.floor(x); y -= Math.floor(y);
      const u = fade(x), v = fade(y);
      const a = perm[X] + Y, b = perm[X + 1] + Y;
      const l1 = grad(perm[a], x, y) + u * (grad(perm[b], x - 1, y) - grad(perm[a], x, y));
      const l2 = grad(perm[a + 1], x, y - 1) + u * (grad(perm[b + 1], x - 1, y - 1) - grad(perm[a + 1], x, y - 1));
      return (l1 + v * (l2 - l1)) * 0.25;   // 약 -1..1
    }
    function fbm(x, y, oct = 4) {
      let s = 0, a = 1, f = 1, n = 0;
      for (let i = 0; i < oct; i++) { s += n2(x * f, y * f) * a; n += a; a *= 0.5; f *= 2.03; }
      return s / n;
    }
    return { n2, fbm };
  }
  const clamp = (v, a, b) => v < a ? a : v > b ? b : v;
  const lerp = (a, b, t) => a + (b - a) * t;
  const smooth = (a, b, x) => { const t = clamp((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t); };
  const angDiff = (a, b) => { let d = b - a; if (d > 40 || d < -40) d %= Math.PI * 2; while (d > Math.PI) d -= Math.PI * 2; while (d < -Math.PI) d += Math.PI * 2; return d; };

  // ───────── 무기·물건(이름은 모두 우리가 지은 것) ─────────
  // ammo: light(가벼운 탄)·heavy(무거운 탄)·shell(산탄). audio = FPS_AUDIO 총소리 표의 키. model = guns.glb 안 이름.
  // 12/27 BK '총마다 무게감이 캐릭터 속도에 영향을 주는 것이 필요하지 않나': kg = 손에 든 무게. 아래 heft 가 걸음 빠르기, drawT 가 꺼내 쏠 수 있게 되는 시간(초)
  const WEAPONS = {
    fist:    { id: "fist", kg: 0, name: "맨손", kind: "맨손", model: "fist", melee: true, dmg: 22, rpm: 140, range: 2.4 },
    pistol:  { id: "pistol", kg: 1, name: "참새", kind: "권총", model: "pistol", audio: "pistol", ammo: "light", dmg: 21, head: 2.0, rpm: 340, mag: 12, reload: 1.25, spread: 0.014, adsSpread: 0.005, range: 80, fall: [22, 60, 0.6], recPitch: 0.020, recYaw: 0.006, recZ: 0.07, recRot: 0.16, botBurst: 1 },
    smg:     { id: "smg", kg: 2.8, name: "벌떼", kind: "기관단총", model: "uzi", audio: "uzi", ammo: "light", dmg: 17, head: 1.6, rpm: 800, mag: 28, reload: 1.7, spread: 0.034, adsSpread: 0.016, range: 60, fall: [14, 45, 0.55], auto: true, recPitch: 0.008, recYaw: 0.010, recZ: 0.05, recRot: 0.07 },
    rifle:   { id: "rifle", kg: 3.8, name: "파도", kind: "돌격소총", model: "pulse", audio: "ak47", ammo: "heavy", dmg: 23, head: 1.8, rpm: 560, mag: 30, reload: 2.2, spread: 0.026, adsSpread: 0.0045, range: 140, fall: [40, 110, 0.7], auto: true, recPitch: 0.013, recYaw: 0.012, recZ: 0.09, recRot: 0.1 },
    carbine: { id: "carbine", kg: 3.2, name: "물총새", kind: "카빈", model: "m4", audio: "m4", ammo: "heavy", dmg: 19, head: 1.8, rpm: 600, mag: 30, reload: 1.95, spread: 0.022, adsSpread: 0.0035, range: 130, fall: [60, 130, 0.8], auto: true, recPitch: 0.010, recYaw: 0.009, recZ: 0.075, recRot: 0.08 },
    // 12/19 BK '산탄총이 멀리서도 저격총만큼 아픔': 몸 평균 10m 114→77, 15m 78→37, 20m 47→16(5m 108 한 방은 그대로)
    shotgun: { id: "shotgun", kg: 3.9, name: "바위깨기", kind: "산탄총", model: "shotgun", audio: "shotgun", ammo: "shell", dmg: 12, pellets: 9, head: 1.4, rpm: 72, mag: 5, reload: 2.5, spread: 0.065, adsSpread: 0.05, range: 24, fall: [6, 18, 0.3], cycle: "pump", recPitch: 0.05, recYaw: 0.01, recZ: 0.16, recRot: 0.22 },
    revolver: { id: "revolver", kg: 1.2, name: "소라", kind: "리볼버", model: "revolver", audio: "revolver", ammo: "light", dmg: 40, head: 2.0, rpm: 160, mag: 6, reload: 2.4, spread: 0.016, adsSpread: 0.0035, range: 75, fall: [30, 70, 0.62], recPitch: 0.042, recYaw: 0.009, recZ: 0.12, recRot: 0.3, noEject: true },
    battle:  { id: "battle", kg: 4.6, name: "너울", kind: "전투소총", model: "ak47", audio: "heavy", ammo: "heavy", dmg: 26, head: 1.8, rpm: 450, mag: 25, reload: 2.4, spread: 0.032, adsSpread: 0.0055, range: 130, fall: [30, 100, 0.65], auto: true, recPitch: 0.019, recYaw: 0.017, recZ: 0.11, recRot: 0.14 },
    sniper:  { id: "sniper", kg: 7, name: "수평선", kind: "저격총", model: "sniper", audio: "sniper", ammo: "heavy", dmg: 80, head: 2.5, rpm: 44, mag: 5, reload: 2.8, spread: 0.07, adsSpread: 0.0004, range: 400, fall: [150, 400, 0.85], cycle: "bolt", scope: true, recPitch: 0.06, recYaw: 0.01, recZ: 0.2, recRot: 0.18 },
    // 12/26 BK '주무기와 보조무기 라인업': 넷 다 지금 총과 세기는 비슷하고 쓰는 맛만 다름(맨몸 100 기준 잡는 시간: 바다매 0.55초·소나기 0.45초·잔물결 0.47초·돌풍 0.33초, 파도 0.43초·참새 0.7초·바위깨기 1발)
    marksman: { id: "marksman", kg: 5.2, name: "바다매", kind: "지정사수소총", model: "sniper", audio: "marks", ammo: "heavy", dmg: 42, head: 2.0, rpm: 220, mag: 12, reload: 2.2, spread: 0.034, adsSpread: 0.0014, range: 220, fall: [80, 200, 0.8], recPitch: 0.03, recYaw: 0.008, recZ: 0.13, recRot: 0.16 },
    lmg:     { id: "lmg", kg: 9, name: "소나기", kind: "경기관총", model: "ak47", audio: "lmg", ammo: "heavy", dmg: 18, head: 1.6, rpm: 670, mag: 60, reload: 4.1, spread: 0.036, adsSpread: 0.0065, range: 130, fall: [35, 105, 0.7], auto: true, recPitch: 0.011, recYaw: 0.012, recZ: 0.085, recRot: 0.1 },
    autopistol: { id: "autopistol", kg: 1.3, name: "잔물결", kind: "기관권총", model: "pistol", audio: "autop", ammo: "light", dmg: 13, head: 1.6, rpm: 900, mag: 18, reload: 1.6, spread: 0.036, adsSpread: 0.017, range: 45, fall: [9, 30, 0.5], auto: true, recPitch: 0.009, recYaw: 0.01, recZ: 0.05, recRot: 0.08 },
    twin:    { id: "twin", kg: 2.6, name: "돌풍", kind: "두발 산탄총", model: "shotgun", audio: "twin", ammo: "shell", dmg: 10, pellets: 8, head: 1.3, rpm: 180, mag: 2, reload: 1.9, spread: 0.08, adsSpread: 0.066, range: 18, fall: [5, 14, 0.3], recPitch: 0.055, recYaw: 0.012, recZ: 0.16, recRot: 0.24, noEject: true },
    // 12/26 BK '근접무기 그리고 활': 활 = 날아가는 화살(ARROW), 소리가 작아 봇이 멀리서 못 들음. 노 = 휘둘러 치는 근접(보조무기 칸)
    bow:     { id: "bow", kg: 1.1, name: "초승달", kind: "활", model: "pistol", audio: "bow", ammo: "arrow", arrow: true, quiet: 14, dmg: 88, head: 2.0, rpm: 240, mag: 1, reload: 0.85, spread: 0.04, adsSpread: 0.0022, range: 130, fall: [45, 130, 0.68], recPitch: 0.008, recYaw: 0.004, recZ: 0.03, recRot: 0.03, noEject: true },
    oar:     { id: "oar", kg: 2, name: "물살", kind: "배 젓는 노", model: "pistol", melee: true, dmg: 52, rpm: 76, range: 3.1, arc: 0.42, wind: 0.2, mag: 1 },
  };
  // 파도(3.8kg)가 기준 1. 권총 1.07 · 저격총 0.92 · 경기관총 0.86 → 무거운 총은 싸울 때 세고, 멀리 뛸 때는 보조무기로 바꿔 드는 쪽이 빠름
  const heft = w => 1 + (3.8 - ((w && w.kg) || 0)) * 0.026, drawT = w => 0.22 + ((w && w.kg) || 0) * 0.022;
  const heftOf = f => f.downed || f.fallT > 0 || f.healT > 0 || f.veh >= 0 ? 1 : heft(curWeapon(f));   // 지금 걸음에 실제로 걸리는 값(발소리 박자·화면 흔들림도 같이)
  const SPEC_IDS = ["bow", "oar"];   // 총 표(GUN_IDS)와 따로: 봇은 줍지 않음
  // 12/27 BK '활시위를 당기는 시간을 늘리고 사거리를 늘려줘 거리에 따른 데미지도': 쏘기를 누르고 있으면 draw 초에 걸쳐 당겨지고 놓으면 나감. 덜 당기면 느리고(v0) 약함(weak 배), 끝까지 당기면 v
  const ARROW = { v: 118, v0: 46, weak: 0.4, draw: 0.9, g: 9, life: 2.6, max: 24 };
  const drawPow = t => { const k = clamp(t / ARROW.draw, 0, 1); return 1 - (1 - k) * (1 - k); };   // 처음엔 빨리, 끝으로 갈수록 뻑뻑하게
  // 섬광탄: 피해 없음. 벽 뒤는 안전, 등지고 있으면 짧게(최대 2.8초). 던진 사람·같은 편도 똑같이 눈부심
  const FLASH = { id: "flash", name: "섬광탄", fuse: 1.5, radius: 20, dur: 2.8, max: 2 };
  const THROW = { id: "frag", name: "콩알탄", kind: "투척", dmg: 140, core: 2, edge: 30, vdmg: 85, radius: 6.5, fuse: 2.4 };   // 12/24 BK '수류탄이 약하지 않나': 85 → 140. core(2m) 안은 그대로 다, 그 밖은 끝(6.5m)의 30 까지 고르게 줄어듦. 차에는 예전 값(vdmg)
  const fragDmg = d => d <= THROW.core ? THROW.dmg : THROW.edge + (THROW.dmg - THROW.edge) * Math.pow(Math.max(0, 1 - (d - THROW.core) / (THROW.radius - THROW.core)), 1.4);
  // 12/16 BK '4번 칸 = 연막탄': 피해 없음. 터지면 14초 동안 둥근 연기(2초에 5.5m 까지 퍼지고 마지막 2초에 옅어짐). 봇은 연기 너머를 못 봄(총알은 지나감)
  const SMOKE = { id: "smoke", name: "연막탄", fuse: 1.6, life: 14, grow: 2, fade: 2, radius: 5.5, max: 2 };
  const GUN_IDS = ["pistol", "smg", "rifle", "carbine", "shotgun", "sniper", "revolver", "battle", "marksman", "lmg", "autopistol", "twin"];
  // 등급: 바닷가에서 줍는 것 이름(우리 말) + 모래·바다 색 묶음
  const TIERS = [
    { name: "조약돌", color: "#cfc3a8", mul: 1.0 },
    { name: "조개", color: "#f0a6b4", mul: 1.06 },
    { name: "산호", color: "#ff8a5c", mul: 1.12 },
    { name: "진주", color: "#eef6ff", mul: 1.18 },
  ];
  const AMMO_NAME = { light: "가벼운 탄", heavy: "무거운 탄", shell: "산탄", arrow: "화살" };
  const AMMO_BOX = { light: 36, heavy: 30, shell: 10, arrow: 8 };
  const ammoMax = a => a === "shell" ? 40 : a === "arrow" ? ARROW.max : 240;
  const ITEM_NAME = { bandage: "붕대", vest: "방어 조끼", frag: "수류탄", smoke: "연막탄", flash: "섬광탄" };
  const BOT_NAMES = ["해무", "북서풍", "먹구름", "샛별", "마파람", "된바람", "검은여", "갯바위", "밤물결", "흰매", "파수꾼", "새벽안개", "솔개", "까치놀"];   // 12/24 BK '소라게 이런 것 이름 바꿀 수 있나': 먹거리·바다 생물 → 바람·물때·새 부름말

  // 팀전(BK 12/13 '팀전도 가능하지?' → 방장이 고름): 혼자(각자) / 듀오(2명 4팀) / 4대4(4명 2팀) / 결투 1대1·2대2
  const MODES = { ffa: 1, duo: 2, squad4: 4, duel1: 1, duel2: 2, tide4: 4, range: 1 };
  const MODE_NAME = { ffa: "혼자", duo: "듀오", squad4: "4대4", duel1: "결투 1대1", duel2: "결투 2대2", tide4: "밀물전 4대4", range: "사격장" };
  const isDuelMode = m => m === "duel1" || m === "duel2" || m === "tide4";
  // 12/19 결투장 모드: 라운드제(먼저 4승), 맵 3종(느티나무 마당·학교 옥상·목욕탕)
  const DUEL = {
    CX: 0, CZ: -15, R0: 38, R1: 6,
    PREP: 3, END: 2,
    SHRINK_AT: 30, SHRINK_DUR: 20, MAX_T: 60,
    WIN_SCORE: 4, MAX_ROUNDS: 11,
    DPS: 24, ARMOR: 50,
    // 12/24 시작 자리: 마당 대각선 두 모퉁이(가운데 180도 대칭), 담 옆에 붙어서 — 준비 3초·첫 3m 걸음까지 서로 안 보임
    SP1: [[[-19, 0]], [[19, -30]]],
    SP2: [[[-19, 1.4], [-20.6, 0]], [[19, -31.4], [20.6, -30]]],
    // 마당 안 전술 이동·각 잡기 거점(모두 r<=32m, 막힘 없음)
    WAY: [
      [-24, -22], [-24, -8], [-18, -32], [-18, 2],
      [-11, -24], [-11, -6], [-4, -28], [-4, -2],
      [4, -28], [4, -2], [11, -24], [11, -6],
      [18, -32], [18, 2], [24, -22], [24, -8],
      [-6, -15], [6, -15], [0, -23], [0, -7],
    ],
    // 12/25 봇이 고르는 길(0번 편 시작 자리 → 1번 편 쪽. 1번 편은 거꾸로)
    LANES: [
      [[-24, -8], [-24, -22], [-18, -32], [-4, -28], [4, -28], [18, -32]],
      [[-11, -6], [-11, -24], [0, -23], [11, -24]],
      [[-11, -6], [0, -7], [11, -6], [11, -24]],
      [[-4, -2], [4, -2], [18, 2], [24, -8], [24, -22]],
    ],
  };
  const DUEL_MAP_IDS = ["square", "roof", "bath"];
  const DUEL_MAPS = {
    square: { id: "square", name: "느티나무 마당", desc: "소금장터 마당 · 밸런스", cx: DUEL.CX, cz: DUEL.CZ, r0: DUEL.R0, r1: DUEL.R1, g: 2.0, sp1: DUEL.SP1, sp2: DUEL.SP2, way: DUEL.WAY, lanes: DUEL.LANES },
    roof: {
      id: "roof", name: "학교 옥상", desc: "물결중학교 4층 옥상 · 중거리 엄폐전", cx: 0, cz: 0, r0: 36, r1: 6, g: 14.0,
      sp1: [[[-26, -14]], [[26, 14]]],   // 12/24 BK '일직선이 아닌 은폐된 곳': 대각선 두 구석, 앞은 환기탑 벽
      sp2: [[[-26, -15.6], [-26, -12.4]], [[26, 15.6], [26, 12.4]]],
      way: [
        [-21, -11], [-21, 11], [-18.5, 0],
        [-11, -18], [-11, -7.5], [-11, 7.5], [-11, 18],
        [-6.8, 0], [0, 0], [6.8, 0],
        [0, -19.5], [0, -8.5], [0, 8.5], [0, 19.5],
        [11, -18], [11, -7.5], [11, 7.5], [11, 18],
        [18.5, 0], [21, -11], [21, 11],
      ],
      lanes: [
        [[-11, -18], [0, -19.5], [11, -18], [21, -11], [18.5, 0]],
        [[-11, -7.5], [0, -8.5], [11, -7.5], [18.5, 0]],
        [[-18.5, 0], [-6.8, 0], [6.8, 0], [18.5, 0]],
        [[-18.5, 0], [-11, 7.5], [0, 8.5], [11, 7.5]],
        [[-18.5, 0], [-21, 11], [-11, 18], [0, 19.5], [11, 18]],
      ],
    },
    bath: {
      id: "bath", name: "목욕탕", desc: "바닷바람탕 1층 · 근거리 + 30m 복도", cx: 0, cz: 0, r0: 32, r1: 5.5, g: 2.0,
      // 12/24 BK "일직선이 아닌 은폐된 곳": 남서쪽 사우나방 안 / 북동쪽 복도 신발장 옆(자리는 라운드마다 바꿈)
      sp1: [[[-15, 16]], [[15, -16]]],
      sp2: [[[-16, 16], [-14, 16]], [[14, -16.4], [19, -16.5]]],
      way: [
        [-20.5, -15.6], [-12.4, -15.8], [-5, -15.8], [5, -15.8], [12.4, -15.8], [20.5, -15.6],
        [-16.4, -8.8], [-16.2, -4.6], [-16.2, 6.4], [-7.3, -8.6], [-7.3, -3.6], [-2.6, -8.6], [-2.2, -1.9],
        [-1.4, 4.2], [-14, 10.6], [-9.2, 11.4], [-3.4, 11.4], [-14.6, 15.2], [-8.2, 14.6], [-2.6, 14.8], [-19.4, 14.4],
        [16.4, -8.8], [16.2, -4.6], [16.2, 6.4], [7.3, -8.6], [7.3, -3.6], [2.6, -8.6], [2.2, -1.9],
        [1.4, 4.2], [14, 10.6], [9.2, 11.4], [3.4, 11.4], [14.6, 15.2], [8.2, 14.6], [2.6, 14.8], [19.4, 14.4],
      ],
      lanes: [
        [[-19.4, 14.4], [-20.8, 4], [-20.8, -8], [-20.5, -15.6], [-12.4, -15.8], [-5, -15.8], [5, -15.8]],   // 서쪽 탈의실 → 북쪽 복도
        [[-14, 10.6], [-16.2, 6.4], [-16.2, -4.6], [-7.3, -8.6], [-4.3, -11.8], [5, -15.8]],   // 온탕 옆 → 씻는 줄 → 복도
        [[-9.2, 11.4], [-1.4, 4.2], [2.2, -1.9], [7.3, -3.6], [16.4, -8.8]],   // 탕 사이 가운데
        [[-8.2, 14.6], [-2.6, 14.8], [8.2, 14.6], [14, 10.6], [16.2, 6.4], [16.4, -8.8]],   // 남쪽 세신 → 냉탕 옆
        [[-8.2, 14.6], [2.6, 14.8], [14.6, 15.2], [19.4, 14.4], [20.8, 4], [20.8, -8], [20.5, -15.6]],   // 남쪽 → 동쪽 탈의실
      ],
    },
  };
  // 밀물전 맵 셋(12/26 밤). 땅·건물은 아래 buildTide 묶음. tide = [라운드 초, 물 높이 m], way = [x, z, 발 높이]
  // ── 2. 절벽 계단마을: 바닷가 언덕을 깎은 다섯 단(0·3.5·7·10.5·14m). 집 지붕이 윗동네 골목과 같은 높이라 지붕으로도 다님. 좌우 거울 대칭
  const CLF = { L: [0, 3.5, 7, 10.5, 14], E: [22, 6, -10, -26], ST: [[[14, 2, 6], [40, 2.5, 6]], [[27, 2, 6], [0, 3, 6.4], [51, 2, 6]], [[16, 2, 6], [42, 2, 6]], [[30, 1.8, 6]]] };
  function cliffGround(x, z) {
    const ax = Math.abs(x), { L, E, ST } = CLF; let h = z >= E[0] ? L[0] : z >= E[1] ? L[1] : z >= E[2] ? L[2] : z >= E[3] ? L[3] : L[4];
    for (let i = 0; i < 4; i++) {
      const on = ST[i].find(s => Math.abs(ax - s[0]) <= s[1] - 0.6);
      if (on) { if (z >= E[i] && z <= E[i] + on[2]) h = lerp(L[i + 1], L[i], (z - E[i]) / on[2]); } else if (z > E[i] - 1 && z < E[i]) h = lerp(L[i + 1], L[i], z - E[i] + 1);
    }
    if (z > 32) h = lerp(h, -4, smooth(32, 56, z)) + 0.12 * Math.sin(x * 0.4 + z * 0.3) * smooth(24, 28, z);
    h += 9 * smooth(-37, -62, z);
    const e = smooth(57, 72, ax + 2.5 * Math.sin(z * 0.21 + ax * 0.1)); if (e > 0) h = lerp(h, -5, e);
    return h;
  }
  function buildCliff(K) {
    const { box, wall, slab, ramp, inv, crate, cyl } = K, item = (k, o) => { K.item(k, o); if (k === "drum") cyl(o.x, o.z, 0.58, o.y, o.y + 1.45, "none", { hid: 1 }); else if (k === "tree") cyl(o.x, o.z, 0.95, o.y - 0.5, o.y + 0.5, "stone", { col: "#c6cbd6" }), cyl(o.x, o.z, 0.2, o.y, o.y + 3, "none", { hid: 1 }); else if (k === "stall") box(o.x, o.z, o.dir ? 0.55 : 1.3, o.dir ? 1.3 : 0.55, o.y, o.y + 0.92, "crate", { hid: 1, tag: "wood" }); else if (k === "shelf") box(o.x, o.z, 0.9, 0.2, o.y, o.y + 1.7, "crate", { hid: 1, tag: "wood" }); else if (k === "bench") box(o.x, o.z, o.dir ? 0.24 : 0.85, o.dir ? 0.85 : 0.24, o.y, o.y + 0.46, "crate", { hid: 1, tag: "wood", sh: [shapeBox(o.x, o.z, o.dir ? 0.24 : 0.85, o.dir ? 0.85 : 0.24, 0, o.y + 0.34, o.y + 0.46)].concat([-0.65, 0.65].map(e => shapeBox(o.x + (o.dir ? 0 : e), o.z + (o.dir ? e : 0), o.dir ? 0.2 : 0.05, o.dir ? 0.05 : 0.2, 0, o.y, o.y + 0.34))) }); }, { L, E, ST } = CLF, ST2 = "stone", SC = "#c6cbd6", WD = "planks", P = "white", COL = ["#f7f1e2", "#bcd9e2", "#f3d68f", "#c3dcb6", "#f0b9a4", "#e9e4d8"], RF = ["#9cc7ae", "#a9c3d2", "#d09a86", "#9cc7ae", "#c4c8c4", "#9cc7ae"];   // 옥상 방수 칠(초록·하늘·벽돌색)
    inv(0, -39.5, 58, 0.5, -5, 40); inv(0, 43, 58, 0.5, -5, 40); inv(-56.5, 0, 0.5, 60, -5, 40); inv(56.5, 0, 0.5, 60, -5, 40);
    let hc = 0;
    // 층 사이 축대(계단 자리만 비움) + 돌계단
    for (let i = 0; i < 4; i++) {
      const gaps = []; for (const [c, w] of ST[i]) for (const k of c ? [-1, 1] : [1]) gaps.push([k * c - w, k * c + w]); gaps.sort((a, b) => a[0] - b[0]); let p = -57;
      for (const g of gaps.concat([[57, 57]])) { if (g[0] - p > 0.05) box((p + g[0]) / 2, E[i] - 0.5, (g[0] - p) / 2, 0.62, L[i] - 0.6, L[i + 1] + 0.05, ST2, { col: SC }); p = g[1]; }
      for (const [c, w, r] of ST[i]) for (const k of c ? [-1, 1] : [1]) {
        ramp(k * c - w, E[i], k * c + w, E[i] + r, "-z", L[i], L[i + 1], L[i] - 0.6, "cobble", 12, { col: "#e6e4de" });
        for (const e of [-1, 1]) for (let q = 0; q < 3; q++) { const l = r / 3; box(k * c + e * (w + 0.2), E[i] + l * (q + 0.5), 0.22, l / 2, L[i] - 0.6, L[i + 1] - 3.5 * q / 3 + 0.5, ST2, { col: SC }); }
      }
    }
    // 축대에 기대 지은 집: 지붕 = 윗단 골목. xa~xb 는 오른쪽 기준, op = {door:[..], win:[..], side, stair, wide}
    const house = (k, xa, xb, i, D, o) => {
      const F = L[i], R = L[i + 1], zN = E[i], zS = zN + D, x0 = k > 0 ? xa : -xb, x1 = k > 0 ? xb : -xa, W = x1 - x0, col = COL[(hc++ >> 1) % 6], th = 0.34, m = k > 0 ? q => q : q => [W - q[1], W - q[0], q[2], q[3]];
      const c = { fy: F, col }, dr = (o.door || []).map(q => m([q, q + (o.dw || 1.5), 0, o.dh || 2.15])), wn = (o.win || []).map(q => m([q, q + 1.4, 1.05, 2.1]));
      wall(x0, zS, x1, zS, F - 0.6, R, th, P, dr.concat(wn), c);
      const inn = k > 0 ? x0 : x1, out = k > 0 ? x1 : x0;
      wall(inn, zN, inn, zS - 0.17, F - 0.6, R, th, P, o.si || [], c); wall(out, zN, out, zS - 0.17, F - 0.6, R, th, P, o.so || [], c);
      item("shelf", { x: k * (xa + 2.6), z: zN + 0.36, y: F }); item("rug", { x: k * (xb - 3), z: zS - 2.6, y: F, rot: 0.12 * k }); if (!o.stair) item("jars", { x: k * (xb - 2), z: zN + 0.7, y: F, c: 0 });
      let hole = null;
      if (o.stair) { const s0 = k > 0 ? xa + o.stair : -(xa + o.stair), s1 = s0 + k * 5.6; hole = [Math.min(s0, s1), zN + 0.14, Math.max(s0, s1), zN + 1.7]; ramp(hole[0], hole[1], hole[2], hole[3], k > 0 ? "+x" : "-x", F, R, F, WD, 12, { col: "#a98a63" }); }
      slab(x0 - 0.12, zN + 0.1, x1 + 0.12, zS + 0.12, R - 0.3, R, "concrete", hole, { col: RF[(hc - 1 >> 1) % 6] });
      // 지붕 난간(남쪽·옆)
      const pc = { col }; wall(x0, zS, x1, zS, R, R + 0.95, 0.24, P, (o.gap || []).map(q => m([q, q + 1.7, 0, 3])), Object.assign({ raw: 1 }, pc));
      for (const x of [x0, x1]) box(x, (zN + zS) / 2 + 0.7, 0.12, D / 2 - 0.75, R, R + 0.95, P, pc);
      if (hole) for (const z of [hole[3] + 0.06]) box((hole[0] + hole[2]) / 2, z, (hole[2] - hole[0]) / 2, 0.05, R, R + 0.85, WD);
      return { x0, x1, zN, zS, F, R, c: (x0 + x1) / 2 };
    };
    for (const k of [-1, 1]) {
      let h;
      h = house(k, 19, 34, 0, 6.4, { door: [1.6, 9.8], dw: 3.4, dh: 2.6, win: [6.6], si: [[2.6, 4.0, 1.05, 2.1]], so: [[2.4, 4.0, 0, 2.15]], stair: 6.6, gap: [2] });      // 배 창고
      item("drum", { x: h.x1 - 1.6, z: h.zS - 1.6, y: h.R, c: 0 }); item("nets", { x: k * 26, z: 30.2, y: 0, rot: 0.08 * k }); crate(k * 21.6, 26.4, 0, 1.1, 0.2); crate(k * 32.2, 24.0, 0, 1.0, 0.1);
      h = house(k, 7.5, 21, 1, 6.6, { door: [2.0, 9.6], win: [5.4, 11.6], so: [[2.8, 4.4, 0, 2.15]], si: [[3.0, 4.4, 1.05, 2.1]], stair: 5.6, gap: [5] });            // 어시장 골목 집
      item("laundry", { a: [h.x0 + 1, h.R + 2, h.zS - 1.3], b: [h.x1 - 5, h.R + 2, h.zS - 1.3], y: h.R }); item("drum", { x: k * 19.4, z: h.zS - 1.5, y: h.R, c: 1 }); crate(k * 14.5, 11.0, 3.5, 0.95, 0.15);
      h = house(k, 32, 45, 1, 6.6, { door: [3.2], win: [6.8, 9.6], si: [[2.8, 4.4, 0, 2.15]], so: [[3.2, 4.6, 1.05, 2.1]], gap: [8] });
      item("jars", { x: k * 43, z: h.zS - 1.4, y: h.R, c: 1 }); crate(k * 36.2, 8.2, 3.5, 1.05, 0.3);
      h = house(k, 20.6, 36, 2, 6.8, { door: [1.8, 11.4], win: [4.8, 8.2], si: [[3.0, 4.6, 0, 2.15]], so: [[3.2, 4.8, 0, 2.15]], stair: 7, gap: [3] });                    // 가운뎃골 큰 집
      item("laundry", { a: [h.x0 + 1.2, h.R + 2, h.zS - 1.4], b: [h.x0 + 8, h.R + 2, h.zS - 1.4], y: h.R }); item("drum", { x: k * 34.4, z: h.zS - 1.6, y: h.R, c: 0 }); crate(k * 23.4, -5.4, 7, 1.0, 0.1);
      h = house(k, 9, 25, 3, 6.6, { door: [2.4, 11.0], win: [5.6, 8.4], si: [[2.8, 4.4, 0, 2.15]], so: [[3.0, 4.4, 1.05, 2.1]], stair: 7.4, gap: [6] });
      item("jars", { x: k * 11.6, z: h.zS - 1.6, y: h.R, c: 1 }); item("jars", { x: k * 13.4, z: h.zS - 1.5, y: h.R, c: 1 }); crate(k * 21.8, -21.4, 10.5, 1.0, 0.2);
      h = house(k, 36, 47, 3, 6.4, { door: [3.0], win: [6.4], si: [[2.8, 4.4, 0, 2.15]], so: [[3.0, 4.4, 1.05, 2.1]] });
      item("drum", { x: k * 45, z: h.zS - 1.6, y: h.R, c: 1 });
      // 시작 자리 앞 담(가운뎃골)
      wall(k * 47.2, -9.9, k * 47.2, 5.9, 6.4, 10.0, 0.4, P, [[1.6, 4.6, 0, 9], [10.8, 13.6, 0, 9]], { fy: 7, col: "#efe9dc" });
      // 골목 엄폐물(돌담·궤짝·수레)
      box(k * 12.6, 2.6, 2.0, 0.3, 6.4, 8.15, ST2, { col: SC }); box(k * 30, 2.4, 0.3, 1.9, 6.4, 8.2, ST2, { col: SC }); box(k * 38.6, -3.4, 1.8, 0.3, 6.4, 8.15, ST2, { col: SC }); crate(k * 21, 1.6, 7, 1.15, 0.3); crate(k * 40.4, 2.2, 7, 1.1, 0.1); crate(k * 41.5, 2.4, 7, 0.85, -0.2);
      box(k * 24.4, 18.6, 1.9, 0.3, 2.9, 4.65, ST2, { col: SC }); box(k * 8.6, 17.6, 0.3, 2.0, 2.9, 4.65, ST2, { col: SC }); crate(k * 33, 17.8, 3.5, 1.2, 0.2); crate(k * 34.2, 18.1, 3.5, 0.9, -0.1); crate(k * 46.6, 15.8, 3.5, 1.1, 0.25); crate(k * 18, 15.6, 3.5, 1.0, 0.1);
      box(k * 7, -15.4, 0.3, 1.8, 9.9, 11.65, ST2, { col: SC }); box(k * 28.4, -14.2, 1.8, 0.3, 9.9, 11.6, ST2, { col: SC }); crate(k * 34, -15.8, 10.5, 1.1, 0.2); box(k * 49, -17.6, 0.3, 2.2, 9.9, 11.7, ST2, { col: SC });
      box(k * 8.5, -32.4, 0.3, 2.0, 13.4, 15.2, ST2, { col: SC }); box(k * 20, -33.6, 2.2, 0.3, 13.4, 15.2, ST2, { col: SC }); box(k * 36, -32.0, 0.3, 2.2, 13.4, 15.2, ST2, { col: SC }); crate(k * 27.4, -30.4, 14, 1.0, 0.2); crate(k * 44, -34, 14, 1.1, 0.3);
      // 골목 살림: 꽃 화분·평상·좌판·파라솔·나무
      for (const [x, z, y, n, d] of [[8.6, 13.4, 3.5, 2, 0], [16.2, 13.4, 3.5, 3, 0], [37.75, 13.3, 3.5, 3, 0], [43.4, 13.3, 3.5, 2, 0], [25.6, -2.5, 7, 3, 0], [30.9, -2.5, 7, 3, 0], [11.4, -2.5, 7, 2, 0], [13.75, -18.7, 10.5, 3, 0], [18.8, -18.7, 10.5, 3, 0], [41.45, -18.9, 10.5, 2, 0], [22, -26.9, 14, 4, 0], [44, -26.9, 14, 3, 0], [4.6, -30.4, 14, 3, 0]]) item("pots", { x: k * x, z, y, n, s: x });
      item("stall", { x: k * 21.6, z: 15.6, y: 3.5, dir: 1, c: 0 }); item("stall", { x: k * 6.2, z: 3.9, y: 7, dir: 0, c: 1 }); item("stall", { x: k * 33.2, z: -19.4, y: 10.5, dir: 0, c: 2 });
      item("bench", { x: k * 12.4, z: 20.4, y: 3.5 }); item("bench", { x: k * 28.8, z: 4.6, y: 7 }); item("bench", { x: k * 22.6, z: -11.6, y: 10.5 }); item("bench", { x: k * 13, z: -28.4, y: 14 }); item("bench", { x: k * 43, z: -28.4, y: 14 });
      item("tree", { x: k * 48.4, z: 18.6, y: 3.5, s: 0.72 }); item("tree", { x: k * 9.6, z: 4.4, y: 7, s: 0.66 }); item("tree", { x: k * 33.4, z: -11.8, y: 10.5, s: 0.7 }); item("tree", { x: k * 15.4, z: -32.8, y: 14, s: 0.86 }); item("tree", { x: k * 49.6, z: -30.6, y: 14, s: 0.8 });
      // 바닷가: 배·방파석·선창
      boat(K, k * 10, 31, -0.1, 0.4 * k, 5.6, 1.9, k > 0 ? 0 : 1); boat(K, k * 38, 33, -0.2, -0.3 * k, 4.8, 1.7, k > 0 ? 1 : 0); boat(K, k * 47.5, 28.5, -0.1, 1.2 * k, 4.6, 1.6, 0);
      box(k * 29.5, 32.6, 1.8, 0.5, -0.8, 1.35, ST2, { col: SC }); box(k * 17.4, 33.4, 0.5, 1.7, -0.8, 1.3, ST2, { col: SC });
      item("baskets", { x: k * 17, z: 21.0 - 3.4, y: 3.5 }); item("baskets", { x: k * 37.4, z: -2.6, y: 7 }); item("awning", { x: k * 26.6, z: 29.7, w: 3.4, d: 2.6, y: 2.95, dir: 0, c: 0 });
      for (const [x, z, y] of [[24.2, 5.0, 7], [44.6, 20.6, 3.5], [12.4, -9.2, 10.5], [34.4, -25.2, 14]]) { item("pole", { x: k * x, z, y, h: 6.4 }); cyl(k * x, z, 0.12, y - 0.6, y + 6.4, "none", { hid: 1 }); }
      if (k > 0) item("flags", { a: [24.2, 13.1, 5.0], b: [-24.2, 13.1, 5.0], n: 42, sag: 1.7, pal: ["#d2553f", "#f0f0ea", "#2f7f93", "#e4b84a"] });
      item("flags", { a: [k * 12.4, 16.6, -9.2], b: [k * 2.2, 17.8, -31.9], n: 22, sag: 0.7, pal: ["#2f7f93", "#f0f0ea", "#d2553f", "#e4b84a"] });
    }
    // 가운데: 마을 회관(가운뎃골) + 광장의 뭍에 올린 배 + 등대
    { const F = 7, R = 10.5, zN = -10, zS = -3.2; for (const x of [-9.5, 9.5]) wall(x, zN, x, zS - 0.17, 6.4, R, 0.36, P, [[2.6, 4.4, 0, 2.3]], { fy: F, col: "#e9e4d8" });
      wall(-9.5, zS, 9.5, zS, 6.4, R, 0.36, P, [[1.2, 3.0, 1.0, 2.3], [5.0, 7.4, 0, 2.5], [11.6, 14.0, 0, 2.5], [16.0, 17.8, 1.0, 2.3]], { fy: F, col: "#e9e4d8" });
      slab(-9.7, zN + 0.1, 9.7, zS + 0.2, R - 0.3, R, "concrete", null, { col: "#d09a86" }); wall(-9.5, zS, 9.5, zS, R, R + 0.95, 0.24, P, [[4, 6, 0, 3], [13, 15, 0, 3]], { raw: 1, col: "#e9e4d8" });
      item("shelf", { x: -7, z: zN + 0.36, y: F }); item("shelf", { x: 7, z: zN + 0.36, y: F }); for (const q of [-6.4, 6.4]) item("rug", { x: q, z: -5.6, y: F, rot: 0 }); for (const x of [-4.2, 4.2]) box(x, -6.6, 0.24, 0.24, F, R - 0.3, P); box(0, -6.4, 1.6, 0.5, F, F + 1.05, WD); }
    box(0, 1.4, 2.3, 0.85, 7.45, 8.2, "boat", { hid: 1, tag: "wood", nb: 1, sh: [shapeBox(0, 1.4, 1.7, 0.8, 0, 7.55, 8.2), shapeBox(0, 1.4, 2.3, 0.42, 0, 7.6, 8.2)] }); item("boat", { x: 0, z: 1.4, y: 7.45, rot: 0.0, len: 5.4, wid: 1.9, kind: 0, fix: 1 }); for (const a of [-1.3, 1.3]) box(a, 1.4, 0.14, 0.9, 6.8, 7.5, WD);
    cyl(0, -33.2, 2.5, 13.4, 24, "white", { tag: "wall", hid: 1 }); item("lighthouse", { x: 0, z: -33.2, y: 14, r: 2.5, h: 10 });
    box(0, 15.4, 0.35, 1.9, 2.9, 4.7, ST2, { col: SC }); box(0, -18.4, 2.0, 0.3, 9.9, 11.7, ST2, { col: SC });
    // 선창(나무 다리)
    slab(-1.5, 29.5, 1.5, 42.5, 1.06, 1.25, WD, null, { col: "#9b7c55" }); ramp(-1.5, 25.6, 1.5, 29.5, "+z", 0, 1.25, 0, WD, 0, { thin: 0.14, col: "#9b7c55" });
    for (const s of [-1, 1]) for (let i = 0; i < 4; i++) box(s * 1.35, 30 + i * 4, 0.13, 0.13, -4, 2.1, WD);
  }
  function cliffPaint(x, z, h) { const ax = Math.abs(x), gr = Math.max(smooth(-37, -40, z), smooth(55.6, 58, ax) * smooth(24, 18, z)) * smooth(0.6, 2, h); if (z > 22.5 || ax > 56.6 || z < -38.5) return [0, h < 1 ? 0.35 : 0, gr]; if (z < -26) return [Math.max(0, 0.62 - Math.max(0, Math.abs(z + 30.4) - 0.9) * 0.3), 0, smooth(1.6, 3.2, Math.abs(z + 30.4)) * 0.8]; return [0.98, 0, 0]; }
  function cliffFar(x, z, base, d, NZ) { const n = NZ.n2(x * 0.014, z * 0.014), q = NZ.n2(x * 0.05, z * 0.05), side = smooth(-34, -70, z) * smooth(130, 40, Math.abs(x)); return side > 0.01 ? lerp(-9, base + Math.min(d, 90) * 0.22 + n * 9 + q * 2.4, side) : -9; }

  // ── 3. 멈춘 조선소: 마른 도크(-2.5m) 한가운데 짓다 만 배. 마당(2.5m) · 배 안 가운데 층(2.5m) · 갑판과 컨테이너 지붕(5.1~6.5m)
  const YD = { D: -2.5, G: 2.5, K: 6.5 };
  const BARREL = [[0, 0], [0.64, 0.1], [0.28, 0.6]];
  function yardGround(x, z) {
    const ax = Math.abs(x); let h = YD.G;
    if (z > -30 && z < 30) h = ax <= 11 ? YD.D : ax < 12 ? lerp(YD.D, YD.G, ax - 11) : YD.G;
    if (z <= -29 && z > -30 && ax < 12) h = Math.max(h, lerp(YD.D, YD.G, clamp(-29 - z, 0, 1)));
    if (z >= 30) h = ax < 12 ? -5 : z < 36 ? YD.G : lerp(YD.G, -5, clamp(z - 36, 0, 1));
    if (ax > 57) h = lerp(h, -5, clamp(ax - 57, 0, 1) * (z > -34 ? 1 : 0));
    return h;
  }
  function buildYard(K) {
    const { box, wall, slab, ramp, inv, crate, cyl } = K, { D, G, K: DK } = YD, CO = "concrete", HU = "hull", TI = "tin", RU = "rust", WD = "planks", CC = "#c0cad6", RD = "#a4412f", HB = "#5b87a3", item = (k, o) => { K.item(k, o); if (k === "barrels") for (const [a, b] of BARREL) cyl(o.x + a, o.z + b, 0.3, o.y, o.y + 0.9, "none", { hid: 1, tag: "metal" }); else if (k === "spool") cyl(o.x, o.z, 0.8, o.y, o.y + 1.0, "none", { hid: 1, tag: "wood" }); else if (k === "tires") cyl(o.x, o.z, 0.42, o.y, o.y + 0.9, "none", { hid: 1 }); else if (k === "gas") box(o.x, o.z, 0.38, 0.16, o.y, o.y + 1.3, "metal", { hid: 1, nb: 1 }); };
    inv(0, -37.5, 58, 0.5, -6, 40); inv(0, 35.6, 58, 0.5, -6, 40); inv(-56.4, 0, 0.5, 60, -6, 40); inv(56.4, 0, 0.5, 60, -6, 40);
    // 도크 벽·끝·물막이 문
    for (const k of [-1, 1]) box(k * 11.5, 0, 0.62, 31.4, D - 0.6, G + 0.05, CO, { col: CC }); box(0, -29.5, 11, 0.62, D - 0.6, G + 0.05, CO, { col: CC }); box(0, 30.4, 10.87, 1.0, -5.4, G + 0.05, RU);
    for (const k of [-1, 1]) box(k * 34.5, 36.4, 23, 0.6, -5.4, G + 0.05, CO, { col: CC });
    box(0, 31.3, 11.9, 0.07, G, G + 1.0, RU, { nb: 1 }); inv(0, 31.75, 12, 0.3, -6, 12);
    // ── 짓다 만 배: 옆판 + 가운데 층 + 갑판 + 조타실 + 뱃머리
    const z0 = -22, z1 = 18, X = 6;
    box(0, -2, 5.6, 19.8, -1.2, 2.2, HU, { hid: 1 }); slab(-5.8, z0, 5.8, z1, 2.2, G, RU);
    for (let i = 0; i < 9; i++) box(0, -20 + i * 4.6, 3.6, 0.45, D, -1.2, CO, { col: "#a9a498" });
    for (const k of [-1, 1]) {
      // z 로 -22 부터: 갑판 틈(다리) -14.2~-11.8, 문 1~3, 문 11.4~13.2, 갑판 틈 14~15.4
      box(k * X, (z0 + z1) / 2, 0.17, (z1 - z0) / 2 + 0.17, -1.2, 1.7, HU, { col: RD }); wall(k * X, z0, k * X, z1, 1.7, DK, 0.34, HU, [[23, 25, 0, 2.2], [33.4, 35.2, 0, 2.2]], { fy: G, raw: 1, col: HB });
      wall(k * X, z0, k * X, z1, DK, DK + 1.0, 0.2, HU, [[7.8, 10.2, 0, 3], [36, 37.4, 0, 3]], { fy: DK, raw: 1, col: HB });
      ramp(k > 0 ? 4.0 : -5.75, -8, k > 0 ? 5.75 : -4.0, -1.5, "-z", G, DK, G, "paintm", 14, { col: "#a9b4b8" });
      // 뱃머리(꺾인 옆판)
      { const a = Math.atan2(k * 6, 8), cx = k * 3.05, cz = z1 + 4, L = 5.05; for (const [y0, y1, th, c] of [[-1.2, 1.7, 0.17, RD], [1.7, DK + 1.0, 0.17, HB]]) box(cx, cz, th, L, y0, y1, HU, { rot: -a, col: c }); }
    }
    for (const [a, b, w] of [[z1, z1 + 1, 5.15], [z1 + 1, z1 + 2, 4.4], [z1 + 2, z1 + 3, 3.65], [z1 + 3, z1 + 4, 2.9], [z1 + 4, z1 + 5, 2.15], [z1 + 5, z1 + 6, 1.4], [z1 + 6, z1 + 7, 0.65]]) { slab(-w, a, w, b, DK - 0.3, DK, RU, null, { vd: 1 }); box(0, (a + b) / 2, w - 0.2, (b - a) / 2, -1.2, DK - 0.3, HU, { hid: 1 }); }
    item("bowdeck", { z0: z1, z1: z1 + 7.9, w0: X - 0.12, w1: 0.05, y0: DK - 0.3, y1: DK }); box(0, z1 + 7.98, 0.21, 0.21, -1.2, 1.7, HU, { rot: Math.PI / 4, col: RD }); box(0, z1 + 7.98, 0.21, 0.21, 1.7, DK + 1.06, HU, { rot: Math.PI / 4, col: HB });   // 그림 갑판은 뱃전 곡선대로 한 장, 앞날은 기둥으로 여밈
    box(0, z0, X - 0.17, 0.17, -1.2, 1.7, HU, { col: RD }); wall(-X, z0, X, z0, 1.7, DK + 1.0, 0.34, HU, [], { fy: G, col: HB }); wall(-5.8, z1, 5.8, z1, G, DK - 0.3, 0.2, RU, []);
    for (const z of [-9.2, 6]) wall(-5.8, z, 5.8, z, G, DK - 0.3, 0.2, RU, [[4.9, 6.7, 0, 2.2]], { fy: G, raw: 1 });
    slab(-5.8, z0, 5.8, -8, DK - 0.3, DK, RU); slab(-4.0, -8, 4.0, -1.5, DK - 0.3, DK, RU); slab(-5.8, -1.5, 5.8, z1, DK - 0.3, DK, RU, [-2.4, 7.6, 2.4, 12.4]);
    for (const [x, z, a, b] of [[0, 7.5, 2.5, 0.08], [0, 12.5, 2.5, 0.08], [-2.5, 10, 0.08, 2.5], [2.5, 10, 0.08, 2.5]]) box(x, z, a, b, DK, DK + 0.5, RU);
    { const y = DK, r = 9.5; wall(-4.2, -15.2, 4.2, -15.2, y, r, 0.2, "white", [[1.0, 2.6, 1.0, 2.1], [3.4, 5.0, 0, 2.15], [5.8, 7.4, 1.0, 2.1]], { fy: y, raw: 1 }); wall(-4.2, -21.4, 4.2, -21.4, y, r, 0.2, "white", [], { fy: y });
      for (const k of [-1, 1]) wall(k * 4.2, -21.4, k * 4.2, -15.3, y, r, 0.2, "white", [[0.8, 2.2, 1.0, 2.1], [3.4, 4.9, 0, 2.15]], { fy: y, raw: 1 }); slab(-4.6, -21.8, 4.6, -14.7, r, r + 0.18, RU); box(0, -20.4, 1.4, 0.35, y, y + 1.05, "paintm"); item("mast", { x: 0, z: -18.6, y: r + 0.18 }); }
    crate(0, -4.8, DK, 1.1, 0.2); for (const q of [-3.6, 3.6]) { box(q, 3.0, 0.9, 0.5, DK, DK + 1.15, "paintm", { col: "#c7b48a" }); item("mach", { x: q, z: 3, a: 0.9, b: 0.5, y: DK, h: 1.15 }); } for (const z of [-18, -13, -5, 0.5, 9, 15]) for (const q of [-1, 1]) item("rib", { x: q * 5.78, z, y0: G, y1: DK - 0.3, sd: q }); for (const z of [-15.6, -5, 1.5, 13.6]) item("cage", { x: 0, z, y: DK - 0.3 }); for (const z of [18.8, 20.6, 22.4, 24.0]) for (const q of [-1, 1]) item("rib", { x: q * (6.05 - (z - 18) * 0.75), z, y0: DK, y1: DK + 2.5, sd: q, top: 1 }); item("barrels", { x: 4.4, z: -19.6, y: G, s: 3 }); item("spool", { x: -4.3, z: -20, y: G }); box(0, 15.6, 1.4, 0.4, DK, DK + 1.1, WD); crate(0, -13.6, G, 1.2, 0.1); crate(0.4, 0.6, G, 1.1, 0.4); crate(-3.6, 9.6, G, 1.0, 0.1); crate(3.6, 9.6, G, 1.0, -0.1);
    for (const k of [-1, 1]) {
      const A = (a, b) => k > 0 ? [a, b] : [-b, -a];
      // 도크로 내려가는 층계 넷
      for (const s of [-1, 1]) { const [a, b] = A(9.4, 10.9); ramp(a, s > 0 ? 18.6 : -26.6, b, s > 0 ? 26.6 : -18.6, s > 0 ? "+z" : "-z", D, G, D, CO, 17, { col: "#c6d0dc" }); slab(a, s > 0 ? 26.6 : -28.9, b, s > 0 ? 29.4 : -26.6, G - 0.3, G, CO, null, { col: "#c6d0dc" }); }
      // 도크 건너는 널판(배 가운데 층)·갑판 다리·컨테이너 다리
      { const [a, b] = A(5.9, 11.8); slab(a, 1.0, b, 3.0, G - 0.12, G + 0.03, WD); slab(a, 11.4, b, 13.2, G - 0.12, G + 0.03, WD); slab(a, -14.1, b + (k > 0 ? 0.8 : 0), -11.9, DK - 0.14, DK, "paintm", null, { col: "#a9b4b8" }); if (k < 0) slab(a - 0.8, -14.1, a, -11.9, DK - 0.14, DK, "paintm", null, { col: "#a9b4b8" }); }
      { const [a, b] = A(12.6, 19.4); ramp(a, -14.1, b, -11.9, k > 0 ? "-x" : "+x", G, DK, G, "paintm", 14, { col: "#a9b4b8" }); }
      { const [a, b] = A(5.9, 21); ramp(a, 14.0, b, 15.4, k > 0 ? "-x" : "+x", 5.1, DK, 4.9, WD, 0, { thin: 0.14, col: "#9b7c55" }); }
      for (const z of [-14.1, -11.9]) for (const x of [8.2, 12.4]) box(k * x, z, 0.09, 0.09, x > 12 ? G : D, DK + 1.0, RU);
      // ── 철공소(16×20)
      { const x0 = k > 0 ? 25 : -41, x1 = k > 0 ? 41 : -25, a = -28, b = -8, R = 8.8, inn = k * 25, out = k * 41, m = q => k > 0 ? q : [16 - q[1], 16 - q[0], q[2], q[3]], c = { fy: G, raw: 1 };
        wall(inn, a, inn, b, 1.9, R, 0.24, TI, [[1.4, 3.6, 4.0, 5.3], [8, 12, 0, 3.6], [15, 17, 1.1, 2.3]], c); wall(out, a, out, b, 1.9, R, 0.24, TI, [[2, 4.4, 4.2, 5.3], [9, 11.2, 0, 2.4]], c);
        wall(x0, b, x1, b, 1.9, R, 0.24, TI, [m([5.4, 9.4, 0, 3.6]), m([12, 14, 1.1, 2.3])], c); wall(x0, a, x1, a, 1.9, R, 0.24, TI, [m([3, 5, 0, 2.4])], c);
        slab(x0 - 0.4, a - 0.4, x1 + 0.4, b + 0.4, R, R + 0.2, TI, [(x0 + x1) / 2 - 1.3, -23, (x0 + x1) / 2 + 1.3, -12]); for (const z of [-25.5, -22, -18.5, -15, -11.5]) item("truss", { x: (x0 + x1) / 2, z, w: 15.8, y: R, sd: k });
        slab(x0 + 0.12, a + 0.12, x1 - 0.12, -21, 5.5, 5.7, "paintm", null, { col: "#9aa5a8" }); const [p, q] = A(38.6, 40.6); ramp(p, -21, q, -14.6, "-z", G, 5.7, G, "paintm", 11, { col: "#a9b4b8" });
        for (const x of [28.5, 32, 35.5]) box(k * x, -21.1, 1.2, 0.05, 5.7, 6.6, "paintm", { col: "#e0b04a" }); for (const x of [30, 36]) box(k * x, -21.2, 0.14, 0.14, G, 5.5, RU);
        box(k * 32.6, -15.4, 1.5, 0.7, G, G + 1.25, "paintm", { col: "#a8c0ae" }); item("mach", { x: k * 32.6, z: -15.4, a: 1.5, b: 0.7, y: G, h: 1.25 }); box(k * 28.4, -12.0, 0.6, 1.4, G, G + 1.2, "paintm", { col: "#a8c0ae" }); item("mach", { x: k * 28.4, z: -12, a: 0.6, b: 1.4, y: G, h: 1.2 }); crate(k * 36.6, -10.2, G, 1.15, 0.2); item("plates", { x: k * 34.5, z: -24.8, y: G }); box(k * 34.5, -24.8, 1.6, 0.9, G, G + 0.7, RU, { hid: 1 }); box(k * 30, -24.6, 0.8, 0.45, 5.7, 6.8, "paintm", { col: "#a8c0ae" }); item("mach", { x: k * 30, z: -24.6, a: 0.8, b: 0.45, y: 5.7, h: 1.1 }); }
      // ── 컨테이너 마당
      const con = (x, z, al, lv, col) => { box(k * x, z, al ? 3.03 : 1.22, al ? 1.22 : 3.03, G + lv * 2.6, G + 2.6 + lv * 2.6, "contain", { col, tag: "metal", tile: 2.6 }); item("cont", { x: k * x, z, y: G + lv * 2.6, al, col }); };
      con(23.6, 14.7, 1, 0, "#b5553f"); con(29.8, 14.7, 1, 0, "#3f7a86"); con(31.0, 14.7, 1, 1, "#c9a24a"); con(36.4, 19.0, 0, 0, "#7d8a5c"); con(24.6, 25.6, 1, 0, "#4c6f93"); con(31.4, 27.2, 0, 0, "#b5553f"); con(31.4, 27.2, 0, 1, "#9aa0a0"); con(41.6, 27, 1, 0, "#c9a24a"); con(40.8, 7.4, 1, 0, "#3f7a86");
      { const [a, b] = A(21.6, 23.2); ramp(a, 15.9, b, 22.2, "-z", G, 5.1, G, WD, 0, { col: "#9b7c55" }); } { const [a, b] = A(34.2, 35.2); ramp(k > 0 ? 32.8 : -35.2, 16.4, k > 0 ? 35.2 : -32.8, 17.8, k > 0 ? "-x" : "+x", 5.1, 5.1, 4.9, WD, 0, { thin: 0.12, col: "#9b7c55" }); }
      // 마당 엄폐물: 철판 더미·강관·콘크리트 막이
      for (const [x, z, a, b] of [[17.4, -4.6, 1.7, 0.8], [18.6, 7.2, 0.8, 1.7]]) { { const c = box(k * x, z, a, b, G, G + 1.44, RU, { hid: 1, nb: 1 }), r = Math.min(a, b) / 3.02, ax = a > b; c.sh = [[1, 0, 2], [0.67, 2, 3.73], [0.34, 3.73, 5.45]].map(([w, p, q]) => shapeBox(c.x, z, ax ? a : a * w, ax ? b * w : b, 0, G + p * r, G + q * r)); } item("pipes", { x: k * x, z, y: G, a, b, h: 1.15 }); }
      for (const [x, z, a, b, h] of [[15.2, 24.6, 1.6, 0.35, 1.2], [21, -20.4, 0.35, 1.8, 1.7], [27.4, 1.6, 0.35, 2.1, 1.75], [33.6, 4.6, 1.9, 0.35, 1.2], [36.2, -3.6, 1.9, 0.35, 1.75], [16.2, -25.4, 1.7, 0.35, 1.2]]) { if (h < 1.5) { box(k * x, z, a, b, G - 0.3, G + h, x > 30 ? RU : WD, { hid: 1, tag: x > 30 ? "metal" : "wood" }); item("stack", { x: k * x, z, a, b, y: G, h, kd: x > 30 ? 1 : 0 }); continue; } box(k * x, z, a, b, G - 0.3, G + h, CO, { col: "#c6d0dc" }); item("hazard", { x: k * x, z, a, b, y: G + h - 0.3 }); }
      crate(k * 22.4, -5.8, G, 1.2, 0.2); crate(k * 43.4, -5.0, G, 1.15, 0.1); crate(k * 27.6, 8.8, G, 1.0, 0.25); crate(k * 20.6, 31.4, G, 1.15, 0.2); crate(k * 36.8, 32, G, 1.1, 0.3);
      wall(k * 46.4, -36.8, k * 46.4, 35, 1.9, 5.9, 0.4, CO, [[12.4, 15.4, 0, 9], [35.4, 38.8, 0, 9], [57, 60, 0, 9]], { fy: G, col: "#c6d0dc", raw: 1 });
      // 마당 살림: 기름통·전선 감개·타이어·산소통·바닥 노란 줄·풀
      for (const [x, z] of [[24.2, -6.2], [42.6, -14], [33.4, 21.6], [15.6, 6.4], [38.4, 33.2], [27, -31.4]]) item("barrels", { x: k * x, z, y: G, s: x }); for (const [x, z] of [[19.6, -30.6], [21.6, 3.4], [44.2, 16.6], [28.4, 31.6]]) item("spool", { x: k * x, z, y: G }); for (const [x, z] of [[24.4, 10.6], [43.6, 4], [17.6, 28.6]]) item("tires", { x: k * x, z, y: G }); item("gas", { x: k * 26.2, z: -26.4, y: G }); item("gas", { x: k * 40, z: -13.4, y: G });
      item("mark", { a: [k * 13.1, -28.5], b: [k * 13.1, 29], w: 0.1, y: G }); item("mark", { a: [k * 21.9, -7], b: [k * 21.9, 10.5], w: 0.07, y: G }); item("mark", { a: [k * 24, -7], b: [k * 41, -7], w: 0.07, y: G }); item("mark", { a: [k * 14, 23.4], b: [k * 46, 23.4], w: 0.07, y: G });
      item("scaf", { x: k * 7.0, z0: -21.4, z1: -15.6, y: D, top: DK + 0.9, sd: k }); item("scaf", { x: k * 7.0, z0: 4.2, z1: 10.2, y: D, top: DK + 0.9, sd: k }); for (const [a, b] of [[-21.4, -15.6], [4.2, 10.2]]) for (let q = 0; q < 4; q++) cyl(k * 7.6, a + (b - a) * q / 3, 0.05, D - 0.5, DK + 0.9, "none", { hid: 1, tag: "metal" });
      // 문형 크레인 다리
      for (const z of [-5.2, 5.2]) box(k * 14.2, z, 0.42, 0.42, G, 13.4, "paintm", { col: "#e0a84a" }); box(k * 14.2, 0, 0.35, 5.6, 13.4, 14.2, "paintm", { col: "#e0a84a", nb: 1 });
      item("bollard", { x: k * 13.4, z: 27.6, y: G }); item("bollard", { x: k * 24, z: 34.4, y: G }); item("bollard", { x: k * 40, z: 34.4, y: G }); item("pole", { x: k * 44.9, z: -31.4, y: G, h: 7.2 }); cyl(k * 44.9, -31.4, 0.12, G - 0.6, G + 7.2, "none", { hid: 1 }); item("pole", { x: k * 45, z: 11, y: G, h: 7.2 }); cyl(k * 45, 11, 0.12, G - 0.6, G + 7.2, "none", { hid: 1 });
      boat(K, k * 8.4, -8.7, D - 0.08, 0.1 * k + 1.57, 4.6, 1.6, k > 0 ? 0 : 1);
    }
    for (const z of [-1.3, 1.3]) box(0, z, 17, 0.3, 14.2, 15.6, "paintm", { col: "#e0a84a", nb: 1 });
    item("hook", { x: 2.2, z: 0, y: 14.4, y2: 10.6 }); box(0, -33.6, 2.2, 0.4, 1.9, 4.3, CO, { col: "#c6d0dc" });
  }
  function yardPaint(x, z, h) { const ax = Math.abs(x), g = smooth(-32.6, -36.5, z) + 0.8 * smooth(52.6, 55.8, ax); return [h < 0 ? 0 : clamp(0.45 - Math.abs(ax - 20) * 0.02 - (ax > 26 && z < -6 ? 0.4 : 0), 0.0, 0.6), 0, h > 2 ? Math.min(1, g) : 0]; }
  function yardFar(x, z, base, d, NZ) { const t = smooth(-30, -60, z), n = NZ.n2(x * 0.013, z * 0.013), q = NZ.n2(x * 0.05, z * 0.05); return t > 0.01 ? lerp(-9, 2.4 + smooth(12, 90, d) * (22 + n * 14) + q * 2 * smooth(12, 40, d), t * smooth(190, 90, Math.abs(x))) : -9; }

  // 그리기만: 골목에 반쯤 묻힌 돌길 · 언덕의 바람결 · 멀리 이어지는 모래언덕
  function dunePaint(x, z, h) {
    const ax = Math.abs(x), cl = (v, a, b) => v < a ? a : v > b ? b : v, d = Math.min(Math.max(Math.abs(z - 0.3) - 1.4, 0), Math.max(Math.hypot(ax, z - 3.5) - 5.5, 0), ax > 42 && ax < 50 ? Math.max(Math.abs(ax - 46) - 1.2, 0) + (z > 0 && z < 20 ? 0 : 9) : 9, ax > 20 && ax < 29 && z > 0 && z < 19 ? Math.max(Math.abs(ax - 26.4) - 0.9, 0) : 9);
    const flat = Math.abs(h - 4) < 0.35 ? 1 : 0; return [flat * cl(0.66 - d * 0.16, 0, 1), h > 4.6 ? 1 : h < 3 ? 0.55 : 0.22];
  }
  function duneFar(x, z, base, d, NZ) {
    const t = Math.max(0, Math.min(1, (34 - z) / 60)), inl = t * t * (3 - 2 * t), k = Math.min(1, d / 70), r = 1 - Math.abs(NZ.n2(x * 0.011 + z * 0.004, z * 0.016)), q = NZ.n2(x * 0.03, z * 0.034);
    return base + inl * k * (r * r * 17 - 3 + q * 2.2) - (1 - inl) * Math.min(d * 0.16, 13);
  }
  const TIDE_DEFS = {
    dune: {
      id: "dune", name: "모래언덕 마을", desc: "사막 바닷가 흙집 마을 · 언덕·골목·마른 물길 세 층", cx: 0, cz: 0, r0: 9999, r1: 9999, g: 4, hw: 61, hd: 46, places: [["우물 마당", 0, 0], ["언덕 마을", 0, -25], ["마른 물길", 0, 30], ["모래톱", 0, 43], ["흙담집", -30, -8], ["흙담집", 30, -8], ["소금 창고", -36, 13], ["소금 창고", 36, 13]],
      hf: { x0: -90, z0: -70, r: 1, nx: 181, nz: 141 }, ground: duneGround, build: buildDune,
      gmat: ["sand", "cobble"], paint: dunePaint, far: duneFar,
      tide: [[0, -0.6], [25, -0.6], [47, 1.5], [70, 1.5], [92, 4.7], [114, 4.7], [138, 6.9], [150, 6.9]],
      sp4: [[[-57, -2], [-59, 1], [-57, 4], [-59, 7]], [[57, -2], [59, 1], [57, 4], [59, 7]]],
      way: mirrorWay([[57, 2, 4], [55, -12, 4], [55, 16, 4], [43, -12, 6], [43, -23, 8], [34, -27, 8], [24, -22, 8], [14, -24, 8], [6, -21.5, 8], [18, -30, 8.5], [31, -7, 4], [30, -8, 6.95], [32, -10, 9.85], [28, -6, 9.85], [17, -12, 4], [20, -15, 8], [38, -2, 4], [24, -2, 4], [18, 7, 4], [14, 0, 4], [28, 11, 4], [34, 16.5, 4], [43, 9, 4], [47, 17, 4], [46, 25, 2.2], [46, 33, 0.4], [34, 31, 0], [24, 25, 0], [15, 26, 1.6], [12, 34, 0.4], [6, 25, 0], [5, 13, 4], [9, 18, 4], [30, 41, 4.9], [14, 44.5, 5.2]], [[0, -13, 8], [0, -8, 4], [0, -1, 4], [0, 25, 4], [0, 38, 4], [0, 45, 5.2]]),
      lanes: mirrorLanes([
        [[-55, -12, 4], [-43, -12, 6], [-34, -27, 8], [-14, -24, 8], [6, -21.5, 8], [24, -22, 8]],
        [[-55, -12, 4], [-38, -2, 4], [-31, -7, 4], [-30, -8, 6.95], [-32, -10, 9.85], [0, -13, 8]],
        [[-51, 0.2, 4], [-38, -2, 4], [-24, -2, 4], [0, -1, 4], [24, -2, 4]],
        [[-47, 17, 4], [-34, 16.5, 4], [-18, 7, 4], [5, 13, 4], [18, 7, 4]],
        [[-47, 17, 4], [-46, 25, 2.2], [-34, 31, 0], [-12, 34, 0.4], [12, 34, 0.4], [34, 31, 0]],
        [[-46, 33, 0.4], [-30, 41, 4.9], [0, 45, 5.2], [30, 41, 4.9]],
      ]),
    },
    cliff: {
      id: "cliff", name: "절벽 계단마을", desc: "바닷가 언덕의 다섯 단 골목 · 지붕이 윗동네 길", cx: 0, cz: 0, r0: 9999, r1: 9999, g: 7, hw: 56, hd: 43, places: [["꼭대기 길", 0, -31], ["지붕 골목", -20, -15], ["지붕 골목", 20, -15], ["마을 회관", 0, -4], ["어시장", 0, 13], ["선창", 0, 31]],
      hf: { x0: -90, z0: -70, r: 1, nx: 181, nz: 141 }, ground: cliffGround, build: buildCliff, gmat: ["sand", "cobble"], gcol: "#ddd6c8", btint: [1.12, 1.12, 1.12], paint: cliffPaint, far: cliffFar,
      tide: [[0, -0.6], [25, -0.6], [47, 1.8], [70, 1.8], [92, 5.2], [114, 5.2], [138, 8.5], [150, 8.5]],
      sp4: [[[-51, -8], [-54, -6], [-51, -4], [-54, -2]], [[51, -8], [54, -6], [51, -4], [54, -2]]],
      way: mirrorWay([[51, -2, 7], [42, 0, 7], [34, 0, 7], [24, 0, 7], [15, -1, 7], [28, -6, 7], [42, -7, 8.8], [42, -14, 10.5], [32, -14, 10.5], [24, -14, 10.5], [16, -14, 10.5], [28, -8, 10.5], [17, -22, 10.5], [41, -22, 10.5], [30, -23, 12.2], [30, -29, 14], [17, -29, 14], [6, -29, 14], [40, -29, 14], [51, 9, 5.2], [50, 15, 3.5], [40, 16, 3.5], [27, 14, 3.5], [27, 9, 5.2], [14, 16, 3.5], [14, 9, 3.5], [38, 9, 3.5], [40, 25, 1.7], [40, 30, 0], [26, 25, 0], [26, 30.5, 0], [14, 25, 1.7], [14, 29.5, 0], [6, 27, 0], [6, 15, 3.5]], [[0, 9, 5.2], [0, 4, 7], [0, -5, 7], [0, -14, 10.5], [0, -28.5, 14], [0, 19, 3.5]]),
      lanes: mirrorLanes([
        [[-51, -2, 7], [-42, -14, 10.5], [-30, -29, 14], [0, -28.5, 14], [30, -29, 14], [42, -14, 10.5]],
        [[-42, 0, 7], [-42, -14, 10.5], [-24, -14, 10.5], [0, -14, 10.5], [24, -14, 10.5], [42, -14, 10.5]],
        [[-51, -2, 7], [-34, 0, 7], [-15, -1, 7], [0, 4, 7], [15, -1, 7], [34, 0, 7]],
        [[-51, -2, 7], [-34, 0, 7], [-28, -6, 7], [-28, -8, 10.5], [0, -14, 10.5]],
        [[-50, 15, 3.5], [-40, 16, 3.5], [-27, 14, 3.5], [-6, 15, 3.5], [6, 15, 3.5], [27, 14, 3.5], [40, 16, 3.5]],
        [[-50, 15, 3.5], [-40, 30, 0], [-14, 29.5, 0], [6, 27, 0], [14, 29.5, 0], [40, 30, 0]],
      ]),
    },
    yard: {
      id: "yard", name: "멈춘 조선소", desc: "마른 도크의 짓다 만 배 · 컨테이너와 크레인", cx: 0, cz: 0, r0: 9999, r1: 9999, g: 2.5, hw: 56, hd: 37, places: [["짓다 만 배", 0, 0], ["뱃머리", 0, 22], ["북쪽 마당", 0, -31], ["철공소", -33, -18], ["철공소", 33, -18], ["컨테이너", -30, 20], ["컨테이너", 30, 20]],
      hf: { x0: -90, z0: -70, r: 1, nx: 181, nz: 141 }, ground: yardGround, build: buildYard, grass: 1, gmat: ["concrete", "rock"], gcol: "#d6e0ee", btint: [0.7, 0.66, 0.62], paint: yardPaint, far: yardFar,
      tide: [[0, -3], [25, -3], [47, -0.4], [70, -0.4], [92, 3.45], [114, 3.45], [138, 5.95], [150, 5.95]],
      sp4: [[[-50, -3], [-53, -1], [-50, 2], [-53, 4]], [[50, -3], [53, -1], [50, 2], [53, 4]]],
      way: mirrorWay([[50, 0, 2.5], [42, 0, 2.5], [32, -5, 2.5], [31, 8, 2.5], [22, 2, 2.5], [15, 2, 2.5], [22, -13, 2.5], [22, -28, 2.5], [33, -12, 2.5], [33, -18, 2.5], [30, -23, 5.7], [44, -20, 2.5], [44, 20, 2.5], [36, 26, 2.5], [28, 21, 2.5], [18, 20, 2.5], [22, 14.7, 5.1], [28, 14.7, 5.1], [15, 29, 2.5], [8.5, 22, -2.5], [8, 6, -2.5], [7.6, -14, -2.5], [8, -24, -2.5], [4.6, -11, 6.5], [4.6, 5, 6.5], [4.4, 16, 6.5], [3, 2, 2.5], [2, 12, 2.5], [14, -13, 5.2], [50, 22, 2.5], [50, -23, 2.5]], [[0, -11, 6.5], [0, 5, 6.5], [0, 20, 6.5], [0, -18, 6.5], [0, -6, 2.5], [0, -31.5, 2.5], [0, 30.4, 2.5]]),
      lanes: mirrorLanes([
        [[-50, -23, 2.5], [-44, -20, 2.5], [-22, -28, 2.5], [0, -31.5, 2.5], [22, -28, 2.5], [44, -20, 2.5]],
        [[-50, 0, 2.5], [-33, -12, 2.5], [-22, -13, 2.5], [-14, -13, 5.2], [0, -11, 6.5], [14, -13, 5.2], [22, -13, 2.5]],
        [[-50, 0, 2.5], [-32, -5, 2.5], [-15, 2, 2.5], [-3, 2, 2.5], [3, 2, 2.5], [15, 2, 2.5], [32, -5, 2.5]],
        [[-50, 0, 2.5], [-31, 8, 2.5], [-28, 21, 2.5], [-22, 14.7, 5.1], [-4.4, 16, 6.5], [0, 5, 6.5], [4.4, 16, 6.5]],
        [[-50, 22, 2.5], [-36, 26, 2.5], [-18, 20, 2.5], [-15, 29, 2.5], [0, 30.4, 2.5], [15, 29, 2.5], [36, 26, 2.5]],
        [[-18, 20, 2.5], [-8.5, 22, -2.5], [-8, 6, -2.5], [-7.6, -14, -2.5], [-8, -24, -2.5], [-22, -28, 2.5]],
      ]),
    },
  };
  function mirrorWay(a, mid) { return a.concat(a.map(p => [-p[0], p[1], p[2]]), mid || []); }
  function mirrorLanes(a) { return a; }
  Object.assign(DUEL_MAPS, TIDE_DEFS);
  function resolveDuelMap(seed, dm, mode) {
    if (mode === "tide4") { const L = TIDE_MAP_IDS.filter(i => DUEL_MAPS[i]); return L.includes(dm) ? dm : L[Math.floor(rng(seed * 97 + 13)() * L.length)]; }
    if (TIDE_DEFS[dm]) dm = "square";
    if (dm === "rnd") return DUEL_MAP_IDS[Math.floor(rng(seed * 97 + 13)() * DUEL_MAP_IDS.length)];
    return DUEL_MAPS[dm] ? dm : "square";
  }
  // 12/15 규칙(BK '섬 변형 먼저'): 같은 섬, 있는 것만 다르게 씀. 기본("")은 예전과 한 글자도 같은 판(같은 씨앗 = 같은 결과)
  // tide = 빠른 밀물(기다림·좁혀짐 시간 1/1.5) · snipe = 저격수 섬(총은 저격총·카빈·권총만: 같은 탄 종류끼리 바꿔 탄약 짝이 맞음, 산탄 상자는 무거운 탄)
  const RULES = { "": 1, tide: 1, snipe: 1 };
  const RULE_NAME = { "": "보통", tide: "빠른 밀물", snipe: "저격수 섬" };
  const RULE_DESC = { "": "늘 하던 판", tide: "밀물이 1.5배 빨리 · 짧고 굵게", snipe: "저격총·카빈·권총만 · 멀리서 겨루기" };
  const SNIPE_GUN = { smg: "pistol", revolver: "pistol", rifle: "carbine", shotgun: "carbine", battle: "sniper", marksman: "sniper", lmg: "carbine", autopistol: "pistol", twin: "carbine", bow: "carbine" };
  const BLEED = 30, REVIVE_T = 4, REVIVE_R = 2.3, REVIVE_HP = 30;   // 쓰러짐: 30초 버팀, 동료가 4초 붙잡으면 30 체력으로 일어남

  // 밀물(안전 구역) 단계: 기다림 → 좁혀짐. 처음부터 섬의 약 2/3 원(165m)으로 시작해 바깥 해안은 잠긴 풍경, 첫 교전 앞당김
  const ZONE_PHASES = [
    { wait: 85, shrink: 70, r: 120, dps: 2 },
    { wait: 70, shrink: 60, r: 78, dps: 4 },
    { wait: 52, shrink: 48, r: 44, dps: 7 },
    { wait: 38, shrink: 38, r: 22, dps: 11 },
    { wait: 28, shrink: 38, r: 0, dps: 16 },
  ];
  const ZONE_R0 = 165;           // 첫 원: 섬 약 2/3(바깥 해안은 잠긴 풍경)
  const TS = 2.1;                // 봇 '판 흐름' 시각 배율(예전 4분 판 기준 숫자 × TS)

  // ───────── 섬 만들기 ─────────
  const ISLAND_R = 225;          // 바닷가까지 대략 반지름(지름 약 450m, 예전 132의 1.7배)
  const MAP = 580;               // 높이 격자 한 변(m)
  const RES = 2.0;               // 격자 간격(넓어진 만큼 2m: 꼭짓점 수 ≈ 예전 1.6배)
  const N = Math.round(MAP / RES) + 1;

  function buildWorld(seed, rgOn) {
    const R = rng(seed);
    const nz = makeNoise(seed);
    const H = new Float32Array(N * N);
    const rot = R() * Math.PI * 2;
    // 우리 장소 8곳(각도는 씨앗마다 돌아감). 섬 1.7배(12/13): 예전 5곳은 거리 ×1.7, 새 3곳(귤밭 농가·돌깨는 골·구름재 관측소)은 우리가 지은 곳
    const at = (ang, d) => ({ x: Math.cos(rot + ang) * d, z: Math.sin(rot + ang) * d });
    const L = [
      { id: "lighthouse", name: "빈등대", ...at(0.2, 177), r: 13, flat: 5.2 },
      { id: "pier", name: "소금부두", ...at(2.25, 190), r: 16, flat: 1.7 },
      { id: "village", name: "갈매기 마을", ...at(2.6, 106), r: 26, flat: 3.4 },
      { id: "radio", name: "봉우리 무전탑", ...at(4.5, 58), r: 11, flat: null },
      { id: "cave", name: "숨은굴", ...at(5.3, 146), r: 12, flat: null },
      { id: "farm", name: "귤밭 농가", ...at(1.15, 118), r: 22, flat: 3.8 },
      { id: "quarry", name: "돌깨는 골", ...at(3.72, 128), r: 17, flat: 3.2 },
      { id: "obs", name: "구름재 관측소", ...at(5.95, 98), r: 10, flat: null },
    ];
    const LM = id => L.find(l => l.id === id);
    const radio = LM("radio"), cave = LM("cave"), quarry = LM("quarry"), obs = LM("obs");
    function rawH(x, z) {
      const d = Math.hypot(x, z) / ISLAND_R;
      const coast = 1 + 0.15 * nz.fbm(x * 0.0065 + 11, z * 0.0065 - 7, 3) + 0.045 * nz.n2(x * 0.028, z * 0.028);
      const dd = d / coast;
      const land = 1 - smooth(0.52, 1.0, dd);
      const hills = (nz.fbm(x * 0.0105 + 3, z * 0.0105 + 9, 4) * 0.5 + 0.5) * 9.5;
      const rid = 1 - Math.abs(nz.n2(x * 0.0085 - 4, z * 0.0085 + 2));
      const ridge = Math.pow(rid, 3) * 11 * smooth(0.58, 0.25, dd);
      let h = -7 + land * (8.6 + hills * land + ridge);
      const bump = (lm, a, s) => { const b = Math.hypot(x - lm.x, z - lm.z); return a * Math.exp(-(b * b) / (2 * s * s)); };
      h += bump(radio, 14, 30) * land;    // 무전탑 봉우리
      h += bump(cave, 7, 16) * land;      // 숨은굴 바위 둔덕
      h += bump(quarry, 11, 30) * land;   // 돌깨는 골: 언덕을 파 들어간 자리(가운데는 아래서 깎음)
      h += bump(obs, 9, 20) * land;       // 구름재 관측소 언덕
      h += nz.n2(x * 0.09, z * 0.09) * 0.35 * land;   // 잔 굴곡
      return h;
    }
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -MAP / 2 + i * RES, z = -MAP / 2 + j * RES;
      H[j * N + i] = rawH(x, z);
    }
    const world = { seed, H, N, RES, MAP, ISLAND_R, landmarks: L, colliders: [], props: [], grid: null, roads: [], rooms: [] };
    // 장소 자리 평평하게(돌깨는 골은 둘레를 가파르게 깎아 '파인 자리')
    for (const lm of L) {
      if (lm.flat == null) { lm.y = heightAt(world, lm.x, lm.z); continue; }
      const target = lm.id === "quarry" ? lm.flat + 1.2 : Math.max(lm.flat, lm.id === "pier" ? 1.7 : heightAt(world, lm.x, lm.z) * 0.3 + lm.flat * 0.7);
      lm.y = target;
      const rr = lm.r * (lm.id === "quarry" ? 1.45 : 1.9);
      eachCell(world, lm.x, lm.z, rr, (k0, x, z) => { const k = smooth(rr, lm.r, Math.hypot(x - lm.x, z - lm.z)); H[k0] = lerp(H[k0], target, k); });
    }
    if (rgOn) world.range = rangeSite(rot);
    buildRoads(world, R, nz);
    if (rgOn) rangeGround(world, nz);
    buildLandmarks(world, R);
    scatterProps(world, R, nz);
    if (rgOn) rangeBuild(world);
    buildGrid(world);
    return world;
  }
  function eachCell(world, cx, cz, rr, fn) {
    const { N, RES, MAP } = world;
    const i0 = Math.floor((cx - rr + MAP / 2) / RES), i1 = Math.ceil((cx + rr + MAP / 2) / RES);
    const j0 = Math.floor((cz - rr + MAP / 2) / RES), j1 = Math.ceil((cz + rr + MAP / 2) / RES);
    for (let j = Math.max(0, j0); j <= Math.min(N - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(N - 1, i1); i++) fn(j * N + i, -MAP / 2 + i * RES, -MAP / 2 + j * RES);
  }

  // ───────── 흙길(장소 사이, 차가 다닐 만큼 넓게) ─────────
  // 길마다 점 목록(약 3m 간격) + 폭. 길 따라 높이를 고르게 다듬고(깎고 메움), 바닷물 위로는 둑처럼 1m 높임.
  const ROAD_LINKS = [["pier", "village"], ["village", "radio"], ["radio", "lighthouse"], ["radio", "cave"], ["village", "farm"], ["farm", "lighthouse"], ["obs", "lighthouse"], ["obs", "cave"], ["quarry", "pier"], ["quarry", "cave"], ["radio", "quarry"], ["farm", "radio"]];
  function buildRoads(world, R, nz) {
    const H = world.H, LM = id => world.landmarks.find(l => l.id === id);
    for (const [a, b] of ROAD_LINKS) {
      if (world.range && a === "village" && b === "farm") continue;   // 사격장 터를 가로지르는 길 하나는 뺌
      const A = LM(a), B = LM(b);
      const len = Math.hypot(B.x - A.x, B.z - A.z), n = Math.max(4, Math.round(len / 3));
      const nx = -(B.z - A.z) / len, nzz = (B.x - A.x) / len, ph = R() * 50;
      const pts = [];
      for (let i = 0; i <= n; i++) {
        const t = i / n, bend = Math.sin(Math.PI * t) * (nz.n2(t * 2.2 + ph, ph * 0.3) * 26 + nz.n2(t * 6 + ph, 3.1) * 5);
        let x = A.x + (B.x - A.x) * t + nx * bend, z = A.z + (B.z - A.z) * t + nzz * bend;
        // 바다로 휘어 나가면 섬 안쪽으로 당김
        for (let k = 0; k < 12 && heightAt(world, x, z) < 1.4 && i > 0 && i < n; k++) { x *= 0.96; z *= 0.96; }
        pts.push([x, z]);
      }
      // 높이 줄: 지형을 따라가되 부드럽게(앞뒤 평균 두 번), 물 위는 둑(1.0m)
      let prof = pts.map(p => heightAt(world, p[0], p[1]));
      for (let pass = 0; pass < 3; pass++) prof = prof.map((h, i) => { let s = 0, c = 0; for (let k = -5; k <= 5; k++) { const v = prof[Math.min(prof.length - 1, Math.max(0, i + k))]; s += v; c++; } return s / c; });
      prof = prof.map(h => Math.max(1.0, h));
      world.roads.push({ a, b, pts, prof, w: 4.2 });
    }
    // 길 자리 땅 다듬기(장소 가운데는 그대로)
    const touched = new Map();
    for (const rd of world.roads) {
      const half = rd.w / 2;
      for (let i = 0; i < rd.pts.length - 1; i++) {
        const [x0, z0] = rd.pts[i], [x1, z1] = rd.pts[i + 1];
        const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
        eachCell(world, cx, cz, half + 6, (k0, x, z) => {
          const ex = x1 - x0, ez = z1 - z0, l2 = ex * ex + ez * ez || 1;
          const t = clamp(((x - x0) * ex + (z - z0) * ez) / l2, 0, 1);
          const d = Math.hypot(x - x0 - ex * t, z - z0 - ez * t);
          if (d > half + 5) return;
          let k = smooth(half + 5, half + 0.6, d);
          for (const lm of world.landmarks) { const ld = Math.hypot(x - lm.x, z - lm.z); if (ld < lm.r) k *= smooth(lm.r * 0.55, lm.r, ld); }
          const target = lerp(rd.prof[i], rd.prof[i + 1], t);
          const prev = touched.get(k0);
          if (!prev || k > prev.k) touched.set(k0, { k, target, h0: prev ? prev.h0 : H[k0] });
        });
      }
    }
    for (const [k0, o] of touched) H[k0] = lerp(o.h0, o.target, o.k);
    // 길 근처 찾기용 칸(8m)
    const CS = 8, GN = Math.ceil(MAP / CS), cells = Array.from({ length: GN * GN }, () => []);
    world.roads.forEach((rd, ri) => rd.pts.forEach((p, i) => { if (i === rd.pts.length - 1) return; const ci = Math.floor((p[0] + MAP / 2) / CS), cj = Math.floor((p[1] + MAP / 2) / CS); for (let dj = -1; dj <= 1; dj++) for (let di = -1; di <= 1; di++) { const a = ci + di, b = cj + dj; if (a >= 0 && b >= 0 && a < GN && b < GN) cells[b * GN + a].push(ri * 10000 + i); } }));
    world.roadGrid = { CS, GN, cells };
  }
  // (x,z) 에서 가장 가까운 길 가운데선까지 거리(길 없으면 큰 값)
  function roadDist(world, x, z) {
    const g = world.roadGrid; if (!g) return 1e9;
    const ci = Math.floor((x + MAP / 2) / g.CS), cj = Math.floor((z + MAP / 2) / g.CS);
    if (ci < 0 || cj < 0 || ci >= g.GN || cj >= g.GN) return 1e9;
    let best = 1e9;
    const L = g.cells[cj * g.GN + ci];
    for (let n = 0; n < L.length; n++) {
      const code = L[n], pts = world.roads[Math.floor(code / 10000)].pts, i = code % 10000, a = pts[i], b = pts[i + 1];
      const x0 = a[0], z0 = a[1], x1 = b[0], z1 = b[1];
      const ex = x1 - x0, ez = z1 - z0, l2 = ex * ex + ez * ez || 1, t = clamp(((x - x0) * ex + (z - z0) * ez) / l2, 0, 1);
      const d = Math.hypot(x - x0 - ex * t, z - z0 - ez * t); if (d < best) best = d;
    }
    return best;
  }

  function heightAt(world, x, z) {
    const hf = world.hf;
    if (hf) {   // 밀물전 맵: 1m 격자(그림과 같은 땅)
      const gx = (x - hf.x0) / hf.r, gz = (z - hf.z0) / hf.r;
      if (gx >= 0 && gz >= 0 && gx < hf.nx - 1 && gz < hf.nz - 1) { const i = Math.floor(gx), j = Math.floor(gz), u = gx - i, v = gz - j, h = hf.H, k = j * hf.nx + i; return u + v <= 1 ? h[k] + (h[k + 1] - h[k]) * u + (h[k + hf.nx] - h[k]) * v : h[k + hf.nx + 1] + (h[k + hf.nx] - h[k + hf.nx + 1]) * (1 - u) + (h[k + 1] - h[k + hf.nx + 1]) * (1 - v); }
    }
    const { H, N, RES, MAP } = world;
    const fx = clamp((x + MAP / 2) / RES, 0, N - 1.001), fz = clamp((z + MAP / 2) / RES, 0, N - 1.001);
    const i = Math.floor(fx), j = Math.floor(fz), u = fx - i, v = fz - j;
    const a = H[j * N + i], b = H[j * N + i + 1], c = H[(j + 1) * N + i], d = H[(j + 1) * N + i + 1];
    return lerp(lerp(a, b, u), lerp(c, d, u), v);
  }
  function slopeAt(world, x, z) {
    const e = 1.2;
    const dx = heightAt(world, x + e, z) - heightAt(world, x - e, z);
    const dz = heightAt(world, x, z + e) - heightAt(world, x, z - e);
    return Math.hypot(dx, dz) / (2 * e);
  }

  // 충돌체: box(회전 가능) / cyl. props 는 그리기용 목록(렌더가 읽음).
  function addBox(world, x, z, hw, hd, rot, y0, y1, tag) {
    const c = { t: "box", x, z, hw, hd, rot: rot || 0, cos: Math.cos(rot || 0), sin: Math.sin(rot || 0), y0, y1, tag, br: Math.hypot(hw, hd) };
    world.colliders.push(c); return c;
  }
  function addCyl(world, x, z, r, y0, y1, tag) {
    const c = { t: "cyl", x, z, r, y0, y1, tag, br: r };
    world.colliders.push(c); return c;
  }

  // ───────── 들어갈 수 있는 집(12/14 BK '건물 안에는 못들어가던데 아쉽다') ─────────
  // 통짜 상자 대신 두께 있는 벽 + 문(폭 1.3m: 사람 지름 0.76 + 여유) + 가슴 높이 창(바닥 위 1.0~1.8m: 총알·시야가 지나감) + 바닥 + 지붕.
  // 움직임: 벽만 막음(문틀 위·지붕은 머리를 밀어내지 않음). 총알·시야: 창 구멍을 뺀 벽 조각(c.sh). 차: 문 앞 보이지 않는 막대(c.vo)에 막힘.
  // 방 안 살림(선반·탁자·상자)과 물건 자리는 집 자리로 정한 난수라 방장·손님·그림(island-world.js hut)이 모두 같음.
  // 충돌체 표시: nm = 사람 움직임·발판에서 뺌, nb = 봇 길 살피기(blockedAt mv)에서 뺌, vo = 차만 막음, rf = 지붕(수류탄은 올라앉음)
  const ROOM = { T: 0.22, DW: 1.3, DH: 1.95, WW: 0.86, SILL: 1.0, WTOP: 1.8, LF: 0.5 };
  function addRoom(world, P, p, lm) {
    P.push(p);
    const { T, DW, DH, WW, SILL, WTOP, LF } = ROOM, w = p.w, d = p.d;
    const base = p.y - 0.15, fy = base + LF, top = base + p.h;
    const c = Math.cos(p.rot), s = Math.sin(p.rot);
    const L = (lx, lz) => [p.x + lx * c + lz * s, p.z - lx * s + lz * c];
    // 집 자리 땅 고르기(비탈 집도 바닥·문턱이 맞게): 집 둘레 0.8m 는 평평, 3m 까지 부드럽게
    const H = world.H;
    eachCell(world, p.x, p.z, Math.hypot(w, d) / 2 + 3.2, (k0, x, z) => {
      const dx = x - p.x, dz = z - p.z, lx = Math.abs(dx * c - dz * s) - w / 2, lz = Math.abs(dx * s + dz * c) - d / 2;
      const e = Math.max(lx, lz, 0); if (e > 3) return;
      H[k0] = lerp(H[k0], p.y, smooth(3, 0.8, e));
    });
    const R = rng(((Math.round(p.x * 1000) * 73856093) ^ (Math.round(p.z * 1000) * 19349663) ^ world.seed) >>> 0);
    const sx = R() < 0.5 ? -1 : 1;   // 살림을 왼쪽·오른쪽 어디에 둘지
    const idx = world.rooms.length, segL = w / 2 - DW / 2;
    // 창: 앞(문 왼쪽, 열린 문짝은 오른쪽) · 뒤(선반 반대쪽) · 오른쪽 옆. 큰 헛간은 다섯
    const wins = [];
    if (segL >= 1.45 && !p.store) wins.push({ s: "f", u: -(DW / 2 + segL / 2) });
    if (p.barn && segL >= 1.45) wins.push({ s: "f", u: DW / 2 + segL / 2 });
    wins.push({ s: "b", u: w >= 5 ? -sx * w * 0.2 : 0 });
    wins.push({ s: "r", u: 0 });
    if (p.barn || p.store) wins.push({ s: "l", u: 0 });
    const mk = (lx, lz, hw, hd, y0, y1, tag) => { const q = L(lx, lz), b = addBox(world, q[0], q[1], hw, hd, p.rot, y0, y1, tag); b.room = idx; return b; };
    const isPlank = !p.store && (p.barn || rng(Math.round(p.x * 13 + p.z * 7) >>> 0)() < 0.55);   // 12/18 판자벽(island-world hut 와 같은 판정)은 얇은 나무라 총알 관통
    const wTag = isPlank ? "plank" : "wall";
    // 벽 하나: 축 ax('x' = 앞뒤 벽, 'z' = 옆 벽) 위 a~b, 두께 가운데 at. 창이 있으면 총알 모양은 창 구멍을 뺀 조각들
    const wall = (ax, at, a, b, ws) => {
      const m = (a + b) / 2, hl = (b - a) / 2;
      const col = ax === "x" ? mk(m, at, hl, T / 2, p.y - 1, top, wTag) : mk(at, m, T / 2, hl, p.y - 1, top, wTag);
      if (isPlank) col.pen = 0.55;
      if (!ws.length) return col;
      const sh = [], piece = (u0, u1, y0, y1) => { if (u1 - u0 < 0.01) return; const um = (u0 + u1) / 2, uh = (u1 - u0) / 2, q = ax === "x" ? L(um, at) : L(at, um); sh.push(ax === "x" ? shapeBox(q[0], q[1], uh, T / 2, p.rot, y0, y1) : shapeBox(q[0], q[1], T / 2, uh, p.rot, y0, y1)); };
      let u = a;
      for (const wn of ws.slice().sort((x, y) => x.u - y.u)) {
        const w0 = wn.u - WW / 2, w1 = wn.u + WW / 2;
        piece(u, w0, p.y - 1, top); piece(w0, w1, p.y - 1, fy + SILL); piece(w0, w1, fy + WTOP, top); u = w1;
      }
      piece(u, b, p.y - 1, top);
      col.sh = sh; col.win = ws.map(wn => { const q = ax === "x" ? L(wn.u, at) : L(at, wn.u); return { x: q[0], z: q[1], y0: fy + SILL, y1: fy + WTOP }; });   // 수류탄도 창 구멍으로 지나감
      return col;
    };
    const on = k => wins.filter(x => x.s === k);
    wall("x", -d / 2 + T / 2, -w / 2, w / 2, on("b"));
    wall("z", w / 2 - T / 2, -d / 2 + T, d / 2 - T, on("r"));
    wall("z", -w / 2 + T / 2, -d / 2 + T, d / 2 - T, on("l"));
    wall("x", d / 2 - T / 2, -w / 2, -DW / 2, on("f").filter(x => x.u < 0));
    wall("x", d / 2 - T / 2, DW / 2, w / 2, on("f").filter(x => x.u > 0));
    const lin = mk(0, d / 2 - T / 2, DW / 2, T / 2, fy + DH, top, wTag); lin.nm = 1; lin.nb = 1; if (isPlank) lin.pen = 0.55;   // 문 위 벽(머리는 안 밀어냄)
    if (!p.store) {   // 12/18 열린 나무 문짝(총알만 얇은 나무 관통, 움직임·길찾기는 안 막음)
      const h = L(DW / 2 - 0.015, d / 2 - T / 2); addDoor(world, h[0], h[1], p.rot, DW - 0.03, fy + 0.02, fy + DH - 0.02, "hut").room = idx;   // 12/28 BK '맵에서 문이 있으면 열거나 총으로 부술 수 있나' → 진짜 여닫는 문
    }
    const vd = mk(0, d / 2 + 0.25, DW / 2 + 0.15, 0.45, p.y - 1, p.y + 1.6, "door"); vd.vo = 1; vd.nb = 1; vd.sh = [];   // 차만 막는 문 앞 막대
    const fl = mk(0, 0, w / 2 - T, d / 2 - T, p.y - 1, fy, "floor"); fl.nb = 1;
    // 지붕(맞배): 위에서 오는 총알을 막음. 움직임은 안 막음(좁은 헛간에서 뛰어도 벽 밖으로 밀리지 않게)
    const pk = p.pk || p.h * 0.42 + 0.45, ov = p.store ? 0.5 : 0.6;
    const rf = mk(0, 0, w / 2 + ov, d / 2 + ov, top, top + 0.1 + pk, "roof"); rf.nm = 1; rf.nb = 1; rf.rf = 1;
    rf.sh = [0, 1, 2].map(k => shapeBox(p.x, p.z, w / 2 + ov, (d / 2 + ov) * (1 - k / 3), p.rot, top + (k ? 0.1 + k * pk / 3 : 0), top + 0.1 + (k + 1) * pk / 3));
    // 방 안 살림(안쪽 반폭 hx × hz, 문은 +z 가운데). 문에서 가운데까지 길은 비워 둠
    const hx = w / 2 - T, hz = d / 2 - T, big = hx >= 1.8 && hz >= 1.5, furn = [], loot = [];
    const fu = (k, lx, lz, hw, hd, ht, o = {}) => {
      furn.push({ k, x: lx, z: lz, hw, hd, h: ht, ...o });
      const b = mk(lx, lz, hw, hd, p.y - 1, fy + ht, "furn"); b.fu = 1;
      if (k === "shelf" || k === "table") b.pen = 0.65;
      if (fy + ht + 1.8 > top - 0.22) b.nc = 1;   // 올라서면 머리가 천장에 닿는 살림: 못 올라섬(벽처럼 막음)
      if (k === "table") { const q = L(lx, lz); b.sh = [shapeBox(q[0], q[1], hw, hd, p.rot, fy + ht - 0.07, fy + ht)]; }   // 탁자: 판만(밑으로는 총알이 지나감)
    };
    fu("shelf", sx * (hx - 0.58), -hz + 0.22, 0.5, 0.2, 1.7);
    if (big) fu("table", -sx * (hx - 0.85), -0.15, 0.55, 0.35, 0.78);
    const stack = sx > 0 && !p.barn && !p.store;
    fu("crate", sx * (hx - 0.45), hz - 0.45, 0.4, 0.4, stack ? 1.45 : 0.8, { stack });
    if (p.barn || p.store) { fu("crate", -sx * (hx - 0.5), hz - 0.5, 0.45, 0.45, 0.9); fu("crate", sx * (hx - 0.5), -0.6, 0.45, 0.45, 0.9); fu("crate", sx * (hx - 1.45), -hz + 0.5, 0.4, 0.4, 0.8); }
    loot.push([0, -0.3]);
    if (big) loot.push([sx * (hx - 0.6), p.barn || p.store ? 0.55 : -0.25]);   // 헛간·창고는 옆 상자(z -0.6)를 피해 앞쪽에
    p.room = { fy, sx, wins, furn, loot, DW, DH, T, WW, SILL, WTOP, LF };
    // 봇 길 찾기용: 안쪽 사각형 + 문 안팎 점 + 창 앞 설 자리(바깥 방향 nx,nz)
    const wl = wins.map(wn => {
      const [lx, lz, nx, nz] = wn.s === "f" ? [wn.u, hz - 0.5, 0, 1] : wn.s === "b" ? [wn.u, -hz + 0.5, 0, -1] : wn.s === "r" ? [hx - 0.5, wn.u, 1, 0] : [-hx + 0.5, wn.u, -1, 0];
      const q = L(lx, lz); return { x: q[0], z: q[1], nx: nx * c + nz * s, nz: -nx * s + nz * c };
    });
    world.rooms.push({ i: idx, x: p.x, z: p.z, cos: c, sin: s, hw: hx, hd: hz, fy, ceil: top - 0.22, lintel: fy + DH, out: L(0, d / 2 + 1.3), inn: L(0, hz - 0.75), wins: wl, loot: loot.map(q => L(q[0], q[1])), lm: lm && lm.id });
  }
  // 점이 어느 방 안인가(벽 안쪽 사각형 + pad). 없으면 -1
  function roomAt(world, x, z, pad = 0) {
    const rs = world.rooms; if (!rs) return -1;
    for (let i = 0; i < rs.length; i++) { const r = rs[i], dx = x - r.x, dz = z - r.z; if (dx > 9 || dx < -9 || dz > 9 || dz < -9) continue; const lx = dx * r.cos - dz * r.sin, lz = dx * r.sin + dz * r.cos; if (Math.abs(lx) < r.hw + pad && Math.abs(lz) < r.hd + pad) return i; }
    return -1;
  }
  function winGap(c, x, y, z) {   // 수류탄 자리가 벽의 창 구멍 안인가(창 폭 0.86 에서 공 반지름만큼 뺌)
    for (const q of c.win) if (y > q.y0 + 0.1 && y < q.y1 - 0.1 && Math.hypot(x - q.x, z - q.z) < (q.hw || ROOM.WW / 2) - 0.1) return true;
    return false;
  }
  function roomLocal(r, x, z) { const dx = x - r.x, dz = z - r.z; return [dx * r.cos - dz * r.sin, dx * r.sin + dz * r.cos]; }

  function buildLandmarks(world, R) {
    const P = world.props;
    for (const lm of world.landmarks) {
      const y = lm.y;
      const face = Math.atan2(-lm.x, -lm.z);   // 섬 가운데를 바라보는 방향(yaw)
      lm.face = face;
      if (lm.id === "lighthouse") {
        addCyl(world, lm.x, lm.z, 2.6, y - 1, y + 19, "lighthouse");
        P.push({ k: "lighthouse", x: lm.x, y, z: lm.z, rot: face });
        // 옆 관리인 집(무너진)
        const hx = lm.x + Math.cos(face) * 7, hz = lm.z - Math.sin(face) * 7;
        addRoom(world, P, { k: "hut", x: hx, y, z: hz, rot: face, w: 5.6, d: 4.4, h: 3.2, roof: "#7b4a3a", wall: "#d8d0bf" }, lm);
      } else if (lm.id === "pier") {
        // 바다 쪽으로 뻗은 나무 부두(올라설 수 있음) + 창고
        const out = Math.atan2(lm.z, lm.x);   // 바다 방향(밖)
        const ox = Math.cos(out), oz = Math.sin(out);
        const yaw = Math.atan2(-ox, -oz);
        for (let s = -1; s < 9; s++) {
          const px = lm.x + ox * (s * 4), pz = lm.z + oz * (s * 4);
          addBox(world, px, pz, 1.6, 2.05, yaw, -6, 1.75, "pier");
        }
        P.push({ k: "pier", x: lm.x, y: 1.75, z: lm.z, ox, oz, len: 40, rot: yaw });
        const wx = lm.x - ox * 9 + oz * 6, wz = lm.z - oz * 9 - ox * 6;
        const wy = heightAt(world, wx, wz);
        addRoom(world, P, { k: "warehouse", x: wx, y: wy, z: wz, rot: -yaw, w: 10, d: 7, h: 4.6, pk: 1.6, store: true }, lm);   // 소금창고도 들어감(큰 미닫이문은 옆으로 열어 둠)
        // 상자 더미(엄폐)
        for (let i = 0; i < 6; i++) {
          const cx = lm.x - ox * (2 + R() * 6) + oz * (R() - 0.5) * 14, cz = lm.z - oz * (2 + R() * 6) - ox * (R() - 0.5) * 14;
          const cy = heightAt(world, cx, cz), s = 0.6 + R() * 0.35;
          const cc = addBox(world, cx, cz, s, s, R() * 3, cy - 0.5, cy + s * 2, "crate"); cc.sh = crateShape(cc, cy, s);
          P.push({ k: "crate", x: cx, y: cy, z: cz, rot: 0, s });
        }
      } else if (lm.id === "village") {
        const cols = ["#e9dcc3", "#cfe0e6", "#f0d9b5", "#d7e5c9", "#ead2cf", "#e4e1d6"];
        const roofs = ["#3d6f8a", "#9b4f3c", "#2f6b5a", "#b8743a", "#5b5e7a", "#8a3f3f"];
        const n = 8;
        for (let i = 0; i < n; i++) {
          const a = (i / n) * Math.PI * 2 + R() * 0.25;
          const d = 11 + R() * 10;
          const hx = lm.x + Math.cos(a) * d, hz = lm.z + Math.sin(a) * d;
          const hy = heightAt(world, hx, hz);
          const w = 4.2 + R() * 2.2, dd = 3.6 + R() * 1.6, h = 2.8 + R() * 1.4;
          const rot = -a + Math.PI / 2;
          addRoom(world, P, { k: "hut", x: hx, y: hy, z: hz, rot, w, d: dd, h, wall: cols[i % 6], roof: roofs[(i + 2) % 6] }, lm);
        }
        // 마을 가운데 우물 + 그물 말리는 틀
        addCyl(world, lm.x, lm.z, 1.1, lm.y - 1, lm.y + 1.0, "well");
        P.push({ k: "well", x: lm.x, y: lm.y, z: lm.z });
        for (let i = 0; i < 3; i++) {
          const cx = lm.x + (R() - 0.5) * 16, cz = lm.z + (R() - 0.5) * 16, cy = heightAt(world, cx, cz);
          if (Math.hypot(cx - lm.x, cz - lm.z) < 3) continue;
          const rk = addBox(world, cx, cz, 1.4, 0.15, R() * 3, cy, cy + 1.5, "rack");
          rk.sh = [-1, 1].map(sd => shapeBox(cx + sd * 1.4 * rk.cos, cz - sd * 1.4 * rk.sin, 0.06, 0.06, rk.rot, cy - 0.5, cy + 1.7));   // 그물 틀: 기둥 둘만(그물은 비쳐 보임)
          P.push({ k: "rack", x: cx, y: cy, z: cz, rot: world.colliders[world.colliders.length - 1].rot });
        }
      } else if (lm.id === "radio") {
        const tw = addBox(world, lm.x, lm.z, 1.6, 1.6, 0.3, lm.y - 1, lm.y + 24, "tower");
        tw.sh = [0, 1, 2, 3].map(k => { const a = k * Math.PI / 2 + Math.PI / 4, cr = Math.cos(0.3), sr = Math.sin(0.3), q = (w, y) => { const lx = Math.cos(a) * w * 1.41, lz = Math.sin(a) * w * 1.41; return [lm.x + lx * cr + lz * sr, y, lm.z - lx * sr + lz * cr]; }; const A = q(1.6, lm.y - 1.3), B = q(0.45, lm.y + 23.7); return shapeSeg(A[0], A[1], A[2], B[0], B[1], B[2], 0.1); });   // 철탑: 다리 넷만(사이는 뚫려 보임)
        P.push({ k: "radio", x: lm.x, y: lm.y, z: lm.z, rot: 0.3 });
        const sx = lm.x + 5, sz = lm.z + 3, sy = heightAt(world, sx, sz);
        addRoom(world, P, { k: "hut", x: sx, y: sy, z: sz, rot: 0.3, w: 3.6, d: 2.8, h: 2.9, wall: "#b9c1c4", roof: "#4f5a60" }, lm);
      } else if (lm.id === "cave") {
        // 바위 문(아치) 두 기둥 + 위 덮개(덮개 아래로 지나감)
        const fx = Math.cos(face), fz = -Math.sin(face), cy = heightAt(world, lm.x, lm.z);
        for (const s of [-1, 1]) {
          const px = lm.x + fx * s * 3.4, pz = lm.z + fz * s * 3.4, py = heightAt(world, px, pz);
          const c = addCyl(world, px, pz, 1.8, py - 2, py + 5.5, "rock"); c.sh = [caveRock(lm, cy, 8 + s + 1, fx * s * 3.4, -0.7, fz * s * 3.4, 2.2, 4.5, 2.2, 0)]; c.gr = 2.8;
        }
        // 12/26 감독관: 기둥 위 허공에서 총알이 막히고(원기둥), 덮개·뒤 바위는 총알이 지나가던 것 → 다섯 덩이 모두 그림(island-world.js cave)과 같은 모양
        const lid = (v, dx, dy, dz, sx, sy, sz, rot) => { const c = addCyl(world, lm.x + dx, lm.z + dz, sx * 0.9, cy + dy - sy, cy + dy + sy * 1.4, "rock"); c.sh = [caveRock(lm, cy, v, dx, dy, dz, sx, sy, sz, rot)]; c.gr = sx * 1.25; c.nm = 1; c.nb = 1; };
        lid(14, 0, 5.2, 0, 5.8, 1.8, 3.2, -face); lid(16, -fz * 3, 4.2, fx * 3, 4, 2.4, 3.5, -face + 0.5);
// 뒤 바위: 걸어 들어가 숨을 수 있었음 → 눈높이 바위 둘레를 원기둥 다섯으로 덮음(총알은 첫 원기둥이 들고 있는 바위 모양만 봄)
        for (const [ox, r] of [[0, 3.1], [-1.5, 2.8], [1.5, 2.8], [-2.8, 1.9], [2.8, 1.9]]) { const c = addCyl(world, lm.x - fz * 6.5 + fx * ox, lm.z + fx * 6.5 + fz * ox, r, cy - 4, cy + 7, "rock"); c.sh = ox ? [] : [caveRock(lm, cy, 18, -fz * 6.5, -0.2, fx * 6.5, 4.5, 5.8, 3, face)]; if (!ox) c.gr = 5.6; }
        P.push({ k: "cave", x: lm.x, y: cy, z: lm.z, rot: face });
      } else if (lm.id === "farm") {
        // 귤밭 농가: 붉은 지붕 헛간 + 살림집 + 귤나무 줄(낮고 둥근 나무) + 짚단
        const fx = Math.cos(face), fz = -Math.sin(face);   // 섬 가운데 쪽(오른쪽 축)
        const ux = Math.sin(face), uz = Math.cos(face);    // 바라보는 방향 반대(뒤)
        const bx = lm.x + ux * 9, bz = lm.z + uz * 9, by = heightAt(world, bx, bz);
        addRoom(world, P, { k: "hut", x: bx, y: by, z: bz, rot: face, w: 10.4, d: 7.2, h: 5.0, wall: "#b4553f", roof: "#5b4a3e", barn: true }, lm);
        const hx = lm.x + fx * 11 + ux * 2, hz = lm.z + fz * 11 + uz * 2, hy = heightAt(world, hx, hz);
        addRoom(world, P, { k: "hut", x: hx, y: hy, z: hz, rot: face + Math.PI / 2, w: 5.2, d: 4.2, h: 3.2, wall: "#efe3c6", roof: "#c26a34" }, lm);
        for (let r = 0; r < 3; r++) for (let c = 0; c < 5; c++) {
          const ox = -fx * (4 + c * 3.6) - ux * (3 + r * 4.2) + (R() - 0.5) * 0.6, oz = -fz * (4 + c * 3.6) - uz * (3 + r * 4.2) + (R() - 0.5) * 0.6;
          const tx = lm.x + ox, tz = lm.z + oz, ty = heightAt(world, tx, tz), s = 0.85 + R() * 0.3;
          addCyl(world, tx, tz, 0.22 * s, ty - 0.5, ty + 1.6 * s, "tree").sh = [{ t: "cyl", x: tx, z: tz, r: 0.14 * s, y0: ty - 0.5, y1: ty + 0.9 * s }];   // 총알: 줄기만(둥근 잎은 덤불처럼 지나감)
          P.push({ k: "citrus", x: tx, y: ty, z: tz, s, rot: R() * 6.28 });
        }
        for (let i = 0; i < 5; i++) {
          const a = R() * 6.28, d = 6 + R() * 8, x = lm.x + fx * 8 + Math.cos(a) * d * 0.5, z = lm.z + fz * 8 + Math.sin(a) * d * 0.5, y = heightAt(world, x, z);
          if (blockedAt(world, x, z, 1.4)) continue;
          const rot = R() * 6.28;
          addCyl(world, x, z, 0.75, y - 0.4, y + 1.2, "bale").sh = [{ t: "hcy", x, y: y + 0.62, z, r: 0.75, hl: 0.6, c: Math.cos(rot), s: Math.sin(rot) }];   // 총알: 그린 대로 누운 원통
          P.push({ k: "bale", x, y, z, rot });
        }
      } else if (lm.id === "quarry") {
        // 돌깨는 골: 깎인 바닥 + 잘라 둔 돌덩이 + 나무 기중기 틀 + 작업 막사
        const ux = Math.sin(face), uz = Math.cos(face), fx = Math.cos(face), fz = -Math.sin(face);
        const gx = lm.x + ux * 6, gz = lm.z + uz * 6, gy = heightAt(world, gx, gz);
        for (const s of [-1, 1]) addBox(world, gx + fx * s * 3.4, gz + fz * s * 3.4, 0.25, 0.25, face, gy - 1, gy + 6.2, "post");
        P.push({ k: "gantry", x: gx, y: gy, z: gz, rot: face });
        const sx = lm.x - fx * 9 + ux * 4, sz = lm.z - fz * 9 + uz * 4, sy = heightAt(world, sx, sz);
        addRoom(world, P, { k: "hut", x: sx, y: sy, z: sz, rot: face, w: 4.0, d: 3.2, h: 2.9, wall: "#c9c2b0", roof: "#6a6f5a" }, lm);
        for (let i = 0; i < 9; i++) {
          const a = R() * 6.28, d = 3 + R() * (lm.r - 4), x = lm.x + Math.cos(a) * d, z = lm.z + Math.sin(a) * d;
          if (blockedAt(world, x, z, 1.6) || roadDist(world, x, z) < 3) continue;
          const y = heightAt(world, x, z), w = 0.7 + R() * 0.6, dd = 0.6 + R() * 0.5, h = 0.8 + R() * 0.9, ro = R() * 3;
          addBox(world, x, z, w, dd, ro, y - 0.5, y + h, "block");
          P.push({ k: "block", x, y, z, rot: ro, w, d: dd, h });
        }
      } else if (lm.id === "obs") {
        // 구름재 관측소: 둥근 지붕 관측동 + 바람개비 기둥 + 창고
        addCyl(world, lm.x, lm.z, 3.3, lm.y - 1, lm.y + 5.6, "dome");
        P.push({ k: "obsdome", x: lm.x, y: lm.y, z: lm.z, rot: face });
        const mx = lm.x + Math.cos(face) * 6, mz = lm.z - Math.sin(face) * 6, my = heightAt(world, mx, mz);
        addCyl(world, mx, mz, 0.2, my - 1, my + 9, "mast");
        P.push({ k: "mast", x: mx, y: my, z: mz, rot: face });
        const sx = lm.x - Math.cos(face) * 6.5, sz = lm.z + Math.sin(face) * 6.5, sy = heightAt(world, sx, sz);
        addRoom(world, P, { k: "hut", x: sx, y: sy, z: sz, rot: face, w: 3.6, d: 2.8, h: 2.9, wall: "#dfe6ea", roof: "#3f6f8a" }, lm);
      }
    }
  }

  function nearLandmark(world, x, z, pad) {
    if (world.range && inRange(world, x, z, pad + 1)) return true;
    for (const lm of world.landmarks) {
      const r = lm.id === "pier" ? 20 : lm.r + pad;
      if (Math.hypot(x - lm.x, z - lm.z) < r) return lm;
    }
    return null;
  }

  function scatterProps(world, R, nz) {
    const P = world.props;
    const tryPlace = (n, test, make) => {
      let placed = 0;
      for (let k = 0; k < n * 6 && placed < n; k++) {
        const a = R() * Math.PI * 2, d = Math.sqrt(R()) * ISLAND_R * 1.05;
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const h = heightAt(world, x, z), s = slopeAt(world, x, z);
        if (!test(x, z, h, s)) continue;
        make(x, z, h, s); placed++;
      }
    };
    const offRoad = (x, z, pad) => roadDist(world, x, z) > 2.1 + pad;   // 길 위엔 단단한 것을 두지 않음(차가 다니게)
    // 야자수: 바닷가·풀밭(무리 지어). 섬 1.7배 → 개수 ≈ 넓이 비(2.9배)
    tryPlace(740, (x, z, h, s) => h > 0.9 && h < 13 && s < 0.5 && !nearLandmark(world, x, z, 2) && offRoad(x, z, 1) && (nz.n2(x * 0.03, z * 0.03) > -0.05 || h < 2.6), (x, z, h) => {
      const sc = 0.8 + R() * 0.5;
      const c = addCyl(world, x, z, 0.32 * sc, h - 0.5, h + 7 * sc, "palm");
      const pp = { k: "palm", x, y: h, z, s: sc, rot: R() * 6.28, lean: 0.15 + R() * 0.25 };
      P.push(pp); c.sh = palmShape(x, h, z, sc, pp.rot, pp.lean); c.gr = pp.lean * 7 * sc + 0.5;
    });
    // 바위: 능선·경사·바닷가 끝
    tryPlace(430, (x, z, h, s) => h > -0.6 && (s > 0.35 || h > 13 || h < 1.2 || R() < 0.25) && !nearLandmark(world, x, z, 1) && offRoad(x, z, 2.5), (x, z, h, s) => {
      const sc = 0.7 + R() * (s > 0.4 ? 2.4 : 1.6);
      const c = addCyl(world, x, z, sc * 0.95, h - 1, h + sc * 1.3, "rock");
      const pr = { k: "rock", x, y: h, z, s: sc, rot: R() * 6.28, sq: 0.55 + R() * 0.35 };
      P.push(pr); c.sh = rockShape(x, h, z, sc, pr.sq, pr.rot); c.y1 = h + sc * (1.5 * pr.sq - 0.3);   // 올라서는 높이도 그린 바위 꼭대기 쯤
    });
    // 덤불(총알은 지나가지만 몸을 가림)
    tryPlace(1200, (x, z, h, s) => h > 1.2 && s < 0.6 && !nearLandmark(world, x, z, 0) && offRoad(x, z, 0.5), (x, z, h) => {
      P.push({ k: "bush", x, y: h, z, s: 0.7 + R() * 0.9, rot: R() * 6.28 });
    });
    // 나무 상자·드럼통(흩어진 엄폐)
    tryPlace(115, (x, z, h, s) => h > 1.5 && s < 0.25 && !nearLandmark(world, x, z, 3) && offRoad(x, z, 1.5), (x, z, h) => {
      const s = 0.55 + R() * 0.3;
      if (R() < 0.6) {
        const rot = R() * 3;
        const cc = addBox(world, x, z, s, s, rot, h - 0.5, h + s * 2, "crate"); cc.sh = crateShape(cc, h, s);
        P.push({ k: "crate", x, y: h, z, rot, s });
        if (R() < 0.5) { const x2 = x + s * 2.1 * Math.cos(rot), z2 = z - s * 2.1 * Math.sin(rot); const c2 = addBox(world, x2, z2, s, s, rot, h - 0.5, h + s * 2, "crate"); c2.sh = crateShape(c2, h, s); P.push({ k: "crate", x: x2, y: heightAt(world, x2, z2), z: z2, rot, s }); }
      } else {
        addCyl(world, x, z, 0.42, h - 0.3, h + 1.07, "barrel");
        P.push({ k: "barrel", x, y: h, z });
      }
    });
  }

  function buildGrid(world) {
    // 12/14 지형 통과 점검: 비탈에 놓인 바위·야자 등은 아래쪽 땅이 충돌체 바닥(y0)보다 낮아 비탈 아래에서 '밑으로' 걸어 들어가던 것 →
    // 땅에 놓인 충돌체는 바닥을 둘레 땅의 가장 낮은 곳까지 내림. vh = 제 땅 위로 솟은 높이(차가 넘을지 판단)
    for (const c of world.colliders) {
      const g0 = heightAt(world, c.x, c.z);
      c.vh = c.y1 - g0;
      if (c.y0 > g0 + 0.1) continue;   // 지붕·문틀 위 등 떠 있는 것은 그대로
      const rr = c.t === "cyl" ? c.r : Math.max(c.hw, c.hd);
      let lo = g0;
      for (let k = 0; k < 8; k++) { const a = k * Math.PI / 4; lo = Math.min(lo, heightAt(world, c.x + Math.cos(a) * rr, c.z + Math.sin(a) * rr)); }
      c.y0 = Math.min(c.y0, lo - 0.5);
    }
    const CS = 8, GN = Math.ceil(MAP / CS);
    const cells = Array.from({ length: GN * GN }, () => []);
    world.colliders.forEach((c, idx) => {
      const r = (c.gr || c.br) + 0.6;
      const i0 = Math.floor((c.x - r + MAP / 2) / CS), i1 = Math.floor((c.x + r + MAP / 2) / CS);
      const j0 = Math.floor((c.z - r + MAP / 2) / CS), j1 = Math.floor((c.z + r + MAP / 2) / CS);
      for (let j = Math.max(0, j0); j <= Math.min(GN - 1, j1); j++) for (let i = Math.max(0, i0); i <= Math.min(GN - 1, i1); i++) cells[j * GN + i].push(idx);
    });
    world.grid = { CS, GN, cells };
    fitDoors(world);
  }
  // ───────── 여닫는 문(12/28 BK '맵에서 문이 있으면 열거나 총으로 부술 수 있나') ─────────
  // 문짝 = 벽 두께 가운데 돌쩌귀(hx, hz)에서 뻗은 얇은 상자 하나. 각 a: 0 = 닫힘, + = 바깥으로, - = 안으로(가구·벽에 닿지 않는 데까지 aMin~aMax).
  // 닫힌 문은 몸과 눈을 막고, 총알은 약해져 지나감(pen). 밀고 들어가면 미는 쪽으로 열림(빠를수록 벌컥·크게 들림), E·'문' 단추로도 여닫음. 체력이 다하면 부서져 없어짐.
  // 상태(a·t·k·hp·br)는 판마다 world.doors 안에 있음. 봇 길 찾기는 문을 없는 것으로 봄(가다 닿으면 밀고 감).
  const DOOR = { HP: 160, TH: 0.024, SHUT: 0.6, REACH: 2.3, BREAK_R: 3.5, FLING_R: 6.5, VEH: 4, NOISE: { q: 4, n: 12, s: 22 } };
  function addDoor(world, hx, hz, r0, w, y0, y1, kind) {
    const L = world.doors || (world.doors = []), D = { i: L.length, kind, hx, hz, r0, w, y0, y1, aMin: 0, aMax: 0, a: 0, t: 0, k: 8.5, hp: DOOR.HP, br: 0 };
    const c = D.c = addBox(world, hx, hz, w / 2, DOOR.TH, r0, y0, y1, "wooddoor"); c.dr = D.i; c.nb = 1; c.pen = 0.65; c.gr = w * 1.5 + 0.1; L.push(D); doorPose(D); return D;
  }
  function doorPose(D) {   // 각 a 의 자리로 상자를 옮김
    const c = D.c, r = D.r0 + D.a; c.rot = r; c.cos = Math.cos(r); c.sin = Math.sin(r);
    c.x = D.hx - c.cos * D.w / 2; c.z = D.hz + c.sin * D.w / 2; c.y0 = D.br ? -99 : D.y0; c.y1 = D.br ? -98 : D.y1;
    c.nm = D.br || Math.abs(D.a) >= DOOR.SHUT ? 1 : 0;
  }
  function fitDoors(world) {   // 문짝이 벽·가구·바위에 닿지 않고 도는 데까지. 한쪽도 70도를 못 열면 그 문은 떼어 둠(off)
    for (const D of world.doors || []) {
      const lim = dir => { let a = 0; for (let k = 1; k <= (D.kind === "town" && dir > 0 ? 26 : 30); k++) { const q = dir * k * 0.05, cs = Math.cos(D.r0 + q), sn = Math.sin(D.r0 + q);
        for (const f of [0.25, 0.42, 0.6, 0.78, 0.95]) { const x = D.hx - cs * D.w * f, z = D.hz + sn * D.w * f;
          for (const i of collidersNear(world, x, z)) { const c = world.colliders[i]; if (c.dr != null || c.vo || c.hid || c.rf || c.y1 < D.y0 + 0.2 || c.y0 > D.y1 - 0.06) continue; if ((!c.rp || topAt(c, x, z) > D.y0 + 0.2) && insideXZ(c, x, z, 0.03)) return a; }
          if (heightAt(world, x, z) > D.y0 + 0.12) return a; }
        a = q; } return a; };
      D.aMax = lim(1); D.aMin = lim(-1); if (D.aMax < 1.2) D.aMax = 0; if (D.aMin > -1.2) D.aMin = 0;
      if (!D.aMax && !D.aMin) { D.off = 1; D.br = 1; }
      D.cx = D.hx - Math.cos(D.r0) * D.w / 2; D.cz = D.hz + Math.sin(D.r0) * D.w / 2; D.nx = Math.sin(D.r0); D.nz = Math.cos(D.r0);
      doorPose(D);
    }
  }
  function resetDoors(world) { for (const D of world.doors || []) { D.a = D.t = 0; D.k = 8.5; D.hp = DOOR.HP; D.br = D.off ? 1 : 0; D.lt = 0; doorPose(D); } }
  function doorNoise(st, D, by, r) {   // 문소리를 듣는 봇(같은 편 빼고)
    for (const o of st.fighters) if (o.ai && o !== by && o.alive && !(by && st.teamMode && o.team === by.team) && Math.hypot(o.x - D.cx, o.z - D.cz) < r && Math.abs(o.y - D.y0) < 5) o.ai.heard = { x: D.cx, z: D.cz, t: st.time, id: by ? by.id : -1, step: 1 };
  }
  function doorSet(st, D, t, k, f, how) {   // how: q 조용히 · n 보통 · s 벌컥
    D.t = t; D.k = k; D.lt = st.time; st.events.push({ type: "door", i: D.i, t: Math.round(t * 100) / 100, k, h: how, f: f ? f.id : -1 });
    if (!st.guest) doorNoise(st, D, f, DOOR.NOISE[how]);
  }
  const doorAway = (D, x, z) => { const s = (x - D.hx) * D.nx + (z - D.hz) * D.nz; return s > 0 ? D.aMin || D.aMax : D.aMax || D.aMin; };   // 이 사람 반대쪽으로 열린 각
  function doorPush(st, D, f) {   // 몸으로 밀기: 문 쪽으로 가고 있을 때만
    const s = (f.x - D.hx) * D.nx + (f.z - D.hz) * D.nz, v = (f.vx * D.nx + f.vz * D.nz) * (s > 0 ? -1 : 1);
    if (v < 0.35 || f.downed && v < 0.2) return;
    const t = doorAway(D, f.x, f.z), how = f.sprint && f.moveSpd > 5 ? "s" : f.quiet || f.crouch ? "q" : "n", k = how === "s" ? 16 : how === "q" ? 3.6 : 8.5;
    if (Math.abs(D.t) > 0.1) { if (k > D.k) D.k = k; return; }   // 이미 열리는 중
    doorSet(st, D, t, k, f, how);
  }
  function doorHold(st, D) {   // 닫히는 길에 선 사람
    for (const f of st.fighters) if (f.alive && f.veh < 0 && f.y < D.y1 && f.y + 1.7 > D.y0 && Math.hypot(f.x - D.cx, f.z - D.cz) < D.w && pushOut(shapeBox(D.cx, D.cz, D.w / 2, DOOR.TH, D.r0, 0, 1), f.x, f.z, 0.42)) return f;
    return null;
  }
  function doorAim(st, f) {   // 지금 보고 있는(손이 닿는) 문
    const L = st.world.doors; if (!L || !f.alive || f.downed || f.veh >= 0 || f.fallT > 0 || (st.duel && st.duel.stage === "prep")) return null;
    let near = false; for (const D of L) if (!D.br && Math.abs(D.cx - f.x) < 4 && Math.abs(D.cz - f.z) < 4) { near = true; break; } if (!near) return null;
    const cp = Math.cos(f.pitch), r = castRay(st, f.x, eyeOf(f), f.z, -Math.sin(f.yaw) * cp, Math.sin(f.pitch), -Math.cos(f.yaw) * cp, DOOR.REACH, f.id, false);
    if (r.hit && r.hit.c && r.hit.c.dr != null) return L[r.hit.c.dr];
    // 활짝 열린 문짝은 옆에서 보면 두께 5cm 라 시선이 비껴감 → 문짝 가운데나 끝을 대강 보고 있으면 그 문
    let best = null, bd = 0.24; if (Math.abs(f.pitch) > 0.8) return null;
    for (const D of L) { if (D.br || Math.abs(D.t) < 0.1 || f.y > D.y1 || f.y + 1.7 < D.y0) continue; const cs = Math.cos(D.r0 + D.a), sn = Math.sin(D.r0 + D.a);
      for (const k of [0.5, 0.95]) { const dx = D.hx - cs * D.w * k - f.x, dz = D.hz + sn * D.w * k - f.z, d = Math.hypot(dx, dz); if (d > DOOR.REACH + 0.2) continue; const q = d < 0.5 ? 0.2 : Math.abs(angDiff(f.yaw, Math.atan2(-dx, -dz))); if (q >= bd) continue;
        const w = castRay(st, f.x, eyeOf(f), f.z, dx / d, 0, dz / d, d - 0.08, f.id, false); if (!w.hit || w.hit.c && w.hit.c.dr === D.i) { best = D; bd = q; } } }
    return best;
  }
  function doorUse(st, f) {   // E·'문' 단추: 열려 있으면 닫고 닫혀 있으면 나에게서 먼 쪽으로 엶. 문을 썼으면 true
    const D = doorAim(st, f); if (!D) return false;
    if (Math.abs(D.t) > 0.1) { if (!doorHold(st, D)) doorSet(st, D, 0, 7, f, "n"); } else doorSet(st, D, doorAway(D, f.x, f.z), f.quiet || f.crouch ? 5 : 8.5, f, f.crouch ? "q" : "n");
    return true;
  }
  function doorBreak(st, D, f, dx, dz) {
    if (D.br) return; D.br = 1; D.hp = 0; D.lt = st.time; const a = D.a; doorPose(D);
    st.events.push({ type: "doorBrk", i: D.i, a: Math.round(a * 100) / 100, dx: Math.round((dx || 0) * 100) / 100, dz: Math.round((dz || 0) * 100) / 100, f: f ? f.id : -1 }); doorNoise(st, D, f, DOOR.NOISE.s);
  }
  function doorHurt(st, D, dmg, f, dx, dz) { if (D.br || st.guest) return; D.hp -= dmg; if (D.hp <= 0) doorBreak(st, D, f, dx, dz); }
  function doorBoom(st, g, f) {   // 수류탄: 가까우면 부서지고 조금 멀면 벌컥 열림
    for (const D of st.world.doors || []) { if (D.br) continue; const d = Math.hypot(D.cx - g.x, D.cz - g.z, (D.y0 + D.y1) / 2 - g.y);
      if (d < DOOR.BREAK_R) doorBreak(st, D, f, D.cx - g.x, D.cz - g.z); else if (d < DOOR.FLING_R && Math.abs(D.t) < 0.1) doorSet(st, D, doorAway(D, g.x, g.z), 16, f, "s"); }
  }
  function stepDoors(st, dt) {
    for (const D of st.world.doors || []) {
      if (D.br || D.a === D.t) continue;
      if (!D.t && Math.abs(D.a) < 1.3 && Math.abs(D.a) > 0.25 && !st.guest) { const f = doorHold(st, D); if (f) { doorSet(st, D, D.a > 0 ? D.aMax : D.aMin, 8.5, f, "q"); continue; } }   // 사람이 끼면 다시 열림
      D.a += (D.t - D.a) * (1 - Math.exp(-D.k * dt)); if (Math.abs(D.a - D.t) < 0.012) { D.a = D.t; if (!D.t) st.events.push({ type: "doorShut", i: D.i }); }
      doorPose(D);
    }
  }
  function collidersNear(world, x, z) {
    if (!world.grid) return world.colliders.map((_, i) => i);   // 섬 만드는 중(칸 나누기 전)
    const { CS, GN, cells } = world.grid;
    const i = Math.floor((x + MAP / 2) / CS), j = Math.floor((z + MAP / 2) / CS);
    if (!(i >= 0 && j >= 0 && i < GN && j < GN)) return [];
    return cells[j * GN + i];
  }

  // 점(x,z)이 충돌체 안(반지름 r 만큼 부풀림)이면 밀어낼 벡터
  function pushOut(c, x, z, r) {
    if (c.t === "cyl") {
      const dx = x - c.x, dz = z - c.z, d = Math.hypot(dx, dz), m = c.r + r;
      if (d >= m) return null;
      if (d < 1e-4) return [m, 0];
      return [dx / d * (m - d), dz / d * (m - d)];
    }
    const dx = x - c.x, dz = z - c.z;
    const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;   // 로컬
    const qx = clamp(lx, -c.hw, c.hw), qz = clamp(lz, -c.hd, c.hd);
    let ex = lx - qx, ez = lz - qz, d = Math.hypot(ex, ez);
    let px, pz;
    if (d > 1e-5) { if (d >= r) return null; px = ex / d * (r - d); pz = ez / d * (r - d); }
    else {   // 안쪽: 가장 가까운 면으로
      const ox = c.hw - Math.abs(lx), oz = c.hd - Math.abs(lz);
      if (ox < oz) { px = Math.sign(lx || 1) * (ox + r); pz = 0; } else { px = 0; pz = Math.sign(lz || 1) * (oz + r); }
    }
    // 월드로
    return [px * c.cos + pz * c.sin, -px * c.sin + pz * c.cos];
  }
  function insideXZ(c, x, z, r) {
    if (c.t === "cyl") return Math.hypot(x - c.x, z - c.z) < c.r + r;
    const dx = x - c.x, dz = z - c.z;
    const lx = dx * c.cos - dz * c.sin, lz = dx * c.sin + dz * c.cos;
    return Math.abs(lx) < c.hw + r && Math.abs(lz) < c.hd + r;
  }
  // 발 높이 feetY 기준 서 있을 바닥(지형 또는 올라선 충돌체 윗면)
  function groundAt(world, x, z, feetY) {
    let g = heightAt(world, x, z);
    const L = collidersNear(world, x, z);
    for (let i = 0; i < L.length; i++) {
      const c = world.colliders[L[i]];
      if (c.vo || c.dr != null || (c.nm && !(c.rf && feetY >= c.y0 && feetY < c.y1 + 20))) continue;   // 문 앞 차 막대·문틀 위는 발판 아님, 지붕은 그 위에 있을 때만(수류탄)
      const top = c.rp ? topAt(c, x, z) : c.y1;
      if (top > g && top <= feetY + 0.6 && insideXZ(c, x, z, 0.05)) g = top;
    }
    return g;
  }

  // ───────── 광선(총알·시야) ─────────
  function rayCollider(c, ox, oy, oz, dx, dy, dz, maxT) {
    if (c.t === "cyl") {
      const fx = ox - c.x, fz = oz - c.z;
      const a = dx * dx + dz * dz; if (a < 1e-9) return -1;
      const b = 2 * (fx * dx + fz * dz), cc = fx * fx + fz * fz - c.r * c.r;
      const disc = b * b - 4 * a * cc; if (disc < 0) return -1;
      const s = Math.sqrt(disc);
      let t = (-b - s) / (2 * a);
      if (t < 0) t = (-b + s) / (2 * a) < 0 ? -1 : 0;
      if (t < 0 || t > maxT) return -1;
      const y = oy + dy * t; if (y < c.y0 || y > c.y1) {
        // 윗면
        if (dy < 0 && oy > c.y1) { const tt = (c.y1 - oy) / dy; const hx = ox + dx * tt - c.x, hz = oz + dz * tt - c.z; if (tt <= maxT && hx * hx + hz * hz < c.r * c.r) return tt; }
        return -1;
      }
      return t;
    }
    const rx = ox - c.x, rz = oz - c.z;
    const lox = rx * c.cos - rz * c.sin, loz = rx * c.sin + rz * c.cos;
    const ldx = dx * c.cos - dz * c.sin, ldz = dx * c.sin + dz * c.cos;
    let t0 = 0, t1 = maxT;
    const slab = (o, d, mn, mx) => {
      if (Math.abs(d) < 1e-9) return o >= mn && o <= mx;
      let a = (mn - o) / d, b = (mx - o) / d; if (a > b) { const t = a; a = b; b = t; }
      if (a > t0) t0 = a; if (b < t1) t1 = b; return t0 <= t1;
    };
    if (!slab(lox, ldx, -c.hw, c.hw) || !slab(oy, dy, c.y0, c.y1) || !slab(loz, ldz, -c.hd, c.hd)) return -1;
    return t0;
  }
  // ───────── 총알 모양(12/13 BK '살짝 보이는 적을 쏴도 안 맞음'): 움직임용 충돌체(원기둥·상자)는 그대로 두고,
  // 총알·시야 광선만 그려진 모양을 따라감(둥근 바위 = 타원체, 기운 야자 줄기 = 굽은 막대, 실패 = 두 원판 + 심, 철탑 = 다리 넷 …).
  // c.sh = [작은 모양…] 이 있으면 광선은 그것만 봄. 모양: cyl/box(충돌체와 같은 꼴) · ell(타원체) · seg(둥근 막대: a→b, 반지름 r)
  function shapeBox(x, z, hw, hd, rot, y0, y1) { return { t: "box", x, z, hw, hd, rot, cos: Math.cos(rot), sin: Math.sin(rot), y0, y1 }; }
  function shapeSeg(ax, ay, az, bx, by, bz, r) { return { t: "seg", ax, ay, az, bx, by, bz, r }; }
  function rayEll(e, ox, oy, oz, dx, dy, dz, maxT) {   // e.c·e.s 가 있으면 y 축으로 돌린 타원체(배 등)
    let lx = ox - e.x, lz = oz - e.z, ldx = dx, ldz = dz;
    if (e.c != null) { const a0 = lx * e.c - lz * e.s, b0 = lx * e.s + lz * e.c, a1 = dx * e.c - dz * e.s, b1 = dx * e.s + dz * e.c; lx = a0; lz = b0; ldx = a1; ldz = b1; }
    const px = lx / e.rx, py = (oy - e.y) / e.ry, pz = lz / e.rz, qx = ldx / e.rx, qy = dy / e.ry, qz = ldz / e.rz;
    const a = qx * qx + qy * qy + qz * qz, b = px * qx + py * qy + pz * qz, c = px * px + py * py + pz * pz - 1;
    const h = b * b - a * c; if (h < 0) return -1;
    let t = (-b - Math.sqrt(h)) / a; if (t < 0) t = c < 0 ? 0 : -1;
    return t >= 0 && t <= maxT ? t : -1;
  }
  function rayHcy(e, ox, oy, oz, dx, dy, dz, maxT) {   // 누운 원통(짚단): 축 = 돌린 x, 반지름 r, 반 길이 hl
    const rx = ox - e.x, rz = oz - e.z, lx = rx * e.c - rz * e.s, lz = rx * e.s + rz * e.c, ldx = dx * e.c - dz * e.s, ldz = dx * e.s + dz * e.c, ly = oy - e.y;
    const a = dy * dy + ldz * ldz, b = ly * dy + lz * ldz, c = ly * ly + lz * lz - e.r * e.r;
    let t0, t1;
    if (a < 1e-9) { if (c > 0) return -1; t0 = -1e9; t1 = 1e9; }
    else { const h = b * b - a * c; if (h < 0) return -1; const q = Math.sqrt(h); t0 = (-b - q) / a; t1 = (-b + q) / a; }
    if (Math.abs(ldx) < 1e-9) { if (Math.abs(lx) > e.hl) return -1; }
    else { let u0 = (-e.hl - lx) / ldx, u1 = (e.hl - lx) / ldx; if (u0 > u1) { const k = u0; u0 = u1; u1 = k; } t0 = Math.max(t0, u0); t1 = Math.min(t1, u1); }
    if (t0 > t1 || t1 < 0) return -1;
    const t = Math.max(0, t0); return t <= maxT ? t : -1;
  }
  function raySeg(g, ox, oy, oz, dx, dy, dz, maxT) {   // 둥근 막대(캡슐), d 는 단위 벡터
    const bax = g.bx - g.ax, bay = g.by - g.ay, baz = g.bz - g.az, oax = ox - g.ax, oay = oy - g.ay, oaz = oz - g.az;
    const baba = bax * bax + bay * bay + baz * baz, bard = bax * dx + bay * dy + baz * dz, baoa = bax * oax + bay * oay + baz * oaz;
    const rdoa = dx * oax + dy * oay + dz * oaz, oaoa = oax * oax + oay * oay + oaz * oaz, r2 = g.r * g.r;
    const a = baba - bard * bard, b = baba * rdoa - baoa * bard, c = baba * oaoa - baoa * baoa - r2 * baba;
    let h = b * b - a * c, t = -1;
    if (h >= 0 && a > 1e-9) {
      t = (-b - Math.sqrt(h)) / a; const y = baoa + t * bard;
      if (!(y > 0 && y < baba)) {
        const cx = y <= 0 ? oax : ox - g.bx, cy = y <= 0 ? oay : oy - g.by, cz = y <= 0 ? oaz : oz - g.bz;
        const b2 = dx * cx + dy * cy + dz * cz, c2 = cx * cx + cy * cy + cz * cz - r2; h = b2 * b2 - c2;
        t = h > 0 ? -b2 - Math.sqrt(h) : -1;
      }
    }
    return t >= 0 && t <= maxT ? t : -1;
  }
  function rayShot(c, ox, oy, oz, dx, dy, dz, maxT) {
    if (!c.sh) return rayCollider(c, ox, oy, oz, dx, dy, dz, maxT);
    let best = -1;
    for (const s of c.sh) {
      const t = s.t === "rock" ? rayRock(s, ox, oy, oz, dx, dy, dz, maxT) : s.t === "ell" ? rayEll(s, ox, oy, oz, dx, dy, dz, maxT) : s.t === "seg" ? raySeg(s, ox, oy, oz, dx, dy, dz, maxT) : s.t === "hcy" ? rayHcy(s, ox, oy, oz, dx, dy, dz, maxT) : rayCollider(s, ox, oy, oz, dx, dy, dz, maxT);
      if (t >= 0 && (best < 0 || t < best)) { best = t; maxT = t; }
    }
    return best;
  }
  // 그려진 모양 만들기(섬 그림 island-world.js 와 같은 수치)
  // 12/26 BK 사진 '바위 위 허공에 검은 점': 총알이 막히는 자리(타원체)가 깎인 바위 그림보다 커서 허공에 총알 자국이 남고 총알도 막혔음 → 바위 그림(island-world.js rockGeo)과 같은 식을 그대로 씀
  const ROCK = [];
  function rockForm(v) {   // 바위 모양 v(0·1): 방향(x, y, z) → 반지름. 그림의 꼭짓점도 이 함수로 만듦
    if (ROCK[v]) return ROCK[v];
    const seed = 31 + v, nz = makeNoise(seed * 7 + 1), R = rng(seed + 3), planes = [];
    for (let i = 0; i < 7; i++) { const a = R() - 0.5, b = R() * 0.9 - 0.2, c = R() - 0.5, l = Math.sqrt(a * a + b * b + c * c) || 1; planes.push([a / l, b / l, c / l, 0.62 + R() * 0.25]); }
    const f = (x, y, z) => {
      let r = 1 + nz.fbm(x * 1.2 + y * 0.8 + 5, z * 1.2 - y * 0.6, 3) * 0.28;
      for (const n of planes) { const k = x * n[0] + y * n[1] + z * n[2]; if (k * r > n[3]) r = n[3] / k; }   // 평평하게 깎인 면
      return r + nz.n2(x * 5 + y * 3, z * 5 - y * 2) * 0.03;
    };
    // 광선용 표: 정육면체 여섯 면 × 33×33(봇 시야까지 쓰므로 매번 계산하지 않음)
    // 그린 바위는 삼각형 320개(정이십면체 × 16)라 꼭짓점 사이가 평평함 → 표에도 그 평평한 면까지의 거리를 담음
    const g5 = (1 + Math.sqrt(5)) / 2, V = [[-1, g5, 0], [1, g5, 0], [-1, -g5, 0], [1, -g5, 0], [0, -1, g5], [0, 1, g5], [0, -1, -g5], [0, 1, -g5], [g5, 0, -1], [g5, 0, 1], [-g5, 0, -1], [-g5, 0, 1]];
    const FC = [[0, 11, 5], [0, 5, 1], [0, 1, 7], [0, 7, 10], [0, 10, 11], [1, 5, 9], [5, 11, 4], [11, 10, 2], [10, 7, 6], [7, 1, 8], [3, 9, 4], [3, 4, 2], [3, 2, 6], [3, 6, 8], [3, 8, 9], [4, 9, 5], [2, 4, 11], [6, 2, 10], [8, 6, 7], [9, 8, 1]];
    const crs = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]], dt = (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
    const FS = FC.map(q => { const [A, B, C] = q.map(i => V[i]), k = dt(A, crs(B, C)); return { A, B, C, a: crs(B, C).map(t => t / k), b: crs(C, A).map(t => t / k), c: crs(A, B).map(t => t / k), m: new Map() }; });
    const pt = (F, i, j, k) => { const key = i * 25 + j * 5 + k; let P = F.m.get(key); if (!P) { const x = F.A[0] * i + F.B[0] * j + F.C[0] * k, y = F.A[1] * i + F.B[1] * j + F.C[1] * k, z = F.A[2] * i + F.B[2] * j + F.C[2] * k, l = 1 / Math.sqrt(x * x + y * y + z * z), r = f(x * l, y * l, z * l) * l; F.m.set(key, P = [x * r, y * r, z * r]); } return P; };
    const flat = (x, y, z) => {
      const d = [x, y, z]; let F = FS[0], best = -9; for (const q of FS) { const t = Math.min(dt(d, q.a), dt(d, q.b), dt(d, q.c)); if (t > best) { best = t; F = q; } }
      let u = Math.max(0, dt(d, F.a)), v2 = Math.max(0, dt(d, F.b)), w = Math.max(0, dt(d, F.c)); const sm = 4 / (u + v2 + w); u *= sm; v2 *= sm; w *= sm;
      const i = Math.min(3, Math.floor(u)), j = Math.min(3, Math.floor(v2)), k = Math.min(3, Math.floor(w)), up = i + j + k === 3; if (!up && i + j + k !== 2) return f(x, y, z);
      const P = up ? [pt(F, i + 1, j, k), pt(F, i, j + 1, k), pt(F, i, j, k + 1)] : [pt(F, i, j + 1, k + 1), pt(F, i + 1, j, k + 1), pt(F, i + 1, j + 1, k)];
      const nn = crs([P[1][0] - P[0][0], P[1][1] - P[0][1], P[1][2] - P[0][2]], [P[2][0] - P[0][0], P[2][1] - P[0][1], P[2][2] - P[0][2]]), h = dt(nn, d); return Math.abs(h) < 1e-9 ? f(x, y, z) : dt(nn, P[0]) / h;
    };
    const N = 32, T = new Float32Array(6 * (N + 1) * (N + 1));
    for (let q = 0; q < 6; q++) for (let j = 0; j <= N; j++) for (let i = 0; i <= N; i++) {
      const a = i / N * 2 - 1, b = j / N * 2 - 1, g = q & 1 ? -1 : 1, l = 1 / Math.sqrt(1 + a * a + b * b), p = q < 2 ? [g, a, b] : q < 4 ? [a, g, b] : [a, b, g];
      T[(q * (N + 1) + j) * (N + 1) + i] = flat(p[0] * l, p[1] * l, p[2] * l);
    }
    let mx = 0; for (const t of T) if (t > mx) mx = t;
    const at = (x, y, z) => {
      const X = Math.abs(x), Y = Math.abs(y), Z = Math.abs(z); let q, a, b, m;
      if (X >= Y && X >= Z) { q = x < 0 ? 1 : 0; m = X; a = y; b = z; } else if (Y >= Z) { q = y < 0 ? 3 : 2; m = Y; a = x; b = z; } else { q = z < 0 ? 5 : 4; m = Z; a = x; b = y; }
      if (!(m > 1e-9)) return 1;
      a = (a / m + 1) * N / 2; b = (b / m + 1) * N / 2; const i = Math.min(N - 1, a | 0), j = Math.min(N - 1, b | 0), o = (q * (N + 1) + j) * (N + 1) + i; a -= i; b -= j;
      return (T[o] * (1 - a) + T[o + 1] * a) * (1 - b) + (T[o + N + 1] * (1 - a) + T[o + N + 2] * a) * b;
    };
    return (ROCK[v] = { f, at, mx });
  }
  function caveRock(lm, cy, v, dx, dy, dz, sx, sy, sz, rot) { return { t: "rock", v, x: lm.x + dx, y: cy + dy, z: lm.z + dz, s: sx, sy, sz, c: Math.cos(rot), n: Math.sin(rot) }; }   // 바위 굴 덩이: 그림 rockMesh(31 + v) 의 크기·자리·돌림 그대로
  const rockVar = (x, z) => (Math.floor(x * 8) + Math.floor(z * 8)) & 1;   // 두 모양 중 어느 바위인지(자리로 정함: 그림과 총알 계산이 같은 답)
  function rockShape(x, y, z, s, sq, rot = 0) {   // 바위: 그림 = rockGeo 를 (s, s·sq·1.2, s) 로 늘리고 rot 만큼 돌려 y - 0.35s 에 놓음
    return [{ t: "rock", v: rockVar(x, z), x, y: y - 0.35 * s, z, s, sy: s * sq * 1.2, c: Math.cos(rot), n: Math.sin(rot) }];
  }
  function rayRock(e, ox, oy, oz, dx, dy, dz, maxT) {
    const F = rockForm(e.v), i = 1 / e.s, k = 1 / (e.sz || e.s), lx = ox - e.x, lz = oz - e.z;
    // 바위 안 좌표(광선 매개변수 t 는 그대로): 가운데 = 그림의 (0, 0.35, 0)
    const px = (lx * e.c - lz * e.n) * i, pz = (lx * e.n + lz * e.c) * k, py = (oy - e.y) / e.sy - 0.35, qx = (dx * e.c - dz * e.n) * i, qz = (dx * e.n + dz * e.c) * k, qy = dy / e.sy;
    const m = F.mx + 0.01, a = qx * qx + qy * qy + qz * qz, b = px * qx + py * qy + pz * qz, h = b * b - a * (px * px + py * py + pz * pz - m * m); if (h <= 0) return -1;
    const sh = Math.sqrt(h), t0 = Math.max(0, (-b - sh) / a), t1 = Math.min(maxT, (-b + sh) / a); if (t1 <= t0) return -1;
    const g = t => { const x = px + qx * t, z = pz + qz * t; let y = py + qy * t; if (y < -0.3) y = -0.3 + (y + 0.3) / 0.3; const r = Math.sqrt(x * x + y * y + z * z); return r < 1e-6 ? -1 : r - F.at(x, y, z); };   // 아래쪽은 그림에서 납작하게 눌림
    const n = Math.max(2, Math.ceil((t1 - t0) * Math.sqrt(a) / 0.07)); let ta = t0;
    if (g(t0) < 0) return t0;
    for (let k = 1; k <= n; k++) {
      const t = t0 + (t1 - t0) * k / n;
      if (g(t) < 0) { let u = ta, w = t; for (let j = 0; j < 9; j++) { const c = (u + w) / 2; if (g(c) < 0) w = c; else u = c; } return w; }
      ta = t;
    }
    return -1;
  }
  function crateShape(c, y, s) { return [shapeBox(c.x, c.z, s * 0.96, s * 0.96, c.rot, y - 0.5, y + s * 2 - 0.1)]; }   // 상자: 그림은 땅 기울기만큼 눕고 6cm 묻힘
  function palmShape(x, y, z, sc, rot, lean) {   // 야자: 줄기가 x 쪽으로 휘어 올라감(palmGeo: x = lean·7·t², y = 7t)
    const out = [], H = 7 * sc, cr = Math.cos(rot), sr = Math.sin(rot), y0 = y - 0.2;
    const P = t => { const lx = lean * H * t * t; return [x + lx * cr, y0 + H * t, z - lx * sr]; };
    const T = [0, 0.12, 0.3, 0.55, 0.8, 1], R = [0.34, 0.27, 0.23, 0.21, 0.19];
    for (let i = 0; i < 5; i++) { const a = P(T[i]), b = P(T[i + 1]); out.push(shapeSeg(a[0], a[1], a[2], b[0], b[1], b[2], R[i] * sc)); }
    return out;
  }
  function rayTerrain(world, ox, oy, oz, dx, dy, dz, maxT) {
    let prevT = 0, prevD = oy - heightAt(world, ox, oz);
    if (prevD < 0) return 0;
    const step = 0.9;
    for (let t = step; t <= maxT + step; t += step) {
      const tt = Math.min(t, maxT);
      const d = (oy + dy * tt) - heightAt(world, ox + dx * tt, oz + dz * tt);
      if (d < 0) {
        let a = prevT, b = tt;
        for (let k = 0; k < 6; k++) { const m = (a + b) / 2; if ((oy + dy * m) - heightAt(world, ox + dx * m, oz + dz * m) < 0) b = m; else a = m; }
        return b;
      }
      prevT = tt; prevD = d;
      if (tt >= maxT) break;
      if (d > 30 && dy >= 0) break;   // 위로 날아감
    }
    return -1;
  }
  // 전투원 몸: 머리 구 + 몸통 원기둥
  // 12/26 BK '세 부위로 나눠줘요': 머리(총마다 1.4~2.5배) · 몸통(그대로) · 다리(0.8배). 다리 = 허리띠 아래(발에서 legTop m 까지). 쓰러진 사람·탈것에 탄 사람은 다리를 따로 안 봄
  const LEG_MUL = 0.8;
  function legTop(c) { return c.downed || c.veh >= 0 ? 0 : c.crouch ? 0.55 : 0.88; }
  function rayBody(c, ox, oy, oz, dx, dy, dz, maxT) {
    const hgt = c.downed ? 0.8 : c.crouch ? 1.2 : 1.8;
    const ln = c.downed ? 0 : (c.lean || 0), lo = ln * 0.30;
    const hx = c.x + Math.cos(c.yaw) * lo, hz = c.z - Math.sin(c.yaw) * lo;
    const hy = c.y + hgt - 0.18 - Math.abs(ln) * 0.04;
    // 머리
    const fx = ox - hx, fy = oy - hy, fz = oz - hz;
    const b = fx * dx + fy * dy + fz * dz, cc = fx * fx + fy * fy + fz * fz - 0.04;
    const disc = b * b - cc;
    let best = -1, head = false;
    if (disc >= 0) { const t = -b - Math.sqrt(disc); if (t > 0 && t < maxT) { best = t; head = true; } }
    const body = { t: "cyl", x: c.x, z: c.z, r: 0.36, y0: c.y, y1: hgt - 0.38 + c.y };
    const tb = rayCollider(body, ox, oy, oz, dx, dy, dz, maxT);
    if (tb > 0 && (best < 0 || tb < best)) { best = tb; head = false; }
    return best < 0 ? null : { t: best, head, leg: !head && oy + dy * best < c.y + legTop(c) };
  }
  function castRay(st, ox, oy, oz, dx, dy, dz, maxT, ignoreId, withBodies = true, skipA = null, skipB = null) {
    const w = st.world;
    let bestT = maxT, hit = null;
    const tt = rayTerrain(w, ox, oy, oz, dx, dy, dz, maxT);
    if (tt >= 0 && tt < bestT) { bestT = tt; hit = { kind: "terrain" }; }
    // 광선이 지나는 격자 칸만
    const seen = st._raySeen || (st._raySeen = new Set()); seen.clear();
    const stepL = 4, n = Math.ceil(bestT / stepL) + 1;
    for (let k = 0; k <= n; k++) {
      const t = Math.min(bestT, k * stepL);
      for (const idx of collidersNear(w, ox + dx * t, oz + dz * t)) {
        if (seen.has(idx)) continue; seen.add(idx);
        const c = w.colliders[idx];
        if (c === skipA || c === skipB) continue;
        const r = rayShot(c, ox, oy, oz, dx, dy, dz, bestT);
        if (r >= 0 && r < bestT) { bestT = r; hit = { kind: "collider", c }; }
      }
    }
    if (st.vehicles) for (const v of st.vehicles) {   // 차 몸통(지프는 허리 높이까지만 가림, 위로는 탄 사람이 맞음)
      if (ignoreId >= 0 && v.seats.includes(ignoreId)) continue;
      if (Math.abs(v.x - ox) > bestT + 4 || Math.abs(v.z - oz) > bestT + 4) continue;
      const r = rayCollider(vehBox(v), ox, oy, oz, dx, dy, dz, bestT);
      if (r >= 0 && r < bestT) { bestT = r; hit = { kind: "veh", v }; }
    }
    if (withBodies) for (const c of st.fighters) {
      if (!c.alive || c.id === ignoreId) continue;
      const r = rayBody(c, ox, oy, oz, dx, dy, dz, bestT);
      if (r && r.t < bestT) { bestT = r.t; hit = { kind: "fighter", target: c, head: r.head, leg: r.leg }; }
    }
    return { t: bestT, hit, x: ox + dx * bestT, y: oy + dy * bestT, z: oz + dz * bestT };
  }
  function eyeOf(c) { return c.y + (c.veh >= 0 ? (c.crouch ? 0.9 : 1.55) : c.downed ? 0.55 : c.crouch ? 1.15 : 1.62); }   // 차에 앉으면 자리 위 0.9m
  const _lo = [0, 0, 0];
  function leanOffset(st, f, out = _lo) {
    out[0] = 0; out[1] = 0; out[2] = 0;
    const ln = f && !f.downed && f.veh < 0 ? (f.lean || 0) : 0;
    if (Math.abs(ln) < 0.01) return out;
    const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw), s = ln > 0 ? 1 : -1;
    let dist = Math.abs(ln) * 0.34;
    if (st && st.world) {
      const r = castRay(st, f.x, eyeOf(f), f.z, rx * s, 0, rz * s, dist + 0.16, f.id, false);
      if (r.hit) dist = Math.max(0, r.t - 0.16);
    }
    out[0] = rx * s * dist; out[1] = -Math.abs(ln) * 0.04; out[2] = rz * s * dist;
    return out;
  }
  function canSee(st, a, b) {
    const lo = leanOffset(st, a, _lo);
    const ox = a.x + lo[0], oy = eyeOf(a) + lo[1], oz = a.z + lo[2];
    const ty = b.y + (b.downed ? 0.45 : b.crouch ? 0.9 : 1.3); let dx = b.x - ox, dy = ty - oy, dz = b.z - oz;
    const d = Math.hypot(dx, dy, dz); if (d < 0.01) return true;
    dx /= d; dy /= d; dz /= d;
    const r = castRay(st, ox, oy, oz, dx, dy, dz, d - 0.3, a.id, false);
    if (r.hit) return false;
    if (st.smokes && st.smokes.length && smokeBlocks(st, ox, oy, oz, b.x, ty, b.z)) return false;   // 12/16: 연기 너머는 안 보임
    // 덤불 속에 앉아 있으면 멀리선 안 보임
    if (b.inBush && b.crouch && d > 12) return false;
    return true;
  }

  // 연기 구름 크기(나이 a초): 2초에 다 퍼지고, 시야를 막는 건 옅어지기 전까지(그림의 짙은 부분과 맞춤)
  function smokeR(a) { return a < 0 || a > SMOKE.life - SMOKE.fade * 0.6 ? 0 : SMOKE.radius * 0.9 * Math.min(1, 0.25 + 0.75 * a / SMOKE.grow); }
  // 선분(눈 → 대상)이 연기 공(가운데 = 땅 위 1.5m)을 지나는가. 구름은 많아야 16개라 싸게 끝남
  function smokeBlocks(st, ax, ay, az, bx, by, bz) {
    const dx = bx - ax, dy = by - ay, dz = bz - az, L2 = dx * dx + dy * dy + dz * dz || 1e-6;
    for (const c of st.smokes) {
      const r = smokeR(st.time - c.t0); if (r <= 0) continue;
      const cx = c.x - ax, cy = c.y + 1.5 - ay, cz = c.z - az;
      const t = Math.max(0, Math.min(1, (cx * dx + cy * dy + cz * dz) / L2));
      const ex = cx - dx * t, ey = (cy - dy * t) * 1.3, ez = cz - dz * t;   // 위아래는 조금 납작(연기는 땅에 깔림)
      if (ex * ex + ey * ey + ez * ez < r * r) return true;
    }
    return false;
  }

  // ───────── 12/16 BK 새 지도 '소금장터'(평지 마을, 시작 화면에서 섬과 골라 씀). 무기·밀물·규칙은 섬과 같음 ─────────
  // 배치는 씨앗과 무관하게 늘 같음(익히는 지도). 씨앗은 물건·착지·밀물 자리만 바꿈. 섬 판은 이 코드를 안 씀(같은 씨앗 = 같은 결과).
  // 거리(아스팔트)·골목·장터 마당·포구 둑 + 집: 들어가는 1층 가게, 계단 있는 2층 집, 바깥 계단으로 오르는 옥상, 막힌 건물, 둘레 높은 건물(벽).
  const TOWN = { X0: -140, X1: 140, Z0: -130, Z1: 118, G: 2.0, NAME: "소금장터" };
  const TROOM = { T: 0.25, DW: 1.4, DH: 2.15, WW: 1.1, SILL: 1.0, WTOP: 2.05, FL: 3.3, UP0: 0.95, UP1: 2.0 };
  // 거리(아스팔트): [x0, x1, z0, z1]. 마당(자갈)·포구 둑(보도블록)은 따로
  const T_STREETS = [[-84.5, -75.5, -130, 92], [-6, 6, -130, -47], [-6, 6, 18, 92], [75.5, 84.5, -130, 92], [-140, 140, -76.5, -67.5], [-140, 140, 47.5, 56.5],
    [-75.5, -35, -47, -41], [35, 75.5, -47, -41], [-35, -29, 18, 47.5], [29, 35, 18, 47.5]];
  const T_SQUARE = [-35, 35, -47, 18], T_QUAY = [-140, 140, 92, 118];
  const T_BLOCKS = [[-140, -84.5, -130, -76.5], [-75.5, -6, -130, -76.5], [6, 75.5, -130, -76.5], [84.5, 140, -130, -76.5],
    [-140, -84.5, -67.5, 47.5], [-75.5, -6, -67.5, -47], [6, 75.5, -67.5, -47], [-75.5, -35, -41, 47.5], [35, 75.5, -41, 47.5], [-29, -6, 18, 47.5], [6, 29, 18, 47.5], [84.5, 140, -67.5, 47.5],
    [-140, -84.5, 56.5, 92], [-75.5, -6, 56.5, 92], [6, 75.5, 56.5, 92], [84.5, 140, 56.5, 92]];
  // 12/16 덜어 낸 곳: 주차장·광장(구역 통째, 그 안 집은 남김) + 줄 가운데 빈터(막힌 건물만 뺌)
  const T_PARK = [-75.5, -6, -67.5, -47], T_PLAZA = [6, 29, 18, 47.5];
  const T_THIN = [[-46, -35, -30, 22], [35, 46, -12, 32], [64, 75.5, -41, 0], [-95, -84.5, -48, -8], [84.5, 95, 8, 30], [84.5, 95, -48, -28],
    [-140, -100, -90, -76.5], [-60, -25, -90, -76.5], [30, 65, -90, -76.5], [105, 140, -90, -76.5], [35, 75.5, -67.5, -57],
    [-75.5, -45, 56.5, 66], [40, 75.5, 56.5, 66], [-40, -6, 80, 92], [6, 35, 80, 92], [-140, -110, 80, 92], [110, 140, 80, 92],
    [-75.5, -64, -125, -95], [64, 75.5, -125, -95], [-20, -6, -125, -95], [-75.5, -64, -5, 40], [64, 75.5, 15, 47.5], [110, 140, -67.5, -57], [6, 30, 56.5, 66], [-140, -115, 56.5, 66]];
  const T_SIGNS = ["소금상회", "갯마을 슈퍼", "바다 철물", "포구 식당", "등대 다방", "갈매기 이발", "파도 세탁", "물결 문구", "해초 약방", "조개 국수", "모래 사진관", "어부 수선", "소라 분식", "썰물 철공", "돛단배 여관", "해풍 정미소", "닻 전파사", "그물 공방", "새벽 빵집", "밀물 꽃집"];
  // 12/16 비평 r4 '지붕 위 보이지 않는 막힘': 맞배지붕 총알 모양을 3단 → 10단(그린 지붕면 안쪽)
  function gableSh(x, z, hw, hd, rot, top, pk) {
    const yr = top + 0.1 + pk, N = 10, out = [];   // 각 단 바깥 모서리가 지붕면 안쪽에 들도록(모서리가 지붕 위로 튀어나와 '허공에 막힘'이 생기지 않게)
    for (let k = 0; k < N; k++) out.push(shapeBox(x, z, hw, hd * (1 - (k + 1) / N) + 0.04, rot, k ? top + (yr - top) * k / N : top, top + (yr - top) * (k + 1) / N));
    return out;
  }
  function inRect(r, x, z, pad = 0) { return x > r[0] - pad && x < r[1] + pad && z > r[2] - pad && z < r[3] + pad; }
  function buildTown(seed, duel) {
    const G = TOWN.G, H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const z = -MAP / 2 + j * RES; H[j * N + i] = z > TOWN.Z1 + 1 ? -6.5 : G; }   // 남쪽 포구 둑 너머는 바다
    const T = { bl: [], it: [], al: [], yards: [], roofs: [], ends: [], upLoot: [], spots: [], streets: T_STREETS, square: T_SQUARE, quay: T_QUAY, blocks: T_BLOCKS, name: TOWN.NAME };
    const world = { seed, H, N, RES, MAP, ISLAND_R: 150, town: T, landmarks: [], colliders: [], props: [], grid: null, roads: [], rooms: [] };
    const RT = rng(20261216);   // 배치 난수(씨앗과 무관)
    const L0 = (b, lx, lz) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; };
    world.landmarks = [
      { id: "square", name: "느티나무 마당", x: 0, z: -15, r: 30 }, { id: "icepier", name: "얼음창고 부두", x: -85, z: 106, r: 22 }, { id: "fish", name: "어시장 지붕", x: 55, z: 106, r: 20 },
      { id: "nw", name: "윗골목", x: -108, z: -103, r: 20 }, { id: "ne", name: "양조장 골목", x: 110, z: -103, r: 20 }, { id: "w", name: "소금창고 거리", x: -112, z: -10, r: 22 },
      { id: "e", name: "우체국 거리", x: 112, z: -10, r: 22 }, { id: "sw", name: "갯내 골목", x: -42, z: 74, r: 20 }, { id: "se", name: "돌담 골목", x: 42, z: 74, r: 20 },
    ];
    for (const lm of world.landmarks) { lm.y = G; lm.flat = G; }
    // ① 구역마다 길가 줄 건물(줄 사이 골목) + 안마당
    const isEdge = (v, e) => Math.abs(v - e) < 0.01;
    T_BLOCKS.forEach((bk, bi) => {
      const [x0, x1, z0, z1] = bk, closed = { n: isEdge(z0, TOWN.Z0), s: false, w: isEdge(x0, TOWN.X0), e: isEdge(x1, TOWN.X1) };
      const sw = k => closed[k] ? 0 : 2;   // 길 쪽 보도 폭
      const ix0 = x0 + sw("w"), ix1 = x1 - sw("e"), iz0 = z0 + sw("n"), iz1 = z1 - sw("s");
      const zi = iz1 - iz0, xi = ix1 - ix0;
      let Dn = closed.n ? 9 : 8.5 + RT() * 2, Ds = 8.5 + RT() * 2;
      if (zi < Dn + Ds + 7) { Dn = Ds = Math.max(6.4, (zi - 3) / 2); }   // 좁은 구역: 두 줄 + 뒷골목 3m
      const yz0 = iz0 + Dn, yz1 = iz1 - Ds;   // 안마당 z 범위
      const sideOK = yz1 - yz0 >= 9;
      let Dw = sideOK ? (closed.w ? 9 : 8 + RT() * 2) : 0, De = sideOK ? (closed.e ? 9 : 8 + RT() * 2) : 0;
      if (sideOK && xi < Dw + De + 7) { Dw = De = Math.max(6.4, (xi - 4) / 2); }
      const yard = [ix0 + Dw, ix1 - De, yz0, yz1];
      if (yard[1] - yard[0] > 2.5 && yard[3] - yard[2] > 2.5) T.yards.push({ r: yard, bi });
      const row = (side, a, b, D) => {   // a..b: 줄 방향 범위, D: 깊이
        const cl = closed[side], lots = [];
        let u = a, n = 0;
        while (b - u > 4.5) {
          let wd = cl ? 9 + RT() * 6 : 6.5 + RT() * 4.5;
          if (b - u - wd < 5.5) wd = b - u;   // 끝 자투리는 붙임
          lots.push({ u0: u, u1: u + wd }); u += wd; n++;
          if (!cl && b - u > 12 && (n >= 3 || (n >= 2 && RT() < 0.55))) { lots.push({ gap: true, u0: u, u1: u + 3.4 + RT() * 1.0 }); u = lots[lots.length - 1].u1; n = 0; }
        }
        if (lots.length && b - u > 0.01) { const l = lots[lots.length - 1]; if (!l.gap) l.u1 = b; else lots.push({ u0: u, u1: b }); }
        lots.forEach((lt, li) => {
          const um = (lt.u0 + lt.u1) / 2, wd = lt.u1 - lt.u0;
          let cx, cz, rot, ar;
          if (side === "n") { cx = um; cz = iz0 + D / 2; rot = Math.PI; ar = [lt.u0, lt.u1, iz0 - (cl ? 0 : 2), iz0 + D]; }
          else if (side === "s") { cx = um; cz = iz1 - D / 2; rot = 0; ar = [lt.u0, lt.u1, iz1 - D, iz1 + (cl ? 0 : 2)]; }
          else if (side === "w") { cx = ix0 + D / 2; cz = um; rot = -Math.PI / 2; ar = [ix0 - (cl ? 0 : 2), ix0 + D, lt.u0, lt.u1]; }
          else { cx = ix1 - D / 2; cz = um; rot = Math.PI / 2; ar = [ix1 - D, ix1 + (cl ? 0 : 2), lt.u0, lt.u1]; }
          if (lt.gap) { T.al.push({ r: ar, side, bi }); return; }
          const prev = lots[li - 1], next = lots[li + 1];
          // 열린 옆면(창을 낼 수 있음): 골목·줄 끝(모퉁이 길)
          const endA = li === 0, endB = li === lots.length - 1;
          const lo = { a: !prev || prev.gap, b: !next || next.gap };
          const cornerA = endA && (side === "n" || side === "s"), cornerB = endB && (side === "n" || side === "s");
          // 로컬 x 방향(왼쪽 l = -x): n(rot π) 은 로컬 +x = 월드 -x, s 는 +x = +x, w(-π/2) +x = 월드 +z?, e +x = -z
          const lxPos = side === "n" ? "a" : side === "s" ? "b" : side === "w" ? "b" : "a";
          const open = { l: lxPos === "a" ? lo.b : lo.a, r: lxPos === "a" ? lo.a : lo.b };
          if (cornerA || cornerB) { if ((side === "n" && cornerA) || (side === "s" && cornerA)) { /* x0 쪽 모퉁이 */ if (lxPos === "a") open.r = true; else open.l = true; } if ((side === "n" && cornerB) || (side === "s" && cornerB)) { if (lxPos === "a") open.l = true; else open.r = true; } }
          T.bl.push({ x: cx, z: cz, rot, w: wd, d: D, side, closed: cl, open, bi, corner: cornerA || cornerB });
        });
      };
      row("n", ix0, ix1, Dn); row("s", ix0, ix1, Ds);
      if (sideOK) { row("w", yz0, yz1, Dw); row("e", yz0, yz1, De); }
      else { // 좁은 구역: 뒷골목 양 끝이 길로 열림
        if (yz1 - yz0 > 2.5) T.al.push({ r: [ix0, ix1, yz0, yz1], side: "back", bi });
      }
    });
    // ② 건물 종류 고르기: 둘레 = 높은 막힌 건물, 나머지 = 들어가는 집(1·2층)·옥상 건물·막힌 건물
    let nRoom = 0, nRoof = 0, signI = 0;
    for (const b of T.bl) {
      b.y = G;
      const r = RT(), deepOK = b.d >= 7.4 && b.w >= 6.5 && b.w <= 11, roomOK = b.d >= 6 && b.w >= 5.2 && b.w <= 11.5;
      if (b.closed) { b.kind = "bd"; b.h = 8 + RT() * 5; }
      else if (roomOK && r < 0.1) { b.kind = "room"; b.sto = 1; b.h = 3.15; }
      else if (deepOK && r < 0.2) { b.kind = "room"; b.sto = 2; b.h = 6.45; }
      else if (b.w >= 6.2 && b.d >= 7 && r < 0.3 && nRoof < 10 && !T.bl.some(o => o.kind === "roof" && Math.hypot(o.x - b.x, o.z - b.z) < 40)) { b.kind = "roof"; b.h = 3.6; nRoof++; }
      else { b.kind = "solid"; const k = RT(); b.h = k < 0.3 ? 3.8 + RT() * 0.6 : k < 0.75 ? 6.6 + RT() * 0.8 : 9.6 + RT() * 0.9; }
      b.skin = ["plaster", "plaster", "plaster", "brick", "brick", "concrete"][Math.floor(RT() * 6)];
      b.tint = Math.floor(RT() * 8); b.roof = b.kind === "room" && b.sto === 1 ? "gable" : b.kind === "solid" && b.h < 4.5 && RT() < 0.6 ? "gable" : "flat";
      b.shop = !b.closed && RT() < 0.7; b.sign = b.shop ? T_SIGNS[signI++ % T_SIGNS.length] : null; b.seed = Math.floor(RT() * 1e6);
      if (b.kind === "room") nRoom++;
    }
    // 이름 붙은 곳 가까이 가장 가까운 건물은 꼭 들어가는 집(장소마다 하나 이상)
    for (const lm of world.landmarks) {
      let best = null, bd = 40; for (const b of T.bl) { if (b.closed || b.kind === "room" || b.d < 6 || b.w > 11.5 || b.w < 5.2) continue; const d = Math.hypot(b.x - lm.x, b.z - lm.z); if (d < bd) { bd = d; best = b; } }
      if (best) { best.kind = "room"; best.sto = best.d >= 7.4 && best.w >= 6.5 && best.w <= 11 ? 2 : 1; best.h = best.sto === 2 ? 6.45 : 3.15; best.roof = best.sto === 1 ? "gable" : "flat"; }
    }
    // ②-2 12/16 BK '건물이 너무 많아서 플레이시간이 오래 걸린다': 막힌(가득 찬) 건물을 약 1/3 덜어 냄. 들어가는 집·옥상 건물·둘레 벽 건물은 그대로.
    // 통째로 비운 구역 = 주차장(T_PARK)·작은 광장(T_PLAZA), 줄 중간을 비운 자리 = 빈터(자갈 + 낮은 담·차·상자 엄폐)
    T.lots = [{ r: T_PARK, k: "park" }, { r: T_PLAZA, k: "plaza" }];
    T.cut = 0;
    T.bl = T.bl.filter(b => {
      if (b.closed || b.kind !== "solid" || !(inRect(T_PARK, b.x, b.z) || inRect(T_PLAZA, b.x, b.z) || T_THIN.some(r => inRect(r, b.x, b.z)))) return true;
      const ew = Math.abs(Math.sin(b.rot)) > 0.5, hx = (ew ? b.d : b.w) / 2, hz = (ew ? b.w : b.d) / 2;
      if (!inRect(T_PARK, b.x, b.z) && !inRect(T_PLAZA, b.x, b.z)) T.yards.push({ r: [b.x - hx, b.x + hx, b.z - hz, b.z + hz], bi: b.bi, lot: { x: b.x, z: b.z, rot: b.rot, w: b.w, d: b.d } });
      T.cut++; return false;
    });
    // ③ 충돌체
    for (const b of T.bl) {
      if (b.kind === "room") { townRoom(world, b); continue; }
      const c = addBox(world, b.x, b.z, b.w / 2, b.d / 2, b.rot, G - 1, G + b.h, "bld"); c.bld = 1;
      if (b.roof === "gable") { const pk = Math.min(2.2, b.w * 0.16 + 0.6), ov = 0.4, top = G + b.h; const rf = addBox(world, b.x, b.z, b.w / 2 + ov, b.d / 2 + ov, b.rot, top, top + 0.1 + pk, "roof"); rf.nm = 1; rf.nb = 1; rf.rf = 1; rf.sh = gableSh(b.x, b.z, b.w / 2 + ov, b.d / 2 + ov, b.rot, top, pk); b.pk = pk; b.rfc = rf; b.rov = ov; b.rtop = top; }
      if (b.kind === "roof") {   // 옥상: 난간(0.95m) + 안마당 쪽 바깥 계단(12칸 × 0.3m)
        const top = G + b.h, hw = b.w / 2, hd = b.d / 2, sgn = RT() < 0.5 ? -1 : 1;
        const run = 0.42, n = 12, sx0 = -sgn * (hw - 0.4);   // 계단은 뒷벽(로컬 -z) 바깥을 따라 오름(한쪽 끝에서 시작)
        for (let k = 1; k <= n; k++) { const lx = sx0 + sgn * (k - 0.5) * run, q = L0(b, lx, -hd - 0.55); const st = addBox(world, q[0], q[1], run / 2 + 0.005, 0.55, b.rot, G - 0.5, G + k * 0.3, "stair"); st.stair = 1; }
        const gapU = sx0 + sgn * (n * run);   // 계단 끝(옥상 오르는 자리)
        const par = (lx, lz, phw, phd) => { const q = L0(b, lx, lz); const p = addBox(world, q[0], q[1], phw, phd, b.rot, top, top + 0.95, "parapet"); p.nb = 1; return p; };
        par(0, hd - 0.1, hw, 0.1); par(-hw + 0.1, 0, 0.1, hd); par(hw - 0.1, 0, 0.1, hd);
        // 뒤 난간: 계단 끝에 1.3m 틈
        const g0 = Math.min(gapU, gapU + sgn * 1.3), g1 = Math.max(gapU, gapU + sgn * 1.3);
        if (g0 + hw > 0.2) par((-hw + g0) / 2, -hd + 0.1, (g0 + hw) / 2, 0.1);
        if (hw - g1 > 0.2) par((g1 + hw) / 2, -hd + 0.1, (hw - g1) / 2, 0.1);
        b.stair = { sgn, sx0, run, n, gap: [g0, g1] };
        const lq = L0(b, 0, 0.5); T.roofs.push({ x: lq[0], z: lq[1], y: top, b });
        // r2(12/16 비평 '옥상이 맨바닥'): 앞쪽 두 모서리에 계단실(올라선 곳 엄폐, 2.3m) · 물탱크(받침 포함 1.6m). 둘 다 충돌, 물건 자리(가운데)·계단 틈(뒤)과 떨어짐
        { const hq = L0(b, sgn * (hw - 1.3), hd - 1.2), hut = addBox(world, hq[0], hq[1], 0.9, 0.8, b.rot, top, top + 2.3, "roofhut"); hut.sh = [shapeBox(hq[0], hq[1], 0.9, 0.8, b.rot, top, top + 2.3)];
          const tq = L0(b, -sgn * (hw - 0.95), hd - 0.95); addCyl(world, tq[0], tq[1], 0.62, top, top + 1.6, "tank").sh = [{ t: "cyl", x: tq[0], z: tq[1], r: 0.62, y0: top, y1: top + 1.6 }];
          b.roofKit = { hut: [sgn * (hw - 1.3), hd - 1.2], tank: [-sgn * (hw - 0.95), hd - 0.95] }; }
      }
    }
    // ③-2 r1 고침(12/16 비평 '200m 저격 골목·빈 마당'): 긴 거리 40~50m 마다 길로 4~6m 튀어나온 단층 가게(양쪽 번갈아) → 시야가 끊김
    townJuts(world, RT);
    // 12/16 비평 r4: 그림은 옆 건물에 붙은 쪽 처마를 내밀지 않음(island-town touch) → 총알 모양도 같게
    { const foot = (o, x, z, m) => { const dx = x - o.x, dz = z - o.z, c = Math.cos(o.rot), s = Math.sin(o.rot), lx = dx * c - dz * s, lz = dx * s + dz * c; return Math.abs(lx) < o.w / 2 + m && Math.abs(lz) < o.d / 2 + m; };
      for (const b of T.bl) { if (!b.rfc) continue;
        const top = b.rtop, ov = b.rov, tch = (lx, lz) => { const q = L0(b, lx, lz); return T.bl.some(o => o !== b && G + o.h + (o.kind === "room" ? 0.3 : 0) > top - 0.3 && foot(o, q[0], q[1], 0.05)); };
        const oxp = tch(b.w / 2 + 0.3, 0) ? 0.02 : ov, oxm = tch(-b.w / 2 - 0.3, 0) ? 0.02 : ov, ozp = tch(0, b.d / 2 + 0.3) ? 0.02 : ov, ozm = tch(0, -b.d / 2 - 0.3) ? 0.02 : ov;
        const yr = top + 0.1 + b.pk, N = 10, hw = b.w / 2 + (oxp + oxm) / 2, cx = (oxp - oxm) / 2, sh = [];
        const ex = (o, y) => { const hd = b.d / 2 + o, ye = top - o * b.pk / (b.d / 2) * 0.6; return Math.max(0.05, hd * (1 - (y - ye) / (yr - ye)) - 0.02); };   // 그린 지붕면(처마 ye → 용마루 yr)이 높이 y 에 닿는 자리
        for (let k = 0; k < N; k++) { const y0 = k ? top + (yr - top) * k / N : top, y1 = top + (yr - top) * (k + 1) / N, ep = ex(ozp, y1), em = ex(ozm, y1), q = L0(b, cx, (ep - em) / 2); sh.push(shapeBox(q[0], q[1], hw, (ep + em) / 2, b.rot, y0, y1)); }
        b.rfc.sh = sh; } }
    // ④ 거리 끝 막음(둘레 쪽 길 끝 = 철문 달린 벽) + 포구 둑(보이지 않는 벽: 물로 못 나감, 총알은 지나감)
    const endWall = (x, z, hw, hd, gate) => { const c = addBox(world, x, z, hw, hd, 0, G - 1, G + 3.6, "endwall"); T.ends.push({ x, z, hw, hd, gate }); return c; };
    for (const s of T_STREETS) { if (isEdge(s[2], TOWN.Z0)) endWall((s[0] + s[1]) / 2, TOWN.Z0 + 0.3, (s[1] - s[0]) / 2 + 0.3, 0.3, 1); if (isEdge(s[0], TOWN.X0)) endWall(TOWN.X0 + 0.3, (s[2] + s[3]) / 2, 0.3, (s[3] - s[2]) / 2 + 0.3, 1); if (isEdge(s[1], TOWN.X1)) endWall(TOWN.X1 - 0.3, (s[2] + s[3]) / 2, 0.3, (s[3] - s[2]) / 2 + 0.3, 1); }
    endWall(TOWN.X0 + 0.3, (T_QUAY[2] + T_QUAY[3]) / 2, 0.3, (T_QUAY[3] - T_QUAY[2]) / 2 + 0.3, 0); endWall(TOWN.X1 - 0.3, (T_QUAY[2] + T_QUAY[3]) / 2, 0.3, (T_QUAY[3] - T_QUAY[2]) / 2 + 0.3, 0);
    { const q = addBox(world, 0, TOWN.Z1 + 0.35, 141, 0.3, 0, G - 2, G + 5, "quay"); q.sh = []; q.nb = 0; }
    // ⑤ 엄폐물(거리·마당·안마당·포구)
    townProps(world, RT);
    if (duel) marketDay(world);   // 12/25 결투장만: 장날 물건(난수 안 씀 → 큰 판 소금장터는 그대로)
    // ⑥ 착지·물건 자리 후보(트인 곳)
    buildGrid(world);
    buildTownNav(world);
    return world;
  }
  // 들어가는 집(1층 가게·2층 집): 섬 addRoom 과 같은 방 기록(봇 문 드나들기·창가 싸움·집 안 물건이 그대로 돎) + 2층(계단·바닥 구멍)
  function townRoom(world, b) {
    const { T, DW, DH, WW, SILL, WTOP, FL, UP0, UP1 } = TROOM, G = TOWN.G, w = b.w, d = b.d, two = b.sto === 2;
    const fy = G + 0.15, ceil1 = two ? fy + FL - 0.25 : fy + 3.0, fy2 = fy + FL, top = two ? fy2 + 2.9 : ceil1, yA = G - 1, yB = two ? top + 0.25 : top;
    const c = Math.cos(b.rot), s = Math.sin(b.rot), L = (lx, lz) => [b.x + lx * c + lz * s, b.z - lx * s + lz * c];
    const R = rng(((Math.round(b.x * 1000) * 73856093) ^ (Math.round(b.z * 1000) * 19349663) ^ 0x51a7) >>> 0);
    const idx = world.rooms.length, hx = w / 2 - T, hz = d / 2 - T, sx = R() < 0.5 ? -1 : 1, ss = -sx;
    const segL = w / 2 - DW / 2, wins = [];
    if (segL >= 1.6) { wins.push({ s: "f", u: -(DW / 2 + segL / 2), f: 0 }); wins.push({ s: "f", u: DW / 2 + segL / 2, f: 0 }); }
    wins.push({ s: "b", u: w >= 6 ? -sx * w * 0.22 : 0, f: 0 });
    const stairSide = ss < 0 ? "l" : "r";
    for (const k of ["l", "r"]) if (b.open[k] && !(two && k === stairSide)) wins.push({ s: k, u: 0, f: 0 });
    if (two) {
      if (w >= 5) { wins.push({ s: "f", u: -w / 4 - 0.15, f: 1 }); wins.push({ s: "f", u: w / 4 + 0.15, f: 1 }); }
      wins.push({ s: "b", u: sx * w * 0.2, f: 1 });
      for (const k of ["l", "r"]) if (b.open[k]) wins.push({ s: k, u: 0, f: 1 });
    }
    const wy = wn => wn.f ? [fy2 + UP0, fy2 + UP1] : [fy + SILL, fy + WTOP];
    const mk = (lx, lz, hw, hd, y0, y1, tag) => { const q = L(lx, lz), bx = addBox(world, q[0], q[1], hw, hd, b.rot, y0, y1, tag); bx.room = idx; return bx; };
    const wall = (ax, at, a, e, ws) => {
      const m = (a + e) / 2, hl = (e - a) / 2;
      const col = ax === "x" ? mk(m, at, hl, T / 2, yA, yB, "wall") : mk(at, m, T / 2, hl, yA, yB, "wall");
      if (!ws.length) return col;
      const holes = ws.map(wn => { const [y0, y1] = wy(wn); return [wn.u - WW / 2, wn.u + WW / 2, y0, y1]; });
      const cuts = [a, e]; for (const h of holes) cuts.push(h[0], h[1]); cuts.sort((p, q) => p - q);
      const sh = [];
      for (let i = 0; i < cuts.length - 1; i++) {
        const u0 = Math.max(a, cuts[i]), u1 = Math.min(e, cuts[i + 1]); if (u1 - u0 < 0.01) continue;
        const um = (u0 + u1) / 2; let ys = [[yA, yB]];
        for (const h of holes) if (um > h[0] && um < h[1]) ys = ys.flatMap(([p0, p1]) => { const o = []; if (h[2] > p0) o.push([p0, Math.min(p1, h[2])]); if (h[3] < p1) o.push([Math.max(p0, h[3]), p1]); return o.filter(r => r[1] - r[0] > 0.01); });
        const q = ax === "x" ? L(um, at) : L(at, um), uh = (u1 - u0) / 2;
        for (const [y0, y1] of ys) sh.push(ax === "x" ? shapeBox(q[0], q[1], uh, T / 2, b.rot, y0, y1) : shapeBox(q[0], q[1], T / 2, uh, b.rot, y0, y1));
      }
      col.sh = sh;
      col.win = ws.map(wn => { const q = ax === "x" ? L(wn.u, at) : L(at, wn.u), [y0, y1] = wy(wn); return { x: q[0], z: q[1], y0, y1, hw: WW / 2 }; });
      return col;
    };
    const on = k => wins.filter(x => x.s === k);
    wall("x", -d / 2 + T / 2, -w / 2, w / 2, on("b"));
    wall("z", w / 2 - T / 2, -d / 2 + T, d / 2 - T, on("r"));
    wall("z", -w / 2 + T / 2, -d / 2 + T, d / 2 - T, on("l"));
    wall("x", d / 2 - T / 2, -w / 2, -DW / 2, on("f").filter(x => x.u < 0));
    wall("x", d / 2 - T / 2, DW / 2, w / 2, on("f").filter(x => x.u > 0));
    const lin = mk(0, d / 2 - T / 2, DW / 2, T / 2, fy + DH, two ? fy2 : yB, "wall"); lin.nm = 1; lin.nb = 1;   // 문 위 벽(머리는 안 밀어냄)
    { const h = L(DW / 2 - 0.015, d / 2 - T / 2); addDoor(world, h[0], h[1], b.rot, DW - 0.03, fy + 0.02, fy + DH - 0.02, "town").room = idx; }
    if (two) mk(0, d / 2 - T / 2, DW / 2, T / 2, fy2, yB, "wall");   // 2층 문 위 벽(2층에선 막음)
    const fl = mk(0, 0, hx, hz, yA, fy, "floor"); fl.nb = 1;
    // 지붕: 1층 = 맞배(움직임은 안 막음), 2층 = 평지붕 판
    if (two) { const rf = mk(0, 0, w / 2, d / 2, top, top + 0.25, "roof"); rf.nb = 1; rf.rf = 1; }
    else { const pk = Math.min(2.0, w * 0.15 + 0.55), ov = 0.5; const rf = mk(0, 0, w / 2 + ov, d / 2 + ov, top, top + 0.1 + pk, "roof"); rf.nm = 1; rf.nb = 1; rf.rf = 1; rf.sh = gableSh(b.x, b.z, w / 2 + ov, d / 2 + ov, b.rot, top, pk); b.pk = pk; b.rfc = rf; b.rov = ov; b.rtop = top; }
    // 2층: 옆벽 따라 계단(앞 → 뒤로 11칸 × 0.3m) + 계단 위 바닥 구멍 + 구멍 둘레 난간
    let hole = null, stair = null;
    if (two) {
      const sw = 1.05, x0 = ss < 0 ? -hx : hx - sw, x1 = x0 + sw, z0s = hz - 1.2, run = 0.42, n = 11;
      for (let k = 1; k <= n; k++) { const st = mk((x0 + x1) / 2, z0s - (k - 0.5) * run, sw / 2, run / 2 + 0.005, fy - 0.5, fy + k * 0.3, "stair"); st.stair = 1; }
      const zTop = z0s - n * run, h0 = zTop - 0.05, h1 = z0s - 2 * run;   // r1: 구멍을 한 칸 앞으로(내려올 때 5번째 칸에서 머리가 2층 바닥에 걸려 멈추던 것)
      hole = { x0, x1, z0: h0, z1: h1 }; stair = { x0, x1, z0s, run, n };
      const slab = (a0, a1, b0, b1) => { if (a1 - a0 < 0.05 || b1 - b0 < 0.05) return; const p = mk((a0 + a1) / 2, (b0 + b1) / 2, (a1 - a0) / 2, (b1 - b0) / 2, ceil1, fy2, "slab"); p.nb = 1; p.rf = 1; };
      if (ss < 0) slab(x1, hx, -hz, hz); else slab(-hx, x0, -hz, hz);
      slab(x0, x1, -hz, h0); slab(x0, x1, h1, hz);
      const rx = ss < 0 ? x1 + 0.04 : x0 - 0.04, r1 = mk(rx, (h0 + h1) / 2, 0.04, (h1 - h0) / 2, fy2, fy2 + 1.0, "rail"); r1.sh = []; r1.nb = 1;
      const r2 = mk((x0 + x1) / 2, h1 + 0.04, sw / 2, 0.04, fy2, fy2 + 1.0, "rail"); r2.sh = []; r2.nb = 1;
    }
    // 방 안 살림(1층): 선반·탁자·상자 + 물건 자리. 문에서 가운데 길은 비워 둠
    const big = hx >= 1.8 && hz >= 1.5, furn = [], loot = [];
    const fu = (k, lx, lz, hw, hd, ht, o = {}, up) => {
      const y0 = up ? fy2 : fy;
      furn.push({ k, x: lx, z: lz, hw, hd, h: ht, up: up ? 1 : 0, ...o });
      const bx = mk(lx, lz, hw, hd, up ? fy2 - 0.02 : yA, y0 + ht, "furn"); bx.fu = 1; if (up) bx.nb = 1;
      if (k === "shelf" || k === "table" || k === "counter" || k === "shelves" || k === "shelf2" || k === "rail") bx.pen = 0.65;
      if (y0 + ht + 1.8 > (up ? top : ceil1) - 0.22) bx.nc = 1;
      if (k === "table") { const q = L(lx, lz); bx.sh = [shapeBox(q[0], q[1], hw, hd, b.rot, y0 + ht - 0.07, y0 + ht)]; }
    };
    fu("shelf", sx * (hx - 0.3), -hz + 0.62, 0.25, 0.55, 1.7);
    if (!two && big) fu("table", -sx * (hx - 0.85), -0.15, 0.55, 0.35, 0.78);
    if (b.shop && !two && w >= 6.5) fu("counter", -sx * (hx - 0.5), hz - 1.6, 0.35, 0.7, 0.95);
    fu("crate", sx * (hx - 0.45), hz - 0.45, 0.4, 0.4, sx > 0 ? 1.45 : 0.8, { stack: sx > 0 });
    if (w >= 8 && !two) fu("crate", sx * 0.6, -hz + 0.5, 0.42, 0.42, 0.84);
    if (two) { fu("table", sx * (hx - 0.9), -hz + 0.9, 0.55, 0.4, 0.78, {}, 1); fu("crate", sx * (hx - 0.45), hz - 0.5, 0.42, 0.42, 0.84, {}, 1); fu("crate", 0, -hz + 0.5, 0.42, 0.42, 0.84, {}, 1); }
    // r1(12/16 비평 '방이 텅 빔'): 가게 = 냉장고·벽 선반, 집 = 옷장·이불·앉은뱅이 상. 벽에 붙여 놓을 자리를 차례로 살펴 문 길·계단·창·다른 살림과 안 겹치는 첫 자리에
    const stairR = two ? { x0: (ss < 0 ? -hx : hx - 1.05) - 0.3, x1: (ss < 0 ? -hx + 1.05 : hx) + 0.3, z0: hz - 1.2 - 11 * 0.42 - 1.3, z1: hz } : null;
    const winHit = (lx, lz, hw, hd, ht, f) => ht > SILL - 0.1 && wins.some(wn => wn.f === f && (wn.s === "b" ? lz - hd < -hz + 0.5 && Math.abs(lx - wn.u) < WW / 2 + hw + 0.1 : wn.s === "f" ? lz + hd > hz - 0.5 && Math.abs(lx - wn.u) < WW / 2 + hw + 0.1 : wn.s === "r" ? lx + hw > hx - 0.5 && Math.abs(lz - wn.u) < WW / 2 + hd + 0.1 : lx - hw < -hx + 0.5 && Math.abs(lz - wn.u) < WW / 2 + hd + 0.1));
    const fits = (lx, lz, hw, hd, ht, f) => {
      if (Math.abs(lx) + hw > hx - 0.02 || Math.abs(lz) + hd > hz - 0.02) return false;
      if (Math.abs(lx) < hw + 0.95 && lz + hd > hz - 1.7) return false;   // 문 길
      if (Math.abs(lx) < hw + 0.55 && Math.abs(lz + 0.3) < hd + 0.75) return false;   // 가운데(물건 자리·지나는 길)
      if (stairR && lx + hw > stairR.x0 && lx - hw < stairR.x1 && lz + hd > stairR.z0 && lz - hd < stairR.z1) return false;
      if (winHit(lx, lz, hw, hd, ht, f)) return false;
      return !furn.some(o => o.up === f && Math.abs(o.x - lx) < o.hw + hw + 0.18 && Math.abs(o.z - lz) < o.hd + hd + 0.18);
    };
    const place = (k, cands, ht, o, f) => { for (const [lx, lz, hw, hd, face] of cands) if (fits(lx, lz, hw, hd, ht, f)) { if (o && o.soft) { furn.push({ k, x: lx, z: lz, hw, hd, h: ht, up: f, face, soft: 1 }); return true; } fu(k, lx, lz, hw, hd, ht, { face }, f); return true; } return false; };
    const along = (f, hw, hd) => {   // 벽에 붙는 자리 후보: 뒷벽 양 끝 → 옆벽 가운데 → 옆벽 앞쪽
      const out = [];
      for (const sg of [-sx, sx]) { out.push([sg * (hx - hw - 0.02), -hz + hd + 0.02, hw, hd, "+z"]); out.push([sg * (hx - hd - 0.02), -hz + 1.7, hd, hw, sg > 0 ? "-x" : "+x"]); out.push([sg * (hx - hd - 0.02), 0.2, hd, hw, sg > 0 ? "-x" : "+x"]); out.push([sg * (hx - hd - 0.02), hz - 2.4, hd, hw, sg > 0 ? "-x" : "+x"]); }
      out.push([0, -hz + hd + 0.02, hw, hd, "+z"]);
      return out;
    };
    if (b.shop) {
      place("fridge", along(0, 0.36, 0.32), 1.85, null, 0);
      place("shelf2", along(0, 0.6, 0.2), 1.5, null, 0);
    } else {
      place("wardrobe", along(0, 0.5, 0.3), 1.95, null, 0);
      place("lowtable", [[sx * 0.9, -hz + 1.4, 0.45, 0.3], [-sx * 0.9, -hz + 1.4, 0.45, 0.3], [sx * (hx - 0.8), 0.6, 0.3, 0.45], [-sx * (hx - 0.8), 0.6, 0.3, 0.45]], 0.36, null, 0);
      place("bedding", along(0, 0.5, 0.95).concat(along(0, 0.95, 0.5)), 0.12, { soft: 1 }, 0);
    }
    if (two) {
      place("wardrobe", along(1, 0.5, 0.3), 1.95, null, 1);
      place("bedding", along(1, 0.95, 0.5).concat(along(1, 0.5, 0.95)), 0.12, { soft: 1 }, 1);
    }
    // r2(12/16 비평 '2층 방이 빈 상자'): 방마다 살림 묶음(집 seed 로 고름, 난수는 안 씀): 이불장+이불 더미 · 앉은뱅이 상+방석 · 옷걸이+옷 · 브라운관 TV+장.
    // 물건 자리(가운데·창가 점)는 비워 둠. 키 큰 것은 충돌(엄폐), 이불 더미·방석은 그림만(0.42m 이하)
    { const lootAt = f => f ? [[sx * 0.4, 0.4]].concat(w >= 7 ? [[sx * (hx - 0.6), 0.9]] : []) : [[0, -0.3]].concat(big ? [[sx * (hx - 0.6), 0.2]] : []);
      const placeL = (k, cands, ht, o, f) => place(k, cands.filter(([lx, lz, hw, hd]) => !lootAt(f).some(([qx, qz]) => Math.abs(qx - lx) < hw + 0.5 && Math.abs(qz - lz) < hd + 0.5)), ht, o, f);
      const SETS = [
        f => { if (!placeL("ibul", along(f, 0.5, 0.28), 1.7, null, f)) return false; placeL("quilts", along(f, 0.45, 0.35).concat(along(f, 0.35, 0.45)), 0.42, { soft: 1 }, f); return true; },
        f => { if (placeL("lowtable", [[-sx * 0.9, -hz + 1.5, 0.45, 0.3], [sx * 0.9, -hz + 1.5, 0.45, 0.3], [-sx * (hx - 0.8), 0.6, 0.3, 0.45], [sx * (hx - 0.8), 0.6, 0.3, 0.45]], 0.36, null, f)) { const t = furn[furn.length - 1]; return placeL("cushions", [[t.x, t.z + t.hd + 0.42, 0.5, 0.2], [t.x + t.hw + 0.42, t.z, 0.2, 0.45], [t.x - t.hw - 0.42, t.z, 0.2, 0.45], [t.x, t.z - t.hd - 0.42, 0.5, 0.2]], 0.1, { soft: 1 }, f) || true; } return false; },
        f => placeL("rail", along(f, 0.6, 0.22), 1.55, null, f),
        f => placeL("tvset", along(f, 0.5, 0.25), 0.95, null, f),
      ];
      const hs = Math.abs(b.seed | 0) % 9973;
      if (two) { let n = 0; for (let k = 0; k < 4 && n < 2; k++) if (SETS[(hs + k) % 4](1)) n++; }   // 고른 묶음이 안 들어가면 다음 묶음(방마다 둘까지)
      else if (!b.shop) for (let k = 0; k < 3; k++) if (SETS[[0, 2, 3][(hs + k) % 3]](0)) break;
      // r3(12/16 비평 '2층 방이 아직 빔' 3번째 → 방법을 바꿈): 집 번호로 돌리는 방 틀 4가지. 벽에 붙는 큰 가구(키 0.8m 넘는 엄폐, 상자 빼고)를
      // 방마다 4개까지 채움 — 서랍장(0.85m, 창 밑에도 들어감) · 책장(1.9m) · 선반(1.2m). 모두 충돌(엄폐), 물건 자리·문 길·계단·창은 비움
      const nBig = f => furn.filter(o => o.up === f && !o.soft && o.h >= 0.8 && o.k !== "crate").length;
      const under = f => wins.filter(wn => wn.f === f).map(wn => wn.s === "f" ? [wn.u, hz - 0.27, 0.5, 0.25, "-z"] : wn.s === "b" ? [wn.u, -hz + 0.27, 0.5, 0.25, "+z"] : wn.s === "r" ? [hx - 0.27, wn.u, 0.25, 0.5, "-x"] : [-hx + 0.27, wn.u, 0.25, 0.5, "+x"]);
      const TPL = [["dresser", "bookshelf", "shelves"], ["bookshelf", "dresser", "shelves"], ["dresser", "shelves", "bookshelf"], ["shelves", "bookshelf", "dresser"]];
      for (const f of (two ? [1] : []).concat(b.shop ? [] : [0])) for (const k of TPL[(hs + f) % 4]) {
        if (nBig(f) >= 4) break;
        if (k === "dresser") placeL("dresser", under(f).concat(along(f, 0.5, 0.25)), 0.85, null, f);
        else if (k === "bookshelf") placeL("bookshelf", along(f, 0.5, 0.16), 1.9, null, f);
        else placeL("shelves", along(f, 0.3, 0.2), 1.2, null, f);
      }
      // 12/16 감독관 r3: 2층 방은 벽에 붙은 큰 가구(0.8m 넘는 엄폐)가 꼭 3개 이상 — 모자라면 좁은 것·앞벽 모서리까지 살펴 채움
      if (two) { const more = (hw, hd) => { const o = along(1, hw, hd); for (let u = -1; u <= 1.001; u += 0.125) { o.push([u * (hx - hw - 0.02), -hz + hd + 0.02, hw, hd, "+z"], [u * (hx - hw - 0.02), hz - hd - 0.02, hw, hd, "-z"]); for (const sg of [-1, 1]) o.push([sg * (hx - hd - 0.02), u * (hz - hw - 0.02), hd, hw, sg > 0 ? "-x" : "+x"]); } return o; };   // 네 벽을 0.125 칸마다
        for (const [k, hw, hd, ht] of [["shelves", 0.3, 0.2, 1.2], ["dresser", 0.4, 0.22, 0.85], ["bookshelf", 0.36, 0.16, 1.9], ["shelves", 0.24, 0.18, 1.2], ["dresser", 0.32, 0.2, 0.85]]) {
          if (nBig(1) >= 3) break; if (!placeL(k, more(hw, hd), ht, null, 1)) place(k, more(hw, hd), ht, null, 1); } } }
    loot.push([0, -0.3]);
    if (big) loot.push([sx * (hx - 0.6), 0.2]);
    const up = [];
    if (two) {   // 2층 살림: 탁자 + 상자 둘(창가 엄폐), 물건 1~2(살림은 위에서 먼저 놓음)
      up.push(L(sx * 0.4, 0.4)); if (w >= 7) up.push(L(sx * (hx - 0.6), 0.9));
      for (const q of up) world.town.upLoot.push({ x: q[0], z: q[1], y: fy2, room: idx });
    }
    b.room = { fy, fy2: two ? fy2 : null, ceil1, top, sx, wins, furn, loot, DW, DH, T, WW, SILL, WTOP, stair, hole, i: idx };
    const wl = wins.filter(wn => !wn.f).map(wn => {
      const [lx, lz, nx, nz] = wn.s === "f" ? [wn.u, hz - 0.5, 0, 1] : wn.s === "b" ? [wn.u, -hz + 0.5, 0, -1] : wn.s === "r" ? [hx - 0.5, wn.u, 1, 0] : [-hx + 0.5, wn.u, -1, 0];
      const q = L(lx, lz); return { x: q[0], z: q[1], nx: nx * c + nz * s, nz: -nx * s + nz * c };
    });
    world.rooms.push({ i: idx, x: b.x, z: b.z, cos: c, sin: s, hw: hx, hd: hz, fy, ceil: ceil1, lintel: fy + DH, out: L(0, d / 2 + 1.3), inn: L(0, hz - 0.75), wins: wl, loot: loot.map(q => L(q[0], q[1])), lm: null, hole, up: two ? { fy: fy2, ceil: top } : null, stair: two ? { xc: (stair.x0 + stair.x1) / 2, zb: stair.z0s + 0.55, zt: stair.z0s - stair.n * stair.run - 0.7 } : null });
  }
  // 튀어나온 가게: 넓은 길(8m 넘는 거리)의 네거리 사이 토막마다 ~28m 간격으로 양쪽 번갈아. 골목 입구·들어가는 집 문·네거리·옥상 계단 가까이는 비켜 자리를 옮김(못 찾으면 반대쪽)
  function townJuts(world, RT) {
    const T = world.town, G = TOWN.G;
    T.juts = [];
    const want = [];
    T_STREETS.forEach((s, si) => {
      const v = (s[1] - s[0]) < (s[3] - s[2]), wid = v ? s[1] - s[0] : s[3] - s[2]; if (wid < 8) return;
      const a = v ? s[2] : s[0], e = v ? s[3] : s[1], cuts = [];
      for (const o of T_STREETS.concat([T_SQUARE])) { if (o === s) continue; const ov = v ? o[0] < s[1] && o[1] > s[0] : o[2] < s[3] && o[3] > s[2]; if (ov) cuts.push(v ? [o[2], o[3]] : [o[0], o[1]]); }
      cuts.sort((p, q) => p[0] - q[0]);
      let u = a, sd = si % 2 ? 1 : -1;
      const segs = []; for (const c of cuts) { if (c[0] > u) segs.push([u, c[0]]); u = Math.max(u, c[1]); } if (e > u) segs.push([u, e]);
      for (const [p0, p1] of segs) { const L = p1 - p0; if (L < 26) continue; const n = Math.max(1, Math.round(L / 40)); /* 12/16 건물을 덜어 내며 28 → 40m 마다(긴 시야만 끊음) */ for (let k = 0; k < n; k++) { want.push([si, p0 + L * (k + 0.5) / n, sd]); sd = -sd; } }
    });
    for (const [si, u0, sd0] of want) for (const sd of [sd0, -sd0]) {
      if (T.juts.length && T.juts[T.juts.length - 1].ju === si * 1000 + Math.round(u0)) break;   // 한쪽에 섰으면 반대쪽은 안 봄
      const s = T_STREETS[si], v = (s[1] - s[0]) < (s[3] - s[2]), wid = v ? s[1] - s[0] : s[3] - s[2], P = wid > 10 ? 6 : 5, W = 7;
      const edge = v ? (sd < 0 ? s[0] : s[1]) : (sd < 0 ? s[2] : s[3]);   // 길 가장자리(보도와 맞닿는 선)
      const a0 = edge + sd * 2.3, a1 = edge - sd * P;   // 건물 선(보도 2m + 0.3 겹침) → 길 안쪽 P m
      const lo = Math.min(a0, a1), hi = Math.max(a0, a1), dep = hi - lo, ac = (lo + hi) / 2;
      let pick = null;
      for (let k = 0; k <= 26 && !pick; k++) {
        const u = Math.round(u0) + (k % 2 ? 1 : -1) * Math.ceil(k / 2);
        const r = v ? [lo, hi, u - W / 2, u + W / 2] : [u - W / 2, u + W / 2, lo, hi];
        if ((v ? r[2] : r[0]) < (v ? s[2] : s[0]) + 6 || (v ? r[3] : r[1]) > (v ? s[3] : s[1]) - 6) continue;
        if (T_STREETS.some(o => o !== s && r[0] < o[1] + 4 && r[1] > o[0] - 4 && r[2] < o[3] + 4 && r[3] > o[2] - 4) || (r[0] < T_SQUARE[1] + 4 && r[1] > T_SQUARE[0] - 4 && r[2] < T_SQUARE[3] + 4 && r[3] > T_SQUARE[2] - 4)) continue;   // 네거리·마당 가까이 아님
        if (T.al.some(a => r[0] < a.r[1] + 0.4 && r[1] > a.r[0] - 0.4 && r[2] < a.r[3] + 0.4 && r[3] > a.r[2] - 0.4)) continue;   // 골목 입구를 막지 않음
        if (world.rooms.some(q => q.out[0] > r[0] - 1.2 && q.out[0] < r[1] + 1.2 && q.out[1] > r[2] - 1.2 && q.out[1] < r[3] + 1.2)) continue;   // 집 문 앞 아님
        if (T.juts.some(o => Math.hypot(o.x - (v ? ac : u), o.z - (v ? u : ac)) < 14)) continue;
        pick = { u, r };
      }
      if (!pick) continue;
      const x = v ? ac : pick.u, z = v ? pick.u : ac;
      const rot = v ? (sd < 0 ? Math.PI / 2 : -Math.PI / 2) : (sd < 0 ? 0 : Math.PI);   // 앞면이 길 쪽
      const h = RT() < 0.7 ? 3.8 + RT() * 0.5 : 6.7 + RT() * 0.5;
      const b = { x, z, rot, w: W, d: dep, side: "j", closed: false, open: { l: true, r: true }, bi: -1, corner: false, jut: 1, y: G, kind: "solid", h,
        skin: ["plaster", "brick", "concrete", "plaster"][Math.floor(RT() * 4)], tint: Math.floor(RT() * 8), roof: "flat", shop: true, sign: T_SIGNS[(T.juts.length * 7 + 3) % T_SIGNS.length], seed: Math.floor(RT() * 1e6), ju: si * 1000 + Math.round(u0) };
      T.bl.push(b); T.juts.push(b);
      const c = addBox(world, x, z, W / 2, dep / 2, rot, G - 1, G + h, "bld"); c.bld = 1;
    }
  }
  function inHole(r, x, z) { const h = r.hole; if (!h) return false; const [lx, lz] = roomLocal(r, x, z); return lx > h.x0 - 0.05 && lx < h.x1 + 0.05 && lz > h.z0 && lz < h.z1 + 0.3; }
  // 12/25 느티나무 마당 결투장 '가운데와 가게 사이가 텅 비어 보임': 장날 물건 세 쌍(소금 가마니 더미 · 옹기전 · 손수레). 마당 가운데(0, -15)를 점으로 마주 보게 놓아 두 편이 같음.
  //  모두 1.0~1.25m(앉으면 가리고 서면 보임). 돌아다니는 점(WAY)·시작 자리에서 1m 넘게 떨어짐(tests/test_isle_duel.py)
  const JARS = [[-0.98, -0.40, 0.33, 0.84], [-0.22, -0.46, 0.35, 0.90], [0.55, -0.42, 0.31, 0.78], [1.10, -0.30, 0.22, 0.54], [-1.08, 0.26, 0.25, 0.58], [-0.56, 0.22, 0.24, 0.62], [0.02, 0.24, 0.27, 0.66], [0.58, 0.20, 0.22, 0.50], [1.04, 0.24, 0.24, 0.60], [-0.82, 0.66, 0.16, 0.32], [-0.30, 0.68, 0.17, 0.36], [0.34, 0.66, 0.15, 0.30], [0.80, 0.64, 0.17, 0.34]];
  function marketDay(world) {
    const T = world.town, G = TOWN.G;
    for (const s of [1, -1]) {
      const put = (k, x0, z0, r0, o) => { const x = x0 * s, z = -15 + (z0 + 15) * s, rot = r0 + (s < 0 ? Math.PI : 0), c = Math.cos(rot), n = Math.sin(rot), W = (lx, lz) => [x + lx * c + lz * n, z - lx * n + lz * c]; T.it.push(Object.assign({ k, x, z, rot, side: s }, o || {})); return { x, z, rot, W }; };
      { const q = put("saltstack", -18.6, -17.4, 0.12), b = addBox(world, q.x, q.z, 1.52, 0.80, q.rot, G - 0.5, G + 1.22, "crate");
        b.sh = [shapeBox(q.x, q.z, 1.48, 0.76, q.rot, G - 0.5, G + 0.87), shapeBox(q.x, q.z, 1.18, 0.72, q.rot, G + 0.87, G + 1.20)]; }
      { const q = put("jars", -19.4, -25.4, -0.35, { j: JARS }), b = addBox(world, q.x, q.z, 1.36, 0.84, q.rot, G - 0.5, G + 0.92, "planter");
        b.sh = JARS.map(([lx, lz, r, h]) => { const w = q.W(lx, lz); return { t: "cyl", x: w[0], z: w[1], r: r * 0.94, y0: G - 0.5, y1: G + 0.06 + h }; }); }
      { const q = put("cart", -8.6, -31.4, 1.25), b = addBox(world, q.x, q.z, 1.0, 0.62, q.rot, G - 0.5, G + 1.12, "crate");
        b.sh = [shapeBox(q.x, q.z, 0.96, 0.50, q.rot, G + 0.46, G + 0.86), shapeBox(q.x, q.z, 0.80, 0.42, q.rot, G + 0.86, G + 1.08), ...[-1, 1].map(e => { const w = q.W(-0.12, e * 0.56); return shapeBox(w[0], w[1], 0.33, 0.04, q.rot, G - 0.5, G + 0.66); })];
        const h = q.W(1.42, 0), hb = addBox(world, h[0], h[1], 0.44, 0.40, q.rot, G - 0.5, G + 0.78, "crate");
        hb.sh = [...[-1, 1].map(e => { const w = q.W(1.42, e * 0.36); return shapeBox(w[0], w[1], 0.46, 0.025, q.rot, G + 0.58, G + 0.76); }), (w => shapeBox(w[0], w[1], 0.025, 0.38, q.rot, G + 0.70, G + 0.76))(q.W(1.86, 0))]; }
    }
  }
  // 엄폐물: 1톤 트럭·승합차·나무 상자·팔레트·드럼통·콘크리트 방벽·장터 좌판·느티나무 단·전봇대·컨테이너·어시장 지붕 …
  function townProps(world, RT) {
    const T = world.town, G = TOWN.G, it = T.it;
    const doorNear = (x, z, r) => world.rooms.some(q => Math.hypot(q.out[0] - x, q.out[1] - z) < r);
    const free = (x, z, r) => !blockedAt(world, x, z, r) && !doorNear(x, z, r + 1.6) && !T.al.some(a => inRect(a.r, x, z, r * 0.5)) && roomAt(world, x, z, r) < 0 && !T.roofs.some(q => Math.hypot(q.b.x - x, q.b.z - z) < Math.hypot(q.b.w, q.b.d) / 2 + r + 1.2);
    const box = (x, z, hw, hd, rot, h, tag, y0 = G) => { const c = addBox(world, x, z, hw, hd, rot, y0 === G ? G - 0.5 : y0, y0 + h, tag); c.sh = [shapeBox(x, z, hw, hd, rot, y0 === G ? G - 0.5 : y0, y0 + h)]; return c; };
    const P = {
      crate(x, z, rot, s, stack) { box(x, z, s, s, rot, s * 2, "crate"); it.push({ k: "crate", x, z, rot, s, y: G }); if (stack) { const s2 = s * 0.85; box(x, z, s2, s2, rot + 0.3, s2 * 2, "crate", G + s * 2); it.push({ k: "crate", x, z, rot: rot + 0.3, s: s2, y: G + s * 2 }); } },
      pallet(x, z, rot, n) { box(x, z, 0.6, 0.5, rot, 0.15 * n + 0.45, "crate"); it.push({ k: "pallet", x, z, rot, n }); },
      barrel(x, z, k) { const c = addCyl(world, x, z, 0.3, G - 0.3, G + 0.9, "barrel"); it.push({ k: "barrel", x, z, v: k }); return c; },
      jersey(x, z, rot) { box(x, z, 1.5, 0.3, rot, 0.82, "jersey"); it.push({ k: "jersey", x, z, rot }); },
      truck(x, z, rot, col) {   // 1톤 트럭: 앞 운전칸(2.0m) + 운전석 보호대 + 뒤 짐칸(옆판 1.05m, 올라설 수 있음)
        const c = Math.cos(rot), s = Math.sin(rot), at = lz => [x + lz * s, z + lz * c];
        const a = at(-1.55); box(a[0], a[1], 0.86, 0.75, rot, 2.0, "truck");
        const gd = at(-0.78);
        const bq = at(0.75); const bed = box(bq[0], bq[1], 0.88, 1.55, rot, 1.05, "truck");
        bed.sh = [shapeBox(bq[0], bq[1], 0.88, 1.55, rot, G - 0.5, G + 0.75), shapeBox(gd[0], gd[1], 0.84, 0.06, rot, G + 0.75, G + 1.95)];
        it.push({ k: "truck", x, z, rot, col });
      },
      van(x, z, rot, col) { box(x, z, 0.9, 2.35, rot, 1.95, "van"); it.push({ k: "van", x, z, rot, col }); },
      stall(x, z, rot) { const c = box(x, z, 1.4, 0.6, rot, 0.9, "stall"); c.pen = 0.6; it.push({ k: "stall", x, z, rot, col: Math.floor(RT() * 5) }); },
      pole(x, z) { const c = addCyl(world, x, z, 0.16, G - 0.5, G + 9, "pole"); it.push({ k: "pole", x, z }); return c; },
      lamp(x, z, rot) { addCyl(world, x, z, 0.09, G - 0.5, G + 4.2, "lamp"); it.push({ k: "lamp", x, z, rot }); },
      container(x, z, rot, n, col) { box(x, z, 1.22, 3.05, rot, 2.6 * n, "container"); it.push({ k: "container", x, z, rot, n, col }); },
      bin(x, z) { addCyl(world, x, z, 0.33, G - 0.3, G + 1.1, "bin"); it.push({ k: "bin", x, z }); },
      acu(x, z, rot) { box(x, z, 0.42, 0.18, rot, 0.75, "acu"); it.push({ k: "acu", x, z, rot }); },
      moto(x, z, rot, col) { box(x, z, 0.3, 0.95, rot, 1.05, "moto"); it.push({ k: "moto", x, z, rot, col }); },
      planter(x, z, rot) { box(x, z, 1.1, 0.45, rot, 0.7, "planter"); it.push({ k: "planter", x, z, rot }); },
    };
    const streetDir = s => (s[1] - s[0]) < (s[3] - s[2]) ? "v" : "h";
    const nearCross = (x, z, own) => T_STREETS.some(o => o !== own && inRect(o, x, z, 5)) || inRect(T_SQUARE, x, z, 4) || inRect(T_QUAY, x, z, 4);
    // 거리: 길가에 세운 차·상자 더미·방벽·팔레트(20~30m 마다, 양쪽 번갈아)
    for (const s of T_STREETS) {
      const v = streetDir(s) === "v", a = v ? s[2] : s[0], e = v ? s[3] : s[1], hwid = v ? (s[1] - s[0]) / 2 : (s[3] - s[2]) / 2, mid = v ? (s[0] + s[1]) / 2 : (s[2] + s[3]) / 2;
      if (hwid < 4) continue;   // 좁은 샛길은 비움
      let side = RT() < 0.5 ? -1 : 1;
      for (let u = a + 10 + RT() * 8; u < e - 8; u += 17 + RT() * 12) {
        side = -side;
        const off = side * (hwid - 1.25), x = v ? mid + off : u, z = v ? u : mid + off, rot = v ? 0 : Math.PI / 2;
        if (nearCross(x, z, s) || doorNear(x, z, 4) || blockedAt(world, x, z, 1.6)) continue;
        const k = RT();
        if (k < 0.32) { if (!blockedAt(world, x, z, 2.4)) (RT() < 0.6 ? P.truck : P.van)(x, z, rot + (RT() < 0.5 ? Math.PI : 0), Math.floor(RT() * 6)); }
        else if (k < 0.55) { const o = v ? [0, 1.3] : [1.3, 0]; P.crate(x, z, RT(), 0.48 + RT() * 0.12, RT() < 0.5); if (!blockedAt(world, x + o[0], z + o[1], 0.6)) P.crate(x + o[0], z + o[1], RT(), 0.42, false); }
        else if (k < 0.72) P.jersey(v ? mid + side * (hwid - 2.4) : u, v ? u : mid + side * (hwid - 2.4), v ? Math.PI / 2 + (RT() - 0.5) * 0.5 : (RT() - 0.5) * 0.5);
        else if (k < 0.86) { P.pallet(x, z, rot + (RT() - 0.5) * 0.4, 2 + Math.floor(RT() * 3)); }
        else { P.barrel(x, z, 0); P.barrel(x + (v ? 0 : 0.7), z + (v ? 0.7 : 0), 1); }
      }
    }
    // r1: 튀어나온 가게 사이 길 가운데쯤 비스듬히 선 트럭·승합차(길을 반쯤 막음, 8~10대)
    { let nv = 0;
      for (const s of T_STREETS) {
        const v = streetDir(s) === "v", mid = v ? (s[0] + s[1]) / 2 : (s[2] + s[3]) / 2;
        const js = (T.juts || []).filter(b => inRect(s, b.x, b.z, 3)).map(b => v ? b.z : b.x).sort((p, q) => p - q);
        for (let i = 0; i + 1 < js.length && nv < 10; i++) {
          const gap = js[i + 1] - js[i]; if (gap < 22 || gap > 45) continue;
          const u = (js[i] + js[i + 1]) / 2 + (RT() - 0.5) * 4, off = (i % 2 ? 1 : -1) * (0.8 + RT() * 0.8), x = v ? mid + off : u, z = v ? u : mid + off;
          if (nearCross(x, z, s) || doorNear(x, z, 5) || blockedAt(world, x, z, 3.2)) continue;
          const tilt = (i % 2 ? 1 : -1) * (0.3 + RT() * 0.15), rot = (v ? 0 : Math.PI / 2) + tilt + (RT() < 0.5 ? Math.PI : 0);
          (nv % 3 === 2 ? P.van : P.truck)(x, z, rot, Math.floor(RT() * 6)); nv++;
        }
      }
      T.midVeh = nv; }
    // 보도: 전봇대(전깃줄은 그림만)·가로등·쓰레기통·실외기·오토바이
    T.poles = [];
    T_BLOCKS.forEach(bk => {
      const [x0, x1, z0, z1] = bk;
      const edges = [];
      if (!(Math.abs(z0 - TOWN.Z0) < 0.01)) edges.push(["n", x0, x1, z0 + 0.55]);
      edges.push(["s", x0, x1, z1 - 0.55]);
      if (!(Math.abs(x0 - TOWN.X0) < 0.01)) edges.push(["w", z0, z1, x0 + 0.55]);
      if (!(Math.abs(x1 - TOWN.X1) < 0.01)) edges.push(["e", z0, z1, x1 - 0.55]);
      for (const [sd, a, e, at] of edges) {
        for (let u = a + 6 + RT() * 4; u < e - 4; u += 16 + RT() * 6) {
          const x = sd === "n" || sd === "s" ? u : at, z = sd === "n" || sd === "s" ? at : u;
          if (!free(x, z, 0.4)) continue;
          P.pole(x, z); T.poles.push({ x, z, sd });
        }
        for (let u = a + 3 + RT() * 6; u < e - 3; u += 7 + RT() * 9) {
          const inner = sd === "n" ? [u, at + 1.2] : sd === "s" ? [u, at - 1.2] : sd === "w" ? [at + 1.2, u] : [at - 1.2, u];
          const [x, z] = inner, k = RT(), rot = sd === "n" ? 0 : sd === "s" ? Math.PI : sd === "w" ? Math.PI / 2 : -Math.PI / 2;
          if (!free(x, z, 0.6)) continue;
          if (k < 0.25) P.bin(x, z); else if (k < 0.5) P.acu(x, z, rot); else if (k < 0.7) P.moto(x, z, rot + Math.PI / 2 + (RT() - 0.5) * 0.3, Math.floor(RT() * 5)); else if (k < 0.85) P.crate(x, z, RT(), 0.4, false); else P.planter(x, z, rot + Math.PI / 2);
        }
      }
    });
    // 장터 마당: 가운데 느티나무 단(돌 단 0.45m + 굵은 줄기) + 좌판 두 줄 + 상자·트럭
    { const tx = 0, tz = -15;
      const pl = addBox(world, tx, tz, 3.6, 3.6, 0, G - 0.5, G + 0.9, "plinth"); pl.sh = [shapeBox(tx, tz, 3.6, 3.6, 0, G - 0.5, G + 0.9)];   // r1: 돌 단 0.9m(허리 엄폐)
      addCyl(world, tx, tz, 0.75, G - 0.5, G + 6.5, "trunk").sh = [{ t: "cyl", x: tx, z: tz, r: 0.7, y0: G - 0.5, y1: G + 6.5 }];
      it.push({ k: "bigtree", x: tx, z: tz });
      for (const sx of [-1, 1]) for (let k = 0; k < 5; k++) { const z = -40 + k * 11 + (sx > 0 ? 5 : 0); if (Math.abs(z - tz) < 6) continue; P.stall(sx * (13 + RT() * 2), z, Math.PI / 2 + (RT() - 0.5) * 0.15); }
      P.crate(-22, -30, 0.3, 0.55, true); P.crate(-23.2, -29.2, 0.8, 0.45, false); P.crate(24, 4, 0.1, 0.55, true); P.pallet(21, -36, 0.4, 3); P.pallet(-24, 8, 1.2, 2);
      P.truck(-26, -12, 0.08, 2); P.barrel(25, -20, 0); P.barrel(25.6, -19.4, 1); P.barrel(24.8, -18.8, 0);
      P.jersey(8, 6, 0.3); P.jersey(-7, -38, -0.2);
      for (const [x, z] of [[-31, -45], [31, -45], [-31, 16], [31, 16], [-8, -15], [8, -15]]) P.lamp(x, z, 0);
      // r1: 마당 나누기 — 1.1m 화단 돌담 셋 + 남쪽 정자(0.55m 마루, 뒤쪽 0.9m 난간벽, 지붕)
      for (const [x, z, rot, hw] of [[-20, -2, 0, 4.2], [19, -29, 0, 4.2], [-5, -33, Math.PI / 2, 3.4]]) { box(x, z, hw, 0.4, rot, 1.1, "swall"); it.push({ k: "swall", x, z, rot, hw }); }
      for (const [x, z, rot] of [[-8, -10, -Math.PI / 4], [8, -10, Math.PI / 4], [-6, -18.5, Math.PI / 4], [6, -18.5, -Math.PI / 4]]) { box(x, z, 2.2, 0.55, rot, 1.8, "hedge"); it.push({ k: "hedge", x, z, rot, hw: 2.2 }); }   // 느티나무 둘레 산울타리 화분(1.8m, 대각 시야를 끊음)
      { const px = 0, pz = 8, hw = 3.6, hd = 2.6;
        const dk = addBox(world, px, pz, hw, hd, 0, G - 0.5, G + 0.55, "deck"); dk.sh = [shapeBox(px, pz, hw, hd, 0, G - 0.5, G + 0.55)]; dk.nb = 1;
        const bw = box(px, pz - hd + 0.12, hw, 0.12, 0, 0.9, "deckwall", G + 0.55); void bw;
        for (const sx of [-1, 1]) for (const sz of [-1, 1]) addCyl(world, px + sx * (hw - 0.2), pz + sz * (hd - 0.2), 0.14, G - 0.5, G + 3.4, "post");
        const rf = addBox(world, px, pz, hw + 0.6, hd + 0.6, 0, G + 3.4, G + 3.7, "roof"); rf.nm = 1; rf.nb = 1; rf.rf = 1;
        it.push({ k: "pavilion", x: px, z: pz, hw, hd }); }
      // 12/17 BK '밀물 끝 광장 소품을 실사로': 나무 살 의자(0.84m, 앉는 판 0.46m) · 마을 표지석(1.45m) · 좌판 뒤 장사 의자(Poly Haven CC0 모델 그림).
      // 자리 고정(난수 안 씀), 막힌 자리는 건너뜀. 총알 모양 = 그린 모양(앉는 판 + 등판)
      for (const [x, z, rot] of [[0, -21.2, 0], [0, -8.6, Math.PI], [-20, -6.5, Math.PI / 2], [21, -24.5, -Math.PI / 2], [-6.6, 8, Math.PI / 2], [8.1, 10.5, -Math.PI / 2], [-25.5, -38, 0.25], [26, 12.5, Math.PI - 0.2], [-14, 13.5, Math.PI], [12, -44.5, 0]]) {
        if (!free(x, z, 1.0)) continue;
        const c = Math.cos(rot), s = Math.sin(rot), bq = [x - 0.245 * s, z - 0.245 * c];
        const bn = addBox(world, x, z, 0.85, 0.3, rot, G - 0.5, G + 0.84, "bench"); bn.sh = [shapeBox(x, z, 0.85, 0.22, rot, G + 0.42, G + 0.475), shapeBox(bq[0], bq[1], 0.85, 0.035, rot, G + 0.5, G + 0.84), ...[-0.74, 0.74].flatMap(lx => [[0.19, 0.035, G + 0.65], [-0.22, 0.04, G + 0.84], [0.02, 0.22, G + 0.65, G + 0.6]].map(([lz, hz, y1, y0]) => shapeBox(x + lx * c + lz * s, z - lx * s + lz * c, 0.035, hz, rot, y0 === undefined ? G - 0.5 : y0, y1)))];   // 앉는 판·등판·옆 틀(앞다리·뒷기둥·팔걸이)만 — 틀 사이·밑은 뚫려 보임
        it.push({ k: "bench", x, z, rot });
      }
      { const x = 3.2, z = -25.6, rot = 0.12; if (free(x, z, 1.5)) { const mk = box(x, z, 1.2, 0.55, rot, 1.45, "marker"); mk.sh = [shapeBox(x, z, 1.18, 0.52, rot, G - 0.5, G + 0.2), shapeBox(x, z, 1.0, 0.2, rot, G + 0.2, G + 1.45)]; it.push({ k: "marker", x, z, rot }); } }   // 총알: 받침돌 + 비석 판(그린 모양)
      for (const o of it.slice()) if (o.k === "stall" && inRect(T_SQUARE, o.x, o.z)) { const c = Math.cos(o.rot), s = Math.sin(o.rot), lx = 0.55, lz = -1.05, x = o.x + lx * c + lz * s, z = o.z - lx * s + lz * c;
        if (!blockedAt(world, x, z, 0.3)) { const st = addCyl(world, x, z, 0.2, G - 0.5, G + 0.58, "stool"); st.sh = [{ t: "cyl", x, z, r: 0.19, y0: G - 0.5, y1: G + 0.58 }]; it.push({ k: "stool", x, z, rot: o.rot + 0.4 }); } } }
    // 포구 둑: 컨테이너 무더기·생선 상자·어시장 지붕(기둥 8 + 지붕판)·계류 기둥(그림만)
    { for (const [x, z, rot, n] of [[-120, 104, 0.02, 2], [-112.5, 104.5, -0.03, 1], [-60, 100, Math.PI / 2, 1], [-30, 108, 0.05, 2], [-22.5, 107.5, 0.0, 1], [92, 104, Math.PI / 2 + 0.04, 2], [120, 106, 0.01, 1], [127, 106.5, 0.0, 2]]) P.container(x, z, rot, n, Math.floor(RT() * 5));
      const fx = 55, fz = 106;   // 어시장 지붕 18 × 10
      for (const sx of [-1, -1 / 3, 1 / 3, 1]) for (const sz of [-1, 1]) addCyl(world, fx + sx * 9, fz + sz * 5, 0.2, G - 0.5, G + 4.4, "post");
      const rf = addBox(world, fx, fz, 9.6, 5.6, 0, G + 4.4, G + 4.7, "roof"); rf.nm = 1; rf.nb = 1; rf.rf = 1;
      it.push({ k: "fishshed", x: fx, z: fz });
      for (let k = 0; k < 4; k++) P.stall(fx - 6 + k * 4, fz + (k % 2 ? 1.5 : -1.5), (RT() - 0.5) * 0.2);
      for (const [x, z] of [[-84, 100], [-70, 110], [10, 101], [20, 112], [75, 112], [100, 99], [-100, 112], [-40, 99]]) { P.crate(x, z, RT(), 0.5, RT() < 0.6); if (!blockedAt(world, x + 1.3, z, 0.6)) P.crate(x + 1.3, z + 0.2, RT(), 0.42, false); }
      for (const [x, z] of [[-90, 112], [-48, 113], [-8, 104], [36, 100], [80, 101], [110, 112]]) P.pallet(x, z, RT() * 3, 2 + Math.floor(RT() * 3));
      P.truck(-5, 112, Math.PI / 2 + 0.05, 1); P.van(-100, 100, -Math.PI / 2, 3); P.truck(108, 98, Math.PI / 2, 4);
      for (const [x, z] of [[-74, 113.5], [-27, 101], [16, 114], [63, 100.5], [117, 113], [-117, 99.5], [-56, 114]]) if (!blockedAt(world, x, z, 1.4)) { const rot = RT() * 3; box(x, z, 0.95, 0.65, rot, 0.5, "net"); it.push({ k: "net", x, z, rot }); }   // r1: 그물 더미(0.5m, 올라섬)
      for (let x = -130; x <= 130; x += 26) P.lamp(x, 116.6, 0);
      // r2(12/16 비평 '포구가 텅 빔'): 통발 더미(0.8m)·뭍에 올린 작은 배(1.2m, 받침목)·팔레트를 자리 고정으로(난수 안 씀). 막힌 자리는 건너뜀
      for (const [x, z, rot] of [[-104, 106, 0.2], [-64, 105, -0.4], [-14, 100.5, 0.1], [28, 106, 0.5], [70, 104.5, -0.2], [102, 113, 0.3], [-36, 113.5, 0.9], [44, 113, -0.6], [-24, 106, 0.3], [-2, 113.5, 0.7]]) if (!blockedAt(world, x, z, 1.2) && !doorNear(x, z, 3)) { box(x, z, 0.75, 0.55, rot, 0.8, "creel"); it.push({ k: "creel", x, z, rot }); }
      for (const [x, z, rot] of [[-80, 106, 0.08], [32, 112.5, Math.PI - 0.06], [-12, 109, 0.15]]) if (!blockedAt(world, x, z, 3.2)) { box(x, z, 1.15, 2.9, rot + Math.PI / 2, 1.2, "dryboat"); it.push({ k: "dryboat", x, z, rot: rot + Math.PI / 2, c: Math.round(x) & 3 }); }
      for (const [x, z, rot, n] of [[-117, 110.5, 0.1, 2], [-27, 112.5, 0.3, 3], [95, 109, -0.2, 2], [124, 100.5, 0, 3]]) if (!blockedAt(world, x, z, 0.9)) P.pallet(x, z, rot, n);
      // r3(12/16 비평 '포구 다가가는 길이 비었음'): 생선 상자 줄(나무 상자 1~2단, 자리·방향 고정 — 난수 안 씀). 둑 끝 쪽 길은 비움
      for (const [x0, z0, n, rot] of [[-33, 103.2, 4, 0.04], [-16, 110.2, 3, -0.05], [3, 104.2, 4, 0.02], [24, 109.8, 3, 0.06], [-52, 108.6, 3, -0.03]])
        for (let k = 0; k < n; k++) { const x = x0 + k * 1.12, z = z0 + (k % 2) * 0.08; if (!blockedAt(world, x, z, 0.62) && !doorNear(x, z, 2)) P.crate(x, z, rot + (k % 3) * 0.05, 0.48, (k + Math.round(x0)) % 3 !== 1); } }
    // 12/16 덜어 낸 건물 자리(빈터): 길 쪽 낮은 담(1.1m, 한쪽은 트임) + 세운 차 또는 상자 더미 → 길에서 마당까지 한눈에 뚫리지 않게
    const L0 = (b, lx, lz) => { const c = Math.cos(b.rot), s = Math.sin(b.rot); return [b.x + lx * c + lz * s, b.z - lx * s + lz * c]; };
    const lowWall = (x, z, rot, hw) => { box(x, z, hw, 0.4, rot, 1.1, "swall"); it.push({ k: "swall", x, z, rot, hw }); };
    for (const y of T.yards) {
      if (!y.lot) continue;
      const b = y.lot, sg = (Math.round(b.x * 3 + b.z * 7) & 1) ? 1 : -1, hw = Math.min(3.2, b.w * 0.3);
      const q = L0(b, sg * (b.w / 2 - hw - 0.6), b.d / 2 - 0.7);
      if (!blockedAt(world, q[0], q[1], 0.5) && !doorNear(q[0], q[1], 2.5)) lowWall(q[0], q[1], b.rot, hw);
      const v = L0(b, -sg * Math.max(0, b.w / 2 - 1.6), -0.2), c = L0(b, sg * (b.w / 2 - 1.1), -b.d / 2 + 1.2);
      if (b.w >= 6.5 && b.d >= 7 && !blockedAt(world, v[0], v[1], 2.6) && !doorNear(v[0], v[1], 3)) (RT() < 0.5 ? P.van : P.truck)(v[0], v[1], b.rot + (RT() < 0.5 ? Math.PI : 0) + (RT() - 0.5) * 0.25, Math.floor(RT() * 6));
      else if (!blockedAt(world, v[0], v[1], 1.0)) P.crate(v[0], v[1], RT(), 0.55, true);
      if (!blockedAt(world, c[0], c[1], 1.0) && !doorNear(c[0], c[1], 2)) { if (RT() < 0.5) P.pallet(c[0], c[1], b.rot, 2 + Math.floor(RT() * 3)); else { P.barrel(c[0], c[1], 0); P.barrel(c[0] + 0.7, c[1], 1); } }
    }
    // 12/16 주차장(장터 북쪽 구역): 두 줄 주차 칸(3.2m)에 승합차·트럭 절반쯤 + 칸 끝 화분·방벽. 남은 집 문 앞은 비움
    { const [x0, x1, z0, z1] = T_PARK, rowsZ = [z0 + 5.2, z1 - 5.2];
      rowsZ.forEach((zr, ri) => { for (let x = x0 + 4, k = 0; x < x1 - 3; x += 3.2, k++) {
        const r = RT(); if (r > 0.5 || blockedAt(world, x, zr, 2.6) || doorNear(x, zr, 4)) continue;
        (r < 0.3 ? P.van : P.truck)(x, zr, (ri ? Math.PI : 0) + (RT() - 0.5) * 0.12, Math.floor(RT() * 6)); } });
      for (const [x, z, rot] of [[x0 + 1.6, (z0 + z1) / 2, Math.PI / 2], [x1 - 1.6, (z0 + z1) / 2, Math.PI / 2], [(x0 + x1) / 2 - 12, (z0 + z1) / 2, 0], [(x0 + x1) / 2 + 14, (z0 + z1) / 2, 0]]) if (!blockedAt(world, x, z, 1.6)) P.planter(x, z, rot);
      for (const [x, z, rot] of [[(x0 + x1) / 2 - 2, (z0 + z1) / 2 + 0.6, 0.1], [x0 + 22, (z0 + z1) / 2 - 0.4, -0.15], [x1 - 20, (z0 + z1) / 2 + 0.3, 0.05]]) if (!blockedAt(world, x, z, 1.8)) P.jersey(x, z, rot); }
    // 12/16 작은 광장(장터 남쪽): 낮은 돌담 둘·화분·좌판·상자(허리 엄폐)
    { const [x0, x1, z0, z1] = T_PLAZA, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
      for (const [x, z, rot, hw] of [[cx - 4, cz - 6, 0, 3.4], [cx + 3, cz + 7, 0, 3.0], [x0 + 3, cz + 2, Math.PI / 2, 2.6]]) if (!blockedAt(world, x, z, 1.2)) lowWall(x, z, rot, hw);
      for (const [x, z, rot] of [[cx + 6, cz - 2, 0], [cx - 7, cz + 4, Math.PI / 2], [x0 + 4, z1 - 4, 0]]) if (!blockedAt(world, x, z, 1.4)) P.planter(x, z, rot);
      if (!blockedAt(world, cx - 2, cz + 1, 1.8)) P.stall(cx - 2, cz + 1, 0.1);
      if (!blockedAt(world, x1 - 4, z0 + 4, 1.2)) P.crate(x1 - 4, z0 + 4, 0.4, 0.55, true);
      if (!blockedAt(world, x0 + 5, z0 + 5, 1.0)) { P.barrel(x0 + 5, z0 + 5, 0); P.barrel(x0 + 5.7, z0 + 5.3, 1); } }
    // 안마당: 상자·드럼통·팔레트(벽 쪽에 붙여서)·빨랫줄(그림만)
    for (const y of T.yards) {
      const [x0, x1, z0, z1] = y.r, A = (x1 - x0) * (z1 - z0), n = Math.min(6, Math.floor(A / 70));
      for (let k = 0; k < n; k++) {
        const x = x0 + 1.2 + RT() * Math.max(0.1, x1 - x0 - 2.4), z = z0 + 1.2 + RT() * Math.max(0.1, z1 - z0 - 2.4);
        if (!free(x, z, 1.0)) continue;
        const q = RT(); if (q < 0.4) P.crate(x, z, RT(), 0.45 + RT() * 0.1, RT() < 0.4); else if (q < 0.65) { P.barrel(x, z, 0); if (!blockedAt(world, x + 0.7, z, 0.35)) P.barrel(x + 0.7, z, 1); } else if (q < 0.85) P.pallet(x, z, RT() * 3, 1 + Math.floor(RT() * 4)); else if (!blockedAt(world, x, z, 2.5)) P.van(x, z, RT() * 3, Math.floor(RT() * 6));
      }
      if (x1 - x0 > 8 && z1 - z0 > 6 && !y.lot) it.push({ k: "line", x0: x0 + 1, z0: (z0 + z1) / 2 + (RT() - 0.5) * 3, x1: x1 - 1, z1: (z0 + z1) / 2 + (RT() - 0.5) * 3 });
    }
  }
  // 봇 길 찾기(소금장터만): 거리·골목·마당·안마당 점을 잇는 그물. 곧장 못 가면 A* 로 점을 따라감
  function segClear(w, ax, az, bx, bz, r) {
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.7));
    for (let i = 1; i < n; i++) { const t = i / n, x = ax + (bx - ax) * t, z = az + (bz - az) * t; if (blockedAt(w, x, z, r, true) || roomAt(w, x, z, 0.15) >= 0) return false; }
    return true;
  }
  function buildTownNav(world) {
    const T = world.town, X = [], Z = [];
    const add = (x, z) => { if (blockedAt(world, x, z, 0.5, true) || roomAt(world, x, z, 0.4) >= 0 || X.some((q, i) => Math.abs(q - x) < 1.6 && Math.abs(Z[i] - z) < 1.6)) return; X.push(x); Z.push(z); };
    const fill = (r, step, pad) => { const nx = Math.max(1, Math.round((r[1] - r[0] - 2 * pad) / step)), nz = Math.max(1, Math.round((r[3] - r[2] - 2 * pad) / step)); for (let i = 0; i <= nx; i++) for (let j = 0; j <= nz; j++) add(r[0] + pad + (r[1] - r[0] - 2 * pad) * (nx ? i / nx : 0.5), r[2] + pad + (r[3] - r[2] - 2 * pad) * (nz ? j / nz : 0.5)); };
    for (const s of T_STREETS) fill(s, 6, 1.6);
    fill(T_SQUARE, 6.5, 1.5); fill(T_QUAY, 7, 2.2);
    for (const a of T.al) fill(a.r, 3, 0.9);
    for (const y of T.yards) fill(y.r, 5, 1.2);
    for (const l of T.lots || []) fill(l.r, 5, 1.5);
    for (const bk of T_BLOCKS) { const [x0, x1, z0, z1] = bk; for (const [a, e, at, h] of [[x0, x1, z0 + 1, 1], [x0, x1, z1 - 1, 1], [z0, z1, x0 + 1, 0], [z0, z1, x1 - 1, 0]]) for (let u = a + 2; u < e - 1; u += 5) add(h ? u : at, h ? at : u); }   // 보도
    for (const r of world.rooms) add(r.out[0], r.out[1]);
    const n = X.length, CS = 8, cells = new Map(), key = (i, j) => i * 1000 + j;
    for (let i = 0; i < n; i++) { const k = key(Math.floor(X[i] / CS), Math.floor(Z[i] / CS)); (cells.get(k) || cells.set(k, []).get(k)).push(i); }
    const adj = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      const ci = Math.floor(X[i] / CS), cj = Math.floor(Z[i] / CS);
      for (let a = ci - 2; a <= ci + 2; a++) for (let b = cj - 2; b <= cj + 2; b++) for (const j of cells.get(key(a, b)) || []) {
        if (j <= i) continue; const d = Math.hypot(X[j] - X[i], Z[j] - Z[i]); if (d > 11) continue;
        if (segClear(world, X[i], Z[i], X[j], Z[j], 0.42)) { adj[i].push(j, d); adj[j].push(i, d); }
      }
    }
    world.nav = { x: X, z: Z, adj, cells, CS, n };
    T.spots = X.map((x, i) => [x, Z[i]]).filter(([x, z]) => !T.al.some(a => inRect(a.r, x, z)));
  }
  // 12/25 옥상·목욕탕 길 그물: 봇이 벽 너머 거점으로 곧장 가다 계단실 모서리·사우나 안쪽 구석에 붙어 서던 것 → 촘촘한 점(1.5m)을 이어 문·모서리를 돌아감. 봇 판단에만 쓰임(맵·충돌·규칙 그대로)
  function buildArenaNav(world, spots) {
    const A = world.arena, X = [], Z = [], T = [], SP = 1.5, CS = 4, cells = new Map(), key = (i, j) => i * 1000 + j;
    const add = (x, z) => { if (blockedAt(world, x, z, 0.45, true)) return; const k = key(Math.floor(x / CS), Math.floor(z / CS)); (cells.get(k) || cells.set(k, []).get(k)).push(X.length); X.push(x); Z.push(z); T.push(blockedAt(world, x, z, 0.85, true) ? 1 : 0); };
    const nx = Math.floor((A.hw - 0.9) / SP), nz = Math.floor((A.hd - 0.9) / SP);
    for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) add(i * SP, j * SP);
    for (const p of spots) add(p[0], p[1]);
    const n = X.length, adj = Array.from({ length: n }, () => []);
    for (let i = 0; i < n; i++) {
      const ci = Math.floor(X[i] / CS), cj = Math.floor(Z[i] / CS);
      for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) for (const j of cells.get(key(a, b)) || []) {
        if (j <= i) continue; const d = Math.hypot(X[j] - X[i], Z[j] - Z[i]); if (d > 2.4 || !walkClear(world, X[i], Z[i], X[j], Z[j], 0.42)) continue;
        const c = d * (1 + 0.35 * (T[i] + T[j])); adj[i].push(j, c); adj[j].push(i, c);   // 벽에 바싹 붙는 점은 조금 먼 길로 침
      }
    }
    world.nav = { x: X, z: Z, adj, cells, CS, n, arena: 1 };
  }
  function walkClear(w, ax, az, bx, bz, r) {   // segClear 보다 촘촘히(0.25m): 얇은 칸막이·문틀 모서리도 놓치지 않게
    const L = Math.hypot(bx - ax, bz - az), n = Math.max(1, Math.ceil(L / 0.25));
    for (let i = 1; i <= n; i++) { const t = i / n; if (blockedAt(w, ax + (bx - ax) * t, az + (bz - az) * t, r, true)) return false; }
    return true;
  }
  // 결투 봇: 벽을 돌아 목표로 가는 다음 점 [x, z, 길이 있음]. 곧장 갈 수 있으면 목표 그대로
  function duelNav(st, f, gx, gz) {
    const w = st.world, ai = f.ai, nv = w.nav, clear = nv.arena ? walkClear : segClear;
    if (!ai.navD || st.time - ai.navD.t > 0.25 || Math.hypot(ai.navD.gx - gx, ai.navD.gz - gz) > 1) ai.navD = { t: st.time, gx, gz, ok: clear(w, f.x, f.z, gx, gz, 0.4) };
    if (ai.navD.ok) { ai.nav = null; return [gx, gz, 1]; }
    let P = ai.nav;
    if (!P || P.bad || Math.hypot(P.gx - gx, P.gz - gz) > 2 || st.time - P.t > 6) {
      const s = navNear(w, f.x, f.z, true), e = navNear(w, gx, gz, true), path = s >= 0 && e >= 0 ? navPath(w, s, e) : null;
      if (!path) { ai.nav = null; return [gx, gz, 0]; }
      P = ai.nav = { gx, gz, t: st.time, path, k: 0, ct: -9 };
    }
    const X = nv.x, Z = nv.z, last = P.path.length - 1;
    while (P.k < last && Math.hypot(X[P.path[P.k]] - f.x, Z[P.path[P.k]] - f.z) < 0.55) P.k++;
    if (P.k < last && st.time - P.ct > 0.15) {   // 보이는 데까지 건너뜀(최대 여섯 점)
      P.ct = st.time;
      for (let j = Math.min(last, P.k + 6); j > P.k; j--) if (clear(w, f.x, f.z, X[P.path[j]], Z[P.path[j]], 0.42)) { P.k = j; break; }
    }
    const i = P.path[P.k];
    if (P.k === last && Math.hypot(X[i] - f.x, Z[i] - f.z) < 0.6) { ai.nav = null; return [gx, gz, 0]; }
    return [X[i], Z[i], 1];
  }
  function navNear(w, x, z, clear) {
    const nv = w.nav, ci = Math.floor(x / nv.CS), cj = Math.floor(z / nv.CS), c = [];
    for (let r = 1; r <= 3 && c.length < 6; r++) { c.length = 0; for (let a = ci - r; a <= ci + r; a++) for (let b = cj - r; b <= cj + r; b++) for (const i of nv.cells.get(a * 1000 + b) || []) c.push(i); }
    if (!c.length) return -1;
    const d = i => (nv.x[i] - x) ** 2 + (nv.z[i] - z) ** 2;
    c.sort((p, q) => d(p) - d(q) || p - q);
    if (clear) for (let k = 0; k < Math.min(8, c.length); k++) if (segClear(w, x, z, nv.x[c[k]], nv.z[c[k]], 0.38)) return c[k];
    return c[0];
  }
  function navPath(w, s, g) {
    const nv = w.nav, n = nv.n;
    if (!nv._g) { nv._g = new Float64Array(n); nv._f = new Int32Array(n); nv._c = new Uint8Array(n); }
    const gS = nv._g, from = nv._f, cl = nv._c; gS.fill(1e18); from.fill(-1); cl.fill(0);
    const hh = i => Math.hypot(nv.x[i] - nv.x[g], nv.z[i] - nv.z[g]);
    gS[s] = 0; const open = [s];
    while (open.length) {
      let bi = 0, bf = 1e18; for (let k = 0; k < open.length; k++) { const i = open[k], f = gS[i] + hh(i); if (f < bf) { bf = f; bi = k; } }
      const cur = open[bi]; open[bi] = open[open.length - 1]; open.pop();
      if (cur === g) break; if (cl[cur]) continue; cl[cur] = 1;
      const A = nv.adj[cur];
      for (let k = 0; k < A.length; k += 2) { const j = A[k], ng = gS[cur] + A[k + 1]; if (ng < gS[j]) { gS[j] = ng; from[j] = cur; if (!cl[j]) open.push(j); } }
    }
    if (from[g] < 0 && g !== s) return null;
    const out = []; for (let i = g; i >= 0; i = from[i]) { out.push(i); if (i === s) break; }
    return out.reverse();
  }
  // 봇 한 걸음 목표: 곧장 갈 수 있으면 그대로, 아니면 길 그물의 다음 점(0.25초마다 다시 살핌)
  function navStep(st, f, gx, gz) {
    const w = st.world, ai = f.ai, nv = w.nav;
    if (Math.hypot(gx - f.x, gz - f.z) < 2.5) { ai.nav = null; return [gx, gz]; }
    if (!ai.navD || st.time - ai.navD.t > 0.25 || Math.hypot(ai.navD.gx - gx, ai.navD.gz - gz) > 1.5) ai.navD = { t: st.time, gx, gz, ok: segClear(w, f.x, f.z, gx, gz, 0.4) };
    if (ai.navD.ok) { ai.nav = null; return [gx, gz]; }
    let P = ai.nav;
    if (!P || P.bad || Math.hypot(P.gx - gx, P.gz - gz) > 4 || st.time - P.t > 10) {
      const s = navNear(w, f.x, f.z, true), e = navNear(w, gx, gz, true);
      if (s < 0 || e < 0) { ai.nav = null; return [gx, gz]; }
      P = ai.nav = { gx, gz, t: st.time, path: navPath(w, s, e) || [s], k: 0, ct: 0 };
    }
    const X = nv.x, Z = nv.z;
    while (P.k < P.path.length && Math.hypot(X[P.path[P.k]] - f.x, Z[P.path[P.k]] - f.z) < 1.4) P.k++;
    if (P.k + 1 < P.path.length && st.time - P.ct > 0.3) { P.ct = st.time; const j = P.path[P.k + 1]; if (segClear(w, f.x, f.z, X[j], Z[j], 0.4)) P.k++; }   // 다음 점이 보이면 건너뜀(지그재그 줄임)
    if (P.k >= P.path.length) return [gx, gz];
    const i = P.path[P.k]; return [X[i], Z[i]];
  }
  // 12/16 BK: 마을 물건 총수를 섬과 비슷하게(총 약 48 · 탄약 약 86 · 조끼 약 22 · 붕대 약 15(혼자 판만) · 콩알탄 약 18 · 연막 20). 옥상·2층 좋은 총은 그대로
  const TOWN_FIELD = 52;
  // 소금장터 물건: 섬과 같은 종류·비율(put), 따로 정한 난수
  function scatterLootTown(st, R) {
    const w = st.world, T = w.town, G = TOWN.G;
    const put = (x, z) => {
      const r = R();
      if (r < 0.15) { const g = randomGun(R); spawnPickup(st, { kind: "weapon", w: g, tier: randomTier(R) }, x, z); spawnPickup(st, { kind: "ammo", ammo: WEAPONS[g].ammo, n: AMMO_BOX[WEAPONS[g].ammo] }, x + 0.9, z + 0.5); }
      else if (r < 0.38) { const a = ["light", "heavy", "heavy", "shell"][Math.floor(R() * 4)]; spawnPickup(st, { kind: "ammo", ammo: a, n: AMMO_BOX[a] }, x, z); }
      else if (r < 0.45) spawnPickup(st, { kind: "bandage", n: 1 }, x, z);
      else if (r < 0.55) spawnPickup(st, { kind: "vest", n: 50 }, x, z);
      else if (r < 0.63) spawnPickup(st, { kind: "frag", n: 2 }, x, z);
    };
    for (const lm of w.landmarks) {
      for (let i = 0; i < 3; i++) { const a = R() * 6.28, d = 3 + R() * lm.r; put(lm.x + Math.cos(a) * d, lm.z + Math.sin(a) * d); }
      const a = R() * 6.28; let lr;
      spawnPickup(st, { kind: "weapon", w: (lr = R()) < 0.33 ? "rifle" : lr < 0.5 ? "battle" : (R() < 0.5 ? "sniper" : "carbine"), tier: 2 + (R() < 0.3 ? 1 : 0) }, lm.x + Math.cos(a) * (lm.r * 0.5), lm.z + Math.sin(a) * (lm.r * 0.5));
    }
    const RR = rng(st.seed * 97 + 5);
    // r1: 방 안 물건이 살림(탁자·선반·냉장고…)에 박히지 않게. 총은 그림이 1m 남짓이라 0.65m 비움, 나머지 0.45m. 둘레를 돌며 빈 자리를 찾음(계단 구멍·벽 밖 제외)
    const roomFree = (r, x, z, y, rad) => {
      const [lx, lz] = roomLocal(r, x, z), m = Math.min(rad, 0.6); if (Math.abs(lx) > r.hw - m || Math.abs(lz) > r.hd - m) return false;
      if (r.hole && inHole(r, x, z)) return false;
      for (const idx of collidersNear(w, x, z)) { const c = w.colliders[idx]; if (c.room !== r.i || c.tag === "floor" || c.tag === "roof") continue; if (c.y1 > y + 0.05 && c.y0 < y + 1.9 && insideXZ(c, x, z, c.y1 > y + 0.85 ? rad : Math.min(rad, 0.45))) return false; }   // 총은 1.1m 높이에서 돌아(반지름 ~0.8) 키 큰 살림에서 더 비움
      return true;
    };
    const roomSpot = (r, x, z, y, rad) => {
      if (roomFree(r, x, z, y, rad)) return [x, z];
      for (let d = 0.25; d <= 2.5; d += 0.25) for (let a = 0; a < 12; a++) { const qx = x + Math.cos(a * Math.PI / 6) * d, qz = z + Math.sin(a * Math.PI / 6) * d; if (roomFree(r, qx, qz, y, rad)) return [qx, qz]; }
      return [x, z];
    };
    const roomItem = (x0, z0, y, ri, up) => {
      const wp = up ? 0.4 : 0.14;   // 12/16 1층은 총을 줄이고(0.3 → 0.14) 2층은 늘림(0.4): 좋은 총은 계단 위에
      const k = RR(), item = k < wp ? { kind: "weapon", w: randomGun(RR), tier: Math.min(3, randomTier(RR) + 1) } : k < wp + 0.16 ? { kind: "vest", n: 50 } : k < wp + 0.3 ? { kind: "bandage", n: 1 } : k < wp + 0.42 ? { kind: "frag", n: 2 } : { kind: "ammo", ammo: k < 0.85 ? "heavy" : "light", n: AMMO_BOX[k < 0.85 ? "heavy" : "light"] };
      if (st.teamMode && item.kind === "bandage") return;
      const [x, z] = roomSpot(w.rooms[ri], x0, z0, y, item.kind === "weapon" ? 0.85 : 0.45);
      const p = ruleItem(st, { id: st.nextPickupId++, ...item, x, z, y, taken: false, room: ri });
      st.pickups.push(p); st.events.push({ type: "pickupSpawn", p });
      if (item.kind === "weapon") { const r = w.rooms[ri], a = WEAPONS[p.w].ammo, lx = roomLocal(r, x, z)[0], ox = Math.abs(lx) > 0.3 ? -Math.sign(lx) * 0.5 : 0, oz = ox ? 0 : 0.5, aq = roomSpot(r, x + ox * r.cos + oz * r.sin, z - ox * r.sin + oz * r.cos, y, 0.4), q = { id: st.nextPickupId++, kind: "ammo", ammo: a, n: AMMO_BOX[a], x: aq[0], z: aq[1], y, taken: false, room: ri }; st.pickups.push(q); st.events.push({ type: "pickupSpawn", p: q }); }
    };
    for (const r of w.rooms) r.loot.forEach(([x, z], i) => { if (i > 0 && RR() < 0.92) return; roomItem(x, z, r.fy, r.i); });   // 집이 섬보다 많아 둘째 자리는 드물게
    { let last = -1; for (const q of T.upLoot) { if (q.room === last) continue; last = q.room; roomItem(q.x, q.z, q.y, q.room, 1); } }   // 2층: 집마다 하나(r1: 늘 둠 — 봇이 계단으로 올라가 주움)
    for (const q of T.roofs) {   // 옥상: 반쯤 좋은 총 하나 + 탄약
      if (RR() < 0.5) continue;
      const g = RR() < 0.5 ? "sniper" : RR() < 0.5 ? "battle" : "rifle", p = ruleItem(st, { id: st.nextPickupId++, kind: "weapon", w: g, tier: 2, x: q.x, z: q.z, y: q.y, taken: false });
      st.pickups.push(p); st.events.push({ type: "pickupSpawn", p });
      const a = WEAPONS[p.w].ammo, p2 = { id: st.nextPickupId++, kind: "ammo", ammo: a, n: AMMO_BOX[a], x: q.x + 0.7, z: q.z, y: q.y, taken: false }; st.pickups.push(p2); st.events.push({ type: "pickupSpawn", p: p2 });
    }
    const S = T.spots;
    for (let i = 0; i < TOWN_FIELD; i++) { const s = S[Math.floor(R() * S.length)], a = R() * 6.28, d = R() * 2.5; put(s[0] + Math.cos(a) * d, s[1] + Math.sin(a) * d); }
    { const RS = rng(st.seed * 71 + 3); let n = 0;
      for (let k = 0; k < 200 && n < 20; k++) { const s = S[Math.floor(RS() * S.length)], x = s[0] + (RS() - 0.5) * 3, z = s[1] + (RS() - 0.5) * 3; if (blockedAt(w, x, z, 0.6, true) || roomAt(w, x, z, 0.5) >= 0) continue; const p = { id: st.nextPickupId++, kind: "smoke", n: 1, x, z, y: groundAt(w, x, z, G + 0.4), taken: false }; st.pickups.push(p); st.events.push({ type: "pickupSpawn", p }); n++; } }
    scatterSpecial(st, RX => { const s = S[Math.floor(RX() * S.length)], x = s[0] + (RX() - 0.5) * 3, z = s[1] + (RX() - 0.5) * 3; return blockedAt(w, x, z, 0.8, true) || roomAt(w, x, z, 0.5) >= 0 ? null : [x, z, groundAt(w, x, z, G + 0.4)]; });
  }
  // 12/24 BK '일직선이 아닌 은폐된 곳에서 시작': 시작 자리끼리 서로 안 보이고(130m), 6m 안에 몸을 가릴 것이 있는 자리를 고름
  function spawnSees(st, a, b) {
    const w = st.world, ay = heightAt(w, a.x, a.z) + 1.62, by = heightAt(w, b.x, b.z), dx = b.x - a.x, dz = b.z - a.z;
    if (Math.hypot(dx, dz) > 130) return false;
    for (const h of [1.0, 1.6]) { const dy = by + h - ay, d = Math.hypot(dx, dy, dz); if (!castRay(st, a.x, ay, a.z, dx / d, dy / d, dz / d, d - 0.4, -1, false).hit) return true; }
    return false;
  }
  function spawnCover(st, x, z) {
    const y = heightAt(st.world, x, z) + 1.0; let n = 0;
    for (let k = 0; k < 16; k++) { const t = k * Math.PI / 8; if (castRay(st, x, y, z, Math.sin(t), 0, Math.cos(t), 6, -1, false).hit) n++; }
    return n;
  }
  // 후보 점수: 0 = 바로 채택. 보이는 상대 한 명 = 100, 모자란 가림 = 칸마다 8, 모자란 거리 = m 마다 2
  function spawnBest(st, x, z, foes, minD, best) { const sc = spawnScore(st, x, z, foes, minD, best ? best.sc : 1e9); return !best || sc < best.sc ? { x, z, sc } : best; }
  function spawnScore(st, x, z, foes, minD, cur) {
    const md = foes.reduce((m, q) => Math.min(m, Math.hypot(q.x - x, q.z - z)), 1e9);
    let v = Math.max(0, minD - md) * 2;
    if (v >= cur) return v;
    v += Math.max(0, 5 - spawnCover(st, x, z)) * 8;
    if (v >= cur) return v;
    const c = { x, z };
    for (const q of foes) { if (spawnSees(st, c, q) || spawnSees(st, q, c)) v += 100; if (v >= cur) return v; }
    return v;
  }
  // 소금장터 착지: 길 그물 점 중 서로 먼 곳(팀은 동료 옆)
  function townSpawn(st, f, foes, anchor) {
    const w = st.world, R = st.R, S = w.town.spots;
    const ok = (x, z) => !blockedAt(w, x, z, 1.0, true) && roomAt(w, x, z, 0.8) < 0 && !w.town.al.some(a => inRect(a.r, x, z));
    const an = st.teamMode ? anchor[f.team] : null;
    let best = null;
    if (an) { for (let k = 0; k < 40 && !(best && !best.sc); k++) { const a = R() * Math.PI * 2, d = 3 + R() * 4, x = an.x + Math.cos(a) * d, z = an.z + Math.sin(a) * d; if (ok(x, z)) best = spawnBest(st, x, z, foes, 0, best); } if (!best) best = { x: an.x, z: an.z + 1.5 }; }
    else for (let k = 0; k < 400; k++) {
      const s = S[Math.floor(R() * S.length)], x = s[0] + (R() - 0.5) * 2, z = s[1] + (R() - 0.5) * 2;
      if (!ok(x, z) || Math.hypot(x, z) < 22 || Math.hypot(x, z + 6) > (f.isBot ? 92 : 80)) continue;   // 12/19 첫 교전 앞당김: 중앙 약 2/3 원 안쪽 착지
      best = spawnBest(st, x, z, foes, st.teamMode ? 60 : 50, best);   // 12/19 서로 너무 붙지 않는 최소 거리 유지하며 중앙으로 모음
      if (best.sc === 0) break;
    }
    if (!an && st.teamMode) anchor[f.team] = best;
    return best;
  }
  const ZONE_TOWN = [   // 소금장터 밀물: 처음부터 약 2/3 원(138m)으로 시작, 판 길이는 유지
    { wait: 52, shrink: 40, r: 94, dps: 2 },
    { wait: 38, shrink: 35, r: 62, dps: 4 },
    { wait: 28, shrink: 28, r: 36, dps: 7 },
    { wait: 22, shrink: 25, r: 18, dps: 11 },
    { wait: 12, shrink: 22, r: 0, dps: 16 },
  ];

  // ───────── 경기 ─────────
  function newFighter(id, name, isBot) {
    return {
      id, name, isBot, x: 0, y: 30, z: 0, vx: 0, vy: 0, vz: 0, yaw: 0, pitch: 0, onGround: false,
      crouch: false, sprint: false, ads: false, hp: 100, armor: 0, alive: true, kills: 0, dmgDone: 0,
      slots: [null, null], cur: 0, ammo: { light: 0, heavy: 0, shell: 0, arrow: 0 }, frags: 0, smokes: 0, flashes: 0, blindT: 0, swT: 0, drawT: 0, bandages: 0, healUsed: false,
      reloadT: 0, fireCd: 0, healT: 0, throwCd: 0, prevFire: false, prevJump: false, prevUse: false,
      placement: 0, killedBy: null, deathT: 0, hurtT: -9, slowT: 0, lean: 0, moveSpd: 0, inBush: false, outT: 0, fallT: 0,
      input: blankInput(), ai: null,
      team: id, downed: false, revivedOnce: false, reviveT: 0, revBy: -1, reviving: -1, downBy: null, downT: 0,
      veh: -1, seat: -1, prevEnter: false,
      rcK: 0, rcT: 0, rcMul: 1,   // 반동 무늬 칸·멈춘 시간·기기 배율(폰 0.55)
      shotsFired: 0, shotsHit: 0,
    };
  }
  function blankInput() { return { mx: 0, mz: 0, yaw: 0, pitch: 0, fire: false, ads: false, jump: false, crouch: false, sprint: false, walk: false, lean: 0, reload: false, use: false, heal: false, throw: false, smoke: false, flash: false, cook: 0, slot: -1, revive: false, enter: false, hand: false }; }

  function createMatch(seed, opts = {}) {
    seed = (seed >>> 0) || 1;
    const mode = MODES[opts.mode] ? opts.mode : "ffa";
    if (isDuelMode(mode)) return createDuelMatch(seed, mode, opts);
    if (mode === "range") return createRangeMatch(opts);
    const town = opts.map === "town", world = town ? buildTown(seed) : buildWorld(seed);
    const R = rng(seed * 31 + 7);
    const rule = RULES[opts.rule] && opts.rule ? opts.rule : "";
    const st = { rule, zk: rule === "tide" ? 1 / 1.5 : 1, seed, world, time: 0, fighters: [], pickups: [], grenades: [], arrows: [], smokes: [], events: [], R, over: false, winner: null, aliveCount: 8, zone: null, botsOn: opts.botsOn !== false, nextPickupId: 1,
      mode, teamSize: MODES[mode], teamMode: MODES[mode] > 1, teamsLeft: 8 / MODES[mode], winTeam: null, teamPlace: {} };
    if (town) st.map = "town";   // 섬 판에는 이 값이 없음(섬 판 그대로)
    // 플레이어 0 = 사람(입력 밖에서), 1..7 = 봇
    const names = BOT_NAMES.slice().sort(() => R() - 0.5).slice(0, 7);
    st.fighters.push(newFighter(0, opts.playerName || "나", false));
    names.forEach((n, i) => { const f = newFighter(i + 1, n, true); f.ai = newAI(R); st.fighters.push(f); });
    // 같이 하기 방(12/13): 사람 여럿이면 1..n-1 도 사람(이름은 방 별명). 난수 쓰는 순서는 혼자 할 때와 같게
    if (opts.humans && opts.humans.length) opts.humans.slice(0, 8).forEach((n, i) => { const f = st.fighters[i]; f.name = String(n || f.name).replace(/[<>&"'`]/g, "").slice(0, 12) || f.name; if (i > 0) { f.isBot = false; f.ai = null; } });
    if (opts.touch) opts.touch.slice(0, 8).forEach((t, i) => { const f = st.fighters[i]; if (f && !f.isBot && t) f.rcMul = RC_TOUCH; });   // 12/17 폰(터치)은 무늬 크기 0.55배(모양 같음)
    // 팀: 자리 순서대로 채움(방에선 사람이 앞자리라 친구끼리 먼저 한 팀, 빈 자리는 봇). 혼자(각자)는 팀 = 자기 번호
    if (st.teamMode) st.fighters.forEach((f, i) => { f.team = Math.floor(i / st.teamSize); });
    // 흩어진 물건
    if (town) scatterLootTown(st, R); else scatterLoot(st, R);
    // 서로 떨어진 무작위 착지점 + 바로 옆 무기
    const anchor = {};
    for (const f of st.fighters) {
      const foes = st.fighters.filter(o => o.id < f.id && o.team !== f.team);   // 먼저 자리 잡은 상대
      let best = town ? townSpawn(st, f, foes, anchor) : null;
      const an = st.teamMode && !town ? anchor[f.team] : null;
      if (an) {   // 팀: 먼저 내린 동료 옆 3~7m
        for (let k = 0; k < 40 && !(best && !best.sc); k++) {
          const a = R() * Math.PI * 2, d = 3 + R() * 4, x = an.x + Math.cos(a) * d, z = an.z + Math.sin(a) * d;
          if (heightAt(world, x, z) >= 1.2 && slopeAt(world, x, z) <= 0.5 && !blockedAt(world, x, z, 1.0)) best = spawnBest(st, x, z, foes, 0, best);
        }
        if (!best) best = { x: an.x + 2, z: an.z };
      }
      if (!best) for (let k = 0; k < 400; k++) {
        const a = R() * Math.PI * 2, d = 20 + Math.sqrt(R()) * 116;   // 12/19 섬 중앙 약 2/3 원(165m) 안쪽 착지
        const x = Math.cos(a) * d, z = Math.sin(a) * d;
        const h = heightAt(world, x, z);
        if (h < 1.4 || slopeAt(world, x, z) > 0.45 || blockedAt(world, x, z, 1.2)) continue;
        best = spawnBest(st, x, z, foes, st.teamMode ? 74 : 62, best);
        if (best.sc === 0) break;
      }
      if (!an && !town && st.teamMode) anchor[f.team] = best;
      f.x = best.x; f.z = best.z;
      f.y = heightAt(world, best.x, best.z) + (opts.noDrop ? 0 : 24);
      f.fallT = opts.noDrop ? 0 : 1;
      // 착지점 앞 7~10m 에 무기 하나 + 탄약 (첫 30초 안 교전)
      // 12/24 가림 옆에서 시작하므로, 막히지 않고 눈에 보이는 쪽으로만 놓음
      let gx = f.x, gz = f.z;
      for (let k = 0, y0 = heightAt(world, f.x, f.z) + 1.0; k < 24; k++) {
        const ga = R() * Math.PI * 2, gd = (6 + R() * 3) * (k < 12 ? 1 : 0.6);
        gx = f.x + Math.cos(ga) * gd; gz = f.z + Math.sin(ga) * gd;
        if (!blockedAt(world, gx, gz, 0.6, true) && Math.abs(heightAt(world, gx, gz) + 1.0 - y0) < 2.5 && !castRay(st, f.x, y0, f.z, Math.cos(ga), 0, Math.sin(ga), gd + 0.3, -1, false).hit) break;
      }
      const gr = R(), gid = gr < 0.42 ? "pistol" : gr < 0.55 ? "revolver" : (R() < 0.5 ? "smg" : "shotgun");
      spawnPickup(st, { kind: "weapon", w: gid, tier: 0 }, gx, gz);
      spawnPickup(st, { kind: "ammo", ammo: WEAPONS[gid].ammo, n: AMMO_BOX[WEAPONS[gid].ammo] }, gx + 1.2, gz + 0.6);
      f.yaw = Math.atan2(-(gx - f.x), -(gz - f.z));   // 무기를 바라보며 시작
      f.pitch = -0.25;
    }
    // 밀물 시작: 처음부터 섬·마을의 약 2/3 원(바깥 해안·둘레는 잠긴 풍경)
    const z0 = town ? { x: 0, z: -6, r: 138 } : { x: 0, z: 0, r: ZONE_R0 };
    st.zone = { phase: 0, stage: "wait", t: zph(st)[0].wait * st.zk, x: z0.x, z: z0.z, r: z0.r, fx: z0.x, fz: z0.z, fr: z0.r, tx: 0, tz: 0, tr: 0, dps: 1 };
    pickNextZone(st);
    st.vehicles = opts.noVehicles || town ? [] : spawnVehicles(st);
    // 12/16 BK '팀전은 서로 타입별 무기를 고를 수 있게': 팀전은 고른 주무기·보조무기를 들고 내림(조개 등급 + 탄약 두 상자). 봇은 따로 정한 난수로 고름(다른 난수 순서는 그대로)
    if (st.teamMode) { const RL = rng(seed * 53 + 11); st.fighters.forEach((f, i) => { const lo = parseLoadout(!f.isBot && opts.loadout ? opts.loadout[i] : null, RL); giveLoadout(st, f, lo); }); }
    st.aliveCount = st.fighters.length;
    if (!st.teamMode) st.teamsLeft = st.aliveCount;
    st.pick0 = st.nextPickupId;   // 12/16 이 번호 아래 물건은 씨앗으로 다시 만들 수 있음(방장 넘기기 백업은 그 위만 통째로)
    return st;
  }
  const PRIMARY_IDS = ["smg", "rifle", "carbine", "shotgun", "battle", "sniper", "marksman", "lmg"], SECONDARY_IDS = ["pistol", "revolver", "autopistol", "twin"];
  const LOAD_P = PRIMARY_IDS.concat("bow"), LOAD_S = SECONDARY_IDS.concat("oar");   // 사람이 고를 수 있는 것(무작위·봇은 위의 총만)
  function parseLoadout(code, RL) {   // 'rifle.pistol' → { p, s }. 비었거나 틀리면 무작위(봇과 같은 방식)
    const a = typeof code === "string" ? code.split(".") : [];
    const rp = PRIMARY_IDS[Math.floor(RL() * PRIMARY_IDS.length)], rs = SECONDARY_IDS[Math.floor(RL() * SECONDARY_IDS.length)];   // 늘 두 번 뽑음(사람·봇 섞여도 난수 순서 같게)
    return { p: LOAD_P.includes(a[0]) ? a[0] : rp, s: LOAD_S.includes(a[1]) ? a[1] : rs };
  }
  function giveLoadout(st, f, lo) {
    for (let w of [lo.p, lo.s]) {
      if (st.rule === "snipe" && SNIPE_GUN[w]) w = SNIPE_GUN[w];
      const def = WEAPONS[w]; f.slots[slotOf(w)] = { w, tier: 1, mag: def.mag };
      if (def.ammo) f.ammo[def.ammo] = Math.min(f.ammo[def.ammo] + AMMO_BOX[def.ammo] * 2, ammoMax(def.ammo));
    }
    f.cur = 0;
  }
  // ───────── 결투장 새 맵 2종(12/19: 학교 옥상·목욕탕, 대칭 공정성·가벼운 삼각형) ─────────
  function buildRoof(seed) {
    const G = 14.0, hw = 30, hd = 24, H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -MAP / 2 + i * RES, z = -MAP / 2 + j * RES;
      H[j * N + i] = (Math.abs(x) <= hw + 3 && Math.abs(z) <= hd + 3) ? G : 0.0;
    }
    const items = [];
    const world = {
      seed, H, N, RES, MAP, ISLAND_R: 40, landmarks: [{ id: "roof", name: "물결중학교 옥상", x: 0, z: 0, r: 30, y: G, flat: G }],
      colliders: [], props: [], grid: null, roads: [], rooms: [],
      arena: { kind: "roof", name: "물결중학교 옥상", G, hw, hd, items, pools: [] },
    };
    const box = (x, z, w, d, h, tag, k, yOff = 0, extra) => {
      const c = addBox(world, x, z, w, d, 0, G + yOff - (yOff === 0 ? 0.5 : 0), G + yOff + h, tag);
      c.sh = [shapeBox(x, z, w, d, 0, G + yOff, G + yOff + h)];
      if (k) items.push(Object.assign({ k, x, z, hw: w, hd: d, h, yOff }, extra || {}));
      return c;
    };
    // 외곽 낮은 콘크리트 난간(1.15m) + 추락 방지 투명 벽(총알은 난간 위로 통과)
    const pt = 0.4;
    box(0, -hd, hw + pt, pt, 1.15, "wall", "parapet");
    box(0, hd, hw + pt, pt, 1.15, "wall", "parapet");
    box(-hw, 0, pt, hd + pt, 1.15, "wall", "parapet");
    box(hw, 0, pt, hd + pt, 1.15, "wall", "parapet");
    for (const [bx, bz, bw, bd] of [[0, -hd, hw + pt, pt], [0, hd, hw + pt, pt], [-hw, 0, pt, hd + pt], [hw, 0, pt, hd + pt]]) {
      const bar = addBox(world, bx, bz, bw, bd, 0, G + 1.15, G + 9.0, "barrier");
      bar.nb = 1; bar.sh = [];
    }
    // 중앙 계단실(10m × 8m): 서쪽(x=-5)·동쪽(x=+5) 반대편 열린 통로 문(폭 2.4m, 높이 2.35m)
    {
      const sw = 5.0, sd = 4.0, wt = 0.28, sh = 3.4, dw = 1.2, dh = 2.35;
      box(0, -sd, sw, wt, sh, "wall", "stairwall");
      box(0, sd, sw, wt, sh, "wall", "stairwall");
      const sideHalf = (sd - dw) / 2, sideZc = dw + sideHalf;
      for (const sx of [-1, 1]) {
        box(sx * sw, -sideZc, wt, sideHalf, sh, "wall", "stairwall");
        box(sx * sw, sideZc, wt, sideHalf, sh, "wall", "stairwall");
        const ln = box(sx * sw, 0, wt, dw, sh - dh, "wall", "stairwall", dh);   // 문 상인방(2D 바닥 길찾기 통과)
        ln.nm = 1; ln.nb = 1;
      }
      const rf = box(0, 0, sw + 0.35, sd + 0.35, 0.35, "wall", "stairroof", sh);
      rf.rf = 1; rf.nm = 1; rf.nb = 1;
      items.push({ k: "stairhouse", x: 0, z: 0, hw: sw, hd: sd, h: sh });
    }
    // 대칭 물탱크 2개 (북·남 중앙: 0, ±14.5)
    for (const sz of [-1, 1]) {
      const tz = sz * 14.5;
      const c = addCyl(world, 0, tz, 2.0, G - 0.5, G + 3.8, "metal");
      c.sh = [{ t: "cyl", x: 0, z: tz, r: 2.0, y0: G, y1: G + 3.8 }];
      items.push({ k: "tank", x: 0, z: tz, r: 2.0, h: 3.8 });
    }
    // 대칭 체육 창고 컨테이너 2개 (대각 대칭: (-15,-13), (+15,+13))
    for (const [cx, cz] of [[-15, -13], [15, 13]]) {
      box(cx, cz, 3.0, 1.35, 2.6, "metal", "container");
    }
    // 대칭 실외기 줄 2개 (대각 대칭: (-15,+12.5), (+15,-12.5))
    for (const [ax, az] of [[-15, 12.5], [15, -12.5]]) {
      box(ax, az, 3.1, 0.72, 1.32, "metal", "acrow");
    }
    // 대칭 콘크리트 화분(계단실 앞 엄폐 + 스폰 양옆 엄폐)
    for (const [px, pz, pw, pd] of [[-11.5, 0, 0.85, 2.5], [11.5, 0, 0.85, 2.5], [-20, -6.5, 0.75, 2.1], [-20, 6.5, 0.75, 2.1], [20, -6.5, 0.75, 2.1], [20, 6.5, 0.75, 2.1]]) {
      box(px, pz, pw, pd, 1.05, "stone", "planter");
    }
    // 12/24 BK '시작과 동시에 저격': 시작 자리 앞 환기탑(높이 2.7m, 180도 대칭)
    for (const sx of [-1, 1]) box(sx * 22.8, sx * 13.6, 0.5, 4.0, 2.7, "wall", "ventshaft");
    // 대칭 빨랫줄 기둥 2쌍 (시각적 빨랫줄 + 얇은 기둥)
    for (const [lx, lz] of [[-18, 18.5], [18, -18.5]]) {
      for (const dx of [-3.2, 3.2]) {
        const p = addCyl(world, lx + dx, lz, 0.1, G - 0.5, G + 2.1, "metal");
        p.sh = [{ t: "cyl", x: lx + dx, z: lz, r: 0.1, y0: G, y1: G + 2.1 }];
      }
      items.push({ k: "clothesline", x: lx, z: lz, span: 6.4 });
    }
    // 12/25 '옥상 가운데가 비어 보인다': 하늘정원 쉼터 · 태양광 지붕 줄 · 포갠 책걸상 더미 · 환기 상자. 계단실을 가운데 두고 180도 대칭이라 양쪽이 같은 엄폐를 가짐
    for (const s of [1, -1]) {
      const low = (x, z, w, d, h, tag, k, extra) => { const c = box(x, z, w, d, h, tag, k, 0, extra); c.nb = 1; return c; };
      // 하늘정원: 기둥 넷(지붕 살은 그림만, 2.4m 위) + 바깥쪽 긴 화분(허리 엄폐) + 앉은 의자
      const gx = 6.5 * s, gz = 11.6 * s;
      for (const ex of [-1, 1]) for (const ez of [-1, 1]) {
        const c = addCyl(world, gx + ex * 2.1, gz + ez * 1.6, 0.1, G - 0.5, G + 2.4, "wood"); c.sh = [{ t: "cyl", x: gx + ex * 2.1, z: gz + ez * 1.6, r: 0.09, y0: G, y1: G + 2.4 }];
      }
      items.push({ k: "garden", x: gx, z: gz, hw: 2.1, hd: 1.6, h: 2.4, side: s });
      box(gx, gz + 1.95 * s, 1.75, 0.27, 0.82, "wood", "gardenbox", 0, { side: s });
      low(gx, gz + 1.32 * s, 1.3, 0.21, 0.44, "wood", "gardenseat", { side: s });
      // 태양광: 양쪽으로 기운 맞배 줄. 총알은 기운 면 그대로(열 단), 사람은 통째로 막힘
      const so = box(6.2 * s, -12.8 * s, 2.9, 1.16, 1.5, "metal", "solar", 0, { side: s });
      so.sh = [shapeBox(so.x, so.z, 2.9, 1.16, 0, G, G + 0.42)];
      for (let k = 0; k < 10; k++) so.sh.push(shapeBox(so.x, so.z, 2.9, 1.16 * (1 - (k + 1) / 10) + 0.03, 0, G + 0.42 + 1.06 * k / 10, G + 0.42 + 1.06 * (k + 1) / 10));
      // 포갠 책걸상 더미(방수천 반쯤) · 환기 상자
      const dp = box(15.6 * s, 6.9 * s, 1.5, 0.95, 1.5, "wood", "deskpile", 0, { side: s });
      dp.sh = [shapeBox(dp.x - 1.12 * s, dp.z, 0.38, 0.95, 0, G, G + 1.12), shapeBox(dp.x + 0.38 * s, dp.z, 1.12, 0.95, 0, G, G + 1.44)];
      box(15.6 * s, -6.9 * s, 1.1, 1.1, 1.0, "metal", "ventbox", 0, { side: s });
    }
    buildGrid(world);
    buildArenaNav(world, DUEL_MAPS.roof.way);
    return world;
  }

  function buildBath(seed) {
    const G = 2.0, hw = 26, hd = 20, H = new Float32Array(N * N);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const x = -MAP / 2 + i * RES, z = -MAP / 2 + j * RES;
      H[j * N + i] = (Math.abs(x) <= hw + 4 && Math.abs(z) <= hd + 4) ? G : 0.0;
    }
    const items = [];
    const pools = [[-12.5, -2.5, 0.5, 8.5], [2.5, 12.5, 0.5, 8.5]];   // 서쪽 온탕 · 동쪽 냉탕 (대칭, 들어가면 감속)
    const world = {
      seed, H, N, RES, MAP, ISLAND_R: 36, landmarks: [{ id: "bath", name: "바닷바람 목욕탕", x: 0, z: 0, r: 28, y: G, flat: G }],
      colliders: [], props: [], grid: null, roads: [], rooms: [],
      arena: { kind: "bath", name: "바닷바람 목욕탕", G, hw, hd, items, pools },
    };
    const box = (x, z, w, d, h, tag, k, yOff = 0, extra) => {
      const c = addBox(world, x, z, w, d, 0, G + yOff - (yOff === 0 ? 0.5 : 0), G + yOff + h, tag);
      c.sh = [shapeBox(x, z, w, d, 0, G + yOff, G + yOff + h)];
      if (k) items.push(Object.assign({ k, x, z, hw: w, hd: d, h, yOff }, extra || {}));
      return c;
    };
    // 목욕탕 1층 외벽(높이 5.2m)
    const wt = 0.4, wh = 5.2;
    box(0, -hd, hw + wt, wt, wh, "wall", "outerwall");
    box(0, hd, hw + wt, wt, wh, "wall", "outerwall");
    box(-hw, 0, wt, hd + wt, wh, "wall", "outerwall");
    box(hw, 0, wt, hd + wt, wh, "wall", "outerwall");
    // 12/24 BK '너무 단순해 · 시작하자마자 저격': 동네 목욕탕 살림으로 길 셋(북쪽 복도 / 가운데 씻는 자리·탕 / 남쪽 사우나·세신). 전부 좌우 대칭
    const low = (x, z, w, d, h, tag, k, extra) => { const c = box(x, z, w, d, h, tag, k, 0, extra); c.nb = 1; return c; };   // 한 걸음에 올라서는 낮은 것(봇 길 살피기에서 뺌)
    // 북쪽 복도 분리 벽(z=-11.8, 양옆·중앙 통로 트임) + 중앙 카운터(허리 엄폐) + 가운데 신발장
    box(-10.2, -11.8, 4.6, 0.32, 3.6, "wall", "tilewall");
    box(10.2, -11.8, 4.6, 0.32, 3.6, "wall", "tilewall");
    box(0, -11.8, 3.0, 0.62, 1.08, "wood", "counter");
    box(0, -17.35, 0.36, 0.95, 1.9, "wood", "shoebox");
    // 탕 사이 모자이크 가림벽(가운데 2.6m 트임) + 남쪽 가운데 씻는 자리
    box(0, 1.3, 0.18, 1.6, 2.5, "stone", "mosaic");
    box(0, 7.0, 0.18, 1.5, 2.5, "stone", "mosaic");
    const wash = (x, z, d) => {   // 앉아서 씻는 줄: 낮은 거울 벽(앉으면 가림) + 양쪽 선반
      box(x, z, 0.40, d, 0.44, "stone");
      box(x, z, 0.12, d, 1.3, "stone", "wash");
    };
    wash(0, 14.9, 1.9);
    // 타일 기둥 6개(좌우 대칭)
    for (const [px, pz] of [[-12, -3.5], [0, -3.5], [12, -3.5], [-12, 10.8], [0, 10.8], [12, 10.8]]) {
      box(px, pz, 0.62, 0.62, wh, "stone", "pillar");
    }
    for (const sx of [-1, 1]) {
      // 탈의실: 칸막이 벽(남·북 두 곳으로 나감) + 사물함 줄 + 벽 세면대 + 평상
      box(sx * 18.4, 0, 0.2, 4.0, 3.0, "wall", "tilewall");
      box(sx * 19.15, 0, 0.55, 4.0, 2.1, "metal", "locker");
      box(sx * 25.33, 2.5, 0.27, 6.5, 0.66, "stone", "vanity", 0, { side: sx });
      low(sx * 24.4, -7.3, 1.2, 1.5, 0.46, "wood", "platform");
      // 복도: 신발장 둘(엇갈려 서서 긴 줄 하나만 남김) · 음료 냉장고 · 대기 벤치 · 체중계
      box(sx * 16.2, -15.8, 0.36, 1.3, 1.9, "wood", "shoebox");
      box(sx * 9, -14.4, 0.36, 0.95, 1.9, "wood", "shoebox");
      box(sx * 8.2, -19.15, 0.5, 0.42, 1.92, "metal", "fridge");
      box(sx * 5, -19.12, 2.0, 0.45, 0.65, "wood", "bench");
      low(sx * 14.1, -12.72, 0.24, 0.3, 0.1, "metal", "scale");
      box(sx * 14.1, -12.36, 0.15, 0.08, 1.36, "metal");
      // 가운데: 씻는 줄 둘 + 대야 선반
      wash(sx * 5.2, -7.3, 1.9);
      wash(sx * 9.4, -6.6, 1.9);
      box(sx * 15, -1.2, 0.3, 1.0, 1.75, "wood", "rack", 0, { side: sx });
      // 탕 남쪽 돌벽(온탕 물구멍 · 냉탕 폭포)
      box(sx * 7.5, 9.12, 1.35, 0.44, 2.05, "stone", "spout", 0, { hot: sx < 0 ? 1 : 0 });
      // 남쪽: 세신 칸(가림벽 + 침대) + 의자·대야 더미 + 구석 사물함
      box(sx * 4.6, 17.86, 0.16, 1.74, 1.9, "stone", "tilewall");
      box(sx * 6.5, 18.3, 0.42, 0.95, 0.74, "stone", "scrub");
      box(sx * 21.9, 14.6, 0.55, 2.0, 2.1, "metal", "locker");
      for (const [kx, kz] of [[12.81, 11.2], [25.2, 11.0], [9.4, 19.35]]) box(sx * kx, kz, 0.19, 0.17, 0.98, "wood", "stoolstack");
      for (const [kx, kz] of [[5.2, -9.5], [8.8, 19.3], [25.2, 11.6]]) {
        const c = addCyl(world, sx * kx, kz, 0.21, G - 0.5, G + 0.72, "wood"); c.sh = [{ t: "cyl", x: sx * kx, z: kz, r: 0.21, y0: G, y1: G + 0.72 }];
        items.push({ k: "basinstack", x: sx * kx, z: kz, r: 0.21, h: 0.72 });
      }
      // 앉은뱅이 목욕 의자(낮아서 밟고 지나감)
      for (const [kx, kz] of [[4.42, -8.2], [6.0, -6.4], [8.62, -7.5], [10.2, -5.7], [0.78, 14.0], [24.6, 1.6], [24.6, 5.2]]) low(sx * kx, kz, 0.17, 0.14, 0.26, "wood", "stool");
    }
    // 큰 탕 시각 항목 (바닥 얕은 물 — 이동 감속) + 둘레 턱(밟고 넘음)
    for (const sx of [-1, 1]) {
      items.push({ k: "pool", x: sx * 7.5, z: 4.5, hw: 5.0, hd: 4.0, hot: sx < 0 ? 1 : 0 });
      for (const sz of [-1, 1]) low(sx * 7.5, 4.5 + sz * 4, 5.08, 0.15, 0.18, "stone");
      for (const s2 of [-1, 1]) low(sx * 7.5 + s2 * 5, 4.5, 0.15, 4.08, 0.18, "stone");
    }
    // 사우나방 2개(남서·남동 대칭: x=±14, z=15.5): 문 셋(북 · 바깥 · 안쪽). 바깥문과 안쪽문은 어긋나 한 줄로 안 뚫림
    for (const sx of [-1, 1]) {
      const cx = sx * 14, cz = 15.5, sw = 3.6, sd = 3.1, stt = 0.24, sh = 3.0, dw = 1.05, dh = 2.25;
      box(cx, cz + sd, sw, stt, sh, "wood", "saunawall");
      // 북벽: 중앙 문(폭 2.1m) 열림
      const nh = (sw - dw) / 2;
      box(cx - (dw + nh), cz - sd, nh, stt, sh, "wood", "saunawall");
      box(cx + (dw + nh), cz - sd, nh, stt, sh, "wood", "saunawall");
      const ln1 = box(cx, cz - sd, dw, stt, sh - dh, "wood", "saunawall", dh); ln1.nm = 1; ln1.nb = 1;
      // 바깥벽(문 북쪽 치우침)·안쪽벽(문 남쪽 치우침): 문 폭 2m
      for (const [wx, k] of [[cx + sx * sw, -1], [cx - sx * sw, 1]]) {
        box(wx, cz + k * 2.9, stt, 0.2, sh, "wood", "saunawall");
        box(wx, cz - k * 1.2, stt, 1.9, sh, "wood", "saunawall");
        const ln = box(wx, cz + k * 1.7, stt, 1.0, sh - dh, "wood", "saunawall", dh); ln.nm = 1; ln.nb = 1;
      }
      // 화산석 난로 + 나무 앉은 자리
      box(cx + sx * 2.75, cz + 2.3, 0.44, 0.44, 0.92, "metal", "stove");
      low(cx + sx * 0.4, cz + 2.44, 1.7, 0.4, 0.45, "wood", "sbench");
      // 사우나 지붕
      const sr = box(cx, cz, sw + 0.15, sd + 0.15, 0.24, "wood", "saunaroof", sh);
      sr.rf = 1; sr.nm = 1; sr.nb = 1;
      items.push({ k: "sauna", x: cx, z: cz, hw: sw, hd: sd, h: sh, side: sx });
    }
    // 바닥 배수구 6개(밀물 차오름 연출용)
    for (const [dx, dz] of [[-7.4, -5.5], [0, -5.9], [7.4, -5.5], [-7.5, 11.2], [0, 12.4], [7.5, 11.2]]) {
      items.push({ k: "drain", x: dx, z: dz });
    }
    buildGrid(world);
    buildArenaNav(world, DUEL_MAPS.bath.way.concat([[-14, 12.3], [14, 12.3], [-17.6, 13.8], [17.6, 13.8], [-10.4, 17.2], [10.4, 17.2], [-4.3, -11.8], [4.3, -11.8]]));   // + 사우나 문 셋·복도 틈
    return world;
  }

  // ───────── 밀물전 맵(12/26 BK '맵 3종 이상 · 위아래 높낮이 · 사막 · 밀물 컨셉 유지') ─────────
  // 4대4 라운드제. 원 대신 진짜 물이 차오름: 물 높이는 라운드 시간만으로 정해져(tideLevel) 방장·손님이 늘 같음.
  // 땅 = 1m 격자(world.hf), 층계·비탈 상자 = c.rp, 바닥판·문 위 벽 = c.sl(머리가 닿으면 멈춤), 물에 뜨는 배 = c.fl.
  // 그림(island-tide.js)은 여기 충돌체를 그대로 그림(c.m = 재질) → 보이는 벽과 막는 벽이 같음.
  const TIDE = { PREP: 5, END: 3, MAX_T: 150, WIN_SCORE: 3, MAX_ROUNDS: 5, SWIM: 1.2, TIRE: 3, DPS: 10 };
  const TIDE_MAP_IDS = ["dune", "cliff", "yard"];
  function tideLevel(dm, rt) {
    const T = dm.tide; if (rt <= T[0][0]) return T[0][1];
    for (let i = 1; i < T.length; i++) if (rt < T[i][0]) return lerp(T[i - 1][1], T[i][1], smooth(T[i - 1][0], T[i][0], rt));
    return T[T.length - 1][1];
  }
  function tideNext(dm, rt) {   // 다음(또는 지금) 물 오름: { up: 오르는 중, t: 남은 초, lv: 그때 높이, n: 몇 번째 }
    const T = dm.tide; let n = 0;
    for (let i = 1; i < T.length; i++) { const rise = T[i][1] > T[i - 1][1] + 0.01; if (rise) n++; if (rt < T[i][0]) { if (rise) return { up: true, t: T[i][0] - rt, lv: T[i][1], n }; if (i + 1 < T.length) return { up: false, t: T[i][0] - rt, lv: T[i + 1][1], n: n + 1 }; break; } }
    return { up: false, t: 0, lv: T[T.length - 1][1], n: n };
  }
  function setSea(w, lv) {
    if (w.sea === lv) return; w.sea = lv;
    for (const c of w.floats) { const up = Math.max(0, lv - c.fl.y - c.fl.d); c.y0 = c.fl.y0 + up; c.y1 = c.fl.y1 + up; if (c.sh) for (let i = 0; i < c.sh.length; i++) { c.sh[i].y0 = c.fl.sh[i][0] + up; c.sh[i].y1 = c.fl.sh[i][1] + up; } }
  }
  function topAt(c, x, z) {   // 비탈 상자의 그 자리 윗면(보통 상자는 y1)
    if (!c.rp) return c.y1;
    const r = c.rp, t = clamp(((x - c.x) * r[0] + (z - c.z) * r[1]) / (2 * (r[0] ? c.hw : c.hd)) + 0.5, 0, 1);
    return lerp(r[2], r[3], t);
  }
  let BY = null;   // 밀물전 봇이 생각할 때의 발 높이(다른 층 벽은 막힘으로 안 봄)
  function byFree(c, x, z) { return BY != null && (c.y0 >= BY + 1.75 || topAt(c, x, z) <= BY + 0.55); }

  function tideKit(world, def) {
    const cs = world.colliders, items = world.arena.items;
    const K = {
      items, world,
      item(k, o) { const it = Object.assign({ k }, o); items.push(it); return it; },
      box(x, z, hw, hd, y0, y1, m, o) {
        const c = addBox(world, x, z, hw, hd, o && o.rot || 0, y0, y1, o && o.tag || (m === "planks" || m === "crate" ? "wood" : m === "metal" || m === "tin" || m === "rust" ? "metal" : "wall"));
        c.m = m; if (o) { for (const k of ["sl", "nb", "col", "tile", "hid", "nm", "sh", "trim", "dec", "vd", "hy0"]) if (o[k] != null) c[k] = o[k]; } return c;
      },
      cyl(x, z, r, y0, y1, m, o) { const c = addCyl(world, x, z, r, y0, y1, o && o.tag || "wood"); c.m = m; if (o) Object.assign(c, o); return c; },
      inv(x, z, hw, hd, y0, y1) { const c = addBox(world, x, z, hw, hd, 0, y0, y1, "wall"); c.hid = 1; c.sh = []; return c; },   // 맵 끝(몸만 막음, 총알은 지나감)
      // 벽 한 줄(축에 나란히). op = [시작m, 끝m, 아래, 위] 구멍(문·창), 높이는 y0 기준
      wall(x0, z0, x1, z1, y0, y1, th, m, op = [], o = {}) {
        const ax = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = ax ? x1 - x0 : z1 - z0, s = Math.sign(L), len = Math.abs(L), base = o.fy != null ? o.fy : y0;
        const seg = (a, b, lo, hi, q) => { if (b - a < 0.02 || hi - lo < 0.02) return; const mid = (a + b) / 2 * s; K.box(ax ? x0 + mid : x0, ax ? z0 : z0 + mid, ax ? (b - a) / 2 : th / 2, ax ? th / 2 : (b - a) / 2, lo, hi, m, Object.assign({}, o, q)); };
        let p = 0;
        for (const q of op.slice().sort((a, b) => a[0] - b[0])) {
          seg(p, q[0], y0, y1); if (q[2] > 0) seg(q[0], q[1], y0, base + q[2]); seg(q[0], q[1], base + q[3], y1, { sl: 1 }); p = q[1];
          if (o.raw) { if (q[3] - q[2] > 1.8) K.item("door", { x: ax ? x0 + (q[0] + q[1]) / 2 * s : x0, z: ax ? z0 : z0 + (q[0] + q[1]) / 2 * s, ax: ax ? 0 : 1, y0: base + q[2], open: true }); continue; }
          K.item(q[2] > 0 ? "window" : "door", { x: ax ? x0 + (q[0] + q[1]) / 2 * s : x0, z: ax ? z0 : z0 + (q[0] + q[1]) / 2 * s, ax: ax ? 0 : 1, w: q[1] - q[0], y0: base + q[2], y1: base + q[3], th, m, open: base + q[3] > y1 - 0.05 });
        }
        seg(p, len, y0, y1);
      },
      // 바닥판(구멍 하나). hole = [x0,z0,x1,z1]
      slab(x0, z0, x1, z1, y0, y1, m, hole, o) {
        const f = (a, b, c, d) => { if (c - a > 0.02 && d - b > 0.02) K.box((a + c) / 2, (b + d) / 2, (c - a) / 2, (d - b) / 2, y0, y1, m, Object.assign({ sl: 1, nb: 1 }, o)); };
        if (!hole) return f(x0, z0, x1, z1);
        f(x0, z0, x1, hole[1]); f(x0, hole[3], x1, z1); f(x0, hole[1], hole[0], hole[3]); f(hole[2], hole[1], x1, hole[3]);
      },
      // 비탈(층계). dir "+x" 는 x 가 커질수록 높음. n>0 이면 계단으로 그리고 총알도 계단 모양에 맞음
      ramp(x0, z0, x1, z1, dir, lo, hi, base, m, n, o) {
        const c = K.box((x0 + x1) / 2, (z0 + z1) / 2, (x1 - x0) / 2, (z1 - z0) / 2, base, hi, m, Object.assign({ nb: 1 }, o));
        c.rp = [dir[1] === "x" ? (dir[0] === "+" ? 1 : -1) : 0, dir[1] === "z" ? (dir[0] === "+" ? 1 : -1) : 0, lo, hi]; c.st = n || 0; c.tn = o && o.thin || 0;
        const N = n || 8, sg = c.rp[0] + c.rp[1]; c.sh = [];
        for (let i = 0; i < N; i++) { const a = -1 + 2 * i / N, b = a + 2 / N, mid = (a + b) / 2 * sg, h = lerp(lo, hi, n ? (i + 1) / N : (i + 0.5) / N); c.sh.push(shapeBox(c.x + (c.rp[0] ? mid * c.hw : 0), c.z + (c.rp[1] ? mid * c.hd : 0), c.rp[0] ? c.hw / N : c.hw, c.rp[1] ? c.hd / N : c.hd, 0, o && o.thin ? h - o.thin : base, h)); }
        return c;
      },
      float(c, y, d) { c.fl = { y, d, y0: c.y0, y1: c.y1, sh: c.sh ? c.sh.map(s => [s.y0, s.y1]) : null }; world.floats.push(c); return c; },
      crate(x, z, y, s, rot, m) { const h = s * 0.6; let g = 1e9, gm = -1e9; for (const [a, b] of [[0, 0], [h, h], [-h, h], [h, -h], [-h, -h]]) { const q = heightAt(world, x + a, z + b); g = Math.min(g, q); gm = Math.max(gm, q); } if (Math.abs(y - gm) < 0.9) y = Math.max(g, gm - 0.35) - 0.02; return K.box(x, z, s / 2, s / 2, y, y + s, m || "crate", { rot: rot || 0 }); },
    };
    return K;
  }
  function buildTide(id, seed) {
    const def = DUEL_MAPS[id], hf = def.hf, H = new Float32Array(N * N), F = new Float32Array(hf.nx * hf.nz);
    for (let j = 0; j < hf.nz; j++) for (let i = 0; i < hf.nx; i++) F[j * hf.nx + i] = def.ground(hf.x0 + i * hf.r, hf.z0 + j * hf.r);
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const x = -MAP / 2 + i * RES, z = -MAP / 2 + j * RES; H[j * N + i] = def.ground(x, z); }
    const world = { seed, H, N, RES, MAP, ISLAND_R: 90, hf: { x0: hf.x0, z0: hf.z0, r: hf.r, nx: hf.nx, nz: hf.nz, H: F }, landmarks: [{ id, name: def.name, x: 0, z: 0, r: 40, y: def.g, flat: def.g }],
      colliders: [], props: [], grid: null, roads: [], rooms: [], floats: [], sea: null, tide: id, places: (def.places || []).map(p => ({ name: p[0], x: p[1], z: p[2] })),
      arena: { kind: id, name: def.name, G: def.g, hw: def.hw, hd: def.hd, items: [], pools: [] } };
    def.build(tideKit(world, def), def);
    for (const it of world.arena.items) if (it.k === "door" && !it.open && it.w <= 1.95 && it.y1 - it.y0 > 1.8) {   // 문짝을 달 만한 나무 문(폭 1.95m 까지)
      const hf = it.w / 2 - 0.015, D = addDoor(world, it.x + (it.ax ? 0 : hf), it.z - (it.ax ? hf : 0), it.ax ? Math.PI / 2 : 0, it.w - 0.03, it.y0 + 0.02, it.y1 - 0.02, "tide"); D.it = it; it.dr = D.i;
    }
    buildGrid(world); setSea(world, def.tide[0][1]);
    tideNav(world, def);
    return world;
  }
  // 걸어 보기: (x,z,y) → (x1,z1). 실제 움직임과 같은 규칙(0.6m 턱까지 오름, 떨어지기 가능)으로 0.25m 씩. 막히면 null, 아니면 도착 높이
  function stepWalk(w, x, z, y, x1, z1, r, maxDrop) {
    const L = Math.hypot(x1 - x, z1 - z), n = Math.max(1, Math.ceil(L / 0.25));
    for (let i = 1; i <= n; i++) {
      const t = i / n, px = x + (x1 - x) * t, pz = z + (z1 - z) * t;
      if (bodyHit(w, px, pz, y, r)) return null;
      const g = groundAt(w, px, pz, y); if (y - g > maxDrop) return null; if (g - y > 0.62) return null;
      y = g;
    }
    return bodyHit(w, x1, z1, y, r) ? null : y;
  }
  function bodyHit(w, x, z, y, r) {
    const L = collidersNear(w, x, z);
    for (let i = 0; i < L.length; i++) { const c = w.colliders[L[i]]; if (c.nm || c.vo || c.dr != null || y + 1.8 <= c.y0 || y >= topAt(c, x, z) - 0.55) continue; if (c.t === "cyl" ? Math.hypot(x - c.x, z - c.z) < c.r + r : pushOut(c, x, z, r)) return true; }
    return false;
  }
  function tideNav(world, def) {
    const SP = 1.5, X = [], Y = [], Z = [], T = [], CS = 4, cells = new Map(), key = (i, j) => i * 1000 + j, at = new Map();
    const nx = Math.floor(def.hw / SP), nz = Math.floor(def.hd / SP), ys = [];
    for (let i = -nx; i <= nx; i++) for (let j = -nz; j <= nz; j++) {
      const x = i * SP, z = j * SP; ys.length = 0; ys.push(heightAt(world, x, z));
      for (const k of collidersNear(world, x, z)) { const c = world.colliders[k]; if (c.nm || c.vo || c.dr != null || c.hid || c.fl || !insideXZ(c, x, z, 0.02)) continue; ys.push(topAt(c, x, z)); }
      const g0 = ys[0], L = [];
      for (const y of ys) { if (y < g0 - 0.01 || L.some(q => Math.abs(Y[q] - y) < 0.3) || bodyHit(world, x, z, y + 0.02, 0.4) || Math.abs(groundAt(world, x, z, y + 0.05) - y) > 0.1) continue; L.push(X.length); X.push(x); Y.push(y); Z.push(z); T.push(bodyHit(world, x, z, y + 0.02, 0.8) ? 1 : 0); }
      if (L.length) { at.set(key(i + 200, j + 200), L); const k = key(Math.floor(x / CS), Math.floor(z / CS)); (cells.get(k) || cells.set(k, []).get(k)).push(...L); }
    }
    // 좁은 층계 가운데 줄·문 안팎은 점을 따로 더함(격자가 비껴가도 길이 이어지게)
    const n0 = X.length, spot = (x, z, y0) => { const y = groundAt(world, x, z, y0 + 0.3); if (Math.abs(y - y0) > 0.7 || bodyHit(world, x, z, y + 0.02, 0.38)) return; const k = key(Math.floor(x / CS), Math.floor(z / CS)); (cells.get(k) || cells.set(k, []).get(k)).push(X.length); X.push(x); Y.push(y); Z.push(z); T.push(0); };
    for (const c of world.colliders) if (c.rp) { const r = c.rp, h = r[0] ? c.hw : c.hd, L = h + 0.7, m = Math.ceil(L * 2 / 1.1); for (let q = 0; q <= m; q++) { const t = -L + 2 * L * q / m, u = clamp(t / h, -1, 1); spot(c.x + r[0] * t, c.z + r[1] * t, lerp(r[2], r[3], (u + 1) / 2)); } }
    for (const it of world.arena.items) if (it.k === "door") for (const t of [-0.9, 0, 0.9]) spot(it.x + (it.ax ? t : 0), it.z + (it.ax ? 0 : t), it.y0);
    const n = X.length, adj = Array.from({ length: n }, () => []);
    const link = (a, b) => { const y = stepWalk(world, X[a], Z[a], Y[a], X[b], Z[b], 0.38, 4.7); if (y == null || Math.abs(Y[b] - y) > 0.35) return; const dr = Y[a] - y; adj[a].push(b, Math.hypot(X[a] - X[b], Z[a] - Z[b]) * (1 + 0.3 * (T[a] + T[b])) + (dr > 1 ? 2.5 : 0)); };
    for (let a = n0; a < n; a++) { const ci = Math.floor(X[a] / CS), cj = Math.floor(Z[a] / CS); for (let i = ci - 1; i <= ci + 1; i++) for (let j = cj - 1; j <= cj + 1; j++) for (const b of cells.get(key(i, j)) || []) if (b !== a && Math.hypot(X[a] - X[b], Z[a] - Z[b]) < 2.1 && Math.abs(Y[a] - Y[b]) < 1.8) { link(a, b); if (b < n0) link(b, a); } }
    for (let a = 0; a < n0; a++) {
      const i = Math.round(X[a] / SP) + 200, j = Math.round(Z[a] / SP) + 200;
      for (let di = -1; di <= 1; di++) for (let dj = -1; dj <= 1; dj++) {
        if (!di && !dj) continue; const M = at.get(key(i + di, j + dj)); if (!M) continue;
        const y = stepWalk(world, X[a], Z[a], Y[a], X[M[0]], Z[M[0]], 0.4, 4.7); if (y == null) continue;
        for (const b of M) if (Math.abs(Y[b] - y) < 0.35) { const dr = Y[a] - y; adj[a].push(b, Math.hypot(di, dj) * SP * (1 + 0.3 * (T[a] + T[b])) + (dr > 1 ? 2.5 : 0)); break; }
      }
    }
    // 가운데와 서로 이어진 점만(지붕 꼭대기 같은 외딴 자리로 목표를 잡지 않게)
    const rev = Array.from({ length: n }, () => []); for (let a = 0; a < n; a++) for (let k = 0; k < adj[a].length; k += 2) rev[adj[a][k]].push(a);
    const flood = (s, G, st2) => { const v = new Uint8Array(n), q = [s]; v[s] = 1; while (q.length) { const c = q.pop(), A = G[c]; for (let k = 0; k < A.length; k += st2) if (!v[A[k]]) { v[A[k]] = 1; q.push(A[k]); } } return v; };
    world.nav = { x: X, y: Y, z: Z, adj, cells, CS, n, tide: 1 };
    const s0 = navNear3(world, def.sp4[0][0][0], def.sp4[0][0][1], def.g); if (s0 >= 0) { const f = flood(s0, adj, 2), b = flood(s0, rev, 1); world.nav.ok = f.map((v, i) => v && b[i] ? 1 : 0); } else world.nav.ok = new Uint8Array(n);
  }
  function navNear3(w, x, z, y, sw) {   // sw: 헤엄치는 중이면 머리 위 판자가 아니라 발아래 길에서 고름
    const nv = w.nav, ci = Math.floor(x / nv.CS), cj = Math.floor(z / nv.CS); let best = -1, bd = 1e9;
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) { const L = nv.cells.get(a * 1000 + b); if (L) for (const i of L) { let dy = Math.abs(nv.y[i] - y); if (sw) { if (nv.y[i] > y + 0.55) continue; dy *= 0.12; } const d = Math.hypot(nv.x[i] - x, nv.z[i] - z) + (dy > 0.8 ? dy * 4 : dy); if (d < bd && (!nv.ok || nv.ok[i])) { bd = d; best = i; } } }
    return best;
  }
  function navPath3(w, s, g, sea) {   // 두 갈래 힙 A*. 물이 깊을(곧 깊어질) 자리는 멀리 돌아감
    const nv = w.nav, n = nv.n, X = nv.x, Y = nv.y, Z = nv.z;
    if (!nv._g) { nv._g = new Float64Array(n); nv._f = new Int32Array(n); nv._c = new Uint8Array(n); }
    const G = nv._g, from = nv._f, cl = nv._c; G.fill(1e18); from.fill(-1); cl.fill(0);
    const hi = [], hv = [], hh = i => Math.hypot(X[i] - X[g], Z[i] - Z[g], Y[i] - Y[g]);
    const push = (i, v) => { let k = hi.length; hi.push(i); hv.push(v); while (k) { const p = (k - 1) >> 1; if (hv[p] <= v) break; hi[k] = hi[p]; hv[k] = hv[p]; k = p; } hi[k] = i; hv[k] = v; };
    const pop = () => { const r = hi[0], i = hi.pop(), v = hv.pop(), m = hi.length; if (m) { let k = 0; for (;;) { let c = 2 * k + 1; if (c >= m) break; if (c + 1 < m && hv[c + 1] < hv[c]) c++; if (hv[c] >= v) break; hi[k] = hi[c]; hv[k] = hv[c]; k = c; } hi[k] = i; hv[k] = v; } return r; };
    G[s] = 0; push(s, hh(s));
    while (hi.length) {
      const c = pop(); if (c === g) break; if (cl[c]) continue; cl[c] = 1; const A = nv.adj[c];
      for (let k = 0; k < A.length; k += 2) { const j = A[k]; if (cl[j]) continue; const dp = sea - Y[j], ng = G[c] + A[k + 1] * (dp > 1.1 ? 30 : dp > 0.3 ? 1.8 : 1); if (ng < G[j]) { G[j] = ng; from[j] = c; push(j, ng + hh(j)); } }
    }
    if (from[g] < 0 && g !== s) return null;
    const out = []; for (let i = g; i >= 0; i = from[i]) { out.push(i); if (i === s) break; }
    return out.reverse();
  }
  function navFrom(w, f) {   // 지금 자리에서 정말 걸어갈 수 있는(옆이 막히지 않은) 가까운 길 점
    const nv = w.nav, ci = Math.floor(f.x / nv.CS), cj = Math.floor(f.z / nv.CS), Q = [];
    for (let a = ci - 1; a <= ci + 1; a++) for (let b = cj - 1; b <= cj + 1; b++) { const L = nv.cells.get(a * 1000 + b); if (L) for (const i of L) { if (nv.ok && !nv.ok[i]) continue; const d = Math.hypot(nv.x[i] - f.x, nv.z[i] - f.z), dy = Math.abs(nv.y[i] - f.y); if (d < 3.6 && nv.y[i] < f.y + 0.62 + d * 0.8) Q.push([d + (f.swim ? dy * 0.12 : dy > 0.8 ? dy * 4 : dy), i]); } }
    Q.sort((a, b) => a[0] - b[0]);
    for (let q = 0; q < Q.length && q < 14; q++) { const i = Q[q][1], y = stepWalk(w, f.x, f.z, f.y, nv.x[i], nv.z[i], 0.36, 9); if (y != null && Math.abs(y - nv.y[i]) < 0.5) return i; }
    return navNear3(w, f.x, f.z, f.y, f.swim);
  }
  function tideGo(st, f, gx, gz, gy) {   // 봇: 층계·비탈·뛰어내리기를 아는 다음 점 [x, z, 길 있음]
    const w = st.world, ai = f.ai, nv = w.nav;
    // 길을 새로 재는 일은 한 단계에 두 명까지(일곱 명이 같은 순간에 재면 약한 폰에서 화면이 멈칫). 차례를 못 받은 봇은 하던 대로 가고, 길게 잡아도 0.07초 안에 받음
    if (st._ngT !== st.time) { st._ngT = st.time; st._ngN = 0; }
    const room = st._ngN < 2 || !ai.navD || st.time - ai.navD.t > 0.45;
    if (!ai.navD || (room && (st.time - ai.navD.t > 0.3 || Math.hypot(ai.navD.gx - gx, ai.navD.gz - gz) > 1))) { st._ngN++; const y = Math.hypot(gx - f.x, gz - f.z) < 14 ? stepWalk(w, f.x, f.z, f.y, gx, gz, 0.4, 1.2) : null; ai.navD = { t: st.time, gx, gz, ok: y != null && (gy == null || Math.abs(y - gy) < 0.7) }; }
    if (ai.navD.ok) { ai.nav = null; return [gx, gz, 1]; }
    let P = ai.nav;
    if (!P || P.bad || ((Math.hypot(P.gx - gx, P.gz - gz) > 2 || st.time - P.t > 7) && (st._ngN < 4 || st.time - P.t > 8))) {
      st._ngN += 2;
      const sea = tideLevel(duelMapOf(st), st.duel.rt + 10), s = navFrom(w, f), e = navNear3(w, gx, gz, gy != null ? gy : f.y), path = s >= 0 && e >= 0 ? navPath3(w, s, e, sea) : null;
      if (!path) { ai.nav = null; return [gx, gz, 0]; }
      P = ai.nav = { gx, gz, t: st.time, path, k: 0, ct: -9 };
    }
    const X = nv.x, Z = nv.z, Y = nv.y, last = P.path.length - 1;
    while (P.k < last && Math.hypot(X[P.path[P.k]] - f.x, Z[P.path[P.k]] - f.z) < 0.6) P.k++;
    if (P.k < last && st.time - P.ct > 0.2 && (st._ngN < 2 || st.time - P.ct > 0.35)) { st._ngN++; P.ct = st.time; let hit = false; for (let j = Math.min(last, P.k + 5); j >= P.k; j--) { const i = P.path[j], y = stepWalk(w, f.x, f.z, f.y, X[i], Z[i], 0.42, 4.7); if (y != null && Math.abs(y - Y[i]) < 0.4) { P.k = j; hit = true; break; } } P.miss = hit ? 0 : (P.miss || 0) + 1; if (P.miss > 2) P.bad = true; }   // 옆으로 밀려나 길에서 벗어났으면 다시 찾음
    const i = P.path[P.k];
    if (P.k === last && Math.hypot(X[i] - f.x, Z[i] - f.z) < 0.7) { ai.nav = null; return [gx, gz, 0]; }
    return [X[i], Z[i], 1];
  }

  // ── 1. 모래언덕 마을: 북 = 모래언덕(8m), 가운데 = 골목(4m), 남 = 마른 물길(0m) → 모래톱(5.2m) → 바다. 좌우 거울 대칭
  function duneGround(x, z) {
    const ax = Math.abs(x);
    let h;
    if (z < -19) h = 8; else if (z < -18) h = lerp(8, 4, z + 19); else if (z <= 20) h = 4; else if (z < 21) h = lerp(4, 0, z - 20); else h = 5.2 * smooth(31, 43, z);
    // 우물 + 물길로 나가는 굴(가운데 3m 폭)
    if (ax <= 1.01 && z >= 2 && z < 21) h = 0;
    // 담을 넘어온 모래 비탈(골목 ↔ 언덕)
    if (z > -20 && z < -5) { const s = smooth(6.6, 3.2, Math.abs(ax - 43)), top = lerp(8, 4, smooth(-19.5, -6, z)); h = Math.max(h, lerp(h, top, s)); }
    // 물길로 내려가는 돌계단 자리(ax 46 폭 6, ax 15 폭 4)
    if (z >= 20 && z <= 31) { if (Math.abs(ax - 46) <= 2.4) h = Math.max(h, lerp(4, 0, (z - 20) / 11)); if (Math.abs(ax - 15) <= 1.4) h = Math.max(h, lerp(4, 0, (z - 20) / 10)); }
    // 북쪽 큰 언덕, 바깥 언덕
    h += 7 * smooth(-31, -56, z) + 0.5 * smooth(-19, -26, z) * (Math.sin(x * 0.13) * 0.5 + 0.5);
    const e = smooth(63, 84, ax); if (e > 0) h = lerp(h, 11 + Math.sin(z * 0.09) * 1.5, e * smooth(60, 40, z));
    if (z > 45) h = lerp(h, -4, smooth(46, 66, z));
    if (z > 21 && z < 44) h += 0.16 * Math.sin(x * 0.55 + z * 0.3) * smooth(21, 24, z);
    return h;
  }
  function buildDune(K) {
    const { box, wall, slab, ramp, item, inv, float, crate, cyl } = K, MUD = "adobe", MUD2 = "adobe2", ST = "stone", WD = "planks";
    // 맵 끝
    inv(0, -37, 64, 0.5, -5, 40); inv(0, 47, 64, 0.5, -5, 40); inv(-62.5, 0, 0.5, 60, -5, 40); inv(62.5, 0, 0.5, 60, -5, 40);
    // 골목 북쪽 옹벽(언덕 흙막이): 비탈 자리만 비움
    for (const k of [-1, 1]) {
      const X = (a, b) => k > 0 ? [a, b] : [-b, -a];
      { const [a, b] = X(0, 38.4); box((a + b) / 2, -18.5, (b - a) / 2, 0.65, 3, 8.05, ST); }
      { const [a, b] = X(47.6, 63); box((a + b) / 2, -18.5, (b - a) / 2, 0.65, 3, 8.05, ST); }
      // 물길 쪽 옹벽(계단 자리는 열림)
      for (const [p, q] of [[1.6, 13], [17, 43], [49, 63]]) { const [a, b] = X(p, q); box((a + b) / 2, 20.5, (b - a) / 2, 0.62, -0.6, 4.05, ST); }
      // 물길 돌계단
      for (const [c, w, z1] of [[46, 3, 31], [15, 2, 30]]) {
        ramp(k * c - w, 20, k * c + w, z1, "-z", 0, 4, -0.6, "cobble", 20, { col: "#cbb795" });
        for (const e of [-1, 1]) for (let i = 0; i < 4; i++) { const L = (z1 - 20) / 4, h = 4 - i * (4 / 4); box(k * c + e * (w + 0.22), 20 + L * (i + 0.5), 0.24, L / 2, -0.6, h + 0.55, ST); }
      }
      // ── 2층 흙담집(12×9)
      { const x0 = k * 31 - 6, x1 = k * 31 + 6, z0 = -13.5, z1 = -4.5, F = 4, U = 6.95, R = 9.85, th = 0.4, inner = k > 0 ? x0 : x1, outer = k > 0 ? x1 : x0;
        const mir = (a, b, lo, hi) => k > 0 ? [a, b, lo, hi] : [12 - b, 12 - a, lo, hi];
        wall(x0, z1, x1, z1, 3.4, R, th, MUD, [mir(2.2, 3.8, 0, 2.15), mir(6.6, 7.9, 1.05, 2.0)], { fy: F });
        box(k * 31, z1, 0.01, 0.01, R, R + 0.01, MUD, { hid: 1, nm: 1 });
        wall(x0, z0, x1, z0, 3.4, R, th, MUD, [mir(7.4, 8.8, 1.05, 2.0)], { fy: F });
        wall(inner, z0 + 0.2, inner, z1 - 0.2, 3.4, R, th, MUD, [[5.7, 7.3, 0, 2.15]], { fy: F });
        wall(outer, z0 + 0.2, outer, z1 - 0.2, 3.4, R, th, MUD, [[3.4, 5.0, 0, 2.15]], { fy: F });
        // 2층 창(총 쏘는 구멍)은 벽을 다시 뚫는 대신 위층 벽을 따로 → 아래 cutWin 이 처리
        cutWin(K, k * 28.4, z1, 0, 1.5, U + 1.0, U + 2.0); cutWin(K, inner, -9, 1, 1.5, U + 1.0, U + 2.0); cutWin(K, outer, -9.4, 1, 1.5, U + 1.0, U + 2.0);
        // 안: 1→2층 계단(북벽 따라 바깥쪽으로 오름), 2층→옥상 계단(남벽 따라)
        const sx = k > 0 ? 1 : -1, s0 = inner + sx * 1.6, s1 = inner + sx * 6.6, h1 = [Math.min(s0, s1), z0 + 0.2, Math.max(s0, s1), z0 + 1.6];
        ramp(h1[0], h1[1], h1[2], h1[3], sx > 0 ? "+x" : "-x", F, U, F, WD, 12, { col: "#a98a63" });
        slab(x0 + 0.2, z0 + 0.2, x1 - 0.2, z1 - 0.2, U - 0.25, U, WD, h1);
        const t0 = outer - sx * 1.6, t1 = outer - sx * 6.6, h2 = [Math.min(t0, t1), z1 - 1.6, Math.max(t0, t1), z1 - 0.2];
        ramp(h2[0], h2[1], h2[2], h2[3], sx > 0 ? "-x" : "+x", U, R, U, WD, 12, { col: "#a98a63" });
        slab(x0 + 0.2, z0 + 0.2, x1 - 0.2, z1 - 0.2, R - 0.3, R, MUD2, h2);
        for (const [a, b, c, d] of [[x0, z1, x1, z1], [inner, z0, inner, z1], [outer, z0, outer, z1]]) wall(a, b, c, d, R, R + 0.95, 0.32, MUD, []);
        wall(x0, z0, x1, z0, R, R + 0.95, 0.32, MUD, [mir(9.3, 10.9, 0, 2)], { fy: R });
        // 언덕에서 옥상으로 놓인 널판
        { const px = k > 0 ? x0 + 10.1 : x1 - 10.1; ramp(px - 0.75, -19.3, px + 0.75, z0 + 0.1, "+z", 8.05, R, 7.8, WD, 0, { thin: 0.14, col: "#9b7c55" }); }
        item("vigas", { x: k * 31, z: z1, w: 11, y: R - 0.55, n: 1 }); item("vigas", { x: k * 31, z: z0, w: 11, y: R - 0.55, n: -1 }); item("vigas1", { x: outer, z: -9, w: 8, y: R - 0.55, n: sx });
        crate(k * 34.6, -6.0, F, 0.95, 0.2); crate(k * 27.0, -10.0, U, 0.85, 0.1);
        item("rug", { x: k * 31, z: -8.6, y: F, rot: 0.1 * k }); item("jars", { x: k * 35.6, z: -12.6, y: F });
      }
      // ── 언덕에 묻힌 집(지붕이 언덕 높이): 지붕 구멍 + 무너져 든 모래
      { const x0 = k * 17 - 4.5, x1 = k * 17 + 4.5, z0 = -17.9, z1 = -10, F = 4, R = 8.05, th = 0.4;
        wall(x0, z1, x1, z1, 3.4, R, th, MUD2, [[3.6, 5.4, 0, 2.2]], { fy: F });
        wall(x0, z0, x0, z1 - 0.2, 3.4, R, th, MUD2, k > 0 ? [[5.0, 6.4, 1.05, 2.05]] : [[3.4, 4.9, 0, 2.15]], { fy: F });
        wall(x1, z0, x1, z1 - 0.2, 3.4, R, th, MUD2, k > 0 ? [[3.4, 4.9, 0, 2.15]] : [[5.0, 6.4, 1.05, 2.05]], { fy: F });
        const hx = k * 17 - k * 1.4, hole = [hx - 2.6, -16.6, hx + 2.6, -14.4];
        slab(x0 + 0.2, z0, x1 - 0.2, z1 - 0.2, R - 0.35, R, MUD2, hole);
        ramp(hole[0], hole[1], hole[2], hole[3], k > 0 ? "-x" : "+x", F, R - 0.3, F, "sand", 0);
        wall(x0, z1, x1, z1, R, R + 0.8, 0.3, MUD2, []);
        item("vigas", { x: k * 17, z: z1, w: 8, y: R - 0.6, n: 1 });
      }
      // ── 소금 창고(11×7.6): 넓은 문 둘 + 안쪽 소금 가마
      { const x0 = k * 18 - 5.5, x1 = k * 18 + 5.5, z0 = 4.7, z1 = 12.3, F = 4, R = 8.0, th = 0.3, inner = k > 0 ? x0 : x1, outer = k > 0 ? x1 : x0;
        wall(x0, z0, x1, z0, 3.4, R, th, "rubble", [k > 0 ? [6.4, 8.8, 0, 2.6] : [2.2, 4.6, 0, 2.6]], { fy: F });
        wall(x0, z1, x1, z1, 3.4, R, th, "rubble", [[2.0, 3.5, 1.15, 2.1], [7.5, 9.0, 1.15, 2.1]], { fy: F });
        wall(inner, z0 + 0.15, inner, z1 - 0.15, 3.4, R, th, "rubble", [[2.6, 5.0, 0, 2.6]], { fy: F });
        wall(outer, z0 + 0.15, outer, z1 - 0.15, 3.4, R, th, "rubble", [[3.0, 4.6, 1.15, 2.1]], { fy: F });
        slab(x0 - 0.35, z0 - 0.35, x1 + 0.35, z1 + 0.35, R, R + 0.18, "tin");
        item("salt", { x: k * 21.4, z: 10.4, y: F, sd: k }); box(k * 21.4, 10.6, 1.5, 1.1, F, F + 1.25, "sack");
        crate(k * 15.2, 11.2, F, 1.05, 0.15); crate(k * 16.4, 11.4, F, 0.8, -0.3); box(k * 18.4, 7.6, 1.1, 0.45, F, F + 1.1, "sack");
      }
      // ── 작은 집(7×8)
      { const x0 = k * 43.5 - 3.5, x1 = k * 43.5 + 3.5, z0 = 4.6, z1 = 12.6, F = 4, R = 7.2, th = 0.36, inner = k > 0 ? x0 : x1, outer = k > 0 ? x1 : x0;
        wall(x0, z0, x1, z0, 3.4, R, th, MUD, [[2.8, 4.2, 1.05, 2.0]], { fy: F }); wall(x0, z1, x1, z1, 3.4, R, th, MUD, [[2.8, 4.2, 1.05, 2.0]], { fy: F });
        wall(inner, z0 + 0.18, inner, z1 - 0.18, 3.4, R, th, MUD, [[2.9, 4.5, 0, 2.15]], { fy: F }); wall(outer, z0 + 0.18, outer, z1 - 0.18, 3.4, R, th, MUD, [[3.6, 5.2, 0, 2.15]], { fy: F });
        slab(x0 - 0.02, z0 - 0.02, x1 + 0.02, z1 + 0.02, R, R + 0.3, MUD2); wall(x0, z0, x1, z0, R + 0.3, R + 0.75, 0.28, MUD, []); wall(x0, z1, x1, z1, R + 0.3, R + 0.75, 0.28, MUD, []);
        item("vigas1", { x: inner, z: 8.6, w: 7, y: R - 0.35, n: -k }); item("jars", { x: k * 45.8, z: 11.6, y: F });
      }
      // ── 시작 자리 앞 담(처음부터 서로 안 보임)
      wall(k * 51, -17.8, k * 51, 19.8, 3.4, 7.2, 0.5, MUD, k ? [[4.8, 8.0, 0, 9], [16.5, 19.5, 0, 9], [30.6, 34.2, 0, 9]] : [], { fy: 4 });
      item("arch", { x: k * 51, z: 0.2, w: 3, y: 4 });
      // ── 시작 마당(12/27 BK '새맵이니 더 수준이 높았으면'): 뒤쪽 집들의 벽 + 짐 내리는 자리(낙타몰이꾼 쉼터·수레·대추야자 화단)
      for (const [z0, z1, h] of [[-17.8, -9.4, 7.5], [-9.4, -1.0, 9.1], [-1.0, 7.4, 7.0], [7.4, 13.4, 8.6], [13.4, 19.8, 7.3]]) box(k * (62.4 + (h > 8 ? 0.12 : 0)), (z0 + z1) / 2, 0.22, (z1 - z0) / 2, 3.2, h, MUD), box(k * 65.4, (z0 + z1) / 2, 2.8, (z1 - z0) / 2 - 0.02, 3.2, h - 0.75, MUD2);
      item("awning", { x: k * 60.3, z: -10.6, w: 4.2, d: 2.6, y: 6.7, dir: 1, c: 0 }); box(k * 60.9, -12.2, 0.55, 1.1, 4, 5.05, "sack"); crate(k * 60.9, -9.4, 4, 1.05, 0.15); crate(k * 60.8, -8.2, 4, 0.85, -0.25); item("jars", { x: k * 59.6, z: -13.6, y: 4 });
      box(k * 59.6, 12.6, 1.5, 1.5, 3.4, 4.5, ST); item("palm", { x: k * 59.6, z: 12.6, y: 4.5, s: 1, h: 7.6 }); cyl(k * 59.6, 12.6, 0.2, 4, 12, "none", { hid: 1 });
      item("cart", { x: k * 54.0, z: 9.4, y: 4, rot: -0.35 * k }); box(k * 54.0, 9.4, 1.25, 0.75, 4.35, 5.2, "planks", { rot: -0.35 * k, hid: 1 });
      crate(k * 52.4, -5.6, 4, 1.1, 0.1); crate(k * 52.3, -6.9, 4, 0.9, -0.15); crate(k * 52.4, -5.8, 5.1, 0.8, 0.4);
      // ── 언덕 위: 무너진 집(ㄱ 자 벽)과 돌무더기
      box(k * 46, -31.4, 2.6, 0.32, 7, 11.2, MUD2); box(k * 48.4, -29.2, 0.32, 1.9, 7, 10.4, MUD2); box(k * 43.6, -30.2, 0.32, 0.9, 7, 9.6, MUD2); box(k * 53.5, -24.6, 2.2, 0.35, 7, 9.9, ST); crate(k * 45.2, -30.4, duneGround(k * 45.2, -30.4), 1.0, 0.2);
      box(k * 24.5, -32.6, 2.3, 0.35, 7, 10.7, MUD2);
      // ── 골목 엄폐물
      box(k * 9, -4, 0.35, 2.3, 3.4, 5.15, MUD2); box(k * 8.2, 8.5, 0.35, 2.6, 3.4, 5.1, MUD2); box(k * 25.6, 0.6, 2.4, 0.32, 3.4, 5.05, MUD2); box(k * 38.6, 0.8, 0.35, 2.4, 3.4, 6.2, MUD);
      box(k * 34.4, 9.5, 2.0, 0.7, 4, 5.15, "sack"); crate(k * 29.0, 14.4, 4, 1.2, 0.2); crate(k * 30.3, 14.8, 4, 0.9, -0.2); crate(k * 29.4, 14.6, 5.2, 0.8, 0.5);
      crate(k * 22.6, -7.4, 4, 1.1, 0.12); box(k * 6.6, 15.4, 1.6, 0.35, 3.4, 5.1, MUD2); crate(k * 48.4, 1.6, 4, 1.1, 0.3);
      item("awning", { x: k * 25.3, z: 5.0, w: 3.2, d: 2.6, y: 6.6, dir: 0, c: 0 }); item("awning", { x: k * 9.6, z: 8.4, w: 3.4, d: 2.4, y: 6.7, dir: 1, c: 1 });
      item("cart", { x: k * 34.0, z: 3.6, y: 4, rot: 0.5 * k }); box(k * 34.0, 3.6, 1.25, 0.75, 4.35, 5.2, "planks", { rot: 0.5 * k, hid: 1 });
      // ── 언덕 위 엄폐물: 반쯤 묻힌 담·돌
      box(k * 8, -24.5, 2.2, 0.35, 7, 9.3, MUD2); box(k * 26, -25.5, 0.35, 2.4, 7, 9.5, MUD2); box(k * 33, -22.5, 1.6, 0.35, 7, 9.2, MUD2); crate(k * 19, -23, 8.1, 1.1, 0.3); box(k * 13.6, -29.5, 2.0, 0.35, 7, 9.7, MUD2); box(k * 38, -30, 1.8, 0.4, 7, 9.8, ST);
      item("palm", { x: k * 22.5, z: -31.5, y: 8.6, s: 1, h: 7.5 }); cyl(k * 22.5, -31.5, 0.2, 7, 15, "none", { hid: 1 });
      // 못 가는 언덕 위 볼거리: 모래에 묻힌 옛 담·야자(12/27 감독 '비어 보임')
      for (const [x, z, a, b, u] of [[5.5, -41, 1.9, 0.3, 1.9], [8.6, -42.6, 0.3, 1.9, 1.4], [16.5, -44, 2.4, 0.3, 2.3], [29, -41.5, 0.3, 2.2, 1.7], [31.4, -43.4, 2.1, 0.3, 2.4], [47, -42, 1.7, 0.3, 1.8]]) { const g = duneGround(k * x, z); box(k * x, z, a, b, g - 1, g + u, u > 2 ? ST : MUD2); }
      for (const [x, z, h] of [[2.6, -44.5, 8.2], [12.6, -40.6, 6.8], [25, -46, 8.6], [36.5, -41, 7.2], [44, -45.5, 8.0]]) item("palm", { x: k * x, z, y: duneGround(k * x, z), s: 1, h });
      for (const [x, z, h] of [[5.5, 48.5, 7.6], [13, 51, 8.4], [27, 48.2, 7], [41, 50.5, 8.2]]) item("palm", { x: k * x, z, y: duneGround(k * x, z), s: 1, h });   // 모래톱 너머(못 가는 곳)
      // ── 물길: 떠오르는 배 둘 + 갯바위 담
      boat(K, k * 27, 27.5, 0.12, 0.35 * k, 6.2, 2.0, k > 0 ? 0 : 1, duneGround); boat(K, k * 7.5, 30.2, 0.1, -0.5 * k, 4.6, 1.6, k > 0 ? 1 : 0, duneGround);
      box(k * 36, 28, 0.6, 2.1, -0.6, 1.35, ST); box(k * 21, 33, 1.9, 0.6, -0.6, 1.9, ST); crate(k * 32, 24, 0, 1.1, 0.4); box(k * 55, 29, 1.8, 0.6, -0.6, 1.4, ST);
      // ── 모래톱(남): 방파 말뚝 울타리
      box(k * 12, 42.5, 2.4, 0.22, 4, 6.4, WD); box(k * 30, 43, 2.6, 0.22, 4, 6.3, WD);
      item("nets", { x: k * 20, z: 43.6, y: 5.2, rot: 0.1 * k });
      item("palm", { x: k * 40.5, z: 16.6, y: 4, s: 2, h: 8 }); cyl(k * 40.5, 16.6, 0.2, 3, 11, "none", { hid: 1 });
      item("lamp", { x: k * 12.0, z: 1.2, y: 4 }); cyl(k * 12, 1.2, 0.09, 3.4, 7.2, "none", { hid: 1 });
    }
    // ── 가운데: 물탱크 망루(8m 단 + 널다리 둘), 우물, 굴, 물길 다리
    { const g = duneGround(0, -46); box(0, -46, 4.6, 4.0, g - 2, g + 4.2, MUD); item("dome", { x: 0, z: -46, y: g + 4.2, r: 3.7 }); for (const k of [-1, 1]) { box(k * 7.4, -45.4, 2.8, 2.6, g - 2, g + 2.8, MUD2); item("dome", { x: k * 7.4, z: -45.4, y: g + 2.8, r: 1.9 }); } }   // 못 가는 언덕 위 둥근 지붕 곳간(멀리서 보는 표지)
    for (const a of [-1, 1]) for (const b of [-1, 1]) box(a * 3.1, -14 + b * 3.1, 0.24, 0.24, 3.4, 8, WD);
    slab(-3.6, -17.8, 3.6, -10.4, 7.75, 8, WD, null);
    cyl(0, -15.6, 1.75, 8.5, 11.4, "tank", { tag: "wood" }); box(0, -15.6, 1.5, 1.5, 8, 8.5, WD);
    for (const k of [-1, 1]) { slab(k > 0 ? 3.6 : -12.4, -14.0, k > 0 ? 12.4 : -3.6, -12.2, 7.86, 8.02, WD, null, { col: "#9b7c55" }); box(k * 3.5, -11.2, 0.08, 0.8, 8, 8.95, WD); }
    box(0, -10.5, 3.5, 0.08, 8, 8.95, WD);
    slab(-1.75, 5, 1.75, 20.6, 3.62, 4.02, "cobble", null, { col: "#cbb795" });
    for (const k of [-1, 1]) { box(k * 1.55, 11.3, 0.5, 9.3, -0.6, 3.62, ST); box(k * 1.72, 3.5, 0.22, 1.72, 3, 4.95, ST); }
    box(0, 1.75, 1.95, 0.5, -0.6, 4.95, ST); box(0, 5.25, 1.95, 0.25, 3.7, 4.95, ST);
    item("wellroof", { x: 0, z: 3.5, y: 4 }); for (const k of [-1, 1]) box(k * 1.72, 3.5, 0.09, 0.09, 4.9, 7.0, WD);
    slab(-1.3, 20.6, 1.3, 43, 3.78, 4.02, WD, null, { col: "#9b7c55" });
    for (const k of [-1, 1]) { for (let i = 0; i < 4; i++) box(k * 1.15, 23.5 + i * 4.6, 0.14, 0.14, -0.6, 4.95, WD); box(k * 1.28, 31, 0.05, 10, 4.82, 4.94, WD); }
    ramp(-1.3, 42.2, 1.3, 44.4, "+z", 4.02, 5.2, 3.6, WD, 0, { thin: 0.14, col: "#9b7c55" });
    item("bucket", { x: 0, z: 3.5, y: 6 });
    // 골목 위 그늘 천·깃줄·빨래: 총알은 지나감(보이는 것만)
    for (const k of [-1, 1]) {
      item("sail", { p: [[k * 33.0, 8.7, -4.3], [k * 36.8, 8.5, -4.3], [k * 43.6, 7.35, 4.6], [k * 40.4, 7.35, 4.6]], sag: 0.7, col: "#d8bf92", col2: "#b9674a" });
      item("sail", { p: [[k * 25.3, 9.12, -4.3], [k * 28.9, 9.2, -4.3], [k * 23.2, 7.95, 4.4], [k * 19.4, 7.95, 4.4]], sag: 0.8, col: "#e6d8b8", col2: k > 0 ? "#6f9490" : "#c08a4a" });
      item("flags", { a: [k * 25.2, 10.5, -7.5], b: [k * 1.5, 11.0, -14.75], n: 24, sag: 0.9 });
      item("laundry", { a: [k * 26.0, 11.9, -5.4], b: [k * 26.0, 11.9, -12.6], y: 9.85 });
      item("jars", { x: k * 26.2, z: -3.7, y: 4 }); item("jars", { x: k * 41.2, z: 13.4, y: 4 }); item("jars", { x: k * 12.8, z: -9.2, y: 4 }); item("jars", { x: k * 49.8, z: -12, y: 4 });
      item("baskets", { x: k * 24.6, z: 6.4, y: 4 }); item("baskets", { x: k * 9.4, z: -2.6, y: 4 }); item("baskets", { x: k * 36.0, z: -3.8, y: 4 }); item("ladder", { x: k * 11.95, z: 11.0, y: 4, h: 3.9, n: -k });
    }
  }
  // 벽에 창 구멍을 나중에 뚫음: 그 자리에 걸친 벽 조각들을 구멍을 뺀 네 조각으로 쪼갬
  function cutWin(K, x, z, ax, w, y0, y1) {
    const cs = K.world.colliders, p = ax ? z : x, a = p - w / 2, b = p + w / 2; let src = null;
    for (let i = cs.length - 1; i >= 0; i--) {
      const c = cs[i]; if (c.t !== "box" || c.rot || c.rp || !c.m || c.hid || (ax ? c.hw > 0.4 || Math.abs(c.x - x) > 0.05 : c.hd > 0.4 || Math.abs(c.z - z) > 0.05)) continue;
      const lo = ax ? c.z - c.hd : c.x - c.hw, hi = ax ? c.z + c.hd : c.x + c.hw; if (hi <= a + 0.01 || lo >= b - 0.01 || c.y1 <= y0 + 0.01 || c.y0 >= y1 - 0.01) continue;
      cs.splice(i, 1); src = c;
      const put = (s, e, l, u, q) => { if (e - s < 0.02 || u - l < 0.02) return; K.box(ax ? c.x : (s + e) / 2, ax ? (s + e) / 2 : c.z, ax ? c.hw : (e - s) / 2, ax ? (e - s) / 2 : c.hd, l, u, c.m, Object.assign({ col: c.col, hy0: c.hy0 != null ? c.hy0 : c.y0 }, c.sl ? { sl: 1 } : null, q)); };
      put(lo, a, c.y0, c.y1); put(b, hi, c.y0, c.y1); const s = Math.max(lo, a), e = Math.min(hi, b); put(s, e, c.y0, y0); put(s, e, y1, c.y1, { sl: 1 });
    }
    if (!src) throw new Error("cutWin: 벽 없음 " + x + "," + z);
    K.item("window", { x: ax ? src.x : p, z: ax ? p : src.z, ax, w, y0, y1, th: 2 * (ax ? src.hw : src.hd), m: src.m });
  }
  function boat(K, x, z, y, rot, len, wid, kind, gnd) {   // 나무 배: 물이 0.35m 넘게 차면 떠오름. 위에 올라설 수 있음. gnd = 땅 높이 함수: 배 밑이 가장 낮은 땅보다 조금 묻히게 앉힘(12/27 감독: 떠 보이던 것)
    if (gnd) { const c = Math.cos(rot), s = Math.sin(rot); y = 9; for (const t of [-0.3, 0, 0.3]) for (const u of [-0.3, 0.3]) y = Math.min(y, gnd(x + c * len * t + s * wid * u, z - s * len * t + c * wid * u)); y -= 0.05; }
    const c = K.box(x, z, len / 2, wid / 2, y - 0.1, y + 0.62, "boat", { rot, hid: 1, tag: "wood" });
    c.sh = [shapeBox(x, z, len / 2 * 0.86, wid / 2, rot, y, y + 0.62)];
    K.float(c, y, 0.35); const it = K.item("boat", { x, z, y, rot, len, wid, kind }); it.c = K.world.colliders.length - 1; return c;
  }

  // ───────── 결투장 모드(12/19: 1대1·2대2 라운드제, 느티나무 마당·학교 옥상·목욕탕) ─────────
  function createDuelMatch(seed, mode, opts = {}) {
    const dmId = resolveDuelMap(seed, opts.dmap, mode), dm = DUEL_MAPS[dmId];
    const world = TIDE_DEFS[dmId] ? buildTide(dmId, seed) : dmId === "roof" ? buildRoof(seed) : dmId === "bath" ? buildBath(seed) : buildTown(seed, true);
    const R = rng(seed * 31 + 7);
    const teamSize = MODES[mode], totalN = teamSize * 2;
    const st = {
      rule: "", zk: 1, seed, world, time: 0, fighters: [], pickups: [], grenades: [], arrows: [], smokes: [], events: [], R,
      over: false, winner: null, aliveCount: totalN, zone: null, botsOn: opts.botsOn !== false, nextPickupId: 1,
      mode, teamSize, teamMode: true, teamsLeft: 2, winTeam: null, teamPlace: {}, map: dmId === "square" ? "town" : dmId, vehicles: [],
      duel: { map: dmId, round: 1, stage: "prep", t: duelRule(world).PREP, rt: 0, score: [0, 0], side: 0, lastWin: -1, lastReason: "", rounds: [] },
    };
    const names = BOT_NAMES.slice().sort(() => R() - 0.5).slice(0, totalN - 1);
    st.fighters.push(newFighter(0, opts.playerName || "나", false));
    names.forEach((n, i) => { const f = newFighter(i + 1, n, true); f.ai = newAI(R); st.fighters.push(f); });
    if (opts.humans && opts.humans.length) opts.humans.slice(0, totalN).forEach((n, i) => { const f = st.fighters[i]; f.name = String(n || f.name).replace(/[<>&"'`]/g, "").slice(0, 12) || f.name; if (i > 0) { f.isBot = false; f.ai = null; } });
    if (opts.touch) opts.touch.slice(0, totalN).forEach((t, i) => { const f = st.fighters[i]; if (f && !f.isBot && t) f.rcMul = RC_TOUCH; });
    st.fighters.forEach((f, i) => { f.team = Math.floor(i / teamSize); });
    const RL = rng(seed * 53 + 11);
    st.fighters.forEach((f, i) => { f.duelLo = parseLoadout(!f.isBot && opts.loadout ? opts.loadout[i] : null, RL); });
    st.zone = { phase: 0, stage: "wait", t: DUEL.SHRINK_AT, x: dm.cx, z: dm.cz, r: dm.r0, fx: dm.cx, fz: dm.cz, fr: dm.r0, tx: dm.cx, tz: dm.cz, tr: dm.r1, dps: DUEL.DPS };
    st.pick0 = st.nextPickupId;
    duelSetupRound(st);
    return st;
  }
  // ───────── 사격장(12/26 BK '사격장 퀄리티를 현재 에잇섬 수준을 고려해서') ─────────
  // 새 그림판을 따로 만들지 않고 진짜 섬 위에 지음(같은 땅·풀·바다·총·맞는 판정). 섬 가운데 쪽 사대에서 바다 쪽으로 쏨.
  // 자리 좌표: d = 사대에서 앞으로 몇 m, s = 오른쪽으로 몇 m. 허수아비 7개 = fighters 1~7(진짜 사람과 같은 맞는 판정·피해).
  const RANGE = {
    SEED: 5, ANG: 1.72, D0: 66, HW: 15, LEN: 118, BACK: 12,
    DUMMY: [   // d 거리, s 옆, mv = 줄을 타고 옆으로 오감(폭 m, 빠르기 m/s)
      { d: 12, s: -4.5 }, { d: 20, s: 3.4 }, { d: 32, s: -1.5, mv: 4.5, sp: 2.2 }, { d: 45, s: 5.5 },
      { d: 62, s: -4, mv: 6, sp: 3.6 }, { d: 82, s: 2.5 }, { d: 106, s: -2.5 }],
    UP: 2.4,               // 쓰러진 허수아비가 다시 서는 데(초)
    JAR_UP: 4,
    // 도전: 45초 동안 정해진 차례로 서는 허수아비 20개(누구에게나 같은 차례 → 외워서 줄이는 것도 실력)
    RUN: { T: 45, READY: 3,
      SEQ: [[0, 0, 3.2], [1.6, 1, 3.2], [3.4, 2, 4], [5.8, 0, 2.6], [6.6, 3, 3.4], [9, 1, 2.6], [10.2, 4, 4.4], [13, 2, 3.4], [14.2, 0, 2.2], [16.4, 5, 4.4], [18, 3, 3], [20.4, 1, 2.2], [21.4, 4, 4], [24, 2, 3], [25.6, 6, 5], [28.6, 0, 2], [29.6, 3, 2.8], [32.2, 5, 4], [34, 1, 2.2], [36.4, 4, 4]] },
  };
  RANGE.GUNS = ["pistol", "revolver", "smg", "shotgun", "carbine", "rifle", "battle", "lmg", "marksman", "sniper", "bow", "autopistol", "twin", "oar"];
  function rangeSite(rot) {
    const a = rot + RANGE.ANG, ux = Math.cos(a), uz = Math.sin(a);
    return { x: ux * RANGE.D0, z: uz * RANGE.D0, ux, uz, rx: -uz, rz: ux, yaw: Math.atan2(-ux, -uz), things: [] };
  }
  function rgAt(g, d, s) { return [g.x + g.ux * d + g.rx * s, g.z + g.uz * d + g.rz * s]; }
  function rgDS(g, x, z) { const dx = x - g.x, dz = z - g.z; return [dx * g.ux + dz * g.uz, dx * g.rx + dz * g.rz]; }
  function inRange(world, x, z, pad) { const [d, s] = rgDS(world.range, x, z); return d > -RANGE.BACK - pad && d < RANGE.LEN + 14 + pad && Math.abs(s) < RANGE.HW + pad; }
  // 땅: 사대는 평평하고 조금 높게, 앞으로 완만히 낮아져 모래밭·얕은 바다로. 옆은 원래 언덕과 부드럽게 이어짐
  function rangeH(d) { return d < 3 ? 6.2 : d < 96 ? lerp(6.2, 1.5, smooth(3, 96, d) * 0.55 + (d - 3) / 93 * 0.45) : lerp(1.5, -2.6, smooth(96, 136, d)); }
  function rangeGround(world, nz) {
    const g = world.range, H = world.H, M = rgAt(g, 55, 0);
    eachCell(world, M[0], M[1], 110, (k, x, z) => {
      const [d, s] = rgDS(g, x, z);
      const e = Math.max(Math.abs(s) - RANGE.HW, -RANGE.BACK - d, d - RANGE.LEN - 18);
      if (e > 16) return;
      const w = smooth(16, 0, e), far = smooth(6, 24, d);
      H[k] = lerp(H[k], rangeH(d) + (nz.n2(x * 0.07, z * 0.07) * 0.34 + nz.n2(x * 0.021, z * 0.021) * 0.5) * far, w);
    });
  }
  function rangeBuild(world) {
    const g = world.range, T = g.things, yaw = g.yaw, h = (d, s) => { const p = rgAt(g, d, s); return heightAt(world, p[0], p[1]); };
    const put = (k, d, s, o) => { const p = rgAt(g, d, s), t = Object.assign({ k, d, s, x: p[0], z: p[1], y: h(d, s) }, o); t.id = T.length; T.push(t); return t; };
    const bx = (d, s, hs, hd, y0, y1, tag) => { const p = rgAt(g, d, s); return addBox(world, p[0], p[1], hs, hd, yaw, y0, y1, tag); };   // hs = 옆 반폭, hd = 앞뒤 반폭
    // 사대: 지붕 있는 나무 정자(기둥 여섯) + 총 놓는 긴 탁자 + 뒤쪽 벽
    const G0 = h(0, 0);
    g.G = G0;
    put("shed", -1.2, 0, { hw: 7.4, hd: 3.2, h: 3.1 });
    for (const s of [-7.1, 0, 7.1]) for (const d of [-4.1, 1.7]) { if (!s && d > 0) continue; const p = rgAt(g, d, s); addCyl(world, p[0], p[1], 0.13, G0 - 0.4, G0 + 3.1, "wood"); }
    { const c = bx(-1.2, 0, 7.9, 3.7, G0 + 3.1, G0 + 3.5, "wood"); c.nm = 1; c.rf = 1; c.nb = 1; }
    bx(-4.3, 0, 7.2, 0.07, G0 - 0.3, G0 + 1.15, "wood");
    // 탁자(앞): 가슴 아래 높이. 총 열두 자루와 활·노가 놓임
    put("table", 0.9, 0, { hw: 5.6, hd: 0.42, h: 0.92 });
    { const c = bx(0.9, 0, 5.6, 0.42, G0 - 0.2, G0 + 0.92, "wood"); c.vo = 0; }
    // 낱알 맞히기 판(탄착판): 총알이 모이는 모양을 보는 널판
    { const d = 18, s = -10.5, y = h(d, s); put("board", d, s, { w: 3.2, h: 2.4 }); const c = bx(d, s, 1.6, 0.06, y + 0.35, y + 2.75, "wood"); c.rg = { k: "board" };
      for (const q of [-1.5, 1.5]) { const p = rgAt(g, d + 0.1, s + q); addCyl(world, p[0], p[1], 0.07, y - 0.4, y + 2.9, "wood"); } }
    // 징: 쏘면 도전 시작
    { const d = 14, s = 10.2, y = h(d, s); const t = put("gong", d, s, { r: 0.42 }); const c = bx(d, s, 0.36, 0.05, y + 1.18, y + 1.92, "metal"); c.rg = { k: "gong", t: t.id }; c.nm = 1;
      for (const q of [-0.75, 0.75]) { const p = rgAt(g, d, s + q); addCyl(world, p[0], p[1], 0.07, y - 0.4, y + 2.25, "wood"); } }
    // 돌담 위 장독: 맞으면 깨지고 잠시 뒤 다시 놓임
    { const d = 26, s = 10, y = h(d, s); put("wall", d, s, { hw: 3.1, hd: 0.34, h: 0.78 }); bx(d, s, 3.1, 0.34, y - 0.5, y + 0.78, "stone");
      for (let i = 0; i < 6; i++) { const q = s - 2.5 + i, r = i % 2 ? 0.19 : 0.25, hh = i % 2 ? 0.4 : 0.54, p = rgAt(g, d, q), t = put("jar", d, q, { r, h: hh, up: 1, t: 0 }); t.y = y + 0.78; const c = addCyl(world, p[0], p[1], r, t.y, t.y + hh, "stone"); c.rg = { k: "jar", t: t.id }; c.nm = 1; } }
    // 쇠판 다섯: 틀에 매달려 맞으면 '땅' 하고 흔들림(갈수록 작음)
    { const d = 50, s = -9.5, y = h(d, s); put("frame", d, s, { hw: 2.9, h: 2.1 });
      for (const q of [-2.9, 2.9]) { const p = rgAt(g, d, s + q); addCyl(world, p[0], p[1], 0.08, y - 0.5, y + 2.15, "wood"); }
      [0.24, 0.2, 0.165, 0.13, 0.1].forEach((r, i) => { const q = s - 2.2 + i * 1.1, t = put("plate", d, q, { r, cy: 1.25 }); t.y = y; const c = bx(d, q, r, 0.012, y + 1.25 - r, y + 1.25 + r, "metal"); c.rg = { k: "plate", t: t.id }; c.nm = 1; }); }
    // 바다 위 부표 둘(저격총 거리): 물결에 흔들리지만 맞는 자리는 제자리
    for (const [d, s] of [[142, -7], [168, 9]]) { const p = rgAt(g, d, s), t = put("buoy", d, s, { r: 0.42, h: 1.1 }); t.y = 0; const c = addCyl(world, p[0], p[1], 0.42, -0.4, 1.1, "metal"); c.rg = { k: "buoy", t: t.id }; }
    for (const q of [10, 20, 30, 50, 75, 100]) put("sign", q, -13.4, { m: q });
    // 허수아비 앞 모래주머니(수류탄 연습 자리)·쏘는 길 양옆 말뚝 줄
    for (const s of [-13.8, 13.8]) for (let d = 6; d <= 90; d += 7) put("stake", d, s, {});
  }
  function createRangeMatch(opts) {
    const world = buildWorld(RANGE.SEED, true), g = world.range, R = rng(RANGE.SEED * 31 + 7);
    const st = { rule: "", zk: 1, seed: RANGE.SEED, world, time: 0, fighters: [], pickups: [], grenades: [], arrows: [], smokes: [], events: [], R, over: false, winner: null, aliveCount: 1, zone: null, botsOn: false, nextPickupId: 1,
      mode: "range", teamSize: 1, teamMode: false, teamsLeft: 1, winTeam: null, teamPlace: {}, vehicles: [],
      range: { shots: 0, hits: 0, heads: 0, downs: 0, last: null, run: null, best: null } };
    const f = newFighter(0, opts.playerName || "나", false); st.fighters.push(f);
    if (opts.touch && opts.touch[0]) f.rcMul = RC_TOUCH;
    const p = rgAt(g, -1.4, 0); f.x = p[0]; f.z = p[1]; f.y = heightAt(world, p[0], p[1]); f.yaw = f.input.yaw = g.yaw; f.onGround = true; f.fallT = 0;
    f.slots = [{ w: "rifle", tier: 0, mag: WEAPONS.rifle.mag }, { w: "pistol", tier: 0, mag: WEAPONS.pistol.mag }]; f.cur = 0;
    f.frags = 2; f.smokes = 1; f.flashes = 1; f.ammo.arrow = ARROW.max;
    RANGE.DUMMY.forEach((m, i) => { const q = newFighter(i + 1, "허수아비 " + m.d + "m", true); q.dummy = { d: m.d, s: m.s, mv: m.mv || 0, sp: m.sp || 0, ph: i * 1.7, t: 0, up: 0 }; st.fighters.push(q); dummySet(st, q, true); });
    st.zone = { phase: 0, stage: "done", t: 0, x: 0, z: 0, r: 9999, fx: 0, fz: 0, fr: 9999, tx: 0, tz: 0, tr: 9999, dps: 0 };
    // 탁자 위 총 여덟(집어도 그대로 남음)
    RANGE.GUNS.forEach((w, i) => { const q = rgAt(g, 0.9, -5.2 + i * 0.8); st.pickups.push({ id: st.nextPickupId++, kind: "weapon", w, tier: 0, x: q[0], z: q[1], y: g.G + 0.92, yaw: g.yaw, taken: false, bench: 1 }); });
    st.pick0 = st.nextPickupId;
    return st;
  }
  function dummySet(st, q, up) {
    const g = st.world.range, m = q.dummy, p = rgAt(g, m.d, m.s + (m.mv ? Math.sin(m.ph) * m.mv : 0));
    q.x = p[0]; q.z = p[1]; q.y = heightAt(st.world, p[0], p[1]); q.yaw = Math.atan2(-(g.x - q.x), -(g.z - q.z)); q.onGround = true;
    if (up) { q.alive = true; q.hp = 100; q.armor = 0; q.hitLog = null; q.killInfo = null; m.up = st.time; }
    else { q.alive = false; q.deathT = st.time; q.hp = 0; }
  }
  function rangeTake(st, f, p) {
    if (p.kind !== "weapon") return false;
    const s = slotOf(p.w); if (f.slots[s] && f.slots[s].w === p.w) { f.cur = s; return false; }
    f.slots[s] = { w: p.w, tier: 0, mag: WEAPONS[p.w].mag }; f.cur = s; f.reloadT = 0; f.fireCd = 0.35; f.rcK = 0;
    st.events.push({ type: "pickup", f: f.id, p }); return true;
  }
  function rangeCount(st, f) { const rg = st.range; if (rg.hs !== f.shotsFired) { rg.hs = f.shotsFired; rg.hits++; } }   // 산탄 여러 알이 맞아도 한 발
  // 이 총으로 이 거리에서 몇 발이면 쓰러지나(조끼 없는 상대). 산탄은 멈춰서 조준했을 때 퍼지는 알 가운데 실제로 맞는 만큼(정해진 난수 1,500알의 평균)
  const pelMemo = {};
  function pelletDmg(w, d, part) {
    const key = w + d + part; if (pelMemo[key] != null) return pelMemo[key];
    const def = WEAPONS[w], h = part === "head" ? 1.62 : part === "leg" ? 0.35 : 1.15, c = { x: 0, y: 0, z: -d, yaw: 0, lean: 0, veh: -1 }, f = { yaw: 0, pitch: Math.atan2(h - 1.62, d) };
    let q = 12345, sum = 0; const R = () => (q = (q * 1103515245 + 12345) % 2147483648) / 2147483648, n = 1500;
    for (let i = 0; i < n; i++) { const a = aimDir(f, def.adsSpread, R), r = rayBody(c, 0, 1.62, 0, a[0], a[1], a[2], def.range * RANGE_X); if (r) sum += def.dmg * fallMul(def, r.t) * (r.head ? def.head : r.leg ? LEG_MUL : 1); }
    return pelMemo[key] = sum / n * def.pellets;
  }
  function shotsToDrop(w, d, part) { const def = WEAPONS[w], one = def.pellets ? pelletDmg(w, d, part) : def.dmg * fallMul(def, d) * (part === "head" ? def.head : part === "leg" ? LEG_MUL : 1); return one > 0.5 ? Math.max(1, Math.ceil(100 / one - 1e-6)) : 999; }
  function rangeShot(st, f, c, r, def) {
    rangeCount(st, f);
    const k = c.rg.k, t = c.rg.t != null ? st.world.range.things[c.rg.t] : null, e = { type: "rgHit", k, id: t ? t.id : -1, x: r.x, y: r.y, z: r.z, w: def.id, d: Math.hypot(r.x - f.x, r.z - f.z) };
    if (k === "jar") { if (!t.up) return; t.up = 0; t.t = st.time; c.sh = []; }
    else if (k === "gong") { if (st.time - (t.t || -9) < 0.5) return; t.t = st.time; rangeRun(st); }
    else if (t) { if (st.time - (t.t || -9) < 0.05) return; t.t = st.time; t.hit = (r.x - t.x) * st.world.range.rx + (r.z - t.z) * st.world.range.rz; }
    st.events.push(e);
  }
  function rangeBoom(st, g) {
    for (const c of st.world.colliders) { if (!c.rg || c.rg.k !== "jar") continue; const t = st.world.range.things[c.rg.t]; if (t.up && Math.hypot(t.x - g.x, t.y - g.y, t.z - g.z) < 4.5) { t.up = 0; t.t = st.time; c.sh = []; st.events.push({ type: "rgHit", k: "jar", id: t.id, x: t.x, y: t.y + 0.2, z: t.z, w: "frag", d: 0 }); } }
  }
  function rangeDown(st, att, tgt, opt, hits, heads, dist) {
    st.aliveCount = 1; st.teamsLeft = 1; tgt.placement = 0;
    const rg = st.range, run = rg.run; rg.downs++;
    if (run && run.stage === "go") {
      const head = !!opt.head, quick = clamp(1 - (st.time - tgt.dummy.up) / 2.5, 0, 1);
      const pt = 100 + Math.round(dist * 1.5) + (head ? 60 : 0) + Math.round(quick * 40);
      run.n++; if (head) run.heads++; run.score += pt;
      st.events.push({ type: "rgPoint", pt, head, tgt: tgt.id, x: tgt.x, y: tgt.y + 1.5, z: tgt.z });
    }
  }
  function rangeRun(st) {   // 도전 시작·그만두기(징을 쏘거나 단추)
    const rg = st.range;
    if (rg.run && rg.run.stage !== "done") { rg.run = null; st.events.push({ type: "rgRun", stage: "stop" }); for (const q of st.fighters) if (q.dummy) dummySet(st, q, true); return; }
    rg.run = { stage: "ready", t: RANGE.RUN.READY, n: 0, of: RANGE.RUN.SEQ.length, heads: 0, score: 0, shots0: 0, hits0: 0, i: 0, down: {} };
    for (const q of st.fighters) if (q.dummy) { dummySet(st, q, false); }
    for (const s of st.fighters[0].slots) if (s && WEAPONS[s.w].mag) s.mag = WEAPONS[s.w].mag;   // 누구나 탄창이 가득 찬 채로 시작
    st.fighters[0].reloadT = 0;
    st.events.push({ type: "rgRun", stage: "ready" });
  }
  function stepRange(st, dt) {
    const rg = st.range, w = st.world, g = w.range, me = st.fighters[0], run = rg.run;
    // 탄은 늘 가득, 수류탄은 3초마다 하나
    me.ammo.light = me.ammo.heavy = 240; me.ammo.shell = 40; me.ammo.arrow = ARROW.max; me.hp = 100;
    if (me.frags < 2 || me.smokes < 1 || me.flashes < 1) { rg.nadeT = (rg.nadeT || 0) + dt; if (rg.nadeT > 3) { rg.nadeT = 0; if (me.frags < 2) me.frags++; else if (me.smokes < 1) me.smokes++; else me.flashes++; } }
    // 연습장 밖으로는 못 나감(부드럽게 막음)
    { const [d, s] = rgDS(g, me.x, me.z), d2 = clamp(d, -RANGE.BACK + 1, RANGE.LEN - 4), s2 = clamp(s, -RANGE.HW, RANGE.HW); if (d2 !== d || s2 !== s) { const p = rgAt(g, d2, s2); me.x = p[0]; me.z = p[1]; me.vx = me.vz = 0; if (st.time - (rg.edgeT || -9) > 4) { rg.edgeT = st.time; st.events.push({ type: "rgEdge" }); } } }
    for (const q of st.fighters) {
      const m = q.dummy; if (!m) continue;
      if (q.alive && m.mv) { m.ph += dt * m.sp / m.mv; const p = rgAt(g, m.d, m.s + Math.sin(m.ph) * m.mv); q.vx = (p[0] - q.x) / dt; q.vz = (p[1] - q.z) / dt; q.x = p[0]; q.z = p[1]; q.y = heightAt(w, p[0], p[1]); }
      if (!q.alive && !run && st.time - q.deathT > RANGE.UP) { dummySet(st, q, true); st.events.push({ type: "rgUp", id: q.id }); }
      if (run && run.stage === "go" && q.alive && st.time - run.t0 > m.til) { dummySet(st, q, false); st.events.push({ type: "rgMiss", id: q.id }); }
    }
    for (const c of w.colliders) if (c.rg && c.rg.k === "jar") { const t = g.things[c.rg.t]; if (!t.up && st.time - t.t > RANGE.JAR_UP) { t.up = 1; t.t = st.time; c.sh = null; } }
    if (!run) return;
    if (run.stage === "ready") { run.t -= dt; if (run.t <= 0) { run.stage = "go"; run.t0 = st.time; run.t = RANGE.RUN.T; run.shots0 = me.shotsFired; run.hits0 = me.shotsHit; st.events.push({ type: "rgRun", stage: "go" }); } return; }
    if (run.stage === "go") {
      const t = st.time - run.t0; run.t = Math.max(0, RANGE.RUN.T - t);
      while (run.i < RANGE.RUN.SEQ.length && RANGE.RUN.SEQ[run.i][0] <= t) { const [, k, dur] = RANGE.RUN.SEQ[run.i++], q = st.fighters[k + 1]; dummySet(st, q, true); q.dummy.til = t + dur; st.events.push({ type: "rgUp", id: q.id }); }
      const left = run.i >= RANGE.RUN.SEQ.length && !st.fighters.some(q => q.dummy && q.alive);
      if (run.t <= 0 || left) {
        run.stage = "done"; run.time = t; run.shots = me.shotsFired - run.shots0; run.hits = me.shotsHit - run.hits0;
        run.acc = run.shots ? Math.min(1, run.hits / run.shots) : 0; run.score += Math.round(run.acc * 500); run.t = 0;
        st.events.push({ type: "rgRun", stage: "done", score: run.score, n: run.n, of: run.of, heads: run.heads, acc: run.acc });
        rg.run = null; rg.lastRun = run;
      }
    }
  }

  function duelRule(w) { return w.tide ? TIDE : DUEL; }
  function duelMapOf(st) { return DUEL_MAPS[st && st.duel && st.duel.map] || DUEL_MAPS.square; }
  function duelSetupRound(st) {
    const d = st.duel, dm = duelMapOf(st), w = st.world, z = st.zone;
    st.grenades.length = 0; st.arrows.length = 0; st.smokes.length = 0; st.pickups.length = 0;
    z.phase = 0; z.stage = "wait"; z.t = DUEL.SHRINK_AT;
    z.x = z.fx = z.tx = dm.cx; z.z = z.fz = z.tz = dm.cz;
    z.r = z.fr = dm.r0; z.tr = dm.r1; z.dps = DUEL.DPS;
    const sp = st.teamSize === 4 ? dm.sp4 : st.teamSize === 2 ? dm.sp2 : dm.sp1, RU = duelRule(w);
    if (w.tide) { setSea(w, tideLevel(dm, 0)); z.stage = "tide"; }
    resetDoors(w);
    st.fighters.forEach((f, i) => {
      const sIdx = f.team ^ d.side, pt = sp[sIdx][i % st.teamSize];
      f.x = pt[0]; f.z = pt[1]; f.y = groundAt(w, f.x, f.z, dm.g + 1.5);
      f.vx = f.vy = f.vz = 0; f.onGround = true; f.fallT = 0;
      f.crouch = false; f.sprint = false; f.ads = false; f.lean = 0; f.moveSpd = 0; f.quiet = false; f.wind = 0; f.runT = 0; f.landT = 0;
      f.yaw = Math.atan2(-(dm.cx - f.x), -(dm.cz - f.z)); f.pitch = 0;
      f.hp = 100; f.armor = DUEL.ARMOR; f.alive = true; f.downed = false; f.revivedOnce = true;
      f.reviveT = 0; f.revBy = -1; f.reviving = -1; f.downBy = null; f.downT = 0;
      f.reloadT = 0; f.fireCd = 0; f.healT = 0; f.throwCd = 0; f.slowT = 0; f.outT = 0; f.hurtT = -9; f.swim = false; f.swimT = 0;
      f.rcK = 0; f.rcT = 0; f.bloom = 0; f.killedBy = null; f.killInfo = null; f.hitLog = null;
      f.prevFire = false; f.prevJump = false; f.prevUse = false; f.veh = -1; f.seat = -1;
      f.slots = [null, null]; f.ammo = { light: 240, heavy: 240, shell: 40, arrow: ARROW.max };
      const lo = f.duelLo || { p: "rifle", s: "pistol" };
      for (const wid of [lo.p, lo.s]) { const def = WEAPONS[wid]; f.slots[slotOf(wid)] = { w: wid, tier: 1, mag: def.mag }; }
      f.cur = 0; f.frags = 1; f.smokes = 1; f.flashes = 1; f.blindT = 0; f.swT = 0; f.drawT = 0; f.bandages = 0; f.healUsed = true;
      f.input = blankInput(); f.input.yaw = f.yaw; f.input.pitch = 0;
      if (f.ai) {
        const a = f.ai;
        a.state = "duel"; a.target = null; a.seeT = 0; a.lostT = 0; a.threat = null; a.threatT = -9;
        a.heard = null; a.lastSeen = null; a.peek = null; a.covGo = null; a.goal = null; a.goalT = 0;
        a.duelPt = null; a.duelT = 0; a.stuckT = 0; a.lx = f.x; a.lz = f.z; a.detourT = 0; a.stuckN = 0;
        a.idleT = 0; a.ignore = null; a.nav = a.navD = null; a.lane = null; a.laneK = 0; a.been = null; a.yaw = f.yaw; a.pitch = 0; a.burstT = 0; a.pauseT = 0;
      }
    });
    st.aliveCount = st.fighters.length; st.teamsLeft = 2; st.teamPlace = {};
    d.stage = "prep"; d.t = RU.PREP; d.rt = 0;
    st.events.push({ type: "duelPrep", round: d.round, score: d.score.slice(), side: d.side, t: RU.PREP });
  }
  function duelFinishRound(st, winTeam, reason) {
    const d = st.duel;
    if (d.stage !== "fight") return;
    if (winTeam === 0 || winTeam === 1) d.score[winTeam]++;
    d.lastWin = winTeam; d.lastReason = reason;
    d.rounds.push({ round: d.round, win: winTeam, side: d.side, winSide: winTeam >= 0 ? (winTeam ^ d.side) : -1, reason, dur: Math.round(d.rt * 10) / 10 });
    d.stage = "end"; d.t = duelRule(st.world).END;
    st.events.push({ type: "duelRoundEnd", round: d.round, winTeam, reason, score: d.score.slice() });
  }
  function updateDuel(st, dt) {
    const d = st.duel, dm = duelMapOf(st), z = st.zone, tide = !!st.world.tide, RU = duelRule(st.world);
    if (tide) setSea(st.world, tideLevel(dm, d.stage === "prep" ? 0 : d.rt));
    if (d.stage === "prep") {
      d.t -= dt;
      if (d.t <= 0) {
        d.stage = "fight"; d.t = 0; d.rt = 0;
        st.events.push({ type: "duelFight", round: d.round });
      }
      return;
    }
    if (d.stage === "fight") {
      d.rt += dt;
      if (tide) { z.stage = "tide"; z.t = Math.max(0, RU.MAX_T - d.rt); }
      else if (d.rt < DUEL.SHRINK_AT) {
        z.stage = "wait"; z.t = DUEL.SHRINK_AT - d.rt; z.r = dm.r0; z.dps = DUEL.DPS;
      } else if (d.rt < DUEL.SHRINK_AT + DUEL.SHRINK_DUR) {
        const k = (d.rt - DUEL.SHRINK_AT) / DUEL.SHRINK_DUR;
        z.stage = "shrink"; z.t = DUEL.SHRINK_AT + DUEL.SHRINK_DUR - d.rt; z.r = lerp(dm.r0, dm.r1, k); z.dps = DUEL.DPS;
      } else {
        z.stage = "done"; z.t = Math.max(0, DUEL.MAX_T - d.rt); z.r = dm.r1; z.dps = DUEL.DPS;
      }
      const a0 = st.fighters.some(f => f.team === 0 && f.alive);
      const a1 = st.fighters.some(f => f.team === 1 && f.alive);
      if (!a0 || !a1) {
        duelFinishRound(st, a0 && !a1 ? 0 : a1 && !a0 ? 1 : -1, a0 === a1 ? "draw" : "elim");
        return;
      }
      if (d.rt >= RU.MAX_T) {
        const hp0 = st.fighters.reduce((s, f) => s + (f.team === 0 && f.alive ? f.hp : 0), 0);
        const hp1 = st.fighters.reduce((s, f) => s + (f.team === 1 && f.alive ? f.hp : 0), 0);
        duelFinishRound(st, hp0 > hp1 + 0.01 ? 0 : hp1 > hp0 + 0.01 ? 1 : -1, Math.abs(hp0 - hp1) <= 0.01 ? "draw" : "hp");
      }
      return;
    }
    if (d.stage === "end") {
      d.t -= dt;
      if (d.t <= 0) {
        if (d.score[0] >= RU.WIN_SCORE || d.score[1] >= RU.WIN_SCORE || d.round >= RU.MAX_ROUNDS) {
          const wt = d.score[0] > d.score[1] ? 0 : d.score[1] > d.score[0] ? 1 : -1;
          st.over = true; st.winTeam = wt;
          const w = wt >= 0 ? st.fighters.find(f => f.team === wt) : null;
          st.winner = w ? w.id : null;
          for (const f of st.fighters) f.placement = wt < 0 ? 1 : (f.team === wt ? 1 : 2);
          if (wt >= 0) { st.teamPlace[wt] = 1; st.teamPlace[1 - wt] = 2; }
          st.events.push({ type: "end", winner: st.winner, team: st.winTeam, score: d.score.slice() });
        } else {
          d.round++; d.side ^= 1;
          duelSetupRound(st);
        }
      }
    }
  }
  function blockedAt(world, x, z, r, mv) {   // mv: 봇 길 살피기(집 바닥·문틀 위·문 앞 차 막대는 지나갈 수 있음)
    for (const idx of collidersNear(world, x, z)) { const c = world.colliders[idx]; if (mv && (c.dr != null || c.nb && BY == null)) continue; if (insideXZ(c, x, z, r) && !byFree(c, x, z)) return true; }
    return false;
  }
  function townBad(w, x, z, fy, rad = 0.4) {   // 소금장터: 발 높이 fy 에서 못 줍는 자리(벽·상자 속, 다른 층, 바다). 총은 rad 0.6(그림이 길어 살림에 박혀 보이지 않게)
    if (x < TOWN.X0 + 1 || x > TOWN.X1 - 1 || z < TOWN.Z0 + 1 || z > TOWN.Z1 - 0.5) return true;
    for (const idx of collidersNear(w, x, z)) { const c = w.colliders[idx]; if (c.vo || c.nm) continue; if (c.y1 > fy + 0.3 && c.y0 < fy + 1.9 && insideXZ(c, x, z, c.y1 > fy + 0.85 ? rad : 0.4)) return true; }
    return Math.abs(groundAt(w, x, z, fy + 0.4) - fy) > 0.45;
  }
  function spawnPickup(st, item, x, z, hy, by) {   // by: 떨군 사람. 방 안에서 떨군 것은 방 안, 벽 밖에서 떨군 것은 밖에 남김
    const w = st.world, bi = by ? roomAt(w, by.x, by.z, 0) : -1;
    if (w.town) {   // 소금장터: 높이를 따짐(2층·옥상에서 쓰러지면 그 층에 떨굼)
      const fy = by ? groundAt(w, by.x, by.z, hy + 0.4) : hy != null ? groundAt(w, x, z, hy + 0.4) : TOWN.G, bad = (x, z) => townBad(w, x, z, fy, item.kind === "weapon" ? 0.8 : 0.4);
      let put = false;
      const far = (x, z) => bi >= 0 ? roomAt(w, x, z, -0.35) !== bi : by && roomAt(w, x, z, 0) >= 0;
      if (by) {   // 떨군 사람과 같은 쪽(같은 방 안 / 벽 밖)에서 가까운 빈자리
        const ox = x, oz = z; let ok = !far(x, z) && !bad(x, z);
        for (const rad of [item.kind === "weapon" ? 0.8 : 0.4, 0.4]) for (const [cx, cz] of [[ox, oz], [by.x, by.z]]) for (let d = 0; d <= 4 && !ok; d += 0.4) for (let a = 0; a < 12 && !ok; a++) { const qx = cx + Math.cos(a * Math.PI / 6) * d, qz = cz + Math.sin(a * Math.PI / 6) * d; if (!far(qx, qz) && !townBad(w, qx, qz, fy, rad)) { x = qx; z = qz; ok = true; } }
        if (!ok) { x = by.x; z = by.z; }   // 둘레가 꽉 찼으면 서 있던 자리
        put = true;
      }
      if (!put) for (let k = 0; k < 8 && bad(x, z); k++) { x += (st.R() - 0.5) * 2; z += (st.R() - 0.5) * 2; }
      if (!put && bad(x, z)) for (let d = 0.6, done = false; d <= 14 && !done; d += 0.6) for (let a = 0; a < 8; a++) { const qx = x + Math.cos(a * Math.PI / 4) * d, qz = z + Math.sin(a * Math.PI / 4) * d; if (!bad(qx, qz)) { x = qx; z = qz; done = true; break; } }
      if (st.teamMode && item.kind === "bandage") return null;
      const ri = roomAt(w, x, z, 0), p = { id: st.nextPickupId++, ...item, x, z, y: groundAt(w, x, z, fy + 0.4), taken: false };
      if (ri >= 0) p.room = ri;
      ruleItem(st, p); st.pickups.push(p); st.events.push({ type: "pickupSpawn", p });
      return p;
    }
    // 집 안에서 떨군 것은 그 방 안에 남김(지붕 때문에 '못 줍는 자리'로 보고 몇 m 밖으로 옮기던 것). 벽에서 조금 떼고, 살림과 겹치면 방 안에서 빈자리를 찾음
    if (hy != null && bi >= 0) { const ri = bi, r = ri >= 0 ? w.rooms[ri] : null;
      if (r && Math.abs(hy - r.fy) < 1) {
        const mh = r.hw - 0.45, md = r.hd - 0.45, put = (lx, lz) => { lx = Math.max(-mh, Math.min(mh, lx)); lz = Math.max(-md, Math.min(md, lz)); return [r.x + lx * r.cos + lz * r.sin, r.z - lx * r.sin + lz * r.cos]; };
        const full = q => { for (const idx of collidersNear(w, q[0], q[1])) { const c = w.colliders[idx]; if (c.vo || c.nm) continue; if (c.y1 > r.fy + 0.3 && c.y0 < r.fy + 1.6 && insideXZ(c, q[0], q[1], 0.25)) return true; } return false; };
        const L = roomLocal(r, x, z); let q = put(L[0], L[1]);
        for (let d = 0.5; full(q) && d <= 3; d += 0.5) for (let a = 0; a < 8 && full(q); a++) q = put(L[0] + Math.cos(a * Math.PI / 4) * d, L[1] + Math.sin(a * Math.PI / 4) * d);
        if (st.teamMode && item.kind === "bandage") return null;
        const p = { id: st.nextPickupId++, ...item, x: q[0], z: q[1], y: r.fy, taken: false, room: ri };
        ruleItem(st, p); st.pickups.push(p); st.events.push({ type: "pickupSpawn", p });
        return p;
      } }
    // 못 줍는 자리(벽·바위 속, 등대·바위·벽 꼭대기, 깊은 물)면 옮김. 난수로 8번, 그래도 안 되면 둘레를 차례로 찾음(12/14 점검)
    const bad = (x, z) => { const g = heightAt(w, x, z); return blockedAt(w, x, z, 0.5) || g < -1.2 || groundAt(w, x, z, 99) > g + 0.6; };
    for (let k = 0; k < 8 && bad(x, z); k++) { x += (st.R() - 0.5) * 3; z += (st.R() - 0.5) * 3; }
    if (bad(x, z)) for (let d = 1, done = false; d <= 14 && !done; d++) for (let a = 0; a < 8; a++) { const qx = x + Math.cos(a * Math.PI / 4) * d, qz = z + Math.sin(a * Math.PI / 4) * d; if (!bad(qx, qz)) { x = qx; z = qz; done = true; break; } }
    if (st.teamMode && item.kind === "bandage") return null;   // 12/16 BK: 팀전엔 붕대 없음(살리기로 버팀)
    const p = { id: st.nextPickupId++, ...item, x, z, y: groundAt(w, x, z, 99), taken: false };
    ruleItem(st, p);
    st.pickups.push(p);
    st.events.push({ type: "pickupSpawn", p });
    return p;
  }
  function ruleItem(st, p) {   // 규칙에 맞게 물건 바꿈(기본 판은 아무것도 안 함)
    if (st.rule === "snipe") { if (p.kind === "weapon" && SNIPE_GUN[p.w]) p.w = SNIPE_GUN[p.w]; else if (p.kind === "ammo" && p.ammo === "shell") { p.ammo = "heavy"; p.n = AMMO_BOX.heavy; } }
    return p;
  }
  // 12/16 BK: 1번 칸 = 주무기, 2번 칸 = 보조무기(권총류), 3번 = 수류탄, 4번 = 기타(나중). 주운 총은 제 칸에 저절로
  const SECONDARY = { pistol: 1, revolver: 1, autopistol: 1, twin: 1, oar: 1 };
  const BOT_OPT = { marksman: [42, 34, 34, 28], lmg: [24, 22, 18, 22], autopistol: [9, 10, 8, 11], twin: [4, 5, 4, 6], bow: [30, 22, 26, 20], oar: [1, 1, 1.6, 1.6] };   // 봇이 고르는 거리 [섬, 결투], 지키는 거리 [섬, 결투]
  function slotOf(w) { return SECONDARY[w] ? 1 : 0; }
  function randomGun(R) {
    const r = R();
    // 12/14: 리볼버·전투소총 더함(전체 총 개수는 그대로, 뽑는 난수 수도 그대로). 권총 14·리볼버 8·기관단총 16·돌격소총 14·전투소총 12·카빈 13·산탄총 13·저격총 10 %
    // 12/26 새 총 넷 더함(뽑는 난수 수 그대로): 권총 11·리볼버 7·잔물결 6·돌풍 5 / 기관단총 13·돌격 11·전투 9·카빈 11·산탄 9·바다매 5·소나기 5·저격 8 %
    return r < 0.11 ? "pistol" : r < 0.18 ? "revolver" : r < 0.24 ? "autopistol" : r < 0.29 ? "twin" : r < 0.42 ? "smg" : r < 0.53 ? "rifle" : r < 0.62 ? "battle" : r < 0.73 ? "carbine" : r < 0.82 ? "shotgun" : r < 0.87 ? "marksman" : r < 0.92 ? "lmg" : "sniper";
  }
  function randomTier(R) { const r = R(); return r < 0.45 ? 0 : r < 0.75 ? 1 : r < 0.93 ? 2 : 3; }
  function scatterLoot(st, R) {
    const w = st.world;
    const put = (x, z) => {
      const r = R();
      // 12/16 BK '필드에 총이 너무 많아'(한 판 ~105자루 = 한 사람 13자루): 총 42% → 15%, 붕대는 한 판 한 번만 쓰니 16% → 7%, 나머지는 빈자리
      if (r < 0.15) { const g = randomGun(R); spawnPickup(st, { kind: "weapon", w: g, tier: randomTier(R) }, x, z); spawnPickup(st, { kind: "ammo", ammo: WEAPONS[g].ammo, n: AMMO_BOX[WEAPONS[g].ammo] }, x + 0.9, z + 0.5); }
      else if (r < 0.38) { const a = ["light", "heavy", "heavy", "shell"][Math.floor(R() * 4)]; spawnPickup(st, { kind: "ammo", ammo: a, n: AMMO_BOX[a] }, x, z); }
      else if (r < 0.45) spawnPickup(st, { kind: "bandage", n: 1 }, x, z);
      else if (r < 0.55) spawnPickup(st, { kind: "vest", n: 50 }, x, z);
      else if (r < 0.63) spawnPickup(st, { kind: "frag", n: 2 }, x, z);
    };
    // 장소마다 넉넉히(좋은 물건)
    for (const lm of w.landmarks) {
      for (let i = 0; i < 7; i++) {
        const a = R() * 6.28, d = 3 + R() * (lm.r + 4);
        const x = lm.x + Math.cos(a) * d, z = lm.z + Math.sin(a) * d;
        if (heightAt(w, x, z) < 0.5 && lm.id !== "pier") continue;
        put(x, z);
      }
      const a = R() * 6.28; let lr;
      spawnPickup(st, { kind: "weapon", w: (lr = R()) < 0.33 ? "rifle" : lr < 0.5 ? "battle" : (R() < 0.5 ? "sniper" : "carbine"), tier: 2 + (R() < 0.3 ? 1 : 0) }, lm.x + Math.cos(a) * (lm.r * 0.6), lm.z + Math.sin(a) * (lm.r * 0.6));
    }
    // 12/19 BK '밖에 두기(위험한 보물 자리)': 첫 밀물 원 밖 빈등대·소금부두에 좋은 물건을 더 둠(밀물에 쫓기며 가져오는 자리). 따로 정한 난수라 다른 물건 자리는 그대로
    { const RT = rng(st.seed * 131 + 7);
      for (const lm of w.landmarks) {
        if (lm.id !== "lighthouse" && lm.id !== "pier") continue;
        const spot = (k) => { const a = RT() * 6.28, d = 2 + RT() * lm.r * 0.5; return [lm.x + Math.cos(a) * d, lm.z + Math.sin(a) * d]; };
        let [x, z] = spot(); const g = RT() < 0.5 ? "sniper" : "battle";
        spawnPickup(st, { kind: "weapon", w: g, tier: 3 }, x, z); spawnPickup(st, { kind: "ammo", ammo: WEAPONS[g].ammo, n: AMMO_BOX[WEAPONS[g].ammo] * 2 }, x + 0.9, z + 0.5);
        [x, z] = spot(); spawnPickup(st, { kind: "vest", n: 50 }, x, z);
        [x, z] = spot(); spawnPickup(st, { kind: "frag", n: 2 }, x, z);
      } }
    // 집 안(12/14): 방마다 1~2개(따로 정한 난수라 다른 물건 자리는 그대로). 집 안은 좋은 물건이 조금 더 잘 나옴
    { const RR = rng(st.seed * 97 + 5);
      for (const r of w.rooms) r.loot.forEach(([x, z], i) => {
        if (i > 0 && RR() < 0.35) return;
        const k = RR(), item = k < 0.3 ? { kind: "weapon", w: randomGun(RR), tier: Math.min(3, randomTier(RR) + 1) } : k < 0.48 ? { kind: "vest", n: 50 } : k < 0.56 ? { kind: "bandage", n: 1 } : k < 0.7 ? { kind: "frag", n: 2 } : { kind: "ammo", ammo: k < 0.85 ? "heavy" : "light", n: AMMO_BOX[k < 0.85 ? "heavy" : "light"] };   // 12/16: 집 안 총 50% → 30%, 나머지는 탄약
        if (st.teamMode && item.kind === "bandage") return;
        const p = ruleItem(st, { id: st.nextPickupId++, ...item, x, z, y: r.fy, taken: false, room: r.i });
        st.pickups.push(p); st.events.push({ type: "pickupSpawn", p });
        if (item.kind === "weapon") { const a = WEAPONS[p.w].ammo, lx = roomLocal(r, x, z)[0], ox = Math.abs(lx) > 0.3 ? -Math.sign(lx) * 0.5 : 0, oz = ox ? 0 : 0.5, q = { id: st.nextPickupId++, kind: "ammo", ammo: a, n: AMMO_BOX[a], x: x + ox * r.cos + oz * r.sin, z: z - ox * r.sin + oz * r.cos, y: r.fy, taken: false, room: r.i };   /* 탄약은 방 가운데 쪽·문 쪽(벽·탁자 속에 묻히지 않게) */ st.pickups.push(q); st.events.push({ type: "pickupSpawn", p: q }); }
      }); }
    // 섬 곳곳(넓이 비만큼: 예전 70 → 200)
    for (let i = 0; i < 200; i++) {
      const a = R() * 6.28, d = Math.sqrt(R()) * ISLAND_R * 0.92;
      const x = Math.cos(a) * d, z = Math.sin(a) * d;
      if (heightAt(w, x, z) < 1.0) continue;
      put(x, z);
    }
    // 12/16 BK 연막탄: 한 판 ~20개(섬 곳곳 + 집 안 몇 개). 따로 정한 난수라 다른 물건 자리·순서는 그대로
    { const RS = rng(st.seed * 71 + 3); let n = 0;
      const add = (x, z, y, room) => { const p = { id: st.nextPickupId++, kind: "smoke", n: 1, x, z, y, taken: false }; if (room != null) p.room = room; st.pickups.push(p); st.events.push({ type: "pickupSpawn", p }); n++; };
      for (const r of w.rooms) { if (n >= 5) break; if (RS() < 0.3 && r.loot.length) { let [x, z] = r.loot[r.loot.length - 1]; if (!blockedAt(w, x + 0.35, z + 0.35, 0.25)) { x += 0.35; z += 0.35; } add(x, z, r.fy, r.i); } }
      for (let k = 0; k < 200 && n < 20; k++) {   // st.R 을 안 쓰도록 못 줍는 자리는 건너뜀
        const a = RS() * 6.28, d = Math.sqrt(RS()) * ISLAND_R * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d, g = heightAt(w, x, z);
        if (g < 1.0 || blockedAt(w, x, z, 0.6) || roomAt(w, x, z, 0.5) >= 0 || groundAt(w, x, z, 99) > g + 0.6) continue;
        add(x, z, groundAt(w, x, z, 99));
      } }
    scatterSpecial(st, RX => { const a = RX() * 6.28, d = Math.sqrt(RX()) * ISLAND_R * 0.9, x = Math.cos(a) * d, z = Math.sin(a) * d, g = heightAt(w, x, z); return g < 1.0 || blockedAt(w, x, z, 0.8) || roomAt(w, x, z, 0.5) >= 0 || groundAt(w, x, z, 99) > g + 0.6 ? null : [x, z, groundAt(w, x, z, 99)]; });
  }
  // 12/26 활 3자루(화살과 함께)·노 3개·섬광탄 10개. 따로 정한 난수라 다른 물건 자리·순서는 그대로
  function scatterSpecial(st, spot) {
    const RX = rng(st.seed * 59 + 13), add = (o, x, z, y) => { const p = { id: st.nextPickupId++, ...o, x, z, y, taken: false }; st.pickups.push(p); st.events.push({ type: "pickupSpawn", p }); };
    const L = ["bow", "bow", "bow", "oar", "oar", "oar", ...Array(10).fill("flash")];
    for (let k = 0, i = 0; k < 400 && i < L.length; k++) {
      const q = spot(RX); if (!q) continue; const w = L[i++], [x, z, y] = q;
      if (w === "flash") { add({ kind: "flash", n: 1 }, x, z, y); continue; }
      if (st.rule === "snipe") continue;
      add({ kind: "weapon", w, tier: randomTier(RX) }, x, z, y);
      if (w === "bow") add({ kind: "ammo", ammo: "arrow", n: AMMO_BOX.arrow }, x + 0.7, z + 0.4, y);
    }
  }
  function zph(st) { return st.map === "town" ? ZONE_TOWN : ZONE_PHASES; }
  function pickNextZone(st) {
    const z = st.zone, ph = zph(st)[z.phase];
    if (!ph) return;
    const R = st.R, w = st.world;
    let nx = z.x, nz = z.z;
    for (let k = 0; k < 40; k++) {
      const a = R() * Math.PI * 2, d = Math.sqrt(R()) * Math.max(0, z.r - ph.r) * 0.85;
      const x = z.x + Math.cos(a) * d, y = z.z + Math.sin(a) * d;
      if (w.town) { if (z.phase === 0 && Math.hypot(x, y + 6) > 38) continue; if (y > 100 || Math.abs(x) > 125 || y < -118) continue; nx = x; nz = y; break; }   // 소금장터: 둘레 벽·바다 쪽으로 몰리지 않게
      if (z.phase === 0 && Math.hypot(x, y) > 65) continue;
      if (heightAt(w, x, y) > 1.5 || k === 39) { nx = x; nz = y; break; }
    }
    z.tx = nx; z.tz = nz; z.tr = ph.r; z.dps = ph.dps;
    z.fx = z.x; z.fz = z.z; z.fr = z.r;
  }
  function updateZone(st, dt) {
    const Z = zph(st), z = st.zone, ph = Z[z.phase];
    if (!ph) return;
    z.t -= dt;
    if (z.stage === "wait") {
      if (z.t <= 0) { z.stage = "shrink"; z.t = ph.shrink * st.zk; st.events.push({ type: "zone", stage: "shrink", phase: z.phase, t: ph.shrink * st.zk }); }
    } else {
      const k = 1 - Math.max(0, z.t) / (ph.shrink * st.zk);
      z.x = lerp(z.fx, z.tx, k); z.z = lerp(z.fz, z.tz, k); z.r = lerp(z.fr, z.tr, k);
      if (z.t <= 0) {
        z.x = z.tx; z.z = z.tz; z.r = z.tr;
        z.phase++;
        const nx = Z[z.phase];
        if (nx) { z.stage = "wait"; z.t = nx.wait * st.zk; pickNextZone(st); st.events.push({ type: "zone", stage: "wait", phase: z.phase, t: nx.wait * st.zk }); }
        else { z.stage = "done"; z.t = 0; z.dps = 20; }
      }
    }
  }

  // ───────── 피해 (사람·봇 모두 여기 하나) ─────────
  // 봇이 준 피해 배율. 봇 → 사람: 약하게(보통 사람이 첫 판 3~5위) · 봇끼리: 결투장은 엄폐 교전 20~40초 페이스, 배틀로얄은 기존 배율
  function botMul(st, att, tgt, zone) {
    if (!att || !att.isBot) return 1;
    if (!tgt.isBot) return lvOf(st) ? lvOf(st).dmg : st.easy ? 0.45 : 0.65;
    return zone ? 1 : st.duel ? 0.36 : (st.time < 260 * TS ? 0.2 : 0.25);
  }
  function applyDamage(st, att, tgt, dmg, opt = {}) {
    if (!tgt.alive || st.over) return 0;
    if (st.range && !tgt.dummy) return 0;   // 사격장: 쏘는 사람은 다치지 않음
    if (st.duel && st.duel.stage !== "fight") return 0;
    if (st.teamMode && att && att !== tgt && att.team === tgt.team) return 0;   // 같은 편은 안 다침(자기 수류탄은 다침)
    if (tgt.downed) return hurtDowned(st, att, tgt, dmg, opt);
    if (att && att.isBot && !tgt.isBot && st.time < (st.calmT || 0)) return 0;   // 혼자 하기에서 화면이 굳었다 풀린 직후(island.js soloHold)
    dmg *= botMul(st, att, tgt, opt.zone);
    let toHp = dmg;
    if (tgt.armor > 0 && !opt.zone) {
      const absorb = Math.min(tgt.armor, dmg * 0.55);
      tgt.armor -= absorb; toHp = dmg - absorb;
    }
    if (opt.noKill) toHp = Math.max(0, Math.min(toHp, tgt.hp - 1));   // 차가 부서져 튕겨 나갈 땐 바로 죽지 않음
    tgt.hp -= toHp;
    tgt.hurtT = st.time;
    if (!opt.zone && dmg > 0) tgt.slowT = 0.3;   // 12/18 맞으면 0.3초 이동 감속(사람·봇 동일)
    if (att && att !== tgt && !opt.zone && dmg > 0) {
      const log = tgt.hitLog || (tgt.hitLog = {}), prev = log[att.id], fr = prev && st.time - prev.t < 20;
      log[att.id] = { n: (fr ? prev.n : 0) + 1, head: (fr ? prev.head : 0) + (opt.head ? 1 : 0), leg: (fr ? prev.leg || 0 : 0) + (opt.leg ? 1 : 0), dmg: (fr ? prev.dmg : 0) + Math.round(dmg), w: opt.w || (fr ? prev.w : null), t: st.time };
    }
    if (att && att !== tgt) att.dmgDone += dmg;
    if (tgt.healT > 0) tgt.healT = 0;   // 맞으면 붕대 끊김
    st.events.push({ type: "hit", att: att ? att.id : -1, tgt: tgt.id, dmg: Math.round(dmg), head: !!opt.head, leg: !!opt.leg, pen: !!opt.pen, x: opt.x, y: opt.y, z: opt.z, on: opt.on, armor: tgt.armor > 0, zone: !!opt.zone });
    if (tgt.ai && att && att !== tgt) { tgt.ai.threat = att.id; tgt.ai.threatT = st.time; }
    if (tgt.hp <= 0) {
      if (st.teamMode && !st.duel && !tgt.revivedOnce && st.fighters.some(o => o !== tgt && o.team === tgt.team && o.alive && !o.downed)) down(st, att, tgt, opt);
      else kill(st, att, tgt, opt);
    }
    return dmg;
  }
  // 쓰러진 사람 맞추기: 조끼·봇 보정 없이 버티는 막대(hp)에서 바로 깎임
  function hurtDowned(st, att, tgt, dmg, opt) {
    tgt.hp -= dmg; tgt.hurtT = st.time;
    if (att && att !== tgt) {
      att.dmgDone += dmg;
      if (!opt.zone && dmg > 0) {
        const log = tgt.hitLog || (tgt.hitLog = {}), prev = log[att.id], fr = prev && st.time - prev.t < 20;
        log[att.id] = { n: (fr ? prev.n : 0) + 1, head: (fr ? prev.head : 0) + (opt.head ? 1 : 0), leg: (fr ? prev.leg || 0 : 0) + (opt.leg ? 1 : 0), dmg: (fr ? prev.dmg : 0) + Math.round(dmg), w: opt.w || (fr ? prev.w : null), t: st.time };
      }
    }
    st.events.push({ type: "hit", att: att ? att.id : -1, tgt: tgt.id, dmg: Math.round(dmg), head: !!opt.head, x: opt.x, y: opt.y, z: opt.z, on: opt.on, armor: false, zone: !!opt.zone, down: true });
    if (tgt.hp <= 0) kill(st, att && att !== tgt && att.team !== tgt.team ? att : downer(st, tgt), tgt, opt.zone ? { how: "bleed" } : opt);
    return dmg;
  }
  function downer(st, f) { return f.downBy != null ? st.fighters[f.downBy] : null; }
  function down(st, att, tgt, opt) {
    if (tgt.veh >= 0) exitVehicle(st, tgt, true);
    tgt.downed = true; tgt.hp = 100; tgt.reviveT = 0; tgt.revBy = -1; tgt.downT = st.time;
    tgt.reloadT = 0; tgt.healT = 0; tgt.drawT = 0; tgt.ads = false; tgt.sprint = false;
    tgt.downBy = att && att !== tgt && att.team !== tgt.team ? att.id : null;
    st.events.push({ type: "down", att: att ? att.id : -1, tgt: tgt.id, how: opt.zone ? "zone" : (opt.how || "gun"), w: opt.w || null, head: !!opt.head });
  }
  function kill(st, att, tgt, opt) {
    if (tgt.veh >= 0) exitVehicle(st, tgt, true);
    tgt.hp = 0; tgt.alive = false; tgt.deathT = st.time;
    if (st.teamMode) { tgt.downed = false; tgt.reviveT = 0; tgt.revBy = -1; if (att && att.team === tgt.team && att !== tgt) att = null; }
    tgt.placement = st.teamMode ? 0 : st.aliveCount;   // 팀전: 팀이 다 탈락할 때 팀 순위로 정함
    st.aliveCount--;
    if (!st.teamMode) st.teamsLeft = st.aliveCount;   // r3(비평 'teams().teamsLeft 8인데 6명 생존'): 혼자 하기는 팀 = 사람. 화면 '생존'은 원래 aliveCount 라 맞았고, 시험 값만 낡았음
    tgt.killedBy = att ? att.id : null;
    const hRec = att && tgt.hitLog ? tgt.hitLog[att.id] : null;
    const hits = hRec && st.time - hRec.t < 25 ? hRec.n : (att && !opt.zone ? 1 : 0);
    const heads = hRec && st.time - hRec.t < 25 ? hRec.head : (opt.head ? 1 : 0), legs = hRec && st.time - hRec.t < 25 ? hRec.leg || 0 : (opt.leg ? 1 : 0);
    const dist = att ? Math.round(Math.hypot(att.x - tgt.x, att.z - tgt.z)) : 0;
    const kw = opt.zone ? "zone" : (opt.w || (hRec ? hRec.w : null));
    tgt.killInfo = { w: kw, dist, hits, heads, legs, pen: !!opt.pen, ax: att ? Math.round(att.x * 10) / 10 : null, az: att ? Math.round(att.z * 10) / 10 : null };
    if (att && att !== tgt) att.kills++;
    st.events.push({ type: "kill", att: att ? att.id : -1, tgt: tgt.id, how: opt.zone ? "zone" : (opt.how || "gun"), w: kw, head: !!opt.head, pen: !!opt.pen, dist, hits, heads, legs, ax: tgt.killInfo.ax, az: tgt.killInfo.az, place: tgt.placement });
    if (st.range) return rangeDown(st, att, tgt, opt, hits, heads, dist);
    if (st.duel) return;   // 결투장: 줍는 물건 떨구지 않고 라운드 종료는 updateDuel 이 판정
    // 가진 물건을 그 자리에 떨굼
    const drop = (item, dx, dz) => spawnPickup(st, item, tgt.x + dx, tgt.z + dz, tgt.y, tgt);
    tgt.slots.forEach((s, i) => { if (s) drop({ kind: "weapon", w: s.w, tier: s.tier, mag: s.mag }, i ? 0.9 : -0.9, 0.3); });
    for (const a in tgt.ammo) if (tgt.ammo[a] > 0) drop({ kind: "ammo", ammo: a, n: tgt.ammo[a] }, (st.R() - 0.5) * 2, (st.R() - 0.5) * 2);
    if (tgt.bandages) drop({ kind: "bandage", n: tgt.bandages }, 0.4, -0.8);
    if (tgt.smokes) { drop({ kind: "smoke", n: tgt.smokes }, -0.5, -0.8); tgt.smokes = 0; }
    if (tgt.flashes) { drop({ kind: "flash", n: tgt.flashes }, 0.6, 0.9); tgt.flashes = 0; }
    if (st.teamMode) { teamCheck(st, tgt.team); return; }
    if (st.aliveCount <= 1) {
      const w = st.fighters.find(f => f.alive);
      st.over = true; st.winner = w ? w.id : null;
      if (w) w.placement = 1;
      st.events.push({ type: "end", winner: st.winner });
    }
  }

  // 팀에 서 있는 사람이 없으면: 쓰러진 동료도 탈락 → 팀 순위 → 한 팀만 남으면 끝
  function teamCheck(st, team) {
    if (st.over || st.teamPlace[team] != null) return;
    const mem = st.fighters.filter(o => o.team === team);
    if (mem.some(o => o.alive && !o.downed)) return;
    for (const o of mem) if (o.alive && st.teamPlace[team] == null) kill(st, downer(st, o), o, { how: "bleed" });
    if (st.teamPlace[team] != null || mem.some(o => o.alive)) return;
    const place = st.teamsLeft;
    st.teamPlace[team] = place; st.teamsLeft--;
    for (const o of mem) o.placement = place;
    st.events.push({ type: "teamOut", team, place });
    if (st.teamsLeft <= 1) {
      const w = st.fighters.find(f => f.alive);
      st.over = true; st.winner = w ? w.id : null; st.winTeam = w ? w.team : null;
      if (w) { st.teamPlace[w.team] = 1; for (const o of st.fighters) if (o.team === w.team) o.placement = 1; }
      st.events.push({ type: "end", winner: st.winner, team: st.winTeam });
    }
  }
  function sameTeam(st, a, b) { return st.teamMode && a.team === b.team; }

  // ───────── 줍기 (사람·봇 모두 여기 하나) ─────────
  // 12/29 첫 두 판(혼자 하는 8명 판, 화면이 정함): 가장 가까운 총은 벌떼, 그 옆 탄은 벌떼 탄. 첫 총을 주울 때 여유 총알을 탄창 4개분까지(pickUp). 봇 규칙·난수는 그대로
  function firstMatch(st) {   // 2층 물건은 빼고 땅에 있는 것만
    const p = st.fighters[0], near = (k, a) => { let b = null, bd = 1e9; for (const q of st.pickups) if (!q.taken && q.kind === k && q.y < heightAt(st.world, q.x, q.z) + 1.6) { const d = Math.hypot(q.x - a.x, q.z - a.z); if (d < bd) { bd = d; b = q; } } return b; };
    const g = near("weapon", p); if (!g) return;
    st.first = 1; g.w = "smg"; g.tier = 0; delete g.mag;
    const a = near("ammo", g); if (a && Math.hypot(a.x - g.x, a.z - g.z) < 6) { a.ammo = WEAPONS.smg.ammo; a.n = AMMO_BOX[a.ammo]; }
  }
  function pickUp(st, f, p) {
    if (p.taken || !f.alive) return false;
    if (st.range) return rangeTake(st, f, p);
    if (p.kind === "weapon") {
      const def = WEAPONS[p.w];
      const slot = slotOf(p.w), old = f.slots[slot];
      f.slots[slot] = { w: p.w, tier: p.tier || 0, mag: p.mag != null ? p.mag : def.mag };
      f.cur = slot; f.reloadT = 0; f.fireCd = 0.35;
      if (st.first === 1 && !f.isBot) { st.first = 2; if (def.ammo) f.ammo[def.ammo] = Math.max(f.ammo[def.ammo] || 0, Math.min(def.mag * 4, ammoMax(def.ammo))); }
      if (old) spawnPickup(st, { kind: "weapon", w: old.w, tier: old.tier, mag: old.mag }, f.x + 0.6, f.z + 0.6, f.y, f);
    } else if (p.kind === "ammo") f.ammo[p.ammo] = Math.min((f.ammo[p.ammo] || 0) + p.n, ammoMax(p.ammo));
    else if (p.kind === "bandage") { if (f.bandages >= 1 || f.healUsed) return false; f.bandages = 1; }   // 12/16 BK: 붕대는 한 판에 한 번만
    else if (p.kind === "vest") { if (f.armor >= 50) return false; f.armor = 50; }
    else if (p.kind === "frag") { if (f.frags >= 4) return false; f.frags = Math.min(4, f.frags + p.n); }
    else if (p.kind === "smoke") { if (f.smokes >= SMOKE.max) return false; f.smokes = Math.min(SMOKE.max, f.smokes + p.n); }
    else if (p.kind === "flash") { if (f.flashes >= FLASH.max) return false; f.flashes = Math.min(FLASH.max, f.flashes + p.n); }
    p.taken = true;
    st.events.push({ type: "pickup", f: f.id, p });
    return true;
  }
  function nearestPickup(st, f, maxD, filter, upOK) {   // upOK(소금장터 봇): 2층 집 물건은 높이 차 3.6m 까지(계단으로 올라감)
    let best = null, bd = maxD; const L = st.pickups, fx = f.x, fz = f.z;
    for (let i = 0; i < L.length; i++) {   // 12/25 순간 끊김: for-of 는 물건 하나마다 쓰고 버리는 객체를 만들어(한 장면 80KB) 쓰레기 치우기를 불렀음. 차례·결과는 그대로
      const p = L[i]; if (p.taken) continue;
      const dx = p.x - fx, dz = p.z - fz;
      if (dx >= bd || dx <= -bd || dz >= bd || dz <= -bd) continue;   // 12/15 약한 폰 CPU: 먼 물건은 거리·조건 계산 전에 거름(결과는 예전과 똑같음)
      if (filter && !filter(p)) continue;
      const d = Math.hypot(dx, dz);
      if (d < bd && (Math.abs(p.y - f.y) < 3 || (upOK && p.room != null && st.world.rooms[p.room].up && Math.abs(p.y - f.y) < 3.7))) { bd = d; best = p; }
    }
    return best;
  }
  // 이 물건을 주우면 나아지는가(봇 판단·자동 줍기)
  function wants(f, p) {
    if (p.kind === "weapon") {
      if (f.ai && (p.w === "bow" || p.w === "oar")) return false;   // 봇은 총만
      const s = f.slots[slotOf(p.w)]; return !s;   // 그 총의 칸이 비었을 때만 저절로(바꾸기는 '줍기')
    }
    if (p.kind === "ammo") return !(f.ai && p.ammo === "arrow") && f.ammo[p.ammo] < ammoMax(p.ammo);
    if (p.kind === "bandage") return f.bandages < 1 && !f.healUsed;
    if (p.kind === "vest") return f.armor < 50;
    if (p.kind === "frag") return f.frags < 4;
    if (p.kind === "smoke") return !f.ai && f.smokes < SMOKE.max;
    if (p.kind === "flash") return !f.ai && f.flashes < FLASH.max;   // 봇은 연막탄을 안 씀(줍지도 않음 → 봇 판 흐름 그대로)
    return false;
  }

  // ───────── 한 사람 움직이기(입력 → 상태) ─────────
  function curWeapon(f) { const s = f.slots[f.cur]; return s ? WEAPONS[s.w] : WEAPONS.fist; }
  function doorFirst(st, f) {   // 같은 E: 발치의 총을 보고 있으면 줍기가 먼저, 아니면 보고 있는 문
    const p = nearestPickup(st, f, 2.6, q => q.kind === "weapon"); if (!p) return true;
    const d = Math.hypot(p.x - f.x, p.z - f.z) || 0.01, a = Math.abs(angDiff(f.yaw, Math.atan2(-(p.x - f.x), -(p.z - f.z)))), dn = Math.atan2(eyeOf(f) - p.y, d);
    return a > 0.5 || Math.abs(f.pitch + dn) > 0.35;
  }
  function stepFighter(st, f, dt) {
    const inp = f.input, w0 = st.world;
    // 무기 칸
    if (inp.slot >= 0 && inp.slot !== f.cur && (inp.slot === 2 ? f.frags > 0 : f.slots[inp.slot])) {
      if (inp.slot < 2) { f.cur = inp.slot; f.reloadT = 0; f.rcK = 0; f.fireCd = Math.max(f.fireCd, drawT(curWeapon(f))); f.healT = 0; st.events.push({ type: "swap", f: f.id }); }
    }
    if (f.cur >= 0 && !f.slots[f.cur]) { const o = f.slots[1 - f.cur]; if (o) f.cur = 1 - f.cur; }
    // 탈것 타기·내리기(E / '타기' 버튼). 가까이 줍는 총이 있으면 줍기가 먼저
    if (!inp.use) f.doorHeld = false; else if (f.doorHeld) { f.prevUse = true; inp.enter = false; }   // 문을 연 누름은 뗄 때까지 한 번으로(누르고 있으면 매 단계 여닫히던 것, 이어서 총을 줍거나 차에 타지도 않게)
    if (inp.use && !f.prevUse && !f.isBot && w0.doors && !(st.teamMode && downedMateNear(st, f)) && doorFirst(st, f) && doorUse(st, f)) { inp.use = false; inp.enter = false; f.prevUse = true; f.doorHeld = true; }
    if (inp.enter && !f.prevEnter && !f.downed && f.fallT <= 0) {
      if (f.veh >= 0) { exitVehicle(st, f); inp.use = false; }
      else if (!nearestPickup(st, f, 2.0, q => q.kind === "weapon") && !(st.teamMode && downedMateNear(st, f))) { const v = vehicleNear(st, f); if (v && enterVehicle(st, f, v)) inp.use = false; }
    }
    f.prevEnter = !!inp.enter;
    if (f.veh >= 0) seatedMove(st, f, dt); else moveFighter(st, f, dt);
    afterMove(st, f, dt);
  }
  // 이동만(같이 하기 손님 쪽 예측에도 씀)
  function moveFighter(st, f, dt) {
    const w = st.world, inp = f.input;
    f.yaw = inp.yaw; f.pitch = clamp(inp.pitch, -1.45, 1.45);
    f.crouch = f.downed || (!!inp.crouch && f.onGround && f.fallT <= 0);
    f.ads = !!inp.ads && f.healT <= 0 && !f.downed;
    const wpn = curWeapon(f);
    // 이동
    let mx = inp.mx, mz = inp.mz;
    const ml = Math.hypot(mx, mz); if (ml > 1) { mx /= ml; mz /= ml; }
    const sprint = inp.sprint && !inp.walk && mz < -0.3 && !f.ads && !f.crouch && f.healT <= 0;
    f.sprint = sprint;
    let spd = f.downed ? 1.1 : f.crouch ? 2.6 : sprint ? 7.4 : f.ads ? 3.4 : 5.2;
    if (f.healT > 0) spd = 2.2;
    // 12/17 BK '유령 스텝': 조용히 걷기(누르고 있기 / 휴대폰 스틱 살살) = 3.0m/s, 발소리 없음. 조용함은 '내가 내려는 빠르기'로 정함(화면 빠르기·기기와 무관)
    if (inp.walk && !f.downed) spd = Math.min(spd, WALK_Q);
    // 12/18 기울여 보기(Q/E, 폰 버튼, 봇 모서리): 달리기·쓰러짐·낙하·탑승 중엔 자동 해제
    const wantLean = (f.downed || f.fallT > 0 || sprint || f.veh >= 0) ? 0 : clamp(inp.lean || 0, -1, 1);
    f.lean = (f.lean || 0) + (wantLean - (f.lean || 0)) * Math.min(1, dt * 11);
    if (Math.abs(f.lean) < 0.01 && wantLean === 0) f.lean = 0;
    if (Math.abs(f.lean) > 0.25 && !f.downed) spd = Math.min(spd, 3.6);
    const qSpd = spd, hf = heftOf(f);
    spd *= hf;   // 손에 든 총의 무게. 발소리가 나는지는 위의 qSpd(내려는 빠르기)로만 정해, 무겁다고 몰래 걷게 되지는 않음
    if (f.slowT > 0) { f.slowT = Math.max(0, f.slowT - dt); spd *= 0.72; }
    const depth = -heightAt(w, f.x, f.z);
    if (depth > 0.3) spd *= 0.6; else if (depth > 0.12) spd *= 0.85;   // 12/21 얕은 물(발목)도 조금 느림 + 물보라·'철벅'
    if (w.tide) { const dp = w.sea - f.y; if (f.swim) spd = Math.min(spd * 0.5, 2.9); else if (dp > 0.7) spd *= 0.55; else if (dp > 0.3) spd *= 0.7; else if (dp > 0.12) spd *= 0.86; }   // 밀물전: 차오른 물 깊이만큼 느려짐
    if (w.arena && w.arena.pools && w.arena.pools.some(r => inRect(r, f.x, f.z))) spd *= 0.68;   // 목욕탕 큰 탕 물 속 이동 감속
    const sy = Math.sin(f.yaw), cy = Math.cos(f.yaw);
    if (st.duel && st.duel.stage === "prep") {   // 결투 3초 준비: 둘러보기·무기 전환만, 이동·점프 금지
      f.vx = f.vz = f.moveSpd = 0; f.prevJump = inp.jump; f.sprint = false; f.quiet = true;
      return;
    }
    // mz<0 = 앞(-Z 기준 yaw)
    const wx = (mx * cy + mz * sy) * spd, wz = (-mx * sy + mz * cy) * spd;
    const acc = f.onGround ? 14 * hf : 2.5;   // 무거운 총은 출발·멈춤도 조금 굼뜸
    const k = 1 - Math.exp(-acc * dt);
    f.vx += (wx - f.vx) * k; f.vz += (wz - f.vz) * k;
    if (f.fallT > 0) { f.vx = wx * 0.6; f.vz = wz * 0.6; }
    if (inp.jump && !f.prevJump && f.onGround && !f.crouch && !f.downed) { f.vy = 6.4; f.onGround = false; st.events.push({ type: "jump", f: f.id }); }
    f.prevJump = inp.jump;
    f.vy -= (f.fallT > 0 ? 9 : 20) * dt;
    if (f.fallT > 0) f.vy = Math.max(f.vy, -11);   // 하늘에서 내려올 땐 천천히
    let nx = f.x + f.vx * dt, nz = f.z + f.vz * dt, ny = f.y + f.vy * dt;
    // 깊은 바다 못 나감
    const nr = Math.hypot(nx, nz);
    if ((!w.tide && heightAt(w, nx, nz) < -1.4) || nr > MAP / 2 - 10) { nx = f.x; nz = f.z; f.vx *= 0.2; f.vz *= 0.2; }
    if (w.town && f.fallT > 0 && blockedAt(w, nx, nz, 0.5)) { nx = f.x; nz = f.z; f.vx = f.vz = 0; }   // 소금장터 낙하: 지붕·담 위로 비껴 내려앉지 않게(착지는 늘 길바닥)
    // 충돌체 밀어내기
    const hgt = f.downed ? 0.8 : f.crouch ? 1.2 : 1.8;
    if (w.tide && f.vy > 0) { const L = collidersNear(w, nx, nz); for (let i = 0; i < L.length; i++) { const c = w.colliders[L[i]]; if (c.sl && f.y + hgt <= c.y0 + 0.12 && ny + hgt > c.y0 && insideXZ(c, nx, nz, 0.3)) { ny = Math.min(ny, c.y0 - hgt); f.vy = 0; } } }   // 바닥판·문 위에 머리가 닿으면 멈춤(옆으로 밀려나지 않게)
    for (let it = 0; it < 2; it++) { const L = collidersNear(w, nx, nz); for (let i = 0; i < L.length; i++) {
      const c = w.colliders[L[i]];
      if (c.nm || c.vo || ny >= (c.rp ? topAt(c, nx, nz) : c.y1) - (c.nc ? 0.02 : 0.55) || ny + hgt <= c.y0) continue;
      const p = pushOut(c, nx, nz, 0.38);
      if (p && c.dr != null) doorPush(st, w.doors[c.dr], f);
      if (p) { nx += p[0]; nz += p[1]; }
    } }
    if (st.vehicles) for (const v of st.vehicles) {   // 차·오토바이 몸통에 막힘(올라서지는 못함)
      if (Math.abs(v.x - nx) > 4 || Math.abs(v.z - nz) > 4 || ny > v.y + VEH[v.kind].bodyH + 0.2 || ny + hgt < v.y) continue;
      const p = pushOut(vehBox(v), nx, nz, 0.38); if (p) { nx += p[0]; nz += p[1]; }
    }
    // 집 안 천장(12/14 지형 통과 점검): 상자 위에서 뛰면 벽 위로 올라 지붕 속을 지나 밖으로 나가고, 작은 집에서 뛰면 눈이 천장 속에 들어가던 것.
    // 머리(키 hgt)가 천장 들보 밑(문 구멍에선 문 위 벽 밑)을 넘지 않게. 지붕 위에 선 사람은 해당 없음
    { const ri = roomAt(w, nx, nz, ROOM.T + 0.05);
      if (ri >= 0) { const r = w.rooms[ri], cl = roomLocal(r, nx, nz)[1] > r.hd ? r.lintel : r.ceil; if (f.y + 0.3 < cl && ny + hgt > cl && !(r.hole && inHole(r, nx, nz))) { ny = cl - hgt; if (f.vy > 0) f.vy = 0; } } }   // 2층 계단 위(바닥 구멍)는 천장 없음
    f.moveSpd = Math.hypot(nx - f.x, nz - f.z) / Math.max(dt, 1e-4);
    f.x = nx; f.z = nz;
    // 12/21 숨참(세밀함): 2.5초 넘게 달리면 숨이 차올라(wind 0→1, 2초) 총이 퍼짐(currentSpread). 멈추면 약 1.5초에 가라앉고 앉으면 두 배 빨리
    if (sprint && f.moveSpd > 5) { f.runT = (f.runT || 0) + dt; if (f.runT > WIND_AT) f.wind = Math.min(1, (f.wind || 0) + dt * 0.5); }
    else { f.runT = Math.max(0, (f.runT || 0) - dt * 2); if (f.wind > 0) f.wind = Math.max(0, f.wind - dt * (f.crouch ? 1.4 : 0.67)); }
    // 12/21 숨소리 들킴(BK '네'): 숨이 찬(wind > 0.3) 사람의 헐떡임은 6m 안 적에게 들린다(0.9초마다, 봇도 그쪽을 봄). 숨 고르고(앉으면 빨리) 들어가는 게 실력
    if (f.wind > 0.3 && !f.downed) { f.puffAcc = (f.puffAcc || 0) + dt; if (f.puffAcc >= 0.9) { f.puffAcc = 0; for (const o of st.fighters) if (o.ai && o !== f && o.alive && !(st.teamMode && o.team === f.team) && Math.abs(o.x - f.x) < BREATH_R && Math.hypot(o.x - f.x, o.z - f.z) < BREATH_R && Math.abs(o.y - f.y) < 2.2 && !(o.ai.heard && o.ai.heard.t === st.time)) o.ai.heard = { x: f.x, z: f.z, t: st.time, id: f.id, step: 1 }; } } else f.puffAcc = 0;
    if (f.landT > 0) f.landT = Math.max(0, f.landT - dt);
    f.quiet = qSpd * Math.min(1, ml) <= WALK_Q + 0.05 && f.fallT <= 0;
    const g = groundAt(w, f.x, f.z, f.y), air0 = !f.onGround, vy0 = f.vy, fall0 = f.fallT > 0;
    if (ny <= g) {
      if (!f.onGround && f.vy < -7) { st.events.push({ type: "land", f: f.id, v: -f.vy }); if (f.fallT <= 0) for (const o of st.fighters) if (o.ai && o !== f && o.alive && !(st.teamMode && o.team === f.team) && Math.hypot(o.x - f.x, o.z - f.z) < 20) o.ai.heard = { x: f.x, z: f.z, t: st.time, id: f.id, step: 1 }; }   // 12/17 쿵 착지 20m
      ny = g; f.vy = 0; f.onGround = true; if (f.fallT > 0) { f.fallT = 0; st.events.push({ type: "landed", f: f.id }); }
    } else if (ny - g > 0.25 || f.vy > 0 || (w.tide && w.sea - g > TIDE.SWIM && ny < w.sea)) f.onGround = false;   // 깊은 물에서는 바닥에 붙이지 않음(붙이면 떠오르지 못함)
    else { ny = g; f.vy = 0; f.onGround = true; }   // 내리막에 붙어서(땅 위로 인정해야 달리며 내리막에서도 점프됨, 12/13 BK)
    if (w.tide) {   // 밀물전: 깊은 물에선 몸이 떠서 고개만 내놓고 헤엄침(물이 차면 담 위로도 올라설 수 있음)
      const lv = w.sea - TIDE.SWIM;
      let dive = null;
      if (f.swim && f.vy <= 0.5 && w.sea - g > TIDE.SWIM && Math.abs(f.input.mx) + Math.abs(f.input.mz) > 0.2) {   // 문 윗벽에 막힌 방 안: 앞으로 밀면 고개를 숙이고 문 밑으로 빠져나감(갇히지 않게)
        const sy = Math.sin(f.yaw), cy = Math.cos(f.yaw), dx = f.input.mx * cy + f.input.mz * sy, dz = f.input.mz * cy - f.input.mx * sy, dl = Math.hypot(dx, dz) || 1;
        for (const i of collidersNear(w, f.x, f.z)) { const c = w.colliders[i]; if (!c.nm && !c.vo && !c.hid && c.y0 > g + hgt - 0.05 && c.y0 > f.y + 0.5 && c.y0 < lv + hgt && (insideXZ(c, f.x + dx / dl * 0.5, f.z + dz / dl * 0.5, 0.3) || insideXZ(c, f.x, f.z, 0.42))) dive = Math.min(dive ?? 1e9, c.y0 - hgt - 0.02); }
      }
      if (dive != null) { ny = dive < f.y ? Math.max(dive, f.y - 3 * dt) : Math.min(dive, f.y + 2.4 * dt); f.vy = 0; f.onGround = true; f.swim = true; }
      else if (ny < lv && w.sea - g > TIDE.SWIM) { if (!f.swim) st.events.push({ type: "swim", f: f.id }); ny = f.vy > 0.5 ? ny : Math.min(lv, Math.max(ny, f.y - 2.5 * dt) + 2.4 * dt); f.vy = Math.max(0, f.vy);
        if (ny > f.y) for (const i of collidersNear(w, f.x, f.z)) { const c = w.colliders[i]; if (c.sl && f.y + hgt <= c.y0 + 0.12 && ny + hgt > c.y0 && insideXZ(c, f.x, f.z, 0.3)) ny = Math.min(ny, c.y0 - hgt); }   // 천장 밑에서는 더 못 떠오름
        f.onGround = true; f.swim = true; }
      else if (f.swim && w.sea - g <= TIDE.SWIM - 0.08) f.swim = false;   // 물에서 뛰어오른 동안도 헤엄 그대로(뛰면서 쏘거나 힘을 되찾지 못하게)
      if (w.sea - f.y > 0.7) f.crouch = false;   // 허리 넘는 물에서는 앉지 못함(눈이 물속에 잠기지 않게)
    }
    f.y = ny;
    // 12/21 착지(세밀함): 뛰어내리거나 점프 뒤 땅에 닿으면 0.35초 총이 퍼짐(currentSpread) + 작은 착지는 '탁'(14m, 봇도 들음). 큰 착지는 위 'land'(20m)
    if (air0 && f.onGround && vy0 < -4.5 && !fall0 && !f.downed) {
      f.landT = LAND_T;
      if (vy0 >= -7) { st.events.push({ type: "hop", f: f.id }); for (const o of st.fighters) if (o.ai && o !== f && o.alive && !(st.teamMode && o.team === f.team) && Math.hypot(o.x - f.x, o.z - f.z) < 14 && !(o.ai.heard && o.ai.heard.t === st.time)) o.ai.heard = { x: f.x, z: f.z, t: st.time, id: f.id, step: 1 }; }
    }
    stepNoise(st, f, dt);
  }
  // 12/17 소리 규칙(기획 '조용히 걷기·소리 방향'): 남에게 들리는 발소리 거리(m). 0 = 안 들림.
  // 물(깊이 0.15m 넘음)에선 어떤 걸음이든 '철벅' 22m → 밀물·바닷가는 조용한 길이 아님
  const WALK_Q = 3.0;
  const WIND_AT = 2.5, LAND_T = 0.35, BREATH_R = 6;
  function noiseRange(st, f) {
    if (!f.alive || f.veh >= 0 || !f.onGround || f.fallT > 0 || f.moveSpd < 1) return 0;
    if (st.world.tide ? st.world.sea - f.y > 0.15 : -heightAt(st.world, f.x, f.z) > 0.15 && f.y < 0.3) return 22;
    if (st.world.arena && st.world.arena.pools && st.world.arena.pools.some(r => inRect(r, f.x, f.z))) return 22;
    if (f.quiet) return 0;
    return f.sprint ? 26 : f.ads ? 10 : 18;
  }
  // 발소리 한 걸음마다(시간을 쌓아서: 화면 빠르기와 무관) 그 거리 안 봇이 듣는다(같은 편 빼고). 총소리처럼 ai.heard
  function stepNoise(st, f, dt) {
    const r = noiseRange(st, f);
    if (!r) { f.stepAcc = 0; return; }
    f.stepAcc = (f.stepAcc || 0) + dt * (f.moveSpd > 5.8 ? 1.4 : 1) * heftOf(f);
    if (f.stepAcc < 0.45) return;
    f.stepAcc = 0;
    for (const o of st.fighters) {
      if (!o.ai || o === f || !o.alive || (st.teamMode && o.team === f.team)) continue;
      const dx = o.x - f.x, dz = o.z - f.z;
      if (dx * dx + dz * dz < r * r && !(o.ai.heard && o.ai.heard.t === st.time)) o.ai.heard = { x: f.x, z: f.z, t: st.time, id: f.id, step: 1 };
    }
  }
  function autoPick(st, f) {   // 12/25: 사람마다 한 단계에 물건 수백 개를 훑는 자리라 따로 떼어 쓰레기 객체 없이(한 장면 180KB → 거의 0). 차례·결과는 그대로
    const L = st.pickups, fx = f.x, fz = f.z;
    for (let i = 0; i < L.length; i++) {
      const p = L[i]; if (p.taken) continue;
      const pdx = p.x - fx, pdz = p.z - fz;
      if (pdx > 1.9 || pdx < -1.9 || pdz > 1.9 || pdz < -1.9) continue;   // 먼 물건은 바로 거름(결과 같음)
      const d = Math.hypot(pdx, pdz);
      if (d > 1.9 || Math.abs(p.y - f.y) > 2.2) continue;
      if (p.kind !== "weapon") { if (d < 1.5 && wants(f, p)) pickUp(st, f, p); }
      else if (wants(f, p) && d < 1.6) pickUp(st, f, p);
    }
  }
  function afterMove(st, f, dt) {
    const inp = f.input, wpn = curWeapon(f);
    if (f.swim) {   // 밀물전: 헤엄칠 땐 두 손을 써서 못 쏨. 3초 넘게 떠 있으면 힘이 빠짐
      inp.fire = false; inp.throw = false; inp.smoke = false; inp.flash = false; f.ads = false; f.drawT = 0; f.swimT = (f.swimT || 0) + dt;
      if (f.swimT > TIDE.TIRE) { f.outT += dt; if (f.outT >= 1) { f.outT -= 1; applyDamage(st, null, f, TIDE.DPS, { zone: true }); if (!f.alive) return; } }
    } else if (f.swimT > 0) f.swimT = Math.max(0, f.swimT - dt * 1.5);
    if (st.duel && st.duel.stage !== "fight") { inp.fire = false; inp.throw = false; inp.smoke = false; inp.flash = false; inp.heal = false; f.prevFire = false; f.drawT = 0; f.prevUse = inp.use; return; }
    if (st.teamMode) { if (f.downed) { f.drawT = 0; downedTick(st, f, dt); return; } f.reviving = -1; if (inp.revive && reviveTick(st, f, dt)) { inp.fire = false; f.drawT = 0; inp.throw = false; inp.heal = false; } }
    // 덤불 속?
    f.inBush = false;
    // 타이머
    f.fireCd = Math.max(0, f.fireCd - dt);
    f.throwCd = Math.max(0, f.throwCd - dt);
    if (f.blindT > 0) f.blindT = Math.max(0, f.blindT - dt);
    if (f.swT > 0) { f.swT -= dt; if (f.swT <= 0) { f.swT = 0; if (wpn.wind) meleeHit(st, f, wpn); } }
    // 장전
    const slot = f.slots[f.cur];
    if (f.reloadT > 0) {
      f.reloadT -= dt;
      if (f.reloadT <= 0 && slot) {
        const def = WEAPONS[slot.w];
        const need = def.mag - slot.mag, got = Math.min(need, f.ammo[def.ammo]);
        slot.mag += got; f.ammo[def.ammo] -= got; f.reloadT = 0;
        st.events.push({ type: "reloaded", f: f.id });
      }
    } else if (slot && inp.reload && slot.mag < WEAPONS[slot.w].mag && f.ammo[WEAPONS[slot.w].ammo] > 0 && f.healT <= 0) startReload(st, f);
    // 붕대
    if (f.healT > 0) {
      f.healT -= dt;
      if (f.healT <= 0) { f.hp = Math.min(100, f.hp + 30); f.bandages = 0; f.healUsed = true; st.events.push({ type: "healed", f: f.id }); }
    } else if (inp.heal && f.bandages > 0 && f.hp < 100 && f.reloadT <= 0 && f.fallT <= 0) { f.healT = 2.6; st.events.push({ type: "heal", f: f.id }); }
    if (f.veh >= 0 && f.seat === 0) { inp.fire = false; inp.throw = false; inp.smoke = false; inp.flash = false; }   // 운전 중엔 못 쏘고 못 던짐(지프·오토바이 모두)
    // 투척
    if (inp.throw && f.frags > 0 && f.throwCd <= 0 && f.healT <= 0 && f.fallT <= 0) throwFrag(st, f);
    else if (inp.smoke && f.smokes > 0 && f.throwCd <= 0 && f.healT <= 0 && f.fallT <= 0 && !(f.veh >= 0 && f.seat === 0)) throwSmoke(st, f);
    else if (inp.flash && f.flashes > 0 && f.throwCd <= 0 && f.healT <= 0 && f.fallT <= 0 && !(f.veh >= 0 && f.seat === 0)) throwFlash(st, f);
    // 쏘기
    const firing = inp.fire && f.fallT <= 0 && f.healT <= 0;
    if (wpn.arrow) {   // 활: 누르는 동안 당기고 놓으면 쏨. 장전·붕대·무기 바꾸기는 당기던 것을 물림
      const can = slot && slot.mag > 0 && f.reloadT <= 0 && f.fireCd <= 0 && f.healT <= 0 && f.fallT <= 0 && !(f.veh >= 0 && f.seat === 0) && !inp.undraw;   // undraw = 놓은 게 아니라 물린 것(창을 벗어남·손가락 놓침·수류탄 고름)
      if (!can) { f.drawT = 0; if (firing && slot && slot.mag <= 0 && f.reloadT <= 0 && f.fireCd <= 0) { if (f.ammo[wpn.ammo] > 0) startReload(st, f); else if (!f.prevFire) { st.events.push({ type: "dry", f: f.id }); f.fireCd = 0.3; } } }
      else if (inp.fire) f.drawT = Math.min(ARROW.draw, (f.drawT || 0) + dt);
      else if (f.drawT > 0) { fire(st, f, slot, wpn); f.drawT = 0; }
    } else f.drawT = 0;
    if (!wpn.arrow && firing && f.fireCd <= 0 && f.reloadT <= 0) {
      if (wpn.melee) { if (!f.prevFire || true) melee(st, f, wpn); }
      else if (wpn.auto || !f.prevFire) {
        if (slot.mag > 0) fire(st, f, slot, wpn);
        else if (f.ammo[wpn.ammo] > 0) startReload(st, f);
        else if (!f.prevFire) { st.events.push({ type: "dry", f: f.id }); f.fireCd = 0.3; }
      }
    }
    f.prevFire = inp.fire;
    // 다 쏘면 저절로 장전
    if (slot && slot.mag === 0 && f.reloadT <= 0 && f.fireCd <= 0 && f.ammo[wpn.ammo] > 0 && !inp.fire) startReload(st, f);
    // 줍기: 총은 빈 칸이면 저절로, 바꾸기는 '줍기' 입력. 탄약·붕대·조끼·콩알탄은 닿으면 저절로
    if (f.veh < 0) autoPick(st, f);
    if (inp.use && !f.prevUse && f.veh < 0) {
      const p = nearestPickup(st, f, 2.6, q => q.kind === "weapon");
      if (p) pickUp(st, f, p);
    }
    f.prevUse = inp.use;
    // 밀물 밖
    const z = st.zone;
    const outD = Math.hypot(f.x - z.x, f.z - z.z) - z.r;
    if (outD > 0) {
      f.outT += dt;
      if (f.outT >= 1) { f.outT -= 1; applyDamage(st, null, f, z.dps, { zone: true }); }
    } else if (!f.swim) f.outT = 0;
  }
  // 쓰러짐: 피가 아니라 '버티는 막대'가 30초에 걸쳐 줄어듦(살리는 동안은 멈춤). 밀물도 막대를 깎음
  function downedTick(st, f, dt) {
    const inp = f.input;
    f.prevFire = inp.fire; f.prevUse = inp.use; f.fireCd = Math.max(0, f.fireCd - dt);
    if (f.revBy >= 0) { const r = st.fighters[f.revBy]; if (!(r && r.alive && !r.downed && r.reviving === f.id)) { f.revBy = -1; f.reviveT = 0; } }
    if (f.revBy < 0) {
      if (st.over) return;
      f.hp -= dt * 100 / BLEED;
      if (f.hp <= 0) { kill(st, downer(st, f), f, { how: "bleed" }); return; }
    }
    const z = st.zone, outD = Math.hypot(f.x - z.x, f.z - z.z) - z.r;
    if (outD > 0) { f.outT += dt; if (f.outT >= 1) { f.outT -= 1; applyDamage(st, null, f, z.dps, { zone: true }); } } else f.outT = 0;
  }
  // 가까이 쓰러진 동료를 붙잡고 있음(E/살리기 누르고 있기) → 4초면 일어남
  function downedMateNear(st, f) {
    let best = null, bd = REVIVE_R;
    for (const o of st.fighters) {
      if (o === f || !o.alive || !o.downed || o.revivedOnce || o.team !== f.team) continue;
      const d = Math.hypot(o.x - f.x, o.z - f.z);
      if (d < bd && Math.abs(o.y - f.y) < 2) { bd = d; best = o; }
    }
    return best;
  }
  function reviveTick(st, f, dt) {
    if (f.fallT > 0) return false;
    const o = downedMateNear(st, f); if (!o) return false;
    if (o.revBy >= 0 && o.revBy !== f.id) { const r = st.fighters[o.revBy]; if (r && r.alive && r.reviving === o.id) return false; }   // 이미 다른 동료가 살리는 중
    if (o.revBy !== f.id) { o.revBy = f.id; o.reviveT = 0; st.events.push({ type: "revive", f: o.id, by: f.id }); }
    f.reviving = o.id; f.reloadT = 0; f.healT = 0;
    o.reviveT += dt;
    if (o.reviveT >= REVIVE_T) {
      o.downed = false; o.hp = REVIVE_HP; o.reviveT = 0; o.revBy = -1; o.downBy = null; o.revivedOnce = true; f.reviving = -1;
      st.events.push({ type: "revived", f: o.id, by: f.id });
    }
    return true;
  }
  function startReload(st, f) {
    const slot = f.slots[f.cur]; if (!slot) return;
    const def = WEAPONS[slot.w];
    f.reloadT = def.reload; f.healT = 0;
    st.events.push({ type: "reload", f: f.id, w: slot.w, dur: def.reload });
  }
  // ───────── 12/17 총마다 고정 반동 무늬(BK '반동을 완벽히 잡는 사람') ─────────
  // k = 이번 연사에서 몇 번째 발(0 = 첫 발, 소수 = 되돌아오는 중). 돌려줌 [위(rad), 오른쪽(rad)] — 우리 모양(섬 이름), 다른 게임 표를 쓰지 않음.
  // 오름: kc 발까지는 발마다 up 에서 up2 로 줄어들며 솟고, 그 뒤 발마다 up2. 옆: 총마다 다른 식.
  const RC = {
    rifle:   { kc: 9, up: 0.0085, up2: 0.0011, x: k => k < 9 ? 0.0018 * k : 0.0162 + 0.028 * Math.sin(2 * Math.PI * (k - 9) / 11) },   // 파도: 곧게 오른쪽 살짝 → 좌우로 넘실
    carbine: { kc: 10, up: 0.007, up2: 0.0016, x: k => k < 12 ? -0.0008 * k : -0.0096 + 0.0028 * (k - 12), dip: 20 },                   // 물총새: 곧게 솟다 오른쪽으로 꺾여 내려감
    battle:  { kc: 7, up: 0.012, up2: 0.0014, x: k => k < 8 ? 0.0035 * k : 0.028 + 0.017 * (Math.cos(2 * Math.PI * (k - 8) / 14) - 1),
               y: k => k > 8 ? 0.017 * Math.sin(2 * Math.PI * (k - 8) / 14) : 0 },                                                    // 너울: 오른쪽 위로 비스듬히 → 그 자리에서 둥근 고리(12/17 감독: 유명 S 무늬와 닮아 바꿈)
    smg:     { kc: 6, up: 0.0048, up2: 0.0007, rcJ: 0.0012, x: k => Math.sin(Math.PI * k * 0.55) * (0.009 + 0.0011 * k) - 0.0004 * k },   // 벌떼: 뚜렷한 좌우 지그재그 반동(12/18 강화)
    pistol:  { kc: 3, up: 0.009, up2: 0.006, x: k => 0.0025 * k },
    revolver: { kc: 2, up: 0.02, up2: 0.015, x: k => -0.003 * k },
    shotgun: { kc: 1, up: 0.035, up2: 0.025, x: k => 0.004 * k },
    bow:     { kc: 1, up: 0.004, up2: 0.002, x: () => 0 },
    sniper:  { kc: 1, up: 0.04, up2: 0.03, x: () => 0 },
    marksman: { kc: 2, up: 0.016, up2: 0.011, x: k => 0.0022 * k },
    lmg:     { kc: 12, up: 0.0075, up2: 0.0009, x: k => 0.011 * Math.sin(2 * Math.PI * k / 26) + 0.0004 * k },   // 소나기: 천천히 크게 휘청
    autopistol: { kc: 7, up: 0.0085, up2: 0.0022, x: k => -0.0016 * k },   // 잔물결: 왼쪽 위로 비스듬히
    twin:    { kc: 1, up: 0.04, up2: 0.03, x: k => -0.004 * k },
  };
  const _rc = [0, 0], RC_TOUCH = 0.55;
  function recoilAt(wid, k, mul = 1, out = [0, 0]) {
    const P = RC[wid]; if (!P || k <= 0) { out[0] = 0; out[1] = 0; return out; }
    const kc = P.kc, a = Math.min(k, kc);
    let up = P.up * a - (P.up - P.up2) * a * a / (2 * kc) + (k > kc ? P.up2 * (k - kc) : 0);
    if (P.dip && k > P.dip) up -= 0.0022 * (k - P.dip);
    if (P.y) up += P.y(k);
    out[0] = up * mul; out[1] = P.x(k) * mul; return out;
  }
  // 쏘기를 멈추면(마지막 발 뒤 발 간격 + 0.06초, 최대 0.15초) 무늬 칸이 빠르게 0 으로(30발 → 약 0.7초, 3발 → 약 0.3초). 손님 화면도 같은 식을 씀
  // 12/17 감독: 느린 총(저격 1.4초·산탄 0.9초)이 튄 채 오래 머물다 뚝 떨어지던 것 → 기다림 상한 0.15초(빨리 누르는 권총은 그대로 쌓임)
  function recoilTick(f, dt) {
    if (!(f.rcK > 0)) return;
    f.rcT = (f.rcT || 0) + dt;
    const s = f.slots && f.slots[f.cur], W = s ? WEAPONS[s.w] : null, gap = Math.min(0.15, (W && W.rpm ? 60 / W.rpm : 0.1) + 0.06);
    if (f.rcT > gap) f.rcK = Math.max(0, f.rcK - dt * (4 + f.rcK * 5.5));
  }
  function aimDir(f, spread, R, oy = 0, op = 0) {
    const ya = f.yaw + oy + (R() - 0.5) * 2 * spread * (R() * 0.6 + 0.4), pa = f.pitch + op + (R() - 0.5) * 2 * spread * (R() * 0.6 + 0.4);
    const cp = Math.cos(pa);
    return [-Math.sin(ya) * cp, Math.sin(pa), -Math.cos(ya) * cp];
  }
  function currentSpread(f, def) {
    let s = f.ads ? def.adsSpread : def.spread;
    const mv = Math.min(1, f.moveSpd / 5);
    s *= 1 + mv * (f.ads ? 1.2 : 0.7);
    if (!f.onGround) s *= 1.8;
    if (f.crouch) s *= 0.75;
    if (f.wind > 0) s *= 1 + 0.6 * f.wind;   // 12/21 숨참: 오래 달린 직후(최대 1.6배)
    if (f.landT > 0) s *= 1 + 1.2 * f.landT / LAND_T;   // 12/21 착지 직후 0.35초(최대 2.2배)
    if (def.scope && !f.ads) s = def.spread;
    // 12/18 첫발 정확도·끊어 쏘기 보상: 멈춰서 1~2발 끊어 쏘면 더 정확(산탄·비조준 저격 제외), 3발째(연사)부터는 원래대로
    if (!def.pellets && !(def.scope && !f.ads) && f.onGround) {
      const still = clamp(1 - f.moveSpd / 1.2, 0, 1);
      const k = f.rcK || 0;
      if (still > 0 && k < 2) s *= 1 - (k < 1 ? 0.65 : 0.35) * still;
    }
    return s + (f.bloom || 0);
  }
  // 거리별 피해 배율: fall = [줄기 시작, 끝, 끝 배율]. 사거리(range) 뒤 0.6배 구간은 끝 배율에서 절반까지 더 줄어듦
  const RANGE_X = 1.6;
  function fallMul(def, t) {
    const fl = def.fall; if (!fl) return 1;
    let m = t <= fl[0] ? 1 : t >= fl[1] ? fl[2] : lerp(1, fl[2], (t - fl[0]) / (fl[1] - fl[0]));
    if (t > def.range) m *= 1 - 0.5 * Math.min(1, (t - def.range) / (def.range * (RANGE_X - 1)));
    return m;
  }
  // ───────── 같이 하기: 쏜 사람 화면 기준 판정(되감기) ─────────
  // 12/27 BK '테스터가 휴대폰 자동사격이 좋지 않다고 한다, 움직임이 빨라서 그런가': 손님 화면의 다른 사람은 0.25~0.4초 전 자리(170ms 보간 + 오가는 망 지연)에 그려짐.
  // 방장이 '지금 자리'로만 판정하면, 화면에 보이는 몸을 정확히 겨눠도 달리는 사람은 1.5~2m 뒤를 쏜 셈(두 기기 시험: 서 있는 상대 82% · 옆걸음 4% · 달리기 1%).
  // → 방장은 계산할 때마다 사람·탈것 자리를 LAG_N 칸 적어 두고(st._lag), 손님이 쏜 총알·화살·주먹·노는 그 손님이 그때 보고 있던 방장 시각(f._vt, 입력에 실려 옴)의
  //   자리로 잠깐 되돌려 '맞았는지'만 본 뒤 곧바로 제자리에 돌려놓음. 피해·쓰러짐·차 부서짐은 돌려놓은 뒤(지금 자리)에 적용.
  // 되감는 폭은 LAG_MAX 초까지(더 느린 망은 그만큼만 봐줌 = 엄폐물 뒤로 숨은 사람이 한참 뒤에 맞는 일을 막음). 방장·봇·혼자 하기는 f._vt 가 없어 예전과 똑같음.
  // '_' 로 시작하는 값이라 방장 넘기기 백업(snapshotFull)에는 안 들어감
  const LAG_MAX = 0.5, LAG_N = 48;   // 0.5초 = 보간 0.17 + 입력 간격 0.07 + 오가는 망 0.26초까지. 두 기기 시험: 한쪽 20·60·120ms 는 달리는 상대 72·71·71%(옆걸음 77~78%), 200ms(왕복 0.4초)는 봐주는 폭을 넘어 예전처럼 빗나감(3%)
  function lagRecord(st) {
    const F = st.fighters, V = st.vehicles || [], nf = F.length, nv = V.length;
    let H = st._lag;
    if (!H || H.nf !== nf || H.nv !== nv) H = st._lag = { nf, nv, i: 0, n: 0, on: false, t: new Float64Array(LAG_N), f: new Float32Array(LAG_N * nf * 5), fl: new Uint8Array(LAG_N * nf), v: new Float32Array(LAG_N * nv * 4), sf: new Float64Array(nf * 4), sx: new Array(nf).fill(null), sv: new Float64Array(nv * 4), svOn: new Uint8Array(nv) };
    if (H.n) { const d = st.time - H.t[(H.i + LAG_N - 1) % LAG_N]; if (d <= 0 || d > 0.25) { H.i = 0; H.n = 0; } }   // 시각이 뒤로 감(방장 넘기기로 판을 되살림)·기록이 끊겼다 이어짐(손님이 다 나갔다 다시 들어옴) → 처음부터
    const k = H.i; H.t[k] = st.time;
    for (let j = 0, o = k * nf * 5; j < nf; j++, o += 5) { const c = F[j]; H.f[o] = c.x; H.f[o + 1] = c.y; H.f[o + 2] = c.z; H.f[o + 3] = c.yaw; H.f[o + 4] = c.lean || 0; H.fl[k * nf + j] = (c.alive ? 1 : 0) | (c.crouch ? 2 : 0) | (c.downed ? 4 : 0); }
    for (let j = 0, o = k * nv * 4; j < nv; j++, o += 4) { const v = V[j]; H.v[o] = v.x; H.v[o + 1] = v.y; H.v[o + 2] = v.z; H.v[o + 3] = v.yaw; }
    H.i = (k + 1) % LAG_N; if (H.n < LAG_N) H.n++;
  }
  // 쏜 사람 f 가 본 시각 vt(방장 초)의 자리로 다른 사람·탈것을 되돌림. 되돌렸으면 true → 맞았는지 본 뒤 꼭 lagFwd 로 돌려놓을 것(try/finally)
  function lagBack(st, f, vt) {
    const H = st._lag;
    if (!H || H.on || !(vt > 0) || H.n < 2) return false;
    const N = LAG_N, last = (H.i + N - 1) % N, first = (H.i + N - H.n) % N;
    const t = Math.max(vt, st.time - LAG_MAX, H.t[first]);
    if (!(t < H.t[last])) return false;   // 가장 새 기록보다 뒤를 봄(늦음이 거의 없음) → 지금 자리 그대로
    let b = last, a = (b + N - 1) % N;
    while (a !== first && H.t[a] > t) { b = a; a = (a + N - 1) % N; }
    const ta = H.t[a], tb = H.t[b], u = tb > ta ? clamp((t - ta) / (tb - ta), 0, 1) : 0, w = u < 0.5 ? a : b;
    const F = st.fighters, nf = H.nf, V = st.vehicles || [], nv = H.nv, A = H.f, B = H.v;
    for (let j = 0; j < nf; j++) {
      const c = F[j]; H.sx[j] = null;
      if (c === f || !c.alive) continue;
      if (!(H.fl[a * nf + j] & 1) || !(H.fl[b * nf + j] & 1)) continue;   // 그때는 쓰러져 있었음(라운드가 바뀌어 다시 나옴) → 지금 자리로
      const oa = (a * nf + j) * 5, ob = (b * nf + j) * 5;
      if (Math.abs(A[ob] - A[oa]) + Math.abs(A[ob + 2] - A[oa + 2]) > 3) continue;   // 두 칸 사이에 자리를 건너뜀(차에서 튕겨 나옴 등) → 지금 자리로
      const s = j * 4; H.sf[s] = c.x; H.sf[s + 1] = c.y; H.sf[s + 2] = c.z; H.sf[s + 3] = c.yaw; H.sx[j] = [c.lean, c.crouch, c.downed];
      c.x = A[oa] + (A[ob] - A[oa]) * u; c.y = A[oa + 1] + (A[ob + 1] - A[oa + 1]) * u; c.z = A[oa + 2] + (A[ob + 2] - A[oa + 2]) * u;
      c.yaw = A[oa + 3] + angDiff(A[oa + 3], A[ob + 3]) * u; c.lean = A[(w * nf + j) * 5 + 4];
      const fw = H.fl[w * nf + j]; c.crouch = !!(fw & 2); c.downed = !!(fw & 4);
    }
    for (let j = 0; j < nv; j++) {
      const v = V[j]; H.svOn[j] = 0;
      if (!v.alive) continue;
      const oa = (a * nv + j) * 4, ob = (b * nv + j) * 4;
      if (Math.abs(B[ob] - B[oa]) + Math.abs(B[ob + 2] - B[oa + 2]) > 3) continue;
      const s = j * 4; H.sv[s] = v.x; H.sv[s + 1] = v.y; H.sv[s + 2] = v.z; H.sv[s + 3] = v.yaw; H.svOn[j] = 1;
      v.x = B[oa] + (B[ob] - B[oa]) * u; v.y = B[oa + 1] + (B[ob + 1] - B[oa + 1]) * u; v.z = B[oa + 2] + (B[ob + 2] - B[oa + 2]) * u; v.yaw = B[oa + 3] + angDiff(B[oa + 3], B[ob + 3]) * u;
    }
    H.me = null;
    if (f.veh >= 0 && f.seat > 0) {   // 남이 모는 차에 탄 손님은 제 화면에서 제 자리도 그만큼 늦게 보임 → 총알이 나가는 자리도 그때 자리(fire)
      const oa = (a * nf + f.id) * 5, ob = (b * nf + f.id) * 5;
      if (Math.abs(A[ob] - A[oa]) + Math.abs(A[ob + 2] - A[oa + 2]) <= 3) H.me = [A[oa] + (A[ob] - A[oa]) * u, A[oa + 1] + (A[ob + 1] - A[oa + 1]) * u, A[oa + 2] + (A[ob + 2] - A[oa + 2]) * u];
    }
    H.on = true; return true;
  }
  // 맞은 자리를 '맞은 사람(차) 발밑에서 얼마나'로(판정한 그때 자리 기준). 화면은 지금 그려진 그 몸에 자국·피해 숫자를 붙임(달리는 사람 뒤 1~2m 허공에 뜨지 않게)
  const onOf = r => { const q = r.hit && (r.hit.target || r.hit.v); return q ? [r.x - q.x, r.y - q.y, r.z - q.z] : undefined; };
  function lagFwd(st) {
    const H = st._lag; if (!H || !H.on) return;
    const F = st.fighters, V = st.vehicles || [];
    for (let j = 0; j < H.nf; j++) { const x = H.sx[j]; if (!x) continue; const c = F[j], s = j * 4; c.x = H.sf[s]; c.y = H.sf[s + 1]; c.z = H.sf[s + 2]; c.yaw = H.sf[s + 3]; c.lean = x[0]; c.crouch = x[1]; c.downed = x[2]; H.sx[j] = null; }
    for (let j = 0; j < H.nv; j++) { if (!H.svOn[j]) continue; const v = V[j], s = j * 4; v.x = H.sv[s]; v.y = H.sv[s + 1]; v.z = H.sv[s + 2]; v.yaw = H.sv[s + 3]; H.svOn[j] = 0; }
    H.on = false;
  }
  const lagOf = (st, f) => f._vt > 0 ? clamp(st.time - f._vt, 0, LAG_MAX) : 0;   // 이 사람 화면이 방장보다 늦은 정도(초). 방장·봇은 0
  function fire(st, f, slot, def) {
    slot.mag--;
    f.shotsFired = (f.shotsFired || 0) + 1;
    f.fireCd = 60 / def.rpm;
    const lo = leanOffset(st, f, _lo);
    const ox = f.x + lo[0], oy = eyeOf(f) + lo[1], oz = f.z + lo[2];
    const spread = currentSpread(f, def);
    f.bloom = Math.min(0.035, (f.bloom || 0) + (def.auto ? 0.0035 : 0.008));   // 12/17 반동 무늬가 생겨 퍼짐 쌓임은 작게(실력 = 무늬 익히기)
    // 12/17 고정 반동 무늬: 지금 칸의 (위, 오른쪽) + 작은 무작위(판 rng) → 이 발의 방향. 쏜 뒤 칸 +1
    const firstStill = (f.rcK || 0) < 0.5 && f.onGround && f.moveSpd < 0.8 && !def.pellets && !(def.scope && !f.ads);
    const rc = recoilAt(def.id, f.rcK || 0, f.rcMul || 1, _rc), rj = ((RC[def.id] && RC[def.id].rcJ) || def.rcJ || 0.002) * (f.rcMul || 1) * (firstStill ? 0.35 : 1);
    const rOy = -rc[1] + (st.R() - 0.5) * rj, rOp = rc[0] + (st.R() - 0.5) * rj;
    f.rcK = Math.min(60, (f.rcK || 0) + 1); f.rcT = 0;
    const shots = [];
    const tierMul = TIERS[slot.tier || 0].mul;
    if (def.arrow) {   // 활: 화살이 실제로 날아감(stepArrows). 빠르기·세기는 당긴 만큼
      const p = drawPow(f.drawT || 0), V = lerp(ARROW.v0, ARROW.v, p), [dx, dy, dz] = aimDir(f, spread * lerp(1.7, 1, p), st.R, rOy, rOp), a = { id: Math.round(st.time * 1000) * 10 + f.id, by: f.id, w: def.id, mul: tierMul * lerp(ARROW.weak, 1, p), x: ox, y: oy, z: oz, vx: dx * V, vy: dy * V, vz: dz * V, t: 0, d: 0 };
      { const lg = lagOf(st, f); if (lg > 0) a.lag = lg; }   // 손님이 쏜 화살: 나는 내내 그 손님 화면만큼 늦은 자리의 사람과 견줌(stepArrows)
      st.arrows.push(a);
      st.events.push({ type: "arrow", f: f.id, id: a.id, w: def.id, x: ox, y: oy, z: oz, vx: a.vx, vy: a.vy, vz: a.vz });
      hearShot(st, f, def.quiet); return;
    }
    const pel = def.pellets || 1;
    const dmgBy = new Map();
    let vh = null, dh = null;
    const lagOn = lagBack(st, f, f._vt);   // 손님이 쏨: 그 손님이 보던 자리로(맞았는지 보는 동안만)
    try {
    const mv = lagOn ? st._lag.me : null, sx = mv ? mv[0] + ox - f.x : ox, sy = mv ? mv[1] + oy - f.y : oy, sz = mv ? mv[2] + oz - f.z : oz;
    for (let i = 0; i < pel; i++) {
      const [dx, dy, dz] = aimDir(f, spread, st.R, rOy, rOp);
      let rox = sx, roy = sy, roz = sz, remT = def.range * RANGE_X, totT = 0, penMul = 1, penN = 0, skipA = null, skipB = null;
      while (true) {
        const r = castRay(st, rox, roy, roz, dx, dy, dz, remT, f.id, true, skipA, skipB);   // 사거리 뒤로도 조금 더 날아감
        totT += r.t;
        // 12/18 얇은 판자벽·나무 문 관통(최대 2회, 관통할 때마다 피해 감소, 돌·콘크리트는 막힘)
        if (r.hit && r.hit.kind === "collider" && r.hit.c.pen > 0 && penN < 2 && remT - r.t > 0.2) {
          shots.push({ x: r.x, y: r.y, z: r.z, kind: "collider", tgt: -1, head: false, tag: r.hit.c.tag, pen: 1 });
          if (r.hit.c.dr != null) (dh || (dh = [])).push([r.hit.c.dr, def.dmg * tierMul * fallMul(def, totT) * penMul, dx, dz]);
          penMul *= r.hit.c.pen;
          if (penN === 0) skipA = r.hit.c; else skipB = r.hit.c;
          penN++;
          rox = r.x + dx * 0.02; roy = r.y + dy * 0.02; roz = r.z + dz * 0.02;
          remT -= r.t + 0.02;
          continue;
        }
        shots.push({ x: r.x, y: r.y, z: r.z, kind: r.hit ? r.hit.kind : "none", tgt: r.hit && r.hit.target ? r.hit.target.id : -1, head: !!(r.hit && r.hit.head), tag: r.hit && r.hit.c ? r.hit.c.tag : undefined, pen: penN > 0 ? 1 : 0, v: r.hit && r.hit.v ? r.hit.v.id : undefined, on: onOf(r) });
        if (r.hit && r.hit.c && r.hit.c.rg) rangeShot(st, f, r.hit.c, r, def, totT);
        if (r.hit && r.hit.c && r.hit.c.dr != null) (dh || (dh = [])).push([r.hit.c.dr, def.dmg * tierMul * fallMul(def, totT) * penMul, dx, dz]);
        if (r.hit && r.hit.kind === "veh") { const m = fallMul(def, totT); (vh || (vh = [])).push([r.hit.v, def.dmg * tierMul * m * penMul, r.x, r.y, r.z, onOf(r)]); }   // 차 피해는 아래에서(자리를 돌려놓은 뒤)
        if (r.hit && r.hit.kind === "fighter") {
          const m = fallMul(def, totT);
          const d = def.dmg * tierMul * m * penMul * (r.hit.head ? def.head : r.hit.leg ? LEG_MUL : 1);
          const e = dmgBy.get(r.hit.target) || { d: 0, head: false, leg: true, pen: false, x: r.x, y: r.y, z: r.z, on: onOf(r) };
          e.d += d; e.head = e.head || r.hit.head; e.leg = e.leg && r.hit.leg; e.pen = e.pen || penN > 0; dmgBy.set(r.hit.target, e);
        }
        break;
      }
    }
    } finally { if (lagOn) lagFwd(st); }
    if (dh) for (const h of dh) doorHurt(st, st.world.doors[h[0]], h[1], f, h[2], h[3]);
    if (vh) for (const h of vh) vehDamage(st, h[0], h[1], f, { x: h[2], y: h[3], z: h[4], on: h[5], w: def.id });
    st.events.push({ type: "shot", f: f.id, w: def.id, ox, oy, oz, shots });
    // 12/15 검수: 사람이 쏜 총알이 봇 곁 3m 안으로 스치거나 옆에 박혀도(봇끼리는 판 흐름 때문에 예전대로) '맞은 것'처럼 쏜 사람을 알아챔(예전엔 12m 뒤에서 25발을 쏴도 2초 동안 줍기만 함). 돌아보고 겨누는 데는 여전히 반응 시간이 걸림
    for (const o of st.fighters) {
      if (f.isBot || !o.ai || o === f || !o.alive || sameTeam(st, o, f) || Math.abs(o.x - ox) > 400 || Math.abs(o.z - oz) > 400) continue;
      const cy = o.y + 1;
      for (const s of shots) {
        const sx = s.x - ox, sy = s.y - oy, sz = s.z - oz, L2 = sx * sx + sy * sy + sz * sz || 1;
        const u = clamp(((o.x - ox) * sx + (cy - oy) * sy + (o.z - oz) * sz) / L2, 0, 1);
        if (Math.hypot(ox + sx * u - o.x, oy + sy * u - cy, oz + sz * u - o.z) < 3) { o.ai.threat = f.id; o.ai.threatT = st.time; o.ai.heard = { x: f.x, z: f.z, t: st.time, id: f.id }; break; }
      }
    }
    if (dmgBy.size > 0) { f.shotsHit = (f.shotsHit || 0) + 1; if (st.range) rangeCount(st, f); }
    for (const [t, e] of dmgBy) applyDamage(st, f, t, e.d, { head: e.head, leg: e.leg, pen: e.pen, w: def.id, x: e.x, y: e.y, z: e.z, on: e.on });
    // 총소리 듣기(봇)
    hearShot(st, f, 90);
  }
  function hearShot(st, f, r) { for (const o of st.fighters) if (o.ai && o !== f && o.alive && Math.hypot(o.x - f.x, o.z - f.z) < r) { o.ai.heard = { x: f.x, z: f.z, t: st.time, id: f.id }; } }
  // 화살: 1/60초씩 날며 떨어짐. 처음 닿은 것에 꽂힘(사람·차·벽·땅)
  function stepArrows(st, dt) {
    const L = st.arrows;
    for (let i = L.length - 1; i >= 0; i--) {
      const a = L[i], W = WEAPONS[a.w], f = st.fighters[a.by];
      a.vy -= ARROW.g * dt; a.t += dt;
      const sp = Math.hypot(a.vx, a.vy, a.vz), dl = sp * dt, dx = a.vx / sp, dy = a.vy / sp, dz = a.vz / sp;
      const lagOn = a.lag > 0 && lagBack(st, f, st.time - a.lag); let r, on;
      try { r = castRay(st, a.x, a.y, a.z, dx, dy, dz, dl, a.by, true); on = onOf(r); } finally { if (lagOn) lagFwd(st); }
      if (!r.hit) { a.x += dx * dl; a.y += dy * dl; a.z += dz * dl; a.d += dl; if (a.t > ARROW.life || a.y < -3) L.splice(i, 1); continue; }
      a.d += r.t; L.splice(i, 1);
      const k = r.hit.kind, e = { type: "arrowHit", id: a.id, f: a.by, w: a.w, x: r.x, y: r.y, z: r.z, dx, dy, dz, kind: k, tgt: r.hit.target ? r.hit.target.id : -1, head: !!r.hit.head, tag: r.hit.c ? r.hit.c.tag : undefined, v: r.hit.v ? r.hit.v.id : undefined, on };
      st.events.push(e);
      if (r.hit.c && r.hit.c.rg) rangeShot(st, f, r.hit.c, r, W, a.d);
      const dmg = W.dmg * a.mul * fallMul(W, a.d);
      if (r.hit.c && r.hit.c.dr != null) doorHurt(st, st.world.doors[r.hit.c.dr], dmg, f, dx, dz);
      if (k === "veh") vehDamage(st, r.hit.v, dmg, f, { x: r.x, y: r.y, z: r.z, on, w: a.w });
      else if (k === "fighter") { f.shotsHit = (f.shotsHit || 0) + 1; if (st.range) rangeCount(st, f); applyDamage(st, f, r.hit.target, dmg * (r.hit.head ? W.head : r.hit.leg ? LEG_MUL : 1), { head: r.hit.head, leg: r.hit.leg, w: a.w, x: r.x, y: r.y, z: r.z, on }); }
      for (const o of st.fighters) if (o.ai && o.alive && !sameTeam(st, o, f) && o !== f && Math.hypot(o.x - r.x, o.z - r.z) < 3) { o.ai.threat = f.id; o.ai.threatT = st.time; }   // 옆에 꽂히면 알아챔
    }
  }
  // 노: 누르면 뒤로 젖혔다가(wind) 앞을 훑으며 침. 부채꼴 다섯 갈래 가운데 가장 가까운 사람 하나
  function meleeHit(st, f, W) {
    let best = null, wall = null; const tm = TIERS[(f.slots[f.cur] && f.slots[f.cur].tier) || 0].mul;
    const lagOn = lagBack(st, f, f._vt);
    try {
    for (const o of [0, -0.5, 0.5, -1, 1]) {
      const [dx, dy, dz] = aimDir({ yaw: f.yaw + o * W.arc, pitch: f.pitch }, 0, st.R), r = castRay(st, f.x, eyeOf(f), f.z, dx, dy, dz, W.range, f.id);
      if (!r.hit) continue;
      if (r.hit.kind === "fighter") { if (!best || r.t < best.t) { best = r; best.on = onOf(r); } } else if (!o) { wall = r; wall.on = onOf(r); }
    }
    } finally { if (lagOn) lagFwd(st); }
    const r = best || wall;
    st.events.push({ type: "swingHit", f: f.id, w: W.id, hit: best ? 1 : wall ? 2 : 0, x: r ? r.x : 0, y: r ? r.y : 0, z: r ? r.z : 0, tgt: best ? best.hit.target.id : -1, v: !best && wall && wall.hit.v ? wall.hit.v.id : undefined, on: r ? r.on : undefined, tag: !best && wall && wall.hit.c ? wall.hit.c.tag : undefined });
    if (best) applyDamage(st, f, best.hit.target, W.dmg * tm, { how: "melee", w: W.id, x: best.x, y: best.y, z: best.z, on: best.on });
    else if (wall && wall.hit.kind === "veh") vehDamage(st, wall.hit.v, W.dmg * 0.4, f, { x: r.x, y: r.y, z: r.z, on: r.on, w: W.id });
    else if (wall && wall.hit.c && wall.hit.c.rg) rangeShot(st, f, wall.hit.c, wall, W, wall.t);
    else if (wall && wall.hit.c && wall.hit.c.dr != null) doorHurt(st, st.world.doors[wall.hit.c.dr], W.dmg * tm, f, -Math.sin(f.yaw), -Math.cos(f.yaw));
    hearShot(st, f, best || wall ? 12 : 5);
  }
  function melee(st, f, W) {
    if (W && W.wind) { f.fireCd = 60 / W.rpm; f.swT = W.wind; st.events.push({ type: "swing", f: f.id, w: W.id }); return; }
    f.fireCd = 60 / WEAPONS.fist.rpm;
    const [dx, dy, dz] = aimDir(f, 0, st.R);
    const lagOn = lagBack(st, f, f._vt); let r, on;
    try { r = castRay(st, f.x, eyeOf(f), f.z, dx, dy, dz, WEAPONS.fist.range, f.id); on = onOf(r); } finally { if (lagOn) lagFwd(st); }
    st.events.push({ type: "punch", f: f.id, hit: !!(r.hit && r.hit.kind === "fighter") });
    if (r.hit && r.hit.c && r.hit.c.dr != null) doorHurt(st, st.world.doors[r.hit.c.dr], WEAPONS.fist.dmg, f, dx, dz);
    if (r.hit && r.hit.kind === "fighter") applyDamage(st, f, r.hit.target, WEAPONS.fist.dmg, { how: "fist", w: "fist", x: r.x, y: r.y, z: r.z, on });
  }
  // 콩알탄 던지기(12/13 BK '누르고 거리를 정하고 던지는 방식'): 누르는 동안 손에 들고 놓으면 던짐(12/27 BK: 날아갈 길 미리보기는 없앰).
  // 거리는 보는 높낮이(pitch)로 정함 → 입력에 이미 있는 값이라 같이 하기에서도 따로 보낼 것이 없음
  const FRAG_V = 21, FRAG_UP = 0.2;
  // 12/21 BK '뛰면서 던지면 더 멀리'(세밀함): 던질 때 내 몸 빠르기의 70%(MOM_K, 예전 50%)가 실림(앞으로 달리면 멀리, 옆으로 걸으면 그쪽으로 휨, 뒷걸음은 짧게)
  // + 달리며(sprint) 던지면 도움닫기로 팔 힘 RUNUP 배. 봇(fragPitchFor)·거리 재기(fragPath)도 같은 식
  // 12/27 점프하며 던지면(솟는 동안) 솟는 빠르기의 JUMP_K 만큼 위로 더 실려 조금 더 멀리(제자리 25 → 29m, 꼭대기나 내려올 때는 안 실림 = 때를 맞추는 기술)
  const MOM_K = 0.7, RUNUP = 1.06, JUMP_K = 0.45;
  // 12/21 콩알탄 익히기: 손에서 오래 쥐면(핀 뽑힌 뒤) 던진 뒤 남은 시간이 그만큼 짧아짐. 최대 COOK_MAX 초(남는 시간 최소 0.8초, 손에서 터지지는 않음)
  const COOK_MAX = 1.6;
  function runUp(f) { return f.sprint && f.veh < 0 ? RUNUP : 1; }
  function fragLaunch(f, out) {
    const a = clamp(f.pitch + FRAG_UP, -1.2, 1.35), cp = Math.cos(a), V = FRAG_V * runUp(f);
    out.x = f.x; out.y = eyeOf(f) - 0.1; out.z = f.z;
    out.vx = -Math.sin(f.yaw) * cp * V + (f.vx || 0) * MOM_K; out.vy = Math.sin(a) * V + 1 + (f.onGround === false && f.vy > 0 ? f.vy * JUMP_K : 0); out.vz = -Math.cos(f.yaw) * cp * V + (f.vz || 0) * MOM_K;
    return out;
  }
  function cookOf(f) { const c = +(f.input && f.input.cook) || 0; return c > 0 ? Math.min(COOK_MAX, c) : 0; }
  function throwFrag(st, f) {
    f.frags--; f.throwCd = 1.0; f.fireCd = Math.max(f.fireCd, 0.5);
    const ck = cookOf(f), g = fragLaunch(f, { id: st.time + f.id * 0.001, by: f.id, t: THROW.fuse - ck });
    st.grenades.push(g);
    st.events.push({ type: "throw", f: f.id, g, ck: Math.round(ck * 10) / 10, run: runUp(f) > 1 ? 1 : 0 });
  }
  // 연막탄: 같은 길(같은 던지기 계산), 1.6초 뒤 연기
  function throwSmoke(st, f) {
    f.smokes--; f.throwCd = 1.0; f.fireCd = Math.max(f.fireCd, 0.5);
    const g = fragLaunch(f, { id: st.time + f.id * 0.001 + 0.0005, by: f.id, t: SMOKE.fuse, kind: "smoke" });
    st.grenades.push(g);
    st.events.push({ type: "throw", f: f.id, g, smoke: 1, run: runUp(f) > 1 ? 1 : 0 });
  }
  function throwFlash(st, f) {
    f.flashes--; f.throwCd = 1.0; f.fireCd = Math.max(f.fireCd, 0.5);
    const g = fragLaunch(f, { id: st.time + f.id * 0.001 + 0.0007, by: f.id, t: FLASH.fuse, kind: "flash" });
    st.grenades.push(g);
    st.events.push({ type: "throw", f: f.id, g, flash: 1, run: runUp(f) > 1 ? 1 : 0 });
  }
  // 이 자리에서 터지면 이 사람이 몇 초 눈부신지(0 = 안전)
  function flashOn(st, g, f) {
    const ey = eyeOf(f), dx = g.x - f.x, dy = g.y + 0.25 - ey, dz = g.z - f.z, d = Math.hypot(dx, dy, dz) || 0.01;
    if (d > FLASH.radius) return 0;
    if (d > 0.6 && castRay(st, f.x, ey, f.z, dx / d, dy / d, dz / d, Math.max(0.1, d - 0.35), f.id, false).hit) return 0;
    const cp = Math.cos(f.pitch), look = (-Math.sin(f.yaw) * cp * dx + Math.sin(f.pitch) * dy - Math.cos(f.yaw) * cp * dz) / d;   // 1 = 똑바로 봄, -1 = 등짐
    const face = 0.22 + 0.78 * smooth(-0.35, 0.65, look), near = d < 6 ? 1 : 1 - 0.75 * (d - 6) / (FLASH.radius - 6);
    return FLASH.dur * face * near;
  }
  // 한 단계 움직임(벽에 튕김·땅에 통통). 반환: 이번에 땅·벽에 닿았는지
  // 12/21 바닥마다 다르게 튐(세밀함): [튀는 정도, 구를 때 남는 빠르기]. 0 풀 · 1 모래(푹 박혀 거의 멈춤) · 2 나무(통) · 3 돌(딱 튕김) · 4 물(첨벙, 가라앉음)
  const NADE_B = [[0.3, 0.55], [0.1, 0.3], [0.42, 0.7], [0.52, 0.78], [0, 0.2]];
  function nadeSurf(w, x, z, gh) {
    const h = heightAt(w, x, z);
    if (h < -0.15 && gh < 0.05) return 4;
    if (roomAt(w, x, z, 0) >= 0) return 2;
    if (w.town || w.arena || gh > h + 0.25) return 3;
    return h < 1.8 ? 1 : 0;
  }
  function fragMove(w, g, dt) {
    g.vy -= 20 * dt;
    if (g.wet) { const k = Math.max(0, 1 - 4 * dt); g.vx *= k; g.vz *= k; if (g.vy < -2.5) g.vy = -2.5; }   // 물속: 느리게 가라앉음
    let nx = g.x + g.vx * dt, ny = g.y + g.vy * dt, nz = g.z + g.vz * dt, bump = false;
    const seaG = w.tide ? w.sea : 0; if (!g.wet && g.y >= seaG && ny < seaG && heightAt(w, nx, nz) < seaG - 0.15) { g.wet = 1; g.sf = 4; g.vx *= 0.25; g.vz *= 0.25; g.vy *= 0.15; ny = seaG - 0.01; bump = true; }   // 물 위에 떨어짐: 첨벙(튀지 않음)
    { const ri = roomAt(w, nx, nz, 0);   // 집 안: 천장에 튕김(지붕 속으로 들어가 사라지거나 지붕 위로 빠져나가던 것, 12/14)
      if (ri >= 0) { const r = w.rooms[ri]; if (g.y < r.ceil && ny > r.ceil - 0.1 && !(r.hole && inHole(r, nx, nz))) { ny = r.ceil - 0.1; if (g.vy > 0) g.vy = -g.vy * 0.35; bump = true; } } }
    for (const idx of collidersNear(w, nx, nz)) {
      const c = w.colliders[idx];
      if (c.rf && g.y < c.y0 && ny >= c.y0 && pushOut(c, nx, nz, 0.1)) { ny = c.y0 - 0.1; if (g.vy > 0) g.vy = -g.vy * 0.35; bump = true; continue; }   // 처마 밑에서 위로: 지붕 밑면에 튕김
      if (ny > c.y1 || ny < c.y0 || c.vo || (c.win && winGap(c, nx, ny, nz))) continue;   // 차 문턱 막대는 무시, 창문 구멍은 지나감
      if (pushOut(c, nx, nz, 0.1)) { nx = g.x; nz = g.z; g.vx *= -0.4; g.vz *= -0.4; bump = true; break; }
    }
    const gh = groundAt(w, nx, nz, ny + 0.3);
    if (ny < gh + 0.08) { const sf = g.wet ? 4 : nadeSurf(w, nx, nz, gh), B = NADE_B[sf]; if (g.vy < -2) { bump = true; g.sf = sf; } ny = gh + 0.08; g.vy = Math.abs(g.vy) * B[0]; g.vx *= B[1]; g.vz *= B[1]; if (g.vy < 0.8) g.vy = 0; }
    g.x = nx; g.y = ny; g.z = nz;
    return bump;
  }
  // 손을 떠나 터질 때까지 자리 목록(첫 땅 닿는 곳 = land). 12/27부터 화면에는 안 그림 → 시험에서 던진 거리를 잴 때 씀
  function fragPath(st, f, out, step = 1 / 30, fuse = THROW.fuse) {
    const g = fragLaunch(f, {}); out.length = 0; let land = null;
    for (let t = 0; t <= fuse + 1e-6; t += step) {
      out.push(g.x, g.y, g.z);
      const n = Math.max(1, Math.round(step * 60)); let b = false;
      for (let k = 0; k < n; k++) b = fragMove(st.world, g, 1 / 60) || b;
      if (b && !land) land = { x: g.x, y: g.y, z: g.z, t };
    }
    out.push(g.x, g.y, g.z);
    return { land, end: { x: g.x, y: g.y, z: g.z } };
  }
  // 봇: 이 거리·높이 차에 떨어지려면 얼마나 위를 보고 던질지(평지 근사, 가장 낮은 궤적)
  // vf = 내 몸 빠르기 중 과녁 쪽 몫(m/s), run = 도움닫기 배(사람과 같은 던지기 규칙)
  function nadeVf(f, tx, tz) { const dx = tx - f.x, dz = tz - f.z, l = Math.hypot(dx, dz) || 1; return ((f.vx || 0) * dx + (f.vz || 0) * dz) / l; }
  function fragPitchFor(d, dh, vf = 0, run = 1) {
    let best = 0, be = 1e9;
    for (let p = -0.6; p <= 0.9; p += 0.02) {
      const a = p + FRAG_UP, vx = Math.cos(a) * FRAG_V * run + vf * MOM_K, vy = Math.sin(a) * FRAG_V * run + 1;
      const disc = vy * vy + 2 * 20 * (1.5 - dh); if (disc < 0) continue;
      const t = (vy + Math.sqrt(disc)) / 20, e = Math.abs(vx * t - d);
      if (e < be) { be = e; best = p; }
    }
    return best;
  }
  function stepGrenades(st, dt) {
    const w = st.world;
    for (let i = st.grenades.length - 1; i >= 0; i--) {
      const g = st.grenades[i];
      if (fragMove(w, g, dt) && !g.quiet) st.events.push({ type: "fragBounce", x: g.x, y: g.y, z: g.z, s: g.sf || 0 });
      g.t -= dt;
      if (g.t <= 0 && g.kind === "smoke") {   // 연기: 피해 없음
        st.grenades.splice(i, 1);
        const gy = groundAt(w, g.x, g.z, g.y + 0.3);
        st.smokes.push({ id: g.id, x: g.x, y: gy, z: g.z, t0: st.time });
        if (st.smokes.length > 16) st.smokes.shift();
        st.events.push({ type: "smokePop", x: g.x, y: g.y, z: g.z });
        continue;
      }
      if (g.t <= 0 && g.kind === "flash") {
        st.grenades.splice(i, 1);
        const B = [];
        for (const f of st.fighters) { if (!f.alive || f.dummy) continue; const s = flashOn(st, g, f); if (s > 0.15) { f.blindT = Math.max(f.blindT || 0, s); B.push([f.id, Math.round(s * 100) / 100]); } if (f.ai) f.ai.heard = { x: g.x, z: g.z, t: st.time, id: g.by }; }
        st.events.push({ type: "flashPop", x: g.x, y: g.y, z: g.z, by: g.by, B });
        continue;
      }
      if (g.t <= 0) {
        st.grenades.splice(i, 1);
        st.events.push({ type: "boom", x: g.x, y: g.y, z: g.z });
        if (st.range) rangeBoom(st, g);
        const by = st.fighters.find(f => f.id === g.by);
        doorBoom(st, g, by);
        const H = [];   // 한 번에 터진 폭발: 피해를 먼저 다 재고, 더 크게 다친 사람부터 줌(마지막 둘이 같이 쓰러질 때 번호가 아니라 덜 다친 쪽이 남음)
        for (const f of st.fighters) {
          if (!f.alive) continue;
          const d = Math.hypot(f.x - g.x, f.y + 0.9 - g.y, f.z - g.z);
          if (d > THROW.radius) continue;
          // 벽 뒤는 안전
          const dx = f.x - g.x, dy = f.y + 1 - (g.y + 0.3), dz = f.z - g.z, dl = Math.hypot(dx, dy, dz) || 1;
          const r = castRay(st, g.x, g.y + 0.3, g.z, dx / dl, dy / dl, dz / dl, Math.max(0.1, dl - 0.4), -1, false);
          if (r.hit) continue;
          const inJeep = f.veh >= 0 && st.vehicles[f.veh].kind === "jeep";
          const dm = fragDmg(d) * (inJeep ? 0.7 : 1), e = dm * botMul(st, by, f);
          H.push({ f, dm, left: f.hp + Math.min(f.armor || 0, e * 0.55) - e });
        }
        H.sort((a, b) => a.left - b.left);
        for (const { f, dm } of H) applyDamage(st, by, f, dm, { how: "frag", w: "frag", x: f.x, y: f.y + 1, z: f.z, on: [0, 1, 0] });
        for (const v of st.vehicles || []) { if (!v.alive) continue; const d = Math.hypot(v.x - g.x, v.z - g.z); if (d < THROW.radius + 1) { const k = 1 - d / (THROW.radius + 1); vehDamage(st, v, THROW.vdmg * 1.6 * (0.3 + 0.7 * k), by, { x: v.x, y: v.y + 1, z: v.z, w: "frag" }); } }
        for (const o of st.fighters) if (o.ai) o.ai.heard = { x: g.x, z: g.z, t: st.time, id: g.by };
      }
    }
  }


  // ───────── 탈것: 지프·오토바이(12/13 BK '1.7배 넓히고 차·오토바이'). 방장 쪽 시뮬레이션이 정함 ─────────
  // 자리: 지프 4(운전 + 셋, 손님은 쏠 수 있음) · 오토바이 2(운전 + 뒷자리, 뒷자리만 쏨). 지붕·문 없음: 허리 위로는 탄 사람이 맞음.
  // 12/22 BK '서서히 가속되면서 자동차·모터사이클 게임처럼': 밟는 힘이 차오르고(thUp) 단(gears)마다 힘이 빠졌다 붙고 최고 속도에 가까울수록 더디게 오름.
  // 꺾으면 몸이 옆으로 밀리고(v.lat) 바퀴가 붙잡음(grip). 멈춤을 누른 채 꺾으면 뒤가 미끄러짐. 오토바이는 빠르기·꺾기만큼 안쪽으로 누움(leanOf).
  // 물리는 오락실식: 땅을 따라 미끄러지듯, 뒤집힘 없음. 비탈은 느려지고 물은 멈추고 건물·나무·바위·사람에 막힘.
  const VEH = {
    jeep: { len: 3.6, hw: 0.92, hd: 1.8, bodyH: 1.05, maxV: 22, rev: 6, acc: 7.2, brake: 15, turn: 1.2, hp: 900, gears: [6, 11.5, 17], shift: 0.24, thUp: 1.7, grip: 9, latA: 11.5, stK: 4.2, circ: [-1.0, 0, 1.0], cr: 0.95,
      seats: [[-0.42, 0.95, -0.05], [0.42, 0.95, -0.05], [-0.42, 0.75, 1.0], [0.42, 0.75, 1.0]], exitR: 1.9 },   // 자리 높이 = 방석 윗면(m). 지프 뒤 둘은 짐칸 바닥에 서서 쏨(앉으면 뒤 철봉에 눈앞이 가림)
    moto: { len: 2.1, hw: 0.36, hd: 1.0, bodyH: 0.78, maxV: 28, rev: 4, acc: 8.8, brake: 14, turn: 1.75, hp: 350, gears: [5.5, 10.5, 16, 21.5], shift: 0.13, thUp: 2.0, grip: 10, latA: 14.5, stK: 5, circ: [-0.55, 0.55], cr: 0.48,
      seats: [[0, 0.85, 0.05], [0, 0.92, 0.55]], exitR: 1.2 },
  };
  const RUN_CD = 1.2;
  const VEH_PASS = { crate: 1, barrel: 1, bale: 1, rack: 1, furn: 1 };
  function spawnVehicles(st) {
    const w = st.world, R = rng(st.seed * 53 + 11), out = [];
    const want = [["jeep", 6], ["moto", 8]];
    for (const [kind, n] of want) for (let k = 0; k < n; k++) {
      for (let t = 0; t < 80; t++) {
        const rd = w.roads[Math.floor(R() * w.roads.length)], i = 2 + Math.floor(R() * Math.max(1, rd.pts.length - 5));
        const a = rd.pts[i], b = rd.pts[i + 1]; if (!b) continue;
        const side = (R() < 0.5 ? -1 : 1) * 3.4;
        const dx = b[0] - a[0], dz = b[1] - a[1], L = Math.hypot(dx, dz) || 1;
        const x = a[0] - dz / L * side, z = a[1] + dx / L * side;   // 길 가장자리(가운데는 비워 둠)
        if (heightAt(w, x, z) < 1.2 || slopeAt(w, x, z) > 0.3 || blockedAt(w, x, z, 2.2)) continue;
        if (out.some(o => Math.hypot(o.x - x, o.z - z) < 30)) continue;
        if (w.landmarks.some(l => Math.hypot(l.x - x, l.z - z) < l.r * 0.6)) continue;
        const yaw = Math.atan2(-dx, -dz) + (R() < 0.5 ? Math.PI : 0);
        const D = VEH[kind];
        out.push({ id: out.length, kind, x, z, y: heightAt(w, x, z), yaw, v: 0, steer: 0, hp: D.hp, alive: true, seats: new Array(D.seats.length).fill(-1), runCd: {}, deadT: 0, lastBy: -1, spin: 0 });
        break;
      }
    }
    return out;
  }
  const _vb = { t: "box", x: 0, z: 0, hw: 0, hd: 0, rot: 0, cos: 1, sin: 0, y0: 0, y1: 0, br: 0 };
  function vehBox(v) {   // 몸통 상자(충돌·총알), 회전은 yaw 그대로(z 가 앞뒤)
    const D = VEH[v.kind];
    _vb.x = v.x; _vb.z = v.z; _vb.hw = D.hw; _vb.hd = D.hd; _vb.rot = v.yaw; _vb.cos = Math.cos(v.yaw); _vb.sin = Math.sin(v.yaw);
    _vb.y0 = v.y + 0.12; _vb.y1 = v.y + D.bodyH; _vb.br = Math.hypot(D.hw, D.hd);
    return _vb;
  }
  function vehAt(st, x, z, r) {
    for (const v of st.vehicles || []) { if (Math.abs(v.x - x) > 4 || Math.abs(v.z - z) > 4) continue; if (pushOut(vehBox(v), x, z, r)) return true; }
    return false;
  }
  function vehTeam(st, v) { for (const id of v.seats) if (id >= 0) return st.fighters[id].team; return null; }
  function vehicleNear(st, f, maxD = 2.6) {
    let best = null, bd = 1e9;
    for (const v of st.vehicles || []) {
      if (!v.alive || !v.seats.includes(-1)) continue;
      if (Math.abs(f.y - v.y) > 2.5) continue;
      const D = VEH[v.kind], c = Math.cos(v.yaw), s = Math.sin(v.yaw), dx = f.x - v.x, dz = f.z - v.z;
      const lx = dx * c - dz * s, lz = dx * s + dz * c;
      const d = Math.hypot(Math.max(0, Math.abs(lx) - D.hw), Math.max(0, Math.abs(lz) - D.hd));
      if (d < maxD && d < bd) { bd = d; best = v; }
    }
    return best;
  }
  function enterVehicle(st, f, v) {
    if (!v.alive || f.veh >= 0) return false;
    let seat = v.seats[0] < 0 ? 0 : v.seats.indexOf(-1);
    if (seat < 0) return false;
    const t = vehTeam(st, v); if (t != null && st.teamMode && t !== f.team) return false;   // 다른 팀이 탄 차엔 못 탐
    if (t != null && !st.teamMode) return false;   // 혼자(각자): 남이 탄 차엔 못 탐
    v.seats[seat] = f.id; f.veh = v.id; f.seat = seat; f.reloadT = 0; f.healT = 0; f.drawT = 0; f.ads = false; f.sprint = false; f.vx = f.vz = f.vy = 0;
    st.events.push({ type: "vEnter", f: f.id, v: v.id, seat });
    placeOccupants(st, v);
    return true;
  }
  function exitVehicle(st, f, forced) {
    const v = st.vehicles[f.veh]; if (!v) { f.veh = -1; f.seat = -1; return; }
    v.seats[f.seat] = -1;
    const D = VEH[v.kind], c = Math.cos(v.yaw), s = Math.sin(v.yaw), w = st.world;
    const side = D.seats[f.seat][0] >= 0 ? 1 : -1;
    let px = f.x, pz = f.z;
    for (const [lx, lz] of [[side * (D.hw + 0.9), 0], [-side * (D.hw + 0.9), 0], [0, D.hd + 1], [0, -D.hd - 1], [side * (D.hw + 1.8), 0.5], [-side * (D.hw + 1.8), -0.5]]) {
      const x = v.x + lx * c + lz * s, z = v.z - lx * s + lz * c;
      if (!blockedAt(w, x, z, 0.4) && !vehAt(st, x, z, 0.4) && heightAt(w, x, z) > -1.2) { px = x; pz = z; break; }   // 옆에 선 다른 차 속에 내리지 않게
    }
    f.x = px; f.z = pz; f.y = Math.max(groundAt(w, px, pz, v.y + 2), v.y); f.vy = 0; f.onGround = false;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw); f.vx = fx * v.v * 0.4; f.vz = fz * v.v * 0.4;
    st.events.push({ type: "vExit", f: f.id, v: v.id, seat: f.seat, forced: !!forced });
    f.veh = -1; f.seat = -1; f.crouch = false;
  }
  // 앉은 사람: 몸은 차가 옮김(placeOccupants). 여기선 바라보는 방향만
  function seatedMove(st, f, dt) {
    const inp = f.input;
    f.yaw = inp.yaw; f.pitch = clamp(inp.pitch, -1.2, 1.0);
    const sv = st.vehicles[f.veh];
    if (f.wind > 0) f.wind = Math.max(0, f.wind - dt * 0.67); f.runT = 0; f.landT = 0;
    f.crouch = !(sv && sv.kind === "jeep" && f.seat >= 2); f.sprint = false; f.ads = !!inp.ads && f.seat > 0 && f.healT <= 0;
    f.onGround = true; f.fallT = 0; f.vy = 0;
    const v = st.vehicles[f.veh]; f.moveSpd = v ? Math.abs(v.v) : 0;
  }
  // 지금 빠르기에서 꺾을 수 있는 빠르기(라디안/초): 느리면 핸들 각, 빠르면 옆으로 버티는 힘(latA)이 정함
  function turnRate(v) { const D = VEH[v.kind], sp = Math.abs(v.v); return Math.min(D.turn * Math.min(1, sp / 4.5), D.latA / Math.max(1, sp)); }
  // 오토바이가 누운 각(왼쪽 +). 꺾기·빠르기에서 바로 나오는 값이라 방장·친구 화면이 같고, 그림·탄 사람 맞는 자리가 같이 씀
  // 12/22 23:06 BK '오토바이가 엄청 기울던데 적응이 안되더라': 조금만 꺾어도 바로 35° 눕던 것 → 옆으로 버티는 힘에 비례해 천천히, 가장 세게 꺾어도 16°
  const LEAN_MAX = 0.28;
  function leanOf(v) { return v.kind === "moto" ? clamp(v.steer * turnRate(v) * Math.abs(v.v) / VEH.moto.latA, -1, 1) * LEAN_MAX : 0; }
  function placeOccupants(st, v) {
    const D = VEH[v.kind], c = Math.cos(v.yaw), s = Math.sin(v.yaw), ln = leanOf(v), lnX = -Math.sin(ln) * 1.25, lnY = (1 - Math.cos(ln)) * 1.25;   // 누우면 몸통도 같이 옮겨 맞는 자리 = 그려진 자리
    for (let i = 0; i < v.seats.length; i++) {
      const id = v.seats[i]; if (id < 0) continue;
      const f = st.fighters[id], [sx, ly, lz] = D.seats[i], lx = sx + lnX;
      f.x = v.x + lx * c + lz * s; f.z = v.z - lx * s + lz * c; f.y = v.y + ly - lnY;
      f.vx = -Math.sin(v.yaw) * v.v; f.vz = -Math.cos(v.yaw) * v.v;
    }
  }
  function vehDamage(st, v, dmg, att, opt = {}) {
    if (!v.alive || st.over || dmg <= 0) return;
    const t = vehTeam(st, v);
    if (att && t != null && (st.teamMode ? att.team === t : v.seats.includes(att.id))) return;   // 우리 편(혼자면 자기) 총알은 우리 차를 안 다치게
    v.hp -= dmg; v.lastBy = att ? att.id : -1;
    st.events.push({ type: "vHit", v: v.id, att: att ? att.id : -1, dmg: Math.round(dmg), x: opt.x, y: opt.y, z: opt.z, on: opt.on });
    if (att) att.dmgDone += dmg * 0.25;
    if (v.hp <= 0) destroyVehicle(st, v, att);
  }
  // 부서짐: 연기 + 밝은 조각(island.js), 탄 사람은 튕겨 나가며 35 피해(조끼 적용, 바로 죽이지는 않음)
  function destroyVehicle(st, v, att) {
    v.alive = false; v.hp = 0; v.v = 0; v.deadT = st.time;
    st.events.push({ type: "vBoom", v: v.id, att: att ? att.id : -1, x: v.x, y: v.y, z: v.z });
    for (const id of v.seats.slice()) {
      if (id < 0) continue; const f = st.fighters[id];
      exitVehicle(st, f, true);
      if (f.alive) applyDamage(st, att && att !== f ? att : null, f, 35, { how: "veh", w: v.kind, x: f.x, y: f.y + 1, z: f.z, on: [0, 1, 0], blast: true, noKill: true });
    }
  }
  // 운전: 한 차를 dt 만큼(방장·혼자 하기 + 같이 하기 손님의 내 차 미리 움직이기에서 같이 씀)
  function driveVehicle(st, v, dt) {
    const w = st.world, D = VEH[v.kind];
    const drv = v.seats[0] >= 0 ? st.fighters[v.seats[0]] : null, inp = drv ? drv.input : null;
    const thr = inp ? clamp(-inp.mz, -1, 1) : 0, str = inp ? clamp(-inp.mx, -1, 1) : 0, hand = inp ? !!(inp.hand || inp.jump) : false;
    const fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw);
    const off = roadDist(w, v.x, v.z) > 3.2, now = Math.abs(v.v);
    const hc = heightAt(w, v.x, v.z), inWater = hc < -0.25;
    v.lat = v.lat || 0; v.th = v.th || 0; v.brk = v.brk || 0; v.gear = v.gear || 0; v.shT = Math.max(0, (v.shT || 0) - dt);
    v.offK = (v.offK || 0) + ((off ? 1 : 0) - (v.offK || 0)) * Math.min(1, dt * 3);   // 길섶을 스칠 때 최고 속도가 툭 꺾이지 않게
    let maxV = D.maxV * (1 - v.offK * (v.kind === "jeep" ? 0.22 : 0.28)) * (inWater ? 0.15 : 1);
    // 밟는 힘: 천천히 차오르고 놓으면 빨리 빠짐
    const wantTh = thr > 0.05 ? thr : 0; v.th += clamp(wantTh - v.th, -6 * dt, D.thUp * dt);
    // 단: 올릴 때 잠깐 힘이 빠짐(소리도 여기에 맞춤). 내릴 때는 조금 낮은 속도에서
    if (v.v > 0 && v.gear < D.gears.length && now > D.gears[v.gear]) { v.gear++; if (v.th > 0.3) v.shT = D.shift; }
    else if (v.gear > 0 && now < D.gears[v.gear - 1] - 1.6) v.gear--;
    const slide = hand && Math.abs(v.steer) > 0.3 && now > 7, braking = (thr < -0.05 && v.v > 0.5) || (thr > 0.05 && v.v < -0.5) || hand;
    v.brk += clamp((braking ? 1 : 0) - v.brk, -8 * dt, 4.5 * dt);
    const bk = D.brake * (0.4 + 0.6 * v.brk);
    if (thr > 0.05) {
      if (v.v < -0.5) v.v += bk * dt;
      else { const r = Math.max(0, v.v) / (maxV + 0.01); v.v += D.acc * v.th * (1 - 0.09 * v.gear) * Math.max(0, 1 - r * r) * (v.shT > 0 ? 0.12 : 1) * dt; }
    } else if (thr < -0.05) { if (v.v > 0.5) v.v = Math.max(0, v.v - bk * -thr * dt); else v.v -= D.acc * 0.6 * -thr * dt; }
    else v.v -= Math.sign(v.v) * Math.min(now, (2.4 + 0.004 * now * now) * dt);   // 굴러가다 섬(엔진·바람이 붙잡음)
    if (hand) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), (slide ? 5.5 : bk * 1.2) * dt);
    if (!drv) v.v -= Math.sign(v.v) * Math.min(Math.abs(v.v), 5 * dt);
    // 비탈: 오르막은 느려지고(너무 가파르면 못 오름) 내리막은 조금 빨라짐
    const hf = heightAt(w, v.x + fx * D.hd, v.z + fz * D.hd), hb = heightAt(w, v.x - fx * D.hd, v.z - fz * D.hd);
    const grade = (hf - hb) / D.len;
    v.v -= 9.8 * grade * 0.5 * dt;
    if (grade > 0.62 && v.v > 0) v.v *= Math.exp(-4 * dt);
    if (grade < -0.62 && v.v < 0) v.v *= Math.exp(-4 * dt);
    if (Math.abs(v.v) > maxV) v.v = Math.sign(v.v) * (Math.abs(v.v) - Math.min(Math.abs(v.v) - maxV, (inWater ? 14 : 5) * dt));
    if (v.v < -D.rev) v.v = -D.rev;
    // 12/15 검수: 밟고 있는데 1초 넘게 거의 못 움직이면(나무 줄기·바위·바다에 박힘) 잠깐 뒤로 물러나며 비틀어 빼냄(난수 없이: 꺾던 쪽, 아니면 번갈아)
    if (Math.abs(thr) > 0.5 && !(v.nudgeT > 0)) {
      if (!v.stk || Math.hypot(v.x - v.stk.x, v.z - v.stk.z) > 0.8 || Math.sign(thr) !== v.stk.d) v.stk = { x: v.x, z: v.z, t: 0, d: Math.sign(thr) };
      else if ((v.stk.t += dt) > 1) { v.nudgeN = (v.nudgeN || 0) + 1; v.nudgeT = 0.9; v.nudgeS = Math.abs(str) > 0.2 ? Math.sign(str) : (v.nudgeN % 2 ? 1 : -1); v.nudgeD = v.stk.d; v.stk = null; }
    } else if (!(v.nudgeT > 0)) v.stk = null;
    if (v.nudgeT > 0) { v.nudgeT -= dt; v.v = -v.nudgeD * 3.2; v.yaw += v.nudgeS * 1.2 * dt * v.nudgeD; }
    // 꺾기: 핸들은 천천히 감기고(빠를수록 더) 놓으면 빨리 가운데로. 꺾이는 빠르기는 turnRate
    const sp = Math.abs(v.v), spF = Math.min(1, sp / D.maxV);
    const back = Math.abs(str) < Math.abs(v.steer) - 0.01 || str * v.steer < 0;
    v.steer += (str - v.steer) * Math.min(1, dt * (back ? 8 : D.stK - 1.4 * spF));
    const dy = v.steer * turnRate(v) * Math.sign(v.v) * dt * (slide ? 1.55 : 1);
    v.yaw += dy;
    // 몸은 가던 쪽으로 계속 가려 하고(옆 밀림) 바퀴가 붙잡음. 길 밖은 덜 붙잡고, 미끄러질 땐 훨씬 덜
    { const cd = Math.cos(dy), sd = Math.sin(dy), v0 = v.v; v.v = v0 * cd - v.lat * sd; v.lat = v0 * sd + v.lat * cd; }
    const grip = slide ? 1.6 : D.grip * (1 - 0.4 * v.offK), hold = slide ? 8 : 26 - 8 * v.offK;
    v.lat -= clamp(v.lat * Math.min(1, grip * dt), -hold * dt, hold * dt);
    const nfx = -Math.sin(v.yaw), nfz = -Math.cos(v.yaw), wx = nfx * v.v - nfz * v.lat, wz = nfz * v.v + nfx * v.lat;   // 오른쪽 = (cos, -sin) = (-nfz, nfx)
    let nx = v.x + wx * dt, nz = v.z + wz * dt;
    // 깊은 바다·섬 끝
    if (heightAt(w, nx, nz) < -1.1 || Math.hypot(nx, nz) > MAP / 2 - 12) { nx = v.x; nz = v.z; v.v *= -0.2; v.lat = 0; }
    // 충돌(몸통 따라 원 몇 개): 낮은 것(0.5m 아래)은 넘어감
    let hitV = 0, hx = 0, hz = 0;
    for (let it = 0; it < 2; it++) for (const o of D.circ) {
      const cx = nx + nfx * o, cz = nz + nfz * o, L = collidersNear(w, cx, cz);
      for (let i = 0; i < L.length; i++) {
        const c = w.colliders[L[i]];
        // 낮은 것(제 땅 위 0.5m 아래·널빤지)만 넘어감. 비탈 위에서 내려오며 바위·돌덩이를 '낮다'고 보고 파고들던 것(12/14)
        // 12/15: 집(벽·지붕·바닥)은 낮다고 넘거나 위로 올라타지 않음(비탈·벼랑에서 떨어지며 지붕 위에 얹히던 것). 지붕은 차 높이에 걸칠 때만 막음.
        // 작은 바위(0.5m 아래)도 막음(지나가며 바위 속을 뚫던 것). 넓은 판(부두)만 넘어감
        if (c.dr != null) { const D = w.doors[c.dr]; if (!D.br && !st.guest && Math.hypot(wx, wz) > DOOR.VEH && pushOut(c, cx, cz, VEH[v.kind].cr)) doorBreak(st, D, null, wx, wz); continue; }
        if (c.y0 > v.y + 2.2 || (c.rf && c.y0 > v.y + 1.2)) continue;
        if (VEH_PASS[c.tag]) continue;   // 12/15 검수: 상자·드럼통·짚단·선반 같은 작은 살림은 차를 세우지 않음(밀고 지나감). 벽·바위·나무 줄기는 그대로 막음
        if (c.room == null && ((c.y1 < v.y + 0.5 && ((c.vh < 0.5 && c.tag !== "rock") || c.tag === "pier")) || c.y1 < v.y + 0.1)) continue;
        const p = pushOut(c, cx, cz, D.cr);
        if (p) { nx += p[0]; nz += p[1]; const n = Math.hypot(p[0], p[1]) || 1; const h = -(wx * p[0] + wz * p[1]) / n; if (h > hitV) { hitV = h; hx = p[0] / n; hz = p[1] / n; } }
      }
    }
    // 다른 차
    for (const o of st.vehicles) {
      if (o === v) continue; const OD = VEH[o.kind];
      if (Math.abs(o.x - nx) > 5 || Math.abs(o.z - nz) > 5) continue;
      for (const a of D.circ) for (const b of OD.circ) {
        const ax = nx + nfx * a, az = nz + nfz * a, bx = o.x - Math.sin(o.yaw) * b, bz = o.z - Math.cos(o.yaw) * b;
        const dx = ax - bx, dz = az - bz, d = Math.hypot(dx, dz), m = D.cr + OD.cr;
        if (d < m && d > 1e-4) { const k = (m - d) / d; nx += dx * k * 0.6; nz += dz * k * 0.6; if (o.alive) { o.x -= dx * k * 0.4; o.z -= dz * k * 0.4; o.v *= 0.9; } if (sp * 0.5 > hitV) { hitV = sp * 0.5; hx = dx / d; hz = dz / d; } }
      }
    }
    // 정면이면 튕기고, 비스듬히 스치면 벽을 따라 미끄러지며 조금 느려짐(예전엔 살짝 닿아도 튕겨 멈췄음). 피해·소리는 0.35초에 한 번
    v.bumpT = Math.max(0, (v.bumpT || 0) - dt);
    if (hitV > 2) {
      const all = Math.hypot(v.v, v.lat) || 1;
      if (hitV / all > 0.72) { v.v *= -0.25; v.lat = 0; v.th = 0; }
      else {
        const ux = wx + hx * hitV, uz = wz + hz * hitV;   // 벽 쪽 성분만 뺌
        v.v = ux * nfx + uz * nfz; v.lat = 0;
        const a = (ux * -nfz + uz * nfx) * Math.sign(v.v || 1); v.yaw -= clamp(a, -1, 1) * 2.6 * dt;   // 코가 벽을 따라 돌아감
      }
      if (v.bumpT <= 0) {
        v.bumpT = 0.35;
        if (hitV > 9 && !st.guest) vehDamage(st, v, (hitV - 9) * (v.kind === "jeep" ? 14 : 7), null, { x: nx, y: v.y + 0.8, z: nz });
        st.events.push({ type: "vBump", v: v.id, s: Math.round(hitV) });
      }
    }
    v.x = nx; v.z = nz;
    // 높이: 바퀴 자리 넷의 바닥(부두 널빤지 위도 됨)
    // 높이: 바퀴 자리 넷 바닥의 평균(비탈에선 기울여 그리므로 가운데 높이 = 평균). 부두 널빤지 위도 됨. 가운데가 더 높으면(둔덕) 그 높이
    const c = Math.cos(v.yaw), s = Math.sin(v.yaw); let gy = 0;
    for (let i = 0; i < 4; i++) { const lx = i & 1 ? D.hw : -D.hw, lz = i < 2 ? -D.hd * 0.75 : D.hd * 0.75; gy += vGround(w, v.x + lx * c + lz * s, v.z - lx * s + lz * c, v.y + 0.6) / 4; }
    gy = Math.max(gy, vGround(w, v.x, v.z, v.y + 0.6) - 0.1, -0.6);
    if (gy < v.y - 0.25) { v.vy = (v.vy || 0) - 20 * dt; v.y = Math.max(gy, v.y + v.vy * dt); } else { v.y = gy; v.vy = 0; }
    v.spin += v.v * dt / 0.45;
  }
  // 차 바닥: 땅 + 부두 널빤지만. 작은 바위·상자 위로는 올라타지 않음(넘거나 막힘)
  function vGround(w, x, z, feetY) {
    let g = heightAt(w, x, z);
    const L = collidersNear(w, x, z);
    for (let i = 0; i < L.length; i++) { const c = w.colliders[L[i]]; if (c.tag === "pier" && c.y1 > g && c.y1 <= feetY && insideXZ(c, x, z, 0.05)) g = c.y1; }   // 12/15: 부두 널빤지만(지붕·탑 위에 얹히지 않게)
    return g;
  }
  function stepVehicles(st, dt) {
    if (!st.vehicles) return;
    for (const v of st.vehicles) {
      if (!v.alive) continue;
      driveVehicle(st, v, dt);
      placeOccupants(st, v);
      // 엔진 소리: 봇이 60m 안에서 듣고 돌아봄(0.5초마다)
      if (v.seats[0] >= 0 && Math.abs(v.v) > 3 && (v.noiseT = (v.noiseT || 0) - dt) <= 0) {
        v.noiseT = 0.5; const id = v.seats[0];
        for (const o of st.fighters) if (o.ai && o.alive && o.veh < 0 && Math.abs(o.x - v.x) < 60 && Math.abs(o.z - v.z) < 60 && Math.hypot(o.x - v.x, o.z - v.z) < 60 && !(st.teamMode && o.team === st.fighters[id].team)) o.ai.heard = { x: v.x, z: v.z, t: st.time, id };
      }
      // 치기: 빠를 때만 피해(최대 40, 같은 사람 1.2초에 한 번), 우리 편은 밀기만
      const sp = Math.abs(v.v); if (sp < 1) continue;
      const D = VEH[v.kind], fx = -Math.sin(v.yaw), fz = -Math.cos(v.yaw), team = vehTeam(st, v), drv = v.seats[0] >= 0 ? st.fighters[v.seats[0]] : null;
      for (const f of st.fighters) {
        if (!f.alive || f.veh >= 0 || Math.abs(f.y - v.y) > 2) continue;
        if (Math.abs(f.x - v.x) > 4 || Math.abs(f.z - v.z) > 4) continue;
        let hit = false;
        for (const o of D.circ) { const cx = v.x + fx * o, cz = v.z + fz * o; if (Math.hypot(f.x - cx, f.z - cz) < D.cr + 0.45) hit = true; }
        if (!hit) continue;
        const rel = (f.x - v.x) * fx + (f.z - v.z) * fz;   // 앞쪽이면 옆으로 밀어냄
        const sx = -fz, sz = fx, side = ((f.x - v.x) * sx + (f.z - v.z) * sz) >= 0 ? 1 : -1;
        f.vx = fx * v.v * 0.5 + sx * side * Math.min(9, sp * 0.6); f.vz = fz * v.v * 0.5 + sz * side * Math.min(9, sp * 0.6); f.vy = Math.min(5, sp * 0.25); f.onGround = false;
        const friend = team != null && st.teamMode ? f.team === team : false;
        if (sp > 5.5 && !friend && rel * Math.sign(v.v) > -0.5 && (v.runCd[f.id] || -9) + RUN_CD < st.time) {
          v.runCd[f.id] = st.time;
          applyDamage(st, drv, f, Math.min(40, sp * 2.1), { how: "veh", w: v.kind, x: f.x, y: f.y + 1, z: f.z, on: [0, 1, 0] });
          st.events.push({ type: "vRun", v: v.id, tgt: f.id });
          v.v *= 0.82;
        }
      }
    }
  }

  // ───────── 봇 ─────────
  // 12/27 BK '봇 난이도 3단계': st.lv 0 새내기 · 1(또는 없음) 보통 = 지금까지의 봇 그대로 · 2 고수. 혼자 하기에서만 넣음(오늘의 섬·같이 하기는 늘 보통)
  //  체력·속도·시야로 속이지 않고 사람처럼 달라짐: aim 조준 흔들림, first 첫 교전 봐주기, react 반응 시간, set 맞춰 가는 빠르기와 남는 흔들림, pause 끊어 쏘는 쉼, dmg 봇 총알이 사람에게 주는 피해(고수도 사람 총알보다 약함), ally 상대 팀 봇이 우리 편 봇에게
  //  잰 값 = tools/isle_botlv.js (docs/GAME_QUALITY.md 12/27 표)
  const BOT_LV = [{ dmg: 0.45, aim: 1.4, first: 1.3, react: 1.25, set0: 0.55, setk: 0.36, pause: 1.35, ally: 1.3 }, null, { dmg: 0.8, aim: 0.62, first: 0.5, react: 0.6, set0: 0.24, setk: 0.75, pause: 0.6, ally: 0.75 }];
  const BOT_LV2S = { dmg: 0.7, aim: 0.85, first: 0.85, react: 0.78, set0: 0.34, setk: 0.52, pause: 0.85, ally: 1 };   // 혼자 7명과 싸우는 섬의 고수: 한 명 한 명은 결투보다 덜 셈(한꺼번에 여럿이 노려서)
  const lvOf = st => (st.lv == null ? null : st.lv === 2 && !st.teamMode && !st.duel ? BOT_LV2S : BOT_LV[st.lv] || null);
  const LV1 = { aim: 1, first: 1, react: 1, set0: 0, setk: 0, pause: 1, ally: 1 };
  const botLv = (st, f, tgt) => { const L = lvOf(st); return !L || f.team != null && st.fighters.some(o => !o.isBot && o.team === f.team && st.teamMode) ? LV1 : L; };   // 우리 편 봇은 늘 보통
  function newAI(R) {
    return { state: "loot", goal: null, goalT: 0, target: null, seeT: 0, lostT: 0, react: 0.45 + R() * 0.35, reactH: 1.1 + R() * 0.6, coverT: 3 + R() * 4, errY: 0, errP: 0, errT: 0, burstT: 0, pauseT: 0, strafe: 1, strafeT: 0, thinkT: R() * 0.2, stuckT: 0, lx: 0, lz: 0, detour: 0, detourT: 0, heard: null, threat: null, threatT: -9, skill: 0.75 + R() * 0.5, yaw: 0, pitch: 0, jumpT: 0, crouchT: 0, wantHealT: 0, roamPref: R() };
  }
  // 12/16 BK '봇들이 밀물을 못 피하고 죽는 것 같다': 지금 자리에 서 있으면 몇 초 뒤 밀물에 잠기는가(이번 단계 안, 못 잠기면 Infinity)
  function zoneHitT(st, x, z) {
    const zn = st.zone, ph = zph(st)[zn.phase];
    if (Math.hypot(x - zn.x, z - zn.z) > zn.r) return 0;
    if (!ph || zn.stage === "done") return Infinity;
    const S = ph.shrink * st.zk, wait = zn.stage === "wait" ? Math.max(0, zn.t) : 0, k0 = zn.stage === "wait" ? 0 : 1 - Math.max(0, zn.t) / S;
    for (let i = 1; i <= 16; i++) {
      const k = k0 + (1 - k0) * i / 16, cx = lerp(zn.fx, zn.tx, k), cz = lerp(zn.fz, zn.tz, k), r = lerp(zn.fr, zn.tr, k);
      if (Math.hypot(x - cx, z - cz) > r) return wait + (k - k0) * S - (1 - k0) * S / 32;
    }
    return Infinity;
  }
  // 다음 원 안 안전한 곳까지 갈 길이(m, 대충): 직선 × 길 굽음 + 방·2층에서 나오는 길
  function zoneNeed(st, f) {
    const zn = st.zone, w = st.world, m = Math.min(6, zn.tr * 0.25);
    const d = Math.max(0, Math.hypot(f.x - zn.tx, f.z - zn.tz) - (zn.tr - m));
    if (d <= 0) return 0;
    let extra = 0;
    if (w.rooms.length) { const ri = roomAt(w, f.x, f.z); if (ri >= 0) { const r = w.rooms[ri]; extra += r.hw + r.hd + 2; if (r.up && f.y > r.up.fy - 0.5) extra += 9; } }
    return d * (w.town ? 1.35 : 1.15) + extra;
  }
  function zonePt(z, f) {   // 다음 원 가운데 쪽, 둘레에서 원 반지름의 40% 안쪽 점(가는 길 위)
    const dd = Math.hypot(f.x - z.tx, f.z - z.tz) || 1, keep = Math.min(dd, z.tr * 0.6);
    return [z.tx + (f.x - z.tx) / dd * keep, z.tz + (f.z - z.tz) / dd * keep];
  }
  // 12/24 처음 두 판(혼자 하는 배틀로얄만, 오늘의 섬·결투·같이 하기는 아님): 총을 줍기 전에 봇에게 당해 바로 나가지 않게
  //  총이 없으면 75초까지, 총을 주운 뒤에도 8초 동안은 봇이 먼저 노리지 않음(봇을 먼저 때리거나 쏘면 평소처럼 싸움)
  function easyPass(st, o, d) {
    if (o.slots[0] || o.slots[1]) { if (o.easyG == null) o.easyG = st.time; return st.time - o.easyG < 8 && d > 5; }
    return st.time < 75 && !(o.veh >= 0);
  }
  function botThink(st, f, dt) {
    if (st.duel) { duelBotThink(st, f, dt); return; }
    const ai = f.ai, inp = f.input, w = st.world, R = st.R;
    inp.fire = false; inp.jump = false; inp.use = false; inp.reload = false; inp.heal = false; inp.throw = false; inp.cook = 0; inp.slot = -1; inp.lean = 0;
    if (f.fallT > 0) { inp.mx = 0; inp.mz = 0; inp.yaw = f.yaw; inp.pitch = 0; return; }
    inp.revive = false;
    if (f.downed) { botDowned(st, f, dt); return; }
    ai.thinkT -= dt;
    const z = st.zone;
    // ① 보기(0.2초마다)
    if (ai.thinkT <= 0) {
      ai.thinkT = 0.2;
      ai.zHit = zoneHitT(st, f.x, f.z); ai.zNeed = zoneNeed(st, f);
      let best = null, bd = 1e9;
      for (const o of st.fighters) {
        if (o === f || !o.alive || o.fallT > 0) continue;
        if (st.teamMode && o.team === f.team) continue;   // 같은 편은 노리지 않음
        const d = Math.hypot(o.x - f.x, o.z - f.z);
        // 봇끼리는 판 초반엔 가까이 와야(또는 먼저 맞아야) 싸움 → 한 판 4~7분
        const threat = ai.threat === o.id && st.time - ai.threatT < 4;
        // 12/13 검수: 사람만 먼저 노려지지 않게 — 초반엔 사람도 가까이 와야 보임, 봇끼리는 조금 더 멀리서 붙음
        const maxView = o.isBot && !threat ? (st.time < 210 * TS ? 22 : st.time < 320 * TS ? 35 : 90) : threat ? 100 : (st.time < 60 ? 18 : st.easy && st.time < 120 ? 24 : st.time < 150 * TS ? 40 : 100);
        if (d > maxView) continue;
        if (o.isBot && ai.ignore && ai.ignore[o.id] > st.time && d > 6) continue;
        if (!o.isBot && st.time < 13 && !threat) continue;   // 사람은 막 착지해 무기 줍는 중
        if (st.easy && !o.isBot && !threat && easyPass(st, o, d)) continue;
        const ang = Math.abs(angDiff(f.yaw, Math.atan2(-(o.x - f.x), -(o.z - f.z))));
        const aware = ang < 1.25 || d < 10 || (ai.threat === o.id && st.time - ai.threatT < 4) || (ai.heard && ai.heard.id === o.id && st.time - ai.heard.t < 2.5);
        if (!aware) continue;
        if (f.blindT > 0.3 || !canSee(st, f, o)) continue;
        const score = d * (o.isBot ? 1 : st.time < 90 ? 1.6 : 1.15) - (ai.threat === o.id ? 25 : 0) + (o.downed ? 18 : 0) - (st.teamMode && o.revivedOnce ? 8 : 0);   // 쓰러진 적은 나중에, 이미 부활한 적은 바로 탈락 가능해 우선
        if (score < bd) { bd = score; best = o; }
      }
      if (best) {
        if (ai.target !== best.id) { if (!best.isBot) ai.hFights = (ai.hFights || 0) + 1; ai.target = best.id; ai.seeT = 0; ai.errY = (R() - 0.5) * 0.35; ai.errP = (R() - 0.5) * 0.18; }
        ai.lostT = 0; ai.lastSeen = { x: best.x, z: best.z };
      } else if (ai.target != null) {
        ai.lostT += 0.2;
        if (ai.lostT > 3.5) ai.target = null;
      }
    }
    const tgt = ai.target != null ? st.fighters[ai.target] : null;
    const visible = tgt && tgt.alive && ai.lostT === 0;
    if (tgt && !tgt.alive) ai.target = null;
    const slot = f.slots[f.cur];
    const hasGun = f.slots[0] || f.slots[1];
    // 12/17 감독관: 들고 있는 총이 다 비고 남은 탄도 0 이면(맨손 아님) 싸우지 않고 탄·총을 주우러 감(적 앞에 서서 멍하니 있지 않게)
    const dry = hasGun && [f.slots[0], f.slots[1]].every(sl => !sl || (sl.mag <= 0 && f.ammo[WEAPONS[sl.w].ammo] <= 0));
    // 더 좋은 총으로 바꾸기
    if (f.slots[0] && f.slots[1]) {
      const d = visible ? Math.hypot(tgt.x - f.x, tgt.z - f.z) : 40;
      const score = s => { if (!s || (s.mag <= 0 && f.ammo[WEAPONS[s.w].ammo] <= 0)) return -1; const W = WEAPONS[s.w]; const opt = BOT_OPT[W.id] ? BOT_OPT[W.id][0] : W.id === "shotgun" ? 6 : W.id === "smg" ? 12 : W.id === "sniper" ? 70 : W.id === "pistol" ? 15 : W.id === "revolver" ? 20 : W.id === "battle" ? 24 : 30; return 100 - Math.abs(d - opt) + (W.id === "pistol" ? -15 : W.id === "revolver" ? -10 : SECONDARY[W.id] ? -12 : 0) + (s.mag > 0 ? 5 : 0); };
      const want = score(f.slots[0]) >= score(f.slots[1]) ? 0 : 1;
      if (want !== f.cur && f.fireCd <= 0 && score(f.slots[want]) >= 0) inp.slot = want;   // 12/15: 둘 다 탄이 없으면 바꾸지 않음(예전엔 매 장 두 총을 번갈아 바꿔 붕대가 계속 끊기고 그 자리에 3분 넘게 서 있었음)
    }
    // ② 할 일 고르기
    const outNext = Math.hypot(f.x - z.tx, f.z - z.tz) > z.tr * 0.85 + (st.world.town && ai.state === "zone" ? -4 : 2);   // 소금장터: 원 둘레에서 줍기·밀물 사이를 오가며 서 있지 않게
    const outNow = Math.hypot(f.x - z.x, f.z - z.z) > z.r - 3;
    let mode;
    const fistSpare = !hasGun && tgt && !tgt.isBot && st.time < 70 && !(ai.threat === tgt.id && st.time - ai.threatT < 4) && !(tgt.idleA && st.time - tgt.idleA.t > 15);   // (15초 넘게 서 있기만 하면 예외)   // 판 초반 맨손 봇은 사람을 먼저 때리러 가지 않음(줍기 먼저)
    const roomHold = !visible && hasGun && tgt && tgt.alive && ai.lostT < 3 && w.rooms.length && roomAt(w, f.x, f.z) >= 0;   // 집 안: 창 밖 적이 잠깐 안 보여도 창가 싸움을 이어 감
    if (ai.peek && (!tgt || !tgt.alive || outNow)) ai.peek = null;
    const covHold = !visible && hasGun && tgt && ai.peek && ai.lostT < 3;   // 엄폐물 뒤에 숨은 동안(적이 안 보여도) 싸움을 이어 감
    // 12/15 둘에게 맞는 중(지금 노리는 적이 아닌 다른 적이 최근에 쏨)이고 피가 반 아래면 물러나 숨어서 붕대
    const noRev = st.teamMode && f.revivedOnce;   // 12/18 이미 1번 살아남: 두 번째 쓰러짐은 바로 탈락이라 더 신중히 엄폐·회복
    const outnum = !ai.novice && visible && ai.threat != null && ai.threat !== ai.target && st.time - ai.threatT < 3 && st.fighters[ai.threat].alive && f.hp < (noRev ? 70 : 55);
    // 12/15 검수: 동료가 쓰러지면(120m 안, 피 흘려 죽기 전에 닿을 수 있으면) 살리기가 먼저 — 25m 안에 보이는 적이 있을 때만 그 적부터(예전엔 94m 밖 동료를 두고 싸움만 하다 죽게 둠)
    // 12/16 밀물 미리 보기: 지금 자리가 잠기기까지 남은 시간(zHit)과 다음 원 안까지 갈 길(zNeed)을 견줘 — 2 = 싸움도 버리고 뜀, 1 = 싸우며(쏘며) 원 쪽으로 걸음
    const zHit = outNow ? 0 : (ai.zHit ?? Infinity), zNeed = ai.zNeed ?? 0, zPad = ai.novice ? 0.5 : 1;
    const zu = zHit <= 0 || zHit < zNeed / 6 + 6 * zPad ? 2 : zHit < zNeed / 4.6 + 15 * zPad ? 1 : 0;
    ai.zu = zu;
    const mateDown = st.teamMode && !outNow && zu < 2 ? reviveTarget(st, f) : null;
    const closeFoe = visible && Math.hypot(tgt.x - f.x, tgt.z - f.z) < 25;
    if (zu === 2) mode = "zone";
    else if (mateDown && !closeFoe) { ai.mate = mateDown; mode = "revive"; }
    else if ((visible || roomHold || covHold) && !fistSpare && !dry && (hasGun || (Math.hypot(tgt.x - f.x, tgt.z - f.z) < 14 && !(tgt.isBot && st.time < 260 * TS)))) mode = ((f.hp < (noRev ? 50 : 30) || outnum) && f.bandages > 0 && !outNow) ? (zu ? "zone" : "retreat") : "fight";
    else if (mateDown) { ai.mate = mateDown; mode = "revive"; }
    else if (zu || outNow || (outNext && z.stage === "shrink") || (outNext && z.t < (z.phase >= 2 && !ai.novice ? 30 : 18))) mode = "zone";   // 12/15 판 막바지엔 다음 원 안으로 일찍 들어가 자리 잡음
    else if (f.hp < (noRev ? 80 : 65) && f.bandages > 0 && st.time - f.hurtT > 2.5) mode = "heal";
    else mode = "loot";
    // 12/17 고침: 다음 원 둘레에 선 봇이 '원 안으로'와 '물건 줍기'를 1초마다 번갈아 골라 반대 방향으로 오가며 서 있었음 → 원 안으로 가기 시작하면 3초는 이어 감
    if (mode === "zone") ai.zoneU = st.time + 3;
    else if ((mode === "loot" || mode === "heal") && ai.state === "zone" && st.time < (ai.zoneU || 0)) mode = "zone";
    ai.state = mode;
    let gx = null, gz = null, gy = null, faceYaw = null, facePitch = 0, wantRun = true, sneak = false;
    if (mode === "fight") {
      const dx = tgt.x - f.x, dz = tgt.z - f.z, d = Math.hypot(dx, dz);
      ai.seeT += dt;
      // 봇끼리 오래 끌면 서로 흩어짐(사람 상대는 끝까지)
      if (tgt.isBot && ai.seeT > 5 + ai.roamPref * 4 && st.time < 260 * TS) { (ai.ignore || (ai.ignore = {}))[tgt.id] = st.time + 12; ai.target = null; ai.goal = { x: f.x + (f.x - tgt.x), z: f.z + (f.z - tgt.z) }; ai.goalT = 6; }
      // 조준(사람처럼: 반응 시간 + 처음엔 흔들리다가 맞춰감)
      ai.errT -= dt;
      const LV = botLv(st, f), LA = tgt.isBot ? (st.teamMode ? LV.ally : 1) : LV.aim;
      const base = (0.03 + d * 0.0008) / ai.skill * LA * (tgt.isBot ? 1.35 : (st.time < 60 ? 2.4 : 1.25));   // 사람 상대는 더 흔들림
      let base2 = ai.novice ? base * 1.8 : base;   // 시험용 초보 대역: 조준 오차 큼
      const camper = !tgt.isBot && tgt.idleA && st.time - tgt.idleA.t > 25;
      if (camper) base2 *= 0.6;
      if (!tgt.isBot && !camper && (ai.hFights || 0) <= 1) base2 *= LV === LV1 ? 1.5 + d * 0.07 : Math.max(1, (1.5 + d * 0.07) * LV.first);   // 사람과의 첫 교전: 멀수록 크게 빗나감(25m 면 3.25배). 오래 숨어 있는 사람은 예외
      if (ai.errT <= 0) { ai.errT = 0.35 + R() * 0.3; ai.errY = (R() - 0.5) * base2 * 4; ai.errP = (R() - 0.5) * base2 * 2.5; }
      // 사람이 착지한 뒤 첫 15초: 봇이 겨눠도 빗나감(무기 줍고 숨을 틈)
      if (!tgt.isBot) { if (tgt.landedAt == null && tgt.onGround && !(tgt.fallT > 0)) tgt.landedAt = st.time; if (tgt.landedAt == null || st.time - tgt.landedAt < 15) ai.errY = (ai.errY >= 0 ? 1 : -1) * Math.max(Math.abs(ai.errY), 0.32); }
      const settle = tgt.isBot ? Math.max(0.15, 1.6 - ai.seeT * 0.9) : Math.max(LV.set0 || 0.4, 1.7 - ai.seeT * (LV.setk || 0.45));   // 사람 상대는 천천히 맞춰 가고 끝까지 조금 흔들림
      const ty = tgt.y + (tgt.crouch ? 0.85 : 1.25) - eyeOf(f);
      faceYaw = Math.atan2(-dx, -dz) + ai.errY * settle + tgt.vx * 0.0 ;
      facePitch = Math.atan2(ty, d) + ai.errP * settle;
      const W = curWeapon(f);
      // 12/17 반동 무늬 되당기기: 실력대로 무늬의 55~80%(0.25+skill×0.45, 초보 대역 30%)를 마우스처럼 반대로
      if (!W.melee && f.rcK > 0) { const rc = recoilAt(W.id, f.rcK, f.rcMul || 1, _rc), comp = ai.novice ? 0.3 : clamp(0.25 + ai.skill * 0.45, 0.55, 0.8); facePitch -= rc[0] * comp; faceYaw += rc[1] * comp; }
      const pref = BOT_OPT[W.id] ? BOT_OPT[W.id][2] : W.id === "shotgun" ? 5 : W.id === "smg" ? 10 : W.id === "sniper" ? 55 : W.id === "fist" ? 1.2 : W.id === "pistol" ? 14 : W.id === "revolver" ? 16 : W.id === "battle" ? 20 : 22;
      // 쏘기: 반응 시간 뒤, 조준이 가까울 때, 끊어 쏘기
      const yawOff = Math.abs(angDiff(f.yaw, Math.atan2(-dx, -dz)));
      ai.burstT -= dt; ai.pauseT -= dt;
      const inRange = d < (W.melee ? 2.4 : W.range * 0.95);
      // 끊어 쏘기: 0.4~0.8초 쏘고 0.3~0.6초 쉼(연사·단발 모두)
      if (ai.seeT > (tgt.isBot ? ai.react : ai.reactH * LV.react) && yawOff < 0.25 && inRange && ai.pauseT <= 0) {
        if (ai.burstT <= 0) ai.burstT = 0.4 + R() * 0.4;
        inp.fire = W.auto || W.arrow ? true : (f.fireCd <= 0 && R() < 0.5);
        if (ai.burstT - dt <= 0 && !W.arrow) { ai.pauseT = (0.3 + R() * 0.3) * (tgt.isBot ? 1 : LV.pause); ai.burstT = 0; }
      }
      inp.ads = W.id === "sniper" || W.id === "marksman" || (W.ammo !== "shell" && d > 18 && R() < 0.9);
      if (slot && slot.mag === 0) { inp.fire = false; inp.reload = true; }
      if (!hasGun) { gx = tgt.x; gz = tgt.z; }
      else {
        // 거리 맞추기 + 좌우로 비틀기
        ai.strafeT -= dt;
        // 옆걸음: 한 번에 3~4m 를 걸어가고 방향을 바꿈(제자리 떨림 대신)
        if (ai.strafeT <= 0) { ai.strafeT = 0.9 + R() * 0.8; ai.strafe = -ai.strafe || 1; ai.strafeLen = 3 + R(); ai.sx0 = f.x; ai.sz0 = f.z; if (R() < 0.12 && f.onGround) ai.jumpT = 0.1; ai.crouchT = R() < 0.15 ? 1.2 : 0; }
        const ux = dx / (d || 1), uz = dz / (d || 1);
        let fwd = d > pref * 1.3 ? 1 : d < pref * 0.6 ? -1 : 0;
        // 12/15 약해진 적(방금 맞아 피 40 아래)은 내 피가 넉넉하면 밀고 들어감
        if (!ai.novice && visible && tgt.hp < 40 && st.time - tgt.hurtT < 3 && f.hp > (noRev ? 75 : 55) && d > pref * 0.7 && !ai.peek) fwd = 1;
      // 12/18 봇 모서리 기울여 보기: 엄폐 중이면 내미는 쪽으로, 벽 옆이면 열린 쪽으로 기울임
      if (!ai.novice && f.onGround && d > 7 && d < 65) {
        if (ai.peek && ai.peek.side) inp.lean = ai.peek.side;
        else if (visible && f.moveSpd < 2.2) {   // 12/24: 옆걸음 중에는 기울이지 않음(누운 채 미끄러져 보임)
          const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw);
          const blkL = blockedAt(w, f.x - rx * 0.9, f.z - rz * 0.9, 0.3);
          const blkR = blockedAt(w, f.x + rx * 0.9, f.z + rz * 0.9, 0.3);
          if (blkL && !blkR) inp.lean = 1;
          else if (blkR && !blkL) inp.lean = -1;
        }
      }
        if (Math.hypot(f.x - (ai.sx0 ?? f.x), f.z - (ai.sz0 ?? f.z)) > (ai.strafeLen || 3.5)) ai.strafeT = Math.min(ai.strafeT, 0.15);
        gx = f.x + ux * fwd * 4 + -uz * ai.strafe * 6; gz = f.z + uz * fwd * 4 + ux * ai.strafe * 6;
        // 가끔 엄폐물 쪽으로 옮김(사람 상대일 때 더 자주)
        ai.coverT -= dt;
        if (ai.coverT <= 0 && !ai.novice) { ai.coverT = (tgt.isBot ? 8 : 5) + R() * 5; const cov = findCover(st, f, tgt); if (cov && Math.hypot(cov.x - f.x, cov.z - f.z) < 12) { ai.covGo = cov; ai.covT = 1.6; } }
        if (ai.covGo && ai.covT > 0 && !ai.peek) { ai.covT -= dt; gx = ai.covGo.x; gz = ai.covGo.z; inp.fire = false; }
        wantRun = false;
        // 12/18 엄폐 싸움 개선: 14m 넘게 떨어진 적과는 가까운 엄폐물 뒤에 숨었다(앉기·장전) 옆으로 내밀며 기울여 쏘기를 되풀이
        if (!ai.peek && visible && d > 14 && !ai.novice && W.ammo !== "shell" && st.time >= (ai.peekCd || 0) && !outNext) {
          ai.peekCd = st.time + 1.5 + R() * 1.5;
          if (!w.rooms.length || roomAt(w, f.x, f.z) < 0) {
            const cov = findCover(st, f, tgt);
            if (cov && Math.hypot(cov.x - f.x, cov.z - f.z) < 14 && (!tgt.isBot || R() < 0.75)) ai.peek = { x: cov.x, z: cov.z, until: st.time + 6 + R() * 4, hide: true, sw: 0, side: R() < 0.5 ? 1 : -1 };
          }
        }
        if (ai.peek) {
          const pk = ai.peek;
          if (st.time > pk.until || (visible && d < 10)) { ai.peek = null; ai.peekCd = st.time + 3 + R() * 3; }
          else {
            const cd = Math.hypot(pk.x - f.x, pk.z - f.z), lx = (ai.lastSeen ? ai.lastSeen.x : tgt.x) - pk.x, lz = (ai.lastSeen ? ai.lastSeen.z : tgt.z) - pk.z, ll = Math.hypot(lx, lz) || 1;
            if (pk.sw === 0 && cd < 1.3) pk.sw = st.time + 0.7 + R() * 0.5;   // 엄폐물에 닿음 → 먼저 숨기
            if (pk.sw && !pk.hide && st.time - f.hurtT < 0.5 && st.time > (pk.duckCd || 0)) { pk.hide = true; pk.sw = st.time + 0.8 + R() * 0.4; pk.duckCd = st.time + 1.8; }   // 내밀다 맞으면 바로 다시 숨기
            if (pk.sw && st.time > pk.sw) { pk.hide = !pk.hide; pk.sw = st.time + (pk.hide ? 0.7 + R() * 0.45 : 1.2 + R() * 0.7); if (!pk.hide && R() < 0.5) pk.side = -pk.side; }
            gx = pk.x; gz = pk.z;
            if (pk.sw && !pk.hide) {   // 옆으로 내밀며 기울여 쏘기(막혔으면 반대쪽)
              let px = pk.x - lz / ll * pk.side * 2.2, pz = pk.z + lx / ll * pk.side * 2.2;
              if (blockedAt(w, px, pz, 0.45, true)) { pk.side = -pk.side; px = pk.x - lz / ll * pk.side * 2.2; pz = pk.z + lx / ll * pk.side * 2.2; }
              gx = px; gz = pz; inp.lean = pk.side;
            } else if (pk.sw) {   // 숨은 동안: 쏘지 않고 탄창이 65% 아래면 장전
              inp.fire = false; inp.lean = 0;
              if (slot && slot.mag < WEAPONS[slot.w].mag * 0.65 && f.ammo[WEAPONS[slot.w].ammo] > 0) inp.reload = true;
            }
            if (!pk.sw) wantRun = cd > 3.5;   // 엄폐물로 갈 때는 뜀
            ai.strafeT = Math.max(ai.strafeT, 0.3); ai.crouchT = 0;
          }
        }
        // 콩알탄
        if (f.frags > 0 && d > 10 && d < 24 && R() < 0.004) { inp.throw = true; inp.fire = false; ai.throwP = fragPitchFor(d, tgt.y - f.y, nadeVf(f, tgt.x, tgt.z), runUp(f)); inp.cook = d > 17 ? 0.6 : 0; }   // 거리에 맞춘 높이로 던짐(사람과 같은 계산)
      }
      if (ai.jumpT > 0) { inp.jump = true; ai.jumpT = 0; }
      inp.crouch = ai.crouchT > 0 && d > 15; ai.crouchT -= dt;
      if (!visible) { inp.fire = false; inp.throw = false; inp.crouch = false; if (ai.lastSeen && !ai.novice) faceYaw = Math.atan2(-(ai.lastSeen.x - f.x), -(ai.lastSeen.z - f.z)); }   // 안 보이면 마지막으로 본 곳을 겨눔(벽 너머 적을 따라 돌지 않게)
      if (ai.peek && ai.peek.sw && ai.peek.hide && Math.hypot(ai.peek.x - f.x, ai.peek.z - f.z) < 0.8) inp.crouch = true;   // 숨을 땐 앉음(낮은 바위 위로 머리가 나오지 않게)
      // 12/16 밀물이 다가옴(zu 1): 엄폐·창가·옆걸음 대신 쏘면서 다음 원 쪽으로 걸어감(조준 흔들림은 그대로)
      if (zu === 1 && hasGun && zNeed > 0) { ai.peek = null; ai.covGo = null; const p = zonePt(z, f); gx = p[0]; gz = p[1]; inp.ads = false; inp.crouch = false; wantRun = false; }
    } else if (mode === "retreat") {
      const dx = f.x - tgt.x, dz = f.z - tgt.z, d = Math.hypot(dx, dz) || 1;
      // 가까운 바위·나무 뒤로
      // 12/15 약한 폰: 엄폐 자리는 0.25초마다만 다시 찾음(예전엔 매 틱 모든 바위·나무를 훑었음)
      if (!ai.retCov || st.time - ai.retCov.t > 0.25) ai.retCov = { t: st.time, c: findCover(st, f, tgt) };
      const cov = ai.retCov.c;
      if (cov) { gx = cov.x; gz = cov.z; } else { gx = f.x + dx / d * 8; gz = f.z + dz / d * 8; }
      faceYaw = null;
      if (st.time - f.hurtT > 1.5 && cov && Math.hypot(cov.x - f.x, cov.z - f.z) < 1.5) {
        inp.heal = true;
        if (!ai.novice) {
          // 엄폐물 뒤에서 붕대 감는 동안 좌우로 조금씩 옮겨 다님(한 점에 박혀 서 있지 않게)
          if (!ai.shufT || st.time > ai.shufT) { ai.shufT = st.time + 2 + R(); ai.shuf = -(ai.shuf || 1); }
          const ux = cov.x - tgt.x, uz = cov.z - tgt.z, ul = Math.hypot(ux, uz) || 1, sx = cov.x - uz / ul * ai.shuf * 1.3, sz = cov.z + ux / ul * ai.shuf * 1.3;
          if (!blockedAt(w, sx, sz, 0.45, true)) { gx = sx; gz = sz; }
        }
      }
    } else if (mode === "revive") {
      const o = ai.mate, d = Math.hypot(o.x - f.x, o.z - f.z);
      if (d > 1.5) { gx = o.x; gz = o.z; wantRun = d > 6; }
      else { faceYaw = Math.atan2(-(o.x - f.x), -(o.z - f.z)); facePitch = -0.5; }
      if (d < REVIVE_R - 0.3) inp.revive = true;
    } else if (mode === "zone") {
      const p = zonePt(z, f); gx = p[0]; gz = p[1];
      ai.peek = null; ai.covGo = null;
      // 12/16 뛰어가다 보이는 적이 가는 쪽 앞에 있으면 뛰면서 쏨(뒤돌아 서서 싸우지는 않음)
      if (visible && hasGun && slot && slot.mag > 0) {
        const dx = tgt.x - f.x, dz = tgt.z - f.z, d = Math.hypot(dx, dz), ty = Math.atan2(-dx, -dz), my = Math.atan2(-(gx - f.x), -(gz - f.z));
        ai.seeT += dt;
        if (Math.abs(angDiff(ty, my)) < 0.55 && d < curWeapon(f).range * 0.8) {
          faceYaw = ty + ai.errY * 1.2; facePitch = Math.atan2(tgt.y + 1.25 - eyeOf(f), d) + ai.errP * 1.2;
          if (ai.seeT > ai.react + 0.3 && Math.abs(angDiff(f.yaw, ty)) < 0.25) inp.fire = curWeapon(f).auto ? R() < 0.7 : (f.fireCd <= 0 && R() < 0.4);
        }
      }
    } else if (mode === "heal") {
      inp.heal = true; gx = null;
      if (!ai.novice) {   // (시험용 초보 대역은 예전처럼 제자리에서)
        // 12/15 붕대는 서서 감지 않고: 마지막 적 쪽에서 가려지는 가까운 엄폐물 뒤로 천천히 옮기며 감(없으면 다음 원 가운데 쪽으로 걸음)
        if (!ai.healCov || st.time - ai.healCov.t > 6) {
          const thr = ai.lastSeen || (ai.heard && st.time - ai.heard.t < 20 ? ai.heard : null);
          const cov = thr && (!w.rooms.length || roomAt(w, f.x, f.z) < 0) ? findCover(st, f, thr) : null;
          ai.healCov = { t: st.time, x: cov ? cov.x : null, z: cov ? cov.z : null };
        }
        if (ai.healCov.x != null && Math.hypot(ai.healCov.x - f.x, ai.healCov.z - f.z) < 12) {
          gx = ai.healCov.x; gz = ai.healCov.z;
          if (Math.hypot(gx - f.x, gz - f.z) < 1.5) {   // 엄폐물 뒤에 닿으면 좌우로 조금씩
            if (!ai.shufT || st.time > ai.shufT) { ai.shufT = st.time + 2 + R(); ai.shuf = -(ai.shuf || 1); }
            const sx = gx + ai.shuf * 1.3, sz = gz;
            if (!blockedAt(w, sx, sz, 0.45, true)) gx = sx;
          }
        }
        else if (z.tr > 0 && Math.hypot(f.x - z.tx, f.z - z.tz) > z.tr * 0.4 + 4 && (!w.rooms.length || roomAt(w, f.x, f.z) < 0)) { gx = z.tx; gz = z.tz; }
        wantRun = false;
      }
    } else {
      // 줍기 / 돌아다니며 사냥
      const ok = q => !(ai.ban && ai.ban[q.id] > st.time);   // 12/15: 바위 틈에 막혀 못 가는 물건은 잠시 포기
      const pf = (!hasGun) ? q => q.kind === "weapon" && wants(f, q) && ok(q) : q => wants(f, q) && ok(q) && Math.hypot(q.x - z.tx, q.z - z.tz) < (w.town ? z.tr * 0.85 - 2 : z.tr + 10);
      let p = nearestPickup(st, f, hasGun ? 35 : 90, pf, !!w.town);
      // 12/17 고침(BK '봇이 가끔 멈추고 멍 때림'): 거리가 비슷한 물건 둘(특히 2층·1층)을 번갈아 고르며 계단 위아래로 왔다 갔다 제자리에 서 있었음 → 한 번 고른 물건은 4초 동안 밀고 감(훨씬 가까운 게 보이거나, 주워졌거나, 끼어서 포기했을 때만 바꿈)
      const po = ai.pickO;
      if (po && po !== p && !po.taken && st.time < ai.pickU && pf(po)) { const dn = p ? Math.hypot(p.x - f.x, p.z - f.z) : 1e9, dc = Math.hypot(po.x - f.x, po.z - f.z); if (dn > dc * 0.5 - 2) p = po; }
      if (p && p !== po) { ai.pickO = p; ai.pickU = st.time + 4; } else if (!p) ai.pickO = null;
      if (p) { gx = p.x; gz = p.z; gy = p.y; ai.pick = p.id; if (Math.hypot(p.x - f.x, p.z - f.z) < 2.2) inp.use = true; } else ai.pick = -1;
      // 30~40초 넘게 거의 안 움직인 사람은 가장 가까운 봇(총 있음)이 찾아감
      if (hasGun && !dry) { for (const h of st.fighters) {
        if (h.isBot || !h.alive || !h.idleA || st.time - h.idleA.t < (st.easy ? 60 : 25) || sameTeam(st, h, f)) continue;
        if (zoneHitT(st, h.x, h.z) < 25) continue;   // 12/16 밀물에 잠길(잠긴) 자리에 선 사람은 쫓아가지 않음(밀물이 알아서)
        let near = null, nd = 1e9; for (const o of st.fighters) if (o.isBot && o.alive && !o.downed && !sameTeam(st, o, h) && (o.slots[0] || o.slots[1])) { const dd = Math.hypot(o.x - h.x, o.z - h.z); if (dd < nd) { nd = dd; near = o; } }
        if (near === f && nd < 260) { gx = h.x; gz = h.z; if (nd < 30) { ai.threat = h.id; ai.threatT = st.time; } }
      } }
      // 12/14 고침: 예전엔 이 else 가 'if (hasGun)' 에 붙어서 총 든 봇은 주울 것이 없으면 그 자리에 서 있었고, 맨손 봇은 총 대신 아무 데나 걸어갔음
      if (gx == null) {
        // 팀전: 동료와 너무 멀어지면 동료 쪽으로(느슨하게, 28m 안)
        const mate = st.teamMode ? nearMate(st, f) : null;
        if (mate && mate.d > 28 && (!ai.goal || !ai.goal.mate || ai.goalT <= 0)) { ai.goal = { x: mate.o.x + (R() - 0.5) * 10, z: mate.o.z + (R() - 0.5) * 10, mate: true }; ai.goalT = 5; }
        if (!ai.goal || ai.goalT <= 0 || Math.hypot(ai.goal.x - f.x, ai.goal.z - f.z) < 4) {
          ai.goalT = 8 + R() * 8;
          // 소리 난 곳 / 가장 가까운 상대 쪽 / 구역 안 아무 데
          let g = null;
          if (ai.heard && st.time - ai.heard.t < 6 && Math.hypot(ai.heard.x - f.x, ai.heard.z - f.z) < 60 && R() < 0.25 + 0.5 * clamp((st.time - 90 * TS) / (150 * TS), 0, 1)) {
            // 12/15 총소리 쪽으로: 곧장 가지 않고 옆으로 비켜 돌아 들어감(소리 난 곳 옆 6~12m), 가까워지면 앉아 걸음
            const hx = ai.heard.x - f.x, hz = ai.heard.z - f.z, hl = Math.hypot(hx, hz) || 1, sd = (R() < 0.5 ? 1 : -1) * Math.min(12, 6 + hl * 0.15);
            g = { x: ai.heard.x - hz / hl * sd + (R() - 0.5) * 4, z: ai.heard.z + hx / hl * sd + (R() - 0.5) * 4, sneak: !ai.novice && R() < 0.6 };
            if (heightAt(w, g.x, g.z) < 0.8) g = { x: ai.heard.x + (R() - 0.5) * 10, z: ai.heard.z + (R() - 0.5) * 10 };
          }
          else if (ai.lastSeen && R() < 0.4) g = { x: ai.lastSeen.x, z: ai.lastSeen.z };
          else if (R() < 0.05 + 0.6 * clamp((st.time - 60 * TS) / (200 * TS), 0, 1)) {
            let nb = null, nd = 1e9;
            for (const o of st.fighters) if (o !== f && o.alive && !sameTeam(st, o, f)) { const d = Math.hypot(o.x - f.x, o.z - f.z); if (d < nd) { nd = d; nb = o; } }
            if (nb) g = { x: nb.x + (R() - 0.5) * 20, z: nb.z + (R() - 0.5) * 20 };
          }
          // 판 초반: 근처 사람 쪽으로 슬금슬금(첫 교전 30초 안)
          const hu = st.fighters[0];
          if (!g && hu.alive && !sameTeam(st, hu, f) && st.time < (w.town ? 90 : 70) && Math.hypot(hu.x - f.x, hu.z - f.z) < 110 && R() < (w.town ? 0.4 : 0.25)) g = { x: hu.x + (R() - 0.5) * 16, z: hu.z + (R() - 0.5) * 16 };
          // 가끔 가까운 집 안을 뒤져 봄(집 안 물건은 조금 더 좋음)
          if (!g && w.rooms.length && R() < (z.phase >= 2 && !ai.novice ? 0.4 : 0.2)) { let nr = null, nd = z.phase >= 2 && !ai.novice ? 60 : 45; for (const r of w.rooms) { const d = Math.hypot(r.x - f.x, r.z - f.z); if (d < nd && Math.hypot(r.x - z.tx, r.z - z.tz) < z.tr) { nd = d; nr = r; } } if (nr) g = { x: nr.loot[0][0], z: nr.loot[0][1] }; }   // 12/15 판 막바지엔 다음 원 안 집을 더 자주 차지하러 감
          if (!g && st.time < 140 * TS) { const a = R() * 6.28, d = 12 + R() * 35; g = { x: f.x + Math.cos(a) * d, z: f.z + Math.sin(a) * d }; if (heightAt(w, g.x, g.z) < 0.8) g = null; }
          if (!g) { const a = R() * 6.28, d = Math.sqrt(R()) * z.tr * 0.8; g = { x: z.tx + Math.cos(a) * d, z: z.tz + Math.sin(a) * d }; }
          if (Math.hypot(g.x - z.tx, g.z - z.tz) > z.tr) { g.x = lerp(g.x, z.tx, 0.5); g.z = lerp(g.z, z.tz, 0.5); }
          ai.goal = g;
        }
        ai.goalT -= dt;
        gx = ai.goal.x; gz = ai.goal.z;
        if (ai.goal.sneak && ai.heard && st.time - ai.heard.t < 5 && Math.hypot(ai.heard.x - f.x, ai.heard.z - f.z) < 20 && !outNext) sneak = true;
        if (ai.heard && st.time - ai.heard.t < 1.5) faceYaw = Math.atan2(-(ai.heard.x - f.x), -(ai.heard.z - f.z));
      }
      wantRun = !sneak;
      // 팀전: 갈 데 없는(총 든) 봇은 동료 곁으로(10m 넘게 떨어지면)
      if (st.teamMode && gx == null) { const m = nearMate(st, f); if (m && m.d > 10) { gx = m.o.x; gz = m.o.z; wantRun = m.d > 25; } }
      // 집 안에 들어오면 반쯤은 잠깐(2.5~5.5초) 창가를 돌며 밖을 살핌(창으로 적을 보면 창가에서 싸움)
      if (w.rooms.length) {
        const rIn = roomAt(w, f.x, f.z);
        if (rIn < 0) ai.hold = null;
        else {
          if (!ai.hold || ai.hold.r !== rIn) ai.hold = { r: rIn, t: hasGun && R() < 0.55 ? st.time + 2.5 + R() * 3 : 0, wi: 0, wt: 0 };
          if (st.time < ai.hold.t && !(p && roomAt(w, p.x, p.z) === rIn)) {
            const r = w.rooms[rIn]; if ((ai.hold.wt -= dt) <= 0) { ai.hold.wi = (ai.hold.wi + 1 + Math.floor(R() * (r.wins.length - 1))) % r.wins.length; ai.hold.wt = 1.6 + R() * 1.4; }
            const wn = r.wins[ai.hold.wi]; gx = wn.x; gz = wn.z; faceYaw = Math.atan2(-wn.nx, -wn.nz) + 0.4 * Math.sin(st.time * 1.3 + f.id * 1.7); wantRun = false;   // 12/17 창밖을 좌우로 훑어봄(한 곳만 보고 굳어 있지 않게)
          }
        }
      }
    }
    // 12/17 고침(BK '봇이 멍 때리다 총을 쏴야 반응'): 줍기·붕대 중에도 30m 안에서 적 발소리·총소리가 나면 그쪽을 돌아봄 → 보이면 바로 싸움으로
    if ((mode === "loot" || mode === "heal") && ai.heard && ai.heard.id != null && ai.heard.id !== f.id && st.time - ai.heard.t < 1.2) {
      const hd = Math.hypot(ai.heard.x - f.x, ai.heard.z - f.z), ho = st.fighters[ai.heard.id];
      if (hd > 1 && hd < 30 && ho && !(st.teamMode && ho.team === f.team)) faceYaw = Math.atan2(-(ai.heard.x - f.x), -(ai.heard.z - f.z));
    }
    // 12/16 밀물이 다가오는데(이번 단계에 잠길 자리) 다음 원 밖으로 나가는 걸음(싸움 옆걸음·적 쫓기·사람 찾아가기·살리기 빼고)은 원 안으로 당김
    if (gx != null && mode !== "zone" && mode !== "revive" && z.tr > 0 && (ai.zHit ?? Infinity) < zNeed / 4.6 + 30 && Math.hypot(gx - z.tx, gz - z.tz) > z.tr - 3 && Math.hypot(f.x - z.tx, f.z - z.tz) < z.tr) {
      const gd = Math.hypot(gx - z.tx, gz - z.tz) || 1, kr = Math.max(0, z.tr - 4) / gd; gx = z.tx + (gx - z.tx) * kr; gz = z.tz + (gz - z.tz) * kr; gy = null;
    }
    // ③-0 집 드나들기(12/14): 나와 목표가 다른 방(또는 밖)이면 문 안·밖 점을 거쳐 감. 문 가까이에선 비켜 가기 살피기를 끔(문틀에 안 걸리게)
    let direct = false, rf = -1, rg = -1;
    const fightPos = mode === "fight" && !(zu === 1 && zNeed > 0);   // 12/16 밀물에 쫓겨 싸우며 걷는 중엔 창가에 붙지 않고 문·계단으로 나감
    if (gx != null && w.rooms.length) {
      rf = roomAt(w, f.x, f.z); rg = roomAt(w, gx, gz);
      if (rf < 0 || !fightPos) ai.wfT = 0; else ai.wfT = (ai.wfT || 0) + dt;
      const sq = w.town && rf >= 0 && w.rooms[rf].stair ? stairRoute(w.rooms[rf], f, rg === rf && gy != null && gy > w.rooms[rf].ceil, fightPos && hasGun && ai.wfT <= 8 + ai.roamPref * 4) : null;   // 소금장터 2층 집: 계단 아래·위 점을 거쳐 오르내림
      if (sq) { gx = sq[0]; gz = sq[1]; direct = true; rg = rf; }
      else if (fightPos && hasGun && rf >= 0 && ai.wfT > 8 + ai.roamPref * 4) { const wp = doorRoute(w, f, rf, -1); gx = wp[0]; gz = wp[1]; direct = wp[2]; rg = -1; }   // 창가에서 8~12초 넘게 버티면 문으로 나가 돌아 들어감(한 자리에 박혀 있지 않게)
      else if (fightPos && hasGun && rf >= 0 && roomAt(w, tgt.x, tgt.z) !== rf) {
        // 창가에서 싸움: 적 쪽 창 앞에 서서 쏨. 2.5~4.5초 쏘고 1~1.6초 창에서 물러섰다가(장전·숨기) 다시(다른 창이 적 쪽이면 그 창)
        const r = w.rooms[rf];
        if (!ai.win || ai.win.r !== rf || (ai.winT -= dt) <= 0) {
          let best = null, bs = 0.25;
          if (!ai.win || ai.win.r !== rf || ai.win.back || !ai.win.w) for (const wn of r.wins) { const ex = tgt.x - wn.x, ez = tgt.z - wn.z, el = Math.hypot(ex, ez) || 1, sc = (ex * wn.nx + ez * wn.nz) / el + R() * 0.3; if (sc > bs) { bs = sc; best = wn; } }
          const back = !!(ai.win && ai.win.r === rf && ai.win.w && !ai.win.back);
          ai.win = { r: rf, w: back ? ai.win.w : best, back }; ai.winT = back ? 1 + R() * 0.6 : 2.5 + R() * 2;
        }
        const ww = ai.win.w, bk = ai.win.back ? 1.5 : 0;
        if (ww) { gx = ww.x - ww.nx * bk; gz = ww.z - ww.nz * bk; if (roomAt(w, gx, gz) !== rf) { gx = r.x; gz = r.z; } } else { gx = r.x; gz = r.z; }
        if (ai.win.back) inp.fire = false;
        rg = rf; ai.covGo = null;
      } else if (rf !== rg && !(fightPos && hasGun)) {
        const wp = doorRoute(w, f, rf, rg); gx = wp[0]; gz = wp[1]; direct = wp[2];
        // 밖에서 다른 집 문으로 갈 때도 사이에 낀 집은 모퉁이로 돌아감
        if (rf < 0 && !direct && w.nav) { const r = w.rooms[rg], q = navStep(st, f, rg >= 0 ? r.out[0] : gx, rg >= 0 ? r.out[1] : gz); if (Math.hypot(q[0] - (rg >= 0 ? r.out[0] : gx), q[1] - (rg >= 0 ? r.out[1] : gz)) > 0.1) { gx = q[0]; gz = q[1]; } }   // 소금장터: 길 그물로 문 앞까지
        else if (rf < 0 && !direct) for (const r of w.rooms) { if (Math.abs(r.x - f.x) > 9 || Math.abs(r.z - f.z) > 9) continue; const q = viaCorner(r, f.x, f.z, gx, gz); if (q) { gx = q[0]; gz = q[1]; break; } }
      }
      else if (fightPos && hasGun && rf !== rg) { ai.strafe = -(ai.strafe || 1); const a2 = Math.atan2(-(tgt.x - f.x), -(tgt.z - f.z)) + ai.strafe * 1.4; gx = f.x - Math.sin(a2) * 3; gz = f.z - Math.cos(a2) * 3; }   // 12/18 싸우며 옆걸음이 벽 너머 방으로 향하면 멈추지 않고 반대쪽으로 비킴
      else if (rf < 0 && w.nav) { const q = navStep(st, f, gx, gz); gx = q[0]; gz = q[1]; }   // 소금장터: 골목·거리를 따라
      else if (rf < 0) {   // 밖에서 밖으로: 바로 앞 집에 막히면 모퉁이로 돌아감(벽 앞에서 비켜 가기만 되풀이하지 않게)
        for (const r of w.rooms) { if (Math.abs(r.x - f.x) > 9 || Math.abs(r.z - f.z) > 9) continue; const q = viaCorner(r, f.x, f.z, gx, gz); if (q) { gx = q[0]; gz = q[1]; break; } }
      }
    }
    // ③ 길 찾기(장애물 비켜 가기 + 바다 피하기 + 끼면 점프)
    let mvYaw = f.yaw, moving = false;
    if (gx != null) {
      const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz);
      if (d > (direct ? 0.3 : 0.6)) {
        moving = true;
        mvYaw = Math.atan2(-dx, -dz);
        if (direct || (rf >= 0 && d < 1.3)) ai.detourT = 0;   // 문 길·방 안 가까운 자리(창가)는 곧장
        else if (ai.detourT > 0) { mvYaw += ai.detour; ai.detourT -= dt; }
        else {
          for (const off of [0, 0.6, -0.6, 1.2, -1.2, 1.9, -1.9]) {
            const pl = rf >= 0 ? 0.9 : 2.2, yy = mvYaw + off, px = f.x - Math.sin(yy) * pl, pz = f.z - Math.cos(yy) * pl;   // 방 안에선 가까이 살핌(탁자·상자)
            let ok = !blockedAt(w, px, pz, 0.45, true) && !vehAt(st, px, pz, 0.5) && heightAt(w, px, pz) > -0.9;
            if (ok && w.rooms.length) { const rp = roomAt(w, px, pz, 0.3); if (rp >= 0 && rp !== rf && rp !== rg) ok = false; }   // 들를 일 없는 집 문으로 빨려 들어가지 않게
            if (ok) { if (off) { ai.detour = off; ai.detourT = 0.5; } mvYaw = yy; break; }
          }
        }
      }
    }
    // 끼임
    ai.stuckT += dt;
    if (ai.stuckT > 1.2) {
      const moved = Math.hypot(f.x - ai.lx, f.z - ai.lz);
      if (moving && moved < 0.8) {
        inp.jump = true; ai.detour = (R() < 0.5 ? 1 : -1) * (1 + R()); ai.detourT = 1.0; ai.goalT = 0;
        if (ai.nav) { ai.nav.bad = 1; ai.navD = null; }   // 소금장터: 길 다시 찾음
        // 12/15 고침(BK '가만히 서 있는 봇'): 같은 물건 앞에서 세 번 넘게 끼면 그 물건은 20초 포기하고 크게 돌아 나감(예전엔 바위 틈에서 16초 넘게 제자리)
        ai.stuckN = (ai.stuckN || 0) + 1;
        if (ai.stuckN >= 2) { if (mode === "loot" && ai.pick >= 0) (ai.ban || (ai.ban = {}))[ai.pick] = st.time + 20; ai.detour = (R() < 0.5 ? 1 : -1) * (2.2 + R() * 0.8); ai.detourT = 2.0; ai.stuckN = 0; }
      } else ai.stuckN = 0;
      ai.stuckT = 0; ai.lx = f.x; ai.lz = f.z;
    }
    // 12/18 제자리 멈춤 감시: 싸움·숨기·치료·살리기 중이 아닌데 2.2초 넘게 거의 안 움직이면 목표를 버리고 새 길로 출발
    const intentStop = mode === "revive" || f.healT > 0 || inp.fire || (ai.peek && ai.peek.sw && ai.peek.hide);
    if (!intentStop && f.moveSpd < 0.45) {
      ai.idleT = (ai.idleT || 0) + dt;
      if (ai.idleT > 2.2) {
        ai.idleT = 0; ai.goal = null; ai.goalT = 0; ai.pickO = null; ai.hold = null; ai.covGo = null; ai.peek = null;
        if (mode === "loot" && ai.pick >= 0) (ai.ban || (ai.ban = {}))[ai.pick] = st.time + 20;
        const a = Math.atan2(-(z.tx - f.x), -(z.tz - f.z)) + (R() - 0.5) * 1.6;
        mvYaw = a; moving = true; wantRun = true; inp.jump = f.onGround && R() < 0.5;
        ai.detour = (R() < 0.5 ? 1 : -1) * 0.9; ai.detourT = 0.8;
      }
    } else ai.idleT = 0;
    // 달려오는 차: 옆으로 비켜섬(봇은 운전은 안 함, 차·탄 사람은 총으로 상대)
    for (const v of st.vehicles || []) {
      if (!v.alive || Math.abs(v.v) < 6 || v.seats.includes(f.id)) continue;
      const dx = f.x - v.x, dz = f.z - v.z, d = Math.hypot(dx, dz); if (d > 16) continue;
      const fx = -Math.sin(v.yaw) * Math.sign(v.v), fz = -Math.cos(v.yaw) * Math.sign(v.v), ahead = dx * fx + dz * fz, side = dx * fz - dz * fx;
      if (ahead > 0 && Math.abs(side) < 2.6) { moving = true; mvYaw = Math.atan2(-fz * (side >= 0 ? 1 : -1), fx * (side >= 0 ? 1 : -1)); wantRun = true; break; }
    }
    // 바라볼 방향(돌리는 속도 제한)
    const want = faceYaw != null ? faceYaw : mvYaw;
    const turn = (mode === "fight" ? 5.5 : 4) * dt;
    ai.yaw = f.yaw + clamp(angDiff(f.yaw, want), -turn, turn);
    ai.pitch = f.pitch + clamp(facePitch - f.pitch, -turn, turn);
    inp.yaw = ai.yaw; inp.pitch = ai.pitch;
    if (ai.throwP != null) { if (inp.throw) inp.pitch = ai.throwP; ai.throwP = null; }
    // 이동 방향을 바라보는 방향 기준으로
    if (moving) {
      const rel = angDiff(ai.yaw, mvYaw);
      inp.mx = -Math.sin(rel); inp.mz = -Math.cos(rel);
      inp.sprint = wantRun && Math.abs(rel) < 0.5;
    } else { inp.mx = 0; inp.mz = 0; inp.sprint = false; }
    if (mode !== "fight") inp.ads = false;
    if (mode !== "fight") inp.crouch = false;
    inp.walk = mode !== "fight" && sneak && moving;   // 12/17: 몰래 다가갈 땐 조용히 걷기(예전엔 앉아 걷기 — 이제 둘 다 조용, 걷기가 덜 느림)
    // 12/15 싸움이 끝나 적이 안 보이면(줍기·자기장 이동 중) 탄창이 반 아래일 때 미리 장전
    if ((mode === "loot" || mode === "zone") && !ai.novice && slot && slot.mag < WEAPONS[slot.w].mag * 0.5 && f.ammo[WEAPONS[slot.w].ammo] > 0 && f.reloadT <= 0 && f.healT <= 0 && !inp.use) inp.reload = true;
    // 탄 없음 → 다른 칸
    if (slot && slot.mag === 0 && f.ammo[WEAPONS[slot.w].ammo] === 0) { const o = f.slots[1 - f.cur]; if (o && (o.mag > 0 || f.ammo[WEAPONS[o.w].ammo] > 0)) inp.slot = 1 - f.cur; }
  }
  // 12/19 결투장 전용 봇 AI: 줍기·원거리 밀물 대신 마당 엄폐물 사이로 기동하며 각 잡기·교전, 연막·수류탄 활용, 멍때림 최소화(기본 실력 유지)
  // 12/25 결투 봇이 다음에 갈 곳. 본 자리·들은 소리(6초 안)가 있으면 그 둘레 거점, 없으면 라운드마다 고른 길(lanes)을 따라 상대 쪽으로, 다 갔으면 오래 안 간 거점.
  // 예전엔 못 본 상대의 진짜 자리로 거점을 골라(벽 너머를 앎) 두 봇이 늘 가장 짧은 가운데 길에서 만났음
  function duelGoal(st, f, inZ, safeR) {
    const ai = f.ai, R = st.R, z = st.zone, w = st.world, dm = duelMapOf(st), been = ai.been || (ai.been = []);
    const seen = ai.lastSeen && st.time - ai.lastSeen.t < 6 ? ai.lastSeen : null;
    const hd = ai.heard && st.time - ai.heard.t < 6 && st.fighters[ai.heard.id] && st.fighters[ai.heard.id].team !== f.team ? ai.heard : null;
    const info = seen && hd ? (seen.t >= hd.t ? seen : hd) : seen || hd;
    const esc = !!w.tide && (f.swim || tideLevel(dm, st.duel.rt + 15) - f.y > 0.95);   // 곧 잠길 자리: 상대 생각은 접고 가까운 마른 자리로
    let pick = null, lane = false, bi = -1;
    if (!info && !esc) {
        const L = dm.lanes, rev = (f.team ^ st.duel.side) === 1;
      if (ai.lane == null) {   // 라운드 첫 길: 고르게 무작위, 동료 봇과는 다른 길
        const used = st.fighters.filter(o => o !== f && o.team === f.team && o.ai && o.ai.lane != null).map(o => o.ai.lane), free = L.map((_, i) => i).filter(i => !used.includes(i));
        ai.lane = free.length ? free[Math.floor(R() * free.length)] : Math.floor(R() * L.length); ai.laneK = 0;
      }
      const P = L[ai.lane];
      while (ai.laneK < P.length && !pick) { const q = P[rev ? P.length - 1 - ai.laneK : ai.laneK]; ai.laneK++; if (inZ(q) && Math.hypot(q[0] - f.x, q[1] - f.z, w.tide ? q[2] - f.y : 0) > 2.2) pick = q; }
      lane = !!pick;
    } else if (ai.lane != null && !esc) ai.laneK = 99;   // 한 번 마주쳤으면 정한 길은 끝
    if (!pick) {
      let bs = 1e9;
      dm.way.forEach((p, i) => {
        const df = Math.hypot(p[0] - f.x, p[1] - f.z);
        if (!inZ(p) || df < 4.5 || (!w.tide && blockedAt(w, p[0], p[1], 0.45, true))) return;
        const age = been[i] != null ? st.time - been[i] : 99;
        const sc = esc ? df + R() * 3 : (info ? Math.hypot(p[0] - info.x, p[1] - info.z) * 0.75 : 0) + df * (info ? 0.35 : 0.2) + (age < 12 ? 12 - age : 0) + R() * (info ? 14 : 12);
        if (sc < bs) { bs = sc; pick = p; bi = i; }
      });
      if (pick) been[bi] = st.time;
    }
    if (w.tide && !pick) pick = dm.way.reduce((b, p) => p[2] * 3 - Math.hypot(p[0] - f.x, p[1] - f.z) * 0.2 > b[2] * 3 - Math.hypot(b[0] - f.x, b[1] - f.z) * 0.2 ? p : b);
    for (let k = 0; k < 12 && !pick; k++) { const a = R() * Math.PI * 2, rr = safeR * Math.sqrt(R()), q = [z.x + Math.cos(a) * rr, z.z + Math.sin(a) * rr]; if (Math.hypot(q[0] - f.x, q[1] - f.z) > Math.min(2.2, safeR * 0.6) && !blockedAt(w, q[0], q[1], 0.5, true)) pick = q; }
    ai.duelPt = pick ? pick.slice(0, 3) : [z.x, z.z];
    ai.onLane = lane; ai.nav = ai.navD = null;
    ai.duelT = w.tide ? (esc ? 14 : info ? 5 + R() * 2 : 14) : lane ? 7 : info ? 2.6 + R() * 1.8 : 4.5 + R() * 2;
  }
  function botBow(f) {   // 활 든 사람이 나가 봇이 이어받았을 때: 끝까지 당긴 뒤 겨눠져 있으면 놓고, 적을 놓치면 물림
    const i = f.input, full = f.drawT >= ARROW.draw - 1e-6; i.undraw = false;
    if (i.fire && full) i.fire = false; else if (!i.fire && f.drawT > 0) i.undraw = true;
  }
  function duelBotThink(st, f, dt) {
    const ai = f.ai, inp = f.input, w = st.world, R = st.R, z = st.zone, dSt = st.duel;
    inp.fire = false; inp.jump = false; inp.use = false; inp.reload = false; inp.heal = false; inp.throw = false; inp.smoke = false; inp.flash = false; inp.cook = 0; inp.slot = -1; inp.lean = 0; inp.revive = false; inp.walk = false;
    if (dSt.stage !== "fight") {
      inp.mx = 0; inp.mz = 0; inp.sprint = false; inp.crouch = false; inp.ads = false;
      inp.yaw = f.yaw; inp.pitch = 0;
      return;
    }
    ai.thinkT -= dt;
    if (ai.thinkT <= 0) {
      ai.thinkT = 0.15;
      let best = null, bd = 1e9;
      for (const o of st.fighters) {
        if (o === f || !o.alive || o.team === f.team) continue;
        const d = Math.hypot(o.x - f.x, o.z - f.z);
        if (d > 85 || f.blindT > 0.3 || !canSee(st, f, o)) continue;
        const sc = d - (ai.threat === o.id && st.time - ai.threatT < 4 ? 12 : 0);
        if (sc < bd) { bd = sc; best = o; }
      }
      if (best) {
        if (ai.target !== best.id) { ai.target = best.id; ai.seeT = 0; ai.errY = (R() - 0.5) * 0.3; ai.errP = (R() - 0.5) * 0.15; }
        ai.lostT = 0; ai.lastSeen = { x: best.x, z: best.z, t: st.time };
      } else if (ai.target != null) {
        ai.lostT += 0.15;
        if (ai.lostT > 3.0) ai.target = null;
      }
    }
    const tgt = ai.target != null ? st.fighters[ai.target] : null;
    const visible = !!(tgt && tgt.alive && ai.lostT === 0);
    if (tgt && !tgt.alive) { ai.target = null; ai.peek = null; }
    const slot = f.slots[f.cur];
    if (f.slots[0] && f.slots[1]) {
      const dd = visible ? Math.hypot(tgt.x - f.x, tgt.z - f.z) : 22;
      const sc = s => { if (!s || (s.mag <= 0 && f.ammo[WEAPONS[s.w].ammo] <= 0)) return -1; const W = WEAPONS[s.w]; const opt = BOT_OPT[W.id] ? BOT_OPT[W.id][1] : W.id === "shotgun" ? 7 : W.id === "smg" ? 13 : W.id === "sniper" ? 45 : W.id === "pistol" ? 14 : W.id === "revolver" ? 18 : W.id === "battle" ? 22 : 24; return 100 - Math.abs(dd - opt) + (W.id === "pistol" ? -15 : W.id === "revolver" ? -10 : SECONDARY[W.id] ? -12 : 0) + (s.mag > 0 ? 5 : 0); };
      const want = sc(f.slots[0]) >= sc(f.slots[1]) ? 0 : 1;
      if (want !== f.cur && f.fireCd <= 0 && sc(f.slots[want]) >= 0) inp.slot = want;
    }
    const safeR = Math.max(3.2, z.r - 3.2);
    const seaS = w.tide ? tideLevel(duelMapOf(st), dSt.rt + 15) : 0;   // 밀물전: 15초 뒤 물 높이로 피할 때를 정함
    const outNow = w.tide ? f.swim || seaS - f.y > 0.95 : Math.hypot(f.x - z.x, f.z - z.z) > safeR;
    let gx = null, gz = null, faceYaw = null, facePitch = 0, wantRun = true;

    if (visible) {
      ai.state = "fight";
      const dx = tgt.x - f.x, dz = tgt.z - f.z, d = Math.hypot(dx, dz);
      ai.seeT += dt;
      ai.errT -= dt;
      const LV = botLv(st, f), LA = tgt.isBot ? LV.ally : LV.aim;
      const base = (0.03 + d * 0.0008) / ai.skill * LA * (tgt.isBot ? 1.45 : 1.25);
      if (ai.errT <= 0) { ai.errT = 0.35 + R() * 0.3; ai.errY = (R() - 0.5) * base * 4; ai.errP = (R() - 0.5) * base * 2.5; }
      const settle = Math.max(0.2, 1.55 - ai.seeT * 0.85);
      const ty = tgt.y + (tgt.crouch ? 0.85 : 1.25) - eyeOf(f);
      faceYaw = Math.atan2(-dx, -dz) + ai.errY * settle;
      facePitch = Math.atan2(ty, d) + ai.errP * settle;
      const W = curWeapon(f);
      if (!W.melee && f.rcK > 0) { const rc = recoilAt(W.id, f.rcK, f.rcMul || 1, _rc), comp = clamp(0.25 + ai.skill * 0.45, 0.55, 0.8); facePitch -= rc[0] * comp; faceYaw += rc[1] * comp; }
      const pref = BOT_OPT[W.id] ? BOT_OPT[W.id][3] : W.id === "shotgun" ? 8 : W.id === "smg" ? 14 : W.id === "sniper" ? 32 : W.id === "pistol" ? 16 : W.id === "revolver" ? 18 : W.id === "battle" ? 24 : 24;
      const yawOff = Math.abs(angDiff(f.yaw, Math.atan2(-dx, -dz)));
      ai.burstT -= dt; ai.pauseT -= dt;
      const inRange = d < (W.melee ? 2.4 : W.range * 0.95);
      if (ai.seeT > ai.react * (tgt.isBot ? 1 : LV.react) && yawOff < 0.24 && inRange && ai.pauseT <= 0) {
        if (ai.burstT <= 0) ai.burstT = 0.4 + R() * 0.35;
        inp.fire = W.auto || W.arrow ? true : (f.fireCd <= 0 && R() < 0.5);
        if (ai.burstT - dt <= 0 && !W.arrow) { ai.pauseT = (0.32 + R() * 0.32) * (tgt.isBot ? 1 : LV.pause); ai.burstT = 0; }
      }
      inp.ads = W.id === "sniper" || W.id === "marksman" || (W.ammo !== "shell" && d > 16 && R() < 0.85);
      if (slot && slot.mag === 0) { inp.fire = false; inp.reload = true; }
      // 연막·수류탄 가끔 사용
      if (f.smokes > 0 && f.throwCd <= 0 && d > 9 && st.time - f.hurtT < 1.2 && f.hp < 78 && R() < 0.03) {
        inp.smoke = true; inp.fire = false; ai.throwP = fragPitchFor(Math.min(12, d * 0.55), 0, nadeVf(f, tgt.x, tgt.z), runUp(f));
      } else if (f.frags > 0 && f.throwCd <= 0 && d > 10 && d < 24 && R() < 0.008) {
        inp.throw = true; inp.fire = false; ai.throwP = fragPitchFor(d, tgt.y - f.y, nadeVf(f, tgt.x, tgt.z), runUp(f)); inp.cook = d > 17 ? 0.6 : 0;
      }
      // 엄폐물 사이로 이동하며 각 잡고 쏘기 + 모서리 기울이기
      ai.strafeT -= dt;
      if (ai.strafeT <= 0) { ai.strafeT = 0.75 + R() * 0.7; ai.strafe = -ai.strafe || 1; ai.strafeLen = 2.8 + R() * 1.4; ai.sx0 = f.x; ai.sz0 = f.z; if (R() < 0.14 && f.onGround) ai.jumpT = 0.1; }
      const ux = dx / (d || 1), uz = dz / (d || 1);
      let fwd = d > pref * 1.25 ? 1 : d < pref * 0.65 ? -1 : 0;
      if (tgt.hp < 40 && f.hp > 50 && d > pref * 0.7) fwd = 1;
      gx = f.x + ux * fwd * 4 + -uz * ai.strafe * 5; gz = f.z + uz * fwd * 4 + ux * ai.strafe * 5;
      wantRun = d > pref * 1.5;
      if (f.onGround && d > 6 && f.moveSpd < 2.2) {
        const rx = Math.cos(f.yaw), rz = -Math.sin(f.yaw);
        const blkL = blockedAt(w, f.x - rx * 0.9, f.z - rz * 0.9, 0.3);
        const blkR = blockedAt(w, f.x + rx * 0.9, f.z + rz * 0.9, 0.3);
        if (blkL && !blkR) inp.lean = 1; else if (blkR && !blkL) inp.lean = -1;
      }
      // 가까운 엄폐물 피킹(8m 이상, 밀물 안): 숨고-내밀고-기울여 쏘기
      if (!ai.peek && d > 8 && W.ammo !== "shell" && st.time >= (ai.peekCd || 0) && !outNow && z.r > 10) {
        ai.peekCd = st.time + 1.2 + R() * 1.2;
        const cov = findCover(st, f, tgt);
        if (cov && Math.hypot(cov.x - f.x, cov.z - f.z) < 12 && Math.hypot(cov.x - z.x, cov.z - z.z) < safeR) {
          ai.peek = { x: cov.x, z: cov.z, until: st.time + 5.5 + R() * 3.0, hide: true, sw: st.time + 0.8, side: R() < 0.5 ? 1 : -1 };
        }
      }
      if (ai.peek) {
        const pk = ai.peek;
        if (st.time > pk.until || d < 7 || Math.hypot(pk.x - z.x, pk.z - z.z) > safeR) { ai.peek = null; ai.peekCd = st.time + 1.5 + R() * 1.5; }
        else {
          const lx = tgt.x - pk.x, lz = tgt.z - pk.z, ll = Math.hypot(lx, lz) || 1;
          if (!pk.hide && st.time - f.hurtT < 0.5 && st.time > (pk.duckCd || 0)) { pk.hide = true; pk.sw = st.time + 0.8 + R() * 0.45; pk.duckCd = st.time + 1.4; }
          if (st.time > pk.sw) { pk.hide = !pk.hide; pk.sw = st.time + (pk.hide ? 0.75 + R() * 0.45 : 1.15 + R() * 0.65); if (!pk.hide && R() < 0.5) pk.side = -pk.side; }
          if (!pk.hide) {
            let px = pk.x - lz / ll * pk.side * 2.1, pz = pk.z + lx / ll * pk.side * 2.1;
            if (blockedAt(w, px, pz, 0.45, true)) { pk.side = -pk.side; px = pk.x - lz / ll * pk.side * 2.1; pz = pk.z + lx / ll * pk.side * 2.1; }
            gx = px; gz = pz; inp.lean = pk.side;
          } else {
            gx = pk.x; gz = pk.z; inp.fire = false; inp.lean = 0;
            if (slot && slot.mag < WEAPONS[slot.w].mag * 0.65 && f.ammo[WEAPONS[slot.w].ammo] > 0) inp.reload = true;
          }
        }
      }
      if (ai.jumpT > 0) { inp.jump = true; ai.jumpT = 0; }
      inp.crouch = !!(ai.peek && ai.peek.hide && Math.hypot(ai.peek.x - f.x, ai.peek.z - f.z) < 0.8);
    } else {
      ai.state = "hunt";
      ai.peek = null; inp.ads = false; inp.crouch = false;
      if (slot && slot.mag < WEAPONS[slot.w].mag * 0.55 && f.ammo[WEAPONS[slot.w].ammo] > 0 && f.reloadT <= 0) inp.reload = true;
      // 적이 잠깐 엄폐 뒤에 숨었을 때 수류탄 투척
      if (ai.lastSeen && f.frags > 0 && f.throwCd <= 0 && ai.lostT > 0.5 && ai.lostT < 2.8) {
        const ld = Math.hypot(ai.lastSeen.x - f.x, ai.lastSeen.z - f.z);
        if (ld > 10 && ld < 23 && R() < 0.015) {
          faceYaw = Math.atan2(-(ai.lastSeen.x - f.x), -(ai.lastSeen.z - f.z));
          inp.throw = true; ai.throwP = fragPitchFor(ld, 0, nadeVf(f, ai.lastSeen.x, ai.lastSeen.z), runUp(f)); inp.cook = 0.9;   // 숨은 적: 익혀서 빨리 터지게(도망칠 틈 줄임)
        }
      }
      ai.duelT = (ai.duelT || 0) - dt;
      const inZ = w.tide ? p => seaS - p[2] < 0.8 : p => Math.hypot(p[0] - z.x, p[1] - z.z) <= safeR;
      if (!ai.duelPt || ai.duelT <= 0 || (Math.hypot(ai.duelPt[0] - f.x, ai.duelPt[1] - f.z) < (ai.onLane ? 2.2 : 1.6) && (!w.tide || Math.abs(ai.duelPt[2] - f.y) < 1.2)) || !inZ(ai.duelPt)) duelGoal(st, f, inZ, safeR);
      gx = ai.duelPt[0]; gz = ai.duelPt[1]; wantRun = true;
      if (ai.lastSeen && ai.lostT < 2.5) faceYaw = Math.atan2(-(ai.lastSeen.x - f.x), -(ai.lastSeen.z - f.z));
      else if (ai.heard && st.time - ai.heard.t < 2.2) faceYaw = Math.atan2(-(ai.heard.x - f.x), -(ai.heard.z - f.z));
    }
    // 원 밖이면 무조건 안쪽으로(싸움 중에도 안쪽으로 걸으며 사격)
    if (w.tide && outNow && visible) {   // 물이 차오르면 싸우면서도 높은 곳으로
      const inZ = p => seaS - p[2] < 0.8;
      ai.duelT = (ai.duelT || 0) - dt; if (!ai.duelPt || !inZ(ai.duelPt) || ai.duelT <= 0) duelGoal(st, f, inZ, safeR);
      gx = ai.duelPt[0]; gz = ai.duelPt[1]; ai.peek = null;
    } else if (!w.tide && (outNow || (gx != null && Math.hypot(gx - z.x, gz - z.z) > safeR))) {
      const dd = Math.hypot(f.x - z.x, f.z - z.z) || 1;
      const rr = Math.max(0, safeR * 0.65);
      gx = z.x + (f.x - z.x) / dd * Math.min(dd * 0.5, rr);
      gz = z.z + (f.z - z.z) / dd * Math.min(dd * 0.5, rr);
      if (outNow) { ai.peek = null; wantRun = !visible; }
    }
    // 장애물 회피 + 끼임 탈출
    let mvYaw = f.yaw, moving = false, onNav = false;
    if (w.tide && outNow && !visible && (f.swim || w.sea - f.y > -1.6)) faceYaw = null;   // 물이 코앞이면 뒤돌아보지 않고 달림
    if (gx != null) {
      if (w.nav && (!visible || outNow) && !(ai.detourT > 0)) { const q = w.tide ? tideGo(st, f, gx, gz, ai.duelPt ? ai.duelPt[2] : null) : duelNav(st, f, gx, gz); gx = q[0]; gz = q[1]; onNav = !!q[2]; }   // 벽을 돌아가는 다음 점
      const dx = gx - f.x, dz = gz - f.z, d = Math.hypot(dx, dz);
      if (d > (onNav ? 0.15 : 0.5)) {
        moving = true;
        mvYaw = Math.atan2(-dx, -dz);
        if (ai.detourT > 0) { mvYaw += ai.detour; ai.detourT -= dt; }
        else if (!onNav) {
          for (const off of [0, 0.65, -0.65, 1.3, -1.3, 2.0, -2.0]) {
            const yy = mvYaw + off, px = f.x - Math.sin(yy) * 1.9, pz = f.z - Math.cos(yy) * 1.9;
            if (!blockedAt(w, px, pz, 0.45, true) && roomAt(w, px, pz, 0.3) < 0 && Math.hypot(px - z.x, pz - z.z) < z.r - 1.2) {
              if (off) { ai.detour = off; ai.detourT = 0.4; }
              mvYaw = yy; break;
            }
          }
        }
      }
    }
    ai.stuckT += dt;
    if (ai.stuckT > 0.8) {
      if (moving && Math.hypot(f.x - ai.lx, f.z - ai.lz) < 0.45) {
        inp.jump = f.onGround; ai.detour = (R() < 0.5 ? 1 : -1) * (1.2 + R() * 0.9); ai.detourT = 0.35 + R() * 0.3; ai.duelPt = null; ai.peek = null; ai.nav = ai.navD = null;
      }
      ai.stuckT = 0; ai.lx = f.x; ai.lz = f.z;
    }
    if (!inp.fire && f.moveSpd < 0.45) {
      ai.idleT = (ai.idleT || 0) + dt;
      if (ai.idleT > 1.4) {
        ai.idleT = 0; ai.duelPt = null; ai.peek = null;
        mvYaw = Math.atan2(-(z.x - f.x), -(z.z - f.z)) + (R() - 0.5) * 1.4;
        moving = true; wantRun = true; inp.jump = f.onGround && R() < 0.4;
      }
    } else ai.idleT = 0;
    const want = faceYaw != null ? faceYaw : mvYaw;
    const turn = (visible ? 6.0 : 4.8) * dt;
    ai.yaw = f.yaw + clamp(angDiff(f.yaw, want), -turn, turn);
    ai.pitch = f.pitch + clamp(facePitch - f.pitch, -turn, turn);
    inp.yaw = ai.yaw; inp.pitch = ai.pitch;
    if (ai.throwP != null) { if (inp.throw || inp.smoke) inp.pitch = ai.throwP; ai.throwP = null; }
    if (moving && w.tide && !f.swim && f.onGround) {   // 물이 깊은 아래로 발을 헛디디지 않기
      const wx = f.x - Math.sin(mvYaw) * 0.9, wz = f.z - Math.cos(mvYaw) * 0.9, wy = groundAt(w, wx, wz, f.y);
      if (f.y - wy > 0.6 && seaS - wy > TIDE.SWIM - 0.1) { moving = false; ai.nav = ai.navD = null; if (R() < 0.04) ai.duelPt = null; }
    }
    if (moving) {
      const rel = angDiff(ai.yaw, mvYaw);
      inp.mx = -Math.sin(rel); inp.mz = -Math.cos(rel);
      inp.sprint = wantRun && Math.abs(rel) < 0.55;
    } else { inp.mx = 0; inp.mz = 0; inp.sprint = false; }
  }
  // 집 드나드는 길: [x, z, 곧장 가기]. 안 → 문 안쪽 점 → 문 밖 점, 밖 → (옆·뒤면 모퉁이) → 문 밖 점 → 문 안쪽 점
  function stairRoute(r, f, wantUp, fighting) {
    const s = r.stair, onUp = f.y > r.up.fy - 0.5, [lx, lz] = roomLocal(r, f.x, f.z), W = (a, b) => [r.x + a * r.cos + b * r.sin, r.z - a * r.sin + b * r.cos];
    const onX = Math.abs(lx - s.xc) < 0.42, inRun = onX && lz < s.zb + 0.35 && lz > s.zt - 0.4;
    if (onUp) { if (wantUp || fighting) return null; return inRun ? W(s.xc, s.zb + 0.4) : W(s.xc, s.zt); }   // 2층 → 계단 들머리 → 아래(구멍으로 계단에 내려섬)
    if (f.y > r.fy + 0.25 && Math.abs(lx - s.xc) < 0.7 && lz < s.zb + 0.35 && lz > s.zt - 0.4) return wantUp ? W(s.xc, s.zt) : W(s.xc, s.zb + 0.4);   // 계단 위(옆은 벽·난간·2층 바닥에 막힘): 계단을 따라 끝까지
    if (!wantUp) return null;
    return inRun ? W(s.xc, s.zt) : W(s.xc, s.zb);
  }
  function doorRoute(w, f, rf, rg) {
    if (rf >= 0) {
      const r = w.rooms[rf], [lx, lz] = roomLocal(r, f.x, f.z);
      if ((Math.abs(lx) < 0.45 && lz > r.hd - 1.3) || Math.hypot(f.x - r.inn[0], f.z - r.inn[1]) < 0.5) return [r.out[0], r.out[1], true];
      return [r.inn[0], r.inn[1], Math.abs(lx) < 1.4 && lz > r.hd - 2.4];
    }
    const r = w.rooms[rg], [lx, lz] = roomLocal(r, f.x, f.z);
    if ((lz > r.hd - 0.4 && Math.abs(lx) < 0.5 && lz < r.hd + 2.6) || Math.hypot(f.x - r.out[0], f.z - r.out[1]) < 0.7) return [r.inn[0], r.inn[1], true];
    const q = viaCorner(r, f.x, f.z, r.out[0], r.out[1]);
    return q ? [q[0], q[1], false] : [r.out[0], r.out[1], lz > r.hd && lz < r.hd + 3.5 && Math.abs(lx) < 2.2];
  }
  // 집 둘레 돌아가기: f → (tx,tz) 줄이 집(벽 바깥 + 0.45m)을 지나면, f 에서 곧장 보이는 모퉁이 중 돌아가는 길이 가장 짧은 곳. 안 지나면 null
  function viaCorner(r, fx, fz, tx, tz) {
    const ex = r.hw + 0.22 + 0.45, ez = r.hd + 0.22 + 0.45;
    const [ax, az] = roomLocal(r, fx, fz), [bx, bz] = roomLocal(r, tx, tz);
    const hits = (x0, z0, x1, z1) => {   // 선분이 사각형(±ex, ±ez)을 지나는가(슬랩)
      let t0 = 0, t1 = 1; const dx = x1 - x0, dz = z1 - z0;
      for (const [o, d, m] of [[x0, dx, ex], [z0, dz, ez]]) {
        if (Math.abs(d) < 1e-9) { if (o <= -m || o >= m) return false; continue; }
        let a = (-m - o) / d, b = (m - o) / d; if (a > b) { const t = a; a = b; b = t; }
        if (a > t0) t0 = a; if (b < t1) t1 = b; if (t0 >= t1) return false;
      }
      return true;
    };
    if (Math.abs(bx) < ex && Math.abs(bz) < ez) return null;   // 목표가 벽 바로 옆(문 앞 등): 그냥 감
    if (!hits(ax, az, bx, bz)) return null;
    let best = null, bd = 1e9;
    for (const sx of [-1, 1]) for (const sz of [-1, 1]) {
      const cx = sx * (ex + 0.7), cz = sz * (ez + 0.7);
      if (hits(ax, az, cx, cz) || Math.hypot(cx - ax, cz - az) < 0.8) continue;
      const d = Math.hypot(cx - ax, cz - az) + Math.hypot(bx - cx, bz - cz) + (hits(cx, cz, bx, bz) ? 6 : 0);
      if (d < bd) { bd = d; best = [r.x + cx * r.cos + cz * r.sin, r.z - cx * r.sin + cz * r.cos]; }
    }
    return best;
  }
  // 봇 팀전 도우미
  function nearMate(st, f) {
    let o = null, d = 1e9;
    for (const m of st.fighters) if (m !== f && m.alive && !m.downed && m.team === f.team) { const dd = Math.hypot(m.x - f.x, m.z - f.z) - (m.isBot ? 0 : 8); if (dd < d) { d = dd; o = m; } }
    return o && { o, d: Math.hypot(o.x - f.x, o.z - f.z) };
  }
  function reviveTarget(st, f) {   // 봇 넷 중 셋쯤만 살리러 감(roamPref), 사람 동료는 모두 살리러 감
    let best = null, bd = 120;
    for (const o of st.fighters) {
      if (o === f || !o.alive || !o.downed || o.revivedOnce || o.team !== f.team) continue;
      if (o.isBot && f.ai.roamPref > 0.75) continue;
      if (o.revBy >= 0 && o.revBy !== f.id && st.fighters[o.revBy].reviving === o.id) continue;
      const d = Math.hypot(o.x - f.x, o.z - f.z);
      if (d / 6.5 + REVIVE_T + 1 > o.hp * BLEED / 100) continue;   // 뛰어가도 피 흘려 죽기 전에 못 닿으면 안 감
      const oz = zoneHitT(st, o.x, o.z); if (oz < d / 6.5 + REVIVE_T + 4 + Math.max(0, Math.hypot(o.x - st.zone.tx, o.z - st.zone.tz) - st.zone.tr) / 6) continue;   // 12/16 살리고 나서 둘 다 밀물을 벗어날 틈이 없으면 안 감
      if (d < bd) { bd = d; best = o; }
    }
    return best;
  }
  // 쓰러진 봇: 서 있는 동료 쪽으로 기어감(못 쏨)
  function botDowned(st, f, dt) {
    const inp = f.input, ai = f.ai;
    inp.fire = false; inp.ads = false; inp.sprint = false; inp.jump = false; inp.use = false; inp.reload = false; inp.heal = false; inp.throw = false; inp.cook = 0; inp.slot = -1;
    ai.state = "downed"; ai.target = null;
    const m = nearMate(st, f);
    const zh = zoneHitT(st, f.x, f.z), z = st.zone;
    if (f.revBy < 0 && zh < 12 && z.tr >= 0 && (!m || m.d > 5)) {   // 12/16 밀물이 닿을 자리면 동료보다 원 안쪽으로 먼저 기어감
      const want = Math.atan2(-(z.tx - f.x), -(z.tz - f.z)), turn = 3 * dt;
      inp.yaw = f.yaw + clamp(angDiff(f.yaw, want), -turn, turn); inp.pitch = 0;
      const rel = angDiff(inp.yaw, want); inp.mx = -Math.sin(rel); inp.mz = -Math.cos(rel);
    } else if (m && m.d > 1.6 && f.revBy < 0) {
      const want = Math.atan2(-(m.o.x - f.x), -(m.o.z - f.z)), turn = 3 * dt;
      inp.yaw = f.yaw + clamp(angDiff(f.yaw, want), -turn, turn); inp.pitch = 0;
      const rel = angDiff(inp.yaw, want); inp.mx = -Math.sin(rel); inp.mz = -Math.cos(rel);
    } else { inp.mx = 0; inp.mz = 0; inp.yaw = f.yaw; inp.pitch = 0; }
  }
  function findCover(st, f, tgt) {
    let best = null, bd = 18;
    const w = st.world;
    const fr = roomAt(w, f.x, f.z);
    for (const c of w.colliders) {
      if (c.y1 - c.y0 < 1.4 || c.nb || c.vo) continue;
      if (w.tide && (c.hid || c.sl || c.br > 2.8 || c.y0 > f.y + 0.6 || c.y1 < f.y + 1.2)) continue;
      if (c.room != null && !(c.fu && c.room === fr)) continue;   // 집 벽·살림: 같은 방 안 살림만(벽 너머 자리로 가려다 끼지 않게)
      const d = Math.hypot(c.x - f.x, c.z - f.z);
      if (d > bd) continue;
      const ux = c.x - tgt.x, uz = c.z - tgt.z, ul = Math.hypot(ux, uz) || 1;
      const off = c.br + 0.9;
      best = { x: c.x + ux / ul * off, z: c.z + uz / ul * off }; bd = d;
    }
    return best;
  }

  // ───────── 한 틱 ─────────
  // 12/25 봇 하나의 판단이 고장 나도(없는 상대를 찾는 등) 그 봇만 이번 단계를 직전 입력으로 넘기고 세상은 계속 감. 전엔 뒤 순서 사람·차·수류탄·조류가 통째로 멈췄음. 오류는 숨기지 않고 처음 한 번 콘솔에, 횟수는 st._botErr(시험이 0 인지 봄)
  function botOops(st, e) {
    st._botErr = (st._botErr || 0) + 1; if (st._botErr > 1) return;
    try { if (typeof window !== "undefined" && window.reportError) window.reportError(e); else console.error(e); } catch (x) {}
  }
  function step(st, dt) {
    if (st.over && st.time - (st.endT || st.time) > 30) return;
    st.time += dt;
    if (!st.over) { if (st.range) stepRange(st, dt); else if (st.duel) updateDuel(st, dt); else updateZone(st, dt); }
    for (const f of st.fighters) {
      if (!f.alive || f.dummy) continue;
      f.bloom = Math.max(0, (f.bloom || 0) - dt * 0.12);
      recoilTick(f, dt);
      if (!f.isBot && f.alive && !(f.fallT > 0) && f.onGround) { if (!f.idleA || Math.hypot(f.x - f.idleA.x, f.z - f.idleA.z) > 4) f.idleA = { x: f.x, z: f.z, t: st.time }; }   // 거의 안 움직인 시간 재기
      if (f.isBot) { if (st.botsOn) { if (st.world.tide) BY = f.y; try { botThink(st, f, dt); if (curWeapon(f).arrow) botBow(f); } catch (e) { botOops(st, e); } BY = null; } else { const i = f.input; i.mx = i.mz = 0; i.fire = false; i.yaw = f.yaw; i.pitch = f.pitch; i.jump = false; } }
      stepFighter(st, f, dt);
    }
    stepVehicles(st, dt);
    stepGrenades(st, dt);
    if (st.arrows.length) stepArrows(st, dt);
    if (st.world.doors) stepDoors(st, dt);
    for (let i = st.smokes.length - 1; i >= 0; i--) if (st.time - st.smokes[i].t0 > SMOKE.life) st.smokes.splice(i, 1);
    if (st.over && st.endT == null) st.endT = st.time;
    if (st.events.length > 800) st.events.splice(0, st.events.length - 800);
    if (st._lagOn) lagRecord(st);   // 같이 하기 방장만: 손님 총알을 '그 손님이 보던 자리'로 판정할 때 씀
  }

  // ───────── 방장 넘기기 백업(12/16 BK '방장 넘기기로 해줘') ─────────
  // 판 전체 상태를 JSON 으로 옮길 수 있는 꼴로. 섬(world)·물건 처음 자리는 같은 씨앗·설정으로 만든 판에 이미 있으니 뺌.
  // 사람·차·물건을 가리키는 값은 {$f|$v|$p: 번호}, 난수는 {$r: 자리}, 무한·NaN 은 {$n}. '_' 로 시작하는 값(그림·손님 보간용)은 뺌.
  const ST_SKIP = { world: 1, events: 1, fighters: 1, pickups: 1, vehicles: 1, seed: 1, rule: 1, zk: 1, mode: 1, teamSize: 1, teamMode: 1, guest: 1, paused: 1, pick0: 1, map: 1 };
  function snapshotFull(st) {
    const ref = new Map();
    st.fighters.forEach(f => ref.set(f, { $f: f.id })); (st.vehicles || []).forEach(v => ref.set(v, { $v: v.id })); st.pickups.forEach(p => ref.set(p, { $p: p.id }));
    const enc = (v, top) => {
      if (v === null || v === undefined) return v === null ? null : undefined;
      if (typeof v === "number") return isFinite(v) ? v : { $n: String(v) };
      if (typeof v === "function") return v.getState ? { $r: v.getState() } : undefined;
      if (typeof v !== "object") return v;
      if (!top && ref.has(v)) return ref.get(v);
      if (v instanceof Set || v instanceof Map) return undefined;
      if (Array.isArray(v)) return v.map(x => { const e = enc(x); return e === undefined ? null : e; });
      const o = {};
      for (const k in v) { if (k[0] === "_") continue; const e = enc(v[k]); if (e !== undefined) o[k] = e; }
      return o;
    };
    const S = {};
    for (const k in st) { if (ST_SKIP[k] || k[0] === "_") continue; const e = enc(st[k]); if (e !== undefined) S[k] = e; }
    const p0 = st.pick0 || 1, T = [], X = [];
    for (const p of st.pickups) { if (p.id < p0) { if (p.taken) T.push(p.id); } else if (!p.taken) X.push(enc(p, true)); }   // 뒤에 생겨 이미 주운 것은 뺌
    return { v: 1, S, F: st.fighters.map(f => enc(f, true)), V: (st.vehicles || []).map(v => enc(v, true)), T, X };
  }
  function restoreFull(st, d) {
    if (!d || d.v !== 1) return false;
    const P = new Map(st.pickups.map(p => [p.id, p]));
    const dec = v => {
      if (v === null || typeof v !== "object") return v;
      if (Array.isArray(v)) return v.map(dec);
      if (v.$f != null) return st.fighters[v.$f]; if (v.$v != null) return st.vehicles[v.$v]; if (v.$p != null) return P.get(v.$p) || null;
      if (v.$n != null) return Number(v.$n);
      const o = {}; for (const k in v) o[k] = dec(v[k]); return o;
    };
    const into = (t, src) => {   // 같은 물체에 덮어씀(그림 쪽이 같은 물체를 붙들고 있음). '_' 값은 그대로 둠
      for (const k of Object.keys(t)) if (k[0] !== "_" && !(k in src)) delete t[k];
      for (const k in src) {
        const v = src[k];
        if (v && typeof v === "object" && v.$r != null) { if (t[k] && t[k].setState) t[k].setState(v.$r); continue; }
        if (k === "input" && t.input && v && typeof v === "object") { Object.assign(t.input, dec(v)); continue; }
        t[k] = dec(v);
      }
    };
    // 물건: 처음 것(씨앗)은 주운 표시만, 뒤에 생긴 것은 통째로(같은 번호가 있으면 그 물체를 씀)
    const p0 = st.pick0 || 1, tk = new Set(d.T), base = st.pickups.filter(p => p.id < p0);
    base.forEach(p => { p.taken = tk.has(p.id); });
    const ex = d.X.map(x => { const p = P.get(x.id) || {}; P.set(x.id, p); return p; });
    st.pickups.length = 0; st.pickups.push(...base, ...ex);
    d.F.forEach((x, i) => { if (st.fighters[i]) into(st.fighters[i], x); });
    (d.V || []).forEach((x, i) => { if (st.vehicles && st.vehicles[i]) into(st.vehicles[i], x); });
    d.X.forEach((x, i) => into(ex[i], x));
    for (const k in d.S) {
      const v = d.S[k];
      if (v && typeof v === "object" && v.$r != null) { if (st[k] && st[k].setState) st[k].setState(v.$r); continue; }
      if (st[k] && typeof st[k] === "object" && !Array.isArray(st[k]) && v && typeof v === "object" && !Array.isArray(v)) { into(st[k], v); continue; }
      if (Array.isArray(st[k]) && Array.isArray(v)) { st[k].length = 0; st[k].push(...dec(v)); continue; }
      st[k] = dec(v);
    }
    for (const k of Object.keys(st)) if (!ST_SKIP[k] && k[0] !== "_" && !(k in d.S) && typeof st[k] !== "function") delete st[k];   // 백업 땐 없던 값(endT 등)
    st.events.length = 0;
    return true;
  }

  return {
    WEAPONS, heft, heftOf, drawT, LEG_MUL, legTop, THROW, fragDmg, SMOKE, FLASH, ARROW, drawPow, fallMul, SPEC_IDS, LOAD_P, LOAD_S, flashOn, smokeBlocks, TIERS, GUN_IDS, AMMO_NAME, ITEM_NAME, ZONE_PHASES, DUEL, DUEL_MAPS, DUEL_MAP_IDS, TIDE, TIDE_MAP_IDS, tideLevel, tideNext, setSea, topAt, duelRule, duelMapOf, isDuelMode,
    MODES, MODE_NAME, RULES, RULE_NAME, RULE_DESC, REVIVE_T, REVIVE_R, BLEED, downedMateNear,
    createMatch, step, moveFighter, collidersNear, pushOut, topAt, roomAt, fragPath, fragPitchFor, FRAG_V, MOM_K, RUNUP, COOK_MAX, WIND_AT, nadeSurf, shapeBox, shapeSeg, rayShot, rockShape, rockForm, rockVar, palmShape, crateShape, heightAt, groundAt, slopeAt, castRay, canSee, eyeOf, leanOffset, curWeapon, currentSpread,
    pickUp, slotOf, PRIMARY_IDS, SECONDARY_IDS, applyDamage, firstMatch, nearestPickup, wants, rng, makeNoise, blankInput, roadDist, noiseRange, WALK_Q, BREATH_R,
    VEH, leanOf, turnRate, stepVehicles, driveVehicle, placeOccupants, vehicleNear, vehBox, enterVehicle, exitVehicle, vehDamage,
    RANGE, rgAt, rgDS, inRange, rangeRun, shotsToDrop,
    snapshotFull, restoreFull, zph, recoilAt, recoilTick, RC_TOUCH, TOWN, inHole, blockedAt, DOOR, stepDoors, resetDoors, doorAim, doorUse, doorFirst, doorBreak, doorSet, doorPose, LAG_MAX, lagBack, lagFwd,
    _botThink: (st, f, dt) => botThink(st, f, dt), _newAI: R => newAI(R),   // 시험용(사람 대역)
  };
})();
