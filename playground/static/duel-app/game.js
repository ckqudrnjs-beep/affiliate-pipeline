/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
(() => {
  const CAREER_KEY = "neon_duel_career_v1";
  // 5락실 게임 아이템(사이트 코인 상점, 겉모습만): 게임 페이지 안 창(iframe)이면 부모 페이지 Bonus 에서 읽는다.
  const SITE_SKIN = (() => {
    let xh = "", tr = "";
    try { const B = window.parent !== window && window.parent.Bonus; if (B && B.gitem) { xh = B.gitem("duel", "xh") || ""; tr = B.gitem("duel", "tr") || ""; } } catch (e) {}
    return { xh, tr };
  })();
  const SKIN_XH = { gold: "#ffd23f", pink: "#ff4fd8", lime: "#7cff4f" };
  const SKIN_TR = { gold: 0xffd23f, pink: 0xff4fd8, lime: 0x7cff4f };
  function myTracerColor(c) { return SKIN_TR[SITE_SKIN.tr] ?? c; }
  function escHtml(v) { return String(v).replace(/[&<>"']/g, ch => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[ch])); }
  if (SKIN_XH[SITE_SKIN.xh]) document.documentElement.style.setProperty("--nd-xh", SKIN_XH[SITE_SKIN.xh]);
  const QUALITY_KEY = "neon_duel_quality_v1";

  // Only Sniper Rifle gets 2.0x Headshot bonus; all other guns deal 1.0x on head (icegun freezes on head!)
  const WEAPONS = {
    pulse: { id: "pulse", name: "PULSE AR", slot: 1, dmg: 24, headMult: 1.0, rpm: 560, mag: 28, reload: 1.3, spread: 0.015, pellets: 1, range: 120, color: 0x38bdf8, auto: true, recZ: 0.14, recRot: 0.16, recPitch: 0.026, recYaw: 0.012 },
    ak47: { id: "ak47", name: "VOLT RIFLE", slot: 1, dmg: 33, headMult: 1.0, rpm: 460, mag: 30, reload: 1.45, spread: 0.020, pellets: 1, range: 130, color: 0xf59e0b, auto: true, recZ: 0.22, recRot: 0.26, recPitch: 0.044, recYaw: 0.022 },
    m4: { id: "m4", name: "ARC CARBINE", slot: 1, dmg: 24, headMult: 1.0, rpm: 620, mag: 30, reload: 1.25, spread: 0.011, pellets: 1, range: 125, color: 0x60a5fa, auto: true, recZ: 0.12, recRot: 0.14, recPitch: 0.022, recYaw: 0.009 },
    uzi: { id: "uzi", name: "STORM SMG", slot: 1, dmg: 15, headMult: 1.0, rpm: 640, mag: 32, reload: 1.2, spread: 0.036, pellets: 1, range: 60, color: 0x34d399, auto: true, recZ: 0.14, recRot: 0.18, recPitch: 0.032, recYaw: 0.028 },
    sniper: { id: "sniper", name: "VOLT RAILGUN", slot: 1, dmg: 78, headMult: 2.0, rpm: 42, mag: 5, reload: 1.8, cycle: "bolt", spread: 0.001, pellets: 1, range: 180, color: 0xa855f7, auto: false, recZ: 0.36, recRot: 0.48, recPitch: 0.095, recYaw: 0.012 },
    bow: { id: "bow", name: "ENERGY BOW", slot: 1, dmg: 68, headMult: 1.0, rpm: 85, mag: 1, reload: 0.72, spread: 0.002, pellets: 1, range: 140, color: 0x22c55e, auto: false, recZ: 0.08, recRot: 0.09, recPitch: 0.01, recYaw: 0.002 },
    icegun: { id: "icegun", name: "CRYO FROST", slot: 1, dmg: 20, headMult: 1.0, rpm: 240, mag: 16, reload: 1.35, spread: 0.014, pellets: 1, range: 95, color: 0x7dd3fc, auto: true, freeze: 2.5, recZ: 0.09, recRot: 0.07, recPitch: 0.008, recYaw: 0.003 },
    shotgun: { id: "shotgun", name: "NOVA SHOTGUN", slot: 1, dmg: 14, headMult: 1.0, rpm: 72, mag: 6, reload: 1.6, cycle: "pump", spread: 0.075, pellets: 8, range: 45, color: 0xf97316, auto: false, recZ: 0.28, recRot: 0.34, recPitch: 0.055, recYaw: 0.01 },
    pistol: { id: "pistol", name: "TACHYON PISTOL", slot: 2, dmg: 19, headMult: 1.0, rpm: 300, mag: 12, reload: 1.0, spread: 0.010, pellets: 1, range: 85, color: 0x22d3ee, auto: false, recZ: 0.12, recRot: 0.15, recPitch: 0.018, recYaw: 0.004 },
    revolver: { id: "revolver", name: "HEAVY REVOLVER", slot: 2, dmg: 34, headMult: 1.0, rpm: 110, mag: 6, reload: 1.35, cycle: "hammer", spread: 0.007, pellets: 1, range: 95, color: 0xfbbf24, auto: false, recZ: 0.22, recRot: 0.28, recPitch: 0.045, recYaw: 0.008 },
    katana: { id: "katana", name: "NEON KATANA", slot: 3, dmg: 60, headMult: 1.0, rpm: 140, mag: 1, reload: 0, spread: 0, pellets: 1, range: 4.8, color: 0xfacc15, auto: false, melee: true, recZ: 0.05, recRot: 0.05, recPitch: 0, recYaw: 0 },
    fist: { id: "fist", name: "POWER FIST", slot: 3, dmg: 45, headMult: 1.0, rpm: 220, mag: 1, reload: 0, spread: 0, pellets: 1, range: 3.6, color: 0xf97316, auto: true, melee: true, recZ: 0.08, recRot: 0.06, recPitch: 0.01, recYaw: 0 },
    frag: { id: "frag", name: "FRAG CORE", slot: 4, dmg: 80, headMult: 1.0, rpm: 60, mag: 3, reload: 0, spread: 0, pellets: 1, range: 40, color: 0xfb4966, auto: false, grenade: true, recZ: 0.05, recRot: 0.05, recPitch: 0, recYaw: 0 }
  };

  const DIFF_CFG = {
    rookie: { acc: 0.14, fireInterval: 0.72, speed: 5.5, reaction: 0.9, hitP: 0.25 },
    veteran: { acc: 0.075, fireInterval: 0.45, speed: 7.2, reaction: 0.55, hitP: 0.42 },
    ace: { acc: 0.038, fireInterval: 0.30, speed: 8.8, reaction: 0.3, hitP: 0.58 },
    ladder: { acc: 0.14, fireInterval: 0.72, speed: 5.5, reaction: 0.9, hitP: 0.25 }   // 연승 도전: 단계마다 아래 LADDER 값으로 바뀜
  };

  // 5락실 12/6 BK '혼자 할 때 도전 목표' → AI 연승 사다리(카드: 연승 사다리 + 주간 순위).
  // 1대1, 한 단계 = 한 라운드, 한 번 지면 끝. 단계마다 체력 100으로 다시 시작. 5·10단계는 보스(체력↑, 꾸민 모습).
  // t: 0(루키) ~ 1.12(에이스보다 조금 셈). 맵은 단계마다 바뀜.
  const LADDER = [
    { n: "훈련 마네킹", t: 0.00, map: "dock" },
    { n: "순찰병", t: 0.15, map: "court" },
    { n: "저격 견습생", t: 0.30, map: "sky" },
    { n: "숲 사냥꾼", t: 0.42, map: "forest" },
    { n: "강철 문지기", t: 0.55, map: "desert", boss: 1, hp: 160, skin: "10.2.4.0.0.5" },
    { n: "그림자 요원", t: 0.66, map: "dock" },
    { n: "사막 매", t: 0.77, map: "desert" },
    { n: "하늘 사수", t: 0.88, map: "sky" },
    { n: "에메랄드 유령", t: 1.00, map: "forest" },
    { n: "네온 챔피언", t: 1.12, map: "court", boss: 1, hp: 220, skin: "11.7.4.3.7.6" }
  ];
  const LADDER_KEY = "neon_duel_ladder_v1";
  let ladder = null;   // { s: 단계(0부터), score, prev: {mode,map,diff} }
  function ladderBest() { try { return JSON.parse(localStorage.getItem(LADDER_KEY) || "null") || { stage: 0, score: 0 }; } catch (e) { return { stage: 0, score: 0 }; } }
  function ladderCfg(t) {
    const L = (a, b) => a + (b - a) * t;
    return { acc: L(0.14, 0.038), fireInterval: L(0.72, 0.30), speed: L(5.5, 8.8), reaction: L(0.9, 0.3), hitP: L(0.25, 0.58) };
  }

  // Lobby Config
  const cfg = {
    mode: "1v1",
    map: "dock",
    diff: "veteran",
    skin: (() => { try { return localStorage.getItem("neon_duel_avatar_v1") || "0.0.0.0.0"; } catch (e) { return "0.0.0.0.0"; } })(),
    primary: "pulse",
    secondary: "pistol",
    melee: "katana",
    sens: 1.0,
    quality: "perf" // "perf" (60FPS 쾌적) | "high" (고화질)
  };

  let career = { wins: 0, losses: 0 };
  try {
    const saved = localStorage.getItem(CAREER_KEY);
    if (saved) career = JSON.parse(saved);
  } catch {}
  try {
    const savedQ = localStorage.getItem(QUALITY_KEY);
    if (savedQ === "high" || savedQ === "perf") cfg.quality = savedQ;
  } catch {}

  // Three.js Globals
  let scene, camera, renderer, clock;
  let sunLight = null;
  let envMapCache = null;
  let viewW = window.innerWidth;
  let viewH = window.innerHeight;
  let texSet = null;
  let vfxGroup = null;
  let coverBoxes = [];
  let wallMeshesCache = [];
  let jumpPads = [];
  let ladders = [];
  let ramps = [];
  let highGrounds = [];   // 5락실 12/6 팀 쪽 높은 발판(AI가 올라갈 때 씀)
  let activeBolts = [];
  let activeTracers = [];
  let activeSparks = [];
  let activeSmokes = [];
  let activeExplosions = [];
  let activeGrenades = [];
  let activeSlashArcs = [];
  let activeDebris = [];
  let activeDecals = [];
  const trimMatCache = new Map();
  let darkCapMat = null;
  let walkCapMat = null;
  let brightCapMat = null, walkCapMat2 = null;
  const playerRaycaster = new THREE.Raycaster();
  const botRaycaster = new THREE.Raycaster();
  let weaponMesh = null;
  let weaponMuzzleLocal = new THREE.Vector3(0, 0, -0.5);
  // 보이는 무기 이름은 한국어 한 가지(무기고 카드와 같게). WEAPONS 의 name 은 통신·기록용이라 그대로 둠
  const WEAPON_KO = { pulse: "펄스 라이플", ak47: "볼트 라이플", m4: "아크 카빈", uzi: "스톰 SMG", sniper: "저격총", bow: "에너지 활", icegun: "얼음 총", shotgun: "노바 샷건", pistol: "타키온 피스톨", revolver: "헤비 리볼버", katana: "카타나", fist: "파워 주먹", frag: "충격 수류탄" };
  const WEAPON_KO_SHORT = { pulse: "펄스", ak47: "볼트", m4: "아크", uzi: "스톰", sniper: "저격총", bow: "활", icegun: "얼음 총", shotgun: "샷건", pistol: "피스톨", revolver: "리볼버", katana: "카타나", fist: "주먹", frag: "수류탄" };
  const wName = w => (w && (WEAPON_KO[w.id] || w.name)) || "";
  // 승패 화면 내 기록(그림용: 순위·점수·XP 에 안 쓰임)
  const matchStat = { shots: 0, hits: 0, heads: 0, kills: 0, pending: false };
  let muzzleFlashMesh = null;
  let muzzleLight = null;
  let muzzleFlashTimer = 0, muzzleFlashFrames = 0, muzzleGlow = null;
  const _warmFlash = new THREE.Color(0xffb060);
  let weaponRecoil = 0;
  let weaponRecoilRot = 0;
  // 12/11 BK '메이저 게임 같은 반동': 3겹 반동
  //  ① 총 모델이 뒤·위로 밀렸다가 용수철처럼 살짝 넘치며 제자리(vm)
  //  ② 화면이 잠깐 튀었다 바로 돌아오는 '보이는 흔들림'(vp, 조준점은 안 움직임)
  //  ③ 실제 조준이 오르는 반동(pitchKick) — 쏘기를 멈추면 빠르게 돌아옴, 연사는 정해진 좌우 무늬
  const vm = { z: 0, vz: 0, rx: 0, vrx: 0, ry: 0, vry: 0, rz: 0, vrz: 0 };
  const vp = { x: 0, vx: 0, y: 0, vy: 0, z: 0, vz: 0 };
  let lastShotAt = -9, shotStreak = 0;
  function springStep(o, keys, w, zeta, dt) {
    const k = w * w, c = 2 * zeta * w;
    for (const key of keys) {
      const vk = "v" + key;
      o[vk] += (-k * o[key] - c * o[vk]) * dt;
      o[key] += o[vk] * dt;
    }
  }
  function updateRecoilSprings(dt) {
    // 한 프레임이 길어도(휴대폰 30프레임) 튀지 않게 잘게 나눠 계산
    const n = Math.max(1, Math.ceil(dt / 0.008)), h = dt / n;
    for (let i = 0; i < n; i++) {
      springStep(vm, ["z", "rx", "ry", "rz"], 21, 0.48, h);
      springStep(vp, ["x", "y", "z"], 30, 0.6, h);
    }
  }
  let equipAnim = 0;
  let slashAnim = 0;
  // 5락실 12/6 BK '피해가 큰 총은 한 발마다 장전 시간 + 탄피·딜레이 장면 + 소리 크고 다르게':
  // 레일건 = 노리쇠(1.43초, 그동안 조준경이 풀림), 샷건 = 펌프(0.83초), 리볼버 = 공이치기(0.55초). 그동안 총을 움직이고 탄피가 튐.
  let cycleT = -1, cycleDur = 1, cycleKind = "", cycleEjected = true;
  let inspectTimer = 0;
  const INSPECT_DURATION = 2.4;
  let reloadProgress = 0;
  let grenadeWindup = 0;
  const FRAG_MAX = 3, FRAG_RECHARGE = 8;   // 수류탄 최대 3개, 8초마다 1개 충전
  let fragCharge = 0;
  function updateFragCharge(dt) {
    if (!player.ammo || player.ammo.frag == null) return;
    if (player.ammo.frag >= FRAG_MAX) { fragCharge = 0; return; }
    fragCharge += dt;
    if (fragCharge >= FRAG_RECHARGE) { fragCharge = 0; player.ammo.frag += 1; updateHUD(); }
  }
  let grenadeFollow = 0;
  let landDip = 0;
  let strafeTilt = 0;
  let idleBreath = 0;
  let pitchKick = 0;
  let recoilBloom = 0;
  // 5락실 12/6 BK '에임이 움직일 때 넓어져서 적중하기 어렵게' + '앉는 키': 이동·공중 탄퍼짐(총마다 다름), 앉기(C 누르고 있기 / 휴대폰 버튼)
  const MOVE_SPREAD = { pulse: 0.030, ak47: 0.040, m4: 0.028, uzi: 0.016, sniper: 0.090, bow: 0.040, icegun: 0.024, shotgun: 0.020, pistol: 0.018, revolver: 0.034 };
  let moveAmt = 0;     // 0 = 멈춤, 1 = 보통 달리기 속도(부드럽게 따라감)
  let crouchAmt = 0;   // 0 = 서 있음, 1 = 다 앉음
  let mobileCrouch = false;
  function shotSpread(w) {
    const base = player.ads ? w.spread * 0.40 : w.spread;
    let extra = (MOVE_SPREAD[w.id] || 0) * (moveAmt + (player.onGround ? 0 : 0.8));
    if (player.ads) extra *= 0.7;
    return (base + extra) * (1 - 0.3 * crouchAmt) + recoilBloom;
  }
  function isCrouchHeld() { return !!(keys.KeyC || mobileCrouch); }
  // 앉은 자세: 몸을 낮추고(맞는 부위도 같이 낮아짐) — AI, 친구 화면의 나 모두 같은 함수
  function applyCrouchPose(mesh, amt, bodyToo = true) {
    if (bodyToo && mesh.bodyPivot) mesh.bodyPivot.scale.y = 1 - 0.32 * amt;
    if (!mesh._hitParts) mesh._hitParts = mesh.group.children.filter(c => c.userData && c.userData.part);
    for (const h of mesh._hitParts) {
      if (h.userData.baseY == null) h.userData.baseY = h.position.y;
      h.position.y = h.userData.baseY * (1 - 0.34 * amt);
    }
  }
  let camRoll = 0;
  let camShake = 0;
  let walkBobTime = 0;

  // Match State
  let inMatch = false;
  let matchPaused = false;
  let roundNum = 1;
  let allyWins = 0;
  let enemyWins = 0;
  let roundTimer = 90;
  let roundActive = false;
  let roundEnding = false;

  // Player State
  const player = {
    pos: new THREE.Vector3(0, 1.7, 22),
    vel: new THREE.Vector3(),
    yaw: 0,
    pitch: 0,
    hp: 100,
    maxHp: 100,
    alive: true,
    onGround: true,
    dashCd: 0,
    dashTimer: 0,
    slotIdx: 0,
    slots: [],
    ammo: {},
    reloading: false,
    fireCd: 0,
    ads: false
  };

  let bots = [];
  let remotePlayers = {}; // peerId -> { id, name, team, hp, alive, pos, yaw, mesh }
  const keys = {};
  let mouseDown = false;
  // 5락실 휴대폰 조준 보정(BK 12/5: PC와 대결하면 터치가 불리): 터치 조작일 때만.
  // ① 감속: 조준점이 적 몸통 근처면 시점 감도를 낮춤 ② 끌림: 쏘거나 시점을 돌리는 동안 몸통 쪽으로 천천히 따라감(머리는 안 노림, 순간 고정 없음).
  const ASSIST_KEY = "neon_duel_assist_v1";
  let aimAssistOn = (() => { try { return localStorage.getItem(ASSIST_KEY) !== "off"; } catch (e) { return true; } })();
  let assistSlow = 1;          // 터치 시점 감도 배수(감속)
  let touchLookAt = 0;         // 마지막으로 손가락으로 시점을 돌린 시각(ms)
  let usedTouch = false;       // 실제로 손가락 조작 중인지(PC에서 모바일 UI를 강제로 켜고 마우스로 쓰면 보정 없음)
  const _aaTo = new THREE.Vector3(), _aaFwd = new THREE.Vector3(), _aaRay = new THREE.Raycaster();

  // Mobile Touch State
  let mobileMode = "auto"; // auto | on | off
  const joyVec = { x: 0, y: 0 };
  let joyTouchId = null;
  let lookTouchId = null;
  let lastLook = { x: 0, y: 0 };

  // PeerJS Room State (Up to 4 Players)
  const net = {
    peer: null,
    isHost: false,
    roomCode: "",
    myId: "local",
    mySlot: 0,
    conns: {}, // peerId -> DataConnection (host only)
    hostConn: null,
    roster: [] // [{ id, name, team, slot }]
  };

  function getRankTitle(lv) {
    if (lv >= 15) return "전설";
    if (lv >= 10) return "에이스";
    if (lv >= 6) return "선봉";
    if (lv >= 3) return "스트라이커";
    return "루키";
  }

  function ensureCareerFields() {
    if (!career.nick) career.nick = "ACE";
    if (typeof career.xp !== "number") career.xp = 0;
    if (typeof career.level !== "number") career.level = 1;
    if (!career.missions) career.missions = { k5: 0, hs2: 0, w1: 0, claimed: {} };
    if (!career.missions.claimed) career.missions.claimed = {};
  }

  function addXp(amount) {
    ensureCareerFields();
    career.xp += amount;
    while (career.xp >= career.level * 200) {
      career.xp -= career.level * 200;
      career.level++;
    }
  }

  function recordMissionProgress(type) {
    ensureCareerFields();
    const m = career.missions;
    if (type === "kill") {
      m.k5 = Math.min(5, (m.k5 || 0) + 1);
      if (m.k5 >= 5 && !m.claimed.k5) { m.claimed.k5 = true; addXp(150); }
    } else if (type === "head") {
      m.hs2 = Math.min(2, (m.hs2 || 0) + 1);
      if (m.hs2 >= 2 && !m.claimed.hs2) { m.claimed.hs2 = true; addXp(200); }
    } else if (type === "win") {
      m.w1 = Math.min(1, (m.w1 || 0) + 1);
      if (m.w1 >= 1 && !m.claimed.w1) { m.claimed.w1 = true; addXp(250); }
    }
    saveCareer();
  }

  function renderMissions() {
    ensureCareerFields();
    const el = document.getElementById("daily-missions-list");
    if (!el) return;
    const m = career.missions;
    const list = [
      { label: "적 5회 처치", cur: m.k5 || 0, max: 5, xp: 150 },
      { label: "머리 맞힘 2회", cur: m.hs2 || 0, max: 2, xp: 200 },
      { label: "매치 1승 달성", cur: m.w1 || 0, max: 1, xp: 250 }
    ];
    el.innerHTML = list.map(item => {
      const done = item.cur >= item.max;
      return `<div class="mission-item ${done ? "done" : ""}">
        <span>${done ? "✅" : "🎯"} ${item.label} (${item.cur}/${item.max})</span>
        <span class="mission-xp">+${item.xp} XP</span>
      </div>`;
    }).join("");
  }

  function saveCareer() {
    ensureCareerFields();
    try { localStorage.setItem(CAREER_KEY, JSON.stringify(career)); } catch {}
    if (window.neonDesktop?.steam?.cloud) {
      window.neonDesktop.steam.cloud.write("career.json", JSON.stringify(career)).catch(() => {});
    }
    const cs = document.getElementById("career-stats");
    if (cs) cs.textContent = `AI 전적: ${career.wins}승 ${career.losses}패`;
    const pv = career.pvp, ps = document.getElementById("pvp-stats");
    if (ps) ps.textContent = pv && (pv.w + pv.l) > 0 ? `사람 1대1: ${pv.w}승 ${pv.l}패 · 라운드 ${pv.rw}:${pv.rl}` : "사람 1대1: 아직 없음";
    const pv2 = career.pvp2, ps2 = document.getElementById("pvp2-stats");
    if (ps2) ps2.textContent = pv2 && (pv2.w + pv2.l) > 0 ? `사람 2대2: ${pv2.w}승 ${pv2.l}패 · 라운드 ${pv2.rw}:${pv2.rl}` : "사람 2대2: 아직 없음";
    const rp = document.getElementById("player-rank-pill");
    if (rp) rp.textContent = `Lv.${career.level} ${getRankTitle(career.level)} · ${career.xp}/${career.level * 200} XP`;
    const ni = document.getElementById("player-nick-input");
    if (ni && ni.value !== career.nick) ni.value = career.nick;
    renderMissions();
  }

  function initThree() {
    const canvas = document.getElementById("game-canvas");
    scene = new THREE.Scene();
    scene.background = new THREE.Color(0x1e3a5f);
    scene.fog = new THREE.FogExp2(0x93c5fd, 0.0042);

    camera = new THREE.PerspectiveCamera(baseFov(window.innerWidth / window.innerHeight), window.innerWidth / window.innerHeight, 0.1, 260);
    camera.rotation.order = "YXZ";
    scene.add(camera);

    renderer = new THREE.WebGLRenderer({ canvas, antialias: false, powerPreference: "high-performance" });
    renderer.setSize(window.innerWidth, window.innerHeight);
    renderer.setPixelRatio(1);
    renderer.shadowMap.enabled = cfg.quality === "high";
    renderer.shadowMap.type = THREE.BasicShadowMap;
    renderer.shadowMap.autoUpdate = false;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.1;

    clock = new THREE.Clock();
    texSet = window.GAME_ASSETS.createTextures();

    // Clean Three-Point Tactical Daylight + Rim Lighting (Baked Static Shadows = 60FPS!)
    const hemi = new THREE.HemisphereLight(0xe0f2fe, 0x334155, 1.15);
    hemiLight = hemi;
    scene.add(hemi);

    const sun = new THREE.DirectionalLight(0xfffbeb, 1.4);
    sun.position.set(28, 48, 22);
    sun.castShadow = true;
    sun.shadow.mapSize.set(512, 512);
    sun.shadow.camera.near = 5;
    sun.shadow.camera.far = 115;
    const d = 38;
    sun.shadow.camera.left = -d;
    sun.shadow.camera.right = d;
    sun.shadow.camera.top = d;
    sun.shadow.camera.bottom = -d;
    sun.shadow.bias = -0.0005;
    sun.shadow.normalBias = 0.025;
    sunLight = sun;
    scene.add(sun);

    const rimLight = new THREE.DirectionalLight(0x38bdf8, 0.38);
    rimLight.position.set(-26, 20, -24);
    rimLightRef = rimLight;
    scene.add(rimLight);

    vfxGroup = new THREE.Group();
    vfxGroup.name = "VfxPoolRoot";
    scene.add(vfxGroup);
    initVfxPools();
    initEnemyHpBars();
    applyQualitySettings(false);

    // Muzzle Flash (No PointLight so floor/walls never re-evaluate point light per pixel!)
    muzzleFlashMesh = window.GAME_ASSETS.makeMuzzleFlash(0.3);
    muzzleFlashMesh.renderOrder = 10;
    muzzleFlashMesh.visible = false;
    camera.add(muzzleFlashMesh);
    // 불꽃 둘레 부드러운 빛 번짐(무기 색이 살짝 섞임)
    muzzleGlow = window.GAME_ASSETS.createTeamAura(0xffc070);
    muzzleGlow.name = "MuzzleGlow";
    muzzleGlow.scale.set(0.2, 0.25, 1); muzzleGlow.material.opacity = 0.2;   /* 2라운드: 조준점·적을 가리지 않게 작고 옅게 */ muzzleGlow.material.depthTest = false;
    muzzleGlow.renderOrder = 9; muzzleGlow.visible = false;
    camera.add(muzzleGlow);

    buildWeaponViewModel("pulse", 0x38bdf8);
    // 실사풍 총 모델을 받으면 지금 든 총을 다시 만듦
    window.GAME_ASSETS.preloadGunModels && window.GAME_ASSETS.preloadGunModels().then(map => {
      if (!map) return;
      const w = player.slots && player.slots[player.slotIdx];
      if (w && weaponMesh) buildWeaponViewModel(w.id, w.color);
    });

    window.addEventListener("resize", () => {
      viewW = window.innerWidth;
      viewH = window.innerHeight;
      camera.aspect = viewW / viewH;
      camera.updateProjectionMatrix();
      renderer.setPixelRatio(cfg.quality === "high" ? Math.min(window.devicePixelRatio || 1, 2) : 1);
      renderer.setSize(viewW, viewH);
    });
  }

  function applyQualitySettings(rebakeShadows = false) {
    if (!renderer || !scene) return;
    const isHigh = cfg.quality === "high";
    renderer.setPixelRatio(isHigh ? Math.min(window.devicePixelRatio || 1, 1.5) : 1);
    renderer.setSize(viewW, viewH);
    renderer.shadowMap.enabled = isHigh;
    renderer.shadowMap.type = isHigh ? THREE.PCFSoftShadowMap : THREE.BasicShadowMap;
    renderer.toneMappingExposure = isHigh ? 1.15 : 1.1;

    if (isHigh) {
      if (!envMapCache) envMapCache = window.GAME_ASSETS.createEnvironmentMap(renderer);
      scene.environment = envMapCache;
    } else {
      scene.environment = null;
    }
    // 12/6: 손에 든 총은 화질과 상관없이 금속 반사(반사가 없으면 60FPS 모드에서 총이 새까맣게 보였음)
    if (!envMapCache) envMapCache = window.GAME_ASSETS.createEnvironmentMap(renderer);
    if (weaponMesh) applyViewModelEnv(weaponMesh);

    if (sunLight) {
      const targetSize = isHigh ? 1024 : 512;
      if (sunLight.shadow.mapSize.x !== targetSize) {
        sunLight.shadow.mapSize.set(targetSize, targetSize);
        if (sunLight.shadow.map) {
          sunLight.shadow.map.dispose();
          sunLight.shadow.map = null;
        }
      }
    }

    if (rebakeShadows) {
      renderer.shadowMap.needsUpdate = true;
    }

    const qBtn = document.getElementById("btn-quality");
    if (qBtn) {
      qBtn.textContent = isHigh ? "✨ 화질: 고화질" : "⚡ 화질: 60FPS 쾌적";
    }
  }

  function applyViewModelEnv(root) {
    if (!envMapCache) return;
    root.traverse(o => {
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) if (m && m.isMeshStandardMaterial && !m.envMap) { m.envMap = envMapCache; m.envMapIntensity = 1.35; m.needsUpdate = true; }
    });
  }

  // 5락실 12/6 BK '발로란트·오버워치 기준': 가로 시야 103°로 고정(두 게임 기본값). 예전엔 세로 78°라
  // 폰 가로 화면에서 가로 시야가 120°까지 벌어져 상대·맵이 작게 보였음. 세로 화면은 55~80°로 묶음.
  const HFOV = 103;
  function baseFov(aspect) {
    const v = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(HFOV / 2)) / Math.max(0.3, aspect));
    return Math.max(55, Math.min(80, THREE.MathUtils.radToDeg(v)));
  }
  // 5락실 12/9 BK '저격 줌이 너무 작다, 끌어치기·순줌' → 같은 날 BK '2단 말고 줌은 한 번, 크기를 일반 FPS로'.
  // 예전 약 3.6배 → 한 번에 6배(발로란트 오퍼레이터 최대 5배·CS AWP 2단 약 11배 사이, 콜 오브 듀티 저격총 수준).
  const SCOPE_MAG = [6];
  const ADS_FOV_MUL = 0.74;            // 일반 총 정조준(약 1.4배) — 예전 그대로
  const ZOOMSENS_KEY = "neon_duel_zoomsens_v1";
  let zoomSensMul = (() => { try { const v = Number(localStorage.getItem(ZOOMSENS_KEY)); return v >= 0.5 && v <= 1.5 ? v : 1.0; } catch (e) { return 1.0; } })();
  let scopeLvl = 0;          // 줌 단계(지금은 한 단계뿐)
  let scopedNow = false;     // 지금 저격 조준경이 화면에 떠 있는지(노리쇠 당기는 중·재장전 중엔 꺼짐)
  function magFov(f0, mag) {
    return THREE.MathUtils.radToDeg(2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(f0 / 2)) / mag));
  }
  function zoomTargetFov(f0) {
    if (scopedNow) return magFov(f0, SCOPE_MAG[scopeLvl]);
    if (player.ads) return f0 * ADS_FOV_MUL;
    return f0;
  }
  // 줌 중 시점 감도: 시야가 좁아진 비율만큼 낮춤(CS 기본 줌 감도 방식) → 1단·2단·정조준 모두
  // 화면 위에서 움직이는 거리가 맨눈과 비슷해 끌어치기 감이 유지됨. 설정의 '줌 감도'로 더 빠르게/느리게.
  function lookZoomScale() {
    if (!player.ads && !scopedNow) return 1.0;
    const f0 = baseFov(camera.aspect);
    return (zoomTargetFov(f0) / f0) * zoomSensMul;
  }
  // 손에 든 총: 시야가 좁아진 만큼 커 보이지 않도록 줄이고 화면 오른쪽 아래로(발로란트처럼 화면 가운데를 덜 가림)
  const VM_SCALE = 0.8;

  // 장르 1위 기준 1라운드: 손에 든 총을 색 3단(검은 몸통·푸른 강철 레일·밝은 강철 부품)으로, 손은 가죽 장갑+회색 소매로 구분.
  // 공용 재질(assets.js, 다른 게임·AI 총과 같이 씀)은 건드리지 않고 이 총의 재질만 복제해서 칠한다.
  const VM_TINT = {
    0x1d2127: { color: 0x15181e, roughness: 0.62, metalness: 0.35 },   // 몸통·손잡이(검은 폴리머)
    0x343a43: { color: 0x4d5d7a, roughness: 0.3, metalness: 0.85 },    // 총열·레일(푸른 강철)
    0x5b626c: { color: 0xb4bcc8, roughness: 0.22, metalness: 0.9 },    // 탄창·노리쇠(밝은 강철)
    0x0f172a: { color: 0x9a6534, roughness: 0.8, metalness: 0.05 },    // 장갑(가죽)
    0x1e293b: { color: 0x56606e, roughness: 0.85, metalness: 0.05 },   // 소매(천)
    0x334155: { color: 0x20242c, roughness: 0.4, metalness: 0.6 }      // 손등·팔 보호대
  };
  function tintViewModel(root, accentHex) {
    const done = new Map();
    root.traverse(o => {
      if (!o.isMesh || !o.material || Array.isArray(o.material) || !o.material.isMeshStandardMaterial) return;
      const t = VM_TINT[o.material.color.getHex()];
      if (!t) return;
      if (!done.has(o.material)) {
        const m = o.material.clone();
        m.color.setHex(t.color); m.roughness = t.roughness; m.metalness = t.metalness;
        if (t.color === 0x20242c && accentHex != null) { m.emissive = new THREE.Color(accentHex); m.emissiveIntensity = 0.22; }
        done.set(o.material, m);
      }
      o.material = done.get(o.material);
    });
  }
  function buildWeaponViewModel(weaponId, accentHex) {
    if (weaponMesh) camera.remove(weaponMesh);
    const built = window.GAME_ASSETS.createWeaponModel(weaponId, accentHex);
    weaponMesh = built.group;
    weaponMuzzleLocal = built.muzzlePos;
    weaponMesh.position.set(0.24, -0.34, -0.44);
    weaponMesh.scale.setScalar(VM_SCALE);
    tintViewModel(weaponMesh, accentHex);
    applyViewModelEnv(weaponMesh);
    equipAnim = 1.0;
    camera.add(weaponMesh);
  }

  // 경기 장면 밝기 = 플레이어가 설정에서 고르는 3가지(낮·노을·밤). BK 2026-12-13 16:48 '세가지 모드를 변경해서 선택할 수 없나?'
  //  - 기본값 = 노을(12/13 BK '중간 밝기로 해줘'). 12/6 '어둡게 하지 마'는 '기본값을 어둡게 하지 않는다'는 뜻으로 유지 → 기본값을 밤·더 어둡게 바꾸려면 BK 확인 먼저.
  //  - 낮 = 12/6 낮 장면, 노을 = 12/13 2라운드 중간 밝기(화면 평균 85~115/255), 밤 = 12/13 1라운드 저녁·네온.
  //  - 색·하늘·안개·빛만 바뀜. 무기·AI·규칙·통신과 무관하고 통신으로 보내지 않음(친구 방·2대2 에서 각자 자기 화면만).
  //  - 색 묶음은 assets.js scenePalette(장면, 전장) 한 곳. 여기서는 그 값을 읽어 그리기만 함.
  //  - 고른 값은 localStorage(SCENE_KEY)에 기억, 로비에서 바꾸면 뒤 배경에 바로 반영, 경기는 다음 경기 시작(전장 만들 때)부터.
  //  - 비평·사진용 강제: 주소 끝 #nddebug&scene=night (저장 값은 건드리지 않음)
  const SCENE_KEY = "neon_duel_scene_v1";
  const SCENE_DEFAULT = "sunset";
  const sceneOk = v => v === "day" || v === "sunset" || v === "night";
  let sceneName = (() => {
    let v = null;
    try { v = localStorage.getItem(SCENE_KEY); } catch (e) {}
    if (location.hash.includes("nddebug")) { const m = /[#&]scene=(day|sunset|night)\b/.exec(location.hash); if (m) v = m[1]; }
    return sceneOk(v) ? v : SCENE_DEFAULT;
  })();
  let sceneLook = null;   // 지금 그려진 전장의 장면 값(buildArena 가 채움)
  function setSceneName(v, save = true) {
    if (!sceneOk(v)) return;
    sceneName = v;
    if (save) { try { localStorage.setItem(SCENE_KEY, v); } catch (e) {} }
    syncSceneUi();
    if (!inMatch && scene) buildArena(cfg.map);   // 로비 뒤 배경에 바로 반영. 경기 중에는 다음 전장 만들 때부터
  }
  function syncSceneUi() {
    document.querySelectorAll("[data-scene]").forEach(b => { const on = b.dataset.scene === sceneName; b.classList.toggle("active", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    document.body.classList.remove("nd-scene-day", "nd-scene-sunset", "nd-scene-night");
    document.body.classList.add("nd-scene-" + ((sceneLook && inMatch) ? sceneLook.name : sceneName));
  }
  let hemiLight = null, rimLightRef = null;
  function addGroundFx(x, z, w, d, glowHex) {
    const fx = sceneLook && sceneLook.groundFx;
    if (!fx) return;
    const sh = window.GAME_ASSETS.createGroundBlob("shadow", w + 1.5, d + 1.5, fx.shadow, fx.shadowA);
    sh.position.set(x, 0.022, z);
    scene.add(sh);
    if (glowHex != null) {
      const gl = window.GAME_ASSETS.createGroundBlob("glow", w + 3.4, d + 3.4, glowHex, fx.glowA);
      gl.position.set(x, 0.03, z);
      scene.add(gl);
    }
  }

  function placeTacticalCrate(x, z, variant) {
    const built = window.GAME_ASSETS.createTacticalCrate(variant);
    built.group.position.set(x, 0, z);
    scene.add(built.group);
    addGroundFx(x, z, built.w, built.d, variant === "red" ? 0xfb4966 : (variant === "amber" ? 0xfacc15 : 0x38bdf8));
    coverBoxes.push({
      minX: x - built.w / 2, maxX: x + built.w / 2,
      minY: 0, maxY: built.h,
      minZ: z - built.d / 2, maxZ: z + built.d / 2,
      mesh: built.group.children[0]
    });
  }

  function placeEnergyBarrel(x, z, accentHex) {
    const built = window.GAME_ASSETS.createEnergyBarrel(accentHex);
    built.group.position.set(x, 0, z);
    scene.add(built.group);
    addGroundFx(x, z, built.r * 2, built.r * 2, accentHex);
    coverBoxes.push({
      minX: x - built.r, maxX: x + built.r,
      minY: 0, maxY: built.h,
      minZ: z - built.r, maxZ: z + built.r,
      mesh: built.group.children[0]
    });
  }

  function placeTree(x, z, style = "emerald", scale = 1.0) {
    const built = window.GAME_ASSETS.createStylizedTree(style, scale);
    built.group.position.set(x, 0, z);
    scene.add(built.group);
    addGroundFx(x, z, built.r * 2.6, built.r * 2.6, null);
    coverBoxes.push({
      minX: x - built.r, maxX: x + built.r,
      minY: 0, maxY: built.h,
      minZ: z - built.r, maxZ: z + built.r,
      mesh: built.group.children[0]
    });
  }

  function placeRock(x, z, colorHex = 0x64748b, scale = 1.0) {
    const built = window.GAME_ASSETS.createStylizedRock(colorHex, scale);
    built.group.position.set(x, 0, z);
    built.group.rotation.y = (x * 0.7 + z * 1.1) % (Math.PI * 2);
    scene.add(built.group);
    addGroundFx(x, z, built.w, built.d, null);
    coverBoxes.push({
      minX: x - built.w / 2, maxX: x + built.w / 2,
      minY: 0, maxY: built.h,
      minZ: z - built.d / 2, maxZ: z + built.d / 2,
      mesh: built.group.children[0]
    });
  }

  function placeBanner(label, colorHex, x, y, z, rotY = 0, w = 7.6, h = 1.9) {
    const banner = window.GAME_ASSETS.createArenaBanner(label, colorHex, w, h);
    banner.position.set(x, y, z);
    banner.rotation.y = rotY;
    scene.add(banner);
  }

  function buildArena(mapId) {
    const toRemove = [];
    scene.children.forEach(c => {
      if (c !== camera && c !== vfxGroup && !(c instanceof THREE.Light)) toRemove.push(c);
    });
    toRemove.forEach(c => scene.remove(c));
    coverBoxes = [];
    wallMeshesCache = [];
    jumpPads = [];
    ladders = [];
    ramps = [];
    highGrounds = [];
    resetVfxPools();

    // Procedural Gradient Sky Dome + Distant Stadium Skyline Silhouettes
    const look = sceneLook = window.GAME_ASSETS.scenePalette(sceneName, mapId);
    document.body.classList.remove("nd-scene-day", "nd-scene-sunset", "nd-scene-night");
    document.body.classList.add("nd-scene-" + look.name);
    const dusk = look.sky === "dusk" ? look.pal : null;
    if (dusk) {
      scene.add(window.GAME_ASSETS.createDuskSkyDome(mapId, look.skyPal));
      scene.add(window.GAME_ASSETS.createDuskSkyline(mapId, look.skyPal));
    } else scene.add(window.GAME_ASSETS.createSkyDome());
    // 빛: 낮 = 맑은 낮 3점 조명, 노을 = 연보라 하늘빛 + 낮게 깔린 따뜻한 해 + 지평선 색 테두리 빛, 밤 = 푸른 달빛 + 네온 테두리 빛
    scene.background = new THREE.Color(look.bg);
    if (hemiLight) { hemiLight.color.set(look.hemi.sky); hemiLight.groundColor.set(look.hemi.ground); hemiLight.intensity = look.hemi.intensity; }
    if (sunLight) { sunLight.color.set(look.sun.color); sunLight.intensity = look.sun.intensity; }
    if (rimLightRef) { rimLightRef.color.set(look.rim.color); rimLightRef.intensity = look.rim.intensity; }
    scene.add(window.GAME_ASSETS.createArenaSkyline());

    // Fast Lambert Floor in 60FPS mode, PBR in High mode (Expanded 110x110 Arena!)
    const isHigh = cfg.quality === "high";
    const floorTint = look.floor;
    const floorMat = isHigh
      ? new THREE.MeshStandardMaterial({ color: floorTint, map: texSet.floor, bumpMap: texSet.floorBump, bumpScale: 0.018, roughness: 0.65, metalness: 0.12 })
      : new THREE.MeshLambertMaterial({ color: floorTint, map: texSet.floor });
    const floor = new THREE.Mesh(new THREE.PlaneGeometry(110, 110), floorMat);
    floor.rotation.x = -Math.PI / 2;
    floor.receiveShadow = isHigh;
    scene.add(floor);

    scene.fog = new THREE.FogExp2(look.fog, look.fogDensity);
    if (look.edgeLines) {
      // 담 윗선·네 모서리 기둥을 빛나는 선으로(먼 벽이 안개에 묻혀도 경기장 윤곽이 읽힘)
      const mk = (w, h, d, x, y, z, hex) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), getTrimMaterial(hex)); m.position.set(x, y, z); scene.add(m); };
      mk(96, 0.22, 0.22, 0, 16.05, -46.95, 0xfb4966); mk(96, 0.22, 0.22, 0, 16.05, 46.95, 0x38bdf8);
      mk(0.22, 0.22, 96, -46.95, 16.05, 0, 0xa855f7); mk(0.22, 0.22, 96, 46.95, 16.05, 0, 0xa855f7);
      for (const [cx, cz] of [[-46.9, -46.9], [46.9, -46.9], [-46.9, 46.9], [46.9, 46.9]]) mk(0.3, 16, 0.3, cx, 8, cz, cz < 0 ? 0xfb4966 : 0x38bdf8);
    }

    // Tactical Court Markings, Spawn Pads & Center Duel Ring
    scene.add(window.GAME_ASSETS.createArenaFloorDetails(mapId));
    // 3라운드: 바닥 판 줄눈·차선 조각·마모(세 장면 모두, 밤은 조금 진하게)
    scene.add(window.GAME_ASSETS.createFloorWear(look.name === "night" ? 1.25 : (look.name === "day" ? 0.9 : 1)));

    // Expanded Perimeter Arena Walls (±48m -> 96x96 playable!) + Team Banners
    addBox(0, 8, -48, 96, 16, 2.0, 0xe2e8f0, 0xfb4966, texSet.concrete);
    addBox(0, 8, 48, 96, 16, 2.0, 0xe2e8f0, 0x38bdf8, texSet.concrete);
    addBox(-48, 8, 0, 2.0, 16, 96, 0xe2e8f0, 0x64748b, texSet.concrete);
    addBox(48, 8, 0, 2.0, 16, 96, 0xe2e8f0, 0x64748b, texSet.concrete);

    placeBanner("RED ZONE // ALPHA", 0xfb4966, 0, 11.4, -46.8, 0, 13.0, 2.6);
    placeBanner("BLUE ZONE // BRAVO", 0x38bdf8, 0, 11.4, 46.8, Math.PI, 13.0, 2.6);
    placeBanner("NEON DUEL ARENA", 0xfacc15, -46.8, 10.8, 0, Math.PI / 2, 13.0, 2.5);
    const mapBannerText = mapId === "dock" ? "SECTOR 01 // DOCK"
      : (mapId === "court" ? "CYBER COURT // APEX"
      : (mapId === "forest" ? "EMERALD CANYON // FOREST"
      : (mapId === "desert" ? "SUNSET RUINS // DESERT" : "SKY ARENA // ZENITH")));
    placeBanner(mapBannerText, 0x38bdf8, 46.8, 10.8, 0, -Math.PI / 2, 13.0, 2.5);

    if (mapId === "dock") {
      // Multi-tier High Cover & Mind-Game Sightline Breakers
      addBox(-9, 2.0, 13, 5.5, 4.0, 2.8, 0x2563eb, 0x60a5fa, texSet.metal);
      addBox(9, 2.0, 13, 5.5, 4.0, 2.8, 0x0d9488, 0x5eead4, texSet.metal);
      addBox(-9, 2.0, -13, 5.5, 4.0, 2.8, 0xe11d48, 0xfda4af, texSet.metal);
      addBox(9, 2.0, -13, 5.5, 4.0, 2.8, 0xd97706, 0xfcd34d, texSet.metal);

      // Mid-lane Cover Pillars (break open sightlines)
      addBox(-5, 1.8, 5, 2.4, 3.6, 2.4, 0xf1f5f9, 0x38bdf8, texSet.concrete);
      addBox(5, 1.8, -5, 2.4, 3.6, 2.4, 0xf1f5f9, 0xfb4966, texSet.concrete);

      // Central 2nd-Floor Overpass + Smooth Inclined Ramps
      addBox(0, 2.2, 0, 8.0, 4.4, 6.0, 0xf8fafc, 0xfacc15, texSet.concrete);
      addRamp(-7.2, 0, 0, 6.4, 4.4, 3.4, "x+");
      addRamp(7.2, 0, 0, 6.4, 4.4, 3.4, "x-");

      // 3rd-Tier High Sniper Towers (6.2m tall!) with Ladders & Connecting Ramps
      addBox(-20, 3.1, 0, 5.0, 6.2, 8.0, 0x475569, 0x38bdf8, texSet.concrete);
      addBox(20, 3.1, 0, 5.0, 6.2, 8.0, 0x475569, 0x38bdf8, texSet.concrete);
      addLadder(-17.4, 0, 0, 6.2, "x+");
      addLadder(17.4, 0, 0, 6.2, "x-");
      addRamp(-20, 0, 7.5, 3.6, 6.2, 7.0, "z-");
      addRamp(20, 0, -7.5, 3.6, 6.2, 7.0, "z+");

      // Overhead Neon Arches & Sector Banners
      const blueArch = window.GAME_ASSETS.createNeonArch(8.6, 5.8, 0x38bdf8);
      blueArch.position.set(0, 0, 10.5);
      scene.add(blueArch);
      // 2라운드: 아치 위 'BLUE LANE'·'RED LANE' 간판은 뒤쪽 담 간판(RED ZONE·BLUE ZONE)과 겹쳐 보여 지움(아치 네온은 그대로)

      const redArch = window.GAME_ASSETS.createNeonArch(8.6, 5.8, 0xfb4966);
      redArch.position.set(0, 0, -10.5);
      scene.add(redArch);

      // Tactical Crates & Energy Barrels (with colliders)
      placeTacticalCrate(-14.2, 16.0, "blue");
      placeTacticalCrate(14.2, 16.0, "amber");
      placeTacticalCrate(-14.2, -16.0, "amber");
      placeTacticalCrate(14.2, -16.0, "red");
      placeTacticalCrate(-13.5, 6.5, "blue");
      placeTacticalCrate(13.5, -6.5, "red");

      placeEnergyBarrel(-12.8, 13.0, 0x38bdf8);
      placeEnergyBarrel(12.8, 13.0, 0x22d3ee);
      placeEnergyBarrel(-12.8, -13.0, 0xfb4966);
      placeEnergyBarrel(12.8, -13.0, 0xfacc15);
      placeEnergyBarrel(-6.8, 5.0, 0x38bdf8);
      placeEnergyBarrel(6.8, -5.0, 0xfb4966);

      // High-Launch Jump Pads (see the entire arena!)
      addJumpPad(-22, 18);
      addJumpPad(22, -18);
      addJumpPad(22, 18);
      addJumpPad(-22, -18);
    } else if (mapId === "court") {
      // Cyber Court: Multi-height Pillars, Bridges, Smooth Ramps & High Jump Pads
      [-11, 11].forEach(x => {
        [-13, 0, 13].forEach(z => {
          addBox(x, 3.0, z, 3.2, 6.0, 3.2, 0xf1f5f9, 0x38bdf8, texSet.concrete);
        });
      });
      addBox(0, 1.5, 10, 6, 3.0, 2.2, 0x2563eb, 0x93c5fd, texSet.metal);
      addBox(0, 1.5, -10, 6, 3.0, 2.2, 0xe11d48, 0xfda4af, texSet.metal);
      addBox(0, 2.4, 0, 7.0, 4.8, 5.0, 0xf8fafc, 0xf59e0b, texSet.concrete);
      addRamp(-6.8, 0, 0, 6.6, 4.8, 3.2, "x+");
      addRamp(6.8, 0, 0, 6.6, 4.8, 3.2, "x-");
      addLadder(0, 0, 2.6, 4.8, "z+");
      addLadder(0, 0, -2.6, 4.8, "z-");

      // Overhead Neon Arches & Sector Banners
      const blueArch = window.GAME_ASSETS.createNeonArch(9.2, 5.6, 0x38bdf8);
      blueArch.position.set(0, 0, 14.8);
      scene.add(blueArch);
      placeBanner("BLUE SECTOR", 0x38bdf8, 0, 6.75, 14.8, 0, 5.6, 1.35);

      const redArch = window.GAME_ASSETS.createNeonArch(9.2, 5.6, 0xfb4966);
      redArch.position.set(0, 0, -14.8);
      scene.add(redArch);
      placeBanner("RED SECTOR", 0xfb4966, 0, 6.75, -14.8, 0, 5.6, 1.35);

      // Tactical Crates & Energy Barrels
      placeTacticalCrate(-16.0, 12.0, "blue");
      placeTacticalCrate(16.0, 12.0, "blue");
      placeTacticalCrate(-16.0, -12.0, "red");
      placeTacticalCrate(16.0, -12.0, "red");
      placeTacticalCrate(-6.6, 8.0, "amber");
      placeTacticalCrate(6.6, -8.0, "amber");

      placeEnergyBarrel(-4.2, 10.2, 0x38bdf8);
      placeEnergyBarrel(4.2, 10.2, 0x38bdf8);
      placeEnergyBarrel(-4.2, -10.2, 0xfb4966);
      placeEnergyBarrel(4.2, -10.2, 0xfb4966);
      placeEnergyBarrel(-14.5, 4.5, 0xfacc15);
      placeEnergyBarrel(14.5, -4.5, 0xfacc15);

      addJumpPad(-19, 0);
      addJumpPad(19, 0);
    } else if (mapId === "sky") {
      // SKY ARENA (mapId === "sky"): Symmetric High-Ground Duel Arena
      // Central Elevated Sky Citadel (4.0m high) with symmetric peek walls
      addBox(0, 2.0, 0, 10.0, 4.0, 10.0, 0xf8fafc, 0xfacc15, texSet.concrete);
      addBox(-3.6, 4.6, 3.2, 2.4, 1.2, 0.9, 0x1e293b, 0x38bdf8, texSet.metal);
      addBox(3.6, 4.6, -3.2, 2.4, 1.2, 0.9, 0x1e293b, 0xfb4966, texSet.metal);

      // Symmetric North/South Ramps up to Central Citadel
      addRamp(0, 0, 9.0, 4.2, 4.0, 8.0, "z-");
      addRamp(0, 0, -9.0, 4.2, 4.0, 8.0, "z+");

      // Symmetric East & West Sky Towers (4.8m high) + Ramps & Ladders
      addBox(-17.5, 2.4, 0, 5.2, 4.8, 9.0, 0x334155, 0x38bdf8, texSet.concrete);
      addBox(17.5, 2.4, 0, 5.2, 4.8, 9.0, 0x334155, 0x38bdf8, texSet.concrete);
      addRamp(-17.5, 0, 8.5, 3.6, 4.8, 8.0, "z-");
      addRamp(17.5, 0, -8.5, 3.6, 4.8, 8.0, "z+");
      addRamp(-17.5, 0, -8.5, 3.6, 4.8, 8.0, "z+");
      addRamp(17.5, 0, 8.5, 3.6, 4.8, 8.0, "z-");
      addLadder(-14.8, 0, 0, 4.8, "x+");
      addLadder(14.8, 0, 0, 4.8, "x-");

      // Symmetric Forward Tactical Cover Walls (Blue & Red sides)
      addBox(-8.5, 1.6, 15.5, 4.8, 3.2, 2.2, 0x2563eb, 0x60a5fa, texSet.metal);
      addBox(8.5, 1.6, 15.5, 4.8, 3.2, 2.2, 0x0d9488, 0x5eead4, texSet.metal);
      addBox(-8.5, 1.6, -15.5, 4.8, 3.2, 2.2, 0xe11d48, 0xfda4af, texSet.metal);
      addBox(8.5, 1.6, -15.5, 4.8, 3.2, 2.2, 0xd97706, 0xfcd34d, texSet.metal);

      // Overhead Neon Arches & Sector Banners
      const blueArch = window.GAME_ASSETS.createNeonArch(9.2, 5.8, 0x38bdf8);
      blueArch.position.set(0, 0, 14.5);
      scene.add(blueArch);
      placeBanner("BLUE SKYWAY", 0x38bdf8, 0, 6.95, 14.5, 0, 5.6, 1.35);

      const redArch = window.GAME_ASSETS.createNeonArch(9.2, 5.8, 0xfb4966);
      redArch.position.set(0, 0, -14.5);
      scene.add(redArch);
      placeBanner("RED SKYWAY", 0xfb4966, 0, 6.95, -14.5, 0, 5.6, 1.35);

      // Symmetric Tactical Crates & Energy Barrels
      placeTacticalCrate(-12.5, 10.5, "blue");
      placeTacticalCrate(12.5, 10.5, "amber");
      placeTacticalCrate(-12.5, -10.5, "amber");
      placeTacticalCrate(12.5, -10.5, "red");
      placeTacticalCrate(-6.5, 19.0, "blue");
      placeTacticalCrate(6.5, -19.0, "red");

      placeEnergyBarrel(-5.5, 13.0, 0x38bdf8);
      placeEnergyBarrel(5.5, 13.0, 0x22d3ee);
      placeEnergyBarrel(-5.5, -13.0, 0xfb4966);
      placeEnergyBarrel(5.5, -13.0, 0xfacc15);
      placeEnergyBarrel(-10.5, 0, 0x38bdf8);
      placeEnergyBarrel(10.5, 0, 0xfb4966);

      // Symmetric Corner + Flank Jump Pads for High-Ground Aerial Duels
      addJumpPad(-22, 18);
      addJumpPad(22, 18);
      addJumpPad(-22, -18);
      addJumpPad(22, -18);
      addJumpPad(-11.5, 0);
      addJumpPad(11.5, 0);
    } else if (mapId === "forest") {
      // FOREST CANYON: Asymmetric West High Cliff Ridge vs East Stealth Forest Maze
      // West High Cliff Ridge (y = 4.2m sniper/overwatch shelf)
      addBox(-24, 2.1, 0, 10.0, 4.2, 34.0, 0x3f6212, 0x84cc16, texSet.concrete);
      addRamp(-24, 0, 21.0, 5.0, 4.2, 8.0, "z-");
      addRamp(-24, 0, -21.0, 5.0, 4.2, 8.0, "z+");
      addRamp(-15.5, 0, 0, 7.0, 4.2, 4.4, "x-");

      // Center Riverbed Bridge Overpass
      addBox(0, 1.5, 0, 9.0, 3.0, 6.0, 0x4d7c0f, 0x22c55e, texSet.concrete);
      addRamp(-7.5, 0, 0, 6.0, 3.0, 4.0, "x+");
      addRamp(7.5, 0, 0, 6.0, 3.0, 4.0, "x-");

      // East Dense Forest & Boulder Ambush Flank (close-quarters cover)
      placeTree(16, 16, "emerald", 1.25);
      placeTree(24, 8, "autumn", 1.2);
      placeTree(18, -6, "sakura", 1.2);
      placeTree(28, -16, "pine", 1.35);
      placeTree(12, -22, "emerald", 1.15);
      placeTree(-8, 18, "pine", 1.2);
      placeTree(-8, -18, "sakura", 1.2);
      placeTree(-35, 28, "autumn", 1.3);
      placeTree(35, -28, "pine", 1.3);

      placeRock(14, 4, 0x4d7c0f, 1.5);
      placeRock(22, -4, 0x64748b, 1.65);
      placeRock(28, 18, 0x78716c, 1.55);
      placeRock(10, 26, 0x475569, 1.45);
      placeRock(-10, -26, 0x57534e, 1.45);
      placeRock(-10, 8, 0x4d7c0f, 1.35);
      placeRock(34, 4, 0x64748b, 1.7);

      addJumpPad(28, 22);
      addJumpPad(28, -22);
      addJumpPad(-34, 0);
    } else if (mapId === "desert") {
      // SUNSET RUINS: 2-Tier Central Pyramid Ziggurat + Enclosed Ruined Courtyard Walls
      addBox(0, 1.4, 0, 16.0, 2.8, 16.0, 0xd97706, 0xfbbf24, texSet.concrete);
      addBox(0, 3.6, 0, 8.5, 2.2, 8.5, 0xb45309, 0xf59e0b, texSet.concrete);
      addRamp(0, 0, 11.0, 5.0, 2.8, 6.0, "z-");
      addRamp(0, 0, -11.0, 5.0, 2.8, 6.0, "z+");
      addRamp(-11.0, 0, 0, 6.0, 2.8, 5.0, "x+");
      addRamp(11.0, 0, 0, 6.0, 2.8, 5.0, "x-");

      // Enclosed Ruined Temple Perimeter Walls (creates ambush corridors & grenade bounce walls)
      addBox(-19, 2.4, 18, 14.0, 4.8, 2.4, 0xc2410c, 0xfb923c, texSet.concrete);
      addBox(19, 2.4, 18, 14.0, 4.8, 2.4, 0xc2410c, 0xfb923c, texSet.concrete);
      addBox(-19, 2.4, -18, 14.0, 4.8, 2.4, 0xc2410c, 0xfb923c, texSet.concrete);
      addBox(19, 2.4, -18, 14.0, 4.8, 2.4, 0xc2410c, 0xfb923c, texSet.concrete);

      // Corner Elevated Dune Platforms
      addBox(-32, 1.6, 0, 7.0, 3.2, 12.0, 0xb45309, 0xfbbf24, texSet.concrete);
      addBox(32, 1.6, 0, 7.0, 3.2, 12.0, 0xb45309, 0xfbbf24, texSet.concrete);
      addRamp(-32, 0, 8.5, 4.0, 3.2, 5.0, "z-");
      addRamp(32, 0, -8.5, 4.0, 3.2, 5.0, "z+");

      const oasisArch = window.GAME_ASSETS.createNeonArch(10.0, 5.6, 0xf59e0b);
      oasisArch.position.set(0, 0, 22);
      scene.add(oasisArch);
      const ruinArch = window.GAME_ASSETS.createNeonArch(10.0, 5.6, 0xfb4966);
      ruinArch.position.set(0, 0, -22);
      scene.add(ruinArch);

      // Warm Sandstone, Terracotta & Basalt Rocks + Oasis Trees
      placeRock(-11, 26, 0xd97706, 1.5);
      placeRock(11, -26, 0xc2410c, 1.5);
      placeRock(21, 5, 0xb45309, 1.65);
      placeRock(-21, -5, 0x78350f, 1.65);
      placeTree(-28, -28, "autumn", 1.25);
      placeTree(28, 28, "autumn", 1.25);
      placeTree(-30, 28, "emerald", 1.15);
      placeTree(30, -28, "emerald", 1.15);

      addJumpPad(-22, 0);
      addJumpPad(22, 0);
      addJumpPad(0, 30);
      addJumpPad(0, -30);
    }

    // Add Natural Trees & Colored Rocks around outer flanks of Dock/Court/Sky
    if (mapId === "dock" || mapId === "court" || mapId === "sky") {
      placeTree(-34, 16, "emerald", 1.15);
      placeTree(34, -16, "sakura", 1.15);
      placeTree(-34, -16, "autumn", 1.1);
      placeTree(34, 16, "pine", 1.2);
      placeRock(-30, 0, 0x64748b, 1.4);
      placeRock(30, 0, 0x475569, 1.4);
      addJumpPad(-36, 32);
      addJumpPad(36, -32);
    }

    addHighGround(mapId);
    // 12/6 BK '지형물 모두 체크': 네온 아치 기둥은 그림만 있고 부딪힘이 없어 몸이 통과했음 → 기둥마다 부딪힘 상자 추가
    scene.updateMatrixWorld(true);
    const _wp = new THREE.Vector3();
    scene.traverse(o => {
      const ap = o.userData && o.userData.archPillar;
      if (!ap) return;
      o.getWorldPosition(_wp);
      coverBoxes.push({ minX: _wp.x - ap.w / 2 - 0.05, maxX: _wp.x + ap.w / 2 + 0.05, minY: 0, maxY: ap.h, minZ: _wp.z - ap.d / 2 - 0.05, maxZ: _wp.z + ap.d / 2 + 0.05, mesh: o });
    });
    wallMeshesCache = coverBoxes.map(c => c.mesh).concat(ramps.map(r => r.mesh), [floor]);
    // Bake static arena shadows once per map build (massive FPS boost!)
    renderer.shadowMap.needsUpdate = true;
  }

  function getTrimMaterial(colorHex) {
    if (!trimMatCache.has(colorHex)) {
      trimMatCache.set(colorHex, new THREE.MeshBasicMaterial({ color: colorHex }));
    }
    return trimMatCache.get(colorHex);
  }

  function addBox(x, y, z, w, h, d, color, edgeColor, tex) {
    const isMetal = tex === texSet.metal;
    const isHigh = cfg.quality === "high";
    // Harmonize bright primary colors into cohesive tactical slate/olive/steel tones to match 3D Soldier
    const col = new THREE.Color(color);
    const hsl = {};
    col.getHSL(hsl);
    // 옆면 색 규칙은 장면마다(scenePalette.box). 노을·밤: 바닥보다 한 단계 어둡게(바닥 위에 덩어리로 서 보임)
    { const bx = (sceneLook || window.GAME_ASSETS.scenePalette(sceneName, cfg.map)).box;
      col.setHSL(hsl.h, Math.min(hsl.s, bx.sMax), Math.min(Math.max(hsl.l * bx.lMul, bx.lMin), bx.lMax)); }

    const isPillar = h <= 7.0 && Math.abs(w - d) < 0.85 && w <= 3.8 && h >= 2.8;
    const isCover = h <= 7.0;
    const geo = isPillar
      ? new THREE.CylinderGeometry(w * 0.48, w * 0.54, h, 18)
      : (isCover
          ? window.GAME_ASSETS.createSmoothBox(w, h, d, Math.min(0.18, Math.min(w, h, d) * 0.14), 3)
          : new THREE.BoxGeometry(w, h, d));
    const mat = isHigh
      ? new THREE.MeshStandardMaterial({
          color: col, map: isCover ? texSet.metal : (tex || null),
          bumpMap: isCover ? null : (isMetal ? texSet.metalBump : texSet.concreteBump), bumpScale: 0.015,
          roughness: isMetal ? 0.48 : 0.72, metalness: isMetal ? 0.35 : 0.1
        })
      : new THREE.MeshLambertMaterial({ color: col, map: isCover ? texSet.metal : (tex || null) });   // 엄폐물에도 패널 무늬
    const mesh = new THREE.Mesh(geo, mat);
    mesh.position.set(x, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;

    // Architectural Dark Steel Cap & Neon Trim Accent (uses edgeColor, zero extra raycast cost)
    if (!darkCapMat) {
      darkCapMat = new THREE.MeshStandardMaterial({ color: 0x0f172a, roughness: 0.48, metalness: 0.65 });
    }
    if (h <= 7.0) {
      const capGeo = isPillar
        ? new THREE.CylinderGeometry(w * 0.52, w * 0.52, 0.14, 18)
        : window.GAME_ASSETS.createSmoothBox(w + 0.12, 0.14, d + 0.12, 0.03, 2);
      // 5락실 12/6: 사람이 올라서는 넓은 윗면은 검정 대신 밝은 회색(위에 서면 발밑이 시커멓게 보이던 문제)
      if (!walkCapMat) walkCapMat = new THREE.MeshLambertMaterial({ color: 0x8a96a8 });
      // 12/13 중간 밝기: 엄폐물 윗면은 모두 밝은 뚜껑(바닥보다 뚜렷이 밝게 → 멀리서도 엄폐물 윤곽이 읽힘)
      const brightCaps = !!sceneLook && sceneLook.caps === "bright";
      if (brightCaps && !brightCapMat) brightCapMat = new THREE.MeshBasicMaterial({ color: 0xf1f4fb });
      // 사람이 올라서는 넓은 윗면은 빛을 받는 연회색(온통 하얗게 날아가지 않게), 작은 엄폐물은 늘 밝은 뚜껑
      if (brightCaps && !walkCapMat2) walkCapMat2 = new THREE.MeshLambertMaterial({ color: 0xd9dfec, map: texSet.floor });
      const bigTop = !isPillar && w >= 4 && d >= 4;
      const cap = new THREE.Mesh(capGeo, brightCaps ? (bigTop ? walkCapMat2 : brightCapMat) : (bigTop ? walkCapMat : darkCapMat));
      cap.position.y = h * 0.5 - 0.04;
      mesh.add(cap);
    }
    if (edgeColor) {
      const trimGeo = isPillar
        ? new THREE.CylinderGeometry(w * 0.53, w * 0.53, 0.09, 18)
        : window.GAME_ASSETS.createSmoothBox(w + 0.08, 0.09, d + 0.08, 0.02, 2);
      const neonTrim = new THREE.Mesh(trimGeo, getTrimMaterial(edgeColor));
      neonTrim.position.y = h <= 7.0 ? (h * 0.5 - 0.16) : (-h * 0.5 + 3.4);
      mesh.add(neonTrim);
    }

    scene.add(mesh);
    if (h <= 7.0 && y - h / 2 < 0.2) addGroundFx(x, z, w, d, edgeColor || null);   // 바닥에 닿은 엄폐물: 접지 그림자 + 네온 빛 번짐
    coverBoxes.push({
      minX: x - w / 2, maxX: x + w / 2,
      minY: y - h / 2, maxY: y + h / 2,
      minZ: z - d / 2, maxZ: z + d / 2,
      mesh
    });
  }

  // 5락실 12/6 지형 높이(BK '지형물 높이가 있어야 긴장감'): 모든 맵에 팀마다 3m 발판 + 양쪽 경사로 + 허리 높이 벽,
  // 이미 있는 다리·탑 위에도 허리 높이 벽. 두 팀이 똑같이 갖도록 정확히 마주 보게(x,z 반전) 놓는다.
  function addHighGround(mapId) {
    const H = 3.0, PW = 9, PD = 6, RUN = 6;
    const fits = (cx, cz) => {
      const minX = cx - PW / 2 - RUN - 1, maxX = cx + PW / 2 + RUN + 1, minZ = cz - PD / 2 - 1, maxZ = cz + PD / 2 + 1;
      if (minX < -45 || maxX > 45 || minZ < -45 || maxZ > 45) return false;
      if (Math.abs(cx) < 3 + PW / 2 + RUN && Math.abs(Math.abs(cz) - 38) < 6) return false;   // 출발 자리 앞은 비움
      const hit = (a, b, c, d) => a < maxX && b > minX && c < maxZ && d > minZ;
      if (coverBoxes.some(o => hit(o.minX, o.maxX, o.minZ, o.maxZ))) return false;
      if (ramps.some(o => hit(o.minX, o.maxX, o.minZ, o.maxZ))) return false;
      if (jumpPads.some(p => hit(p.x - 1.6, p.x + 1.6, p.z - 1.6, p.z + 1.6))) return false;
      if (ladders.some(p => hit(p.x - 1, p.x + 1, p.z - 1, p.z + 1))) return false;
      return true;
    };
    const cands = [[-16, 28], [-24, 28], [-14, 31], [-22, 31], [-28, 24], [-16, 24], [-30, 30], [-20, 34], [-26, 34], [-18, 24], [-34, 22]];
    const spot = cands.find(([x, z]) => fits(x, z) && fits(-x, -z));
    if (spot) {
      for (const [cx, cz, team, trim] of [[spot[0], spot[1], "ally", 0x38bdf8], [-spot[0], -spot[1], "enemy", 0xfb4966]]) {
        addBox(cx, H / 2, cz, PW, H, PD, 0x94a3b8, trim, texSet.concrete);
        addRamp(cx - PW / 2 - RUN / 2, 0, cz, RUN, H, 3.4, "x+");
        addRamp(cx + PW / 2 + RUN / 2, 0, cz, RUN, H, 3.4, "x-");
        // 허리 높이 벽: 가운데(적 쪽)를 보는 앞 가장자리, 가운데는 1.4m 틈
        const fz = cz - Math.sign(cz) * (PD / 2 - 0.25);
        addBox(cx - 2.6, H + 0.55, fz, 3.4, 1.1, 0.4, 0x334155, trim, texSet.metal);
        addBox(cx + 2.6, H + 0.55, fz, 3.4, 1.1, 0.4, 0x334155, trim, texSet.metal);
        highGrounds.push({ team, cx, cz, top: H, ramps: [[cx - PW / 2 - RUN - 0.8, cz], [cx + PW / 2 + RUN + 0.8, cz]], hw: PW / 2 - 0.8 });
      }
    }
    // 이미 있는 높은 곳 위 허리 높이 벽(올라가면 바로 노출되던 문제)
    const top = (x, z, y, w, d) => addBox(x, y + 0.55, z, w, 1.1, d, 0x334155, 0xfacc15, texSet.metal);
    if (mapId === "dock") {
      // 탑(6.2m): 가운데 보는 쪽 가장자리(사다리 자리는 비움) + 경사로 반대쪽 가장자리
      for (const sx of [-1, 1]) {
        top(sx * 17.8, 2.5, 6.2, 0.4, 2.6); top(sx * 17.8, -2.5, 6.2, 0.4, 2.6);
        top(sx * 20, sx * 3.8, 6.2, 3.4, 0.4);
      }
      top(-2.4, -2.7, 4.4, 2.6, 0.4); top(2.4, 2.7, 4.4, 2.6, 0.4);   // 가운데 다리
    } else if (mapId === "sky") {
      for (const sx of [-1, 1]) { top(sx * 15.2, 2.8, 4.8, 0.4, 2.6); top(sx * 15.2, -2.8, 4.8, 0.4, 2.6); }
    } else if (mapId === "forest") {
      top(-19.4, 8, 4.2, 0.4, 3.2); top(-19.4, -8, 4.2, 0.4, 3.2); top(-19.4, 13.5, 4.2, 0.4, 3.0); top(-19.4, -13.5, 4.2, 0.4, 3.0);
      top(-2.4, -2.7, 3.0, 2.6, 0.4); top(2.4, 2.7, 3.0, 2.6, 0.4);
    } else if (mapId === "desert") {
      top(-28.8, -2.2, 3.2, 0.4, 3.2); top(28.8, 2.2, 3.2, 0.4, 3.2);
    }
  }

  // Smooth Inclined Ramp (No staircase jitter!)
  let rampSideMat = null;
  function addRamp(cx, baseY, cz, spanX, height, spanZ, dir) {
    const isX = dir === "x+" || dir === "x-";
    const run = isX ? spanX : spanZ;
    const width = isX ? spanZ : spanX;
    const hyp = Math.hypot(run, height);
    const angle = Math.atan2(height, run);

    const mesh = new THREE.Mesh(
      new THREE.BoxGeometry(isX ? hyp : width, 0.28, isX ? width : hyp),
      new THREE.MeshStandardMaterial({
        map: texSet.hazard,
        bumpMap: texSet.hazardBump,
        bumpScale: 0.03,
        roughness: 0.45,
        metalness: 0.25
      })
    );
    mesh.receiveShadow = true;
    mesh.castShadow = true;
    mesh.position.set(cx, baseY + height / 2 - 0.14, cz);
    // 12/6 BK '오르막 판을 그대로 통과': 떠 있는 판 밑을 옆·뒤 벽으로 막아 꽉 찬 쐐기로 보이게(충돌도 쐐기)
    {
      const h = Math.max(0.05, height - 0.06), w2 = width / 2;
      const v = new Float32Array([
        0, 0, -w2, run, 0, -w2, run, h, -w2,
        0, 0, w2, run, h, w2, run, 0, w2,
        run, 0, -w2, run, 0, w2, run, h, w2,
        run, 0, -w2, run, h, w2, run, h, -w2
      ]);
      const wg = new THREE.BufferGeometry();
      wg.setAttribute("position", new THREE.BufferAttribute(v, 3));
      const uv = new Float32Array(v.length / 3 * 2);
      for (let i = 0; i < v.length / 3; i++) { uv[i * 2] = (v[i * 3] + v[i * 3 + 2]) / 2; uv[i * 2 + 1] = v[i * 3 + 1] / 2; }
      wg.setAttribute("uv", new THREE.BufferAttribute(uv, 2));
      wg.computeVertexNormals();
      if (!rampSideMat) rampSideMat = new THREE.MeshLambertMaterial({ color: 0xb8c0ca, map: texSet.concrete || null, side: THREE.DoubleSide });
      const wedge = new THREE.Mesh(wg, rampSideMat);
      wedge.receiveShadow = true;
      if (dir === "x+") { wedge.position.set(cx - spanX / 2, baseY, cz); }
      else if (dir === "x-") { wedge.position.set(cx + spanX / 2, baseY, cz); wedge.rotation.y = Math.PI; }
      else if (dir === "z+") { wedge.position.set(cx, baseY, cz - spanZ / 2); wedge.rotation.y = -Math.PI / 2; }
      else { wedge.position.set(cx, baseY, cz + spanZ / 2); wedge.rotation.y = Math.PI / 2; }
      scene.add(wedge);
    }
    if (dir === "x+") mesh.rotation.z = angle;
    else if (dir === "x-") mesh.rotation.z = -angle;
    else if (dir === "z+") mesh.rotation.x = -angle;
    else if (dir === "z-") mesh.rotation.x = angle;
    scene.add(mesh);

    ramps.push({
      minX: cx - spanX / 2, maxX: cx + spanX / 2,
      minZ: cz - spanZ / 2, maxZ: cz + spanZ / 2,
      baseY, height, dir, mesh
    });
  }

  function addLadder(x, baseY, z, height, face) {
    const g = new THREE.Group();
    const railMat = new THREE.MeshStandardMaterial({ color: 0xeab308, metalness: 0.6, roughness: 0.3 });
    const isX = face === "x+" || face === "x-";
    for (let r = 0.4; r < height; r += 0.45) {
      const rung = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.03, 0.9, 8), railMat);
      rung.rotation.z = isX ? 0 : Math.PI / 2;
      rung.rotation.x = isX ? Math.PI / 2 : 0;
      rung.position.set(x, baseY + r, z);
      g.add(rung);
    }
    scene.add(g);
    ladders.push({ x, z, minY: baseY, maxY: baseY + height + 0.3 });
  }

  function addJumpPad(x, z) {
    const base = new THREE.Mesh(
      new THREE.CylinderGeometry(1.35, 1.5, 0.22, 20),
      new THREE.MeshStandardMaterial({ color: 0x0f172a, metalness: 0.7, roughness: 0.2 })
    );
    base.position.set(x, 0.11, z);
    const ring = new THREE.Mesh(
      new THREE.TorusGeometry(1.05, 0.09, 10, 24),
      new THREE.MeshBasicMaterial({ color: 0x22d3ee })
    );
    ring.rotation.x = Math.PI / 2;
    ring.position.set(x, 0.24, z);
    scene.add(base, ring);
    jumpPads.push({ x, z, ring });
  }

  // 12/6 BK: AI는 기본 마네킹(회색), 사람은 각자 고른 프로필 캐릭터로 보임
  // 꾸미기 목록(avatar.json)을 받기 전에는 모양만 검사(받기 전에 고치면 산 것·고른 것이 0번으로 깎임)
  const safeSkin = v => {
    const A = window.GAME_ASSETS;
    if (A.avatarReady && !A.avatarReady()) { const t = String(v || ""); return /^\d{1,3}(\.\d{1,3}){4,9}$/.test(t) ? t : A.parseAvatar(t).str; }
    return A.parseAvatar(v).str;
  };
  const AURA_Y = 0.98, AURA_W = 1.75, AURA_H = 2.5;
  function flashHitBody(m, isHead) {
    if (!m || !m.hitFlash) return;
    m.hitFlash.material.color.set(isHead ? 0xffe08a : 0xffffff);
    m.hitFlash.visible = true; m.hitFlashUntil = performance.now() + 90; m.hitFlashFrames = 2;   // 느린 기기에서도 최소 2프레임은 보이게
  }
  function createBotMesh(team, skin = "bot") {
    const rigged = window.GAME_ASSETS.createRiggedSoldierMesh(team, skin);
    const built = rigged || window.GAME_ASSETS.createOperatorMesh(team, skin === "bot" ? "vanguard" : skin);
    scene.add(built.group);
    // 적 보임(12/13): 몸 뒤에 팀색 빛. 멀수록 크게 키워 어두운 배경·먼 거리에서도 윤곽이 읽힘(크기는 updateTeamAuras)
    // 2라운드: 납작한 타원 대신 몸 윤곽(머리·어깨·몸통·다리)을 따라 번지는 빛
    const aura = window.GAME_ASSETS.createBodyAura(team === "enemy" ? 0xff3d63 : 0x38bdf8);
    aura.position.set(0, AURA_Y, 0);
    aura.scale.set(AURA_W, AURA_H, 1);
    built.group.add(aura);
    built.aura = aura; built.auraTeam = team;
    // 내가 맞힌 순간 몸 전체가 하얗게 번쩍(0.09초). 몸 모양 그림 한 장을 몸 앞에 겹침
    const hf = window.GAME_ASSETS.createBodyAura(0xffffff, true);
    hf.position.set(0, AURA_Y, 0); hf.scale.set(AURA_W * 0.74, AURA_H * 0.9, 1); hf.visible = false; hf.renderOrder = 8;
    built.group.add(hf);
    built.hitFlash = hf; built.hitFlashUntil = 0;
    return built;
  }
  function updateTeamAuras() {
    const my = myTeamNow();
    const nowMs = performance.now();
    const one = (o) => {
      const a = o && o.mesh && o.mesh.aura;
      if (!a) return;
      const hf = o.mesh.hitFlash;
      if (hf && hf.visible) { if (o.mesh.hitFlashFrames > 0) o.mesh.hitFlashFrames--; else if (nowMs > o.mesh.hitFlashUntil) hf.visible = false; }
      const foe = o.mesh.auraTeam !== my;
      a.visible = foe && !!o.alive;
      if (!a.visible) return;
      const d = camera.position.distanceTo(o.pos);
      const k = Math.max(1, Math.min(3.2, d / 16));       // 멀수록 두껍게(16m 부터 커짐, 최대 3.2배)
      a.scale.set(AURA_W * (1 + (k - 1) * 0.8), AURA_H * (1 + (k - 1) * 0.5), 1);
      a.material.opacity = Math.min(0.95, 0.72 + (k - 1) * 0.12);
    };
    for (let i = 0; i < bots.length; i++) one(bots[i]);
    for (const id in remotePlayers) one(remotePlayers[id]);
  }

  function startMatch() {
    roundNum = 1;
    allyWins = 0;
    enemyWins = 0;
    matchStat.shots = matchStat.hits = matchStat.heads = matchStat.kills = 0; matchStat.pending = false;
    inMatch = true;
    matchPaused = false;
    const kf = document.getElementById("killfeed");
    if (kf) kf.innerHTML = "";
    document.getElementById("lobby-screen").classList.add("hidden");
    document.getElementById("end-overlay").classList.add("hidden");
    document.getElementById("hud").classList.remove("hidden");
    document.getElementById("hud-mode-tag").textContent = modeLabel();

    buildArena(cfg.map);
    startRound();
    if (publicRoom && net.isHost) pubClose();   // 경기 중에는 공개방 목록에서 뺌(끝나고 로비로 오면 다시 올라감)
    // 5락실: 방장 신호로 시작하는 참가자도 휴대폰 버튼이 뜨게(전에는 시작 버튼을 직접 누른 사람만)
    updateMobileUI();
    syncRotateGate();
    requestLock();
  }

  function startRound() {
    roundTimer = 90;
    roundActive = true;
    roundEnding = false;
    resetVfxPools();

    // Reset Player (Expanded 96x96 arena spawn!)
    player.pos.set(cfg.mode === "2v2" ? -6 : 0, 1.7, 38);
    player.vel.set(0, 0, 0);
    player.yaw = 0;
    player.pitch = 0;
    player.hp = 100;
    player.alive = true;
    player.dashCd = 0;
    player.reloading = false;
    inspectTimer = 0;
    player.slots = [WEAPONS[cfg.primary], WEAPONS[cfg.secondary], WEAPONS[cfg.melee], WEAPONS.frag];
    player.slotIdx = 0;
    player.ammo = {};
    player.slots.forEach(w => { player.ammo[w.id] = w.mag; });
    player.ammo.frag = 1; fragCharge = 0;   // 수류탄: 라운드마다 1개로 시작, 8초마다 1개씩 최대 3개(BK 12/5)
    buildWeaponViewModel(player.slots[0].id, player.slots[0].color);

    // Clear old bots & remote meshes
    bots.forEach(b => scene.remove(b.mesh.group));
    bots = [];
    Object.values(remotePlayers).forEach(rp => { if (rp.mesh) scene.remove(rp.mesh.group); });
    remotePlayers = {};

    const humanCount = net.roster.length > 0 ? net.roster.length : 1;
    const isOnline = net.roster.length > 1;

    if (isOnline) {
      const me = net.roster.find(r => r.id === net.myId) || net.roster[0];
      const spawnZ = me.team === "ally" ? 38 : -38;
      const spawnX = me.slot >= 2 ? 6 : -6;
      player.pos.set(spawnX, 1.7, spawnZ);
      player.yaw = me.team === "ally" ? 0 : Math.PI;

      net.roster.forEach(r => {
        if (r.id === net.myId) return;
        const m = createBotMesh(r.team, safeSkin(r.skin));
        const rz = r.team === "ally" ? 38 : -38;
        const rx = r.slot >= 2 ? 6 : -6;
        m.group.position.set(rx, 0, rz);
        remotePlayers[r.id] = { id: r.id, name: r.name, team: r.team, hp: 100, maxHp: 100, alive: true, mesh: m, pos: m.group.position };
      });
    }

    // Fill remaining slots with AI bots (for Solo or <4 player rooms)
    const allyHumans = isOnline ? net.roster.filter(r => r.team === "ally").length : 1;
    const enemyHumans = isOnline ? net.roster.filter(r => r.team === "enemy").length : 0;
    const targetPerTeam = cfg.mode === "2v2" ? 2 : 1;

    // 5락실: 친구 방(사람 2명 이상)에서는 AI를 넣지 않음
    const neededEnemies = isOnline ? 0 : Math.max(0, targetPerTeam - enemyHumans);
    const LS = ladder ? LADDER[ladder.s] : null;
    for (let i = 0; i < neededEnemies; i++) {
      const m = createBotMesh("enemy", LS && LS.skin ? LS.skin : "bot");
      const x = targetPerTeam === 2 ? (i === 0 ? -7 : 7) : 0;
      m.group.position.set(x, 0, -38);
      bots.push({
        id: `enemy_${i}`,
        name: LS ? LS.n : (targetPerTeam === 2 ? `STRIKER-${i + 1}` : "SHADOW ACE"),
        team: "enemy",
        hp: LS && LS.hp ? LS.hp : 100,
        maxHp: LS && LS.hp ? LS.hp : 100,
        alive: true,
        mesh: m,
        pos: m.group.position,
        strafeDir: i % 2 === 0 ? 1 : -1,
        strafeTimer: 1.5,
        fireTimer: 0.8 + i * 0.3
      });
    }

    const neededAllies = isOnline ? 0 : Math.max(0, targetPerTeam - allyHumans);
    for (let i = 0; i < neededAllies; i++) {
      const m = createBotMesh("ally");
      m.group.position.set(5, 0, 23);
      bots.push({
        id: `ally_${i}`,
        name: "VANGUARD",
        team: "ally",
        hp: 100,
        maxHp: 100,
        alive: true,
        mesh: m,
        pos: m.group.position,
        strafeDir: 1,
        strafeTimer: 1.4,
        fireTimer: 0.7
      });
    }

    // 12/6: 라운드마다 서서 시작(휴대폰 앉기 버튼도 풀림)
    crouchAmt = 0; moveAmt = 0; mobileCrouch = false;
    document.getElementById("m-btn-crouch")?.classList.remove("on");
    // 5락실 12/6: 팀마다 AI 1명은 확률로 자기 팀 높은 발판에 올라가 싸움
    for (const team of ["ally", "enemy"]) {
      const hg = highGrounds.find(h => h.team === team);
      const b = bots.find(x => x.team === team);
      if (hg && b && Math.random() < 0.5) {
        const side = Math.abs(b.pos.x - hg.ramps[0][0]) < Math.abs(b.pos.x - hg.ramps[1][0]) ? 0 : 1;
        const r = hg.ramps[side], topX = hg.cx + (side === 0 ? -1 : 1) * (hg.hw);
        b.perch = { path: [r, [topX, hg.cz], [hg.cx, hg.cz + Math.sign(hg.cz) * 0.6]], i: 0, hw: hg.hw };
      }
    }

    if (LS) showBanner(`${ladder.s + 1}단계 / ${LADDER.length}${LS.boss ? " · 보스" : ""}`, LS.n);
    else showBanner(`${roundNum}라운드`, "시작!");
    updateHUD();
  }

  let elimBannerTimerId = null;
  function showElimBanner(victimName, isHead = false) {
    const el = document.getElementById("elim-banner");
    const hs = document.getElementById("elim-headshot");
    const nm = document.getElementById("elim-name");
    if (!el || !hs || !nm) return;
    nm.textContent = victimName;
    hs.classList.toggle("hidden", !isHead);
    // 12/11: 처치 확인음 + 빨간 큰 ✕(0.35초)
    window.FPS_AUDIO.kill?.(isHead);
    matchStat.kills++;
    const hmk = document.getElementById("hitmarker");
    if (hmk) { hmk.classList.remove("kill"); void hmk.offsetWidth; hmk.classList.add("kill"); setTimeout(() => hmk.classList.remove("kill"), 420); }
    // 2라운드: 처치 순간 조준점 둘레로 퍼지는 고리 + '처치' 글자(0.5초)
    const kr = document.getElementById("kill-ring");
    if (kr) { kr.classList.toggle("head", !!isHead); kr.classList.remove("go"); void kr.offsetWidth; kr.classList.add("go"); }
    // 3라운드: 처치 순간 화면이 아주 살짝(1.2%) 튀었다 돌아옴(0.2초)
    { const cv = document.getElementById("game-canvas"); if (cv) { cv.classList.remove("kill-punch"); void cv.offsetWidth; cv.classList.add("kill-punch"); } }
    el.classList.remove("hidden", "active");
    void el.offsetWidth;
    el.classList.add("active");
    if (elimBannerTimerId) clearTimeout(elimBannerTimerId);
    elimBannerTimerId = setTimeout(() => {
      el.classList.add("hidden");
      el.classList.remove("active");
    }, 2050);
  }

  // Pooled 3D-to-2D Floating Enemy Health Bars (Zero DOM thrashing, Zero per-frame allocs)
  const ENEMY_HP_POOL_SIZE = 6;
  const enemyHpPool = [];
  const _hpProj = new THREE.Vector3();
  const _hpCamDir = new THREE.Vector3();
  const _hpToEnemy = new THREE.Vector3();
  const _hpEye = new THREE.Vector3();
  const hpLosRaycaster = new THREE.Raycaster();

  function initEnemyHpBars() {
    if (enemyHpPool.length > 0) return;
    const layer = document.getElementById("enemy-hp-layer");
    if (!layer) return;
    for (let i = 0; i < ENEMY_HP_POOL_SIZE; i++) {
      const el = document.createElement("div");
      el.className = "enemy-hp-tag";
      el.innerHTML = `<div class="ehp-head"><span class="ehp-name"></span><span class="ehp-num">100</span></div><div class="ehp-track"><div class="ehp-trail" style="width:100%"></div><div class="ehp-fill" style="width:100%"></div></div>`;
      layer.appendChild(el);
      enemyHpPool.push({
        el,
        nameEl: el.querySelector(".ehp-name"),
        numEl: el.querySelector(".ehp-num"),
        trailEl: el.querySelector(".ehp-trail"),
        fillEl: el.querySelector(".ehp-fill"),
        vis: false,
        x: -9999,
        y: -9999,
        hp: -1,
        name: "",
        frozen: false
      });
    }
  }

  function hideAllEnemyHpBars() {
    for (let i = 0; i < enemyHpPool.length; i++) {
      const s = enemyHpPool[i];
      if (s.vis) {
        s.vis = false;
        s.el.style.display = "none";
      }
    }
  }

  function updateEnemyHpBars() {
    if (!inMatch || !roundActive || !player.alive) {
      hideAllEnemyHpBars();
      return;
    }
    const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
    camera.getWorldDirection(_hpCamDir);
    let slotIdx = 0;

    const processTarget = (enemy) => {
      if (slotIdx >= ENEMY_HP_POOL_SIZE) return;
      if (!enemy.alive || enemy.team === myTeam) return;

      _hpProj.set(enemy.pos.x, enemy.pos.y + 2.42, enemy.pos.z);
      _hpToEnemy.subVectors(_hpProj, camera.position);
      const dist = _hpToEnemy.length();
      if (dist < 0.8 || dist > 85 || _hpToEnemy.dot(_hpCamDir) <= 0) return;

      _hpProj.project(camera);
      if (_hpProj.z >= 1 || Math.abs(_hpProj.x) > 1.04 || Math.abs(_hpProj.y) > 1.04) return;

      // Line-of-sight check to chest/head height so bars never show through solid walls
      _hpEye.set(enemy.pos.x, enemy.pos.y + 1.55, enemy.pos.z);
      _hpToEnemy.subVectors(_hpEye, camera.position);
      const eyeDist = _hpToEnemy.length();
      _hpToEnemy.divideScalar(eyeDist || 1);
      hpLosRaycaster.set(camera.position, _hpToEnemy);
      hpLosRaycaster.far = Math.max(0.1, eyeDist - 0.35);
      if (hpLosRaycaster.intersectObjects(wallMeshesCache, false).length > 0) return;

      const sx = Math.round((_hpProj.x * 0.5 + 0.5) * viewW);
      const sy = Math.round((-_hpProj.y * 0.5 + 0.5) * viewH);

      const s = enemyHpPool[slotIdx++];
      if (!s.vis) {
        s.vis = true;
        s.el.style.display = "block";
      }
      if (s.x !== sx || s.y !== sy) {
        s.x = sx;
        s.y = sy;
        s.el.style.transform = `translate3d(${sx}px, ${sy}px, 0) translate(-50%, -100%)`;
      }
      const curHp = Math.max(0, Math.ceil(enemy.hp));
      if (s.hp !== curHp) {
        s.hp = curHp;
        const pct = Math.max(0, Math.min(100, (curHp / (enemy.maxHp || 100)) * 100));
        s.numEl.textContent = curHp;
        s.fillEl.style.width = `${pct}%`;
        s.trailEl.style.width = `${pct}%`;
      }
      if (s.name !== enemy.name) {
        s.name = enemy.name;
        s.nameEl.textContent = enemy.name;
      }
      const isFrozen = (enemy.freezeTimer || 0) > 0;
      if (s.frozen !== isFrozen) {
        s.frozen = isFrozen;
        s.el.classList.toggle("frozen", isFrozen);
      }
    };

    for (let i = 0; i < bots.length; i++) processTarget(bots[i]);
    const rpList = Object.values(remotePlayers);
    for (let i = 0; i < rpList.length; i++) processTarget(rpList[i]);

    for (let i = slotIdx; i < enemyHpPool.length; i++) {
      const s = enemyHpPool[i];
      if (s.vis) {
        s.vis = false;
        s.el.style.display = "none";
      }
    }
  }

  function updateRemotes(dt) {
    const k = 1 - Math.exp(-dt * 14);
    for (const rp of Object.values(remotePlayers)) {
      if (!rp.tgt) continue;
      const opx = rp.pos.x, opz = rp.pos.z;
      rp.pos.lerp(rp.tgt, k);
      if (rp.alive && !rp.crouch) {
        rp.stepAcc = (rp.stepAcc || 0) + Math.hypot(rp.pos.x - opx, rp.pos.z - opz);
        if (rp.stepAcc > 1.75) { rp.stepAcc = 0; stepSoundAt(rp.pos); }
      }
      let d = (rp.tgtYaw || 0) - rp.mesh.group.rotation.y;
      d = Math.atan2(Math.sin(d), Math.cos(d));
      rp.mesh.group.rotation.y += d * k;
      rp.crouchAmt = (rp.crouchAmt || 0) + ((rp.crouch ? 1 : 0) - (rp.crouchAmt || 0)) * k;
      applyCrouchPose(rp.mesh, rp.crouchAmt, !rp.mesh.hasCrouchAnim);
      // 12/6: 상대 사람도 봇과 같은 동작(서기·걷기·뛰기·앉기) — 예전엔 동작이 안 돌아 굳은 자세였음
      const m = rp.mesh;
      if (rp.dyingT > 0) {
        rp.dyingT -= dt;
        m.mixer?.update(dt);
        if (rp.dyingT <= 0 && !rp.alive) m.group.visible = false;
        continue;
      }
      if (m.mixer && m.actions && dt > 0) {
        if (!rp._lastPos) rp._lastPos = rp.pos.clone();
        const spd = Math.hypot(rp.pos.x - rp._lastPos.x, rp.pos.z - rp._lastPos.z) / dt;
        rp._lastPos.copy(rp.pos);
        rp._spd = (rp._spd || 0) + (spd - (rp._spd || 0)) * Math.min(1, dt * 8);
        const moving = rp._spd > 0.6;
        const low = m.hasCrouchAnim && rp.crouchAmt > 0.5;
        const next = low ? (moving ? "crouchWalk" : "crouch") : (!moving ? "idle" : (rp._spd > 6 ? "run" : "walk"));
        if (m.actions[next] && m.actions.current !== next) {
          m.actions[m.actions.current]?.fadeOut(0.22);
          m.actions[next].reset().fadeIn(0.22).play();
          m.actions.current = next;
        }
        m.mixer.update(dt);
        if (m.postAnimate) m.postAnimate(dt, true, 0);
      }
    }
  }

  const DEBUG_HUD = location.hash.includes("nddebug");
  function modeLabel() { return ladder ? "연승 도전" : (cfg.mode === "1v1" ? "1대1 듀얼" : "2대2 팀 듀얼"); }
  function showBanner(sub, title) {
    const b = document.getElementById("round-banner");
    document.getElementById("banner-sub").textContent = sub;
    document.getElementById("banner-title").textContent = title;
    b.classList.remove("hidden");
    setTimeout(() => b.classList.add("hidden"), 1600);
  }

  function addKillFeed(killer, victim, isAllyKill) {
    const kf = document.getElementById("killfeed");
    const div = document.createElement("div");
    div.className = `kf-item ${isAllyKill ? "" : "enemy"}`;
    const me = n => (n === "YOU" ? "나" : n);
    div.textContent = `${me(killer)} ✕ ${me(victim)}`;
    kf.prepend(div);
    setTimeout(() => div.remove(), 4500);
  }

  function currentWeapon() {
    return player.slots[player.slotIdx];
  }

  let reloadTimerId = null;

  function switchSlot(idx) {
    if (idx < 0 || idx >= player.slots.length) return;
    if (reloadTimerId) { clearTimeout(reloadTimerId); reloadTimerId = null; }
    if (inMatch && roundActive && idx !== player.slotIdx) { sfxLog("swap"); window.FPS_AUDIO.weaponSwap?.(); }   // 3라운드: 꺼내는 딸깍
    player.slotIdx = idx;
    player.reloading = false;
    inspectTimer = 0;
    const w = currentWeapon();
    buildWeaponViewModel(w.id, w.color);
    updateHUD();
    if (w.id === "bow" && player.ammo.bow === 0) setTimeout(reloadWeapon, 90);
  }

  function triggerInspect() {
    if (!inMatch || matchPaused || !player.alive || player.reloading || player.ads || player.dashTimer > 0) return;
    inspectTimer = inspectTimer > 0 ? 0 : INSPECT_DURATION;
  }

  function reloadWeapon() {
    const w = currentWeapon();
    if (w.melee || w.grenade || player.reloading || player.ammo[w.id] === w.mag) return;
    inspectTimer = 0;
    player.reloading = true;
    reloadProgress = 0;
    window.FPS_AUDIO.reload();
    document.getElementById("reload-hint").textContent = "재장전 중...";
    const targetId = w.id;
    reloadTimerId = setTimeout(() => {
      player.ammo[targetId] = WEAPONS[targetId].mag;
      player.reloading = false;
      reloadProgress = 0;
      reloadTimerId = null;
      updateHUD();
    }, w.reload * 1000);
  }

  function firePlayerWeapon() {
    if (!roundActive || !player.alive || player.reloading || player.fireCd > 0) return;
    inspectTimer = 0;
    const w = currentWeapon();
    if (player.ammo[w.id] <= 0) {
      window.FPS_AUDIO.dryFire();
      if (w.grenade) return;
      reloadWeapon();
      return;
    }

    if (w.grenade) {
      player.fireCd = 0.85;
      player.ammo[w.id] -= 1;
      grenadeWindup = 1.0; // Pre-throw windup animation
      window.FPS_AUDIO.shoot(w.id);
      setTimeout(() => {
        if (!inMatch || !player.alive) return;
        throwGrenade();
        grenadeFollow = 1.0; // Follow-through snap
      }, 150);
      updateHUD();
      return;
    }

    player.fireCd = 60 / w.rpm;
    matchStat.shots++; matchStat.pending = true;
    if (!w.melee) player.ammo[w.id] -= 1;
    if (w.cycle) { cycleT = 0; cycleDur = player.fireCd; cycleKind = w.cycle; cycleEjected = w.cycle === "hammer"; }
    // 5락실: 조준점은 반동 적용 전 위치 기준(첫 발이 크로스헤어보다 위로 가던 문제 수정)
    const aimPitch = Math.min(1.48, player.pitch + pitchKick), aimYaw = player.yaw;
    const nowS = performance.now() / 1000;
    shotStreak = (nowS - lastShotAt < (60 / w.rpm) * 1.8) ? shotStreak + 1 : 0;
    lastShotAt = nowS;
    // ① 총 모델: 뒤로 '탁' 밀림 + 총구 들림 + 살짝 비틀림(매 발 조금씩 다름)
    const rz = w.recZ || 0.12, rr = w.recRot || 0.12, side = Math.random() - 0.5;
    vm.z = Math.min(rz * 1.9, vm.z + rz * 0.85); vm.vz += rz * 9;
    vm.rx = Math.min(rr * 1.9, vm.rx + rr * 0.7); vm.vrx += rr * 11;
    vm.vry += side * rr * 6; vm.vrz += (Math.random() - 0.5) * rr * 9;
    // ③ 조준 반동: 처음 3발은 거의 위로만, 그 뒤 좌우로 흔들리는 정해진 무늬(익히면 잡을 수 있게)
    pitchKick = Math.min(0.42, pitchKick + (w.recPitch || 0.012) * (shotStreak === 0 ? 1.15 : 1));
    if (w.recYaw) {
      const pat = w.auto ? (shotStreak < 3 ? 0.12 : Math.sin(shotStreak * 0.55) * 0.85) : 0;
      player.yaw += w.recYaw * (pat * 0.6 + (Math.random() - 0.5) * 0.45);
    }
    if (!w.melee && !w.grenade) {
      recoilBloom = Math.min(0.068, recoilBloom + (w.auto ? 0.012 : 0.018));
      // ② 화면 흔들림: 위치를 마구 흔드는 대신 짧게 '툭' 회전했다 돌아옴(멀미 덜함)
      const rp = w.recPitch || 0.012;
      const vk = Math.max(rp, 0.012);   // 약한 총도 최소 0.3도쯤은 튀게(보이는 흔들림만, 조준점·탄 방향은 그대로)
      vp.vx += vk * 19; vp.vy += side * vk * 8; vp.vz += (Math.random() - 0.5) * vk * 11;
    }
    if (w.melee) {
      slashAnim = 1.0;
      if (w.id === "katana") spawnKatanaSlash();
    }

    if (!w.melee && !w.grenade) {
      muzzleFlashTimer = 0.06; muzzleFlashFrames = 2;
      weaponMesh.updateMatrix(); muzzleFlashMesh.position.copy(weaponMuzzleLocal).applyMatrix4(weaponMesh.matrix);
      muzzleFlashMesh.material.rotation = Math.random() * Math.PI * 2;
      { const k = (0.85 + Math.random() * 0.3) * (document.body.classList.contains("nd-mobile") ? 0.2 : 0.3); muzzleFlashMesh.scale.set(k, k, 1); if (muzzleGlow) muzzleGlow.scale.set(k * 0.72, k * 0.9, 1); }
      muzzleFlashMesh.visible = true;
      if (muzzleGlow) { muzzleGlow.position.copy(muzzleFlashMesh.position); muzzleGlow.material.color.set(w.color || 0xffc070).lerp(_warmFlash, 0.6); muzzleGlow.visible = true; }
    }
    window.FPS_AUDIO.shoot(w.id);

    camera.rotation.set(aimPitch, aimYaw, camRoll, "YXZ");
    camera.updateMatrixWorld(true);
    const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
    const targetMeshes = [];
    const collectMeshes = (meshObj, propName, ownerRef) => {
      meshObj.group.traverse(child => {
        if (child.isMesh && child.userData.part) {
          child.userData[propName] = ownerRef;
          targetMeshes.push(child);
        }
      });
    };
    bots.filter(b => b.alive && b.team !== myTeam).forEach(b => collectMeshes(b.mesh, "bot", b));
    Object.values(remotePlayers).filter(rp => rp.alive && rp.team !== myTeam).forEach(rp => collectMeshes(rp.mesh, "remote", rp));
    const rayTargets = targetMeshes.concat(wallMeshesCache);

    const camForward = new THREE.Vector3();
    camera.getWorldDirection(camForward);
    const camRight = new THREE.Vector3().crossVectors(camForward, camera.up).normalize();
    const camUp = new THREE.Vector3().crossVectors(camRight, camForward).normalize();

    const muzzleWorld = weaponMuzzleLocal.clone().applyMatrix4(weaponMesh.matrixWorld);
    // 5락실: 산탄 여러 발이 같은 상대에 맞으면 한 메시지로 합쳐 보냄(받는 쪽 55ms 연사 제한에 1발만 들어가던 문제)
    const remoteHits = {};

    for (let p = 0; p < w.pellets; p++) {
      const spread = shotSpread(w);
      const sx = (Math.random() - 0.5) * spread;
      const sy = (Math.random() - 0.5) * spread;
      const dir = camForward.clone().addScaledVector(camRight, sx).addScaledVector(camUp, sy).normalize();
      playerRaycaster.set(camera.position, dir);
      playerRaycaster.far = w.range;

      const hits = playerRaycaster.intersectObjects(rayTargets, false);
      let endPoint = camera.position.clone().add(dir.clone().multiplyScalar(Math.min(w.range, 60)));

      if (hits.length > 0) {
        const hit = hits[0];
        endPoint = hit.point;
        const hitBot = hit.object.userData.bot;
        const hitRemote = hit.object.userData.remote;
        const isHead = hit.object.userData.part === "head";
        let dmg = Math.round(w.dmg * (isHead ? w.headMult : 1));
        if (w.id === "shotgun") {
          const dist = hit.distance;
          const distMult = dist <= 6 ? 1.1 : (dist <= 18 ? 0.85 : 0.55);   // 6m 안 15×7=105 한 방(6알 90은 안 됨), 6~18m 8알 다 맞아도 96
          dmg = Math.round(dmg * distMult);
        }
        if (hitBot && hitBot.alive) {
          damageBot(hitBot, dmg, "YOU", isHead && w.headMult > 1);
          if (w.freeze && isHead) {
            hitBot.freezeTimer = w.freeze;
            if (hitBot.mesh.iceCage) hitBot.mesh.iceCage.visible = true;
            window.FPS_AUDIO.freeze();
            spawnImpactSparks(hit.point, 0x7dd3fc, 12);
            spawnHitFlash(hit.point, 0x7dd3fc, 1.6, 0.16);
          } else {
            spawnBodyHit(hit.point, dir.clone().negate(), isHead && w.headMult > 1, w.freeze ? 0x7dd3fc : HIT_SPARK, hitBot.mesh.bodyColor);
            if (w.id === "fist") {
              window.FPS_AUDIO.fistHit();
              const push = new THREE.Vector3().subVectors(hitBot.pos, player.pos).setY(0).normalize();
              const px = hitBot.pos.x + push.x * 2.2;
              const pz = hitBot.pos.z + push.z * 2.2;
              if (canMoveTo(hitBot.pos.x, hitBot.pos.z, px, hitBot.pos.z, 0.5, hitBot.pos.y)) hitBot.pos.x = px;
              if (canMoveTo(hitBot.pos.x, hitBot.pos.z, hitBot.pos.x, pz, 0.5, hitBot.pos.y)) hitBot.pos.z = pz;
            }
          }
        } else if (hitRemote && hitRemote.alive) {
          if (w.id === "fist") window.FPS_AUDIO.fistHit();
          spawnBodyHit(hit.point, dir.clone().negate(), isHead && w.headMult > 1, w.freeze ? 0x7dd3fc : HIT_SPARK, hitRemote.mesh.bodyColor);
          hitRemote.myHitAt = performance.now();
          const agg = remoteHits[hitRemote.id] || (remoteHits[hitRemote.id] = { dmg: 0, isHead: false });
          agg.dmg += dmg;
          agg.isHead = agg.isHead || isHead;
        } else {
          if (w.id === "fist") window.FPS_AUDIO.fistHit();
          spawnTerrainImpact(hit.point, hit.face?.normal, hit.object.material?.color);
        }
      }

      if (!w.melee) {
        spawnTracer(muzzleWorld, endPoint, myTracerColor(w.color));
        if (p < 3) sendNetMessage({ type: "tracer", s: muzzleWorld.toArray(), e: endPoint.toArray(), color: myTracerColor(w.color), ...(p === 0 ? { w: w.id } : {}) });
      }
    }

    for (const [targetId, agg] of Object.entries(remoteHits)) {
      showPlayerHitFeedback(agg.dmg, agg.isHead);
      flashHitBody(remotePlayers[targetId]?.mesh, agg.isHead);
      sendNetMessage({ type: "hit", targetId, dmg: agg.dmg, attacker: "PLAYER", killerId: net.myId, isHead: agg.isHead });
    }

    updateHUD();
    if (w.id === "bow" && player.ammo.bow === 0) setTimeout(reloadWeapon, 90);
  }

  // Fixed-Size Ring-Buffer VFX Object Pools (Zero GC spikes & zero material leaks at 60FPS)
  const VFX_GEO = {
    bolt: (() => { const g = new THREE.CylinderGeometry(0.006, 0.003, 1, 6); g.rotateX(Math.PI / 2); return g; })(),
    spark: new THREE.BoxGeometry(0.012, 0.012, 0.22),
    smoke: new THREE.SphereGeometry(0.45, 7, 6),
    expCore: new THREE.SphereGeometry(0.55, 10, 8),
    expSphere: new THREE.SphereGeometry(0.75, 10, 8),
    expRing: new THREE.TorusGeometry(0.95, 0.12, 6, 16),
    grenade: new THREE.SphereGeometry(0.12, 14, 12),
    grenadeFuse: new THREE.CylinderGeometry(0.045, 0.05, 0.07, 10),
    grenadeSpoon: new THREE.BoxGeometry(0.025, 0.15, 0.04),
    slashArc: new THREE.RingGeometry(0.95, 1.58, 22, 1, -Math.PI * 0.55, Math.PI * 1.1),
    debris: new THREE.TetrahedronGeometry(0.055, 0),
    decal: new THREE.CircleGeometry(0.065, 10),
    // 5락실 12/5: 타격·폭발 효과 강화용
    fireball: new THREE.SphereGeometry(0.6, 14, 10),
    flash: new THREE.SphereGeometry(0.16, 10, 8),
    shock: new THREE.RingGeometry(0.86, 1.0, 48),
    scorch: new THREE.CircleGeometry(1, 28)
  };
  const VFX_MAT = {
    bolt: new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }),
    grenade: new THREE.MeshLambertMaterial({ color: 0x4a5338 }),
    grenadeFuse: new THREE.MeshLambertMaterial({ color: 0x3a3f45 })
  };

  const POOL_SIZES = { bolts: 48, tracers: 48, sparks: 192, smokes: 110, explosions: 8, grenades: 8, slashArcs: 12, debris: 110, decals: 40, fireballs: 36, flashes: 24, shocks: 6, scorches: 6 };
  const VFX_POOL = {
    bolts: [], boltCursor: 0,
    tracers: [], tracerCursor: 0,
    sparks: [], sparkCursor: 0,
    smokes: [], smokeCursor: 0,
    explosions: [], expCursor: 0,
    grenades: [], grenadeCursor: 0,
    slashArcs: [], slashCursor: 0,
    debris: [], debrisCursor: 0,
    decals: [], decalCursor: 0,
    fireballs: [], fireCursor: 0,
    flashes: [], flashCursor: 0,
    shocks: [], shockCursor: 0,
    scorches: [], scorchCursor: 0
  };
  const activeFx = [];   // 불덩이·타격 섬광·충격파·그을음 (공통 업데이트)
  let expLight = null, expLightLife = 0;
  // 정해진 색 단계로 불꽃 색을 바꿈: 흰빛 → 노랑 → 주황 → 검붉은 연기
  const FIRE_STOPS = [new THREE.Color(0xfff6c8), new THREE.Color(0xffd65e), new THREE.Color(0xff9a2e), new THREE.Color(0x9a4416), new THREE.Color(0x2a1a12)];
  function fireColor(t, out) {
    const x = Math.max(0, Math.min(0.999, t)) * (FIRE_STOPS.length - 1);
    const i = Math.floor(x);
    return out.copy(FIRE_STOPS[i]).lerp(FIRE_STOPS[i + 1], x - i);
  }

  function initVfxPools() {
    if (VFX_POOL.bolts.length > 0) return;

    for (let i = 0; i < POOL_SIZES.bolts; i++) {
      const mesh = new THREE.Mesh(VFX_GEO.bolt, VFX_MAT.bolt);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.bolts.push({ mesh, dir: new THREE.Vector3(), speed: 240, remaining: 0, active: false });
    }

    for (let i = 0; i < POOL_SIZES.tracers; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.25 });
      const line = new THREE.Mesh(VFX_GEO.bolt, mat);
      line.visible = false;
      vfxGroup.add(line);
      VFX_POOL.tracers.push({ line, life: 0, active: false });
    }

    for (let i = 0; i < POOL_SIZES.sparks; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xffffff });
      const mesh = new THREE.Mesh(VFX_GEO.spark, mat);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.sparks.push({ mesh, vel: new THREE.Vector3(), life: 0, active: false });
    }

    for (let i = 0; i < POOL_SIZES.smokes; i++) {
      const mat = new THREE.MeshStandardMaterial({ color: 0x64748b, transparent: true, opacity: 0.6, roughness: 1, depthWrite: false });
      const mesh = new THREE.Mesh(VFX_GEO.smoke, mat);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.smokes.push({ mesh, vel: new THREE.Vector3(), life: 0, maxLife: 1.25, active: false });
    }

    for (let i = 0; i < POOL_SIZES.explosions; i++) {
      const core = new THREE.Mesh(VFX_GEO.expCore, new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.95 }));
      const sphere = new THREE.Mesh(VFX_GEO.expSphere, new THREE.MeshBasicMaterial({ color: 0xf97316, transparent: true, opacity: 0.82 }));
      const ring = new THREE.Mesh(VFX_GEO.expRing, new THREE.MeshBasicMaterial({ color: 0xfde047, transparent: true, opacity: 0.9 }));
      ring.rotation.x = Math.PI / 2;
      core.visible = false;
      sphere.visible = false;
      ring.visible = false;
      vfxGroup.add(core, sphere, ring);
      VFX_POOL.explosions.push({ core, sphere, ring, life: 0, maxLife: 0.5, active: false });
    }

    for (let i = 0; i < POOL_SIZES.grenades; i++) {
      // 12/6 BK '유치한 느낌': 분홍 공 → 무광 올리브 세열 수류탄(몸통 + 신관 + 안전손잡이)
      const mesh = new THREE.Group();
      const body = new THREE.Mesh(VFX_GEO.grenade, VFX_MAT.grenade);
      body.scale.set(1, 1.18, 1);
      const fuse = new THREE.Mesh(VFX_GEO.grenadeFuse, VFX_MAT.grenadeFuse);
      fuse.position.y = 0.15;
      const spoon = new THREE.Mesh(VFX_GEO.grenadeSpoon, VFX_MAT.grenadeFuse);
      spoon.position.set(0.075, 0.08, 0); spoon.rotation.z = -0.3;
      mesh.add(body, fuse, spoon);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.grenades.push({ mesh, vel: new THREE.Vector3(), timer: 0, active: false });
    }

    for (let i = 0; i < POOL_SIZES.slashArcs; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0xfef08a, transparent: true, opacity: 0.9, side: THREE.DoubleSide, depthWrite: false });
      const mesh = new THREE.Mesh(VFX_GEO.slashArc, mat);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.slashArcs.push({ mesh, life: 0, maxLife: 0.22, startOp: 0.9, active: false });
    }

    for (let i = 0; i < POOL_SIZES.debris; i++) {
      const mat = new THREE.MeshLambertMaterial({ color: 0x94a3b8 });
      const mesh = new THREE.Mesh(VFX_GEO.debris, mat);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.debris.push({ mesh, vel: new THREE.Vector3(), rotVel: new THREE.Vector3(), life: 0, active: false });
    }

    // 탄피 전용(원통): 레일건 = 가는 황동, 샷건 = 굵은 빨간 껍데기
    for (let i = 0; i < 8; i++) {
      const mesh = new THREE.Mesh(CASING_GEO, new THREE.MeshLambertMaterial({ color: 0xd4a537 }));
      mesh.visible = false;
      vfxGroup.add(mesh);
      CASINGS.push({ mesh, vel: new THREE.Vector3(), rotVel: new THREE.Vector3(), life: 0, active: false, grav: 9 });
    }

    for (let i = 0; i < POOL_SIZES.decals; i++) {
      const mat = new THREE.MeshBasicMaterial({ color: 0x0f172a, transparent: true, opacity: 0.78, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
      const mesh = new THREE.Mesh(VFX_GEO.decal, mat);
      mesh.visible = false;
      vfxGroup.add(mesh);
      VFX_POOL.decals.push({ mesh, life: 0, active: false });
    }

    const addFx = (key, n, make) => { for (let i = 0; i < n; i++) { const mesh = make(); mesh.visible = false; vfxGroup.add(mesh); VFX_POOL[key].push({ mesh, kind: key, vel: new THREE.Vector3(), life: 0, maxLife: 1, s0: 1, s1: 1, op: 1, active: false }); } };
    addFx("fireballs", POOL_SIZES.fireballs, () => new THREE.Mesh(VFX_GEO.fireball, new THREE.MeshBasicMaterial({ color: 0xffc23a, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })));
    addFx("flashes", POOL_SIZES.flashes, () => new THREE.Mesh(VFX_GEO.flash, new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 1, blending: THREE.AdditiveBlending, depthWrite: false })));
    addFx("shocks", POOL_SIZES.shocks, () => { const m = new THREE.Mesh(VFX_GEO.shock, new THREE.MeshBasicMaterial({ color: 0xfff1d0, transparent: true, opacity: 0.7, side: THREE.DoubleSide, depthWrite: false })); m.rotation.x = -Math.PI / 2; return m; });
    addFx("scorches", POOL_SIZES.scorches, () => { const m = new THREE.Mesh(VFX_GEO.scorch, new THREE.MeshBasicMaterial({ color: 0x0b0b0d, transparent: true, opacity: 0.7, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -3 })); m.rotation.x = -Math.PI / 2; return m; });
    expLight = new THREE.PointLight(0xffa24a, 0, 24, 2);
    vfxGroup.add(expLight);
  }

  function resetVfxPools() {
    activeBolts.length = 0;
    activeTracers.length = 0;
    activeSparks.length = 0;
    activeSmokes.length = 0;
    activeExplosions.length = 0;
    activeGrenades.length = 0;
    activeSlashArcs.length = 0;
    activeDebris.length = 0;
    activeDecals.length = 0;
    CASINGS.forEach(c => { c.active = false; c.mesh.visible = false; });

    VFX_POOL.bolts.forEach(item => { item.active = false; item.mesh.visible = false; });
    VFX_POOL.tracers.forEach(item => { item.active = false; item.line.visible = false; });
    VFX_POOL.sparks.forEach(item => { item.active = false; item.mesh.visible = false; });
    VFX_POOL.smokes.forEach(item => { item.active = false; item.mesh.visible = false; });
    VFX_POOL.explosions.forEach(item => {
      item.active = false;
      item.core.visible = false;
      item.sphere.visible = false;
      item.ring.visible = false;
    });
    VFX_POOL.grenades.forEach(item => { item.active = false; item.mesh.visible = false; });
    VFX_POOL.slashArcs.forEach(item => { item.active = false; item.mesh.visible = false; });
    VFX_POOL.debris.forEach(item => { item.active = false; item.mesh.visible = false; });
    VFX_POOL.decals.forEach(item => { item.active = false; item.mesh.visible = false; });
    activeFx.length = 0;
    ["fireballs", "flashes", "shocks", "scorches"].forEach(k => VFX_POOL[k].forEach(item => { item.active = false; item.mesh.visible = false; }));
    if (expLight) expLight.intensity = 0;
    expLightLife = 0;
  }

  function takeFx(key, cursorKey) {
    const it = VFX_POOL[key][VFX_POOL[cursorKey]];
    VFX_POOL[cursorKey] = (VFX_POOL[cursorKey] + 1) % POOL_SIZES[key];
    if (!it.active) { it.active = true; activeFx.push(it); }
    it.mesh.visible = true;
    return it;
  }

  // 맞은 자리에 잠깐 번쩍이는 빛 (사람: 팀 색 에너지, 벽: 흰 불꽃)
  function spawnHitFlash(pos, color, size = 1, life = 0.09) {
    const f = takeFx("flashes", "flashCursor");
    f.mesh.position.copy(pos);
    f.mesh.material.color.setHex(color);
    f.s0 = 0.6 * size; f.s1 = 2.2 * size; f.op = 1;
    f.life = life; f.maxLife = life;
    f.mesh.scale.setScalar(f.s0);
  }

  // 사람·봇이 총알에 맞았을 때: 에너지 섬광 + 불꽃 튐 + 옅은 빛 안개 (피 표현 없음)
  // 5락실 12/6 BK '맞을 때 효과, 다른 게임과 똑같지 않게, 피 같은 것 없이':
  // 우리 캐릭터는 마네킹이라 맞으면 몸 색 조각이 깨져 튀고(바닥에 튕김), 몸 전체가 팀색으로 잠깐 빛남(assets.js playHit).
  // 불꽃은 빨강이 아닌 흰 주황(피처럼 안 보이게), 머리는 금색.
  const HIT_SPARK = 0xffd9a0;
  const _chipW = new THREE.Color(0xffffff);
  function spawnChips(pos, dirFrom, bodyHex, n, isHead) {
    const d = dirFrom ? dirFrom.clone().setY(0).normalize() : new THREE.Vector3(0, 0, 0);
    for (let i = 0; i < n; i++) {
      const db = VFX_POOL.debris[VFX_POOL.debrisCursor];
      VFX_POOL.debrisCursor = (VFX_POOL.debrisCursor + 1) % POOL_SIZES.debris;
      // 몸 색을 밝게 섞은 조각(밝은 바닥에서도 검은 점처럼 안 보이게), 머리는 절반 금색
      if (isHead && i % 2 === 0) db.mesh.material.color.setHex(0xfde047);
      else db.mesh.material.color.setHex(bodyHex ?? 0x9ca3af).lerp(_chipW, 0.35);
      db.mesh.position.copy(pos);
      const k = isHead ? 1.6 : 1.35;
      db.mesh.scale.set((1.1 + Math.random() * 0.8) * k, (0.28 + Math.random() * 0.2) * k, (0.9 + Math.random() * 0.7) * k);   // 납작한 조각
      db.vel.set(d.x * (2.2 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.2, 1.8 + Math.random() * 3.0, d.z * (2.2 + Math.random() * 2.5) + (Math.random() - 0.5) * 3.2);
      db.rotVel.set((Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26, (Math.random() - 0.5) * 26);
      db.life = 0.6 + Math.random() * 0.35;
      db.mesh.visible = true;
      if (!db.active) { db.active = true; activeDebris.push(db); }
    }
  }
  // 탄피: 총 오른쪽 위에서 오른쪽·위로 튀어 바닥에 튕김(레일건 = 긴 황동, 샷건 = 빨간 껍데기)
  const CASINGS = [], CASING_GEO = new THREE.CylinderGeometry(1, 1, 1, 10);
  let casingCursor = 0;
  const _csP = new THREE.Vector3(), _csR = new THREE.Vector3(), _csU = new THREE.Vector3();
  function spawnCasing(kind) {
    if (!weaponMesh || !camera) return;
    // 화면 기준 자리(오른쪽 아래, 0.45m 앞): 총 반동으로 총이 카메라 가까이 밀려 있어도 탄피는 늘 화면 안에서 나옴
    camera.updateMatrixWorld(true);
    _csP.set(0.12, -0.07, -0.45).applyMatrix4(camera.matrixWorld);
    _csR.set(1, 0, 0).applyQuaternion(camera.quaternion);
    _csU.set(0, 1, 0).applyQuaternion(camera.quaternion);
    const db = CASINGS[casingCursor];
    if (!db) return;
    casingCursor = (casingCursor + 1) % CASINGS.length;
    db.mesh.material.color.setHex(kind === "shell" ? 0xb91c1c : 0xd4a537);
    db.mesh.position.copy(_csP);
    if (kind === "shell") db.mesh.scale.set(0.011, 0.066, 0.011); else db.mesh.scale.set(0.0065, 0.075, 0.0065);
    db.mesh.quaternion.copy(camera.quaternion); db.mesh.rotateZ(Math.PI / 2);   // 옆으로 누운 채 튀어나옴
    db.vel.copy(_csR).multiplyScalar(0.9 + Math.random() * 0.4).addScaledVector(_csU, 2.3 + Math.random() * 0.4);   // 화면 안에서 위로 솟았다 오른쪽으로 떨어짐
    db.vel.x += player.vel.x; db.vel.z += player.vel.z;
    db.rotVel.set(8 + Math.random() * 10, (Math.random() - 0.5) * 6, 14 + Math.random() * 10);
    db.life = 1.3;
    db.mesh.visible = true;
    if (!db.active) { db.active = true; activeDebris.push(db); }
    window.FPS_AUDIO.casing?.(kind, 0.5);
  }

  // 총알이 아닌 피해(AI끼리, 다른 사람이 맞힌 상대, 수류탄): 가슴 높이에서 조각만
  const _chipP = new THREE.Vector3(), _chipD = new THREE.Vector3();
  function chipsAtChest(who, fromPos, n = 4) {
    if (!who || !who.mesh || !who.pos) return;
    _chipP.set(who.pos.x, who.pos.y + 1.25, who.pos.z);
    if (fromPos) _chipD.subVectors(who.pos, fromPos); else _chipD.set(Math.random() - 0.5, 0, Math.random() - 0.5);
    spawnChips(_chipP, _chipD, who.mesh.bodyColor, n, false);
  }

  function spawnBodyHit(pos, dirFrom, isHead, color = HIT_SPARK, bodyHex) {
    spawnChips(pos, dirFrom, bodyHex, isHead ? 9 : 6, isHead);
    spawnHitFlash(pos, isHead ? 0xfff1a8 : color, isHead ? 1.7 : 1.1, isHead ? 0.14 : 0.1);
    spawnImpactSparks(pos, isHead ? 0xfde047 : color, isHead ? 16 : 10, dirFrom, 1.25);
    spawnImpactSparks(pos, 0xffffff, isHead ? 6 : 3, dirFrom, 1.6);
    spawnSmokeEx(pos, 2, { color, scale: 0.22, life: 0.35, rise: 0.6, spread: 0.9, grow: 1.6, op: 0.45 });
    if (isHead) {
      const r = takeFx("shocks", "shockCursor");
      r.mesh.position.copy(pos);
      r.mesh.quaternion.copy(camera.quaternion);
      r.mesh.material.color.setHex(0xfde047);
      r.s0 = 0.12; r.s1 = 0.75; r.op = 0.9; r.life = r.maxLife = 0.18;
      r.mesh.scale.setScalar(r.s0);
    }
  }

  let fragArcLine = null;
  const FRAG_ARC_STEPS = 22;

  function initFragArc() {
    if (fragArcLine) return;
    const pts = [];
    for (let i = 0; i < FRAG_ARC_STEPS; i++) pts.push(new THREE.Vector3());
    const geo = new THREE.BufferGeometry().setFromPoints(pts);
    const mat = new THREE.LineDashedMaterial({ color: 0xfb4966, dashSize: 0.4, gapSize: 0.25, transparent: true, opacity: 0.85 });
    fragArcLine = new THREE.Line(geo, mat);
    fragArcLine.visible = false;
    vfxGroup.add(fragArcLine);
  }

  function updateFragArc() {
    if (!fragArcLine) initFragArc();
    const w = currentWeapon();
    const show = inMatch && !matchPaused && roundActive && player.alive && w && w.grenade && (player.ammo.frag > 0);
    fragArcLine.visible = !!show;
    if (!show) return;

    const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
    const startPos = camera.position.clone().addScaledVector(dir, 0.8);
    const vel = dir.multiplyScalar(21);
    vel.y += 4.5;

    const posAttr = fragArcLine.geometry.attributes.position;
    const p = startPos.clone();
    const v = vel.clone();
    const stepDt = 0.055;
    for (let i = 0; i < FRAG_ARC_STEPS; i++) {
      posAttr.setXYZ(i, p.x, p.y, p.z);
      v.y -= 18 * stepDt;
      p.addScaledVector(v, stepDt);
      if (p.y < 0.15) p.y = 0.15;
    }
    posAttr.needsUpdate = true;
    fragArcLine.computeLineDistances();
  }

  function throwGrenade() {
    const dir = new THREE.Vector3(0, 0, -1).applyEuler(camera.rotation).normalize();
    const slot = VFX_POOL.grenades[VFX_POOL.grenadeCursor];
    VFX_POOL.grenadeCursor = (VFX_POOL.grenadeCursor + 1) % POOL_SIZES.grenades;
    slot.mesh.position.copy(camera.position).addScaledVector(dir, 0.8);
    slot.mesh.rotation.set(0, 0, 0);
    slot.mesh.visible = true;
    slot.vel.copy(dir).multiplyScalar(21);
    slot.vel.y += 4.5;
    slot.timer = 1.25;
    if (!slot.active) {
      slot.active = true;
      activeGrenades.push(slot);
    }
  }

  function spawnKatanaSlash() {
    const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
    const colors = [0xffffff, 0xfef08a, 0x38bdf8];
    const opacities = [0.92, 0.72, 0.48];
    const maxLives = [0.16, 0.24, 0.32];
    for (let i = 0; i < 3; i++) {
      const sa = VFX_POOL.slashArcs[VFX_POOL.slashCursor];
      VFX_POOL.slashCursor = (VFX_POOL.slashCursor + 1) % POOL_SIZES.slashArcs;
      sa.mesh.position.copy(camera.position).addScaledVector(fwd, 1.45 - i * 0.16);
      sa.mesh.quaternion.copy(camera.quaternion);
      sa.mesh.rotateY(Math.PI * 0.5);
      sa.mesh.rotateX(0.18);
      sa.mesh.rotateZ(-0.22 + i * 0.14);
      sa.mesh.scale.setScalar(1.05 + i * 0.14);
      sa.mesh.material.color.setHex(colors[i]);
      sa.mesh.material.opacity = opacities[i];
      sa.startOp = opacities[i];
      sa.life = maxLives[i];
      sa.maxLife = maxLives[i];
      sa.mesh.visible = true;
      if (!sa.active) {
        sa.active = true;
        activeSlashArcs.push(sa);
      }
    }
  }

  const _tmpTracerDir = new THREE.Vector3();
  function spawnTracer(start, end, color) {
    _tmpTracerDir.subVectors(end, start);
    const totalDist = _tmpTracerDir.length();
    if (totalDist < 0.3) return;
    _tmpTracerDir.divideScalar(totalDist);

    const boltLen = Math.min(2.4, totalDist * 0.45);
    const bolt = VFX_POOL.bolts[VFX_POOL.boltCursor];
    VFX_POOL.boltCursor = (VFX_POOL.boltCursor + 1) % POOL_SIZES.bolts;
    bolt.mesh.scale.set(1, 1, boltLen);
    bolt.mesh.position.copy(start);
    bolt.mesh.lookAt(end);
    bolt.mesh.visible = true;
    bolt.dir.copy(_tmpTracerDir);
    bolt.speed = 240;
    bolt.remaining = totalDist;
    if (!bolt.active) {
      bolt.active = true;
      activeBolts.push(bolt);
    }

    const trail = VFX_POOL.tracers[VFX_POOL.tracerCursor];
    VFX_POOL.tracerCursor = (VFX_POOL.tracerCursor + 1) % POOL_SIZES.tracers;
    trail.line.material.color.setHex(color);
    trail.line.material.opacity = 0.28;
    trail.line.scale.set(0.6, 0.6, totalDist);
    trail.line.position.copy(start).lerp(end, 0.5);
    trail.line.lookAt(end);
    trail.line.visible = true;
    trail.life = 0.07;
    if (!trail.active) {
      trail.active = true;
      activeTracers.push(trail);
    }
  }

  function spawnSmoke(pos, count = 4, scale = 1.0, color = 0x64748b) {
    for (let i = 0; i < count; i++) {
      const sm = VFX_POOL.smokes[VFX_POOL.smokeCursor];
      VFX_POOL.smokeCursor = (VFX_POOL.smokeCursor + 1) % POOL_SIZES.smokes;
      sm.mesh.material.color.setHex(color);
      sm.mesh.material.opacity = 0.6;
      sm.mesh.scale.setScalar(scale);
      sm.mesh.position.set(
        pos.x + (Math.random() - 0.5) * 0.8,
        pos.y + Math.random() * 0.5,
        pos.z + (Math.random() - 0.5) * 0.8
      );
      sm.mesh.visible = true;
      sm.vel.set((Math.random() - 0.5) * 1.6, 1.4 + Math.random() * 1.4, (Math.random() - 0.5) * 1.6);
      sm.life = 0.85 + Math.random() * 0.4;
      sm.maxLife = 1.25;
      sm.grow = 1.4; sm.op = 0.55; sm.drag = 0;
      if (!sm.active) {
        sm.active = true;
        activeSmokes.push(sm);
      }
    }
  }

  // 크기·수명·색을 정할 수 있는 연기 (폭발 연기, 흙먼지, 타격 안개)
  function spawnSmokeEx(pos, count, o = {}) {
    for (let i = 0; i < count; i++) {
      const sm = VFX_POOL.smokes[VFX_POOL.smokeCursor];
      VFX_POOL.smokeCursor = (VFX_POOL.smokeCursor + 1) % POOL_SIZES.smokes;
      const sc = (o.scale || 1) * (0.75 + Math.random() * 0.5);
      sm.mesh.material.color.setHex(o.color != null ? o.color : 0x3f4650);
      sm.mesh.scale.setScalar(sc);
      const sp = o.spread != null ? o.spread : 1;
      const a = Math.random() * Math.PI * 2, r = Math.random() * (o.radius || 0.3);
      sm.mesh.position.set(pos.x + Math.cos(a) * r, pos.y + (o.yoff || 0) + Math.random() * (o.yJit || 0.2), pos.z + Math.sin(a) * r);
      if (o.ring) sm.vel.set(Math.cos(a) * o.ring * (0.7 + Math.random() * 0.6), 0.2 + Math.random() * 0.4, Math.sin(a) * o.ring * (0.7 + Math.random() * 0.6));
      else sm.vel.set((Math.random() - 0.5) * 2 * sp, (o.rise != null ? o.rise : 1.6) * (0.6 + Math.random() * 0.8), (Math.random() - 0.5) * 2 * sp);
      sm.maxLife = (o.life || 1.25) * (0.8 + Math.random() * 0.4);
      sm.life = sm.maxLife;
      sm.grow = o.grow != null ? o.grow : 1.4;
      sm.op = o.op != null ? o.op : 0.55;
      sm.drag = o.drag || 0;
      sm.mesh.material.opacity = sm.op;
      sm.mesh.visible = true;
      if (!sm.active) { sm.active = true; activeSmokes.push(sm); }
    }
  }

  function spawnTerrainImpact(pos, normal, surfaceColor) {
    const n = normal ? normal.clone().normalize() : new THREE.Vector3(0, 1, 0);
    const colHex = surfaceColor ? surfaceColor.getHex() : 0x94a3b8;

    // 5 tumbling physical 3D debris fragments bursting along surface normal
    for (let i = 0; i < 5; i++) {
      const db = VFX_POOL.debris[VFX_POOL.debrisCursor];
      VFX_POOL.debrisCursor = (VFX_POOL.debrisCursor + 1) % POOL_SIZES.debris;
      db.mesh.material.color.setHex(colHex);
      db.mesh.position.copy(pos).addScaledVector(n, 0.04);
      db.mesh.scale.set(0.6 + Math.random() * 0.8, 0.5 + Math.random() * 0.7, 0.6 + Math.random() * 0.8);
      db.vel.set(
        n.x * (3.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 4.5,
        n.y * 3.5 + Math.random() * 4.0 + 1.2,
        n.z * (3.5 + Math.random() * 3.5) + (Math.random() - 0.5) * 4.5
      );
      db.rotVel.set((Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22, (Math.random() - 0.5) * 22);
      db.life = 0.45 + Math.random() * 0.25;
      db.mesh.visible = true;
      if (!db.active) {
        db.active = true;
        activeDebris.push(db);
      }
    }

    // Bullet-hole / scorch mark flush on the surface
    const dc = VFX_POOL.decals[VFX_POOL.decalCursor];
    VFX_POOL.decalCursor = (VFX_POOL.decalCursor + 1) % POOL_SIZES.decals;
    dc.mesh.position.copy(pos).addScaledVector(n, 0.014);
    dc.mesh.lookAt(pos.x + n.x, pos.y + n.y, pos.z + n.z);
    dc.mesh.material.opacity = 0.78;
    dc.life = 5.0;
    dc.mesh.visible = true;
    if (!dc.active) {
      dc.active = true;
      activeDecals.push(dc);
    }

    spawnImpactSparks(pos, 0xfef08a, 7, n, 1.0);
    spawnHitFlash(pos.clone().addScaledVector(n, 0.05), 0xfff3c4, 0.7, 0.06);
    // 맞은 면의 색을 띤 흙먼지가 면 바깥으로 퍼짐
    const dust = new THREE.Color(colHex).lerp(new THREE.Color(0xd6d3d1), 0.45).getHex();
    const dp = pos.clone().addScaledVector(n, 0.12);
    for (let i = 0; i < 2; i++) {
      spawnSmokeEx(dp, 1, { color: dust, scale: 0.2, life: 0.7, rise: 0.4, spread: 0.5, grow: 1.1, op: 0.5, drag: 2.5 });
      const sm = VFX_POOL.smokes[(VFX_POOL.smokeCursor + POOL_SIZES.smokes - 1) % POOL_SIZES.smokes];
      sm.vel.addScaledVector(n, 1.6 + Math.random());
    }
  }

  function spawnImpactSparks(pos, color, count = 6, bias = null, speed = 1, lifeMul = 1, grav = 18) {
    for (let i = 0; i < count; i++) {
      const sp = VFX_POOL.sparks[VFX_POOL.sparkCursor];
      VFX_POOL.sparkCursor = (VFX_POOL.sparkCursor + 1) % POOL_SIZES.sparks;
      sp.mesh.material.color.setHex(color);
      sp.mesh.position.copy(pos);
      sp.vel.set((Math.random() - 0.5) * 11, Math.random() * 5 + 1.5, (Math.random() - 0.5) * 11);
      if (bias) sp.vel.addScaledVector(bias, 6);
      sp.vel.multiplyScalar(speed);
      sp.g = grav;
      sp.mesh.lookAt(pos.x + sp.vel.x, pos.y + sp.vel.y, pos.z + sp.vel.z);
      sp.mesh.visible = true;
      sp.life = (0.12 + Math.random() * 0.08) * lifeMul;
      if (!sp.active) {
        sp.active = true;
        activeSparks.push(sp);
      }
    }
  }

  // 5락실 12/5 BK: 수류탄 폭발을 더 사실적으로 — 섬광(빛) → 불덩이가 부풀며 식음 → 검은 연기 기둥 + 바닥 먼지 고리
  // → 충격파 고리 → 파편·불티 → 바닥 그을음. 가까울수록 화면이 더 흔들리고 번쩍임.
  function spawnExplosion(pos) {
    const ex = VFX_POOL.explosions[VFX_POOL.expCursor];
    VFX_POOL.expCursor = (VFX_POOL.expCursor + 1) % POOL_SIZES.explosions;
    ex.core.position.copy(pos);
    ex.core.scale.setScalar(1.4);
    ex.core.material.opacity = 1;
    ex.core.visible = true;
    ex.sphere.visible = false;
    ex.ring.visible = false;
    ex.life = 0.16;
    ex.maxLife = 0.16;
    if (!ex.active) { ex.active = true; activeExplosions.push(ex); }

    if (expLight) { expLight.position.set(pos.x, pos.y + 1.2, pos.z); expLight.intensity = 14; expLightLife = 0.42; }

    const c = new THREE.Color();
    for (let i = 0; i < 11; i++) {
      const f = takeFx("fireballs", "fireCursor");
      const a = Math.random() * Math.PI * 2, r = Math.random() * 0.9;
      f.mesh.position.set(pos.x + Math.cos(a) * r, pos.y + 0.2 + Math.random() * 0.7, pos.z + Math.sin(a) * r);
      f.vel.set(Math.cos(a) * (1 + Math.random() * 2.2), 1.6 + Math.random() * 2.6, Math.sin(a) * (1 + Math.random() * 2.2));
      f.s0 = 0.6 + Math.random() * 0.4; f.s1 = 2.6 + Math.random() * 1.6;
      f.life = f.maxLife = 0.5 + Math.random() * 0.4;
      f.op = 1;
      f.mesh.scale.setScalar(f.s0);
      f.mesh.material.color.copy(fireColor(0, c));
    }
    const sw = takeFx("shocks", "shockCursor");
    sw.mesh.position.set(pos.x, Math.max(0.06, pos.y - 0.12), pos.z);
    sw.mesh.rotation.set(-Math.PI / 2, 0, 0);
    sw.mesh.material.color.setHex(0xfff1d0);
    sw.s0 = 0.4; sw.s1 = 9.5; sw.op = 0.75; sw.life = sw.maxLife = 0.38;
    sw.mesh.scale.setScalar(sw.s0);
    if (pos.y < 1.2) {
      const sc = takeFx("scorches", "scorchCursor");
      sc.mesh.position.set(pos.x, 0.025, pos.z);
      sc.mesh.rotation.set(-Math.PI / 2, 0, Math.random() * 6);
      sc.s0 = sc.s1 = 1.9 + Math.random() * 0.5; sc.op = 0.72; sc.life = sc.maxLife = 9;
      sc.mesh.scale.setScalar(sc.s0);
    }
    // 검은 연기 기둥(오래 남음) + 바닥을 따라 퍼지는 먼지 고리
    spawnSmokeEx(pos, 14, { color: 0x2b2f36, scale: 1.0, life: 2.6, rise: 2.4, spread: 1.4, grow: 1.5, op: 0.62, radius: 0.8, yoff: 0.4, drag: 0.7 });
    spawnSmokeEx(new THREE.Vector3(pos.x, 0.25, pos.z), 10, { color: 0x8a8178, scale: 0.55, life: 1.4, ring: 7, grow: 1.6, op: 0.5, drag: 2.2 });
    // 파편(검게 탄 조각) + 오래 나는 불티
    for (let i = 0; i < 16; i++) {
      const db = VFX_POOL.debris[VFX_POOL.debrisCursor];
      VFX_POOL.debrisCursor = (VFX_POOL.debrisCursor + 1) % POOL_SIZES.debris;
      db.mesh.material.color.setHex(Math.random() < 0.5 ? 0x1f2328 : 0x4b4f55);
      db.mesh.position.copy(pos);
      db.mesh.scale.setScalar(1 + Math.random() * 1.6);
      const a = Math.random() * Math.PI * 2;
      db.vel.set(Math.cos(a) * (5 + Math.random() * 7), 5 + Math.random() * 8, Math.sin(a) * (5 + Math.random() * 7));
      db.rotVel.set((Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24, (Math.random() - 0.5) * 24);
      db.life = 0.9 + Math.random() * 0.7;
      db.mesh.visible = true;
      if (!db.active) { db.active = true; activeDebris.push(db); }
    }
    spawnImpactSparks(pos, 0xffb347, 26, null, 1.7, 3.2, 9);
    spawnImpactSparks(pos, 0xfff1c1, 10, null, 2.2, 1.4, 12);

    const d = camera ? camera.position.distanceTo(pos) : 99;
    camShake = Math.max(camShake, 0.5 * Math.max(0.15, 1 - d / 26));
    if (d < 14) {
      let fl = document.getElementById("nd-boom-flash");
      if (!fl) { fl = document.createElement("div"); fl.id = "nd-boom-flash"; document.getElementById("hud")?.appendChild(fl); }
      fl.style.setProperty("--o", String(Math.min(0.55, 0.65 * (1 - d / 14)).toFixed(2)));
      fl.classList.remove("go"); void fl.offsetWidth; fl.classList.add("go");
    }
  }

  // 5락실 12/5 BK: 총마다 다른 조준점 + 지금 탄 퍼짐만큼 벌어짐(정밀조준·연사 반동 반영)
  const XH_TYPE = { pulse: "rifle", ak47: "rifle", m4: "rifle", uzi: "smg", shotgun: "shotgun", sniper: "sniper", pistol: "pistol", revolver: "revolver", bow: "bow", icegun: "ice", katana: "melee", fist: "melee", frag: "frag" };
  let xhLastType = "", xhLastGap = -1, xhHitUntil = 0;
  function updateCrosshair() {
    const el = document.getElementById("crosshair");
    const w = currentWeapon();
    if (!el || !w) return;
    const type = XH_TYPE[w.id] || "rifle";
    if (type !== xhLastType) {
      el.classList.remove("xh-" + xhLastType);
      el.classList.add("xh-" + type);
      xhLastType = type;
    }
    let gap;
    if (w.melee) {
      gap = 6;
      // 근접: 닿는 거리 안에 상대가 있으면 괄호가 진해짐
      const fwd = new THREE.Vector3(0, 0, -1).applyQuaternion(camera.quaternion);
      const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
      const tgts = bots.filter(b => b.alive && b.team !== myTeam).concat(Object.values(remotePlayers).filter(rp => rp.alive && rp.team !== myTeam));
      let inRange = false;
      for (const t of tgts) {
        const to = new THREE.Vector3(t.pos.x, t.pos.y + 1.1, t.pos.z).sub(camera.position);
        const d = to.length();
        if (d < w.range + 0.4 && to.normalize().dot(fwd) > 0.86) { inRange = true; break; }
      }
      el.classList.toggle("xh-inrange", inRange);
    } else {
      const spread = shotSpread(w);
      const px = (spread / 2) / Math.tan(THREE.MathUtils.degToRad(camera.fov) / 2) * (window.innerHeight / 2);
      const base = { rifle: 4, smg: 6, shotgun: 6, sniper: 3, pistol: 4, revolver: 5, bow: 2, ice: 4, frag: 6 }[type] || 4;
      gap = Math.min(70, base + px);
    }
    if (Math.abs(gap - xhLastGap) > 0.4) {
      el.style.setProperty("--g", gap.toFixed(1) + "px");
      xhLastGap = gap;
    }
    el.classList.toggle("xh-hit", performance.now() < xhHitUntil);
  }

  let hitMarkTimer = 0, dmgPopSeq = 0, hitStreakN = 0, hitStreakAt = 0;
  // 시험용 소리 기록(#nddebug 에서만): 어떤 소리를 언제 냈는지
  const sfxLog = k => { if (window.__nd) (window.__nd.sfx || (window.__nd.sfx = [])).push([k, Math.round(performance.now())]); };
  function showPlayerHitFeedback(dmg, isHead) {
    xhHitUntil = performance.now() + 200;
    if (matchStat.pending) { matchStat.hits++; matchStat.pending = false; }
    if (isHead) matchStat.heads++;
    { const nowH = performance.now(); hitStreakN = nowH - hitStreakAt < 900 ? hitStreakN + 1 : 0; hitStreakAt = nowH; }   // 3라운드: 0.9초 안에 이어 맞히면 음이 살짝 오름
    window.FPS_AUDIO.hit(isHead, hitStreakN);
    // 2라운드: 맞힘 표시 0.18초(머리는 금색·더 큼·가운데 마름모), 연사 중에도 매 발 다시 튐
    const hm = document.getElementById("hitmarker");
    hm.classList.toggle("crit", isHead);
    hm.classList.remove("show"); void hm.offsetWidth; hm.classList.add("show");
    clearTimeout(hitMarkTimer);
    hitMarkTimer = setTimeout(() => hm.classList.remove("show"), isHead ? 220 : 180);

    // 피해 숫자: 조준점 오른쪽 위에서 한 발마다 자리를 조금씩 바꿔 겹치지 않게
    const pop = document.createElement("div");
    pop.className = `dmg-pop ${isHead ? "crit" : ""}`;
    pop.textContent = isHead ? `${dmg}!` : `${dmg}`;
    dmgPopSeq = (dmgPopSeq + 1) % 4;
    pop.style.setProperty("--dx", (dmgPopSeq * 16 - 8) + "px");
    pop.style.setProperty("--dy", (-(dmgPopSeq % 2) * 12) + "px");
    document.getElementById("floating-dmg-layer").appendChild(pop);
    setTimeout(() => pop.remove(), 800);
  }

  function damageBot(bot, dmg, attackerName, isHead) {
    if (!bot.alive) return;
    if (bot.freezeTimer > 0) {
      // Frozen target takes randomized <= 50% damage (20% ~ 50% ice armor reduction)
      dmg = Math.max(1, Math.round(dmg * (0.20 + Math.random() * 0.30)));
    }
    bot.hp -= dmg;
    bot.hitFlinch = 1.0;
    bot.mesh.playHit?.();
    if (attackerName === "YOU") flashHitBody(bot.mesh, isHead);

    if (attackerName === "YOU") {
      showPlayerHitFeedback(dmg, isHead);
    }

    if (bot.hp <= 0) {
      bot.hp = 0;
      bot.alive = false;
      // 12/6: 쓰러지는 동작을 1.6초 보여 준 뒤 사라짐(동작 없는 모델은 바로 사라짐)
      if (bot.mesh.playDeath?.()) bot.dyingT = 1.6;
      else bot.mesh.group.visible = false;
      addKillFeed(attackerName, bot.name, bot.team === "enemy");
      if (attackerName === "YOU") {
        showElimBanner(bot.name, isHead);
        recordMissionProgress("kill");
        if (isHead) recordMissionProgress("head");
      }
      checkRoundEnd();
    }
  }

  // 12/11: 소리 위치 — 내 화면 기준 좌우(-1~1)와 거리
  const _sndV = new THREE.Vector3(), _sndR = new THREE.Vector3();
  function soundPan(pos) {
    _sndV.set(pos.x - camera.position.x, 0, pos.z - camera.position.z);
    const d = _sndV.length() || 1;
    _sndR.set(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
    return Math.max(-1, Math.min(1, _sndV.dot(_sndR) / d));
  }
  function myTeamNow() { return (net.roster.find(r => r.id === net.myId)?.team) || "ally"; }
  function stepSoundAt(pos) {
    const d = camera.position.distanceTo(pos);
    if (d > 20) return;
    window.FPS_AUDIO.stepAt?.(Math.max(1, d), soundPan(pos) * Math.min(1, d / 3));
  }
  // 총알 선(s→e)이 내 머리 2.2m 안을 지나가면 '피융' 소리
  const _nmA = new THREE.Vector3(), _nmB = new THREE.Vector3();
  function nearMissCheck(s, e) {
    if (!player.alive) return;
    _nmA.subVectors(e, s); const L2 = _nmA.lengthSq(); if (L2 < 1) return;
    _nmB.subVectors(camera.position, s);
    const t = Math.max(0, Math.min(1, _nmB.dot(_nmA) / L2));
    if (t < 0.15) return;   // 쏜 사람 바로 옆이면(내가 쏜 사람 근처) 빼기
    const p = s.clone().addScaledVector(_nmA, t), d = p.distanceTo(camera.position);
    if (d > 2.2) return;
    window.FPS_AUDIO.whiz?.(soundPan(p), 1 - d / 2.2);
  }

  function showDirectionalHit(fromPos) {
    if (!fromPos) return;
    const dx = fromPos.x - player.pos.x;
    const dz = fromPos.z - player.pos.z;
    const worldAngle = Math.atan2(-dx, -dz);
    let diff = worldAngle - player.yaw;
    while (diff > Math.PI) diff -= Math.PI * 2;
    while (diff < -Math.PI) diff += Math.PI * 2;
    let id = null;
    if (Math.abs(diff) > Math.PI * 0.65) id = "hit-dir-back";
    else if (diff > 0.35) id = "hit-dir-left";
    else if (diff < -0.35) id = "hit-dir-right";
    if (!id) return;
    const el = document.getElementById(id);
    if (!el) return;
    el.classList.add("active");
    setTimeout(() => el.classList.remove("active"), 220);
  }

  function damagePlayer(dmg, attackerName, killerId = null, isHead = false, fromPos = null) {
    if (!player.alive || !roundActive) return;
    player.hp = Math.max(0, player.hp - dmg);
    postFlash = Math.min(1, postFlash + 0.6);
    const vig = document.getElementById("damage-vignette");
    vig.classList.add("hit");
    setTimeout(() => vig.classList.remove("hit"), 160);
    if (fromPos) showDirectionalHit(fromPos);
    updateHUD();

    if (player.hp <= 0) {
      player.alive = false;
      addKillFeed(attackerName, "YOU", false);
      if (killerId) {
        const myName = net.roster.find(r => r.id === net.myId)?.name || "OPPONENT";
        sendNetMessage({ type: "kill", killerId, victimName: myName, isHead });
      }
      // 5락실: 라운드가 끝나면 상태 전송이 멈추므로, 쓰러졌다는 상태를 먼저 바로 보냄
      lastNetSent = 0;
      broadcastMyState();
      checkRoundEnd();
    }
  }

  function isOnlineMatch() { return net.roster.length > 1; }

  // 5락실: 친구 방은 방장이 라운드 끝·점수를 정하고 모두에게 알림(각자 판정하다 어긋나 멈추던 문제)
  function applyRoundResult(blueWon, aw, ew, nextRound) {
    const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
    roundEnding = true;
    roundActive = false;
    allyWins = aw;
    enemyWins = ew;
    const iWon = myTeam === "enemy" ? !blueWon : blueWon;
    if (iWon) window.FPS_AUDIO.roundWin(); else { sfxLog("lose"); window.FPS_AUDIO.roundLose?.(); }   // 3라운드: 진 쪽은 내려가는 2음
    updateHUD();
    if (ladder) { ladderRoundEnd(iWon); return; }
    showBanner(blueWon ? "블루 팀" : "레드 팀", iWon ? "라운드 승리!" : "라운드 패배");
    setTimeout(() => {
      if (!inMatch) return;
      if (allyWins >= 5 || enemyWins >= 5) endMatch(myTeam === "enemy" ? enemyWins >= 5 : allyWins >= 5);
      else { roundNum = nextRound; startRound(); }
    }, 2200);
  }

  function checkRoundEnd(timeExpired = false) {
    if (roundEnding) return;
    if (isOnlineMatch() && !net.isHost) return;
    const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
    const remoteAllies = Object.values(remotePlayers).filter(rp => rp.team === "ally" && rp.alive).length;
    const remoteEnemies = Object.values(remotePlayers).filter(rp => rp.team === "enemy" && rp.alive).length;
    const alliesAlive = (player.alive && myTeam === "ally" ? 1 : 0) + remoteAllies + bots.filter(b => b.team === "ally" && b.alive).length;
    const enemiesAlive = (player.alive && myTeam === "enemy" ? 1 : 0) + remoteEnemies + bots.filter(b => b.team === "enemy" && b.alive).length;

    if (enemiesAlive === 0 || alliesAlive === 0 || timeExpired) {
      roundEnding = true;
      roundActive = false;
      let blueWon = enemiesAlive === 0;
      if (timeExpired && enemiesAlive > 0 && alliesAlive > 0) {
        if (alliesAlive !== enemiesAlive) {
          blueWon = alliesAlive > enemiesAlive;
        } else {
          const allyHp = (player.alive && myTeam === "ally" ? player.hp : 0)
            + Object.values(remotePlayers).filter(rp => rp.team === "ally" && rp.alive).reduce((s, rp) => s + rp.hp, 0)
            + bots.filter(b => b.team === "ally" && b.alive).reduce((s, b) => s + b.hp, 0);
          const enemyHp = (player.alive && myTeam === "enemy" ? player.hp : 0)
            + Object.values(remotePlayers).filter(rp => rp.team === "enemy" && rp.alive).reduce((s, rp) => s + rp.hp, 0)
            + bots.filter(b => b.team === "enemy" && b.alive).reduce((s, b) => s + b.hp, 0);
          blueWon = allyHp >= enemyHp;
        }
      }

      // 5락실: 점수는 BLUE/RED 기준, 승패 표시는 내 팀 기준. 친구 방이면 방장이 결과를 모두에게 보냄
      const aw = allyWins + (blueWon ? 1 : 0), ew = enemyWins + (blueWon ? 0 : 1);
      if (isOnlineMatch()) sendNetMessage({ type: "round", blueWon, a: aw, e: ew, n: roundNum + 1 });
      applyRoundResult(blueWon, aw, ew, roundNum + 1);
    }
  }

  function startLadder() {
    if (net.roster.length > 1) return;   // 친구 방에서는 안 씀
    ladder = { s: 0, score: 0, prev: { mode: cfg.mode, map: cfg.map, diff: cfg.diff } };
    cfg.mode = "1v1";
    ladderApplyStage();
    window.FPS_AUDIO.startBgm?.();
    updateMobileUI();
    startMatch();
  }
  function ladderApplyStage() {
    const st = LADDER[ladder.s];
    DIFF_CFG.ladder = ladderCfg(st.t);
    cfg.diff = "ladder";
    cfg.map = st.map;
  }
  // 점수: 깬 단계마다 400 + 단계×100 + 남은 시간×5 + 남은 체력×3, 10단계를 다 깨면 +3000
  function ladderRoundEnd(won) {
    const st = LADDER[ladder.s];
    if (won) {
      const gain = 400 + (ladder.s + 1) * 100 + Math.round(roundTimer) * 5 + Math.max(0, player.hp) * 3;
      ladder.score += gain;
      ladder.s++;
      if (ladder.s >= LADDER.length) {
        ladder.score += 3000;
        showBanner("모두 돌파!", `+${gain} · 10단계 모두 돌파!`);
        setTimeout(() => { if (inMatch) endLadder(true); }, 2200);
        return;
      }
      window.FPS_AUDIO.roundWin();
      showBanner(`${ladder.s}단계 돌파 · +${gain}`, `다음: ${LADDER[ladder.s].n}`);
      setTimeout(() => {
        if (!inMatch || !ladder) return;
        const prevMap = cfg.map;
        ladderApplyStage();
        if (cfg.map !== prevMap) buildArena(cfg.map);
        roundNum = ladder.s + 1;
        startRound();
      }, 2200);
    } else {
      showBanner(`${ladder.s + 1}단계`, `${st.n}에게 졌어요`);
      setTimeout(() => { if (inMatch) endLadder(false); }, 2200);
    }
  }
  function ladderRestore() {
    if (!ladder) return;
    Object.assign(cfg, ladder.prev);
    ladder = null;
  }
  function endLadder(allClear) {
    const reached = ladder.s, score = ladder.score;   // reached = 깬 단계 수
    ladderRestore();
    inMatch = false;
    window.FPS_AUDIO.stopBgm?.();
    hideAllEnemyHpBars();
    document.exitPointerLock?.();
    const best = ladderBest(), newBest = score > best.score;
    if (newBest || reached > best.stage) { try { localStorage.setItem(LADDER_KEY, JSON.stringify({ stage: Math.max(reached, best.stage), score: Math.max(score, best.score) })); } catch (e) {} }
    lastMatchXp = 40 + reached * 30;
    rewardClaimed = false;
    addXp(lastMatchXp);
    if (reached >= 1) recordMissionProgress("win");
    saveCareer();
    // 5락실 순위(오늘·최근 7일): 부모 페이지 submitScore(판 수 기록 nrPlay 도 그 안에서)
    try { const P = window.parent; if (P !== window && score > 0 && typeof P.submitScore === "function") P.submitScore(score); else if (P !== window && typeof P.nrPlay === "function") P.nrPlay("duel", 0); } catch (e) {}
    renderLadderBest();
    document.getElementById("hud").classList.add("hidden");
    document.getElementById("end-badge").textContent = "연승 도전";
    document.getElementById("end-title").textContent = allClear ? "👑 10단계 모두 돌파!" : `🪜 ${reached}단계 돌파`;
    document.getElementById("end-stats-text").textContent = `점수 ${score.toLocaleString()}점${newBest ? " · 내 최고 기록!" : ` · 내 최고 ${Math.max(best.score, score).toLocaleString()}점`}`;
    const xpEl = document.getElementById("end-xp-text");
    if (xpEl) xpEl.textContent = `+${lastMatchXp} XP 획득!`;
    const rwBtn = document.getElementById("btn-reward-xp");
    if (rwBtn) { rwBtn.disabled = false; rwBtn.textContent = "🎁 보너스 XP 2배"; }
    document.getElementById("btn-rematch").dataset.ladder = "1";
    showEndStats(reached >= 1);
    document.getElementById("end-overlay").classList.remove("hidden");
  }
  function renderLadderBest() {
    const el = document.getElementById("ladder-best");
    if (!el) return;
    const b = ladderBest();
    el.textContent = b.stage > 0 ? `내 최고: ${b.stage}단계 · ${b.score.toLocaleString()}점` : "AI 10단계를 한 판도 지지 않고 올라가요";
  }

  let lastMatchXp = 0;
  let rewardClaimed = false;
  function endMatch(won) {
    inMatch = false;
    window.FPS_AUDIO.stopBgm?.();
    hideAllEnemyHpBars();
    document.exitPointerLock?.();
    lastMatchXp = won ? 140 : 60;
    rewardClaimed = false;
    addXp(lastMatchXp);
    // 5락실 게임별 판 수·아이디별 기록(2026-12-05 BK): 사이트 안(iframe)에서 돌 때만 부모 페이지에 한 판 끝을 알림. 점수 = 이긴 라운드 수
    try { const P = window.parent; if (P !== window && typeof P.nrPlay === "function") P.nrPlay("duel", allyWins); } catch (e) {}
    // 5락실 12/6 BK '사람과 대결할 때 개인전 기록은 따로' + '2대2도 따로': 사람과 한 판은 AI 전적에 섞지 않음.
    // 1대1 → career.pvp, 2대2 → career.pvp2 (승패와 라운드 합계)
    const pvp = isOnlineMatch();
    const myTeamE = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
    const myR = myTeamE === "enemy" ? enemyWins : allyWins, opR = myTeamE === "enemy" ? allyWins : enemyWins;
    if (pvp) {
      const key = cfg.mode === "2v2" ? "pvp2" : "pvp";
      const pv = career[key] || (career[key] = { w: 0, l: 0, rw: 0, rl: 0 });
      if (won) pv.w++; else pv.l++;
      pv.rw += myR; pv.rl += opR;
      if (won) recordMissionProgress("win");
    } else if (won) {
      career.wins++;
      recordMissionProgress("win");
      if (window.neonDesktop?.steam) window.neonDesktop.steam.unlockAchievement("FIRST_VICTORY").catch(() => {});
    } else career.losses++;
    saveCareer();
    document.getElementById("hud").classList.add("hidden");
    document.getElementById("end-badge").textContent = "경기 끝";
    document.getElementById("btn-rematch").dataset.ladder = "";
    document.getElementById("end-title").textContent = won ? "🏆 승리!" : "💀 패배";
    document.getElementById("end-stats-text").textContent = pvp
      ? `최종 스코어 ${myR} : ${opR} · 사람 ${cfg.mode === "2v2" ? "2대2" : "1대1"} 전적 ${career[cfg.mode === "2v2" ? "pvp2" : "pvp"].w}승 ${career[cfg.mode === "2v2" ? "pvp2" : "pvp"].l}패`
      : `최종 스코어 ${allyWins} : ${enemyWins}`;
    const xpEl = document.getElementById("end-xp-text");
    if (xpEl) xpEl.textContent = `+${lastMatchXp} XP 획득!`;
    const rwBtn = document.getElementById("btn-reward-xp");
    if (rwBtn) { rwBtn.disabled = false; rwBtn.textContent = "🎁 보너스 XP 2배"; }
    showEndStats(won);
    document.getElementById("end-overlay").classList.remove("hidden");
  }
  // 3라운드: 승패 화면 '다음 목표' 한 줄 — 이미 있는 하루 미션·등급 진행 값만 읽음(새 보상·새 규칙 없음)
  function nextGoalText() {
    ensureCareerFields();
    const m = career.missions || {};
    const list = [["적 5회 처치", m.k5 || 0, 5, 150], ["머리 맞힘 2회", m.hs2 || 0, 2, 200], ["매치 1승 달성", m.w1 || 0, 1, 250]];
    const g = list.find(x => x[1] < x[2]);
    if (g) return `🎯 다음 목표: ${g[0]} ${g[1]}/${g[2]} (+${g[3]} XP)`;
    return `🎯 다음 목표: Lv.${career.level + 1} 까지 ${Math.max(0, career.level * 200 - career.xp)} XP`;
  }
  // 2라운드: 승패 화면 내 기록 3칸(처치·명중률·머리 맞힘). 0.35초 뒤부터 숫자가 올라가며 한 칸씩 등장. 그림용 값(순위·XP 와 무관)
  let endStatRaf = 0;
  function showEndStats(won) {
    const ov = document.getElementById("end-overlay");
    ov.classList.toggle("lose", !won); ov.classList.toggle("win", !!won);
    { const gEl = document.getElementById("end-goal"); if (gEl) gEl.textContent = nextGoalText(); }
    const card = ov.querySelector(".pause-card");
    card.classList.remove("end-in"); void card.offsetWidth; card.classList.add("end-in");
    const acc = matchStat.shots > 0 ? Math.round(matchStat.hits / matchStat.shots * 100) : 0;
    const vals = [[document.getElementById("end-st-kills"), matchStat.kills, ""], [document.getElementById("end-st-acc"), acc, "%"], [document.getElementById("end-st-heads"), matchStat.heads, ""]];
    if (!vals[0][0]) return;
    cancelAnimationFrame(endStatRaf);
    const t0 = performance.now();
    const reduce = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tick = () => {
      const k = reduce ? 1 : Math.max(0, Math.min(1, (performance.now() - t0 - 350) / 900)), e = 1 - Math.pow(1 - k, 3);
      for (const [el, v, suf] of vals) el.textContent = Math.round(v * e) + suf;
      if (k < 1) endStatRaf = requestAnimationFrame(tick);
    };
    tick();
  }

  // 5락실 12/6 BK '오르막 판을 캐릭터가 그대로 통과': 경사로는 발 높이만 정하고 옆·아래로는 막지 않았음.
  // 몸에 닿는 경사로 면이 발보다 0.6m 넘게 높고 머리(1.9m)보다 낮으면 벽처럼 막음. 머리 위로 지나가는 높은 부분 아래는 지나갈 수 있음.
  // 경사로 옆면 파고듦 깊이: 몸 원이 경사로 바닥면(위에서 본 사각형)에 겹친 깊이. 그 자리 경사로 높이가 발보다 0.6~1.9m 위일 때만 셈
  function rampPen(x, z, r, footY) {
    let worst = 0;
    for (const rp of ramps) {
      const cx = Math.max(rp.minX, Math.min(rp.maxX, x)), cz = Math.max(rp.minZ, Math.min(rp.maxZ, z));
      const d2 = (cx - x) * (cx - x) + (cz - z) * (cz - z);
      if (d2 > r * r) continue;
      let t = 0;
      if (rp.dir === "x+") t = (cx - rp.minX) / (rp.maxX - rp.minX);
      else if (rp.dir === "x-") t = (rp.maxX - cx) / (rp.maxX - rp.minX);
      else if (rp.dir === "z+") t = (cz - rp.minZ) / (rp.maxZ - rp.minZ);
      else if (rp.dir === "z-") t = (rp.maxZ - cz) / (rp.maxZ - rp.minZ);
      const ry = rp.baseY + Math.max(0, Math.min(1, t)) * rp.height;
      const above = ry - footY;
      if (!(above > STEP_UP && footY > rp.baseY - 1.9)) continue;   // 밑이 막힌 쐐기 경사로: 높은 쪽 밑으로도 못 지나감
      const inside = Math.min(x - rp.minX, rp.maxX - x, z - rp.minZ, rp.maxZ - z);
      const pen = d2 > 0 ? r - Math.sqrt(d2) : r + Math.max(0, inside);
      if (pen > worst) worst = pen;
    }
    return worst;
  }
  // 경사로 아래(높은 쪽 밑)에서 점프하면 머리가 판을 뚫지 않게: 머리 위 판 아랫면 높이(없으면 Infinity)
  function rampCeiling(x, z, footY) {
    let c = Infinity;
    for (const rp of ramps) {
      if (x < rp.minX || x > rp.maxX || z < rp.minZ || z > rp.maxZ) continue;
      let t = 0;
      if (rp.dir === "x+") t = (x - rp.minX) / (rp.maxX - rp.minX);
      else if (rp.dir === "x-") t = (rp.maxX - x) / (rp.maxX - rp.minX);
      else if (rp.dir === "z+") t = (z - rp.minZ) / (rp.maxZ - rp.minZ);
      else if (rp.dir === "z-") t = (rp.maxZ - z) / (rp.maxZ - rp.minZ);
      const ry = rp.baseY + Math.max(0, Math.min(1, t)) * rp.height;
      if (ry - footY > STEP_UP + 0.25) c = Math.min(c, ry - 0.3);
    }
    return c;
  }
  // 움직여도 되는지: 상자 + 경사로 옆면. 이미 걸쳐 있으면(점프로 들어온 경우 등) 더 깊이 들어가지만 않으면 허용
  function canMoveTo(fromX, fromZ, x, z, r, footY) {
    if (collides(x, z, r, footY)) return false;
    const pn = rampPen(x, z, r, footY);
    if (pn > 0 && pn > rampPen(fromX, fromZ, r, footY) + 1e-4) return false;
    return true;
  }

  function collides(x, z, r = 0.48, footY = 0) {
    if (x < -46.2 || x > 46.2 || z < -46.2 || z > 46.2) return true;
    for (const b of coverBoxes) {
      // Strict step-up tolerance (0.22m) so jumping players/bots never clip into walls!
      // 12/6: 경사로 끝에서 상자 윗면으로 넘어갈 때 걸리던 문제 → 0.6m까지는 걸어서 올라섬(허리 벽 1.1m는 그대로 막힘)
      if (footY >= b.maxY - STEP_UP) continue;
      if (x + r > b.minX && x - r < b.maxX && z + r > b.minZ && z - r < b.maxZ) return true;
    }
    return false;
  }

  // 5락실 12/6 BK '지형물에 끼는 경우': 점프로 모서리에 걸쳐 내려오면(발 받침 판정 0.35m < 부딪힘 판정 0.48m)
  // 몸이 상자에 살짝 박힌 채 떨어져서 어느 쪽으로도 못 움직이던 문제 → 박혀 있으면 가장 얕은 쪽으로 밀어냄
  const STEP_UP = 0.6;
  function pushOutOfBoxes(p, r, footY) {
    for (let it = 0; it < 3; it++) {
      let moved = false;
      for (const b of coverBoxes) {
        if (footY >= b.maxY - STEP_UP) continue;
        if (!(p.x + r > b.minX && p.x - r < b.maxX && p.z + r > b.minZ && p.z - r < b.maxZ)) continue;
        const l = p.x + r - b.minX, rr = b.maxX - (p.x - r), f = p.z + r - b.minZ, k = b.maxZ - (p.z - r);
        const m = Math.min(l, rr, f, k) + 0.01;
        if (m === l + 0.01) p.x -= m; else if (m === rr + 0.01) p.x += m; else if (m === f + 0.01) p.z -= m; else p.z += m;
        moved = true;
      }
      if (!moved) break;
    }
    p.x = Math.max(-46.2 + r, Math.min(46.2 - r, p.x));
    p.z = Math.max(-46.2 + r, Math.min(46.2 - r, p.z));
    // 사람 폭보다 좁은 틈(예: 드럼통과 상자 사이)에 빠지면 밀어내도 다시 박힘 → 낮은 쪽 윗면으로 올려 줌
    let lift = null;
    for (const b of coverBoxes) {
      if (footY >= b.maxY - STEP_UP) continue;
      if (p.x + r > b.minX && p.x - r < b.maxX && p.z + r > b.minZ && p.z - r < b.maxZ) lift = lift == null ? b.maxY : Math.min(lift, b.maxY);
    }
    return lift;
  }

  function getFloorHeightAt(x, z, curFootY) {
    let highest = 0;
    for (const r of ramps) {
      if (x >= r.minX && x <= r.maxX && z >= r.minZ && z <= r.maxZ) {
        let t = 0;
        if (r.dir === "x+") t = (x - r.minX) / (r.maxX - r.minX);
        else if (r.dir === "x-") t = (r.maxX - x) / (r.maxX - r.minX);
        else if (r.dir === "z+") t = (z - r.minZ) / (r.maxZ - r.minZ);
        else if (r.dir === "z-") t = (r.maxZ - z) / (r.maxZ - r.minZ);
        const ry = r.baseY + Math.max(0, Math.min(1, t)) * r.height;
        if (curFootY >= ry - 0.85 && ry > highest) highest = ry;
      }
    }
    for (const b of coverBoxes) {
      if (x + 0.35 > b.minX && x - 0.35 < b.maxX && z + 0.35 > b.minZ && z - 0.35 < b.maxZ) {
        if (curFootY >= b.maxY - 0.65 && b.maxY > highest) {
          highest = b.maxY;
        }
      }
    }
    return highest;
  }

  let botsFrozen = false;
  function updateBots(dt) {
    const dCfg = DIFF_CFG[cfg.diff];

    bots.forEach(bot => {
      if (!bot.alive) {
        if (bot.dyingT > 0) {
          bot.dyingT -= dt;
          bot.mesh.mixer?.update(dt);
          if (bot.dyingT <= 0) bot.mesh.group.visible = false;
        }
        return;
      }
      if (botsFrozen) return; // 검수용(#nddebug 의 __nd.freezeBots): 적·아군 AI 를 제자리에 세움. 평소에는 늘 false

      // Pick nearest opposing target
      const targets = bot.team === "enemy"
        ? [...(player.alive ? [{ pos: player.pos, isPlayer: true }] : []), ...bots.filter(b => b.team === "ally" && b.alive)]
        : bots.filter(b => b.team === "enemy" && b.alive);

      if (targets.length === 0) return;
      let target = targets[0];
      let bestDist = bot.pos.distanceTo(target.pos);
      targets.forEach(t => {
        const d = bot.pos.distanceTo(t.pos);
        if (d < bestDist) { bestDist = d; target = t; }
      });

      const toTarget = new THREE.Vector3().subVectors(target.pos, bot.pos);
      toTarget.y = 0;
      const dist = toTarget.length() || 1;
      toTarget.normalize();
      bot.mesh.group.lookAt(target.pos.x, bot.pos.y, target.pos.z);

      // Natural AI State Machine: brief aim <-> strafe <-> push (never freezes for long)
      bot.stateTimer = (bot.stateTimer || 1.0) - dt;
      if (bot.stateTimer <= 0) {
        const r = Math.random();
        // 12/6 BK '너무 걸어서 와 모양이 단조롭다': 뒤로 빠지며 쏘기·엄폐물 쪽으로 붙기·짧게 끊어 옆걸음 추가
        const lowHp = bot.hp < 50;
        bot.aiState = r < 0.16 ? "hold_aim" : (r < 0.40 ? "strafe" : (r < 0.52 ? "jink" : (r < (lowHp ? 0.80 : 0.64) ? "backpedal" : (r < 0.80 ? "cover" : "push"))));
        bot.speedVar = 0.75 + Math.random() * 0.4;
        bot.stateTimer = bot.aiState === "hold_aim" ? (0.25 + Math.random() * 0.25) : (1.0 + Math.random() * 1.1);
        bot.holdCrouch = bot.aiState === "hold_aim" && Math.random() < 0.5;   // 12/6: 멈춰서 쏠 때 절반은 앉아서
        if (Math.random() < 0.5) bot.strafeDir *= -1;
      }
      const right = new THREE.Vector3(-toTarget.z, 0, toTarget.x);
      const move = new THREE.Vector3();
      // 5락실 12/6: 일부 AI는 자기 팀 높은 발판으로 올라가 위에서 싸움(가까이 붙으면 내려와 맞섬)
      if (bot.perch && dist < 9) bot.perch = null;
      if (bot.perch) {
        const wp = bot.perch.path[bot.perch.i];
        const hx = wp[0] - bot.pos.x, hz = wp[1] - bot.pos.z, hd = Math.hypot(hx, hz);
        if (bot.perch.i < bot.perch.path.length - 1) {
          if (hd < 1.3) bot.perch.i++;
          move.set(hx / (hd || 1), 0, hz / (hd || 1));
          bot.aiState = "push"; bot.stateTimer = 0.5;
        } else {
          // 발판 위: 벽 뒤에서 좌우로 조금씩만 움직임
          const off = bot.pos.x - wp[0];
          if (Math.abs(off) > bot.perch.hw || hd > 3) move.set(-Math.sign(off) * 0.8, 0, (wp[1] - bot.pos.z) * 0.5);
          else move.addScaledVector(right, bot.strafeDir * 0.4);
          if (move.lengthSq() > 1) move.normalize();
          bot.aiState = "hold_aim";
        }
      } else if (bot.aiState === "hold_aim") {
        // Subtle micro-strafe while aiming so bots never look frozen
        move.addScaledVector(right, bot.strafeDir * 0.28);
      } else if (bot.aiState === "push") {
        if (dist > 7) move.add(toTarget);
        move.addScaledVector(right, bot.strafeDir * 0.55).normalize();
      } else if (bot.aiState === "backpedal") {
        // 쏘면서 뒤로 빠지기(멀면 옆으로만)
        if (dist < 22) move.sub(toTarget);
        move.addScaledVector(right, bot.strafeDir * 0.35);
        if (move.lengthSq() > 0) move.normalize();
      } else if (bot.aiState === "jink") {
        // 짧게 끊어서 좌우로 방향 바꾸기
        bot.jinkT = (bot.jinkT || 0) - dt;
        if (bot.jinkT <= 0) { bot.strafeDir *= -1; bot.jinkT = 0.28 + Math.random() * 0.3; }
        move.addScaledVector(right, bot.strafeDir);
      } else if (bot.aiState === "cover") {
        // 가장 가까운 엄폐물 옆(상대 반대쪽)으로 붙기
        if (!bot.coverPt || bot.coverFor !== target) {
          let best = null, bd = 1e9;
          for (const c of coverBoxes) {
            if (c.maxY - c.minY < 1.0 || c.maxY > 7.5 || (c.maxX - c.minX) > 14 || (c.maxZ - c.minZ) > 14 || Math.max(c.maxX - c.minX, c.maxZ - c.minZ) < 1.0) continue;
            const cx = (c.minX + c.maxX) / 2, cz = (c.minZ + c.maxZ) / 2;
            const d = Math.hypot(cx - bot.pos.x, cz - bot.pos.z);
            if (d < bd && d < 14) { bd = d; best = c; }
          }
          if (best) {
            const cx = (best.minX + best.maxX) / 2, cz = (best.minZ + best.maxZ) / 2;
            const ax = cx - target.pos.x, az = cz - target.pos.z, al = Math.hypot(ax, az) || 1;
            const half = Math.max(best.maxX - best.minX, best.maxZ - best.minZ) / 2 + 0.9;
            bot.coverPt = [cx + ax / al * half, cz + az / al * half];
            bot.coverFor = target;
          } else bot.coverPt = null;
        }
        if (bot.coverPt) {
          const hx = bot.coverPt[0] - bot.pos.x, hz = bot.coverPt[1] - bot.pos.z, hd = Math.hypot(hx, hz);
          if (hd > 0.8) move.set(hx / hd, 0, hz / hd);
          else { bot.holdCrouch = true; bot.aiState = "hold_aim"; bot.stateTimer = 0.6 + Math.random() * 0.6; bot.coverPt = null; }
        } else move.addScaledVector(right, bot.strafeDir * 0.88);
        if (move.lengthSq() > 1) move.normalize();
      } else {
        if (dist > 14) move.add(toTarget);
        else if (dist < 6) move.sub(toTarget);
        move.addScaledVector(right, bot.strafeDir * 0.88).normalize();
      }

      // Freeze Status (Ice Gun Headshot Effect: 100% Immobilized!)
      if (bot.freezeTimer > 0) {
        bot.freezeTimer -= dt;
        if (bot.freezeTimer <= 0 && bot.mesh.iceCage) bot.mesh.iceCage.visible = false;
      }
      const isFrozen = bot.freezeTimer > 0;
      const freezeMult = isFrozen ? 0.0 : 1.0;

      // Anti-trap ejection if bot ever overlaps a collider edge
      if (!isFrozen && collides(bot.pos.x, bot.pos.z, 0.42, bot.pos.y)) {
        const toCenter = new THREE.Vector3(-bot.pos.x, 0, -bot.pos.z);
        if (toCenter.lengthSq() > 0.01) toCenter.normalize();
        else toCenter.set(1, 0, 0);
        bot.pos.x += toCenter.x * 4.5 * dt;
        bot.pos.z += toCenter.z * 4.5 * dt;
      }

      // Bot Slide-Dash & Jump Parkour (disabled while frozen or holding aim)
      bot.slideTimer = (bot.slideTimer || 0) - dt;
      bot.slideCd = (bot.slideCd || 2.0) - dt;
      if (bot.slideCd <= 0 && !isFrozen && bot.aiState !== "hold_aim") {
        bot.slideTimer = 0.36;
        bot.slideCd = 2.6 + Math.random() * 2.0;
      }
      bot.jumpTimer = (bot.jumpTimer || 1.5) - dt;
      if (bot.perch) bot.jumpTimer = Math.max(bot.jumpTimer, 0.5);   // 올라가는 중·발판 위에선 점프 안 함
      const onFloor = bot.pos.y <= getFloorHeightAt(bot.pos.x, bot.pos.z, bot.pos.y) + 0.1;
      if (bot.jumpTimer <= 0 && onFloor && !isFrozen && bot.aiState !== "hold_aim") {
        bot.velY = 9.0;
        bot.jumpTimer = 2.0 + Math.random() * 2.4;
      }

      // 12/6 앉기: 발판 위 AI는 숨었다(앉음) 쏠 때 일어남, 멈춰 쏘는 AI는 절반쯤 앉아서 쏨
      const onPerchTop = bot.perch && bot.perch.i >= bot.perch.path.length - 1;
      bot.crouch = !isFrozen && bot.slideTimer <= 0 && (onPerchTop ? bot.fireTimer > 0.35 : (bot.aiState === "hold_aim" && !!bot.holdCrouch));
      bot.crouchAmt = (bot.crouchAmt || 0) + ((bot.crouch ? 1 : 0) - (bot.crouchAmt || 0)) * Math.min(1, dt * 12);
      const slideMult = bot.slideTimer > 0 ? 1.9 : 1.0;
      const moveSpeed = dCfg.speed * slideMult * freezeMult * (1 - 0.5 * bot.crouchAmt) * (bot.speedVar || 1) * (bot.aiState === "backpedal" ? 0.8 : 1);
      const prevX = bot.pos.x;
      const prevZ = bot.pos.z;
      const botLift = pushOutOfBoxes(bot.pos, 0.46, bot.pos.y);
      if (botLift != null) { bot.pos.y = botLift; bot.velY = Math.max(0, bot.velY || 0); }
      const nx = bot.pos.x + move.x * moveSpeed * dt;
      const nz = bot.pos.z + move.z * moveSpeed * dt;
      if (canMoveTo(bot.pos.x, bot.pos.z, nx, bot.pos.z, 0.46, bot.pos.y)) bot.pos.x = nx;
      if (canMoveTo(bot.pos.x, bot.pos.z, bot.pos.x, nz, 0.46, bot.pos.y)) bot.pos.z = nz;

      const movedDist = Math.hypot(bot.pos.x - prevX, bot.pos.z - prevZ);
      // 12/11: 다른 사람 발소리(앉아 걸으면 조용함) — 소리로 위치를 알 수 있게
      if (!isFrozen && (bot.crouchAmt || 0) < 0.5) {
        bot.stepAcc = (bot.stepAcc || 0) + movedDist;
        if (bot.stepAcc > 1.75) { bot.stepAcc = 0; stepSoundAt(bot.pos); }
      }
      if (!isFrozen && move.lengthSq() > 0.04 && movedDist < moveSpeed * dt * 0.25) {
        bot.stuckTimer = (bot.stuckTimer || 0) + dt;
        if (bot.stuckTimer > 0.22) {
          bot.strafeDir *= -1;
          bot.aiState = "strafe";
          bot.stateTimer = 0.9;
          if (onFloor) bot.velY = 9.2; // Jump clear of low obstacle
          bot.stuckTimer = 0;
        }
      } else {
        bot.stuckTimer = 0;
      }

      // Bot Vertical Gravity & Floor
      bot.velY = (bot.velY || 0) - 24 * dt;
      bot.pos.y += bot.velY * dt;
      if (bot.velY > 0) { const cl = rampCeiling(bot.pos.x, bot.pos.z, bot.pos.y - bot.velY * dt); if (bot.pos.y + 1.8 > cl) { bot.pos.y = cl - 1.8; bot.velY = 0; } }
      const bFloor = getFloorHeightAt(bot.pos.x, bot.pos.z, bot.pos.y);
      if (bot.pos.y <= bFloor) { bot.pos.y = bFloor; bot.velY = 0; }

      if (bot.shootAnim > 0) bot.shootAnim = Math.max(0, bot.shootAnim - dt * 3.8);
      if (bot.shootHoldTimer > 0) bot.shootHoldTimer = Math.max(0, bot.shootHoldTimer - dt);
      if (bot.muzzleTimer > 0) bot.muzzleTimer = Math.max(0, bot.muzzleTimer - dt);
      // 12/6 BK '상대방 총을 들고 있으면': 총은 늘 들고 있음(슬라이드 중에만 내림)
      const gunVisible = bot.slideTimer <= 0;
      // 움직임을 몸 기준(앞뒤·옆)으로 나눠 다리·몸 기울기에 씀
      const mvx = (bot.pos.x - (bot._px ?? bot.pos.x)) / Math.max(dt, 1e-4), mvz = (bot.pos.z - (bot._pz ?? bot.pos.z)) / Math.max(dt, 1e-4);
      bot._px = bot.pos.x; bot._pz = bot.pos.z;
      const spd = Math.hypot(mvx, mvz);
      const fwdC = spd > 0.3 ? (mvx * toTarget.x + mvz * toTarget.z) / spd : 0;
      const sideC = spd > 0.3 ? (mvx * -toTarget.z + mvz * toTarget.x) / spd : 0;
      bot.gait = (bot.gait || 0) + dt * Math.min(16, 4 + spd * 1.3);
      const airborne = bot.pos.y > getFloorHeightAt(bot.pos.x, bot.pos.z, bot.pos.y) + 0.15;
      if (bot.mesh.muzzleFlash) {
        bot.mesh.muzzleFlash.visible = bot.muzzleTimer > 0 && !isFrozen;
        if (bot.mesh.muzzleFlash.visible) { const mf = bot.mesh.muzzleFlash, k = (mf.userData.flashSize || 0.5) * (0.8 + Math.random() * 0.4); if (mf.material) mf.material.rotation = Math.random() * 6.28; mf.scale.set(k, k, 1); }
      }

      const kick = Math.sin((bot.shootAnim || 0) * Math.PI * 0.5);

      // Smooth Slide Scale & Natural Upper-Body Recoil
      if (bot.mesh.bodyPivot) {
        // 앉기 동작이 있는 캐릭터는 몸을 눌러 줄이지 않고 동작으로 앉음
        const targetScaleY = bot.mesh.hasCrouchAnim ? 1.0 : (bot.slideTimer > 0 ? 0.68 : 1.0 - 0.32 * (bot.crouchAmt || 0));
        bot.mesh.bodyPivot.scale.y += (targetScaleY - bot.mesh.bodyPivot.scale.y) * Math.min(1, dt * 14);
        const runLean = spd > 0.3 ? fwdC * Math.min(1, spd / 9) * 0.12 : 0;
        const targetRotX = bot.slideTimer > 0 ? 0.35 : (bot.hitFlinch > 0 ? -bot.hitFlinch * 0.22 : -kick * 0.06 + runLean);
        bot.mesh.bodyPivot.rotation.x += (targetRotX - bot.mesh.bodyPivot.rotation.x) * Math.min(1, dt * 16);
        // 옆으로 움직일 때 몸을 그쪽으로 살짝 기울임
        const targetRotZ = bot.mesh.mixer ? 0 : -sideC * Math.min(1, spd / 9) * 0.14;
        bot.mesh.bodyPivot.rotation.z += (targetRotZ - bot.mesh.bodyPivot.rotation.z) * Math.min(1, dt * 10);
      }
      if (bot.mesh.weaponAnchor) {
        // Show weapon when shooting/aiming, holster/hide when sprinting/repositioning
        bot.mesh.weaponAnchor.visible = gunVisible;
        if (bot.mesh.mixer && !bot.mesh.postAnimate) {
          bot.mesh.weaponAnchor.position.y = bot.slideTimer > 0 ? 0.92 : 1.30;
          bot.mesh.weaponAnchor.position.z = 0.34 - kick * 0.14;
          bot.mesh.weaponAnchor.rotation.x = -kick * 0.32;
        }
      }
      if (bot.mesh.armR) {
        // 조준 자세(멈춤·쏘는 중) ↔ 달릴 때는 총구를 조금 내린 자세
        const ready = bot.shootHoldTimer > 0 || spd < 2.5 || bot.crouch;
        const tgt = gunVisible ? ((ready ? -1.05 : -0.72) - kick * 0.42) : (Math.sin(bot.gait) * 0.35);
        bot.mesh.armR.rotation.x += (tgt - bot.mesh.armR.rotation.x) * Math.min(1, dt * 14);
      }
      if (bot.mesh.mixer && bot.mesh.actions) {
        const isActuallyMoving = !isFrozen && movedDist > 0.004;
        // 12/6: 앞으로 빨리 갈 때는 뛰기, 옆·뒤로는 걷기(뒤로는 거꾸로 재생), 옆걸음은 하체를 움직이는 쪽으로 돌림
        const low = bot.mesh.hasCrouchAnim && ((bot.crouchAmt || 0) > 0.5 || bot.slideTimer > 0);
        const nextAnim = (bot.mesh.actions.jump && airborne && !isFrozen) ? "jump" : low ? (isActuallyMoving ? "crouchWalk" : "crouch")
          : (!isActuallyMoving ? "idle" : ((bot.slideTimer > 0 || (fwdC > 0.6 && spd > 6)) ? "run" : "walk"));
        const walkAct = bot.mesh.actions.walk;
        if (walkAct) walkAct.timeScale = fwdC < -0.4 ? -1 : 1;
        if (bot.mesh.actions.crouchWalk) bot.mesh.actions.crouchWalk.timeScale = fwdC < -0.4 ? -1 : 1;
        const twist = isActuallyMoving && Math.abs(sideC) > 0.5 ? Math.sign(sideC) * Math.min(0.9, Math.abs(sideC)) * (fwdC < -0.4 ? -1 : 1) : 0;
        if (bot.mesh._baseRotY == null) bot.mesh._baseRotY = bot.mesh.bodyPivot.rotation.y;
        bot.mesh.bodyPivot.rotation.y += (bot.mesh._baseRotY - twist * 0.9 - bot.mesh.bodyPivot.rotation.y) * Math.min(1, dt * 8);
        if (bot.mesh.actions.current !== nextAnim) {
          bot.mesh.actions[bot.mesh.actions.current].fadeOut(0.22);
          bot.mesh.actions[nextAnim].reset().fadeIn(0.22).play();
          bot.mesh.actions.current = nextAnim;
        }
        bot.mesh.mixer.update(isFrozen ? 0 : dt);
        if (bot.mesh.postAnimate) bot.mesh.postAnimate(isFrozen ? 0 : dt, gunVisible, kick);

        // Subtle additive spine recoil on top of natural Mixamo locomotion (no stiff arm twisting)
        if (!isFrozen && bot.mesh.spineBone && kick > 0.01) {
          bot.mesh.spineBone.rotation.x -= kick * 0.14;
        }
      } else if (bot.mesh.legL && bot.mesh.legR) {
        // 12/6: 속도에 맞춘 걸음, 옆걸음은 다리를 옆으로, 뒷걸음은 반대로, 공중에선 다리 접기
        const amp = (isFrozen || movedDist < 0.004) ? 0 : Math.min(0.75, 0.3 + spd * 0.05);
        const swing = Math.sin(bot.gait) * amp;
        if (airborne && !isFrozen) {
          bot.mesh.legL.rotation.x += (-0.7 - bot.mesh.legL.rotation.x) * Math.min(1, dt * 12);
          bot.mesh.legR.rotation.x += (-0.35 - bot.mesh.legR.rotation.x) * Math.min(1, dt * 12);
          bot.mesh.legL.rotation.z = bot.mesh.legR.rotation.z = 0;
        } else {
          const crouchBend = -0.55 * (bot.crouchAmt || 0);
          bot.mesh.legL.rotation.x = swing * (Math.abs(fwdC) + 0.2) * Math.sign(fwdC || 1) + crouchBend;
          bot.mesh.legR.rotation.x = -swing * (Math.abs(fwdC) + 0.2) * Math.sign(fwdC || 1) + crouchBend;
          bot.mesh.legL.rotation.z = Math.max(0, swing) * sideC * 0.7;
          bot.mesh.legR.rotation.z = Math.min(0, swing) * sideC * 0.7;
        }
        if (bot.mesh.armL) bot.mesh.armL.rotation.x = gunVisible ? (-0.75 - kick * 0.25) : (-swing * 0.45);
      }
      if (bot.hitFlinch > 0) {
        bot.hitFlinch = Math.max(0, bot.hitFlinch - dt * 5);
      }
      applyCrouchPose(bot.mesh, bot.crouchAmt || 0, false);

      // Line of sight & shooting (disabled while frozen! Uses true 3D distance so bots never shoot through walls/ramps!)
      bot.fireTimer -= dt;
      if (bot.fireTimer <= 0 && !isFrozen) {
        bot.fireTimer = dCfg.fireInterval + Math.random() * 0.25;
        const eye = new THREE.Vector3(bot.pos.x, bot.pos.y + 1.6 - 0.55 * (bot.crouchAmt || 0), bot.pos.z);
        // 12/6: 앉은 상대는 낮은 곳을 노려야 함 → 허리 높이 벽 뒤에 앉으면 안 보임
        const tgtCrouch = target.isPlayer ? crouchAmt : (target.crouchAmt || 0);
        const aimY = (target.isPlayer ? target.pos.y - 0.1 : target.pos.y + 1.4) - 0.55 * tgtCrouch;
        const aimVec = new THREE.Vector3(target.pos.x, aimY, target.pos.z).sub(eye);
        const dist3D = aimVec.length() || 1;
        const aim = aimVec.divideScalar(dist3D);
        botRaycaster.set(eye, aim);
        botRaycaster.far = dist3D;
        const wallHit = botRaycaster.intersectObjects(wallMeshesCache, false);
        if (wallHit.length === 0) {
          bot.shootAnim = 1.0;
          bot.shootHoldTimer = 0.55;
          bot.muzzleTimer = 0.11;
          const spreadAim = aim.clone().add(new THREE.Vector3((Math.random() - 0.5) * dCfg.acc, (Math.random() - 0.5) * dCfg.acc, 0)).normalize();
          const endP = eye.clone().addScaledVector(spreadAim, dist3D);
          spawnTracer(eye, endP, bot.team === "enemy" ? 0xfb4966 : 0x38bdf8);
          window.FPS_AUDIO.shootAt?.(bot.team === "enemy" ? "ak47" : "m4", camera.position.distanceTo(eye));   // AI 총소리도 거리감 있게
          if (bot.team !== myTeamNow()) nearMissCheck(eye, endP.clone().addScaledVector(spreadAim, 6));

          // 12/6: 사람과 같은 규칙 — 움직이며 쏘면 덜 맞고, 앉아서 멈춰 쏘면 조금 더 맞음, 앉은 상대는 덜 맞음
          let hitP = dCfg.hitP;
          if (movedDist > moveSpeed * dt * 0.3 && movedDist > 0.004) hitP *= 0.8;
          else if (bot.crouchAmt > 0.5) hitP *= 1.08;
          if (tgtCrouch > 0.5) hitP *= 0.85;
          if (Math.random() < hitP) {
            if (target.isPlayer) damagePlayer(12, bot.name, null, false, bot.pos);
            else { damageBot(target, 14, bot.name, false); chipsAtChest(target, bot.pos); }
          }
        }
      }
    });
  }

  // 휴대폰 무기 칸 그림(이름 글자 7px 대신): 주무기·보조·근접·수류탄
  const WS_ICON = {
    main: '<svg viewBox="0 0 48 24"><path d="M2 8h31V5h8v3h5v5H35l-3 3h-8l-2 6h-6l2-6H9l-3 5H2z" fill="currentColor"/></svg>',
    side: '<svg viewBox="0 0 48 24"><path d="M9 3h31v8H27l-2 4h-6l-3 7H9l3-9H9z" fill="currentColor"/></svg>',
    melee: '<svg viewBox="0 0 48 24"><path d="M5 17 39 2h6l-3 5L11 21z" fill="currentColor"/><path d="M3 17l8 5-2 2-8-5z" fill="currentColor"/></svg>',
    frag: '<svg viewBox="0 0 48 24"><circle cx="24" cy="14" r="8" fill="currentColor"/><rect x="21" y="2" width="6" height="5" fill="currentColor"/></svg>'
  };
  function updateHUD() {
    document.getElementById("ally-score").textContent = allyWins;
    document.getElementById("enemy-score").textContent = enemyWins;
    document.getElementById("round-label").textContent = ladder ? `${ladder.s + 1}/${LADDER.length}단계` : `${roundNum}라운드`;

    const mkPips = count => Array.from({ length: ladder ? LADDER.length : 5 }, (_, i) => `<span class="pip ${i < count ? "won" : ""}"></span>`).join("");
    document.getElementById("ally-pips").innerHTML = mkPips(allyWins);
    document.getElementById("enemy-pips").innerHTML = mkPips(enemyWins);

    document.getElementById("hp-val").textContent = player.hp;
    document.getElementById("hp-bar").style.width = `${player.hp}%`;

    const dashPct = player.dashCd <= 0 ? 100 : Math.max(0, (1 - player.dashCd / 2.8) * 100);
    document.getElementById("dash-bar").style.width = `${dashPct}%`;
    document.getElementById("dash-ready-text").textContent = player.dashCd <= 0 ? "준비됨" : `${player.dashCd.toFixed(1)}s`;

    const w = currentWeapon();
    if (w) {
      document.getElementById("hud-weapon-name").textContent = wName(w);
      document.getElementById("ammo-cur").textContent = w.melee ? "∞" : player.ammo[w.id];
      document.getElementById("ammo-max").textContent = w.melee ? "∞" : w.mag;
      if (!player.reloading) document.getElementById("reload-hint").textContent = "R 재장전 · F 살펴보기 · 우클릭 정밀조준";
      const fragN = document.getElementById("m-frag-n");
      if (fragN) { fragN.textContent = player.ammo?.frag ?? 0; fragN.parentElement.classList.toggle("empty", !(player.ammo?.frag > 0)); }
      document.getElementById("weapon-slots").innerHTML = player.slots
        .map((sw, i) => `<div class="w-slot ${i === player.slotIdx ? "active" : ""}" data-kind="${sw.melee ? "melee" : (sw.grenade ? "frag" : (i === 1 ? "side" : "main"))}"><span class="ws-ic" aria-hidden="true">${WS_ICON[sw.melee ? "melee" : (sw.grenade ? "frag" : (i === 1 ? "side" : "main"))]}</span><span class="ws-name"><span class="ws-k">[${i + 1}] </span>${WEAPON_KO_SHORT[sw.id] || sw.name.split(" ")[0]}</span><span class="ws-ammo">${sw.melee ? "∞" : (player.ammo?.[sw.id] ?? sw.mag)}</span></div>`)
        .join("");
    }

    const squadEl = document.getElementById("squad-status");
    const allyBots = bots.filter(b => b.team === "ally");
    squadEl.innerHTML = allyBots.map(b => `<div class="squad-chip"><span>${b.name} (아군 AI)</span><span>${b.alive ? `HP ${b.hp}` : "전사"}</span></div>`).join("");
  }

  function updateAimAssist(dt) {
    assistSlow = 1;
    if (!aimAssistOn || !isMobileActive() || !usedTouch || !player.alive) return;
    const w = currentWeapon();
    if (!w || w.grenade) return;
    const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
    const targets = bots.filter(b => b.alive && b.team !== myTeam).concat(Object.values(remotePlayers).filter(rp => rp.alive && rp.team !== myTeam));
    camera.getWorldDirection(_aaFwd);
    let best = null, bestAng = Infinity, bestCone = 0, bestYaw = 0, bestPitch = 0;
    for (const t of targets) {
      _aaTo.set(t.pos.x, t.pos.y + 1.2, t.pos.z).sub(camera.position);   // 몸통 가운데
      const dist = _aaTo.length();
      if (dist < 0.6 || dist > Math.min(w.range, 70)) continue;
      _aaTo.divideScalar(dist);
      const ang = Math.acos(Math.max(-1, Math.min(1, _aaTo.dot(_aaFwd))));
      // 몸 폭(약 0.9m)의 2.5배 각도 안, 최소 3도·최대 9도
      const cone = Math.max(0.052, Math.min(0.157, Math.atan(0.9 / dist) * 2.5));
      if (ang > cone || ang >= bestAng) continue;
      _aaRay.set(camera.position, _aaTo); _aaRay.far = Math.max(0.1, dist - 0.4);
      if (_aaRay.intersectObjects(wallMeshesCache, false).length > 0) continue;   // 벽 너머는 보정 없음
      best = t; bestAng = ang; bestCone = cone;
      bestYaw = Math.atan2(-_aaTo.x, -_aaTo.z);
      bestPitch = Math.asin(Math.max(-1, Math.min(1, _aaTo.y)));
    }
    if (!best) return;
    assistSlow = 0.7;
    // BK 12/5 '자동 에임이라 데미지가 너무 많다': 발사 버튼만 누르고 있으면 끌지 않음(스스로 시점을 돌릴 때만),
    // 끌림 최대 초당 약 17도(전엔 38도) → 옆으로 뛰는 상대를 혼자 따라가지 못함. 레일건 정밀 조준 중엔 끌림 없음.
    const active = performance.now() - touchLookAt < 180;
    if (!active) return;
    // 가까울수록(조준점이 몸통에 가까울수록) 약하게 → 마지막 정밀 조준은 사람 몫
    if (player.ads && w.id === "sniper") return;
    const pull = (w.melee ? 1.2 : 0.5) * Math.min(1, bestAng / (bestCone * 0.5));
    const maxStep = pull * dt;   // ×0.6 → 초당 최대 약 17도(근접 41도)
    let dy = bestYaw - player.yaw;
    while (dy > Math.PI) dy -= Math.PI * 2;
    while (dy < -Math.PI) dy += Math.PI * 2;
    const dp = bestPitch - player.pitch;
    const len = Math.hypot(dy, dp);
    if (len < 1e-4) return;
    const k = Math.min(1, maxStep / len) * 0.6;
    player.yaw += dy * k;
    player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch + dp * k));
  }

  // 5락실 게임 페이지가 "✕ 5락실로 돌아가기"를 누를 때 경기 중인지 묻는 용도(같은 사이트 안에서만 읽힘)
  window.__ndInMatch = () => inMatch;

  // 시험용: 주소 끝 #nddebug → window.__nd (조준 보정 점검)
  if (location.hash.includes("nddebug")) window.__nd = { player, netState: net, rp: () => remotePlayers, bots: () => bots, aa: updateAimAssist, slow: () => assistSlow, setDown: v => { mouseDown = v; }, W: WEAPONS, cfg, get scene() { return sceneName; }, setScene: v => setSceneName(v, false), get sceneLook() { return sceneLook; }, get camera() { return camera; }, fire: () => firePlayerWeapon(), calm: () => { recoilBloom = 0; pitchKick = 0; player.fireCd = 0; }, net: (m, from) => handleNetMessage(m, from), pause: v => { matchPaused = v; }, hg: () => highGrounds, ramps: () => ramps, cover: () => coverBoxes, crouch: () => crouchAmt, spread: () => shotSpread(currentWeapon()), mv: () => [moveAmt, player.onGround, recoilBloom], rt: v => { roundTimer = v; }, ladder: () => ladder, cyc: v => { cycleT = v; }, boom: (x, y, z) => spawnExplosion(new THREE.Vector3(x, y, z)), ms: () => ({ ...matchStat }), sfx: [], end: w => endMatch(w), kill: (n, h) => showElimBanner(n, h), hitfx: (d, h) => showPlayerHitFeedback(d, h), jump: () => { const e = new KeyboardEvent("keydown", { code: "Space", bubbles: true }); document.dispatchEvent(e); document.dispatchEvent(new KeyboardEvent("keyup", { code: "Space", bubbles: true })); }, slot: i => switchSlot(i), freezeBots: v => { botsFrozen = !!v; return botsFrozen; }, roundEnd: blueWon => applyRoundResult(blueWon, allyWins + (blueWon ? 1 : 0), enemyWins + (blueWon ? 0 : 1), roundNum + 1) };

  function animate() {
    requestAnimationFrame(animate);
    const dt = Math.min(0.05, clock.getDelta());

    // 5락실: 친구 방에서는 일시정지 화면이 떠도 게임은 계속 진행(한 명만 멈춰 서로 어긋나던 문제)
    if (inMatch && (!matchPaused || isOnlineMatch()) && roundActive) {
      roundTimer -= dt;
      if (roundTimer <= 0) {
        roundTimer = 0;
        checkRoundEnd(true);
      }
      const curSec = Math.ceil(roundTimer);
      if (animate.lastSec !== curSec) {
        animate.lastSec = curSec;
        const m = Math.floor(curSec / 60);
        const s = curSec % 60;
        document.getElementById("round-timer").textContent = `${String(m).padStart(2, "0")}:${String(s).padStart(2, "0")}`;
      }

      updateAimAssist(dt);
      updateFragCharge(dt);
      if (player.fireCd > 0) player.fireCd -= dt;
      if (player.dashCd > 0) {
        player.dashCd = Math.max(0, player.dashCd - dt);
        const dashPct = player.dashCd <= 0 ? 100 : Math.max(0, (1 - player.dashCd / 2.8) * 100);
        document.getElementById("dash-bar").style.width = `${dashPct}%`;
        document.getElementById("dash-ready-text").textContent = player.dashCd <= 0 ? "준비됨" : `${player.dashCd.toFixed(1)}s`;
      }
      if (player.dashTimer > 0) player.dashTimer -= dt;

      if (mouseDown && currentWeapon()?.auto) firePlayerWeapon();

      // Player Movement
      if (player.alive) {
        const fwd = new THREE.Vector3(-Math.sin(player.yaw), 0, -Math.cos(player.yaw));
        const right = new THREE.Vector3(Math.cos(player.yaw), 0, -Math.sin(player.yaw));
        const wish = new THREE.Vector3();
        if (keys.KeyW || keys.ArrowUp) wish.add(fwd);
        if (keys.KeyS || keys.ArrowDown) wish.sub(fwd);
        if (keys.KeyD || keys.ArrowRight) wish.add(right);
        if (keys.KeyA || keys.ArrowLeft) wish.sub(right);
        if (Math.abs(joyVec.y) > 0.08) wish.addScaledVector(fwd, -joyVec.y);
        if (Math.abs(joyVec.x) > 0.08) wish.addScaledVector(right, joyVec.x);
        if (wish.lengthSq() > 0) wish.normalize();

        let speed = currentWeapon()?.melee ? 10.6 : 8.6;
        if (player.slideJumpBoost) speed = 17.5;
        else if (player.dashTimer > 0) speed = 19.5;
        if (player.ads) speed *= 0.65;
        const wantCrouch = isCrouchHeld() && player.dashTimer <= 0 && !player.slideJumpBoost;
        crouchAmt += ((wantCrouch ? 1 : 0) - crouchAmt) * Math.min(1, dt * 12);
        speed *= 1 - 0.5 * crouchAmt;   // 앉아서 걷기는 절반 속도
        const prevX = player.pos.x, prevZ = player.pos.z;

        const footY = player.pos.y - 1.7;
        const liftTo = pushOutOfBoxes(player.pos, 0.48, footY);
        if (liftTo != null) { player.pos.y = liftTo + 1.7; player.vel.y = Math.max(0, player.vel.y); }
        // 2-step sub-stepping so fast Slide-Jump never tunnels through walls
        for (let s = 0; s < 2; s++) {
          const stepDt = dt * 0.5;
          const nx = player.pos.x + wish.x * speed * stepDt;
          const nz = player.pos.z + wish.z * speed * stepDt;
          if (canMoveTo(player.pos.x, player.pos.z, nx, player.pos.z, 0.48, footY)) player.pos.x = nx;
          if (canMoveTo(player.pos.x, player.pos.z, player.pos.x, nz, 0.48, footY)) player.pos.z = nz;
        }

        const movedSpd = Math.hypot(player.pos.x - prevX, player.pos.z - prevZ) / Math.max(dt, 1e-4);
        moveAmt += (Math.min(1.3, movedSpd / 8.6) - moveAmt) * Math.min(1, dt * 10);

        // Check Ladders
        let onLadder = false;
        for (const lad of ladders) {
          if (Math.hypot(player.pos.x - lad.x, player.pos.z - lad.z) < 1.15 && footY <= lad.maxY) {
            onLadder = true;
            if (keys.KeyW || keys.ArrowUp || keys.Space || joyVec.y < -0.2) {
              player.vel.y = 7.2;
            } else {
              player.vel.y = 0;
            }
          }
        }

        // Check Jump Pads (High launch to overlook entire arena!)
        for (const pad of jumpPads) {
          pad.ring.scale.setScalar(1 + Math.sin(performance.now() * 0.008) * 0.08);
          if (Math.hypot(player.pos.x - pad.x, player.pos.z - pad.z) < 1.5 && footY < 0.6) {
            player.vel.y = 24.5;
            player.onGround = false;
            window.FPS_AUDIO.jumpPad();
          }
        }

        // Jump & Gravity + Platform Support + Landing Foley
        const wasOnGround = player.onGround;
        if (!onLadder) player.vel.y -= 24 * dt;
        player.pos.y += player.vel.y * dt;
        if (player.vel.y > 0) { const cl = rampCeiling(player.pos.x, player.pos.z, player.pos.y - 1.7 - player.vel.y * dt); if (player.pos.y + 0.1 > cl) { player.pos.y = cl - 0.1; player.vel.y = 0; } }
        const floorY = getFloorHeightAt(player.pos.x, player.pos.z, player.pos.y - 1.7);
        if (player.pos.y <= floorY + 1.7) {
          if (!wasOnGround && player.vel.y < -6) {
            window.FPS_AUDIO.land();
            landDip = Math.min(0.14, Math.abs(player.vel.y) * 0.008);
          }
          player.pos.y = floorY + 1.7;
          player.vel.y = 0;
          player.onGround = true;
          player.slideJumpBoost = false;
        } else if (!onLadder && player.pos.y > floorY + 1.75) {
          player.onGround = false;
        }

        if (camShake > 0) camShake = Math.max(0, camShake - dt * 1.2);
        updateRecoilSprings(dt);
        // 쏘는 중엔 천천히, 멈추면 0.3초쯤에 대부분 돌아옴
        const sinceShot = performance.now() / 1000 - lastShotAt;
        pitchKick = Math.max(0, pitchKick - dt * (sinceShot > 0.14 ? 0.16 + pitchKick * 5 : 0.16));
        recoilBloom = Math.max(0, recoilBloom - dt * 0.14);
        const targetRoll = player.dashTimer > 0 ? (keys.KeyA ? 0.07 : keys.KeyD ? -0.07 : 0.03) : 0;
        camRoll += (targetRoll - camRoll) * 0.2;

        camera.position.copy(player.pos);
        camera.position.y -= 0.6 * crouchAmt;
        if (player.dashTimer > 0) camera.position.y -= 0.35;
        camera.position.y -= landDip * 0.9;   // 3라운드: 착지 때 화면도 살짝 눌림(총은 원래 눌림)
        if (camShake > 0) {
          camera.position.x += (Math.random() - 0.5) * camShake;
          camera.position.y += (Math.random() - 0.5) * camShake;
        }
        camera.rotation.set(Math.min(1.48, player.pitch + pitchKick + vp.x), player.yaw + vp.y, camRoll + vp.z, "YXZ");

        const boltOpen = cycleKind === "bolt" && cycleT > 0.12 && cycleT < cycleDur * 0.92;   // 노리쇠를 당기는 동안은 조준경에서 눈을 뗌
        const isSniperScoped = player.ads && currentWeapon()?.id === "sniper" && !player.reloading && !boltOpen;
        if (!player.ads || currentWeapon()?.id !== "sniper") scopeLvl = 0;
        scopedNow = isSniperScoped;
        const scopeLabel = document.getElementById("scope-zoom-label");
        if (scopeLabel) scopeLabel.textContent = SCOPE_MAG[scopeLvl] + "×";
        document.getElementById("sniper-scope").classList.toggle("hidden", !isSniperScoped);
        document.getElementById("crosshair").classList.toggle("hidden", isSniperScoped);
        updateCrosshair();
        weaponMesh.visible = !isSniperScoped;

        const f0 = baseFov(camera.aspect);   // 정조준 ×0.74, 대시 +10, 저격 1단 4배·2단 8배(12/9)
        const targetFov = (isSniperScoped || player.ads) ? zoomTargetFov(f0) : (player.dashTimer > 0 ? f0 + 10 : f0);
        if (Math.abs(targetFov - camera.fov) > 0.1) {
          // 화면 빠르기와 상관없이 약 0.07초 만에 줌(예전엔 프레임마다 55%라 휴대폰 30프레임에선 느렸음)
          camera.fov += (targetFov - camera.fov) * (1 - Math.exp(-dt * 45));
          if (Math.abs(targetFov - camera.fov) < 0.25) camera.fov = targetFov;
          camera.updateProjectionMatrix();
        }

        idleBreath += dt * 2.2;
        if (wish.lengthSq() > 0 && player.onGround) {
          const prevBob = walkBobTime;
          walkBobTime += dt * (player.dashTimer > 0 ? 16 : 11);
          if (Math.floor(prevBob / Math.PI) !== Math.floor(walkBobTime / Math.PI)) {
            window.FPS_AUDIO.step();
          }
        }
        const targetStrafeTilt = (keys.KeyA ? 0.06 : keys.KeyD ? -0.06 : 0) + (player.dashTimer > 0 ? 0.32 : 0);
        strafeTilt += (targetStrafeTilt - strafeTilt) * Math.min(1, dt * 12);
        landDip = Math.max(0, landDip - dt * 0.65);

        weaponRecoil = vm.z;      // 용수철 값(살짝 앞으로 넘쳤다 제자리)
        weaponRecoilRot = vm.rx;
        equipAnim = Math.max(0, equipAnim - dt * 4.5);
        slashAnim = Math.max(0, slashAnim - dt * 3.6);
        grenadeWindup = Math.max(0, grenadeWindup - dt * 6.5);
        grenadeFollow = Math.max(0, grenadeFollow - dt * 4.5);

        let reloadY = 0, reloadRotX = 0, reloadRotZ = 0;
        if (player.reloading) {
          const dur = Math.max(0.4, currentWeapon()?.reload || 1.2);
          reloadProgress = Math.min(1, reloadProgress + dt / dur);
          const wave = Math.sin(reloadProgress * Math.PI);
          const magPop = Math.sin(reloadProgress * Math.PI * 3) * 0.04;
          reloadY = -0.18 * wave + magPop;
          reloadRotX = -0.52 * wave;
          reloadRotZ = 0.48 * wave;
        }

        if (inspectTimer > 0) {
          if (player.ads || player.reloading || player.dashTimer > 0) {
            inspectTimer = 0;
          } else {
            inspectTimer = Math.max(0, inspectTimer - dt);
          }
        }

        let inspectX = 0, inspectY = 0, inspectZ = 0;
        let inspectRotX = 0, inspectRotY = 0, inspectRotZ = 0;
        if (inspectTimer > 0) {
          const p = 1 - inspectTimer / INSPECT_DURATION;
          const rampIn = Math.min(1, p / 0.18);
          const rampOut = Math.min(1, (1 - p) / 0.22);
          const env = Math.sin(rampIn * Math.PI * 0.5) * Math.sin(rampOut * Math.PI * 0.5);
          const sway = Math.sin(p * Math.PI * 2);
          const isMelee = currentWeapon()?.melee;
          inspectX = -0.09 * env;
          inspectY = (isMelee ? 0.03 : 0.06) * env;
          inspectZ = 0.07 * env;
          inspectRotX = 0.22 * env + sway * 0.08 * env;
          inspectRotY = (isMelee ? 1.15 : 0.96) * env + sway * 0.28 * env;
          inspectRotZ = -0.34 * env + sway * 0.14 * env;
        }

        // 휴대폰: 오른쪽 아래 버튼(점프·슬라이드·앉기) 밑에 총이 깔리지 않게 가운데·위쪽으로
        const vmMob = document.body.classList.contains("nd-mobile");
        // 2라운드: 휴대폰 총을 오른쪽으로(총구 불꽃이 조준점에 걸치지 않게), 총을 조금 올리고 앞으로 내밀어 양손이 보이게
        const adsX = player.ads ? 0 : (vmMob ? 0.215 : 0.24);
        const adsY = player.ads ? -0.17 : (vmMob ? -0.185 : -0.2);
        const bobX = wish.lengthSq() > 0 ? Math.cos(walkBobTime * 0.5) * 0.022 : Math.sin(idleBreath) * 0.005;
        const bobY = wish.lengthSq() > 0 ? Math.sin(walkBobTime) * 0.024 : Math.cos(idleBreath * 2) * 0.004;
        const isFist = currentWeapon()?.id === "fist";
        const isKatana = currentWeapon()?.id === "katana";
        const slashP = slashAnim > 0 ? (1 - slashAnim) : 0;
        const swingCurve = slashAnim > 0 ? Math.sin(slashP * Math.PI) : 0;
        // Katana: huge top-to-bottom vertical cleave (overhead windup -> deep downward sweep)
        const katanaSweep = slashAnim > 0 ? Math.min(1, slashP / 0.72) : 0;
        const katanaEase = katanaSweep * katanaSweep * (3 - 2 * katanaSweep);
        const katanaFade = slashAnim > 0 ? Math.min(1, slashAnim / 0.28) : 0;

        const meleeX = isFist
          ? (slashAnim > 0.72 ? (slashAnim - 0.72) * 0.45 : -swingCurve * 0.42)
          : (isKatana ? (0.08 - katanaEase * 0.52) * katanaFade : -slashAnim * 0.34);
        const meleeY = isFist
          ? swingCurve * 0.06
          : (isKatana ? (0.34 - katanaEase * 0.74) * katanaFade : 0);
        const meleeZ = isFist
          ? -swingCurve * 0.28
          : (isKatana ? -swingCurve * 0.32 : 0);
        const meleeRotX = isFist
          ? swingCurve * 0.15
          : (isKatana ? (0.70 - katanaEase * 2.45) * katanaFade : 0);
        const meleeRotY = isFist
          ? swingCurve * 0.95
          : (isKatana ? (0.15 + katanaEase * 0.75) * katanaFade : slashAnim * 1.35);
        const meleeRotZ = isFist
          ? swingCurve * 0.85
          : (isKatana ? (-0.32 + katanaEase * 0.85) * katanaFade : 0);

        // 한 발마다 장전 동작: 진행도 p(0~1) 안에서 종 모양으로 움직였다 돌아옴
        let cyX = 0, cyY = 0, cyZ = 0, cyRX = 0, cyRZ = 0;
        if (cycleT >= 0) {
          cycleT += dt;
          const p = cycleT / cycleDur;
          if (p >= 1 || cycleKind !== currentWeapon()?.cycle) cycleT = -1;
          else {
            const bell = (a, b) => (p <= a || p >= b) ? 0 : Math.sin(Math.PI * (p - a) / (b - a));
            if (cycleKind === "bolt") {
              const k = bell(0.16, 0.9);
              cyRZ = k * 0.55; cyRX = -k * 0.1; cyY = -k * 0.06; cyX = -k * 0.04; cyZ = bell(0.35, 0.7) * 0.05;   // 총을 옆으로 기울이고 노리쇠를 뒤로
              if (!cycleEjected && p > 0.45) { cycleEjected = true; spawnCasing("rifle"); }
            } else if (cycleKind === "pump") {
              const k = bell(0.22, 0.82);
              cyZ = k * 0.1; cyRX = k * 0.07; cyRZ = k * 0.08;   // 펌프를 당겼다 밀기
              if (!cycleEjected && p > 0.48) { cycleEjected = true; spawnCasing("shell"); }
            } else if (cycleKind === "hammer") {
              const k = bell(0.3, 0.85);
              cyRX = k * 0.12; cyY = k * 0.015;   // 엄지로 공이치기를 젖히는 작은 들림
            }
          }
        }
        weaponMesh.position.x = adsX + bobX + inspectX + meleeX + cyX;
        weaponMesh.position.y = adsY + bobY + reloadY + inspectY - landDip * 1.3 - equipAnim * 0.18 + grenadeWindup * 0.11 - grenadeFollow * 0.22 + meleeY + cyY;
        weaponMesh.position.z = (player.ads ? -0.44 : -0.48) + inspectZ + weaponRecoil * 1.55 + grenadeWindup * 0.18 - grenadeFollow * 0.28 + meleeZ + cyZ;
        weaponMesh.rotation.set(
          reloadRotX + inspectRotX + weaponRecoilRot * 1.25 - grenadeWindup * 0.55 + grenadeFollow * 0.95 + meleeRotX + cyRX,
          (player.ads ? 0 : 0.035) + inspectRotY + meleeRotY + vm.ry,
          reloadRotZ + inspectRotZ + strafeTilt * 1.35 + meleeRotZ + cyRZ + vm.rz
        );

      }

      updateBots(dt);
      updateRemotes(dt);
      broadcastMyState();
    } else if (!inMatch && camera) {
      // Live 3D Lobby Camera Orbit over the selected arena
      const t = performance.now() * 0.00018;
      camera.position.set(Math.sin(t) * 28, 12.5, Math.cos(t) * 28);
      camera.lookAt(0, 2.5, 0);
    }

    // Live FPS Counter
    animate.fpsFrames = (animate.fpsFrames || 0) + 1;
    animate.fpsTimer = (animate.fpsTimer || 0) + dt;
    if (animate.fpsTimer >= 0.5) {
      const fps = Math.round(animate.fpsFrames / animate.fpsTimer);
      const modePrefix = ladder ? `연승 도전 · ${ladder.score.toLocaleString()}점` : modeLabel();
      // 장르 1위 기준 1라운드: FPS 숫자는 디버그 주소(#nddebug)에서만
      document.getElementById("hud-mode-tag").textContent = DEBUG_HUD ? `${modePrefix} · ${fps} FPS` : modePrefix;
      syncRotateGate();
      animate.fpsFrames = 0;
      animate.fpsTimer = 0;
    }

    updateEnemyHpBars();
    if (inMatch) updateTeamAuras();
    updateFragArc();

    // Update Pooled Moving Bullet Bolts
    for (let i = activeBolts.length - 1; i >= 0; i--) {
      const b = activeBolts[i];
      const step = b.speed * dt;
      b.mesh.position.addScaledVector(b.dir, step);
      b.remaining -= step;
      if (b.remaining <= 0) {
        b.mesh.visible = false;
        b.active = false;
        activeBolts.splice(i, 1);
      }
    }

    // Update Pooled Tracers
    for (let i = activeTracers.length - 1; i >= 0; i--) {
      const tr = activeTracers[i];
      tr.life -= dt;
      if (tr.life <= 0) {
        tr.line.visible = false;
        tr.active = false;
        activeTracers.splice(i, 1);
      }
    }

    // Update Pooled Grenades (Spin + Wall/Floor Bounce + PvP & Bot Splash)
    for (let i = activeGrenades.length - 1; i >= 0; i--) {
      const g = activeGrenades[i];
      g.vel.y -= 18 * dt;
      const gx = g.mesh.position.x + g.vel.x * dt;
      const gz = g.mesh.position.z + g.vel.z * dt;
      if (collides(gx, g.mesh.position.z, 0.2, g.mesh.position.y)) g.vel.x *= -0.55;
      else g.mesh.position.x = gx;
      if (collides(g.mesh.position.x, gz, 0.2, g.mesh.position.y)) g.vel.z *= -0.55;
      else g.mesh.position.z = gz;
      g.mesh.position.y += g.vel.y * dt;
      g.mesh.rotation.x += dt * 10;
      g.mesh.rotation.z += dt * 8;
      const gFloor = getFloorHeightAt(g.mesh.position.x, g.mesh.position.z, g.mesh.position.y - 0.2) + 0.2;   // 경사로·상자 위에서도 튐
      if (g.mesh.position.y < gFloor) { g.mesh.position.y = gFloor; g.vel.y *= -0.45; g.vel.x *= 0.65; g.vel.z *= 0.65; }
      g.timer -= dt;
      if (g.timer <= 0) {
        window.FPS_AUDIO.explode();
        spawnExplosion(g.mesh.position);
        sendNetMessage({ type: "boom", p: g.mesh.position.toArray() });  // 5락실: 상대 화면에도 폭발이 보이게
        const myTeam = (net.roster.find(r => r.id === net.myId)?.team) || "ally";
        bots.filter(b => b.team !== myTeam && b.alive).forEach(b => {
          const d = b.pos.distanceTo(g.mesh.position);
          if (d < 7.5) { damageBot(b, Math.round(85 * (1 - d / 8.5)), "YOU", false); chipsAtChest(b, g.mesh.position, 6); }
        });
        Object.values(remotePlayers).filter(rp => rp.team !== myTeam && rp.alive).forEach(rp => {
          const d = rp.pos.distanceTo(g.mesh.position);
          if (d < 7.5) {
            const dmg = Math.round(85 * (1 - d / 8.5));
            showPlayerHitFeedback(dmg, false);
            sendNetMessage({ type: "hit", targetId: rp.id, dmg, attacker: "FRAG", killerId: net.myId, isHead: false });
          }
        });
        g.mesh.visible = false;
        g.active = false;
        activeGrenades.splice(i, 1);
      }
    }

    // Update Pooled Katana Slash Afterimage Arcs
    for (let i = activeSlashArcs.length - 1; i >= 0; i--) {
      const sa = activeSlashArcs[i];
      sa.life -= dt;
      const p = 1 - sa.life / sa.maxLife;
      sa.mesh.scale.setScalar(1.0 + p * 0.55);
      sa.mesh.material.opacity = Math.max(0, (1 - p) * sa.startOp);
      if (sa.life <= 0) {
        sa.mesh.visible = false;
        sa.active = false;
        activeSlashArcs.splice(i, 1);
      }
    }

    // Update Pooled Impact Sparks
    for (let i = activeSparks.length - 1; i >= 0; i--) {
      const sp = activeSparks[i];
      sp.vel.y -= (sp.g || 18) * dt;
      sp.mesh.position.addScaledVector(sp.vel, dt);
      sp.mesh.lookAt(sp.mesh.position.x + sp.vel.x, sp.mesh.position.y + sp.vel.y, sp.mesh.position.z + sp.vel.z);
      sp.life -= dt;
      if (sp.life <= 0) {
        sp.mesh.visible = false;
        sp.active = false;
        activeSparks.splice(i, 1);
      }
    }

    // Update Pooled Physical 3D Terrain Debris Chunks (Gravity + Floor Bounce)
    for (let i = activeDebris.length - 1; i >= 0; i--) {
      const db = activeDebris[i];
      db.vel.y -= (db.grav || 22) * dt;   // 탄피(grav 9)는 가볍게 떠서 화면에 잠깐 머묾
      db.mesh.position.addScaledVector(db.vel, dt);
      db.mesh.rotation.x += db.rotVel.x * dt;
      db.mesh.rotation.y += db.rotVel.y * dt;
      db.mesh.rotation.z += db.rotVel.z * dt;
      if (db.mesh.position.y < 0.04) {
        db.mesh.position.y = 0.04;
        db.vel.y *= -0.42;
        db.vel.x *= 0.65;
        db.vel.z *= 0.65;
      }
      db.life -= dt;
      if (db.life <= 0) {
        db.mesh.visible = false;
        db.active = false;
        activeDebris.splice(i, 1);
      }
    }

    // Update Pooled Bullet-Hole Decals
    for (let i = activeDecals.length - 1; i >= 0; i--) {
      const dc = activeDecals[i];
      dc.life -= dt;
      if (dc.life < 1.0) dc.mesh.material.opacity = Math.max(0, dc.life * 0.78);
      if (dc.life <= 0) {
        dc.mesh.visible = false;
        dc.active = false;
        activeDecals.splice(i, 1);
      }
    }

    // Update Pooled Smoke Puffs
    for (let i = activeSmokes.length - 1; i >= 0; i--) {
      const sm = activeSmokes[i];
      if (sm.drag) sm.vel.multiplyScalar(Math.max(0, 1 - sm.drag * dt));
      sm.mesh.position.addScaledVector(sm.vel, dt);
      sm.mesh.scale.addScalar(dt * (sm.grow != null ? sm.grow : 1.4));
      sm.life -= dt;
      const smk = sm.life / sm.maxLife;
      sm.mesh.material.opacity = Math.max(0, Math.min(1, (1 - smk) * 6) * smk * (sm.op != null ? sm.op : 0.55));
      if (sm.life <= 0) {
        sm.mesh.visible = false;
        sm.active = false;
        activeSmokes.splice(i, 1);
      }
    }

    // Update Pooled Explosions
    for (let i = activeExplosions.length - 1; i >= 0; i--) {
      const ex = activeExplosions[i];
      ex.life -= dt;
      const p = 1 - ex.life / ex.maxLife;
      ex.core.scale.setScalar(1.4 + p * 3.2);
      ex.core.material.opacity = Math.max(0, 1 - p);
      if (ex.life <= 0) {
        ex.core.visible = false;
        ex.sphere.visible = false;
        ex.ring.visible = false;
        ex.active = false;
        activeExplosions.splice(i, 1);
      }
    }

    // 5락실: 불덩이·섬광·충격파·그을음 + 폭발 빛
    const _fc = updateFx._c || (updateFx._c = new THREE.Color());
    updateFx(dt, _fc);
    if (expLight && expLightLife > 0) {
      expLightLife -= dt;
      expLight.intensity = Math.max(0, expLightLife / 0.42) ** 1.6 * 14;
    }

    // 총구 불꽃: 라운드가 끝나 멈춰도 사라지게 매 프레임 줄이고, 총구 끝을 따라감(12/11)
    if (muzzleFlashTimer > 0 && muzzleFlashMesh) {
      muzzleFlashTimer -= dt;
      // 프레임이 낮은 기기(20프레임 이하)에서는 한 프레임이 불꽃 시간보다 길어 한 번도 안 그려졌음 → 최소 2프레임은 그림
      if (muzzleFlashTimer <= 0 && muzzleFlashFrames > 0) { muzzleFlashFrames--; muzzleFlashTimer = 0.001; }
      if (muzzleFlashTimer <= 0) { muzzleFlashMesh.visible = false; if (muzzleGlow) muzzleGlow.visible = false; }
      else if (weaponMesh) { weaponMesh.updateMatrix(); muzzleFlashMesh.position.copy(weaponMuzzleLocal).applyMatrix4(weaponMesh.matrix); }
    }
    renderPost();
  }

  // 12/11 BK '셰이더를 생성해서 렌더링': 화면을 다 그린 뒤 한 번 더 손보는 셰이더(그래픽 카드 코드)
  //  선명하게(가장자리 또렷), 색 대비·채도 살짝, 밝은 곳 따뜻·어두운 곳 차갑게, 가장자리 살짝 어둡게, 아주 약한 필름 입자,
  //  총 쏜 순간 화면 아주 살짝 밝아짐. 화면을 덮어 어둡게 하지는 않음(12/13 BK '중간 밝기' — 장면 밝기는 SCENE_KEY 주석 참고). 장면 1번 + 덮는 그림 1번 = 휴대폰도 가벼움.
  let post = null, postFlash = 0;
  const POST_KEY = "neon_duel_post_v1";
  let postOn = (() => { try { return localStorage.getItem(POST_KEY) !== "off"; } catch (e) { return true; } })();
  function ensurePost() {
    if (post) return post;
    if (!renderer.capabilities.isWebGL2) { postOn = false; return null; }
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthBuffer: true });
    const mat = new THREE.ShaderMaterial({
      uniforms: { tDiffuse: { value: rt.texture }, uTexel: { value: new THREE.Vector2(1 / size.x, 1 / size.y) }, uTime: { value: 0 }, uFlash: { value: 0 }, uHit: { value: 0 } },
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform vec2 uTexel; uniform float uTime, uFlash, uHit; varying vec2 vUv;
        float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        void main(){
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          // 선명하게: 주변 4점과의 차이를 조금 더함
          vec3 n = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb
                 + texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb;
          c = max(c + (c - n * 0.25) * 0.38, 0.0);
          // 총 쏜 순간 아주 살짝 밝게
          c *= 1.0 + uFlash * 0.10;
          // 색: 채도 +10%, 밝은 곳 따뜻하게, 어두운 곳 살짝 푸르게
          // 대비: 중간 밝기 기준으로 어두운 곳은 조금 더 어둡게, 밝은 곳은 그대로(물체가 바닥에서 떠 보이게)
          c = 0.18 * pow(c / 0.18 + 1e-4, vec3(1.12));
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(vec3(l), c, 1.14);
          float hl = smoothstep(0.35, 1.2, l);
          c *= mix(vec3(0.97, 0.99, 1.04), vec3(1.04, 1.01, 0.96), hl);
          // 가장자리 살짝 어둡게 + 맞았을 때 가장자리 붉게
          vec2 q = vUv - 0.5; float v = dot(q, q);
          c *= 1.0 - 0.32 * smoothstep(0.12, 0.55, v);
          c = mix(c, c * vec3(1.25, 0.55, 0.55), uHit * smoothstep(0.08, 0.45, v));
          // 아주 약한 필름 입자(움직임)
          c += (hash(vUv * 1000.0 + fract(uTime) * 61.0) - 0.5) * 0.018;
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false, toneMapped: true
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat);
    quad.frustumCulled = false;
    const qs = new THREE.Scene(); qs.add(quad);
    const qc = new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1);
    post = { rt, mat, qs, qc, w: size.x, h: size.y };
    return post;
  }
  function renderPost() {
    if (!postOn || !ensurePost()) { renderer.render(scene, camera); return; }
    const size = renderer.getDrawingBufferSize(_postSize);
    if (size.x !== post.w || size.y !== post.h) {
      post.rt.setSize(size.x, size.y); post.w = size.x; post.h = size.y;
      post.mat.uniforms.uTexel.value.set(1 / size.x, 1 / size.y);
    }
    const u = post.mat.uniforms;
    u.uTime.value = performance.now() / 1000;
    u.uFlash.value = muzzleFlashTimer > 0 ? 1.8 : 0;
    postFlash = Math.max(0, postFlash - 0.06);
    u.uHit.value = postFlash;
    renderer.setRenderTarget(post.rt);
    renderer.render(scene, camera);
    renderer.setRenderTarget(null);
    renderer.render(post.qs, post.qc);
  }
  const _postSize = new THREE.Vector2();

  function updateFx(dt, c) {
    for (let i = activeFx.length - 1; i >= 0; i--) {
      const f = activeFx[i];
      f.life -= dt;
      const p = 1 - Math.max(0, f.life) / f.maxLife;
      if (f.kind === "fireballs") {
        f.vel.multiplyScalar(Math.max(0, 1 - 2.2 * dt));
        f.vel.y += 1.2 * dt;
        f.mesh.position.addScaledVector(f.vel, dt);
        f.mesh.scale.setScalar(f.s0 + (f.s1 - f.s0) * (1 - (1 - p) * (1 - p)));
        f.mesh.material.color.copy(fireColor(p * 1.05, c));
        f.mesh.material.opacity = Math.max(0, 1 - p * p);
      } else if (f.kind === "flashes") {
        f.mesh.scale.setScalar(f.s0 + (f.s1 - f.s0) * p);
        f.mesh.material.opacity = Math.max(0, 1 - p);
      } else if (f.kind === "shocks") {
        f.mesh.scale.setScalar(f.s0 + (f.s1 - f.s0) * (1 - (1 - p) * (1 - p)));
        f.mesh.material.opacity = Math.max(0, f.op * (1 - p));
      } else if (f.kind === "scorches") {
        f.mesh.material.opacity = f.life < 2 ? Math.max(0, f.op * f.life / 2) : f.op;
      }
      if (f.life <= 0) {
        f.mesh.visible = false;
        f.active = false;
        activeFx.splice(i, 1);
      }
    }
  }

  function isMobileActive() {
    if (mobileMode === "on") return true;
    if (mobileMode === "off") return false;
    // Only auto-enable mobile touch UI on actual phone/tablet viewports, NOT Windows touchscreen laptops!
    const isNarrow = window.innerWidth <= 900 || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent);
    return isNarrow && (("ontouchstart" in window) || navigator.maxTouchPoints > 0);
  }

  window.addEventListener("resize", () => { if (inMatch) updateMobileUI(); });
  // 장르 1위 기준 1라운드: 휴대폰을 세로로 든 채 경기에 들어가면 HUD 가 겹쳤음 → 세로면 '가로로 돌려 주세요' 전체 안내를 띄우고
  // 경기를 멈춰 둔다(혼자 하는 판). 가로로 돌리면 바로 이어짐. 친구 방은 한 명만 멈출 수 없어 안내만 띄움.
  let rotateHeld = false;
  function syncRotateGate() {
    const el = document.getElementById("rotate-overlay");
    if (!el) return;
    const ended = !document.getElementById("end-overlay").classList.contains("hidden");
    const need = inMatch && !ended && isMobileActive() && window.innerHeight > window.innerWidth * 1.05;
    if (need === !el.classList.contains("hidden")) return;
    el.classList.toggle("hidden", !need);
    document.body.classList.toggle("nd-rotate", need);
    if (need) {
      rotateHeld = true; matchPaused = true;
      for (const k in keys) keys[k] = false;
      mouseDown = false;
      const m = document.getElementById("rotate-msg");
      if (m) m.textContent = isOnlineMatch() ? "친구 방은 멈출 수 없어요. 휴대폰을 가로로 돌려야 조작할 수 있어요." : "경기는 멈춰 두었어요. 휴대폰을 가로로 돌리면 바로 이어집니다.";
    } else if (rotateHeld) {
      rotateHeld = false;
      if (document.getElementById("pause-overlay").classList.contains("hidden")) matchPaused = false;
    }
  }
  window.__ndPaused = () => matchPaused;
  function updateMobileUI() {
    const mc = document.getElementById("mobile-controls");
    if (mc) mc.classList.toggle("hidden", !isMobileActive());
    document.body.classList.toggle("nd-mobile", isMobileActive());
  }

  function requestLock() {
    if (isMobileActive()) return;
    document.getElementById("game-canvas").requestPointerLock?.();
  }

  // PeerJS 4-Player Room System
  function sendNetMessage(msg) {
    if (net.isHost) {
      Object.values(net.conns).forEach(c => { if (c.open) c.send(msg); });
    } else if (net.hostConn && net.hostConn.open) {
      net.hostConn.send(msg);
    }
  }

  let lastNetSent = 0;
  function broadcastMyState() {
    if (net.roster.length <= 1) return;
    const now = performance.now();
    if (now - lastNetSent < 40) return;
    lastNetSent = now;
    sendNetMessage({
      type: "state",
      id: net.myId,
      x: player.pos.x, y: player.pos.y - 1.7, z: player.pos.z,
      yaw: player.yaw, hp: player.hp, alive: player.alive, r: roundNum, c: crouchAmt > 0.5 ? 1 : 0, t: net.isHost ? Math.round(roundTimer * 10) / 10 : undefined
    });
  }

  const ICE_CONFIG = { iceServers: [{ urls: "stun:stun.l.google.com:19302" }, { urls: "stun:stun1.l.google.com:19302" }] };
  const lastHitBySender = {};

  function handleNetMessage(msg, fromId) {
    if (!msg || typeof msg !== "object") return;
    if (net.isHost && msg.type !== "roster" && msg.type !== "start" && msg.type !== "ping" && msg.type !== "pong") {
      // Relay to other guests
      Object.entries(net.conns).forEach(([cid, c]) => {
        if (cid !== fromId && c.open) c.send(msg);
      });
    }

    if (msg.type === "ping") {
      const targetConn = net.isHost ? net.conns[fromId] : net.hostConn;
      if (targetConn?.open) targetConn.send({ type: "pong", ts: msg.ts });
    } else if (msg.type === "pong") {
      const rtt = Math.max(1, Math.round(performance.now() - (msg.ts || 0)));
      const pEl = document.getElementById("hud-ping");
      if (pEl) pEl.textContent = `${rtt}ms`;
    } else if (msg.type === "roster") {
      // 5락실: 다른 사람이 보낸 명단은 모양을 확인하고 이름을 자른다(사이트와 같은 주소라 글자 주입 차단)
      if (!Array.isArray(msg.roster)) return;
      net.roster = msg.roster.slice(0, 4).map(r => ({ id: String(r && r.id || "").slice(0, 64), name: String(r && r.name || "PLAYER").slice(0, 16), team: r && r.team === "enemy" ? "enemy" : "ally", slot: Number(r && r.slot) || 0, skin: safeSkin(r && r.skin) }));
      renderRoster();
    } else if (msg.type === "start") {
      cfg.mode = msg.mode;
      cfg.map = msg.map;
      startMatch();
    } else if (msg.type === "state") {
      const rp = remotePlayers[msg.id];
      if (rp) {
        const cx = Math.max(-47, Math.min(47, Number(msg.x) || 0));
        const cy = Math.max(-2, Math.min(35, Number(msg.y) || 0));
        const cz = Math.max(-47, Math.min(47, Number(msg.z) || 0));
        // 5락실: 받은 위치로 바로 순간이동하지 않고 매 프레임 부드럽게 따라감(끊겨 보이던 문제)
        const far = !rp.tgt || rp.pos.distanceToSquared(new THREE.Vector3(cx, cy, cz)) > 64;
        rp.tgt = rp.tgt || new THREE.Vector3();
        rp.tgt.set(cx, cy, cz);
        rp.tgtYaw = (Number(msg.yaw) || 0) + Math.PI;
        rp.crouch = msg.c === 1;
        if (far) { rp.pos.copy(rp.tgt); rp.mesh.group.rotation.y = rp.tgtYaw; }
        const prevHp = rp.hp;
        rp.hp = Math.max(0, Math.min(100, Number(msg.hp) || 0));
        const wasAlive = rp.alive;
        rp.alive = !!msg.alive;
        if (rp.alive && rp.hp < prevHp) {
          rp.mesh.playHit?.();
          if (!(performance.now() - (rp.myHitAt || 0) < 400)) chipsAtChest(rp, null);   // 내가 맞힌 건 이미 맞은 자리에 조각이 나옴
        }
        if (wasAlive && !rp.alive && rp.mesh.playDeath?.()) rp.dyingT = 1.6;
        rp.mesh.group.visible = rp.alive || rp.dyingT > 0;
        // 5락실: 상대 사람이 쓰러지면 내 화면에서도 라운드 종료 판정(전에는 쓰러진 쪽만 다음 라운드로 넘어감)
        if (wasAlive && !rp.alive && roundActive && Number(msg.r) === roundNum) checkRoundEnd();
        // 방장 시계에 맞춤(한쪽이 잠깐 멈췄다 와도 시간이 어긋나지 않게)
        if (!net.isHost && fromId === net.roomCode && Number.isFinite(Number(msg.t)) && msg.t !== null && Number(msg.r) === roundNum && roundActive) {
          const ht = Number(msg.t);
          if (Math.abs(ht - roundTimer) > 1) roundTimer = Math.max(0, Math.min(90, ht));
        }
      }
    } else if (msg.type === "round") {
      if (net.isHost) return;
      const n = Math.max(1, Math.min(99, Number(msg.n) || roundNum + 1));
      applyRoundResult(!!msg.blueWon, Math.max(0, Math.min(5, Number(msg.a) || 0)), Math.max(0, Math.min(5, Number(msg.e) || 0)), n);
    } else if (msg.type === "boom") {
      const v = msg.p;
      if (!(Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) < 500))) return;
      const now = performance.now();
      if (now - (handleNetMessage._boom || 0) < 300) return;
      handleNetMessage._boom = now;
      window.FPS_AUDIO.explode();
      spawnExplosion(new THREE.Vector3(v[0], v[1], v[2]));
    } else if (msg.type === "tracer") {
      const okv = v => Array.isArray(v) && v.length === 3 && v.every(n => Number.isFinite(n) && Math.abs(n) < 500);
      if (!okv(msg.s) || !okv(msg.e)) return;
      spawnTracer(new THREE.Vector3(...msg.s), new THREE.Vector3(...msg.e), (Number(msg.color) >>> 0) & 0xffffff);
      nearMissCheck(new THREE.Vector3(...msg.s), new THREE.Vector3(...msg.e));
      // 다른 사람 총소리: 멀수록 작고 먹먹하게(총 종류는 쏜 사람 것)
      if (typeof msg.w === "string" && WEAPONS[msg.w] && !WEAPONS[msg.w].melee) window.FPS_AUDIO.shootAt?.(msg.w, camera.position.distanceTo(new THREE.Vector3(...msg.s)));
    } else if (msg.type === "hit" && msg.targetId === net.myId) {
      // Anti-cheat sanity bounds & hit rate-limiting
      const now = performance.now();
      if (now - (lastHitBySender[fromId] || 0) < 55) return;
      lastHitBySender[fromId] = now;
      const safeDmg = Math.max(1, Math.min(180, Math.round(Number(msg.dmg) || 0)));
      const fromPos = remotePlayers[fromId]?.pos || null;
      damagePlayer(safeDmg, msg.attacker || "ENEMY", msg.killerId, !!msg.isHead, fromPos);
    } else if (msg.type === "kill" && msg.killerId === net.myId) {
      showElimBanner(msg.victimName || "ENEMY", !!msg.isHead);
      addKillFeed("YOU", msg.victimName || "ENEMY", true);
      recordMissionProgress("kill");
      if (msg.isHead) recordMissionProgress("head");
    }
  }

  function renderRoster() {
    const el = document.getElementById("room-roster");
    const st = document.getElementById("room-status");
    if (net.roster.length === 0) {
      el.classList.add("hidden");
      return;
    }
    el.classList.remove("hidden");
    st.textContent = `방 코드: ${net.roomCode} (${net.roster.length}/4명 접속 중 · 1대1은 2명, 2대2는 4명이 모이면 시작)`;
    el.innerHTML = net.roster.map(r => `
      <div class="roster-slot ${r.team === "enemy" ? "red" : ""}">
        <strong>${escHtml(r.name)}</strong> (${r.team === "ally" ? "BLUE" : "RED"})
      </div>
    `).join("");
  }

  function createRoom(customCode = null, retryCount = 0) {
    if (!window.Peer) return alert("멀티플레이 모듈을 불러오는 중입니다.");
    const code = customCode || ("ND" + Math.floor(100000 + Math.random() * 900000));
    if (net.peer) { pubClose(); net.peer.destroy(); }
    document.getElementById("room-status").textContent = "방 생성 중... (시그널링 서버 연결 중)";
    net.peer = new Peer(code, { config: ICE_CONFIG });
    net.isHost = true;
    net.roomCode = code;
    net.myId = code;
    net.conns = {};
    net.roster = [{ id: code, name: career.nick || "HOST (나)", team: "ally", slot: 0, skin: safeSkin(cfg.skin) }];

    net.peer.on("open", () => {
      document.getElementById("room-code-input").value = code;
      renderRoster();
      pubAnnounce();
    });

    net.peer.on("error", err => {
      if (err?.type === "unavailable-id" && !customCode && retryCount < 3) {
        createRoom(null, retryCount + 1);
        return;
      }
      document.getElementById("room-status").textContent = `방 생성 오류 (${err?.type || "네트워크 확인"}): HTTPS 환경 및 방화벽을 확인하세요.`;
    });

    net.peer.on("connection", conn => {
      if (net.roster.length >= 4) { conn.close(); return; }
      net.conns[conn.peer] = conn;
      const registerGuest = (guestName, guestSkin) => {
        if (net.roster.some(r => r.id === conn.peer)) return;
        const slot = net.roster.length;
        const team = slot % 2 === 1 ? "enemy" : "ally";
        net.roster.push({ id: conn.peer, name: guestName || `PLAYER ${slot + 1}`, team, slot, skin: safeSkin(guestSkin) });
        cfg.mode = net.roster.length > 2 ? "2v2" : "1v1";
        sendNetMessage({ type: "roster", roster: net.roster });
        renderRoster();
        pubAnnounce();
      };
      conn.on("open", () => registerGuest(null));
      conn.on("data", data => {
        if (data?.type === "hello") {
          const existing = net.roster.find(r => r.id === conn.peer);
          if (existing) {
            if (data.name) existing.name = String(data.name).slice(0, 12);
            existing.skin = safeSkin(data.skin);
            sendNetMessage({ type: "roster", roster: net.roster });
            renderRoster();
          } else {
            registerGuest(data.name, data.skin);
          }
          return;
        }
        handleNetMessage(data, conn.peer);
      });
      conn.on("close", () => {
        delete net.conns[conn.peer];
        net.roster = net.roster.filter(r => r.id !== conn.peer);
        sendNetMessage({ type: "roster", roster: net.roster });
        renderRoster();
        pubAnnounce();
      });
    });
  }

  function joinRoom(customCode = null, onFail = null) {
    const code = (customCode || document.getElementById("room-code-input").value).trim().toUpperCase();
    if (!code || !window.Peer) return alert("방 코드를 입력하세요.");
    if (net.peer) { pubClose(); net.peer.destroy(); }
    net.peer = new Peer(undefined, { config: ICE_CONFIG });
    net.isHost = false;
    net.roomCode = code;
    document.getElementById("room-status").textContent = `${code} 방에 연결 중...`;

    let connected = false;
    net.peer.on("open", myId => {
      net.myId = myId;
      const conn = net.peer.connect(code, { reliable: true });
      net.hostConn = conn;
      conn.on("open", () => {
        connected = true;
        conn.send({ type: "hello", name: career.nick || "GUEST", skin: safeSkin(cfg.skin) });
        document.getElementById("room-status").textContent = `${code} 방 접속 완료! 방장이 시작하길 기다리는 중...`;
      });
      conn.on("data", data => handleNetMessage(data, code));
      conn.on("close", () => {
        document.getElementById("room-status").textContent = "방장과의 연결이 종료되었습니다.";
      });
      setTimeout(() => {
        if (!connected) {
          if (onFail) onFail();
          else document.getElementById("room-status").textContent = `${code} 방에 응답이 없습니다. 방 코드와 네트워크(HTTPS)를 확인하세요.`;
        }
      }, 3500);
    });
    net.peer.on("error", err => {
      if (!connected) {
        if (onFail) onFail();
        else document.getElementById("room-status").textContent = `접속 실패 (${err?.type || "연결 오류"}): 방 코드를 다시 확인하세요.`;
      }
    });
  }

  // 5락실 공개방 목록(BK 12/5): 방장이 '공개방'을 켜면 15초마다 /api/duelrooms 에 이름표를 올리고, 다른 사람은 목록에서 바로 참가.
  // 연결은 그대로 기기끼리(PeerJS). 경기 중·방이 가득 차면 목록에서 빠짐.
  const PUB_API = "/api/duelrooms";
  let publicRoom = false;
  const MAP_KO = { dock: "네온 컨테이너", court: "사이버 코트", sky: "스카이 아레나", forest: "에메랄드 숲", desert: "선셋 유적" };
  function pubPost(k, body) {
    try {
      return fetch(`${PUB_API}?k=${k}`, { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify(body), keepalive: true }).then(r => r.json()).catch(() => null);
    } catch (e) { return Promise.resolve(null); }
  }
  function pubAnnounce() {
    if (!publicRoom || !net.isHost || !net.roomCode || !net.peer || net.peer.destroyed || inMatch) return;
    pubPost("open", { c: net.roomCode, n: career.nick || "HOST", m: net.roster.length > 2 ? "2v2" : "1v1", map: cfg.map, p: net.roster.length }).then(r => {
      if (r && r.ok === false && r.error === "limit") setRoomNote("공개방은 한 사람이 2개까지만 열 수 있어요.");
    });
  }
  function pubClose() {
    if (!net.isHost || !net.roomCode) return;
    pubPost("close", { c: net.roomCode });
  }
  function setRoomNote(t) { const el = document.getElementById("room-list-note"); if (el) el.textContent = t; }
  async function refreshRoomList() {
    const el = document.getElementById("room-list");
    if (!el) return;
    let rooms = null;
    try { const r = await fetch(PUB_API, { cache: "no-store" }); if (r.ok) rooms = (await r.json()).rooms; } catch (e) {}
    if (!Array.isArray(rooms)) { el.innerHTML = ""; setRoomNote("방 목록을 불러오지 못했어요. 방 코드로 참가할 수는 있어요."); return []; }
    const mine = net.isHost ? net.roomCode : "";
    rooms = rooms.filter(r => r.c !== mine);
    setRoomNote(rooms.length ? `열린 공개방 ${rooms.length}개` : "지금 열린 공개방이 없어요. '공개방으로 열기'를 켜고 방을 만들어 보세요.");
    el.innerHTML = rooms.map(r => `
      <div class="room-row">
        <span class="room-row-name">${escHtml(r.n)}</span>
        <span class="room-row-meta">${escHtml(MAP_KO[r.map] || r.map)} · ${Number(r.p) || 1}/4명</span>
        <button class="opt-btn room-row-join" data-code="${escHtml(r.c)}">들어가기</button>
      </div>`).join("");
    el.querySelectorAll(".room-row-join").forEach(b => b.addEventListener("click", () => {
      document.getElementById("room-code-input").value = b.dataset.code;
      joinRoom(b.dataset.code);
    }));
    return rooms;
  }
  setInterval(() => {
    if (publicRoom && net.isHost) pubAnnounce();
    const panel = document.querySelector('[data-tab-panel="party"]');
    if (!inMatch && panel && panel.classList.contains("active") && !document.hidden && !(net.roster.length > 1)) refreshRoomList();
  }, 15000);
  window.addEventListener("pagehide", () => { if (publicRoom) pubClose(); });

  // 빠른 매칭: 공개방 목록에서 자리가 있는 방에 들어가고, 없으면 공개방을 새로 연다.
  async function quickMatch() {
    switchLobbyTab("party");
    document.getElementById("room-status").textContent = "⚡ 열린 공개방을 찾는 중...";
    const rooms = await refreshRoomList();
    const pick = (rooms || []).find(r => (Number(r.p) || 1) < 4);
    const openOwn = () => {
      publicRoom = true;
      const cb = document.getElementById("room-public"); if (cb) cb.checked = true;
      createRoom();
      document.getElementById("room-status").textContent = "⚡ 공개방을 열었어요. 누가 들어오면 시작할 수 있어요.";
    };
    if (pick) joinRoom(pick.c, openOwn); else openOwn();
  }

  setInterval(() => {
    if (!inMatch) return;
    if (net.isHost && Object.keys(net.conns).length > 0) {
      sendNetMessage({ type: "ping", ts: performance.now() });
    } else if (!net.isHost && net.hostConn?.open) {
      net.hostConn.send({ type: "ping", ts: performance.now() });
    }
  }, 2000);

  function switchLobbyTab(tabId) {
    document.querySelectorAll("[data-lobby-tab]").forEach(b => b.classList.toggle("active", b.dataset.lobbyTab === tabId));
    document.querySelectorAll("[data-tab-panel]").forEach(p => p.classList.toggle("active", p.dataset.tabPanel === tabId));
  }

  // 12/6 내 캐릭터 꾸미기: 같은 마네킹 몸 + 색·소품, 저장하고 방에 있으면 상대에게 알림.
  // 12/6 BK '코인 상점을 만들자 다양하게': 값 있는 항목은 5락실 코인(무료로 모으는 것, 팔지 않음)으로 삼.
  // 가진 것·고른 것은 부모 페이지 Bonus(g:duel:<k>:<id>, gi duel:<k>)가 기준 → 5락실 게임 상점에서 바꿔도 같게 보임.
  function initAvatarEditor() {
    const A = window.GAME_ASSETS;
    const rows = document.getElementById("av-rows");
    const cv = document.getElementById("av-preview");
    const coinEl = document.getElementById("av-coins");
    if (!rows || !cv || !A.AVATAR) return;
    const bonus = () => { try { const B = window.parent !== window && window.parent.Bonus; return B && B.setGitem ? B : null; } catch (e) { return null; } };
    const owns = (k, it) => {
      if (!it.p) return true;
      const B = bonus();
      try { return !!(B && B.state().own["g:duel:" + k + ":" + it.id]); } catch (e) { return false; }
    };
    const save = () => { try { localStorage.setItem("neon_duel_avatar_v1", cfg.skin); } catch (err) {} };
    const announce = () => {
      if (net.isHost && net.roster[0]) { net.roster[0].skin = cfg.skin; sendNetMessage({ type: "roster", roster: net.roster }); }
      else if (net.hostConn && net.hostConn.open) net.hostConn.send({ type: "hello", name: career.nick || "GUEST", skin: cfg.skin });
    };
    // 5락실 쪽에서 고른 것(gitem)을 따르고, 안 가진 유료 항목은 무료 기본으로 되돌림
    const syncOwned = () => {
      if (A.avatarReady && !A.avatarReady()) return false;
      const AV = A.AVATAR, a = A.parseAvatar(cfg.skin), B = bonus();
      const idx = a.idx.slice();
      AV.slots.forEach((sl, i) => {
        let eq = "";
        try { eq = B ? B.gitem("duel", sl.k) || "" : ""; } catch (e) {}
        const j = eq ? sl.items.findIndex(it => it.id === eq) : -1;
        if (j >= 0) idx[i] = j;
        else if (sl.items[idx[i]].p > 0) idx[i] = 0;   // 5락실에서 '기본'으로 바꿨거나 안 가진 것
      });
      const str = safeSkin(idx.join("."));
      if (str !== cfg.skin) { cfg.skin = str; save(); return true; }
      return false;
    };
    let pending = null;   // 사기 전 한 번 더 누르게(실수 방지)
    // 12/6 BK '코인이 없어도 설정된 상태는 볼 수 있게': 안 가진 것도 눌러서 입어 보기(미리보기만, 저장·상대 전송 안 함)
    let tryIdx = null;
    const viewIdx = () => tryIdx || A.parseAvatar(cfg.skin).idx;
    const msgEl = document.getElementById("av-msg");
    const MSG0 = msgEl ? msgEl.textContent : "";
    const coinsNow = () => { try { const B = bonus(); return B ? B.state().coins : null; } catch (e) { return null; } };
    const draw = () => {
      const AV = A.AVATAR, a = { idx: viewIdx() }, c = coinsNow();
      if (coinEl) coinEl.textContent = c == null ? "5락실에서 열면 코인으로 살 수 있어요" : `🪙 ${c}개`;
      if (msgEl) {
        if (tryIdx) {
          const names = AV.slots.map((sl, i) => sl.items[tryIdx[i]]).filter((it, i) => !owns(AV.slots[i].k, it));
          const sum = names.reduce((n, it) => n + it.p, 0);
          msgEl.innerHTML = `👀 입어 보는 중: ${names.map(it => it.n).join(", ")} (🪙${sum}) · ${c == null ? "5락실에서 열면 살 수 있어요" : "한 번 더 누르면 사요"} <button type="button" id="av-reset" class="av-reset">되돌리기</button>`;
        } else msgEl.textContent = MSG0;
      }
      rows.innerHTML = AV.slots.map((sl, i) => `<div class="av-row"><b>${sl.kn}</b>${sl.items.map((it, j) => {
        const have = owns(sl.k, it), on = a.idx[i] === j, ask = pending && pending.i === i && pending.j === j;
        const price = have || !it.p ? "" : `<small class="av-pr">${ask && bonus() ? "한 번 더 = 사기" : "🪙" + it.p}</small>`;
        const cls = `${it.v ? "av-sw" : "opt-btn"}${on ? " active" : ""}${have ? "" : " locked"}${ask ? " ask" : ""}${it.metal ? " metal" : ""}`;
        const label = it.v ? "" : `${it.icon ? it.icon + " " : ""}${it.n}`;
        const style = it.v ? ` style="background:${it.v}"` : "";
        return `<button type="button" class="${cls}" data-i="${i}" data-j="${j}" title="${it.n}${it.p ? " · 🪙" + it.p : " · 무료"}"${style}>${label}${price}</button>`;
      }).join("")}</div>`).join("");
    };
    let renderer = null, scene = null, cam = null, shown = null, mixer = null, last = 0;
    // 12/6 BK '캐릭터는 돌지 않고 유저가 움직일 수 있게': 저절로 돌지 않음, 끌어서 돌림(마우스·손가락)
    let rotY = 0.5, dragX = null;
    cv.addEventListener("pointerdown", e => { dragX = e.clientX; try { cv.setPointerCapture(e.pointerId); } catch (err) {} e.preventDefault(); });
    cv.addEventListener("pointermove", e => {
      if (dragX == null) return;
      rotY += (e.clientX - dragX) * 0.012; dragX = e.clientX;
      if (shown) shown.group.rotation.y = rotY;
    });
    const endDrag = () => { dragX = null; };
    cv.addEventListener("pointerup", endDrag); cv.addEventListener("pointercancel", endDrag);
    const rebuild = () => {
      if (!scene) return;
      if (shown) scene.remove(shown.group);
      shown = A.createRiggedSoldierMesh("ally", tryIdx ? tryIdx.join(".") : cfg.skin);
      if (!shown) return;
      shown.group.children.forEach(c => { if (c.geometry && c.geometry.type === "RingGeometry") c.visible = false; });
      shown.group.rotation.y = rotY;
      scene.add(shown.group);
      mixer = shown.mixer;
    };
    rows.addEventListener("click", e => {
      const b = e.target.closest("[data-j]");
      if (!b) return;
      const AV = A.AVATAR, i = Number(b.dataset.i), j = Number(b.dataset.j), sl = AV.slots[i], it = sl.items[j];
      if (!sl || !it) return;
      const B = bonus();
      if (!owns(sl.k, it)) {
        // 처음 누르면 입어 보기, 같은 것을 한 번 더 누르면 사기
        if (!B || !pending || pending.i !== i || pending.j !== j) {
          tryIdx = viewIdx().slice(); tryIdx[i] = j;
          pending = { i, j }; draw(); rebuild(); return;
        }
        pending = null;
        if (!B.setGitem("duel", sl.k, it.id)) { draw(); return; }   // 코인 모자람 → 5락실 알림이 뜸
      } else if (B) {
        try { B.setGitem("duel", sl.k, it.p ? it.id : ""); } catch (err) {}
      }
      pending = null;
      const a = A.parseAvatar(cfg.skin), idx = a.idx.slice();
      idx[i] = j;
      cfg.skin = safeSkin(idx.join("."));
      if (tryIdx) {
        tryIdx[i] = j;
        // 입어 보던 것 중 아직 안 산 것이 없으면 미리보기 끝
        if (A.AVATAR.slots.every((sl2, k) => owns(sl2.k, sl2.items[tryIdx[k]]))) {
          const own = tryIdx.map((n, k) => n);
          cfg.skin = safeSkin(own.join(".")); tryIdx = null;
        }
      }
      save(); draw(); rebuild(); announce();
    });
    // 5락실 게임 상점(게임 아래)에서 사거나 바꾸면 로비 탭을 다시 열 때 맞춤
    msgEl?.addEventListener("click", e => {
      if (!e.target.closest("#av-reset")) return;
      tryIdx = null; pending = null; draw(); rebuild();
    });
    document.querySelectorAll('[data-lobby-tab="avatar"]').forEach(t => t.addEventListener("click", () => {
      pending = null; tryIdx = null; rebuild();
      if (syncOwned()) { rebuild(); announce(); }
      draw();
    }));
    A.loadAvatarList().then(() => { syncOwned(); draw(); });
    A.preloadSoldierModel().then(ok => {
      if (!ok) return;
      try {
        renderer = new THREE.WebGLRenderer({ canvas: cv, antialias: true, alpha: true });
        renderer.setPixelRatio(Math.min(2, window.devicePixelRatio || 1));
        renderer.setSize(cv.clientWidth || 150, cv.clientHeight || 195, false);
        renderer.outputColorSpace = THREE.SRGBColorSpace;
      } catch (err) { return; }
      scene = new THREE.Scene();
      scene.add(new THREE.HemisphereLight(0xffffff, 0x8899aa, 1.5));
      const d = new THREE.DirectionalLight(0xffffff, 2.2); d.position.set(2, 4, 4); scene.add(d);
      cam = new THREE.PerspectiveCamera(30, (cv.clientWidth || 150) / (cv.clientHeight || 195), 0.1, 20);
      cam.position.set(0, 1.25, 4.1); cam.lookAt(0, 0.98, 0);
      syncOwned(); draw();
      rebuild();
      const loop = t => {
        requestAnimationFrame(loop);
        if (!cv.offsetParent || inMatch) { last = t; return; }   // 로비에서 보일 때만 그림
        const dt = Math.min(0.05, (t - last) / 1000 || 0); last = t;
        if (shown) {
          if (mixer) mixer.update(dt);
          if (shown.postAnimate) shown.postAnimate(dt, true, 0);
        }
        renderer.render(scene, cam);
      };
      requestAnimationFrame(loop);
    });
  }

  function syncHomeSummary() {
    const mapNames = {
      dock: "📦 네온 컨테이너",
      court: "🏛️ 사이버 코트",
      sky: "☁️ 스카이 아레나",
      forest: "🌲 에메랄드 숲",
      desert: "🏜️ 선셋 유적"
    };
    const mapEl = document.getElementById("home-map-val");
    if (mapEl) mapEl.textContent = mapNames[cfg.map] || cfg.map;
    const loadEl = document.getElementById("home-loadout-val");
    if (loadEl) {
      const pName = wName(WEAPONS[cfg.primary]) || cfg.primary;
      const sName = wName(WEAPONS[cfg.secondary]) || cfg.secondary;
      const mName = wName(WEAPONS[cfg.melee]) || cfg.melee;
      loadEl.textContent = `${pName} · ${sName} · ${mName}`;
    }
  }

  function bindEvents() {
    document.querySelectorAll("[data-lobby-tab]").forEach(b => b.addEventListener("click", () => switchLobbyTab(b.dataset.lobbyTab)));
    // 2라운드: 탭 줄이 넘치면 끝을 흐리게(더 있다는 표시). 끝까지 밀면 흐림이 사라짐
    { const nav = document.querySelector(".lobby-nav");
      if (nav) { const sync = () => { nav.classList.toggle("more-right", nav.scrollLeft + nav.clientWidth < nav.scrollWidth - 4); nav.classList.toggle("more-left", nav.scrollLeft > 4); };
        nav.addEventListener("scroll", sync, { passive: true }); window.addEventListener("resize", sync); setTimeout(sync, 0); setTimeout(sync, 600); } }
    document.querySelectorAll("[data-jump-tab]").forEach(b => b.addEventListener("click", () => switchLobbyTab(b.dataset.jumpTab)));

    document.querySelectorAll("[data-mode]").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll("[data-mode]").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); cfg.mode = b.dataset.mode;
    }));
    document.querySelectorAll("[data-map]").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll("[data-map]").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); cfg.map = b.dataset.map;
      syncHomeSummary();
      if (!inMatch) buildArena(cfg.map);
    }));
    document.querySelectorAll("[data-diff]").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll("[data-diff]").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); cfg.diff = b.dataset.diff;
    }));
    document.querySelectorAll("[data-primary]").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll("[data-primary]").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); cfg.primary = b.dataset.primary;
      syncHomeSummary();
    }));
    document.querySelectorAll("[data-secondary]").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll("[data-secondary]").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); cfg.secondary = b.dataset.secondary;
      syncHomeSummary();
    }));
    document.querySelectorAll("[data-melee]").forEach(b => b.addEventListener("click", () => {
      document.querySelectorAll("[data-melee]").forEach(x => x.classList.remove("active"));
      b.classList.add("active"); cfg.melee = b.dataset.melee;
      syncHomeSummary();
    }));
    initAvatarEditor();

    document.getElementById("sens-slider").addEventListener("input", e => { cfg.sens = Number(e.target.value); });
    const zsEl = document.getElementById("zoomsens-slider");
    if (zsEl) {
      zsEl.value = String(zoomSensMul);
      zsEl.addEventListener("input", e => {
        zoomSensMul = Number(e.target.value);
        try { localStorage.setItem(ZOOMSENS_KEY, String(zoomSensMul)); } catch (err) {}
      });
    }
    const aaBtn = document.getElementById("btn-aim-assist");
    const aaLabel = () => { if (aaBtn) aaBtn.textContent = `🎯 휴대폰 조준 보정: ${aimAssistOn ? "켜짐" : "꺼짐"}`; };
    aaLabel();
    const pfBtn = document.getElementById("btn-post");
    const pfLabel = () => { if (pfBtn) pfBtn.textContent = `🎞 화면 보정(셰이더): ${postOn ? "켜짐" : "꺼짐"}`; };
    pfLabel();
    pfBtn?.addEventListener("click", () => { postOn = !postOn; try { localStorage.setItem(POST_KEY, postOn ? "on" : "off"); } catch (e) {} pfLabel(); });
    aaBtn?.addEventListener("click", () => { aimAssistOn = !aimAssistOn; try { localStorage.setItem(ASSIST_KEY, aimAssistOn ? "on" : "off"); } catch (e) {} aaLabel(); });
    document.getElementById("player-nick-input")?.addEventListener("change", e => {
      career.nick = (e.target.value.trim().toUpperCase() || "ACE").slice(0, 12);
      saveCareer();
    });
    document.getElementById("btn-sfx").addEventListener("click", e => {
      const on = window.FPS_AUDIO.toggle();
      e.target.textContent = on ? "🔊 효과음 ON" : "🔇 효과음 OFF";
    });
    document.getElementById("btn-bgm")?.addEventListener("click", e => {
      const on = window.FPS_AUDIO.toggleBgm();
      e.target.textContent = on ? "🎵 배경음 ON" : "🔇 배경음 OFF";
      if (on && inMatch) window.FPS_AUDIO.startBgm();
    });
    document.getElementById("btn-legal")?.addEventListener("click", () => {
      document.getElementById("legal-overlay")?.classList.remove("hidden");
    });
    document.getElementById("btn-close-legal")?.addEventListener("click", () => {
      document.getElementById("legal-overlay")?.classList.add("hidden");
    });
    document.getElementById("btn-reward-xp")?.addEventListener("click", e => {
      if (rewardClaimed) return;
      rewardClaimed = true;
      addXp(lastMatchXp);
      saveCareer();
      e.target.disabled = true;
      e.target.textContent = `✅ +${lastMatchXp} XP 지급 완료!`;
      const xpEl = document.getElementById("end-xp-text");
      if (xpEl) xpEl.textContent = `보너스 포함 총 +${lastMatchXp * 2} XP 획득!`;
    });
    document.querySelectorAll("[data-scene]").forEach(b => b.addEventListener("click", () => setSceneName(b.dataset.scene)));
    syncSceneUi();
    document.getElementById("btn-quality").addEventListener("click", () => {
      cfg.quality = cfg.quality === "perf" ? "high" : "perf";
      try { localStorage.setItem(QUALITY_KEY, cfg.quality); } catch {}
      applyQualitySettings(inMatch);
    });
    document.getElementById("btn-start-match").addEventListener("click", () => {
      // 5락실: 친구 방은 양 팀 사람 수가 같을 때(2명=1대1, 4명=2대2)만 시작, AI로 채우지 않음
      if (net.roster.length > 1) {
        const st = document.getElementById("room-status");
        if (!net.isHost) {
          switchLobbyTab("party");
          if (st) st.textContent = "방장이 시작하면 같이 시작돼요. 잠시 기다려 주세요.";
          return;
        }
        if (net.roster.length !== 2 && net.roster.length !== 4) {
          switchLobbyTab("party");
          if (st) st.textContent = `지금 ${net.roster.length}명이에요. 양 팀 인원이 같아야 해서 2명(1대1)이나 4명(2대2)일 때 시작할 수 있어요.`;
          return;
        }
        cfg.mode = net.roster.length === 4 ? "2v2" : "1v1";
        sendNetMessage({ type: "start", mode: cfg.mode, map: cfg.map });
      }
      window.FPS_AUDIO.startBgm?.();
      updateMobileUI();
      startMatch();
    });
    document.getElementById("btn-quick-match")?.addEventListener("click", quickMatch);
    document.getElementById("btn-ladder")?.addEventListener("click", () => {
      if (net.roster.length > 1) { const st = document.getElementById("room-status"); switchLobbyTab("party"); if (st) st.textContent = "연승 도전은 혼자 할 때만 돼요. 방에서 나간 뒤 해 주세요."; return; }
      startLadder();
    });
    renderLadderBest();
    document.getElementById("room-public")?.addEventListener("change", e => {
      publicRoom = !!e.target.checked;
      if (publicRoom) pubAnnounce(); else pubClose();
    });
    document.getElementById("btn-room-refresh")?.addEventListener("click", () => refreshRoomList());
    document.querySelector('[data-lobby-tab="party"]')?.addEventListener("click", () => refreshRoomList());
    document.getElementById("btn-quick-match-home")?.addEventListener("click", quickMatch);
    document.getElementById("btn-create-room").addEventListener("click", () => createRoom());
    document.getElementById("btn-join-room").addEventListener("click", () => joinRoom());
    document.getElementById("btn-mobile-toggle").addEventListener("click", e => {
      mobileMode = mobileMode === "auto" ? "on" : (mobileMode === "on" ? "off" : "auto");
      const labels = { auto: "📱 모바일 UI: 자동", on: "📱 모바일 UI: ON", off: "📱 모바일 UI: OFF" };
      e.target.textContent = labels[mobileMode];
      updateMobileUI();
    });
    document.getElementById("btn-rematch").addEventListener("click", e => {
      if (e.currentTarget.dataset.ladder) { startLadder(); return; }
      // 5락실: 친구 방은 방장이 다시 시작해야 모두 같이 시작됨
      if (net.roster.length > 1) {
        document.getElementById("end-overlay").classList.add("hidden");
        document.getElementById("lobby-screen").classList.remove("hidden");
        document.getElementById("btn-start-match").click();
        return;
      }
      startMatch();
    });
    document.getElementById("btn-back-lobby").addEventListener("click", () => {
      document.getElementById("end-overlay").classList.add("hidden");
      document.getElementById("lobby-screen").classList.remove("hidden");
    });
    document.getElementById("btn-resume").addEventListener("click", () => {
      matchPaused = false;
      document.getElementById("pause-overlay").classList.add("hidden");
      requestLock();
    });
    document.getElementById("btn-quit-lobby").addEventListener("click", () => {
      if (ladder && inMatch) { endLadder(false); document.getElementById("pause-overlay").classList.add("hidden"); return; }   // 연승 도전은 그만두면 거기까지 기록
      inMatch = false;
      hideAllEnemyHpBars();
      document.getElementById("pause-overlay").classList.add("hidden");
      document.getElementById("hud").classList.add("hidden");
      document.getElementById("lobby-screen").classList.remove("hidden");
    });

    // 장르 1위 기준 1라운드: 전적 알약 접기(좁은 화면), 5락실로 돌아가기는 로비 머리띠·일시정지 화면 안에서만,
    // 휴대폰 일시정지 버튼(경기 중에는 돌아가기 버튼을 숨기므로 나가는 길을 남김)
    document.getElementById("btn-rec-fold")?.addEventListener("click", e => {
      const open = document.getElementById("rec-fold").classList.toggle("open");
      e.currentTarget.setAttribute("aria-expanded", open ? "true" : "false");
    });
    let siteClose = null;
    try { if (window.parent !== window && typeof window.parent.__dlClose === "function") siteClose = () => window.parent.__dlClose(); } catch (e) {}
    if (siteClose) {
      document.querySelectorAll(".site-exit-btn").forEach(b => { b.classList.remove("hidden"); b.addEventListener("click", () => siteClose()); });
      try { window.parent.__dlOwnExit && window.parent.__dlOwnExit(); } catch (e) {}
    }
    const mPause = document.getElementById("m-btn-pause");
    if (mPause) {
      const openPause = e => {
        e.preventDefault(); e.stopPropagation();
        if (!inMatch || !document.getElementById("end-overlay").classList.contains("hidden")) return;
        matchPaused = true;
        document.getElementById("pause-overlay").classList.remove("hidden");
      };
      mPause.addEventListener("touchstart", openPause, { passive: false });
      mPause.addEventListener("click", openPause);
    }
    document.getElementById("btn-rotate-quit")?.addEventListener("click", () => { document.getElementById("btn-quit-lobby").click(); syncRotateGate(); });
    window.addEventListener("resize", syncRotateGate);
    window.addEventListener("orientationchange", () => setTimeout(syncRotateGate, 60));

    document.addEventListener("pointerlockchange", () => {
      const locked = document.pointerLockElement === document.getElementById("game-canvas");
      if (inMatch && !locked && document.getElementById("end-overlay").classList.contains("hidden")) {
        matchPaused = true;
        document.getElementById("pause-overlay").classList.remove("hidden");
      } else if (locked) {
        matchPaused = false;
        document.getElementById("pause-overlay").classList.add("hidden");
      }
    });

    document.addEventListener("mousemove", e => {
      if (!inMatch || matchPaused) return;
      const locked = document.pointerLockElement === document.getElementById("game-canvas");
      // Work with Pointer Lock OR fallback drag/free-move if browser blocks Pointer Lock
      if (!locked && !mouseDown) return;
      const sens = 0.0024 * cfg.sens * lookZoomScale();
      if (e.movementX || e.movementY) usedTouch = false;
      player.yaw -= e.movementX * sens;
      player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - e.movementY * sens));
      camera.rotation.set(Math.min(1.48, player.pitch + pitchKick), player.yaw, camRoll, "YXZ");
    });

    document.addEventListener("mousedown", e => {
      if (!inMatch || matchPaused) return;
      if (!isMobileActive() && document.pointerLockElement !== document.getElementById("game-canvas")) {
        requestLock();
      }
      if (e.button === 0) { mouseDown = true; firePlayerWeapon(); }
      if (e.button === 2) {
        player.ads = true;
        scopeLvl = 0;
        inspectTimer = 0;
        if (currentWeapon()?.id === "bow") window.FPS_AUDIO.bowDraw();
      }
    });
    document.addEventListener("mouseup", e => {
      if (e.button === 0) mouseDown = false;
      if (e.button === 2) player.ads = false;
    });
    document.addEventListener("contextmenu", e => { if (inMatch) e.preventDefault(); });

    function triggerJump() {
      if (!player.onGround) return;
      if (player.dashTimer > 0) {
        // Arena Slide-Jump: high arc + carried air momentum!
        player.vel.y = 11.4;
        player.slideJumpBoost = true;
        window.FPS_AUDIO.jumpPad();
      } else {
        player.vel.y = 9.2;
        sfxLog("jump"); window.FPS_AUDIO.jump?.();   // 3라운드: 제자리 점프 발돋움 소리
      }
      player.onGround = false;
    }

    function triggerSlide() {
      if (player.dashCd > 0) return;
      player.dashTimer = 0.34;
      player.dashCd = 2.6;
      inspectTimer = 0;
      window.FPS_AUDIO.dash();
    }

    document.addEventListener("keydown", e => {
      keys[e.code] = true;
      if (!inMatch || matchPaused) return;
      if (e.code === "Space") triggerJump();
      // 12/6: C 는 앉기(누르고 있는 동안). Ctrl 슬라이드는 뺌 — Ctrl 누른 채 W(앞으로)를 누르면 브라우저 탭이 닫힘
      if (e.code === "ShiftLeft") triggerSlide();
      if (e.code === "Digit1") switchSlot(0);
      if (e.code === "Digit2") switchSlot(1);
      if (e.code === "Digit3") switchSlot(2);
      if (e.code === "Digit4") switchSlot(3);
      if (e.code === "KeyR") reloadWeapon();
      if (e.code === "KeyF") triggerInspect();
    });
    document.addEventListener("keyup", e => { keys[e.code] = false; });

    // Mouse Wheel Weapon Switch (Arena FPS PC Standard)
    document.addEventListener("wheel", e => {
      if (!inMatch || matchPaused) return;
      const next = (player.slotIdx + (e.deltaY > 0 ? 1 : -1) + player.slots.length) % player.slots.length;
      switchSlot(next);
    });

    // Clickable & Tappable Weapon Slots (Mobile & PC)
    const wsEl = document.getElementById("weapon-slots");
    const onSlotTap = e => {
      const slotEl = e.target.closest(".w-slot");
      if (!slotEl) return;
      e.preventDefault();
      const idx = Array.from(document.querySelectorAll(".w-slot")).indexOf(slotEl);
      if (idx >= 0) switchSlot(idx);
    };
    wsEl.addEventListener("click", onSlotTap);
    wsEl.addEventListener("touchstart", onSlotTap, { passive: false });

    document.getElementById("m-btn-swap")?.addEventListener("touchstart", e => {
      e.preventDefault();
      switchSlot((player.slotIdx + 1) % player.slots.length);
    }, { passive: false });

    // Mobile Touch Controls (Arena FPS Mobile Standard)
    const joyZone = document.getElementById("joystick-zone");
    const joyStick = document.getElementById("joystick-stick");
    joyZone.addEventListener("touchstart", e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      joyTouchId = t.identifier;
    }, { passive: false });
    joyZone.addEventListener("touchmove", e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== joyTouchId) continue;
        const rect = joyZone.getBoundingClientRect();
        const cx = rect.left + rect.width / 2;
        const cy = rect.top + rect.height / 2;
        const maxR = rect.width / 2 - 16;
        let dx = t.clientX - cx;
        let dy = t.clientY - cy;
        const dist = Math.hypot(dx, dy);
        if (dist > maxR) { dx = (dx / dist) * maxR; dy = (dy / dist) * maxR; }
        joyStick.style.transform = `translate(calc(-50% + ${dx}px), calc(-50% + ${dy}px))`;
        joyVec.x = dx / maxR;
        joyVec.y = dy / maxR;
      }
    }, { passive: false });
    const resetJoy = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === joyTouchId) {
          joyTouchId = null;
          joyVec.x = 0; joyVec.y = 0;
          joyStick.style.transform = "translate(-50%, -50%)";
        }
      }
    };
    joyZone.addEventListener("touchend", resetJoy);
    joyZone.addEventListener("touchcancel", resetJoy);

    const lookZone = document.getElementById("touch-look-zone");
    lookZone.addEventListener("touchstart", e => {
      const t = e.changedTouches[0];
      lookTouchId = t.identifier;
      lastLook = { x: t.clientX, y: t.clientY };
    }, { passive: true });
    lookZone.addEventListener("touchmove", e => {
      for (const t of e.changedTouches) {
        if (t.identifier !== lookTouchId) continue;
        const dx = t.clientX - lastLook.x;
        const dy = t.clientY - lastLook.y;
        lastLook = { x: t.clientX, y: t.clientY };
        const sens = 0.005 * cfg.sens * lookZoomScale() * assistSlow;
        touchLookAt = performance.now(); usedTouch = true;
        player.yaw -= dx * sens;
        player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - dy * sens));
      }
    }, { passive: true });

    // Drag-to-aim while holding Fire button on Mobile (Arena FPS Mobile standard)
    let fireTouchId = null;
    let lastFireLook = { x: 0, y: 0 };
    const mFireBtn = document.getElementById("m-btn-fire");
    mFireBtn.addEventListener("touchstart", e => {
      e.preventDefault();
      const t = e.changedTouches[0];
      fireTouchId = t.identifier; usedTouch = true;
      lastFireLook = { x: t.clientX, y: t.clientY };
      mouseDown = true;
      firePlayerWeapon();
    }, { passive: false });
    mFireBtn.addEventListener("touchmove", e => {
      e.preventDefault();
      for (const t of e.changedTouches) {
        if (t.identifier !== fireTouchId) continue;
        const dx = t.clientX - lastFireLook.x;
        const dy = t.clientY - lastFireLook.y;
        lastFireLook = { x: t.clientX, y: t.clientY };
        const sens = 0.005 * cfg.sens * lookZoomScale() * assistSlow;
        touchLookAt = performance.now(); usedTouch = true;
        player.yaw -= dx * sens;
        player.pitch = Math.max(-1.45, Math.min(1.45, player.pitch - dy * sens));
      }
    }, { passive: false });
    mFireBtn.addEventListener("touchend", e => {
      for (const t of e.changedTouches) {
        if (t.identifier === fireTouchId) { fireTouchId = null; mouseDown = fire2TouchId != null; }
      }
    });
    mFireBtn.addEventListener("touchcancel", () => { fireTouchId = null; mouseDown = fire2TouchId != null; });

    // 12/6 왼손 발사: 누르면 쏘고, 누른 채 끌면 스틱처럼 그쪽으로 이동(왼손이 스틱을 떠나도 움직일 수 있게)
    let fire2TouchId = null, fire2Start = { x: 0, y: 0 };
    const mFire2 = document.getElementById("m-btn-fire2");
    if (mFire2) {
      mFire2.addEventListener("touchstart", e => {
        e.preventDefault();
        const t = e.changedTouches[0];
        fire2TouchId = t.identifier; usedTouch = true;
        fire2Start = { x: t.clientX, y: t.clientY };
        mouseDown = true;
        firePlayerWeapon();
      }, { passive: false });
      mFire2.addEventListener("touchmove", e => {
        e.preventDefault();
        if (joyTouchId != null) return;   // 스틱을 따로 쓰고 있으면 스틱이 우선
        for (const t of e.changedTouches) {
          if (t.identifier !== fire2TouchId) continue;
          const maxR = 46;
          let dx = t.clientX - fire2Start.x, dy = t.clientY - fire2Start.y;
          const d = Math.hypot(dx, dy);
          if (d < 10) { joyVec.x = 0; joyVec.y = 0; continue; }
          if (d > maxR) { dx = dx / d * maxR; dy = dy / d * maxR; }
          joyVec.x = dx / maxR; joyVec.y = dy / maxR;
        }
      }, { passive: false });
      const endFire2 = e => {
        for (const t of (e.changedTouches || [])) {
          if (t.identifier !== fire2TouchId) continue;
          fire2TouchId = null;
          mouseDown = fireTouchId != null;
          if (joyTouchId == null) { joyVec.x = 0; joyVec.y = 0; }
        }
      };
      mFire2.addEventListener("touchend", endFire2);
      mFire2.addEventListener("touchcancel", endFire2);
    }

    document.getElementById("m-btn-jump").addEventListener("touchstart", e => { e.preventDefault(); triggerJump(); }, { passive: false });
    document.getElementById("m-btn-dash").addEventListener("touchstart", e => { e.preventDefault(); triggerSlide(); }, { passive: false });
    // 휴대폰 앉기: 한 번 누르면 앉고, 다시 누르면 일어섬(PC는 C 누르고 있기)
    document.getElementById("m-btn-crouch")?.addEventListener("touchstart", e => {
      e.preventDefault();
      mobileCrouch = !mobileCrouch;
      e.currentTarget.classList.toggle("on", mobileCrouch);
    }, { passive: false });
    // 조준: 왼쪽(12/5 BK) + 오른쪽 발사 옆(12/11 BK, 다른 모바일 FPS처럼 오른손으로도). 둘 다 같은 동작
    ["m-btn-ads", "m-btn-ads2"].forEach(id => document.getElementById(id)?.addEventListener("touchstart", e => {
      e.preventDefault();
      player.ads = !player.ads;
      scopeLvl = 0;
      if (player.ads && currentWeapon()?.id === "bow") window.FPS_AUDIO.bowDraw();
    }, { passive: false }));
    document.getElementById("m-btn-reload").addEventListener("touchstart", e => { e.preventDefault(); reloadWeapon(); }, { passive: false });
    // 수류탄 바로 던지기(BK 12/6 휴대폰 버튼 배치 참고): 4번 칸으로 바꿔 던지고 원래 총으로 돌아옴
    document.getElementById("m-btn-frag")?.addEventListener("touchstart", e => {
      e.preventDefault();
      if (!inMatch || !player.alive || !(player.ammo?.frag > 0)) return;
      const fragIdx = player.slots.findIndex(s => s.grenade);
      if (fragIdx < 0) return;
      const prev = player.slotIdx === fragIdx ? 0 : player.slotIdx;
      if (player.slotIdx !== fragIdx) switchSlot(fragIdx);
      player.fireCd = 0;
      firePlayerWeapon();
      setTimeout(() => { if (inMatch && player.slotIdx === fragIdx) switchSlot(prev); }, 650);
    }, { passive: false });
  }

  window.addEventListener("DOMContentLoaded", async () => {
    if (window.neonDesktop?.steam?.cloud) {
      try {
        const res = await window.neonDesktop.steam.cloud.read("career.json");
        if (res?.ok && res.exists && res.data) {
          const parsed = typeof res.data === "string" ? JSON.parse(res.data) : res.data;
          if (typeof parsed?.wins === "number" && typeof parsed?.losses === "number") {
            career.wins = Math.max(career.wins, parsed.wins);
            career.losses = Math.max(career.losses, parsed.losses);
          }
        }
      } catch {}
    }
    saveCareer();
    initThree();
    buildArena(cfg.map);
    syncHomeSummary();
    window.GAME_ASSETS.preloadSoldierModel();
    bindEvents();
    animate();
  });
})();
