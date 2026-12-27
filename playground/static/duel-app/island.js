/*! © 2026 5락실 (5raksil.com). All rights reserved. 무단 복제·수정·재배포·다른 사이트 게시 금지. No copying, modification or redistribution without permission. Terms: https://5raksil.com/terms */
// 에잇섬(EIGHTSOME) 화면·입력·HUD. 게임 규칙은 island-sim.js(ISLE_SIM), 섬 그림은 island-world.js(ISLE_WORLD).
// 사람 입력 → player.input, 봇은 시뮬레이션 안에서 같은 input 을 채움. 여기선 결과(events)를 보고 그림·소리만 낸다.
(() => {
  "use strict";
  const S = window.ISLE_SIM;
  const QS = new URLSearchParams(location.search);
  const RESUME = (() => { try { const j = JSON.parse(sessionStorage.getItem("isleResume") || "null"); sessionStorage.removeItem("isleResume"); return j && Date.now() - j.t < 120000 ? j : null; } catch (e) { return null; } })();
  // 12/25 시험관: 스스로 다시 열리면(몇 판마다 비우기·멈춤 구조) 주소에 적힌 값이 아니라 하던 방식·맵·규칙·날씨로 이어 감(도전장 링크로 온 사람이 링크의 섬으로 되돌아가던 것)
  const QV = k => RESUME && RESUME.c && k in RESUME.c ? RESUME.c[k] : QS.get(k);
  const TOUCH = QS.get("mob") === "1" || (("ontouchstart" in window || navigator.maxTouchPoints > 0) && (matchMedia("(pointer: coarse)").matches || /Android|iPhone|iPad|iPod/i.test(navigator.userAgent)));
  const MOBILE = TOUCH;
  if (MOBILE) document.body.classList.add("mob", "touchdev");
  const $ = id => document.getElementById(id);
  let THREE;

  // 무기 id → 총 모델/소리
  const VM_MODEL = { fist: "fist", pistol: "pistol", smg: "uzi", rifle: "pulse", carbine: "m4", shotgun: "shotgun", sniper: "sniper", revolver: "revolver", battle: "ak47", marksman: "sniper", lmg: "ak47", autopistol: "pistol", twin: "pistol", bow: "pistol", oar: "pistol", frag: "frag" };
  const BOT_LEN = { pistol: 0.3, smg: 0.5, rifle: 0.86, carbine: 0.76, shotgun: 0.82, sniper: 1.1, revolver: 0.34, battle: 0.9, marksman: 1.0, lmg: 0.98, autopistol: 0.36, twin: 0.46, bow: 0.66, oar: 1.45 };
  const OUTFIT = ["#ff7a5c", "#ffc93c", "#4cc3ff", "#9be15d", "#ff5fa2", "#ff9a3c", "#5fe0c8"];   // 밝은 옷(풀·그늘에 안 묻히게)
  // 팀전(12/13): 우리 편은 늘 청록, 다른 팀은 팀마다 한 색(완장·머리 위 표시·지도)
  const MATE_COL = "#3fe0c5", ENEMY_TEAM_COL = ["#ff5a4a", "#ffb13c", "#c77dff"];
  let soloMode = (() => { let m = QV("mode"); try { if (!m) m = localStorage.getItem("isleMode"); } catch (e) {} return S.MODES[m] ? m : "ffa"; })();
  function teamCol(f) {
    if (!st || !st.teamMode) return OUTFIT[(((f.id - 1) % 7) + 7) % 7];
    if (f.team === player.team) return MATE_COL;
    const others = []; for (const o of st.fighters) if (o.team !== player.team && !others.includes(o.team)) others.push(o.team);
    return ENEMY_TEAM_COL[Math.max(0, others.indexOf(f.team)) % ENEMY_TEAM_COL.length];
  }
  const isMate = f => !!(st && st.teamMode && f !== player && f.team === player.team);
  const BODY_T = MOBILE ? 5 : 8;   // 쓰러진 몸이 남아 있는 시간(초)
  const ACCENT = ["#fff1c2", "#2a3a8a", "#ffe04a", "#2f5a2a", "#ffffff", "#5a2a1a", "#173f5a"];

  let renderer, scene, camera, sun, hemi, fillL, vis, st, player, clock, ctxLost = false;
  // 12/15 같은 섬 변형(시간·날씨, 보이는 것만): 혼자 하기는 시작 화면에서 고름(기본 랜덤), 같이 하기는 방장이 정해 {k:"start"} 의 v 로 보냄
  const VAR_IDS = ["day", "dawn", "sunset", "rain"], VAR_NAME = { rnd: "랜덤", day: "한낮", dawn: "새벽", sunset: "노을", rain: "비안개" };
  const VAR_DESC = { rnd: "판마다 시간·날씨가 바뀌어요", day: "맑은 늦은 오후", dawn: "푸르스름한 새벽 · 옅은 안개", sunset: "주황 노을 · 긴 그림자", rain: "흐리고 비 · 안개가 짙음(120m 는 보여요)" };
  let varDraw = null, varBack = false;   // 도전장 링크의 날씨는 도전이 끝나면 내 설정으로 되돌림
  let soloVar = (() => { let v = QV("v") || QS.get("variant"); try { if (!v) v = localStorage.getItem("isleVar"); } catch (e) {} return VAR_NAME[v] ? v : "rnd"; })(); // 4차: ?variant=day 도 받음(비교 사진·시험에서 날씨 고정, 기본 동작은 그대로)
  // 12/15 규칙(같은 섬, 있는 것만 다르게): 보통·빠른 밀물·저격수 섬. 혼자 하기는 시작 화면, 같이 하기는 방장이 정해 {k:"start"} 의 r 로 보냄
  // 12/16 BK: 팀전(듀오·4대4)은 시작 전에 주무기·보조무기 종류를 고름(기억함). 'rifle.pistol'
  let loadP = "rifle", loadS = "pistol";
  try { const a = (localStorage.getItem("isleLoad") || "").split("."); if (S.LOAD_P.includes(a[0])) loadP = a[0]; if (S.LOAD_S.includes(a[1])) loadS = a[1]; } catch (e) {}
  const gunOpen = w => { const P = window.ISLE_PROG; return P && P.ownsGun ? P.ownsGun(w) : !["marksman", "lmg", "autopistol", "twin", "bow"].includes(w); };   // 12/26 새 총은 코인으로 '시작 총으로 고를 권리'를 산 뒤에(섬·사격장에서는 누구나)
  const loadCode = () => (gunOpen(loadP) ? loadP : "rifle") + "." + (gunOpen(loadS) ? loadS : "pistol");
  function setLoad(k, w) { if (!(k === "s" ? S.LOAD_S : S.LOAD_P).includes(w) || !gunOpen(w)) return false; if (k === "s") loadS = w; else loadP = w; try { localStorage.setItem("isleLoad", loadCode()); } catch (e) {} for (const f of loadDraws) f(); if (window.ISLE_NET && window.ISLE_NET.loadChanged) window.ISLE_NET.loadChanged(); return true; }
  const loadDraws = [];
  function cycleLoad(k) {   // 방 대기 화면에서 누를 때마다 다음 종류
    const L = (k === "s" ? S.LOAD_S : S.LOAD_P).filter(gunOpen), cur = loadCode().split(".")[k === "s" ? 1 : 0], nx = L[(L.indexOf(cur) + 1) % L.length];
    if (k === "s") loadS = nx; else loadP = nx;
    try { localStorage.setItem("isleLoad", loadCode()); } catch (e) {}
    return loadCode();
  }
  // 12/16 BK 새 지도: 섬 / 소금장터(평지 마을). 혼자 하기는 시작 화면, 같이 하기는 방장이 정해 {k:"start"} 의 mp 로 보냄
  const MAP_NAME = { "": "섬", town: "소금장터" }, MAP_DESC = { "": "열대 섬 · 언덕·숲·바닷가", town: "평지 바닷가 마을 · 골목·장터·2층 집·옥상" };
  let soloMap = (() => { let m = QV("map"); try { if (m == null) m = localStorage.getItem("isleMap"); } catch (e) {} return MAP_NAME[m] ? m : ""; })();
  const DUEL_MAP_LIST = ["square", "roof", "bath", "rnd"];
  const DUEL_MAP_NAME = { square: "느티나무 마당", roof: "학교 옥상", bath: "목욕탕", rnd: "랜덤" };
  const DUEL_MAP_DESC = { square: "소금장터 마당 · 밸런스", roof: "물결중학교 4층 옥상 · 중거리 엄폐전", bath: "바닷바람 목욕탕 1층 · 근거리 + 30m 복도", rnd: "느티나무 마당·학교 옥상·목욕탕 중 무작위" };
  let soloDuelMap = (() => { let d = QV("dmap"); try { if (!d) d = localStorage.getItem("isleDuelMap"); } catch (e) {} return DUEL_MAP_NAME[d] ? d : "square"; })();
  // 12/27 밀물전 4대4 맵(새 맵 셋): 결투장과 따로 기억
  const TIDE_MAP_LIST = S.TIDE_MAP_IDS.filter(i => S.DUEL_MAPS[i]).concat("rnd"), TIDE_MAP_NAME = { rnd: "랜덤" }, TIDE_MAP_DESC = { rnd: "밀물전 맵 중 무작위" };
  for (const i of S.TIDE_MAP_IDS) if (S.DUEL_MAPS[i]) { TIDE_MAP_NAME[i] = S.DUEL_MAPS[i].name; TIDE_MAP_DESC[i] = S.DUEL_MAPS[i].desc; }
  let soloTideMap = (() => { let d = QV("dmap"); try { if (!d) d = localStorage.getItem("isleTideMap"); } catch (e) {} return TIDE_MAP_NAME[d] ? d : TIDE_MAP_LIST[0]; })();
  const dmPick = m => (m || soloMode) === "tide4" ? soloTideMap : soloDuelMap;
  let soloRule = (() => { let r = QV("rule"); try { if (r == null) r = localStorage.getItem("isleRule"); } catch (e) {} return S.RULE_NAME[r] ? r : ""; })();
  const pickVar = v => VAR_IDS.includes(v) ? v : VAR_IDS[Math.floor(Math.random() * VAR_IDS.length)];
  // 12/22 재채점 '40~60m 적이 나무에 묻힘': 먼 병사를 밝히던 것(테두리 빛·밝기·윗면 빛)이 오히려 몸을 풀·나무와 같은 밝기로 만들고 흰 점으로 쪼갰음.
  // → 반대로: 세상(땅·나무·집)은 멀수록 공기빛이 조금 끼고(HAZE_GLSL), 병사는 멀수록 명암이 모여 한 덩어리의 짙은 사람 꼴로 보임(FAR_GLSL).
  // 사람 눈에서 떨어진 거리로만 정해지고 옷·팀·화질 단계와 무관(모두 같음). 결투장은 가까우므로 끔(FAR_U.x = 0).
  const FAR_R = { value: null };   // x~y 어두워지기 시작·끝 거리(m), z 어깨·머리에 얹는 하늘빛 배율
  const FAR_U = { value: null };   // x 세기(0 끔), y 짙은 덩어리의 밝기(선형), z 당겨 보기(조준경으로 크게 보이면 그만큼 가까운 것으로 침 → 옷·얼굴이 다시 보임)
  const FAR_GLSL = "{ float fk = uFarT.x * smoothstep(uFarR.x, uFarR.y, length(vViewPosition) * uFarT.z); if (fk > 0.0) { float lu = max(dot(outgoingLight, vec3(0.2126, 0.7152, 0.0722)), 1e-4); outgoingLight *= mix(1.0, uFarT.y * (0.55 + 0.9 * lu / (lu + 0.09)) / lu, fk); outgoingLight += vec3(0.175, 0.165, 0.125) * (uFarR.z * fk * smoothstep(0.30, 0.85, dot(normalize(normal), viewMatrix[1].xyz))); } }\n#include <opaque_fragment>";   // 12/23 11차: 몸은 짙게 두고 헬멧·어깨·배낭 윗면만 하늘빛을 받아 밝게(어두운 땅 앞에서도 사람 꼴이 갈림)
  // 잎(ISLE_HAZE 2: 덤불·나무·야자·풀)은 어두운 속이 더 일찍 옅은 풀빛으로 뜸 → 짙은 덤불 앞의 짙은 병사가 안 묻힘(밝은 잎은 거의 그대로).
  // 소금장터(ISLE_HAZE 3)는 그늘진 아스팔트·벽돌이 어두워 모든 재질의 어두운 곳을 조금 띄움
  // 화면에 바로 그릴 때(톤매핑 됨)는 화면 색에서, 후처리 판에 그릴 때는 제곱근 색에서 섞음 → 두 경우 양이 같게
  const HAZE_GLSL = `
    #if defined(USE_FOG) && defined(ISLE_HAZE)
      {
      #ifdef TONE_MAPPING
        vec3 hc = gl_FragColor.rgb, hf = fogColor; float hk = 1.0;
      #else
        vec3 hc = sqrt(max(gl_FragColor.rgb, 0.0)), hf = sqrt(fogColor); float hk = 0.9;
      #endif
      #ifdef FOG_EXP2
        hk *= step(1e-7, fogDensity);   // 위에서 찍는 지도(안개 0)에는 공기빛도 없음
      #endif
      #if ISLE_HAZE == 2
        hc += max(1.0 - hc, 0.0) * hf * vec3(0.125, 0.155, 0.095) * hk * smoothstep(8.0, 24.0, vFogDepth);
      #elif ISLE_HAZE == 3
        hc += max(1.0 - hc, 0.0) * hf * 0.10 * hk * smoothstep(9.0, 26.0, vFogDepth);
      #endif
        hc = mix(hc, hf, 0.11 * hk * smoothstep(12.0, 60.0, vFogDepth));
      #ifdef TONE_MAPPING
        gl_FragColor.rgb = hc;
      #else
        gl_FragColor.rgb = hc * hc;
      #endif
      }
    #endif`;
  function hazeWorld(root, town) {   // 섬·마을 재질에만 표시를 달아 둠(병사·차·총·하늘은 그대로)
    if (!THREE.ShaderChunk.fog_fragment.includes("ISLE_HAZE")) THREE.ShaderChunk.fog_fragment += HAZE_GLSL;
    root.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) if (m.fog && !m.transparent && !(m.defines && m.defines.ISLE_HAZE)) { m.defines = Object.assign({}, m.defines, { ISLE_HAZE: m.alphaTest > 0 ? 2 : town ? 3 : 1 }); m.needsUpdate = true; } });
  }
  // 손에 든 총만 밝히는 등(카메라에 달린 vmLight)이 바짝 붙은 벽·컨테이너까지 비춰 하얗게 번쩍이고, 돌면 벽 밝기가 튀던 것(12/27 감독 5차) → 맵 재질은 그 등을 안 받음
  function noLampWorld(root) {
    const C = THREE.ShaderChunk, k = "light.visible = ( light.color != vec3( 0.0 ) );";
    if (!C.lights_pars_begin.includes("ISLE_NOLAMP")) C.lights_pars_begin = C.lights_pars_begin.replace(k, "\n#ifdef ISLE_NOLAMP\nif ( pointLight.distance > 0.0 && pointLight.distance < 1.31 ) light.color = vec3( 0.0 );\n#endif\n" + k);
    root.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) if (m.lights !== false && !m.isShaderMaterial && !m.isMeshBasicMaterial && !(m.defines && m.defines.ISLE_NOLAMP)) { m.defines = Object.assign({}, m.defines, { ISLE_NOLAMP: 1 }); m.needsUpdate = true; } });
  }
  // MSAA 폰: 잎 카드의 딱딱한 알파 잘림을 표본 덮임(alpha to coverage)으로 → 잎 끝이 계단 대신 부드럽게. 무늬가 줄어드는 먼 잎은 알파를 조금 키워 성겨지지 않게
  const LEAF_AA = `{ float la = diffuseColor.a; vec2 lt = vMapUv * vec2(textureSize(map, 0)); vec2 lx = dFdx(lt), ly = dFdy(lt);
    la *= 1.0 + 0.16 * clamp(0.5 * log2(max(max(dot(lx, lx), dot(ly, ly)), 1.0)), 0.0, 4.0);
    diffuseColor.a = clamp((la - 0.42) / max(fwidth(la), 0.05) + 0.5, 0.0, 1.0); if (diffuseColor.a < 0.04) discard; }`;
  function leafAA(root) {
    const seen = new Set();
    root.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
      const L = m.userData && m.userData.patches; if (seen.has(m) || !L || !m.map || !(m.alphaTest > 0) || m.transparent || m.alphaToCoverage) continue; seen.add(m);
      L.push({ key: "leafAA", fn: sh => {
        const f = sh.fragmentShader; sh.fragmentShader = (f.includes("#include <alphatest_fragment>") ? f.replace("#include <alphatest_fragment>", LEAF_AA) : f.replace(/\{ float ld = [^\n]*discard; \}/, LEAF_AA)).replace("#include <opaque_fragment>", "gl_FragColor = vec4(outgoingLight, diffuseColor.a);");
      } });
      m.alphaToCoverage = true; m.needsUpdate = true;
    } });
  }
  function farTone(root, skip) {   // 병사 몸·장비 재질에 덧붙임(총·표시·그림자 원은 빼고, 한 재질에 한 번)
    root.traverse(o => {
      const m = o.material; if (!o.isMesh || !m || !m.isMeshStandardMaterial || m.transparent || m.userData._far) return;
      for (let q = o; q; q = q.parent) if (q === skip) return;
      m.userData._far = 1; const f0 = m.onBeforeCompile, k0 = m.customProgramCacheKey.bind(m), key = k0();
      m.onBeforeCompile = (sh, r) => { f0.call(m, sh, r); sh.uniforms.uFarT = FAR_U; sh.uniforms.uFarR = FAR_R; sh.fragmentShader = "uniform vec3 uFarT, uFarR;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", FAR_GLSL); };
      m.customProgramCacheKey = () => key + "|far5"; m.needsUpdate = true;
    });
  }
  // 12/22 '6~12m 병사 다리·어깨에 흰 점 테두리': 흰빛을 더하지 않고 옷 색을 띤 은은한 빛으로 넓게, 빛 띠가 두 점보다 좁아지는 거리에서는 스스로 사라짐
  const RIM_GLSL = "{ float nv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0); float frn = pow(1.0 - nv, 2.2) * (1.0 - smoothstep(0.08, 0.30, fwidth(nv))); outgoingLight += (diffuseColor.rgb * 1.5 + 0.012) * uRimC * frn * 0.55 * uRim; }\n#include <opaque_fragment>";
  const RIM_C = { value: null };   // 적 테두리 빛 색·세기(변형마다: 어두운 새벽·비안개에서도 30m 적이 보이게)
  const FOG_CAP = 0.0068;          // 안개 위 한도: 120m 에서 물체가 반쯤(≈50%) 보임(가장 낮은 단계·비안개 모두)
  let started = false, inMatch = false, assetsReady = false, startingMatch = false, bg3dReady = false, botsOn = QS.get("bots") !== "0";
  const fighterVis = [];
  let pickupVis = new Map();
  let yaw = 0, pitch = 0, pitchKick = 0, yawKick = 0, eyeH = 1.62, landDip = 0, camShake = 0, camRoll = 0, breathT = 0, breathIn = true, breathLv = 0;
  let deathCam = null, selfRig = null, selfBurst = false, goFrames = 99;
  let myDown = null, myDeathHow = "";   // 결과 화면용: 나를 쓰러뜨린 사람·총, 내가 탈락한 까닭(gun/bleed/zone)
  let adsAmt = 0, fovNow = 75, hurtFlash = 0, killFlash = 0, killFlashOn = false, armorBrkT = 0, wSwapT = 0, keyTipT = 0, deathT = 0, spectate = null, resultShown = false, mapBig = false, mapZoom = 1, crossGap = 12, lastCrossGap = -1;
  const keys = {};
  let fragAim = null;   // 콩알탄·연막탄 겨누기 { key | tid | mouse, k: "frag" | "smoke" }
  let fragHeld = false, wheelT = 0;   // 12/14 BK: PC 휠로 주무기 → 보조무기 → 수류탄 → 연막탄. 든 동안 왼쪽 클릭 누름 = 겨눔, 뗌 = 던짐. fragHeld = false | "frag" | "smoke"(12/16)
  let smokeReq = false;
  const nadeN = k => !player ? 0 : k === "smoke" ? (player.smokes || 0) : k === "flash" ? (player.flashes || 0) : player.frags, NADE_NAME = { frag: "수류탄", smoke: "연막탄", flash: "섬광탄" }; let flashReq = false;   // 든 투척물 개수
  let driveTP = false, drvYawPrev = null, lookT = 0, rideFov = 0, drvAt = 0;
  let fpsShow = (function () { try { return QS.get("fps") === "1" || localStorage.getItem("isleFps") === "1"; } catch (e) { return false; } })(), fpsSA = 0, fpsSN = 0;   // F 키: 화면 왼쪽 위에 FPS·화질 단계   // 12/14 BK: 운전은 1인칭(V 로 3인칭 전환)
  let mouseDown = false, firePress = false, rmb = false, usePress = false, jumpPress = false, crouchToggle = false, slotReq = -1, healReq = false, fragReq = false, reloadReq = false;

  // ───────── 소리(우리 것 몇 개 더: 줍기·밀물·다침) ─────────
  const SFX = (() => {
    let ac = null;
    const ctx = () => { if (!ac) { const A = window.AudioContext || window.webkitAudioContext; if (A) ac = new A(); } if (ac && ac.state === "suspended") ac.resume(); return ac; };
    function tone(f0, f1, dur, type, vol, delay = 0) {
      const c = ctx(); if (!c) return;
      const t = c.currentTime + delay, o = c.createOscillator(), g = c.createGain();
      o.type = type; o.frequency.setValueAtTime(f0, t); o.frequency.exponentialRampToValueAtTime(f1, t + dur);
      g.gain.setValueAtTime(0.0001, t); g.gain.exponentialRampToValueAtTime(vol, t + 0.01); g.gain.exponentialRampToValueAtTime(0.0001, t + dur);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + dur + 0.02);
    }
    // ── 콩알탄 소리(12/13 BK '수류탄 소리가 너무 사실적이지 않다', 네온듀얼 audio.js 방식 참고: 잡음 + 낮은 쿵 + 울림) ──
    // 층: ①짧은 '딱'(고음 잡음) ②몸통 '콰앙'(낮게 쓸어내리는 잡음) ③배 울리는 '쿵'(85→32Hz) ④흙·돌 부스러기 후드득 ⑤바깥 메아리(긴 울림).
    // 멀수록: 늦게(소리 빠르기 343m/s), 작게, 높은 소리 먼저 깎임(먹먹), 울림 비율 ↑. 가까우면 다른 섬 소리를 잠깐 낮춤(귀 먹먹)
    let nbuf = null, verb = null, bus = null, duck = null;
    function setup() {
      const c = ctx(); if (!c) return null;
      if (!bus) {
        const n = c.sampleRate * 2; nbuf = c.createBuffer(1, n, c.sampleRate); const d = nbuf.getChannelData(0); for (let i = 0; i < n; i++) d[i] = Math.random() * 2 - 1;
        duck = c.createGain(); duck.connect(c.destination);
        bus = c.createDynamicsCompressor(); bus.threshold.value = -14; bus.ratio.value = 5; bus.attack.value = 0.002; bus.release.value = 0.25; bus.connect(duck);
        // 바깥 메아리: 2.8초 감쇠 잡음 + 언덕에서 돌아오는 늦은 메아리 몇 개
        const L = Math.floor(c.sampleRate * 2.8), ir = c.createBuffer(2, L, c.sampleRate);
        for (let ch = 0; ch < 2; ch++) { const q = ir.getChannelData(ch); for (let i = 0; i < L; i++) { const t = i / c.sampleRate; q[i] = (Math.random() * 2 - 1) * Math.exp(-t * 2.3) * (t < 0.012 ? t / 0.012 : 1) * 0.5; }
          for (const [t0, a] of [[0.19 + ch * 0.03, 0.5], [0.43 - ch * 0.02, 0.32], [0.81 + ch * 0.05, 0.2], [1.3, 0.12]]) { const i0 = Math.floor(t0 * c.sampleRate); for (let k = 0; k < 900; k++) q[i0 + k] += (Math.random() * 2 - 1) * a * Math.exp(-k / 260); } }
        verb = c.createConvolver(); verb.buffer = ir; const vlp = c.createBiquadFilter(); vlp.type = "lowpass"; vlp.frequency.value = 2400; verb.connect(vlp); vlp.connect(bus);
        breathLoad(c);   // 숨 녹음은 첫 소리 때 미리 받아 둠(26KB)
      }
      return c;
    }
    function nsrc(c, t, dur, off = Math.random()) { const s = c.createBufferSource(); s.buffer = nbuf; s.start(t, off * 1.2, dur + 0.05); return s; }
    function env(c, g, t, a, peak, dur, k = 5) { g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(peak, t + a); g.gain.setTargetAtTime(0.0001, t + a, dur / k); }
    function boom(dist, pan) {
      const c = setup(); if (!c || (AUD() && AUD().isEnabled && !AUD().isEnabled())) return;
      const d = Math.max(0, dist), t = c.currentTime + 0.02 + d / 343, near = Math.max(0, 1 - d / 14);
      const vol = 1 / (1 + d / 16), lp = 16000 * Math.pow(0.012, Math.min(1, d / 160)) + 500, wet = 0.25 + Math.min(0.55, d / 120);
      const out = c.createGain(); out.gain.value = 0.9 * vol; const mf = c.createBiquadFilter(); mf.type = "lowpass"; mf.frequency.value = lp; mf.Q.value = 0.4;
      let p = mf; if (c.createStereoPanner) { p = c.createStereoPanner(); p.pan.value = Math.max(-0.8, Math.min(0.8, pan || 0)) * Math.min(1, d / 6); mf.connect(p); }
      p.connect(out); out.connect(bus); const send = c.createGain(); send.gain.value = wet * 0.9; out.connect(send); send.connect(verb);
      // ① 딱
      { const s = nsrc(c, t, 0.06), f = c.createBiquadFilter(), g = c.createGain(); f.type = "highpass"; f.frequency.value = 1600; env(c, g, t, 0.001, 0.9 * (1 - Math.min(0.85, d / 60)), 0.05, 4); s.connect(f); f.connect(g); g.connect(mf); }
      // ② 콰앙: 넓은 잡음이 아래로 쓸림
      { const s = nsrc(c, t, 1.4), f = c.createBiquadFilter(), g = c.createGain(); f.type = "lowpass"; f.Q.value = 0.9; f.frequency.setValueAtTime(3800, t); f.frequency.exponentialRampToValueAtTime(260, t + 0.55); f.frequency.exponentialRampToValueAtTime(120, t + 1.3); env(c, g, t, 0.004, 1.1, 1.2, 4); s.connect(f); f.connect(g); g.connect(mf); }
      // ③ 쿵(배 울림) + 가까우면 더 묵직하게
      { const o = c.createOscillator(), g = c.createGain(); o.type = "sine"; o.frequency.setValueAtTime(88, t); o.frequency.exponentialRampToValueAtTime(32, t + 0.6); env(c, g, t, 0.006, 0.95 * (0.6 + 0.4 * near), 0.7, 3.5); o.connect(g); g.connect(mf); o.start(t); o.stop(t + 1.4);
        const o2 = c.createOscillator(), g2 = c.createGain(); o2.type = "triangle"; o2.frequency.setValueAtTime(150, t); o2.frequency.exponentialRampToValueAtTime(48, t + 0.25); env(c, g2, t, 0.003, 0.45, 0.25, 3); o2.connect(g2); g2.connect(mf); o2.start(t); o2.stop(t + 0.6); }
      // ④ 흙·돌 부스러기: 짧은 알갱이가 0.15~1.3초에 걸쳐 드문드문(점점 뜸해짐)
      const nG = d < 70 ? 26 : 8;
      for (let i = 0; i < nG; i++) {
        const u = Math.random(), tt = t + 0.14 + Math.pow(u, 1.7) * 1.15, s = nsrc(c, tt, 0.03), f = c.createBiquadFilter(), g = c.createGain();
        f.type = "bandpass"; f.frequency.value = 1400 + Math.random() * 3600; f.Q.value = 3 + Math.random() * 4; env(c, g, tt, 0.001, (0.16 + Math.random() * 0.22) * (1 - u * 0.6), 0.03 + Math.random() * 0.04, 3);
        s.connect(f); f.connect(g); g.connect(mf);
      }
      // ⑤ 멀리서 낮게 우르릉 꼬리(울림과 함께)
      { const s = nsrc(c, t + 0.05, 2.2), f = c.createBiquadFilter(), g = c.createGain(); f.type = "lowpass"; f.frequency.value = 220; env(c, g, t + 0.05, 0.08, 0.35 + Math.min(0.3, d / 200), 2.0, 3); s.connect(f); f.connect(g); g.connect(send); }
      // 가까우면 다른 소리를 0.6초쯤 낮춤(이 섬 소리 길만)
      if (near > 0.15) { duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(1, t); duck.gain.linearRampToValueAtTime(1 - 0.5 * near, t + 0.03); duck.gain.setTargetAtTime(1, t + 0.25, 0.3); }
    }
    // 핀 뽑기 '팅-착' · 던지는 바람 · 땅에 '툭툭'
    function pin() { const c = setup(); if (!c) return; const t = c.currentTime + 0.005; tone(2400, 2100, 0.06, "triangle", 0.05); { const s = nsrc(c, t + 0.05, 0.03), f = c.createBiquadFilter(), g = c.createGain(); f.type = "bandpass"; f.frequency.value = 3200; f.Q.value = 5; env(c, g, t + 0.05, 0.001, 0.22, 0.03, 3); s.connect(f); f.connect(g); g.connect(bus); } }
    function toss() { const c = setup(); if (!c) return; const t = c.currentTime, s = nsrc(c, t, 0.25), f = c.createBiquadFilter(), g = c.createGain(); f.type = "bandpass"; f.Q.value = 1.2; f.frequency.setValueAtTime(700, t); f.frequency.exponentialRampToValueAtTime(2200, t + 0.18); env(c, g, t, 0.03, 0.2, 0.2, 3); s.connect(f); f.connect(g); g.connect(bus); }
    function clunk(dist) { const c = setup(); if (!c || dist > 45) return; const t = c.currentTime + dist / 343, v = 0.3 / (1 + dist / 6);
      const o = c.createOscillator(), g = c.createGain(); o.type = "triangle"; o.frequency.setValueAtTime(420 + Math.random() * 120, t); o.frequency.exponentialRampToValueAtTime(180, t + 0.06); env(c, g, t, 0.001, v, 0.06, 3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + 0.15);
      const s = nsrc(c, t, 0.05), f = c.createBiquadFilter(), g2 = c.createGain(); f.type = "lowpass"; f.frequency.value = 1200; env(c, g2, t, 0.001, v * 0.8, 0.05, 3); s.connect(f); f.connect(g2); g2.connect(bus); }
    // 12/21 세밀함 소리: 콩알탄 바닥별 '툭'(모래 = 푹, 나무 = 통, 돌 = 딱 + 쨍, 물 = 첨벙) · 익히기 째깍 · 숨참 · 착지 '탁'
    function nadeHit(sf, dist) { const c = setup(); if (!c || dist > 45) return; if (!sf) { clunk(dist); return; }
      const t = c.currentTime + dist / 343, v = 0.3 / (1 + dist / 6), o = c.createOscillator(), g = c.createGain(), s = nsrc(c, t, 0.2), f = c.createBiquadFilter(), g2 = c.createGain();
      const P = sf === 1 ? [160, 90, 0.05, 500, 0.12, 0.08] : sf === 2 ? [300, 150, 0.09, 900, 0.07, 0.6] : sf === 3 ? [1500 + Math.random() * 500, 1100, 0.05, 4200, 0.04, 0.5] : [220, 120, 0.06, 1500, 0.22, 0.25];
      o.type = sf === 3 ? "triangle" : "sine"; o.frequency.setValueAtTime(P[0], t); o.frequency.exponentialRampToValueAtTime(P[1], t + P[2]); env(c, g, t, 0.001, v * (sf === 1 ? 0.6 : 1), P[2], 3); o.connect(g); g.connect(bus); o.start(t); o.stop(t + P[2] + 0.1);
      f.type = sf === 4 ? "bandpass" : "lowpass"; f.frequency.value = P[3]; f.Q.value = sf === 4 ? 0.8 : 0.7; env(c, g2, t, 0.002, v * P[5] * 1.4, P[4], 3); s.connect(f); f.connect(g2); g2.connect(bus); }
    function cookTick(k) { const c = setup(); if (!c) return; const t = c.currentTime + 0.005, s = nsrc(c, t, 0.02), f = c.createBiquadFilter(), g = c.createGain(); f.type = "bandpass"; f.frequency.value = 4200 + k * 900; f.Q.value = 8; env(c, g, t, 0.001, 0.16 + k * 0.08, 0.02, 3); s.connect(f); f.connect(g); g.connect(bus); tone(1700 + k * 500, 1600 + k * 500, 0.03, "square", 0.018); }
    // 12/22 BK '숨소리가 리얼하지 않아': 잡음 합성 → 실제로 달린 사람의 숨 녹음(CC0). 날숨 5 + 들숨 5 를 번갈아, 높이·크기를 조금씩 바꿔 같은 소리가 되풀이되지 않게.
    // 12/24 BK '숨소리가 아픈 사람 같다': 길게 끄는 0.6초 날숨 → 짧은(0.3초) 운동 숨으로 바꿈. 들숨은 파일 안에서 이미 절반 크기
    const BR = { buf: null, ask: false, last: -1, out: [[0.06, 0.3], [0.41, 0.34], [0.79, 0.34], [1.18, 0.32], [1.55, 0.31]], inn: [[1.92, 0.23], [2.19, 0.23], [2.47, 0.21], [2.74, 0.24], [3.03, 0.22]] };
    function breathLoad(c) {
      if (BR.ask) return; BR.ask = true;
      fetch("sfx/breath-b.mp3").then(r => r.ok ? r.arrayBuffer() : null).then(a => a && new Promise((ok, no) => { const q = c.decodeAudioData(a, ok, no); if (q && q.catch) q.catch(() => {}); })).then(b => { if (b) BR.buf = b; }).catch(() => {});
    }
    // k = 숨찬 정도 0~1, inh = 들숨, o = 남의 숨 { pan, back, rate }
    function breathPlay(k, inh, vol, o) {
      if (AUD() && AUD().isEnabled && !AUD().isEnabled()) return;
      const c = setup(); if (!c || k <= 0.02) return; breathLoad(c);
      const t = c.currentTime + 0.005, g = c.createGain(), lp = c.createBiquadFilter(); lp.type = "lowpass"; lp.Q.value = 0.5;
      lp.frequency.value = Math.min(1800 + 5200 * k, o && o.back ? 3400 - o.back * 1900 : 9000);   // 숨이 가라앉으면 부드럽게, 뒤에서 나면 먹먹하게
      let d;
      if (BR.buf) {
        const L = inh ? BR.inn : BR.out; let i = Math.floor(Math.random() * L.length); const id = (inh ? 10 : 0) + i; if (id === BR.last) i = (i + 1) % L.length; BR.last = (inh ? 10 : 0) + i;
        const s = c.createBufferSource(); s.buffer = BR.buf; s.playbackRate.value = (o && o.rate || 1) * (0.95 + Math.random() * 0.1 + k * 0.03); d = L[i][1];
        s.start(t, L[i][0], d); s.connect(lp); g.gain.value = vol * (0.3 + 0.7 * k) * (0.85 + Math.random() * 0.3);
      } else {   // 녹음이 아직 안 왔을 때만: 예전 합성 숨
        d = inh ? 0.42 : 0.5; const s = nsrc(c, t, d), f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 0.8; f.frequency.setValueAtTime(inh ? 1900 : 1500, t); f.frequency.linearRampToValueAtTime(inh ? 2300 : 900, t + d); s.connect(f); f.connect(lp);
        g.gain.setValueAtTime(0.0001, t); g.gain.linearRampToValueAtTime(vol * 0.42 * k, t + d * 0.25); g.gain.linearRampToValueAtTime(0.0001, t + d);
      }
      lp.connect(g); let out = g; if (o && c.createStereoPanner) { const p = c.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, o.pan || 0)) * 0.85; g.connect(p); out = p; } out.connect(bus);
    }
    function breath(k, inh) { breathPlay(k, inh, 0.1); }
    function breathAt(k, inh, pan, back, rate) { breathPlay(k, inh, 0.1, { pan, back: back || 0, rate }); }   // 남의 숨소리: 좌우·뒤(뒤는 먹먹하게), 사람마다 조금 다른 높이
    return {
      unlock: ctx, warmBoom: setup, boom, pin, toss, clunk, nadeHit, cookTick, breath, breathAt,
      duck(dist) { const c = setup(); if (!c) return; const near = Math.max(0, 1 - dist / 14); if (near <= 0.15) return; const t = c.currentTime + 0.02 + dist / 343; duck.gain.cancelScheduledValues(t); duck.gain.setValueAtTime(1, t); duck.gain.linearRampToValueAtTime(1 - 0.5 * near, t + 0.03); duck.gain.setTargetAtTime(1, t + 0.25, 0.3); },   // 가까운 폭발: 이 섬 소리를 잠깐 낮춤
      pickup() { tone(660, 990, 0.09, "triangle", 0.08); tone(990, 1320, 0.1, "triangle", 0.06, 0.06); },
      zone() { tone(110, 82, 1.4, "sawtooth", 0.05); tone(220, 165, 1.4, "triangle", 0.05); tone(330, 247, 1.2, "sine", 0.04, 0.2); },
      hurt() { tone(180, 70, 0.16, "sine", 0.18); },
      heal() { tone(520, 780, 0.25, "sine", 0.06); tone(780, 1040, 0.25, "sine", 0.05, 0.12); },
      tick() { tone(1200, 1100, 0.04, "square", 0.03); },
      // 헛손질 바람 소리: 짧은 잡음을 띠 거르개로 쓸어 내림
      swish() {
        const c = ctx(); if (!c) return;
        const n = Math.floor(c.sampleRate * 0.16), b = c.createBuffer(1, n, c.sampleRate), d = b.getChannelData(0);
        for (let i = 0; i < n; i++) d[i] = (Math.random() * 2 - 1) * Math.sin(Math.PI * i / n);
        const src = c.createBufferSource(); src.buffer = b;
        const f = c.createBiquadFilter(); f.type = "bandpass"; f.Q.value = 1.4; const t = c.currentTime;
        f.frequency.setValueAtTime(1800, t); f.frequency.exponentialRampToValueAtTime(500, t + 0.16);
        const g = c.createGain(); g.gain.value = 0.22;
        src.connect(f); f.connect(g); g.connect(c.destination); src.start(t);
      },
    };
  })();
  const AUD = () => window.FPS_AUDIO || null;

  // ───────── 배경 음악(12/15 BK: 로비 A + 마지막 밀물 B, 둘 다 CC0) ─────────
  // 판 중간은 조용히(발소리로 적 위치 듣기). 흘려 읽기(<audio>)라 폰 메모리 적게, 소리 크기는 WebAudio 게인(iOS 도 줄어듦).
  const BGM = (() => {
    const TR = { lobby: { src: "music/island-lobby.mp3", vol: 0.42 }, tide: { src: "music/island-tide.mp3", vol: 0.3 } };
    let on = (function () { try { const v = localStorage.getItem("isleBgm"); return v == null ? !navigator.webdriver : v === "1"; } catch (e) { return true; } })();
    let ac = null, unlocked = false, want = null, playOk = false;
    const el = {}, gn = {};
    function ensure(k) {
      if (el[k] || !ac) return;
      const a = new W.Audio(); a.src = new URL(TR[k].src, location.href).href; a.loop = true; a.preload = "auto"; a.crossOrigin = "anonymous";
      const g = ac.createGain(); g.gain.value = 0.0001; ac.createMediaElementSource(a).connect(g); g.connect(ac.destination);
      el[k] = a; gn[k] = g;
    }
    function apply() {
      if (!ac) return;
      if (ac.state !== "running") { try { ac.resume().catch(() => {}); } catch (e) {} }
      const t = ac.currentTime;
      for (const k in TR) {
        const tgt = on && want === k && !document.hidden ? TR[k].vol : 0;
        if (tgt) { ensure(k); if (el[k].paused) el[k].play().then(() => { playOk = true; }, () => { playOk = false; }); }
        if (!gn[k]) continue;
        const g = gn[k].gain; g.cancelScheduledValues(t); g.setValueAtTime(Math.max(0.0001, g.value), t); g.linearRampToValueAtTime(Math.max(0.0001, tgt), t + (tgt ? 1.5 : 1.2));
        if (!tgt) { const a = el[k]; clearTimeout(a._stop); a._stop = setTimeout(() => { if (!(on && want === k && !document.hidden)) a.pause(); }, 1400); }
      }
    }
    // 12/17 BK '음악을 껐다 켜야 BGM 이 나온다': 첫 클릭 한 번만 시도하던 것 → 소리판이 깨어나고 곡이 실제로 재생될 때까지 클릭·키·터치마다 다시(그 처리 안에서 resume + play)
    // 12/17 BK '초기 화면에서 음악이 안 나온다': 5락실 페이지의 '섬으로 들어가기'를 누른 손길은 바깥 페이지 것이라 이 창(iframe)은 아직 '사용자가 안 만진' 상태
    //  → 바깥 페이지(같은 사이트)가 이미 눌렸으면 소리판·곡을 바깥 페이지 쪽에서 만들어 바로 재생(첫 화면에서 클릭 없이 나옴). 아니면 예전처럼 이 창 안 첫 손길에서
    let W = window;
    function unlock() {
      const A = W.AudioContext || W.webkitAudioContext; if (!A) return;
      if (!ac) ac = new A();
      if (ac.state !== "running") { try { ac.resume().catch(() => {}); } catch (e) {} }
      apply();
      if (ac.state === "running" && playOk) { unlocked = true; ["pointerdown", "pointerup", "keydown", "touchend", "click"].forEach(ev => window.removeEventListener(ev, unlock, true)); }
    }
    ["pointerdown", "pointerup", "keydown", "touchend", "click"].forEach(ev => window.addEventListener(ev, unlock, { capture: true, passive: true }));
    document.addEventListener("visibilitychange", apply);
    try { const P = window.parent; if (P !== window && P.navigator.userActivation && P.navigator.userActivation.hasBeenActive && (P.AudioContext || P.webkitAudioContext)) { W = P; unlock(); } } catch (e) { W = window; }
    // 바깥 페이지 쪽 소리판은 이 창을 닫아도 남으므로 닫힐 때 직접 끔
    window.addEventListener("pagehide", () => { for (const k in el) { try { el[k].pause(); el[k].src = ""; } catch (e) {} } if (ac && W !== window) { try { ac.close(); } catch (e) {} } });
    return {
      set(k) { if (k === want) return; want = k; apply(); },
      toggle() { on = !on; try { localStorage.setItem("isleBgm", on ? "1" : "0"); } catch (e) {} apply(); return on; },
      get on() { return on; },
      get want() { return want; },
      get playing() { return Object.keys(el).filter(k => !el[k].paused); },
    };
  })();
  function bgmTick() {   // 로비·결과 화면 = 로비 곡, 마지막 두 밀물(원 24m 이하로 좁혀질 때부터) = 밀물 곡, 그 밖엔 조용히
    if (!started || resultShown) return BGM.set("lobby");
    const z = st && st.zone;
    BGM.set(st && !st.over && z && (z.phase >= 4 || (z.phase === 3 && z.stage === "shrink")) ? "tide" : null);
  }

  // ───────── 시작 ─────────
  function whenReady(fn) { if (window.THREE && window.GAME_ASSETS) fn(); else window.addEventListener("three-ready", () => setTimeout(fn, 0), { once: true }); }
  function installUltraPCSS() {
    if (installUltraPCSS.done || MOBILE || !THREE || !THREE.ShaderChunk || !THREE.ShaderChunk.shadowmap_pars_fragment) return;
    const s = THREE.ShaderChunk.shadowmap_pars_fragment;
    const a = "#elif defined( SHADOWMAP_TYPE_PCF_SOFT )", b = "#elif defined( SHADOWMAP_TYPE_VSM )";
    const ia = s.indexOf(a), ib = s.indexOf(b, ia);
    if (ia < 0 || ib < 0) return;
    const orig = s.slice(ia + a.length, ib).replace("vec2 texelSize = vec2( 1.0 ) / shadowMapSize;", "");
    // 12/19 PC 최상 2단계: 거리 비례 부드러운 그림자 끝(PCSS 방식, 4096 유지 · 2048 로 내려가면 자동 해제, 직접 작성)
    const pcss = `
      vec2 texelSize = vec2( 1.0 ) / shadowMapSize;
      if ( shadowMapSize.x > 3000.0 ) {
        float rotA = fract( 52.9829189 * fract( dot( gl_FragCoord.xy, vec2( 0.06711056, 0.00583715 ) ) ) ) * 6.2831853;
        float srA = sin( rotA ), crA = cos( rotA );
        mat2 rotM = mat2( crA, -srA, srA, crA );
        float blkSum = 0.0, blkN = 0.0, sRad = 5.0 * texelSize.x;
        for ( int bi = 0; bi < 8; bi++ ) {
          float fi = float( bi ), r = sqrt( ( fi + 0.5 ) / 8.0 ) * sRad, ang = fi * 2.3999632;
          vec2 off = rotM * vec2( cos( ang ), sin( ang ) ) * r;
          float bd = unpackRGBAToDepth( texture2D( shadowMap, shadowCoord.xy + off ) );
          if ( bd < shadowCoord.z ) { blkSum += bd; blkN += 1.0; }
        }
        if ( blkN < 0.5 ) {
          shadow = 1.0;
        } else {
          float avgBlk = blkSum / blkN;
          float pen = clamp( 0.85 + max( 0.0, shadowCoord.z - avgBlk ) * 340.0, 0.85, 7.5 ) * texelSize.x;
          float acc = 0.0;
          for ( int pi = 0; pi < 12; pi++ ) {
            float fi = float( pi ), r = sqrt( ( fi + 0.5 ) / 12.0 ) * pen, ang = fi * 2.3999632;
            vec2 off = rotM * vec2( cos( ang ), sin( ang ) ) * r;
            acc += texture2DCompare( shadowMap, shadowCoord.xy + off, shadowCoord.z );
          }
          shadow = acc * ( 1.0 / 12.0 );
        }
      } else {
${orig}
      }
    `;
    THREE.ShaderChunk.shadowmap_pars_fragment = s.slice(0, ia + a.length) + pcss + s.slice(ib);
    installUltraPCSS.done = true;
  }
  function disposePost() {
    if (!post) return;
    try {
      if (post.rt) { if (post.rt.depthTexture) post.rt.depthTexture.dispose(); post.rt.dispose(); }
      if (post.srt) post.srt.dispose();
      if (post.aoRT) post.aoRT.dispose();
      if (post.maskRT) post.maskRT.dispose();
      if (post.taaRT) { post.taaRT[0].dispose(); post.taaRT[1].dispose(); }
      if (post.mat) post.mat.dispose();
      if (post.aoMat) post.aoMat.dispose();
      if (post.taaMat) post.taaMat.dispose();
      if (post.maskMat) post.maskMat.dispose();
    } catch (e) {}
    post = null;
  }
  // ───────── 스스로 다시 시작(12/24 BK '열 판쯤 하다 멈춰서 새로고침') ─────────
  // 멈춘 걸 알아채면(그래픽 끊김 4초·로딩에 갇힘·그림 장이 안 넘어감·같은 오류 되풀이) 새로고침 없이 이 창만 다시 열고 하던 모드로 새 판을 이어 감.
  // 혼자 하기는 몇 판마다 '다시 하기'에서 미리 한 번 비움(쌓인 그래픽 메모리·소리를 털어 냄). 다시 연 뒤엔 브라우저가 클릭을 한 번 받아야 마우스·전체 화면을 줌 → 그때까지 판은 멈춰 있음
  let againT = 0;
  const RZ = { wait: 0, lost: 0, skip: 0, n: 0, gl: 0, ld: 0, raf: 0, err: 0, fr: -1, stl: 0, tm: -1, end: 0, pz: 0, need: false, done: false, every: +(QS.get("rz") || (QS.get("autostart") === "1" ? 0 : MOBILE ? 10 : 6)) };
  function selfRestart(why, play) {
    if (RZ.done || (window.ISLE_NET && window.ISLE_NET.active)) return false;
    try {
      const now = Date.now(); let log = [];
      if (why !== "fresh") {
        log = JSON.parse(sessionStorage.getItem("isleRz") || "[]").filter(t => now - t < 600000);
        if (log.length >= 4) return false;   // 10분에 네 번까지(끝없이 다시 여는 것 막기)
        log.push(now); sessionStorage.setItem("isleRz", JSON.stringify(log));
      }
      sessionStorage.setItem("isleResume", JSON.stringify({ t: now, why, play: !!play && log.length < 3, c: { mode: soloMode, v: soloVar, map: soloMap, dmap: dmPick(), rule: soloRule }, dare: window.ISLE_DAILY && window.ISLE_DAILY.dareState ? window.ISLE_DAILY.dareState() : null }));
    } catch (e) { return false; }
    RZ.done = true; console.warn("[Eightsome] self restart: " + why); if (why !== "fresh") diagNote("스스로 다시 엶(" + why + ")");
    if (why !== "fresh") pfEvent("rz", why);
    location.reload();
    return true;
  }
  // 12/25 '판 도중 화면이 서 버림': 전엔 그림 한 장을 만드는 순서(사건 → 병사 → 화면 표시 → 그리기) 가운데 어디서든 오류가 나면 그 장의 '그리기'까지 못 갔고,
  // 사건 줄은 다 처리한 뒤에야 비워서 같은 오류가 다음 장에도 되풀이 = 소리만 나고 그림은 영영 멈춤. 이제 칸마다 따로 막아 나머지와 그리기는 계속함(오류는 콘솔에 처음 한 번)
  const OOPS = { n: 0, by: Object.create(null), first: "", bad: false };
  function oops(where, e, hard) {
    OOPS.n++; if (hard) OOPS.bad = true;
    if ((OOPS.by[where] = (OOPS.by[where] || 0) + 1) > 1) return;
    if (!OOPS.first) OOPS.first = where + ": " + String((e && e.message) || e).slice(0, 50);
    try { if (window.reportError) window.reportError(e); else console.error(e); } catch (x) {}
  }
  function part(where, fn, a, b, c, d, f) { try { return fn(a, b, c, d, f); } catch (e) { oops(where, e, false); } }
  function hardPart(where, fn, a, b) { try { return fn(a, b); } catch (e) { oops(where, e, true); } }   // 이게 계속 고장이면 판을 할 수 없음 → 40장 연달아면 스스로 다시 엶
  function angWrap(a) { if (a <= Math.PI && a >= -Math.PI) return a; a = (a + Math.PI) % (Math.PI * 2); return a !== a ? 0 : a < 0 ? a + Math.PI : a - Math.PI; }
  // 화면이 통째로 굳으면(그래픽 드라이버·끝나지 않는 계산) 이 창의 어떤 코드도 못 돌아 스스로 구하지 못함 → 다른 일꾼(Worker)이 지켜보다 '어느 칸에서 몇 초'를 이 기기에만 적어 둠.
  // 다음에 열 때 '마지막 판 기록'(isleDiag)에 붙어, 버그 신고에서 본인이 기기 정보를 같이 보낼 때만 나감
  const BB = { w: null, last: "", hung: "" }, BB_STEP = { step: "판 계산", body: "병사·화면 표시", draw: "그리기", rest: "장 사이" };
  function bbMark(k) { if (BB.w && BB.last !== k) { BB.last = k; BB.w.postMessage(k); } }
  function bbStart() {
    if (BB.w || MOBILE || LEAN || !window.Worker || !window.indexedDB) return;
    const src = `let db=null,k="rest",at=0,on=false,info="",tick=0,said=null;
const rq=indexedDB.open("isleHang",1);rq.onupgradeneeded=()=>rq.result.createObjectStore("h");
rq.onsuccess=()=>{db=rq.result;const t=db.transaction("h","readwrite").objectStore("h"),g=t.get("last");g.onsuccess=()=>{postMessage(g.result||null);t.delete("last")}};rq.onerror=()=>postMessage(null);
const put=v=>{if(db)try{db.transaction("h","readwrite").objectStore("h").put(v,"last")}catch(e){}};
onmessage=e=>{const d=e.data;if(typeof d==="string")k=d;else{on=d.on;info=d.info}at=performance.now();if(said){said.back=1;put(said);said=null}};
setInterval(()=>{const n=performance.now();if(n-tick>2500){tick=n;at=n;return}tick=n;if(on&&n-at>6000){said={k,s:Math.round((n-at)/1000),info,t:Date.now()};put(said)}},1000);`;
    try {
      const u = URL.createObjectURL(new Blob([src], { type: "text/javascript" }));
      const w = new Worker(u); w.onerror = () => { BB.w = null; };
      w.onmessage = e => { const h = e.data; if (!h || !h.k || Date.now() - h.t > 864e5) return; BB.hung = `지난번 굳음: ${BB_STEP[h.k] || h.k}에서 ${h.s}초${h.back ? " 뒤 풀림" : ""}(${h.info})`; diagAdd(BB.hung); };
      BB.w = w;
    } catch (e) { BB.w = null; }
  }
  function bbBeat() {   // 1초마다: 판을 하는 중인지·몇 판째 어느 맵인지. 가린 창은 브라우저가 멈추므로 안 봄
    if (BB.w) BB.w.postMessage({ on: started && inMatch && !document.hidden, info: st ? `${matchNo()}판째 ${st.duel ? "결투" : st.map === "town" ? "소금장터" : "섬"} ${Math.round(st.time)}초` : "" });
  }
  function rescueTick() {   // 1초마다. 페이지가 굳은 동안은 세지 않으므로 느린 기기를 멈춘 걸로 오해하지 않음
    bbBeat();
    if (document.hidden || RZ.done) { RZ.gl = RZ.ld = RZ.raf = RZ.stl = 0; return; }
    aliveMark(true);
    const solo = !(st && st._daily), lg = $("loading-go");
    RZ.gl = ctxLost ? RZ.gl + 1 : 0;
    RZ.ld = lg && !lg.classList.contains("hidden") && assetsReady && !(RZ.need && started) ? RZ.ld + 1 : 0;
    RZ.raf = started && RZ.fr === rafNo ? RZ.raf + 1 : 0; RZ.fr = rafNo;
    // 12/24 공개 뒤: 까닭을 모르더라도 '안내 없이 판 시간이 안 가는' 상태면 멈춘 것으로 봄(그림 장은 넘어가는데 판만 선 경우까지). 마우스가 풀림·세로 화면처럼 안내를 띄우고 세운 건 빼고
    const run = canPause() && !st.paused && RZ.wait < performance.now() && !(lg && !lg.classList.contains("hidden")) && !RZ.need && !(holdOn && !soloHold.blind);
    RZ.stl = run && RZ.tm === st.time ? RZ.stl + 1 : 0; RZ.tm = st ? st.time : -1;
    // 12/25 까닭을 몰라도 '끝난 판인데 결과가 없음'(8초)이면 결과를 띄우고, 안내도 없이 멈춤 상태로 남은 판(4초)이면 풂
    const net = window.ISLE_NET && window.ISLE_NET.active, lgOff = !(lg && !lg.classList.contains("hidden"));
    RZ.end = started && st && st.over && !net && lgOff && !startingMatch && $("result").classList.contains("hidden") && $("start").classList.contains("hidden") ? RZ.end + 1 : 0;
    if (RZ.end >= 8) { RZ.end = 0; inMatch = false; if (document.exitPointerLock) document.exitPointerLock(); part("결과", showResult); }
    RZ.pz = started && inMatch && st && st.paused && !st.over && !net && lgOff && !startingMatch && !frozen ? RZ.pz + 1 : 0;
    if (RZ.pz >= 4) { RZ.pz = 0; st.paused = false; }
    if (RZ.gl >= 5) selfRestart("gl", solo);
    else if (RZ.ld >= (LEAN ? 150 : MOBILE ? 90 : 60)) selfRestart("load", solo);
    else if (RZ.raf >= 8 && document.hasFocus()) selfRestart("raf", solo);
    else if (RZ.stl >= 8) selfRestart("stall", solo);
  }
  function tapToGo() {
    if ($("tap-go")) return;
    const d = document.createElement("div"); d.id = "tap-go";
    d.innerHTML = `<div><b>준비됐어요</b><span>화면을 ${MOBILE ? "누르면" : "클릭하면"} 바로 시작해요</span></div>`;
    d.addEventListener("click", () => { d.remove(); RZ.need = false; SFX.unlock(); requestLock(); if (MOBILE) goFull(); });
    document.body.appendChild(d);
  }
  function setupContextRecovery(cv) {
    if (!cv || cv._isleCtxHook) return;
    cv._isleCtxHook = 1;
    cv.addEventListener("webglcontextlost", e => {
      e.preventDefault();
      ctxLost = true; RZ.wait = performance.now() + 45000; RZ.lost++; if (started) pfEvent("gl", "1");   // 돌아올 때 그림·재질을 다시 올리느라 몇 초 굳음 → 굳기 전에 안내를 띄움(전엔 말없이 멈춰 보였음)
      if (canPause()) pauseBox("그래픽을 다시 불러오고 있어요. 잠시만요");
      console.warn("[Eightsome] WebGL context lost — stepping down to high quality while keeping match alive");
      Q.ultra = false; Q.ultraSh = false; Q.ultraPref = false;
      setUltraRelief(false);
    }, false);
    cv.addEventListener("webglcontextrestored", () => {
      console.warn("[Eightsome] WebGL context restored — rebuilding renderer targets, shadows, and post-processing");
      disposePost();
      if (sun && sun.shadow && sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; }
      if (renderer) { renderer.shadowMap.needsUpdate = true; renderer.setSize(innerWidth, innerHeight, false); }
      applyQuality();
      if (scene) {
        scene.traverse(o => {
          if (!o.isMesh || !o.material) return;
          const ms = Array.isArray(o.material) ? o.material : [o.material];
          for (const m of ms) { if (m) m.needsUpdate = true; }
        });
      }
      if (!Q.noPost && renderer && renderer.capabilities && renderer.capabilities.isWebGL2) ensurePost();
      warmShaders();
      if (post) post.taaReset = 1;
      ctxLost = false; RZ.skip = 4;   // 안내가 화면에 먼저 나오게 네 장 쉬고 그리기 시작
      if (typeof showNotice === "function") showNotice("그래픽이 복구되어 화질을 '높음'으로 유지합니다");
    }, false);
  }
  function showNotice(txt, sec = 3.2) {
    let el = $("isle-notice");
    if (!el) {
      el = document.createElement("div"); el.id = "isle-notice"; el.className = "hidden";
      document.body.appendChild(el);
    }
    el.textContent = txt;
    el.classList.remove("hidden", "fade");
    clearTimeout(showNotice._t1); clearTimeout(showNotice._t2);
    showNotice._t1 = setTimeout(() => el.classList.add("fade"), Math.max(800, sec * 1000 - 400));
    showNotice._t2 = setTimeout(() => el.classList.add("hidden"), Math.max(1200, sec * 1000));
  }
  function setStartProg(pct) {
    const bar = $("start-bar"), fill = bar && bar.firstElementChild;
    if (fill) fill.style.width = Math.min(100, Math.max(8, pct)) + "%";
    if (bar && pct >= 100) bar.classList.add("done");
  }
  const _scrCache = {};
  function ensureScript(src) {
    if (_scrCache[src]) return _scrCache[src];
    return (_scrCache[src] = new Promise(res => {
      const s = document.createElement("script"); s.src = src; s.async = true;
      s.onload = () => res(true); s.onerror = () => { delete _scrCache[src]; res(false); };   // 12/24 못 받았으면 다음에 다시 받게
      document.head.appendChild(s);
    }));
  }
  // 12/19 10차: 소금장터(island-town.js)·결투장(island-arena.js)은 해당 맵/모드를 고를 때만 내려받음
  function ensureMapScripts(mode, map, dmap) {
    const jobs = [];
    const isDuel = S.isDuelMode(mode);
    if ((map === "town" || (isDuel && (dmap === "square" || dmap === "rnd"))) && !window.ISLE_TOWN) jobs.push(ensureScript("island-town.js?v=20261227_look29"));
    if (isDuel && !window.ISLE_ARENA) jobs.push(ensureScript("island-arena.js?v=20261227_look29"));
    if (mode === "tide4" && !(window.ISLE_TIDE && window.ISLE_TIDE2)) jobs.push(ensureScript("island-tide.js?v=20261227_look29"), ensureScript("island-tide2.js?v=20261227_look29"));   // 밀물전 맵 셋
    if (mode === "range" && !window.ISLE_RANGE) jobs.push(ensureScript("island-range.js?v=20261227_look29"));   // 사격장 그림(판을 열 때만 받음)
    return jobs.length ? Promise.all(jobs) : Promise.resolve();
  }
  function ensureVehicles(need) {
    if (!need || !window.ISLE_VEH || window.ISLE_VEH.ready) return Promise.resolve(!!(window.ISLE_VEH && window.ISLE_VEH.ready));
    return Promise.race([window.ISLE_VEH.load({ mobile: LIGHT }), new Promise(r => setTimeout(() => r(false), 8000))]);
  }
  function boot() {
    THREE = window.THREE; gzModels();
    if (LEAN) { try { leanChunks(); } catch (e) {} }
    // 12/19 9차: 첫 화면 UI(제목·모드·화질·조작 키·준비 막대)를 WebGL·모델보다 먼저 그려 즉시 보이게
    const lg = document.createElement("div"); lg.id = "loading-go"; lg.className = "hidden";
    lg.innerHTML = '<span id="go-txt">섬으로 가는 중…</span><div class="bar"><i></i></div><span id="go-tip"></span>'; document.body.appendChild(lg);
    if (RESUME && RESUME.play) { $("start").classList.add("hidden"); lg.classList.remove("hidden"); }
    setupInput();
    paintStartKeys();
    buildModeSeg(); buildQualitySeg();
    $("btn-start").addEventListener("click", startPlay);
    $("btn-again").addEventListener("click", () => { if (st && st._daily && window.ISLE_DAILY) { window.ISLE_DAILY.again(); return; }   // 12/21 오늘의 섬: 같은 섬으로 다시(남은 도전을 씀)
      if (againT || startingMatch) return;   // 12/25 만드는 동안 또 누른 것은 버림: 두 번째 클릭이 막 시작한 판을 새 판(멈춤 상태)으로 갈아 끼워 그대로 서 버리던 것
      $("loading-go").classList.remove("hidden"); 
      if (RZ.every && RZ.n >= RZ.every && selfRestart("fresh", true)) return;
      againT = setTimeout(() => { againT = 0; try { const D = dare(); if (!LEAN) newMatch(D ? D.seed : (Math.random() * 1e9) >>> 0); else st = null; startPlay(); } catch (e) { console.error(e); selfRestart("err", true); } }, 30); });   // 약한 기기는 startPlay 가 나눠서 만듦
    $("btn-watch").addEventListener("click", () => { $("result").classList.add("hidden"); document.body.classList.remove("result"); spectating(true); });
    if ($("btn-exit")) $("btn-exit").addEventListener("click", () => { const dz = !!(st && st._daily); if (window.ISLE_NET && window.ISLE_NET.leave) window.ISLE_NET.leave(); window.__isleCore.toStart(); st = null; if (dz && window.ISLE_DAILY) window.ISLE_DAILY.paint(); });   // 끝난 판은 버리고 다음 판은 '시작'을 누를 때 만듦(여기서 만들면 약한 기기가 굳음)
    addEventListener("resize", onResize);
    setStartProg(18);
    // 첫 화면 페인트 이후 WebGL 초기화 및 필수 모델(총·병사만; 차는 뒤에서/필요한 맵에서만) 비동기 불러오기
    requestAnimationFrame(() => setTimeout(() => {
      if (Q.ultra && !MOBILE) installUltraPCSS();
      try { renderer = new THREE.WebGLRenderer({ canvas: $("c"), antialias: !(LIGHT || LEAN) || AA_PHONE, powerPreference: "high-performance" }); }   // 폰은 AA_PHONE 만 계단 방지(MSAA)
      catch (e) { gpuHelp(true); return; }
      if (SOFT_GPU) gpuHelp(false);
      setupContextRecovery($("c"));
      // 12/24 three 의 compileAsync 는 번역 중에 판이 바뀌어 재질이 버려지면 오류를 내고 영영 안 끝남(→ 로딩·첫 장면에서 멈춤). 버려진 재질은 건너뛰고 20초면 끝내는 같은 일을 하는 판
      if (renderer.properties && typeof renderer.compileAsync === "function") renderer.compileAsync = function (sc, cam, target = null) {
        const ms = this.compile(sc, cam, target), pr = this.properties, end = performance.now() + 20000;
        return new Promise(res => { const chk = () => { ms.forEach(m => { const g = pr.get(m).currentProgram; let ok = true; try { ok = !g || g.isReady(); } catch (e) {} if (ok) ms.delete(m); }); if (!ms.size || ctxLost || performance.now() > end) res(sc); else setTimeout(chk, 10); }; setTimeout(chk, 0); });
      };
      setInterval(rescueTick, 1000); bbStart();
      renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, basePR()));   // 폰 시작 2단계(자동 화질이 오르내림)
      renderer.setSize(innerWidth, innerHeight, false);
      renderer.debug.checkShaderErrors = QS.get("debug") === "1";   // 12/16 BK '플래그십 폰도 초반 렉': 그림자 판 오류 검사가 판마다 셰이더 번역을 기다리게 해서(폰 수백 ms) 평소엔 끔
      renderer.localClippingEnabled = true;   // 내 지프 위쪽 자르기(island-veh cut)
      renderer.toneMapping = THREE.ACESFilmicToneMapping;
      renderer.toneMappingExposure = 1.0;
      renderer.shadowMap.enabled = true;
      renderer.shadowMap.type = THREE.PCFSoftShadowMap;   // 12/23: 폰도 부드러운 끝(읽는 횟수는 17 → 16 으로 같은 값, 벽을 가로지르는 그림자 계단이 사라짐)
      camera = new THREE.PerspectiveCamera(75, innerWidth / innerHeight, 0.05, 2500);
      camera.rotation.order = "YXZ";
      clock = new THREE.Clock();
      onResize();
      setStartProg(32);
      const A = window.GAME_ASSETS;
      let doneN = 0;
      const track = p => Promise.resolve(p).finally(() => { doneN++; setStartProg(32 + Math.round((doneN / 3) * 62)); });
      Promise.race([
        Promise.all([track(A.preloadGunModels()), track(A.preloadSoldierModel()), track(preloadSoldier())]),
        new Promise(r => setTimeout(() => { if (SOLDIER) r(); else setTimeout(r, 33000); }, 12000)),   // 12/24: 느린 인터넷은 병사를 45초까지 기다림(12초에 시작하면 병사가 알약으로 나옴)
      ]).then(() => {
        assetsReady = true;
        { const r = $("rot-load"); if (r) { r.textContent = "다 불러왔어요. 돌리면 바로 시작할 수 있어요"; r.className = "ok"; } }   // 12/24: 세로로 들어온 사람도 불러오는 중인지 알 수 있게
        setStartProg(100);
        const b = $("btn-start"); b.disabled = false; b.textContent = "시작";
        if (loadFail) { $("loading-go").classList.add("hidden"); $("start").classList.remove("hidden"); b.textContent = "새로 고침"; $("mode-desc").textContent = "게임 파일을 다 받지 못했어요. 새로 고침해 주세요."; return; }
        if (window.ISLE_DAILY) window.ISLE_DAILY.paint();
        if (RESUME && RESUME.play) { RZ.need = QS.get("autostart") !== "1"; startPlay(); if (RESUME.why !== "fresh") showNotice("화면이 멈춰서 새 판으로 이어 드려요", 4); return; }
        if (QS.get("autostart") === "1") { startPlay(); return; }
        if (LEAN) { leanPre(); leanEarly(400); return; }   // 12/22 약한 기기: 첫 화면은 정지 그림뿐. 12/25: 3D 는 그리지 않고 판만 조금씩 미리 만듦
        // 버튼 활성화 후 다음 프레임에 배경 3D 장면 구성(옛 노트북에서 버튼을 셰이더 번역이 막지 않게)
        setTimeout(() => {
          if (!started && !startingMatch && !st) {
            ensureMapScripts(soloMode, soloMap, dmPick()).then(() => {
              if (!started && !startingMatch && !st) newMatch(firstSeed());
              idleWarm();
            });
          } else idleWarm();
        }, 40);
      });
      requestAnimationFrame(loop);
    }, 0));
  }
  // 그래픽 가속이 꺼진 브라우저: 무엇을 켜면 되는지 알려 줌(전엔 '준비 중'에서 멈춘 것처럼 보였음)
  function gpuHelp(dead) {
    if ($("gpu-help")) return;
    const d = document.createElement("div"); d.id = "gpu-help";
    d.innerHTML = `<b>${dead ? "이 브라우저에서 3D 를 켤 수 없어요" : "브라우저의 그래픽 가속이 꺼져 있어 많이 느려요"}</b><span>크롬·엣지 설정 → 시스템 → ‘가능한 경우 그래픽 가속 사용’을 켜고 브라우저를 다시 열어 주세요.</span><button type="button">닫기</button>`;
    d.querySelector("button").addEventListener("click", () => d.remove());
    document.body.appendChild(d);
    if (dead) { const b = $("btn-start"); if (b) b.textContent = "3D 를 켤 수 없음"; }
  }
  function onResize() {
    VW = innerWidth; VH = innerHeight; uiN = 0;
    document.documentElement.style.setProperty("--hs", Math.max(1, Math.min(1.5, innerWidth / 1280)).toFixed(3));
    if (!renderer) return;
    renderer.setSize(innerWidth, innerHeight, false);
    applyPR();   // 12/20: 창을 큰 모니터로 옮기거나 키우면 점 수 상한을 다시 계산
    camera.aspect = innerWidth / innerHeight;
    camera.updateProjectionMatrix();
  }
  let vmLightRef = null;
  const KIND2 = { 돌격소총: "소총", 기관단총: "기관", 저격총: "저격", 산탄총: "산탄", 권총: "권총" };   // 폰 무기 이름 옆 종류 두 글자
  // 조준 당김 배율(시야 tan 기준). 저격은 렌즈 따로
  const ADS_ZOOM = { pistol: 1.4, smg: 1.4, rifle: 1.6, carbine: 1.6, shotgun: 1.3, fist: 1.1, revolver: 1.5, battle: 1.6, marksman: 2.4, lmg: 1.5, autopistol: 1.4, twin: 1.2, bow: 1.5, oar: 1 };   // 예전(모두 55도 ≈ 1.29배)보다 더 당김
  function adsZoom() { return ADS_ZOOM[vmId] || 1.3; }
  // ───────── 자동 화질(12/13 실기기 렉) ─────────
  // 단계(0 높음 … 4 가장 낮음): 해상도 배율 → 후처리 끔·거리 줄임 → 그림자 맵 512 → 그림자 끔. 폰은 2단계에서 시작해 넉넉하면 올림.
  // 단계 안에서는 '움직이는 해상도'(Q.drs 1 → 0.75)로 먼저 버팀: 1초마다 그림 간격(가운데값)을 재서 느리면 해상도부터 조금 내리고,
  // 그래도 느리면 한 단계 내림. 올릴 땐 4초 넘게 넉넉할 때만, 방금 내려온 단계로는 20초 동안 다시 안 올라감(오르내림 반복 방지).
  // ?q=low|high|auto 또는 localStorage 'isleQ'. 자동 시험 브라우저(webdriver)는 사진이 바뀌지 않게 '높음' 고정(?q=auto 면 자동).
  const Q_PR = MOBILE ? [1.25, 1.0, 0.9, 0.8, 0.8] : [1.25, 1.0, 0.85, 0.8, 0.8];   // 12/14 BK '폰 렉 심함': 폰 가장 낮음도 0.8(12/14 BK: 0.5·0.65 는 화면이 뭉개짐 → 해상도는 안 내리고 다른 걸 줄임)
  const Q = { mode: "auto", cap: 0, capBad: 0, lastDraw: 0, lv: MOBILE ? 2 : 0, qStart: 0, drs: 1, ft: [], good: 0, bad: 0, block: -1, blockT: 0, noPost: false, ultra: false, uft: [], ubad: 0 };
  // 12/22 재채점 '폰 3D가 계단처럼 깨짐': 폰은 다른 효과보다 해상도를 먼저 올림. 아래는 CSS 1점당 그리는 점 수(0번 = 단계 기본값 그대로).
  // 0~2단계에서만 쓰고(3·4단계·아주 낮음·30fps 고정은 예전과 똑같음), 느려지면 가장 먼저 되돌려 줌. phoneRes 참고
  const RES = [0, 1.05, 1.2, 1.4, 1.6, 1.75];
  Object.assign(Q, { rs: 0, rBad: 0, ban: 99, banT: 0, banN: 0, chT: 99, tri: "", m0: 0 });
  const PF = { h: null, n: 0, sum: 0, sent: false, skip: true };   // 12/22 기기별 속도 기록(아래 '기기별 속도 기록' 참고). 판 시작 때 pfReset 이 먼저 불리므로 여기서 만든다
  (function () { let m = QS.get("q"); try { if (!m) m = localStorage.getItem("isleQ"); else localStorage.setItem("isleQ", m); } catch (e) {} if (!m && navigator.webdriver) m = "high"; if (m === "ultra" && MOBILE) m = "auto"; /* 폰은 최상을 못 씀 → 기본(자동) */ Q.mode = m === "low" || m === "high" || m === "min" ? m : "auto"; if (m === "ultra") { Q.mode = "high"; Q.ultra = true; Q.ultraSh = true; Q.ultraPref = true; } /* 12/17 PC 최상: 보이는 것만 더함(안개·시야·계산은 높음과 같음). 폰은 높음 */ if (Q.mode === "low") Q.lv = 3; if (Q.mode === "min") { Q.lv = 2; Q.cap = 30; } if (Q.mode === "high") Q.lv = 0;
    // 12/14 BK '폰 렉 심함': 지난 판에 느렸던 폰(isleWeak)·메모리 적은 폰은 낮은 단계에서 시작, 30fps 로 묶였던 폰은 다시 묶고 시작
    if (MOBILE && Q.mode === "auto") { let w = 0, c = 0; try { w = localStorage.getItem("isleWeak") === "1"; c = localStorage.getItem("isleCap") === "1"; } catch (e) {} const dm = navigator.deviceMemory || 8;
      // 12/24 키즈폰(보급형 갤럭시): 메모리가 넉넉해 보여도 그래픽 칩이 약하면 가볍게 준비(LEAN)하고 3단계에서 시작
      let g = ""; try { const x = document.createElement("canvas").getContext("webgl"), e = x && x.getExtension("WEBGL_debug_renderer_info"); g = Q.gpu = x ? String(x.getParameter(e ? e.UNMASKED_RENDERER_WEBGL : x.RENDERER)) : ""; const lose = x && x.getExtension("WEBGL_lose_context"); if (lose) lose.loseContext(); } catch (e) {}
      const chip = /mali-(t|g31|g5[127]|g7[12]\b)|adreno \(tm\) ([345]\d\d|61\d)|powervr/i.test(g);
      if (c || dm <= 2) { Q.lv = 4; Q.cap = 30; } else if (w || dm <= 4 || chip) Q.lv = 3; }
    Q.qStart = Q.lv; })();
  // 12/14 BK '다른 PC에서 렉이 엄청 심함': 약한 PC 는 폰처럼 가벼운 섬(풀·덤불 수, 그림자, 안티에일리어싱 끔)으로 그림.
  // 가벼움 = 폰 · 화질 '낮음' · 지난 판에 자동 화질이 3단계 아래로 내려간 PC(isleWeak) · 내장/소프트웨어 그래픽(Intel·SwiftShader 등).
  // 자동 시험 브라우저는 사진이 바뀌지 않게 감지 안 함. 화질 '높음'을 고르면 항상 무거운 그림.
  const LIGHT = (function () {
    if (MOBILE) return true;
    try { const g0 = document.createElement("canvas").getContext("webgl"), e0 = g0 && g0.getExtension("WEBGL_debug_renderer_info"); Q.gpu = e0 ? String(g0.getParameter(e0.UNMASKED_RENDERER_WEBGL)) : (g0 ? String(g0.getParameter(g0.RENDERER)) : ""); } catch (e) {}   // 12/19: 화질을 직접 고른 경우에도 설정 맨 아래에 그래픽 이름이 보이게(전엔 '알 수 없음')
    if (Q.mode === "low" || Q.mode === "min") return true;   // 12/19: 그래픽 이름을 먼저 읽고 돌아감(옛 내장그래픽 + 낮음 감지용)
    if (Q.mode === "high" || navigator.webdriver) return false;
    try { if (localStorage.getItem("isleWeak") === "1") return true; } catch (e) {}
    try { const g = document.createElement("canvas").getContext("webgl"), ext = g && g.getExtension("WEBGL_debug_renderer_info"), r = ext ? String(g.getParameter(ext.UNMASKED_RENDERER_WEBGL)) : ""; Q.gpu = r; if (/swiftshader|llvmpipe|software|basic render|intel|mali|adreno|powervr|radeon\(tm\) graphics|radeon graphics|radeon vega|vega \d|geforce mx|\bmx ?[1-5]\d0\b/i.test(r)) return true; } catch (e) {}
    return (navigator.hardwareConcurrency || 8) <= 4;
  })();
  if (LIGHT && !MOBILE && Q.mode === "auto") { Q.lv = 2; Q.qStart = 2; }
  if (!MOBILE && Q.mode === "auto") { try { if (localStorage.getItem("isleCap") === "1") { Q.lv = 4; Q.qStart = 4; Q.cap = 30; } } catch (e) {} }
  // 12/19 BK '사양 낮은 컴퓨터는 안 될 듯(30~40 오락가락 끊김)': 옛 인텔 내장 그래픽(HD·UHD, Iris·Arc 제외)은 처음부터 가장 낮은 단계 + 30fps 고정으로 시작 → 숫자는 낮아도 고르게(끊김 없음). 설정에서 화질을 고르면 풀림. 게임 계산은 그대로라 공정
  if (!MOBILE && (Q.mode === "auto" || Q.mode === "low") && /intel/i.test(Q.gpu || "") && /\b(u?hd) graphics\b/i.test(Q.gpu || "") && !/iris|arc/i.test(Q.gpu || "")) { Q.lv = 4; Q.qStart = 4; Q.cap = 30; Q.oldGpu = 1; }   /* 12/19 낮음을 골라도 옛 내장그래픽은 가장 가볍게 */
  // ───────── 가벼운 재질(12/22 23:08 BK '보급형 노트북은 페이지 자체가 얼어버리더라') ─────────
  // 원인: 시작 화면에서 재질 80여 벌을 한꺼번에 번역시키고 끝나기도 전에 그려서, 약한 그래픽 칩이 다 끝낼 때까지 페이지가 굳음(구형 노트북 흉내 시험: 한 번에 최대 20초).
  // → LEAN 기기는 ① 첫 화면에서 3D 를 아예 만들지 않고 ② 시작을 누르면 두 벌씩 번역하며 진행률을 보이고 ③ 빛 계산을 짧은 식으로 바꿈(번역·그리기 모두 가벼움). 맵·규칙·적은 똑같음
  // 지난번에 준비하다 멈췄던 기기(isleBoot 가 남아 있음)는 무엇을 골랐든 이번엔 가장 가볍게 켬
  const BOOT = (() => { let o = null; try { o = JSON.parse(localStorage.getItem("isleBoot") || "null"); } catch (e) {} return { crashed: !!(o && Date.now() - o.t < 3 * 864e5 && !navigator.webdriver), on: false }; })();
  function bootMark(on) { if (BOOT.on === on) return; BOOT.on = on; try { if (on) localStorage.setItem("isleBoot", JSON.stringify({ t: Date.now() })); else localStorage.removeItem("isleBoot"); } catch (e) {} }
  addEventListener("pagehide", () => bootMark(false));
  document.addEventListener("visibilitychange", () => { if (document.hidden && !started && !startingMatch) bootMark(false); });   // 12/25: 첫 화면에서 미리 만들다 다른 앱으로 간 폰이 창을 지워도 '멈췄던 기기'로 보지 않게
  const SOFT_GPU = !navigator.webdriver && /swiftshader|llvmpipe|software|basic render/i.test(Q.gpu || "");   // 브라우저의 '그래픽 가속'이 꺼져 CPU 로 그리는 중
  if (SOFT_GPU && Q.mode !== "high" && !MOBILE) { Q.lv = 4; Q.cap = 30; Q.oldGpu = 1; Q.qStart = 4; }
  if (BOOT.crashed) { Q.mode = "auto"; if (MOBILE) { Q.lv = 4; Q.cap = 30; Q.ultra = false; } else { Q.lv = 4; Q.cap = 30; Q.oldGpu = 1; Q.ultra = false; } Q.qStart = Q.lv; try { localStorage.setItem("isleLean", "1"); } catch (e) {} }
  // 12/24 약한 기기: 시작을 누른 뒤에야 받던 맵·총·차 그림 2.3~4MB 를 첫 화면을 보는 동안 조용히 받아 둠(3개씩, 낮은 순위, 데이터 절약이면 안 함). 3D 는 만들지 않음
  //   목록은 tests/test_isle_prefetch.py 가 파일·꼬리표를 확인(꼬리표를 바꾸면 여기도 같이)
  const PRE_ALL = ["models/island/props.glb?v=20261224_look9", "sfx/breath-b.mp3", "tex/cloth_fold_512.jpg?v=20261222", "tex/cloth_weave_512.jpg?v=20261222", "tex/gnd_rock_c_512.jpg?v=20261222", "tex/gun_metal_512.jpg?v=20261221", "tex/gun_poly_512.jpg?v=20261221", "tex/gun_wood_512.jpg?v=20261221", "tex/town/corrugated_d_512.jpg?v=20261216", "tex/town/paintwood_d_512.jpg?v=20261216", "tex/town/planks_d_512.jpg?v=20261216", "tex/town/plaster_d_512.jpg?v=20261216", "tex/town/rooftile_d_512.jpg?v=20261216", "tex/town/signplate_512.jpg?v=1", "tex/town/slate_d_512.jpg?v=20261216", "tex/town/tingate_d_512.jpg?v=20261216"];
  const PRE_M = ["tex/leaf_512.webp?v=20261223b", "models/island/jeep_lite.glb?v=20261223v", "models/island/moto_lite.glb?v=20261223v", "models/island/props_c_1024.webp?v=20261224_look9", "tex/gnd_lite_512.jpg?v=20261222", "tex/palm_512.webp?v=20261223b", "tex/veh/jeep_l_1024.webp?v=20261223v", "tex/veh/jeep_n_512.jpg?v=20261223v", "tex/veh/moto_l_1024.webp?v=20261223v", "tex/veh/moto_n_512.jpg?v=20261223v"];
  const PRE_P = ["tex/leaf_1024.webp?v=20261223b", "models/island/jeep.glb?v=20261223v", "models/island/moto.glb?v=20261223v", "models/island/props_c_2048.webp?v=20261224_look9", "models/island/props_n_1024.webp?v=20261224_look9", "tex/gnd_dirt_c_512.jpg?v=20261222", "tex/gnd_dirt_n_512.jpg?v=20261222", "tex/gnd_grass_c_512.jpg?v=20261222", "tex/gnd_grass_n_512.jpg?v=20261222", "tex/gnd_rock_n_512.jpg?v=20261222", "tex/gnd_sand_c_512.jpg?v=20261222", "tex/gnd_sand_n_512.jpg?v=20261222", "tex/palm_1024.webp?v=20261223b", "tex/veh/jeep_c_1024.webp?v=20261223v", "tex/veh/jeep_n_1024.jpg?v=20261223v", "tex/veh/moto_c_1024.webp?v=20261223v", "tex/veh/moto_n_1024.jpg?v=20261223v"];
  // 12/25 첫 화면 빨리: 사이트 서버는 .glb 를 눌러 보내지 않음 → 미리 눌러 둔 짝(.glb.gz, tools/isle_gz_models.py)을 받아 브라우저가 품(모델 9개 합 2.3MB → 1.3MB).
  // 짝이 없거나 풀 수 없으면(옛 브라우저·중간에 끊김) 원래 .glb 를 그대로 받음. 서버가 스스로 풀어서 주는 경우도 앞 글자(glTF)로 알아봄
  const GZ_MODELS = ["Mannequin.glb", "guns.glb", "acc.glb", "island/soldier-m.glb", "island/props.glb", "island/jeep.glb", "island/jeep_lite.glb", "island/moto.glb", "island/moto_lite.glb", "island/truck.glb", "island/truck_lite.glb"];
  const gzOK = typeof DecompressionStream === "function" && QS.get("gz") !== "0";
  function gzUrl(u) { const q = u.indexOf("?"), a = q < 0 ? u : u.slice(0, q); return gzOK && a.startsWith("models/") && GZ_MODELS.includes(a.slice(7)) ? a + ".gz" + (q < 0 ? "" : u.slice(q)) : u; }
  async function gzRead(u) {
    const r = await fetch(u); if (!r.ok) throw new Error("gz " + r.status);
    const b = await r.arrayBuffer(), h = new Uint8Array(b, 0, 4);
    if (h[0] === 0x67 && h[1] === 0x6c) return b;
    if (h[0] !== 0x1f || h[1] !== 0x8b) throw new Error("gz ?");
    return new Response(new Blob([b]).stream().pipeThrough(new DecompressionStream("gzip"))).arrayBuffer();
  }
  function gzModels() {
    const P = window.THREE_EXT && window.THREE_EXT.GLTFLoader && window.THREE_EXT.GLTFLoader.prototype; if (!P || P._gz || !gzOK) return;
    const load = P._gz = P.load;
    P.load = function (url, ok, prog, err) {
      const u = gzUrl(url); if (u === url) return load.call(this, url, ok, prog, err);
      gzRead(u).then(b => { const v = new DataView(b); if (v.getUint32(8, true) !== b.byteLength) throw new Error("gz 길이"); return b; }).then(b => this.parse(b, url.slice(0, url.lastIndexOf("/") + 1), g => { try { ok(g); } catch (e) { console.error(e); if (err) err(e); } }, err || console.error), () => load.call(this, url, ok, prog, err));
    };
  }
  function leanPre() {
    if (navigator.connection && navigator.connection.saveData || !window.fetch) return;
    const L = PRE_ALL.concat(MOBILE ? PRE_M : PRE_P); let i = 0; if (!MOBILE && isLowDev()) L[L.indexOf("tex/leaf_1024.webp?v=20261223b")] = "tex/leaf_512.webp?v=20261223b";   // 옛 노트북은 작은 잎 무늬를 씀
    const next = () => { if (i < L.length && !started) fetch(gzUrl(L[i++]), { priority: "low" }).then(r => r.arrayBuffer()).then(next, next); };
    next(); next(); next();
  }
  const LEAN = (() => {
    const q = /[?&]lean=([01])/.exec(location.search); if (q) return q[1] === "1";
    if (BOOT.crashed || SOFT_GPU) return true;
    const old = !MOBILE && /intel/i.test(Q.gpu || "") && /\b(u?hd) graphics\b/i.test(Q.gpu || "") && !/iris|arc/i.test(Q.gpu || "");
    if (Q.mode === "high") return old && !navigator.webdriver;   // '높음'을 골라 둔 옛 노트북도 시작할 때 굳지 않게(풀·거리는 고른 대로)
    try { if (localStorage.getItem("isleLean") === "1") return true; } catch (e) {}
    if (MOBILE) return Q.mode === "auto" && Q.lv >= 3;
    if (!LIGHT || navigator.webdriver) return !!Q.oldGpu;
    return !(/iris.*xe|\barc\b|radeon.*\b[6-9][0-9]0m\b/i.test(Q.gpu || "") && (navigator.hardwareConcurrency || 0) >= 8);
  })();
  // 짧은 빛 식: 번들거림은 지수 하나로, 반사 그림(env)은 하늘·땅 두 색으로. 재질마다 덧댄 무늬(땅·옷감·총)는 그대로 붙음
  function leanChunks() {
    const C = THREE.ShaderChunk;
    C.lights_physical_pars_fragment = `struct PhysicalMaterial { vec3 diffuseColor; float roughness; vec3 specularColor; float specularF90;
  #ifdef USE_CLEARCOAT
    float clearcoat; float clearcoatRoughness; vec3 clearcoatF0; float clearcoatF90;
  #endif
  #ifdef IOR
    float ior;
  #endif
};
vec3 clearcoatSpecularDirect = vec3(0.0); vec3 clearcoatSpecularIndirect = vec3(0.0); vec3 sheenSpecularDirect = vec3(0.0); vec3 sheenSpecularIndirect = vec3(0.0);
void RE_Direct_Physical(const in IncidentLight directLight, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  vec3 irr = saturate(dot(geometryNormal, directLight.direction)) * directLight.color;
  float a2 = max(pow2(pow2(material.roughness)), 0.004), nh = saturate(dot(geometryNormal, normalize(directLight.direction + geometryViewDir)));
  reflectedLight.directSpecular += irr * material.specularColor * (0.25 * RECIPROCAL_PI / a2) * exp2((nh - 1.0) * 2.885 / a2);
  reflectedLight.directDiffuse += irr * RECIPROCAL_PI * material.diffuseColor;
}
void RE_IndirectDiffuse_Physical(const in vec3 irradiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  reflectedLight.indirectDiffuse += irradiance * RECIPROCAL_PI * material.diffuseColor;
}
void RE_IndirectSpecular_Physical(const in vec3 radiance, const in vec3 irradiance, const in vec3 clearcoatRadiance, const in vec3 geometryPosition, const in vec3 geometryNormal, const in vec3 geometryViewDir, const in vec3 geometryClearcoatNormal, const in PhysicalMaterial material, inout ReflectedLight reflectedLight) {
  vec3 cw = irradiance * RECIPROCAL_PI;
  reflectedLight.indirectSpecular += radiance * material.specularColor * (1.0 - 0.3 * material.roughness) + cw * material.specularColor * 0.15;
  reflectedLight.indirectDiffuse += material.diffuseColor * cw * 0.95;
}
#define RE_Direct RE_Direct_Physical
#define RE_IndirectDiffuse RE_IndirectDiffuse_Physical
#define RE_IndirectSpecular RE_IndirectSpecular_Physical
float computeSpecularOcclusion(const in float dotNV, const in float ambientOcclusion, const in float roughness) { return ambientOcclusion; }`;
    // 반사 그림은 아래 두 색 식으로 대신하니 읽지 않음. 빈 글로 두면 PMREM 흐림 셰이더가 함수가 없어 번역 실패(12/23) → 이름만 남긴 짧은 함수
    C.cube_uv_reflection_fragment = `#ifdef ENVMAP_TYPE_CUBE_UV
vec3 bilinearCubeUV(sampler2D envMap, vec3 direction, float mipInt) { return vec3(0.7); }
vec4 textureCubeUV(sampler2D envMap, vec3 sampleDir, float roughness) { return vec4(vec3(0.7), 1.0); }
#endif`;
    C.envmap_physical_pars_fragment = `#ifdef USE_ENVMAP
vec3 getIBLIrradiance(const in vec3 normal) { float u = inverseTransformDirection(normal, viewMatrix).y * 0.5 + 0.5; return PI * mix(vec3(0.17, 0.16, 0.13), vec3(0.62, 0.72, 0.84), u) * envMapIntensity; }
vec3 getIBLRadiance(const in vec3 viewDir, const in vec3 normal, const in float roughness) { float u = inverseTransformDirection(reflect(-viewDir, normal), viewMatrix).y; return mix(vec3(0.15, 0.14, 0.11), vec3(0.70, 0.80, 0.92), smoothstep(-0.25, 0.6, u)) * envMapIntensity; }
#endif`;
  }
  // 계단 방지(MSAA)를 켤 폰: 센 안드로이드(8코어·메모리 8GB) + A12 칩 이상 아이폰·아이패드(iOS 17 은 A12 부터, iPadOS 26 도 A12 부터 깔림 — 아이폰은 메모리 값을 안 알려 줘서 OS 판으로 봄).
  // 폰 GPU 는 칸 단위로 그려 MSAA 값이 쌈. 다만 후처리 판을 거치면 그 이점이 사라지고 MSAA 도 꺼지므로, 이런 폰은 후처리 대신 해상도를 올림. ?aa=0|1 은 시험용
  const AA_PHONE = (() => {
    if (!MOBILE || Q.mode === "low" || Q.mode === "min" || Q.lv > 2) return false;
    const q = /[?&]aa=([01])/.exec(location.search); if (q) return q[1] === "1";
    if ((navigator.hardwareConcurrency || 0) >= 8 && (navigator.deviceMemory || 0) >= 8) return true;
    const ua = navigator.userAgent, ip = /iPhone OS (\d+)_/.exec(ua), v = /Version\/(\d+)/.exec(ua);
    if (ip) return +ip[1] >= 17;
    return /iPad|Macintosh/.test(ua) && navigator.maxTouchPoints > 1 && !!v && +v[1] >= 26;
  })();
  const RES_TOP = AA_PHONE ? 5 : 4;
  function resStart() {   // 지난 판에 버틴 해상도에서 시작(없으면 센 폰 1.2, 나머지는 예전과 같은 0.9)
    if (!MOBILE || Q.lv > 2 || Q.cap) return 0;
    if (Q.mode === "high") return AA_PHONE ? 4 : 0;
    if (Q.mode === "low" || Q.mode === "min") return 0;
    let v = null; try { v = localStorage.getItem("isleRs"); } catch (e) {}
    return v == null || !(+v >= 0) ? (AA_PHONE ? 2 : 0) : Math.min(RES_TOP, +v | 0);
  }
  Q.rs = resStart();
  const isLowDev = () => !!(Q.oldGpu || (MOBILE && Q.lv >= 4));   // 12/19 10차 3번: 약한 기기(옛 내장그래픽 · 폰 가장 낮음) 전용 경량화 조건
  const KIDS = Q.mode === "min";   // 아주 낮음(12/15 BK '해상도로만 낮출 수 있어? 품질 많이 떨어짐'): 그림은 폰 기본(2단계)과 같고 해상도 1.0, 가벼움은 30fps 고정으로만
  const basePR = () => MOBILE && Q.lv <= 2 ? Math.max(Q_PR[Q.lv], RES[Q.rs]) : Q_PR[Math.min(Q.lv, 4)];
  function applyPR() { let pr = Math.min(window.devicePixelRatio || 1, KIDS ? 1.0 : Q.ultra ? 2 : basePR()) * Q.drs; pr = Math.max(Math.min(window.devicePixelRatio || 1, 0.7), pr); /* 0.7 밑으로는 안 내림(글자·적이 뭉개짐) */ /* 12/20 BK '노트북을 HDMI 로 큰 모니터에 연결하니 많이 느림': 그릴 점 수에 상한(노트북 화면 1080p 정도). 큰·고해상도 화면에서만 걸리고, 글자·단추(HTML)는 그대로 또렷 */ { const css = Math.max(1, innerWidth * innerHeight), mp = (Q.ultra ? 4.2 : [2.4, 2.2, 2.0, 1.7, 1.4][Math.min(Q.lv, 4)]) * 1e6 * Math.max(0.6, Q.drs * Q.drs); pr = Math.max(0.45, Math.min(pr, Math.sqrt(mp / css))); } if (Math.abs(renderer.getPixelRatio() - pr) > 0.001) renderer.setPixelRatio(pr); }
  // 12/24 BK '내 컴퓨터도 중간에 한두 번 멈춘다': PC 는 잠깐 느려져 화질이 3·4단계로 내려가면 후처리·그림자가 꺼지며 재질 100여 벌이 판 도중 새로 번역돼 굳었음
  // → PC 와 약한 기기는 판을 시작할 때 정한 그림자·후처리 켬/끔을 그 판이 끝날 때까지 지킴(해상도·거리만 내림). 보통 폰은 두 벌을 미리 번역해 두므로 그대로
  //   보통 폰도 그림자는 지킴(4단계는 그림자 칸을 비움) → 그림자 켬·끔 두 벌을 다 준비하지 않아 시작이 빨라짐. 후처리는 센 폰이 판 도중 켤 수 있어 지금처럼 미리 준비
  const lockQ = () => { if (sun) { sun.userData.shLock = !!sun.castShadow; sun.userData.ppLock = LEAN || !MOBILE ? !!Q.noPost : undefined; } };
  function applyQuality() {
    if (!renderer) return;
    applyPR();
    CL_ON.value = isLowDev() ? 0 : 1;   // 12/22 가장 낮은 단계는 병사 옷감 무늬를 읽지 않음
    const sm = Q.lv >= 3 ? 512 : (LIGHT ? 1024 : Q.ultraSh ? 4096 : 2048);
    if (sun && sun.shadow.mapSize.x !== sm) { sun.shadow.mapSize.set(sm, sm); if (sun.shadow.map) { sun.shadow.map.dispose(); sun.shadow.map = null; } }
    if (sun) {
      sun.shadow.normalBias = Q.ultraSh ? 0.03 : 0.04;
      // 12/24 BK 키즈폰 '시작하면 멈추고 한참 응답이 없다': 판 시작 몇 초 뒤 자동 화질이 4단계로 내려가며 그림자를 끄면, 재질 40여 벌이 한꺼번에 새로 번역돼 굳었음.
      // → 약한 기기(LEAN)는 폰이면 그림자 없이 시작하고, PC 는 시작할 때의 켬/끔을 판 내내 지킴(4단계에선 그림자 칸만 비워 그리는 일을 없앰)
      const want = Q.lv < 4 && !(LEAN && MOBILE), lk = sun.userData.shLock, ghost = lk === true && !want;
      sun.castShadow = lk === undefined ? want : lk;
      if (sun.shadow.autoUpdate === ghost) { sun.shadow.autoUpdate = !ghost; sun.shadow.needsUpdate = true; }
      const SR = (MOBILE ? [40, 40, 34, 28, 28] : [60, 60, 50, 40, 40])[Q.lv] * (ghost ? 0.001 : 1);   // 그림자 그리는 범위(반경 m): 낮은 단계는 좁게(맵 한 칸이 덜 커지게)
      const c = sun.shadow.camera; if (c.right !== SR) { Object.assign(c, { left: -SR, right: SR, top: SR, bottom: -SR }); c.updateProjectionMatrix(); }
    }
    Q.noPost = sun && sun.userData.ppLock !== undefined ? sun.userData.ppLock : MOBILE ? Q.lv >= 2 || AA_PHONE : Q.lv >= 3;   // 폰은 2단계부터 후처리(화면 한 번 더 그리기) 끔 · MSAA 폰은 늘 끔(켜면 계단이 되살아남)
    // 2단계부터 풀·덤불 거리와 먼 경치를 줄이고 안개를 조금 짙게(먼 칸이 덜 튀어 보이게)
    const low4 = (MOBILE || Q.oldGpu) && Q.lv >= 4;   // 12/19 옛 내장그래픽 PC·아주 낮음도 폰 가장 낮음처럼   // 폰 가장 낮음: 풀·덤불·먼 칸을 더 줄이고 안개로 가림
    // '아주 낮음'(KIDS, 12/14 BK: 테스터 폰이 보급형 키즈폰): 풀·덤불은 가까이만, 해상도는 그대로 0.8(멀리 보이는 거리·안개는 가장 낮음과 같게: 먼 적을 못 보는 불공정 없게)
    if (vis && vis.setDist) vis.setDist(low4 ? 0.42 : ([1, 1, 0.85, 0.7, 0.55][Q.lv] || 0.55), low4 ? 150 : ([0, 0, 0, 260, 190][Q.lv] || 0));
    if (vis && vis.fog) { vis.fogQ = low4 ? 1.9 : ([1, 1, 1, 1.25, 1.55][Q.lv] || 1); if (vis.fogBase && inMatch) scene.fog.density = Math.min(FOG_CAP, vis.fogBase * vis.fogQ); }
  }
  function setLv(lv) { Q.lv = lv; Q.good = Q.bad = 0; if (lv > 2) Q.rs = 0; applyQuality(); }   // 내릴 때는 지금 해상도 배율을 그대로 둠(단계를 내렸는데 화면이 오히려 선명해지지 않게)
  // 12/17 PC 최상: 중간 fps 가 45 아래인 구간이 2번 연속이면 한 판 내내 '높음'으로 내림(되돌아가지 않음) + 12/19 5차: 1회 작은 알림
  function ultraWatch(dt) {
    if (Q.ultraLock) return;
    if (!inMatch || document.hidden) { Q.uft.length = 0; return; }
    if (Q.grace > 0) { Q.uft.length = 0; return; }
    Q.uft.push(dt); let sum = 0; for (const x of Q.uft) sum += x; if (sum < 1) return;
    const sr = Q.uft.slice().sort((a, b) => a - b), fps = 1 / Math.max(1e-3, sr[sr.length >> 1]); Q.uft.length = 0;
    if (fps < 45) {
      if (++Q.ubad >= 2) {
        Q.ultra = false; Q.ultraSh = false;
        if (post) { post.mat.uniforms.uAO.value = post.mat.uniforms.uBL.value = 0; post.taaOn = false; post.mat.uniforms.tDiffuse.value = post.rt.texture; }
        setUltraRelief(false); applyQuality();
        if (!Q.uNotified) { Q.uNotified = 1; showNotice("프레임이 낮아져 화질을 '높음'으로 조정했어요", 3.6); }
      }
    } else Q.ubad = 0;
  }
  // 12/22 폰 해상도 올림·내림(0~2단계). 1초마다 불림, true = 이번 1초는 여기서 끝(아래 예전 규칙으로 안 감)
  //  올림: 4초(높은 칸은 6초) 넉넉하면 한 칸. 60Hz 화면은 여유가 숫자로 안 보이므로 '올려 보고 느려지면 되돌림' — 느려져 되돌린 칸은 4분, 두 번째부터는 판 내내 다시 안 해 봄.
  //    90·120Hz 화면은 60 위에서도 재 봄: 올린 뒤 그림 수가 5분의 1 넘게 줄면 되돌리고 2분 쉼(매끄러움을 해상도와 바꾸지 않게).
  //  내림: 2초 연속 느리면 한 칸, 많이 느리면 한 번에 기본값까지. 해상도를 다 돌려준 뒤에도 느릴 때만 예전 규칙(움직이는 해상도 → 단계)이 이어받음
  function setRes(rs, tri) { Q.rs = rs; Q.tri = tri; Q.chT = 0; Q.good = Q.rBad = 0; applyPR(); if (!tri) saveRes(); }
  function saveRes() { try { localStorage.setItem("isleRs", String(Math.max(Q.rs, AA_PHONE ? 1 : 0))); } catch (e) {} }   // 다음 판 시작 값(10초 버틴 칸 또는 내려온 칸)
  function phoneRes(fps, mean) {
    Q.chT++; if (Q.banT > 0 && --Q.banT <= 0) Q.ban = 99;
    const tri = Q.chT <= 8 ? Q.tri : "", late = fps < 50 || mean < 54, slow = late || (tri === "rs" && mean < Q.m0 * 0.8);
    if (slow && (Q.rs > 0 || tri === "lv")) {
      Q.good = 0;
      if (++Q.rBad < 2 && mean >= 35) return true;
      if (!tri && Q.chT < 3 && mean >= 35) return true;
      const again = tri && late ? (++Q.banN > 1 ? 1e9 : 240) : tri ? 120 : 90;   // 올려 보다 느려짐 · 매끄러움이 줄어듦 · 나중에 느려짐(열·싸움)
      if (tri === "lv") { Q.ban = -1; Q.banT = again; Q.tri = ""; Q.chT = Q.rBad = 0; setLv(Q.lv + 1); return true; }   // 방금 올린 단계 탓 → 단계만 되돌림
      Q.ban = Q.rs; Q.banT = again; setRes(tri || mean >= 42 ? Q.rs - 1 : 0, ""); return true;
    }
    if (!slow) Q.rBad = 0;
    if (Q.chT === 10 && !slow) saveRes();
    if (fps <= 57 || Q.drs < 1) return false;
    const next = Q.rs + 1, more = next <= RES_TOP && RES[next] <= (window.devicePixelRatio || 1) + 0.2;
    if (!more && Q.ban > 0) return false;   // 해상도가 꼭대기 → 이제 다른 효과(단계)를 올려도 됨
    if (Q.ban <= next) { Q.good = 0; return true; }   // 여유 없는 폰: 해상도도 단계도 그대로
    if (++Q.good >= (Q.rs >= 3 ? 6 : 4)) { Q.m0 = mean; setRes(next, "rs"); }
    return true;
  }
  function autoQuality(dt) {
    if (Q.ultra) ultraWatch(dt);
    if (Q.mode !== "auto" || !inMatch || document.hidden || Q.cap) { Q.ft.length = 0; return; }
    if (Q.grace > 0) { Q.grace -= dt; Q.ft.length = 0; return; }
    if (Q.blockT > 0 && (Q.blockT -= dt) <= 0) Q.block = -1;
    Q.ft.push(dt);
    let sum = 0; for (const x of Q.ft) sum += x;
    if (sum < 1) return;
    const sorted = Q.ft.slice().sort((a, b) => a - b), med = sorted[Math.floor(sorted.length * 0.75)], fps = 1 / Math.max(1e-3, med);   // 느린 쪽 1/4 경계값: 가끔 튀는 한 장(쓰레기 수거 등)엔 안 흔들리고, 12/19 BK 테스터 옛 내장 그래픽 노트북 'FPS 30~70 출렁임'(가운데값은 50~57이라 화질이 안 내려갔음)은 잡음
    const mean = Q.ft.length / sum; Q.ft.length = 0;
    if (MOBILE && Q.lv <= 2 && phoneRes(fps, mean)) return;
    if (fps < (MOBILE ? 48 : 50)) {
      Q.good = 0;
      if (Q.drs > 0.76 && fps > 30) { Q.drs = Math.max(0.75, Q.drs - 0.125); applyPR(); return; }   // 조금 느림: 해상도만 살짝
      if (++Q.bad >= (fps < 30 ? 1 : 2) && Q.lv < 4) { Q.block = Q.lv; Q.blockT = 20; setLv(Q.lv + 1); }
      // 폰이 가장 낮은 단계에서도 45fps 를 못 지키면(3초 연속) 30fps 로 고정: 들쭉날쭉한 끊김·발열이 줄어듦(게임 계산은 1/60초 그대로라 공정)
      // 12/19 BK '보급형 노트북 렉 심함': PC 도 가장 낮은 단계에서 느리면 해상도를 0.6배까지 더 내리고, 그래도 40fps 밑이면 30fps 고정(그림 양은 그대로라 공정)
      else if (!MOBILE && Q.lv >= 4 && Q.drs > 0.61) { Q.drs = Math.max(0.6, Q.drs - 0.1); applyPR(); }
      else if (!MOBILE && Q.lv >= 4 && fps < 40 && ++Q.capBad >= 3) { Q.cap = 30; try { localStorage.setItem("isleCap", "1"); } catch (e) {} }
      else if (MOBILE && Q.lv >= 4 && fps < 45 && ++Q.capBad >= 3) { Q.cap = 30; try { localStorage.setItem("isleCap", "1"); } catch (e) {} }
    } else if (fps > 57) {
      Q.bad = 0; Q.capBad = 0;
      if (++Q.good >= 4) {
        Q.good = 0;
        if (Q.drs < 1) { Q.drs = Math.min(1, Q.drs + 0.125); applyPR(); }
        else if (Q.lv > 0 && Q.lv - 1 !== Q.block) { setLv(Q.lv - 1); if (MOBILE && Q.lv < 2) { Q.tri = "lv"; Q.chT = 0; } }
      }
    } else { Q.good = 0; Q.bad = 0; }
  }
  function baseFov() {
    const HF = 100, v = 2 * Math.atan(Math.tan(THREE.MathUtils.degToRad(HF / 2)) / Math.max(0.3, camera.aspect));
    return Math.max(52, Math.min(68, THREE.MathUtils.radToDeg(v)));
  }

  // 시작 화면: 혼자 하기 방식 고르기(한 번 누름, 기억함)
  const MODE_DESC = { ffa: "8명 각자 · 마지막 한 사람", duo: "2명씩 4팀 · 봇이 내 동료", squad4: "4명씩 2팀 · 봇 3명이 내 동료", duel1: "결투장 1대1 · 먼저 4라운드 승리", duel2: "결투장 2대2 · 봇 동료와 4라운드 승리", tide4: "4명씩 2팀 · 물이 차오르는 라운드전 · 먼저 3승" };
  // 시작 화면: 화질 고르기(자동·높음·낮음). 바꾸면 다시 불러옴(안티에일리어싱·섬 무게는 처음에 정해짐)
  // 12/14 폰 렉: 총소리 파형은 처음 쏠 때 만들어져 첫 발마다 잠깐 멈췄음(폰에서 수십 ms) → 판 시작 뒤 한 종류씩 미리 만듦(들리지 않을 만큼 먼 소리로)
  let gunAudioWarm = false;
  // 12/16 BK '마우스 감도 조절 및 옵션' + 12/19 5차 E 폰 조작 도움(자동 사격 기본 켜짐 · 자이로 기본 꺼짐, PC 미적용)
  const SENS = { ms: 1, ts: 1, ad: 1, inv: false, autoFire: true, gyro: false };
  try {
    const o = JSON.parse(localStorage.getItem("isleSens") || "{}");
    const cl = (v, a, b) => (typeof v === "number" && isFinite(v)) ? Math.max(a, Math.min(b, v)) : 1;
    SENS.ms = cl(o.ms, 0.3, 3); SENS.ts = cl(o.ts, 0.3, 3); SENS.ad = cl(o.ad, 0.5, 1.5);
    SENS.inv = o.inv === true;
    SENS.autoFire = o.autoFire === false ? false : true;
    SENS.gyro = o.gyro === true && TOUCH;
  } catch (e) {}
  const saveSens = () => { try { localStorage.setItem("isleSens", JSON.stringify(SENS)); } catch (e) {} };
  // 12/19 5차 E(14): 폰 기울여 조준(자이로) — 기본 꺼짐, iOS 권한 요청 포함, 폰(터치)에서만 동작
  const gyroSt = { on: false, a: null, b: null };
  function wrapDeg(d) { return angWrap(d * Math.PI / 180) * 180 / Math.PI; }
  // 12/25 폰을 거의 똑바로 세우면 센서 각도(알파·베타)가 한꺼번에 뒤집혀 조준이 튀고 끊김 → 폰 뒷면이 보는 방향(옆·위아래)을 구해 그 차이를 씀
  function gyroLook(a, b, g) {
    const k = Math.PI / 180, ca = Math.cos(a * k), sa = Math.sin(a * k), cb = Math.cos(b * k), sb = Math.sin(b * k), cg = Math.cos(g * k), sg = Math.sin(g * k);
    const x = -(ca * sg + sa * sb * cg), y = -(sa * sg - ca * sb * cg), z = -cb * cg;
    return [Math.atan2(-x, y) / k, Math.asin(Math.max(-1, Math.min(1, z))) / k];
  }
  function onDeviceOrientation(ev) {
    if (!TOUCH || !SENS.gyro || !started || !inMatch || !player || !player.alive || player.downed || document.hidden) { gyroSt.a = gyroSt.b = null; return; }
    if (ev.alpha == null || ev.beta == null || ev.gamma == null) return;
    const lk = gyroLook(ev.alpha, ev.beta, ev.gamma);
    if (gyroSt.a == null) { gyroSt.a = lk[0]; gyroSt.b = lk[1]; return; }
    const da = wrapDeg(lk[0] - gyroSt.a), db = lk[1] - gyroSt.b;
    gyroSt.a = lk[0]; gyroSt.b = lk[1];
    if (Math.abs(da) > 25 || Math.abs(db) > 25 || Math.abs(lk[1]) > 80) return;   // 센서 튐·폰을 눕혀 둔 때 무시
    const rad = Math.PI / 180, sp = SENS.ts * (adsAmt > 0.3 ? SENS.ad : 1) * 1.15;
    const dyaw = Math.max(-0.12, Math.min(0.12, da * rad * sp));
    const dpitch = Math.max(-0.12, Math.min(0.12, db * rad * sp * (SENS.inv ? -1 : 1)));
    if (Math.abs(dyaw) > 1e-4 || Math.abs(dpitch) > 1e-4) {
      yaw += dyaw;
      pitch = Math.max(-1.45, Math.min(1.45, pitch + dpitch));
      touch.lookAt = performance.now();
    }
  }
  function syncGyroListener(on) {
    if (on && !gyroSt.on) { gyroSt.on = true; gyroSt.a = gyroSt.b = null; addEventListener("deviceorientation", onDeviceOrientation, true); }
    else if (!on && gyroSt.on) { gyroSt.on = false; gyroSt.a = gyroSt.b = null; removeEventListener("deviceorientation", onDeviceOrientation, true); }
  }
  if (TOUCH && SENS.gyro && !(typeof DeviceOrientationEvent !== "undefined" && typeof DeviceOrientationEvent.requestPermission === "function")) syncGyroListener(true);
  else if (TOUCH && SENS.gyro) addEventListener("touchend", function ask() {   // 12/25 권한이 필요한 기기: 새로 열면 '켜짐'이라고 나오는데 실제로는 안 움직였음 → 첫 손가락에 다시 물어봄
    removeEventListener("touchend", ask, true); if (!SENS.gyro || gyroSt.on) return;
    try { DeviceOrientationEvent.requestPermission().then(r => { if (!SENS.gyro) return; if (r === "granted") syncGyroListener(true); else SENS.gyro = false; }).catch(() => { addEventListener("touchend", ask, true); }); } catch (e) {}
  }, true);
  function toggleGyro(btn) {
    if (!TOUCH) return;
    const paintBtn = () => { if (btn) { btn.classList.toggle("on", SENS.gyro); btn.textContent = "기울여 조준(자이로) " + (SENS.gyro ? "켜짐" : "꺼짐"); } };
    if (SENS.gyro) { SENS.gyro = false; syncGyroListener(false); saveSens(); paintBtn(); return; }
    if (typeof DeviceOrientationEvent === "undefined") { showNotice("이 기기에서는 자이로 센서를 지원하지 않아요"); return; }
    const enable = () => { SENS.gyro = true; syncGyroListener(true); saveSens(); paintBtn(); };
    if (typeof DeviceOrientationEvent.requestPermission === "function") {
      try {
        DeviceOrientationEvent.requestPermission().then(res => {
          if (res === "granted") enable();
          else showNotice("자이로 센서 권한이 거부되었어요");
        }).catch(() => showNotice("자이로 센서 권한을 확인할 수 없어요"));
      } catch (e) { showNotice("자이로 센서 권한을 확인할 수 없어요"); }
    } else enable();
  }
  // 12/19 5차 D: 코드로 그린 무기 옆모습 아이콘(새 이미지 파일 없음) + 소모품 아이콘
  const GUN_SVG = {
    rifle: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M6 16h18l5-4h48l3 2h14v-3h4v3h14v4H92v3H76l-3 2H59l5 14h-7l-5-14H40l-4 13h-7l3-13H24l-14 6H6z"/><rect x="36" y="8" width="22" height="3" rx="1" fill="currentColor" opacity=".75"/></svg>',
    carbine: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M10 15h16l4-3h40l4 2h28v4H76v3H62l3 13h-7l-3-13H43l-3 11h-6l2-11H24l-10 5h-4z"/><path fill="currentColor" opacity=".8" d="M36 9h20v3H36zm38 2h6v3h-6z"/></svg>',
    battle: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M4 17l18-3 6-2h50l4 2h30v4H82v3H68l4 15h-7l-4-15H44l-4 12h-7l3-12H24L4 27z"/><rect x="52" y="10" width="24" height="2.5" rx="1" fill="currentColor" opacity=".7"/></svg>',
    smg: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M22 15h14v-3h38v4h18v4H74v3H64l-1 15h-7l1-15H46l-3 12h-7l2-12H22v6h-4V15z"/><rect x="44" y="9" width="14" height="3" rx="1" fill="currentColor" opacity=".75"/></svg>',
    shotgun: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M5 24l18-9h14l4-2h70v4H88v4H62v-3H40l-12 6-20 8z"/><rect x="64" y="18" width="24" height="5" rx="2" fill="currentColor" opacity=".85"/></svg>',
    sniper: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M3 16h20l6-3h44v2h43v3h-4v2H74v3H54l-2 10h-6l2-10H36l-4 11h-6l3-11H18l-11 6H3z"/><path fill="currentColor" opacity=".88" d="M34 6h28v5H34zm7 5h3v3h-3zm13 0h3v3h-3z"/><path stroke="currentColor" stroke-width="2.2" d="M84 20l-6 12m6-12l6 12"/></svg>',
    pistol: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M32 12h48v8H64v3H52l-6 15H36l5-15h-9z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M53 21h9v5h-9z"/></svg>',
    revolver: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M28 24l9-9h12l4-3h40v5H68v3H56l-5 3-6 13h-9l4-11-12 3z"/><rect x="47" y="13" width="13" height="9" rx="3" fill="currentColor" opacity=".85"/></svg>',
    marksman: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M2 16h22v-3h2v3h6l3-2h28v-4h4v4h9l4 2h36v3l3 10h-6l-14-7H84l-5 1 4 11h-6l-5-11h-5v8h-9v-8H36l-4-3H2z"/><path fill="currentColor" opacity=".8" d="M36 10h20v2H36z"/></svg>',
    lmg: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M2 16h16l3-3h31l3-4h22l4 4h34l3 3v12h-7l-14-6H85l4 13h-7l-5-13H24l-3-2H2z"/><circle cx="60" cy="28" r="10" fill="currentColor"/><path stroke="currentColor" stroke-width="2.4" d="M24 21l-6 16M27 21l4 16"/></svg>',
    autopistol: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M24 13h8v-2h50v10H66v2H54l-3 9h1l-2 8h-8l5-17h-9v-2h-8v-4h-6z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M55 22h9v5h-9z"/></svg>',
    twin: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M10 13h56l5-2h9l6 4c8 2 13 8 15 18l-9 2c-2-7-6-11-13-12H66l-4 2H34l-6-4H10z"/><path fill="none" stroke="currentColor" stroke-width="2" d="M69 22h10v5H69z"/></svg>',
    bow: '<svg viewBox="0 0 120 42"><path fill="none" stroke="currentColor" stroke-width="3.600" stroke-linecap="round" stroke-linejoin="round" d="M22 30c2-3 5-4 9-4 8 0 13-14 29-14s21 14 29 14c4 0 7 1 9 4"/><path fill="none" stroke="currentColor" stroke-width="1.300" d="M28 27 60 36l32-9"/><path fill="none" stroke="currentColor" stroke-width="2" d="M60 37V6"/><path fill="currentColor" d="M60 1l4 8h-8z"/></svg>',
    oar: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M6 21c0-5 6-8 16-8 9 0 14 3 20 6h66v4H42c-6 3-11 6-20 6-10 0-16-3-16-8z"/><rect x="106" y="12" width="5" height="18" rx="2.500" fill="currentColor"/></svg>',
    flash: '<svg viewBox="0 0 120 42"><rect x="54" y="14" width="12" height="23" rx="2.500" fill="currentColor"/><rect x="56.500" y="7" width="7" height="6" rx="1.500" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2.600" stroke-linecap="round" d="M47 15l-6-4M46 25h-8M73 15l6-4M74 25h8"/></svg>',
    frag: '<svg viewBox="0 0 120 42"><circle cx="60" cy="24" r="11" fill="currentColor"/><rect x="55" y="9" width="10" height="5" rx="1" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2.5" d="M64 10h8l4 10M54 11a4 4 0 1 1-6 0"/></svg>',
    smoke: '<svg viewBox="0 0 120 42"><rect x="51" y="13" width="18" height="23" rx="3" fill="currentColor"/><rect x="55" y="8" width="10" height="5" rx="1" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="2.2" d="M64 9h6l3 7"/></svg>',
    fist: '<svg viewBox="0 0 120 42"><g fill="currentColor"><rect x="45" y="6" width="8.5" height="14" rx="4.2"/><rect x="54" y="4.5" width="8.5" height="15" rx="4.2"/><rect x="63" y="5" width="8.5" height="15" rx="4.2"/><rect x="72" y="7.5" width="7.5" height="12" rx="3.7"/><path d="M44 15h36v13c0 6-5 10-11 10H53c-5 0-9-4-9-9z"/><rect x="53" y="37" width="18" height="5" rx="1.5" opacity=".7"/></g><path d="M46 23h17c3.2 0 3.2 5 0 5H48" fill="none" stroke="#0b1a20" stroke-width="2" stroke-linecap="round" opacity=".5"/></svg>',   // 12/21: 맨손 = 주먹 모양(전엔 흰 네모)
  };
  const ITEM_SVG = {
    band: '<svg viewBox="0 0 20 20"><rect x="3" y="3" width="14" height="14" rx="3" fill="none" stroke="currentColor" stroke-width="2"/><path fill="currentColor" d="M8.5 5.5h3v3h3v3h-3v3h-3v-3h-3v-3h3z"/></svg>',
    frag: '<svg viewBox="0 0 20 20"><circle cx="10" cy="12" r="5.5" fill="currentColor"/><rect x="8" y="4" width="4" height="3" rx="1" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="1.6" d="M12 5h3l1.5 4"/></svg>',
    flash: '<svg viewBox="0 0 20 20"><rect x="7.2" y="7" width="5.600" height="10.5" rx="1.4" fill="currentColor"/><rect x="8.400" y="4" width="3.200" height="2.600" rx=".8" fill="currentColor"/><path fill="none" stroke="currentColor" stroke-width="1.5" stroke-linecap="round" d="M4.600 7.500 2.800 6.300M4.400 12H2.200M15.400 7.500l1.800-1.200M15.600 12h2.200"/></svg>',
    smoke: '<svg viewBox="0 0 20 20"><rect x="6" y="6" width="8" height="11" rx="2" fill="currentColor"/><rect x="8" y="3" width="4" height="3" rx="1" fill="currentColor"/></svg>',
  };
  // 12/19 BK '개인마다 키를 설정': 동작마다 누를 키를 바꿈(이 기기 localStorage isleKeys). 게임 안 코드는 그대로 '기본 키 이름'으로 읽고, 들어오는 키만 바꿔 넘김
  const KEY_ACT = [["KeyW", "앞으로"], ["KeyS", "뒤로"], ["KeyA", "왼쪽"], ["KeyD", "오른쪽"], ["ShiftLeft", "달리기"], ["KeyX", "조용히 걷기"], ["Space", "점프"], ["KeyC", "앉기"],
    ["KeyQ", "왼쪽 기울이기"], ["KeyE", "줍기·타기·살리기 (길게: 오른쪽 기울이기)"], ["KeyR", "장전"], ["Digit1", "주무기"], ["Digit2", "보조무기"], ["Digit3", "수류탄"], ["Digit4", "연막탄"],
    ["KeyH", "붕대"], ["KeyM", "큰 지도"], ["KeyF", "FPS 표시"], ["KeyV", "운전 시점"]];
  let keyBind = {}; try { keyBind = JSON.parse(localStorage.getItem("isleKeys") || "{}") || {}; } catch (e) { keyBind = {}; }
  let keyMap = null, keyWait = null;
  function buildKeyMap() {
    keyMap = {};
    for (const [d] of KEY_ACT) { const ph = keyBind[d] || d; if (ph !== d && !(d in keyMap)) keyMap[d] = ""; }   // 다른 키로 옮긴 동작의 원래 키는 비움
    for (const [d] of KEY_ACT) { const ph = keyBind[d] || d; keyMap[ph] = d; }
  }
  function kc(code) { if (!keyMap) buildKeyMap(); return code in keyMap ? keyMap[code] : code; }
  function keyName(c) { return !c ? "-" : c === "Space" ? "Space" : /^Key/.test(c) ? c.slice(3) : /^Digit/.test(c) ? c.slice(5) : /^Numpad/.test(c) ? "Num " + c.slice(6) : /^Shift/.test(c) ? "Shift" + (c === "ShiftRight" ? "(R)" : "") : /^Control/.test(c) ? "Ctrl" + (c === "ControlRight" ? "(R)" : "") : /^Alt/.test(c) ? "Alt" : /^Arrow/.test(c) ? ({ ArrowUp: "↑", ArrowDown: "↓", ArrowLeft: "←", ArrowRight: "→" })[c] : c === "Tab" ? "Tab" : c === "CapsLock" ? "Caps" : c.replace(/(Left|Right)$/, ""); }
  function keyCap(e) {   // 설정에서 '키 바꾸기'를 누른 뒤 들어온 키 한 번을 가로챔
    if (!keyWait) return false;
    e.preventDefault(); e.stopPropagation();
    const btn = keyWait; keyWait = null; btn.classList.remove("wait");
    if (e.code === "Escape" || e.code === "Enter") { paintKeys(); return true; }
    const act = btn.dataset.kb, other = KEY_ACT.find(([d]) => d !== act && (keyBind[d] || d) === e.code);
    if (other) keyBind[other[0]] = keyBind[act] || act;   // 이미 쓰는 키면 서로 바꿈
    keyBind[act] = e.code;
    for (const [d] of KEY_ACT) if (keyBind[d] === d) delete keyBind[d];
    try { localStorage.setItem("isleKeys", JSON.stringify(keyBind)); } catch (er) {}
    buildKeyMap(); clearKeys(); paintKeys();
    return true;
  }
  function paintStartKeys() {
    const el = document.querySelector("#start .keys .pc"); if (!el) return;
    const kn = d => keyName(keyBind[d] || d);
    const mv = [kn("KeyW"), kn("KeyA"), kn("KeyS"), kn("KeyD")].every(s => s.length === 1) ? kn("KeyW") + kn("KeyA") + kn("KeyS") + kn("KeyD") : `${kn("KeyW")}/${kn("KeyA")}/${kn("KeyS")}/${kn("KeyD")}`;
    el.innerHTML = `<b>PC</b> ${mv}&nbsp;이동 · 마우스&nbsp;보기 · 왼클릭&nbsp;쏘기 · 우클릭&nbsp;조준 · ${kn("ShiftLeft")}&nbsp;달리기 · ${kn("KeyX")}&nbsp;조용히&nbsp;걷기 · ${kn("Space")}&nbsp;점프 · ${kn("KeyC")}&nbsp;앉기 · ${kn("KeyQ")}/${kn("KeyE")}&nbsp;기울이기 · ${kn("KeyR")}&nbsp;장전 · ${kn("KeyE")}&nbsp;줍기·차&nbsp;타기 · ${kn("Digit1")}&nbsp;주무기 · ${kn("Digit2")}&nbsp;보조무기 · ${kn("Digit3")}&nbsp;수류탄 · ${kn("Digit4")}&nbsp;연막탄 · ${kn("Digit5")}&nbsp;섬광탄 · ${kn("KeyH")}&nbsp;붕대(한&nbsp;판&nbsp;한&nbsp;번) · ${kn("KeyM")}&nbsp;큰&nbsp;지도 · 휠&nbsp;무기&nbsp;바꾸기 · ${kn("KeyV")}&nbsp;운전&nbsp;시점 · ${kn("KeyF")}&nbsp;FPS`;
  }
  function paintKeys() {
    paintStartKeys();
    const pn = $("sens-panel"); if (!pn) return;
    pn.querySelectorAll("button[data-kb]").forEach(b => { b.textContent = keyName(keyBind[b.dataset.kb] || b.dataset.kb); b.classList.toggle("moved", !!keyBind[b.dataset.kb]); });
  }
  function sensPanel(show) {
    let pn = $("sens-panel");
    if (!pn) {
      pn = document.createElement("div"); pn.id = "sens-panel"; pn.className = "hidden";
      const row = (k, t, a, b, st) => `<label><span>${t}</span><input type="range" data-k="${k}" min="${a}" max="${b}" step="${st}" value="${SENS[k]}"><b data-v="${k}"></b></label>`;
      const keyRows = MOBILE
        ? '<div class="keys-mob"><div><b>왼쪽 스틱</b> 이동 (안쪽 고리 = 조용히)</div><div><b>오른쪽 끌기</b> 시점·조준</div><div><b>◀ / ▶</b> 좌우 기울이기 · <b>무기</b> 교체</div></div>'
        : '<div class="keys-grid kb">' + KEY_ACT.map(([d, t]) => `<div><button type="button" data-kb="${d}" class="kbb"></button><span>${t}</span></div>`).join("") +
          '<div><kbd>마우스</kbd><span>보기·사격/조준</span></div><div><kbd>Esc</kbd><span>설정</span></div></div><div class="kb-hint">바꿀 동작의 키를 누른 뒤 새 키를 누르세요 · 이미 쓰는 키면 서로 바뀌어요</div><button type="button" data-kbreset="1" class="kbr">조작 키 처음대로</button>';
      pn.innerHTML = '<h3>설정<span class="h3b"><button data-reset="1">처음대로</button><button data-close="1">닫기</button></span></h3>' + (TOUCH ? row("ts", "화면 끌기 감도", 0.3, 3, 0.05) : "") + (!MOBILE ? row("ms", "마우스 감도", 0.3, 3, 0.05) : "") + row("ad", "조준할 때 감도", 0.5, 1.5, 0.05) +
        `<button data-inv="1" class="tog ${SENS.inv ? "on" : ""}">위아래 반전 ${SENS.inv ? "켜짐" : "꺼짐"}</button>` +
        (TOUCH ? `<button data-af="1" class="tog ${SENS.autoFire ? "on" : ""}">자동 사격 ${SENS.autoFire ? "켜짐" : "꺼짐"}</button>` +
                 `<button data-gyro="1" class="tog ${SENS.gyro ? "on" : ""}">기울여 조준(자이로) ${SENS.gyro ? "켜짐" : "꺼짐"}</button>` : "") +
        `<div class="keys-sec"><h4>조작 키</h4>${keyRows}</div>` +
        (!MOBILE ? `<div class="kb-hint">그래픽: ${String(Q.gpu || "알 수 없음").replace(/[<>&]/g, "").slice(0, 90)} · 화질 ${Q.mode === "auto" ? "자동" : Q.mode} ${Q.lv}단계${Q.cap ? " · 30fps" : ""}</div>` : "") +
        `<div class="row lang">${["en", "ko"].map(l => `<button type="button" lang="${l}" data-lang="${l}" class="${l === (window.__isleLang || "ko") ? "on" : ""}">${l === "en" ? "English" : "한국어"}</button>`).join("")}</div>`;   // 12/25 말 고르기(누르면 island.html 머리 코드가 처리)
      document.body.appendChild(pn);
      const paint = () => pn.querySelectorAll("[data-v]").forEach(b => { b.textContent = SENS[b.dataset.v].toFixed(2) + "배"; });
      // 12/25 테스터 '감도 설정했더니 이상해짐': 설정 창을 위아래로 넘기려고 막대 위에서 손가락을 쓸면 감도가 바뀌었음 → 위아래로 쓴 손가락이면 원래 값으로 되돌림
      let rg = null;
      const rgBack = () => { if (!rg) return; rg.v = true; if (+rg.el.value !== rg.val) { rg.el.value = rg.val; SENS[rg.el.dataset.k] = rg.val; paint(); saveSens(); } };
      pn.addEventListener("touchstart", e => { if (rg && e.touches.length > 1) return; const el = e.target, t = e.changedTouches[0]; rg = el.dataset && el.dataset.k ? { id: t.identifier, el, val: SENS[el.dataset.k], x: t.clientX, y: t.clientY, v: false, h: false, top: pn.scrollTop } : null; }, { capture: true, passive: true });
      pn.addEventListener("touchmove", e => { if (!rg || rg.h || rg.v) return; const t = [...e.changedTouches].find(q => q.identifier === rg.id); if (!t) return; const dx = Math.abs(t.clientX - rg.x), dy = Math.abs(t.clientY - rg.y); if (Math.max(dx, dy) < 6) return; if (dx >= dy) rg.h = true; else rgBack(); }, { capture: true, passive: true });
      pn.addEventListener("touchcancel", () => { if (rg && !rg.h) rgBack(); rg = null; }, true);
      pn.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") rg = null; }, true);
      pn.addEventListener("touchend", e => { if (rg && ![...e.changedTouches].some(q => q.identifier === rg.id)) return; const o = rg; setTimeout(() => { if (rg === o) rg = null; }, 300); }, { capture: true, passive: true });
      pn.addEventListener("scroll", () => { if (rg && !rg.h && Math.abs(pn.scrollTop - rg.top) > 2) rgBack(); }, { passive: true });
      pn.addEventListener("input", e => { const k = e.target.dataset.k; if (!k) return; if (rg && rg.v && rg.el === e.target) { e.target.value = rg.val; return; } SENS[k] = +e.target.value; paint(); saveSens(); });
      pn.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return;
        if (b.dataset.inv) { SENS.inv = !SENS.inv; b.classList.toggle("on", SENS.inv); b.textContent = "위아래 반전 " + (SENS.inv ? "켜짐" : "꺼짐"); saveSens(); }
        if (b.dataset.af) { SENS.autoFire = !SENS.autoFire; b.classList.toggle("on", SENS.autoFire); b.textContent = "자동 사격 " + (SENS.autoFire ? "켜짐" : "꺼짐"); saveSens(); }
        if (b.dataset.gyro) { toggleGyro(b); return; }
        if (b.dataset.reset) {
          SENS.ms = SENS.ts = SENS.ad = 1; SENS.inv = false; SENS.autoFire = true; SENS.gyro = false; syncGyroListener(false);
          pn.querySelectorAll("input[data-k]").forEach(i => { i.value = 1; });
          const ib = pn.querySelector("[data-inv]"); if (ib) { ib.classList.remove("on"); ib.textContent = "위아래 반전 꺼짐"; }
          const af = pn.querySelector("[data-af]"); if (af) { af.classList.add("on"); af.textContent = "자동 사격 켜짐"; }
          const gy = pn.querySelector("[data-gyro]"); if (gy) { gy.classList.remove("on"); gy.textContent = "기울여 조준(자이로) 꺼짐"; }
          paint(); saveSens();
        }
        if (b.dataset.kb) { if (keyWait) keyWait.classList.remove("wait"); keyWait = b; b.classList.add("wait"); b.textContent = "키를 누르세요"; return; }
        if (b.dataset.kbreset) { keyBind = {}; try { localStorage.removeItem("isleKeys"); } catch (er) {} buildKeyMap(); clearKeys(); paintKeys(); return; }
        if (b.dataset.close) { keyWait = null; sensPanel(false); } });
      paintKeys();
      ["mousedown", "touchstart", "touchmove", "touchend"].forEach(t => pn.addEventListener(t, e => e.stopPropagation(), { passive: true }));
      paint();
    }
    pn.classList.toggle("hidden", !show);
    if (show && document.pointerLockElement) document.exitPointerLock();
  }
  let ultraBench = null, menuDraw = 24; const MENU3D = QS.get("menu3d") === "1";   // ?menu3d=1 = 첫 화면 뒤 3D 를 계속 그림(촬영 도구용)
  function startUltraBench(box) {
    if (MOBILE || ultraBench || !renderer || !scene || !vis) return;
    const prev = { ultra: Q.ultra, ultraSh: Q.ultraSh, lv: Q.lv, noPost: Q.noPost, drs: Q.drs };
    installUltraPCSS();
    Q.ultra = true; Q.ultraSh = true; Q.lv = 0; Q.noPost = false; Q.drs = 1;
    disposePost();
    applyQuality();
    applyUltraRelief();
    ensurePost();
    if (post) { post.mat.uniforms.uAO.value = 1; post.mat.uniforms.uBL.value = 1; post.taaOn = true; post.taaReset = 1; }
    warmCompile();
    ultraBench = { t: 0, warm: 0.3, dur: 3.0, frames: 0, measT: 0, prev, box };
    showNotice("최상 화질 성능 측정 중… 3.0초", 4.0);
  }
  function tickUltraBench(realDt) {
    if (!ultraBench) return false;
    const ub = ultraBench;
    ub.t += realDt;
    if (ub.t > ub.warm) { ub.frames++; ub.measT += realDt; }
    const rem = Math.max(0, ub.dur - ub.t);
    const el = $("isle-notice");
    if (el) { el.textContent = `최상 화질 성능 측정 중… ${rem.toFixed(1)}초`; el.classList.remove("hidden", "fade"); }
    // 정해진 카메라 궤도로 일관된 장면 측정
    const a = ub.t * 0.45;
    if (st && st.world && st.world.arena) {
      const A = st.world.arena, rr = A.kind === "bath" ? 16 : 42;
      camera.position.set(Math.cos(a) * rr, A.G + (A.kind === "bath" ? 3.8 : 18), Math.sin(a) * rr);
      camera.lookAt(0, A.G + 1.2, 0);
    } else if (st && st.world && st.world.town) {
      camera.position.set(Math.cos(a) * 32, 8.5, -15 + Math.sin(a) * 32);
      camera.lookAt(0, 3.0, -15);
    } else {
      camera.position.set(Math.cos(a) * 140, 48, Math.sin(a) * 140);
      camera.lookAt(0, 6, 0);
    }
    if (ub.t >= ub.dur) {
      const avg = ub.measT > 0.1 ? ub.frames / ub.measT : 0;
      const box = ub.box, prev = ub.prev;
      ultraBench = null;
      if (avg >= 55) {
        try { localStorage.setItem("isleQ", "ultra"); localStorage.removeItem("isleWeak"); localStorage.removeItem("isleCap"); localStorage.removeItem("isleLean"); } catch (e) {}
        showNotice(`최상 화질 켜짐 (평균 ${Math.round(avg)}fps)`, 2.2);
        setTimeout(() => { const u = new URL(location.href); u.searchParams.delete("q"); location.href = u.toString(); }, 450);
      } else {
        Q.ultra = false; Q.ultraSh = false; Q.ultraPref = false; Q.mode = "high"; Q.lv = 0; Q.drs = prev.drs;
        setUltraRelief(false);
        disposePost();
        applyQuality();
        ensurePost();
        try { localStorage.setItem("isleQ", "high"); localStorage.removeItem("isleWeak"); localStorage.removeItem("isleCap"); localStorage.removeItem("isleLean"); } catch (e) {}
        if (box) { box.querySelectorAll("button[data-q]").forEach(btn => btn.classList.toggle("on", btn.dataset.q === "high")); const ob = box.querySelector("[data-open] b"); if (ob) ob.textContent = "높음"; }
        showNotice(`이 PC 에서는 높음을 추천해요 (측정 평균 ${Math.round(avg)}fps)`, 4.2);
      }
    }
    return true;
  }
  function buildQualitySeg() {
    const bs = $("btn-start"); if (!bs || $("q-seg")) return;
    // 12/22 첫 화면: 화질은 단추 하나로 접고 누르면 고르는 판이 뜸
    const QN = { auto: "자동", high: "높음", ultra: "최상", low: "낮음", min: "아주 낮음" }, cur = Q.ultra || (Q.ultraPref && Q.mode === "high") ? "ultra" : Q.mode;
    const box = document.createElement("div"); box.id = "q-seg";
    box.innerHTML = `<div class="qw"><button data-open="1" aria-expanded="false">화질 <b>${QN[cur] || "자동"}</b></button><div class="q-pop hidden">` + [["auto", "자동", "기기에 맞춰 알아서"], ["high", "높음", ""], ...(MOBILE ? [] : [["ultra", "최상", "PC 전용 · 먼저 3초 재 봄"]]), ["low", "낮음", ""], ["min", "아주 낮음", "30fps 고정"]].map(([m, t, d]) => `<button data-q="${m}" class="${m === cur ? "on" : ""}">${t}${d ? `<small>${d}</small>` : ""}</button>`).join("") + `<button data-fps="1" class="${fpsShow ? "on" : ""}">FPS 숫자 보기${MOBILE ? "" : "<small>게임 중 F 키</small>"}</button></div></div>`
      + `<button data-bgm="1" class="${BGM.on ? "on" : ""}">음악 <b>${BGM.on ? "켬" : "끔"}</b></button><button data-sens="1">설정</button>`;
    const foot = $("s-foot"); if (foot) foot.insertBefore(box, foot.firstChild); else bs.insertAdjacentElement("afterend", box);
    const pop = box.querySelector(".q-pop"), opn = box.querySelector("[data-open]");
    const popShow = v => { pop.classList.toggle("hidden", !v); opn.setAttribute("aria-expanded", v); };
    document.addEventListener("click", e => { if (!e.target.closest("#q-seg .qw")) popShow(false); const kd = document.querySelector("#s-foot details.keys"); if (kd && kd.open && !e.target.closest("details.keys")) kd.open = false; });
    box.addEventListener("click", e => {
      const b = e.target.closest("button");
      if (b && b.dataset.open) { popShow(pop.classList.contains("hidden")); return; }
      if (b && b.dataset.sens) { sensPanel(true); return; }
      if (b && b.dataset.bgm) { const on = BGM.toggle(); b.classList.toggle("on", on); b.querySelector("b").textContent = on ? "켬" : "끔"; return; }
      if (b && b.dataset.fps) { fpsShow = !fpsShow; b.classList.toggle("on", fpsShow); try { localStorage.setItem("isleFps", fpsShow ? "1" : "0"); } catch (er) {} return; }
      if (!b || !b.dataset.q) return;
      if (b.dataset.q === (Q.ultra || Q.ultraPref ? "ultra" : Q.mode) && !(Q.cap && Q.mode === "auto")) return;
      if (b.dataset.q === "ultra" && !MOBILE) { popShow(false); startUltraBench(box); return; }
      try { localStorage.setItem("isleQ", b.dataset.q); if (b.dataset.q !== "auto") { localStorage.removeItem("isleWeak"); localStorage.removeItem("isleCap"); localStorage.removeItem("isleLean"); } } catch (e) {}
      const u = new URL(location.href); u.searchParams.delete("q"); location.href = u.toString();
    });
  }
  // 12/27 BK '봇 난이도 3단계': 시작 단추 옆 세 칸(새내기·보통·고수). 이기면 다음 단계가 열림(기록·휘장 = island-prog.js bl)
  let lvTipT = 0, lvDraw = null;
  function lvSeg() {
    const PG = window.ISLE_PROG, row = $("go-row"); if (!PG || !PG.BOT || !row || $("lv-seg")) return;
    const el = document.createElement("div"); el.id = "lv-seg"; el.setAttribute("role", "radiogroup"); el.setAttribute("aria-label", "봇 단계");
    el.innerHTML = PG.BOT.map((n, i) => `<button type="button" role="radio" data-l="${i}"></button>`).join("") + '<div id="lv-tip" class="hidden" role="status"></div>'; row.appendChild(el);
    const bs = [...el.querySelectorAll("button")], tip = $("lv-tip"); let sig = "";
    const draw = () => {
      const p = PG.get(), D = dare(), v = D ? D.lv : PG.botPick(), s = JSON.stringify([v, p.bl, p.w > 0]); if (s === sig) return; sig = s;
      bs.forEach((b, i) => { const op = PG.botOpen(i) || i === v, g = PG.botGrade(p.bl.w[i]); b.className = (i === v ? "on" : "") + (op ? "" : " lock"); b.setAttribute("aria-checked", i === v); b.innerHTML = PG.botMedal(i, g, !op) + `<span>${PG.BOT[i]}</span>`; b.title = say(i); });
    };
    const say = i => { const p = PG.get(), b = p.bl, D = dare(); return D ? `친구 도전장은 ${PG.BOT[D.lv]} 봇으로 겨뤄요` : !PG.botOpen(i) ? (i === 1 ? "새내기에서 한 번 이기면 열려요" : "보통에서 한 번 이기면 열려요") : b.n[i] ? `${PG.BOT_DESC[i]} · ${b.w[i]}승 / ${b.n[i]}판 · 최다 처치 ${b.k[i]}명` : PG.BOT_DESC[i]; };
    bs.forEach((b, i) => b.addEventListener("click", e => {
      e.stopPropagation(); if (!dare() && PG.botOpen(i)) { PG.botPick(i); applyLv(); } draw();
      tip.textContent = say(i); tip.classList.remove("hidden"); clearTimeout(lvTipT); lvTipT = setTimeout(() => tip.classList.add("hidden"), 3200);
    }));
    lvDraw = draw; draw(); PG.onBadge(draw);
  }
  // 이 판의 봇 단계: 주소 ?lv= → 친구 도전장(친구가 한 단계 그대로) → 고른 단계. 오늘의 섬·같이 하기·사격장은 늘 보통(순위가 공평하게)
  function applyLv() {
    if (!st || st._net || st._daily || st.range || inMatch) return;
    const q = QS.get("fs") ? "" : QS.get("lv"), D = dare(), PG = window.ISLE_PROG;
    st.lv = /^[012]$/.test(q || "") ? +q : D && st.seed === D.seed ? D.lv : QS.get("autostart") === "1" || !PG || !PG.botPick ? 1 : PG.botPick();
    st.easy = st.duel ? 0 : st.lv === 0 || st.lv === 1 && coachEasy() ? 1 : 0;
  }
  function buildModeSeg() {
    const bs = $("btn-start"); if (!bs || $("mode-seg")) return;
    const box = document.createElement("div"); box.id = "mode-box";
    box.innerHTML = '<div id="mode-seg" role="radiogroup">' + ["ffa", "duo", "squad4", "tide4", "duel1", "duel2"].map(m => `<button data-m="${m}" role="radio">${S.MODE_NAME[m]}</button>`).join("") + '</div><div id="mode-desc"></div>';
    $("go-row").insertAdjacentElement("beforebegin", box); lvSeg();
    const paint = () => { box.querySelectorAll("#mode-seg button").forEach(b => { const on = b.dataset.m === soloMode; b.classList.toggle("on", on); b.setAttribute("aria-checked", on); }); $("mode-desc").textContent = MODE_DESC[soloMode]; box.classList.toggle("team", soloMode !== "ffa"); box.classList.toggle("duel", S.isDuelMode(soloMode) && soloMode !== "tide4"); box.classList.toggle("tide", soloMode === "tide4"); if (lvDraw) lvDraw(); };
    box.querySelectorAll("#mode-seg button").forEach(b => b.addEventListener("click", e => { e.stopPropagation(); soloMode = b.dataset.m; try { localStorage.setItem("isleMode", soloMode); } catch (er) {} paint(); bgMap(); }));
    paint();
    // 12/15 날씨(같은 섬 변형) 고르기: 누를 때마다 다음 것(랜덤 → 한낮 → 새벽 → 노을 → 비안개), 기억함
    const row = document.createElement("div"); row.id = "opt-row"; box.appendChild(row);
    const opt = (id, label, list, names, descs, get, set) => {
      const b = document.createElement("button"); b.id = id; b.className = "opt"; row.appendChild(b);
      const draw = () => { const v = get(); b.innerHTML = `<small>${label}</small><b>${names[v]}</b><i>›</i>`; b.title = descs[v]; $("opt-desc").textContent = descs[v]; };
      b.addEventListener("click", e => { e.stopPropagation(); const L = typeof list === "function" ? list() : list, v = L[(L.indexOf(get()) + 1) % L.length]; set(v); draw(); if (lvDraw) lvDraw(); });
      return draw;
    };
    const d = document.createElement("div"); d.id = "opt-desc"; box.appendChild(d);
    const rules = Object.keys(S.RULE_NAME);
    // 12/27 BK '그냥 4:4는 왜 신규맵이 안되지?': 4대4 의 맵 칸에도 새 맵 셋이 이어서 나옴. 고르면 그 맵의 규칙인 밀물전으로 넘어감(옛 섬 규칙은 1km 섬용이라 작은 맵에서 돌지 않음)
    const mapList = () => Object.keys(MAP_NAME).concat(soloMode === "squad4" ? TIDE_MAP_LIST.filter(i => i !== "rnd") : []);
    let tdraw = null;
    opt("map-btn", "맵", mapList, MAP_NAME, MAP_DESC, () => soloMap, m => {
      if (TIDE_MAP_NAME[m]) {
        soloMode = "tide4"; soloTideMap = m; try { localStorage.setItem("isleMode", soloMode); localStorage.setItem("isleTideMap", m); } catch (er) {}
        paint(); tdraw(); bgMap(); setTimeout(() => { $("opt-desc").textContent = `새 맵 ${TIDE_MAP_NAME[m]} · 밀물전 4대4로 바꿨어요`; }, 0); return;
      }
      soloMap = m; try { localStorage.setItem("isleMap", m); } catch (er) {} bgMap(); })();
    opt("dmap-btn", "결투장", DUEL_MAP_LIST, DUEL_MAP_NAME, DUEL_MAP_DESC, () => soloDuelMap, d => { soloDuelMap = d; try { localStorage.setItem("isleDuelMap", d); } catch (er) {} bgMap(); })();
    tdraw = opt("tmap-btn", "맵", TIDE_MAP_LIST, TIDE_MAP_NAME, TIDE_MAP_DESC, () => soloTideMap, d => { soloTideMap = d; try { localStorage.setItem("isleTideMap", d); } catch (er) {} bgMap(); }); tdraw();
    opt("rule-btn", "규칙", rules, S.RULE_NAME, S.RULE_DESC, () => soloRule, r => { soloRule = r; try { localStorage.setItem("isleRule", r); } catch (er) {} })();
    varDraw = opt("var-btn", "날씨", ["rnd"].concat(VAR_IDS), VAR_NAME, VAR_DESC, () => soloVar, v => { soloVar = v; try { localStorage.setItem("isleVar", v); } catch (er) {} }); varDraw();
    // 팀전 무기 고르기(혼자 모드에선 숨김: 서바이벌은 섬에서 주움)
    const descOf = ids => Object.fromEntries(ids.map(w => [w, `팀전 시작 무기 · ${S.WEAPONS[w].kind} ${S.WEAPONS[w].name}`]));
    // 12/26 총이 많아져 한 칸씩 넘기는 대신 꾸미기 창의 '무기' 칸이 열림(그림·성능·값을 보고 고름)
    for (const [id, label, L, i] of [["loadp-btn", "주무기", S.LOAD_P, 0], ["loads-btn", "보조무기", S.LOAD_S, 1]]) {
      const open = () => { if (window.ISLE_PROG && window.ISLE_PROG.openEquip) window.ISLE_PROG.openEquip("wpn", loadCode().split(".")[i]); };
      const d = opt(id, label, L, Object.fromEntries(L.map(w => [w, S.WEAPONS[w].name])), descOf(L), () => loadCode().split(".")[i], open); d(); loadDraws.push(d);
    }
    $("opt-desc").textContent = "";
  }
  // r2(12/16 감독관): 시작 화면에서 맵을 바꾸면 뒤 배경도 곧바로 그 맵으로(여러 번 누르면 마지막 것만, 0.35초 뒤 한 번)
  let bgMapT = 0;
  // 12/24 오픈 전날 점검: 결투·소금장터 파일(island-town/arena.js)은 고를 때만 받는데, 여기서는 받기 전에 맵을 만들어 오류 → 반쯤 만든 판이 남아 '시작'이 95%에서 멈췄음. 다 받은 뒤 만들고, 실패하면 판을 비워 시작할 때 새로 만들게
  function bgMap() { if (LEAN) return leanEarly(700); clearTimeout(bgMapT); bgMapT = setTimeout(async () => { const busy = () => inMatch || started || startingMatch || !st || !assetsReady || (window.ISLE_NET && window.ISLE_NET.active); if (busy()) return; const pk = () => soloMode + "|" + soloMap + "|" + dmPick(), k0 = pk(); await ensureMapScripts(soloMode, soloMap, dmPick()); if (busy() || pk() !== k0) return; const isD = S.isDuelMode(soloMode); const wantMap = isD ? (dmPick() === "square" ? "town" : dmPick()) : soloMap; if (st.mode === soloMode && (isD ? (st._dmap === dmPick()) : ((st.map || "") === wantMap))) return; try { newMatch(st.seed); } catch (e) { console.error(e); st = null; } }, 350); }
  // 12/16 BK '플래그십 폰인데 시작하면 초반에 렉': 첫 몇 초에 하던 무거운 준비(총소리 파형 만들기·적 손 총 틀·처음 보이는 그림의 셰이더 번역)를
  // 시작 화면에서 쉬는 틈에 미리 함. 한 번에 하나씩 짧게(시작 화면 버튼이 굳지 않게)
  let warmJobs = null;
  // 12/17 BK '소리가 안 들려': 클릭·키·터치 처리 안에서 모든 소리판을 깨움(사파리·일부 브라우저는 이때만 풀림). 다 깨어날 때까지 매번
  let audioGestured = false;
  (function audioGate() {
    const wake = () => {
      audioGestured = true;
      let ok = true;
      try { const c = SFX.unlock(); if (!c || c.state !== "running") ok = false; } catch (e) { ok = false; }
      try { const A = AUD(); if (A && A.unlockAudio && A.unlockAudio() !== "running") ok = false; } catch (e) { ok = false; }
      if (!gunAudioWarm) { gunAudioWarm = true; audioJobs().forEach((f, i) => setTimeout(f, 60 + i * 45)); }   // 12/20: 첫 수류탄 폭발 소리판(잡음·메아리 파형)도 미리 — 첫 폭발 때 18ms 멈춤   // 총소리 파형 미리(한 번에 하나씩 띄엄띄엄)
      if (ok) ["pointerdown", "keydown", "touchend", "click"].forEach(ev => window.removeEventListener(ev, wake, true));
    };
    ["pointerdown", "keydown", "touchend", "click"].forEach(ev => window.addEventListener(ev, wake, true));
  })();
  // 12/19: 첫 준비(섬 만들기·그림 준비)가 끝나면 3D 를 서서히 보임. 늦어도 7초 뒤엔 보임
  function showCanvas() { const c = $("c"); if (c && c.classList.contains("warming")) setTimeout(() => c.classList.remove("warming"), 250); }
  setTimeout(showCanvas, 7000);
  // 12/27 '새 맵 렉': 소리 준비를 한 벌씩 잘게(한 번에 3벌 = 35~75ms 멈춤). 저격·노리쇠·폭발·메아리까지 여기서 다 끝냄
  function audioJobs() {
    const ids = [...new Set(S.GUN_IDS.map(w => S.WEAPONS[w].audio)), "sniperIsle"], q = f => () => { try { const A = AUD(); if (A) f(A); } catch (e) {} };
    const J = [() => { try { SFX.warmBoom(); } catch (e) {} }, q(A => A.revWarm && A.revWarm())];
    for (let n = 0; n < 3; n++) for (const a of ids) J.push(q(A => A.gunWarm && A.gunWarm(a)));
    J.push(q(A => { if (A.boltIsle) for (let k = 0; k < 4; k++) A.boltIsle(k, 0); }));
    return J;
  }
  function makeWarmJobs() {
    if (warmJobs) return false;
    {
      warmJobs = [];
      // 총소리 미리 만들기는 첫 클릭·터치 뒤에만(그 전에 소리판을 만들면 사파리 등에서 '멈춤'으로 굳어 소리가 안 남 — 12/17 BK)
      if (!gunAudioWarm && audioGestured) { gunAudioWarm = true; warmJobs.push(...audioJobs()); }
      Object.keys(S.WEAPONS).filter(w => w !== "fist" && S.WEAPONS[w].model).forEach(w => warmJobs.push(() => botGunTpl(w)));
      Object.keys(S.WEAPONS).filter(w => w !== "fist" && S.WEAPONS[w].model).forEach(w => warmJobs.push(() => { if (st && getFpRig()) vmBuild(w); }));   // 1인칭 총도 시작 화면에서 한 자루씩 미리 만들어 둠
      // 결투장 기본 무기(주무기·보조무기) 1인칭 모델·셰이더도 시작 화면 유휴 시간에 미리 준비
      if (!LEAN) warmJobs.push(() => { if (!started && st && st.duel && player && !vm) { const w0 = player.slots[0] && player.slots[0].w; if (w0) { setViewModel(w0); if (vm) vm.visible = false; warmCompile(false, true); } } });
      // 12/19 9차: 차 모델(jeep/moto)은 시작 버튼을 막지 않고, 차가 있는 모드(섬·소금장터)일 때만 뒤에서 받음
      warmJobs.push(() => { if (!S.isDuelMode(soloMode) && soloMode !== "range" && window.ISLE_VEH && !window.ISLE_VEH.ready) window.ISLE_VEH.load({ mobile: LIGHT }).then(ok => { if (ok && st && !st.duel && scene && window.ISLE_VEH && !window.ISLE_VEH.root()) menuDraw = 24, window.ISLE_VEH.build(st, scene, { mobile: LIGHT }); }); });
    }
    return true;
  }
  function queuePrime() {   // 판마다 한 번(leanPrime)
    if (!LEAN || !st || primeQ === st) return; primeQ = st; makeWarmJobs();
    warmJobs = warmJobs.filter(f => !f.prime);
    for (let k = 0; k < 24; k++) { const f = () => leanPrime(k, 24); f.prime = 1; warmJobs.push(f); }
  }
  function idleWarm() {
    if (makeWarmJobs()) {
      const ric = window.requestIdleCallback || (f => setTimeout(() => f({ timeRemaining: () => 8 }), 60));
      const run = dl => { let n = 0; while (warmJobs.length && (n++ === 0 || dl.timeRemaining() > 6)) { const f = warmJobs.shift(); try { f(); } catch (e) {} if (f.prime) { gpuDone(2000).then(() => ric(run, { timeout: 300 })); return; } } if (warmJobs.length) ric(run, { timeout: 300 }); else showCanvas(); };
      ric(run, { timeout: 300 });
    }
  }
  // 12/24 시작을 바로 누르거나 약한 기기면 총 모양 16벌 만들기가 판 시작 뒤 몇 초 동안 한 벌씩(약한 폰은 한 번에 0.1~0.2초) 끼어들어 뚝뚝 끊겼음 → 로딩 화면이 떠 있을 때 다 끝내고 시작(최대 8초)
  let jobHold = 0;
  function warmRest() {
    if (!warmJobs || !warmJobs.length) return;
    const end = jobHold = performance.now() + (LEAN ? 14000 : 8000), all = warmJobs.length;
    const go = () => { if (!warmJobs.length || performance.now() > end) { jobHold = 0; return; } if (LEAN) goSay("총 챙기는 중…", 0.82 + 0.18 * (1 - warmJobs.length / all)); const f = warmJobs.shift(), t0 = performance.now(); try { f(); } catch (e) {}
      if (!f.prime) { setTimeout(go, 0); return; }
      // 12/25 시험관: 미리 올리기를 기다리지 않고 이어 보내면 첫 장에서 한꺼번에 밀려 몇 초씩 굳었음 → 한 묶음이 끝난 걸 보고 다음으로. 모두 합쳐 4초를 넘기면 나머지는 건너뜀
      gpuDone(2000).then(() => { primeMs += performance.now() - t0; if (primeMs > 4000) { while (warmJobs.length && warmJobs[0].prime) warmJobs.shift(); primeEnd(); } go(); }); };
    let primeMs = 0;
    setTimeout(go, 0);
  }
  // 판의 모든 물체(멀리 있어 지금은 숨긴 것까지)의 셰이더를 미리 번역 → 내려가며 섬이 처음 보일 때 멈추지 않게. 번역은 그래픽 쪽에서 따로 돌아 화면은 안 굳음
  window.__isleWarm = () => soft ? null : warmShaders();   // 12/25: 약한 기기가 판을 나눠 짓는 중(soft)이면 다 지은 뒤 어차피 한 번에 번역하므로 건너뜀(중간에 부르면 총·수류탄 굽기 1.5초가 한 덩이로 몰렸음)
  // 12/17: 후처리를 켠 판은 장면을 렌더 타깃(선형 색·톤매핑 없음)에 그림 → 셰이더도 그 타깃을 묶고 번역해야 같은 셰이더가 됨(전엔 화면용으로 번역돼 숨은 연기·폭발이 처음 보일 때 다시 번역 = 멈춤)
  function fxLights() { scene.traverse(o => { if (o.isLight) { o.layers.enable(FX_LAYER); o.layers.enable(VM_LAYER); } }); }   // 연기·1인칭 패스도 같은 빛 수 → 같은 셰이더(새로 번역 안 함)
  function warmCompile(screen, asyncMode) {
    fxLights();
    const pp = !screen && !Q.noPost && renderer.capabilities.isWebGL2 ? ensurePost() : null;
    if (pp) renderer.setRenderTarget(pp.rt);
    const fin = () => {
      if (pp) renderer.setRenderTarget(null);
      if (pp && Q.ultra) { try { renderer.compile(pp.qs, pp.qc); if (pp.taaQs) { renderer.setRenderTarget(pp.taaRT[0]); renderer.compile(pp.taaQs, pp.qc); renderer.setRenderTarget(null); } if (pp.aoQs) { renderer.setRenderTarget(pp.aoRT); renderer.compile(pp.aoQs, pp.qc); renderer.setRenderTarget(null); maskPass(); renderer.setRenderTarget(null); } } catch (e) {} }   // 최상 후처리 셰이더(AO·TAA)도 미리 번역
    };
    // 12/19 9차: three.js r160 compileAsync(KHR_parallel_shader_compile) 지원 시 비동기 번역으로 화면 멈춤 방지
    if (asyncMode && typeof renderer.compileAsync === "function") {
      try {
        const p = renderer.compileAsync(scene, camera);
        if (p && typeof p.then === "function") return p.then(fin, fin);
      } catch (e) {}
    }
    try { renderer.compile(scene, camera); } catch (e) {}
    fin();
    return null;
  }
  // 12/19 PC 최상 3단계: 땅·돌·벽·나무판 텍스처에서 코드로 Sobel 노멀맵 생성(새 이미지 파일 0, 기존 색 유지, 폰 미적용)
  const _nmCache = new WeakMap(), _ultraRelief = [];
  function normalFromMap(tex, str) {
    if (!tex || !tex.image) return null;
    if (_nmCache.has(tex)) return _nmCache.get(tex);
    const img = tex.image;
    let src = null, w = 0, h = 0;
    if (img.data && img.width && img.height) { src = img.data; w = img.width; h = img.height; }
    else if ((img instanceof HTMLCanvasElement || img instanceof HTMLImageElement) && (img.width || img.naturalWidth)) {
      w = Math.min(256, img.width || img.naturalWidth); h = Math.min(256, img.height || img.naturalHeight);
      const cv = document.createElement("canvas"); cv.width = w; cv.height = h;
      const g = cv.getContext("2d"); g.drawImage(img, 0, 0, w, h);
      try { src = g.getImageData(0, 0, w, h).data; } catch (e) { return null; }
    } else return null;
    const lum = new Float32Array(w * h);
    for (let i = 0; i < w * h; i++) lum[i] = (src[i * 4] * 0.299 + src[i * 4 + 1] * 0.587 + src[i * 4 + 2] * 0.114) / 255;
    const out = new Uint8Array(w * h * 4);
    const at = (x, y) => lum[((y + h) % h) * w + ((x + w) % w)];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const tl = at(x - 1, y - 1), t = at(x, y - 1), tr = at(x + 1, y - 1);
      const l = at(x - 1, y), r = at(x + 1, y);
      const bl = at(x - 1, y + 1), b = at(x, y + 1), br = at(x + 1, y + 1);
      const dx = (tr + 2 * r + br - tl - 2 * l - bl) * str;
      const dy = (bl + 2 * b + br - tl - 2 * t - tr) * str;
      const len = Math.hypot(dx, dy, 1);
      const o = (y * w + x) * 4;
      out[o] = Math.round((-dx / len * 0.5 + 0.5) * 255);
      out[o + 1] = Math.round((-dy / len * 0.5 + 0.5) * 255);
      out[o + 2] = Math.round((1 / len * 0.5 + 0.5) * 255);
      out[o + 3] = 255;
    }
    const nt = new THREE.DataTexture(out, w, h, THREE.RGBAFormat);
    nt.wrapS = tex.wrapS; nt.wrapT = tex.wrapT; nt.repeat.copy(tex.repeat); nt.offset.copy(tex.offset);
    nt.anisotropy = tex.anisotropy || 4; nt.generateMipmaps = true; nt.minFilter = THREE.LinearMipmapLinearFilter; nt.magFilter = THREE.LinearFilter;
    nt.needsUpdate = true;
    _nmCache.set(tex, nt);
    return nt;
  }
  function applyUltraRelief() {
    if (!Q.ultra || MOBILE || !scene) return;
    const seen = new Set();
    scene.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh) return;
      const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : [];
      for (const m of ms) {
        if (!m || seen.has(m) || !m.isMeshStandardMaterial || !m.map || m.transparent || m.alphaTest > 0 || m.normalMap) continue;
        seen.add(m);
        if (m.userData && m.userData._uRel) continue;
        const sc = m.bumpMap ? 1.15 : 1.05;
        const nt = normalFromMap(m.map, m.bumpMap ? 1.9 : 2.2);
        if (!nt) continue;
        m.normalMap = nt;
        m.normalScale = new THREE.Vector2(sc, sc);
        m.userData._uRel = sc;
        m.needsUpdate = true;
        _ultraRelief.push(m);
      }
    });
  }
  function setUltraRelief(on) {
    for (let i = 0; i < _ultraRelief.length; i++) {
      const m = _ultraRelief[i], sc = on ? (m.userData._uRel || 1) : 0;
      if (m.normalScale) m.normalScale.set(sc, sc);
    }
  }
  let warmP = null, warmHold = 0, soft = false;   // warmHold: 이 시각까지는 번역이 끝나길 기다리며 그리지 않음(끝나기 전에 그리면 페이지가 굳음). soft: 판을 나눠서 만드는 중
  const goSay = (txt, k) => { const t = $("go-txt"), i = document.querySelector("#loading-go .bar i"); if (t && t.textContent !== txt) t.textContent = txt; $("loading-go").classList.toggle("real", k != null); if (i) i.style.transform = k == null ? "" : `scaleX(${Math.max(0.02, Math.min(1, k)).toFixed(3)})`; };
  const TIPS = ["밀물은 바깥에서 안쪽으로 좁혀 와요. 지도의 점선 안으로 먼저 움직이세요.", "뛰다가 던지면 콩알탄이 더 멀리 나가요.", "숨이 차면 조준이 흔들려요. 쏘기 전에 잠깐 멈추세요.", "길가에 선 오토바이와 지프는 누구나 탈 수 있어요.", "우리 편에게만 이름이 떠요. 이름이 없으면 적이에요."], TIPS_TIDE = [TIPS[1], TIPS[2], TIPS[4], "시간이 지나면 낮은 길부터 물에 잠겨요. 물이 차기 전에 높은 자리를 잡으세요."];
  function goTip(netOn) { const e = $("go-tip"); if (e) { const L = netOn || (!S.isDuelMode(soloMode) && soloMode !== "range") ? TIPS : soloMode === "tide4" ? TIPS_TIDE : TIPS_TIDE.slice(0, 3);   /* 탈것 없는 방식엔 탈것 도움말을 안 냄 */ e.textContent = L[Math.floor(Math.random() * L.length)]; } }
  const nap = ms => new Promise(r => setTimeout(r, ms));
  // 재질을 두 벌씩 번역하고, 끝난 걸 확인한 뒤 다음 것을 보냄 → 그 사이 페이지는 계속 움직임
  async function stepCompile(say) {
    const seen = new Set(), jobs = [], my = st;
    fxLights();
    scene.traverse(o => { for (const m of o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []) {
      const k = m.uuid + (o.isInstancedMesh ? "i" : "") + (o.instanceColor ? "c" : "") + (o.isSkinnedMesh ? "s" : "") + (o.receiveShadow ? "r" : ""); if (seen.has(k)) continue; seen.add(k); jobs.push([o, m]); } });
    const pp = !Q.noPost && renderer.capabilities.isWebGL2 ? ensurePost() : null, pr = renderer.info.programs, t0 = performance.now(), sent = new Set(pr), calm0 = calm;   // calm0: 첫 화면 뒤에서 쉬엄쉬엄 번역(만지면 멈춤) → 걸린 시간으로 기기를 재지 않음
    lockQ();   // 이 판에서 그림자·후처리 켬/끔을 바꾸지 않음(바꾸면 전부 새로 번역 = 판 도중 멈춤, applyQuality)
    // 폰은 그래픽 드라이버가 여러 벌을 나란히 번역할 수 있으면 네 벌까지 겹쳐 보냄(기다리는 시간 줄임). 옛 PC 는 하던 대로 한 벌씩
    let n = 0; const fly = [], par = MOBILE && renderer.extensions.has("KHR_parallel_shader_compile") ? 4 : 0;
    const settle = async max => { for (let w = 0; fly.length > max;) { let i = fly.findIndex(q => q.isReady()); if (i < 0) { if (++w < 1500) { await nap(16); continue; } i = 0; } const q = fly.splice(i, 1)[0]; try { q.getUniforms(); q.getAttributes(); } catch (e) {} } };
    for (const [o, m] of jobs) {
      n++; if (st !== my) return;   // 만들던 판을 버리고 다른 판을 시작함
      const one = { traverse: f => f({ isMesh: o.isMesh, isInstancedMesh: o.isInstancedMesh, instanceMatrix: o.instanceMatrix, instanceColor: o.instanceColor, isSkinnedMesh: o.isSkinnedMesh, isSprite: o.isSprite, isPoints: o.isPoints, isLine: o.isLine, skeleton: o.skeleton, geometry: o.geometry, receiveShadow: o.receiveShadow, layers: o.layers, material: m, morphTargetInfluences: o.morphTargetInfluences }), traverseVisible() {} };
      if (pp) renderer.setRenderTarget(pp.rt);
      try { renderer.compile(one, camera, scene); } catch (e) {}
      if (pp) renderer.setRenderTarget(null);
      const nw = pr.filter(q => !sent.has(q)); if (!nw.length) continue;
      for (const q of nw) { sent.add(q); fly.push(q); }
      if (say) say(n / jobs.length);
      await settle(par);
      await slowNap(16);
    }
    await settle(0);
    warmShaders.ms = Math.round(performance.now() - t0); warmShaders.n = sent.size;
    // 12/25 '다시 하기'가 처음만큼 오래 걸리던 것: 판을 버리면 재질과 함께 번역본도 지워져 다음 판에 전부 새로 번역했음 → 번역본에 한 번 더 붙들어 두어 다음 판이 그대로 다시 씀(벌수는 160 까지만)
    if (QS.get("keep") !== "0" && pr.length < 160) for (const q of pr) if (!q._kept) { q._kept = true; q.usedTimes++; }
    if (warmShaders.ms > 12000 && !calm0 && !calm) { try { localStorage.setItem("isleLean", "1"); } catch (e) {} }
  }
  function warmShaders() {
    if (!renderer || !scene) return null;
    if (LEAN) {
      try { makeFragVis(); } catch (e) {}
      pickWarm();
      warmHold = performance.now() + 120000;
      const gate = calm && !MOBILE ? new Promise(r => { goGate = () => { goGate = null; r(); }; }) : Promise.resolve();   // 옛 노트북: '시작'을 누른 뒤에 번역
      const p = gate.then(() => stepCompile(soft || calm || startingMatch ? k => goSay("그림 준비 중…", 0.42 + 0.4 * k) : null)).catch(() => {}).then(primeDraw).then(() => { if (warmP === p) { warmHold = 0; runMapShot(); } });
      return warmP = p;
    }
    try { makeFragVis(); } catch (e) {}
    pickWarm();
    if (Q.ultra && !Q.aniso) { Q.aniso = 1; const an = Math.min(8, renderer.capabilities.getMaxAnisotropy()); scene.traverse(o => { const ms = o.material ? (Array.isArray(o.material) ? o.material : [o.material]) : []; for (const m of ms) if (m.map && m.map.anisotropy < an) m.map.anisotropy = an; }); }   // 최상: 땅·건물 무늬를 비스듬히 봐도 또렷(첫 그림 전이라 다시 올리는 비용 없음)
    if (Q.ultra && !MOBILE) applyUltraRelief();
    lockQ();
    const hid = []; scene.traverse(o => { if (o.visible === false) { hid.push(o); o.visible = true; } });
    const restore = () => { for (const o of hid) o.visible = false; };
    let p = warmCompile(false, true);
    // 12/20 BK 'S25 결투·소금장터 특정 순간 렉': 폰 자동 화질은 2단계(후처리 끔)로 시작해 빠른 폰이면 몇 초 뒤 1단계로 올라가며 후처리를 켬 → 그때 모든 물체 셰이더를
    // 후처리 대상용으로 한꺼번에 새로 번역해 화면이 굳었음(시험: 셰이더 +117개, 한 번에 멈춤). 시작 전에 후처리용도 미리 번역해 둠(빠른 폰만 해당, 30fps 고정 폰은 안 올라가니 생략)
    if (MOBILE && Q.mode === "auto" && !Q.cap && Q.noPost && !AA_PHONE && renderer.capabilities.isWebGL2) {
      const postWarm = () => { const np = Q.noPost; Q.noPost = false; let p2 = null; try { p2 = warmCompile(false, true); } finally { Q.noPost = np; renderer.setRenderTarget(null); } return p2; };   // 번역 요청은 바로 끝나므로 화면 대상은 곧장 되돌림(기다리는 동안 화면이 후처리 판에 그려지지 않게)
      p = p ? p.then(postWarm, postWarm) : postWarm();
    }
    if (p) { warmHold = performance.now() + 40000; const mine = p.then(restore, restore).then(primeDraw).then(() => { if (warmP === mine) { warmHold = 0; runMapShot(); } setTimeout(() => bootMark(false), 4000); }); warmP = mine; bootMark(true); }
    else { restore(); warmP = null; runMapShot(); }
    return warmP;
  }
  // 12/24 번역이 끝나도 윈도우 그래픽은 처음 그리는 순간 한 번 더 준비하고, 숨은 물체의 그림·모양도 그때 올라감(첫 조준·첫 폭발에서 멈칫)
  // → '섬으로 가는 중' 화면 뒤에서 숨은 것까지 한 장을 아주 작게 그려 둠
  function primeDraw() {
    if (ctxLost || !scene || !camera || !renderer || LEAN || MOBILE) return;   // 폰·약한 기기는 이 한 장이 로딩만 3초 늘려서 뺌(12/24 잼: 시작까지 10.9초 대 7.6초)
    const vs = [], fc = [], lm = camera.layers.mask, rt = !Q.noPost && ensurePost() ? post.rt : null, t0 = performance.now(); let vp0 = null;
    try {
      scene.traverse(o => { if (o.visible === false) { vs.push(o); o.visible = true; } if (o.frustumCulled && (o.isMesh || o.isSprite || o.isPoints || o.isLine)) { fc.push(o); o.frustumCulled = false; } });
      camera.layers.enableAll();
      if (rt) { rt.viewport.set(0, 0, 8, 8); rt.scissor.set(0, 0, 8, 8); rt.scissorTest = true; renderer.setRenderTarget(rt); } else { renderer.getViewport(vp0 = new THREE.Vector4()); renderer.setViewport(0, 0, 8, 8); }   // 화면 점은 8칸만(약한 폰에서 채우는 값이 거의 0)
      renderer.render(scene, camera);
    } catch (e) { console.warn(e); }
    camera.layers.mask = lm; if (vp0) renderer.setViewport(vp0);
    if (rt) { rt.viewport.set(0, 0, rt.width, rt.height); rt.scissor.set(0, 0, rt.width, rt.height); rt.scissorTest = false; renderer.setRenderTarget(null); }
    for (const o of vs) o.visible = false; for (const o of fc) o.frustumCulled = true;
    // 그래픽 쪽이 이 한 장을 다 그릴 때까지 로딩 화면을 둠. 최대 8초
    return new Promise(done => {
      const gl = renderer.getContext(), end = t0 + 8000; let f = null;
      try { f = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null; gl.flush(); } catch (e) {}
      const chk = () => {
        let ok = !f || performance.now() > end || gl.isContextLost();
        if (!ok) { const q = gl.getSyncParameter(f, gl.SYNC_STATUS); ok = q === gl.SIGNALED; }
        if (ok) { try { if (f) gl.deleteSync(f); } catch (e) {} primeDraw.ms = Math.round(performance.now() - t0); done(); } else setTimeout(chk, 30);
      };
      chk();
    });
  }
  // 12/25 약한 기기 미리 올리기: 처음 보일 때(첫 적·첫 총·첫 폭발·연기·차) 그 자리에서 그림·꼭짓점을 그래픽 메모리에 올리느라 한 장씩 멈칫했음
  // → 준비 화면 뒤에서 숨은 것까지 모두 한 번씩 '아주 조금만'(삼각형 하나, 8칸짜리 화면) 그려 둠. 24번에 나눠서, 총·수류탄처럼 아직 손에 없는 것도 잠깐 붙여서
  const PRIME = 9; let primeL = null, primeSt = null, primeQ = null;
  function leanPrime(k, of) {
    if (!LEAN || ctxLost || !st || !vis || !scene || soft || (started && goFrames > 2)) return;
    const shown = o => o.isMesh || o.isSprite || o.isPoints || o.isLine;
    if (primeSt !== st || !primeL) {   // 무엇을 그려 둘지: 모양+재질이 같은 것은 하나만
      primeEnd(); primeSt = st; primeL = []; const lows = [];
      const ex = new THREE.Group(); ex.visible = false; ex.name = "leanPrime"; scene.add(ex); primeL.ex = ex;
      for (const T of BOT_GUN_TPL.values()) if (T) { const c = T.clone(true); ex.add(c); if (!isLowDev()) { const c2 = T.clone(true); try { gunLod(c2, true); } catch (e) {} ex.add(c2); } }
      for (const n of ["frag", "smoke", "flash"]) ex.add(nadeModel(n, 1, false));
      for (const fv of fighterVis) if (fv && fv.rig && fv.rig.skins && !isLowDev()) for (const m of fv.rig.skins) lows.push([m, lowGeo(_hiGeo.get(m) || m.geometry)]);   // 먼 병사 모양도 미리 계산
      const seen = new Set(), put = o => { if (!shown(o) || !o.geometry || !o.material) return; const ms = Array.isArray(o.material) ? o.material : [o.material]; const key = o.geometry.uuid + "|" + ms.map(m => m.uuid).join() + (o.isInstancedMesh || o.isSkinnedMesh ? "|" + o.uuid : ""); if (seen.has(key)) return; seen.add(key); primeL.push(o); };
      scene.traverse(put);
      for (const b of vmCache.values()) if (b.group !== vm) { primeL.push(b.group); b.group.traverse(o => { if (o.isMesh && envMap) for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.isMeshStandardMaterial) { m.envMap = (m.userData && (m.userData.gunKind || m.userData.gunFin) && gunEnvTex) || envMap; m.envMapIntensity = (m.userData && m.userData.metEnv) || 0.8; } }); }
      scene.traverse(o => { if (o.userData.geos) for (const g of o.userData.geos) if (g !== o.geometry) lows.push([o, g]); });   // 땅 조각의 거리별 모양
      if (fx) for (const k in fx.casings.geos) lows.push([fx.casings.inst, fx.casings.geos[k]]);
      primeL.push(...lows);
    }
    for (let items = primeL.slice(Math.floor(primeL.length * k / of), Math.floor(primeL.length * (k + 1) / of)); items.length;) items = primePass(items);
    if (k === of - 1) primeEnd();
  }
  function primeEnd() { if (!primeL) return; if (primeL.ex.parent) primeL.ex.parent.remove(primeL.ex); primeL = null; if (scene) scene.traverse(o => { if (o.isLight) o.layers.disable(PRIME); }); }
  // 지금까지 보낸 그리기를 그래픽 쪽이 끝낼 때까지(최대 max ms). 화면은 안 굳음
  function gpuDone(max) {
    return new Promise(done => {
      const gl = renderer.getContext(), end = performance.now() + max; let f = null;
      try { f = gl.fenceSync ? gl.fenceSync(gl.SYNC_GPU_COMMANDS_COMPLETE, 0) : null; gl.flush(); } catch (e) {}
      const chk = () => { if (!f || performance.now() > end || gl.isContextLost() || gl.getSyncParameter(f, gl.SYNC_STATUS) === gl.SIGNALED) { try { if (f) gl.deleteSync(f); } catch (e) {} done(); } else setTimeout(chk, 12); };
      chk();
    });
  }
  // 한 번 그리기. 같은 물체는 한 번에 한 모양만(땅 조각의 거리별 모양처럼 모양을 바꿔 끼우는 것은 되돌릴 때 엉키지 않게 다음 번으로 넘김) → 남은 것을 돌려줌
  function primePass(items) {
    const shown = o => o.isMesh || o.isSprite || o.isPoints || o.isLine, L = [], add = [], swp = [], again = [], used = new Set();
    for (const o of items) { const key = Array.isArray(o) ? o[0] : o; if (used.has(key)) { again.push(o); continue; } used.add(key); if (Array.isArray(o)) { swp.push([o[0], o[0].geometry]); o[0].geometry = o[1]; L.push(o[0]); } else if (o.isGroup) { if (!o.parent) { camera.add(o); add.push(o); } o.traverse(q => { if (shown(q)) L.push(q); }); } else L.push(o); }
    const hid = [], fc = [], cut = new Map(), lm = camera.layers.mask, rt = !Q.noPost && ensurePost() ? post.rt : null; let vp = null;
    try {
      scene.traverse(o => { if (!o.visible && !o.isLight) { hid.push(o); o.visible = true; } if (o.isLight) o.layers.enable(PRIME); });
      for (const o of L) { const g = o.geometry, ic = g.instanceCount; o.layers.enable(PRIME); if (o.frustumCulled) { fc.push(o); o.frustumCulled = false; }
        if (!cut.has(g)) { cut.set(g, [g.drawRange.start, g.drawRange.count, ic]); g.setDrawRange(0, 3); if (g.isInstancedBufferGeometry) g.instanceCount = 1; }
        if (o.isInstancedMesh) { fc.push([o, o.count]); o.count = 1; } }
      camera.layers.set(PRIME);
      if (rt) { rt.viewport.set(0, 0, 8, 8); rt.scissor.set(0, 0, 8, 8); rt.scissorTest = true; renderer.setRenderTarget(rt); } else { renderer.getViewport(vp = new THREE.Vector4()); renderer.setViewport(0, 0, 8, 8); }
      renderer.render(scene, camera);
    } catch (e) { console.warn(e); }
    camera.layers.mask = lm; if (vp) renderer.setViewport(vp);
    if (rt) { rt.viewport.set(0, 0, rt.width, rt.height); rt.scissor.set(0, 0, rt.width, rt.height); rt.scissorTest = false; renderer.setRenderTarget(null); }
    for (const o of hid) o.visible = false;
    for (const o of fc) if (Array.isArray(o)) o[0].count = o[1]; else o.frustumCulled = true;
    for (const [g, c] of cut) { g.setDrawRange(c[0], c[1]); if (g.isInstancedBufferGeometry) g.instanceCount = c[2]; }
    for (const o of L) o.layers.disable(PRIME);
    for (const o of add) camera.remove(o);
    for (const [o, g] of swp) o.geometry = g;
    return again;
  }
  function startPlay() {
    if (loadFail) { location.reload(); return; }
    if (!assetsReady || startingMatch || inMatch) return;
    const netOn = !!(window.ISLE_NET && window.ISLE_NET.active);
    const needVeh = netOn ? !!(st && !st.duel) : !S.isDuelMode(soloMode) && soloMode !== "range";
    const D = netOn ? null : dare(), needNew = netOn ? !st || !vis : (!st || !!st._daily || !fits() || (!!D && st.seed !== D.seed));   // 오늘의 섬 판은 보통 판으로 다시 쓰지 않음
    const waitVeh = needVeh && window.ISLE_VEH && !window.ISLE_VEH.ready;
    calm = false;
    if (needNew || waitVeh || warmP || soft) {
      startingMatch = true; if (soft || warmP) bootMark(true);
      SFX.unlock();
      $("start").classList.add("hidden");
      goTip(netOn); $("loading-go").classList.remove("hidden");
      const prep = [ensureMapScripts(soloMode, soloMap, dmPick())];
      if (waitVeh) prep.push(ensureVehicles(true));
      const fail = e => { console.error(e); startingMatch = false; st = null; $("loading-go").classList.add("hidden"); $("start").classList.remove("hidden"); $("mode-desc").textContent = "맵을 만들지 못했어요. 인터넷 연결을 보고 다시 눌러 주세요."; };   // 12/24 만들다 오류가 나도 로딩 화면에 갇히지 않게
      Promise.all(prep).then(() => requestAnimationFrame(async () => { try {
        const sd = D ? D.seed : st && !st._daily ? st.seed : firstSeed();   // 오늘의 섬 씨앗은 보통 판에 다시 쓰지 않음
        if (goGate) goGate();
        if (softP && !needNew) { try { await softP; } catch (e) {} }   // 미리 만들던 판이면 마저
        if (needNew || (LEAN && !vis)) { if (LEAN) await newMatchSoft(sd); else newMatch(sd); }
        else if (needVeh && window.ISLE_VEH && window.ISLE_VEH.ready && !window.ISLE_VEH.root()) window.ISLE_VEH.build(st, scene, { mobile: LIGHT });
        if (goGate) goGate(); if (warmP && warmHold) warmHold = performance.now() + 120000;
        const wp = warmP ? Promise.race([warmP, new Promise(r => setTimeout(r, LEAN ? 120000 : 25000))]) : Promise.resolve();   // 번역이 끝나기 전에 들어가면 첫 장면에서 굳음 → 끝날 때까지 기다림(보통 1~2초)
        wp.then(() => requestAnimationFrame(() => {
          startingMatch = false;
          enterMatch();
        }));
      } catch (e) { fail(e); } }));
      return;
    }
    enterMatch();
  }
  // 12/21 오늘의 섬(island-daily.js): 날짜로 정한 씨앗 하나로 혼자 + 봇 7명, 섬·보통 규칙·날씨까지 모두 같게(주소 옵션 ?bots=0·?nodrop=1·?rule= 등은 안 먹음)
  // 12/25 친구 도전 링크(?fs=씨앗): 고른 방식·맵이 링크와 같은 동안만 그 씨앗. 진 사람은 같은 섬을 세 판까지 다시 할 수 있고, 이기거나 다 쓰면 새 섬
  // 12/25 감독관: 결과 카드가 방식·언어·창 크기·처음 받은 휘장에 따라 넘쳐 '다시 하기'나 '기록 지키기'가 화면 밖으로 나갔음 → 넘치면 덜 중요한 줄부터 차례로 접음(#result 의 f1~f5, island.css). 큰 PC 화면은 확대 배율부터 낮춤
  let fitOb = null, fitRaf = 0;
  function fitResult() {
    fitRaf = 0; const R = $("result"), c = R && R.querySelector(".card"); if (!c || R.classList.contains("hidden")) return;
    const F = ["f1", "f2", "f3", "ft", "f4", "f5", "f6"], over = () => c.scrollHeight - c.clientHeight > 2;
    R.classList.remove(...F, "more");
    for (const z of innerWidth >= 1600 && !document.body.classList.contains("mob") ? [1.5, 1.3, 1.15, 1] : [1]) { R.style.setProperty("--rz", z); if (!over()) break; }
    for (const f of F) { if (!over()) break; R.classList.add(f); }
    R.classList.toggle("more", over());
  }
  function fitWatch() {
    const go = () => { if (!fitRaf) fitRaf = requestAnimationFrame(fitResult); };
    if (!fitOb) { fitOb = new MutationObserver(go); fitOb.observe($("result").querySelector(".card"), { childList: true, subtree: true, characterData: true, attributes: true, attributeFilter: ["class"] }); addEventListener("resize", go); }
    go();
  }
  const dare = () => window.ISLE_DAILY && window.ISLE_DAILY.dareFor ? window.ISLE_DAILY.dareFor({ m: soloMode, map: soloMap, rule: soloRule, dmap: dmPick() }) : null;
  const firstSeed = () => { const D = dare(); return D ? D.seed : QS.get("seed") ? (+QS.get("seed") >>> 0) : (Math.random() * 1e9) >>> 0; };
  function startDaily(run) {
    if (!run || !assetsReady || startingMatch || inMatch || (window.ISLE_NET && window.ISLE_NET.active)) return false;
    startingMatch = true; calm = false;
    SFX.unlock();
    $("start").classList.add("hidden"); $("result").classList.add("hidden"); document.body.classList.remove("result");
    $("loading-go").classList.remove("hidden");
    const prep = [ensureMapScripts("ffa", "", soloDuelMap)];
    if (window.ISLE_VEH && !window.ISLE_VEH.ready) prep.push(ensureVehicles(true));
    Promise.all(prep).then(() => new Promise(r => requestAnimationFrame(r))).then(async () => {
      if (LEAN) await newMatchSoft(run.seed >>> 0, null, run); else newMatch(run.seed >>> 0, null, run);
      const wp = warmP ? Promise.race([warmP, new Promise(r => setTimeout(r, LEAN ? 120000 : 25000))]) : Promise.resolve();
      wp.then(() => requestAnimationFrame(() => { startingMatch = false; enterMatch(); }));
    }).catch(e => { console.error(e); startingMatch = false; selfRestart("err", false); });
    return true;
  }
  function enterMatch() {
    if (!st) return;
    applyLv();
    SFX.unlock();
    $("start").classList.add("hidden");
    $("result").classList.add("hidden");
    document.body.classList.remove("result");
    $("hud").classList.remove("hidden");
    if (MOBILE) $("touch").classList.remove("hidden");
    if (pvHold) { try { window.__islePreview.close(); } catch (e) {} pvHold = false; const eq = $("equip"); if (eq) eq.classList.add("hidden"); }   // 꾸미기 창을 연 채 판이 시작되면 섬이 안 그려지던 것
    started = true; inMatch = true; resultShown = false; clearKeys(); grabFocus(); showCanvas(); RZ.n++; if (!(st && st.range)) RZ.v = (RZ.v || 0) + 1; RZ.end = RZ.pz = 0; RZ.stl = 0; try { sessionStorage.setItem("isleNo", matchNo() + 1); } catch (e) {}
    if (!LEAN && warmHold) warmHold = Math.min(warmHold, performance.now() + 10000);   // 25초를 기다리고도 안 끝난 준비 때문에 첫 장면이 더 오래 서 있지 않게
    wSwapT = 0; coachStart();
    if (!MOBILE) {
      let seen = false; try { seen = localStorage.getItem("isleKeyTipSeen") === "1"; if (!seen) localStorage.setItem("isleKeyTipSeen", "1"); } catch (e) {}
      const kh = $("keys-hint");
      if (kh) {
        if (!seen && !coachReady()) { kh.textContent = "WASD 이동 · 마우스 사격/조준 · ⚙ 설정에서 전체 조작 키 확인"; kh.classList.remove("hidden", "dim"); keyTipT = 5.0; }
        else { kh.classList.add("hidden"); keyTipT = 0; }
      }
    }
    if (post) post.taaReset = 1;
    if (LEAN) { makeWarmJobs(); queuePrime(); } else idleWarm();
    warmRest();   // 시작 화면에서 다 못 끝냈으면 로딩 화면 뒤에서 마저
    Q.grace = 5;   // 시작 직후 5초는 자동 화질이 단계를 바꾸지 않음(첫 장면 준비로 잠깐 느린 걸 '느린 폰'으로 오해해 그림자를 껐다 켜며 더 끊기던 것)
    if (vis && vis.fogBase) scene.fog.density = Math.min(FOG_CAP, vis.fogBase * (vis.fogQ || 1));
    // 섬으로 가는 중 막대: 첫 장면이 2초 넘게 안 그려지면 보임(CSS 지연이라 무거운 첫 그림 중에도 뜸)
    goFrames = 0; $("loading-go").classList.remove("hidden");
    st.paused = false;
    requestLock();
    if (MOBILE) goFull();
  }
  function goFull() { try { document.documentElement.requestFullscreen && document.documentElement.requestFullscreen().catch(() => {}); screen.orientation && screen.orientation.lock && screen.orientation.lock("landscape").catch(() => {}); } catch (e) {} }
  function clearKeys() { for (const k in keys) keys[k] = false; mouseDown = false; rmb = false; touch.fire = false; bowOff = true; for (const id of ["tb-fire", "tb-fire2"]) { const b = $(id); if (b) b.classList.remove("on"); } }   // bowOff: 당기던 활은 놓지 않고 물림 · 12/19 BK 둘째 판 키 먹통: 판·라운드 시작과 창 포커스 잃을 때 눌린 키 비움
  function grabFocus() { try { window.focus(); const c = $("c"); if (c) { if (!c.hasAttribute("tabindex")) c.setAttribute("tabindex", "-1"); c.focus({ preventScroll: true }); } } catch (e) {} }
  function requestLock() {
    grabFocus();
    if (!MOBILE && QS.get("autostart") !== "1" && $("c") && $("c").requestPointerLock) {
      try { const p = $("c").requestPointerLock(); if (p && typeof p.catch === "function") p.catch(() => {}); } catch (e) {}
    }
  }

  // ───────── 경기 만들기 ─────────
  let ME = 0;   // 내 사람 번호(같이 하기 손님이면 1..3)
  function newMatch(seed, net, daily) { softNo++; soft = calm = false; for (const _ of matchSteps(seed, net, daily)); }
  // 약한 기기: 같은 일을 여러 번에 나눠 하고 사이사이 화면에 숨 쉴 틈을 줌(판 내용은 newMatch 와 완전히 같음)
  // 12/25: 큰 덩이만 나누던 것 → 한 번에 24ms 남짓씩(보급형 폰에서 한 번에 7초까지 굳던 것). 막대도 그만큼 자주 움직임.
  //   첫 화면을 보는 동안 미리 만들기(leanEarly)도 이 길을 씀: calm 이면 조금씩 천천히, 손을 댄 직후엔 쉼. 만드는 도중 다른 판을 시작하면(softNo) 그 자리에서 그만둠. 돌려주는 값 = 끝까지 만들었는지
  let softNo = 0, softP = null, calm = false, tapAt = -1e9, goGate = null;
  for (const ev of ["pointerdown", "touchmove", "wheel", "keydown"]) addEventListener(ev, () => { tapAt = performance.now(); }, { capture: true, passive: true });
  const slowNap = async ms => { await nap(calm ? Math.min(400, Math.max(16, ms)) : 0); while (calm && performance.now() - tapAt < 700) await nap(120); };
  function newMatchSoft(seed, net, daily) { const no = ++softNo, p = softP = softRun(no, seed, net, daily).finally(() => { if (softP === p) softP = null; }); return p; }
  async function softRun(no, seed, net, daily) {
    soft = true; bootMark(true);
    try {
      let i = 0, m = 0, t0 = performance.now();
      for (const t of matchSteps(seed, net, daily)) {
        if (typeof t === "string") { i++; m = 0; softRun.txt = t; } else m++;
        const d = performance.now() - t0; if (d < (calm ? 24 : 70) && typeof t !== "string") continue;   // 로딩 화면에서는 덜 자주 쉼(쉴 때마다 화면 한 장을 그려 전체가 길어짐)
        goSay(softRun.txt, 0.02 + 0.05 * (i - Math.exp(-m / 40)));
        await slowNap(d); if (no !== softNo) return false; t0 = performance.now();
      }
      return true;
    } finally { if (no === softNo) soft = false; }
  }
  // 지금 만들어 둔(또는 만드는 중인) 판이 고른 방식·맵·규칙·날씨·무기와 맞는지
  const fits = () => !!st && (!!vis || soft) && !st._daily && !st._net && st.mode === soloMode && (soloMode === "range" ? true : S.isDuelMode(soloMode) ? st._dmap === dmPick() : (st.rule || "") === soloRule && (st.map || "") === soloMap) && !(st.teamMode && st._lo !== loadCode()) && (soloVar === "rnd" || (vis ? vis.variant === soloVar : st._var === soloVar));
  // 12/25 첫 화면을 보는 동안 판을 조금씩 미리 만듦(약한 기기): 예전엔 '시작'을 누른 뒤에야 만들기 시작해 보급형 폰에서 수십 초를 기다렸음. 첫 화면은 정지 그림이라 그리는 일은 없음
  //  재질 번역은 폰만 미리(번역이 따로 돌아 첫 화면이 안 굳음). 옛 노트북은 '시작'을 누른 뒤에
  let earlyT = 0;
  function leanEarly(wait) {
    if (!LEAN || QS.get("early") === "0" || (navigator.connection && navigator.connection.saveData)) return;
    clearTimeout(earlyT);
    earlyT = setTimeout(async () => {
      const busy = () => started || startingMatch || inMatch || !assetsReady || loadFail || ctxLost || document.hidden || (window.ISLE_NET && window.ISLE_NET.active);
      if (busy()) { if (document.hidden && !started) leanEarly(1500); return; }
      if (fits()) return;
      calm = true;
      try {
        await ensureMapScripts(soloMode, soloMap, dmPick()); if (busy()) return;
        if (!S.isDuelMode(soloMode) && soloMode !== "range") { await ensureVehicles(true); if (busy()) return; }
        if (fits()) return;
        const no = softNo + 1;
        if (!await newMatchSoft(firstSeed())) return;
        await warmP; if (no !== softNo || started) return;
        makeWarmJobs(); queuePrime(); while (no === softNo && !started && warmJobs.length) { const t = performance.now(), f = warmJobs.shift(); try { f(); } catch (e) {} if (f.prime) await gpuDone(2000); if (calm) await slowNap(performance.now() - t); else return; }
      } catch (e) { console.warn(e); if (!started && !startingMatch) { softNo++; soft = false; st = null; } }
      finally { if (!startingMatch && !started) bootMark(false); }
    }, wait);
  }
  // 12/25 약한 기기: 결투가 '시작!' 하는 장(첫 걸음·첫 발·첫 탄착)에 처음 부르는 함수들이 한꺼번에 번역되며 멈칫했음(4배 느린 기기로 0.1초 남짓)
  // → 로딩 중에 버릴 옥상 결투를 6초 돌려 보고, 땅속 깊이에서 탄착·총알 자국·불똥을 한 번 낸 뒤 지움. 진짜 판(st)과 씨앗은 건드리지 않음
  let codeWarm = false;
  function* warmCode() {
    if (codeWarm) return; codeWarm = true;
    try {
      const t = S.createMatch(1, { mode: "duel1", dmap: "roof" }), me = t.fighters[0]; yield;
      for (let i = 0; i < 360; i++) { const I = me.input; I.mz = -1; I.yaw = i * 0.02; I.fire = i % 3 === 0; I.jump = i % 90 === 0; for (const f of t.fighters) if (f.alive) f.hp = f.maxHp || 100; S.step(t, 1 / 60); t.events.length = 0; if (i % 45 === 44) yield; }
      const y = -300;
      for (let i = 0; i < 6; i++) { tracer(0, y, 0, 9, y, 9); puff(0, y, 0, 0x998877, 2, 0.3, 1); spark(0, y, 0, 0xffcc88, 3, 2, 0.05, 0.3); bulletHole(0, y, 0, 1, y, 1); ejectCasing(); updateFx(1 / 30); }
      yield;
    } catch (e) { console.warn(e); }
    clearFx();
  }
  function* matchSteps(seed, net, daily) {
    yield "섬 만드는 중…";
    const dz = !net && daily ? daily : null;   // 오늘의 섬 판
    if (st && resultShown && !st._xpDone) tryAward(true);   // 결과를 보다가 바로 다음 판: 아직 못 준 경험치(팀 결과 대기)를 지금 정보로
    winOrbitT = 0; if (winRig) { scene.remove(winRig.group); disposeFighterMats(winRig.group); winRig = null; }
    if (vis) { scene.remove(vis.root); disposeTree(vis.root); vis = null; }
    _ultraRelief.length = 0;
    for (const fv of fighterVis) { if (scene && fv.rig) { scene.remove(fv.rig.group); disposeFighterMats(fv.rig.group); } fv.tag && fv.tag.remove(); if (fv.glint) scene.remove(fv.glint); }
    fighterVis.length = 0; emptyRigBin();
    pickupVis.forEach(m => scene.remove(m)); pickupVis = new Map();
    clearFx(); arrowsClear();
    st = dz ? S.createMatch(seed, { mode: "ffa", rule: "", map: "", touch: [MOBILE ? 1 : 0] }) : S.createMatch(seed, { noDrop: QS.get("nodrop") === "1", botsOn, humans: net && net.humans, mode: net ? net.mode : soloMode, rule: net ? net.rule || "" : soloRule, map: net ? net.map || "" : soloMap, dmap: net ? net.dmap : dmPick(), loadout: net ? net.loadout : [loadCode()], touch: net ? net.touch : [MOBILE ? 1 : 0] });
    menuDraw = 24; st.paused = true; inMatch = false;   // 12/25 새 판은 enterMatch 가 들어갈 때까지 '판 중'이 아님. 전엔 앞 판의 '판 중'이 남아 있으면(같이 하기에서 창을 가린 사이 판이 끝난 사람, 단추를 두 번 누른 사람) startPlay 가 그냥 돌아가 새 판이 멈춘 채 남았음
    st._net = !!net; st._var = net || dz ? "" : soloVar; st._lo = net ? "" : loadCode(); st._dmap = net ? (net.dmap || "square") : dmPick();
    if (dz) st._daily = dz;
    else if (!net) applyLv();
    ME = net ? net.me || 0 : 0;
    player = st.fighters[ME];
    { const PG = window.ISLE_PROG;
      const gSkins = PG ? PG.ITEMS.filter(x => x.slot === "gun") : [];
      cosOf = st.fighters.map((f, i) => {
        if (i === ME) return PG ? PG.myCos() : {};
        if (PG && net && net.cos && net.cos[i]) return PG.parseCos(net.cos[i]);
        if (f.isBot && gSkins.length) {
          // 12/23 11차 '적 총만 녹슨 주황색': 봇 열에 일곱이 호랑이·단청·금 도금 총을 들었음 → 대부분 기본 총, 가끔 수수한 모래·숲 빛깔(화려한 스킨은 사람 것)
          const h = ((st.seed * 31 + f.id * 17 + 5) >>> 0) % 12, q = h < 2 ? gSkins.find(x => x.id === (h ? "forestgun" : "sandgun")) : null;
          return q ? { gun: q } : {};
        }
        return {};
      });
    }
    xpLastHit = {}; xpAssists = 0; xpRevives = 0; xpGk = {};
    yaw = player.yaw; pitch = player.pitch; pitchKick = 0;
    if (st.world.town && !st.duel) {   // 12/23 11차 '소금장터는 시작하자마자 벽을 봄': 앞이 12m 안에서 막혔으면 가장 트인 쪽(되도록 마을 가운데 쪽)으로 돌려 세움. 화면 방향만(자리·무기·봇 그대로)
      const open = a => { let d = 1; while (d < 34 && !S.blockedAt(st.world, player.x - Math.sin(a) * d, player.z - Math.cos(a) * d, 0.7)) d += 0.8; return d; };
      if (open(yaw) < 12) { const cy = Math.atan2(player.x, player.z); let bv = -1, by = yaw; for (let i = 0; i < 24; i++) { const a = i * Math.PI / 12, d = Math.min(open(a), open(a + 0.12) + 4, open(a - 0.12) + 4), v = d + 5 * Math.cos(a - cy); if (v > bv) { bv = v; by = a; } } yaw = player.yaw = by; pitch = player.pitch = -0.06; }
    }
    deathT = 0; spectate = null; resultShown = false; resultTimer = 0; deathCam = null; myDown = null; myDeathHow = ""; pfReset(); Q.ban = 99; Q.banT = Q.banN = 0;
    if (selfRig) { scene.remove(selfRig.group); disposeFighterMats(selfRig.group); selfRig = null; }
    if (!scene) {
      yield "섬 만드는 중…";
      if (LEAN) { try { if (!_flameTex) _flameTex = yield* flameSteps(...flameArg()); if (!_farTex) _farTex = yield* flameSteps(...farArg); smokeTexs(); yield; } catch (e) {} }
      buildScene();
    }
    yield "섬 만드는 중…";
    const dmObj = st.duel ? S.duelMapOf(st) : null;
    const wOpt = { mobile: LIGHT, lean: LEAN && MOBILE, qual: Q.mode === "min" || ((MOBILE || Q.oldGpu) && Q.lv >= 4) ? 0 : LIGHT ? 1 : 2, camera, renderer, tex: Q.oldGpu || Q.cap || Q.lv >= 4 ? 256 : LIGHT ? 512 : 1024, variant: dz ? pickVar(dz.v) : st.range ? "day" : net && net.v ? pickVar(net.v) : pickVar(soloVar), duel: dmObj ? { cx: dmObj.cx, cz: dmObj.cz, r: dmObj.r0 } : null }, W3 = window.ISLE_WORLD;
    vis = W3.buildSteps ? yield* W3.buildSteps(st.world, wOpt) : W3.build(st.world, wOpt);   // camera: 야자·나무 그루별 거리 고르기(island-world lodUpdate)
    if (sun) sun.userData.shLock = sun.userData.ppLock = undefined;
    applyQuality();   // 낮음(?q=low)·폰 시작 단계가 그림자·거리에도 바로 들어가게
    if (st.range && window.ISLE_RANGE) { yield "사격장 짓는 중…"; vis.range = window.ISLE_RANGE.build(st, { mobile: LIGHT, tex: wOpt.tex, qual: wOpt.qual, renderer, world3d: W3 }); vis.root.add(vis.range.root); }
    scene.add(vis.root);
    scene.fog = vis.fog; vis.fogBase = vis.fog.density;   // 12/25: 예전엔 첫 화면을 그릴 때만 적어 두어, 3D 첫 화면이 없는 약한 기기와 '다시 하기' 판은 화질 단계별 안개(먼 물체 가림)가 안 걸렸음
    sun.position.copy(vis.sunDir).multiplyScalar(120); sun.shadow.bias = vis.tide ? -0.0001 : -0.0004;   // 밀물전 맵은 얇은 천장 밑으로 햇빛 띠가 새던 것(12/27 감독)
    { const L = vis.look; hemi.color.set(L.sky); hemi.groundColor.set(L.gnd); hemi.intensity = L.hemiI; sun.color.set(L.sun); sun.intensity = L.sunI; fillL.color.set(L.fill); fillL.intensity = L.fillI; renderer.toneMappingExposure = L.exp;
      (RIM_C.value || (RIM_C.value = new THREE.Vector3())).set(L.rim[0], L.rim[1], L.rim[2]).multiplyScalar(L.rimK); }
    (FAR_U.value || (FAR_U.value = new THREE.Vector3())).set(st.duel ? 0 : 1, 0.024, 1); (FAR_R.value || (FAR_R.value = new THREE.Vector3())).set(16, 42, 1.6);   /* 12/24 열세 번째 채점 "20~40m 적이 어둡게 묻힘": 20m 까지는 옷 색 그대로, 40m 부터 한 덩어리, 어깨·머리 하늘빛은 1.6배 */  if (!st.duel) hazeWorld(vis.root, !!vis.town);
    noLampWorld(vis.root);
    if (AA_PHONE) leafAA(vis.root);
    if (vis.setLights) vis.setLights({ hemi, sun, fill: fillL });
    yield "사람과 물건 놓는 중…";
    for (const f of st.fighters) { if (f.dummy) continue; addFighterVis(f); yield; }   // 허수아비는 island-range.js 가 그림
    if (LEAN && MOBILE) for (const fv of fighterVis) if (fv && fv.rig && fv.f !== player) botProxy(fv.rig);   // 12/25: 보급형 폰은 판 시작 몇 초 뒤 자동 화질이 가장 낮은 단계로 내려가며 먼 병사용 가벼운 몸을 그때 처음 만들었음 → 시작 전에 만들어 재질까지 미리 번역해 둠
    yield "사람과 물건 놓는 중…";
    if (LEAN && !NADE) yield* nadeSteps();
    // 12/19 10차: 판 시작 멈춤 제거 — 가까운 줍는 물건만 먼저 만들고(약한 기기 24m / 일반 75m), 먼 물건은 가까워질 때 프레임당 2개씩 지연 생성
    const pR0 = isLowDev() ? 24 : 75;
    for (const p of st.pickups) {
      const dx = p.x - player.x, dz = p.z - player.z;
      if (dx * dx + dz * dz <= pR0 * pR0) { addPickupVis(p); yield; }
    }
    if ((st.duel || st.range) && window.ISLE_VEH) window.ISLE_VEH.clear(scene);   // 12/24 시험: 섬 다음 결투장 하늘에 섬의 지프가 떠 있던 것
    if (!st.duel && !st.range && window.ISLE_VEH && window.ISLE_VEH.ready) window.ISLE_VEH.build(st, scene, { mobile: LIGHT });   // 지프·오토바이(결투장 제외, 준비됐을 때만)
    if (driveRig) { scene.remove(driveRig.group); disposeFighterMats(driveRig.group); driveRig = null; }
    st.events.length = 0; rangeUi(!!st.range);
    feedEl.innerHTML = "";
    yield "지도 그리는 중…";
    buildMinimapBase();
    yield "그림 준비 중…";
    if (LEAN) { try { getFpRig(); } catch (e) {} yield; yield* warmCode(); }
    setViewModel(null);
    lastHud = {};
    if (st.duel) {
      const dm = S.duelMapOf(st);
      if (st.world.tide) showBanner(`밀물전 · ${dm.name}`, (QS.get("seed") ? `씨앗 ${seed} · ` : "") + "먼저 3라운드 승리 · 물이 낮은 길부터 잠겨요", MOBILE ? 2.5 : 4);
      else showBanner(`결투장 · ${S.MODE_NAME[st.mode]}`, (QS.get("seed") ? `씨앗 ${seed} · ` : "") + `${dm.name} · 먼저 4라운드 승리 · 30초 후 밀물 축소`, MOBILE ? 2.5 : 4);
    } else {
      if (st.range) showBanner("사격장", "탁자에서 총을 바꿔 들고 쏴 보세요 · 징을 쏘면 45초 도전", 5);
      else if (dz) showBanner("에잇섬 · 오늘의 섬", (dz.scored ? `오늘 ${dz.n}번째 도전 · ` : "연습 판(순위에 안 올라가요) · ") + "모두 같은 섬 · 여덟 명 중 마지막 한 사람", 30, "start");
      else showBanner((st.teamMode ? `에잇섬 · ${S.MODE_NAME[st.mode]}` : "에잇섬") + (st.map ? ` · ${MAP_NAME[st.map]}` : "") + (st.rule ? ` · ${S.RULE_NAME[st.rule]}` : ""), (QS.get("seed") ? `씨앗 ${seed} · ` : "") + (st.teamMode ? `${st.fighters.length / st.teamSize}팀 중 마지막 한 팀 · 청록 = 우리 편 · 빛기둥 = 무기` : "여덟 명 중 마지막 한 사람 · 빛기둥 = 무기"), 30, "start");
    }
    duelTickN = 0; duelGoT = 0;
    st.fighters.forEach(f => { f._mate = isMate(f); });
    yield; try { yield* gunWarm(); } catch (e) {}   // 12/21 1인칭 총 재질·내 총 스킨 셰이더도 미리 번역(첫 총 들 때 멈칫 없음)
    if (LEAN) { yield; yield* pickWarmSteps(); }
    warmShaders();
    window.__isleSeed = seed; window.__isleMapShotMs = mapShotMs; window.__isleShotAgain = () => { const c = document.createElement("canvas"); c.width = c.height = 384; const t = performance.now(); islandShot(c.getContext("2d"), st.world, 384); return performance.now() - t; };
  }
  // island-net.js 가 쓰는 최소 연결
  window.__isleCore = {
    preStep() { riSnap(true); },   // 손님: 내 몸·내가 모는 차를 한 단계 계산하기 직전(그림 보간)
    st: () => st, player: () => player, me: () => ME, gfx: () => ({ scene, camera, renderer, sun, hemi }), ready: () => assetsReady, mobile: MOBILE,
    dev: () => ({ mobile: MOBILE, light: LIGHT, lean: LEAN, soft: SOFT_GPU, crashed: BOOT.crashed, lv: Q.lv, cap: !!Q.cap, fps: fpsNow }),   // 12/16 방장 넘기기: 기기 점수(island-net devScore)
    syncPickups: () => { for (const p of st.pickups) if (!p.taken) addPickupVis(p); pickupVis.forEach((m, id) => { const p = st.pickups.find(q => q.id === id); if (!p || p.taken) removePickupVis({ id }); }); },   // 백업으로 되살린 뒤 물건 그림 맞춤
    newMatch: (seed, net) => newMatch(seed, net), startDaily: run => startDaily(run), daily: () => (st && st._daily) || null, prepMap: (m, mp, dm) => ensureMapScripts(m, mp, dm), loadCode: () => loadCode(), cycleLoad: k => cycleLoad(k), setLoad: (k, w) => setLoad(k, w), gunSvg: w => GUN_SVG[w] || "", startPlay: () => startPlay(), banner: (a, b, t) => showBanner(a, b, t),
    rangeOpen: () => rangeOpen(),
    toStart: () => { inMatch = false; started = false; $("hud").classList.add("hidden"); $("touch") && $("touch").classList.add("hidden"); $("result").classList.add("hidden"); document.body.classList.remove("result"); $("start").classList.remove("hidden"); if (document.exitPointerLock) document.exitPointerLock(); },
  };
  function disposeTree(o) {
    if (!o) return;
    const mats = new Set();
    o.traverse(c => {
      if (c.geometry) c.geometry.dispose();
      if (c.material) {
        const arr = Array.isArray(c.material) ? c.material : [c.material];
        for (const m of arr) if (m) mats.add(m);
      }
    });
    mats.forEach(m => {
      for (const k of ["map", "normalMap", "roughnessMap", "aoMap", "alphaMap", "bumpMap"]) {
        const tx = m[k];
        if (tx && (tx.isCanvasTexture || tx.isDataTexture) && !(tx.userData && tx.userData._shared)) {
          try { tx.dispose(); } catch (e) {}
        }
      }
      if (!(m.userData && m.userData._shared)) { try { m.dispose(); } catch (e) {} }
    });
  }
  function disposeFighterMats(g) {
    if (!g) return;
    g.traverse(c => {
      // 12/23 '여러 판 이어 하기': 판마다 병사 몸 기하·뼈 그림·불꽃 그림 사본이 그래픽 메모리에 남아 쌓였음 → 그 병사만 쓰던 것은 같이 지움(같이 쓰는 틀은 둠)
      if (c.geometry && c.geometry.userData && c.geometry.userData._own) c.geometry.dispose();
      if (c.isSkinnedMesh && c.skeleton) c.skeleton.dispose();
      if (c.isSprite && c.material && c.material.userData._ownMap) { if (c.material.map) c.material.map.dispose(); c.material.dispose(); }
      if (!c.isMesh || !c.material) return;
      const ms = Array.isArray(c.material) ? c.material : [c.material];
      for (const m of ms) if (m && m !== _kitMat && m.customProgramCacheKey && String(m.customProgramCacheKey()).replace("nadeSk", "soldierRim").replace("helmV", "soldierRim").includes("soldierRim")) { try { m.dispose(); } catch (e) {} }
    });
  }

  const rigBin = [];
  function emptyRigBin() { for (const g of rigBin.splice(0)) disposeFighterMats(g); }
  function buildScene() {
    scene = new THREE.Scene(); scene.matrixAutoUpdate = false;   // 12/15 약한 폰 CPU: 장면 자체는 안 움직임 → 매 장면 모든 물건(4천 개)을 강제로 다시 계산하던 것을 멈춤(멈춘 섬은 건너뜀)
    // 12/13: 햇빛을 올리고 반구광을 낮춰 그림자 대비(그늘이 검게 뭉개지지 않는 선)
    hemi = new THREE.HemisphereLight("#bcd6e8", "#8f9a78", 1.2);
    scene.add(hemi);
    sun = new THREE.DirectionalLight("#ffd9a8", 3.9);
    sun.castShadow = true;
    const SM = MOBILE ? 1024 : (Q.ultraSh ? 4096 : 2048), SR = MOBILE ? 40 : 60;
    sun.shadow.mapSize.set(SM, SM);
    Object.assign(sun.shadow.camera, { left: -SR, right: SR, top: SR, bottom: -SR, near: 1, far: 400 });
    sun.shadow.bias = -0.0004; sun.shadow.normalBias = 0.04;
    scene.add(sun); scene.add(sun.target);
    const fill = fillL = new THREE.DirectionalLight("#9ec4e6", 0.55); fill.position.set(60, 40, -50); scene.add(fill);
    scene.add(camera);
    // 1인칭 총·손 전용 약한 빛(카메라에 붙음, 1.3m 안만): 조준 때 총 뒷면이 '빛 없는 검은 판'이 되지 않게
    const vmLight = vmLightRef = new THREE.PointLight("#fff1dc", 1.6, 1.3, 1.5); vmLight.position.set(0.15, 0.25, 0.1); camera.add(vmLight);
    try { const env = window.GAME_ASSETS.createEnvironmentMap(renderer); if (env) envMap = env; } catch (e) {}
    try { gunTex(); gunEnv(); } catch (e) {}   // 12/21 총 실사 무늬·총 전용 반사 그림을 미리 받아 둠(첫 총 그릴 때 멈칫 없음)
    try { clothTex(); } catch (e) {}   // 12/22 병사 옷감 무늬도 미리 받아 둠
    initFx();
  }
  let envMap = null;

  // ───────── 사람 모양(봇) ─────────
  function addFighterVis(f) {
    const fv = { f, rig: null, tag: null, gunW: undefined, anim: "idle", deadT: -1, fade: 1, stepT: 0, seeT: 0, visible: false, flashT: 0, idx: f.id };
    if (f.id !== ME) {   // 봇 + (같이 하기) 다른 사람
      const rig = window.GAME_ASSETS.createRiggedSoldierMesh("enemy", "bot");
      if (rig) {
        const outfit = new THREE.Color(OUTFIT[(f.id - 1) % 7]), acc = new THREE.Color(ACCENT[(f.id - 1) % 7]);
        rig.group.traverse(o => {
          if (!o.isMesh) return;
          if (o.geometry && o.geometry.type === "RingGeometry") { o.visible = false; return; }
          const m = o.material; if (!m || !m.color) return;
          // 몸·관절 모두 같은 옷 색 계열로(관절 공이 따로 드러나지 않게), 무광
          if (m.color.getHex() === 0x8d949c || m.color.getHex() === 0xc23a4c) { paintBody(o, outfit, m.color.getHex() === 0xc23a4c, f.id); m.color.set("#ffffff"); m.vertexColors = true; m.emissive && m.emissive.setHex(0x000000); m.roughness = 0.9; m.metalness = 0; m.needsUpdate = true; }
          o.castShadow = true;
        });
        if (rig.iceCage) rig.iceCage.visible = false;
        for (const c of rig.group.children) if (c.isMesh && /Sphere|Capsule/.test(c.geometry.type)) { c.visible = false; c.castShadow = false; }   // 맞음 판정용 상자는 그리지 않음(판정은 시뮬레이션)
        if (!dressSoldier(rig, f.id, teamCol(f), f)) addBotGear(rig, f.id);
        farTone(rig.group, rig.weaponAnchor);
        // 머리 위 작은 색 표시(멀리서도 '사람'으로 읽히게). 팀전이면 팀 색
        const mk = new THREE.Mesh(new THREE.OctahedronGeometry(0.055, 0), new THREE.MeshBasicMaterial({ color: teamCol(f) })); mk.geometry.userData._own = 1;
        mk.scale.y = 1.5; mk.position.y = 2.25; rig.group.add(mk); fv.marker = mk;
        if (rig.muzzleFlash) { rig.muzzleFlash.visible = false; fv.mfS = new THREE.Sprite(farFlashMat()); fv.mfS.visible = false; rig.group.add(fv.mfS); }   // muzzleFlash = 총구 자리표만. 불꽃은 몸 묶음에 바로 붙임(약한 폰은 먼 병사의 총을 숨기므로 총에 붙이면 불꽃도 사라짐)
        // 발밑 접지 그림자 원(약한 기기는 그림자 끔 + 그리기 호출 절감 위해 생략)
        if (!isLowDev()) rig.group.add(contactShadow());
        scene.add(rig.group);
        fv.rig = rig;
      } else {
        const g = new THREE.Group();
        const body = new THREE.Mesh(new THREE.CapsuleGeometry(0.33, 1.1, 4, 8), new THREE.MeshStandardMaterial({ color: OUTFIT[(f.id - 1) % 7] }));
        body.position.y = 0.9; body.castShadow = true; g.add(body);
        scene.add(g);
        fv.rig = { group: g, mixer: null, actions: null, postAnimate() {}, playHit() {}, playDeath() { return false; }, weaponAnchor: new THREE.Group(), muzzleFlash: null };
      }
      const tag = document.createElement("div");
      tag.className = "tag" + (isMate(f) ? " mate" : ""); const ttl = cosOf[f.id] && cosOf[f.id].tag; tag.innerHTML = `<span>${ttl ? `<em style="color:${ttl.col}">${ttl.name}</em>` : ""}${f.name}</span><div class="hp"><i></i></div>`;
      tag.style.display = "none";
      $("tags").appendChild(tag);
      fv.tag = tag; fv.tagName = tag.firstChild; fv.tagHp = tag.querySelector(".hp i"); fv.tagHpBox = tag.querySelector(".hp");
    }
    fighterVis[f.id] = fv;
  }
  let _csGeo = null, _csMat = null, _glintMat = null;
  function contactShadow() {
    if (!_csGeo) {
      _csGeo = new THREE.CircleGeometry(0.55, 20); _csGeo.rotateX(-Math.PI / 2);
      _csMat = new THREE.MeshBasicMaterial({ map: softTex("rgba(0,0,0,0.55)", "rgba(0,0,0,0)"), transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2 });
    }
    const m = new THREE.Mesh(_csGeo, _csMat); m.position.y = 0.03; m.renderOrder = 1; m.raycast = () => {}; return m;
  }
  const BOT_GUN_TPL = new Map();
  function botGunTpl(wid) {   // 무기마다 한 번만 만드는 적 손 총 틀(병합·밀어내기까지 끝난 것)
    if (BOT_GUN_TPL.has(wid)) return BOT_GUN_TPL.get(wid);
    const len = BOT_LEN[wid] || 0.8, wa = new THREE.Group();
    const gm = window.GAME_ASSETS.cloneGunModel(S.WEAPONS[wid].model, len);
    if (gm) { gm.obj.position.set(0, 0.05 - gm.box.max.y, len * (0.5 - 0.36)); gm.obj.traverse(o => { if (o.isMesh) o.castShadow = true; }); wa.add(gm.obj); styleGun(wa, wid, gm); }
    const T = gm ? wa : null; BOT_GUN_TPL.set(wid, T); return T;
  }
  function setBotGun(fv, wid) {
    if (fv.gunW === wid || !fv.rig || !fv.rig.weaponAnchor) return;
    fv.gunW = wid; fv.rig.holdId = wid;
    const wa = fv.rig.weaponAnchor;
    for (const c of wa.children.slice()) if (!c.isSprite) wa.remove(c);
    if (!wid || wid === "fist") return;
    const len = BOT_LEN[wid] || 0.8;
    // 12/15 밤 BK '키즈폰 듀오 렉': 적이 총을 줍거나 바꿀 때마다 총 모양을 처음부터 다시 만들었다(병합·밀어내기, 약한 폰에서 한 번에 0.1초 넘게 멈춤)
    //  → 무기마다 처음 한 번 만든 모양을 틀로 두고 다음부터는 복사(기하·재질 공유, 모양·색은 똑같음)
    const T = botGunTpl(wid);
    if (T) { const c = T.clone(true); while (c.children.length) wa.add(c.children[0]); applyGunFinish(wa, cosOf[fv.f.id] && cosOf[fv.f.id].gun); if (fv.rig.lodFar) gunLod(wa, true); }
    if (fv.rig.muzzleFlash) fv.rig.muzzleFlash.position.z = -len * 0.7;
  }

  // ───────── 총 6종(12/13 BK '기본 = 군복에 맞는 총', 2차: 상자 대신 깎인 단면) ─────────
  // CC0 Quaternius 총(guns.glb)을 바탕으로(권총·기관단총은 코드로만), 옆모습 다각형을 모따기해 밀어낸 부품(ExtrudeGeometry)·원통으로 윤곽을 우리 것으로.
  // 면 밝기는 버텍스 색(윗면 밝게·아랫면 어둡게), 흠집·닳음은 512 캔버스 한 장 공유. 부품은 총마다 재질별로 병합(BufferGeometryUtils).
  // 1인칭: 금속·폴리머·(유리)·모서리 선·가늠쇠 점·빛 + 개머리 1 = 6 이하 / 적 손·바닥: 금속·폴리머·(유리) 3 이하.
  // 1인칭·적 손·바닥 물건 모두 styleGun 하나. ?skin=tide 면 예전 청록·크림(나중에 스킨으로)
  const GUN_SKIN = QS.get("skin") === "tide" ? "tide" : "field";
  const GUN_STEEL = !LIGHT, GUN_DET = !LIGHT;   // 12/21 가까이 볼 때 세부(맨 강철 재질 따로 + 작은 부품): PC 만. 폰·약한 PC 는 삼각형·그리기 그대로
  const GUN_GRIP_FR = { pistol: 0.18, smg: 0.48, rifle: 0.5, carbine: 0.4, shotgun: 0.12, sniper: 0.34, revolver: 0.2, battle: 0.36, marksman: 0.34, lmg: 0.36, autopistol: 0.18, twin: 0.18, bow: 0.2, oar: 0.2 };
  const GUN_POLY = { pistol: "olive", smg: "olive", rifle: "sand", carbine: "olive", shotgun: "sand", sniper: "olive", revolver: "sand", battle: "olive", marksman: "sand", lmg: "olive", autopistol: "sand", twin: "sand", bow: "sand", oar: "sand" };
  const VM_LEN = { pistol: 0.25, smg: 0.46, rifle: 0.78, carbine: 0.72, shotgun: 0.8, sniper: 1.12, revolver: 0.3, battle: 0.86, marksman: 1.12, lmg: 0.86, autopistol: 0.25, twin: 0.25, bow: 0.25, oar: 0.25 };
  const CODE_ONLY = { pistol: 1, smg: 1, revolver: 1, marksman: 1, lmg: 1, autopistol: 1, twin: 1, bow: 1, oar: 1 };   // 바탕 모델 없이 코드 부품만
  const GUN_WOODY = { rifle: 1, shotgun: 1, revolver: 1, twin: 1, bow: 1, oar: 1 };
  // 12/26 새 총 넷: 1인칭 좌표(m, z 앞 = -)로 한 번만 그리고, 손에 든 적·바닥 물건은 같은 모양을 통째로 줄여 씀. [총구 z, 뒤끝 z, 윗면 y]
  // 12/27 감독관: 긴 총 다섯은 3인칭·바닥·꾸미기 그림에서 바탕 모델과 덧붙인 부품이 따로 놀았음(떠 있는 탄창, 조준경 둘, 손잡이 둘) → 1인칭에서 깎은 모양을 그대로 줄여 씀.
  // e: [총구 z, 뒤끝 z, 윗면 y] = 통째로 옮길 때 기준, b: 1인칭 상자 [z0, z1, top, bot, 폭](비율로 그리는 부품이 1인칭과 같게)
  const SAME_GUN = {
    rifle: { e: [-0.524, 0.303, 0.0635], b: [-0.48, 0.3, 0.07, -0.159, 0.0461] }, carbine: { e: [-0.468, 0.3, 0.0635], b: [-0.42, 0.3, 0.07, -0.3085, 0.0596] },
    shotgun: { e: [-0.65, 0.194, 0.072], b: [-0.624, 0.176, 0.07, -0.103, 0.0441] }, battle: { e: [-0.565, 0.315, 0.072], b: [-0.56, 0.3, 0.07, -0.184, 0.0311] }, sniper: { e: [-0.88, 0.303, 0.05], b: [-0.82, 0.3, 0.07, -0.1683, 0.0812] },
  };
  const NEW_GUN = { marksman: [-0.745, 0.303, 0.0965], lmg: [-0.665, 0.303, 0.098], autopistol: [-0.2, 0.108, 0.0755], twin: [-0.345, 0.125, 0.069], bow: [-0.6, 0.06, 0], oar: [-1.2, 0.25, 0.03] };   // 12/21 나무 부품을 쓰는 총(파도: 총열 덮개·개머리, 바위깨기: 펌프·개머리, 소라: 손잡이 판)
  const TONE = { dark: "#2a2d2f", mid: "#3f4347", top: "#585d61", pin: "#9a9fa3", hole: "#0b0c0d", olive: "#4f5440", olive2: "#41452f", sand: "#6e6650", sand2: "#5a5342", poly: "#2b2d2f", poly2: "#222426", glass: "#1f4448", steel: "#74787b", blued: "#34373b", worn: "#8e9295", woodT: "#c9c5c0", woodF: "#4d382c" };
  let GM = null;
  function wearTex(draw, rep, size = 64) {
    const c = document.createElement("canvas"); c.width = c.height = size; const g = c.getContext("2d"); draw(g, size);
    const t = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function heightToNormTex(cv, str = 1.6, rep = 1) {
    const w = cv.width, h = cv.height, src = cv.getContext("2d").getImageData(0, 0, w, h).data;
    const out = document.createElement("canvas"); out.width = w; out.height = h;
    const g = out.getContext("2d"), img = g.createImageData(w, h), d = img.data;
    const at = (x, y) => src[(((y + h) % h) * w + ((x + w) % w)) * 4] / 255;
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
      const dx = (at(x + 1, y) - at(x - 1, y)) * str, dy = (at(x, y + 1) - at(x, y - 1)) * str;
      const il = 1 / Math.hypot(dx, dy, 1), i = (y * w + x) * 4;
      d[i] = ((-dx * il) * 0.5 + 0.5) * 255; d[i + 1] = ((-dy * il) * 0.5 + 0.5) * 255; d[i + 2] = (il * 0.5 + 0.5) * 255; d[i + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    const t = new THREE.CanvasTexture(out); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.repeat.set(rep, rep); return t;
  }
  function smoothCreaseNormals(geo, deg = 38) {
    const pa = geo.attributes.position; if (!pa) return;
    if (!geo.attributes.normal) geo.computeVertexNormals();
    const na = geo.attributes.normal, n = pa.count, cosMin = Math.cos(deg * Math.PI / 180);
    const buckets = new Map(), key = i => ((pa.getX(i) * 500) | 0) + "," + ((pa.getY(i) * 500) | 0) + "," + ((pa.getZ(i) * 500) | 0);
    for (let i = 0; i < n; i++) { const k = key(i); let b = buckets.get(k); if (!b) { b = []; buckets.set(k, b); } b.push(i); }
    const out = new Float32Array(n * 3);
    for (const b of buckets.values()) {
      for (let a = 0; a < b.length; a++) {
        const i = b[a], nx = na.getX(i), ny = na.getY(i), nz = na.getZ(i);
        let sx = 0, sy = 0, sz = 0;
        for (let j = 0; j < b.length; j++) {
          const k = b[j], kx = na.getX(k), ky = na.getY(k), kz = na.getZ(k);
          if (nx * kx + ny * ky + nz * kz >= cosMin) { sx += kx; sy += ky; sz += kz; }
        }
        const il = 1 / (Math.hypot(sx, sy, sz) || 1);
        out[i * 3] = sx * il; out[i * 3 + 1] = sy * il; out[i * 3 + 2] = sz * il;
      }
    }
    geo.setAttribute("normal", new THREE.BufferAttribute(out, 3));
  }
  // ───────── 12/21 총 실사 재질(BK '1번과 2번'): 진짜 겉면 무늬 + 모서리 닳음 + 틈새 때 + 손때 + 총 전용 주변 반사 ─────────
  // 무늬 3장(tex/gun_*_512.jpg, Poly Haven CC0 — 출처는 tex/LICENSE.md): 금속 = 긁힘 울퉁불퉁(빨강·초록) + 거칠기(파랑), 폴리머 = 잔 알갱이, 나무 = 색.
  // 총 모델엔 쓸 만한 UV 가 없어 총 안 좌표로 세 방향에서 입힘(트라이플래너). 폰·약한 PC(LIGHT)는 가장 센 방향 한 번만 읽고 울퉁불퉁은 생략.
  // 1인칭 총(GN_FP)만: 모서리까지 거리(aEd)·둥근 법선+틈새 가림(aNsO) 속성으로 모따기처럼 둥근 빛 + 날 선 모서리 닳음 + 틈새 때. 삼각형 +0.
  const GUN_TEX_V = "20261221";
  let GTX = null;
  function gunTex() {
    if (GTX) return GTX;
    const small = !!(Q.oldGpu || (MOBILE && Q.lv >= 4));   // 가장 낮은 단계: 256 으로 줄여 올림
    const ph = (r, g, b) => { const t = new THREE.DataTexture(new Uint8Array([r, g, b, 255]), 1, 1); t.needsUpdate = true; return t; };
    const mk = (name, srgb, p) => {
      const U = { value: p };
      const img = new Image();
      img.onload = () => {
        let src = img;
        if (small) { const c = document.createElement("canvas"); c.width = c.height = 256; c.getContext("2d").drawImage(img, 0, 0, 256, 256); src = c; }
        const t = new THREE.Texture(src); t.wrapS = t.wrapT = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace;
        t.anisotropy = LIGHT || !renderer ? 1 : Math.min(4, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
        if (renderer && renderer.initTexture) { try { renderer.initTexture(t); } catch (e) {} }   // 받자마자 올려 둠(첫 총 그릴 때 멈칫 없음)
        U.value = t;
      };
      img.src = "tex/gun_" + name + "_512.jpg?v=" + GUN_TEX_V;
      return U;
    };
    const wp = ph(96, 60, 40); wp.colorSpace = THREE.SRGBColorSpace;
    GTX = { metal: mk("metal", false, ph(128, 128, 128)), poly: mk("poly", false, ph(128, 128, 128)), wood: mk("wood", true, wp) };
    return GTX;
  }
  // 총 전용 주변 반사: 섬 낮 풍경(옅은 하늘·해·바다 띠·야자 그림자·모래땅)을 작은 그림으로 그려 PMREM. 금속 닳은 모서리·강철에 '어딘가를 비추는' 빛이 생김
  let gunEnvTex = null;
  function gunEnv() {
    if (gunEnvTex || !renderer || typeof THREE.PMREMGenerator !== "function") return gunEnvTex;
    try {
      const w = 256, h = 128, c = document.createElement("canvas"); c.width = w; c.height = h; const g = c.getContext("2d");
      const sky = g.createLinearGradient(0, 0, 0, h * 0.5); sky.addColorStop(0, "#6f9cc4"); sky.addColorStop(0.55, "#a9c8de"); sky.addColorStop(0.9, "#e6eef0"); sky.addColorStop(1, "#f6f3ea");
      g.fillStyle = sky; g.fillRect(0, 0, w, h * 0.5);
      const gnd = g.createLinearGradient(0, h * 0.5, 0, h); gnd.addColorStop(0, "#8f8a6c"); gnd.addColorStop(0.25, "#7c7354"); gnd.addColorStop(1, "#4a4534");
      g.fillStyle = gnd; g.fillRect(0, h * 0.5, w, h * 0.5);
      g.fillStyle = "#4f8f95"; g.fillRect(w * 0.52, h * 0.5 - 1, w * 0.4, 5);   // 바다 띠(한쪽 수평선)
      g.fillStyle = "#d9cfae"; g.fillRect(w * 0.5, h * 0.5 + 4, w * 0.44, 4);    // 모래톱
      // 구름 몇 점
      for (let i = 0; i < 9; i++) { const x = (i * 71 + 13) % w, y = 10 + (i * 37) % 34, r = 9 + (i * 5) % 9; const cg = g.createRadialGradient(x, y, 1, x, y, r); cg.addColorStop(0, "rgba(255,255,255,0.75)"); cg.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = cg; g.fillRect(x - r, y - r, r * 2, r * 2); }
      // 야자·덤불 그림자(수평선 위로 솟은 어두운 덩이: 총을 돌리면 금속 위로 밝고 어두운 띠가 지나감)
      for (let i = 0; i < 16; i++) { const x = (i * 53 + 7) % w, ht = 8 + (i * 29) % 22, wd = 3 + (i * 7) % 4; if (x > w * 0.55 && x < w * 0.9 && i % 3) continue; g.fillStyle = "rgba(38,58,36,0.85)"; g.fillRect(x, h * 0.5 - ht, wd, ht); g.beginPath(); g.arc(x + wd / 2, h * 0.5 - ht, 5 + (i % 3) * 2, 0, 7); g.fill(); }
      g.fillStyle = "rgba(52,70,44,0.9)"; g.fillRect(0, h * 0.5 - 3, w * 0.5, 4);
      // 해 + 달무리
      const sx = w * 0.3, sy = h * 0.2, sg = g.createRadialGradient(sx, sy, 1, sx, sy, 30); sg.addColorStop(0, "rgba(255,250,235,1)"); sg.addColorStop(0.12, "rgba(255,244,214,0.95)"); sg.addColorStop(0.4, "rgba(255,236,200,0.3)"); sg.addColorStop(1, "rgba(255,236,200,0)");
      g.fillStyle = sg; g.fillRect(sx - 30, sy - 30, 60, 60);
      const t = new THREE.CanvasTexture(c); t.mapping = THREE.EquirectangularReflectionMapping; t.colorSpace = THREE.SRGBColorSpace;
      const pm = new THREE.PMREMGenerator(renderer); gunEnvTex = pm.fromEquirectangular(t).texture; pm.dispose(); t.dispose();
    } catch (e) { gunEnvTex = null; }
    return gunEnvTex;
  }
  const GN_VS_PARS = "varying vec3 vGnP; varying vec3 vGnN;\n#ifdef GN_FP\nattribute vec3 aEd; attribute vec4 aNsO; varying vec3 vGnE; varying vec4 vGnS;\n#endif\n";
  // 12/22 uGnF: 내 총구 불빛이 켜진 한두 장 동안 1. 코앞 불빛이 긁힘 무늬에 부딪혀 금가루처럼 반짝이던 것을 막음(그 순간만 무늬 요철을 끄고 거칠게)
  const GN_FLASH = { value: 0 };
  const GN_FS_PARS = `uniform sampler2D uGnT; uniform float uGnF; uniform vec4 uGnK; uniform vec4 uGnW; uniform vec4 uGnM; uniform mat3 normalMatrix;
#ifdef GN_WOOD
uniform sampler2D uGnA;
#endif
varying vec3 vGnP; varying vec3 vGnN;
#ifdef GN_FP
varying vec3 vGnE; varying vec4 vGnS;
#endif
vec3 gnT = vec3(0.0, 0.0, 0.5); vec3 gnO = vec3(0.0); vec3 gnC = vec3(1.0); float gnE = 0.0; float gnD = 0.0; float gnH = 0.0; float gnDe = 1.0;
float gnH3(vec3 p) { p = fract(p * 0.3183099 + 0.1); p *= 17.0; return fract(p.x * p.y * p.z * (p.x + p.y + p.z)); }
float gnN3(vec3 x) { vec3 i = floor(x), f = fract(x); f = f * f * (3.0 - 2.0 * f);
  return mix(mix(mix(gnH3(i), gnH3(i + vec3(1, 0, 0)), f.x), mix(gnH3(i + vec3(0, 1, 0)), gnH3(i + vec3(1, 1, 0)), f.x), f.y),
             mix(mix(gnH3(i + vec3(0, 0, 1)), gnH3(i + vec3(1, 0, 1)), f.x), mix(gnH3(i + vec3(0, 1, 1)), gnH3(i + vec3(1, 1, 1)), f.x), f.y), f.z); }
void gnSample() {
  vec3 an = abs(normalize(vGnN)); vec3 p = vGnP * uGnK.x;
#ifdef GN_LITE
  vec3 dx = dFdx(p), dy = dFdy(p); vec2 uv, ux, uy;
  if (an.x > an.y && an.x > an.z) { uv = p.zy; ux = dx.zy; uy = dy.zy; } else if (an.y > an.z) { uv = p.zx; ux = dx.zx; uy = dy.zx; } else { uv = p.xy; ux = dx.xy; uy = dy.xy; }
  gnT = textureGrad(uGnT, uv, ux, uy).rgb;
  #ifdef GN_WOOD
  gnC = textureGrad(uGnA, uv * uGnM.x, ux * uGnM.x, uy * uGnM.x).rgb;
  #endif
#else
  vec3 w = an * an; w = w * w * w; w /= (w.x + w.y + w.z);
  vec3 tx = texture2D(uGnT, p.zy).rgb, ty = texture2D(uGnT, p.zx).rgb, tz = texture2D(uGnT, p.xy).rgb;
  gnT.z = tx.b * w.x + ty.b * w.y + tz.b * w.z;
  vec2 a = tx.rg * 2.0 - 1.0, b = ty.rg * 2.0 - 1.0, c = tz.rg * 2.0 - 1.0;
  gnO = vec3(0.0, a.y, a.x) * w.x + vec3(b.y, 0.0, b.x) * w.y + vec3(c.x, c.y, 0.0) * w.z;
  #ifdef GN_WOOD
  vec3 q = p * uGnM.x; gnC = texture2D(uGnA, q.zy).rgb * w.x + texture2D(uGnA, q.zx).rgb * w.y + texture2D(uGnA, q.xy).rgb * w.z;
  #endif
#endif
#ifdef GN_FP
  gnDe = min(vGnE.x, min(vGnE.y, vGnE.z));
  float fw = fwidth(gnDe) * 1.25;
  float n1 = gnN3(vGnP * 96.0), n2 = gnN3(vGnP * 21.0 + 7.3);
  float n3 = gnN3(vGnP * 46.0 + 1.7);
  float ww = uGnW.w * (0.12 + 1.9 * n1 * n1 * n3 + 1.4 * n2 * n2 * n2);
  float wv = max(ww, fw);
  gnE = (1.0 - smoothstep(wv * 0.25, wv, gnDe)) * min(1.0, ww / wv + 0.15);
  gnE *= 0.1 + 0.9 * smoothstep(0.34, 0.66, n2 * 0.6 + n3 * 0.4 + (gnT.z - 0.5) * 0.6);
#ifdef GN_FP
  gnE *= 0.42;
#endif
  gnD = clamp(vGnS.w * (0.5 + 0.8 * n2), 0.0, 1.0) * uGnM.w;
  gnH = smoothstep(0.52, 0.8, gnN3(vGnP * 9.0 + 3.1) * 0.75 + n2 * 0.25) * uGnM.z;
#endif
}
vec3 gnAlbedo(vec3 c) {
#ifdef GN_WOOD
  c *= gnC * 1.55;
  c = mix(c, c * 1.55 + vec3(0.030, 0.021, 0.012), gnE * 0.55);
  c *= 1.0 - 0.10 * gnH;
#else
  c *= 1.0 + (gnT.z - 0.5) * uGnK.w;
  float sc = smoothstep(0.7, 0.98, gnT.z) * uGnM.y;   // 굵은 긁힘 자국(금속: 속 쇠가 살짝 드러남)
#ifdef GN_METAL
  c = mix(c, uGnW.rgb, clamp(gnE * 0.82 + sc * 0.22, 0.0, 1.0));
#else
  c = mix(c, c * 1.7 + vec3(0.035), gnE * 0.6);   // 폴리머: 닳은 모서리는 같은 색이 조금 밝아질 뿐(하얀 테처럼 보이지 않게)
#endif
  c *= 1.0 - 0.07 * gnH;
#endif
  c = mix(c, vec3(0.085, 0.072, 0.055), gnD * 0.42);   // 틈새 때(마른 흙먼지·기름때)
  return c;
}
`;
  // 총 재질에 위 셰이더를 끼움. kind: metal|steel|poly|wood, fp: 1인칭 전용 속성 사용
  function gunFx(m, kind, fp) {
    const T = gunTex(), lite = !!(LIGHT && renderer && renderer.capabilities.isWebGL2);
    const metalK = kind === "metal" || kind === "steel", wood = kind === "wood";
    const U = m.gnU = {
      uGnT: metalK ? T.metal : T.poly,
      // x 무늬 촘촘함(1/m) · y 울퉁불퉁 세기 · z 거칠기 흔들림 · w 색 흔들림
      uGnK: { value: new THREE.Vector4(metalK ? 5.2 : 9.5, lite ? 0 : metalK ? 0.5 : wood ? 0.22 : 0.5, metalK ? 0.4 : 0.4, metalK ? 0.28 : 0.26) },
      // 닳은 색 + 닳는 띠 너비(m)
      uGnW: { value: new THREE.Vector4(0.33, 0.34, 0.345, metalK ? 0.0021 : 0.0016) },
      // x 나무 무늬 배율 · y 굵은 긁힘(금속 1) · z 손때 · w 틈새 때
      uGnM: { value: new THREE.Vector4(0.8, metalK ? 1 : 0, kind === "poly" ? 1 : wood ? 0.8 : 0.35, 1) },
    };
    U.uGnF = GN_FLASH;
    if (wood) U.uGnA = T.wood;
    if (kind === "steel") U.uGnW.value.set(0.56, 0.57, 0.575, 0.0022);
    if (!metalK) U.uGnW.value.set(0.30, 0.30, 0.28, 0.0018);
    // 12/22 1인칭: 닳은 모서리가 하얀 테(철사 그림)처럼 보여 띠를 반으로·속 쇠를 어둡게·굵은 긁힘을 약하게(세기는 셰이더 GN_FP 에서 0.42배)
    if (fp) { U.uGnW.value.multiplyScalar(kind === "steel" ? 0.7 : 0.85); U.uGnW.value.w = metalK ? 0.0012 : 0.001; if (metalK) { U.uGnM.value.y = 0.3; if (!lite) U.uGnK.value.y = 0.22; } }
    const defs = (fp ? "#define GN_FP\n" : "") + (lite ? "#define GN_LITE\n" : "") + (wood ? "#define GN_WOOD\n" : "") + (metalK ? "#define GN_METAL\n" : "");
    m.gnHook = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = defs + GN_VS_PARS + sh.vertexShader
        .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvGnN = objectNormal;")
        .replace("#include <begin_vertex>", "#include <begin_vertex>\nvGnP = position;\n#ifdef GN_FP\nvGnE = aEd; vGnS = vec4(normalMatrix * aNsO.xyz, aNsO.w);\n#endif");
      sh.fragmentShader = defs + GN_FS_PARS + sh.fragmentShader
        .replace("#include <color_fragment>", "#include <color_fragment>\ngnSample(); diffuseColor.rgb = gnAlbedo(diffuseColor.rgb);")
        .replace("#include <metalnessmap_fragment>", `#include <metalnessmap_fragment>
roughnessFactor = clamp(roughnessFactor * (1.0 + (gnT.z - 0.5) * uGnK.z), 0.1, 1.0);
#ifdef GN_WOOD
roughnessFactor = clamp(roughnessFactor * (1.12 - 0.5 * dot(gnC, vec3(0.5, 0.35, 0.15))), 0.2, 1.0);
#endif
#ifdef GN_METAL
{ float sc2 = smoothstep(0.7, 0.98, gnT.z); float ek = clamp(gnE + sc2 * 0.25 * uGnM.y, 0.0, 1.0) * (1.0 - 0.9 * uGnF); metalnessFactor = mix(metalnessFactor, 1.0, ek * 0.92); roughnessFactor = mix(roughnessFactor, 0.36, ek * 0.8); }
#else
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.6, gnE * 0.8);
#endif
roughnessFactor = mix(roughnessFactor, roughnessFactor * 0.62, gnH);
roughnessFactor = mix(roughnessFactor, 0.96, gnD * 0.8); metalnessFactor *= 1.0 - gnD * 0.7;
roughnessFactor = mix(roughnessFactor, max(roughnessFactor, 0.84), uGnF);`)
        .replace("#include <normal_fragment_maps>", `#include <normal_fragment_maps>
#ifdef GN_FP
{ float bk = 1.0 - smoothstep(0.0004, 0.0019, gnDe); vec3 ns = vGnS.xyz; float nl = dot(ns, ns); if (nl > 0.0001) normal = normalize(mix(normal, ns * inversesqrt(nl), bk * 0.88)); }
#endif
#ifndef GN_LITE
normal = normalize(normal + (normalMatrix * gnO) * uGnK.y * (1.0 - uGnF));
#endif`)
        .replace("#include <lights_fragment_end>", `#include <lights_fragment_end>
{ vec3 ds = reflectedLight.directSpecular; float hi = max(ds.r, max(ds.g, ds.b)); reflectedLight.directSpecular = ds / (1.0 + hi * 1.6); }   // 12/23: 해를 볼 때 총 윗면(1인칭)·적 총이 금빛으로 번쩍이던 것 → 센 반사만 눌러 줌`);
    };
    m.onBeforeCompile = m.gnHook; m.gnKey = "gunFxV3" + defs;
    m.customProgramCacheKey = () => m.gnKey;
    return m;
  }
  // 1인칭 총 병합 기하에 모서리 거리(aEd)·둥근 법선+틈새 가림(aNsO)을 구워 넣음. occ(가림 상자들)는 같은 총의 모든 부품 상자
  const _gnBig = 1.0;
  function gunFpAttrs(geo, wrArr, partOf, occ) {
    const P = geo.attributes.position, Nn = geo.attributes.normal, n = P.count, T = (n / 3) | 0;
    const pa = P.array, na = Nn.array;
    // 1) 같은 자리 꼭짓점 묶기(0.1mm)
    const vid = new Int32Array(n), idOf = new Map(); let nv = 0;
    for (let i = 0; i < n; i++) {
      const k = (Math.round(pa[i * 3] * 10000) + 20000) * 1600000000 + (Math.round(pa[i * 3 + 1] * 10000) + 20000) * 40000 + (Math.round(pa[i * 3 + 2] * 10000) + 20000);
      let v = idOf.get(k); if (v === undefined) { v = nv++; idOf.set(k, v); } vid[i] = v;
    }
    // 2) 면 법선·넓이·꼭짓점 각
    const fn = new Float32Array(T * 3), ar = new Float32Array(T), ang = new Float32Array(n);
    for (let t = 0; t < T; t++) {
      const i = t * 9, ax = pa[i], ay = pa[i + 1], az = pa[i + 2], bx = pa[i + 3], by = pa[i + 4], bz = pa[i + 5], cx = pa[i + 6], cy = pa[i + 7], cz = pa[i + 8];
      const ux = bx - ax, uy = by - ay, uz = bz - az, vx = cx - ax, vy = cy - ay, vz = cz - az;
      let nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx; const l = Math.hypot(nx, ny, nz);
      ar[t] = l * 0.5; if (l > 1e-12) { nx /= l; ny /= l; nz /= l; } fn[t * 3] = nx; fn[t * 3 + 1] = ny; fn[t * 3 + 2] = nz;
      const wx = cx - bx, wy = cy - by, wz = cz - bz, lu = Math.hypot(ux, uy, uz) || 1, lv = Math.hypot(vx, vy, vz) || 1, lw = Math.hypot(wx, wy, wz) || 1;
      ang[t * 3] = Math.acos(Math.max(-1, Math.min(1, (ux * vx + uy * vy + uz * vz) / (lu * lv))));
      ang[t * 3 + 1] = Math.acos(Math.max(-1, Math.min(1, -(ux * wx + uy * wy + uz * wz) / (lu * lw))));
      ang[t * 3 + 2] = Math.acos(Math.max(-1, Math.min(1, (vx * wx + vy * wy + vz * wz) / (lv * lw))));
    }
    // 3) 모서리 이웃 찾기: 모서리 e 는 꼭짓점 e 의 맞은편(e+1, e+2)
    const ed = new Float32Array(n * 3).fill(_gnBig), eMap = new Map();
    const C40 = Math.cos(38 * Math.PI / 180), C70 = Math.cos(72 * Math.PI / 180);
    const mark = (t, e, s) => {   // 삼각형 t 의 모서리 e 가 닳는 모서리(세기 s)
      const i0 = t * 3 + e, i1 = t * 3 + (e + 1) % 3, i2 = t * 3 + (e + 2) % 3;
      const ex = pa[i2 * 3] - pa[i1 * 3], ey = pa[i2 * 3 + 1] - pa[i1 * 3 + 1], ez = pa[i2 * 3 + 2] - pa[i1 * 3 + 2], el = Math.hypot(ex, ey, ez);
      if (el < 1e-7) return;
      const h = Math.min(_gnBig, 2 * ar[t] / el / s);
      ed[i0 * 3 + e] = h; ed[i1 * 3 + e] = 0; ed[i2 * 3 + e] = 0;
    };
    for (let t = 0; t < T; t++) for (let e = 0; e < 3; e++) {
      const a = vid[t * 3 + (e + 1) % 3], b = vid[t * 3 + (e + 2) % 3]; if (a === b) continue;
      const k = a < b ? a * nv + b : b * nv + a, te = t * 3 + e, o = eMap.get(k);
      if (o === undefined) { eMap.set(k, te); continue; }
      if (o < 0) continue;   // 셋 이상 만나는 모서리는 건너뜀
      eMap.set(k, -1);
      const t2 = (o / 3) | 0, e2 = o % 3;
      const w1 = wrArr ? wrArr[t * 3] > 0.5 : false, w2 = wrArr ? wrArr[t2 * 3] > 0.5 : false;
      if (w1 !== w2) { mark(w1 ? t2 : t, w1 ? e2 : e, 1); continue; }   // 모따기 면과 닿은 큰 면: 그 모서리부터 닳음이 번짐
      if (w1) continue;
      const d = fn[t * 3] * fn[t2 * 3] + fn[t * 3 + 1] * fn[t2 * 3 + 1] + fn[t * 3 + 2] * fn[t2 * 3 + 2];
      if (d > C40) continue;
      // 볼록한지: t2 의 맞은편 꼭짓점이 t 면 뒤쪽에 있으면 볼록
      const io = t2 * 3 + e2, ie = t * 3 + (e + 1) % 3;
      const side = fn[t * 3] * (pa[io * 3] - pa[ie * 3]) + fn[t * 3 + 1] * (pa[io * 3 + 1] - pa[ie * 3 + 1]) + fn[t * 3 + 2] * (pa[io * 3 + 2] - pa[ie * 3 + 2]);
      if (side > -1e-6) continue;
      // 이미 매끈하게 이어진 법선(원통 옆면 등)은 날 선 모서리가 아님
      const ja = t * 3 + (e + 1) % 3; let jb = -1; for (let q = 0; q < 3; q++) if (vid[t2 * 3 + q] === vid[ja]) jb = t2 * 3 + q;
      if (jb >= 0 && na[ja * 3] * na[jb * 3] + na[ja * 3 + 1] * na[jb * 3 + 1] + na[ja * 3 + 2] * na[jb * 3 + 2] > 0.985) continue;
      const s = Math.max(0.25, Math.min(1, (C40 - d) / (C40 - C70)));
      mark(t, e, s); mark(t2, e2, s);
    }
    if (wrArr) for (let i = 0; i < n; i++) if (wrArr[i] > 0.5) { ed[i * 3] = 0.0005; ed[i * 3 + 1] = 0.0005; ed[i * 3 + 2] = 0.0005; }   // 모따기 면: 0.5mm 안쪽으로 쳐서 닳음이 군데군데 끊김
    // 4) 둥근 법선(같은 자리 면 법선의 각 가중 평균, 등 돌린 면 제외)
    const head = new Int32Array(nv).fill(-1), next = new Int32Array(n);
    for (let i = 0; i < n; i++) { next[i] = head[vid[i]]; head[vid[i]] = i; }
    const ns = new Float32Array(n * 4);
    for (let i = 0; i < n; i++) {
      const t = (i / 3) | 0, fx = fn[t * 3], fy = fn[t * 3 + 1], fz = fn[t * 3 + 2]; let sx = 0, sy = 0, sz = 0;
      for (let j = head[vid[i]]; j >= 0; j = next[j]) { const u = (j / 3) | 0, gx = fn[u * 3], gy = fn[u * 3 + 1], gz = fn[u * 3 + 2]; if (fx * gx + fy * gy + fz * gz > -0.25) { const w = ang[j]; sx += gx * w; sy += gy * w; sz += gz * w; } }
      const l = Math.hypot(sx, sy, sz);
      if (l > 1e-9) { ns[i * 4] = sx / l; ns[i * 4 + 1] = sy / l; ns[i * 4 + 2] = sz / l; } else { ns[i * 4] = fx; ns[i * 4 + 1] = fy; ns[i * 4 + 2] = fz; }
    }
    // 5) 틈새 가림: 꼭짓점에서 면 밖으로 3mm·8mm 나간 점이 다른 부품 상자 안이면 그늘진 틈
    if (occ && occ.length && partOf) {
      let z0 = Infinity, z1 = -Infinity; for (const b of occ) { if (b[2] < z0) z0 = b[2]; if (b[5] > z1) z1 = b[5]; }
      const NB = 48, bw = (z1 - z0) / NB || 1, bins = []; for (let i = 0; i < NB; i++) bins.push([]);
      for (const b of occ) { const a = Math.max(0, Math.floor((b[2] - z0) / bw)), c = Math.min(NB - 1, Math.floor((b[5] - z0) / bw)); for (let i = a; i <= c; i++) bins[i].push(b); }
      const inside = (x, y, z, self) => { const bi = Math.floor((z - z0) / bw); if (bi < 0 || bi >= NB) return 0; const L = bins[bi]; for (let q = 0; q < L.length; q++) { const b = L[q]; if (b[6] !== self && x > b[0] && x < b[3] && y > b[1] && y < b[4] && z > b[2] && z < b[5]) return 1; } return 0; };
      for (let i = 0; i < n; i++) {
        const x = pa[i * 3], y = pa[i * 3 + 1], z = pa[i * 3 + 2], nx = na[i * 3], ny = na[i * 3 + 1], nz = na[i * 3 + 2], self = partOf[i];
        ns[i * 4 + 3] = 0.6 * inside(x + nx * 0.003, y + ny * 0.003, z + nz * 0.003, self) + 0.4 * inside(x + nx * 0.008, y + ny * 0.008, z + nz * 0.008, self);
      }
      for (let t = 0; t < T; t++) {   // 큰 삼각형은 약하게(꼭짓점 하나의 그늘이 큰 면 전체로 번지지 않게)
        const i = t * 9, l = Math.max(Math.hypot(pa[i + 3] - pa[i], pa[i + 4] - pa[i + 1], pa[i + 5] - pa[i + 2]), Math.hypot(pa[i + 6] - pa[i], pa[i + 7] - pa[i + 1], pa[i + 8] - pa[i + 2]), Math.hypot(pa[i + 6] - pa[i + 3], pa[i + 7] - pa[i + 4], pa[i + 8] - pa[i + 5]));
        if (l > 0.03) { const k = Math.max(0.12, 0.03 / l); ns[t * 12 + 3] *= k; ns[t * 12 + 7] *= k; ns[t * 12 + 11] *= k; }
      }
    }
    geo.setAttribute("aEd", new THREE.BufferAttribute(ed, 3));
    geo.setAttribute("aNsO", new THREE.BufferAttribute(ns, 4));
  }
  function gunMats() {
    if (GM) return GM;
    // 흠집·닳음(512 한 장): 밝은 바탕 + 옅은 얼룩 + 가는 긁힘
    const wear = wearTex((g, n) => {   // 12/24: 이름이 같은 함수가 뒤에 또 있어 흠집이 통째로 안 나오던 것. 바탕 밝기는 그동안 보이던 값(#666) 그대로
      g.fillStyle = "#666"; g.fillRect(0, 0, n, n);
      for (let i = 0; i < 260; i++) { g.fillStyle = `rgba(0,0,0,${0.008 + Math.random() * 0.018})`; const r = 6 + Math.random() * 30; g.beginPath(); g.arc(Math.random() * n, Math.random() * n, r, 0, 7); g.fill(); }
      g.lineCap = "round";
      for (let i = 0; i < 160; i++) { g.strokeStyle = `rgba(255,255,255,${0.06 + Math.random() * 0.12})`; g.lineWidth = 0.6 + Math.random(); const x = Math.random() * n, y = Math.random() * n, a = Math.random() * 6.3, l = 4 + Math.random() * 22; g.beginPath(); g.moveTo(x, y); g.lineTo(x + Math.cos(a) * l, y + Math.sin(a) * l); g.stroke(); }
      for (let i = 0; i < 1500; i++) { g.fillStyle = `rgba(${Math.random() < 0.5 ? "0,0,0" : "255,255,255"},0.035)`; g.fillRect(Math.random() * n, Math.random() * n, 2, 2); }
    }, 3, 512);
    // 12/19 브러시드 금속 미세 결 + 폴리머 손잡이 널링(거울 조각 반사 방지·질감 강화)
    const bC = document.createElement("canvas"); bC.width = bC.height = 256;
    const bg = bC.getContext("2d"); bg.fillStyle = "#808080"; bg.fillRect(0, 0, 256, 256);
    for (let y = 0; y < 256; y++) { const v = 114 + ((Math.sin(y * 1.7) * 0.5 + 0.5) * 28) | 0; bg.fillStyle = `rgb(${v},${v},${v})`; bg.fillRect(0, y, 256, 1); }
    for (let i = 0; i < 420; i++) { const v = i % 2 ? 156 : 100; bg.fillStyle = `rgba(${v},${v},${v},0.32)`; bg.fillRect((i * 53) % 256, (i * 37) % 256, 28, 1); }
    const brushN = heightToNormTex(bC, 0.9, 4);
    const brushR = new THREE.CanvasTexture(bC); brushR.wrapS = brushR.wrapT = THREE.RepeatWrapping; brushR.repeat.set(4, 4);
    const gC = document.createElement("canvas"); gC.width = gC.height = 128;
    const gg = gC.getContext("2d"); gg.fillStyle = "#808080"; gg.fillRect(0, 0, 128, 128);
    gg.strokeStyle = "#b8b8b8"; gg.lineWidth = 1.6;
    for (let i = -128; i < 256; i += 8) { gg.beginPath(); gg.moveTo(i, 0); gg.lineTo(i + 128, 128); gg.moveTo(i + 128, 0); gg.lineTo(i, 128); gg.stroke(); }
    const gripN = heightToNormTex(gC, 1.3, 6);
    const S2 = (r, m, x) => new THREE.MeshStandardMaterial(Object.assign({ color: "#ffffff", roughness: r, metalness: m, vertexColors: true, map: wear }, x || {}));
    GM = {
      // 12/21 재질 나눔(BK '총이 남색 덩어리'): 몸통 = 무광 인산염 피막(거칠고 반사 약함 → 하늘색이 덜 비침), 총열·노리쇠·핀 = 맨 강철(매끈·금속 100%), 손잡이·개머리 = 폴리머
      metal: S2(0.88, 0.55, { normalMap: brushN, normalScale: new THREE.Vector2(0.32, 0.32), roughnessMap: brushR }),
      steel: S2(0.58, 1.0, { normalMap: brushN, normalScale: new THREE.Vector2(0.32, 0.32), roughnessMap: brushR }),
      poly: S2(0.84, 0.06, { normalMap: gripN, normalScale: new THREE.Vector2(0.38, 0.38) }),
      glass: new THREE.MeshStandardMaterial({ color: "#0b1114", roughness: 0.04, metalness: 0.9, emissive: "#06191c", emissiveIntensity: 0.25 }),   // 어두운 유리
      edge: new THREE.LineBasicMaterial({ color: "#b4b8ba", transparent: true, opacity: LIGHT ? 0.18 : 0.25 }),
      dot: new THREE.MeshBasicMaterial({ color: "#b7c9a0" }),
    };
    GM.metal.userData.metEnv = 0.55; GM.steel.userData.metEnv = 0.85; GM.poly.userData.metEnv = 0.5;
    // 12/21 실사 재질: 나무(호두색 무늬) 추가 + 재질마다 1인칭 전용 변형(F: 모서리 둥근 빛·닳음·틈새 때 속성 사용). 3인칭·바닥 총은 기하 그대로 같은 무늬만
    GM.wood = S2(0.62, 0.0, { normalMap: gripN, normalScale: new THREE.Vector2(0.0, 0.0) }); GM.wood.userData.metEnv = 0.6;
    const ge = gunEnv();
    for (const k of ["metal", "steel", "poly", "wood"]) {
      const b = GM[k], f = GM[k + "F"] = b.clone(); f.userData = { metEnv: b.userData.metEnv };
      b.userData.gunKind = f.userData.gunKind = k; f.userData.gunFp = true;
      if (k === "metal") { f.metalness = 0.35; f.roughness = 0.66; f.userData.metEnv = 1.1; } else if (k === "steel") f.userData.metEnv = 1.2;   // 12/22 1인칭 몸통: 새까만 덩어리 → 은은한 반광 쇠
      gunFx(b, k, false); gunFx(f, k, true);
      if (k !== "wood") b.color.setScalar(k === "steel" ? 1.6 : 2.6);   // 12/23 12차 '적 총이 새까만 덩어리': 남의 손·바닥 총만 밝게(1인칭 F 재질은 그대로)
      if (ge || envMap) { b.envMap = f.envMap = ge || envMap; b.envMapIntensity = b.userData.metEnv; f.envMapIntensity = f.userData.metEnv; }
    }
    return GM;
  }
  // 12/21 1인칭 총 재질(F)·나무·내 총 스킨을 사진기 뒤 숨긴 작은 세모로 장면에 넣어 둠 → warmShaders 가 판 시작 때 미리 번역(첫 총·첫 발 멈칫 없음)
  const GUN_BAKE = new Map();   // 12/21 1인칭 총 굽기 결과(총·덩이별 모서리 거리·둥근 법선·틈새 가림). 같은 총은 한 번만 구움
  let gunWarmG = null;
  let gunBaked = 0;
  function* gunWarm() {
    if (!camera || !renderer) return;
    const M = gunMats();
    if (gunWarmG) { camera.remove(gunWarmG); gunWarmG.children.length = 0; }
    else {
      gunWarmG = new THREE.Group(); gunWarmG.visible = false;
      const g = gunWarmG.userData.geo = new THREE.BufferGeometry(), f = (a, n) => new THREE.BufferAttribute(new Float32Array(a), n);
      g.setAttribute("position", f([0, 0, 5, 0.001, 0, 5, 0, 0.001, 5], 3)); g.setAttribute("normal", f([0, 0, 1, 0, 0, 1, 0, 0, 1], 3)); g.setAttribute("uv", f([0, 0, 0, 0, 0, 0], 2));
      g.setAttribute("color", f([1, 1, 1, 1, 1, 1, 1, 1, 1], 3)); g.setAttribute("aEd", f([1, 1, 1, 1, 1, 1, 1, 1, 1], 3)); g.setAttribute("aNsO", f([0, 0, 1, 0, 0, 0, 1, 0, 0, 0, 1, 0], 4));
      try { const w = new THREE.TorusGeometry(0.05, 0.02, 14, 28).toNonIndexed(), c = w.attributes.position.count; for (let i = 0; i < 2; i++) gunFpAttrs(w, new Float32Array(c), new Int32Array(c), [[-0.01, -0.01, -0.01, 0.01, 0.01, 0.01, 9]]); w.dispose(); } catch (e) {}
      // 총 8종의 1인칭 모양을 판 시작(불러오는 동안)에 한 번씩 구워 둠 → 처음 줍거나 바꿀 때 굽느라 멈칫하지 않음
      // (아래 GUN8 굽기. 12/25: 하나 굽고 한 번 쉼 — 중간에 판이 바뀌면 남은 것부터 이어 구움)   // 굽기 함수를 한 번 돌려 둠(첫 총 만들 때 느린 첫 실행 없음)
      yield; try { handBind(); } catch (e) {}   // 12/22 장갑 손 모양도 미리 구워 둠
      yield;
    }
    for (const G8 = ["pistol", "smg", "rifle", "carbine", "shotgun", "sniper", "revolver", "battle", "marksman", "lmg", "autopistol", "twin", "bow", "oar"]; gunBaked < G8.length;) { const id = G8[gunBaked++]; if (LEAN && getFpRig()) { try { vmBuild(id); } catch (e) {} yield; continue; }   // 약한 기기는 굽기만 하고 버리지 않고 실제로 들 총을 바로 만들어 둠
      try { const b = window.GAME_ASSETS.createWeaponModel(VM_MODEL[id], 0x3fd0c4); styleGun(b.group, id, null, b.group.children[0], true); } catch (e) {} yield; }
    const mats = [M.metalF, M.polyF, M.woodF, M.metal, M.poly, M.wood], it = cosOf[ME] && cosOf[ME].gun;
    { const F = finMats(it || { id: "_warm", col: "#666666" }, true); mats.push(F.polyF, F.metalF, F.poly, F.metal); }   // 스킨이 없어도, 상대가 든 스킨 총(3인칭)도 준비(판 도중 처음 보일 때 번역되던 것)
    if (!gunWarmG.userData.soft) { const t = new THREE.DataTexture(new Uint8Array([90, 90, 90, 255]), 1, 1, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.needsUpdate = true; gunWarmG.userData.soft = new THREE.MeshStandardMaterial({ map: t, transparent: true, depthWrite: false, roughness: 1, metalness: 0 }); }
    gunWarmG.userData.soft.envMap = M.metalF.envMap;
    mats.push(gunWarmG.userData.soft);   // 눈앞 뒤 가늠자(softSight)와 같은 재질: 첫 조준에서 번역되던 것
    for (const m of mats) { const o = new THREE.Mesh(gunWarmG.userData.geo, m); o.frustumCulled = false; o.castShadow = false; o.receiveShadow = false; o.raycast = () => {}; gunWarmG.add(o); }
    camera.add(gunWarmG);
  }
  // 부품 모음: 재질(금속·폴리머·유리)별로 병합, 버텍스 색으로 부품 색 + 면 밝기
  function gunKit(lines, fx) {
    const parts = { metal: [], steel: [], poly: [], wood: [], glass: [] }, edges = [];
    const wrs = fx ? { metal: [], steel: [], poly: [], wood: [], glass: [] } : null, pids = fx ? { metal: [], steel: [], poly: [], wood: [], glass: [] } : null;   // 1인칭: 부품별 모따기 표시·부품 번호(모서리 닳음·틈새 때 굽기)
    let partNo = 0;
    const _m = new THREE.Matrix4(), _q = new THREE.Quaternion(), _e = new THREE.Euler(), _p = new THREE.Vector3(), _s = new THREE.Vector3(1, 1, 1), _c = new THREE.Color(), _c2 = new THREE.Color(), _c3 = new THREE.Color();
    const pushM = (geo, kind, tone, m4, edge, occl) => {
      let g = geo.index ? geo.toNonIndexed() : geo.clone();
      const wr = g.attributes.wr ? g.attributes.wr.array : null;   // 모따기 면 표시(ext 가 붙임) → 모서리 닳음
      if (kind === "steel" && !GUN_STEEL) { kind = "metal"; if (tone === "steel") tone = "top"; else if (tone === "blued") tone = "dark"; }
      if (kind === "poly" && k.wood && tone === k.wood) { if (fx || !LIGHT) { kind = "wood"; tone = "woodT"; } else tone = "woodF"; }   // 12/21 나무 부품(파도·바위깨기·소라): 1인칭·PC 는 나무 무늬 재질, 폰 3인칭은 같은 빛깔 민무늬(그리기 +0)
      for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k);
      g.morphAttributes = {}; g.applyMatrix4(m4); if (k.base) g.applyMatrix4(k.base);
      if (!g.attributes.normal) g.computeVertexNormals();
      const n = g.attributes.normal, cnt = n.count;
      if (!g.attributes.uv) g.setAttribute("uv", new THREE.BufferAttribute(new Float32Array(cnt * 2), 2));
      // 병합되게 모든 속성을 보통 Float32 로(바탕 모델은 양자화된 속성일 수 있음)
      for (const key of ["position", "normal", "uv"]) { const at = g.attributes[key]; if (at.array instanceof Float32Array && !at.normalized && !at.isInterleavedBufferAttribute) continue; const sz = at.itemSize, arr = new Float32Array(at.count * sz); for (let i = 0; i < at.count; i++) for (let c = 0; c < sz; c++) arr[i * sz + c] = at.getComponent ? at.getComponent(i, c) : [at.getX(i), at.getY(i), at.getZ(i)][c]; g.setAttribute(key, new THREE.BufferAttribute(arr, sz)); }
      _c.set(TONE[tone] || tone);
      const col = new Float32Array(cnt * 3);
      // 12/21 부품마다 톤을 ±5% 흔들고(한 덩어리처럼 안 보이게), 모따기 면은 닳아서 밝은 쇠가 드러남(금속) / 살짝 바램(폴리머). 삼각형·그리기 +0
      const lift = !fx || tone === "hole" || kind === "glass" ? 1 : kind === "metal" || kind === "steel" ? 2.8 : 1.5;   // 12/22 1인칭 총이 새까만 덩어리로 보여 면이 읽히게 바탕을 올림
      partNo++; const jit = tone === "hole" || kind === "glass" ? 1 : 0.95 + 0.1 * (Math.abs(Math.sin(partNo * 12.9898) * 43758.5453) % 1);
      const wearK = tone === "hole" || kind === "glass" ? 0 : kind === "poly" || kind === "wood" ? 0.2 : kind === "steel" ? (fx ? 0.14 : 0.3) : fx ? 0.13 : 0.46, P3 = g.attributes.position;
      const wc = kind === "wood" ? _c2.copy(_c).multiplyScalar(1.25) : kind === "poly" ? _c2.copy(_c).lerp(_c3.set("#8b8c80"), 0.5) : _c2.set(TONE.worn);
      for (let i = 0; i < cnt; i++) {
        const ny = n.getY(i), k = (0.8 + 0.32 * Math.max(0, ny) - 0.26 * Math.max(0, -ny)) * jit * lift;
        let r = _c.r * k, gg = _c.g * k, b = _c.b * k;
        if (wr && wearK && wr[i] > 0.5) { const h = Math.abs(Math.sin(P3.getX(i) * 191.3 + P3.getY(i) * 157.7 + P3.getZ(i) * 113.9) * 43758.5453) % 1, w = wearK * (0.35 + 0.65 * h); r += (wc.r - r) * w; gg += (wc.g - gg) * w; b += (wc.b - b) * w; }
        col[i * 3] = r; col[i * 3 + 1] = gg; col[i * 3 + 2] = b;
      }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      parts[kind].push(g);
      if (fx) {
        const id = ++fx.n; wrs[kind].push(wr); pids[kind].push(id);
        if (occl && tone !== "hole" && kind !== "glass") {   // 틈새 가림 상자(가는 막대·얇은 홈은 제외)
          g.computeBoundingBox(); const b = g.boundingBox, dx = b.max.x - b.min.x, dy = b.max.y - b.min.y, dz = b.max.z - b.min.z, mid = dx + dy + dz - Math.max(dx, dy, dz) - Math.min(dx, dy, dz);
          if (mid >= 0.006) fx.boxes.push([b.min.x + 0.0004, b.min.y + 0.0004, b.min.z + 0.0004, b.max.x - 0.0004, b.max.y - 0.0004, b.max.z - 0.0004, id]);
        }
      }
      if (lines && edge) edges.push(new THREE.EdgesGeometry(geo, edge).applyMatrix4(m4));
    };
    const push = (geo, kind, tone, x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, edge = 28) => pushM(geo, kind, tone, _m.compose(_p.set(x, y, z), _q.setFromEuler(_e.set(rx, ry, rz)), _s), edge, true);
    const shape = (pts, holes) => { const s = new THREE.Shape(); pts.forEach((p, i) => i ? s.lineTo(p[0], p[1]) : s.moveTo(p[0], p[1])); s.closePath(); (holes || []).forEach(hp => { const h = new THREE.Path(); hp.forEach((p, i) => i ? h.lineTo(p[0], p[1]) : h.moveTo(p[0], p[1])); h.closePath(); s.holes.push(h); }); return s; };
    const ext = (s, depth, b) => {
      const g = new THREE.ExtrudeGeometry(s, { depth: Math.max(0.0008, depth), bevelEnabled: b > 0, bevelThickness: b, bevelSize: b, bevelOffset: -b, bevelSegments: LIGHT ? 1 : 2, curveSegments: LIGHT ? 6 : 8 });
      if (b > 0 && g.attributes.normal) {   // 모따기 면(밀어낸 방향과 비스듬한 면) 표시 → pushM 이 닳은 색으로
        const na = g.attributes.normal, w = new Float32Array(na.count); for (let i = 0; i < na.count; i++) { const az = Math.abs(na.getZ(i)); w[i] = az > 0.2 && az < 0.98 ? 1 : 0; }
        g.setAttribute("wr", new THREE.BufferAttribute(w, 1));
      }
      return g;
    };
    const k = {
      push, pushM, fx, wood: null,
      // 옆모습(z,y) 다각형을 폭 w(x 방향)로, 모서리 따냄
      side(pts, w, kind, tone, x = 0, b = 0.0022, holes) { const g = ext(shape(pts, holes), w - 2 * b, b); g.translate(0, 0, -(w - 2 * b) / 2); g.rotateY(-Math.PI / 2); push(g, kind, tone, x, 0, 0); },
      // 단면(x,y) 다각형을 z 방향 len 으로
      sect(pts, len, kind, tone, z, b = 0.0018) { const g = ext(shape(pts), len - 2 * b, b); g.translate(0, 0, -(len - 2 * b) / 2); push(g, kind, tone, 0, 0, z); },
      // 모따기 8각 단면 막대(z 방향)
      oct(w, h, len, kind, tone, x, y, z, c = 0.28) { const cx = Math.min(w, h) * c, a = w / 2, bb = h / 2; k.sect([[-a + cx, -bb], [a - cx, -bb], [a, -bb + cx], [a, bb - cx], [a - cx, bb], [-a + cx, bb], [-a, bb - cx], [-a, -bb + cx]].map(p => [p[0] + x, p[1] + y]), len, kind, tone, z); },
      tube(r1, r2, len, kind, tone, x, y, z, seg = 14, rx = Math.PI / 2, rz = 0) { push(new THREE.CylinderGeometry(r1, r2, len, seg), kind, tone, x, y, z, rx, 0, rz, 40); },
      box(w, h, d, kind, tone, x, y, z, rx = 0) { push(new THREE.BoxGeometry(w, h, d), kind, tone, x, y, z, rx, 0, 0, 0); },
      // 12/22 둥근 네모 단면을 z 방향으로 이어 만든 매끈한 덩이(1인칭 개머리·총열 덮개: 네모 상자처럼 보이지 않게). secs = [z, 가운데 y, 폭, 높이, 네모짐(2 = 타원, 4 = 거의 네모)]
      loft(secs, kind, tone, x = 0, seg = LIGHT ? 16 : 24) {
        const P = [], I = [], n = secs.length, pt = (q, j) => { const a = (j + 0.5) / seg * Math.PI * 2, c = Math.cos(a), t = Math.sin(a), e = 2 / (q[4] || 3); P.push(x + Math.sign(c) * Math.pow(Math.abs(c), e) * q[2] / 2, q[1] + Math.sign(t) * Math.pow(Math.abs(t), e) * q[3] / 2, q[0]); };
        for (const q of secs) for (let j = 0; j < seg; j++) pt(q, j);
        for (let i = 0; i < n - 1; i++) for (let j = 0; j < seg; j++) { const a = i * seg + j, b = i * seg + (j + 1) % seg; I.push(a, b, a + seg, b, b + seg, a + seg); }
        for (const [q, f] of [[secs[0], 0], [secs[n - 1], 1]]) { const c = P.length / 3; P.push(x, q[1], q[0]); for (let j = 0; j < seg; j++) pt(q, j); for (let j = 0; j < seg; j++) { const u = c + 1 + j, v = c + 1 + (j + 1) % seg; if (f) I.push(c, u, v); else I.push(c, v, u); } }
        const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); g.computeVertexNormals(); push(g, kind, tone, 0, 0, 0, 0, 0, 0, 0);
      },
      pin(x, y, z, r = 0.0035) { push(new THREE.CylinderGeometry(r, r, 0.004, 8), "steel", GUN_STEEL ? "steel" : "pin", x, y, z, 0, 0, Math.PI / 2, 0); },
      rail(len, y, z, w = 0.016) { k.oct(w, 0.005, len, "metal", "dark", 0, y, z); const n = Math.max(3, Math.floor(len / 0.012)); for (let i = 0; i < n; i++) k.box(w * 1.12, 0.004, 0.005, "metal", "mid", 0, y + 0.004, z - len / 2 + (i + 0.5) * len / n); },
      // 방아쇠울: 아래쪽 반원 고리
      guard(r, t, y, z) { const g = new THREE.TorusGeometry(r, t, 5, 12, Math.PI); g.rotateZ(Math.PI); g.rotateY(-Math.PI / 2); push(g, "metal", "dark", 0, y, z, 0, 0, 0, 0); },
      finish(parent, shadow, adsHide) {
        const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils, M = gunMats(), grp = new THREE.Group();
        for (const kind of ["metal", "steel", "poly", "wood", "glass"]) {
          const list = parts[kind]; if (!list.length) continue;
          const geo = U ? U.mergeGeometries(list) : list[0];
          if (kind === "metal" || kind === "steel") smoothCreaseNormals(geo, 38);   // 12/19 금속 면 법선 평균(거울 조각 방지, 직각 모서리 유지)
          let mat = M[kind];
          if (fx && U && kind !== "glass") {   // 12/21 1인칭: 모서리 거리·둥근 법선·틈새 가림 굽기 → 1인칭 전용 재질
            const pa = geo.attributes.position.array, n = geo.attributes.position.count, ck = fx.id + "|" + (fx.k = (fx.k | 0) + 1) + "|" + kind, hit = GUN_BAKE.get(ck);
            let sg = n; for (let i = 0; i < pa.length; i += 5) sg += pa[i];   // 같은 덩이인지 확인(꼭짓점 수 + 자리 합)
            try {
              if (hit && hit.sg === sg) { geo.setAttribute("aEd", new THREE.BufferAttribute(hit.ed, 3)); geo.setAttribute("aNsO", new THREE.BufferAttribute(hit.ns, 4)); }   // 같은 총을 다시 들 때는 구워 둔 값 그대로(다시 굽지 않음)
              else {
                const wa = new Float32Array(n), po = new Int32Array(n); let o = 0;
                for (let i = 0; i < list.length; i++) { const c = list[i].attributes.position.count, w = wrs[kind][i]; if (w) wa.set(w.length === c ? w : w.subarray(0, c), o); po.fill(pids[kind][i], o, o + c); o += c; }
                gunFpAttrs(geo, wa, po, fx.boxes); GUN_BAKE.set(ck, { sg, ed: geo.attributes.aEd.array, ns: geo.attributes.aNsO.array });
              }
              mat = M[kind + "F"];
            } catch (e) {}   // 굽기가 실패하면 예전 재질 그대로
          }
          const m = new THREE.Mesh(geo, mat); m.castShadow = shadow; grp.add(m);
        }
        if (edges.length && U) { const ln = new THREE.LineSegments(U.mergeGeometries(edges), M.edge); ln.raycast = () => {}; ln.userData.adsHide = true;   /* 조준 중엔 흰 윤곽선 끔 */ grp.add(ln); }
        if (adsHide) grp.userData.adsHide = true;
        parent.add(grp); return grp;
      },
    };
    return k;
  }
  function styleGun(parent, wid, gm, gunObj, vmOpt) {
    const obj = gm ? gm.obj : gunObj;
    if (GUN_SKIN === "tide") { window.ISLE_WORLD.paintGun(obj, wid); addTideShell(parent, wid, gm); if (vmOpt && !S.WEAPONS[wid].scope) addIronSights(parent); return; }
    let box;
    parent.updateMatrixWorld(true);
    if (gm) box = gm.box.clone().translate(gm.obj.position);
    else box = new THREE.Box3().setFromObject(obj);
    if (box.isEmpty()) return;
    const vm = !!vmOpt, fx = vm ? { boxes: [], n: 0, id: wid } : null, a = gunKit(false, fx), r = vm ? gunKit(false, fx) : a;
    // 바탕 모델은 기하만 가져와 같은 병합에 넣고(색은 원래 재질 이름별 톤), 원래 메시는 뺌
    const baseQ = [];   // 1인칭: 바탕 모델 기하를 잠깐 모아 두었다가 우리 탄창 자리(따로 움직임)와 겹치는 삼각형을 빼고 넣음
    if (!CODE_ONLY[wid] && !SAME_GUN[wid]) {
      const inv = new THREE.Matrix4().copy(parent.matrixWorld).invert(), m4 = new THREE.Matrix4();
      obj.traverse(o => {
        if (!o.isMesh || !o.material || Array.isArray(o.material)) return;
        const hx = o.material.color ? o.material.color.getHex() : 0;
        const wood = hx === 0x5a3720 || hx === 0x3c2416, P = GUN_POLY[wid] || "olive";
        const tone = hx === 0x1d2127 ? "dark" : hx === 0x5b626c ? "top" : wood ? (hx === 0x3c2416 ? "poly2" : "poly") : hx === 0x14202c ? "glass" : "mid";
        if (vm) baseQ.push([o.geometry, hx === 0x14202c ? "glass" : wood ? "poly" : "metal", tone, m4.clone().multiplyMatrices(inv, o.matrixWorld)]);
        else a.pushM(o.geometry, hx === 0x14202c ? "glass" : wood ? "poly" : "metal", tone, m4.multiplyMatrices(inv, o.matrixWorld), 32);
      });
    }
    if (obj.parent) obj.parent.remove(obj);
    fieldParts(parent, wid, box, a, r, vm);
    if (baseQ.length) {
      const mi = parent.userData._kits && parent.userData._kits.info.mag;
      for (const [geo, kind, tone, m] of baseQ) {
        if (!mi) { a.pushM(geo, kind, tone, m, 32); continue; }
        const g = (geo.index ? geo.toNonIndexed() : geo.clone()).applyMatrix4(m), P = g.attributes.position, N = g.attributes.normal, UV = g.attributes.uv, keepP = [], keepN = [], keepU = [];
        const zA = mi.z - mi.d / 2 - Math.max(0, mi.curve) - 0.012, zB = mi.z + mi.d / 2 + 0.012, yTop = mi.y - 0.004, yBot = mi.y - mi.len - 0.04;
        for (let t = 0; t < P.count; t += 3) {
          let cx = 0, cy = 0, cz = 0; for (let k = 0; k < 3; k++) { cx += P.getX(t + k); cy += P.getY(t + k); cz += P.getZ(t + k); }
          cx /= 3; cy /= 3; cz /= 3;
          if (cy < yTop && cy > yBot && cz > zA && cz < zB && Math.abs(cx) < 0.045) continue;   // 바탕 모델의 탄창
          for (let k = 0; k < 3; k++) { keepP.push(P.getX(t + k), P.getY(t + k), P.getZ(t + k)); if (N) keepN.push(N.getX(t + k), N.getY(t + k), N.getZ(t + k)); if (UV) keepU.push(UV.getX(t + k), UV.getY(t + k)); }
        }
        if (!keepP.length) continue;
        const ng = new THREE.BufferGeometry(); ng.setAttribute("position", new THREE.Float32BufferAttribute(keepP, 3)); if (N) ng.setAttribute("normal", new THREE.Float32BufferAttribute(keepN, 3)); if (UV) ng.setAttribute("uv", new THREE.Float32BufferAttribute(keepU, 2));
        a.pushM(ng, kind, tone, new THREE.Matrix4(), 32);
      }
    }
    a.finish(parent, !!gm, false); if (r !== a) r.finish(parent, false, !!S.WEAPONS[wid].scope);   // 12/23 눈을 총 가까이 붙여 개머리가 눈 아래로 이어짐(숨기면 몸통 뒤가 잘려 보임)
    const K = parent.userData._kits;
    if (K) {   // 1인칭: 탄창·노리쇠 덩이를 따로(장전 손동작이 움직임). 빈 덩이는 버림
      delete parent.userData._kits;
      const fin = kit => { const g = kit.finish(parent, false, false); if (!g.children.length) { parent.remove(g); return null; } return g; };
      K.info.magG = fin(K.MK); K.info.boltG = fin(K.BK);
      if (K.info.sightObjs && K.info.boltG) for (const o of K.info.sightObjs) K.info.boltG.add(o);   // 권총 가늠쇠 점도 슬라이드와 함께
      parent.userData.act = K.info;
    }
  }
  // ── 활(12/26) ── 좌표: z 앞 = -, 화살은 x = 0 줄 위. 활은 화살 오른쪽에 서고 위가 오른쪽으로 조금 기욺
  const BOW_CANT = -0.3;
  const BOW_LIMB = [[0, 0], [0.07, -0.022], [0.17, -0.024], [0.28, 0.008], [0.37, 0.06], [0.43, 0.104], [0.48, 0.117], [0.525, 0.1], [0.55, 0.07]];   // 활채 [길이 쪽, 사수 쪽] — 시위를 건 모양
  // 활채를 따라가는 띠: lp(k) → [x, y, z], 두께 th 는 휜 쪽, 폭 w(k) 는 x 쪽. 모서리를 둥글린 8각 단면
  function bowRibbon(lp, k0, k1, off, wk, th, n, tk) {
    const P = [], I = [], C = [[1, 0.45], [0.8, 1], [-0.8, 1], [-1, 0.45], [-1, -0.45], [-0.8, -1], [0.8, -1], [1, -0.45]], m = 8, e = 0.004;
    for (let i = 0; i <= n; i++) {
      const k = k0 + (k1 - k0) * i / n, c = lp(k, 0), a = lp(Math.max(0, k - e), 0), b = lp(Math.min(1, k + e), 0); let ty = b[1] - a[1], tz = b[2] - a[2]; const l = Math.hypot(ty, tz) || 1; ty /= l; tz /= l;
      const s = ty >= 0 ? 1 : -1, ny = -tz * s, nz = ty * s, w = wk(k) / 2, t = th / 2 * (tk ? tk(k) : 1);   // n = 사수 쪽(+z)
      for (const q of C) { const d = off + q[1] * t; P.push(c[0] + q[0] * w * s, c[1] + ny * d, c[2] + nz * d); }
    }
    for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) { const a = i * m + j, b = i * m + (j + 1) % m; I.push(a, a + m, b, b, a + m, b + m); }
    const E = n * m; for (let j = 1; j < m - 1; j++) { I.push(0, j, j + 1); I.push(E, E + j + 1, E + j); }
    const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setIndex(I); const g2 = g.toNonIndexed(); g2.computeVertexNormals();
    { const V = g2.attributes.position, N = g2.attributes.normal, A = V.getX(0); let vol = 0; for (let i = 0; i < V.count; i += 3) { const ax = V.getX(i), ay = V.getY(i), az = V.getZ(i), bx = V.getX(i + 1), by = V.getY(i + 1), bz = V.getZ(i + 1), cx = V.getX(i + 2), cy = V.getY(i + 2), cz = V.getZ(i + 2); vol += ax * (by * cz - bz * cy) + ay * (bz * cx - bx * cz) + az * (bx * cy - by * cx); }
      if (vol < 0) { for (let i = 0; i < V.count; i += 3) for (const T of [V]) { const x = T.getX(i + 1), y = T.getY(i + 1), z = T.getZ(i + 1); T.setXYZ(i + 1, T.getX(i + 2), T.getY(i + 2), T.getZ(i + 2)); T.setXYZ(i + 2, x, y, z); } g2.computeVertexNormals(); } }
    smoothCreaseNormals(g2, 40); return g2;
  }
  let BOW_SM = null;
  function bowRig(cant, fx) {
    const cv = new THREE.CatmullRomCurve3(BOW_LIMB.map(p => new THREE.Vector3(0, p[0], p[1]))), _p = new THREE.Vector3(), R0 = 0.055, m = new THREE.Matrix4().makeRotationZ(cant);
    const X = { m, cant, gx: 0.0215, gy: -0.036, gz: -0.47, kN: 0.9, rest: 0.112, full: 0.5, len: 0.6 };
    X.ay = z => 0.02 * Math.min(1, Math.max(0, -z / 0.5));   // 화살 줄 높이(앞이 조금 들림)
    X.root = sg => [X.gx, X.gy + sg * R0, X.gz];
    X.limb = (sg, k) => { cv.getPoint(k, _p); return [X.gx, X.gy + sg * (R0 + _p.y), X.gz + _p.z]; };
    // 활채 끝(고자)의 뿌리 기준 자리 · 시위 반쪽 길이(시위를 건 상태에서 잼)
    cv.getPoint(X.kN, _p); X.r = Math.hypot(_p.y, _p.z + 0.008); X.a0 = Math.atan2(_p.z + 0.008, _p.y);
    X.half = [1, -1].map(sg => { const T = [X.gy + sg * (R0 + X.r * Math.cos(X.a0)), X.gz + X.r * Math.sin(X.a0)]; return Math.hypot(T[0] - 0.004, T[1] - (X.gz + X.rest)); });
    // 오늬가 z = nz 에 있을 때 활채가 휜 각도
    X.solve = nz => { const phi = [], tip = []; for (let i = 0; i < 2; i++) { const sg = i ? -1 : 1, ry = X.gy + sg * R0, dy = (0.004 - ry) * sg, dz = nz - X.gz, d = Math.hypot(dy, dz), l = X.half[i], c = Math.max(-1, Math.min(1, (X.r * X.r + d * d - l * l) / (2 * X.r * d))), th = Math.atan2(dz, dy) - Math.acos(c); phi.push(th - X.a0); tip.push([X.gx, ry + sg * X.r * Math.cos(th), X.gz + X.r * Math.sin(th)]); } return { phi, tip, N: [0, 0.004, nz] }; };
    X.limbM = (sg, phi) => { const o = X.root(sg); return new THREE.Matrix4().makeTranslation(o[0], o[1], o[2]).multiply(new THREE.Matrix4().makeRotationX(sg * phi)).multiply(new THREE.Matrix4().makeTranslation(-o[0], -o[1], -o[2])); };
    X.pose3 = X.solve(X.gz + 0.3);
    X.strMat = () => { if (!BOW_SM) { BOW_SM = new THREE.MeshStandardMaterial({ color: "#d9cfb2", roughness: 0.75, metalness: 0 }); BOW_SM.serve = new THREE.MeshStandardMaterial({ color: "#6b2f26", roughness: 0.85, metalness: 0 }); } return BOW_SM; };
    return X;
  }
  // 화살: 오늬(뒤 끝) = 0, 앞 = -z. 대나무 마디 + 세 갈래 깃(꿩깃 줄무늬) + 쇠촉
  function arrowParts(K, r = 1) {
    const BM = r > 1 ? "#d9c08c" : "#b99559", L = 0.6; K.tube(0.0036 * r, 0.0036 * r, L, "poly", BM, 0, 0, -L / 2, r > 1 ? 5 : 10);
    if (r === 1) for (const z of [-0.17, -0.31, -0.45]) K.tube(0.0043, 0.0043, 0.004, "poly", "#8d6c3a", 0, 0, z, 10);
    K.tube(0.0047 * r, 0.0047 * r, 0.016, "steel", "#2a211b", 0, 0, -0.006, 8);
    for (const z of [-0.024, -0.128, -0.578]) K.tube(0.0044 * r, 0.0044 * r, 0.014, "poly", "#6b2f26", 0, 0, z, 8);
    for (let i = 0; i < 3; i++) { const an = Math.PI / 2 + i * Math.PI * 2 / 3; for (const [z0, z1, h0, h1, c] of [[-0.03, -0.05, 0.0085, 0.0145, "#e8e0cc"], [-0.05, -0.066, 0.0145, 0.0148, "#5a3a22"], [-0.066, -0.086, 0.0148, 0.0125, "#e8e0cc"], [-0.086, -0.1, 0.0125, 0.0095, "#5a3a22"], [-0.1, -0.124, 0.0095, 0.002, "#e8e0cc"]]) {
      const s = new THREE.Shape(); s.moveTo(-z0, 0.003); s.lineTo(-z1, 0.003); s.lineTo(-z1, 0.003 + h1 * r); s.lineTo(-z0, 0.003 + h0 * r); s.closePath(); const g = new THREE.ExtrudeGeometry(s, { depth: 0.0009, bevelEnabled: false }); g.translate(0, 0, -0.00045); g.rotateY(Math.PI / 2); g.rotateZ(an - Math.PI / 2); K.push(g, "poly", c, 0, 0, 0, 0, 0, 0, 0); } }
    { const s = new THREE.ConeGeometry(0.0085 * r, 0.05, 4); s.scale(1, 1, 0.42); s.rotateX(-Math.PI / 2); K.push(s, "steel", "steel", 0, 0, -L - 0.026, 0, 0, 0, 0); K.tube(0.0034 * r, 0.0052 * r, 0.02, "steel", "blued", 0, 0, -L + 0.004, 8); }
  }
  // 무기마다 다른 윤곽(멀리서도 구분). a = 앞·몸통, r = 개머리(1인칭에선 조준 때 숨김)
  function fieldParts(parent, wid, box, a, r, vm) {
    const SG = !vm && SAME_GUN[wid], bL = box.max.z - box.min.z, bT = box.max.y, bE = box.max.z;
    if (SG) box = new THREE.Box3(new THREE.Vector3(-SG.b[4] / 2, SG.b[3], SG.b[0]), new THREE.Vector3(SG.b[4] / 2, SG.b[2], SG.b[1]));
    const L = box.max.z - box.min.z, top = box.max.y, bot = box.min.y, H = top - bot, z0 = box.min.z, z1 = box.max.z;
    const W = Math.max(0.02, box.max.x - box.min.x), cy = (top + bot) / 2;
    const NG = SG ? SG.e : NEW_GUN[wid], s = NG ? 1 : L / (VM_LEN[wid] || L), ACC = GUN_POLY[wid] || "olive", P = "poly", P2 = "poly2";   // 몸은 무광 짙은 폴리머, 모래/올리브는 포인트(덮개·펌프·손잡이)만
    const gz = z1 - (GUN_GRIP_FR[wid] || 0.4) * L;
    const yG = top - Math.min(0.12 * s, H * 0.55) + 0.014 * s;   // 손잡이 윗선(오른손 자리)
    const both = fn => { fn(1); fn(-1); };
    // 12/17 손동작: 1인칭 총만 탄창(MK)·노리쇠/장전 손잡이/펌프/실린더(BK)를 따로 묶어 장전 때 손과 같이 움직임(같은 재질 → 새 셰이더 없음, 그리기 +1~2)
    const MK = vm ? gunKit(false, a.fx) : a, BK = vm ? gunKit(false, a.fx) : a, info = {};
    a.wood = r.wood = MK.wood = BK.wood = GUN_WOODY[wid] ? ACC : null;   // 12/21 나무 부품 표시(포인트 색 부품 = 나무)
    const STK = GUN_WOODY[wid] ? ACC : P;   // 개머리 몸: 나무 총은 나무
    if (vm) parent.userData._kits = { MK, BK, info };
    if (NG && !vm) { const f = bL / (NG[1] - NG[0]); a.base = r.base = new THREE.Matrix4().makeScale(f, f, f).setPosition(0, bT - NG[2] * f, bE - NG[1] * f); }
    // 손잡이: 뒤로 15도 기운 사다리꼴 + 둥근 모서리 + 앞쪽 손가락 홈
    const grip = (z, yT, yB, len, w, kind = "poly", tone = P, tilt = 0.27) => {
      const dz = (yT - yB) * Math.tan(tilt), hl = len / 2, c = 0.006 * s;
      a.side([[z - hl, yT], [z + hl, yT], [z + hl + dz, yB + c], [z + hl + dz - c, yB], [z - hl + dz + c * 0.6, yB], [z - hl + dz, yB + c * 0.6]], w, kind, tone, 0, 0.003 * s);
      for (let i = 0; i < 3; i++) { const t = 0.25 + i * 0.22; a.box(w * 1.04, 0.003 * s, 0.006 * s, kind, tone === P ? P2 : "dark", 0, yT - (yT - yB) * t, z - hl + dz * t + 0.0024 * s); }
    };
    // 휜 탄창(아래로 갈수록 앞으로)
    const mag = (zm, yT, len, d, w, curve, tone = "dark") => {
      const n = 6, f = [], b = [];
      for (let i = 0; i <= n; i++) { const t = i / n, off = -curve * t * t; f.push([zm - d / 2 + off, yT - len * t]); b.push([zm + d / 2 + off * 0.7, yT - len * t]); }
      MK.side([...f, ...b.reverse()], w, "metal", tone, 0, 0.002 * s);
      MK.oct(w * 1.15, 0.008 * s, d * 1.05, "metal", "mid", 0, yT - len - 0.002 * s, zm - curve * 0.85);
      if (vm) {   // 12/21 1인칭 세부: 밑판 이음선 + 뒤쪽 잔탄 확인 구멍 + 밑판 걸쇠 단추(장전 때 보임)
        both(sg => MK.box(0.0012, 0.0012 * s, d * 0.98, "metal", "hole", sg * (w / 2 + 0.0003), yT - len + 0.0042 * s, zm - curve * 0.8));
        for (let i = 0; i < 3; i++) { const t = 0.34 + i * 0.2; MK.push(new THREE.CylinderGeometry(0.0017 * s, 0.0017 * s, 0.0014, 8), "metal", "hole", 0, yT - len * t, zm + d / 2 - curve * t * t * 0.7 + 0.0002, Math.PI / 2, 0, 0, 0); }
        MK.push(new THREE.CylinderGeometry(0.0028 * s, 0.0028 * s, 0.0016, 10), "metal", "top", 0, yT - len - 0.0064 * s, zm - curve * 0.85, 0, 0, 0, 0);
      }
      info.mag = { z: zm, y: yT, len, curve, d };
    };
    // 총구 앞 소염기(구멍 홈 셋)
    const hider = (y, z, r = 0.012 * s, len = 0.045 * s) => {
      a.tube(r, r * 0.95, len, "steel", "blued", 0, y, z - len / 2);
      for (const an of [0, 2.1, 4.2]) a.box(0.0035 * s, 0.002, len * 0.6, "metal", "hole", Math.cos(an) * r, y + Math.sin(an) * r, z - len * 0.45);
      a.tube(r * 0.45, r * 0.45, 0.002, "metal", "hole", 0, y, z - len - 0.0005);
    };
    // 통풍 슬롯(어두운 홈)
    const slots = (n, x, y, z, dz, h, l) => { for (let i = 0; i < n; i++) both(sg => a.oct(0.0016, h, l, "metal", "hole", sg * x, y, z + i * dz, 0.45)); };
    let fore = null, sightZ = null;
    // 12/21 가까이 볼 때 세부(PC 만, GUN_DET): 홈 있는 나사·패널 이음 홈·조정간·멜빵 고리·가로 리브. 전부 같은 병합 덩이에 들어가 그리기 호출 +0
    const D = GUN_DET || vm;   // 12/21: 1인칭 총은 폰·약한 PC 에서도 작은 부품(나사·이음 홈·조정간·멜빵 고리)을 넣음. 3인칭·바닥 총은 그대로
    const screw = (x, y, z, r = 0.0032 * s, K = a) => { const sg = x < 0 ? -1 : 1; K.push(new THREE.CylinderGeometry(r, r * 1.08, 0.0026, 10), "steel", "steel", x, y, z, 0, 0, Math.PI / 2, 0); K.box(0.001, r * 0.34, r * 1.5, "metal", "hole", x + sg * 0.001, y, z, 0.7); };
    const groove = (x, y, zA, zB, h = 0.0015 * s, K = a) => K.box(0.0012, h, Math.abs(zB - zA), "metal", "hole", x, y, (zA + zB) / 2);
    const vgroove = (x, yA, yB, z, K = a) => K.box(0.0012, Math.abs(yB - yA), 0.0015 * s, "metal", "hole", x, (yA + yB) / 2, z);
    const loop = (y, z, r = 0.009 * s, K = a) => { const lg = new THREE.TorusGeometry(r, 0.002 * s, 5, 12, Math.PI); lg.rotateZ(Math.PI); lg.rotateY(-Math.PI / 2); K.push(lg, "steel", "blued", 0, y, z, 0, 0, 0, 0); K.box(0.008 * s, 0.004 * s, r * 2.3, "metal", "dark", 0, y + 0.001 * s, z); };
    const selector = (x, y, z) => { const sg = x < 0 ? -1 : 1; a.push(new THREE.CylinderGeometry(0.0042 * s, 0.0042 * s, 0.003, 10), "steel", "blued", x, y, z, 0, 0, Math.PI / 2, 0); a.push(new THREE.BoxGeometry(0.0026 * s, 0.0042 * s, 0.019 * s), "steel", "blued", x + sg * 0.0016 * s, y + 0.0028 * s, z - 0.008 * s, 0.32, 0, 0, 0); a.box(0.001, 0.0012 * s, 0.0012 * s, "metal", "pin", x + sg * 0.0002, y + 0.0105 * s, z - 0.011 * s); };
    const ribs = (n, w, h, y, zA, zB, tone = "dark", K = a) => { for (let i = 0; i < n; i++) K.box(w, h, 0.0042 * s, "metal", tone, 0, y, zA + (i + 0.5) * (zB - zA) / n); };
    const trig = (z, yT, K = a) => { K.side([[z, yT], [z + 0.0055 * s, yT], [z + 0.0046 * s, yT - 0.0105 * s], [z + 0.0012 * s, yT - 0.0185 * s], [z - 0.0018 * s, yT - 0.017 * s], [z + 0.0008 * s, yT - 0.01 * s]], 0.0046 * s, "steel", "blued", 0, 0.0008 * s); both(sg => K.push(new THREE.CylinderGeometry(0.0016 * s, 0.0016 * s, 0.0016, 8), "steel", "steel", sg * 0.0124 * s, yT + 0.004 * s, z + 0.003 * s, 0, 0, Math.PI / 2, 0)); };   // 12/21 1인칭: 휜 방아쇠 + 축 핀
    const padRibs = (x, yA, yB, z, n = 4) => { for (let i = 0; i < n; i++) both(sg => r.box(0.0012, 0.0016 * s, 0.013 * s, "metal", "hole", sg * x, yA + (i + 0.5) * (yB - yA) / n, z)); };

    if (wid === "bow") {
      // 12/26 초승달: 뿔활. 뒤로 말린 짧은 활채(나무 심 + 안쪽 검은 물소뿔 + 바깥 자작나무 껍질), 실로 동여맨 마디, 가죽 줌통. 활채 둘이 따로 휘고 시위가 따라옴
      const X = parent.userData.bow = bowRig(vm ? BOW_CANT : 0, a.fx), HN = "#2a211b", BK2 = "#a58657", TH = "#5d2a22", LT = "#4a3626";
      if (vm) a.base = MK.base = BK.base = X.m;
      const bs = a.base ? a.base.clone() : new THREE.Matrix4(), at = (K, sg) => { K.base = vm ? X.m : bs.clone().multiply(X.limbM(sg, vm ? 0 : X.pose3.phi[sg > 0 ? 0 : 1])); };
      for (const [K, sg] of [[MK, 1], [BK, -1]]) {
        at(K, sg);
        const lp = (k, off = 0) => X.limb(sg, k, off), rib = (k0, k1, off, wk, th, kind, tone, n = 14) => K.push(bowRibbon(lp, k0, k1, off, wk, th, vm ? n : 9), kind, tone, 0, 0, 0, 0, 0, 0, 0);
        const w = k => 0.029 - 0.013 * k - 0.004 * Math.max(0, k - 0.8) * 5;
        rib(0, 1, 0, w, 0.0056, "poly", ACC);
        rib(0.02, 0.8, 0.0045, k => w(k) * 0.97, 0.0038, "steel", HN);
        rib(0.0, 0.86, -0.0042, k => w(k) * 0.99, 0.003, "poly", BK2);
        rib(0.86, 1, -0.003, k => w(k) * 0.96, 0.0034, "steel", HN);
        for (const [k0, l] of [[0.0, 0.045], [0.3, 0.022], [0.56, 0.022], [0.785, 0.05]]) { rib(k0, k0 + l, 0.0002, k => w(k) * 1.1, 0.0142, "poly", TH, 3); if (vm) for (let i = 0; i < 5; i++) { const q = k0 + l * (i + 0.5) / 5; rib(q, q + 0.0022, 0.0002, k => w(k) * 1.16, 0.0156, "poly", i % 2 ? "#7a3a2c" : "#3f1c18", 1); } }
        const T = X.limb(sg, X.kN, 0); K.push(new THREE.CylinderGeometry(0.0046, 0.0046, w(1) * 1.35, 10), "steel", "#d8c9a4", 0, T[1], T[2] + 0.004, 0, 0, Math.PI / 2, 0);   // 시위 거는 뼈 고자
      }
      a.base = vm ? X.m : bs;
      // 줌통: 가죽을 비스듬히 감은 손잡이
      const gl = [], n = 9; for (let i = 0; i < n; i++) { const t = i / (n - 1), q = Math.sin(t * Math.PI); gl.push([t, 0.0255 + 0.0045 * q, 0.021 + 0.0085 * q]); }
      const gx = X.gx, gz2 = X.gz, gy2 = X.gy;
      a.push(bowRibbon(k => [0, gy2 - 0.06 + 0.12 * k, gz2 + 0.004 * Math.sin(k * Math.PI)], 0, 1, 0, k => 0.0265 + 0.004 * Math.sin(k * Math.PI), 0.024, 10, k => 1 + 0.3 * Math.sin(k * Math.PI)), "poly", LT, gx, 0, 0, 0, 0, 0, 0);
      for (let i = 0; i < 9; i++) { const y = gy2 - 0.05 + i * 0.0125, q = Math.sin((i + 1) / 10 * Math.PI), tg = new THREE.TorusGeometry(1, 0.05, 5, vm ? 18 : 8); tg.scale(0.0165 + 0.0022 * q, 0.0135 + 0.0036 * q, 0.016); a.push(tg, "poly", i % 2 ? "#5c4531" : "#38281c", gx, y, gz2 + 0.004 * q, Math.PI / 2 + 0.16, 0, 0, 0); }
      a.push(new THREE.BoxGeometry(0.006, 0.02, 0.018), "steel", "#d8c9a4", gx - 0.016, X.ay(X.gz) - 0.013, gz2, 0, 0, 0, 0);   // 화살이 얹히는 뼈 받침(출전피)
      if (vm) {
        info.bow = X; Object.assign(parent.userData, { sightY: 0.066, adsEye: 0.36 });
        const sm = X.strMat(), cyl = new THREE.CylinderGeometry(0.0013, 0.0013, 1, 6); X.str = [0, 1].map(() => { const o = new THREE.Mesh(cyl, sm); o.frustumCulled = false; parent.add(o); return o; });
        const AK = gunKit(false, a.fx); arrowParts(AK); X.arrow = AK.finish(parent, false, false); X.serve = new THREE.Mesh(new THREE.CylinderGeometry(0.0022, 0.0022, 0.07, 7), sm.serve); parent.add(X.serve);
      } else {   // 적 손·바닥: 반쯤 당긴 모양 그대로 굳힘. 화살은 손에 든 것에만
        const P = X.pose3, seg = (A, C2, rr, tone) => { const d = new THREE.Vector3(C2[0] - A[0], C2[1] - A[1], C2[2] - A[2]), l = d.length(), m4 = new THREE.Matrix4().compose(new THREE.Vector3((A[0] + C2[0]) / 2, (A[1] + C2[1]) / 2, (A[2] + C2[2]) / 2), new THREE.Quaternion().setFromUnitVectors(new THREE.Vector3(0, 1, 0), d.normalize()), new THREE.Vector3(1, 1, 1)); a.pushM(new THREE.CylinderGeometry(rr, rr, l, 5), "poly", tone, m4, 0); };
        seg(P.tip[0], P.N, 0.0026, "#cfc4a6"); seg(P.tip[1], P.N, 0.0026, "#cfc4a6");
        a.base = bs.clone().multiply(new THREE.Matrix4().makeTranslation(P.N[0], P.N[1], P.N[2])); arrowParts(a, 1.5);
      }
      return;
    }
    if (wid === "oar") {
      // 12/26 물살: 나룻배 노 한 자루. 넓적한 잎(가운데 등줄기, 끝에 덧댄 쇠테) + 손때 묻은 둥근 자루 + 자루 끝 가로 손잡이 + 삼끈 감개
      const RP = "#b7a077", RP2 = "#94805b", w0 = "#6f5338";
      a.loft([[-1.2, 0, 0.072, 0.011, 2.4], [-1.186, 0, 0.112, 0.014, 2.6], [-1.12, 0, 0.142, 0.018, 2.8], [-0.98, 0, 0.146, 0.021, 2.8], [-0.86, 0, 0.128, 0.025, 2.6], [-0.78, 0, 0.082, 0.031, 2.2], [-0.72, 0, 0.046, 0.036, 2], [-0.66, 0, 0.037, 0.037, 2], [-0.3, 0, 0.0355, 0.0355, 2], [0.06, 0, 0.0335, 0.0335, 2], [0.215, 0, 0.032, 0.032, 2]], "poly", ACC);
      a.loft([[-1.15, 0, 0.012, 0.02, 2], [-1.05, 0, 0.018, 0.03, 2], [-0.8, 0, 0.026, 0.038, 2], [-0.72, 0, 0.03, 0.038, 2]], "poly", ACC);
      both(sg => { for (const [z, x] of [[-1.13, 0.05], [-1.02, 0.056], [-0.92, 0.05]]) a.push(new THREE.CylinderGeometry(0.004, 0.0044, 0.0262, 8), "steel", "steel", sg * x, 0, z, 0, 0, 0, 0); });
      a.loft([[-1.206, 0, 0.066, 0.017, 2.4], [-1.19, 0, 0.12, 0.0195, 2.6], [-1.163, 0, 0.134, 0.021, 2.7], [-1.158, 0, 0.134, 0.021, 2.7]], "metal", "mid");   // 끝에 덧댄 쇠테(닳음)
      for (const [zA, zB, K] of [[-0.45, -0.2, 0], [-0.695, -0.665, 1], [-0.07, 0.075, 2]]) { const nn = Math.round((zB - zA) / (vm ? 0.0062 : 0.016)); for (let i = 0; i < nn; i++) { const tg = new THREE.TorusGeometry(0.0186 - 0.0012 * (K === 2 ? 1 : 0), 0.0033, vm ? 6 : 4, vm ? 18 : 8); a.push(tg, "poly", i % 3 === 1 ? RP2 : RP, 0, 0, zA + (i + 0.5) * (zB - zA) / nn, 0.07, 0.05, 0, 0); } }
      a.push(new THREE.CylinderGeometry(0.0165, 0.0165, 0.13, vm ? 16 : 8), "poly", ACC, 0, 0, 0.222, 0, 0, Math.PI / 2, 0); both(sg => a.push(new THREE.SphereGeometry(0.0172, vm ? 14 : 8, vm ? 10 : 6), "poly", w0, sg * 0.065, 0, 0.222, 0, 0, 0, 0));
      if (vm) Object.assign(parent.userData, { sightY: 0.05, adsEye: 0.2 });
      return;
    }
    if (wid === "marksman") {
      // 바다매: 길게 드러난 총열 + 위 가스관 + 바람구멍 난 네모 덮개 + 짧은 탄창 + 볼받침 있는 뼈대 개머리. 조준경 없이 구멍 가늠자
      const by = 0.024, gz = -0.081;
      a.tube(0.0098, 0.0088, 0.28, "steel", "blued", 0, by, -0.56, 18); hider(by, -0.697, 0.0128, 0.048);
      a.side([[-0.62, 0.052], [-0.596, 0.052], [-0.59, by - 0.004], [-0.597, by - 0.013], [-0.62, by - 0.013], [-0.626, by]], 0.023, "metal", "dark", 0, 0.0025);
      a.tube(0.006, 0.006, 0.12, "steel", "steel", 0, 0.0475, -0.545, 12);
      a.loft([[-0.502, 0.022, 0.030, 0.036, 2.6], [-0.492, 0.020, 0.041, 0.047, 3.2], [-0.23, 0.018, 0.045, 0.054, 3.2], [-0.214, 0.018, 0.043, 0.052, 3.2]], "poly", ACC);
      a.oct(0.030, 0.012, 0.262, "metal", "dark", 0, 0.0475, -0.355, 0.3);
      both(sg => { for (let i = 0; i < 6; i++) a.oct(0.002, 0.011, 0.024, "metal", "hole", sg * 0.0212, 0.024, -0.458 + i * 0.039, 0.42); });
      a.loft([[-0.216, 0.024, 0.046, 0.062, 3], [-0.202, 0.024, 0.046, 0.062, 3]], "metal", "mid");
      a.sect([[-0.0185, 0.004], [0.0185, 0.004], [0.0185, 0.048], [0.0125, 0.0615], [-0.0125, 0.0615], [-0.0185, 0.048]], 0.252, "metal", "mid", -0.078, 0.0032);
      a.side([[-0.204, 0.012], [0.048, 0.012], [0.048, -0.004], [0.026, -0.02], [-0.108, -0.02], [-0.114, -0.034], [-0.186, -0.034], [-0.194, -0.012], [-0.204, -0.008]], 0.033, "metal", "dark", 0, 0.003);
      a.rail(0.15, 0.063, -0.12, 0.017);
      both(sg => {
        groove(sg * 0.0187, 0.0125, -0.195, 0.04, 0.0014); a.pin(sg * 0.017, 0.003, 0.034, 0.0028); a.pin(sg * 0.017, 0.003, -0.19, 0.0028); a.pin(sg * 0.017, -0.012, -0.05, 0.002);
        a.side([[-0.182, -0.006], [-0.12, -0.006], [-0.123, -0.028], [-0.179, -0.028]], 0.0026, "metal", "top", sg * 0.0168, 0.0008);
      });
      a.box(0.003, 0.016, 0.07, "metal", "hole", 0.0186, 0.035, -0.115); BK.box(0.003, 0.013, 0.06, "steel", "steel", 0.018, 0.035, -0.115);
      BK.push(new THREE.CylinderGeometry(0.0044, 0.0044, 0.022, 10), "steel", "blued", 0.028, 0.046, -0.092, 0, 0, Math.PI / 2, 0); BK.push(new THREE.BoxGeometry(0.0085, 0.0105, 0.013), "steel", "steel", 0.0405, 0.046, -0.092);
      info.ch = { x: 0.0405, y: 0.046, z: -0.092, slide: 0.062 };
      selector(-0.0172, -0.003, gz + 0.012);
      mag(-0.15, -0.026, 0.078, 0.062, 0.027, 0.008); both(sg => { for (let i = 0; i < 2; i++) MK.oct(0.0018, 0.045, 0.006, "metal", "mid", sg * 0.0141, -0.062, -0.163 + i * 0.022, 0.3); });
      a.guard(0.0165, 0.0028, -0.0195, gz - 0.037); trig(gz - 0.041, -0.018);
      grip(gz, -0.014, -0.122, 0.036, 0.029, "poly", ACC, 0.26);
      r.side([[0.042, 0.047], [0.10, 0.043], [0.27, 0.041], [0.288, 0.033], [0.288, -0.083], [0.268, -0.092], [0.235, -0.086], [0.13, -0.026], [0.042, -0.006]], 0.038, "poly", ACC, 0, 0.006, [[[0.12, 0.012], [0.242, 0.010], [0.246, 0.004], [0.246, -0.058], [0.236, -0.064], [0.135, -0.008]]]);
      r.loft([[0.085, 0.043, 0.026, 0.014, 2.5], [0.1, 0.048, 0.034, 0.024, 2.8], [0.215, 0.047, 0.034, 0.024, 2.8], [0.23, 0.041, 0.026, 0.014, 2.5]], "poly", P2);
      r.side([[0.287, 0.037], [0.301, 0.034], [0.303, 0.026], [0.303, -0.078], [0.287, -0.09]], 0.041, "poly", "dark", 0, 0.004); if (D) padRibs(0.0207, -0.07, 0.022, 0.295, 5);
      loop(-0.0155, -0.47, 0.008); loop(-0.094, 0.255, 0.008, r);
      if (!vm) { a.side([[-0.612, 0.05], [-0.604, 0.05], [-0.606, 0.0965], [-0.61, 0.0965]], 0.004, "metal", "dark", 0, 0); a.oct(0.018, 0.028, 0.008, "metal", "dark", 0, 0.078, 0.0, 0.3); }
      fore = { z: -0.36, y: -0.009 };
      sightZ = { r: 0.012, f: -0.608, y: 0.0945, e: 0.17, fy: 0.052 };
    } else if (wid === "lmg") {
      // 소나기: 구멍 난 총열 덮개 + 배 아래 둥근 탄통 + 접은 두발 받침 + 옆으로 눕힌 손잡이 + 두툼한 개머리
      const by = 0.026, gz = -0.0096;
      a.tube(0.0118, 0.011, 0.2, "steel", "blued", 0, by, -0.53, 18);
      a.tube(0.0185, 0.013, 0.045, "steel", "blued", 0, by, -0.641, 18); a.tube(0.0125, 0.0125, 0.003, "metal", "hole", 0, by, -0.6635, 16);
      a.tube(0.0205, 0.0205, 0.17, "metal", "mid", 0, by, -0.49, 20);
      for (let i = 0; i < 5; i++) for (let j = 0; j < 6; j++) { const an = j * Math.PI / 3 + (i % 2) * Math.PI / 6; a.push(new THREE.CylinderGeometry(0.0058, 0.0058, 0.0012, 10), "metal", "hole", Math.cos(an) * 0.0203, by + Math.sin(an) * 0.0203, -0.555 + i * 0.032, 0, 0, an - Math.PI / 2, 0); }
      a.tube(0.0225, 0.0225, 0.01, "steel", "blued", 0, by, -0.578, 18); a.tube(0.0225, 0.0225, 0.01, "steel", "blued", 0, by, -0.405, 18);
      a.loft([[-0.402, 0.014, 0.038, 0.046, 2.8], [-0.392, 0.012, 0.047, 0.056, 3], [-0.24, 0.011, 0.049, 0.060, 3], [-0.226, 0.012, 0.046, 0.056, 3]], "poly", ACC);
      for (let i = 0; i < 6; i++) { const zz = -0.37 + i * 0.024; a.loft([[zz - 0.004, 0.0115, 0.048, 0.057, 3], [zz - 0.0025, 0.0115, 0.0508, 0.0605, 3], [zz + 0.0025, 0.0115, 0.0508, 0.0605, 3], [zz + 0.004, 0.0115, 0.048, 0.057, 3]], "poly", P2); }
      a.sect([[-0.0225, 0.0], [0.0225, 0.0], [0.0225, 0.05], [0.0165, 0.066], [-0.0165, 0.066], [-0.0225, 0.05]], 0.30, "metal", "mid", -0.078, 0.0035);
      a.side([[-0.228, 0.01], [0.074, 0.01], [0.074, -0.008], [0.05, -0.022], [-0.21, -0.022], [-0.228, -0.006]], 0.038, "metal", "dark", 0, 0.003);
      ribs(7, 0.026, 0.0022, 0.0668, -0.19, -0.05); a.oct(0.03, 0.007, 0.02, "steel", "blued", 0, 0.0675, 0.045, 0.3);
      both(sg => { groove(sg * 0.0227, 0.0115, -0.215, 0.06, 0.0014); a.side([[-0.2, 0.05], [-0.02, 0.05], [-0.012, 0.042], [-0.02, 0.033], [-0.19, 0.033]], 0.0026, "metal", "top", sg * 0.0228, 0.0009); a.pin(sg * 0.0197, -0.002, 0.06, 0.003); a.pin(sg * 0.0197, -0.002, -0.215, 0.003); a.pin(sg * 0.0197, -0.013, -0.19, 0.0024); });
      a.box(0.003, 0.017, 0.07, "metal", "hole", 0.0232, 0.022, -0.075); BK.box(0.003, 0.014, 0.06, "steel", "steel", 0.0226, 0.022, -0.075);
      BK.push(new THREE.CylinderGeometry(0.0048, 0.0048, 0.024, 10), "steel", "blued", 0.034, 0.041, -0.10, 0, 0, Math.PI / 2, 0); BK.push(new THREE.CylinderGeometry(0.0068, 0.0068, 0.012, 12), "steel", "steel", 0.0485, 0.041, -0.10, 0, 0, Math.PI / 2, 0);
      info.ch = { x: 0.0485, y: 0.041, z: -0.10, slide: 0.07 };
      // 둥근 탄통(가로 북): 앞뒤 동심원 골 + 가운데 태엽 덮개
      const dz = -0.135, dy = -0.083, dr = 0.058;
      MK.push(new THREE.CylinderGeometry(dr, dr, 0.062, 28), "metal", "mid", 0, dy, dz, 0, 0, Math.PI / 2, 0); MK.box(0.03, 0.03, 0.052, "metal", "dark", 0, -0.024, dz);
      both(sg => { for (const [rr, t] of [[0.0585, "dark"], [0.043, "dark"], [0.028, "top"]]) MK.push(new THREE.TorusGeometry(rr - 0.002, 0.002, 6, 26), "metal", t, sg * 0.031, dy, dz, 0, Math.PI / 2, 0, 0); MK.push(new THREE.CylinderGeometry(0.012, 0.012, 0.004, 16), "steel", "steel", sg * 0.032, dy, dz, 0, 0, Math.PI / 2, 0); for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3; MK.box(0.0012, 0.012, 0.003, "metal", "hole", sg * 0.0314, dy + Math.sin(an) * 0.035, dz + Math.cos(an) * 0.035, -an); } });
      info.mag = { z: dz, y: -0.018, len: 0.124, curve: 0, d: 0.116, w: 0.031 };
      a.guard(0.0165, 0.003, -0.0215, gz - 0.037); trig(gz - 0.041, -0.02);
      grip(gz, -0.016, -0.124, 0.038, 0.031, "poly", P, 0.27);
      both(sg => { a.tube(0.0046, 0.004, 0.17, "steel", "blued", sg * 0.0165, -0.006, -0.492, 10); a.oct(0.009, 0.011, 0.016, "metal", "dark", sg * 0.0165, -0.006, -0.402, 0.3); });
      a.oct(0.042, 0.009, 0.016, "metal", "dark", 0, 0.001, -0.578, 0.3);
      a.tube(0.004, 0.004, 0.05, "steel", "blued", -0.036, 0.062, -0.25, 8, 0, Math.PI / 2 - 0.45); a.tube(0.0095, 0.0095, 0.09, "poly", P, -0.058, 0.071, -0.25, 14);
      r.loft([[0.07, 0.024, 0.036, 0.05, 3], [0.09, 0.020, 0.040, 0.056, 2.8], [0.16, 0.006, 0.043, 0.082, 2.8], [0.25, -0.010, 0.046, 0.112, 3], [0.287, -0.012, 0.046, 0.116, 3]], "poly", ACC);
      r.loft([[0.286, -0.012, 0.048, 0.119, 3], [0.299, -0.013, 0.048, 0.119, 3], [0.303, -0.013, 0.043, 0.110, 3]], "poly", "dark"); if (D) padRibs(0.0242, -0.06, 0.036, 0.295, 6);
      both(sg => { r.side([[0.17, 0.012], [0.265, 0.012], [0.265, -0.034], [0.2, -0.02]], 0.003, "poly", P2, sg * 0.0222, 0.001); screw(sg * 0.0212, 0.012, 0.115, 0.0034, r); });
      loop(-0.066, 0.25, 0.009, r);
      if (!vm) { a.side([[-0.584, 0.046], [-0.574, 0.046], [-0.577, 0.098], [-0.581, 0.098]], 0.004, "metal", "dark", 0, 0); a.oct(0.018, 0.026, 0.008, "metal", "dark", 0, 0.082, 0.03, 0.3); }
      fore = { z: -0.31, y: -0.019 };
      sightZ = { r: 0.03, f: -0.578, y: 0.0965, e: 0.17, fy: 0.047 };
    } else if (wid === "autopistol") {
      // 잔물결: 네모난 윗몸 + 앞으로 나온 구멍 난 총열 덮개 + 손잡이 아래로 길게 나온 탄창 + 뒤 고리 노리쇠
      const gz = 0.06, w = 0.027, yb = 0.021;
      a.sect([[-w / 2, yb], [w / 2, yb], [w / 2, 0.052], [w * 0.3, 0.0665], [-w * 0.3, 0.0665], [-w / 2, 0.052]], 0.196, "metal", "mid", 0.007, 0.0024);
      a.tube(0.0118, 0.0118, 0.098, "metal", "dark", 0, 0.043, -0.138, 18); a.tube(0.0066, 0.0066, 0.004, "steel", "steel", 0, 0.043, -0.188, 14); a.tube(0.0046, 0.0046, 0.003, "metal", "hole", 0, 0.043, -0.1892, 12);
      for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) { const an = j * Math.PI / 2 + Math.PI / 4; a.push(new THREE.CylinderGeometry(0.0036, 0.0036, 0.0012, 10), "metal", "hole", Math.cos(an) * 0.0117, 0.043 + Math.sin(an) * 0.0117, -0.172 + i * 0.021, 0, 0, an - Math.PI / 2, 0); }
      a.oct(0.026, 0.03, 0.009, "steel", "blued", 0, 0.043, -0.092, 0.3);
      a.side([[-0.088, yb + 0.002], [0.1, yb + 0.002], [0.1, 0.008], [0.086, 0.002], [-0.07, 0.002], [-0.088, 0.012]], 0.0245, "poly", P, 0, 0.0022);
      for (let i = 0; i < 4; i++) both(sg => a.oct(0.0014, 0.0075, 0.013, "metal", "hole", sg * (w / 2 + 0.0002), 0.040, -0.072 + i * 0.02, 0.4));
      grip(gz + 0.008, 0.006, -0.082, 0.035, 0.0272, "poly", ACC, 0.24);
      { const zc = gz + 0.008, yT = 0.0, yB = -0.128, dz = (yT - yB) * Math.tan(0.24), hd = 0.0115;
        MK.side([[zc - hd, yT], [zc + hd, yT], [zc + hd + dz, yB], [zc - hd + dz, yB]], 0.0195, "metal", "dark", 0, 0.0014); MK.box(0.025, 0.007, 0.031, "metal", "mid", 0, yB - 0.002, zc + dz);
        both(sg => { for (let i = 0; i < 3; i++) MK.push(new THREE.CylinderGeometry(0.0015, 0.0015, 0.001, 8), "metal", "hole", sg * 0.0098, -0.092 - i * 0.012, zc + (0.092 + i * 0.012) * Math.tan(0.24), 0, 0, Math.PI / 2, 0); });
        info.mag = { z: zc, y: yT, len: yT - yB, curve: -dz, d: 0.023 }; }
      a.guard(0.0145, 0.0026, 0.003, gz - 0.027); trig(gz - 0.03, 0.004);
      BK.oct(0.019, 0.014, 0.022, "steel", "blued", 0, 0.056, 0.103, 0.3); both(sg => { for (let i = 0; i < 4; i++) BK.box(0.0012, 0.01, 0.0018, "metal", "hole", sg * 0.0096, 0.056, 0.0965 + i * 0.0042); });
      BK.box(0.0024, 0.0085, 0.038, "steel", "steel", w / 2 - 0.0002, 0.047, 0.03); a.box(0.002, 0.011, 0.044, "metal", "hole", w / 2 + 0.0002, 0.047, 0.03);
      info.ch = { x: 0, y: 0.064, z: 0.1, slide: 0.03 };
      selector(-0.0128, 0.012, gz - 0.004); both(sg => { a.pin(sg * 0.0127, 0.013, 0.082, 0.0024); a.pin(sg * 0.0127, 0.013, -0.062, 0.0024); screw(sg * 0.014, -0.035, gz + 0.018, 0.0026); });
      if (!vm) { a.box(0.003, 0.012, 0.006, "metal", "dark", 0, 0.0695, -0.082); both(sg => a.box(0.004, 0.009, 0.006, "metal", "dark", sg * 0.005, 0.071, 0.07)); }
      sightZ = { r: 0.068, f: -0.082, y: 0.0785, e: 0.3 };
    } else if (wid === "twin") {
      // 돌풍: 옆으로 나란한 짧은 두 총열 + 꺾이는 경첩 + 나무 앞덮개 + 아래로 둥글게 흐르는 나무 손잡이
      const by = 0.044, gx = 0.0132;
      both(sg => { BK.tube(0.0128, 0.0118, 0.33, "steel", "blued", sg * gx, by, -0.18, 22); BK.tube(0.0134, 0.0134, 0.012, "steel", "steel", sg * gx, by, -0.339, 22); BK.tube(0.0092, 0.0092, 0.002, "metal", "hole", sg * gx, by, -0.3458, 18); BK.tube(0.0098, 0.0098, 0.002, "metal", "hole", sg * gx, by, -0.0142, 18); });
      BK.oct(0.0085, 0.006, 0.322, "metal", "dark", 0, by + 0.0108, -0.18, 0.3); BK.oct(0.012, 0.007, 0.3, "metal", "dark", 0, by - 0.0105, -0.18, 0.3);
      BK.box(0.05, 0.017, 0.02, "steel", "steel", 0, by - 0.002, -0.026);
      BK.loft([[-0.268, by - 0.017, 0.030, 0.014, 2.4], [-0.255, by - 0.020, 0.048, 0.027, 2.6], [-0.15, by - 0.022, 0.053, 0.033, 2.7], [-0.062, by - 0.022, 0.049, 0.031, 2.8], [-0.05, by - 0.021, 0.044, 0.026, 2.8]], "poly", ACC);
      both(sg => { for (let i = 0; i < 5; i++) BK.box(0.0012, 0.0016, 0.075, "metal", "hole", sg * 0.0262, by - 0.030 + i * 0.0036, -0.155); });
      BK.oct(0.014, 0.006, 0.014, "steel", "steel", 0, by - 0.0395, -0.11, 0.3);
      a.side([[-0.012, 0.0615], [0.022, 0.0615], [0.05, 0.05], [0.066, 0.03], [0.07, 0.012], [0.05, 0.004], [-0.046, 0.004], [-0.05, 0.016], [-0.013, 0.018]], 0.047, "metal", "mid", 0, 0.004);
      both(sg => { a.side([[-0.008, 0.052], [0.02, 0.052], [0.044, 0.04], [0.052, 0.024], [0.045, 0.013], [-0.032, 0.012], [-0.006, 0.026]], 0.003, "metal", "top", sg * 0.0238, 0.001); a.pin(sg * 0.0245, 0.0125, -0.038, 0.0055); a.pin(sg * 0.0252, 0.03, 0.028, 0.0028); a.pin(sg * 0.0252, 0.022, 0.006, 0.0022);
        a.side([[0.03, 0.054], [0.04, 0.053], [0.05, 0.066], [0.06, 0.071], [0.056, 0.075], [0.042, 0.069], [0.032, 0.06]], 0.0075, "steel", "blued", sg * 0.0115, 0.0012); });   // 공이치기 둘
      a.oct(0.012, 0.006, 0.024, "steel", "blued", 0, 0.0635, 0.016, 0.3);   // 여는 손잡이
      a.guard(0.0165, 0.0026, 0.004, 0.026); trig(0.015, 0.006); trig(0.028, 0.006);
      a.loft([[0.05, 0.022, 0.034, 0.034, 2.6], [0.062, 0.014, 0.033, 0.040, 2.4]], "poly", ACC);
      a.side([[0.048, 0.044], [0.066, 0.036], [0.086, 0.014], [0.1, -0.018], [0.112, -0.056], [0.125, -0.074], [0.118, -0.082], [0.082, -0.08], [0.072, -0.066], [0.066, -0.036], [0.056, -0.008], [0.046, 0.004]], 0.031, "poly", ACC, 0, 0.0075);
      both(sg => { for (let i = 0; i < 6; i++) a.box(0.0012, 0.0014, 0.024, "metal", "hole", sg * 0.0156, -0.016 - i * 0.006, 0.081 + i * 0.0026, 0.9); screw(sg * 0.0156, -0.062, 0.096, 0.003); });
      info.hinge = { y: 0.0125, z: -0.038 }; info.breech = { y: by, z: -0.012 }; info.fore = 1;
      fore = { z: -0.16, y: 0.004 };
      sightZ = { r: 0.012, f: -0.335, y: 0.0735, e: 0.3, fy: by + 0.0138 };
    } else if (wid === "sniper") {
      // 12/22 1인칭 수평선 다시 깎음(눈가림 '저격총이 나무 상자 같다', 왼손이 총몸 뒤에 숨음): 드러난 굵은 총열 + 손으로 감싸지는 얇은 둥근 앞총몸 + 뼈대 개머리. 총 길이·손잡이·조준경 자리는 그대로
      const by = 0.02, sy = 0.103;
      a.tube(0.0135, 0.0108, 0.53, "steel", "blued", 0, by, -0.56, 20);
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + 0.5; a.push(new THREE.BoxGeometry(0.0042, 0.0012, 0.30), "metal", "hole", Math.cos(an) * 0.0117, by + Math.sin(an) * 0.0117, -0.60, 0, 0, an + Math.PI / 2, 0); }   // 총열 홈
      a.oct(0.032, 0.03, 0.068, "steel", "blued", 0, by, -0.845, 0.32);
      both(sg => { for (let i = 0; i < 3; i++) a.box(0.002, 0.015, 0.009, "metal", "hole", sg * 0.0161, by, -0.865 + i * 0.017); });
      a.tube(0.0165, 0.0165, 0.006, "steel", "steel", 0, by, -0.806, 16); a.tube(0.0055, 0.0055, 0.002, "metal", "hole", 0, by, -0.8795, 12);
      a.loft([[-0.312, by, 0.030, 0.032, 2.4], [-0.300, by + 0.001, 0.038, 0.042, 3], [-0.07, by + 0.001, 0.038, 0.042, 3], [-0.058, by, 0.032, 0.034, 2.6]], "metal", "mid");   // 노리쇠 통
      a.rail(0.225, 0.0435, -0.188, 0.019);
      a.box(0.003, 0.015, 0.07, "metal", "hole", 0.0186, by + 0.005, -0.18); BK.box(0.003, 0.012, 0.06, "steel", "steel", 0.0178, by + 0.005, -0.18);
      both(sg => { groove(sg * 0.0192, by - 0.008, -0.29, -0.09, 0.0014); a.pin(sg * 0.0192, by + 0.004, -0.275, 0.0024); a.pin(sg * 0.0192, by + 0.004, -0.085, 0.0024); });
      // 앞총몸: 둥근 네모, 앞으로 갈수록 가늘게. 옆 홈 + 아래 고정 띠 + 접은 두발 받침
      a.loft([[-0.604, -0.004, 0.026, 0.018, 2.4], [-0.596, -0.005, 0.038, 0.028, 2.8], [-0.56, -0.006, 0.043, 0.034, 3], [-0.42, -0.009, 0.046, 0.040, 3], [-0.31, -0.012, 0.047, 0.046, 3.2], [-0.245, -0.013, 0.043, 0.046, 3.2]], "poly", ACC);
      both(sg => { for (let i = 0; i < 4; i++) a.oct(0.0022, 0.009, 0.026, "metal", "hole", sg * 0.0222, -0.004, -0.55 + i * 0.038, 0.45); screw(sg * 0.0232, -0.018, -0.275, 0.003); });
      a.oct(0.022, 0.006, 0.12, "metal", "dark", 0, -0.0265, -0.50, 0.3); a.oct(0.026, 0.013, 0.02, "steel", "blued", 0, -0.0285, -0.583, 0.3);
      both(sg => { a.tube(0.0042, 0.0036, 0.17, "steel", "blued", sg * 0.0125, -0.0345, -0.49, 10); a.tube(0.0056, 0.0056, 0.018, "poly", "dark", sg * 0.0125, -0.0345, -0.402, 10); });
      // 아래 몸통·탄창·방아쇠
      a.side([[-0.25, 0.002], [-0.045, 0.002], [-0.045, -0.026], [-0.105, -0.032], [-0.125, -0.036], [-0.215, -0.036], [-0.25, -0.026]], 0.039, "poly", P, 0, 0.004);
      a.box(0.029, 0.002, 0.07, "metal", "hole", 0, -0.0365, -0.1725);   // 탄창이 빠졌을 때 보이는 입구
      MK.side([[-0.207, -0.02], [-0.139, -0.02], [-0.136, -0.079], [-0.204, -0.073]], 0.027, "metal", "dark", 0, 0.003); MK.side([[-0.209, -0.072], [-0.133, -0.0785], [-0.133, -0.0845], [-0.209, -0.078]], 0.03, "poly", P2, 0, 0.002);
      both(sg => { for (let i = 0; i < 2; i++) MK.box(0.0014, 0.028, 0.004, "metal", "hole", sg * 0.0136, -0.053, -0.187 + i * 0.03); screw(sg * 0.0198, -0.012, -0.225, 0.003); screw(sg * 0.0198, -0.012, -0.068, 0.003); });
      a.guard(0.017, 0.0028, -0.029, gz - 0.038); trig(gz - 0.041, -0.028);
      selector(-0.0198, -0.008, gz + 0.006);
      a.loft([[-0.052, -0.012, 0.034, 0.030, 3], [-0.03, -0.016, 0.034, 0.036, 3]], "poly", P);
      grip(gz, -0.024, -0.128, 0.037, 0.029, "poly", P, 0.3);
      // 조준경(전보다 가늘고 낮게): 앞 나팔·몸통·접안부 + 조절 손잡이 셋 + 고리 둘
      a.tube(0.0158, 0.0158, 0.27, "metal", "mid", 0, sy, -0.19, 20);
      a.tube(0.0158, 0.0255, 0.05, "metal", "mid", 0, sy, -0.35, 24); a.tube(0.0255, 0.0262, 0.06, "metal", "mid", 0, sy, -0.405, 24);
      a.tube(0.0208, 0.0158, 0.03, "metal", "mid", 0, sy, -0.045, 24); a.tube(0.0215, 0.0208, 0.055, "metal", "dark", 0, sy, -0.0025, 24);
      for (let i = 0; i < 9; i++) { const an = i * Math.PI * 2 / 9; a.push(new THREE.BoxGeometry(0.0035, 0.0014, 0.03), "metal", "hole", Math.cos(an) * 0.0212, sy + Math.sin(an) * 0.0212, 0.0, 0, 0, an + Math.PI / 2, 0); }   // 접안부 미끄럼 막이
      a.tube(0.0238, 0.0238, 0.002, "glass", "glass", 0, sy, -0.4345, 24); a.tube(0.0175, 0.0175, 0.002, "glass", "glass", 0, sy, 0.0252, 24);
      for (const [rr, zz] of [[0.0252, -0.435], [0.0196, 0.0252]]) a.push(new THREE.TorusGeometry(rr, 0.0019, 8, 28), "metal", "dark", 0, sy, zz);
      a.oct(0.032, 0.03, 0.034, "metal", "mid", 0, sy, -0.2, 0.3);
      a.tube(0.0105, 0.0105, 0.017, "metal", "dark", 0, sy + 0.023, -0.2, 16, 0); a.tube(0.0088, 0.0098, 0.004, "metal", "top", 0, sy + 0.0335, -0.2, 16, 0);
      both(sg => { a.tube(0.0095, 0.0095, 0.014, "metal", "dark", sg * 0.0225, sy, -0.2, 16, 0, Math.PI / 2); a.tube(0.0035, 0.0035, 0.0012, "metal", "hole", sg * 0.0299, sy, -0.2, 10, 0, Math.PI / 2); });
      for (const zz of [-0.275, -0.115]) {
        a.tube(0.0188, 0.0188, 0.016, "metal", "dark", 0, sy, zz, 22); a.side([[zz - 0.009, 0.046], [zz + 0.009, 0.046], [zz + 0.0075, sy - 0.012], [zz - 0.0075, sy - 0.012]], 0.017, "metal", "dark", 0, 0.002); a.oct(0.031, 0.01, 0.02, "metal", "dark", 0, 0.049, zz, 0.3);
        both(sg => { a.oct(0.007, 0.009, 0.014, "metal", "dark", sg * 0.0195, sy, zz, 0.3); a.tube(0.002, 0.002, 0.0016, "steel", "steel", sg * 0.0195, sy + 0.005, zz, 8, 0); });
      }
      // 노리쇠: 몸 뒤 마개 + 아래로 비스듬한 손잡이
      BK.tube(0.0115, 0.0105, 0.034, "steel", "steel", 0, by + 0.001, -0.046, 18); BK.tube(0.0045, 0.0045, 0.003, "metal", "hole", 0, by + 0.001, -0.028, 10);
      BK.push(new THREE.CylinderGeometry(0.0042, 0.0048, 0.036, 10), "steel", "steel", 0.032, by - 0.008, -0.10, 0, 0, Math.PI / 2 - 0.45, 0); BK.push(new THREE.SphereGeometry(0.0085, 14, 10), "steel", "blued", 0.0495, by - 0.0165, -0.10);
      info.ch = { x: 0.0495, y: by - 0.0165, z: -0.10, slide: 0.075 }; info.mag = { z: -0.172, y: -0.03, len: 0.05, curve: 0, d: 0.068, w: 0.0135 };
      // 뼈대 개머리: 가운데 뚫린 틀 + 볼받침 + 패드
      r.side([[-0.045, 0.012], [0.03, 0.008], [0.262, 0.004], [0.284, -0.004], [0.284, -0.108], [0.262, -0.116], [0.232, -0.108], [0.165, -0.067], [0.055, -0.046], [-0.02, -0.036], [-0.045, -0.028]], 0.038, "poly", ACC, 0, 0.006,
        [[[0.05, -0.013], [0.236, -0.016], [0.24, -0.022], [0.24, -0.082], [0.232, -0.086], [0.172, -0.050], [0.058, -0.032]]]);
      r.loft([[0.058, 0.014, 0.028, 0.014, 2.6], [0.072, 0.019, 0.036, 0.026, 2.8], [0.205, 0.018, 0.036, 0.026, 2.8], [0.222, 0.013, 0.028, 0.014, 2.6]], "poly", P2);
      both(sg => { r.tube(0.0045, 0.0045, 0.014, "steel", "blued", sg * 0.0175, 0.006, 0.10, 10, 0, Math.PI / 2); screw(sg * 0.0195, -0.095, 0.262, 0.003, r); });
      r.side([[0.283, 0.002], [0.30, -0.001], [0.303, -0.01], [0.303, -0.102], [0.298, -0.112], [0.283, -0.114]], 0.041, "poly", "dark", 0, 0.005); padRibs(0.0207, -0.10, -0.01, 0.294, 5);
    } else if (wid === "rifle") {
      // 12/22 1인칭 파도 다시 깎음(바탕 모델과 덧붙인 부품이 겹쳐 손잡이가 둘·탄창이 떠 있고 옆면이 상자 같던 것): 나무 덮개·나무 개머리의 보병 소총
      const by = 0.024;
      a.tube(0.0092, 0.0084, 0.13, "steel", "blued", 0, by, -0.425, 16); hider(by, -0.474, 0.012, 0.05);
      a.side([[-0.442, 0.052], [-0.418, 0.052], [-0.414, by - 0.004], [-0.42, by - 0.013], [-0.44, by - 0.013], [-0.446, by - 0.002]], 0.023, "metal", "dark", 0, 0.0025);   // 가늠쇠 받침
      a.tube(0.0062, 0.0062, 0.06, "steel", "blued", 0, 0.0475, -0.392, 12);
      a.loft([[-0.392, 0.017, 0.030, 0.030, 2.5], [-0.384, 0.0155, 0.041, 0.040, 2.7], [-0.31, 0.014, 0.045, 0.047, 2.8], [-0.215, 0.014, 0.046, 0.050, 2.9], [-0.202, 0.014, 0.044, 0.048, 3]], "poly", ACC);   // 아래 나무 덮개
      a.loft([[-0.374, 0.046, 0.026, 0.018, 2.4], [-0.366, 0.0465, 0.034, 0.025, 2.6], [-0.214, 0.0465, 0.036, 0.027, 2.6], [-0.204, 0.046, 0.033, 0.024, 2.6]], "poly", ACC);                                            // 위 나무 덮개
      a.oct(0.047, 0.004, 0.158, "metal", "hole", 0, 0.0355, -0.29, 0.2);                                                                                                                                       // 두 덮개 사이 홈
      a.loft([[-0.398, 0.018, 0.034, 0.036, 2.8], [-0.390, 0.018, 0.036, 0.038, 2.8]], "steel", "blued"); a.loft([[-0.206, 0.024, 0.047, 0.062, 3], [-0.193, 0.024, 0.047, 0.062, 3]], "metal", "dark");
      both(sg => { for (let i = 0; i < 4; i++) a.oct(0.002, 0.0055, 0.022, "metal", "hole", sg * 0.0172, 0.048, -0.352 + i * 0.036, 0.45); });
      a.sect([[-0.0195, 0.004], [0.0195, 0.004], [0.0195, 0.046], [0.013, 0.0605], [-0.013, 0.0605], [-0.0195, 0.046]], 0.288, "metal", "mid", -0.052, 0.0034);   // 위 몸통
      a.side([[-0.196, 0.012], [0.09, 0.012], [0.09, -0.002], [0.066, -0.021], [-0.088, -0.021], [-0.098, -0.034], [-0.184, -0.034], [-0.196, -0.012]], 0.034, "metal", "dark", 0, 0.003);      // 아래 몸통
      a.rail(0.17, 0.0615, -0.105, 0.017); ribs(4, 0.02, 0.002, 0.0612, 0.0, 0.05); a.oct(0.022, 0.006, 0.016, "metal", "dark", 0, 0.0615, 0.078, 0.3);
      both(sg => {
        groove(sg * 0.0197, 0.0125, -0.185, 0.082, 0.0014); a.pin(sg * 0.0175, 0.002, 0.07, 0.0028); a.pin(sg * 0.0175, 0.002, -0.182, 0.0028); a.pin(sg * 0.0175, -0.013, -0.062, 0.002); a.pin(sg * 0.0175, -0.013, -0.036, 0.002);
        a.side([[-0.178, -0.006], [-0.104, -0.006], [-0.108, -0.027], [-0.174, -0.027]], 0.0026, "metal", "mid", sg * 0.0174, 0.0008);
        a.side([[-0.15, 0.047], [0.07, 0.047], [0.078, 0.038], [0.07, 0.028], [-0.14, 0.028], [-0.15, 0.036]], 0.0026, "metal", "top", sg * 0.0198, 0.0009);   // 옆 덧판
      });
      a.box(0.003, 0.015, 0.066, "metal", "hole", 0.0208, 0.0375, -0.085); BK.box(0.003, 0.012, 0.056, "steel", "steel", 0.0204, 0.0375, -0.085);
      BK.push(new THREE.CylinderGeometry(0.0044, 0.0044, 0.022, 10), "steel", "blued", 0.029, 0.048, -0.058, 0, 0, Math.PI / 2, 0); BK.push(new THREE.BoxGeometry(0.0085, 0.0105, 0.013), "steel", "steel", 0.0415, 0.048, -0.058);
      info.ch = { x: 0.0415, y: 0.048, z: -0.058, slide: 0.06 };
      selector(-0.0177, -0.004, gz + 0.012); a.push(new THREE.BoxGeometry(0.003, 0.016, 0.009), "steel", "blued", -0.0186, 0.0, -0.094, 0, 0, 0, 0);
      mag(-0.142, -0.026, 0.146, 0.056, 0.027, 0.036); both(sg => { for (let i = 0; i < 3; i++) { const t = 0.28 + i * 0.22; MK.oct(0.0018, 0.005, 0.036, "metal", "mid", sg * 0.0141, -0.026 - 0.146 * t, -0.142 - 0.036 * t * t, 0.3); } });
      a.guard(0.0165, 0.0028, -0.0205, gz - 0.037); trig(gz - 0.041, -0.019);
      grip(gz, -0.015, -0.125, 0.036, 0.029, "poly", ACC, 0.3);
      r.loft([[0.086, 0.020, 0.030, 0.044, 3], [0.10, 0.018, 0.034, 0.048, 2.7], [0.15, 0.010, 0.036, 0.058, 2.5], [0.21, -0.005, 0.039, 0.080, 2.5], [0.26, -0.019, 0.041, 0.106, 2.6], [0.286, -0.024, 0.041, 0.114, 2.8]], "poly", ACC);   // 나무 개머리
      r.loft([[0.285, -0.024, 0.043, 0.117, 2.9], [0.298, -0.025, 0.043, 0.117, 2.9], [0.303, -0.026, 0.038, 0.108, 2.8]], "poly", "dark"); padRibs(0.0216, -0.07, 0.022, 0.294, 5);
      loop(-0.077, 0.262, 0.009, r); loop(-0.011, -0.372, 0.008); both(sg => screw(sg * 0.0188, 0.004, 0.17, 0.003, r));
      sightZ = { r: 0.045, f: -0.43, y: 0.088, e: 0.17 };
    } else if (wid === "carbine") {
      // 12/22 1인칭 물총새 다시 깎음: 바탕 모델이 세로로 0.38 이라 왼손이 탄창 옆 아래로 숨던 것 → 둥근 골 덮개를 왼손이 감싸는 짧은 소총. 운반 손잡이·올리브 덮개는 물총새 그대로
      const by = 0.024;
      a.tube(0.0088, 0.0082, 0.12, "steel", "blued", 0, by, -0.375, 16); hider(by, -0.422, 0.0118, 0.046);
      a.side([[-0.385, by + 0.012], [-0.371, by + 0.012], [-0.369, by - 0.012], [-0.387, by - 0.012]], 0.022, "metal", "dark", 0, 0.002);
      a.loft([[-0.362, by, 0.034, 0.038, 2.6], [-0.354, by, 0.043, 0.050, 3], [-0.20, by, 0.045, 0.054, 3], [-0.176, by, 0.043, 0.052, 3]], "poly", ACC);
      for (let i = 0; i < 6; i++) { const zz = -0.338 + i * 0.027; a.loft([[zz - 0.0045, by, 0.044, 0.052, 3], [zz - 0.003, by, 0.0468, 0.0555, 3], [zz + 0.003, by, 0.0468, 0.0555, 3], [zz + 0.0045, by, 0.044, 0.052, 3]], "poly", P2); }
      a.loft([[-0.177, by, 0.046, 0.055, 2.8], [-0.164, by, 0.046, 0.055, 2.8]], "metal", "dark");
      a.rail(0.17, 0.0545, -0.268, 0.016);
      a.sect([[-0.0185, 0.004], [0.0185, 0.004], [0.0185, 0.044], [0.0115, 0.0605], [-0.0115, 0.0605], [-0.0185, 0.044]], 0.242, "metal", "mid", -0.044, 0.0032);   // 위 몸통
      a.side([[-0.164, 0.012], [0.074, 0.012], [0.074, -0.006], [0.05, -0.02], [-0.045, -0.02], [-0.052, -0.044], [-0.126, -0.044], [-0.134, -0.018], [-0.164, -0.008]], 0.033, "metal", "dark", 0, 0.003);   // 아래 몸통 + 탄창 구멍
      both(sg => {
        groove(sg * 0.0187, 0.0125, -0.155, 0.068, 0.0014); a.pin(sg * 0.017, 0.003, 0.058, 0.0028); a.pin(sg * 0.017, 0.003, -0.146, 0.0028); a.pin(sg * 0.017, -0.012, 0.03, 0.002);
        a.side([[-0.128, -0.018], [-0.056, -0.018], [-0.058, -0.038], [-0.124, -0.038]], 0.0026, "metal", "mid", sg * 0.0168, 0.0008);   // 탄창 구멍 옆 덧판
        a.box(0.0016, 0.0018, 0.10, "metal", "hole", sg * 0.0187, 0.034, 0.0);
      });
      a.box(0.003, 0.016, 0.062, "metal", "hole", 0.0182, 0.032, -0.055); BK.box(0.003, 0.013, 0.052, "steel", "steel", 0.0176, 0.032, -0.055);
      BK.push(new THREE.CylinderGeometry(0.0044, 0.0044, 0.02, 10), "steel", "blued", 0.027, 0.045, -0.03, 0, 0, Math.PI / 2, 0); BK.push(new THREE.BoxGeometry(0.008, 0.01, 0.013), "steel", "steel", 0.0385, 0.045, -0.03);
      info.ch = { x: 0.0385, y: 0.045, z: -0.03, slide: 0.06 };
      selector(-0.017, -0.004, gz + 0.006); a.push(new THREE.BoxGeometry(0.003, 0.016, 0.009), "steel", "blued", -0.0178, 0.0, -0.045, 0, 0, 0, 0);
      mag(-0.09, -0.036, 0.135, 0.052, 0.026, 0.03); both(sg => { for (let i = 0; i < 3; i++) { const t = 0.3 + i * 0.22; MK.oct(0.0018, 0.005, 0.034, "metal", "mid", sg * 0.0136, -0.036 - 0.135 * t, -0.09 - 0.03 * t * t, 0.3); } });
      a.guard(0.0155, 0.0027, -0.0195, gz - 0.034); trig(gz - 0.038, -0.018);
      grip(gz, -0.014, -0.122, 0.035, 0.028, "poly", ACC, 0.3);
      // 운반 손잡이: 낮은 아치. 가늠자가 그 위에 얹혀 조준할 때도 그대로 보임(12/23)
      a.side([[-0.115, 0.058], [0.052, 0.058], [0.058, 0.07], [0.05, 0.0815], [-0.098, 0.0815], [-0.112, 0.072]], 0.0135, "metal", "mid", 0, 0.003, [[[-0.092, 0.0645], [0.03, 0.0645], [0.033, 0.0715], [0.027, 0.0748], [-0.084, 0.0748], [-0.092, 0.0712]]]);
      for (let i = 0; i < 9; i++) a.box(0.0085, 0.0012, 0.0022, "metal", "hole", 0, 0.0816, -0.088 + i * 0.0125);
      // 늘이는 개머리: 관 + 삼각 뼈대
      r.tube(0.0135, 0.0135, 0.14, "metal", "dark", 0, 0.03, 0.14, 18); r.tube(0.0165, 0.0165, 0.007, "steel", "blued", 0, 0.03, 0.08, 18);
      r.side([[0.142, 0.05], [0.27, 0.05], [0.284, 0.042], [0.284, -0.062], [0.266, -0.07], [0.246, -0.062], [0.206, -0.008], [0.142, 0.006]], 0.035, "poly", P, 0, 0.005, [[[0.226, 0.008], [0.262, 0.01], [0.262, -0.044], [0.252, -0.044]]]);
      r.side([[0.283, 0.048], [0.298, 0.045], [0.3, 0.036], [0.3, -0.058], [0.283, -0.066]], 0.038, "poly", "dark", 0, 0.004); padRibs(0.0192, -0.05, 0.035, 0.292, 5);
      loop(-0.002, 0.066, 0.008);
      sightZ = { r: 0.036, f: -0.378, y: 0.0945, e: 0.17 };
    } else if (wid === "pistol") {
      // 참새: 위 슬라이드(밝은 회색)·아래 프레임(올리브) 두 톤, 앞은 비스듬히, 뒤쪽 홈 줄, 총구 구멍, 휜 방아쇠울, 기운 손잡이
      const hs = Math.min(H * 0.3, 0.05 * s), ys = top - hs, ws = 0.022 * s;
      BK.side([[z1, ys], [z1, top - 0.004 * s], [z1 - 0.005 * s, top], [z0 + 0.04 * s, top], [z0, top - hs * 0.45], [z0, ys]], ws, "metal", "mid", 0, 0.0022 * s);
      for (let i = 0; i < 6; i++) both(sg => BK.box(0.0012, hs * 0.62, 0.0022 * s, "metal", "hole", sg * (ws / 2 + 0.0002), ys + hs * 0.52, z1 - 0.008 * s - i * 0.0055 * s));
      BK.box(0.002, hs * 0.35, 0.03 * s, "metal", "hole", ws / 2 + 0.0003, ys + hs * 0.62, z0 + L * 0.48);   // 탄피 나가는 창
      BK.tube(0.0048 * s, 0.0048 * s, 0.003, "metal", "hole", 0, ys + hs * 0.42, z0 - 0.0012);              // 총구 구멍
      info.ch = { x: 0, y: top, z: z1 - 0.02 * s, slide: 0.028 * s };
      const yf = ys - 0.018 * s;
      a.side([[z0 + 0.012 * s, ys], [z1 - 0.012 * s, ys], [z1 - 0.012 * s, yf], [gz + 0.02 * s, yf - 0.002 * s], [z0 + 0.03 * s, yf + 0.002 * s], [z0 + 0.012 * s, ys - 0.008 * s]], ws * 0.96, "poly", P, 0, 0.002 * s);
      grip(gz + 0.008 * s, yf + 0.004 * s, bot, 0.034 * s, ws * 1.12, "poly", P, 0.3);
      if (vm) {   // 손잡이 속 탄창(손잡이 기울기 그대로) + 아래로 살짝 나온 밑판
        const zc = gz + 0.008 * s, yT = yf + 0.002 * s, yB = bot - 0.004 * s, dz = (yT - yB) * Math.tan(0.3), hd = 0.011 * s;
        MK.side([[zc - hd, yT], [zc + hd, yT], [zc + hd + dz, yB], [zc - hd + dz, yB]], ws * 0.86, "metal", "dark", 0, 0.0012 * s);
        MK.box(ws * 1.18, 0.006 * s, 0.03 * s, "metal", "mid", 0, yB - 0.002 * s, zc + dz);
        info.mag = { z: zc, y: yT, len: yT - yB, curve: -dz, d: 0.022 * s };
      }
      a.guard(0.013 * s, 0.0026 * s, yf + 0.001 * s, gz - 0.027 * s);
      a.box(0.003 * s, 0.012 * s, 0.004 * s, "metal", "dark", 0, yf - 0.006 * s, gz - 0.025 * s);
      both(sg => { a.pin(sg * (ws * 0.48 + 0.0005), yf + 0.008 * s, gz - 0.005 * s, 0.0022 * s); a.pin(sg * (ws * 0.48 + 0.0005), yf + 0.008 * s, z0 + 0.06 * s, 0.0022 * s); });
      if (D) {
        const xf = ws * 0.48 + 0.0006;
        BK.tube(0.0026 * s, 0.0026 * s, 0.002, "steel", "steel", 0, ys + hs * 0.56, z1 + 0.0004, 10);                      // 슬라이드 뒷면 공이 구멍판
        BK.box(ws * 0.5, 0.0012 * s, 0.001, "metal", "hole", 0, ys + hs * 0.2, z1 + 0.0003);
        both(sg => BK.box(0.0012, 0.0014 * s, L * 0.5, "metal", "hole", sg * (ws / 2 + 0.0002), ys + hs * 0.16, z0 + L * 0.42));   // 슬라이드 옆 긴 홈
        BK.box(0.0022 * s, hs * 0.2, 0.016 * s, "steel", "steel", ws / 2 + 0.0006, ys + hs * 0.5, z0 + L * 0.6);            // 갈퀴
        a.push(new THREE.BoxGeometry(0.0024 * s, 0.004 * s, 0.024 * s), "steel", "blued", -(xf + 0.001 * s), yf + 0.0125 * s, gz - 0.02 * s, 0.1, 0, 0, 0);   // 슬라이드 멈치(왼쪽)
        a.push(new THREE.CylinderGeometry(0.003 * s, 0.003 * s, 0.003, 10), "steel", "blued", -xf, yf + 0.004 * s, gz + 0.004 * s, 0, 0, Math.PI / 2, 0);     // 탄창 멈치
        both(sg => { screw(sg * (ws * 0.56 + 0.0008), (yf + bot) / 2 + 0.012 * s, gz + 0.016 * s, 0.0026 * s); groove(sg * xf, yf + 0.0015 * s, z0 + 0.03 * s, gz - 0.035 * s, 0.0012 * s); });
        for (let i = 0; i < 3; i++) a.box(ws * 0.7, 0.0016 * s, 0.0032 * s, "metal", "hole", 0, yf - 0.0002, z0 + 0.03 * s + i * 0.007 * s);   // 프레임 아래 레일 홈
      }
      sightZ = { r: z1 - 0.012 * s, f: z0 + 0.012 * s, y: top + 0.0098, e: 0.3 };
    } else if (wid === "smg") {
      // 벌떼: 위가 좁아지는 단면 몸통 + 앞 통풍 구멍 줄 + 짧은 총열·소염기 + 오른쪽에 접힌 철사 개머리
      const w = 0.04 * s, hR = Math.min(H * 0.32, 0.06 * s), yb = top - hR, zA = z0 + 0.14 * L, zB = z0 + 0.78 * L;
      a.sect([[-w / 2, yb], [w / 2, yb], [w / 2, top - hR * 0.38], [w * 0.27, top], [-w * 0.27, top], [-w / 2, top - hR * 0.38]], zB - zA, "metal", "mid", (zA + zB) / 2);
      for (let i = 0; i < 5; i++) both(sg => a.tube(0.0042 * s, 0.0042 * s, 0.003, "metal", "hole", sg * (w / 2 + 0.0004), yb + hR * 0.45, z0 + L * (0.19 + i * 0.05), 10, 0, Math.PI / 2));
      a.oct(w * 0.95, 0.005 * s, zB - zA, "metal", "dark", 0, yb - 0.002 * s, (zA + zB) / 2);
      a.tube(0.0085 * s, 0.0085 * s, zA - z0 + 0.01, "steel", "blued", 0, yb + hR * 0.42, (z0 + zA) / 2);
      hider(yb + hR * 0.42, z0 + 0.012 * s, 0.012 * s, 0.035 * s);
      const yl = yb - 0.022 * s;
      a.side([[gz - 0.07 * s, yb], [zB, yb], [zB, yl + 0.006 * s], [zB - 0.01 * s, yl], [gz - 0.07 * s, yl]], w * 0.86, "poly", P, 0, 0.002 * s);
      grip(gz, yl + 0.004 * s, bot, 0.034 * s, w * 0.78, "poly", ACC, 0.22);
      mag(gz - 0.07 * s, yl + 0.002 * s, Math.max(H * 0.75, 0.13 * s), 0.026 * s, 0.024 * s, 0.004 * s);
      a.guard(0.014 * s, 0.0028 * s, yl + 0.001 * s, gz - 0.035 * s);
      if (vm) trig(gz - 0.038 * s, yl + 0.001 * s);
      BK.tube(0.0055 * s, 0.0055 * s, 0.014 * s, "steel", "steel", 0, top + 0.004 * s, zB - 0.05 * s, 10, 0);   // 장전 손잡이
      info.ch = { x: 0, y: top + 0.012 * s, z: zB - 0.05 * s, slide: 0.04 * s };
      // 접은 철사 개머리: 뒤 경첩 + 오른쪽 옆을 따라 앞으로 두 줄 + 앞 끝 어깨받침
      const xs = w / 2 + 0.006 * s, sl = 0.36 * L;
      if (vm) a.oct(0.009, hR * 0.72, 0.012, "metal", "dark", xs - 0.0015, yb + hR * 0.42, zB - 0.012, 0.3); else a.tube(0.005 * s, 0.005 * s, hR * 0.9, "metal", "dark", xs, yb + hR * 0.45, zB - 0.004 * s, 8, 0);
      for (const yy of [top - hR * 0.25, yb + hR * 0.12]) a.tube(0.0026 * s, 0.0026 * s, sl, "metal", "dark", xs, yy, zB - sl / 2, 6);
      a.side([[zB - sl - 0.006 * s, top - hR * 0.1], [zB - sl + 0.008 * s, top - hR * 0.1], [zB - sl + 0.006 * s, yb], [zB - sl - 0.008 * s, yb]], 0.008 * s, "metal", "dark", xs);
      a.rail(L * 0.3, top + 0.0025, z0 + L * 0.5, 0.014 * s);
      if (D) {
        const xb = w / 2 + 0.0005, ym = yb + hR * 0.3;
        a.tube(0.0095 * s, 0.0095 * s, 0.005 * s, "steel", "steel", 0, yb + hR * 0.45, zB + 0.002 * s, 12);                 // 뒤 마개(사수 쪽에서 보임)
        a.box(0.011 * s, 0.0014 * s, 0.001, "metal", "hole", 0, yb + hR * 0.45, zB + 0.0048 * s);
        a.box(0.002, hR * 0.24, 0.036 * s, "metal", "hole", xb, yb + hR * 0.5, zB - 0.085 * s);                             // 탄피 배출구(오른쪽) + 속 노리쇠
        BK.box(0.0022, hR * 0.18, 0.03 * s, "steel", "steel", xb - 0.0012, yb + hR * 0.5, zB - 0.085 * s);
        selector(-xb, ym, gz + 0.004 * s);
        both(sg => { groove(sg * xb, yb + hR * 0.12, zA + 0.012 * s, zB - 0.012 * s); screw(sg * xb, ym + hR * 0.3, zB - 0.02 * s, 0.0028 * s); screw(sg * (w * 0.43 + 0.0006), yl + 0.009 * s, gz - 0.058 * s, 0.0026 * s); });
        ribs(4, w * 0.5, 0.002 * s, top + 0.0008 * s, zB - 0.045 * s, zB - 0.006 * s);                                       // 덮개 뒤쪽 미끄럼 막이 골
        a.box(0.0045 * s, 0.009 * s, 0.012 * s, "steel", "blued", w * 0.43 + 0.002 * s, yl + 0.012 * s, gz - 0.047 * s);     // 탄창 멈치
        loop(yb - 0.001 * s, zA + 0.012 * s, 0.007 * s);
        both(sg => { for (let i = 0; i < 2; i++) MK.oct(0.0018, 0.004 * s, 0.016 * s, "metal", "mid", sg * 0.0126 * s, yl - 0.03 * s - i * 0.045 * s, gz - 0.07 * s, 0.3); });
      }
      sightZ = { r: zB - 0.018, f: zA + 0.012, y: top + 0.0248, e: 0.175 };
    } else if (wid === "shotgun") {
      // 바위깨기: 굵은 관 탄창 + 골 진 펌프(왼손 자리) + 모따기 몸통 덮개 + 위 통풍 띠 + 테이퍼 개머리와 패드
      const ty = top - H * 0.42;
      a.tube(0.015 * s, 0.015 * s, 0.56 * L, "steel", "blued", 0, ty, z0 + 0.34 * L, 12);
      const pz = z0 + 0.4 * L, RW = 0.0215;   // RW = 몸통 반폭
      BK.tube(0.026 * s, 0.026 * s, 0.2 * L, "poly", ACC, 0, ty, pz, 14);
      for (let i = 0; i < 6; i++) BK.tube(0.0272 * s, 0.0272 * s, 0.005 * s, "poly", P2, 0, ty, pz - 0.08 * L + i * 0.032 * L, 14);
      info.pump = { z: pz, y: ty, slide: 0.075 * s }; info.port = { x: 0, y: top - H * 0.5, z: z1 - 0.37 * L };   // 아래 탄 넣는 곳(실제 펌프 산탄총처럼 아래에서 밀어 넣음)
      a.side([[z1 - 0.46 * L, top - H * 0.02], [z1 - 0.2 * L, top - H * 0.02], [z1 - 0.18 * L, top - H * 0.15], [z1 - 0.18 * L, top - H * 0.5], [z1 - 0.46 * L, top - H * 0.5], [z1 - 0.48 * L, top - H * 0.2]], RW * 2, "metal", "mid", 0, 0.006);
      { a.tube(0.0122, 0.0112, 0.45, "steel", "blued", 0, top - H * 0.15, -0.405, 20); for (const zz of [-0.60, -0.50, -0.40, -0.30]) a.box(0.005, 0.012, 0.006, "metal", "dark", 0, top - 0.0065, zz); }   // 총열 + 띠 받침
      a.box(0.003, H * 0.14, 0.05 * s, "metal", "hole", RW + 0.0005, top - H * 0.2, z1 - 0.34 * L);   // 탄 넣는 창
      a.rail(0.6 * L, top + 0.002, z0 + 0.36 * L, 0.01 * s);
      a.tube(0.019 * s, 0.019 * s, 0.03 * s, "steel", "blued", 0, top - H * 0.15, z0 - 0.008 * s, 12);
      a.tube(0.008 * s, 0.008 * s, 0.002, "metal", "hole", 0, top - H * 0.15, z0 - 0.024 * s);
      both(sg => { a.pin(sg * (RW + 0.0006), top - H * 0.14, z1 - 0.42 * L); a.pin(sg * (RW + 0.0006), top - H * 0.38, z1 - 0.26 * L); });
      r.loft([[0.026, 0.020, 0.036, 0.056, 3], [0.036, 0.016, 0.034, 0.052, 2.7], [0.062, 0.002, 0.031, 0.045, 2.3], [0.092, -0.010, 0.032, 0.050, 2.3], [0.125, -0.016, 0.037, 0.078, 2.5], [0.155, -0.021, 0.041, 0.104, 2.6], [0.176, -0.023, 0.042, 0.112, 2.8]], "poly", STK);   // 잡는 목이 잘록한 나무 개머리
      r.loft([[0.175, -0.023, 0.044, 0.115, 2.9], [0.188, -0.024, 0.044, 0.115, 2.9], [0.194, -0.025, 0.038, 0.105, 2.8]], "poly", "dark");
      if (D) {
        const xr = RW + 0.0006, rA = z1 - 0.46 * L, rB = z1 - 0.19 * L;
        a.side([[z0 + 0.05 * L - 0.008 * s, top - H * 0.02], [z0 + 0.05 * L + 0.008 * s, top - H * 0.02], [z0 + 0.05 * L + 0.008 * s, ty - 0.017 * s], [z0 + 0.05 * L - 0.008 * s, ty - 0.017 * s]], 0.012 * s, "steel", "blued", 0, 0.002 * s);   // 총열·관 탄창 묶음쇠
        a.tube(0.0165 * s, 0.0165 * s, 0.012 * s, "steel", "steel", 0, ty, z0 + 0.06 * L - 0.012 * s, 12);                   // 관 탄창 마개
        BK.box(0.0024, H * 0.1, 0.044 * s, "steel", "steel", RW - 0.0008, top - H * 0.2, z1 - 0.34 * L);               // 창 속 노리쇠
        a.guard(0.016 * s, 0.003 * s, top - H * 0.5 + 0.001 * s, z1 - 0.235 * L);
        a.side([[z1 - 0.225 * L, top - H * 0.5], [z1 - 0.215 * L, top - H * 0.5], [z1 - 0.212 * L, top - H * 0.5 - 0.011 * s], [z1 - 0.22 * L, top - H * 0.5 - 0.013 * s]], 0.003 * s, "steel", "blued", 0, 0.0008 * s);   // 방아쇠
        a.push(new THREE.CylinderGeometry(0.0036 * s, 0.0036 * s, RW * 2 + 0.002, 10), "steel", "steel", 0, top - H * 0.44, z1 - 0.2 * L, 0, 0, Math.PI / 2, 0);   // 가로 안전 단추
        both(sg => { groove(sg * xr, top - H * 0.3, rA + 0.01 * s, rB - 0.006 * s); screw(sg * xr, top - H * 0.42, rA + 0.02 * s, 0.003 * s); });
        ribs(5, RW, 0.0018 * s, top - H * 0.02 + 0.0006 * s, rB - 0.07 * s, rB - 0.012 * s);                            // 몸통 위 뒤쪽 골
        loop(ty - 0.016 * s, z0 + 0.05 * L, 0.008 * s);
        loop(-0.0735, 0.16, 0.009 * s, r);
        both(sg => screw(sg * (0.0195), -0.03, z1 - 0.03 * L, 0.0032 * s, r));
        padRibs(0.0221, bot + H * 0.18, top - H * 0.25, z1 + 0.007 * s, 5);
      }
      fore = { z: pz, y: ty - 0.026 * s };
      sightZ = { r: z1 - 0.195 * L, f: z0 + 0.022, y: top + 0.019, e: 0.19 };
    } else if (wid === "revolver") {
      // 소라(12/14): 굵은 총열 + 위 띠(통풍 홈) + 아래 밀대 덮개, 창 뚫린 몸통 + 홈 6줄 실린더, 뒤로 휜 공이치기, 많이 기운 손잡이(모래색 판)
      const by = top - 0.019 * s, br = 0.0092 * s, zb1 = z0 + 0.142 * s;
      const zc0 = zb1 + 0.004 * s, zc1 = zc0 + 0.062 * s, cyY = top - 0.03 * s, cr = Math.min(W / 2, 0.0215 * s), yF = top - 0.066 * s, Wf = 0.026 * s;
      a.tube(br, br, zb1 - z0, "steel", "blued", 0, by, (z0 + zb1) / 2, 16);
      a.oct(0.0095 * s, 0.006 * s, zb1 - z0 - 0.003 * s, "metal", "dark", 0, by + br + 0.0005 * s, (z0 + zb1) / 2 + 0.0015 * s, 0.3);   // 위 띠
      for (let i = 0; i < 7; i++) a.box(0.0068 * s, 0.0012 * s, 0.0065 * s, "metal", "hole", 0, by + br + 0.003 * s, z0 + 0.022 * s + i * 0.016 * s);   // 띠 위 통풍 홈
      a.side([[z0 + 0.003 * s, by - br * 0.4], [zb1, by - br * 0.4], [zb1, by - br - 0.012 * s], [z0 + 0.014 * s, by - br - 0.012 * s], [z0 + 0.003 * s, by - br - 0.005 * s]], 0.0145 * s, "metal", "mid", 0, 0.0018 * s);   // 밀대 덮개
      a.tube(br * 0.98, br * 0.98, 0.003 * s, "metal", "dark", 0, by, z0 - 0.0005 * s, 16);
      a.tube(br * 0.42, br * 0.42, 0.002, "metal", "hole", 0, by, z0 - 0.0022 * s, 12);   // 총구 구멍
      // 몸통: 실린더 창(구멍) + 위 띠 + 아래 틀 + 뒤 공이치기 자리
      a.side([[zb1 - 0.012 * s, top - 0.006 * s], [zc1 + 0.012 * s, top - 0.001 * s], [zc1 + 0.022 * s, top - 0.012 * s], [zc1 + 0.036 * s, top - 0.03 * s], [zc1 + 0.038 * s, top - 0.05 * s], [zc1 + 0.03 * s, yF], [zc0 - 0.006 * s, yF], [zb1 - 0.012 * s, by - br - 0.014 * s]], Wf, "metal", "mid", 0, 0.0022 * s,
        [[[zc0, top - 0.008 * s], [zc1, top - 0.008 * s], [zc1, top - 0.054 * s], [zc0, top - 0.054 * s]]]);
      // 실린더: 몸 + 앞뒤 모따기 + 홈 6줄 + 앞면 약실 구멍 + 가운데 축
      BK.tube(cr, cr, zc1 - zc0 - 0.006 * s, "steel", "steel", 0, cyY, (zc0 + zc1) / 2, 18);
      BK.tube(cr, cr * 0.9, 0.003 * s, "steel", "blued", 0, cyY, zc0 + 0.0015 * s, 18);
      BK.tube(cr * 0.9, cr, 0.003 * s, "steel", "blued", 0, cyY, zc1 - 0.0015 * s, 18);
      info.cyl = { y: cyY, z: (zc0 + zc1) / 2, r: cr, z0: zc0, z1: zc1 };
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + Math.PI / 6; BK.push(new THREE.BoxGeometry(0.0056 * s, 0.003 * s, (zc1 - zc0) * 0.58), "metal", "hole", Math.cos(an) * cr * 0.94, cyY + Math.sin(an) * cr * 0.94, zc0 + (zc1 - zc0) * 0.6, 0, 0, an + Math.PI / 2, 0); }
      for (let i = 0; i < 6; i++) { const an = i * Math.PI / 3 + Math.PI / 2; BK.tube(0.0042 * s, 0.0042 * s, 0.0015 * s, "metal", "hole", Math.cos(an) * cr * 0.6, cyY + Math.sin(an) * cr * 0.6, zc0 - 0.0002, 10); }
      BK.tube(0.0034 * s, 0.0034 * s, 0.004 * s, "metal", "pin", 0, cyY, zc0 - 0.0015 * s, 10);
      // 공이치기(뒤로 휜 꼬리 + 미끄럼 홈)
      const zh = zc1 + 0.012 * s;
      a.side([[zh, top - 0.022 * s], [zh + 0.01 * s, top - 0.022 * s], [zh + 0.02 * s, top - 0.007 * s], [zh + 0.03 * s, top + 0.002 * s], [zh + 0.027 * s, top + 0.006 * s], [zh + 0.016 * s, top + 0.001 * s], [zh + 0.002 * s, top - 0.006 * s]], 0.0072 * s, "metal", "dark", 0, 0.0012 * s);
      for (let i = 0; i < 3; i++) a.box(0.0076 * s, 0.0012 * s, 0.0016 * s, "metal", "hole", 0, top + 0.0045 * s - i * 0.0018 * s, zh + 0.0275 * s - i * 0.0028 * s);
      // 방아쇠울·방아쇠
      a.guard(0.0125 * s, 0.0024 * s, yF + 0.001 * s, zc1 - 0.004 * s);
      a.side([[zc1 - 0.008 * s, yF], [zc1 - 0.003 * s, yF], [zc1 - 0.001 * s, yF - 0.009 * s], [zc1 - 0.004 * s, yF - 0.012 * s], [zc1 - 0.007 * s, yF - 0.008 * s]], 0.003 * s, "metal", "dark", 0, 0.0008 * s);
      // 손잡이: 휜 바나나 모양(앞 손가락 홈·뒤 혹) 짙은 몸 + 양옆 모래색 판(가운데 나사) + 아래 금속 테
      const g0 = zc1 + 0.01 * s, gyT = yF + 0.002 * s, gk = (gyT - bot) / 0.079, G = (dz, dy) => [g0 + dz * s, gyT + dy * gk * s];
      a.side([G(0, 0), G(0.006, -0.02), G(0.012, -0.045), G(0.022, -0.07), G(0.029, -0.079), G(0.058, -0.079), G(0.062, -0.073), G(0.05, -0.045), G(0.04, -0.02), G(0.034, -0.004), G(0.03, 0.008)], 0.026 * s, "poly", P, 0, 0.003 * s);
      for (const [dz, dy] of [[0.0085, -0.031], [0.016, -0.055]]) { const q = G(dz, dy); a.box(0.0268 * s, 0.0022 * s, 0.006 * s, "poly", P2, 0, q[1], q[0], -0.45); }   // 앞 손가락 홈
      both(sg => {
        a.side([G(0.009, -0.009), G(0.013, -0.03), G(0.02, -0.058), G(0.027, -0.07), G(0.052, -0.07), G(0.046, -0.045), G(0.037, -0.02), G(0.031, -0.009)], 0.004 * s, "poly", ACC, sg * (0.013 * s + 0.0012 * s), 0.0012 * s);
        const c = G(0.031, -0.04); a.pin(sg * (0.013 * s + 0.0034 * s), c[1], c[0], 0.0028 * s);
        a.pin(sg * (Wf / 2 + 0.0006), top - 0.044 * s, zc1 + 0.018 * s, 0.002 * s);   // 몸통 옆 나사
        a.pin(sg * (Wf / 2 + 0.0006), by - br - 0.006 * s, zb1 - 0.004 * s, 0.0018 * s);
      });
      { const q = G(0.044, -0.079); a.oct(0.028 * s, 0.004 * s, 0.03 * s, "metal", "dark", 0, q[1] + 0.0012 * s, q[0], 0.3); }   // 손잡이 아래 테
      a.box(0.003 * s, 0.006 * s, 0.01 * s, "metal", "pin", -(Wf / 2 + 0.0012 * s), top - 0.026 * s, zc1 + 0.01 * s);   // 실린더 여는 걸쇠(왼쪽)
      if (!vm) {   // 바닥·적 손: 가늠쇠 칼날 + 가늠자 홈(1인칭은 아래 공통 가늠)
        a.side([[z0 + 0.004 * s, by + br + 0.003 * s], [z0 + 0.02 * s, by + br + 0.003 * s], [z0 + 0.012 * s, by + br + 0.011 * s], [z0 + 0.006 * s, by + br + 0.011 * s]], 0.003 * s, "metal", "dark", 0, 0.0006 * s);
        both(sg => a.box(0.004 * s, 0.004 * s, 0.006 * s, "metal", "dark", sg * 0.004 * s, top + 0.001 * s, zc1 + 0.006 * s));
      }
      sightZ = { r: zc1 + 0.007 * s, f: z0 + 0.0125 * s, y: top + 0.0125, e: 0.3, fy: by + br + 0.002 * s };
    } else if (wid === "battle") {
      // 너울(12/14): 리브 감은 올리브 덮개 + 위로 드러난 가스관·가스 받침 + 굵은 각진 제동기(옆 구멍) + 골 진 위 덮개·긴 조정간 + 크게 휜 탄창 + 볼받침 달린 통 개머리
      const f = t => z0 + t * L, hy = top - 0.14 * H;
      const hA = f(0.24), hB = f(0.45), hw = 0.046, hh = 0.052, hy2 = hy - 0.004 * s;
      a.oct(hw, hh, hB - hA, "poly", ACC, 0, hy2, (hA + hB) / 2, 0.34);
      for (let i = 0; i < 9; i++) a.oct(hw * 1.05, hh * 1.05, 0.007 * s, "poly", P2, 0, hy2, hA + 0.022 * s + i * (hB - hA - 0.044 * s) / 8, 0.34);   // 손 미끄럼 막는 띠
      slots(3, hw / 2 + 0.0003, hy2 - hh * 0.12, hA + 0.03 * s, (hB - hA - 0.06 * s) / 3 + 0.004 * s, hh * 0.18, 0.026 * s);
      a.oct(hw * 0.82, hh * 0.82, 0.012 * s, "metal", "dark", 0, hy2, hA - 0.005 * s);   // 덮개 앞 테
      a.oct(hw * 0.86, hh * 0.86, 0.01 * s, "metal", "dark", 0, hy2, hB + 0.004 * s);
      a.tube(0.0095 * s, 0.0095 * s, hA - z0 + 0.01 * s, "steel", "blued", 0, hy, (z0 + hA) / 2, 14);   // 총열
      // 가스 받침 + 위 가스관(덮개 위까지)
      const gzB = f(0.13), gTop = hy2 + hh / 2 + 0.004 * s, gtY = gTop - 0.007 * s;
      a.side([[gzB - 0.014 * s, gTop], [gzB + 0.014 * s, gTop], [gzB + 0.016 * s, hy - 0.006 * s], [gzB + 0.01 * s, hy - 0.013 * s], [gzB - 0.012 * s, hy - 0.013 * s], [gzB - 0.016 * s, hy - 0.004 * s]], 0.026 * s, "metal", "dark", 0, 0.002 * s);
      a.tube(0.0068 * s, 0.0068 * s, hA - gzB + 0.004 * s, "steel", "steel", 0, gtY, (gzB + hA) / 2 + 0.002 * s, 12);
      a.rail(0.12 * L, hy2 + hh / 2 + 0.0025, (hA + hB) / 2 + 0.02 * L, 0.014 * s);
      if (!vm) a.side([[gzB - 0.006 * s, gTop], [gzB + 0.006 * s, gTop], [gzB + 0.002 * s, gTop + 0.03 * s], [gzB - 0.002 * s, gTop + 0.03 * s]], 0.006 * s, "metal", "dark", 0, 0.001 * s);   // 가늠쇠 기둥
      // 각진 제동기: 옆 구멍 3쌍 + 앞 구멍
      a.oct(0.03 * s, 0.027 * s, 0.062 * s, "steel", "blued", 0, hy, z0 + 0.027 * s, 0.32);
      both(sg => { for (let i = 0; i < 3; i++) a.box(0.002, 0.015 * s, 0.009 * s, "metal", "hole", sg * 0.0151 * s, hy, z0 + 0.006 * s + i * 0.017 * s); });
      a.box(0.016 * s, 0.002, 0.03 * s, "metal", "hole", 0, hy + 0.0136 * s, z0 + 0.018 * s);
      a.tube(0.0055 * s, 0.0055 * s, 0.002, "metal", "hole", 0, hy, z0 - 0.0045 * s, 10);
      // 몸통: 위 덮개(골) + 아래 몸(탄창 구멍) + 조정간 + 장전 손잡이
      const rE = f(0.74), tw = W * 1.3, tt = top + 0.002 * s, tb = top - H * 0.28, yR = top - H * 0.42;
      {   // 12/22 1인칭: 둥근 윗덮개(가로 골) + 옆 덧판
        const cap = [[-tw / 2, tb], [tw / 2, tb], [tw / 2, tt - 0.03]]; for (let i = 0; i <= 8; i++) { const q = i / 8 * Math.PI; cap.push([Math.cos(q) * tw * 0.47, tt - 0.027 + Math.sin(q) * 0.025]); } cap.push([-tw / 2, tt - 0.03]);
        a.sect(cap, rE - hB - 0.012, "metal", "mid", (hB + rE) / 2 + 0.002, 0.002);
        both(sg => a.side([[hB + 0.03, tb + 0.034], [rE - 0.03, tb + 0.034], [rE - 0.022, tb + 0.022], [rE - 0.03, tb + 0.01], [hB + 0.045, tb + 0.01], [hB + 0.03, tb + 0.02]], 0.0026, "metal", "top", sg * (tw / 2 + 0.0002), 0.0009));
      }
      for (let i = 0; i < 4; i++) a.box(tw * 0.66, 0.003 * s, 0.006 * s, "metal", "dark", 0, tt + 0.0008 * s, rE - 0.04 * s - i * 0.014 * s);
      a.side([[hB, tb + 0.002 * s], [rE, tb + 0.002 * s], [rE, yR + 0.012 * s], [rE - 0.02 * s, yR], [hB + 0.03 * s, yR], [hB, yR + 0.018 * s]], W * 1.16, "metal", "dark", 0, 0.002 * s);
      const xR = W * 0.58 + 0.0016 * s;
      a.side([[hB + 0.07 * s, tb + 0.007 * s], [rE - 0.035 * s, tb + 0.007 * s], [rE - 0.022 * s, tb - 0.004 * s], [rE - 0.038 * s, tb - 0.014 * s], [rE - 0.05 * s, tb - 0.004 * s], [hB + 0.07 * s, tb - 0.001 * s]], 0.003 * s, "metal", "mid", xR, 0.0007 * s);   // 긴 조정간(오른쪽)
      BK.tube(0.0042 * s, 0.0042 * s, 0.018 * s, "steel", "blued", tw / 2 + 0.008 * s, tt - 0.014 * s, hB + 0.035 * s, 8, 0, Math.PI / 2);
      BK.push(new THREE.SphereGeometry(0.0062 * s, 10, 8), "steel", "steel", tw / 2 + 0.018 * s, tt - 0.014 * s, hB + 0.035 * s);
      info.ch = { x: tw / 2 + 0.018 * s, y: tt - 0.014 * s, z: hB + 0.035 * s, slide: 0.07 * s };
      both(sg => { a.pin(sg * (W * 0.58 + 0.0006), tb - 0.012 * s, rE - 0.03 * s); a.pin(sg * (W * 0.58 + 0.0006), tb - 0.012 * s, hB + 0.03 * s); a.pin(sg * (hw / 2 + 0.0005), hy2 + hh * 0.3, hB - 0.012 * s); });
      a.box(0.002, 0.013 * s, 0.052 * s, "metal", "hole", tw / 2 + 0.0003, tb + 0.013 * s, hB + 0.1 * s);   // 탄피 나가는 창(오른쪽)
      both(sg => {
        a.oct(0.0016, 0.0024 * s, rE - hB - 0.03 * s, "metal", "hole", sg * (tw / 2 + 0.0002), tb + 0.003 * s, (hB + rE) / 2, 0.45);   // 위 덮개·아래 몸 이음 홈
        for (const [zz, yy] of [[hB + 0.05 * s, yR + 0.014 * s], [hB + 0.075 * s, yR + 0.014 * s], [rE - 0.05 * s, yR + 0.016 * s], [rE - 0.012 * s, tb - 0.03 * s]]) a.pin(sg * (W * 0.58 + 0.0006), yy, zz, 0.0026 * s);   // 리벳
      });
      if (!vm) both(sg => a.box(0.004 * s, 0.008 * s, 0.01 * s, "metal", "dark", sg * 0.005 * s, tt + 0.004 * s, hB + 0.02 * s));   // 가늠자 홈
      // 크게 휜 탄창(옆 골 3줄)
      const mz = f(0.56), mlen = H * 0.62, mcur = 0.07 * s;
      mag(mz, yR + 0.004 * s, mlen, 0.05 * s, 0.027 * s, mcur);
      both(sg => { for (let i = 0; i < 3; i++) { const t = 0.25 + i * 0.22; MK.oct(0.002, 0.006 * s, 0.034 * s, "metal", "mid", sg * 0.0142 * s, yR + 0.004 * s - mlen * t, mz - mcur * t * t - 0.003 * s, 0.3); } });
      // 손잡이·방아쇠울
      grip(gz, yR + 0.004 * s, bot + H * 0.08, 0.034 * s, 0.03 * s, "poly", ACC, 0.32);
      a.guard(0.017 * s, 0.003 * s, yR + 0.001 * s, gz - 0.046 * s);
      // 통 개머리 + 모래색 볼받침 + 옆 파인 판 + 패드
      const sTop = top - H * 0.11, sBot = bot + H * 0.27;
      r.loft([[rE - 0.008, 0.008, 0.032, 0.050, 3], [rE + 0.012, 0.004, 0.036, 0.054, 2.8], [rE + 0.07, -0.006, 0.038, 0.064, 2.7], [rE + 0.14, -0.022, 0.041, 0.096, 2.7], [z1 - 0.004, -0.030, 0.042, 0.112, 2.9]], "poly", P);
      r.loft([[rE + 0.07, 0.024, 0.026, 0.014, 2.5], [rE + 0.085, 0.028, 0.034, 0.026, 2.7], [z1 - 0.075, 0.026, 0.034, 0.026, 2.7], [z1 - 0.06, 0.021, 0.026, 0.014, 2.5]], "poly", ACC);
      r.loft([[z1 - 0.005, -0.030, 0.044, 0.115, 2.9], [z1 + 0.010, -0.031, 0.044, 0.115, 2.9], [z1 + 0.015, -0.032, 0.038, 0.106, 2.8]], "poly", "dark");
      { const lg = new THREE.TorusGeometry(0.009 * s, 0.0022 * s, 5, 12, Math.PI); lg.rotateZ(Math.PI); lg.rotateY(-Math.PI / 2); a.push(lg, "metal", "dark", 0, -0.077, z1 - 0.045 * L, 0, 0, 0, 0); }   // 멜빵 고리
      if (D) {
        const xb = W * 0.58 + 0.0006;
        selector(-xb, yR + 0.02 * s, gz - 0.004 * s);
        a.push(new THREE.BoxGeometry(0.004 * s, 0.02 * s, 0.006 * s), "steel", "blued", 0, yR - 0.008 * s, mz + 0.034 * s, -0.3, 0, 0, 0);   // 탄창 멈치 패들
        BK.box(0.0022, 0.01 * s, 0.046 * s, "steel", "steel", tw / 2 - 0.001, tb + 0.013 * s, hB + 0.1 * s);                 // 창 속 노리쇠
        a.oct(tw * 0.5, 0.008 * s, 0.018 * s, "metal", "dark", 0, tt + 0.003 * s, rE - 0.012 * s, 0.3);   // 덮개 뒤 걸쇠
        a.oct(hw * 0.5, 0.006 * s, 0.012 * s, "steel", "blued", 0, hy2 - hh / 2 - 0.002 * s, hA + 0.012 * s, 0.3);
        loop(hy2 - hh / 2 - 0.004 * s, hA + 0.012 * s, 0.008 * s);
        both(sg => { screw(sg * (0.0192), sTop - H * 0.2, rE + 0.1 * L, 0.0032 * s, r); });
        padRibs(0.0222, sBot + H * 0.06, sTop - H * 0.05, z1 + 0.006 * s, 5);
      }
      fore = { z: (hA + hB) / 2, y: hy2 - hh / 2 };
      sightZ = { r: hB + 0.022, f: gzB, y: top + 0.0225, e: 0.34, fy: gTop };
    }
    if (SG && sightZ && wid !== "battle" && wid !== "sniper") {   // 멀리서 보는 가늠쇠·가늠자: 낮은 받침과 기둥만(눈앞 조준용 고리는 1인칭만)
      const y0 = wid === "carbine" ? 0.0805 : wid === "shotgun" ? 0.068 : 0.0595, yf = wid === "shotgun" ? 0.068 : 0.034, zr = sightZ.r, zf = sightZ.f;
      a.side([[zr - 0.014, y0], [zr + 0.016, y0], [zr + 0.008, sightZ.y], [zr - 0.004, sightZ.y]], 0.02, "metal", "dark", 0, 0.0014);
      a.side([[zf - 0.014, yf], [zf + 0.014, yf], [zf + 0.005, sightZ.y], [zf - 0.004, sightZ.y]], 0.0115, "metal", "dark", 0, 0.0012);
    }
    if (vm && sightZ) gunSights(parent, wid, sightZ, top, a, wid === "pistol" || wid === "twin" ? BK : a, info);
    if (fore) parent.userData.fore = fore;
  }
  // 12/23 조준 자세 다시(재채점 '긴 막대 위 고리 하나, 뒤 가늠자는 150px 아래'): 눈 → 뒤 가늠자 → 앞 가늠쇠 끝 → 화면 한가운데(총알 자리)가 한 줄.
  // Z = { r: 뒤 가늠자 z, f: 앞 가늠쇠 z, y: 눈높이(총열에서 실제 2.5~5.6cm), e: 뒤 가늠자에서 눈까지, fy: 앞 받침 윗면 }. 가늠쇠 끝 = 정확히 y.
  // 뒤 가늠자는 두 벌: 평소(허리·장전)엔 깎은 쇠, 조준하면 눈앞이라 초점이 흐린 그림 한 장(그리기 +0: 서로 바꿔 보임)
  function gunSights(parent, wid, Z, top, a, SK, info) {
    const Y = Z.y, zr = Z.r, zf = Z.f, RS = gunKit(false, a.fx), both = fn => { fn(1); fn(-1); };
    const ringG = (r, t, K, z, tone = "dark", dz = 1) => K.push(new THREE.TorusGeometry(r, t, 8, 26).scale(1, 1, dz), "metal", tone, 0, Y, z, 0, 0, 0, 0);
    const post = (w, y0, d = 0.005, tone = "dark") => SK.side([[zf - d / 2 - 0.002, y0], [zf + d / 2 + 0.002, y0], [zf + d / 2, Y], [zf - d / 2, Y]], w, "metal", tone, 0, 0);   // 가늠쇠: 끝이 평평(모따기 없음)
    // 보호 날개 단면: 안쪽 선(왼쪽 위 → 가운데 아래)을 좌우로 뒤집어 잇고 두께 t 를 준 U·V 모양
    const mark = (w, h) => SK.push(new THREE.BoxGeometry(w, h, 0.0006), "poly", "#f4f0de", 0, Y - 0.0004 - h / 2, zf + 0.0034, 0.02, 0, 0, 0);   // 기둥 뒷면의 바랜 흰 칠: 어두운 배경에서도 끝이 보임
    const uCup = (pts, len, t = 0.002) => { const L = pts, R = pts.filter(p => p[0] < 0).reverse().map(p => [-p[0], p[1]]), I = L.concat(R), O = I.map((p, i) => [p[0] + Math.sign(p[0]) * t, p[1] - (i === 0 || i === I.length - 1 ? 0 : t)]).reverse(); SK.sect(I.concat(O).map(p => [p[0], Y + p[1]]), len, "poly", "hole", zf, 0.0004); };
    const knob = (x, y, z) => { RS.push(new THREE.CylinderGeometry(0.0042, 0.0042, 0.005, 14), "metal", "mid", x, y, z, 0, 0, Math.PI / 2, 0); RS.box(0.0012, 0.0055, 0.0012, "metal", "hole", x + Math.sign(x) * 0.0026, y, z); };
    let sd = null, blur = 0.001;   // sd(x, y) = 뒤 가늠자 모양까지의 거리(m, 안쪽 -). y 는 눈높이 기준
    const box2 = (x, y, cx, cy, hw, hh, r = 0.0008) => { const dx = Math.abs(x - cx) - hw + r, dy = Math.abs(y - cy) - hh + r; return Math.hypot(Math.max(dx, 0), Math.max(dy, 0)) + Math.min(Math.max(dx, dy), 0) - r; };
    const ann = (x, y, r, t) => Math.abs(Math.hypot(x, y) - r) - t;
    if (wid === "rifle") {   // 파도: 둥근 구멍 가늠자 + 거문고 모양 보호 날개 속 기둥
      a.side([[0.014, 0.0595], [0.07, 0.0595], [0.066, 0.068], [0.056, 0.0715], [0.034, 0.0715], [0.022, 0.066]], 0.021, "metal", "dark", 0, 0.0016);
      both(g => a.pin(g * 0.0107, 0.0655, 0.03, 0.0022)); knob(0.0135, 0.0672, zr + 0.004);
      RS.side([[zr - 0.004, 0.070], [zr + 0.004, 0.070], [zr + 0.0026, Y - 0.0082], [zr - 0.0026, Y - 0.0082]], 0.0072, "metal", "dark", 0, 0.0008); ringG(0.0086, 0.0019, RS, zr, "dark", 1.5);
      SK.side([[zf - 0.014, 0.05], [zf + 0.014, 0.05], [zf + 0.0075, Y - 0.017], [zf - 0.0075, Y - 0.017]], 0.0125, "metal", "dark", 0, 0.0012);
      uCup([[-0.0145, 0.0022], [-0.0142, -0.0035], [-0.0122, -0.0098], [-0.0072, -0.0146], [0, -0.0162]], 0.0125, 0.0024); post(0.0021, Y - 0.0175); mark(0.0015, 0.0046);   // 12/23 9차: 20m 적이 기둥·날개 뒤로 숨음 → 기둥 6할, 날개 간격 1.5배
      sd = (x, y) => Math.min(ann(x, y, 0.0086, 0.00175), box2(x, y, 0, -0.0145, 0.0034, 0.0048)); blur = 0.00105;
    } else if (wid === "carbine") {   // 물총새: 운반 손잡이 위 날개 달린 구멍 가늠자 + 세모 탑 위 벌어진 날개
      a.side([[zr - 0.02, 0.0805], [zr + 0.015, 0.0805], [zr + 0.013, 0.0855], [zr - 0.016, 0.0855]], 0.0225, "metal", "dark", 0, 0.0014);
      both(g => RS.side([[zr - 0.011, 0.084], [zr + 0.011, 0.084], [zr + 0.0085, Y + 0.0035], [zr + 0.003, Y + 0.0058], [zr - 0.005, Y + 0.0045]], 0.0022, "metal", "dark", g * 0.0118, 0.0006));
      RS.oct(0.0225, 0.0026, 0.009, "metal", "dark", 0, 0.0862, zr); knob(0.0148, 0.0885, zr);
      ringG(0.0064, 0.0016, RS, zr, "dark", 1.4); RS.box(0.005, 0.004, 0.0028, "metal", "dark", 0, Y - 0.0088, zr);
      a.side([[-0.399, 0.033], [-0.36, 0.033], [-0.371, 0.0765], [-0.385, 0.0765]], 0.0125, "metal", "dark", 0, 0.0014, [[[-0.390, 0.042], [-0.369, 0.042], [-0.3745, 0.064], [-0.3815, 0.064]]]);
      uCup([[-0.0158, 0.0026], [-0.0076, -0.0138], [0, -0.0148]], 0.0115, 0.0025); post(0.0021, Y - 0.0155); mark(0.0015, 0.0046);
      sd = (x, y) => Math.min(ann(x, y, 0.0064, 0.0015), box2(x, y, 0, -0.0088, 0.0024, 0.0022), box2(Math.abs(x), y, 0.0118, -0.0035, 0.0012, 0.0085)); blur = 0.00095;
    } else if (wid === "smg") {   // 벌떼: 돌리는 북 모양 구멍 가늠자 + 둥근 덮개 속 기둥(두 원이 겹침)
      a.side([[zr - 0.013, top - 0.001], [zr + 0.013, top - 0.001], [zr + 0.011, top + 0.0095], [zr - 0.009, top + 0.0095]], 0.019, "metal", "dark", 0, 0.0014);
      RS.oct(0.0085, 0.008, 0.008, "metal", "dark", 0, Y - 0.0125, zr); ringG(0.0088, 0.0022, RS, zr, "dark", 2.2); knob(0.0122, top + 0.006, zr);
      SK.side([[zf - 0.012, top - 0.001], [zf + 0.012, top - 0.001], [zf + 0.0062, Y - 0.0105], [zf - 0.0062, Y - 0.0105]], 0.0105, "metal", "dark", 0, 0.0012);
      { const h = new THREE.TorusGeometry(0.0132, 0.0014, 8, 30).scale(1, 1, 4); SK.push(h, "metal", "dark", 0, Y, zf, 0, 0, 0, 0); } post(0.0019, Y - 0.0128); mark(0.0014, 0.0042);
      sd = (x, y) => Math.min(ann(x, y, 0.0088, 0.0021), box2(x, y, 0, -0.0135, 0.0038, 0.0036)); blur = 0.001;
    } else if (wid === "shotgun") {   // 바위깨기: 크고 얇은 고리 + 낮은 경사 위 놋쇠 구슬
      a.side([[zr - 0.03, 0.0655], [zr + 0.012, 0.0655], [zr + 0.01, 0.0735], [zr - 0.006, 0.0745]], 0.0185, "metal", "dark", 0, 0.0014);
      RS.side([[zr - 0.0035, 0.0735], [zr + 0.0035, 0.0735], [zr + 0.002, Y - 0.0108], [zr - 0.002, Y - 0.0108]], 0.006, "metal", "dark", 0, 0.0006); ringG(0.0115, 0.00145, RS, zr, "dark", 1.5); knob(0.012, 0.0712, zr);
      SK.side([[zf - 0.008, top - 0.002], [zf + 0.036, top - 0.002], [zf + 0.036, top + 0.003], [zf + 0.004, Y - 0.0068], [zf - 0.004, Y - 0.0068]], 0.005, "metal", "dark", 0, 0.0008);
      SK.push(new THREE.SphereGeometry(0.004, 14, 10), "poly", "#f3e6b4", 0, Y - 0.004, zf, 0, 0, 0, 0);
      sd = (x, y) => Math.min(ann(x, y, 0.0115, 0.00135), box2(x, y, 0, -0.0138, 0.003, 0.003)); blur = 0.00105;
    } else if (wid === "battle") {   // 너울: 판 가늠자(U 홈) + 귀 두 개가 감싼 기둥
      a.side([[zr - 0.034, 0.0615], [zr + 0.026, 0.0615], [zr + 0.024, 0.0745], [zr + 0.008, 0.0795], [zr - 0.01, 0.0795], [zr - 0.03, 0.07]], 0.021, "metal", "dark", 0, 0.0016);
      const w = 0.0112, n = 0.0033, U = []; for (let i = 0; i <= 8; i++) { const q = Math.PI * i / 8; U.push([Math.cos(q) * n, Y - 0.0036 - Math.sin(q) * n]); }
      RS.sect([[-w, 0.078], [w, 0.078], [w, Y - 0.001], [w - 0.001, Y], [n, Y], ...U, [-n, Y], [-w + 0.001, Y], [-w, Y - 0.001]], 0.0034, "metal", "dark", zr, 0.0002); knob(0.0138, 0.0815, zr);
      SK.side([[zf - 0.012, Z.fy - 0.002], [zf + 0.012, Z.fy - 0.002], [zf + 0.0075, Y - 0.0145], [zf - 0.0075, Y - 0.0145]], 0.0135, "metal", "dark", 0, 0.0014);
      both(g => { const e = new THREE.TorusGeometry(0.0158, 0.0015, 6, 16, 1.9).rotateZ(-Math.PI / 2 + 0.12).scale(g, 1, 3.4); if (g < 0) { const ix = e.index.array; for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } } SK.push(e, "metal", "dark", 0, Y - 0.0015, zf, 0, 0, 0, 0); }); post(0.0021, Y - 0.0155, 0.0055); mark(0.0015, 0.0042);
      sd = (x, y) => Math.max(box2(x, y, 0, -0.0085, 0.0112, 0.0085), -Math.min(box2(x, y, 0, 0.0008, 0.0033, 0.0044, 0), Math.hypot(x, y + 0.0036) - 0.0033)); blur = 0.00075;
    } else if (wid === "pistol") {   // 참새: 네모 홈 + 넓은 칼날, 흰 점 셋
      RS.sect([[-0.0088, top - 0.0012], [0.0088, top - 0.0012], [0.0082, Y], [0.002, Y], [0.002, Y - 0.0046], [-0.002, Y - 0.0046], [-0.002, Y], [-0.0082, Y]], 0.0085, "metal", "dark", zr, 0.0003);
      both(g => RS.push(new THREE.CylinderGeometry(0.0011, 0.0011, 0.0006, 12), "poly", "#cfcdbf", g * 0.0051, Y - 0.0034, zr + 0.0043, Math.PI / 2, 0, 0, 0));
      const sl = top - Math.min(0.05, (0.165) * 0.3) * 0.45 * Math.max(0, 1 - 0.012 / 0.04) - 0.0018;   // 슬라이드 앞 경사 위
      SK.side([[zf - 0.004, sl], [zf + 0.011, sl + 0.0035], [zf + 0.0045, Y], [zf + 0.001, Y]], 0.0034, "metal", "dark", 0, 0);
      SK.push(new THREE.CylinderGeometry(0.00105, 0.00105, 0.0006, 12), "poly", "#dedccd", 0, Y - 0.0026, zf + 0.0066, Math.PI / 2 - 0.55, 0, 0, 0);
      sd = (x, y) => Math.max(box2(x, y, 0, -0.0058, 0.0085, 0.0058, 0.0005), -box2(x, y, 0, 0, 0.002, 0.0046, 0)); sd.dots = [[-0.0051, -0.0034], [0.0051, -0.0034]]; blur = 0.00055;
    } else if (wid === "marksman") {   // 바다매: 작은 구멍 가늠자 + 양옆 낮은 귀 속 가는 기둥
      a.side([[zr - 0.018, 0.06], [zr + 0.014, 0.06], [zr + 0.012, 0.072], [zr - 0.014, 0.072]], 0.022, "metal", "dark", 0, 0.0014); knob(0.0142, 0.0675, zr);
      RS.side([[zr - 0.0045, 0.07], [zr + 0.0045, 0.07], [zr + 0.003, Y - 0.0068], [zr - 0.003, Y - 0.0068]], 0.0085, "metal", "dark", 0, 0.0008); ringG(0.0072, 0.0018, RS, zr, "dark", 1.5);
      SK.side([[zf - 0.01, Z.fy - 0.002], [zf + 0.01, Z.fy - 0.002], [zf + 0.0055, Y - 0.014], [zf - 0.0055, Y - 0.014]], 0.0115, "metal", "dark", 0, 0.0012);
      uCup([[-0.0135, 0.0004], [-0.0118, -0.009], [-0.005, -0.0136], [0, -0.014]], 0.011, 0.0022); post(0.0015, Y - 0.0145); mark(0.0011, 0.004);
      sd = (x, y) => Math.min(ann(x, y, 0.0072, 0.00165), box2(x, y, 0, -0.0125, 0.004, 0.004)); blur = 0.00095;
    } else if (wid === "lmg") {   // 소나기: 넓은 고리 + 굵은 기둥 하나(귀 없이 트임)
      a.side([[zr - 0.02, 0.064], [zr + 0.016, 0.064], [zr + 0.013, 0.074], [zr - 0.016, 0.074]], 0.024, "metal", "dark", 0, 0.0014); knob(0.0152, 0.0695, zr);
      RS.side([[zr - 0.0045, 0.072], [zr + 0.0045, 0.072], [zr + 0.003, Y - 0.0094], [zr - 0.003, Y - 0.0094]], 0.009, "metal", "dark", 0, 0.0008); ringG(0.0100, 0.0019, RS, zr, "dark", 1.5);
      SK.side([[zf - 0.011, Z.fy - 0.002], [zf + 0.011, Z.fy - 0.002], [zf + 0.0055, Y - 0.016], [zf - 0.0055, Y - 0.016]], 0.011, "metal", "dark", 0, 0.0012); post(0.0025, Y - 0.017, 0.0055); mark(0.0018, 0.0046);
      sd = (x, y) => Math.min(ann(x, y, 0.0100, 0.0018), box2(x, y, 0, -0.0165, 0.004, 0.005)); blur = 0.00105;
    } else if (wid === "autopistol") {   // 잔물결: 낮은 ㄷ 홈 + 짧은 기둥
      RS.sect([[-0.0085, top - 0.004], [0.0085, top - 0.004], [0.0078, Y], [0.0022, Y], [0.0022, Y - 0.0046], [-0.0022, Y - 0.0046], [-0.0022, Y], [-0.0078, Y]], 0.007, "metal", "dark", zr, 0.0003);
      SK.side([[zf - 0.006, 0.066], [zf + 0.006, 0.066], [zf + 0.003, Y], [zf - 0.002, Y]], 0.0034, "metal", "dark", 0, 0);
      SK.push(new THREE.BoxGeometry(0.0018, 0.0026, 0.0006), "poly", "#dedccd", 0, Y - 0.0024, zf + 0.0048, -0.2, 0, 0, 0);
      sd = (x, y) => Math.max(box2(x, y, 0, -0.0055, 0.0082, 0.0055, 0.0005), -box2(x, y, 0, 0, 0.0022, 0.0046, 0)); blur = 0.0006;
    } else if (wid === "twin") {   // 돌풍: 몸통 위 얕은 홈 + 총열 사이 구슬
      RS.sect([[-0.0075, 0.066], [0.0075, 0.066], [0.0065, Y - 0.0006], [0.003, Y - 0.0006], [0, Y - 0.0042], [-0.003, Y - 0.0006], [-0.0065, Y - 0.0006]], 0.006, "metal", "dark", zr, 0.0003);
      SK.side([[zf - 0.007, Z.fy - 0.003], [zf + 0.012, Z.fy - 0.003], [zf + 0.003, Y - 0.006], [zf - 0.003, Y - 0.006]], 0.005, "metal", "dark", 0, 0.0006); SK.push(new THREE.SphereGeometry(0.0036, 14, 10), "poly", "#e9d79a", 0, Y - 0.0036, zf, 0, 0, 0, 0);
      sd = (x, y) => Math.max(box2(x, y, 0, -0.0052, 0.0072, 0.0052, 0.0005), Math.abs(x) * 1.2 - 0.0036 - y > 0 ? -1 : 0.0036 + y - Math.abs(x) * 1.2); blur = 0.0008;
    } else if (wid === "revolver") {   // 소라: 위 띠에 파인 홈 + 앞으로 누운 경사 칼날
      a.side([[zr - 0.016, top - 0.003], [zr + 0.007, top - 0.003], [zr + 0.0068, top + 0.0045], [zr - 0.01, top + 0.0045]], 0.0135, "metal", "mid", 0, 0.0008);
      RS.sect([[-0.0078, top + 0.003], [0.0078, top + 0.003], [0.0072, Y], [0.0019, Y], [0.0019, Y - 0.0044], [-0.0019, Y - 0.0044], [-0.0019, Y], [-0.0072, Y]], 0.0055, "metal", "dark", zr, 0.0003);
      SK.side([[zf - 0.006, Z.fy], [zf + 0.03, Z.fy], [zf + 0.03, Z.fy + 0.002], [zf + 0.003, Y], [zf - 0.003, Y]], 0.0032, "metal", "dark", 0, 0);
      SK.side([[zf + 0.0045, Y - 0.0006], [zf + 0.0116, Y - 0.0054], [zf + 0.0109, Y - 0.0062], [zf + 0.0039, Y - 0.0014]], 0.0024, "poly", "#b4573a", 0, 0);   // 칼날에 박은 붉은 조각
      sd = (x, y) => Math.max(box2(x, y, 0, -0.0052, 0.0075, 0.0052, 0.0005), -box2(x, y, 0, 0, 0.0019, 0.0044, 0)); blur = 0.00055;
    }
    const rs = RS.finish(parent, false, true), soft = softSight(wid, sd, blur); soft.position.set(0, Y, zr + 0.002); parent.add(soft);
    if (SK !== a) info.sightObjs = [rs, soft];   // 권총: 슬라이드와 같이 움직임
    Object.assign(parent.userData, { sightY: Y, adsEye: zr + Z.e, sightPts: { rear: [0, Y, zr], front: [0, Y, zf] } });
  }
  // 눈앞 뒤 가늠자(초점 밖): 거리 함수로 가장자리를 부드럽게 푼 그림 160칸 + 위쪽 모서리 빛. 총마다 한 장, 한 번만 만듦
  const SOFT_S = {};
  function softSight(wid, sd, b) {
    if (!SOFT_S[wid]) {
      const N = 160, W = 0.036, D = new Uint8Array(N * N * 4), e = 0.0002, sm = (p, q, x) => { const t = Math.min(1, Math.max(0, (x - p) / (q - p))); return t * t * (3 - 2 * t); };
      for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
        const x = ((i + 0.5) / N - 0.5) * W, y = ((j + 0.5) / N - 0.62) * W, d = sd(x, y), o = (j * N + i) * 4;
        const gy = (sd(x, y + e) - sd(x, y - e)) / (2 * e), rim = 1 - sm(0, 0.0016, -d);
        let v = 0.17 + 0.22 * Math.max(0, gy) * rim - 0.06 * Math.max(0, -gy) * rim;
        if (sd.dots) for (const q of sd.dots) v += 0.55 * (1 - sm(0.0006, 0.0017, Math.hypot(x - q[0], y - q[1])));
        D[o] = 255 * v * 0.98; D[o + 1] = 255 * v; D[o + 2] = 255 * v * 1.02; D[o + 3] = 255 * (1 - sm(-b, b, d)) * sm(0, 0.002, y + 0.0215);
      }
      const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true;
      const m = new THREE.MeshStandardMaterial({ map: t, color: "#747c87", transparent: true, depthWrite: false, roughness: 1, metalness: 0 });   // 햇볕 아래서도 어두운 쇠로(갈색으로 뜨면 가늠쇠와 섞임)
      SOFT_S[wid] = { m, g: new THREE.PlaneGeometry(W, W).translate(0, -0.12 * W, 0) };
    }
    const o = new THREE.Mesh(SOFT_S[wid].g, SOFT_S[wid].m); o.renderOrder = 4; o.userData.adsShow = true; o.visible = false; return o;
  }
  let shellMat = null;
  function addTideShell(parent, wid, gm) {
    // gm 이 없으면(1인칭) 부모 안 총 모델의 상자를 직접 잼
    let box;
    if (gm) box = gm.box.clone().translate(gm.obj.position);
    else { parent.updateMatrixWorld(true); box = new THREE.Box3(); parent.children.forEach(c => { if (!(c.children[0] && c.children[0].material && armMat && Object.values(armMat).includes(c.children[0].material))) box.expandByObject(c); }); }
    if (box.isEmpty()) return;
    if (!shellMat) { const M = (c, r = 0.55, m = 0.1) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: m }); shellMat = { teal: M("#2a9d90"), sand: M("#e2cf9c", 0.7), coral: M("#ff8a5c", 0.5), dark: M("#20343c", 0.6), shell: M("#f3dcc0", 0.45) }; }
    const L = box.max.z - box.min.z, top = box.max.y, bot = box.min.y, z0 = box.min.z, H = top - bot;
    const B = (w, h, d, mat, x, y, z) => { const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), mat); m.position.set(x, y, z); m.castShadow = !!gm; parent.add(m); return m; };
    const ring = (r, mat, z, y) => { const m = new THREE.Mesh(new THREE.TorusGeometry(r, r * 0.28, 6, 14), mat); m.position.set(0, y, z); parent.add(m); return m; };
    // 조개 모양 판: 반원 부채꼴 + 골 줄
    const clam = (r, mat, z, y) => {
      const g = new THREE.Group();
      const fan = new THREE.Mesh(new THREE.CylinderGeometry(r, r, 0.03, 16, 1, false, -Math.PI / 2, Math.PI), mat);
      fan.rotation.z = Math.PI / 2; g.add(fan);
      for (let i = 0; i < 5; i++) { const rib = new THREE.Mesh(new THREE.BoxGeometry(0.036, 0.007, r * 0.9), shellMat.coral); const an = -Math.PI / 2 + (i + 0.5) * Math.PI / 5; rib.position.set(0, Math.sin(an) * r * 0.5, Math.cos(an) * r * 0.5); rib.rotation.x = -an; g.add(rib); }
      g.position.set(0, y, z); g.userData.adsHide = true; parent.add(g); return g;
    };
    if (wid === "rifle") {
      B(0.042, 0.03, L * 0.42, shellMat.teal, 0, top - 0.008, z0 + L * 0.25);          // 총열 위 긴 덮개
      B(0.02, 0.008, L * 0.38, shellMat.sand, 0, top + 0.01, z0 + L * 0.25);           // 덮개 위 모래색 줄
      B(0.036, H * 1.25, 0.07, shellMat.sand, 0, bot - H * 0.25, z0 + L * 0.62);      // 곧은 상자 탄창
      B(0.04, 0.016, 0.075, shellMat.coral, 0, bot - H * 0.86, z0 + L * 0.62);
      clam(H * 0.62, shellMat.shell, box.max.z + 0.01, (top + bot) / 2);              // 개머리판 조개 판
    } else if (wid === "carbine") {
      B(0.054, 0.05, L * 0.34, shellMat.sand, 0, top - 0.03, z0 + L * 0.24);
      ring(0.026, shellMat.teal, z0 + L * 0.08, top - 0.03);
    } else if (wid === "smg") {
      B(0.05, 0.022, L * 0.6, shellMat.teal, 0, top + 0.004, z0 + L * 0.42);
      B(0.03, 0.02, 0.05, shellMat.coral, 0, top + 0.02, z0 + L * 0.7);
    } else if (wid === "shotgun") {
      for (let i = 0; i < 3; i++) ring(0.03, shellMat.sand, z0 + L * (0.22 + i * 0.06), (top + bot) / 2 + H * 0.12);
      clam(H * 0.5, shellMat.shell, box.max.z + 0.01, (top + bot) / 2);
    } else if (wid === "sniper") {
      B(0.05, 0.05, L * 0.3, shellMat.teal, 0, top - H * 0.45, z0 + L * 0.2);
      ring(0.03, shellMat.coral, z0 + 0.02, top - H * 0.45);
    } else if (wid === "pistol") {
      B(0.034, 0.016, L * 0.7, shellMat.teal, 0, top + 0.004, z0 + L * 0.4);
      B(0.036, H * 0.35, L * 0.22, shellMat.sand, 0, bot + H * 0.25, z0 + L * 0.78);
    }
  }
  // 몸 한 벌을 부위별로 칠함: 쉬는 자세(T자) 높이·옆 거리로 나눔. 몸마다 기하를 복제(7명뿐)
  // (병사 모델을 못 불러올 때) 위: 올리브 상의, 아래: 올리브 바지, 장화·장갑: 짙은 갈색, 머리: 두건 천. 관절은 같은 색을 조금 어둡게
  const HEADWRAP = ["#d8c9a4", "#5b7f78", "#9b6a4e"];
  let PANTS, SHOE, BELT;
  function jacketOf(hex) { const c = new THREE.Color(hex), h = {}; c.getHSL(h); return new THREE.Color().setHSL(h.h, Math.min(0.62, h.s * 0.72), Math.min(0.46, h.l * 0.78)); }   // 원색을 한 톤 낮춤(풀밭에서 구분은 되게)
  function paintBody(mesh, outfit, joint, id) {
    if (!PANTS) { PANTS = new THREE.Color(UNIFORM_TONE[0][1]); SHOE = new THREE.Color("#3a2c1f"); BELT = new THREE.Color("#35331f"); }
    const g = mesh.geometry.clone(); mesh.geometry = g; g.userData = { _own: 1 };
    // 몸·관절 기하가 같은 쉬는 자세 공간을 쓰므로 몸 기준 범위(위아래 ±0.94, 옆 ±1)로 나눔
    const Y0 = -0.94, H = 1.88, XM = 1.0;
    const jacket = new THREE.Color(UNIFORM_TONE[(id || 0) % 3][0]), wrap = new THREE.Color(HEADWRAP[(id || 0) % 3]);
    const pa = g.attributes.position, col = new Float32Array(pa.count * 3), c = new THREE.Color();
    for (let i = 0; i < pa.count; i++) {
      const t = (pa.getY(i) - Y0) / H, ax = Math.abs(pa.getX(i)) / XM;
      if (ax > 0.74) c.copy(SHOE);                 // 장갑(T자 손 끝)
      else if (t < 0.075) c.copy(SHOE);            // 장화
      else if (t < 0.535) c.copy(PANTS);           // 바지(엉덩이까지)
      else if (t < 0.56) c.copy(BELT);             // 허리띠
      else if (t > 0.845) c.copy(wrap);            // 머리: 두건
      else c.copy(jacket);                         // 재킷
      if (joint) c.multiplyScalar(0.72);
      col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
    }
    g.setAttribute("color", new THREE.BufferAttribute(col, 3));
  }
  // 봇 장비: 조끼·배낭·머리띠(옷 색 계열) — 쉬는 자세 좌표로 만들어 뼈에 붙임
  function addBotGear(rig, id) {
    const model = rig.group.children[0]; if (!model) return;
    const head = model.getObjectByName("DEF-head"), chest = model.getObjectByName("DEF-spine003");
    if (!head || !chest) return;
    model.updateMatrixWorld(true);
    const base = new THREE.Color(OUTFIT[(id - 1) % 7]);
    const dark = base.clone().multiplyScalar(0.55), mid = base.clone().lerp(new THREE.Color("#ffffff"), 0.25);
    const M = c => new THREE.MeshStandardMaterial({ color: c, roughness: 0.9, metalness: 0 });
    const cp = chest.getWorldPosition(new THREE.Vector3());
    const put = (geo, mat, x, y, z, bone) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; model.add(m); m.updateMatrixWorld(true); bone.attach(m); return m; };
    const R = (k => () => (k = (k * 16807) % 2147483647) / 2147483647)(id * 7919 + 13);
    const vestM = M(new THREE.Color("#3f5550")), vestM2 = M(new THREE.Color("#33463f")), pocketM = M(new THREE.Color("#55706a"));
    const packM = M(new THREE.Color("#7d6443")), packM2 = M(new THREE.Color("#a88a5c")), leather = M(new THREE.Color("#5a4030"));
    [vestM, vestM2, pocketM, packM, packM2, leather].forEach(m => { m.roughness = 0.9; });
    // 조끼: 가슴둘레에 맞춘 둥근 판(타원 원통) 2겹 + 앞 주머니 2개 + 어깨끈
    const cyl = new THREE.CylinderGeometry(1, 1, 1, 18);
    const v1 = put(cyl, vestM, 0, cp.y - 0.02, cp.z + 0.005, chest); v1.scale.set(0.185, 0.26, 0.135);
    const v2 = put(cyl, vestM2, 0, cp.y - 0.17, cp.z + 0.005, chest); v2.scale.set(0.19, 0.07, 0.14);
    const pk = new THREE.BoxGeometry(0.075, 0.075, 0.035);
    put(pk, pocketM, -0.07, cp.y - 0.07, cp.z + 0.14, chest); put(pk, pocketM, 0.07, cp.y - 0.07, cp.z + 0.14, chest);
    for (const sx of [-0.085, 0.085]) put(new THREE.BoxGeometry(0.05, 0.025, 0.25), vestM2, sx, cp.y + 0.135, cp.z, chest);
    // 배낭(등에 잘 보이게)
    put(new THREE.BoxGeometry(0.25, 0.32, 0.13), packM, 0, cp.y - 0.03, cp.z - 0.205, chest);
    put(new THREE.BoxGeometry(0.21, 0.1, 0.05), packM2, 0, cp.y - 0.12, cp.z - 0.285, chest);
    const roll = put(new THREE.CylinderGeometry(0.045, 0.045, 0.26, 10), packM2, 0, cp.y + 0.15, cp.z - 0.2, chest); roll.rotation.z = Math.PI / 2;
    // 머리(섬 탐험가): 0 챙 넓은 모자+스카프 / 1 두건+고글+스카프 / 2 둥근 천모자+고글
    const hat = Math.floor(R() * 3);
    const hatM = M(new THREE.Color(["#c9b27e", "#6f8f86", "#a8714f"][Math.floor(R() * 3)])); hatM.roughness = 0.95;
    const scarfM = M(jacketOf(OUTFIT[(id - 1) % 7]).multiplyScalar(0.8)); scarfM.roughness = 0.95;
    const goggleM = new THREE.MeshStandardMaterial({ color: "#2a3b40", roughness: 0.35, metalness: 0.2 }), lensM = new THREE.MeshStandardMaterial({ color: "#7fd8d0", roughness: 0.15, metalness: 0.3, emissive: "#1b4f4a", emissiveIntensity: 0.4 });
    const HX = 0, HY = 1.69, HZ = -0.005;
    if (hat === 0) {
      put(new THREE.CylinderGeometry(0.2, 0.21, 0.014, 22), hatM, HX, 1.795, HZ, head);                 // 챙
      put(new THREE.CylinderGeometry(0.098, 0.11, 0.1, 18), hatM, HX, 1.85, HZ, head);                  // 몸통
      put(new THREE.CylinderGeometry(0.112, 0.112, 0.022, 18), leather, HX, 1.812, HZ, head);           // 띠
    } else if (hat === 2) {
      const d = put(new THREE.SphereGeometry(0.115, 16, 10, 0, Math.PI * 2, 0, Math.PI / 2), hatM, HX, 1.76, HZ, head); d.scale.set(1, 0.9, 1.15);
      put(new THREE.CylinderGeometry(0.15, 0.15, 0.012, 20), hatM, HX, 1.765, HZ + 0.01, head);
    }
    if (hat !== 0) {   // 고글: 머리를 두른 끈 + 앞 렌즈 두 개
      const strap = put(new THREE.CylinderGeometry(1, 1, 1, 20, 1, true), goggleM, HX, 1.72, HZ, head); strap.scale.set(0.094, 0.03, 0.128); strap.material.side = THREE.DoubleSide;
      for (const sx of [-0.038, 0.038]) { const l = put(new THREE.CylinderGeometry(0.03, 0.03, 0.03, 14), lensM, sx, 1.72, HZ + 0.12, head); l.rotation.x = Math.PI / 2; }
      put(new THREE.BoxGeometry(0.02, 0.012, 0.02), goggleM, 0, 1.72, HZ + 0.125, head);
    }
    if (hat !== 2) {   // 스카프: 아래 얼굴·목을 덮음
      const sc = put(new THREE.CylinderGeometry(1, 1.08, 1, 18), scarfM, HX, 1.6, HZ + 0.012, head); sc.scale.set(0.1, 0.11, 0.13);
      const tail = put(new THREE.BoxGeometry(0.06, 0.13, 0.02), scarfM, 0.03, 1.5, HZ - 0.13, head); tail.rotation.z = 0.2;
    }
  }

  // ───────── 옷 입은 병사 모델(12/13 BK '기본 복장은 군복') ─────────
  // models/island/soldier.glb = Quaternius 'Modular Character Outfits - Fantasy'(Ranger 옷) + 'Universal Base Characters'(머리), CC0. 출처는 models/island/LICENSE.md
  // 마네킹과 같은 UAL 뼈대(이름만 다름 → 만들 때 마네킹 이름으로 바꿔 둠)지만 팔다리 길이가 몇 cm 달라서, 마네킹 뼈대는 안 보이게 그대로 움직이고
  // 매 프레임 뼈 회전만 새 몸에 옮긴다(동작·총 자세·쓰러짐을 그대로 씀). 불러오기 실패·?char=mannequin 이면 예전 마네킹+코드 옷으로 돌아감.
  // 12/13 Meshy 병사(models/island/soldier-m.glb, 우리가 Meshy 로 만든 모델): 군복·헬멧·멜빵·주머니·장화·장갑이 모델에 있어 코드 장비 없이 완장만 붙임.
  // Mixamo 뼈대(손가락 뼈 없음) → 마네킹 동작을 '뼈 방향 맞춤' 재지정으로 옮김(dressMeshy). ?char=old 면 예전 soldier.glb, 새 파일을 못 불러와도 예전 것으로.
  let SOLDIER = null, SOLDIER_MIX = false;
  // 12/21 '거울 조각' 금속 군복: soldier-m.glb 에는 법선이 없어 GLTFLoader 가 면마다 평평하게(flatShading) 칠했다 → 삼각형마다 반사가 따로 번쩍임.
  // 불러올 때 한 번만, 같은 자리 꼭짓점(UV 이음매로 갈라진 것 포함)을 묶어 넓이·각도 가중 평균 법선을 만들고 flatShading 을 끈다. UV·뼈 가중치·삼각형 수는 그대로.
  function smoothSoldierNormals(root) {
    root.traverse(o => {
      const g = o.isMesh && o.geometry; if (!g || g.attributes.normal || !g.attributes.position) return;
      const pa = g.attributes.position, ix = g.index, n = pa.count, nt = (ix ? ix.count : n) / 3;
      const P = new Float32Array(n * 3); for (let i = 0; i < n; i++) { P[i * 3] = pa.getX(i); P[i * 3 + 1] = pa.getY(i); P[i * 3 + 2] = pa.getZ(i); }
      const ids = new Map(), gid = new Uint32Array(n); let ng = 0;
      for (let i = 0; i < n; i++) { const k = P[i * 3] + "," + P[i * 3 + 1] + "," + P[i * 3 + 2]; let id = ids.get(k); if (id === undefined) { id = ng++; ids.set(k, id); } gid[i] = id; }
      const acc = new Float32Array(ng * 3), e = [0, 0, 0, 0, 0, 0, 0, 0, 0];
      for (let t = 0; t < nt; t++) {
        const v = [ix ? ix.getX(t * 3) : t * 3, ix ? ix.getX(t * 3 + 1) : t * 3 + 1, ix ? ix.getX(t * 3 + 2) : t * 3 + 2];
        for (let k = 0; k < 3; k++) { const a = v[k] * 3, b = v[(k + 1) % 3] * 3; e[k * 3] = P[b] - P[a]; e[k * 3 + 1] = P[b + 1] - P[a + 1]; e[k * 3 + 2] = P[b + 2] - P[a + 2]; }
        let nx = e[1] * e[5] - e[2] * e[4], ny = e[2] * e[3] - e[0] * e[5], nz = e[0] * e[4] - e[1] * e[3];   // 면 법선(길이 = 넓이×2)
        const nl = Math.hypot(nx, ny, nz); if (!(nl > 0)) continue;
        for (let k = 0; k < 3; k++) {   // 꼭짓점 안쪽 각으로도 가중(가늘고 긴 삼각형이 법선을 끌고 가지 않게)
          const a = k * 3, b = ((k + 2) % 3) * 3, la = Math.hypot(e[a], e[a + 1], e[a + 2]), lb = Math.hypot(e[b], e[b + 1], e[b + 2]);
          const ang = la > 0 && lb > 0 ? Math.acos(Math.max(-1, Math.min(1, -(e[a] * e[b] + e[a + 1] * e[b + 1] + e[a + 2] * e[b + 2]) / (la * lb)))) : 0;
          const w = ang * Math.sqrt(nl) / nl, q = gid[v[k]] * 3; acc[q] += nx * w; acc[q + 1] += ny * w; acc[q + 2] += nz * w;
        }
      }
      const N = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const q = gid[i] * 3, l = Math.hypot(acc[q], acc[q + 1], acc[q + 2]) || 1; N[i * 3] = acc[q] / l; N[i * 3 + 1] = acc[q + 1] / l; N[i * 3 + 2] = acc[q + 2] / l; }
      g.setAttribute("normal", new THREE.BufferAttribute(N, 3));
      for (const m of Array.isArray(o.material) ? o.material : [o.material]) if (m && m.flatShading) { m.flatShading = false; m.needsUpdate = true; }
    });
  }
  let loadFail = false;   // 병사 모델을 끝내 못 받음 → 시작 대신 새로 고침(전엔 말없이 주황 알약 병사로 시작)
  function preloadSoldier() {
    return new Promise(res => {
      try {
        if (QS.get("char") === "mannequin" || !window.THREE_EXT || !window.THREE_EXT.GLTFLoader) return res(null);
        const L = new window.THREE_EXT.GLTFLoader();
        const old = () => L.load("models/island/soldier.glb", g => { SOLDIER = g; res(g); }, undefined, () => { loadFail = true; res(null); });
        let tries = 0;
        if (QS.get("char") === "old") return old();
        const main = () => L.load("models/island/soldier-m.glb?v=20261223_1", g => { try { smoothSoldierNormals(g.scene); } catch (e) { console.warn("soldier normals", e); } SOLDIER = g; SOLDIER_MIX = true; res(g); }, undefined, () => { if (tries++ < 2) setTimeout(main, 1200 * tries); else old(); });   // 12/24: 인터넷이 잠깐 끊겨도 두 번 더 받음
        main();
      } catch (e) { res(null); }
    });
  }
  // 마네킹(DEF-*) → Mixamo 뼈 이름 짝. 부모가 먼저 오게 순서대로
  const MIX_PAIRS = [["Hips", "hips"], ["Spine", "spine001"], ["Spine1", "spine002"], ["Spine2", "spine003"], ["Neck", "neck"], ["Head", "head"]];
  for (const [S, s] of [["Left", "L"], ["Right", "R"]]) MIX_PAIRS.push([S + "Shoulder", "shoulder" + s], [S + "Arm", "upper_arm" + s], [S + "ForeArm", "forearm" + s], [S + "Hand", "hand" + s], [S + "UpLeg", "thigh" + s], [S + "Leg", "shin" + s], [S + "Foot", "foot" + s], [S + "ToeBase", "toe" + s]);
  const mixName = n => n.replace(/^mixamorig:?/, "");
  function mixBones(root) { const B = {}; root.traverse(o => { if (o.isBone) B[mixName(o.name)] = o; }); return B; }
  // obj 의 회전을 stop(제외)까지 위로 곱함 = stop 기준 회전
  function upQ(o, stop, out) { out.identity(); for (let p = o; p && p !== stop; p = p.parent) out.premultiply(p.quaternion); return out; }
  function upP(o, stop, out) { out.set(0, 0, 0); for (let p = o; p && p !== stop; p = p.parent) out.multiply(p.scale).applyQuaternion(p.quaternion).add(p.position); return out; }
  // 피부 메시 꼭짓점(쉬는 자세) → 세계 좌표 행렬. 양자화된 파일은 뼈 역행렬에 좌표 복원이 들어 있어 matrixWorld 만으로는 안 됨
  function restMat(o, bone) { const bi = o.skeleton.bones.indexOf(bone); return o.matrixWorld.clone().multiply(o.bindMatrixInverse).multiply(bone.matrixWorld).multiply(o.skeleton.boneInverses[bi]).multiply(o.bindMatrix); }
  // 앉은 자세(12/13 BK '지프에 타 있는 모습이 불안'): 쪼그려 앉기 대신 뼈 방향을 몸(G) 기준으로 정함. +Z = 앞, +X = 왼쪽
  let _sq1, _sq2, _sq3, _sa, _sd;
  function pointBone(bone, G, x, y, z) {
    if (!bone) return;
    if (!_sq1) { _sq1 = new THREE.Quaternion(); _sq2 = new THREE.Quaternion(); _sq3 = new THREE.Quaternion(); _sa = new THREE.Vector3(); _sd = new THREE.Vector3(); }
    upQ(bone.parent, G, _sq1); _sq2.copy(_sq1).multiply(bone.quaternion);
    _sa.set(0, 1, 0).applyQuaternion(_sq2); _sd.set(x, y, z).normalize();
    _sq2.premultiply(_sq3.setFromUnitVectors(_sa, _sd));
    bone.quaternion.copy(_sq1.invert().multiply(_sq2));
  }
  function sitBones(G, T, mode) {   // mode: "seat"(손님) · "drive"(지프 운전) · "moto"(오토바이 운전)
    for (const [sd, sx] of [["Left", 1], ["Right", -1]]) {
      pointBone(T[sd + "UpLeg"], G, 0.16 * sx, -0.1, 1);
      pointBone(T[sd + "Leg"], G, 0.03 * sx, -1, mode === "moto" ? -0.25 : 0.12);
      pointBone(T[sd + "Foot"], G, 0, -0.35, 1);
      if (mode === "drive" || mode === "moto") {
        const w = mode === "moto" ? 0.42 : 0.22;
        pointBone(T[sd + "Arm"], G, w * sx, -0.5, 0.82);
        pointBone(T[sd + "ForeArm"], G, (mode === "moto" ? 0.08 : -0.12) * sx, -0.12, 1);
      }
    }
  }
  // 12/22 3차 총 쥐기: 손이 총 몸통 한가운데를 잡고 손잡이는 비어 있던 것 → 총을 어깨에 대고(개머리판 끝 = 오른 어깨) 두 손을 손잡이·앞손잡이로 보냄(두 마디 팔 계산).
  // 총 틀(botGunTpl) 좌표(m): [개머리판 끝 뒤로, 손잡이 앞(+)·위, 앞손 앞·위, 탄창 앞·위]. 권총류(one)는 두 손을 모아 앞으로 뻗음
  const GUN_HOLD = {
    rifle: { b: 0.55, r: [-0.14, -0.07], l: [0.07, -0.04], m: [-0.09, -0.14] }, carbine: { b: 0.49, r: [-0.2, -0.07], l: [0.085, -0.03], m: [-0.105, -0.14] },
    shotgun: { b: 0.53, r: [-0.325, -0.06], l: [-0.03, -0.045], m: [-0.12, -0.06] }, sniper: { b: 0.70, r: [-0.35, -0.06], l: [-0.09, -0.04], m: [-0.26, -0.09] },
    battle: { b: 0.58, r: [-0.25, -0.10], l: [0.012, -0.03], m: [-0.17, -0.15] }, smg: { b: 0.40, r: [-0.095, -0.10], l: [0.0, -0.10], m: [0.0, -0.18] },
    pistol: { one: 1, r: [-0.165, -0.07], l: [-0.150, -0.085], m: [-0.16, -0.16] }, revolver: { one: 1, r: [-0.165, -0.07], l: [-0.150, -0.085], m: [-0.12, -0.10] },
    marksman: { b: 0.64, r: [-0.275, -0.115], l: [0.0, -0.095], m: [-0.21, -0.14] }, lmg: { b: 0.625, r: [-0.33, -0.12], l: [-0.02, -0.105], m: [-0.2, -0.17] },
    autopistol: { one: 1, r: [-0.175, -0.075], l: [-0.160, -0.09], m: [-0.17, -0.17] }, twin: { one: 1, u: 1, r: [-0.225, -0.075], l: [0.02, -0.05], m: [-0.12, -0.06] },
    bow: { one: 1, f: 0.2, r: [-0.19, 0.03], l: [0.108, -0.01], m: [0.108, -0.01] }, oar: { b: 0.42, rx: -0.85, r: [-0.36, -0.01], l: [0.02, -0.02], m: [0.02, -0.02] },
  };
  let _ik = null;
  function ikTmp() { const v = () => new THREE.Vector3(), q = () => new THREE.Quaternion(); return _ik || (_ik = { s: v(), d: v(), p: v(), e: v(), w: v(), x: v(), y: v(), z: v(), a: v(), q: q(), r: q(), m: new THREE.Matrix4() }); }
  // 어깨 → 팔꿈치 → 손목을 목표 W 로(G 좌표). (px,py,pz) = 팔꿈치가 향할 쪽
  function armReach(G, up, lo, L1, L2, W, px, py, pz) {
    const K = ikTmp(); upP(up, G, K.s); K.d.copy(W).sub(K.s); const D = Math.min(Math.max(K.d.length(), 0.08), (L1 + L2) * 0.995); K.d.normalize();
    K.p.set(px, py, pz).addScaledVector(K.d, -(px * K.d.x + py * K.d.y + pz * K.d.z)).normalize();
    const c = Math.max(-1, Math.min(1, (L1 * L1 + D * D - L2 * L2) / (2 * L1 * D))), sn = Math.sqrt(1 - c * c);
    pointBone(up, G, K.d.x * c + K.p.x * sn, K.d.y * c + K.p.y * sn, K.d.z * c + K.p.z * sn);
    upP(lo, G, K.e); K.w.copy(K.s).addScaledVector(K.d, D).sub(K.e); pointBone(lo, G, K.w.x, K.w.y, K.w.z);
  }
  // 손가락 방향 y · 엄지 방향 t 로 손 방향 회전(직교 틀)
  function handBasis(y, t, out) { const K = ikTmp(); K.y.copy(y).normalize(); K.x.crossVectors(K.y, t).normalize(); K.z.crossVectors(K.x, K.y); return out.setFromRotationMatrix(K.m.makeBasis(K.x, K.y, K.z)); }
  // ───────── 꾸미기(12/15 BK '오래 한 사람에게 메리트, 플레이 메리트는 안 됨') ─────────
  // 군복 그림에서 올리브(초록 쪽) 부분만 골라 새 색·얼룩무늬로 바꿈(밝기는 원래 그림에서 → 주름·그늘 유지). 얼굴·장화·장갑·완장은 그대로.
  // 헬멧 = 몸 높이 위쪽 끝의 올리브 부분. 모두 같은 셰이더 하나(uniform 만 다름) → 새 프로그램·그리기 호출 없음.
  let cosOf = [];   // 사람 번호 → { suit, helmet, gun, tag } (ISLE_PROG 항목). 판(island-sim)에는 안 넘김
  // 12/17 BK '꾸미기 스킨 … 그럴 듯하게': 군복마다 무늬 종류(pat)가 다름 — 모두 우리가 만든 무늬(실제 군·다른 게임 무늬 아님). p = 쉬는 자세 몸 좌표(m) → 솔기 없음, 움직여도 무늬가 천에 붙어 있음
  // 12/27 BK '이전 스킨 헬멧 등 과거 버전 스킨들도 최근 스킨 효과 정도로': 셈으로 그리던 무늬 열한 가지(잎·붓·물결·알갱이·조각·금속·호랑이·비늘·금테·자개·단청·숯)를 모두 그림 무늬(tex/pat)로 바꾸고 셰이더에서 뺌 → 더 또렷하고 더 가벼움
  const FIN_FX = { holo: 1, bolt: 2, cloudragon: 3, flame: 4 };   // 12/26 BK '홀로그램이나 용이나 번개': 총에만 쓰는 움직이는 무늬(군복 셰이더는 그대로)
  // 12/22 photo: BK 가 GPT 로 그려 준 이음 없는 무늬 그림(tex/pat/*_512.jpg, 야자잎·물그물·갯바위·귤밭·갈대). 쉬는 자세 몸 좌표에 세 방향으로 입힘 → 솔기 없음. 입은 사람이 있을 때만 받고, 오기 전엔 평균 색
  const PAT_AVG = { palm: "#716c56", net: "#415559", rock: "#4a4846", citrus: "#535435", reed: "#807c61", sand: "#a48c61", snow: "#aeb7c0", silver: "#4e5965", gold: "#593f1a", engrave: "#b3b3b3", tiger: "#ac7a43", sunset: "#ad6d5b", scale: "#42664a", wave: "#30817f", dan: "#837663", ember: "#37271d", mud: "#7d7364" }, patCache = {}; let _patNone = null;
  const patNone = () => { if (!_patNone) { _patNone = new THREE.DataTexture(new Uint8Array([90, 90, 80, 255]), 1, 1); _patNone.needsUpdate = true; } return _patNone; };
  function patTex(n) {
    if (!n) return patNone(); if (patCache[n]) return patCache[n];
    const c = document.createElement("canvas"); c.width = c.height = 4; const g = c.getContext("2d"); g.fillStyle = PAT_AVG[n] || "#666"; g.fillRect(0, 0, 4, 4);
    const t = patCache[n] = new THREE.CanvasTexture(c); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MOBILE ? 2 : 4;
    t.userData.ready = new Promise(ok => { const im = new Image(); im.onload = () => { t.dispose(); t.image = im; t.needsUpdate = true; ok(true); }; im.onerror = () => ok(false); im.src = `tex/pat/${n}_512.jpg?v=1`; });
    return t;
  }
  const SKIN_TIME = { value: 0 };
  const SKIN_GLSL = `varying vec3 vSkP, vSkN; uniform sampler2D uSkTex; uniform float uSkTs, uSkT; uniform vec3 uSkA, uSkC, uHel, uSkUp; uniform vec2 uSkBox; uniform float uSkOn, uHelOn, uSkRef, uSkS, uSkHel, uSkMet, uSkMsk; float gSkW = -1.0;
vec3 skH3(vec3 p) { p = vec3(dot(p, vec3(127.1, 311.7, 74.7)), dot(p, vec3(269.5, 183.3, 246.1)), dot(p, vec3(113.5, 271.9, 124.6))); return fract(sin(p) * 43758.5453); }
float skGd(vec3 i, vec3 f, vec3 o) { return dot(skH3(i + o) * 2.0 - 1.0, f - o); }
float skG(vec3 p) { vec3 i = floor(p), f = fract(p), u = f * f * f * (f * (f * 6.0 - 15.0) + 10.0);
  return 1.4 * mix(mix(mix(skGd(i, f, vec3(0, 0, 0)), skGd(i, f, vec3(1, 0, 0)), u.x), mix(skGd(i, f, vec3(0, 1, 0)), skGd(i, f, vec3(1, 1, 0)), u.x), u.y),
    mix(mix(skGd(i, f, vec3(0, 0, 1)), skGd(i, f, vec3(1, 0, 1)), u.x), mix(skGd(i, f, vec3(0, 1, 1)), skGd(i, f, vec3(1, 1, 1)), u.x), u.y), u.z); }
vec3 skPhoto(vec3 p, float h) {   // 무늬 그림: 앞뒤·옆은 세로를 위로, 위아래 면은 수평으로
  vec3 ax = uSkUp.yzx, bx = uSkUp.zxy, n = abs(vSkN); float pa = dot(p, ax), pb = dot(p, bx);
  vec3 w = vec3(dot(n, ax), dot(n, bx), dot(n, uSkUp)); w *= w; w *= w; w *= w; w /= w.x + w.y + w.z + 1e-5;
  return texture2D(uSkTex, vec2(pb, h) * uSkTs).rgb * w.x + texture2D(uSkTex, vec2(pa, h) * uSkTs + 0.37).rgb * w.y + texture2D(uSkTex, vec2(pa, pb) * uSkTs + 0.71).rgb * w.z;
}
vec3 skMetalSheen(vec3 N, vec3 V, vec3 p, vec3 hiCol, float amt) {
  vec3 h1 = normalize(V + normalize(vec3(0.45, 0.78, 0.42)));
  vec3 h2 = normalize(V + normalize(vec3(-0.55, 0.46, -0.68)));
  float grain = 0.90 + 0.10 * skG(p * 18.0);
  float sp = pow(max(dot(N, h1), 0.0), 10.0) * 0.34 + pow(max(dot(N, h2), 0.0), 6.0) * 0.16;
  vec3 R = reflect(-V, N);
  float wrap = smoothstep(-0.25, 0.85, R.y) * 0.12;
  float fr = pow(1.0 - max(dot(N, V), 0.0), 2.4) * 0.22;
  return mix(hiCol, vec3(0.95, 0.97, 1.0), 0.28) * (sp * grain + wrap + fr) * amt;
}
vec3 isleSkin(vec3 c, out float met, out vec3 metCol) {
  met = 0.0; metCol = uSkC;
  if (uSkOn + uHelOn < 0.5) return c;
  float w = smoothstep(0.0, 0.015, c.g - c.r * 0.92) * smoothstep(0.0, 0.015, c.g - c.b * 1.15) * step(0.004, c.g);
  if (gSkW >= 0.0) w = gSkW;   // 12/23 새 병사 그림은 올리브 빛이 옅어 색만으로는 바지에 군복 무늬가 거의 안 입혀짐 → 그림의 투명 칸(128~255)에 적어 둔 군복 자리표를 씀
  if (w <= 0.0) return c;
  float k = mix(1.0, clamp(dot(c, vec3(0.2126, 0.7152, 0.0722)) / uSkRef, 0.45, 1.7), 0.75);
  vec3 p = vSkP * uSkS; float h = dot(p, uSkUp);
  float hh = (dot(vSkP, uSkUp) - uSkBox.x) * uSkBox.y;
  vec3 o = c;
  if (uHelOn > 0.5 && hh > uSkHel) {
    o = uHel * k * (uHelOn > 1.5 ? 0.16 : 0.9);   // 새 헬멧이 덮었으면(2) 밑으로 보이는 안쪽 그늘, 멀면(1) 헬멧 색
  } else if (uSkOn > 0.5) {
    vec3 t = skPhoto(p, h); o = t * k;
    if (uSkMet > 0.0) {   // 비단 실: 밝은 무늬 실만 반짝이고, 옅은 빛줄기가 7초에 한 번 몸을 훑고 지나감
      float y = dot(t, vec3(0.2126, 0.7152, 0.0722)), th = smoothstep(uSkA.x, uSkA.y, y), sw = fract(h * 0.42 + dot(p, uSkUp.yzx) * 0.16 - uSkT * 0.14) - 0.5;
      met = w * uSkMet * (0.12 + 0.88 * th) * (1.0 + 1.5 * exp(-sw * sw * 260.0)); metCol = mix(uSkC, t * 1.6, 0.4);
    }
  }
  return mix(c, o, w);
}
`;
  function skinShader(sh, U) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = "varying vec3 vSkP, vSkN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkP = position; vSkN = normal;");
    sh.fragmentShader = SKIN_GLSL + sh.fragmentShader
      .replace("#include <color_fragment>", "#include <color_fragment>\nfloat skMetM = 0.0; vec3 skMetC = uSkC;\nif (uSkMsk > 0.5) { gSkW = clamp(diffuseColor.a * 2.008 - 1.008, 0.0, 1.0); diffuseColor.a = opacity; }\ndiffuseColor.rgb = isleSkin(diffuseColor.rgb, skMetM, skMetC);")
      .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nroughnessFactor = mix(roughnessFactor, 0.42, min(skMetM, 1.0));")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nmetalnessFactor = mix(metalnessFactor, 0.4, min(skMetM, 1.0));")
      .replace("#include <opaque_fragment>", "if (skMetM > 0.01) outgoingLight += skMetalSheen(normalize(normal), normalize(vViewPosition), vSkP * uSkS, skMetC, skMetM);\n#include <opaque_fragment>");
  }
  // 몸 기하(쉬는 자세 좌표)에서 위 방향·키를 재서 얼룩 크기(약 20cm)와 헬멧 높이를 정함. 한 번 재서 기하에 기억
  function skinUniforms(root, ref, cos) {
    let geo = null; root.traverse(o => { if (!geo && o.isSkinnedMesh) geo = o.geometry; });
    let B = geo && geo.userData.skBox;
    if (geo && !B) {
      geo.computeBoundingBox(); const bb = geo.boundingBox, e = bb.getSize(new THREE.Vector3()), ax = e.y >= e.x && e.y >= e.z ? "y" : e.z >= e.x ? "z" : "x";
      B = geo.userData.skBox = { up: new THREE.Vector3(ax === "x" ? 1 : 0, ax === "y" ? 1 : 0, ax === "z" ? 1 : 0), min: bb.min[ax], len: e[ax] };
    }
    if (!B) B = { up: new THREE.Vector3(0, 1, 0), min: 0, len: 1.8 };
    const U = { uSkA: { value: new THREE.Color() }, uSkC: { value: new THREE.Color() }, uHel: { value: new THREE.Color() }, uSkT: SKIN_TIME,
      uSkOn: { value: 0 }, uHelOn: { value: 0 }, uSkRef: { value: ref }, uSkS: { value: 1.8 / B.len }, uSkMet: { value: 0 }, uSkMsk: { value: 0 }, uSkHel: { value: SKIN_HELMET_H }, uSkUp: { value: B.up }, uSkBox: { value: new THREE.Vector2(B.min, 1 / B.len) }, uSkTex: { value: patNone() }, uSkTs: { value: 2 } };
    setSkin(U, cos);
    return U;
  }
  const SKIN_HELMET_H = 0.885;   // 몸 높이의 몇 % 위가 헬멧
  function setSkin(U, cos) {
    const s = cos && cos.suit, h = cos && cos.helmet;
    U.uSkOn.value = s ? 1 : 0; U.uHelOn.value = h ? 1 : 0; U.uSkMet.value = (s && s.glint) || 0;
    if (s) { U.uSkA.value.setRGB(...(s.th || [0.1, 0.3]), 0); U.uSkC.value.set(s.c); U.uSkTex.value = patTex(s.tex); U.uSkTs.value = 1 / (s.tile || 0.5); }
    if (h) U.uHel.value.set(h.col || "#4c5531");
  }
  // 총 스킨: 군복과 같은 무늬 셰이더(SKIN_GLSL / uSkPat) 재사용. 스킨별 복제본을 한 번만 만들어 캐시(그리기 호출·성능 그대로)
  const FIN_GLSL = `
float fxH(float n) { return fract(sin(n * 127.1) * 43758.5453); }
float fxZ(float x, float sd) { float i = floor(x), f = x - i; return mix(fxH(i + sd * 57.0), fxH(i + 1.0 + sd * 57.0), f) * 2.0 - 1.0; }   // 꺾은선 잡음(번개 모양)
vec2 fxUv(vec3 p) { return vec2(p.z, p.y + abs(p.x) * 0.55); }
vec2 fxBolt(vec2 q, float sd) {   // x = 심지, y = 둘레 빛
  float y = fxZ(q.x * 3.1, sd) * 0.05 + fxZ(q.x * 9.0, sd + 3.0) * 0.03 + fxZ(q.x * 24.0, sd + 7.0) * 0.012;
  float d = abs(q.y - y);
  float c = q.x * 1.7 + sd, i = floor(c), f = c - i, up = fxH(i + sd * 11.0) > 0.5 ? 1.0 : -1.0;   // 곁가지
  float yb = y + up * f * 0.2 + fxZ(q.x * 15.0, sd + 9.0) * 0.022, d2 = abs(q.y - yb) + f * 0.012 + step(0.82, f);
  float w = 0.0052 + 0.0045 * fxH(floor(q.x * 9.0) + sd);
  return vec2(max(1.0 - smoothstep(w * 0.5, w, d), 0.75 * (1.0 - smoothstep(w * 0.3, w * 0.7, d2))), exp(-d * 42.0) + 0.5 * exp(-d2 * 55.0));
}
float fxFlame(vec2 q, float t) {   // 혀처럼 뒤에서 앞으로 흐르는 불꽃: 아래가 뜨겁고 위로 갈수록 갈라져 흩어짐
  float wob = skG(vec3(q.x * 2.4 + t * 0.8, q.y * 4.0, t * 0.35)) * 0.12;
  float y = q.y + 0.2 + wob, a = q.x + y * 0.7;
  float n = skG(vec3(a * 5.0 + t * 1.1, q.y * 3.2 - t * 1.3, t * 0.4)) + 0.55 * skG(vec3(a * 11.0 + t * 1.6, q.y * 6.5 - t * 2.4, 4.0 + t * 0.5)) + 0.25 * skG(vec3(a * 24.0, q.y * 14.0 - t * 3.6, 9.0));
  return clamp(0.86 - max(y, 0.04) * 1.75 + n * 0.62, 0.0, 1.0);
}
vec3 fxCell(vec3 p) {   // 잘게 깨진 얼음 박(箔): 칸마다 다른 방향으로 빛남
  vec2 q = fxUv(p) * vec2(12.0, 15.5); q.x += q.y * 0.5; vec2 i = floor(q), f = q - i; float tri = step(1.0, f.x + f.y);
  float e = min(min(f.x, f.y), min(min(1.0 - f.x, 1.0 - f.y), abs(f.x + f.y - 1.0) * 0.7071));
  return vec3(fxH(i.x + i.y * 31.0 + tri * 7.0), fxH(i.x * 3.0 + i.y * 17.0 + tri * 13.0 + 5.0), e);
}
vec4 fxDragon(vec3 p) { vec2 u = vec2(-(p.z - 1.1) / 2.0, (p.y + 0.135) / 0.443); return texture2D(uSkTex, u); }
vec3 finBase(vec3 p) {
  float t = uSkTime;
  if (uFinFx < 1.5) { vec3 c = fxCell(p); return mix(uSkA, uSkB, c.x) * (0.75 + 0.5 * c.y); }
  if (uFinFx < 2.5) { float n = 0.5 + 0.5 * skG(p * vec3(2.0, 5.0, 2.2) + vec3(0.0, 0.0, t * 0.05)); return mix(uSkA, uSkB, n * n * n); }
  if (uFinFx < 3.5) { vec4 d = fxDragon(p); float n = 0.5 + 0.5 * skG(p * vec3(3.0, 7.0, 2.4)); vec3 b = mix(uSkA, uSkB, n * 0.8); return mix(b, d.rgb / max(d.a, 0.02) * 0.62, d.a); }
  float f = fxFlame(fxUv(p), t); return mix(uSkA, uSkB, smoothstep(0.25, 0.7, f) * 0.8);
}
vec3 finGlow(vec3 p, vec3 N, vec3 V) {
  float t = uSkTime, ndv = clamp(dot(N, V), 0.0, 1.0); vec2 q = fxUv(p);
  if (uFinFx < 1.5) {   // 홀로그램: 보는 각도·자리마다 무지개가 흘러감 + 몇 칸만 반짝
    vec3 c = fxCell(p); float ph = ndv * 1.25 + dot(V, vec3(0.9, 0.7, 0.4)) * 0.8 + p.z * 0.42 + p.y * 0.9 + (c.x - 0.5) * 0.5 + t * 0.035;
    vec3 ir = 0.5 + 0.5 * cos(6.2832 * (ph + vec3(0.0, 0.33, 0.67)));
    float sp = pow(0.5 + 0.5 * cos(6.2832 * (c.y + ndv * 2.6 + V.x * 1.7 + t * 0.06)), 14.0);
    float ln = 1.0 - smoothstep(0.0, 0.05, c.z);
    return ir * (0.10 + 0.17 * c.y + 0.20 * pow(1.0 - ndv, 2.0)) + ir * ln * 0.16 + mix(ir, vec3(1.0), 0.35) * sp * 0.3;
  }
  if (uFinFx < 2.5) {   // 벼락: 줄기 셋이 엇갈려 번쩍이고, 꺼진 동안에도 옅게 남음
    vec3 o = vec3(0.0);
    for (int i = 0; i < 3; i++) { float s = float(i), tk = t * (0.9 + 0.23 * s) + s * 2.1, k = floor(tk), f = tk - k, fl = 0.30 + 1.15 * exp(-f * 5.0) * (0.65 + 0.35 * step(0.5, fract(f * 11.0))) * step(0.35, fxH(k + s * 19.0));
      vec2 b = fxBolt(vec2(q.x + s * 3.7, q.y - 0.15 + s * 0.16), s + 1.0 + 4.0 * floor(k * 0.25)); o += (mix(uSkC, vec3(1.0), 0.75) * b.x * 1.25 + uSkC * b.y * 0.2) * fl; }
    return o;
  }
  if (uFinFx < 3.5) {   // 용: 금빛 결 + 몸을 따라 지나가는 빛줄기
    vec4 d = fxDragon(p); float lu = dot(d.rgb, vec3(0.3, 0.6, 0.1)), sw = exp(-pow(fract(p.z * 0.31 + p.y * 0.12 + t * 0.16) - 0.5, 2.0) * 190.0);
    return d.rgb * (0.02 + 0.34 * sw + 0.22 * pow(1.0 - ndv, 2.0)) * smoothstep(0.08, 0.35, lu) + skMetalSheen(N, V, p, uSkC, 0.28 * d.a * smoothstep(0.1, 0.4, lu));
  }
  float f = fxFlame(q, t), hot = smoothstep(0.735, 0.775, f);   // 도깨비불: 푸른 겉불 → 밝은 속불
  return uSkC * (smoothstep(0.3, 0.5, f) * 0.05 + smoothstep(0.47, 0.505, f) * 0.17 + smoothstep(0.61, 0.645, f) * 0.3) + uSkD * hot * (0.3 + 0.35 * smoothstep(0.8, 1.0, f));   // 세 겹의 혀가 또렷하게 갈라짐(전에는 번져서 얼룩처럼 보였음)
}
`;
  // 용 그림(우리가 붓 길을 짜서 그림): 굽이치는 몸 + 비늘 + 등지느러미 + 뿔·수염·갈기 + 구름
  let _dragonTex = null;
  function dragonTex() {
    if (_dragonTex) return _dragonTex;
    const W = 1536, H = 340, c = document.createElement("canvas"); c.width = W; c.height = H; const g = c.getContext("2d");
    let sd = 11; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const cloud = (x, y, r, a) => { g.save(); g.globalAlpha = a; g.lineCap = "round"; for (const [dx, k] of [[0, 1], [r * 1.25, 0.72], [-r * 1.15, 0.66]]) { const R = r * k; for (let i = 0; i < 3; i++) { g.strokeStyle = i ? "#7fb8c4" : "#d8ecec"; g.lineWidth = Math.max(2, R * 0.15); g.beginPath(); g.arc(x + dx, y, R * (1 - i * 0.3), Math.PI * (0.92 + i * 0.12), Math.PI * (2.1 - i * 0.05)); g.stroke(); } } g.strokeStyle = "#d8ecec"; g.lineWidth = 3; g.beginPath(); g.moveTo(x - r * 2.6, y + r * 0.12); g.quadraticCurveTo(x, y + r * 0.34, x + r * 2.8, y + r * 0.06); g.stroke(); g.restore(); };
    cloud(210, 292, 30, 0.8); cloud(610, 44, 26, 0.75); cloud(905, 300, 30, 0.8); cloud(430, 306, 22, 0.6); cloud(1080, 40, 20, 0.55); cloud(60, 60, 24, 0.7);
    // 몸 가운데 길: 꼬리(왼쪽) → 머리(오른쪽)
    const P = t => [80 + 1120 * t, 172 + Math.sin(t * Math.PI * 4.6 + 2.2) * (88 - 46 * t) - 12 * t], wd = t => 6 + 46 * Math.pow(Math.sin(Math.min(1, t * 1.08 + 0.02) * Math.PI * 0.5), 0.9) * (1 - 0.22 * Math.max(0, t - 0.72) / 0.28);
    const N = 380, pt = []; for (let i = 0; i <= N; i++) { const t = i / N, a = P(Math.max(0, t - 0.004)), b = P(Math.min(1, t + 0.004)), l = Math.hypot(b[0] - a[0], b[1] - a[1]); pt.push({ t, p: P(t), n: [-(b[1] - a[1]) / l, (b[0] - a[0]) / l], d: [(b[0] - a[0]) / l, (b[1] - a[1]) / l], w: wd(t) }); }
    const at = (o, k) => [o.p[0] + o.n[0] * o.w * k, o.p[1] + o.n[1] * o.w * k];
    // 등지느러미(위쪽 불꽃 모양)
    for (let i = 6; i < N - 6; i += 6) { const o = pt[i], a = at(o, -0.86), q = pt[Math.min(N, i + 7)], b = at(q, -0.86), h = o.w * 0.62 + 7; g.beginPath(); g.moveTo(a[0], a[1]); g.quadraticCurveTo(a[0] - o.n[0] * h * 0.4 - o.d[0] * 4, a[1] - o.n[1] * h * 0.4 - o.d[1] * 4, a[0] - o.n[0] * h - o.d[0] * h * 0.75, a[1] - o.n[1] * h - o.d[1] * h * 0.75); g.quadraticCurveTo(b[0] - o.n[0] * h * 0.32, b[1] - o.n[1] * h * 0.32, b[0], b[1]); g.fillStyle = i % 12 ? "#c4472a" : "#e2703a"; g.fill(); }
    // 꼬리 끝 털
    for (let i = 0; i < 7; i++) { const a = (i - 3) * 0.27; g.beginPath(); g.moveTo(78, P(0.01)[1]); g.quadraticCurveTo(48, P(0)[1] + a * 46 - 6, 18 + Math.abs(i - 3) * 6, P(0)[1] + a * 78); g.strokeStyle = i % 2 ? "#e2703a" : "#c4472a"; g.lineWidth = 7 - Math.abs(i - 3); g.lineCap = "round"; g.stroke(); }
    // 다리(몸 뒤): 허벅지 + 발톱 넷
    const leg = (t, dir, sz) => { const o = pt[Math.round(t * N)], a = at(o, 0.45), kx = a[0] + dir * 34 * sz, ky = a[1] + 46 * sz, fx = kx + dir * 26 * sz, fy = ky + 26 * sz; g.lineCap = "round"; g.lineJoin = "round"; for (const [col, k] of [["#5a3a0c", 1.22], ["#cf9a2c", 1]]) { g.strokeStyle = col; g.lineWidth = 27 * sz * k; g.beginPath(); g.moveTo(a[0], a[1]); g.lineTo(kx, ky); g.stroke(); g.lineWidth = 17 * sz * k; g.beginPath(); g.moveTo(kx, ky); g.lineTo(fx, fy); g.stroke(); } for (let i = 0; i < 4; i++) { const an = Math.PI * 0.5 + (i - 1.6) * 0.62 - dir * 0.7; g.beginPath(); g.moveTo(fx + Math.cos(an + 0.3) * 9 * sz, fy + Math.sin(an + 0.3) * 9 * sz); g.quadraticCurveTo(fx + Math.cos(an) * 25 * sz, fy + Math.sin(an) * 25 * sz, fx + Math.cos(an - 0.28) * 34 * sz, fy + Math.sin(an - 0.28) * 34 * sz); g.lineTo(fx + Math.cos(an - 0.5) * 8 * sz, fy + Math.sin(an - 0.5) * 8 * sz); g.closePath(); g.fillStyle = "#f4ead0"; g.fill(); } };
    leg(0.27, -1, 0.85); leg(0.3, 1, 0.85); leg(0.71, -1, 1); leg(0.75, 1, 1);
    // 몸: 테두리 → 바탕 → 비늘 → 배
    const strip = (k0, k1, i0 = 0, i1 = N) => { g.beginPath(); for (let i = i0; i <= i1; i++) { const q = at(pt[i], k0); i === i0 ? g.moveTo(q[0], q[1]) : g.lineTo(q[0], q[1]); } for (let i = i1; i >= i0; i--) { const q = at(pt[i], k1); g.lineTo(q[0], q[1]); } g.closePath(); };
    g.lineJoin = "round"; strip(-1, 1); g.strokeStyle = "#4b2f08"; g.lineWidth = 8; g.stroke(); g.fillStyle = "#a87518"; g.fill();
    g.save(); strip(-1, 0.55); g.clip();
    for (let i = 2, r = 0; i < N; r++) { const o = pt[Math.round(i)], s = Math.max(3.2, o.w * 0.27); for (let k = -1.1 + (r % 2) * 0.15; k < 0.7; k += 0.3) { const q = at(o, k); const L = g.createRadialGradient(q[0] + o.d[0] * s * 0.5, q[1] + o.d[1] * s * 0.5 - s * 0.3, s * 0.1, q[0], q[1], s * 1.15), hi = 1 - Math.min(1, Math.abs(k + 0.35) * 0.8); L.addColorStop(0, hi > 0.55 ? "#ffe9a0" : "#eebf55"); L.addColorStop(0.6, hi > 0.55 ? "#e0a637" : "#b97f1e"); L.addColorStop(1, "#5f3d0a"); g.fillStyle = L; g.beginPath(); g.arc(q[0], q[1], s, 0, 7); g.fill(); } i += Math.max(1.1, o.w * 0.082); }
    g.restore();
    for (let i = 4; i < N - 3; i += 3) { strip(0.52, 0.98, i, i + 2); g.fillStyle = "#f3dfae"; g.fill(); }
    strip(0.45, 0.55); g.fillStyle = "#5f3d0a"; g.fill();
    // 갈기 → 머리 → 뿔·수염
    const h = pt[N], hx = h.p[0] + 6, hy = h.p[1]; g.save(); g.translate(hx, hy); g.rotate(-0.12);
    const taper = (x0, y0, x1, y1, x2, y2, w0, col, ed) => { for (const [cc, e] of ed ? [[ed, 3.5], [col, 0]] : [[col, 0]]) { g.fillStyle = cc; for (let i = 0; i <= 90; i++) { const k = i / 90, q = 1 - k, x = q * q * x0 + 2 * q * k * x1 + k * k * x2, y = q * q * y0 + 2 * q * k * y1 + k * k * y2; g.beginPath(); g.arc(x, y, Math.max(0.8, w0 * (1 - k * 0.92)) + e, 0, 7); g.fill(); } } };
    for (let i = 0; i < 26; i++) { const k = (i * 7 % 26) / 25, a = Math.PI * (0.76 + 0.52 * k), l = 100 + rnd() * 62, sx = -4 - 8 * Math.sin(k * 3.1), sy = 40 - 74 * k, bend = (k - 0.5) * -50 + (rnd() - 0.5) * 34; taper(sx, sy, sx + Math.cos(a) * l * 0.55, sy + Math.sin(a) * l * 0.55 - bend, sx + Math.cos(a) * l * 1.1, sy + Math.sin(a) * l * 0.86, 9, ["#a8351f", "#d8562c", "#f0a04c"][i % 3]); }
    const poly = (a, f, s, w) => { g.beginPath(); a.forEach((q, i) => q.length === 2 ? (i ? g.lineTo(q[0], q[1]) : g.moveTo(q[0], q[1])) : g.quadraticCurveTo(q[0], q[1], q[2], q[3])); g.closePath(); g.fillStyle = f; g.fill(); if (s) { g.strokeStyle = s; g.lineWidth = w || 5; g.stroke(); } };
    for (const [ox, oy, k, cc] of [[-4, -4, 0.92, "#c9b98e"], [14, 0, 1, "#f1e5c6"]]) { taper(ox + 12, -34 + oy, ox - 34 * k, -58 + oy, ox - 112 * k, -62 + oy, 9, cc, "#5a431b"); taper(ox - 34 * k, -53 + oy, ox - 44 * k, -78 + oy, ox - 84 * k, -96 + oy, 6, cc, "#5a431b"); taper(ox - 34 * k, -53 + oy, ox - 40 * k, -60 + oy, ox - 60 * k, -62 + oy, 6.5, cc); }   // 사슴 같은 뿔
    for (let i = 0; i < 7; i++) taper(30 + i * 12, 46, 14 + i * 10, 74, -8 + i * 11, 92 + (i % 3) * 8, 5, i % 2 ? "#d8562c" : "#f0a04c");   // 턱수염
    poly([[-22, 22], [30, 58, 96, 52], [132, 48, 150, 30], [120, 34, 86, 24], [40, 14, -4, 4]], "#c98f27", "#4b2f08", 5);   // 아래턱
    poly([[8, 12], [70, 34, 140, 26], [120, 12, 60, 2]], "#7a1f1a");   // 입 안
    poly([[-30, 18], [-44, -22, 0, -42], [30, -52, 58, -34], [90, -36, 112, -22], [140, -34, 166, -16], [176, 2, 158, 12], [110, 20, 62, 4], [20, 4, -4, 20]], "#dfa437", "#4b2f08", 5);   // 위턱·이마
    poly([[-18, -8], [8, -36, 48, -30], [92, -30, 118, -14], [70, -22, 30, -10], [4, 2, -18, 12]], "#ffe08a");
    for (const [x, y, d] of [[86, 11, 1], [108, 15, 1], [130, 16, 1], [150, 13, 1], [66, 6, 1], [92, 30, -1], [118, 32, -1], [138, 31, -1]]) poly([[x - 6, y], [x + 1, y + d * 17], [x + 6, y]], "#fff8e6");
    poly([[36, -20], [54, -34, 78, -18], [58, -10, 36, -20]], "#2a1204"); g.fillStyle = "#ff5a2c"; g.beginPath(); g.arc(60, -20, 6.5, 0, 7); g.fill(); g.fillStyle = "#fff3c4"; g.beginPath(); g.arc(62, -22, 2.4, 0, 7); g.fill();
    poly([[30, -30], [58, -52, 92, -30], [60, -36, 30, -30]], "#c4472a"); g.fillStyle = "#4b2f08"; g.beginPath(); g.ellipse(152, -10, 6, 4, 0.4, 0, 7); g.fill();
    g.lineCap = "round"; for (const [y, a, b] of [[-4, 60, 88], [6, 84, 56]]) { g.strokeStyle = "#f2c868"; g.lineWidth = 5; g.beginPath(); g.moveTo(154, y); g.bezierCurveTo(200, y - a, 214, y + a * 0.6, 196 - b * 0.4, y + b + 24); g.stroke(); }
    g.restore();
    // 여의주
    { const x = 1448, y = 214, L = g.createRadialGradient(x - 7, y - 8, 2, x, y, 25); L.addColorStop(0, "#ffffff"); L.addColorStop(0.35, "#9df4ff"); L.addColorStop(1, "#1f7f9c"); g.fillStyle = L; g.beginPath(); g.arc(x, y, 23, 0, 7); g.fill(); for (let i = 0; i < 5; i++) { const a = i * 1.257 - 0.6; g.strokeStyle = i % 2 ? "#ff9a3c" : "#ffd25c"; g.lineWidth = 6; g.beginPath(); g.arc(x, y, 31, a, a + 0.8); g.stroke(); } }
    const t = _dragonTex = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; t.wrapT = THREE.ClampToEdgeWrapping; t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = MOBILE ? 2 : 8; t.premultiplyAlpha = true;
    return t;
  }
  const finCache = {};
  let _gunUp = null;   // 12/18 THREE 가 준비된 뒤에 만듦(맨 위에서 만들면 첫 화면이 멈춤)
  function finMats(it, isFp) {
    const ck = it.id + (isFp ? "_fp" : "_3p");
    if (finCache[ck]) return finCache[ck];
    const G = gunMats(), cA = new THREE.Color(it.a || it.col || "#666666");
    const cB = new THREE.Color(it.b || it.col || "#333333"), cC = new THREE.Color(it.c || it.col || "#999999");
    const cD = it.d ? new THREE.Color(it.d) : cB.clone().multiplyScalar(0.45);
    const weak = !!(MOBILE || LIGHT || Q.oldGpu || Q.lv >= 4);
    const isJagae = it.fin === "jagae", isEmber = it.fin === "ember", fx = FIN_FX[it.pat] || 0;
    const mk = (base, amt, isMetal) => {
      const m = base.clone(); m.color.setRGB(1, 1, 1); m.userData = { metEnv: base.userData.metEnv, gunFin: true };
      gunFx(m, base.userData.gunKind, !!base.userData.gunFp);   // 12/21 실사 무늬·닳음도 스킨 위에(스킨 색 → 그 위에 긁힘·모서리 닳음)
      if (it.metal) m.gnU.uGnW.value.set(Math.min(1, cC.r * 0.75 + 0.25), Math.min(1, cC.g * 0.75 + 0.25), Math.min(1, cC.b * 0.75 + 0.25), m.gnU.uGnW.value.w);   // 도금 총: 닳은 곳도 같은 금속 빛(더 밝게)
      if ((it.metal || isJagae) && !isMetal) { const k = m.gnU.uGnK.value; k.y *= 0.3; k.z *= 0.4; k.w *= 0.3; }   // 도금·옻칠 총: 손잡이·개머리판의 오톨도톨 무늬를 약하게(매끈한 금속·칠 느낌, 미리보기 점무늬 방지)
      const gh = m.gnHook;
      const U = {
        uSkA: { value: cA }, uSkB: { value: cB }, uSkC: { value: cC }, uSkD: { value: cD }, uSkS: { value: 2.6 }, uSkUp: { value: _gunUp || (_gunUp = new THREE.Vector3(0, 1, 0)) },
        uSkTex: { value: fx === 3 ? dragonTex() : patTex(it.tex) }, uSkTs: { value: 1 / (it.tile || 0.62) }, uFinFx: { value: fx }, uFinAmt: { value: amt }, uFinPat: { value: it.tex ? 1 : 0 }, uFinMet: { value: it.metal ? 1 : 0 },
        uFinJagae: { value: isJagae ? 1 : 0 }, uFinEmber: { value: isEmber ? 1 : 0 },
        uFinDyn: { value: weak ? 0 : 1 }, uFinAnim: { value: (isEmber && isFp && !weak) || fx ? 1 : 0 }, uSkTime: SKIN_TIME,
      };
      if (it.metal) {
        m.metalness = isMetal ? 0.86 : 0.78; m.roughness = isMetal ? 0.34 : 0.40;   // 12/19 거울 조각 반사 방지: 부드러운 브러시드 금속 거칠기
        if (it.id === "silvergun") m.color.set("#ddeaff");   // 12/19 은 도금 분홍빛 억제: 노을·따뜻한 반사에서도 중립 푸른 회색 금속 유지
        m.userData.metEnv = isMetal ? 0.92 : 0.80;
        if (gunEnvTex || envMap) { m.envMap = gunEnvTex || envMap; m.envMapIntensity = m.userData.metEnv; }
      } else if (isJagae) {
        m.metalness = 0.22; m.roughness = 0.28;   // 검은 옻칠의 부드러운 광택(거울 조각 번쩍임 없이)
      } else if (fx) {
        m.metalness = fx === 1 ? 0.35 : 0.2; m.roughness = fx === 1 ? 0.3 : fx === 3 ? 0.36 : 0.5;
      } else if (isEmber) {
        m.metalness = 0.05; m.roughness = 0.86;   // 그을린 숯의 무광 표면
      }
      m.onBeforeCompile = sh => {
        gh(sh);
        Object.assign(sh.uniforms, U);
        sh.vertexShader = "varying vec3 vSkP, vSkN;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvSkP = position; vSkN = normal;");
        sh.fragmentShader = SKIN_GLSL + "uniform vec3 uSkB, uSkD; vec3 gFin = vec3(0.0); uniform float uFinAmt, uFinPat, uFinMet, uFinJagae, uFinEmber, uFinDyn, uFinAnim, uSkTime, uFinFx;\n" + FIN_GLSL + sh.fragmentShader
          .replace("#include <color_fragment>",
            "#include <color_fragment>\n{ vec3 gp = vSkP * uSkS; vec3 colP = uFinFx > 0.5 ? finBase(gp) : uFinPat > 0.5 ? (gFin = skPhoto(gp, gp.y)) : uSkA; if (uFinMet > 0.5) colP = uSkA * (0.17 + 1.13 * smoothstep(0.12, 0.6, gFin.g)); if (uFinJagae > 0.5) colP = mix(uSkA, mix(uSkC, uSkD, 0.5 + 0.5 * skG(gp * 6.0)) * 0.6, 1.0 - smoothstep(0.22, 0.46, gFin.g)); float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, colP * clamp(l / 0.03, 0.58, 1.75), uFinAmt); }")
          .replace("#include <opaque_fragment>",
            `{ vec3 gp = vSkP * uSkS; vec3 Nv = normalize(normal); vec3 Vv = normalize(vViewPosition);
              if (uFinFx > 0.5) outgoingLight += finGlow(gp, Nv, Vv) * uFinAmt;
              if (uFinMet > 0.5) outgoingLight += skMetalSheen(Nv, Vv, gp, uSkC, uFinAmt * smoothstep(0.12, 0.6, gFin.g));
              if (uFinJagae > 0.5) {
                float jm = 1.0 - smoothstep(0.22, 0.46, gFin.g);   // 새긴 넝쿨·모란 자리에 자개를 박음
                if (jm > 0.02) {
                  float ndv = clamp(dot(Nv, Vv), 0.0, 1.0);
                  float ph = uFinDyn > 0.5 ? (ndv * 1.15 + skG(gp * 4.5) * 0.28) : (0.45 + skG(gp * 4.5) * 0.22);
                  vec3 irid = 0.52 + 0.48 * cos(6.2832 * (ph + vec3(0.0, 0.33, 0.67)));
                  float sheen = 0.26 + (uFinDyn > 0.5 ? 0.32 * pow(1.0 - ndv, 1.8) : 0.14);
                  outgoingLight += irid * jm * sheen * uFinAmt;
                }
              }
              if (uFinEmber > 0.5) {
                float cr = smoothstep(0.05, 0.5, gFin.r - gFin.b);
                if (cr > 0.02) {
                  float pulse = uFinAnim > 0.5 ? (0.68 + 0.32 * sin(uSkTime * 2.1 + skG(gp * 3.0) * 2.2)) : 0.82;
                  outgoingLight += mix(uSkC, uSkD, smoothstep(0.45, 0.95, cr)) * cr * 0.72 * pulse * uFinAmt;
                }
              }
            }\n#include <opaque_fragment>`);
      };
      m.customProgramCacheKey = () => "gunFinPatV6" + m.gnKey;
      return m;
    };
    const baseAmt = it.amt || 0.88, mAmt = it.metal ? 0.94 : FIN_FX[it.pat] ? baseAmt * 0.92 : baseAmt * 0.38;
    return (finCache[ck] = { poly: mk(G.poly, baseAmt, false), metal: mk(G.metal, mAmt, true), polyF: mk(G.polyF, baseAmt, false), metalF: mk(G.metalF, mAmt, true) });
  }
  function applyGunFinish(root, it, isFp) {
    if (!it || !GM) return;
    const F = finMats(it, !!isFp);
    root.traverse(o => { if (!o.isMesh) return; const m = o.material; if (m === GM.poly || m === GM.wood) o.material = F.poly; else if (m === GM.metal || m === GM.steel) o.material = F.metal; else if (m === GM.polyF || m === GM.woodF) o.material = F.polyF; else if (m === GM.metalF || m === GM.steelF) o.material = F.metalF; });
  }
  // 12/27 꾸미기 헬멧: 모양은 island-helm.js(한 벌 = 그리기 1번), 재질은 한 셰이더(aHm = 무늬 그림 쓰는 정도·금속·거칠기). 멀면 숨고 몸통 헬멧의 같은 색이 보임(botLod)
  const helmGeo = {};
  function helmGeoOf(id) {
    if (helmGeo[id] !== undefined) return helmGeo[id];
    const d = window.ISLE_HELM && ISLE_HELM.build(id, LIGHT || MOBILE); if (!d) return (helmGeo[id] = null);
    const g = new THREE.BufferGeometry(), F = (n, a, k) => g.setAttribute(n, new THREE.Float32BufferAttribute(a, k));
    F("position", d.pos, 3); F("normal", d.nor, 3); F("uv", d.uv, 2); F("color", d.col, 3); F("aHm", d.hm, 3); g.setIndex(d.idx); g.computeBoundingSphere();
    return (helmGeo[id] = g);
  }
  function helmMat(rimU) {
    const m = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 1, metalness: 1, map: patNone(), normalMap: soldierClothNorm() });
    m.normalScale = new THREE.Vector2(0.3, 0.3); if (gunEnvTex || envMap) { m.envMap = gunEnvTex || envMap; m.envMapIntensity = 0.85; }
    m.onBeforeCompile = sh => {
      sh.uniforms.uRim = rimU; sh.uniforms.uRimC = RIM_C;
      sh.vertexShader = "attribute vec3 aHm; varying vec3 vHm;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvHm = aHm;");
      sh.fragmentShader = "uniform float uRim; uniform vec3 uRimC; varying vec3 vHm; vec3 hmT;\n" + sh.fragmentShader
        .replace("#include <map_fragment>", "hmT = mix(vec3(1.0), texture2D(map, vMapUv).rgb, vHm.x); diffuseColor.rgb *= hmT;")
        .replace("#include <roughnessmap_fragment>", "float hmY = vHm.x > 0.5 ? smoothstep(0.08, 0.3, dot(hmT, vec3(0.3333))) : 1.0; float roughnessFactor = mix(0.85, vHm.z, hmY);")
        .replace("#include <metalnessmap_fragment>", "float metalnessFactor = vHm.y * hmY;")
        .replace("#include <normal_fragment_maps>", "vec3 hmN = normal;\n#include <normal_fragment_maps>\nnormal = normalize(mix(hmN, normal, smoothstep(0.6, 0.85, vHm.z)));")
        .replace("#include <opaque_fragment>", "{ vec3 hN = normalize(normal), hV = normalize(vViewPosition); float hs = pow(max(dot(hN, normalize(hV + vec3(0.36, 0.62, 0.34))), 0.0), 14.0) * 0.5 + pow(max(dot(hN, normalize(hV + vec3(-0.46, 0.38, -0.3))), 0.0), 7.0) * 0.16; outgoingLight += diffuseColor.rgb * hs * vHm.y * hmY; }\n" + RIM_GLSL);
    };
    m.customProgramCacheKey = () => "helmV1";
    return m;
  }
  function helmShow(rig) { if (!rig.helm) return; const v = rig.helm.visible = rig.helmOn && !rig.lodFar; if (rig.skU && rig.skU.uHelOn.value) rig.skU.uHelOn.value = v ? 2 : 1; }
  function setHelm(rig, it) {   // rig 에 헬멧 it 을 씌움(없으면 벗음)
    const g = it && rig.helmBone ? helmGeoOf(it.id) : null; rig.helmOn = !!g;
    if (g && !rig.helm) { rig.helm = new THREE.Mesh(g, helmMat(rig.helmRim)); rig.helm.castShadow = false; rig.helm.receiveShadow = false; rig.helmBone.add(rig.helm); rig.helmMats.push(rig.helm.material); }
    if (!rig.helm) return;
    if (g) { rig.helm.geometry = g; const S = ISLE_HELM.SPEC[it.id], m = rig.helm.material, sd = S.leaf ? THREE.DoubleSide : THREE.FrontSide; m.map = patTex(S.tex); if (m.side !== sd) { m.side = sd; m.needsUpdate = true; } }   // 풀잎은 뒷면도 보임
    helmShow(rig);
  }
  // ───────── 꾸미기 미리보기(12/17 BK '캐릭터 모양으로 예쁘게 그럴 듯하게') ─────────
  // 꾸미기 창(island-prog)이 부름: 진짜 병사 모델 + 판과 같은 무늬 셰이더(보이는 것 = 판에서 입는 것).
  // 새 WebGL 문맥을 만들지 않고 본 렌더러로 화면 버퍼 귀퉁이에 그린 뒤 바로 2D 캔버스로 복사(drawImage). 창이 열린 동안 본 루프는 쉼(pvHold),
  // 돌리기는 30fps 이하, 창을 닫으면 그리기 멈춤. 칸 그림(썸네일)은 처음 열 때 한 번만 그려 캔버스로 기억.
  let pvHold = false;
  window.__islePreview = (() => {
    const PV_ID = 98, P = { n: 0, ms: 0, cpu: 0, max: 0, thumbMs: 0, thumbN: 0, compileMs: 0 };
    let W = null, cv = null, cx = null, raf = 0, last = 0, ang = 0.55, spin = 1, drag = null, cos = {}, thumbs = null, busy = null;
    const _v4 = [], _sc = [];
    function ok() { return !!(renderer && SOLDIER && SOLDIER_MIX && assetsReady && window.THREE_EXT && window.THREE_EXT.SkeletonUtils && window.GAME_ASSETS && (!started || resultShown)); }
    function grad(top, bot) {   // 뒷배경: 첫 화면과 같은 어두운 회색(위) → 거의 검정(아래)
      const c = document.createElement("canvas"); c.width = 4; c.height = 256; const g = c.getContext("2d");
      const L = g.createLinearGradient(0, 0, 0, 256); L.addColorStop(0, top); L.addColorStop(0.62, bot); L.addColorStop(1, "#060d12");
      g.fillStyle = L; g.fillRect(0, 0, 4, 256); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    }
    function disc() {   // 발밑 받침: 옅은 빛이 가장자리로 사라짐 + 접지 그림자
      const c = document.createElement("canvas"); c.width = c.height = 128; const g = c.getContext("2d"), R = g.createRadialGradient(64, 64, 4, 64, 64, 64);
      R.addColorStop(0, "rgba(232,214,190,0.34)"); R.addColorStop(0.55, "rgba(190,176,156,0.14)"); R.addColorStop(1, "rgba(0,0,0,0)");
      g.fillStyle = R; g.fillRect(0, 0, 128, 128); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
      const m = new THREE.Mesh(new THREE.CircleGeometry(0.95, 40).rotateX(-Math.PI / 2), new THREE.MeshBasicMaterial({ map: t, transparent: true, depthWrite: false, toneMapped: false }));
      m.position.y = 0.005; return m;
    }
    function build() {
      if (W) return W;
      if (!FAR_U.value) FAR_U.value = new THREE.Vector3(0, 0.027, 1); if (!FAR_R.value) FAR_R.value = new THREE.Vector3(16, 42, 1.6); if (!RIM_C.value) RIM_C.value = new THREE.Vector3(0.5, 0.6, 0.65);   // 판을 만들기 전(가벼운 시작)에 꾸미기를 열면 이 두 값이 비어 그림이 하나도 안 나왔음
      const sc = new THREE.Scene(), cam = new THREE.PerspectiveCamera(30, 0.75, 0.1, 30);
      sc.background = grad("#4a5659", "#1a2326"); if (envMap) { sc.environment = envMap; }
      sc.add(new THREE.HemisphereLight("#d6e8f2", "#3b3a30", 1.1));
      const key = new THREE.DirectionalLight("#fff0da", 3.0); key.position.set(2.2, 3.4, 3.0); sc.add(key);   // 부드러운 앞 왼쪽 위 빛
      const rim = new THREE.DirectionalLight("#9fe6ff", 3.4); rim.position.set(-2.4, 2.6, -3.2); sc.add(rim);   // 뒤에서 테두리 빛
      const rim2 = new THREE.DirectionalLight("#ffd7a8", 1.4); rim2.position.set(2.8, 1.6, -2.4); sc.add(rim2);
      const fill = new THREE.DirectionalLight("#b9d2ff", 0.6); fill.position.set(-3, 1.2, 2); sc.add(fill);
      const floor = new THREE.Group(); floor.add(disc()); const cs = contactShadow(); cs.scale.setScalar(0.85); floor.add(cs); sc.add(floor);
      const rig = window.GAME_ASSETS.createRiggedSoldierMesh("enemy", "bot"); if (!rig) return null;
      rig.group.traverse(o => { if (o.isMesh && o.geometry && /Ring|Sphere|Capsule/.test(o.geometry.type)) { o.visible = false; o.castShadow = false; } });
      if (rig.iceCage) rig.iceCage.visible = false;
      cosOf[PV_ID] = cos;
      const F = { id: PV_ID, ai: { state: "fight" } };   // 총을 앞으로 든 자세(쉬는 자세는 개머리판이 어깨 뒤로 튀어나옴)
      if (!dressSoldier(rig, 0, MATE_COL, F) || !rig.skU) return null;
      if (rig.muzzleFlash) rig.muzzleFlash.visible = false;
      if (rig.actions && rig.actions.idle) rig.actions.idle.play();
      sc.add(rig.group);
      const gunPiv = new THREE.Group(); gunPiv.position.set(0, 1.1, 0); sc.add(gunPiv); gunPiv.visible = false;
      const gunG = new THREE.Group(); gunPiv.add(gunG);
      const nadG = new THREE.Group(); gunPiv.add(nadG); nadG.visible = false;
      W = { sc, cam, rig, F, gunPiv, gunG, nadG, floor, gunId: undefined };
      return W;
    }
    function gunInto(parent, it, held, wid) {   // 적 손 총 틀(소총)을 복사해 마감 입히기. wid = '무기' 칸에서 고른 총
      for (const c of parent.children.slice()) if (!c.isSprite) parent.remove(c);
      const T = botGunTpl(wid || "rifle"); if (!T) return;
      const c = T.clone(true); while (c.children.length) { const k = c.children[0]; parent.add(k); }
      if (held) W.rig.holdId = wid || "rifle";   // 판과 같은 자세(개머리판을 어깨에 대고 두 손으로 쥠)
      applyGunFinish(parent, it, true);
    }
    function nadeInto(it) {   // 던지는 무기 칸: 연막탄 · 수류탄 · 섬광탄을 나란히
      const id = it ? it.id : ""; W.gunG.visible = false; W.nadG.visible = true; if (W.nadId === id) return; W.nadId = id; W.nadG.clear();
      for (const [k, x, z, r] of [["smoke", -0.255, 0.02, 0.5], ["frag", 0, 0.05, -0.35], ["flash", 0.245, 0.02, 0.1]]) { const m = nadeModel(k, k === "frag" ? 3.4 : 3.1, false, it); m.position.set(x, k === "frag" ? -0.02 : 0.015, z); m.rotation.y = r; W.nadG.add(m); }
    }
    function gunShow() { W.gunG.visible = true; W.nadG.visible = false; }
    function fitGun() {   // 총만 찍을 때: 옆모습, 피벗(0,1.1,0) 기준 길이 0.76m 로 중심 정렬(회전 시 매 프레임 할당 없음)
      const G = W.gunG, P = W.gunPiv; G.position.set(0, 0, 0); G.scale.setScalar(1); G.rotation.set(0, 0, W.wid === "oar" ? Math.PI / 2 : 0);   // 노는 넓적한 날이 보이게
      P.position.set(0, 0, 0); P.rotation.set(0, 0, 0); P.updateMatrixWorld(true);   // 12/18 피벗 높이(1.1)·회전을 빼고 재야 가운데에 옴(전엔 화면 아래로 밀려 잘림)
      const b = new THREE.Box3().setFromObject(G), sz = b.getSize(new THREE.Vector3()), c = b.getCenter(new THREE.Vector3()), k = Math.min(0.76 / Math.max(0.2, Math.hypot(sz.x, sz.z)), 0.8 / Math.max(0.1, sz.y), W.wid && HANDGUN[W.wid] ? 1.75 : 9);   // 활은 높이에 맞추고, 권총은 긴 총보다 작게 보임
      G.scale.setScalar(k); G.position.set(-c.x * k, -c.y * k, -c.z * k);
      P.position.set(0, 1.1, 0); W.gunPiv.rotation.set(0, -Math.PI / 2 + 0.36, 0.05);
    }
    function dress(c) {   // c = { suit, helmet, gun } (ISLE_PROG 항목)
      setSkin(W.rig.skU, c);
      setHelm(W.rig, c.helmet);
      const wid = c.wpn || "", gid = (c.gun ? c.gun.id : "") + (wid ? "@" + wid : "");
      if (focus === "nade") { nadeInto(c.nade); W.gunPiv.position.set(0, 1.1, 0); } else gunShow();
      if (W.gunId !== gid) { W.gunId = gid; W.wid = wid; gunInto(W.rig.weaponAnchor, c.gun, true, wid); gunInto(W.gunG, c.gun, false, wid); fitGun(); }
    }
    function pose(dt) {   // 마네킹 동작 → 병사 뼈(판과 같은 길). 테두리 빛 거리 계산이 본 사진기를 보므로 잠깐 미리보기 사진기 자리로
      const r = W.rig, cp = camera.position.clone();
      r.group.rotation.y = ang; r.group.updateMatrixWorld(true);
      if (r.mixer) r.mixer.update(dt);
      camera.position.copy(W.cam.position); try { r.postAnimate(dt, true, 0); } finally { camera.position.copy(cp); }
    }
    function frame(kind) {   // 사진기 구도: full 온몸 · head 머리·어깨 · gun 총만
      const c = W.cam;
      if (kind === "head") { c.fov = 24; c.position.set(0.55, 1.62, 1.55); c.lookAt(0, 1.5, 0); }
      else if (kind === "gun") { c.fov = 24; c.position.set(0.0, 1.24, 2.85); c.lookAt(0, 1.1, 0); }
      else if (kind === "card") { c.fov = 25; c.position.set(0.55, 1.35, 2.9); c.lookAt(0, 1.08, 0); }
      else { c.fov = 27; c.position.set(0.55, 1.15, 5.0); c.lookAt(0, 0.86, 0); }
    }
    // 큰 무대 사진기: 고른 칸에 따라 부드럽게 다가감(헬멧 = 위쪽, 총 = 가슴 높이)
    const FOC = { full: [0.55, 1.12, 5.3, 0.84, 27], helmet: [0.25, 1.62, 2.3, 1.36, 27], gun: [0.6, 1.25, 4.5, 0.98, 27], nade: [0.6, 1.25, 4.5, 0.98, 27] };
    let focus = "full", fz = null, holdT = 0;
    const HOLD = { helmet: 1.3, gun: 0.95, nade: 0.95 };
    function frameBig(dt) {
      if (focus === "gun" || focus === "nade") {
        // 12/18 총 탭 미리보기: 캔버스 가로세로 비율에 맞춰 거리를 계산해 PC 세로·폰 가로 모두 총구·개머리판이 안 잘리게
        const asp = cv && cv.height > 0 ? cv.width / cv.height : 0.75;
        const zFit = Math.max(2.65, 0.48 / (Math.tan(12 * Math.PI / 180) * Math.min(1, asp)) * 1.16);
        const c = W.cam; const lo = W.wid ? (asp < 0.95 ? 0.16 : 0.13) : 0;   // '무기' 칸은 아래에 성능 판이 있어 총을 위로 올림
        c.fov = 24; c.position.set(0, 1.24 - lo, zFit * (W.wid === "bow" ? 1.25 : 1)); c.lookAt(0, 1.1 - lo, 0);
        return;
      }
      const T = FOC[focus] || FOC.full; if (!fz) fz = T.slice();
      const a = dt > 0 ? 1 - Math.exp(-dt * 6) : 1; for (let i = 0; i < 5; i++) fz[i] += (T[i] - fz[i]) * a;
      const c = W.cam; c.fov = fz[4]; c.position.set(fz[0], fz[1], fz[2]); c.lookAt(0, fz[3], 0);
    }
    // 본 렌더러로 화면 버퍼 왼쪽 아래 w×h 에 그리고 같은 순간 2D 캔버스로 복사(화면 버퍼를 지우기 전에 읽어야 해서 같은 함수 안에서)
    // tile(x, y, w, h): 화면 버퍼의 (x, y)(왼쪽 아래 기준, 장치 픽셀)에 그림. 가위 안만 지워져 섬 그림 나머지는 그대로
    function tile(x, y, w, h) {
      const pr = renderer.getPixelRatio(), vp = renderer.getViewport(new THREE.Vector4()), sc = renderer.getScissor(new THREE.Vector4()), st0 = renderer.getScissorTest(), sm = renderer.shadowMap.autoUpdate;
      W.cam.aspect = w / h; W.cam.updateProjectionMatrix();
      renderer.setRenderTarget(null);
      const X = (x + 0.01) / pr, Y = (y + 0.01) / pr, Ww = (w + 0.01) / pr, Hh = (h + 0.01) / pr;
      renderer.setViewport(X, Y, Ww, Hh); renderer.setScissor(X, Y, Ww, Hh); renderer.setScissorTest(true); renderer.shadowMap.autoUpdate = false;
      try { renderer.render(W.sc, W.cam); } finally { renderer.shadowMap.autoUpdate = sm; renderer.setScissorTest(st0); renderer.setScissor(sc); renderer.setViewport(vp); }
    }
    function draw(ctx, w, h) {   // 그리고 같은 순간 2D 캔버스로 복사(비율 유지 + 폰 해상도 보정)
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2());
      const s = Math.min(1, sz.x / Math.max(1, w), sz.y / Math.max(1, h));
      w = Math.max(64, Math.floor(w * s)); h = Math.max(64, Math.floor(h * s));
      tile(0, 0, w, h); ctx.drawImage(renderer.domElement, 0, sz.y - h, w, h, 0, 0, ctx.canvas.width, ctx.canvas.height);
    }
    let savedPr = null;
    function tick(now) {
      raf = requestAnimationFrame(tick);
      if (!cv || !cv.isConnected) return stop();
      if (now - last < 33) return;   // 30fps 이하
      const dt = last ? Math.min(0.1, (now - last) / 1000) : 0; last = now;
      SKIN_TIME.value = now * 0.001;
      if (!drag) {   // 헬멧·총 칸에서는 잘 보이는 3/4 각도에 머물며 조금만 흔들림, 그 밖엔 천천히 돎
        const hold = HOLD[focus];
        if (hold != null && spin) { holdT += dt; const want = hold + 0.28 * Math.sin(holdT * 0.7), d = ((want - ang) % 6.2832 + 9.4248) % 6.2832 - 3.1416; ang += d * (1 - Math.exp(-dt * 3)); }
        else ang += dt * 0.42 * spin;
      }
      if (W && W.rig && W.rig.weaponAnchor) W.rig.weaponAnchor.visible = focus !== "helmet";   // 12/18 헬멧 탭 총구 잘림 방지
      const t0 = performance.now();
      if (focus === "gun" || focus === "nade") {
        W.rig.group.visible = false; W.floor.visible = false; W.gunPiv.visible = true;
        W.gunPiv.rotation.y = focus === "nade" ? ang - HOLD.nade : -Math.PI / 2 + 0.36 + (ang - (HOLD.gun || 0.95));
      } else {
        W.rig.group.visible = true; W.floor.visible = true; W.gunPiv.visible = false;
        pose(dt);
      }
      frameBig(dt); const t1 = performance.now(); draw(cx, cv.width, cv.height);
      const ms = performance.now() - t0; P.n++; P.ms += ms; P.cpu += t1 - t0; P.max = Math.max(P.max, ms);
    }
    function stop() { if (raf) cancelAnimationFrame(raf); raf = 0; pvHold = false; last = 0; if (savedPr != null) { renderer.setPixelRatio(savedPr); savedPr = null; } }
    function bindDrag(c) {   // 끌어서 돌리기(손을 떼면 다시 천천히)
      if (c._pvd) return; c._pvd = 1;
      c.addEventListener("pointerdown", e => { drag = { x: e.clientX, a: ang }; c.setPointerCapture && c.setPointerCapture(e.pointerId); });
      c.addEventListener("pointermove", e => { if (drag) ang = drag.a + (e.clientX - drag.x) * 0.012; });
      const up = () => { drag = null; }; c.addEventListener("pointerup", up); c.addEventListener("pointercancel", up);
    }
    // 12/25 첫 그리기 한 번에 재질이 다 몰려 화면이 몇 초 굳던 것 → 물건 하나씩 작은 칸에 그려 두며 사이사이 누르기를 받음
    async function prime() {
      const L = [], gap = () => new Promise(r => setTimeout(r, 0)), t0 = performance.now();
      const vis = [W.rig.group.visible, W.gunPiv.visible]; W.rig.group.visible = W.gunPiv.visible = true; ang = ang || 0.5; pose(0);
      W.sc.traverseVisible(o => { if ((o.isMesh || o.isSprite) && o.layers.mask & 1) L.push(o); }); const seen = new Set();
      for (const o of L) {
        const k = (Array.isArray(o.material) ? o.material : [o.material]).map(m => m.uuid).join() + (o.isSkinnedMesh ? "s" : ""); if (seen.has(k)) continue; seen.add(k);
        if (!cv) break;
        for (const q of L) q.layers.mask = q === o ? 1 : 0;
        try { frame("full"); tile(0, 0, 8, 8); P.primeN = (P.primeN || 0) + 1; } finally { for (const q of L) q.layers.mask = 1; }
        await gap();
      }
      W.rig.group.visible = vis[0]; W.gunPiv.visible = vis[1]; P.primeMs = performance.now() - t0;
    }
    // 칸 그림: items = [{ key, slot, it }] → { key: 캔버스 } (한 번만 그림, 다음부터 기억한 것)
    function makeThumbs(items, px) {
      if (!thumbs) thumbs = {};
      items = items.filter(e => e.slot !== "tag" && !thumbs[e.key]); if (!items.length) return thumbs;   // 12/25 미리 찍은 그림(island-prog.js EQT)에 없는 것만 그림
      const t0 = performance.now();
      const save = { gun: W.gunId, ang };
      W.gunId = ""; gunInto(W.rig.weaponAnchor, null);
      // 화면 버퍼에 바둑판처럼 여러 장을 그린 뒤 한꺼번에 복사(GPU 를 기다리는 횟수 = 판 수)
      const sz = renderer.getDrawingBufferSize(new THREE.Vector2()), t = Math.min(px, sz.x, sz.y), cols = Math.max(1, Math.floor(sz.x / t)), per = cols * Math.max(1, Math.floor(sz.y / t));
      const list = items;
      for (let i0 = 0; i0 < list.length; i0 += per) {
        const batch = list.slice(i0, i0 + per);
        batch.forEach(({ slot, it }, j) => {
          setSkin(W.rig.skU, { suit: slot === "suit" ? it : null, helmet: slot === "helmet" ? it : null });
          setHelm(W.rig, slot === "helmet" ? it : null);
          if (slot === "nade") { W.rig.group.visible = false; W.floor.visible = false; W.gunPiv.visible = true; W.gunPiv.position.set(0, 1.1, 0); W.gunPiv.rotation.set(0, 0, 0); nadeInto(it); frame("gun"); }
          else if (slot === "gun" || slot === "wpn") { gunShow(); W.rig.group.visible = false; W.floor.visible = false; W.gunPiv.visible = true; W.wid = slot === "wpn" ? it.id : ""; gunInto(W.gunG, slot === "wpn" ? null : it, false, W.wid); fitGun(); frame("gun"); }
          else { W.rig.group.visible = true; W.floor.visible = true; W.gunPiv.visible = false; if (W.rig.weaponAnchor) W.rig.weaponAnchor.visible = slot !== "helmet"; ang = slot === "helmet" ? 0.5 : 0.45; pose(0); frame(slot === "helmet" ? "head" : "card"); }
          tile((j % cols) * t, Math.floor(j / cols) * t, t, t);
        });
        batch.forEach(({ key }, j) => {
          const c = document.createElement("canvas"); c.width = c.height = px;
          c.getContext("2d").drawImage(renderer.domElement, (j % cols) * t, sz.y - (Math.floor(j / cols) + 1) * t, t, t, 0, 0, px, px);
          thumbs[key] = c; P.thumbN++;
        });
      }
      W.rig.group.visible = true; W.floor.visible = true; W.gunPiv.visible = false; if (W.rig.weaponAnchor) W.rig.weaponAnchor.visible = focus !== "helmet"; ang = save.ang; W.gunId = undefined; W.nadId = undefined; dress(cos);
      P.thumbMs = performance.now() - t0;
      return thumbs;
    }
    return {
      ok,
      stats() { return { renders: P.n, avgMs: P.n ? +(P.ms / P.n).toFixed(2) : 0, poseMs: P.n ? +(P.cpu / P.n).toFixed(2) : 0, px: cv ? cv.width + "x" + cv.height : "", maxMs: +P.max.toFixed(2), thumbMs: +P.thumbMs.toFixed(1), thumbN: P.thumbN, compileMs: +P.compileMs.toFixed(1), primeMs: Math.round(P.primeMs || 0), primeN: P.primeN || 0, programs: renderer.info.programs ? renderer.info.programs.length : -1 }; },
      // 창을 열 때: 캔버스·입은 것·칸 목록을 주면 준비 뒤 칸 그림을 돌려줌(Promise). 준비가 안 되면 null → 예전 2D 그림
      open(canvas, c, items, px) {
        if (!ok()) return null;
        cos = c || {};
        if (!build()) return null;
        cv = canvas; cx = canvas.getContext("2d"); bindDrag(canvas);
        if (savedPr == null) { const curPr = renderer.getPixelRatio(), wantPr = Math.min(2, window.devicePixelRatio || 1); if (wantPr > curPr + 0.05) { savedPr = curPr; renderer.setPixelRatio(wantPr); } }
        dress(cos); pvHold = true;
        const go = () => { if (!cv) return thumbs; const th = makeThumbs(items || [], px || 160); if (!raf && cv) { last = 0; raf = requestAnimationFrame(tick); } return th; };
        if (busy) return busy.then(go);
        if (thumbs && !(items || []).some(e => !thumbs[e.key])) return Promise.resolve(go());
        const t0 = performance.now(); frame("full");
        const pats = Promise.race([Promise.all((items || []).map(e => e.it && (e.it.tex || ((window.ISLE_HELM && ISLE_HELM.SPEC[e.it.id]) || {}).tex)).filter(Boolean).map(n => patTex(n).userData.ready)), new Promise(r => setTimeout(r, 2500))]);   // 칸 그림을 찍기 전에 무늬 그림을 기다림(느리면 2.5초까지만)
        busy = Promise.all([renderer.compileAsync ? renderer.compileAsync(W.sc, W.cam).catch(() => {}) : 0, pats]).then(() => { P.compileMs = performance.now() - t0; }).then(prime).then(() => { busy = null; }, e => { busy = null; throw e; });
        return busy.then(go);
      },
      set(c, canvas, foc) { cos = c || {}; if (foc) focus = FOC[foc] ? foc : "full"; if (W) dress(cos); if (canvas && canvas !== cv) { cv = canvas; cx = canvas.getContext("2d"); bindDrag(canvas); if (!raf && !busy) { last = 0; raf = requestAnimationFrame(tick); } } },
      now() { if (!raf || !cv || !W) return; cancelAnimationFrame(raf); last = 0; tick(performance.now()); },   // 캔버스 크기를 바꾼(= 지운) 바로 그 자리에서 한 장 그림(빈 무대 깜빡임 없음)
      spin(on) { spin = on ? 1 : 0; },
      debug(o) { if (o.ang != null) ang = o.ang; if (o.state && W) W.F.ai.state = o.state; return { ang, focus }; },   // 시험용
      close() { stop(); cv = null; cx = null; fz = null; },
    };
  })();
  // ───────── 12/22 병사 옷·장구·1인칭 팔 실사 재질(BK 평가 '총은 사실적인 금속인데 병사는 만화풍이라 화풍이 섞임') ─────────
  // 무늬 2장(tex/cloth_*_512.jpg, Poly Haven CC0 — 출처는 tex/LICENSE.md): weave = 천 직조(빨강·초록 울퉁불퉁 + 파랑 거칠기·그늘), fold = 구김·주름.
  // 총 무늬 2장을 다시 씀(추가 내려받기 0): 헬멧 = 금속 긁힘(gun_metal), 장화·장갑·멜빵 끈·피부 = 가죽 알갱이(gun_poly).
  // 병사는 뼈로 움직이므로 '쉬는 자세 몸 좌표'(position·objectNormal)로 세 방향에서 입힘 → 뛰어도 무늬가 옷에 붙어 있음. 울퉁불퉁은 뼈 회전 행렬로 화면 쪽에 옮김.
  // 부위는 원래 그림 색으로 가름(올리브 = 군복, 밝은 카키 = 멜빵·주머니, 어두운 갈색 = 가죽, 살색 = 피부, 몸 높이 위쪽 올리브 = 헬멧). 색·무늬·꾸미기는 그대로 두고 그 위에 곱함(평균 밝기 유지).
  // 솔기·접힌 곳 그늘(aClC): 몸 기하에서 한 번만 오목한 정도를 재어 꼭짓점에 구움. 삼각형·그리기 호출·화면 그리기 +0.
  // 가벼운 길(폰·약한 PC, CL_LITE): 가장 센 한 방향만 읽고 울퉁불퉁 대신 위쪽 빛 흉내 명암. 가장 낮은 단계(isLowDev)는 CL_ON 0 → 무늬를 읽지 않음. 7~12m 에서 서서히 사라짐(먼 곳 반짝임·비용 없음).
  const CL_TEX_V = "20261222";
  const CL_ON = { value: 1 };
  let CTX = null;
  function clothTex() {
    if (CTX) return CTX;
    const G = gunTex();
    const ph = new THREE.DataTexture(new Uint8Array([128, 128, 128, 255]), 1, 1); ph.needsUpdate = true;
    const mk = name => {
      const U = { value: ph }, img = new Image();
      img.onload = () => {
        const t = new THREE.Texture(img); t.wrapS = t.wrapT = THREE.RepeatWrapping;
        t.anisotropy = LIGHT || !renderer ? 1 : Math.min(2, renderer.capabilities.getMaxAnisotropy()); t.needsUpdate = true;
        if (renderer && renderer.initTexture) { try { renderer.initTexture(t); } catch (e) {} }
        U.value = t;
      };
      img.src = "tex/cloth_" + name + "_512.jpg?v=" + CL_TEX_V;
      return U;
    };
    CTX = { weave: mk("weave"), fold: mk("fold"), metal: G.metal, leather: G.poly };
    return CTX;
  }
  const CL_VS_PARS = `varying vec3 vClP; varying vec3 vClN; varying vec2 vClF; uniform float uClS; uniform float uClOn; uniform vec2 uClD;
#ifdef CL_VR
varying mat3 vClR;
#endif
#ifdef CL_CAV
attribute float aClC; varying float vClC;
#endif
#ifdef CL_UV
varying vec2 vClU;
#endif
`;
  // clT 부위: 0 군복 천 · 1 가죽(장화·장갑·끈) · 2 헬멧(칠한 금속) · 3 피부 · 4 멜빵·주머니(굵은 캔버스)
  const CL_FS_PARS = `uniform sampler2D uClW; uniform sampler2D uClFo; uniform sampler2D uClMe; uniform sampler2D uClLe; uniform vec4 uClK; uniform vec4 uClA;
varying vec3 vClP; varying vec3 vClN; varying vec2 vClF;
#ifdef CL_VR
varying mat3 vClR;
#endif
#ifdef CL_CAV
varying float vClC;
#endif
#ifdef CL_UV
varying vec2 vClU;
#endif
#if defined(CL_NRM) && !defined(CL_VR)
uniform mat3 normalMatrix;
#endif
vec3 clO = vec3(0.0); float clB = 0.5; float clG = 0.5; float clT = 0.0; float clAmt = 0.0; float clCv = 0.0; float clUpK = 0.0;
void clOne(sampler2D t, vec3 p, vec3 dx, vec3 dy, vec3 an, out float b, out vec3 o) {
  vec3 s; vec2 a;
  if (an.x > an.y && an.x > an.z) { s = textureGrad(t, p.zy, dx.zy, dy.zy).rgb; a = s.rg * 2.0 - 1.0; o = vec3(0.0, a.y, a.x); }
  else if (an.y > an.z) { s = textureGrad(t, p.zx, dx.zx, dy.zx).rgb; a = s.rg * 2.0 - 1.0; o = vec3(a.y, 0.0, a.x); }
  else { s = textureGrad(t, p.xy, dx.xy, dy.xy).rgb; a = s.rg * 2.0 - 1.0; o = vec3(a.x, a.y, 0.0); }
  b = s.b;
}
void clTri(sampler2D t, vec3 p, vec3 dx, vec3 dy, vec3 an, out float b, out vec3 o) {
#ifdef CL_LITE
  clOne(t, p, dx, dy, an, b, o);
#else
  vec3 w = an * an; w = w * w; w /= (w.x + w.y + w.z);
  vec3 tx = textureGrad(t, p.zy, dx.zy, dy.zy).rgb, ty = textureGrad(t, p.zx, dx.zx, dy.zx).rgb, tz = textureGrad(t, p.xy, dx.xy, dy.xy).rgb;
  b = tx.b * w.x + ty.b * w.y + tz.b * w.z;
  vec2 a = tx.rg * 2.0 - 1.0, c = ty.rg * 2.0 - 1.0, d = tz.rg * 2.0 - 1.0;
  o = vec3(0.0, a.y, a.x) * w.x + vec3(c.y, 0.0, c.x) * w.y + vec3(d.x, d.y, 0.0) * w.z;
#endif
}
void clSample(vec3 c0, float hel, float met, vec3 up) {
  vec3 p = vClP; vec3 dx = dFdx(p), dy = dFdy(p);
#ifdef CL_UV
  vec2 ux = dFdx(vClU), uy = dFdy(vClU);
#endif
  clAmt = vClF.x * (1.0 - 0.7 * met);
  if (clAmt < 0.004) return;
#ifdef CL_CAV
  clCv = vClC;
#endif
  vec3 nn = normalize(vClN), an = abs(nn);
#ifdef CL_FIX
  clT = float(CL_FIX);
#else
  float lum = dot(c0, vec3(0.2126, 0.7152, 0.0722));
  if (c0.r > 0.5 && c0.r > c0.g * 1.4) clT = 3.0;
  else if (lum < 0.03 || (c0.r > c0.g * 1.5 && lum < 0.2)) clT = 1.0;
  else if (hel > 0.0 && lum < 0.16) clT = 2.0;
  else if (lum > 0.235) clT = 4.0;
#endif
  float b2 = 0.5; vec3 o2 = vec3(0.0);
  if (clT < 0.5 || clT > 3.5) {
#ifdef CL_UV
    vec3 tt = cross(vec3(0.0, 0.0, 1.0), nn); tt /= max(length(tt), 0.0001);
    vec3 s = textureGrad(uClW, vClU, ux, uy).rgb, f = textureGrad(uClFo, vClU.yx + 0.37, ux.yx, uy.yx).rgb;
    vec2 a = s.rg * 2.0 - 1.0, c = f.rg * 2.0 - 1.0;
    clB = s.b; b2 = f.b; clO = tt * a.x + vec3(0.0, 0.0, a.y); o2 = vec3(0.0, 0.0, c.x) + tt * c.y;
#else
    float ws = clT > 3.5 ? uClK.x * 0.62 : uClK.x;
    if (vClF.y > 0.01) { clOne(uClW, p * ws, dx * ws * 1.4, dy * ws * 1.4, an, clB, clO); clB = mix(0.5, clB, vClF.y); clO *= vClF.y; }   // 직조는 가까이(약 6m 안)서만, 가장 센 한 방향으로 읽음(올이 잘아 이음매가 안 보임) · 살짝 흐린 단계로(자글거림 방지)
    if (clT < 0.5) clTri(uClFo, p * uClK.y + 0.37, dx * uClK.y, dy * uClK.y, an, b2, o2);
#endif
    clG = b2; clO = clO * (clT > 3.5 ? 1.35 : 1.0) * uClA.x + o2 * uClA.y;
  } else if (clT < 1.5) { clTri(uClLe, p * uClK.z, dx * uClK.z, dy * uClK.z, an, clB, clO); clO *= uClA.z; }
  else if (clT < 2.5) { clTri(uClMe, p * 4.6, dx * 4.6, dy * 4.6, an, clB, clO); clO *= uClA.w; }
  else { clTri(uClLe, p * 12.0, dx * 12.0, dy * 12.0, an, clB, clO); clO *= 0.22; }
  clUpK = dot(clO, up);
}
vec3 clAlbedo(vec3 c) {
  if (clAmt < 0.004) return c;
  float k = 1.0;
  if (clT < 0.5 || clT > 3.5) k = 1.0 + (clB - 0.5) * uClK.w + (clG - 0.5) * uClK.w * 0.8;
  else if (clT < 1.5) k = 1.0 + (clB - 0.5) * 0.75;
  else if (clT < 2.5) k = 1.0 + (clB - 0.5) * 0.55;
  else k = 1.0 + (clB - 0.5) * 0.16;
  vec3 o = c * k;
  if (clT > 1.5 && clT < 2.5) { float sc = smoothstep(0.7, 0.96, clB); o = mix(o, o * 1.45 + vec3(0.025), sc * 0.7); o = mix(o, o * 1.3 + vec3(0.015), clamp(-clCv, 0.0, 1.0) * 0.5); }
  o *= 1.03 - 0.30 * max(clCv, 0.0) + 0.10 * max(-clCv, 0.0);
#ifdef CL_FAKE
  o *= 1.0 + clamp(clUpK * 1.1, -0.3, 0.3);
#endif
  return mix(c, o, clAmt);
}
float clRough(float r0) {
  if (clAmt < 0.004) return r0;
  float r = r0;
  if (clT < 0.5 || clT > 3.5) r = r0 + (clB - 0.5) * 0.24 + (clG - 0.5) * 0.14;
  else if (clT < 1.5) r = min(r0, 0.5) + (clB - 0.5) * 0.5;
  else if (clT < 2.5) r = min(r0, 0.45) + (clB - 0.5) * 0.6;
  else r = min(r0, 0.62) + (clB - 0.5) * 0.3;
  r += max(clCv, 0.0) * 0.2;
  return mix(r0, clamp(r, 0.22, 1.0), clAmt);
}
`;
  const CL_SKIN_KEY = "diffuseColor.rgb = isleSkin(diffuseColor.rgb, skMetM, skMetC);";
  function clothHook(sh, U, defs, body) {
    Object.assign(sh.uniforms, U);
    sh.vertexShader = defs + CL_VS_PARS + sh.vertexShader
      .replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvClN = objectNormal;")
      .replace("#include <begin_vertex>", "#include <begin_vertex>\nvClP = position * uClS;\n#ifdef CL_CAV\nvClC = aClC;\n#endif\n#ifdef CL_UV\nvClU = uv;\n#endif")
      .replace("#include <defaultnormal_vertex>", "#include <defaultnormal_vertex>\n#ifdef CL_VR\n{ mat3 clM = normalMatrix;\n#ifdef USE_SKINNING\nclM = clM * mat3(skinMatrix);\n#endif\nvClR = mat3(normalize(clM[0]), normalize(clM[1]), normalize(clM[2])); }\n#endif")
      .replace("#include <project_vertex>", "#include <project_vertex>\n{ float clD = -mvPosition.z * 1.3032 / projectionMatrix[1][1]; vClF = uClOn * vec2(1.0 - smoothstep(uClD.x, uClD.y, clD), 1.0 - smoothstep(uClD.x * 0.5, uClD.x * 0.86, clD)); }");
    let fs = sh.fragmentShader;
    const use = "diffuseColor.rgb = clAlbedo(diffuseColor.rgb);";
    if (fs.includes(CL_SKIN_KEY)) fs = fs.replace(CL_SKIN_KEY, "vec3 clC0 = diffuseColor.rgb; " + CL_SKIN_KEY + "\n" + (body ? "clSample(clC0, (dot(vSkP, uSkUp) - uSkBox.x) * uSkBox.y - uSkHel, skMetM, uSkUp); " : "clSample(clC0, 0.0, skMetM, vec3(0.0, 1.0, 0.0)); ") + use);
    else fs = fs.replace("#include <color_fragment>", "#include <color_fragment>\nclSample(diffuseColor.rgb, 0.0, 0.0, vec3(0.0, 1.0, 0.0)); " + use);
    sh.fragmentShader = defs + CL_FS_PARS + fs
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nroughnessFactor = clRough(roughnessFactor);")
      .replace("#include <normal_fragment_maps>", "#include <normal_fragment_maps>\nvec3 clN0 = normal;\n#ifdef CL_NRM\nif (clAmt > 0.004) {\n#ifdef CL_VR\nnormal = normalize(normal + vClR * clO * clAmt);\n#else\nnormal = normalize(normal + normalMatrix * clO * clAmt);\n#endif\n}\n#endif")
      .replace("{ float frn = pow(", "normal = clN0; { float frn = pow(");   // 테두리 빛은 예전처럼 매끈한 몸 법선으로(무늬 요철이 테두리 빛을 흩뜨리지 않게)
  }
  // 오목한 정도(솔기·접힌 곳 +, 볼록한 모서리 -)를 꼭짓점마다 한 번 재어 aClC 로 구움(같은 자리 꼭짓점은 묶어 계산, 평균 0 으로 맞춤)
  function clothCavity(geo) {
    if (!geo || geo.attributes.aClC || !geo.attributes.position || !geo.attributes.normal) return;
    const P = geo.attributes.position, N = geo.attributes.normal, ix = geo.index, n = P.count, nt = ((ix ? ix.count : n) / 3) | 0;
    const X = new Float32Array(n * 3); let mn = Infinity, mx = -Infinity;
    for (let i = 0; i < n; i++) { const x = P.getX(i), y = P.getY(i), z = P.getZ(i); X[i * 3] = x; X[i * 3 + 1] = y; X[i * 3 + 2] = z; mn = Math.min(mn, x, y, z); mx = Math.max(mx, x, y, z); }
    const q = 20000 / Math.max(1e-9, mx - mn), ids = new Map(), gid = new Int32Array(n); let ng = 0;
    for (let i = 0; i < n; i++) { const k = (Math.round((X[i * 3] - mn) * q) * 20011 + Math.round((X[i * 3 + 1] - mn) * q)) * 20011 + Math.round((X[i * 3 + 2] - mn) * q); let g = ids.get(k); if (g === undefined) { g = ng++; ids.set(k, g); } gid[i] = g; }
    const gp = new Float32Array(ng * 3), gn = new Float32Array(ng * 3), acc = new Float32Array(ng), cnt = new Float32Array(ng);
    for (let i = 0; i < n; i++) { const g = gid[i] * 3; gp[g] = X[i * 3]; gp[g + 1] = X[i * 3 + 1]; gp[g + 2] = X[i * 3 + 2]; gn[g] += N.getX(i); gn[g + 1] += N.getY(i); gn[g + 2] += N.getZ(i); }
    for (let g = 0; g < ng; g++) { const l = Math.hypot(gn[g * 3], gn[g * 3 + 1], gn[g * 3 + 2]) || 1; gn[g * 3] /= l; gn[g * 3 + 1] /= l; gn[g * 3 + 2] /= l; }
    const E = [];
    for (let t = 0; t < nt; t++) for (let k = 0; k < 3; k++) {
      const a = gid[ix ? ix.getX(t * 3 + k) : t * 3 + k], b = gid[ix ? ix.getX(t * 3 + (k + 1) % 3) : t * 3 + (k + 1) % 3]; if (a === b) continue;
      const dx = gp[b * 3] - gp[a * 3], dy = gp[b * 3 + 1] - gp[a * 3 + 1], dz = gp[b * 3 + 2] - gp[a * 3 + 2], l = Math.hypot(dx, dy, dz); if (!(l > 0)) continue;
      acc[a] += (gn[a * 3] * dx + gn[a * 3 + 1] * dy + gn[a * 3 + 2] * dz) / l; cnt[a]++;
      acc[b] -= (gn[b * 3] * dx + gn[b * 3 + 1] * dy + gn[b * 3 + 2] * dz) / l; cnt[b]++;
      E.push(a, b);
    }
    const cv = new Float32Array(ng), sm = new Float32Array(ng), dg = new Float32Array(ng);
    for (let g = 0; g < ng; g++) cv[g] = cnt[g] ? acc[g] / cnt[g] : 0;
    for (let i = 0; i < E.length; i += 2) { sm[E[i]] += cv[E[i + 1]]; dg[E[i]]++; sm[E[i + 1]] += cv[E[i]]; dg[E[i + 1]]++; }
    let mean = 0, sd = 0;
    for (let g = 0; g < ng; g++) { cv[g] = (cv[g] * 2 + (dg[g] ? sm[g] / dg[g] : cv[g])) / 3; mean += cv[g]; }
    mean /= Math.max(1, ng); for (let g = 0; g < ng; g++) sd += (cv[g] - mean) * (cv[g] - mean); sd = Math.sqrt(sd / Math.max(1, ng)) || 1;
    const out = new Float32Array(n);
    for (let i = 0; i < n; i++) out[i] = Math.max(-1, Math.min(1, (cv[gid[i]] - mean) / (2.2 * sd)));
    geo.setAttribute("aClC", new THREE.BufferAttribute(out, 1));
  }
  const clothOk = () => !!(renderer && renderer.capabilities && renderer.capabilities.isWebGL2);
  const clothUni = (k, a, s, d0, d1) => { const T = clothTex(); return { uClW: T.weave, uClFo: T.fold, uClMe: T.metal, uClLe: T.leather, uClK: { value: new THREE.Vector4(k[0], k[1], k[2], k[3]) }, uClA: { value: new THREE.Vector4(a[0], a[1], a[2], a[3]) }, uClS: { value: s }, uClD: { value: new THREE.Vector2(d0, d1) }, uClOn: CL_ON }; };
  const clothWrap = (m, U, defs, body) => {
    const prev = m.onBeforeCompile, pk = m.customProgramCacheKey, key = (typeof pk === "function" && pk !== THREE.Material.prototype.customProgramCacheKey ? pk.call(m) : "std") + "|clothV1|" + defs;
    m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); clothHook(sh, U, defs, body); };
    m.customProgramCacheKey = () => key; m.needsUpdate = true;
  };
  // 3인칭 병사(봇·다른 사람·꾸미기 미리보기): 재질은 봇마다 따로지만 셰이더 하나를 같이 씀(프로그램 +0). uniform 은 모두 공유
  let CL_U3 = null;
  function clothFx3p(mats, body) {
    if (!clothOk()) return;
    let geo = null; body.traverse(o => { if (!geo && o.isSkinnedMesh) geo = o.geometry; });
    if (!geo) return;
    const t0 = performance.now();
    clothCavity(geo); CL_ON.value = isLowDev() ? 0 : 1;
    // uClK: x 직조 촘촘함(1/m) · y 주름 촘촘함 · z 가죽 촘촘함 · w 색 흔들림 / uClA: 울퉁불퉁 세기 x 직조 · y 주름 · z 가죽 · w 헬멧
    const U = CL_U3 || (CL_U3 = clothUni([2.6, 2.1, 6.5, 0.36], [1.1, 2.2, 1.0, 0.75], 1.8 / ((geo.userData.skBox && geo.userData.skBox.len) || 1.8), 7, 12));
    const defs = "#define CL_CAV\n" + (LIGHT ? "#define CL_LITE\n#define CL_FAKE\n" : "#define CL_NRM\n#define CL_VR\n");
    for (const m of mats) clothWrap(m, U, defs, true);
    CL_ON.ms = (CL_ON.ms || 0) + performance.now() - t0;   // 판 시작 때 든 시간(시험용 __isle.clothMs)
  }
  // ── 12/22 재채점 '장갑이 플라스틱 같다': 1인칭 장갑 전용 재질. 편 손 좌표(aHR)·부위 거리(aHZ)를 꼭짓점에 구워, 손가락을 굽혀도 무늬가 안 미끄러지고 경계가 톱니 없이 매끈함 ──
  // 겉감 = 굵은 뜨개(코 하나 3.2mm, 코드로 그린 그림 128칸 1장), 손바닥·손끝·마디 보호대 = 무광 가죽(gun_poly 알갱이 재사용), 경계 = 홈 + 실땀, 손목 띠 = 짠 띠. 그리기 호출 +0
  let _knitT = null;
  function knitTex() {   // 메리야스 뜨개 한 무늬(가로 4코 × 세로 5단): 빨강·초록 = 기울기, 파랑 = 높이
    if (_knitT) return _knitT;
    const N = 128, H = new Float32Array(N * N), D = new Uint8Array(N * N * 4), rnd = i => { const q = Math.sin(i * 91.7 + 3.1) * 4375.5; return q - Math.floor(q); };
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) {
      const u = i / N * 4, c = Math.floor(u), x = Math.abs(u - c - 0.5) * 2, v = j / N * 5 + x * 0.62, r = Math.floor(v), t = (v - r - 0.5) * 2;   // 코마다 V 자로 기운 실 두 가닥
      const yarn = Math.sqrt(Math.max(0, 1 - t * t * 1.06)) * Math.pow(Math.max(0, Math.sin(Math.PI * Math.min(1, x * 0.94 + 0.05))), 0.45);
      H[j * N + i] = yarn * (0.86 + 0.14 * rnd(c + (r % 5) * 7)) + 0.05 * Math.sin((t * 3 + x * 9) * 2.2) * yarn;   // 실 꼬임 결
    }
    const h = (i, j) => H[((j + N) % N) * N + (i + N) % N];
    for (let j = 0; j < N; j++) for (let i = 0; i < N; i++) { const o = (j * N + i) * 4, k = 3.2; D[o] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (h(i - 1, j) - h(i + 1, j)) * k)); D[o + 1] = 127.5 + 127.5 * Math.max(-1, Math.min(1, (h(i, j - 1) - h(i, j + 1)) * k)); D[o + 2] = 255 * Math.min(1, h(i, j)); D[o + 3] = 255; }
    const t = new THREE.DataTexture(D, N, N, THREE.RGBAFormat); t.wrapS = t.wrapT = THREE.RepeatWrapping; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.anisotropy = LIGHT ? 1 : 4; t.needsUpdate = true;
    return (_knitT = t);
  }
  // 코앞 총구 불빛·센 해에 하얗게·주황으로 타지 않게 밝기 윗부분만 눌러 줌(cap 아래는 그대로)
  const ARM_CAP = (c, k = 0.32) => `outgoingLight *= 1.0 - ${k.toFixed(2)} * uGnF;\n{ float acM = max(outgoingLight.r, max(outgoingLight.g, outgoingLight.b)); if (acM > ${c.toFixed(3)}) { float acK = (${c.toFixed(3)} + (acM - ${c.toFixed(3)}) * 0.12) / acM; outgoingLight = mix(vec3(dot(outgoingLight, vec3(0.333))), outgoingLight, 0.75) * acK; } }\n#include <opaque_fragment>`;
  function armCap(m, c) {
    const prev = m.onBeforeCompile, key = m.customProgramCacheKey.call(m) + "|cap" + c;
    m.onBeforeCompile = (sh, r) => { prev.call(m, sh, r); sh.uniforms.uGnF = GN_FLASH; sh.fragmentShader = "uniform float uGnF;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", ARM_CAP(c)); };
    m.customProgramCacheKey = () => key; m.needsUpdate = true;
  }
  const GLOVE_C = { knit: "#47483c", leather: "#3f3227", strap: "#23241f", thread: "#8a7a58" };
  function gloveFx(m) {
    const T = clothTex(), C = k => ({ value: new THREE.Color(GLOVE_C[k]) }), U = { uHK: { value: knitTex() }, uHL: T.leather, uHcK: C("knit"), uHcL: C("leather"), uHcS: C("strap"), uHcT: C("thread"), uHOn: CL_ON, uGnF: GN_FLASH };
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, U);
      sh.vertexShader = "attribute vec3 aHR; attribute vec3 aHN; attribute vec4 aHZ; varying vec3 vHR; varying vec3 vHN; varying vec4 vHZ;\n" + sh.vertexShader.replace("#include <begin_vertex>", "#include <begin_vertex>\nvHR = aHR; vHN = aHN; vHZ = aHZ;");
      sh.fragmentShader = `uniform float uGnF; uniform sampler2D uHK; uniform sampler2D uHL; uniform vec3 uHcK; uniform vec3 uHcL; uniform vec3 uHcS; uniform vec3 uHcT; uniform float uHOn;
varying vec3 vHR; varying vec3 vHN; varying vec4 vHZ;
vec2 hDH = vec2(0.0); float hRo = 0.95;
vec3 gloveCol() {
  vec3 p = vHR, dx = dFdx(p), dy = dFdy(p), an = abs(vHN);
  float aw = max(fwidth(vHZ.x), 0.00012), L = smoothstep(-aw, aw, vHZ.x), sw = max(fwidth(vHZ.y), 0.00012), S = smoothstep(-sw, sw, vHZ.y);
  float gz = vHZ.w;
  vec3 kn = uHcK, le = uHcL; float kh = 0.55, lb = 0.5, lb2 = 0.5;
  // 뜨개: 세로 골이 손가락·팔 방향. 팔목은 둘레를 따라 감아 이음매가 없음
  vec2 uv, ux, uy;
  if (gz > 0.5) { float r2 = max(dot(p.xy, p.xy), 0.00004), q = 2.8648 / r2; uv = vec2(atan(p.y, p.x) * 2.8648, p.z * 88.0); ux = vec2((p.x * dx.y - p.y * dx.x) * q, dx.z * 88.0); uy = vec2((p.x * dy.y - p.y * dy.x) * q, dy.z * 88.0); }
  else if (an.x > max(an.y, an.z)) { uv = p.yz * vec2(110.0, 88.0); ux = dx.yz * vec2(110.0, 88.0); uy = dy.yz * vec2(110.0, 88.0); }
  else { uv = p.xz * vec2(110.0, 88.0); ux = dx.xz * vec2(110.0, 88.0); uy = dy.xz * vec2(110.0, 88.0); }
  vec2 kg = vec2(0.0), lg = vec2(0.0);
  if (uHOn > 0.5) {
    if (L < 0.99) { vec3 k = textureGrad(uHK, uv, ux, uy).rgb; kh = k.b; vec2 a = (k.rg * 2.0 - 1.0); kg = -vec2(dot(a, ux), dot(a, uy)) * 0.0052; }
    if (L > 0.01) { vec2 q, qx, qy; if (an.x > an.y && an.x > an.z) { q = p.zy; qx = dx.zy; qy = dy.zy; } else if (an.y > an.z) { q = p.zx; qx = dx.zx; qy = dy.zx; } else { q = p.xy; qx = dx.xy; qy = dy.xy; }
      vec3 k = textureGrad(uHL, q * 9.0, qx * 9.0, qy * 9.0).rgb; lb = k.b; vec2 a = k.rg * 2.0 - 1.0; lg = -vec2(dot(a, qx), dot(a, qy)) * 1.15; lb2 = textureGrad(uHL, q.yx * 2.3 + 0.31, qx.yx * 2.3, qy.yx * 2.3).b; }
  }
  float rib = 0.0;
  if (gz > 0.5) { float a = atan(p.y, p.x) * 38.0; rib = cos(a); float r2 = max(dot(p.xy, p.xy), 0.00004); vec2 da = vec2(p.x * dx.y - p.y * dx.x, p.x * dy.y - p.y * dy.x) * 38.0 / r2; kg += -sin(a) * da * 0.0004 * (1.0 - S); }   // 고무단(세로 골) 팔목
  kn *= 0.66 + 0.50 * kh; if (gz > 0.5) kn *= 0.93 + 0.07 * rib;
  le *= (0.78 + 0.44 * lb) * (0.70 + 0.62 * lb2);
  vec3 c = mix(kn, le, L); hRo = mix(0.97, 0.80 - (lb - 0.5) * 0.3, L);
  // 경계: 가죽 끝이 0.5mm 올라오고 바로 안쪽에 실땀
  float e = clamp(vHZ.x / 0.0011, -1.0, 1.0), th = 1.0 - smoothstep(0.00022, 0.00022 + max(aw * 0.8, 0.0002), abs(vHZ.x - 0.0016)), ds = smoothstep(0.30, 0.42, abs(fract((p.x + p.y * 0.7 + p.z) * 235.0) - 0.5) * 2.0);
  c *= 1.0 - 0.55 * exp(-vHZ.x * vHZ.x / 0.0000005) * step(vHZ.x, 0.0006);
  c = mix(c, uHcT * 0.8, th * ds * 0.5 * step(vHZ.z, 1.5));
  // 손목 띠: 가로로 짠 나일론 띠
  float wv = 0.5 + 0.5 * sin(p.z * 5200.0) * (1.0 - smoothstep(0.0003, 0.0009, length(vec2(dx.z, dy.z)))); c = mix(c, uHcS * (0.8 + 0.4 * wv), S); hRo = mix(hRo, 0.93, S);
  c *= 1.0 - 0.45 * exp(-vHZ.y * vHZ.y / 0.0000006) * step(vHZ.y, 0.0);
  hDH = mix(kg, lg, L) * (1.0 - S) + vec2(dFdx(e), dFdy(e)) * 0.00028 * (1.0 - S);
  return c * vHZ.z;
}
` + sh.fragmentShader
        .replace("#include <color_fragment>", "diffuseColor.rgb = gloveCol();")
        .replace("#include <roughnessmap_fragment>", "float roughnessFactor = hRo;")
        .replace("#include <normal_fragment_maps>", `{ vec3 hx = dFdx(-vViewPosition), hy = dFdy(-vViewPosition), r1 = cross(hy, normal), r2 = cross(normal, hx); float dt = dot(hx, r1) * faceDirection; vec3 g = sign(dt) * (hDH.x * r1 + hDH.y * r2); vec3 n1 = normalize(abs(dt) * normal - g);
float fz = 1.0 - clamp(dot(normal, normalize(vViewPosition)), 0.0, 1.0); diffuseColor.rgb *= 1.0 + 0.45 * fz * fz * fz * smoothstep(0.88, 0.95, hRo); normal = n1; }`)   // 보풀: 옆에서 볼 때 살짝 밝음(천 느낌)
        .replace("#include <opaque_fragment>", ARM_CAP(0.22));
    };
    m.customProgramCacheKey = () => "glove2"; m.needsUpdate = true;
  }
  // 1인칭 소매·커프스·장갑: 소매는 원통 UV(이음매 없음) + 접힌 단 그늘, 장갑·손바닥·손등 보호대·손목 띠는 가죽 알갱이. 폰도 울퉁불퉁(한 방향 읽기)
  function clothFxArms(M, meshes) {
    if (!clothOk() || M._cl) return; M._cl = 1;
    const t0 = performance.now();
    CL_ON.value = isLowDev() ? 0 : 1;
    const base = "#define CL_NRM\n" + (LIGHT ? "#define CL_LITE\n" : "");
    const UC = clothUni([4.4, 4.4, 9.0, 0.45], [1.25, 1.9, 0.9, 0.5], 1, 900, 999), UL = clothUni([4.4, 4.4, 16.0, 0.5], [1.5, 2.6, 1.4, 0.5], 1, 900, 999);
    clothWrap(M.sleeve, UC, base + "#define CL_FIX 0\n#define CL_UV\n#define CL_CAV\n", false);
    clothWrap(M.cuff, UC, base + "#define CL_FIX 0\n", false);
    for (const k of ["glove", "palm", "knuckle", "band"]) clothWrap(M[k], UL, base + "#define CL_FIX 1\n", false);
    gloveFx(M.hand); for (const k of ["sleeve", "cuff"]) armCap(M[k], 0.26);
    for (const o of meshes) if (o.material === M.sleeve) clothCavity(o.geometry);
    CL_ON.ms = (CL_ON.ms || 0) + performance.now() - t0;
  }
  // ───────── 12/22 병사 몸 비율·얼굴·몸 그늘(눈가림 평가 '사진 같은 땅 옆에 만화 같은 장난감 병사') ─────────
  // ① 비율(12/22 3차): 머리만 줄이던 것을 뼈마다 다시 맞춤 → 손·장화 작게, 팔뚝·목 가늘게, 어깨 좁게, 다리·윗팔 길게, 몸통 짧게(약 7.5등신). 키 1.8m·발바닥 높이는 그대로.
  //    꼭짓점 좌표는 두고 '뼈 역행렬'(쉬는 자세 → 뼈)에만 뼈별 배율을 곱함 → 군복 무늬·부위 경계(쉬는 좌표로 정함)가 안 움직이고, 매 프레임 비용 0, 동작이 덮어쓰지 못함.
  //    3인칭 복제본만 바꿈. 1인칭 팔·맞는 범위(island-sim)는 건드리지 않음.
  // ② 얼굴: 큰 만화 눈의 흰자를 그늘진 살색으로 눌러 눈동자만 작게 남기고, 헬멧 챙 아래로 그늘을 내림. 살색은 채도를 조금 낮춤.
  // ③ 몸 그늘: 쉬는 자세 좌표·법선으로 다리 안쪽·겨드랑이·옆구리·아래 보는 면을 어둡게(거리와 무관 → 12~30m 에서도 덩어리가 읽힘). 삼각형·그리기 호출·무늬 읽기 +0.
  // 뼈: [옆, 길이(뼈 방향), 앞뒤] 배율. 관절 위치는 부모 배율만큼 따라감(이음매가 벌어지지 않음). 어깨 뼈는 길이 = 몸 옆 방향
  const SOLDIER_SHAPE = {
    Hips: [0.90, 0.92, 0.94], Spine: [0.90, 0.92, 0.94], Spine1: [0.90, 0.92, 0.94], Spine2: [0.90, 0.92, 0.94], Neck: [0.88, 0.95, 0.88], Head: [0.78, 0.78, 0.78], headfront: [0.78, 0.78, 0.78],
    Shoulder: [0.92, 0.82, 0.92], Arm: [0.86, 1.12, 0.86], ForeArm: [0.82, 1.05, 0.82], Hand: [0.78, 0.80, 0.78],
    UpLeg: [0.84, 1.10, 0.86], Leg: [0.80, 1.05, 0.82], Foot: [0.82, 0.84, 0.84], ToeBase: [0.84, 0.84, 0.84],
  };
  function soldierRestBox(body, ref, T, G) {   // 쉬는 자세 몸의 아래·위 높이(G 좌표), 기하에 한 번만 기억
    const g = ref.geometry; if (g.userData.sbBox) return g.userData.sbBox;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox, M = G.matrixWorld.clone().invert().multiply(restMat(ref, T.Hips)), v = new THREE.Vector3(); let y0 = Infinity, y1 = -Infinity;
    for (let i = 0; i < 8; i++) { v.set(i & 1 ? bb.max.x : bb.min.x, i & 2 ? bb.max.y : bb.min.y, i & 4 ? bb.max.z : bb.min.z).applyMatrix4(M); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
    return (g.userData.sbBox = { y0, y1 });
  }
  function soldierShape(body, T, G) {
    const hip = T.Hips; if (!T.Head || !hip || !hip.parent) return;
    let ref = null; body.traverse(o => { if (!ref && o.isSkinnedMesh) ref = o; }); if (!ref) return;
    const g = ref.geometry, B = soldierRestBox(body, ref, T, G), sk = ref.skeleton, arm = hip.parent;
    if (!(B.y1 > 1.5 && Math.abs(B.y0) < 0.08)) return;   // 예상과 다른 모델이면 그대로 둠
    const of = b => SOLDIER_SHAPE[mixName(b.name).replace(/^(Left|Right)/, "")];
    for (const b of sk.bones) { const p = b !== hip && of(b.parent); if (p) b.position.set(b.position.x * p[0], b.position.y * p[1], b.position.z * p[2]); }
    let C = g.userData.sbShape;   // 역행렬·키 맞춤은 기하에 한 번만 셈(병사마다 다시 안 함)
    if (!C) C = g.userData.sbShape = { inv: sk.boneInverses.map((m, i) => { const k = of(sk.bones[i]); return k ? new THREE.Matrix4().makeScale(k[0], k[1], k[2]).multiply(m) : m; }), k: 0, y: 0 };
    sk.boneInverses = C.inv; G.updateMatrixWorld(true);
    if (!C.k) {   // 바꾼 뒤 쉬는 자세의 발바닥·꼭대기를 재서 키와 발 높이를 원래대로
      sk.update(); const M = G.matrixWorld.clone().invert().multiply(ref.matrixWorld), v = new THREE.Vector3(), pa = g.attributes.position; let y0 = Infinity, y1 = -Infinity;
      for (let i = 0; i < pa.count; i++) { v.fromBufferAttribute(pa, i); ref.applyBoneTransform(i, v); v.applyMatrix4(M); y0 = Math.min(y0, v.y); y1 = Math.max(y1, v.y); }
      C.k = (B.y1 - B.y0) / (y1 - y0); C.y = B.y0 / C.k - y0;
    }
    hip.position.add(new THREE.Vector3(0, C.y, 0).divide(arm.scale).applyQuaternion(arm.quaternion.clone().invert())); arm.scale.multiplyScalar(C.k);
    G.updateMatrixWorld(true);
  }
  // 12/22 2차(장화·장갑·살·헬멧·무릎 보호대): 모델 그림이 단색 칠(장화·장갑 = 검붉은 한 색, 살 = 진한 살구색)이라 장난감처럼 보였다 → 쉬는 자세 좌표로 부위를 나눠
  //  장화 = 무광 갈색 가죽 + 아래쪽 흙먼지 + 검은 고무 밑창·테두리 선 + 앞코 덧댐 + 목 패딩, 장갑 = 손등 천(회갈색)·손바닥/손끝 어두운 덧댐·너클 보호대·손목 띠,
  //  살 = 채도·광택 낮춤 + 턱 그늘, 헬멧 = 아래 테두리 그늘·고무 띠·덮개 이음선, 무릎 = 군복색을 어둡게 누른 보호대(가운데 밝고 가장자리 그늘) + 뒤 끈. 볼록한 모서리는 닳아 밝게, 오목한 곳은 때(aClC).
  //  전부 색 계산뿐(삼각형·그리기 호출·무늬 읽기 +0), 거리와 무관(12~30m 에서도 남음). sbR = 거칠기 덮어쓰기(장화·장갑 번들거림 없앰).
  const SB_GLSL = `uniform vec4 uSbL; uniform vec3 uBdA[2], uBdB[2], uBdC; varying vec3 vSbN;
float sbR = -1.0;
// 완장(12/25): 떠 있는 고리 대신 소매 천에 바로 칠함 — 쉬는 자세에서 윗팔 길이의 30% 자리, 폭 4.6cm. 가장자리 박음·구김 그늘
vec3 sbBand(vec3 c, vec3 lit) {
  for (int i = 0; i < 2; i++) {
    vec3 ab = uBdB[i] - uBdA[i], q = vSkP - uBdA[i]; float L = length(ab) * uSkS, t = dot(q, ab) / dot(ab, ab), d = (t - 0.34) * L, r = length(q - ab * t) * uSkS;
    if (abs(d) < 0.0235 && r < 0.112 && abs(dot(vSkP, uSbL.xyz) - uSbL.w) * uSkBox.y > 0.114) {   // 뒤 조건: 몸통(어깨끈·겨드랑이)엔 안 번짐
      float e = abs(d), w = 0.80 + 0.13 * sin(dot(vSkP, vec3(61.0, 47.0, 53.0)) * uSkS) + 0.10 * sin(d * 1300.0);
      float l = clamp(dot(lit, vec3(0.2126, 0.7152, 0.0722)) / 0.10, 0.55, 1.35);
      c = uBdC * w * l * mix(1.0, 0.45, smoothstep(0.0175, 0.0190, e) * (1.0 - smoothstep(0.0195, 0.0205, e))) * mix(1.0, 0.6, smoothstep(0.021, 0.0235, e)); sbR = 0.92;
    }
  }
  return c;
}
// 12/25 얼굴 가까이 보기('인형 같다'): 눈·눈썹·입술을 쉬는 자세 좌표에 그림(al = 가운데선에서 옆으로, h = 키 비율). 무늬 읽기·그리기 +0.
//  눈동자는 위 눈꺼풀에 조금 덮이고, 위 눈꺼풀 선이 가장 진하고, 눈썹은 결 있는 털 색. 멀면 fwidth 로 저절로 풀려 점으로 안 튐
vec3 sbFace(vec3 o, float al, float h) {
  const vec3 SK = vec3(0.250, 0.166, 0.122);
  float w = 0.0004;
#if __VERSION__ >= 300
  w = clamp(0.7 * (fwidth(h) + fwidth(al)), 0.0003, 0.006);
#endif
  float fa = 1.0 / (1.0 + max(w - 0.0010, 0.0) * 500.0);
  float ex = (al - 0.0198) / 0.0098, cy = 0.9034 - 0.0006 * ex, op = max(1.0 - ex * ex, 0.0);
  float soc = (1.0 - smoothstep(0.7, 1.45, abs(ex))) * smoothstep(0.892, 0.899, h) * (1.0 - smoothstep(0.910, 0.915, h));
  o = mix(o, SK * (0.92 + 0.14 * (1.0 - smoothstep(0.896, 0.906, h))), soc * 0.80);
  float up = cy + 0.0043 * sqrt(op), dn = cy - 0.0037 * op, ins = step(abs(ex), 1.0);
  float eye = smoothstep(-w, w, up - h) * smoothstep(-w, w, h - dn) * ins;
  vec2 q = vec2(al - 0.0196, h - cy - 0.0005); float r = length(q);
  vec3 e = vec3(0.330, 0.295, 0.265) * (1.0 - 0.45 * smoothstep(0.55, 1.0, abs(ex)));
  e = mix(e, vec3(0.050, 0.027, 0.015) * (0.6 + 0.7 * smoothstep(0.0016, 0.0032, r)), 1.0 - smoothstep(0.0040 - w, 0.0040 + w, r));
  e = mix(e, vec3(0.006), 1.0 - smoothstep(0.0016 - w, 0.0016 + w, r));
  e *= 0.55 + 0.45 * smoothstep(0.0, 0.0026, up - h);
  e += vec3(0.55) * (1.0 - smoothstep(0.0004, 0.0004 + w, length(q - vec2(0.0010, 0.0013)))) * fa;
  e = mix(SK * 0.62, e, 0.25 + 0.75 * fa);   // 멀어지면 눈이 새까만 덩어리(안경·멍)로 뭉치던 것
  o = mix(o, e, eye * (0.35 + 0.65 * fa));
  float ld = 1.0 - smoothstep(0.0004, 0.0009 + w, abs(h - up - 0.0003)), cr = 1.0 - smoothstep(0.0002, 0.0010 + w, abs(h - up - 0.0026 * sqrt(op) - 0.0006));
  o = mix(o, vec3(0.030, 0.019, 0.014), ld * ins * 0.90 * fa);
  o *= 1.0 - (0.34 * cr * ins + 0.26 * (1.0 - smoothstep(0.0003, 0.0009 + w, abs(h - dn + 0.0003))) * ins) * fa;
  float bx = (al - 0.0095) / 0.0235, by = h - 0.9128 - 0.0050 * bx + 0.0030 * max(bx - 0.62, 0.0) * 2.0;
  float bz = smoothstep(-0.12, 0.10, bx) * (1.0 - smoothstep(0.92, 1.08, bx)), bt = 0.0036 - 0.0017 * bx;
  o = mix(o, SK * 0.92, smoothstep(0.9065, 0.9095, h) * smoothstep(-0.25, 0.0, bx) * (1.0 - smoothstep(1.0, 1.15, bx)) * 0.85);
  float hs = 0.5 + 0.5 * sin((al * 2.2 - by * 1.5) * 2600.0); hs = mix(0.5, hs, clamp(1.0 - w * 900.0, 0.0, 1.0));
  o = mix(o, vec3(0.040, 0.027, 0.020) * (0.6 + 0.9 * hs), bz * (1.0 - smoothstep(bt * 0.55, bt + w, abs(by) + 0.0006 * hs)) * 0.88);
  float mx = al / 0.0150, mw = max(1.0 - mx * mx, 0.0), my = h - 0.8634 - 0.0009 * mx * mx;
  o = mix(o, SK * 0.96, (1.0 - smoothstep(0.022, 0.027, al)) * smoothstep(0.855, 0.859, h) * (1.0 - smoothstep(0.868, 0.872, h)) * 0.75);
  o = mix(o, my > 0.0 ? vec3(0.185, 0.100, 0.080) : vec3(0.232, 0.128, 0.102), (1.0 - smoothstep(0.75, 1.0, abs(my) / (0.0002 + (my > 0.0 ? 0.0034 : 0.0046) * sqrt(mw)))) * step(al, 0.0150) * 0.75);
  o *= 1.0 - 0.62 * (1.0 - smoothstep(0.0003, 0.0009 + w, abs(my))) * (1.0 - smoothstep(0.0135, 0.0165, al)) * fa;
  o *= 1.0 - 0.20 * (1.0 - smoothstep(0.0, 0.0020, abs(h - 0.8565))) * (1.0 - smoothstep(0.004, 0.010, al));
  return o;
}
vec3 sbForm(vec3 c, vec3 c0) {
  float h = (dot(vSkP, uSkUp) - uSkBox.x) * uSkBox.y;
  vec3 n = normalize(vSbN);
  float ny = dot(n, uSkUp), nl = dot(n, uSbL.xyz), dl = (dot(vSkP, uSbL.xyz) - uSbL.w) * uSkBox.y, inw = -sign(dl) * nl, al = abs(dl);
  vec3 fA = cross(uSbL.xyz, uSkUp); float pf = dot(vSkP, fA) * uSkBox.y, nf = dot(n, fA);
  const vec3 LW = vec3(0.2126, 0.7152, 0.0722);
  float l0 = dot(c0, LW), km = clamp(dot(c, LW) / max(l0, 0.004), 0.45, 1.7);
  float dk = 1.0 - smoothstep(0.03, 0.055, l0), skn = step(0.5, c0.r) * step(c0.g * 1.4, c0.r);
  float grn = step(c0.r * 0.92, c0.g) * step(c0.b * 1.15, c0.g) * step(0.03, l0);
  float cv = 0.0;
#ifdef CL_CAV
  cv = vClC;
#endif
  float ao = 1.0 - 0.24 * clamp(-ny, 0.0, 1.0);
  float leg = 1.0 - smoothstep(0.45, 0.52, h);
  ao -= 0.40 * leg * smoothstep(0.05, 0.75, inw) * smoothstep(0.03, 0.10, h) * (0.55 + 0.45 * smoothstep(0.2, 0.46, h));
  float tor = smoothstep(0.52, 0.58, h) * (1.0 - smoothstep(0.75, 0.81, h));
  ao -= 0.30 * tor * smoothstep(0.2, 0.8, inw) * smoothstep(0.085, 0.12, al);
  ao -= 0.22 * tor * smoothstep(0.55, 0.95, abs(nl)) * (1.0 - smoothstep(0.085, 0.12, al));
  ao -= 0.14 * smoothstep(0.10, 0.14, al) * clamp(-ny, 0.0, 1.0);
  ao *= 0.86 + 0.14 * smoothstep(0.0, 0.42, h);
  if (h < 0.19 && dk > 0.01) {   // ── 장화
    float nz = skG(vSkP * uSkS * 24.0);
    float so = max(1.0 - smoothstep(0.012, 0.016, h), smoothstep(0.55, 0.8, -ny) * (1.0 - smoothstep(0.02, 0.03, h)));
    float dust = clamp((1.0 - smoothstep(0.014, 0.085, h)) * 0.50 + 0.15 * max(ny, 0.0) + 0.15 * nz + 0.03, 0.0, 0.7);
    vec3 o = mix(vec3(0.040, 0.028, 0.020), vec3(0.190, 0.155, 0.110), dust);
    float tc = smoothstep(0.044, 0.047, pf) * (1.0 - smoothstep(0.052, 0.060, h));
    o *= 1.0 - 0.30 * tc;
    o *= 1.0 - 0.60 * (1.0 - smoothstep(0.0, 0.0035, abs(pf - 0.0445))) * (1.0 - smoothstep(0.045, 0.06, h)) * step(0.016, h);
    float cf = smoothstep(0.112, 0.118, h);
    o = mix(o, vec3(0.090, 0.073, 0.054) * (0.70 + 0.6 * smoothstep(0.116, 0.146, h)), cf * 0.85);
    o *= 1.0 - 0.45 * (1.0 - smoothstep(0.0, 0.004, abs(h - 0.114)));
    o = mix(o, o * 1.9 + vec3(0.03, 0.026, 0.02), clamp(-cv * 1.6 - 0.15, 0.0, 1.0) * 0.75);
    o *= 1.0 - 0.45 * clamp(cv * 1.4, 0.0, 1.0);
    o = mix(o, vec3(0.105, 0.085, 0.06), smoothstep(0.016, 0.018, h) * (1.0 - smoothstep(0.022, 0.026, h)) * 0.55);
    o = mix(o, vec3(0.013, 0.013, 0.014) * (0.75 + 0.5 * step(0.5, fract(pf * 62.0))), so);
    o *= km;
    c = mix(c, o, dk); sbR = mix(0.84, 0.95, so);
  } else if (dk > 0.01 && al > 0.185 && h > 0.36 && h < 0.535) {   // ── 장갑
    float s = (al - 0.208) * 0.42 + (0.512 - h) * 0.91, bk = smoothstep(-0.15, 0.4, sign(dl) * nl + 0.35 * nf);
    vec3 o = mix(vec3(0.030, 0.028, 0.026), vec3(0.185, 0.158, 0.112) * (0.9 + 0.12 * skG(vSkP * uSkS * 60.0)), bk);
    o = mix(o, vec3(0.028, 0.027, 0.026), smoothstep(0.108, 0.126, s) * 0.85);
    float kp = smoothstep(0.052, 0.057, s) * (1.0 - smoothstep(0.078, 0.083, s)) * smoothstep(0.25, 0.6, bk);
    o = mix(o, vec3(0.020, 0.020, 0.021) * (0.8 + 1.3 * smoothstep(0.058, 0.072, s)), kp);
    float cu = 1.0 - smoothstep(0.024, 0.029, s);
    o = mix(o, vec3(0.062, 0.058, 0.046) * (0.75 + 0.6 * smoothstep(-0.005, 0.024, s)), cu);
    o *= 1.0 - 0.5 * (1.0 - smoothstep(0.0, 0.0035, abs(s - 0.0265)));
    o *= 1.0 - 0.35 * (1.0 - smoothstep(0.0, 0.003, abs(s - 0.011))) * cu;
    o = mix(o, o * 1.5 + vec3(0.012), clamp(-cv * 1.5 - 0.2, 0.0, 1.0) * 0.6);
    o *= (1.0 - 0.55 * clamp(cv * 1.5, 0.0, 1.0)) * km;
    c = mix(c, o, dk); sbR = 0.9;
  }
  if (skn > 0.5) {   // ── 살(팔·목·얼굴): 살구색 플라스틱 → 탁한 살색, 무광
    float lum = dot(c, LW);
    c = mix(c, lum * vec3(1.20, 0.95, 0.80), 0.50) * (0.86 + 0.05 * skG(vSkP * uSkS * 34.0));
    c *= 1.0 - 0.30 * clamp(cv * 1.4, 0.0, 1.0);
    float fa = smoothstep(0.12, 0.16, al);   // 아래팔: 얼굴보다 훨씬 밝아 인형 팔처럼 보이던 것 → 볕에 탄 색 + 옅은 흙때
    c = mix(c, c * vec3(0.60, 0.50, 0.43) * (0.90 + 0.16 * skG(vSkP * uSkS * 11.0)), fa);
    sbR = 0.80;
  }
  float kz = (1.0 - smoothstep(0.03, 0.045, abs(h - 0.300))) * grn * step(al, 0.19);
  if (kz > 0.001) {   // ── 무릎 보호대(군복색을 어둡고 탁하게 → 어떤 꾸미기에도 어울림)
    float ex = (h - 0.300) / 0.034, ey = (1.0 - nf) / 0.58, e = ex * ex + ey * ey;
    float pad = (1.0 - smoothstep(0.80, 1.0, e)) * step(0.0, nf);
    float lum = dot(c, LW);
    vec3 pc = mix(vec3(lum), c, 0.45) * (0.34 + 0.34 * (1.0 - smoothstep(0.0, 0.7, e))) + vec3(0.006);
    pc *= 1.0 - 0.3 * (1.0 - smoothstep(0.0, 0.10, abs(ex)));
    c = mix(c, pc, pad);
    c *= 1.0 - 0.34 * smoothstep(0.80, 1.0, e) * (1.0 - smoothstep(1.0, 1.55, e)) * step(0.0, nf);
    float stp = (1.0 - smoothstep(0.004, 0.007, abs(abs(h - 0.300) - 0.017))) * (1.0 - pad) * (1.0 - smoothstep(0.75, 1.0, e) * step(0.0, nf));
    c *= 1.0 - 0.42 * stp;
  }
  float fz = smoothstep(0.80, 0.815, h) * (1.0 - smoothstep(uSkHel + 0.043, uSkHel + 0.051, h)) * (1.0 - grn * smoothstep(uSkHel + 0.004, uSkHel + 0.012, h));
  if (fz > 0.001) {
    float mn = min(c0.r, min(c0.g, c0.b)), wht = smoothstep(0.14, 0.30, mn) * (1.0 - smoothstep(0.2, 0.4, max(c0.r, max(c0.g, c0.b)) - mn));
    vec3 o = mix(c, vec3(0.27, 0.185, 0.145), wht * 0.92);
    o = mix(o, vec3(0.26, 0.18, 0.14), (1.0 - smoothstep(0.015, 0.09, l0)) * smoothstep(0.835, 0.85, h) * 0.78);
    float br = step(c0.g * 1.35, c0.r) * (1.0 - step(0.5, c0.r)) * step(0.02, l0);
    o = mix(o, vec3(dot(o, LW)) * vec3(0.62, 0.52, 0.45), br * 0.7);
    o *= 1.0 - 0.16 * skn * smoothstep(0.35, 0.95, abs(nl));
    o *= 1.0 - 0.22 * (1.0 - smoothstep(0.012, 0.024, abs(h - 0.893))) * smoothstep(0.02, 0.05, pf);
    o = mix(o, o * vec3(0.80, 0.82, 0.86), skn * (1.0 - smoothstep(0.826, 0.850, h)) * smoothstep(-0.2, 0.3, nf) * 0.55);
    o *= 1.0 - 0.16 * smoothstep(uSkHel - 0.055, uSkHel + 0.004, h);
    { float fl = dot(o, LW), fs = max(skn, br) * smoothstep(-0.25, 0.25, nf); o = mix(o, vec3(0.262, 0.172, 0.124) * (0.55 + 2.4 * min(fl, 0.22)), fs * (1.0 - smoothstep(0.11, 0.22, fl)) * 0.86); }   // 12/23 12차 '얼굴이 해골 같음': 구워진 볼·눈가 검은 그늘을 살색 쪽으로 옅게(코·턱 모양은 남김)
    float fr = smoothstep(0.05, 0.35, nf) * (1.0 - smoothstep(0.034, 0.038, al));
    if (fr > 0.001 && h > 0.852 && h < 0.926) o = mix(o, sbFace(o, al, h), fr);
    c = mix(c, o, fz);
  }
  if (h > uSkHel && grn > 0.5) {   // ── 헬멧: 아래 테두리 말린 그늘 + 고무 띠 + 덮개 이음선·얼룩(표지·글씨 없음)
    float hh = h - uSkHel - 0.017;
    float k = 1.0 - 0.34 * (1.0 - smoothstep(0.002, 0.012, hh));
    float bd = smoothstep(0.034, 0.037, hh) * (1.0 - smoothstep(0.049, 0.052, hh));
    k *= 1.0 - bd * (0.50 - 0.26 * smoothstep(0.037, 0.050, hh));
    k *= 1.0 - 0.22 * (1.0 - smoothstep(0.0, 0.004, abs(hh - 0.0325)));
    float sm = min(abs(dl), abs(pf - 0.012));
    k *= 1.0 - 0.26 * (1.0 - smoothstep(0.0015, 0.0045, sm)) * (1.0 - bd) * smoothstep(0.052, 0.06, hh);
    k *= 0.93 + 0.11 * skG(vSkP * uSkS * 17.0);
    if (uHelOn < 0.5) {   // 위장 그물(마름모 눈 약 2.5cm): 가까이서는 그물코, 멀면 고르게 살짝 어두움(자글거림 없음). 금테 헬멧은 뺌
      float q = abs(nl) > abs(nf) ? pf : dl, u1 = (q + h) * 74.0, u2 = (q - h) * 74.0, nt = 0.0, fd = 0.0;
#if __VERSION__ >= 300
      float w1 = fwidth(u1), w2 = fwidth(u2);
      nt = max(smoothstep(0.38 - w1, 0.38 + w1, abs(fract(u1) - 0.5)), smoothstep(0.38 - w2, 0.38 + w2, abs(fract(u2) - 0.5)));
      fd = smoothstep(0.22, 0.55, max(w1, w2));
#endif
      k *= 1.0 - (1.0 - bd) * smoothstep(0.004, 0.012, hh) * mix(0.30 * nt, 0.11, fd);
    }
    c *= k;
  }
  return c * clamp(ao, 0.3, 1.0);
}
`;
  function soldierFormUni(body) {   // 옆 방향 = 키 다음으로 긴 축(팔 벌린 쉬는 자세), 가운데 = 상자 중심. 기하에 한 번만 기억
    let geo = null; body.traverse(o => { if (!geo && o.isSkinnedMesh) geo = o.geometry; });
    if (!geo || !geo.userData.skBox) return null;
    if (geo.userData.sbL) return geo.userData.sbL;
    if (!geo.boundingBox) geo.computeBoundingBox();
    const bb = geo.boundingBox, e = bb.getSize(new THREE.Vector3()), up = geo.userData.skBox.up, ax = ["x", "y", "z"].filter(a => up[a] < 0.5).sort((a, b) => e[b] - e[a])[0];
    return (geo.userData.sbL = { value: new THREE.Vector4(ax === "x" ? 1 : 0, ax === "y" ? 1 : 0, ax === "z" ? 1 : 0, (bb.min[ax] + bb.max[ax]) / 2) });
  }
  // 윗팔 두 뼈의 쉬는 자세 자리(기하 좌표): 뼈 역행렬에서 셈. 기하에 한 번만
  function soldierBandUni(ref, T, hex) {
    const g = ref.geometry, sk = ref.skeleton; let B = g.userData.sbBd;
    if (!B) {
      const inv = ref.bindMatrix.clone().invert(), at = b => { const i = sk.bones.indexOf(b); return i < 0 ? new THREE.Vector3(9, 9, 9) : new THREE.Vector3().setFromMatrixPosition(sk.boneInverses[i].clone().invert()).applyMatrix4(inv); };
      B = g.userData.sbBd = { a: [at(T.LeftArm), at(T.RightArm)], b: [at(T.LeftForeArm), at(T.RightForeArm)] };
    }
    const c = new THREE.Color(hex), l = c.r * 0.2126 + c.g * 0.7152 + c.b * 0.0722; c.lerp(new THREE.Color(l, l, l), 0.16); return { uBdA: { value: B.a }, uBdB: { value: B.b }, uBdC: { value: c.multiplyScalar(0.54) } };
  }
  function soldierFormHook(sh, U) {   // skinShader 뒤에 부름(vSkP·uSkUp·uSkBox·uSkHel 을 같이 씀)
    if (!U) return;
    sh.uniforms.uSbL = U;
    sh.vertexShader = "varying vec3 vSbN;\n" + sh.vertexShader.replace("#include <beginnormal_vertex>", "#include <beginnormal_vertex>\nvSbN = objectNormal;");
    sh.fragmentShader = sh.fragmentShader
      .replace("void main() {", SB_GLSL + "void main() {")
      .replace("float skMetM = 0.0;", "vec3 sbC0 = diffuseColor.rgb; float skMetM = 0.0;")
      .replace(CL_SKIN_KEY, CL_SKIN_KEY + " diffuseColor.rgb = sbForm(diffuseColor.rgb, sbC0); if (uSkOn < 0.5) { float gl = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); diffuseColor.rgb = mix(diffuseColor.rgb, mix(vec3(gl), diffuseColor.rgb, 0.80) * vec3(0.93, 0.97, 1.10), 1.0 - smoothstep(1.32, 1.48, sbC0.r / max(sbC0.g, 0.002))); } diffuseColor.rgb = sbBand(diffuseColor.rgb, diffuseColor.rgb);")
      .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nif (sbR >= 0.0) roughnessFactor = sbR;");
  }
  const SKIN_SPH = new WeakMap();
  function dressMeshy(rig, id, bandHex, f) {
    const model = rig.group.children[0], G = rig.group;
    const src = {}; model.traverse(o => { if (o.isBone) src[o.name.replace(/\./g, "")] = o; });
    if (!src["DEF-hips"] || !src["DEF-handR"]) return false;
    const body = window.THREE_EXT.SkeletonUtils.clone(SOLDIER.scene);
    const T = mixBones(body);
    G.add(body); G.updateMatrixWorld(true);
    try { soldierShape(body, T, G); } catch (e) { console.warn("soldier shape", e); }   // 12/22 어른 비율로(키 1.8m 그대로)
    // 쉬는 자세에서 짝마다 off = Ws0⁻¹·A·Wt0 (A: 새 뼈의 길이 방향 +Y 를 마네킹 뼈 방향으로 돌림 → A자세·T자세 차이를 없앰)
    const P = [], qa = new THREE.Quaternion(), qb = new THREE.Quaternion(), ya = new THREE.Vector3(), yb = new THREE.Vector3();
    for (const [tn, sn] of MIX_PAIRS) {
      const t = T[tn], s = src["DEF-" + sn]; if (!t || !s) continue;
      upQ(s, G, qa); upQ(t, G, qb);
      ya.set(0, 1, 0).applyQuaternion(qa); yb.set(0, 1, 0).applyQuaternion(qb);
      const off = qa.clone().invert().multiply(new THREE.Quaternion().setFromUnitVectors(yb, ya)).multiply(qb);
      P.push({ t, s, off, pi: P.findIndex(p => p.t === t.parent), sp: P.findIndex(p => p.s === s.parent), ws: new THREE.Quaternion(), wt: new THREE.Quaternion() });
    }
    if (P.length < 20 || P[0].t !== T.Hips) { G.remove(body); return false; }
    const hipT = T.Hips, hipS = src["DEF-hips"], arm = hipT.parent;
    const hipT0 = upP(hipT, G, new THREE.Vector3()), hipS0 = upP(hipS, G, new THREE.Vector3()), hipK = hipT0.y / hipS0.y;
    rig.hipRestY = hipT0.y; rig.canSit = true;
    // 12/22 3차: 다리 비율이 마네킹과 달라 발이 땅에 5cm 묻히던 것 → 두 몸의 발바닥(뒤꿈치·앞꿈치) 가장 낮은 점을 맞춰 엉덩이 높이를 바로잡음(머리도 맞는 공 가운데로 올라옴)
    const soles = pick => ["Left", "Right"].flatMap(sd => [["Foot", "foot", -0.05], ["ToeBase", "toe", 0.03]].map(([tn, sn, dz]) => {
      const b = pick(sd + tn, sn + sd[0]); if (!b) return null;
      const o = upP(b, G, new THREE.Vector3()); return { b, o: new THREE.Vector3(0, -o.y, dz).applyQuaternion(upQ(b, G, new THREE.Quaternion()).invert()) };
    })).filter(Boolean);
    const solT = soles(tn => T[tn]), solS = soles((tn, sn) => src["DEF-" + sn]), _sp = new THREE.Vector3(), _so = new THREE.Vector3(), _sq = new THREE.Quaternion();
    const lowSole = A => { let y = Infinity; for (const e of A) y = Math.min(y, upP(e.b, G, _sp).y + _so.copy(e.o).applyQuaternion(upQ(e.b, G, _sq)).y); return y; };
    const setHip = () => hipT.position.copy(_iv.copy(_hp).sub(arm.position).applyQuaternion(invArmQ).divide(arm.scale)), _iv = new THREE.Vector3();
    const baseQ = upQ(arm, G, new THREE.Quaternion()), invArmQ = arm.quaternion.clone().invert(), _hp = new THREE.Vector3(), _iq = new THREE.Quaternion();
    const sync = () => {
      for (let i = 0; i < P.length; i++) {
        const p = P[i];
        if (p.sp >= 0) p.ws.copy(P[p.sp].ws).multiply(p.s.quaternion); else upQ(p.s, G, p.ws);
        p.wt.copy(p.ws).multiply(p.off);
        p.t.quaternion.copy(_iq.copy(p.pi >= 0 ? P[p.pi].wt : baseQ).invert().multiply(p.wt));
      }
      // 엉덩이 위치: 마네킹이 쉬는 자세에서 움직인 만큼(키 비율로) 옮김 → 쪼그려 앉기·쓰러짐
      upP(hipS, G, _hp).sub(hipS0).multiplyScalar(hipK).add(hipT0);
      setHip();
      if (solT.length === 4 && solS.length === 4) { _hp.y += Math.max(-0.12, Math.min(0.16, lowSole(solS) - lowSole(solT))); setHip(); }
    };
    const mats = [], rimU = { value: 1 };
    const fCos = f ? cosOf[f.id] : cosOf[ME], fMet = !!(fCos && fCos.suit && fCos.suit.glint);
    let ref = null; body.traverse(o => { if (o.isSkinnedMesh) ref = o; }); const bdU = ref ? soldierBandUni(ref, T, bandHex) : null, skU = skinUniforms(body, 0.09, fCos), sbU = soldierFormUni(body); skU.uSkMsk.value = SOLDIER_MIX ? 1 : 0;   // 꾸미기(겉모습만, 12/15): 봇마다 이미 따로인 재질에 색 바꾸기만 → 그리기 호출 그대로
    body.traverse(o => {
      if (!o.isMesh) return;
      const m = o.material.clone(); mats.push(m);   // 봇마다 재질(맞을 때 번쩍임·테두리 빛), 기하·그림은 공유
      m.roughness = 0.82; m.metalness = 0;
      if (!m.normalMap) { m.normalMap = soldierClothNorm(); m.normalScale = new THREE.Vector2(0.55, 0.55); }   // 12/19 군복 천 주름·봉제선 법선맵(삼각형 +0)
      if (envMap && fMet) { m.envMap = envMap; m.envMapIntensity = 1.15; }
      m.onBeforeCompile = sh => { skinShader(sh, skU); soldierFormHook(sh, sbU); if (sbU) Object.assign(sh.uniforms, bdU); sh.uniforms.uRim = rimU; sh.uniforms.uRimC = RIM_C; sh.fragmentShader = "uniform float uRim; uniform vec3 uRimC;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", RIM_GLSL); };
      m.customProgramCacheKey = () => "soldierRimMskV7" + (sbU ? "|form3" : "");   // r1(12/16): 밝은 테두리 빛 + 금속 군복 반짝임(은·금)
      o.material = m; o.castShadow = true; o.frustumCulled = false;
      if (o.isSkinnedMesh) ref = o;
    });
    if (!ref) { G.remove(body); return false; }
    try { clothFx3p(mats, body); } catch (e) { console.warn("cloth", e); }   // 12/22 옷·헬멧·장화·피부 실사 무늬(같은 셰이더에 덧붙임)
    model.traverse(o => { if (o.isMesh) o.visible = false; });   // 마네킹 몸은 숨김(뼈대만 씀)
    rig.skU = skU;   // 꾸미기 미리보기(__islePreview)가 무늬만 바꿀 때
    rig.gear = addMeshyBand(body, ref, T, bandHex);
    rig.vest = addArmorVest(body, T.Spine2 || T.Spine1 || T.Spine, -0.125);   // 12/22: 이 뼈대는 뼈 크기가 0.01 이라 조끼가 100분의 1 크기로 몸속에 숨어 있었음(뼈대를 1.03배 하며 드러남) → 가슴 높이로 내림
    if (rig.vest) { rig.vest.scale.x *= 0.92; rig.vest.scale.z *= 0.97; }   // 좁아진 몸통에 맞춤
    { const pk = addSoldierPack(T.Spine2 || T.Spine1 || T.Spine); if (pk) { rig.pack = pk; (rig.gear || (rig.gear = [])).push(pk); } }
    rig.helmBone = T.Head; rig.helmMats = mats; rig.helmRim = rimU; setHelm(rig, fCos && fCos.helmet);
    rig.skins = [ref];
    // 12/25 three 는 병사가 처음 보이는 장에 꼭짓점 수천 개를 뼈대로 다 움직여 둘레 공을 잼(병사마다 따로 = 첫 적마다 멈칫). 같은 모양이므로 한 번만 재서 나눠 씀(이 공은 그리는 순서에만 쓰임)
    { let sp = SKIN_SPH.get(ref.geometry); if (!sp) { ref.skeleton.update(); ref.computeBoundingSphere(); SKIN_SPH.set(ref.geometry, sp = ref.boundingSphere); } ref.boundingSphere = sp.clone(); }
    const handR = T.RightHand, armL = T.LeftArm, armR = T.RightArm;
    const mixU = rig.mixer.update.bind(rig.mixer); rig.mixer.update = dt => { const r = mixU(dt); sync(); if (dying > 0) { dying = Math.max(0, dying - dt * 4); alignHead(0, dying); } return r; };   // 쓰러지는 순간 자세가 툭 튀지 않게 맞춤을 스르르 풂
    const post = rig.postAnimate, hit = rig.playHit, _v = new THREE.Vector3(); let hitT = 0;
    rig.playHit = () => { hit(); hitT = 0.2; };
    const die = rig.playDeath; rig.playDeath = () => { hitT = 0; dying = 1; for (const m of mats) m.emissiveIntensity = 0; return die(); };
    const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _ax = new THREE.Vector3(); let ready = 1;
    const lower = (bone, ang) => { bone.parent.getWorldQuaternion(_pq); _q.setFromAxisAngle(_ax, ang); bone.quaternion.premultiply(_pq).premultiply(_q).premultiply(_pq.invert()); };
    // 12/22 3차 '보이는 머리 = 맞는 머리': 달리기·앉기 동작은 상체를 숙여 머리가 판정 공(island-sim rayBody: 서기 1.62m · 앉기 1.02m · 쓰러짐 0.62m)보다 20cm 앞·아래로 나가
    //  옆에서 보이는 머리를 쏘면 84% 가 빗나갔음 → 허리를 세워 앞뒤를 맞추고, 남은 몇 cm 는 엉덩이로 옮긴 뒤 무릎을 다시 굽혀 발은 제자리에 둠. 판정은 그대로, 그림만 맞춤.
    const hdC = new THREE.Vector3(), _c = new THREE.Vector3(), _k = new THREE.Vector3(), _an = new THREE.Vector3(), _fq = new THREE.Quaternion(), _x1 = new THREE.Vector3(1, 0, 0);
    { const gg = ref.geometry.userData; if (!gg.sbHead) {   // 머리(헬멧 포함) 가운데: 머리 뼈 기준 G 방향 거리, 기하에 한 번만
        const hi = ref.skeleton.bones.indexOf(T.Head), g = ref.geometry.attributes, lo = new THREE.Vector3(9, 9, 9), up = new THREE.Vector3(-9, -9, -9), M = G.matrixWorld.clone().invert(); ref.skeleton.update();
        for (let i = 0; i < g.position.count; i++) if (g.skinIndex.getX(i) === hi && g.skinWeight.getX(i) > 0.6) { ref.applyBoneTransform(i, _c.fromBufferAttribute(g.position, i)); _c.applyMatrix4(ref.matrixWorld).applyMatrix4(M); lo.min(_c); up.max(_c); }
        gg.sbHead = lo.add(up).multiplyScalar(0.5).sub(upP(T.Head, G, _c));
      }
      hdC.copy(gg.sbHead).applyQuaternion(upQ(T.Head, G, new THREE.Quaternion()).invert()); }
    const headAt = out => { upP(T.Head, G, out); return out.add(_k.copy(hdC).applyQuaternion(upQ(T.Head, G, _q))); };
    const LG = ["Left", "Right"].map(sd => ({ u: T[sd + "UpLeg"], l: T[sd + "Leg"], f: T[sd + "Foot"], a: new THREE.Vector3(), p: new THREE.Vector3(), q: new THREE.Quaternion() }));
    const G1 = upP(LG[0].u, G, new THREE.Vector3()).distanceTo(upP(LG[0].l, G, _c)), G2 = upP(LG[0].l, G, new THREE.Vector3()).distanceTo(upP(LG[0].f, G, _c)), clp = (v, a, b) => Math.max(a, Math.min(b, v));
    const bend = (b, a) => { if (b) { upQ(b.parent, G, _q); _fq.copy(_q).invert(); b.quaternion.premultiply(_q).premultiply(_hq.setFromAxisAngle(_x1, a)).premultiply(_fq); } };
    let hyS = 1.62, dnS = 0, dying = 0, crP = 0;
    // 쓰러짐: 무릎 꿇고 두 손으로 땅을 짚은 자세(예전: 웅크린 동작을 통째로 숙여 머리가 판정에서 60cm 앞, 발이 뜸). W* = 땅 기준 좌표 → 0.5 라디안 숙인 G 좌표
    const downPose = (dt, ty, tz, cs, sn) => {
      const W = (o, x, y, z) => o.set(x, y * cs + z * sn, z * cs - y * sn), pt = (b, x, y, z) => { W(_an, x, y, z); pointBone(b, G, _an.x, _an.y, _an.z); };
      if (f && f.moveSpd > 0.3) crP += dt * 7; const cr = Math.sin(crP) * 0.09;
      W(_hp, 0, 0.40, -0.46); setHip();
      pt(hipT, 0, 0.60, 0.80); for (const b of [T.Spine, T.Spine1, T.Spine2]) pt(b, 0, 0.26, 0.96); pt(T.Neck, 0, 0.60, 0.80); pt(T.Head, 0, 0.98, 0.18);
      headAt(_c); _hp.x += clp(-_c.x, -0.05, 0.05); _hp.y += clp(ty - _c.y, -0.04, 0.08); _hp.z += clp(tz - _c.z, -0.15, 0.15); setHip();
      LG.forEach((g, i) => { const sx = i ? -1 : 1; W(g.a, sx * 0.13, 0.11, -0.60 + sx * cr); W(g.p, sx * 0.12, -0.1, 1); armReach(G, g.u, g.l, G1, G2, g.a, g.p.x, g.p.y, g.p.z); pt(g.f, sx * 0.1, -0.12, -1); });
    };
    const downArms = () => {
      const cs = Math.cos(0.5 * dnS), sn = Math.sin(0.5 * dnS), W = (o, x, y, z) => o.set(x, y * cs + z * sn, z * cs - y * sn), cr = Math.sin(crP) * 0.10;
      for (const [sd, sx] of [["Left", 1], ["Right", -1]]) {
        W(_w, sx * 0.23, 0.10, 0.20 - sx * cr); W(_an, sx * 0.7, 0.1, -0.7); armReach(G, T[sd + "Arm"], T[sd + "ForeArm"], L1, L2, _w, _an.x, _an.y, _an.z);
        const h = T[sd + "Hand"]; W(_y, sx * 0.12, -0.25, 1); W(_t, -sx, 0, 0.1); handBasis(_y, _t, _hq).multiply(restH[sd]); h.quaternion.copy(upQ(h.parent, G, _q).invert().multiply(_hq));
      }
    };
    const roll = (b, a) => { if (b) { upQ(b.parent, G, _q); _fq.copy(_q).invert(); b.quaternion.premultiply(_q).premultiply(_hq.setFromAxisAngle(_z1, a)).premultiply(_fq); } }, _z1 = new THREE.Vector3(0, 0, 1);
    rig.gaitOn = true;
    const alignHead = (dt, w) => {
      const dn = !!(f && f.downed), e = Math.min(1, dt * 12); hyS += ((dn ? 0.62 : f && f.crouch ? 1.02 : 1.62) - hyS) * e; dnS += ((dn ? 1 : 0) - dnS) * e;
      const cs = Math.cos(0.5 * dnS), sn = Math.sin(0.5 * dnS), ty = hyS * cs + 0.04 * sn, tz = 0.04 * cs - hyS * sn;   // 쓰러지면 몸 전체가 0.5 라디안 숙여져 있음(updateFighters)
      if (dnS > 0.5) return downPose(dt, ty, tz, cs, sn);
      upP(hipT, G, _hp);
      headAt(_c); upP(T.Spine, G, _an); const dy = _c.y - _an.y, dz = _c.z - _an.z, R = Math.hypot(dy, dz);
      const a = clp(Math.asin(clp((tz - _an.z) / R, -0.95, 0.95)) - Math.atan2(dz, dy), -0.9, 0.5) * w;
      if (Math.abs(a) > 0.01) { bend(T.Spine, a / 3); bend(T.Spine1, a / 3); bend(T.Spine2, a / 3); bend(T.Neck, -a * 0.9); headAt(_c); }
      const tx = dn || !f ? 0 : -(f.lean || 0) * 0.30 * w;   // 기울여 보기: 발은 그 자리, 허리에서 옆으로 굽히고 엉덩이가 조금 따라감(머리 = 판정 공 자리)
      if (Math.abs(tx) > 0.01) { const r = -Math.asin(clp(tx * 0.72 / R, -0.6, 0.6)); roll(T.Spine, r / 3); roll(T.Spine1, r / 3); roll(T.Spine2, r / 3); roll(T.Neck, -r * 0.55); headAt(_c); }
      for (const g of LG) { upP(g.f, G, g.a); upQ(g.f, G, g.q); upP(g.l, G, g.p).sub(upP(g.u, G, _an)); }
      const mx = 0.05 + Math.abs(tx) * 0.6; _hp.x += clp(tx - _c.x, -mx, mx) * w; _hp.y += clp(ty - _c.y, -0.14, 0.12) * w; _hp.z += clp(tz - _c.z, -0.08, 0.08) * w; setHip();
      for (const g of LG) { armReach(G, g.u, g.l, G1, G2, g.a, g.p.x, g.p.y, g.p.z + 0.03); g.f.quaternion.copy(upQ(g.l, G, _q).invert().multiply(g.q)); }
    };
    // 총 쥐기: 가슴을 조금 틀어 왼 어깨를 앞으로 → 총을 어깨에 대고 → 두 손을 손잡이·앞손잡이(장전 중 왼손은 탄창)로
    const dist3 = (a, b) => upP(a, G, new THREE.Vector3()).distanceTo(upP(b, G, new THREE.Vector3()));
    const L1 = dist3(T.LeftArm, T.LeftForeArm), L2 = dist3(T.LeftForeArm, T.LeftHand), _sl1 = new THREE.Vector3(), _sl2 = new THREE.Vector3(), _slq = new THREE.Quaternion(), _w = new THREE.Vector3(), _y = new THREE.Vector3(), _t = new THREE.Vector3(), _hq = new THREE.Quaternion(), _aq = new THREE.Quaternion();
    const restH = {}; for (const sd of ["Left", "Right"]) { const h = T[sd + "Hand"], q0 = upQ(h, G, new THREE.Quaternion()); restH[sd] = handBasis(_y.set(0, 1, 0).applyQuaternion(q0), _t.set(0, 0, 1), new THREE.Quaternion()).invert().multiply(q0); }
    const gp = (l, u, fw, out) => out.set(-l, u, -fw).applyQuaternion(_aq);   // 총 기준 (왼쪽, 위, 앞) → G 방향
    const setHand = (sd, l, u, fw, tl, tu, tf) => { const h = T[sd + "Hand"]; gp(l, u, fw, _y); gp(tl, tu, tf, _t); handBasis(_y, _t, _hq).multiply(restH[sd]); h.quaternion.copy(upQ(h.parent, G, _q).invert().multiply(_hq)); };
    const twist = (b, a) => { if (b) { upQ(b.parent, G, _q); _gq.copy(_q).invert(); b.quaternion.premultiply(_q).premultiply(_hq.setFromAxisAngle(_y.set(0, 1, 0), a)).premultiply(_gq); } };
    const holdGun = (H, kick, rl, rlP) => {
      const rd = H.rx ? 0 : ready, A = rig.weaponAnchor;   // 노는 쉴 때도 같은 자세(내리면 왼손이 자루에 안 닿음)
      if (!H.one) { twist(T.Spine1, -0.18); twist(T.Spine2, -0.18); twist(T.Neck, 0.34); }   // 머리는 앞을 그대로 봄
      upP(armR, G, _v);
      A.rotation.set(-kick * 0.3 + 0.5 * rd + rl * 0.18, Math.PI - 0.38 * rd + rl * 0.2, rl * (0.35 + rlP * 0.06)); _aq.setFromEuler(A.rotation);
      if (H.rx) { A.rotation.x += H.rx; const t = f && f.fireCd > 0 ? 60 / S.WEAPONS.oar.rpm - f.fireCd : 9; if (t < 0.7) { const q = trk(t, [[0, [0, 0]], [0.16, [-0.3, -0.36]], [0.32, [1.0, 1.2]], [0.42, [1.0, 1.2]], [0.7, [0, 0]]]); A.rotation.x += q[0]; A.rotation.y += q[1]; } _aq.setFromEuler(A.rotation); }
      if (H.one) A.position.set(0.02, _v.y + 0.02 - 0.2 * rd - rl * 0.08, _v.z + (H.f || 0.46) - 0.10 * rd - rl * 0.1).sub(gp(0, H.r[1], H.r[0], _w));
      else if (H.rx) A.position.set(_v.x + 0.05, _v.y - 0.36 - 0.1 * rd, _v.z + 0.36).sub(gp(0, H.r[1], H.r[0], _w));   // 노는 배 앞에서 비스듬히 세워 듦(어깨에 대면 자루가 등을 뚫음)
      else A.position.set(_v.x + 0.065, _v.y - 0.005 - 0.07 * rd - rl * 0.05, _v.z + 0.045 - kick * 0.12).sub(gp(0, 0, -H.b, _w));
      // 오른손: 손바닥이 손잡이 오른쪽 면, 손가락은 앞으로
      _w.copy(gp(-0.026, H.r[1] + (H.one ? 0.045 : 0.035), H.r[0] - (H.one ? 0.075 : 0.092), _y)).add(A.position);
      armReach(G, armR, T.RightForeArm, L1, L2, _w, -0.55, -1, -0.15); setHand("Right", 0.12, -0.22, 1, 0.1, 1, 0.2);
      // 왼손: 앞손잡이를 아래에서 받침. 장전 중에는 탄창을 뺐다 끼움
      const k = rl * (0.5 + 0.5 * rlP), lf = H.l[0] + (H.m[0] - H.l[0]) * rl, lu = H.l[1] + (H.m[1] - H.l[1]) * rl - 0.13 * k;
      if (H.one && !H.u && !rl) { _w.copy(gp(0.040, lu + 0.035, lf - 0.075, _y)).add(A.position); armReach(G, armL, T.LeftForeArm, L1, L2, _w, 0.55, -1, -0.15); setHand("Left", -0.3, -0.25, 1, -0.1, 1, 0.2); }
      else { _w.copy(gp(0.050, lu - 0.028, lf - 0.07, _y)).add(A.position); armReach(G, armL, T.LeftForeArm, L1, L2, _w, 0.5, -1, 0); setHand("Left", -0.55, 0.3, 0.8, 1, 0.35, 0.45); }
    };
    rig.postAnimate = (dt, gunVisible, kick) => {
      post(dt, gunVisible, kick); sync();
      { const a = rig.gait && !rig.sit && !(f && f.downed) ? rig.gait.leg : 0; if (Math.abs(a) > 0.01) { twist(hipT, a); twist(T.Spine, -a * 0.34); twist(T.Spine1, -a * 0.33); twist(T.Spine2, -a * 0.33); } }   // 다리는 가는 쪽, 가슴은 겨누는 쪽
      if (rig.sit) {   // 12/15 앉은 자세(쪼그려 앉기처럼 보이던 것): 웅크린 동작이 내린 엉덩이를 쉬는 높이(= 방석 위)로 되돌리고, 몰 때는 허리를 세움
        hipT.position.copy(_hp.copy(hipT0).sub(arm.position).applyQuaternion(invArmQ).divide(arm.scale));
        if (rig.sit !== "seat") { const lean = rig.sit === "moto" ? 0.42 : 0.1; pointBone(T.Spine, G, 0, 1, lean + 0.06); pointBone(T.Spine1, G, 0, 1, lean); pointBone(T.Spine2, G, 0, 1, lean - 0.04); pointBone(T.Neck, G, 0, 1, 0.12); pointBone(T.Head, G, 0, 1, rig.sit === "moto" ? -0.1 : 0.02); }
      }
      else alignHead(dt, 1);
      const fight = !f || !f.ai || f.ai.state === "fight";
      ready += ((gunVisible && !fight ? 1 : 0) - ready) * Math.min(1, dt * 7);
      body.updateMatrixWorld(true);
      rimU.value = st && st.duel ? 0 : 1;
      G.getWorldQuaternion(_gq); _ax.set(1, 0, 0).applyQuaternion(_gq);
      const rlOn = !!(f && f.reloadT > 0 && gunVisible && !rig.sit);
      const rlP = rlOn ? Math.sin(f.reloadT * 4.5) : 0;
      const H = gunVisible && rig.sit !== "drive" && rig.sit !== "moto" && GUN_HOLD[rig.holdId];
      if (dnS > 0.5 && !rig.sit) downArms();
      else if (H) holdGun(H, kick || 0, f && rlOn ? 1 : 0, rlP);
      else {
        lower(armR, MESHY_AIM.r * ready + MESHY_AIM.r0 + (rlOn ? 0.28 : 0));
        lower(armL, MESHY_AIM.l * ready + MESHY_AIM.l0 + (rlOn ? 0.42 + rlP * 0.26 : 0));
        body.updateMatrixWorld(true);
        // 총은 새 몸의 오른손에(손가락 뼈가 없어 손목에서 손바닥 쪽으로 조금)
        handR.getWorldPosition(_v); G.worldToLocal(_v);
        const A = MESHY_AIM;
        rig.weaponAnchor.position.set(_v.x + A.gx + 0.03 * ready, _v.y + A.gy - (rlOn ? 0.04 : 0), _v.z + A.gz - (kick || 0) * 0.12);
        rig.weaponAnchor.rotation.set(-(kick || 0) * 0.3 + 0.5 * ready + (rlOn ? 0.25 : 0), Math.PI - 0.38 * ready + (rlOn ? 0.32 : 0), rlOn ? 0.45 + rlP * 0.12 : 0);
        if (rig.sling && T.Spine2) {   // 등에 비스듬히 멤(총구 위, 옆면이 등에 닿게)
          T.Spine.getWorldPosition(_sl1); G.worldToLocal(_sl1); T.Neck.getWorldPosition(_v); G.worldToLocal(_v);
          _slq.setFromUnitVectors(_sl2.set(0, 1, 0), _sl1.subVectors(_v, _sl1).normalize()); T.Spine2.getWorldPosition(_v); G.worldToLocal(_v);   // 뛸 때 숙인 등 기울기를 따라감
          if (!slingQ) { const e = (x, z) => new THREE.Quaternion().setFromEuler(new THREE.Euler(x, 0, z)); slingQ = e(-0.2, 0).multiply(e(0, 0.5)).multiply(e(Math.PI / 2, 0)).multiply(e(0, Math.PI / 2)); }
          const back = rig.pack && rig.pack.visible ? SLING[2] : SLING[3];
          rig.weaponAnchor.position.set(SLING[0], SLING[1], back).applyQuaternion(_slq).add(_v); rig.weaponAnchor.quaternion.copy(_slq).multiply(slingQ);
          if (!rig.strap) {   // 가슴을 비스듬히 두르는 끈
            const g = strapG || (strapG = new THREE.TorusGeometry(1, 0.075, 5, 28).rotateY(Math.PI / 2)); rig.strap = new THREE.Mesh(g, strapM || (strapM = new THREE.MeshStandardMaterial({ color: "#2f2a20", roughness: 0.95 })));
            rig.strap.scale.set(0.24, 0.3, 0.142); G.add(rig.strap);
          }
          rig.strap.position.set(0.0, -0.14, 0.0).applyQuaternion(_slq).add(_v); rig.strap.quaternion.copy(_slq).multiply(_hq.setFromAxisAngle(_sl2.set(0, 0, 1), 0.55));
        }
      }
      if (rig.strap) rig.strap.visible = !!rig.sling && !rig.lodFar;
      if (rig.pack) { if (rig.sit) rig.pack.visible = false; else if (!rig.pack.visible && !rig.lodFar) rig.pack.visible = true; }   // 12/22 2차: 차에 앉으면 등짐이 등받이·뒷사람을 뚫어 숨김(내리면 다시)
      if (rig.sit) sitBones(G, T, rig.sit);   // 차에 앉음: 다리를 앞으로 접고(허벅지 수평·종아리 아래) 운전하면 두 손을 앞으로
      if (hitT > 0) { hitT = Math.max(0, hitT - dt); const k = (hitT / 0.2) ** 2 * 0.045; for (const m of mats) { m.emissive.setHex(0xffd8c8); m.emissiveIntensity = k; } if (hitT === 0) for (const m of mats) { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; } }
    };
    sync();
    rig.soldier = body;
    return true;
  }
  // 총 든 팔 보정(라디안·m): 윗팔을 몸 가로축으로 내리는 각도, 총 위치 덧셈
  const SLING = [0.02, -0.08, -0.24, -0.17]; let slingQ = null, strapG = null, strapM = null;   // 옆·위·뒤(등짐 있을 때, 없을 때) m
  const MESHY_AIM = { r: 0.62, r0: 0.1, l: 0.5, l0: 0.1, gx: 0, gy: 0.02, gz: 0.06 };
  let _clothN = null;
  function soldierClothNorm() {
    if (_clothN) return _clothN;
    const c = document.createElement("canvas"); c.width = c.height = 256;
    const g = c.getContext("2d"); g.fillStyle = "#808080"; g.fillRect(0, 0, 256, 256);
    // 립스톱 격자 직조
    g.strokeStyle = "rgba(154,154,154,0.35)"; g.lineWidth = 1;
    for (let i = 0; i < 256; i += 8) { g.beginPath(); g.moveTo(i, 0); g.lineTo(i, 256); g.moveTo(0, i); g.lineTo(256, i); g.stroke(); }
    // 대각선 군복 접힘 주름
    for (let i = 0; i < 18; i++) {
      const x = (i * 47) % 256, y = (i * 71) % 256;
      const gr = g.createLinearGradient(x, y, x + 36, y + 22);
      gr.addColorStop(0, "rgba(84,84,84,0.35)"); gr.addColorStop(0.5, "rgba(176,176,176,0.35)"); gr.addColorStop(1, "rgba(128,128,128,0)");
      g.fillStyle = gr; g.fillRect(x, y, 42, 26);
    }
    // 봉제선·주머니 덮개
    g.strokeStyle = "#4c4c4c"; g.lineWidth = 2; g.strokeRect(24, 34, 68, 52); g.strokeRect(156, 140, 72, 56);
    return (_clothN = heightToNormTex(c, 1.4, 3));
  }
  // 허리 장구(완장은 12/25 부터 몸 셰이더 sbBand 가 소매에 바로 칠함 — 팔을 들면 고리가 어깨 밖으로 삐져나오던 것)
  function addMeshyBand(body, ref, T, bandHex) {
    const made = [];
    body.updateMatrixWorld(true);
    const inv = body.matrixWorld.clone().invert();
    // 12/19 병사 장비 세부(허리 탄띠·주머니, PC 전용 → 폰 낮은 화질 삼각형 수 +0)
    // 12/22 2차: 단색 상자 넷(그리기 4번)을 꼭짓점 색으로 아래쪽을 어둡게 한 조각 하나로 합침(그리기 1번). 군화 밑창 상자 둘은 없앰 — 밑창·앞코는 몸 셰이더(sbForm)가 그려 발이 굽 높은 나막신처럼 보이던 것이 사라짐.
    // 12/25 각진 상자 → 모서리 둥근 천 주머니(방탄복과 같은 무늬·재질)
    if (!LIGHT && T.Hips) {
      const hp = T.Hips.getWorldPosition(new THREE.Vector3()).applyMatrix4(inv), K = kitParts(), k = SOLDIER_SHAPE.Hips;
      K.grid(28, 2, (u, v) => { const a = u * 6.28318, e = Math.abs(v * 2 - 1); return [0.164 * Math.sin(a) * (1 - 0.03 * e), 0.043 - 0.046 * v, 0.114 * Math.cos(a) * (1 - 0.03 * e)]; }, "web", "#3a3226", [0, 0.02, 0]);
      for (const sx of [-1, 1]) K.rb(0.078, 0.105, 0.050, 0.014, sx * 0.105, 0.012, 0.114, "#5b5a40", { ry: sx * 0.32, f: "pouch", bulge: 0.006, n: 3 });
      K.rb(0.070, 0.105, 0.088, 0.022, 0.176, 0.005, -0.012, "#5b5a40", { b: "pouch", n: 3 });
      const g = K.done(); g.scale(k[0], k[1], k[2]); g.translate(hp.x, hp.y, hp.z);   // 허리 배율에 맞춤(모델 주머니를 뚫지 않게)
      const m = new THREE.Mesh(g, kitMat());
      m.geometry.userData._own = 1; body.add(m); m.updateMatrixWorld(true); T.Hips.attach(m); made.push(m);
    }
    for (const m of made) m.castShadow = false;   // 뼈에 바로 붙임(양자화 파일에선 skinGear 합치기가 자리를 못 잡음) · 그림자 없음
    return made;
  }
  // 12/18 방탄복 보이기: 방탄 수치 > 0 일 때만 표시(깨지면 숨김). 기하·재질 공유, 그리기 1회, 그림자 없음
  // 12/25 (채점 '인형 같다', 가까이서 보니 가슴이 누런 골판지 상자): 몸통 곡면을 따라 휜 판 주머니 + 웨빙 줄·벨크로·박음질을 그린 천 무늬 한 장(색+요철, kitTex) + 탄창 주머니 셋(탄창 머리가 보임) + 옆구리 띠 + 어깨를 넘어가는 끈 + 무전기·지혈대.
  //  몸통 크기는 soldier-m.glb 가슴뼈 좌표로 잰 값(앞 z 0.15~0.17 · 등 -0.15 · 옆 0.20 · 어깨 꼭대기 y 0.25). 등짐·허리 주머니도 같은 무늬·재질을 씀. 표지·글씨·깃발 없음.
  let _vestGeo = null, _kitMat = null;
  // 무늬 한 장의 칸(왼쪽 위 기준 x0,y0,x1,y1)
  const KIT_RG = { panel: [0, 0, 0.5, 0.5], pouch: [0.5, 0, 1, 0.5], web: [0, 0.5, 1, 0.66], plain: [0, 0.68, 0.5, 1], poly: [0.52, 0.68, 0.74, 1], roll: [0.76, 0.68, 1, 1] };
  function kitCanvas(sz, hm) {   // hm = 요철(회색)로 그림
    const c = document.createElement("canvas"); c.width = c.height = sz; const g = c.getContext("2d"), K = sz / 512; g.scale(K, K);
    const R = S.rng(77), col = (a, b) => hm ? b : a;
    g.fillStyle = col("#c9c5b8", "#808080"); g.fillRect(0, 0, 512, 512);
    // 짠 결 + 때
    for (let y = 0; y < 512; y += 2) { g.fillStyle = y % 4 ? col("rgba(255,255,255,.05)", "rgba(255,255,255,.10)") : col("rgba(0,0,0,.07)", "rgba(0,0,0,.12)"); g.fillRect(0, y, 512, 1); }
    for (let x = 0; x < 512; x += 2) { g.fillStyle = x % 4 ? col("rgba(255,255,255,.04)", "rgba(255,255,255,.08)") : col("rgba(0,0,0,.06)", "rgba(0,0,0,.10)"); g.fillRect(x, 0, 1, 512); }
    if (!hm) for (let i = 0; i < 90; i++) { const x = R() * 512, y = R() * 512, r = 14 + R() * 46, q = g.createRadialGradient(x, y, 0, x, y, r); q.addColorStop(0, i % 3 ? "rgba(92,78,54,.13)" : "rgba(240,234,214,.12)"); q.addColorStop(1, "rgba(0,0,0,0)"); g.fillStyle = q; g.fillRect(x - r, y - r, r * 2, r * 2); }
    const st = (x0, y0, x1, y1) => { g.strokeStyle = col("rgba(58,50,36,.75)", "#5a5a5a"); g.lineWidth = 1.3; g.setLineDash([4, 3]); g.beginPath(); g.moveTo(x0, y0); g.lineTo(x1, y1); g.stroke(); g.setLineDash([]); };
    const strap = (x, y, w, h, tk, step) => {   // 웨빙 한 줄: 밝은 띠 + 아래 그늘 + 세로 박음(칸)
      g.fillStyle = col("rgba(0,0,0,.42)", "#4a4a4a"); g.fillRect(x, y + h, w, 3.5); g.fillStyle = col("rgba(0,0,0,.18)", "#666"); g.fillRect(x, y - 1.5, w, 1.5);
      g.fillStyle = col("#d6d1c1", "#b4b4b4"); g.fillRect(x, y, w, h); for (let i = 1.5; i < h; i += 3) { g.fillStyle = col("rgba(70,60,42,.16)", "rgba(0,0,0,.14)"); g.fillRect(x, y + i, w, 1); }
      if (tk) for (let q = x + step / 2; q < x + w - 2; q += step) { g.fillStyle = col("rgba(50,42,28,.62)", "#6c6c6c"); g.fillRect(q - 1.6, y - 1, 3.2, h + 2); g.fillStyle = col("rgba(236,230,212,.5)", "#a2a2a2"); g.fillRect(q + 1.8, y, 1, h); }
    };
    // ① 판 주머니 앞면(30×28cm): 가장자리 말아 박음 · 벨크로 판 · 웨빙 여섯 줄
    g.save(); g.beginPath(); g.rect(0, 0, 256, 256); g.clip();
    g.strokeStyle = col("rgba(64,56,40,.55)", "#a0a0a0"); g.lineWidth = 13; g.strokeRect(3, 3, 250, 250); st(12, 12, 244, 12); st(12, 244, 244, 244); st(12, 12, 12, 244); st(244, 12, 244, 244);
    g.fillStyle = col("#8f8b7c", "#a8a8a8"); g.fillRect(66, 22, 124, 44); if (!hm) for (let i = 0; i < 900; i++) { g.fillStyle = i % 2 ? "rgba(40,36,28,.22)" : "rgba(224,218,200,.16)"; g.fillRect(66 + R() * 122, 22 + R() * 42, 2, 1.4); } st(69, 25, 187, 25); st(69, 63, 187, 63); st(69, 25, 69, 63); st(187, 25, 187, 63);
    for (let k = 0; k < 7; k++) strap(16, 80 + k * 23.5, 224, 14, true, 32);
    g.restore();
    // ② 주머니 앞면: 덮개 · 당김 끈 · 웨빙 두 줄 · 똑딱이
    g.save(); g.beginPath(); g.rect(256, 0, 256, 256); g.clip(); g.translate(256, 0);
    g.strokeStyle = col("rgba(60,52,36,.6)", "#6a6a6a"); g.lineWidth = 12; g.strokeRect(0, 0, 256, 256); st(16, 16, 16, 244); st(240, 16, 240, 244); st(16, 240, 240, 240);
    strap(18, 150, 220, 25, true, 55); strap(18, 196, 220, 25, true, 55);
    g.fillStyle = col("rgba(0,0,0,.42)", "#505050"); g.beginPath(); g.moveTo(8, 0); g.lineTo(248, 0); g.lineTo(248, 100); g.quadraticCurveTo(128, 138, 8, 100); g.fill();
    g.fillStyle = col("#d0cbbb", "#aaaaaa"); g.beginPath(); g.moveTo(8, 0); g.lineTo(248, 0); g.lineTo(248, 90); g.quadraticCurveTo(128, 128, 8, 90); g.fill(); for (let i = 0; i < 90; i += 3) { g.fillStyle = col("rgba(70,60,42,.07)", "rgba(0,0,0,.06)"); g.fillRect(8, i, 240, 1); }
    g.strokeStyle = col("rgba(58,50,36,.7)", "#5a5a5a"); g.lineWidth = 1.6; g.setLineDash([6, 4]); g.beginPath(); g.moveTo(20, 82); g.quadraticCurveTo(128, 116, 236, 82); g.stroke(); g.setLineDash([]);
    g.fillStyle = col("rgba(0,0,0,.35)", "#5a5a5a"); g.fillRect(101, 0, 56, 146); g.fillStyle = col("#a9a491", "#c4c4c4"); g.fillRect(104, 0, 50, 140); for (let i = 0; i < 140; i += 4) { g.fillStyle = col("rgba(50,44,30,.14)", "rgba(0,0,0,.12)"); g.fillRect(104, i, 50, 1.4); }
    g.fillStyle = col("#4a463b", "#e0e0e0"); g.beginPath(); g.arc(129, 118, 11, 0, 7); g.fill(); g.fillStyle = col("#7c776a", "#b8b8b8"); g.beginPath(); g.arc(127, 116, 5, 0, 7); g.fill();
    g.restore();
    // ③ 띠(길이 방향 결) ④ 민천은 바탕 그대로 ⑤ 탄창 머리(검은 합성수지 홈) ⑥ 만 모포(줄무늬 결)
    strap(0, 262, 512, 70, true, 34); st(0, 268, 512, 268); st(0, 327, 512, 327);
    g.fillStyle = col("#6e6c66", "#808080"); g.fillRect(264, 346, 118, 166); for (let y = 350; y < 512; y += 12) { g.fillStyle = col("rgba(0,0,0,.35)", "#5a5a5a"); g.fillRect(264, y, 118, 4); g.fillStyle = col("rgba(255,255,255,.12)", "#a0a0a0"); g.fillRect(264, y + 4, 118, 2); }
    for (let y = 346; y < 512; y += 7) { g.fillStyle = col("rgba(60,52,38,.18)", "rgba(0,0,0,.18)"); g.fillRect(388, y + 2 * Math.sin(y), 124, 2); }
    return c;
  }
  function kitMat() {
    if (_kitMat) return _kitMat;
    const sz = LIGHT ? 256 : 512, t = new THREE.CanvasTexture(kitCanvas(sz, false)); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
    return (_kitMat = new THREE.MeshStandardMaterial({ map: t, normalMap: heightToNormTex(kitCanvas(sz, true), LIGHT ? 1.6 : 2.6, 1), color: 0xe9f0ff, vertexColors: true, roughness: 0.92, metalness: 0 }));
  }
  // 조각 모음: grid = 휜 면(법선 매끈, 바깥은 cen 에서 멀어지는 쪽), rb = 모서리 둥근 상자(면마다 무늬 칸)
  function kitParts() {
    const P = [], N = [], U = [], C = [], I = [], col = new THREE.Color(), _a = new THREE.Vector3(), _b = new THREE.Vector3(), _e = new THREE.Euler(), _m = new THREE.Matrix4();
    const uvOf = (rg, u, v) => { const r = KIT_RG[rg], q = 0.004; return [r[0] + q + (r[2] - r[0] - 2 * q) * u, 1 - (r[1] + q + (r[3] - r[1] - 2 * q) * v)]; };
    const lin = (hex, k) => { col.set(hex); return [col.r * k * 1.7, col.g * k * 1.7, col.b * k * 1.7]; };   // 무늬 바탕(밝기 0.58)만큼 올림
    const grid = (nx, ny, fn, rg, hex, cen, ao) => {
      const v0 = P.length / 3, e = 0.002; let dot = 0; const c0 = lin(hex, 1), nn = [];
      for (let j = 0; j <= ny; j++) for (let i = 0; i <= nx; i++) {
        const u = i / nx, v = j / ny, p = fn(u, v), a1 = fn(Math.min(1, u + e), v), a0 = fn(Math.max(0, u - e), v), b1 = fn(u, Math.min(1, v + e)), b0 = fn(u, Math.max(0, v - e));
        _a.set(a1[0] - a0[0], a1[1] - a0[1], a1[2] - a0[2]); _b.set(b1[0] - b0[0], b1[1] - b0[1], b1[2] - b0[2]); _a.cross(_b); if (_a.lengthSq() < 1e-14) _a.set(0, 1, 0); _a.normalize();
        const c = cen || [0, p[1], 0]; dot += _a.x * (p[0] - c[0]) + _a.y * (p[1] - c[1]) + _a.z * (p[2] - c[2]);
        const k = ao ? ao(u, v) : 1; P.push(...p); nn.push([_a.x, _a.y, _a.z]); U.push(...uvOf(rg, u, v)); C.push(c0[0] * k, c0[1] * k, c0[2] * k);
      }
      const f = dot < 0 ? -1 : 1; for (const n of nn) N.push(n[0] * f, n[1] * f, n[2] * f);
      for (let j = 0; j < ny; j++) for (let i = 0; i < nx; i++) { const a = v0 + j * (nx + 1) + i, b = a + 1, c = a + nx + 2, d = a + nx + 1; if (f > 0) I.push(a, b, c, a, c, d); else I.push(a, c, b, a, d, c); }
    };
    const rb = (w, h, d, r, x, y, z, hex, o = {}) => {   // o: ry rx rz 돌림 · f 앞면(+z) 칸 · b 나머지 칸 · n 나눔 · k0 아래 밝기 · tp 위쪽 너비 배율
      const n = o.n || (LIGHT ? 2 : 4), hx = w / 2, hy = h / 2, hz = d / 2, c0 = lin(hex, 1), k0 = o.k0 == null ? 0.55 : o.k0; _e.set(o.rx || 0, o.ry || 0, o.rz || 0); _m.makeRotationFromEuler(_e);
      for (const [ax, sg] of [[2, 1], [2, -1], [0, 1], [0, -1], [1, 1], [1, -1]]) {
        if (o.skip && o.skip.includes("xyz"[ax] + (sg > 0 ? "+" : "-"))) continue;
        const v0 = P.length / 3, S1 = [hx, hy, hz], ia = ax === 0 ? 2 : 0, ib = ax === 1 ? 2 : 1, ed = s => { const t = s / n * 2 - 1; return Math.sign(t) * Math.pow(Math.abs(t), 0.6); };   // 모서리 쪽을 촘촘히
        for (let j = 0; j <= n; j++) for (let i = 0; i <= n; i++) {
          const q = [0, 0, 0]; q[ax] = S1[ax] * sg; q[ia] = S1[ia] * ed(i); q[ib] = S1[ib] * ed(j);
          const inn = q.map((v, k) => Math.max(-(S1[k] - Math.min(r, S1[k])), Math.min(S1[k] - Math.min(r, S1[k]), v))); _a.set(q[0] - inn[0], q[1] - inn[1], q[2] - inn[2]); if (_a.lengthSq() < 1e-12) _a.setComponent(ax, sg); _a.normalize();
          _b.set(inn[0] + _a.x * Math.min(r, hx), inn[1] + _a.y * Math.min(r, hy), inn[2] + _a.z * Math.min(r, hz)); const ty = _b.y / h + 0.5; if (o.tp) _b.x *= 1 + (o.tp - 1) * ty;
          if (o.bulge && ax === 2 && sg > 0) _b.z += o.bulge * (1 - (q[0] / hx) ** 2) * (1 - (q[1] / hy) ** 2);
          const u = (q[ia] / S1[ia] * (ax === 0 ? -sg : ax === 2 ? sg : 1) + 1) / 2, v = 1 - (q[ib] / S1[ib] + 1) / 2, k = (k0 + (1 - k0) * ty) * (ax === 1 && sg < 0 ? 0.6 : 1);
          _a.applyMatrix4(_m); _b.applyMatrix4(_m); P.push(_b.x + x, _b.y + y, _b.z + z); N.push(_a.x, _a.y, _a.z); U.push(...uvOf(ax === 2 && sg > 0 ? o.f || "plain" : o.b || "plain", u, v)); C.push(c0[0] * k, c0[1] * k, c0[2] * k);
        }
        const ci = v0 + (n >> 1) * (n + 1) + (n >> 1), pt = (k, o) => o.fromArray(P, k * 3), o0 = pt(ci, new THREE.Vector3()), flip = pt(ci + 1, _a).sub(o0).cross(pt(ci + n + 1, _b).sub(o0)).dot(new THREE.Vector3().fromArray(N, ci * 3)) < 0;
        for (let j = 0; j < n; j++) for (let i = 0; i < n; i++) { const a = v0 + j * (n + 1) + i, b = a + 1, c = a + n + 2, e = a + n + 1; if (flip) I.push(a, c, b, a, e, c); else I.push(a, b, c, a, c, e); }
      }
    };
    const done = () => { const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("normal", new THREE.Float32BufferAttribute(N, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(U, 2)); g.setAttribute("color", new THREE.Float32BufferAttribute(C, 3)); g.setIndex(I); return g; };
    return { grid, rb, done };
  }
  function getArmorVestParts() {
    if (_vestGeo) return { geo: _vestGeo, mat: kitMat() };
    const K = kitParts(), q = LIGHT ? 0.55 : 1, seg = n => Math.max(2, Math.round(n * q)), sm = t => t * t * (3 - 2 * t), cl = t => Math.min(1, Math.max(0, t));
    const C1 = "#8b8263", C2 = "#7c7356", C3 = "#5a523d", PL = "#3c3d3b";   // 바랜 모래 회갈색(올리브 군복 위에서 멀리서도 갈림) · 주머니 · 짙은 띠 · 합성수지
    // 판 주머니: 위 모서리가 깎인 판 모양, 가장자리는 둥글게 말려 몸에 붙음
    const plate = (sg, T, y0, y1, zb) => (u, v) => { const h = y1 - y0, y = y1 - h * v, s = cl(v / 0.36), hw = 0.090 + 0.050 * sm(s) - 0.006 * cl((v - 0.8) / 0.2), t = u * 2 - 1, x = t * hw, e = Math.min((1 - Math.abs(t)) * hw, v * h, (1 - v) * h), k = Math.min(1, e / 0.02); return [x, y, sg * (zb(x, y) + T * Math.sqrt(1 - (1 - k) * (1 - k)))]; };
    const zf = (x, y) => 0.150 - 1.8 * x * x - 0.13 * Math.max(0, y), zk = (x, y) => 0.146 - 1.4 * x * x - 0.06 * Math.max(0, y);
    K.grid(seg(20), seg(20), plate(1, 0.034, -0.115, 0.165, zf), "panel", C1, null, (u, v) => 0.62 + 0.38 * cl((1 - v) * 1.6) * cl(Math.min(u, 1 - u) * 14 + 0.5));
    K.grid(seg(14), seg(14), plate(-1, 0.028, -0.118, 0.160, zk), "panel", C1, null, (u, v) => 0.62 + 0.38 * cl((1 - v) * 1.6));
    // 탄창 주머니 셋: 판의 휨을 따라 비스듬히, 위로 탄창 머리
    for (const s of [-1, 0, 1]) {
      const x = s * 0.086, z = zf(x, -0.045) + 0.034 + 0.013, ry = s * 0.29;
      K.rb(0.078, 0.116, 0.036, 0.010, x, -0.054, z, C2, { ry, f: "pouch", bulge: 0.006, k0: 0.55 });
      K.rb(0.052, 0.034, 0.020, 0.006, x, 0.011, z - 0.006 * Math.cos(ry), PL, { ry, f: "poly", b: "poly", n: LIGHT ? 1 : 3, k0: 0.8 });
    }
    // 옆구리 띠(두 줄 폭) + 왼쪽 무전기 주머니 · 오른쪽 지혈대 말이
    for (const s of [-1, 1]) K.grid(seg(14), 3, (u, v) => { const a = 0.70 + 1.86 * u, e = Math.abs(v * 2 - 1), rr = 1 - 0.05 * e * e; return [s * 0.203 * Math.sin(a) * rr, -0.008 - 0.094 * v, (Math.cos(a) > 0 ? 0.158 : 0.166) * Math.cos(a) * rr]; }, "web", C3, null, (u, v) => 0.75 + 0.25 * (1 - v));
    K.rb(0.046, 0.112, 0.074, 0.012, 0.214, -0.048, 0.022, C2, { f: "plain", b: "pouch", k0: 0.5 });
    K.rb(0.030, 0.052, 0.030, 0.008, 0.220, 0.026, 0.026, PL, { f: "poly", b: "poly", n: LIGHT ? 1 : 3, k0: 0.8 });
    K.rb(0.040, 0.070, 0.096, 0.016, -0.212, -0.056, 0.014, C2, { b: "roll", f: "roll", k0: 0.5 });
    // 어깨끈: 앞판 위에서 어깨를 넘어 등판으로(도톰한 패드)
    const PT = [[0.078, 0.138, 0.158], [0.086, 0.182, 0.146], [0.095, 0.226, 0.098], [0.101, 0.252, 0.030], [0.102, 0.252, -0.042], [0.096, 0.222, -0.112], [0.088, 0.176, -0.152], [0.082, 0.132, -0.166]].map(p => new THREE.Vector3(...p)), cv = new THREE.CatmullRomCurve3(PT), _p = new THREE.Vector3(), _t = new THREE.Vector3();
    for (const s of [-1, 1]) K.grid(4, seg(22), (u, v) => { cv.getPoint(v, _p); cv.getTangent(v, _t); const w = (u * 2 - 1), pad = 0.010 * sm(cl(1 - Math.abs(v - 0.45) / 0.4)), hb = (0.024 + 0.006 * sm(cl(1 - Math.abs(v - 0.45) / 0.4))) * w, up = (0.004 + pad) * Math.sqrt(Math.max(0, 1 - w * w * 0.96)); return [s * (_p.x + hb), _p.y - up * _t.z - 0.10 * hb, _p.z + up * _t.y]; }, "plain", C3, [0, 0.05, 0], (u, v) => 0.8 + 0.2 * Math.sin(v * Math.PI));
    for (const s of [-1, 1]) K.rb(0.044, 0.022, 0.012, 0.004, s * 0.084, 0.172, 0.158, PL, { rx: -0.5, f: "poly", b: "poly", n: 1, k0: 0.9 });   // 어깨끈 조임쇠
    // 가슴 왼쪽 위 무전기 단추통 + 등 끌 손잡이
    K.rb(0.040, 0.050, 0.022, 0.006, 0.052, 0.112, 0.176, PL, { rx: -0.1, f: "poly", b: "plain", n: LIGHT ? 1 : 3, k0: 0.8 });
    K.rb(0.080, 0.020, 0.016, 0.006, 0, 0.176, -0.156, C3, { b: "web", f: "web", n: LIGHT ? 1 : 2, k0: 0.8 });
    _vestGeo = K.done();
    return { geo: _vestGeo, mat: kitMat() };
  }
  // 12/22 등짐: 등에 멘 작은 배낭 + 위에 만 모포 + 옆 주머니 + 수통(가상의 평범한 보병 장구, 표지·글씨 없음). 옆·뒤 윤곽이 '맨몸 인형'에서 '짐 진 보병'으로.
  // 기하 하나를 모든 병사가 같이 씀(병사당 그리기 +1, 그림자 없음). 등뼈 위쪽 뼈에 붙어 몸과 같이 움직임. 몸통 맞는 범위(반지름 0.36m) 안쪽. 12/25 모서리 둥근 천 가방으로(무늬는 방탄복과 같은 장)
  let _packGeo = null;
  function addSoldierPack(bone) {
    if (!bone) return null;
    if (!_packGeo) {
      const K = kitParts(), B1 = "#676444", B2 = "#5d5a3d", ST = "#7a7458", n = LIGHT ? 2 : 4;
      K.rb(0.250, 0.290, 0.140, 0.040, 0, -0.035, -0.190, B1, { rx: 0.05, ry: Math.PI, f: "plain", bulge: 0.012, k0: 0.6, n: LIGHT ? 3 : 5 });
      K.rb(0.264, 0.100, 0.152, 0.036, 0, 0.078, -0.194, B1, { rx: 0.05, ry: Math.PI, f: "plain", bulge: 0.006, k0: 0.75, n });
      K.rb(0.170, 0.120, 0.040, 0.014, 0, -0.095, -0.268, B2, { rx: 0.05, ry: Math.PI, f: "pouch", bulge: 0.006, k0: 0.55, n });   // 뒤 주머니
      for (const s of [-1, 1]) { K.rb(0.024, 0.200, 0.012, 0.004, s * 0.098, -0.010, -0.264, ST, { rx: 0.05, ry: Math.PI, f: "plain", n: 1, k0: 0.8 }); K.rb(0.034, 0.020, 0.012, 0.004, s * 0.098, 0.022, -0.272, "#33342f", { rx: 0.05, f: "poly", b: "poly", n: 1, k0: 0.9 }); K.rb(0.056, 0.150, 0.100, 0.020, s * 0.148, -0.075, -0.185, B2, { b: "pouch", f: "plain", k0: 0.55, n }); }
      const cyl = (r, L, x, y, z, ax, hex, rg, m) => { K.grid(m, 1, (u, v) => { const a = u * 6.28318, c = Math.cos(a) * r, d = Math.sin(a) * r, t = (v - 0.5) * L; return ax ? [x + c, y + d, z + t] : [x + t, y + c, z + d]; }, rg, hex, [x, y, z], (u) => 0.72 + 0.28 * Math.cos(u * 6.28318)); for (const e of [0, 1]) K.grid(m, 2, (u, v) => { const a = u * 6.28318, k = r * v, t = (e - 0.5) * L + (e ? 1 : -1) * 0.006 * (1 - v); return ax ? [x + Math.cos(a) * k, y + Math.sin(a) * k, z + t] : [x + t, y + Math.cos(a) * k, z + Math.sin(a) * k]; }, rg, hex, [x, y, z], (u, v) => 0.55 + 0.4 * Math.abs(Math.sin(v * 9))); };
      cyl(0.052, 0.330, 0, 0.168, -0.185, 0, "#7d7858", "roll", LIGHT ? 9 : 18);
      for (const s of [-1, 1]) cyl(0.0545, 0.022, s * 0.095, 0.168, -0.185, 0, "#3a372d", "web", LIGHT ? 9 : 18);
      _packGeo = K.done();
    }
    const m = new THREE.Mesh(_packGeo, kitMat());
    m.castShadow = false; m.receiveShadow = false;
    const ws = new THREE.Vector3(); bone.getWorldScale(ws);
    const s = ws.y > 1e-6 ? 1 / ws.y : 1;
    m.scale.setScalar(s * 0.9); m.position.set(0, -0.105 * s, 0.008 * s);   // 뼈 관절(빗장뼈 높이)에서 내려 등 한가운데에 · 12/22 3차: 좁아진 등에 맞춰 0.9배
    bone.add(m);
    return m;
  }
  function addArmorVest(body, bone, yOff = 0.04) {
    if (!bone) return null;
    const { geo, mat } = getArmorVestParts();
    const m = new THREE.Mesh(geo, mat);
    m.castShadow = false; m.receiveShadow = false; m.visible = false;
    const ws = new THREE.Vector3(); bone.getWorldScale(ws);
    const s = ws.y > 0.01 ? 1 / ws.y : 1;
    m.scale.setScalar(s);
    m.position.set(0, yOff * s, 0);
    bone.add(m);
    return m;
  }
  // 가상의 평범한 전투복: 옷 그림은 회색 주름뿐이고 색은 여기서 조각마다 입힘(상의·바지·전투화·탄띠 톤을 나눠 멀리서도 사람 모양이 읽히게). [상의, 바지]
  // 12/13 포스터 병사: 올리브 전투복(상의가 바지보다 한 톤 밝고 따뜻하게 → 풀밭의 노란 초록과 갈림). 사람별 색은 완장 작은 띠로만
  const UNIFORM_TONE = [["#747a40", "#62653a"], ["#7a7a42", "#66653b"], ["#6f7843", "#5d633a"]];
  const SKIN_TINT = ["#ffffff", "#f0d6bc", "#d6ae8c", "#fbe9da"];
  function dressSoldier(rig, id, bandHex, f) {
    if (!SOLDIER || !window.THREE_EXT.SkeletonUtils) return false;
    if (SOLDIER_MIX) { try { return dressMeshy(rig, id, bandHex, f); } catch (e) { console.warn("soldier-m", e); return false; } }
    try {
      const model = rig.group.children[0];
      const src = {}; model.traverse(o => { if (o.isBone) src[o.name] = o; });
      if (!src["DEF-hips"] || !src["DEF-handR"]) return false;
      const body = window.THREE_EXT.SkeletonUtils.clone(SOLDIER.scene);
      const pairs = [], hips = [], mats = [], own = {};
      let handR = null, head = null, chest = null, armL = null, armR = null, waist = null;
      const tone = UNIFORM_TONE[id % 3], LIFT = 1.75, rimU = { value: 1 };   // LIFT: 회색 그림(평균 0.55)을 곱하므로 그만큼 올림
      body.traverse(o => {
        if (o.isBone) {
          const n = o.name.replace(/_\d+$/, ""), b = src[n];   // 몸통·머리 두 뼈대가 한 파일에 있어 뒤쪽은 이름 끝에 _1 이 붙음
          if (!b) return;
          pairs.push([o, b]);
          if (n === "DEF-hips") hips.push([o, b, o.position.clone().sub(b.position)]);
          if (o.name === "DEF-handR") handR = o; else if (o.name === "DEF-head") head = o; else if (o.name === "DEF-spine003") chest = o;
          if (/^DEF-(upper_arm|thigh)[LR]$/.test(o.name)) o.scale.set(1.15, 1, 1.15);   // 팔다리 굵기 1.15배(뼈 길이 축 Y 는 그대로)
          else if (o.name === "DEF-upper_armL") armL = o; else if (o.name === "DEF-upper_armR") armR = o; else if (o.name === "DEF-spine001") waist = o;
        } else if (o.isMesh) {
          const nm = o.name + "|" + (o.parent ? o.parent.name : "");
          const k = o.material.name !== "outfit" ? o.material.name : /Feet/.test(nm) ? "boot" : /Belt/.test(nm) ? "belt" : /Legs/.test(nm) ? "legs" : "top";
          if (!own[k]) {
            const m = own[k] = o.material.clone(); mats.push(m);
            if (k === "top") m.color.set(tone[0]).multiplyScalar(LIFT);
            else if (k === "legs") m.color.set(tone[1]).multiplyScalar(LIFT);
            else if (k === "boot") m.color.set("#3a2c1f").multiplyScalar(LIFT);                 // 짙은 갈색 전투화(정강이 중간까지)
            else if (k === "belt") { m.map = null; m.color.set("#35331f"); }                     // 짙은 탄띠(올리브 옷과 대비)
            else if (k === "skin") m.color.set(SKIN_TINT[(id * 3 + 1) % 4]);
            // 15m 넘어서도 몸 윤곽이 읽히게 약한 테두리 빛(프레넬)
            if (k !== "skin") { m.onBeforeCompile = sh => { sh.uniforms.uRim = rimU; sh.uniforms.uRimC = RIM_C; sh.fragmentShader = "uniform float uRim; uniform vec3 uRimC;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", RIM_GLSL); }; m.customProgramCacheKey = () => "soldierRim7"; }
          }
          o.material = own[k]; o.castShadow = true; o.frustumCulled = false;
        }
      });
      if (!handR || !head || !chest) return false;
      model.traverse(o => { if (o.isMesh) o.visible = false; });   // 마네킹 몸은 숨김(뼈대만 씀)
      rig.group.add(body); rig.group.updateMatrixWorld(true);
      rig.gear = addSoldierGear(body, { head, chest, armL, armR, waist }, id, bandHex);
      rig.vest = addArmorVest(body, chest);
      rig.skins = []; body.traverse(o => { if (o.isSkinnedMesh) { rig.skins.push(o); if (/Eye|Belt/.test(o.name)) o.castShadow = false; } });   // 눈·눈썹·탄띠는 그림자 안 드리움
      const sync = () => {
        for (let i = 0; i < pairs.length; i++) pairs[i][0].quaternion.copy(pairs[i][1].quaternion);
        for (const h of hips) h[0].position.copy(h[1].position).add(h[2]);
      };
      const mixU = rig.mixer.update.bind(rig.mixer); rig.mixer.update = dt => { const r = mixU(dt); sync(); return r; };
      const post = rig.postAnimate, hit = rig.playHit, _v = new THREE.Vector3(); let hitT = 0;
      rig.playHit = () => { hit(); hitT = 0.2; };
      const die = rig.playDeath; rig.playDeath = () => { hitT = 0; for (const m of mats) m.emissiveIntensity = 0; return die(); };
      // 총 든 자세: 싸울 때는 어깨 높이로 겨눔, 그 밖엔(걷기·서기) 가슴 앞에 비스듬히 내려 듦
      const _q = new THREE.Quaternion(), _pq = new THREE.Quaternion(), _gq = new THREE.Quaternion(), _ax = new THREE.Vector3(); let ready = 1;
      const lower = (bone, ang) => {   // 윗팔을 몸 기준 가로축으로 ang 만큼 내림
        bone.parent.getWorldQuaternion(_pq); _q.setFromAxisAngle(_ax, ang);
        bone.quaternion.premultiply(_pq).premultiply(_q).premultiply(_pq.invert());
      };
      rig.postAnimate = (dt, gunVisible, kick) => {
        post(dt, gunVisible, kick); sync();
        const fight = !f || !f.ai || f.ai.state === "fight";
        ready += ((gunVisible && !fight ? 1 : 0) - ready) * Math.min(1, dt * 7);
        body.updateMatrixWorld(true);
        rimU.value = st && st.duel ? 0 : 1;
        const rlOn = !!(f && f.reloadT > 0 && gunVisible);
        const rlP = rlOn ? Math.sin(f.reloadT * 4.5) : 0;
        if (armL && armR) {
          rig.group.getWorldQuaternion(_gq); _ax.set(1, 0, 0).applyQuaternion(_gq);
          lower(armR, 0.62 * ready + 0.1 + (rlOn ? 0.28 : 0)); lower(armL, 0.5 * ready + 0.1 + (rlOn ? 0.42 + rlP * 0.26 : 0));   // 겨눌 때도 총을 5cm쯤 낮춰 눈이 보이게 · 재장전 시 왼팔 동작
          body.updateMatrixWorld(true);
        }
        // 총은 새 몸의 오른손에(팔 길이가 마네킹과 달라 다시 맞춤)
        handR.getWorldPosition(_v); rig.group.worldToLocal(_v);
        rig.weaponAnchor.position.set(_v.x + 0.03 * ready, _v.y + 0.02 - (rlOn ? 0.04 : 0), _v.z + 0.06 - (kick || 0) * 0.12);
        rig.weaponAnchor.rotation.set(-(kick || 0) * 0.3 + 0.5 * ready + (rlOn ? 0.25 : 0), Math.PI - 0.38 * ready + (rlOn ? 0.32 : 0), rlOn ? 0.45 + rlP * 0.12 : 0);
        // 맞을 때 번쩍임: 끝나면 반드시 검은 빛으로 되돌림(붉은 몸이 남지 않게)
        if (hitT > 0) { hitT = Math.max(0, hitT - dt); const k = (hitT / 0.2) ** 2 * 0.045; for (const m of mats) { m.emissive.setHex(0xffd8c8); m.emissiveIntensity = k; } if (hitT === 0) for (const m of mats) { m.emissive.setHex(0x000000); m.emissiveIntensity = 0; } }
      };
      sync();
      rig.soldier = body;
      return true;
    } catch (e) { console.warn("soldier model", e); return false; }
  }
  // 전투 장비(코드 메시, 12/13 포스터 병사 모양): 둥근 올리브 헬멧(맨 헬멧/고글/천 띠) + 턱끈 + 짙은 멜빵(앞 두 줄·등 Y) + 탄띠 앞 큰 주머니 둘·옆 주머니·수통 + 작은 배낭.
  // 사람별 색은 윗팔 완장 좁은 띠뿐(예전 헬멧 굵은 색 띠는 없앰). 실제 나라·부대 표지 없음
  function addSoldierGear(body, B, id, bandHex) {
    const M = (c, r = 0.9) => new THREE.MeshStandardMaterial({ color: c, roughness: r, metalness: 0 });
    const made = [];
    const put = (geo, mat, x, y, z, bone) => { const m = new THREE.Mesh(geo, mat); m.position.set(x, y, z); m.castShadow = true; body.add(m); m.updateMatrixWorld(true); bone.attach(m); made.push(m); return m; };
    const bandM = M(new THREE.Color(bandHex), 0.7); bandM.emissive = new THREE.Color(bandHex); bandM.emissiveIntensity = 0.35; bandM.side = THREE.DoubleSide;
    const helm = M(["#6c7340", "#737342", "#68713f"][id % 3]), helmD = M("#4f5531"), web = M("#3a3622"), webD = M("#2c2a1a"), pouch = M("#5e5c36"), strap = M("#2a2a1e"), pack = M("#53502f");   // 멜빵·탄띠는 옷보다 확실히 어둡게(풀밭에서 몸 윤곽)
    const look = id % 3;   // 0 맨 헬멧 / 1 고글 / 2 천 띠
    const HY = 1.722, HZ = -0.012;
    const dome = put(new THREE.SphereGeometry(1, 18, 10, 0, Math.PI * 2, 0, Math.PI * 0.62), helm, 0, HY + 0.004, HZ - 0.004, B.head); dome.scale.set(0.142, 0.134, 0.164);   // 머리(머리칼 그림)가 안 비져 나오게 넉넉히
    const rim = put(new THREE.CylinderGeometry(1, 1.07, 1, 18, 1, true), helmD, 0, HY - 0.012, HZ, B.head); rim.scale.set(0.141, 0.032, 0.163); rim.material.side = THREE.DoubleSide;   // M1 같은 아래로 살짝 벌어진 테
    for (const sx of [-1, 1]) { const st = put(new THREE.BoxGeometry(0.01, 0.13, 0.018), strap, sx * 0.096, HY - 0.085, HZ + 0.045, B.head); st.rotation.x = 0.42; st.rotation.z = sx * 0.16; }   // 턱끈
    put(new THREE.BoxGeometry(0.075, 0.018, 0.03), strap, 0, HY - 0.15, HZ + 0.082, B.head);
    // 얼굴은 모델의 눈·눈썹을 그대로 씀(덧댄 눈 그늘은 멀리서 선글라스처럼 보여 뺌)
    if (look === 1) {
      const gM = new THREE.MeshStandardMaterial({ color: "#20262a", roughness: 0.4, metalness: 0.2 }), lM = new THREE.MeshStandardMaterial({ color: "#7d9aa0", roughness: 0.15, metalness: 0.4 });
      put(new THREE.BoxGeometry(0.16, 0.042, 0.03), gM, 0, HY + 0.07, HZ + 0.122, B.head).rotation.x = -0.5;
      for (const sx of [-0.038, 0.038]) put(new THREE.BoxGeometry(0.06, 0.03, 0.012), lM, sx, HY + 0.076, HZ + 0.136, B.head).rotation.x = -0.5;
    } else if (look === 2) {   // 헬멧 둘레 천 띠(짙은 올리브)
      const cb = put(new THREE.CylinderGeometry(1, 0.985, 1, 18, 1, true), webD, 0, HY + 0.018, HZ - 0.004, B.head); cb.scale.set(0.15, 0.03, 0.172); cb.material.side = THREE.DoubleSide;
    }
    // 멜빵: 앞 두 줄(어깨 → 허리, 아래로 갈수록 살짝 모임) + 어깨 위 + 등 Y 자
    const CY = 1.325, CZ = 0.0;
    const sG = new THREE.BoxGeometry(0.042, 0.34, 0.022);
    for (const sx of [-1, 1]) {
      const f = put(sG, web, sx * 0.082, CY - 0.02, CZ + 0.138, B.chest); f.rotation.z = sx * -0.1; f.rotation.x = -0.12;
      put(new THREE.BoxGeometry(0.046, 0.026, 0.27), web, sx * 0.095, CY + 0.162, CZ - 0.005, B.chest);
      const k = put(sG, web, sx * 0.05, CY + 0.02, CZ - 0.142, B.chest); k.scale.y = 0.75; k.rotation.z = sx * 0.42; k.rotation.x = 0.1;
      put(new THREE.BoxGeometry(0.03, 0.04, 0.03), webD, sx * 0.08, CY + 0.07, CZ + 0.154, B.chest);   // 멜빵 고리
    }
    put(new THREE.BoxGeometry(0.044, 0.17, 0.022), web, 0, CY - 0.12, CZ - 0.148, B.chest);
    // 작은 배낭(등 위쪽)
    put(new THREE.BoxGeometry(0.22, 0.2, 0.095), pack, 0, CY + 0.02, CZ - 0.2, B.chest);
    put(new THREE.BoxGeometry(0.18, 0.07, 0.035), webD, 0, CY - 0.05, CZ - 0.262, B.chest);
    // 탄띠 주머니: 앞 큰 주머니 둘(뚜껑 따로) + 옆 둘 + 오른 엉덩이 수통
    if (B.waist) {
      const pG = new THREE.BoxGeometry(0.09, 0.1, 0.06), lG = new THREE.BoxGeometry(0.096, 0.03, 0.068);
      for (const sx of [-1, 1]) { put(pG, pouch, sx * 0.1, 1.15, 0.13, B.waist).rotation.y = sx * -0.35; put(lG, webD, sx * 0.1, 1.205, 0.132, B.waist).rotation.y = sx * -0.35; }
      for (const sx of [-1, 1]) put(new THREE.BoxGeometry(0.055, 0.09, 0.08), pouch, sx * 0.165, 1.15, 0.0, B.waist);
      put(new THREE.CylinderGeometry(0.045, 0.045, 0.11, 10), webD, 0.13, 1.13, -0.11, B.waist);
    }
    // 완장(윗팔, 봇 색 좁은 띠): 멀리서도 누군지 가르는 유일한 색
    const uaL = body.getObjectByName("DEF-upper_armL"), uaR = body.getObjectByName("DEF-upper_armR");   // (B.armL/R 은 굵기 바꾸는 분기에 걸려 늘 비어 있음 → 여기서 직접 찾음)
    for (const [bone, sx] of [[uaL, 1], [uaR, -1]]) if (bone) { const a = put(new THREE.CylinderGeometry(0.086, 0.083, 0.06, 14, 1, true), bandM, sx * 0.25, 1.455, -0.06, bone); a.rotation.z = Math.PI / 2; }
    let ref = null; body.traverse(o => { if (o.isSkinnedMesh && /Ranger_Body$/.test(o.name)) ref = o; });
    return (ref && skinGear(made, ref)) || mergeGear(made, new Set([helm, web, pack]));
  }
  // 렉 줄이기 2: 장비 조각 전부를 뼈 하나씩에 100% 묶인 '피부 메시' 하나로(색은 점 색). 봇당 장비 그리기 1번 + 그림자 1번
  function skinGear(made, ref) {
    const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils; if (!U) return null;
    const bones = ref.skeleton.bones, geos = [], keep = [], mm = new THREE.Matrix4(), c = new THREE.Color();
    for (const m of made) {
      const mat = m.material, bi = bones.indexOf(m.parent);
      if (mat.wireframe || bi < 0) { m.castShadow = false; keep.push(m); continue; }
      let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone();
      for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal") g.deleteAttribute(k);
      m.updateMatrix();
      g.applyMatrix4(mm.copy(ref.bindMatrixInverse).multiply(new THREE.Matrix4().copy(ref.skeleton.boneInverses[bi]).invert()).multiply(m.matrix));
      const n = g.attributes.position.count, col = new Float32Array(n * 3), si = new Uint16Array(n * 4), sw = new Float32Array(n * 4);
      c.copy(mat.color); if (mat.emissive && mat.emissiveIntensity) c.add(mat.emissive.clone().multiplyScalar(mat.emissiveIntensity)); if (mat.transparent) c.multiplyScalar(0.8);
      for (let i = 0; i < n; i++) { col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b; si[i * 4] = bi; sw[i * 4] = 1; }
      g.setAttribute("color", new THREE.BufferAttribute(col, 3)); g.setAttribute("skinIndex", new THREE.Uint16BufferAttribute(si, 4)); g.setAttribute("skinWeight", new THREE.BufferAttribute(sw, 4));
      geos.push(g);
    }
    const mg = geos.length && U.mergeGeometries(geos); if (!mg) return null;
    for (const m of made) if (!keep.includes(m)) m.parent.remove(m);
    const sm = new THREE.SkinnedMesh(mg, new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.85, metalness: 0 }));
    ref.parent.add(sm); sm.position.copy(ref.position); sm.quaternion.copy(ref.quaternion); sm.scale.copy(ref.scale); sm.updateMatrixWorld(true);
    sm.bind(ref.skeleton, ref.bindMatrix); sm.castShadow = true; sm.frustumCulled = false; sm.name = "gear";
    return [sm, ...keep];
  }
  // 렉 줄이기(12/13): 뼈에 붙인 장비 조각을 '같은 뼈 + 같은 재질'끼리 한 메시로 합침(봇당 메시 ~53 → ~20). 그림자는 큰 것(헬멧·조끼·배낭)만
  function mergeGear(made, shadowMats) {
    const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils, groups = new Map(), out = [];
    if (!U) { for (const m of made) { m.castShadow = shadowMats.has(m.material); out.push(m); } return out; }
    for (const m of made) { const k = m.parent.uuid + "|" + m.material.uuid; if (!groups.has(k)) groups.set(k, []); groups.get(k).push(m); }
    for (const list of groups.values()) {
      const bone = list[0].parent, mat = list[0].material;
      if (list.length === 1) { list[0].castShadow = shadowMats.has(mat); out.push(list[0]); continue; }
      const geos = list.map(m => { m.updateMatrix(); let g = m.geometry.index ? m.geometry.toNonIndexed() : m.geometry.clone(); for (const a of Object.keys(g.attributes)) if (a !== "position" && a !== "normal") g.deleteAttribute(a); g.morphAttributes = {}; return g.applyMatrix4(m.matrix); });
      const mg = U.mergeGeometries(geos);
      if (!mg) { for (const m of list) { m.castShadow = shadowMats.has(mat); out.push(m); } continue; }
      for (const m of list) bone.remove(m);
      const mm = new THREE.Mesh(mg, mat); mm.castShadow = shadowMats.has(mat); bone.add(mm); out.push(mm);
    }
    return out;
  }
  // 12/19 BK '점프할 때 다리를 벌리고 뛰는 게 멋이 안 남': 뛰는 동작(run)의 한 걸음 자세를 천천히 오가는 짧은 조각을 점프로 씀(다리 앞뒤로, 옆으로 안 벌림)
  function jumpAct(rig) {
    const a = rig.actions;
    if (a._jp !== undefined) return a._jp;
    a._jp = null;
    try { const run = a.run && rig.mixer && a.run.getClip(); if (run && THREE.AnimationUtils) { const fps = 30, n = Math.max(2, Math.round(run.duration * fps)), f0 = Math.round(n * JUMP_F0), f1 = Math.min(n, f0 + 3); const c = THREE.AnimationUtils.subclip(run, "isleJumpPose", f0, f1, fps); const act = rig.mixer.clipAction(c); act.setLoop(THREE.LoopPingPong, Infinity); act.timeScale = 0.25; a._jp = act; } } catch (e) {}
    return a._jp;
  }
  const JUMP_F0 = Math.min(0.9, Math.max(0, +(QS.get("jf0") || 0.05)));   // 걸음 중 어느 자세를 쓸지(시험용 ?jf0=)
  // 12/24 BK '옆·대각선으로 뉘어서 움직이는 게 부자연스러워': 앞으로 뛰는 동작 하나로 옆·뒤로 미끄러지고, 기울여 보기가 몸 전체를 널빤지처럼 눕혔음.
  // 이제 골반·다리는 가는 쪽을 보고(뒤로는 뒷걸음) 가슴·총은 겨누는 쪽을 봄. 발 구르는 빠르기는 실제 이동 속도에 맞춤. 서서 돌 때는 발이 버티다가 따라 돎. 판정·속도는 그대로(그림만)
  const GAIT_V = { walk: 1.03, run: 5.6, crouchWalk: 0.75 }, GAIT_MAX = { walk: 2.2, run: 1.5, crouchWalk: 2.3 };   // 동작 원래 속도(m/s): 발끝이 땅에 닿은 동안 뒤로 미는 빠르기를 잰 값
  const wrapA = angWrap;
  function gait(rig, f, dt, anim) {
    const g = rig.gait || (rig.gait = { foot: f.yaw, leg: 0, back: false, turn: false, x: f.x, z: f.z, vx: 0, vz: 0 });
    if (dt > 1e-4) { const vx = (f.x - g.x) / dt, vz = (f.z - g.z) / dt, k = 1 - Math.exp(-dt * 12); if (vx * vx + vz * vz < 900) { g.vx += (vx - g.vx) * k; g.vz += (vz - g.vz) * k; } }
    g.x = f.x; g.z = f.z;
    const v = Math.hypot(g.vx, g.vz), sy = Math.sin(f.yaw), cy = Math.cos(f.yaw), step = anim === "walk" || anim === "run" || anim === "crouchWalk";
    if (f.downed || f.veh >= 0) { g.leg = 0; g.foot = f.yaw; }
    else if (step && v > 0.4) {
      const a = Math.atan2(g.vz * sy - g.vx * cy, -(g.vx * sy + g.vz * cy));   // 겨누는 쪽에서 왼쪽으로 잰 가는 방향
      if (g.back ? Math.abs(a) < 1.35 : Math.abs(a) > 1.95) g.back = !g.back;
      const lim = anim === "crouchWalk" ? 0.9 : 1.15, want = Math.max(-lim, Math.min(lim, g.back ? wrapA(a + Math.PI) : a));
      g.leg += (want - g.leg) * (1 - Math.exp(-dt * 9)); g.foot = wrapA(f.yaw + g.leg); g.turn = false;
    } else if (anim === "jump") { g.leg *= Math.exp(-dt * 3); g.foot = wrapA(f.yaw + g.leg); }
    else {
      let d = wrapA(g.foot - f.yaw); if (Math.abs(d) > 0.7) g.turn = true;
      if (g.turn) { d *= Math.exp(-dt * 7); if (Math.abs(d) < 0.06) g.turn = false; }
      d = Math.max(-0.95, Math.min(0.95, d)); g.leg += (d - g.leg) * (1 - Math.exp(-dt * 14)); g.foot = wrapA(f.yaw + d);
    }
    // 보폭: 조준·조용히 걷기(3~3.6m/s)는 달리기 동작에 선 자세를 섞어 보폭을 줄임. 느린 화면처럼 떠다니거나 발이 미끄러지지 않게
    const A = rig.actions; if (!A || !A.idle || !A.idle.setEffectiveWeight) return;
    if (anim === "idle") { A.idle.weight = 1; g.mix = 1; return; }
    const lack = anim === "run" ? Math.max(0, Math.min(1, (5.2 - v) / 2.2)) : 0, mw = lack * 0.45;
    g.mix = (g.mix === undefined ? 1 : g.mix) + (mw - (g.mix === undefined ? 1 : g.mix)) * (1 - Math.exp(-dt * 14)); if (g.mix < 0.01 && !mw) g.mix = 0;
    A.idle.enabled = g.mix > 0; A.idle.stopFading(); A.idle.setEffectiveWeight(g.mix);
    const act = step && A[anim]; if (act && act.setEffectiveTimeScale) act.setEffectiveTimeScale((g.back ? -1 : 1) * Math.max(0.55, Math.min(GAIT_MAX[anim], v / (GAIT_V[anim] / (1 + mw)))));
  }
  function playAnim(fv, name) {
    const a = fv.rig.actions; if (!a || fv.anim === name || !a[name]) return;
    if (name === "jump") { const j = jumpAct(fv.rig); if (j) { const prev = a[fv.anim]; j.reset().fadeIn(0.12).play(); if (prev && prev !== j) prev.fadeOut(0.12); fv.anim = name; fv._jpOn = true; return; } }
    if (fv._jpOn && a._jp) { a._jp.fadeOut(0.18); fv._jpOn = false; }
    const prev = a[fv.anim];
    a[name].reset().fadeIn(0.18).play();
    if (prev && prev !== a[name]) prev.fadeOut(0.18);
    fv.anim = name;
  }

  // ───────── 물건 ─────────
  // 소금장터 바닥 그림은 계산 땅(TOWN.G)보다 조금 높거나 낮음(island-town.js buildGround: 보도 +6 · 마당·골목 +7.5 · 주차장·작은 광장 +8.5 · 찻길 -4cm) → 물건·그늘·등급 빛을 그만큼 옮겨 바닥 그림에 잠기거나 뜨지 않게
  function paveLift(p) {
    const w = st && st.world, T = w && w.town; if (!T || p.room != null || Math.abs(p.y - S.TOWN.G) > 0.12) return 0;
    const at = r => p.x > r[0] && p.x < r[1] && p.z > r[2] && p.z < r[3];
    return (T.lots || []).some(l => at(l.r)) ? 0.085 : T.yards.some(y => at(y.r)) || T.al.some(a => at(a.r)) ? 0.075 : T.blocks.some(at) ? 0.06 : at(T.square) || at(T.quay) ? 0 : T.streets.some(at) ? -0.04 : 0;
  }
  function addPickupVis(p) {
    if (pickupVis.has(p.id) || p.taken) return;
    const m = vis.pickupMesh(p); m.position.y += paveLift(p);
    try { restylePickup(m, p); } catch (e) { console.warn(e); }
    const u = m.userData;
    // r3(비평 '빛기둥이 천장을 뚫음'): 방 안 물건은 빛기둥을 천장 아래까지만(모든 지도, 그림만)
    if (u.beam) { const ri = S.roomAt(st.world, p.x, p.z, 0.05); if (ri >= 0) { const r = st.world.rooms[ri], ceil = r.up && p.y > r.ceil - 0.3 ? r.up.ceil : r.ceil; if (p.y < ceil) u.beam.scale.y = Math.max(0.3, Math.min(u.beam.scale.y, ceil - 0.2 - p.y - u.beam.position.y)); } }   // 12/16 비평 r4: 천장 − 0.2m 까지
    // 12/16 비평 r4 '2층 계단 위 빛기둥 둘(흰·파랑)이 겹침': 1m 안에 빛기둥이 이미 있으면(총 옆 탄약 등) 하나만 — 먼저 놓인 것이 주워지면 되살림
    if (u.beam) { u.beamY = u.beam.scale.y; pickupVis.forEach((o, id) => { const v = o.userData; if (!u.beamOff && v.beam && !v.beamOff && Math.hypot(o.position.x - p.x, o.position.z - p.z) < 1.0 && Math.abs(o.position.y - p.y) < 0.6) { u.beamOff = id; u.beam.scale.y = 0.0001; } }); }
    // 12/21: 물건 모양은 종류별 본을 복사(본을 만들 때 재질마다 이미 합침) — 물건마다 합치기·기하 만들기 없음
    u.ico = p.bench ? -1 : ICO_KEYS.indexOf(p.kind === "weapon" ? p.w : p.kind);   // 12/22: 종류 그림 딱지 칸(없으면 -1 = 안 띄움)
    scene.add(m);
    pickupVis.set(p.id, m);
  }
  // 줍는 물건(12/21 BK '혼자 할 때 곳곳의 물건 사실감·품질'): 떠서 도는 장난감 → 땅에 실제 크기로 놓인 물건.
  //  종류마다 본(template)을 처음 한 번만 만들고 그 뒤로는 복사(기하·재질 공유, 물건마다 새 기하 없음). 총 말고는 재질 두 벌(무광 = 천·나무·종이, 금속)을
  //  꼭짓점 색으로 칠해 물건 하나 = 그리기 2번. 상표·실제 총 이름·글자 없음(색 띠·민무늬 딱지만)
  const PICK_LEN = { pistol: 0.32, smg: 0.55, rifle: 0.95, carbine: 0.85, shotgun: 0.95, sniper: 1.25, revolver: 0.37, battle: 1.0, marksman: 1.1, lmg: 1.05, autopistol: 0.4, twin: 0.55, bow: 0.66, oar: 1.45 };
  let pickGeo = null, PK = null; const PICK_TPL = new Map();
  function pickKit() {
    if (PK) return PK;
    // 결 무늬 128²(회색): 성긴 천 짜임 + 섬유 + 얼룩 — 무광 재질 하나가 천·나무·종이 모두에 깔림(색은 꼭짓점 색)
    const N = 128, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), im = g.createImageData(N, N);
    let sd = 424243; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const blot = new Float32Array(N * N); for (let k = 0; k < 18; k++) { const bx = rnd() * N, by = rnd() * N, br = 6 + rnd() * 18, bv = (rnd() - 0.5) * 0.16; for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) { let dx = Math.abs(x - bx), dy = Math.abs(y - by); dx = Math.min(dx, N - dx); dy = Math.min(dy, N - dy); const q = (dx * dx + dy * dy) / (br * br); if (q < 1) blot[y * N + x] += bv * (1 - q); } }
    const fib = new Float32Array(N); for (let x = 0; x < N; x++) fib[x] = (rnd() - 0.5) * 0.1;
    for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
      const weave = (((x >> 1) + (y >> 1)) & 1) ? 0.045 : -0.045;
      const v = Math.max(0, Math.min(1, 0.86 + weave + fib[x] * 0.8 + (rnd() - 0.5) * 0.1 + blot[y * N + x])), o = (y * N + x) * 4;
      im.data[o] = im.data[o + 1] = im.data[o + 2] = Math.round(v * 255); im.data[o + 3] = 255;
    }
    g.putImageData(im, 0, 0);
    const tex = new THREE.CanvasTexture(c); tex.wrapS = tex.wrapT = THREE.RepeatWrapping; tex.colorSpace = THREE.SRGBColorSpace;
    const matte = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, map: tex, roughness: 0.9, metalness: 0.02 });
    const metal = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, roughness: 0.42, metalness: 0.65 });
    if (envMap) { matte.envMap = metal.envMap = envMap; matte.envMapIntensity = 0.3; metal.envMapIntensity = 0.8; }
    PK = { matte, metal };
    return PK;
  }
  // 상자·원통·고리를 모아 재질별로 하나로 합침. 바닥에 닿는 쪽을 살짝 어둡게(접지 그늘 느낌), 조각마다 색을 조금씩 달리(새 것 같지 않게)
  function pickBuilder(seed) {
    const parts = { matte: [], metal: [] }, col = new THREE.Color();
    let sd = seed * 7919 + 17; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const put = (geo, c, x, y, z, rx = 0, ry = 0, rz = 0, kind = "matte", jit = 0.06, grad = 1) => {
      const P0 = geo.attributes.position, n = P0.count, gy = new Float32Array(n);   // 12/22 grad < 1: 아래로 갈수록 어둡게(조각 안에서 명암 — 단색 면으로 안 보이게)
      if (grad !== 1) { let lo = 1e9, hi = -1e9; for (let i = 0; i < n; i++) { lo = Math.min(lo, P0.getY(i)); hi = Math.max(hi, P0.getY(i)); } for (let i = 0; i < n; i++) gy[i] = (P0.getY(i) - lo) / Math.max(1e-6, hi - lo); }
      geo.rotateX(rx); geo.rotateY(ry); geo.rotateZ(rz); geo.translate(x, y, z);
      col.set(c); const k = 1 + (rnd() - 0.5) * jit * 2, arr = new Float32Array(n * 3);
      for (let i = 0; i < n; i++) { const f = grad === 1 ? k : k * (grad + (1 - grad) * gy[i]); arr[i * 3] = col.r * f; arr[i * 3 + 1] = col.g * f; arr[i * 3 + 2] = col.b * f; }
      geo.setAttribute("color", new THREE.BufferAttribute(arr, 3)); parts[kind].push(geo); return geo;
    };
    const B = { box: (w, h, d, c, x, y, z, rx, ry, rz, kind, jit, grad) => put(new THREE.BoxGeometry(w, h, d), c, x, y, z, rx, ry, rz, kind, jit, grad),
      cyl: (r, h, c, x, y, z, rx, ry, rz, kind, seg = 12, r2) => put(new THREE.CylinderGeometry(r, r2 == null ? r : r2, h, seg), c, x, y, z, rx, ry, rz, kind),
      tor: (R, r, arc, c, x, y, z, rx, ry, rz, kind) => put(new THREE.TorusGeometry(R, r, 5, 10, arc), c, x, y, z, rx, ry, rz, kind),
      rnd,
      done() {
        const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils, P = pickKit(), grp = new THREE.Group();
        for (const kind of ["matte", "metal"]) {
          const L = parts[kind]; if (!L.length) continue;
          const geo = L.length > 1 && U ? U.mergeGeometries(L, false) : L[0];
          const pos = geo.attributes.position, cl = geo.attributes.color;
          for (let i = 0; i < pos.count; i++) { const f = 0.62 + 0.38 * Math.min(1, Math.max(0, pos.getY(i) / 0.07)); cl.setXYZ(i, cl.getX(i) * f, cl.getY(i) * f, cl.getZ(i) * f); }
          const m = new THREE.Mesh(geo, P[kind]); m.castShadow = true; m.receiveShadow = true; grp.add(m);
        }
        return grp;
      } };
    return B;
  }
  // 종류별 본(실제 크기, m). 바닥 = y 0
  function buildPickTpl(key, p) {
    if (key === "frag" || key === "smoke" || key === "flash") {
      const g = new THREE.Group();
      if (key === "frag") { for (const s2 of [-1, 1]) { const m2 = nadeModel("frag", 1.45); m2.rotation.set(0, s2 * 0.5 + 0.3, Math.PI / 2); m2.position.set(s2 * 0.06, 0, s2 * 0.045); g.add(m2); } }
      else { const m2 = nadeModel(key, 1.45); m2.rotation.set(0, 0.5, Math.PI / 2); g.add(m2); }
      try { window.ISLE_WORLD.mergeByMat(g); } catch (e) {}   // 조각을 재질마다 하나로(그리기 호출 줄이기)
      return g;
    }
    if (key.startsWith("w:")) {
      const w = key.slice(2), def = S.WEAPONS[w], len = PICK_LEN[w] || 0.8;
      const gm = window.GAME_ASSETS.cloneGunModel(def.model, len); if (!gm) return new THREE.Group();
      const hold = new THREE.Group();
      gm.obj.position.set(-(gm.box.min.x + gm.box.max.x) / 2, -(gm.box.min.y + gm.box.max.y) / 2, -(gm.box.min.z + gm.box.max.z) / 2);
      hold.add(gm.obj); styleGun(hold, w, gm);
      const bx = new THREE.Box3().setFromObject(hold), sz = bx.getSize(new THREE.Vector3());
      const side = new THREE.Group(); side.add(hold);
      if (sz.y > sz.z && sz.y > sz.x) hold.rotation.x = Math.PI / 2; else if (sz.x > sz.z) hold.rotation.y = Math.PI / 2;
      side.rotation.z = Math.PI / 2 - 0.08;   // 옆으로 눕힘(옆모습이 위로) — 손잡이·탄창 때문에 살짝 기움
      const g = new THREE.Group(); g.add(side); g.scale.setScalar(w === "bow" || w === "oar" ? 1 : HANDGUN[w] ? 1.5 : 1.3);   // 12/22 재채점: 3m 에서도 어두운 덩어리 → 조금 키움(권총류 1.5배, 긴 총 1.3배. 예전 1.1배)
      try { window.ISLE_WORLD.mergeByMat(g); } catch (e) {}
      return g;
    }
    const B = pickBuilder(key.length * 31 + key.charCodeAt(0));
    if (key === "vest") {
      // 판 조끼를 앞면이 위로 오게 바닥에 펼쳐 놓음: 뒤판(살짝 밀림) + 앞판 + 탄창 주머니 셋 + 가로 끈 줄 + 어깨끈 + 옆 날개(벌어짐) + 끌개 고리
      const O = "#59613f", O2 = "#4a5236", W = "#3b4130";
      B.box(0.31, 0.04, 0.37, O2, 0.012, 0.02, -0.02, 0, 0.04);
      B.box(0.30, 0.05, 0.36, O, 0, 0.055, 0.0);
      for (let i = 0; i < 3; i++) { B.box(0.076, 0.055, 0.11, O, -0.09 + i * 0.09, 0.105, 0.1); B.box(0.08, 0.012, 0.045, O2, -0.09 + i * 0.09, 0.136, 0.07); }
      for (let i = 0; i < 4; i++) B.box(0.27, 0.006, 0.016, W, 0, 0.083, -0.12 + i * 0.04, 0, 0, 0, "matte", 0.02);
      for (const s of [-1, 1]) { B.box(0.05, 0.016, 0.15, W, s * 0.1, 0.04, -0.24, -0.05); B.box(0.14, 0.014, 0.17, O2, s * 0.21, 0.012, 0.03, 0, s * 0.25); B.box(0.04, 0.02, 0.03, "#2a2d26", s * 0.24, 0.022, 0.08, 0, s * 0.25, 0, "metal"); }
      B.tor(0.035, 0.008, Math.PI, W, 0, 0.085, -0.17, -Math.PI / 2 + 0.3, 0, 0);
    } else if (key === "bandage") {
      // 구급 주머니(올리브 천, 덮개·띠·고리) + 흰 붕대 두루마리 둘(하나는 조금 풀림). 붉은 십자 없음 — 덮개에 청록 띠
      const O = "#5c6343", O2 = "#4d5438";
      B.box(0.24, 0.09, 0.16, O, 0, 0.045, 0); B.box(0.246, 0.016, 0.12, O2, 0, 0.096, 0.022); B.box(0.246, 0.05, 0.014, O2, 0, 0.07, 0.084);
      B.box(0.036, 0.096, 0.168, "#3a3f2e", 0.05, 0.048, 0, 0, 0, 0, "matte", 0.02); B.box(0.04, 0.014, 0.018, "#2c2f2a", 0.05, 0.092, 0.088, 0, 0, 0, "metal");
      B.box(0.11, 0.004, 0.07, "#3fae8c", -0.06, 0.106, 0.02, 0, 0, 0, "matte", 0.01); B.box(0.2, 0.012, 0.012, "#3a3f2e", 0, 0.004, -0.086);
      B.cyl(0.04, 0.09, "#efeadc", 0.2, 0.04, -0.03, 0, 0.3, Math.PI / 2); B.cyl(0.014, 0.092, "#d8d2c2", 0.2, 0.04, -0.03, 0, 0.3, Math.PI / 2, "matte", 8);
      B.cyl(0.034, 0.09, "#f2eee4", 0.17, 0.034, 0.1, 0, -0.5, Math.PI / 2); B.box(0.08, 0.002, 0.2, "#ece7da", 0.22, 0.001, 0.21, 0, -0.5, 0);
    } else if (key === "a:heavy") {
      // 나무 탄약 상자: 판자 셋(틈) + 위 띠 나무 둘 + 끝 받침 + 밧줄 손잡이 + 탄 종류 색 페인트 띠 + 민무늬 딱지
      const Wd = "#8a6a46", Wd2 = "#6f5338", col = AMMO_COL_UI.heavy;
      for (let i = 0; i < 3; i++) B.box(0.48, 0.062, 0.296, i === 1 ? "#93724c" : Wd, 0, 0.034 + i * 0.066, 0, 0, 0, 0, "matte", 0.08, 0.74);
      // 12/22 '납작한 상자로 읽힘': 널마다 아래가 어두운 명암 + 모서리 쇠 띠 넷 + 닳아 밝은 위 모서리 + 스텐실 같은 민무늬 표시(동그라미·막대, 글자 없음) + 뚜껑 이음
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.014, 0.2, 0.014, "#2f3130", sx * 0.236, 0.1, sz * 0.144, 0, 0, 0, "metal", 0.03, 0.7);
      for (const sz of [-1, 1]) B.box(0.44, 0.004, 0.012, "#bda274", 0, 0.2, sz * 0.141, 0, 0, 0, "matte", 0.03);
      B.box(0.3, 0.003, 0.004, "#3a2c1c", 0, 0.2, 0.0, 0, 0, 0, "matte", 0.01);
      B.cyl(0.032, 0.003, "#2c2a24", -0.095, 0.2005, -0.075, 0, 0, 0, "matte", 8); B.cyl(0.018, 0.004, "#8a6a46", -0.095, 0.2008, -0.075, 0, 0, 0, "matte", 8);
      for (let i = 0; i < 3; i++) B.box(0.012, 0.003, 0.05, "#2c2a24", -0.125 + i * 0.03, 0.2005, 0.07, 0, 0, 0, "matte", 0.01);
      B.box(0.08, 0.003, 0.01, "#2c2a24", 0.1, 0.2005, 0.075, 0, 0, 0, "matte", 0.01);
      for (let i = 0; i < 3; i++) B.box(0.014, 0.05, 0.003, "#2c2a24", 0.07 + i * 0.03, 0.105, 0.149, 0, 0, 0, "matte", 0.01);
      for (const s of [-1, 1]) { B.box(0.035, 0.012, 0.3, Wd2, s * 0.17, 0.206, 0); B.box(0.03, 0.2, 0.31, Wd2, s * 0.25, 0.1, 0); B.tor(0.035, 0.007, Math.PI, "#b49a6a", s * 0.268, 0.13, 0, 0, Math.PI / 2, 0); }
      B.box(0.06, 0.004, 0.3, col, 0, 0.202, 0, 0, 0, 0, "matte", 0.02); B.box(0.12, 0.07, 0.003, "#d9cfb4", -0.07, 0.12, 0.149, 0, 0, 0, "matte", 0.02);
      B.box(0.02, 0.03, 0.012, "#3a3c3a", 0.1, 0.17, 0.152, 0, 0, 0, "metal"); B.box(0.02, 0.03, 0.012, "#3a3c3a", -0.1, 0.17, 0.152, 0, 0, 0, "metal");
    } else if (key === "a:arrow") {
      // 화살통: 옻칠한 대나무 통(마디·쇠테·끈)을 눕히고 화살 다섯이 삐져나옴 + 옆에 한 대
      const L1 = "#5b3524", L2 = "#7a4c33", TH = "#b99b62";
      B.cyl(0.05, 0.46, L1, -0.06, 0.052, 0, 0, 0, Math.PI / 2, "matte", 16, 0.044); for (const x of [-0.27, -0.12, 0.05, 0.16]) B.cyl(0.0535, 0.018, x === -0.27 || x === 0.16 ? "#8d8468" : L2, x, 0.052, 0, 0, 0, Math.PI / 2, x === -0.27 || x === 0.16 ? "metal" : "matte", 16);
      B.cyl(0.046, 0.004, "#140d09", 0.172, 0.052, 0, 0, 0, Math.PI / 2, "matte", 14);
      const arw = (x, y, z, ry, rz, l) => { const c = Math.cos(ry) * Math.cos(rz), sy = Math.sin(rz), cz = -Math.sin(ry) * Math.cos(rz); B.cyl(0.0052, l, "#c4a468", x + c * l / 2, y + sy * l / 2, z + cz * l / 2, 0, ry, Math.PI / 2 + rz, "matte", 6); for (const [t, cc] of [[0.028, "#ece4d2"], [0.055, "#5a3a22"], [0.082, "#ece4d2"]]) { B.box(0.027, 0.036, 0.0016, cc, x + c * (l - t), y + sy * (l - t), z + cz * (l - t), 0, ry, rz); B.box(0.027, 0.0016, 0.036, cc, x + c * (l - t), y + sy * (l - t), z + cz * (l - t), 0, ry, rz); } };
      for (const [y, z, ry, rz, l] of [[0.05, 0.018, -0.09, 0.03, 0.27], [0.07, -0.012, 0.06, 0.09, 0.25], [0.035, -0.02, 0.13, -0.05, 0.24], [0.075, 0.016, -0.02, 0.13, 0.22], [0.045, 0.0, 0.03, 0.0, 0.28]]) arw(0.13, y, z, ry, rz, l);
      arw(-0.32, 0.012, 0.13, 0.16, 0, 0.66); B.cyl(0.011, 0.045, "#9a9c98", -0.345, 0.012, 0.134, 0, 0.16, -Math.PI / 2, "metal", 6, 0.001);
      for (let i = 0; i < 4; i++) B.box(0.09, 0.006, 0.02, TH, -0.2 + i * 0.075, 0.006 + (i % 2) * 0.004, -0.09 - (i % 2) * 0.025, 0, i % 2 ? 0.5 : -0.4, 0);
    } else if (key === "a:shell") {
      // 종이 탄 상자 둘(하나 비스듬히 겹침) + 굴러 나온 탄 셋(붉은 몸 + 놋쇠 밑)
      const K = "#b48d5e", col = AMMO_COL_UI.shell;
      const box2 = (x, y, z, ry) => { B.box(0.16, 0.085, 0.11, K, x, y + 0.0425, z, 0, ry, 0, "matte", 0.06, 0.78); B.box(0.164, 0.004, 0.006, "#7a5c3a", x, y + 0.086, z, 0, ry, 0, "matte", 0.02); B.box(0.162, 0.02, 0.112, col, x, y + 0.06, z, 0, ry, 0, "matte", 0.02); B.box(0.07, 0.04, 0.002, "#efe6d0", x + Math.cos(ry) * 0.0 + Math.sin(ry) * 0.056, y + 0.032, z + Math.cos(ry) * 0.056, 0, ry, 0, "matte", 0.01); };
      box2(0, 0, 0, 0.1); box2(0.03, 0.085, -0.005, -0.35);
      for (let i = 0; i < 3; i++) { const x = 0.13 + i * 0.03, z = 0.05 - i * 0.045, ry = 0.6 + i * 0.9; B.cyl(0.0105, 0.055, col, x, 0.0105, z, 0, ry, Math.PI / 2, "matte", 10); B.cyl(0.0115, 0.012, "#c9a24a", x + Math.cos(ry) * 0.033, 0.0115, z - Math.sin(ry) * 0.033, 0, ry, Math.PI / 2, "metal", 10); }
    } else {
      // 작은 금속 탄약 통(올리브 도장): 몸통 + 뚜껑 + 접힌 손잡이 + 걸쇠 + 탄 종류 색 띠 + 민무늬 딱지. 하나 더 옆에 눕힘
      const O = "#4f5a3c", D = "#353c2a", col = AMMO_COL_UI.light, h = 0.17;
      B.box(0.28, h, 0.1, O, 0, h / 2, 0, 0, 0, 0, "metal", 0.04, 0.7); B.box(0.29, 0.025, 0.11, D, 0, h + 0.012, 0, 0, 0, 0, "metal");
      // 12/22 '납작한 상자로 읽힘': 몸통 명암 + 옆면 눌러 찍은 판(양쪽) + 칠이 벗겨져 밝은 모서리 넷·뚜껑 테 + 스텐실 같은 민무늬 표시(막대, 글자 없음) + 경첩
      const Wn = "#8f977c", St = "#d6cc94";
      for (const sz of [-1, 1]) B.box(0.2, 0.085, 0.004, "#5b6746", 0.01, 0.062, sz * 0.051, 0, 0, 0, "metal", 0.03, 0.8);
      for (const sx of [-1, 1]) for (const sz of [-1, 1]) B.box(0.007, h, 0.007, Wn, sx * 0.1385, h / 2, sz * 0.0485, 0, 0, 0, "metal", 0.03, 0.75);
      for (const sz of [-1, 1]) B.box(0.286, 0.004, 0.006, Wn, 0, h + 0.0245, sz * 0.053, 0, 0, 0, "metal", 0.03);
      for (let i = 0; i < 3; i++) B.box(0.01, 0.036, 0.002, St, 0.045 + i * 0.02, 0.066, 0.0535, 0, 0, 0, "matte", 0.01);
      for (let i = 0; i < 3; i++) B.box(0.01, 0.002, 0.03, St, -0.115 + i * 0.02, h + 0.0255, 0.0, 0, 0, 0, "matte", 0.01);
      B.box(0.016, 0.03, 0.06, D, -0.146, h - 0.005, 0, 0, 0, 0, "metal");
      B.box(0.12, 0.01, 0.022, D, 0, h + 0.03, 0, 0, 0, 0, "metal"); for (const x of [-0.06, 0.06]) B.box(0.012, 0.02, 0.022, D, x, h + 0.02, 0, 0, 0, 0, "metal");
      B.box(0.02, 0.06, 0.05, D, 0.146, h - 0.02, 0, 0, 0, 0, "metal"); B.box(0.282, 0.022, 0.102, col, 0, h - 0.045, 0, 0, 0, 0, "matte", 0.02);
      B.box(0.08, 0.045, 0.003, "#d9cfb4", -0.05, 0.075, 0.051, 0, 0, 0, "matte", 0.02);
      // 옆에 하나 더 눕힘(뚜껑이 옆을 봄)
      B.box(0.28, 0.1, h, O, 0.02, 0.05, 0.17, 0, 0, 0, "metal", 0.04, 0.72); B.box(0.29, 0.11, 0.025, D, 0.02, 0.055, 0.17 + h / 2 + 0.012, 0, 0, 0, "metal");
      B.box(0.2, 0.004, 0.085, "#5b6746", 0.03, 0.101, 0.155, 0, 0, 0, "metal", 0.03);
      for (let i = 0; i < 3; i++) B.box(0.01, 0.002, 0.036, St, 0.065 + i * 0.02, 0.1035, 0.15, 0, 0, 0, "matte", 0.01);
      for (const sx of [-1, 1]) B.box(0.007, 0.006, h, Wn, 0.02 + sx * 0.1385, 0.099, 0.17, 0, 0, 0, "metal", 0.03);
      B.box(0.282, 0.102, 0.022, col, 0.02, 0.05, 0.17 + h / 2 - 0.045, 0, 0, 0, "matte", 0.02);
    }
    return B.done();
  }
  const AMMO_COL_UI = { light: "#d9a843", heavy: "#4f8fc4", shell: "#c44f3a" };
  function pickKey(p) { return p.kind === "weapon" ? "w:" + p.w : p.kind === "ammo" ? "a:" + (p.ammo === "heavy" || p.ammo === "shell" || p.ammo === "arrow" ? p.ammo : "light") : p.kind === "vest" || p.kind === "bandage" || p.kind === "frag" || p.kind === "smoke" || p.kind === "flash" ? p.kind : "a:light"; }
  const PICK_FOOT = { vest: [0.62, 0.6], bandage: [0.6, 0.5], frag: [0.32, 0.32], smoke: [0.3, 0.26], flash: [0.28, 0.22], "a:arrow": [0.62, 0.36], "a:heavy": [0.75, 0.55], "a:shell": [0.45, 0.4], "a:light": [0.5, 0.32] };
  const PICK_UP = { frag: 1.2, smoke: 1.3, flash: 1.35, "a:shell": 1.25, "a:light": 1.15, bandage: 1.15 };
  function restylePickup(m, p) {
    const u = m.userData; if (!u || !u.item) return;
    if (!pickGeo) {
      // 12/21: 가는 빛기둥. 12/23: 가장자리가 칼로 자른 듯한 막대로 보여 세 겹(가운데 진하고 바깥 옅음)으로 부드럽게. 한 도형이라 그리기 호출 그대로
      const b = window.THREE_EXT.BufferGeometryUtils.mergeGeometries([[0.012, 0.02, 0.5], [0.028, 0.045, 0.3], [0.048, 0.08, 0.17]].map(([r1, r0, k]) => { const g = new THREE.CylinderGeometry(r1, r0, 1, 8, 1, true); g.setAttribute("color", new THREE.BufferAttribute(new Float32Array(g.attributes.position.count * 3).fill(k), 3)); return g; })); b.translate(0, 0.5, 0);
      const fade = new THREE.CanvasTexture((() => { const c = document.createElement("canvas"); c.width = 4; c.height = 64; const g = c.getContext("2d"); const gr = g.createLinearGradient(0, 64, 0, 0); gr.addColorStop(0, "rgba(255,255,255,1)"); gr.addColorStop(0.3, "rgba(255,255,255,.45)"); gr.addColorStop(1, "rgba(255,255,255,0)"); g.fillStyle = gr; g.fillRect(0, 0, 4, 64); return c; })());
      pickGeo = { beam: b, fade };
    }
    if (u.beam) {
      const col = u.beam.material.color.clone();
      u.beam.geometry = pickGeo.beam;
      u.beam.material = new THREE.MeshBasicMaterial({ color: col, vertexColors: true, map: pickGeo.fade, transparent: true, opacity: 0.3, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true });
    }
    const it = u.item, key = pickKey(p);
    it.clear();
    let T = PICK_TPL.get(key);
    if (!T) {
      T = buildPickTpl(key, p);
      const up = PICK_UP[key] || 1; if (up !== 1) T.scale.multiplyScalar(up);   // 작은 물건은 조금 키움(멀리서도 알아보게, 실제 크기의 1.2~1.3배)
      T.updateMatrixWorld(true); const bx = new THREE.Box3().setFromObject(T);
      if (!bx.isEmpty()) { T.position.y -= bx.min.y - 0.004; T.position.x -= (bx.min.x + bx.max.x) / 2; T.position.z -= (bx.min.z + bx.max.z) / 2; }   // 바닥에 닿게, 가운데 맞춤
      T.updateMatrixWorld(true); const b2 = new THREE.Box3().setFromObject(T), sz = b2.getSize(new THREE.Vector3());
      T.userData.foot = PICK_FOOT[key] ? PICK_FOOT[key].map(v => v * up) : [sz.x * 1.25 + 0.12, sz.z * 1.25 + 0.12];
      PICK_TPL.set(key, T);
    }
    it.add(T.clone(true)); u._tpl = true;
    const ft = T.userData.foot; if (u.ped) u.ped.scale.set(ft[0], 1, ft[1]);
    // 놓인 방향(물건마다 다르게, 같은 물건은 늘 같게) + 땅 기울기(방·건물 바닥은 평평)
    const yawQ = new THREE.Quaternion().setFromAxisAngle(new THREE.Vector3(0, 1, 0), p.bench ? p.yaw + (HANDGUN[p.w] ? 0.5 : 1.05) : (p.id * 2.39996) % 6.2832);
    let q = yawQ;
    try {
      const w = st && st.world, h0 = w && S.heightAt(w, p.x, p.z);
      if (w && p.room == null && Math.abs(h0 - p.y) < 0.12) {
        const e = 0.3, hx = (S.heightAt(w, p.x + e, p.z) - S.heightAt(w, p.x - e, p.z)) / (2 * e), hz = (S.heightAt(w, p.x, p.z + e) - S.heightAt(w, p.x, p.z - e)) / (2 * e);
        const n = new THREE.Vector3(-hx, 1, -hz).normalize(), up = new THREE.Vector3(0, 1, 0), ang = Math.acos(Math.min(1, n.y));
        if (ang > 0.01) { if (ang > 0.4) n.lerpVectors(up, n, 0.4 / ang).normalize(); q = new THREE.Quaternion().setFromUnitVectors(up, n).multiply(yawQ); }
      }
    } catch (e) {}
    it.quaternion.copy(q); it.position.y = p.bench ? 0 : 0.055;   // 12/27 얇은 총이 바닥 빛 원(0.055)에 잠겨 두세 토막으로 보이던 것: 그늘·빛 판 바로 위에 얹음
    if (u.ped) u.ped.quaternion.copy(q);
    if (p.bench) { u.bench = 1; it.scale.setScalar(0.8); u.beam.material.opacity = 0; u.beam.visible = false; if (u.ring) u.ring.visible = false; u.ped.visible = false; }   // 사격장 탁자 위 총: 빛기둥·딱지 없이 그대로
    if (u.ring) u.ring.quaternion.copy(q);
  }
  function removePickupVis(p) { const m = pickupVis.get(p.id); if (m) { scene.remove(m); pickupVis.delete(p.id); let back = false; pickupVis.forEach(o => { const v = o.userData; if (!back && v.beamOff === p.id) { v.beamOff = 0; v.beam.scale.y = v.beamY; back = true; } }); } }

  // ───────── 손에 든 총(1인칭) ─────────
  let shotsFired = 0, frozen = false, vmFlashFresh = false, punchT = 0;
  let vm = null, vmId = null, vmMuzzle = null, vmFlash = null, vmFlashT = 0, equipT = 0, animDt = 0, reloadAnim = 0, reloadDur = 1;
  const vmSpring = { z: 0, vz: 0, rx: 0, vrx: 0, ry: 0, vry: 0, rz: 0, vrz: 0, y: 0, vy: 0, x: 0, vx: 0 };
  // 12/15 손맛(BK '손맛 5점 → 7점'): 총 종류마다 다른 1인칭 반동 느낌 — 그림·소리만(총알 방향·퍼짐·조준 반동 수치는 그대로라 기기·방 모두 공평)
  // k = 되돌아오는 빠르기(크면 '탁' 짧게, 작으면 묵직하게 천천히), up = 총이 위로 튐, side = 좌우 떨림, fov = 시야 순간 넓힘(도), shake = 화면 흔들림 배율,
  // fk = 불꽃 그림 줄(0 소총·1 권총·2 샷건·3 저격총), fr = 불꽃 반지름(화면 높이에 대한 비율), fd = 불꽃 시간 배율, li = 순간 빛 세기, smoke = 총구 연기 한 줌
  const FEEL = {
    pistol:   { k: 1.5, up: 0.022, side: 0.004, fov: 0.7, shake: 0.9, fk: 1, fr: 0.085, fd: 1, li: 8, smoke: 0, roll: 0.05, flip: 0.1, back: 0.8 },
    revolver: { k: 1.05, up: 0.05, side: 0.006, fov: 1.6, shake: 1.3, fk: 1, fr: 0.115, fd: 1.3, li: 13, smoke: 1, roll: 0.085, flip: 0.2, back: 1 },
    smg:      { k: 1.7, up: 0.006, side: 0.007, fov: 0.25, shake: 0.7, fk: 0, fr: 0.105, fd: 1.1, li: 7, smoke: 0, roll: 0.022, flip: 0.015, back: 0.7 },
    rifle:    { k: 1.0, up: 0.012, side: 0.005, fov: 0.55, shake: 1, fk: 0, fr: 0.15, fd: 1.5, li: 11, smoke: 0, roll: 0.035, flip: 0.04, back: 1 },
    carbine:  { k: 1.15, up: 0.009, side: 0.004, fov: 0.45, shake: 0.9, fk: 0, fr: 0.135, fd: 1.45, li: 10, smoke: 0, roll: 0.03, flip: 0.03, back: 0.9 },
    battle:   { k: 0.9, up: 0.018, side: 0.006, fov: 0.75, shake: 1.15, fk: 0, fr: 0.165, fd: 1.5, li: 12, smoke: 0, roll: 0.045, flip: 0.06, back: 1.15 },
    shotgun:  { k: 0.72, up: 0.045, side: 0.01, fov: 2.4, shake: 1.6, fk: 2, fr: 0.128, fd: 1.4, li: 15, smoke: 2, roll: 0.1, flip: 0.13, back: 1.55 },
    sniper:   { k: 0.62, up: 0.05, side: 0.006, fov: 2.6, shake: 1.5, fk: 3, fr: 0.155, fd: 1.4, li: 14, smoke: 1, roll: 0.06, flip: 0.1, back: 1.6 },
  };
  Object.assign(FEEL, {   // 12/26 새 총 넷
    marksman: { k: 0.85, up: 0.028, side: 0.005, fov: 1.2, shake: 1.25, fk: 0, fr: 0.15, fd: 1.35, li: 12, smoke: 1, roll: 0.05, flip: 0.085, back: 1.3 },
    lmg:      { k: 1.0, up: 0.01, side: 0.008, fov: 0.5, shake: 1.05, fk: 0, fr: 0.16, fd: 1.45, li: 12, smoke: 0, roll: 0.028, flip: 0.03, back: 0.95 },
    autopistol: { k: 1.75, up: 0.009, side: 0.006, fov: 0.3, shake: 0.7, fk: 1, fr: 0.08, fd: 1, li: 7, smoke: 0, roll: 0.028, flip: 0.035, back: 0.6 },
    twin:     { k: 0.8, up: 0.055, side: 0.01, fov: 2.4, shake: 1.6, fk: 2, fr: 0.13, fd: 1.4, li: 15, smoke: 2, roll: 0.09, flip: 0.24, back: 1.2 },
  });
  Object.assign(FEEL, { bow: { k: 1.1, up: 0.008, side: 0.004, fov: 0.5, shake: 0.35, fk: 0, fr: 0, fd: 1, li: 0, smoke: 0, roll: 0.02, flip: 0.02, back: 0.3 }, oar: { k: 1, up: 0, side: 0, fov: 0.6, shake: 0.8, fk: 0, fr: 0, fd: 1, li: 0, smoke: 0, roll: 0, flip: 0, back: 0 } });
  // 12/21 손맛 2차: roll = 총이 오른쪽으로 비틀리는 정도(라디안), flip = 총구가 들리는 추가 회전, back = 뒤로 밀림 배율
  const FEEL0 = FEEL.rifle;
  // 움직임 줄이기(기기 설정 '동작 줄이기')면 화면 흔들림·시야 튐을 1/3 로
  const CALM = (() => { try { return window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches ? 0.35 : 1; } catch (e) { return 1; } })();
  let fovKick = 0, fovShown = 0;
  // 12/22 쏘는 손맛 3차(눈가림 '쏘는 순간이 평소 그림과 거의 같다'): 그림만 — 총알 방향·퍼짐·반동 무늬·연사는 그대로. 모두 dt 로 줄어 30fps 폰·144fps PC 가 같은 길이로 봄
  // vmSnap = 쏜 순간 총이 뒤·위로 '탁' 꺾이는 양(용수철과 따로, 바로 보임), shotRoll = 화면이 살짝 기욺(가운데 조준점은 안 움직임), vmLit = 총·손이 불빛에 물드는 양(새 빛 없음: 있던 손 빛의 세기·색만), vmGlow = 총구 둘레 부드러운 빛무리(폰은 순간 빛 대신 이것)
  const ADS_KICK = id => { const F = FEEL[id] || FEEL0, h = HANDGUN[id]; return { z: h ? 0.03 : Math.min(0.02, 0.008 + 0.009 * F.back), rx: h ? 0.03 + 0.012 * F.back : 0.009 + 0.006 * F.back }; };   // 조준 중 한계: 뒤로(m)·총구 들림(라디안)
  let vmSnap = 0, shotRoll = 0, vmLit = 0, vmGlow = null, _glowTex = null;
  function glowTex() {   // 총구 둘레 번짐(눈부심): 속이 없는 옅은 주황 원 — 밝은 속은 불꽃 그림이 맡음
    if (_glowTex) return _glowTex;
    const c = document.createElement("canvas"); c.width = c.height = 64; const g = c.getContext("2d"), rg = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    rg.addColorStop(0, "rgba(255,206,130,.5)"); rg.addColorStop(0.2, "rgba(255,184,100,.27)"); rg.addColorStop(0.45, "rgba(255,150,66,.1)"); rg.addColorStop(0.72, "rgba(255,130,48,.03)"); rg.addColorStop(1, "rgba(255,120,40,0)");
    g.fillStyle = rg; g.fillRect(0, 0, 64, 64);
    _glowTex = new THREE.CanvasTexture(c); _glowTex.colorSpace = THREE.SRGBColorSpace; return _glowTex;
  }
  let bobT = 0, runK = 0, slingK = 0, slungOn = false, lastWid = null;
  // 12/19 8차 1인칭 팔·손 전면 개편: 둥근 주름 소매(16~24각) + 3마디 4손가락·엄지 전술 장갑 + 자세별(grip/fore/mag/fist/nade) 손가락 굽힘
  let armMat = null;
  function getArmMat() {
    if (armMat) return armMat;
    const sz = LIGHT ? 256 : 512, sc = sz / 512;
    // 올리브 립스톱 군복 천(직조 + 주름 명암 + 법선맵)
    const cC = document.createElement("canvas"); cC.width = cC.height = sz;
    const hC = document.createElement("canvas"); hC.width = hC.height = sz;
    const cg = cC.getContext("2d"), hg = hC.getContext("2d");
    cg.fillStyle = "#d8dcd0"; cg.fillRect(0, 0, sz, sz);
    hg.fillStyle = "#808080"; hg.fillRect(0, 0, sz, sz);
    const step = Math.max(4, (6 * sc) | 0);
    cg.strokeStyle = "rgba(35,40,28,0.14)"; cg.lineWidth = 1;
    hg.strokeStyle = "rgba(162,162,162,0.45)"; hg.lineWidth = 1;
    for (let i = 0; i < sz; i += step) {
      cg.beginPath(); cg.moveTo(i, 0); cg.lineTo(i, sz); cg.moveTo(0, i); cg.lineTo(sz, i); cg.stroke();
      hg.beginPath(); hg.moveTo(i, 0); hg.lineTo(i, sz); hg.moveTo(0, i); hg.lineTo(sz, i); hg.stroke();
    }
    for (let i = 0; i < 14; i++) {
      const y0 = (i * 37 + 12) * sc % sz;
      const gr = hg.createLinearGradient(0, y0 - 9 * sc, 0, y0 + 11 * sc);
      gr.addColorStop(0, "rgba(62,62,62,0.45)"); gr.addColorStop(0.5, "rgba(188,188,188,0.45)"); gr.addColorStop(1, "rgba(128,128,128,0)");
      hg.fillStyle = gr; hg.fillRect(0, y0 - 9 * sc, sz, 20 * sc);
      cg.fillStyle = "rgba(25,30,18,0.10)"; cg.fillRect(0, y0 - 2 * sc, sz, 5 * sc);
    }
    // 박음질 솔기 두 줄
    for (const sy of [sz * 0.14, sz * 0.86]) {
      cg.strokeStyle = "rgba(20,24,14,0.34)"; cg.lineWidth = 2.2 * sc; cg.setLineDash([6 * sc, 4 * sc]);
      cg.beginPath(); cg.moveTo(0, sy); cg.lineTo(sz, sy); cg.stroke(); cg.setLineDash([]);
      hg.strokeStyle = "#404040"; hg.lineWidth = 2.6 * sc; hg.beginPath(); hg.moveTo(0, sy); hg.lineTo(sz, sy); hg.stroke();
    }
    const clothMap = new THREE.CanvasTexture(cC); clothMap.colorSpace = THREE.SRGBColorSpace; clothMap.wrapS = clothMap.wrapT = THREE.RepeatWrapping; clothMap.repeat.set(2, 2);
    const clothNorm = heightToNormTex(hC, 1.6, 2);
    // 거친 가죽·전술 천 장갑(무광 알갱이 + 미세 주름 법선맵)
    const gC = document.createElement("canvas"); gC.width = gC.height = 256;
    const gg = gC.getContext("2d"); gg.fillStyle = "#808080"; gg.fillRect(0, 0, 256, 256);
    for (let i = 0; i < 2400; i++) {
      const v = i % 2 ? 156 : 100;
      gg.fillStyle = `rgba(${v},${v},${v},0.42)`;
      gg.fillRect((i * 73 + 11) % 256, (i * 41 + 7) % 256, 2, 2);
    }
    gg.strokeStyle = "rgba(58,58,58,0.5)"; gg.lineWidth = 2;
    for (let y = 32; y < 256; y += 64) { gg.beginPath(); gg.moveTo(0, y); gg.lineTo(256, y); gg.stroke(); }
    const gloveNorm = heightToNormTex(gC, 1.5, 2);
    const M = (c, r, m = 0.02, ex) => new THREE.MeshStandardMaterial(Object.assign({ color: c, roughness: r, metalness: m }, ex || {}));
    armMat = {
      sleeve: M("#4d4d3b", 0.94, 0.02, { map: clothMap, normalMap: clothNorm, normalScale: new THREE.Vector2(0.95, 0.95) }),
      cuff: M("#58594a", 0.95, 0.02, { map: clothMap, normalMap: clothNorm, normalScale: new THREE.Vector2(1.05, 1.05) }),
      glove: M("#2a2723", 0.84, 0.03, { normalMap: gloveNorm, normalScale: new THREE.Vector2(0.85, 0.85) }),
      palm: M("#1a1816", 0.88, 0.02, { normalMap: gloveNorm, normalScale: new THREE.Vector2(0.95, 0.95) }),
      knuckle: M("#1d1c1a", 0.72, 0.06, { normalMap: gloveNorm, normalScale: new THREE.Vector2(0.65, 0.65) }),
      band: M("#1c1d18", 0.86, 0.03, { normalMap: gloveNorm, normalScale: new THREE.Vector2(0.75, 0.75) }),
      seam: M("#141411", 0.90, 0.02),
      hand: M("#ffffff", 0.93, 0, { vertexColors: true }),   // 손 한 메시(색은 꼭짓점)
      capDark: new THREE.MeshBasicMaterial({ color: "#11120d", side: THREE.DoubleSide }),
    };
    if (envMap) { for (const k of ["sleeve", "cuff", "glove", "palm", "knuckle", "band", "hand"]) { armMat[k].envMap = envMap; armMat[k].envMapIntensity = 0.24; } }
    return armMat;
  }
  const _armGeo = {};
  function aGeo(k, fn) { return _armGeo[k] || (_armGeo[k] = fn()); }
  function seg(r, len) {
    const rs = LIGHT ? 6 : 10, cs = LIGHT ? 1 : 3;
    return aGeo(`seg${rs}_${r.toFixed(4)}_${len.toFixed(4)}`, () => {
      const g = new THREE.CapsuleGeometry(r, Math.max(0.002, len), cs, rs);
      g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2 + r * 0.55); return g;
    });
  }
  // 둥근 주름 소매(원통 16~24각, 끝을 살짝 좁게 + 소매 접힘 3줄 + 커프스 단)
  function sleeveGeo(key, len, r0, r1, folds) {
    const rSeg = LIGHT ? 16 : 24, hSeg = LIGHT ? 10 : 18;
    return aGeo(`slv_${key}_${rSeg}_${len.toFixed(3)}`, () => {
      const g = new THREE.CylinderGeometry(r1, r0, len, rSeg, hSeg, false);
      const pa = g.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const x = pa.getX(i), y = pa.getY(i), z = pa.getZ(i);
        const u = (y + len / 2) / len;   // 0 = 팔꿈치, 1 = 손목
        const ang = Math.atan2(z, x);
        let dr = 0;
        if (folds) {
          // 소매 접힘 3줄(비대칭 주름으로 천 느낌) + 끝 커프스 단 볼록함
          const f1 = Math.exp(-Math.pow((u - 0.34) / 0.07, 2)) * (0.0032 + 0.0014 * Math.sin(ang * 2 + 0.7));
          const f2 = Math.exp(-Math.pow((u - 0.58) / 0.065, 2)) * (0.0036 + 0.0016 * Math.cos(ang * 3 - 0.4));
          const f3 = Math.exp(-Math.pow((u - 0.79) / 0.055, 2)) * (0.0040 + 0.0015 * Math.sin(ang * 2 - 1.1));
          const cuff = u > 0.84 ? Math.sin(Math.PI * Math.min(1, (u - 0.84) / 0.16)) * 0.0048 : 0;
          dr = f1 + f2 + f3 + cuff;
        } else {
          dr = Math.sin(u * Math.PI * 3 + ang) * 0.0018;
        }
        const rad = Math.hypot(x, z);
        if (rad > 1e-4) {
          const nr = rad + dr;
          pa.setX(i, x * (nr / rad)); pa.setZ(i, z * (nr / rad));
        }
      }
      g.rotateX(Math.PI / 2); g.translate(0, 0, len / 2);
      g.computeVertexNormals();
      return g;
    });
  }
  // 자세별 손가락 굽힘(손잡이·검지 방아쇠 / 총열 받침 / 탄창 파지 / 주먹 / 수류탄 감싸기)
  const HAND_POSE = {
    grip:  { f: [[0.24, 0.28, 0.18], [1.16, 1.28, 0.84], [1.24, 1.34, 0.88], [1.30, 1.38, 0.90]], t: [0.50, 0.42, 0.30], sp: [0.06, 0.01, -0.02, -0.05] },
    trig:  { f: [[0.24, 0.28, 0.18], [1.16, 1.28, 0.84], [1.24, 1.34, 0.88], [1.30, 1.38, 0.90]], t: [0.50, 0.42, 0.30], sp: [0.06, 0.01, -0.02, -0.05] },
    fore:  { f: [[0.50, 1.05, 0.80], [0.55, 1.10, 0.80], [0.60, 1.10, 0.85], [0.70, 1.10, 0.85]], t: [0.56, 0.46, 0.34], sp: [0.05, 0.01, -0.02, -0.05], tr: [[-0.20, 0.95, -0.20], [0.15, 0.10, 0], [0.20, 0, 0]] },   // 12/22 총열 덮개를 밑에서 감싸기(tr = 엄지 세 마디: 옆면을 따라 앞으로)
    wrap:  { f: [[1.05, 1.16, 0.76], [1.14, 1.24, 0.80], [1.20, 1.28, 0.84], [1.26, 1.32, 0.86]], t: [0.56, 0.46, 0.34], sp: [0.05, 0.01, -0.02, -0.05] },
    slap:  { f: [[0.12, 0.2, 0.12], [0.1, 0.18, 0.1], [0.12, 0.2, 0.12], [0.18, 0.24, 0.14]], t: [0.3, 0.2, 0.1], sp: [0.08, 0.02, -0.03, -0.09] },   // 편 손바닥(멈치 치기)
    mag:   { f: [[0.92, 1.04, 0.64], [0.98, 1.10, 0.68], [1.02, 1.12, 0.70], [1.08, 1.16, 0.72]], t: [0.62, 0.48, 0.32], sp: [0.06, 0.02, -0.02, -0.06] },
    pinch: { f: [[0.62, 0.62, 0.42], [0.66, 0.66, 0.46], [1.05, 1.15, 0.7], [1.2, 1.25, 0.8]], tr: [[0.35, 0.42, 0], [0.2, 0.3, 0], [0.15, 0.1, 0]], sp: [0.02, 0, -0.02, -0.05] },   // 산탄 한 발 집기
    bolt:  { f: [[0.95, 1.25, 0.7], [1.0, 1.28, 0.72], [1.1, 1.3, 0.8], [1.2, 1.35, 0.85]], tr: [[0.25, 0.35, 0], [0.25, 0.25, 0], [0.2, 0.1, 0]], sp: [0.02, 0, -0.02, -0.05] },   // 노리쇠 손잡이를 검지·중지와 엄지로 감아 쥠
    bar:   { f: [[0.62, 1.10, 0.62], [0.66, 1.12, 0.64], [0.70, 1.14, 0.66], [0.76, 1.16, 0.70]], tr: [[0.05, 0.10, 0], [0.30, 0.25, 0], [0.35, 0.10, 0]], sp: [0.03, 0, -0.02, -0.04] },   // 오토바이 손잡이 쥐기
    wheel: { f: [[0.50, 1.00, 0.80], [0.54, 1.04, 0.84], [0.58, 1.06, 0.86], [0.64, 1.10, 0.88]], tr: [[0.10, -0.20, 0], [0.20, 0.10, 0], [0.15, 0.05, 0]], sp: [0.05, 0.01, -0.03, -0.07] },   // 지프 운전대 쥐기
    fist:  { f: [[1.48, 1.62, 1.08], [1.52, 1.66, 1.10], [1.56, 1.68, 1.12], [1.58, 1.70, 1.14]], t: [0.96, 0.86, 0.66], tr: [[0.79, -0.2, 0], [0.25, 0.64, 0], [-0.14, 0.74, 0]], sp: [0.03, 0.0, -0.02, -0.04] },
    nade:  { f: [[0.70, 0.95, 0.60], [0.72, 0.98, 0.62], [0.76, 1.00, 0.65], [0.85, 1.05, 0.70]], t: [0.46, 0.44, 0.34], tr: [[1.2, 0.1, 0], [0.3, 0.3, 0], [0.3, 0.3, 0]], sp: [0.06, 0.02, -0.02, -0.06] },
  };
  // 관절 장갑 손: 로컬 축 +z = 손가락 방향(along), -y = 손바닥 쪽(palm), +y = 손등, 엄지 = 왼손 -x·오른손 +x
  // 12/22 다시(눈가림 평가 '왼손이 쥔 것처럼 안 보임', 캡슐·공 50여 개를 이어 붙인 손): 손바닥 = 거리장(둥근 덩이들의 매끈한 합집합)을 한 번 면으로 뜬 것,
  // 손가락·엄지 = 마디를 따라가는 고리 관. 전부 한 메시라 손 하나 그리기 1번(예전 약 27번). 자세가 바뀔 때만 꼭짓점을 CPU 로 옮김(셰이더 추가 없음).
  // 뼈 치수(HAND_SPEC)는 tools/isle_grip_fit.mjs 와 같아야 함
  const HAND_SPEC = {
    f: [
      { x: -0.0255, z: 0.060, r: 0.0078, l: [0.024, 0.017, 0.013] },   // 검지
      { x: -0.0085, z: 0.063, r: 0.0081, l: [0.026, 0.019, 0.014] },   // 중지
      { x:  0.0085, z: 0.061, r: 0.0077, l: [0.024, 0.017, 0.013] },   // 약지
      { x:  0.0245, z: 0.056, r: 0.0068, l: [0.019, 0.014, 0.011] },   // 소지
    ],
    t: { p: [-0.032, -0.005, 0.020], r: 0.0098, d: [0.025, 0.023], l: 0.013 },
  };
  const HAND_COL = { glove: "#47473d", back: "#4a4a40", palm: "#3a2b20", pad: "#3a2b20", strap: "#22231f", hem: "#3c3c34" };   // 무늬를 끈 기기용(켜면 GLOVE_C)
  let HAND_BIND = null;
  // 왼손 기준 쉬는 손: 고리(뼈 번호·자리·섞임)와 꼭짓점(고리 번호, 고리 안 자리·법선), 손바닥 꼭짓점(손 좌표 그대로)
  function handBind() {
    if (HAND_BIND) return HAND_BIND;
    const low = isLowDev(), NS = low ? 7 : LIGHT ? 9 : 14, cell = low ? 0.0052 : LIGHT ? 0.0042 : 0.003;
    const col = {}; for (const k in HAND_COL) col[k] = new THREE.Color(HAND_COL[k]);
    const mc = new THREE.Color(), rings = [], P = [], N = [], C = [], K = [], R = [], I = [], tw = [], HR = [], HZ = [];   // R = 고리 번호(-1 = 손바닥)
    const put = (x, y, z, nx, ny, nz, c, sh, cav, r, t, h) => { HR.push(h[0], h[1], h[2]); HZ.push(Math.max(-0.006, Math.min(0.006, h[3])), Math.max(-0.006, Math.min(0.006, h[4])), sh, 0); P.push(x, y, z); N.push(nx, ny, nz); C.push(c.r * sh, c.g * sh, c.b * sh); K.push(cav); R.push(r); tw.push(t || 0); return P.length / 3 - 1; };
    // 손가락 관: chain = 뼈 3개(각 길이 d0, d1, 끝 e), prof(마디, 마디 안 자리 0~1) → 고리
    const tube = (chain, r0, d0, d1, end, thumb, o) => {   // o = 편 손에서의 뿌리 자리(무늬 좌표)
      const L = [0, d0, d0 + d1, d0 + d1 + end], tot = L[3], S = [];
      const add = (s, k) => S.push([s, k]);   // [자리 m, 굵기 배율]
      if (thumb) { add(-0.0055, 0.3); add(-0.0035, 0.66); } else add(-0.010, 0.98);   // 엄지 뿌리는 둥글게 닫음(크게 돌리면 뒤끝이 뾰족하게 삐져나옴)
      add(0.000, thumb ? 0.88 : 1.05); if (thumb) add(d0 * 0.22, 0.98); if (!low) add(d0 * 0.5, 0.985); add(d0 * 0.75, 0.97);
      add(d0 - 0.0035, 1.0); add(d0, 1.05); add(d0 + 0.0035, 0.98);
      if (!low) { add(d0 + d1 * 0.34, 0.93); add(d0 + d1 * 0.74, 0.91); } else add(d0 + d1 * 0.5, 0.92);
      add(L[2] - 0.003, 0.93); add(L[2], 0.96); add(L[2] + 0.003, 0.90);
      add(L[2] + end * 0.45, 0.90); add(L[2] + end * 0.72, 0.84); add(L[2] + end * 0.9, 0.62); add(tot, 0.30);
      const base = rings.length;
      S.forEach(([s, k], si) => {
        const b = s < L[1] ? 0 : s < L[2] ? 1 : 2, ri = rings.length;
        let j = -1, w = 0; for (let q = 1; q < 3; q++) if (Math.abs(s - L[q]) < 0.0036) { j = q; w = 0.5 + (s - L[q]) / 0.0072; }   // 마디 근처 고리: 앞뒤 뼈를 반반 섞어 돌림(굽혀도 찌그러지지 않음)
        rings.push(j > 0 ? { a: chain + j - 1, za: s - L[j - 1], b: chain + j, zb: s - L[j], w } : { a: chain + b, za: s - L[b], b: -1, zb: 0, w: 0 });
        const r = r0 * k, tip = s > L[2] + end * 0.3, nz = si >= S.length - 3 ? [0.45, 0.8, 0.97][si - S.length + 3] : 0, nr = Math.sqrt(1 - nz * nz);
        for (let i = 0; i < NS; i++) {
          const a = i / NS * Math.PI * 2, cx = Math.cos(a), cy = Math.sin(a), up = cy > 0.25;   // 단면: 손바닥 쪽은 조금 납작
          let rr = r * (cy < -0.4 ? 0.95 : 1), c = cy < -0.35 ? col.palm : tip ? col.palm : col.glove, cav = 0, sh = 1;
          
          if (j > 0) { sh *= 0.84; cav = 0.35; if (up) rr += 0.0006; }
          if (s < 0.012) sh *= 0.78 + 0.22 * Math.max(0, s / 0.012); 
          if (Math.abs(cx) > 0.8) sh *= thumb ? 0.95 : 0.8;   // 손가락 사이 그늘
          // 가죽 부위까지 거리(m, + 가 가죽): 손바닥 쪽 반 + 손끝 골무
          const zL = Math.max((-cy - 0.22) * r, s - (L[2] + end * (thumb ? -0.1 : 0.28)));
          put(cx * rr, cy * rr, 0, cx * nr, cy * nr, nz, c, sh, cav, ri, 0, [o[0] + cx * rr, o[1] + cy * rr, o[2] + s, zL, -1]);
        }
      });
      const n = rings.length - base, v0 = P.length / 3 - n * NS;
      for (let q = 0; q < n - 1; q++) for (let i = 0; i < NS; i++) { const a = v0 + q * NS + i, b = v0 + q * NS + (i + 1) % NS, c = a + NS, d = b + NS; I.push(a, b, c, b, d, c); }
      const cap = put(0, 0, r0 * 0.12, 0, 0, 1, col.palm, 1, 0, rings.length - 1, 0, [o[0], o[1], o[2] + tot + r0 * 0.12, 1, -1]), last = v0 + (n - 1) * NS;
      for (let i = 0; i < NS; i++) I.push(last + i, last + (i + 1) % NS, cap);
    };
    HAND_SPEC.f.forEach((s, i) => tube(i * 3, s.r * 1.1, s.l[0] + s.r * 0.95, s.l[1] + s.r * 0.85, s.l[2] + s.r * 0.95, false, [s.x, 0.003, s.z]));
    { const t = HAND_SPEC.t; tube(12, t.r * 1.06, t.d[0], t.d[1], t.l + t.r * 0.75, true, t.p); }
    // 손바닥 거리장: 끝이 둥근 원뿔들의 매끈한 합
    const cone = (x, y, z, a, b, r1, r2) => { const bx = b[0] - a[0], by = b[1] - a[1], bz = b[2] - a[2], px = x - a[0], py = y - a[1], pz = z - a[2], t = Math.max(0, Math.min(1, (px * bx + py * by + pz * bz) / (bx * bx + by * by + bz * bz))); return Math.hypot(px - bx * t, py - by * t, pz - bz * t) - (r1 + (r2 - r1) * t); };
    const sm = (a, b, k) => { const h = Math.max(0, Math.min(1, 0.5 + 0.5 * (b - a) / k)); return b + (a - b) * h - k * h * (1 - h); };
    const F = HAND_SPEC.f, T = HAND_SPEC.t;
    const body = (x, y, z) => {
      let d = cone(x, y, z, [-0.0075, 0, -0.017], [-0.0085, 0, 0.004], 0.0205, 0.0185); d = sm(d, cone(x, y, z, [0.0075, 0, -0.017], [0.0085, 0, 0.004], 0.0205, 0.018), 0.008);
      for (let i = 0; i < 4; i++) { const s = F[i]; d = sm(d, cone(x, y, z, [s.x * 0.62, 0.0005, 0.006], [s.x, 0.0025, s.z - 0.003], 0.0148, s.r * 1.42), 0.009); }
      d = sm(d, cone(x, y, z, [0.0175, -0.006, 0.006], [0.0235, -0.004, 0.044], 0.0135, 0.0105), 0.008);                              // 새끼손가락 쪽 두덩
      d = sm(d, cone(x, y, z, [-0.013, -0.006, 0.004], [T.p[0] + 0.003, T.p[1], T.p[2] + 0.002], 0.0135, 0.0124), 0.013);            // 엄지 두덩
      d = sm(d, cone(x, y, z, [T.p[0] + 0.006, -0.002, 0.026], [-0.0235, 0, 0.050], 0.0085, 0.0085), 0.014);                         // 엄지·검지 사이 살
      return d;
    };
    const guard = (x, y, z) => { let d = cone(x, y, z, [-0.0245, 0.0135, 0.050], [0.0235, 0.0125, 0.047], 0.0062, 0.0056); for (let i = 0; i < 4; i++) d = sm(d, cone(x, y, z, [F[i].x, 0.0115, F[i].z - 0.012], [F[i].x, 0.0105, F[i].z + 0.001], 0.0072, 0.0062), 0.003); return Math.max(d, 0.0085 - y); };   // 손마디 보호대
    const sdf = (x, y, z) => sm(body(x, y, z), guard(x, y, z), 0.0016);
    const lo = [-0.062, -0.034, -0.046], hi = [0.05, 0.034, 0.078], n = lo.map((v, i) => Math.ceil((hi[i] - v) / cell) + 1), D = new Float32Array(n[0] * n[1] * n[2]), id = (i, j, k) => i + n[0] * (j + n[1] * k);
    for (let k = 0; k < n[2]; k++) for (let j = 0; j < n[1]; j++) for (let i = 0; i < n[0]; i++) D[id(i, j, k)] = sdf(lo[0] + i * cell, lo[1] + j * cell, lo[2] + k * cell);
    const vid = new Int32Array(D.length).fill(-1), e = 0.0006;
    for (let k = 0; k < n[2] - 1; k++) for (let j = 0; j < n[1] - 1; j++) for (let i = 0; i < n[0] - 1; i++) {   // 면 뜨기(칸마다 꼭짓점 하나 → 거리장 위로 두 번 당김)
      let sx = 0, sy = 0, sz = 0, m = 0;
      for (let a = 0; a < 8; a++) for (let ax = 0; ax < 3; ax++) { if (a >> ax & 1) continue; const b = a | 1 << ax, da = D[id(i + (a & 1), j + (a >> 1 & 1), k + (a >> 2))], db = D[id(i + (b & 1), j + (b >> 1 & 1), k + (b >> 2))]; if ((da < 0) === (db < 0)) continue; const t = da / (da - db); sx += (a & 1) + (ax === 0 ? t : 0); sy += (a >> 1 & 1) + (ax === 1 ? t : 0); sz += (a >> 2) + (ax === 2 ? t : 0); m++; }
      if (!m) continue;
      let x = lo[0] + (i + sx / m) * cell, y = lo[1] + (j + sy / m) * cell, z = lo[2] + (k + sz / m) * cell, gx = 0, gy = 0, gz = 0;
      for (let q = 0; q < 3; q++) { const d = sdf(x, y, z); gx = sdf(x + e, y, z) - sdf(x - e, y, z); gy = sdf(x, y + e, z) - sdf(x, y - e, z); gz = sdf(x, y, z + e) - sdf(x, y, z - e); const l = Math.hypot(gx, gy, gz) || 1; gx /= l; gy /= l; gz /= l; if (q < 2) { x -= gx * d; y -= gy * d; z -= gz * d; } }
      const g = guard(x, y, z), bd = body(x, y, z), onG = g < bd - 0.0002;
      const c = onG ? col.pad : z < -0.026 ? col.hem : gy < 0 ? mc.copy(col.glove).lerp(col.palm, Math.min(1, Math.max(0, (-gy - 0.18) / 0.24))) : gy > 0.55 ? col.back : col.glove;
      const ao = Math.max(0.55, Math.min(1, 0.5 + 0.5 * sdf(x + gx * 0.009, y + gy * 0.009, z + gz * 0.009) / 0.009)), near = Math.min(1, Math.max(0, (g - bd + 0.0025) / 0.0025));
      const dt = Math.hypot(x - T.p[0], y - T.p[1], z - T.p[2]);
      vid[id(i, j, k)] = put(x, y, z, gx, gy, gz, c, ao * (onG ? 1 : 0.8 + 0.2 * (1 - near * 0.8)), onG ? -0.3 : 0, -1, 0.55 * Math.max(0, 1 - dt / 0.021),
        [x, y, z, Math.max(bd - g + 0.0004, Math.min((-gy - 0.12) * 0.012, z + 0.004), 0.0125 - Math.hypot((x + 0.0265) * 0.9, (z - 0.036) * 0.75)), -1]);
    }
    for (let k = 1; k < n[2] - 1; k++) for (let j = 1; j < n[1] - 1; j++) for (let i = 1; i < n[0] - 1; i++) {
      const s0 = D[id(i, j, k)] < 0;
      for (let ax = 0; ax < 3; ax++) {
        const s1 = D[id(i + (ax === 0), j + (ax === 1), k + (ax === 2))] < 0; if (s0 === s1) continue;
        const q = ax === 0 ? [id(i, j - 1, k - 1), id(i, j, k - 1), id(i, j, k), id(i, j - 1, k)] : ax === 1 ? [id(i - 1, j, k - 1), id(i - 1, j, k), id(i, j, k), id(i, j, k - 1)] : [id(i - 1, j - 1, k), id(i, j - 1, k), id(i, j, k), id(i - 1, j, k)], v = q.map(t => vid[t]);
        if (v.some(t => t < 0)) continue;
        if (s0) I.push(v[0], v[1], v[2], v[0], v[2], v[3]); else I.push(v[0], v[2], v[1], v[0], v[3], v[2]);
      }
    }
    const fa = a => new Float32Array(a), wi = [];
    for (let i = 0; i < R.length; i++) if (R[i] < 0 && P[i * 3 + 2] < 0.02) wi.push(i);   // 손목 쪽 꼭짓점: 아래팔 방향을 따라 휨(bendWrist)
    HAND_BIND = { rings, W: Uint16Array.from(wi), P: fa(P), N: fa(N), C: fa(C), K: fa(K), R: Int16Array.from(R), tw: fa(tw), HR: fa(HR), HZ: fa(HZ), I: Uint16Array.from(I), RM: fa(rings.length * 12), JM: Array.from({ length: 15 }, () => new THREE.Matrix4()), q: [new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Quaternion()], m: new THREE.Matrix4(), v: new THREE.Vector3() };
    return HAND_BIND;
  }
  // 장갑 목(아래팔에 붙음): 손목에서 소매까지, 조임 띠 자국·단 접힘
  function gauntGeo() {
    return aGeo("fpGaunt" + (LIGHT ? 0 : 1), () => {
      // 뜨개 팔목: 반지름·높이·색(색은 천 무늬를 끈 약한 기기용)·띠. 헐렁한 주름 셋 + 끝단은 말려 도톰함
      const pts = [[0.0250, -0.1035, "hem"], [0.0287, -0.1045, "hem"], [0.0301, -0.101, "hem"], [0.0300, -0.095, "hem"], [0.0290, -0.0915, "glove"], [0.0283, -0.086, "glove"], [0.0286, -0.080, "glove"], [0.0291, -0.075, "glove"], [0.0280, -0.0695, "glove"], [0.0274, -0.064, "glove"], [0.0280, -0.0585, "glove"], [0.0272, -0.0525, "glove"], [0.0262, -0.0475, "glove"], [0.0268, -0.0465, "strap"], [0.0269, -0.0402, "strap"], [0.0266, -0.034, "strap"], [0.0254, -0.033, "glove"], [0.0252, -0.025, "glove"], [0.0244, -0.015, "glove"], [0.0238, 0.002, "glove"], [0.018, 0.014, "glove"], [0, 0.018, "glove"]];
      const n = LIGHT ? 14 : 28, g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(q[0], q[1])), n), P = g.attributes.position, c = new Float32Array(P.count * 3), hz = new Float32Array(P.count * 4), t = new THREE.Color();
      for (let i = 0; i < P.count; i++) {
        const y = P.getY(i), an = Math.atan2(P.getZ(i), P.getX(i)), w = y < -0.052 && y > -0.093 ? 1 + 0.028 * Math.sin(an * 2 + y * 90) + 0.018 * Math.sin(an * 3 - y * 160) : 1;   // 주름이 한 바퀴 똑같지 않게
        t.set(HAND_COL[pts[i % pts.length][2]]); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; P.setX(i, P.getX(i) * w); P.setZ(i, P.getZ(i) * 0.93 * w);
        hz[i * 4] = -0.006; hz[i * 4 + 1] = Math.max(-0.006, 0.006 - Math.abs(y + 0.0402)); hz[i * 4 + 2] = y < -0.052 ? 0.9 + 0.1 * Math.cos((y + 0.075) * 380) : 1; hz[i * 4 + 3] = 1;
      }
      g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.setAttribute("aClC", new THREE.BufferAttribute(new Float32Array(P.count), 1)); g.setAttribute("aHZ", new THREE.BufferAttribute(hz, 4));
      g.rotateX(Math.PI / 2); g.computeVertexNormals(); g.setAttribute("aHR", g.attributes.position); g.setAttribute("aHN", g.attributes.normal); return g;
    });
  }
  function buildSculptedHand(left, pose) {
    const M = getArmMat(), B = handBind(), nv = B.P.length / 3, h = new THREE.Group(), sx = left ? 1 : -1;
    const g = new THREE.BufferGeometry();
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(nv * 3), 3)); g.setAttribute("normal", new THREE.BufferAttribute(new Float32Array(nv * 3), 3));
    g.setAttribute("color", new THREE.BufferAttribute(B.C, 3)); g.setAttribute("aClC", new THREE.BufferAttribute(B.K, 1));
    g.setAttribute("aHR", new THREE.BufferAttribute(B.HR, 3)); g.setAttribute("aHN", new THREE.BufferAttribute(B.HN || (B.HN = B.N.slice()), 3)); g.setAttribute("aHZ", new THREE.BufferAttribute(B.HZ, 4));
    let ix = B.I; if (!left) { ix = B.I.slice(); for (let i = 0; i < ix.length; i += 3) { const t = ix[i]; ix[i] = ix[i + 1]; ix[i + 1] = t; } }   // 오른손 = 왼손을 뒤집은 것
    g.setIndex(new THREE.BufferAttribute(ix, 1));
    const m = new THREE.Mesh(g, M.hand); m.userData.palm = true; m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false; h.add(m);
    const handObj = { group: h, mesh: m, left, sx, A: new Float32Array(25), to: new Float32Array(25), pk: null, t: 0 };
    applyHandPose(handObj, pose || "grip");
    return handObj;
  }
  // A = [손가락 넷 x (굽힘 셋 + 벌림), 엄지 셋 x (x, y, z)]. 자세가 바뀌면 0.1초쯤 이어 움직임(예전엔 한 장 만에 뚝 바뀜)
  function applyHandPose(H, pose) {
    const pk = HAND_POSE[pose] ? pose : "grip", clk = ACT.clk || 0;
    if (H.pk !== pk) {
      const P = HAND_POSE[pk], a = H.to, fist = pk === "fist", nade = pk === "nade";
      for (let i = 0; i < 4; i++) { for (let j = 0; j < 3; j++) a[i * 4 + j] = P.f[i][j]; a[i * 4 + 3] = P.sp[i] || 0; }
      const tr = P.tr || [[P.t[0] * (fist ? 0.55 : 0.75), fist ? 0.92 : nade ? 0.52 : 0.68, fist ? -0.45 : -0.25], [P.t[1] * 0.7, fist ? 0.45 : 0.32, 0], [P.t[2] * 0.85, fist ? 0.25 : 0.15, 0]];
      for (let i = 0; i < 9; i++) a[16 + i] = tr[(i / 3) | 0][i % 3];
      if (H.pk === null) { H.A.set(a); H.live = 2; } else H.live = 1;
      H.pk = pk; H.t = clk;
    }
    if (!H.live) return;
    let far = 0; const k = 1 - Math.exp(-Math.max(0, Math.min(0.1, clk - H.t)) * 26); H.t = clk;
    if (H.live === 1) for (let i = 0; i < 25; i++) { H.A[i] += (H.to[i] - H.A[i]) * k; far = Math.max(far, Math.abs(H.to[i] - H.A[i])); }
    if (far < 0.004) { H.A.set(H.to); H.live = 0; }
    skinHand(H);
  }
  function skinHand(H) {
    const B = handBind(), A = H.A, J = B.JM, m = B.m, v = B.v, [q0, q1, q2] = B.q, RM = B.RM, one = _hOne || (_hOne = new THREE.Vector3(1, 1, 1)), eu = _hE || (_hE = new THREE.Euler());
    for (let i = 0; i < 5; i++) {
      const th = i === 4, s = th ? null : HAND_SPEC.f[i], t = HAND_SPEC.t;
      const d = th ? t.d : _hD; if (!th) { _hD[0] = s.l[0] + s.r * 0.95; _hD[1] = s.l[1] + s.r * 0.85; }
      for (let j = 0; j < 3; j++) {
        if (th) eu.set(A[16 + j * 3], A[17 + j * 3], A[18 + j * 3]); else eu.set(A[i * 4 + j], j ? 0 : A[i * 4 + 3], 0);
        if (j) v.set(0, 0, d[j - 1]); else if (th) v.set(t.p[0], t.p[1], t.p[2]); else v.set(s.x, 0.003, s.z);
        J[i * 3 + j].compose(v, q0.setFromEuler(eu), one); if (j) J[i * 3 + j].premultiply(J[i * 3 + j - 1]);
      }
    }
    for (let r = 0; r < B.rings.length; r++) {
      const g = B.rings[r], a = J[g.a].elements; let e = a, x = a[8] * g.za + a[12], y = a[9] * g.za + a[13], z = a[10] * g.za + a[14];
      if (g.b >= 0) { const b = J[g.b].elements; x += (b[8] * g.zb + b[12] - x) * g.w; y += (b[9] * g.zb + b[13] - y) * g.w; z += (b[10] * g.zb + b[14] - z) * g.w; q0.setFromRotationMatrix(J[g.a]); q1.setFromRotationMatrix(J[g.b]); e = m.makeRotationFromQuaternion(q0.slerp(q1, g.w)).elements; }
      const o = r * 12; RM[o] = e[0]; RM[o + 1] = e[1]; RM[o + 2] = e[2]; RM[o + 3] = e[4]; RM[o + 4] = e[5]; RM[o + 5] = e[6]; RM[o + 6] = e[8]; RM[o + 7] = e[9]; RM[o + 8] = e[10]; RM[o + 9] = x; RM[o + 10] = y; RM[o + 11] = z;
    }
    // 손바닥에서 엄지 뿌리 근처는 엄지를 절반쯤 따라감
    const T = HAND_SPEC.t.p, te = J[12].elements, g = H.mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, sx = H.sx, bp = B.P, bn = B.N; q2.identity();
    for (let i = 0, n = B.R.length; i < n; i++) {
      const o = i * 3, r = B.R[i]; let x = bp[o], y = bp[o + 1], z = bp[o + 2], a = bn[o], b = bn[o + 1], c = bn[o + 2];
      if (r >= 0) { const k = r * 12, x0 = x, y0 = y, z0 = z, a0 = a, b0 = b, c0 = c; x = RM[k] * x0 + RM[k + 3] * y0 + RM[k + 6] * z0 + RM[k + 9]; y = RM[k + 1] * x0 + RM[k + 4] * y0 + RM[k + 7] * z0 + RM[k + 10]; z = RM[k + 2] * x0 + RM[k + 5] * y0 + RM[k + 8] * z0 + RM[k + 11]; a = RM[k] * a0 + RM[k + 3] * b0 + RM[k + 6] * c0; b = RM[k + 1] * a0 + RM[k + 4] * b0 + RM[k + 7] * c0; c = RM[k + 2] * a0 + RM[k + 5] * b0 + RM[k + 8] * c0; }
      else if (B.tw[i] > 0) { const w = B.tw[i] * 0.0085; x += te[8] * w; y += te[9] * w; z += te[10] * w; }   // 두덩이 엄지 쪽으로 볼록
      P[o] = x * sx; P[o + 1] = y; P[o + 2] = z; N[o] = a * sx; N[o + 1] = b; N[o + 2] = c;
    }
    const W = B.W, S = H.wb || (H.wb = new Float32Array(W.length * 6));
    for (let i = 0; i < W.length; i++) { const o = W[i] * 3, k = i * 6; S[k] = P[o]; S[k + 1] = P[o + 1]; S[k + 2] = P[o + 2]; S[k + 3] = N[o]; S[k + 4] = N[o + 1]; S[k + 5] = N[o + 2]; }
    if (H.ax) { const t = H.ax; H.wx = 9; bendWrist(H, t[0], t[1], t[2]); }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }
  // 손목 휨: (ax, ay, az) = 손 좌표에서 본 아래팔 방향. 손바닥 뒤쪽이 공처럼 튀어나오지 않게 장갑 목과 한 줄로 이음(손목이 1도 넘게 움직인 때만 계산)
  function bendWrist(H, ax, ay, az) {
    const t = H.ax || (H.ax = [0, 0, 1]);
    if (Math.abs(ax - t[0]) + Math.abs(ay - t[1]) + Math.abs(az - t[2]) < 0.018 && H.wx !== 9) return;
    H.wx = 0; t[0] = ax; t[1] = ay; t[2] = az;
    const W = handBind().W, S = H.wb, g = H.mesh.geometry, P = g.attributes.position.array, N = g.attributes.normal.array, l = Math.hypot(ax, ay), nx = l > 1e-4 ? -ay / l : 1, ny = l > 1e-4 ? ax / l : 0, th = Math.min(1.25, Math.atan2(l, az));
    for (let i = 0; i < W.length; i++) {
      const o = W[i] * 3, k = i * 6, z0 = S[k + 2]; let w = Math.max(0, Math.min(1, (0.02 - z0) / 0.034)); w = w * w * (3 - 2 * w);
      const c = Math.cos(th * w), s = Math.sin(th * w), c1 = 1 - c;
      for (let q = 0; q < 6; q += 3) {
        const x = S[k + q], y = S[k + q + 1], z = S[k + q + 2], d = (nx * x + ny * y) * c1, X = x * c + ny * z * s + nx * d, Y = y * c - nx * z * s + ny * d, Z = z * c + (nx * y - ny * x) * s;
        if (q) { N[o] = X; N[o + 1] = Y; N[o + 2] = Z; } else { P[o] = X; P[o + 1] = Y; P[o + 2] = Z; }
      }
    }
    g.attributes.position.needsUpdate = true; g.attributes.normal.needsUpdate = true;
  }
  let _hOne = null, _hE = null;
  const _hD = [0, 0];
  // pose: grip(손잡이) · fore(총열 덮개 받침) · fist(주먹) · nade(수류탄 감싸기)
  function buildArm(parent, hand, elbow, left, pose) {
    const M = getArmMat();
    const fwd = new THREE.Vector3().subVectors(hand, elbow); const len = Math.max(0.16, fwd.length()); fwd.normalize();
    let right = new THREE.Vector3().crossVectors(new THREE.Vector3(0, 1, 0), fwd); if (right.lengthSq() < 1e-5) right.set(1, 0, 0); right.normalize();
    const up = new THREE.Vector3().crossVectors(fwd, right).normalize();
    const root = new THREE.Group(); root.position.copy(elbow);
    root.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(right, up, fwd));
    // 둥근 주름 소매(16~24각) + 접어 올린 커프스 단 + 어두운 단면 마감
    const sl = len - 0.055;
    const sleeve = new THREE.Mesh(sleeveGeo("code", sl, 0.039, 0.029, true), M.sleeve);
    const fold = new THREE.Mesh(aGeo("fold18", () => new THREE.TorusGeometry(0.0305, 0.0075, LIGHT ? 7 : 10, LIGHT ? 16 : 22)), M.cuff);
    fold.position.z = sl - 0.010;
    const cap = new THREE.Mesh(aGeo("slcap16", () => new THREE.CircleGeometry(0.041, 16)), M.capDark);
    cap.position.z = 0.0008; sleeve.add(cap);
    root.add(sleeve, fold);
    root.userData.sleeve = sleeve; root.userData.fold = fold; root.userData.sl = sl;
    // 관절 장갑 손
    const hd = buildSculptedHand(left, pose);
    hd.group.position.z = len - 0.038;
    root.add(hd.group);
    root.userData.handObj = hd;
    parent.add(root);
    return root;
  }
  // 12/22 BK '총열에 손이 왜 완벽하게 안 붙지?': 손가락 각도 하나를 여섯 총이 같이 쓰니 손끝만 닿고 손바닥이 떴음 → 총마다 표면을 재서 맞춘 값.
  // p = 쥐는 자리, al = 손가락 방향, pa = 손바닥이 보는 쪽, f = 손가락 넷의 마디 굽힘, tr = 엄지 세 마디. 총 모양이 바뀌면 tools/isle_grip_fit.mjs 로 다시 잼
  const LEFT_GRIP = {
    rifle: { p: [0.0396, 0.0066, -0.2921], al: [0.726, -0.088, -0.682], pa: [0.12, 0.993, 0], f: [[0.99, 0.58, 0.4], [1.45, 0.4, 0.08], [1.45, 0.7, 0.08], [1.45, 1.2, 0.08]], tr: [[0, 0, 0], [0.1, -0.5, 0], [0.1, -0.25, 0]] },
    smg: { p: [0.0374, 0.0263, -0.2096], al: [0.825, 0, -0.565], pa: [0, 1, 0], f: [[0.91, 0.92, 0.08], [1.45, 0.28, 0.52], [1.45, 0.62, 0.08], [1.45, 0.76, 0.08]], tr: [[0, -0.6, 0], [0.6, 0, 0], [0.1, 0, 0]] },
    battle: { p: [0.0392, 0.0212, -0.279], al: [0.726, -0.088, -0.682], pa: [0.12, 0.993, 0], f: [[1.01, 0.12, 1.1], [1.45, 0.32, 1.1], [1.45, 0.84, 0.08], [1.45, 1.1, 0.08]], tr: [[0.4, -0.7, 0], [-0.1, -0.2, 0], [0.1, -0.1, 0]] },
    carbine: { p: [0.0388, 0.0145, -0.2521], al: [0.726, -0.088, -0.682], pa: [0.12, 0.993, 0], f: [[0.89, 0.7, 0.76], [1.45, 0.36, 0.84], [1.45, 0.78, 0.08], [1.45, 1.1, 0.08]], tr: [[0, -0.5, 0], [0, -0.1, 0], [0, -0.05, 0]] },
    shotgun: { p: [0.0499, -0.0069, -0.3507], al: [0.825, 0, -0.565], pa: [0, 1, 0], f: [[1.37, 0.12, 1.1], [1.45, 0.78, 0.08], [1.45, 0.94, 0.08], [1.45, 1.2, 0.08]], tr: [[0, -0.8, 0], [0.3, 0.1, 0], [0, 0.05, 0]] },
    sniper: { p: [0.0402, -0.0152, -0.389], al: [0.726, -0.088, -0.682], pa: [0.12, 0.993, 0], f: [[0.57, 1.38, 0.08], [1.45, 0.54, 0.54], [1.45, 0.94, 0.08], [1.45, 1.2, 0.08]], tr: [[0.2, -0.8, 0], [0, 0, 0], [0.1, 0, 0]] },
    marksman: { p: [0.0384, 0.0113, -0.3725], al: [0.692, -0.083, -0.717], pa: [0.12, 0.993, 0], f: [[0.89, 0.72, 0.7], [1.45, 0.4, 0.62], [1.45, 0.86, 0.08], [1.45, 1.38, 0.08]], tr: [[-0.1, 0.3, 0], [0.4, -0.1, 0], [0.4, -0.05, 0]] },
    lmg: { p: [0.0378, -0.0009, -0.3425], al: [0.692, -0.083, -0.717], pa: [0.12, 0.993, 0], f: [[0.77, 0.64, 0.76], [1.37, 0.34, 0.76], [1.45, 0.68, 0.08], [1.45, 1.06, 0.08]], tr: [[-0.2, 0.9, 0], [0.7, -0.4, 0], [0.3, -0.2, 0]] },
    twin: { p: [0.0382, 0.0231, -0.2025], al: [0.692, -0.083, -0.717], pa: [0.12, 0.993, 0], f: [[0.85, 0.12, 1.1], [1.35, 0.44, 0.78], [1.45, 0.7, 0.08], [1.45, 1.06, 0.08]], tr: [[0, 0.4, 0], [0.3, -0.1, 0], [0.4, -0.05, 0]] },
  };
  Object.assign(HAND_POSE, {
    bowL: { f: [[1.0, 1.05, 0.6], [1.12, 1.15, 0.66], [1.18, 1.2, 0.7], [1.24, 1.25, 0.74]], tr: [[0.3, 0.35, 0], [0.2, 0.2, 0], [0.15, 0.1, 0]], sp: [0.04, 0, -0.02, -0.05] },
    bowR: { f: [[0.72, 1.38, 0.95], [0.74, 1.4, 0.95], [0.78, 1.42, 0.95], [1.25, 1.45, 1]], tr: [[0.2, -0.1, 0], [0.3, 0.2, 0], [0.3, 0.2, 0]], sp: [0.05, -0.02, -0.03, -0.05] },
    oarR: { f: [[1.02, 1.2, 0.8], [1.06, 1.22, 0.82], [1.1, 1.24, 0.84], [1.14, 1.26, 0.86]], tr: [[0.3, 0.45, 0], [0.3, 0.3, 0], [0.3, 0.2, 0]], sp: [0.03, 0, -0.02, -0.04] },
  });
  for (const id of Object.keys(LEFT_GRIP)) HAND_POSE["fore_" + id] = { f: LEFT_GRIP[id].f, tr: LEFT_GRIP[id].tr, sp: HAND_POSE.fore.sp };
  // 12/26 활·노를 쥐는 자리(총 좌표 m)와 손 방향
  const SPEC_GRIP = {
    bowL: { o: [-0.006, -0.012, 0.012], al: [0.3, 0.05, -1], pa: [1, 0, 0.3] },
    bowR: { o: [0.012, -0.012, 0.036], al: [-0.3, 0.02, -1], pa: [-1, 0, 0.3] },
    oarL: { o: [-0.002, -0.012, -0.32], al: [0.945, -0.159, -0.287], pa: [0.166, 0.986, 0] },
    oarR: { o: [0.007, 0.01, -0.02], al: [0.763, -0.579, -0.287], pa: [-0.605, -0.796, 0] },
  };
  // 기존 모델의 팔(남색)은 떼고, 손이 있던 자리에 우리 팔을 붙임. 총구 끝은 실제 총 끝 꼭짓점으로 계산
  function rebuildArms(g, id) {
    const old = [];
    for (const c of g.children) {
      const m0 = c.children && c.children[0];
      if (c.isGroup && m0 && m0.isMesh && m0.material && m0.material.color && m0.material.color.getHex() === 0x1e293b) old.push(c);
    }
    old.forEach(r => g.remove(r));
    const hands = old.map(r => {
      const hg = r.children.find(x => x.isGroup);
      const fwd = new THREE.Vector3(0, 0, 1).applyQuaternion(r.quaternion);
      const hand = r.position.clone().addScaledVector(fwd, hg ? hg.position.z : 0.3);
      return { hand, elbow: r.position.clone(), left: hand.x < -0.004 || r.position.x < -0.1 };
    });
    if (id === "bow" && getFpRig()) {
      const X = g.userData.bow, c = v => new THREE.Vector3(...v).applyMatrix4(X.m);
      const gl = SPEC_GRIP.bowL, gr = SPEC_GRIP.bowR; ikMark(g, "L", c([X.gx + gl.o[0], X.gy + gl.o[1], X.gz + gl.o[2]]), c(gl.al).toArray(), c(gl.pa).toArray(), "bowL"); ikMark(g, "R", new THREE.Vector3(gr.o[0], gr.o[1], X.gz + X.rest + gr.o[2]), gr.al, gr.pa, "bowR"); return 2;
    }
    if (id === "oar" && getFpRig()) { for (const sd of ["L", "R"]) { const q = SPEC_GRIP["oar" + sd]; ikMark(g, sd, new THREE.Vector3(...q.o), q.al, q.pa, "oarR"); } return 2; }
    const go = GRIP_OFF[id]; if (go) for (const hd of hands) if (!hd.left) hd.hand.add(new THREE.Vector3(go[0], go[1], go[2]));   // 리볼버: 손을 실린더 아래 손잡이로 내림(실린더가 보이게)
    for (const hd of hands) {
      // 팔꿈치를 화면 아래 바깥쪽으로 조금 더 빼서 팔뚝이 보이게
      const e = hd.elbow.clone(); e.x += 0.12; e.y -= 0.16; e.z += 0.12;
      const h = hd.hand.clone(), fo = g.userData.fore;
      if (hd.left && !HANDGUN[id]) {
        // 왼 장갑은 총열 덮개 바로 아래, 소매는 화면 왼쪽 아래 모서리에서 비스듬히 들어옴
        // 왼팔: 총 아래로 거의 곧게 내려 장갑+소매 끝만 화면에 남김(팔꿈치는 화면 밖 아래, 저격총에서도 화면을 가로지르지 않게)
        // 손을 손잡이 앞 LEFT_AHEAD m(덮개 아래, 화면에서 가까운 곳)로 당겨, 아래로 내린 팔이 금방 화면 밖으로 나가게
        // 2차: 왼손은 총열 덮개(펌프·앞총몸) 아래 가운데를 받침
        const rh = hands.find(o => !o.left);
        if (fo) { h.z = fo.z; h.y = fo.y - 0.016; h.x = -0.016; }
        else if (rh) { h.z = rh.hand.z - (LEFT_AHEAD[id] || 0.2); h.x -= 0.012; }
        e.set(h.x - 0.07, h.y - 0.36, h.z + 0.5);
      }
      // 3차(방법 바꿈): 팔뚝 원통은 그리지 않고 장갑 + 손목·소매 끝 5cm 정도만. 팔 방향은 아래·뒤(잘린 끝이 화면 쪽을 안 보게)
      if (hd.left && HANDGUN[id]) { const rh = hands.find(o => !o.left); if (rh) { h.copy(rh.hand).add(new THREE.Vector3(-0.006, -0.006, -0.008)); e.copy(h).add(new THREE.Vector3(-0.12, -0.2, 0.2)); } }   // 권총: 왼손이 오른손 아래를 받치는 두 손 자세
      if (getFpRig()) {   // 뼈대 팔: 손 자리에 표식만 두고, 매 프레임 진짜 팔이 이 표식을 잡음
        const pg = hd.left && HANDGUN[id];
        const lg = hd.left && LEFT_GRIP[id];
        if (HANDGUN[id] && !(hd.left && LEFT_GRIP[id])) { const sd = hd.left ? "L" : "R", q = PISTOL_GRIP[sd], c = PISTOL_GRIP.c[id], k = 1 / vmScale(id); ikMark(g, sd, h.set((hd.left ? -c[0] : c[0]) + q.o[0] * k, (hd.left ? -0.022 : -0.012) + q.o[1] * k, c[1] + q.o[2] * k), q.al, q.pa, "pg" + sd); continue; }
        if (lg) { ikMark(g, "L", h.set(...lg.p), lg.al, lg.pa, "fore_" + id); continue; }
        if (id === "shotgun" && !hd.left) { ikMark(g, "R", h.set(-0.002, -0.01, 0.07), [-0.3, -0.6, -0.75], [-0.9, 0.4, 0], "neck"); continue; }   // 12/23: 개머리판 목을 아래로 감아쥠(장전할 때 총이 혼자 떠 보이던 것)
        ikMark(g, hd.left ? "L" : "R", h, hd.left ? [1, 0.12, -0.3] : [-0.12, 0.12, -1], hd.left ? [-0.12, 1, 0] : [-1, 0, -0.12], hd.left ? "fore" : "trig");
        continue;
      }
      const dir = new THREE.Vector3().subVectors(e, h); dir.y = Math.min(dir.y, -0.12); dir.z = Math.max(dir.z, 0.12); dir.normalize();
      e.copy(h).addScaledVector(dir, 0.17);
      const arm = buildArm(g, h, e, hd.left, hd.left ? (HANDGUN[id] ? "grip" : "fore") : "grip");
      if (hd.left) g.userData.leftArm = arm; else g.userData.rightArm = arm;
    }
    return hands.length;
  }
  // ───────── 1인칭 뼈대 팔(12/13 BK '팔모양이 왜이래?' → 병사 모델의 진짜 팔·손) ─────────
  // soldier.glb 를 복제해 팔·손 삼각형만 남기고(어깨·몸통·머리·다리는 버림) 카메라에 붙임. 어깨는 화면 아래 바깥.
  // 매 프레임 두 뼈 IK(위팔·아래팔)로 손목을 총 안의 표식(오른손 손잡이·왼손 총열 덮개)으로 보내고, 손 방향·손가락 굽힘을 줌.
  // 총 그룹 안의 표식을 따르므로 반동·조준·장전·달리기 흔들림을 그대로 탐. ?arms=code 면 예전 코드 팔.
  const ARMS = QS.get("arms") === "code" ? "code" : "rig";
  let fpRig = null, fpSkinU = null;
  const FP_S = 1.0;   // 팔 크기(사람 1.0 기준)
  function getFpRig() {
    if (fpRig !== null) return fpRig || null;
    if (ARMS !== "rig" || !SOLDIER || !window.THREE_EXT || !window.THREE_EXT.SkeletonUtils || !camera) return null;
    fpRig = false;
    try {
      initIkTmp();
      if (SOLDIER_MIX) { fpRig = buildMeshyFp() || false; return fpRig || null; }
      const root = window.THREE_EXT.SkeletonUtils.clone(SOLDIER.scene);
      const B = {}; root.traverse(o => { if (o.isBone) B[o.name] = o; });
      const tone = new THREE.Color(UNIFORM_TONE[0][0]).multiplyScalar(1.45), glove = new THREE.Color("#3a2f25");   // 소매 = 봇 상의와 같은 올리브, 손 = 짙은 갈색 장갑
      const meshes = [];
      root.traverse(o => {
        if (!o.isMesh) return;
        if (!/Arms_[12]$/.test(o.name)) { o.visible = false; return; }
        const g = o.geometry.clone(), si = g.attributes.skinIndex, sw = g.attributes.skinWeight, n = si.count, cls = new Uint8Array(n), col = new Float32Array(n * 3);
        const names = o.skeleton.bones.map(b => b.name);
        for (let i = 0; i < n; i++) {
          let best = -1, bi = 0;
          for (let k = 0; k < 4; k++) { const w = sw["get" + "XYZW"[k]](i); if (w > best) { best = w; bi = si["get" + "XYZW"[k]](i); } }
          const nm = names[bi] || "";
          cls[i] = /hand|f_|thumb|leaf/.test(nm) ? 2 : /upper_arm|forearm/.test(nm) ? 1 : 0;
          const c = cls[i] === 2 ? glove : tone; col[i * 3] = c.r; col[i * 3 + 1] = c.g; col[i * 3 + 2] = c.b;
        }
        const idx = g.index.array, keep = [];
        for (let t = 0; t < idx.length; t += 3) if (cls[idx[t]] && cls[idx[t + 1]] && cls[idx[t + 2]]) keep.push(idx[t], idx[t + 1], idx[t + 2]);
        g.setIndex(keep); g.setAttribute("color", new THREE.BufferAttribute(col, 3));
        o.geometry = g;
        const m = o.material.clone(); m.color.set("#ffffff"); m.vertexColors = true; m.roughness = 0.88; m.metalness = 0;
        if (/Arms_2$/.test(o.name)) m.map = null;   // 손가락 끝(맨살 → 장갑)
        if (envMap) { m.envMap = envMap; m.envMapIntensity = 0.35; }
        o.material = m; o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false;
        meshes.push(o);
      });
      if (meshes.length < 1 || !B["DEF-upper_armR"] || !B["DEF-handL"]) return null;
      root.updateMatrixWorld(true);
      const rq = new THREE.Quaternion();
      const side = s => {
        const ua = B["DEF-upper_arm" + s], fa = B["DEF-forearm" + s], hd = B["DEF-hand" + s];
        const fing = ["index", "middle", "ring", "pinky"].map(f => [1, 2, 3].map(j => B[`DEF-f_${f}0${j}${s}`]).filter(Boolean));
        const thumb = [1, 2, 3].map(j => B[`DEF-thumb0${j}${s}`]).filter(Boolean);
        const chain = [ua, fa, hd, ...fing.flat(), ...thumb];
        const hp = hd.getWorldPosition(new THREE.Vector3()), mp = B["DEF-f_middle01" + s].getWorldPosition(new THREE.Vector3());
        return { ua, fa, hd, fing, thumb, chain, rest: chain.map(b => b.quaternion.clone()), uaPos: ua.position.clone(),
          hq: hd.getWorldQuaternion(rq).clone(), along: mp.sub(hp).normalize(), palm: new THREE.Vector3(0, 1, 0),   // 이 모델의 손 뼈 기준 손바닥 쪽(+y, 사진으로 확인)
          sh: ua.getWorldPosition(new THREE.Vector3()) };
      };
      const R = side("R"), L = side("L");
      root.rotation.y = Math.PI; root.scale.setScalar(FP_S);
      root.userData.fp = true; root.visible = false;
      camera.add(root);
      fpRig = { root, R, L, meshes };
      placeFpRig();
      return fpRig;
    } catch (e) { console.warn("fp arms", e); fpRig = false; return null; }
  }
  // 12/19 1인칭 손·팔 사실화: 3마디 부드러운 손가락 굽힘 + 손등 굴곡·손가락 사이 홈 조각 + 매끄러운 법선 재계산
  const FP_CURL = { k1: 0.42, a1: 1.08, k2: 0.66, a2: 0.85, k3: 0.84, a3: 0.55 };
  function curlFpHand(meshes, hi, hp, along, palm) {
    const n = new THREE.Vector3().crossVectors(along, palm).normalize();
    const q = new THREE.Quaternion(), v = new THREE.Vector3(), d = new THREE.Vector3();
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    for (const o of meshes) {
      const g = o.geometry, p0 = g.attributes.position, pa = new THREE.BufferAttribute(new Float32Array(p0.count * 3), 3), si = g.attributes.skinIndex, sw = g.attributes.skinWeight;
      for (let i = 0; i < p0.count; i++) pa.setXYZ(i, p0.getX(i), p0.getY(i), p0.getZ(i));   // 양자화(정수) 좌표 → 실수(굽힌 손가락이 범위를 넘지 않게)
      const toW = restMat(o, o.skeleton.bones[hi]), toL = toW.clone().invert(), list = []; let L = 0, wLo = 1e9, wHi = -1e9;
      for (let i = 0; i < pa.count; i++) {
        let w = 0; for (let k = 0; k < 4; k++) if (si["get" + "XYZW"[k]](i) === hi) w += sw["get" + "XYZW"[k]](i);
        if (w < 0.5) continue;
        v.fromBufferAttribute(pa, i).applyMatrix4(toW); d.copy(v).sub(hp);
        const t = d.dot(along), lat = d.dot(n);
        list.push([i, t, lat]); L = Math.max(L, t);
        if (t > 0.03) { wLo = Math.min(wLo, lat); wHi = Math.max(wHi, lat); }
      }
      const K1 = hp.clone().addScaledVector(along, L * FP_CURL.k1);
      const K2 = hp.clone().addScaledVector(along, L * FP_CURL.k2);
      const K3 = hp.clone().addScaledVector(along, L * FP_CURL.k3);
      for (const [i, t, lat] of list) {
        const u = t / (L || 1), lf = wHi > wLo ? (lat - wLo) / (wHi - wLo) : 0.5;
        v.fromBufferAttribute(pa, i).applyMatrix4(toW);
        // 손등 굴곡(중앙이 살짝 볼록) + 손가락 네 마디 사이 얕은 골
        if (u > 0.22 && u < 0.96) {
          const arch = Math.sin(Math.PI * lf) * Math.sin(Math.PI * Math.min(1, Math.max(0, (u - 0.22) / 0.52))) * 0.0055;
          v.addScaledVector(palm, -arch);
        }
        if (u > 0.46) {
          const f4 = lf * 4, valley = 1 - sm(0.06, 0.24, Math.abs(f4 - Math.round(f4)));
          if (f4 > 0.5 && f4 < 3.5) v.addScaledVector(palm, valley * 0.0042);
        }
        // 3단 부드러운 관절 굽힘(각진 꺾임 대신 연속 곡선)
        const c3 = sm(FP_CURL.k3 - 0.07, FP_CURL.k3 + 0.12, u);
        const c2 = sm(FP_CURL.k2 - 0.08, FP_CURL.k2 + 0.12, u);
        const c1 = sm(FP_CURL.k1 - 0.08, FP_CURL.k1 + 0.14, u);
        if (c3 > 0) { q.setFromAxisAngle(n, FP_CURL.a3 * c3); v.sub(K3).applyQuaternion(q).add(K3); }
        if (c2 > 0) { q.setFromAxisAngle(n, FP_CURL.a2 * c2); v.sub(K2).applyQuaternion(q).add(K2); }
        if (c1 > 0) { q.setFromAxisAngle(n, FP_CURL.a1 * c1); v.sub(K1).applyQuaternion(q).add(K1); }
        v.applyMatrix4(toL);
        pa.setXYZ(i, v.x, v.y, v.z);
      }
      g.setAttribute("position", pa);
      g.computeVertexNormals();
    }
  }
  // 12/19 8차 1인칭 팔: 저폴리곤 Meshy 3인칭 팔 메시 대신 뼈대(IK)에 둥근 주름 소매(16~24각) + 3마디 관절 장갑 손을 직접 부착
  function buildMeshyFp() {
    const root = window.THREE_EXT.SkeletonUtils.clone(SOLDIER.scene), B = mixBones(root), meshes = [];
    root.traverse(o => { if (o.isMesh) o.visible = false; });   // 각진 3인칭 저폴리곤 메시 숨김(뼈대만 IK 로 사용)
    if (!B.RightArm || !B.LeftHand) return null;
    root.updateMatrixWorld(true);
    const M = getArmMat();
    fpSkinU = skinUniforms(root, 0.08, cosOf[ME]); fpSkinU.uHelOn.value = 0;
    const fpMet = !!(cosOf[ME] && cosOf[ME].suit && cosOf[ME].suit.glint);
    // 소매·커프스 재질에 군복 스킨 셰이더 연결(은빛·황금·사막 등 꾸미기 자동 반영)
    for (const k of ["sleeve", "cuff"]) {
      const mat = M[k];
      if (!mat.userData._fpSk) {
        mat.userData._fpSk = 1;
        mat.onBeforeCompile = sh => skinShader(sh, fpSkinU);
        mat.customProgramCacheKey = () => "fpSleeveSkV3";
        mat.needsUpdate = true;
      }
      if (mat.envMap) mat.envMapIntensity = fpMet ? 1.05 : 0.24;
    }
    const rq = new THREE.Quaternion(), zAx = new THREE.Vector3(0, 0, 1);
    const attachSeg = (bone, child, geo, mat, cuff) => {
      const p0 = bone.getWorldPosition(new THREE.Vector3()), p1 = child.getWorldPosition(new THREE.Vector3());
      const dir = p1.clone().sub(p0), len = dir.length(); dir.normalize();
      const g = new THREE.Group();
      const m = new THREE.Mesh(geo(len), mat); m.castShadow = false; m.receiveShadow = false; m.frustumCulled = false;
      g.add(m);
      if (!cuff) { m.scale.z = 1.9; m.position.z = -len * 0.9; }   // 12/22 윗팔은 어깨 뒤로 더 길게: 팔을 뻗을 때(핸들·저격) 어깨 쪽 뚫린 단면이 화면에 보이던 것
      if (cuff) {
        // 12/22 소매 끝을 손목 앞 9cm 에서 끊고 그 사이는 장갑 목(사수 눈에 장갑·손목이 먼저 보이게)
        const gl = new THREE.Mesh(gauntGeo(), M.hand);
        gl.position.z = len; gl.castShadow = false; gl.receiveShadow = false; gl.frustumCulled = false; g.add(gl);
      }
      if (cuff && !isLowDev()) {
        const cf = new THREE.Mesh(aGeo("fpCuff", () => new THREE.TorusGeometry(0.0305, 0.0066, LIGHT ? 7 : 10, LIGHT ? 16 : 22)), M.cuff);
        cf.position.z = len - 0.092; cf.frustumCulled = false; g.add(cf); meshes.push(cf);
        const cap = new THREE.Mesh(aGeo("fpCap", () => new THREE.CircleGeometry(0.039, 16)), M.capDark);
        cap.position.z = 0.001; cap.frustumCulled = false; g.add(cap);
      }
      g.position.copy(p0);
      g.quaternion.setFromUnitVectors(zAx, dir);
      root.add(g); g.updateMatrixWorld(true);
      bone.attach(g);
      meshes.push(m);
    };
    const side = (S, sx) => {
      const ua = B[S + "Arm"], fa = B[S + "ForeArm"], hd = B[S + "Hand"], left = S === "Left";
      const ep = fa.getWorldPosition(new THREE.Vector3()), hp = hd.getWorldPosition(new THREE.Vector3());
      const along = hp.clone().sub(ep).normalize();
      const palm = new THREE.Vector3(-sx, 0, 0).addScaledVector(along, sx * along.x).normalize();
      // 윗팔·아래팔 둥근 주름 소매 부착(약한 기기는 아래팔 1메시만, 윗팔은 화면 밖이라 생략해 그리기 호출 절감)
      if (!isLowDev()) attachSeg(ua, fa, l => sleeveGeo("ua" + S, l * 1.04, 0.048, 0.042, false), M.sleeve, false);
      attachSeg(fa, hd, l => sleeveGeo("fa" + S, Math.max(0.12, l - 0.086), 0.042, 0.030, true), M.sleeve, true);
      // 관절 장갑 손 부착(로컬 +z = along, -y = palm 로 정렬)
      const handObj = buildSculptedHand(left, left ? "fore" : "trig");
      const hGrp = handObj.group;
      const hx = new THREE.Vector3().crossVectors(along, palm).normalize();
      const hy = new THREE.Vector3().copy(palm).negate();
      hGrp.position.copy(hp);
      hGrp.quaternion.setFromRotationMatrix(new THREE.Matrix4().makeBasis(hx, hy, along));
      hGrp.scale.setScalar(0.92);
      hGrp.traverse(o => { if (o.isMesh) { o.castShadow = false; o.receiveShadow = false; o.frustumCulled = false; } });
      root.add(hGrp); hGrp.updateMatrixWorld(true);
      hd.attach(hGrp);
      return { S, hp, ep, ua, fa, hd, handObj, fing: [], thumb: [], chain: [ua, fa, hd], rest: [ua, fa, hd].map(b => b.quaternion.clone()), uaPos: ua.position.clone(),
        hq: hd.getWorldQuaternion(rq).clone(), along, palm, sh: ua.getWorldPosition(new THREE.Vector3()) };
    };
    const R = side("Right", -1), L = side("Left", 1);
    root.rotation.y = Math.PI; root.scale.setScalar(FP_S);
    root.userData.fp = true; root.visible = false;
    camera.add(root);
    const r = fpRig = { root, R, L, meshes };
    try { clothFxArms(M, meshes); } catch (e) { console.warn("cloth arms", e); }   // 12/22 소매 직조·접힌 단 그늘 + 가죽 장갑
    placeFpRig();
    return r;
  }
  // 12/19 1인칭 장갑·소매 실사 텍스처(아래 절반: 립스톱 올리브 소매 주름·접힌 단 봉제선 / 위 절반: 가죽 전술 장갑 손등 마디·손가락 관절 주름·손목 띠)
  let _fpArmT = null;
  function fpArmTex() {
    if (_fpArmT) return _fpArmT;
    const sz = LIGHT ? 256 : 512, sc = sz / 512;
    const cC = document.createElement("canvas"); cC.width = cC.height = sz;
    const hC = document.createElement("canvas"); hC.width = hC.height = sz;
    const rC = document.createElement("canvas"); rC.width = rC.height = sz;
    const cg = cC.getContext("2d"), hg = hC.getContext("2d"), rg = rC.getContext("2d");
    // 기본 바탕(버텍스 색과 곱해지므로 밝은 중립)
    cg.fillStyle = "#e8e8e6"; cg.fillRect(0, 0, sz, sz);
    hg.fillStyle = "#808080"; hg.fillRect(0, 0, sz, sz);
    rg.fillStyle = "#e6e6e6"; rg.fillRect(0, 0, sz, sz);
    // ── 아래 절반 (y = sz*0.5..sz): 군복 소매 립스톱 직조 + 대각선 주름 + 걷어 올린 소매 단 봉제선 ──
    const half = sz * 0.5;
    cg.strokeStyle = "rgba(0,0,0,0.06)"; cg.lineWidth = 1;
    hg.strokeStyle = "rgba(155,155,155,0.45)"; hg.lineWidth = 1;
    for (let i = 0; i < sz; i += Math.max(4, (6 * sc) | 0)) {
      cg.beginPath(); cg.moveTo(i, half); cg.lineTo(i, sz); cg.stroke();
      hg.beginPath(); hg.moveTo(i, half); hg.lineTo(i, sz); hg.stroke();
    }
    for (let y = half; y < sz; y += Math.max(4, (6 * sc) | 0)) {
      cg.beginPath(); cg.moveTo(0, y); cg.lineTo(sz, y); cg.stroke();
      hg.beginPath(); hg.moveTo(0, y); hg.lineTo(sz, y); hg.stroke();
    }
    // 소매 접힘 주름(부드러운 명암·요철 띠)
    for (let i = 0; i < 9; i++) {
      const y0 = half + (28 + i * 24) * sc;
      const gr = hg.createLinearGradient(0, y0 - 8 * sc, 0, y0 + 10 * sc);
      gr.addColorStop(0, "rgba(70,70,70,0.42)"); gr.addColorStop(0.5, "rgba(182,182,182,0.42)"); gr.addColorStop(1, "rgba(128,128,128,0)");
      hg.fillStyle = gr; hg.fillRect(0, y0 - 8 * sc, sz, 18 * sc);
      cg.fillStyle = "rgba(0,0,0,0.08)"; cg.fillRect(0, y0 - 2 * sc, sz, 4 * sc);
    }
    // 소매 단 이중 박음질(v ~ 0.42 → y ~ half + 36*sc)
    for (const sy of [half + 16 * sc, half + 46 * sc]) {
      cg.strokeStyle = "rgba(0,0,0,0.28)"; cg.lineWidth = 2.5 * sc; cg.setLineDash([6 * sc, 4 * sc]);
      cg.beginPath(); cg.moveTo(0, sy); cg.lineTo(sz, sy); cg.stroke(); cg.setLineDash([]);
      hg.strokeStyle = "#404040"; hg.lineWidth = 3 * sc; hg.beginPath(); hg.moveTo(0, sy); hg.lineTo(sz, sy); hg.stroke();
    }
    // ── 위 절반 (y = 0..half): 전술 장갑 가죽 결 + 손목 벨크로 + 4개 너클 보호대 + 손가락 마디 주름 ──
    rg.fillStyle = "#b8b8b8"; rg.fillRect(0, 0, sz, half);   // 장갑: 천보다 약간 매끈한 가죽 반사
    // 가죽 미세 알갱이
    for (let i = 0; i < (LIGHT ? 800 : 2200); i++) {
      const x = (i * 73 + 17) % sz, y = (i * 41 + 9) % (half | 0);
      hg.fillStyle = i % 2 ? "rgba(154,154,154,0.35)" : "rgba(102,102,102,0.35)";
      hg.fillRect(x, y, 2 * sc, 2 * sc);
    }
    // 손목 조임 띠(y = half - 36*sc .. half)
    hg.fillStyle = "#b4b4b4"; hg.fillRect(0, half - 34 * sc, sz, 28 * sc);
    cg.fillStyle = "rgba(0,0,0,0.22)"; cg.fillRect(0, half - 36 * sc, sz, 4 * sc);
    // 손등 4개 너클 보호대(y ~ 0.30*sz)
    for (let f = 0; f < 4; f++) {
      const cx = (f + 0.5) * (sz / 4), cy = half * 0.62, rx = sz * 0.095, ry = half * 0.11;
      const kg = hg.createRadialGradient(cx, cy, 2 * sc, cx, cy, rx);
      kg.addColorStop(0, "#ececec"); kg.addColorStop(0.7, "#b6b6b6"); kg.addColorStop(1, "#666666");
      hg.fillStyle = kg; hg.beginPath(); hg.ellipse(cx, cy, rx, ry, 0, 0, Math.PI * 2); hg.fill();
      rg.fillStyle = "#8c8c8c"; rg.beginPath(); rg.ellipse(cx, cy, rx * 0.85, ry * 0.85, 0, 0, Math.PI * 2); rg.fill();
      cg.strokeStyle = "rgba(255,255,255,0.12)"; cg.lineWidth = 1.8 * sc; cg.beginPath(); cg.ellipse(cx, cy, rx * 0.9, ry * 0.9, 0, 0, Math.PI * 2); cg.stroke();
    }
    // 4개 손가락 구분 골 + 손가락 마디 주름(y = 0 .. half*0.52)
    for (let f = 1; f < 4; f++) {
      const fx = f * (sz / 4);
      hg.strokeStyle = "#2c2c2c"; hg.lineWidth = 5 * sc; hg.beginPath(); hg.moveTo(fx, 0); hg.lineTo(fx, half * 0.56); hg.stroke();
      cg.strokeStyle = "rgba(0,0,0,0.42)"; cg.lineWidth = 4 * sc; cg.beginPath(); cg.moveTo(fx, 0); cg.lineTo(fx, half * 0.56); cg.stroke();
    }
    for (const jy of [half * 0.18, half * 0.34, half * 0.48]) {
      hg.strokeStyle = "#484848"; hg.lineWidth = 3 * sc; hg.beginPath(); hg.moveTo(0, jy); hg.lineTo(sz, jy); hg.stroke();
      hg.strokeStyle = "#b8b8b8"; hg.lineWidth = 2 * sc; hg.beginPath(); hg.moveTo(0, jy + 3 * sc); hg.lineTo(sz, jy + 3 * sc); hg.stroke();
      cg.strokeStyle = "rgba(0,0,0,0.22)"; cg.lineWidth = 2 * sc; cg.beginPath(); cg.moveTo(0, jy); cg.lineTo(sz, jy); cg.stroke();
    }
    const map = new THREE.CanvasTexture(cC); map.colorSpace = THREE.SRGBColorSpace; map.wrapS = map.wrapT = THREE.ClampToEdgeWrapping;
    const norm = heightToNormTex(hC, 1.5, 1); norm.wrapS = norm.wrapT = THREE.ClampToEdgeWrapping;
    const rough = new THREE.CanvasTexture(rC); rough.wrapS = rough.wrapT = THREE.ClampToEdgeWrapping;
    return (_fpArmT = { map, norm, rough });
  }
  // 12/15 '팔이 임시 같다' → 12/19 손가락 마디·손등 굴곡·장갑 주름/봉제선·소매 접힘 실사화 + 매끄러운 법선 재계산
  function dressFpArms(meshes, R, L) {
    const C = h => new THREE.Color(h);
    const OLIVE = C("#454d31"), OLIVE_D = C("#30371f"), CUFF = C("#545c3c"), SEAM = C("#323820"), GLOVE = C("#1e201d"), GLOVE_K = C("#30342e"), GLOVE_P = C("#151714"), STRAP = C("#10110f");
    const v = new THREE.Vector3(), nv = new THREE.Vector3(), tmp = new THREE.Color(), d = new THREE.Vector3(), rPerp = new THREE.Vector3();
    const hash = (x, y, z) => { const h = Math.sin(x * 127.1 + y * 311.7 + z * 74.7) * 43758.5453; return h - Math.floor(h); };
    const sm = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const TARM = fpArmTex();
    for (const o of meshes) {
      const g = o.geometry; g.computeVertexNormals(); const pa = g.attributes.position, na = g.attributes.normal, si = g.attributes.skinIndex, sw = g.attributes.skinWeight, cls = o.userData.cls;
      const names = o.skeleton.bones.map(b => mixName(b.name)), n = pa.count, col = new Float32Array(n * 3), uvA = new Float32Array(n * 2);
      const RM = new Map(), rm = bi => { let e = RM.get(bi); if (!e) { const M = restMat(o, o.skeleton.bones[bi]); e = { M, Mi: M.clone().invert(), NM: new THREE.Matrix3().getNormalMatrix(M) }; RM.set(bi, e); } return e; };   // 뼈마다 쉬는 자세 행렬(꼭짓점 ↔ 세계)
      for (const A of [R, L]) { A._n = new THREE.Vector3().crossVectors(A.along, A.palm).normalize(); A._lo = 1e9; A._hi = -1e9; A._L = 0; }
      const sideOf = i => { let best = -1, bi = 0; for (let k = 0; k < 4; k++) { const w = sw["get" + "XYZW"[k]](i); if (w > best) { best = w; bi = si["get" + "XYZW"[k]](i); } } const nm = names[bi] || ""; return [/^Left/.test(nm) ? L : R, nm, rm(bi)]; };
      for (let i = 0; i < n; i++) {
        if (cls[i] !== 2) continue;
        const [A, , T] = sideOf(i); v.fromBufferAttribute(pa, i).applyMatrix4(T.M).sub(A.hp);
        const t = v.dot(A.along); A._L = Math.max(A._L, t);
        if (t > 0.03) { const w = v.dot(A._n); A._lo = Math.min(A._lo, w); A._hi = Math.max(A._hi, w); }
      }
      for (let i = 0; i < n; i++) {
        const [A, nm, T] = sideOf(i); let c = OLIVE, off = 0.0025;
        v.fromBufferAttribute(pa, i).applyMatrix4(T.M);
        nv.fromBufferAttribute(na, i).applyMatrix3(T.NM).normalize();
        let uu = 0.5, vv = 0.25;
        if (cls[i] === 2) {
          d.copy(v).sub(A.hp); const t = Math.min(1, Math.max(0, d.dot(A.along) / (A._L || 1))), up = -nv.dot(A.palm);
          const lf = A._hi > A._lo ? Math.min(1, Math.max(0, (d.dot(A._n) - A._lo) / (A._hi - A._lo))) : 0.5;
          uu = lf; vv = 0.52 + t * 0.46;   // 위 절반: 장갑 텍스처(손목 띠 → 너클 패드 → 4손가락 마디)
          if (t < 0.16) { c = tmp.copy(STRAP).lerp(GLOVE, sm(0.08, 0.16, t)); off = 0.0038 * (1 - sm(0.08, 0.16, t)); }
          else {
            c = tmp.copy(up > 0.15 ? GLOVE : GLOVE_P);
            if (up > 0.15 && t > 0.28 && t < 0.60) {
              const kn = sm(0.28, 0.38, t) * (1 - sm(0.52, 0.60, t));
              c.lerp(GLOVE_K, 0.85 * kn);
              off += 0.0032 * kn;   // 손등 너클 보호대 입체감
            }
            if (t > 0.44 && A._hi > A._lo) {
              const f = lf * 4, fr = Math.abs(f - Math.round(f));
              if (f > 0.5 && f < 3.5) c.multiplyScalar(0.5 + 0.5 * sm(0.04, 0.18, fr));
            }
          }
        } else if (/ForeArm$/.test(nm)) {
          const ax = d.copy(A.hp).sub(A.ep), lenSq = ax.lengthSq() || 1, u = Math.min(1, Math.max(0, v.clone().sub(A.ep).dot(ax) / lenSq));
          rPerp.copy(v).sub(A.ep).addScaledVector(ax, -u);
          uu = Math.atan2(rPerp.dot(A.palm), rPerp.dot(A._n)) / (Math.PI * 2) + 0.5;
          vv = u * 0.48;   // 아래 절반: 소매 직조·주름·접힌 단
          if (u > 0.66) {
            const b = Math.sin(Math.PI * Math.min(1, (u - 0.66) / 0.3));
            off = 0.0025 + 0.0085 * b;
            c = tmp.copy(CUFF).lerp(SEAM, 1 - sm(0.0, 0.35, b));
            if (Math.abs(u - 0.81) < 0.022) c.lerp(SEAM, 0.55);
          } else c = tmp.copy(OLIVE).lerp(OLIVE_D, 0.32 * sm(0.48, 0.66, u));
        } else {
          uu = 0.5; vv = 0.12;
        }
        uvA[i * 2] = uu; uvA[i * 2 + 1] = vv;
        const k = (0.92 + 0.16 * hash(v.x * 36, v.y * 36, v.z * 36)) * (0.82 + 0.18 * (nv.y * 0.5 + 0.5));
        col[i * 3] = c.r * k; col[i * 3 + 1] = c.g * k; col[i * 3 + 2] = c.b * k;
        if (off) { v.addScaledVector(nv, off).applyMatrix4(T.Mi); pa.setXYZ(i, v.x, v.y, v.z); }
      }
      if (pa.array instanceof Float32Array) pa.needsUpdate = true;
      g.setAttribute("uv", new THREE.BufferAttribute(uvA, 2));
      g.setAttribute("color", new THREE.BufferAttribute(col, 3));
      g.computeVertexNormals();
      smoothCreaseNormals(g, 82);   // 12/19 손·소매 꼭짓점 법선을 부드럽게 평균해 각진 폴리곤 느낌 제거
      const m = o.material;
      m.map = TARM.map; m.normalMap = TARM.norm; m.normalScale = new THREE.Vector2(1.05, 1.05);
      m.roughnessMap = TARM.rough; m.vertexColors = true; m.color.setScalar(1); m.roughness = 0.88; m.metalness = 0.04;
      if (m.envMap) m.envMapIntensity = 0.28;
      m.needsUpdate = true;
    }
  }
  function placeFpRig() {   // 오른 어깨를 카메라 기준 (x, y, z) 에(화면 밖 아래·뒤)
    const r = fpRig; if (!r) return;
    const sx = MOBILE ? 0.17 : 0.2, s = r.R.sh, k = adsAmt;   // 조준 중엔 어깨를 18cm 아래·조금 뒤로(팔뚝은 화면 밖, 손·손목만)
    const a = ACT.armK * (1 - k);   // 손동작 중(장전·붕대·노리쇠): 어깨를 아래·바깥·뒤로 → 팔뚝이 화면 밑에서 올라옴(12/17 감독: 팔이 화면을 가림)
    r.root.position.set(sx + 0.06 * k + (ARM_DROP.x) * a + s.x * FP_S, -0.3 - 0.3 * k - ARM_DROP.y * a - s.y * FP_S, 0.1 + 0.1 * k + ARM_DROP.z * a + s.z * FP_S);
  }
  function ikMark(g, side, pos, along, palm, pose, parent) {
    const o = new THREE.Object3D(); o.position.copy(pos); o.userData.rest = pos.clone(); (parent || g).add(o);
    g.userData.ik = g.userData.ik || {};
    const A = new THREE.Vector3(...along).normalize(), P = new THREE.Vector3(...palm).normalize();
    g.userData.ik[side] = { o, along: A, palm: P, along0: A.clone(), palm0: P.clone(), pose };   // along0·palm0 = 쉬는 손 방향(손동작이 매 그림 여기서 시작)
  }
  let _q1, _q2, _q3, _m1, _m2, _v1, _v2, _v3, _v4, _v5, _v6, _v7, POLE_R, POLE_L, POLE_UP;   // THREE 가 늦게 들어오므로 처음 만들 때 채움
  function initIkTmp() {
    _q1 = new THREE.Quaternion(); _q2 = new THREE.Quaternion(); _q3 = new THREE.Quaternion(); _m1 = new THREE.Matrix4(); _m2 = new THREE.Matrix4();
    _v1 = new THREE.Vector3(); _v2 = new THREE.Vector3(); _v3 = new THREE.Vector3(); _v4 = new THREE.Vector3(); _v5 = new THREE.Vector3(); _v6 = new THREE.Vector3();
    POLE_R = new THREE.Vector3(0.55, -1, 0.25); POLE_L = new THREE.Vector3(-0.55, -1, 0.25); POLE_UP = new THREE.Vector3(1, 0.05, 0.1); _v7 = new THREE.Vector3();
  }
  function setWQ(b, wq) { b.parent.getWorldQuaternion(_q3).invert(); b.quaternion.copy(_q3.multiply(wq)); b.updateMatrixWorld(true); }
  function aimBone(b, child, target) {
    const bp = b.getWorldPosition(_v1), cp = child.getWorldPosition(_v2).sub(bp).normalize(), tp = _v3.copy(target).sub(bp).normalize();
    _q1.setFromUnitVectors(cp, tp); b.getWorldQuaternion(_q2).premultiply(_q1); setWQ(b, _q2);
  }
  const CURL = { nade: [[0.75, 0.8, 0.55], [0.85, 0.9, 0.6], [0.9, 0.95, 0.6], [0.95, 1.0, 0.65]], trig: [[0.35, 0.3, 0.2], [1.25, 1.35, 0.9], [1.3, 1.4, 0.9], [1.35, 1.45, 0.9]], fore: [[0.9, 0.9, 0.6], [1.0, 1.0, 0.7], [1.05, 1.05, 0.7], [1.1, 1.1, 0.7]], wrap: [[1.1, 1.2, 0.8], [1.2, 1.3, 0.8], [1.25, 1.3, 0.8], [1.3, 1.35, 0.8]], fist: [[1.5, 1.65, 1.1], [1.55, 1.7, 1.1], [1.6, 1.7, 1.1], [1.6, 1.75, 1.1]] };
  const WR_MAX = 1.0;
  function solveArm(a, mk, pole, hide) {
    const r = fpRig;
    for (let i = 0; i < a.chain.length; i++) a.chain[i].quaternion.copy(a.rest[i]);
    a.ua.position.copy(a.uaPos); a.ua.scale.setScalar(hide ? 1e-4 : 1);
    a.ua.updateMatrixWorld(true);
    if (hide || !mk) return;
    const rootQ = r.root.getWorldQuaternion(_q2).clone();
    const along = _v4.copy(mk.along).transformDirection(mk.o.matrixWorld), palm = _v5.copy(mk.palm).transformDirection(mk.o.matrixWorld);
    palm.addScaledVector(along, -palm.dot(along)).normalize();
    // 손목 목표 = 쥐는 점에서 손 방향 뒤로 6cm, 손바닥 반대쪽으로 3cm
    const T = mk.o.getWorldPosition(_v6).addScaledVector(along, -0.062 * FP_S).addScaledVector(palm, -(mk.pose === "fist" ? 0.0 : 0.03) * FP_S);
    const S = a.ua.getWorldPosition(new THREE.Vector3());
    const l1 = a.fa.getWorldPosition(new THREE.Vector3()).distanceTo(S), l2 = a.hd.getWorldPosition(new THREE.Vector3()).distanceTo(a.fa.getWorldPosition(new THREE.Vector3()));
    let d = T.distanceTo(S); const reach = (l1 + l2) * 0.97;
    if (d > reach) { const nS = T.clone().sub(S).normalize().multiplyScalar(-reach).add(T); a.ua.position.copy(a.ua.parent.worldToLocal(nS.clone())); a.ua.updateMatrixWorld(true); S.copy(nS); d = reach; }
    d = Math.max(Math.abs(l1 - l2) + 1e-3, d);
    const dir = T.clone().sub(S).normalize();
    const pw = pole.clone().applyQuaternion(camera.getWorldQuaternion(_q1)); pw.addScaledVector(dir, -pw.dot(dir)).normalize();
    const ca = (l1 * l1 + d * d - l2 * l2) / (2 * d), hh = Math.sqrt(Math.max(0, l1 * l1 - ca * ca));
    const E = S.clone().addScaledVector(dir, ca).addScaledVector(pw, hh);
    // 12/26 BK '저격 장전할 때 손이 꺾여 있다': 손목이 사람 한계(wr)보다 꺾이면 쥔 점은 그대로 두고 손을 아래팔 쪽으로 돌린 뒤 손목·팔꿈치를 다시 맞춤(3번이면 자리 잡음)
    // 따로 정하지 않은 손동작도 57도(WR_MAX)는 넘지 않음(12/26 BK '부자연스러움은 다시는': 짧은 총을 쏘아 튀어 오를 때 87도까지 꺾였음)
    const wrK = mk.wrK > 0 ? mk.wrK : 1, wrA = mk.wrK > 0 ? mk.wr : WR_MAX;
    for (let it = 0; it < 3; it++) {
      const u = T.clone().sub(E).normalize(), c = Math.max(-1, Math.min(1, u.dot(along))), an = Math.acos(c), over = an - wrA;
      if (over > 0.01) { const sn = Math.sin(an) || 1, k = over * wrK / an, w0 = Math.sin((1 - k) * an) / sn, w1 = Math.sin(k * an) / sn; along.multiplyScalar(w0).addScaledVector(u, w1).normalize(); palm.addScaledVector(along, -palm.dot(along)).normalize(); }
      mk.o.getWorldPosition(T).addScaledVector(along, -0.062 * FP_S).addScaledVector(palm, -0.03 * FP_S);
      d = Math.max(Math.abs(l1 - l2) + 1e-3, Math.min(reach, T.distanceTo(S))); dir.copy(T).sub(S).normalize(); pw.copy(pole).applyQuaternion(camera.getWorldQuaternion(_q1)); pw.addScaledVector(dir, -pw.dot(dir)).normalize();
      const c2 = (l1 * l1 + d * d - l2 * l2) / (2 * d); E.copy(S).addScaledVector(dir, c2).addScaledVector(pw, Math.sqrt(Math.max(0, l1 * l1 - c2 * c2)));
    }
    mk.bend = Math.acos(Math.max(-1, Math.min(1, T.clone().sub(E).normalize().dot(along))));   // 시험용(손목 꺾임)
    aimBone(a.ua, a.fa, E); aimBone(a.fa, a.hd, T);
    // 손 방향: 쉰 자세(손가락 방향·손바닥 아래)를 목표 방향으로 돌림
    const a0 = a.along.clone().applyQuaternion(rootQ), p0 = a.palm.clone().applyQuaternion(rootQ);
    _m1.makeBasis(a0, p0, _v1.crossVectors(a0, p0).normalize());
    _m2.makeBasis(along, palm, _v2.crossVectors(along, palm).normalize());
    _q1.setFromRotationMatrix(_m2.multiply(_m1.transpose()));
    const hq = rootQ.clone().multiply(a.hq).premultiply(_q1);
    // 아래팔 비틀림 절반을 아래팔에 나눠 손목이 꼬이지 않게
    const fq = a.fa.getWorldQuaternion(new THREE.Quaternion());
    const axis = a.hd.getWorldPosition(new THREE.Vector3()).sub(a.fa.getWorldPosition(new THREE.Vector3())).normalize();
    const rel = fq.clone().invert().multiply(hq), relW = fq.clone().multiply(rel).multiply(fq.clone().invert());
    const proj = new THREE.Vector3(relW.x, relW.y, relW.z).projectOnVector(axis);
    const tw = new THREE.Quaternion(proj.x, proj.y, proj.z, relW.w).normalize();
    const half = new THREE.Quaternion().slerp(tw, 0.5);
    setWQ(a.fa, fq.premultiply(half));
    setWQ(a.hd, hq);
    // 손가락: 자세별 굽힘(관절 장갑 손 handObj 또는 기존 스켈레톤 손가락 뼈)
    if (a.handObj) {
      applyHandPose(a.handObj, mk.pose || "grip");
      const ax = _v3.copy(axis).applyQuaternion(a.handObj.group.getWorldQuaternion(_q1).invert()); bendWrist(a.handObj, ax.x, ax.y, ax.z);
    } else {
      const n = _v3.crossVectors(along, palm).normalize(), cv = CURL[mk.pose] || CURL.wrap;
      a.fing.forEach((ch, fi) => ch.forEach((b, j) => { b.getWorldQuaternion(_q2).premultiply(_q1.setFromAxisAngle(n, cv[fi][j])); setWQ(b, _q2); }));
      const fist = mk.pose === "fist";
      const tk = fist ? [1.0, 0.9, 0.7] : [0.55, 0.45, 0.35];
      a.thumb.forEach((b, j) => {
        const c = (a.thumb[j + 1] || null); const td = c ? c.getWorldPosition(new THREE.Vector3()).sub(b.getWorldPosition(new THREE.Vector3())).normalize() : along;
        // 주먹: 엄지 첫 마디를 손 방향 축으로 돌려 검지 위로 접음(엄지 내림처럼 안 보이게)
        const ax = j === 0 ? (fist ? along.clone().multiplyScalar(-1) : new THREE.Vector3().crossVectors(td, palm).normalize()) : n;
        b.getWorldQuaternion(_q2).premultiply(_q1.setFromAxisAngle(ax, tk[j])); setWQ(b, _q2);
      });
    }
  }
  // 12/22 1인칭 운전 손(눈가림 평가 '오토바이에 손이 없다'): 걸을 때 쓰는 팔 뼈대를 그대로 써서 핸들·운전대를 잡고 조향대로 같이 돎(새 모델 없음)
  // 자리 = 차 좌표(m, 앞 -z). 오토바이 손잡이 가운데·지프 운전대(가운데 C, 고리 반지름 r, 사수 쪽 법선 n)는 모델에서 잰 값(island-veh.js SPEC 과 같은 크기)
  const DRIVE = { cut: { id: 0, h: 9 }, moto: { R: [0.485, 1.178, -0.262], L: [-0.478, 1.127, -0.258], up: -0.012, al: -0.03 }, jeep: { C: [-0.31, 1.451, -0.3155], r: 0.196, a: 0.42, k: 0.85, sp: 0.45, cp: 0.89, up: -0.018, al: -0.015 } };
  let DRV = null;
  function driveHands(r, v) {
    if (!DRV) { const mk = () => ({ o: new THREE.Object3D(), along: new THREE.Vector3(), palm: new THREE.Vector3(), pose: "bar" }); DRV = { R: mk(), L: mk(), q: new THREE.Quaternion(), qs: new THREE.Quaternion(), e: new THREE.Euler(), n: new THREE.Vector3(), p: new THREE.Vector3(), poR: new THREE.Vector3(), poL: new THREE.Vector3() }; }
    const D = DRV, V = window.ISLE_VEH, P = V && V.pose ? V.pose(v.id) : null, moto = v.kind === "moto", stv = P ? P.steer : v.steer || 0;
    D.e.set(P ? P.pitch : 0, v.yaw, P ? P.roll : 0, "YXZ"); D.q.setFromEuler(D.e);
    const B = V && V.BAR;
    if (moto) D.qs.setFromAxisAngle(D.n.set(0, 1, 0), stv * (B ? B.k : 0)); else D.qs.setFromAxisAngle(D.n.set(0, 0.612, 0.791), stv * DRIVE.jeep.k);
    for (let i = 0; i < 2; i++) {
      const m = i ? D.L : D.R, sx = i ? -1 : 1, p = m.o.position;
      if (moto) {
        const g = i ? DRIVE.moto.L : DRIVE.moto.R, bx = B ? B.px : 0, bz = B ? B.pz : 0;
        p.set(g[0] - bx, g[1], g[2] - bz).applyQuaternion(D.qs); p.x += bx; p.z += bz;
        m.along.set(-0.1 * sx, -0.42, -0.9).normalize(); m.palm.set(0, -0.9, 0.42).normalize(); p.addScaledVector(m.palm, -DRIVE.moto.up).addScaledVector(m.along, DRIVE.moto.al); m.pose = "bar";
      } else {
        const J = DRIVE.jeep, c = Math.cos(J.a) * sx, s = Math.sin(J.a);   // 고리 위 자리: 옆으로 c, 고리 면 안의 위로 s
        p.set(c * J.r, s * J.r * 0.791, -s * J.r * 0.612); m.palm.copy(p).normalize(); m.along.copy(m.palm).multiplyScalar(J.sp).addScaledVector(D.n, -J.cp); m.palm.multiplyScalar(-J.cp).addScaledVector(D.n, -J.sp);   // 손바닥은 사수 쪽 바깥 모서리에, 손가락은 바깥 테를 넘어 앞으로
        p.addScaledVector(m.palm, -J.up).addScaledVector(m.along, J.al).applyQuaternion(D.qs); p.x += J.C[0]; p.y += J.C[1]; p.z += J.C[2]; m.pose = "wheel";
      }
      p.applyQuaternion(D.q); p.x += v.x; p.y += v.y; p.z += v.z;
      m.o.quaternion.copy(D.q).multiply(D.qs); m.o.updateMatrixWorld(true);
    }
    // 어깨는 고개가 아니라 몸(차)에 붙임: 고개를 돌려도 손이 핸들에 남음
    camera.updateMatrixWorld(true);
    const cq = _q1.copy(camera.quaternion).invert(), sl = S.VEH[v.kind].seats[0], s = r.R.sh;
    r.root.quaternion.copy(cq).multiply(D.q).multiply(_q2.setFromAxisAngle(D.n.set(0, 1, 0), Math.PI));
    D.p.set(sl[0] + 0.21 + s.x * FP_S, sl[1] + (moto ? 0.53 : 0.5) - s.y * FP_S, sl[2] + (moto ? 0.2 : 0.3) + s.z * FP_S).applyQuaternion(D.q); D.p.x += v.x; D.p.y += v.y; D.p.z += v.z;
    r.root.position.copy(camera.worldToLocal(D.p)); r.root.visible = true; r.root.updateMatrixWorld(true);
    cq.multiply(D.q); D.poR.copy(POLE_R).applyQuaternion(cq); D.poL.copy(POLE_L).applyQuaternion(cq); r.drv = 1;
    solveArm(r.R, D.R, D.poR, false); solveArm(r.L, D.L, D.poL, false);
  }
  function updateFpRig() {
    const r = fpRig; if (!r) return;
    const f = player, v = f && f.alive && !f.downed && f.veh >= 0 && f.seat === 0 && !driveTP && !spectate && winOrbitT <= 0 ? st.vehicles[f.veh] : null;
    if (v && v.alive) { driveHands(r, v); return; }
    if (r.drv) { r.drv = 0; r.root.rotation.set(0, Math.PI, 0); }
    const ik = vm && vm.userData.ik;
    r.root.visible = !!(ik && vm.visible);
    if (!r.root.visible) return;
    placeFpRig(); camera.updateMatrixWorld(true);
    const lowR = vmId === "shotgun" && ik.R && adsAmt > 0.01 ? SG_ADS * adsAmt : 0;   // 산탄총 조준: 목을 쥔 손등이 눈 바로 앞에 와 갈색 덩어리로 보이던 것 → 조준한 만큼 화면 아래로
    if (lowR) { ik.R.o.position.y -= lowR; ik.R.o.updateMatrixWorld(true); }
    if (HANDGUN[vmId] && adsAmt > 0.01) {   // 12/23 아홉 번째 채점 '권총 조준 손이 벙어리장갑': 손목이 손가락보다 높아 손등·소매만 보이던 것 → 조준한 만큼 손목을 내려 손마디·엄지·손잡이가 보이게
      const k = adsAmt * (1 - ACT.relFade);
      for (const s of ["R", "L"]) { const m = ik[s], q = PG_ADS[s]; if (!m || (s === "L" && LEFT_GRIP[vmId])) continue; m.along.lerp(_v7.set(q[0], q[1], q[2]), k).normalize(); m.o.position.y = m.o.position.y + q[3] / vm.scale.x * k; if (k > 0.5) m.pose = PG_ADS.pose + s; m.o.updateMatrixWorld(true); }
    }
    const po = HANDGUN[vmId] ? PG_ADS.out * adsAmt : 0;   // 12/23 12차 '권총 조준 손이 갈색 덩어리': 팔꿈치를 바깥으로 벌려 두 팔 사이를 띄움(총은 팔을 더 뻗은 만큼 멀리)
    solveArm(r.R, ik.R, ACT.elb > 0.01 ? _v7.copy(POLE_R).lerp(POLE_UP, ACT.elb) : po > 0.01 ? _v7.copy(POLE_R).setX(POLE_R.x + po) : POLE_R, !ik.R);   // 장전 손잡이를 당길 땐 오른 팔꿈치를 바깥 위로(개머리판이 팔 속에 박히던 것)
    if (lowR) { ik.R.o.position.y += lowR; ik.R.o.updateMatrixWorld(true); }
    solveArm(r.L, ik.L, po > 0.01 ? _v7.copy(POLE_L).setX(POLE_L.x - po) : POLE_L, !ik.L || false);
    // 붕대: 왼 아래팔 손목 쪽에 감기는 흰 띠(감은 만큼 넓어짐)
    const band = PROP.band || (ACT.bandOn >= 0 ? prop("band") : null);
    if (band) {
      if (ACT.bandOn >= 0) {
        if (band.parent !== camera) camera.add(band);
        const fa = r.L.fa.getWorldPosition(_v1), hd = r.L.hd.getWorldPosition(_v2), p = _v3.copy(fa).lerp(hd, 0.78);
        camera.worldToLocal(p); camera.worldToLocal(_v4.copy(fa)); camera.worldToLocal(_v5.copy(hd));
        const d = _v5.sub(_v4).normalize();
        band.position.copy(p); band.quaternion.setFromUnitVectors(_v6.set(1, 0, 0), d); band.scale.set(0.015 + 0.07 * ACT.bandOn, 1.18, 1.18); band.visible = true;
      } else band.visible = false;
    }
  }
  // ───────── 12/17 1인칭 손동작(BK '장전·수류탄·아이템 쓸 때 움직이는 모습') ─────────
  // 그림만: 판 시간(장전 시간·붕대 시간)은 그대로, 그 시간 안에서 손 표식(IK 목표점)·총·탄창 덩이를 시간 곡선으로 옮김.
  // 총 종류별 장전: 탄창(파도·물총새·너울·벌떼) · 권총 탄창 떨굼+슬라이드 · 산탄 한 발씩+펌프 · 리볼버 실린더+빠른 장전기 · 저격 노리쇠+탄 클립.
  // 소리 박자 = audio.js foley(k) 를 그림과 같은 시점에. 손에 드는 작은 물건(산탄·장전기·클립·핀·붕대)은 총 재질(병합 1덩이) → 새 셰이더 없음.
  const SG_ADS = 0.07;
  const LONG_FAR = MOBILE ? 0.035 : 0.055;   // 12/24 '소총 조준이 화면 아래를 가림': 긴 총을 눈에서 조금 더 멀리(조준선 그대로, 몸통이 차지하는 넓이만 3분의 1쯤 줄임)
  const PG_ADS = { R: [0.02, 0.72, -0.7, 0.022], L: [0.22, 0.65, -0.75, 0.016], far: 0.21, out: 3, pose: "pa" };   // 손가락 방향(총 좌표) + 손을 올리는 높이(m)
  const ARM_DROP = { x: 0.03, y: 0.14, z: 0.06, ly: -0.07, lz: -0.03, lrx: 0.14 };   // 어깨 내림 · 장전 중 총 내림(ly·lz·lrx)
  // 12/22 손 보이기(눈가림 평가 '평소엔 손 없이 총만 떠 있음'): 허리 자세(조준 아님)에 더하는 총 자세 [x, y, z, rx, ry, rz]. d = 기본, 총 이름 = 그 총만.
  const HIP0 = [0, 0, 0, 0, 0, 0];
  const HIP = { pc: { d: [-0.055, 0.015, 0.13, 0, 0.1, -0.06], pistol: [-0.05, 0.05, -0.1, 0, 0, 0], revolver: [-0.05, 0.05, -0.1, 0, 0, 0], autopistol: [-0.05, 0.05, -0.1, 0, 0, 0], twin: [-0.06, 0.05, -0.03, 0, 0.06, -0.05], bow: [-0.13, 0.05, 0.02, 0, 0.1, -0.28], oar: [0.1, -0.12, -0.06, 0.85, 0.35, -0.55] }, ph: { bow: [-0.06, 0.02, 0.02, 0, 0.1, -0.28], oar: [0.08, -0.08, -0.06, 0.95, 0.35, -0.6], d: [-0.02, 0, 0.1, 0, 0.08, -0.05], sniper: [0, -0.02, 0.03, 0, 0.1, -0.04], fist: [0.03, -0.06, 0, 0, 0, 0], pistol: [0.05, -0.035, -0.14, 0, 0, 0], revolver: [0.05, -0.035, -0.14, 0, 0, 0], autopistol: [0.05, -0.035, -0.14, 0, 0, 0], twin: [0.02, -0.02, -0.06, 0, 0.05, -0.04] } };   // 12/22 긴 총: 몸 쪽으로 13cm 당기고 총구를 안쪽으로 돌림 → 총열을 받친 왼손이 크게 보이고 개머리는 화면 밖(상용 1인칭 자세). 폰: 권총·저격은 오른쪽 버튼 밑을 덜 덮게, 맨주먹은 체력 막대 아래로
  const REL_UP_HG = { pistol: [0.08, 0.04, -0.1, -0.05, 0.055, 0.05], revolver: [0.04, 0, -0.06, -0.03, 0.03, 0.05] };   // 12/24 PC 권총·리볼버: 새 탄창을 끼우는 왼손이 화면 아래로 다 숨던 것 → 총을 5cm 들고 몸 쪽으로 당김
  const MAG_REL = { low: [0.02, -0.33, 0.12], up: [-0.04, 0, -0.2, -0.03, 0.05, -0.14] };   // 12/22 탄창 갈기(파도·물총새·너울·벌떼)가 화면 안에서 보이게: 손이 내려가는 깊이 · 장전 중 총을 덜 내리는 자세
  // 12/22 폰 장전(가로로 긴 화면은 아래가 일찍 잘리고, 가운데 아래엔 체력·탄 숫자가 있음): 장전 중 총 자세에 더하는 값 up [rx, ry, rz, x, y, z] · 새 탄을 꺼내러 내려가는 손 깊이 low. 그림만(장전 시간·판 계산 그대로)
  const SHELL_AT = [0.005, 0.013, -0.041];
  const REL_LOW = { pistol: [-0.12, -0.36, 0.14], shotgun: [-0.05, -0.3, 0.12], revolver: [-0.1, -0.38, 0.2], sniper: [-0.1, -0.32, 0.16] };   // PC 값(예전 그대로, 매 그림 새 배열을 만들지 않게 밖으로)
  const SG_POSE = MOBILE ? [0.2, 0.1, -0.85, -0.06, 0.07, -0.02] : [0.26, 0.2, -0.65, -0.085, 0.15, -0.06];   // 12/24 PC 산탄총 장전: 총을 8cm 더 들고 덜 눕혀, 탄을 쥔 왼손이 체력 막대 위로 올라와 보이게
  const REL_PH = {
    mag: { up: [-0.1, 0.05, -0.2, 0.11, 0.09, -0.08], low: [0.04, -0.34, 0.12] },
    carbine: { up: [-0.1, 0.05, -0.2, 0.11, 0.15, -0.1], low: [0.04, -0.34, 0.12] },   // 물총새는 탄창이 길고 뒤에 있어 더 들어 올림(총 이름 = 그 총만, 없으면 종류 값)
    pistol: { up: [-0.2, -0.14, 0, 0.13, 0.03, -0.08], low: [-0.04, -0.12, 0.06] },
    revolver: { up: [-0.1, -0.1, 0, 0.13, -0.01, -0.08], low: [-0.04, -0.1, 0.07] },
    twin: { up: [0, -0.05, 0, 0.08, 0.06, -0.05], low: [-0.05, -0.3, 0.12] },
    shotgun: { up: [-0.06, -0.04, 0, 0.11, 0.04, 0.06], low: [-0.05, -0.3, 0.1], al: [0.45, 0.45, -0.77] },
    sniper: { up: [0, -0.12, 0, 0.09, 0, 0.28], low: [-0.06, -0.22, 0.12] },
  };
  const BOLT_WR = 0.17, BOLT_ELB = 0.5, LOAD_WR = 0.4;   // 12/26 노리쇠를 당기는 손목이 꺾여도 되는 한계(10도) · 오른 팔꿈치를 바깥으로 벌리는 정도
  const BOLT_DUR = { pistol: 0.09, smg: 0.06, rifle: 0.075, carbine: 0.07, battle: 0.09, revolver: 0.13, marksman: 0.09, lmg: 0.08, autopistol: 0.055 };   // 12/21 한 발마다 노리쇠·슬라이드 왕복 시간(초)
  const ACT = { empty: true, mR: null, elb: 0, clk: 0, armK: 0, relOn: false, relT: 0, relDur: 1, relW: null, relNeed: 1, relU: 0, relFade: 0, cue: 0, cycT: -1, cycW: null, boltT: -1, boltW: null, pickT: 0, healK: 0, healT: 0, tapeT: 0, aimT: -1, throwT: 0, punchN: 0, punchHook: false };
  const ACT_CUES = {
    mag: [[0.13, "magOut"], [0.27, "reach"], [0.565, "magIn"], [0.78, "bolt"]],
    pistol: [[0.09, "magOut"], [0.22, "reach"], [0.56, "magIn"], [0.69, "bolt"]],
    revolver: [[0.15, "cylOpen"], [0.3, "brass"], [0.62, "rounds"], [0.8, "cylClose"]],
    sniper: [[0.1, "sb0", 1], [0.15, "sb1", 1], [0.25, "magOut"], [0.38, "reach"], [0.61, "magIn"], [0.745, "sb2"], [0.81, "sb3"]],
    shotgun: [[0.9, "pump", 1]],
    twin: [[0.12, "cylOpen"], [0.2, "brass"], [0.56, "shell"], [0.62, "shell"], [0.84, "pump"]],
  };
  const NOREL = { fist: 1, bow: 1, oar: 1 };   // 총 장전 자세를 쓰지 않는 것(활은 actBow 가 그림)
  const actKind = w => w === "twin" ? "twin" : w === "pistol" || w === "autopistol" ? "pistol" : w === "revolver" ? "revolver" : w === "sniper" ? "sniper" : w === "shotgun" ? "shotgun" : "mag";
  const smo = t => t <= 0 ? 0 : t >= 1 ? 1 : t * t * (3 - 2 * t);
  // 열쇠 곡선: K = [[u, [값...]], ...] → 이웃 둘을 부드럽게 섞음
  function trk(u, K) {
    if (u <= K[0][0]) return K[0][1];
    // 12/24 열쇠마다 멈췄다 가던 것(로봇 같은 손)을 없앰: 같은 쪽으로 계속 가는 열쇠는 멈추지 않고 지나감. 방향이 바뀌는 열쇠·머무는 열쇠에서만 멈추고 넘치지 않음(단조 3차 곡선)
    for (let i = 1; i < K.length; i++) if (u <= K[i][0]) {
      const a = K[i - 1], b = K[i], h = Math.max(1e-6, b[0] - a[0]), t = (u - a[0]) / h, t2 = t * t, t3 = t2 * t, p = K[i - 2], n = K[i + 1], hp = p ? Math.max(1e-6, a[0] - p[0]) : 1, hn = n ? Math.max(1e-6, n[0] - b[0]) : 1;
      return a[1].map((v, j) => {
        const w = b[1][j], d = (w - v) / h, dp = p ? (v - p[1][j]) / hp : 0, dn = n ? (n[1][j] - w) / hn : 0;
        const m0 = d * dp > 0 ? 3 * (h + hp) / ((2 * h + hp) / dp + (h + 2 * hp) / d) : 0, m1 = d * dn > 0 ? 3 * (h + hn) / ((2 * h + hn) / dn + (h + 2 * hn) / d) : 0;
        return v * (2 * t3 - 3 * t2 + 1) + m0 * h * (t3 - 2 * t2 + t) + w * (3 * t2 - 2 * t3) + m1 * h * (t3 - t2);
      });
    }
    return K[K.length - 1][1];
  }
  const v3 = (a, b, k = 1) => [a[0] + b[0] * k, a[1] + b[1] * k, a[2] + b[2] * k];
  function actStart(e) {   // 장전 사건(내 것)
    const f = player, sl = f && f.slots[f.cur], W = sl && S.WEAPONS[sl.w];
    ACT.relOn = true; ACT.relT = 0; ACT.relDur = e.dur || 1; ACT.relW = e.w; ACT.cue = 0; ACT.relFade = 1; RS_P.fill(0); RS_V.fill(0);
    ACT.relNeed = W ? Math.max(1, Math.min(W.mag - sl.mag, f.ammo[W.ammo] || 0)) : 1; ACT.empty = !sl || sl.mag <= 0; ACT.mR = null;
    const A = AUD(); if (!(A && A.foley) && A && A.reload) A.reload();
  }
  // 손에 드는 작은 물건(처음 한 번 만들어 돌려 씀)
  const PROP = {};
  function prop(k) {
    if (PROP[k]) return PROP[k];
    const kit = gunKit(false), tmp = new THREE.Group(), BR = "#d2a546", RED = "#c23527", WH = "#e6e1d3";
    if (k === "shell") { kit.tube(0.0118, 0.0118, 0.054, "poly", RED, 0, 0, -0.006, 12); kit.tube(0.0126, 0.0126, 0.013, "metal", BR, 0, 0, 0.0265, 12); }
    else if (k === "pair") { for (const x of [-0.0132, 0.0132]) { kit.tube(0.0093, 0.0093, 0.05, "poly", RED, x, 0, -0.008, 22); kit.tube(0.0098, 0.0098, 0.009, "metal", BR, x, 0, 0.0215, 22); kit.tube(0.0106, 0.0106, 0.0022, "metal", BR, x, 0, 0.0272, 22); kit.tube(0.0036, 0.0036, 0.0006, "steel", "steel", x, 0, 0.0286, 14); kit.tube(0.0046, 0.0046, 0.0003, "metal", "hole", x, 0, 0.02845, 14); } }
    else if (k === "loader") {   // 빠른 장전기: 6발 고리 + 뒤 손잡이
      for (let i = 0; i < 6; i++) { const a = i * Math.PI / 3 + Math.PI / 2; kit.tube(0.0042, 0.0042, 0.03, "metal", BR, Math.cos(a) * 0.0125, Math.sin(a) * 0.0125, -0.012, 8); kit.tube(0.0026, 0.0042, 0.006, "metal", "#8d8a80", Math.cos(a) * 0.0125, Math.sin(a) * 0.0125, -0.03, 8); }
      kit.tube(0.02, 0.02, 0.008, "poly", "#2b2d2f", 0, 0, 0.007, 16); kit.tube(0.007, 0.006, 0.02, "poly", "#2b2d2f", 0, 0, 0.02, 10);
    } else if (k === "rnd") { for (let i = 0; i < 2; i++) { const x = i ? 0.0035 : -0.0035, y = -i * 0.007; kit.tube(0.0048, 0.0048, 0.036, "metal", BR, x, y, 0.006, 10); kit.tube(0.0016, 0.0046, 0.016, "metal", "#b06a3c", x, y, -0.02, 10); }
    } else if (k === "clip") {   // 저격 탄 클립: 5발 세로로
      for (let i = 0; i < 5; i++) { kit.tube(0.0045, 0.0045, 0.05, "metal", BR, 0, -i * 0.0085, 0, 8); kit.tube(0.002, 0.0045, 0.012, "metal", "#8d8a80", 0, -i * 0.0085, -0.031, 8); }
      kit.box(0.004, 0.045, 0.006, "metal", "dark", 0, -0.017, 0.024);
    } else if (k === "pin") { const tg = new THREE.TorusGeometry(0.011, 0.0018, 6, 16); kit.push(tg, "metal", "pin", 0, 0, 0, 0, Math.PI / 2, 0); kit.tube(0.0012, 0.0012, 0.02, "metal", "pin", 0.0, 0, -0.018, 6); }
    else if (k === "roll") { kit.tube(0.022, 0.022, 0.04, "poly", WH, 0, 0, 0, 14, 0, Math.PI / 2); kit.tube(0.008, 0.008, 0.041, "poly", "#bdb6a4", 0, 0, 0, 10, 0, Math.PI / 2); }
    else if (k === "band") { const g = new THREE.CylinderGeometry(0.039, 0.037, 1, 16, 1, true); kit.push(g, "poly", WH, 0, 0, 0, 0, 0, Math.PI / 2); }
    const g = kit.finish(tmp, false, false); tmp.remove(g); g.visible = false;
    g.traverse(o => { if (o.isMesh) { o.frustumCulled = false; o.castShadow = false; if (o.material && envMap && o.material.isMeshStandardMaterial && !o.material.envMap) { o.material.envMap = envMap; } } });
    if (k === "band") g.traverse(o => { if (o.isMesh) o.material = o.material; });
    return (PROP[k] = g);
  }
  function propOn(k, parent, x, y, z, rx = 0, ry = 0, rz = 0) { const p = prop(k); if (p.parent !== parent) parent.add(p); p.position.set(x, y, z); p.rotation.set(rx, ry, rz); p.visible = true; return p; }
  function propsOff() { for (const k in PROP) PROP[k].visible = false; }
  // 손 표식을 처음 자리로(매 그림 처음에)
  function mkReset(mk) { if (!mk) return; mk.wrK = 0; mk.o.position.copy(mk.o.userData.rest); mk.along.copy(mk.along0); mk.palm.copy(mk.palm0); if (mk.pose0) mk.pose = mk.pose0; else mk.pose0 = mk.pose; }
  // 총 안 좌표(pos·손가락·손바닥 방향)로 w 만큼 옮김
  const _ta = [0, 0, 0];
  function mkSet(mk, pos, along, palm, w = 1) {
    if (!mk || w <= 0) return;
    const r = mk.o.userData.rest; mk.o.position.set(r.x + (pos[0] - r.x) * w, r.y + (pos[1] - r.y) * w, r.z + (pos[2] - r.z) * w);
    if (along) { mk.along.lerp(_v6a.set(along[0], along[1], along[2]).normalize(), w).normalize(); }
    if (palm) { mk.palm.lerp(_v6a.set(palm[0], palm[1], palm[2]).normalize(), w).normalize(); }
  }
  let _v6a = null, _v6b = null, _q6 = null;
  // 사진기 좌표(화면 앞)로 손 표식을 옮김(붕대·줍기처럼 총과 상관없는 손)
  function mkCam(mk, pos, along, palm, w) {
    if (!mk || w <= 0) return;
    const P = mk.o.parent; P.updateMatrixWorld(true);
    const lp = P.worldToLocal(camera.localToWorld(_v6b.set(pos[0], pos[1], pos[2])));
    P.getWorldQuaternion(_q6).invert().multiply(camera.quaternion);   // 사진기 방향 → 부모 안 방향(사진기는 장면 바로 아래)
    const al = _v6a.set(along[0], along[1], along[2]).normalize().applyQuaternion(_q6), A = [al.x, al.y, al.z];
    const pl = _v6a.set(palm[0], palm[1], palm[2]).normalize().applyQuaternion(_q6), Pm = [pl.x, pl.y, pl.z];
    mkSet(mk, [lp.x, lp.y, lp.z], A, Pm, w);
  }
  // 장전 곡선(총 종류별). 돌려줌: 총 자세 [rx, ry, rz, x, y, z](사진기 기준 더함)
  // 12/24 장전 중 총의 무게: 자세 곡선을 용수철로 따라가 조금 늦고 살짝 넘침 + 탄창이 빠지고 물리고 노리쇠가 닫힐 때 툭 받는 힘. 그림만(조준점·장전 시간 그대로)
  const RS_P = [0, 0, 0, 0, 0, 0], RS_V = [0, 0, 0, 0, 0, 0], REL_KICK = { sb1: [0.4, 0, 0.6, 0, 0, 0.3], sb3: [-0.7, 0.35, 0.8, 0, -0.04, -0.4], magOut: [-0.9, 0.1, 0.8, 0, -0.16, 0], magIn: [1.5, -0.1, -0.7, 0, 0.3, 0.05], bolt: [-0.7, 0.35, 0.8, 0, -0.04, -0.4], rounds: [0.5, 0, -0.3, 0, -0.1, 0.05], cylOpen: [0.2, 0.2, -0.8, 0, 0, 0], cylClose: [0.2, -0.2, 1, 0, 0.04, 0], boltOpen: [0.4, 0, 0.6, 0, 0.03, 0.16], pump: [-0.5, 0, 0.3, 0, -0.04, 0.16] };
  function relSpring(dt, to) {
    let t = Math.min(0.1, dt);
    while (t > 1e-5) { const h = Math.min(t, 1 / 120); t -= h; for (let i = 0; i < 6; i++) { RS_V[i] += ((to[i] - RS_P[i]) * 620 - RS_V[i] * 30) * h; RS_P[i] += RS_V[i] * h; } }
    return RS_P;
  }
  // 12/27 BK '장전하는 모션을 전반적으로 사실적으로': 실제 순서대로. 다 쓴 탄창 = 뽑아서 바로 떨구고 허리 탄 주머니에서 새것, 끝에 노리쇠. 남은 탄창 = 버리지 않고 주머니로 가져가고, 약실에 한 발이 있으니 노리쇠는 안 당김(REL_END 까지만 쓰고 그만큼 천천히). 장전 시간·판 계산은 그대로
  const REL_END = { mag: 0.76, pistol: 0.74, sniper: 0.78 };
  let _dq = null, _dn = null;
  function magFall(mag, t, v, rot) {   // 손을 떠난 탄창: 중력은 총 기울기와 상관없이 늘 아래로
    if (!_dq) { _dq = new THREE.Quaternion(); _dn = new THREE.Vector3(); }
    mag.parent.getWorldQuaternion(_dq).invert(); _dn.set(0, -1, 0).applyQuaternion(_dq);
    if (!ACT.mR) ACT.mR = [mag.position.x, mag.position.y, mag.position.z, mag.rotation.x];
    const m = ACT.mR, d = 4.9 * t * t; mag.position.set(m[0] + v[0] * t + _dn.x * d, m[1] + v[1] * t + _dn.y * d, m[2] + v[2] * t + _dn.z * d); mag.rotation.set(m[3] + rot[0] * t, rot[1] * t, rot[2] * t); mag.visible = d < 0.9;
  }
  function actReload(u0, ik, info, w) {
    const L = ik.L, R = ik.R, kind = actKind(ACT.relW), mag = info.magG, bolt = info.boltG, mi = info.mag, ch = info.ch;
    const Lr = L ? L.o.userData.rest : null, Rr = R ? R.o.userData.rest : null;
    const L0 = Lr ? [Lr.x, Lr.y, Lr.z] : [0, 0, 0], R0 = Rr ? [Rr.x, Rr.y, Rr.z] : [0, 0, 0];
    const Lal = L ? [L.along0.x, L.along0.y, L.along0.z] : [0, 0, -1], Lpl = L ? [L.palm0.x, L.palm0.y, L.palm0.z] : [0, 1, 0];
    const Ral = R ? [R.along0.x, R.along0.y, R.along0.z] : [0, 0, -1], Rpl = R ? [R.palm0.x, R.palm0.y, R.palm0.z] : [-1, 0, 0];
    let pose = [0, 0, 0, 0, 0, 0]; const E = ACT.empty, u = !E && REL_END[kind] ? u0 * REL_END[kind] : u0, dur = ACT.relDur * (!E && REL_END[kind] ? 1 / REL_END[kind] : 1);   // dur = u 1 만큼의 초
    if (kind === "mag" && mi) {
      const G = [mi.w ? -mi.w - 0.004 : -0.019, mi.y - mi.len * 0.55, mi.z - mi.curve * 0.3], OUT = v3(G, [-0.012, -mi.len * 0.95 - 0.03, 0.03]), OUTN = v3(G, [-0.004, -mi.len * 0.5 - 0.02, 0.012]), LOW = v3(G, MOBILE ? (REL_PH[ACT.relW] || REL_PH.mag).low : MAG_REL.low);   // 12/22 손이 총에서 떨어져 있는 동안을 짧게: 새 탄창을 바로 가져와 넣는 입구 앞에서 맞춤
      const CH = ch ? [ch.x + (ch.x > 0.005 ? 0.012 : 0), ch.y + (ch.x > 0.005 ? 0.004 : 0.012), ch.z + 0.012] : v3(L0, [0, 0.05, 0.1]), CHB = ch ? v3(CH, [0, 0, ch.slide]) : CH;
      const slap = ACT.relW === "smg" || ACT.relW === "carbine", side = ch && ch.x > 0.005 && !slap;   // 12/24 벌떼·물총새: 팔이 총을 다 가리며 손잡이를 당기던 것 → 왼손바닥으로 노리쇠 멈치를 탁 쳐서 닫음
      const SL = [-0.03, mi.y + 0.03, mi.z + 0.015], SLO = v3(SL, [-0.075, -0.005, 0.02]);
      //   // 장전 손잡이가 오른쪽(왼손이 총 위로 넘어감) / 위(바로 잡음)
      // 장전 손잡이: 위(벌떼) = 왼손이 바로 당김 / 오른쪽(파도·물총새·너울) = 오른손이 손잡이를 놓고 넘어가 당김(왼팔이 화면을 가로지르지 않게)
      const REL = 0.185, OUTU = v3(OUTN, [-0.03, -0.01, 0.01]), TUG = v3(G, [0, -0.004, 0]), PUSH = v3(G, [0, 0.006, 0]);   // REL = 빈 탄창을 놓는 때
      const base = [[0, L0], [0.1, G], [0.135, v3(G, [0, -0.003, -0.004])], [0.2, OUT], [0.27, LOW], [0.33, LOW], [0.43, OUTU], [0.5, OUTN], [0.585, G], [0.61, PUSH], [0.635, TUG], [0.66, G]];   // 끼운 뒤 한 번 당겨 물렸는지 확인
      const lp = !E ? trk(u, [...base, [0.76, L0]]) : slap ? trk(u, [...base, [0.745, SLO], [0.79, SL], [0.81, SL], [0.93, L0]]) : side ? trk(u, [...base, [0.76, L0]])
        : trk(u, [...base, [0.72, CH], [0.79, CHB], [0.81, CHB], [0.9, L0]]);
      const MAL = [0.25, 0.45, -1], MPL = [1, -0.05, 0.1], CAL = [0.25, -0.35, -1], CPL = [0, -1, 0.2];
      const la = !E ? trk(u, [[0, Lal], [0.1, MAL], [0.66, MAL], [0.74, Lal]]) : slap ? trk(u, [[0, Lal], [0.1, MAL], [0.66, MAL], [0.74, [0.2, 0.75, -0.6]], [0.82, [0.2, 0.75, -0.6]], [0.92, Lal]]) : side ? trk(u, [[0, Lal], [0.1, MAL], [0.66, MAL], [0.74, Lal]]) : trk(u, [[0, Lal], [0.1, MAL], [0.66, MAL], [0.71, CAL], [0.82, CAL], [0.9, Lal]]);
      const lpm = !E ? trk(u, [[0, Lpl], [0.1, MPL], [0.66, MPL], [0.74, Lpl]]) : slap ? trk(u, [[0, Lpl], [0.1, MPL], [0.66, MPL], [0.74, [1, -0.1, 0]], [0.82, [1, -0.1, 0]], [0.92, Lpl]]) : side ? trk(u, [[0, Lpl], [0.1, MPL], [0.66, MPL], [0.74, Lpl]]) : trk(u, [[0, Lpl], [0.1, MPL], [0.66, MPL], [0.71, CPL], [0.82, CPL], [0.9, Lpl]]);
      mkSet(L, lp, la, lpm, w);
      if (L && w > 0.35 && E && u > REL && u < 0.3) L.pose = "slap"; else if (L && w > 0.35 && u > 0.08 && u < 0.70) L.pose = "mag"; else if (slap && E && L && w > 0.35 && u >= 0.7 && u < 0.84) L.pose = "slap";   // 탄창을 쥘 때 손가락 자세를 탄창 파지로 전환
      if (side && R && E) {
        const RC = [CH[0] - 0.02, CH[1] + 0.002, CH[2] + 0.004], RCB = v3(RC, [0, 0, ch.slide]);
        mkSet(R, trk(u, [[0, R0], [0.66, R0], [0.73, RC], [0.79, RCB], [0.81, RCB], [0.9, R0]]), trk(u, [[0, Ral], [0.66, Ral], [0.72, [-0.25, -0.45, -1]], [0.82, [-0.25, -0.45, -1]], [0.9, Ral]]), trk(u, [[0, Rpl], [0.66, Rpl], [0.72, [-1, -0.1, 0.2]], [0.82, [-1, -0.1, 0.2]], [0.9, Rpl]]), w);
        if (w > 0.35 && u > 0.70 && u < 0.86) R.pose = "mag";
        ACT.elb = trk(u, [[0.62, [0]], [0.72, [1]], [0.82, [1]], [0.92, [0]]])[0] * w;
      }
      if (mag) {   // 빈 탄창은 REL 에 손을 떠나 떨어지고, 손은 그대로 주머니로. 새 탄창은 화면 밖(0.3)에서 손에 들려 나옴
        const hold = rx => { mag.position.set((lp[0] - G[0]) * w, (lp[1] - G[1]) * w, (lp[2] - G[2]) * w); mag.rotation.x = rx * w; };
        if (u >= 0.1 && u < (E ? REL : 0.3)) hold(-0.12 * smo((u - 0.1) / 0.035) - 0.22 * smo((G[1] - lp[1]) / 0.16));   // 앞을 축으로 살짝 꺾어 뽑음
        else if (E && u >= REL && u < 0.3) magFall(mag, (u - REL) * dur, [-0.35, -0.55, 0.15], [-2.6, 0.5, 1.8]);
        else if (u >= 0.3 && u < 0.585) { hold(-0.42 * smo((G[1] - lp[1]) / 0.16)); propOn("rnd", mag, 0, mi.y + 0.004, mi.z - 0.004); }   // 새 탄창 맨 위에 보이는 총알 두 발
        else if (u >= 0.585 && u < 0.66) hold(0);
      }
      if (bolt && ch && E) bolt.position.z = slap ? trk(u, [[0, [0]], [0.02, [ch.slide]], [0.79, [ch.slide]], [0.805, [0]]])[0] * w : trk(u, [[0, [0]], [0.72, [0]], [0.79, [ch.slide]], [0.805, [ch.slide]], [0.815, [0]]])[0] * w;
      // 12/24 탄창을 가는 동안 총이 한 자리에 굳어 있던 것 → 탄창 입구를 보여 주며 들고, 뽑힐 때 끌려 내려가고, 새 탄창을 마중 나가 받고, 물리면 툭 올라옴
      const CA = [0.1, 0.27, 0.48, -0.13, 0, -0.11], cq = (a, b, c, x, y, z) => [CA[0] + a, CA[1] + b, CA[2] + c, CA[3] + x, CA[4] + y, CA[5] + z];
      const M1 = [[0, [0, 0, 0, 0, 0, 0]], [0.06, [0.13, 0.02, -0.2, -0.02, 0.012, 0.01]], [0.12, [0.25, 0.1, -0.46, -0.05, 0.045, 0.02]], [0.2, [0.16, 0.05, -0.37, -0.05, 0.018, 0.02]], [0.29, [0.25, 0.1, -0.46, -0.055, 0.05, 0]], [0.4, [0.32, 0.15, -0.57, -0.045, 0.058, 0.01]], [0.5, [0.27, 0.12, -0.54, -0.045, 0.04, 0.01]], [0.575, [0.2, 0.1, -0.47, -0.05, 0.02, 0.02]], [0.61, [0.26, 0.09, -0.42, -0.05, 0.05, 0.015]], [0.65, [0.2, 0.1, -0.4, -0.05, 0.03, 0.02]]];
      pose = trk(u, !E ? [...M1, [0.75, [0, 0, 0, 0, 0, 0]]] : side ? [...M1, [0.725, cq(0, 0, 0, 0, 0, 0)], [0.785, cq(0.06, -0.05, 0.08, 0, 0.004, 0.035)], [0.805, cq(0.06, -0.05, 0.08, 0, 0.004, 0.035)], [0.83, cq(-0.03, 0.02, -0.04, 0, -0.004, -0.02)], [0.95, [0, 0, 0, 0, 0, 0]]]
        : slap ? [...M1, [0.74, [0.16, 0.12, -0.42, -0.07, 0.045, -0.03]], [0.785, [0.14, 0.1, -0.44, -0.07, 0.04, -0.02]], [0.82, [0.12, 0.02, -0.3, -0.05, 0.03, -0.02]], [0.95, [0, 0, 0, 0, 0, 0]]]
        : [...M1, [0.72, [0.1, 0.12, -0.1, -0.06, 0.03, -0.03]], [0.79, [0.17, 0.06, -0.16, -0.06, 0.035, 0.01]], [0.805, [0.17, 0.06, -0.16, -0.06, 0.035, 0.01]], [0.83, [0.05, 0.1, -0.06, -0.06, 0.015, -0.04]], [0.95, [0, 0, 0, 0, 0, 0]]]);
    } else if (kind === "pistol" && mi) {
      const dir = [0, -mi.len, -mi.curve], dl = Math.hypot(dir[1], dir[2]); dir[1] /= dl; dir[2] /= dl;
      const B = [0, mi.y - mi.len - 0.006, mi.z - mi.curve];   // 밑판(손바닥이 밀어 올리는 곳)
      const BELOW = v3(B, dir, 0.075), LOW = v3(B, MOBILE ? REL_PH.pistol.low : REL_LOW.pistol);
      const HO = [-0.017 - dir[0] * 0.036, -dir[1] * 0.036, -dir[2] * 0.036], mp = trk(u, [[0.32, LOW], [0.46, BELOW], [0.56, B]]);   // 새 탄창은 몸통을 감아쥐고 가져와(HO = 밑판에서 손까지) 끝에서 손바닥으로 밀어 넣음(손끝에 떠 있던 것)
      const lp = trk(u, [[0, L0], [0.06, v3(L0, [-0.03, -0.04, 0.02])], [0.2, v3(LOW, HO)], [0.32, v3(LOW, HO)], [0.46, v3(BELOW, HO)], [0.5, v3(v3(B, dir, 0.045), HO)], [0.56, B], [0.6, v3(B, [0, 0.004, 0])], [0.63, B], [0.73, L0]]);   // 12/27 끼운 손은 바로 받치는 자리로(왼팔이 총 위를 덮으며 당기던 것 → 오른손 엄지로 멈치를 눌러 미끄럼틀이 닫힘)
      const IAL = [0.2, 0.2, -1], IPL = [0, 1, 0.15];
      const HAL = [0.25, 0.45, -1], HPL = [1, -0.05, 0.1];
      mkSet(L, lp, trk(u, [[0, Lal], [0.2, HAL], [0.48, HAL], [0.555, IAL], [0.63, IAL], [0.72, Lal]]), trk(u, [[0, Lpl], [0.2, HPL], [0.48, HPL], [0.555, IPL], [0.63, IPL], [0.72, Lpl]]), w);
      if (L && w > 0.35 && u > 0.2 && u < 0.515) L.pose = "mag";
      if (mag) {
if (u < 0.3) { const t = Math.max(0, u - 0.08) * dur; if (t < 0.045) mag.position.set(dir[0] * t * 0.7, dir[1] * t * 0.7, dir[2] * t * 0.7); else magFall(mag, t - 0.045, [dir[0] * 0.75, dir[1] * 0.75, dir[2] * 0.75], [0.9, 0, -0.5]); if (u < 0.08) ACT.mR = null; }
        else if (u < 0.56) { mag.position.set((mp[0] - B[0]) * w, (mp[1] - B[1]) * w, (mp[2] - B[2]) * w); mag.visible = u > 0.33; }
      }
      if (bolt && ch && E) bolt.position.z = u < 0.76 ? ch.slide * 0.92 : ch.slide * 0.92 * Math.max(0, 1 - (u - 0.76) * dur / 0.035);   // 다 쏜 권총은 미끄럼틀이 뒤에 멈춰 있다가 한 번에 닫힘
      pose = trk(u, [[0, [0, 0, 0, 0, 0, 0]], [0.08, [0.3, 0.3, 0.3, -0.08, 0.1, 0.05]], [0.56, [0.28, 0.3, 0.3, -0.08, 0.095, 0.05]], [0.59, [0.31, 0.3, 0.3, -0.08, 0.115, 0.05]], [0.63, [0.26, 0.28, 0.28, -0.075, 0.085, 0.05]], ...(E ? [[0.72, [0.12, 0.12, 0.1, -0.035, 0.04, -0.05]], [0.76, [0.12, 0.12, 0.1, -0.035, 0.04, -0.05]], [0.93, [0, 0, 0, 0, 0, 0]]] : [[0.735, [0, 0, 0, 0, 0, 0]]])]);
    } else if (kind === "shotgun" && info.port) {
      const P = [0, info.port.y - 0.012, info.port.z], AP = v3(P, [-0.01, -0.07, 0.03]), IN = v3(P, [0, 0.02, -0.03]), LOW = v3(P, MOBILE ? REL_PH.shotgun.low : REL_LOW.shotgun);
      const n = Math.max(1, Math.min(5, ACT.relNeed)), a0 = 0.1, a1 = E ? 0.84 : 0.9, span = (a1 - a0) / n;
      let lp = L0, la = Lal, lpm = Lpl, shell = false;
      const SAL = MOBILE ? REL_PH.shotgun.al : [0.05, 0.2, -1], SPL = [0.15, 1, 0];
      if (u < a0) { const t = u / a0; lp = trk(t, [[0, L0], [1, LOW]]); }
      else if (u < a1) {
        const i = Math.floor((u - a0) / span), t = (u - a0 - i * span) / span;
        lp = trk(t, [[0, LOW], [0.32, AP], [0.54, IN], [0.62, IN], [0.86, LOW], [1, LOW]]); la = SAL; lpm = SPL; shell = t < 0.6 || (t > 0.9 && i < n - 1);
        if (ACT.cueShell !== i && t >= 0.55) { ACT.cueShell = i; const A = AUD(); A && A.foley && A.foley("shell"); }
      } else { const t = (u - a1) / (1 - a1); lp = trk(t, [[0, LOW], [0.3, L0], ...(E ? [[0.45, v3(L0, [0, 0, info.pump ? info.pump.slide : 0.07])], [0.62, L0]] : [[0.62, L0]])]); }
      if (u < a1 && u >= a0) { mkSet(L, lp, la, lpm, w); } else mkSet(L, lp, Lal, Lpl, w);
      if (L && w > 0.5 && u > a0 * 0.5 && u < a1) L.pose = "pinch";
      if (shell && L && w > 0.5) propOn("shell", L.o, SHELL_AT[0], SHELL_AT[1], SHELL_AT[2]);   // 12/22 산탄 한 발은 엄지·검지·중지 끝으로 집음(손끝 앞으로 반쯤 나와 보이게)
      if (bolt && info.pump && u > a1 && E) bolt.position.z = trk((u - a1) / (1 - a1), [[0.3, [0]], [0.45, [info.pump.slide]], [0.62, [0]]])[0] * w;   // 12/23: 손이 앞손잡이에 닿은 뒤에만 같이 밀림(손이 돌아오는 동안 혼자 밀리던 것)
      pose = trk(u, [[0, [0, 0, 0, 0, 0, 0]], [0.1, SG_POSE], [a1, SG_POSE], [a1 + 0.06, [0.05, 0, 0, 0, 0, 0]], [1, [0, 0, 0, 0, 0, 0]]]);
      if (u > a0 && u < a1) { const t = ((u - a0) % span) / span; pose[0] += 0.025 * Math.sin(Math.min(1, Math.max(0, (t - 0.55) / 0.15)) * Math.PI); }
    } else if (kind === "twin" && info.hinge && bolt) {
      // 12/26 돌풍: 총열을 꺾어 열고(왼손이 앞덮개를 내림) → 빈 껍데기가 튀고 → 두 발을 한 번에 밀어 넣고 → 다시 올려 닫음
      const hg = info.hinge, th = -trk(u, [[0, [0]], [0.08, [0]], [0.17, [0.62]], [0.72, [0.62]], [0.84, [0]]])[0] * w, c = Math.cos(th), sn = Math.sin(th);
      const at = p => { const y = p[1] - hg.y, z = p[2] - hg.z; return [p[0], hg.y + y * c - z * sn, hg.z + y * sn + z * c]; };
      bolt.rotation.x = th; bolt.position.set(0, hg.y - (hg.y * c - hg.z * sn), hg.z - (hg.y * sn + hg.z * c));
      const F = at(L0), B = at([0, info.breech.y, info.breech.z]), ax = [0, -sn, c], BACK = v3(B, ax, 0.075), SEAT = v3(B, ax, 0.018), HO = [-0.012, -0.02, 0.036], LOW = v3(L0, MOBILE ? REL_PH.twin.low : [-0.08, -0.36, 0.2]);
      const lp = trk(u, [[0, L0], [0.08, L0], [0.17, F], [0.22, F], [0.32, LOW], [0.38, LOW], [0.5, v3(BACK, HO)], [0.6, v3(SEAT, HO)], [0.63, v3(SEAT, HO)], [0.72, F], [0.84, F], [1, L0]]);
      const SAL = [0.62, 0.25, -0.8], SPL = [0.25, 0.9, 0.3];
      mkSet(L, lp, trk(u, [[0, Lal], [0.24, Lal], [0.42, SAL], [0.63, SAL], [0.72, Lal]]), trk(u, [[0, Lpl], [0.24, Lpl], [0.42, SPL], [0.63, SPL], [0.72, Lpl]]), w);
      if (L && w > 0.5 && u > 0.26 && u < 0.67) L.pose = "pinch";
      if (u > 0.3 && u < 0.615 && L && w > 0.5) propOn("pair", vm, lp[0] - HO[0], lp[1] - HO[1], lp[2] - HO[2] + 0.004, th, 0, 0);
      pose = trk(u, [[0, [0, 0, 0, 0, 0, 0]], [0.1, [0.12, 0.12, 0.18, -0.06, 0.05, -0.06]], [0.2, [0.3, 0.2, 0.22, -0.08, 0.075, -0.08]], [0.66, [0.3, 0.2, 0.22, -0.08, 0.075, -0.08]], [0.8, [0.12, 0.1, 0.1, -0.04, 0.03, -0.04]], [0.86, [-0.03, 0, -0.03, 0, 0.012, 0]], [1, [0, 0, 0, 0, 0, 0]]]);
    } else if (kind === "revolver" && info.cyl && bolt) {
      const c = info.cyl, py = c.y - c.r * 1.25, th = trk(u, [[0, [0]], [0.12, [0]], [0.2, [1.35]], [0.76, [1.35]], [0.82, [0]]])[0] * w;
      bolt.rotation.z = th; bolt.position.set(py * Math.sin(th), py * (1 - Math.cos(th)), 0);
      const OC = [-(c.y - py) * Math.sin(1.35), py + (c.y - py) * Math.cos(1.35), c.z], BACK = [OC[0], OC[1], c.z1 + 0.035], SEAT = [OC[0], OC[1], c.z1 + 0.016];
      const NEAR = v3(OC, [-0.03, -0.025, 0.01]), LOW = v3(L0, MOBILE ? REL_PH.revolver.low : REL_LOW.revolver);
      const lp = trk(u, [[0, L0], [0.1, v3(L0, [-0.02, 0.01, -0.01])], [0.22, NEAR], [0.34, NEAR], [0.42, LOW], [0.5, LOW], [0.58, BACK], [0.63, SEAT], [0.68, SEAT], [0.74, v3(NEAR, [0.0, 0.0, 0.0])], [0.82, v3(L0, [-0.01, 0.01, 0])], [0.92, L0]]);
      const LAL = [0.1, 1, -0.2], LPL = [0, 0.1, -1];
      mkSet(L, lp, trk(u, [[0, Lal], [0.45, Lal], [0.54, LAL], [0.7, LAL], [0.78, Lal]]), trk(u, [[0, Lpl], [0.45, Lpl], [0.54, LPL], [0.7, LPL], [0.78, Lpl]]), w);
      if (u > 0.44 && u < 0.69 && L && w > 0.5) propOn("loader", L.o, 0, 0.0, -0.016);
      pose = trk(u, [[0, [0, 0, 0, 0, 0, 0]], [0.12, [0.1, 0.15, 0.35, -0.08, 0.07, -0.08]], [0.22, [0.15, 0.15, 0.45, -0.08, 0.08, -0.1]], [0.3, [0.95, 0.1, 0.3, -0.07, 0.13, -0.06]], [0.36, [0.95, 0.1, 0.3, -0.07, 0.13, -0.06]], [0.46, [-0.15, 0.35, 0.5, -0.09, 0.08, -0.14]], [0.74, [-0.15, 0.35, 0.5, -0.09, 0.08, -0.14]], [0.84, [0.05, 0.05, 0.1, -0.02, 0.01, -0.02]], [0.95, [0, 0, 0, 0, 0, 0]]]);
      if (u > 0.79 && u < 0.85) pose[2] -= 0.12 * Math.sin((u - 0.79) / 0.06 * Math.PI);   // 손목 털어 닫음
    } else if (kind === "sniper" && ch) {
      const K = [ch.x + 0.004, ch.y + 0.004, ch.z], KU = v3(K, [-0.004, 0.012, 0]), KB = v3(KU, [0, 0, ch.slide]);
      // 12/27 조준경이 위를 막고 있어 위에서 탄을 넣는 것은 말이 안 됨 → 아래 상자 탄창을 갈아 끼움. 다 쐈으면 노리쇠를 열어 두고 갈고 닫음, 남았으면 탄창만
      if (E) {
        const rp = trk(u, [[0, R0], [0.09, K], [0.12, KU], [0.19, KB], [0.72, KB], [0.79, KU], [0.83, K], [0.94, R0]]), RAL = [-0.3, -0.5, -1], RPL = [-0.6, -0.8, 0];
        mkSet(R, rp, trk(u, [[0, Ral], [0.08, RAL], [0.85, RAL], [0.94, Ral]]), trk(u, [[0, Rpl], [0.08, RPL], [0.85, RPL], [0.94, Rpl]]), w);
        { const k = trk(u, [[0, [0]], [0.08, [1]], [0.84, [1]], [0.94, [0]]])[0] * w; R.wr = BOLT_WR; R.wrK = k; ACT.elb = BOLT_ELB * k; if (k > 0.5) R.pose = "bolt"; }
        if (bolt) { const bz = (rp[2] - K[2]), by_ = (rp[1] - K[1]); bolt.position.set(0, u > 0.07 && u < 0.86 ? Math.max(0, by_) * w : 0, u > 0.11 && u < 0.84 ? Math.max(0, bz) * w : 0); }
      }
      if (mi) {
        const G = [-mi.w - 0.006, mi.y - 0.034, mi.z + 0.004], OUT = v3(G, [-0.02, -0.11, 0.03]), OUTN = v3(G, [-0.006, -0.055, 0.012]), LOW = v3(G, MOBILE ? REL_PH.sniper.low : REL_LOW.sniper), REL = 0.305;
        const lp = trk(u, [[0, L0], [0.12, L0], [0.22, G], [0.25, v3(G, [0, -0.002, -0.003])], [0.32, OUT], [0.38, LOW], [0.43, LOW], [0.52, OUT], [0.565, OUTN], [0.63, G], [0.65, v3(G, [0, 0.005, 0])], [0.675, G], [0.77, L0]]);
        const MAL = [0.25, 0.4, -1], MPL = [1, 0.05, 0.1];
        mkSet(L, lp, trk(u, [[0, Lal], [0.12, Lal], [0.21, MAL], [0.67, MAL], [0.76, Lal]]), trk(u, [[0, Lpl], [0.12, Lpl], [0.21, MPL], [0.67, MPL], [0.76, Lpl]]), w);
        if (L && w > 0.35 && u > 0.17 && u < 0.71) L.pose = E && u > REL && u < 0.41 ? "slap" : "mag";
        if (mag) {
          const hold = rx => { mag.position.set((lp[0] - G[0]) * w, (lp[1] - G[1]) * w, (lp[2] - G[2]) * w); mag.rotation.x = rx * w; }, far = () => smo((G[1] - lp[1]) / 0.1);
          if (u >= 0.22 && u < (E ? REL : 0.4)) hold(-0.1 * smo((u - 0.22) / 0.03) - 0.2 * far());
          else if (E && u >= REL && u < 0.41) magFall(mag, (u - REL) * dur, [-0.3, -0.5, 0.15], [-2.4, 0.4, 1.8]);
          else if (u >= 0.4 && u < 0.63) { hold(-0.35 * far()); propOn("rnd", mag, 0, mi.y + 0.013, mi.z - 0.004); }
          else if (u >= 0.63 && u < 0.68) hold(0);
        }
      }
      const SP = [0.04, 0.22, 0.3, -0.05, -0.05, -0.36], sp = (a, b) => [SP[0] + a, SP[1], SP[2], SP[3], SP[4] + b, SP[5]];
      pose = trk(u, [[0, [0, 0, 0, 0, 0, 0]], [0.1, SP], [0.2, sp(0.02, 0)], [0.25, sp(0.16, 0.05)], [0.32, sp(0.1, 0.03)], [0.45, sp(0.2, 0.06)], [0.6, sp(0.14, 0.04)], [0.64, sp(0.19, 0.06)], [0.68, sp(0.06, 0.02)], ...(E ? [[0.73, SP], [0.84, SP], [0.95, [0, 0, 0, 0, 0, 0]]] : [[0.775, [0, 0, 0, 0, 0, 0]]])]);
    }
    // 소리 박자
    const cues = ACT_CUES[kind] || [];
    while (ACT.cue < cues.length && u >= cues[ACT.cue][0]) { const A = AUD(); if (!E && cues[ACT.cue][2]) { ACT.cue++; continue; } if (A && A.foley) A.foley(cues[ACT.cue][1]); const kk = REL_KICK[cues[ACT.cue][1]]; if (kk) for (let i = 0; i < 6; i++) RS_V[i] += kk[i]; ACT.cue++; }
    return pose;
  }
  // 쏜 뒤 펌프·노리쇠 손동작(산탄·저격): 소리(총소리 표의 cyc)와 같은 박자
  function actCycle(t, ik, info, wid) {
    if (wid === "shotgun" && info.pump && ik.L) {
      const k = trk(t, [[0.2, [0]], [0.33, [1]], [0.45, [1]], [0.57, [0]]])[0], r = ik.L.o.userData.rest;
      ik.L.o.position.z = r.z + info.pump.slide * k; if (info.boltG) info.boltG.position.z = info.pump.slide * k;
      return [0.03 * k, 0, 0.06 * k, 0, 0, 0.01 * k];
    }
    if (wid === "sniper" && info.ch && ik.R) {
      const ch = info.ch, R = ik.R, r = R.o.userData.rest, R0 = [r.x, r.y, r.z], K = [ch.x + 0.004, ch.y + 0.004, ch.z], KU = v3(K, [-0.004, 0.012, 0]), KB = v3(KU, [0, 0, ch.slide]);
      const rp = trk(t, [[0.1, R0], [0.27, K], [0.31, KU], [0.42, KB], [0.74, KB], [0.84, KU], [0.98, K], [1.15, R0]]);
      const wv = trk(t, [[0.1, [0]], [0.25, [1]], [1.02, [1]], [1.15, [0]]])[0];
      mkSet(R, rp, [-0.3, -0.5, -1], [-0.6, -0.8, 0], 1); R.along.lerp(R.along0, 1 - wv); R.palm.lerp(R.palm0, 1 - wv); R.wr = BOLT_WR; R.wrK = wv; ACT.elb = BOLT_ELB * wv; if (wv > 0.5) R.pose = "bolt";
      if (info.boltG) info.boltG.position.set(0, t > 0.28 && t < 0.99 ? Math.max(0, rp[1] - K[1]) : 0, t > 0.3 && t < 0.97 ? Math.max(0, rp[2] - K[2]) : 0);
      return [0.03 * wv, 0.18 * wv, 0.28 * wv, -0.05 * wv, -0.04 * wv, -0.32 * wv];
    }
    return null;
  }
  // 12/26 노리쇠 소리 네 박자(손 그림과 같은 시각): 젖힘 '찰' · 끝까지 당김 '칵' · 밀어 넣음 '철' · 눌러 잠금 '컥'
  const BOLT_CUE = [[0.28, 0], [0.36, 1], [0.8, 2], [0.96, 3]];
  function boltCue(a, b) { const A = AUD(); if (!A || !A.boltIsle || (player && player.reloadT > 0)) return; for (const c of BOLT_CUE) if (c[0] >= a && c[0] < b) A.boltIsle(c[1]); }
  // 매 그림: 손·총·탄창 자세를 정함(updateFpRig 바로 앞). f = 나
  function fpAct(dt, f) {
    if (!_v6a) { _v6a = new THREE.Vector3(); _v6b = new THREE.Vector3(); _q6 = new THREE.Quaternion(); }
    ACT.clk += dt;
    const ik = vm.userData.ik || {}, info = vm.userData.act || {};
    mkReset(ik.L); mkReset(ik.R); propsOff(); ACT.elb = 0;
    if (info.magG) { info.magG.position.set(0, 0, 0); info.magG.rotation.set(0, 0, 0); info.magG.visible = true; }
    if (info.boltG) { info.boltG.position.set(0, 0, 0); info.boltG.rotation.set(0, 0, 0); }
    if (info.boltG && info.ch && !ACT.relOn && actKind(vmId) === "pistol" && f.slots[f.cur] && f.slots[f.cur].w === vmId && f.slots[f.cur].mag <= 0) info.boltG.position.z = info.ch.slide * 0.92;   // 12/27 다 쏜 권총은 미끄럼틀이 뒤에 멈춤(장전으로 닫힘)
    const pose = [0, 0, 0, 0, 0, 0], add = (p, k = 1) => { if (p) for (let i = 0; i < 6; i++) pose[i] += p[i] * k; };
    const applyPose = () => { vm.position.x += pose[3]; vm.position.y += pose[4]; vm.position.z += pose[5]; vm.rotation.x += pose[0]; vm.rotation.y += pose[1]; vm.rotation.z += pose[2]; pose.fill(0); camera.updateMatrixWorld(true); vm.updateMatrixWorld(true); };
    // 장전
    if (ACT.relOn) { if (f.reloadT > 0 && f.alive && vmId === ACT.relW) { ACT.relT += Math.max(dt, animDt); ACT.relU = Math.min(1, ACT.relT / ACT.relDur); ACT.relFade = 1; } else ACT.relOn = false; }
    if (!ACT.relOn && ACT.relFade > 0) ACT.relFade = vmId === ACT.relW ? Math.max(0, ACT.relFade - dt * 6) : 0;
    if (ACT.relFade > 0 && vmId === ACT.relW && !NOREL[vmId]) { const k = ACT.relOn ? smo(Math.min(1, ACT.relU / 0.1, (1 - ACT.relU) / 0.1)) : 0; add([ARM_DROP.lrx, 0, 0, 0, ARM_DROP.ly, ARM_DROP.lz], k * ACT.relFade); { const kd = actKind(vmId), up = MOBILE ? (REL_PH[vmId] || REL_PH[kd]).up : kd === "mag" ? MAG_REL.up : REL_UP_HG[kd] || null; if (up) add(up, k * ACT.relFade * (1 - adsAmt)); } }   // 장전 중엔 총을 화면 아래로(손이 화면 아래에서 일함)
    if (ACT.relFade > 0 && vmId === ACT.relW && !NOREL[vmId]) add(relSpring(dt, actReload(ACT.relOn ? ACT.relU : Math.max(ACT.relU, 0), ik, info, ACT.relFade * (ACT.relOn ? 1 : smo(ACT.relFade)))));
    // 쏜 뒤 펌프·노리쇠
    if (ACT.cycT >= 0) { if (ACT.cycW === "sniper") boltCue(ACT.cycT, ACT.cycT + dt); ACT.cycT += dt; if (ACT.cycT > 1.2 || ACT.cycW !== vmId || f.reloadT > 0) ACT.cycT = -1; else add(actCycle(ACT.cycT, ik, info, vmId)); }
    // 12/21 쏠 때마다: 슬라이드·노리쇠(장전 손잡이·배출구 속 노리쇠)가 뒤로 튕겼다 돌아옴 / 리볼버 실린더가 한 칸(60도) 돎. 모양만(계산·탄도 무관)
    if (ACT.boltT >= 0) {
      ACT.boltT += dt; const D = BOLT_DUR[vmId] || 0.08, t = ACT.boltT, bg = info.boltG;
      if (t >= D || ACT.boltW !== vmId || !bg || f.reloadT > 0 || ACT.relFade > 0) ACT.boltT = -1;
      else if (info.cyl) { const c = info.cyl, th = -(Math.PI / 3) * (1 - smo(t / D)); bg.rotation.z = th; bg.position.set(c.y * Math.sin(th), c.y * (1 - Math.cos(th)), 0); }
      else if (info.ch) bg.position.z = info.ch.slide * (t < D * 0.3 ? smo(t / (D * 0.3)) : 1 - smo((t - D * 0.3) / (D * 0.7)));
    }
    // 바꾸기: 왼손은 총보다 조금 늦게 올라옴 + 총이 돌며 올라옴
    const eqL = Math.max(equipT, vmId === "sniper" ? Math.min(1, slingK * 1.6) : 0);   // 저격총을 어깨 너머로 넘길 때도 왼손은 먼저 놓음
    if (eqL > 0 && ik.L && !NOREL[vmId]) { const r = ik.L.o.userData.rest, k = smo(Math.min(1, eqL * 1.4)); mkSet(ik.L, [r.x - 0.08, r.y - 0.3, r.z + 0.15], null, null, k); pose[2] += equipT * 0.45; }
    // 줍기: 왼손이 발밑 앞으로 뻗었다 돌아옴
    if (ACT.pickT > 0) {
      ACT.pickT = Math.max(0, ACT.pickT - dt); const t = 0.5 - ACT.pickT, k = trk(t, [[0, [0]], [0.16, [1]], [0.28, [1]], [0.5, [0]]])[0];
      if (vmId === "bow" || vmId === "oar") { if (!(f.healT > 0)) add([0, -0.07, 0.03, -0.12, 0, 0.1], k); }   // 활·노는 두 손이 다 묶여 있어 손을 떼지 않고 몸만 숙임
      else if (!(f.reloadT > 0) && !(f.healT > 0)) { add([-0.12, 0.1, -0.15, 0.02, -0.04, 0], k); applyPose(); mkCam(ik.L, [-0.06, -0.5, -0.42], [0.05, -0.85, -0.5], [0.1, -0.3, -1], k * 0.95); }
    }
    // 수류탄·연막탄: 핀 뽑기 → 뒤로 젖힘 → 던짐
    if (vmId === "fist") actNade(dt, ik, f);
    // 붕대: 총을 내리고 두 손으로 왼팔뚝에 감음(손목 돌림)
    const healing = f.healT > 0 && f.alive;
    ACT.healK += ((healing ? 1 : 0) - ACT.healK) * Math.min(1, dt * 7);
    if (ACT.healK > 0.01) {
      const k = ACT.healK; if (healing) ACT.healT += dt; else ACT.healT = Math.max(0, ACT.healT);
      add([-0.9, 0.3, 0.5, 0.06, -0.32, 0.08], k);
      applyPose();
      const a = ACT.healT * 9.5, C = [-0.06, -0.2, -0.5];   // 12/17 감독: 손이 조준점 아래에 머물게
      mkCam(ik.L, [0.05, -0.19, -0.5], [1, 0.15, -0.15], [-0.1, 0.3, 1], k);
      const rp = [C[0] + 0.03, C[1] + Math.sin(a) * 0.045, C[2] + Math.cos(a) * 0.045];
      mkCam(ik.R, rp, [-1, 0.05, 0], [C[0] - rp[0], C[1] - rp[1], C[2] - rp[2]], k);
      if (ik.R && k > 0.6) propOn("roll", ik.R.o, -0.012, 0.004, -0.01);
      ACT.bandOn = k > 0.6 ? Math.min(1, ACT.healT / 2.4) : -1;
      if (healing && (ACT.tapeT -= dt) <= 0) { ACT.tapeT = 0.62; const A = AUD(); A && A.foley && A.foley("tape"); }
    } else { ACT.healT = 0; ACT.bandOn = -1; }
    applyPose();   // 총 자세를 더함
    const armT = Math.max(ACT.relFade > 0 && vmId === ACT.relW && !NOREL[vmId] ? ACT.relFade : 0, ACT.healK, ACT.cycT >= 0 ? 1 : 0);
    ACT.armK += (armT - ACT.armK) * Math.min(1, dt * 9);
  }
  // 12/26 활: 당긴 정도 k(0 시위만 걸림 → 1 끝까지)로 활채 둘·시위·화살·오른손을 한꺼번에 맞춤. 쏘면 시위가 떨고, 장전 = 오른손이 허리 화살통에서 새 화살을 꺼내 시위에 먹임
  const BOWA = { d: 0, k: 0, shotT: 9, need: 1 };
  function actBow(dt, f) {
    const ud = vm.userData, X = ud.bow, ik = ud.ik || {}, info = ud.act || {}; if (!X || !X.str) return;
    vm.position.x += 0.034 * adsAmt; vm.position.y -= 0.02 * adsAmt; vm.position.z -= 0.13 * adsAmt; vm.rotation.z -= 0.2 * adsAmt; vm.rotation.y += 0.02 * adsAmt;   // 12/27 당길 때 활채와 손이 가운데 표적을 가리지 않게: 오른쪽 아래로, 조금 멀리, 더 눕혀서
    const B = BOWA, sl = f.slots[f.cur], rel = ACT.relOn && ACT.relW === "bow", u = rel ? ACT.relU : 1, has = !!(sl && sl.w === "bow" && sl.mag > 0), on = has || (rel && u > 0.42);
    B.shotT += dt;
    // 12/27 쏘기를 누르고 있는 동안만 당김(ARROW.draw 초). 끝까지 당긴 채 오래 있으면 팔이 살짝 떨림(그림만)
    B.d = has && !rel && f.alive && f.input && f.input.fire && !(f.reloadT > 0) && !(f.fireCd > 0) && !(f.healT > 0) && equipT <= 0.2 ? Math.min(1, B.d + dt / S.ARROW.draw) : 0; B.hold = B.d >= 1 ? (B.hold || 0) + dt : 0;
    if (has && !B.tip && inMatch && (!st.duel || st.duel.stage === "fight")) { B.tip = 1; let n = 0; try { n = +localStorage.getItem("isleBowTip") || 0; if (n < 3) localStorage.setItem("isleBowTip", n + 1); } catch (e) {} if (n < 3) centerMsg("누르고 있으면 당기고 놓으면 쏴요<small>끝까지 당길수록 멀리, 세게 날아가요</small>", 3, "", 1); }
    const want = has && !rel ? Math.max(0.14 * (1 - runK) + 0.1 * adsAmt, 0.14 + 0.86 * S.drawPow(B.d * S.ARROW.draw)) + (B.hold > 0.6 ? 0.012 * Math.sin(B.hold * 31) * Math.min(1, B.hold - 0.6) : 0) : 0;
    B.k = B.shotT < 0.05 || equipT > 0 ? 0 : B.k + (want - B.k) * (1 - Math.exp(-dt * (want > B.k ? 13 : 16)));
    const vib = B.shotT < 0.5 ? 0.02 * Math.sin(B.shotT * 95) * Math.exp(-B.shotT * 11) : 0, nz = X.gz + X.rest + (X.full - X.rest) * B.k, P = X.solve(nz - vib);
    // 활채
    for (let i = 0; i < 2; i++) { const G = i ? info.boltG : info.magG; if (!G) continue; const o = _v6a.fromArray(X.root(i ? -1 : 1)).applyMatrix4(X.m); G.quaternion.setFromAxisAngle(_v6b.set(1, 0, 0).applyMatrix4(X.m), (i ? -1 : 1) * P.phi[i]); G.position.copy(o).sub(o.clone().applyQuaternion(G.quaternion)); }
    // 시위 두 가닥
    const N = new THREE.Vector3(P.N[0], P.N[1], P.N[2]);
    for (let i = 0; i < 2; i++) { const A = _v6a.fromArray(P.tip[i]).applyMatrix4(X.m), o = X.str[i]; _v6b.copy(N).sub(A); const l = _v6b.length(); o.position.copy(A).addScaledVector(_v6b, 0.5); o.scale.set(1, l, 1); o.quaternion.setFromUnitVectors(_bowUp || (_bowUp = new THREE.Vector3(0, 1, 0)), _v6b.normalize()); }
    X.serve.position.copy(N); X.serve.quaternion.copy(X.str[0].quaternion).slerp(X.str[1].quaternion.clone().multiply(_q6.set(1, 0, 0, 0)), 0.5);
    // 오른손과 화살
    const R = ik.R, gr = SPEC_GRIP.bowR, hz = N.z + gr.o[2], H0 = [gr.o[0], gr.o[1], hz], ar = X.arrow; let hp = H0, held = 0, al = gr.al, pa = gr.pa;
    if (rel) {
      const Q = [0.16, -0.42, 0.3], BACK = v3(H0, [0.03, -0.015, 0.1]);
      hp = trk(u, [[0, H0], [0.07, BACK], [0.34, Q], [0.44, Q], [0.7, v3(H0, [0.05, -0.05, 0.11])], [0.84, v3(H0, [0.004, -0.002, 0.018])], [0.92, H0], [1, H0]]);
      const w = trk(u, [[0, [0]], [0.3, [1]], [0.46, [1]], [0.8, [0]]])[0]; al = [gr.al[0], gr.al[1] - 0.8 * w, gr.al[2]]; pa = gr.pa; held = u > 0.42 && u < 0.9 ? 1 : 0;
      if (B.cue !== 1 && u > 0.36) { B.cue = 1; const A = AUD(); A && A.foley && A.foley("arrowOut"); } if (B.cue !== 2 && u > 0.88) { B.cue = 2; const A = AUD(); A && A.foley && A.foley("nock"); }
    } else { B.cue = 0; if (B.shotT < 0.32) { const q = Math.sin(Math.min(1, B.shotT / 0.32) * Math.PI); hp = v3(H0, [0.05 * q, -0.01 * q, 0.16 * q + (X.full - X.rest) * Math.exp(-B.shotT * 16) * 0.6]); } }
    if (R) { mkSet(R, hp, al, pa, 1); if (equipT > 0) mkSet(R, [hp[0] + 0.05, hp[1] - 0.12, hp[2] + 0.06], null, null, smo(equipT)); }
    if (ar) {
      ar.visible = on && f.healT <= 0;
      if (held) { ar.position.set(hp[0] - gr.o[0], hp[1] - gr.o[1] + N.y, hp[2] - gr.o[2]); const w = trk(u, [[0.42, [1]], [0.72, [0.28]], [0.86, [0]]])[0]; ar.rotation.set(1.1 * w, 0.35 * w, 0); }
      else { ar.position.copy(N); ar.rotation.set(Math.atan2(X.ay(X.gz) - N.y + 0.004, N.z - X.gz), 0, 0); }
    }
    const j = B.shotT < 0.3 ? Math.sin(Math.min(1, B.shotT / 0.3) * Math.PI) : 0; vm.rotation.z += 0.05 * j; vm.rotation.x -= 0.045 * j; vm.position.z -= 0.012 * j;   // 놓은 뒤 활이 앞으로 살짝 숙음
    if (rel) { const q = Math.sin(Math.min(1, u) * Math.PI); vm.rotation.z -= 0.16 * q; vm.position.y -= 0.018 * q; }
    camera.updateMatrixWorld(true); vm.updateMatrixWorld(true);
  }
  let _bowUp = null;
  // 12/26 노: 오른쪽 뒤로 젖혔다(0.2초) 앞을 왼쪽으로 크게 훑고 돌아옴. 판정(wind)과 같은 박자
  const OARA = { t: 9, hit: 0 }, OAR_WR = 0.6;
  const OAR_SW = [0.02, -0.02, -0.1, 1.0, 0.7, -0.25];
  function actOar(dt) {
    const O = OARA; O.t += dt;
    { const ik = vm.userData.ik; if (ik) for (const h of [ik.R, ik.L]) if (h) { h.wr = OAR_WR; h.wrK = 1; } }   // 노를 휘두르는 동안에도 두 손목이 사람 한계 안(전에는 86도 꺾임)
    if (O.t > 0.74) return;
    const p = trk(O.t, [[0, [0, 0, 0, 0, 0, 0]], [0.15, [0.06, 0.09, 0.12, 0.12, -1.0, -0.5]], [0.2, [0.03, 0.07, 0.04, -0.18, -0.76, -0.8]], [0.255, [-0.14, 0.05, -0.1, -0.66, 0.04, -1.2]], [0.32, [-0.32, -0.02, -0.06, -0.88, 0.74, -1.35]], [0.42, [-0.34, -0.07, -0.02, -0.9, 0.82, -1.2]], [0.74, [0, 0, 0, 0, 0, 0]]]);
    { const h = (MOBILE ? HIP.ph : HIP.pc).oar, k = Math.min(smo(Math.min(1, O.t / 0.12)), 1 - smo(Math.max(0, Math.min(1, (O.t - 0.42) / 0.32)))), q = OAR_SW; vm.position.x += (q[0] - h[0]) * k; vm.position.y += (q[1] - h[1]) * k; vm.position.z += (q[2] - h[2]) * k; vm.rotation.x += (q[3] - h[3]) * k; vm.rotation.y += (q[4] - h[4]) * k; vm.rotation.z += (q[5] - h[5]) * k; }   // 쉴 때는 오른쪽 아래로 낮춰 들고(가운데를 안 가림), 휘두를 때만 예전 자리로 모음
    vm.position.x += p[0]; vm.position.y += p[1]; vm.position.z += p[2]; vm.rotation.x += p[3]; vm.rotation.y += p[4]; vm.rotation.z += p[5];
    if (O.hit && O.t > 0.2 && O.t < 0.34) { const q = Math.sin((O.t - 0.2) / 0.14 * Math.PI); vm.position.z += 0.05 * q; vm.rotation.y -= 0.3 * q; }   // 맞으면 턱 걸림
    camera.updateMatrixWorld(true); vm.updateMatrixWorld(true);
  }
  // 손에 든 투척물: 겨누는 동안 = 왼손이 핀을 뽑아 앞으로 뻗고 오른손은 귀 뒤로 젖힘 / 던짐 = 앞으로 휘둘러 놓음
  function actNade(dt, ik, f) {
    const fr = vm.userData.fistR; if (!fr) return;
    const aiming = !!fragAim;
    if (aiming) { if (ACT.aimT < 0) ACT.aimT = 0; ACT.aimT += dt; } else if (ACT.throwT <= 0) ACT.aimT = -1;
    let rp = [0, 0, 0, 0, 0, 0];
    if (ACT.aimT >= 0 && ACT.throwT <= 0) {
      const t = ACT.aimT;
      if (!ACT.pinDone && t > 0.16) { ACT.pinDone = true; const A = AUD(); A && A.foley && A.foley("pin"); }
      const PIN = [-0.16, 0.22, -0.26], lp = trk(t, [[0, ik.L.o.userData.rest.toArray()], [0.15, PIN], [0.3, [-0.2, 0.06, -0.02]], [0.5, [-0.26, 0.1, -0.2]]]);
      mkSet(ik.L, lp, trk(t, [[0, ik.L.along0.toArray()], [0.15, [0.1, 0.2, -1]], [0.4, [0.1, 0.5, -1]]]), trk(t, [[0, ik.L.palm0.toArray()], [0.15, [0.9, 0.1, 0]], [0.4, [0.3, -0.2, -1]]]), 1);
      if (t > 0.15 && t < 0.7) propOn("pin", ik.L.o, 0.01, 0.012, -0.004);
      rp = trk(t, [[0, [-0.07, 0.08, -0.08, -0.15, 0.2, 0]], [0.08, [-0.1, 0.12, -0.12, -0.2, 0.25, 0]], [0.24, [-0.1, 0.12, -0.12, -0.2, 0.25, 0]], [0.5, [0.14, 0.13, 0.2, -0.5, -0.3, 0.15]]]);   // 12/17 감독: 처음부터 수류탄·고리가 보이게 주먹을 들어 올림
    } else ACT.pinDone = false;
    if (ACT.throwT > 0) {
      ACT.throwT = Math.max(0, ACT.throwT - dt); const t = 0.42 - ACT.throwT;
      rp = trk(t, [[0, [0.14, 0.13, 0.2, -0.5, -0.3, 0.15]], [0.1, [-0.06, 0.08, -0.36, 0.35, 0.1, -0.1]], [0.22, [0.0, -0.12, -0.3, 0.7, 0.1, -0.2]], [0.42, [0.05, -0.45, 0, 0.6, 0, 0]]]);
      const lk = trk(t, [[0, [1]], [0.15, [1]], [0.4, [0]]])[0];
      mkSet(ik.L, [-0.26, 0.0, -0.05], [0.1, 0.2, -1], [0.6, -0.4, -0.3], lk);
    }
    if (rp.some(x => x)) { fr.position.set(rp[0], rp[1], rp[2]); fr.rotation.set(rp[3], rp[4], rp[5]); }
  }
  // 맨손 주먹: 잽(곧게)과 훅(오른쪽 뒤로 당겼다 호를 그리며 가운데로)을 번갈아. 판정은 그대로(그림만)
  function actPunch(dt) {
    const fr = vm.userData.fistR; if (!fr) return;
    if (punchT <= 0) { if (!(ACT.aimT >= 0 || ACT.throwT > 0)) { fr.position.set(0, 0, 0); fr.rotation.set(0, 0, 0); } return; }
    punchT = Math.max(0, punchT - dt); const tt = 0.24 - punchT;
    const P = ACT.punchHook
      ? trk(tt, [[0, [0, 0, 0, 0, 0, 0]], [0.05, [0.1, -0.015, 0.07, 0.15, -0.25, 0.35]], [0.085, [0.04, 0.05, -0.17, 0.05, 0.45, -0.75]], [0.115, [-0.19, 0.06, -0.22, 0, 0.85, -1.2]], [0.15, [-0.2, 0.05, -0.18, 0, 0.8, -1.15]], [0.24, [0, 0, 0, 0, 0, 0]]])
      : trk(tt, [[0, [0, 0, 0, 0, 0, 0]], [0.06, [-0.06, 0.05, -0.42, -0.05, 0.1, 0]], [0.1, [-0.055, 0.045, -0.4, -0.05, 0.1, 0]], [0.24, [0, 0, 0, 0, 0, 0]]]);
    fr.position.set(P[0], P[1], P[2]); fr.rotation.set(P[3], P[4], P[5]);
    if (ACT.punchHook) { const k = trk(tt, [[0, [0]], [0.05, [-0.6]], [0.115, [1]], [0.24, [0]]])[0]; vm.rotation.y += 0.05 * k; vm.rotation.z += -0.04 * k; }
  }
  // 12/23 여덟 번째 채점 '권총 손: 손끝이 갈색 공처럼 뭉치고 손잡이를 감싸지 않음': 두 손바닥을 손잡이 옆면에 붙이고 손가락은 앞쪽에서 감음(손끝이 손잡이 뒤로 뚫고 나오지 않음).
  // c = 손잡이 앞 모서리(총 좌표), o = 거기서 손까지(m, 손 크기는 총 배율과 상관없이 같으므로 배율로 나눔)
  const PISTOL_GRIP = {
    R: { o: [-0.024, -0.016, 0.008], al: [0.16, -0.22, -1], pa: [-1, 0, -0.16], f: [[0.35, 0.3, 0.2], [1.3, 1.3, 0.35], [1.35, 1.3, 0.35], [1.4, 1.3, 0.35]], tr: [[0.7, 0.5, 0], [0.1, -0.3, 0], [0, -0.2, 0]], sp: [0.03, 0, -0.02, -0.04] },
    L: { o: [0.012, -0.018, -0.012], al: [0.1, -0.35, -1], pa: [1, 0, 0.1], f: [[1.05, 1.15, 0.4], [1.1, 1.15, 0.4], [1.1, 1.15, 0.4], [1.15, 1.15, 0.4]], tr: [[0.45, 0.5, 0], [-0.1, -0.4, 0], [0, -0.25, 0]], sp: [0.03, 0, -0.02, -0.04] },
    c: { pistol: [0.013, 0.058], revolver: [0.016, 0.042], autopistol: [0.0136, 0.058], twin: [0.0158, 0.064] },
  };
  HAND_POSE.neck = { f: [[0.5, 0.5, 0.3], [1.0, 1.0, 0.5], [1.05, 1.0, 0.5], [1.1, 1.0, 0.5]], tr: PISTOL_GRIP.R.tr, sp: PISTOL_GRIP.R.sp };
  HAND_POSE.pgR = PISTOL_GRIP.R; HAND_POSE.pgL = PISTOL_GRIP.L;
  HAND_POSE.paR = { f: [[0.8, 1.7, 1.2], [1.3, 1.3, 0.35], [1.35, 1.3, 0.35], [1.4, 1.3, 0.35]], tr: [[-0.3, 0.6, 0], [0.1, 0, 0], [0, 0, 0]], sp: PISTOL_GRIP.R.sp }; HAND_POSE.paL = { f: PISTOL_GRIP.L.f, tr: PISTOL_GRIP.L.tr, sp: PISTOL_GRIP.L.sp };   // 12/24 열세 번째 채점 '조준 손이 갈색 덩어리': 조준할 때만 집게손가락을 방아쇠로 말고 손목을 세워 손가락·손잡이가 갈라져 보이게
  const vmScale = id => id === "twin" ? 0.8 : id === "revolver" ? (MOBILE ? 1.0 : 0.8) : HANDGUN[id] ? (MOBILE ? 0.94 : 0.74) : 0.8;   // 권총은 손에 비해 작아 보이지 않게, 화면 차지 폭은 줄임
  const slingOk = f => f.sprint && f.alive && !f.downed && !f.ads && !(f.reloadT > 0) && !(f.healT > 0) && f.veh < 0 && !(f.fallT > 0) && !(ACT.cycT >= 0 && f === player) && !(f.input && f.input.fire);
  const HANDGUN = { pistol: 1, revolver: 1, autopistol: 1, twin: 1 };
  // 뛰는 자세 [옮김 x·y·z(m), 돌림 x(-면 총구 아래)·y·z(rad), 발걸음 흔들림 옆·아래(m)] — 주무기, 권총
  // 12/26 BK '뛸 때 총을 왼쪽으로 아직 꺾는데': 남아 있던 옆 돌림 6도(권총 2도)를 없앰 → 뛰어도 총구의 좌우 자리는 서 있을 때와 같고, 아래로만 조금 내려감
  const RUN_POSE = [[0.006, -0.026, 0.03, -0.06, -0.015, 0, 0.007, 0.012], [0.004, -0.024, 0.03, -0.055, -0.01, 0, 0.006, 0.012]];
  const GRIP_OFF = { revolver: [0, -0.012, 0.004] };
  const LEFT_AHEAD = { rifle: 0.2, carbine: 0.2, sniper: 0.26, shotgun: 0.3, smg: 0.13, battle: 0.22, marksman: 0.26, lmg: 0.28 };
  // 뒤 가늠자(ㄷ 모양 상자 3개) + 앞 가늠쇠 기둥 + 청록 빛나는 점. 조준하면 이 선이 화면 가운데에 옴
  let sightMat = null;
  function addIronSights(g) {
    g.updateMatrixWorld(true);
    // 총 모델 자체(첫 자식)의 상자로만 잼(팔·덮개 제외)
    const box = new THREE.Box3().setFromObject(g.children[0]);
    if (box.isEmpty()) return;
    if (!sightMat) sightMat = { body: new THREE.MeshStandardMaterial({ color: "#3a3f43", roughness: 0.5, metalness: 0.4 }), base: new THREE.MeshStandardMaterial({ color: "#4b5054", roughness: 0.55, metalness: 0.45 }), dot: new THREE.MeshBasicMaterial({ color: "#6dfff0" }) };
    const L = box.max.z - box.min.z, top = box.max.y + 0.002;
    const zr = box.min.z + L * 0.5, zf = box.min.z + Math.min(0.05, L * 0.08);
    const B = (w, h, d, x, y, z, m) => { const o = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), m || sightMat.body); o.position.set(x, y, z); g.add(o); return o; };
    // 가늠자·가늠쇠를 높은 받침 위에 올려 조준 때 총 몸통이 0.04 아래로 내려가 보이게, 가늠자 홈은 넓게
    const RISE = 0.04, lineY = top + 0.024 + RISE;
    B(0.016, RISE, 0.016, 0, top + RISE / 2, zr, sightMat.base);   // 가늠자 받침
    B(0.056, 0.008, 0.012, 0, top + RISE + 0.004, zr);              // ㄷ 바닥
    B(0.01, 0.028, 0.012, -0.023, top + RISE + 0.014, zr);          // ㄷ 왼 기둥(홈 넓게)
    B(0.01, 0.028, 0.012, 0.023, top + RISE + 0.014, zr);           // ㄷ 오른 기둥
    B(0.012, RISE, 0.012, 0, top + RISE / 2, zf, sightMat.base);   // 가늠쇠 받침
    B(0.005, 0.022, 0.007, 0, top + RISE + 0.011, zf);              // 가늠쇠 기둥
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.0084, 10, 8), sightMat.dot); dot.position.set(0, lineY - 0.0005, zf); g.add(dot);
    const halo = new THREE.Sprite(new THREE.SpriteMaterial({ map: softTex("rgba(95,245,224,0.9)", "rgba(95,245,224,0)"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false })); halo.scale.set(0.022, 0.022, 1); halo.position.copy(dot.position); g.add(halo);   // 청록 발광
    g.userData.sightY = lineY;
  }
  function muzzleTip(g) {
    g.updateMatrixWorld(true);
    const v = new THREE.Vector3(); let minZ = Infinity; const pts = [];
    g.traverse(o => {
      if (!o.isMesh || !o.geometry || !o.geometry.attributes.position) return;
      const m = o.material; if (m && armMat && Object.values(armMat).includes(m)) return;
      const pa = o.geometry.attributes.position;
      for (let i = 0; i < pa.count; i += 1) { v.fromBufferAttribute(pa, i).applyMatrix4(o.matrixWorld); pts.push(v.x, v.y, v.z); if (v.z < minZ) minZ = v.z; }
    });
    if (!pts.length) return null;
    let sx = 0, sy = 0, n = 0;
    for (let i = 0; i < pts.length; i += 3) if (pts[i + 2] < minZ + 0.012) { sx += pts[i]; sy += pts[i + 1]; n++; }
    return new THREE.Vector3(sx / n, sy / n, minZ - 0.01);
  }
  // 12/23 '여러 판 이어 하기': 총을 바꿀 때마다 1인칭 총을 처음부터 다시 만들어(PC 약 15ms, 폰은 더 김) 순간 멈칫하고, 옛 모양은 그래픽 메모리에 쌓였음 → 총·스킨마다 한 번 만든 것을 그대로 다시 듦(손·탄창·노리쇠 자리는 매 그림 제자리에서 시작하므로 섞이지 않음)
  // ── 숙련 매듭(12/26): 총마다 처치를 쌓으면 총 옆 고리에 우리 매듭 장식이 달림(삼베 → 쪽빛 → 홍색 → 금빛 + 옥구슬). 겉모습만, 조준하면 숨음 ──
  const CHARM_COL = [null, ["#c9bda4", "#8d7f63", "#6b5f49"], ["#3f73bf", "#2a4f8a", "#d9d2c0"], ["#c8392f", "#8c211b", "#e6d9b8"], ["#e2ae35", "#a8761a", "#5fae8c"]];
  const CHARM_Z = { pistol: -0.09, revolver: -0.1, autopistol: -0.12, rifle: -0.35, carbine: -0.35, battle: -0.35, sniper: -0.55 };
  let charm = null, charmA = [0, 0], charmV = [0, 0], charmYaw = null, charmPit = 0;
  function charmSpot(g, id, L) {   // 총 왼쪽 면에서 고리 자리 찾기(옆에서 광선 한 번)
    if (id === "bow" || id === "oar") return null;
    const K = g.userData.ik && g.userData.ik.L, z = CHARM_Z[id] != null ? CHARM_Z[id] : K ? Math.min(-0.3, K.o.userData.rest.z - 0.1) : -0.35, rc = new THREE.Raycaster();   // 왼손 바로 앞(총 앞쪽 멜빵 고리 자리)이라 화면에 보임
    for (const y of [0.045, 0.035, 0.055, 0.025, 0.065, 0.015, 0.075, 0, -0.015, -0.03]) { rc.set(new THREE.Vector3(-0.6, y, z), new THREE.Vector3(1, 0, 0)); const h = rc.intersectObjects(L, false)[0]; if (h && h.point.x < 0.01) return new THREE.Vector3(h.point.x - 0.004, y, z); }
    return null;
  }
  function charmBuild() {
    const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils; if (!U) return null;
    const mk = r => {
      const C = CHARM_COL[r].map(c => new THREE.Color(c)), out = [], V = (x, y, z) => new THREE.Vector3(x, y, z);
      const put = (g, c, m) => { if (g.index) g = g.toNonIndexed(); if (m) g.applyMatrix4(m); g.deleteAttribute("uv"); const n = g.attributes.position.count, a = new Float32Array(n * 3), P = g.attributes.position; for (let i = 0; i < n; i++) { const k = typeof c === "function" ? c(P.getX(i), P.getY(i), P.getZ(i)) : c; a[i * 3] = k.r; a[i * 3 + 1] = k.g; a[i * 3 + 2] = k.b; } g.setAttribute("color", new THREE.BufferAttribute(a, 3)); out.push(g); };
      const cord = (pts, w, closed) => put(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(pts, !!closed, "centripetal"), pts.length * 5, w, 5, !!closed), C[0]);
      put(new THREE.TorusGeometry(0.0042, 0.0011, 5, 12), new THREE.Color("#9a9a94"));   // 쇠고리
      cord([V(0, -0.003, 0), V(0.0008, -0.012, 0.0006), V(0, -0.02, 0)], 0.0011);
      // 도래·국화매듭: 겹고리 넷 + 가운데 엮음
      const cy = -0.032; for (let i = 0; i < 4; i++) { const a = i * Math.PI / 2 + Math.PI / 4, ca = Math.cos(a), sa = Math.sin(a), px = -sa, py = ca, q = 0.0125;
        cord([V(0, cy, 0.0008), V(ca * q * 0.6 + px * 0.0042, cy + sa * q * 0.6 + py * 0.0042, 0.001), V(ca * q, cy + sa * q, 0), V(ca * q * 0.6 - px * 0.0042, cy + sa * q * 0.6 - py * 0.0042, -0.001)], 0.0013, true); }
      for (let i = -1; i <= 1; i++) { cord([V(-0.0052, cy + i * 0.0032 - 0.001, 0.0014), V(0, cy + i * 0.0032, 0.0028), V(0.0052, cy + i * 0.0032 + 0.001, 0.0014)], 0.0014); cord([V(i * 0.0032, cy - 0.0052, 0.0018), V(i * 0.0032, cy, 0.0012), V(i * 0.0032, cy + 0.0052, 0.0018)], 0.0014); }
      cord([V(0, cy - 0.013, 0), V(0, -0.052, 0)], 0.0011);
      put(new THREE.SphereGeometry(r === 4 ? 0.0052 : 0.0036, 12, 9), C[2], new THREE.Matrix4().makeTranslation(0, -0.052, 0));   // 구슬(금빛 = 옥)
      put(new THREE.CylinderGeometry(0.0034, 0.0042, 0.006, 10), C[1], new THREE.Matrix4().makeTranslation(0, -0.0595, 0));
      // 술: 가는 실 다발(가장자리가 들쭉날쭉)
      const s = seeded(r * 97), n = 26; for (let i = 0; i < n; i++) { const a = i * 2.39996, d = Math.sqrt((i + 0.5) / n), t = d * 0.0034, b = d * 0.0066, len = 0.03 + s() * 0.005; const dk = 0.72 + s() * 0.4, c = C[0].clone().multiplyScalar(dk);
        put(new THREE.TubeGeometry(new THREE.QuadraticBezierCurve3(V(Math.cos(a) * t, -0.061, Math.sin(a) * t), V(Math.cos(a) * b * 1.05, -0.061 - len * 0.45, Math.sin(a) * b * 1.05), V(Math.cos(a) * b, -0.061 - len, Math.sin(a) * b)), 3, 0.00085, 4, false), c); }
      return U.mergeGeometries(out.map(g => { for (const k of Object.keys(g.attributes)) if (!["position", "normal", "color"].includes(k)) g.deleteAttribute(k); return g; }));
    };
    const m = new THREE.Mesh(new THREE.BufferGeometry(), new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.78, metalness: 0 })); m.userData.geo = {}; m.userData.mk = mk; m.frustumCulled = false; m.renderOrder = 2; m.castShadow = m.receiveShadow = false; m.scale.setScalar(1.1); return m;
  }
  const seeded = n => { let s = n * 7919 % 2147483647 || 1; return () => (s = (s * 16807) % 2147483647) / 2147483647; };
  function charmSet(id) {   // 총을 바꿔 들 때: 그 총의 숙련 단계에 맞는 매듭
    const P = window.ISLE_PROG, at = vm && vm.userData.charmAt, r = P && P.gkRank && P.get ? P.gkRank(((P.get().gk || {})[id] | 0) + (xpGk[id] | 0)) : 0;
    if (charm && charm.parent) charm.parent.remove(charm);
    if (!r || !at) return;
    if (!charm) charm = charmBuild(); if (!charm) return;
    const G = charm.userData.geo; charm.geometry = G[r] || (G[r] = charm.userData.mk(r));
    charm.position.copy(at); vm.add(charm); charmYaw = null;
  }
  let _chQ, _chE, _chW, _chS;
  function charmTick(dt) {   // 추처럼 늘어짐: 늘 땅 쪽을 보고, 고개를 돌리거나 쏘거나 뛰면 뒤늦게 흔들림
    if (!charm || charm.parent !== vm) return;
    charm.visible = adsAmt < 0.35; if (!charm.visible) return;
    if (!_chQ) { _chQ = new THREE.Quaternion(); _chW = new THREE.Quaternion(); _chS = new THREE.Quaternion(); _chE = new THREE.Euler(); }
    const yaw = camera.rotation.y, pit = camera.rotation.x; if (charmYaw === null) { charmYaw = yaw; charmPit = pit; }
    let dy = yaw - charmYaw; dy -= Math.round(dy / 6.28318) * 6.28318; const dp = pit - charmPit; charmYaw = yaw; charmPit = pit;
    const h = Math.min(0.05, dt), k = Math.max(-0.35, Math.min(0.35, dy)), walk = Math.sin(bobT) * Math.min(1, player.moveSpd ? player.moveSpd / 5 : 0);
    charmV[0] += k * 5 + walk * 7 * h; charmV[1] += Math.max(-0.3, Math.min(0.3, dp)) * 4 + (vmSnap || 0) * 14 * h;
    for (let n = 0; n < 2; n++) for (let i = 0; i < 2; i++) { charmV[i] += (-62 * charmA[i] - 3.2 * charmV[i]) * h / 2; charmA[i] = Math.max(-0.9, Math.min(0.9, charmA[i] + charmV[i] * h / 2)); }
    vm.updateWorldMatrix(true, false); vm.getWorldQuaternion(_chQ).invert(); charm.quaternion.copy(_chQ).multiply(camera.getWorldQuaternion(_chW));
    // 사진기 기울기(위아래 보기)를 빼 땅 쪽으로
    _chE.set(-pit + charmA[1], 0.5, charmA[0], "XZY"); charm.quaternion.multiply(_chS.setFromEuler(_chE));
  }
  const vmCache = new Map();
  function vmBuild(id) {
    const it = cosOf[ME] && cosOf[ME].gun, key = id + "|" + (it ? it.id : "") + "|" + (getFpRig() ? 1 : 0);
    let b = vmCache.get(key); if (b) return b;
    b = window.GAME_ASSETS.createWeaponModel(VM_MODEL[id] || "fist", 0x3fd0c4);
    styleGun(b.group, id, null, b.group.children[0], true);
    applyGunFinish(b.group, it, true);
    const gunMeshes = []; b.group.updateMatrixWorld(true); b.group.traverse(o => { if (o.isMesh && o.visible) gunMeshes.push(o); });
    rebuildArms(b.group, id);
    b.group.userData.charmAt = charmSpot(b.group, id, gunMeshes);
    const tip = muzzleTip(b.group); if (tip) b.muzzlePos = tip;
    vmCache.set(key, b); return b;
  }
  function setViewModel(wid) {
    const id = wid || "fist";
    if (vmId === id && vm) return;
    if (vm) camera.remove(vm);
    vmId = id;
    let built;
    if (id === "fist") {
      // 맨손: 두 주먹이 화면 아래에 보이게
      const g = new THREE.Group();
      const fr = new THREE.Group(); g.add(fr); g.userData.fistR = fr;
      if (getFpRig()) {   // 뼈대 팔: 두 주먹 준비 자세(손등이 바깥, 주먹이 위로 살짝)
        ikMark(g, "R", new THREE.Vector3(0.0, 0.02, -0.08), [-0.15, 0.35, -1], [-1, 0.1, 0], "fist", fr);
        ikMark(g, "L", new THREE.Vector3(-0.36, 0.0, -0.04), [0.15, 0.35, -1], [1, -0.22, 0], "fist");   // 안쪽으로 12도쯤 돌린 주먹
      } else {
        buildArm(fr, new THREE.Vector3(0.0, 0.0, -0.06), new THREE.Vector3(0.12, -0.2, 0.34), false, "fist");
        buildArm(g, new THREE.Vector3(-0.38, -0.02, -0.02), new THREE.Vector3(-0.52, -0.22, 0.36), true, "fist");
      }
      built = { group: g, muzzlePos: new THREE.Vector3(0, 0, -0.12) };
    } else {
      built = vmBuild(id);
    }
    vm = built.group; vmMuzzle = built.muzzlePos;
    vm.scale.setScalar(vmScale(id));
    vm.traverse(o => {
      if (!o.isMesh) return;
      o.castShadow = false; o.receiveShadow = false;
      const ms = Array.isArray(o.material) ? o.material : [o.material];
      for (const m of ms) if (m && m.isMeshStandardMaterial && envMap) { m.envMap = (m.userData && (m.userData.gunKind || m.userData.gunFin) && gunEnvTex) || envMap; m.envMapIntensity = (m.userData && m.userData.metEnv) || 0.8; }
    });
    if (!vmFlash) flashSpritesInit();
    vm.add(vmFlash);
    vmFlash.position.copy(vmMuzzle).add(new THREE.Vector3(0, 0, -0.012));
    if (vmStar) { vm.add(vmStar); vmStar.position.copy(vmFlash.position); vmStar.position.z -= 0.01; }
    if (vmGlow) { vm.add(vmGlow); vmGlow.position.copy(vmFlash.position); vmGlow.visible = false; }
    camera.add(vm);
    charmSet(id);
    equipT = 1;
  }

  // 손에 든 투척물: 오른 주먹 그룹에 붙임(주먹 모델이 바뀌면 다시 붙임)
  const heldNade = {};
  // 12/24 BK '그림을 붙여 놓은 것 같아': 손바닥 위에 얹힌 채 손 앞에 떠 있던 것 → 컵을 쥐듯 손바닥이 안쪽을 보고 손가락이 앞·왼쪽을 감싸고 엄지가 이쪽을 누름. 수류탄은 손(장갑)에 붙어 같이 움직임
  // at = 손 좌표 자리(x 엄지 쪽·-y 손바닥 쪽·z 손가락 쪽), spin = 제 축으로 돌린 각(손잡이가 엄지 밑으로), pa·al = 손바닥·손가락 방향(시험용 __isle._dbg().NADE_IN)
  const NADE_IN = { flash: { at: [0.006, -0.03, 0.056], spin: 2.4, pa: [-0.7, -0.1, 0.7], al: [-0.6, 0.45, -0.7], f: [[0.62, 0.92, 0.7], [0.64, 0.95, 0.72], [0.68, 0.97, 0.75], [0.74, 1.0, 0.8]] }, frag: { at: [-0.006, -0.044, 0.048], spin: 2.2 }, smoke: { at: [0.014, -0.036, 0.062], spin: 2.4, pa: [-0.7, -0.1, 0.7], al: [-0.6, 0.45, -0.7], f: [[0.5, 0.75, 0.6], [0.52, 0.78, 0.62], [0.56, 0.8, 0.65], [0.62, 0.85, 0.7]] }, tilt: 0, pa: [-0.82, -0.05, 0.45], al: [-0.45, 0.4, -0.85], f: HAND_POSE.nade.f };   // 연막탄은 굵어서 손을 덜 오므림
  function heldNadeShow(k) {
    for (const key in heldNade) heldNade[key].visible = false;
    const R = vm && vm.userData.ik && vm.userData.ik.R;
    // 12/19 BK '수류탄 잡은 모습이 어색': 주먹 위에 얹혀 있던 수류탄 → 손바닥을 위·안쪽으로 돌려 손가락으로 감싸 쥠(연막탄 같음)
    if (R && R.pose !== "fist" && R.pose !== "nade") R._p0 = R.pose;
    if (R) { const on = !!k && vmId === "fist"; if (on && (R.pose !== "nade" || R._nk !== k)) { const g = NADE_IN[k], h = fpRig && fpRig.R && fpRig.R.handObj; if (R.pose !== "nade") { R.pose = "nade"; R.pose0 = "nade"; R._pa = R.palm0.clone(); R._al = R.along0.clone(); } R._nk = k; HAND_POSE.nade.f = g.f || NADE_IN.f; if (h) h.pk = "";
        R.palm0.fromArray(g.pa || NADE_IN.pa).normalize(); R.along0.fromArray(g.al || NADE_IN.al).normalize(); R.palm.copy(R.palm0); R.along.copy(R.along0); }
      else if (!on && R.pose === "nade") { R.pose = "fist"; R.pose0 = "fist"; if (R._pa) { R.palm0.copy(R._pa); R.along0.copy(R._al); R.palm.copy(R.palm0); R.along.copy(R.along0); } } }
    if (!k || !vm || vmId !== "fist") return;
    const hd = fpRig && fpRig.R && fpRig.R.handObj || (R && R.o && R.o.userData.handObj), host = hd ? hd.group : (vm.userData.fistR || vm);
    let m = heldNade[k]; const it = cosOf[ME] && cosOf[ME].nade || null;
    if (m && m.userData.it !== it) { if (m.parent) m.parent.remove(m); m = null; }   // 스킨을 바꾸면 다시 만듦(모양·그림은 나눠 씀)
    if (!m) { m = heldNade[k] = nadeModel(k, 1.0, false, it); m.userData.it = it; m.traverse(o => { if (o.isMesh) { o.renderOrder = 3; o.frustumCulled = false; } }); }
    if (m.parent !== host) host.add(m);
    const at = NADE_IN[k];
    if (hd) { m.position.fromArray(at.at); m.rotation.order = "ZXY"; m.rotation.set(0, at.spin, -Math.PI / 2 + NADE_IN.tilt); }
    else m.position.set(0.005, 0.062, -0.06);
    m.visible = true;
  }
  let _flameTex = null, _farTex = null, _mA = null, _mB = null, wispT = 0;
  let vmStar = null, vmFlashN = 0, vmFlashAge = 0;
  // 12/22 총구 불꽃 다시: 딱딱한 세모 갈래 대신 잡음으로 갉은 불길을 한 장에(가로 4 = 모양 4가지, 세로 4 = 소총·권총·샷건·저격총). 칸 가운데 = 총구 끝, 위쪽 = 총알 나가는 쪽
  function flameNoise() {
    const M = 63, G = new Float32Array(4096); let sd = 11; for (let i = 0; i < 4096; i++) { sd = (sd * 16807) % 2147483647; G[i] = sd / 2147483647; }
    const n2 = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v);
      const a = (yi & M) * 64, b = ((yi + 1) & M) * 64, c = xi & M, d = (xi + 1) & M; return (G[a + c] * (1 - u) + G[a + d] * u) * (1 - v) + (G[b + c] * (1 - u) + G[b + d] * u) * v; };
    const fb = (x, y) => n2(x, y) * 0.55 + n2(x * 2.1 + 7, y * 2.1 + 3) * 0.29 + n2(x * 4.3 + 1, y * 4.3 + 9) * 0.16; fb.n = n2; return fb;
  }
  // 12/24: 불가사리·꽃잎처럼 보이던 갈래 → 뿌리가 굵고 가는 결로 찢긴 가스 불꽃(각도 결 + 제곱 잡음으로 갉기)
  // 갈래 [각도(0 = 앞), 길이, 굵기, 세기]. 총 종류마다 수·길이가 다르고 길이·굵기를 고르지 않게
  const FLAME = [
    [[[0.1, 0.8, 0.15, 1], [-0.95, 0.5, 0.1, 0.8], [1.25, 0.62, 0.11, 0.9], [2.6, 0.26, 0.09, 0.6]], [[-0.25, 0.66, 0.17, 1], [0.7, 0.78, 0.11, 0.85], [-1.7, 0.52, 0.12, 0.85], [2.2, 0.3, 0.08, 0.6]], [[0.4, 0.6, 0.14, 1], [-0.5, 0.82, 0.12, 0.9], [1.75, 0.46, 0.12, 0.8], [-2.1, 0.34, 0.1, 0.7]], [[0, 0.7, 0.2, 1], [-1.3, 0.66, 0.11, 0.85], [1.0, 0.42, 0.13, 0.8], [2.9, 0.24, 0.1, 0.5]]],
    [[[0.05, 0.82, 0.2, 1.15], [1.1, 0.5, 0.13, 0.9], [-1.4, 0.34, 0.1, 0.8]], [[-0.35, 0.7, 0.2, 1.1], [0.65, 0.74, 0.14, 1], [2.3, 0.3, 0.1, 0.7]], [[0.3, 0.86, 0.17, 1.15], [-0.9, 0.56, 0.15, 1]], [[0, 0.62, 0.22, 1.1], [-0.85, 0.7, 0.13, 0.95], [1.5, 0.46, 0.12, 0.85]]],
    [[[0, 0.8, 0.3, 1], [0.65, 0.7, 0.2, 0.9], [-0.7, 0.62, 0.22, 0.9], [1.7, 0.36, 0.14, 0.6]], [[-0.3, 0.84, 0.26, 1], [0.45, 0.66, 0.26, 1], [-1.25, 0.5, 0.16, 0.7]], [[0.3, 0.76, 0.3, 1], [-0.5, 0.82, 0.18, 0.9], [1.3, 0.5, 0.18, 0.75], [-1.7, 0.34, 0.12, 0.6]], [[0.1, 0.66, 0.36, 1], [0.95, 0.62, 0.16, 0.85], [-0.9, 0.74, 0.17, 0.85]]],
    [[[0, 0.62, 0.15, 0.9], [1.45, 0.86, 0.15, 1], [-1.5, 0.74, 0.16, 1], [2.2, 0.42, 0.1, 0.7]], [[0.15, 0.72, 0.13, 0.9], [1.6, 0.72, 0.17, 1], [-1.35, 0.88, 0.13, 1], [-2.2, 0.4, 0.12, 0.7]], [[-0.1, 0.54, 0.18, 0.9], [1.3, 0.8, 0.14, 1], [-1.65, 0.82, 0.16, 1]], [[0.05, 0.8, 0.12, 0.85], [1.55, 0.78, 0.18, 1], [-1.45, 0.66, 0.18, 1], [2.4, 0.36, 0.1, 0.6]]],
  ];
  const FLAME_CORE = [0.062, 0.07, 0.085, 0.062];   // 12/22 재채점 "빛 덩어리 하나": 속을 절반으로 줄이고 갈래를 뾰족한 꽃잎으로
  function flameCell(D, W, ox, oy, S, kind, v, fb, zoom, halo) {
    const LB = FLAME[kind][v].map(([a, l, w, p]) => [Math.sin(a), Math.cos(a), l, w, p]), rc = FLAME_CORE[kind], sx = kind * 17.3 + v * 5.7;
    for (let j = 0; j < S; j++) for (let i = 0; i < S; i++) {
      const x0 = ((i + 0.5) / S * 2 - 1) * zoom, y0 = ((j + 0.5) / S * 2 - 1) * zoom, r0 = Math.hypot(x0, y0), o = ((oy + j) * W + ox + i) * 4; let I = 0;
      if (r0 < 1) {
        const wk = 0.46 * Math.min(1, r0 * 1.8), w2 = 0.09 * Math.min(1, r0 * 2.5), x = x0 + (fb.n(x0 * 3.1 + sx, y0 * 3.1 + 3) - 0.5) * wk + (fb.n(x0 * 8.3 + 7, y0 * 8.3 + sx) - 0.5) * w2, y = y0 + (fb.n(x0 * 3.1 + 31, y0 * 3.1 + sx) - 0.5) * wk + (fb.n(x0 * 8.3 + sx, y0 * 8.3 + 13) - 0.5) * w2, r = Math.hypot(x, y);
        for (const L of LB) { const u = x * L[0] + y * L[1], t = u / L[2]; if (t < -0.15 || t > 1) continue;
          const q = x * L[1] - y * L[0], tt = Math.max(0, t), wd = L[3] * (halo ? 1 : 0.92) * (0.75 + 1.9 * tt) * Math.pow(1 - tt, 0.8) + 0.008, g = q / wd; I += L[4] * 1.3 * Math.min(1, (t + 0.15) / 0.17) * Math.exp(-g * g * 1.1) * Math.pow(1 - tt, 0.55) * (0.55 + 0.75 * Math.exp(-tt * 3)); }
        { const by = y + 0.06, bd = (x * x) / 0.075 + (by * by) / 0.1; I = I * 0.85 + 0.75 * Math.exp(-bd) * (0.35 + 1.1 * fb(x * 6 + sx, y * 6 + 5)); }   // 갈래 사이를 메우는 일렁이는 가스(꽃잎처럼 갈라져 보이지 않게)
        if (I > 0.012) { const an = Math.atan2(x, y), st = fb(Math.sin(an) * 2.4 + sx + 9, Math.cos(an) * 2.4 + r * 2.2 + sx), er = fb(x0 * 6.5 + sx, y0 * 6.5 + 21), e2 = fb(x0 * 15 + 3, y0 * 15 + sx); I = I * (0.3 + 1.25 * st) - (0.12 + 0.9 * r0) * (er * 0.75 + e2 * 0.45); }   // 바깥으로 흐르는 결 + 가장자리 갉기
        I = Math.max(0, I) * 1.12 + 1.9 * Math.exp(-(r * r) / (rc * rc)) + 0.05 * Math.exp(-(r0 * r0) / (rc * rc * 16));
        I *= Math.min(1, Math.max(0, (1 - r0) / 0.22));
      }
      if (halo) { const rr = r0 / zoom; I = Math.max(0, I) + halo * (Math.exp(-rr * rr * 11) * Math.max(0, 1 - rr) + 1.6 * Math.exp(-rr * rr * 42)); }
      // 색: 어두운 주황 → 주황 → 노랑 → 흰(가운데만)
      const h = 1 - Math.exp(-1.45 * I * (0.55 + 0.45 * Math.min(1, I))), cl = (a, b) => Math.min(1, Math.max(0, (h - a) / (b - a)));
      D[o] = 255 * (0.86 + 0.14 * cl(0, 0.3)); D[o + 1] = 255 * (0.44 + 0.2 * cl(0, 0.35) + 0.24 * cl(0.25, 0.7) + 0.09 * cl(0.7, 1)); D[o + 2] = 255 * (0.18 + 0.12 * cl(0.05, 0.4) + 0.38 * cl(0.35, 0.8) + 0.24 * cl(0.75, 1));
      D[o + 3] = 255 * Math.pow(h, 1.15);
    }
  }
  const flashHot = () => Q.noPost ? 1.3 : 1.55;   // 후처리 판은 톤 맞춤 전이라 1보다 커야 속이 희게 탐, 바로 그리는 폰은 그림 색 그대로
  const drain = g => { let r = g.next(); while (!r.done) r = g.next(); return r.value; };   // 나눠 하는 일을 한 번에 끝까지
  const flameAtlas = (S, rows, zoom, halo) => drain(flameSteps(S, rows, zoom, halo));
  function* flameSteps(S, rows, zoom, halo) {
    const W = S * 4, H = S * rows, D = new Uint8Array(W * H * 4), fb = flameNoise();
    for (let k = 0; k < rows; k++) for (let v = 0; v < 4; v++) { flameCell(D, W, v * S, k * S, S, k, v, fb, zoom, halo); yield; }
    const t = new THREE.DataTexture(D, W, H, THREE.RGBAFormat); t.colorSpace = THREE.SRGBColorSpace; t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.repeat.set(0.25, 1 / rows); t.needsUpdate = true;
    try { renderer.initTexture(t); } catch (e) {}
    return t;
  }
  // 그림 칸은 재질마다 따로 고르도록 복제(그래픽 메모리는 한 장을 같이 씀)
  function flameMat(base, dt) { const t = base.clone(); try { renderer.initTexture(t); } catch (e) {} const m = new THREE.SpriteMaterial({ map: t, transparent: true, depthWrite: false, depthTest: dt, toneMapped: false }); m.userData._ownMap = 1; return m; }
  const flameArg = () => [renderer.capabilities.isWebGL2 ? (MOBILE ? 96 : 128) : 64, 4, 1, 0], farArg = [64, 1, 1.45, 0.95];
  const flameTex = () => _flameTex || (_flameTex = flameAtlas(...flameArg()));
  // 남의 총구 불꽃: 가운데 작은 불꽃 + 둘레 번짐(멀리서도 '번쩍'으로 읽히게)
  const farFlashMat = () => flameMat(_farTex || (_farTex = flameAtlas(...farArg)), true);
  function flashSpritesInit() {   // 판 시작 때 한 번(장면에 숨겨 두어 warmShaders 가 셰이더·그림을 미리 올림)
    if (!vmFlash) { vmFlash = new THREE.Sprite(flameMat(flameTex(), true)); vmFlash.renderOrder = 20; vmFlash.visible = false; }   // 불길: 총 뒤로 가려짐
    if (!vmStar) { vmStar = new THREE.Sprite(flameMat(flameTex(), false)); vmStar.renderOrder = 21; vmStar.visible = false; }   // 뜨거운 속: 총 앞에 비침
    if (!vmGlow) { vmGlow = new THREE.Sprite(new THREE.SpriteMaterial({ map: glowTex(), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: false })); vmGlow.renderOrder = 22; vmGlow.visible = false; try { renderer.initTexture(glowTex()); } catch (e) {} }
    if (!vmGlow.parent) { (vm || camera).add(vmGlow); if (vm && vmFlash.parent === vm) vmGlow.position.copy(vmFlash.position); else vmGlow.position.set(0, 0, -3); }
    if (vm) { if (!vmFlash.parent) vm.add(vmFlash); if (!vmStar.parent && vmFlash.parent) { vm.add(vmStar); vmStar.position.copy(vmFlash.position); vmStar.position.z -= 0.01; } }
    else { if (!vmFlash.parent) { camera.add(vmFlash); vmFlash.position.set(0, 0, -3); } if (!vmStar.parent) { camera.add(vmStar); vmStar.position.set(0, 0, -3); } }
  }

  // ───────── 효과(총알 줄·먼지·빛 조각·폭발) ─────────
  let fx = null;
  function softTex(inner, outer) {
    const c = document.createElement("canvas"); c.width = c.height = 64;
    const g = c.getContext("2d"), gr = g.createRadialGradient(32, 32, 0, 32, 32, 32);
    gr.addColorStop(0, inner); gr.addColorStop(1, outer);
    g.fillStyle = gr; g.fillRect(0, 0, 64, 64);
    const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
  }
  function casingGeos(n) {   // [반지름, 길이 방향 자리(m), 색]. 밑동(뇌관 자리) → 테두리 → 홈 → 몸통 → 어깨 → 목 → 어두운 속
    const B = "#c49a5a", D = "#7a5a30", H = "#120f0b", P = "#a5825a", R = "#a8382a", R2 = "#8c2c20", out = {};
    const mk = pts => {
      const g = new THREE.LatheGeometry(pts.map(q => new THREE.Vector2(Math.max(0.00001, q[0]), q[1])), n).toNonIndexed(), P0 = g.attributes.position, N0 = g.attributes.normal, c = new Float32Array(P0.count * 3), t = new THREE.Color(), m = pts.length - 1;
      for (let i = 0; i < P0.count; i++) { const seg = Math.floor(i / 6) % m, a = pts[seg]; t.set(pts[seg + 1][2]); c[i * 3] = t.r; c[i * 3 + 1] = t.g; c[i * 3 + 2] = t.b; const dx = pts[seg + 1][0] - a[0], dy = pts[seg + 1][1] - a[1], l = Math.hypot(dx, dy) || 1, x = P0.getX(i), z = P0.getZ(i), r = Math.hypot(x, z), an = r > 0.00005 ? Math.atan2(z, x) : (Math.floor(i / 6 / m) + 0.5) / n * 6.283; N0.setXYZ(i, Math.cos(an) * dy / l, -dx / l, Math.sin(an) * dy / l); }   // 모서리는 꺾이고 둘레는 매끈한 법선
      g.setAttribute("color", new THREE.BufferAttribute(c, 3)); g.deleteAttribute("uv"); g.computeBoundingBox(); const b = g.boundingBox; g.translate(0, -(b.min.y + b.max.y) / 2, 0); g.rotateX(-Math.PI / 2); return g;   // 긴 축 = z(총열 방향)
    };
    out.rifle = mk([[0, 0.0003, P], [0.0019, 0.0003, P], [0.0021, 0, D], [0.0044, 0, B], [0.0047, 0.0004, B], [0.0047, 0.0013, B], [0.0039, 0.0017, D], [0.0039, 0.0027, D], [0.0047, 0.0036, B], [0.0044, 0.0265, B], [0.0030, 0.0305, B], [0.0029, 0.0360, B], [0.0025, 0.0360, D], [0.0023, 0.0335, H], [0, 0.0330, H]]);
    out.pistol = mk([[0, 0.0003, P], [0.0021, 0.0003, P], [0.0023, 0, D], [0.0046, 0, B], [0.0049, 0.0004, B], [0.0049, 0.0012, B], [0.0042, 0.0016, D], [0.0042, 0.0025, D], [0.0049, 0.0033, B], [0.0048, 0.0190, B], [0.0043, 0.0190, D], [0.0041, 0.0160, H], [0, 0.0155, H]]);
    out.shell = mk([[0, 0.0004, P], [0.0030, 0.0004, P], [0.0032, 0, D], [0.0100, 0, B], [0.0104, 0.0005, B], [0.0104, 0.0018, B], [0.0095, 0.0022, D], [0.0096, 0.0130, B], [0.0093, 0.0134, R2], [0.0092, 0.0500, R], [0.0085, 0.0520, R2], [0.0074, 0.0505, H], [0, 0.0440, H]]);
    return out;
  }
  function initFx() {
    const ld = isLowDev();
    const tracerMat = new THREE.MeshBasicMaterial({ color: "#ffe6a8", vertexColors: true, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false });
    const tracerGeo = new THREE.BoxGeometry(0.006, 0.006, 1, 1, 1, 6); tracerGeo.translate(0, 0, -0.5);
    { const P = tracerGeo.attributes.position, C = new Float32Array(P.count * 3); for (let i = 0; i < P.count; i++) { const u = -P.getZ(i), v = Math.max(0, Math.min(1, u / 0.82)) ** 1.6 * (u > 0.99 ? 0 : u > 0.82 ? 0.8 : 1); C[i * 3] = v; C[i * 3 + 1] = v * (0.62 + 0.3 * v); C[i * 3 + 2] = v * (0.3 + 0.5 * v); } tracerGeo.setAttribute("color", new THREE.BufferAttribute(C, 3)); }   // 12/23 여덟 번째 채점 '총구와 떨어진 흰 막대': 꼬리(총구 쪽)는 붉게 스러지고 머리만 밝은 빛줄(더하기 섞기라 검정 = 안 보임)
    const tracers = [], nTr = ld ? 8 : 48;
    for (let i = 0; i < nTr; i++) { const m = new THREE.Mesh(tracerGeo, tracerMat.clone()); m.visible = false; m.frustumCulled = false; scene.add(m); tracers.push({ m, life: 0 }); }
    const puffTex = smokeTexs().puff;   // 12/17: 동그란 흐림 대신 뭉게 무늬(돌려 씀)
    const puffs = [], nPf = ld ? 4 : 90;
    for (let i = 0; i < nPf; i++) {
      const s = new THREE.Sprite(new THREE.SpriteMaterial({ map: puffTex, transparent: true, depthWrite: false }));
      s.visible = false; scene.add(s); puffs.push({ s, life: 0, max: 1, v: new THREE.Vector3(), g: 0, s0: 0.2, s1: 1 });
    }
    // 불티 160개를 그리기 1번으로(약한 기기는 48개 상한)
    const sparks = [], nSp = ld ? 48 : 160;
    for (let i = 0; i < nSp; i++) sparks.push({ p: new THREE.Vector3(), c: new THREE.Color(), life: 0, max: 1, v: new THREE.Vector3(), g: 0, size: 0.1, a: 0, sz: 0 });
    const sGeo = new THREE.InstancedBufferGeometry(); const sq = new THREE.PlaneGeometry(1, 1);
    sGeo.index = sq.index; sGeo.setAttribute("position", sq.attributes.position); sGeo.setAttribute("uv", sq.attributes.uv);
    const sVel = new THREE.InstancedBufferAttribute(new Float32Array(nSp * 4), 4); sVel.setUsage(THREE.DynamicDrawUsage); sGeo.setAttribute("iVel", sVel);   // 날아가는 빠르기 + 더하기 빛 정도(1 = 불티, 0 = 흙·나뭇조각·물방울)
    const sPos = new THREE.InstancedBufferAttribute(new Float32Array(nSp * 4), 4), sCol = new THREE.InstancedBufferAttribute(new Float32Array(nSp * 4), 4);
    sPos.setUsage(THREE.DynamicDrawUsage); sCol.setUsage(THREE.DynamicDrawUsage);
    sGeo.setAttribute("iPos", sPos); sGeo.setAttribute("iCol", sCol); sGeo.instanceCount = 0;
    const sMat = new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog]), fog: true, transparent: true, depthWrite: false, blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iVel; varying vec2 vUv; varying vec4 vCol; varying float vAdd;
        #include <fog_pars_vertex>
        void main() { vUv = uv; vCol = iCol; vAdd = iVel.w; vec4 mvPosition = modelViewMatrix * vec4(iPos.xyz, 1.0);
        vec2 sv = (viewMatrix * vec4(iVel.xyz, 0.0)).xy; float sl = length(sv); vec2 sd = sl > 0.05 ? sv / sl : vec2(1.0, 0.0);
        float ln = iPos.w * mix(0.55, 0.8, vAdd) + min(sl, 7.0) * mix(0.010, 0.026, vAdd), wd = iPos.w * mix(0.32, 0.26, vAdd);   // 동그란 점 대신 날아가는 쪽으로 길쭉한 줄·조각
        if (vAdd > 1.5) { ln = iPos.w; wd = iPos.w; }
        mvPosition.xy += sd * position.x * ln + vec2(-sd.y, sd.x) * position.y * wd; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `varying vec2 vUv; varying vec4 vCol; varying float vAdd;
        #include <fog_pars_fragment>
        void main() { float ad = min(vAdd, 1.0), sr = 1.0 - 2.0 * length(vUv - 0.5), sa = vCol.a * mix(smoothstep(0.0, 0.35, sr), clamp(sr, 0.0, 1.0) * 1.25, ad); if (sa < 0.004) discard; gl_FragColor = vec4(vCol.rgb, sa);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        #include <fog_fragment>
        gl_FragColor = vec4(gl_FragColor.rgb * sa, sa * (1.0 - ad));
        }` });
    const sMesh = new THREE.Mesh(sGeo, sMat); sMesh.frustumCulled = false; sMesh.visible = false; sMesh.matrixAutoUpdate = false; sMesh.renderOrder = 2; scene.add(sMesh);   // 연기(보통 섞기) 뒤에 그려 예전처럼 연기 위에 빛남
    sparks.batch = { mesh: sMesh, geo: sGeo, pos: sPos, col: sCol, vel: sVel };
    const grenades = new Map();
    const flashLight = new THREE.PointLight("#ffc070", 0, 14, 2); scene.add(flashLight);
    const casings = [], nCs = ld ? 6 : 16;
    // 12/22 재채점 '탄피가 납작한 노란 육각기둥': 둥글게 깎은 진짜 탄피 모양 셋(소총 = 병목, 권총 = 곧은 통, 산탄 = 붉은 통 + 놋쇠 밑동). 총을 쏠 때 모양만 바꿔 끼움 → 그리기 1번 그대로
    const cGeos = casingGeos(ld ? 8 : LIGHT ? 12 : 18), cGeo = cGeos.rifle, cMat = new THREE.MeshStandardMaterial({ color: "#ffffff", vertexColors: true, metalness: 0.92, roughness: 0.34 });
    if (envMap) { cMat.envMap = envMap; cMat.envMapIntensity = 0.75; }
    cMat.onBeforeCompile = sh => { sh.uniforms.uGnF = GN_FLASH; sh.fragmentShader = "uniform float uGnF;\n" + sh.fragmentShader.replace("#include <opaque_fragment>", ARM_CAP(0.9, 0.45)); }; cMat.customProgramCacheKey = () => "casing1";   // 총구 불빛 바로 옆이라 하얗게 타는 것 막음
    const cInst = new THREE.InstancedMesh(cGeo, cMat, nCs); cInst.count = 0; cInst.visible = false; cInst.frustumCulled = false; cInst.instanceMatrix.setUsage(THREE.DynamicDrawUsage);
    cInst.setColorAt(0, new THREE.Color()); scene.add(cInst);
    for (let i = 0; i < nCs; i++) casings.push({ m: new THREE.Object3D(), life: 0, v: new THREE.Vector3(), ax: new THREE.Vector3(1, 0, 0), w: 0, col: new THREE.Color("#ffffff"), k: 1 });
    casings.inst = cInst; casings.geos = cGeos; casings.q = new THREE.Quaternion();
    // 12/17 탄흔(내 총알만, 벽·땅에 남음): 64개 = 그리기 1번. 반동 무늬를 눈으로 익히게(반동 연습)
    // 12/26 BK 사진 '검은 동그란 점': 흐린 검은 원 → 깨진 구멍(울퉁불퉁한 가장자리) + 둘레에 뜯긴 자국 + 짧은 금. 표면에 눕혀 붙임(bulletHole)
    const hTex = (() => {
      const N = 64, c = document.createElement("canvas"); c.width = c.height = N; const g = c.getContext("2d"), im = g.createImageData(N, N), d = im.data, R = S.rng(77), ph = [0, 1, 2, 3, 4, 5].map(() => R() * 6.283), cr = [0, 1, 2, 3, 4].map(k => [k * 1.257 + (R() - 0.5) * 0.8, 0.55 + R() * 0.4]);
      for (let y = 0; y < N; y++) for (let x = 0; x < N; x++) {
        const u = (x + 0.5) / N * 2 - 1, v = (y + 0.5) / N * 2 - 1, r = Math.hypot(u, v), a = Math.atan2(v, u);
        const w = Math.sin(a * 3 + ph[0]) * 0.05 + Math.sin(a * 5 + ph[1]) * 0.035 + Math.sin(a * 9 + ph[2]) * 0.025, pit = 0.23 + w * 0.7, chip = 0.56 + w * 2.2 + Math.sin(a * 7 + ph[3]) * 0.05;
        let al = 0, col = 0; const n = R();
        if (r < pit) { al = 0.96; col = 8 + 14 * (r / pit) + n * 6; }
        else if (r < chip) { const t = (r - pit) / (chip - pit); al = (1 - t * t) * 0.62; col = 34 + 58 * t + n * 26 + (v < 0 ? -14 : 16); }   // 뜯긴 면: 위쪽은 그늘, 아래쪽은 조금 밝게
        for (const [ca, cl] of cr) { let q = a - ca - Math.sin(r * 9 + ca * 5) * 0.12; q = Math.abs(Math.atan2(Math.sin(q), Math.cos(q))) * r; if (r > pit * 0.8 && r < cl && q < 0.028) { const k = (1 - r / cl) * 0.85; if (k > al) { al = k; col = 22; } } }
        const o = (y * N + x) * 4; d[o] = col * 1.04; d[o + 1] = col; d[o + 2] = col * 0.93; d[o + 3] = Math.min(1, al) * 255;
      }
      g.putImageData(im, 0, 0); const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
    })();
    const holes = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.1, 0.1), new THREE.MeshBasicMaterial({ map: hTex, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -2, fog: true }), 64);
    holes.count = 0; holes.frustumCulled = false; holes.instanceMatrix.setUsage(THREE.DynamicDrawUsage); holes.renderOrder = 1; scene.add(holes);
    holes.userData = { i: 0, n: 0, m: new THREE.Matrix4(), o: new THREE.Object3D() };
    fx = { tracers, puffs, sparks, grenades, flashLight, flashT: 0, ti: 0, pi: 0, si: 0, casings, ci: 0, holes };
    flashSpritesInit();   // 12/21 손맛 2차: 총구 별 불꽃도 판 시작 때
    wispInit(); smokeInit(); blastInit();   // 12/17: 연기·폭발 재질을 판 시작 때 장면에 넣어 둠 → warmShaders 가 미리 번역(첫 폭발 때 멈춤 없음)
  }
  function bulletHole(x, y, z, ox, oy, oz, ground) {
    const H = fx && fx.holes; if (!H) return; const u = H.userData, o = u.o, L = Math.hypot(ox - x, oy - y, oz - z) || 1, dx = (x - ox) / L, dy = (y - oy) / L, dz = (z - oz) / L;
    // 맞은 면의 방향: 땅 = 높이 차, 물건 = 바로 옆으로 광선 두 개를 더 쏴 세 점으로 면을 잡음(내 총알만이라 가벼움). 못 구하면 쏜 쪽을 봄
    let nx = -dx, ny = -dy, nz = -dz; const w = st.world;
    if (ground) { const e = 0.12; nx = S.heightAt(w, x - e, z) - S.heightAt(w, x + e, z); nz = S.heightAt(w, x, z - e) - S.heightAt(w, x, z + e); ny = 2 * e; }
    else {
      const h = Math.hypot(dx, dz) || 1e-3, rx = -dz / h, rz = dx / h, ux = -rz * dy, uy = rz * dx - rx * dz, uz = rx * dy, bk = Math.min(0.6, L), q = 0.035, P = [];
      for (const [a, b] of [[q, 0], [0, q]]) { const r = S.castRay(st, x - dx * bk + rx * a + ux * b, y - dy * bk + uy * b, z - dz * bk + rz * a + uz * b, dx, dy, dz, bk + 0.25, -1, false); if (r.hit && Math.abs(r.t - bk) < 0.12) P.push([r.x - x, r.y - y, r.z - z]); }
      if (P.length === 2) { const [a, b] = P; nx = a[1] * b[2] - a[2] * b[1]; ny = a[2] * b[0] - a[0] * b[2]; nz = a[0] * b[1] - a[1] * b[0]; if (nx * dx + ny * dy + nz * dz > 0) { nx = -nx; ny = -ny; nz = -nz; } }
    }
    const nl = Math.hypot(nx, ny, nz) || 1; nx /= nl; ny /= nl; nz /= nl;
    o.position.set(x + nx * 0.006 - dx * 0.004, y + ny * 0.006 - dy * 0.004, z + nz * 0.006 - dz * 0.004); o.up.set(0, Math.abs(ny) > 0.95 ? 0 : 1, Math.abs(ny) > 0.95 ? 1 : 0); o.lookAt(o.position.x + nx, o.position.y + ny, o.position.z + nz); o.rotateZ((Math.random() - 0.5) * 1.6); const k = 0.8 + Math.random() * 0.4; o.scale.set(k, k, 1); o.updateMatrix();
    H.setMatrixAt(u.i, o.matrix); u.i = (u.i + 1) % 64; u.n = Math.min(64, u.n + 1); H.count = u.n; H.instanceMatrix.needsUpdate = true;
  }
  function clearFx() {
    if (!fx) return;
    if (fx.holes) { fx.holes.count = 0; fx.holes.userData.i = fx.holes.userData.n = 0; }
    fx.tracers.forEach(t => { t.m.visible = false; t.life = 0; });
    fx.puffs.forEach(p => { p.s.visible = false; p.life = 0; });
    fx.sparks.forEach(p => { p.life = 0; }); fx.casings.forEach(c => { c.life = 0; }); fx.casings.inst.count = 0; fx.casings.inst.visible = false; fx.sparks.batch.geo.instanceCount = 0; fx.sparks.batch.mesh.visible = false;
    fx.grenades.forEach(m => scene.remove(m)); fx.grenades.clear();
    if (smokeFx) { smokeFx.mesh.visible = false; smokeFx.geo.instanceCount = 0; smokeFx.n = 0; }
  }
  // ───────── 투척물 모델(12/16 → 12/24 BK '파인 굴곡·질감, 총보다 많이 떨어져 보여. 연막탄도'): 전부 코드(0원) ─────────
  // 수류탄 = 주물 몸통(세로 8칸 × 가로 5칸 마디, 마디 사이는 실제로 2.6mm 파인 홈) + 나사 목 + 신관 + 몸통을 따라 휜 안전 손잡이 + 갈라진 핀·고리.
  // 연막탄 = 말아 접은 테두리·눌러 만든 띠 두 줄이 있는 양철통 + 뚜껑 구멍 + 같은 신관. 겉면은 그림 3장(색·결·거칠기)을 계산으로 그림: 모서리는 칠이 벗겨져 쇠가 보이고 홈에는 흙때.
  // 실제 크기(높이 ≈ 0.1~0.12m)로 만들고 쓰는 곳에서 키움(던진 것 ×2.1, 바닥 물건 ×2.6)
  let NADE = null;
  const nadeParts = () => NADE || drain(nadeSteps());
  function* nadeSteps() {
    if (NADE) return NADE;
    const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils, PH = MOBILE || LIGHT;
    const join = list => { if (list.length === 1) return list[0]; for (const g of list) for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k); return (U && U.mergeGeometries(list)) || list[0]; };
    const env = gunEnvTex || envMap, cl = x => x < 0 ? 0 : x > 1 ? 1 : x, ss = (e0, e1, x) => { const t = cl((x - e0) / (e1 - e0)); return t * t * (3 - 2 * t); };
    const L = new Float32Array(4096); { let sd = 77; for (let i = 0; i < 4096; i++) { sd = (sd * 16807) % 2147483647; L[i] = sd / 2147483647; } }
    const vn = (x, y, px) => { const xi = Math.floor(x), yi = Math.floor(y); let u = x - xi, v = y - yi; u = u * u * (3 - 2 * u); v = v * v * (3 - 2 * v); const c = ((xi % px) + px) % px, d = (c + 1) % px, r0 = ((yi & 63) * 64), r1 = (((yi + 1) & 63) * 64); return (L[r0 + (c & 63)] * (1 - u) + L[r0 + (d & 63)] * u) * (1 - v) + (L[r1 + (c & 63)] * (1 - u) + L[r1 + (d & 63)] * u) * v; };
    // f(u, v) → [높이(mm), r, g, b(0~255), 거칠기, 쇠 정도]. 가로는 이어짐
    const surf = (W, H, wm, hm, f, base) => {
      if (PH) { W >>= 1; H >>= 1; }
      const mk = () => { const c = document.createElement("canvas"); c.width = W; c.height = H; return c; }, C = mk(), N = mk(), R = mk(), cc = C.getContext("2d"), cn = N.getContext("2d"), cr = R.getContext("2d");
      const ov = base ? base(W, H) : null, iC = cc.createImageData(W, H), iN = cn.createImageData(W, H), iR = cr.createImageData(W, H), hh = new Float32Array(W * H);
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, o = f((x + 0.5) / W, 1 - (y + 0.5) / H, ov ? ov.subarray(i * 4, i * 4 + 4) : null); hh[i] = o[0]; const k = i * 4; iC.data[k] = o[1]; iC.data[k + 1] = o[2]; iC.data[k + 2] = o[3]; iC.data[k + 3] = 255; iR.data[k] = 255; iR.data[k + 1] = o[4] * 255; iR.data[k + 2] = o[5] * 255; iR.data[k + 3] = 255; }
      const sx = W / wm / 2, sy = H / hm / 2;
      for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) { const i = y * W + x, dx = (hh[y * W + (x + 1) % W] - hh[y * W + (x + W - 1) % W]) * sx, dy = (hh[Math.max(0, y - 1) * W + x] - hh[Math.min(H - 1, y + 1) * W + x]) * sy, l = 1 / Math.hypot(dx, dy, 1), k = i * 4; iN.data[k] = 127.5 - dx * l * 127.5; iN.data[k + 1] = 127.5 - dy * l * 127.5; iN.data[k + 2] = 127.5 + l * 127.5; iN.data[k + 3] = 255; }
      cc.putImageData(iC, 0, 0); cn.putImageData(iN, 0, 0); cr.putImageData(iR, 0, 0);
      const T = (c, srgb) => { const t = new THREE.CanvasTexture(c); t.wrapS = THREE.RepeatWrapping; if (srgb) t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = PH ? 2 : 4; return t; }, rm = T(R);
      return new THREE.MeshStandardMaterial({ map: T(C, 1), normalMap: T(N), roughnessMap: rm, metalnessMap: rm, roughness: 1, metalness: 1, envMap: env || null, envMapIntensity: 0.8 });
    };
    // 돌려 만드는 겉면: us = 둘레 위치(0~1), rows = [y, 반지름, v, 홈 정도], dent(u, 줄) = 반지름 뺄 값
    const spin = (us, rows, dent) => {
      const P = [], T = [], I = [], n = us.length, vMax = rows.length;
      for (const r of rows) for (const u of us) { const a = u * Math.PI * 2, q = Math.max(0.00005, r[1] - (dent ? dent(u, r) : 0)); P.push(Math.sin(a) * q, r[0], Math.cos(a) * q); T.push(u, r[2]); }
      for (let j = 0; j < vMax - 1; j++) for (let i = 0; i < n - 1; i++) { const a = j * n + i, b2 = a + 1, c = a + n, d = c + 1; I.push(a, b2, d, a, d, c); }
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); g.computeVertexNormals();
      const N = g.attributes.normal; for (let j = 0; j < vMax; j++) { const a = j * n, z = a + n - 1, v = new THREE.Vector3(N.getX(a) + N.getX(z), N.getY(a) + N.getY(z), N.getZ(a) + N.getZ(z)).normalize(); N.setXYZ(a, v.x, v.y, v.z); N.setXYZ(z, v.x, v.y, v.z); }
      return g;
    };
    const ring = n => Array.from({ length: n + 1 }, (_, i) => i / n);
    // ── 수류탄 몸통 ──
    const H = 0.084, NC = 8, NR = 5, Y0 = 0.0085, Y1 = 0.0755, rad = y => 0.0322 * Math.pow(Math.max(0, 1 - Math.pow(Math.abs(2 * y / H - 0.96) / 1.04, 2.7)), 1 / 2.5) * (1 - 0.07 * Math.max(0, y / H - 0.5));
    const cut = PH ? [0, 0.11, 0.5, 0.89] : [0, 0.05, 0.12, 0.3, 0.7, 0.88, 0.95], us = [], rows = [];
    for (let c = 0; c < NC; c++) for (const k of cut) us.push((c + k) / NC); us.push(1);
    for (const y of [0, 0.0012, 0.0035, 0.006]) rows.push([y, y ? rad(y) : 0.0001, y / H, 0]);
    for (let r = 0; r < NR; r++) for (const k of cut) { const y = Y0 + (Y1 - Y0) * (r + k) / NR; rows.push([y, rad(y), y / H, 1, k]); } rows.push([Y1, rad(Y1), Y1 / H, 1, 0]);
    for (const y of [0.0785, 0.0815, 0.0832]) rows.push([y, Math.max(0.0112, rad(y)), y / H, 0]); rows.push([H, 0.0105, 1, 0]);
    const pad = k => { const d = Math.min(k, 1 - k); return ss(0.03, 0.13, d) * (0.9 + 0.1 * ss(0.1, 0.5, d)); };   // 0 = 홈 바닥, 1 = 마디 가운데
    const body = spin(us, rows, (u, r) => r[3] ? 0.0028 * (1 - pad((u * NC) % 1) * pad(r[4])) : 0);
    const mBody = surf(1024, 512, 200, 84, (u, v) => {
      const y = v * H, kc2 = (u * NC) % 1, q = (y - Y0) / (Y1 - Y0) * NR, inn = q > 0 && q < NR, kr = inn ? q % 1 : 0.5, dc = inn ? Math.min(kc2, 1 - kc2) * 25 : 9, dr = inn ? Math.min(kr, 1 - kr) * 13.4 : 9, d = Math.min(dc, dr);   // d = 홈 가운데까지 mm
      const g1 = vn(u * 60, v * 26, 60), g2 = vn(u * 200, v * 84, 200) , g3 = vn(u * 420, v * 176, 420), big = vn(u * 9, v * 5, 9);
      const groove = 1 - ss(1.1, 2.5, d), edge = ss(1.9, 2.9, d) * (1 - ss(3.0, 4.7, d)) * (inn ? 1 : 0), wear = cl(edge * ss(0.42, 0.72, g1 * 0.55 + big * 0.5) * 1.15 + ss(0.8, 0.9, g2 * 0.45 + g1 * 0.55) * 0.55 * (1 - groove));
      const t = 0.8 + 0.2 * g2 + 0.18 * (big - 0.5) + 0.1 * (g3 - 0.5), dk = 1 - 0.36 * groove, mud = groove * ss(0.35, 0.7, g1) * 0.6;
      let r = 62 * t * dk, g = 66 * t * dk, b2 = 45 * t * dk; r += (112 - r) * mud * 0.35; g += (92 - g) * mud * 0.6; b2 += (64 - b2) * mud * 0.6;
      { const w2 = wear * 0.62; r += (118 - r) * w2; g += (115 - g) * w2; b2 += (107 - b2) * w2; }
      return [0.1 * g2 + 0.07 * g3 + 0.12 * g1 - wear * 0.08 - groove * 0.25, r, g, b2, 0.64 + 0.24 * groove - 0.28 * wear + 0.1 * (g3 - 0.5), wear * 0.85];
    });
    yield;
    // ── 신관(둘이 같이 씀) ──
    const mMet = surf(256, 256, 40, 40, (u, v) => { const a = vn(u * 40, v * 40, 40), b2 = vn(u * 100, v * 14, 100), c = vn(u * 10, v * 10, 10), w = ss(0.6, 0.85, a * 0.5 + c * 0.55), t = 0.82 + 0.26 * b2; return [0.03 * b2 + 0.05 * a, 74 * t + 78 * w, 77 * t + 74 * w, 70 * t + 70 * w, 0.5 - 0.16 * w + 0.12 * a, 0.62 + 0.3 * w]; });
    const mSt = new THREE.MeshStandardMaterial({ color: "#bdb8aa", roughness: 0.3, metalness: 0.92, envMap: env || null, envMapIntensity: 0.95 });
    // 휜 철판 띠: 길 따라(z, y) 폭 w, 가운데가 살짝 솟음(눌러 만든 등줄기)
    const strip = (pts, w0, w1, th) => {
      const cv = new THREE.CatmullRomCurve3(pts.map(([z, y]) => new THREE.Vector3(0, y, z))), n = PH ? 12 : 22, X = [-1, -0.8, -0.35, 0, 0.35, 0.8, 1], P = [], T = [], I = [], m = X.length * 2;
      for (let i = 0; i <= n; i++) { const t = i / n, c = cv.getPoint(t), d = cv.getTangent(t), nx = new THREE.Vector3(0, d.z, -d.y), w = (w0 + (w1 - w0) * t) / 2 * (t > 0.94 ? 0.82 : 1);
        for (const sd of [1, 0]) for (const x of X) { const k = Math.abs(x), up = sd * th + (k < 0.4 ? 0.0009 : 0) - (k === 1 ? 0.0011 : 0); P.push(x * w, c.y + nx.y * up, c.z + nx.z * up); T.push(x * 0.2 + 0.5, t * 1.4); } }
      const q = (a, b2, c, d) => I.push(a, b2, d, a, d, c);
      for (let i = 0; i < n; i++) { const A = i * m, B = A + m, h2 = X.length; for (let j = 0; j < h2 - 1; j++) { q(A + j, A + j + 1, B + j, B + j + 1); q(A + h2 + j + 1, A + h2 + j, B + h2 + j + 1, B + h2 + j); } q(A + h2, A, B + h2, B); q(A + h2 - 1, A + m - 1, B + h2 - 1, B + m - 1); }
      const E = n * m, h2 = X.length; for (let j = 0; j < h2 - 1; j++) q(E + j, E + j + 1, E + h2 + j, E + h2 + j + 1);
      const g = new THREE.BufferGeometry(); g.setAttribute("position", new THREE.Float32BufferAttribute(P, 3)); g.setAttribute("uv", new THREE.Float32BufferAttribute(T, 2)); g.setIndex(I); const g2 = g.toNonIndexed(); g2.computeVertexNormals(); return U && U.mergeVertices ? U.mergeVertices(g2) : g2.setIndex([...Array(g2.attributes.position.count).keys()]);
    };
    const lat = (pts, n) => spin(ring(n), pts.map(([x, y], i) => [y, x, i / pts.length]));
    function fuse(y0, spoon) {
      const n = PH ? 14 : 24, metal = [], steel = [], th = [[0.0108, 0]];
      for (let i = 0; i < 4; i++) th.push([0.0108, 0.0008 + i * 0.0019], [0.0095, 0.0017 + i * 0.0019]);   // 나사 목
      metal.push(lat(th.concat([[0.0112, 0.0088], [0.0112, 0.0118], [0.0092, 0.0126], [0.0092, 0.0235], [0.0082, 0.0252], [0.0001, 0.0254]]).map(([x, y]) => [x, y + y0]), n));
      for (const sx of [-1, 1]) { const ear = new THREE.BoxGeometry(0.0022, 0.0105, 0.0125); ear.translate(sx * 0.0083, y0 + 0.0235, 0.0045); metal.push(ear); }   // 손잡이를 거는 귀 두 개
      const hub = new THREE.CylinderGeometry(0.0024, 0.0024, 0.0205, 10); hub.rotateZ(Math.PI / 2); hub.translate(0, y0 + 0.0262, 0.0068); steel.push(hub);
      metal.push(strip(spoon.map(([z, y]) => [z, y + y0]), 0.0138, 0.0118, 0.0011));
      // 핀: 두 갈래로 갈라진 철사 + 고리
      for (const e of [-1, 1]) { const pc = new THREE.CatmullRomCurve3([new THREE.Vector3(0.0125, y0 + 0.0195 + e * 0.0006, 0.0045), new THREE.Vector3(-0.0095, y0 + 0.0195 + e * 0.0006, 0.0045), new THREE.Vector3(-0.0128, y0 + 0.0195 + e * 0.0024, 0.0045 + e * 0.001)]); steel.push(new THREE.TubeGeometry(pc, 5, 0.00075, 5)); }
      const rg = new THREE.TorusGeometry(0.0112, 0.00115, PH ? 5 : 8, PH ? 18 : 32); rg.rotateY(Math.PI / 2 + 0.35); rg.rotateX(0.2); rg.translate(0.0152, y0 + 0.0096, 0.0052); steel.push(rg);
      return { metal, steel };
    }
    const ff = fuse(H - 0.001, [[-0.0078, 0.0268], [0.002, 0.0284], [0.0125, 0.0262], [0.0215, 0.0175], [0.0288, 0.0045], [0.0342, -0.012], [0.0362, -0.03], [0.0364, -0.046]]);
    const frag = [[body, mBody], [join(ff.metal), mMet], [join(ff.steel), mSt]];
    yield;
    // ── 연막탄 ──
    const CH = 0.106, cr = [], cp = [[0.0001, 0.0022], [0.0255, 0.0022], [0.0268, 0.0002], [0.0296, 0], [0.0308, 0.0012], [0.0308, 0.0036], [0.0296, 0.0052], [0.0294, 0.0068]];
    for (const c of [0.024, 0.084]) for (const [dy, dr] of [[-0.0032, 0], [-0.0016, 0.0007], [0, 0.0011], [0.0016, 0.0007], [0.0032, 0]]) cp.push([0.0294 + dr, c + dy]);   // 눌러 만든 띠 두 줄
    cp.push([0.0294, 0.0988], [0.0296, 0.1005], [0.0308, 0.1022], [0.0308, 0.1046], [0.0296, CH], [0.0272, CH], [0.0262, 0.1034], [0.0255, 0.1024], [0.0001, 0.1024]);
    for (const [x, y] of cp) cr.push([y, x, y / CH]);
    const can = spin(ring(PH ? 24 : 40), cr);
    const label = (W, Hh) => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d"), y = v => (1 - v / CH) * Hh; g.fillStyle = "#ff0000"; g.fillRect(0, y(0.0785), W, y(0.0735) - y(0.0785)); g.fillStyle = "#00ff00"; g.font = `800 ${Math.round(Hh * 0.2)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle";
      for (const u of [0.25, 0.75]) { g.save(); g.translate(u * W, y(0.052)); g.scale(0.62 * (W / 185) / (Hh / 106), 1); g.fillText("연막", 0, 0); g.restore(); } g.fillRect(0, y(0.037), W, y(0.0358) - y(0.037)); return g.getImageData(0, 0, W, Hh).data; };
    const mCan = surf(1024, 512, 185, 106, (u, v, o) => {
      const y = v * CH, g1 = vn(u * 46, v * 26, 46), g2 = vn(u * 150, v * 86, 150), big = vn(u * 8, v * 5, 8), drip = vn(u * 64, v * 4, 64), rim = Math.max(1 - ss(0.0035, 0.008, y), ss(0.0975, 0.102, y)), rib = Math.max(1 - Math.abs(y - 0.024) / 0.0018, 1 - Math.abs(y - 0.084) / 0.0018, 0), scr = ss(0.86, 0.93, vn(u * 30 + v * 40, v * 9 - u * 6 + 3, 9999));
      const wear = cl(Math.max(rim * ss(0.35, 0.62, g1 * 0.6 + big * 0.4), rib * ss(0.45, 0.62, g1 * 0.5 + big * 0.5)) + ss(0.74, 0.84, g1 * 0.6 + g2 * 0.4) * 0.8 + scr * 0.6), seam = Math.abs(u - 0.5) < 0.006 ? 1 : 0, top = y > 0.1021 || y < 0.0021 ? 0.55 : 1;
      const t = (0.84 + 0.12 * g2 + 0.2 * (big - 0.5)) * (1 - 0.22 * ss(0.5, 0.8, drip) * (1 - v)) * top; let r = 80 * t, g = 88 * t, b2 = 74 * t;
      const lb = o ? o[3] / 255 * (1 - ss(0.62, 0.8, g1 * 0.6 + g2 * 0.4) * 0.8) : 0; if (lb > 0) { const w = o[1] > o[0], c = w ? [186, 181, 164] : [176, 100, 38]; r += (c[0] * t - r) * lb * 0.92; g += (c[1] * t - g) * lb * 0.92; b2 += (c[2] * t - b2) * lb * 0.92; }
      const rust = wear * ss(0.55, 0.75, g2) * 0.7; { const w2 = wear * 0.7; r += (128 - r) * w2; g += (125 - g) * w2; b2 += (117 - b2) * w2; } r += (118 - r) * rust; g += (76 - g) * rust; b2 += (48 - b2) * rust;
      return [0.05 * g2 + 0.35 * (big - 0.5) + 0.12 * g1 - wear * 0.07 + seam * 0.3, r, g, b2, 0.62 - 0.26 * wear + 0.3 * rust + 0.12 * (g2 - 0.5), wear * 0.9 * (1 - rust)];
    }, label);
    yield;
    const holes = []; for (let k = 0; k < 6; k++) { const h = new THREE.CylinderGeometry(0.0031, 0.0031, 0.0012, PH ? 8 : 12), a = k * Math.PI / 3 + 0.5; h.translate(Math.cos(a) * 0.0195, 0.1025, Math.sin(a) * 0.0195); holes.push(h); }
    const mHole = new THREE.MeshStandardMaterial({ color: "#14120f", roughness: 0.95, metalness: 0 });
    const sf = fuse(0.1022, [[-0.0078, 0.0268], [0.002, 0.0284], [0.0135, 0.0268], [0.0245, 0.0195], [0.0325, 0.0075], [0.0352, -0.008], [0.0356, -0.026], [0.0357, -0.044]]);
    const smoke = [[can, mCan], [join(holes), mHole], [join(sf.metal), mMet], [join(sf.steel), mSt]];
    // ── 섬광탄(12/26): 가는 쇠 통에 빛구멍 두 줄, 위아래 여섯모 마개, 노란 띠 ──
    const FH = 0.104, fc = []; for (const [x, y] of [[0.0001, 0.001], [0.0215, 0.001], [0.0232, 0.0026], [0.0232, 0.0135], [0.0218, 0.015], [0.0196, 0.0156], [0.0196, 0.086], [0.0218, 0.0866], [0.0232, 0.088], [0.0232, 0.0985], [0.0215, 0.1002], [0.0001, 0.1002]]) fc.push([y, x, y / FH]);
    const fcan = spin(ring(PH ? 24 : 36), fc);
    const flab = (W, Hh) => { const c = document.createElement("canvas"); c.width = W; c.height = Hh; const g = c.getContext("2d"), y = v => (1 - v / FH) * Hh; g.fillStyle = "#ff0000"; g.fillRect(0, y(0.0585), W, y(0.0455) - y(0.0585)); g.fillStyle = "#00ff00"; g.font = `800 ${Math.round(Hh * 0.088)}px sans-serif`; g.textAlign = "center"; g.textBaseline = "middle"; for (const u of [0.25, 0.75]) { g.save(); g.translate(u * W, y(0.0518)); g.scale(0.62 * (W / 125) / (Hh / 104), 1); g.fillText("섬광", 0, 0); g.restore(); } return g.getImageData(0, 0, W, Hh).data; };
    const mFl = surf(512, 512, 125, 104, (u, v, o) => {
      const y = v * FH, g1 = vn(u * 34, v * 28, 34), g2 = vn(u * 110, v * 90, 110), big = vn(u * 7, v * 5, 7), cap = y < 0.0152 || y > 0.0864, br = vn(u * 6, v * 130, 6);
      let hole = 0, lip = 0; for (const [c, off] of [[0.0305, 0], [0.0725, 0.5]]) { const q = ((u * 6 + off) % 1 + 1) % 1, dx = (q - 0.5) * 20.5, dy = (y - c) * 1000, r2 = Math.hypot(dx, Math.max(0, Math.abs(dy) - 2.4)); hole = Math.max(hole, 1 - ss(3.0, 3.5, r2)); lip = Math.max(lip, ss(3.1, 3.7, r2) * (1 - ss(4.0, 5.2, r2))); }
      const wear = cl(ss(0.62, 0.84, g1 * 0.55 + big * 0.45) * 0.7 + lip * 0.55 + (cap ? ss(0.5, 0.72, g1) * 0.5 : 0)), t = 0.84 + 0.12 * g2 + 0.18 * (big - 0.5) + 0.08 * (br - 0.5), b0 = cap ? [58, 61, 60] : [104, 108, 104]; let r = b0[0] * t, g = b0[1] * t, b2 = b0[2] * t;
      const lb = o ? o[3] / 255 * (1 - ss(0.66, 0.84, g1 * 0.6 + g2 * 0.4) * 0.8) * (1 - hole) : 0; if (lb > 0) { const c = o[1] > o[0] ? [44, 42, 36] : [196, 158, 58]; r += (c[0] * t - r) * lb * 0.92; g += (c[1] * t - g) * lb * 0.92; b2 += (c[2] * t - b2) * lb * 0.92; }
      { const w2 = wear * 0.55; r += (150 - r) * w2; g += (148 - g) * w2; b2 += (140 - b2) * w2; } const k = 1 - 0.9 * hole; return [0.05 * g2 + 0.1 * g1 - hole * 1.6 + lip * 0.25, r * k, g * k, b2 * k, 0.5 - 0.18 * wear + 0.35 * hole + 0.1 * (g2 - 0.5), (cap ? 0.7 : 0.55) * (1 - lb) * (1 - hole)];
    }, flab);
    yield;
    const ffu = fuse(0.0992, [[-0.0078, 0.0268], [0.002, 0.0284], [0.0125, 0.0264], [0.0205, 0.0185], [0.0262, 0.006], [0.0284, -0.01], [0.0286, -0.028], [0.0286, -0.044]]);
    const flash = [[fcan, mFl], [join(ffu.metal), mMet], [join(ffu.steel), mSt]];
    for (const Q2 of [frag, smoke, flash]) for (const [g] of Q2) { for (const k of Object.keys(g.attributes)) if (k !== "position" && k !== "normal" && k !== "uv") g.deleteAttribute(k); g.computeBoundingSphere(); }
    NADE = { frag, smoke, flash, M: { flash: mFl, body: mBody, can: mCan, metal: mMet, steel: mSt, hole: mHole } };
    return NADE;
  }
  // k: "frag" | "smoke". 무게중심이 0 근처에 오게(돌 때 흔들리지 않게)
  // 12/27 BK '섬광 수류탄 연막에도 스킨을': 껍데기 겉면만 무늬로 바꿈(홈·닳은 쇠·띠 색은 그대로, 모양·연기 색·섬광 세기도 그대로). 한 스킨에 재질 셋(수류탄·연막탄·섬광탄)
  const nadeSk = {}, ND = { body: [2, 0.84], can: [2, 1.15], flash: [1, 0.83] };
  function nadeMat(key, base, it) {
    const ck = it.id + key; if (nadeSk[ck]) return nadeSk[ck];
    const m = base.clone(), fin = it.fin === "jagae" ? 1 : it.fin === "ember" ? 2 : it.fin === "gold" ? 3 : 0;
    m.onBeforeCompile = sh => {
      Object.assign(sh.uniforms, { uNdT: { value: patTex(it.tex) }, uNdK: { value: new THREE.Vector3(ND[key][0], ND[key][1], fin) }, uSkTime: SKIN_TIME });
      sh.fragmentShader = "uniform sampler2D uNdT; uniform vec3 uNdK; uniform float uSkTime; vec3 ndT; float ndW, ndM;\n" + sh.fragmentShader
        .replace("#include <map_fragment>", `#include <map_fragment>
{ ndT = texture2D(uNdT, vMapUv * uNdK.xy).rgb; ndM = 0.0; float l = dot(diffuseColor.rgb, vec3(0.2126, 0.7152, 0.0722)); ndW = 1.0 - smoothstep(1.22, 1.5, diffuseColor.r / max(diffuseColor.g, 0.002)) * step(0.05, l);
  float y = dot(ndT, vec3(0.2126, 0.7152, 0.0722)); if (uNdK.z > 0.5 && uNdK.z < 1.5) { ndM = 1.0 - smoothstep(0.22, 0.46, y); ndT = mix(vec3(0.006, 0.007, 0.009), vec3(0.30, 0.42, 0.42), ndM); } else if (uNdK.z > 1.5 && uNdK.z < 2.5) ndM = smoothstep(0.05, 0.5, ndT.r - ndT.b); else if (uNdK.z > 2.5) ndM = smoothstep(0.09, 0.3, y);
  diffuseColor.rgb = mix(diffuseColor.rgb, ndT * clamp(l / 0.05, 0.3, 1.45), ndW * 0.96); }`)
        .replace("#include <roughnessmap_fragment>", "#include <roughnessmap_fragment>\nif (uNdK.z > 0.5 && uNdK.z < 1.5) roughnessFactor = mix(roughnessFactor, 0.3, ndW); else if (uNdK.z > 2.5) roughnessFactor = mix(roughnessFactor, 0.32, ndW * ndM);")
        .replace("#include <metalnessmap_fragment>", "#include <metalnessmap_fragment>\nif (uNdK.z > 2.5) metalnessFactor = mix(metalnessFactor, 0.85, ndW * ndM);")
        .replace("#include <opaque_fragment>", `{ float ndv = clamp(dot(normalize(normal), normalize(vViewPosition)), 0.0, 1.0);
  if (uNdK.z > 0.5 && uNdK.z < 1.5) outgoingLight += (0.5 + 0.5 * cos(6.2832 * (ndv * 1.15 + vMapUv.y * 0.8 + vec3(0.0, 0.33, 0.67)))) * ndM * ndW * (0.14 + 0.24 * pow(1.0 - ndv, 1.8));
  else if (uNdK.z > 1.5 && uNdK.z < 2.5) outgoingLight += ndT * ndM * ndW * (0.55 + 0.25 * sin(uSkTime * 2.1 + vMapUv.x * 9.0)); }
#include <opaque_fragment>`);
    };
    m.customProgramCacheKey = () => "nadeSkV1";
    return (nadeSk[ck] = m);
  }
  function nadeModel(k, sc = 1, shadow = true, it = null) {
    const M = nadeParts().M, sk = m => { if (it && it.tex) for (const q in ND) if (m === M[q]) return nadeMat(q, m, it); return m; };
    const L = nadePart(k).map(([q, m]) => [q, sk(m)]), g = new THREE.Group(), inner = new THREE.Group(); inner.position.y = -0.05; g.add(inner);
    for (const [geo, m] of L) { const o = new THREE.Mesh(geo, m); o.castShadow = shadow; inner.add(o); }
    g.scale.setScalar(sc); g.userData.nade = k;
    return g;
  }
  const nadePart = k => nadeParts()[k === "smoke" || k === "flash" ? k : "frag"];
  // ───────── 연기 무늬(12/17 BK '수류탄·연막탄이 눈덩이 같다, 사실감'): 코드로 만든 뭉게 연기 4칸(0원) ─────────
  // 256×256 = 2×2 칸, 칸마다 다른 뭉게(둥근 덩어리 5~8개를 겹치고 잡음으로 갉음). 색이 아닌 값: R·G = 겉면 기울기(해 쪽 밝게·아래 그늘),
  // B = 잔무늬(가장자리를 실처럼 갉는 데 씀), A = 짙기. puff = 총구·먼지 스프라이트용 한 칸(흰색 + 짙기)
  let _smk = null;
  function smokeTexs() {
    if (_smk) return _smk;
    const N = 256, C = 128, data = new Uint8Array(N * N * 4), pd = new Uint8Array(C * C * 4);
    let sd = 90731; const rnd = () => (sd = (sd * 16807) % 2147483647) / 2147483647;
    const G = 64, lat = new Float32Array(G * G); for (let i = 0; i < G * G; i++) lat[i] = rnd();
    const vn = (x, y) => { const xi = Math.floor(x), yi = Math.floor(y), xf = x - xi, yf = y - yi, u = xf * xf * (3 - 2 * xf), v = yf * yf * (3 - 2 * yf);
      const a = lat[(yi & 63) * G + (xi & 63)], b = lat[(yi & 63) * G + ((xi + 1) & 63)], c = lat[((yi + 1) & 63) * G + (xi & 63)], d = lat[((yi + 1) & 63) * G + ((xi + 1) & 63)];
      return a + (b - a) * u + (c - a) * v + (a - b - c + d) * u * v; };
    const fbm = (x, y, o) => { let s = 0, a = 0.5, f = 1, t = 0; for (let i = 0; i < o; i++) { s += a * vn(x * f, y * f); t += a; a *= 0.5; f *= 2.03; } return s / t; };
    const dens = new Float32Array(C * C), det = new Float32Array(C * C);
    for (let cell = 0; cell < 4; cell++) {
      const blobs = [], nb = 7 + Math.floor(rnd() * 4);   /* 4차: 작은 덩이 더 많이 · 세게 비틂 · 부드럽게 포화 · 잔무늬로 갉음 → 평평한 판·곧은 테두리(폰 세로 이음매) 없음 */
      for (let i = 0; i < nb; i++) { const a = rnd() * 6.283, r = i === 0 ? 0.04 : 0.12 + rnd() * 0.4; blobs.push([Math.cos(a) * r, Math.sin(a) * r * 0.85, i === 0 ? 0.36 : 0.1 + rnd() * 0.16]); }
      const ox = rnd() * 50, oy = rnd() * 50;
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
        const px = (x + 0.5) / C * 2 - 1, py = (y + 0.5) / C * 2 - 1;
        // 잡음으로 자리를 비틀어(소용돌이) 덩어리 가장자리가 동글게 끝나지 않게
        const wx = px + (fbm(px * 2.5 + ox + 7, py * 2.5 + oy, 4) - 0.5) * 0.65, wy = py + (fbm(px * 2.5 + ox, py * 2.5 + oy + 5, 4) - 0.5) * 0.65;
        let d = 0; for (const [bx, by, br] of blobs) { const q = ((wx - bx) ** 2 + (wy - by) ** 2) / (br * br); d += Math.exp(-q); }
        d = 1 - Math.exp(-1.5 * d);
        const n = fbm(px * 4 + ox, py * 4 + oy, 5);
        d = Math.max(0, Math.min(1, (d - 0.7 * (1 - n) + 0.14) / 0.8));
        { const q = Math.min(1, Math.max(0, (0.9 - Math.hypot(px, py) - (n - 0.5) * 0.25) / 0.42)); d = Math.min(1, d * 1.12) * q * q * (3 - 2 * q); }   /* 12/24: 가장자리가 칼로 자른 듯 끝나던 것 → 바깥 40%에 걸쳐 잔무늬 따라 스러짐 */   // 칸 끝은 꼭 0(작은 밉맵에서 옆 칸이 번져 네모가 보이지 않게 둘레를 넉넉히 비움)
        dens[y * C + x] = Math.min(1, d);
        det[y * C + x] = fbm(px * 9 + oy, py * 9 + ox, 3);
      }
      const cx0 = (cell & 1) * C, cy0 = (cell >> 1) * C;
      for (let y = 0; y < C; y++) for (let x = 0; x < C; x++) {
        const i = y * C + x, d = dens[i];
        let gx = 0, gy = 0; for (const [w, k] of [[2, 3], [6, 2.6]]) { gx += k * (dens[y * C + Math.min(C - 1, x + w)] - dens[y * C + Math.max(0, x - w)]); gy += k * (dens[Math.min(C - 1, y + w) * C + x] - dens[Math.max(0, y - w) * C + x]); }   // 12/24: 잔결(2칸)만 보면 털처럼 줄무늬 → 큰 덩이(6칸) 기울기를 섞어 뭉게뭉게
        let nx = -gx, ny = -gy; const l = Math.hypot(nx, ny); if (l > 0.95) { nx *= 0.95 / l; ny *= 0.95 / l; }
        const o = ((cy0 + y) * N + cx0 + x) * 4;
        data[o] = Math.round((nx * 0.5 + 0.5) * 255); data[o + 1] = Math.round((ny * 0.5 + 0.5) * 255); data[o + 2] = Math.round(det[i] * 255); data[o + 3] = Math.round(d * 255);
        if (cell === 1) {   // 12/24: 가장자리가 딱 잘린 흰 얼룩(종이 조각)으로 보이던 것 → 가운데서 바깥으로 천천히 옅어지고 속에 밝고 어두운 결
          const px = (x + 0.5) / C * 2 - 1, py = (y + 0.5) / C * 2 - 1, rr = Math.min(1, Math.hypot(px, py) / 0.86), a = Math.max(0, Math.min(1, d * (0.35 + 1.0 * det[i]) - 0.05)) * Math.pow(1 - rr * rr, 0.8), sh = Math.round(255 * Math.min(1, 0.66 + 0.5 * det[i] * (1 - 0.3 * d)));
          pd[i * 4] = pd[i * 4 + 1] = pd[i * 4 + 2] = sh; pd[i * 4 + 3] = Math.round(a * 235);
        }
      }
    }
    const mk = (arr, n) => { const t = new THREE.DataTexture(arr, n, n, THREE.RGBAFormat); t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t; };
    _smk = { atlas: mk(data, N), puff: mk(pd, C) };
    return _smk;
  }
  // 연기·불 판(늘 나를 보는 사각) 재질: 판마다 iPos(자리·크기) iCol(색·짙기) iAux(돌림·불 열기·갉음·더하기 빛) iExt(땅 높이·가로 비율·칸(4 = 불티 줄, 5 = 번쩍)·당김)
  // 미리 곱한 알파로 섞음 → 연기(가림)와 불·불티(더하기 빛)를 한 번에 그림. 해 쪽은 밝고 그늘 쪽은 하늘빛, 해를 등진 얇은 가장자리는 빛이 비침.
  // 땅에 닿는 아래쪽은 높이로 흐리게(판이 땅에 박힌 직선이 안 보이게). HQ(PC) = 무늬 두 번 읽어 천천히 꿈틀거림
  function smokeMat(hq) {
    return new THREE.ShaderMaterial({
      uniforms: THREE.UniformsUtils.merge([THREE.UniformsLib.fog, { uMap: { value: null }, uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() }, uLit: { value: new THREE.Color(0.86, 0.85, 0.82) }, uShade: { value: new THREE.Color(0.3, 0.33, 0.37) }, uTime: { value: 0 },
        uDepth: { value: null }, uRes: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0.1 }, uFar: { value: 1000 }, uSoft: { value: 0 } }]),
      defines: hq ? { HQ: 1 } : {}, fog: true, transparent: true, depthWrite: false,
      blending: THREE.CustomBlending, blendSrc: THREE.OneFactor, blendDst: THREE.OneMinusSrcAlphaFactor, blendSrcAlpha: THREE.OneFactor, blendDstAlpha: THREE.OneMinusSrcAlphaFactor,
      vertexShader: `attribute vec4 iPos; attribute vec4 iCol; attribute vec4 iAux; attribute vec4 iExt; uniform vec3 uSun;
        varying vec2 vUv; varying vec4 vCol; varying vec4 vAux; varying vec3 vL; varying vec2 vUp; varying float vH; varying float vCell; varying float vZ;
        #include <fog_pars_vertex>
        void main() { float c = cos(iAux.x), s = sin(iAux.x); vec2 q = position.xy * vec2(iExt.y, 1.0); vec2 qr = vec2(c * q.x - s * q.y, s * q.x + c * q.y);
          vUv = uv; vCol = iCol; vAux = iAux; vCell = iExt.z;
          vec3 camR = vec3(viewMatrix[0][0], viewMatrix[1][0], viewMatrix[2][0]), camU = vec3(viewMatrix[0][1], viewMatrix[1][1], viewMatrix[2][1]);
          vH = iPos.y + (camR.y * qr.x + camU.y * qr.y) * iPos.w - iExt.x;
          vec3 Lv = (viewMatrix * vec4(uSun, 0.0)).xyz; vL = vec3(c * Lv.x + s * Lv.y, -s * Lv.x + c * Lv.y, Lv.z);
          vec2 Uv = (viewMatrix * vec4(0.0, 1.0, 0.0, 0.0)).xy; vUp = vec2(c * Uv.x + s * Uv.y, -s * Uv.x + c * Uv.y);
          vec4 mvPosition = modelViewMatrix * vec4(iPos.xyz, 1.0);
          // 판을 나 쪽으로 당김(화면 속 자리·크기는 그대로): 납작한 판 사이로 구름 속 사람·물건이 비치지 않게
          float z0 = min(mvPosition.z, -0.05), z1 = z0 + min(iPos.w * iExt.w, max(0.0, -z0 - 0.4)), k = z1 / z0; mvPosition.xyz *= k;
          mvPosition.xy += qr * iPos.w * k; vZ = -mvPosition.z; gl_Position = projectionMatrix * mvPosition;
        #include <fog_vertex>
        }`,
      fragmentShader: `uniform sampler2D uMap; uniform vec3 uLit; uniform vec3 uShade; uniform float uTime;
        uniform sampler2D uDepth; uniform vec2 uRes; uniform float uNear, uFar, uSoft;
        varying vec2 vUv; varying vec4 vCol; varying vec4 vAux; varying vec3 vL; varying vec2 vUp; varying float vH; varying float vCell; varying float vZ;
        #include <fog_pars_fragment>
        #include <packing>
        // 부드러운 입자(2차 비평 1): 후처리 판(PC)은 장면 깊이와 견줘 벽·지붕·땅에 닿는 곳을 1.5m 에 걸쳐 흐리게(직선·네모로 잘리지 않게)
        float softK(float w) { if (uSoft < 0.5) return 1.0; float sz = -perspectiveDepthToViewZ(texture2D(uDepth, gl_FragCoord.xy / uRes).x, uNear, uFar); return clamp((sz - vZ) / w, 0.0, 1.0); }
        vec4 cellAt(vec2 uv, float cell) { return texture2D(uMap, (clamp(uv, 0.01, 0.99) + vec2(mod(cell, 2.0), floor(cell * 0.5))) * 0.5); }
        void main() {
          float a, ea = 0.0, aOut = 0.0, cell = floor(vCell + 0.001), cool = -0.25 + 1.5 * (vCell - cell); vec3 sc = vec3(0.0), ec = vec3(0.0);   /* 4차: 칸 번호의 소수 = 불덩이 식음(0 = 뜨거움) */
          if (cell < 3.5) {
            vec4 t = cellAt(vUv, cell);
          #ifdef HQ
            // 두 번째 무늬를 천천히 돌려 겹침: 연기 속이 꿈틀거림
            float r2 = uTime * 0.07 + vAux.x; vec2 d2 = vUv - 0.5; vec2 u2 = vec2(cos(r2) * d2.x - sin(r2) * d2.y, sin(r2) * d2.x + cos(r2) * d2.y) * 1.15 + 0.5;
            vec4 t2 = cellAt(u2, mod(cell + 1.0, 4.0)); t.a *= 0.82 + 0.42 * t2.a * t2.b; t.rg = mix(t.rg, t2.rg, 0.3); t.b = mix(t.b, t2.b, 0.4);
          #endif
            float d = t.a * (0.75 + 0.5 * t.b), ero = vAux.z;
            float mobD = length(vUv * 2.0 - 1.0) + (0.5 - t.b) * 0.28;
            float wR = 0.45 + 0.35 * (1.0 - smoothstep(0.1, 0.22, ero));   // 갉기가 약한 판(폭발 연기)은 가장자리를 더 넓게
            float mobRad = uSoft < 0.5 ? (1.0 - smoothstep(0.62, 1.02, mobD)) : 1.0;   // 12/19 폰 연막 건물 잘림 완화: 잔무늬로 가장자리 불규칙하게 흐림
            a = smoothstep(ero, ero + wR, d * 1.35) * vCol.a * mobRad * smoothstep(0.0, 1.0, vH + (t.b - 0.5) * 0.8 + 0.15) * softK(0.45);   /* 3차: 가장자리 부드럽게, 땅 흐림 0~1.2m 를 잔무늬로 흩어 가로 일자 없앰 */
            if (a < 0.004) discard;
            vec3 n = vec3(t.rg * 2.0 - 1.0, 0.0); n.z = sqrt(max(0.0, 1.0 - dot(n.xy, n.xy)));
            vec3 L = normalize(vL);
            float dif = clamp(dot(n, L) * 0.4 + 0.5, 0.0, 1.0) * (0.8 + 0.2 * smoothstep(0.9, 0.2, d));   /* 3차: 판마다 명암은 약하게(덩이마다 밝은 테두리 = 솜 같음), 구름 전체 명암은 CPU 색으로 */   // 짙은 속은 덜 밝음(제 그늘)
            float sky = clamp(dot(n.xy, vUp) * 0.5 + 0.5, 0.0, 1.0);
            vec3 col = mix(uShade, uLit, clamp(dif * 0.8 + sky * 0.25, 0.0, 1.0)) * vCol.rgb * (0.66 + 0.34 * smoothstep(0.1, 2.5, vH));   // 땅 가까운 아래쪽은 짙은 그늘
            col += uLit * pow(max(0.0, -L.z), 4.0) * (1.0 - smoothstep(0.1, 0.7, d)) * 0.12;   // 해를 등진 얇은 가장자리가 빛남
            vec3 e = vec3(0.0); float h = vAux.y, hl = 0.0;
            /* 4차(감독 1): 불은 가장자리를 어둡게(갈색 테) 섞지 않고 알파로만 사라짐. 0.15초부터 잔무늬 따라 조각조각 식어 검은 그을음에 녹아듦(식은 곳만 그을음이 가림) */
            if (h > 0.0) { hl = h * smoothstep(cool - 0.25, cool + 0.25, d * 0.75 + t.b * 0.25); float hh = clamp(hl * (0.25 + 1.0 * d * smoothstep(0.15, 0.85, t.b)), 0.0, 1.6);   /* 12/24 불 속 짙은 결(단색 주황 덩이 방지) */
              e = mix(vec3(0.9, 0.2, 0.03), vec3(1.0, 0.45, 0.08), smoothstep(0.2, 0.8, hh)); e = mix(e, vec3(1.0, 0.8, 0.45), smoothstep(1.15, 1.6, hh)) * hh * 1.7; }
            float hot = min(1.0, hl * 1.4);
            sc = mix(col, vec3(0.16, 0.06, 0.025), hot * 0.8); ec = e; ea = a * smoothstep(0.0, 0.75, a); aOut = a * (1.0 - max(vAux.w, hot * 0.4));
          } else {
            vec2 p = vUv * 2.0 - 1.0;
            a = cell < 4.5 ? (1.0 - smoothstep(0.0, 1.0, abs(p.y))) * (1.0 - abs(p.x)) * smoothstep(1.0, 0.6, abs(p.x)) : pow(max(0.0, 1.0 - length(p)), 2.2);
            a *= vCol.a * softK(0.4); if (a < 0.004) discard;
            ec = vCol.rgb * 2.2; ea = a;
          }
          // 안개·톤매핑·sRGB 는 곱하기 전 색에 따로(미리 곱한 색에 하면 옅은 가장자리가 하얗게 빛나 금처럼 보임: 폰 = 후처리 없음 경로)
          #ifdef USE_FOG
            #ifdef FOG_EXP2
              float fogF = 1.0 - exp(- fogDensity * fogDensity * vFogDepth * vFogDepth);
            #else
              float fogF = smoothstep(fogNear, fogFar, vFogDepth);
            #endif
            sc = mix(sc, fogColor, fogF); ec *= 1.0 - fogF;
          #endif
          #ifdef TONE_MAPPING
            sc = toneMapping(sc); ec = min(toneMapping(ec), vec3(1.0, 0.68, 0.3)); ea *= 0.7;   // 후처리 없는 폰: 불이 하얗게 타지 않게 색 상한(2차 비평 4)
          #endif
          sc = linearToOutputTexel(vec4(sc, 1.0)).rgb; ec = linearToOutputTexel(vec4(ec, 1.0)).rgb;
          gl_FragColor = vec4(sc * a + ec * ea, aOut);
        }` });
  }
  // 판 묶음 하나(그리기 1번): N장, 매 프레임 먼 것부터 채움(겹친 반투명이 바르게 덮임)
  const FX_LAYER = 5, _fxMats = [];
  function billboardBatch(N, hq, order) {
    const geo = new THREE.InstancedBufferGeometry(), q = new THREE.PlaneGeometry(1, 1);
    geo.index = q.index; geo.setAttribute("position", q.attributes.position); geo.setAttribute("uv", q.attributes.uv);
    const at = {}; for (const k of ["iPos", "iCol", "iAux", "iExt"]) { at[k] = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); at[k].setUsage(THREE.DynamicDrawUsage); geo.setAttribute(k, at[k]); }
    geo.instanceCount = 0;
    const mat = smokeMat(hq); mat.uniforms.uMap.value = smokeTexs().atlas;
    const mesh = new THREE.Mesh(geo, mat); mesh.frustumCulled = false; mesh.visible = false; mesh.matrixAutoUpdate = false; mesh.renderOrder = order;
    mesh.layers.set(FX_LAYER); _fxMats.push(mat);   // 연기 판은 따로 그림(render: 후처리 판 = 연기 타깃 + 부드러운 입자, 폰 = 같은 패스)
    scene.add(mesh);
    return { N, geo, at, mat, mesh, n: 0, tmp: new Float32Array(N * 16), key: new Float32Array(N), idx: new Uint16Array(N) };
  }
  // 먼저 tmp 에 16칸씩(iPos·iCol·iAux·iExt) 쌓고 → 사진기에서 먼 순으로 옮겨 올림
  function batchFlush(B, n) {
    B.n = n; B.geo.instanceCount = n; B.mesh.visible = n > 0; if (!n) return;
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, T = B.tmp, K = B.key, I = B.idx;
    for (let i = 0; i < n; i++) { const o = i * 16; K[i] = (T[o] - cx) ** 2 + (T[o + 1] - cy) ** 2 + (T[o + 2] - cz) ** 2; I[i] = i; }
    const ord = Array.prototype.slice.call(I, 0, n).sort((a, b) => K[b] - K[a]);
    const A = [B.at.iPos.array, B.at.iCol.array, B.at.iAux.array, B.at.iExt.array];
    for (let j = 0; j < n; j++) { const o = ord[j] * 16, d = j * 4; for (let a = 0; a < 4; a++) { const src = o + a * 4, dst = A[a]; dst[d] = T[src]; dst[d + 1] = T[src + 1]; dst[d + 2] = T[src + 2]; dst[d + 3] = T[src + 3]; } }
    for (const k in B.at) { B.at[k].addUpdateRange(0, n * 4); B.at[k].needsUpdate = true; }
  }
  // 해 방향·햇빛·하늘빛을 지금 장면(새벽·노을·비)에서 받아 연기 색을 맞춤
  let _fxSun = null, _fxLit = null, _fxShade = null;
  function fxLight(mat, t) {
    if (!_fxSun) { _fxSun = new THREE.Vector3(0.4, 0.8, 0.3).normalize(); _fxLit = new THREE.Color(); _fxShade = new THREE.Color(); }
    const U = mat.uniforms; U.uTime.value = t;
    if (vis && vis.sunDir) _fxSun.copy(vis.sunDir).normalize();
    U.uSun.value.copy(_fxSun);
    if (sun && hemi) {
      _fxLit.set("#c9ccce").lerp(sun.color, 0.15).multiplyScalar(0.85 + 0.1 * Math.min(2.5, sun.intensity));   // 2차 비평: 밝은 곳 #c9ccce · 그늘 #8f9499
      _fxShade.set("#8f9499").lerp(hemi.color, 0.12);
      if (scene.fog) { _fxLit.lerp(scene.fog.color, 0.12); _fxShade.lerp(scene.fog.color, 0.18); }
      U.uLit.value.copy(_fxLit); U.uShade.value.copy(_fxShade);
    }
  }
  // ───────── 연막 구름(12/16 BK 연막탄 → 12/17 사실감): 모든 구름을 그리기 1번 ─────────
  // 구름 하나 = 뭉게 판 여러 장: 땅에 낮고 넓게 깔린 층(40%) + 몸통(40%) + 위로 피어오르는 머리(20%). 판마다 무늬 칸·크기·돌림이 달라 동그란 덩이로 안 보임.
  // 천천히 돌고 오르내림(난류), 끝 무렵(8.5초~)엔 바깥 판부터 실처럼 갉히고 퍼지며 오름. 시야를 막는 동안(시뮬 smokeR 이 0 이 되는 12.8초까지) 속은 끝까지 짙게.
  // 화질이 낮으면 장 수만 줄이고 크게(가림 모양·짙기는 같게, 기기 공정)
  let smokeFx = null;
  function smokeInit() {
    if (smokeFx) return smokeFx;
    // 12/19 10차 3번: 약한 기기는 연막 판 수를 8장으로 줄이고 big 배율로 같은 가림 면적 유지(공정성 유지 + 과다 그리기 방지)
    const K = isLowDev() ? 8 : (MOBILE || LIGHT || KIDS || Q.lv >= 4 ? 12 : 36), SK = isLowDev() ? 2 : (K > 12 ? 6 : 4), N = (K + SK) * 16;
    const B = billboardBatch(N, !(MOBILE || LIGHT), 4);   // 다른 반투명(바닥 물건·빛기둥·불꽃)보다 뒤에 그려 연기 너머가 비치지 않게
    const h = (a, b) => { const v = Math.sin(a * 12.9898 + b * 78.233) * 43758.5453; return v - Math.floor(v); };
    // 연기 속 덮개(비평 2): 사진기가 시뮬 연기 공 안이면 화면 전체를 연기색으로(경계 1m 에서 서서히). 사진기에 붙은 판, 1인칭 총보다 뒤
    const cover = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), new THREE.MeshBasicMaterial({ color: 0xb8bcbf, transparent: true, opacity: 0, depthWrite: false, fog: false }));
    cover.position.set(0, 0, -0.9); cover.scale.set(9, 9, 1);   /* 1인칭 총(0.9m 안)은 덮개 위에 보임 */ cover.renderOrder = 9; cover.visible = false; cover.frustumCulled = false; camera.add(cover);
    smokeFx = { K, SK, N, B, mesh: B.mesh, geo: B.geo, h, cover, ov: 0, get n() { return B.n; }, set n(v) { B.n = v; } };
    return smokeFx;
  }
  // 연기 공(시뮬 smokeBlocks 와 같은 꼴: 가운데 땅 위 1.5m, 위아래 1.3배 납작) 안 깊이 → 덮개 짙기
  function smokeCover(F, list, SM, tEnd) {
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z; let ov = 0;
    for (const c of list) {
      const a = st.time - c.t0; if (a < 0 || a > SM.life) continue;
      const fin = a < tEnd ? 1 : Math.max(0, 1 - (a - tEnd) / (SM.life - tEnd));
      const r = SM.radius * 0.9 * Math.min(1, 0.25 + 0.75 * a / SM.grow) * (0.4 + 0.6 * fin);
      const d = Math.hypot(cx - c.x, (cy - c.y - 1.5) * 1.3, cz - c.z);
      ov = Math.max(ov, Math.max(0, Math.min(1, (r + 0.5 - d) / 1.0)) * fin * Math.min(1, a / 0.25));
    }
    F.ov = ov;
    const m = F.cover.material; m.opacity = ov * 0.93; F.cover.visible = ov > 0.003;
    if (F.cover.visible && _fxLit) m.color.copy(_fxShade).lerp(_fxLit, 0.62);
  }
  function updateSmoke(dt) {
    const list = st && st.smokes; if (!list || !list.length) { if (smokeFx) { if (smokeFx.B.n) batchFlush(smokeFx.B, 0); smokeFx.cover.visible = false; smokeFx.ov = 0; } return; }
    const F = smokeInit(), B = F.B, T = B.tmp, SM = S.SMOKE, K = F.K, h = F.h;
    const soft = !Q.noPost && post, big = (K <= 8 ? 1.45 : K <= 12 ? 1.3 : 1), pull = soft ? 0.5 : 0.96;   /* 12/19 폰(깊이 없음): 판을 카메라 쪽으로 더 당겨 건물 벽 일자 잘림 방지(화면 크기 유지) */
    const tEnd = SM.life - SM.fade * 0.6;   // 시뮬이 시야를 그만 막는 때(island-sim smokeR)
    fxLight(B.mat, st.time);
    smokeCover(F, list, SM, tEnd);
    const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, ovK = F.ov;
    const nCore = K <= 8 ? 4 : K <= 12 ? 6 : 7, nLow = K <= 8 ? 3 : K <= 12 ? 5 : Math.round((K - nCore) * 0.58);
    const WX = 0.3 * 0.89, WZ = 0.3 * 0.45;   // 바람 0.3m/s(위로 갈수록 더 밀림)
    const hasBlk = !soft && st && st.world && typeof S.blockedAt === "function";
    let n = 0;
    const put = (x, y, z, sz, tint, al, rot, ero, gy, asp, cell) => {
      const dc = Math.hypot(x - cx, y - cy, z - cz); if (ovK > 0) { al *= (1 - ovK * (1 - Math.max(0, Math.min(1, (dc - 2) / 1)))) * (1 - 0.75 * ovK * (1 - Math.max(0, Math.min(1, (dc - 3) / 5)))); if (al < 0.01) return; }   // 덮개가 켜지면 3m 안 판은 안 그림, 8m 안은 옅게(덮개 위 얼룩 방지)
      let pPull = pull;
      if (hasBlk && S.blockedAt(st.world, x, z, sz * 0.34)) { pPull = 1.15; al *= 0.9; }   // 벽에 닿는 외곽 카드만 카메라 쪽으로 조금 더 당기고 가장자리 완화(중앙 가림 유지)
      const o = n * 16;
      T[o] = x; T[o + 1] = y; T[o + 2] = z; T[o + 3] = sz;
      T[o + 4] = tint; T[o + 5] = tint; T[o + 6] = tint * 1.01; T[o + 7] = al;
      T[o + 8] = rot; T[o + 9] = 0; T[o + 10] = ero; T[o + 11] = 0;
      T[o + 12] = gy; T[o + 13] = asp; T[o + 14] = cell; T[o + 15] = pPull; n++;
    };
    for (const c of list) {
      const a = st.time - c.t0; if (a < 0 || a > SM.life) continue;
      // 처음 2초: 바닥에서 옆으로 먼저 퍼지고(가로 g) 높이는 늦게(hg)
      const g = 0.25 + 0.75 * (1 - Math.pow(1 - Math.min(1, a / (SM.grow * 0.8)), 2));
      const hg = 0.3 + 0.7 * (1 - Math.pow(1 - Math.min(1, a / 2.6), 2));
      const late = Math.max(0, Math.min(1, (a - 8.5) / (SM.life - 8.5)));
      const R = SM.radius * g * (1 + 0.16 * late);
      const fin = a < tEnd ? 1 : Math.max(0, 1 - (a - tEnd) / (SM.life - tEnd));
      const al = Math.min(1, a / 0.25) * fin;
      const id = c.id * 7.13, drift = Math.min(a, 9);
      for (let j = 0; j < K && n < B.N; j++) {
        const u = h(id, j), v = h(j, id), w = h(id + j, 3.1), z = h(j + 0.5, id + 1.7), core = j < nCore, lay = core ? 1 : j < nCore + nLow ? 0 : 2;
        const ang = u * 6.283 + a * (0.02 + v * 0.04) * (z < 0.5 ? -1 : 1);
        let rr, y, sz, asp = 0.92 + 0.2 * w, aa, tint, an = ang;
        /* 12/24 재채점: 옆으로 1.7배 늘린 판이 세로 줄 커튼·뾰족한 별 모양 → 거의 둥근 판만, 시뮬이 가리는 공(반지름 5.5m·높이 5m) 꼴로 고르게 놓음 */
        if (core) { rr = j ? R * 0.45 : 0; if (j) an = (j - 1 + u * 0.3) / (nCore - 1) * 6.283 + a * 0.03; y = (j ? 1.3 + 1.0 * w : 2.0) * hg; sz = R * (j ? 1.25 : 1.6); aa = 1; }   // 속: 구멍 없이 가림
        else if (lay === 0) { rr = R * (0.62 + 0.3 * Math.sqrt(v)); an = (j - nCore + u * 0.8) / nLow * 6.283 + a * (0.02 + v * 0.02); y = (0.7 + 1.2 * w) * Math.min(1, hg * 1.4); sz = R * (0.62 + 0.3 * w); aa = 0.85; }   // 둘레: 낮은 뭉게
        else { rr = R * (0.12 + 0.42 * v); an = (j - nCore - nLow + u * 0.8) / Math.max(1, K - nCore - nLow) * 6.283 - a * 0.03; y = (2.7 + 1.5 * w) * hg + a * 0.03; sz = R * (0.6 + 0.28 * w); aa = 0.85; }   // 머리
        tint = 0.76 + 0.26 * Math.min(1, y / 4);
        const outer = rr / Math.max(0.1, R);
        y += Math.sin(a * 0.45 + u * 6.283) * 0.12 + late * (0.2 + lay * 0.4);
        const tilt = drift * Math.max(0, y - 2) / 3;   /* 바람은 2m 위만 밀어 시뮬 가림 자리와 어긋나지 않게 */
        const tx = Math.sin(a * 0.31 + v * 9) * 0.3 + WX * tilt, tz = Math.cos(a * 0.27 + w * 7) * 0.3 + WZ * tilt;
        // 끝 무렵: 바깥 판부터 갉히고 옅어짐(화면에서 보이게) · 속은 12.8초까지 짙게
        const thin = late * Math.max(0, outer - 0.55) / 0.45;
        const ero = 0.18 + 0.06 * outer + late * 0.08 + thin * 0.45 * (lay === 2 ? 1.3 : 1) + (1 - fin) * 0.5;
        const px = Math.cos(an) * rr + tx, pz = Math.sin(an) * rr + tz, gd = S.heightAt(st.world, c.x + px, c.z + pz) - c.y, gl = Math.max(-1.6, Math.min(1.6, gd)) * (lay === 0 ? 0.8 : 0.35),  py = y - 2, pl = Math.hypot(px, py, pz) || 1, side = (px * _fxSun.x + py * _fxSun.y + pz * _fxSun.z) / pl;   /* 구름 전체로 해 쪽 밝게 */
        put(c.x + px, c.y + y + gl, c.z + pz, sz * big, tint * (0.88 + 0.18 * side + 0.08 * z), al * aa * (1 - 0.6 * thin), u * 6.283 + a * (v - 0.5) * 0.22, ero, c.y + Math.max(-2, Math.min(2, gd)), asp, Math.floor(z * 4));
      }
      // 깡통 자리 짙은 줄기: 계속 솟아올라 퍼지며 몸통에 섞임(뿜는 동안만)
      if (a < tEnd + 0.5) for (let j = 0; j < F.SK && n < B.N; j++) {
        const ph = (a * 0.32 + j / F.SK + h(id, j + 40)) % 1, yy = 0.2 + ph * 3.2;
        const tilt = drift * (yy / 4);
        put(c.x + WX * tilt + Math.sin(ph * 5 + j) * 0.25 * ph, c.y + yy, c.z + WZ * tilt + Math.cos(ph * 4 + j) * 0.25 * ph, (0.7 + 1.5 * ph) * (soft ? 1 : 1.1),
          0.8, Math.sin(Math.PI * Math.min(1, ph * 1.4)) * 0.85 * al, j * 1.7 + a * 0.4, 0.05 + 0.25 * ph, c.y, 1, j & 3);
      }
    }
    batchFlush(B, n);
  }
  // ───────── 콩알탄 터짐(12/13 → 12/17 사실감): 번쩍 → 불덩이(속이 하얗게 탐) → 검은 그을음 연기로 식으며 오름 + 흙 분수·먼지 고리(땅을 타고 퍼짐) + 불티 줄 + 돌 조각 + 땅 그을림(20초) + 낮게 남는 먼지 ─────────
  // 그리기 3번: 연기·불·먼지·불티·번쩍 = 판 묶음 하나(위 재질), 돌 조각 = 각진 다면체 하나, 땅 그을림 하나. 폰·낮은 화질은 장 수를 줄이고 크게
  let blast = null;
  function blastInit() {
    if (blast) return blast;
    const N = isLowDev() ? 48 : (MOBILE ? 110 : 200), geo = new THREE.IcosahedronGeometry(1, 0);   // 12/19 약한 기기 큰 전투 파티클 상한
    { const pa = geo.attributes.position;
      for (let i = 0; i < pa.count; i++) {
        const vx = pa.getX(i), vy = pa.getY(i), vz = pa.getZ(i);
        const n = 0.72 + 0.52 * (Math.abs(Math.sin(vx * 12.7 + vy * 31.1 + vz * 17.3)) % 1);
        pa.setXYZ(i, vx * n, vy * n * 0.82, vz * n);
      }
      geo.computeVertexNormals();
    }
    const col = new THREE.InstancedBufferAttribute(new Float32Array(N * 4), 4); col.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("iCol", col);
    const mat = new THREE.ShaderMaterial({
      uniforms: { uSun: { value: new THREE.Vector3(0.4, 0.8, 0.3).normalize() } }, transparent: true, depthWrite: false,
      vertexShader: "attribute vec4 iCol; varying vec4 vC; varying float vL; uniform vec3 uSun; void main(){ vC = iCol; vec3 n = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal); vL = 0.58 + 0.28 * max(dot(n, uSun), 0.0) + 0.08 * n.y; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "varying vec4 vC; varying float vL; void main(){ gl_FragColor = vec4(vC.rgb * vL, vC.a); }",
    });
    const mesh = new THREE.InstancedMesh(geo, mat, N); mesh.frustumCulled = false; mesh.count = 0; mesh.visible = false; mesh.renderOrder = 3;
    const P = []; for (let i = 0; i < N; i++) P.push({ life: 0, max: 1, x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, s0: 1, s1: 1, g: 0, drag: 0, k: 0, r: 0, rx: 0, ry: 0, cell: 0, spin: 0, gy: 0 });
    const bb = billboardBatch(N, !(MOBILE || LIGHT), 3);
    // 땅 그을림: 사각 한 장에 연기 무늬로 갉은 검은 얼룩 + 바깥으로 뻗은 줄무늬(터진 자국), 20초에 걸쳐 옅어짐
    const dg = new THREE.PlaneGeometry(2, 2); dg.rotateX(-Math.PI / 2);
    const dA = new THREE.InstancedBufferAttribute(new Float32Array(16 * 4), 4); dA.setUsage(THREE.DynamicDrawUsage); dg.setAttribute("iD", dA);
    const dmat = new THREE.ShaderMaterial({ uniforms: { uMap: { value: smokeTexs().atlas } }, transparent: true, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2,
      vertexShader: "attribute vec4 iD; varying vec4 vD; varying vec2 vP; void main(){ vD = iD; vP = position.xz; gl_Position = projectionMatrix * viewMatrix * modelMatrix * instanceMatrix * vec4(position, 1.0); }",
      fragmentShader: "uniform sampler2D uMap; varying vec4 vD; varying vec2 vP; void main(){ float r = length(vP); if (r > 1.0) discard; float ang = atan(vP.y, vP.x);" +
        " float cl = floor(mod(vD.z, 4.0)); vec4 t = texture2D(uMap, (clamp(vP * 0.5 + 0.5, 0.01, 0.99) + vec2(mod(cl, 2.0), floor(cl * 0.5))) * 0.5);" +
        " vec4 t2 = texture2D(uMap, (clamp(vP * 0.25 + 0.5, 0.01, 0.99) + vec2(mod(cl + 1.0, 2.0), floor(mod(cl + 1.0, 4.0) * 0.5))) * 0.5);" +
        " float rays = pow(abs(sin(ang * 5.0 + vD.z) * sin(ang * 8.0 - vD.z * 1.7)), 0.6) * smoothstep(1.0, 0.35, r) * 0.5;" +
        " float core = smoothstep(1.0, 0.4, r + (t.b - 0.5) * 0.4 - t2.a * 0.2);" +
        " float a = clamp(core * (0.75 + 0.45 * t.b) + rays * (0.4 + t2.b), 0.0, 1.0) * 0.92;" +
        " vec3 c = mix(vec3(0.035, 0.03, 0.028), vec3(0.16, 0.13, 0.1), smoothstep(0.15, 1.0, r + t.b * 0.3));" +
        " gl_FragColor = vec4(c, a * vD.y); }" });
    const decal = new THREE.InstancedMesh(dg, dmat, 16); decal.frustumCulled = false; decal.count = 0; decal.visible = false; decal.renderOrder = 2;
    const DL = []; for (let i = 0; i < 16; i++) DL.push({ life: 0, max: 1, kind: 0, x: 0, y: 0, z: 0, r0: 1, r1: 1, seed: 0, nx: 0, nz: 0 });
    scene.add(mesh, decal);
    blast = { N, mesh, col, P, pi: 0, bb, decal, dA, DL, di: 0, m: new THREE.Matrix4(), q: new THREE.Quaternion(), e: new THREE.Euler(), p: new THREE.Vector3(), sv: new THREE.Vector3(), up: new THREE.Vector3(0, 1, 0), n: new THREE.Vector3(), cr: new THREE.Vector3(), cu: new THREE.Vector3() };
    return blast;
  }
  function bPart(o) {
    const B = blast, p = B.P[B.pi++ % B.N];
    Object.assign(p, { r: 0, cc: null, cell: (Math.random() * 4) | 0, spin: (Math.random() - 0.5) * 0.8, rot: Math.random() * 6.283, gy: -1e4, asp: 1, fall: 0, heat: 0, delay: 0, cr: 0.5 }, o); p.max = p.life; p.rx = Math.random() * 6; p.ry = Math.random() * 6;
    return p;
  }
  // kind: 0 콩알탄, 1 차 부서짐(연기 많고 불 적게)
  function blastAt(x, y, z, kind = 0) {
    const B = blastInit(), lo = LIGHT || (Q && Q.lv >= 2) ? 0.55 : 1, R = Math.random, gy = S.heightAt(st.world, x, z), cnt = v => Math.max(1, Math.round(v * lo));
    const sandy = gy < 2.2, dc = sandy ? [0.78, 0.68, 0.5] : [0.4, 0.33, 0.24], big = (MOBILE ? 1.3 : 1) / Math.sqrt(lo);   // 폰은 시야가 넓어 작아 보임 → 1.3배, 장 수가 적으면 조금 크게(모양은 같게)
    const wx = 0.45, wz = 0.2;   // 바람에 살짝 흘러감
    // 번쩍(아주 잠깐, 더하기 빛)
    bPart({ k: 7, life: 0.07, x, y: y + 0.7, z, s0: 4, s1: 6.5, cell: 5, gy: gy - 5 });
    // 불덩이: 속이 하얗게 타다 주황·빨강으로 식고 → 검은 그을음 연기가 되어 오르며 퍼짐
    /* 4차(감독 1): 크기·자리·속도를 흩어 원판 하나로 안 보이게(큰 것 몇·작은 것 여럿, 위아래로 길게) */
    for (let i = 0, nf = cnt(kind ? 5 : 9); i < nf; i++) { const a = R() * 6.28, rr = 0.2 + R() * 0.9, sz = i < 2 ? 2.4 + R() * 0.8 : 1.1 + R() * 1.3, sp = 1.5 + R() * 3.5; bPart({ k: 1, life: 1.8 + R() * 1.2, x: x + Math.cos(a) * rr, y: y + 0.3 + R() * 1.3, z: z + Math.sin(a) * rr, vx: Math.cos(a) * sp, vy: 1.2 + R() * 3.5, vz: Math.sin(a) * sp, s0: 0.4 + R() * 0.4, s1: sz * big, g: 0, drag: 3.2, gy, heat: 0.66 + R() * 0.2, fire: kind ? 0.65 : 0.2 + R() * 0.14, cr: kind ? 0.3 + R() * 0.2 : 0.12 + R() * 0.1, asp: 0.8 + R() * 0.5 }); }
    // 연기 기둥: 진한 그을음색에서 회색으로 옅어지며 오르고 퍼짐, 4.5~7.5초
    for (let i = 0; i < cnt(kind ? 14 : 10); i++) { const a = R() * 6.28, rr = R() * 0.8, up = 1.5 + R() * 2.0; bPart({ k: 2, life: 4.5 + R() * 3, x: x + Math.cos(a) * rr, y: y + 0.5 + R() * 1.1, z: z + Math.sin(a) * rr, vx: Math.cos(a) * 0.7 + wx, vy: up, vz: Math.sin(a) * 0.7 + wz, s0: 1.1, s1: (3.4 + R() * 1.8) * big, g: 0, drag: 0.55, gy, cc: kind ? null : dc }); }
    // 흙 분수: 땅에서 위로 솟았다 떨어지는 흙 덩이 연기
    if (y - gy < 1.5) for (let i = 0; i < cnt(kind ? 7 : 13); i++) { const a = R() * 6.28, h = 1.2 + R() * 3.4; bPart({ k: 5, life: 1.1 + R() * 0.9, x: x + Math.cos(a) * 0.3, y: gy + 0.3, z: z + Math.sin(a) * 0.3, vx: Math.cos(a) * h, vy: 7 + R() * 7, vz: Math.sin(a) * h, s0: 0.35, s1: (1.3 + R() * 0.9) * big, asp: 0.6 + R() * 0.25, rot: (R() - 0.5) * 0.7, spin: (R() - 0.5) * 0.3, g: -11, drag: 0.7, gy, cc: [dc[0] * (0.42 + R() * 0.25), dc[1] * (0.4 + R() * 0.25), dc[2] * (0.38 + R() * 0.25)], fall: 1 });   /* 4차(감독 4): 검은 연기 속 밝은 동그라미 = 흙 분수 → 어둡게 */ }
    // 먼지 고리: 땅을 타고 빠르게 퍼졌다 멈추며 옅어짐(납작)
    for (let i = 0; i < cnt(12); i++) { const a = (i / cnt(12)) * 6.28 + R() * 0.4, sp = 7.5 + R() * 3.5; bPart({ k: 5, life: 1.6 + R() * 1.0, x: x + Math.cos(a) * 0.6, y: gy + 0.45, z: z + Math.sin(a) * 0.6, vx: Math.cos(a) * sp, vy: 0.4 + R() * 0.6, vz: Math.sin(a) * sp, s0: 0.7, s1: (2.6 + R() * 1.0) * big, g: 0, drag: 2.6, gy, cc: dc, asp: 1.5 }); }
    // 낮게 남는 먼지: 터진 자리 위에 옅게 몇 초 떠 있음
    for (let i = 0; i < cnt(5); i++) { const a = R() * 6.28, rr = 1 + R() * 2.5; bPart({ k: 6, life: 7 + R() * 3, x: x + Math.cos(a) * rr, y: gy + 0.6 + R() * 0.5, z: z + Math.sin(a) * rr, vx: Math.cos(a) * 0.5 + wx * 0.6, vy: 0.12, vz: Math.sin(a) * 0.5 + wz * 0.6, s0: 2.2, s1: (5 + R() * 1.5) * big, g: 0, drag: 0.4, gy, cc: dc, asp: 1.6 }); }
    // 불티 줄: 빠르게 튀어 나가며 떨어지는 짧은 빛줄(동그란 점 아님)
    for (let i = 0; i < cnt(kind ? 12 : 16); i++) { const a = R() * 6.28, b = R() * 0.8 + 0.15, sp = 13 + R() * 11; bPart({ k: 4, life: 0.12 + R() * 0.13, x, y: y + 0.45, z, vx: Math.cos(a) * sp * (1 - b * 0.6), vy: sp * b, vz: Math.sin(a) * sp * (1 - b * 0.6), s0: 0.07, s1: 0.04, g: -12, drag: 1.4, cell: 4 }); }
    // 돌·흙 조각: 위로 튀었다 떨어져 굴러 멈춤(각진 다면체)
    for (let i = 0; i < cnt(20); i++) { const a = R() * 6.28, sp = 3 + R() * 6; bPart({ k: 3, delay: 0.15, life: 1.6 + R() * 1.4, x, y: y + 0.2, z, vx: Math.cos(a) * sp, vy: 5 + R() * 8, vz: Math.sin(a) * sp, s0: 0.04 + R() * 0.09, s1: 0, g: -20, drag: 0.1, r: R() < 0.3 ? 1 : 0, cc: R() < 0.3 ? [0.2, 0.19, 0.18] : [dc[0] * 0.42, dc[1] * 0.42, dc[2] * 0.42] }); }   // 선형 색: 어두운 흙·돌(밝으면 눈송이처럼 보임) }
    // 땅: 그을림(20초, 차 25초)
    const dS = (kind, life, r0, r1) => { const d = B.DL[B.di++ % 16]; Object.assign(d, { kind, life, max: life, x, y: gy, z, r0, r1, seed: R() * 40 }); const e = 0.8, hx = S.heightAt(st.world, x + e, z) - S.heightAt(st.world, x - e, z), hz = S.heightAt(st.world, x, z + e) - S.heightAt(st.world, x, z - e); d.nx = -hx / (2 * e); d.nz = -hz / (2 * e); };
    if (y - gy < 1.5) dS(0, kind ? 25 : 20, 3.0, 3.3);
  }
  function updateBlast(dt) {
    const B = blast; if (!B) return;
    const T = B.bb.tmp; let top = 0, nb = 0;
    fxLight(B.bb.mat, st ? st.time : 0); B.mesh.material.uniforms.uSun.value.copy(_fxSun);
    camera.updateMatrixWorld(); const me = camera.matrixWorld.elements; B.cr.set(me[0], me[1], me[2]); B.cu.set(me[4], me[5], me[6]);
    for (let i = 0; i < B.N; i++) {
      const p = B.P[i]; let a = 0, s = 0;
      if (p.life > 0) {
        p.life -= dt; const k = 1 - Math.max(0, p.life) / p.max, age = p.max - Math.max(0, p.life), dr = Math.exp(-p.drag * dt);
        p.vx *= dr; p.vz *= dr; p.vy = p.vy * (p.k === 2 || p.k === 1 ? Math.exp(-0.35 * dt) : dr) + p.g * dt;
        if (p.k === 1 || p.k === 2) p.vy += (p.k === 1 ? 1.2 : 0.25) * dt;   // 뜨거운 연기는 떠오름
        p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt; p.rot += p.spin * dt;
        if (p.fall && p.vy < 0) { const gh = S.heightAt(st.world, p.x, p.z) + 0.3; if (p.y < gh) { p.y = gh; p.vy = 0; p.vx *= 0.5; p.vz *= 0.5; } }
        if (p.k === 3) { const gh = S.heightAt(st.world, p.x, p.z) + p.s0 * 0.6; if (p.y < gh) { p.y = gh; p.vy = Math.abs(p.vy) * 0.25; p.vx *= 0.45; p.vz *= 0.45; if (p.vy < 0.6) p.vy = 0; } p.rx += dt * 9 * Math.hypot(p.vx, p.vz) * 0.3; p.ry += dt * 7;
          s = age < p.delay || (p.x - camera.position.x) ** 2 + (p.y - camera.position.y) ** 2 + (p.z - camera.position.z) ** 2 < 4 ? 0 : p.s0; a = p.life < 0.3 ? p.life / 0.3 : 1;   /* 4차: 2m 안 조각은 안 그림(화면 가득 큰 다면체 방지) */ if (p.life <= 0) { a = 0; s = 0; }   // 불덩이 속 검은 점박이 방지: 0.08초 뒤 등장
          B.e.set(p.rx, p.ry, 0); B.q.setFromEuler(B.e); B.m.compose(B.p.set(p.x, p.y, p.z), B.q, B.sv.set(s, s * 0.48, s * 0.72)); B.mesh.setMatrixAt(top, B.m); const gl = Math.min(1, Math.max(0, 1 - (age - p.delay) / 0.22)) * 0.35; B.col.setXYZW(top, p.cc[0] + (0.45 - p.cc[0]) * gl, p.cc[1] + (0.24 - p.cc[1]) * gl, p.cc[2] + (0.12 - p.cc[2]) * gl, a); top++;   // 12/18 무광 흙·돌 파편(보석 광택 제거)
          continue;
        }
        if (p.life <= 0) continue;
        const o = nb * 16; let r = 1, g = 1, b = 1, heat = 0, ero = 0.05, add = 0, asp = p.asp || 1, rot = p.rot, cell = p.cell, pull = 0.3;
        if (p.k === 7) { s = p.s0 + (p.s1 - p.s0) * k; r = 1; g = 0.88; b = 0.68; a = 1 - k * k; add = 1; pull = 0; }
        else if (p.k === 1) {   // 불덩이 → 그을음
          s = p.s0 + (p.s1 - p.s0) * (1 - Math.pow(1 - Math.min(1, age / 0.45), 3)) + age * 0.35;
          heat = p.heat * Math.pow(Math.max(0, 1 - age / p.fire), 0.9) + Math.max(0, 1 - age / 0.06) * 0.55; /* 흰 속은 0.06초 안에 꺼짐 */ const sl = Math.min(1, age / 1.5); r = 0.09 + 0.21 * sl; g = 0.08 + 0.175 * sl; b = 0.07 + 0.14 * sl;
          a = Math.min(1, age / 0.03) * (age < 0.5 ? 1 : Math.pow(1 - (age - 0.5) / (p.max - 0.5), 1.3) * 0.92); ero = 0.04 + 0.14 * k;   /* 12/24: 갉기(칼로 오린 조각) 대신 투명도로 옅어짐 */
          cell += Math.min(0.95, Math.max(0, (age - (p.fire < 0.5 ? 0.05 : 0.15)) / p.cr) * 0.95);   /* 0.15초부터 잔무늬 따라 식음(셰이더) */
        } else if (p.k === 2) {
          s = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)); const l = 0.1 + 0.3 * Math.min(1, Math.max(0, age - 0.6) / 2.2); r = l * 1.02; g = l; b = l * 0.96; if (p.cc) { const q = 0.45; r += (p.cc[0] * 0.7 - r) * q; g += (p.cc[1] * 0.7 - g) * q; b += (p.cc[2] * 0.7 - b) * q; }   /* 콩알탄 연기는 흙먼지가 섞인 갈회색 */
            /* 4차: 불덩이가 식는 동안은 그을음색 그대로(밝은 반점·회색 점 없음) */
          a = Math.min(1, age / 0.35) * 0.88 * Math.pow(1 - k, 1.1); ero = 0.05 + 0.18 * k;
        } else if (p.k === 4) {   // 불티 줄: 화면에서 날아가는 쪽으로 늘임
          s = p.s0 + (p.s1 - p.s0) * k; const vr = p.vx * B.cr.x + p.vy * B.cr.y + p.vz * B.cr.z, vu = p.vx * B.cu.x + p.vy * B.cu.y + p.vz * B.cu.z;
          rot = Math.atan2(vu, vr); asp = Math.min(7, Math.max(2, Math.hypot(vr, vu) * 0.035 / s)); r = 1; g = 0.72 + 0.2 * (1 - k); b = 0.35 + 0.3 * (1 - k); a = 0.5 * (1 - k * k); /* 짧게·옅게(연기 앞 흰 세로줄 방지) */ pull = 0;
        } else if (p.k === 5) {
          s = p.s0 + (p.s1 - p.s0) * Math.sqrt(k); [r, g, b] = p.cc; pull = 0.1; a = (p.fall ? 0.85 : 0.7) * Math.pow(1 - k, 1.4) * Math.min(1, age / 0.05); ero = 0.08 + 0.2 * k;
        } else {   // k 6 낮게 남는 먼지
          s = p.s0 + (p.s1 - p.s0) * Math.sqrt(k); r = p.cc[0] * 0.9 + 0.06; g = p.cc[1] * 0.9 + 0.06; b = p.cc[2] * 0.9 + 0.07; a = 0.3 * Math.min(1, age / 0.8) * (1 - k); ero = 0.2 + 0.35 * k; pull = 0.1;
        }
        if (p.k !== 7 && p.k !== 4) s *= p.k === 1 ? 1.42 : 1.3;   // 12/24 무늬 가장자리를 넓게 스러지게 바꾼 만큼 판을 키움(눈에 보이는 크기는 같거나 조금 크게)
        T[o] = p.x; T[o + 1] = p.y; T[o + 2] = p.z; T[o + 3] = s;
        T[o + 4] = r; T[o + 5] = g; T[o + 6] = b; T[o + 7] = a;
        T[o + 8] = rot; T[o + 9] = heat; T[o + 10] = ero; T[o + 11] = add;
        T[o + 12] = p.gy; T[o + 13] = asp; T[o + 14] = cell; T[o + 15] = pull;
        nb++;
      }
    }
    B.mesh.count = top; B.mesh.visible = top > 0; upN(B.mesh.instanceMatrix, top); upN(B.col, top);
    batchFlush(B.bb, nb);
    let dtop = 0;
    for (let i = 0; i < 16; i++) {
      const d = B.DL[i]; let al = 0, rad = 0;
      if (d.life > 0) { d.life -= dt; const k = 1 - Math.max(0, d.life) / d.max; dtop = i + 1;
        rad = d.r0 + (d.r1 - d.r0) * Math.min(1, k * 8); al = Math.min(1, d.life / 6) * Math.min(1, (d.max - d.life) / 0.15); }
      B.n.set(d.nx, 1, d.nz).normalize(); B.q.setFromUnitVectors(B.up, B.n);
      B.m.compose(B.p.set(d.x, d.y + 0.05, d.z), B.q, B.sv.set(rad, 1, rad)); B.decal.setMatrixAt(i, B.m);
      B.dA.setXYZW(i, d.kind, Math.max(0, al), d.seed, 0);
    }
    B.decal.count = dtop; B.decal.visible = dtop > 0; upN(B.decal.instanceMatrix, dtop); upN(B.dA, dtop);
  }
  function tracer(ax, ay, az, bx, by, bz, col, fly) {
    const t = fx.tracers[fx.ti++ % fx.tracers.length];
    const len = Math.hypot(bx - ax, by - ay, bz - az);
    if (len < 1) return;
    // 총구 끝에서 출발하는 3~4m 짧은 빛줄(총알 자국)
    // 12/22 먼 적 찾기: 남이 쏜 총알(fly)은 총구 앞 3~4 m 토막이 아니라 10~16 m 빛줄이 맞은 곳까지 날아감 → 옆에서도 멀리서도 어디서 어디로 쏘는지 보임
    const L = fly ? Math.min(len, 10 + Math.random() * 6) : Math.min(len * 0.96, 9 + Math.random() * 5);   // 내 총알: 총구에서 바로 시작해 길게(꼬리는 스러짐)
    const k = fly ? Math.min(1, (0.4 + Math.random() * 0.8) / len) : Math.min(1, 0.05 / len);   // 총구 바로 앞 살짝 떨어져서
    t.m.position.set(ax + (bx - ax) * k, ay + (by - ay) * k, az + (bz - az) * k);
    t.m.lookAt(bx, by, bz);
    t.m.rotateY(Math.PI);
    // lookAt 은 +Z 를 목표로 → 기하가 -Z 로 뻗으므로 뒤집음
    t.m.scale.set(1, 1, L);
    t.m.material.color.set(col || "#ffd9a0");
    t.run = fly ? Math.max(0, len * (1 - k) - L - 1.2) : 0; t.T = fly && t.run > 0 ? Math.min(0.17, 0.06 + len / 600) : 0.08;
    t.m.material.opacity = 1; t.m.visible = true; t.life = t.T; t.fresh = true;
    t.ax = t.m.position.x; t.ay = t.m.position.y; t.az = t.m.position.z; t.L = L;
    t.dx = (bx - ax) / len; t.dy = (by - ay) / len; t.dz = (bz - az) / len;
    tracerFit(t, 0);
  }
  // 굵기를 화면에서 3px 로(카메라와의 거리에 맞춰), 꼬리(총구 쪽)부터 줄어듦
  function tracerFit(t, p) {
    const tail = t.run ? t.run * p : t.L * p, len = t.run ? t.L : Math.max(0.05, t.L * (1 - p));   // 날아가는 줄(run)은 길이 그대로 앞으로, 총구 토막은 꼬리부터 줄어듦
    t.m.position.set(t.ax + t.dx * tail, t.ay + t.dy * tail, t.az + t.dz * tail);
    t.m.scale.z = len;
    const mx = t.m.position.x + t.dx * len * 0.5, my = t.m.position.y + t.dy * len * 0.5, mz = t.m.position.z + t.dz * len * 0.5;
    let d = Math.max(0.3, Math.hypot(mx - camera.position.x, my - camera.position.y, mz - camera.position.z));
    if (!t.run) d = Math.sqrt(d * Math.max(0.3, t.m.position.distanceTo(camera.position)));   // 내 총알 토막: 가까운 끝이 굵은 흰 판이 되지 않게 가까운 끝 쪽으로 맞춤
    if (t.run) {   // 날아가는 줄: 굵기를 '카메라에 가장 가까운 끝' 기준으로(가운데 기준이면 나를 스치는 줄의 가까운 끝이 굵은 빛기둥이 됨)
      const cx = camera.position.x, cy = camera.position.y, cz = camera.position.z, px0 = t.m.position.x, py0 = t.m.position.y, pz0 = t.m.position.z;
      const u = Math.min(len, Math.max(0, (cx - px0) * t.dx + (cy - py0) * t.dy + (cz - pz0) * t.dz));
      d = Math.max(0.3, Math.hypot(px0 + t.dx * u - cx, py0 + t.dy * u - cy, pz0 + t.dz * u - cz));
      if (d < 9) { t.life = 0; t.m.visible = false; return; }   // 나를 향해 오는 줄은 9 m 앞에서 사라짐(머리 위를 지나는 줄이 화면 끝까지 뻗는 긴 선이 되지 않게)
    }
    const px = 2 * d * Math.tan(camera.fov * Math.PI / 360) / Math.max(200, VH);
    // 12/22 재채점 '60m 적이 안 보임': 내 쪽으로 오는 줄은 짧고 굵은 흰 덩이로 겹쳐 쏜 사람 몸통을 덮음 → 정면일수록 3px 를 1.4px 까지 가늘게
    let wpx = t.run ? 3 : MOBILE ? 1.2 : 1.5; if (t.run) { const vx = mx - camera.position.x, vy = my - camera.position.y, vz = mz - camera.position.z, c = Math.abs(vx * t.dx + vy * t.dy + vz * t.dz) / (Math.hypot(vx, vy, vz) || 1); wpx = 3 - 1.6 * Math.min(1, Math.max(0, (c - 0.93) / 0.06)); }
    const w = (wpx * px) / 0.006; t.m.scale.x = w; t.m.scale.y = w;
  }
  // 12/21 물 건너기: 걸음마다 발목에 흰 물보라(풀에서 빌려 씀, 새 물건 없음) — 물에선 느려지고 '철벅' 22m 로 들림을 눈으로도
  function wadeSplash(f) { const wy = st.world.tide ? st.world.sea : 0, a = f.yaw, ox = -Math.sin(a) * 0.35, oz = -Math.cos(a) * 0.35; puff(f.x + ox, wy + 0.04, f.z + oz, "#f2f9ff", 1, 0.45, 1.1); spark(f.x + ox, wy + 0.05, f.z + oz, "#e8f6ff", MOBILE ? 2 : 4, 2.2, 0.05, 0.4, -12); }
  function puff(x, y, z, col, n, size, up) {
    for (let i = 0; i < n; i++) {
      const p = fx.puffs[fx.pi++ % fx.puffs.length];
      p.s.position.set(x, y, z);
      p.s.material.color.set(col); p.s.material.opacity = 0.6; p.s.material.rotation = Math.random() * 6.283;
      p.v.set((Math.random() - 0.5) * 1.6, (up || 0.8) + Math.random() * 1.2, (Math.random() - 0.5) * 1.6);
      p.dg = 0; p.life = p.max = 0.5 + Math.random() * 0.5; p.s0 = size * 0.4; p.s1 = size * (1 + Math.random());
      p.g = -1.5; p.a = 1; p.s.visible = true;
    }
  }
  // 12/24 총알이 맞은 곳: 흰 얼룩 한 장 → 작고 옅은 먼지 여러 장이 튀어 나가며 번짐
  puff.hit = (x, y, z, col, k = 1) => {
    for (let i = 0, n = MOBILE ? 2 : 4; i < n; i++) {
      const p = fx.puffs[fx.pi++ % fx.puffs.length], q = i / n;
      p.s.position.set(x + (Math.random() - 0.5) * 0.06, y + (Math.random() - 0.5) * 0.06, z + (Math.random() - 0.5) * 0.06);
      p.s.material.color.set(col).multiplyScalar(0.8 + 0.3 * Math.random()); p.s.material.opacity = 0; p.s.material.rotation = Math.random() * 6.283;
      p.v.set((Math.random() - 0.5) * 1.5, 0.25 + Math.random() * 1.3 * (1 - q * 0.5), (Math.random() - 0.5) * 1.5);
      p.dg = 0; p.life = p.max = 0.32 + 0.5 * Math.random(); p.s0 = (0.08 + 0.05 * q) * k; p.s1 = (0.42 + 0.5 * Math.random()) * k; p.g = -1.2; p.a = 1.25; p.s.visible = true;
    }
  };
  // 12/22 탈것 흙먼지: 옅고 넓게 번지는 것 여러 장이 겹쳐 뿌옇게 이어짐(한 덩어리가 또렷하게 보이면 종이 조각 같음)
  puff.dust = (x, y, z, size) => {
    for (let i = 0; i < (MOBILE ? 1 : 2); i++) {
      const p = fx.puffs[fx.pi++ % fx.puffs.length];
      p.s.position.set(x + (Math.random() - 0.5) * 0.5, y + Math.random() * 0.15, z + (Math.random() - 0.5) * 0.5);
      p.s.material.color.set("#a8967a"); p.s.material.opacity = 0; p.s.material.rotation = Math.random() * 6.283;
      p.v.set((Math.random() - 0.5) * 0.9, 0.25 + Math.random() * 0.4, (Math.random() - 0.5) * 0.9);
      p.dg = 0; p.life = p.max = 0.7 + Math.random() * 0.5; p.s0 = size * 0.7; p.s1 = size * (1.9 + Math.random() * 0.7); p.g = -0.2; p.a = MOBILE ? 0.34 : 0.26; p.s.visible = true;
    }
  };
  const SPARK_CHIP = { "#d8c08a": 1, "#6f5a3a": 1, "#a8835a": 1, "#8f877a": 1, "#6f8a3a": 1, "#e8f6ff": 1, "#c9d3c0": 1, "#8d8468": 1 };   // 빛나지 않는 것: 흙·나무·돌·잎·물방울·천
  function spark(x, y, z, col, n, speed, size, life, grav = -6) {
    for (let i = 0; i < n; i++) {
      const p = fx.sparks[fx.si++ % fx.sparks.length];
      p.p.set(x, y, z); p.c.set(col); p.add = speed < 0.5 ? 2 : SPARK_CHIP[col] ? 0 : 1;
      const a = Math.random() * 6.28, b = Math.random() * 2 - 1, r = Math.sqrt(1 - b * b);
      p.v.set(Math.cos(a) * r * speed, b * speed * 0.6 + speed * 0.4, Math.sin(a) * r * speed);
      p.life = p.max = life * (0.6 + Math.random() * 0.6); p.size = size; p.g = grav;
    }
  }
  function ejectCasing() {
    if (!vm || !fx) return;
    const c = fx.casings[fx.ci++ % fx.casings.length];
    vm.updateMatrixWorld(true);
    const hg = HANDGUN[vmId], shell = vmId === "shotgun", sp = shell ? 0.75 : 1, I = fx.casings.inst, G = fx.casings.geos, gk = shell ? "shell" : hg || vmId === "smg" ? "pistol" : "rifle";   // 샷건 껍데기는 무거워 덜 튐
    c.m.position.set(0.03, 0.052, hg ? -0.01 : -0.12).applyMatrix4(vm.matrixWorld);
    if (I.geometry !== G[gk]) { I.geometry = G[gk]; I.material.metalness = shell ? 0.35 : 0.92; I.material.roughness = shell ? 0.5 : 0.34; }
    // 12/21 손맛 2차: 오른쪽·조금 뒤로 튀게(눈앞을 가로지르지 않게), 땅에 닿은 뒤 잠깐 남았다가 작아지며 사라짐
    const rt = (1.7 + Math.random() * 0.9) * sp, bk = 0.25 + Math.random() * 0.3;
    c.v.set(Math.cos(yaw) * rt + Math.sin(yaw) * bk, (1.7 + Math.random() * 0.8) * sp, -Math.sin(yaw) * rt + Math.cos(yaw) * bk);
    // 총열과 나란히 나와, 긴 축이 넘어가는 쪽으로 빙글빙글(축이 매번 조금 다름)
    c.m.quaternion.copy(camera.quaternion); c.ax.set((Math.random() - 0.5) * 0.7, 1, (Math.random() - 0.5) * 0.7).applyQuaternion(camera.quaternion).normalize(); c.w = -(shell ? 14 : 22) - Math.random() * 14;
    c.k = shell ? 0.62 : 1; c.m.scale.setScalar(c.k); c.col.setScalar(0.86 + Math.random() * 0.24);
    c.life = c.max = 1.5; c.landed = false; c.cyc = !!(S.WEAPONS[vmId] && S.WEAPONS[vmId].cycle);
  }
  const _liveN = new Set(); let casTinkT = 0;
  function updateFx(dt) {
    updateBlast(dt); updateWisp(dt);
    for (const t of fx.tracers) if (t.life > 0) { if (t.fresh) { t.fresh = false; continue; } t.life -= dt; if (t.life <= 0) { t.m.visible = false; continue; } const p = 1 - t.life / (t.T || 0.08); tracerFit(t, p); t.m.material.opacity = 0.75 + 0.25 * (1 - p); }
    for (const p of fx.puffs) if (p.life > 0) {
      p.life -= dt; const k = 1 - p.life / p.max;
      p.v.y += p.g * dt * 0.2; if (p.dg) p.v.multiplyScalar(Math.exp(-p.dg * dt)); p.s.position.addScaledVector(p.v, dt);
      const s = p.s0 + (p.s1 - p.s0) * (1 - (1 - k) * (1 - k)); p.s.scale.set(s, s, 1);
      p.s.material.opacity = 0.78 * (1 - k) * (p.a == null ? 1 : p.a);
      if (p.life <= 0) p.s.visible = false;
    }
    { const B = fx.sparks.batch, P = B.pos.array, C = B.col.array, V = B.vel.array; let n = 0;
      for (const p of fx.sparks) if (p.life > 0) {
        p.life -= dt; if (p.life <= 0) continue; const k = p.life / p.max;
        p.v.y += p.g * dt; p.p.addScaledVector(p.v, dt);
        const j = n * 4; P[j] = p.p.x; P[j + 1] = p.p.y; P[j + 2] = p.p.z; P[j + 3] = p.size * (0.4 + 0.6 * k);
        C[j] = p.c.r; C[j + 1] = p.c.g; C[j + 2] = p.c.b; C[j + 3] = p.add ? k : Math.min(1, k * 2.5); V[j] = p.v.x; V[j + 1] = p.v.y; V[j + 2] = p.v.z; V[j + 3] = p.add; n++;
      }
      B.geo.instanceCount = n; B.mesh.visible = n > 0;
      if (n) { B.pos.addUpdateRange(0, n * 4); B.col.addUpdateRange(0, n * 4); B.vel.addUpdateRange(0, n * 4); B.pos.needsUpdate = true; B.col.needsUpdate = true; B.vel.needsUpdate = true; }   // 산 것만 올림(three 가 올린 뒤 범위를 비움)
    }
    { const CI = fx.casings.inst; let n = 0;
      for (const c of fx.casings) if (c.life > 0) {
        c.life -= dt; if (c.life <= 0) continue;
        c.v.y -= 9.8 * dt; c.m.position.addScaledVector(c.v, dt);
        c.m.quaternion.premultiply(fx.casings.q.setFromAxisAngle(c.ax, c.w * dt));
        const gy = S.heightAt(st.world, c.m.position.x, c.m.position.z);
        if (c.m.position.y < gy + 0.01) { c.m.position.y = gy + 0.01; c.v.multiplyScalar(0.3); c.v.y = Math.abs(c.v.y) * 0.4; c.w *= 0.45;
          if (!c.landed) { c.landed = true; const A = AUD(), now = performance.now(); if (!c.cyc && A && A.casing && now - casTinkT > 90 && c.m.position.distanceToSquared(camera.position) < 36) { casTinkT = now; A.casing("brass", 0); } } }
        if (c.life < 0.3) { const q = c.life / 0.3; c.m.scale.setScalar(q * (c.k || 1)); }   // 끝 0.3초: 작아지며 사라짐
        c.m.updateMatrix(); CI.setMatrixAt(n, c.m.matrix); CI.setColorAt(n, c.col); n++;
      }
      CI.count = n; CI.visible = n > 0; upN(CI.instanceMatrix, n); upN(CI.instanceColor, n);
    }
    if (fx.flashT > 0) { if (fx.flashFresh) fx.flashFresh = false; else { fx.flashT -= dt; if (fx.flashT <= 0) { fx.flashLight.intensity = 0; GN_FLASH.value = 0; } } }
    // 콩알탄·연막탄(날아가는 것): 새 모델, 구르며 돎
    const live = _liveN; live.clear();
    for (const g of st.grenades) {
      live.add(g.id);
      let m = fx.grenades.get(g.id);
      if (!m) { m = nadeModel(g.kind, 2.1, true, cosOf[g.by] && cosOf[g.by].nade); m.rotation.set(Math.random() * 6, Math.random() * 6, 0); scene.add(m); fx.grenades.set(g.id, m); }
      m.position.set(g.x, g.y + 0.02, g.z); m.rotation.x += dt * 8; m.rotation.z += dt * 3;
    }
    for (const [id, m] of fx.grenades) if (!live.has(id)) { scene.remove(m); fx.grenades.delete(id); }
    updateSmoke(dt); arrowsStep(dt); blindTick(dt);
  }

  // ───────── 입력 ─────────
  let eDownAt = 0;   // 12/18 E 누른 시각(짧게=줍기, 길게=기울이기)
  function setupInput() {
    addEventListener("keydown", e => {
      if (keyCap(e)) return;
      const code = kc(e.code);
      if ((code === "Space" || code === "Enter") && !started && assetsReady && !$("start").classList.contains("hidden")) { e.preventDefault(); startPlay(); return; }
      if (code === "Enter" && resultShown && !$("result").classList.contains("hidden")) { e.preventDefault(); if (!(st && st._daily)) $("btn-again").click(); return; }   // 오늘의 섬 결과: Enter 로 남은 도전을 실수로 쓰지 않게
      if (e.repeat) return;
      if ((code === "ArrowRight" || code === "KeyD" || code === "ArrowLeft" || code === "KeyA") && specStep(code === "ArrowRight" || code === "KeyD" ? 1 : -1)) return;
      keys[code] = true;
      if (code === "KeyE") { usePress = true; eDownAt = performance.now(); }
      if (code === "Space") jumpPress = true;
      if (code === "KeyR") reloadReq = true;
      if (code === "KeyT" && inMatch) rangeGo();
      if (code === "Digit1") { slotReq = 0; fragHeld = false; }
      if (code === "Digit2") { slotReq = 1; fragHeld = false; }
      if (code === "KeyV") { driveTP = !driveTP; drvYawPrev = null; }
      if (code === "KeyF") { fpsShow = !fpsShow; try { localStorage.setItem("isleFps", fpsShow ? "1" : "0"); } catch (e) {} const el = $("fps-show"); if (el) el.classList.toggle("hidden", !fpsShow); }
      if (code === "Digit3" || code === "KeyG") fragAimStart();   // 누르는 동안 궤적, 떼면 던짐
      if (code === "Digit4") fragAimStart(null, "smoke");   // 12/16 BK: 4번 = 연막탄(같은 방식)
      if (code === "Digit5") fragAimStart(null, "flash");   // 12/26 섬광탄(주웠을 때만)
      if (code === "KeyH") healReq = true;   // 12/16 BK: 4번은 나중 '기타 무기' 칸(붕대는 H)
      if (code === "KeyM") setMapBig(!mapBig);
      if (code === "Escape") { const pn = $("sens-panel"), open = pn && !pn.classList.contains("hidden"); if (mapBig) setMapBig(false); else if (open) sensPanel(false); else if (inMatch && !resultShown && !document.pointerLockElement) sensPanel(true); }   // 마우스를 푸는 첫 Esc 는 브라우저가 가져감 → 한 번 더 누르면 설정
      if (mapBig && (code === "Equal" || code === "NumpadAdd")) { mapZoom = Math.min(4, +(mapZoom * 1.25).toFixed(2)); mapT = 0; }
      if (mapBig && (code === "Minus" || code === "NumpadSubtract")) { mapZoom = Math.max(1, +(mapZoom / 1.25).toFixed(2)); mapT = 0; }
      if (code === "KeyC" || code === "ControlLeft") crouchToggle = !crouchToggle;
    });
    addEventListener("blur", clearKeys);
    if (MOBILE) matchMedia("(orientation: portrait)").addEventListener?.("change", e => { if (e.matches) { touch.fire = touch.gas = touch.brake = false; touch.mx = touch.mz = 0; touch.moveId = touch.lookId = null; if (fragAim) fragAimEnd(false); } });   // 12/24: 세로로 돌리면 누르던 쏘기·이동을 놓음
    // 12/19 BK: 둘째 판에 마우스 잠금이 풀린 채 쏘다 부모 ✕를 눌러 나가짐 → 경기 중 잠금이 풀리면 바로 알림, 잠금 실패는 콘솔에 남김
    document.addEventListener("pointerlockchange", () => { if (!document.pointerLockElement) clearKeys(); else wasLocked = true; if (!MOBILE && inMatch && !document.pointerLockElement && !document.body.classList.contains("result") && !canPause()) showNotice("마우스가 풀렸어요 · 화면을 클릭하면 다시 조준해요", 2.6); });
    document.addEventListener("pointerlockerror", () => { console.warn("[Eightsome] pointer lock request failed"); if (!MOBILE && inMatch) showNotice("화면을 한 번 더 클릭해 주세요 (마우스 잠금)", 2.2); });
    document.addEventListener("visibilitychange", () => { if (document.hidden) { clearKeys(); if (inMatch && !resultShown) pfSend("q"); } });
    addEventListener("keyup", e => { const code = kc(e.code); if (!code) return; keys[code] = false; if ((code === "Digit3" || code === "KeyG" || code === "Digit4" || code === "Digit5") && fragAim && fragAim.key === code) fragAimEnd(true); });
    const cv = $("c");
    addEventListener("mousedown", e => { if (!holdOn || MOBILE || !canPause() || document.pointerLockElement || QS.get("autostart") === "1" || (e.target.closest && e.target.closest("#sens-panel, #tap-go, button"))) return; e.preventDefault(); e.stopPropagation(); requestLock(); }, true);   // 멈춤 안내가 떠 있으면 작은 지도 위든 어디든 눌러서 이어 감
    cv.addEventListener("mousedown", e => {
      if (!inMatch) return;
      if (document.pointerLockElement !== cv && QS.get("autostart") !== "1") { requestLock(); return; }
      if ((e.button === 0 || e.button === 2) && specStep(e.button ? -1 : 1)) return;
      if (e.button === 0) { if (fragHeld) { if (!fragAim) fragAimStart("mouse", fragHeld); return; } mouseDown = true; firePress = true; }   // firePress: 그림 한 장보다 짧은 클릭도 한 발은 나가게(느린 기기 공정, 12/13)
      if (e.button === 2) { if (fragAim) { fragAimEnd(false); return; } rmb = true; }   // 던지기 겨누는 중 오른쪽 클릭 = 취소
    });
    addEventListener("mouseup", e => { if (e.button === 0) { mouseDown = false; if (fragAim && fragAim.mouse) { fragAimEnd(true); fragHeld = false; } } if (e.button === 2) rmb = false; });
    addEventListener("contextmenu", e => e.preventDefault());
    addEventListener("mousemove", e => {
      if (document.pointerLockElement !== cv || !inMatch) return;
      const sens = 0.0022 * SENS.ms * (adsAmt > 0.5 ? (vmId === "sniper" ? 0.3 : 0.95 / adsZoom()) * SENS.ad : 1);
      yaw -= e.movementX * sens; pitch -= e.movementY * sens * (SENS.inv ? -1 : 1);
      if (e.movementX || e.movementY) lookT = performance.now();   // 운전 중 둘러보기: 손을 놓으면 앞으로 돌아옴
      pitch = Math.max(-1.45, Math.min(1.45, pitch));
    });
    addEventListener("wheel", e => {
      if (mapBig && started) {
        e.preventDefault();
        mapZoom = Math.max(1, Math.min(4, +(mapZoom * (e.deltaY < 0 ? 1.22 : 1 / 1.22)).toFixed(2)));
        mapT = 0;
        return;
      }
      if (!inMatch || !player || fragAim) return;
      const now = performance.now(); if (now - wheelT < 150) return; wheelT = now;   // 터치패드 한 번 굴림에 여러 번 오는 것 막기
      // 차례: 주무기(1) → 보조무기(2) → 수류탄 → 다시 주무기. 빈 칸·수류탄 0개는 건너뜀. 아래로 굴리면 앞으로, 위로 굴리면 뒤로
      const drv = player.veh >= 0 && player.seat === 0;
      const opts = []; if (player.slots[0]) opts.push(0); if (player.slots[1]) opts.push(1); if (player.frags > 0 && !drv) opts.push(2); if (player.smokes > 0 && !drv) opts.push(3); if (player.flashes > 0 && !drv) opts.push(4);   // 12/16: 연막탄(4번)도 차례에
      if (opts.length < 1) return;
      const curI = Math.max(0, opts.indexOf(fragHeld === "flash" ? 4 : fragHeld === "smoke" ? 3 : fragHeld ? 2 : player.cur)), next = opts[(curI + (e.deltaY < 0 ? -1 : 1) + opts.length) % opts.length];
      if (next >= 2) { const k = next === 4 ? "flash" : next === 3 ? "smoke" : "frag"; if (fragHeld !== k) { fragHeld = k; mouseDown = false; bowOff = true; centerMsg(`${NADE_NAME[k]}<small>왼쪽 클릭 누르고 겨눔 · 떼면 던짐 · 오른쪽 클릭 취소</small>`, 1.4, "hint", 1); } }
      else { fragHeld = false; slotReq = next; }
    }, { passive: false });
    { const mm = $("minimap");
      let pinchD0 = 0, pinchZ0 = 1, pinchAt = 0;
      let tapAt = 0, tap0 = 0, tapN = 0;
      mm.addEventListener("click", () => { if (performance.now() - pinchAt < 350 || performance.now() - tapAt < 600) return; setMapBig(!mapBig); });
      mm.addEventListener("touchstart", e => {
        if (e.touches.length === 1) { tap0 = performance.now(); tapN = 1; } else tapN = 2;   // 12/21: 폰은 화면 터치 처리 때문에 click 이 안 올 때가 있음 → 짧은 한 손가락 탭으로 직접 열고 닫음
        if (mapBig && e.touches.length === 2) {
          e.preventDefault(); e.stopPropagation();
          pinchD0 = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY) || 1;
          pinchZ0 = mapZoom; pinchAt = performance.now();
        }
      }, { passive: false });
      mm.addEventListener("touchmove", e => {
        if (mapBig && e.touches.length === 2 && pinchD0 > 0) {
          e.preventDefault(); e.stopPropagation();
          const d = Math.hypot(e.touches[0].clientX - e.touches[1].clientX, e.touches[0].clientY - e.touches[1].clientY);
          mapZoom = Math.max(1, Math.min(4, +(pinchZ0 * (d / pinchD0)).toFixed(2)));
          pinchAt = performance.now(); mapT = 0;
        }
      }, { passive: false });
      mm.addEventListener("touchend", e => {
        if (e.touches.length < 2) pinchD0 = 0;
        if (tapN === 1 && e.touches.length === 0 && performance.now() - tap0 < 350 && performance.now() - pinchAt > 350) { e.stopPropagation(); tapAt = performance.now(); setMapBig(!mapBig); }
        if (e.touches.length === 0) tapN = 0;
      });
      // 12/22 폰: 큰 지도 바깥 아무 데나 누르면 닫힘(닫는 법이 안 보인다는 지적). 오른쪽 위 ✕ 는 보이기만 하는 표시
      const mx = document.createElement("div"); mx.id = "map-x"; mx.textContent = "✕"; mx.setAttribute("aria-hidden", "true"); document.body.appendChild(mx);
      addEventListener("touchend", e => {
        if (!mapBig || e.target === mm || e.touches.length > 0) return;
        const now = performance.now(); if (now - tapAt < 400 || now - pinchAt < 350) return;
        if (e.cancelable) e.preventDefault(); e.stopPropagation(); tapAt = now; setMapBig(false);
      }, { capture: true, passive: false });
    }
    $("sens-open").addEventListener("click", e => { e.stopPropagation(); const pn = $("sens-panel"); sensPanel(!pn || pn.classList.contains("hidden")); });
    if (TOUCH) setupTouch();
  }
  const touch = { mx: 0, mz: 0, moveId: null, lookId: null, lx: 0, ly: 0, fire: false, ads: false, crouch: false, lean: 0, lookAt: 0, gas: false, brake: false };
  function setupTouch() {
    const base = $("t-stick-base"), knob = $("t-stick"), mv = $("t-move"), lk = $("t-look");
    let ox = 0, oy = 0;
    mv.addEventListener("touchstart", e => {
      e.preventDefault();
      const t = e.changedTouches[0]; touch.moveId = t.identifier;
      ox = t.clientX; oy = t.clientY;
      base.style.left = ox + "px"; base.style.top = oy + "px"; base.style.bottom = "auto"; base.style.margin = "-60px 0 0 -60px";
    }, { passive: false });
    const moveH = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === touch.moveId) {
          let dx = t.clientX - ox, dy = t.clientY - oy; const l = Math.hypot(dx, dy), m = 50;
          if (l > m) { dx = dx / l * m; dy = dy / l * m; }
          knob.style.transform = `translate(${dx}px,${dy}px)`;
          touch.mx = dx / m; touch.mz = dy / m;
          touch.sprint = l > 58;
          base.classList.toggle("quiet", l > 6 && l <= m * 0.55);   // 안쪽 고리 안 = 조용히 걷기(발소리 없음)
        } else if (t.identifier === touch.lookId) {
          const dx = t.clientX - touch.lx, dy = t.clientY - touch.ly;
          touch.lx = t.clientX; touch.ly = t.clientY;
          const sens = 0.0062 * SENS.ts * (adsAmt > 0.5 ? (vmId === "sniper" ? 0.18 : 0.85 / adsZoom()) * SENS.ad : 1);   // 12/25 저격: 화면에서 움직이는 빠르기를 다른 총 조준과 맞춤(전 0.3 = 1.7배 빨랐음)
          yaw -= dx * sens; pitch = Math.max(-1.45, Math.min(1.45, pitch - dy * sens * (SENS.inv ? -1 : 1)));
          touch.lookAt = lookT = performance.now();
        }
      }
    };
    const endH = e => {
      for (const t of e.changedTouches) {
        if (t.identifier === touch.moveId) { touch.moveId = null; touch.mx = touch.mz = 0; touch.sprint = false; knob.style.transform = ""; base.classList.remove("quiet"); base.style.left = "70px"; base.style.top = "auto"; base.style.bottom = "50px"; }
        if (t.identifier === touch.lookId) touch.lookId = null;
      }
    };
    lk.addEventListener("touchstart", e => { e.preventDefault(); const t = e.changedTouches[0];
      { const r = $("minimap").getBoundingClientRect(); if (started && t.clientX >= r.left && t.clientX <= r.right && t.clientY >= r.top && t.clientY <= r.bottom) { mapTapAt = performance.now(); return; } }   // 12/21: 폰은 보기 판이 작은 지도를 덮음 → 지도 자리 짧은 탭 = 큰 지도
      touch.lookId = t.identifier; touch.lx = t.clientX; touch.ly = t.clientY; }, { passive: false });
    lk.addEventListener("touchend", e => { if (mapTapAt && performance.now() - mapTapAt < 400) { const t = e.changedTouches[0], r = $("minimap").getBoundingClientRect(); if (t.clientX >= r.left - 8 && t.clientX <= r.right + 8 && t.clientY >= r.top - 8 && t.clientY <= r.bottom + 8) setMapBig(true); } mapTapAt = 0; });
    addEventListener("touchmove", e => { moveH(e); }, { passive: false });
    addEventListener("touchend", endH); addEventListener("touchcancel", endH);
    // 쏘기 버튼은 누른 채 끌면 보기도 됨
    for (const id of ["tb-fire", "tb-fire2"]) {
      const b = $(id);
      b.addEventListener("touchstart", e => { e.preventDefault(); touch.fire = true; firePress = true; const t = e.changedTouches[0]; if (touch.lookId == null) { touch.lookId = t.identifier; touch.lx = t.clientX; touch.ly = t.clientY; } b.classList.add("on"); }, { passive: false });
      const up = (e, off) => { b.classList.remove("on"); touch.fire = Array.prototype.some.call(e.touches || [], t => t.target && (t.target.closest ? t.target.closest("#tb-fire, #tb-fire2") : null)); if (off && !touch.fire) bowOff = true; };
      b.addEventListener("touchend", e => up(e, false)); b.addEventListener("touchcancel", e => up(e, true));   // 전화·알림이 끼어들면 쏘기를 풀고 활은 물림
    }
    const tap = (id, fn) => $(id).addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); fn($(id)); }, { passive: false });
    tap("tb-ads", b => { touch.ads = !touch.ads; b.classList.toggle("on", touch.ads); });
    tap("tb-jump", () => { jumpPress = true; touch.brake = true; });
    { const jb = $("tb-jump"), off = () => { touch.brake = false; }; jb.addEventListener("touchend", off); jb.addEventListener("touchcancel", off); }
    { let gb = $("tb-gas"); if (!gb) { gb = document.createElement("button"); gb.className = "tb"; gb.id = "tb-gas"; gb.textContent = "가속"; $("tb-jump").parentNode.appendChild(gb); }   // 운전할 때만 보임(island.css)
      gb.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); touch.gas = true; gb.classList.add("on"); }, { passive: false });
      const off = () => { touch.gas = false; gb.classList.remove("on"); }; gb.addEventListener("touchend", off); gb.addEventListener("touchcancel", off); }
    tap("tb-crouch", b => { crouchToggle = !crouchToggle; b.classList.toggle("on", crouchToggle); });
    tap("tb-reload", () => { reloadReq = true; });
    tap("tb-use", () => { usePress = true; });
    const rv = $("tb-revive");
    if (rv) { rv.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); touch.revive = true; rv.classList.add("on"); }, { passive: false }); const off = () => { touch.revive = false; rv.classList.remove("on"); }; rv.addEventListener("touchend", off); rv.addEventListener("touchcancel", off); }
    tap("tb-heal", () => { healReq = true; });
    { const fb = $("tb-frag"), fx = $("tb-fragx");   // 누르고 있는 동안 궤적(다른 손가락으로 위아래 끌어 거리), 떼면 던짐. 손가락을 '취소'로 옮겨 떼거나 '취소'를 누르면 안 던짐
      fb.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); const t = e.changedTouches[0]; fragAimStart(t.identifier); }, { passive: false });
      const up = e => { for (const t of e.changedTouches) if (fragAim && fragAim.tid === t.identifier) { const el = document.elementFromPoint(t.clientX, t.clientY); fragAimEnd(!(el && (el === fx || fx.contains(el)))); } };
      fb.addEventListener("touchend", up); fb.addEventListener("touchcancel", e => { if (fragAim) fragAimEnd(false); });
      if (fx) fx.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); if (fragAim) fragAimEnd(false); }, { passive: false });
      // 연막탄(12/16)·섬광탄(12/26): 던지기와 같은 방식(가진 동안만 보임). 12/27 BK '휴대폰에서 섬광이 안던져 진다': 섬광 단추에 손을 뗐을 때 처리가 빠져 겨눈 채로 굳었음 → 셋을 같은 길로
      for (const k of ["smoke", "flash"]) {
        const b = $("tb-" + k); if (!b) continue;
        b.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); fragAimStart(e.changedTouches[0].identifier, k); }, { passive: false });
        b.addEventListener("touchend", up); b.addEventListener("touchcancel", e => { if (fragAim) fragAimEnd(false); });
      } }
    tap("tb-swap", () => { if (player) slotReq = 1 - Math.max(0, player.cur); });
    const ll = $("tb-lean-l"), lr = $("tb-lean-r");
    if (ll && lr) {
      const setL = dir => { touch.lean = touch.lean === dir ? 0 : dir; ll.classList.toggle("on", touch.lean === -1); lr.classList.toggle("on", touch.lean === 1); };
      ll.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); setL(-1); }, { passive: false });
      lr.addEventListener("touchstart", e => { e.preventDefault(); e.stopPropagation(); setL(1); }, { passive: false });
    }
  }
  // ───────── 콩알탄 겨누기(12/13 BK '누르고 거리를 정하고 던지는 방식') ─────────
  // 누르는 동안: 날아갈 길(점)과 터질 자리(고리 + 터지는 범위)를 보여 줌. 거리는 위아래로 보는 각도(위로 볼수록 멀리, 약 45°에서 가장 멀리 ≈ 23m).
  // 떼면 그 길대로 던짐(시뮬레이션이 같은 계산 fragPath 로 던짐). PC: G·3 누름/뗌, 오른쪽 클릭 취소. 폰: '던지기' 누름/뗌, '취소'.
  function fragAimStart(tid, k = "frag") {
    if (fragAim) return;
    if (!player || !player.alive || player.downed || !inMatch || nadeN(k) <= 0 || (player.veh >= 0 && player.seat === 0)) { if (player && nadeN(k) <= 0 && inMatch) if (k !== "flash" || !MOBILE) showBanner(k === "flash" ? "섬광탄 없음" : k === "smoke" ? "연막탄 없음" : "콩알탄 없음", "", 0.9, "", 1); return; }
    fragAim = tid == null ? { key: k === "flash" ? "Digit5" : k === "smoke" ? "Digit4" : (keys.KeyG ? "KeyG" : "Digit3") } : tid === "mouse" ? { mouse: true } : { tid }; fragAim.k = k; fragAim.t0 = performance.now(); fragAim.ckN = -1;
    document.body.classList.add("fragaim"); document.body.classList.toggle("smokeaim", k === "smoke"); document.body.classList.toggle("flashaim", k === "flash"); document.body.classList.toggle("flashhas", nadeN("flash") > 0); SFX.pin();
  }
  function fragAimEnd(doThrow) {
    if (!fragAim) return;
    const k = fragAim.k, ck = cookNow(); fragAim = null; document.body.classList.remove("fragaim", "smokeaim", "flashaim", "cooking");
    if (doThrow && player && player.alive && nadeN(k) > 0) { if (k === "smoke") smokeReq = true; else if (k === "flash") flashReq = true; else { fragReq = true; fragCook = ck; } }
  }
  // 12/21 콩알탄 익히기: 겨누고 1초 지나면 핀이 '팅' 뽑히고(그 뒤로 0.4초마다 째깍) 쥔 만큼 던진 뒤 터질 때까지가 짧아짐(최대 1.6초, 손에서 터지지는 않음)
  const COOK_GRACE = 1.0; let fragCook = 0;
  function cookNow() {
    if (!fragAim || fragAim.k !== "frag") return 0;
    const c = (performance.now() - fragAim.t0) / 1000 - COOK_GRACE;
    return c > 0 ? Math.min(S.COOK_MAX || 1.6, Math.round(c * 20) / 20) : 0;
  }
  let fragVis = null; const _fpath = [];
  // 12/17: 던지기 조준 표시를 시작 화면 미리 번역 때 만들어 둠(첫 조준 때 셰이더 3~4개가 새로 번역돼 잠깐 끊기던 것)
  function makeFragVis() {
    if (fragVis || !scene) return;
    const dotG = new THREE.SphereGeometry(1, 6, 4), dotM = new THREE.MeshBasicMaterial({ color: "#fff0b0", transparent: true, opacity: 0.95, depthWrite: false, depthTest: false, fog: false });   // 벽 너머로도 보이게(넘겨 던질 때)
    const dots = new THREE.InstancedMesh(dotG, dotM, 80); dots.frustumCulled = false; dots.renderOrder = 5;
    const ringG = new THREE.RingGeometry(0.82, 1, 40); ringG.rotateX(-Math.PI / 2);
    const ring = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: "#ffe27a", transparent: true, opacity: 1, depthWrite: false, depthTest: false, side: THREE.DoubleSide, fog: false }));
    const blast = new THREE.Mesh(ringG, new THREE.MeshBasicMaterial({ color: "#ff7a5c", transparent: true, opacity: 0.7, depthWrite: false, side: THREE.DoubleSide, fog: false }));
    const discG = new THREE.CircleGeometry(1, 32); discG.rotateX(-Math.PI / 2);
    const disc = new THREE.Mesh(discG, new THREE.MeshBasicMaterial({ color: "#ff6a4a", transparent: true, opacity: 0.2, depthWrite: false, side: THREE.DoubleSide, fog: false }));   // 터지는 범위(엷게 칠함)
    ring.renderOrder = blast.renderOrder = disc.renderOrder = 5;
    fragVis = { dots, ring, blast, disc, up: new THREE.Vector3(0, 1, 0), m: new THREE.Matrix4(), q: new THREE.Quaternion(), p: new THREE.Vector3(), s: new THREE.Vector3(), probe: { x: 0, y: 0, z: 0, vx: 0, vz: 0, yaw: 0, pitch: 0, veh: -1, crouch: false, downed: false } };
    dots.visible = ring.visible = blast.visible = disc.visible = false;
    scene.add(dots, ring, blast, disc);
  }
  function updateFragAim() {
    const on = !!(fragAim && player && player.alive && !player.downed && nadeN(fragAim.k) > 0 && !(player.veh >= 0 && player.seat === 0));
    if (fragAim && !on) fragAimEnd(false);
    if (!fragVis) { if (!on) return; makeFragVis(); }
    const V = fragVis; V.dots.visible = V.ring.visible = V.blast.visible = V.disc.visible = on;
    const fl = on && fragAim.k === "flash", sm = on && fragAim.k === "smoke" || fl, SP = fl ? S.FLASH : S.SMOKE;
    if (on && V.k !== fragAim.k) { V.k = fragAim.k; V.blast.material.color.set(fl ? "#fff4c8" : sm ? "#d8dee6" : "#ff7a5c"); V.disc.material.color.set(fl ? "#fff0b8" : sm ? "#c8d0da" : "#ff6a4a"); }   // 연막탄: 퍼질 범위를 회색으로
    const lab = $("fragaim"); if (lab) lab.classList.toggle("hidden", !on);
    if (!on) return;
    const pr = V.probe; pr.x = player.x; pr.y = player.y; pr.z = player.z; pr.vx = player.vx; pr.vz = player.vz; pr.veh = player.veh; pr.crouch = player.crouch; pr.downed = false; pr.sprint = player.sprint;
    pr.yaw = yaw + yawKick; pr.pitch = Math.max(-1.45, Math.min(1.45, pitch + pitchKick));
    // 12/21 세밀함: 달리며(도움닫기) 겨누면 궤적이 주황 · 익히는 중이면 남은 시간만큼 짧은 궤적(공중에서 터질 수도)
    const ck = sm ? 0 : cookNow(), run = !!(player.sprint && player.veh < 0);
    if (!sm && fragAim) { const n = ck > 0 ? Math.floor(ck / 0.4) : -1; if (n !== fragAim.ckN) { if (fragAim.ckN < 0 && n >= 0) SFX.pin(); SFX.cookTick(Math.min(1, Math.max(0, n) / 4)); fragAim.ckN = n; document.body.classList.toggle("cooking", n >= 0); } }
    const dcol = run ? "#ffb35a" : "#fff0b0"; if (V.dcol !== dcol) { V.dcol = dcol; V.dots.material.color.set(dcol); }
    const r = S.fragPath(st, pr, _fpath, 1 / 30, (sm ? SP.fuse : S.THROW.fuse) - ck);
    const n = _fpath.length / 3, cam = camera.position; let k = 0;
    for (let i = 2; i < n && k < 80; i++) {
      const x = _fpath[i * 3], y = _fpath[i * 3 + 1], z = _fpath[i * 3 + 2];
      const d = Math.hypot(x - cam.x, y - cam.y, z - cam.z); if (d < 2.2) continue; const sz = Math.max(0.045, d * 0.0058) * (r.land && i * (1 / 30) > r.land.t + 0.05 ? 0.6 : 1);
      V.m.compose(V.p.set(x, y, z), V.q, V.s.set(sz, sz, sz)); V.dots.setMatrixAt(k++, V.m);
    }
    V.dots.count = k; V.dots.instanceMatrix.needsUpdate = true;
    const e = r.end, gy = S.groundAt(st.world, e.x, e.z, e.y + 0.5);
    const ed = Math.hypot(e.x - cam.x, e.z - cam.z); V.ring.position.set(e.x, gy + 0.08, e.z); V.p.set(cam.x - e.x, 0, cam.z - e.z).normalize().multiplyScalar(1.1); V.p.y = 1; V.ring.quaternion.setFromUnitVectors(V.up, V.p.normalize());   // 땅에 납작하면 멀리서 선처럼 보여서 나를 향해 비스듬히 세움
    V.ring.scale.setScalar(Math.max(0.7, ed * 0.05) * (1 + 0.08 * Math.sin(performance.now() / 140)));   // 멀어도 보이는 크기, 살짝 숨 쉼
    V.blast.position.set(e.x, gy + 0.05, e.z); V.blast.scale.setScalar(fl ? 6 : sm ? S.SMOKE.radius : S.THROW.radius); V.disc.position.set(e.x, gy + 0.04, e.z); V.disc.scale.setScalar(fl ? 6 : sm ? S.SMOKE.radius : S.THROW.radius);
    if (lab) {
      const dist = Math.hypot(e.x - player.x, e.z - player.z); const t = `${Math.round(dist)}m` + (run ? " 도움닫기" : "") + (ck > 0 ? ` · ${(S.THROW.fuse - ck).toFixed(1)}초` : ""); if (lab._t !== t) { lab._t = t; lab.firstChild.textContent = t; }
      V.p.set(e.x, gy + 0.3, e.z).project(camera);   // 거리 숫자는 떨어질 곳 바로 위에(화면 밖이면 가장자리에 붙임)
      const sx = Math.max(6, Math.min(94, (V.p.x * 0.5 + 0.5) * 100)), sy = Math.max(14, Math.min(92, (0.5 - V.p.y * 0.5) * 100));
      const ls = lab.firstChild.style; ls.left = sx.toFixed(1) + "%"; ls.top = (V.p.z > 1 ? 92 : sy).toFixed(1) + "%";
    }
  }
  function buildPlayerInput(dt) {
    const inp = player.input;
    let mx = 0, mz = 0;
    if (keys.KeyW) mz -= 1; if (keys.KeyS) mz += 1; if (keys.KeyA) mx -= 1; if (keys.KeyD) mx += 1;
    if (TOUCH && touch.moveId != null) { mx = touch.mx; mz = touch.mz; }
    const driving = player.veh >= 0 && player.seat === 0;
    if (driving && TOUCH) {
      // 12/15 BK '차·오토바이 조작이 쉽지 않다'(폰): 왼쪽 막대 = 밀면 감·좌우 꺾기·아래로 당기면 서고 뒤로. 가운데 18% 는 안 먹음(엄지 흔들림),
      // 꺾기는 가운데 근처를 부드럽게(제곱에 가깝게). 옆으로만 밀어도 앞으로 가며 돎(옆으로 밀면 차가 서 버리던 것). '가속' 누르고 있으면 막대는 꺾기만
      const m = Math.hypot(mx, mz), dz = 0.18;
      if (m < dz) { mx = 0; mz = 0; } else { const k = Math.min(1, (m - dz) / (1 - dz)) / m; mx *= k; mz *= k; }
      const sx = mx, sy = mz;
      mx = Math.sign(sx) * Math.pow(Math.abs(sx), 1.5);
      mz = sy > 0.3 ? sy : -Math.min(1, Math.max(-sy, Math.abs(sx) * 0.9));
      if (touch.gas && sy <= 0.3) mz = -1;
    }
    inp.mx = mx; inp.mz = mz;
    // 반동이 조준에 들어감(쏠 때 위로 튐 → 천천히 돌아옴)
    inp.yaw = yaw + yawKick; inp.pitch = pitch + pitchKick;
    inp.fire = mouseDown || touch.fire || firePress || autoFireNow(); firePress = false; inp.undraw = bowOff; bowOff = false;
    inp.ads = rmb || touch.ads;
    inp.sprint = !!keys.ShiftLeft || !!keys.ShiftRight || !!touch.sprint;
    inp.walk = !!keys.KeyX;   // 12/17 조용히 걷기(누르고 있기). 휴대폰은 스틱을 살살(55% 안) 밀면 저절로 조용(빠르기 3.0 이하)
    if (inp.sprint && touch.lean) { touch.lean = 0; const ll = $("tb-lean-l"), lr = $("tb-lean-r"); if (ll) ll.classList.remove("on"); if (lr) lr.classList.remove("on"); }
    const canLeanE = !!(keys.KeyE && performance.now() - eDownAt > 280 && !(st.teamMode && S.downedMateNear(st, player)));   // 12/18 E 짧게 = 줍기·타기, 0.28초 넘게 누르면 기울이기
    inp.lean = TOUCH ? touch.lean : ((canLeanE ? 1 : 0) - (keys.KeyQ ? 1 : 0));
    inp.jump = jumpPress; jumpPress = false;
    inp.hand = !!(driving && (keys.Space || touch.brake)); if (inp.hand) inp.jump = true;   // 운전 중 Space·'멈춤'은 누르고 있는 동안 계속 멈춤(한 번 눌림 → 1/60초만 걸리던 것)
    if (inp.jump) { crouchToggle = false; $("tb-crouch") && $("tb-crouch").classList.remove("on"); }
    inp.crouch = crouchToggle;   // 앉은 채 점프 누르면 같은 순간에 일어나서 바로 뜀
    inp.use = usePress; usePress = false;
    inp.enter = inp.use;   // 같은 E·'줍기/타기' 버튼: 시뮬레이션이 총 줍기 > 차 타기·내리기 순으로 가름
    inp.reload = reloadReq; reloadReq = false;
    inp.slot = slotReq; slotReq = -1;
    inp.heal = healReq; healReq = false;
    inp.cook = fragReq ? fragCook : 0;
    inp.throw = fragReq; fragReq = false;
    inp.smoke = smokeReq; smokeReq = false; inp.flash = flashReq; flashReq = false;
    inp.revive = !!keys.KeyE || !!touch.revive;   // 쓰러진 동료 옆에서 누르고 있기
  }
  // 12/19 5차 E(12): 폰 자동 사격(터치 전용, 조준점이 적 몸에 닿고 벽·연기에 막히지 않으면 발사, 머리 조준 보정 없음)
  let bowOff = false, afWas = false;
  function autoFireNow() {   // 활의 자동 사격: 끝까지 당겨지면 놓고, 덜 당겼는데 적에서 벗어나면 물림(약한 화살이 저절로 안 나가게)
    const on = shouldAutoFire(), bow = vmId === "bow", af = on && !(bow && BOWA.d >= 1);
    if (bow && afWas && !on) bowOff = true;
    afWas = af; return af;
  }
  const _afLo = [0, 0, 0];
  function shouldAutoFire() {
    if (!TOUCH || !SENS.autoFire || !st || !player || !player.alive || player.downed) return false;
    if (st.duel && st.duel.stage === "prep") return false;
    if ((player.veh >= 0 && player.seat === 0) || fragHeld || player.reloadT > 0 || player.healT > 0) return false;
    const sl = player.slots[player.cur], W = sl && S.WEAPONS[sl.w];
    if (!sl || !W || W.melee || sl.mag <= 0) return false;
    const lo = S.leanOffset ? S.leanOffset(st, player, _afLo) : _afLo;
    const ox = player.x + lo[0], oy = S.eyeOf(player) + lo[1], oz = player.z + lo[2];
    const ay = yaw + yawKick, ap = pitch + pitchKick;
    const cp = Math.cos(ap), fx = -Math.sin(ay) * cp, fy = Math.sin(ap), fz = -Math.cos(ay) * cp;
    const maxR = Math.min(95, (W.range || 80) * 0.92);
    const r = S.castRay(st, ox, oy, oz, fx, fy, fz, maxR, player.id, true);
    if (!r || !r.hit || r.hit.kind !== "fighter" || !r.hit.target || !r.hit.target.alive || r.hit.target._mate) return false;
    if (st.smokes && st.smokes.length && S.smokeBlocks(st, ox, oy, oz, r.x, r.y, r.z)) return false;
    return true;
  }
  // 12/19 5차 E(13): 휴대폰 조준 보정(터치 전용, 벽 뒤 적 제외, 몸통 중심으로 살짝 강화, 머리 조준 보정 없음)
  function aimAssist(dt) {
    if (!TOUCH || !player.alive || player.downed || performance.now() - touch.lookAt > 260) return;
    let best = null, bestA = adsAmt > 0.3 ? 0.13 : 0.115;
    const rc = rcTarget(player), ey_ = yaw - rc[1], ep_ = pitch + rc[0];   // 12/17: 실제 총알 방향(반동 무늬 포함)으로 견줌
    const fx_ = -Math.sin(ey_) * Math.cos(ep_), fy = Math.sin(ep_), fz = -Math.cos(ey_) * Math.cos(ep_);
    const ex = player.x, ey = S.eyeOf(player), ez = player.z;
    for (const o of st.fighters) {
      if (o === player || !o.alive || o._mate) continue;
      const fv = fighterVis[o.id]; if (!fv || !fv.visible) continue;
      const ty = o.y + (o.downed ? 0.42 : o.crouch ? 0.78 : 1.12);   // 몸통 중심만(머리 조준 보정 금지)
      let dx = o.x - ex, dy = ty - ey, dz = o.z - ez; const d = Math.hypot(dx, dy, dz); if (d > 75 || d < 0.5) continue;
      dx /= d; dy /= d; dz /= d;
      const a = Math.acos(Math.min(1, dx * fx_ + dy * fy + dz * fz));
      if (a < bestA && S.canSee(st, player, o)) { bestA = a; best = { y: Math.atan2(-dx, -dz), p: Math.asin(dy) }; }
    }
    if (!best) return;
    let dy_ = best.y - ey_; dy_ = angWrap(dy_);
    const k = Math.min(1, dt * 3.1);
    yaw += dy_ * k * 0.62; pitch += (best.p - ep_) * k * 0.36;
  }

  // ───────── 사건 처리 ─────────
  const feedEl = $("feed");
  function nameOf(id) { const f = st.fighters[id]; return f ? (f === player ? "나" : f.name) : "?"; }
  function wName(w) { return w === "fist" ? "맨손" : w === "frag" ? "수류탄" : w === "jeep" ? "지프" : w === "moto" ? "오토바이" : (S.WEAPONS[w] ? S.WEAPONS[w].kind : ""); }   // 12/13 BK: 총 종류로 부름(별명은 작게)
  function feed(html, cls) {
    const d = document.createElement("div"); d.innerHTML = html; if (cls) d.className = cls;
    feedEl.appendChild(d);
    while (feedEl.children.length > 5) feedEl.removeChild(feedEl.firstChild);
    setTimeout(() => d.remove(), 7000);
  }
  // 위 알림 자리는 하나(12/15): 가운데 알림(#center-msg)과 위 알림판(#banner)이 겹치지 않게, 새 알림이 앞 알림을 닫음.
  // 단 '도움말'(prio 1: 운전석 안내·수류탄 안내·콩알탄 없음)은 처치·밀물 같은 중요한 알림(prio 2)을 밀어내지 못함
  let centerT = 0, centerKind = "", centerPrio = 0, bannerPrio = 0;
  function msgPrioNow() { return Math.max(centerT > 0 ? centerPrio : 0, bannerT > 0 ? bannerPrio : 0); }
  function clearCenter() { if (centerT > 0 || centerKind) { centerT = 0; centerKind = ""; const e = $("center-msg"); e.classList.remove("on"); } }
  function clearBanner() { if (bannerT > 0) { bannerT = 0; $("banner").classList.add("hidden"); } }
  function centerMsg(html, t = 1.6, kind = "", prio = 2) {
    if (prio < msgPrioNow()) return;
    clearBanner();
    const e = $("center-msg"); e.innerHTML = html; e.classList.add("on"); centerT = t; centerKind = kind; centerPrio = prio; }
  let bannerT = 0, bannerKind = "";
  function showBanner(a, b, t = 3.5, kind = "", prio = 2) {
    if (prio < msgPrioNow()) return;
    clearCenter(); bannerPrio = prio;
    bannerKind = kind; const e = $("banner"); e.querySelector(".b1").textContent = a; e.querySelector(".b2").textContent = b; e.classList.remove("hidden"); e.classList.toggle("start", kind === "start"); e.style.animation = "none"; void e.offsetWidth; e.style.animation = ""; bannerT = MOBILE && kind !== "start" ? Math.min(t, 2) : t; }   // 폰: 나침반 아래 한 줄, 2초
  // 12/25 순간 끊김: 그리는 도중에 화면 크기·칸 너비를 물으면 브라우저가 그 자리에서 자리 배치를 다시 계산함 → 장면 맨 앞(아직 아무것도 안 바꾼 때)에 한 번만 재서 씀
  let VW = innerWidth, VH = innerHeight, uiN = 0, mapCss = 0, compCss = 0;
  function uiMeasure() {
    if (compCss && uiN-- > 0) return; uiN = 30; VW = innerWidth; VH = innerHeight;   // 창 크기가 바뀌면 onResize 가 바로 다시 재게 함
    mapCss = $("minimap").clientWidth; compCss = $("compass").clientWidth;
  }
  let hitT = 0, hitStreak = 0, hitLastT = 0; const arSeen = [];   // arSeen: 지난 그림의 조끼 값(깨짐 알아보기)
  const crossStill = { p: null, o: null, of(f) { if (this.p !== f) { this.p = f; this.o = Object.create(f, { moveSpd: { value: 0, writable: true }, sprint: { value: false, writable: true }, wind: { value: 0, writable: true } }); } return this.o; } };   // 같은 사람이 가만히 섰을 때(조준선 계산용)
  let crossHot = 0, crossOp = 1, lastCrossOp = "";   // 조준선 네 줄: 쏜 뒤 또렷한 시간·지금 진하기
  let crossPunch = 0;   // 12/21 손맛 2차: 맞히면 조준선이 '툭' 벌어졌다 오므라듦(화면 그림만)
  let hitB = false;
  function hitMarker(kind) { const h = $("hitmark"); hitB = !hitB; h.className = (kind || "") + (hitB ? " pop b" : " pop"); /* 같은 움직임 두 벌(b)을 번갈아 → 자리 배치를 강제로 다시 하지 않고도 처음부터 다시 움직임 */ h.style.opacity = 1; hitT = kind === "kill" ? 0.4 : 0.22; crossPunch = Math.min(16, crossPunch + (kind === "kill" ? 12 : kind === "head" ? 9 : 6)); }
  const _proj = { x: 0, y: 0, ok: false };
  let _pv = null;
  function project(x, y, z) {
    _pv = _pv || new THREE.Vector3();
    _pv.set(x, y, z).project(camera);
    _proj.ok = _pv.z < 1 && _pv.z > -1;
    _proj.x = (_pv.x * 0.5 + 0.5) * VW; _proj.y = (-_pv.y * 0.5 + 0.5) * VH;
    return _proj;
  }
  function dmgNumber(x, y, z, n, cls) {
    const p = project(x, y, z); if (!p.ok) return;
    const d = document.createElement("div"); d.className = "dmg " + (cls || ""); d.textContent = n;
    d.style.left = (p.x + (Math.random() - 0.5) * 20) + "px"; d.style.top = (p.y - 10) + "px";
    $("dmg-layer").appendChild(d); setTimeout(() => d.remove(), 800);
  }
  // 12/22: 적 위 표시가 없어져 맞은 방향이 더 중요 → 2.4초 유지, 몸을 돌리면 호도 따라 돌고(쏜 쪽을 계속 가리킴), 같은 쪽에서 또 맞으면 새로 쌓지 않고 되살림
  const _hurts = [];
  function hurtAim(h) { const rel = Math.atan2(-(h.x - player.x), -(h.z - player.z)) - yaw; h.el.style.transform = `rotate(${-rel}rad)`; }
  function hurtTick() {
    const now = performance.now();
    for (let i = _hurts.length - 1; i >= 0; i--) { const h = _hurts[i]; if (now > h.end) { h.el.remove(); _hurts.splice(i, 1); } else hurtAim(h); }
    if (_hurts.length) requestAnimationFrame(hurtTick);
  }
  function hurtArc(fromX, fromZ) {
    let h = _hurts.find(o => Math.hypot(o.x - fromX, o.z - fromZ) < 6);
    if (!h) { const d = document.createElement("div"); d.className = "hurt"; $("hurt-layer").appendChild(d); h = { el: d }; _hurts.push(h); if (_hurts.length === 1) requestAnimationFrame(hurtTick); }
    else { const a = h.el.getAnimations && h.el.getAnimations()[0]; if (a) { a.currentTime = 0; a.play(); } else { h.el.style.animation = "none"; void h.el.offsetWidth; h.el.style.animation = ""; } }
    h.x = fromX; h.z = fromZ; h.end = performance.now() + 2400; hurtAim(h);
  }
  const DIR8 = ["앞쪽", "오른쪽 앞", "오른쪽", "오른쪽 뒤", "뒤쪽", "왼쪽 뒤", "왼쪽", "왼쪽 앞"];
  function relDirText(fromX, fromZ) {
    let rel = yaw - Math.atan2(-(fromX - player.x), -(fromZ - player.z));
    rel = ((rel % (Math.PI * 2)) + Math.PI * 2) % (Math.PI * 2);
    return DIR8[Math.round(rel / (Math.PI / 4)) & 7];
  }
  function showDeathRecap(e) {
    const box = $("death-recap"); if (!box) return;
    const ki = player.killInfo || {};
    const whoId = e.att >= 0 ? e.att : (myDown && myDown.att >= 0 ? myDown.att : player.killedBy);
    const isZone = e.how === "zone" || ki.w === "zone";
    const isBleed = e.how === "bleed";
    $("dr-title").textContent = isZone ? "밀물에 탈락" : isBleed ? "출혈로 탈락" : "처치됨";
    const who = isZone ? "밀물" : whoId != null && whoId >= 0 ? nameOf(whoId) : "알 수 없음";
    const ax = e.ax != null ? e.ax : ki.ax, az = e.az != null ? e.az : ki.az;
    const dist = e.dist != null ? e.dist : ki.dist;
    const where = isZone ? "안전 구역 밖" : (ax != null && az != null ? `${relDirText(ax, az)} · ${dist || 0}m` : dist ? `${dist}m` : "근처");
    const wid = e.w || ki.w || (myDown && myDown.w);
    const wd = wid && S.WEAPONS[wid];
    const gun = isZone ? "밀물" : wd ? `${wd.name} (${wd.kind})` : wid ? wName(wid) : (isBleed ? "출혈" : "-");
    const gunStr = gun + (e.pen || ki.pen ? " · 관통" : "");
    const hits = e.hits || ki.hits || 0, heads = e.heads || ki.heads || 0, legs = e.legs || ki.legs || 0;
    const hitStr = isZone ? "지속 피해" : hits > 0 ? `${hits}발 맞음${heads > 0 && legs > 0 ? ` (머리 ${heads} · 다리 ${legs})` : heads > 0 ? ` (머리 ${heads})` : legs > 0 ? ` (다리 ${legs})` : ""}` : (e.head ? "머리 명중" : "1발 맞음");
    $("dr-rows").innerHTML = `<div class="dr-item"><span>누가</span><b>${who}</b></div><div class="dr-item"><span>어디서</span><b>${where}</b></div><div class="dr-item"><span>무기</span><b>${gunStr}</b></div><div class="dr-item"><span>맞힌 발수</span><b>${hitStr}</b></div>`;
    $("dr-sec").textContent = "3.0초";
    $("dr-fill").style.width = "100%";
    box.classList.remove("hidden");
  }
  let duelTickN = 0, duelGoT = 0;
  function duelResetRoundVis() {
    inMatch = true; deathT = 0; spectating(false); clearKeys(); grabFocus();
    if (selfRig) { scene.remove(selfRig.group); disposeFighterMats(selfRig.group); selfRig = null; }
    if ($("death-recap")) $("death-recap").classList.add("hidden");
    deathCam = null; hurtFlash = 0; pitchKick = 0; yawKick = 0;
    yaw = player.yaw; pitch = player.pitch;
    clearFx();
    const curW = player.slots[player.cur] ? player.slots[player.cur].w : null;
    if (vmId !== curW) { vmId = null; setViewModel(curW); }
    if (vm) vm.visible = true;
    if (post) post.taaReset = 1;
    // 12/19 BK '상대가 팔을 양옆으로 뻗고 사격': 공용 병사 몸(assets.js)은 한 번 쓰러지면 '죽음' 상태가 풀리지 않아(총 숨김·겨눔 팔 꺼짐)
    //  다음 라운드에 총 없이 팔 벌린 채 나왔다 → 쓰러졌던 병사만 몸과 이름표를 새로 만든다(준비 3초 안, assets.js 는 손대지 않음)
    // 12/25 라운드마다 앞 몸의 기하·뼈 그림이 그래픽 메모리에 남던 것 → 지움. 바로 지우면 그 재질을 쓰는 몸이 하나도 없는 순간이 생겨 셰이더가 버려지고 새 몸에서 다시 번역(판 도중 멈칫) → 한 라운드 뒤에
    emptyRigBin();
    for (let i = 0; i < fighterVis.length; i++) {
      const fv = fighterVis[i];
      if (!fv || !fv.rig || fv.f === player || !(fv.rig.isDead && fv.rig.isDead())) continue;
      scene.remove(fv.rig.group); rigBin.push(fv.rig.group); if (fv.glint) scene.remove(fv.glint); fv.tag && fv.tag.remove();
      addFighterVis(st.fighters[i] || fv.f);
    }
    for (const fv of fighterVis) {
      if (!fv) continue;
      fv.deadT = -1; fv.burst = false; fv.dieAnim = false; fv.anim = "idle"; fv.gunW = undefined;
      if (fv.rig) {
        fv.rig.group.visible = fv.f !== player;
        fv.rig.group.scale.set(1, 1, 1); fv.rig.group.rotation.x = 0;
        if (fv.rig.mixer) fv.rig.mixer.stopAllAction();
        if (fv.rig.actions && fv.rig.actions.idle) fv.rig.actions.idle.reset().play();
      }
    }
    duelTickN = 0; duelGoT = 0;
  }
  // ───────── 사격장 화면(12/26) ─────────
  let rgBack = null, rgHitNo = 0; const RGH = { t: "", d: 0, w: "" };
  const rgBest = () => { try { return JSON.parse(localStorage.getItem("isleRange") || "null") || { s: 0 }; } catch (e) { return { s: 0 }; } };
  function rangeOpen() {   // 첫 화면 '사격장' 단추. 고르던 방식은 그대로 기억하고, 나가면 되돌림
    if (startingMatch || inMatch || !assetsReady) return;
    if (rgBack == null) rgBack = soloMode; soloMode = "range"; startPlay();
  }
  function rangeLeave() {
    if (!st || !st.range) return;
    window.__isleCore.toStart(); st = null; soloMode = rgBack || "ffa"; rgBack = null; rangeUi(false); pauseBox("");
  }
  function rangeUi(on) {
    document.body.classList.toggle("rangem", on); document.body.classList.remove("rgrun", "rgdone");
    let el = $("rg"); if (!on) { if (el) el.classList.add("hidden"); if ($("rg-top")) $("rg-top").classList.add("hidden"); if ($("rg-done")) $("rg-done").classList.add("hidden"); return; }
    if (!el) {
      el = document.createElement("div"); el.id = "rg";
      el.innerHTML = '<div class="h"><b>사격장</b><button type="button" data-rg="out">나가기</button></div><div class="last"><span>쏴 보세요</span><b></b></div><table><tr><th></th><th>머리</th><th>몸통</th><th>다리</th></tr><tr><td></td><td></td><td></td><td></td></tr></table><div class="sum"></div><button type="button" data-rg="go"></button>';
      $("topright").appendChild(el);
      const top = document.createElement("div"); top.id = "rg-top"; top.className = "hidden"; top.innerHTML = "<b></b><span></span><i></i>"; $("hud").appendChild(top);
      const dn = document.createElement("div"); dn.id = "rg-done"; dn.className = "hidden"; $("hud").appendChild(dn);
      el.addEventListener("click", e => { const b = e.target.closest("button"); if (!b) return; e.stopPropagation(); if (b.dataset.rg === "out") rangeLeave(); else rangeGo(); });
    }
    el.classList.remove("hidden"); RGH.t = ""; lastHud.rgT = lastHud.rgS = null;
    el.querySelector(".last span").textContent = "쏴 보세요"; el.querySelector(".last b").textContent = "";
  }
  function rangeGo() { if (st && st.range) { $("rg-done").classList.add("hidden"); S.rangeRun(st); } }
  function rangeHud() {
    const el = $("rg"); if (!el) return; const rg = st.range, f = player, s = f.slots[f.cur], run = rg.run;
    const key = `${RGH.t}|${RGH.d}|${s && s.w}`;
    if (lastHud.rgT !== key) {
      lastHud.rgT = key; const L = el.querySelectorAll("td"), d = RGH.d || 20;
      if (s && S.WEAPONS[s.w].melee) { L[0].textContent = "3m"; L[1].textContent = L[3].textContent = ""; L[2].textContent = `${Math.ceil(100 / S.WEAPONS[s.w].dmg)}번`; }
      else if (s) { L[0].textContent = `${d}m`; const pel = S.WEAPONS[s.w].pellets, n = ["head", "body", "leg"].map(p => S.shotsToDrop(s.w, d, p)), far = n.map((v, i) => v >= 999 || pel && (v > 12 || i === 0 && v > n[1])), all = far.every(v => v);   // 산탄총이 너무 멀 때: 세 칸 모두면 가운데 한 번만 "멀어요"
        n.forEach((v, i) => { L[i + 1].textContent = all ? (i === 1 ? "멀어요" : "") : far[i] ? "–" : `${v}발`; }); }
    }
    const fired = f.shotsFired || 0, sum = `${fired}|${rg.hits}|${rg.downs}|${!!run}`;
    if (lastHud.rgS !== sum) {
      lastHud.rgS = sum; const b = rgBest();
      el.querySelector(".sum").textContent = fired ? `${fired}발 중 ${Math.min(fired, rg.hits)}발 맞힘 · ${Math.round(100 * Math.min(1, rg.hits / fired))}%` : b.s ? `최고 기록 ${b.s.toLocaleString()}점` : "탁자의 총을 바꿔 들 수 있어요";
      el.querySelector('[data-rg="go"]').innerHTML = run ? "그만두기" : `${MOBILE ? "" : `<kbd>${keyName(keyBind.KeyT || "KeyT")}</kbd> `}45초 도전`;
    }
    const top = $("rg-top"); top.classList.toggle("hidden", !run); document.body.classList.toggle("rgrun", !!run);
    if (run) {
      const a = run.stage === "ready" ? `${Math.max(1, Math.ceil(run.t))}` : fmt(run.t), b = run.stage === "ready" ? MOBILE ? "준비" : "총을 들고 기다리세요" : `${run.score.toLocaleString()}점`, c = `${run.n} / ${run.of}`;
      if (lastHud.rgA !== a + b + c) { lastHud.rgA = a + b + c; const q = top.children; q[0].textContent = a; q[1].textContent = b; q[2].textContent = c; top.classList.toggle("ready", run.stage === "ready"); }
    }
  }
  // 12/26 날아가는 화살(그림): 사건으로 받은 출발점·빠르기로 스스로 떨어지며 날고, 맞은 자리에 꽂힘(최대 24개, 25초). 내 것은 활에서 나와 조준선으로 모임
  let arrowTpl = null; const arrowsAir = [], arrowsStuck = [];
  function arrowMesh() { if (!arrowTpl) { const K = gunKit(false), g = new THREE.Group(); arrowParts(K, 1.9); K.finish(g, !LIGHT, false); g.children[0].children.forEach(o => { o.frustumCulled = true; }); arrowTpl = g.children[0]; } return arrowTpl.clone(true); }
  function arrowPut(o, dx, dy, dz) { o.quaternion.setFromUnitVectors(_arF || (_arF = new THREE.Vector3(0, 0, -1)), (_arD || (_arD = new THREE.Vector3())).set(dx, dy, dz).normalize()); }
  let _arF = null, _arD = null;
  function arrowsClear() { for (const a of arrowsAir) scene.remove(a.m); for (const a of arrowsStuck) scene.remove(a.m); arrowsAir.length = arrowsStuck.length = 0; }
  function arrowFly(e) {
    if (Math.hypot(e.x - camera.position.x, e.z - camera.position.z) > 170) return;
    const m = arrowMesh(), a = { m, id: e.id, x: e.x, y: e.y, z: e.z, vx: e.vx, vy: e.vy, vz: e.vz, t: 0, ox: 0, oy: -0.18, oz: 0, tr: 0 };
    if (e.f === ME && vm && vm.visible) { camera.updateMatrixWorld(true); const o = (_arD || (_arD = new THREE.Vector3())).set(0.03 * (1 - adsAmt), -0.06 - 0.1 * (1 - adsAmt), -0.5).applyMatrix4(camera.matrixWorld); a.ox = o.x - e.x; a.oy = o.y - e.y; a.oz = o.z - e.z; }
    m.position.set(a.x + a.ox, a.y + a.oy, a.z + a.oz); arrowPut(m, a.vx, a.vy, a.vz); scene.add(m); arrowsAir.push(a);
  }
  function arrowsStep(dt) {
    for (let i = arrowsAir.length - 1; i >= 0; i--) { const a = arrowsAir[i]; a.t += dt; a.vy -= S.ARROW.g * dt; a.x += a.vx * dt; a.y += a.vy * dt; a.z += a.vz * dt; const k = Math.exp(-a.t * 14); a.m.position.set(a.x + a.ox * k, a.y + a.oy * k, a.z + a.oz * k); arrowPut(a.m, a.vx, a.vy, a.vz); if (a.t > S.ARROW.life + 0.2) { scene.remove(a.m); arrowsAir.splice(i, 1); } }
    for (let i = arrowsStuck.length - 1; i >= 0; i--) { const a = arrowsStuck[i]; a.t += dt; if (a.t < 0.45) { const w = Math.sin(a.t * 75) * Math.exp(-a.t * 11) * 0.05; a.m.quaternion.copy(a.q).multiply(_q6 ? _q6.set(w, 0, 0, 1).normalize() : a.q.clone().identity()); } else if (a.t > 25) { scene.remove(a.m); arrowsStuck.splice(i, 1); } }
  }
  function arrowLand(e, A) {
    const i = arrowsAir.findIndex(a => a.id === e.id), a = i >= 0 ? arrowsAir.splice(i, 1)[0] : null, d = Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z);
    const wet = e.kind === "terrain" && e.y < 0.12 && S.heightAt(st.world, e.x, e.z) < 0.05;
    if (A && A.arrowHitIsle) A.arrowHitIsle(e.kind === "fighter" ? "body" : wet ? "water" : e.kind === "terrain" ? "ground" : e.kind === "veh" ? "metal" : "wood", d);
    if (e.kind !== "fighter") { if (wet) spark(e.x, 0.1, e.z, "#dff2f8", MOBILE ? 6 : 12, 2.4, 0.05, 0.6, -8); else { spark(e.x, e.y, e.z, e.kind === "veh" ? "#ffd9a0" : "#c9b48a", MOBILE ? 4 : 8, 1.8, 0.024, 0.5, -7); if (e.kind === "terrain") puff(e.x, e.y, e.z, "#b9a88a", 2, 0.3, 0.5); } }
    const moving = e.kind === "fighter" || e.kind === "veh" || wet || (e.tag && /jar|plate|gong|buoy/.test(e.tag));
    if (moving || d > 120) { if (a) scene.remove(a.m); return; }
    const m = a ? a.m : arrowMesh(); if (!a) scene.add(m);
    arrowPut(m, e.dx, e.dy, e.dz); m.position.set(e.x - e.dx * 0.52, e.y - e.dy * 0.52, e.z - e.dz * 0.52);   // 촉과 앞쪽 11cm 가 박힘
    arrowsStuck.push({ m, t: 0, q: m.quaternion.clone() }); if (arrowsStuck.length > (MOBILE ? 12 : 24)) scene.remove(arrowsStuck.shift().m);
  }
  // 섬광탄: 펑 + 흰 빛. 눈이 부신 정도(초)는 판 계산(flashOn: 거리·보는 쪽·벽)에서 옴
  let blindMax = 0, blindOp = 0;
  function flashPop(e, A) {
    const d = Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z), pan = -Math.sin(Math.atan2(-(e.x - camera.position.x), -(e.z - camera.position.z)) - yaw), mine = (e.B || []).find(b => b[0] === ME);
    if (A && A.flashIsle) A.flashIsle(d, pan, mine ? mine[1] : 0); else SFX.clunk(d);
    spark(e.x, e.y + 0.15, e.z, "#fff6d8", MOBILE ? 12 : 26, 6, 0.045, 0.35, -5); puff(e.x, e.y + 0.2, e.z, "#f4f1e6", 4, 0.9, 0.9);
    if (!MOBILE) { fx.flashLight.position.set(e.x, e.y + 0.4, e.z); fx.flashLight.intensity = 60; fx.flashLight.distance = 26; fx.flashT = 0.09; fx.flashFresh = true; }
    if (mine) blindMax = Math.max(blindMax, mine[1]);
  }
  function blindTick(dt) {
    const el = $("blind"); if (!el) return; const t = player && player.alive && inMatch ? player.blindT || 0 : 0;
    const want = t <= 0 ? 0 : Math.min(1, t / Math.min(1.1, 0.45 * Math.max(0.6, blindMax) + 0.35)); blindOp = want > blindOp ? want : blindOp + (want - blindOp) * Math.min(1, dt * 14); if (t <= 0 && blindOp < 0.01) { blindOp = 0; blindMax = 0; }
    const o = blindOp ? (blindOp * 0.98).toFixed(2) : "0"; if (el._o !== o) { el._o = o; el.style.opacity = o; el.style.display = blindOp ? "block" : "none"; }
  }
  function rangeEvent(e, A) {
    const snd = (k, x, y, z, vol, rate) => { if (!A || !A.rangeSnd) return; const d = Math.hypot(x - camera.position.x, z - camera.position.z); setTimeout(() => A.rangeSnd(k, vol * 9 / (9 + d * 0.45), rate, Math.sin(Math.atan2(-(x - camera.position.x), -(z - camera.position.z)) - yaw) * -0.6), Math.min(450, d / 0.34)); };   // 먼 소리는 늦게(소리 빠르기 340m/s)
    const last = (t, d, dmg) => { const el = $("rg"); if (!el) return; RGH.t = t + ++rgHitNo; RGH.d = Math.max(1, Math.round(d)); const L = el.querySelector(".last"); L.children[0].textContent = `${t} · ${RGH.d}m`; L.children[1].textContent = dmg ? `${dmg}` : ""; };
    if (e.type === "hit" && e.att === ME && e.tgt !== ME) { const q = st.fighters[e.tgt]; last(e.head ? "머리 명중" : e.leg ? "다리" : "몸통", Math.hypot(q.x - player.x, q.z - player.z), e.dmg); snd("thud", e.x, e.y, e.z, 0.5, e.head ? 1.15 : 1); }
    else if (e.type === "kill") { const q = st.fighters[e.tgt]; snd("flop", q.x, q.y, q.z, 0.5, 1); }
    else if (e.type === "rgUp") { const q = st.fighters[e.id]; snd("flop", q.x, q.y, q.z, 0.28, 1.5); }
    else if (e.type === "rgHit") {
      const t = st.world.range.things[e.id];
      if (e.k === "jar") e.d != null && last("장독", e.d, 0), snd("jar", e.x, e.y, e.z, 0.8, 0.9 + (t && t.h < 0.45 ? 0.25 : 0));
      else if (e.k === "plate") { snd("plate", e.x, e.y, e.z, 0.7, 0.75 + (0.24 - t.r) * 3.4); last(`쇠판 ${Math.round(t.r * 200)}cm`, e.d, 0); }
      else if (e.k === "buoy") { snd("buoy", e.x, e.y, e.z, 1, 1); last("부표", e.d, 0); }
      else if (e.k === "gong") snd("gong", e.x, e.y, e.z, 0.9, 1);
      else if (e.k === "board") last("탄착판", e.d, 0);
      if (e.k !== "board" && e.w !== "frag") hitMarker("");
    }
    else if (e.type === "rgPoint") centerMsg(`+${e.pt}${e.head ? "<small>머리</small>" : ""}`, 0.9, "rg");
    else if (e.type === "rgEdge") centerMsg("여기까지가 사격장이에요", 1.6);
    else if (e.type === "rgRun") {
      if (e.stage === "ready") { $("rg-done").classList.add("hidden"); document.body.classList.remove("rgdone"); clearCenter(); A && A.hit && A.hit(false, 0); }
      else if (e.stage === "go") { A && A.hit && A.hit(false, 2); }
      else if (e.stage === "done") {
        const b = rgBest(), nw = e.score > b.s, T = S.TIERS[e.score >= 4300 ? 3 : e.score >= 3300 ? 2 : e.score >= 2200 ? 1 : 0];
        if (nw) try { localStorage.setItem("isleRange", JSON.stringify({ s: e.score, n: e.n, h: e.heads, a: Math.round(e.acc * 100) })); } catch (er) {}
        const el = $("rg-done"); clearCenter();
        el.innerHTML = `<div class="t"><em style="color:${T.color}">${T.name}급</em>${nw && b.s ? "<u>새 기록</u>" : ""}</div><div class="s">${e.score.toLocaleString()}<small>점</small></div><div class="d"><span>쓰러뜨림 <b>${e.n} / ${e.of}</b></span><span>머리 <b>${e.heads}</b></span><span>명중 <b>${Math.round(e.acc * 100)}%</b></span></div><div class="f">${nw && b.s ? `지난 최고 ${b.s.toLocaleString()}점` : nw ? "첫 기록이에요" : `최고 기록 ${b.s.toLocaleString()}점`}</div>`;
        el.classList.remove("hidden"); document.body.classList.add("rgdone"); clearTimeout(rangeEvent.t); rangeEvent.t = setTimeout(() => { el.classList.add("hidden"); document.body.classList.remove("rgdone"); }, 9000); lastHud.rgS = null; A && A.roundWin && A.roundWin();
      }
    }
  }
  function processEvents() {
    const A = AUD();
    const ex = player.x, ey = S.eyeOf(player), ez = player.z;
    for (const e of st.events.splice(0)) { try {   // 먼저 비우고 하나씩: 하나가 고장 나도 다음 장에 되풀이되지 않고 나머지는 처리됨
      if (st.range) { rangeEvent(e, A); if (vis && vis.range) vis.range.event(e, st, { puff, spark, mobile: MOBILE }); }
      switch (e.type) {
        case "duelPrep":
          duelResetRoundVis();
          if (e.round > 1) showBanner(`라운드 ${e.round}`, `자리 교대 · ${e.t || 3}초 뒤 시작`, 2.4);
          break;
        case "duelFight":
          duelGoT = 0.75;
          A && A.hit && A.hit(false, 2);
          break;
        case "duelRoundEnd": {
          const myT = player.team, sc = e.score || (st.duel && st.duel.score) || [0, 0];
          const mySc = sc[myT] || 0, opSc = sc[1 - myT] || 0;
          const opHp = st.fighters.filter(o => o.team !== myT && o.alive).reduce((s, o) => s + Math.max(0, Math.ceil(o.hp)), 0);
          const title = e.winTeam === myT ? `라운드 승리 ${mySc} : ${opSc}` : e.winTeam < 0 ? `라운드 무승부 ${mySc} : ${opSc}` : `라운드 패배 ${mySc} : ${opSc}`;
          const sub = opHp > 0 ? `상대 남은 체력 ${opHp}` : "";
          showBanner(MOBILE && sub ? `${title} · ${sub}` : title, sub, 1.5);
          if (e.winTeam === myT) A && A.roundWin && A.roundWin();
          else if (e.winTeam >= 0) SFX.hurt();
          break;
        }
        case "pickupSpawn": addPickupVis(e.p); break;
        case "shot": {
          const f = st.fighters[e.f], fv = fighterVis[e.f];
          const W = S.WEAPONS[e.w];
          if (f === player) {
            if (slungOn) { slungOn = false; slingK = 0; setViewModel(e.w); equipT = 0; }   // 등에 멘 채 쏘면 그 순간 바로 앞에
            A && A.shoot(W.cycle === "bolt" && A.boltIsle ? "sniperIsle" : W.audio);   // 12/26 내 저격총: 총성만. 노리쇠 '찰칵'은 손 그림 박자에 맞춰 따로(fpAct)
            recoil(W);
            if (W.cycle) { ACT.cycT = 0; ACT.cycW = e.w; }   // 12/17 쏜 뒤 펌프·노리쇠 손동작
            else { ACT.boltT = 0; ACT.boltW = e.w; }          // 12/21 쏠 때마다 슬라이드·노리쇠가 뒤로 갔다 돌아옴(리볼버는 실린더 한 칸)
            { const sl = f.slots[f.cur], low = Math.max(2, Math.round(W.mag * 0.25)); if (sl && sl.mag > 0 && sl.mag <= low && A && A.lowAmmo) A.lowAmmo(sl.mag); }   // 탄창 끝 무렵 '틱'(곧 장전)
            shotsFired++;
            const FL = FEEL[W.id] || FEEL0;
            if (vmFlash && vmStar && vmGlow) {
              vmFlash.visible = vmStar.visible = vmGlow.visible = true; vmFlashT = Math.min(0.05, 0.034 * FL.fd); vmFlashFresh = true; vmFlashAge = 0;   // 60fps 에서 2장(샷건·저격총 3장)
              // 12/22 크기는 화면 높이 기준(총구가 눈앞인 권총도 같은 크기), 조준점까지 거리의 0.7배를 넘지 않음 → 조준점·상대를 덮지 않음
              vm.updateMatrixWorld(true); if (!_mA) { _mA = new THREE.Vector3(); _mB = new THREE.Vector3(); }
              const a0 = _mA.copy(vmMuzzle).applyMatrix4(vm.matrixWorld).applyMatrix4(camera.matrixWorldInverse), md = 2 * Math.max(0.05, -a0.z) * Math.tan(camera.fov * Math.PI / 360) / (vm.scale.x || 1);
              a0.applyMatrix4(camera.projectionMatrix); const a1 = _mB.copy(vmMuzzle); a1.z -= 0.3; a1.applyMatrix4(vm.matrixWorld).project(camera);
              const ads = adsAmt > 0.5, dc = Math.hypot(a0.x * camera.aspect, a0.y) / 2, R = Math.min(FL.fr * (ads ? 0.8 : 1) * (Q.noPost ? 1.4 : 1) * (0.84 + Math.random() * 0.42), ads ? Math.max(0.1, Math.min(0.16, FL.fr * 0.95)) * (0.85 + Math.random() * 0.3) : dc * 0.72), rn = () => Math.random() - 0.5, sd = Math.random() < 0.5 ? -1 : 1, hot = flashHot();
              const cell = (m, v) => { const f = Math.random() < 0.5, t = m.material.map; t.repeat.x = f ? -0.25 : 0.25; t.offset.set((v + (f ? 1 : 0)) / 4, FL.fk / 4); }, sz = 2 * R * md;
              vmFlashN = (vmFlashN + 1 + Math.floor(Math.random() * 3)) % 4;   // 네 모양 중 지난번과 다른 것
              cell(vmFlash, vmFlashN); cell(vmStar, (vmFlashN + 1 + Math.floor(Math.random() * 3)) % 4);
              // 허리: 총알 나가는 쪽으로, 조준: 옆으로 눕혀 조준점 아래에 머묾. 좌우 뒤집기·길이·너비도 매 발 다르게
              const sa = Math.atan2(a1.y - a0.y, (a1.x - a0.x) * camera.aspect) - Math.PI / 2;
              vmFlash.material.rotation = ads ? sd * (1.05 + Math.random() * 0.4) : sa + rn() * 0.9;
              vmFlash.scale.set(sz * (0.7 + Math.random() * 0.45), sz, 1); vmFlash.material.opacity = ads ? 0.9 : 1; vmFlash.material.color.setScalar(hot);
              // 12/24 재채점: 조준하고 쏘면 불꽃이 총에 다 가려 안 보임 → 총구 양옆으로 갈라져 나오는 짧은 불꽃 두 갈래(총 뒤로 가려짐, 조준점 위로는 안 올라감)
              vmStar.material.depthTest = ads; vmStar.material.rotation = ads ? -sd * (1.1 + Math.random() * 0.45) : Math.random() * 6.283; const s2 = sz * ((ads ? 0.8 : 0.42) + Math.random() * 0.26); vmStar.scale.set(s2 * (ads ? 0.75 : 1), s2, 1); vmStar.material.opacity = ads ? 0.8 : 0.9; vmStar.material.color.setScalar(hot);
              const gs = sz * (1.25 + Math.random() * 0.3); vmGlow.scale.set(gs, gs, 1); vmGlow.material.opacity = ads ? 0.26 : MOBILE ? (Q.noPost ? 0.5 : 0.32) : 0.22;
              if (Q.noPost) { const fc = vmFlash.material.color; fc.setRGB(1.35, 1.02, 0.78); vmStar.material.color.copy(fc); }   // 12/23 12차: 톤 맞춤 없는 폰은 불꽃이 옅은 노랑으로 뭉개짐 → 속은 희고 갈래는 주황
              { const ox = ads ? 0.046 * md : 0, oy = ads ? 0.012 * md : 0; vmFlash.position.set(vmMuzzle.x - sd * ox, vmMuzzle.y + oy, vmMuzzle.z - 0.012); vmStar.position.set(vmMuzzle.x + sd * ox, vmMuzzle.y + oy, vmMuzzle.z - 0.022); }   // 조준 중: 총 옆으로 조금 비켜 두 갈래가 보이게
              heatShot(FL);
              vmLit = Math.min(2, FL.li / 9);
            }
            if (W.noEject) {} else if (!W.cycle) ejectCasing(); else setTimeout(ejectCasing, 280);   // 리볼버는 탄피를 안 뱉음
            fx.flashT = 0.02 * FL.fd; fx.flashFresh = true; fx.flashLight.intensity = MOBILE ? 0 : FL.li * 0.55; fx.flashLight.distance = 10;   /* 12/22 재채점: 불빛이 벽 전체를 주황으로 덮음 → 세기 0.55배, 닿는 거리 14→10m */ GN_FLASH.value = MOBILE ? 0 : 1;   // 쏠 때 주변을 한 프레임 밝힘(총마다 세기 다름)
            pendOwn = { shots: e.shots, pel: !!W.pellets }; smkFL = FL;   // 총알 줄·불빛은 반동으로 들린 총구 자리에서(updateFighters), 연기는 불꽃이 꺼진 뒤(updateCamera)
            for (const s of e.shots) if (s.kind === "collider" || (s.kind === "terrain" && !(s.y < 0.12 && S.heightAt(st.world, s.x, s.z) < 0.05))) bulletHole(s.x, s.y, s.z, e.ox, e.oy, e.oz, s.kind === "terrain");   // 물에는 자국 없음
            if (W.cycle === "pump") setTimeout(() => A && A.casing && A.casing("shell", 0.05), 300);   // 12/26 BK '저격은 총알 튀는 소리가 아니라 찰칵': 저격총의 탄피 '팅' 소리 뺌
          } else {
            const dist = Math.hypot(f.x - ex, f.z - ez);
            if (A && A.shootDir && player.alive) { const d3 = dirTo(f.x, f.y, f.z); A.shootDir(W.audio, dist, d3.pan, d3.back, d3.thru); } else A && A.shootAt(W.audio, dist);
            // 총알 줄 시작점: 이번 그림에서 그 사람이 그려진 총구(차가 달리는 중이면 한 그림 전 자리와 0.3~0.7m 차이) → updateFighters 끝에서 그음
            if (dist < 160) pendTr.push({ fv, dist, ox: e.ox, oy: e.oy - 0.25, oz: e.oz, shots: e.shots });
            for (const s of e.shots) {
              // 옆을 스친 총알
              if (player.alive && s.tgt !== ME) {
                const dx = s.x - e.ox, dy = s.y - e.oy, dz = s.z - e.oz, L = Math.hypot(dx, dy, dz) || 1;
                const t = ((ex - e.ox) * dx + (ey - e.oy) * dy + (ez - e.oz) * dz) / (L * L);
                if (t > 0 && t < 1) {
                  const cx = e.ox + dx * t - ex, cy = e.oy + dy * t - ey, cz = e.oz + dz * t - ez, cd = Math.hypot(cx, cy, cz);
                  if (cd < 2.2) { const pan = Math.sin(Math.atan2(-cx, -cz) - yaw); A && A.whiz && A.whiz(-pan, 1 - cd / 2.2); }
                }
              }
            }
          }
          const nearMe = Math.hypot(e.ox - ex, e.oz - ez) < 120;
          if (nearMe) for (const s of e.shots) {
            const n = e.shots.length > 1 ? 2 : 7;
            // 맞은 곳마다 다르게(12/13 BK '무기들 이펙트도 확인'): 물 = 물보라, 모래·흙 = 먼지, 나무 = 나뭇조각, 돌 = 돌가루 + 불티, 쇠·차 = 밝은 불티
            // 12/21 손맛 2차: 맞은 곳에 '번쩍'(빛 점 1개, 0.06초) + 흙은 위로 솟는 먼지 줄기(PC만, 폰은 그리기 수 아낌) — 모두 이미 있는 풀(불티·먼지)에서 빌려 씀
            const hard = s.kind === "veh" || (s.kind === "collider" && (IMPACT[s.tag] || "stone") !== "plant");
            if (hard && e.shots.length < 4) spark(s.x, s.y, s.z, (IMPACT[s.tag] === "metal" || s.kind === "veh") ? "#fff6dc" : "#ffe7b8", 1, 0.1, IMPACT[s.tag] === "wood" ? 0.22 : 0.3, 0.06, 0);
            if (!MOBILE && s.kind === "terrain" && !(s.y < 0.12 && S.heightAt(st.world, s.x, s.z) < 0.05) && (e.shots.length < 4 || Math.random() < 0.35)) puff(s.x, s.y, s.z, s.y < 2.2 ? "#d8c49a" : "#8a7956", 1, 0.3, 2.4);
            if (s.kind === "terrain" && s.y < 0.12 && S.heightAt(st.world, s.x, s.z) < 0.05) { puff(s.x, 0.05, s.z, "#f4fbff", 2, 0.5, 1.6); spark(s.x, 0.05, s.z, "#e8f6ff", n, 3.2, 0.06, 0.5, -12); }
            else if (s.kind === "terrain") { puff.hit(s.x, s.y + 0.04, s.z, s.y < 2.2 ? "#cbb98e" : "#86734f", 1.15); spark(s.x, s.y, s.z, s.y < 2.2 ? "#d8c08a" : "#6f5a3a", n, 3, 0.07, 0.45, -9); }
            else if (s.kind === "veh") { spark(s.x, s.y, s.z, "#fff1c4", n, 6, 0.05, 0.22, -4); spark(s.x, s.y, s.z, "#ffb04a", 2, 3, 0.07, 0.3, -6); }
            else if (s.kind === "collider") {
              const m = IMPACT[s.tag] || "stone";
              if (m === "wood") { puff.hit(s.x, s.y, s.z, "#a8906c", 0.75); spark(s.x, s.y, s.z, "#a8835a", n, 3.2, 0.07, 0.55, -10); }
              else if (m === "metal") { spark(s.x, s.y, s.z, "#fff1c4", n, 6, 0.05, 0.22, -4); spark(s.x, s.y, s.z, "#ffb04a", 2, 3, 0.07, 0.3, -6); }
              else if (m === "plant") { puff.hit(s.x, s.y, s.z, "#7d8a55", 0.7); spark(s.x, s.y, s.z, "#6f8a3a", Math.ceil(n / 2), 2.2, 0.07, 0.6, -5); }
              else { puff.hit(s.x, s.y, s.z, "#a8a092", 0.9); spark(s.x, s.y, s.z, "#ffd38a", Math.ceil(n / 3), 4.5, 0.05, 0.2); spark(s.x, s.y, s.z, "#8f877a", Math.ceil(n / 2), 3, 0.06, 0.5, -9); }
            }
            else if (s.kind === "fighter") { puff.hit(s.x, s.y, s.z, "#b8ab88", 0.8); if (s.head) spark(s.x, s.y, s.z, "#ffe9a0", n + 1, 3.5, 0.06, 0.28, -4); else spark(s.x, s.y, s.z, "#8d8468", n, 2.4, 0.05, 0.4, -8); }   // 12/24: 청록 빛점(공상 과학 느낌) → 군복 먼지와 천 조각, 머리는 철모 불티
          }
          break;
        }
        case "arrow": arrowFly(e); if (e.f === ME) { A && A.shoot(S.WEAPONS[e.w].audio); recoil(S.WEAPONS[e.w]); BOWA.shotT = 0; shotsFired++; } else { const f = st.fighters[e.f], fv = fighterVis[e.f], dist = Math.hypot(f.x - ex, f.z - ez); if (fv) fv.kick = 1; if (A && A.shootDir && player.alive) { const d3 = dirTo(f.x, f.y, f.z); A.shootDir("bow", dist, d3.pan, d3.back, d3.thru); } } break;
        case "arrowHit": arrowLand(e, A); break;
        case "swing": if (e.f === ME) { OARA.t = 0; OARA.hit = 0; reloadAnim = 0; } if (A && A.oarSwing) A.oarSwing(e.f === ME ? 0 : Math.hypot(st.fighters[e.f].x - ex, st.fighters[e.f].z - ez)); break;
        case "swingHit": {
          if (e.f === ME && e.hit) { OARA.hit = 1; camShake = Math.min(0.5, camShake + 0.16 * CALM); pitchKick = Math.min(0.35, pitchKick + 0.01); yawKick += 0.014; }
          if (e.hit) { const d = Math.hypot(e.x - camera.position.x, e.z - camera.position.z); if (A && A.oarHit) A.oarHit(e.hit, d); if (e.hit === 2) { spark(e.x, e.y, e.z, "#c9b48a", MOBILE ? 5 : 10, 2, 0.03, 0.6, -7); puff(e.x, e.y, e.z, "#b9a88a", 2, 0.4, 0.5); } }
          break;
        }
        case "flashPop": flashPop(e, A); break;
        case "punch": if (e.f === ME) { reloadAnim = 0; punchT = 0.24; ACT.punchN++; ACT.punchHook = ACT.punchN % 2 === 0; vmSpring.vz -= 1.2; pitchKick = Math.min(0.35, pitchKick + 0.012); yawKick += 0.01; camShake = Math.min(0.5, camShake + 0.08); if (!e.hit) SFX.swish(); } break;
        case "hit": {
          const fv = fighterVis[e.tgt];
          if (fv && fv.rig && e.tgt !== ME) fv.rig.playHit();
          if (e.att === ME && e.tgt !== ME) {
            // 12/15 손맛: 연속 맞힘은 '틱'이 반음씩 오름, 조끼 맞힘 '톡' + 파란 표시, 조끼가 깨지면 '차랑' + 밝은 파란 조각
            xpLastHit[e.tgt] = st.time;
            const now = performance.now(); hitStreak = now - hitLastT < 450 ? hitStreak + 1 : 0; hitLastT = now;
            const tg = st.fighters[e.tgt], brk = !e.zone && (arSeen[e.tgt] || 0) > 0 && tg && tg.armor <= 0;
            if (brk) arSeen[e.tgt] = 0;
            A && (A.hitIsle ? A.hitIsle(e.head, hitStreak, e.armor, e.pen) : A.hit(e.head, hitStreak));
            A && A.hitTickIsle && A.hitTickIsle(e.head, e.armor && !e.head, hitStreak);   // 12/21 손맛 2차: 둔한 '퍽' 위에 또렷한 '틱'을 겹침
            if (brk) { A && A.armorBreak && A.armorBreak(); if (e.x != null) spark(e.x, e.y, e.z, "#bfe6ff", MOBILE ? 8 : 12, 3.2, 0.07, 0.5, -8); }
            else if (e.armor && !e.head) A && A.armorHit && A.armorHit();
            hitMarker(e.head ? "head" : brk ? "brk" : (e.armor ? "ar" : "") + (e.leg ? " leg" : ""));   // 12/26 다리: 표시와 숫자가 조금 작고 옅음
            if (e.x != null) dmgNumber(e.x, e.y + 0.3, e.z, e.dmg, e.head ? "head" : (e.armor || brk ? "ar" : "") + (e.leg ? " leg" : ""));
          }
          if (e.tgt === ME) {
            hurtFlash = Math.min(1, hurtFlash + e.dmg / 40);
            if (e.zone) { const hb = document.querySelector("#status .bar.hp"); hb.classList.remove("flash"); void hb.offsetWidth; hb.classList.add("flash"); }
            if (!e.zone) { const a = st.fighters[e.att]; if (a) hurtArc(a.x, a.z); if (A && A.hurtIsle) A.hurtIsle(e.dmg, e.head); else SFX.hurt(); camShake = Math.min(0.5, camShake + 0.12); }
          }
          break;
        }
        case "kill": {
          if (e.att === ME && e.tgt !== ME && S.WEAPONS[e.w] && !st.range && !(st.teamMode && st.fighters[e.tgt] && st.fighters[e.tgt].team === player.team)) xpGk[e.w] = (xpGk[e.w] | 0) + 1;   // 12/26 총별 숙련도
          if (e.att !== ME && e.tgt !== ME && xpLastHit[e.tgt] != null && st.time - xpLastHit[e.tgt] <= 15 && !(st.teamMode && st.fighters[e.tgt] && st.fighters[e.tgt].team === player.team)) xpAssists++;
          const fv = fighterVis[e.tgt];
          if (fv && fv.rig) { fv.deadT = 0; fv.fallV = 0; const ok = fv.rig.playDeath(), jp = fv.rig.actions && fv.rig.actions._jp; if (jp) { jp.fadeOut(0.12); fv._jpOn = false; } fv.dieAnim = ok; const g = fv.rig.group; if (!g.visible && fv.f !== player && Math.hypot(fv.f.x - camera.position.x, fv.f.z - camera.position.z) < 80) { g.visible = g.matrixWorldAutoUpdate = true; g.position.set(fv.f.x, fv.f.y, fv.f.z); } }   // _jp: 점프 자세가 쓰러지는 동작과 섞여 공중에 선 채 남던 것(12/24 시험)
          if (st.range) { /* 사격장은 처치 알림 없음 */ }
          else if (e.how === "zone") feed(`<b>${nameOf(e.tgt)}</b> 밀물에 휩쓸림`, e.tgt === ME ? "dead" : "");
          else if (e.how === "bleed") feed(`<b>${nameOf(e.tgt)}</b> 탈락${e.att >= 0 ? ` <span class="w">${nameOf(e.att)}</span>` : ""}`, e.tgt === ME ? "dead" : e.att === ME ? "me" : "");
          else if (st.duel) feed(`<b>${nameOf(e.att)}</b><span class="w">→</span><b>${nameOf(e.tgt)}</b>`, e.att === ME ? "me" : e.tgt === ME ? "dead" : "");
          else feed(`<b>${nameOf(e.att)}</b><span class="w">${wName(e.w)}${e.head ? " · 머리" : ""}</span><b>${nameOf(e.tgt)}</b>`, e.att === ME ? "me" : e.tgt === ME ? "dead" : "");
          if (e.att === ME && e.tgt !== ME) {
            A && (A.killIsle ? A.killIsle(e.head) : A.kill(e.head)); A && A.killTickIsle && A.killTickIsle(e.head); hitMarker("kill");
            killFlash = 1; killFlashOn = true;
            const kf = $("killflash"); if (kf) { kf.classList.toggle("head", !!e.head); kf.style.opacity = "1"; }
            fovKick = Math.min(3.5, fovKick + (e.head ? 2.2 : 1.6));
            camShake = Math.min(0.5, camShake + 0.08);
            if (st.duel) {
              const foeLeft = st.fighters.filter(o => o.alive && o.team !== player.team).length;
              centerMsg(`처치! ${nameOf(e.tgt)}<small>${foeLeft > 0 ? "상대 " + foeLeft + "명 남음" : "라운드 종료!"}</small>`, 2);
            } else if (st.range) { /* 사격장: 점수·맞은 곳은 따로 보여 줌 */ }
            else centerMsg(`처치! ${nameOf(e.tgt)}<small>${st.teamMode ? st.teamsLeft + "팀 남음" : st.aliveCount + "명 남음"}</small>`, 2);
          }
          if (e.tgt === ME) {
            myDeathHow = e.how || ""; selfRig = makeSelfRig(); selfBurst = false;
            if (selfRig) { const ok = selfRig.playDeath && selfRig.playDeath(); }
            deathT = 0.001; mouseDown = false; touch.fire = false;
            if (!st.duel) { inMatch = false; if (document.exitPointerLock) document.exitPointerLock(); showDeathRecap(e); }
          }
          break;
        }
        case "pickup": {
          if (e.f === ME) {
            const p = e.p;
            SFX.pickup();
            if (!(player.reloadT > 0)) { ACT.pickT = 0.5; const A2 = AUD(); A2 && A2.foley && A2.foley("reach"); }   // 12/17 왼손이 집어 듦
            const txt = p.kind === "weapon" ? `${S.WEAPONS[p.w].kind} ${S.WEAPONS[p.w].name} <span style="color:${S.TIERS[p.tier || 0].color}">${S.TIERS[p.tier || 0].name}급</span>` : p.kind === "ammo" ? `${S.AMMO_NAME[p.ammo]} +${p.n}` : p.kind === "vest" ? "방어 조끼 50" : `${S.ITEM_NAME[p.kind]} +${p.n}`;
            if (!st.range) feed(`+ ${txt}`, "me");
          }
          if (!e.p.bench) removePickupVis(e.p);
          break;
        }
        case "reload": if (e.f === ME) { actStart(e); reloadAnim = 1; reloadDur = e.dur; } break;
        case "dry": if (e.f === ME) A && A.dryFire && A.dryFire(); break;
        case "land": if (e.f === ME) { A && A.land && A.land(); landDip = 0.25; } break;
        case "landed": if (e.f === ME) { A && A.land && A.land(); landDip = 0.35; } break;
        case "heal": if (e.f === ME) SFX.tick(); break;
        case "healed": if (e.f === ME) SFX.heal(); break;
        case "swap": if (e.f === ME) equipT = 1; break;
        case "throw": if (e.f === ME) { vmSpring.vz -= 1; vmSpring.vrx += 1.5; SFX.toss(); ACT.throwT = 0.42; } break;
        case "smokePop": {   // 12/16 연막탄 터짐: 피해 없음 → 번쩍·흔들림 없이 '퐁' + 흰 김 한 줌(구름은 st.smokes 로 그림)
          const d = Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z), pan = Math.sin(Math.atan2(-(e.x - camera.position.x), -(e.z - camera.position.z)) - yaw) * -1;
          if (A && A.smokeIsle) A.smokeIsle(d, pan); else SFX.clunk(d);
          puff(e.x, e.y + 0.2, e.z, "#e8eaec", 6, 1.6, 1.6);
          break;
        }
        case "fragBounce": {   // 12/21 바닥별 소리·튐(물 = 첨벙 물보라, 모래 = 흙먼지)
          const d = Math.hypot(e.x - camera.position.x, e.z - camera.position.z);
          SFX.nadeHit(e.s || 0, d);
          if (d < 60) { if (e.s === 4) { puff(e.x, 0.05, e.z, "#f4fbff", 2, 0.6, 1.8); spark(e.x, 0.05, e.z, "#e8f6ff", 6, 3.4, 0.06, 0.55, -12); } else if (e.s === 1) puff(e.x, e.y, e.z, "#e2cf9e", 1, 0.45, 1.2); else if (e.s === 3) spark(e.x, e.y + 0.05, e.z, "#fff1c4", 2, 3, 0.04, 0.2, -6); }
          break;
        }
        case "hop": {   // 12/21 점프 착지 '탁'(바닥별) — 0.35초 총 퍼짐(조준점이 벌어짐)
          const o = st.fighters[e.f]; if (!o) break;
          const so = stepSound(o, 5);
          if (e.f === ME) { landDip = Math.max(landDip, 0.12); AUD() && AUD().stepSurf && (AUD().stepSurf(so.surf, 0), AUD().stepSurf(so.surf, 0)); }
          else { const dd = Math.hypot(o.x - player.x, o.z - player.z); if (dd < 14 && player.alive) { const d3 = dirTo(o.x, o.y, o.z); AUD() && AUD().stepSurf && AUD().stepSurf(so.surf, dd, 14, d3.pan, d3.back, d3.thru); } }
          if (so.surf === "water") puff(o.x, 0.05, o.z, "#f4fbff", 2, 0.7, 1.6);
          break;
        }
        case "boom": {
          const d = Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z);
          const bp = Math.sin(Math.atan2(-(e.x - camera.position.x), -(e.z - camera.position.z)) - yaw) * -1;
          if (A && A.explodeIsle) { A.explodeIsle(d, bp); SFX.duck(d); } else SFX.boom(d, bp);   // 12/16 BK '폭발 소리 올려 줘': 더 묵직한 새 소리(audio.js)
          blastAt(e.x, e.y, e.z, 0);
          fx.flashLight.position.set(e.x, e.y + 1.2, e.z); fx.flashLight.intensity = 34; fx.flashLight.distance = 26; fx.flashT = 0.14; fx.flashFresh = true;
          // 화면 흔들림: 가까울수록 세게(제곱으로 줄어듦), 25m 밖은 없음, 위로 0.75
          const kk = Math.max(0, 1 - d / 26); camShake = Math.min(0.75, camShake + kk * kk * 0.7);
          break;
        }
        // 탈것(island-sim.js): 맞음 표시·부서짐(연기 + 밝은 조각, 불·피 없음)·치임
        case "vHit": if (e.att === ME) { hitMarker(""); A && A.hit && A.hit(false); if (e.x != null && e.dmg >= 1) dmgNumber(e.x, e.y + 0.2, e.z, e.dmg, "ar"); } break;
        case "vBoom": {
          SFX.boom(Math.hypot(e.x - camera.position.x, e.y - camera.position.y, e.z - camera.position.z), 0); blastAt(e.x, e.y + 0.6, e.z, 1);
          spark(e.x, e.y + 1.0, e.z, "#fff2c8", 26, 6, 0.22, 1.1, -7);
          spark(e.x, e.y + 0.8, e.z, "#c9d3c0", 18, 4.5, 0.18, 1.3, -8);
          puff(e.x, e.y + 1.0, e.z, "#5a5a5a", 9, 3.6, 2.2);
          puff(e.x, e.y + 0.6, e.z, "#d8d2c0", 4, 2.6, 0.8);
          fx.flashLight.position.set(e.x, e.y + 1.5, e.z); fx.flashT = 0.15;
          const d = Math.hypot(e.x - ex, e.z - ez); camShake = Math.min(0.8, camShake + Math.max(0, 1 - d / 30) * 0.5);
          const v = st.vehicles[e.v];
          if (v) feed(`${e.att >= 0 ? `<b>${nameOf(e.att)}</b> ` : ""}<span class="w">${v.kind === "jeep" ? "지프" : "오토바이"} 부서짐</span>`, e.att === ME ? "me" : "");
          break;
        }
        case "vEnter": { const vv = st.vehicles[e.v], fd = st.fighters[e.f]; if (vv && fd && window.ISLE_VEH && window.ISLE_VEH.clunk) window.ISLE_VEH.clunk(vv.kind, e.f === ME ? 0 : Math.hypot(fd.x - camera.position.x, fd.z - camera.position.z)); } if (e.f === ME) { if (!MOBILE || e.seat !== 0) centerMsg(e.seat === 0 ? "운전석<small>운전 중엔 못 쏨 · 뒷자리는 쏠 수 있음</small>" : "뒷자리<small>쏠 수 있음</small>", 1.6, "veh", 1); } break;
        case "vExit": { const vv = st.vehicles[e.v], fd = st.fighters[e.f]; if (vv && fd && window.ISLE_VEH && window.ISLE_VEH.clunk) window.ISLE_VEH.clunk(vv.kind, e.f === ME ? 0 : Math.hypot(fd.x - camera.position.x, fd.z - camera.position.z)); } if (e.f === ME) { if (centerKind === "veh") clearCenter(); if (e.forced) camShake = Math.min(0.6, camShake + 0.3); } break;
        case "vRun": if (e.tgt === ME) camShake = Math.min(0.6, camShake + 0.3); break;
        case "zone": {
          if (e.stage === "shrink") { showBanner("밀물이 들어옵니다", `물이 ${Math.round(e.t)}초 동안 차오릅니다 · 하얀 원 안으로`, 4); SFX.zone(); }
          else showBanner("다음 밀물 자리가 정해졌습니다", `${Math.round(e.t)}초 뒤 물이 차오릅니다 · 지도의 하얀 원`, 3.5);
          break;
        }
        case "end": break;
        case "down": {
          const fv = fighterVis[e.tgt], tg = st.fighters[e.tgt];
          if (tg) { tg.downed = true; if (fv && fv.rig) fv.rig.playHit(); }
          feed(e.how === "zone" ? `<b>${nameOf(e.tgt)}</b> 밀물에 쓰러짐` : `<b>${nameOf(e.att)}</b><span class="w">${wName(e.w)}</span><b>${nameOf(e.tgt)}</b> 쓰러뜨림`, e.att === ME ? "me" : (e.tgt === ME || (tg && tg._mate)) ? "dead" : "");
          if (e.att === ME) { A && A.hit(true); hitMarker("kill"); centerMsg(`쓰러뜨림! ${nameOf(e.tgt)}<small>동료가 살리기 전에 마무리</small>`, 2); }
          if (e.tgt === ME) { myDown = { att: e.att, w: e.w, how: e.how }; hurtFlash = 1; mouseDown = false; touch.fire = false; }   // 안내는 가운데 큰 알림(#downbig)이 맡음
          else if (tg && tg._mate && !(player && player.downed)) centerMsg(`${tg.name} 쓰러짐!<small>${MOBILE ? "옆에서 '살리기'를" : "옆에서 E 를"} ${S.REVIVE_T}초 누르고 있으면 일어나요</small>`, 2.5);
          break;
        }
        case "revived": {
          const tg = st.fighters[e.f]; if (tg) { tg.downed = false; tg.reviveT = 0; tg.revivedOnce = true; }
          feed(`<b>${nameOf(e.f)}</b> 일어남 <span class="w">${nameOf(e.by)} 덕분</span>`, e.f === ME || e.by === ME ? "me" : "");
          if (e.by === ME) { centerMsg(`살렸어요! ${nameOf(e.f)}<small>한 판에 1번만 살릴 수 있어요</small>`, 2.0); SFX.heal(); xpRevives++; }
          if (e.f === ME) { centerMsg("다시 일어났어요!<small>부활 완료 · 다음 쓰러짐은 바로 탈락</small>", 2.2); SFX.heal(); }
          break;
        }
        case "teamOut": if (st.teamMode && e.team !== player.team) feed(`팀 하나 탈락 · ${st.teamsLeft}팀 남음`); break;
      }
    } catch (err) { oops("사건 " + e.type, err, false); } }
    for (const f of st.fighters) arSeen[f.id] = f.armor;
  }
  function muzzleWorld() {
    const v = new THREE.Vector3();
    if (vm && vmMuzzle && adsAmt < 0.9) { vm.updateMatrixWorld(true); v.copy(vmMuzzle).applyMatrix4(vm.matrixWorld); }
    else v.set(player.x, S.eyeOf(player) - 0.1, player.z);
    return v;
  }
  // 반동 무늬(판 값)를 사진기에: 조준점이 다음 발이 갈 곳을 가리킴. 칸이 한 발씩 뛰므로 아주 짧게(약 25ms) 따라감
  const rcShow = [0, 0], _rcv = [0, 0];
  let viewPunch = 0;
  function rcTarget(f) { const s = f && f.slots[f.cur]; if (!s || !(f.rcK > 0)) { _rcv[0] = _rcv[1] = 0; return _rcv; } return S.recoilAt(s.w, f.rcK, f.rcMul || 1, _rcv); }
  function rcUpdate(dt) { const t = rcTarget(player), k = Math.min(1, dt * (Math.abs(t[0]) < Math.abs(rcShow[0]) - 1e-4 ? 11 : 40)); rcShow[0] += (t[0] - rcShow[0]) * k; rcShow[1] += (t[1] - rcShow[1]) * k;   /* 내려올 땐 부드럽게(12/17 감독: 뚝 떨어짐) */ viewPunch *= Math.exp(-dt * 22); }
  function kickRecover(dt) { pitchKick = Math.max(0, pitchKick - dt * (0.9 + pitchKick * 3)); yawKick *= Math.max(0, 1 - dt * 6); }
  const IMPACT = { crate: "wood", house: "wood", barn: "wood", shed: "wood", warehouse: "wood", pier: "wood", rack: "wood", planks: "wood", plank: "wood", wooddoor: "wood", stall: "wood", furn: "wood", fence: "wood", post: "wood", boat: "wood", bale: "plant", palm: "plant", tree: "plant",
    barrel: "metal", drum: "metal", tower: "metal", lamp: "metal", mast: "metal", panel: "metal", rock: "stone", block: "stone", lighthouse: "stone", well: "stone", dome: "stone", salt: "stone", sack: "plant" };
  // ───────── 쓰러짐 잘 보이게(12/13 BK): 내가 쓰러지면 가운데 큰 알림 + 버틸 시간 고리, 동료가 쓰러지면 벽 너머 60m 안 표시·화면 가장자리 화살표·살리는 고리 ─────────
  const RING_C = 2 * Math.PI * 52;
  const downEls = new Map();   // 동료 id → { el, ring, d }
  function ringSet(el, k) { el.style.strokeDashoffset = (RING_C * (1 - Math.max(0, Math.min(1, k)))).toFixed(1); }
  function updateDownUI(f, mateDown) {
    const TM = st.teamMode, big = $("downbig"), rr = $("revring");
    if (!big) return;
    // ① 내가 쓰러짐
    const meDown = TM && f.alive && f.downed;
    big.classList.toggle("hidden", !meDown);
    if (meDown) {
      $("progress").classList.add("hidden");
      if (centerT > 0) { centerT = 0; $("center-msg").classList.remove("on"); }   // 다른 안내(동료 쓰러짐 등)가 큰 알림과 겹치지 않게
      const rv = f.revBy >= 0, sec = Math.max(0, Math.ceil(f.hp * S.BLEED / 100));
      big.classList.toggle("rv", rv); big.classList.toggle("low", !rv && sec <= 10);
      ringSet(big.querySelector(".fg"), rv ? f.reviveT / S.REVIVE_T : f.hp / 100);
      setHTML("downsec", rv ? "+" : String(sec));
      setHTML("downt1", rv ? "동료가 살리는 중…" : "쓰러짐");
      setHTML("downt2", rv ? "그대로 있으면 곧 일어나요" : (MOBILE ? "동료가 '살리기'를 4초 누르면 살아나요" : "동료가 E를 4초 누르면 살아나요"));
    }
    // ② 내가 동료를 살리는 중: 조준점 둘레 고리
    const reviving = TM && mateDown && f.input.revive && mateDown.reviveT > 0;
    rr.classList.toggle("hidden", !reviving);
    if (reviving) { ringSet(rr.querySelector(".fg"), mateDown.reviveT / S.REVIVE_T); $("progress").classList.add("hidden"); setHTML("revname", `살리는 중 · ${mateDown.name}`); }   // 고리가 막대 대신
    // ③ 쓰러진 동료 표시(벽 너머, 60m 안) / 화면 밖이면 가장자리 화살표
    const seen = new Set();
    if (TM && f.alive && !f.downed && !spectate) for (const o of st.fighters) {
      if (o === f || !o.alive || !o.downed || o.team !== f.team) continue;
      const d = Math.hypot(o.x - camera.position.x, o.z - camera.position.z); if (d > 60) continue;
      seen.add(o.id);
      let E = downEls.get(o.id);
      if (!E) {
        const el = document.createElement("div"); el.className = "downmate";
        el.innerHTML = `<svg viewBox="0 0 120 120"><circle class="bg" cx="60" cy="60" r="52"/><circle class="fg" cx="60" cy="60" r="52"/></svg><i>✚</i><b></b><span class="arw"></span>`;
        $("hud").appendChild(el); E = { el, fg: el.querySelector(".fg"), b: el.querySelector("b"), arw: el.querySelector(".arw"), key: "" }; downEls.set(o.id, E);
      }
      const p = project(o.x, o.y + 1.1, o.z), W = VW, H = VH, m = MOBILE ? 46 : 40;
      let x = p.x, y = p.y, edge = false, ang = 0;
      if (!p.ok || x < m || x > W - m || y < m || y > H - m) {   // 화면 밖·뒤: 방향만 가장자리에
        const yawTo = Math.atan2(-(o.x - camera.position.x), -(o.z - camera.position.z));
        let a = yawTo - yaw; a = angWrap(a);
        const dx = -Math.sin(a), dy = -Math.cos(a), cx = W / 2, cy = H / 2;
        const mm = m + 30, k = Math.min((W / 2 - mm) / Math.max(1e-3, Math.abs(dx)), (H / 2 - mm) / Math.max(1e-3, Math.abs(dy)));
        x = cx + dx * k; y = cy + dy * k; edge = true; ang = Math.atan2(dy, dx);
      }
      E.el.style.transform = `translate(${x.toFixed(0)}px, ${y.toFixed(0)}px)`;
      E.el.classList.toggle("edge", edge); E.el.classList.toggle("rv", o.revBy >= 0);
      if (edge) E.arw.style.transform = `rotate(${(ang * 180 / Math.PI).toFixed(0)}deg) translateX(32px)`;
      ringSet(E.fg, o.revBy >= 0 ? o.reviveT / S.REVIVE_T : o.hp / 100);
      const key = Math.round(d) + "|" + o.name; if (E.key !== key) { E.key = key; E.b.textContent = `${o.name} ${Math.round(d)}m`; }
    }
    for (const [id, E] of downEls) if (!seen.has(id)) { E.el.remove(); downEls.delete(id); }
  }
  function recoil(W) {
    const rz = W.recZ || 0.1, rr = W.recRot || 0.1, side = Math.random() - 0.5;
    vmSpring.z = Math.min(rz * 1.9, vmSpring.z + rz * 0.85); vmSpring.vz += rz * 9;
    vmSpring.rx = Math.min(rr * 1.9, vmSpring.rx + rr * 0.7); vmSpring.vrx += rr * 11;
    vmSpring.vry += side * rr * 6; vmSpring.vrz += (Math.random() - 0.5) * rr * 9;
    const F = FEEL[W.id] || FEEL0;
    vmSpring.y = Math.min(F.up * 1.6, vmSpring.y + F.up * 0.5); vmSpring.vy += F.up * 14;
    vmSpring.vx += (Math.random() - 0.5) * F.side * 30;
    // 12/21 손맛 2차: 총 종류마다 다른 '탁' — 쏜 순간 바로 뒤로·위로 꺾이고(첫 그림에 보이게) 오른쪽으로 살짝 비틀린 뒤 용수철로 돌아옴. 조준 중엔 비틀림 절반
    const ak = 1 - adsAmt * 0.5, rs = Math.random() < 0.8 ? 1 : -1;
    vmSpring.z = Math.min(rz * 2.4, vmSpring.z + rz * 0.35 * (F.back - 0.6)); vmSpring.vz += rz * 6 * F.back;
    vmSpring.rx = Math.min(rr * 2.2 + F.flip, vmSpring.rx + F.flip * 0.45 * ak); vmSpring.vrx += F.flip * 9 * ak;
    vmSpring.rz = Math.max(-0.25, Math.min(0.25, vmSpring.rz - rs * F.roll * 0.4 * ak)); vmSpring.vrz -= rs * F.roll * (8 + Math.random() * 4) * ak;
    const SH = CALM * (MOBILE ? 0.6 : 1);   // 폰은 화면이 작아 흔들림을 덜(멀미 방지)
    fovKick = Math.min(4, fovKick + F.fov * 1.4 * SH);
    vmSnap = Math.min(F.back * 1.5, vmSnap * 0.5 + F.back);   // 12/22: 쏜 그림에 바로 보이는 '탁'(연사 중엔 반쯤 쌓임)
    shotRoll = Math.max(-0.03, Math.min(0.03, shotRoll + (Math.random() < 0.5 ? -1 : 1) * 0.006 * F.back * F.shake * SH));
    // 12/17: 총알이 가는 반동은 판(island-sim 고정 무늬, f.rcK)이 정함 → 여기선 조준에 안 들어가는 순간 '탁' 떨림만(사진기 그림)
    viewPunch = Math.min(0.06, viewPunch + W.recPitch * 0.22 * (adsAmt > 0.5 ? 0.6 : 1) * SH);
    camShake = Math.min(0.3, camShake + rz * 0.25 * F.shake * SH);
  }

  // ───────── 미니맵 ─────────
  let mapBase = null;
  // 12/27 밀물전 미니맵: 맨 위에 보이는 면(지붕·난간·길)의 높이와 재질로 칠하고, 물이 0.2m 오를 때마다 잠긴 곳을 다시 칠함
  const TMAP_COL = { sand: [214, 186, 138], cobble: [186, 172, 148], stone: [168, 160, 148], adobe: [226, 190, 142], adobe2: [206, 164, 116], planks: [158, 118, 78], crate: [146, 108, 70], rubble: [176, 156, 128], tin: [138, 150, 156], sack: [190, 168, 126], tank: [120, 146, 158], white: [226, 222, 212], concrete: [158, 160, 158], rust: [150, 92, 62], hull: [70, 104, 128], paintm: [82, 118, 110], contain: [64, 112, 128], metal: [132, 140, 144], boat: [122, 90, 62], grass: [122, 142, 84] };
  function tideMapBase(w) {
    const D = S.DUEL_MAPS[w.tide], R = 3, X0 = -Math.min(88, D.hw + 26), Z0 = -Math.min(68, D.hd + 26), nx = Math.round(-X0 * 2 * R), nz = Math.round(-Z0 * 2 * R);
    const T = new Float32Array(nx * nz), C = new Float32Array(nx * nz * 3), gA = TMAP_COL[D.gmat[0]] || TMAP_COL.sand, gB = TMAP_COL[D.gmat[1]] || TMAP_COL.stone;
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, x = X0 + (i + 0.5) / R, z = Z0 + (j + 0.5) / R, h = T[k] = S.heightAt(w, x, z), p = D.paint ? D.paint(x, z, h) : [0, 1, 0], a = Math.max(0, Math.min(1, p[0] || 0)), gr = Math.max(0, Math.min(1, p[2] || 0)) * 0.8;
      for (let q = 0; q < 3; q++) C[k * 3 + q] = (gA[q] + (gB[q] - gA[q]) * a) * (1 - gr) + TMAP_COL.grass[q] * gr;
    }
    const L = w.colliders.filter(c => !c.hid && !c.fl && c.m && TMAP_COL[c.m]).sort((a, b) => a.y1 - b.y1);
    for (const c of L) {
      const e = c.t === "cyl" ? c.r : 0, ex = e || Math.abs(c.hw * c.cos) + Math.abs(c.hd * c.sin), ez = e || Math.abs(c.hw * c.sin) + Math.abs(c.hd * c.cos), P = c.col && typeof c.col === "string" && c.m !== "none" ? [1, 3, 5].map(q => parseInt(c.col.slice(q, q + 2), 16)) : TMAP_COL[c.m];
      for (let j = Math.max(0, Math.floor((c.z - ez - Z0) * R)); j <= Math.min(nz - 1, Math.ceil((c.z + ez - Z0) * R)); j++) for (let i = Math.max(0, Math.floor((c.x - ex - X0) * R)); i <= Math.min(nx - 1, Math.ceil((c.x + ex - X0) * R)); i++) {
        const x = X0 + (i + 0.5) / R, z = Z0 + (j + 0.5) / R, dx = x - c.x, dz = z - c.z;
        if (e ? dx * dx + dz * dz > e * e : Math.abs(dx * c.cos - dz * c.sin) > c.hw + 0.05 || Math.abs(dx * c.sin + dz * c.cos) > c.hd + 0.05) continue;
        const y = S.topAt(c, x, z), k = j * nx + i; if (y < T[k]) continue; T[k] = y;
        const st = c.st && ((c.rp[0] ? i : j) % 3 === 0) ? 0.82 : 1; C[k * 3] = P[0] * st; C[k * 3 + 1] = P[1] * st; C[k * 3 + 2] = P[2] * st;   // 층계는 줄무늬
      }
    }
    // 북서쪽 빛: 높은 면은 밝게, 높은 것 바로 남동쪽은 그늘
    const lo = D.tide[0][1], hi = Math.max(...L.map(c => c.y1), 1), px = new Uint8ClampedArray(nx * nz * 4);
    for (let j = 0; j < nz; j++) for (let i = 0; i < nx; i++) {
      const k = j * nx + i, h = T[k]; let sh = 0;
      for (let q = 1; q <= 5; q++) { const a = i - q, b = j - q; if (a < 0 || b < 0) break; if (T[b * nx + a] - h > q * 0.45) { sh = 0.34; break; } }
      const ed = i < nx - 1 && j < nz - 1 && (h - T[k + 1] > 0.5 || h - T[k + nx] > 0.5) ? 0.2 : 0, f = (0.72 + 0.34 * Math.max(0, Math.min(1, (h - lo) / (hi - lo)))) * (1 - sh) * (1 - ed);
      px[k * 4] = C[k * 3] * f; px[k * 4 + 1] = C[k * 3 + 1] * f; px[k * 4 + 2] = C[k * 3 + 2] * f; px[k * 4 + 3] = 255;
    }
    const c = document.createElement("canvas"); c.width = nx; c.height = nz;
    mapBase = c; c._t = { T, px, nx, nz, X0, Z0, R, sea: null, g: c.getContext("2d"), img: null }; tideMapSea(w);
  }
  function tideMapSea(w) {
    const t = mapBase && mapBase._t; if (!t || (t.sea != null && Math.abs(t.sea - w.sea) < 0.2)) return; t.sea = w.sea;
    const img = t.img || (t.img = t.g.createImageData(t.nx, t.nz)), a = img.data, s = w.sea; a.set(t.px);
    for (let k = 0, o = 0; k < t.T.length; k++, o += 4) { const d = s - t.T[k]; if (d <= 0.05) continue;
      const q = d < 0.35 ? 0.55 : Math.min(0.94, 0.74 + d * 0.05), sh = Math.max(0, 1 - d / 5); a[o] += (22 + 40 * sh - a[o]) * q; a[o + 1] += (92 + 62 * sh - a[o + 1]) * q; a[o + 2] += (128 + 50 * sh - a[o + 2]) * q; }
    t.g.putImageData(img, 0, 0);
  }
  function buildMinimapBase() {   // 12/21 BK '미니맵 세련되게': 높이 그늘(북서 빛)·등고선·물 깊이·물가 거품·부드러운 경계
    const w = st.world, SZ = w.town ? (MOBILE ? 768 : 1024) : (w.arena || st.duel) ? 384 : MOBILE ? 512 : 768;   // 12/21 큰 지도가 화면 가운데 크게 → 섬 바탕을 더 촘촘히
    const c = document.createElement("canvas"); c.width = c.height = SZ;
    if (w.tide) { tideMapBase(w); return; }   // 밀물전: 위에서 본 지붕·길·물(수위 따라 다시 칠함)
    const g = c.getContext("2d"), img = g.createImageData(SZ, SZ), H = new Float32Array(SZ * SZ);
    for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) H[j * SZ + i] = S.heightAt(w, -w.MAP / 2 + (i + 0.5) / SZ * w.MAP, -w.MAP / 2 + (j + 0.5) / SZ * w.MAP);
    const ss = (a, b, x) => { const t = Math.min(1, Math.max(0, (x - a) / (b - a))); return t * t * (3 - 2 * t); };
    const mix = (A, B, t) => [A[0] + (B[0] - A[0]) * t, A[1] + (B[1] - A[1]) * t, A[2] + (B[2] - A[2]) * t];
    const DEEP = [14, 52, 74], SHAL = [38, 122, 140], SAND = [214, 196, 150], GR1 = [104, 140, 78], GR2 = [72, 108, 62], ROCK = [150, 140, 112], cell = w.MAP / SZ;
    for (let j = 0; j < SZ; j++) for (let i = 0; i < SZ; i++) {
      const k = j * SZ + i, h = H[k];
      let col;
      if (h < 0.15) col = mix(DEEP, SHAL, ss(-7, -0.3, h));
      else { col = mix(SAND, GR1, ss(1.4, 2.6, h)); col = mix(col, GR2, ss(3, 12, h)); col = mix(col, ROCK, ss(11, 15, h)); }
      if (h > -0.6 && h < 0.45) { const f = 1 - Math.abs(h + 0.08) / 0.53; col = mix(col, [236, 244, 238], Math.max(0, f) * 0.55); }   // 물가 거품 띠
      if (h >= 0.15) {   // 북서에서 오는 빛 그늘 + 4 m 등고선
        const hl = H[k - (i > 0 ? 1 : 0)], hr = H[k + (i < SZ - 1 ? 1 : 0)], hu = H[k - (j > 0 ? SZ : 0)], hd = H[k + (j < SZ - 1 ? SZ : 0)];
        const dx = (hr - hl) / (2 * cell), dz = (hd - hu) / (2 * cell), sh = Math.max(-0.35, Math.min(0.35, (dx + dz) * 0.55));
        col = sh >= 0 ? mix(col, [255, 250, 232], sh * 0.55) : mix(col, [20, 30, 24], -sh * 0.9);
        if (h > 2.5 && (Math.floor(h / 4) !== Math.floor(hr / 4) || Math.floor(h / 4) !== Math.floor(hd / 4))) col = mix(col, [30, 40, 30], 0.11);
      }
      const o = k * 4; img.data[o] = col[0]; img.data[o + 1] = col[1]; img.data[o + 2] = col[2]; img.data[o + 3] = 255;
    }
    g.putImageData(img, 0, 0);
    mapShotJob = null;
    if (!w.town && !w.arena && !st.duel && QS.get("mapshot") !== "0" && !SOFT_GPU && !LEAN) mapShotJob = () => {   // 실제 섬을 위에서 찍은 항공사진. 12/22: 재질 번역이 끝난 뒤에 찍음(전엔 판 만들 때 바로 찍느라 번역을 기다리며 몇 초 굳음). 그 전·실패하면 아래 그린 지도
      if (!st || st.world !== w) return;
      const c2 = document.createElement("canvas"); c2.width = c2.height = SZ; const g2 = c2.getContext("2d"); g2.putImageData(img, 0, 0);
      const t0 = performance.now(); if (islandShot(g2, w, SZ, H, img)) { window.__isleMapShotMs = mapShotMs = Math.round(performance.now() - t0); mapBase = c2; }
    };
    if (w.town) { townMapBase(g, w, SZ); mapBase = c; return; }
    if (w.arena) { arenaMapBase(g, w, SZ); mapBase = c; return; }
    const P = v => (v + w.MAP / 2) / w.MAP * SZ;
    // 흙길: 어두운 가장자리 + 밝은 가운데(두 겹)
    g.lineCap = "round"; g.lineJoin = "round";
    for (const [lw, col] of [[3.2, "rgba(70,52,34,.42)"], [1.5, "rgba(226,206,160,.9)"]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      for (const rd of (w.roads || [])) { g.beginPath(); rd.pts.forEach((p, i) => i ? g.lineTo(P(p[0]), P(p[1])) : g.moveTo(P(p[0]), P(p[1]))); g.stroke(); }
    }
    // 건물: 작은 네모(그림자 + 지붕)
    for (const p of w.props) if (p.k === "hut" || p.k === "warehouse" || p.k === "lighthouse" || p.k === "radio" || p.k === "obsdome") {
      const r = p.k === "warehouse" ? 3.2 : 2.3, x = P(p.x), z = P(p.z);
      g.fillStyle = "rgba(0,0,0,.35)"; g.fillRect(x - r + 0.8, z - r + 0.8, r * 2, r * 2);
      g.fillStyle = "#efe6d2"; g.fillRect(x - r, z - r, r * 2, r * 2);
      g.fillStyle = "#b24f3a"; g.fillRect(x - r + 0.6, z - r + 0.6, r * 2 - 1.2, r * 2 - 1.2);
    }
    mapBase = c;
  }
  let mapShotMs = -1, mapShotJob = null;
  function runMapShot() { const j = mapShotJob; mapShotJob = null; if (j && !ctxLost) { try { j(); } catch (e) {} } }
  function islandShot(g, w, SZ, H, base) {   // 12/21: 판 시작 때 한 번만. 기본 화면 버퍼 왼쪽 아래 정사각형에 그리고 곧바로 2D 지도로 옮김(같은 작업 안이라 화면엔 안 남음)
    if (!vis || !vis.mapShot || !renderer) return false;
    const cvs = renderer.domElement, D = Math.min(cvs.width, cvs.height, LEAN ? 512 : 1024);
    if (D < 256) return false;
    const half = w.MAP / 2, cam = new THREE.OrthographicCamera(-half, half, half, -half, 10, 900);
    cam.position.set(0, 450, 0); cam.up.set(0, 0, -1); cam.lookAt(0, 0, 0); cam.updateMatrixWorld(); cam.layers.set(0);
    // 12/22: 안개를 빼거나(null) 사진기에 붙은 빛을 숨기면 같은 재질을 한 벌 더(20여 벌) 번역함 → 안개는 짙기만 0 으로, 빛은 그대로 두고 그림만 숨김
    const hid = []; for (const o of scene.children) if (o !== vis.root && !o.isLight) o.traverse(q => { if (q.visible && (q.isMesh || q.isSprite || q.isPoints || q.isLine)) { q.visible = false; hid.push(q); } });
    const restoreW = vis.mapShot(cam), fog = scene.fog, bg = scene.background, fogD = fog && fog.isFogExp2 ? fog.density : 0;
    const sc = sun.shadow.camera, sh0 = [sc.left, sc.right, sc.top, sc.bottom, sc.far], sp = sun.position.clone(), stp = sun.target.position.clone();
    const pr = renderer.getPixelRatio(), vp = renderer.getViewport(new THREE.Vector4()), sci = renderer.getScissor(new THREE.Vector4()), st0 = renderer.getScissorTest(), au = renderer.shadowMap.autoUpdate;
    let ok = false;
    try {
      if (fog && fog.isFogExp2) fog.density = 0; else scene.fog = null;
      scene.background = new THREE.Color("#0e3a4e");
      Object.assign(sc, { left: -half, right: half, top: half, bottom: -half, far: 1200 }); sc.updateProjectionMatrix();   // 그림자도 섬 전체(나무 그림자가 입체감)
      sun.target.position.set(0, 0, 0); sun.position.set(vis.sunDir.x * 500, vis.sunDir.y * 500, vis.sunDir.z * 500); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
      renderer.shadowMap.autoUpdate = true;
      renderer.setRenderTarget(null);
      renderer.setViewport(0, 0, D / pr, D / pr); renderer.setScissor(0, 0, D / pr, D / pr); renderer.setScissorTest(true);
      renderer.render(scene, cam);
      g.drawImage(cvs, 0, cvs.height - D, D, D, 0, 0, SZ, SZ);
      if (H && base) {   // 바다는 위에서 보면 하늘빛에 허옇게 뜸 → 깊이 색(그린 지도)과 섞어 진한 바다·물가 띠로
        const im = g.getImageData(0, 0, SZ, SZ), a = im.data, b = base.data;
        for (let k = 0; k < SZ * SZ; k++) { const h = H[k]; if (h > 0.6) continue; const t = h < -1.2 ? 0.8 : Math.max(0, Math.min(0.8, (0.6 - h) / 1.8 * 0.8)), o = k * 4;
          a[o] += (b[o] - a[o]) * t; a[o + 1] += (b[o + 1] - a[o + 1]) * t; a[o + 2] += (b[o + 2] - a[o + 2]) * t; }
        g.putImageData(im, 0, 0);
      }
      ok = true;
    } catch (e) { ok = false; }
    finally {
      renderer.setScissorTest(st0); renderer.setScissor(sci); renderer.setViewport(vp); renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = true;
      Object.assign(sc, { left: sh0[0], right: sh0[1], top: sh0[2], bottom: sh0[3], far: sh0[4] }); sc.updateProjectionMatrix();
      sun.position.copy(sp); sun.target.position.copy(stp); sun.target.updateMatrixWorld(); sun.updateMatrixWorld();
      scene.fog = fog; if (fog && fog.isFogExp2) fog.density = fogD; scene.background = bg; restoreW(); for (const o of hid) o.visible = true;
    }
    if (!ok) return false;
    // 길(두 겹)을 위에 얹어 길이 잘 읽히게
    const P = v => (v + half) / w.MAP * SZ;
    g.lineCap = "round"; g.lineJoin = "round";
    for (const [lw, col] of [[2.6, "rgba(60,44,28,.35)"], [1.1, "rgba(236,218,172,.75)"]]) {
      g.strokeStyle = col; g.lineWidth = lw;
      for (const rd of (w.roads || [])) { g.beginPath(); rd.pts.forEach((p, i) => i ? g.lineTo(P(p[0]), P(p[1])) : g.moveTo(P(p[0]), P(p[1]))); g.stroke(); }
    }
    return true;
  }
  function townMapBase(g, w, SZ) {   // 12/22 소금장터 지도를 섬 지도처럼 항공사진 느낌으로(판 시작 때 한 번, 그림판에만): 아스팔트 길·가운뎃줄, 마당·둑 바닥 결, 지붕(종류별 색·용마루 명암·그림자·난간 줄), 느티나무·정자·어시장·컨테이너. 들어가는 집 = 밝은 지붕 + 가는 밝은 테
    const T = w.town, K = SZ / w.MAP, P = v => (v + w.MAP / 2) * K, R = S.rng(20261222), px = Math.max(1, K * 0.55);
    const rect = (r, col) => { g.fillStyle = col; g.fillRect(P(r[0]), P(r[2]), (r[1] - r[0]) * K, (r[3] - r[2]) * K); };
    const X0 = T.quay[0], X1 = T.quay[1], Z0 = T.blocks[0][2], Z1 = T.quay[3];
    // 마을 밖(못 가는 곳)은 어둡게 눌러 마을 모양이 읽히게, 포구 남쪽은 바다 그대로
    g.fillStyle = "#27302f"; g.fillRect(0, 0, SZ, P(Z1 + 1));
    rect([X0, X1, Z0, Z1], "#9d9585");
    for (const b of T.blocks) rect(b, "#a9a08c");
    for (const l of (T.lots || [])) rect(l.r, l.k === "park" ? "#6c6f6e" : "#b7ae9a");
    for (const y of T.yards) rect(y.r, y.lot ? "#b3a78d" : "#b9ae96");
    for (const s of T.streets) rect(s, "#4b4f52");
    rect(T.square, "#b3a78c"); rect(T.quay, "#aba69a");
    g.lineCap = "butt"; g.lineJoin = "miter";
    // 주차 칸 줄 · 마당 돌 결 · 둑 이음 줄(아주 옅게)
    g.lineWidth = px; g.strokeStyle = "rgba(236,232,214,.5)"; g.beginPath();
    for (const l of (T.lots || [])) if (l.k === "park") for (let x = l.r[0] + 4; x < l.r[1] - 3; x += 2.9) { g.moveTo(P(x), P(l.r[2] + 1.5)); g.lineTo(P(x), P(l.r[2] + 6.5)); g.moveTo(P(x), P(l.r[3] - 6.5)); g.lineTo(P(x), P(l.r[3] - 1.5)); }
    g.stroke();
    g.strokeStyle = "rgba(60,50,36,.13)"; g.beginPath();
    for (let x = T.square[0] + 5; x < T.square[1]; x += 5) { g.moveTo(P(x), P(T.square[2])); g.lineTo(P(x), P(T.square[3])); }
    for (let z = T.square[2] + 5; z < T.square[3]; z += 5) { g.moveTo(P(T.square[0]), P(z)); g.lineTo(P(T.square[1]), P(z)); }
    for (let x = X0 + 8; x < X1; x += 8) { g.moveTo(P(x), P(T.quay[2])); g.lineTo(P(x), P(T.quay[3])); }
    g.stroke();
    // 길: 가장자리 연석(밝은 가는 줄) + 넓은 길 가운뎃줄(끊긴 줄)
    g.strokeStyle = "rgba(226,220,204,.55)"; g.lineWidth = px;
    for (const b of T.blocks) g.strokeRect(P(b[0]), P(b[2]), (b[1] - b[0]) * K, (b[3] - b[2]) * K);
    g.strokeRect(P(T.square[0]), P(T.square[2]), (T.square[1] - T.square[0]) * K, (T.square[3] - T.square[2]) * K);
    g.strokeStyle = "rgba(240,226,170,.7)"; g.setLineDash([3 * K, 3.5 * K]); g.beginPath();
    for (const s of T.streets) { const v = (s[1] - s[0]) < (s[3] - s[2]); if (Math.min(s[1] - s[0], s[3] - s[2]) < 8) continue;
      if (v) { g.moveTo(P((s[0] + s[1]) / 2), P(s[2])); g.lineTo(P((s[0] + s[1]) / 2), P(s[3])); } else { g.moveTo(P(s[0]), P((s[2] + s[3]) / 2)); g.lineTo(P(s[1]), P((s[2] + s[3]) / 2)); } }
    g.stroke(); g.setLineDash([]);
    // 둑 끝: 어두운 벽 줄 + 물가 흰 거품 줄
    g.fillStyle = "rgba(30,34,34,.8)"; g.fillRect(P(X0), P(Z1) - px * 0.5, (X1 - X0) * K, px * 1.6);
    g.fillStyle = "rgba(232,244,240,.5)"; g.fillRect(P(X0), P(Z1) + px * 1.4, (X1 - X0) * K, px);
    // 네모 물건(로컬 좌표 → 지도): 그림자는 남동쪽으로 높이만큼
    const quad = (b, x0, x1, z0, z1, dx = 0, dz = 0) => { const c = Math.cos(b.rot || 0), s = Math.sin(b.rot || 0); g.beginPath();
      [[x0, z0], [x1, z0], [x1, z1], [x0, z1]].forEach(([lx, lz], i) => { const X = P(b.x + lx * c + lz * s + dx), Y = P(b.z - lx * s + lz * c + dz); i ? g.lineTo(X, Y) : g.moveTo(X, Y); }); g.closePath(); };
    const box = (o, hw, hd, h, col, edge) => { g.fillStyle = "rgba(18,22,26,.42)"; quad(o, -hw, hw, -hd, hd, h * 0.3, h * 0.3); g.fill(); g.fillStyle = col; quad(o, -hw, hw, -hd, hd); g.fill(); if (edge) { g.strokeStyle = edge; g.lineWidth = px * 0.8; g.stroke(); } };
    const shade = (hex, k) => { const n = parseInt(hex.slice(1), 16), f = v => Math.max(0, Math.min(255, Math.round(v * k))); return `rgb(${f(n >> 16)},${f((n >> 8) & 255)},${f(n & 255)})`; };
    // 길·마당 물건: 좌판 차양·컨테이너·차·뭍에 올린 배
    const AWN = ["#b8493c", "#3f7f96", "#c9a443", "#5c8a58", "#d8d2c2"], CON = ["#9a4a34", "#2f6b78", "#c08a2e", "#55705a", "#7a7d82"];
    for (const o of T.it) {
      if (o.k === "stall") box(o, 1.5, 0.8, 2.2, AWN[o.col % 5]);
      else if (o.k === "container") box(o, 1.22, 3.05, 2.6 * (o.n || 1), CON[(o.col || 0) % 5], "rgba(20,24,26,.5)");
      else if (o.k === "truck") box(o, 1.1, 3.1, 2.4, ["#d9d4c6", "#4f7a8c", "#a7533f", "#6d7a52", "#c9b26a"][(o.col || 0) % 5]);
      else if (o.k === "van") box(o, 0.9, 2.35, 1.9, "#d6d1c4");
      else if (o.k === "dryboat") box(o, 1.0, 2.8, 1.0, ["#d8cfb8", "#5d8fa0", "#b6573f", "#e2dccb"][(o.c || 0) & 3]);
      else if (o.k === "saltstack") box(o, 1.5, 0.78, 1.2, "#e4e0d2");
      else if (o.k === "jars") box(o, 1.36, 0.84, 0.9, "#7a5236");
      else if (o.k === "cart") box(o, 1.0, 0.6, 1.1, "#a8845a");
      else if (o.k === "swall" || o.k === "hedge") box(o, o.hw, o.k === "hedge" ? 0.6 : 0.4, 1.2, o.k === "hedge" ? "#56733f" : "#8c8676");
    }
    // 건물: 그림자 → 지붕. 막힌 높은 건물 = 어두운 슬래브, 낮은 집 = 기와·함석(맞배는 두 면 명암 + 용마루), 들어가는 집 = 밝은 지붕
    const FLAT = ["#8b857a", "#979080", "#827d76", "#a0978a", "#8f8a84"], DARK = ["#6a6863", "#726e68", "#62605c", "#787269"], TILE = ["#8d5846", "#7d5f50", "#6d6a67", "#5c6f78", "#94694a", "#7a4f44"];
    for (const b of T.bl) { const h = b.h || 4, hw = b.w / 2, hd = b.d / 2; g.fillStyle = "rgba(14,18,22,.46)"; quad(b, -hw, hw, -hd, hd, h * 0.32, h * 0.32); g.fill(); quad(b, -hw, hw, -hd, hd, h * 0.16, h * 0.16); g.fill(); }
    for (const b of T.bl) {
      const hw = b.w / 2, hd = b.d / 2, t = (b.tint || 0) + ((b.seed || 0) % 7), enter = b.kind === "room" || b.kind === "roof", c = Math.cos(b.rot), s = Math.sin(b.rot);
      const base = b.kind === "room" ? (b.roof === "gable" ? ["#cf9460", "#d9a36c", "#c98a5a"][t % 3] : ["#e4d5b2", "#dccba6", "#e9dcc0"][t % 3]) : b.kind === "roof" ? ["#d9c8a4", "#d2c09c"][t % 2] : b.closed ? DARK[t % 4] : b.roof === "gable" ? TILE[t % 6] : FLAT[t % 5];
      if (b.roof === "gable") {   // 용마루는 집 너비 방향: 북서(빛)를 보는 면이 밝음
        const lit = (-s - c) < 0 ? 1 : -1;   // 로컬 +z 면의 바깥 방향 (s, c) 이 남동이면 -z 면이 밝음
        g.fillStyle = shade(base, 1.13); quad(b, -hw, hw, lit > 0 ? -hd : 0, lit > 0 ? 0 : hd); g.fill();
        g.fillStyle = shade(base, 0.8); quad(b, -hw, hw, lit > 0 ? 0 : -hd, lit > 0 ? hd : 0); g.fill();
        g.strokeStyle = "rgba(255,244,220,.5)"; g.lineWidth = px * 0.7; g.beginPath(); g.moveTo(P(b.x - hw * c), P(b.z + hw * s)); g.lineTo(P(b.x + hw * c), P(b.z - hw * s)); g.stroke();
      } else {
        g.fillStyle = base; quad(b, -hw, hw, -hd, hd); g.fill();
        g.strokeStyle = enter ? "rgba(120,96,60,.5)" : "rgba(255,255,255,.14)"; g.lineWidth = px * 0.7; quad(b, -hw + 0.7, hw - 0.7, -hd + 0.7, hd - 0.7); g.stroke();   // 옥상 난간 안쪽 줄
        if (b.roofKit) { g.fillStyle = "#8f8676"; quad(b, b.roofKit.hut[0] - 0.9, b.roofKit.hut[0] + 0.9, b.roofKit.hut[1] - 0.8, b.roofKit.hut[1] + 0.8); g.fill(); g.fillStyle = "#6f8894"; quad(b, b.roofKit.tank[0] - 0.6, b.roofKit.tank[0] + 0.6, b.roofKit.tank[1] - 0.6, b.roofKit.tank[1] + 0.6); g.fill(); }
        else if (!enter) { const n = 1 + (t % 3); g.fillStyle = shade(base, 0.72); for (let k = 0; k < n; k++) { const lx = (R() - 0.5) * (b.w - 3), lz = (R() - 0.5) * (b.d - 3); quad(b, lx - 0.7, lx + 0.7, lz - 0.5, lz + 0.5); g.fill(); } }   // 실외기·환기구
      }
      g.strokeStyle = enter ? "rgba(255,246,216,.95)" : "rgba(20,22,24,.55)"; g.lineWidth = enter ? px * 1.05 : px * 0.7; quad(b, -hw, hw, -hd, hd); g.stroke();
    }
    // 정자·어시장 지붕(골함석 줄)·느티나무(겹친 잎 덩이 + 그림자)
    for (const o of T.it) {
      if (o.k === "pavilion") { box(o, o.hw + 0.6, o.hd + 0.6, 3.5, "#7d5a44", "rgba(30,22,16,.6)"); g.strokeStyle = "rgba(255,236,200,.45)"; g.lineWidth = px * 0.7; g.beginPath(); g.moveTo(P(o.x - o.hw), P(o.z)); g.lineTo(P(o.x + o.hw), P(o.z)); g.stroke(); }
      else if (o.k === "fishshed") { box(o, 9.6, 5.6, 4.5, "#5f7c88", "rgba(18,26,30,.6)"); g.strokeStyle = "rgba(220,236,240,.28)"; g.lineWidth = px * 0.6; g.beginPath(); for (let x = -8.4; x <= 8.4; x += 1.4) { g.moveTo(P(o.x + x), P(o.z - 5.6)); g.lineTo(P(o.x + x), P(o.z + 5.6)); } g.stroke(); g.strokeStyle = "rgba(240,248,250,.55)"; g.beginPath(); g.moveTo(P(o.x - 9.6), P(o.z)); g.lineTo(P(o.x + 9.6), P(o.z)); g.stroke(); }
    }
    for (const o of T.it) if (o.k === "bigtree") {
      const sh = g.createRadialGradient(P(o.x + 3.2), P(o.z + 3.2), 0, P(o.x + 3.2), P(o.z + 3.2), 9.5 * K); sh.addColorStop(0, "rgba(10,18,14,.5)"); sh.addColorStop(0.7, "rgba(10,18,14,.3)"); sh.addColorStop(1, "rgba(10,18,14,0)");
      g.fillStyle = sh; g.fillRect(P(o.x - 8), P(o.z - 8), 22 * K, 22 * K);
      for (let k = 0; k < 26; k++) { const a = R() * 6.283, d = Math.sqrt(R()) * 6.2, x = P(o.x + Math.cos(a) * d), y = P(o.z + Math.sin(a) * d), r = (1.6 + R() * 1.8) * K, li = 0.75 + R() * 0.5 - (Math.cos(a) + Math.sin(a)) * d * 0.035;
        const cg = g.createRadialGradient(x - r * 0.3, y - r * 0.3, 0, x, y, r); cg.addColorStop(0, shade("#7fa055", li)); cg.addColorStop(0.65, shade("#4f7a3c", li)); cg.addColorStop(1, "rgba(40,70,36,0)");
        g.fillStyle = cg; g.fillRect(x - r, y - r, r * 2, r * 2); }
    }
    // 사진 결: 마을 안쪽만 잔 얼룩(큰 얼룩 + 낟알)
    { const ix = Math.floor(P(X0)), iy = Math.floor(P(Z0)), iw = Math.ceil((X1 - X0) * K), ih = Math.ceil((Z1 - Z0) * K), im = g.getImageData(ix, iy, iw, ih), a = im.data;
      const hs = (x, y) => { let n = (x * 374761393 + y * 668265263) | 0; n = (n ^ (n >>> 13)) * 1274126177 | 0; return ((n ^ (n >>> 16)) >>> 0) / 4294967296; };
      for (let y = 0; y < ih; y++) for (let x = 0; x < iw; x++) { const o = (y * iw + x) * 4, bx = x / 9, by = y / 9, fx = bx - Math.floor(bx), fy = by - Math.floor(by), X = Math.floor(bx), Y = Math.floor(by);
        const lo = (hs(X, Y) * (1 - fx) + hs(X + 1, Y) * fx) * (1 - fy) + (hs(X, Y + 1) * (1 - fx) + hs(X + 1, Y + 1) * fx) * fy, k = 0.93 + lo * 0.1 + (hs(x + 7, y + 3) - 0.5) * 0.09;
        a[o] = Math.min(255, a[o] * k); a[o + 1] = Math.min(255, a[o + 1] * k); a[o + 2] = Math.min(255, a[o + 2] * k); }
      g.putImageData(im, ix, iy); }
  }
  function arenaMapBase(g, w, SZ) {   // 결투장 새 맵(학교 옥상·목욕탕) 미니맵
    const A = w.arena, P = v => (v + w.MAP / 2) / w.MAP * SZ;
    const rect = (x, z, hw, hd, col) => { g.fillStyle = col; g.fillRect(P(x - hw), P(z - hd), (hw * 2) / w.MAP * SZ, (hd * 2) / w.MAP * SZ); };
    g.fillStyle = A.kind === "roof" ? "#7e8a7e" : "#5a707e"; g.fillRect(0, 0, SZ, SZ);
    rect(0, 0, A.hw, A.hd, A.kind === "roof" ? "#457a62" : "#cfdce2");
    for (const it of A.items) {
      if (it.k === "pool") rect(it.x, it.z, it.hw, it.hd, it.hot ? "#3ab2bd" : "#2b86c8");
      else if (it.k === "tank") { g.fillStyle = "#8ea9ba"; g.beginPath(); g.arc(P(it.x), P(it.z), it.r / w.MAP * SZ, 0, Math.PI * 2); g.fill(); }
      else if (it.k === "stairroof" || it.k === "saunaroof" || it.k === "stairhouse" || it.k === "sauna" || it.k === "drain" || it.k === "clothesline" || it.k === "gardenseat") continue;
      else if (it.hw && it.hd) rect(it.x, it.z, it.hw, it.hd, it.k === "container" ? "#2c6172" : it.k === "saunawall" || it.k === "platform" || it.k === "counter" ? "#b9844e" : it.k === "locker" ? "#b6aa92" : it.k === "garden" ? "#8d7a58" : it.k === "gardenbox" ? "#5f7d45" : it.k === "solar" ? "#2c3f58" : it.k === "deskpile" ? "#5a86a0" : "#556068");
    }
  }
  let mapT = 0, mapTapAt = 0, _mapG = null, _mapVg = null, _mapVw = 0, _mapCg = null;
  function setMapBig(b) {   // 12/21 비평 '큰 지도가 없다': 큰 지도 = 화면 가운데 크게(지도 다시 누르기·M·Esc 로 닫힘)
    mapBig = !!b; uiN = 0; document.body.classList.toggle("mapbig", mapBig); mapZoom = 1; mapT = 0;
  }
  function drawMinimap(dt) {
    mapT -= dt; if (mapT > 0) return; mapT = MOBILE ? 0.12 : 0.08;   // 폰은 지도 다시 그리기를 조금 드물게(초당 8번)
    const cv = $("minimap"), g = _mapG || (_mapG = cv.getContext("2d")), cvW = mapBig || !mapCss ? cv.clientWidth : mapCss, W = mapBig ? Math.max(200, Math.round(cvW || 200)) : 200, w = st.world;   // 큰 지도는 CSS 크기 그대로(글자·화살 크기 같게)
    { const cssW = cvW || 200, bw = Math.max(200, Math.round(cssW * Math.min(2, devicePixelRatio || 1)));   // 12/21: 화면 크기×화면 밀도로 그려 또렷하게(최대 2배)
      if (cv.width !== bw) { cv.width = cv.height = bw; } g.setTransform(bw / W, 0, 0, bw / W, 0, 0); }
    const dm = st.duel ? S.duelMapOf(st) : null;
    const tm = mapBase._t || null; if (tm) tideMapSea(w);
    const baseBig = tm ? dm.hw + 7 : dm ? dm.r0 + 10 : (w.town ? 150 : 285);
    const viewR = mapBig ? baseBig / mapZoom : (tm ? 34 : dm ? dm.r0 + 6 : (w.town ? 70 : 90));
    const px0 = player.alive ? player.x : (spectate ? spectate.x : player.x), pz0 = player.alive ? player.z : (spectate ? spectate.z : player.z);
    const zFocus = mapBig ? 1 - 1 / mapZoom : 1;
    const cx = dm ? dm.cx + (px0 - dm.cx) * (mapBig ? zFocus : tm ? 1 : 0.25) : px0 * zFocus;
    const cz = dm ? dm.cz + (pz0 - dm.cz) * (mapBig ? zFocus : tm ? 1 : 0.25) : pz0 * zFocus;
    const sc = W / (viewR * 2);
    const toX = x => (x - cx) * sc + W / 2, toY = z => (z - cz) * sc + W / 2;
    g.fillStyle = "#0e3a4e"; g.fillRect(0, 0, W, W);
    const sx = (cx - viewR + w.MAP / 2) / w.MAP * mapBase.width, sw = viewR * 2 / w.MAP * mapBase.width;
    g.imageSmoothingEnabled = true;
    if (tm) g.drawImage(mapBase, (cx - viewR - tm.X0) * tm.R, (cz - viewR - tm.Z0) * tm.R, viewR * 2 * tm.R, viewR * 2 * tm.R, 0, 0, W, W);
    else g.drawImage(mapBase, sx, (cz - viewR + w.MAP / 2) / w.MAP * mapBase.width, sw, sw, 0, 0, W, W);
    // 밀물: 바깥 푸른 막 + 지금 원 + 다음 원
    const z = st.zone, LM = w.places || w.landmarks;
    if (!tm) {
    g.save();
    g.beginPath(); g.rect(0, 0, W, W); g.arc(toX(z.x), toY(z.z), Math.max(0, z.r * sc), 0, Math.PI * 2, true);
    g.fillStyle = "rgba(40,170,210,.38)"; g.fill("evenodd");
    g.restore();
    g.lineWidth = 5; g.strokeStyle = "rgba(127,240,255,.22)"; g.beginPath(); g.arc(toX(z.x), toY(z.z), Math.max(0, z.r * sc), 0, Math.PI * 2); g.stroke();   // 은은한 빛 테
    g.lineWidth = 1.8; g.strokeStyle = "#8ff3ff"; g.stroke();
    if (z.stage !== "done") { g.setLineDash([4, 3.5]); g.lineWidth = 1.4; g.strokeStyle = "rgba(255,255,255,.92)"; g.beginPath(); g.arc(toX(z.tx), toY(z.tz), Math.max(0, z.tr * sc), 0, Math.PI * 2); g.stroke(); g.setLineDash([]); }
    }
    // 장소 이름
    // r2(12/16 비평 '폰 작은 지도 글자 9px'): 화면에 실제로 12px 넘게(그림판 크기 ÷ 보이는 크기로 키움). 폰 작은 지도는 가장 가까운 이름 하나만(겹침 없음)
    const cssW = cvW || W, fpx = Math.max(11, Math.round(12 * W / cssW)), one = MOBILE && !mapBig;
    g.font = `600 ${fpx}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`; g.textAlign = "center"; g.fillStyle = "#fbf6e8"; g.strokeStyle = "rgba(8,20,24,.62)"; g.lineWidth = Math.max(2.5, fpx / 4.5); g.lineJoin = "round";
    const near1 = one ? LM.reduce((b, lm) => !b || Math.hypot(lm.x - cx, lm.z - cz) < Math.hypot(b.x - cx, b.z - cz) ? lm : b, null) : null;
    // 큰 지도: 칸 좌표(가로 A~H, 세로 1~8, 섬 전체 8×8) — 메이저 FPS처럼 '갈매기 마을 C5' 식으로 부르기 쉽게(12/21)
    if (mapBig && !dm) {
      const n = 8, cs = w.MAP / n, x0 = -w.MAP / 2;
      g.strokeStyle = "rgba(255,255,255,.16)"; g.lineWidth = 1; g.beginPath();
      for (let i = 1; i < n; i++) { const X = toX(x0 + i * cs), Y = toY(x0 + i * cs); g.moveTo(X, 0); g.lineTo(X, W); g.moveTo(0, Y); g.lineTo(W, Y); }
      g.stroke();
      g.font = '700 11px "Noto Sans KR", sans-serif'; g.fillStyle = "rgba(255,255,255,.8)";
      for (let i = 0; i < n; i++) { const X = toX(x0 + (i + 0.5) * cs), Y = toY(x0 + (i + 0.5) * cs);
        if (X > 8 && X < W - 8) { g.textAlign = "center"; g.fillText("ABCDEFGH"[i], X, 32); }
        if (Y > 26 && Y < W - 26) { g.textAlign = "left"; g.fillText(String(i + 1), 6, Y + 4); } }
      g.textAlign = "center"; g.font = `600 ${fpx}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`; g.fillStyle = "#fbf6e8";
    }
    // 이름 겹침 없애기: 나와 가까운 곳부터 놓고, 이미 놓인 이름과 겹치면 점만 찍음
    const boxes = [], nBox = one ? [W / 2 - fpx * 1.1, 3, W / 2 + fpx * 1.1, 8 + fpx] : [W / 2 - 13, 3, W / 2 + 13, 18], order = one ? [near1] : LM.slice().sort((a, b) => Math.hypot(a.x - px0, a.z - pz0) - Math.hypot(b.x - px0, b.z - pz0));
    if (mapBig) { const bf = Math.max(9, Math.round(fpx * 0.82)); g.font = `600 ${bf}px "Noto Sans KR", "Apple SD Gothic Neo", sans-serif`; }
    for (const lm of order) {
      if (!lm) continue;
      let x = toX(lm.x), y = toY(lm.z);
      if (x < -20 || y < -10 || x > W + 20 || y > W + 10) continue;
      if (one) { const tw = g.measureText(lm.name).width / 2 + 2; x = Math.min(W - tw, Math.max(tw, x)); y = Math.min(W - 4, Math.max(fpx + 2, y)); }
      else {   // 12/22: 가장자리에서 '갈매…' 처럼 잘린 이름 없게 — 지점이 지도 밖이면 건너뛰고, 안이면 글자가 다 들어오게 안쪽으로 당김
        if (x < 0 || y < 0 || x > W || y > W) continue;
        const tw = g.measureText(lm.name).width / 2 + 5; x = Math.min(W - tw, Math.max(tw, x)); y = Math.max(fpx + 8, y); }
      const hw = g.measureText(lm.name).width / 2 + 1.5, fh = parseFloat(g.font.split("px")[0].split(" ").pop()) || fpx; if (x - hw < nBox[2] && x + hw > nBox[0] && y - 4 - fh < nBox[3]) y = nBox[3] + fh + 6;   // 12/23: 위 가운데 '북' 표시와 겹치면 그 아래로
      if (!one && !mapBig && !MOBILE && y > W - 24 && x + hw > W - 16 - (viewR > 60 ? 50 : 20) * sc) y = W - 24;   // 오른쪽 아래 거리 막대와도 겹치지 않게
      { const ax = toX(player.x), ay = toY(player.z), ar = mapBig ? 11 : 9; if (x - hw < ax + ar && x + hw > ax - ar && y - 4 - fh < ay + ar && y - 2 > ay - ar) y = y - 4 - fh / 2 < ay && ay - ar - fh > nBox[3] + 4 ? ay - ar + 1 : ay + ar + fh + 5; }   // 12/23: 이름이 내 화살표를 덮지 않게 위나 아래로 비킴
      const bx = [x - hw, y - 4 - fh, x + hw, y - 2];
      if (boxes.some(b => bx[0] < b[2] && bx[2] > b[0] && bx[1] < b[3] && bx[3] > b[1])) { g.fillStyle = "rgba(251,246,232,.9)"; g.beginPath(); g.arc(toX(lm.x), toY(lm.z), 1.6, 0, Math.PI * 2); g.fill(); g.fillStyle = "#fbf6e8"; continue; }
      boxes.push(bx);
      g.strokeText(lm.name, x, y - 4); g.fillText(lm.name, x, y - 4);
    }
    // 탈것: 가까운(150m) 것만 작은 네모(지프 넓게, 오토바이 좁게), 부서지면 회색
    if (st.vehicles) for (const v of st.vehicles) {
      if (Math.hypot(v.x - player.x, v.z - player.z) > 150) continue;
      const vx = toX(v.x), vy = toY(v.z); if (vx < 0 || vy < 0 || vx > W || vy > W) continue;
      g.save(); g.translate(vx, vy); g.rotate(-v.yaw);
      g.fillStyle = !v.alive ? "#7a7a7a" : v.seats[0] >= 0 || v.seats.some(x => x >= 0) ? "#ffb347" : "#e8e2c8"; g.strokeStyle = "rgba(10,30,36,.85)"; g.lineWidth = 1.2;
      const hw = v.kind === "jeep" ? 3.2 : 2, hh = v.kind === "jeep" ? 5 : 4.2; g.beginPath(); if (g.roundRect) g.roundRect(-hw, -hh, hw * 2, hh * 2, Math.min(hw, 2)); else g.rect(-hw, -hh, hw * 2, hh * 2); g.fill(); g.stroke();   // 둥근 차 표시(12/15 부드럽게)
      g.restore();
    }
    // 팀전: 동료(청록 점, 쓰러지면 빨갛게 깜빡임)
    if (st.teamMode) for (const o of st.fighters) {
      if (!o._mate || !o.alive) continue;
      const ox = toX(o.x), oy = toY(o.z), cx = Math.max(4, Math.min(W - 4, ox)), cy = Math.max(4, Math.min(W - 4, oy));
      if (o.downed) {   // 쓰러진 동료: 청록 점이 숨 쉬듯 커지고 바깥 고리가 퍼짐(12/13 BK 쓰러짐 잘 보이게)
        const ph = (performance.now() % 1000) / 1000;
        g.strokeStyle = `rgba(63,224,197,${(1 - ph).toFixed(2)})`; g.lineWidth = 2.5; g.beginPath(); g.arc(cx, cy, 6 + ph * 12, 0, Math.PI * 2); g.stroke();
        g.fillStyle = MATE_COL; g.strokeStyle = "#fff"; g.lineWidth = 2; g.beginPath(); g.arc(cx, cy, (mapBig ? 5 : 5.5) + Math.sin(ph * Math.PI * 2) * 1.5, 0, Math.PI * 2); g.fill(); g.stroke();
        g.fillStyle = "#06302a"; g.fillRect(cx - 0.9, cy - 3, 1.8, 6); g.fillRect(cx - 3, cy - 0.9, 6, 1.8);   // 십자
        continue;
      }
      g.fillStyle = MATE_COL; g.strokeStyle = "#000"; g.lineWidth = 1.5;
      g.beginPath(); g.arc(cx, cy, mapBig ? 4.5 : 5, 0, Math.PI * 2); g.fill(); g.stroke();
    }
    // 나: 보는 쪽 부채꼴(옅게) + 흰 테 화살
    const px = toX(player.x), py = toY(player.z);
    g.save(); g.translate(px, py); g.rotate(-yaw);
    if (player.alive) { let cg = _mapCg; if (!cg) { cg = _mapCg = g.createRadialGradient(0, 0, 2, 0, 0, 38); cg.addColorStop(0, "rgba(255,236,170,.42)"); cg.addColorStop(1, "rgba(255,236,170,0)"); }
      g.fillStyle = cg; g.beginPath(); g.moveTo(0, 0); g.arc(0, 0, 38, -Math.PI / 2 - 0.6, -Math.PI / 2 + 0.6); g.closePath(); g.fill(); }
    g.fillStyle = player.alive ? "#ffcf5a" : "#888"; g.strokeStyle = "#fff"; g.lineWidth = 1.6; g.lineJoin = "round";
    g.beginPath(); g.moveTo(0, -7.5); g.lineTo(5, 5.5); g.lineTo(0, 2.8); g.lineTo(-5, 5.5); g.closePath(); g.fill(); g.stroke();
    g.restore();
    // 가장자리 어둡게(유리판 느낌) + 북쪽 알약 + 거리 막대
    { let vg = _mapVw === W ? _mapVg : null; if (!vg) { vg = _mapVg = g.createRadialGradient(W / 2, W / 2, W * 0.44, W / 2, W / 2, W * 0.74); _mapVw = W; vg.addColorStop(0, "rgba(0,0,0,0)"); vg.addColorStop(1, "rgba(4,16,22,.3)"); } g.fillStyle = vg; g.fillRect(0, 0, W, W); }
    { const nf = one ? Math.round(fpx * 0.92) : 11, nw = one ? nf * 2.3 : 26, nh = one ? nf + 5 : 15;   // 12/22 폰 작은 지도: '북' 글자가 화면에서 7px 이던 것 → 11px(지도 그림판 200 → 화면 124px 로 줄어드는 만큼 키움)
      g.fillStyle = "rgba(9,14,17,.72)"; g.fillRect(W / 2 - nw / 2, 3, nw, nh);
      g.fillStyle = "#f4f1e8"; g.font = `700 ${nf}px "Noto Sans KR", sans-serif`; g.textAlign = "center"; g.fillText("북", W / 2, one ? 3 + nh / 2 + nf * 0.36 : 14.5); }
    if (!mapBig && !MOBILE) { const m = viewR > 60 ? 50 : 20, L = m * sc, x0 = W - 10 - L, y0 = W - 10;
      g.strokeStyle = "rgba(255,255,255,.85)"; g.lineWidth = 1.4; g.beginPath(); g.moveTo(x0, y0 - 3); g.lineTo(x0, y0); g.lineTo(x0 + L, y0); g.lineTo(x0 + L, y0 - 3); g.stroke();
      g.fillStyle = "rgba(255,255,255,.9)"; g.font = '600 9px "Noto Sans KR", sans-serif'; g.fillText(`${m}m`, x0 + L / 2, y0 - 3); }
    if (mapBig) {
      g.fillStyle = "rgba(10,24,30,.72)"; g.fillRect(6, W - 22, MOBILE ? 104 : 112, 17);
      g.fillStyle = "#e8f6ff"; g.font = "bold 11px sans-serif"; g.textAlign = "left";
      g.fillText(`${mapZoom.toFixed(1)}× · ${MOBILE ? "두 손가락 확대" : "휠 / + -"}`, 11, W - 10);
      g.textAlign = "center";
    }
  }

  // ───────── 방위 ─────────
  let compassBuilt = false, lastComp = null;
  function buildCompass() {
    const strip = $("compass-strip"); strip.innerHTML = "";
    const names = { 0: "북", 45: "북동", 90: "동", 135: "남동", 180: "남", 225: "남서", 270: "서", 315: "북서" };
    for (let d = -360; d <= 720; d += 15) {
      const dd = ((d % 360) + 360) % 360;
      const s = document.createElement("span");
      if (names[dd] != null) { s.textContent = names[dd]; if (dd % 90 === 0) s.className = "big"; }
      else { s.className = "tick"; }
      s.style.left = (d * 3) + "px";
      strip.appendChild(s);
    }
    compassBuilt = true;
  }
  function updateCompass() {
    if (!compassBuilt) buildCompass();
    let deg = (-yaw * 180 / Math.PI) % 360; if (deg < 0) deg += 360;   // yaw 0 = 북(-Z), 오른쪽으로 돌면 동
    const x = Math.round((compCss / 2 - deg * 3) * 4) / 4; if (x !== lastComp) { lastComp = x; $("compass-strip").style.transform = `translateX(${x}px)`; }
  }

  // ───────── HUD ─────────
  let lastHud = {};
  // ───────── 첫 판 길잡이 (12/24 공개 준비) ─────────
  // 처음 온 사람은 폰에서 아무 안내도 못 보고 시작했음 → 지금 필요한 것 하나만 한 줄로 보여 주고, 해 보면 바로 사라짐(다시 안 나옴). 세 판까지만.
  // 판 규칙은 안 건드림(화면 글자만). 시험·녹화용 autostart 판에는 안 나옴(&coach=1 이면 나옴)
  let coach = null;
  function coachLoad() { let c = null; try { c = JSON.parse(localStorage.getItem("isleCoach") || "null"); } catch (e) {} return c && c.d ? c : { n: 0, d: {} }; }
  function coachEasy() { if (QS.get("easy") === "1") return true; return QS.get("autostart") !== "1" && coachLoad().n < 2; }   // 첫 두 판(혼자·배틀로얄)만: 봇이 총 없는 사람을 먼저 노리지 않음
  function coachReady() { if (QS.get("coach") === "1") return true; return QS.get("autostart") !== "1" && coachLoad().n < 3; }
  function coachStart() {
    $("coach").classList.add("hidden"); coach = null;
    if (!coachReady() || (st && st.range)) return;
    const c = coachLoad(); c.n++; coach = { c, id: "", t: 0, wait: 0, cd: 0, seen: {}, mx: null, mz: 0, dist: 0 }; coachSave();
  }
  function coachSave() { try { localStorage.setItem("isleCoach", JSON.stringify(coach.c)); } catch (e) {} }
  function coachDone(k) { if (coach && !coach.c.d[k]) { coach.c.d[k] = 1; coachSave(); } }
  function coachWay(dx, dz) {   // 지금 보는 방향에서 어느 쪽인가
    const fw = -Math.sin(yaw) * dx - Math.cos(yaw) * dz, rt = Math.cos(yaw) * dx - Math.sin(yaw) * dz, a = Math.atan2(rt, fw);
    return Math.abs(a) < 0.5 ? "앞쪽" : Math.abs(a) > 2.4 ? "뒤쪽" : a > 0 ? "오른쪽" : "왼쪽";
  }
  function coachPick(f, out) {
    const d = coach.c.d, sn = coach.seen, K = k => `<kbd>${keyName(keyBind[k] || k)}</kbd>`, ok = (k, cap) => !d[k] && !(sn[k] > cap);
    const s = f.slots[f.cur], gun = !!(f.slots[0] || f.slots[1]), z = st.zone;
    if (ok("move", 14)) {   // 12/24: 조작만 말하면 무엇을 하러 걷는지 모름 → 총이 있는 쪽을 같이
      const p = !st.duel && !gun ? S.nearestPickup(st, f, 90, q => q.kind === "weapon") : null, w = p ? `총은 ${coachWay(p.x - f.x, p.z - f.z)} ${Math.max(1, Math.round(Math.hypot(p.x - f.x, p.z - f.z)))}m 빛기둥에` : "";
      return ["move", MOBILE ? (w ? `왼쪽을 끌어 걷기 · ${w} 있어요` : "왼쪽을 끌면 걷고, 오른쪽을 끌면 둘러봐요") : `${K("KeyW")}${K("KeyA")}${K("KeyS")}${K("KeyD")} 걷기 · ${K("ShiftLeft")} 달리기 · ${w ? w + " 있어요" : "마우스로 둘러보기"}`];
    }
    if (!out && f.hp < 55 && f.bandages > 0 && !(f.healT > 0) && ok("heal", 12)) return ["heal", MOBILE ? "'붕대'를 누르면 체력이 차요 · 숨어서 감으세요" : `${K("KeyH")} 붕대 감기 · 숨어서 감으세요`];
    if (gun && s && !(f.reloadT > 0) && s.mag <= S.WEAPONS[s.w].mag * 0.25 && f.ammo[S.WEAPONS[s.w].ammo] > 0 && ok("reload", 10)) return ["reload", MOBILE ? "총알이 얼마 없어요 · '장전'" : `총알이 얼마 없어요 · ${K("KeyR")} 장전`];
    if (!st.duel && !out && z && z.tr > 0 && ok("zone", 16)) {
      const dx = z.tx - f.x, dz = z.tz - f.z, L = Math.hypot(dx, dz) - z.tr;
      if (L > 0 && (z.stage === "shrink" || z.t < 30)) return ["zone", `지도의 하얀 원 안이 안전해요 · ${coachWay(dx, dz)} ${Math.max(5, Math.round(L / 5) * 5)}m`];
    }
    if (!st.duel && !gun && ok("gun", 40)) {
      const p = S.nearestPickup(st, f, 90, q => q.kind === "weapon");
      return ["gun", p ? `총은 다가가면 저절로 주워요 · ${coachWay(p.x - f.x, p.z - f.z)} ${Math.max(1, Math.round(Math.hypot(p.x - f.x, p.z - f.z)))}m` : "빛기둥이 총이에요 · 다가가면 저절로 주워요"];
    }
    if (gun && ok("shoot", 9)) return ["shoot", MOBILE ? "'쏘기'로 쏘고 '조준'으로 크게 봐요" : "왼쪽 클릭 쏘기 · 오른쪽 클릭 조준"];
    return null;
  }
  function coachTick(dt, f, out) {
    if (!coach) return;
    const el = $("coach"), walk = f.alive && !f.downed && f.fallT <= 0 && f.veh < 0 && !(st.duel && st.duel.stage !== "fight");
    const s0 = f.slots[f.cur];
    if (walk) {   // 해 봤는지
      if (coach.mx != null) { const m = Math.hypot(f.x - coach.mx, f.z - coach.mz); if (m < 2) coach.dist += m; }
      coach.mx = f.x; coach.mz = f.z;
      if (coach.dist > 5) coachDone("move");
      if (!st.duel && (f.slots[0] || f.slots[1])) coachDone("gun");
      if (adsAmt > 0.8) coachDone("shoot");
      if (f.reloadT > 0 && s0 && s0.mag > 0) coachDone("reload");
      if (f.healT > 0) coachDone("heal");
    } else coach.mx = null;
    const busy = !walk || out || bannerT > 0 || centerT > 0 || !!fragAim || resultShown || st.paused;
    if (busy) { if (coach.id) { coach.id = ""; el.classList.add("hidden"); } return; }
    if (coach.id) { coach.t += dt; coach.seen[coach.id] = (coach.seen[coach.id] || 0) + dt; }
    if ((coach.wait -= dt) > 0) return;
    coach.wait = 0.25;
    const n = coachPick(f, out);
    if (!n || (n[0] !== coach.id && coach.id)) { if (coach.id && coach.t < 1.4) return; coach.id = ""; el.classList.add("hidden"); if (n) coach.wait = 0.7; return; }   // 하나가 끝나면 잠깐 비웠다가 다음 것
    if (coach.id !== n[0]) { coach.id = n[0]; coach.t = 0; el.classList.remove("hidden"); }
    setHTML("coach", n[1]);
  }
  function setText(id, v) { if (lastHud[id] !== v) { lastHud[id] = v; $(id).textContent = v; } }
  function setHTML(id, v) { if (lastHud[id] !== v) { lastHud[id] = v; $(id).innerHTML = v; } }
  const fmt = s => { s = Math.max(0, Math.ceil(s)); return `${Math.floor(s / 60)}:${String(s % 60).padStart(2, "0")}`; };
  let deadView = false;
  function updateHud(dt) {
    const f = player, D = st.duel;
    if (deadView !== !f.alive) { deadView = !f.alive; document.body.classList.toggle("deadview", deadView); }   // 12/21: 죽은 뒤(처치 카드·관전)엔 터치 버튼을 숨김(카드 가림)
    if (D) {
      const myT = f.team, opT = 1 - myT, aMy = st.fighters.filter(o => o.alive && o.team === myT).length, aOp = st.fighters.filter(o => o.alive && o.team === opT).length;
      setText("alive", st.teamSize === 1 ? `${aMy} vs ${aOp}` : `${aMy} vs ${aOp}`); document.body.classList.add("duelm");
      const db = $("duel-bar");
      if (db) {
        db.classList.remove("hidden");
        setText("duel-me", st.teamSize === 1 ? "나" : "우리");
        setText("duel-op", "상대");
        setText("duel-sc", `${D.score[myT]} : ${D.score[opT]}`);
        setText("duel-rd", `R${D.round}`);
      }
      const dc = $("duel-count");
      if (dc) {
        if (D.stage === "prep") {
          const n = Math.max(1, Math.ceil(D.t));
          if (duelTickN !== n) { duelTickN = n; AUD() && AUD().hit && AUD().hit(false, 0); }
          dc.classList.remove("hidden", "go");
          setText("duel-count", String(n));
        } else if (duelGoT > 0) {
          duelGoT = Math.max(0, duelGoT - dt);
          dc.classList.remove("hidden"); dc.classList.add("go");
          setText("duel-count", "시작!");
          if (duelGoT <= 0) dc.classList.add("hidden");
        } else dc.classList.add("hidden");
      }
    } else {
      setText("alive", st.teamMode ? `팀 남음 ${st.teamsLeft}` : `생존 ${st.aliveCount}`);
      if ($("duel-bar")) $("duel-bar").classList.add("hidden"); document.body.classList.remove("duelm");
      if ($("duel-count")) $("duel-count").classList.add("hidden");
    }
    if (st.range) rangeHud();
    setText("kills", `처치 ${f.kills}`);
    const z = st.zone;
    const zi = $("zoneinfo");
    if (D && D.stage === "prep") { setText("zone-label", "준비"); setText("zone-time", `${Math.max(1, Math.ceil(D.t))}초`); zi.classList.remove("moving"); }
    else if (st.world.tide && D) {   // 밀물전: 다음 물 오름까지 · 오르는 중
      const q = S.tideNext(S.duelMapOf(st), D.rt), up = q.up; if (D.stage === "end") { setText("zone-label", "라운드 종료"); setText("zone-time", fmt(D.t)); }
      else if (q.t > 0) { setText("zone-label", up ? (MOBILE ? "밀물 중" : "밀물 차오르는 중") : MOBILE ? "밀물까지" : "다음 밀물까지"); setText("zone-time", fmt(q.t)); }
      else { setText("zone-label", "물이 다 찼어요"); setText("zone-time", fmt(z.t)); }
      zi.classList.toggle("moving", up);
    }
    else if (z.stage === "wait") { setText("zone-label", D ? (MOBILE ? "축소까지" : "밀물 축소까지") : "밀물까지"); setText("zone-time", fmt(z.t)); zi.classList.remove("moving"); }
    else if (z.stage === "shrink") { setText("zone-label", D ? (MOBILE ? "축소 중" : "밀물 축소 중") : MOBILE ? "밀물 중" : "밀물 차오르는 중"); /* 12/22 폰: 긴 글자가 96px 칸을 넘어 작은 지도 위로 삐져나오던 것 */ setText("zone-time", fmt(z.t)); zi.classList.add("moving"); }
    else { setText("zone-label", D ? "라운드 종료" : "마지막 밀물"); setText("zone-time", D ? fmt(z.t) : "-"); zi.classList.toggle("moving", !!D); }
    const hp = f.downed ? 0 : Math.max(0, Math.ceil(f.hp)), ar = Math.ceil(f.armor);   // 쓰러짐: 체력 0(버티는 막대는 가운데 진행 막대)
    if (lastHud.hp !== hp) { lastHud.hp = hp; $("hp-fill").style.width = hp + "%"; $("hp-fill").classList.toggle("low", hp < 35); $("hp-num").textContent = hp; }
    if (lastHud.ar !== ar) {
      const prevAr = lastHud.ar;
      lastHud.ar = ar; $("ar-fill").style.width = (ar * 2) + "%"; $("ar-num").textContent = ar; if (MOBILE) $("ar-num").parentNode.classList.toggle("nil", !(ar > 0));
      const ab = $("armor-badge");
      if (ab) {
        if (ar <= 0 && prevAr > 0) { ab.classList.remove("hidden"); ab.classList.add("brk"); setText("armor-badge-txt", "방탄 깨짐"); armorBrkT = 2.0; }
        else if (ar > 0 || !(armorBrkT > 0)) { ab.classList.add("hidden"); ab.classList.remove("brk"); armorBrkT = 0; }
      }
    }
    if (armorBrkT > 0 && (armorBrkT -= dt) <= 0 && lastHud.ar <= 0) { const ab = $("armor-badge"); if (ab) ab.classList.add("hidden"); }
    // 소모품: 아이콘 + 숫자만(보유 중일 때만 표시, 불필요한 글자 제거)
    const bandEl = $("it-band"), fragEl = $("it-frag"), smokeEl = $("it-smoke");
    if (bandEl) { const showB = !D && !f.healUsed && f.bandages > 0; bandEl.style.display = showB ? "" : "none"; if (showB) setHTML("it-band", `${ITEM_SVG.band}<b>${f.bandages}</b>`); }
    if (MOBILE && $("tb-heal")) $("tb-heal").classList.toggle("hidden", !!D);
    if (MOBILE) { const nh = !!(f.healUsed || !(f.bandages > 0)), nf = !(f.frags > 0); if (lastHud.nh !== nh) { lastHud.nh = nh; $("tb-heal").classList.toggle("none", nh); } if (lastHud.nf !== nf) { lastHud.nf = nf; $("tb-frag").classList.toggle("none", nf); } }   // 12/23 폰: 가진 게 없으면 붕대·던지기 단추를 숨김
    if (fragEl) { fragEl.style.display = f.frags > 0 ? "" : "none"; if (f.frags > 0) setHTML("it-frag", `${ITEM_SVG.frag}<b>${f.frags}</b>`); }
    if (smokeEl) { const sm = f.smokes || 0; smokeEl.style.display = sm > 0 ? "" : "none"; if (sm > 0) setHTML("it-smoke", `${ITEM_SVG.smoke}<b>${sm}</b>`); }
    if (MOBILE) { const kn = (D ? 0 : f.bandages) + "." + f.frags + "." + (f.smokes || 0) + "." + (f.flashes || 0); if (lastHud.kn !== kn) { lastHud.kn = kn; const st = (id, n) => { const b = $(id); if (b) b.dataset.n = n > 0 ? n : ""; }; st("tb-heal", f.bandages); st("tb-frag", f.frags); st("tb-smoke", f.smokes || 0); st("tb-flash", f.flashes || 0); } }   // 12/23 폰: 남은 개수는 단추 모서리에(왼쪽 아래 판에서 뺌)
    if (MOBILE && lastHud.fl !== (f.flashes > 0)) { lastHud.fl = f.flashes > 0; const b = $("tb-flash"); if (b) b.classList.toggle("hidden", !lastHud.fl); }
    if (MOBILE && lastHud.sm !== (f.smokes > 0)) { lastHud.sm = f.smokes > 0; const b = $("tb-smoke"); if (b) b.classList.toggle("hidden", !lastHud.sm); }
    const slot = f.slots[f.cur];
    if (fragHeld && (nadeN(fragHeld) <= 0 || !f.alive || f.downed || (f.veh >= 0 && f.seat === 0))) fragHeld = false;
    const activeW = fragHeld ? fragHeld : (slot ? slot.w : "fist");
    const activeTier = fragHeld ? -1 : (slot ? slot.tier : -1);
    const wKey = activeW + ":" + activeTier;
    if (lastHud.wKey !== wKey) {
      const hadPrev = lastHud.wKey != null;
      lastHud.wKey = wKey;
      const gi = $("gun-icon");
      if (gi) {
        gi.innerHTML = GUN_SVG[activeW] || GUN_SVG.rifle;
        gi.style.setProperty("--tc", activeTier >= 0 ? S.TIERS[activeTier].color : "#e6edf0");
      }
      if (hadPrev) wSwapT = 1.6;
    }
    if (wSwapT > 0) wSwapT = Math.max(0, wSwapT - dt);
    if (fragHeld) {
      setText("ammo-mag", String(nadeN(fragHeld))); setText("ammo-res", "");
      $("ammo-mag").classList.remove("low");
      setHTML("wname", NADE_NAME[fragHeld] || "수류탄");
    } else if (slot) {
      const W = S.WEAPONS[slot.w];
      if (W.melee) { setText("ammo-mag", ""); setText("ammo-res", ""); } else { setText("ammo-mag", String(slot.mag)); setText("ammo-res", `/ ${f.ammo[W.ammo]}`); }
      $("ammo-mag").classList.toggle("low", W.arrow ? slot.mag + (f.ammo.arrow || 0) <= 3 : !W.melee && slot.mag <= Math.ceil(W.mag * 0.25));
      if (MOBILE) setHTML("wname", `<i style="display:inline-block;width:3px;height:11px;border-radius:1px;background:${S.TIERS[slot.tier].color};margin-right:5px;vertical-align:-1px;box-shadow:0 0 2px rgba(0,0,0,.8)"></i>${W.kind} <span style="opacity:.75;font-weight:500">${W.name}</span>`);
      else setHTML("wname", `${W.kind} <span style="opacity:.75;font-weight:500">${W.name}</span> <span style="color:${S.TIERS[slot.tier].color};font-size:.86em">${S.TIERS[slot.tier].name}급</span>`);   // 12/22: 종류 → 이름 → 등급 순서(등급은 색 + '급')
    } else {
      setText("ammo-mag", "맨손"); setText("ammo-res", "");   // 12/21: '-' 대신 맨손(탄 숫자 없음)
      setHTML("wname", "맨손");
    }
    { const am = $("ammo-mag"); if (am) am.classList.toggle("bare", !fragHeld && !slot); }
    const wnEl = $("wname");
    if (wnEl) wnEl.classList.toggle("show", wSwapT > 0);
    const slotKey = f.slots.map(s => s ? s.w + s.tier : "-").join() + f.cur + f.frags + "." + (f.smokes || 0) + "." + (f.flashes || 0) + fragHeld;
    if (lastHud.slots !== slotKey) {
      lastHud.slots = slotKey;
      document.querySelectorAll("#slots .slot").forEach((el, i) => {
        if (i < 2) {
          const s = f.slots[i];
          el.className = "slot" + (s ? "" : " empty") + (f.cur === i && !fragHeld ? " on" : "");
          el.innerHTML = `<span class="k">${i + 1}</span>` + (s ? `<i class="ico" style="color:${S.TIERS[s.tier].color}">${GUN_SVG[s.w] || GUN_SVG.rifle}</i>` : `<i class="dot"></i>`);
        } else if (i === 2) {
          el.className = "slot frag" + (f.frags ? "" : " empty") + (fragHeld === "frag" ? " on" : "");
          el.innerHTML = `<span class="k">3</span><i class="ico sm">${ITEM_SVG.frag}</i><b>${f.frags}</b>`;
        } else if (i === 4) {   // 섬광탄은 주웠을 때만 칸이 생김
          const n = f.flashes || 0;
          el.className = "slot frag flash" + (n ? "" : " none") + (fragHeld === "flash" ? " on" : "");
          el.innerHTML = `<span class="k">5</span><i class="ico sm">${ITEM_SVG.flash}</i><b>${n}</b>`;
        } else {
          const sm = f.smokes || 0;
          el.className = "slot frag smoke" + (sm ? "" : " empty") + (fragHeld === "smoke" ? " on" : "");
          el.innerHTML = `<span class="k">4</span><i class="ico sm">${ITEM_SVG.smoke}</i><b>${sm}</b>`;
        }
      });
    }
    // 진행 막대(장전·붕대)
    const pr = $("progress"); if (MOBILE && !pr._mt) { pr._mt = 1; pr.style.top = "29%"; }   // 폰: 체력 숫자와 겹치지 않게 조준점 위로(12/17 감독)
    const mateDown = st.teamMode && f.alive && !f.downed ? S.downedMateNear(st, f) : null;
    if (st.teamMode && f.alive && (f.downed || (mateDown && f.input.revive))) {
      pr.classList.remove("hidden");
      const tg = f.downed ? f : mateDown, rv = tg.revBy >= 0 || (mateDown && f.input.revive && tg.reviveT > 0);
      pr.querySelector(".lbl").textContent = f.downed ? (rv ? "동료가 살리는 중…" : `쓰러짐 · 동료 쪽으로 기어가세요 ${Math.ceil(f.hp * S.BLEED / 100)}초`) : `살리는 중 · ${tg.name}`;
      pr.querySelector(".bar i").style.width = (rv ? Math.min(1, tg.reviveT / S.REVIVE_T) * 100 : f.downed ? f.hp : 0).toFixed(0) + "%";
      pr.classList.toggle("down", f.downed && !rv); pr.classList.add("team");
    } else if (f.alive && (f.reloadT > 0 || f.healT > 0)) {
      pr.classList.remove("down", "team");
      pr.classList.remove("hidden");
      const isHeal = f.healT > 0;
      const k = isHeal ? 1 - f.healT / 2.6 : 1 - f.reloadT / (S.WEAPONS[slot ? slot.w : "pistol"].reload);
      pr.querySelector(".lbl").textContent = isHeal ? "붕대 감는 중" : slot && slot.w === "bow" ? "화살 메기는 중" : "장전 중";
      pr.querySelector(".bar i").style.width = (k * 100).toFixed(0) + "%";
    } else pr.classList.add("hidden");
    updateDownUI(f, mateDown);
    // 줍기 안내
    const inV = f.alive && f.veh >= 0 ? st.vehicles[f.veh] : null;
    const drv = !!(inV && f.seat === 0);
    if (lastHud.drv !== drv) { lastHud.drv = drv; document.body.classList.toggle("driving", drv); const jb = $("tb-jump"); if (jb) jb.textContent = drv ? "멈춤" : "점프"; if (drv) { drvAt = performance.now(); if (keyTipT > 0) { keyTipT = 0; const kh = $("keys-hint"); if (kh) kh.classList.add("hidden"); } } }   // 운전 중엔 걷기 조작 안내를 내림
    if (drv) {
      const kmh = Math.round(Math.hypot(inV.v, inV.lat || 0) * 3.6), h = inV.hp / S.VEH[inV.kind].hp;
      if (lastHud.kmh !== kmh) { lastHud.kmh = kmh; $("spd-n").textContent = kmh; }
      if (lastHud.vhp !== h) { lastHud.vhp = h; const e = $("spd-hp"); e.style.width = Math.max(0, h * 100).toFixed(0) + "%"; e.classList.toggle("low", h < 0.35); }
    }
    let near = f.alive && !f.downed && !inV ? S.nearestPickup(st, f, 2.6, q => q.kind === "weapon") : null;
    if (near && !MOBILE && f.reloadT > 0 && VH <= 600) near = null;   // 낮은 창: 줍기 안내가 장전 막대와 겹치지 않게
    if (near && near.bench && ((!MOBILE && f.reloadT > 0) || (st.range.run && f.pitch > -0.25))) near = null;   // 사격장: 장전 막대와 겹치지 않게, 도전 중에는 탁자를 내려다볼 때만
    const vNear = f.alive && !f.downed && !inV && !(near && Math.hypot(near.x - f.x, near.z - f.z) < 2.0) ? S.vehicleNear(st, f) : null;
    const pe = $("prompt");
    if ($("tb-revive")) $("tb-revive").classList.toggle("hidden", !(MOBILE && mateDown));
    if (mateDown && !f.input.revive) {
      setHTML("prompt", `${MOBILE ? "" : "<kbd>E</kbd>"}${MOBILE ? "'살리기'" : ""} 누르고 있기 · <b style="color:#7ff5e0">${mateDown.name}</b> 살리기`);
      pe.classList.remove("hidden");
      if (MOBILE) $("tb-use").classList.add("hidden");
    } else if (mateDown) { pe.classList.add("hidden"); if (MOBILE) $("tb-use").classList.add("hidden"); }
    else if (drv && performance.now() - drvAt > (MOBILE ? 4500 : 7000)) { pe.classList.add("hidden"); if (MOBILE) { const b = $("tb-use"); b.classList.remove("hidden"); if (b.textContent !== "내리기") b.textContent = "내리기"; } }   // 조작 안내는 타고 7초만
    else if (inV || (vNear && f.fallT <= 0)) {
      // 탈것: 타기·내리기(E / 폰 '타기'·'내리기')
      const v = inV || vNear, nm = v.kind === "jeep" ? "지프" : "오토바이", D = S.VEH[v.kind];
      const hp = `<span class="vhp"><i style="width:${Math.max(0, v.hp / D.hp * 100).toFixed(0)}%"></i></span>`;
      const free = v.seats.filter(x => x < 0).length;
      const html = inV ? `${MOBILE ? "" : "<kbd>E</kbd>"}내리기 · ${nm} ${f.seat === 0 ? (MOBILE ? "운전 · 막대 민 쪽으로 감" : "운전 · <kbd>W</kbd> 가기 <kbd>S</kbd> 서기·뒤로 · <kbd>A</kbd><kbd>D</kbd> 꺾기 · <kbd>Space</kbd> 멈춤(꺾으면서 누르면 미끄러짐) · 마우스 둘러보기(놓으면 앞) · <kbd>V</kbd> " + (driveTP ? "1인칭" : "3인칭")) : "뒷자리 · 쏠 수 있음"} ${hp}`
        : `${MOBILE ? "" : "<kbd>E</kbd>"}타기 · ${nm} <span style="opacity:.7">(${v.seats[0] < 0 ? "운전석" : "빈 자리 " + free})</span> ${hp}`;
      setHTML("prompt", html);
      pe.classList.remove("hidden"); pe.classList.toggle("drv", !!inV);
      if (MOBILE) { const b = $("tb-use"); b.classList.remove("hidden"); const t = inV ? "내리기" : "타기"; if (b.textContent !== t) b.textContent = t; }
    }
    else if (near && f.fallT <= 0) {
      pe.classList.remove("drv");
      { const w = near.bench ? "들기" : "줍기"; if (MOBILE && $("tb-use").textContent !== w) $("tb-use").textContent = w; }
      const W = S.WEAPONS[near.w], T = S.TIERS[near.tier || 0];
      const cur = f.slots[S.slotOf(near.w)];   // 12/16: 주운 총은 제 칸(주무기/보조무기)의 총과 바뀜
      const swap = cur ? ` <span style="opacity:.7">(${S.WEAPONS[cur.w].kind}${wa(S.WEAPONS[cur.w].kind)} 바꾸기)</span>` : "";   // 12/22: 받침 있으면 '과'(권총과), 없으면 '와'(리볼버와)
      if (near.bench) setHTML("prompt", cur && cur.w === near.w ? `들고 있는 총 · ${W.kind} <span style="opacity:.65;font-size:.85em">${W.name}</span>` : `${MOBILE ? "" : "<kbd>E</kbd>"}들기 · ${W.kind} <span style="opacity:.65;font-size:.85em">${W.name}</span>`);
      else setHTML("prompt", `${MOBILE ? "" : "<kbd>E</kbd>"}줍기 · <span class="tier" style="color:${T.color}">${T.name}</span> ${W.kind} <span style="opacity:.65;font-size:.85em">${W.name}</span>${swap}`);
      pe.classList.remove("hidden");
      if (MOBILE) $("tb-use").classList.remove("hidden");
    } else { pe.classList.add("hidden"); if (MOBILE) $("tb-use").classList.add("hidden"); }
    // 밀물 밖
    let out = Math.hypot(f.x - z.x, f.z - z.z) > z.r && f.alive, wet = "";
    if (st.world.tide) {   // 밀물전: 헤엄 중 · 힘이 빠짐 · 곧 잠길 자리
      const w = st.world, q = D && D.stage === "fight" ? S.tideNext(S.duelMapOf(st), D.rt) : null; out = f.alive && f.swim && f.swimT > S.TIDE.TIRE;
      wet = !f.alive ? "" : out ? "힘이 빠져 체력이 깎여요 · 물 밖으로" : f.swim ? "헤엄치는 중 · 총을 못 쏴요" : q && (q.up || (q.t > 0 && q.t < 8)) && q.lv - f.y > 0.9 ? "여기는 곧 물에 잠겨요 · 높은 곳으로" : "";
      if (lastHud.wet !== wet) { lastHud.wet = wet; const e = $("out-warn"); if (wet) e.textContent = wet; e.classList.toggle("soft", !!wet && !out); }
    }
    // 위 가운데 알림은 한 줄만: 밀물 밖 > 착지 중 > 밀물 알림
    // 시작 알림판은 떨어지는 동안에만(착지하면 바로 닫음). 착지 안내는 시작 알림판 둘째 줄에 합침
    if (bannerKind === "start" && !(f.fallT > 0) && bannerT > 0) { bannerT = 0; $("banner").classList.add("hidden"); }
    $("out-warn").classList.toggle("hidden", !(st.world.tide ? wet : out));
    $("zone-tint").style.opacity = out && f.alive ? 1 : 0;
    $("drop-msg").classList.add("hidden");
    if (keyTipT > 0) { keyTipT -= dt; if (keyTipT <= 0) { const kh = $("keys-hint"); if (kh) kh.classList.add("hidden"); } }
    $("banner").style.visibility = out || wet ? "hidden" : "";
    coachTick(dt, f, out);
    // 조준점 벌어짐: 실제 탄 퍼짐(라디안)을 현재 시야각(fovNow)·화면 높이에 정확히 투영
    const W = S.curWeapon(f);
    const spread = W.melee ? 0.015 : S.currentSpread(f, W) * (W.arrow ? 1.7 - 0.7 * S.drawPow(BOWA.d * S.ARROW.draw) : 1);
    const halfH = VH * 0.5;
    const rawGap = Math.tan(Math.min(0.45, spread)) / Math.tan(fovNow * Math.PI / 360) * halfH;
    crossPunch = dt > 0 ? crossPunch * Math.exp(-dt * 13) : crossPunch; if (crossPunch < 0.3) crossPunch = 0;
    let targetGap = Math.max(3, Math.min(halfH * 0.34, rawGap)) + crossPunch;
    // 12/24 밤 BK '움직이면 산탄총 과녁 같은 가로줄이 생겼다 멈추면 사라진다': 걷기·달리기로 벌어진 네 줄이 갑자기 튀어나온 선처럼 보였음 → 달릴 땐(총을 내림) 줄을 지우고 점만,
    // 걸을 땐 흐리게 천천히 벌어짐. 쏘는 동안과 쏜 직후 0.6초는 예전처럼 또렷하게 실제 퍼짐 그대로
    crossHot = (f.input && f.input.fire) || crossPunch > 1 || (f.bloom || 0) > 0.002 ? 0.6 : Math.max(0, crossHot - dt);
    const tickOp = W.melee ? 1 : crossHot > 0 ? 1 : f.sprint ? 0 : 1 - 0.7 * Math.min(1, Math.max(0, (f.moveSpd - 1.2) / 2.5));
    // 쏘지 않고 움직이는 동안은 서 있을 때보다 최대 10점까지만 벌림(쏘는 순간 실제 퍼짐까지 바로 벌어짐)
    if (crossHot <= 0 && !W.melee && f.moveSpd > 0.3) { const s0 = S.currentSpread(crossStill.of(f), W); targetGap = Math.min(targetGap, Math.max(3, Math.min(halfH * 0.34, Math.tan(Math.min(0.45, s0)) / Math.tan(fovNow * Math.PI / 360) * halfH)) + 10); }
    crossOp = dt > 0 ? crossOp + (tickOp - crossOp) * Math.min(1, dt * (crossHot > 0 ? 40 : 12)) : tickOp;
    if (Math.abs(crossOp - tickOp) < 0.02) crossOp = tickOp;
    const rate = targetGap > crossGap ? (crossPunch > 1 ? 60 : crossHot > 0 ? 36 : 10) : 18;
    crossGap = dt > 0 ? crossGap + (targetGap - crossGap) * Math.min(1, dt * rate) : targetGap;
    { const bd = $("bow-draw"), d = W.arrow && f.alive ? BOWA.d : 0; if (bd && bd._d !== d) { bd._d = d; bd.style.opacity = d > 0.02 ? 1 : 0; bd.firstChild.style.transform = `scaleX(${d.toFixed(2)})`; bd.classList.toggle("full", d >= 1); } }   // 활을 당긴 만큼
    const ch = $("crosshair");
    if (Math.abs(crossGap - lastCrossGap) >= 0.25) {
      lastCrossGap = crossGap;
      const dp = window.devicePixelRatio || 1, g = Math.round(crossGap * dp) / dp;   // 화면 점에 딱 맞춤(반 점 자리에선 벌어질 때 줄이 흐렸다 또렷했다 지글거림)
      ch.children[0].style.top = (-g - 9) + "px"; ch.children[1].style.top = g + "px";
      ch.children[2].style.left = (-g - 9) + "px"; ch.children[3].style.left = g + "px";
    }
    ch.className = (adsAmt > 0.6 && W.scope) ? "ads" : W.melee || (W.arrow && adsAmt > 0.5) ? "fist" : "";
    { const ads = adsAmt > 0.6 && W.scope, o = ads || W.melee || (W.arrow && adsAmt > 0.5) ? "" : crossOp >= 0.98 ? "" : crossOp.toFixed(2); if (o !== lastCrossOp) { lastCrossOp = o; for (let i = 0; i < 4; i++) ch.children[i].style.opacity = o; } }
    { const sc_ = adsAmt > 0.85 && !!W.scope; $("scope").classList.toggle("hidden", !sc_); if (document.body.classList.contains("scoping") !== sc_) document.body.classList.toggle("scoping", sc_); }   // 12/22: 조준경 안에서는 가운데 알림을 위 어두운 띠로 올림(조준 가림 없게)
    ch.style.display = (adsAmt > 0.85 && W.scope) || !f.alive || f.downed || (f.veh >= 0 && f.seat === 0) ? "none" : "";
    ch.style.opacity = W.scope || W.melee || W.arrow ? 1 : Math.max(0, 1 - adsAmt * 2.2);   // 조준 중엔 가늠쇠로 겨눔
    // 다침 테두리
    { const low = f.hp < 30 && f.alive && !f.downed ? 1 : 0;   // 12/22(4차 눈가림 평가 '체력 18 인데 폰은 막대 색만 바뀜'): 체력 30 아래면 가장자리 붉은 테를 또렷하게(값이 고정이라 매 프레임 다시 그리지 않음)
      // 12/23(여덟 번째 채점 '폰에서 한 대 맞으면 온 화면이 빨강'): 테 굵기를 화면 높이에 맞추고(폰 390 = 약 0.43배), 맞은 순간은 가장자리만 절반 진하기. 방향은 붉은 활 표시가 알림
      const vk = Math.min(1, Math.max(0.4, VH / 900));
      const vs = `inset 0 0 ${((60 + hurtFlash * 60 + low * 50 + (f.downed ? 60 : 0)) * vk).toFixed(0)}px ${((hurtFlash * 14 + low * 14 + (f.downed ? 30 : 0)) * vk).toFixed(0)}px rgba(214,44,30,${(hurtFlash * 0.34 + low * 0.36 + (f.downed ? 0.2 : 0)).toFixed(2)})`; if (lastHud.vs !== vs) { lastHud.vs = vs; $("vign").style.boxShadow = vs; } }
    if (killFlashOn) {
      const kf = $("killflash");
      if (kf) kf.style.opacity = killFlash > 0.01 ? killFlash.toFixed(2) : "0";
      if (killFlash <= 0.01) killFlashOn = false;
    }
    if (centerT > 0 && (centerT -= dt) <= 0) { centerKind = ""; $("center-msg").classList.remove("on"); }
    if (bannerT > 0 && (bannerT -= dt) <= 0) $("banner").classList.add("hidden");
    if (hitT > 0) { hitT -= dt; if (hitT <= 0) $("hitmark").style.opacity = 0; }
    const dr = $("death-recap");
    if (dr && !dr.classList.contains("hidden")) {
      if (f.alive || resultShown || deathT > 3.1) dr.classList.add("hidden");
      else {
        const rem = Math.max(0, 3 - deathT);
        $("dr-sec").textContent = rem.toFixed(1) + "초";
        $("dr-fill").style.width = (rem / 3 * 100).toFixed(1) + "%";
      }
    }
  }

  // ───────── 봇 그리기·이름표 ─────────
  let _bf = null, _bfFrame = -1, _bs = null, _bsC = null, _bm = null;
  function botFrustum() {
    if (!_bf) { _bf = new THREE.Frustum(); _bs = new THREE.Sphere(); _bsC = new THREE.Vector3(); _bm = new THREE.Matrix4(); }
    if (_bfFrame !== frameNo) { _bfFrame = frameNo; camera.updateMatrixWorld(); _bf.setFromProjectionMatrix(_bm.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); }
    return _bf;
  }
  // 먼 병사용 가벼운 몸(12/13 폰 렉): 꼭짓점을 작은 격자(키의 1/30)로 묶어 삼각형을 줄임. 속성(뼈 가중치·uv)은 원래 것을 같이 쓰고 색인만 새로 → 같은 뼈대로 그대로 움직임
  const _lowGeo = new WeakMap(), _hiGeo = new WeakMap();   // 원래 모양은 userData 가 아니라 여기(복제 때 JSON 으로 따라가지 않게)
  function lowGeo(g) {
    let lg = _lowGeo.get(g); if (lg) return lg;
    const p = g.attributes.position, n = p.count, src = g.index ? g.index.array : null, nt = src ? src.length : n;
    if (!g.boundingBox) g.computeBoundingBox();
    const bb = g.boundingBox, cs = Math.max(bb.max.x - bb.min.x, bb.max.y - bb.min.y, bb.max.z - bb.min.z) / 30;
    const cell = new Map(), rep = new Uint32Array(n);
    for (let i = 0; i < n; i++) {
      const k = Math.floor((p.getX(i) - bb.min.x) / cs) + (Math.floor((p.getY(i) - bb.min.y) / cs) << 10) + (Math.floor((p.getZ(i) - bb.min.z) / cs) << 20);
      const r = cell.get(k); if (r === undefined) { cell.set(k, i); rep[i] = i; } else rep[i] = r;
    }
    const out = [];
    for (let t = 0; t < nt; t += 3) {
      const a = rep[src ? src[t] : t], b = rep[src ? src[t + 1] : t + 1], c = rep[src ? src[t + 2] : t + 2];
      if (a !== b && b !== c && a !== c) out.push(a, b, c);
    }
    lg = new THREE.BufferGeometry();
    for (const k in g.attributes) lg.setAttribute(k, g.attributes[k]);
    lg.setIndex(out); lg.boundingBox = g.boundingBox; lg.boundingSphere = g.boundingSphere;
    _lowGeo.set(g, lg); return lg;
  }
  function gunLod(wa, far) { wa.traverse(o => { if (!o.isMesh || o.isSprite) return; o.castShadow = !far; if (!_hiGeo.has(o)) _hiGeo.set(o, o.geometry); o.geometry = far ? lowGeo(_hiGeo.get(o)) : _hiGeo.get(o); }); }   // 먼 병사 총도 가벼운 모양·그림자 없음
  let _proxyGeo = null, _proxyMat = null;
  function botProxy(rig) {
    if (rig.proxy) return rig.proxy;
    if (!_proxyGeo) {
      const U = window.THREE_EXT && window.THREE_EXT.BufferGeometryUtils;
      const b1 = new THREE.CylinderGeometry(0.18, 0.22, 0.72, 6); b1.translate(0, 1.12, 0);
      const b2 = new THREE.CylinderGeometry(0.15, 0.14, 0.76, 6); b2.translate(0, 0.38, 0);
      const hd = new THREE.SphereGeometry(0.16, 6, 5); hd.translate(0, 1.62, 0);
      const gs = [b1, b2, hd].map(g => { const ng = g.index ? g.toNonIndexed() : g; for (const k of Object.keys(ng.attributes)) if (k !== "position" && k !== "normal") ng.deleteAttribute(k); return ng; });
      _proxyGeo = U ? U.mergeGeometries(gs) : b1;
      _proxyMat = new THREE.MeshStandardMaterial({ color: "#4e5736", roughness: 0.88, metalness: 0 });
    }
    const m = new THREE.Mesh(_proxyGeo, _proxyMat); m.castShadow = false; m.receiveShadow = false; m.visible = false;
    rig.group.add(m); farTone(m, null);   // 가벼운 몸도 먼 거리 톤은 같게(공정)
    return (rig.proxy = m);
  }
  function botLod(rig, far) {
    if (rig.lodFar === far) return; rig.lodFar = far;
    const useProxy = far && isLowDev();
    if (rig.soldier) rig.soldier.visible = !useProxy;
    if (rig.gear) for (const m of rig.gear) m.visible = !far;
    helmShow(rig);
    if (rig.skins) for (const m of rig.skins) {
      m.visible = !useProxy;
      m.castShadow = !far && !/Eye|Belt/.test(m.name);
      if (!useProxy) { if (!_hiGeo.has(m)) _hiGeo.set(m, m.geometry); m.geometry = far ? lowGeo(_hiGeo.get(m)) : _hiGeo.get(m); }
    }
    if (rig.vest && useProxy) rig.vest.visible = false;
    if (rig.weaponAnchor) { rig.weaponAnchor.visible = !useProxy; if (!useProxy) gunLod(rig.weaponAnchor, far); }
    if (useProxy || rig.proxy) botProxy(rig).visible = useProxy;
  }
  function updateFighters(dt) {
    if (vis && vis.range) vis.range.update(dt, st, camera);   // 사격장: 허수아비·장독·쇠판·징
    // r3: 가림 확인 0.2 → 0.1초(벽 뒤로 숨은 적의 이름표·점이 늦게 사라지지 않게). 12/25: 모두를 같은 장면에 몰아서 하던 것 → 사람마다 0.1초씩, 시작만 엇갈리게
    const camPos = camera.position;
    // 12/23: 덤불 잎이 병사 몸을 잘게 자르지 않게 병사 자리를 넘김(그리기만, 표시 없음). 차에 탄 사람·나는 뺌
    const bod = vis && vis.bodies && vis.bodies();
    if (bod) for (let i = 0; i < 8; i++) {
      const fv = fighterVis[i], f = fv && fv.f, on = f && fv.rig && f !== player && fv.rig.group.visible && !(f.veh >= 0), p = on && fv.rig.group.position;
      if (on) bod[i].set(p.x, p.y, p.z, !f.alive || f.downed ? 0.7 : f.crouch ? 1.45 : 2.0); else bod[i].w = 0;
    }
    for (const fv of fighterVis) {
      if (!fv || !fv.rig || fv.f === player) continue;
      const f = fv.f, rig = fv.rig;
      if (fv.glint && (!f.alive || !rig.group.visible)) fv.glint.visible = false;
      if (!f.alive) {
        if (fv.deadT >= 0) {
          fv.deadT += dt;
          { const p = rig.group.position, gy = S.groundAt(st.world, f.x, f.z, p.y + 0.3); fv.dieY = gy; if (fv.deadT <= BODY_T && p.y > gy + 0.01) { fv.fallV = (fv.fallV || 0) + 14 * dt; p.y = Math.max(gy, p.y - fv.fallV * dt); } }   // 뛰다가·차 위에서 쓰러지면 땅까지 떨어짐
          // 12/24 쓰러진 몸은 빛 조각으로 터지지 않고(장난감처럼 보임) 흙먼지와 함께 눕고, 잠시 남았다가 땅으로 가라앉음(피 없음)
          if (fv.deadT > 0.85 && !fv.burst) { fv.burst = true; if (Math.abs(f.y - S.heightAt(st.world, f.x, f.z)) < 1.2 && f.y > 0.3) puff(f.x, f.y + 0.12, f.z, "#a3937a", MOBILE ? 3 : 5, 1.3, 0.35); }
          if (fv.deadT > BODY_T) {
            const k = (fv.deadT - BODY_T) / 1.6;
            rig.group.position.y = fv.dieY - k * k * 0.55;
            if (k >= 1) rig.group.visible = false;
          }
          if (rig.mixer) rig.mixer.update(dt * 1.45);   // 맞고 나서 바로 무너지게(느리게 주저앉아 살아 있는 줄 알던 것)
          if (fv.tag) {
            if (fv.deadT < 3 && f._mate) {   // 12/23: 쓰러진 적 위에도 이름을 띄우지 않음(BK 12/22 '적 표시 없음', 조준점 앞을 가림). 우리 편만
              const p = project(f.x, f.y + 1.6, f.z);
              const okT = p.ok && !(p.x > VW - (MOBILE ? 300 : 360) && p.y < (MOBILE ? 230 : 450));
              fv.tag.style.display = okT ? "" : "none";
              if (okT) tagList.push({ fv, x: p.x, y: p.y, d: 1e3 + Math.hypot(f.x - camPos.x, f.z - camPos.z) });
              fv.tagName.textContent = `${f.name} · 탈락`; fv.tag.classList.add("out"); fv.tagHpBox.style.display = "none";
            } else fv.tag.style.display = "none";
          }
        }
        continue;
      }
      rig.group.visible = true; rig.group.matrixWorldAutoUpdate = true; rig.group.scale.set(1, 1, 1);
      rig.group.position.set(f.x, f.y, f.z);
      rig.group.rotation.order = "YXZ"; rig.group.rotation.y = f.yaw + Math.PI; rig.group.rotation.x = f.downed ? 0.5 : 0; rig.group.rotation.z = f.downed || rig.gaitOn ? 0 : (f.lean || 0) * 0.19;   // 12/24: 기울임이 판정 머리와 반대쪽이던 것 바로잡음 · 쓰러짐: 앞으로 숙여 웅크림 · 기울여 보기: 좌우 상체 기울임
      if (f.veh >= 0) seatPose(rig.group, f, rig); else rig.sit = false;
      const W = S.curWeapon(f);
      setBotGun(fv, f.slots[f.cur] && !f.downed ? f.slots[f.cur].w : null);
      // 저격총 조준 반짝임(네온 듀얼처럼 상대 렌즈가 빛남): 나를 향해 조준경을 들여다보는 저격수만, 멀수록 크게(놓치지 않게)
      { const sn = f.ads && f.slots[f.cur] && f.slots[f.cur].w === "sniper" && !f.downed && f.alive;
        let on = false;
        if (sn) { const dx = camPos.x - f.x, dz = camPos.z - f.z, L = Math.hypot(dx, dz) || 1, fx = -Math.sin(f.yaw), fz = -Math.cos(f.yaw); on = (dx * fx + dz * fz) / L > 0.93 && L > 12; }
        if (on && !fv.glint) { fv.glint = new THREE.Sprite(_glintMat || (_glintMat = new THREE.SpriteMaterial({ map: softTex("rgba(255,250,225,1)", "rgba(255,240,200,0)"), transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, depthTest: true }))); scene.add(fv.glint); }
        if (fv.glint) { fv.glint.visible = on; if (on) { const L = Math.hypot(camPos.x - f.x, camPos.z - f.z), k = (0.35 + L * 0.012) * (0.8 + 0.2 * Math.sin(performance.now() / 90)); fv.glint.scale.set(k, k, 1); fv.glint.position.set(f.x - Math.sin(f.yaw) * 0.35, f.y + (f.crouch ? 1.05 : 1.55), f.z - Math.cos(f.yaw) * 0.35); } }
      }
      if (fv.marker) { const dn = f.downed; if (fv._dn !== dn) { fv._dn = dn; fv.marker.material.color.set(dn ? "#ff5a4a" : teamCol(f)); } fv.marker.scale.setScalar(dn ? 1.6 + Math.sin(performance.now() / 160) * 0.4 : 1); if (!dn) fv.marker.scale.y = 1.5; fv.marker.position.y = dn ? 1.5 : 2.25; }
      const spd = f.moveSpd;
      let anim = "idle";
      if (f.downed) anim = spd > 0.3 ? "crouchWalk" : "crouch";
      else if (!f.onGround && f.fallT <= 0) anim = "jump";
      else if (f.fallT > 0) anim = "jump";
      else if (f.veh >= 0) anim = f.crouch && !rig.canSit ? "crouch" : "idle";   // 차에 앉음: 앉은 자세는 sitBones(지프 뒤는 서 있음)
      else if (f.crouch) anim = spd > 0.5 ? "crouchWalk" : "crouch";
      else if (spd > (fv.anim === "run" ? 2.45 : 2.8)) anim = "run";
      else if (spd > 0.5) anim = "walk";
      playAnim(fv, anim); gait(rig, f, dt, anim);
      const dist = Math.hypot(f.x - camPos.x, f.z - camPos.z);
      // 렉 줄이기: 화면 밖(가까운 8m 제외) 봇은 그리지 않고, 35m 넘으면 장비 조각·그림자 끔
      const inView = dist < 8 || botFrustum().intersectsSphere(_bs.set(_bsC.set(f.x, f.y + 1, f.z), 1.6));
      rig.group.visible = inView; rig.group.matrixWorldAutoUpdate = inView;   // 보이게 되는 장면에서 바로 행렬이 맞게(손 위치 계산 전)
      const farBot = dist > (isLowDev() ? 18 : LIGHT ? 25 : 35);
      if (rig.vest) {   // 12/24: 방탄이 깨진 바로 다음 총알에 쓰러지면 조끼가 한 장 만에 없어지던 것 → 깨지고 0.6초 뒤에 벗겨짐(그 안에 쓰러지면 입은 채로)
        if (f.armor > 0) fv.vestT = 0.6; else if (fv.vestT > 0) fv.vestT -= dt;
        rig.vest.visible = fv.vestT > 0 && !(farBot && isLowDev());
      }
      if (fv.marker && !f._mate) fv.marker.visible = false;   // 12/22 BK: 적 머리 위 색 조각도 없앰(우리 편만 표시)
      botLod(rig, farBot);   // 먼 병사: 가벼운 몸·그림자 없음(약한 기기 18m / 폰 25m 부터)
      if (!inView) { if (rig.mixer && Math.random() < 0.25) rig.mixer.update(dt * 4); }   // 화면 밖: 동작은 가끔만
      else {
        if (rig.mixer && (dist < 80 || Math.random() < 0.3)) rig.mixer.update(dist < 80 ? dt : dt / 0.3);
        { const w = f.slots[f.cur], on = !!(w && w.w === "sniper" && slingOk(f)); fv.slT = on ? Math.min(0.3, (fv.slT || 0) + dt) : 0; rig.sling = fv.slT >= 0.3; }   // 뛰는 저격수는 총을 등에(다른 사람 눈에도)
        rig.postAnimate(dt, (!W.melee || W.wind > 0) && !rig.sling, 0);
      }
      if (fv.flashT > 0 && (fv.flashT -= dt) <= 0 && fv.mfS) fv.mfS.visible = false;
      // 12/21 숨소리 들킴: 숨찬 적(wind > 0.3)이 6m 안이면 헐떡임이 좌우로 들림(봇이 듣는 거리와 같음, island-sim BREATH_R)
      if ((f.wind || 0) > 0.3 && dist < 6 && player.alive && f.alive && !f.downed && f.veh < 0 && !(st.teamMode && f.team === player.team)) {
        fv.brT = (fv.brT || 0) - dt;
        if (fv.brT <= 0) { fv.brIn = !fv.brIn; fv.brT = (fv.brIn ? 0.62 : 0.48) * (1 + (1 - Math.min(1, f.wind)) * 0.6); const d3 = dirTo(f.x, f.y, f.z); SFX.breathAt && SFX.breathAt(Math.min(1, f.wind * 1.3) * (1 - dist / 7), fv.brIn, d3.pan, d3.back, 0.92 + (f.id % 6) * 0.03); }
      }
      // 발소리(12/17 소리 방향): 상태별 들리는 거리(조용히 걷기·앉기 = 안 들림, 물은 '철벅' 22m) · 바닥 4가지 · 좌우·뒤·위아래층
      if (f.onGround && spd > 1 && dist < 26 && player.alive && f.veh < 0) {
        fv.stepT -= dt * (spd > 5.8 ? 1.4 : 1);
        if (fv.stepT <= 0) { fv.stepT = 0.42; const so = stepSound(f, spd); if (so.range && dist < so.range) { const d3 = dirTo(f.x, f.y, f.z); AUD() && AUD().stepSurf && AUD().stepSurf(so.surf, dist, so.range, d3.pan, d3.back, d3.thru); if (so.surf === "water" && inView) wadeSplash(f); } }
      }
      // 이름표: 보이는(가리지 않은) 상대만
      if (fv.losT === undefined) fv.losT = f.id % 8 * 0.0125; if ((fv.losT -= dt) <= 0) { fv.losT = 0.1; fv.visible = f._mate || (dist < 90 && (f === spectate || S.canSee(st, spectate || player, f))); }
      if (fv.tag && f._mate) {   // 동료 이름표: 늘 보임(청록) + 체력 막대, 쓰러지면 '쓰러짐'과 살리기 막대
        const p = project(f.x, f.y + (f.downed ? 1.2 : f.crouch ? 1.45 : 2.05), f.z);
        const hudZone = p.x > VW - (MOBILE ? 300 : 360) && p.y < (MOBILE ? 230 : 450);
        const show = p.ok && !hudZone && dist < 400;
        fv.tag.style.display = show ? "" : "none";
        if (show) {
          tagList.push({ fv, x: p.x, y: p.y, d: dist });
          const key = f.downed ? "d" + Math.round(f.reviveT * 10) + (f.revBy >= 0) : "u";
          if (fv.tagKey !== key) { fv.tagKey = key; fv.tag.classList.toggle("down", f.downed); fv.tagName.textContent = f.downed ? (f.revBy >= 0 ? `${f.name} · 살리는 중` : `${f.name} · 쓰러짐`) : f.name; }
          fv.tag.style.opacity = 1; fv.tagHpBox.style.display = "";
          fv.tagHp.style.width = (f.downed && f.revBy >= 0 ? Math.min(100, f.reviveT / S.REVIVE_T * 100) : Math.max(0, f.hp)) + "%";
        }
      } else if (fv.tag) {
        const p = project(f.x, f.y + (f.downed ? 1.2 : f.crouch ? 1.45 : 2.05), f.z);
        // 12/22 BK: 적 위에는 이름·점·선·체력 막대를 띄우지 않음(우리 편만 이름 — 군복으로 숨는 맛). 쓰러져 지켜보는 중에만 이름이 보임
        const hudZone = p.x > VW - (MOBILE ? 300 : 360) && p.y < (MOBILE ? 230 : 450);
        const show = !!spectate && !(st.teamMode && !st.over) && p.ok && fv.visible && dist < 70 && !hudZone;
        fv.tag.style.display = show ? "" : "none";
        if (show) {
          tagList.push({ fv, x: p.x, y: p.y, d: dist });
          fv.tag.style.opacity = dist < 55 ? 1 : Math.max(0, 1 - (dist - 55) / 15);
          if (!fv.tagNoHp) { fv.tagNoHp = true; fv.tagHpBox.style.display = "none"; }
        }
      }
    }
    // 이름표 겹침: 가까운 사람 먼저, 이미 놓인 것과 60px 안이면 위로 16px씩 밀기
    tagList.sort((a, b) => a.d - b.d);
    const bnR = tagList.length && bannerT > 0 ? $("banner").getBoundingClientRect() : null;
    const cmR = tagList.length && centerT > 0 ? $("center-msg").getBoundingClientRect() : null;   // 12/22: '처치! 이름' 큰 글자와 이름표가 겹치지 않게
    for (let i = 0; i < tagList.length; i++) {
      const t = tagList[i];
      for (let n = 0; n < 4; n++) { let hit = false; for (let j = 0; j < i; j++) { const o = tagList[j]; if (Math.abs(o.x - t.x) < 60 && Math.abs(o.y - t.y) < 16) { t.y -= 16; hit = true; } } if (!hit) break; }
      if (bnR && t.y > bnR.top - 4 && t.y - 34 < bnR.bottom + 4 && Math.abs(t.x - (bnR.left + bnR.right) / 2) < (bnR.right - bnR.left) / 2 + 40) t.y = bnR.bottom + 40;   // 알림 띠와 겹치면 이름표를 띠 아래로
      if (cmR && cmR.width > 0 && t.y > cmR.top - 6 && t.y - 34 < cmR.bottom + 6 && Math.abs(t.x - (cmR.left + cmR.right) / 2) < (cmR.right - cmR.left) / 2 + 50) {
        if (t.d >= 1e3) { t.fv.tag.style.display = "none"; continue; }   // 방금 쓰러진 사람의 '이름 · 탈락'은 큰 글자가 이미 말해 줌 → 숨김
        t.y = cmR.bottom + 40;
      }
      t.fv.tag.style.left = t.x.toFixed(0) + "px"; t.fv.tag.style.top = t.y.toFixed(0) + "px";
    }
    tagList.length = 0;
    for (const q of pendTr) {
      let mx = q.ox, my = q.oy, mz = q.oz; const mf = q.fv && q.fv.rig && q.fv.rig.group.visible && q.fv.rig.muzzleFlash;
      if (mf) { mf.updateWorldMatrix(true, false); (_trP || (_trP = new THREE.Vector3())).setFromMatrixPosition(mf.matrixWorld); mx = _trP.x; my = _trP.y; mz = _trP.z; }
      if (mf && q.fv.mfS) shooterFlash(q.fv, mx, my, mz, q.dist);
      for (const s of q.shots) tracer(mx, my, mz, s.x, s.y, s.z, "#ffd38a", true);
    }
    pendTr.length = 0;
    if (pendOwn) ownShotFx();
  }
  // 12/22 먼 적 찾기(적 머리 위 표시 없음): 쏘는 순간 총구 불꽃이 멀어도 화면 높이의 일정 비율보다 작아지지 않음(눈부심처럼). PC·폰 같은 비율, 조준경으로 당겨 보면 그만큼 덜 키움
  // 키우는 건 눈에서 그 총구까지 트여 있을 때만: 벽·바위 뒤에서 쏘면 원래 크기 그대로라 번짐이 벽 옆으로 새지 않음
  function shooterFlash(fv, x, y, z, dist) {
    const c = camera.position, dx = x - c.x, dy = y - c.y, dz = z - c.z, L = Math.hypot(dx, dy, dz) || 1, far = L * 2 * Math.tan(camera.fov * Math.PI / 360) * FAR_FLASH;
    let w = 0.9;
    if (far > w) { const r = S.castRay(st, c.x, c.y, c.z, dx / L, dy / L, dz / L, Math.max(0.1, L - 0.4), fv.f.id, false); if (!(r && r.hit) || r.hit.kind === "veh") w = far; }
    w *= (0.88 + Math.random() * 0.24) * (Q.noPost && w > 0.9 ? 1.25 : 1);
    const m = fv.mfS; m.position.set(x, y, z); fv.rig.group.worldToLocal(m.position); m.scale.set(w, w, 1); m.material.map.offset.x = Math.floor(Math.random() * 4) / 4; m.material.rotation = Math.random() * 6.283;
    const np = Q.noPost;   // 폰은 번짐 후처리가 없어 같은 그림이 훨씬 약함 → 속·둘레를 진하게 해 PC 와 같은 세기로
    m.material.color.setScalar(np ? 1.5 : flashHot()); m.material.opacity = np ? 2 : 1; m.visible = true; fv.flashT = dist > 25 ? 0.075 : 0.05;
  }
  // 내 총알 줄·순간 빛: 이번 그림에 그려진 총구에서. 빛은 총구보다 0.85m 앞(총구에 붙이면 코앞 쇠·장갑이 주황으로 탐), 벽이 더 가까우면 벽 앞까지만
  function ownShotFx() {
    const q = pendOwn; pendOwn = null; const mw = muzzleWorld(), s0 = q.shots[0], fd = Math.min(0.85, s0 ? Math.max(0.1, Math.hypot(s0.x - mw.x, s0.y - mw.y, s0.z - mw.z) * 0.6) : 0.85), cp = Math.cos(pitch) * fd;
    const lp = fx.flashLight.position.copy(mw); if (vm && vmMuzzle) { vm.updateMatrixWorld(true); lp.copy(vmMuzzle).applyMatrix4(vm.matrixWorld); }   // 조준 중에도 눈이 아니라 진짜 총구 앞에서
    lp.x -= Math.sin(yaw) * cp; lp.y += Math.sin(pitch) * fd + 0.05; lp.z -= Math.cos(yaw) * cp;
    for (const s of q.shots) { if (s.pen && s.kind === "collider") continue; if (q.pel && Math.random() < 0.5) continue; tracer(mw.x, mw.y, mw.z, s.x, s.y, s.z); }
  }
  // ── 총구 연기(12/27 BK '무기 발사 이후 연기가 나오는 게 부자연스러워'): 전에는 꼬불꼬불한 띠 한 장이 총에 붙어 총을 돌리면 통째로 따라 돌고, 큰 총은 둥근 얼룩이 위로 튀었음.
  //  이제 (1) 쏜 순간 가스는 총구 앞으로 훅 밀려 나가 금세 느려지며 넓고 옅게 풀리고, (2) 이어 쏴 달궈진 총구의 실연기는 나온 자리에 그대로 남아 떠오름(총을 돌려도 안 따라옴). 실연기 전체가 그리기 1번
  const WN = 26; let vmWisp = null, vmHeat = 0, heatAge = 9, wispGap = 0, wispSeed = 0, wispN = 0; const wispQ = [];
  function wispInit() {
    const g = new THREE.BufferGeometry(), I = []; for (let i = 0; i < WN - 1; i++) { const a = i * 2; I.push(a, a + 1, a + 2, a + 1, a + 3, a + 2); }
    g.setAttribute("position", new THREE.BufferAttribute(new Float32Array(WN * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setAttribute("wv", new THREE.BufferAttribute(new Float32Array(WN * 6), 3).setUsage(THREE.DynamicDrawUsage)); g.setIndex(I);
    const m = new THREE.ShaderMaterial({ transparent: true, depthWrite: false, side: THREE.DoubleSide, uniforms: { uC: { value: new THREE.Color("#b9b6b0") } },
      vertexShader: "attribute vec3 wv; varying vec3 vW; void main() { vW = wv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0); }",
      fragmentShader: `uniform vec3 uC; varying vec3 vW;
        void main() { float x = vW.x, e = 1.0 - x * x, n = 0.78 + 0.22 * sin(vW.y * 3.1 + x * 2.0); float a = e * e * n * vW.z; if (a < 0.003) discard; gl_FragColor = vec4(uC, a);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
        }` });
    vmWisp = new THREE.Mesh(g, m); vmWisp.visible = false; vmWisp.frustumCulled = false; vmWisp.renderOrder = 5; vmWisp.castShadow = false; scene.add(vmWisp); wispQ.length = 0; vmHeat = 0;
  }
  function heatShot(FL) { if (!FL.fr) return; vmHeat = Math.min(1, vmHeat + (FL.smoke ? 0.5 : 0.12)); heatAge = 0; }
  function updateWisp(dt) {
    if (!vmWisp || (vmHeat <= 0 && !wispQ.length)) return;
    if (vmWisp.userData.id !== vmId) { if (heatAge > 0.1) vmHeat = 0; vmWisp.userData.id = vmId; }   // 총을 바꾸면 더 안 나옴(이미 나온 연기는 그 자리에서 풀림)
    heatAge += dt; if (heatAge > 0.25) vmHeat *= Math.exp(-dt / 0.9);
    const on = vmHeat > 0.3 && heatAge > 0.12 && vm && vm.visible; let mw = null;
    if (on) { mw = muzzleWorld(); wispGap -= dt; const L = wispQ[wispQ.length - 1]; if (L && L.p.distanceToSquared(mw) > 1.5) wispQ.length = 0;   // 순간 이동(다시 태어남)
      if (wispGap <= 0) { wispGap = 0.055; if (wispQ.length >= WN - 1) wispQ.shift(); wispSeed += 0.42; wispQ.push({ p: mw.clone(), t: 0, s: wispSeed, a: Math.min(1, (vmHeat - 0.3) * 1.9) * (1 - 0.72 * adsAmt) }); } }
    const LIFE = 1.25; for (const q of wispQ) { q.t += dt; q.p.y += dt * (0.2 + 0.16 * Math.min(1, q.t * 2)); q.p.x += dt * (0.05 + 0.1 * q.t * Math.sin(q.s + q.t * 1.3)); q.p.z += dt * 0.1 * q.t * Math.cos(q.s * 0.8 + q.t * 1.7); }
    while (wispQ.length && wispQ[0].t > LIFE) wispQ.shift();
    const n = wispQ.length + (on && wispQ.length ? 1 : 0); vmWisp.visible = n > 1; if (n < 2) return;
    const P = vmWisp.geometry.attributes.position, V = vmWisp.geometry.attributes.wv, rx = Math.cos(yaw), rz = -Math.sin(yaw);
    for (let i = 0; i < n; i++) { const q = wispQ[i], p = q ? q.p : mw, t = q ? q.t : 0, k = t / LIFE, w = 0.0035 + 0.032 * Math.pow(t, 1.15), a = (q ? q.a : wispQ[i - 1].a) * 0.42 * Math.pow(1 - Math.min(1, k), 1.6) * (0.35 + 0.65 / (1 + t * 5)) * (i === 0 ? 0 : 1), s = q ? q.s : wispSeed + 0.42;
      P.setXYZ(i * 2, p.x - rx * w, p.y, p.z - rz * w); P.setXYZ(i * 2 + 1, p.x + rx * w, p.y, p.z + rz * w); V.setXYZ(i * 2, -1, s, a); V.setXYZ(i * 2 + 1, 1, s, a); }
    P.needsUpdate = V.needsUpdate = true; vmWisp.geometry.setDrawRange(0, (n - 1) * 6);
  }
  // 쏜 순간의 가스: 총구 방향으로 빠르게 나갔다가 공기에 막혀 멈추며 풀림. 큰 총 3~4장, 이어 쏘는 총은 띄엄띄엄 1장
  function muzzleSmoke(FL) {
    if (adsAmt > 0.5 || !vm || !vm.visible || !FL.fr) return;
    const big = FL.smoke; if (!big && (isLowDev() || st.time - wispT < (MOBILE ? 0.3 : 0.16))) return; wispT = st.time;
    const mw = muzzleWorld(), k = Math.cos(pitch), sx = -Math.sin(yaw) * k, sz = -Math.cos(yaw) * k, sy = Math.sin(pitch), n = big ? (MOBILE ? 2 : 2 + big) : 1;
    for (let i = 0; i < n; i++) {
      const p = fx.puffs[fx.pi++ % fx.puffs.length], q = (i + 0.5) / n, v = (big ? 2.6 + 3.4 * q : 2.6) * (0.9 + 0.2 * Math.random()), j = big ? 0.5 : 0.25;
      p.s.position.set(mw.x + sx * 0.05, mw.y + sy * 0.05, mw.z + sz * 0.05); p.s.material.color.set(big ? "#bdb9b1" : "#e2e0db"); p.s.material.opacity = 0; p.s.material.rotation = Math.random() * 6.283;
      p.v.set(sx * v + (Math.random() - 0.5) * j, sy * v + (Math.random() - 0.3) * j * 0.6, sz * v + (Math.random() - 0.5) * j);
      p.life = p.max = big ? 0.5 + 0.35 * Math.random() : 0.24 + 0.1 * Math.random(); p.s0 = 0.05; p.s1 = big ? 0.3 + 0.2 * q + 0.1 * Math.random() : 0.2; p.g = 0.35; p.a = big ? 0.5 - 0.07 * i : 0.16; p.dg = big ? 6.5 : 9; p.s.visible = true;
    }
  }
  const tagList = [], pendTr = []; let _trP = null, pendOwn = null, smkFL = null;
  const FAR_FLASH = 0.045;   // 12/22 재채점 0.1 → 0.065 → 0.045: 40~60m 에서 불꽃이 쏜 사람 몸을 통째로 가리던 것. // 남의 총구 불꽃 그림 너비(번짐까지) / 화면 높이. 밝은 속은 그 1/3쯤
  // 먼 빛기둥은 한 번에(인스턴스 하나): 섬 1.7배로 물건이 약 2.9배 → 물건마다 그리면 호출이 수백 개(12/13)
  const wa = w => { const c = w.charCodeAt(w.length - 1); return c >= 0xac00 && c <= 0xd7a3 && (c - 0xac00) % 28 ? "과" : "와"; };
  let farBeams = null, _fbMat = null, _fbCol = null;
  function farBeamMesh() {
    if (farBeams || !pickGeo) return farBeams;
    const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", vertexColors: true, map: pickGeo.fade, transparent: true, blending: THREE.AdditiveBlending, depthWrite: false, side: THREE.DoubleSide, forceSinglePass: true, fog: true });   // forceSinglePass(12/25): three 는 투명 양면을 뒤·앞 두 번 그리며 매번 셰이더를 다시 고름. 더하기 섞기는 차례가 상관없어 한 번이면 같은 그림
    farBeams = new THREE.InstancedMesh(pickGeo.beam, mat, 900); farBeams.count = 0; farBeams.frustumCulled = false; farBeams.renderOrder = 3;
    farBeams.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(900 * 3), 3);
    scene.add(farBeams); return farBeams;
  }
  // 12/21: 빛기둥은 가늘고 옅게 — 멀리선 찾기 쉽게, 다가가면(3~12m) 사라져 땅에 놓인 물건만 보임
  const beamK = u => u.beam.scale.y > 2 ? 0.62 : 0.36;   // 12/21 감독: 가는 기둥이라 예전(0.45/0.2)보다 조금 세게 — 6m 밖에서 물건 자리가 한눈에
  // 12/22: 13.5~26m 물건 딱지 — 마을에선 물건이 수십 개라 조준점에 가까운 몇 개만(폰 3·PC 4), 서로 겹치면 하나만. 가까운 딱지보다 작고 옅게, 고른 것이 바뀌면 0.15초쯤에 걸쳐 스며듦. 조준 중엔 숨김(먼 상대를 가리지 않게)
  const farIco = []; let farIcoT = 0, _fiV = null;
  // 12/23 폰: 엄지 단추(왼쪽 쏘기·붕대·막대, 오른쪽 쏘기 무리) 밑에 깔리는 딱지는 스며 사라짐. fx·fy = 화면 가운데에서 px(위가 +)
  function icoPad(fx, fy) {
    if (!MOBILE) return 1;
    const L = fx + VW / 2, Rr = VW / 2 - fx, T = VH / 2 - fy, B = VH - T;
    const a = T > 80 ? (L - 200) / 30 : 1, b = B < 215 ? (Rr - 255) / 30 : 1;
    return Math.min(1, Math.max(0, Math.min(a, b)));
  }
  function farIcoAdd(m, u, d) {
    const v = (_fiV || (_fiV = new THREE.Vector3())).copy(m.position); v.y += 0.5; v.project(camera);
    u.fx = v.x * VW / 2; u.fy = v.y * VH / 2; u.fd = d; u.fs = d < 26 && v.z < 1 && icoPad(u.fx, u.fy) > 0.5 && Math.abs(v.x) < 0.8 && Math.abs(v.y) < 0.8 ? Math.hypot(u.fx, u.fy) : 1e9; u.fon = false; farIco.push(m);
  }
  // 12/24: 가까운 딱지도 서로 겹치면 하나만(총이 먼저, 그다음 가까운 것 — 총과 그 탄약이 한 띠로 이어지던 것). 싸우는 동안(쏘거나 맞은 뒤 2.5초)과 조준 중엔 옅게
  const nearIco = []; let nearIcoT = 0, icoHush = 0, icoHotT = -99, icoHotM = null;
  function nearIcoAdd(m, u, d) {
    const v = (_fiV || (_fiV = new THREE.Vector3())).copy(m.position); v.y += 0.5; v.project(camera);
    u.nd = d; u.nx = v.x * VW / 2; u.ny = v.y * VH / 2; u.ns = v.z < 1 && v.z > -1 && Math.abs(v.x) < 1.15 && Math.abs(v.y) < 1.15; u.non = false; nearIco.push(m);
  }
  const nearIcoCmp = (a, b) => { const p = a.userData, q = b.userData; return (p.ico < 8 ? 0 : 6) + p.nd - (q.ico < 8 ? 0 : 6) - q.nd; };
  function nearIcoDraw(pk, mt, t) {
    const now = performance.now(), dt = Math.min(0.1, (now - nearIcoT) / 1000); nearIcoT = now;
    const f = player; if (icoHotM !== st) { icoHotM = st; icoHotT = -99; }
    if (f && ((f.fireCd > 0 && f.slots[f.cur]) || st.time - (f.hurtT == null ? -99 : f.hurtT) < 0.2)) icoHotT = st.time;
    const hot = st.time - icoHotT < 2.5;
    icoHush += ((hot ? 0.3 : 1) * (1 - 0.75 * adsAmt) - icoHush) * Math.min(1, dt * 7);
    const B = MOBILE ? 46 : 56, tn = Math.tan(camera.fov * 0.00872665) / (VH * 0.5);
    if (nearIco.length > 1) nearIco.sort(nearIcoCmp);
    for (let i = 0; i < nearIco.length; i++) {
      const m = nearIco[i], u = m.userData, d = u.nd, k = Math.min(3.2, Math.max(0.34, B * d * tn));
      if (u.ns) { u.non = true; const w = k / (d * tn); u.nw = w; for (let j = 0; j < i; j++) { const q = nearIco[j].userData; if (q.non && Math.abs(q.nx - u.nx) < (q.nw + w) * 0.5 && Math.abs(q.ny - u.ny) < (q.nw + w) * 0.3) { u.non = false; break; } } }
      u.na = (u.na || 0) + ((u.non ? 1 : 0) - (u.na || 0)) * Math.min(1, dt * 9); if (!u.non && u.na < 0.02) u.na = 0;
      const a = u.na * Math.min(1, (d - 1.7) / 0.9) * 0.92 * icoHush * icoPad(u.nx, u.ny);
      if (a < 0.02 || nIco >= 96) continue;
      mt.compose(_icoP.set(m.position.x, m.position.y + 0.3 + 0.42 * k, m.position.z), camera.quaternion, _icoS.set(k, k, k)); pk.mesh.setMatrixAt(nIco, mt);
      pk.mesh.setColorAt(nIco, _icoC.copy(u.beam ? u.beam.material.color : _icoW).lerp(_icoW, 0.45));
      pk.cell.setXYZ(nIco, u.ico % 4, 4 - (u.ico >> 2), a); nIco++;
    }
    for (const m of farIco) { const u = m.userData; for (const n of nearIco) { const q = n.userData; if (q.non && Math.abs(q.nx - u.fx) < (q.nw + B) * 0.5 && Math.abs(q.ny - u.fy) < (q.nw + B) * 0.3) { u.fs = 1e9; break; } } }
    nearIco.length = 0;
  }
  function farIcoDraw(pk, mt) {
    const now = performance.now(), dt = Math.min(0.1, (now - farIcoT) / 1000); farIcoT = now;
    const B = MOBILE ? 46 : 56, K = MOBILE ? 3 : 4, tn = Math.tan(camera.fov * 0.00872665) / (VH * 0.5);
    for (let n = 0; n < K; n++) {
      let b = null; for (const m of farIco) { const u = m.userData; if (!u.fon && u.fs < (b ? b.fs : 1e8)) b = u; }
      if (!b) break; b.fon = true;
      for (const m of farIco) { const u = m.userData; if (!u.fon && Math.abs(u.fx - b.fx) < B * 1.05 && Math.abs(u.fy - b.fy) < B * 0.6) u.fs = 1e9; }
    }
    for (const m of farIco) {
      const u = m.userData, d = u.fd; u.fa = (u.fa || 0) + ((u.fon ? 1 : 0) - (u.fa || 0)) * Math.min(1, dt * 9); if (!u.fon && u.fa < 0.02) u.fa = 0;
      const q = Math.min(1, Math.max(0, (d - 13.5) / 6)), a = Math.max(Math.min(1, Math.max(0, (16.5 - d) / 3)) * 0.92, u.fa * (0.92 - 0.3 * q) * Math.min(1, Math.max(0, (26 - d) / 2)) * (1 - adsAmt)) * Math.min(1, icoHush + 0.05);
      if (a < 0.02 || nIco >= 96) continue;
      const k = Math.min(3.2, B * (1 - 0.28 * q) * d * tn);
      mt.compose(_icoP.set(m.position.x, m.position.y + 0.3 + 0.42 * k, m.position.z), camera.quaternion, _icoS.set(k, k, k)); pk.mesh.setMatrixAt(nIco, mt);
      pk.mesh.setColorAt(nIco, _icoC.copy(u.beam ? u.beam.material.color : _icoW).lerp(_icoW, 0.45)); pk.cell.setXYZ(nIco, u.ico % 4, 4 - (u.ico >> 2), a); nIco++;
    }
    farIco.length = 0;
  }
  // 12/25: 앞쪽 n 개만 그래픽카드로 올림(예전엔 900칸·400칸 통째로 매 장면 약 130KB)
  function upN(a, n) { if (!a || !n) return; if (a.clearUpdateRanges) { a.clearUpdateRanges(); a.addUpdateRange(0, n * a.itemSize); } a.needsUpdate = true; }
  function updatePickups(t) {
    const cp = camera.position, fb = farBeamMesh(), mt = _fbMat || (_fbMat = new THREE.Matrix4()), cc = _fbCol || (_fbCol = new THREE.Color());
    let nFar = 0; nPed = 0; nIco = 0; const pk = pickIcons();
    pickupVis.forEach(m => {
      const u = m.userData, d = m.position.distanceTo(cp);
      if (u.bench) { m.visible = u.item.visible = d < 60; m.matrixWorldAutoUpdate = m.visible; return; }
      if (d > 13.5 && u.ico >= 0) { if (d < 26 || u.fa > 0) farIcoAdd(m, u, d); }
      if (d > 1.7 && d < 13.5 && u.ico >= 0) nearIcoAdd(m, u, d); else if (u.na) u.na = 0;   // 종류 그림 딱지: 1.7~2.6m 에서 나타남(13.5m 밖은 farIcoDraw)
      // 렉 줄이기(12/13): 멀리 있는 물건은 빛기둥만(물건·그늘은 가까이서만) — 먼 빛기둥은 모아서 한 번에 그림
      const near = d < (MOBILE ? 26 : 32);
      m.visible = d < 140 && (near || !fb);
      m.matrixWorldAutoUpdate = m.visible;   // 안 보이는 물건(수백 개)은 매 장면 행렬 갱신을 건너뜀(CPU)
      const sh = d < 12; if (u.sh !== sh) { u.sh = sh; u.item.traverse(o => { if (o.isMesh) o.castShadow = sh; }); }
      if (d >= 140) return;
      if (!near) {
        if (fb && nFar < 900) { m.updateMatrix(); u.beam.updateMatrix(); mt.multiplyMatrices(m.matrix, u.beam.matrix); fb.setMatrixAt(nFar, mt); cc.copy(u.beam.material.color).multiplyScalar(beamK(u)); fb.setColorAt(nFar, cc); nFar++; }
        else { u.item.visible = false; if (u.ring) u.ring.visible = false; u.ped.visible = false; u.beam.material.opacity = beamK(u); }
        return;
      }
      u.item.visible = true; if (u.ring) u.ring.visible = true; u.ped.visible = true;
      const nz = adsAmt > 0.5 && vmId === "sniper" ? 6 : 1;   // 12/22: 6배 조준경으로 가까운 물건을 보면 빛기둥이 화면을 세로로 가르는 흰 띠가 됨 → 배율만큼 멀리서부터 흐리게
      const fade = Math.min(1, Math.max(0, (d - 2.5 * nz) / (4 * nz)));   // 2.5m 안 = 안 보임, 6.5m 밖 = 온전히(예전 3~12m 는 마을에서 물건을 못 찾음)
      u.beam.material.opacity = beamK(u) * fade;
      // 가까운 물건도 그늘·빛 원·빛기둥은 모아서 한 번에(물건마다 3번 → 전체 3번, 12/13 폰 렉)
      const pi = pedInst(u);
      if (pi && fb && nFar < 900 && nPed < 400) {
        if (fade > 0.01) { m.updateMatrix(); u.beam.updateMatrix(); mt.multiplyMatrices(m.matrix, u.beam.matrix); fb.setMatrixAt(nFar, mt); cc.copy(u.beam.material.color).multiplyScalar(u.beam.material.opacity); fb.setColorAt(nFar, cc); nFar++; }
        m.updateMatrix(); u.ped.updateMatrix(); mt.multiplyMatrices(m.matrix, u.ped.matrix); pi.ped.setMatrixAt(nPed, mt);
        if (u.ring) { u.ring.updateMatrix(); mt.multiplyMatrices(m.matrix, u.ring.matrix); pi.ring.setMatrixAt(nPed, mt); cc.copy(u.ring.material.color).multiplyScalar(0.24 + 0.36 * Math.min(1, Math.max(0, (d - 2) / 7))); pi.ring.setColorAt(nPed, cc); }   // 빛 원: 가까이선 옅게
        else pi.ring.setMatrixAt(nPed, mt.makeScale(0, 0, 0));
        nPed++; u.beam.visible = false; u.ped.visible = false; if (u.ring) u.ring.visible = false;
      }
    });
    nearIcoDraw(pk, mt, t);
    if (farIco.length) farIcoDraw(pk, mt);
    if (fb) { fb.count = nFar; upN(fb.instanceMatrix, nFar); upN(fb.instanceColor, nFar); fb.visible = nFar > 0; }
    pk.mesh.count = nIco; pk.mesh.visible = nIco > 0; upN(pk.mesh.instanceMatrix, nIco); upN(pk.mesh.instanceColor, nIco); upN(pk.cell, nIco);
    if (pedI) { for (const k in pedI) { const q = pedI[k]; q.count = nPed; q.visible = nPed > 0; upN(q.instanceMatrix, nPed); if (k === "ring") upN(q.instanceColor, nPed); } }
  }
  let pedI = null, nPed = 0;
  function pedInst(u) {
    if (!u || !u.ped) return null;
    if (!pedI) {
      // 접지 그늘(보통 섞기, 검정) · 등급 빛 원(더하기) — 같은 셰이더(인스턴스 색 + 무늬)를 같이 씀
      const ped = new THREE.InstancedMesh(u.ped.geometry, new THREE.MeshBasicMaterial({ color: "#ffffff", map: u.ped.material.map, transparent: true, opacity: 0.75, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -1, polygonOffsetUnits: -6 }), 400); ped.frustumCulled = false; ped.count = 0; ped.renderOrder = 1;
      ped.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3);   // 0 = 검정
      const ring = new THREE.InstancedMesh(u.ring.geometry, new THREE.MeshBasicMaterial({ color: "#ffffff", map: u.ring.material.map, transparent: true, opacity: 0.9, blending: THREE.AdditiveBlending, depthWrite: false, polygonOffset: true, polygonOffsetFactor: -2, polygonOffsetUnits: -8 }), 400); ring.frustumCulled = false; ring.count = 0; ring.renderOrder = 2;
      ring.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(400 * 3), 3);
      scene.add(ped, ring); pedI = { ped, ring };
    }
    return pedI;
  }
  // 12/22 재채점2 '바닥 물건이 3m 에서도 작고 어둡고 10m 에선 가는 빛기둥만': 2~14m 안 물건 위에 종류 그림 딱지(등급 색)를 띄움.
  // 한 장 그림(4×4칸)에 총 8자루·콩알탄·연막탄·붕대·조끼·탄약을 그려 두고 인스턴스로 한 번에 그림(그리기 +1). 벽 뒤 물건은 가려짐(깊이 검사).
  const ICO_KEYS = ["pistol", "revolver", "smg", "carbine", "rifle", "battle", "shotgun", "sniper", "frag", "smoke", "bandage", "vest", "ammo", "marksman", "lmg", "autopistol", "twin", "bow", "oar", "flash"];
  const ICO_EXTRA = {
    bandage: '<svg viewBox="0 0 120 42"><rect x="44" y="6" width="32" height="30" rx="5" fill="none" stroke="currentColor" stroke-width="4"/><path fill="currentColor" d="M56 11h8v6h6v8h-6v6h-8v-6h-6v-8h6z"/></svg>',
    vest: '<svg viewBox="0 0 120 42"><path fill="currentColor" d="M44 4h9c1 5 4 8 7 8s6-3 7-8h9l4 9-5 4v19c-6 3-24 3-30 0V17l-5-4z"/></svg>',
    ammo: '<svg viewBox="0 0 120 42"><g fill="currentColor"><path d="M40 36V16c0-5 2-9 5-12 3 3 5 7 5 12v20z"/><path d="M55 36V16c0-5 2-9 5-12 3 3 5 7 5 12v20z"/><path d="M70 36V16c0-5 2-9 5-12 3 3 5 7 5 12v20z"/></g></svg>'
  };
  let pickIco = null, nIco = 0, _icoP = null, _icoS = null, _icoC = null, _icoW = null;   // THREE 는 늦게 불러오므로 벡터·색은 처음 쓸 때 만듦
  function pickIcons() {
    if (pickIco) return pickIco;
    _icoP = new THREE.Vector3(); _icoS = new THREE.Vector3(); _icoC = new THREE.Color(); _icoW = new THREE.Color("#ffffff");
    const cv = document.createElement("canvas"); cv.width = 512; cv.height = 320; const g = cv.getContext("2d");   // 4×5칸
    const tex = new THREE.CanvasTexture(cv); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 2;
    ICO_KEYS.forEach((k, i) => {
      const x = (i % 4) * 128, y = (i >> 2) * 64;
      // 12/24 13차 채점 '어두운 판이 이어져 총 쏘는 적을 가림': 판을 없애고 흰 그림 둘레의 어두운 윤곽과 짧은 아래 줄만(물건 색은 인스턴스 색이 곱해짐)
      g.fillStyle = "rgba(8,12,14,0.6)"; g.fillRect(x + 42, y + 52, 44, 6); g.fillStyle = "rgba(255,255,255,0.95)"; g.fillRect(x + 43, y + 53, 42, 4);
      const svg = (ICO_EXTRA[k] || GUN_SVG[k] || GUN_SVG.rifle).replace("<svg ", '<svg xmlns="http://www.w3.org/2000/svg" width="120" height="42" ').replace(/currentColor/g, "#ffffff");
      const img = new Image(); img.onload = () => { g.save(); g.beginPath(); g.rect(x + 2, y + 2, 124, 49); g.clip(); g.shadowColor = "rgba(6,9,11,0.95)"; g.shadowBlur = 4; for (let n = 0; n < 4; n++) g.drawImage(img, x + 14, y + 11, 100, 35); g.shadowBlur = 0; g.shadowColor = "transparent"; g.drawImage(img, x + 14, y + 11, 100, 35); g.restore(); tex.needsUpdate = true; }; img.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg);
    });
    const geo = new THREE.PlaneGeometry(1, 0.5);
    const mat = new THREE.MeshBasicMaterial({ color: "#ffffff", map: tex, transparent: true, depthWrite: false, fog: false, toneMapped: false });
    mat.onBeforeCompile = sh => {
      sh.vertexShader = sh.vertexShader.replace("#include <common>", "#include <common>\nattribute vec3 aIco; varying float vIcoF;").replace("#include <uv_vertex>", "#include <uv_vertex>\n vMapUv = (uv + aIco.xy) * vec2(0.25, 0.2); vIcoF = aIco.z;");
      sh.fragmentShader = sh.fragmentShader.replace("#include <common>", "#include <common>\nvarying float vIcoF;").replace("#include <map_fragment>", "#include <map_fragment>\n diffuseColor.a *= vIcoF;");
    };
    const mesh = new THREE.InstancedMesh(geo, mat, 96); mesh.count = 0; mesh.frustumCulled = false; mesh.renderOrder = 4;
    mesh.instanceColor = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3);
    const cell = new THREE.InstancedBufferAttribute(new Float32Array(96 * 3), 3); cell.setUsage(THREE.DynamicDrawUsage); geo.setAttribute("aIco", cell);
    scene.add(mesh); pickIco = { mesh, cell };
    return pickIco;
  }
  // 12/21: 판 도중 처음 보는 물건 종류에서 셰이더를 새로 번역하지 않게, 시작 전 미리 그림(숨긴 진열대 — warmShaders 가 숨긴 것도 번역)
  let pickWarmG = null;
  const pickWarm = () => drain(pickWarmSteps());
  function* pickWarmSteps() {
    if (!scene || !st) return;
    if (pickWarmG && pickWarmG.parent === scene) return;
    try {
      const g = new THREE.Group(); g.visible = false; g.matrixWorldAutoUpdate = false; g.name = "pickWarm";
      const kinds = [{ kind: "vest" }, { kind: "bandage" }, { kind: "frag" }, { kind: "smoke" }, { kind: "ammo", ammo: "light" }, { kind: "ammo", ammo: "heavy" }, { kind: "ammo", ammo: "shell" }, { kind: "ammo", ammo: "arrow" }, { kind: "flash" }].concat(Object.keys(PICK_LEN).filter(w => S.WEAPONS[w]).map(w => ({ kind: "weapon", w, tier: 0 })));
      let i = 0; for (const k of kinds) { const p = Object.assign({ id: -1 - i, x: i, y: -50, z: 0, room: 0 }, k); const m = vis.pickupMesh(p); restylePickup(m, p); g.add(m); if (!i) pedInst(m.userData); i++; yield; }
      farBeamMesh(); pickIcons();   // 12/24 물건 이름 그림(시작 뒤 처음 보일 때 번역되던 것)
      for (const k of ["ped", "ring"]) if (pedI) { pedI[k].count = Math.max(pedI[k].count, 1); }
      scene.add(g); pickWarmG = g;
    } catch (e) { console.warn(e); }
  }

  // ───────── 카메라·1인칭 ─────────
  // 3인칭 사진기(죽은 뒤·운전 V·관전)가 벽·지붕·바위 속에 들어가지 않게(12/14 지형 통과 점검): 보는 대상(ax,ay,az)에서 사진기까지 총알 광선을 쏴
  // 막히면 그 앞 0.4m 로 당김. 같은 집 안이면 천장 밑으로. 그리기만 바꿈(시뮬레이션·공정성 무관), 한 장면에 광선 하나
  // 3인칭 운전 사진기가 잎 덩어리(island-world crowns) 속·뒤에 들면 차 쪽으로 당김(들 때는 빨리, 나올 때는 천천히). 최소 2.4m
  let leafKs = 1;
  function leafPull(ax, ay, az, P, dt) {
    const C = vis && vis.crowns; if (!C) return;
    const dx = P.x - ax, dy = P.y - ay, dz = P.z - az, L = Math.hypot(dx, dy, dz); if (L < 2.5) return;
    const list = C.near((P.x + ax) / 2, (P.z + az) / 2);
    const inside = (x, y, z) => { for (const q of list) { const ex = (x - q.x) / (q.rx + 0.6), ey = (y - q.y) / (q.ry + 0.6), ez = (z - q.z) / (q.rx + 0.6); if (ex * ex + ey * ey + ez * ez < 1) return true; } return false; };
    let k = 1;
    if (list.length && !inside(ax, ay, az)) { const n = Math.ceil(L / 0.3); for (let i = 1; i <= n; i++) { const t = i / n; if (inside(ax + dx * t, ay + dy * t, az + dz * t)) { k = Math.max(2.4 / L, (i - 1) / n); break; } } }
    leafKs += (k - leafKs) * Math.min(1, dt * (k < leafKs ? 14 : 2.5));
    if (leafKs < 0.999) P.set(ax + dx * leafKs, ay + dy * leafKs, az + dz * leafKs);
  }
  function camClamp(ax, ay, az, P, id) {
    let dx = P.x - ax, dy = P.y - ay, dz = P.z - az; const L = Math.hypot(dx, dy, dz); if (L < 0.05) return;
    dx /= L; dy /= L; dz /= L;
    const r = S.castRay(st, ax, ay, az, dx, dy, dz, L, id, false);
    if (r.hit && r.t < L) { const k = Math.max(0.15, r.t - 0.4); P.x = ax + dx * k; P.y = ay + dy * k; P.z = az + dz * k; }
    const ri = S.roomAt(st.world, P.x, P.z, 0); if (ri >= 0 && ri === S.roomAt(st.world, ax, az, 0)) { const r = st.world.rooms[ri]; if (r.up && ay > r.ceil) P.y = Math.min(P.y, r.up.ceil - 0.25); else if (!(r.hole && S.inHole(r, P.x, P.z))) P.y = Math.min(P.y, r.ceil - 0.25); }   // 소금장터 2층·계단 구멍
  }
  // 죽은 뒤 사진기 자리 고르기: ty 쪽(몸 뒤) 거리·높이·옆 각도 후보를 차례로 보고 처음으로 다 트인 곳, 없으면 점수 높은 곳
  function inLeaf(x, y, z, cr, bushes) {
    for (const q of cr) { const ex = (x - q.x) / (q.rx + 0.6), ey = (y - q.y) / (q.ry + 0.6), ez = (z - q.z) / (q.rx + 0.6); if (ex * ex + ey * ey + ez * ez < 1) return true; }
    for (const b of bushes) if (y < b.y + 1.9 * b.s && Math.hypot(x - b.x, z - b.z) < 1.4 * b.s + 0.4) return true;
    return false;
  }
  function deathPick(D, ty, killer) {
    const C = vis && vis.crowns, cr = C ? C.near(D.x, D.z) : [];
    if (!D.bushes) D.bushes = st.world.props.filter(p => p.k === "bush" && Math.abs(p.x - D.x) < 14 && Math.abs(p.z - D.z) < 14);
    const M = deathT > 0.9 && selfRig && selfMid(selfRig), gx = M ? M.x : D.x, gy = D.y + 0.45, gz = M ? M.z : D.z;
    const ax = D.x, ay = D.y + 1.0, az = D.z, ri0 = S.roomAt(st.world, ax, az, 0);
    const kx = killer && killer !== player ? killer.x : null, ky = kx != null ? killer.y + 1.3 : 0, kz = kx != null ? killer.z : 0;
    const clear = (x, y, z, tx, tyy, tz) => { const dx = tx - x, dy = tyy - y, dz = tz - z, L = Math.hypot(dx, dy, dz); if (L < 0.3) return true; const r = S.castRay(st, x, y, z, dx / L, dy / L, dz / L, L - 0.3, -1, false); return !(r && r.hit); };
    const leafLine = (x, y, z) => { if (!cr.length) return false; const n = 8; for (let i = 1; i < n; i++) { const t = i / n; if (inLeaf(x + (ax - x) * t, y + (ay - y) * t, z + (az - z) * t, cr, [])) return true; } return false; };
    let best = null, bs = -1;
    for (const [dist, h] of [[6, 4], [5, 5.5], [4, 3], [3.5, 6.5], [2.5, 2.2]]) for (const off of [0, 0.5, -0.5, 1.0, -1.0, 1.6, -1.6]) {
      const a = ty + off, x = ax + Math.sin(a) * dist, z = az + Math.cos(a) * dist;
      let y = Math.max(ay + h - 1, S.heightAt(st.world, x, z) + 1.6);
      if (ri0 >= 0) { const r = st.world.rooms[ri0]; y = Math.min(y, (r.up && ay > r.ceil ? r.up.ceil : r.ceil) - 0.35); }
      if (inLeaf(x, y, z, cr, D.bushes)) continue;
      const sb = clear(ax, ay, az, x, y, z) && !leafLine(x, y, z) ? (clear(x, y, z, gx, gy, gz) ? 2 : 1.2) : 0;   // 12/25: 땅에 누운 몸까지 보이는 자리를 먼저(낮은 담·화분 뒤에 숨던 것)
      const sk = kx == null ? 1 : (Math.hypot(kx - ax, kz - az) > 90 || clear(kx, ky, kz, x, y, z)) ? 1 : 0;
      const sc = sb + sk;
      if (sc > bs) { bs = sc; best = [x, y, z]; if (sc >= 3) return best; }
    }
    return best || [ax + Math.sin(ty) * 3, ay + 3, az + Math.cos(ty) * 3];
  }
  // 쓰러진 내 몸은 사진기가 머리·골반·손발에서 다 떨어졌을 때만 그림(안 그러면 옷·팔 안쪽이 화면을 덮음)
  const DIE_FALL = 0.36, SELF_GAP = 1.5, SELF_PTS = ["Head", "Hips", "Spine2", "LeftHand", "RightHand", "LeftFoot", "RightFoot"];
  let _sfV = null, _sfM = null, _dv = null;
  function selfPts(rig) {
    if (!rig._pts) { rig._pts = []; rig.group.traverse(o => { if (o.isBone && SELF_PTS.some(n => o.name.endsWith(n))) rig._pts.push(o); }); }
    if (!_sfV) { _sfV = new THREE.Vector3(); _sfM = new THREE.Vector3(); }
    rig.group.updateMatrixWorld(true); return rig._pts;
  }
  function selfMid(rig) {
    const ps = selfPts(rig); let a = 0; _sfM.set(0, 0, 0);
    for (const b of ps) { _sfM.add(_sfV.setFromMatrixPosition(b.matrixWorld)); a++; }
    return a ? _sfM.multiplyScalar(1 / a) : null;
  }
  function selfClear(rig, P) {
    const ps = selfPts(rig);
    const g = rig.group.position; if (Math.hypot(P.x - g.x, P.y - g.y - 0.3, P.z - g.z) < SELF_GAP) return false;
    for (const b of ps) if (_sfV.setFromMatrixPosition(b.matrixWorld).distanceTo(P) < SELF_GAP) return false;
    return true;
  }
  function updateCamera(dt, t) {
    if (window.ISLE_VEH) window.ISLE_VEH.cut = null;   // 1인칭 운전 칸에서만 다시 켬
    if (vis && vis.setClear) vis.setClear(0, 0, 0, 0, 0);   // 12/15 덤불 눌림은 3인칭 운전 칸에서만 다시 켬
    const f = player;
    if (!f.alive && !spectate) {
      if (!deathCam) {
        // 12/25: 처음엔 눈높이가 무너지듯 내려가며 기울고(땅·주변이 보임), 그다음 뒤로 물러나 쓰러진 몸을 봄.
        //  전엔 머리 속에서 곧바로 제 몸을 내려다봐 0.2초쯤(느린 기기는 더 오래) 옷·팔 안쪽이 화면을 덮었음
        const P = camera.position, g = S.groundAt(st.world, f.x, f.z, f.y + 0.3), gy = f.y - g > 0.01 ? Math.max(g, Math.min(f.y, -0.3)) : f.y;   // 뛰다가·공중에서 쓰러지면 몸이 떨어질 땅을 기준으로
        const near = Math.hypot(P.x - f.x, P.z - f.z) < 0.9;   // 차 뒤 3인칭에서 쓰러지면 그 자리에서 이어짐
        deathCam = { x: f.x, y: gy, z: f.z, yaw: near ? yaw : camera.rotation.y, from: P.clone(), pitch: near ? pitch : camera.rotation.x, roll: camera.rotation.z, fall: near ? DIE_FALL : 0, low: near ? Math.min(P.y, Math.max(gy + 0.42, S.heightAt(st.world, P.x, P.z) + 0.3, 0.35)) : P.y, side: (f.id + Math.round(yaw * 7)) & 1 ? 1 : -1 };
      }
      const D = deathCam, k = Math.min(1, Math.max(0, deathT - D.fall * 1.15) / 1.05), e = k * k * (3 - 2 * k);
      const killer = st.fighters[f.killedBy];
      let ty = D.yaw;
      if (killer && killer !== f) {
        const ka = Math.atan2(-(killer.x - D.x), -(killer.z - D.z));
        let dA = ka - D.yaw; dA = angWrap(dA);
        const turn = Math.min(1, Math.max(0, (deathT - 1.2) / 3.5)); ty = D.yaw + dA * turn * turn * (3 - 2 * turn);
      }
      // 12/21 감독관 '죽으면 화면이 덤불·잎 다각형으로 가득, 처치한 사람이 안 보임': 몸 뒤·위 후보 자리 여러 곳 중
      //  잎·덤불 속이 아니고 몸·처치한 사람까지 광선이 트인 곳을 고름(0.25초마다, 그리기만). 그다음 벽·잎에 박히면 몸 쪽으로 당기고 땅 +1.5m 위
      const turnTo = q => { const a = Math.atan2(q[0] - D.x, q[2] - D.z) - D.ca; return Math.atan2(Math.sin(a), Math.cos(a)); };
      if (!D.chkT || deathT - D.chkT > 0.25) {
        D.chkT = deathT; const np = deathPick(D, ty, killer);
        // 몸 둘레를 도는 길 가운데에서도 몸이 보일 때만 옮겨 감(벽을 타고 넘거나 몸 위를 가로지르며 화면이 휙 돌아 몸을 놓치던 것)
        const see = (x, y, z) => { const dx = x - D.x, dy = y - D.y - 1.0, dz = z - D.z, L = Math.hypot(dx, dy, dz) || 1; return !S.castRay(st, D.x, D.y + 1.0, D.z, dx / L, dy / L, dz / L, L, -1, false).hit; };
        const half = () => { const r = Math.hypot(np[0] - D.x, np[2] - D.z), m = D.ca + turnTo(np) / 2, q = (r + D.cr) / 2; return see(D.x + Math.sin(m) * q, (np[1] + D.cy) / 2, D.z + Math.cos(m) * q); };
        if (!D.pick || half() || !see(D.x + Math.sin(D.ca) * D.cr, D.cy, D.z + Math.cos(D.ca) * D.cr)) D.pick = np;
      }
      const pk = D.pick, pr = Math.hypot(pk[0] - D.x, pk[2] - D.z);
      if (D.ca == null) { D.ca = Math.atan2(pk[0] - D.x, pk[2] - D.z); D.cr = pr; D.cy = pk[1]; }
      const kf = Math.min(1, dt * 3), mt = 1.3 * dt; D.ca += Math.max(-mt, Math.min(mt, turnTo(pk) * kf)); D.cr += (pr - D.cr) * kf; D.cy += (pk[1] - D.cy) * kf;
      const cx = D.x + Math.sin(D.ca) * D.cr, cz = D.z + Math.cos(D.ca) * D.cr;
      let bx = cx, bz = cz;
      // 밀물 벽에 박히지 않게 안쪽으로
      const zz = st.zone, zd = Math.hypot(bx - zz.x, bz - zz.z);
      if (zd > zz.r - 2 && zd < zz.r + 4) { const k = (zz.r - 2.5) / zd; bx = zz.x + (bx - zz.x) * k; bz = zz.z + (bz - zz.z) * k; }
      const by = Math.max(D.cy, S.heightAt(st.world, bx, bz) + 1.6);
      const u = D.fall ? Math.min(1, deathT / D.fall) : 1, y0 = D.from.y + (D.low - D.from.y) * u * u;
      camera.position.set(D.from.x + (bx - D.from.x) * e, y0 + (by - y0) * e * (2 - e), D.from.z + (bz - D.from.z) * e);
      if (e > 0) camClamp(D.x, D.y + 1.0 - 0.5 * (1 - e), D.z, camera.position, -1);   // 집 안·벽 옆에서 쓰러지면 사진기가 벽·지붕 속에 들던 것
      { const C = vis && vis.crowns, cr = C ? C.near(D.x, D.z) : [], P = camera.position, ax = D.x, ay = D.y + 1.0, az = D.z;   // 그래도(옮겨 가는 길에) 잎 덩어리 속이면 바로 몸 쪽 잎 밖으로
        if (cr.length && inLeaf(P.x, P.y, P.z, cr, [])) for (let i = 1; i <= 20; i++) { const t = 1 - i / 20; if (!inLeaf(ax + (P.x - ax) * t, ay + (P.y - ay) * t, az + (P.z - az) * t, cr, [])) { P.set(ax + (P.x - ax) * t, ay + (P.y - ay) * t, az + (P.z - az) * t); break; } } }
      if (S.roomAt(st.world, camera.position.x, camera.position.z, 0) < 0) camera.position.y = Math.max(camera.position.y, S.heightAt(st.world, camera.position.x, camera.position.z) + 0.3 + 1.2 * e);
      // 처음엔 쓰러진 자리, 돌면서 처치한 쪽을 함께 봄(멀리 있으면 몸과 처치한 사람 사이 쪽을 봐서 둘 다 화면에)
      const tw = Math.min(1, Math.max(0, deathT - 1.2) / 3), kd = killer && killer !== f ? Math.hypot(killer.x - D.x, killer.z - D.z) : 0;
      // 몸(머리~발의 가운데)이 화면 가운데쯤에 오게: 탈락 안내 상자(가운데 아래)에 가리지 않는 만큼만 처치한 쪽을 봄
      const cp = camera.position, mid = selfRig && selfMid(selfRig) || (_dv = _dv || new THREE.Vector3()).set(D.x, D.y + 0.3, D.z), mx = mid.x, my = mid.y, mz = mid.z;
      const nf = Math.min(1, Math.max(0, Math.hypot(cp.x - mx, cp.y - my, cp.z - mz) - 1.5) / 2);   // 아직 몸 가까이면 다다를 자리에서 본 방향을 씀(바로 아래를 보며 휙 돌지 않게)
      const px = bx + (cp.x - bx) * nf, py = by + (cp.y - by) * nf, pz = bz + (cp.z - bz) * nf, cd = Math.max(0.5, Math.hypot(px - mx, pz - mz));
      const want = (4 + Math.min(6, kd * 0.15) * tw) * tw, lx = mx - Math.sin(ty) * want, lz = mz - Math.cos(ty) * want;
      const ly = D.y + 0.3 + (killer && killer !== f ? Math.max(-2, Math.min(2, killer.y - D.y)) * 0.3 * tw : 0), ld = Math.max(0.3, Math.hypot(px - lx, pz - lz));
      const lp = -Math.min(1.35, Math.max(Math.atan2(py - ly, ld), Math.atan2(py - my, cd) + 0.03 - 0.16 * tw)), lw = Math.atan2(px - lx, pz - lz);
      if (e < 1) {   // 쓰러지는 눈길(앞·살짝 아래, 옆으로 기울어짐) → 물러난 사진기 눈길로 부드럽게
        const w = u * u, p0 = D.fall ? D.pitch * (1 - w) - 0.16 * w : D.pitch, dw = Math.atan2(Math.sin(lw - D.yaw), Math.cos(lw - D.yaw));
        camera.rotation.set(p0 + (lp - p0) * e, D.yaw + dw * e, (D.fall ? 0.3 * w * D.side : D.roll) * (1 - e));
      } else {   // 사진기가 벽·기둥을 피해 옮겨 앉는 순간에도 화면이 휙 돌지 않게
        const kr = Math.min(1, dt * 9); if (D.lw == null) { D.lw = lw; D.lp = lp; }
        const mr = 2.6 * dt, lim = v => Math.max(-mr, Math.min(mr, v * kr)); D.lw += lim(Math.atan2(Math.sin(lw - D.lw), Math.cos(lw - D.lw))); D.lp += lim(lp - D.lp);
        camera.rotation.set(D.lp, D.lw, 0);
      }
      if (selfRig) selfRig.group.visible = selfClear(selfRig, camera.position);
    } else if (f.alive && f.veh >= 0 && f.seat === 0 && st.vehicles[f.veh] && !driveTP) {
      // 12/14 BK: 운전 = 1인칭. 눈은 운전석 위(그려진 차의 기울기를 따름), 차가 돌면 보는 방향도 같이 돎, 마우스로 고개만 돌림(앞 ±110°)
      const v = st.vehicles[f.veh], D = S.VEH[v.kind], sl = D.seats[0];
      const P = window.ISLE_VEH && window.ISLE_VEH.pose ? window.ISLE_VEH.pose(v.id) : null, pt = P ? P.pitch : 0, rl = P ? P.roll : 0;
      const wrap = a => Math.atan2(Math.sin(a), Math.cos(a));
      if (drvYawPrev == null) { camLean = 0; yaw = v.yaw; pitch = v.kind === "moto" ? -0.24 : -0.06; } else yaw += wrap(v.yaw - drvYawPrev);
      drvYawPrev = v.yaw;
      const rel = Math.max(-1.9, Math.min(1.9, wrap(yaw - v.yaw))); yaw = v.yaw + rel; pitch = Math.max(-0.7, Math.min(0.55, pitch));
      drvRecenter(v, dt, v.kind === "moto" ? -0.24 : -0.06);
      if (!_se) { _se = new THREE.Euler(); _sqv = new THREE.Quaternion(); _sv = new THREE.Vector3(); }
      _se.set(pt, v.yaw, rl, "YXZ"); _sqv.setFromEuler(_se);
      _sv.set(sl[0], sl[1] + (v.kind === "moto" ? 0.86 : 0.92), sl[2] + 0.34).applyQuaternion(_sqv);
      camera.position.set(v.x + _sv.x, v.y + _sv.y, v.z + _sv.z);
      camShake = Math.max(0, camShake - dt * 2.2);
      // 12/22 BK '엄청 기울어 적응이 안 된다': 눈높이의 지평선은 거의 수평(가장 세게 꺾어도 오토바이 2.5°, 지프 4°), 천천히 따라감. 눕는 느낌은 핸들·몸이 보여 줌(전엔 오토바이 15°)
      camLean += (Math.max(-0.07, Math.min(0.07, rl * (v.kind === "moto" ? 0.16 : 0.25))) - camLean) * Math.min(1, dt * 5);
      camera.rotation.set(pitch + pt * 0.6, yaw, camLean);
      if (driveRig) driveRig.group.visible = false;
      driveCam = null;
      if (window.ISLE_VEH) { DRIVE.cut.id = v.id; DRIVE.cut.h = v.kind === "jeep" ? 1.68 : 9; window.ISLE_VEH.cut = DRIVE.cut; }   // 12/14 BK: 지프 앞유리 틀이 시야를 가려서 내 차만 위쪽을 잘라 그림. 12/15: 1.5 → 1.68(운전대 윗반이 잘려 안 보이던 것, 앞유리 윗틀 1.8 은 그대로 잘림)
    } else if (f.alive && f.veh >= 0 && f.seat === 0 && st.vehicles[f.veh]) {
      // 12/15 BK '조작이 쉽지 않다': 3인칭도 차가 돌면 사진기가 같이 돎(전엔 그대로 있어 1.5초 꺾으면 차를 옆에서 보게 됨, 오토바이 94°), 둘러본 건 놓으면 뒤로 돌아옴
      { const v = st.vehicles[f.veh], wrap = a => Math.atan2(Math.sin(a), Math.cos(a)); if (drvYawPrev == null) { yaw = v.yaw; pitch = -0.1; } else yaw += wrap(v.yaw - drvYawPrev); drvYawPrev = v.yaw; drvRecenter(v, dt, -0.1); }
      // 운전: 3인칭(V)(마우스·오른쪽 화면으로 둘러봄), 몸은 앉은 병사
      const v = st.vehicles[f.veh], back = v.kind === "jeep" ? 7.2 : 5.2, up = v.kind === "jeep" ? 2.9 : 2.3;
      const pk = Math.max(-0.35, Math.min(0.9, -pitch * 0.8 + 0.18));
      // 사진기가 덤불·야자 속에 들어가면 가까이·조금 위로(0.2초마다 다시 봄)
      driveChkT -= dt;
      if (driveChkT <= 0) {
        driveChkT = 0.2; driveK = 1;
        for (const k of [1, 0.72, 0.5]) {
          const tx = v.x + Math.sin(yaw) * back * k, tz = v.z + Math.cos(yaw) * back * k;
          if (!st.world.props.some(q => (q.k === "bush" || q.k === "palm" || q.k === "crate") && Math.abs(q.x - tx) < 2.4 && Math.abs(q.z - tz) < 2.4 && Math.hypot(q.x - tx, q.z - tz) < (q.k === "bush" ? 1.2 + q.s : 1.6))) { driveK = k; break; }
          driveK = 0.5;
        }
      }
      driveKs += (driveK - driveKs) * Math.min(1, dt * 4);
      const bk = back * driveKs;
      let cx = v.x + Math.sin(yaw) * bk * Math.cos(pk), cz = v.z + Math.cos(yaw) * bk * Math.cos(pk), cy = v.y + up + (1 - driveKs) * 1.6 + Math.sin(pk) * bk * 0.6;
      cy = Math.max(cy, S.heightAt(st.world, cx, cz) + 1.0);
      _tmpV = _tmpV || new THREE.Vector3();
      if (!driveCam) { driveCam = new THREE.Vector3(cx, cy, cz); driveLook = new THREE.Vector3(v.x, v.y + 1.3, v.z); }
      // 땅 굴곡에 따른 높이 흔들림은 위아래만 더 느리게 따라감(옆·앞뒤는 차를 바로 따라감)
      driveCam.x += (cx - driveCam.x) * Math.min(1, dt * 10); driveCam.z += (cz - driveCam.z) * Math.min(1, dt * 10); driveCam.y += (cy - driveCam.y) * Math.min(1, dt * (riOff ? 10 : 6)); driveCam.y = Math.max(driveCam.y, S.heightAt(st.world, driveCam.x, driveCam.z) + 0.8);
      driveLook.x = v.x; driveLook.z = v.z; driveLook.y = riOff ? v.y + 1.3 : driveLook.y + (v.y + 1.3 - driveLook.y) * Math.min(1, dt * 8);
      camClamp(v.x, v.y + 1.3, v.z, driveCam, f.id);   // 집·바위 옆에서 사진기가 벽·지붕 속에 들지 않게
      camera.position.copy(driveCam);
      leafPull(v.x, v.y + 1.3, v.z, camera.position, dt);   // 12/15: 야자·나무 잎 속이면 잎 앞으로 당김
      if (vis && vis.setClear) vis.setClear(v.x, v.z, camera.position.x, camera.position.z, v.kind === "jeep" ? 2.6 : 1.9);   // 12/15 BK: 덤불·풀이 내 차를 삼킴 → 차~사진기 띠 안 덤불·풀만 눌러 낮춤(그리기만)
      camera.lookAt(driveLook);
      if (!driveRig) driveRig = makeSelfRig();
      if (driveRig) { driveRig.group.visible = true; seatPose(driveRig.group, f, driveRig); if (!driveRig.canSit && driveRig.actions && driveRig.actions.crouch && !driveRig._cr) { driveRig._cr = true; driveRig.actions.idle && driveRig.actions.idle.stop(); driveRig.actions.crouch.play(); } driveRig.mixer && driveRig.mixer.update(dt); driveRig.postAnimate && driveRig.postAnimate(dt, false, 0); }
      camShake = Math.max(0, camShake - dt * 2.2);
    } else if (f.alive) {
      if (driveRig) driveRig.group.visible = false;   // 12/25 숨겨 두고 다시 씀(판마다 하나). 전엔 내릴 때마다 버리고 새로 만들어 몸 한 벌씩 그래픽 메모리에 남았음
      driveCam = null; drvYawPrev = null;
      const wantEye = f.veh >= 0 ? (f.crouch ? 0.9 : 1.55) : f.downed ? 0.55 : f.crouch ? 1.15 : 1.62;   // 차 뒷자리: 앉은 눈높이
      eyeH += (wantEye - eyeH) * Math.min(1, dt * 12);
      landDip = Math.max(0, landDip - Math.max(dt, animDt) * 1.2);
      // 걷는 흔들림
      const spd = f.onGround && f.veh < 0 ? f.moveSpd : 0;
      bobT += dt * (spd > 5.8 ? 11 : 8) * Math.min(1, spd / 3);
      const bob = Math.sin(bobT) * 0.035 * Math.min(1, spd / 5) * (1 - adsAmt * 0.8);
      camShake = Math.max(0, camShake - dt * 2.2);
      const sh = camShake * camShake;
      const dy = 0;
      let camY = f.y + eyeH - landDip * 0.5 + bob + dy;
      if (f.veh >= 0 && !riOff) { seatCamY = seatCamY == null ? camY : seatCamY + (camY - seatCamY) * Math.min(1, dt * 7); camY = seatCamY; } else seatCamY = null;   // 차 뒷자리: 땅 굴곡 덜컹임을 눈높이에서 부드럽게
      const lo = S.leanOffset(st, f);
      camera.position.set(f.x + lo[0], camY + lo[1], f.z + lo[2]);
      rcUpdate(dt);
      // 12/21 숨참: 오래 달린 뒤 숨소리(들숨·날숨) + 화면이 숨 따라 살짝 오르내림·기욺(가운데 조준점은 그대로, 퍼짐은 시뮬레이션이 정함)
      const wd = f.wind || 0;
      // 12/22: 날숨 0.48초·들숨 0.62초(녹음의 박자). 멈춘 뒤엔 뚝 끊기지 않고 4초쯤에 걸쳐 느려지며 작아짐(내 귀에만 — 적이 듣는 조건은 wind 그대로)
      breathLv = f.alive && !f.downed ? (wd > breathLv ? wd : Math.max(wd, breathLv - dt * 0.24)) : 0;
      if (breathLv > 0.12) { breathT += dt / ((breathIn ? 0.62 : 0.48) * (1 + (1 - breathLv) * 0.6)); if (breathT >= 1) { breathT = 0; breathIn = !breathIn; SFX.breath(Math.min(1, breathLv * 1.15), breathIn); } } else { breathT = 0; breathIn = true; }
      const bw = wd * 0.6 * (breathIn ? -1 : 1) * Math.cos(Math.PI * breathT) * (1 - adsAmt * 0.5);
      camera.position.y += bw * 0.022;
      camera.rotation.set(pitch + pitchKick + rcShow[0] + viewPunch + (Math.random() - 0.5) * sh * 0.05, yaw + yawKick - rcShow[1] + (Math.random() - 0.5) * sh * 0.05, Math.sin(bobT * 0.5) * 0.004 - (f.lean || 0) * 0.13 + bw * 0.012 + shotRoll + (ACT.relFade > 0 ? RS_P[2] * 0.03 * ACT.relFade : 0));   // 장전 중 머리가 총을 따라 1도 안쪽으로 기욺(조준점은 그대로)
      if (shotRoll) { shotRoll *= Math.exp(-dt * 12); if (Math.abs(shotRoll) < 2e-4) shotRoll = 0; }   // 12/22 쏠 때 화면이 살짝 기울었다 돌아옴(가운데는 그대로)
      // 발소리
      if (f.onGround && spd > 1.2 && f.alive) {
        stepAcc += dt * (spd > 5.8 ? 1.45 : 1);
        if (stepAcc > 0.45) { stepAcc = 0; const so = stepSound(f, spd); if (so.range) AUD() && AUD().stepSurf && AUD().stepSurf(so.surf, 0); if (so.surf === "water") wadeSplash(f); }   // 내 발도 조용히 걸으면 안 남(조용한지 귀로 앎)
      }
    } else if (spectate) {
      const o = spectate;
      if (!o.alive) { spectate = st.fighters.find(x => x.alive && x._mate) || (st.teamMode && !st.over ? null : st.fighters.find(x => x.alive)) || null; specLook = 1; }
      if (spectate) {
        const back = 4.5, hx = spectate.x + Math.sin(spectate.yaw) * back, hz = spectate.z + Math.cos(spectate.yaw) * back;
        const gy = S.heightAt(st.world, hx, hz);
        const ty = Math.max(gy + 1.2, spectate.y + 2.4);
        camera.position.lerp(_tmpV.set(hx, ty, hz), specLook ? 1 : Math.min(1, dt * 4)); specLook = 0;
        camClamp(spectate.x, spectate.y + 1.4, spectate.z, camera.position, spectate.id);
        camera.lookAt(spectate.x, spectate.y + 1.4, spectate.z);
      }
    }
    // 시야각: 조준하면 좁아짐(저격총은 크게)
    const W = S.curWeapon(f);
    const wantAds = f.ads && f.alive && !W.melee ? 1 : 0;
    adsAmt += (wantAds - adsAmt) * Math.min(1, dt * (wantAds ? 18 : 16));   // 약 0.12초에 거의 다 당김
    const base = baseFov();
    const zf = 2 * THREE.MathUtils.radToDeg(Math.atan(Math.tan(THREE.MathUtils.degToRad(base / 2)) / adsZoom()));
    // 12/22 주행감: 빨라질수록 시야가 넓어짐(최고 속도에서 +14%, 운전석만. 뒷자리는 조준해야 하므로 그대로)
    const rv = f.alive && f.veh >= 0 && f.seat === 0 ? st.vehicles[f.veh] : null, rk = rv ? Math.min(1, Math.abs(rv.v) / S.VEH[rv.kind].maxV) : 0;
    rideFov += (rk * Math.sqrt(rk) * 0.14 - rideFov) * Math.min(1, dt * 3);
    const target = (W.scope ? base * (1 - adsAmt * 0.78) : base + (zf - base) * adsAmt) * (f.sprint ? 1.04 : 1) * (1 + rideFov);
    if (Math.abs(target - fovNow) > 0.05) fovNow += (target - fovNow) * Math.min(1, dt * 30);
    fovKick *= Math.exp(-dt * 16); if (fovKick < 0.02) fovKick = 0;   // 쏠 때 시야가 순간 넓어졌다 돌아옴(그림만, 0.15초)
    const fovWant = fovNow + fovKick * (W.scope ? 1 - adsAmt * 0.78 : 1 - adsAmt * 0.7);   // 12/22: 조준경 안에서도 쏘면 '쿵' 하고 조금 넓어졌다 돌아옴(가운데는 그대로)
    if (Math.abs(fovWant - fovShown) > 0.01) { fovShown = fovWant; camera.fov = fovWant; camera.updateProjectionMatrix(); }
    if (vmLit > 0) { vmLit *= Math.exp(-dt * 30); if (vmLit < 0.02) vmLit = 0; if (vmLightRef) { const l = Math.min(1, vmLit); vmLightRef.color.setRGB(1, 0.945 - 0.1 * l, 0.863 - 0.24 * l, THREE.SRGBColorSpace); } }   // 12/22 쏘는 순간 총·손이 불빛에 물듦(있던 빛의 세기·색만 잠깐)
    if (vmLightRef) vmLightRef.intensity = 1.6 * (1 - 0.8 * adsAmt) * (1 + vmLit * (MOBILE ? 0.5 : 0.4));   // 조준 중엔 총 윗면이 밝게 뜨지 않게
    // 1인칭 총
    const holdK = fragAim ? fragAim.k : fragHeld || null;   // 12/16: 겨누는 동안(키·버튼)도 손에 든 투척물을 보여 줌
    const wid = holdK ? "fist" : f.slots[f.cur] ? f.slots[f.cur].w : "fist";   // 수류탄·연막탄을 든 동안은 빈손(던지는 손)
    // 12/25 BK '저격총은 뒤로 걸고 다니다가 장전·조준할 때 앞으로': 뛰는 동안만 등에 멤(걸을 때는 손에 — 갑자기 만난 적에게 늦지 않게). 그림만 바뀜: 조준·발사 시간은 그대로라 꺼내는 데 걸리는 벌은 없음
    { const can = wid === "sniper" && slingOk(f), busy = f.ads || f.reloadT > 0 || f.input.fire || !f.alive;
      const was = slungOn, sw = lastWid !== wid; lastWid = wid;
      if (wid !== "sniper") slingK = 0;
      else if (can && sw) slingK = 1;   // 뛰는 채로 다른 무기·투척물에서 돌아옴 → 처음부터 멘 채(빈손이 올라옴)
      else if (can) { if (slungOn || equipT < 0.02) slingK = Math.min(1, slingK + dt * 3.6); }   // 0 손 → 1 어깨 너머로 넘김(0.28초). 올라오는 중인 총은 다 올라온 뒤에
      else slingK = Math.max(0, slingK - dt * (busy ? 12 : 5));   // 꺼낼 때 0.2초(급하면 0.08초)
      slungOn = can && slingK >= 1;
      setViewModel(slungOn ? "fist" : wid);
      if (!sw && wid === "sniper" && was !== slungOn) equipT = slungOn ? 0.6 : 0; }   // 넘긴 뒤 빈손이 올라옴 · 꺼낼 땐 어깨 뒤에서 바로
    if (holdK && equipT > 0.3) equipT = 0.3;   // 수류탄은 손에 든 채 바로 올라옴(12/17 감독: 핀 뽑을 때 빈 주먹)
    heldNadeShow(ACT.throwT > 0.05 ? null : holdK);   // 던지는 순간엔 손을 떠남
    if (vm) {
      vm.visible = f.alive && !f.downed && !(f.fallT > 0) && !(W.scope && adsAmt > 0.85) && !spectate && winOrbitT <= 0 && !(f.veh >= 0 && f.seat === 0);   // 하늘에서 내려오는 동안은 팔·총을 숨김(착지하면 landDip 으로 올라옴)
      const FK = (FEEL[vmId] || FEEL0).k, FKd = Math.sqrt(FK), nsub = Math.min(4, Math.ceil(dt * 60 - 0.01)) || 1, k = dt / nsub;   // 낮은 fps 에서도 같은 출렁임(쪼개 계산)
      for (let q = 0; q < nsub; q++) for (const [p, v, s, d] of SPRING_CH) {
        vmSpring[v] += (-vmSpring[p] * s * FK - vmSpring[v] * d * FKd) * k; vmSpring[p] += vmSpring[v] * k;
      }
      if (f.swim && f.alive) equipT = Math.min(1, equipT + Math.max(dt, animDt) * 7); else equipT = Math.max(0, equipT - Math.max(dt, animDt) * 3.5);   // 밀물전: 헤엄치는 동안 총을 내림
      reloadAnim = fpRig ? 0 : f.reloadT > 0 ? Math.min(1, reloadAnim + dt * 6) : Math.max(0, reloadAnim - dt * 6);   // 뼈대 팔이면 장전·붕대는 fpAct 손동작이 맡음
      const healDip = fpRig ? 0 : f.healT > 0 ? 1 : 0;
      const spd = f.onGround ? f.moveSpd : 0;
      const bx = Math.cos(bobT * 0.5) * 0.012 * Math.min(1, spd / 5) * (1 - adsAmt);
      const by = Math.abs(Math.sin(bobT * 0.5)) * 0.012 * Math.min(1, spd / 5) * (1 - adsAmt);
      // 12/25 BK '뛸 때 총이 비틀어진다(주무기도)': 뛰는 순간 총을 옆으로 28도·비스듬히 14도 한 번에 꺾던 것 → 총구를 살짝 내려 앞을 본 채, 0.2초에 걸쳐 내리고 발걸음에 맞춰 흔들림
      { const want = f.sprint && f.onGround ? 1 : 0; runK += (want - runK) * (1 - Math.exp(-dt * (want ? 9 : 14))); if (runK < 0.002) runK = 0; }
      const slk = vmId === "sniper" ? smo(Math.min(1, slingK)) * (1 - adsAmt) : 0;
      const rk = runK * (1 - adsAmt) * (1 - slk), RP = RUN_POSE[HANDGUN[vmId] ? 1 : 0], stp = Math.sin(bobT * 0.5) * rk, dip = Math.abs(Math.cos(bobT * 0.5)) * rk;
      const vmX = MOBILE ? (HANDGUN[vmId] ? 0.1 : 0.19) : 0.262;   // 12/21 PC: 총을 8%쯤 오른쪽·아래로(화면을 덜 가림)   // 폰: 오른쪽 버튼에 가리지 않게 안쪽으로
      // 12/22 조준 반동: 가늠자가 눈앞 13cm 라 허리 자세만큼 밀리면 총이 눈 속으로 들어와 속이 비어 보임 → 조준할수록 총마다 정한 한계 안에서만 뒤로·위로 튐(빠른 연사도 한계를 안 넘음)
      const RA = ADS_KICK(vmId), rcl = (v, m) => v + (m * Math.tanh(v / m) - v) * adsAmt;
      if (tuckZ !== 1) { vm.scale.setScalar(vmScale(vmId)); if (fpRig) fpRig.root.scale.setScalar(FP_S); }
      vm.position.set(vmX * (1 - adsAmt) + bx, -0.23 - (1 - adsAmt) * 0.0 + adsAmt * 0.06 - 0.17 * (1 - adsAmt) * 0 + by - equipT * 0.25 - reloadAnim * 0.12 - healDip * 0.3 - landDip * 0.15, -0.44 * (1 - adsAmt) - (vm.userData.adsEye != null ? vm.userData.adsEye * vm.scale.x + (HANDGUN[vmId] ? PG_ADS.far : LONG_FAR) : 0.6) * adsAmt + rcl(vmSpring.z * 1.2 + vmSnap * 0.034, RA.z));   /* 7판: 조준 땐 총을 가까이(화면에 조금 크게, 팔뚝은 총 뒤로 가림) */   /* 당김 배율만큼 총을 더 멀리(화면 속 총 크기는 그대로) */   // 조준 땐 총을 더 앞으로(화면에서 총 몸통이 작게)
      const sy = vm.userData.sightY != null ? -vm.userData.sightY * vm.scale.x : -0.17;
      vm.position.x = vm.position.x * (1 - adsAmt) + 0 * adsAmt;
      vm.position.y = (-0.2 + (sy + 0.2) * adsAmt) + ((MOBILE ? 0 : -0.02) + (MOBILE ? (HANDGUN[vmId] ? 0.075 : vmId === "fist" ? 0.05 : 0.02) : 0) + (vmId === "sniper" || vmId === "carbine" ? 0.035 : 0)) * (1 - adsAmt) + by - equipT * 0.25 - reloadAnim * 0.12 - healDip * 0.3 - landDip * 0.15;
      vm.rotation.set(rcl(vmSpring.rx + Math.min(1.1, vmSnap) * 0.055, RA.rx) + reloadAnim * 0.5 + equipT * -0.6, rcl(vmSpring.ry, RA.rx * 0.4), rcl(vmSpring.rz, 0.03) + reloadAnim * 0.35);
      if (slk > 0) { vm.position.x += 0.3 * slk; vm.position.y += 0.04 * Math.sin(slk * Math.PI) - 0.2 * slk; vm.position.z += 0.32 * slk; vm.rotation.x += 1.25 * slk; vm.rotation.z += -0.35 * slk; }   // 총구를 세워 오른 어깨 뒤로 넘김
      if (rk > 0) { vm.position.x += RP[0] * rk + stp * RP[6]; vm.position.y += RP[1] * rk - dip * RP[7]; vm.position.z += RP[2] * rk; vm.rotation.x += RP[3] * rk - dip * 0.02; vm.rotation.y += RP[4] * rk + stp * 0.006; vm.rotation.z += RP[5] * rk - stp * 0.012; }
      vm.position.x += rcl(vmSpring.x, 0.002); vm.position.y += rcl(vmSpring.y + vmSnap * 0.012, 0.0025);   // 총 종류별 위로 튐·좌우 떨림(조준 중엔 덜)
      { const T = MOBILE ? HIP.ph : HIP.pc, h = T[vmId] || (vmId === "fist" ? HIP0 : T.d), k = 1 - adsAmt; vm.position.x += h[0] * k; vm.position.y += h[1] * k; vm.position.z += h[2] * k; vm.rotation.x += h[3] * k; vm.rotation.y += h[4] * k; vm.rotation.z += h[5] * k; }   // 12/22 허리 자세: 손이 화면 안에 보이게
      // 벽에 붙으면 총을 세워 당김(12/14 들어가는 집: 총구가 벽 속에 묻혀 안 보이던 것). 눈앞 1m 를 광선 하나로 봄
      { const cpp = Math.cos(pitch), r = f.alive && !f.downed ? S.castRay(st, f.x, camera.position.y, f.z, -Math.sin(yaw) * cpp, Math.sin(pitch), -Math.cos(yaw) * cpp, 1.0, f.id, false) : null;
        const want = r && r.hit ? Math.min(1, Math.max(0, (1.0 - r.t) / 0.45)) : 0; wallTuck += (want - wallTuck) * Math.min(1, dt * 10);
        if (wallTuck > 0.01) { if (!EYE_TUCK[vmId]) { vm.position.z += wallTuck * 0.16; vm.position.y -= wallTuck * 0.07; vm.rotation.x += wallTuck * 1.15 * (1 - adsAmt * 0.5); } } }
      const la = vm.userData.leftArm;
      // 조준 중엔 소매를 60%만(손목 쪽만 남김)
      // 개머리 조개 판은 조준 때 눈앞을 가리므로 숨김
      if (!vm.userData.adsHideList) { vm.userData.adsHideList = []; vm.traverse(o => { if (o.userData.adsHide) vm.userData.adsHideList.push(o); }); }
      for (const o of vm.userData.adsHideList) o.visible = adsAmt < 0.6;
      if (!vm.userData.adsShowList) { vm.userData.adsShowList = []; vm.traverse(o => { if (o.userData.adsShow) vm.userData.adsShowList.push(o); }); }
      for (const o of vm.userData.adsShowList) o.visible = adsAmt >= 0.6;
      if (la) la.visible = adsAmt < 0.3;   // 조준 중엔 왼팔 숨김
      for (const arm of [la, vm.userData.rightArm]) if (arm) { const u = arm.userData, k = 1 - 0.95 * adsAmt; /* 조준 중엔 소매를 거의 빼고 손목·장갑만 */ u.sleeve.scale.z = k; u.sleeve.position.z = u.sl * (1 - k); }
      fpAct(dt, f);   // 12/17 장전·투척·붕대·줍기·바꾸기 손동작
      actPunch(dt);   // 맨손: 잽·훅 번갈아
      if (vmId === "bow") actBow(dt, f); else if (vmId === "oar") actOar(dt);
      if (slungOn && !holdK && vm.userData.fistR) { const q = Math.sin(bobT * 0.5) * runK, u = vm.userData.fistR; vm.position.y += (MOBILE ? 0.05 : 0.1) * runK + 0.03 * q; vm.position.z += 0.045 * q; u.position.y -= 0.06 * q; u.position.z -= 0.09 * q; }   // 총을 멘 동안 빈손을 앞뒤로 번갈아 흔들며 뜀
      updateFpRig(); charmTick(dt);
      eyeTuck(dt, f);
      if (vmFlashFresh) vmFlashFresh = false; else if (vmFlashT > 0) {
        vmFlashAge += dt;   // 첫 장은 뜨겁게, 다음 장은 조금 퍼지며 주황으로 식음
        const fk = Math.exp(-vmFlashAge * 42), c = vmFlash.material.color, ht = flashHot(); c.setRGB(ht * (0.35 + 0.65 * fk), ht * (0.16 + 0.84 * fk), ht * fk, THREE.LinearSRGBColorSpace);
        vmFlash.material.opacity = 0.15 + 0.85 * fk; vmStar.material.opacity = Math.min(vmStar.material.opacity, 0.9 * fk * fk); const gr = 1 + dt * 7; vmFlash.scale.x *= gr; vmFlash.scale.y *= gr;
        vmGlow.material.opacity *= Math.exp(-dt * 50);
        if ((vmFlashT -= dt) <= 0) { vmFlash.visible = vmStar.visible = vmGlow.visible = false; if (smkFL) { muzzleSmoke(smkFL); smkFL = null; } }
      }
      if (vmSnap > 0) { vmSnap *= Math.exp(-dt * 11); if (vmSnap < 0.004) vmSnap = 0; }
    }
    // 해 그림자: 나를 따라다님(픽셀 단위로 맞춰 떨림 방지)
    const sr = sun.shadow.camera.right * 2 / sun.shadow.mapSize.x;
    const cx = Math.round(camera.position.x / sr) * sr, cz = Math.round(camera.position.z / sr) * sr;
    sun.target.position.set(cx, 0, cz);
    sun.position.set(cx + vis.sunDir.x * 150, vis.sunDir.y * 150, cz + vis.sunDir.z * 150);
  }
  let stepAcc = 0, wallTuck = 0, tuckZ = 1;
  // 활·노는 길어서 벽 앞에서 세워도, 옆 벽·문기둥에 붙어도 벽에 묻혀 두 동강(12/27 감독 2·3차). 눈을 중심으로 줄이면 화면 모습은 그대로이므로(12/27 모든 무기에 씀: 총도 문기둥 옆에서 앞쪽이 벽 속으로 사라졌음),
  // 무기 바깥 점·손마다 눈에서 광선을 쏴 가장 많이 막힌 만큼 '그 자리에서 바로' 줄이고(늦추면 다가가는 동안 잘림) 멀어질 때만 천천히 되돌림
  const EYE_TUCK = { bow: 1, oar: 1 };   // 이 둘은 벽 앞에서 세우지 않음
   let _etP = null;
  function eyeTuckPts() {   // 무기에서 26방향으로 가장 바깥인 점(부품, 부품 안 자리)
    const D = [], out = [], v = new THREE.Vector3(), im = new THREE.Matrix4().copy(vm.matrixWorld).invert(), M = new THREE.Matrix4(), best = [];
    for (let x = -1; x <= 1; x++) for (let y = -1; y <= 1; y++) for (let z = -1; z <= 1; z++) if (x || y || z) { D.push(new THREE.Vector3(x, y, z).normalize()); best.push([-1e9, null, null]); }
    vm.traverse(o => {
      if (!o.isMesh || o.isSkinnedMesh || !o.geometry.attributes.position || (o.material && o.material.blending === THREE.AdditiveBlending)) return;
      for (let q = o; q && q !== vm; q = q.parent) if (!q.visible) return;
      const P = o.geometry.attributes.position, stp = Math.max(1, Math.floor(P.count / 500)); M.multiplyMatrices(im, o.matrixWorld);
      for (let i = 0; i < P.count; i += stp) { v.fromBufferAttribute(P, i).applyMatrix4(M); for (let k = 0; k < D.length; k++) { const d = v.dot(D[k]); if (d > best[k][0]) { best[k][0] = d; best[k][1] = o; best[k][2] = new THREE.Vector3().fromBufferAttribute(P, i); } } }
    });
    for (const b of best) if (b[1] && !out.some(q => q[0] === b[1] && q[1].distanceTo(b[2]) < 0.03)) out.push([b[1], b[2]]);
    return out;
  }
  const _etV = [];
  function eyeNear(E) {   // 눈 둘레 1.15m 에 벽·땅이 있을 때만 광선을 쏨(대부분의 순간은 공짜)
    const w = st.world, R = 1.15; for (const i of S.collidersNear(w, E.x, E.z)) { const c = w.colliders[i]; if (c.y0 > E.y + R || c.y1 < E.y - R) continue; const e = c.t === "cyl" ? c.r : c.rot || c.cos != null ? Math.hypot(c.hw, c.hd) : 0, dx = Math.abs(E.x - c.x) - (e || c.hw), dz = Math.abs(E.z - c.z) - (e || c.hd); if (dx < R && dz < R) return true; }
    for (let k = 0; k < 4; k++) if (S.heightAt(w, E.x + (k === 0 ? R : k === 1 ? -R : 0), E.z + (k === 2 ? R : k === 3 ? -R : 0)) > E.y - R) return true; return false;
  }
  function eyeTuck(dt, f) {
    let need = 1;
    if (f.alive && !f.downed && vm.visible) {
      camera.updateMatrixWorld(true); 
      if (!_etV.length) _etV.push(new THREE.Vector3(), new THREE.Vector3());
      const E = _etV[0].setFromMatrixPosition(camera.matrixWorld), v = _etV[1];
      const probe = pad => { v.sub(E); const L = v.length(); if (L < 0.05) return; v.multiplyScalar(1 / L); const r = S.castRay(st, E.x, E.y, E.z, v.x, v.y, v.z, L + pad, f.id, false); if (r && r.hit) need = Math.min(need, (r.t - 0.025) / (L + pad)); };
      if (eyeNear(E)) {
      if (!_etP || _etP.of !== vm.uuid + vmId) { _etP = eyeTuckPts(); _etP.of = vm.uuid + vmId; }
      for (const q of _etP) { v.copy(q[1]).applyMatrix4(q[0].matrixWorld); probe(0.02); }
      if (fpRig && fpRig.root.visible) for (const h of [fpRig.R, fpRig.L]) for (const b of [h.hd, h.fa]) if (b) { v.setFromMatrixPosition(b.matrixWorld); probe(0.1); }
      }
      need = Math.max(EYE_TUCK[vmId] ? 0.3 : 0.3 + 0.2 * adsAmt, need);   // 조준한 총은 눈앞 13cm 라 너무 줄이면 화면 앞면에 잘림
    }
    tuckZ = need < tuckZ ? need : Math.min(need, tuckZ + (1 - tuckZ + 0.02) * Math.min(1, dt * 9));
    if (tuckZ < 1) { vm.position.multiplyScalar(tuckZ); vm.scale.multiplyScalar(tuckZ); if (fpRig && fpRig.root.visible) { fpRig.root.position.multiplyScalar(tuckZ); fpRig.root.scale.multiplyScalar(tuckZ); } camera.updateMatrixWorld(true); }
    if (vmLightRef) { vmLightRef.position.set(0.15, 0.25, 0.1).multiplyScalar(tuckZ); vmLightRef.distance = 1.3 * tuckZ; vmLightRef.intensity *= Math.pow(tuckZ, 1.5); }   // 손전등도 같은 비율로 → 밝기가 안 튐
  }
  const SPRING_CH = [["z", "vz", 140, 14], ["rx", "vrx", 160, 15], ["ry", "vry", 120, 12], ["rz", "vrz", 120, 12], ["y", "vy", 190, 16], ["x", "vx", 220, 18]];
  let _tmpV = null;
  // 운전 중 둘러보기: 마우스·오른쪽 화면을 0.7초 놓고 움직이는 중이면 앞(3인칭은 차 뒤)으로 부드럽게 돌아옴. 그림 쪽만(시뮬레이션과 무관)
  function drvRecenter(v, dt, p0) {
    if (performance.now() - lookT < 700 || Math.abs(v.v) < 1.5) return;
    const k = Math.min(1, dt * 2.4); let d = yaw - v.yaw; d = Math.atan2(Math.sin(d), Math.cos(d));
    yaw -= d * k; pitch += (p0 - pitch) * k;
  }
  let camLean = 0, driveRig = null, driveCam = null, driveLook = null, seatCamY = null, driveChkT = 0, driveK = 1, driveKs = 1;
  // 차에 앉은 몸: 웅크린 동작을 엉덩이가 자리에 닿게 내림, 운전석은 차 앞을 봄
  // 탈것에 탄 몸: 그려진 차(기울기 포함)의 자리 위에 붙임. 앉는 자리는 앉은 자세(엉덩이 = 방석 위), 지프 뒤 짐칸은 서 있음
  let _se, _sqv, _sv;
  function seatPose(g, f, rig) {
    if (!_se) { _se = new THREE.Euler(); _sqv = new THREE.Quaternion(); _sv = new THREE.Vector3(); }
    const v = st.vehicles[f.veh]; if (!v) return;
    const P = window.ISLE_VEH && window.ISLE_VEH.pose ? window.ISLE_VEH.pose(v.id) : null, pt = P ? P.pitch : 0, rl = P ? P.roll : 0;
    const D = S.VEH[v.kind], sl = D.seats[f.seat] || D.seats[0], stand = v.kind === "jeep" && f.seat >= 2;
    _se.set(pt, v.yaw, rl, "YXZ"); _sqv.setFromEuler(_se);
    const sit = !stand && rig && rig.canSit;
    _sv.set(sl[0], sl[1] + (sit ? 0.1 - rig.hipRestY : stand ? 0 : -(v.kind === "moto" ? 0.4 : 0.3)), sl[2]).applyQuaternion(_sqv);   // 몸 높이 맞춤도 차 기준(비탈에서 엉덩이가 자리에서 미끄러지지 않게)
    g.position.set(v.x + _sv.x, v.y + _sv.y, v.z + _sv.z);
    g.rotation.order = "YXZ";
    if (f.seat === 0 || v.kind === "moto") g.rotation.set(-pt, v.yaw + Math.PI, -rl);
    else g.rotation.set(0, f.yaw + Math.PI, 0);
    if (rig) rig.sit = sit ? (f.seat === 0 ? (v.kind === "moto" ? "moto" : "drive") : "seat") : false;
  }

  // ───────── 후처리(빛·색 손질) ─────────
  let post = null;
  function ensurePost() {
    if (post) return post;
    if (!renderer.capabilities.isWebGL2) return null;
    const size = renderer.getDrawingBufferSize(new THREE.Vector2());
    const rt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, samples: MOBILE ? 0 : 4 });
    rt.depthTexture = new THREE.DepthTexture(size.x, size.y);   // 12/17: 연기 부드러운 입자용 장면 깊이(다중 표본이면 three 가 풀어 줌)
    const srt = new THREE.WebGLRenderTarget(size.x, size.y, { type: THREE.HalfFloatType, depthBuffer: false });   // 연기·폭발 판만(미리 곱한 알파) → 마지막 사각형에서 덮음
    const mat = new THREE.ShaderMaterial({
      uniforms: { tSmoke: { value: srt.texture }, uSmk: { value: 0 }, tDiffuse: { value: rt.texture }, uTexel: { value: new THREE.Vector2(1 / size.x, 1 / size.y) }, uTime: { value: 0 }, uHit: { value: 0 }, uZone: { value: 0 }, uLow: { value: 0 }, uAO: { value: Q.ultra ? 1 : 0 }, uBL: { value: Q.ultra ? 1 : 0 }, uDbg: { value: QS.get("aodbg") === "1" ? 1 : 0 }, tDepth: { value: rt.depthTexture }, tAO: { value: null }, uAOsz: { value: new THREE.Vector2(1, 1) }, uNear: { value: 0.05 }, uFar: { value: 2500 } },
      defines: Q.ultra ? { ULTRA: 1 } : {},
      vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
      fragmentShader: `
        uniform sampler2D tDiffuse; uniform sampler2D tSmoke; uniform float uSmk; uniform vec2 uTexel; uniform float uTime, uHit, uZone, uLow; varying vec2 vUv;
        #ifdef ULTRA
        uniform sampler2D tDepth, tAO; uniform float uAO, uBL, uDbg, uNear, uFar; uniform vec2 uAOsz;
        float linZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return 2.0 * uNear * uFar / (uFar + uNear - (d * 2.0 - 1.0) * (uFar - uNear)); }
        #endif
        float hash(vec2 p){ p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
        void main(){
          vec3 c = texture2D(tDiffuse, vUv).rgb;
          vec3 n = texture2D(tDiffuse, vUv + vec2(uTexel.x, 0.0)).rgb + texture2D(tDiffuse, vUv - vec2(uTexel.x, 0.0)).rgb
                 + texture2D(tDiffuse, vUv + vec2(0.0, uTexel.y)).rgb + texture2D(tDiffuse, vUv - vec2(0.0, uTexel.y)).rgb;
          c = max(c + (c - n * 0.25) * 0.3, 0.0);
          #ifdef ULTRA
          // 12/17 PC 최상 AO: 반해상도 AO 판(ensurePost 의 aoMat)을 깊이를 보며 4x4 로 흐려(소음 제거) 곱함. 직접 쓴 코드, 외부 코드 복사 없음
          float aoF = 0.0;
          if (uAO > 0.5) {
            float z0 = linZ(vUv);
            if (z0 > 1.2 && z0 < 150.0) {
              vec2 base = (floor(vUv * uAOsz) + 0.5) / uAOsz;
              float sa = 0.0, sw = 0.0, bd = 1e9, ba = 0.0;
              for (int iy = -2; iy < 2; iy++) for (int ix = -2; ix < 2; ix++) {
                vec2 t = texture2D(tAO, base + vec2(float(ix), float(iy)) / uAOsz).xy;
                float dz = abs(t.y - z0);
                float w = t.y > 0.0 ? max(0.0, 1.0 - dz / (0.015 * z0 + 0.04)) : 0.0;
                w *= w; sa += t.x * w; sw += w;
                if (t.y > 0.0 && dz < bd) { bd = dz; ba = t.x; }   // 깊이가 가장 가까운 칸(가장자리 계단 방지)
              }
              aoF = sw > 0.35 ? sa / sw : ba;
              c *= 1.0 - 0.55 * aoF;
            }
          }
          #endif
          // 아주 약한 빛 번짐(밝은 곳)
          vec3 b = vec3(0.0);
          for (int i = 0; i < 8; i++) { float a = float(i) * 0.785; b += max(texture2D(tDiffuse, vUv + vec2(cos(a), sin(a)) * uTexel * 9.0).rgb - 0.9, 0.0); }
          #ifdef ULTRA
          c += b * (0.08 + 0.05 * uBL);
          #else
          c += b * 0.08;
          #endif
          if (uSmk > 0.5) { vec4 sm = texture2D(tSmoke, vUv); c = c * (1.0 - sm.a) + sm.rgb; }
          // 늦은 오후 색: 밝은 곳 따뜻, 어두운 곳 푸르스름
          float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
          c = mix(vec3(l), c, 1.12);
          c *= mix(vec3(0.94, 0.99, 1.06), vec3(1.06, 1.0, 0.92), smoothstep(0.1, 0.9, l));
          vec2 q = vUv - 0.5; float v = dot(q, q);
          c *= 1.0 - 0.3 * smoothstep(0.1, 0.6, v);
          c = mix(c, c * vec3(1.12, 0.62, 0.56), uHit * 0.5 * smoothstep(0.16, 0.5, v));
          c = mix(c, c * vec3(0.6, 1.05, 1.2) + vec3(0.0, 0.05, 0.08), uZone * (0.35 + 0.4 * smoothstep(0.05, 0.4, v)));
          c = mix(c, vec3(dot(c, vec3(0.3, 0.59, 0.11))), uLow * 0.6);
          c += (hash(vUv * 1000.0 + fract(uTime) * 61.0) - 0.5) * 0.012;
          #ifdef ULTRA
          if (uDbg > 0.5) c = vec3(1.0 - aoF);   // ?aodbg=1: AO 항만 회색조(검을수록 많이 가림, 2배 확대)
          #endif
          gl_FragColor = vec4(c, 1.0);
          #include <tonemapping_fragment>
          #include <colorspace_fragment>
        }`,
      depthTest: false, depthWrite: false
    });
    const quad = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), mat); quad.frustumCulled = false;
    const qs = new THREE.Scene(); qs.add(quad);
    post = { rt, srt, mat, qs, qc: new THREE.OrthographicCamera(-1, 1, 1, -1, 0, 1), w: size.x, h: size.y };
    if (Q.ultra) {   // PC 최상: 반해상도 AO 판(r = 가림 정도, g = 선형 깊이). 깊이로 법선을 4점으로 복원 → 법선 반구 12표본 + 4x4 돌려 찍기(흐림은 본 셰이더)
      const aw = Math.max(1, size.x >> 1), ah = Math.max(1, size.y >> 1);
      const aoRT = new THREE.WebGLRenderTarget(aw, ah, { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });
      const maskRT = new THREE.WebGLRenderTarget(aw, ah, { depthBuffer: true, minFilter: THREE.NearestFilter, magFilter: THREE.NearestFilter });   // 병사만 깊이(포장) → AO 가 병사 픽셀을 알아봄
      const aoMat = new THREE.ShaderMaterial({
        uniforms: { tDepth: { value: rt.depthTexture }, tMask: { value: maskRT.texture }, uUp: { value: new THREE.Vector3(0, 1, 0) }, uNear: { value: 0.05 }, uFar: { value: 2500 }, uP: { value: new THREE.Vector2(1, 1) }, uSz: { value: new THREE.Vector2(aw, ah) } },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `
          #include <packing>
          uniform sampler2D tDepth, tMask; uniform vec3 uUp; uniform float uNear, uFar; uniform vec2 uP, uSz; varying vec2 vUv;
          float linZ(vec2 uv){ float d = texture2D(tDepth, uv).x; return 2.0 * uNear * uFar / (uFar + uNear - (d * 2.0 - 1.0) * (uFar - uNear)); }
          vec3 vpos(vec2 uv){ float z = linZ(uv); return vec3((uv * 2.0 - 1.0) * z / uP, -z); }
          void main(){
            float d0 = texture2D(tDepth, vUv).x; float z0 = linZ(vUv);
            if (d0 > 0.99999 || z0 < 1.2 || z0 > 150.0) { gl_FragColor = vec4(0.0); return; }   // 하늘·내 팔/총(1.2m 안)·먼 곳은 건너뜀
            vec2 e = 1.0 / uSz;
            vec3 P = vpos(vUv);
            vec3 pr = vpos(vUv + vec2(e.x, 0.0)), pl = vpos(vUv - vec2(e.x, 0.0)), pu = vpos(vUv + vec2(0.0, e.y)), pd = vpos(vUv - vec2(0.0, e.y));
            vec3 dx = abs(pr.z - P.z) < abs(P.z - pl.z) ? pr - P : P - pl;   // 가장자리에서 깊이 차가 작은 쪽 고름
            vec3 dy = abs(pu.z - P.z) < abs(P.z - pd.z) ? pu - P : P - pd;
            vec3 N = normalize(cross(dx, dy) + 1e-9);
            vec2 ip = floor(gl_FragCoord.xy); float idx = mod(ip.x, 4.0) + 4.0 * mod(ip.y, 4.0);
            float rot = fract(idx * 0.381966 + 0.11) * 6.2831853;
            vec3 rv = vec3(cos(rot), sin(rot), 0.0);
            vec3 T = rv - N * dot(rv, N); T /= max(length(T), 1e-3); vec3 B = cross(N, T);
            float R = 2.2, occ = 0.0;
            vec3 P0 = P + N * 0.04;
            for (int i = 0; i < 12; i++) {
              float fi = float(i);
              float a = fi * 2.39996 + rot, s = sqrt((fi + 0.5) / 12.0);
              vec3 k = vec3(cos(a) * s, sin(a) * s, sqrt(max(1.0 - s * s, 0.0)));
              float t = (fi + 0.5) / 12.0;
              vec3 S = P0 + (T * k.x + B * k.y + N * k.z) * R * mix(0.08, 1.0, t * t);
              vec2 suv = (S.xy / -S.z) * uP * 0.5 + 0.5;
              if (suv.x < 0.0 || suv.x > 1.0 || suv.y < 0.0 || suv.y > 1.0) continue;
              float zs = linZ(suv);
              if (zs < 1.2) continue;
              float diff = -S.z - zs;
              float dz = abs(z0 - zs);
              occ += step(0.03 + z0 * 0.003, diff) * (1.0 - smoothstep(R, R * 2.0, dz));
            }
            float ao = clamp(occ / 12.0 * 2.8, 0.0, 1.0);   // 열린 평면 ≈ 0, 모서리·밑동 크게
            ao = ao * (2.0 - ao);
            ao *= 1.0 - smoothstep(25.0, 60.0, z0);   // 먼 곳은 약하게(풀밭이 높음과 같게)
            ao *= 1.0 - 0.55 * smoothstep(0.55, 0.9, dot(N, uUp));   // 위를 보는 바닥·풀은 약하게(밑동 그늘은 남김)
            vec4 mk = texture2D(tMask, vUv);
            if (mk.x + mk.y + mk.z + mk.w < 3.99) { float dm = unpackRGBAToDepth(mk); float zm = 2.0 * uNear * uFar / (uFar + uNear - (dm * 2.0 - 1.0) * (uFar - uNear)); if (abs(zm - z0) < 0.4) ao *= 0.12; }   // 병사 픽셀은 거의 안 어둡게(어두운 옷이 그늘에서 묻히지 않게)
            gl_FragColor = vec4(ao, z0, 0.0, 1.0);
          }`,
        depthTest: false, depthWrite: false
      });
      const aq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), aoMat); aq.frustumCulled = false;
      const aqs = new THREE.Scene(); aqs.add(aq);
      mat.uniforms.tAO.value = aoRT.texture; mat.uniforms.uAOsz.value.set(aw, ah);
      post.aoRT = aoRT; post.aoMat = aoMat; post.aoQs = aqs; post.maskRT = maskRT; post.maskMat = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking });
      // 12/19 PC 최상 2단계 TAA: Halton 지터 + 이전 프레임 재투영 + YCoCg 3x3 이웃 범위 자르기 + 움직임 비례 블렌드 감소(직접 작성)
      const taaOpts = { type: THREE.HalfFloatType, depthBuffer: false, minFilter: THREE.LinearFilter, magFilter: THREE.LinearFilter };
      const taaRT = [new THREE.WebGLRenderTarget(size.x, size.y, taaOpts), new THREE.WebGLRenderTarget(size.x, size.y, taaOpts)];
      const taaMat = new THREE.ShaderMaterial({
        uniforms: {
          tCurr: { value: rt.texture }, tPrev: { value: taaRT[1].texture }, tDepth: { value: rt.depthTexture },
          tMask: { value: maskRT.texture }, uNear: { value: 0.05 }, uFar: { value: 2500 },
          uInvVP: { value: new THREE.Matrix4() }, uPrevVP: { value: new THREE.Matrix4() },
          uTexel: { value: new THREE.Vector2(1 / size.x, 1 / size.y) }, uRes: { value: new THREE.Vector2(size.x, size.y) },
          uReset: { value: 1 },
        },
        vertexShader: "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0.0, 1.0); }",
        fragmentShader: `
          #include <packing>
          uniform sampler2D tCurr, tPrev, tDepth, tMask;
          uniform mat4 uInvVP, uPrevVP;
          uniform vec2 uTexel, uRes;
          uniform float uReset, uNear, uFar;
          varying vec2 vUv;
          float linZ(float d){ return 2.0 * uNear * uFar / (uFar + uNear - (d * 2.0 - 1.0) * (uFar - uNear)); }
          vec3 toYCoCg(vec3 c){ float co = c.r - c.b; float t = c.b + co * 0.5; float cg = c.g - t; float y = t + cg * 0.5; return vec3(y, co, cg); }
          vec3 toRGB(vec3 c){ float t = c.x - c.z * 0.5; float g = c.z + t; float b = t - c.y * 0.5; float r = b + c.y; return max(vec3(r, g, b), 0.0); }
          void main(){
            vec3 curr = texture2D(tCurr, vUv).rgb;
            if (uReset > 0.5) { gl_FragColor = vec4(curr, 1.0); return; }
            float d = texture2D(tDepth, vUv).x;
            // 12/19 5차 C: 병사 마스크 픽셀은 TAA 이력 누적을 약하게 하고 이웃 자르기를 조여 테두리 빛·금속 반짝임 깜빡임 제거
            float isF = 0.0;
            vec4 mk = texture2D(tMask, vUv);
            if (mk.x + mk.y + mk.z + mk.w < 3.99) {
              float z0 = linZ(d), zm = linZ(unpackRGBAToDepth(mk));
              if (abs(zm - z0) < 0.6) isF = 1.0;
            }
            vec4 clip = vec4(vUv * 2.0 - 1.0, d * 2.0 - 1.0, 1.0);
            vec4 wpos = uInvVP * clip;
            vec4 pclip = uPrevVP * (wpos / max(abs(wpos.w), 1e-6));
            vec2 puv = (pclip.xy / max(abs(pclip.w), 1e-6)) * 0.5 + 0.5;
            if (puv.x < 0.0 || puv.x > 1.0 || puv.y < 0.0 || puv.y > 1.0 || pclip.w <= 0.0) { gl_FragColor = vec4(curr, 1.0); return; }
            vec3 m1 = vec3(0.0), m2 = vec3(0.0), mn = vec3(1e9), mx = vec3(-1e9);
            for (int iy = -1; iy <= 1; iy++) for (int ix = -1; ix <= 1; ix++) {
              vec3 s = toYCoCg(texture2D(tCurr, vUv + vec2(float(ix), float(iy)) * uTexel).rgb);
              m1 += s; m2 += s * s; mn = min(mn, s); mx = max(mx, s);
            }
            m1 /= 9.0; vec3 sig = sqrt(max(m2 / 9.0 - m1 * m1, vec3(0.0)));
            float kClamp = mix(1.25, 0.65, isF);
            vec3 lo = max(mn, m1 - sig * kClamp), hi = min(mx, m1 + sig * kClamp);
            vec3 prevY = toYCoCg(texture2D(tPrev, puv).rgb);
            vec3 currY = toYCoCg(curr);
            vec3 prevC = toRGB(clamp(prevY, lo, hi));
            float vel = length((puv - vUv) * uRes);
            float lDiff = abs(currY.x - prevY.x) / max(0.08, max(currY.x, prevY.x));
            float alpha = clamp(0.14 + vel * 0.055 + smoothstep(0.32, 0.85, lDiff) * 0.55, 0.14, 0.88);
            alpha = mix(alpha, max(alpha, 0.84), isF);
            gl_FragColor = vec4(mix(prevC, curr, alpha), 1.0);
          }`,
        depthTest: false, depthWrite: false,
      });
      const tq = new THREE.Mesh(new THREE.PlaneGeometry(2, 2), taaMat); tq.frustumCulled = false;
      const tqs = new THREE.Scene(); tqs.add(tq);
      post.taaRT = taaRT; post.taaMat = taaMat; post.taaQs = tqs; post.taaIdx = 0; post.taaF = 0; post.taaReset = 1; post.taaOn = true;
      post.taaVP = new THREE.Matrix4(); post.taaPrevVP = new THREE.Matrix4();
    }
    return post;
  }
  const _ps = { x: 0, y: 0 }, MASK_LAYER = 6, VM_LAYER = 7, _mkCC = new Float32Array(4), _vmVis = [];
  const HALTON8 = [[-0.5, -0.1667], [-0.25, 0.1667], [0.25, -0.3889], [-0.375, -0.0556], [0.125, 0.2778], [-0.125, -0.2778], [0.375, 0.0556], [-0.4375, 0.3889]];
  // 12/17 PC 최상: 병사(리그)만 따로 깊이를 그려 AO 가 병사 픽셀을 비켜 가게 함(층 6, 그림자·배경 없이 반해상도)
  function maskPass() {
    if (!post || !post.maskRT) return;
    let any = false;
    for (const fv of fighterVis) if (fv && fv.rig && fv.rig.group.visible) { any = true; fv.rig.group.traverse(o => o.layers.enable(MASK_LAYER)); }
    const au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, bg = scene.background, ov = scene.overrideMaterial, cc = renderer.getClearColor(_mkCC.c || (_mkCC.c = new THREE.Color())), ca = renderer.getClearAlpha();
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; scene.background = null; scene.overrideMaterial = post.maskMat;
    renderer.setRenderTarget(post.maskRT); renderer.setClearColor(0xffffff, 1); renderer.clear();
    if (any) { const ac = renderer.autoClear; renderer.autoClear = false; camera.layers.set(MASK_LAYER); renderer.render(scene, camera); camera.layers.set(0); renderer.autoClear = ac; }
    renderer.setClearColor(cc, ca); scene.background = bg; scene.overrideMaterial = ov; renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
  }
  let _shN = 0;
  // 12/17 2차: 연기·폭발 판만 따로(장면 깊이를 읽어 벽·땅에 닿는 곳을 부드럽게) → 후처리에서 장면 위에 덮음. 그림자 지도·하늘은 다시 안 그림
  const _fxCC = new Float32Array(4);
  function fxPass(size) {
    for (const m of _fxMats) { const U = m.uniforms; U.uSoft.value = 1; U.uDepth.value = post.rt.depthTexture; U.uRes.value.set(size.x, size.y); U.uNear.value = camera.near; U.uFar.value = camera.far; }
    const au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, bg = scene.background, cc = renderer.getClearColor(_fxCC.c || (_fxCC.c = new THREE.Color())), ca = renderer.getClearAlpha();
    renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; scene.background = null;
    renderer.setRenderTarget(post.srt); renderer.setClearColor(0x000000, 0); renderer.clear(true, false, false);
    const ac = renderer.autoClear; renderer.autoClear = false;
    if (!fxPass.lit) { fxPass.lit = true; fxLights(); }
    camera.layers.set(FX_LAYER); renderer.render(scene, camera); camera.layers.set(0);
    renderer.autoClear = ac; renderer.setClearColor(cc, ca); scene.background = bg; renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
  }
  function render() {
    if (FAR_U.value) FAR_U.value.z = Math.min(1, Math.tan(camera.fov * Math.PI / 360) / Math.tan(baseFov() * Math.PI / 360));
    renderer.info.autoReset = false; renderer.info.reset();   // 한 프레임(본 장면+후처리) 합계를 perf() 로 보게
    // 12/15 밤 BK '키즈폰 렉': 30fps 고정(가장 약한 폰)일 때만 그림자 지도는 두 장에 한 번 다시 그림(해는 안 움직여 땅·나무 그림자는 그대로, 움직이는 사람 그림자만 1/15초 늦음)
    if (Q.cap) { renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = (_shN = (_shN + 1) & 1) === 0; } else renderer.shadowMap.autoUpdate = true;
    for (const fv of fighterVis) if (fv && fv.rig) fv.rig.group.matrixWorldAutoUpdate = fv.rig.group.visible;
    for (const c of scene.children) if (c.isSprite || c.isMesh) c.matrixWorldAutoUpdate = c.visible;   // 숨은 연기·불꽃·탄 자국 풀(수백 개)도 행렬 계산 건너뜀   // 안 보이는 병사(뼈 약 100개)는 행렬 계산 건너뜀(약한 폰 CPU)
    const fxOn = _fxMats.length && ((smokeFx && smokeFx.mesh.visible) || (blast && blast.bb.mesh.visible));
    if (Q.noPost || !ensurePost()) { for (const m of _fxMats) m.uniforms.uSoft.value = 0; if (fxOn) camera.layers.enable(FX_LAYER); renderer.render(scene, camera); camera.layers.disable(FX_LAYER); return; }
    const size = renderer.getDrawingBufferSize(_psV || (_psV = new THREE.Vector2()));
    if (size.x !== post.w || size.y !== post.h) { post.rt.depthTexture.image.width = size.x; post.rt.depthTexture.image.height = size.y; post.rt.setSize(size.x, size.y); post.srt.setSize(size.x, size.y); if (post.aoRT) { const aw = Math.max(1, size.x >> 1), ah = Math.max(1, size.y >> 1); post.aoRT.setSize(aw, ah); post.maskRT.setSize(aw, ah); post.aoMat.uniforms.uSz.value.set(aw, ah); post.mat.uniforms.uAOsz.value.set(aw, ah); } if (post.taaRT) { post.taaRT[0].setSize(size.x, size.y); post.taaRT[1].setSize(size.x, size.y); post.taaMat.uniforms.uTexel.value.set(1 / size.x, 1 / size.y); post.taaMat.uniforms.uRes.value.set(size.x, size.y); post.taaReset = 1; } post.w = size.x; post.h = size.y; post.mat.uniforms.uTexel.value.set(1 / size.x, 1 / size.y); }
    const u = post.mat.uniforms;
    u.uTime.value = performance.now() / 1000;
    if (u.uAO.value > 0.5 && post.aoMat) { const au = post.aoMat.uniforms; u.uNear.value = au.uNear.value = camera.near; u.uFar.value = au.uFar.value = camera.far; au.uP.value.set(camera.projectionMatrix.elements[0], camera.projectionMatrix.elements[5]); au.uUp.value.set(0, 1, 0).transformDirection(camera.matrixWorldInverse); }
    u.uHit.value = hurtFlash;
    const z = st.zone, f = spectate || player;
    u.uZone.value = (!player.alive && !spectate) ? 0 : (Math.hypot(f.x - z.x, f.z - z.z) > z.r ? 1 : 0);   // 탈락 카메라엔 밀물 색 씌우지 않음
    u.uLow.value = !player.alive && !spectate ? Math.min(1, deathT) : 0;
    const useTAA = !!(Q.ultra && post.taaRT && post.taaOn);
    _vmVis.length = 0;
    if (useTAA) {
      // 1인칭 팔·총은 TAA 지터/누적에서 빼고 마지막에 선명하게 덮어 그림(잔상 0)
      const smkCov = smokeFx && smokeFx.cover;
      for (let i = 0; i < camera.children.length; i++) {
        const ch = camera.children[i];
        if (!ch.isLight && ch !== smkCov && ch.visible) { _vmVis.push(ch); ch.visible = false; }
      }
      camera.updateMatrixWorld();
      post.taaVP.multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse);
      post.taaMat.uniforms.uInvVP.value.copy(post.taaVP).invert();
      post.taaMat.uniforms.uPrevVP.value.copy(post.taaPrevVP);
      const j = HALTON8[post.taaF++ & 7];
      const pe = camera.projectionMatrix.elements, p8 = pe[8], p9 = pe[9];
      pe[8] = p8 + j[0] * 2 / size.x; pe[9] = p9 + j[1] * 2 / size.y;
      renderer.setRenderTarget(post.rt);
      renderer.render(scene, camera);
      pe[8] = p8; pe[9] = p9;
    } else {
      // 렌더 타깃엔 선형 색(톤매핑은 화면에 그릴 때만 three 가 적용) → 마지막 사각형에서 톤매핑·sRGB
      renderer.setRenderTarget(post.rt);
      renderer.render(scene, camera);
    }
    const needMask = (u.uAO.value > 0.5 && post.aoRT) || (useTAA && post.maskRT);
    if (needMask) maskPass();
    if (u.uAO.value > 0.5 && post.aoRT) { renderer.setRenderTarget(post.aoRT); renderer.render(post.aoQs, post.qc); }   // 최상: AO 판
    u.uSmk.value = fxOn ? 1 : 0;
    if (fxOn) fxPass(size);
    if (useTAA) {
      const dst = post.taaRT[post.taaIdx], src = post.taaRT[1 - post.taaIdx];
      post.taaMat.uniforms.tPrev.value = src.texture;
      post.taaMat.uniforms.uReset.value = post.taaReset ? 1 : 0;
      post.taaMat.uniforms.uNear.value = camera.near;
      post.taaMat.uniforms.uFar.value = camera.far;
      renderer.setRenderTarget(dst);
      renderer.render(post.taaQs, post.qc);
      post.taaPrevVP.copy(post.taaVP);
      post.taaIdx = 1 - post.taaIdx;
      post.taaReset = 0;
      u.tDiffuse.value = dst.texture;
    } else {
      u.tDiffuse.value = post.rt.texture;
    }
    renderer.setRenderTarget(null);
    renderer.render(post.qs, post.qc);
    if (_vmVis.length) {
      if (!fxPass.lit) { fxPass.lit = true; fxLights(); }
      for (let i = 0; i < _vmVis.length; i++) { _vmVis[i].visible = true; _vmVis[i].traverse(o => o.layers.enable(VM_LAYER)); }
      const au = renderer.shadowMap.autoUpdate, nu = renderer.shadowMap.needsUpdate, bg = scene.background, ac = renderer.autoClear;
      renderer.shadowMap.autoUpdate = false; renderer.shadowMap.needsUpdate = false; scene.background = null; renderer.autoClear = false;
      renderer.clearDepth();
      camera.layers.set(VM_LAYER);
      renderer.render(scene, camera);
      camera.layers.set(0);
      renderer.autoClear = ac; scene.background = bg; renderer.shadowMap.autoUpdate = au; renderer.shadowMap.needsUpdate = nu;
    }
  }
  let _psV = null;

  // ───────── 기기별 속도 기록(12/22 BK '보급형 폰은 어렵겠지') ─────────
  // 한 판에 한 번, 숫자 구간만 보낸다: 기기 종류·기기 급(메모리·코어 구간)·맵·끝난 화질 단계·평균과 느린 1% 프레임 구간. 이름·IP·기기 이름 등 사람을 알아볼 값은 없음.
  // 판 중간에 나간 경우(e=q)도 보낸다(느려서 그만둔 기기가 빠지지 않게). 자동 시험 브라우저·다른 주소에서는 보내지 않음. 게임 계산과 그림에는 영향 없음.
  function pfReset() { if (PF.h) PF.h.fill(0); PF.mx = 0; PF.n = 0; PF.sum = 0; PF.sent = false; PF.skip = true; }
  function pfTick(dt) {
    if (!inMatch || frozen || resultShown || document.hidden) { PF.skip = true; return; }
    if (PF.skip) { PF.skip = false; return; }   // 멈췄다 돌아온 첫 장은 길게 재지므로 버림
    if (!PF.h) PF.h = new Uint32Array(126);   // 4ms 칸, 마지막 칸 = 0.5초 이상
    if (goFrames >= 30) PF.mx = Math.max(PF.mx || 0, lagRaw || dt); PF.n++; PF.sum += dt; PF.h[Math.min(125, Math.floor(dt * 250))]++;
  }
  function pfBk(f) { return f < 20 ? "lt20" : f < 30 ? "20" : f < 45 ? "30" : f < 55 ? "45" : "55"; }
  function pfClass() {
    const dm = navigator.deviceMemory, hc = navigator.hardwareConcurrency || 0;
    if (MOBILE) return dm == null ? "unk" : dm <= 2 ? "lo2" : (dm <= 4 || (hc && hc <= 4)) ? "lo4" : (dm >= 8 && hc >= 8) ? "hi" : "mid";
    return Q.oldGpu ? "old" : LIGHT ? "light" : "norm";
  }
  function pfStat() {
    if (!PF.h || PF.n < 30) return null;
    let need = Math.max(1, Math.floor(PF.n / 100)), i = 125; for (; i > 0; i--) { need -= PF.h[i]; if (need <= 0) break; }
    return { fps: PF.n / PF.sum, low: 1 / ((i + 0.5) * 0.004), n: PF.n, secs: PF.sum };
  }
  function pfUrl(end) {
    const s = pfStat(); if (!s || !st || st.range) return null;   // 사격장은 경기 통계에서 뺌
    return "/api/skyfunnel?k=iperf" + pfWho(pfMap()) + "&e=" + (end === "q" ? "q" : "r") + "&fa=" + pfBk(s.fps) + "&fl=" + pfBk(s.low) + "&fm=" + pfHit(PF.mx);
  }
  const pfMap = () => st && st.world && st.world.tide ? "w" : st && st.duel ? "d" : st && st.map === "town" ? "t" : "i";   // w 밀물전 · d 결투장 · t 소금장터 · i 섬
  const pfWho = gm => "&dv=" + (MOBILE ? "m" : "d") + "&cl=" + pfClass() + "&gm=" + gm + "&q=" + (Q.ultra ? "u" : Q.mode === "auto" ? "a" : "m") + Q.lv + (Q.cap ? "c" : "");
  function pfHit(s) { return s < 0.25 ? "0" : s < 1 ? "025" : s < 3 ? "1" : "3"; }   // 그 판에서 가장 길게 굳은 한 장(초)
  // 12/24 공개 뒤 '열 판쯤 하다 멈춤'을 방문자 기기에서 확인: 멈춤이 났다는 사실과 몇 판째였는지만 구간 숫자로 셈(사람을 알아볼 값 없음).
  // rz = 스스로 다시 연 까닭, gl = 그래픽 끊김, dead = 판을 하던 창이 인사(pagehide) 없이 끝남(굳어서 닫았거나 브라우저가 죽음)
  const matchNo = () => { try { return +sessionStorage.getItem("isleNo") || 0; } catch (e) { return 0; } };
  function pfEvent(kind, b, o) {
    if (navigator.webdriver || location.hostname !== "5raksil.com" || (pfEvent.n = (pfEvent.n || 0) + 1) > 6) return;
    const no = o ? o.no : matchNo(), gm = o ? o.gm : pfMap();
    try { fetch("/api/skyfunnel?k=iev" + pfWho(gm) + "&e=" + (no < 2 ? "1" : no < 6 ? "2" : no < 11 ? "6" : "11") + "&x=" + kind + "&b=" + b, { method: "POST", keepalive: true }).catch(() => {}); } catch (e) {}
  }
  // 12/27 BK '접속한 사람이 얼마나 했는지': 한 번 들어온 동안 화면을 본 시간·판 수·마지막에 있던 곳을 구간 숫자로만 셈(이름·IP·기기 번호 없음 → 누구인지는 알 수 없음).
  // 떠날 때 한 번 보냄. 폰은 떠난다는 신호가 없이 닫히기도 해서, 화면을 가릴 때 적어 두고 다음에 켤 때 보냄
  const VIS = { s: 0, t: Date.now(), n0: 0, sent: false };
  try { const o = JSON.parse(sessionStorage.getItem("isleVisit") || "null"); if (o && Date.now() - o.t < 120000) { VIS.s = +o.s || 0; VIS.n0 = +o.n || 0; } sessionStorage.removeItem("isleVisit"); } catch (e) {}   // 스스로 다시 열린 창은 이어서 셈
  const visRounds = () => VIS.n0 + (RZ.v || 0);
  function visTick() { const now = Date.now(); if (!document.hidden) VIS.s += Math.min(15, (now - VIS.t) / 1000); VIS.t = now; }
  function visWhere() {
    if (startingMatch || !assetsReady) return "load";
    if (!$("result").classList.contains("hidden")) return "res";
    if (started && st && st.range) return "rng";
    if (started) return player && player.alive ? "play" : "dead";
    const lb = $("lobby"); return lb && !lb.classList.contains("hidden") ? "lob" : "start";
  }
  function visUrl() {
    const s = VIS.s, n = visRounds();
    return "/api/skyfunnel?k=ivis" + pfWho(pfMap()) + "&e=" + visWhere() + "&r=" + (n < 1 ? "0" : n < 2 ? "1" : n < 4 ? "2" : n < 8 ? "4" : "8") + "&b=" + (s < 30 ? "0" : s < 120 ? "05" : s < 300 ? "2" : s < 900 ? "5" : s < 2400 ? "15" : "40");
  }
  function visSend(u) { if (navigator.webdriver || location.hostname !== "5raksil.com" || !/^\/api\/skyfunnel\?k=ivis&[\w&=]+$/.test(u || "")) return; try { fetch(u, { method: "POST", keepalive: true }).catch(() => {}); } catch (e) {} }
  setInterval(visTick, 5000);
  addEventListener("pagehide", () => {
    visTick(); if (VIS.sent) return;
    try { const j = JSON.parse(sessionStorage.getItem("isleResume") || "null"); if (j && Date.now() - j.t < 5000) { sessionStorage.setItem("isleVisit", JSON.stringify({ s: VIS.s, n: visRounds(), t: Date.now() })); localStorage.removeItem("isleVisitP"); return; } localStorage.removeItem("isleVisitP"); } catch (e) {}
    VIS.sent = true; visSend(visUrl());
  });
  addEventListener("pageshow", e => { if (e.persisted) { VIS.sent = false; VIS.s = 0; VIS.n0 = -(RZ.v || 0); VIS.t = Date.now(); } });   // 뒤로 가기로 되살아난 창은 새로 들어온 것
  document.addEventListener("visibilitychange", () => { visTick(); try { if (document.hidden) localStorage.setItem("isleVisitP", visUrl()); else localStorage.removeItem("isleVisitP"); } catch (e) {} });
  setTimeout(() => { try { const u = localStorage.getItem("isleVisitP"); if (u && !document.hidden) { localStorage.removeItem("isleVisitP"); visSend(u); } } catch (e) {} }, 4000);
  let aliveT = 0;
  function aliveMark(on) {   // 판을 하는 동안 5초마다 '살아 있음'을 적고, 창을 떠나거나 가리면 지움 → 다음에 켤 때 남아 있으면 굳은 채 끝난 것
    try {
      if (!on || !started || !inMatch) { if (aliveT) { aliveT = 0; localStorage.removeItem("isleAlive"); } return; }
      if (Date.now() - aliveT < 5000) return;
      aliveT = Date.now(); localStorage.setItem("isleAlive", JSON.stringify({ t: aliveT, no: matchNo(), gm: pfMap() }));
    } catch (e) {}
  }
  addEventListener("pagehide", () => aliveMark(false));
  document.addEventListener("visibilitychange", () => { bbBeat(); if (document.hidden) aliveMark(false); });
  setTimeout(() => { try { const o = JSON.parse(localStorage.getItem("isleAlive") || "null"); if (!o || Date.now() - o.t < 7000 || aliveT) return; localStorage.removeItem("isleAlive"); pfEvent("dead", Date.now() - o.t < 180000 ? "now" : "old", o); } catch (e) {} }, 8000);
  function pfSend(end) {
    if (PF.sent || PF.sum < (end === "q" ? 20 : 45) || navigator.webdriver || location.hostname !== "5raksil.com") return;
    const u = pfUrl(end); if (!u) return;
    PF.sent = true;
    try { fetch(u, { method: "POST", keepalive: true }).catch(() => {}); } catch (e) {}
  }

  // ───────── 결과 ─────────
  let resultTimer = 0, winOrbitT = 0;
  function rememberWeak() {   // 다음 판 그림 무게: 자동 화질이 3단계 아래로 내려갔으면 가볍게, 가벼운데도 0단계에서 넉넉했으면 다시 무겁게
    if (MOBILE || Q.mode !== "auto") return;
    try { if (Q.lv >= 3) localStorage.setItem("isleWeak", "1"); else if (LIGHT && Q.lv === 0 && Q.drs >= 1) localStorage.removeItem("isleWeak"); } catch (e) {}
  }
  function showResult() {
    rememberWeak();
    diagNote();
    { const T = lagText(); let el = $("r-lag"); if (T && !el) { el = document.createElement("div"); el.id = "r-lag"; el.style.cssText = "font-size:11px;opacity:.6;margin-top:6px"; $("result").querySelector(".card").appendChild(el); } if (el) el.textContent = T; }
    pfSend("r");
    resultShown = true;
    const f = player, D = st.duel, TM = st.teamMode, win = st.over && (TM ? st.winTeam === f.team : st.winner === ME);
    const tp = TM ? (st.teamPlace[f.team] != null ? st.teamPlace[f.team] : st.over ? 1 : st.teamsLeft) : 0;
    const nTeams = TM ? st.fighters.length / st.teamSize : st.fighters.length;
    if (D) {
      const myT = f.team, mySc = D.score[myT], opSc = D.score[1 - myT], draw = st.winTeam < 0;
      $("r-title").textContent = st.world.tide ? (win ? "밀물전 승리!" : draw ? "밀물전 무승부" : "밀물전 패배") : win ? "결투 승리!" : draw ? "결투 무승부" : "결투 패배";
      $("r-place").innerHTML = `${mySc} : ${opSc} <small>${S.MODE_NAME[st.mode]}</small>`;
      let rt = $("r-team"); if (!rt) { rt = document.createElement("div"); rt.id = "r-team"; $("r-by").insertAdjacentElement("beforebegin", rt); }
      rt.innerHTML = st.fighters.filter(o => o.team === myT).map(o => `<div class="${o === f ? "me" : ""}"><b>${o === f ? "나" : o.name}</b><span>처치 ${o.kills}</span><span>피해 ${Math.round(o.dmgDone)}</span><span>${o.shotsFired ? Math.round((o.shotsHit || 0) / o.shotsFired * 100) + "%" : "0%"}</span></div>`).join("");
      rt.classList.toggle("hidden", st.teamSize <= 1);
      $("r-kills").textContent = f.kills;
      const acc = f.shotsFired ? Math.round((f.shotsHit || 0) / f.shotsFired * 100) : 0;
      $("r-dmg").textContent = acc + "%";
      if ($("r-dmg-lbl")) $("r-dmg-lbl").textContent = "정확도";
      $("r-time").textContent = fmt(st.time);
      if ($("r-time-lbl")) $("r-time-lbl").textContent = "경기 시간";
      const ops = st.fighters.filter(o => o.team !== myT).map(o => nameOf(o.id)).join(", ");
      $("r-by").textContent = (st.world.tide ? `${S.duelMapOf(st).name} · ` : "") + `상대 ${ops} · 총 ${D.rounds.length}라운드 · 준 피해 ${Math.round(f.dmgDone)}`;
      const ag = $("btn-again");
      if (ag && !(window.ISLE_NET && window.ISLE_NET.active)) { ag.disabled = false; ag.textContent = "재대결"; }
      $("btn-watch").classList.add("hidden");
      if ($("btn-exit")) $("btn-exit").classList.remove("hidden");
    } else {
      if ($("r-dmg-lbl")) $("r-dmg-lbl").textContent = "준 피해";
      if ($("r-time-lbl")) $("r-time-lbl").textContent = "버틴 시간";
      $("r-title").textContent = TM ? (win ? "우리 팀 승리!" : st.teamPlace[f.team] != null ? "우리 팀 탈락" : f.alive ? "아직 경기 중" : "나는 탈락 · 동료는 싸우는 중") : win ? "마지막 한 사람!" : f.alive ? "아직 경기 중" : "탈락";
      const place = f.alive ? (st.over ? 1 : st.aliveCount) : f.placement;
      $("r-place").innerHTML = TM ? `${tp}위 <small>/ ${nTeams}팀</small>` : `${place}위 <small>/ ${st.fighters.length}</small>`;
      let rt = $("r-team"); if (!rt) { rt = document.createElement("div"); rt.id = "r-team"; $("r-by").insertAdjacentElement("beforebegin", rt); }
      rt.innerHTML = TM ? st.fighters.filter(o => o.team === f.team).map(o => `<div class="${o === f ? "me" : ""}"><b>${o === f ? "나" : o.name}</b><span>처치 ${o.kills}</span><span>피해 ${Math.round(o.dmgDone)}</span><span>${o.alive ? (o.downed ? "쓰러짐" : "생존") : "탈락"}</span></div>`).join("") : "";
      rt.classList.toggle("hidden", !TM);
      $("r-kills").textContent = f.kills;
      $("r-dmg").textContent = Math.round(f.dmgDone);
      $("r-time").textContent = fmt(f.alive ? st.time : f.deathT);
      let by = "";
      if (!f.alive) {
        const ki = f.killInfo || {};
        if (myDeathHow === "bleed") {   // 쓰러진 채 버티는 막대가 다 닳음: 총·거리 대신 '출혈'과 나를 쓰러뜨린 사람
          const d = myDown, who = d && d.att >= 0 && d.att !== ME ? d.att : f.killedBy;
          by = d && d.how === "zone" ? "밀물에 쓰러진 뒤 출혈로 탈락했습니다"
            : who != null ? `출혈로 탈락 · ${nameOf(who)}${d && d.w ? ` (${wName(d.w)})` : ""}에게 쓰러졌습니다` : "출혈로 탈락했습니다";
        } else by = ki.w === "zone" || f.killedBy == null ? "밀물에 휩쓸렸습니다" : [nameOf(f.killedBy), ki.w ? wName(ki.w) : "", ki.dist != null ? ki.dist + "m" : ""].filter(Boolean).join(" · ") + " 에서 당했습니다";
      }
      if (st.over && st.winner != null && st.winner !== ME && !TM) by += ` · 1위 ${nameOf(st.winner)}`;
      const by2 = TM && st.over && !win ? `1위 팀 ${st.fighters.filter(o => o.team === st.winTeam).map(o => nameOf(o.id)).join(", ")}` : "";
      $("r-by").textContent = by;
      if (by2) { const e = document.createElement("span"); e.className = "by2"; e.append(by ? " · " : "", by2); $("r-by").appendChild(e); }
      const ag = $("btn-again");
      if (ag && !(window.ISLE_NET && window.ISLE_NET.active)) { ag.disabled = false; ag.textContent = "다시 하기"; }
      $("btn-watch").classList.toggle("hidden", st.over || f.alive);
      if ($("btn-exit")) $("btn-exit").classList.toggle("hidden", !!(window.ISLE_NET && window.ISLE_NET.active));   // 12/23 혼자 한 판 뒤에도 첫 화면으로
    }
    if (window.ISLE_PROG) { tryAward(false); window.ISLE_PROG.showResult(st._xpRes || null, $("r-by")); }
    // 12/21 오늘의 섬: 판이 끝났을 때(1위 또는 탈락)만 점수를 내고 한 번 올림. 보통 판이면 오늘의 섬 칸을 치움
    if (window.ISLE_DAILY) window.ISLE_DAILY.result(st._daily && !D && !TM ? { run: st._daily, done: st.over || !f.alive, win: !!win, place: f.alive ? (st.over ? 1 : st.aliveCount) : f.placement, kills: f.kills | 0, secs: f.alive ? st.time : f.deathT, hp: f.alive ? f.hp : 0 } : null);
    // 12/25 친구 도전장: 보통 판(오늘의 섬·같이 하기 아님)이 끝나면 같은 섬 링크를 보낼 수 있고, 받은 판이면 친구 기록과 견줌
    if (window.ISLE_DAILY && window.ISLE_DAILY.dareResult) window.ISLE_DAILY.dareResult(st._daily || (window.ISLE_NET && window.ISLE_NET.active) || !(st.over || (TM ? st.teamPlace[f.team] != null : !f.alive)) ? null
      : { key: st, lv: st.lv == null ? 1 : st.lv, seed: st.seed, m: st.mode, map: st.map || "", rule: st.rule || "", dmap: D ? st._dmap : "", v: (vis && vis.variant) || "", duel: !!D, a: D ? D.score[f.team] : win ? 1 : Math.max(2, TM ? tp : f.placement || 2), b: D ? D.score[1 - f.team] : f.kills | 0 });
    fitWatch();
    { const ds = !varBack && window.ISLE_DAILY && window.ISLE_DAILY.dareState && window.ISLE_DAILY.dareState(); if (ds && ds.done) { varBack = true; if (soloVar === QS.get("v")) { let v = null; try { v = localStorage.getItem("isleVar"); } catch (e) {} soloVar = VAR_NAME[v] ? v : "rnd"; if (varDraw) varDraw(); } } }
    $("result").classList.remove("hidden");
    if ($("death-recap")) $("death-recap").classList.add("hidden");
    $("result").classList.toggle("win", !!win);
    $("result").classList.toggle("duel", !!D);
    document.body.classList.add("result");
    if (win && f.alive) { winOrbitT = 1; makeWinRig(); }
    $("touch").classList.add("hidden");
    if (win) AUD() && AUD().roundWin && AUD().roundWin();
  }
  // ───────── 경험치 정산(island-prog.js) ─────────
  let xpLastHit = {}, xpAssists = 0, xpRevives = 0, xpGk = {}, lastEnd = null;   // lastEnd: 5락실 쪽(games/eightsome/game.js)이 읽는 마지막 판 결과
  function xpReady() { const f = player; if (st.range) return false; return st.over || (!st.duel && (st.teamMode ? st.teamPlace[f.team] != null : !f.alive)); }
  const botRec = () => (st._net || st._daily || st.lv == null || !botsOn ? null : st.lv);   // 봇 단계 기록에 넣을 판인가
  function tryAward(force) {
    const PG = window.ISLE_PROG; if (!PG || !st || st._xpDone || !started) return null;
    if (st.range || (!force && !xpReady())) return null;   // 사격장은 경험치·전적 없음
    const f = player, D = st.duel, TM = st.teamMode, nTeams = TM ? st.fighters.length / st.teamSize : st.fighters.length;
    const win = !!(st.over && (TM ? st.winTeam === f.team : st.winner === ME));
    const place = TM ? (st.teamPlace[f.team] != null ? st.teamPlace[f.team] : st.over ? 1 : st.teamsLeft) : f.alive ? (st.over ? 1 : st.aliveCount) : f.placement;
    st._xpDone = true;
    lastEnd = { id: Date.now(), mode: st.mode, duel: !!D, win, place: win ? 1 : D ? 2 : Math.max(2, place || nTeams), places: D ? 2 : nTeams };
    if (D) {
      const mySc = D.score[f.team] || 0, opSc = D.score[1 - f.team] || 0;
      st._xpRes = PG.award({ lv: botRec(), duel: true, mode: st.mode, duelWins: mySc, duelOpp: opSc, surv: st.time, place: win ? 1 : 2, places: 2, win, kills: f.kills | 0, assists: xpAssists, revives: 0, gk: xpGk, dmg: f.dmgDone || 0, dev: MOBILE ? "phone" : "pc" });
    } else {
      st._xpRes = PG.award({ lv: botRec(), surv: f.alive ? st.time : f.deathT, place: win ? 1 : Math.max(win ? 1 : 2, place || nTeams), places: nTeams, win, kills: f.kills | 0, assists: xpAssists, revives: xpRevives, gk: xpGk, dmg: f.dmgDone || 0, dev: MOBILE ? "phone" : "pc" });
    }
    return st._xpRes;
  }
  function xpTick() { if (resultShown && st && !st._xpDone && xpReady() && tryAward(false) && !$("result").classList.contains("hidden")) window.ISLE_PROG.showResult(st._xpRes, $("r-by")); }
  // 1위 장면: 1인칭이라 몸이 없으니, 이길 때만 내 몸(청록 옷)을 세워 사진기가 돈다
  let winRig = null;
  function makeWinRig() {
    if (winRig) { scene.remove(winRig.group); disposeFighterMats(winRig.group); winRig = null; }
    winRig = makeSelfRig();
  }
  function makeSelfRig() {
    const rig = window.GAME_ASSETS.createRiggedSoldierMesh("enemy", "bot"); if (!rig) return;
    const c = new THREE.Color("#3fe0c5");
    rig.group.traverse(o => {
      if (!o.isMesh) return;
      if (o.geometry && o.geometry.type === "RingGeometry") { o.visible = false; return; }
      const m = o.material; if (!m || !m.color) return;
      if (m.color.getHex() === 0x8d949c) { paintBody(o, c); m.color.set("#ffffff"); m.vertexColors = true; m.needsUpdate = true; }
      else if (m.color.getHex() === 0xc23a4c) m.color.set("#ffd36b");
      o.castShadow = true;
    });
    if (rig.iceCage) rig.iceCage.visible = false;
    rig.group.position.set(player.x, player.y, player.z); rig.group.rotation.y = yaw + Math.PI;
    if (rig.actions && rig.actions.idle) rig.actions.idle.play();
    if (!dressSoldier(rig, 0, MATE_COL)) addBotGear(rig, 7);
    farTone(rig.group, rig.weaponAnchor);   // 봇과 같은 재질 → 죽는 순간 새 셰이더 번역으로 멈추지 않게(12/24 BK '렉이 풀렸는데 죽었어')
    scene.add(rig.group);
    if (vm) vm.visible = false;
    return rig;
  }
  // 쓰러진 내 몸: 동작·땅까지 떨어짐·흙먼지(시험용 advance 도 같은 길)
  function stepSelfRig(dt) {
    if (!selfRig || player.alive) return;
    selfRig.mixer && selfRig.mixer.update(dt);
    { const p = selfRig.group.position, gy = S.groundAt(st.world, player.x, player.z, p.y + 0.3); if (p.y > gy + 0.01) { selfRig._fv = (selfRig._fv || 0) + 14 * dt; p.y = Math.max(gy, p.y - selfRig._fv * dt); } }   // 뛰다가 쓰러지면 땅까지
    if (deathT > 0.95 && !selfBurst) { selfBurst = true; if (player.y > 0.3) puff(player.x, player.y + 0.12, player.z, "#a3937a", MOBILE ? 3 : 5, 1.3, 0.35); }   // 몸은 남아 있음(빛 조각으로 흩어지지 않음)
  }
  // 12/27 BK '전사하고 난 뒤 캐릭터 마다 바꿔가면서 볼 수 있는 것': 살아 있는 동료를 차례로. 판이 끝나기 전에는 우리 편만(적 자리가 새지 않게)
  const specMates = () => (st && !st.over && st.teamMode && !player.alive && !resultShown ? st.fighters.filter(o => o._mate && o.alive && o.id !== ME) : []);
  let specLook = 0;   // 바꾼 순간 사진기를 바로 뒤로 옮김(미끄러져 가지 않게)
  function specStep(d) {
    if (!spectate) return false; const L = specMates(); if (!L.length) return false;
    const i = L.indexOf(spectate); if (L.length > 1 || i < 0) { spectate = L[i < 0 ? 0 : (i + d + L.length) % L.length]; specLook = 1; } specBar(); return true;
  }
  let specEl = null, specKey = "", specOn = false;
  function specBar() {
    const L = specMates(), on = !!spectate && L.includes(spectate);
    if (specOn !== on) { specOn = on; document.body.classList.toggle("specon", on); }
    if (!on) { if (specEl && !specEl.classList.contains("hidden")) { specEl.classList.add("hidden"); specKey = ""; } return; }
    if (!specEl) {
      specEl = document.createElement("div"); specEl.id = "spec-bar";
      const A = d => `<button type="button" data-d="${d}" aria-label="${d < 0 ? "앞 동료 보기" : "다음 동료 보기"}"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${d < 0 ? "M15 5 8 12l7 7" : "M9 5l7 7-7 7"}" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg></button>`;
      specEl.innerHTML = A(-1) + '<div class="sp"><small></small><b></b><div class="hpb"><i></i></div><em></em></div>' + A(1);
      specEl.querySelectorAll("button").forEach(b => { const go = e => { e.preventDefault(); e.stopPropagation(); specStep(+b.dataset.d); }; b.addEventListener(MOBILE ? "touchstart" : "click", go, { passive: false }); });
      $("death-recap").insertAdjacentElement("afterend", specEl);
    }
    const f = spectate, W = S.curWeapon(f), n = L.length, key = [f.id, L.indexOf(f), n, Math.ceil(f.hp), f.downed, W && W.name].join();
    if (key === specKey) return; specKey = key; specEl.classList.remove("hidden"); specEl.classList.toggle("one", n < 2); specEl.classList.toggle("down", !!f.downed);
    specEl.querySelector("small").textContent = n > 1 ? `동료 시점 ${L.indexOf(f) + 1}/${n}` : "동료 시점";
    specEl.querySelector("b").textContent = f.name;
    specEl.querySelector("i").style.width = Math.max(0, Math.min(100, f.hp)) + "%";
    specEl.querySelector("em").textContent = f.downed ? "쓰러짐" : (W ? W.name : "맨손") + (n > 1 && !MOBILE ? " · 클릭이나 ←→ 로 바꾸기" : "");
  }
  function spectating(on) {
    if (!on) { spectate = null; return; }
    if (selfRig) selfRig.group.visible = true;   // 내 몸을 숨긴 채(사진기가 몸에 붙었을 때) 관전으로 넘어가지 않게
    const k = st.fighters[player.killedBy], mate = st.fighters.find(x => x.alive && x._mate);
    spectate = mate || ((k && k.alive) ? k : st.fighters.find(x => x.alive) || null);
    _tmpV = _tmpV || new THREE.Vector3();
    if (spectate) camera.position.set(spectate.x, spectate.y + 3, spectate.z + 4);
  }

  // ───────── 메인 루프 ─────────
  let fpsAcc = 0, fpsN = 0, fpsNow = 60, frameNo = 0, simAcc = 0;
  // 12/17 '조용히 걷기·소리 방향' — 소리 쪽 판정(게임 규칙 거리는 island-sim noiseRange 와 같은 표)
  function tideFloor(w, f) { let b = null, by = -99; for (const i of S.collidersNear(w, f.x, f.z)) { const c = w.colliders[i]; if (c.hid || c.nm) continue; const dx = f.x - c.x, dz = f.z - c.z; if (c.t === "cyl" ? dx * dx + dz * dz > c.r * c.r : Math.abs(dx * c.cos - dz * c.sin) > c.hw || Math.abs(dx * c.sin + dz * c.cos) > c.hd) continue; const y = S.topAt(c, f.x, f.z); if (y < f.y + 0.3 && y > f.y - 0.5 && y > by) { by = y; b = c; } } return b; }
  function stepSound(f, spd) {
    const w = st.world, gh = S.heightAt(w, f.x, f.z);
    if (w.tide ? w.sea - f.y > 0.12 : -gh > 0.15 && f.y < 0.3) return { range: 22, surf: "water" };
    if (w.tide) { const c = tideFloor(w, f), m = c && c.m; return { range: f.quiet ? 0 : f.sprint ? 26 : f.ads ? 10 : 18, surf: m === "planks" || m === "crate" || m === "tin" || m === "rust" || m === "hull" || m === "paintm" || m === "contain" || m === "metal" ? "wood" : m || w.tide === "yard" ? "stone" : S.DUEL_MAPS[w.tide].paint(f.x, f.z, f.y)[0] > 0.45 ? "stone" : "soft" }; }   // 밟은 것의 재질대로
    if (w.arena && w.arena.pools && w.arena.pools.some(r => f.x > r[0] && f.x < r[1] && f.z > r[2] && f.z < r[3])) return { range: 22, surf: "water" };
    const range = f.quiet ? 0 : f.sprint ? 26 : f.ads ? 10 : 18;   // island-sim noiseRange 와 같은 표(봇이 듣는 거리 = 내가 듣는 거리)
    const inRoom = S.roomAt && S.roomAt(w, f.x, f.z, 0) >= 0;
    const surf = inRoom ? "wood" : (w.town || w.arena) ? "stone" : f.y - gh > 0.4 ? "wood" : "soft";   // 집 안 = 나무 마루, 소금장터 길·옥상 = 돌, 섬 = 풀·모래(상자·바위 위 = 나무)
    return { range, surf };
  }
  // 소리 난 곳의 방향: pan 좌우(-1 왼쪽 ~ 1 오른쪽) · back 0~1(뒤일수록) · thru = 높이 차 2.2m 넘음(위·아래층)
  function dirTo(x, y, z) {
    const o = player, a = Math.atan2(-(x - o.x), -(z - o.z)) - yaw;
    return { pan: -Math.sin(a), back: Math.max(0, -Math.cos(a)), thru: Math.abs(y - o.y) > 2.2 && Math.hypot(x - o.x, z - o.z) < 14 };
  }
  function streamPickups(slow) {   // slow = 느린 장(22fps 아래): 가까운 물건만 한 개씩. 전에는 느린 장마다 통째로 건너뛰어 느린 폰에서는 눈앞의 총도 안 보일 수 있었음(12/27 감독관)
    if (!st || !st.pickups || !player) return;
    let built = 0;
    const px = camera ? camera.position.x : player.x, pz = camera ? camera.position.z : player.z;
    const ld = isLowDev(), rBuild = ld || slow ? 26 : 95, rHide = 32;
    for (let i = 0; i < st.pickups.length; i++) {
      const p = st.pickups[i];
      if (p.taken) continue;
      const dx = p.x - px, dz = p.z - pz, d2 = dx * dx + dz * dz;
      const m = pickupVis.get(p.id);
      if (m) { if (ld) m.visible = d2 <= rHide * rHide; continue; }
      if (d2 <= rBuild * rBuild && built < (LEAN || slow ? 1 : 2)) { addPickupVis(p); built++; }
    }
  }
  // 12/24 BK '중간에 멈췄다가 풀리면 죽어 있어': 혼자 하는 판은 내가 볼 수도 움직일 수도 없는 동안 봇도 멈춤.
  // (1) 마우스가 풀림(Esc·설정 창·다른 창) (2) 폰을 세로로 돌림 (3) 그림을 못 그리는 동안(재질 준비·그래픽 복구) (4) 화면이 한참 굳었다 풀린 첫 장들
  // 같이 하기(island-net)는 다른 사람이 있어 멈추지 않음
  let wasLocked = false, holdOn = false, stallN = 0, lagBase = 1 / 60, lagRaw = 0;
  // 시험판 기록: 0.2초 넘게 굳은 장마다 언제·얼마나·무엇이 새로 만들어졌는지(셰이더·그림·모양 수 변화)
  const lagLog = []; let lagSt = null, lagInfo = [0, 0, 0];
  function lagNote(dt) {
    const m = renderer.info, now3 = [m.programs ? m.programs.length : 0, m.memory.textures, m.memory.geometries];
    if (lagSt !== st) { lagSt = st; lagLog.length = 0; } else if (dt > 0.2 && lagLog.length < 40) lagLog.push({ t: Math.round(st.time), ms: Math.round(dt * 1000), p: now3[0] - lagInfo[0], x: now3[1] - lagInfo[1], g: now3[2] - lagInfo[2] });
    lagInfo = now3;
  }
  // 버그 신고에 붙일 마지막 판 기록(12/24): 이 기기에만 적어 두고, 게시판에서 본인이 '기기 정보 같이 보내기'를 켜 둔 채 올릴 때만 나감(playground/isleboard/board.js)
  function diagNote(why) {
    try {
      const w = lagLog.slice().sort((a, b) => b.ms - a.ms).slice(0, 3), fps = PF.n > 0 && PF.sum > 0 ? Math.round(PF.n / PF.sum) : 0;
      localStorage.setItem("isleDiag", JSON.stringify({ t: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 19).replace("T", " "), x: [why || "끝까지", st ? (st.duel ? "결투" : st.map === "town" ? "소금장터" : "섬") : "", window.ISLE_NET && window.ISLE_NET.active ? "같이 하기" : "혼자", st ? Math.round(st.time) + "초" : "", matchNo() + "판째", MOBILE ? "터치" : "마우스", "화질 " + Q.mode + Q.lv, fps ? "평균 " + fps + "장" : "", lagLog.length ? `끊김 ${lagLog.length}번(${w.map(o => o.t + "초에 " + (o.ms / 1000).toFixed(1) + "초").join(", ")})` : "끊김 없음", RZ.lost ? "그래픽 끊김 " + RZ.lost : "", OOPS.n ? `오류 ${OOPS.n}번(${OOPS.first})` : "", BB.hung, ((document.querySelector('script[src*="island.js?v="]') || {}).src || "").split("_").pop()].filter(Boolean).join(", ") }));
    } catch (e) {}
  }
  function diagAdd(t) { try { const d = JSON.parse(localStorage.getItem("isleDiag") || "null") || { t: new Date(Date.now() + 9 * 36e5).toISOString().slice(0, 19).replace("T", " "), x: "" }; d.x = d.x ? t + ", " + d.x : t; localStorage.setItem("isleDiag", JSON.stringify(d)); } catch (e) {} }
  const lagText = () => { try { if (!(parent && parent.nrTester)) return ""; } catch (e) { return ""; } const rz = (RZ.lost ? ` · 그래픽 끊김 ${RZ.lost}번` : "") + (RESUME && RESUME.why !== "fresh" ? ` · 스스로 다시 열림(${RESUME.why})` : "") + (OOPS.n ? ` · 오류 ${OOPS.n}번(${OOPS.first})` : "") + (BB.hung ? " · " + BB.hung : ""); if (!lagLog.length) return "시험판 기록 · 끊김 없음" + rz; const w = lagLog.slice().sort((a, b) => b.ms - a.ms).slice(0, 3); return `시험판 기록 · 끊김 ${lagLog.length}번 · ` + w.map(o => `${o.t}초에 ${(o.ms / 1000).toFixed(1)}초(${o.p}/${o.x}/${o.g})`).join(", ") + rz; };
  const canPause = () => !!(started && inMatch && !resultShown && !frozen && player && player.alive && !(st && st.over) && !(window.ISLE_NET && window.ISLE_NET.active));
  function pauseBox(txt) {
    let el = $("solo-pause");
    if (!txt) { if (el) el.classList.add("hidden"); return; }
    if (!el) { el = document.createElement("div"); el.id = "solo-pause"; el.innerHTML = "<b>잠깐 멈춤</b><span></span>"; document.body.appendChild(el); }
    el.lastChild.textContent = txt; el.classList.remove("hidden");
  }
  function soloHold(realDt, noDraw) {   // true = 이번 장은 판 계산을 하지 않음
    const ok = canPause(), un = ok && !MOBILE && wasLocked && !document.pointerLockElement, turned = ok && MOBILE && VH > VW && QS.get("autostart") !== "1", gate = ok && RZ.need, stop = un || turned || gate || (ok && noDraw);
    if (gate && goFrames >= 3) tapToGo();
    if (stop !== holdOn) {
      holdOn = stop; clearKeys(); simAcc = 0; soloHold.t = 0; pauseBox("");
      if (!stop && ok) st.calmT = st.time + (soloHold.blind && !st._daily ? 0.8 : 0);
    }
    if (stop && noDraw && RZ.wait > performance.now()) { soloHold.blind = true; pauseBox("그래픽을 다시 불러오고 있어요. 잠시만요"); return true; }
    if (!noDraw) RZ.wait = 0;
    if (stop) { soloHold.blind = !!noDraw; if (un && soloHold.t < 0.3 && (soloHold.t += realDt) >= 0.3) pauseBox("화면을 클릭하면 이어서 해요"); return true; }
    // 12/24 BK '렉이 풀렸는데 죽었어': 평소 속도(lagBase)보다 한참 늦은 장이 오면 그동안 판을 멈추고, 풀린 뒤 1.5초는 봇이 나를 못 다치게 함.
    // 늘 느린 기기는 lagBase 가 따라가 '평소'가 되므로 판이 느려지지 않음. stallN 은 안전장치(연달아 12장)
    const lag = realDt > Math.max(0.1, lagBase * 3);
    lagBase += (Math.min(realDt, 0.3) - lagBase) * (lag ? 0.03 : 0.08);
    if (ok) lagNote(lagRaw);
    if (ok && lag && stallN < 12) { stallN++; simAcc = 0; if (!st._daily) st.calmT = st.time + 1.5; return true; }
    if (!lag) stallN = 0;
    return false;
  }
  let rafNo = 0;
  function loop(now) {
    requestAnimationFrame(loop); rafNo++;
    // 판을 못 할 만큼 큰 칸(계산·카메라·병사·그리기)이 40장 연달아 고장이면 다시 엶. 건너뛴 장(30장 고정 등)은 성공으로 치지 않음
    OOPS.bad = false; let whole = false;
    try { whole = frame(now) === true; } catch (e) { oops("장", e, true); riRestore(); }
    if (OOPS.bad) { if (++RZ.err === 40) selfRestart("err", !(st && st._daily)); } else if (whole) RZ.err = 0;
    bbMark("rest");
  }
  function simStep() { S.step(st, 1 / 60); }
  function frame(now) {
    if (!st || !vis || soft) return;
    const hold = warmHold > now || jobHold > now;   // 재질 번역이 끝날 때까지 그리기만 쉼(판 계산은 그대로)
    if (hold && !started) return;
    if (LEAN && !started && !MENU3D && !ultraBench) return;   // 12/25 약한 기기는 첫 화면(정지 그림) 뒤에서 3D 를 그리지 않음(미리 만들기만)
    SKIN_TIME.value = now ? now * 0.001 : st.time;
    bgmTick();
    if (pvHold) return;   // 꾸미기 창이 열린 동안(미리보기가 본 렌더러를 씀) 섬 그리기 쉼
    if (Q.cap && now) { if (now - Q.lastDraw < 1000 / Q.cap - 4) return; Q.lastDraw = now; }   // 30fps 고정: 이번 장은 건너뜀(시간은 다음 장에 한꺼번에 셈)
    frameNo++; uiMeasure();
    if (!bg3dReady && !$("c").classList.contains("warming")) bg3dReady = true;
    // 12/22 첫 화면은 정지 그림: 뒤의 3D 는 새 판마다 몇 장만 그려 첫 장면 준비(무늬·셰이더 올리기)를 끝내고 쉼 → 폰 발열·배터리·PC 팬 소리 줄어듦
    if (started || ultraBench || MENU3D || !bg3dReady || (warmJobs && warmJobs.length)) menuDraw = 24; else if (--menuDraw < 0) { menuDraw = -1; clock.getDelta(); return; }
    if (goFrames < 99 && !hold && ++goFrames === 3) { $("loading-go").classList.add("hidden"); goSay("섬으로 가는 중…", null); }
    if (BOOT.on && started && goFrames < 99 && goFrames > 60) bootMark(false);
    // 느린 기기에서도 게임 시간은 실제 시간대로(고정 1/60초 간격을 여러 번), 그림 쪽 흔들림만 0.05초로 자름
    const frameDt = clock.getDelta(), realDt = Math.min(0.5, frameDt); lagRaw = frameDt;
    part("물건 놓기", streamPickups, realDt >= 0.045);
    part("자동 화질", autoQuality, realDt);
    pfTick(realDt);
    if (fpsShow) { fpsSA += realDt; fpsSN++; if (fpsSA >= 0.5) { const el = $("fps-show"); if (el) { const pf = QS.get("perf") === "1" && renderer && renderer.info ? ` · ${Math.round(renderer.info.render.triangles / 1000)}k tris (${renderer.info.render.triangles}) · ${renderer.info.render.calls} calls` : ""; el.textContent = `FPS ${Math.round(fpsSN / fpsSA)} · 화질 ${Q.ultra ? "최상" : ["높음", "높음2", "보통", "낮음", "가장 낮음"][Q.lv]}${Q.cap ? " · 30 고정" : ""}${LIGHT ? " · 가벼운 섬" : ""}${pf}`; el.classList.remove("hidden"); } fpsSA = 0; fpsSN = 0; } }
    const rawDt = Math.min(0.05, realDt);   // animDt: 총 꺼내기·장전 손동작은 계산(한 장에 최대 10단계)과 같은 시간으로 → 20fps 아래에서 총이 몇 초 늦게 나오던 것
    const t = clock.elapsedTime;
    if (frozen) { if (started) { if (camera.near !== 0.05) { camera.near = 0.05; camera.updateProjectionMatrix(); } if (vis.setMenu) vis.setMenu(false); part("화면 표시", updateHud, 0); part("지도", drawMinimap, 1); } hardPart("그리기", render); return true; }
    fpsAcc += realDt; fpsN++; if (fpsAcc > 1) { fpsNow = fpsN / fpsAcc; fpsAcc = 0; fpsN = 0; }
    _tmpV = _tmpV || new THREE.Vector3();
    if (RZ.skip > 0 && !ctxLost) RZ.skip--;
    const held = soloHold(realDt, hold || ctxLost || RZ.skip > 0);
    if (started && !st.paused && !held) {
      bbMark("step");
      if (player.alive && inMatch) { hardPart("입력", buildPlayerInput, rawDt); part("조준 보정", aimAssist, Math.min(0.1, realDt)); }   // 조준 보정 세기는 실제 시간 기준(느린 기기에서 약해지지 않게)
      else { const i = player.input; i.fire = false; i.mx = i.mz = 0; i.jump = false; }
      if (!player.alive) deathT += realDt;
      simAcc += realDt;
      let n = 0;
      const NETH = window.ISLE_NET && window.ISLE_NET.active ? window.ISLE_NET : null;   // 같이 하기(island-net.js)
      if (NETH && NETH.role === "guest") { n = hardPart("손님 계산", NETH.guestStep, realDt) || 0; simAcc = 0; }
      else { while (simAcc >= 1 / 60 && n < 10) { if (NETH) part("방장 입력", NETH.hostInputs); riSnap(false); hardPart("판 계산", simStep); simAcc -= 1 / 60; n++; } if (NETH) part("방장 보내기", NETH.hostAfter, realDt); }
      for (let k = 0; k < n; k++) kickRecover(1 / 60);   // 반동 되돌림은 계산 단계마다(fps 와 무관하게 같은 속도, 12/13 공정)
      riAlpha = NETH && NETH.role === "guest" ? (NETH.alpha ? NETH.alpha() : 1) : simAcc * 60;
      if (n >= 10) simAcc = 0;   // 느린 기기에서 따라잡기 계산이 쌓여 더 느려지지 않게(예전 30, 6fps 까지는 제 속도)
      // 120Hz 화면 등: 이번 그림에서 계산 단계가 0번이면 한 번 누른 입력(점프·줍기·장전…)이 사라지지 않게 다음 그림으로 넘김(12/13 BK '움직이면서 점프가 안 된다')
      if (n === 0 && player.alive && inMatch) {
        const i = player.input; if (i.jump) jumpPress = true; if (i.fire && !mouseDown && !touch.fire) firePress = true;
        if (!(NETH && NETH.role === "guest")) { if (i.use) usePress = true; if (i.reload) reloadReq = true; if (i.heal) healReq = true; if (i.throw) fragReq = true; if (i.smoke) smokeReq = true; if (i.flash) flashReq = true; if (i.slot != null && i.slot >= 0 && slotReq < 0) slotReq = i.slot; }   // 손님은 이미 보낼 묶음(pend)에 담김
      }
      bbMark("body"); part("사건 줄", processEvents);
      if (st.duel) {
        if (!player.alive && !st.over && deathT > 1.0 && !spectate && st.fighters.some(o => o._mate && o.alive)) spectating(true);
      } else if (!player.alive && !resultShown && deathT > 3.2) {
        // 팀전: 동료가 살아 있으면 결과 대신 동료를 따라 봄(팀이 다 탈락하거나 판이 끝나면 결과)
        if (st.teamMode && !st.over && st.fighters.some(o => o._mate && o.alive)) { if (!spectate) { spectating(true); showBanner("동료 시점으로 보는 중", "우리 팀이 남아 있어요", 3); } }
        else part("결과", showResult);
      }
      part("관전 칸", specBar);
      part("내 몸", stepSelfRig, realDt);
      if (st.over && !resultShown && (player.alive || st.duel)) { resultTimer += realDt; if (resultTimer > (st.duel ? 0.6 : 1.2)) { inMatch = false; if (document.exitPointerLock) document.exitPointerLock(); part("결과", showResult); } }
      part("경험치", xpTick);
      if (st.over && resultShown && spectate && !st._shownEnd) { const end = st; st._shownEnd = true; setTimeout(() => { if (st === end && started && !inMatch) part("결과", showResult); }, 1500); }   // 12/25 그 판일 때만: 결과가 뜨고 1.5초 안에 '다시 하기'를 누르면 앞 판의 늦은 결과가 새 판에 '결과 봄'(resultShown)을 켜서, 새 판이 끝나거나 내가 탈락해도 결과·다시 하기가 영영 안 나왔음(새로고침해야 풀림)
      if (winOrbitT > 0) {
        winOrbitT += realDt; // 결과 화면 동안 계속 천천히 돈다(반짝이는 처음 3초)
        const a = winOrbitT - 1;
        const cx = player.x + Math.cos(a * 0.7) * 7, cz = player.z + Math.sin(a * 0.7) * 7;
        camera.position.set(cx, Math.max(player.y + 2.6, S.heightAt(st.world, cx, cz) + 1.5), cz);
        if (vm) vm.visible = false;
        if (fpRig) fpRig.root.visible = false;   // 이긴 병사를 밖에서 볼 때 1인칭 팔이 카메라 앞에 남던 것
        if (winRig) { winRig.mixer && winRig.mixer.update(realDt); winRig.postAnimate && winRig.postAnimate(realDt, false, 0); }
        camera.lookAt(player.x, player.y + 3.6, player.z); // 몸이 결과 카드 아래로 보이게
        if (a < 3 && Math.random() < 0.5) spark(player.x + (Math.random() - 0.5) * 2, player.y + 0.5 + Math.random() * 2, player.z + (Math.random() - 0.5) * 2, Math.random() < 0.5 ? "#ffd36b" : "#fff3c4", 3, 1.6, 0.14, 1.4, 1.2);
      }
    } else if (!started) {
      if (scene.fog && vis && vis.fog) scene.fog.density = (vis.fogBase || (vis.fogBase = vis.fog.density)) * 0.3;   // 첫 화면은 안개 30%
      // 시작 화면 뒤: 섬 위를 천천히 도는 사진기
      if (vm) vm.visible = false;
      if (fpRig) fpRig.root.visible = false;
      if (vis && vis.setMenu) vis.setMenu(true);
      if (camera.near !== 3) { camera.near = 3; camera.updateProjectionMatrix(); }
      if (!tickUltraBench(realDt)) {
        const a = t * 0.04;
        if (st && st.world.tide) { const C = st.world.tide === "cliff"; camera.position.set(Math.cos(a) * 62, C ? 36 : 30, Math.sin(a) * 46 + (C ? 6 : 0)); camera.lookAt(0, C ? 7 : 4, 0); }
        else if (st && st.world.arena) { const A = st.world.arena, rr = A.kind === "bath" ? 18 : 48; camera.position.set(Math.cos(a) * rr, A.G + (A.kind === "bath" ? 4.0 : 20), Math.sin(a) * rr); camera.lookAt(0, A.G + 1.2, 0); }
        else if (st && st.world.town) { camera.position.set(Math.cos(a) * 175, 62, Math.sin(a) * 160 - 6); camera.lookAt(0, 2, -6); }   // 소금장터: 마을 위를 낮게
        else { camera.position.set(Math.cos(a) * 265, 82, Math.sin(a) * 265);
        camera.lookAt(0, 4, 0); }
      }
    }
    hurtFlash = Math.max(0, hurtFlash - rawDt * 1.4);
    if (killFlash > 0) killFlash = Math.max(0, killFlash - rawDt * 4.5);
    if (started && !st.paused && !held) riApply(); else riCount = 0;
    if (window.ISLE_VEH) part("차 그림", window.ISLE_VEH.update, st, rawDt, camera.position, puff, LIGHT);   // 차 기울기를 먼저 정해야 탄 사람·카메라가 같은 그림의 차에 붙음
    if (started && vis && vis.setMenu) vis.setMenu(false);
    if (started && camera.near !== 0.05) { camera.near = 0.05; camera.updateProjectionMatrix(); }   // 게임 중엔 원래 near(총·팔이 가깝다)
    if (started && winOrbitT <= 0) { animDt = Math.min(0.17, realDt); hardPart("카메라", updateCamera, rawDt, t); animDt = 0; }
    if (started) part("수류탄 겨눔", updateFragAim);
    part("섬 그림", vis.update, t, st);
    hardPart("병사", updateFighters, rawDt);
    if (window.ISLE_VEH) { if (started && inMatch) part("엔진 소리", window.ISLE_VEH.engine, st, player.alive ? player : null, camera.position, yaw, rawDt); else part("엔진 소리", window.ISLE_VEH.stopEngine); }
    part("물건", updatePickups, t);
    part("효과", updateFx, rawDt);
    if (started) { part("화면 표시", updateHud, rawDt); part("지도", drawMinimap, rawDt); part("나침반", updateCompass); }
    bbMark("draw");
    if (!ctxLost && !hold && !(RZ.skip > 0)) hardPart("그리기", render);
    riRestore();
    return true;
  }
  // ───────── 그림 보간(12/13 BK '차·오토바이가 움직일 때 화면이 흔들린다') ─────────
  // 계산은 1/60초 고정 간격인데 화면은 그 사이 아무 때나 그려짐 → 한 그림에 0번·2번 계산이 끼면 21m/s 차가 0 ↔ 0.7m 씩 튐(카메라·차·사람 모두).
  // 계산 단계마다 직전 자리를 적어 두고, 그릴 때만 '직전 + (지금 - 직전) × 남은 시간 비율' 자리로 잠깐 옮겼다가 그린 뒤 되돌림(계산 결과는 그대로)
  const riPrev = new WeakMap(), riList = []; let riStep = 0, riAlpha = 1, riCount = 0;
  function riSnap(guest) {
    riStep++;
    const put = (o, veh) => { let p = riPrev.get(o); if (!p) riPrev.set(o, p = { x: 0, y: 0, z: 0, yaw: 0, n: 0 }); p.x = o.x; p.y = o.y; p.z = o.z; if (veh) p.yaw = o.yaw; p.n = riStep; };
    if (guest) { if (!(player.veh >= 0 && player.seat > 0)) put(player); const v = player.veh >= 0 && st.vehicles ? st.vehicles[player.veh] : null; if (v && player.seat === 0) { put(v, true); for (const id of v.seats) if (id >= 0 && id !== ME) put(st.fighters[id]); } return; }
    for (const f of st.fighters) if (f.alive) put(f);
    if (st.vehicles) for (const v of st.vehicles) if (v.alive) put(v, true);
  }
  let riOff = false;
  function riApply() {
    riCount = 0; if (riOff) return; const a = Math.max(0, Math.min(1, riAlpha));
    const one = (o, veh) => {
      const p = riPrev.get(o); if (!p || p.n !== riStep) return;
      if (Math.abs(o.x - p.x) + Math.abs(o.z - p.z) > 4 || Math.abs(o.y - p.y) > 3) return;   // 순간이동(태어남·타기 등)은 그대로
      const k = riList[riCount] || (riList[riCount] = { o: null, x: 0, y: 0, z: 0, yaw: 0, veh: false }); riCount++;
      k.o = o; k.x = o.x; k.y = o.y; k.z = o.z; k.veh = !!veh;
      o.x = p.x + (o.x - p.x) * a; o.y = p.y + (o.y - p.y) * a; o.z = p.z + (o.z - p.z) * a;
      if (veh) { k.yaw = o.yaw; let d = o.yaw - p.yaw; d = angWrap(d); o.yaw = p.yaw + d * a; }
    };
    for (const f of st.fighters) one(f, false);
    if (st.vehicles) for (const v of st.vehicles) one(v, true);
  }
  function riRestore() {
    for (let i = 0; i < riCount; i++) { const k = riList[i], o = k.o; o.x = k.x; o.y = k.y; o.z = k.z; if (k.veh) o.yaw = k.yaw; k.o = null; }
    riCount = 0;
  }

  // ───────── 비평가·시험용 훅 ─────────
  if (window.ISLE_PROG) window.ISLE_PROG.onChange(c => {   // 꾸미기를 바꾸면 내 1인칭 팔·총에 바로
    cosOf[ME] = c; if (fpSkinU) setSkin(fpSkinU, c), fpSkinU.uHelOn.value = 0;
    if (fpRig && fpRig.meshes) { const fm = !!(c && c.suit && c.suit.glint); for (const o of fpRig.meshes) if (o.material && o.material.envMap) o.material.envMapIntensity = fm ? 1.15 : 0.22; }
    if (vm && vmId !== "fist") { const id = vmId; vmId = null; setViewModel(id); }
  });
  window.__isle = {
    prog() { const PG = window.ISLE_PROG; if (!PG) return null; const p = PG.get(); return { ...JSON.parse(JSON.stringify(p)), ...PG.lvInfo(p.xp), last: st && st._xpRes || null, end: lastEnd, cos: Object.fromEntries(Object.entries(cosOf[ME] || {}).map(([k, v]) => [k, v.id])) }; },
    addXp(n) { return window.ISLE_PROG ? window.ISLE_PROG.addXp(n) : null; },
    equip(slot, id) { return window.ISLE_PROG ? window.ISLE_PROG.equip(slot, id) : false; },
    cosMe(id) { const it = ISLE_PROG.ITEMS.find(i => i.id === id); cosOf[ME] = { ...cosOf[ME], [it.slot]: it }; },
    setCos(i, code) { cosOf[i] = window.ISLE_PROG.parseCos(code); const fv = fighterVis[i]; if (fv && fv.rig) { scene.remove(fv.rig.group); fv.tag && fv.tag.remove(); addFighterVis(st.fighters[i]); } return Object.keys(cosOf[i]); },
    setMode(m) { if (S.MODES[m]) soloMode = m; return soloMode; },
    variant() { return vis && vis.variant; },
    tp(x, z, yw, pt) { player.x = x; player.z = z; player.y = S.heightAt(st.world, x, z); player.fallT = 0; if (yw != null) yaw = yw; if (pt != null) pitch = pt; return player.y; },
    // 시험용(12/15 변형 공정성): 봇 i 를 사진기 앞 d m(땅 위)에 세움
    botAhead(i, d) { const b = st.fighters[i], f = new THREE.Vector3(); camera.getWorldDirection(f); f.y = 0; f.normalize(); b.x = camera.position.x + f.x * d; b.z = camera.position.z + f.z * d; b.y = S.heightAt(st.world, b.x, b.z); b.fallT = 0; return { x: b.x, z: b.z }; },
    teams() { return { mode: st.mode, teamsLeft: st.teamsLeft, winTeam: st.winTeam, me: ME, F: st.fighters.map(f => ({ id: f.id, name: f.name, team: f.team, alive: f.alive, downed: f.downed, hp: Math.round(f.hp), rv: +f.reviveT.toFixed(2), place: f.placement, bot: f.isBot, x: +f.x.toFixed(1), z: +f.z.toFixed(1) })) }; },
    downMe() { const e = st.fighters.find(o => o.team !== player.team && o.alive) || null; player.armor = 0; S.applyDamage(st, e, player, 9999, { w: "rifle" }); processEvents(); return player.downed; },
    downBot(i) { const b = st.fighters[i], e = st.fighters.find(o => o.team !== b.team && o.alive); b.armor = 0; S.applyDamage(st, e, b, 9999, { w: "rifle" }); processEvents(); return b.downed; },
    revive(on) { keys.KeyE = !!on; },
    restart(seed) { newMatch(seed == null ? (Math.random() * 1e9) >>> 0 : seed >>> 0); clearKeys(); if (started) { st.paused = false; inMatch = true; $("result").classList.add("hidden"); document.body.classList.remove("result"); $("hud").classList.remove("hidden"); if (MOBILE) $("touch").classList.remove("hidden"); } return window.__isleSeed; },
    start() { startPlay(); },
    lean() { return player ? +(player.lean || 0).toFixed(2) : null; },
    frames() { return frameNo; },
    freeze(on) { frozen = !!on; if (!on) clock.getDelta(); },
    // 멈춘 채 한 발 쏘고 dt 초만큼 효과를 진행(사진용: 불꽃·자국·불티가 정확한 시점에 찍힘)
    snapShot(dt = 0.05) { frozen = true; player.fireCd = 0; player.prevFire = false; player.input.fire = true; player.input.yaw = yaw; player.input.pitch = pitch; S.step(st, 1 / 60); player.input.fire = false; processEvents(); this.advance(dt); return shotsFired; },
    // 실제 입력(마우스·터치)을 그대로 읽으며 시간을 sec 만큼 1/60 씩 진행(사진용, 멈춤 상태 유지)
    stepInput(sec) { frozen = true; const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { buildPlayerInput(1 / 60); S.step(st, 1 / 60); kickRecover(1 / 60); processEvents(); updateCamera(1 / 60, 0); updateFx(1 / 60); updateFighters(1 / 60); } updateHud(1 / 60); return { time: st.time, shots: shotsFired }; },
    standUp() { player.alive = true; player.downed = false; player.hp = 100; if (selfRig) { scene.remove(selfRig.group); disposeFighterMats(selfRig.group); selfRig = null; } deathCam = null; deathT = 0; spectate = null; myDown = null; hurtFlash = 0; inMatch = true; resultShown = false; if (vm) vm.visible = true; $("death-recap").classList.add("hidden"); $("result").classList.add("hidden"); document.body.classList.remove("result"); $("hud").classList.remove("hidden"); },   // 시험용: 쓰러지는 장면을 여러 자리에서
    deathT(v) { if (v != null) deathT = v; return deathT; },
    botArm(i) { const fv = fighterVis[i]; if (!fv || !fv.rig) return null; const m = fv.rig.soldier || fv.rig.group.children[0]; m.updateMatrixWorld(true); const h = (m.getObjectByName('DEF-handR') || m.getObjectByName('mixamorigRightHand')).getWorldPosition(new THREE.Vector3()); const f = fv.f; return { hand: [+(h.x - f.x).toFixed(2), +(h.y - f.y).toFixed(2), +(h.z - f.z).toFixed(2)], anim: fv.anim, gun: fv.gunW, w: f.slots[f.cur] && f.slots[f.cur].w, vis: fv.rig.group.visible, state: f.ai && f.ai.state }; },
    tracers() { return fx.tracers.filter(t => t.life > 0).map(t => ({ life: +t.life.toFixed(3), vis: t.m.visible, p: t.m.position.toArray().map(v => +v.toFixed(2)), s: t.m.scale.toArray().map(v => +v.toFixed(3)), ndc: t.m.position.clone().project(camera).toArray().map(v => +v.toFixed(2)) })); },
    progs() { return renderer.info.programs ? renderer.info.programs.length : -1; },   // 셰이더 수(초반 렉 시험)
    clothMs() { return +(CL_ON.ms || 0).toFixed(2); },   // 12/22 병사 옷감 준비에 든 시간(ms, 시험용)
    setUltra(on, ao = true) { Q.ultraLock = true; Q.ultra = !!on && !MOBILE; Q.ultraSh = Q.ultra; if (post) { post.mat.uniforms.uAO.value = Q.ultra && ao ? 1 : 0; post.mat.uniforms.uBL.value = Q.ultra ? 1 : 0; post.taaOn = Q.ultra; post.taaReset = 1; if (!Q.ultra) post.mat.uniforms.tDiffuse.value = post.rt.texture; } if (Q.ultra) applyUltraRelief(); else setUltraRelief(false); applyQuality(); return Q.ultra; },   // 시험용: 최상 켬/끔(AO 만 끄기 가능). 자동 강등 잠금
    perf() { const i = renderer.info.render; return { calls: i.calls, triangles: i.triangles, lv: Q.lv, qStart: Q.qStart, drs: Q.drs, rs: Q.rs, aa: AA_PHONE, mode: Q.mode, ultra: Q.ultra, depthTex: !!(post && post.rt.depthTexture), pr: renderer.getPixelRatio(), shadow: sun.castShadow ? sun.shadow.mapSize.x : 0, post: !Q.noPost, meshes: (() => { let n = 0, sh = 0; scene.traverse(o => { if (o.isMesh) { n++; if (o.castShadow) sh++; } }); return { n, sh }; })(), bots: fighterVis.map(fv => { if (!fv || !fv.rig) return null; let n = 0, sh = 0, tri = 0; fv.rig.group.traverseVisible(o => { if (o.isMesh) { n++; if (o.castShadow) sh++; const g = o.geometry; tri += (g.index ? g.index.count : g.attributes.position.count) / 3; } }); return fv.rig.group.visible ? n + '/' + sh + '/' + Math.round(tri) : 'hid'; }).filter(Boolean).join(' '), bot1: (() => { const fv = fighterVis[1]; const o = []; if (fv && fv.rig) fv.rig.group.traverseVisible(m => { if (m.isMesh || m.isSprite) o.push((m.name || m.geometry.type) + '<' + (m.parent && m.parent.name || m.parent.type) + '<' + (m.parent && m.parent.parent && (m.parent.parent.name || m.parent.parent.type)) + (m.castShadow ? '*' : '')); }); return o.join(','); })() }; },
    // 한 장면 그리기 호출을 종류별로(성능 점검용): S: = 그림자 그리기
    perfBreak() {
      const out = {}, orig = renderer.renderBufferDirect.bind(renderer);
      for (const fv of fighterVis) if (fv && fv.rig) fv.rig.group.userData.cat = "fighter";
      pickupVis.forEach(m => { m.userData.cat = "pickup"; });
      renderer.renderBufferDirect = function (cam, scn, geo, mat, obj, grp) {
        const sh = mat && (mat.isMeshDepthMaterial || mat.isMeshDistanceMaterial) ? "S:" : "";
        let cat = null; for (let o = obj; o && !cat; o = o.parent) cat = o.userData && o.userData.cat;
        if (!cat) { cat = obj.isInstancedMesh ? "inst:" + geo.type : obj.isSkinnedMesh ? "skin" : obj.isSprite ? "sprite" : obj.type + ":" + (geo.type || "") ; }
        const k = sh + cat; out[k] = (out[k] || 0) + 1;
        const tri = Math.round(((geo.index ? geo.index.count : geo.attributes.position.count) / 3) * (obj.isInstancedMesh ? obj.count : 1) / 1000); out["k" + k] = (out["k" + k] || 0) + tri;
        return orig(cam, scn, geo, mat, obj, grp);
      };
      render(); renderer.renderBufferDirect = orig;
      return Object.entries(out).sort((a, b) => b[1] - a[1]);
    },
    callTop() { const fr = new THREE.Frustum().setFromProjectionMatrix(new THREE.Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)); const m = new Map(); scene.traverseVisible(o => { if (!o.isMesh && !o.isSprite) return; if (o.frustumCulled && o.geometry && !o.isInstancedMesh) { if (!o.geometry.boundingSphere) o.geometry.computeBoundingSphere(); const sp = o.geometry.boundingSphere.clone().applyMatrix4(o.matrixWorld); if (!fr.intersectsSphere(sp)) return; } let p = o, path = []; while (p && p !== scene && path.length < 3) { path.unshift(p.name || p.type); p = p.parent; } const k = path.join("/"); m.set(k, (m.get(k) || 0) + 1); }); return [...m].sort((a, b) => b[1] - a[1]).slice(0, 20).map(([k, n]) => n + " " + k); },   // 디버그: 그리기 호출 많은 순(대략)
    objTop() { const cnt = o => { if (o.matrixWorldAutoUpdate === false) return 0; let n = 1; for (const c of o.children) n += cnt(c); return n; }; const m = new Map(); let tot = 0; for (const c of scene.children) { const n = cnt(c); if (!n) continue; tot += n; let k = c.name || c.type; if (!c.name) { let g = null; c.traverse(o => { if (!g && o.geometry) g = o.geometry.type + (o.isInstancedMesh ? "[i]" : ""); }); k += ":" + (g || "-") + ":" + n; } m.set(k, (m.get(k) || [0, 0])); m.get(k)[0]++; m.get(k)[1] += n; } return [...m].sort((a, b) => b[1][1] - a[1][1]).slice(0, 14).map(([k, v]) => k + " x" + v[0] + " =" + v[1]).concat(["auto total " + tot]); },   // 디버그: 매 장면 행렬 계산하는 물건(종류별)
    triTop(n = 15) { const m = new Map(); scene.traverseVisible(o => { if (!o.isMesh || !o.geometry) return; const g = o.geometry, t = (g.index ? g.index.count : g.attributes.position.count) / 3 * (o.isInstancedMesh ? o.count : 1); let k = o.name || (o.parent && o.parent.name) || g.type; k += o.isInstancedMesh ? "[" + Math.round(t / Math.max(1, o.count)) + "x" + o.count + (o.frustumCulled ? "" : " nocull") + "]" : ""; m.set(k, (m.get(k) || 0) + t); }); return [...m].sort((a, b) => b[1] - a[1]).slice(0, n).map(([k, t]) => k + " " + Math.round(t / 1000) + "k"); },   // 디버그: 보이는 삼각형 많은 순(시야 밖 포함)
    setQuality(lv, rs) { Q.mode = "fixed"; Q.lv = lv; Q.drs = 1; Q.rs = !MOBILE || lv > 2 ? 0 : rs != null ? rs : AA_PHONE ? 2 : 0; applyQuality(); return Q.lv; },
    drawCount() {   // 총 그리기 호출 수(메시·선·스프라이트, 팔 제외)
      const cnt = (root, skipArm) => { let n = 0; if (root) root.traverse(o => { if (!(o.isMesh || o.isLine || o.isSprite)) return; for (let q = o; q && q !== root; q = q.parent) if (!q.visible) return; if (skipArm && armMat && Object.values(armMat).includes(o.material)) return; if (o === vmFlash) return; n++; }); return n; };
      const out = { vm: cnt(vm, true), arms: fpRig && fpRig.root.visible ? fpRig.meshes.length : 0, bots: [], pickups: [] };
      for (const fv of fighterVis) if (fv && fv.rig && fv.rig.weaponAnchor && fv.gunW) out.bots.push(fv.gunW + ":" + cnt(fv.rig.weaponAnchor) );
      pickupVis.forEach(m => { const p = st.pickups.find(q => pickupVis.get(q.id) === m); if (p && p.kind === "weapon") out.pickups.push(p.w + ":" + cnt(m.userData.item)); });
      return out;
    },
    vmInfo() { if (!vm) return null; vm.updateMatrixWorld(true); const out = []; vm.traverse(o => { if (o.isMesh && armMat && o.userData.palm) { const v = o.getWorldPosition(new THREE.Vector3()).project(camera); out.push([+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(3)]); } }); if (fpRig && fpRig.root.visible) for (const a of [fpRig.R, fpRig.L]) { const v = a.hd.getWorldPosition(new THREE.Vector3()).project(camera); out.push([+v.x.toFixed(2), +v.y.toFixed(2), +v.z.toFixed(3)]); } return { id: vmId, palms: out, rig: !!(fpRig && fpRig.root.visible) }; },
    botPx(i) { const b = st.fighters[i]; if (!b) return null; const H = innerHeight; const t = new THREE.Vector3(b.x, b.y + 1.8, b.z).project(camera), f0 = new THREE.Vector3(b.x, b.y, b.z).project(camera); return Math.round(Math.abs(t.y - f0.y) / 2 * H); },
    botPos(i) { const b = st.fighters[i]; return b ? { x: b.x, y: b.y, z: b.z } : null; },
    botHp(i) { const b = st.fighters[i]; return b ? b.hp : null; },
    advance(sec) { const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { S.step(st, 1 / 60); kickRecover(1 / 60); processEvents(); updateCamera(1 / 60, 0); updateFx(1 / 60); updateFighters(1 / 60); if (!player.alive) { deathT += 1 / 60; stepSelfRig(1 / 60); } } updateHud(1 / 60); return st.time; },
    shots() { return shotsFired; },
    perfLog(end) { const s = pfStat(); return { url: pfUrl(end), stat: s && { fps: +s.fps.toFixed(1), low: +s.low.toFixed(1), n: s.n, secs: +s.secs.toFixed(1) }, cls: pfClass(), sent: PF.sent }; },
    feelInfo() { const v = o => o ? { vis: o.visible, par: o.parent ? (o.parent === vm ? "vm" : o.parent.type) : null, s: +o.scale.y.toFixed(3), op: +o.material.opacity.toFixed(2), p: o.position.toArray().map(x => +x.toFixed(3)) } : null; return { flash: v(vmFlash), star: v(vmStar), glow: v(vmGlow), snap: +vmSnap.toFixed(3), roll: +shotRoll.toFixed(4), lit: +vmLit.toFixed(2), spring: Object.fromEntries(Object.entries(vmSpring).map(([k, x]) => [k, +x.toFixed(3)])), cross: +crossPunch.toFixed(1), cas: fx.casings.filter(c => c.life > 0).length, light: fx.flashLight.intensity }; },   // 시험용(12/21 손맛)
    state() { if (!st || !st.world || !player) return { ready: false, started, seed: window.__isleSeed == null ? null : window.__isleSeed }; return { ready: true, seed: st.seed, mode: st.mode, duel: st.duel ? { map: st.duel.map, round: st.duel.round, stage: st.duel.stage, t: +st.duel.t.toFixed(2), rt: +st.duel.rt.toFixed(2), score: st.duel.score.slice() } : null, frame: frameNo, time: +st.time.toFixed(2), alive: st.aliveCount, over: st.over, winner: st.winner, zone: { ...st.zone }, fps: Math.round(fpsNow), player: { x: player.x, y: player.y, z: player.z, hp: player.hp, armor: player.armor, alive: player.alive, kills: player.kills, slots: player.slots, cur: player.cur, yaw, pitch }, bots: st.fighters.filter(f => f.isBot).map(f => ({ id: f.id, name: f.name, x: +f.x.toFixed(1), z: +f.z.toFixed(1), hp: Math.round(f.hp), alive: f.alive, state: f.ai && f.ai.state, gun: f.slots[f.cur] && f.slots[f.cur].w })), landmarks: st.world.landmarks.map(l => ({ id: l.id, name: l.name, x: l.x, z: l.z, y: l.y })) }; },
    teleport(x, z, faceX, faceZ) { player.x = x; player.z = z; player.y = S.groundAt(st.world, x, z, 99); player.vy = 0; player.fallT = 0; player.onGround = true; if (faceX != null) yaw = Math.atan2(-(faceX - x), -(faceZ - z)); return [player.x, player.y, player.z]; },
    look(y, p) { if (y != null && isFinite(y)) yaw = y; if (p != null && isFinite(p)) pitch = p; },
    step(sec) { const n = Math.round(sec * 60); for (let i = 0; i < n; i++) S.step(st, 1 / 60); processEvents(); return st.time; },
    botsOff() { botsOn = false; st.botsOn = false; },
    botsOn() { botsOn = true; st.botsOn = true; },
    give(w, tier = 2) { const p = { id: -1, kind: "weapon", w, tier, x: player.x, z: player.z, y: player.y, taken: false }; player.slots[S.slotOf(w)] = null; S.pickUp(st, player, p); player.ammo[S.WEAPONS[w].ammo] += 90; player.fireCd = 0; return player.slots; },
    fire(on) { mouseDown = !!on; },
    aim(on) { rmb = !!on; },
    placeBot(id, x, z, faceMe) { const b = st.fighters[id]; if (!b) return; b.x = x; b.z = z; b.y = S.groundAt(st.world, x, z, 99); b.fallT = 0; b.onGround = true; if (faceMe) b.yaw = Math.atan2(-(player.x - x), -(player.z - z)); },
    killAllBut(n) { for (const f of st.fighters) if (f !== player && f.alive && st.aliveCount > n) S.applyDamage(st, null, f, 999, { zone: true }); processEvents(); },
    giveFrags(n = 2) { player.frags = Math.min(4, player.frags + n); return player.frags; },   // 시험용
    giveSmokes(n = 2) { player.smokes = Math.min(S.SMOKE.max, (player.smokes || 0) + n); return player.smokes; },
    dragon() { return dragonTex().image.toDataURL(); },
    wispInfo() { return [vmHeat, heatAge, wispQ.length, vmWisp && vmWisp.visible, vm && vm.visible]; },
    helmProbe() { const b = new THREE.Group(); let ref = null; const rig = window.__islePreview._rig(); ref = rig.skins[0]; const g = ref.geometry.attributes, B = ref.skeleton.bones, hi = B.findIndex(q => /Head$/i.test(q.name)), inv = ref.skeleton.boneInverses[hi], v = new THREE.Vector3(), out = []; for (let i = 0; i < g.position.count; i++) { if (g.skinIndex.getX(i) !== hi || g.skinWeight.getX(i) < 0.6) continue; v.fromBufferAttribute(g.position, i); const p = v.toArray(); v.applyMatrix4(ref.bindMatrix).applyMatrix4(inv); out.push([...v.toArray(), g.uv.getX(i), g.uv.getY(i), ...p, i]); } const ix = [...ref.geometry.index.array], S = new Map(out.map((o, k) => [o[8], k])), F = []; for (let i = 0; i < ix.length; i += 3) if (S.has(ix[i]) && S.has(ix[i + 1]) && S.has(ix[i + 2])) F.push([S.get(ix[i]), S.get(ix[i + 1]), S.get(ix[i + 2])]); const ws = new THREE.Vector3(); B[hi].getWorldScale(ws); return { out, F, ws: ws.toArray(), names: B.map(q => q.name) }; },
    nadeModel(k, sc, id) { return nadeModel(k, sc, true, id ? ISLE_PROG.ITEMS.find(i => i.id === id) : null); }, scene() { return scene; }, cam() { return camera; },   // 시험용
    throwNade(k = "smoke") { if (k === "flash") { player.flashes = Math.max(1, player.flashes || 0); flashReq = true; } else if (k === "smoke") smokeReq = true; else fragReq = true; },   // 시험용: 지금 보는 방향으로 던짐
    smokeInfo() { return { sim: (st.smokes || []).map(c => ({ id: c.id, x: +c.x.toFixed(1), z: +c.z.toFixed(1), age: +(st.time - c.t0).toFixed(1) })), parts: smokeFx ? smokeFx.n : 0 }; },
    hurtMe(n) { S.applyDamage(st, st.fighters[1], player, n, { w: "rifle" }); },
    zoneTo(r) { const z = st.zone; z.r = r; z.fr = r; },
    result() { showResult(); },
    bgm() { return { want: BGM.want, on: BGM.on, playing: BGM.playing }; },
    pickups(kind) { return st.pickups.filter(p => !p.taken && (!kind || p.kind === kind)).map(p => ({ id: p.id, kind: p.kind, w: p.w, tier: p.tier, ammo: p.ammo, room: p.room, x: p.x, y: p.y, z: p.z })); },
    nearestWeapon() { let b = null, bd = 1e9; for (const p of st.pickups) if (!p.taken && p.kind === "weapon") { const d = Math.hypot(p.x - player.x, p.z - player.z); if (d < bd) { bd = d; b = p; } } return b && { x: b.x, z: b.z, w: b.w, d: bd }; },
    gunRow(x, z, ids, h = 0.35, gap = 1.35) {   // 사진용: 총 8종(또는 ids)을 옆모습으로 2줄 세워 둠(h: 땅 위 높이, gap: 옆 간격)
      const g = new THREE.Group(), y = S.groundAt(st.world, x, z, 99), list = ids || S.GUN_IDS, cols = Math.min(4, list.length);
      list.forEach((w, i) => {
        const gm = window.GAME_ASSETS.cloneGunModel(S.WEAPONS[w].model, PICK_LEN[w]); if (!gm) return;
        const hold = new THREE.Group(); gm.obj.position.set(-(gm.box.min.x + gm.box.max.x) / 2, -(gm.box.min.y + gm.box.max.y) / 2, -(gm.box.min.z + gm.box.max.z) / 2); hold.add(gm.obj); styleGun(hold, w, gm);
        hold.rotation.y = Math.PI / 2; hold.position.set(x + ((i % cols) - (cols - 1) / 2) * gap, y + h + (i < cols ? 0.45 : 0), z - (i < cols ? 0.5 : 0)); g.add(hold);
      });
      scene.add(g); return y;
    },
    giveBot(id, w, tier = 1) { const b = st.fighters[id]; if (!b) return null; S.pickUp(st, b, { id: -1, kind: "weapon", w, tier, x: b.x, z: b.z, y: b.y, taken: false }); return b.slots; },   // 사진용: 봇 손에 총
    get mobile() { return MOBILE; },
    act() { return { ...ACT, vm: vmId, info: vm && vm.userData.act ? Object.keys(vm.userData.act) : null, bend: vm && vm.userData.ik ? ["R", "L"].map(s => vm.userData.ik[s] ? Math.round((vm.userData.ik[s].bend || 0) * 57.3) : -1) : null, L: vm && vm.userData.ik && vm.userData.ik.L ? vm.userData.ik.L.o.position.toArray().map(v => +v.toFixed(3)) : null }; },   // 시험용(손동작 상태)
    _dbg() { return { arrowsAir, arrowsStuck, THREE, scene, camera, st, S, fighterVis, vis, player, fx: () => ({ blast, smokeFx }), clearFx, renderer, rig: () => fpRig, self: () => selfRig, selfMid, vm: () => vm, ACT, ARM_DROP, HIP, HAND_POSE, PG_ADS, FAR_U, FAR_R, MAG_REL, REL_PH, REL_LOW, SG_POSE, SHELL_AT, NADE_IN, heldNadeShow, fpRig: () => fpRig }; },   // 시험용(측정 스크립트가 장면을 직접 봄)
    // 탈것 시험·사진용
    vehicles() { return (st.vehicles || []).map(v => ({ id: v.id, kind: v.kind, x: +v.x.toFixed(1), y: +v.y.toFixed(2), z: +v.z.toFixed(1), yaw: +v.yaw.toFixed(2), v: +v.v.toFixed(1), hp: Math.round(v.hp), alive: v.alive, seats: v.seats.slice() })); },
    toVehicle(i, seat = 0) { const v = st.vehicles[i]; if (!v) return null; if (player.veh >= 0) S.exitVehicle(st, player); player.fallT = 0; player.onGround = true; player.x = v.x; player.z = v.z; let ok = S.enterVehicle(st, player, v); if (ok && seat > 0 && player.seat !== seat && v.seats[seat] < 0) { v.seats[player.seat] = -1; v.seats[seat] = player.id; player.seat = seat; S.placeOccupants(st, v); } yaw = v.yaw; pitch = -0.12; processEvents(); return ok && { veh: player.veh, seat: player.seat }; },
    exitVehicle() { if (player.veh >= 0) S.exitVehicle(st, player); processEvents(); return player.veh; },
    drive(sec, mz = -1, mx = 0) { frozen = true; const n = Math.max(1, Math.round(sec * 60)); for (let i = 0; i < n; i++) { buildPlayerInput(1 / 60); player.input.mz = mz; player.input.mx = mx; S.step(st, 1 / 60); processEvents(); updateCamera(1 / 60, 0); updateFx(1 / 60); updateFighters(1 / 60); window.ISLE_VEH && window.ISLE_VEH.update(st, 1 / 60, camera.position, puff, MOBILE); } updateHud(1 / 60); const v = st.vehicles[player.veh]; return v ? { x: v.x, z: v.z, v: v.v, hp: v.hp } : null; },
    rigInfo() { return driveRig ? { vis: driveRig.group.visible, pos: driveRig.group.position.toArray().map(x => +x.toFixed(2)), inScene: !!driveRig.group.parent, kids: driveRig.group.children.length, meshes: (() => { const o = []; driveRig.group.traverseVisible(m => { if (m.isMesh) o.push(m.name + (m.isSkinnedMesh ? "S" : "")); }); return o.join(","); })(), hips: (() => { let h = null; driveRig.group.traverse(o => { if (o.isBone && /hips|Hips/.test(o.name) && !h) h = o; }); return h ? h.getWorldPosition(new THREE.Vector3()).toArray().map(x => +x.toFixed(2)) : null; })(), scl: driveRig.group.scale.toArray(), p: [player.x, player.y, player.z].map(x => +x.toFixed(2)) } : "none"; },
    hitVehicle(i, dmg) { const v = st.vehicles[i]; S.vehDamage(st, v, dmg, st.fighters.find(o => o !== player && o.alive && !v.seats.includes(o.id)) || null, { x: v.x, y: v.y + 1, z: v.z }); processEvents(); return v.hp; },
    // 시험용: 주어진 그림 간격(dt 목록)대로 실제 고리처럼 계산·보간·사진기를 돌리고 사진기 자리를 돌려줌(흔들림 재기). interp=false 면 보간 끔(예전)
    frameSim(dts, interp = true, mz = -1, mx = 0) { frozen = true; riOff = !interp; const out = []; let acc = 0;
      for (const dt of dts) { buildPlayerInput(dt); player.input.mz = mz; player.input.mx = mx; acc += dt; let n = 0; while (acc >= 1 / 60 && n < 10) { riSnap(false); S.step(st, 1 / 60); acc -= 1 / 60; n++; } riAlpha = acc * 60; processEvents(); riApply(); updateCamera(dt, 0); updateFighters(dt); window.ISLE_VEH && window.ISLE_VEH.update(st, dt, camera.position, puff, MOBILE); camera.updateMatrixWorld(); const d = new THREE.Vector3(); camera.getWorldDirection(d); out.push([camera.position.x, camera.position.y, camera.position.z, d.x, d.y, d.z, dt]); riRestore(); }
      riOff = false; return out; },
    vehInfo() { return window.ISLE_VEH && window.ISLE_VEH.info && window.ISLE_VEH.info(); },
  };
  whenReady(boot);
})();
